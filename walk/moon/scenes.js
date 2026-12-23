// What a visitor can do outside, and the few words that go with it. One key acts
// on whatever is nearest. Two keys turn the mission clock, and the light, the
// crew's footprints and everything they set up follow it.
import {createViews} from './views.js'
import {createRadio,unfold} from './radio.js'
import {createHelmet} from './sound.js'
import {createMagazine,raise,square,OWN} from './magazine.js'
import {unpack,pack,angles,reaches,ID} from './postcard.js'
import {packTrail,unpackTrail} from './prints.js'
import {createWords} from './words.js'
import {createLabels,short} from './labels.js'
import {createDrum} from './drum.js'
import {createSeek,answers,side,SURE} from './seek.js'
import {createLandfall} from './landfall.js'
import {createWitness} from './witness.js'
import {createUnderfoot} from './underfoot.js'
import {createStops,laid} from './stops.js'
import {createList,createPage,high} from './checklist.js'
import {createMissions} from './missions.js'
import {hours,coming,today,evening,twilight,dated,kept,desks} from './hours.js'
import {tape as landing} from './landing.js'
import {poses,nearest,known} from './poses.js'
import {print,smooth,clamp,GRAVITY,HATCH,INSIDE,LIFTOFF,GONE,MUSEUM} from './frame.js'

const LIGHT=299792.458 // kilometres a second
// Who speaks, by the code that NASA's transcript prints: see voices.js.
const NAMES={A:'Neil Armstrong',B:'Buzz Aldrin',H:'Houston',P:'President Nixon',C:'Houston, among themselves'}
// "Can we have one jump?" is heard in the control room at 111:24:39 and 111:25:00.
// Nobody passed it on.
const WISH=[401079,401240]
const COUNT=['no','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve']
// The picture's name for a screen reader. Indoors it says that Space inspects.
const OUTSIDE='Tranquility Base on the Moon. Walk with W A S D, drag or use the left and right arrow keys to turn, Page Up and Page Down to look up and down. Space jumps, hold F to raise your camera, E does what is offered, M opens the missions, T takes you to the place of yours, N goes on to the next one, Q shows it on your cuff, [ and ] turn the mission clock, Escape pauses. On touch, drag left to move and right to look, and tap to jump.'
// So many of the visitor's last steps go with a picture that they send.
const STEPS=120
// Somebody has held the key for a jump that took more seconds than this.
const LONG=2.6,EARTH=9.80665

