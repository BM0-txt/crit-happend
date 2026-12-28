import {test,expect} from '@playwright/test'
import {spawn} from 'node:child_process'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {once} from 'node:events'
test.use({channel:'chrome'})
test.use({deviceScaleFactor:0.65})
test('DM panel layout',async({page})=>{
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

  for(const [id,title] of [['map','Karta'],['group','Grupa'],['party','Povezani igrači'],['dice','Kockice']]){
    await page.setViewportSize({width:1366,height:768})
    await page.locator('.dmSections').getByRole('button',{name:title,exact:true}).click({timeout:3000})
    const panel=page.locator('[data-work='+id+']')
    if(id==='map')await expect(panel.locator('img').first()).toBeVisible()
    if(id==='dice')await expect(panel.locator('.dicePanel')).toBeVisible()
    for(const [width,height] of [[1366,768],[1024,768],[390,844]]){
      await page.setViewportSize({width,height})
      const problems=await panel.evaluate((el,id)=>{
        const issues=[]
        if(el.scrollWidth>el.clientWidth+1||document.documentElement.scrollWidth>innerWidth)issues.push('horizontal overflow')
        const selector={map:'.mapFrame',group:'.health',dice:'.rollComposer>button',party:'.party'}[id]!
        const controls=el.querySelectorAll(selector)
        if(controls.length!==(id==='group'?4:1))issues.push('missing controls')
        const bottom=el.getBoundingClientRect().bottom
        for(const control of controls){
          const rect=control.getBoundingClientRect()
          if(!rect.height||rect.bottom>bottom+1)issues.push(selector)
        }
        return issues
      },id)
      expect(problems,id+' '+width).toEqual([])
    }
    if(id==='group'){
      await page.setViewportSize({width:1366,height:768})
      const doc=panel.locator('[data-character=DOC]')
      await doc.locator('.health').click()
      await expect(doc.getByLabel('Iznos')).toBeVisible()
      await expect(doc.locator('.health')).toHaveAttribute('aria-expanded','true')
      await expect(doc.getByLabel('Iznos')).toBeInViewport()
      await doc.locator('.health').click()
    }
  }
 }finally{server.kill();await exited;rmSync(dir,{recursive:true,force:true})}
})
