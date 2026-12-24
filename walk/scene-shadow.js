import {photograph} from './finish.js'
import {shuttle} from './shuttle.js'
import {pickup} from './pickup.js'
import {visor} from './scene-visor.js'
import {door} from './scene-door.js'
import {carried} from './outside.js'

// Two shadows. The visitor steps sideways in the projector beam and hears one
// printed second on several recorders. The words above them are the machine's.
// The companion stands close when its caption agrees with the page and backs
// off towards the lamp, soft and trembling, when it does not.
const lamp={x:-4.35,z:-.27},stage=-2.25,pace=.34
const witnesses=[
  {code:'HR1.17',met:369845.6,desk:'EECOM'},
  {code:'HR1.15',met:369845.6,desk:'CAPCOM R'},
  {page:true,words:'Watch your shadow out there.'},
  {code:'HR1.11',met:369845.6,desk:'Network controller',doubt:'shadow.battle'},
  {code:'HR1.27',met:369847,desk:'CCATS TM',doubt:'shadow.panel'}
]
const doors={descent:[[-1.9,-1.2],[-.2,-3.4],[0,-7.4]],photographs:[8,3.6]}
// Beside the easel with a photograph that came as a link: see letter.js.
const easel={x:-1.95,z:-.25}
export const inLight=({x,z})=>z<-.95&&z>-3.2&&Math.abs(x-lamp.x)<Math.min(1.12,.12+.44*(lamp.z-z))
// What it says about a link that somebody came with, or null. Of a whole walk it knows no
// word, and of one that did not arrive in one piece the sign on the easel tells enough.
export const greeting=letter=>!letter||letter.tour===false?null:letter.tour!==undefined?'shadow.tour':letter.from!=='plan'?'shadow.letter':letter.scan?'shadow.chosen':'shadow.plan'

