// Footprints. There is no wind here, so nothing is ever swept away: a print
// stays until something else lands on it.
import {GONE} from './frame.js'

// How far out prints are kept, and how far out a trail in a link may lie, in metres.
// Centimetres in two bytes end at 327.
const BYTES=8,reach=300,linked=126
// Two bytes each for the place in centimetres, then the heading, how deep it is
// and what made it.
export const kinds={pace:0,leap:1,crew:2,scuff:3,pit:4}

// Ten thousand prints fit in the room a browser gives one page.
export function packPrints(list,most=9000){
  const kept=list.slice(-most),view=new DataView(new ArrayBuffer(kept.length*BYTES))
  kept.forEach((p,i)=>{
    const o=i*BYTES
    view.setInt16(o,Math.round(p.x*100));view.setInt16(o+2,Math.round(p.z*100))
    view.setUint8(o+4,Math.round(((p.yaw/(Math.PI*2))%1+1)%1*255));view.setUint8(o+5,Math.round(Math.min(1,p.deep??.5)*255))
    view.setUint8(o+6,(p.side>0?1:0)|(p.kind??0)<<1)
    view.setUint8(o+7,Math.round(Math.min(.25,p.wide??0)*1000)) // radius of a pit
  })
  let text='';const bytes=new Uint8Array(view.buffer)
  for(let i=0;i<bytes.length;i+=4096)text+=String.fromCharCode(...bytes.subarray(i,i+4096))
  return btoa(text)
}
export function unpackPrints(text){
  let bytes
  try{bytes=Uint8Array.from(atob(text||''),c=>c.charCodeAt(0))}catch{return []}
  const view=new DataView(bytes.buffer),out=[]
  for(let o=0;o+BYTES<=bytes.length;o+=BYTES){
    const p={x:view.getInt16(o)/100,z:view.getInt16(o+2)/100,yaw:view.getUint8(o+4)/255*Math.PI*2,deep:view.getUint8(o+5)/255,side:view.getUint8(o+6)&1?1:-1,kind:view.getUint8(o+6)>>1&7}
    if(p.kind===kinds.pit)p.wide=view.getUint8(o+7)/1000
    if(Math.abs(p.x)<reach&&Math.abs(p.z)<reach)out.push(p)
  }
  return out
}

// A trail that fits into a link: the first place in centimetres, then two bytes
// for each step after it, in units of four centimetres. A step too long for a
// byte lifts the pen. Which boot it was and where it pointed follow from the walk.
const UNIT=.04,LIFT=-128,ROOM=6750 // bytes, or nine thousand letters: outside.js reads no more
export const LONGEST=3000
export function packTrail(list,most=LONGEST){
  const bytes=[],kept=list.filter(p=>p.kind!==kinds.pit&&Math.abs(p.x)<linked&&Math.abs(p.z)<linked).slice(-most),whole=v=>Math.round(v/UNIT)
  const word=v=>{const n=Math.round(v*100)&0xffff;bytes.push(n>>8,n&255)}
  let x=0,z=0,begun=false
  for(const p of kept){
    const a=whole(p.x)-x,b=whole(p.z)-z
    if(!begun||Math.abs(a)>126||Math.abs(b)>126){
      if(begun)bytes.push(LIFT&255)
      word(p.x);word(p.z);x=whole(p.x);z=whole(p.z);begun=true
    }else if(a||b){bytes.push(a&255,b&255);x+=a;z+=b}
  }
  // Leaps take more room than paces do. Then the oldest steps stay behind.
  if(bytes.length>ROOM)return packTrail(kept,Math.floor(kept.length*ROOM/bytes.length))
  let text='';for(const b of bytes)text+=String.fromCharCode(b)
  return btoa(text).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')
}
export function unpackTrail(text){
  let raw
  try{raw=atob(String(text??'').replace(/-/g,'+').replace(/_/g,'/'))}catch{return []}
  const out=[],byte=i=>raw.charCodeAt(i),small=i=>byte(i)<<24>>24,word=i=>(byte(i)<<8|byte(i+1))<<16>>16
  let i=0,x=0,z=0,side=1,lifted=true
  const put=yaw=>{side=-side;if(Math.abs(x*UNIT)<linked&&Math.abs(z*UNIT)<linked)out.push({x:x*UNIT,z:z*UNIT,yaw,side,deep:.5,kind:0})}
  while(i<raw.length&&out.length<LONGEST){
    if(lifted){
      if(i+4>raw.length)break
      x=Math.round(word(i)/100/UNIT);z=Math.round(word(i+2)/100/UNIT);i+=4;lifted=false
      const next=i+1<raw.length&&small(i)!==LIFT?Math.atan2(-small(i),-small(i+1)):0
      put(next)
    }else if(small(i)===LIFT){lifted=true;i++}
    else{
      if(i+2>raw.length)break
      const a=small(i),b=small(i+1);x+=a;z+=b;i+=2;put(Math.atan2(-a,-b))
    }
  }
  return out
}

