// Tranquility Base, put together. Nothing here is loaded until a visitor comes
// close to the photograph that opens onto it.
import {groundFrom,mapped,dishCode,SMALLEST} from './ground.js'
import {pieces,collect} from './make.js'
import {createSun} from './sun.js'
import {createRegolith} from './regolith.js'
import {createFilm} from './film.js'
import {createSky} from './sky.js'
import {createSuit} from './suit.js'
import {createMatter} from './matter.js'
import {createPrints,kinds} from './prints.js'
import {stonesOn} from './stones.js'
import {createField} from './field.js'
import {createRocks} from './rocks.js'
import {blocker} from './solid.js'
import {parse,time,toward} from './frame.js'
import {azimuth,portrait} from './poses.js'
import {parts as standard} from './parts.js'

// 'site' comes from make.js. 'next' is awaited between the pieces of work, so
// that the room in which the visitor still stands keeps moving.
export async function createOutside({T,renderer,shared,site,quality='high',parts:list=standard,skip=[],only=[],next=async()=>{},reduced=()=>false,issue=console.warn,at=time(110,42,33)}={}){
  const wanted=name=>only.length?only.includes(name):!skip.includes(name)
  site??=collect([...pieces()])
  const ground=groundFrom(site.ground)
  // What stands still throws a shadow that is kept. What moves is drawn into its
  // own map every frame. Both also belong to the one scene the eye sees.
  const scene=new T.Scene();scene.background=null
  const standing=new T.Group(),moving=new T.Group(),bare=new T.Group(),empty=new T.Group()
  standing.name='standing';moving.name='moving';bare.name='bare'
  const sun=createSun({T,renderer,quality})
  const sky=createSky({T,sun,map:site.earth});sky.set(at)
  const film=createFilm({T,renderer,quality,shared,sun})
  await next()
  const regolith=createRegolith({T,maps:site.maps,sun,quality})
  const matter=createMatter({T,renderer,sun,soil:regolith.uniforms.soil.value,near:regolith.uniforms.moonNear,earth:sky.earth,fill:sky.fill,quality})
  regolith.uniforms.earth.value=sky.earth;regolith.uniforms.earthLight.value=sky.fill
  scene.add(regolith.mesh,sky.mesh,sky.stars,matter.lamp,matter.lamp.target,matter.pale,standing,moving,bare)
  await next()
  const prints=createPrints({T,renderer,regolith,quality})
  const stones=stonesOn(ground)
  // Craters too small for the grid are pressed into the soil like the pits of stones.
  const pits=mapped.filter(c=>c.d<SMALLEST).map(c=>({x:c.x,z:c.z,yaw:0,side:1,kind:kinds.pit,wide:c.d/2,deep:-Math.round(c.fresh*8)-c.depth}))
  const pressed={...prints,code:dishCode(prints.code),within:(x,z,half)=>[...pits.filter(p=>Math.abs(p.x-x)<half&&Math.abs(p.z-z)<half),...prints.within(x,z,half)]}
  const field=wanted('field')?createField({T,renderer,ground,regolith,stones,prints:pressed,sun,quality}):null
  await next()
  const rocks=wanted('rocks')?createRocks({T,ground,stones,regolith,sun,quality}):null
  if(rocks)scene.add(rocks.group)
  await next()
  const parts=[]
  // Stones that reach over the knee stand in the way as well.
  const boulders=(x,z)=>stones.within(x,z,()=>6,.45).filter(s=>(s.rise??=stones.top(s)-ground.height(s.x,s.z))>.3).map(s=>({x:s.x,z:s.z,r:s.d*(1+s.wide)/4,top:s.rise}))
  const kit={T,renderer,quality,ground,prints,stones,field,rocks,sun,sky,film,regolith,matter:matter.matter,patch:matter.patch,
    standing,moving,bare,scene,issue,reduced,parts,next,
    // Another part by name, once it stands. Null when it was left out.
    part:name=>parts.find(p=>p.name===name)??null}
  const suit=createSuit({T,material:matter.matter({color:0xd9d6cf,roughness:.9}),quality,height:ground.height})
  if(wanted('suit'))moving.add(suit.body)
  suit.body.traverse(o=>o.layers.set(1)) // a shadow, seen only by the Sun
  let clock=at
  for(const [name,create] of list)if(wanted(name)){
    // A part that fails is left out, and the Moon stays open.
    try{const p=await create(kit);if(p)parts.push(Object.assign(p,{name}))}
    catch(error){issue(`${name}: ${error.stack||error}`)}
    await next()
  }
  // A stone that nobody photographed is one of ours. None of those may lie where a foot of
  // something stands, where the crew stood, or in the frame of the way back, which is 4.9 m
  // wide and stands where the camera of its photograph stood.
  const [px,,pz]=portrait.position,[right,back]=toward(azimuth(portrait)+90)
  const frame=Array.from({length:22},(_,i)=>i*.234-2.457).map(u=>({x:px+right*u,z:pz+back*u,r:.2}))
  for(const {x,z,r} of [...parts.flatMap(p=>p.clear??[]),...frame])for(const s of stones.within(x,z,()=>r+1))
    if(!s.id.startsWith('photographed')&&Math.hypot(s.x-x,s.z-z)<r+s.d/2)stones.gone.add(s.id)
  const size=new T.Vector2(),turn=new T.Euler(),view={},drawn=new T.Vector3()
  let high=false
  const world={
    ...kit,parts,suit,settle:false,stats:film.stats,
    // How much of the Sun's glare whoever looks is to have, and how much of it is a lens with
    // its ghosts and not an eye. Both from 0 to 1.
    glare:0,lens:0,
    get clock(){return clock},
    // Moves the mission clock. Light, Earth and everything that came and went follow.
    time(t){
      const before=clock
      clock=typeof t==='string'?parse(t):t
      sky.set(clock)
      regolith.uniforms.sunLight.value.setRGB(1,.985,.955).multiply(sun.light)
      // From noon on the light comes from the west. High up it needs none of these maps.
      if(sun.tangent<1.2&&regolith.face(sun.direction.x<0))rocks?.touch()
      for(const p of parts)try{p.time?.(clock,before)}catch(error){issue(`${p.name}: ${error.stack||error}`);p.time=null}
      prints.time(clock);field?.time(clock)
      // The Sun moves half a degree in an hour. Its shadows are drawn again after
      // each fiftieth of a degree, and not before.
      if(sun.direction.distanceTo(drawn)>3.5e-4){drawn.copy(sun.direction);sun.touch();rocks?.touch()}
    },
    // Before the landing nothing stands here, and the ground is seen from above.
    fly(on){
      if(on===high)return
      high=on;standing.visible=moving.visible=bare.visible=!on
      regolith.fly(on);sun.touch();rocks?.touch()
    },
    // Where the boots may go: see solid.js.
    block:blocker((x,z)=>parts.flatMap(p=>p.solid??[]).concat(boulders(x,z)),ground.height),
    // 'here' is where the boots stand. Without it nobody is outside yet. 'seen'
    // means that the camera looks at the visitor and is not their own eye.
    update(dt,{camera,here=null,seen=false}){
      view.camera=camera;view.clock=clock;view.here=here;view.seen=seen
      suit.body.visible=!!here
      if(here){
        suit.body.position.set(here.x,here.y,here.z);suit.body.rotation.y=here.yaw??turn.setFromQuaternion(camera.quaternion,'YXZ').y
        suit.pose(here,dt)
      }
      for(const p of parts)try{p.update?.(dt,view)}catch(error){issue(`${p.name}: ${error.stack||error}`);p.update=null}
    },
    // The finished picture on 'to', or on the screen. box and hole: see film.js.
    // Another film, with a canvas of its own size, can be used instead.
    render(camera,to=null,{settle=world.settle,seconds=1/60,box=null,hole=false,film:other=film}={}){
      camera.updateMatrixWorld();standing.updateMatrixWorld();moving.updateMatrixWorld()
      if(to)other.resize(to.width,to.height)
      else{renderer.getDrawingBufferSize(size);other.resize(size.x,size.y)}
      matter.follow();matter.surround()
      const {x,y,z}=view.here??camera.position
      sun.cast(high?empty:standing,high?null:view.here??{x,y:ground.height(x,z),z})
      sun.follow(view.here&&!high?moving:null,x,y,z)
      if(high)rocks?.update(x,z,y)
      else{prints.update(x,z);field?.update(x,z);rocks?.update(x,z)}
      regolith.update(camera,settle)
      other.uniforms.dusk.value=sky.dusk;other.uniforms.dim.value=sky.dim
      if(other===film)film.dazzle(camera,{way:sky.uniforms.trueSun.value,share:world.glare*sky.uniforms.burn.value,ghosts:world.lens})
      other.shoot(scene,camera,to,{settle,seconds,box,hole})
    },
    // Builds every shader for the target it will be used with, then draws once
    // out of sight. Without this the first look outside would stop the room.
    async prime(camera,to){
      // The mirrored surroundings belong to the shaders, so they are made first.
      matter.follow();matter.surround()
      // What presses the soil and develops the film hangs in no scene, and knows none of its lamps.
      const passes=new T.Group().add(...field?.passes??[],...film.passes)
      // Firefox cannot tell whether a program is ready, and Safari may only answer when it is. There one is built in
      // a picture of the room, or all of them together would stop it.
      if(!renderer.extensions.has('KHR_parallel_shader_compile')||/^Apple/.test(navigator.vendor)){
        const list=[],known=new Set(renderer.info.programs)
        for(const from of [scene,passes])from.traverse(o=>{if(o.material)list.push([o,from])})
        for(const [o,from] of list){
          renderer.setRenderTarget(film.target);renderer.compile(o,camera,from);renderer.setRenderTarget(null)
          for(const p of renderer.info.programs.filter(p=>!known.has(p))){known.add(p);await next();p.getUniforms()}
        }
      }
      renderer.setRenderTarget(film.target)
      const ready=[renderer.compileAsync(scene,camera),renderer.compileAsync(passes,camera)]
      renderer.setRenderTarget(null);ready.push(film.prime())
      // The maps of the ground are forty megabytes. They go to the card one in a picture of the room.
      for(const {value:map} of Object.values(regolith.uniforms))if(map?.isDataTexture){renderer.initTexture(map);await next()}
      await Promise.all(ready);await next()
      world.render(camera,to,{settle:true})
    },
    dispose(){for(const p of parts)p.dispose?.();suit.dispose();prints.dispose();field?.dispose();rocks?.dispose();regolith.dispose();matter.dispose();sky.dispose();film.dispose();sun.dispose()}
  }
  world.time(at)
  return world
}
