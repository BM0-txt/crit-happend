export function searchKey(text){
  return text.trim().toLowerCase().normalize('NFD').replace(/\p{M}/gu,'').replace(/đ/g,'d')
}
