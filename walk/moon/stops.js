// A walk that somebody laid out for somebody else: see tour.js. The visitor follows it on
// foot. At each place a slip of paper comes up with the words that were written for it.
// Then the clock turns to the second of the next place, and a sign stands there: see
// signpost.js. Whoever comes close to it reads the next slip. Nobody has to walk: the key
// that goes on also takes them there.
//
// The words are text on that slip and on the page behind Escape, and nothing else: no
// link, and no title of a page. The companion is not told them, and no service gets them.
import {unpack,angles} from './postcard.js'
import {ours,signed,closing} from './walks.js'
import {side} from './seek.js'
import {createSign} from './signpost.js'
import {bearing,HATCH} from './frame.js'

const HERE=1.5 // metres. This close somebody is there
const BESIDE=2.6,REST=1.6 // or this close, when something keeps them off and they stand still for so many seconds
const LEFT=12 // metres from the last place. Whoever goes so far has finished
const LOOK=.62 // radians, about a third of what the eye sees at once
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
const POINTS=['north','north-east','east','south-east','south','south-west','west','north-west']
const metres=d=>{const m=Math.max(1,Math.round(d));return m+(m===1?' metre':' metres')}

// The places in their order. Each is the camera of one of the crew's photographs, or one
// like it that a visitor has put there. What was taken from Eagle's window, and what
// nobody knows a place for, leads nowhere and is left out.
export function laid(tour,poses,height){
  const list=[]
  for(const {at,words} of (tour||null)?.stops??[]){
    const crew=/^as11-/.test(at),pose=crew?poses.find(p=>p.id===at&&p.t>=HATCH):unpack(at,height),n=list.length+1
    if(!pose)continue
    const [x,,z]=pose.position,[yaw]=angles(pose.quaternion),id=crew?at:'stop-'+n
    list.push({n,id,crew,words,x,z,yaw,t:pose.t,pose:crew?pose:{...pose,id,name:String(n)}})
  }
  return list
}
// "12 minutes later". Nothing within the same minute.
export function span(seconds){
  const s=Math.abs(seconds),say=(n,one)=>(n===1?(one==='hour'?'an ':'a ')+one:n+' '+one+'s')+(seconds<0?' earlier':' later')
  return s<45?'':s<5400?say(Math.round(s/60),'minute'):s<36*3600?say(Math.round(s/3600),'hour'):s<60*86400?say(Math.round(s/86400),'day'):
    s<700*86400?say(Math.round(s/2629800),'month'):say(Math.round(s/31557600),'year')
}
// How the place b lies to somebody at a: "35 metres west, 12 minutes later".
export function onward(a,b){
  const x=b.x-a.x,z=b.z-a.z,far=Math.hypot(x,z),later=span(b.t-a.t),turn=wrap(b.yaw-a.yaw)
  const where=far>=HERE?metres(far)+' '+POINTS[Math.round(bearing(x,z)/45)%8]:
    later||Math.abs(turn)<LOOK?'the same place':Math.abs(turn)>2.5?'turn round':'turn to the '+(turn>0?'left':'right')
  return [where,later].filter(Boolean).join(', ')
}

