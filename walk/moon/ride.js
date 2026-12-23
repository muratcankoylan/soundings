// The last minutes of the landing, from the commander's place. First as it was: the
// tape gives the second, and landing.js knows where Eagle was in that second. A
// visitor may take the stick at any moment. Then the tape ends, because no voice is
// played at a time that is not its own, and pilot.js flies on from exactly where
// the ship was.
import {createApproach,stir,AXIS} from './approach.js'
import {createCabin} from './cabin.js'
import {createPilot,course,LIMITS,TAKEOVER} from './pilot.js'
import {tape,CONTACT,STOP,FEET,LAST} from './landing.js'
import {toSite} from './lander.js'
import {unfold} from './radio.js'
import {print,clamp,smooth} from './frame.js'

export const LAND=unfold([tape])[0]
export const BEGIN=LAND.at-1.6,END=LAND.at+LAND.seconds
export const WEST=Math.PI/2 // the way in which Eagle flies, as the angle of a visitor's eyes
const LOW=369868            // 102:44:28, NASA SP-4029: the lamp for the fuel lights up. ‘Low level’ was said later.
const PATIENCE=20           // seconds that were left after the count, to land or to turn back (Apollo 11 Lunar Surface Journal)
const CALLS=[60,30,0]       // what the control room said, in seconds left
const SETTLE=1.3            // seconds in which the last dust falls
// The first words need so many seconds. Eagle comes from so much farther out the first time, and
// nobody has to read them in the black. LONGEST is what somebody waits there for a ground that
// does not get ready.
const READ=6.5,LONGEST=30
// With one key at a time only one order works: first sink slower, then stop. The other way
// round Eagle is on the ground before it has stopped. At this rate, in feet a second, the time
// is enough from any height. A key that is held clicks after GRIP seconds and then every AGAIN,
// but no further than that: whoever reads the numbers a moment late would hang in the air.
const SINK=5,GRIP=.36,AGAIN=.33
const LOW_ENOUGH=130        // metres. From here the ring on the ground is drawn, and the words speak of it
// How Eagle stands since then, on ground that falls to the east (lander.js), in the words
// of the flight: the place of the point about which it leans, and its angles.
export const REST=(()=>{
  const at=toSite(0,AXIS,0),[left,ahead]=[[1,0,0],[0,0,1]].map(p=>{const a=toSite(...p),b=toSite(0,0,0);return a.map((v,i)=>v-b[i])}),lean=Math.asin(ahead[1])
  return {x:at[0],z:at[2],up:at[1]-AXIS,lean,roll:Math.asin(left[1]/Math.cos(lean)),heading:(Math.atan2(ahead[0],-ahead[2])*180/Math.PI+360)%360}
})()

// What the words on the tape are about: seconds on the tape, the museum's line, and
// the mark on the window that is lit. Sources: landing.js for the calls; NASA TN
// D-6846 for the change to manual control at 410 feet; the marks and the probes as
// in cabin.js and pilot.js. The alarm: Peter Adler,
// https://nasa.gov/wp-content/uploads/static/history/alsj/a11/a11.1201-pa.html
export const NOTES=[
  [.6,'An alarm. The computer has more to do than it has time for. It starts again with what matters most, and flies on.'],
  [3.4,'',35],
  [10.5,'“33 degrees”: look along the mark that the museum has lit. The computer will land where it points, among the boulders of a crater.',33],
  [20.5,'Aldrin reads out the height in feet, and how many feet Eagle sinks in a second.',0],
  [37.6,'Armstrong has taken the stick. He lets Eagle lean back less, and so it flies on, over the crater.'],
  [45.1,'On the panel to the right, two needles show the speed over the ground. They stop at twenty feet a second. Eagle is faster.'],
  [59.5,'That is 270 feet. The hundreds are missing here, and in the next height too.'],
  [67,'The small dark patch far ahead is Eagle’s own shadow. The Sun stands low behind you.'],
  [107.6,'Five percent of the fuel is left: enough for about a minute and a half.'],
  [124.2,'Sixty seconds. When they are over, Eagle has twenty more to land, or must turn back.'],
  [139.6,'The engine blows the dust away on all sides. Without air it cannot swirl.'],
  [146,'Eagle stands 15 degrees to the left of its way. Nobody wrote down when it turned. Here it turns now.'],
  [153,'Watch the panel to the right. When a probe under one of the feet touches the ground, a blue lamp comes on.'],
  [162.1,'The blue lamp is on: a thin probe under one of the feet has touched the ground.'],
  [199,'When the blue lamp came on, twenty-two seconds of the count were left.']
]
const mix=(a,b,k)=>a+(b-a)*k,feet=v=>Math.round(v/FEET),many=(n,one,more=one+'s')=>n+' '+(n===1?one:more)
// Kilometres an hour. Rounded up beyond a limit and never up to it from below, so that no
// number stands at its limit and is too much all the same.
export const hourly=(v,limit)=>{const most=Math.round(limit*3.6);return v>limit?Math.max(most+1,Math.ceil(v*3.6)):Math.min(most,Math.round(v*3.6))}

