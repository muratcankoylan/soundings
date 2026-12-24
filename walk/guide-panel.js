import {createPath} from './guide-path.js'
import {createVision} from './guide-vision.js'
import * as T from 'three'
import {pilotAvailable,liveVisit} from './guide-live.js'
import {roomFor,rooms,typed,outside as base,points,deeper} from './guide-intent.js'
import {pressed} from './asking.js'
import {keepsakes,question} from './friend-voice.js'
import {converse} from './friend-talk.js'
import {sideways} from './keys.js'

const el=id=>document.getElementById(id)
const write=(node,value)=>{if(node.textContent!==value)node.textContent=value}

// A side of the room can be off-screen. Keep the label at that edge
// until the landmark enters the frame. Reproject while the visitor turns.
function pointer(camera,bar){
  const pin=el('guide-pin'),p=new T.Vector3()
  return target=>{
    if(!target){pin.hidden=true;return}
    p.set(target.x,target.y,target.z).applyMatrix4(camera.matrixWorldInverse)
    const back=p.z>=0,side=p.x<0?'left':'right'
    const behind=back&&Math.abs(p.x)<p.z*.8
    if(!back)p.applyMatrix4(camera.projectionMatrix)
    const edge=behind?'behind':back||Math.abs(p.x)>1?side:''
    if(edge){if(pin.dataset.edge!==edge)pin.dataset.edge=edge}
    else if(pin.hasAttribute('data-edge'))pin.removeAttribute('data-edge')
    write(pin.lastElementChild,target.name)
    pin.hidden=false
    const w=pin.offsetWidth/2+16,h=pin.offsetHeight/2+12
    const x=innerWidth*(edge?edge==='behind'?.5:edge==='left'?0:1:(p.x+1)*.5)
    const bottom=bar.getBoundingClientRect().top-h
    const y=edge?innerHeight*.43:innerHeight*(1-p.y)*.5-42
    pin.style.left=Math.round(Math.max(w,Math.min(innerWidth-w,x)))+'px'
    pin.style.top=Math.round(Math.max(h,Math.min(bottom,y)))+'px'
  }
}

