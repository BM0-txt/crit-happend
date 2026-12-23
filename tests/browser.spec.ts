import {test,expect} from '@playwright/test'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
test('HR and EN',async({browser})=>{
 const dir=mkdtempSync(join(tmpdir(),'dnd09-'))
 const server=spawn(process.execPath,['apps/server/main.ts'],{
  env:{...process.env,DND_TEST_DIR:dir,DND_BACKUP_DIR:join(dir,'archive'),DND_PORT:'0'},
  stdio:['ignore','pipe','inherit']
 })
 const exited=once(server,'exit')
 try{
 const [line]=await once(server.stdout,'data',{signal:AbortSignal.timeout(15000)})
 const base=line.toString().trim()
 const context=await browser.newContext({locale:'de-DE'})
 await context.addInitScript(()=>{
   const Native=window.WebSocket
   window.WebSocket=class extends Native{
     constructor(url:string|URL,protocols?:string|string[]){
       super(url,protocols)
       if(String(url).includes('/live'))(window as any).testSocket=this
     }
   }
 })
 const a=await context.newPage(),b=await context.newPage()
 await Promise.all([a.goto(base),b.goto(base)])
 await b.locator('#lang').click()
 await expect(b.locator('footer')).toContainText('Connected')
 await expect(a.locator('footer')).toContainText('Povezano')
 await expect(a.locator('aside small')).toHaveText('Bacanje #0')
 await expect(b.locator('aside small')).toHaveText('Roll #0')
 await a.locator('#roll').click()
 await expect(a.locator('aside small')).toHaveText('Bacanje #1')
 await expect(b.locator('aside small')).toHaveText('Roll #1')
 await expect(b.locator('strong')).toHaveText(await a.locator('strong').innerText())
 await Promise.all([a.reload(),b.reload()])
 await expect(a.locator('html')).toHaveAttribute('lang','hr')
 await expect(b.locator('html')).toHaveAttribute('lang','en')
 await expect(a.locator('.dm-link')).toHaveText('DM ploča →')
 await expect(b.locator('.dm-link')).toHaveText('DM dashboard →')
 await expect(b.locator('footer')).toContainText('Connected')
 await b.evaluate(()=>(window as any).testSocket.close())
 await expect(b.locator('footer')).toContainText('Connecting')
 await expect(b.locator('aside small')).toHaveText('Roll #1')
 await expect(b.locator('footer')).toContainText('Connected')
 await expect(a.locator('footer')).toContainText('Povezano')
 await expect(b.locator('strong')).toHaveText(await a.locator('strong').innerText())
 await b.locator('.dm-link').click()
 await expect(b.locator('html')).toHaveAttribute('lang','en')
 await b.getByLabel('Username').fill('TestDM')
 await b.locator('#lang').click()
 await expect(b.getByLabel('Korisničko ime')).toHaveValue('TestDM')
 await expect(b.locator('html')).toHaveAttribute('lang','hr')
 await expect(b.getByRole('heading',{name:'Prijava za DM-a'})).toBeVisible()
 await b.locator('#lang').click()
 await b.reload()
 await expect(b.getByRole('heading',{name:'DM sign-in'})).toBeVisible()
 await b.locator('header a').click()
 await expect(b.locator('footer')).toContainText('Connected')
 await expect(a.locator('footer')).toContainText('Povezano')
 await context.close()
 }finally{
  server.kill()
  await exited
  rmSync(dir,{recursive:true,force:true})
 }
})