// The course of things. 'view' draws it (see createSeat), 'words' writes, 'radio'
// and 'ear' may be missing. 'landed' hears how a flight by hand ended, and 'out' is
// called when the visitor wants to go outside.
export function createRide({view,words,names={},radio=()=>null,ear=()=>null,height,stones=()=>[],record=()=>{},captions=()=>true,coarse=false,keycap=code=>code.slice(3),landed=()=>{},out=()=>{}}){
  let phase='off',clock=BEGIN,pilot=null,from=0,veil=0,dark=false,then=null,wait=0,ready=false,job=0
  let said=-1,noted=-1,point=0,stick={fore:0,right:0},held={},result=null,since=0,thump=0,dial='',first=true,called=0
  // Read the label once, the ring still to explain, seconds without a button, seconds until the next numbers.
  let boarded=false,teach=false,still=0,calm=0,laid=0
  // Whether the first picture is drawn, still in the black, and the visitor knows that the tape is missing.
  let drawn=false,mute=false
  // The second on the tape when it was last looked at, for how long it has stood there, and
  // for how long the visitor has read what helps against that.
  let spun=null,stuck=0,asked=0
  // Whether the hands have been still since the visitor took the stick, for how long they have
  // used it, seconds until a held key clicks again, and whether nobody could stand below.
  let idle=false,busy=0,grip=GRIP,lost=false
  // A landing that broke the legs, until it is dark and the words come, and how it falls.
  let hit=null,fall=null
  const state={}
  const say=(title,line,seconds,source='')=>words.say({title,source,line},3,seconds)
  const stop=()=>coarse?'drag down on the left':'hold '+keycap('KeyS'),onward=()=>coarse?'drag up on the left':'hold '+keycap('KeyW')
  // In the order that works. 'down' is how fast Eagle sinks now, in metres a second.
  const help=down=>feet(down)>SINK?`${coarse?'Tap':'Hold Space'} until you read “down ${SINK}”. Then ${stop()} until you read “forward 0”.`
    :`Eagle sinks slowly enough. ${stop().replace(/^./,c=>c.toUpperCase())} until you read “forward 0”.`
  const broken=()=>phase==='down'&&!result.good
  // Black, and in the black the next thing.
  function cut(next){then=next;dark=true}
  function begin(){
    const mine=++job
    if(phase==='off')view.begin()
    phase='waiting';clock=BEGIN;pilot=result=hit=null;veil=1;dark=true;then=null;wait=stuck=asked=0;spun=null;ready=drawn=mute=false;said=noted=-1;point=0;since=still=0;stick={fore:0,right:0}
    words.hush();words.aside();words.prompt('')
    words.say({title:'The last minutes',source:'Eagle, at the left window',line:'You stand where Neil Armstrong stood. The voices are the tape. Ground and ship are rebuilt, and so is the way between the numbers that Aldrin reads out.'},2,8)
    radio()?.enable(true);radio()?.moved?.();record('outside/ride','begin')
    Promise.resolve(view.ready?.()).catch(()=>{}).then(()=>{if(mine===job)ready=true})
  }
  function take(t=clock){
    radio()?.enable(false)
    pilot=createPilot({height,stones,takeover:clamp(t,LAND.at,CONTACT-4)});from=clock=clamp(t,LAND.at,CONTACT-4)
    phase='yours';result=hit=null;since=0;point=0;called=CALLS.findIndex(n=>n<LAST-clock-13);held={};words.hush();words.aside();words.prompt('')
    idle=lost=false;busy=0
    record('outside/ride',first?'own':'again')
    say('Eagle is yours',help(pilot.descent),5,'The tape ends here')
    first=false;teach=true
  }
  function leave(){
    veil=0;view.fade(0)
    if(phase==='off')return
    ++job;phase='off';pilot=then=hit=null;dark=false;ear()?.engine?.(0);words.aside();words.prompt('');view.end()
    // It fell silent when the visitor took the stick. Outside it speaks again.
    radio()?.enable(true)
  }
  // One who has come down reads what the legs would have said to it.
  function judge(r){
    // Rounded up, so that no number stands at its limit and is too much all the same.
    const tenth=v=>(Math.ceil(v/FEET*10-1e-6)/10).toFixed(1),down=tenth(r.down),over=tenth(r.over),far=Math.round(r.far),left=Math.round(r.left)
    record('outside/ride',r.good?'landed':'broken');landed(r)
    if(r.good)return say('You are down',`${down} feet a second down and ${over} across, ${far<9?'right where Eagle stood':many(far,'metre')+' from where Eagle stood'}, with ${many(left,'second')} to spare. Eagle itself came down at 1.8 and 2.2, and had 22 when its lamp came on.${r.bell>.03?' The soil reaches into the engine bell. It was made thin, so that it would crumple and not tip the ship.':''} ${coarse?'The arrow after the clock takes':'The key ] takes'} you outside, where a ring marks your place.`,30,'Calculated by the museum')
    // Three sentences: how fast, what broke, and what helps.
    const d=hourly(r.down,LIMITS.down),o=hourly(r.over,LIMITS.over),slow=`Eagle was slow enough: ${d} kilometres an hour down and ${o} over the ground.`,on=`Where the ring is broken, ${onward()} and fly on.`
    const [ahead,right]=r.go,[key,finger,word]=Math.abs(right)>Math.abs(ahead)?right>0?[keycap('KeyA'),'left','right']:[keycap('KeyD'),'right','left']:ahead<0?[keycap('KeyW'),'up','back']:[keycap('KeyS'),'down','forward']
    say('Not like this',r.over>LIMITS.over?`Eagle still flew ${o} kilometres an hour over the ground, and came down at ${d}. The legs were built for 4 over the ground, a walking pace, and for 11 down. `+
        (word==='forward'?`First ${coarse?'tap':'hold Space'} until you read “down ${SINK}”, then ${stop()} until you read “forward 0”.`:`${coarse?'Drag '+finger+' on the left':'Hold '+key} until “${word}” is down to 0, and only then come down.`)
      :r.down>LIMITS.down?`Eagle came down at ${d} kilometres an hour, and flew ${o} over the ground. The legs were built for 11 down, like a jump from a chair on Earth. ${coarse?'Tap':'Hold Space'} sooner, until you read “down ${SINK}”.`
      :r.boulder?`${slow} But a boulder ${r.boulder.toFixed(1)} metres wide lay under it, and because of such boulders Armstrong flew on. ${on}`
      :`${slow} But the ground tips by ${Math.ceil(r.slope)} degrees here, and 12 was the limit. ${on}`,30,'Calculated by the museum')
  }
  const act=()=>phase==='tape'?clock>LAND.at+2&&clock<CONTACT-6?'Fly it yourself':clock>LAND.at+205?'Fly it yourself':''
    :phase==='yours'?pilot.state.contact?'Stop the engine':'Come down faster':still>0?'':phase==='down'||phase==='over'?pilot?'Fly it again':'Fly it yourself':''
  function press(){
    if(then||phase==='waiting'||still>0)return
    if(phase==='tape'){if(!act())return;if(clock<CONTACT-6)take();else cut(()=>take(TAKEOVER))}
    else if(phase==='yours'){idle=true;busy=busy||1e-6;if(pilot.state.contact)pilot.stop();else pilot.click(-1)}
    else cut(()=>take(TAKEOVER))
  }
  // Once for each press, however long the key is held.
  function edge(name,now,what){if(now&&!held[name])what();held[name]=now}
  function speak([,who,page,text]){
    const line=page||captions()?'“'+text+'”':'Talk in the control room. The crew could not hear it.'
    if(who==='C'){const heard=captions()?(names.C??'Houston')+'. A machine wrote: '+line:line;words.aside(heard,Math.max(5,1+heard.length/15),2)}
    else words.say({title:names[who]??who,source:print(clock)+'  ±2.5 s · NASA’s transcript, page '+page,line},2,3+.07*text.length)
  }
  // The feet do not touch all at once. The ship tips over until it lies on the slope with
  // all four, and then the legs give way. How far it has come with the one and the other.
  function settle(to,tipped,sunk){
    for(const n of ['x','z','lean','roll','heading'])state[n]=mix(state[n],to[n],tipped)
    state.height=mix(state.height,to.height,sunk);state.rest=tipped
  }
  // As it was.
  function original(dt){
    // While the tape runs, the clock is the tape's. Without sound it goes by itself, and also where
    // a browser lets nobody hear anything before the first key or finger. When that has come, the
    // voices are looked up anew, for each has its own second.
    const r=radio(),t=r?.clock??null
    stuck=t!==null&&t===spun?stuck+dt:0;spun=t
    if(t!==null&&!stuck&&clock-t>2)r.moved?.()
    clock=t!==null&&stuck<=1&&Math.abs(t-clock)<40?Math.max(clock,t):clock+dt
    const at=clock-LAND.at,i=LAND.words.findLastIndex(w=>w[0]<=at+.12),j=NOTES.findLastIndex(n=>n[0]<=at)
    if(i>said){said=i;speak(LAND.words[i])}
    if(j>noted){noted=j;const [,line,mark=0]=NOTES[j];point=mark;if(line)words.aside(line,Math.max(7.5,1+line.length/15))}
    const f=course(clock),stopped=clock-STOP
    Object.assign(state,{x:f.x,z:f.z,height:f.height,above:f.height,heading:f.heading,lean:f.lean,roll:f.roll,descent:f.down,forward:f.forward,right:f.right,
      thrust:stopped<0?1:0,dust:stir(f.height)*clamp(1-stopped/SETTLE,0,1),program:clock<LAND.at+27?'64':'66',
      contact:clock>CONTACT&&clock<STOP+9,low:clock>LOW,left:LAST-clock,since:stopped,wreck:-1,fore:0,aside:0,ahead:null})
    settle({...REST,x:f.x+REST.x,z:f.z+REST.z,height:REST.up-height(0,0)},smooth(-.9,.6,stopped),smooth(-.4,1,stopped))
    // What was said after the tape does not belong to this window.
    if(clock>END)radio()?.enable(false)
    if(clock>END+2){phase='over';words.aside();say('Eagle has landed',`The hatch opened six hours and twenty-one minutes later. ${coarse?'The arrow after the clock takes':'The key ] takes'} you outside.`,20,print(clock)+' mission time')}
  }
  // Fingers cannot hold a tap. Whoever goes on tapping although they have asked for enough has
  // only not read it yet.
  function slower(){const s=pilot.state;if(!(coarse&&s.rate<=(SINK+.1)*FEET&&pilot.descent>s.rate+1.5*FEET))pilot.click(1)}
  function own(dt){
    const p=pilot,s=p.state,was=s.down,go=[p.forward,p.right]
    if(!was){
      if(busy)busy+=dt
      if(held.jump&&!s.contact&&(grip-=dt)<=0){grip+=AGAIN;if(s.rate>(SINK+.1)*FEET)p.click(1)}
      p.update(dt,stick);clock=from+s.seconds
    }
    const h=Math.max(0,p.height),ahead=s.contact?null:p.ahead()
    since=s.stopped?since+dt:0;laid=s.down&&was?laid+dt:0
    Object.assign(state,{x:s.x,z:s.z,height:s.y,above:h,heading:s.heading,lean:s.lean,roll:s.roll,descent:p.descent,forward:p.forward,right:p.right,rest:0,
      thrust:s.thrust,dust:stir(h,s.stopped?1:s.thrust)*(s.stopped?clamp(1-since/SETTLE,0,1):1),program:'66',contact:s.contact,low:s.left<LAST-LOW,left:s.left,since:s.down&&p.result.good?laid:-1,
      wreck:s.down&&!p.result.good?laid:-1,fall,fore:stick.fore,aside:stick.right,ahead})
    // Where the legs give way nothing comes to rest. It goes dark while the jolt still lasts.
    if(broken()&&laid>=.1)dark=true
    // Wherever somebody else lands, Eagle rests on the slope that it finds there.
    if(s.down&&p.result.good){
      const {lean,roll}=s.stand,a=s.heading*Math.PI/180,back=-AXIS*Math.sin(lean),right=AXIS*Math.sin(roll)
      settle({...s.stand,x:s.x+Math.sin(a)*back+Math.cos(a)*right,z:s.z-Math.cos(a)*back+Math.sin(a)*right,heading:s.heading},smooth(0,.9,laid),smooth(.1,1.1,laid))
    }
    if(was)return
    // Small rockets turn the ship. The crew heard them as knocks.
    thump=Math.max(0,thump-dt);if(!s.down&&thump<=0&&Math.hypot(stick.fore,stick.right)>.2){thump=.42;ear()?.step?.({impact:.15})}
    if(!was&&s.down){
      result={...p.result,go};phase='down';still=4;words.aside();dial=''
      for(let i=result.good?1:3;i--;)ear()?.step?.({impact:1.1,leap:true})
      if(result.good)return judge(result)
      // It falls the way it flew, or down the slope.
      const [a,b]=result.over>1?go:[-s.stand.lean,s.stand.roll],l=Math.hypot(a,b)||1
      hit=result;fall={lean:-a/l,roll:b/l};state.wreck=0;state.fall=fall;words.hush();return
    }
    // The two calls of the control room, as writing: nobody ever spoke them to this flight.
    const left=Math.ceil(s.left)
    if(!s.contact&&s.left<=CALLS[called]){
      const n=CALLS[called++]
      // The help stays for as long as nobody has touched a key. The numbers below tell the time as well.
      if(!busy);
      else if(n)say(n+' seconds','After that, twenty more to land or to turn back.',5,'What Houston would say now')
      else say('The count is over','Land within twenty seconds, or turn back.',6,'What Houston would say now')
    }
    if(s.left<-PATIENCE&&!s.contact){phase='over';dark=true;still=4;words.aside();record('outside/ride','off');say('Called off','The time is used up. You would have to leave the legs behind and fly back up to Michael Collins in Columbia. Try again.',30,'Calculated by the museum');return}
    const v=feet(p.forward),r=feet(p.right),d=feet(p.descent)
    // Whoever has stopped over ground on which Eagle cannot stand flies on until it can.
    const speed=Math.hypot(p.forward,p.right);lost=!!ahead&&!ahead.fit&&h<LOW_ENOUGH&&(lost||speed<2*LIMITS.over)
    const text=[many(feet(h),'foot','feet'),d<0?'up '+-d:'down '+d,v<0?'back '+-v:'forward '+v,Math.abs(r)>0?(r>0?'right ':'left ')+Math.abs(r):'',left>0?'land within '+many(left,'second'):'no time',
      lost?(ahead.boulder?'boulders':'too steep')+' in the ring, fly on':h<60&&speed>LIMITS.over?'too fast over the ground':h<60&&p.descent>LIMITS.down?'sinking too fast'
        :ahead&&h<30&&Math.hypot(ahead.x-s.x,ahead.z-s.z)<.8*(h+5.15)?'the ring is right below you':''].filter(Boolean).join(' · ')
    // Nobody can read numbers that change with every picture.
    calm-=dt;if(text!==dial&&calm<=0){calm=.4;dial=text;words.aside(text,3)}
    if(teach&&busy>6&&ahead&&h>9&&h<LOW_ENOUGH){teach=false;say('The ring',`The ring is where you would come down now. If it is broken, Eagle could not stand there: ${onward()} and fly on.`,12)}
  }
  return {
    begin,take,leave,state,
    get on(){return phase!=='off'},get phase(){return phase},
    // After a hard end nothing is heard either, until the visitor goes on.
    get hushed(){return broken()&&veil>=1},
    // Nothing of the ground can be drawn yet. See draw() in index.js.
    get blank(){return phase==='waiting'&&!drawn},get clock(){return clock},get pilot(){return pilot},get result(){return result},
    // The visitor's hands, as body.js reports them: see fly() in index.js.
    steer({forward=0,across=0,jump=false,hurry=false,crouch=false}={}){
      stick={fore:clamp(forward,-1,1),right:clamp(across,-1,1)}
      if(!jump)grip=GRIP
      if(phase!=='yours'||then)return void(held={jump,down:hurry||crouch})
      if(!jump&&!hurry&&!crouch&&!forward&&!across)idle=true
      else if(idle&&!busy)busy=1e-6
      edge('jump',jump,()=>pilot.state.contact?pilot.stop():slower());edge('down',hurry||crouch,()=>pilot.click(-1))
    },
    key(code){
      if(code==='KeyE')press()
      else if(code==='BracketLeft'&&!then&&phase!=='waiting')cut(begin)
      else if(code==='BracketRight'&&!then)cut(()=>{leave();veil=1;view.fade(1);out()})
    },
    // True while there is something of it to see, even the last of the black. 'dt' is for the
    // ship in the visitor's hands: no more than a short step for each picture. The tape and
    // whoever waits have 'real' seconds.
    update(dt,real=dt){
      if(phase==='off'){if(veil>0){veil=Math.max(0,veil-real/.8);view.fade(smooth(0,1,veil))}return veil>0}
      veil=clamp(veil+(dark?real/.35:-real/.9),0,1);view.fade(smooth(0,1,veil));still=Math.max(0,still-real)
      // First it is dark and still, and then the words come. They stay, for there is nothing else.
      if(hit&&veil>=1){const r=hit;hit=null;judge(r)}
      if(phase==='down'&&dark&&!hit||phase==='yours'&&!busy)words.stay?.(4)
      if(then&&veil>=1){const next=then;then=null;dark=false;next();if(phase==='off')return true}
      if(phase==='waiting'){
        wait+=real;clock=Math.min(BEGIN,BEGIN-(boarded?0:READ)+wait);original(0);words.stay?.(5)
        // The picture comes as soon as the ground is there. On a slow computer the first one takes
        // seconds, so that is drawn in the black.
        if(drawn||wait>LONGEST){phase='tape';dark=false;boarded=true;words.aside()}
        else{
          drawn=ready
          // Nobody should wonder in the black why nothing comes.
          if(wait>3||real>.5)words.aside('The ground is being made ready.',4)
        }
      }else if(phase==='tape'){
        if(!then)original(real)
        // Nor why nobody speaks. The picture does not wait for the tape.
        const r=radio()
        if(stuck>1&&asked<12){asked+=real;words.aside(`${coarse?'Tap':'Click'} once, and you will hear the voices.`,1,2)}
        else if(r&&!r.set&&!r.heard){
          if(r.lost&&!mute){mute=true;words.aside('The tape has not arrived yet. You can read what was said.',7,2)}
          else if(!r.lost&&noted<0)words.aside('The tape is being threaded.',1)
        }
      }
      else if(phase==='yours'||pilot?.state.down){if(!then||phase==='down')own(dt)}
      else if(state.since>=0)state.since+=dt
      radio()?.update(real,phase==='waiting'?BEGIN:clock)
      ear()?.engine?.(phase==='waiting'||veil>=1?0:state.thrust)
      state.clock=print(clock);state.point=point
      view.pose(state,dt)
      words.prompt(then?'':act())
      // What to do at the stick can be read before anybody takes it, wherever no note stands.
      if(phase==='tape'&&act())words.aside('At the stick: '+help(clock<CONTACT-6?state.descent:9*FEET).replace(/^./,c=>c.toLowerCase()).replace(/^eagle/,'Eagle'),1,.5)
      return true
    }
  }
}

