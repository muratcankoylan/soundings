// What else lay or stood about during the moonwalk, and when. Only things that a
// photograph or the radio puts somewhere are here. The scoop, the tongs and the
// hammer were used too, but nothing says where they came to lie, and no source
// was found that the crew set up a gnomon on this flight. So they are missing.
//
// The places were measured for this file on the photographs named below, with
// the lander's known corners as the ruler. Shapes come from the same frames, at
// full size. The walking-stick camera's length is the museum's own:
// https://airandspace.si.edu/collection-objects/camera-stereo-35mm-lunar-surface-apollo/nasm_A19720842000
import {folds} from './shapes.js'
import {parse,dice,toward} from './frame.js'

const JOURNAL='https://www.nasa.gov/wp-content/uploads/static/history/alsj/a11/'
// from, until: when it stood there. x, z: metres east and south of the lander's
// middle. error: metres it may be off. face: where the grip points, in degrees.
export const PLACES={
  camera:[
    {from:parse('110:53:00'),until:parse('110:58:00'),x:11.4,z:5.1,error:.6,face:214,seen:'AS11-40-5931'},
    // Set down on a stone, and taken up again at 111:10:55: a11LM2LWC.html.
    {from:parse('111:02:00'),until:parse('111:10:55'),x:1.03,z:19.65,error:.6,face:300,seen:'AS11-40-5946 to 5952'},
    // The rim is where the site's own crater has it. Seen, but not measured.
    {from:parse('111:11:40'),until:parse('111:13:30'),x:47.3,z:10.9,error:6,face:320,seen:'AS11-40-5954, 5957 and 5959'},
    // "Underneath the MESA", on the radio about 111:20. How it lay is not known.
    {from:parse('111:16:00'),until:Infinity,x:-2.45,z:-1.35,error:.6,face:200,lying:true,seen:'the radio, 111:20'}
  ],
  // Triangulated on 5872, 5915, 5927, 5929 and 5931. Five lines pass within .2 m.
  bag:{from:parse('109:31:00'),x:-1.1,z:2.03,error:.2,seen:'AS11-40-5850, 5865, 5872, 5915, 5927 to 5931'},
  // Beside the reflector, from the plate to the red tip.
  boom:{from:parse('111:04:30'),x:-.86,z:21.2,tip:[-.58,21.75],error:.7,seen:'AS11-40-5952'},
  strip:{from:parse('111:02:00'),x:1.48,z:22.77,tip:[1.88,22.87],error:.6,seen:'AS11-40-5948 to 5953'},
  // Nine tenths of a metre in front of the solar wind sheet, leaning a little.
  core:{from:parse('111:16:30'),until:parse('111:20:30'),x:-3.42,z:-7.05,error:.6,seen:'AS11-40-5963 and 5964'}
}

// --- Things that all three parts of this kind share ---

