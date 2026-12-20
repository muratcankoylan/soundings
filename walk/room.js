import {clearShades} from './shade-clearance.js'
import {changer as installChanger} from './changer.js'
import {practical} from './practical.js'
import * as T from 'three'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
import {finish} from './finish.js'
import {projector} from './projector.js'
import {furnish} from './objects.js'
import {worktops,light as readingLight} from './reading.js'

// Fit the visible metalwork around the fixed emitters and exhibit mounts.
// Leave the reviewed room description, light atlas and solid proxies intact.
export function fitShadow(parts){
  const fitted=[]
  const seat=(name,p,d,mat='iron')=>fitted.push({name,p,d,mat,edge:.002})
  const columns=parts.filter(b=>b.name==='Column')
  for(const b of parts){
    const [x,y,z]=b.p,[w,h,d]=b.d,side=Math.sign(x)
    if(b.name==='Service tray'||b.name==='Signal wire'){
      // Run outside the 6.90 m reflector ends. Terminate on the first
      // and last beams, clear of the film track and radio canopies.
      const inset=b.name==='Signal wire'?.005:0
      const start=-6.30+inset,end=7.56-inset
      const axis=Math.abs(x)>6?x+side*(7.27-6.2):x
      fitted.push({...b,p:[axis,y,(start+end)/2],d:[w,h,end-start]})
      continue
    }
    if(b.name==='Acoustic fin'){
      if(columns.some(c=>c.p[0]*x>0&&Math.abs(c.p[2]-z)<(c.d[2]+d)/2))continue
      const base=y-h/2,top=5.54
      fitted.push({...b,p:[side*(8-w/2),(base+top)/2,z],d:[w,top-base,d]})
      continue
    }
    if(b.name==='Hanging rail'||b.name==='Projection mask'){
      // Seat the rails on the wall and the projector frame on the rails.
      const back=b.name==='Hanging rail'?-6.65:-6.58
      const front=z+d/2
      fitted.push({...b,p:[x,y,(front+back)/2],d:[w,h,front-back]})
      continue
    }
    if(b.name==='Reflector')seat('Reflector mount',[x,5.556,z],[w-.13,.018,.19])
    if(b.name==='Lintel beam')seat('Lintel bearer',[x,y,-6.505],[w-.11,.083,.16])
    if(b.name==='Negative')seat('Negative mount',[x,y,-6.384],[w+.03,h+.026,.044],'soot')
    if(b.name==='Exit head'){
      // Rails behind the 77 second transcript bridge the door header.
      for(const level of [4.02,5.03])seat('Transcript rail',[-2.84,level,-6.56],[8.6,.085,.064])
    }
    if(b.name==='Side threshold')seat('Threshold channel',[x,3.18,z],[.15,.052,d+.05])
    if(b.name==='Door edge')seat('Jamb channel',[side*1.457,y,z],[.023,h+.03,.065])
    if(b.name==='Door head')seat('Head lining',[0,3.563,-7.28],[2.92,.038,1.44])
    if(b.name==='Splayed jamb')seat('Jamb cap',[side*1.46,3.55,-7.265],[.058,.066,1.47])
    if(b.name==='Reveal trim'){
      for(const a of [-1,1])seat('Reveal angle',[side*1.426,y+a*.286,-6.526],[.088,.065,.115],'steel')
    }
    if(b.name==='Light table inspection')seat('Inspection channel',[x,y+.021,z],[w,.012,.057])
    if(b.name==='Light table top')seat('Print slide',[x,y+h/2+.01,-1.365],[w-.18,.023,.063],'steel')
    fitted.push(b)
  }
  return fitted
}

function merge(items){
  const count=items.reduce((n,g)=>n+g.attributes.position.count,0)
  const result=new T.BufferGeometry()
  for(const name of ['position','normal','uv']){
    const stride=name==='uv'?2:3
    const buffer=new Float32Array(count*stride)
    let offset=0
    for(const geo of items){
      const a=geo.attributes[name].array
      buffer.set(a,offset);offset+=a.length
    }
    result.setAttribute(name,new T.BufferAttribute(buffer,stride))
  }
  for(const g of items)g.dispose()
  return result
}