// The bars under a boot are three centimetres apart, too fine for the windows round the visitor (field.js).
// These only keep how far along the sole a point lies, and regolith.js draws the bars from that, as sharply
// as the picture can show them. Nought means that there is no print.
export const treadCode=`
float treadKept(float y){return .12+.88*(y+.21)/.43;}
// The same as a number of bars, counted from the heel.
float treadBars(float kept){return ((kept-.12)/.88*.43-.04)/.0315;}
// How much of a point that is 'wide' covers a strip that begins at every whole number.
float strip(float x,float across,float wide){float a=x-.5*wide,b=x+.5*wide;return ((floor(b)-floor(a))*across+min(fract(b),across)-min(fract(a),across))/wide;}
`
// The shape a sole leaves: height in metres, how stirred the soil is, and how
// far the print reaches. x runs across the sole, y from the heel to the toe.
// 'torn' moves its edge and the soil round it, and leaves the sole alone.
const code=`
float crumb(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float crumbs(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(crumb(i),crumb(i+vec2(1.,0.)),f.x),mix(crumb(i+vec2(0.,1.)),crumb(i+1.),f.x),f.y);}
float outline(vec2 p){
  const float r1=.061,r2=.0755,h=.185;
  p.y+=.094;p.x=abs(p.x);
  float b=(r1-r2)/h,a=sqrt(1.-b*b),k=dot(p,vec2(-b,a));
  if(k<0.)return length(p)-r1;
  if(k>a*h)return length(p-vec2(0.,h))-r2;
  return dot(p,vec2(a,b))-r1;
}
vec2 bent(vec2 at,float side){at.x-=side*.010*smoothstep(-.05,.12,at.y);return at;}
vec3 sole(vec2 at,vec2 torn,float deep,float side,float seed,float texel){
  vec2 p=bent(at,side)+torn;at+=torn;
  float fine=crumbs(at*210.+seed*31.)-.5,lump=crumbs(at*62.+seed*17.)-.5;
  float d=outline(p)+fine*.0024,soft=max(.0012,texel*.6);
  // In 5877 the ball of the foot stands less than a centimetre deep, and the heel twice that.
  float depth=(.004+.012*deep)*(1.+(.4+1.1*fract(seed*5.1))*smoothstep(.04,-.12,p.y));
  float floorAt=-depth+fine*.0008;
  float wall=smoothstep(-.0030-soft,.0012+soft*.5,d);
  // Soil pushed aside stands up in places round the edge and breaks into crumbs.
  float rim=exp(-pow(abs(d-.013)/.011,2.))*(.0035+.005*deep)*max(0.,.55+2.4*lump+1.2*(crumbs(at*24.+seed*11.)-.5)+.7*fine);
  float spread=1.-smoothstep(.012,.075+.05*lump,d);
  return vec3(mix(floorAt,rim,wall),mix(.62*spread,1.,1.-wall),max(1.-smoothstep(.026,.050,d),0.));
}
// The bowl that a stone leaves where it strikes, or where it was lifted out.
vec3 pit(vec2 at,float deep,float wide,float seed,float texel){
  float lump=crumbs(at/wide*2.1+seed*19.)-.5,fine=crumbs(at*190.+seed*7.)-.5;
  float r=length(at)/wide*(1.+.42*lump)+fine*.10,soft=max(.10,texel/wide);
  float wall=smoothstep(1.-soft,1.+soft,r);
  float bowl=(min(r*r,1.)-1.)*deep*.5*wide+fine*.0035;
  float rim=exp(-pow(abs(r-1.2)/.30,2.))*deep*wide*.17*(1.+1.3*lump+fine);
  return vec3(mix(bowl,rim,wall),mix(.62*(1.-smoothstep(1.2,2.1+lump,r)),1.,1.-wall),1.-smoothstep(1.4,2.1,r));
}
`

