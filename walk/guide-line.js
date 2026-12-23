// The line between the museum and the Moon. The friend speaks at home, and the
// visitor hears it later: as long as light needs for the question to get here
// and for the answer to get there. Nothing makes that wait shorter.
//
// Every word is known by the second in which it was said at home. What arrives
// out there just now was said 'behind' seconds ago.
const PAUSE=1.4    // seconds without a word that end a transmission
const GAP=.24      // a shorter gap belongs to the same phrase
const WINDOW=.09   // the meter notices a voice so much after its first sound
const LEAD=.06     // the line opens so much before a phrase
const RING=.32     // a tone and a breath before the first word
const REST=.15     // and before the last tone
const APART=.9     // room for both tones between two transmissions
const BREATH=.2    // what is left of a pause when the line catches up
const SETTLE=.4    // after a tape, before the friend goes on
const AHEAD=.1     // tones are handed to the audio clock this early
const LATE=8       // words that a tape held back may get so old, then they are dropped
const LONGEST=12   // seconds that the delay can hold
// On the tapes of the walk a tone of about 2520 Hz opens the words of Houston
// and one of about 2475 Hz closes them. Nobody should take the friend for
// Houston, so this line has two of its own, and they are lower.
export const TONES={open:1480,close:1320,seconds:.25}

// When each word arrives. Only seconds go in and out, so that a test can turn
// the clock. 'tape' says that an original recording is speaking out there.
export function schedule(now,trip){
  const phrases=[],notes=[]
  // Whatever was said before 'from' is not heard by radio.
  let from=now,behind=trip,cut=null,free=0,shown=null,talking=null // the phrase that opened the line
  const silent=p=>!phrases.some(q=>p>q.from-LEAD&&p<q.to+BREATH)
  const forget=(list,t,key)=>{while(list.length>1&&t-list[0][key]>LONGEST*2)list.shift()}
  return {
    // The friend is talking at home in this second.
    hear(t){
      const last=phrases.at(-1)
      if(last&&t-last.to<GAP){last.to=t;return}
      phrases.push({from:Math.max(from,t-WINDOW),to:t,apart:!last||t-last.to>PAUSE,rung:false,stale:false})
      forget(phrases,t,'to')
    },
    // A caption, at the second in which it would be read at home.
    note(t,text){notes.push({at:t,text});forget(notes,t,'at')},
    update(t,tape,trip){
      const out={open:null,text:null,tones:[]}
      if(tape){
        // The recording has the word. The rest of a sentence waits.
        if(cut===null){cut=t-behind;talking=null}
        free=t+SETTLE
        return out
      }
      if(cut!==null){
        if(t<free)return out
        // A phrase that was cut begins again, unless it has got too old.
        const left=phrases.filter(q=>q.to>cut&&q.from>=from),next=left.find(q=>t-q.from<trip+LATE)
        for(const q of left)q.stale=!next||q.from<next.from
        cut=shown=null
        behind=next?Math.max(trip,t+RING-next.from):trip
        from=next?next.from:Math.max(from,t-trip)
        if(next)next.rung=false
      }
      let p=t-behind
      // The way changes a little with the hour. And in every pause a line that
      // was held up catches up again. Both happen while nothing is heard.
      if(Math.abs(behind-trip)>.002&&silent(p)){
        const next=phrases.find(q=>q.from>p),lead=next?.apart?APART:LEAD
        const wait=next&&behind>trip?Math.max(trip,t-next.from+lead):trip
        if(behind<trip?silent(t-wait):wait<behind){behind=wait;p=t-wait}
      }
      // One tone opens a transmission, however many phrases it has.
      for(const q of phrases)if(!q.rung&&!q.stale&&t>=q.from+behind-RING-AHEAD){
        q.rung=true
        if(talking)continue
        talking=q
        if(t<q.from+behind-LEAD)out.tones.push({hz:TONES.open,at:Math.max(t,q.from+behind-RING)})
      }
      if(talking){
        const q=phrases.findLast(q=>q.from<=p)
        if(q?.from>=talking.from&&p>=q.to+REST-AHEAD&&!phrases.some(o=>o.from>q.to&&o.from-q.to<PAUSE)){
          talking=null
          out.tones.push({hz:TONES.close,at:Math.max(t,q.to+behind+REST)})
        }
      }
      if(!phrases.some(q=>q.stale&&p>q.from-LEAD&&p<q.to+LEAD))out.open=from-LEAD+behind
      // Letters run a little ahead of the sound, here as at home.
      const note=notes.findLast(n=>n.at<=p&&n.at>=from-.6)
      if(note&&note!==shown){shown=note;out.text=note.text}
      return out
    },
    // The visitor is home, or nobody listens any more: what is still in the air,
    // in writing.
    rest(){const n=notes.at(-1);return n&&n!==shown&&n.at>=from-.6?n.text:''},
    get behind(){return behind},get talking(){return !!talking}
  }
}

