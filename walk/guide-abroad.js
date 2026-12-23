// The friend by radio. The visitor stands on the Moon, the friend is at home in
// the museum and has only words. This file is fetched when somebody goes outside.
// guide-outside.js knows what can be said, guide-line.js carries the voice, and
// here every question and every answer takes the time that light needs.
import {outside,LIFTOFF,lately,hours,spots,things,people,topics,told,about,greeting,present,hourOf,beside,nameOf,since,aboard,daylight,houston,print,frames,outsideIntent,unnamed,moves,isOutside,isNumber,checkLook} from './guide-outside.js'
import {clean} from './guide-intent.js'
import {createLine} from './guide-line.js'
import {recounts} from './friend-talk.js'
import {tidy} from './friend-trip.js'
import {poses} from './moon/poses.js'

const READ=1.6   // seconds that an answer stands before the next one may follow
const RATE=.7    // seconds between two notes to the voice service
// What a visitor can orient by. Eagle's many parts would drown the rest.
const marks=['ladder','flag','sheet','television','seismometer','mirror','crater','way','bag','backpack','boots','eagle']
const upper=text=>text[0].toUpperCase()+text.slice(1)
const minute=t=>print(t).slice(0,-3)
// “AS11-40-5872 … at about 110:04”. The place says the second, and nobody was that exact.
const taken=id=>Number.isFinite(frames.get(id))?' at about '+minute(frames.get(id)+30):''
const metres=n=>{const m=Math.max(1,Math.round(n));return m+(m===1?' metre':' metres')}
const side=turn=>Math.abs(turn)<.4?'ahead of you':Math.abs(turn)>2.5?'behind you':turn>0?'to your right':'to your left'
const facing={ahead:t=>Math.abs(t)<.7,behind:t=>Math.abs(t)>2.3,left:t=>t<0&&t>-2.5,right:t=>t>0&&t<2.5}
const shall=' Shall I turn the clock there?'
// What can still be said to somebody who comes down in Eagle: see moon/ride.js.
// Whatever is about walking round out there has to wait.
const flying=/^(?:about|when)_|^tell_(?!(?:where|walked|landing|rings|theirs|lead|pictures|stone|pins|take|break|write|play|prints|north|self|shade)$)|^(?:home|stop|stay|repeat|time|hours|done|help|clarify)$/
const seated=({way,touch})=>'You’re in Eagle now, on the way down. I can’t help you fly, because my words come '+(2*way).toFixed(1)+' seconds late. '+
  (touch?'The arrow after the clock':'The key ]')+' takes you outside.'