export function createScenes({T,renderer,world,gait,eye,kit}){
  const {el,record,issue,keycap=code=>code.slice(3)}=kit
  const words=createWords({el,plain:()=>el('unmarked').checked,voices:()=>el('notes').checked})
  // A photograph that somebody took out here and sent as a link: see postcard.js. It
  // hangs where they stood, like one of the crew's.
  const letter=unpack(kit.card,world.ground.height),plan=kit.from==='plan'
  // The sender's footprints came along. They need not end where the picture was taken,
  // and in our own time none are shown.
  const end=letter&&letter.t<GONE?unpackTrail(kit.guest).at(-1):null,led=!!end&&Math.hypot(end.x-letter.position[0],end.z-letter.position[2])<1.5
  let sheet=null
  // A walk that somebody laid out for somebody else: see stops.js.
  const route=laid(kit.tour,poses,world.ground.height)
  let stops=null
  // The visitor's own pictures lead back to where they were taken. 'own-0' is the first.
  const shot=id=>magazine.shots[/^own-(\d+)$/.exec(id)?.[1]]
  const mine=id=>{const s=shot(id);return s?.position?{id,own:true,name:'YOURS',t:s.clock,position:s.position,quaternion:s.quaternion,...OWN}:stops?.pose(id)??null}
  async function picture(id){
    if(id===ID)return new T.CanvasTexture(sheet)
    if(stops?.pose(id))return new T.CanvasTexture(stops.picture(id))
    const image=new Image();image.src=shot(id).image;await image.decode()
    const map=new T.Texture(image);map.needsUpdate=true;return map
  }
  const views=createViews({T,renderer,parent:world.bare,matter:world.matter,ground:world.ground,poses:letter?[...poses,letter]:poses,
    async photo(id,signal){
      if(id!==ID&&!shot(id)&&!stops?.pose(id))return kit.photo(id,signal)
      const map=await picture(id);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map
    },mine,quality:kit.quality,reduced:kit.reduced,say:line=>out?words.say({title:'Photograph',line},3):kit.tell?.(line),
    onMatch(pose,first,entered){
      if(!entered)visit(pose.t)
      // What is said of a photograph before one's eyes goes when it does. On a walk that
      // somebody laid out their words come next.
      const only=entered&&!route.some(s=>s.id===pose.id)?null:looking
      if(stops?.pose(pose.id))return void words.say({title:pose.name+' of '+route.length,source:print(pose.t)+' mission time · a reconstruction',line:'This is the place, at that second, as well as we can tell today.',only},3,8)
      if(pose.own&&pose.id!==ID)return void words.say({title:'Your picture '+(+pose.id.slice(4)+1),source:print(pose.t)+' mission time',line:'You took it from here. Everything stands as it did.'},3,8)
      if(pose.own&&plan)return void words.say({title:'The view you chose',source:print(pose.t)+' mission time · a reconstruction',line:'This is the place, at that second, as well as we can tell today.',only},3,8)
      if(pose.own)return void words.say({title:'A photograph for you',source:print(pose.t)+' mission time · taken by a visitor, in this reconstruction',
        line:entered?'Somebody stood here and sent you this.'+(led?' The footprints that end at your feet are theirs.':''):'Your eye is where their camera was.',only},3,9)
      const row=kit.title(pose.id),by={A:'Neil Armstrong',B:'Buzz Aldrin'}[pose.by]
      // Who held the camera, and how the place of the lens is known: see docs/tranquility.md.
      const sure=by?` ${known(pose)}${pose.shares?`, from ${pose.shares} points that it shares with other photographs`:''}.`:''
      words.say({title:pose.id.toUpperCase(),source:[row.note,pose.t&&print(pose.t)+' mission time',by&&`taken by ${by}, the record says`,'teal cast of the scan taken out'].filter(Boolean).join(' · '),
        line:`${row.label}. ${entered?'You are standing where it was taken.':'Your eye is where the lens was.'}${sure}${entered?'':' Drag to draw the photograph across the ground.'}`,only},3,sure?12:9)
      record('outside/match',pose.id);found.add(pose.id)
      tick('match',found.size);missions.did('match',pose.id)
    },
    onRing({places,t}){
      const [first,last]=[places[0],places.at(-1)].map(p=>p.pose.id.toUpperCase()),n=places.length
      visit(t)
      words.say({title:first+' to '+last.split('-').at(-1),source:print(t)+' mission time · teal cast of the scans taken out',
        line:`${NAMES[places[0].pose.by]??'One of the two'} turned on this spot and took ${COUNT[n]??n} photographs. They come up in his order. Look round: inside them everything is as the film saw it. Where they end, the museum begins.`,only:looking},3,12)
      for(const p of places)found.add(p.pose.id)
      record('outside/ring',places[0].pose.id);tick('match',found.size);missions.did('match',places[0].pose.id)
    }})
  const looking=()=>{const m=views.match;return !!m&&!(drawn&&m.id===hangs)}
  const magazine=createMagazine({T,renderer,world,quality:kit.quality,storage:kit.storage,record,behind:kit.behind})
  const labels=createLabels({T,world,eye,words,record})
  const drum=createDrum({T,parent:world.bare,part:()=>world.part('seismometer'),ground:world.ground,reduced:kit.reduced})
  const seek=createSeek({T,parent:world.bare,film:world.film,reduced:kit.reduced})
  // What there is to do, and what of it has been done. Nobody has to do it: see missions.js.
  const crew=views.places.filter(p=>!p.pose.own),list=createList({storage:kit.storage,of:{match:crew.length},record}),cloth=createPage({T,more:kit.device?.coarse?'“Missions” shows all of them.':keycap('KeyM')+' shows all of them.'})
  const east=world.ground.craters?.find(c=>c.name==='Little West')
  const landfall=createLandfall({T,parent:world.bare,ground:world.ground,matter:world.matter,storage:kit.storage,guest:kit.landed})
  world.parts.push(landfall.part)
  // What the crew's photographs show of the ground, and what nobody took.
  const witness=createWitness({T,level:world.ground.height,poses,uniforms:world.regolith.uniforms})
  for(const shot of magazine.shots)if(shot.position)witness.add({...shot,...OWN})
  // The photographs themselves, flat on that ground. They are fetched when somebody asks for the first time.
  const under=createUnderfoot({T,renderer,uniforms:world.regolith.uniforms,quality:kit.quality,flat:kit.flat,issue,laid(table){witness.lay(table);if(witness.on)telling=true}})
  let telling=false,patience=0,intro=7
  // The photograph that hangs before the visitor, for how many seconds, where its edge came to
  // rest, and whether they have drawn it on from there with their own hand.
  let hangs,matched=0,edge=null,drawn=false
  let cuff=false,shown=0,fresh=0
  // Beside the words that go with the deed. The card of the missions says it itself, and nobody
  // is told while they read what somebody wrote for them.
  function tick(id,v){acts.add(id);if(list.mark(id,v)&&!stops?.quiet&&!missions.on)words.aside(kit.device?.coarse?'Done. “Missions” shows what else there is.':`Done. ${keycap('KeyM')} shows what else there is.`,8)}
  let calm=0
  const found=new Set(),seenHours=new Set(),forward=new T.Vector3(),toEarth=new T.Vector3()
  let clock=world.clock,told=clock,goal=null,from=0,turned=0,leap=0,rush=null,out=false,since=0,walked=0,call=null,calls=0,busy=false,up=0,lately=0
  // How often the clock was turned, whether it shows our own time, what the act key
  // would do now, how long the camera's motor still winds, where the tape stood in the
  // last picture and for how long it has stood there, and what was said already, about
  // the radio at this hour and about the room for pictures.
  let turns=0,live=false,offer=null,motor=0,spun=null,stuck=0,deaf=false,poor=false
  // The whole mission clock, with the ride at its beginning.
  const all=[...kit.board?[coming]:[],...hours,today,evening],ride=()=>kit.ride?.()??null
  let helmet=null,radio=null,hinted='',spoken='',starred=false,wish=0,last=null,hint=0,wind=null,word=0,back=null
  // What was done since this page was opened. The cuff also remembers earlier
  // visits, and nobody should hear of those as if they were today's.
  const acts=new Set()
  let sent=false,longest=0,boots=0,early=0,far=null,compared=false
  // What the visitor did out here, as ids and numbers. The farthest stone comes
  // with the distance that the same throw would have reached at home.
  const story=()=>({matched:[...found],hours:[...seenHours],labels:[...labels.seen],calls,pictures:magazine.shots.length,...list.story(),
    today:{leap:longest,steps:boots,early,done:[...acts],stone:far}})

  function listen(){
    const sound=kit.sound?.()
    if(!sound||helmet)return
    helmet=createHelmet(sound.ctx)
    const tape=kit.tape(()=>({context:sound.ctx,bus:helmet.bus}))
    radio=createRadio({...tape,desks,kept,table:[...unfold([landing]),...unfold()],record,issue})
  }
  const at=(line,title='Tranquility Base',source=print(clock)+' mission time')=>({title,source,line})
  // Glass has no Escape.
  const page=kit.device?.coarse?'The pause page (touch “Pause”)':'The page behind Escape'
  if(route.length)stops=createStops({T,world,el,tour:kit.tour,list:route,words,views,toward,foothold:kit.foothold,between:kit.between,take:id=>kit.lead(id),expose,plan,mark:kit.mark,page,reduced:kit.reduced,record,
    // Whoever goes on has seen enough of the photograph before their eyes.
    turn(t){if(views.match)views.act();back=rush=null;live=false;if(Math.abs((goal??clock)-t)>5)to(t)}})
  function set(t){
    clock=t
    // The second hand is enough for light and footprints.
    if(Math.floor(t)!==Math.floor(told)||goal!==null){told=t;world.time(t)}
    words.hour(t)
  }
  const dim=k=>{world.film.uniforms.fadeTo.value.setRGB(0,0,0);world.film.uniforms.fade.value=k}
  // Whatever ends a turn of the clock before it is done.
  function halt(){goal=rush=null;if(leap){leap=0;dim(0)}}
  function to(t){
    halt();++turns
    from=clock;goal=t;turned=0;radio?.moved();words.hush(2)
    // From the mission to our own time the Sun rose more than seven hundred times.
    // Nobody wants to see that in two seconds. The picture goes dark, the digits run.
    leap=Math.abs(goal-from)>2*86400?1:0
    // A stone in the hand stays in 1969.
    if(leap&&t>GONE&&world.part('throw')?.held)world.part('throw').release({eye,here:gait.state,strength:0})
  }
  function crossing(dt){
    turned=Math.min(1,turned+dt/(kit.reduced()?.5:3.4))
    const dark=kit.reduced()?+(turned<1):smooth(0,.2,turned)*(1-smooth(.62,1,turned))
    if(leap===1&&dark>=.999){leap=2;clock=goal;told=goal;world.time(goal)}
    dim(turned<1?dark:0)
    words.hour(from+(goal-from)*smooth(.2,.6,turned))
    if(turned>=1){if(leap===1)set(goal);goal=null;leap=0;radio?.moved()}
  }
  // Whoever looks through a photograph is there at its second, and afterwards
  // again where their own clock was.
  function visit(t){if(t){back??=goal??clock;to(t)}}
  // The next or the last of the hours that have something to show.
  function turn(step){
    // Where hours pass in a minute, the first seconds still count as the beginning.
    const t=goal??(rush&&clock<rush.from+2400?rush.from:clock),i=step>0?all.findIndex(h=>h.t>t+5):all.findLastIndex(h=>h.t<t-5)
    const h=all[i]
    if(h)show(h)
  }
  function show(h){
    if(h===coming)return void kit.board?.()
    const own=h===today||h===evening
    seenHours.add(own?today.id:h.id)
    back=null;to(h.t);live=h===today;call=null;deaf=false
    if(h===evening)rush=twilight()
    const sun=rush?`The Sun ${rush.goes?'is':'comes'} in the ${rush.goes?'west':'east'}, ${side(toward({x:gait.state.x+(rush.goes?-1e3:1e3),z:gait.state.z}).turn)}.`:''
    const line=[h.line,company(h.t),sun].filter(Boolean).join(' ')
    words.say({title:h.title,source:print(h.t)+' mission time'+(own?' · '+dated(h.t):''),line},3,5+.06*line.length)
    record('outside/hour',print(h.t))
  }
  // Who is out here at that second, and which way to look for the prints to come.
  function company(t){
    const list=(world.part('company')?.at(t)??[]).map(p=>({who:p.name.split(' ').at(-1),...toward(p)})).filter(p=>p.metres<60)
    if(!list.length)return ''
    return list.map(({who,metres,turn},i)=>who+(i?' ':' is ')+(metres<2?'right here':Math.round(metres)+' metres away, '+side(turn))).join('; ')+'.'
  }
  function facing(){eye.getWorldDirection(forward);toEarth.copy(world.sky.earth).normalize();return forward.dot(toEarth)>.985&&!hides(eye.position)}
  // What stands between somebody and the Earth: the way back, or Eagle, who is as good as round
  // for this, 2.3 metres to each side and 6.4 high.
  const up60=new T.Vector3()
  function hides(e){
    const d=up60.copy(world.sky.earth).normalize()
    if(kit.screens?.(e,d))return 'The door to the museum'
    const flat=Math.hypot(d.x,d.z)||1e-6,on=clamp(-(e.x*d.x+e.z*d.z)/flat,0,Math.max(0,world.ground.height(0,0)+6.4-e.y)*flat/Math.max(.05,d.y))
    return Math.hypot(e.x+on*d.x/flat,e.z+on*d.z/flat)<2.3?'Eagle':null
  }
  // The nearest place with a free view of her, and of several the one that the visitor looks at.
  function clearing(){
    const {x,z}=gait.state,d=up60.copy(world.sky.earth).normalize(),yaw=Math.atan2(-d.x,-d.z),tilt=Math.asin(d.y)-.12
    for(const far of [3,4.5,6,8,11]){
      const free=Array.from({length:16},(_,i)=>({x:x+far*Math.sin(i*Math.PI/8),z:z-far*Math.cos(i*Math.PI/8),yaw,tilt,name:'sky'}))
        .filter(p=>Math.hypot(p.x,p.z)>5.4&&!kit.between(gait.state,p)&&!hides({x:p.x,y:world.ground.height(p.x,p.z)+1.64,z:p.z}))
      if(free.length)return free.sort((a,b)=>Math.abs(toward(a).turn)-Math.abs(toward(b).turn))[0]
    }
    return null
  }
  // The eye rests on the top of a pin.
  function beheld(pin){if(!pin)return false;eye.getWorldDirection(forward);toEarth.set(pin[0],pin[1]+.36,pin[2]).sub(eye.position).normalize();return forward.dot(toEarth)>.98}
  // Where a place is, as seen by the visitor: metres, and how far to turn in
  // radians, to the right first.
  function toward(to){
    const g=gait.state,x=to.x-g.x,z=to.z-g.z;eye.getWorldDirection(forward)
    const turn=Math.atan2(x,-z)-Math.atan2(forward.x,-forward.z)
    return {metres:Math.hypot(x,z),turn:Math.atan2(Math.sin(turn),Math.cos(turn))}
  }
  // The crater and the way home carry no label, but somebody may ask for them.
  const unlabelled=new Map([['crater',east],['way-back',kit.gate&&{x:kit.gate[0],z:kit.gate[2]}]])
  // The same for a thing by its name. Null while it is not there.
  function where(id){
    for(const p of world.parts)for(const s of p.spots??[])
      if(s.id===id&&!(s.from!==undefined&&clock<s.from||s.until!==undefined&&clock>=s.until))return toward(s)
    const s=unlabelled.get(id)
    return s?toward(s):null
  }
  // What a voice at home can know and do. It is told ids from lists that both
  // sides have, never a sentence.
  const place={
    // Seconds for one way to the Earth.
    get way(){return (world.sky.now?.earth.km??385000)/LIGHT},
    look:()=>({hour:(goal??clock)>=evening.t-5?evening.id:(goal??clock)>GONE?today.id:hours.findLast(h=>h.t<=(goal??clock)+5)?.id??null,clock:Math.round(clock),near:labels.on?.id??null,match:views.match&&!views.near?.pose.own?views.near?.pose.id??null:null,
      metres:Math.round(Math.hypot(gait.state.x,gait.state.z)),holding:!!world.part('throw')?.held,done:list.done,mission:missions.id}),
    where,
    // The address of this very spot and second on the printed map beside the museum. The
    // map knows the two and a half hours of the walk.
    get map(){
      if(ride()?.on||clock<HATCH||clock>INSIDE)return ''
      const {x,z}=gait.state;eye.getWorldDirection(forward)
      return '#at='+print(clock)+'&spot='+[x,z,(Math.atan2(forward.x,-forward.z)*180/Math.PI+360)%360].map(n=>+n.toFixed(2))
    },
    // Turns the clock to one of the hours. False when there is none of that name, and
    // in Eagle, where the clock is that of the flight.
    turn(id){const h=all.find(h=>h.id===id);if(!h||ride()?.on)return false;show(h);return true},
    step:n=>ride()?.on?false:turn(n),
    // Asks the photographs for a word, as the typed line does.
    find,
    list:()=>list.sentence(),
    // A line in the place where all words outside stand.
    say:(line,{title='Your companion',source=place.way.toFixed(1)+' s away',hold}={})=>words.say({title,source,line},3,hold),
    // An original tape is speaking. Nobody talks over it.
    get tape(){return !!radio?.heard?.playing},
    // The mission that is on, with its steps: see missions.js.
    get mission(){return missions.page},
    // The helmet's loudspeaker, once there is sound at all.
    get bus(){return helmet?.bus??null}
  }
  // One word goes to all photographs of the archive. Those that were taken out
  // here answer from where their camera stood.
  const ask=()=>!!ride()?.on||(kit.ask?.(text=>void find(text),'a word for the photographs: shadow, loneliness, flag…')??false)
  function quiet(){seek.clear();views.answer()}
  // A photograph by the digits below it: where its camera stood, whatever the clock says.
  function numbered(digits,sorry){
    const place=views.places.find(p=>!p.pose.own&&p.pose.id.endsWith('-'+digits))
    if(!place)return sorry(`Nobody knows a place out here for photograph ${digits}.`)
    quiet();views.answer([place]);views.prefer(place.pose.id)
    const {metres,turn}=toward({x:place.pin[0],z:place.pin[2]}),far=Math.round(metres)
    words.say(at(far<2?'Its camera stood right here.':`Its camera stood ${far} metres away, ${side(turn)}. Its pin stands there now.`,place.pose.id.toUpperCase(),'Taken at about '+print(place.pose.t).slice(0,-3)),3)
  }
  async function find(text){
    const mine=++word,sorry=line=>{quiet();words.say(at(line,'The photographs',''),3)}
    if(!text)return quiet()
    const digits=/^\s*(?:as ?11[ -]?\d\d[ -]?)?(\d{4})\s*$/i.exec(text)?.[1]
    if(digits)return numbered(digits,sorry)
    // Accents come off: see words.js. A word in other letters, or in none, would lose more than that.
    const plain=text.normalize('NFD').replace(/\p{M}/gu,''),foreign=/[^\P{L}a-zA-Z]/u.test(plain)||!/[a-zA-Z]/.test(plain)
    const r=foreign?null:await kit.seek(text).catch(()=>null)
    if(mine!==word||!out||ride()?.on)return
    if(!r)return sorry(foreign?'The photographs know English words only.':'The photographs cannot be asked just now. Check the connection, and try once more.')
    if(r.sorry)return sorry(r.sorry)
    const list=answers(views.places,r),title='“'+r.heard+'”'
    record('outside/word',list.length)
    if(!list.length){quiet();return void words.say(at('None of the photographs that have a place out here shows it. '+(r.all?r.all+' in the museum '+(r.all===1?'does.':'do.'):'None in the museum is sure either.'),title,'1,361 photographs were asked'),3)}
    // No picture is sure of a feeling, however well it fits.
    seek.show(r.feeling?list.map(a=>({...a,chance:Math.min(a.chance,.85)})):list,r.draw);views.answer(list.map(a=>a.place));tick('word');missions.did('word',list.length)
    const {metres:far,turn}=list.map(({place:{pin:[x,,z]}})=>toward({x,z})).sort((a,b)=>a.metres-b.metres)[0],metres=Math.max(1,Math.round(far)),one=list.length===1
    const doubt=kit.reduced()?'lean':'tremble'
    words.say(at(`${one?'One photograph that was taken out here answers. It stands':list.length+' photographs that were taken out here answer. The nearest stands'} ${metres} ${metres===1?'metre':'metres'} away, ${side(turn)}. `+
      (r.feeling?`No picture can prove a feeling, so ${one?'it '+doubt+'s':'they '+doubt}.`:list.at(-1).chance>=SURE?'':one?`It ${doubt}s, because it is not sure.`:`The ones that ${doubt} are not sure.`),title,'1,361 photographs were asked'),3)
  }
  // What the act key would do now, best first.
  function choice(){
    if(cuff)return ['Lower your arm',()=>{cuff=false}]
    if(views.match)return ['Step back',()=>views.act()]
    const hand=world.part('throw')
    if(hand?.held)return [kit.device?.coarse?'Throw it':'Hold to throw farther',()=>{wind??=0}]
    // Whoever only stands and reads their slip means nothing else: the key goes on with the
    // walk until they take a step, look round or look down at the pin. On glass the slip has
    // a button of its own.
    const next=stops?.offer,free=!next?.calm,open=free||kit.device?.coarse||beheld(views.near?.pin),act=open&&labels.on?.act
    // A thing with a 'reach' comes before the photograph of this place only from close by.
    const deed=act&&[act.name,()=>act.run({eye,here:gait.state,board:kit.board})],near=!act?.reach||Math.hypot(labels.on.x-eye.position.x,labels.on.z-eye.position.z)<act.reach
    // What the card of a mission says is what the key does, as long as the eye rests on it.
    const led=free&&missions.id,see=()=>[views.near.stand.ring?`See all ${COUNT[views.near.stand.places.length]} photographs from here`:'See what the camera saw from here',()=>views.act()]
    if(led==='match'&&views.close)return see()
    if(led==='call'&&!call&&facing())return ['Call the Earth',ring]
    // Where a photograph lies our own stones lie below it, and nobody sees them. What the visitor threw lies on top.
    const stone=free&&clock<GONE&&hand?.nearest?.(gait.state,eye),lift=stone&&!(witness.on&&witness.lies(stone.x,stone.z)&&!hand.laid?.has(stone.id))&&['Pick up this stone',()=>{if(hand.take?.(stone)){words.say({title:stone.name,source:'Reconstructed · '+short(stone.source??''),line:stone.line},3);record('outside/stone',Math.round(stone.d*100))}}]
    if(led==='stone'&&lift)return lift
    if(deed&&near)return deed
    // Whoever has only just gone on is taken to the next place of their walk, and whoever has
    // looked through the photograph here goes on, unless they look down at its pin.
    if(next?.first)return next
    // Where nobody took a photograph no camera saw anything.
    if(open&&views.close&&!stops?.pose(views.near.pose.id)&&!(next&&!kit.device?.coarse&&stops.seen(views.near.stand)&&!beheld(views.near.pin)))return see()
    if(deed)return deed
    if(free&&!call&&facing())return ['Call the Earth',ring]
    if(lift)return lift
    return next??null
  }
  // What stands on the screen is what the key does, even if the eye has moved since.
  function go(){const act=offer;offer=null;act?.[1]()}
  // The longer the key is held, the harder the throw.
  function loose(strength){
    wind=null;words.wind(0)
    const f=world.part('throw')?.release?.({eye,here:gait.state,strength})
    if(f){f.meant=true;record('outside/throw',Math.round(strength*100))}
  }
  world.part('throw')?.watch?.((what,f)=>{
    // One that only fell from the hand was not thrown.
    if(what==='touch'&&f.touches.length===1&&f.touches[0].on==='ground'&&f.length>(far?.metres??1))far={metres:f.length,home:f.home}
    if(what==='lying'&&out&&f.meant&&f.length<=2&&f.touches[0]?.on==='ground')words.say(at('It fell at your feet. Look up first, then throw.','Your stone',''),1.9)
    if(what==='lying'&&out&&f.length>2&&f.touches[0]?.on==='ground'&&!(f.meant&&missions.did('stone',{metres:f.length,air:f.air,home:f.home})))words.say(at(`It flew ${Math.round(f.length)} metres in ${f.air.toFixed(1)} seconds. At home the same throw would end after ${f.home.toFixed(1)} metres.`,'Your stone','Calculated for this gravity'),1.9)
  })
  function ring(){
    const km=world.sky.now?.earth.km??385000
    // The answer is to what was true when the visitor called.
    ++calls;call={t:0,way:km/LIGHT,km,n:calls,look:place.look(),story:story()}
    words.say(at(`You call. The Earth is ${(Math.round(km/1000)*1000).toLocaleString('en-US')} kilometres away.`,'Calling the Earth',''),3,call.way*2+.1)
    record('outside/call',Math.round(km));tick('call')
  }
  // While a photograph hangs before the visitor, only what stood there in 1969 stands there. What
  // the museum has put out here goes down into the ground, and comes up again afterwards: the
  // pins, the prints that answer, the sign of a walk and the ring of a landing. The photographs
  // on the ground fade as well. The chart paper goes by itself, and the door in index.js.
  let sunk=0
  function sink(k){
    if(k!==sunk)for(const o of world.bare.children)if(o.layers.mask===1<<MUSEUM&&o!==drum.sheet)
      o.position.y=-k*(o===views.pins?.5:o===seek.mesh?7:o.name==='The next place'?14:1.4)
    sunk=k
    if(k)world.regolith.uniforms.seenHow.value=Math.min(world.regolith.uniforms.seenHow.value,1-k)
  }
  // Whether something of the museum's, 'r' wide round a place, stands before something of 1969
  // for an eye at 'e'.
  function covers(e,[x,y,z],r){
    const a=x-e.x,b=y-e.y,c=z-e.z,d=Math.hypot(a,b,c)
    return world.parts.some(p=>[...p.spots??[]].some(s=>{
      if(s.kind==='reconstructed'||s.from!==undefined&&world.clock<s.from||s.until!==undefined&&world.clock>=s.until)return false
      const u=s.x-e.x,v=s.y-e.y,w=s.z-e.z,far=Math.hypot(u,v,w)
      return far>d&&Math.acos(clamp((a*u+b*v+c*w)/d/far,-1,1))<Math.atan(r/d)+Math.atan(s.r/far)
    }))
  }
  // A picture shows what is there, and not what is known. Nor does the chart paper stand before
  // something of 1969 on it.
  function plainly(draw,from=eye){
    const how=world.regolith.uniforms.seenHow,known=how.value,{sheet:paper}=drum,up=paper.visible;how.value=0
    if(up)paper.visible=!covers(from.position,[paper.position.x,paper.position.y+.26,paper.position.z],.65)
    try{return draw()}finally{how.value=known;paper.visible=up}
  }
  async function shoot(){
    // While the clock goes through the dark there is nothing to photograph. The motor has
    // to wind the film on, so the finder never goes black more than three times a second.
    if(busy||leap||motor>0)return
    const full=()=>void words.say(at(`The film is full. ${page} has a new one, and saves your pictures first if you like.`,'Your camera'),3)
    if(magazine.left<=0)return full()
    busy=true;motor=.4;words.flash();world.part('hands')?.click?.();helmet?.step({impact:.12})
    try{
      const shot=await plainly(()=>magazine.take(eye,{way:packTrail(world.prints.list.slice(-STEPS))}))
      if(!shot)return full()
      tick('picture',magazine.shots.length);missions.did('picture')
      const alone=Math.round(witness.add({...shot,...OWN}))
      const mate=nearest(crew.map(p=>p.pose),shot),said=[`Picture ${magazine.shots.length} of 12.`]
      if(mate)said.push(`The crew stood ${mate.metres<1.5?'right here':mate.metres.toFixed(0)+' metres away'} for ${mate.pose.id.toUpperCase()}.`)
      if(mate&&alone>4)said.push(`It shows ${alone} square metres of ground that none of theirs shows well.`)
      if(!sent&&reaches(shot.position)){sent=true;said.push(page+' makes a link of it. Whoever opens that can walk into your picture.')}
      if(magazine.lost&&!poor){poor=true;said.push(`This browser has no room to keep all of them until your next visit. ${page} saves them as a file.`)}
      words.say(at(said.join(' '),'Your camera'),3)
    }catch{issue('The picture could not be taken.');words.say(at('The picture could not be taken. Try once more.','Your camera'),3)}
    finally{busy=false}
  }
  // Only what a photograph shows, or everything that the museum built round it.
  function seen(on){
    telling=witness.show(on);patience=0
    if(telling)under.start()
    el('seen').setAttribute('aria-pressed',String(telling))
    // The first time one line says what the button does, before the numbers come.
    if(telling&&intro===7)words.say({...at('Only the ground that the crew photographed stays. The rest goes dark. '+(kit.device?.coarse?'Touch “Real ground”':`Press ${keycap('KeyP')}`)+' again, and all of it comes back.','Real ground',''),only:()=>witness.on},3,9)
    if(!telling)words.say({...at(under.state==='here'?'You walk on the museum’s own ground again.':'Everything is back, with all that the museum had to work out.','Real ground',''),only:()=>!witness.on},3,4)
  }
  function tell(){
    telling=false
    const n=witness.taken,share=Math.round(witness.share()*100),flat=witness.lying,all={title:'What the photographs show',source:'Worked out from the places of '+witness.total+' cameras'}
    record('outside/seen',share)
    if(!flat)return void words.say({...all,line:!n?'No photograph has been taken out here yet. All of this ground is the museum’s.':
      `By now ${n===1?'one photograph has':n+' photographs have'} been taken out here. Lit is the ground that ${n===1?'it shows':'they show'} well enough to find a stone as large as a fist: ${share} % of what lies within 30 metres. The rest is worked out. Walk into the dark, and take the picture that is missing.`},3,16)
    // Which of them lies a few steps ahead, or under the visitor's boots.
    const way=eye.getWorldDirection(new T.Vector3()),one=last&&[2.5,4,1.2,0].map(m=>witness.lies(last.x+way.x*m,last.z+way.z*m)).find(Boolean)
    words.say({title:'The crew’s photographs, laid flat',source:one?`Before you: ${one.id.toUpperCase()}, taken at ${print(one.t)}`:all.source,
      line:`Now ${flat===1?'one of the crew’s own photographs lies on the ground. It covers':flat+' of the crew’s own photographs lie on the ground. They cover'} ${share} % of what lies within 30 metres. From where its camera stood each one looks right. As you walk away it smears, because that is all it knows. Where only amber lines run, no photograph shows the ground well. Walk there, and take the picture that is missing.`},3)
  }
  // One picture of the Moon at the second and from the place that a link names.
  function expose({t,position,quaternion}){
    const now=world.clock,[x,y,z]=position,[yaw,pitch]=angles(quaternion),low=world.ground.height(x,z),lift=Math.max(0,y-low-1.66)
    const camera=new T.PerspectiveCamera();camera.position.set(x,y,z);camera.quaternion.set(...quaternion)
    // Whoever took it stood in the Sun, camera in hand. Their shadow is on it too.
    const here={x,y:low+lift,z,eye:y-low-lift,yaw,pitch,roll:0,vx:0,vz:0,speed:0,air:lift>.05,leap:false,inspecting:true}
    world.time(t)
    try{
      for(let i=0;i<3;i++)world.update(1/30,{camera,here,seen:true})
      return plainly(()=>magazine.from(camera),camera)
    }finally{world.update(0,{camera,here:null});world.time(now)}
  }
  // The page on the arm shows one mission. Whoever points at it sees all of them, 'open' when
  // the hand lets go.
  function read(x,y,open=false){
    if(!(cuff&&world.part('hands')?.page?.()?.at(x,y)))return false
    if(open){cuff=false;missions.toggle()}
    return true
  }
  function look(){
    if(views.match)return
    // Without hands to show it on, the list is read out.
    if(!world.part('hands')?.cuff)return void words.say(at(list.sentence(),'Your list',''),3)
    cuff=!cuff;record('outside/cuff',cuff?'up':'down')
    // It is a drawing. For a screen reader the same in words.
    if(cuff)el('told').textContent=missions.sentence()||list.sentence()
  }
  function key(code){
    if(ride()?.on)ride().key(code)
    else if(code==='BracketLeft')turn(-1)
    else if(code==='BracketRight')turn(1)
    else if(code==='KeyQ')look()
    else if(code==='KeyM'||code==='KeyN'||code==='KeyT')missions.key(code)
    else if(code==='KeyP')seen()
    else if(up>.8||lately>0){lately=0;shoot()}
    else go()
  }
  // 'lost' when the museum took the key away: a pause, or another window. Then nothing
  // is thrown.
  function lift(code,lost=false){
    if(code!=='KeyE'||wind===null)return
    if(lost){wind=null;words.wind(0)}else loose(clamp(.2+wind*.8,0,1))
  }
  // The same on glass, or for a mouse that is free. A tap cannot be held. A browser makes
  // a click only of the first finger. The other thumb, while one walks or holds the camera
  // up, acts when it is lifted, and a click that still follows does not act again.
  function button(id,press){
    const b=el(id);let tapped=-1e9
    b.onpointerup=e=>{if(e.pointerType==='touch'&&document.elementFromPoint(e.clientX,e.clientY)?.closest('button')===b){tapped=performance.now();press()}}
    b.onclick=()=>{if(performance.now()-tapped>700)press();if(!missions.open)renderer.domElement.focus({preventScroll:true})}
  }
  for(const [id,code] of [['earlier','BracketLeft'],['later','BracketRight'],['act','KeyE'],['cuff','KeyM'],['seen','KeyP'],['mission-go','KeyT'],['mission-next','KeyN']])button(id,()=>{key(code);if(wind!==null)loose(.6)})
  if(stops)button('stop-on',stops.go)
  // What goes on in this picture, for the mission that is on.
  function facts(){
    const g=gait.state,eagle=toward({x:0,z:0}),offered=offer?.[0]??'',on=labels.on
    eye.getWorldDirection(forward);toEarth.copy(world.sky.earth).normalize()
    const turn=Math.atan2(toEarth.x,-toEarth.z)-Math.atan2(forward.x,-forward.z)
    return {x:g.x,z:g.z,eye:eye.position.y,pitch:Math.asin(clamp(forward.y,-1,1)),clock:goal??clock,turning:goal!==null,pin:!!views.close,up:up>.8||lately>0,stone:offered==='Pick up this stone',held:!!world.part('throw')?.held,flying:!!world.part('throw')?.flights?.some(f=>f.meant&&f.state!=='lying'),
      earth:facing(),hid:hides(eye.position),sky:{turn:Math.atan2(Math.sin(turn),Math.cos(turn)),rise:toEarth.y-forward.y},calling:!!call,wait:radio?.wait(goal??clock)??Infinity,speaking:!!radio?.heard?.playing,
      // Before its words could be shown nobody has read them. A voice on the tape goes first.
      on:on&&labels.seen.has(on.id)?on.id:null,ladder:!!on?.act&&offered===on.act.name,watching:Math.hypot(g.x,g.z)>7&&Math.abs(eagle.turn)<.6}
  }
  const behind=to=>kit.between(gait.state,to)===true
  // Stones for a hand, as large as an egg or a fist, nearest first. The one that was named, while it lies there.
  function stone(name){
    const {x,z}=gait.state,hand=world.part('throw'),far=s=>Math.hypot(s.x-x,s.z-z)
    if(!hand||clock>=GONE)return null
    const list=world.stones.within(x,z,16,.05).filter(s=>s.d<.13&&far(s)>.8&&!(witness.on&&witness.lies(s.x,s.z))),s=name?world.stones.within(x,z,24,.05).find(s=>s.id===name):list.map(s=>[far(s)+(behind(s)?40:0),s]).sort((a,b)=>a[0]-b[0])[0]?.[1]
    return s?{x:s.x,z:s.z,name:s.id,low:true}:null
  }
  const missions=createMissions({T,world,el,list,labels,storage:kit.storage,coarse:!!kit.device?.coarse,reduced:kit.reduced,keycap,record,now:facts,toward,behind,foothold:kit.foothold,stone,clearing,carry:kit.carry,
    places:()=>crew.map(({pose,stand,q,yaw})=>({id:pose.id,name:pose.id,x:stand.p.x,z:stand.p.z,yaw,tilt:Math.asin(clamp(new T.Vector3(0,0,-1).applyQuaternion(q).y,-1,1)),t:pose.t,known:found.has(pose.id)})),
    turn(t){if(views.match)views.act();back=rush=null;live=false;if(Math.abs((goal??clock)-t)>5)to(t)},
    prefer:id=>views.prefer(id),home:()=>kit.home?.(),
    // A button cannot be held, so it throws with a little more than half of the strength.
    act(code){if(code==='Slash')return void ask();key(code);if(wind!==null)loose(.6)},
    // Whoever chooses a mission wants to see it: the photograph and the arm go down, and a walk
    // that came with a link ends. The page behind Escape keeps its places.
    ready(){if(stops&&!stops.over)stops.end();if(views.match)views.act();if(cuff)look()}})
  let inside=null // the name of the picture in the museum
  let brought='' // the photograph that somebody came through, if it was not the large one
  return {
    views,magazine,words,labels,place,key,up:lift,ask,seek,landfall,stops,missions,read,covers,names:NAMES,
    story,
    list,keys:new Set(['KeyE','KeyQ','KeyP','KeyM','KeyN','KeyT','BracketLeft','BracketRight']),
    get magnify(){return ride()?.on?1.7:raise(eye.fov,eye.aspect)},
    get clock(){return clock},get turns(){return turns},get helmet(){return helmet},get radio(){return radio},
    // The mouse, or the pad's second button, acts on the raised camera.
    tap(kind){
      if(ride()?.on){if(kind==='pad')ride().key('KeyE')}
      else if(up>.8)shoot()
      else if(kind==='pad'){go();if(wind!==null)loose(.6)}
      // A mouse that is held fast has nothing to point with. Its click is meant for the arm.
      else if(cuff&&document.pointerLockElement){cuff=false;missions.toggle()}
    },
    // A jump with the camera up releases the shutter instead.
    shutter(){if(up>.8&&!ride()?.on)shoot()},
    // 'bare' without the picture of the place, because it has not come.
    enter(place=null,bare=false){
      const picture=renderer.domElement;inside??=picture.ariaLabel;picture.ariaLabel=OUTSIDE
      out=true;brought=place?.pose.id??'';since=walked=calm=0;last=null;listen();words.open(true);words.hour(clock)
      if(place?.pose.t){back=null;live=false;halt();set(place.pose.t)}
      stops?.enter(place?.pose.id);missions.enter()
      if(place&&!bare)views.open(place);else views.arrive()
      helmet?.dry(kit.plain());radio?.enable(true)
    },
    leave(){renderer.domElement.ariaLabel=inside;world.glare=world.lens=0;ride()?.leave();if(goal!==null)set(goal);halt();views.shut();sink(0);world.part('hands')?.hide?.(false);stops?.leave();missions.leave();witness.show(false);world.regolith.uniforms.seenHow.value=0;telling=false;el('seen').setAttribute('aria-pressed','false');out=false;words.open(false);radio?.enable(false);helmet?.level(0);call=null;up=0;goal=null;offer=null;cuff=false;wind=null;words.wind(0);++word;seek.clear(true);views.answer();if(back!==null){goal=null;set(back);back=null}},
    step(e){
      helmet?.step(e);++boots;if(clock<HATCH)++early
      const felt=world.part('seismometer')?.group
      if(clock<GONE&&felt?.visible){
        const d=Math.hypot(e.x-felt.position.x,e.z-felt.position.z);if(d<12)tick('quake');if(d<4)missions.did('quake')
      }
    },
    // Eagle came down in the visitor's hands. Later, out on the ground, they are
    // told where that was.
    eagle(r){if(landfall.note(r))fresh=1;if(r.good){const left=Math.max(1,Math.round(r.left));tick('land',left);missions.did('land',left)}},
    // In the black the clock need not turn: nobody walked there while Eagle still flew.
    ashore(){if(fresh)fresh=9;hint=Math.max(hint,1);if(goal!==null)set(goal);halt()},
    // A leap has ended, so many seconds after it began.
    landed(seconds){
      longest=Math.max(longest,seconds)
      if(goal===null&&clock>=WISH[0]&&clock<=WISH[1]&&(wish<2||missions.id==='wish')){
        wish=2;acts.add('wish');list.mark('wish');record('outside/wish',print(clock))
        if(!missions.did('wish'))words.say(at('That was the jump. Houston has waited for it since 1969.','One jump, please'),3,7)
      }else if(seconds>LONG&&!compared&&missions.id!=='leap'){
        // The same speed off the ground, in both places.
        const v=GRAVITY*seconds/2;compared=words.say(at(`You rose ${high(seconds).toFixed(1)} metres, and it took ${seconds.toFixed(1)} seconds. With the same speed off the ground you would rise ${Math.round(v*v/2/EARTH*100)} centimetres at home.`,'Your jump','Calculated for this gravity'),1.9,10)
      }
      tick('leap',Math.round(seconds*100)/100);missions.did('leap',seconds)
    },
    // 'dt' moves things, by no more than a short step for each picture. Whoever reads, waits or
    // looks at the clock has 'real' seconds, however long this computer draws at one picture.
    update(dt,{here,open,active,real=dt}){
      words.update(real)
      helmet?.level(active&&!ride()?.hushed?1:0,active?0:open);helmet?.update(dt,{speed:here?.speed??0,air:!!here?.air})
      // Also when the visitor has gone home meanwhile: an unpacked picture that waits takes twenty megabytes.
      if(witness.on||under.busy)under.step(dt,{reduced:kit.reduced(),sun:world.sun,sky:world.sky})
      if(!active){if(open>0){if(live)set(today.t);views.until(world.clock)}return}
      // In Eagle there is nothing else to do. Whoever goes home from there finds the
      // clock as it was.
      const aboard=!!ride()?.on;for(const id of ['seen','cuff'])if(el(id).hidden!==aboard)el(id).hidden=aboard
      if(ride()?.update(dt,real)&&ride().on){
        back??=goal??clock;halt();up=lately=0;cuff=telling=false;words.frame(0);set(ride().clock)
        if(wind!==null){wind=null;words.wind(0)}
        if(witness.on){witness.show(false);el('seen').setAttribute('aria-pressed','false')}
        witness.update(9,clock);stops?.update(real,here,{hidden:true});missions.update(real,{hidden:true});return
      }
      const before=clock
      since+=real;if(last)walked+=Math.hypot(here.x-last.x,here.z-last.z);last={x:here.x,z:here.z}
      if(goal!==null&&leap)crossing(real)
      else if(goal!==null){
        turned=Math.min(1,turned+real/(kit.reduced()?.01:1.9))
        set(from+(goal-from)*smooth(0,1,turned));if(turned>=1){goal=null;radio?.moved()}
      }else if(live&&back===null)set(today.t) // it goes on while the museum pauses
      else if(rush){
        const {at:then,goes,when,until}=rush
        set(Math.min(until,clock+real*rush.pace(clock)))
        if(before<then&&clock>=then)words.say(at(goes?`That was the last of the Sun, for two weeks. The light that is left comes from the Earth. Come back on ${when} and see it happen.`:
          `That is the first of the Sun, after two weeks of night. Come back on ${when} and see it happen.`,goes?'The last of the Sun':'The first of the Sun'),3,11)
        if(clock>=until)rush=null
      }
      else{
        // While a tape runs, the clock is the tape's. A slow computer cannot
        // pull the two apart. Where the sound of the computer stands still, the time does
        // not, and a tape that goes on much later is out of its minute.
        const tape=radio?.clock??null
        stuck=tape!==null&&tape===spun?stuck+real:0;spun=tape
        if(tape!==null&&!stuck&&clock-tape>2)radio.moved()
        set(tape===null||stuck>1||Math.abs(tape-clock)>=40?clock+real:Math.max(clock,tape))
      }
      // Whoever stood there while Eagle left has seen it. Whoever only turned the clock has not.
      if(goal===null&&before<LIFTOFF+7&&clock>=LIFTOFF+7&&clock-before<4){tick('liftoff');missions.did('liftoff')}
      // While the hands turn, every minute that they pass is a wrong one.
      if(goal===null){
        radio?.update(real,clock)
        // Nobody stands in silence and wonders why. Where another hint stands, that is read first.
        if(radio?.threading)words.aside('The tape is being threaded.',1,.5)
      }
      if(radio?.lost&&!deaf)deaf=words.say(at('The tape of this minute has not arrived. Without it the radio stays silent.','The radio is silent'),1.2,9)
      if(!radio?.heard)hinted=''
      else if(radio.heard.playing&&radio.heard.id!==hinted){
        hinted=radio.heard.id;tick('radio')
        const r=radio.heard,line=r.caption&&el('notes').checked?'A machine wrote: “'+r.caption+'”':''
        if(!r.stretch&&!words.say({title:r.code==='HR2.25'?'The line to the crew':'The desk in Houston that speaks to the crew',source:print(r.at)+'  ±2.5 s · tape '+r.code,line},2,r.seconds+1.2)&&line)words.aside(line,r.seconds+1.2,2)
      }
      // The words come as they are spoken, and once more when somebody turns back to hear
      // them again. A caption does not wait until the first line is free.
      const w=radio?.words
      if(!w)spoken=''
      else if(w.who+w.text!==spoken){
        spoken=w.who+w.text
        const notes=el('notes').checked,line='“'+w.text+'”',hold=2.6+.075*w.text.length
        // What the printed page means by three stars is said once, where they first stand.
        const stars=!starred&&w.text.includes('***')&&(notes||!el('unmarked').checked),mean=stars?'. Three stars: nobody could write these words down':'',read=hold+3*stars
        const first=words.say({title:NAMES[w.who],source:print(clock)+'  ±2.5 s · '+(w.page?'NASA’s transcript, page '+w.page:'a machine wrote this down')+mean,line:w.page||notes?line:'Talk in the control room. The crew could not hear it.'},2,read)
        if(!first&&notes)words.aside(NAMES[w.who]+': '+line+mean,read,2)
        starred||=stars&&(first||notes)
      }
      if(clock<WISH[0]-30||clock>WISH[1]+60)wish=0
      else if(!wish&&clock>WISH[0]+28&&goal===null&&!radio?.heard?.playing){wish=1;words.say(at('Nobody passed the wish on, and the crew climbed the ladder. You are standing here. Jump.','One jump, please'),3,9)}
      views.update(real,{x:here.x,z:here.z,yaw:here.yaw,moving:here.speed>.25||here.air,clock:goal??clock})
      if(back!==null&&!views.match){to(back);back=null}
      stops?.update(real,here,{eye:eye.position,turning:goal!==null,hidden:up>.5})
      witness.work(witness.on?12:1.5);witness.update(real,clock,{reduced:kit.reduced()})
      if(telling){intro-=real;patience+=real;if(witness.ready&&intro<=0&&(under.state!=='coming'||patience>5))tell()}
      if(call){
        call.t+=real
        if(call.t>call.way*2){
          const {n,way,km,look,story}=call,r=kit.reply?.({call:{n,way,km},look,story})??{title:'The Earth',text:'Your call has reached the Earth.'}
          words.say({title:r.title??'Your companion',source:(way*2).toFixed(1)+' s later',line:r.text},3,Math.max(8,r.hold??0))
          call=null;missions.did('call',way*2)
        }
      }
      // Nobody can hold their arm back for ever.
      if(wind!==null){if(!world.part('throw')?.held)wind=null;else if((wind+=real)>1.8)loose(1);words.wind(wind===null?0:clamp(.2+wind*.8,0,1))}
      // The camera comes up. Its square is what will be on the film.
      if(here.inspecting||here.air&&here.leap||views.match)cuff=false
      up=clamp(up+(here.inspecting&&!views.match?real:-real)/.3,0,1);motor=Math.max(0,motor-real)
      // The Sun dazzles whoever looks its way: an eye a little, and the camera as it did the crew's.
      const lens=views.match?1:up
      world.lens=lens;world.glare+=(.5+.5*lens-world.glare)*(1-Math.exp(-dt/.4))
      if(here.inspecting&&up>.4)words.hush(el('notes').checked?1.9:2)
      words.frame(up>.5?square(eye,kit.height()):0,String(magazine.left))
      drum.update(real,here,clock<GONE,!!views.match);sink(smooth(0,1,views.held))
      // When the prints that answered a word are gone, so are the places they led to.
      const asked=seek.shown.length;seek.update(real,eye.position);if(asked&&!seek.shown.length)views.answer()
      labels.update(real,clock,hint>0&&!views.match&&!here.air&&goal===null&&!cuff&&!stops?.quiet)
      if(labels.seen.size!==shown)tick('label',shown=labels.seen.size)
      if(cuff)cloth.draw(clock,missions.page)
      const hands=world.part('hands')
      hands?.cuff?.(cuff?1:0,cloth.texture);hands?.camera?.(up)
      // The eye stays where the lens was, and whoever draws the photograph across turns only the
      // body. Their own sleeve would come in from the side.
      hands?.hide?.(views.held>.5)
      if(far)tick('stone',Math.round(far.metres*10)/10)
      const rim=east?Math.hypot(here.x-east.x,here.z-east.z)-east.d/2:99
      if(rim<5)tick('crater')
      if(rim<2)missions.did('crater')
      // Whoever has one finger, or presses one key after the other, has let the camera go by
      // then. The shutter waits for them for as long as they stand still.
      lately=up>.8?3:here.speed>.2||here.air?0:Math.max(0,lately-real)
      offer=up>.5||lately>0?null:choice()
      // The words about a photograph stand beside it, and whoever draws it across has begun to
      // compare: then they go.
      const hung=views.match
      if(hung?.id!==hangs){hangs=hung?.id;matched=0;edge=null;drawn=false;el('dispatch').classList.toggle('beside',!!hung)}
      if(hung&&(matched+=real)>6.5&&!drawn){edge??=hung.edge;drawn=Math.abs(hung.edge-edge)>.08}
      // What goes on with a walk has a button of its own, under the slip.
      stops?.key(!!offer?.slip);words.prompt(offer?.slip?'':offer?.[0]??((up>.8||lately>0)&&!leap?'Take the picture':''),cuff,matched>7)
      // A walk that somebody laid out goes first. While a photograph or the raised camera fills
      // the view, only the mission that is about it stays.
      const free=!stops||stops.over,led=free&&missions.phase!=='off'
      missions.update(real,{free,hidden:!!views.match||cuff||up>.5&&missions.id!=='picture'})
      if(fresh>1&&(fresh-=real)<=1){
        fresh=0;const w=where('landed')
        if(w)words.say(at(`The ring on the ground is where you came down yourself: ${Math.max(1,Math.round(w.metres))} metres away, ${side(w.turn)}.`,'Your own landing','Calculated by the museum'),3,8)
      }
      // The first words come before what a thing in view has to say. The other hints wait until
      // nothing else is there. Each is told once.
      if(since>1.6&&hint<1){
        const eagle=`Eagle is ${side(toward({x:0,z:0}).turn)}.`
        if(words.say(at(brought?'This is where the photograph was taken. '+eagle:'Here the photograph was taken. Buzz Aldrin stood in front of you, and nobody stands in for him. '+eagle),1.6,8.5))hint=1
      }
      else if(stops?.reading){}
      // Whoever is led through the missions has enough to read at first.
      else if(since>(led?26:9)&&hint<1.5){
        // Whoever knows the way back dares to go far.
        const home=where('way-back')
        if(words.say(at(`${home?`The way home stands ${side(home.turn)}. `:''}The ground is rebuilt from photographs and measurements. There is no air, so nothing out here makes a sound.`),1,10)){hint=1.5;calm=since+10}
      }
      else if(since>18&&since>=calm&&hint===1.5){
        // The missions show how everything is done. Whoever has put them away reads it here once.
        const glass=kit.device?.coarse,keys=glass?'A short tap jumps. Rest a finger to raise the camera, then tap with the other thumb.':'Space jumps, and higher if you hold it. Hold F, then press E: that takes a picture. Shift runs.'
        if(led)hint=letter&&!plan?4:6
        else if(words.say(at(keys+` ${glass?'“Missions”':keycap('KeyM')} shows what there is to do.`,'Out here'),1,12)){hint=2;calm=since+12}
      }
      // Each of these waits until the one before it has been read.
      else if(since<calm){}
      else if(since>28&&hint===2){hint=3;calm=since+9;if(clock<GONE&&radio&&!radio.covered(clock))words.say(at(kit.device?.coarse?'The museum has no tape of this minute. The arrows beside the clock turn it to an hour with a tape.':'The museum has no tape of this minute. The keys [ and ] turn the clock to an hour with a tape.','The radio is silent'),1,9)}
      else if(since>40&&walked>14&&hint<4){hint=4;calm=since+9;words.say(at('Whatever throws no shadow was put here by the museum. The small pins mark places where a camera stood.','Out here'),1,9)}
      else if(since>75&&hint===4&&!letter&&!acts.has('word')){hint=5;words.say(at((kit.device?.coarse?'Tap “Guide” and type: photographs of shadow.':'Press / and type one word.')+' The photographs that show it answer from where they were taken.','Out here'),1,9)}
      else if(since>58&&letter&&!plan&&hint===4&&!magazine.shots.length){hint=5;words.say(at(`You can send one back. Raise the camera and take a picture. ${page} makes a link of it.`,'A photograph for you'),1,9)}
    },
    // A new film. What the old one showed of the ground goes with it.
    fresh(){magazine.clear();witness.forget();for(const shot of magazine.shots)if(shot.position)witness.add({...shot,...OWN})},
    // Nothing is left of what the visitor did out here, except their pictures.
    forget(){
      list.clear();missions.forget();found.clear();seenHours.clear();labels.seen.clear();acts.clear();magazine.forget()
      shown=calls=longest=boots=early=0;far=null
    },
    // The photograph from the link, made here.
    develop(){if(letter)sheet??=expose(letter);return sheet&&{canvas:sheet,t:letter.t}},
    // A picture that the visitor took, as a place to stand on. Null when there is none.
    mine,
    // One of the visitor's own pictures, for a link. Null when it was taken too far out.
    card(i){const s=magazine.shots[i];return s?.position&&reaches(s.position)?{photo:pack(s,world.ground.height),walk:s.way??''}:null},
    // Moves the finished eye: see views.js.
    hold:e=>views.hold(e),
    snapshot:()=>({clock,goal,done:list.done,cuff,stops:stops?.snapshot()??null,mission:missions.snapshot(),near:views.near?.pose.id??null,match:views.match,pictures:magazine.shots.length,radio:radio?.heard?.id??null,covered:!!radio?.covered(clock),found:[...found],seen:witness.on&&{taken:witness.taken,of:witness.total,ready:witness.ready,share:witness.ready?+witness.share().toFixed(3):null,lying:witness.lying,flat:under.state,busy:under.busy},prompt:!el('act').hidden&&el('act').lastElementChild.textContent}),
    dispose(){witness.dispose();under.dispose();stops?.dispose();missions.dispose();views.dispose();drum.dispose();seek.dispose();landfall.dispose();cloth.dispose();magazine.dispose();radio?.stop();helmet?.dispose()}
  }
}