// Everything goes straight into one long list: boxes, rods, balls, cords and
// finished shapes. An instrument has hundreds of them, and one geometry for each
// would take ten times as long. The colour k comes last. at(matrix) sets the frame
// in which the next ones stand, and take() gives the list as one geometry.
const SIDES=[[1,0,0,0,0,-1,0,1,0],[-1,0,0,0,0,1,0,1,0],[0,1,0,1,0,0,0,0,-1],[0,-1,0,1,0,0,0,0,1],[0,0,1,1,0,0,0,1,0],[0,0,-1,-1,0,0,0,1,0]]
export function heap(T){
  const p=[],q=[],c=[],index=[],skins=[],list=v=>Array.isArray(v)?v:[v.x,v.y,v.z]
  let e=null
  const put=(x,y,z,nx,ny,nz,k)=>{
    if(e){p.push(e[0]*x+e[4]*y+e[8]*z+e[12],e[1]*x+e[5]*y+e[9]*z+e[13],e[2]*x+e[6]*y+e[10]*z+e[14]);q.push(e[0]*nx+e[4]*ny+e[8]*nz,e[1]*nx+e[5]*ny+e[9]*nz,e[2]*nx+e[6]*ny+e[10]*nz)}
    else{p.push(x,y,z);q.push(nx,ny,nz)}
    c.push(k[0],k[1],k[2])
  }
  // Two directions across a third one.
  const across=(dx,dy,dz,steep=Math.abs(dy)>.9)=>{
    let x=steep?0:dz,y=steep?-dz:0,z=steep?dy:-dx;const l=1/Math.hypot(x,y,z);x*=l;y*=l;z*=l
    return [x,y,z,dy*z-dz*y,dz*x-dx*z,dx*y-dy*x]
  }
  // A ring of corners round a. With a face given they all look that way.
  const ring=(a,r,n,k,[ux,uy,uz,vx,vy,vz],face=null)=>{
    const from=p.length/3
    for(let i=0;i<=n;i++){const t=i/n*Math.PI*2,s=Math.sin(t),o=Math.cos(t),x=ux*o+vx*s,y=uy*o+vy*s,z=uz*o+vz*s;put(a[0]+x*r,a[1]+y*r,a[2]+z*r,...(face??[x,y,z]),k)}
    return from
  }
  // Between two rings. At the poles of a ball one of them is a single point.
  const wall=(a,b,n,low=true,high=true)=>{for(let i=0;i<n;i++){if(low)index.push(a+i,a+i+1,b+i+1);if(high)index.push(a+i,b+i+1,b+i)}}
  // A flat round piece that looks along d.
  const disc=(at,d,r,sides,k)=>{
    const a=list(at),n=list(d),o=p.length/3;put(...a,...n,k);ring(a,r,sides,k,across(...n),n)
    for(let i=1;i<=sides;i++)index.push(o,o+i,o+i+1)
  }
  return {
    size:()=>index.length,
    at(matrix=null){e=matrix?.elements??null},
    // A finished shape where it stands, in the colour k or in its own. 'spot' lets
    // all its corners look at the spot of the texture that take() names, 'flip'
    // turns its face over, and 'keep' leaves it for a second time.
    add(shape,k=null,{spot=false,flip=false,keep=false}={}){
      const {position:{array:a,count},normal:{array:b},uv,color}=shape.attributes,o=p.length/3,f=flip?-1:1,own=k?null:color,m=own?.itemSize
      for(let i=0;i<count*3;i++){p.push(a[i]);q.push(f*b[i])}
      if(own)for(let i=0;i<count;i++)c.push(own.array[i*m],own.array[i*m+1],own.array[i*m+2])
      else for(let i=0;i<count;i++)c.push(k[0],k[1],k[2])
      if(!spot)skins.push([o*2,uv.array])
      const d=shape.index?.array,l=d?d.length:count
      for(let i=0;i<l;i+=3)if(d)index.push(o+d[i],o+d[i+(flip?2:1)],o+d[i+(flip?1:2)]);else index.push(o+i,o+i+(flip?2:1),o+i+(flip?1:2))
      if(!keep)shape.dispose()
    },
    box(w,h,d,x,y,z,k){
      w/=2;h/=2;d/=2
      for(const [nx,ny,nz,ux,uy,uz,vx,vy,vz] of SIDES){
        const at=p.length/3
        for(let i=0;i<4;i++){const a=i===1||i===2?1:-1,b=i>1?1:-1;put(x+(nx+ux*a+vx*b)*w,y+(ny+uy*a+vy*b)*h,z+(nz+uz*a+vz*b)*d,nx,ny,nz,k)}
        index.push(at,at+1,at+2,at,at+2,at+3)
      }
    },
    // From one point to another. 'open' leaves the ends away.
    rod(from,to,r,{sides=10,end=r,open=false}={},k){
      const a=list(from),b=list(to),l=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]),d=[(b[0]-a[0])/l,(b[1]-a[1])/l,(b[2]-a[2])/l],f=across(...d)
      wall(ring(a,r,sides,k,f),ring(b,end,sides,k,f),sides)
      if(!open){disc(a,d.map(v=>-v),r,sides,k);disc(b,d,end,sides,k)}
    },
    // The inside of a pipe.
    pipe(from,to,r,{sides=10,end=r}={},k){
      const a=list(from),b=list(to),l=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2]),f=across((b[0]-a[0])/l,(b[1]-a[1])/l,(b[2]-a[2])/l),o=p.length/3
      wall(ring(b,end,sides,k,f),ring(a,r,sides,k,f),sides)
      for(let i=o*3;i<q.length;i++)q[i]*=-1
    },
    disc,
    ball(x,y,z,r,k,n=8,tall=1){
      const m=Math.max(3,n*.6|0);let last=null
      for(let j=0;j<=m;j++){
        const t=j/m*Math.PI,h=-Math.cos(t),w=Math.sin(t),at=p.length/3
        for(let i=0;i<=n;i++){const a=i/n*Math.PI*2,o=Math.cos(a)*w,g=-Math.sin(a)*w;put(x+o*r,y+h*r*tall,z+g*r,o,h,g,k)}
        if(last!==null)wall(last,at,n,j>1,j<m)
        last=at
      }
    },
    // An upright box with round corners, its foot at y.
    slab(w,h,d,x,y,z,r,n,k){
      const line=[]
      for(let i=0;i<4;i++)for(let j=0;j<=n;j++){const t=(i+j/n)*Math.PI/2,o=Math.cos(t),g=Math.sin(t);line.push([x+(i%3?-1:1)*(w/2-r)+o*r,z+(i<2?1:-1)*(d/2-r)+g*r,o,g])}
      line.push(line[0])
      const m=line.length-1,low=p.length/3
      for(const up of [0,h])for(const [a,b,o,g] of line)put(a,y+up,b,o,0,g,k)
      wall(low+m+1,low,m)
      for(const up of [0,h]){
        const o=p.length/3,f=up?1:-1;put(x,y+up,z,0,f,0,k)
        for(const [a,b] of line)put(a,y+up,b,0,f,0,k)
        for(let i=1;i<=m;i++)if(up)index.push(o,o+i+1,o+i);else index.push(o,o+i,o+i+1)
      }
    },
    // A cord through the given points.
    cord(points,r,steps,sides,k){
      const v=points.map(list),m=v.length-1,at=(t,o)=>{
        const i=Math.min(m-1,t*m|0),f=t*m-i,[a,b,c_,d]=[v[Math.max(0,i-1)],v[i],v[i+1],v[Math.min(m,i+2)]]
        return .5*(2*b[o]+(c_[o]-a[o])*f+(2*a[o]-5*b[o]+4*c_[o]-d[o])*f*f+(3*b[o]-a[o]-3*c_[o]+d[o])*f*f*f)
      }
      const s=v[0],z=v[m],steep=Math.abs(z[1]-s[1])>Math.hypot(z[0]-s[0],z[2]-s[2]);let last=null
      for(let j=0;j<=steps;j++){
        const t=j/steps,a=Math.max(0,t-.01),b=Math.min(1,t+.01),d=[at(b,0)-at(a,0),at(b,1)-at(a,1),at(b,2)-at(a,2)],l=1/Math.hypot(...d)
        const o=ring([at(t,0),at(t,1),at(t,2)],r,sides,k,across(d[0]*l,d[1]*l,d[2]*l,steep))
        if(last!==null)wall(last,o,sides)
        last=o
      }
    },
    // With a direction toward the light the shading is painted on.
    take(u=0,v=0,light=null){
      const g=new T.BufferGeometry(),n=p.length/3,uv=new Float32Array(n*2)
      if(light)for(let i=0;i<n*3;i+=3){const k=.05+.95*Math.max(0,q[i]*light[0]+q[i+1]*light[1]+q[i+2]*light[2]);c[i]*=k;c[i+1]*=k;c[i+2]*=k}
      for(let i=0;i<n;i++){uv[i*2]=u;uv[i*2+1]=v}
      for(const [at,own] of skins)uv.set(own,at)
      for(const [name,a,size] of [['position',p,3],['normal',q,3],['color',c,3]])g.setAttribute(name,new T.BufferAttribute(new Float32Array(a),size))
      g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setIndex(index);p.length=q.length=c.length=index.length=skins.length=0
      return g
    }
  }
}
// One mesh from a list. What is too thin for the shadow map lets the Sun through.
export function lay(T,to,list,material,{clear=false}={}){
  if(!list.size())return null
  const m=new T.Mesh(list.take(...SOLID),material);m.userData.clear=clear;to.add(m)
  return m
}
// A small texture from a function of its two sides. Values are reflectance.
export function paint(T,w,h,dot,{colour=true,clamp=false}={}){
  const data=new Uint8Array(w*h*4),code=v=>255*(colour?v<=.0031308?v*12.92:1.055*v**(1/2.4)-.055:v)
  for(let j=0,k=0;j<h;j++)for(let i=0;i<w;i++){
    const [r,g,b,a=1]=dot((i+.5)/w,(j+.5)/h)
    data[k++]=code(r);data[k++]=code(g);data[k++]=code(b);data[k++]=a*255
  }
  const t=new T.DataTexture(data,w,h)
  t.wrapS=T.RepeatWrapping;t.wrapT=clamp?T.ClampToEdgeWrapping:T.RepeatWrapping
  t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4
  if(colour)t.colorSpace=T.SRGBColorSpace
  t.needsUpdate=true
  return t
}
// Stiff film that was folded once: flat faces that meet in straight creases, five
// centimetres and two centimetres wide. A shape whose corners were all pinned to
// one spot of the texture stays smooth.
export function crinkle(T,size=48){
  const roll=dice(11),layers=[[5,1],[12,.55]].map(([n,much])=>({n,much,cells:Array.from({length:n*n},()=>[roll(),roll(),roll()*2-1,roll()*2-1,roll()])}))
  const film=paint(T,size,size,(u,v)=>{
    let x=0,y=0
    for(const {n,much,cells} of layers){
      const a=u*n,b=v*n,i=Math.floor(a),j=Math.floor(b)
      let high=-9,sx=0,sy=0
      for(let q=-1;q<2;q++)for(let p=-1;p<2;p++){
        const c=cells[(j+q+n)%n*n+(i+p+n)%n],dx=a-i-p-c[0],dy=b-j-q-c[1],h=c[4]*.4+(c[2]*dx+c[3]*dy)*.8-(dx*dx+dy*dy)*.9
        if(h>high){high=h;sx=c[2]*.8-1.8*dx;sy=c[3]*.8-1.8*dy}
      }
      x+=sx*much;y+=sy*much
    }
    const l=1/Math.hypot(x*.34,y*.34,1)
    return [.5-x*.17*l,.5-y*.17*l,.5+.5*l]
  },{colour:false})
  film.repeat.set(4,4)
  return film
}
// White sheet metal with a row of slots on one half of the texture and none on
// the other. The slots are real holes: what is behind them shows.
export const SOLID=[.5,.75]
export const slots=T=>paint(T,32,64,(u,v)=>{
  const x=Math.max(0,Math.abs(u-.5)-.10)/.24,y=(v-.25)/.13,k=v<.5&&Math.abs(u-.5)>.465?.72:1
  return [k,k,k,v<.5&&x*x+y*y<1?0:1]
},{clamp:true})
// Does the lander keep the Sun from this point? Its cabin as a plain block.
const shaded=(x,y,z,d)=>{
  let a=0,b=99
  for(const [p,v,low,high] of [[x,d.x,-2.1,2.1],[y,d.y,1.2,6.6],[z,d.z,-2.1,2.1]]){
    if(Math.abs(v)<1e-6){if(p<low||p>high)return false;continue}
    const s=(low-p)/v,t=(high-p)/v;a=Math.max(a,Math.min(s,t));b=Math.min(b,Math.max(s,t))
  }
  return b>a
}
// The three parts lend each other two textures and one number: where the visitor
// stands. Their suit is white, so it lights what is in the shade near them and
// shows in everything bright. The last part to leave throws all of it away.
let lent=null
export function borrow(T){
  lent??={film:crinkle(T),holes:slots(T),self:{value:new T.Vector4()},users:0}
  const mine=lent;mine.users++
  return {
    film:mine.film,holes:mine.holes,self:mine.self,
    meet(view,{direction}){
      const e=view?.camera?.matrixWorld.elements
      if(!e)return
      const x=e[12],y=e[13]-.4,z=e[14]
      mine.self.value.set(x,y,z,view.here&&!shaded(x,y,z,direction)?1:0)
    },
    back(){if(--mine.users)return;mine.film.dispose();mine.holes.dispose();if(lent===mine)lent=null}
  }
}
// A strip from a to b, 'wide' across the direction 'side', with a slot in every
// 'step' metres. Seen from both sides.
export function strip(T,a,b,side,wide,{step=.04,plain=false}={}){
  const A=new T.Vector3(...a),B=new T.Vector3(...b),s=new T.Vector3(...side).normalize().multiplyScalar(wide/2),n=new T.Vector3().subVectors(B,A)
  const long=Math.max(1,Math.round(n.length()/step)),p=[],q=[],uv=[]
  n.cross(s).normalize()
  for(const f of [1,-1])for(const [end,k] of [[A,-1],[B,-1],[B,1],[A,1]]){
    p.push(end.x+s.x*k,end.y+s.y*k,end.z+s.z*k);q.push(n.x*f,n.y*f,n.z*f)
    uv.push(plain?SOLID[0]:end===A?0:long,plain?SOLID[1]:.25+.24*k)
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(q,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  g.setIndex([0,1,2,0,2,3,4,6,5,4,7,6])
  return g
}
// A standard material of the site that also knows what lies round it. All shares
// are of a white sheet that faces the Sun. On AS11-40-5953 the shaded side of
// white parts is one and a half to four times as bright as the lit ground, and
// that light is not in the site's own material, because it comes from close by:
// - deck is the middle of the plate that a thing stands on, half its size, and
//   shine how bright it is in the Sun: 1 is dark tiles, 7.5 is white paint;
// - drum is a mirror that stands upright in the Sun: x, z, radius, from, to. It
//   throws a fan of warm light round it;
// - the suit of whoever stands there. At a metre and a half, with the Sun on
//   their front, it gives a shaded side a thirteenth of the sunlight.
// Mirrors show all of these, and their own shadow on the ground.
// Vertex colours above 1 or below 0 mark light that comes through small holes,
// too small for the shadow map: 1.2 is white that glows with .2, -.2 only glows.
export const SUIT=`
uniform vec4 coatSelf; // the visitor's chest, and 1 while the Sun reaches it
vec3 coatSuit(vec3 p,vec3 n){
  if(coatSelf.w<=0.)return vec3(0.);
  vec3 d=coatSelf.xyz-p;float f=max(dot(d,d),.35);d=normalize(d);
  float k=max(.5-.5*dot(d,moonSun),0.);
  return vec3(.170,.167,.161)*k*sqrt(k)/f*max(dot(n,d)*.8+.2,0.);
}`
const NEAR=SUIT+`
uniform float coatFloor,coatShine;uniform vec2 coatDust,coatHalf,coatTall;uniform vec3 coatDeck,coatDrum;
uniform vec4 coatFrom[4];uniform vec3 coatTo[4]; // bars before a mirror, w is half their width
float coatGrain(vec3 p){vec3 q=fract(floor(p)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float coatStain(vec3 p){
  vec3 f=fract(p);f=f*f*(3.-2.*f);
  vec4 a=vec4(coatGrain(p),coatGrain(p+vec3(1.,0.,0.)),coatGrain(p+vec3(0.,1.,0.)),coatGrain(p+vec3(1.,1.,0.)));
  vec4 b=vec4(coatGrain(p+vec3(0.,0.,1.)),coatGrain(p+vec3(1.,0.,1.)),coatGrain(p+vec3(0.,1.,1.)),coatGrain(p+vec3(1.)));
  a=mix(a,b,f.z);a.xy=mix(a.xz,a.yw,f.x);return mix(a.x,a.y,f.y);
}
// Is the ground lit there? Four dots of the shadow map, blended, so that a mirror
// shows an even edge and no grain.
float coatSun(vec3 g){
  vec3 a=(moonStillFrom*vec4(g,1.)).xyz;
  if(any(lessThan(a,vec3(.002)))||any(greaterThan(a,vec3(.998))))return 1.;
  vec2 p=a.xy*vec2(textureSize(moonStill,0))-.5,f=fract(p);ivec2 i=ivec2(floor(p));float z=a.z-.02/moonStillSize.z;
  vec4 d=vec4(texelFetch(moonStill,i,0).r,texelFetch(moonStill,i+ivec2(1,0),0).r,texelFetch(moonStill,i+ivec2(0,1),0).r,texelFetch(moonStill,i+ivec2(1,1),0).r);
  d=step(vec4(z),d);return mix(mix(d.x,d.y,f.x),mix(d.z,d.w,f.x),f.y);
}
// Lumps and the shadows behind them, for the ground in a flat mirror. On 5953 the
// back of the eastern wing shows it so clearly that the wing is hard to find.
float coatLumps(vec2 g){
  vec3 p=vec3(g.x*5.5,1.7,g.y*10.);float v=coatStain(p)*.62+coatStain(p*2.7)*.38;
  return mix(.22,1.1,smoothstep(.34,.44,v))*(.7+.6*v);
}
// How much a bar from a to b, half as wide as w, covers of a ray.
float coatBar(vec3 p,vec3 r,vec3 a,vec3 b,float w,float turn){
  vec3 u=b-a,o=p-a;float ur=dot(u,r),ro=dot(r,o),s=clamp((dot(u,o)-ur*ro)/max(dot(u,u)-ur*ur,1e-5),0.,1.),t=max(ur*s-ro,0.),e=t*turn*.6+.0004;
  return 1.-smoothstep(w-e,w+e,length(o+r*t-u*s));
}
// How far beside the middle of something round and upright a ray passes, in
// half widths, and after how many metres.
vec3 coatPass(vec3 p,vec3 r,vec2 at,float wide){
  vec2 e=at-p.xz;float t=dot(e,r.xz)/max(dot(r.xz,r.xz),1e-4);
  return vec3((r.xz*t-e)/wide,t);
}
// What a mirror at p shows in the direction r. 'seen' is open ground and sky.
vec3 coatMirror(vec3 p,vec3 r,vec3 seen){
  float turn=length(fwidth(r)); // how far the view swings from one pixel to the next
  if(r.y<-.03){
    float far=max(p.y-coatFloor,.01)/-r.y;
    vec2 d=p.xz+r.xz*((p.y-coatDeck.y)/-r.y),q=abs(d-coatDeck.xz),g=p.xz+r.xz*far;
    if(p.y>coatDeck.y+.002&&q.x<coatHalf.x&&q.y<coatHalf.y)seen*=coatShine*mix(.04,1.,coatSun(vec3(d.x,coatDeck.y+.01,d.y)));
    else seen*=mix(.04,1.,coatSun(vec3(g.x,coatFloor+.02,g.y)));
    if(coatFrom[0].w>0.)seen*=mix(coatLumps(g),1.,smoothstep(.02,.08,far*turn/-r.y));
  }
  vec2 way=r.xz/max(length(r.xz),1e-3);
  if(coatDrum.z>0.){
    vec3 m=coatPass(p,r,coatDrum.xy,coatDrum.z);float y=p.y+r.y*m.z,k=dot(m.xy,m.xy);
    if(m.z>coatDrum.z*1.1&&k<1.&&y>coatTall.x&&y<coatTall.y)seen=vec3(.034,.0125,.0075)*(.5+2.*max(dot(m.xy-way*sqrt(1.-k),moonSun.xz),0.));
  }
  if(coatSelf.w>0.){
    vec3 m=coatPass(p,r,coatSelf.xz,.27);float y=p.y+r.y*m.z-coatSelf.y+1.24,k=dot(m.xy,m.xy);
    float body=(1.-smoothstep(.8,1.15,k))*step(.3,m.z)*smoothstep(0.,.06,y)*(1.-smoothstep(1.76,1.86,y));
    seen=mix(seen,vec3(.74,.73,.70)*(.04+max(dot(m.xy-way*sqrt(max(1.-k,0.)),moonSun.xz),0.)),body);
  }
  if(coatFrom[0].w>0.)for(int i=0;i<4;i++)seen=mix(seen,vec3(.038,.023,.018),coatBar(p,r,coatFrom[i].xyz,coatTo[i],coatFrom[i].w,turn));
  return seen;
}`
const SKIN=`
float coatHigh=moonAt.y-coatFloor;
vec3 coatUp=inverseTransformDirection(normal,viewMatrix),coatOwn=vec3(0.);
#ifdef USE_COLOR
  coatOwn=max(-vColor.rgb,0.)+max(vColor.rgb-1.,0.);
  if(coatOwn.r>0.)coatOwn*=moonEclipse(moonAt+moonSun*.17,moonSun,moonSun);
  diffuseColor.rgb=vColor.r>1.?vec3(.7):max(diffuseColor.rgb,0.);
#endif
totalEmissiveRadiance+=coatOwn;
float coatSpot=.6*coatStain(moonAt*31.)+.4*coatStain(moonAt*83.);
diffuseColor.rgb*=.84+.26*coatSpot;
// Dust lies low, in single grains when one is close enough to see them.
float coatLies=coatDust.x*(1.-smoothstep(.01,coatDust.y,coatHigh+.06*(coatSpot-.5)))*(.35+.65*max(coatUp.y,0.))*(.55+.9*coatSpot);
float coatMany=min(.25+coatLies,1.),coatSeen=smoothstep(.0005,.0022,length(fwidth(moonAt)));
coatLies=clamp(coatLies*(.6+.4*mix(step(coatGrain(moonAt*640.),coatMany),coatMany,coatSeen)),0.,.95);
diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.105,.094,.083),coatLies);
roughnessFactor=mix(roughnessFactor,.95,coatLies);metalnessFactor*=1.-coatLies;
// A side that runs along the light would only show the grain of the shadow map.
// So it is turned out of the light here and gets it back below.
float coatGraze=dot(coatUp,moonSun),coatLost=1.-smoothstep(.05,.12,coatGraze);
normal=normalize(normal-(viewMatrix*vec4(moonSun,0.)).xyz*max(coatGraze+.01,0.)*coatLost);
coatLost*=max(coatGraze,0.);`
const FILL=`
vec3 coatOut=inverseTransformDirection(geometryNormal,viewMatrix);
{
  // The plate below fills part of what this side looks at.
  vec2 run=coatOut.xz/max(length(coatOut.xz),1e-3),from=moonAt.xz-coatDeck.xz,to=vec2(run.x<0.?-1.:1.,run.y<0.?-1.:1.),off=abs(from)-coatHalf;
  vec2 far=(coatHalf*to-from)*to/max(abs(run),1e-3);
  float wide=max(min(far.x,far.y),0.),high=max(moonAt.y-coatDeck.y,0.),slant=sqrt(wide*wide+high*high+1e-6);
  float part=step(coatDeck.y-.004,moonAt.y)*(1.-smoothstep(0.,.2,max(off.x,off.y)))*(1.-max(coatOut.y,0.))*mix(.5-.5*high/slant,wide*wide/(slant*slant),max(-coatOut.y,0.));
  bool on=part>.1;
  float lit=coatSun(on?vec3(moonAt.xz+run*min(wide*.5,.03+high*.6),coatDeck.y+.01).xzy:vec3(moonAt.xz+coatOut.xz*(.15+1.1*max(coatHigh,0.)),coatFloor+.03).xzy);
  iblIrradiance*=max(1.-1.8*part,.1)*mix(.55,1.,on?1.:lit);
  iblIrradiance+=PI*.1*moonSun.y*coatShine*part*(on?mix(.05,1.,lit):1.);
  iblIrradiance+=PI*coatSuit(moonAt,coatOut);
  if(coatLost>.002)iblIrradiance+=PI*coatLost*moonEclipse(moonAt+moonSun*.09+coatOut*.012,moonSun,moonSun);
  // Light that an upright mirror turns by the angle 2a spreads out as it goes.
  vec2 o=moonAt.xz-coatDrum.xy;float l=length(o)-coatDrum.z;
  if(coatDrum.z>0.&&l>.004){
    o/=l+coatDrum.z;
    float drop=moonSun.y/length(moonSun.xz),a=acos(clamp(dot(o,normalize(moonSun.xz)),-1.,1.))/(1.+l/(l+coatDrum.z)),c=max(cos(a),0.),y=moonAt.y+l*drop;
    float fan=smoothstep(coatTall.x-.02,coatTall.x+.02,y)*(1.-smoothstep(coatTall.y-.02,coatTall.y+.02,y))*c*coatDrum.z/(2.*l+coatDrum.z*c);
    float streak=coatStain(vec3(atan(o.y,o.x)*7.,1.5,3.5));
    iblIrradiance+=PI*vec3(.76,.30,.185)*fan*max(dot(coatOut,normalize(vec3(-o.x,drop,-o.y))),0.)*(.06+1.1*streak*streak);
  }
}`
export function coat({T,patch},{floor=0,dust=.6,top=.2,deck=null,half=[0,0],shine=1,drum=null,bars=[],mirror=false},options){
  const material=new T.MeshStandardMaterial(options),shows=mirror||options.metalness>.5
  const uniforms={
    coatFloor:{value:floor},coatShine:{value:shine},coatDust:{value:new T.Vector2(dust,top)},coatDeck:{value:new T.Vector3(...(deck??[0,-99,0]))},coatHalf:{value:new T.Vector2(...half)},
    coatDrum:{value:new T.Vector3(...(drum?.slice(0,3)??[0,0,0]))},coatTall:{value:new T.Vector2(...(drum?.slice(3)??[0,0]))},coatSelf:lent?.self??{value:new T.Vector4()},
    coatFrom:{value:[0,1,2,3].map(i=>new T.Vector4(...(bars[i]??[0,0,0]).slice(0,3),bars[i]?.[6]??0))},coatTo:{value:[0,1,2,3].map(i=>new T.Vector3(...(bars[i]??[0,0,0,0,1,0]).slice(3,6)))}
  }
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms)
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>'+NEAR).replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>'+SKIN).replace('#include <lights_fragment_maps>','#include <lights_fragment_maps>'+FILL
      +(shows?'\nradiance=coatMirror(moonAt,inverseTransformDirection(reflect(-geometryViewDir,geometryNormal),viewMatrix),radiance);':''))
  }
  material.customProgramCacheKey=()=>'coat'+(shows?1:0)
  // For things that are carried somewhere else.
  material.userData.floor=y=>{uniforms.coatFloor.value=y}
  return patch(material)
}

