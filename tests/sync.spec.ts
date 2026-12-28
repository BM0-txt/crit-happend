import {test,expect} from '@playwright/test'
import {spawn} from 'node:child_process'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {once} from 'node:events'
test.use({channel:'chrome'})
for(const [scenario,maps] of [
  ['Concurrent rolls and player reconnect',false],
  ['Neon Saints shared maps and scene changes',true]
] as const){
  test(scenario,async({page,browser})=>{
   test.setTimeout(70000)
   const dir=mkdtempSync(join(tmpdir(),'dice-'))
   const server=spawn(process.execPath,['apps/server/main.ts'],{env:{...process.env,DND_TEST_DIR:dir,DND_BACKUP_DIR:join(dir,'archive'),DND_PORT:'0'},stdio:['ignore','pipe','inherit']})
   const exited=once(server,'exit')
   let remote=browser
   try{
    const [line]=await once(server.stdout,'data')
    const base=line.toString().trim()
    const errors:string[]=[]
    const request=async(method:string,path:string,data?:unknown,token?:string)=>{
      const res=await page.request.fetch(base+'/api'+path,{method,data,headers:token?{authorization:'Bearer '+token}:{}})
      expect(res.ok(),path).toBeTruthy()
      return res.json()
    }
    const register=(username:string)=>request('POST','/register',{username,password:'only-for-tests'})
    const {token}=await register('Master')
    const player=await register('Viewer')
    const {game}=await request('POST','/games',{title:'Night',roster:maps?'neon-saints':undefined},token)
    const api=(method:string,path:string,data?:unknown)=>request(method,'/games/'+game+path,data,token)
    await api('PUT','/members/'+player.id,{role:'player'})
    if(maps)await api('PUT','/characters/DOC/owner',{target:player.id})
    const {session}=await api('POST','/sessions',{title:'Test'})
    await api('PATCH','/sessions/'+session,{action:'start'})
    const second=await register('Second')
    await api('PUT','/members/'+second.id,{role:'player'})
    if(maps&&!process.env.DND_SHARED_CHROME)remote=await browser.browserType().launch({channel:'chrome'})
    const a=await browser.newPage(),b=await remote.newPage()
    const clients=[page,a,b]
    await Promise.all(clients.map(async(p,i)=>{
      p.on('pageerror',e=>errors.push(e.message))
      p.on('dialog',d=>d.accept())
      const account=[{token},player,second][i]
      await p.addInitScript(({account,game})=>{
        sessionStorage.dmToken=account.token
        if(account.id)sessionStorage.waitingRoom=JSON.stringify({user:account.id,game,state:'accepted'})
      },{account,game})
      await p.goto(base+'/?dm')
      if(!maps)await p.locator('.dicePanel').getByText('Otvori kockice').click()
    }))
    if(maps){
      const send=async(path:string,data:object)=>api('POST',path,{
        version:(await api('GET',path)).version,actionId:crypto.randomUUID(),...data
      })
      const fire=(id:string)=>send('/story',{action:'fire',id})
      const views=[a,b].map(p=>p.locator('.playerMap'))
      const title=async(id:string)=>(await api('GET','/maps/'+id)).title
      const show=async(id:string)=>{
        const name=await title(id)
        await Promise.all(views.map(view=>expect(view.locator('h3')).toHaveText('Karta · '+name,{timeout:10000})))
      }
      await send('/story',{action:'followSceneMap',enabled:true})
      await show('bar')
      const listeners=[a,b]
      const audio=await api('GET','/audio')
      const clubAsset=audio.mixes.find((m:{scene:string})=>m.scene==='club').tracks[0].asset
      await Promise.all(listeners.map(p=>p.getByText('Uključi zvuk igre').click()))
      await api('POST','/audio',{action:'play',mode:'online',version:audio.version,mix:'mix-ns-start'})
      for(const p of listeners)await expect(p.getByText(/Zvuk igre · Reprodukcija u tijeku/)).toBeVisible({timeout:15000})
      await a.locator('#lang').click()
      await expect(a.locator('summary').filter({hasText:'Playing'})).toBeVisible()
      await a.locator('#lang').click()
      const visible=await request('GET','/games/'+game+'/maps/bar',undefined,player.token)
      const [doc]=visible.tokens
      const position=async(x:number)=>Promise.all(views.map(view=>
        expect(view.locator('svg g:has(circle[fill="#59ead6"])')).toHaveAttribute('transform',
          'translate('+(x+.5)+' '+(doc.y+.5)+')',{timeout:8000})))
      await position(doc.x)
      // Check the push notification separately so periodic polling cannot mask a regression.
      const listen=async()=>window.addEventListener('map-refresh',()=>{
        document.documentElement.dataset.mapNotice='received'
      },{once:true})
      await Promise.all([a.evaluate(listen),b.evaluate(listen)])
      const moveStart=Date.now()
      await send('/maps/bar',{action:'move',id:doc.id,points:[{x:doc.x+1,y:doc.y}]})
      await position(doc.x+1)
      console.log('Token visible on both clients (ms)',Date.now()-moveStart)
      for(const client of [a,b])await expect(client.locator('html')).toHaveAttribute('data-map-notice','received')
      await b.context().setOffline(true)
      await expect(views[1]).toHaveCount(0,{timeout:8000})
      await a.evaluate(()=>{delete document.documentElement.dataset.mapNotice})
      await a.evaluate(listen)
      const clubDownloads=listeners.map(p=>p.waitForResponse(r=>r.ok()&&r.url().includes('/assets/'+clubAsset+'/file?')))
      const clubTitle='Karta · '+await title('club')
      await a.evaluate(name=>{
        const times:Record<string,number>={}
        window.addEventListener('map-refresh',()=>{times.notice=Date.now()},{once:true})
        const observer=new MutationObserver(()=>{
          if(document.querySelector('.playerMap h3')?.textContent===name){
            times.render=Date.now()
            document.body.dataset.sceneTimes=JSON.stringify(times)
            observer.disconnect()
          }
        })
        observer.observe(document.body,{subtree:true,childList:true,characterData:true})
      },clubTitle)
      const sceneStart=Date.now()
      await fire('start-club')
      const committed=Date.now()-sceneStart
      await expect(views[0].locator('h3')).toHaveText(clubTitle,{timeout:8000})
      const times=JSON.parse((await a.locator('body').getAttribute('data-scene-times'))!)
      await views[0].locator('img').evaluate((img:HTMLImageElement)=>img.decode(),undefined,{timeout:8000})
      console.log('Scene commit / notice / title / decoded image (ms)',committed,times.notice-sceneStart,times.render-sceneStart,Date.now()-sceneStart)
      await expect(a.locator('html')).toHaveAttribute('data-map-notice','received')
      await b.context().setOffline(false)
      await show('club')
      await Promise.all(clubDownloads)
      for(const p of listeners)await expect(p.getByText(/Zvuk igre · Reprodukcija u tijeku/)).toBeVisible({timeout:15000})
      await a.evaluate(()=>window.addEventListener('audio-refresh',()=>{
        document.documentElement.dataset.audioNotice='received'
      },{once:true}))
      await send('/audio',{action:'stop',mode:'online'})
      await expect(a.locator('html')).toHaveAttribute('data-audio-notice','received')
      for(const p of listeners)await expect(p.getByText(/Zvuk igre · Čekam zvuk/)).toBeVisible()
      await fire('club-dream')
      for(const view of views)await expect(view).toHaveCount(0,{timeout:8000})
      await fire('dream-static')
      await show('bar')
      await position(doc.x+1)
      await send('/maps/bar',{action:'camera',viewer:second.id,x:1,y:1})
      await fire('static-tunnel')
      await expect(views[0].locator('h3')).toHaveText('Karta · '+await title('station'),{timeout:8000})
      await b.reload()
      await expect(views[1].locator('h3')).toHaveText('Karta · '+await title('bar'),{timeout:8000})
    }else{
      const panels=clients.map(p=>p.locator('.dicePanel'))
      const history=panels.map(panel=>panel.locator('details .rollResult h4'))
      for(const [i,panel] of panels.entries()){
        await panel.getByLabel('Rezultat vidi').selectOption('all')
        await panel.getByLabel('Opis provjere').fill(['DM-sync','First-sync','Second-sync'][i])
        await panel.getByLabel('Formula bacanja').fill('1d20')
        await panel.getByLabel('Fizičke kockice').fill(String(i+7))
      }
      // Release both requests from the same revision, independent of browser timing.
      let release!:()=>void
      const ready=new Promise<void>(resolve=>{release=resolve})
      const versions:number[]=[]
      for(const p of [a,b])await p.route('**/combat',async route=>{
        if(route.request().method()==='POST'&&versions.length<2){
          versions.push(route.request().postDataJSON().version)
          if(versions.length===2)release()
          await ready
        }
        await route.continue()
      })
      const roll=(i:number)=>panels[i].getByText('Baci kockice',{exact:true}).click()
      const responses=[a,b].map(p=>p.waitForResponse(r=>r.url().endsWith('/combat')&&r.request().method()==='POST'))
      await Promise.all([roll(1),roll(2)])
      const codes=(await Promise.all(responses)).map(r=>r.status())
      expect(versions[0]).toBe(versions[1])
      expect([...codes].sort()).toEqual([200,409])
      const retry=codes.indexOf(409)+1
      await expect(panels[retry]).toContainText('Stanje se promijenilo')
      await expect(history[retry]).toHaveCount(1,{timeout:12000})
      await roll(retry)
      for(const rows of history)await expect(rows).toHaveCount(2,{timeout:12000})
      await panels[2].getByLabel('Opis provjere').fill('Draft')
      await b.context().setOffline(true)
      await expect(panels[2].getByText('Baci kockice')).toBeDisabled({timeout:2500})
      await expect(panels[2].getByRole('alert')).toContainText('Veza s kockicama je prekinuta')
      await b.waitForEvent('requestfailed',{predicate:r=>r.url().endsWith('/combat/dice'),timeout:12000})
      await roll(0)
      await expect(history[0]).toHaveCount(3,{timeout:12000})
      await b.context().setOffline(false)
      await expect(panels[2].getByText('Baci kockice')).toBeEnabled({timeout:12000})
      await expect(panels[2].getByLabel('Opis provjere')).toHaveValue('Draft')
      for(const rows of history){
        await expect(rows).toHaveCount(3,{timeout:12000})
        expect((await rows.allTextContents()).sort()).toEqual(['DM-sync','First-sync','Second-sync'])
      }
    }
    await Promise.all([a.close(),b.close()])
    expect(errors).toEqual([])
   }finally{
    if(remote!==browser)await remote.close()
    server.kill()
    await exited
    rmSync(dir,{recursive:true,force:true})
   }
  })
}