// What a class asks at Eagle’s window, often in words that mean something else outside: “35 degrees”
// is no temperature there. The first that fits wins. The facts are those of moon/ride.js, NOTES,
// moon/landing.js and docs/tranquility.md, The landing.
const cabin=[
  [/\b(?:60|sixty|30|thirty) seconds\b|^(?!.*\b(?:air|oxygen|food|water|batter\w*)\b).*\b(?:run|runs|ran|running) out\b|\bfuel\b.*\b(?:empty|gone|ends?|enough)\b|\bturn(?:ed)? back\b|\babort\w*\b/,
    'Houston counted the fuel. When the sixty seconds were over, Eagle had twenty more to land, or it had to turn back. The blue lamp came on with twenty-two of the sixty left.'],
  [/\balarms?\b|\b120[12]\b/,'The computer had more to do than it had time for. It started again with what mattered most, and flew on.'],
  [/\bblue (?:lamp|light)\b|\bcontact (?:light|lamp|mean)|^what(?: is|s) contact$|\bprobes?\b/,'The blue lamp comes on when a thin probe under one of the feet touches the ground. “Contact light” is what Buzz Aldrin says then.'],
  [/^(?!.*\b(?:hot|cold|warm|temperature|north|east)\b)(?:.*\bdegrees? (?:mean|for)\b|what\b.*\bdegrees?\b)|\b(?:marks?|numbers?|scale|lines?|digits)\b.*\b(?:window|glass|pane)\b|\b(?:window|glass|pane)\b.*\b(?:marks?|numbers?|scale|lines?|digits)\b/,
    'The computer names a number. Whoever looks along that mark on the window sees where it will land. Buzz Aldrin reads the number aloud, and the museum lights the mark.'],
  [/^(?:and |so )?(?:what|whats|why|are|is|how do|tell me)\b(?!.*\b(?:solar|guide)\b).*\b(?:needles?|instruments?|dials?|panels?|gauges?|displays?)\b/,'Two needles on the panel to the right show the speed over the ground. They stop at twenty feet a second. Paint and panel of this cabin are reconstructed.'],
  [/^(?!.*\b(?:do i|(?:can|could|should|may) (?:i|we)|collins|columbia)\b)(?:(?:and |so )?who(?: is|s| was)?(?: (?:really|actually))? (?:fl(?:ying|ew|ies)|steer\w*|driving|landing (?:it|this|her|eagle)|(?:at|has|had) the (?:stick|controls)|the pilot)\b.*|why\b.*\b(?:himself|by hand|manual\w*|the stick|steer\w*|fl(?:y|ies|ying|ew) (?:it|on|over|further|farther)|(?:not|didnt) land|land (?:there|here))\b.*|what(?: is|s) (?:that|the|this) (?:big |huge )?(?:crater|hole)\b.*)$/,
    'The computer steered for a crater about 190 metres wide, with boulders all around. So Neil Armstrong took the stick and flew on over it.'],
  [/^(?:and |so |but )?(?:how (?:high|fast|far (?:up|down|above))\b(?!.*\b(?:can|could|sound|light|radio|words|sun|flag|jump|run|walk|rocket|stone|fall)\b)|how far\b.*\b(?:the ground|the surface|below)\b)|\b(?:altitude|(?:the|our|its|your|eagles) (?:height|speed|velocity))\b(?! of (?:the )?(?:lander|flag|sun|light|sound))|^what (?:does|do|is|are)\b.*\b(?:forward|down at|coming down|numbers? (?:he|buzz|aldrin|they|mean)|(?:feet|foot) mean)\b/,
    'On the tape Buzz Aldrin reads it aloud: the height in feet, then how many feet Eagle sinks in a second. “Forward” is how many it flies on. A foot is about 30 centimetres. If you fly, the numbers stand on your screen.'],
  [/^(?!.*\b(?:dark|black|two|long|see)\b)(?:and |so )?(?:what|whats|is|where|wheres)\b.*\bshadow\b|\bdark (?:patch|spot)\b/,'When Eagle is low enough, a small dark patch far ahead is its own shadow. The Sun stands low behind you.'],
  [/^(?:and |so )?(?:what|whats|why|is|are|where)\b(?!.*\b(?:kick\w*|boots?|deep)\b).*\b(?:dust|smoke|fog|sand)\b/,'The engine blows the dust away on all sides. Without air it cannot swirl.'],
  [/^(?!.*\bcomputer\b).*\bcrash\w*\b|\bland (?:too )?hard\b/,'Nothing can happen to you. If you fly and come down too hard, the legs break and the window goes dark. Then you can fly again.'],
  [/\bwhere\b.*\b(?:buzz|aldrin|neil|armstrong)\b|\bwho\b.*\b(?:next to|beside|with) (?:me|us|him|neil|armstrong)\b|^(?:and )?who else\b|^who(?: is|s) (?:here|in here|on board|in (?:the ship|eagle|this))$/,
    'You stand where Neil Armstrong stood. Buzz Aldrin beside him read the numbers aloud. The museum puts nobody in their place.'],
  [/^(?:and |so )?where\b.*\b(?:land(?:ed|ing)?|going|(?:come|touch) down|tranquility base)\b|^what(?: is|s) (?:tranquility base|the landing site)$/,'On the Sea of Tranquility, 0.67 degrees north and 23.47 degrees east. At 102:45:40 Eagle stood there.'],
  [/^(?:and |so )?(?:how (?:long|much time|many (?:minutes|seconds)) (?:(?:does|will|did|do) (?:this|it|that|the (?:landing|ride|descent|flight)) (?:take|last)(?: (?:to land|now|in all))?$|(?:until|till|before)\b.*\b(?:land\w*|down)\b|is (?:this|it|the (?:landing|ride|descent|flight))$|.*\bleft$)|when (?:do|will|are|does|is) (?:we|they|it|he|eagle)\b.*\b(?:land\w*|there|down)\b)/,'The ride begins three minutes before the landing. At 102:45:40 Eagle stood, and the clock on your screen counts towards it.'],
  [/^(?:and |so |ok )?(?:what (?:happens|comes|is) next|whats next|then what|what will happen)\b/,'The computer steers for a crater with boulders all around. Neil Armstrong takes the stick and flies on over it. At 102:45:40 Eagle stands.'],
  [/^(?!.*\b(?:game|gold|stones?|photo\w*|astronaut|footprint|ai|first)\b)(?:and |so |but )?(?:is|are|was|were) (?:this|that|it|these|those|the (?:picture|window|view|voices?|moon|sound|ground|cabin))\b.*\b(?:real\w*|video|film\w*|movie|record\w*|simulat\w*|animat\w*)\b|^what(?: is|s) (?:real|made up|invented)\b/,
    'The voices are from 1969, each at its own second. Eagle comes down by the heights that Buzz Aldrin read aloud. The picture is made by the museum while you look.'],
  [/^(?:what(?: is|s| are)? (?:this|that|it|these|those|there|out there|outside|below(?: us| me)?)|what (?:am i|are we) (?:looking at|seeing)|what (?:do|can) (?:i|we) see|where (?:am i|are we)|what(?: is|s) this place)(?: (?:here|now|there|out there|outside))*$/,
    'You’re at Neil Armstrong’s window in Eagle, on the way down to the Sea of Tranquility. Ask me about the alarm, the numbers, the fuel or the crater.'],
  [/^(?:and |so )?what (?:did|do|does|are|is) (?:he|they|neil|buzz|armstrong|aldrin|houston)\b.*\b(?:say|said|saying|talking about)\b/,()=>told('words')],
  [/^(?:and |so )?where(?: is|s) (?:the )?(?:earth|home)\b|^what(?: is|s) (?:up there|above)\b/,'High in the west, above the edge of this window. It’s almost four times as wide as the Moon looks from home.'],
  [/^what (?:can|could|should|do|must) (?:i|we) do(?: (?:here|now|next|then|first|in here))*$/,touch=>'Listen and look out, if you like. Or land Eagle yourself: '+(touch?'the button':'E')+' takes the stick. '+(touch?'The arrow after the clock':'The key ]')+' takes you outside.']
]
export function inCabin(text,touch=false){
  const plain=clean(String(text).slice(0,320)),said=cabin.find(([words])=>words.test(plain))?.[1]
  return typeof said==='function'?said(touch):said??null
}

