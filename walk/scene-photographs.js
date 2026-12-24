import {intent,subjects} from './guide-intent.js'
import {createAtlas} from './guide-atlas.js'
import {createRoute} from './guide-route.js'
import {tidy,reply} from './friend-talk.js'
import {lines} from './friend-lines.js'
import {SURE} from './words.js'
import {hunt,finds,wanted,another,onto} from './riddle.js'
import {createSlip} from './slip.js'
import {address,carried} from './outside.js'

// The room says which print it put first and the visitor decides. Ask for the
// man no title names and the room answers with an empty frame, see roll.js.
const WALL='The Photographs',CLIP='radio-2-13-370200-7001088'
const request=/^(?:(?:please|can you|could you|would you|i want(?: to see)?|id like(?: to see)?|let me|lets|now) )*(?:show|find|bring|give|see|look for|search for)(?: (?:me|us))?\b ?/
const small=new Set('a an the of in on at with some any something anything my your this that for to about like picture pictures photo photos photograph photographs image images print prints please word is'.split(' '))
const denial=/\b(?:no|not|never|dont|doesnt|isnt|without|except|avoid|exclude|nobody|cant|cannot|wont)\b/
const asks=/^(?:what|why|who|when|where|how|which|is|are|do|does|did|can|could|will|would|i|you|we|he|she|it|they|go|take|walk|turn|tell|say)\b/

// Whether a sentence is a word for the prints. Everything in it has to be in the
// table, so a request is never quietly changed into a smaller one.
export function roomWord(text,book,{asked=false}={}){
  const s=tidy(text)
  if(!s||!book||denial.test(s))return null
  const wants=request.test(s),rest=s.replace(request,'')
  if(!wants&&asks.test(s))return null
  const tokens=rest.split(' ').filter(w=>w&&!small.has(w))
  if(!tokens.length||tokens.length>(wants?3:asked?3:2))return null
  const query=book.find(tokens.join(' '))
  if(!query?.parts.length||query.claim||query.parts.some(p=>p.rows&&!p.rows.length))return null
  // A pair such as “lunar module” is one entry. Count what was understood.
  const known=query.parts.reduce((n,p)=>n+p.word.split(' ').length,0)
  if(known<tokens.length)return null
  if(!asked||tokens.length>1){
    // “Something about home” is a word, “what you see” is a question for the guide.
    let action=intent(text,{})
    if(wants&&action==='detail')action=intent('show me '+tokens.join(' '),{})
    const search=!action||action==='clarify'||action.startsWith('search_')||
      action.startsWith('show_')&&subjects.includes(action.slice(5))
    if(!search)return null
  }
  return tokens.join(' ')
}

// What a sentence says about the print in question.
export function verdict(text){
  const s=tidy(text),plain=reply(text)
  if(plain==='yes'||/^(?:(?:yes|yeah) )?(?:it|this|that|this one|that one)(?: really| does| just)? (?:fits?|does|is it|works)$|^(?:perfect|exactly|this one|that one|thats it|thats the one)$/.test(s))return 'yes'
  if(plain==='no'||/^(?:(?:no|nope) )?(?:it|this|that) (?:really )?(?:doesnt|does not|isnt|is not)\b|^(?:another one|next|not this one|not that one|something else)$/.test(s))return 'no'
  return null
}

// Nobody can follow a light that is behind them. Until the visitor has turned,
// it waits at the edge of what they see, on the side to turn to.
export function ahead(me,dx,dz){
  const off=Math.atan2(-dx,-dz)-me.yaw,turn=Math.atan2(Math.sin(off),Math.cos(off))
  if(Math.abs(turn)<=.5)return null
  const a=me.yaw+Math.sign(turn)*.42
  return {x:me.x-Math.sin(a)*2.4,z:me.z-Math.cos(a)*2.4}
}

// Metres in front of somebody. Less than nothing is behind them.
const toward=(p,me)=>-(Math.sin(me.yaw)*(p.x-me.x)+Math.cos(me.yaw)*(p.z-me.z))
// Whether a print hangs at arm's length in front of somebody.
export function before(p,me){
  if(!p)return false
  const d=Math.hypot(p.x-me.x,p.z-me.z)
  return d<1.7&&toward(p,me)>d*.8
}

