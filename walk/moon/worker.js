import {pieces} from './make.js'
const buffers=v=>ArrayBuffer.isView(v)?[v.buffer]:v&&typeof v==='object'?Object.values(v).flatMap(buffers):[]
onmessage=({data:group})=>{
  // The relief is needed again for the next piece, so only a copy leaves.
  for(const [name,value] of pieces(group))postMessage([name,value],name==='ground'?[]:buffers(value))
  postMessage(null)
}
