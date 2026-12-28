import {test,expect} from '@playwright/test'
import {spawn} from 'node:child_process'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {once} from 'node:events'
test.use({channel:'chrome'})
test.use({deviceScaleFactor:0.65})
test('Private map layer controls',async({page})=>{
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

  await page.setViewportSize({width:1366,height:768})
  await page.locator('.dmSections').getByRole('button',{name:'Karta',exact:true}).click()
  const panel=page.locator('[data-work=map]')
  const layers=panel.locator('.mapPicker>label input[type=checkbox]')
  const tools=panel.locator('.mapTools')
  await layers.check()
  await expect(tools).toBeVisible()
  await expect(panel.locator('.mapFrame img')).toHaveJSProperty('naturalWidth',1535)
  for(const [width,height] of [[1366,768],[1280,720],[1024,768],[390,844]]){
    await page.setViewportSize({width,height})
    const frame=panel.locator('.mapFrame')
    const visible=await frame.evaluate(el=>{
      const r=el.getBoundingClientRect(), p=el.closest('[data-work]')!.getBoundingClientRect()
      return r.bottom-p.bottom
    })
    expect(visible,String(width)).toBeLessThanOrEqual(1)
    for(const button of await tools.getByRole('button').all()){
      await button.click()
      const options=panel.locator('.mapOptions')
      await expect(options).toBeVisible()
      expect(await options.evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1)
      if(await options.locator('[data-token-row]').count()){
        await expect(options.locator('[data-token-row] strong').first()).toHaveCSS('font-size','15px')
        await options.getByRole('button',{name:'Pomakni DOC',exact:true}).click()
        await options.getByRole('button',{name:'Odustani'}).click()
      }
      await button.click()
      await expect(options).toBeHidden()
    }
  }
  await layers.uncheck()
  await expect(tools).toHaveCount(0)
  await expect(panel.locator('.mapFrame img')).toBeVisible()
  await expect(panel.locator('[data-token-row]')).toHaveCount(0)
 }finally{server.kill();await exited;rmSync(dir,{recursive:true,force:true})}
})
