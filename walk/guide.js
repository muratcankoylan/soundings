import {rooms,roomFor,series,subjects,intent,isIntent,isSearch,isPrintRequest,observations} from './guide-intent.js'
import {story} from './guide-story.js'
import {landmarks} from './guide-map.js'
import {createFocus} from './guide-focus.js'
import {createAtlas} from './guide-atlas.js'
import {createSight,compareCaption,connection} from './guide-sight.js'
import {createRoute} from './guide-route.js'
import {createCatalog,relatedPrints} from './guide-catalog.js'
import {createFloor} from './guide-floor.js'
import {panel} from './guide-panel.js'
import {hand,keycap} from './keys.js'

const wall={'S69-39600':'descent','S69-39601':'wall39601','S69-39817':'wall39817','AS11-36-5396':'wall5396'}
const description={
  shadow:'Look at the reel and the transcript below the screen. The camera and radio ran on separate clocks.',
  descent:'Ninety-eight tapes hang on these rails. Thirty-four sound like one sentence. For ten of those the machine wrote no words.',
  photographs:'The Photographs, 1,361 of them. The big Earth at the far end was taken on the way home.',
  alarm:'On printed page 312, the crew asks for a reading at 102:38:48. The next line is Houston’s. What would you have said?',
  tapes:'One of the tapes about Earth has a blank caption. You’d miss it if you searched for the word “Earth”.',
  overlap:'There’s a scrap of gold at the right edge of frame 5930. Step to the right and see what it belongs to.',
  step:'One sentence runs around this drum, on tape after tape. The page over the red dial prints it.'
}
const shown={
  team:'The flight crew is in the cabin. The other two prints show Houston during the landing.',
  houston:'Look at the group in 39600. The Apollo 12 astronauts were in Houston watching the crew ahead of them land.',
  crew:'The catalogue identifies Armstrong in 5291 and Aldrin in 5393. It leaves the crew member in 5396 unnamed.',
  controllers:'There’s a headset in nearly every seat. The photograph leaves out which channel each person was listening to.',
  image:'DINOv2 puts 5941 closest to 5930 by image. Keep an eye on that little sliver of gold on the right of 5930.',
  title:'Same starting print. Searching with its catalogue title in SigLIP 2 brings back 5502.',
  next:'5931 follows 5930 on the roll. The line joins one of 41 matching points in the two scans.',
  overlap:'The rings pick out one of 41 matches. Trace the ground across the join and the landing gear comes into view.'
}
const played={
  request:'The crew asks for a reading on 1202. On the printed timeline, eighteen seconds have already passed since the first alarm call.',
  reply:'The printed reply reads “We’re GO on that alarm.” It follows the request by five seconds on printed page 312.',
  earth:'The crew could see Earth through the front window. A second channel may have caught the same words.',
  echo:'This cut has no machine caption. The similar sound could be a relay of the same exchange.',
  step:'The page stamps two lines 109:24:48. This tape puts the first words at 109:24:24.6, give or take two and a half seconds. Those are two clocks, and neither is the second itself.',
  columbia:'The transcript gives that line to the command module pilot. He is still in orbit, and two of them have landed.'
}
// One photograph in Shadow is the way outside: see outside.js. The friend stays.
const wayOut={
  ready:'Stand still close in front of it and it opens. Walk through. I’ll stay here, and you can call me.',
  loading:'The Moon is still being built. Stand here, and the photograph opens by itself when it’s ready.',
  failed:'The way out didn’t load, so the photograph stays shut. Reload the museum to try again.',
  dry:'It stays shut while “Listen to the original channel without room effects” is on. You’ll find that on the pause page.'
}
const nameFor=stop=>stop==='outside'?'the photograph that opens':roomFor(stop)
const lost='I didn’t follow that. Say it another way, or face something and ask “What is this?”'
const help='Try “Show me what you see”, “Find frame 5930”, then “Show me the connections”. Move to take over.'
const peers={next_exposure:'next',prev_exposure:'previous',partner:'match',overlapping:'match',image_peer:'image',title_peer:'title',origin:'origin'}
const labels=['shadow','photographs','descent','alarm','tapes','overlap','step']
const control=(r)=>r.state==='moving'||r.state==='pointing'||r.state==='turning'

// The route and the work waiting at its end have different lifetimes.
// Changing a subject in the aisle replaces just the latter.
// What the two of you heard, in the words of a recap.
const tapeNames={request:'the crew asking about the 1202 alarm',reply:'Houston’s answer',earth:'the Earth call',
  echo:'its possible relay',step:'the words at the first step',columbia:'a line from Columbia'}

