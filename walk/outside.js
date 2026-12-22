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

export function wayOut(kit){
  const {camera,renderer,record,read,issue}=kit
  const own=device(renderer)
  // ?moon=low, medium or high draws it as another machine would.
  const asked=new URLSearchParams(location.search).get('moon'),quality=['low','medium','high'].includes(asked)?asked:undefined
  // Whoever pays for every byte, draws without a graphics card or has little room
  // for pictures gets it only when they ask for it with their feet.
  const wait=navigator.connection?.saveData?4:own.drawn?2.6:own.coarse||own.memory<=4?7:0
  // A link can carry the footprints of somebody who was here before.
  // It may also say where they put Eagle down.
  const [,guest='',landed='']=/^#walk=([\w-]{6,9000})(?:&eagle=([\w-]{11,40}))?$/.exec(location.hash)??[]
  let moon=null,state='cold',calm=0,failure='',words=true
  // The real radio, for the helmet.
  function tape(output){
    const head=shuttle(read)
    return {head,player:pickup(head,{output,issue}),reel:reel(head,{output})}
  }
  function load(){
    state='loading'
    // A phone gives back the pictures of the far rooms first: see crossing.js.
    kit.wings.spare?.()
    import('./moon/index.js').then(m=>m.openMoon({...kit,device:own,quality,tape,guest,landed})).then(m=>{moon=m;state='ready';record('outside/ready','as11-40-5903')})
      .catch(error=>{
        state='failed';failure=String(error?.message||error)
        console.warn('Soundings: the photograph stays closed.',error)
      })
  }
  return {
    step(dt){
      if(state==='cold'&&kit.running()){
        const {x,z}=camera.position,near=kit.inside()&&Math.hypot(x-X,z-Z)
        calm=kit.calm()?calm+dt:0
        if(near&&near<(wait||7)||!wait&&calm>4)load()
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
    leads:id=>!!moon&&!moon.active&&moon.places.has(frame(id)),into:id=>moon?.into(frame(id))??Promise.resolve(false),
    // The last minutes of the landing: see moon/ride.js. False while nothing is loaded.
    board:()=>moon?.board()??Promise.resolve(false),get riding(){return moon?.riding??''},
    call(){if(state==='cold')load()},
    wake(id){if(state==='cold'&&/^as11-40-5(8[5-9]|9)/.test(frame(id)))load()},
    home(){moon?.home()},rest(){moon?.rest()},forget(){moon?.forget()},
    guest:!!guest,
    // The address of this museum with the visitor's own trail in it.
    link(){const text=moon?.trail(),eagle=moon?.landed();return text?new URL('#walk='+text+(eagle?'&eagle='+eagle:''),location.href.split('#')[0]).href:''},
    sheet:async()=>moon?.sheet()??null,film:()=>moon?.film()??null,
    // What the visitor has done out there, in a sentence.
    get done(){return moon?.done()??''},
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
