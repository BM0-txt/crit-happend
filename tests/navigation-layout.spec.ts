import {test,expect} from '@playwright/test'
import {spawn} from 'node:child_process'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {once} from 'node:events'
test.use({channel:'chrome'})

test('Stable header and menu across DM tools',async({page})=>{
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

  const menu=page.locator('.dmSections')
  const positions=()=>page.evaluate(()=>{
    const top=(q:string)=>Math.round(document.querySelector(q)!.getBoundingClientRect().top)
    return [top('main.dm>header'),top('main.dm>header a'),top('.dmSections'),window.scrollY]
  })
  for(const [width,height] of [[1920,1080],[1366,768],[1280,720],[1024,768],[390,844]]){
    await page.setViewportSize({width,height})
    const initial=await positions()
    expect(initial[0],String(width)).toBe(0)
    expect(initial[3]).toBe(0)
    await expect(menu.locator('button')).toHaveCount(15)
    const buttons=menu.locator('button')
    for(let i=0;i<await buttons.count();i++){
      const button=buttons.nth(i)
      const title=await button.innerText()
      await button.click()
      await page.evaluate(()=>new Promise<void>(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))))
      const actual=await positions()
      expect(actual,width+' '+title).toEqual(initial)
      const tool=page.locator('.dmTool:popover-open')
      if(await tool.count())await page.keyboard.press('Escape')
    }
  }

 }finally{server.kill();await exited;rmSync(dir,{recursive:true,force:true})}
})
