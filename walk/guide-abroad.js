// The friend by radio. The visitor stands on the Moon, the friend is at home in
// the museum and has only words. This file is fetched when somebody goes outside.
// guide-outside.js knows what can be said, guide-line.js carries the voice, and
// here every question and every answer takes the time that light needs.
import {outside,LIFTOFF,hours,spots,things,people,topics,told,greeting,present,hourOf,beside,nameOf,since,aboard,houston,print,frames,outsideIntent,isOutside,checkLook} from './guide-outside.js'
import {createLine} from './guide-line.js'

const READ=1.6   // seconds that an answer stands before the next one may follow
const RATE=.7    // seconds between two notes to the voice service
// What a visitor can orient by. Eagle's many parts would drown the rest.
const marks=['ladder','flag','sheet','television','seismometer','mirror','crater','way','bag','eagle']
const upper=text=>text[0].toUpperCase()+text.slice(1)
const minute=t=>print(t).slice(0,-3)
// “AS11-40-5872 … at about 110:04”. The place says the second, and nobody was that exact.
const taken=id=>Number.isFinite(frames.get(id))?' at about '+minute(frames.get(id)+30):''
const metres=n=>{const m=Math.max(1,Math.round(n));return m+(m===1?' metre':' metres')}
const side=turn=>Math.abs(turn)<.4?'ahead of you':Math.abs(turn)>2.5?'behind you':turn>0?'to your right':'to your left'
const facing={ahead:t=>Math.abs(t)<.7,behind:t=>Math.abs(t)>2.3,left:t=>t<0&&t>-2.5,right:t=>t>0&&t<2.5}
const shall=' Shall I turn the clock there?'
// What can still be said to somebody who comes down in Eagle: see moon/ride.js.
const flying=/^(?:tell|about|when)_|^(?:home|stop|stay|repeat|time|hours|done|help|clarify)$/
const seated=({way,touch})=>'You’re in Eagle now, on the way down. I can’t help you fly, because my words come '+(2*way).toFixed(1)+' seconds late. '+
  (touch?'The arrow after the clock':'The key ]')+' takes you outside.'

// Where a thing stands for this visitor, or null when nothing can tell.
function stand(id,place){
  for(const spot of things[id].of){
    const at=place.where?.(spot)
    if(at&&Number.isFinite(at.metres)&&Number.isFinite(at.turn))return at
  }
  return null
}
// The marks that stand there now, the nearest first.
const round=(look,place,test=()=>true)=>marks.map(id=>({...things[id],at:present(id,look.clock)&&stand(id,place)}))
  .filter(o=>o.at&&test(o.at.turn)).sort((a,b)=>a.at.metres-b.at.metres)
function whereabouts(id,place){
  const {name,lies}=things[id],at=stand(id,place)
  if(at)return upper(name)+' is '+(at.metres<2.5?'right '+(Math.abs(at.turn)<.4?'in front of':Math.abs(at.turn)>2.5?'behind':'beside')+' you.':metres(at.metres)+' away, '+side(at.turn)+'.')
  return upper(name)+(lies?' is '+lies+'.':' is there, but I can’t tell you how far.')
}
// Nobody stands there, but the place knows where the two of them were at this second.
// From this many metres their label can be read: see walk/moon/labels.js.
const READS=24
const off=at=>at.metres<2.5?'right '+(Math.abs(at.turn)<.4?'in front of':Math.abs(at.turn)>2.5?'behind':'beside')+' you':'about '+metres(at.metres)+' from you, '+side(at.turn)
function whereWas(id,look,place){
  const {name}=things[id],at=stand(id,place),[,,from,until]=spots[things[id].of[0]],h=hourOf(id)
  if(at)return {text:'At this second '+name+' was '+off(at)+'. Nobody draws him'+(at.metres<READS?', but look there and you can read what he did.':'. Look for his prints.')}
  if(look.clock>=from&&look.clock<until)return {text:'I can’t tell you where '+name+' was at this second.'}
  return {text:name+(look.clock>=LIFTOFF?' has left with Eagle.':look.clock>=until?' is back inside Eagle at this hour.':' is still inside Eagle at this hour.')+
    ' Shall I turn the clock to '+minute(hours[h].t)+'?',offer:'hour_'+h}
}
// Not there yet, or gone already.
function missing(id){
  const h=hourOf(id)
  const text=upper(things[id].name)+' '+(things[id].gone??'isn’t there at this hour')+'. '+since(id)
  return h?{text:text+' Shall I turn the clock to '+minute(hours[h].t)+'?',offer:'hour_'+h}:{text:text+' None of the hours on the clock shows it.'}
}
function turnTo(id,look,place,text=nameOf(id)+'. '+hours[id].say){
  const into=look.clock-hours[id].t
  if(look.hour===id&&into>-3&&into<30)return {text:'You’re there already. '+hours[id].say}
  return {text,act:()=>place.turn(id)}
}

