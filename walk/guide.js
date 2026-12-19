import {rooms,series,intent,isIntent,observations} from './guide-intent.js'
import {story} from './guide-story.js'
import {landmarks} from './guide-map.js'
import {createFocus} from './guide-focus.js'
import {createAtlas} from './guide-atlas.js'
import {createSight,compareCaption,connection} from './guide-sight.js'
import {createRoute} from './guide-route.js'
import {createCatalog} from './guide-catalog.js'
import {createFloor} from './guide-floor.js'
import {panel} from './guide-panel.js'

const wall={'S69-39600':'descent','S69-39601':'wall39601','S69-39817':'wall39817','AS11-36-5396':'wall5396'}
const roomFor=stop=>rooms[stop]??rooms.descent
const description={
  shadow:'Look at the reel and the transcript below the screen. The camera and radio ran on separate clocks.',
  descent:'The photographs above the tapes show the descent from Houston. A photograph alone can’t tell us which channel anyone heard.',
  photographs:'Look for the first two prints in bay one. That speck of gold in the first fills much more of the next picture.',
  alarm:'On page 314, the crew asks for a reading at 102:38:48. Houston replies five seconds later. The first printed 1202 came 23 seconds before the reply.',
  tapes:'One of the tapes about Earth has a blank caption. You’d miss it if you searched for the word “Earth”.',
  overlap:'Look for the lunar module at the edge of frame 5930. Its landing gear is easier to see in the next exposure.',
  step:'Houston saw the ladder through a television camera. The photographs beside the doorway are separate exposures.'
}
const shown={
  houston:'Look at the group in 39600. The Apollo 12 astronauts were in Houston watching the crew ahead of them land.',
  crew:'The catalogue identifies Armstrong in 5291 and Aldrin in 5393. It leaves the crew member in 5396 unnamed.',
  controllers:'There’s a headset in nearly every seat. The photograph leaves out which channel each person was listening to.',
  image:'DINOv2 puts 5941 closest to 5930 by image. Keep an eye on that little sliver of gold on the right of 5930.',
  title:'Same starting print. Searching with its catalogue title in SigLIP 2 brings back 5502.',
  next:'5931 follows 5930 on the roll. The line joins one of 41 matching points in the two scans.',
  overlap:'The rings pick out one of 41 matches. Trace the ground across the join and the landing gear comes into view.'
}
const played={
  request:'The crew asked Houston about the 1202 alarm. We don’t know what the people in the photograph heard.',
  reply:'The printed reply reads “We’re GO on that alarm.” It follows the request by five seconds on page 314.',
  earth:'Listen for the words “front window”. That’s where the crew could see Earth.',
  echo:'This cut has no machine caption. The similar sound could be a relay of the same exchange.'
}
const help='Try “Show me what you see”, “Find frame 5930”, then “Show me the connections”. Move to take over.'
const peers={next_exposure:'next',prev_exposure:'previous',partner:'match',overlapping:'match',image_peer:'image',title_peer:'title',origin:'origin'}
const labels=['shadow','photographs','descent','alarm','tapes','overlap','step']
const control=(r)=>r.state==='moving'||r.state==='pointing'||r.state==='turning'

