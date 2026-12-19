import {rooms,series,intent,isIntent} from './guide-intent.js'
import {createRoute} from './guide-route.js'
import {createCatalog} from './guide-catalog.js'
import {createFloor} from './guide-floor.js'
import {panel} from './guide-panel.js'

const wall={'S69-39600':'descent','S69-39601':'wall39601','S69-39817':'wall39817','AS11-36-5396':'wall5396'}
const roomFor=stop=>rooms[stop]??rooms.descent
const description={
  shadow:'Look at the reel and the transcript below the screen. The camera and radio ran on separate clocks.',
  descent:'The photographs above the tapes show the descent from Houston. A photograph alone can’t tell us which channel anyone heard.',
  photographs:'Ask for the flight crew, the controllers or the closest image to frame 5930.',
  alarm:'On page 314, the crew asks for a reading at 102:38:48. Houston replies five seconds later. The first printed 1202 came 23 seconds before the reply.',
  tapes:'The Earth call appears on two channels. Try “Hear the Earth call”, then “Hear the same sound elsewhere”.',
  overlap:'Look for the lunar module at the edge of frame 5930. Its landing gear is easier to see in the next exposure.',
  step:'Houston saw the ladder through a television camera. The photographs beside the doorway are separate exposures.'
}
const shown={
  houston:'One of these prints shows visitors from Apollo 12 watching the landing. Ask about a print by position.',
  crew:'The catalogue identifies Armstrong in 5291 and Aldrin in 5393. It leaves the crew member in 5396 unnamed.',
  controllers:'Look at the headsets. Can you tell which channel each controller heard from these photographs alone?',
  image:'DINOv2 puts 5941 closest to 5930 by image. Try “Use the title” to change only the second print.',
  title:'With the catalogue title as a SigLIP 2 query, the closest print is 5502. Try “Next frame” to follow the roll instead.',
  next:'5931 follows 5930 on the roll. The line joins one of 41 matching points in the two scans.',
  overlap:'The rings mark the same detail in two photographs. There are 41 measured matches. Ask to go to Beyond the photograph to align them.'
}
const played={
  request:'The crew asked Houston about the 1202 alarm. We don’t know what the people in the photograph heard.',
  reply:'The printed reply reads “We’re GO on that alarm.” It follows the request by five seconds on page 314.',
  earth:'The crew reports seeing Earth through the front window. Ask for the other channel.',
  echo:'This cut has no machine caption. The similar sound could be a relay of the same exchange.'
}
const help='Try “Photographs of the team”, “Show me Earthrise”, “Play the alarm” or “Compare 5930”. Press X to stop.'
const clarify='Which would you like to explore? Try “Houston”, “the crew” or “the alarm”.'
const labels=['shadow','photographs','descent','alarm','tapes','overlap','step']
const control=(r)=>r.state==='moving'||r.state==='pointing'