export function visit({route,catalog,floor,room,display,atlas,friend=null,door=null,dry=()=>false,visible=()=>[],pose=()=>({x:0,z:3.6,yaw:0,pitch:0}),read=()=>null}){
  const thread=story({room,pose,read})
  const sight=createSight({room,read,atlas})
  let paused,viewAge=0,lastScene='',misses=0,turning
  let trip,work,kind=null,selection=null,revision=0,prior='',mode='walk',current='shadow'
  let last='',cue=null,observer,receipt,mediaJob,film=false
  let recentRadio=null,pauseCount=0,waiting=false
  const visited=new Set(),history=[],events=[]
  function trace(event){
    if(events.length===32)events.shift()
    events.push({event,room:room?.(),at:Math.round(performance.now())})
  }
  // What the photograph would do now for somebody in front of it.
  function gate(){
    const state=door?.snapshot().state??'failed'
    return state==='failed'?state:dry()?'dry':state==='ready'?state:'loading'
  }
  function view(){
    const c=catalog.snapshot(),stop=trip?.stop??paused?.stop??null
    const audio=floor?.snapshot?.()
    const r=route?.snapshot?.()
    return {room:room(),frames:c.frames,focus:c.held,kind:kind??c.kind,cue,revision,mode,
      moving:r?.state==='moving'||r?.state==='turning',
      ...(typeof audio?.background==='boolean'?{background:audio.background}:{}),
      ...(audio?.background&&recentRadio?{radioId:recentRadio.id,onAir:!!audio.broadcast}:{}),
      ...(atlas?{sight:sight.view(r.distance)}:{}),
      scene:thread.here(),point:thread.selection(),paused:!!paused,...(paused?{pauseId:paused.pauseId}:{}),
      destination:stop==='outside'?'shadow':stop,carried:c.carried??null,...(friend?.asking?{asking:friend.asking.id??'question'}:{})}
  }
  function report(seq,state,text){
    trace(state)
    last=state
    display(text)
    if(seq)receipt?.(seq,state,text)
  }
  function reset(keepAudio=false){
    if(sight.target)sight.drop()
    prior='';revision++;work?.abort();work=null;trip=turning=paused=null
    if(!keepAudio)mediaJob=null
    route.cancel();catalog.steer(false)
  }
  function pauseWalk(){
    // Spoken pauses and manual takeover preserve the same destination,
    // pending photo search and comparison source. Audio can finish in place.
    const resume={...trip,anchor:sight.anchor,pauseId:++pauseCount}
    reset(true)
    paused=resume
  }
  // Whoever goes outside loses the walk and the prints, and never a sentence.
  function stop(all=true,hush=true){
    reset();waiting=false
    if(all){catalog.stop();floor.stop(hush);selection=kind=null;film=false;thread.clear();sight.drop();sight.scan(false)}
  }
  function leave(){
    thread.end();sight.clear();events.length=0;turning=null;misses=0;lastScene=''
    stop();history.length=0;visited.clear();cue=null;current='shadow';prior='';last=''
    recentRadio=null
    floor.leave()
  }
  function listen(which,seq){
    const job=mediaJob={seq}
    display('Finding the original recording…')
    floor.listen(which).then(s=>{
      if(job!==mediaJob)return
      if(s.state==='started'||s.state==='ended'){
        cue=s.cue
        if(tapeNames[cue])friend?.walk.hear(cue,tapeNames[cue])
        report(seq,'started','Archive · '+s.channel+' · '+s.duration.toFixed(2)+' s')
      }else{
        mediaJob=null
        report(seq,'failed','That recording is unavailable. You can still read the printed exchange in Investigations.')
      }
    })
  }
  function rememberRoom(dest){
    if(current!==dest){
      if(history.length===24)history.shift()
      history.push(current)
      current=dest
    }
    visited.add(dest)
  }
  async function complete(task){
    const {seq,operation,stop:dest,signal}=task
    if(signal.aborted)return
    rememberRoom(labels.find(k=>rooms[k]===room())??dest)
    if(task.print){
      return report(seq,'arrived',sight.arrive(catalog.snapshot(),mode==='walk'))
    }
    if(task.point){
      const target=landmarks[task.point]
      if(target.room===room()){
        thread.indicate(task.point)
        // An aisle stop already faces its exhibit. A no-op turn must
        // settle now, or its next frame can overwrite a fresh question.
        if(mode==='walk'&&route.face(target)&&route.snapshot().state==='turning'){
          turning={id:task.point,seq}
          return
        }
        return report(seq,'arrived',thread.place(task.point))
      }
    }
    if(operation==='table')return report(seq,'arrived','Here’s the same print on the comparison table. Step sideways to change its neighbour.')
    if(operation==='carry'){
      const c=catalog.snapshot()
      return c.matched?report(seq,'visible',c.mounted+' · The same photograph hangs here above the tapes.'):
        report(seq,'arrived','We’re at the wall. Turn toward the print to check the match.')
    }
    // One subject takes the same way as a word typed with /. The visitor then
    // has the last word about it.
    if((subjects.includes(operation)||isSearch(operation))&&friend?.word?.(operation.replace(/^search_/,''))){
      kind=null
      return report(seq,'visible',(seq?'':'“'+operation.replace(/^search_/,'')+'”. ')+'The prints that might fit are leaving the wall.')
    }
    if(series.includes(operation)||operation==='team'||operation==='related'||isSearch(operation)){
      if(task.source){
        sight.compare(task.source)
        sight.select(task.source)
      }
      trip={...task,phase:'loading',time:0}
      display('Bringing the prints into view…')
      try{
        const ok=await catalog.present(operation,signal,task.source)
        if(signal.aborted)return
        if(ok){trip={...task,phase:'printing',time:0};return}
      }catch{if(signal.aborted)return}
      trip=null
      return report(seq,'failed','I couldn’t bring those prints into view. Try the request again.')
    }
    if(played[operation]||operation==='again')return listen(operation,seq)
    if(['play','hold','release'].includes(operation)){
      const result=await floor.project(operation)
      if(signal.aborted)return
      film=['playing','held'].includes(result.state)
      const line={playing:'That’s Mission Control. The film runs on a separate clock from the radio.',
        held:'The frame is still. You can move closer.',released:'The reel is running again.'}
      return report(seq,line[result.state]?result.state:'failed',line[result.state]||'The projector couldn’t play that shot.')
    }
    if(dest==='outside'){
      // An open question would keep it shut.
      friend?.dismiss?.();waiting=true
      return report(seq,'arrived',wayOut[gate()])
    }
    // An exhibit the companion has promised speaks for itself.
    report(seq,'arrived',friend?.arriving?.(dest)??description[dest]??description.descent)
  }
  function go(dest,operation,seq,keep=false,point=null,print=null,method=null,source=null){
    if(dest!=='outside'&&!Object.hasOwn(rooms,dest)&&!Object.values(wall).includes(dest))return
    paused=null;waiting=false
    if(dest==='photographs'&&!operation&&!point&&!print&&atlas){
      const c=catalog.snapshot()
      if(room()===rooms.photographs){
        // A room name alone must never displace an active set of prints.
        if(trip?.phase==='printing'||trip?.phase==='loading')
          return report(seq,'answer','We’re in The Photographs. The prints are on their way.')
        if(c.ready)return report(seq,'answer',c.note??'We’re in The Photographs.')
        // Nobody is greeted with a comparison of two models. A word is enough.
        return report(seq,'answer',description.photographs)
      }
    }
    // Arrive at the rails, facing the tapes and not the wall behind them.
    const named=point
    if(dest==='descent'&&!operation&&!point&&!print)point='eastTapes0'
    if(print)sight.start(print,method)
    else sight.drop()
    work?.abort();thread.clear();turning=null
    work=new AbortController()
    mediaJob=null
    if(!['hold','release'].includes(operation)){floor.stop(false);film=false}
    if(!keep){
      const compare=['image','title','next','overlap']
      if(!compare.includes(operation)||!compare.includes(catalog.snapshot().kind))catalog.stop()
      selection=null
    }
    kind=isSearch(operation)?'search':['team','related',...series].includes(operation)?operation:null
    trip={seq,operation,stop:dest,point,print,method,keep,source,signal:work.signal,phase:'walking'}
    // Searches come to the visitor. Only explicit requests to visit a
    // mount should send someone already inside back along the gallery.
    const inGallery=!!kind&&dest==='photographs'&&room()===rooms.photographs
    if(inGallery&&route.spaceForPrints?.()!==false){
      if(control(route.snapshot()))route.cancel()
      return finishTrip(trip)
    }
    trip.makeSpace=inGallery
    if(!route.lead(dest,mode,print??landmarks[point],inGallery)){
      sight.drop();trip=null
      return report(seq,'blocked','The way is blocked. Step into the aisle and try again.')
    }
    const r=route.snapshot()
    if(r.state==='pointing')return report(seq,'pointing',pose().reduced?
      'Follow the arrow to '+nameFor(dest)+'. Or press '+(hand?.matches?'':keycap('KeyE')+' or ')+'“Take me there”, and you stand there at once.':
      'Directions only. Follow the arrow to '+nameFor(dest)+'. You control the walk.')
    if(operation==='team'&&control(r))return report(seq,r.state,'On the way to see the flight crew and Houston.')
    const exhibit=print??landmarks[named]
    const toward=exhibit?.room===roomFor(dest)?exhibit.name:
      ['play','hold','release'].includes(operation)&&room()===rooms.shadow?landmarks.screen.name:nameFor(dest)
    if(method&&control(r))return report(seq,r.state,connection(sight.anchor,method,print))
    if(control(r))report(seq,r.state,'On the way to '+toward+'.')
  }
  function finishTrip(task){
    trip=null
    if(room()!==roomFor(task.stop))return report(task.seq,'failed','The destination is out of reach from here.')
    complete(task).catch(()=>{
      if(task.signal.aborted)return
      trip=null
      report(task.seq,'failed','I couldn’t open that exhibit.')
    })
  }
  function execute(action,seq,preview=false){
    if(!isIntent(action))return
    if(preview&&(!isPrintRequest(action)||room()!==rooms.photographs||trip||turning||paused||film||mediaJob||
        !route.spaceForPrints()||floor.snapshot().owner!=='guide')){
      receipt?.(seq,'cancelled','No space for an in-place comparison.')
      return
    }
    trace(action.split('_')[0])
    const c=catalog.snapshot()
    const answer=t=>report(seq,'answer',t)
    if(action!=='clarify')misses=0
    if(action==='stop'){stop();friend?.putAway?.();return report(seq,'cancelled','Stopped.')}
    if(action==='pause_walk'){
      if(paused)return answer('The walk is already paused.')
      if(turning){
        turning=null;route.cancel()
        return answer('I stopped turning.')
      }
      if(trip?.phase!=='walking')return answer('There’s no walk in progress.')
      pauseWalk()
      return answer('Paused on the way to '+nameFor(paused.stop)+'. We can continue from here.')
    }
    if(action==='dismiss_prints'){
      const pending=trip?.phase==='loading'||trip?.phase==='printing'
      if(!pending&&!c.kind&&!c.frames.length)return answer(friend?.putAway?.()?'The photographs are going back to their places.':'There are no floating photographs here.')
      if(pending)reset(true)
      catalog.stop()
      selection=kind=null
      if(!sight.target)sight.drop()
      return answer('The floating photographs are put away.')
    }
    if(action==='resume_walk'){
      if(!paused)return answer(trip?'We’re already on the way.':'There’s no paused walk.')
      const task=paused
      if(task.anchor)sight.compare(task.anchor)
      return go(task.stop,task.operation,seq,task.keep,task.point,task.print,task.method,task.source)
    }
    if(action==='stay'){stop(false);return answer('We’ll stay here.')}
    if(action==='refuse')return answer('I’ll leave that alone. I can’t search for what isn’t there, and I won’t guess who is in a picture. Try a place, a thing or a frame number.')
    if(action==='help')return answer(help)
    if(action==='answer_yes'||action==='answer_no'){
      const said=friend?.answer(action==='answer_yes',seq?'voice':'words')
      if(seq&&said!=null)return report(seq,'heard',said)
      return answer(said||(said===''?'Noted.':'I wasn’t asking anything just then.'))
    }
    if(action==='walked'){friend?.reveal();return answer(friend?.recap()??'We’ve only just started.')}
    if(action==='own_shadow')return answer(friend?.shadow?.()??'Walk between the projector and its screen in Shadow, and the film falls on you.')
    if(action==='seek_collins'){
      const said=friend?.seekCollins?.()
      return answer(said||'I looked. No title in this museum has his name. The transcript gives the command module pilot a line, though. Say “play Columbia” to hear it.')
    }
    if(action.startsWith('see_')){
      const id=action.slice(4),target=landmarks[id]
      return go(target.stop,null,seq,false,id)
    }
    if(action==='progress'){
      const r=route.snapshot()
      if(!trip||!r.waypoint)return answer('We’re in '+room()+'. There’s no walk in progress.')
      return answer('About '+Math.ceil(r.distance)+' metres to '+(trip.print?.frame??landmarks[trip.point]?.name??nameFor(trip.stop))+'.')
    }
    if((action==='explain_match'||action==='why')&&c.kind==='related'&&c.ready&&c.note)
      return answer(c.note)
    if(action==='explain_match'||action==='why'&&sight.anchor)
      return answer(sight.explain()??'Choose a photograph and ask to see its connections first.')
    if(action==='marks'||action.startsWith('mark_')){
      const marks=visible()
      if(!marks.length)return answer('No labels in view. Try “Show me what you see” while facing an exhibit.')
      if(action==='marks')return answer('From left to right, '+marks.map(m=>m.hit.name).join(', ')+'.')
      const side=action.slice(5)
      const mark=side==='left'?marks[0]:side==='right'?marks.at(-1):
        marks.reduce((a,b)=>Math.abs(a.x)<Math.abs(b.x)?a:b)
      if(side==='left'&&mark.x>=0||side==='right'&&mark.x<=0||side==='ahead'&&Math.abs(mark.x)>.32)
        return answer('I can’t see a label there.')
      const {hit,point}=mark
      const p=hit.kind==='photo'&&atlas.byId(hit.id)
      if(p&&room()===rooms.photographs){
        thread.clear();sight.select(p)
        return answer(p.frame+' · '+p.detail)
      }
      if(!sight.target)sight.select(null)
      let nearest=null,best=Infinity
      for(const [id,t] of Object.entries(landmarks)){
        if(t.room!==room()||t.stop==='shadow'&&room()!==rooms.shadow||id.startsWith('door'))continue
        const d=point.distanceToSquared(t)
        if(d<best){best=d;nearest=id}
      }
      return answer(thread.identify(hit,nearest,side))
    }
    if(action==='scan'||action==='unscan'){
      sight.scan(action==='scan')
      return answer(action==='scan'?'Each mark shows the distance to an exhibit. Try “What’s marked on the right?”':'Labels off.')
    }
    if(action==='passed'||action==='return_passed'){
      const p=sight.last
      if(!p)return answer('I haven’t had a clear look at a previous photograph yet.')
      if(action==='return_passed')return go('photographs',null,seq,false,null,p)
      thread.clear()
      sight.select(p)
      return answer('The last print in focus was '+p.frame+' · '+p.detail)
    }
    if(action.startsWith('locate_')||action.startsWith('info_')||action.startsWith('bring_')){
      const p=atlas?.find(action.slice(action.indexOf('_')+1))
      if(!p)return answer('I can’t find a unique print with that number in this gallery.')
      if(action.startsWith('bring_'))return go('photographs','related',seq,false,null,null,null,p)
      if(action.startsWith('info_')){
        thread.clear()
        sight.select(p)
        return answer(p.frame+' · '+p.detail+'. In The Photographs. '+p.location)
      }
      return go('photographs',null,seq,false,null,p)
    }
    if(atlas&&(action==='mount'||action==='links'||action==='show_related'||Object.hasOwn(peers,action))){
      const method=peers[action]
      const p=action==='origin'?sight.anchor:method&&sight.anchor?sight.source(c,method):
        atlas.byId(thread.photo())??sight.source(c,method)??(action==='show_related'&&!c.kind?atlas.find('5930'):null)
      if(!p)return answer('Face a photograph or name a frame first. Try “Find frame 5930”.')
      if(action==='mount')return go('photographs',null,seq,false,null,p)
      sight.compare(p)
      if(action==='links'||action==='show_related'){
        if(action==='links'&&(room()!==rooms.photographs||!relatedPrints(atlas,p)))return answer(compareCaption(sight))
        return go('photographs','related',seq,false,null,null,null,p)
      }
      if(action==='overlapping'&&p.reason!=='overlap')
        return answer('The gallery has no verified overlap for '+p.frame+'.')
      const next=action==='origin'?p:atlas.neighbour(p,method)
      if(!next)return answer('There’s no verified '+({next:'next frame number',previous:'previous frame number',
        title:'title result',image:'image result',match:'paired print'}[method])+' for '+p.frame+' in this installation.')
      return go('photographs',null,seq,false,null,next,method)
    }
    if(action==='there'&&sight.reference)return go('photographs',null,seq,false,null,sight.reference)
    if(action==='more'&&sight.reference)return answer(sight.more())
    if(action==='clarify'){
      if(misses++===0)return answer(lost)
      return answer(thread.describe('survey',view()))
    }
    if(action==='follow_story'||action==='next_stop'){
      action=thread.advance(action==='follow_story',view())
      if(!action)return answer('That’s the end of this trail. We can follow a different one from another room.')
    }
    if(action==='recordings')
      return answer('Six radio clips are ready here. Hear the crew ask about the 1202 alarm, Houston’s reply, the Earth sighting, a possible relay of that call, the words at the first step, or a line from the third man, in Columbia.')
    if(action==='heard')return answer(cue?played[cue]:friend?.overheard?.()??'We haven’t played a recording together yet.')
    if(action==='inspect'&&c.frames.length&&c.held)return answer(c.held+' · '+c.detail)
    if(atlas&&room()===rooms.photographs&&['inspect','look_ahead','detail','print_left','print_right'].includes(action)&&!c.frames.length){
      const side=action.startsWith('print_')?action.slice(6):'ahead'
      const p=side==='ahead'?sight.inspect(c):atlas.byId(read(room(),side)?.id)
      if(p){
        thread.clear()
        sight.select(p)
        return answer(p.frame+' · '+p.detail)
      }
    }
    if(observations.includes(action)){
      if(!sight.target&&action!=='layout'&&action!=='survey')sight.select(null)
      return answer(thread.describe(action,view()))
    }
    if(action==='there'||action.startsWith('turn_')||action.startsWith('visit_')){
      const side=action==='there'?'there':action.split('_')[1]
      const print=action==='turn_there'&&room()===rooms.photographs&&sight.reference
      if(print){
        reset();sight.select(print)
        if(mode==='walk'&&route.face(print)&&route.snapshot().state==='turning'){
          turning={print,seq}
          return report(seq,'moving','Turning toward '+print.frame+'.')
        }
        return answer(print.location)
      }
      const id=thread.target(side),target=landmarks[id]
      if(!target)return answer('I lost the reference. Point me to a side or name the room.')
      if(action==='there'&&thread.destination())return go(thread.destination(),null,seq)
      if(action==='there'||action.startsWith('visit_'))return go(target.stop,null,seq,false,id)
      reset()
      sight.select(null)
      thread.indicate(id)
      if(mode==='point'||!route.face(target)||route.snapshot().state!=='turning')return answer(thread.place(id))
      turning={id,seq}
      return report(seq,'moving','Turning toward '+target.name+'.')
    }
    if(action==='why'&&c.ready&&c.kind==='crew')
      return answer('The catalogue places all three inside the spacecraft. The gallery ranks them for “crew” using the images and titles. It leaves the person in 5396 unnamed.')
    if(action==='why'&&c.ready&&c.kind==='team')
      return answer('“Team” could mean several groups. Each print came first in a separate search for the crew, the flight controllers or Houston.')
    if(action==='why')return answer(['image','title','next','overlap'].includes(c.kind)?
      'A whole-image search can miss a tiny detail at the edge. The next exposure makes that detail much bigger. Matching points in both scans lets us check it.':
      c.frames.length?'The gallery compares your words with the images and their titles. For people, the catalogue also has to support the identification.':
      thread.describe('more',view()))
    if(action==='another'||action==='back'){
      let dest=action==='back'?history.pop():null
      const choices=labels.slice(labels.indexOf(current)+1).concat(labels).filter(d=>rooms[d]!==room())
      if(!dest||rooms[dest]===room())dest=choices.find(d=>!visited.has(d))??choices[0]
      return go(dest,null,seq)
    }
    if(action==='go_outside'){
      // It may not even be on its way yet: whoever asks for it gets it now.
      door?.wake?.('as11-40-5903')
      return gate()==='failed'?answer(wayOut.failed):go('outside',null,seq)
    }
    if(action.startsWith('go_'))return go(action.slice(3),null,seq)
    if(isSearch(action))return go('photographs',action,seq)
    if(action==='team'||action.startsWith('show_'))return go('photographs',action==='team'?'team':action.slice(5),seq)
    if(action==='match')return go('photographs','overlap',seq)
    if(action==='carry'){
      const item=catalog.carry(c.held??selection??undefined)
      if(!item)return answer('Which print? Try “first one” or “last one”.')
      if(!item.wall||!wall[item.frame]){
        return go('overlap','table',seq,true)
      }
      return go(wall[item.frame],'carry',seq,true)
    }
    if(['left','middle','right','detail'].includes(action)){
      if(!c.frames.length){
        if(c.carried)return answer(c.carried+' · '+c.detail)
        return answer(thread.describe(action==='detail'?'inspect':'look_'+(action==='middle'?'ahead':action),view()))
      }
      const frame=action==='left'?c.frames[0]:action==='right'?c.frames.at(-1):
        action==='middle'?(c.frames.length===3?c.frames[1]:null):c.held
      const item=frame&&catalog.focus(frame)
      if(!item)return answer('Which print? Name its position or look straight at it.')
      selection=item.frame
      thread.clear()
      return answer(item.frame+' · '+item.detail)
    }
    if(action==='radio_on'||action==='radio_off'){
      const on=floor.background(action==='radio_on')
      return answer(on?'The room radio is on.':action==='radio_off'?'The room radio is off.':'The room radio is disabled in your sound settings.')
    }
    if(action.startsWith('hear_'))return listen(action.slice(5),seq)
    if(action==='again'){
      if(!cue)return answer('Choose a recording first. Try “Play the alarm”.')
      return listen('again',seq)
    }
    if(action==='linked'){
      const frame=c.carried??c.held
      if(!frame&&room()===rooms.descent)return listen('earth',seq)
      if(frame!=='S69-39600')return answer(frame?
        'I can’t verify a tape for this print in the guided selection. Ask to hear the 1202 alarm separately.':
        'Which photograph? Try “Houston”, then choose the print of the Apollo 12 crew.')
      action='request'
    }
    if(action==='request'&&[rooms.descent,rooms.alarm].includes(room())){
      reset();work=new AbortController();return listen('request',seq)
    }
    if(played[action])return go(['earth','echo'].includes(action)?'tapes':'alarm',action,seq)
    if(['hold','release'].includes(action)&&!film)return answer('Ask for the Mission Control film first.')
    if(['play','hold','release'].includes(action))return go('shadow',action,seq)
    answer(lost)
  }
  function after(dt){
    thread.update(dt)
    catalog.update(dt)
    const r=route.snapshot()
    const c=catalog.snapshot()
    sight.update(dt,c)
    // Somebody stands there and waits for it. They hear if it will not come.
    if(waiting&&gate()==='failed'){waiting=false;display(wayOut.failed)}
    if(turning&&r.state!=='turning'){
      const {id,seq,print}=turning
      turning=null
      if(r.state==='arrived')report(seq,'answer',print?print.frame+' · '+print.detail:thread.place(id))
      else report(seq,'cancelled','You have the view.')
    }
    if(trip?.phase==='walking'){
      if(r.state==='cancelled'||r.state==='blocked'){
        const seq=trip.seq
        if(r.state==='cancelled')pauseWalk()
        else reset(true)
        report(seq,r.state,r.state==='blocked'?'The aisle is blocked. Step away from the display to continue.':'You’re walking on your own. Ask me to continue when you’re ready.')
      }else if(r.state==='arrived'){
        finishTrip(trip)
      }
    }else if(trip?.phase==='printing'||trip?.phase==='loading'){
      trip.time+=dt
      if(trip.phase==='printing'&&c.ready&&room()===rooms.photographs){
        const label=c.note??shown[trip.operation]??(trip.seq?'Here’s what the gallery found.':'Here’s what the gallery found for “'+trip.operation+'”.')
        report(trip.seq,'visible',label);trip=null
      }else if(trip.phase==='printing'&&c.failed.length||trip.time>12||room()!==rooms.photographs){
        const seq=trip.seq
        work.abort();catalog.stop();trip=kind=null
        report(seq,'failed',c.failed.length?'Couldn’t load '+c.failed.join(', ')+'.':'The prints didn’t reach you. Ask to bring them again.')
      }
    }
    if(!trip&&floor?.active){
      const entered=labels.find(k=>rooms[k]===room())
      if(entered&&entered!==current)rememberRoom(entered)
    }
    if(mediaJob&&floor.snapshot().state==='ended'){
      report(mediaJob.seq,'ended',played[floor.snapshot().cue])
      mediaJob=null
    }
    // A deliberate change of subject invalidates a pending move. Prints
    // crossing the view during an existing walk must not interrupt it.
    const gaze=!control(r)&&!sight.reference?sight.current?.frame:null
    const audio=floor.snapshot?.()??{}
    if(audio.broadcast||!audio.background)recentRadio=audio.broadcast??null
    const stamp=[room(),kind,!!paused,c.held,cue,c.carried,sight.reference?.frame,sight.anchor?.frame,gaze,...c.frames].join('/')
    const changed=stamp!==prior
    if(changed){revision++;prior=stamp}
    viewAge+=dt
    if(changed||viewAge>=.7){
      // Audio advances independently. It must never invalidate a visual target.
      const bearing=JSON.stringify([thread.here(),thread.selection(),trip?.stop,mode,r.state,sight.view(r.distance),audio.broadcast?.id,audio.background])
      if(changed||bearing!==lastScene)observer?.()
      viewAge=0;lastScene=bearing
    }
  }
  return {execute,ask:text=>execute(intent(text,view())||'clarify'),view,after,stop,leave,
    // The same as asking for an exhibit by its name, for whoever has touched it.
    lead:(stop,id,print)=>stop==='outside'?execute('go_outside'):go(stop,null,undefined,false,id,print),
    enter(value){mode=value;floor.enter();current=labels.find(k=>rooms[k]===room())||'shadow';visited.add(current)},
    mode(value){
      if(mode===value)return
      mode=value
      if(turning&&mode==='point')route.cancel()
      if(trip?.phase==='walking'&&control(route.snapshot()))route.lead(trip.stop,mode,trip.print??landmarks[trip.point],trip.makeSpace)
    },
    visual(){
      const view=sight.visual()
      if(view.links)view.floating=catalog.snapshot().kind==='related'
      return view
    },
    marker:thread.marker,
    link(observe,reply){observer=observe;receipt=reply},
    before(dt){route.update(dt);catalog.steer(control(route.snapshot()));floor.update()},
    get paused(){return !!paused},
    get travelling(){
      const r=route.snapshot()
      return r.state==='moving'||r.state==='turning'||trip?.phase==='loading'||trip?.phase==='printing'
    },
    here:thread.here,
    get busy(){return !!trip||!!turning||!!paused},
    snapshot:()=>({active:floor.active,mode,last,paused:paused?.stop??null,events:events.slice(),route:route.snapshot(),catalog:catalog.snapshot(),audio:floor.snapshot(),revision,
      scene:floor.active?thread.here():null,point:thread.selection(),sight:sight.view(route.snapshot().distance),
      anchor:sight.anchor?.frame??null})}
}

