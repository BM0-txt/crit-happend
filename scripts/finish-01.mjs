import {spawnSync} from 'node:child_process'
import {dirname,join} from 'node:path'
import {existsSync,readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'

const checkOnly=process.argv.includes('--check')
const cli=join(dirname(process.execPath),'node_modules/npm/bin/npm-cli.js')
function run(bin,args,capture=false){
 const result=spawnSync(bin,args,{encoding:'utf8',stdio:capture?'pipe':'inherit'})
 if(result.error)throw result.error
 if(result.status!==0)throw Error(result.stderr||args.join(' '))
 return result.stdout?.trim()
}
const git=(...args)=>run('git',args,true)
const npm=(...args)=>run(process.execPath,[cli,...args])
const files=[
 '.gitignore','AGENTS.md','EVIDENCIJA.md','README.md','CHANGELOG.md',
 'START-DEV.bat','START-GAME.bat','START-LAN-TEST.bat','SETUP.bat','FINISH-01.bat',
 'package.json','package-lock.json','apps/server/main.ts','apps/web/index.html',
 'apps/web/preview.html','apps/web/src/App.module.css','apps/web/src/main.tsx',
 'apps/web/src/ui.css','apps/web/src/ui.js','campaigns/neon-saints/campaign.json',
 'packages/i18n/ui.js','packages/shared/roll.js','scripts/start.bat','scripts/finish-01.mjs',
 'tests/browser.spec.ts','tests/sync.test.mjs','tests/unit.spec.ts',
 ...git('ls-files','--others','--exclude-standard').split('\n').filter(f=>/^(apps|campaigns|database|packages)\/[a-zA-Z0-9_/-]+\/\.gitkeep$/.test(f))
]
function initial(){
 if(!existsSync('.git')||git('rev-list','--all','--count')!=='0'||git('ls-files','--cached'))
  throw Error('Ovaj postupak je samo za prazan Git repozitorij bez pripremljenih izmjena.')
}
initial()
for(const file of [...files,cli])if(!existsSync(file))throw Error(file)
if(!checkOnly){
 npm('install','--save-dev','--save-exact','vitest@4','--ignore-scripts','--no-audit')
 npm('audit','--audit-level=low')
}
const hash=()=>createHash('sha256').update(files.map(f=>readFileSync(f,'utf8')).join('\0')).digest('hex')
const before=hash()
npm('run','build')
npm('test')
npm('run','unit')
if(before!==hash())throw Error('Datoteke su promijenjene tijekom provjere.')
if(checkOnly){
 console.log('Lokalni testovi OK. Bez instalacije, audita i Git upisa.')
}else{
 initial()
 git('add','--',...files)
 const identity=[]
 for(const [field,value] of [['name','D&D Online'],['email','project@localhost.invalid']]){
  if(spawnSync('git',['config','--get','user.'+field]).status===1)
   identity.push('-c','user.'+field+'='+value)
 }
 console.log(git(...identity,'commit','-m','Faza 01 - lokalni prototip Neon Saints', '--',...files))
 console.log('FAZA 01 OK',git('rev-parse','--short','HEAD'))
}
