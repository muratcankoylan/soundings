import * as T from 'three'
import {doors} from './guide-doors.js'

// Distances in world metres. The strip includes a dim pool on each side
// of a 30 mm brass filament. Keep it just above the passage's raised sills.
const run=12,edge=.095,height=.018,capacity=24

// A single light can serve the whole building. Follow the first front-facing
// sign plane the checked path crosses, even when the final room is out of sight.
const gates=Object.values(doors).map(sign=>({
  sign,nx:Math.round(Math.sin(sign.yaw)),nz:Math.round(Math.cos(sign.yaw))
}))
function crossing(x,z,n){
  for(let i=0;i<n;i++){
    const dx=x[i+1]-x[i],dz=z[i+1]-z[i]
    let first=null,until=1
    for(const {sign,nx,nz} of gates){
      const approach=-(dx*nx+dz*nz)
      if(approach<=0)continue
      const a=x[i]-sign.x,b=z[i]-sign.z
      const t=(a*nx+b*nz)/approach
      if(t<=0||t>until||Math.abs((a+t*dx)*nz-(b+t*dz)*nx)>1.5)continue
      first=sign;until=t
    }
    if(first)return first
  }
  return null
}

function threshold(){
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      varying vec2 face;
      void main(){
        face=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 face;
      void main(){
        float edge=abs(abs(face.x-.5)-.397);
        float side=1.-smoothstep(.0,.097,edge);
        float line=1.-smoothstep(.001,.006,edge);
        float foot=1.-smoothstep(.0,.18,face.y);
        float wash=1.-smoothstep(.0,.22,1.-face.y);
        float fade=1.-smoothstep(.965,1.,face.y);
        float halo=.14*side*side+.19*foot*side+.12*wash;
        float strength=(line*.65+halo)*fade*(1.-smoothstep(.4,.5,abs(face.x-.5)));
        gl_FragColor=vec4(.40,.97,.81,strength);
        #include <colorspace_fragment>
      }`
  })
  const light=new T.Mesh(new T.PlaneGeometry(1,1),material)
  light.name='Guide · next threshold'
  light.visible=false
  return light
}

export function createPath(scene,camera,reduced){
  const phase={value:-1},length={value:0}
  const material=new T.ShaderMaterial({
    transparent:true,depthTest:true,depthWrite:false,
    uniforms:{phase,extent:length},
    vertexShader:`
      varying vec2 strip;
      void main(){
        strip=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 strip;
      uniform float phase,extent;
      void main(){
        float d=abs(strip.x),s=strip.y;
        float light=0.;
        if(phase>=0.){
          // A short leading edge and long tail follow the bends at the same speed.
          float t=fract(s/3.6-phase+.5)-.5;
          light=smoothstep(-.29,0.,t)*(1.-smoothstep(0.,.048,t));
        }
        float aa=max(.001,.55*fwidth(strip.x));
        float width=.015+.006*light;
        float core=1.-smoothstep(width-aa,width+aa,d);
        float pool=pow(max(0.,1.-d/${edge}),2.);
        float opacity=(.66+.11*light)*core+(.11+.12*light)*pool;
        opacity*=smoothstep(.15,.75,s)*(1.-smoothstep(8.,${run.toFixed(1)},s));
        opacity*=smoothstep(0.,.14,extent-s);
        vec3 brass=mix(vec3(.87,.54,.22),vec3(.40,.97,.81),light);
        gl_FragColor=vec4(brass,opacity);
        #include <colorspace_fragment>
      }`
  })
  // Two vertices per station. Reuse the same buffers as the walker moves.
  const geometry=new T.BufferGeometry(),vertices=2*(capacity+1)
  const positions=new T.BufferAttribute(new Float32Array(vertices*3),3).setUsage(T.DynamicDrawUsage)
  const uv=new T.BufferAttribute(new Float32Array(vertices*2),2).setUsage(T.DynamicDrawUsage)
  const indices=[]
  for(let i=0;i<2*capacity;i+=2)indices.push(i,i+1,i+2,i+1,i+3,i+2)
  geometry.setIndex(indices)
  geometry.setAttribute('position',positions)
  geometry.setAttribute('uv',uv)
  geometry.setDrawRange(0,0)
  const mesh=new T.Mesh(geometry,material)
  mesh.name='Guide · floor light'
  mesh.renderOrder=1 // the reflective gallery deck is also transparent
  mesh.frustumCulled=false
  mesh.visible=false
  const light=threshold()
  mesh.add(light)
  scene.add(mesh)

  const x=new Float64Array(capacity+1),z=x.slice(),s=x.slice()
  function rebuild(n){
    let a=0,b=0
    for(let i=0;i<=n;i++){
      const distance=s[i+1]-s[i]
      const c=i===n?a:(x[i+1]-x[i])/distance
      const d=i===n?b:(z[i+1]-z[i])/distance
      if(!i){a=c;b=d}
      // Intersect the two offsets at the waypoint. Limit the mitre on
      // hairpins and short legs so the edges cannot fold over one another.
      const short=i&&i<n?Math.min(distance,s[i]-s[i-1]):Infinity
      const scale=edge/Math.max(1+a*c+b*d,.5,edge*Math.abs(a*d-b*c)/(.4*short))
      const dx=-(b+d)*scale,dz=(a+c)*scale
      positions.setXYZ(2*i,x[i]-dx,height,z[i]-dz)
      positions.setXYZ(2*i+1,x[i]+dx,height,z[i]+dz)
      uv.setXY(2*i,-edge,s[i])
      uv.setXY(2*i+1,edge,s[i])
      a=c;b=d
    }
    positions.needsUpdate=uv.needsUpdate=true
    length.value=s[n]
    geometry.setDrawRange(0,n*6)
    const next=crossing(x,z,n)
    light.visible=!!next
    if(next){
      const rise=next.y-next.height/2
      light.position.set(next.x+.045*Math.sin(next.yaw),rise/2,next.z+.045*Math.cos(next.yaw))
      light.scale.set(3.76,rise,1)
      light.rotation.y=next.yaw
    }
  }
  function hide(){
    mesh.visible=light.visible=false
    geometry.setDrawRange(0,0)
  }
  return function draw(route,now=performance.now()){
    if(!route||route.paused||route.state&&route.state!=='moving'&&route.state!=='pointing')return hide()
    const points=route.waypoints
    const count=points?.length||(route.waypoint?1:0)
    const p=camera.position
    if(!count||!Number.isFinite(p.x)||!Number.isFinite(p.z))return hide()
    let dirty=x[0]!==p.x||z[0]!==p.z,n=0
    x[0]=p.x;z[0]=p.z
    for(let i=0;i<count&&n<capacity;i++){
      const q=points?.length?points[i]:route.waypoint
      if(!Number.isFinite(q?.[0])||!Number.isFinite(q[1]))return hide()
      const dx=q[0]-x[n],dz=q[1]-z[n],d=Math.hypot(dx,dz)
      if(d<.001)continue
      const span=Math.min(d,run-s[n])
      const u=x[n]+dx*(span/d),v=z[n]+dz*(span/d)
      n++
      if(x[n]!==u||z[n]!==v)dirty=true
      x[n]=u;z[n]=v;s[n]=s[n-1]+span
      if(s[n]>=run)break
    }
    if(s[n]<=.15)return hide()
    if(dirty||geometry.drawRange.count!==6*n)rebuild(n)
    phase.value=reduced()?-1:(now/2400)%1
    mesh.visible=true
  }
}
