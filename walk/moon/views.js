// The crew's own photographs, hung in the air where they were seen. A pin marks
// each spot where a camera stood, from the second in which it was first used there.
// Close to it a photograph comes up in front of the visitor, and from the very place
// it lies on the world without a seam. Where somebody photographed all round, all of
// his prints come up: see ring.js.
// Pins and photographs belong to the museum, so they throw no shadow.
import {clamp,smooth,toward,HATCH,ours} from './frame.js'
import {sheet,REACH} from './poses.js'
import {createRing,along,LEAST} from './ring.js'
import {HEADING} from './lander.js'
import {scanCode} from './scan.js'

const SEEN=3.4,NEAR=.95 // metres from a pin
const STEP=.55,REST=.35 // one spot is this wide, and a look has to rest this long
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
// Eagle's four foot pads. Whoever photographed the plaque held the camera over one of them.
const PADS=[0,90,180,270].map(a=>toward(HEADING+a).map(v=>v*4.23))

// Photographs from one spot share a pin. A panorama has one, however wide the small
// circle was in which he turned. First to last, as they were taken. What was taken
// from Eagle's window has none: nobody can stand there. A visitor may well have stood
// outside before the hatch was opened.
export function spots(poses){
  const list=[]
  for(const pose of poses.filter(p=>p.own||!(p.t<HATCH)).sort((a,b)=>(a.t??0)-(b.t??0))){
    const [x,,z]=pose.position
    const spot=list.find(s=>pose.ring?s.ring===pose.ring:!s.ring&&s.poses.some(p=>Math.hypot(p.position[0]-x,p.position[2]-z)<STEP))
    if(spot)spot.poses.push(pose)
    else list.push({ring:pose.ring??0,t:pose.t??0,poses:[pose]})
  }
  for(const s of list)if(s.poses.length<LEAST)s.ring=0
  return list
}
// What its pin says.
export function named({ring,poses}){
  const [first,last]=[poses[0],poses.at(-1)].map(p=>p.name??p.id.split('-').at(-1))
  return poses.length===1?first:ring?first+'–'+last.slice(-2):first+' +'+(poses.length-1)
}

