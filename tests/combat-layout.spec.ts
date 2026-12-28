import {test,expect} from '@playwright/test'
import {spawn} from 'node:child_process'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {once} from 'node:events'
test.use({channel:'chrome'})
test('Combat layout',async({page})=>{
 test.setTimeout(80000)
 page.setDefaultTimeout(5000)
 const dir=mkdtempSync(join(tmpdir(),'battle-'))
 const server=spawn(process.execPath,['apps/server/main.ts'],{env:{...process.env,DND_TEST_DIR:dir,DND_BACKUP_DIR:join(dir,'archive'),DND_PORT:'0'},stdio:['ignore','pipe','inherit']})
 const exited=once(server,'exit')
 try{
  const [line]=await once(server.stdout,'data')
  const base=line.toString().trim()
  const errors:string[]=[]
  page.on('pageerror',e=>errors.push(e.message))
  const request=async(method:string,path:string,data?:unknown,token?:string)=>{
    const res=await page.request.fetch(base+'/api'+path,{method,data,headers:token?{authorization:'Bearer '+token}:{}})
    expect(res.ok(),path).toBeTruthy()
    return res.json()
  }
  const {token}=await request('POST','/register',{username:'TestMaster',password:'only-for-tests'})
  const {game}=await request('POST','/games',{title:'Night',roster:'neon-saints'},token)
  const api=(method:string,path:string,data?:unknown)=>request(method,'/games/'+game+path,data,token)
  const player=await request('POST','/register',{username:'Viewer',password:'only-for-tests'})
  await api('PUT','/members/'+player.id,{role:'player'})
  const {session}=await api('POST','/sessions',{title:'Test'})
  await api('PATCH','/sessions/'+session,{action:'start'})
  await page.addInitScript(t=>{sessionStorage.dmToken=t},token)
  await page.goto(base+'/?dm')
  const panel=page.locator('.battle')
  const button=(name:string)=>panel.getByRole('button',{name,exact:true})
  const click=(name:string)=>button(name).click()
  const accept=()=>page.once('dialog',d=>d.accept())
  await click('Otvori borbu')
  await panel.getByLabel('Ime susreta').fill('Neon')
  for(const [id,n] of [['DOC','17'],['HEX','8'],['RIOT','6'],['REX-09','4']]){
    await panel.getByLabel(id,{exact:true}).check()
    await panel.getByLabel('Inicijativa · '+id).fill(n)
  }
  accept();await click('Pripremi borbu')
  accept();await click('Pokreni borbu')
  await expect(panel.locator('.turnLine')).toContainText('Na potezu · DOC')
  await page.locator('header').getByRole('button',{name:'Novi Dashboard'}).click()
  const turns=page.locator('.dmTurns')
  await expect(turns.locator('h3')).toHaveText('DOC')
  await expect(turns.locator('.dmSlots span')).toHaveCount(3)

  await expect(page.locator('.sceneMini img').first()).toBeVisible()
  await expect(turns.locator('li')).toHaveCount(4)
  await expect(page.locator('.partyReadout progress')).toHaveCount(4)
  const doc=turns.locator('li').filter({hasText:'DOC'})
  const command=async(action:string,fields={})=>{
    const {version}=await api('GET','/combat')
    await api('POST','/combat',{action,...fields,sessionId:session,version,actionId:crypto.randomUUID(),confirm:true})
  }
  await expect(turns.locator('.turnResources [data-slot]')).toHaveCount(12)
  for(const slot of ['action','bonus','reaction']){
    await command('spend',{target:'DOC',slot})
    await expect(doc.locator('[data-slot='+slot+']')).toHaveAttribute('data-used','true')
  }
  await command('effect',{target:'DOC',source:'RIOT',name:'Shield',turns:2,ac:5})
  await expect(doc.locator('.turnEffect')).toHaveText(/Shield.*2.*AC \+5/)
  await expect(doc.locator('.turnEffect')).toBeInViewport()
  for(const [width,height] of [[1366,768],[1280,720],[1920,1080],[1024,768],[390,844]]){
    await page.setViewportSize({width,height})
    await page.evaluate(()=>window.scrollTo(0,0))
    const layout=await page.evaluate(()=>{
      const rect=(q:string)=>document.querySelector(q)!.getBoundingClientRect()
      const slots=[...document.querySelectorAll('.dmSlots span')].map(el=>el.getBoundingClientRect().top)
      const problems=[]
      if(new Set(slots).size!==1)problems.push('action rows')
      if(rect('.dmTurns').bottom>innerHeight)problems.push('turn controls')
      if(document.documentElement.scrollWidth>innerWidth)problems.push('width')
      for(const hp of document.querySelectorAll('.dmTurns .quickHealth')){
        if(hp.scrollWidth>hp.clientWidth+1)problems.push('HP button')
      }
      for(const row of document.querySelectorAll('.dmTurns li button:first-child')){
        const value=row.querySelector('b')!,name=row.querySelector('span')!
        if(value.scrollWidth>value.clientWidth||value.getBoundingClientRect().right>name.getBoundingClientRect().left)problems.push('initiative')
      }
      if(innerWidth>=1024){
        if(document.documentElement.scrollHeight>innerHeight)problems.push('height')
        if(rect('.partyReadout').bottom>rect('[data-work=group]').bottom)problems.push('party HP '+(rect('.partyReadout').bottom-rect('[data-work=group]').bottom))
      }else if(rect('.dmTurns').bottom>rect('.sceneOverview').top)problems.push('mobile order')
      return problems
    })
    expect(layout,String(width)).toEqual([])
    await doc.locator('.quickHealth').click()
    const popup=turns.locator('.healthDialog')
    await expect(popup.locator('input')).toBeFocused()
    await expect(popup.locator('[value=heal]')).toBeInViewport()
    expect(await popup.evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1)
    await page.keyboard.press('Escape')
    await expect(popup).toHaveCount(0)
  }
  await command('next')
  await expect(turns.locator('h3')).toHaveText('HEX')
  await expect(doc.locator('.turnEffect')).toHaveText(/Shield.*1.*AC \+5/)
  for(let i=0;i<3;i++)await command('next')
  await expect(turns.locator('h3')).toHaveText('DOC')
  await expect(doc.locator('[data-used=false]')).toHaveCount(3)
  await command('next')
  await expect(doc.locator('.turnEffect')).toHaveCount(0)
  expect(errors).toEqual([])
 }finally{
  server.kill()
  await exited
  rmSync(dir,{recursive:true,force:true})
 }
})