function envelope(scene,layout,media){
  const walls=new Map(),blockers=[]
  const metal=media.surfaces.metal,wood=media.surfaces.wood
  const palette={
    iron:{color:0x3b3b3a,metalness:.57,roughness:.43,normalMap:metal.nor_gl},
    steel:{color:0x555556,metalness:.49,roughness:.65,map:metal.diff,normalMap:metal.nor_gl},
    bronze:{color:0xc49e72,metalness:.58,roughness:.35,normalMap:metal.nor_gl},
    wood:{color:0xb49f8a,metalness:.04,roughness:.5,map:wood.diff,normalMap:wood.nor_gl},
    soot:{color:0x161518,roughness:.8,normalMap:metal.nor_gl},
    emitter:{color:0xffecd7}
  }
  for(const b of layout.parts){
    if(b.name==='Raking filament')continue
    if(b.mat==='proxy'||b.mat==='portrait')continue
    const set=walls.get(b.mat)??[]
    const shade=b.name==='Wall shade'
    const g=new RoundedBoxGeometry(...(shade?[.26,1.26,.081]:b.d),1,b.edge)
    if(shade)g.translate(0,0,.0145)
    // Keep the original scan scale across seams and narrow strips. Pick
    // the dominant face once for each vertex of the bevelled section.
    const {position,normal,uv}=g.attributes
    for(let i=0;i<position.count;i++){
      const nx=Math.abs(normal.getX(i)),ny=Math.abs(normal.getY(i)),nz=Math.abs(normal.getZ(i))
      const u=nx>ny&&nx>nz?position.getZ(i):position.getX(i)
      const v=ny>nx&&ny>nz?position.getZ(i):position.getY(i)
      uv.setXY(i,u/2+b.p[0]*.14,v/2+b.p[2]*.11)
    }
    set.push(g.translate(...b.p))
    walls.set(b.mat,set)
  }
  for(const [key,list] of walls){
    const mat=key==='emitter'?new T.MeshBasicMaterial(palette[key]):new T.MeshStandardMaterial(palette[key])
    if(mat.normalMap)mat.normalScale.set(.51,.51)
    const mesh=new T.Mesh(merge(list),mat)
    mesh.name=key;scene.add(mesh)
  }
  const floor=[]
  for(const b of layout.parts.filter(r=>r.solid)){
    const [x,y,z]=b.p,[w,h,d]=b.d
    floor.push([x-w/2-.255,x+w/2+.255,z-d/2-.255,z+d/2+.255])
    const proxy=new T.Mesh(new T.BoxGeometry(w,h,d))
    proxy.position.set(x,y,z);proxy.updateMatrixWorld()
    blockers.push(proxy)
  }
  return {floor,blockers}
}

export function wallStops(boxes,open){
  return (p,q)=>{
    // Axis-separated contact retains movement parallel to a boundary.
    for(const [l,r,a,b] of boxes){
      if(p.x>l&&p.x<r&&q.z>a&&q.z<b)p.x=q.x<=l?l:r
      if(p.z>a&&p.z<b&&p.x>l&&p.x<r)p.z=q.z<=a?a:b
    }
    p.z=Math.min(p.z,7.26)
    if(open.north&&p.z< -7.64)p.x=Math.max(-1.15,Math.min(1.15,p.x))
    if(!open.north)p.z=Math.max(p.z,-7.63)
    if(Math.abs(q.x)>7.29){
      p.z=Math.max(2.35,Math.min(4.85,p.z))
    }
    if(!open.east||p.z<2.35||p.z>4.85)p.x=Math.min(p.x,7.29)
    if(!open.west||p.z<2.35||p.z>4.85)p.x=Math.max(p.x,-7.29)
  }
}