export function createViews({T,renderer,parent,matter,ground,poses,photo,mine=()=>null,quality='high',reduced=()=>false,say=()=>{},onMatch=()=>{},onRing=()=>{}}){
  const uniforms={image:{value:null},edge:{value:1},show:{value:0},line:{value:0},keep:{value:0}}
  // The sheet has a paper margin. What the photograph shows is 0 to 1 in 'at'.
  const MARGIN=.022,geometry=new T.PlaneGeometry(1+2*MARGIN,1+2*MARGIN)
  const uv=geometry.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*(1+2*MARGIN)-MARGIN,uv.getY(i)*(1+2*MARGIN)-MARGIN)
  const vertexShader='varying vec2 at;void main(){at=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}'
  const inside='step(0.,at.x)*step(at.x,1.)*step(0.,at.y)*step(at.y,1.)'
  // Drawn on the screen before the Moon is.
  const layer=new T.Scene(),ring=createRing({T,renderer,parent,layer,photo,quality}),picture=new T.Mesh(geometry,new T.ShaderMaterial({uniforms,vertexShader,toneMapped:false,side:T.DoubleSide,depthTest:false,
    fragmentShader:`uniform sampler2D image;uniform float edge,line,keep;varying vec2 at;
    ${scanCode}
    void main(){
      vec3 held=texture2D(image,clamp(at,0.,1.)).rgb,c=mix(vec3(.80,.78,.73),mix(scan(held),held,keep),${inside});
      c=mix(c,vec3(1.,.93,.8),line*(1.-smoothstep(0.,max(.0012,fwidth(at.x)*1.4),abs(at.x-edge))));
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`}))
  // In the Moon's own scene the same sheet only writes how much of the screen
  // underneath stays: see 'around' in film.js. Whatever stands in front hides it.
  const hole=new T.Mesh(geometry,new T.ShaderMaterial({uniforms,vertexShader,side:T.DoubleSide,transparent:true,depthWrite:false,
    blending:T.CustomBlending,blendSrc:T.ZeroFactor,blendDst:T.OneFactor,blendSrcAlpha:T.OneFactor,blendDstAlpha:T.ZeroFactor,
    fragmentShader:`uniform float edge,show;varying vec2 at;void main(){
      float soft=max(.0008,fwidth(at.x));
      gl_FragColor=vec4(0.,0.,0.,-show*(1.-smoothstep(edge-soft,edge+soft,at.x)));
    }`}))
  for(const o of [picture,hole]){o.matrixAutoUpdate=false;o.frustumCulled=false}
  hole.renderOrder=50;hole.visible=false
  const black=new T.Color(0,0,0)
  layer.add(picture)
  parent.add(hole)

  // One thin rod and one small disc for each spot. They reach to the shin, so
  // that nothing but the Moon stands before somebody who looks out over it.
  const pins=new T.Group();pins.name='Pins where a camera stood'
  const stands=spots(poses).map(({ring,t,poses},order)=>{
    const s={ring,t,order,name:named({ring,poses}),p:new T.Vector3(),asked:false}
    s.places=poses.map(pose=>{
      const q=new T.Quaternion(...pose.quaternion),forward=new T.Vector3(0,0,-1).applyQuaternion(q),p=new T.Vector3(...pose.position)
      s.p.addScaledVector(p,1/poses.length)
      return {pose,q,p,stand:s,yaw:Math.atan2(-forward.x,-forward.z)}
    })
    // On his right hand, and a step back where a foot pad is in the way.
    const {yaw}=s.places[0],{x,z}=s.p,beside=back=>[x+Math.sin(yaw)*back+Math.cos(yaw)*.34,z+Math.cos(yaw)*back-Math.sin(yaw)*.34]
    const [px,pz]=[.12,.9].map(beside).find(([a,b],i)=>i||PADS.every(([c,d])=>Math.hypot(a-c,b-d)>.6))
    s.yaw=yaw;s.pin=[px,ground.height(px,pz),pz]
    for(const p of s.places)p.pin=s.pin
    return s
  }),places=stands.flatMap(s=>s.places)
  const bronze=matter({color:new T.Color(.46,.29,.13),metalness:1,roughness:.36})
  const HIGH=.34,rod=new T.CylinderGeometry(.004,.004,HIGH+.1,6).translate(0,HIGH/2-.05,0),rods=new T.InstancedMesh(rod,bronze,Math.max(1,stands.length))
  const cells=Math.ceil(Math.sqrt(Math.max(1,stands.length))),SIDE=quality==='low'?512:1024,paper=document.createElement('canvas');paper.width=paper.height=SIDE
  const pen=paper.getContext('2d'),cell=SIDE/cells
  pen.fillStyle='#efe6d2';pen.fillRect(0,0,SIDE,SIDE);pen.fillStyle='#1b1712';pen.textAlign='center';pen.textBaseline='middle'
  const at=new T.Matrix4(),disc=new T.CircleGeometry(.042,24),faces=new T.BufferGeometry(),flat={position:[],normal:[],uv:[]},order=[]
  stands.forEach(({name,pin,yaw},i)=>{
    const u=i%cells,v=i/cells|0
    pen.font=`600 ${Math.round(cell*.27)}px Menlo,Consolas,monospace`;pen.fillText(name,(u+.5)*cell,(v+.52)*cell,cell*.86)
    // The number faces whoever stands behind the pin and looks down at it, the
    // camera's way.
    const g=disc.clone().rotateX(-.95).rotateY(yaw).translate(pin[0]+Math.sin(yaw)*.012,pin[1]+HIGH+.02,pin[2]+Math.cos(yaw)*.012),a=g.attributes,first=flat.position.length/3
    flat.position.push(...a.position.array);flat.normal.push(...a.normal.array)
    for(let k=0;k<a.uv.count;k++)flat.uv.push((u+a.uv.getX(k))/cells,1-(v+1-a.uv.getY(k))/cells)
    for(const k of g.index.array)order.push(first+k)
    g.dispose()
    rods.setMatrixAt(i,at.makeTranslation(...pin))
  })
  const label=new T.CanvasTexture(paper);label.colorSpace=T.SRGBColorSpace;label.anisotropy=4
  for(const [name,list] of Object.entries(flat))faces.setAttribute(name,new T.Float32BufferAttribute(list,name==='uv'?2:3))
  faces.setIndex(order);disc.dispose()
  const enamel=matter({color:new T.Color(.4,.4,.4),map:label,roughness:.45,emissive:0xffffff,emissiveMap:label,emissiveIntensity:.006,side:T.DoubleSide})
  rods.frustumCulled=false;pins.add(rods,new T.Mesh(faces,enamel))
  parent.add(ours(pins))

  const round=order.length/Math.max(1,stands.length)
  let away=9,near=null,job=null,image=null,ghost=0,lock=null,glide=0,time=0,turned=0,edge=1,entering=false,idea=null,rest=0,taken=-1,fine=0,fresh=false
  // Which one of a spot comes first, and whether one was sent for. That one is left alone.
  let wanted=null,held=false
  const seen=new Set(),home=new Set(),from=new T.Vector3(),stay=new T.Vector3(),aim=new T.Quaternion(),up=new T.Vector3(1,1,1)
  function hang(place){
    const s=sheet(place.pose,REACH)
    picture.matrix.compose(new T.Vector3(...s.middle),place.q,up).scale(new T.Vector3(s.width,s.height,1))
    picture.matrixWorld.copy(picture.matrix);hole.matrix.copy(picture.matrix)
  }
  function choose(place){
    job?.abort();image?.dispose();image=uniforms.image.value=null;ghost=0;near=place
    if(!place)return
    const mine=job=new AbortController();hang(place)
    return photo(place.pose.id,mine.signal).then(t=>{if(mine.signal.aborted)return t.dispose();image=uniforms.image.value=t;return true})
      .catch(()=>{if(!mine.signal.aborted){place.failed=true;say('That photograph could not be loaded.')}})
  }
  function leave(){lock=null;time=0;entering=false;rest=0}
  // A picture that the visitor took has a place as well, but no pin.
  function own(pose){
    const q=new T.Quaternion(...pose.quaternion),p=new T.Vector3(...pose.position),forward=new T.Vector3(0,0,-1).applyQuaternion(q)
    const place={pose,q,p,yaw:Math.atan2(-forward.x,-forward.z)}
    place.stand={ring:0,t:pose.t,p,places:[place]}
    return place
  }
  // The pins of photographs that had been taken by then.
  function standing(clock){
    if(Math.floor(clock)===taken)return
    taken=Math.floor(clock);let n=0;while(n<stands.length&&stands[n].t<=clock)n++
    rods.count=n;faces.setDrawRange(0,n*round);pins.visible=n>0
  }
  // Somebody had taken it by then, or it answers a word. A panorama begins with its first.
  const due=({pose,stand},clock)=>stand.asked||!((stand.ring?stand.t:pose.t)>clock)
  // Of the photographs from one spot the one that was not seen yet, and among
  // those the one that looks the visitor's way. In a panorama only that counts. Some
  // spots were used twice, and what was taken later there comes later.
  function facing(s,yaw,clock){
    let best=null,least=99
    s.places.forEach((p,i)=>{
      const far=p.pose.id===wanted?-9:Math.abs(wrap(p.yaw-yaw))+(!s.ring&&seen.has(p.pose.id)?9:0)+i*.01-(p===near?.15:0)
      if(!p.failed&&due(p,clock)&&far<least){least=far;best=p}
    })
    return best
  }
  return {
    pins,places,stands,seen,ring,
    get near(){return near},get close(){return !!near&&!!image&&!lock&&glide<=0&&away<NEAR},
    get match(){return lock&&{id:lock.pose.id,edge,glide,ring:lock.stand.ring?ring.up:0}},
    // How far the eye has gone to the camera's place, from 0 to 1, also on its way back.
    get held(){return glide},
    // Pins matter only where the visitor walks. moving is true while they do. No
    // photograph is there before the second in which it was taken, unless it
    // answers a word.
    update(dt,{x,z,yaw,moving=false,clock=Infinity}){
      time+=dt
      standing(clock)
      let best=null,least=SEEN
      for(const s of stands){
        if(s.t>clock&&!s.asked)continue
        // The one that is up keeps its place for a hand's breadth or two. Some pins are only
        // two thirds of a metre apart.
        const d=Math.hypot(s.p.x-x,s.p.z-z)-(s===near?.stand?.2:0)
        // Whoever comes back may ask once more for what did not arrive.
        if(d>SEEN+1)for(const p of s.places)p.failed=false
        // Whoever has just come out sees the place first. The photographs that were
        // taken where they stand come up when they return.
        if(fresh&&d<SEEN)home.add(s)
        if(home.has(s)){if(d<SEEN)continue;home.delete(s)}
        if(d<least&&s.places.some(p=>!p.failed)){least=d;best=s}
      }
      fresh=false
      best&&=facing(best,yaw,clock)
      if(lock&&moving&&time>(entering?1.6:.4))leave()
      // Whoever only walks past, or turns round quickly, loads nothing.
      if(best!==idea||Math.abs(yaw-turned)>dt*1.2){idea=best;rest=0}else rest+=dt
      // One that is only taken later goes at once, even while the visitor looks round.
      if(!lock&&!held&&glide<=0&&near&&!due(near,clock))choose(null)
      if(!lock&&!held&&glide<=0&&best!==near&&(!best||rest>REST))choose(best)
      // He stepped round in a small circle. Its middle counts as his place, and so does the spot
      // where he took the one that lies ahead: for frame 5915 the two are more than a metre apart.
      const apart=p=>Math.hypot(p.x-x,p.z-z),d=away=!near?9:near.stand.ring?Math.min(apart(near.stand.p),apart(near.p)):apart(near.p)
      const whole=!!lock?.stand.ring&&!entering
      const goal=!image||whole?0:lock?1:.62*smooth(SEEN,NEAR,d)
      ghost+=clamp(goal-ghost,-dt/.5,dt/.5)
      glide=reduced()?(lock?1:0):clamp(glide+(lock?dt:-dt)/.9,0,1)
      if(lock){
        // First the world, then the photograph drawn across it, then half of
        // each. From there the visitor holds the edge.
        const t=time-(reduced()?0:.9)
        // Whoever came in through the photograph sees it first, and then the place.
        if(entering){
          edge=reduced()?+(time<1.8):1-smooth(1.3,3.9,time)
          if(time>4.2)leave()
        }else if(t<5.2)edge=reduced()?t<.5?0:t<4.1?1:.5:t<.5?0:t<2.7?smooth(.5,2.7,t):t<4.1?1:1-.5*smooth(4.1,5.2,t)
        else edge=clamp(edge-(yaw-turned)*1.1,0,1)
      }else edge=1
      turned=yaw
      // Only a scan of the archive has a cast to lose.
      uniforms.keep.value=near?.pose.own?1:entering?1-smooth(.1,1.1,time):0
      uniforms.edge.value=edge;uniforms.show.value=ghost;uniforms.line.value=lock&&edge>.002&&edge<.998?1:0
      hole.visible=picture.visible=!!image&&ghost>0
      // Now it lies on everything that it showed, whatever stands there.
      hole.material.depthTest=!lock&&glide<.5
      if(ring.on){
        if(!reduced())stay.lerp(from.set(...along(near.stand.places,yaw)),1-Math.exp(-dt/.3))
        ring.update(dt,{show:whole?1:smooth(0,1,glide),start:whole&&(time>.9||reduced()),still:reduced(),fine})
      }
    },
    // Somebody looks out through the door, at that second.
    until:standing,
    // These stand there now, whatever the clock says: they answer a word.
    answer(list=[]){for(const s of stands)s.asked=list.some(p=>p.stand===s)},
    // Somebody comes out onto the ground.
    arrive(){home.clear();fresh=true;held=false},
    // The photograph that somebody was sent here for, before the others of the same spot.
    prefer(id){wanted=id},
    // A photograph that somebody holds in the museum can be the way in. It is
    // loaded first. Resolves to its place, or to nothing.
    async bring(id){
      const pose=places.some(p=>p.pose.id===id)?null:mine(id)
      const place=pose?own(pose):places.find(p=>p.pose.id===id)
      if(!place||lock)return null
      // Whoever has sent for it may walk past others until they go through it.
      held=true
      if(place===near&&image||await choose(place)&&near===place)return place
      held=false;return null
    },
    // And then it covers all that it showed, until it is drawn aside.
    open(place){
      lock=place;time=0;entering=true;glide=ghost=edge=1;home.clear();fresh=held=false
      const first=!seen.has(place.pose.id);seen.add(place.pose.id)
      onMatch(place.pose,first,true)
    },
    // Puts the eye where the camera was. True when it did something.
    act(){
      if(lock){leave();return true}
      if(!near||!image)return false
      lock=near;time=0
      if(near.stand.ring){
        const s=near.stand,first=s.places.some(p=>!seen.has(p.pose.id));for(const p of s.places)seen.add(p.pose.id)
        // Without motion the eye stays in the middle of his circle.
        stay.copy(s.p);if(!reduced())stay.set(...along(s.places,turned))
        ring.open(s,{onTrouble:p=>{p.failed=true;say('One photograph of this panorama could not be loaded.')}})
        onRing(s,first)
        return true
      }
      const first=!seen.has(near.pose.id);seen.add(near.pose.id)
      onMatch(near.pose,first)
      return true
    },
    // The visitor has gone home, perhaps with a photograph still before their eyes. One
    // that is on its way is not wanted any more.
    shut(){if(!image)choose(null);held=false;leave();glide=ghost=0;edge=1;hole.visible=false;ring.close()},
    // The walker has placed the eye. While a view is held it is moved on to the
    // camera's place and back again.
    hold(eye){
      if(glide<=0||!near)return
      const k=smooth(0,1,glide)
      // In a panorama the visitor looks where they like.
      if(ring.on){eye.position.copy(from.copy(eye.position).lerp(stay,k));ring.follow(eye.position);return}
      from.copy(eye.position).lerp(near.p,k);aim.copy(eye.quaternion).slerp(near.q,k)
      eye.position.copy(from);eye.quaternion.copy(aim)
    },
    // The photograph, before the Moon is drawn round it. True when there is one.
    behind(renderer,eye,cleared){
      if(!hole.visible&&!ring.hole.visible)return false
      fine=ring.on?ring.fine(eye,renderer.getRenderTarget()?.height??renderer.domElement.height):0
      const auto=renderer.autoClear;renderer.autoClear=false
      // A colour behind a scene wipes the screen first.
      layer.background=cleared?null:black
      renderer.render(layer,eye)
      renderer.autoClear=auto
      return true
    },
    dispose(){job?.abort();image?.dispose();ring.dispose();geometry.dispose();picture.material.dispose();hole.material.dispose();rod.dispose();label.dispose();faces.dispose();parent.remove(hole,pins)}
  }
}
