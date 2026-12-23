import {test,expect} from '@playwright/test'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {createInterface} from 'node:readline'

test('Isolated Neon Saints rehearsal with two phone links',async({page,browser})=>{
  test.setTimeout(50000)
  const server=spawn(process.execPath,['apps/server/main.ts','--local-rehearsal'],{
    env:{...process.env,DND_PORT:'0'},stdio:['ignore','pipe','inherit','ipc']
  })
  const exited=once(server,'exit')
  const links=new Map<string,string>()
  let codes:string[]=[]
  const phones=await Promise.all([360,390].map(width=>browser.newPage({viewport:{width,height:780}})))
  try{
    for await(const line of createInterface({input:server.stdout!})){
      const [role,url]=line.split(' ')
      if(/^KOD (DOC|HEX) = \d{6}$/.test(line))codes.push(line.slice(-6))
      if(url?.startsWith('http://'))links.set(role,url)
      if(links.size===3)break
    }
    expect(links.size).toBe(3)
    expect(new Set(codes).size).toBe(2)
    expect(links.get('DOC')).toMatch('/seat/'+codes[0])
    expect(links.get('HEX')).toMatch('/seat/'+codes[1])
    const origin=new URL(links.get('DM')!).origin
    expect((await page.request.get(origin+'/seat/wrong')).status()).toBe(404)
    expect((await page.request.post(origin+'/api/register',{data:{}})).status()).toBe(401)
    await page.goto(links.get('DM')!)
    await expect(page.locator('.dicePanel')).toBeVisible()
    await page.locator('#lang').click()
    await page.getByRole('button',{name:'Open map',exact:true}).click()
    const map=page.locator('[data-work="map"]')
    await map.getByLabel('Show private DM layers').check()
    await expect(map.getByText('DOC',{exact:true}).first()).toBeVisible()
    await page.locator('#lang').click()
    await expect(map.getByLabel('Prikaži privatne slojeve DM-a')).toBeChecked()
    await Promise.all(phones.map(async(p,i)=>{
      await p.addInitScript(()=>Object.defineProperty(crypto,'randomUUID',{value:undefined,writable:true,configurable:true}))
      await p.goto(origin+(i?'/?dm':'/'))
      await expect(p.getByText('Prijava za DM-a')).toHaveCount(0)
      const code=p.getByLabel('Kod igrača')
      await code.fill('wrong')
      await p.getByText('Uđi u igru').click()
      await expect(p.getByRole('alert')).toBeVisible()
      await code.fill(codes[i])
      await p.getByText('Uđi u igru').click()
      await expect(p.locator('.playerMap h3')).toBeVisible()
      await expect(p.locator('.gameSync')).toHaveText('Uživo')
      await expect(p.locator('.playerMap')).toContainText('Pomakni '+(i?'HEX':'DOC'))
      await p.locator('.dicePanel').getByText('Otvori kockice').click()
    }))
    await page.locator('.dicePanel').getByText('Otvori kockice').click()
    const hex=phones[1]
    const oldToken=await hex.evaluate(()=>sessionStorage.dmToken)
    await hex.getByRole('button',{name:'Odjava',exact:true}).click()
    await hex.getByLabel('Kod igrača').fill(links.get('HEX')!.split('/seat/')[1])
    await hex.getByText('Uđi u igru').click()
    await expect(hex.locator('.playerMap')).toContainText('Pomakni HEX')
    expect(await hex.evaluate(()=>sessionStorage.dmToken)).not.toBe(oldToken)
    expect((await page.request.get(origin+'/api/me',{headers:{authorization:'Bearer '+oldToken}})).status()).toBe(401)
    await hex.locator('.dicePanel').getByText('Otvori kockice').click()
    await hex.locator('#lang').click()
    const panel=phones[0].locator('.dicePanel')
    await panel.getByLabel('Rezultat vidi').selectOption('all')
    await panel.getByLabel('Formula bacanja').fill('1d20')
    await panel.getByLabel('Fizičke kockice').fill('15')
    phones[0].once('dialog',d=>d.accept())
    await panel.getByText('Baci kockice',{exact:true}).click()
    for(const device of [page,...phones]){
      await expect(device.locator('.rollResult strong').first()).toHaveText('15')
      const author=device===phones[1]?'Rolled by · DOC':'Bacač · DOC'
      await expect(device.locator('.rollResult .roller')).toHaveText([author,author])
    }
    await page.locator('#lang').click()
    await expect(page.getByLabel('Follow scene changes on the party map')).toBeChecked()
    const listeners=phones.map(p=>p.locator('.collection summary').filter({hasText:/Zvuk igre|Game audio/i}))
    await Promise.all(phones.map((p,i)=>p.getByText(i?'Enable game audio':'Uključi zvuk igre',{exact:true}).click()))
    for(const status of listeners)await expect(status).toContainText(/Playing|Reprodukcija u tijeku/,{timeout:12000})
    const before=await Promise.all(phones.map(p=>p.locator('.playerMap h3').innerText()))
    await page.locator('.script').getByRole('button',{name:'Odmah u Crni Orhidej',exact:true}).click()
    for(const [i,p] of phones.entries())await expect(p.locator('.playerMap h3')).toHaveText(before[i])
    const game=await phones[0].evaluate(()=>JSON.parse(sessionStorage.waitingRoom).game)
    const clubAsset=await page.evaluate(async game=>{
      const state=await fetch('/api/games/'+game+'/audio',{headers:{authorization:'Bearer '+sessionStorage.dmToken}})
      return (await state.json()).mixes.find((m:{scene:string})=>m.scene==='club').tracks[0].asset
    },game)
    const changes=phones.map(p=>p.waitForResponse(r=>r.ok()&&r.url().includes('/assets/'+clubAsset+'/file?')))
    await page.getByRole('button',{name:'Confirm action',exact:true}).click()
    await expect(map).toContainText('Crni Orhidej')
    for(const response of await Promise.all(changes))expect(await response.finished()).toBeNull()
    for(const [i,p] of phones.entries()){
      await expect(p.locator('.playerMap h3')).toContainText('Crni Orhidej')
      await p.locator('.playerMap img').evaluate((img:HTMLImageElement)=>img.decode())
      await expect(listeners[i]).toContainText(/Playing|Reprodukcija u tijeku/)
    }
    // Both players should see only their own starting gear, including after HEX rejoins.
    for(const [i,p] of phones.entries()){
      const sheet=p.locator('.mySheets')
      await sheet.getByRole('button',{name:i===0?'Inventar':'Inventory',exact:true}).click()
      const items=['Medicinski ruksak','Holografska knjiga']
      await expect(sheet).toContainText(items[i])
      await expect(sheet).not.toContainText(items[1-i])
      const search=sheet.locator('.pack input[type=search]')
      for(const [query,name] of (i===0?[['stit','Štit'],['ŠTIT','Štit'],['lancani','Lančani oklop']]:[['bodez','Bodež']])){
        await search.fill(query)
        await expect(sheet.locator('.pack')).toContainText(name)
        await expect(sheet.locator('.pack')).not.toContainText(items[i])
      }
      await search.clear()
      await expect(sheet.locator('.pack')).toContainText(items[i])
      const pack=sheet.locator('.pack')
      await expect(pack.locator('.packList .gearIcon')).toHaveCount(i===0?5:4)
      await pack.getByRole('button',{name:i===0?/^Mre.a$/:'Grid',exact:true}).click()
      const grid=pack.locator('.packGrid')
      for(const width of [320,360,390]){
        await p.setViewportSize({width,height:780})
        const cards=await grid.locator('summary').evaluateAll(nodes=>nodes.map(n=>n.getBoundingClientRect()))
        expect(cards[0].y).toBe(cards[1].y)
        expect(cards[0].right).toBeLessThan(cards[1].left)
        expect(cards[2].y).toBeGreaterThan(cards[0].y)
        const longItem=grid.locator('summary').filter({hasText:items[i]})
        await expect(longItem.locator('.gearCount')).toHaveText('1x')
        expect(await longItem.evaluate(el=>{
          const count=el.querySelector('.gearCount')!
          const range=document.createRange()
          range.selectNodeContents(count)
          const parts=Array.from(range.getClientRects())
          const bottom=el.querySelector('.gearName')!.getBoundingClientRect().bottom
          return parts.length>0 && parts.every(r=>r.top===parts[0].top && r.top>=bottom)
        })).toBe(true)
        expect(await pack.evaluate(el=>el.scrollWidth<=el.clientWidth)).toBe(true)
      }
      await grid.locator('summary').first().click()
      await expect(grid.locator('details[open]')).toBeVisible()
      expect(await grid.evaluate(el=>el.querySelector('details[open]')!.clientWidth>=el.clientWidth-4)).toBe(true)
      await pack.getByRole('button',{name:i===0?'Popis':'List',exact:true}).click()
      await expect(pack.locator('.packList details[open]')).toBeVisible()
      if(i===0)await p.locator('#lang').click()
      await sheet.getByRole('button',{name:'Abilities',exact:true}).click()
      const powers=sheet.locator('.powers')
      const spell=i===0?'Guidance':'Mage Hand'
      const en=i===0?'chosen skill':'move light objects'
      const hr=i===0?'odabranu':'pomicanje'
      const query=powers.locator('input[type=search]')
      await query.fill(en)
      await powers.getByRole('button',{name:new RegExp(spell)}).click()
      await expect(powers.locator('div > p').first()).toContainText(en)
      await query.clear()
      await p.locator('#lang').click()
      await expect(powers.locator('div > p').first()).toContainText(hr)
      await expect(powers).not.toContainText(en)
      const local=i===0?'Vodstvo':'Čarobna ruka'
      await expect(powers.locator('div > p').first()).toContainText(local)
      await expect(sheet.locator('.sheetRoll')).toContainText(i===0?'Medicina':'Opažanje')
      await query.fill(spell)
      await expect(powers.getByRole('button',{name:new RegExp(local)})).toBeVisible()
      await query.fill(i===0?'vodstvo':'carobna ruka')
      await expect(powers.getByRole('button',{name:new RegExp(local)})).toBeVisible()
      await query.clear()
      await p.locator('#lang').click()
      await expect(powers.locator('div > p').first()).toContainText(spell)
    }
    const combat=(action:string,extra={})=>page.evaluate(async ({game,action,extra})=>{
      const url='/api/games/'+game+'/combat'
      const headers={authorization:'Bearer '+sessionStorage.dmToken,'content-type':'application/json'}
      const {version}=await (await fetch(url,{headers})).json()
      const response=await fetch(url,{headers,method:'POST',body:JSON.stringify({
        action,version,actionId:'magic'+version,title:'Magic',confirm:true,...extra,
        participants:[{id:'DOC',initiative:18,show:['name']},{id:'HEX',initiative:10,show:['name']}]
      })})
      if(!response.ok)throw Error(action+' '+response.status)
      return response.json()
    },{game,action,extra})
    await combat('prepare')
    await combat('start')
    const powers=hex.locator('.powers')
    await powers.getByRole('button',{name:/Shield .reaction/}).click()
    await expect(powers).toContainText('Automatic effect')
    await powers.getByLabel('Resource').selectOption(':none')
    hex.once('dialog',d=>d.accept())
    await powers.getByText('Use in combat').click()
    await hex.locator('.mySheets').getByRole('button',{name:'Combat',exact:true}).click()
    await expect(hex.locator('.ownEffects')).toContainText('AC +5')
    await expect(hex.locator('.playerTurn')).toContainText('17')
    const next=await combat('next')
    expect(next.units.find((u:{id:string})=>u.id==='HEX').ac).toBe(12)
    await expect(hex.locator('.ownEffects')).toHaveCount(0)
    await hex.locator('.mySheets').getByRole('button',{name:'Abilities',exact:true}).click()
    await powers.getByRole('button',{name:/Mage Armor .AC 15/}).click()
    await powers.getByLabel('Resource').selectOption(':none')
    hex.once('dialog',d=>d.accept())
    await powers.getByText('Use in combat').click()
    await hex.locator('.mySheets').getByRole('button',{name:'Combat',exact:true}).click()
    await expect(hex.locator('.ownEffects')).toContainText('Mage Armor · time left: 8 h · AC +3')
    await combat('next')
    await combat('next')
    await expect(hex.locator('.ownEffects')).toContainText('7 h 59 min 54 s · AC +3')
    await combat('next')
    const docPowers=phones[0].locator('.powers')
    await docPowers.getByRole('button',{name:/Healing Word: bonus/}).click()
    await docPowers.locator('[name=spellTarget]').selectOption('1')
    await docPowers.getByLabel('Resource').selectOption(':none')
    phones[0].once('dialog',d=>d.accept())
    await docPowers.getByText('Use in combat').click()
    const receipt=docPowers.locator('.healingResult')
    await expect(receipt).toBeInViewport()
    await expect(receipt).toContainText(/[1-4] \+ [1-4] \+ 3 = \d+ HP/)
    for(const device of [phones[0],page]){
      await expect(device.locator('.rollResult').first()).toContainText('2d4+3',{timeout:11000})
    }
    await expect(hex.locator('.rollResult')).not.toContainText(['2d4+3'])
    await docPowers.getByRole('button',{name:/Bless:/}).click()
    const targets=docPowers.locator('input[name=spellTarget]')
    await expect(targets).toHaveCount(2)
    for(const device of [page,phones[0]]){
      const boxes=device===page?page.locator('.dicePanel input[type=checkbox]:visible'):targets
      await expect(boxes.first()).toBeVisible()
      for(const box of await boxes.all()){
        const aligned=await box.evaluate(el=>{
          const label=el.closest('label')!
          const rect=el.getBoundingClientRect()
          const text=Array.from(label.childNodes).find(n=>n.nodeType===3&&n.textContent?.trim())!
          const range=document.createRange()
          range.selectNodeContents(text)
          const caption=range.getBoundingClientRect()
          return rect.width===20&&caption.left>=rect.right&&caption.left-rect.right<18&&
            Math.abs(caption.top+caption.height/2-rect.top-rect.height/2)<4
        })
        expect(aligned).toBe(true)
      }
    }
    await targets.nth(1).locator('..').click()
    await expect(targets.nth(1)).toBeChecked()
    await expect(targets.first()).toBeChecked()
    await docPowers.getByLabel('Resource').selectOption(':none')
    phones[0].once('dialog',d=>d.accept())
    await docPowers.getByText('Use in combat').click()
    await expect(targets.first()).toHaveCount(0,{timeout:4000})
    await phones[0].locator('.mySheets').getByRole('button',{name:'Combat',exact:true}).click()
    await expect(phones[0].locator('.focusSpell')).toContainText('You are concentrating on · Bless')
    await expect(hex.locator('.ownEffects')).toContainText('Bless')
    await expect(hex.locator('.ownEffects')).toContainText('Mage Armor')
    await expect(hex.locator('.focusSpell')).toHaveCount(0)
    await combat('damage',{target:'DOC',amount:4,type:'normal'})
    const warning=phones[0].locator('.concentrationCheck')
    await expect(warning).toContainText(/Concentration check · DC 10/i)
    await expect(hex.locator('.concentrationCheck')).toHaveCount(0)
    await combat('concentration',{target:'DOC',total:10})
    await expect(warning).toHaveCount(0)
    await combat('damage',{target:'DOC',amount:2,type:'normal'})
    const beforeRolls=await combat('concentration',{target:'DOC',total:9})
    await expect(phones[0].locator('.focusSpell')).toHaveCount(0)
    await expect(hex.locator('.ownEffects')).not.toContainText('Bless')
    await expect(hex.locator('.ownEffects')).toContainText('Mage Armor')
    expect(beforeRolls.units.find((u:{id:string})=>u.id==='HEX').ac).toBe(15)
    expect(beforeRolls.current).toBe('DOC')
    for(const [i,face] of ['10','15'].entries()){
      const phone=phones[i]
      const form=phone.locator('.dicePanel form:has(input[name=physical])').first()
      await expect(form.locator('[name=rollKind]')).toHaveCount(0)
      await form.locator('select').filter({has:phone.locator('option[value=all]')}).selectOption('all')
      await form.locator('input[maxlength="100"]').fill('1d20')
      await form.locator('[name=physical]').fill(face)
      phone.once('dialog',d=>d.accept())
      await form.locator('button:not([type=button])').last().click()
      await expect(page.locator('.rollResult strong').first()).toHaveText(face,{timeout:10000})
      const after=await page.evaluate(async game=>(await fetch('/api/games/'+game+'/combat',
        {headers:{authorization:'Bearer '+sessionStorage.dmToken}})).json(),game)
      expect(after).toMatchObject({current:'DOC',round:beforeRolls.round,stats:{turns:beforeRolls.stats.turns}})
    }
    await combat('next')
    await hex.locator('.mySheets').getByRole('button',{name:'Abilities',exact:true}).click()
    await expect(powers.getByRole('button',{name:/Dagger/})).toHaveCount(1)
    await powers.getByRole('button',{name:/Fire Bolt/}).click()
    await expect(powers.locator('[name=spellTarget] option:enabled')).toHaveCount(1)
    await powers.locator('[name=spellTarget]').selectOption('0')
    await powers.getByLabel('Resource').selectOption(':none')
    hex.once('dialog',d=>d.accept())
    await powers.getByText('Use in combat').click()
    await expect(powers.locator('.attackResult')).toContainText('1d20+5')
    for(const device of [hex,page]){
      await expect(device.locator('.rollResult').first()).toContainText('Fire Bolt')
      await expect(device.locator('.rollResult').first()).toContainText('1d20+5')
    }
    await expect(phones[0].locator('.rollResult .attackResult')).toHaveCount(0)
    if(await powers.locator('.attackResult').getByText(/Fire damage/).count()){
      const card=page.locator('.pendingDamage')
      await page.locator('.dicePanel button').filter({hasText:/#\d+.*DOC/}).click()
      await expect(card).toBeVisible()
      const input=card.locator('input')
      expect(Number(await input.inputValue())).toBeGreaterThan(0)
      await input.fill('3')
      await expect(card.locator('output')).toContainText('HP 13 → 10')
      page.once('dialog',d=>d.dismiss())
      await card.locator('button').click()
      await expect(input).toBeEnabled()
      await expect(input).toHaveValue('3')
      page.once('dialog',d=>d.accept())
      await card.locator('button').click()
      await expect(card).toHaveCount(0)
      await expect(phones[0].locator('.playerCard strong').first()).toContainText('10 / 19')
    }
  }finally{
    await Promise.all(phones.map(p=>p.close()))
    if(server.connected)server.disconnect()
    await exited
  }
})