export function darkroom(scene,layout,media,actions){
  const meter=roomMeter(layout,media)
  const control={adaptation:meter.scale,gi:{value:1},projection:{value:1}}
  finish(scene,layout,media,control)
  layout=worktops(layout)
  layout.parts=fitShadow(layout.parts)
  const {floor,blockers}=envelope(scene,layout,media)
  const visitor=clearShades(layout.parts,wallStops(floor,{north:true,east:true,west:true}))
  function clear(cast,limit){
    const h=cast.intersectObjects(blockers,false)[0]
    return !h||h.distance+.023>=limit
  }
  const fill=new T.HemisphereLight(0xb6c0df,0xca986d,.87)
  const shade=new T.DirectionalLight(0xffe2bf,1.43)
  shade.position.set(2,7,3)
  const cool=new T.DirectionalLight(0xbacffb,.88)
  cool.position.set(-3,5,-6)
  scene.add(fill,shade,cool)
  let pageLight
  for(const [x,y,z,power] of [[2.36,1.15,1,1.64],[-4.37,1.66,-4.06,1.27],[4.97,1.66,-2.19,1.45]]){
    const light=new T.PointLight(0xffdaac,power,2.7)
    light.position.set(x,y,z);scene.add(light)
    if(x===-4.37)pageLight=light
  }
  const rig=projector(T,media.video,{gate:media.gate,distance:6.5,width:5.4,aspect:640/298,centreY:2.24,spill:false})
  rig.group.position.set(-4.35,0,.15)
  const changer=installChanger(T,rig)
  scene.add(rig.group)
  const objects=furnish(scene,media,actions)
  practical(T,scene,layout,merge,rig,control.projection,media.surfaces.metal)
  const hood=readingLight(T,RoundedBoxGeometry,merge,scene,pageLight)
  const lens=new T.Mesh(new T.BoxGeometry(.686,1.99,1.015))
  lens.position.set(-4.35,.995,.15)
  lens.updateMatrixWorld()
  function pick(ray){
    const h=objects.pick(ray)??actions.listening.pick(ray)
    const optical=ray.intersectObjects([lens,rig.screen],false)[0]
    const r=optical&&(!h||optical.distance<h.distance)?{id:'film',distance:optical.distance}:h
    if(!r)return null
    const solid=ray.intersectObjects(blockers,false)[0]
    if(solid&&solid.distance+.023<r.distance)return null
    return r
  }
  function update(dt,now,camera){
    meter.update(dt,camera,actions.state().reduced)
    rig.update(dt,actions.state().reduced)
    hood(objects.update(dt,now,camera))
  }
  return {rig,changer,objects,pick,clear,listening:actions.listening,constrain:visitor,control,update}
}

// Sample the ground around the feet in the signed Cycles atlas. A bright
// frame of film should change local spill without dimming the next frame.
function roomMeter(layout,media){
  const {rect:[x,y,w,h],p,u,v}=layout.sheets.find(s=>s.name==='Floor')
  const diff=media.direct.image.data,indirect=media.bounce.image.data
  const scale={value:1},stride=media.direct.image.width
  let ev=0
  function sample(X,Z){
    const i=Math.round(x+1+(w-2)*Math.max(0,Math.min(1,(X-p[0])/u[0])))
    const j=Math.round(y+1+(h-2)*Math.max(0,Math.min(1,(Z-p[2])/v[2])))
    const k=4*(j*stride+i)
    const value=i=>(diff[i]*diff[i]+indirect[i]*indirect[i]/16)/65025
    return .2126*value(k)+.7152*value(k+1)+.0722*value(k+2)
  }
  function update(dt,camera,reduced){
    const {x,z}=camera.position
    if(reduced){ev=0;scale.value=1;return}
    if(camera.zoom>1.001)return
    let target=0
    if(Math.abs(x)<8&&Math.abs(z)<8){
      let sum=0
      // Sample a 1.2 m square. Bound black patches under opaque furniture.
      for(let i=-2;i<=2;i++)for(let j=-2;j<=2;j++)
        sum+=Math.max(.012,sample(x+.3*i,z+.3*j))
      // Median floor Y is .04665 in the original linear bake.
      target=Math.max(-.24,Math.min(.24,.44*Math.log2(.04665*25/sum)))
    }
    ev+=(target-ev)*(1-Math.exp(-dt/(target>ev?.88:.42)))
    scale.value=2**ev
  }
  return {scale,update}
}
