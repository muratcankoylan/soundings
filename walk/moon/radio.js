// The radio at the minute that it is outside. The archive holds ten minutes here
// and ten minutes there. In between the helmet stays silent, because nothing was
// kept. No voice is ever played at a time that is not its own.
import {stretches as moonwalk} from './voices.js'

const AHEAD=1.2 // seconds in which a cut may still be joined at its own start
const PATIENCE=8 // seconds without the tape that is due, until the visitor is told
// The table of voices.js, spread out: when each stretch begins on the one clock.
export function unfold(table=moonwalk){
  return table.map(([title,code,segment,shift,seconds,first,words])=>{
    const start=segment+first[0]/16000
    return {title,code,at:start+shift,start,seconds,words,cuts:first.map(n=>({id:`radio-${code.slice(2).replace('.','-')}-${segment}-${n}`,at:(n-first[0])/16000}))}
  })
}

// 'head' finds a cut by desk and mission time (shuttle.js), 'player' sounds it
// (pickup.js) and 'reel' sounds a whole stretch (reel.js). In the hours of the
// moonwalk the stretches are known one by one. In every other hour the 'desks'
// are asked in turn, and the first with a voice is heard.
export function createRadio({head,player,reel=null,desks,kept,table=[],record=()=>{},issue=()=>{}}){
  let on=false,job=0,next=null,busy=false,rest=0,heard=null,free=0,ready=null,late=0,lost=false,silent=0,asked=0,coming=0
  // A tape did not come. Minutes that nobody recorded are something else.
  function miss(error){
    if(lost||error.name==='AbortError'||error instanceof RangeError)return
    lost=true;issue('The radio could not be tuned.')
  }
  const covered=t=>kept.some(([a,b])=>t>=a&&t<b)
  const plan=reel?table:[],blocks=[]
  // The plan is whole within its own hours: the landing, and the walk.
  for(const s of plan){const b=blocks.at(-1),end=s.at+s.seconds;if(b&&s.at-b[1]<3600)b[1]=end;else blocks.push([s.at,end])}
  const planned=t=>blocks.some(([a,b])=>t>a-40&&t<b)
  // The next stretch of speech on this desk that starts at 't' or later.
  async function find(code,t){
    let r=await head.seek(code,t)
    for(let i=0;r&&i<60;i++){
      if(r.start>t+45)return null
      if(r.playable&&r.status==='speech'&&r.start>=t-AHEAD)return r
      r=await head.step(1)
    }
    return null
  }
  async function look(t){
    const mine=++job;busy=true
    try{
      let best=null
      for(const code of desks){
        const r=await find(code,t).catch(error=>{if(error.name==='AbortError')throw error;miss(error);return null})
        if(mine!==job)return
        // A desk further down the list needs a clear lead to be chosen.
        if(r&&(!best||r.start<best.start-3))best=r
        if(best&&best.start<t+2)break
      }
      next=best;if(!best)rest=8
    }catch{if(mine===job)rest=4}
    finally{if(mine===job)busy=false}
  }
  async function sound(r,until=r.start+AHEAD*2){
    const mine=++job;busy=true;next=null;late=until
    try{
      const same=await head.seek(r.code,r.start+.001)
      if(mine!==job)return
      if(same.id!==r.id)throw Error('The tape moved')
      const ok=await player.play()
      if(mine!==job)return
      if(!ok){rest=3;lost||=!!player.stats.error;return}
      lost=false;silent=0
      heard={id:r.id,desk:r.desk,code:r.code,at:r.start,seconds:r.clipSeconds,caption:r.caption,playing:true}
      record('outside/radio',r.id)
    }catch(error){if(mine===job){rest=6;miss(error)}}
    finally{if(mine===job)busy=false}
  }
  // A whole stretch, from its cut number 'from', which is due in 'wait' seconds.
  async function run(s,from=0,wait=null){
    const mine=++job;busy=true;next=null
    try{
      const ok=await reel.play(s,from,wait)
      if(mine!==job)return false
      if(ok){
        lost=false;silent=0
        heard={id:s.cuts[from].id,stretch:s,title:s.title,desk:s.code,code:s.code,at:s.at+s.cuts[from].at,seconds:s.seconds-s.cuts[from].at,caption:null,playing:true}
        record('outside/radio',s.cuts[from].id)
      }else rest=wait===null?2:.2
      return ok
    }catch(error){if(mine===job){heard=null;rest=5;miss(error)}return false}
    finally{if(mine===job)busy=false}
  }
  function stop(){++job;busy=false;next=null;heard=null;free=0;ready=null;player.halt();reel?.halt();head.stop()}
  const sounding=()=>!!(player.stats.playing||player.stats.pending||reel?.playing)
  // What the plan has for this second: a stretch to wait for, or one to join.
  function due(clock){
    const s=plan.find(s=>s.at+s.seconds>clock+.8);if(!s)return null
    if(clock<s.at+AHEAD)return {s,from:0,at:s.at}
    const from=s.cuts.findIndex(c=>s.at+c.at>=clock-.3)
    if(from<0)return {s:null,from:0,at:s.at+s.seconds}
    return {s,from,at:s.at+s.cuts[from].at}
  }
  return {
    covered,stop,
    get heard(){return heard},get next(){return next},
    // The stretch that comes next in the plan lies ready.
    get set(){return !!ready?.ok},
    // The tape of this minute exists and has not arrived.
    get lost(){return lost},
    // Seconds until somebody speaks, as far as it is known.
    wait(clock){if(sounding())return 0;const d=planned(clock)?due(clock):next&&{s:next,at:next.start};return d?.s?Math.max(0,d.at-clock):Infinity},
    // It is on its way, and its second has come. Whoever stands in the silence wants to know.
    get threading(){return on&&!lost&&coming>1},
    // The second of the mission that is on the tape just now, or null.
    get clock(){return heard?.stretch&&reel.playing?heard.stretch.at+reel.seconds:null},
    // The words of this second: {who, page, text}, or null between two sentences.
    get words(){
      if(!heard?.stretch||!heard.playing)return null
      const t=reel.seconds+.15,w=heard.stretch.words.findLast(w=>w[0]<=t)
      return w?{who:w[1],page:w[2],text:w[3]}:null
    },
    enable(flag){if(flag===on)return;on=flag;if(!on)stop();else rest=0},
    // The clock may have been moved by hand: then everything is looked up anew.
    moved(){if(on){stop();lost=false;silent=0;rest=.4}},
    // One chosen moment, whatever the clock says.
    async play({code,met}){
      stop()
      const s=plan.find(s=>s.code===code&&Math.abs(s.start-met)<.6)
      if(s)return run(s)
      const mine=job,r=await head.seek(code,met).catch(()=>null)
      if(mine===job&&r?.playable){await sound(r,Infinity);return true}
      return false
    },
    update(dt,clock){
      const been=coming;coming=player.stats.pending&&!player.stats.playing?been+dt:0
      // A cut that is still on its way when its second is long over stays unheard. After
      // two of them in a row the visitor is told.
      if(player.stats.pending&&!player.stats.playing&&clock>late){stop();rest=1;if((silent+=PATIENCE/2)>=PATIENCE)lost=true}
      const now=sounding()
      if(heard?.playing&&!now&&!busy){heard={...heard,playing:false};free=6}
      if(heard&&!heard.playing&&(free-=dt)<=0)heard=null
      if(!on||now)return
      if(busy){if((asked+=dt)>PATIENCE)lost=true;return}
      asked=0;if((rest-=dt)>0)return
      if(planned(clock)){
        const d=due(clock);if(!d?.s)return
        // Everything lies ready before its second comes. What is late is joined
        // at its next cut.
        if(d.at-clock<20&&ready?.s!==d.s){
          const mine=ready={s:d.s,ok:false}
          reel.load(d.s,d.from).then(()=>{mine.ok=true},error=>{if(ready===mine){ready=null;rest=5;miss(error)}})
        }
        if(ready?.s!==d.s)return
        // It can begin when its next seconds are here. Where pictures are rare it is told so ahead
        // of time, and still sounds at its own second.
        if(reel.ready?.(d.s,d.from)??ready.ok){if(clock>=d.at-Math.max(.04,dt))run(d.s,d.from,Math.max(0,d.at-clock))}
        else{
          if(clock>=d.at-2)coming=been+dt
          if(clock>=d.s.at&&(silent+=dt)>PATIENCE)lost=true
        }
        return
      }
      if(next){
        if(clock>next.start+AHEAD*2)next=null
        else if(clock>=next.start)sound(next)
        return
      }
      if(covered(clock))look(clock)
      else rest=1
    }
  }
}