// 'outside' is the way out of the museum (outside.js). 'dry' and 'quiet' are the
// two switches for sound on the pause page.
export function guide({walker,wish,wings,camera,scene,annex,room,running,enter,reduced,friend=null,outside=null,dry=()=>false,quiet=()=>false,easel=()=>null,through=()=>false,...options}){
  const atlas=createAtlas(wings.vault)
  const route=createRoute({body:walker,atlas,own:easel})
  const catalog=createCatalog({asking:wish,photos:wings.vault,descent:wings.bank,camera,scene,atlas})
  const floor=createFloor({...options,friend})
  const read=createFocus({wings,camera,annex,shadow:options.shadow})
  const tour=visit({route,catalog,floor,room,atlas,friend,door:outside,dry,visible:()=>ui.visible(),pose:()=>({...walker.pose(),y:camera.position.y}),read,display:message=>ui.say(message)})
  const ui=panel({tour,floor,route,annex,running,enter,reduced,scene,camera,room,wish,read,friend,vault:wings.vault,door:outside,ctx:options.ctx,record:options.record,plain:()=>dry()||quiet(),
    land})
  // At the end of the way, in one step. Somebody closes the shutter before.
  function land(){
    const p=route.land()
    if(!p)return
    camera.position.set(p.x,camera.position.y,p.z);camera.rotation.set(p.pitch,p.yaw,0,'YXZ');walker.reset()
  }
  // Somebody has touched the picture at x and y, or their own easel. Whatever the guide
  // knows a way to, it takes them to, also when nobody has opened it. It returns the name.
  function show(x,y,own=null){
    const here=room(),seen=own?null:read.probe(here,x,y),print=seen?.hit.kind==='photo'&&here===rooms.photographs?atlas.byId(seen.hit.id):null
    let id=null,best=16
    if(seen&&!print)for(const [key,t] of Object.entries(landmarks)){
      const d=t.room===here&&!key.startsWith('door')?seen.point.distanceToSquared(t):best
      if(d<best){best=d;id=key}
    }
    if(!own&&!seen)id=read.toward(here,x,y)
    const target=own??print??landmarks[id]
    if(!target)return null
    // The large photograph in Shadow is a door. Whoever wants to go there gets it now.
    const stop=id==='portrait'&&outside&&outside.snapshot().state!=='failed'?'outside':target.stop,name=stop==='outside'?nameFor(stop):target.frame??target.name.replace(/^the .+ to (?=[A-Z])/,'')
    // Once it has opened, a touch goes through it. With no moving view a shutter closes instead.
    if(stop==='outside'){
      if(outside.open>.9&&(route.pass(()=>outside.active||outside.open<.5)||through()))return true
      outside.wake?.('as11-40-5903')
    }
    if(floor.active&&!own)tour.lead(stop,print?null:id,print)
    else if(stop!=='outside'&&route.near(stop,target)&&route.face(target)){}
    else if(!route.lead(stop,'walk',stop==='outside'?null:target))return null
    else if(route.snapshot().state==='pointing'){
      // Nobody who wants no moving view is walked there. They stand there at once.
      const shutter=document.getElementById('shutter').classList
      shutter.add('closed');setTimeout(()=>{land();setTimeout(()=>shutter.remove('closed'),260)},140)
    }
    return name
  }
  return {get active(){return floor.active},end:ui.end,halt:()=>tour.stop(),show,
    before(dt){if(floor.active)tour.before(dt);else route.update(dt)},
    // The guide owns the visitor's attention only while it is really using it.
    get holding(){return floor.recording||floor.talking||tour.travelling},
    get moving(){return tour.travelling},scene:tour.here,floor,route,
    get recording(){return floor.recording},get talking(){return floor.talking},get connected(){return floor.connected},
    // The visitor has gone outside, to 'place' of moon/scenes.js, or is home again
    // (null). It may be told in every frame.
    abroad:ui.abroad,
    after(dt){
      // The rooms stand still while nobody is in them.
      if(ui.away){if(floor.active)ui.update();return}
      floor.rendered()
      if(floor.active){tour.after(dt);ui.update()}
      else catalog.update(dt)
    },
    speak:ui.speak,get owes(){return ui.owes},
    // The companion can offer a walk that the guide then leads.
    visit(dest){if(floor.active)tour.execute('go_'+dest)},
    snapshot:()=>({...tour.snapshot(),live:ui.live(),radio:ui.radio()})}
}
