// What a visitor can do outside, and the few words that go with it. One key acts
// on whatever is nearest. Two keys turn the mission clock, and the light, the
// crew's footprints and everything they set up follow it.
import {createViews} from './views.js'
import {createRadio,unfold} from './radio.js'
import {createHelmet} from './sound.js'
import {createMagazine,raise,square} from './magazine.js'
import {createWords} from './words.js'
import {createLabels,short} from './labels.js'
import {createDrum} from './drum.js'
import {createSeek,answers,side} from './seek.js'
import {createList,createPage} from './checklist.js'
import {hours,kept,desks} from './hours.js'
import {poses,nearest} from './poses.js'
import {print,smooth,clamp,LIFTOFF} from './frame.js'

const LIGHT=299792.458 // kilometres a second
// Who speaks, by the code that NASA's transcript prints: see voices.js.
const NAMES={A:'Neil Armstrong',B:'Buzz Aldrin',H:'Houston',P:'President Nixon',C:'Houston, among themselves'}
// "Can we have one jump?" is heard in the control room at 111:24:39 and 111:25:00.
// Nobody passed it on.
const WISH=[401079,401240]

export function createScenes({T,renderer,world,gait,eye,kit}){
  const {el,record,issue}=kit
  const words=createWords({el,plain:()=>el('unmarked').checked})
  const views=createViews({T,parent:world.bare,matter:world.matter,ground:world.ground,poses,photo:kit.photo,reduced:kit.reduced,say:(line)=>words.say({title:'Photograph',line},3),
    onMatch(pose,first,entered){
      const row=kit.title(pose.id)
      words.say({title:pose.id.toUpperCase(),source:[row.note,'teal cast of the scan taken out'].filter(Boolean).join(' · '),line:row.label+(entered?'. You are standing where it was taken.':'. Your eye is where the lens was. Drag to draw the photograph across the ground.')},3,9)
      record('outside/match',pose.id);if(first)found.add(pose.id)
      tick('match',found.size)
    }})
  const magazine=createMagazine({T,renderer,world,quality:kit.quality,storage:kit.storage,record})
  const labels=createLabels({T,world,eye,words,record})
  const drum=createDrum({T,parent:world.bare,part:()=>world.part('seismometer'),ground:world.ground,reduced:kit.reduced})
  const seek=createSeek({T,parent:world.bare,film:world.film,reduced:kit.reduced})
  // What there is to do, on the cuff of the left glove. Nobody has to do it.
  const list=createList({storage:kit.storage,of:{match:poses.length},record}),cloth=createPage({T,list,keys:!kit.device?.coarse})
  const east=world.ground.craters?.find(c=>c.name==='Little West')
  let cuff=false,shown=0
  function tick(id,v){if(list.mark(id,v))words.say(at('Ticked off on your cuff'+(kit.device?.coarse?'.':'. Q shows it.'),'Your list',''),1,4)}
  const found=new Set(),seenHours=new Set(),forward=new T.Vector3(),toEarth=new T.Vector3()
  let clock=world.clock,told=clock,goal=null,from=0,turned=0,out=false,since=0,walked=0,call=null,calls=0,busy=false,up=0
  let helmet=null,radio=null,hinted='',spoken='',wish=0,last=null,hint=0,wind=null,word=0

  function listen(){
    const sound=kit.sound?.()
    if(!sound||helmet)return
    helmet=createHelmet(sound.ctx)
    const tape=kit.tape(()=>({context:sound.ctx,bus:helmet.bus}))
    radio=createRadio({...tape,desks,kept,table:unfold(),record,issue})
  }
  const at=(line,title='Tranquility Base',source=print(clock)+' mission time')=>({title,source,line})
  function set(t){
    clock=t
    // The second hand is enough for light and footprints.
    if(Math.floor(t)!==Math.floor(told)||goal!==null){told=t;world.time(t)}
    words.hour(t)
  }
  // The next or the last of the hours that have something to show.
  function turn(step){
    const list=hours.map(h=>h.t),i=step>0?list.findIndex(t=>t>clock+5):list.findLastIndex(t=>t<(goal??clock)-5)
    const h=hours[step>0&&goal!==null?hours.findIndex(q=>q.t>goal+5):i]
    if(h)show(h)
  }
  function show(h){
    seenHours.add(h.id)
    if(h.t>LIFTOFF-600)tick('liftoff')
    from=clock;goal=h.t;turned=0;radio?.moved();call=null
    words.say({title:h.title,source:print(h.t)+' mission time',line:h.line},3,5+.06*h.line.length)
    record('outside/hour',print(h.t))
  }
  function facing(){eye.getWorldDirection(forward);toEarth.copy(world.sky.earth).normalize();return forward.dot(toEarth)>.992}
  // Where something stands, as seen by the visitor: metres, and how far to turn
  // in radians, to the right first. Null while it is not there.
  function where(id){
    for(const p of world.parts)for(const s of p.spots??[]){
      if(s.id!==id||s.from!==undefined&&clock<s.from||s.until!==undefined&&clock>=s.until)continue
      const g=gait.state,x=s.x-g.x,z=s.z-g.z;eye.getWorldDirection(forward)
      let turn=Math.atan2(x,-z)-Math.atan2(forward.x,-forward.z)
      turn=Math.atan2(Math.sin(turn),Math.cos(turn))
      return {metres:Math.hypot(x,z),turn}
    }
    return null
  }
  // What a voice at home can know and do. It is told ids from lists that both
  // sides have, never a sentence.
  const place={
    // Seconds for one way to the Earth.
    get way(){return (world.sky.now?.distance??392000)/LIGHT},
    look:()=>({hour:hours.findLast(h=>h.t<=(goal??clock)+5)?.id??null,clock:Math.round(clock),near:labels.on?.id??null,match:views.match?views.near?.pose.id??null:null,
      metres:Math.round(Math.hypot(gait.state.x,gait.state.z)),holding:!!world.part('throw')?.held,done:list.done}),
    where,
    // Turns the clock to one of the hours. False when there is none of that name.
    turn(id){const h=hours.find(h=>h.id===id);if(!h)return false;show(h);return true},
    step:n=>turn(n),
    // Asks the photographs for a word, as the typed line does.
    find,
    list:()=>list.sentence(),
    // A line in the place where all words outside stand.
    say:(line,{title='Your companion',source=place.way.toFixed(1)+' s away',hold}={})=>words.say({title,source,line},3,hold),
    // An original tape is speaking. Nobody talks over it.
    get tape(){return !!radio?.heard?.playing},
    // The helmet's loudspeaker, once there is sound at all.
    get bus(){return helmet?.bus??null}
  }
  // One word goes to all photographs of the archive. Those that were taken out
  // here answer from where their camera stood.
  const ask=()=>kit.ask?.(text=>void find(text),'a word for the photographs: shadow, loneliness, flag…')??false
  async function find(text){
    const mine=++word
    if(!text)return seek.clear()
    const r=await kit.seek(text).catch(()=>null)
    if(mine!==word||!out||!r)return
    if(r.sorry){seek.clear();return void words.say(at(r.sorry,'The photographs',''),3)}
    const list=answers(views.places,r),title='“'+r.heard+'”'
    record('outside/word',list.length)
    if(!list.length){seek.clear();return void words.say(at('None of the photographs that have a place out here shows it. '+(r.all?r.all+' in the museum '+(r.all===1?'does.':'do.'):'None in the museum is sure either.'),title,'1,361 photographs were asked'),3)}
    seek.show(list,r.draw);tick('word')
    const g=gait.state,[x,z]=list.map(a=>[a.place.pin[0]-g.x,a.place.pin[2]-g.z]).sort((a,b)=>Math.hypot(...a)-Math.hypot(...b))[0]
    eye.getWorldDirection(forward);let turn=Math.atan2(x,-z)-Math.atan2(forward.x,-forward.z);turn=Math.atan2(Math.sin(turn),Math.cos(turn))
    const metres=Math.max(1,Math.round(Math.hypot(x,z))),one=list.length===1
    words.say(at(`${one?'One photograph that was taken out here answers. It stands':list.length+' photographs that were taken out here answer. The nearest stands'} ${metres} ${metres===1?'metre':'metres'} away, ${side(turn)}. `+
      (r.feeling?'No picture can prove a feeling, so they tremble.':list.at(-1).chance<.9?'The ones that tremble are not sure.':''),title,'1,361 photographs were asked'),3)
  }
  // What the act key would do now, best first.
  function choice(){
    if(cuff)return ['Lower your arm',()=>{cuff=false}]
    if(views.match)return ['Step back',()=>views.act()]
    const hand=world.part('throw')
    if(hand?.held)return [kit.device?.coarse?'Throw it':'Hold to throw farther',()=>{wind??=0}]
    if(views.near&&views.close)return ['See what the camera saw from here',()=>views.act()]
    const act=labels.on?.act
    if(act)return [act.name,()=>act.run({eye,here:gait.state})]
    if(!call&&facing())return ['Call the Earth',ring]
    const stone=hand?.nearest?.(gait.state,eye)
    if(stone)return ['Pick up this stone',()=>{if(hand.take?.(stone)){words.say({title:stone.name,source:'Reconstructed · '+short(stone.source??''),line:stone.line},3);record('outside/stone',Math.round(stone.d*100))}}]
    return null
  }
  // The longer the key is held, the harder the throw.
  function loose(strength){
    wind=null;words.wind(0)
    if(world.part('throw')?.release?.({eye,here:gait.state,strength}))record('outside/throw',Math.round(strength*100))
  }
  world.part('throw')?.watch?.((what,f)=>{
    if(what==='lying'&&out&&f.length>2&&f.touches[0]?.on==='ground')words.say(at(`It flew ${Math.round(f.length)} metres in ${f.air.toFixed(1)} seconds. At home the same throw would end after ${f.home.toFixed(1)} metres.`,'Your stone','Calculated for this gravity'),2)
  })
  function ring(){
    const km=world.sky.now?.distance??392000
    call={t:0,way:km/LIGHT,km};++calls
    words.say(at(`You call. The Earth is ${Math.round(km/1000)*1000} kilometres away.`,'Calling the Earth',''),3,call.way*2+.1)
    record('outside/call',Math.round(km));tick('call')
  }
  async function shoot(){
    if(busy)return
    if(magazine.left<=0){words.say(at('The magazine is full. Your pictures are on the page behind Escape.','Your camera'),3);return}
    busy=true;words.flash();world.part('hands')?.click?.();helmet?.step({impact:.12})
    try{
      const shot=await magazine.take(eye)
      if(!shot)return
      tick('picture',magazine.shots.length)
      const mate=nearest(poses,shot),n=magazine.shots.length
      words.say(at(mate?`Picture ${n} of 12. The crew stood ${mate.metres<1.5?'right here':mate.metres.toFixed(0)+' metres away'} for ${mate.pose.id.toUpperCase()}.`:`Picture ${n} of 12.`,'Your camera'),3)
    }catch{issue('The picture could not be taken.')}
    finally{busy=false}
  }
  function look(){
    if(views.match)return
    // Without hands to show it on, the list is read out.
    if(!world.part('hands')?.cuff)return void words.say(at(list.sentence(),'Your list',''),3)
    cuff=!cuff;record('outside/cuff',cuff?'up':'down')
  }
  function key(code){
    if(code==='BracketLeft')turn(-1)
    else if(code==='BracketRight')turn(1)
    else if(code==='KeyQ')look()
    else if(up>.8)shoot()
    else choice()?.[1]()
  }
  function lift(code){if(code==='KeyE'&&wind!==null)loose(clamp(.2+wind*.8,0,1))}
  // The same on glass, or for a mouse that is free. A tap cannot be held.
  for(const [id,code] of [['earlier','BracketLeft'],['later','BracketRight'],['act','KeyE'],['cuff','KeyQ']])
    el(id).onclick=()=>{key(code);if(wind!==null)loose(.6);renderer.domElement.focus({preventScroll:true})}
  return {
    views,magazine,words,labels,place,key,up:lift,ask,seek,
    // What the visitor did out here, as ids and numbers.
    story:()=>({matched:[...found],hours:[...seenHours],labels:[...labels.seen],calls,pictures:magazine.shots.length,...list.story()}),
    list,keys:new Set(['KeyE','KeyQ','BracketLeft','BracketRight']),
    get magnify(){return raise(eye.fov,eye.aspect)},
    get clock(){return clock},get helmet(){return helmet},get radio(){return radio},
    // The mouse, or the pad's second button, acts on the raised camera.
    tap(kind){if(up>.8)shoot();else if(kind==='pad'){choice()?.[1]();if(wind!==null)loose(.6)}},
    // A jump with the camera up releases the shutter instead.
    shutter(){if(up>.8)shoot()},
    enter(place=null){
      out=true;since=walked=0;last=null;listen();words.open(true);words.hour(clock)
      if(place)views.open(place)
      helmet?.dry(kit.plain());radio?.enable(true)
    },
    leave(){out=false;words.open(false);radio?.enable(false);helmet?.level(0);call=null;up=0;goal=null;cuff=false;wind=null;words.wind(0);++word;seek.clear()},
    step(e){
      helmet?.step(e)
      const felt=world.part('seismometer')?.group
      if(felt?.visible&&Math.hypot(e.x-felt.position.x,e.z-felt.position.z)<12)tick('quake')
    },
    // A leap has ended, so many seconds after it began.
    landed(seconds){
      if(goal===null&&clock>=WISH[0]&&clock<=WISH[1]&&wish<2){
        wish=2;list.mark('wish');record('outside/wish',print(clock))
        words.say(at('That was the jump. Houston has waited for it since 1969.','One jump, please'),3,7)
      }
      tick('leap',Math.round(seconds*100)/100)
    },
    update(dt,{here,open,active}){
      words.update(dt)
      helmet?.level(active?1:0,active?0:open);helmet?.update(dt,{speed:here?.speed??0,air:!!here?.air})
      if(!active)return
      since+=dt;if(last)walked+=Math.hypot(here.x-last.x,here.z-last.z);last={x:here.x,z:here.z}
      if(goal!==null){
        turned=Math.min(1,turned+dt/(kit.reduced()?.01:1.9))
        set(from+(goal-from)*smooth(0,1,turned));if(turned>=1){goal=null;radio?.moved()}
      }else{
        // While a tape runs, the clock is the tape's. A slow computer cannot
        // pull the two apart.
        const tape=radio?.clock
        set(tape!==null&&tape!==undefined&&Math.abs(tape-clock)<40?Math.max(clock,tape):clock+dt)
      }
      radio?.update(dt,clock)
      if(radio?.heard?.playing&&radio.heard.id!==hinted){
        hinted=radio.heard.id;tick('radio')
        const r=radio.heard
        if(!r.stretch)words.say({title:'Radio, '+r.desk,source:print(r.at)+'  ±2.5 s',line:r.caption&&el('notes').checked?'A machine wrote: “'+r.caption+'”':''},2,r.seconds+1.2)
      }
      // The words come as they are spoken.
      const w=radio?.words
      if(w&&w.who+w.text!==spoken){
        spoken=w.who+w.text
        const seen=w.page||el('notes').checked
        words.say({title:NAMES[w.who],source:print(clock)+'  ±2.5 s · '+(w.page?'NASA’s transcript, page '+w.page:'a machine wrote this down'),line:seen?'“'+w.text+'”':'Talk in the control room. The crew could not hear it.'},2,2.6+.075*w.text.length)
      }
      if(clock<WISH[0]-30||clock>WISH[1]+60)wish=0
      else if(!wish&&clock>WISH[0]+28&&goal===null&&!radio?.heard?.playing){wish=1;words.say(at('Nobody passed the wish on. The crew climbed the ladder and never jumped. You are standing here. Jump.','One jump, please'),3,9)}
      views.update(dt,{x:here.x,z:here.z,yaw:here.yaw,moving:here.speed>.25||here.air})
      if(call){
        call.t+=dt
        if(call.t>call.way*2){
          words.say({title:'Your companion',source:(call.way*2).toFixed(1)+' s later',line:calls>1?'Still here.':'I’m here. I heard you '+call.way.toFixed(1)+' seconds after you called, and my answer took as long again. Nothing is faster than that.'},3,8)
          call=null
        }
      }
      // Nobody can hold their arm back for ever.
      if(wind!==null){if(!world.part('throw')?.held)wind=null;else if((wind+=dt)>1.8)loose(1);words.wind(wind===null?0:clamp(.2+wind*.8,0,1))}
      // The camera comes up. Its square is what will be on the film.
      if(here.inspecting||here.air&&here.leap||views.match)cuff=false
      up=clamp(up+(here.inspecting&&!views.match?dt:-dt)/.3,0,1)
      if(here.inspecting&&up>.4)words.hush(2)
      words.frame(up>.5?square(eye,kit.height()):0,String(magazine.left))
      drum.update(dt,here);seek.update(dt,eye.position)
      labels.update(dt,clock,!views.match&&!here.air&&goal===null&&!cuff)
      if(labels.seen.size!==shown)tick('label',shown=labels.seen.size)
      if(cuff)cloth.draw(clock)
      const hands=world.part('hands')
      hands?.cuff?.(cuff?1:0,cloth.texture);hands?.camera?.(up)
      const thrown=world.part('throw')?.best?.();if(thrown)tick('stone',Math.round(thrown*10)/10)
      if(east&&Math.hypot(here.x-east.x,here.z-east.z)<east.d/2+5)tick('crater')
      const c=up>.5?null:choice();words.prompt(c?.[0]??(up>.8?'Take the picture':''))
      // Three hints, each once, and never over something else.
      if(since>1.6&&hint<1){hint=1;words.say(at('This is where the photograph was taken. The ground is rebuilt from photographs and measurements. There is no air, so nothing out here makes a sound.'),1,9)}
      else if(since>13&&hint<2){hint=2;words.say(at('Space jumps. Hold F to raise the camera. Q shows the list on your left cuff. Press / and ask the photographs a word.','Out here'),1,9)}
      else if(since>25&&hint<3){hint=3;if(!radio?.covered(clock))words.say(at(kit.device?.coarse?'No tape was kept of this minute. The arrows beside the clock turn it to one that was.':'No tape was kept of this minute. The keys [ and ] turn the clock to one that was.','The radio is silent'),1,9)}
      else if(since>40&&walked>14&&hint<4){hint=4;words.say(at('Whatever throws no shadow was put here by the museum. The small pins mark places where a camera stood.','Out here'),1,9)}
    },
    // Moves the finished eye: see views.js.
    hold:e=>views.hold(e),
    snapshot:()=>({clock,goal,done:list.done,cuff,near:views.near?.pose.id??null,match:views.match,pictures:magazine.shots.length,radio:radio?.heard?.id??null,covered:!!radio?.covered(clock),found:[...found],prompt:!el('act').hidden&&el('act').lastElementChild.textContent}),
    dispose(){views.dispose();drum.dispose();seek.dispose();cloth.dispose();magazine.dispose();radio?.stop();helmet?.dispose()}
  }
}
