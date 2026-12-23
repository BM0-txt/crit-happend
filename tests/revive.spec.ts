import {test,expect} from '@playwright/test'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {createInterface} from 'node:readline'

test('Dead player, DM transfers, movement and return to initiative',async({page,browser})=>{
  test.setTimeout(50000)
  const server=spawn(process.execPath,['apps/server/main.ts','--local-rehearsal'],{
    env:{...process.env,DND_PORT:'0',DND_QA_DEATH:'dead'},stdio:['ignore','pipe','inherit','ipc']
  })
  const exited=once(server,'exit')
  const links=new Map<string,string>()
  const phones=await Promise.all([360,390].map(width=>browser.newPage({viewport:{width,height:780}})))
  try{
    for await(const line of createInterface({input:server.stdout!})){
      const [role,url]=line.split(' ')
      if(url?.startsWith('http://'))links.set(role,url)
      if(links.size===3)break
    }
    expect(links.size).toBe(3)

    const [doc,hex]=phones
    for(const [role,p] of [['DM',page],['DOC',doc],['HEX',hex]] as const){
      await p.goto(links.get(role)!)
      await p.locator('#lang').click()
    }
    await expect(doc.locator('.lifeStatus')).toHaveText('Dead')
    await expect(hex.locator('.publicCombat')).toContainText('Dead')
    for(const p of phones)await expect(p.locator('.playerMap svg').first()).toContainText('☠')
    await doc.locator('.mySheets').getByRole('button',{name:'Inventory',exact:true}).click()
    await expect(doc.locator('.pack')).toContainText('Inventory is read-only')
    await expect(doc.locator('.trade')).toHaveCount(0)
    const game=await doc.evaluate(()=>JSON.parse(sessionStorage.waitingRoom).game)
    const mapId=await doc.evaluate(async game=>(await (await fetch('/api/games/'+game+'/maps?current=1',{headers:{authorization:'Bearer '+sessionStorage.dmToken}})).json()).map.id,game)
    const check=async(p:typeof page,dm:boolean)=>p.evaluate(async({game,dm,mapId})=>{
      const headers={authorization:'Bearer '+sessionStorage.dmToken,'content-type':'application/json'}
      const api=(path:string,data?:object)=>fetch('/api/games/'+game+path,{headers,method:data?'POST':'GET',body:JSON.stringify(data)})
      const map=await (await api('/maps/'+mapId)).json()
      const token=map.tokens.find(t=>t.label==='DOC'||t.character==='DOC')
      const move=await api('/maps/'+map.id,{action:'move',version:map.version,actionId:crypto.randomUUID(),id:token.id,points:[{x:token.x+1,y:token.y}]})
      if(dm)return [move.status]
      const inv=await (await api('/inventory')).json()
      const bag=Object.keys(inv.boxes).find(k=>inv.boxes[k].owner==='DOC')!
      const item=Object.keys(inv.boxes[bag].items)[0]
      const trade=await api('/inventory',{action:'offer',version:inv.version,actionId:crypto.randomUUID(),id:'trial',a:bag,b:Object.keys(inv.partners)[0],left:{items:{[item]:1}},right:{}})
      return [move.status,trade.status]
    },{game,dm,mapId})
    expect(await check(doc,false)).toEqual([409,409])
    expect(await check(page,true)).toEqual([200])
    const battle=page.locator('.battle')
    await battle.getByRole('button',{name:'Next turn',exact:true}).click()
    await expect(battle.locator('.turnLine')).toContainText(/HEX.*HEX/)
    await battle.locator('.orderRow button[aria-pressed]').filter({hasText:'DOC'}).click()
    await battle.getByRole('button',{name:/Move body/}).click()
    const mapPanel=page.locator('[data-work="map"]')
    await mapPanel.getByLabel('Show private DM layers').check()
    await mapPanel.getByRole('button',{name:'Move body DOC'}).click()
    await expect(mapPanel.getByText('Confirm move',{exact:true})).toBeVisible()
    await mapPanel.getByLabel('Show private DM layers').uncheck()
    await battle.locator('.distribute summary').click()
    const first=battle.locator('.distribute form').first()
    await expect(first.locator('.gearIcon')).toBeVisible()
    await expect(first.locator('strong span')).toHaveText(/\d+x/)
    await first.locator('select').selectOption({label:'HEX'})
    page.on('dialog',d=>d.accept())
    await first.locator('button').click()
    await expect(battle.locator('.distribute [role=status]')).toContainText('HEX')
    await battle.getByText('Adjust HP',{exact:true}).click()
    await battle.locator('.turnCard [name=amount]').fill('5')
    await battle.getByRole('button',{name:'Revive',exact:true}).click()
    await expect(doc.locator('.trade')).toHaveCount(1,{timeout:10000})
    await expect(doc.locator('.lifeStatus')).toHaveCount(0)
    await expect(doc.locator('.playerMap')).not.toContainText('☠')
    await expect(battle.locator('.turnLine')).toContainText(/HEX.*DOC/)
    await battle.getByRole('button',{name:'Next turn',exact:true}).click()
    await expect(battle.locator('.turnLine')).toContainText(/DOC.*HEX/)
  }finally{
    await Promise.all(phones.map(p=>p.close()))
    if(server.connected)server.disconnect()
    await exited
  }
})