// A print of the ground that the visitor has walked on, by its caption.
export const terrain=row=>/^AS11-40-/.test(row?.frame)&&/^Moonwalk/.test(row.note??'')&&
  /\b(?:ground|soil|craters?|plain|terrain|surface|dust|rocks|landing site)\b/i.test(row.label)

// Say “you” only for an answer given during this walk.
export function question(answer,row,{lone=false,tries=0}={}){
  if(lone)return 'photographs.lone'
  if(answer.before?.has(row))return 'photographs.before'
  return tries===1?'photographs.next':tries>1?'photographs.third':answer.feeling?'photographs.fits':'photographs.is'
}

// “Why this one?” and “How did you choose?”
export const chosen=/^(?:how (?:do|did) (?:you|it|they|the room|the prints) (?:know|choose|pick|decide)(?: that| these| this| them)?|why (?:this|that|these|those)(?: one| ones| prints?| photos?| pictures?)?(?: first)?|why is (?:it|this|that one) first)$/

export function scene(kit){
  const {friend,wish,wings,camera,links,walker}=kit
  const asked=wings.vault.asked
  let atlas=null
  let clock=0,phase='idle',time=0
  let greeted=false,answer=null,offer=-1,tries=0,dwell=0,from=null,kept=null,back=false
  let pending=0,promised=0,spoken=false,cued=false,held=0,told=false,asking=false,side=1,shown=null,own=[],hung=0,shownAt=0,shows=0,offered=false
  const here=()=>!kit.annex.active&&wings.name()===WALL
  const to=next=>{phase=next;time=0}
  // The piece of a photograph: see riddle.js. Shadow asks for it when a link has brought one.
  let slip=null,ray=null
  const paper=()=>slip??=createSlip(kit.el,{T:kit.T,camera,reduced:kit.reduced,close:()=>puzzle.drop(),send,more:()=>puzzle.more()})
  const puzzle=kit.hunt=hunt({friend,wish,vault:wings.vault,walker,store:finds(kit.storage),slip:paper,look,scan,ahead,lead:walk,record(type,id){kit.record(type,id);tally()},focus:hit=>wings.vault.focus(hit),reduced:()=>!!kit.reduced?.(),
    // An upright phone shows less than 20 degrees to each side.
    view:()=>Math.min(.5,Math.atan(Math.tan(camera.fov*Math.PI/360)*camera.aspect))})
  function look(){
    ray??=new kit.T.Raycaster()
    camera.updateMatrixWorld();ray.setFromCamera({x:0,y:0},camera)
    return wings.vault.pick(ray)
  }
  async function scan(row){
    const blob=new Blob([await kit.read('/media/'+row.src,row.sha)],{type:'image/jpeg'})
    if(typeof createImageBitmap==='function')return createImageBitmap(blob)
    const picture=new Image(),url=URL.createObjectURL(blob)
    picture.src=url
    try{await picture.decode()}finally{URL.revokeObjectURL(url)}
    return picture
  }
  async function send(){
    const url=address({find:puzzle.link()})
    if(navigator.share&&matchMedia('(pointer:coarse)').matches)try{return await navigator.share({url})}catch(error){if(error?.name==='AbortError')return}
    try{await navigator.clipboard.writeText(url);paper().say('The link is copied. Whoever opens it gets this piece.')}
    catch{paper().say(url)}
  }
  // The pause page says how many were found, and forgets them.
  function tally(){
    const n=puzzle.store.count
    kit.el('hunted').hidden=!n;kit.el('hunts').textContent='You have found '+n+' of 24 photographs by their pieces.'
  }
  kit.el('rehunt').onclick=()=>{puzzle.store.forget();tally()}
  tally()
  const door=kit.el('seek')
  door.onclick=()=>{play();kit.el('room').focus({preventScroll:true})}
  const mine=()=>!!friend.asking?.id?.startsWith('photographs.')
  const flat=(p,me)=>p?Math.hypot(p.x-me.x,p.z-me.z):Infinity

  // “A riddle”, in any words, or the button in this room.
  const alone='Your companion has the pieces, and you walk alone now.'
  function play(text){
    if(text!=null&&!wanted(text)&&!(puzzle.phase==='hunt'&&onto(text))||!here()||!puzzle.able)return false
    if(!friend.with)return wish.say(alone,6),true
    greeted=true
    // Asked for on a walk with the guide, it comes at once, and the walk ends.
    if(kit.escort?.moving)kit.escort.halt()
    if(mine())friend.dismiss()
    if(asked.parted)friend.come()
    if(wish.current||asked.out)wish.dismiss()
    answer=null;offer=-1;wish.hand(false);document.body.classList.remove('framed')
    to('idle');void puzzle.begin(puzzle.sent??0)
    return true
  }
  function take(word){greeted=true;void wish.take({text:word});return ''}
  function greet(){
    greeted=true
    friend.ask({id:'photographs.word',text:lines['photographs.word'].text,choices:['loneliness','home'],seconds:50,
      how:kit.escort?.active?'Type one below. Or try':kit.el('invite').hidden?'Press / and type one. Or try':'Tap Ask for something. Or try',
      // A nod means “go on then”. Only a button names its own word.
      yes:how=>{take('loneliness');return how==='button'||how==='key'?'':'photographs.first'},
      no:how=>how==='button'||how==='key'?take('home'):'photographs.later',
      words(text){
        // Where the guide has brought prints, “middle” names one of them and is no word for the wall.
        if(wish.current?.seats&&['left','middle','right'].includes(intent(text,{})))return false
        if(play(text))return ''
        const word=roomWord(text,asked.book,{asked:true})
        if(word)return take(word)
        // An unknown word deserves the room's own honest answer.
        const s=tidy(text)
        return intent(text,{})==null&&!asks.test(s)&&!denial.test(s)&&s.split(' ').length<3?take(text):false
      },
      unsure:()=>{take('loneliness');return 'photographs.first'}})
  }

  // Beside the print, on the side with more room, and a little nearer the visitor.
  const beside=row=>me=>{
    const p=asked.at(row)
    if(!p)return null
    const dx=p.x-me.x,dz=p.z-me.z,d=Math.max(.3,Math.hypot(dx,dz)),k=.94
    const sides=[side,-side].map(s=>({x:me.x+dx*k-dz/d*s*.42,z:me.z+dz*k+dx/d*s*.42}))
    return sides.find(q=>walker.passable([me.x,me.z],[q.x,q.z]))??null
  }
  function put(me){
    const lone=asked.lone>=0,row=lone?asked.lone:asked.first
    if(row<0||!answer)return
    // A print the models are sure of needs no vote. Nothing is asked about it.
    if(!lone&&!answer.feeling&&asked.chance(row)>=SURE){to('shown');return}
    // Ask about a print once it is really there. Some cross the whole room.
    if(flat(asked.at(row),me)>3&&asked.age<14)return
    offer=row;dwell=0;from={x:me.x,z:me.z}
    asked.front(row);wish.hand(true)
    side=me.z>3.6?-1:1
    friend.go(beside(row),{seconds:70})
    const id=question(answer,row,{lone,tries})
    friend.ask({id,text:lines[id].text,sure:false,seconds:lone?9:36,
      yes:how=>decide(target(),how),no:()=>refuse(target()),
      words:text=>{
        const said=verdict(text)
        if(said)return said==='yes'?decide(target(),'words'):refuse(target())
        const word=roomWord(text,asked.book,{asked:true})
        return word?take(word):false
      },
      silence:()=>{to('shown');friend.come();return lone?null:'photographs.time'}})
    to('fits')
  }
  // The sign shows the title of the print in view, so a nod answers for that one.
  const target=()=>asked.held?.index??offer
  function decide(row,how){
    const first=row===offer
    asking=true
    const taken=!!answer&&wish.reply(true,row)
    asking=false
    if(!taken)return ''
    keep(row)
    return first&&how!=='walk'?'photographs.agree':'photographs.yours'
  }
  // From here on it is the visitor's print, whichever way they chose it.
  function keep(row){
    const word=answer.heard
    friend.walk.keep(word,asked.frames[row])
    kept={word,row,frame:asked.frames[row],at:friend.clock,done:false}
    asked.gather(row)
    side=-side
    friend.go(beside(row),{seconds:22})
    to('kept')
  }
  function refuse(row){
    asking=true
    const taken=!!answer&&wish.reply(false,row)
    asking=false
    if(!taken)return ''
    if(row===offer||offer<0)tries++
    friend.come()
    if(tries>2||asked.lone>=0){to('over');return 'photographs.none'}
    to('again')
    return ''
  }

  // Something the visitor kept comes back once, much later in the same visit.
  function remember(){
    kept.done=true
    if(!wish.present('“'+kept.word+'”',[kept.row],['Your choice']))return
    asked.mark(kept.row)
    shown=wish.current
    wish.hand(true);friend.hold({radio:true})
    to('returning')
  }
  function still(){
    friend.ask({id:'photographs.return',text:lines['photographs.return'].text,seconds:16,
      yes:()=>{to('leaving');return 'photographs.still'},no:()=>{to('leaving');return 'photographs.changed'},
      words:()=>false,silence:()=>{to('leaving');return null}})
    to('return')
  }

  // They have stood where some of these were taken, see friend-trip.js. One line
  // about it. The prints come off the wall for it, unless the visitor is looking
  // at one already. Whoever walks off meanwhile is shown them once more, no more.
  function stood(trip){
    const hit=kit.visits?.active,row=hit?.photo?asked.rows[hit.index]:null
    if(row&&trip.matched(row.frame.toLowerCase()))return friend.say('photographs.there',{hold:7})
    if(!trip.frames.length)return terrain(row)&&friend.say('photographs.there.ground',{hold:7})
    if(shows>1)return
    // The last three. That is as many as the room can hold up.
    own=trip.frames.map(id=>asked.rows.findIndex(r=>r.frame.toLowerCase()===id)).filter(i=>i>=0).slice(-3)
    if(!own.length||!wish.present('Where you stood',own))return
    ++shows
    shown=wish.current;shownAt=hung=0
    wish.hand(true);friend.hold({radio:true})
    to('stood')
  }

  // The empty frame. The roll keeps its own time and needs nobody to run it.
  // The companion says at most three things, and the brass plate says the rest.
  async function begin(){
    pending=0;greeted=true;puzzle.stop()
    const book=await asked.load()
    if(!book||!here())return false
    if(mine())friend.dismiss()
    wish.dismiss()
    if(!asked.part(camera))return false
    answer=null;cued=told=false;held=0
    friend.hold({exhibits:true,radio:true})
    friend.go(window,{seconds:900})
    document.body.classList.add('framed')
    to('roll')
    kit.record('empty-frame','come')
    return true
  }
  // On the other side of the frame. Step there, and we change places.
  function window(me){
    const roll=asked.roll
    if(!roll||!asked.parted)return null
    const b=roll.bearing,s=roll.over?-roll.side:side
    if(roll.over)side=s
    const x=me.x+Math.cos(b)*1.18+Math.sin(b)*s*1.02,z=me.z-Math.sin(b)*1.18+Math.cos(b)*s*1.02
    return {x,z}
  }
  function seek(){
    // Whoever asks for this wants company, even after “leave me alone”.
    friend.wake()
    if(!here()){
      const guided=!!kit.escort?.active
      // The guide panel already shows the question. The buttons are ours.
      friend.unsay(friend.snapshot().id)
      const open=friend.ask({id:'photographs.walk',text:guided?null:lines['photographs.walk'].text,seconds:40,yes:lead,no:()=>'photographs.nowalk'})
      // Somebody who walks alone is told the way instead of being asked.
      return lines[open?'photographs.walk':'photographs.alone'].text
    }
    if(!asked.parted){
      if(mine())friend.dismiss()
      void begin()
    }
    friend.walk.said.add('photographs.empty')
    return lines['photographs.empty'].text
  }
  // Ahead of the visitor to this room, from wherever they are.
  function walk(){
    const route=createRoute({body:walker})
    route.lead('photographs','point')
    friend.go(me=>{
      route.update(1/60)
      const next=route.snapshot().waypoint
      if(!next)return null
      const [x,z]=next,d=Math.hypot(x-me.x,z-me.z),k=Math.min(1,3.3/Math.max(.1,d))
      const way=ahead(me,x-me.x,z-me.z)
      if(way&&walker.passable([me.x,me.z],[way.x,way.z]))return way
      return {x:me.x+(x-me.x)*k,z:me.z+(z-me.z)*k}
    },{seconds:150,through:true})
  }
  function lead(){
    pending=friend.clock+150;promised=0;spoken=false
    if(kit.escort?.active){kit.escort.visit?.('photographs');return ''}
    walk()
    return 'photographs.way'
  }
  function film(dt,me){
    const roll=asked.roll
    roll.crowded=!!kit.escort?.active
    if(!asked.parted){
      if(links.stats.playing===CLIP&&roll.mode!=='left')links.stop()
      const finished=roll.mode==='left'
      document.body.classList.remove('framed')
      friend.come()
      // Let the last sentence stand in a quiet room before the radio returns.
      if(finished){friend.say('photographs.out',{after:.5,hold:7});to('after')}
      else{friend.hold(null);to('idle')}
      return
    }
    // A trip that was interrupted at the door never reports an arrival.
    if(promised&&!spoken&&friend.clock-promised>1.2){spoken=true;friend.say('photographs.empty',{hold:5.4})}
    if(!roll.arrived)return
    held+=dt
    if(!cued&&held>.7&&!friend.speaking){
      cued=true
      const p=roll.place
      roll.say('tape')
      void links.cue(CLIP,[8-p.z,p.y,3.6+p.x]).then(ok=>{
        if(ok)friend.walk.hear('columbia','the line about the one in the command module')
        if(asked.parted)roll.say('ready')
      })
    }
    const now=roll.index>=0?roll.frames[roll.index]:null
    if(!told&&now&&!now.dated&&now.number>6603&&links.stats.playing!==CLIP){
      told=true
      friend.say('photographs.gap',{hold:6})
    }
  }
  // With the guide closed, typed and spoken sentences reach the room this way.
  wish.seek=text=>{
    const line=puzzle.about(text)
    if(line){friend.say(line);return true}
    if(play(text))return true
    const id=mine()&&friend.asking.id,said=/riddle\.(?:again|all)$/.test(id)?another(text):id&&id!=='photographs.word'&&verdict(text)
    if(said==='yes'||said==='no'){friend.answer(said==='yes','words');return true}
    if(answer&&asked.out&&chosen.test(tidy(text))){wish.say(lines['photographs.how'].text,8.4);return true}
    if(intent(text,{})!=='seek_collins'||!here())return false
    seek();friend.say('photographs.empty',{hold:5.4})
    return true
  }
  // Later answers go to the sign in the room. They count as much as mine.
  wish.answered=(yes,row)=>{
    if(asking||!yes||!answer||!here())return
    keep(row);friend.say('photographs.agree')
  }
  friend.seekCollins=seek
  // The guide sends a request for a subject the same way as a typed word.
  friend.word=text=>{
    const word=here()&&roomWord(text,asked.book)
    if(!word)return false
    take(word);return true
  }
  friend.arriving=dest=>{
    if(dest!=='photographs'||spoken||!pending&&!promised)return null
    spoken=true;friend.walk.said.add('photographs.empty')
    return lines['photographs.empty'].text
  }
  friend.putAway=()=>{puzzle.stop();return wish.out&&(wish.dismiss(),true)}

  return {rooms:[WALL],
    enter(again){
      back=again
      if(!kit.el('alone').checked)wish.greet()
      // Whoever walked alone through Shadow gets the piece from their link here, once they have company.
      const gift=puzzle.sent??(!puzzle.met&&!kit.outside?.letter&&!kit.outside?.ahead&&Number(carried(globalThis.location?.hash).find))
      if(gift){greeted=true;to('idle');return void puzzle.begin(gift)}
      // The empty frame may be here already, for somebody who had asked for quiet.
      if(!asked.parted)to('idle')
    },
    leave(){
      puzzle.stop();door.hidden=true
      if(links.stats.playing===CLIP)links.stop()
      document.body.classList.remove('framed')
      if(phase==='stood')wish.dismiss()
      wish.hand(false);answer=null;offer=-1;tries=0
      to('idle')
    },
    doubt:()=>phase==='roll'&&asked.roll?.unsure?1:phase==='fits'&&asked.lone>=0?1:puzzle.doubt(),
    hint:()=>lines[!puzzle.on?'photographs.hint':kit.reduced?.()?'photographs.riddle.dots':'photographs.riddle.hint'].text,
    // Nobody makes a remark about a bay while somebody searches in it.
    busy:()=>puzzle.on,
    touch:ray=>puzzle.touch(puzzle.on?wings.vault.pick(ray):null),
    hear:text=>puzzle.about(text)??(!play(text)?null:puzzle.on?'photographs.riddle.get':{text:alone}),
    otherwise(text){
      const s=tidy(text)
      // Only about the prints that came for a word. The guide explains its own.
      if(answer&&chosen.test(s))return lines['photographs.how'].text
      const row=asked.out&&!asked.parted?asked.held?.index??(offer>=0?offer:asked.first):-1
      if(row>=0){
        const r=asked.rows[row]
        if(/^(?:where (?:is|does|was) (?:it|this|that|this one|that one)(?: from)?(?: (?:on|hang|hanging|on the wall|hang on the wall|normally|usually))*|where on the wall is (?:it|this|that))$/.test(s)){
          atlas??=createAtlas(wings.vault)
          return r.frame+'. '+atlas.byId(r.id).location
        }
        if(/^(?:what(?:s| is| am i looking at)?(?: (?:it|this|that|this one|that one|in this (?:picture|photo|print)))?|which (?:one|frame|photo|picture) is (?:it|this|that)|what (?:should|do) (?:i|we) (?:notice|see)(?: here)?|tell me about (?:it|this|that|this one))$/.test(s))
          return r.frame+' · '+r.label
      }
      const word=roomWord(text,asked.book)
      return word?take(word):null
    },
    update(dt,me){
      clock+=dt;time+=dt
      if(pending){
        if(friend.clock>pending)pending=0
        else if(!kit.escort?.moving&&me.seconds>.8){
          pending=0
          // The guide's panel says it on arrival. Otherwise the companion does.
          if(kit.escort?.active)promised=friend.clock
          void begin().then(ok=>{
            if(!ok)promised=0
            else if(!promised&&!spoken){spoken=true;friend.say('photographs.empty',{hold:5.4})}
          })
        }
        return
      }
      if(phase==='roll')return film(dt,me)
      // A word, the empty frame or a walk with the guide comes first. Then the piece is put away.
      if(puzzle.on&&(kit.escort?.moving||asked.parted||wish.current&&!puzzle.own))puzzle.stop()
      door.hidden=puzzle.on||!puzzle.able||!asked.book||asked.out||wish.typing||!!friend.asking&&friend.asking.id!=='photographs.word'||!!kit.escort?.active
      if(puzzle.on)return puzzle.update(dt,me)
      if(phase==='after'){
        if(time<9.5&&!wish.current)return
        friend.hold(null);to('idle')
      }
      const now=asked.out&&wish.current&&!wish.current.seats?wish.current:null
      if(now!==answer){
        // Another word, or the prints went home. An open question is void.
        const replaced=!!now
        if(friend.asking&&mine()&&friend.asking.id!=='photographs.walk'&&(now||phase==='fits'))friend.dismiss()
        answer=now;offer=-1;tries=0
        if(replaced){greeted=true;wish.hand(true);friend.hold({radio:true});friend.unsay('photographs.time','photographs.agree','photographs.yours');to('word')}
        else if(!/^(?:return|leaving)/.test(phase)){wish.hand(false);friend.hold(null);friend.come();to('idle')}
      }
      const busy=wish.typing||kit.escort?.moving||kit.escort?.recording||kit.escort?.talking
      if(phase==='word'){
        if(asked.settled&&asked.age>2.9&&!busy&&!friend.asking&&!friend.speaking)put(me)
        else if(asked.age>9&&friend.asking&&!mine())to('shown')
      }else if(phase==='again'){
        if(time>2.1&&!friend.speaking&&!busy)put(me)
      }else if(phase==='fits'||phase==='shown'){
        if(phase==='shown'&&time-dt<=0){wish.hand(false);friend.hold(null)}
        const h=asked.held,near=offer>=0&&h&&h.index!==offer?flat(asked.at(h.index),me):9
        const walked=from&&Math.hypot(me.x-from.x,me.z-from.z)>.3
        dwell=walked&&near<1.02?dwell+dt:0
        if(dwell>.75){
          const row=h.index
          if(mine())friend.dismiss()
          friend.say(decide(row,'walk'))
        }else if(phase==='fits'&&!friend.asking)to('shown')
      }else if(phase==='over'){
        if(time>3.4){wish.dismiss();to('idle')}
      }else if(phase==='kept'){
        if(time>17||time>5&&flat(asked.at(kept.row),me)>2.9){wish.dismiss();friend.come();to('idle')}
      }else if(/^(?:return|leaving)/.test(phase)){
        if(!asked.out||wish.current!==shown){
          // It was sent away, or the guide has put something else up.
          if(friend.asking?.id==='photographs.return')friend.dismiss()
          shown=null;wish.hand(false);friend.hold(null);to('idle')
        }else if(phase==='returning'){
          // Nobody is asked about a print behind their back.
          const p=asked.at(kept.row),far=p?flat(p,me):9
          if(p&&toward(p,me)>far*.6){if(far<1.9||time>12)still()}
          else if(time>20)wish.dismiss()
        }
        else if(phase==='leaving'&&time>3.2)wish.dismiss()
      }else if(phase==='stood'){
        if(!asked.out||wish.current!==shown){shown=null;wish.hand(false);friend.hold(null);to('idle')}
        else if(!shownAt){
          // They come round the visitor first. The line waits until they hang there.
          hung=own.every(i=>before(asked.at(i),me))?hung+dt:0
          if((time>9||hung>.5)&&!friend.speaking){shownAt=time;friend.say(own.length>1?'photographs.there.these':'photographs.there',{hold:7})}
        }else if(time>shownAt+11&&!friend.speaking)wish.dismiss()
      }else if(phase==='idle'&&!asked.out&&!busy&&!friend.asking&&!friend.speaking){
        if(kept&&!kept.done&&friend.clock-kept.at>30&&(me.x>44||back&&me.seconds>2)&&me.still>.4)remember()
        else if(!greeted&&me.seconds>2.2&&!kit.sounding())greet()
        else if(greeted&&me.seconds>20&&me.calm>6&&me.still>1.5&&friend.walk.trip?.untold('photographs'))stood(friend.walk.trip)
        // Once in a visit, and to nobody who has said no twice.
        else if(greeted&&!offered&&me.seconds>40&&me.calm>8&&puzzle.able&&asked.book&&puzzle.store.noes<2&&!kit.sounding()){offered=true;puzzle.offer()}
      }
    },
    snapshot:()=>({riddle:puzzle.snapshot(),phase,offer,tries,kept:kept&&{...kept},pending:!!pending,
      roll:asked.roll&&{mode:asked.roll.mode,index:asked.roll.index,metres:+asked.roll.metres.toFixed(2),over:asked.roll.over,turn:+asked.roll.turn.toFixed(2),
        sharp:asked.roll.sharp,frame:asked.roll.current?.frame??null}})
  }
}
