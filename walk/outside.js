// The way out of the museum. One photograph in Shadow opens onto the place that
// it shows. Nothing of that place is loaded with the museum: this file waits
// until the visitor has looked round, or stands close to the print.
import {shuttle} from './shuttle.js'
import {pickup} from './pickup.js'
import {reel} from './reel.js'
import {device} from './graphics.js'

const X=4.38,Z=-6.36
// The vault writes 'record-photo-as11-40-5903' for frame as11-40-5903.
const frame=id=>String(id).replace(/^record-photo-/,'')

// What a link can bring along: the footprints of somebody who was here before,
// the place where they put Eagle down, and a photograph that they took out there.
// The plan of the place, a page of its own, sends one of the crew's photographs or a
// view that somebody chose on it. There somebody also lays out a whole walk for somebody
// else, with a few words at each place: see moon/tour.js.
const PARTS={walk:/^[\w-]{6,9000}$/,eagle:/^[\w-]{11,40}$/,photo:/^[\w-]{20}(?:[\w-]{2})?$/,frame:/^as11-40-5[89]\d\da?$/,tour:/^1[\w-]{8,8000}$/,from:/^plan$/}
export function carried(hash){
  const found={}
  for(const part of String(hash).slice(1).split('&')){
    // A letter puts its own full stop behind a link, or a sign that nobody sees. Read from
    // the front: looked for from the end, a long row of such signs takes minutes.
    const at=part.indexOf('='),name=part.slice(0,at),value=/^([\w-]*)(?:%[0-9a-f]{2}|[^\w-])*$/i.exec(part.slice(at+1))?.[1]??''
    if(Object.hasOwn(PARTS,name)&&PARTS[name].test(value))found[name]=value
  }
  return found
}
// Whatever stands behind the question mark is the sender's own: how the Moon is drawn on
// their computer, or the number that another site gave them.
const address=parts=>new URL('#'+Object.entries(parts).filter(([,v])=>v).map(([k,v])=>k+'='+v).join('&'),location.href.split(/[?#]/)[0]).href

export function wayOut(kit){
  const {camera,renderer,record,read,issue}=kit
  const own=device(renderer)
  // ?moon=low, medium or high draws it as another machine would.
  const asked=new URLSearchParams(location.search).get('moon'),quality=['low','medium','high'].includes(asked)?asked:undefined
  // Whoever pays for every byte, draws without a graphics card or has little room
  // for pictures gets it only when they ask for it with their feet.
  const wait=navigator.connection?.saveData?4:own.drawn?2.6:own.coarse||own.memory<=4?7:0
  const {walk:guest='',eagle:landed='',photo:card='',frame:chosen='',tour:letters='',from=''}=carried(location.hash)
  // The walk in a link: null until its letters are read, and false when they make none.
  let tour=null
  const spell=async()=>{if(letters)tour??=(await import('./moon/tour.js')).read(letters)??false}
  spell().catch(()=>{}) // load() asks once more
  let moon=null,state='cold',calm=0,failure='',words=true,kept=null,coming=null,tries=0,idle=0,told=''
  // The pictures of an earlier visit, as moon/magazine.js left them in this browser. The
  // same ones as there, or their numbers would lead to others: see 'whole' there.
  const numbers=(list,n)=>Array.isArray(list)&&list.length===n&&list.every(Number.isFinite)
  const whole=s=>/^data:image\/jpeg;base64,/.test(s?.image)&&Number.isFinite(s.clock)&&(!s.position||numbers(s.position,3)&&numbers(s.quaternion,4))
  function earlier(){
    try{const list=JSON.parse(kit.storage?.getItem('soundings.magazine')??'[]');return Array.isArray(list)?list.filter(whole).slice(0,12):[]}catch{return []}
  }
  // The real radio, for the helmet.
  function tape(output){
    const head=shuttle(read)
    return {head,player:pickup(head,{output,issue}),reel:reel(head,{output})}
  }
  // The crew's photographs laid flat, which the map page shows as well. They lie beside that page,
  // wherever the museum stands. Only moon/underfoot.js asks for them, when somebody presses P. The table
  // has their digests, so it must not be an old one.
  const beside=name=>new URL(name,kit.el('map').href),flat={lean:!!navigator.connection?.saveData,
    async table(){const r=await fetch(beside('above.json'),{cache:'no-cache'});if(!r.ok)throw Error('HTTP '+r.status);return r.json()},
    picture:async({file,sha})=>createImageBitmap(new Blob([await read(beside(file),sha)],{type:'image/webp'}),{colorSpaceConversion:'none'})}
  // The Moon comes in some sixty files, and one lost request keeps all of it away. So the
  // museum asks again, three times, and waits longer each time. An error in the files
  // themselves would only come back. Resolves when it is known how that went.
  const lost=()=>state==='failed'||idle===Infinity
  function load(){
    if(state!=='cold'||idle>0)return coming
    state='loading'
    // A phone gives back the pictures of the far rooms first: see crossing.js.
    kit.wings.spare?.()
    return coming=import('./moon/index.js').catch(error=>{state='cold';idle=++tries<4?8*tries:Infinity;throw error})
      .then(async m=>{await spell();return m.openMoon({...kit,device:own,quality,tape,flat,guest,landed,card,from,tour})}).then(m=>{moon=m;state='ready';record('outside/ready','as11-40-5903')})
      .catch(error=>{
        if(state==='loading')state='failed'
        failure=String(error?.message||error)
        console.warn('Soundings: the photograph stays closed.',error)
      })
  }
  // Whoever walks up to the closed photograph reads why it stays closed, as soon as
  // nobody speaks. While it only takes its time, that is after two seconds.
  let stood=0
  function explain({x,z},dt){
    const here=!moon&&kit.inside()&&Math.abs(x-X)<=2.2&&z<=Z+1.1;stood=here?stood+dt:0
    const line=!here?'':lost()?'This photograph could not be opened. Reload the museum to try again.':
      failure?'This photograph has not opened yet. The museum is loading it once more.':
      stood>2?'This photograph opens in a moment. The museum is still building what lies behind it.':''
    if(line!==told&&!(line&&kit.spoken?.())){told=line;if(line)kit.tell?.(line)}
  }
  // The first picture of a walk, before the Moon is there. 'broken' when it leads nowhere.
  function first(){
    const at=(tour||null)?.stops[0].at
    return tour===false||moon?{id:'',state:'broken'}:/^as/.test(at)?{id:at,scan:true,state:'ready'}:{id:'',state:lost()?'failed':'waiting'}
  }
  return {
    step(dt){
      idle=Math.max(0,idle-dt);if(kit.running())explain(camera.position,dt)
      if(state==='cold'&&kit.running()){
        const {x,z}=camera.position,near=kit.inside()&&Math.hypot(x-X,z-Z)
        calm=kit.calm()?calm+dt:0
        // Whoever comes with a photograph in their hands is not kept waiting.
        if(card||chosen||letters||near&&near<(wait||7)||!wait&&calm>4)load()
      }
      moon?.step(dt)
      // Nobody talks over the photograph while it opens.
      const free=!moon||moon.active||moon.open<.1
      if(free!==words){words=free;document.body.classList.toggle('opening',!words)}
    },
    live(dt){moon?.live(dt)},
    draw:dt=>moon?.draw(dt)??false,
    // Around the museum's own walls.
    constrain:inner=>(next,last)=>{if(!moon?.constrain(next,last))inner(next,last)},
    trod(p,side,yaw){moon?.trod(p,side,yaw)},
    // One word for all photographs: see moon/seek.js.
    ask:()=>moon?.active?moon.ask():false,
    // Any photograph whose camera's place is known is also a way in.
    // Raising a print of the walk's own magazine is reason enough to load it all.
    leads:id=>!!moon&&!moon.active&&moon.leads(frame(id)),into:id=>moon?.into(frame(id))??Promise.resolve(false),
    // The last minutes of the landing: see moon/ride.js. False while nothing is loaded.
    board:()=>moon?.board()??Promise.resolve(false),get riding(){return moon?.riding??''},
    // Loads the Moon for whoever asks for it with their feet, or with a button: 'now'.
    call(now){if(now)idle=0;return load()},
    wake(id){if(/^as11-40-5(8[5-9]|9)/.test(frame(id)))load()},
    home(){moon?.home()},rest(){moon?.rest()},forget(){moon?.forget()},
    guest:!!guest,
    // A photograph came with the link: null, 'waiting', 'ready' or 'failed'.
    // One that was chosen on the plan is a scan of the archive, and is there at once.
    // With a walk it is the picture of the place where the visitor will go on.
    get letter(){
      if(letters)return {from,tour,...moon?.letter??first()}
      if(card)return {id:'for-you',from,state:moon?.letter?'ready':moon||lost()?'failed':'waiting',...moon?.letter}
      return chosen?{id:chosen,from,scan:true,state:'ready'}:null
    },
    // For the page behind Escape: that walk, its letters, and once the Moon is there also
    // how far the visitor is. 'stop' takes them to one of its places, from wherever they are.
    // None when all of its places are ones where nobody can stand.
    get tour(){return tour&&!(moon&&!moon.tour)?{...tour,letters,...moon?.tour}:null},
    stop:i=>moon?.stop(i)??Promise.resolve(false),unfollow(){moon?.unfollow()},
    // The address of this museum with the visitor's own trail in it.
    link(){const walk=moon?.trail();return walk?address({walk,eagle:moon.landed()}):''},
    // The visitor's own pictures, and the address that leads into one of them. 'prints'
    // also knows those of an earlier visit, before the Moon is loaded: see drying.js.
    get shots(){return moon?.shots()??[]},get prints(){return moon?.shots()??(kept??=earlier())},
    // A new film. The pictures on the old one are thrown away, also those that the Moon
    // would only just have found.
    fresh(){
      if(moon)return moon.fresh()
      kept=[];try{kit.storage?.removeItem('soundings.magazine')}catch{}
      coming?.then(()=>moon?.fresh())
    },
    card(i){const c=moon?.card(i);return c?address({...c,eagle:moon.landed()}):''},
    sheet:async()=>moon?.sheet()??null,film:()=>moon?.film()??null,
    // Whether they put Eagle down themselves, and what they have done, in a sentence.
    get landed(){return !!moon?.landed()},get done(){return moon?.done()??''},
    // The same as ids and numbers: trips, prints, matched, hours, labels, calls,
    // pictures, done, best. What nobody has loaded yet has no story.
    get story(){return moon?.story()??null},
    // For a voice at home, while somebody is out there: see moon/scenes.js.
    get place(){return moon?.active?moon.place:null},
    // The photograph shows the visitor's own walk, as television would have.
    get airing(){return !!moon?.airing},
    get ready(){return state==='ready'},get trips(){return moon?.trips??0},
    get active(){return !!moon?.active},get open(){return moon?.open??0},
    get name(){return moon?.active?'Tranquility Base':''},
    snapshot:()=>({state,failure,open:0,blend:0,active:false,...moon?.snapshot()})
  }
}
