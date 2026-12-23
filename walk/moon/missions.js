// What there is to do outside, one thing at a time. A card says what it is, where to go and
// which key to press. When it is done the card says what came of it, and goes on. Nobody has
// to: a key takes the visitor to the place, another one leaves the mission out, and a page
// shows all of them at once. On it they can be put away.
//
// A step is never remembered as done. Each picture asks again whether it holds, so somebody who
// lets go of the stone is told to pick one up. What has been done at all is kept by checklist.js.
import {print,time,GRAVITY,LIFTOFF,GONE} from './frame.js'
import {high} from './checklist.js'
import {createSign} from './signpost.js'
import {side} from './seek.js'

const STORE='soundings.missions',FIRST=7 // seconds: the first look belongs to the Moon
const READ=16 // seconds for what a mission is about. After that the card says only what to do
const HERE=1.6,WALK=5 // metres: this close somebody is there, and from so far they may be carried
const FRAME='as11-40-5874' // the flag, and one of the two before it. No door stands on the way there
const LOOK=['pad','probe','plaque','table','solar-wind','flag','sampler-ring','bare-leg','jettison-bag','television','ladder'],SIX=6

export const MISSIONS=[
  {id:'leap',part:'First steps',title:'Jump',why:'Out here you weigh a sixth of what you weigh at home.'},
  {id:'match',part:'First steps',title:'Stand where a photograph was taken',why:'The museum has worked out where the crew’s cameras stood. A small pin marks each of those places.'},
  {id:'picture',part:'First steps',title:'Take a picture yourself',why:'You carry a camera like theirs, with a film of twelve.'},
  {id:'stone',part:'First steps',title:'Throw a stone',why:'It flies several times as far as at home: the Moon pulls less, and no air slows it down.'},
  {id:'call',part:'Voices',title:'Call the Earth',why:'Your companion has stayed at home, and answers from there.'},
  {id:'radio',part:'Voices',title:'Hear the real radio of 1969',why:'The museum has the tape of some of these minutes. The clock at the top finds them.'},
  {id:'word',part:'Voices',title:'Ask the photographs for a word',why:'Those that were taken out here answer from the place where they were taken.'},
  {id:'label',part:'Round Eagle',title:'Look closely at six things',why:'Rest your eyes on a thing, and you read what it is and how the museum knows.'},
  {id:'quake',part:'Farther out',title:'Shake the seismometer',why:'It was left here to feel the Moon quake. It felt the crew’s footsteps as well.'},
  {id:'crater',part:'Farther out',title:'Run to the crater',why:'Near the end of the walk Neil Armstrong ran there, sixty metres from Eagle, to look into it.'},
  {id:'wish',part:'Eagle’s last hours here',title:'Make the jump that Houston wanted',why:'At 111:24 somebody in the control room wished for one jump. Nobody passed it on.'},
  {id:'liftoff',part:'Eagle’s last hours here',title:'Be there when Eagle leaves',why:'At 124:22 the upper half flew up to Columbia. The lower half still stands here.'},
  {id:'land',part:'Eagle’s last hours here',title:'Land Eagle yourself',why:'Stand at her window as she comes down, and hear the crew. Then take the stick.'}
]
// Where a mission needs its own hour: from, until, and where the clock is turned to. 'soft' is
// only for its beginning, and later nobody minds where the clock stands.
export const HOURS={
  match:{from:time(110,11,52),until:GONE,to:time(110,42,33)},
  stone:{from:0,until:GONE,to:time(110,55,38)},
  // The tapes of these hours. After the last of them the clock only leads away from them.
  radio:{from:time(102,10),until:time(123,24),to:time(109,23,31)},
  label:{from:time(110,13,0),until:LIFTOFF,to:time(110,55,38)},
  quake:{from:time(111,1,0),until:GONE,to:time(111,7,0)},
  crater:{from:time(111,10,30),until:time(111,12,0),to:time(111,11,20),soft:true},
  wish:{from:time(111,24,30),until:time(111,27,18),to:time(111,24,32)},
  liftoff:{from:LIFTOFF-600,until:LIFTOFF+12,to:LIFTOFF-34}
}
const small=name=>name.replace(/^(?:The|A|An)\b/,w=>w.toLowerCase())

