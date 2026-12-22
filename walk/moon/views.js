// The crew's own photographs, hung in the air where they were seen. A pin marks
// each place where a camera stood. Close to it the photograph comes up in front
// of the visitor, and from the very place it lies on the world without a seam.
// Pins and photographs belong to the museum, so they throw no shadow.
import {clamp,smooth} from './frame.js'
import {sheet,REACH} from './poses.js'

const SEEN=5,NEAR=1.15 // metres from a pin

export function createViews({T,parent,matter,ground,poses,photo,reduced=()=>false,say=()=>{},onMatch=()=>{}}){
  const uniforms={image:{value:null},edge:{value:1},show:{value:0},line:{value:0},keep:{value:0}}
  // The sheet has a paper margin. What the photograph shows is 0 to 1 in 'at'.
  const MARGIN=.022,geometry=new T.PlaneGeometry(1+2*MARGIN,1+2*MARGIN)
  const uv=geometry.attributes.uv
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*(1+2*MARGIN)-MARGIN,uv.getY(i)*(1+2*MARGIN)-MARGIN)
  const vertexShader='varying vec2 at;void main(){at=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}'
  const inside='step(0.,at.x)*step(at.x,1.)*step(0.,at.y)*step(at.y,1.)'
  // Drawn on the screen before the Moon is. The scans are teal where the film is
  // black. Outside, that cast is taken out with one curve for each colour, which
  // was measured on the black sky and on sunlit soil. The words beside it say so.
  const layer=new T.Scene(),picture=new T.Mesh(geometry,new T.ShaderMaterial({uniforms,vertexShader,toneMapped:false,side:T.DoubleSide,depthTest:false,
    fragmentShader:`uniform sampler2D image;uniform float edge,line,keep;varying vec2 at;
    vec3 coded(vec3 c){return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));}
    vec3 plain(vec3 c){return mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c));}
    void main(){
      vec3 held=texture2D(image,clamp(at,0.,1.)).rgb,scan=coded(held)*255.;
      scan=pow(clamp((scan-vec3(38.2,66.,65.1))/vec3(175.7,172.,178.4),0.,1.),vec3(1.045,.72,.772));
      vec3 c=mix(vec3(.80,.78,.73),mix(plain(scan),held,keep),${inside});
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

  // One thin rod and one small disc for each place. They reach to the shin, so
  // that nothing but the Moon stands before somebody who looks out over it.
  const pins=new T.Group();pins.name='Pins where a camera stood'
  const places=poses.map(pose=>{
    const q=new T.Quaternion(...pose.quaternion),forward=new T.Vector3(0,0,-1).applyQuaternion(q),yaw=Math.atan2(-forward.x,-forward.z)
    const x=pose.position[0]+Math.sin(yaw)*.12+Math.cos(yaw)*.34,z=pose.position[2]+Math.cos(yaw)*.12-Math.sin(yaw)*.34
    return {pose,q,yaw,pin:[x,ground.height(x,z),z],p:new T.Vector3(...pose.position)}
  })
  const bronze=matter({color:new T.Color(.46,.29,.13),metalness:1,roughness:.36})
  const HIGH=.34,rod=new T.CylinderGeometry(.004,.004,HIGH+.1,6).translate(0,HIGH/2-.05,0),rods=new T.InstancedMesh(rod,bronze,Math.max(1,places.length))
  const cells=Math.ceil(Math.sqrt(Math.max(1,places.length))),paper=document.createElement('canvas');paper.width=paper.height=512
  const pen=paper.getContext('2d'),cell=512/cells
  pen.fillStyle='#efe6d2';pen.fillRect(0,0,512,512);pen.fillStyle='#1b1712';pen.textAlign='center';pen.textBaseline='middle'
  const at=new T.Matrix4(),disc=new T.CircleGeometry(.042,24),faces=new T.BufferGeometry(),flat={position:[],normal:[],uv:[]},order=[]
  places.forEach(({pose,pin,yaw},i)=>{
    const u=i%cells,v=i/cells|0
    pen.font=`600 ${Math.round(cell*.27)}px Menlo,Consolas,monospace`;pen.fillText(pose.id.split('-').at(-1),(u+.5)*cell,(v+.52)*cell,cell*.8)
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
  parent.add(pins)

  let away=9,near=null,job=null,image=null,ghost=0,lock=null,glide=0,time=0,turned=0,edge=1,entering=false
  const seen=new Set(),from=new T.Vector3(),facing=new T.Quaternion(),up=new T.Vector3(1,1,1)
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
  function leave(){lock=null;time=0;entering=false}
  return {
    pins,places,seen,
    get near(){return near},get close(){return !!near&&!!image&&!lock&&away<NEAR},get match(){return lock&&{id:lock.pose.id,edge,glide}},
    // Pins matter only where the visitor walks. moving is true while they do.
    update(dt,{x,z,yaw,moving=false}){
      time+=dt
      let best=null,least=SEEN
      for(const p of places){
        const d=Math.hypot(p.p.x-x,p.p.z-z)-(p===near?.8:0)
        if(d<least&&!p.failed){least=d;best=p}
      }
      if(lock&&moving&&time>(entering?1.6:.4))leave()
      if(!lock&&glide<=0&&best!==near)choose(best)
      const d=away=near?Math.hypot(near.p.x-x,near.p.z-z):9
      const goal=!image?0:lock?1:.62*smooth(SEEN,NEAR,d)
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
        }else if(t<5.2)edge=t<.5?0:t<2.7?smooth(.5,2.7,t):t<4.1?1:1-.5*smooth(4.1,5.2,t)
        else edge=clamp(edge-(yaw-turned)*1.1,0,1)
      }else edge=1
      turned=yaw
      uniforms.keep.value=entering?1-smooth(.1,1.1,time):0
      uniforms.edge.value=edge;uniforms.show.value=ghost;uniforms.line.value=lock&&edge>.002&&edge<.998?1:0
      hole.visible=!!image&&ghost>0
    },
    // A photograph that somebody holds in the museum can be the way in. It is
    // loaded first. Resolves to its place, or to nothing.
    async bring(id){
      const place=places.find(p=>p.pose.id===id)
      if(!place||lock)return null
      if(place===near&&image)return place
      return await choose(place)&&near===place?place:null
    },
    // And then it covers all that it showed, until it is drawn aside.
    open(place){
      lock=place;time=0;entering=true;glide=ghost=edge=1
      const first=!seen.has(place.pose.id);seen.add(place.pose.id)
      onMatch(place.pose,first,true)
    },
    // Puts the eye where the camera was. True when it did something.
    act(){
      if(lock){leave();return true}
      if(!near||!image)return false
      lock=near;time=0
      const first=!seen.has(near.pose.id);seen.add(near.pose.id)
      onMatch(near.pose,first)
      return true
    },
    // The walker has placed the eye. While a view is held it is moved on to the
    // camera's place and back again.
    hold(eye){
      if(glide<=0||!near)return
      const k=smooth(0,1,glide)
      from.copy(eye.position).lerp(near.p,k);facing.copy(eye.quaternion).slerp(near.q,k)
      eye.position.copy(from);eye.quaternion.copy(facing)
    },
    // The photograph, before the Moon is drawn round it. True when there is one.
    behind(renderer,eye,cleared){
      if(!hole.visible)return false
      const auto=renderer.autoClear;renderer.autoClear=false
      // A colour behind a scene wipes the screen first.
      layer.background=cleared?null:black
      renderer.render(layer,eye)
      renderer.autoClear=auto
      return true
    },
    dispose(){job?.abort();image?.dispose();geometry.dispose();picture.material.dispose();hole.material.dispose();rod.dispose();label.dispose();faces.dispose();parent.remove(hole,pins)}
  }
}
