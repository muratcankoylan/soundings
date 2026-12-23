// The next place of a walk that came as a link: its number on a disc, a rod, and a ring on
// the ground with a point that says which way to look from there. Close by it is as high as
// a raised hand. Farther off it grows, so that it is found from the other end of the site.
// Whoever comes up to it has only the ring before them, and steps into it.
// The museum has put it there, so it throws no shadow, and it looks the same in the Sun, in
// the shade and at night.
import {clamp,smooth,ours} from './frame.js'

const RING=48,DISC=36 // corners
const WIDE=.62,LINE=.03,POINT=[.74,.98,.13] // metres: the ring, half its line, and the point from where to where and half as wide
const AMBER='#edc487',INK='#17130d'
export function createSign({T,parent,film,ground,reduced=()=>false}){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=128
  const pen=canvas.getContext('2d'),map=new T.CanvasTexture(canvas);map.anisotropy=4
  const FLAT=(RING+1)*2+3,ROD=FLAT,FACE=ROD+4,ALL=FACE+DISC+1,order=[]
  for(let i=0;i<RING;i++)order.push(i*2,i*2+1,i*2+2,i*2+1,i*2+3,i*2+2)
  order.push(FLAT-3,FLAT-2,FLAT-1,ROD,ROD+1,ROD+2,ROD,ROD+2,ROD+3)
  for(let i=0;i<DISC;i++)order.push(FACE,FACE+1+i,FACE+1+(i+1)%DISC)
  const shape=new T.BufferGeometry(),position=new T.BufferAttribute(new Float32Array(ALL*3),3),uv=new T.BufferAttribute(new Float32Array(ALL*2).fill(-1),2)
  position.setUsage(T.DynamicDrawUsage)
  uv.setXY(FACE,.5,.5);for(let i=0;i<DISC;i++){const a=i/DISC*2*Math.PI;uv.setXY(FACE+1+i,.5+.5*Math.cos(a),.5+.5*Math.sin(a))}
  shape.setAttribute('position',position);shape.setAttribute('uv',uv);shape.setIndex(order)
  const {meter,key,exposure}=film.uniforms
  const material=new T.ShaderMaterial({side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4,uniforms:{map:{value:map},meter,key,exposure},
    vertexShader:'varying vec2 at;void main(){at=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    // The film's own curve is taken back, as in seek.js.
    fragmentShader:`uniform sampler2D map,meter;uniform float key,exposure;varying vec2 at;
    void main(){
      vec3 v=at.x<0.?vec3(.93,.77,.53):texture2D(map,at).rgb;
      vec3 q=(172.*pow(v*.9,vec3(1.3889))+2.5)/175.5,x=pow(q/(1.-q),vec3(.8333));
      float seen=texelFetch(meter,ivec2(0),0).r;
      gl_FragColor=vec4(x/(exposure*key*exp2(-.5*(clamp(seen,-5.4,-3.2)+seen))),.4);
    }`})
  const mesh=new T.Mesh(shape,material);mesh.name='The next place';mesh.frustumCulled=false;mesh.visible=false
  parent.add(ours(mesh))
  let at=null,time=0,said=0
  const V=(i,x,y,z)=>position.setXYZ(i,x,y,z),soil=(i,x,z)=>V(i,x,ground.height(x,z)+.022,z)
  return {
    mesh,get at(){return at},
    // Stands at (x,z). 'yaw' is the way to look from there.
    stand(n,x,z,yaw){
      if(!at||at.n!==n)time=0
      at={n,x,z,y:ground.height(x,z)};mesh.visible=true
      if(n!==said){
        said=n
        pen.fillStyle=AMBER;pen.fillRect(0,0,128,128);pen.strokeStyle=INK;pen.lineWidth=4;pen.beginPath();pen.arc(64,64,55,0,2*Math.PI);pen.stroke()
        pen.fillStyle=INK;pen.font='600 78px Georgia,serif';pen.textAlign='center';pen.textBaseline='middle';pen.fillText(String(n),64,68);map.needsUpdate=true
      }
      for(let i=0;i<=RING;i++){const a=i/RING*2*Math.PI;for(const k of [0,1]){const r=WIDE+(k?LINE:-LINE);soil(i*2+k,x+Math.cos(a)*r,z+Math.sin(a)*r)}}
      const [fx,fz]=[-Math.sin(yaw),-Math.cos(yaw)],[near,far,half]=POINT
      soil(FLAT-3,x+fx*far,z+fz*far);soil(FLAT-2,x+fx*near-fz*half,z+fz*near+fx*half);soil(FLAT-1,x+fx*near+fz*half,z+fz*near-fx*half)
    },
    hide(){at=null;mesh.visible=false},
    // Turns it to an eye at (x,z).
    update(dt,{x,z}){
      if(!at)return
      time+=dt
      const dx=x-at.x,dz=z-at.z,d=Math.hypot(dx,dz)||1e-3,rx=dz/d,rz=-dx/d
      const up=(reduced()?1:smooth(0,.8,time))*smooth(1.3,2.8,d),big=clamp(d*.026,.2,4.2)*up,high=at.y+(1.72+clamp(d-6,0,200)*.016)*up+big
      // The rod is never thinner than two pixels.
      const r=Math.max(.008,d*.0014)*Math.min(1,up*6)
      V(ROD,at.x-rx*r,at.y-.05,at.z-rz*r);V(ROD+1,at.x+rx*r,at.y-.05,at.z+rz*r);V(ROD+2,at.x+rx*r,high-big*.9,at.z+rz*r);V(ROD+3,at.x-rx*r,high-big*.9,at.z-rz*r)
      V(FACE,at.x,high,at.z)
      for(let i=0;i<DISC;i++){const a=i/DISC*2*Math.PI,u=big*Math.cos(a);V(FACE+1+i,at.x+rx*u,high+big*Math.sin(a),at.z+rz*u)}
      position.needsUpdate=true
    },
    dispose(){mesh.removeFromParent();shape.dispose();material.dispose();map.dispose()}
  }
}
