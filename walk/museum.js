import * as T from 'three'
import {audio as createAudio} from './lab/audio.js'
import {seconds} from './lab/seconds.js'
import {missing} from './lab/missing.js'
import {panorama} from './lab/panorama.js'
import {checked,fields,architecture,floorAt,clamp} from './lab/stage.js'
import {investigate} from './lab/investigate.js'
import {pathRecord} from './lab/trail.js'

import {passage} from './passage.js'
import {galleryNames as names} from './guide-doors.js'
import {thread} from './thread.js'
import {returnWall} from './return.js'
import {example} from './example.js'

const el=id=>document.getElementById(id)
const clock=()=>performance.now()/1000
const origin=24.6, threshold=7.26, landing=13.52, clearance=1.26
const inGallery=p=>p.z>landing
const inPassage=p=>p.z>threshold&&Math.abs(p.x)<=clearance

// Use the same substeps as the four existing rooms. Retain tangential movement
// against both jambs. Only Shadow can open into the passage from the south.
export function boundary(constrain){
  return (p,last)=>{
    if(inGallery(last)){
      p.x=clamp(p.x,-18.53,18.53)
      p.z=Math.min(p.z,origin-1.53)
      // Between the jambs one walks on into the passage. Beside them the wall
      // begins a quarter of a metre before its face, as in the other rooms.
      if(Math.abs(p.x)>clearance&&p.z<landing+.26){
        if(last.z<landing+.26&&Math.abs(last.x)<=clearance)p.x=clamp(p.x,-clearance,clearance)
        else p.z=landing+.26
      }
    }else if(inPassage(last)){
      p.x=clamp(p.x,-clearance,clearance)
    }else{
      const desired=p.z
      constrain(p,last)
      if(last.z<=threshold&&last.z>7&&desired>threshold&&Math.abs(p.x)<=clearance)p.z=desired
    }
  }
}

// What is typed into a field stays in it. On many keyboards the minus sits where
// others have the slash.
export const typing=target=>!!target?.closest?.('input:not([type=checkbox]),textarea,select')