// --- The things ---

const WHITE=[.72,.73,.70],PALE=[.5,.5,.48],DARK=[.03,.03,.032],GREY=[.33,.335,.34],GREEN=[.42,.55,.46],RED=[.62,.10,.06],ORANGE=[.75,.22,.10]

// The stereo camera on a stick. Read off AS11-40-5931 at 5.8 mm to a pixel, and
// off 5957 from above. The grip points along +x.
function walkingStick(h,fine){
  const n=fine?5:2,m=fine?12:6
  // The lower half has a groove down its front, the upper half sits over it.
  h.slab(.062,.235,.128,-.0335,.004,0,.016,n,WHITE);h.slab(.062,.235,.128,.0335,.004,0,.016,n,WHITE)
  h.box(.02,.228,.104,0,.12,0,DARK)
  h.slab(.142,.128,.142,0,.236,0,.024,n,WHITE);h.slab(.150,.007,.150,0,.364,0,.026,n,PALE)
  for(const y of [.112,.127])for(const x of [-.0335,.0335])h.slab(.0636,.0045,.1296,x,y,0,.017,n,ORANGE)
  // What stands out on the shaded side: film door, latch, a strip of label.
  h.box(.030,.205,.008,.014,.262,-.0725,DARK);h.box(.012,.05,.008,.026,.17,-.067,WHITE);h.box(.012,.012,.012,-.03,.205,.068,DARK)
  // A loop to carry it by.
  h.cord([[-.05,.368,.02],[-.05,.405,.02],[-.035,.423,.02],[.035,.423,.02],[.05,.405,.02],[.05,.368,.02]],.0048,fine?20:10,fine?8:5,WHITE)
  h.rod([.012,.30,-.079],[.012,.575,-.079],.0088,{sides:m},WHITE)
  h.rod([.012,.575,-.079],[.012,.815,-.079],.0095,{sides:m},GREEN)
  // The grip with its trigger.
  h.box(.150,.030,.026,.074,.826,-.079,PALE);h.box(.034,.036,.032,.012,.823,-.079,PALE);h.box(.020,.014,.010,.048,.803,-.079,WHITE)
}
// The bag of rubbish that went out first: a soft round sack that lies on its
// side. On 5850 its knot points at the photographer, who stood to the west. The
// skin is tight, so the faces are broad and only long soft folds run out from the
// knot, and one goes round the sack like a belt. The smallest wrinkles are in the
// material: u goes round the sack, v along it, so that they meet at the knot.
function sack(h,T,quality){
  const n=quality==='high'?[80,48]:quality==='medium'?[54,32]:[24,14]
  const s=new T.SphereGeometry(1,...n),{position:p,uv}=s.attributes,at=p.array,roll=dice(7),faces=[],small=folds(9,{size:.34,depth:.007})
  for(let i=0;i<13;i++){
    const y=1-2*(i+.5)/13,a=i*2.399963+roll()*.6,r=Math.sqrt(1-y*y)
    faces.push([r*Math.cos(a),y,r*Math.sin(a),.86+.12*roll()])
  }
  const rays=Array.from({length:13},(_,i)=>({a:(i+roll()*.8)*.4833,deep:.012+.026*roll(),wide:.06+.07*roll(),from:.05+.55*roll()}))
  for(let i=0;i<at.length;i+=3){
    const x=at[i],y=at[i+1],z=at[i+2],a=Math.atan2(z,x),round=Math.sqrt(1-y*y)
    let sum=0,drop=0
    for(const [fx,fy,fz,far] of faces){let k=(x*fx+y*fy+z*fz)/far;if(k>0){k*=k;const q=k*k;sum+=q*q*k}}
    if(y>.05)for(const c of rays)if(y>c.from){
      const d=Math.abs(((a-c.a)%6.28318+9.42478)%6.28318-3.14159)*round/c.wide
      if(d<2.5)drop+=c.deep*Math.exp(-d*d)*Math.min(1,(y-c.from)*3)
    }
    const b=(y+.27+.10*x+.05*Math.sin(a*2+1))/.10,e=(y-.24-.12*z)/.09
    drop+=.050*Math.exp(-b*b)*(.75+.25*Math.sin(a*3))+.016*Math.exp(-e*e)*(1+Math.sin(a*2-1))
    const m=y>.5?y**24*.10:0,l=sum**-.1+small(x+y*.4,z-y*.5)-drop-m
    at[i]=x*l*.272;at[i+1]=y*l*.262;at[i+2]=z*l*.250
  }
  for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*1.5,uv.getY(i)*.75)
  // The knot points along +x and the bottom lies flat.
  s.rotateZ(-Math.PI/2-.06)
  for(let i=1;i<at.length;i+=3)at[i]=Math.max(-.150,at[i])+.145
  s.computeVertexNormals()
  // The seam where the sphere closes must not show.
  const {normal:q}=s.attributes,wide=n[0]+1,v=new T.Vector3()
  for(let j=0;j<=n[1];j++){
    const a=j*wide,b=a+n[0];v.set(q.getX(a)+q.getX(b),q.getY(a)+q.getY(b),q.getZ(a)+q.getZ(b)).normalize()
    q.setXYZ(a,v.x,v.y,v.z);q.setXYZ(b,v.x,v.y,v.z)
  }
  // Dark cords hang from the knot and lie on the skin, most of them to one side.
  const [kx,ky,kz]=at,lie=(dy,dz)=>[kx+.006+.022*(1-Math.exp(-(dy*dy+dz*dz)*900))-.27*(1-Math.sqrt(Math.max(0,1-dz*dz/.066-dy*dy/.05))),ky+dy,kz+dz]
  for(const [way,r] of [[[[0,0],[-.012,-.035],[-.040,-.075],[-.050,-.120]],.0021],[[[0,0],[-.030,-.020],[-.062,-.038],[-.078,-.070]],.0019],[[[0,0],[-.022,.006],[-.050,-.004],[-.085,-.022]],.0019],[[[0,0],[.010,-.022],[-.008,-.055],[-.022,-.098]],.0017]])
    h.cord(way.map(v=>lie(...v)),r,quality==='low'?5:10,4,[.09,.065,.05])
  h.ball(kx+.004,ky,kz,.011,[.42,.36,.31],6)
  h.add(s,[.70,.67,.63])
}
// The shadow map has one dot for every 14, 28 or 57 millimetres. The shadow of a
// thinner rod would fall to pieces, so a stouter one stands in its place there.
// Only the Sun sees it.
export function stout(T,rods,quality){
  const h=heap(T),r=quality==='high'?.0078:quality==='medium'?.0150:.024
  for(const [a,b] of rods)h.rod(a,b,r,{sides:5},[0,0,0])
  const m=new T.Mesh(h.take(),new T.MeshBasicMaterial());m.name='for the Sun';m.layers.set(1)
  return m
}

