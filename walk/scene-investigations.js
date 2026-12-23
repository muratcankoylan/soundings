import {shuttle} from './shuttle.js'
import {pickup} from './pickup.js'
import {yourCall} from './call.js'
import {lines} from './friend-lines.js'
import {asks} from './friend-talk.js'
import {paper} from './friend-paper.js'

const hall='Twenty-three seconds',passage='Investigations'
const voice='The missing voice',photo='Beyond the photograph'

// One tape that sounds from a fixed place in the hall. It may have to come
// over the network, so nothing waits for it for long.
function speaker(kit,{code,met,id,point}){
  const {read,audio,ctx}=kit
  const head=shuttle(read)
  let bus=null,found=null
  const player=pickup(head,{output(){
    bus??=audio.source({id,point,level:1})
    return {context:ctx,bus}
  }})
  return {
    load(){return found??=head.seek(code,met).catch(()=>{found=null;return null})},
    async play(){
      const record=await this.load()
      return record?player.play():false
    },
    stop(){player.halt()},
    get playing(){return player.stats.playing},get pending(){return player.stats.pending},
    snapshot:()=>({source:player.stats.source,seconds:player.stats.seconds,error:player.stats.error})
  }
}

// Walk off the edge. There is a scrap of gold at the right edge of a
// photograph. The visitor guesses, two searches show what they found, and one
// step to the right brings the next picture out from behind the edge. The
// picture comes first and its proof afterwards.
export function walkOff({stage,friend,record=()=>{},busy=()=>false,after=()=>{}}){
  const middle=-13,edge=-14.39
  let phase='new',time=0,told=new Set(),guess=null
  const live=()=>!['new','done'].includes(phase)
  // Somebody beside the small prints has other plans.
  const aside=me=>Math.abs(middle-me.x)>2.9&&me.z>20.4
  function to(next){phase=next;time=0}
  function finish(){
    stage.close();friend.hold(null);friend.come()
    to('done')
  }
  function answered(value,how){
    guess={value,how};record('edge',guess)
    to('searches')
    return 'edge.look'
  }
  return {
    enter(me){
      if(phase!=='new'||!stage.free||stage.there===false||me&&aside(me))return
      stage.open('photo');stage.show({});stage.settle()
      friend.hold({exhibits:true,radio:true})
      friend.go({x:edge-.35,z:22.35},{seconds:120})
      to('come')
    },
    lapse(){
      if(!live())return
      if(friend.asking?.id==='edge.gold')friend.dismiss()
      friend.unsay('edge.come','edge.feet','edge.look');finish()
    },
    update(dt,me){
      if(!live())return
      time+=dt
      if(!stage.free)return this.lapse()
      const offset=middle-me.x,out=stage.reveal
      if(aside(me)&&['come','ask','searches','feet'].includes(phase)&&out<=.04)return this.lapse()
      // Nobody has to answer first. A step to the right is enough at any time.
      if(out>.04&&['come','ask','searches','feet'].includes(phase)){
        if(phase==='ask')friend.dismiss()
        friend.unsay('edge.come','edge.look','edge.image','edge.title','edge.feet')
        stage.show({});to('out')
        friend.go(p=>({x:Math.max(-18.2,p.x-1.5),z:Math.min(22.3,p.z+1.1)}),{seconds:120})
      }
      // Their question was dismissed or another one took its place.
      if(phase==='ask'&&friend.asking?.id!=='edge.gold')return this.lapse()
      if(phase==='come'){
        if(!told.has('come')&&time>.8&&!busy()){told.add('come');friend.say('edge.come')}
        if(Math.abs(offset)<1.7&&me.still>(me.z>16?.35:4)&&time>1.4&&!busy()){
          friend.unsay('edge.come')
          to('ask')
          friend.ask({id:'edge.gold',text:lines['edge.gold'].text,choices:['something out there','a mark on the film'],seconds:32,
            yes:how=>answered('there',how),no:how=>answered('film',how),
            words:text=>/\b(?:why|who|when|where|how|what)\b/i.test(text)?false:answered(text.slice(0,80),'words'),
            unsure:()=>answered(null,'unsure'),silence:()=>answered(null,'silence')})
        }else if(time>45)this.lapse()
      }else if(phase==='searches'){
        // Each search shows its first choice, long enough to look for gold.
        const step=time<2.6?null:time<10.4?'image':time<16.6?'mixed':null
        stage.show({side:step})
        if(step==='image'&&!told.has('image')&&time>5.4){told.add('image');friend.say('edge.image',{hold:4.4})}
        if(step==='mixed'&&!told.has('title')&&time>11.4){told.add('title');friend.say('edge.title',{hold:4.4})}
        if(time>16.6){stage.show({});friend.say('edge.feet',{hold:12});to('feet')}
      }else if(phase==='feet'){
        if(time>30)this.lapse()
      }else if(phase==='out'){
        if(out>.985){if(time>1){friend.say('edge.next',{hold:5.6});to('next')}}
        else{
          time=out<.2?time:0
          if(time>26)this.lapse()
        }
      }else if(phase==='next'){
        if(time>1&&!friend.speaking){stage.show({proof:true});to('proof')}
      }else if(phase==='proof'){
        if(time>2.9&&!told.has('proof')){told.add('proof');friend.say('edge.proof',{hold:6.4})}
        if(told.has('proof')&&time>4&&!friend.speaking){finish();after()}
      }
    },
    get live(){return live()},get fresh(){return phase==='new'},
    snapshot:()=>({phase,guess,reveal:+stage.reveal.toFixed(3)})
  }
}