export function panel({tour,floor,route,annex,running,enter,reduced,scene,camera,room,wish,read,vault,friend,voiceTransport,
    door=null,ctx=null,record=()=>{},plain=()=>false,land=()=>{},radioFiles=()=>import('./guide-abroad.js')}){
  const open=el('guide-open'),bar=el('companion'),query=el('guide-query'),mic=el('guide-mic')
  const clock=el('voice-time')
  const consent=el('consent'),access=el('access-code'),theirs=el('voice-line'),mine=el('friend-voice'),switcher=el('guide-mode')
  const say=text=>write(el('guide-answer'),text&&sideways(text))
  const focus=()=>el('room').focus({preventScroll:true})
  // Whoever types goes on typing: Enter on the empty line, Escape or a click into the
  // picture gives the keys back to the feet. On glass the keyboard would cover the room.
  const stay=()=>window.matchMedia?.('(pointer: coarse)').matches?focus():query.focus({preventScroll:true})
  // Then the letters that walk are written into the line, so the line says how to walk on.
  const next=()=>document.activeElement===query&&!el('guide-asked').hidden?'Ask again, or press Enter to walk':null
  // An answer that is said at the lamp stands here as soon as its words have gone there.
  let owed=null
  // The question stands above its answer, until the visitor does something else.
  const asks=text=>{const line=el('guide-asked');line.hidden=!text;write(line,text.length>96?text.slice(0,95)+'…':text)}
  const draw=createPath(scene,camera,reduced)
  const vision=createVision({camera,room,read,vault,bar})
  const showPoint=pointer(camera,bar)
  // The panel grows with its words. Outside, the key's act stands above it.
  if(globalThis.ResizeObserver)new ResizeObserver(()=>document.body.style.setProperty('--call',bar.offsetHeight+'px')).observe(bar)
  const radio=el('guide-radio'),radioButton=el('radio-menu'),roomSound=el('room-sound')
  const tapes=[...radio.querySelectorAll('[data-tape]')]
  function menu(show){
    radio.hidden=!show
    radioButton.setAttribute('aria-expanded',String(show))
    if(show){consent.hidden=true;access.value=''}
  }
  function execute(action,seq,preview=false){
    if(!place)live?.diagnostic({origin:seq?'live':'panel',action})
    if(preview)return tour.execute(action,seq,true)
    if(action==='end_visit'){
      // close() ends the control stream, so acknowledge while it is still live.
      if(seq)live?.receipt(seq,'answer',place?'Hanging up. You can stay outside.':'Closing the guide. You can stay in the museum.')
      return end()
    }
    if(place)return moon?moon.execute(action,seq):live?.receipt(seq,'failed',noRadio)
    // With reduced motion the way is no walk. Whoever asks for more than the arrow is set down.
    if(action==='walk_on'&&setDown())return void(seq&&live?.receipt(seq,'answer','They stand at the stop now.'))
    if(action==='walk_on'||action==='walk_off'){
      if(action==='walk_off'||!reduced())preferred=action==='walk_on'?'walk':'point'
      updateMode()
      const message=reduced()?'Reduced motion is on. Name a place. I’ll point the way, and “Take me there” sets you down at its end.':
        mode==='point'?'Auto-walk is off. You control the walk.':'Auto-walk is on. Move to take over.'
      say(message)
      if(seq)live?.receipt(seq,'answer',message)
      else live?.observe()
      return
    }
    if(action==='recordings')menu(true)
    else if(action.startsWith('go_'))menu(false)
    tour.execute(action,seq)
    if(action==='there')setDown()
  }
  // Only what the voice needs to know about this second. A question travels as
  // the id of its reviewed line.
  const waiting=()=>friend?.asking?question(friend.asking.id):null
  // A subject they typed stays here. The voice only learns that they searched.
  const compared=['team','related','image','title','next','overlap']
  const currentView=()=>{
    if(place)return moon?.view()??{room:base,frames:[],focus:null,kind:null,cue:null,revision:0,outside:glance()}
    const {asking,...view}=tour.view(),open=waiting()
    return {...view,kind:view.kind&&!compared.includes(view.kind)?'search':view.kind,reduced:!!reduced(),...(open?{asking:open}:{}),
      ...(floor.snapshot().owner==='archive'?{tape:true}:floor.sounding?{sounding:true}:{})}
  }
  let mode=null,preferred='walk',live=null,lastDebug='',standing=''
  const lamp=new T.Vector3()
  el('trace-notice').hidden=!document.querySelector('meta[name="soundings-test-trace"]')
  const service=pilotAvailable()
  open.hidden=false;mic.hidden=!service
  if(service?.shared){
    write(el('voice-invite'),'Your code lets you talk with your companion for up to five minutes. It is an AI.')
    access.placeholder='Invitation code'
    access.setAttribute('aria-label','Invitation code')
  }
  // The companion speaks where it writes, beside its lamp. What it heard you say
  // is faint and stays in this panel.
  const fades=new Map()
  function caption(text,who='friend'){
    const line=who==='you'?theirs:mine
    clearTimeout(fades.get(line));line.hidden=!text;write(line,text)
    // “Come back” works aloud too, when no question is open to answer.
    if(text&&line===theirs&&friend?.quiet&&converse(text)?.act==='wake')friend.wake()
    if(text)fades.set(line,setTimeout(()=>{
      caption('',who)
      if(line!==mine||!friend||place)return
      written()
    },line===mine&&el('friend-line').textContent?1600:5000))
    if(text&&line===mine)caption('','you')
  }
  // A question stays, in writing, with its two buttons. A line that was
  // written while the voice talked gets its time to be read.
  function written(){if(friend&&(!friend.asking||!friend.write(friend.asking.id)))friend.write()}
  const hear=(text,asked)=>waiting()===asked?friend.hear(text,true):null
  // To somebody outside, the words of the friend come with their sound. Until the
  // radio is there, neither comes.
  const spoken=(text,who)=>{if(who==='you'||!floor.carry?.(text)&&(moon||!place||!text))caption(text,who)}

  // ----- The visitor is on the Moon, and the friend at home has only a radio -----

  const noRadio='My radio didn’t load, so I can’t hear you out there. The photograph beside Eagle still brings you home.'
  // 'lost' after a failure, and 'rang' when they called from out there.
  let place=null,moon=null,files=null,lost=false,rang=false,asked=0
  const skyward=/\b(?:moon(?: ?(?:quakes?|walks?|walkers?|rocks?|landings?))?|(?:did|were|was|had|have|has|could|would) (?:they|he|the (?:crew|men|two|three))(?! (?:\w+ )?(?:say|said|mean|meant|talk\w*|speak\w*|answer\w*|repl\w*))|lunar|outside|out there|sky|stars?|astronauts?|armstrong|neil|aldrin|buzz|collins|columbia|eagle|lander|flag|gravity|craters?|seismometer|space ?suits?|aliens?|nasa|crosses|alarms?|120[12]|plaque|mirror|dust|back ?packs?|foil|experiments|apollo|launch\w*|rocket|splash\w*|president|nixon|white house|washington|eclips\w*|(?:half|rest) of (?:the )?earth|earth ?(?:light|shine)|astronomy|jump\w*|hoax|rover|mars|fuel|flight|fl(?:y|ew|ying)|tranquil+ity|russians?|soviets?|artemis|rabbits?|legends?|fairy ?tales?|they (?:left|landed|touched down)|how long did it take them|how (?:long|many days) (?:did|was|were)\b.*\b(?:trip|journey|mission|voyage)|(?:still|(?:are|is) (?:they|he)) (?:alive|dead)|faked?|staged|(?:last|first) words?|(?:which|what|left|right) foot|how deep\b.*\b(?:foot ?prints?|boots?)|whose (?:foot|boot) ?prints?|(?:foot|boot) ?prints? (?:go|lead)|engine\b.*\b(?:fail\w*|work\w*|br[eo]k\w*)|mountains?|flat|earth is|(?:anyone|anybody|any of them) (?:die|survive|get (?:hurt|killed))|(?:nobody|no one|never|nobody else)\b.*\b(?:go|gone|went|been|return\w*) (?:back|there|again)|great wall|(?:left|leave|leaving)\b.*\bbehind|(?:did|have|was|were|has|is|are) (?:i|we|my)\b.*\b(?:throw\w*|threw|land(?:ed|ing)?|crash\w*|stone|rock|jump\w*)|how many (?:photos?|photographs?|pictures?|steps) (?:did|have) (?:i|we)|my (?:\w+ )?(?:landing|throw|jump|stone)|sent me|got (?:a|the|this) link|(?:pictures?|photos?|photographs?|films?|images?|television|tv|video)\b.*\b(?:to|reach(?:ed)?) (?:the )?earth|(?:pictures?|photos?|photographs?|films?|images?)\b.*\b(?:get|got|come|came|sent|brought) (?:back )?home|on (?:tv|television)|whose (?:trail|link)|the trail|friend(?:['’]?s)? (?:foot ?(?:prints?|steps?)|trail|tracks?|photos?|photographs?|pictures?))\b/i
  const glance=()=>{try{return place.look()}catch{return {}}}
  // Its files come with the first step outside, or a little before, or with a
  // question about the Moon. Nobody else pays for them. If they fail, no frame
  // asks again, only somebody who goes out, calls or types ('again').
  function fetchMoon(again=false){
    if(lost&&!again)return
    lost=false
    files??=radioFiles().then(({abroad})=>{
      moon=abroad({floor,ctx,say,caption:(text,who)=>who==='you'?asks(text):caption(text,who),record,plain,reduced,link:()=>live,home:door?.home&&(()=>door.home()),own:()=>door,company:()=>!!friend?.with,
        touch:()=>!!window.matchMedia?.('(pointer: coarse)').matches})
      if(place&&floor.active)moon.open(place,rang)
    }).catch(()=>{
      moon=files=null;lost=true
      if(!place||!floor.active)return
      // A voice without its way, over the tapes out there, is no radio.
      live?.close()
      say(noRadio)
    })
  }
  // May be told in every frame. The same place again changes nothing.
  function abroad(next=null){
    if(next===place)return
    const was=place
    place=next;rang=false
    if(place&&!moon)fetchMoon(true)
    menu(false);switcher.hidden=radioButton.hidden=!!place
    if(!floor.active)return
    if(place){
      // The walk, the prints and the exhibits stay behind. A call does not end,
      // and neither does a sentence. Without a voice the panel folds: nothing stands
      // before the first look round, and G calls from out there as well.
      if(!was){tour.stop(true,false);if(!live){end();return}}
      draw(null);showPoint(null);vision.draw(null);caption('','you');asks('')
      if(moon)moon.open(place)
      else say('One moment. I’m switching on my radio.')
    }else if(moon)moon.back()
    // The companion beside the lamp greets as well: see scene-door.js.
    else say(friend?.with?'':'You’re home again.')
    live?.observe()
  }
  // With reduced motion nobody is led through the rooms. As on the Moon, a button sets them
  // down at the stop. It stands there as long as the guide points to one.
  let calm=null,landing=0
  function updateMode(){
    calm=!!reduced()
    mode=calm?'point':preferred
    switcher.title=calm?'Stand at the stop at once, without a moving view':mode==='walk'?'Switch to directions only':'Let the guide walk for you'
    if(calm)switcher.removeAttribute('aria-pressed')
    else switcher.setAttribute('aria-pressed',String(mode==='walk'))
    write(switcher,calm?'Take me there':mode==='point'?'Auto-walk off':'Auto-walk on')
    tour.mode(mode)
  }
  function setDown(){
    if(!calm||landing||place||!route.snapshot().waypoint)return false
    const shutter=el('shutter').classList
    shutter.add('closed')
    // The rooms, their pictures and the companion settle behind it.
    landing=setTimeout(()=>{land();landing=setTimeout(()=>{landing=0;shutter.remove('closed')},260)},140)
    return true
  }
  function begin(){
    if(place)return call()
    if(annex.replay||annex.snapshot().recording){annex.hint('Finish your recorded route before starting the guide.',5);return}
    if(document.pointerLockElement)document.exitPointerLock()
    wish.pause()
    if(!running())enter()
    friend?.wake()
    updateMode()
    tour.enter(mode)
    open.hidden=true;open.setAttribute('aria-expanded','true');bar.hidden=false
    document.body.classList.add('escorted')
    say(calm?'Name a place. I’ll point the way, and “Take me there” sets you down at its end.':
      mode==='point'?'I’ll point the way. You control the walk.':
      'We can look around from here or walk together. Move to take over.')
    query.focus({preventScroll:true})
  }
  // G outside. The friend is reached as far away as they are.
  function call(){
    if(document.pointerLockElement)document.exitPointerLock()
    // The box that was opened last gets the letters.
    wish.pause()
    if(!running())enter()
    friend?.wake()
    updateMode()
    tour.enter(mode)
    open.hidden=true;open.setAttribute('aria-expanded','true');bar.hidden=false
    document.body.classList.add('escorted')
    rang=true
    if(moon)moon.open(place,true)
    else{say('One moment. I’m switching on my radio.');fetchMoon(true)}
    query.focus({preventScroll:true})
  }
  function end(){
    if(!floor.active)return
    menu(false)
    // Hanging up. Nothing that is still on its way will be heard.
    moon?.hang()
    // The panel carried the words of an open question. The companion takes them over.
    const job=place?null:friend?.asking
    if(job&&!job.text&&!friend.say(job.id,{hold:24}))friend.dismiss()
    live?.close();live=null
    tour.leave();draw(null);showPoint(null);vision.draw(null)
    open.setAttribute('aria-expanded','false');open.hidden=false;bar.hidden=consent.hidden=true
    document.body.classList.remove('escorted')
    query.value=access.value='';asks('');caption('');caption('','you');focus()
  }
  function interrupt(){
    asks('')
    if(live&&!live.ready)live.close()
    // An order to be quiet has the same long way as every other word.
    if(place){live?.cancel();floor.hush();moon?.stop();focus();return}
    live?.cancel();caption('');friend?.dismiss()
    if(wish.out)wish.dismiss()
    tour.execute('stop');focus()
  }
  open.onclick=el('start-guide').onclick=begin
  switcher.onclick=()=>{if(calm)setDown();else execute(mode==='point'?'walk_on':'walk_off');focus()}
  radioButton.onclick=()=>{menu(radio.hidden);focus()}
  roomSound.onclick=()=>{execute(floor.snapshot().background?'radio_off':'radio_on');live?.observe();focus()}
  for(const button of tapes)button.onclick=()=>{
    asks('');execute('hear_'+button.dataset.tape);focus()
  }
  el('guide-end').onclick=end
  el('interrupt').onclick=interrupt
  el('guide-ask').onsubmit=e=>{
    e.preventDefault()
    // G leads into the line. Pressed once more in there, it is a letter too many.
    const text=query.value.trim().replace(/^g(?=[A-Z]|wh|how\b|is\b|are\b|did\b|do(?:es)?\b|can\b|tell\b|show\b)/,'')
    if(!text)return
    live?.cancel();floor.hush()
    if(place){
      query.value='';stay()
      if(!moon){
        asks(text)
        say(files?'My radio is still warming up. Ask me again in a moment.':noRadio)
        rang=true
        return fetchMoon(true)
      }
      const action=moon.ask(text)
      if(action==='end_visit')end()
      else{
        live?.did(action)
        // Nobody walks ahead out there. Whoever is told the way goes it alone.
        if(/^lead_/.test(action))focus()
      }
      return
    }
    caption('')
    query.value='';stay();asks(text)
    // An answer that still waits for the radio's files is not wanted any more.
    const job=++asked
    // Two people talking come first, then the commands of the museum.
    const said=friend?.hear(text)
    // A line the companion already shows is not printed twice.
    // When the room begins something without a word, such as bringing prints for a single word, the
    // visitor needs the keys to go and see. So does whoever is led, shown the way or shown prints.
    if(said!=null){owed=said&&friend.saying===said?said:null;say(owed?'':said);if(said==='')focus();live?.observe();return}
    const seen=tour.view(),action=typed(text,seen)
    const go=()=>{live?.did(action);execute(action);if(/^show_/.test(action)||['moving','pointing'].includes(route.snapshot?.()?.state))focus()}
    // The museum knows its exhibits. What is asked about the Moon itself has an
    // answer in the radio's list, and its files come when somebody asks for that.
    // “What was the 1202 alarm?” asks for its reason, not for the story of that minute.
    const frame=/as11-\d\d-\d{4}/.exec([seen.sight?.frame,seen.focus,seen.scene?.name,seen.point?.name].join(' ').toLowerCase())?.[0]??null
    const question=/^\W*(?:who|whose|whos|what|whats|which|when|where|why|how|is|are|was|were|do|does|did|can|could|will|would|has|have|had|should)\b|\?\s*$/i.test(text)
    const reason=action==='alarm_story'&&/^\W*(?:what|why|how|explain)\b/i.test(text)&&!/\b(?:what happened|story)\b/i.test(text)
    // Who is in a picture stands in its title. Without a picture there is no title to read.
    const inside=/^\W*who\b(?:['’]?s| is| are| was)?(?: (?:(?:this|that|the) )?\w+)? (?:in|on) (?:this|that|the|these)\b/i.test(text)
    // “How do I take a picture?” is asked with a mission in mind, one step before the Moon.
    const far=inside?!frame:skyward.test(text)||deeper(text)||(action==='clarify'||action==='why'&&/\bhow (?:do|can|could|to)\b/i.test(text))&&question
    if(!far||!moon&&lost||!reason&&!['clarify','why','detail',...(/^why\b/i.test(text)?['refuse']:[]),...(/^\W*(?:who|what|why|how|did|was|when)\b.*\bcollins\b/i.test(text)?['seek_collins']:[])].includes(action))return go()
    const tell=()=>{
      if(job!==asked||place||!floor.active)return
      const known=moon?.known(text,!reason&&(action==='clarify'||/\b(?:now|today|owns?|belongs?)\b/i.test(text)||!points(text)),frame)
      if(!known){say('');return go()}
      say(known);live?.observe()
    }
    if(moon)tell()
    // The first of these questions waits for the files, and the line before it is not its answer.
    else{say('One moment.');fetchMoon();files.then(tell)}
  }
  mic.onclick=()=>{
    if(live?.ready){floor.mute(!floor.snapshot().muted);focus();return}
    if(live){live.close();return}
    menu(false)
    consent.hidden=!consent.hidden
    if(!consent.hidden)access.focus()
    else access.value=''
  }
  consent.onsubmit=e=>{
    e.preventDefault()
    if(live||!floor.active)return
    const code=access.value.trim()
    if(!code){access.focus();return}
    access.value='';consent.hidden=true;focus()
    say('Checking access…')
    lastDebug=''
    live=liveVisit({code,voice:el('guide-speaker').value,floor,view:currentView,action:execute,status:say,caption:spoken,hear,
      unsaid:id=>place||friend?.write(id),
      // Somebody who walks alone has no walk to share.
      shared:()=>friend?.with?keepsakes(friend.walk,room()):null,
      // Your two sets of footprints light up while the voice says goodbye.
      farewell(){
        if(place)return
        if(friend?.farewell)friend.farewell()
        else{friend?.reveal(26);friend?.wave(4)}
      },
      ended(reason){
        live=null;standing=''
        // The walk, the prints and the subject belong to the visitor.
        floor.disconnect()
        say(({device:'Microphone unavailable.',access:service.shared?'Check the invitation code. It may have expired or already been used.':'Check your private access code.',
          limit:'All voice visits have been used. You can still type here.',version:'Reload the museum to update the guide.',
          expired:'My voice has run out. I’m still here, and you can type.',provider:'Voice service unavailable.',visitor:'Voice ended.',busy:'Voice is busy. Please try again in a few minutes.'})[reason]||
          'Voice disconnected. You can still type here.')
      }},voiceTransport)
  }
  tour.link(()=>live?.observe(),(...args)=>live?.receipt(...args))
  window.addEventListener('pagehide',end)
  window.addEventListener('keydown',e=>{
    if(!running()||e.ctrlKey||e.metaKey||e.altKey)return
    if(bar.contains(e.target)){
      const field=e.target.closest('input,select')
      if(e.code==='Escape'||e.code==='KeyX'&&e.target!==access&&!field?.value){
        e.preventDefault();e.stopPropagation()
        return e.code==='Escape'?end():interrupt()
      }
      if(e.target===query&&e.code==='Enter'&&!query.value.trim()){e.preventDefault();e.stopPropagation();return focus()}
      // A field keeps what is typed. A button keeps the key that presses it, and the rest walks.
      if(field||e.code==='Space'||e.code==='Enter')return e.stopPropagation()
    }
    if(wish.typing||e.target.closest?.('input,textarea,dialog'))return
    // Outside, the slash asks the photographs for a word: see moon/scenes.js.
    if(e.code==='KeyG'||(floor.active&&!place&&(e.code==='Slash'||e.key==='/'))){
      e.preventDefault();e.stopImmediatePropagation()
      if(!e.repeat){if(floor.active)query.focus();else begin()}
    }else if(friend?.asking&&!e.repeat&&(pressed(e,'y')||pressed(e,'n'))){
      e.preventDefault();e.stopImmediatePropagation()
      friend.answer(pressed(e,'y'))
    }else if(place){
      if(floor.active&&e.code==='KeyX'){e.preventDefault();e.stopImmediatePropagation();interrupt()}
    }else if(floor.active&&e.code==='KeyE'&&!e.repeat&&setDown()){
      e.preventDefault();e.stopImmediatePropagation()
    }else if(floor.active&&['KeyX','KeyV','KeyR','KeyI'].includes(e.code)){
      if(e.code==='KeyX'){e.preventDefault();interrupt()}
      else if(e.code==='KeyI'){end();return}
      else say('End the guide to use the original room controls.')
      e.stopImmediatePropagation()
    }
  },true)
  // The button for the voice, and the seconds that are left of a call.
  function voiceButton(s){
    if(mic.hidden)return
    clock.hidden=!live?.ready
    if(!clock.hidden){
      const t=live.remaining
      write(clock,Math.floor(t/60)+':'+String(t%60).padStart(2,'0'))
    }
    const tape=s.owner==='archive'
    // An exhibit beside the visitor closes the microphone as well.
    const deaf=!tape&&live?.ready&&!s.muted&&!s.mic
    write(mic,!live?'Voice':!live.ready?'Cancel':tape?'On tape':s.muted?'Mic off':deaf?'Mic paused':'Mic on')
    mic.disabled=tape
    mic.setAttribute('aria-pressed',String(s.mic))
    if(tape&&!mine.hidden&&!place){caption('');written()}
  }
  function update(){
    const r=route.snapshot(),s=floor.snapshot()
    if(place){
      // Until there is a radio the voice would be heard here, and at once.
      if(moon)moon.update()
      else floor.hush()
      // An answer can bring somebody home. The next frame shows the room.
      if(!place)return
      const prompt=next()??moon?.prompt??'What am I looking at?'
      if(query.placeholder!==prompt)query.placeholder=prompt
      write(el('where'),base);write(el('distance'),place.way.toFixed(1)+' s')
      el('bearing').hidden=true
      return voiceButton(s)
    }
    if(door?.ready&&!moon)fetchMoon()
    if(s.active&&calm!==!!reduced())updateMode()
    if(owed&&friend?.saying!==owed){const text=owed;owed=null;if(!el('guide-asked').hidden&&!el('guide-answer').textContent)say(text)}
    const nowhere=!!calm&&!r.waypoint
    if(switcher.hidden!==nowhere)switcher.hidden=nowhere
    if(!radio.hidden){
      write(roomSound,s.background?'Room radio on':'Room radio off')
      roomSound.setAttribute('aria-pressed',String(!!s.background))
      for(const b of tapes)b.toggleAttribute('data-active',s.owner==='archive'&&b.dataset.tape===s.cue)
    }
    if(live?.ready){
      live.remember()
      // A nod, a key or the end of a tape changes what the voice may say next.
      const now=(waiting()??'')+'/'+s.owner+'/'+!!floor.sounding
      if(now!==standing){standing=now;live.observe()}
      if(friend?.at){
        lamp.set(friend.at.x,1.1,friend.at.z).applyMatrix4(camera.matrixWorldInverse)
        floor.place(.5*lamp.x/Math.max(1,Math.hypot(lamp.x,lamp.z)))
      }
    }
    if(live?.testing){
      const state={mode,route:r.state,room:room(),paused:tour.paused,
        remaining:r.waypoint?Math.ceil(r.distance):null,owner:s.owner,state:s.state,channel:s.channel,cut:s.cut,
        mic:s.mic,muted:s.muted,speaking:s.speaking,background:s.background,radioLevel:s.radioLevel,broadcast:s.broadcast}
      const stamp=JSON.stringify(state)
      if(stamp!==lastDebug){live.diagnostic(state);lastDebug=stamp}
    }
    const point=tour.marker()
    const view=tour.visual()
    vision.draw(view)
    showPoint(point)
    const prompt=next()??(tour.paused?'Continue the walk':point?'Tell me more · Take me there':r.waypoint?'How far to go?':
      view.links&&view.ranks?'Back to the starting print':
      view.links&&view.relation?'Why that one?':
      view.links?'Take me to the title match':
      view.scanning&&!view.selected?'Read the labels · Hide labels':
      view.selected?'Show me the connections':
      room()===rooms.photographs?'Try “loneliness” or “Who is missing?”':
      room()===rooms.descent?'Try “Can I hear what they heard?”':
      room()===rooms.alarm?'Tell me the story of the alarm':'Show me what you see')
    if(query.placeholder!==prompt)query.placeholder=prompt
    draw(r)
    write(el('where'),r.waypoint?roomFor(r.destination):room())
    el('bearing').hidden=!r.waypoint
    if(r.waypoint)el('bearing').style.transform='rotate('+r.bearing+'rad)'
    write(el('distance'),r.waypoint?Math.ceil(r.distance)+' m':'')
    voiceButton(s)
  }
  return {end,update,say,abroad,visible:vision.visible,live:()=>!!live?.ready,
    get away(){return !!place},radio:()=>moon?.snapshot()??null,
    // Reviewed companion lines travel by id. A false answer means write it.
    // The companion never talks over the room's own recording.
    speak:id=>!!live?.ready&&!place&&!friend?.playing&&live.moment(id),
    get owes(){return !!live?.owes}}
}