// The same in sound: a delay, the narrow band of a radio, and the loudspeaker in
// the visitor's helmet. 'place' is what walk/moon/scenes.js tells about them.
export function createLine({ctx,place,plain=()=>false,caption=()=>{}}){
  const trip=()=>2*place.way
  // The longest delay has to be given now. Without it a node holds one second.
  const delay=ctx.createDelay(LONGEST),ear=ctx.createGain(),out=ctx.createGain()
  delay.delayTime.value=trip()
  // Two steep edges at 300 and 3000 Hz. The browser wants their Q in decibels.
  const chain=[delay]
  for(const [type,hz,q] of [['highpass',300,-5.3],['highpass',300,2.3],['lowpass',3000,-5.3],['lowpass',3000,2.3]]){
    const f=ctx.createBiquadFilter()
    f.type=type;f.frequency.value=hz;f.Q.value=q
    chain.at(-1).connect(f);chain.push(f)
  }
  chain.at(-1).connect(ear);ear.connect(out);chain.push(ear,out);ear.gain.value=0
  const plan=schedule(ctx.currentTime,trip())
  let joined=null,open=false,closed=false,bent=trip(),low=false
  function ramp(param,to,at,seconds=.012){
    param.cancelScheduledValues(ctx.currentTime);param.setValueAtTime(param.value,at);param.linearRampToValueAtTime(to,at+seconds)
  }
  // The helmet is made with the first sound, so it may come after the line.
  function join(){
    const bus=place.bus,to=bus?.friend??bus?.input??(typeof bus?.connect==='function'?bus:ctx.destination)
    if(to!==joined){if(joined)out.disconnect();out.connect(joined=to)}
    // Its loudspeaker is set anew for every tape. A friend is always as loud.
    const gain=bus?.friend?1:bus?.input?.gain?.value
    const level=.9/Math.min(3.2,Math.max(.35,gain||1))
    if(Math.abs(out.gain.value-level)>.01)out.gain.setTargetAtTime(level,ctx.currentTime,.01)
  }
  const bells=new Set()
  function tone(hz,at){
    if(plain()||closed)return
    const o=ctx.createOscillator(),g=ctx.createGain(),end=at+TONES.seconds
    o.frequency.value=hz
    g.gain.value=0
    g.gain.setValueAtTime(0,at);g.gain.linearRampToValueAtTime(.016,at+.01)
    g.gain.setValueAtTime(.016,end-.01);g.gain.linearRampToValueAtTime(0,end)
    o.connect(g);g.connect(out)
    const bell=()=>ramp(g.gain,0,ctx.currentTime)
    o.onended=()=>{o.disconnect();g.disconnect();bells.delete(bell)}
    o.start(at);o.stop(end+.01);bells.add(bell)
  }
  // Breath makes way for a friend, as it does for a tape. While a tape runs, its
  // player has the breath, and lets it go at the end.
  function lower(on){
    if(place.tape){low=false;return}
    if(on!==low){low=on;place.bus?.active?.(on)}
  }
  return {
    input:delay,
    get tape(){return !!place.tape},get behind(){return plan.behind},
    // Every frame, with what the meter at home says.
    update(t,speaking){
      if(closed)return
      if(speaking)plan.hear(t)
      const now=plan.update(t,!!place.tape,trip())
      if(now.open===null){if(open){open=false;ramp(ear.gain,0,t);if(place.tape)for(const mute of bells)mute()}}
      else{
        if(!open){open=true;join();ramp(ear.gain,1,Math.max(t,now.open))}
        if(Math.abs(plan.behind-bent)>.001){bent=plan.behind;delay.delayTime.setValueAtTime(bent,t)}
      }
      if(now.tones.length)join()
      for(const {hz,at} of now.tones)tone(hz,at)
      lower(plan.talking)
      if(now.text!==null)caption(now.text)
    },
    // Takes a caption along. It is read when its sound arrives.
    carry(text){if(!closed&&text)plan.note(ctx.currentTime,text)},
    // An answer in writing has a soft tone of its own.
    ring(){if(!place.tape&&ctx.state==='running'){join();tone(TONES.open,ctx.currentTime+.02)}},
    // Returns the words that were still on their way.
    close(seconds=.05){
      if(closed)return ''
      const rest=plan.rest(),t=ctx.currentTime
      lower(false);closed=true
      ramp(ear.gain,0,t,seconds)
      for(const mute of bells)mute()
      const end=setTimeout(()=>{for(const node of chain)node.disconnect()},seconds*1000+150)
      end.unref?.()
      return rest
    }
  }
}