// 'now' is what goes on in this picture: see facts() in scenes.js. 'turn' moves the clock to a
// second, 'carry' sets the visitor down somewhere, 'toward' says how far a place is and which way
// to look, 'behind' whether the door to the museum stands in between, and 'foothold' where one
// can stand. 'clearing' is the nearest place from which the Earth can be seen. 'prefer' names
// the photograph that is meant where several were taken. 'act' does what a key does, 'ready' clears the view, and 'home' leads back
// into the museum.
export function createMissions({T,world,el,list,labels,storage=null,coarse=false,reduced=()=>false,keycap=code=>code.slice(3),record=()=>{},now,turn,carry,toward,behind=()=>false,foothold,places,prefer=()=>{},stone,clearing=()=>null,act,ready=()=>{},home=()=>{}}){
  const box=el('mission'),count=el('mission-count'),title=el('mission-title'),why=el('mission-why'),steps=el('mission-steps'),way=el('mission-way'),go=el('mission-go'),on=el('mission-next'),page=el('missions'),rows=el('missions-list'),score=el('missions-done')
  const sign=createSign({T,parent:world.bare,film:world.film,ground:world.ground,reduced}),east=world.ground.craters?.find(c=>c.name==='Little West')
  const left=new Set() // left out for now
  let off=false;try{off=JSON.parse(storage?.getItem(STORE)??'{}')?.off===true}catch{}
  const keep=()=>{try{storage?.setItem(STORE,JSON.stringify({off}))}catch{}}
  // 'wait' before the first card, 'on' while a mission runs, 'won' when it has just been done,
  // 'all' when there is none left.
  let phase='wait',i=-1,age=0,value=null,goal=null,tick=null,rest=0,shown='',offered='',turned=false,heard='',signed='',deed=''
  // Whoever walks straight on to a sign behind the door is home again. So those come last.
  const looked=new Set(),nearest=list=>list.map(p=>[toward(p).metres+(behind(p)?40:0),p]).sort((a,b)=>a[0]-b[0])[0]?.[1]??null
  // A thing by its name, as long as it is there.
  const spot=id=>{for(const p of world.parts)for(const s of p.spots??[])if(s.id===id&&!(s.from!==undefined&&world.clock<s.from||s.until!==undefined&&world.clock>=s.until))return s;return null}
  // A place before a thing, on the side that faces away from Eagle.
  const before=(s,far=2.1)=>{const d=Math.hypot(s.x,s.z)||1;return {x:s.x+s.x/d*far,z:s.z+s.z/d*far,look:s,name:s.id}}
  // A step: whether it holds already, which key it takes and what that does. For fingers there
  // are other words, and a button that says what it does.
  const step=(ok,say,{code='',act='',glass='',press=''}={})=>coarse?{ok:!!ok,say:glass||say,act:press&&act,press}:{ok:!!ok,say,key:code.startsWith('Key')?keycap(code):code,act}

  const walk=['KeyW','KeyA','KeyS','KeyD'].map(keycap).join(' '),seconds=n=>`${n} second${n===1?'':'s'}`

  // For each: where it is, what to do there, and what is said when it is done. A place stays the
  // same until it is 'gone'.
  const HOW={
    leap:{steps:()=>[step(0,'Hold it down, then let go. The longer you hold it, the higher you go.',{code:'Space',glass:'Tap the picture once, short and light.'})],
      won:v=>`You rose ${high(v).toFixed(1)} metres and were up for ${v.toFixed(1)} seconds. At home the same jump would lift you ${Math.round(high(v)*GRAVITY/9.80665*100)} centimetres.${coarse||high(v)>1.4?'':' Hold the key longer, and you rise two metres.'}`},
    // The first one shows somebody. After that it is the nearest that they have not seen yet.
    match:{at(){const all=places().filter(p=>!p.known&&p.t<=now().clock+1);return all.find(p=>p.id===FRAME)??nearest(all)},
      steps:s=>[step(s.pin,`Walk to the sign with ${walk}. Drag to look round.`,{glass:'Walk to the sign: drag on the left side. On the right side you look round.'}),
        step(0,'Press it. The photograph comes up where it was taken, and you see through it.',{code:'KeyE',act:'KeyE',glass:'The photograph comes up where it was taken, and you see through it.',press:'See the photograph'})],
      won:v=>`You stood where photograph ${String(v).split('-').at(-1)} was taken. Every small pin out here marks another place like it.`},
    picture:{steps:s=>[step(s.up,'Hold it down. Your camera comes up.',{code:'KeyF',glass:'Rest a finger on the picture. Your camera comes up.'}),step(0,`Keep ${keycap('KeyF')} down, and press it.`,{code:'KeyE',glass:'Tap with your other thumb.'})],
      won:()=>`It hangs on a line in the museum when you come home. The page behind ${coarse?'“Pause”':'Escape'} makes a link that leads into it.`},
    stone:{at:()=>stone(),gone:(g,s)=>!s.held&&!s.flying&&!stone(g.name),
      steps:s=>[step(s.stone||s.held||s.flying,'Walk to the sign. A small stone lies there. Look down at it.'),step(s.held||s.flying,'Pick it up.',{code:'KeyE',act:'KeyE',glass:'It is as large as a fist.',press:'Pick it up'}),s.flying?step(0,'There it goes.'):step(0,'Look up. Hold it down, and let go.',{code:'KeyE',glass:'Look up, to where it is to fly.',...(coarse?{act:'KeyE',press:'Throw it'}:{})})],
      won:v=>`It flew ${Math.round(v.metres)} metres in ${v.air.toFixed(1)} seconds. At home the same throw would end after ${v.home.toFixed(1)}.`},
    // Nobody is told to look for what they cannot see.
    call:{at:()=>now().hid&&clearing()||{earth:true},gone:(g,s)=>!!g.earth===!!s.hid,
      steps:s=>[step(s.earth||s.calling,goal&&!goal.earth&&s.hid?`${s.hid} stands before the Earth here. Walk to the sign.`:'Look for the Earth. It hangs high in the west.'),step(s.calling,'Call.',{code:'KeyE',act:'KeyE',glass:'There it is.',press:'Call the Earth'}),step(0,'Wait. Your call needs 1.3 seconds to get there, and the answer as long to come back.')],
      won:v=>`The answer came after ${v.toFixed(1)} seconds. The crew waited as long for each of theirs.`},
    // Where nobody speaks for the next minute there might as well be no tape.
    radio:{steps:s=>[step(s.wait<60,'Turn the clock on, to an hour with a tape. [ turns it back.',{code:']',act:'BracketRight',glass:'Turn the clock on, to an hour with a tape.',press:'Turn the clock on'}),step(0,s.wait>.5&&s.wait<60?`Listen. A voice comes in ${seconds(Math.ceil(s.wait))}.`:'Listen.')],
      won:()=>'This was recorded while it happened. The clock and the tape run together, to within 2.5 seconds.'},
    word:{steps:()=>[step(0,'Press it, type a word such as shadow, and press Enter.',{code:'/',act:'Slash',glass:'Type a word such as shadow.',press:'Ask for a word'})],
      won:v=>v>1?`${v} photographs answered. Those that ${reduced()?'lean':'tremble'} are not sure.`:'One photograph answered, from the place where it was taken.'},
    label:{at:()=>nearest(LOOK.flatMap(id=>{const s=!looked.has(id)&&spot(id);return s?[{...before(s,Math.max(1.6,s.r*3+.9)),say:typeof s.name==='function'?s.name():s.name}]:[]})),gone:g=>looked.has(g.name)||!spot(g.name),
      steps:()=>[{...step(0,goal?`Walk to ${small(goal.say)}, and look at it.`:'Look at anything round Eagle.'),note:`${Math.min(looked.size,SIX)} of ${SIX}`}],
      won:()=>'You have read six things. Whatever throws no shadow out here was put here by the museum.'},
    quake:{at(){const s=spot('seismometer');return s&&{x:s.x,z:s.z-1.7,look:s,name:s.id}},gone:g=>!spot(g.name),
      steps:s=>[step(goal&&Math.hypot(goal.look.x-s.x,goal.look.z-s.z)<3.4,'Walk up to it, close enough to read its paper.'),step(0,'Take a step, and watch the needle.')],
      won:()=>'The paper draws your own steps. Jump beside it: a jump shakes it more.'},
    crater:{at(){if(!east)return null;const k=1-(east.d/2+1.2)/Math.hypot(east.x,east.z);return {x:east.x*k,z:east.z*k,look:east,name:'crater',short:9}},
      steps:()=>[step(0,'Hold it while you walk, and you run.',{code:'Shift',glass:'Drag farther on the left side, and you run.'})],
      won:()=>'It is about thirty-five metres wide. On that walk nobody went farther than its rim.'},
    wish:{steps:s=>[step(s.clock>HOURS.wish.to+27,'Listen. A voice in the control room asks for it.'),step(0,'Jump, before 111:27.',{code:'Space',glass:'Tap the picture: jump, before 111:27.'})],
      won:()=>'That was the jump. Houston has waited for it since 1969.'},
    liftoff:{at:()=>({x:10.5,z:-9.5,look:{x:0,z:0},tilt:.12,name:'liftoff'}),
      steps:s=>[step(s.watching,'Stand back a few steps, and look at Eagle.'),step(0,s.clock<LIFTOFF?`She leaves in ${seconds(Math.max(1,Math.ceil(LIFTOFF-s.clock)))}.`:'There she goes.')],
      won:()=>'In 1969 nobody stood here to see it.'},
    land:{at(){const s=spot('ladder');return s&&before(s,2)},gone:g=>!spot(g.name),
      steps:s=>[step(s.ladder,'Walk to the ladder, and look at it.'),step(0,'Press it, and you stand at Eagle’s window, three minutes before the landing.',{code:'KeyE',act:'KeyE',glass:'You will stand at Eagle’s window, three minutes before the landing.',press:'Go to her window'})],
      won:v=>'Eagle stands where you put her down.'+(v>1?` You had fuel for ${seconds(v)} more.`:'')}
  }
  const mission=()=>MISSIONS[i]??null,hour=()=>HOURS[mission()?.id]??null
  const done=id=>list.story().done.includes(id)
  const within=(h,t)=>t>=h.from&&t<h.until
  // The next one that is still to be done. What somebody has left out comes again at the end.
  function following(){
    const open=MISSIONS.map((m,k)=>[m,k]).filter(([m])=>!done(m.id)),ahead=open.filter(([m])=>!left.has(m.id))
    return (ahead.find(([,k])=>k>i)??ahead[0]??open.find(([,k])=>k!==i)??open[0])?.[1]??-1
  }
  function start(k){
    if(k<0){phase='all';i=-1;sign.hide();return}
    i=k;phase='on';age=rest=0;value=tick=goal=null;turned=false;heard=offered=''
    looked.clear();if(!done('label'))for(const id of labels.seen)looked.add(id)
    const h=hour(),{clock}=now()
    if(h&&!within(h,clock)){turned=true;turn(h.to)}
    record('outside/mission',mission().id)
  }
  function next(){
    if(phase==='all')return away()
    if(phase==='on')left.add(mission().id)
    start(following())
  }
  // To the hour of this mission, or to its place: what the button offers.
  function take(){
    if(phase!=='on'||!offered)return false
    const g=goal,s=now(),look=g?.look??null
    if(offered==='hour'){turn(hour().to);return true}
    // A stone at one's feet, and the rim of a crater from a few steps away.
    let {x,z}=g
    if(g.low){const a=toward(g),d=Math.max(.01,a.metres);x+=(s.x-g.x)/d*1.15;z+=(s.z-g.z)/d*1.15}
    if(g.short){const d=Math.hypot(look.x-x,look.z-z);x-=(look.x-x)/d*g.short;z-=(look.z-z)/d*g.short}
    const to=look??(g.low?g:null),yaw=to?Math.atan2(x-to.x,z-to.z):g.yaw??0
    record('outside/taken',mission().id)
    return carry(x,z,yaw,g.low?-.86:g.tilt??(look?.y!==undefined?Math.max(-.7,Math.min(.5,Math.atan2(look.y-world.ground.height(x,z)-1.64,Math.hypot(look.x-x,look.z-z)))):0))
  }
  // Something has been done out here. It counts for the mission that is on.
  function did(id,v=1){
    if(phase!=='on'||mission().id!==id)return false
    value=v;phase='won';age=0;offered='';left.delete(id);sign.hide();return true
  }
  const WON=v=>Math.max(8,4+.06*v.length)

  // What the card says. Only what has changed is written, so a screen reader is not told twice.
  function write(node,text){if(node.textContent!==text)node.textContent=text}
  function card(view){
    const text=JSON.stringify(view);if(text===shown)return
    const old=shown&&JSON.parse(shown);shown=text
    box.classList.toggle('won',!!view.won);box.classList.toggle('brief',!!view.brief)
    write(count,view.count);write(title,view.title);write(why,view.text);why.hidden=!view.text
    if(JSON.stringify(old?.steps)!==JSON.stringify(view.steps))steps.replaceChildren(...view.steps.map(s=>{
      const li=document.createElement('li'),b=document.createElement(s.act&&!s.press?'button':'span'),press=s.press?document.createElement('button'):s.act?b:null
      li.className=s.state
      if(press){press.type='button';// The line for a word has the focus now, and on glass it goes away without it.
        press.onclick=()=>{const asks=deed==='Slash';act(deed);if(!asks)back()}}
      if(s.key){const k=document.createElement('kbd');k.textContent=s.key;b.append(k)}
      b.append(s.say);if(s.note){const n=document.createElement('b');n.textContent=s.note;b.append(' ',n)}
      li.append(b);if(s.press){press.className='press';press.textContent=s.press;li.append(press)}
      return li
    }))
    steps.hidden=!view.steps.length
    go.hidden=!view.go;if(view.go)write(el('mission-take'),view.go)
    write(el('mission-on'),view.next)
    // Only what is new is read out: the mission, the step, or what came of it. Nobody hears
    // every second of a countdown.
    const step=view.steps.find(s=>s.state==='now'),todo=step?(step.key?step.key+': ':'')+step.say:'',say=view.won?view.title+'. '+view.text:view.title!==old?.title?`${view.count.split(' · ')[0]}: ${view.title}. ${view.text} ${todo}`:todo,plain=say.replace(/\d+/g,'#')
    if(say&&plain!==heard){heard=plain;el('told').textContent=say}
  }
  const back=()=>el('room')?.focus?.({preventScroll:true})
  let arrow=0
  function point(g){
    way.hidden=!g;if(!g)return
    if(Math.abs(g.turn-arrow)>.04||way.hidden)el('mission-arrow').style.transform=`rotate(${(arrow=g.turn).toFixed(2)}rad)`
    write(el('mission-far'),g.say)
  }
  // The line under the steps: how far, and which way.
  function heading(s){
    if(goal?.earth){
      const {turn,rise}=s.sky;if(s.earth||s.calling)return null
      // So high up a turn of the head moves the view by less than half of it.
      if(Math.abs(turn)<.2)return {turn:rise>0?0:Math.PI,say:rise>0?'Look higher.':'Look lower.'}
      return {turn,say:'Turn '+(Math.abs(turn)>2.5?'round':turn>0?'to the right':'to the left')+(rise>.15?', and look up.':'.')}
    }
    if(!goal)return null
    const {metres,turn}=toward(goal),n=Math.round(metres)
    if(metres>=HERE||!goal.low&&!goal.look)return {turn,say:(n>1?`${n} metres, `:'A step away, ')+side(turn)+(behind(goal)?', behind the door to the museum':'')+'.'}
    // They are there, and look elsewhere.
    const to=goal.look??goal,at=toward(to),rise=to.y===undefined&&!goal.low?0:Math.atan2((to.y??world.ground.height(to.x,to.z))-s.eye,Math.max(.4,at.metres))-s.pitch
    if(Math.abs(at.turn)>.35)return {turn:at.turn,say:`It is ${side(at.turn)}.`}
    return Math.abs(rise)>.22?{turn:rise>0?0:Math.PI,say:rise>0?'Look higher.':goal.low?'It lies at your feet. Look down.':'Look lower.'}:null
  }
  function show(on){if(!box.hidden!==on)box.hidden=!on}
  // In a narrow window the button of whatever lies before the visitor stands above the card.
  let tall=0,measured=0
  function measure(dt){
    if((measured-=dt)>0)return
    measured=.4;const h=box.offsetHeight|0;if(h&&h!==tall)document.documentElement?.style?.setProperty?.('--card',(tall=h)+'px')
  }

  // The page with all of them.
  let open=false
  function fill(){
    const lines=new Map(list.lines().map(l=>[l.id,l]));let part=''
    write(score,`${list.done} of ${MISSIONS.length} done`)
    rows.replaceChildren(...MISSIONS.flatMap((m,k)=>{
      const b=document.createElement('button'),{done,value}=lines.get(m.id),out=[]
      if(part!==m.part){const h=document.createElement('h3');h.textContent=part=m.part;out.push(h)}
      b.type='button';b.className=[done&&'done',mission()===m&&phase!=='off'&&'now'].filter(Boolean).join(' ')
      for(const [tag,text] of [['i',done?'✓':String(k+1)],['span',m.title],['small',done?value.replace(/^(\d+) of \1$/,''):'']]){const n=document.createElement(tag);n.textContent=text;b.append(n)}
      b.setAttribute('aria-label',`${k+1}, ${m.title}${done?', done'+(value?', '+value:''):''}`)
      b.onclick=()=>{shut();off=false;keep();left.delete(m.id);ready();start(k)}
      out.push(b);return out
    }))
  }
  // Glass sends a click after the finger has gone. If the page has only just come up below it,
  // that click is not meant for it. One from the keyboard counts no fingers.
  let opened=-1e9
  page.addEventListener?.('click',e=>{if(e.detail&&performance.now()-opened<400){e.preventDefault();e.stopPropagation()}},true)
  // Whoever points beside the page wants it to go, and nothing else.
  const beside=e=>{if(page.contains(e.target)||e.target.closest?.('#cuff'))return;e.preventDefault();e.stopPropagation();shut()}
  const shutting=e=>{if(!['Escape','KeyM','KeyQ'].includes(e.code)&&e.key!=='m'||e.metaKey||e.ctrlKey||e.altKey)return;e.preventDefault();e.stopPropagation();shut()}
  function unfold(){
    if(open)return
    open=true;opened=performance.now();fill();page.hidden=false;if(document.pointerLockElement)document.exitPointerLock()
    ;(rows.querySelector?.('.now')??rows.querySelector?.('button'))?.focus?.()
    window.addEventListener?.('pointerdown',beside,true);window.addEventListener?.('keydown',shutting,true);record('outside/missions','open')
  }
  // 'still' when the museum pauses: then the focus belongs to the page that comes.
  function shut(still=false){if(!open)return;open=false;page.hidden=true;window.removeEventListener?.('pointerdown',beside,true);window.removeEventListener?.('keydown',shutting,true);if(!still)back()}
  function away(){off=true;keep();phase='off';sign.hide();shut();show(false);record('outside/missions','away')}
  el('missions-shut').onclick=()=>shut();el('missions-away').onclick=away;el('missions-home').onclick=()=>{shut();home()}

  return {
    did,start,take,next,away,
    get on(){return phase==='on'||phase==='won'},get open(){return open},get id(){return phase==='on'?mission().id:null},get phase(){return off?'off':phase},
    // What the arm shows, and what a voice at home may know.
    get page(){const m=mission(),v=shown?JSON.parse(shown):null;return m&&v&&!off?{n:i+1,title:m.title,way:way.hidden?'':el('mission-far').textContent,steps:v.steps.map(({key='',say,state})=>({key,say,state})),done:MISSIONS.map(m=>done(m.id))}:{n:0,title:'',way:'',steps:[],done:MISSIONS.map(m=>done(m.id))}},
    // For a screen reader, when the arm comes up.
    sentence(){const {n,title,steps}=this.page;return n?`Mission ${n} of ${MISSIONS.length}: ${title}. ${steps.find(s=>s.state==='now')?.say??''}`.trim():''},
    toggle(){open?shut():unfold()},shut,
    // A mission goes on by itself, or with this key.
    key(code){
      if(code==='KeyM')open?shut():unfold()
      else if(open)return false
      else if(code==='KeyT')void take()
      else if(code==='KeyN'){if(phase==='off'||off){off=false;keep();start(following())}else if(phase!=='wait')next()}
      return true
    },
    // 'free' is false while a walk that somebody laid out goes first, or nobody has read the first
    // words yet. 'hidden' while something else fills the view.
    update(dt,{free=true,hidden=false}={}){
      if(off||!free){show(false);sign.hide();return}
      const s=now()
      measure(dt)
      if(hidden){show(false);sign.update(dt,s);return}
      age+=dt
      if(phase==='wait'){if(age<FIRST){show(false);return}start(following())}
      if(phase==='all'){
        show(true);point(null)
        return void card({won:true,count:'All thirteen',title:'You have done everything',text:'Now make a walk for somebody else: '+(coarse?'touch “Pause”':'press Escape')+', and choose “Make a walk”.',steps:[],go:'',next:'Put this away'})
      }
      const m=mission(),how=HOW[m.id]
      if(phase==='won'){
        const text=how.won(value);show(true);point(null)
        const n=following(),after=MISSIONS[n]
        card({won:true,count:`Done · ${list.done} of ${MISSIONS.length}`,title:m.title,text,steps:[],go:'',next:after?'Next: '+after.title:'Go on'})
        // Whoever listens to a tape does not lose it to the next mission.
        const h=after&&HOURS[after.id]
        if(age>WON(text)&&!(s.speaking&&h&&!within(h,s.clock)))start(n)
        return
      }
      if(m.id==='label'){if(s.on&&!looked.has(s.on)){looked.add(s.on);goal=null}if(looked.size>=SIX)return void did('label',looked.size)}
      // The tape has been heard when somebody has spoken for a while.
      if(m.id==='radio'&&s.speaking&&(tick+=dt)>6)return void did('radio')
      const h=hour(),wrong=!!h&&!h.soft&&!within(h,s.clock)&&!s.turning
      // Twice in a second is often enough to see whether a thing is still there.
      if(!goal||(rest-=dt)<=0){rest=.5;if(!goal||how.gone?.(goal,s)){goal=how.at?.()??null;if(m.id==='match'&&goal)prefer(goal.name)}}
      const then=wrong&&print(h.to).slice(0,-3)
      const all=wrong?[step(0,`This needs another hour. Turn the clock to ${then}.`,{code:'KeyT',act:'KeyT',glass:`This needs another hour. The button turns the clock to ${then}.`})]:how.steps(s),first=all.findIndex(step=>!step.ok)
      const far=!wrong&&first===0&&goal&&!goal.earth&&toward(goal).metres>WALK
      show(true);point(wrong||first>0?null:heading(s));deed=all[first]?.act??'';offered=wrong?'hour':far?'place':''
      card({count:`Mission ${i+1} of ${MISSIONS.length}`+(all.length>1?` · step ${first+1} of ${all.length}`:''),brief:first>0||age>READ,title:m.title,text:m.why+(turned?` The clock has gone to ${print(h.to).slice(0,-3)} for it.`:''),
        steps:all.map(({key='',say,note='',act,press=''},k)=>({key,say,note,act:!!act&&k===first,press:k===first?press:'',state:k<first?'done':k===first?'now':'next'})),go:wrong?`Turn the clock to ${then}`:far?'Take me there':'',next:'Skip'})
      if(goal&&!goal.earth&&!wrong){
        const mark=[i,goal.name,goal.x.toFixed(1),goal.z.toFixed(1)].join()
        if(mark!==signed||!sign.at){signed=mark;const [x,z]=goal.low?[goal.x,goal.z]:foothold(goal.x,goal.z);sign.stand(i+1,x,z,goal.look?Math.atan2(x-goal.look.x,z-goal.look.z):goal.yaw??0)}
        sign.update(dt,s)
      }else sign.hide()
    },
    // Home again: the page goes with the visitor, and the mission waits.
    leave(){shut(true);show(false);sign.hide()},
    enter(){if(phase==='wait')age=0},
    forget(){left.clear();looked.clear();phase='wait';i=-1;age=0;off=false;try{storage?.removeItem(STORE)}catch{}},
    snapshot:()=>({phase:off?'off':phase,id:mission()?.id??null,open,goal:goal&&{x:goal.x,z:goal.z,name:goal.name},left:[...left]}),
    dispose(){sign.dispose()}
  }
}
