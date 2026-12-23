import {itinerary,balance} from './programme.js'
import {pickup} from './pickup.js'
import {shuttle,deskNames} from './shuttle.js'
import {script,indexHash} from './script.js'

function stamp(t){
  const n=Math.floor(t)
  return [Math.floor(n/3600),Math.floor(n/60)%60,n%60].map(x=>String(x).padStart(2,'0')).join(':')
}
// Seconds that somebody needs for these words who reads slowly.
export const reading=text=>1.5+.6*text.split(/\s+/).filter(word=>/[\p{L}\d]/u.test(word)).length

// A documentary channel in the listener's ear. The exhibit speakers keep
// their world positions and take priority. The mix never overlaps them.
// 'seen' says which of a note and its machine caption stand on the screen and have to be read.
export function broadcast({read,record,memory,allow,links,listening,wings,enabled,show,describe,seen=note=>note,head=shuttle(read)}){
  const score=itinerary(script,memory,deskNames,Math.floor(Math.random()*2147483647))
  const stats={started:0,complete:0,interrupted:0,missed:0,failed:0,playing:null,pending:null,broadcast:null,level:1,
    reviewed:script.length,candidates:0,position:memory.state.cursor,chapter:null,archive:0}
  let ctx,bus,mix,current=null,epoch=0,due=0,expires=0,started=0,hold=0,until=0,fetching=false,retry=0,card=[]
  function free(){
    return stats.level>0&&enabled()&&allow()&&!listening.busy&&!links.busy&&
      !wings.bank.stats.pending&&!wings.bank.stats.playing&&!wings.clock.stats.pending&&!wings.clock.stats.playing
  }
  function hide(){hold=0;show(null);describe('')}
  function end(natural){
    if(!stats.playing)return
    const r=current
    const t=ctx.currentTime
    const heard=natural||player.stats.seconds>=Math.min(.85,r.duration*.6)
    if(heard)score.commit(r,true)
    if(natural)stats.complete++
    else stats.interrupted++
    stats.playing=stats.broadcast=null;stats.position=memory.state.cursor
    record(natural?'story-end':'story-cut',{id:r.id,seconds:player.stats.seconds,heard})
    current=null
    if(natural){
      const next=script[memory.state.cursor]
      const answer=r.index==null?score.reply():null
      due=t+(answer?Math.max(.3,Math.min(4,answer.wait)):r.index==null?4.6:!next?7:next.chapter!==r.chapter?4:2.45)
      // The words stay until they are read, and the next recording waits for that. Leave
      // the card up while the same people are still talking.
      if(answer){due=Math.max(due,until);hold=due+1.5}
      else{hold=Math.max(t+.75,until);due=Math.max(due,hold+.45)}
    }else{score.leave();hide()}
  }
  function stop(){
    if(!ctx)return
    ++epoch
    end(false)
    current=null;stats.pending=null
    head.stop();player.halt()
    hide()
    due=ctx.currentTime+1.75
  }
  // Duck downstream of per-cut loudness correction, so a new cut cannot
  // undo the guide mix. A requested tape also cancels outstanding reads.
  function level(value){
    const previous=stats.level
    if(value===previous)return
    stats.level=value
    if(!ctx)return
    mix.gain.setTargetAtTime(value,ctx.currentTime,value < previous ? .012 : .16)
    if(value===0)stop()
    else if(previous===0)due=ctx.currentTime+.32
  }
  const player=pickup(head,{
    output(){
      if(!current||!free())throw Error('Exhibit has priority')
      return {context:ctx,bus}
    },
    onChange(s){
      if(stats.playing&&!s.playing&&!s.pending)end(true)
    }
  })
  async function load(){
    fetching=true
    try{
      const index=JSON.parse(new TextDecoder().decode(await read('./programme.json',indexHash)))
      score.load(index)
      stats.candidates=index.count
    }catch{
      retry=ctx.currentTime+30
      record('programme-unavailable','index')
    }finally{fetching=false}
  }
  function unavailable(r){
    stats.failed++
    record('story-unavailable',r.id??r.start)
    score.commit(r,false)
    stop()
  }
  async function start(r){
    current=r
    const ticket=++epoch
    stats.pending=r.id??String(r.start)
    expires=ctx.currentTime+6
    try{
      const cue=await head.seek(r.channel.split(' ')[0],r.start)
      if(ticket!==epoch)return
      if(!free()){stop();return}
      if((r.id&&cue.id!==r.id)||!cue.playable||!cue.retained||cue.desk!==r.channel||
          cue.start!==r.start||cue.clipSeconds!==r.duration||r.phrase!=null&&cue.status!=='speech')
        throw Error('Clock or channel changed')
      r.id=cue.id
      if(memory.has(r.id)){score.commit(r,true);stop();return}
      const ok=await player.play()
      if(ticket!==epoch)return
      if(!ok||player.stats.uncertainty!==2.5)throw Error('Unverified cue')
      if(!free()){stop();return}
      started=ctx.currentTime;stats.pending=null;stats.playing=r.id
      stats.broadcast={id:r.id,channel:r.channel,title:r.chapter}
      stats.started++;stats.chapter=r.chapter
      if(r.phrase!=null)stats.archive++
      const clock=stamp(r.start),words=cue.status==='speech'&&cue.caption||''
      hold=0
      // What the last card said already is not read again.
      until=started+reading(seen([r.chapter,r.line].filter(text=>!card.includes(text)).join(' '),words))
      card=[r.chapter,r.line]
      show({title:r.chapter,clock,channel:r.channel,line:r.line})
      // The words first, and below them who wrote them and where they are from.
      describe((words?'“'+words+'”\nMachine caption':'No machine caption')+' · '+r.channel+' · '+clock+' ±2.5 s · '+r.id)
      record('story',{id:r.id,channel:r.channel,start:r.start,duration:r.duration,
        chapter:r.chapter,gain:stats.gain,level:stats.level,kind:r.index!=null?'reviewed':'archive',phrase:r.phrase})
    }catch{
      if(ticket===epoch)unavailable(r)
    }
  }
  function update(){
    if(!ctx)return
    const t=ctx.currentTime
    if(hold&&t>hold)hide()
    if(!stats.level||!enabled()){if(current||hold)stop();return}
    if(ctx.state!=='running')return
    if(!stats.candidates&&!fetching&&t>=retry)void load()
    if(!free()){
      if(current)stop()
      due=Math.max(due,t+1.35)
      return
    }
    if(stats.pending&&t>=expires){unavailable(current);return}
    if(current||t<due)return
    const r=score.next()
    if(r)void start(r)
    else due=t+(stats.candidates?30:1)
  }
  function init(context){
    ctx=context
    const input=ctx.createGain()
    input.gain.value=0
    mix=ctx.createGain()
    mix.gain.value=stats.level
    input.connect(mix)
    mix.connect(ctx.destination)
    bus={input,active(){},balance(samples){
      stats.gain=balance(samples)
      input.gain.value=stats.gain
    }}
    due=ctx.currentTime+1.1
  }
  return {stats,stop,init,update,level,enabled}
}