// 'turn' moves the clock to a second, 'toward' says how far a place is and which way to
// look, 'foothold' where one can stand there at this hour, and 'between' whether the way back
// into the museum stands before it. 'take' carries the visitor to a place through its
// picture, and 'expose' makes the picture of a place that nobody photographed. 'plan' is
// true for somebody who comes from the map, and has chosen this walk there. 'mark.at' holds
// the place where they were last, and the places that they know, while the page loads anew.
export function createStops({T,world,el,tour,list,words,views,turn,toward,foothold,between,take,expose,plan=false,mark={at:[]},page='The page behind Escape',reduced=()=>false,record=()=>{}}){
  const sign=createSign({T,parent:world.bare,film:world.film,ground:world.ground,reduced}),all=list.length
  const mine=ours(tour),wrote=signed(tour),chose=signed(tour,'Chosen'),given=!mine&&!plan
  const box=el('stop'),paper=el('stop-paper'),count=el('stop-count'),title=el('stop-title'),text=el('stop-words'),by=el('stop-by'),way=el('stop-way'),on=el('stop-on')
  // On the way to place i, there with its slip up, or off this walk.
  const [left,...read]=mark.at
  let i=Math.max(0,list.findIndex(s=>s.n===left)),phase='way',out=false,begun=i>0,back=begun,busy=false
  // The picture through which somebody came still covers the place. For how many seconds
  // the slip has been up, and how long they have stood still.
  let covered=false,since=0,rest=0
  // Where they set out, whether they have walked since then, and where one can stand there.
  let from=null,moved=true,free=null,age=0,was=false
  // How they stood when the slip came up, whether they have looked the way that was meant,
  // and the spots whose photographs they have looked through here.
  let still=null,faced=false,shown='',keyed=false,sheet=null
  const known=new Set(read),looked=new Set(),stood={x:0,z:0,yaw:0,pitch:0}
  // What was written here last. A browser that translates the page puts other words there.
  const laidOut=new Map()
  const put=(node,line)=>{if(laidOut.get(node)!==line){laidOut.set(node,line);node.textContent=line}if(node.hidden!==!line)node.hidden=!line}
  const last=()=>i===all-1,off=(p,q=stood)=>Math.hypot(p.x-q.x,p.z-q.z)
  // For a screen reader, once: see words.js.
  const heard=lines=>{el('told').textContent=lines.filter(Boolean).map(line=>/[.!?…]\W*$/.test(line)?line:line+'.').join(' ')}
  const want=()=>views.prefer(phase!=='off'&&list[i].crew?list[i].id:null)
  function spot(){const s=list[i],[x,z]=foothold(s.x,s.z);free={x,z};age=0;sign.stand(s.n,x,z,s.yaw)}
  function show(which){if(which!==shown){shown=which;box.hidden=!which;paper.hidden=which!=='here';if(which!=='way')put(way,'')}}
  function here(through=false){
    phase='here';begun=true;back=false;covered=through;since=rest=0;still=null;faced=false;looked.clear()
    known.add(list[i].n);mark.at=[list[i].n,...known];want();record('outside/stop',list[i].n)
  }
  function slip(){
    // Through the photograph of this place the eye looks the right way, wherever the head is.
    const s=list[i],aside=wrap(s.yaw-stood.yaw);if(Math.abs(aside)<LOOK*.7||views.match?.id===s.id)faced=true
    put(count,[given&&s.n===1&&(all>1?'A walk for you':'A place for you'),all>1&&s.n+' of '+all,!faced&&(Math.abs(aside)>2.5?'turn round':'look to your '+(aside>0?'left':'right'))].filter(Boolean).join(' · '))
    put(title,s.n===1?tour.title:'');put(text,s.words);put(by,s.words?wrote:chose)
    // A line never ends within “south-east”.
    put(on.lastElementChild,last()?'Finish the walk':`On to ${s.n+1}: `+onward({...stood,t:s.t,yaw:s.yaw},list[i+1]).replace('-','\u2011'))
    on.hidden=false
  }
  function going(){
    const s=list[i],{metres:far,turn:aside}=toward(free),near=far<HERE,where=near?'right here':metres(far)+(begun?', ':' away, ')+side(aside)+(between(stood,free)?', behind the door to the museum':'')
    put(way,begun?(back?'Back to ':'On the way to ')+s.n+' of '+all+': '+where:(given?'A walk that somebody made for you begins ':'The walk begins ')+where)
    put(on.lastElementChild,busy?'One moment …':'Take me there');on.hidden=near&&!busy
  }
  // Off to place k: the clock turns to its second, and the sign stands there.
  function set(k){
    i=k;phase='way';begun=true;back=false;from={x:stood.x,z:stood.z};moved=false;looked.clear();want()
    if(out){turn(list[i].t);spot()}
  }
  async function lead(){
    if(busy)return false
    busy=true
    try{return await take(list[i].id)}finally{busy=false}
  }
  function end(){phase='off';mark.at=[];show('');sign.hide();want()}
  function finish(){
    end();record('outside/stop','end')
    const answer=closing(tour)
    words.say({title:'The end of this walk',source:'',line:`${answer&&answer+' '}That was the last place. Stay as long as you like. On the map of Tranquility Base you can make a walk for somebody else. ${page} leads there.`},3,answer?18:14)
  }
  // They stand and look as they did when the slip came up.
  const calm=()=>phase==='here'&&!!still&&off(still)<.5&&Math.abs(wrap(stood.yaw-still.yaw))<.15&&Math.abs(stood.pitch-still.pitch)<.15
  // What the button under the slip does, and the key while nothing nearer wants it.
  function go(){
    if(busy||!shown)return
    if(phase==='way')return void lead()
    if(last())return finish()
    const {t,yaw}=list[i];set(i+1)
    heard([`On the way to ${list[i].n} of ${all}`,onward({...stood,t,yaw},list[i])])
  }
  return {
    go,sign,
    // What the key would do for the walk: the words and the deed. 'first' while somebody has
    // only just set out and not walked yet, 'calm' while they have not looked round since the
    // slip came up. Nobody turns a page that has only just come.
    get offer(){
      if(!shown||busy||on.hidden||phase==='here'&&since<.8)return null
      return Object.assign([on.lastElementChild.textContent,go],{slip:true,first:phase==='way'&&!moved,calm:calm()})
    },
    // The sign of the key stands on the button while the key does the same.
    key(is){if(is!==keyed)on.toggleAttribute('data-key',keyed=is)},
    // They have looked through the photographs of this spot since they came to this place.
    seen:stand=>phase==='here'&&looked.has(stand),
    // The visitor still reads. Nobody gives a hint beside that.
    get reading(){return out&&phase==='here'&&(covered||since<3+.06*list[i].words.length)},
    // And has not looked round yet. Until then nothing out here has its name put beside the
    // slip: that could be the answer to what somebody asks on it.
    // The visitor has left it, or has come to its end.
    get over(){return phase==='off'},
    get quiet(){return this.reading&&(covered||!still||calm())},
    // Somebody comes out onto the ground, or was taken to a place. Through the picture of
    // the place that they are on the way to, they are there. The easel begins the walk anew
    // for whoever has finished it.
    enter(id=''){
      out=true;free=null;moved=true
      if(id&&id===list[i].id&&(phase!=='off'||i===0))here(true)
      else{if(phase==='here'){phase='way';back=true}want()}
    },
    // The walk waits for them where they left it.
    leave(){
      out=busy=false;show('');sign.hide()
      if(phase==='here'){phase='way';back=true}
      if(phase==='off')i=0
    },
    // 'at' is how the visitor stands. 'turning' while the hands of the clock go round, and
    // 'hidden' while nothing has room beside the picture: the camera is up, or Eagle flies.
    update(dt,at,{eye=at,turning=false,hidden=false}={}){
      Object.assign(stood,{x:at.x,z:at.z,yaw:at.yaw,pitch:at.pitch??0})
      if(!out||phase==='off')return
      // What stands in the way there depends on the second.
      age+=dt;if(!free||was&&!turning||age>5)spot()
      was=turning;rest=at.speed>.06||at.air?0:rest+dt
      if(phase==='way'){
        if(from&&off(from)>HERE)moved=true
        const s=list[i],far=Math.min(off(free),off(s))
        if(!turning&&!busy&&!hidden&&(far<HERE||far<BESIDE&&rest>REST)){here();turn(s.t)}
      }
      // Nothing of the museum's lies on a photograph of the crew that somebody looks through.
      sign.mesh.visible=!!sign.at&&!views.match;sign.update(dt,eye)
      if(covered&&!views.match)covered=false
      const which=hidden||phase==='here'&&covered?'':phase,first=which==='here'&&!since
      if(views.match&&phase==='here')looked.add(views.near?.stand)
      if(which==='here'){
        since+=dt
        // Whoever comes on foot still takes a step or two.
        if(!still||since<1.2)still={...stood}
        if(looked.size&&Math.min(off(free),off(list[i]))>BESIDE)looked.clear()
        if(last()&&off(list[i])>LEFT)return finish()
      }
      show(which)
      if(which==='here')slip();else if(which==='way')going()
      if(which)box.classList.toggle('over',!!views.match)
      if(first)heard([count,title,text,by,on.lastElementChild].map(node=>node.textContent))
    },
    // From the page behind Escape to any place of the walk. True once the visitor stands there.
    to(k){if(!list[k]||busy)return Promise.resolve(false);set(k);return lead()},
    // No slip and no sign any more. The page behind Escape keeps the list.
    end(){end();i=0},
    // One of these places that is not in the archive, like a photograph: see views.js.
    pose:id=>list.find(s=>!s.crew&&s.id===id)?.pose??null,
    // The easel in Shadow holds the picture of the place where the visitor left the walk. The
    // crew's own are in the archive. Any other is made here, and the last one is kept.
    get letter(){
      const s=list[i],more={id:s.id,n:s.n,of:all,begun:begun&&phase!=='off'}
      return s.crew?{...more,scan:true,state:'ready'}:sheet?.id===s.id?{...more,state:'ready',t:s.t,canvas:sheet.canvas}:{...more,state:'waiting'}
    },
    picture(id){if(sheet?.id!==id)sheet={id,canvas:expose(this.pose(id))};return sheet.canvas},
    develop(){if(!list[i].crew)this.picture(list[i].id)},
    // For that page: how far they are, and the places with their words, their seconds and the
    // numbers of the crew's photographs.
    get state(){return {n:list[i].n,phase,begun,places:list.map(({n,words,t,id,crew})=>({n,words,t,known:known.has(n),id:crew?id:''}))}},
    // Numbers only.
    snapshot:()=>({n:list[i].n,of:all,phase,shown,key:keyed,at:[(free??list[i]).x,(free??list[i]).z],known:known.size}),
    dispose(){sign.dispose()}
  }
}
