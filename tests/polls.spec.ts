import {test,expect} from '@playwright/test'
import {spawn} from 'node:child_process'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {once} from 'node:events'
test.use({channel:'chrome'})
test('DM invites selected players, votes and reviews results',async({page,browser})=>{
 test.setTimeout(55000)
 const dir=mkdtempSync(join(tmpdir(),'polls-'))
 const server=spawn(process.execPath,['apps/server/main.ts'],{env:{...process.env,DND_TEST_DIR:dir,DND_BACKUP_DIR:join(dir,'archive'),DND_PORT:'0'},stdio:['ignore','pipe','inherit']})
 const exited=once(server,'exit')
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
  const {game}=await request('POST','/games',{title:'Night'},token)
  const api=(method:string,path:string,data?:unknown)=>request(method,'/games/'+game+path,data,token)
  const {session}=await api('POST','/sessions',{title:'Test'})
  await api('PATCH','/sessions/'+session,{action:'start'})
  async function player(username:string){
    const user=await register(username)
    await api('PUT','/members/'+user.id,{role:'player'})
    const p=await browser.newPage()
    await p.addInitScript(({token,id,game})=>{
      sessionStorage.dmToken=token
      sessionStorage.waitingRoom=JSON.stringify({user:id,game,state:'accepted'})
    },{token:user.token,id:user.id,game})
    return p
  }
  const a=await player('Alpha'),b=await player('Beta')
  await page.addInitScript(t=>{sessionStorage.dmToken=t},token)
  for(const p of [page,a,b]){
    p.setDefaultTimeout(11000)
    p.on('pageerror',e=>errors.push(e.message))
    await p.goto(base+'/?dm')
  }
  await page.getByText('Novo glasanje',{exact:true}).click()
  await page.getByLabel('Pitanje',{exact:true}).fill('Kuda dalje?')
  await page.getByLabel(/Odgovori ·/).fill('Tunel\nKlub')
  await page.getByLabel('@Alpha',{exact:true}).check()
  await page.getByLabel('@Beta',{exact:true}).check()
  page.once('dialog',d=>d.accept())
  await page.getByText('Pokreni glasanje',{exact:true}).click()
  a.once('dialog',d=>d.accept())
  await a.getByRole('button',{name:'Glasaj za Tunel'}).click()
  await expect(page.getByText(/Glasovi 1 /)).toBeVisible({timeout:12000})
  await expect(page.locator('.voteLine progress')).toHaveCount(0)
  b.once('dialog',d=>d.accept())
  await b.getByRole('button',{name:'Glasaj za Klub'}).click()
  await page.getByText(/Rezultati glasanja/).click()
  await page.locator('summary').filter({hasText:'Kuda dalje?'}).click()
  await expect(page.getByText('Izjednačeno · Tunel / Klub')).toBeVisible()
  await expect(page.locator('.voteLine progress')).toHaveCount(2)
  await a.close();await b.close()
  expect(errors).toEqual([])
 }finally{
  server.kill()
  await exited
  rmSync(dir,{recursive:true,force:true})
 }
})
