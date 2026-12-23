import * as T from 'three'

// Seconds left on the floor. A full light is a second with a voice on the
// tape. An open ring is a second without one. Amber is the visitor's and
// green is the companion's, like their footprints.
const capacity=96

export function trail(world){
  const g=new T.InstancedBufferGeometry(),base=new T.PlaneGeometry(1,1)
  for(const key of ['position','uv'])g.setAttribute(key,base.getAttribute(key))
  g.setIndex(base.getIndex())
  const place=new T.InstancedBufferAttribute(new Float32Array(capacity*4),4)
  const made=new T.InstancedBufferAttribute(new Float32Array(capacity*3),3)
  g.setAttribute('place',place);g.setAttribute('made',made)
  g.instanceCount=0
  const uniforms={now:{value:0},wave:{value:-9},still:{value:0},amber:{value:new T.Color(0xffb35e)},mint:{value:new T.Color(0x7fe6c6)}}
  const lights=new T.Mesh(g,new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      attribute vec4 place;
      attribute vec3 made;
      uniform float now,wave,still;
      varying vec2 p;
      varying float own,voice,age,lift;
      void main(){
        p=(uv-.5)*2.;own=place.w;voice=made.y;
        age=mix(now-made.x,9.,still);
        lift=exp(-pow(abs(made.z-wave)*.62,2.));
        vec3 at=vec3(place.x+position.x*place.z,.021,place.y-position.y*place.z);
        gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);
      }`,
    fragmentShader:`
      uniform vec3 mint,amber;
      varying vec2 p;
      varying float own,voice,age,lift;
      void main(){
        float r=length(p),edge=1.-smoothstep(.86,1.,r);
        float disc=1.-smoothstep(.17,.25,r);
        float ring=exp(-pow(abs(r-.25)/.032,2.));
        float halo=.30*exp(-r/.25)*(.45+.55*voice);
        // One ripple when the second passes.
        float ripple=exp(-pow(abs(r-.25-.62*age)/.05,2.))*exp(-age*2.6)*.8;
        float light=(mix(ring*.85,disc*.8+ring*.5,voice)+halo+ripple)*smoothstep(0.,.12,age);
        light*=1.+1.7*lift;
        gl_FragColor=vec4(mix(mint,amber,own),light*edge*.95);
        #include <colorspace_fragment>
      }`}))
  lights.name='First Step · seconds on the floor'
  lights.frustumCulled=false;lights.renderOrder=3;lights.visible=false
  world.add(lights)
  const cards=[]
  let next=0,clock=0,wave=-9,running=false
  return {
    get count(){return next},
    add(spots){
      for(const s of spots){
        if(next>=capacity)return
        place.setXYZW(next,s.x,s.z,s.size??1,s.own?1:0)
        made.setXYZ(next,clock,s.voice?1:0,s.order)
        next++
      }
      place.needsUpdate=made.needsUpdate=true
      g.instanceCount=next;lights.visible=next>0
    },
    // A piece of the printed page, flat on the floor and over any light there. `yaw` is the way the
    // visitor looks when it lies the right way up for them.
    card(map,{x,z,yaw,width=1.5,ratio=2.2}){
      const mesh=new T.Mesh(new T.PlaneGeometry(width,width/ratio),
        new T.MeshBasicMaterial({map,transparent:true,opacity:0,toneMapped:false,depthWrite:false}))
      mesh.name='First Step · printed line'
      mesh.rotation.set(-Math.PI/2,0,yaw)
      mesh.position.set(x,.036,z);mesh.renderOrder=4
      world.add(mesh);cards.push(mesh)
    },
    // A card the visitor has walked past turns to face them while nobody is
    // looking, so it reads the right way up when they look back.
    face({x,z,yaw}){
      for(const c of cards){
        const dx=c.position.x-x,dz=c.position.z-z,far=Math.hypot(dx,dz)
        if(far>1&&(-Math.sin(yaw)*dx-Math.cos(yaw)*dz)/far<.35)c.rotation.z=Math.atan2(-dx,-dz)
      }
    },
    // The light runs once along the walk, from its first second to its last.
    run(){wave=-2;running=true},
    update(dt,reduced){
      clock+=dt
      uniforms.now.value=clock;uniforms.still.value=reduced?1:0
      if(running){
        wave+=dt*11
        if(wave>70){running=false;wave=-9}
      }
      uniforms.wave.value=reduced?-9:wave
      for(const c of cards)c.material.opacity=Math.min(1,c.material.opacity+(reduced?1:dt*1.6))
    },
    dispose(){
      lights.removeFromParent();g.dispose();base.dispose();lights.material.dispose()
      for(const c of cards){c.removeFromParent();c.geometry.dispose();c.material.map.dispose();c.material.dispose()}
    }}
}

// Seconds spent standing still would lie on top of each other. They open like
// the seeds of a sunflower around the foot instead.
export function spread(spots,x,z,gap=.3){
  let k=0
  for(let i=spots.length-1;i>=0&&Math.hypot(spots[i].fx-x,spots[i].fz-z)<gap;i--)k++
  const a=k*2.39996,r=k?.2*Math.sqrt(k):0
  return {x:x+Math.cos(a)*r,z:z+Math.sin(a)*r,fx:x,fz:z}
}
