// Browser check of a hosted deployment: the real page signs a DM up with the setup
// key, creates a Neon Saints game, opens the live channel and imports a sound
// folder, which sends the file from the browser straight to the store.
// Usage: BASE=https://address SETUP_KEY=key [SHARE=token of a Vercel share link] node scripts/check-hosted-browser.mjs
// It leaves one test game, one test account with a discarded password and one small sound behind.
import {chromium} from '@playwright/test'
import {randomBytes} from 'node:crypto'
import {mkdirSync,mkdtempSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'

const {BASE,SETUP_KEY,SHARE}=process.env
if(!BASE||!SETUP_KEY){console.error('BASE and SETUP_KEY are required');process.exit(2)}
let failed=0
function report(ok,name,detail=''){
  if(!ok)failed++
  console.log((ok?'ok   ':'FAIL ')+name.padEnd(52)+detail)
}
const tag=randomBytes(3).toString('hex'),dir=mkdtempSync(join(tmpdir(),'hosted-check-'))
const browser=await chromium.launch({channel:'chrome'})
try{
  const page=await browser.newPage()
  page.setDefaultTimeout(20000)
  const errors=[],stored=[],live=[],refused=[]
  page.on('pageerror',error=>errors.push(error.message))
  page.on('console',message=>{if(message.type()==='error')errors.push(message.text())})
  // Requests that leave the site: only the object store may be among them.
  page.on('response',response=>{
    const url=new URL(response.url())
    if(url.origin!==BASE&&url.protocol.startsWith('http'))stored.push(response.request().method()+' '+url.host+' '+response.status())
    else if(response.status()>=400)refused.push(response.request().method()+' '+url.pathname+' '+response.status())
  })
  page.on('websocket',socket=>{
    const entry={url:socket.url(),ready:false,closed:false}
    live.push(entry)
    socket.on('framereceived',frame=>{if(frame.payload==='ready')entry.ready=true})
    socket.on('close',()=>{entry.closed=true})
  })
  const click=name=>page.getByRole('button',{name,exact:true}).click()
  const step=async(name,run)=>{
    try{report(true,name,await run()??'')}
    catch(error){report(false,name,String(error.message).split('\n')[0].slice(0,140));throw error}
  }
  await step('page opens on the sign-in form',async()=>{
    await page.goto(BASE+(SHARE?'/?_vercel_share='+encodeURIComponent(SHARE):'/'))
    await page.getByLabel('Korisničko ime').waitFor()
    await page.getByLabel(/Ključ za postavljanje/).waitFor()
  })
  await step('DM signs up with the setup key',async()=>{
    await page.getByLabel('Korisničko ime').fill('proba-web-'+tag)
    await page.getByLabel(/Lozinka/).fill(randomBytes(12).toString('hex'))
    await page.getByLabel(/Ključ za postavljanje/).fill(SETUP_KEY)
    await click('Registriraj se')
    await page.getByLabel('Naziv igre').waitFor()
  })
  await step('new Neon Saints game opens',async()=>{
    await page.getByLabel('Naziv igre').fill('Dimni test preglednika '+tag)
    const at=performance.now()
    await click('Kreiraj igru')
    await page.getByText(/^Materijali igre/).waitFor()
    return Math.round(performance.now()-at)+' ms'
  })
  await step('live channel answers ready',async()=>{
    const until=Date.now()+15000
    while(!live.some(socket=>socket.ready)&&Date.now()<until)await page.waitForTimeout(200)
    if(!live.some(socket=>socket.ready))throw Error('no ready frame, sockets: '+JSON.stringify(live))
    return new URL(live.find(socket=>socket.ready).url).pathname
  })
  await step('sound folder is reviewed and imported',async()=>{
    const folder=join(dir,'Sounds')
    mkdirSync(folder)
    // A valid short WAV with random samples, so the bytes are new to the store.
    const wav=Buffer.concat([Buffer.alloc(44),randomBytes(200000)])
    wav.write('RIFF');wav.writeUInt32LE(wav.length-8,4);wav.write('WAVEfmt ',8)
    wav.writeUInt32LE(16,16);wav.writeUInt16LE(1,20);wav.writeUInt16LE(1,22)
    wav.writeUInt32LE(8000,24);wav.writeUInt32LE(8000,28)
    wav.writeUInt16LE(1,32);wav.writeUInt16LE(8,34);wav.write('data',36);wav.writeUInt32LE(200000,40)
    writeFileSync(join(folder,'proba-'+tag+'.wav'),wav)
    await page.getByText(/^Materijali igre/).click()
    await page.getByText(/Zvukovi i glazba · Uvoz/).click()
    await page.getByLabel('Mapa zvukova').setInputFiles(folder)
    await page.getByText('Pregledano: 1',{exact:true}).waitFor()
    await click('Uvezi u igru (1)')
    await page.getByText('Uvezeno u igru: 1',{exact:true}).waitFor()
  })
  report(stored.some(line=>/^PUT .* 200$/.test(line)),'the browser sent the file straight to the store',[...new Set(stored)].join(', '))
  report(!refused.length,'no refused requests',[...new Set(refused)].join(', ').slice(0,200))
  report(!errors.length,'no page errors',errors.slice(0,3).join(' | ').slice(0,200))
}catch{}
finally{
  await browser.close()
  rmSync(dir,{recursive:true,force:true})
}
console.log(failed?failed+' check(s) failed':'all checks passed')
process.exit(failed?1:0)