export function create(kit){
  const {T,ground,standing,sun,quality}=kit,loan=borrow(T),fine=quality!=='low'
  const group=new T.Group();group.name='tools';standing.add(group)
  const height=ground.height
  // One object: its own group, so that it can come and go. Dust on it follows
  // the ground it stands on.
  const thing=(name,x,z,build,{turn=0,dust=.55,options}={})=>{
    const o=new T.Group(),y=height(x,z),h=heap(T);o.name=name
    o.position.set(x,y,z);o.rotation.y=turn*Math.PI/180
    const m=coat(kit,{floor:y,dust,top:.16},{vertexColors:true,roughness:.62,map:loan.holes,alphaTest:.5,...options})
    build(h);lay(T,o,h,m)
    o.visible=false;group.add(o);return o
  }
  const {camera:stations,bag,boom,strip:ribbon,core}=PLACES,round=fine?12:6
  const stick=thing('stereo camera',0,0,h=>walkingStick(h,fine),{dust:.8})
  stick.add(stout(T,[[[.012,.36,-.079],[.012,.826,-.079]],[[.0,.826,-.079],[.146,.826,-.079]]],quality))
  const sackOf=thing('jettison bag',bag.x,bag.z,h=>sack(h,T,quality),{turn:176,dust:.35,options:{map:null,alphaTest:0,roughness:.75,normalMap:loan.film,normalScale:new T.Vector2(.15,.15)}})
  const along=(o,tip)=>-Math.atan2(tip[1]-o.z,tip[0]-o.x)*180/Math.PI
  // Taken off the reflector once it stood: a plate, a rod, foil and a red end.
  const rod=thing('boom',boom.x,boom.z,h=>{
    h.at(new T.Matrix4().makeRotationX(.35))
    h.box(.066,.004,.085,.005,.022,0,WHITE);for(const z of [-.036,.036])h.box(.066,.018,.004,.005,.026,z,WHITE)
    h.at()
    h.rod([.035,.016,.005],[.15,.014,.012],.003,{sides:5},DARK);h.rod([.14,.016,.012],[.50,.022,.012],.0085,{sides:round},GREY)
    h.ball(.53,.026,.012,.027,[.6,.6,.6],fine?10:6,.75)
    h.rod([.55,.02,.012],[.578,.016,.012],.007,{sides:6},ORANGE);h.rod([.578,.016,.012],[.60,.015,.012],.0045,{sides:6},WHITE)
    h.cord([[.45,.02,-.03],[.50,.075,-.05],[.56,.05,-.02],[.60,.012,.0]],.0014,fine?12:6,4,PALE)
  },{turn:along(boom,boom.tip)})
  // A strip, red and white. No source was found that says what it is.
  const band=thing('strip',ribbon.x,ribbon.z,h=>{
    for(let i=0;i<7;i++)h.box(.0585,.0016,.028,i*.0585+.029,.010+.007*Math.sin(i*1.9),.004*Math.sin(i*2.3),i%2?WHITE:ORANGE)
  },{turn:along(ribbon,ribbon.tip)})
  // Driven in with the hammer: a tube for the soil, and the handle on top.
  const probe=thing('core tube',core.x,core.z,h=>{
    h.rod([0,-.12,0],[0,.205,0],.0125,{sides:round},[.55,.55,.54]);h.rod([0,.20,0],[0,.245,0],.017,{sides:round},PALE)
    h.rod([0,.245,0],[0,.70,0],.0088,{sides:round},[.60,.60,.58]);h.rod([0,.68,0],[0,.745,0],.0145,{sides:round},GREY)
    h.box(.010,.075,.012,-.018,.70,0,PALE);h.rod([0,.745,0],[0,.862,0],.0078,{sides:round},PALE)
    for(const k of [-1,1])h.rod([0,.80,0],[k*.020,.858,0],.0045,{sides:5},PALE)
  },{turn:29,dust:.7,options:{roughness:.4,metalness:.4}})
  probe.rotation.order='YXZ';probe.rotation.z=-.2;probe.add(stout(T,[[[0,0,0],[0,.85,0]]],quality))

  const solid=[],spots=[]
  const spot=(id,o,p,high,r,name,line,source,kind,from,until)=>spots.push({id,x:p.x,y:height(p.x,p.z)+high,z:p.z,r,name,line,source,kind,from,until})
  spot('jettison-bag',sackOf,bag,.2,.45,'A bag of rubbish','Empty food packets and other waste went out in this sack, and it lay here from the first photograph on.','Place measured on AS11-40-5872, 5915, 5927, 5929 and 5931. '+JOURNAL+'images11.html','photographed',bag.from)
  spot('boom',rod,boom,.05,.5,'Part of the reflector’s handle','Once the mirror was aimed, this boom had done its work and was dropped.','AS11-40-5952. That it is the boom is our reading of the crew handbook: '+JOURNAL+'a11EASEPHandbkCrew.pdf','photographed',boom.from)
  spot('strip',band,ribbon,.02,.4,'A red and white strip','It lies in several photographs, and we found no word about what it was.','AS11-40-5948 to 5953','photographed',ribbon.from)
  spot('core-tube',probe,core,.6,.45,'A core tube','Aldrin drove it fifteen to twenty centimetres into the ground, and the blows left dents in the handle.','AS11-40-5963 and 5964. Two cores, six to eight inches deep: https://www.lpi.usra.edu/lunar/documents/NASA-SP-214.pdf. The dents: https://apollo11.spacelog.org/04:18:29:04/','photographed',core.from,core.until)
  stations.forEach((s,i)=>spot('stereo-camera-'+(i+1),stick,s,s.lying?.1:.6,.45,'The walking-stick camera',
    ['Pressed on the soil, this camera took pairs of pictures of a patch no wider than a hand.','Armstrong had put it down on a stone while the instruments were set up.','He took it along to the crater and stood it here while he photographed the rim.','Its film went home and the camera stayed: the last word on the radio was that it lay under the shelf.'][i],
    s.seen+'. Seventeen pairs, 72 by 83 mm: https://an.rsl.wustl.edu/apollo/data/a11/stationLM/csp/docs/csp_psr.pdf',s.lying?'reconstructed':'photographed',s.from,s.until))

  let station=null
  const shown=[[sackOf,bag,{x:bag.x,z:bag.z,r:.24,top:.34}],[rod,boom],[band,ribbon],[probe,core,{x:core.x,z:core.z,r:.04,top:.88}]]
  return {
    places:PLACES,solid,spots,
    time(t){
      let changed=false
      solid.length=0
      for(const [o,p,s] of shown){
        const here=t>=p.from&&t<(p.until??Infinity)
        if(o.visible!==here){o.visible=here;changed=true}
        if(here&&s)solid.push(s)
      }
      const at=stations.find(s=>t>=s.from&&t<s.until)??null
      if(at!==station){
        station=at;stick.visible=!!at;changed=true
        if(at){
          const y=height(at.x,at.z),[ex,ez]=toward(at.face)
          stick.position.set(at.x,y+(at.lying?.075:.0),at.z)
          stick.rotation.set(0,Math.atan2(-ez,ex),0,'YXZ')
          if(at.lying)stick.rotation.x=Math.PI/2
          stick.traverse(o=>{if(o.isMesh)o.material.userData.floor?.(y)})
        }
      }
      if(station)solid.push({x:station.x,z:station.z,r:station.lying?.2:.09,top:station.lying?.2:.86})
      if(changed)sun.touch()
    },
    update(dt,view){loan.meet(view,sun)},
    dispose(){group.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});group.removeFromParent();loan.back()}
  }
}
