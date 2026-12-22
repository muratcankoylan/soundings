import {doors as plaques} from './guide-doors.js'
import {landmarks,survey,facingSign} from './guide-map.js'
import {rooms} from './guide-intent.js'

// Each thread starts with something a visitor can find, then crosses to a
// different source. The timings are transcript times. Sources in PAPER.md.
const stories={
  shadow:[
    'There are two ways to find the person behind the camera. Look in Aldrin’s visor, then down at the long shadow in the second contact print.',
    'The prints are three frame numbers apart. The photographer appears in both, even though he’s the one holding the camera.',
    'The voices in this room are talking about a different shadow. The lunar module was still descending when the crew spotted it.'
  ],
  alarm:[
    'Eagle is coming down when a number comes up, 1202. The page has the crew saying it twice, then asking Houston for a reading. They need to know whether to keep flying.',
    'Find the two lines on printed page 312. The crew asks for a reading. Five seconds later Houston gives them the go to continue.',
    'Now look further up the page. The number appears 23 seconds before that reply. Reading from the first mention and reading from the request give two different waits.',
    'Those gaps measure time between printed lines. Anyone listening on a headset could have heard another conversation in between. The wall has 52 channels.'
  ],
  descent:[
    'Thirty-four tapes on these rails sound like one sentence. Walk along and the voice stays. The paper shows what a machine wrote for each tape.',
    'For one tape the machine wrote “Raja week copy”. For another it wrote “our personal car”. By sound, both match the same remark about Earth.',
    'Ten of those tapes have no machine words at all. Someone who searches for the word “Earth” will never find them.',
    'At the far end, one stretch of tape plays uncut. The page puts six seconds between the window and “Program alarm.” Two short lines about DELTA-H sit in between.'
  ],
  photo:[
    'The photographer’s shadow draws your eye in 5930. Look all the way to the right and there’s a tiny piece of gold.',
    'The closest image in DINOv2 is 5941. Searching with the catalogue title in SigLIP 2 brings back 5502. Neither search gets us to the next exposure.',
    'Advance one frame. In 5931 the lunar module comes into view. Find the landing gear, then look back at that scrap of gold.',
    'The ground gives us a way to check. We found 41 points in common between those scans. Line them up and you can follow the surface across the join.'
  ],
  earth:[
    'One channel has a line about Earth in the front window. Another has a gap where the machine caption should be. Both tapes have sound.',
    'Listen for the word “window” in both. The recordings start 32 milliseconds apart on the tape clocks, but the clocks themselves can be off by seconds.',
    'To test the match, six frequency bands set the timing. The other six still line up. A relay could explain why two channels carry the same voice.',
    'Of 96 recordings long enough to check, 34 passed the sound test. Ten of those had no machine captions. Searching just the words would have missed them.'
  ],
  cabin:[
    'The catalogue names Armstrong in 5291 and Aldrin in 5393. There’s a third picture, 5396, where it leaves the crew member unnamed.',
    'There’s a second copy of 5396 in The Descent. It hangs above the radio tapes. Hearing a voice there still wouldn’t tell us whose face we’re looking at.'
  ],
  crew:[
    'Look at the men watching the landing in Houston. The catalogue identifies Apollo 12 astronauts in S69-39600. The next crew had a view of this landing from the ground.',
    'That same photograph hangs above the tapes in The Descent. You can check the frame number on both copies.',
    'A headset looks like a clue. The photograph can’t tell us which channel anyone had selected. The tapes let us hear a few of the possibilities.'
  ],
  step:[
    'The same three seconds run through dial after dial. Step sideways and another recorder has them, sometimes clearly and sometimes under a lot of hiss.',
    'The paper over the red dial gives two lines the same second. On the tape there’s a long quiet stretch between them.',
    'The small prints beside the red dial are separate exposures. Nobody knows the time of any of them, so they can’t settle the second either.'
  ]
}
const trails={
  shadow:['show_visor','show_shadow','go_shadow'],
  alarm:['show_houston','go_descent','request','reply'],
  descent:['earth','see_alarmMonitor','go_alarm'],
  photo:['show_image','show_title','show_next','go_overlap'],
  earth:['show_earthrise','earth','echo'],
  step:['go_step','show_footprint'],
  cabin:['show_crew','show_houston','go_descent'],
  crew:['show_houston','show_controllers','go_descent']
}
const contextStory=(room,kind,cue)=>{
  if(['image','title','next','overlap'].includes(kind)||room===rooms.overlap)return 'photo'
  if(kind==='crew')return 'cabin'
  if(['houston','controllers'].includes(kind))return 'crew'
  if(room===rooms.step||kind==='footprint'||kind==='first_steps')return 'step'
  if(room===rooms.tapes||['earth','echo'].includes(cue)||['home','earth','earthrise','window'].includes(kind))return 'earth'
  if(room===rooms.photographs)return 'photo'
  if(room===rooms.shadow&&!cue)return 'shadow'
  if(room===rooms.descent&&!cue)return 'descent'
  return 'alarm'
}
const opposite={left:'right',right:'left',ahead:'behind',behind:'ahead'}
const prefix={left:'On your left',right:'On your right',ahead:'Ahead of you',behind:'Behind you'}
const orient=(name,side)=>prefix[side]+', you’ll find '+name+'.'
const studies=[rooms.alarm,rooms.tapes,rooms.overlap,'Investigations']
const doors={photographs:'doorPhotos',step:'doorStep',descent:'doorDescent',
  alarm:'doorLab',tapes:'doorLab',overlap:'doorLab'}
