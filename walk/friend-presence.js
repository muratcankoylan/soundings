import * as T from 'three'
import {company} from './light.js'

// The companion is a small lamp carried at hand height, a pool of light on
// the floor, a second set of footprints and one more outline in the projector
// beam. There is no figure to look at and nobody is being impersonated.
const mint=new T.Color(0x86e9cd),amber=new T.Color(0xffc987)
const hand=1.03,capacity=720,recent=30

// Additive light has to reach black before the edge of its square, or a
// disc with a rim floats in the room instead of a lamp.
function glow(shape){
  // Eight bits of linear light show as rings in a dark room. Half floats don't.
  const n=128,half=T.DataUtils.toHalfFloat,data=new Uint16Array(n*n*4)
  for(let i=0;i<n*n;i++){
    const r=Math.hypot(i%n-63.5,(i/n|0)-63.5)/63.5
    const edge=Math.max(0,1-r),[red,green,blue]=shape(r,edge*edge*(3-2*edge))
    data.set([half(red),half(green),half(blue),half(1)],i*4)
  }
  const light=new T.DataTexture(data,n,n,T.RGBAFormat,T.HalfFloatType)
  light.minFilter=light.magFilter=T.LinearFilter;light.needsUpdate=true
  return light
}

// A plain sole with a heel for the visitor, transverse bars for the companion.
function trail(){
  const g=new T.InstancedBufferGeometry()
  const base=new T.PlaneGeometry(1,1)
  g.setAttribute('position',base.getAttribute('position'))
  g.setAttribute('uv',base.getAttribute('uv'))
  g.setIndex(base.getIndex())
  const place=new T.InstancedBufferAttribute(new Float32Array(capacity*4),4)
  const made=new T.InstancedBufferAttribute(new Float32Array(capacity*2),2)
  place.setUsage(T.DynamicDrawUsage);made.setUsage(T.DynamicDrawUsage)
  g.setAttribute('place',place);g.setAttribute('made',made)
  g.instanceCount=0
  const uniforms={now:{value:0},shown:{value:0},mint:{value:mint},amber:{value:amber}}
  const mesh=new T.Mesh(g,new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,
    blending:T.AdditiveBlending,
    vertexShader:`
      attribute vec4 place;
      attribute vec2 made;
      uniform float now,shown;
      varying vec2 sole;
      varying float own,alpha;
      void main(){
        sole=uv-.5;own=place.w;
        float age=now-made.x;
        alpha=max(.62*(1.-smoothstep(4.,${recent.toFixed(1)},age)),shown*.8)*step(0.,age);
        float c=cos(place.z),s=sin(place.z);
        vec2 p=position.xy*vec2(.108,.292);
        vec3 at=vec3(place.x+p.x*c-p.y*s,.0195,place.y-p.x*s-p.y*c);
        gl_Position=projectionMatrix*viewMatrix*vec4(at,1.);
        if(alpha<.004)gl_Position=vec4(2.,2.,2.,1.);
      }`,
    fragmentShader:`
      uniform vec3 mint,amber;
      varying vec2 sole;
      varying float own,alpha;
      float part(vec2 p,vec2 r){return 1.-smoothstep(.72,1.,length(p/r));}
      void main(){
        float ball=part(sole-vec2(0.,.17),vec2(.43,.31));
        float heel=part(sole+vec2(0.,.33),vec2(.33,.16));
        float shape=max(ball,heel);
        float bars=.35+.65*smoothstep(-.1,.45,sin(sole.y*54.));
        gl_FragColor=vec4(mix(mint,amber,own),shape*alpha*mix(bars,.72,own)*.5);
        #include <colorspace_fragment>
      }`
  }))
  mesh.name='Shared walk · footprints';mesh.frustumCulled=false;mesh.renderOrder=3
  let next=0
  return {mesh,uniforms,add(prints){
    for(const p of prints){
      const i=next++%capacity
      place.setXYZW(i,p.x,p.z,p.yaw,p.own?1:0);made.setXY(i,p.n,0)
    }
    place.needsUpdate=made.needsUpdate=true
    g.instanceCount=Math.min(next,capacity)
    uniforms.now.value=prints.at(-1).n
  }}
}