// The route and the work waiting at its end have different lifetimes.
// Changing a subject in the aisle replaces just the latter.
export function visit({route,catalog,floor,room,display}){
  let trip,work,kind=null,selection=null,revision=0,prior='',mode='walk',current='shadow'
  let last='',cue=null,observer,receipt,mediaJob,film=false
  const visited=new Set(),history=[]
  function view(){
    const c=catalog.snapshot()
    return {room:room(),frames:c.frames,focus:c.held,kind:kind??c.kind,cue,revision}
  }
  function report(seq,state,text){
    last=state
    display(text)
    if(seq)receipt?.(seq,state,text)
  }
  function reset(){
    prior='';revision++;work?.abort();work=null;trip=mediaJob=null
    route.cancel();catalog.steer(false)
  }
  function stop(all=true){
    reset()
    if(all){catalog.stop();floor.stop();selection=kind=null;film=false}
  }
  function leave(){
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
    if(operation==='team')return report(seq,'arrived','The flight crew in the spacecraft, or the people in Houston?')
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
      const line={playing:'The projector is showing Mission Control. The film has its own clock. Say “Hold that frame” for a closer look.',
        held:'The projector is holding this frame. Say “Release” to return to the reel.',released:'The reel is running in its original order.'}
      return report(seq,line[result.state]?result.state:'failed',line[result.state]||'The projector couldn’t play that shot.')
    }
    report(seq,'arrived',description[dest]??description.descent)
  }
  function go(dest,operation,seq,keep=false){
    if(!Object.hasOwn(rooms,dest)&&!Object.values(wall).includes(dest))return
    work?.abort()
    work=new AbortController()
    mediaJob=null
    if(!['hold','release'].includes(operation)){floor.stop();film=false}
    if(!keep){
      const compare=['image','title','next','overlap']
      if(!compare.includes(operation)||!compare.includes(catalog.snapshot().kind))catalog.stop()
      selection=null
    }
    kind=operation==='team'||series.includes(operation)?operation:null
    trip={seq,operation,stop:dest,signal:work.signal,phase:'walking'}
    if(!route.lead(dest,mode)){trip=null;return report(seq,'blocked','The way is blocked. Step into the aisle and try again.')}
    const r=route.snapshot()
    if(control(r))report(seq,r.state,operation==='team'?'The flight crew in the spacecraft, or the people in Houston?':
      (r.state==='pointing'?'Follow the arrow toward ':'On the way to ')+roomFor(dest)+'.')
  }
  function execute(action,seq){
    if(!isIntent(action))return
    const c=catalog.snapshot()
    const answer=t=>report(seq,'answer',t)
    if(action==='stop'){stop();return report(seq,'cancelled','Stopped. You can keep exploring or ask for another stop.')}
    if(action==='stay'){stop(false);return answer('We’ll stay here.')}
    if(action==='refuse')return answer('I can’t verify that request in these prints. I can show separate cabin views or the controllers in Houston.')
    if(action==='clarify'||action==='help')return answer(action==='help'?help:clarify)
    if(action==='why')return answer(shown[c.kind]&&['image','title','next','overlap'].includes(c.kind)?shown[c.kind]:
      'Catalogue descriptions narrow the group. The gallery’s word search ranks those prints. A visual resemblance can’t identify a speaker.')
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
        const key=labels.find(k=>rooms[k]===room())
        return answer(description[key]??description.alarm)
      }
      const frame=action==='left'?c.frames[0]:action==='right'?c.frames.at(-1):
        action==='middle'?(c.frames.length===3?c.frames[1]:null):c.held
      const item=frame&&catalog.focus(frame)
      if(!item)return answer('Which print? Name its position or look straight at it.')
      selection=item.frame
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
    catalog.update(dt)
    const r=route.snapshot()
    const c=catalog.snapshot()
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
        const label=shown[trip.operation]??('The gallery’s closest matches for “'+trip.operation+'”. Try “What’s interesting about that one?”')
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
    const stamp=[room(),kind,c.held,cue,...c.frames].join('/')
    if(stamp!==prior){revision++;prior=stamp;observer?.()}
  }
  return {execute,ask:text=>execute(intent(text,view())||'clarify'),view,after,stop,leave,
    enter(value){mode=value;floor.enter();current=labels.find(k=>rooms[k]===room())||'shadow';visited.add(current)},
    mode(value){mode=value;if(trip?.phase==='walking')route.lead(trip.stop,mode)},
    link(observe,reply){observer=observe;receipt=reply},
    before(dt){route.update(dt);catalog.steer(control(route.snapshot()));floor.update()},
    snapshot:()=>({active:floor.active,mode,last,route:route.snapshot(),catalog:catalog.snapshot(),audio:floor.snapshot(),revision})}
}

export function guide({walker,wish,wings,camera,scene,annex,room,running,enter,reduced,...options}){
  const route=createRoute({body:walker})
  const catalog=createCatalog({asking:wish,photos:wings.vault,descent:wings.bank,camera,scene})
  const floor=createFloor(options)
  const tour=visit({route,catalog,floor,room,display:message=>ui.say(message)})
  const ui=panel({tour,floor,route,annex,running,enter,reduced,scene,camera,room,wish})
  return {get active(){return floor.active},end:ui.end,before:tour.before,
    after(dt){floor.rendered();if(floor.active){tour.after(dt);ui.update()}},
    snapshot:()=>({...tour.snapshot(),live:ui.live()})}
}
