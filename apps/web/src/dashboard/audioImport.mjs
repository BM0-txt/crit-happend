export function* batches(files){
 let group=[],size=0
 for(const file of files){
   if(group.length && (group.length>=50 || size+file.size>6*1024**2)){
     yield group
     group=[]
     size=0
   }
   group.push(file)
   size+=file.size
 }
 if(group.length)yield group
}
export function metadata(file){
 const parts=(file.webkitRelativePath||file.name).split('/')
 const name=parts.pop()
 return {name,folder:parts.join('/'),categories:[parts[0]?.toLowerCase()==='music'?'music':'sfx']}
}