// Where the legs give way there is one hard jolt, and the ship stays as it fell: how far it
// leans and sinks t seconds after that. None of it for whoever asked for less motion.
export function jolt(t,fall,still=false){
  const k=t>=0&&!still?1-Math.exp(-t*14)*Math.cos(t*22):0
  return {lean:.2*k*(fall?.lean??0),roll:.2*k*(fall?.roll??0),dip:-.35*k}
}

// What the eye sees of it: the ship around the visitor, the ground below, and the
// ring on the ground.
export function createSeat({T,renderer,world,camera,quality,reduced=()=>false}){
  const approach=createApproach({T,renderer,world}),cabin=createCabin({T,quality}),{film,scene,ground}=world
  approach.ship.add(cabin.group)
  const look=new T.Euler(0,0,0,'YXZ'),turn=new T.Quaternion(),place=new T.Vector3(),shade=new T.Color()
  // Closed where Eagle could stand, broken where it could not.
  const plane=new T.PlaneGeometry(14,14).rotateX(-Math.PI/2),paint=new T.ShaderMaterial({
    uniforms:{broken:{value:0},alpha:{value:0}},transparent:true,depthWrite:false,side:T.DoubleSide,
    blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,
    // A little nearer than it is, so that small hills do not cover it. The window's frame does.
    vertexShader:'varying vec2 at;void main(){at=position.xz;gl_Position=projectionMatrix*vec4((modelViewMatrix*vec4(position,1.)).xyz*.88,1.);}',
    fragmentShader:`uniform float broken,alpha;varying vec2 at;
      void main(){
        float r=length(at),w=clamp(1.5*fwidth(r),.14,1.6),line=1.-smoothstep(w*.55,w,abs(r-4.9));
        line*=1.-broken*step(.42,fract(atan(at.y,at.x)*1.27324));
        float dotted=1.-smoothstep(w*.7,w*1.2,r);
        gl_FragColor=vec4(vec3(.95,.52,.16)*.62,max(line,dotted*(1.-broken))*alpha);
      }`})
  const ring=new T.Mesh(plane,paint);ring.frustumCulled=false;ring.renderOrder=6.5;ring.visible=false;ring.name='Where it would come down'
  let ready=null
  return {
    approach,cabin,
    begin(){approach.begin();scene.add(ring);cabin.light(1)},
    end(){approach.end();scene.remove(ring)},
    // Every shader of the flight, for the target that it is drawn on.
    ready(){
      if(ready)return ready
      renderer.setRenderTarget(film.target);const all=renderer.compileAsync(scene,camera);renderer.setRenderTarget(null)
      return ready=all
    },
    fade(k){film.uniforms.fade.value=k;film.uniforms.fadeTo.value.setRGB(0,0,0)},
    // Black, and no picture of the ground.
    black(){const alpha=renderer.getClearAlpha();renderer.getClearColor(shade);renderer.setRenderTarget(null);renderer.setClearColor(0x000000,1);renderer.clear();renderer.setClearColor(shade,alpha)},
    pose(s,dt){
      // Whoever asked for less motion leans less, until Eagle has come to rest.
      const calm=reduced()?mix(.3,1,s.rest??0):1,heading=s.heading??270;let lean=s.lean*calm,roll=s.roll*calm
      // The legs give a little and come to rest, or they give way.
      const hard=jolt(s.wreck,s.fall,reduced()),dip=s.since>=0&&s.since<2?-.07*Math.exp(-s.since*5)*Math.sin(s.since*13)*calm:hard.dip
      lean+=hard.lean;roll+=hard.roll
      approach.pose({x:s.x,z:s.z,height:s.height+dip,heading,lean,roll,dust:s.dust,seconds:s.seconds=((s.seconds??0)+dt)%4096,still:s.rest===1},dt)
      cabin.set({...s,height:s.above,lean,roll,heading:(270-heading)*Math.PI/180},dt)
      const a=s.ahead;ring.visible=!!a&&Math.abs(a.x-s.x)<900&&s.above<130
      if(ring.visible){ring.position.set(a.x,ground.height(a.x,a.z)+.35,a.z);paint.uniforms.broken.value=a.fit?0:1;paint.uniforms.alpha.value=.9*clamp(s.above/8,0,1)}
    },
    // The visitor's own look, from inside the ship.
    hold(camera,{yaw,pitch}){
      approach.eye.getWorldPosition(place);approach.eye.getWorldQuaternion(turn)
      camera.position.copy(place);camera.quaternion.copy(turn).multiply(turn.setFromEuler(look.set(pitch,yaw-WEST,0,'YXZ')))
    },
    dispose(){approach.dispose();cabin.dispose();plane.dispose();paint.dispose()}
  }
}