// What the visitor has done out there, in numbers and never in words, and what came with
// the address of the page. 'outside' is walk/outside.js, and before the Moon is loaded it
// knows little. A view from the plan was sent by nobody. The best throw may be older than
// this page, and then nobody has worked out where it would have ended at home. Of a walk
// that somebody laid out only this comes in here, that there is one: not a word of it.
export function deeds(outside){
  const s=tidy(outside?.story),{leap,stone,steps}=s.today
  return {leap:Math.max(s.best.leap,leap),stone:Math.max(s.best.stone,stone?.metres??0),home:stone&&stone.metres>s.best.stone-.1?stone.home:0,
    pictures:Math.min(12,Math.max(s.pictures,outside?.prints?.length||0)),steps,trips:s.trips,flown:s.done.includes('land'),trail:!!outside?.guest,photo:outside?.letter?.id==='for-you'&&outside.letter.from!=='plan',tour:!!outside?.tour}
}
// Where a thing stands for this visitor, or null when nothing can tell.
function stand(id,place){
  for(const spot of things[id].of){
    const at=place.where?.(spot)
    if(at&&Number.isFinite(at.metres)&&Number.isFinite(at.turn))return {metres:at.metres,turn:at.turn,name:spot===things[id].of[0]?things[id].name:spots[spot][1]}
  }
  return null
}
// The marks that stand there now, the nearest first.
const round=(look,place,test=()=>true)=>marks.map(id=>{const at=present(id,look.clock)&&stand(id,place);return {name:at?.name,at}})
  .filter(o=>o.at&&test(o.at.turn)).sort((a,b)=>a.at.metres-b.at.metres)