export async function museum(scene,view,wings,media,{rest,enter,reset,interrupt,running,speak=()=>false}){
  const guide=el('guide'),sheet=el('evidence'),input=el('question')
  const baseline=new URLSearchParams(location.search).has('control')
  const seed=location.hash.slice(1)
  const audio=createAudio()
  const foyer=new T.Group()
  foyer.position.z=origin;foyer.rotation.y=Math.PI
  const catalog=await checked('./lab/data.json','dbbd9a0aa89e8ac42ace6c4e5308a998771b224f45980f15a8f594b63500fcde')
  const index=JSON.parse(new TextDecoder().decode(catalog))
  const trail=pathRecord(seed==='example'?example:seed,index.atlas.previous)
  const kit=await architecture(foyer,index.hashes,media.surfaces)
  const marks=passage(scene,kit,wings.vault.drawContact).userData.marks
  const pages=returnWall(foyer,kit,media)
  foyer.name='Investigations'
  scene.add(foyer)
  wings.enclose?.(foyer.name,foyer)
  let guiding=false
  const instruments={
    time:seconds(kit.groups.time,kit,index.time,audio,baseline),
    voice:missing(kit.groups.voice,kit,index.voice,audio,baseline),
    photo:await panorama(kit.groups.photo,kit,index,baseline)}
  const carried=thread(index,kit.groups.voice,wings)
  for(const inst of Object.values(instruments))inst.update(0,8,0,false)
  // A scene can borrow the hall, its passage and the comparison deck. The wall
  // then shows what the scene asks for, and the visitor's steps run no tape.
  // The answer stays sealed only for somebody who walks with the companion,
  // and only until it has sounded once or somebody has asked for it.
  const clips=new Map([...index.time.channels.flatMap(c=>c.clips),...index.voice.rows].map(c=>[c.id,c]))
  const desks=index.time.focus.map(code=>index.time.channels.find(c=>c.code===code))
  const accompanied=()=>!baseline&&!el('alone').checked
  let borrowed='',sealed=accompanied(),armed=false
  const stage={
    marks,
    get free(){return armed&&!guiding&&!route&&!trail.playing&&!trail.recording},
    // Nobody talks about two photographs that are still on their way.
    get there(){return instruments.photo.status.there!==false},
    get clock(){return audio.clock},get heard(){return instruments.time.status.t},
    get met(){return audio.time==null?null:audio.time-index.time.start},
    open(study='time'){
      if(borrowed)stage.close()
      borrowed=study;audio.stop();instruments[study].reset();instruments[study].stage({})
    },
    close(){
      if(!borrowed)return
      const inst=instruments[borrowed]
      audio.stop();inst.stage(null)
      // Once the story has been told, the tapes wait at the end of the wall.
      inst.reset(borrowed==='time'&&!sealed?26:0)
      borrowed=''
      inst.update(0,8,0,false)
    },
    show(state){if(borrowed)instruments[borrowed].stage(state)},
    // Put a study in its place at once, before it is next drawn.
    settle(){if(borrowed)instruments[borrowed].update(0,8,0,false)},
    // How far the next frame has come out from behind the edge.
    get reveal(){return instruments.photo.status.f??0},
    cue:(name,list,options)=>audio.ready?audio.cue(name,list.map(v=>({...v,c:clips.get(v.id)})),options):null,
    load:ids=>ids.map(id=>audio.get(clips.get(id))),
    run(from,to,focus){if(audio.ready)void audio.run(desks,index.time.start+from,index.time.start+to,focus)},
    mix:x=>audio.mix(-x),stop:audio.stop,
    get playing(){return audio.current??null},clip:id=>clips.get(id),
    seal(value){sealed=value&&accompanied()},get sealed(){return sealed},
    page:pages.mark,
    // A print brought from The Photographs has the table to itself, on the way
    // there and for as long as it lies on it.
    get carrying(){return carried.carried!=null||instruments.photo.status.comparison!=null}
  }
  // The old walk fragments and plate sightlines use exhibit-local metres.
  // A pose carries no renderer, world, or separate movement controller.
  const camera={position:new T.Vector3(),rotation:new T.Euler(0,0,0,'YXZ'),zoom:1,
    updateProjectionMatrix(){view.zoom=this.zoom;view.updateProjectionMatrix()}}
  function apply(){
    view.position.set(-camera.position.x,1.64,origin-camera.position.z)
    view.rotation.set(camera.rotation.x,camera.rotation.y+Math.PI,0,'YXZ')
  }
  if(Object.hasOwn(fields,seed)){
    camera.position.set(fields[seed]+(seed==='voice'?-3.6:0),1.64,10.35)
    camera.rotation.x=.096
    apply()
  }else if(trail.playing){trail.advance(0,camera);apply()}
  let loc='',held,local,prior,quiet=false,tip='',tipEnds=0
  let arrived=false,route=null,leg=0,age=0,visited=[],askRoute=false
  const touch=matchMedia('(pointer: coarse)').matches
  function message(text,seconds=3){tip=text;tipEnds=clock()+seconds}
  function ask(q){
    const handle=!!loc||askRoute
    askRoute=false
    if(!handle)return false
    route=investigate(q,index,visited)
    leg=age=0;arrived=false
    message(route.answer,Math.max(6,route.answer.length*.055))
    return true
  }
  let ledger
  async function source(){
    if(!held&&!local)return
    const state={...(held||local)},extra=route?.stops[leg]
    sheet.hidden=false
    sheet.textContent='SOURCE NOTE   /   I or Escape to return\n\n'+state.evidence+
      (extra?'\n\nINVESTIGATION   /   '+extra.label+'\n'+route.answer+'\n'+extra.why:'')+'\n'
    const related=state.name==='voice'?['sound','Compare the waveforms']:
      state.name==='time'?['clock','Read the held second']:
      state.picked!=null||state.cell!=null?['access','Compare photo pairs']:['overlap','See the overlap']
    for(const [id,label] of [related,['museum','Floor plan']]){
      const link=document.createElement('a')
      link.href='/paper/#'+id
      link.target='_blank'
      link.rel='noopener'
      link.textContent=label+' ↗'
      sheet.append(id===related[0]?'\nInfographics   ':'   ·   ',link)
    }
    sheet.append('\n')
    sheet.scrollTop=0
    const marker=sheet.textContent
    try{
      ledger??=await fetch('./lab/sources.json').then(r=>r.json())
      if(sheet.hidden||sheet.textContent!==marker)return
      const ids=new Set([...state.ids,...(extra?.ids||[])])
      for(const id of ids){
        const item=ledger[id]
        if(!item)continue
        const a=document.createElement('a');a.textContent=id;a.target='_blank';a.rel='noreferrer'
        if(item.source.startsWith('https://'))a.href=item.source
        sheet.append('\n',a,'   '+(item.channel||item.credit||'NASA'))
      }
      if(state.name==='photo'&&(state.picked!=null||state.cell!=null)){
        for(const id of state.ids){
          const ix=index.atlas.shelves.findIndex(r=>r.id===id)
          if(ix<0)continue
          const a=document.createElement('a')
          a.textContent='Scan   '+index.atlas.cells[ix][0];a.href='./lab/scan/'+ix+'.jpg';a.target='_blank'
          sheet.append('\n',a)
        }
      }else if(state.name==='photo')for(const [url,r] of [['./lab/a.jpg',index.photo.a],['./lab/b.jpg',index.photo.b]]){
        const a=document.createElement('a');a.textContent='Original scan   '+r.frame;a.href=url;a.target='_blank';sheet.append('\n',a)
      }
      sheet.append('\n\n/  Ask a question     R  Begin or finish recording a walk\nW A S D  Move     Drag  Turn     Space  Inspect     Shift  Hurry')
    }catch{sheet.append('\nSource ledger unavailable.')}
  }

  function finish(){
    const hash=trail.finish()
    if(!hash){message('Walk a little longer before finishing.');return}
    history.replaceState(null,'','#'+hash)
    message('This address now contains your route. Copy it to retrace your walk.',6)
  }
  addEventListener('keydown',e=>{
    if(e.repeat||e.ctrlKey||e.metaKey||e.altKey||typing(e.target))return
    if(!running()){
      if(e.code==='KeyI'&&!sheet.hidden){e.preventDefault();enter()}
      return
    }
    // Many keyboards type a slash with Shift and 7.
    if(e.code==='Slash'||e.key==='/'){
      e.preventDefault()
      // The photographs answer in their own room, without stopping the walk.
      if(!loc&&speak())return
      rest();askRoute=true;input.focus();return
    }
    if(e.code==='KeyX'){route=null;tipEnds=0;visited=[];arrived=false}
    if(!held&&!local)return
    if(e.code==='KeyI'){e.preventDefault();rest();source()}
    if(held&&e.code==='KeyR'){
      if(trail.playing){trail.end();reset();audio.stop();return}
      if(trail.recording)finish()
      else{trail.begin();message('Recording this gallery walk. Press R again to finish.')}
    }
  },true)
  const listens={Guidance:[9.4,14.8],Flight:[6.9,11.1],CAPCOM:[20.1,25.96],Relay:[17.6,25.96]}
  function proximity(to){
    if(!to)return false
    const {x,z}=camera.position
    return Math.hypot(fields[to.room]+to.x-x,to.z-z)<(to.room==='photo'?.44:.71)
  }
  function direction(s,dt){
    const {x,z}=camera.position
    let hint=s.hint, line=s.line
    const to=route?.stops[leg]
    if(to){
      const dx=fields[to.room]+to.x-x,dz=to.z-z
      const near=proximity(to)
      age=near?age+dt:0
      const relative=dx*Math.cos(camera.rotation.y)-dz*Math.sin(camera.rotation.y)
      const depth=dx*Math.sin(camera.rotation.y)+dz*Math.cos(camera.rotation.y)
      const arrow=Math.abs(relative)>Math.abs(depth)?(relative<0?'←':'→'):(depth>0?'↓':'↑')
      hint=(leg+1)+' / '+route.stops.length+'    '+to.label+'    '+(near?'HERE':arrow+'   '+Math.hypot(dx,dz).toFixed(1)+' m')+'    /    X   end route'
      if(near||clock()>tipEnds)line=to.why
      const enough=to.room==='time'?arrived&&s.t>=listens[to.label][1]:age>4.36
      if(near&&enough){
        arrived=false
        visited.push(to.label);leg++;age=0
        if(leg===route.stops.length)message('End of this route. Ask “what else?” to follow another source.',5)
      }
    }
    if(clock()<tipEnds)line=tip
    if(route?.muted)hint+='   ·   audio off    X  restore'
    if(!audio.ready&&s.name!=='photo'&&!to&&!touch)line+='  Move to enable audio.'
    if(audio.failures.size)line='One or more cuts unavailable. Missing sound is left blank.'
    if(trail.playing)hint=audio.ready?'RETRACING    /    R   take over':'Press Shift or touch the room to start this walk.'
    else if(trail.recording)hint='RECORDING    /    R   finish     •     '+hint
    else if(!to)hint+=innerWidth>740?'          I  where this comes from':''
    if(touch&&!to&&!trail.playing){
      hint='Left side walks   ·   Right side looks round   ·   Pause shows the sources'
      if(s.mode==='reset')line='Move forward and the tapes start.'
    }
    if(el('detail').textContent!==line)el('detail').textContent=line
    // The page folds runs of spaces, so the choices get a mark between them.
    hint=hint.replace(/\s{3,}[·•\/]\s{3,}|\s{5,}/g,' · ')
    if(el('trail').textContent!==hint)el('trail').textContent=hint
  }

  function note(text){
    guide.hidden=!text||el('unmarked').checked
    guide.classList.add('way')
    el('detail').textContent=text
    el('trail').textContent=''
  }
  function update(dt){
    let play
    if(trail.playing){
      play=trail.advance(audio.ready?dt:0,camera)
      apply()
      if(!trail.playing){reset();message('End of recorded walk.',2)}
    }else{
      camera.position.set(-view.position.x,view.position.y,origin-view.position.z)
      camera.rotation.set(view.rotation.x,view.rotation.y-Math.PI,0,'YXZ')
      camera.zoom=view.zoom
    }
    const {x,z}=camera.position
    const here=inGallery(view.position)?floorAt(x):inPassage(view.position)?'passage':''
    armed=audio.clock>0
    // Without the companion, or once the wall itself has reached the reply,
    // there is nothing left to keep from anybody.
    if(sealed&&(!accompanied()||trail.playing||instruments.time.status.t>=23))sealed=false
    marks.seal(sealed);instruments.time.seal(sealed);marks.update(dt)
    if(loc!==here){
      if(!loc&&here){interrupt();if(!route)tipEnds=0}
      if(here!=='voice')carried.mark(null)
      if(trail.recording&&!instruments[here])finish()
      // A scene carries its sound across the threshold of the hall.
      const kept=borrowed==='time'&&[loc,here].every(name=>name==='passage'||name==='time')
      if(!kept){
        audio.stop()
        if(instruments[loc])instruments[loc].reset()
        if(instruments[here])instruments[here].reset(play?.t??0)
      }
      loc=here;held=null;age=0;arrived=false
    }
    if(!here){
      const old=wings.name()
      local=carried.observe(old)
      if(local&&local!==prior)message(local.line+(touch?'':'   ·   I  source'),5)
      prior=local
      if(clock()<tipEnds)note(tip)
      else if(route?.stops[leg])note('Follow the route through Shadow, between the two banks of receivers.')
      else guide.hidden=true
      return
    }
    local=null
    const returning=Math.cos(view.rotation.y)>.6
    if(here==='passage'){
      if(borrowed==='time')instruments.time.update(-view.position.x,origin-view.position.z,dt,false,undefined,2*Math.tan(view.fov*Math.PI/360)*view.aspect/view.zoom)
      note(borrowed?'':clock()<tipEnds?tip:returning?'Shadow   ·   The First Step, The Descent and The Photographs':
        carried.alarm?'You heard this alarm in The Descent. The marks on the floor go on from there.':
        'Every mark on the floor is one second.')
      return
    }
    const muted=(guiding&&here==='time')||!!(play?.muted??route?.muted)
    const inst=instruments[here],target=route?.stops[leg]
    if(muted!==quiet&&!borrowed){audio.stop();inst.reset(inst.status.t);quiet=muted}
    if(target&&!play){
      if(!proximity(target))arrived=false
      else if(!arrived&&age>.22){
        arrived=true
        if(here==='time')inst.reset(listens[target.label][0])
        else if(here==='voice'){audio.stop();inst.reset()}
      }
    }
    let picked=play?.picked
    const offset=x-fields[here]
    if(here==='photo'&&!borrowed&&carried.carried!=null&&!play&&Math.abs(offset)<5.35&&z>=3.62&&z<7.65){
      picked=carried.take()
      message('From The Photographs   ·   '+index.atlas.cells[picked][0]+'   ·   Walk sideways to change the match.',4)
    }
    const span=2*Math.tan(view.fov*Math.PI/360)*view.aspect/view.zoom
    const look={x:camera.rotation.x,y:camera.rotation.y,eye:view.position.y}
    held=inst.update(offset,z,dt,!borrowed,play?.t,span,muted,look,picked)
    carried.mark(borrowed?null:held,muted)
    if(trail.recording&&trail.record(dt,camera,held.t,muted,held.picked))finish()
    guide.hidden=el('unmarked').checked&&!trail.recording&&!route
    guide.classList.remove('way')
    direction(held,dt)
    if(borrowed||returning&&!trail.playing&&!trail.recording&&!target){
      guide.hidden=true
    }
  }
  return {init:audio.init,update,ask,hint:message,
    inspect(ray,centre,probe=false){
      if(loc==='time')return instruments.time.inspect(ray)
      if(loc==='photo')return instruments.photo.inspect(ray)
      if(loc==='voice'&&!borrowed&&(probe||centre&&held?.inspect)){
        // A scan can label any visible trace. Spoken answers stay with the
        // centre trace isolated by the listening instrument, even on a turn.
        const hit=instruments.voice.inspect(ray)
        if(probe||hit?.row.id===held.inspect)return hit
        const row=index.voice.rows.find(r=>r.id===held.inspect)
        if(row)return {kind:'tape',row}
      }
      return null
    },
    // Mark the request and reply on the wall while the guide plays one of them.
    guide(value){if(guiding!==value){guiding=value;audio.stop();instruments.time.mark(value)}},
    // Out to the Moon from the middle of the hall. Nothing in here goes on without the visitor.
    leave(){
      if(trail.recording)finish()
      trail.end();audio.stop();instruments[loc]?.reset()
      loc='';held=local=null;guide.hidden=true
    },
    pause(){guide.hidden=true;if(touch&&(held||local))source()},
    resume(){sheet.hidden=true;askRoute=false},
    get active(){return !!loc},get name(){return names[loc]},get replay(){return trail.playing},
    // The guide can hold the comparison deck without requesting silence.
    get silenceMusic(){
      return !!(loc&&(borrowed||audio.current||loc!=='passage'&&(route?.muted||(trail.playing&&quiet))))
    },
    // For the companion's scenes. See call.js.
    stage,
    snapshot:()=>({loc,...held,sealed,borrowed,marks:marks.levels().map(v=>+v.toFixed(2)),audio:audio.key,scheduled:audio.count,events:audio.events,
      failed:[...audio.failures],ready:audio.ready,route,leg,visited,baseline,carried:carried.carried,pinned:carried.tape,alarm:carried.alarm,
      replay:trail.playing,recording:trail.recording})}
}