export function presence(scene){
  const group=new T.Group();group.name='Companion'
  const lamp=new T.Sprite(new T.SpriteMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    map:glow((r,edge)=>{
      const core=Math.exp(-((r/.052)**2)),halo=.46*Math.exp(-r/.085)*edge,air=.085*Math.exp(-r/.3)*edge
      return [core+.62*halo+.42*air,core+halo+air,core+.87*halo+.8*air]
    })}))
  const pool=new T.Mesh(new T.PlaneGeometry(2.5,2.5),new T.MeshBasicMaterial({transparent:true,depthWrite:false,
    blending:T.AdditiveBlending,color:mint,map:glow((r,edge)=>{const v=Math.exp(-r/.34)*edge;return [v,v,v]})}))
  pool.rotation.x=-Math.PI/2;pool.position.y=.0175;pool.renderOrder=2
  const steps=trail()
  // Where the two of you stood. Drawn with the footprints, never by itself.
  const spots=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-Math.PI/2),
    new T.MeshBasicMaterial({transparent:true,depthWrite:false,blending:T.AdditiveBlending,color:amber,map:pool.material.map}),24)
  spots.name='Shared walk · where we stood';spots.count=0;spots.visible=false;spots.frustumCulled=false;spots.renderOrder=2
  const matrix=new T.Matrix4()
  group.add(lamp,pool);scene.add(group,steps.mesh,spots)
  group.visible=false
  let on=0,level=0,clock=0,shown=0,until=0,lift=0,wave=0,nod=0,answer=null,seed=0
  const light={x:0,y:hand,z:0,level:0,real:false}
  return {
    // The lamp as develop.js needs it, to light the room round it.
    light,
    prints:steps.add,
    reveal(seconds=14,places=[]){
      until=clock+seconds
      const best=places.toSorted((a,b)=>b.seconds-a.seconds).slice(0,24)
      best.forEach(({x,z,seconds:held},i)=>{
        const size=.8+Math.min(2.6,Math.sqrt(held)*.38)
        spots.setMatrixAt(i,matrix.makeScale(size,1,size).setPosition(x,.0165,z))
      })
      spots.count=best.length;spots.instanceMatrix.needsUpdate=true
    },
    wave(seconds=3){wave=clock+seconds},
    // The second shadow can answer with its head too.
    gesture(kind){answer={kind,at:clock}},
    get lit(){return on},get waving(){return clock<wave},
    update(dt,{x,z,present,speaking,loud=null,doubt,step=0,reduced}){
      clock+=dt
      const ease=(now,to,tau)=>now+(to-now)*(1-Math.exp(-dt/tau))
      on=ease(on,present?1:0,present?.9:.35)
      if(!present&&on<.01)on=0
      // While its voice is heard, the light goes with it. It breathes and does not flash.
      level=ease(level,speaking?loud===null||reduced?1:.35+.65*loud:0,.15)
      shown=ease(shown,clock<until?1:0,.7)
      steps.uniforms.shown.value=shown
      spots.visible=spots.count>0&&shown>.01;spots.material.opacity=shown*.5
      group.visible=on>0
      // Trembling means the same thing here as it does for the photographs.
      seed+=dt*(reduced?0:1)
      const nerves=doubt*(reduced?0:1)
      const jx=.016*nerves*Math.sin(seed*31)+.007*nerves*Math.sin(seed*47+1)
      const jy=.013*nerves*Math.sin(seed*37+2)
      const sway=reduced?0:.012*Math.sin(clock*1.3)
      // Under three times a second, because a lamp may be unsure for minutes: see riddle.js.
      const flicker=1-(reduced?0:.05*Math.sin(clock*7.3)*Math.sin(clock*3.1))-.24*nerves*(.5+.5*Math.sin(seed*17))
      lamp.position.set(x+jx,hand+sway+jy+.018*step,z)
      const size=.66+.2*level
      lamp.scale.set(size,size,1)
      lamp.material.opacity=on*flicker*(.72+.28*level)
      pool.position.x=x;pool.position.z=z
      Object.assign(light,lamp.position);light.level=on*flicker*(.72+.28*level)
      // Where the lamp lights the floor itself, the drawn pool is only its shine.
      pool.material.opacity=on*flicker*(.3+.22*level)*(light.real?.3:1)
      lift=ease(lift,clock<wave?1:0,.22)
      const age=answer?clock-answer.at:9
      const turn=age<1.25?Math.sin(age*13)*(1-age/1.25):0
      nod=answer?.kind==='no'?turn*.05:0
      const body=company.companion.value,pose=company.companionPose.value
      body[0]=x+jx*2;body[1]=1.555+(answer?.kind==='yes'?turn*.034:0)+sway*.35;body[2]=z;body[3]=on
      pose[0]=lift*(2.05+(reduced?0:.34*Math.sin(clock*8.5)))
      pose[1]=nod
    }
  }
}