export function createPrints({T,renderer,regolith,quality='high'}){
  // From more than a few metres a trail is only a darker line in the soil.
  const far={span:92.16,size:quality==='low'?512:1024}
  far.target=new T.WebGLRenderTarget(far.size,far.size,{type:T.UnsignedByteType,format:T.RGBAFormat,depthBuffer:false,
    minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter,generateMipmaps:true,anisotropy:quality==='low'?1:8})
  const most=4096,quad=new T.InstancedBufferGeometry()
  quad.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0, 1,-1,0, 1,1,0, -1,1,0],3));quad.setIndex([0,1,2,0,2,3])
  const mark=new T.InstancedBufferAttribute(new Float32Array(most*3),3);mark.setUsage(T.DynamicDrawUsage);quad.setAttribute('mark',mark)
  const uniforms={middle:{value:new T.Vector2()},span:{value:1}}
  const material=new T.ShaderMaterial({
    uniforms,transparent:true,depthTest:false,depthWrite:false,side:T.DoubleSide,
    vertexShader:'attribute vec3 mark;uniform vec2 middle;uniform float span;varying vec2 at;varying float deep;void main(){at=position.xy;deep=mark.z;gl_Position=vec4((mark.xy+at*.42-middle)/span*2.,0.,1.);}',
    fragmentShader:'varying vec2 at;varying float deep;void main(){gl_FragColor=vec4(0.,.55+.45*deep,0.,.42*(1.-smoothstep(.12,1.,length(at))));}'
  })
  const mesh=new T.Mesh(quad,material);mesh.frustumCulled=false
  const stage=new T.Scene(),view=new T.Camera();stage.add(mesh)
  // 'here' is how many of the crew's prints have been made by now.
  let all=[],crew=[],here=0,guests=[],clock=Infinity,alone=false,stale=true,fresh=[],whole=true
  const clear=new T.Color(),nothing=new T.Color(0,0,0)
  function draw(list,clean){
    list=list.filter(p=>p.kind!==kinds.pit)
    const target=renderer.getRenderTarget(),auto=renderer.autoClear
    renderer.getClearColor(clear);const alpha=renderer.getClearAlpha()
    uniforms.middle.value.set(far.x,far.z);uniforms.span.value=far.span
    renderer.autoClear=false;renderer.setRenderTarget(far.target)
    if(clean){renderer.setClearColor(nothing,1);renderer.clear(true,false,false)}
    for(let from=0;from<list.length;from+=most){
      const n=Math.min(most,list.length-from)
      for(let i=0;i<n;i++){const p=list[from+i];mark.array[i*3]=p.x;mark.array[i*3+1]=p.z;mark.array[i*3+2]=p.deep??.5}
      mark.needsUpdate=true;quad.instanceCount=n;renderer.render(stage,view)
    }
    renderer.setRenderTarget(target);renderer.autoClear=auto;renderer.setClearColor(clear,alpha)
  }
  const shown=()=>[...crew.slice(0,here),...alone?[]:[...guests,...all]]
  const upto=t=>{let a=0,b=crew.length;while(a<b){const m=a+b>>1;if(crew[m].time>t)b=m;else a=m+1}return a}
  const within=(x,z,half)=>shown().filter(p=>Math.abs(p.x-x)<half&&Math.abs(p.z-z)<half)
  const u=regolith.uniforms
  u.trails.value=far.target.texture
  return {
    code,within,
    get count(){return all.length},get list(){return all},
    add(p){
      if(alone||Math.abs(p.x)>reach||Math.abs(p.z)>reach)return
      all.push(p);if(all.length>12000){all=all.slice(-9000);stale=whole=true}
      fresh.push(p)
      if(!stale&&far.x!==undefined)draw([p],false)
    },
    // Somebody else's trail, from a link. It is shown and never kept.
    guest(list){guests=list;stale=whole=true},get guests(){return guests.length},
    // The crew's own prints carry the time they were made.
    crew(list){crew=[...list].sort((a,b)=>a.time-b.time);here=upto(clock);stale=whole=true},get crews(){return here},
    // While the clock runs they come one at a time, like the visitor's own.
    time(t){
      const before=here;clock=t;here=upto(t)
      // In our own time the only prints are the crew's.
      if(alone!==t>GONE){alone=!alone;stale=whole=true;return}
      if(here===before)return
      if(here<before||here-before>40){stale=whole=true;return}
      const list=crew.slice(before,here);fresh.push(...list)
      if(!stale&&far.x!==undefined)draw(list,false)
    },
    load(text){all=unpackPrints(text);stale=whole=true},save:()=>packPrints(all),
    // What somebody walked meanwhile in another window of the museum comes first.
    join(text){
      const key=p=>[Math.round(p.x*100),Math.round(p.z*100),p.side>0,p.kind??0].join(),known=new Set(all.map(key)),more=unpackPrints(text).filter(p=>!known.has(key(p)))
      if(more.length){all=[...more,...all];stale=whole=true}
    },
    clear(){all=[];stale=whole=true},
    // New prints since the last call, or null when the ground must be redone.
    take(){const list=whole?null:fresh;fresh=[];whole=false;return list},
    update(x,z){
      if(!stale&&far.x!==undefined&&Math.max(Math.abs(x-far.x),Math.abs(z-far.z))<far.span*.2)return
      const step=far.span/far.size*16
      far.x=Math.round(x/step)*step;far.z=Math.round(z/step)*step
      draw(within(far.x,far.z,far.span/2+.5),true);stale=false
      u.trailsAt.value.set(far.x,far.z,far.span,1)
    },
    dispose(){far.target.dispose();quad.dispose();material.dispose()}
  }
}
