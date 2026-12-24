import {connections} from './portal.js'
import {openings,gates,roomAt} from './view.js'
import {strips} from './strips.js'
import {device} from './graphics.js'
import {rank,ration} from './media.js'
import * as T from 'three'
import {photographs} from './photographs.js'
import {descent} from './descent.js'
import {firststep} from './firststep.js'

// The rooms behind the doors need no photograph, no film and no baked light to be
// built, only mounts of the right size. So they can be started before Shadow.
export async function halls(surfaces,options){
  const adaptation={value:1}
  const [vault,clock,bank]=await Promise.all([
    photographs(T,{reduced:options.reduced,credits:options.credits,metal:surfaces.metal.diff}),
    firststep(T,{...options,surfaces}),
    descent(T,{...options,adaptation,metal:surfaces.metal})
  ])
  return {vault,clock,bank,adaptation}
}

// Rooms share a metre grid. No teleportation, camera switches or audio
// resets at a threshold. Across a door the visible item owns its own interaction.
export async function join(scene,shadow,camera,renderer,media,options){
  const hall=new T.Group()
  hall.name='Shadow'
  hall.add(...scene.children.filter(o=>!o.isLight))
  scene.add(hall)
  const {vault,clock,bank,adaptation}=await (options.halls??halls(media.surfaces,options))
  // The eye gets used to the light of Shadow. The Descent follows it.
  Object.defineProperty(adaptation,'value',{get:()=>shadow.control.adaptation.value})
  clock.loadContactSheet(vault.contactSheet)
  vault.contactSheet.source.picture.rooms.add('The First Step')
  function attach(g,x,z,yaw){
    g.root.position.set(x,0,z)
    g.root.rotation.y=yaw
    scene.add(g.root)
    g.root.updateMatrixWorld(true)
    g.update(0,camera)
  }
  attach(vault,8,3.6,-Math.PI/2)
  attach(clock,-8,3.6,Math.PI/2)
  attach(bank,0,-8,0)
  const dark={pick:shadow.pick,constrain:shadow.constrain,focus(hit){
      shadow.objects.focus(hit);shadow.listening.focus(hit)
    },use:hit=>hit.relay?shadow.listening.use(hit):shadow.objects.use(hit.id)}
  const sector=p=>p.z>13.52?dark:p.x>8?vault:p.x< -8?clock:p.z< -8?bank:dark
  const at=()=>sector(camera.position)
  const reach=connections(dark,vault,clock,bank,shadow.clear)
  const name=()=>at()===vault?'The Photographs':at()===clock?'The First Step':at()===bank?'The Descent':'Shadow'
  function focus(hit){
    dark.focus(hit&&!hit.photo&&!hit.step&&!hit.descent?hit:null)
    bank.focus(hit?.descent?hit:null)
    vault.focus(hit?.photo?hit:null)
    clock.focus(hit?.step?hit:null)
  }
  function constrain(next,last){sector(last).constrain(next,last)}
  // Investigations is built after this. Its three lamps stay with the scene,
  // because a change in the number of lights would compile every shader again.
  const rooms=new Map([['Shadow',hall],['The Photographs',vault.root],['The First Step',clock.root],['The Descent',bank.root]])
  function enclose(name,root){
    const lamps=[]
    root.traverse(o=>{if(o.isLight)lamps.push(o)})
    for(const lamp of lamps)scene.attach(lamp)
    rooms.set(name,root)
  }
  const visible=openings(scene,rooms,camera)
  function update(dt,now){
    shadow.update(dt,now,camera)
    vault.update(dt,camera)
    bank.update(dt,camera)
    clock.update(dt,camera)
    // The first frames have nothing to do but appear.
    if(chores&&--pause<0){
      const end=performance.now()+dt*80
      do if(chores.next().done)chores=null
      while(chores&&performance.now()<end)
    }
    visible()
    if(small)tidy()
  }
  function motion(value){vault.setReduced(value);bank.setReduced(value);clock.setReduced(value)}
  // Compile every material before the first frame, off the main thread where the
  // browser can, and for the light the rooms are drawn in. The passes that develop
  // the picture belong to it. The last of them draws on the screen itself.
  const {picture}=options
  async function prime(){
    if(!picture)return renderer.compileAsync(scene,camera)
    const {develop,...inner}=picture.passes??{},passes=new T.Group(),jobs=[picture.prime(scene,camera)]
    const shape=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(9,3))
    for(const pass of Object.values(inner))passes.add(new T.Mesh(shape,pass))
    if(develop)jobs.push(picture.prime(passes,camera),renderer.compileAsync(new T.Mesh(shape,develop),camera))
    await Promise.all(jobs)
  }
  // Lettering is finished long before the photographs are here. What the first
  // view shows of it goes to the graphics card while they travel. Then every shader
  // is asked for its inputs, or the first drawing would have to wait for them. When
  // 'due' is settled the visitor has waited long enough.
  async function letter(due,shaders){
    let late=false,end=0
    const stop=()=>{late=true}
    due.then(stop,stop)
    // A fortieth of a second at a time. Then the page has its turn.
    async function work(list,job){
      for(const one of list){
        if(performance.now()>end){
          await new Promise(resolve=>setTimeout(resolve))
          end=performance.now()+25
        }
        if(late)return
        job(one)
      }
    }
    visible()
    const near=[...rooms.values()].filter(root=>root.visible).flatMap(root=>[...pictures(root)])
    await work(near.filter(map=>map.version&&map.image?.getContext),map=>renderer.initTexture(map))
    await shaders
    await work(renderer.info.programs,program=>program.getUniforms())
  }
  // Then send the rooms behind the doors to the graphics card while the visitor
  // looks round the first one. One picture in a frame, the nearest room first,
  // and at the end one drawing in a corner that this frame will paint over.
  const doorways={Shadow:[0,0,0,-6],'The Photographs':[8.3,3.6,16,3.6],'The First Step':[-8.3,3.6,-16,3.6],
    'The Descent':[0,-9,0,-24],Investigations:[0,14,0,30]}
  const visitor=new T.PerspectiveCamera(75,1,.035,105),drawn=new Set()
  // Everything that hangs under one root and has to be on the graphics card.
  function pictures(root){
    const maps=new Set()
    root.traverse(({material})=>{
      for(const m of material?[material].flat():[])
        for(const v of [...Object.values(m),...Object.values(m.uniforms??{}).map(u=>u?.value)])if(v?.isTexture)maps.add(v)
    })
    return maps
  }
  function* furnish(names){
    const left=new Set(names)
    while(left.size){
      const yaw=new T.Euler().setFromQuaternion(camera.quaternion,'YXZ').y
      const name=[...left].reduce((a,b)=>rank([b],camera.position,yaw)<rank([a],camera.position,yaw)?b:a)
      left.delete(name)
      for(const map of pictures(rooms.get(name))){yield* strips(renderer,map);yield}
      if(drawn.has(name))continue
      drawn.add(name)
      for(const [other,r] of rooms)r.visible=other===name
      const [x,z,tx,tz]=doorways[name]
      visitor.position.set(x,1.64,z);visitor.lookAt(tx,1.4,tz)
      picture.corner(scene,visitor)
      yield
    }
  }
  let chores=picture?furnish(rooms.keys()):null,pause=2
  // A phone has little room for pictures. Deep inside one of the outer rooms its
  // graphics card keeps those of Shadow, of that room and of the one opposite,
  // which shows through two doors in line. The others are given back, and sent
  // again one in a frame once the visitor turns for the door. Lettering whose
  // canvas is gone (see spent.js) could not be sent again, so it stays.
  const sides=[['Shadow','The Photographs','The First Step'],['Shadow','The Descent','Investigations']],alone=['Shadow']
  const {coarse,memory}=picture?device(renderer):{},small=coarse||memory<=4
  let kept=null,aside=false
  function keep(names,all){
    kept=names;ration(names)
    const gone=names?[...rooms].filter(([name,root])=>!names.includes(name)&&(all||!root.visible)).map(([,root])=>root):[]
    const others=gone.length?scene.children.filter(o=>!gone.includes(o)):[]
    const held=new Set(others.flatMap(root=>[...pictures(root)]).map(map=>map.source))
    for(const map of gone.flatMap(root=>[...pictures(root)]))
      if(!held.has(map.source)&&map.image?.width&&!map.isVideoTexture&&!map.isRenderTargetTexture)map.dispose()
    chores?.return()
    chores=furnish(names??rooms.keys())
  }
  function tidy(all=false){
    const here=roomAt(camera.position),side=sides.find(s=>s.indexOf(here)>0)
    const deep=side?gates.find(g=>g.next===here).box.distanceToPoint(camera.position):0
    const names=aside?side??alone:deep>(kept===side?7:10)?side:null
    if(all||names!==kept)keep(names,all)
  }
  // The Moon needs the card as well. Called before it is built, and whenever the
  // visitor steps out, this gives back all pictures but those of Shadow. From then
  // on a room gets its own when somebody looks in or walks in. spare(false) ends it.
  function spare(on=true){
    aside=on
    if(small)tidy(true)
  }
  return {vault,clock,bank,show:visible,spare,get busy(){return !!chores},focus,pick:ray=>reach.pick(at(),ray),use:reach.use,constrain,update,motion,name,enclose,
    floor:()=>at()===vault?'metal':at()===clock?'stone':at()===bank?'metal':'wood',prime,letter}
}
