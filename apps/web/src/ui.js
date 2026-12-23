export function readLanguage(){
 try{
   const value=sessionStorage.getItem('dnd.preview.language')??localStorage.getItem('lang')
   return value==='en'?'en':'hr'
 }catch{return 'hr'}
}
export function saveLanguage(lang){
 try{sessionStorage.setItem('dnd.preview.language',lang)}catch{}
 document.documentElement.lang=lang
}
export function mount(root,labels,onLanguage=()=>{}){
 let lang='hr',socket,state,timer,waiting=false
 function choose(value){
   lang=value==='en'?'en':'hr'
   saveLanguage(lang)
   onLanguage(lang)
 }
 choose(readLanguage())
 function draw(){
 const t=labels[lang], live=socket?.readyState===1 && state
 root.innerHTML=`<header>D&D ONLINE　 /　 ${t[0]} <button id="lang">${lang==='hr'?'EN':'HR'}</button></header>
 <article><small>01　 /　 ${state?.campaign.previewScene??'…'}</small><h1>NEON <em>SAINTS</em></h1>
 <small>${t[3]}</small><section>${(state?.campaign.characters??[]).map(c=>'<b>'+c+'</b>').join('')}</section>
 <aside><strong>${state?.value??'–'}</strong><div>${t[4]}<br><small>${t[6]} #${state?.version??0}</small></div>
 <button id="roll" ${live&&!waiting?'':'disabled'}>${t[5]}</button></aside></article>
 <footer>${live?'● '+t[1]:t[2]}　 /　 ${state?.dev?t[7]:t[8]}</footer>`
 root.querySelector('#lang').onclick=()=>{choose(lang==='hr'?'en':'hr');draw()}
 root.querySelector('#roll').onclick=()=>{
 const id=Array.from(crypto.getRandomValues(new Uint8Array(18)),b=>b.toString(16).padStart(2,'0')).join('')
 socket.send(JSON.stringify({type:'roll',id,version:state.version}))
 waiting=true;draw()
 }
 }
 function connect(){
 socket=new WebSocket('ws://'+location.host+'/live'+(/^#[a-f0-9]{12}$/.test(location.hash)?'/'+location.hash.slice(1):''))
 socket.onmessage=e=>{state=JSON.parse(e.data);waiting=false;draw()}
 socket.onclose=()=>{draw();timer=setTimeout(connect,1000)}
 }
 draw();connect()
 return ()=>{clearTimeout(timer);socket.onclose=null;socket.close()}
}