function whereabouts(id,place){
  const {name,lies}=things[id],at=stand(id,place)
  if(at)return upper(at.name)+' is '+(at.metres<2.5?'right '+(Math.abs(at.turn)<.4?'in front of':Math.abs(at.turn)>2.5?'behind':'beside')+' you.':metres(at.metres)+' away, '+side(at.turn)+'.')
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
function turnTo(id,look,place,text=upper(nameOf(id))+'. '+hours[id].say){
  const into=look.clock-hours[id].t
  if(look.hour===id&&(into>-3&&into<30||id==='now'&&lately(look.clock)))return {text:'You’re there already. '+hours[id].say}
  return {text,act:()=>place.turn(id)}
}

// What the friend answers to one action of the closed list, and what happens
// with it. What lies before the eyes in 'look' is from the second of the question.
// The clock and the place are from now: a visitor who has turned round since then
// is told the side that is right now.
const less=text=>text.replace(/ Shall I [^?]+\?$/,'')
// What there is to do, with the key that does it. The names are those of moon/checklist.js.
const keyed={jump:'jump with Space','see what a camera saw':'press E at a pin and see what a camera saw','take pictures yourself':'take pictures with F and then E',
  'throw a stone':'pick up a stone with E and throw it','ask the photographs a word':'ask the photographs a word with the slash key','hear the real radio':'turn the clock with the key ] to the real radio',
  'call the Earth':'look up at the Earth and call it with E','see Eagle leave':'turn the clock with the key ] and see Eagle leave','land Eagle yourself':'press E at Eagle’s ladder and land her yourself'}
// Which answer of the guide tells how each of them is done, by the ids of moon/checklist.js.
export const ways={leap:'jump',match:'pins',picture:'pictures',label:'closely',stone:'stone',quake:'shake',word:'word',radio:'tune',wish:'wished',call:'earth',crater:'east',liftoff:'leaving',land:'fly'}
export const way=(id,facts)=>id==='land'?(facts?.touch?'The button at Eagle’s ladder takes you':'Press E at Eagle’s ladder. That takes you')+' to her window, three minutes before the landing. There '+(facts?.touch?'a button':'E')+' takes the stick.':
  Object.hasOwn(ways,id)?less(told(ways[id],facts)):''
const how=/^\W*(?:(?:and|so|ok|okay|but) )?how (?:do|can|could|should|to)\b/i,listed=new Set(Object.values(ways).map(id=>'tell_'+id))
export function reply(action,view){
  if(!aboard(view.look)){
    const said=answered(action,view)
    // Nobody is offered the day on which they are there already.
    return said.offer==='hour_now'&&view.look.hour==='now'?{text:less(said.text)}:said
  }
  // The keys of the ship are others than those outside. The crater before the
  // window is not the one in the east. And the clock is where it would be turned to.
  const {offer,...said}=answered(/^(?:tell_keys|tell_legs|help)$/.test(action)?'tell_fly':action,view)
  if(action==='about_crater')return {text:'The computer was steering for it. It’s about 190 metres wide, and Eagle flew on over it.'}
  if(action==='tell_safe')return {text:'Nothing can happen to you.'}
  return offer?{...said,text:less(said.text)}:said
}
function answered(action,{place,look,touch=false,last='',misses=0,seen=0,asked=false,bare=false,own,aloud=false}){
  // The words of a call go through the service. What the visitor did out there is in
  // them only if they ask for it. In the page it may stand beside another answer.
  const unasked=aloud&&/^(?:tell_(?:jump|stone|pictures|prints)|about_ring)$/.test(action)
  // The rings where Eagle came down in a visitor's hands: see walk/moon/landfall.js.
  const ring=id=>{
    if(unasked||!/^(?:tell_landing|tell_rings|about_ring)$/.test(action))return ''
    try{const at=place.where(id);return at&&Number.isFinite(at.metres)&&Number.isFinite(at.turn)?off(at):''}catch{return ''}
  }
  const say=(text,rest)=>({text,...rest}),facts={way:place.way,clock:look.clock,photo:look.match,touch,last,metres:metres(look.metres),landed:ring('landed'),sent:ring('guest-landed'),...(own&&!unasked?{own}:{})}
  const [,kind='',id='']=/^([a-z]+)_(.+)$/.exec(action)??[]
  if(aboard(look)&&!flying.test(action))return say(seated(facts))
  if(action.startsWith('search_'))return place.find?say('I’ll ask the photographs.',{act:()=>place.find(id.replaceAll('_',' '))}):
    say('Ask them yourself: press / and type one word.')
  // The number of a photograph. Where it was taken the place says itself, and shows the pin.
  if(kind==='who')return say(told('photographer',{...facts,photo:id}))
  if(isNumber(action)){
    if(![...frames.keys()].some(f=>f.endsWith('-'+id)))return say('I know of no place out there for photograph '+id+'. Each pin marks one that has a place.')
    return place.find?say('Its camera has a place out there. I’ll show you the pin.',{act:()=>place.find(id)}):say('A pin marks its place out there.')
  }
  if(kind==='hour')return turnTo(id,look,place)
  if(kind==='tell'){
    const were=id==='alone'?people.map(p=>[things[p].name,stand(p,place)]).filter(([,at])=>at):[]
    const text=told(id,facts)
    // Only what the text asks can be answered with a yes.
    return say(text+(were.length?' At this second '+were.map(([name,at],i)=>name+(i?' ':' was ')+off(at)).join(', and ')+'.':''),topics[id].offer&&/ Shall I [^?]+\?/.test(text)?{offer:topics[id].offer}:{})
  }
  // “When was this taken?” means the photograph that lies before the eyes.
  if(action==='when_door'&&look.match&&look.match!=='as11-40-5903'&&taken(look.match))
    return say(look.match.toUpperCase()+' was taken'+taken(look.match)+'. The big photograph in Shadow is from about 110:43.')
  if(kind==='when'&&hours[id])return look.hour===id&&Math.abs(look.clock-hours[id].t)<600?say(hours[id].when):say(hours[id].when+shall,{offer:'hour_'+id})
  if(kind==='when')return say(since(id))
  if(things[id]&&kind!=='side'){
    const {name,lies}=things[id],here=present(id,look.clock)
    if(people.includes(id)&&kind!=='about'){
      const was=whereWas(id,look,place)
      return kind==='lead'?{...was,text:'You walk alone out there. I can only talk. '+was.text}:was
    }
    if(kind==='about')return say((bare?upper(name)+'. ':'')+about(id,look.clock)+(here||people.includes(id)?'':' You won’t see it at this hour.')+
      (id==='ring'&&facts.landed&&look.near!=='sampler-ring'?' The large ring on the ground shows where you came down.':''))
    const h=hourOf(id)
    // “Show me” turns the clock, if the thing is not there yet. A question only offers it.
    if(!here&&kind==='find'&&h)return turnTo(h,look,place,nameOf(h)+'. '+upper(name)+' is there now'+(lies?', '+lies:'')+'.')
    const at=here?say(whereabouts(id,place)):missing(id)
    if(kind==='lead')return {...at,text:'You walk alone out there. I can only talk. '+at.text}
    return id==='way'?say(at.text+' '+about(id)):at
  }
  if(kind==='side'){
    const [a,b]=round(look,place,facing[id])
    return say(a?upper(a.name)+', '+metres(a.at.metres)+' away.'+(b?' And farther off '+b.name+'.':''):'Nothing that I know of. Only ground.')
  }
  switch(action){
    case 'later':case 'earlier':{
      const step=action==='later'?1:-1,h=beside(look,step)
      if(!h)return say(step>0?'That’s the last hour on the clock.':'That’s the first hour on the clock.')
      return say(upper(nameOf(h))+'. '+hours[h].say,{act:()=>place.turn(h)})
    }
    // Back to the beginning of this hour, and its tape begins again.
    case 'again':
      if(look.hour)return say('Once more. '+upper(nameOf(look.hour))+'. '+hours[look.hour].say,{act:()=>place.turn(look.hour)})
      break
    case 'near':{
      if(look.match)return say('You see what the camera saw for '+look.match.toUpperCase()+taken(look.match)+', laid over the place itself.')
      if(look.near){
        const [thing,name]=spots[look.near]
        return say((/^the (?:ground|place|leg)/.test(name)?upper(name)+'. ':'That’s '+name+'. ')+about(thing,look.clock))
      }
      const [a]=round(look,place)
      return say('I have no note about what is in front of you. '+(a?'The nearest thing I know is '+a.name+', '+metres(a.at.metres)+' away, '+side(a.at.turn)+'.':'Look straight at something and ask again.'))
    }
    case 'around':{
      const near=round(look,place).slice(0,3).map(o=>upper(o.name)+', '+metres(o.at.metres)+' '+side(o.at.turn)+'.')
      return say(near.join(' ')||'Ground and sky, as far as I know.')
    }
    case 'now':return say(look.hour==='twilight'||look.hour&&look.clock-hours[look.hour].t<600?hours[look.hour].say:'It’s '+minute(look.clock)+', and nothing on my list happens in this minute.')
    case 'next':{
      const h=beside(look,1)
      return h?say('Next on the clock is '+nameOf(h)+'. Shall I turn to it?',{offer:'later'}):say('That’s the last hour on the clock.')
    }
    case 'time':return say('The mission clock says '+minute(look.clock)+'. In Houston it’s '+houston(look.clock)+'.')
    case 'hours':return say('There are fourteen. '+['coming','step','flag','washington','inside','before','now','twilight'].map(h=>hours[h].name).map((n,i)=>i?n:upper(n)).join(', ')+', and six more between them. Say one.')
    case 'todo':{
      // The card says one thing at a time, and so does the friend.
      const m=place.mission,step=m?.steps?.find(s=>s.state==='now')
      if(m?.n&&step)return say('Your mission is “'+m.title+'”. '+(step.key?step.key+': '+step.say[0].toLowerCase()+step.say.slice(1):step.say)+(m.way?' '+m.way:'')+(touch?'':' M shows them all.'))
      const open=/(?:Still open|To do outside): (.*)\.$/.exec(String(place.list?.()??''))?.[1].replace(/ \([^)]*\)/g,'').split(', ')??[]
      // Today no stone moves, the seismometer is silent, and so is the radio of that day.
      const can=lately(look.clock)?open.filter(o=>!/stone|seismometer|radio/.test(o)):open
      const three=Array.from({length:Math.min(3,can.length)},(_,i)=>can[(seen*3+i)%can.length]).map(o=>touch?o:keyed[o]??o)
      return say(three.length?'You could '+(three.length>1?three.slice(0,-1).join(', ')+' or ':'')+three.at(-1)+'. Or just stand there for a while.'+(touch?'':' M shows them all.'):open.length?'What is left belongs to 1969. Stay as long as you like.':'You have done everything. Stay as long as you like.')
    }
    case 'done':{
      const list=/Done outside: (.*?)\.(?: Still open|$)/.exec(String(place.list?.()??''))?.[1]
      return say(list?('Done so far: '+list+'.').slice(0,400):'Nothing is done yet, and nobody is counting.')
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
const spent=new Set(('there lead hello bye fine thanks with more joke feel wonder see message close museum well rest sad love cheer birthday rude record '+
  'mute keys legs limit earth edge alone where pins pictures stone north words globe nearside safe break take share play write sing revisit favourite walked fly '+
  'who delay line sun seen cabin self shade others reader deep ouch globe lost landing rings visits theirs letter recall').split(' ').map(id=>'tell_'+id))
// These six are asked for in the words of a mission, and by nobody who means something else.
const lines=new Set('closely shake tune wished east leaving'.split(' ').map(id=>'tell_'+id))
for(const id of lines)spent.add(id)
const keeps=action=>/^(?:tell|about|when|who)_|^time$/.test(action??'')&&!spent.has(action)
// Nor does a sentence that offers a turn of the clock, or names a key out there.
const indoors=text=>text.replace(/ (?:Shall I [^?]+\?|You won’t see it at this hour\.|The key P [^.]+\.|Walk up to a pin [^.]+\.)$/,'')
// Asked at home and not on the way there, these would be about the wrong place.
const stale=new Set(['time','about_way','when_way','about_neil','about_buzz','tell_day','tell_houston','tell_beep','tell_clock','tell_source','tell_who'])

const his=poses.filter(p=>p.by==='A')
// Somebody at home asks about the Moon of today, and has no clock to turn.
const athome={
  tell_far:()=>'About 384,000 kilometres on average. Light takes 1.3 seconds for that, and so does every word of ours when you’re out there.',
  tell_day:()=>daylight(hours.now.t),
  tell_hoax:()=>'They were there. The mirror that they left still sends laser light back to the Earth. The ground behind the big photograph in Shadow is only the museum’s copy.',
  tell_weight:()=>'You’d weigh a sixth of what you weigh here, so lifting is easy. But all of your mass comes along. Getting going takes as much push as at home, and so does stopping, and your boots grip less there.',
  tell_prints:()=>'The crew’s are still there, because there’s no wind to take them. Walk out through the big photograph in Shadow, and you leave your own.',
  tell_tracks:()=>'In the photographs they’re Neil Armstrong’s and Buzz Aldrin’s. Nobody else has ever walked there.',
  tell_trail:()=>'From the ladder to every place where the two of them worked. Walk out through the big photograph in Shadow, and you can follow them.',
  tell_air:()=>'There’s no air up there, and so no wind and no weather. Each suit brings its own air.',
  tell_columbia:()=>told('columbia',{clock:hours.now.t}),
  tell_delay:(own,text)=>/\b(?:light|radio|signals?|messages?|moon)\b/i.test(text)?'Light and radio need 1.3 seconds from the Earth to the Moon, and as long back. So whoever asked something waited 2.6 seconds for the first word.':null,
  tell_photographer:(own,text,match,frame)=>match?null:frame&&/\b(?:this|that|it)\b/i.test(text)?'The catalogue doesn’t say who held the camera for '+frame.toUpperCase()+'.':
    'On the walk it was mostly Neil Armstrong. The record gives him '+his.length+' of the '+poses.length+' photographs whose places are known, and Buzz Aldrin '+(poses.length-his.length)+'. For the others in here, the catalogue names nobody.',
  tell_tally:(own,text)=>/\b(?:here|museum|hang\w*|room|rooms)\b/i.test(text)?'1,361 photographs hang in here. More than a hundred and twenty of them are from the walk, nearly all from one magazine, number 40.':null,
  tell_original:()=>'The photographs, the films and the voices in here come from NASA’s archive. The music, the rooms and my words were made for this museum.',
  tell_number:(own,text,match,frame)=>frame?told('number',{photo:frame}):null,
  tell_farther:()=>'Several times as far as at home. The pull is one sixth of ours, and no air slows it down.',
  // A cabin has no sky.
  tell_green:(own,text,match,frame)=>frame&&!/^as11-40-/i.test(frame)&&!/\bsky\b/i.test(text)?'The green is in the scan. On the film it is black.':null,
  // The lens of the walk is not the lens of the ride.
  tell_lens:(own,text,match,frame)=>frame&&!match&&/\b(?:this|that|it)\b/i.test(text)?'Its label says so, under the title. There stand the magazine, the film and the lens.':null,
  // “Where am I?” is asked in a room, and has its answer there.
  tell_where:(own,text)=>/\b(?:land\w*|come down|touch\w* down|coordinates|latitude|longitude)\b/i.test(text)?'On the Sea of Tranquility, 0.67 degrees north and 23.47 degrees east, on 20 July 1969. The map page shows the place from above.':null,
  tell_source:()=>'What I say was written down before, with a source for each line. What I have no line for, I don’t know. The label of a photograph or a tape says which one it is, and the Credits page tells what is what.',
  tell_eclipse:()=>'On the Moon the Earth covers the Sun now and then. Then only the light that the Earth’s air bends round its edge reaches the ground there. From here that’s an eclipse of the Moon.',
  // What the visitor did out there is still true at home. Where it was needs the place.
  tell_landing:own=>own.flown?'Out there a ring on the ground marks the place. Walk out through the big photograph in Shadow, and ask me again.':'I know of no landing of yours yet. At the far end of The Descent, walk on against the console. Then you stand at Eagle’s window, and can fly it.',
  tell_walked:own=>own.steps?'You’ve taken '+own.steps+(own.steps===1?' step':' steps')+' out there so far.':null,
  tell_visits:own=>(own.trips?'You’ve been out there '+(own.trips>2?own.trips+' times':own.trips>1?'twice':'once')+' since you opened this page.':'Not since you opened this page.')+' Your browser keeps your footprints, your list and your pictures from one visit to the next'+(globalThis.GestureEvent?', unless a week goes by without one.':'.'),
  tell_leapt:own=>own.leap?null:'I know of no jump of yours yet. Out there you can jump about two metres high.',
  // The sheet from a link stands on an easel: see letter.js.
  tell_letter:own=>own.photo?'It stands on an easel in Shadow. Walk on into it, and you stand where it was taken.':own.tour?'A walk came with your link. It goes on from the easel in Shadow. Walk on into the picture there.':own.trail?athome.tell_theirs(own):'No photograph that I know of came with you.',
  tell_theirs:own=>own.trail?'A trail came with your link. Walk out through the big photograph in Shadow, and turn the clock to the landing. The crew hasn’t walked there yet at that hour, so it’s easy to find.':'No trail that I know of came with you.',
  tell_threw:own=>own.stone?null:'I know of no throw of yours yet. Out there you can pick up a stone and throw it.',
  tell_taken:own=>own.pictures?null:'None that I know of. You have a camera out on the Moon.',
  tell_earthlight:()=>'On the Moon a full Earth gives about as much light as 58 full Moons give us. That’s still only a ten-thousandth of sunlight.',
  tell_did:()=>told('did').replace(/ The clock [^.]+\.$/,'')
}

// The thing or the hour that an action names. “It” means that in what is asked next.
const names=(action,at)=>/^(?:where|find|lead|about|when|hour)_(.+)$/.exec(action)?.[1]??(action==='near'&&at.near?spots[at.near][0]:null)
const RECENT=60  // seconds

// What is said to the friend itself keeps its answer in the middle of a story.
const personal=/^tell_(?:harm|trust|ouch|deep|flash|motion|well|calm|kids|free|game|headset|pad|slow|blank|code|others|reader|bigger|pointer|full|rest|sad|love|cheer|birthday|record|imitate|rude|bye|thanks|fine)$/
// 'say' writes into the panel, 'caption' where the friend speaks, and 'link' is
// the live call, if there is one: {ready, receipt(seq,state,text), observe()}.
export function abroad({floor,ctx,say,caption,link=()=>null,home=null,own=()=>null,company=()=>false,plain=()=>false,touch=()=>false,reduced=()=>false,record=()=>{},now=()=>performance.now()/1000}){
  let place=null,line=null,mail=[],offer=null,it=null,named=0,last='',telling=false,misses=0,revision=0,free=0,ideas=0,stamp='',noted=0,trips=0,seen=checkLook({})
  // The method that brings somebody home comes with the place, or from outside.js.
  const here=()=>place.home||!home?place:Object.create(place,{home:{value:home}})
  function look(){try{seen=checkLook(place.look())??checkLook({})}catch{seen=checkLook({})}return seen}
  const trip=()=>2*place.way,far=()=>place.way.toFixed(1)
  const mine=()=>{try{return deeds(own())}catch{return deeds(null)}}
  // These two rings are on no list, because hardly anybody has them before their eyes.
  const landed=()=>{try{return /^(?:guest-)?landed$/.test(place.look().near)}catch{return false}}
  function note(id){if(id){it=id;named=now()}}
  function answer(action,at,{asked,bare,aloud}={}){
    const said=reply(action,{place:here(),look:at,touch:touch(),last,misses,seen:ideas,asked,bare,aloud,own:mine()})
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
      place=next;++revision;mail=[];offer=it=null;telling=false;stamp='';free=0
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
      const rest=useful&&indoors(useful.open().text)
      place=line=null;mail=[];offer=null;++revision
      floor.abroad(null)
      if(air)caption(air)
      say(late.length?'You came home before my answer did.'+(rest?' '+rest:''):greeting.home(company()))
    },
    // The guide is closed. Whatever was on its way is not wanted any more.
    hang(){place=line=null;mail=[];offer=null},
    // A question at home that no room has an answer to. The friend still knows
    // what it could have said by radio. 'lost' if the museum has nothing to say at
    // all. Then a question gets an honest answer. 'frame' is the photograph before them.
    known(text,lost=false,frame=null){
      // Whoever says “here” at home means the Earth.
      let action=outsideIntent(String(text).replace(/\bfrom (?:here|home)\b/i,'from Earth'))
      // “Is that the flag?” means the picture before their eyes.
      if(/^where_/.test(action??'')&&/^\W*is (?:this|that|it) (?:an? |the |eagle\b)/i.test(text))action='near'
      // From here nothing is so many metres away. What became of it is the answer.
      if(/^where_/.test(action??''))action=action==='where_flag'?'tell_fell':'about_'+action.slice(6)
      // “Is it night on the Moon?” means tonight. Why the sky is black is another question.
      if(['tell_black','tell_sun'].includes(action)&&/\b(?:day|night|dark|light|sun(?:rise|set))\b/i.test(text)&&!/\bwhy\b|\bhow come\b/i.test(text))action='tell_day'
      if(action==='time'&&/\bmoon\b/i.test(text))action='when_now'
      // Two of them the record names.
      if(action==='tell_face'&&/(?:5886|5916)$/.test(frame??''))action='tell_portrayed'
      const did=mine(),match=frames.has(frame)?frame:null,here=Object.hasOwn(athome,action)?athome[action](did,text,match,frame):null
      if(here)return here
      // One step before the door somebody asks how one of the missions out there is done.
      if(listed.has(action)&&spent.has(action)&&(how.test(text)||lines.has(action)))return 'On the Moon: '+way(Object.keys(ways).find(id=>'tell_'+ways[id]===action),{touch:touch(),...(did?{own:did}:{})})
      if(!keeps(action)||stale.has(action))return lost&&question.test(text.trim())&&!/^\W*(?:what|who)(?:['’]?s| is| are) (?:this|that|it|these|those)\W*$/i.test(text)?'I don’t know that one. I know the landing of 1969, the place where it was, and what hangs in here.':null
      return indoors(reply(action,{place:{way:1.3,where:()=>null},look:{...seen,match,hour:seen.hour??'door',clock:seen.hour?seen.clock:hours.door.t},bare:unnamed(action,text),own:did}).text)
    },
    // Typed. The visitor's words stand there at once, the answer cannot.
    ask(text){
      const at=look(),asked=/\p{L}/u.test(text)&&question.test(text.trim())
      let action=outsideIntent(text,offer,now()-named<RECENT?it:null)??'clarify'
      // “Let me out” is not the way to the museum for somebody who sits in Eagle.
      if(action==='home'&&aboard(at)&&/\bout(?:side)?\b/i.test(text))action='later'
      // They are on the way already. “Can I land it?” asks for the stick.
      if(aboard(at)&&(action==='hour_coming'||/^(?:(?:please|can i|could i|may i|let me|i want to|i would like to|id like to) )+(?:fly|steer|land)\b/.test(clean(text))))action='tell_fly'
      if(action==='near'&&landed())action='tell_rings'
      // Whoever follows a walk wants to know where its next sign stands, and not what else there is to do.
      if(action==='todo'&&mine().tour&&/^\W*(?:(?:and|so) )?(?:where|which)\b/i.test(text))action='tell_letter'
      // “Who is this?” in front of a photograph means the figure in it, and not the friend.
      if(action==='tell_who'&&at.match&&/^\W*who\b.*\b(?:this|that)\W*$/i.test(text))action='tell_face'
      if(action==='tell_face'&&/(?:5886|5916)$/.test(at.match??''))action='tell_portrayed'
      // The small one before their eyes is another.
      if(action==='tell_rings'&&at.near==='sampler-ring')action='about_ring'
      // Whoever has been asked to tell of that day is not told that nobody understood.
      if(telling&&!asked&&(/^(?:clarify|tell_memory)$/.test(action)&&/\p{L}/u.test(text)||recounts(text)&&/^(?:about|when|where|tell)_/.test(action)&&!personal.test(action)))action='tell_told'
      telling=/^tell_(?:memory|told)$/.test(action)||telling&&action==='tell_fine'
      const aloft=aboard(at)&&!moves(action)&&action!=='end_visit'?inCabin(text,touch()):null
      const bare=unnamed(action,text)&&!action.endsWith('_'+it)
      caption(text.length>96?text.slice(0,95)+'…':text,'you')
      if(action==='end_visit')return action
      if(aloft)misses=0;else note(names(action,at))
      post(()=>aloft?{text:aloft}:answer(action,{...look(),near:at.near,match:at.match},{asked,bare}),{action,typed:true})
      say('On its way, '+far()+' s.')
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
      const said=answer(action==='near'&&landed()?'tell_rings':action,look(),{aloud:true})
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
      const {hour,near,match,holding,done,mission}=look(),next=[hour,near,match,holding,done,mission,!!place.tape,offer].join('/')
      if(next!==stamp&&t-noted>RATE){stamp=next;noted=t;link()?.observe()}
    },
    get waiting(){return mail.length},
    // An example in the empty line. It follows what the visitor looks at.
    get prompt(){return offer?'Yes · Not now':aboard(seen)?'How did they land?':seen.near?'What am I looking at?':seen.hour==='landed'?'Show me the first step':'What can I do here?'},
    snapshot:()=>({away:!!place,waiting:mail.length,offer,behind:line?.behind??null})
  }
}