// What the friend answers to one action of the closed list, and what happens
// with it. What lies before the eyes in 'look' is from the second of the question.
// The clock and the place are from now: a visitor who has turned round since then
// is told the side that is right now.
export function reply(action,{place,look,touch=false,last='',misses=0,seen=0,asked=false}){
  const say=(text,rest)=>({text,...rest}),facts={way:place.way,clock:look.clock,touch}
  const [,kind='',id='']=/^([a-z]+)_(.+)$/.exec(action)??[]
  if(aboard(look)&&!flying.test(action))return say(seated(facts))
  if(action.startsWith('search_'))return place.find?say('I’ll ask the photographs.',{act:()=>place.find(id.replaceAll('_',' '))}):
    say('Ask them yourself: press / and type one word.')
  if(kind==='hour')return turnTo(id,look,place)
  if(kind==='tell'){
    const were=id==='alone'?people.map(p=>[things[p].name,stand(p,place)]).filter(([,at])=>at):[]
    return say(told(id,facts)+(were.length?' At this second '+were.map(([name,at],i)=>name+(i?' ':' was ')+off(at)).join(', and ')+'.':''),topics[id].offer?{offer:topics[id].offer}:{})
  }
  // “When was this taken?” means the photograph that lies before the eyes.
  if(action==='when_door'&&look.match&&look.match!=='as11-40-5903'&&taken(look.match))
    return say(look.match.toUpperCase()+' was taken'+taken(look.match)+'. The big photograph in Shadow is from about 110:43.')
  if(kind==='when'&&hours[id])return look.hour===id&&Math.abs(look.clock-hours[id].t)<600?say(hours[id].when):say(hours[id].when+shall,{offer:'hour_'+id})
  if(kind==='when')return say(since(id))
  if(things[id]&&kind!=='side'){
    const {name,about,lies}=things[id],here=present(id,look.clock)
    if(people.includes(id)&&kind!=='about'){
      const was=whereWas(id,look,place)
      return kind==='lead'?{...was,text:'You walk alone out there. I can only talk. '+was.text}:was
    }
    if(kind==='about')return say(about+(here||people.includes(id)?'':' You won’t see it at this hour.'))
    const h=hourOf(id)
    // “Show me” turns the clock, if the thing is not there yet. A question only offers it.
    if(!here&&kind==='find'&&h)return turnTo(h,look,place,nameOf(h)+'. '+upper(name)+' is there now'+(lies?', '+lies:'')+'.')
    const at=here?say(whereabouts(id,place)):missing(id)
    if(kind==='lead')return {...at,text:'You walk alone out there. I can only talk. '+at.text}
    return id==='way'?say(at.text+' '+about):at
  }
  if(kind==='side'){
    const [a,b]=round(look,place,facing[id])
    return say(a?upper(a.name)+', '+metres(a.at.metres)+' away.'+(b?' And farther off '+b.name+'.':''):'Nothing that I know of. Only ground.')
  }
  switch(action){
    case 'later':case 'earlier':{
      const step=action==='later'?1:-1,h=beside(look,step)
      if(!h)return say(step>0?'That’s the last hour on the clock.':'That’s the first hour on the clock.')
      return say(nameOf(h)+'. '+hours[h].say,{act:()=>place.turn(h)})
    }
    // Back to the beginning of this hour, and its tape begins again.
    case 'again':
      if(look.hour)return say('Once more. '+nameOf(look.hour)+'. '+hours[look.hour].say,{act:()=>place.turn(look.hour)})
      break
    case 'near':{
      if(look.match)return say('You see what the camera saw for '+look.match.toUpperCase()+taken(look.match)+', laid over the place itself.')
      if(look.near){
        const [thing,name]=spots[look.near]
        return say((/^the (?:ground|place|leg)/.test(name)?upper(name)+'. ':'That’s '+name+'. ')+things[thing].about)
      }
      const [a]=round(look,place)
      return say('I have no note about what is in front of you. '+(a?'The nearest thing I know is '+a.name+', '+metres(a.at.metres)+' away, '+side(a.at.turn)+'.':'Look straight at something and ask again.'))
    }
    case 'around':{
      const near=round(look,place).slice(0,3).map(o=>upper(o.name)+', '+metres(o.at.metres)+' '+side(o.at.turn)+'.')
      return say(near.join(' ')||'Ground and sky, as far as I know.')
    }
    case 'now':return say(look.hour&&look.clock-hours[look.hour].t<600?hours[look.hour].say:'It’s '+minute(look.clock)+', and nothing on my list happens in this minute.')
    case 'next':{
      const h=beside(look,1)
      return h?say('Next on the clock is '+nameOf(h)+'. Shall I turn to it?',{offer:'later'}):say('That’s the last hour on the clock.')
    }
    case 'time':return say('The mission clock says '+minute(look.clock)+'. In Houston it’s '+houston(look.clock)+'.')
    case 'hours':return say('There are twelve. '+['coming','step','flag','washington','inside','before'].map(h=>hours[h].name).map((n,i)=>i?n:upper(n)).join(', ')+', and six more between them. Say one.')
    case 'todo':{
      const open=/(?:Still open|To do outside): (.*)\.$/.exec(String(place.list?.()??''))?.[1].replace(/ \([^)]*\)/g,'').split(', ')??[]
      const three=Array.from({length:Math.min(3,open.length)},(_,i)=>open[(seen*3+i)%open.length])
      return say(three.length?'You could '+(three.length>1?three.slice(0,-1).join(', ')+' or ':'')+three.at(-1)+'. Or just stand there for a while.':'Your list is done. Stay as long as you like.')
    }
    case 'done':{
      const list=/Done outside: (.*?)\.(?: Still open|$)/.exec(String(place.list?.()??''))?.[1]
      return say(list?('Ticked off so far: '+list+'.').slice(0,400):'Nothing is ticked off yet, and nobody is counting.')
    }
    case 'home':return place.home?say('I’ll bring you in.',{act:()=>place.home()}):say('I can’t fetch you from here. Walk into the photograph beside Eagle.')
    case 'repeat':return say(last||'I haven’t said anything yet.')
    case 'stop':return say('I’ll be quiet.')
    case 'stay':return say('All right. Nothing changes.')
    case 'help':return say('Ask what something is, where it is, or for an hour like “the first step”. “Bring me home” brings you home.')
  }
  // A question without an answer is something else than words that make no sense.
  // Nobody reads the same shrug twice in a row.
  const [first,second]=asked?['I don’t know that one. ','I don’t know that either. ']:['I didn’t catch that. ','I’m not sure what you mean. ']
  return say((misses%2?second:first)+(!!asked===!(misses%2)?'Ask me about something you see, an hour, or the way home.':'Try “Where is the flag?” or “Show me the first step.”'))
}
const question=/^(?:who|whose|whos|what|whats|which|when|where|why|how|is|are|was|were|do|does|did|can|could|will|would|has|have|had|should)\b|\?\s*$/i

