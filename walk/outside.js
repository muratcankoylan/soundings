// The way out of the museum. One photograph in Shadow opens onto the place that
// it shows. Nothing of that place is loaded with the museum: this file waits
// until the visitor has looked round, or stands close to the print.
import {shuttle} from './shuttle.js'
import {pickup} from './pickup.js'
import {reel} from './reel.js'
import {device} from './graphics.js'
import {sums} from './moon-sums.js'

const X=4.38,Z=-6.36
// The vault writes 'record-photo-as11-40-5903' for frame as11-40-5903.
const frame=id=>String(id).replace(/^record-photo-/,'')

// What a link can bring along: the footprints of somebody who was here before,
// the place where they put Eagle down, and a photograph that they took out there.
// The plan of the place, a page of its own, sends one of the crew's photographs or a
// view that somebody chose on it. There somebody also lays out a whole walk for somebody
// else, with a few words at each place: see moon/tour.js. And 'ride=eagle' leads straight to
// Eagle's window, for the last minutes of the landing: see moon/ride.js. 'find=7' is a piece of a photograph,
// which the visitor looks for in The Photographs: see riddles.js.
const PARTS={walk:/^[\w-]{6,9000}$/,eagle:/^[\w-]{11,40}$/,photo:/^[\w-]{20}(?:[\w-]{2})?$/,frame:/^as11-40-5[89]\d\da?$/,tour:/^1[\w-]{8,8000}$/,ride:/^eagle$/,find:/^(?:[1-9]|1\d|2[0-4])$/,from:/^plan$/}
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
// The page of the public museum names all its scripts: see name_by_content in site/build.py. Some browsers
// never ask again for a script that was refused once, and the Moon has eighty of them. So they are fetched
// first, which can be tried again, and the browser finds them in its own store when they have to run.
// Whatever else the rooms need only later comes the same way: the easel, the drying line, the music.
const scripts=names=>{
  try{return Object.entries(JSON.parse(document.querySelector('script[type=importmap]').textContent).imports).filter(([name])=>names.some(n=>name.startsWith('./'+n))).map(([,file])=>file)}catch{return []}
}
export const bring=(names=['moon/'])=>Promise.all(scripts(names).map(async file=>(await fetch(file)).arrayBuffer())).catch(()=>{})
// Whatever stands behind the question mark is the sender's own: how the Moon is drawn on
// their computer, or the number that another site gave them.
export const address=parts=>new URL('#'+Object.entries(parts).filter(([,v])=>v).map(([k,v])=>k+'='+v).join('&'),location.href.split(/[?#]/)[0]).href

export function wayOut(kit){
  const {camera,renderer,record,read,issue}=kit
  const own=device(renderer)
  // ?moon=low, medium or high draws it as another machine would.
  const asked=new URLSearchParams(location.search).get('moon'),quality=['low','medium','high'].includes(asked)?asked:undefined
  // Whoever pays for every byte, draws without a graphics card or has little room
  // for pictures gets it only when they ask for it with their feet.
  const wait=navigator.connection?.saveData?4:own.drawn?2.6:own.coarse||own.memory<=4?7:0
  const {walk:guest='',eagle:landed='',photo:card='',frame:chosen='',tour:letters='',ride:flight='',from=''}=carried(location.hash)
  // How often the way to Eagle's window is still tried for whoever came by such a link, whether
  // it is being opened, seconds until the next try, and whether anybody has stood there today.
  let ahead=flight?3:0,opening=false,again=0,flown=false
  // The walk in a link: null until its letters are read, and false when they make none.
  let tour=null
  const spell=async()=>{if(letters)tour??=(await import('./moon/tour.js')).read(letters)??false}
  spell().catch(()=>{}) // load() asks once more
  // Where they are on it. A tablet that is short of room loads this page anew by itself, and
  // then the walk goes on there. Only in this tab, and for an hour.
  const mark={
    get at(){try{const [of,since,...at]=JSON.parse(window.sessionStorage.getItem('soundings.tour'));return of===letters&&Date.now()-since<3_600_000?at:[]}catch{return []}},
    set at(at){try{window.sessionStorage.setItem('soundings.tour',JSON.stringify([letters,Date.now(),...at]))}catch{}}
  }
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
  // Somebody has pressed the button, came with a link, or stands before the closed photograph. As long as
  // that is so, the Moon is built as fast as it goes, and the room moves less smoothly: see breath() there.
  let pressed=false,building=false,site
  const hurry=()=>pressed||!!(card||chosen||letters||ahead)||stood>2
  function load(){
    if(state!=='cold'||idle>0)return coming
    state='loading'
    // A phone gives back the pictures of the far rooms first: see crossing.js.
    kit.wings.spare?.()
    // The sums of an earlier try are kept.
    site=sums(navigator.hardwareConcurrency,site)
    return coming=bring().then(()=>import('./moon/index.js')).catch(error=>{state='cold';idle=++tries<4?8*tries:Infinity;throw error})
      .then(async m=>{building=true;performance.mark('moon/scripts');await spell();return m.openMoon({...kit,site,hurry,device:own,quality,tape,flat,guest,landed,card,from,tour,mark})}).then(m=>{moon=m;state='ready';site=null;performance.mark('moon/ready');record('outside/ready','as11-40-5903')})
      .catch(error=>{
        if(state==='loading'){state='failed';site=null}
        failure=String(error?.message||error)
        console.warn('Soundings: the photograph stays closed.',error)
      })
  }
  // Whoever walks up to the closed photograph reads why it stays closed. While it only takes
  // its time, that is after two seconds. The line goes before the words of the tapes, and
  // stands there until the photograph opens or they walk away. It begins where the photograph
  // would open, and so also at the stop where the guide sets people down.
  let stood=0
  // A browser lets nobody hear anything before the first key or finger, and at Eagle's window
  // there are only voices.
  const mute=()=>globalThis.navigator?.userActivation?.hasBeenActive===false?own.coarse?' Tap once, and you will hear the voices.':' Click once, and you will hear the voices.':''
  function explain({x,z},dt){
    const here=!moon&&kit.inside()&&Math.abs(x-X)<=2.2&&z<=Z+1.9;stood=here?stood+dt:0
    const line=ahead?lost()?'Eagle’s window could not be opened. Reload the museum to try again.':
        failure?'Eagle’s window has not opened yet. The museum is loading it once more.':
        'You are on the way to Eagle’s window. It opens in a moment.'+mute():
      !here?'':lost()?'This photograph could not be opened. Reload the museum to try again.':
      failure?'This photograph has not opened yet. The museum is loading it once more.':
      stood>2?'This photograph opens in a moment. The museum is still building what lies behind it.':''
    if(line!==told){told=line;kit.stand?.(line)}
  }
  // Straight to Eagle's window, as soon as the Moon is there. Whoever has gone out by themselves
  // in the meantime is not called back.
  function fly(real){
    if(moon?.active||moon?.riding||lost()&&(again-=real)<-20)return void (ahead=0)
    if(!moon||opening||(again-=real)>0)return
    opening=true
    // There is nothing else to do for whoever came for this, and a slow computer needs its time.
    Promise.resolve(moon.board(30_000)).catch(()=>false).then(gone=>{opening=false;again=5;ahead=gone||moon.active?0:ahead-1})
  }
  // The first picture of a walk, before the Moon is there. 'broken' when it leads nowhere.
  function first(){
    const at=(tour||null)?.stops[0].at
    return tour===false||moon?{id:'',state:'broken'}:/^as/.test(at)?{id:at,scan:true,state:'ready'}:{id:'',state:lost()?'failed':'waiting'}
  }
  return {
    // 'dt' moves things, and 'real' is how long the visitor has waited: see frame() in walk.js.
    step(dt,real=dt){
      idle=Math.max(0,idle-real);if(kit.running())explain(camera.position,real)
      if(state==='cold'&&kit.running()){
        const {x,z}=camera.position,near=kit.inside()&&Math.hypot(x-X,z-Z)
        calm=kit.calm()?calm+real:0
        // Whoever comes with a photograph in their hands is not kept waiting.
        if(card||chosen||letters||ahead||near&&near<(wait||7)||!wait&&calm>4)load()
      }
      if(ahead&&kit.running())fly(real)
      moon?.step(dt,real);flown||=!!moon?.riding
      // Nobody writes over the photograph while it opens for the first time. But what can be heard can be read,
      // and whoever comes home looks away from it, into the room.
      const free=!moon||moon.active||moon.open<.1||moon.trips>0||!!kit.heard?.()||camera.matrixWorld.elements[10]<0
      if(free!==words){words=free;document.body.classList.toggle('opening',!words)}
    },
    live(dt,real=dt){moon?.live(dt,real)},
    draw:dt=>moon?.draw(dt)??false,
    // Around the museum's own walls.
    constrain:inner=>(next,last)=>{if(!moon?.constrain(next,last))inner(next,last)},
    trod(p,side,yaw){moon?.trod(p,side,yaw)},
    // One word for all photographs: see moon/seek.js.
    ask:()=>moon?.active?moon.ask():false,
    // Any photograph whose camera's place is known is also a way in.
    // Raising a print of the walk's own magazine is reason enough to load it all.
    leads:id=>!!moon&&!moon.active&&moon.leads(frame(id)),into:id=>moon?.into(frame(id))??Promise.resolve(false),
    // From any room to where the photograph leads: the button “Walk on the Moon”.
    out:()=>moon?.out()??false,
    // The last minutes of the landing: see moon/ride.js. False while nothing is loaded.
    board:()=>moon?.board()??Promise.resolve(false),get riding(){return moon?.riding??''},
    // Whether somebody came by the link to it, and still waits.
    get ahead(){return ahead>0},
    // Loads the Moon for whoever asks for it with their feet, or with a button: 'now'.
    call(now){if(now){idle=0;if(!pressed)performance.mark('moon/pressed');pressed=true}return load()},
    wake(id){if(/^as11-40-5(8[5-9]|9)/.test(frame(id)))load()},
    // Whether they last went out through a print, and not by the button or the large photograph.
    get through(){return !!moon?.through},
    home(){moon?.home()},rest(){moon?.rest()},forget(){moon?.forget()},
    guest:!!guest,
    // A photograph came with the link: null, 'waiting', 'ready' or 'failed'.
    // One that was chosen on the plan is a scan of the archive, and is there at once.
    // With a walk it is the picture of the place where the visitor will go on.
    get letter(){
      // A photograph that came in the same link does not stand in for a walk that is broken.
      if(letters)return {from,tour,...(moon?.tour?moon.letter:null)??first()}
      if(card)return {id:'for-you',from,state:moon?.letter?'ready':moon||lost()?'failed':'waiting',...moon?.letter}
      return chosen?{id:chosen,from,scan:true,state:'ready'}:null
    },
    // For the page behind Escape: that walk, its letters, and once the Moon is there also
    // how far the visitor is. 'stop' takes them to one of its places, from wherever they are.
    // None when all of its places are ones where nobody can stand.
    get tour(){return tour&&!(moon&&!moon.tour)?{...tour,letters,...moon?.tour}:null},
    stop:i=>moon?.stop(i)??Promise.resolve(false),unfollow(){moon?.unfollow()},
    // The address that leads straight to Eagle's window, for whoever has stood there. With it goes
    // the place where they put Eagle down themselves.
    flight(){return flown||moon?.riding||moon?.landed()?address({ride:'eagle',eagle:moon?.landed()}):''},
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
    get ready(){return state==='ready'},
    // Whether it is being built. Scripts that are on their way, on a slow line for minutes, keep no computer busy.
    get loading(){return state==='loading'&&building},get trips(){return moon?.trips??0},
    get active(){return !!moon?.active},get open(){return moon?.open??0},
    get name(){return moon?.active?'Tranquility Base':''},
    snapshot:()=>({state,failure,open:0,blend:0,active:false,...moon?.snapshot()})
  }
}