// The blank label. One tape has no caption, though somebody is speaking on it.
// The visitor listens, and may fill in the label. Then the same seconds sound
// from a tape that has one, and nobody is told whether they are the same.
export function blankLabel({stage,friend,record=()=>{},busy=()=>false,after=()=>{},sheet=null}){
  const blank='radio-2-28-369000-7982080',other='radio-1-15-369000-7982592'
  const caption='Roger, we copy. At the earth, right out our front window.'
  let phase='new',time=0,mark=null,words='',plays=0,told=new Set()
  const live=()=>!['new','done'].includes(phase)
  function to(next){phase=next;time=0}
  function finish(){
    sheet?.close();stage.close();friend.hold(null);friend.come()
    to('done')
  }
  const mine=()=>words?'YOUR WORDS   ·   “'+words+'”':''
  // On the empty label itself, the visitor's words are the label.
  function plate(which,more={}){
    const clip=stage.clip(which)
    stage.show({head:which===blank?'HR2.28 LM EECOM   ·   WHAT THE MACHINE WROTE':'HR1.15 CAPCOM   ·   WHAT THE MACHINE WROTE',
      wave:clip?.envelope,blank:which===blank,
      calls:which===other?mine():words?'YOUR WORDS':'',
      lines:which===other?[{text:'“'+caption+'”',lit:1}]:words?[{text:'“'+words+'”',lit:1,mine:true}]:[],...more})
  }
  function play(which,next){
    mark=null
    to(next)
    void Promise.resolve(stage.cue('label '+which+' '+plays++,[{id:which}])).then(at=>{
      if(phase!==next||mark)return
      if(at==null)lost()
      else mark={at}
    },()=>{if(phase===next)lost()})
  }
  // Nobody is asked about a tape that did not sound.
  function lost(){finish();friend.say('ear.lost')}
  // How far into the tape we are, in seconds, or null while it is fetched.
  const since=()=>mark?stage.clock-mark.at:null
  const seconds=which=>stage.clip(which)?.duration??3
  function heard(){
    friend.ask({id:'ear.words',text:lines['ear.words'].text,choices:['I heard some','play it again'],seconds:40,
      yes(){write();return null},
      no(){if(plays>3){compare();return null}play(blank,'listen');return null},
      words:text=>take(text),unsure(){compare();return 'ear.fine'},silence(){compare();return null}})
  }
  // Somebody who heard some words gets a line to write them on.
  function write(){
    // A nod that goes on, or a second yes, still means the same thing.
    friend.ask({id:'ear.write',text:lines['ear.write'].text,choices:null,seconds:80,
      yes(){write();return null},
      no(how){
        if(how==='head'){write();return null}
        compare();return 'ear.fine'
      },
      words:text=>take(text),unsure(){compare();return 'ear.fine'},silence(){compare();return null}})
    sheet?.open({label:lines['ear.write'].text,most:64,done(text){
      const next=take(text,true)
      if(typeof next==='string'){friend.dismiss();friend.say(next)}
    }})
  }
  function take(text,sheeted=false){
    if(/^(?:again|play|repeat|once more|one more time)\b/i.test(text.trim())){sheet?.close();play(blank,'listen');return true}
    const said=text.trim().replace(/\s+/g,' ').replace(/^["“”]+|["“”]+$/g,'').slice(0,64)
    // A question in the guide's box is for the guide. On the label it is a guess.
    if(!said||!sheeted&&asks(text))return false
    words=said
    record('label',{words:words.length})
    compare()
    return 'ear.yours'
  }
  function compare(){sheet?.close();to('turn')}
  return {
    enter(){
      if(phase!=='new'||!stage.free)return
      stage.open('voice');plate(blank)
      stage.load?.([blank,other])
      friend.hold({exhibits:true,radio:true})
      friend.go({x:12.2,z:22.2},{seconds:120})
      to('come')
    },
    lapse(){
      if(!live())return
      if(friend.asking?.id?.startsWith('ear.'))friend.dismiss()
      friend.unsay('ear.come','ear.other');finish()
    },
    update(dt,me){
      if(!live())return
      time+=dt
      if(!stage.free)return this.lapse()
      // The question went away without an answer. Give the wall back.
      if(['offer','words','same'].includes(phase)&&!friend.asking?.id?.startsWith('ear.'))return this.lapse()
      if(['listen','other','both'].includes(phase)&&!mark&&time>12)return lost()
      if(phase==='come'){
        plate(blank)
        if(!told.has('come')&&time>.8&&!busy()){told.add('come');friend.say('ear.come')}
        if(Math.abs(me.x-13)<4.4&&time>1.4&&me.still>.3&&!busy()){
          friend.unsay('ear.come')
          to('offer')
          friend.ask({id:'ear.offer',text:lines['ear.offer'].text,seconds:20,
            yes(){play(blank,'listen');return null},no(){finish();return 'ear.free'},silence(){finish();return null}})
        }else if(time>40)this.lapse()
      }else if(phase==='listen'){
        const t=since()
        plate(blank,{played:t==null?0:t/seconds(blank)})
        if(t>seconds(blank)+.5){plate(blank,{played:1});to('words');heard()}
      }else if(phase==='turn'){
        plate(blank,{played:1})
        if(time<.5||friend.speaking)return
        if(!told.has('other')){told.add('other');friend.say('ear.other',{hold:3.6});return}
        play(other,'other')
      }else if(phase==='other'){
        const t=since()
        plate(other,{played:t==null?0:t/seconds(other)})
        if(t>seconds(other)+.7)play(blank,'both')
      }else if(phase==='both'){
        const t=since()
        plate(blank,{played:t==null?0:t/seconds(blank)})
        if(t>seconds(blank)+.6){
          to('same')
          friend.ask({id:'ear.same',text:lines['ear.same'].text,seconds:26,
            yes(){to('end');return 'ear.yes'},no(){to('end');return 'ear.no'},
            unsure(){to('end');return 'ear.unsure'},silence(){to('end');return null}})
        }
      }else if(phase==='end'){
        if(time<.6||friend.speaking)return
        if(!told.has('many')){told.add('many');friend.say('ear.many',{hold:7});return}
        finish();after()
      }
    },
    get live(){return live()},get fresh(){return phase==='new'},
    snapshot:()=>({phase,words,plays,since:since()})
  }
}