// Knowledge is still worth reading at home. Whatever was about the place, the
// clock or the keys out there is not, and small talk has had its time.
const spent=new Set(('there lead hello bye fine thanks with more joke feel wonder see message close museum '+
  'mute keys legs limit earth edge alone where pins pictures stone north words globe nearside').split(' ').map(id=>'tell_'+id))
const keeps=action=>/^(?:tell|about|when)_|^time$/.test(action??'')&&!spent.has(action)

// The thing or the hour that an action names. “It” means that in what is asked next.
const names=(action,at)=>/^(?:where|find|lead|about|when|hour)_(.+)$/.exec(action)?.[1]??(action==='near'&&at.near?spots[at.near][0]:null)
const RECENT=60  // seconds

// 'say' writes into the panel, 'caption' where the friend speaks, and 'link' is
// the live call, if there is one: {ready, receipt(seq,state,text), observe()}.
export function abroad({floor,ctx,say,caption,link=()=>null,home=null,company=()=>false,plain=()=>false,touch=()=>false,reduced=()=>false,record=()=>{},now=()=>performance.now()/1000}){
  let place=null,line=null,mail=[],offer=null,it=null,named=0,last='',misses=0,revision=0,free=0,told=0,ideas=0,stamp='',noted=0,trips=0,seen=checkLook({})
  // The method that brings somebody home comes with the place, or from outside.js.
  const here=()=>place.home||!home?place:Object.create(place,{home:{value:home}})
  function look(){try{seen=checkLook(place.look())??checkLook({})}catch{seen=checkLook({})}return seen}
  const trip=()=>2*place.way,far=()=>place.way.toFixed(1)
  function note(id){if(id){it=id;named=now()}}
  function answer(action,at,asked){
    const said=reply(action,{place:here(),look:at,touch:touch(),last,misses,seen:ideas,asked})
    misses=action==='clarify'?misses+1:0
    note(names(action,at))
    if(action==='todo')ideas++
    return said
  }
  // Something is on its way. It is opened when it arrives.
  function post(open,rest={}){mail.push({due:now()+trip(),open,...rest})}
  // A line that nobody has to ask for travels as well.
  const write=(text,rest)=>post(()=>({text}),rest)
  function arrive(letter){
    const {text,act,offer:next=null}=letter.open()
    offer=next
    if(letter.action!=='repeat')last=text||last
    // An effect may end the walk, and then nobody is out there to read.
    act?.()
    if(!place)return
    if(text)say(text)
    // The voice has tones of its own.
    if(letter.typed&&!link()?.ready)line?.ring()
    record('outside/answer',letter.action?.split('_')[0]??'line')
  }
  return {
    get place(){return place},
    get way(){return place?.way??0},
    // Somebody has gone out, or calls from out there ('called').
    open(next,called=false){
      if(place===next)return
      place=next;++revision;mail=[];offer=it=null;stamp='';free=0
      line=ctx?createLine({ctx,place,plain,caption}):null
      floor.abroad(line)
      if(called){
        say('Calling home. '+far()+' s each way.')
        write(trips++?'I’m here.':'I’m here. Ask me something, or tell me where to turn the clock.')
      }else write(trips++?greeting.again:greeting.out(place.way))
    },
    // Home again. The words that were in the air are read at home, and the voice
    // goes on beside the lamp.
    back(){
      if(!place)return
      const air=line?.close()??'',late=mail.filter(m=>m.typed)
      const useful=late.findLast(m=>keeps(m.action))
      // At home there is no clock that could be turned.
      const rest=useful?.open().text.replace(/ (?:Shall I [^?]+\?|You won’t see it at this hour\.)$/,'')
      place=line=null;mail=[];offer=null;++revision
      floor.abroad(null)
      if(air)caption(air)
      say(late.length?'You came home before my answer did.'+(rest?' '+rest:''):greeting.home(company()))
    },
    // The guide is closed. Whatever was on its way is not wanted any more.
    hang(){place=line=null;mail=[];offer=null},
    // Typed. The visitor's words stand there at once, the answer cannot.
    ask(text){
      const action=outsideIntent(text,offer,now()-named<RECENT?it:null)??'clarify'
      caption(text.length>96?text.slice(0,95)+'…':text,'you')
      if(action==='end_visit')return action
      const at=look(),asked=question.test(text.trim())
      note(names(action,at))
      post(()=>answer(action,{...look(),near:at.near,match:at.match},asked),{action,typed:true})
      say('On its way, '+far()+' s.'+(told++?'':' The answer needs as long again.'))
      return action
    },
    // The key and the button for silence. What is under way still arrives.
    stop(){
      if(!place)return
      post(()=>answer('stop',seen),{action:'stop',typed:true})
      say('“Stop” is on its way, '+far()+' s.')
    },
    // Spoken. The voice needs its answer now, because its words have the way
    // still before them. What the answer does out there comes with the words.
    execute(action,seq){
      if(!place||!isOutside(action)){link()?.receipt(seq,'cancelled','They have gone elsewhere.');return}
      const said=answer(action,look())
      link()?.receipt(seq,'answer',said.text)
      if(action==='stop')floor.hush()
      post(()=>said,{action})
    },
    // Ids and numbers from closed lists. Nothing that anybody typed or said.
    view(){
      return {room:outside,frames:[],focus:null,kind:null,cue:null,revision,outside:look(),...(offer?{offer}:{}),...(place.tape?{tape:true}:{}),...(reduced()?{reduced:true}:{})}
    },
    update(){
      if(!place)return
      const t=now()
      // One at a time, in the order in which they were sent.
      if(mail.length&&t>=mail[0].due&&t>=free){
        const letter=mail.shift()
        free=t+READ;arrive(letter)
        if(!place)return
      }
      const {hour,near,match,holding,done}=look(),next=[hour,near,match,holding,done,!!place.tape,offer].join('/')
      if(next!==stamp&&t-noted>RATE){stamp=next;noted=t;link()?.observe()}
    },
    get waiting(){return mail.length},
    // An example in the empty line. It follows what the visitor looks at.
    get prompt(){return offer?'Yes · Not now':aboard(seen)?'How did they land?':seen.near?'What am I looking at?':seen.hour==='landed'?'Show me the first step':'What can I do here?'},
    snapshot:()=>({away:!!place,waiting:mail.length,offer,behind:line?.behind??null})
  }
}