export function scene(kit){
  const {T,scene:world,friend,audio,ctx,read,record}=kit
  const canvas=document.createElement('canvas');canvas.width=2048;canvas.height=300
  const pen=canvas.getContext('2d')
  const map=photograph(canvas)
  const words=new T.Mesh(new T.PlaneGeometry(4.7,4.7*300/2048),
    new T.MeshBasicMaterial({map,transparent:true,opacity:0,depthWrite:false,toneMapped:false}))
  words.name='Shadow · what each witness wrote'
  words.position.set(-4.35,3.17,-6.31);words.visible=false;words.renderOrder=4
  world.add(words)
  function write(text,label,gold){
    pen.clearRect(0,0,2048,300)
    const fade=pen.createLinearGradient(0,0,0,300)
    fade.addColorStop(0,'#0000');fade.addColorStop(.18,'#000c');fade.addColorStop(.82,'#000c');fade.addColorStop(1,'#0000')
    pen.fillStyle=fade;pen.fillRect(0,0,2048,300)
    pen.textAlign='center'
    pen.font='118px Georgia, serif';pen.fillStyle='#fff6e2';pen.fillText('“'+text+'”',1024,158,1980)
    pen.font='600 42px Menlo, monospace';pen.fillStyle=gold?'#f2c488':'#9ff2d9';pen.fillText(label,1024,236,1960)
    map.needsUpdate=true
  }

  const head=shuttle(read)
  let bus=null
  const player=pickup(head,{output(){
    bus??=audio.source({id:'Shadow beam',point:[-4.35,1.9,-5.7],level:1})
    return {context:ctx,bus}
  }})
  const lookup=w=>head.seek(w.code,w.met).catch(()=>null)

  let phase='idle',time=0,anchor=0,at=null,pending=null,ticket=0,agree=1,shown=0,seen=new Set(),side=1,clock=0,opened=false,offered=false,fetching=false
  // A line about a recorder comes after what the recorder says.
  const sounding=()=>fetching||player.stats.pending||player.stats.playing
  const el=id=>document.getElementById(id),way=door(kit)
  const portrait=visor(kit,()=>{if(phase==='waiting')finish()},()=>way.invite('door.stood'))
  function to(next){phase=next;time=0}
  async function witness(i){
    const w=witnesses[i],mine=++ticket
    at=i;seen.add(i);player.halt()
    record('shadow-witness',w.code??'page')
    if(w.page){
      write(w.words,'THE PRINTED PAGE   ·   102:44:04',true)
      agree=1
      return
    }
    fetching=true
    const r=await lookup(w)
    if(mine!==ticket)return
    fetching=!!r
    if(!r){write('…',w.code+' '+w.desk+'   ·   COULD NOT BE REACHED',false);return}
    agree=/shadow/i.test(r.caption??'')?1:0
    write(r.caption??'no words','THE MACHINE   ·   '+w.code+' '+w.desk,false)
    const ok=await player.play()
    if(mine===ticket)fetching=false
    if(mine===ticket&&!ok&&player.stats.error)write(r.caption??'no words','THE MACHINE   ·   '+w.code+'   ·   SOUND NOT AVAILABLE',false)
  }
  function finish(){
    ++ticket;player.halt();at=pending=null;fetching=false
    friend.hold(null);friend.come();led=-Infinity
    to('idle')
  }
  // Stand beside the visitor, or closer to the lamp when unsure. A body near
  // the lamp throws a larger, softer shadow. That is optics, not an effect.
  const beside=me=>({x:me.x+side*(agree?.62:.4),z:agree?me.z-.06:Math.max(me.z+.62,-1.35)})

  const sent=()=>greeting(kit.outside?.letter)
  // What it says about the easel now. 'waits' is true while somebody has only heard that the picture is coming.
  let waits=false
  // A piece of a photograph that came with the link: see riddle.js. An easel comes before it.
  const piece=()=>!kit.outside?.letter&&!kit.outside?.ahead&&Number(carried(globalThis.location?.hash).find)||0
  let led=-Infinity
  const news=()=>{const id=sent();return id&&(kit.outside.letter.state==='failed'?null:kit.easel?.()?id:id+'.soon')}

  return {rooms:['Shadow'],
    enter(again){
      if(opened){
        if(kit.hunt?.sent)return kit.hunt.unfold(),void(led=-Infinity)
        if(again&&!way.fresh&&!way.invite('door.again',{after:1.2}))friend.say('shadow.back',{after:1.2})
        return
      }
      opened=true
      to('waiting');clock=0
      agree=1
      friend.go(kit.outside?.letter?easel:{x:-4.8,z:-2.3},{seconds:46})
      friend.hold({radio:true})
      if(piece())void kit.hunt?.bring(piece())
    },
    leave(){
      portrait.leave();way.leave();if(phase!=='idle')finish()
      if(kit.hunt?.sent){kit.hunt.fold();kit.hunt.lead()}
    },
    // The house rule, spoken by the room: be still when unsure.
    doubt:()=>phase==='steps'&&!agree?1:0,
    update(dt,me){
      time+=dt;clock+=dt
      const lit=inLight(me)
      const on=phase==='steps'||phase==='listen'
      shown+=((on?1:0)-shown)*(1-Math.exp(-dt/.16))
      words.visible=shown>.01;words.material.opacity=shown
      kit.hunt?.door?.(me,...doors.photographs)
      if(waits&&kit.outside.trips)waits=false
      if(waits&&kit.easel?.()&&!friend.speaking&&!friend.asking&&!kit.escort?.moving&&friend.say('shadow.there',{hold:8})){waits=false;friend.wave(5)}
      if(phase==='waiting'){
        // The easel has a sign of its own, and on a telephone the two would soon cover each other.
        if(time>1.4&&time-dt<=1.4){const id=news();waits=/soon$/.test(id);friend.wave(7);friend.say(id??(kit.hunt?.sent?'photographs.riddle.sent':'shadow.come'),{hold:id?8:15})}
        if(time>17)friend.hold(null)
        if(!lit&&time>46)return to('idle')
      }
      if(phase==='idle'||phase==='waiting'){
        // Whoever has just come home starts anew, and the light goes ahead with their piece again.
        if(way.fresh){portrait.leave();finish()}
        if(friend.walk.metres>1)portrait.update(dt,me)
        // The light goes ahead with a piece from a link, and once more after anything that came between.
        if(kit.hunt?.sent&&time>4&&!portrait.busy&&!friend.asking&&friend.clock-led>150){led=friend.clock;kit.hunt.lead()}
        way.update(dt,me,portrait.busy||!!kit.hunt?.sent)
        if(!lit||me.still<.18||kit.escort?.moving||friend.asking||seen.size>3&&time<20)return
        side=me.x>lamp.x+.1?-1:1
        friend.hold({exhibits:true,radio:true})
        friend.go(beside,{seconds:600})
        agree=1
        if(seen.size){anchor=Math.max(-4.72,Math.min(-3.98,me.x));to('steps');return}
        // Whoever has left the light again has no shadow there.
        friend.say('shadow.yours',{hold:3,valid:()=>phase==='yours'})
        return to('yours')
      }
      if(!lit){
        // Leaving the light ends it. Nothing is lost by walking away.
        if(time>.7||phase==='steps'){
          const taught=seen.size>2&&!offered
          finish()
          if(taught)offer()
        }
        return
      }
      if(phase==='yours'&&time>3.2&&!friend.speaking){friend.wave(2.4);friend.say('shadow.mine',{hold:2.8});to('mine')}
      else if(phase==='mine'&&time>3&&!friend.speaking){friend.say('shadow.listen',{hold:5});to('ask')}
      else if(phase==='ask'&&time>2.2&&!friend.voicing){
        anchor=Math.max(-4.72,Math.min(-3.98,me.x))
        // The first cut plays without words. Hear it before anyone writes it.
        void lookup(witnesses[1]).then(r=>{if(r&&phase==='hear')void player.play()})
        to('hear')
      }else if(phase==='hear'&&time>4.6&&!(friend.aloud&&sounding()&&time<8)){friend.say('shadow.step',{hold:5});void witness(2);to('steps')}
      else if(phase==='steps'){
        const i=Math.max(0,Math.min(4,2+Math.round((me.x-anchor)/pace)))
        if(i!==pending){pending=i;time=0}
        if(i!==at&&time>.2){
          const doubt=witnesses[i].doubt,fresh=!seen.has(i)
          friend.unsay('shadow.battle','shadow.panel','shadow.page','shadow.step')
          void witness(i)
          if(fresh&&doubt)friend.say(doubt,{hold:4.6,behind:sounding})
          else if(i===2&&seen.size>2&&!friend.walk.said.has('shadow.page'))friend.say('shadow.page',{hold:4.6})
        }
        if(seen.size>=4&&!friend.speaking&&!friend.walk.said.has('shadow.learn')&&time>3)friend.say('shadow.learn',{hold:6.5})
        else if(friend.walk.said.has('shadow.learn')&&!offered&&!friend.speaking&&time>1.5)offer()
      }
    },
    // What it says about the big photograph has to wait while that one opens.
    busy:()=>!!kit.hunt?.sent||kit.outside?.open>.1,
    idle({ahead}){
      const lines=seen.size>2?['shadow.count']:[]
      if(ahead==='screen'||ahead==='projector')lines.push('shadow.film')
      if(ahead==='papers')lines.push('shadow.second')
      return lines.find(id=>!friend.walk.said.has(id))??way.idle()
    },
    // “Where do I have to go?” before a photograph that is open means in there.
    hint:()=>news()&&!kit.outside.trips?friend.line(news()):kit.outside?.open>.5?friend.line('door.stood'):seen.size?way.hint():friend.line('shadow.come'),
    snapshot:()=>({visor:portrait.phase,door:way.snapshot(),phase,at,seen:seen.size,agree,playing:player.stats.playing})
  }
  function offer(){
    offered=true
    friend.ask({id:'shadow.next',text:'Shall we go and hear it happen? I’ll walk ahead with the light.',
      // It has just promised this way, so a piece from a link waits.
      yes(){finish();led=friend.clock;friend.lead(doors.descent);return 'shadow.lead'},no:()=>'shadow.free',words:null})
  }
}

