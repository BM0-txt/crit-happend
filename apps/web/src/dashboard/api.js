import React from 'react'
export async function api(path,method='GET',data,blob=false){
  const headers={}
  if(sessionStorage.dmToken) headers.Authorization='Bearer '+sessionStorage.dmToken
  if(data) headers['Content-Type']='application/json'
  const response=await fetch('/api'+path,{method,headers,body:JSON.stringify(data),cache:'no-store',signal:AbortSignal.timeout(blob?120000:10000)})
  if(!response.ok) throw response.status
  return blob?response.blob():response.json()
}
// What this server offers: registration rules, PDF export, how files are uploaded.
// Asked once per page; a failed request is asked again next time.
let site
export const siteConfig=()=>site??=api('/config').catch(error=>{site=undefined;throw error})
export function useSiteConfig(){
  const [config,setConfig]=React.useState(null)
  React.useEffect(()=>{siteConfig().then(setConfig,()=>{})},[])
  return config
}
