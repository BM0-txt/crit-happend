import {test,expect} from '@playwright/test'
import {spawn} from 'node:child_process'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {once} from 'node:events'
test.use({channel:'chrome'})

test('DM tools, session and settings layout',async({page})=>{
 test.setTimeout(60000)
 const dir=mkdtempSync(join(tmpdir(),'dnd04-'))
 const server=spawn(process.execPath,['apps/server/main.ts'],{env:{...process.env,DND_TEST_DIR:dir,DND_BACKUP_DIR:join(dir,'archive'),DND_PORT:'0'},stdio:['ignore','pipe','inherit']})
 const exited=once(server,'exit')
 try{
  page.on('pageerror',err=>console.error(err.message))
  const [line]=await once(server.stdout,'data')
  const click=name=>page.getByRole('button',{name,exact:true}).click({timeout:4000})
  await page.goto(line.toString().trim()+'/?dm')
  await page.getByLabel('Korisničko ime').fill('TestDM')
  await page.getByLabel(/Lozinka/).fill('test-only-12345')
  await click('Registriraj se')
  await page.getByLabel('Naziv igre').fill('Neon')
  await expect(page.getByLabel('Početni listovi')).toHaveValue('neon-saints')
  await click('Kreiraj igru')
  await expect(page.getByLabel('Tekst za čitanje')).toHaveValue(/Vanta-9/)
  await page.getByLabel('Naziv sesije').fill('Prva')
  await click('Dodaj sesiju')
  await click('Pokreni')
  await page.locator('header').getByRole('button',{name:'Novi Dashboard'}).click()
  await expect(page.locator('.dmLocation')).toContainText('Neon')
  await expect(page.locator('.sceneMini img').first()).toHaveJSProperty('naturalWidth',1535)
  await expect(page.locator('.partyReadout>section')).toHaveCount(4)

  for(const [id,title] of [['sessions','Sesije'],['settings','Postavke'],['approvals','Odobrenja'],['polls','Glasanja'],['prep','Priprema'],['cast','Likovi i NPC'],['journal','Dnevnik'],['sound','Soundboard']]){
    await page.setViewportSize({width:1366,height:768})
    await page.locator('.dmSections').getByRole('button',{name:title,exact:true}).click({timeout:3000})
    const panel=page.locator(id==='settings'?'.dmSettings':id==='sound'?'.soundboard':'[data-work='+id+']')
    await expect(panel).toBeVisible()
    if(id==='journal')await expect(panel.locator('.logFilters')).toBeVisible()
    for(const [width,height] of [[1366,768],[1024,768],[390,844]]){
      await page.setViewportSize({width,height})
      if(id==='prep'&&width===1366){
        await expect(panel.locator('.checkRow').first()).toHaveClass(/warn/)
        await expect(panel.locator('.checkRow').nth(3)).toBeInViewport()
      }
      if(id==='settings'){
        for(const section of await panel.locator(':scope > details, details.collection').all()){
          const summary=section.locator(':scope > summary')
          await summary.click()
          await expect(section).toHaveAttribute('open','')
          expect(await panel.evaluate(el=>el.scrollWidth-el.clientWidth),section+' '+width).toBeLessThanOrEqual(1)
          await summary.click()
        }
      }
      if(id==='sessions')await expect(panel.locator('input[name=scheduled]')).toBeInViewport()
      const first=panel.locator(id==='settings'?'summary':id==='sessions'?'article small':id==='prep'?'.checkRow':id==='approvals'||id==='polls'?'.decisions small':id==='cast'?'.castLayout button':id==='journal'?'.logEntry':'.mix-panel button').first()
      await expect(first).toBeVisible()
      expect(await panel.evaluate(el=>el.scrollWidth-el.clientWidth),id+' '+width).toBeLessThanOrEqual(1)
      expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(1)
      await expect(first).toBeInViewport()
    }
    if(id==='settings')await panel.locator('.dmSettingsTitle button').click()
    if(id==='cast'){
      await page.setViewportSize({width:1366,height:768})
      await panel.locator('.castLayout button').first().click()
      await expect(panel.locator('.castLayout h2')).toBeVisible()
      await expect(panel.locator('.castLayout button[aria-pressed=true]')).toHaveCount(1)
    }
  }
 }finally{server.kill();await exited;rmSync(dir,{recursive:true,force:true})}
})
