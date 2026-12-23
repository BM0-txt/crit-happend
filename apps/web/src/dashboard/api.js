export async function api(path,method='GET',data,blob=false){
  const headers={}
  if(sessionStorage.dmToken) headers.Authorization='Bearer '+sessionStorage.dmToken
  if(data) headers['Content-Type']='application/json'
  const response=await fetch('/api'+path,{method,headers,body:JSON.stringify(data),cache:'no-store',signal:AbortSignal.timeout(blob?30000:10000)})
  if(!response.ok) throw response.status
  return blob?response.blob():response.json()
}