const exits={[rooms.photographs]:'fromPhotos',[rooms.step]:'fromStep',[rooms.descent]:'fromDescent'}
const studiesByName={alarm:'timeline',tapes:'waveforms',overlap:'panorama'}

function bearing({x,z,yaw},point){
  const dx=point.x-x,dz=point.z-z
  const right=Math.cos(yaw)*dx-Math.sin(yaw)*dz
  const forward=-Math.sin(yaw)*dx-Math.cos(yaw)*dz
  return Math.abs(right)>Math.abs(forward)?(right>0?'right':'left'):(forward>0?'ahead':'behind')
}

// Keep a subject across a head turn. A new room or a direct question
// about the current view establishes a new subject. Nothing is persisted.
export function story({room,pose,read}){
  const seen=new Map()
  let subject,trail,mark,lastSide,previous
  const here=()=>survey({...pose(),room:room()})
  function clear(){
    subject=mark=lastSide=previous=null
  }
  function line(key,lines,end){
    const i=seen.get(key)??0
    if(i>=lines.length)return end
    seen.set(key,i+1)
    return lines[i]
  }
  function remember(data){
    subject={...data,room:room()}
  }
  function target(side){
    const id=side==='there'?(subject?.room===room()?subject.id??subject.near:null):here()[side]
    return id&&landmarks[id]?id:null
  }
  function indicate(id,destination=subject?.id===id?subject.destination:null){
    mark={id,seconds:8,room:room()}
    remember({id,destination})
  }
  function way(dest){
    const start=room()
    if(start===rooms[dest]){
      clear()
      return 'We’re already in '+start+'. '+notice()
    }
    const inside=studies.includes(start)
    const study=studiesByName[dest]
    const id=start===rooms.shadow?doors[dest]:exits[start]??
      (start==='Investigations'?(study?'passageIn':'passageOut'):study??'fromLab')
    const gate=landmarks[id]
    if(!gate)return 'The four wings meet in Shadow.'
    indicate(id,dest)
    const side=bearing(pose(),gate)
    lastSide=side
    const first=orient(gate.name,side)
    if(dest==='shadow'||gate.room===rooms[dest])return first
    const through=start===rooms.shadow||inside?'':' Cross Shadow to '+landmarks[doors[dest]].name+'.'
    const end=study?' Inside Investigations, '+rooms[dest]+' is '+({tapes:'on the left',overlap:'on the right',alarm:'straight ahead'})[dest]+' as you enter.':''
    return first+through+(inside&&!study?' From Shadow, look for '+landmarks[doors[dest]].name+'.':'')+end
  }
  function notice(){
    const view=here()
    const options=(room()===rooms.shadow?['portrait','prints','papers','screen','deck']:[])
      .concat(view.ahead,view.left,view.right,view.behind).filter(id=>landmarks[id])
    const id=options.find(k=>!seen.has(k))??options.find(k=>seen.get(k)<landmarks[k].facts.length)
    if(!id)return topic(contextStory(room()))
    return place(id,bearing(pose(),landmarks[id]))
  }
  function place(id,side){
    const point=landmarks[id]
    if(!point)return 'I can’t place an exhibit in that direction from here.'
    if(side)lastSide=side
    indicate(id)
    const fact=line(id,point.facts,'')
    if(!side)return fact||'We’re looking toward '+point.name+'.'
    return [orient(point.name,side),fact].filter(Boolean).join(' ')
  }
  function topic(key,keep=false){
    remember({key,id:keep?target('there'):null,destination:keep?subject?.destination:null})
    const end={shadow:'The two contact prints sit below the portrait in Shadow.',
      photo:'The two frames are on the alignment table in Beyond the photograph.',
      alarm:'You can hear the request and reply separately at the timeline.',
      descent:'The long tape is under the big photograph of Earth.',
      earth:'Both recordings are at The missing voice.',crew:'The second copy is in The Descent.',
      cabin:'The identification comes from the catalogue entry for each print.',
      step:'Both lines are printed over the red dial in The First Step.'}
    const words=line('story/'+key,stories[key],end[key])
    if(words===previous)return 'That’s the last detail I can verify in this thread.'
    previous=words
    return words
  }
  function identify(hit,near,side){
    mark=null
    remember({hit,near,more:hit.more})
    lastSide=side
    return [hit.name,hit.detail].filter(Boolean).join(' · ')
  }
  function examine(side,photoOnly=false){
    const gate=side==='ahead'&&target(side)
    if(!photoOnly&&gate&&facingSign(gate,pose())){
      const {name,detail}=plaques[gate]
      indicate(gate)
      return name+' · '+detail.replace(/ +/g,' ')+'. '+line(gate,landmarks[gate].facts,'')
    }
    const hit=read(room(),side)
    if(hit&&(!photoOnly||hit.kind==='photo')){
      return identify(hit,target(side),side)
    }
    if(photoOnly)return 'I can’t pick out a print on that side. Face it and ask “What am I looking at?”'
    const id=target(side)
    if(side==='ahead'&&id){
      const eye=pose(),p=landmarks[id]
      const tilt=Math.atan2(p.y-(eye.y??1.64),Math.hypot(p.x-eye.x,p.z-eye.z))
      if(Math.abs(tilt-(eye.pitch??0))>.5){
        clear()
        return 'I can’t identify a label there. Look '+(tilt>eye.pitch?'up':'down')+' toward '+p.name+'.'
      }
    }
    return place(id,side)
  }
  function describe(action,{kind,cue}){
    const key=contextStory(room(),kind,cue)
    if(action.startsWith('way_'))return way(action.slice(4))
    if(action==='notice')return notice()
    if(action==='layout')return 'Shadow is the crossroads. Its four doors lead to The Descent, The Photographs, The First Step and Investigations. The last room connects the alarm timeline, the missing voice and the overlapping photographs. The big photograph beside the screen opens too. Walk into it, and you stand where it was taken.'
    if(action==='survey'){
      const look=here()
      const listing=['ahead','left','right','behind'].filter(k=>look[k]).map(k=>prefix[k]+' — '+landmarks[look[k]].name)
      return 'We’re in '+room()+'. '+listing.join('. ')+'.'
    }
    if(action.startsWith('look_')){
      const side=action.slice(5)
      return side==='ahead'?examine(side):place(target(side),side)
    }
    if(action==='other_side'){
      const point=landmarks[target('there')]
      const side=opposite[point?bearing(pose(),point):lastSide]??'behind'
      return place(target(side),side)
    }
    if(action.startsWith('print_'))return examine(action.slice(6),true)
    if(action==='inspect')return examine('ahead')
    if(action==='more'&&subject?.room===room()){
      if(subject.key)return topic(subject.key,true)
      if(subject.more){
        const detail=subject.more
        subject.more=null
        return detail
      }
      if(subject.hit)return subject.near?place(subject.near):topic(key)
      if(subject.id&&(seen.get(subject.id)??0)<landmarks[subject.id].facts.length)return place(subject.id)
      if(subject.id){
        const stop=landmarks[subject.id].stop
        return topic(({step:'step',photographs:'photo',overlap:'photo',tapes:'earth',descent:'descent',alarm:'alarm'})[stop]??key,true)
      }
    }
    return topic(action.endsWith('_story')?action.split('_')[0]:key)
  }
  function advance(start,ctx){
    if(start||!trail){
      const key=subject?.key??(room()===rooms.shadow&&!ctx.kind?'alarm':contextStory(room(),ctx.kind,ctx.cue))
      trail=trails[key].slice()
    }
    return trail.shift()
  }
  return {here,place,target,indicate,identify,describe,advance,clear,
    photo:()=>subject?.hit?.kind==='photo'?subject.hit.id:null,
    destination:()=>subject?.destination??null,
    selection:()=>subject?.id??null,marker:()=>mark&&landmarks[mark.id],
    update(dt){
      if(mark&&(room()!==mark.room||(mark.seconds-=dt)<=0))mark=null
      if(subject&&subject.room!==room())clear()
    },
    end(){clear();trail=null;seen.clear()}}
}
