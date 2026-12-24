// Mission tapes on a page outside the museum: the map and the paper. The same cuts, the same archive and the same check
// as in the museum: see archive.js and walk/shuttle.js. Nothing of it is loaded before somebody wants to hear it.
const ARCHIVE='https://huggingface.co/datasets/MuratcanKoylan/soundings-apollo-11/resolve/756173e636b84eb1e636dfed7d574c68974b592f/radio/'
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v))

// Cuts that lie side by side in the archive come in one piece. The President's call is 47 cuts, and that is three.
export function pieces(table,cuts){
  const of=new Map()
  for(const s of table){
    let last=null
    for(const {id} of s.cuts){
      const [part,start,length,,mounted]=cuts[id];if(mounted){last=null;continue}
      if(last?.part!==part||last.end!==start)last={part,start}
      last.end=start+length;last.last=id;of.set(id,last)
    }
  }
  return of
}

// 'table' holds the stretches of tape and 'cuts' says where each cut of them lies: [part, start, length, digest, whether
// the museum has it itself]. What comes back is what walk/reel.js asks for.
export function deck(context,table,cuts){
  const input=context.createGain(),piece=pieces(table,cuts);input.connect(context.destination)
  async function bring({part,start,end},signal){
    const r=await fetch(ARCHIVE+String(part).padStart(4,'0')+'.bin',{headers:{Range:`bytes=${start}-${end-1}`},credentials:'omit',referrerPolicy:'no-referrer',signal})
    if(!r.ok)throw Error('The archive does not answer')
    const bytes=await r.arrayBuffer();return r.status===206?bytes:bytes.slice(start,end)
  }
  async function cut(id,code,signal){
    const [,start,length,digest,mounted]=cuts[id],from=piece.get(id);let bytes
    if(mounted){const r=await fetch(`../museum/radio/${id}.mp3`,{signal});if(!r.ok)throw Error('The museum does not answer');bytes=await r.arrayBuffer()}
    else{
      const mine=from.bytes??=bring(from,signal);if(id===from.last)from.bytes=null
      try{bytes=(await mine).slice(start-from.start,start-from.start+length)}catch(error){if(from.bytes===mine)from.bytes=null;throw error}
    }
    const sum=[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(b=>b.toString(16).padStart(2,'0')).join('')
    if(bytes.byteLength!==length||sum!==digest)throw Error('This is not the recording')
    return {bytes}
  }
  // The desks recorded at very different levels. This only sets the volume.
  const bus={input,active(){},balance(pcm){let sum=0;for(let i=0;i<pcm.length;i+=7)sum+=pcm[i]*pcm[i];input.gain.setTargetAtTime(clamp(.1/Math.max(Math.sqrt(sum/Math.ceil(pcm.length/7)),.004),.35,3.6),context.currentTime,.004)}}
  return {head:{cut},output:()=>({context,bus})}
}
