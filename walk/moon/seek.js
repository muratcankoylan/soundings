// One word, typed outside. All 1,361 photographs of the archive weigh it, the way
// they do in their own room. The ones that were taken out here answer from where
// their camera stood: a small print comes up over the pin, and the answers spread
// over the plain. A sure one stands still. A doubtful one trembles, or leans to one side
// where nothing may move.
import {clamp,smooth,ours} from './frame.js'

export const MOST=8,MAYBE=.25,FEELS=5,SURE=.9
// The answers that will be shown, surest first. A feeling is only ever a matter of
// more or less, so its best few come. Anything else has to be likely.
export function answers(places,{chance,feeling=false}){
  return places.map(place=>({place,chance:clamp(+chance(place.pose.id)||0,0,1)})).filter(a=>feeling?a.chance>0:a.chance>=MAYBE)
    .sort((a,b)=>b.chance-a.chance).slice(0,feeling?FEELS:MOST)
}
// Which way to turn, in the words of somebody who stands beside you.
export const side=turn=>Math.abs(turn)<.4?'ahead of you':Math.abs(turn)>2.5?'behind you':turn>0?'to your right':'to your left'

const CELL=256,TALL=.46,STAY=120
export function createSeek({T,parent,film,reduced=()=>false}){
  const canvas=document.createElement('canvas');canvas.width=CELL*4;canvas.height=CELL*2
  const pen=canvas.getContext('2d'),map=new T.CanvasTexture(canvas);map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;map.anisotropy=4
  const shape=new T.BufferGeometry(),position=new T.BufferAttribute(new Float32Array(MOST*24),3),uv=new T.BufferAttribute(new Float32Array(MOST*16),2),order=[]
  for(let i=0;i<MOST*2;i++)order.push(i*4,i*4+1,i*4+2,i*4,i*4+2,i*4+3)
  position.setUsage(T.DynamicDrawUsage)
  for(let i=0;i<MOST;i++){
    const u=i%4/4,v=1-(i>>2)/2,e=.5/CELL/4
    uv.array.set([u+e,v-.5+e, u+.25-e,v-.5+e, u+.25-e,v-e, u+e,v-e],i*16)
    uv.array.fill(-1,i*16+8,i*16+16) // the rod is bronze and needs no picture
  }
  shape.setAttribute('position',position);shape.setAttribute('uv',uv);shape.setIndex(order);shape.setDrawRange(0,0)
  const {meter,key,exposure}=film.uniforms
  const material=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{map:{value:map},meter,key,exposure},
    vertexShader:'varying vec2 at;void main(){at=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    // The scans lose their teal cast as in views.js. Then the film's own curve is
    // taken back, so that a print looks the same in the Sun and in the shade.
    fragmentShader:`uniform sampler2D map,meter;uniform float key,exposure;varying vec2 at;
    void main(){
      vec3 v=vec3(.40,.27,.15);
      if(at.x>=0.)v=pow(clamp((texture2D(map,at).rgb*255.-vec3(38.2,66.,65.1))/vec3(175.7,172.,178.4),0.,1.),vec3(1.045,.72,.772));
      vec3 q=(172.*pow(v*.86,vec3(1.3889))+2.5)/175.5,x=pow(q/(1.-q),vec3(.8333));
      float seen=texelFetch(meter,ivec2(0),0).r;
      // An alpha below a half keeps it out of the light meter.
      gl_FragColor=vec4(x/(exposure*key*exp2(-.5*(clamp(seen,-5.4,-3.2)+seen))),.4);
    }`})
  const mesh=new T.Mesh(shape,material);mesh.name='Prints that answer';mesh.frustumCulled=false;mesh.visible=false
  parent.add(ours(mesh))
  let shown=[],time=0,gone=0
  const V=(o,x,y,z)=>{position.array[o]=x;position.array[o+1]=y;position.array[o+2]=z}
  return {
    mesh,get shown(){return shown.map(a=>a.place.pose.id)},
    // draw(pen,id,x,y,size) paints one photograph round a middle.
    show(list,draw){
      shown=list.map(a=>({...a}));time=gone=0
      pen.fillStyle='#d9d2c2';pen.fillRect(0,0,canvas.width,canvas.height)
      shown.forEach((a,i)=>{
        const x=i%4*CELL,y=(i>>2)*CELL
        draw(pen,a.place.pose.id,x+CELL/2,y+CELL*.46,CELL*.86)
        pen.fillStyle='#38332b';pen.font='600 17px Menlo,Consolas,monospace';pen.textAlign='center';pen.textBaseline='middle'
        pen.fillText(a.place.pose.id.toUpperCase(),x+CELL/2,y+CELL*.945)
      })
      map.needsUpdate=true
      // Cameras that stood in one place answer side by side.
      const heaps=[]
      for(const a of shown){
        const [x,,z]=a.place.pin;let heap=heaps.find(h=>Math.hypot(h[0].place.pin[0]-x,h[0].place.pin[2]-z)<1.2)
        if(!heap)heaps.push(heap=[]);a.heap=heap;a.n=heap.push(a)-1
      }
      shape.setDrawRange(0,shown.length*12);mesh.visible=!!shown.length
    },
    // They fade, or go at once with whoever goes home: nothing moves them there.
    clear(now=false){if(now){shown=[];mesh.visible=false;shape.setDrawRange(0,0)}else if(shown.length&&!gone)gone=time||1e-3},
    // Moves the prints for an eye at x, y, z.
    update(dt,{x,y=1.64,z}){
      if(!shown.length)return
      time+=dt
      if(time>STAY)this.clear()
      const still=reduced()
      shown.forEach((a,i)=>{
        const [px,py,pz]=a.place.pin,dx=x-px,dz=z-pz,d=Math.hypot(dx,dz)||1e-3,rx=dz/d,rz=-dx/d
        // They come up like a wave that runs away from the visitor, and make room
        // for the large photograph when somebody comes close.
        let k=still?1:smooth(0,.9,time-.25-d*.022)
        if(gone)k*=1-smooth(0,.7,time-gone)
        k*=smooth(2.9,4.6,d)
        // Far ones are larger, or nobody could tell what they show.
        const high=clamp(d*.058,TALL,3.4)*k,doubt=still?0:(1-a.chance)
        const t=time*13+i*2.4,roll=still?a.chance<SURE?-.1-.16*(1-a.chance):0:doubt*.034*Math.sin(t)*Math.sin(t*.37+i),wide=(a.n-(a.heap.length-1)/2)*high*1.06
        const c=Math.cos(roll),s=Math.sin(roll),h=high/2,cx=px+rx*wide,cz=pz+rz*wide,cy=py+.34+(1.0+clamp(d*.058-TALL,0,3)*.3)*k+h+doubt*.006*Math.sin(t*1.31)*k
        const o=i*24
        ;[[-h,-h],[h,-h],[h,h],[-h,h]].forEach(([u,v],n)=>{const p=u*c-v*s,q=u*s+v*c;V(o+n*3,cx+rx*p,cy+q,cz+rz*p)})
        // The rod is never thinner than about a pixel.
        const r=Math.max(.003,d*.0007)*Math.min(1,k*9),foot=py+.3,top=cy-h
        V(o+12,px-rx*r,foot,pz-rz*r);V(o+15,px+rx*r,foot,pz+rz*r);V(o+18,cx+rx*r,top,cz+rz*r);V(o+21,cx-rx*r,top,cz-rz*r)
      })
      position.needsUpdate=true
      if(gone&&time-gone>.8){shown=[];mesh.visible=false;shape.setDrawRange(0,0)}
    },
    dispose(){mesh.removeFromParent();shape.dispose();material.dispose();map.dispose()}
  }
}
