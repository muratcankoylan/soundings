// The recorder of the museum, without a sound. A test says how it behaves: 'run', 'lost'
// for tapes that never come, 'still' for a computer whose sound stands still.
const any=new Proxy(function(){},{get:(o,k)=>k===Symbol.toPrimitive?()=>0:k==='then'?undefined:any,apply:()=>any,set:()=>true})
export function recorder(){
  const r={now:0,tapes:'run',from:0,was:0,
    // What is wired together for a sound does nothing, whatever is asked of it.
    ctx:new Proxy({state:'running',sampleRate:8000,createBuffer:(c,n,rate)=>({getChannelData:()=>new Float32Array(n),duration:n/rate})},
      {get:(o,k)=>k==='currentTime'?r.now:k in o?o[k]:()=>any,set:()=>true}),
    // The long tapes with the crew's own voices.
    reel:{s:null,load:()=>r.tapes==='lost'?new Promise(()=>{}):Promise.resolve(),
      async play(s,from){r.reel.s=s;r.from=s.cuts[from].at;r.was=r.now;r.heard?.(s);return true},halt(){r.reel.s=null},
      get seconds(){return r.reel.s?(r.tapes==='still'?0:r.now-r.was)+r.from:0},get playing(){return !!r.reel.s&&r.reel.seconds<r.reel.s.seconds}},
    // The archive, five seconds at a time. In every one of them somebody speaks.
    desk:{current:null,async seek(code,t){const k=Math.floor(t/5);return r.desk.current={id:code+k,code,desk:code,start:k*5,end:k*5+5,playable:true,clipSeconds:3,caption:'uh roger',status:'speech'}},
      async step(){return r.desk.seek(r.desk.current.code,r.desk.current.start+5.1)},stop(){}},
    player:{until:0,stats:{get playing(){return r.player.until>r.now},pending:false},async play(){r.player.until=r.now+3;return true},halt(){r.player.until=0}},
    tape:()=>({head:r.desk,player:r.player,reel:r.reel})}
  return r
}