export function scene(kit){
  const {friend,annex,record}=kit
  const stage=annex.stage
  const steered=()=>!!kit.escort?.moving
  const asking=()=>friend.asking?.id
  const busy=()=>steered()||!!kit.escort?.talking||!!kit.escort?.recording
  const echo=speaker(kit,{code:'HR1.15',met:369554,id:'The page behind you',point:[4.04,2.45,13.7]})
  // The hall is long. Each study offers the next one that is still untouched.
  // Keep the way there on the near side of the gold line, where no tape runs.
  function onward(){
    const here=annex.name
    const next=edge.fresh&&here!==photo?['call.edge',[-9,15.6],[-13,18.2]]:
      label.fresh&&here!==voice?['call.label',[4,15.6],[9,15.8],[13,18.2]]:null
    if(!next||asking())return
    const [id,...points]=next
    friend.ask({id,text:lines[id].text,yes(){friend.lead(points);return 'call.way'},no:()=>'call.free',silence:()=>null,seconds:20})
  }
  const call=yourCall({stage,friend,record,steered,asking,busy,where:()=>annex.name,echo,after:onward})
  const edge=walkOff({stage,friend,record,busy,after:onward})
  const label=blankLabel({stage,friend,record,busy,after:onward,
    sheet:kit.el&&paper(kit.el,()=>kit.camera&&kit.el('room').focus({preventScroll:true}))})
  let left=false,room=null
  function gone(){
    if(room!==hall&&room!==passage||left)call.lapse()
    if(room!==photo||left)edge.lapse()
    if(room!==voice||left)label.lapse()
  }

  return {rooms:[passage,hall,voice,photo],
    enter(){
      left=false;room=annex.name
      gone()
      if(room===passage)stage.load(call.tapes)
      call.enter(room)
    },
    // The companion leaves one room and enters the next in the same breath.
    // Only if nobody enters has the visitor really gone.
    leave(){
      left=true
      Promise.resolve().then(()=>{if(left)gone()})
    },
    update(dt,me){
      room=annex.name
      const said=friend.walk.said
      if(said.has('call.redo')&&!friend.speaking){said.delete('call.redo');call.again()}
      // Somebody who asks for the reply gets it, and the wall stops keeping it.
      if(stage.sealed&&kit.escort?.recording&&kit.escort.floor.snapshot().cue==='reply'){call.lapse();call.reveal()}
      if(!steered()){
        if(room===photo&&edge.fresh&&!stage.carrying)edge.enter(me)
        if(room===voice&&label.fresh)label.enter()
      }
      call.update(dt,me);edge.update(dt,me);label.update(dt,me)
      // The question of the hall comes first. Then one line, for somebody who has
      // stood where all of this was going.
      if(room===hall&&me.calm>6&&me.still>1.5&&!steered()&&!call.live&&!edge.live&&!label.live&&!(call.phase==='armed'&&stage.sealed)&&
        friend.walk.trip?.untold('call'))friend.say('call.there',{hold:6})
    },
    snapshot:()=>({room,call:call.snapshot(),edge:edge.snapshot(),label:label.snapshot(),echo:echo.snapshot()})
  }
}