// The route and the work waiting at its end have different lifetimes.
// Changing a subject in the aisle replaces just the latter.
export function visit({route,catalog,floor,room,display,atlas,visible=()=>[],pose=()=>({x:0,z:3.6,yaw:0,pitch:0}),read=()=>null}){
  const thread=story({room,pose,read})
  const sight=createSight({room,read,atlas})
  let previousTeam,viewAge=0,lastScene='',misses=0,turning
  let trip,work,kind=null,selection=null,revision=0,prior='',mode='walk',current='shadow'
  let last='',cue=null,observer,receipt,mediaJob,film=false
  const visited=new Set(),history=[]
  function view(){
    const c=catalog.snapshot()
    return {room:room(),frames:c.frames,focus:c.held,kind:kind??c.kind,cue,revision,
      ...(atlas?{sight:sight.view(route.snapshot().distance)}:{}),
      scene:thread.here(),point:thread.selection(),destination:trip?.stop??null,carried:c.carried??null}
  }
  function report(seq,state,text){
    last=state
    display(text)
    if(seq)receipt?.(seq,state,text)
  }
  function reset(){
    if(sight.target)sight.drop()
    prior='';revision++;work?.abort();work=null;trip=mediaJob=turning=null
    route.cancel();catalog.steer(false)
  }
  function stop(all=true){
    reset()
    if(all){catalog.stop();floor.stop();selection=kind=null;film=false;thread.clear();sight.drop();sight.scan(false)}
  }
  function leave(){
    thread.end();sight.clear();previousTeam=turning=null;misses=0;lastScene=''
    stop();history.length=0;visited.clear();cue=null;current='shadow';prior='';last=''
    floor.leave()
  }
  function listen(which,seq){
    const signal=work.signal
    mediaJob={seq,signal}
    display('Finding the original recording…')
    floor.listen(which).then(s=>{
      if(signal.aborted)return
      if(s.state==='started'||s.state==='ended'){
        cue=s.cue
        report(seq,'started','Archive · '+s.channel+' · '+s.duration.toFixed(2)+' s')
      }else{
        mediaJob=null
        report(seq,'failed','That recording is unavailable. You can still read the printed exchange in Investigations.')
      }
    })
  }
  async function complete(task){
    const {seq,operation,stop:dest,signal}=task
    if(signal.aborted)return
    if(current!==dest){history.push(current);current=dest}
    visited.add(dest)
    if(task.print){
      return report(seq,'arrived',sight.arrive(catalog.snapshot(),mode==='walk'))
    }
    if(operation==='team')return report(seq,'arrived','Both crews are in the catalogue. We can stay here while you look.')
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
    if(series.includes(operation)){
      display('Bringing the prints into view…')
      try{
        const ok=await catalog.present(operation,signal)
        if(signal.aborted)return
        if(ok){trip={...task,phase:'printing',time:0};return}
      }catch{if(signal.aborted)return}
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
    report(seq,'arrived',description[dest]??description.descent)
  }
  function go(dest,operation,seq,keep=false,point=null,print=null,method=null){
    if(!Object.hasOwn(rooms,dest)&&!Object.values(wall).includes(dest))return
    if(print)sight.start(print,method)
    else sight.drop()
    work?.abort();thread.clear();turning=null
    work=new AbortController()
    mediaJob=null
    if(!['hold','release'].includes(operation)){floor.stop();film=false}
    if(!keep){
      const compare=['image','title','next','overlap']
      if(!compare.includes(operation)||!compare.includes(catalog.snapshot().kind))catalog.stop()
      selection=null
    }
    kind=operation==='team'||series.includes(operation)?operation:null
    trip={seq,operation,stop:dest,point,print,signal:work.signal,phase:'walking'}
    if(!route.lead(dest,mode,print??landmarks[point])){
      sight.drop();trip=null
      return report(seq,'blocked','The way is blocked. Step into the aisle and try again.')
    }
    const r=route.snapshot()
    if(operation==='team')return report(seq,control(r)?r.state:'answer','The crew in the spacecraft, or the people in Houston?')
    const exhibit=print??landmarks[point]
    const toward=exhibit?.room===roomFor(dest)?exhibit.name:roomFor(dest)
    if(method&&control(r))return report(seq,r.state,connection(sight.anchor,method,print))
    if(control(r))report(seq,r.state,(r.state==='pointing'?'Follow the arrow toward ':'On the way to ')+toward+'.')
  }
  function execute(action,seq){
    if(!isIntent(action))return
    const c=catalog.snapshot()
    const answer=t=>report(seq,'answer',t)
    if(action!=='clarify')misses=0
    if(action==='stop'){stop();return report(seq,'cancelled','Stopped.')}
    if(action==='stay'){stop(false);return answer('We’ll stay here.')}
    if(action==='refuse')return answer('I can’t verify that request in these prints. I can show separate cabin views or the controllers in Houston.')
    if(action==='help')return answer(help)
    if(action==='progress'){
      const r=route.snapshot()
      if(!trip||!r.waypoint)return answer('We’re in '+room()+'. There’s no walk in progress.')
      return answer('About '+Math.ceil(r.distance)+' metres to '+(trip.print?.frame??landmarks[trip.point]?.name??roomFor(trip.stop))+'.')
    }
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
    if(action.startsWith('locate_')||action.startsWith('info_')){
      const p=atlas?.find(action.slice(action.indexOf('_')+1))
      if(!p)return answer('I can’t find a unique print with that number in this gallery.')
      if(action.startsWith('info_')){
        thread.clear()
        sight.select(p)
        return answer(p.frame+' · '+p.detail+'. In The Photographs. '+p.location)
      }
      return go('photographs',null,seq,false,null,p)
    }
    if(atlas&&(action==='mount'||action==='links'||Object.hasOwn(peers,action))){
      const method=peers[action]
      const p=action==='origin'?sight.anchor:method&&sight.anchor?sight.source(c,method):
        atlas.byId(thread.photo())??sight.source(c,method)
      if(!p)return answer('Face a photograph or name a frame first. Try “Find frame 5930”.')
      if(action==='mount')return go('photographs',null,seq,false,null,p)
      sight.compare(p)
      if(action==='links')return answer(compareCaption(sight))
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
      if(misses++===0)return answer('I couldn’t match that to an exhibit here in '+room()+'.')
      return answer(thread.describe('survey',view()))
    }
    if(action==='team'){
      if(kind==='team')return answer('Houston watched from the ground. The flight crew took their photographs inside the spacecraft.')
      if(previousTeam)action='show_'+previousTeam
    }
    if(['show_houston','show_crew','show_controllers'].includes(action))previousTeam=action.slice(5)
    if(action==='follow_story'||action==='next_stop'){
      action=thread.advance(action==='follow_story',view())
      if(!action)return answer('That’s the end of this trail. We can follow a different one from another room.')
    }
    if(action==='heard')return answer(cue?played[cue]:'We haven’t played a recording together yet.')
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
    if(action==='why')return answer(['image','title','next','overlap'].includes(c.kind)?
      'A whole-image search can miss a tiny detail at the edge. The next exposure makes that detail much bigger. Matching points in both scans lets us check it.':
      c.frames.length?'The gallery compares your words with the images and their titles. For people, the catalogue also has to support the identification.':
      thread.describe('more',view()))
    if(action==='another'||action==='back'){
      let dest=action==='back'?history.pop():null
      if(!dest)dest=labels.slice(labels.indexOf(current)+1).concat(labels).find(d=>!visited.has(d)&&rooms[d]!==room())||'shadow'
      return go(dest,null,seq)
    }
    if(action.startsWith('go_'))return go(action.slice(3),null,seq)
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
    if(action==='again'){
      if(!cue)return answer('Choose a recording first. Try “Play the alarm”.')
      reset();work=new AbortController();return listen('again',seq)
    }
    if(action==='linked'){
      const frame=c.carried??c.held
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
    answer(clarify)
  }
  function after(dt){
    thread.update(dt)
    catalog.update(dt)
    const r=route.snapshot()
    const c=catalog.snapshot()
    sight.update(dt,c)
    if(turning&&r.state!=='turning'){
      const {id,seq,print}=turning
      turning=null
      if(r.state==='arrived')report(seq,'answer',print?print.frame+' · '+print.detail:thread.place(id))
      else report(seq,'cancelled','You have the view.')
    }
    if(trip?.phase==='walking'){
      if(r.state==='cancelled'||r.state==='blocked'){
        const seq=trip.seq;reset()
        report(seq,r.state,r.state==='blocked'?'The aisle is blocked. Step away from the display to continue.':'You’re walking on your own. Ask me to continue when you’re ready.')
      }else if(r.state==='arrived'){
        const task=trip;trip=null
        if(room()!==roomFor(task.stop))report(task.seq,'failed','The destination is out of reach from here.')
        else complete(task).catch(()=>{if(!task.signal.aborted)report(task.seq,'failed','I couldn’t open that exhibit.')})
      }
    }else if(trip?.phase==='printing'){
      trip.time+=dt
      if(c.ready){
        const label=shown[trip.operation]??('Here’s what the gallery found for “'+trip.operation+'”.')
        report(trip.seq,'visible',label);trip=null
      }else if(c.failed.length||trip.time>9||room()!==rooms.photographs){
        report(trip.seq,'failed',c.failed.length?'Couldn’t load '+c.failed.join(', ')+'.':'The prints are out of view.')
        trip=null
      }
    }
    if(mediaJob&&floor.snapshot().state==='ended'){
      if(!mediaJob.signal.aborted)report(mediaJob.seq,'ended',played[floor.snapshot().cue])
      mediaJob=null
    }
    // A deliberate change of subject invalidates a pending move. Prints
    // crossing the view during an existing walk must not interrupt it.
    const gaze=!control(r)&&!sight.reference?sight.current?.frame:null
    const stamp=[room(),kind,c.held,cue,c.carried,sight.reference?.frame,sight.anchor?.frame,gaze,...c.frames].join('/')
    const changed=stamp!==prior
    if(changed){revision++;prior=stamp}
    viewAge+=dt
    if(changed||viewAge>=.7){
      const bearing=JSON.stringify([thread.here(),thread.selection(),trip?.stop,sight.view(r.distance)])
      if(changed||bearing!==lastScene)observer?.()
      viewAge=0;lastScene=bearing
    }
  }
  return {execute,ask:text=>execute(intent(text,view())||'clarify'),view,after,stop,leave,
    enter(value){mode=value;floor.enter();current=labels.find(k=>rooms[k]===room())||'shadow';visited.add(current)},
    mode(value){mode=value;if(turning&&mode==='point')route.cancel();if(trip?.phase==='walking')route.lead(trip.stop,mode,trip.print??landmarks[trip.point])},
    visual:sight.visual,
    marker:thread.marker,
    link(observe,reply){observer=observe;receipt=reply},
    before(dt){route.update(dt);catalog.steer(control(route.snapshot()));floor.update()},
    snapshot:()=>({active:floor.active,mode,last,route:route.snapshot(),catalog:catalog.snapshot(),audio:floor.snapshot(),revision,
      scene:floor.active?thread.here():null,point:thread.selection(),sight:sight.view(route.snapshot().distance),
      anchor:sight.anchor?.frame??null})}
}

export function guide({walker,wish,wings,camera,scene,annex,room,running,enter,reduced,...options}){
  const atlas=createAtlas(wings.vault)
  const route=createRoute({body:walker,atlas})
  const catalog=createCatalog({asking:wish,photos:wings.vault,descent:wings.bank,camera,scene})
  const floor=createFloor(options)
  const read=createFocus({wings,camera,annex,shadow:options.shadow})
  const tour=visit({route,catalog,floor,room,atlas,visible:()=>ui.visible(),pose:()=>({...walker.pose(),y:camera.position.y}),read,display:message=>ui.say(message)})
  const ui=panel({tour,floor,route,annex,running,enter,reduced,scene,camera,room,wish,read,vault:wings.vault})
  return {get active(){return floor.active},end:ui.end,before:tour.before,
    after(dt){floor.rendered();if(floor.active){tour.after(dt);ui.update()}},
    snapshot:()=>({...tour.snapshot(),live:ui.live()})}
}
