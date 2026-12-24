// The ground of the Moon is three seconds of sums: see moon/make.js. They need no script of the
// Moon but their own, so they begin while the others are still on their way. Two workers share
// them, and each has about as much to do. On two cores one works after the other, and leaves a
// core to the room.
const groups=['land','soil']
// A worker that has said nothing for so long says nothing any more: its script hangs on a dead line, or the
// system has put it away. A healthy one on a quick computer is silent for a second and a half at most.
const SILENCE=30_000
const work=name=>new Promise(done=>{
  const list=[];let worker,late
  const end=all=>{clearTimeout(late);worker?.terminate();done(all)}
  const listen=()=>{clearTimeout(late);late=setTimeout(end,SILENCE,null)}
  try{
    worker=new Worker(new URL('./moon/worker.js',import.meta.url),{type:'module'})
    worker.onmessage=({data})=>{
      if(data){list.push(data);return listen()}
      performance.mark('moon/'+name);end(list)
    }
    worker.onerror=event=>{event.preventDefault?.();end(null)}
    worker.postMessage(name);listen()
  }catch{end(null)}
})
// Resolves to the pieces, and to the names of the groups that no worker has made. moon/index.js
// makes those in the page. 'before' is an earlier try, and what it has brought is not made again.
export async function sums(cores=8,before=null){
  const {list,left}=await before??{list:[],left:groups},jobs=[]
  for(const name of left){jobs.push(work(name));if(cores<=2)await jobs.at(-1)}
  const made=await Promise.all(jobs)
  return {list:list.concat(...made.map(l=>l??[])),left:left.filter((_,i)=>!made[i])}
}
