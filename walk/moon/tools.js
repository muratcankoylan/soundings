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
    // Put down and taken up again in the television picture.
    {from:parse('110:55:34'),until:parse('110:57:40'),x:11.4,z:5.1,error:.6,face:214,seen:'AS11-40-5931'},
    // Set down on a stone. He looks at the stone in the television picture, and takes
    // the camera up again at 111:10:50.
    {from:parse('111:00:00'),until:parse('111:10:50'),x:1.03,z:19.65,error:.6,face:300,seen:'AS11-40-5946 to 5952'},
    // The rim is where the site's own crater has it. Seen, but not measured.
    {from:parse('111:11:55'),until:parse('111:13:12'),x:47.3,z:10.9,error:6,face:320,seen:'AS11-40-5954, 5957 and 5959'},
    // At the left end of the shelf in the television picture, "underneath the MESA" on
    // the radio. How it lay is not known, nor where it went when its film was out.
    {from:parse('111:14:58'),until:parse('111:23:28'),x:-1.85,z:-2.05,error:.6,face:200,lying:true,seen:'the television picture, and the radio about 111:20'}
  ],
  // Triangulated on 5872, 5915, 5927, 5929 and 5931. Five lines pass within .2 m.
  bag:{from:parse('109:31:00'),x:-1.1,z:2.03,error:.2,seen:'AS11-40-5850, 5865, 5872, 5915, 5927 to 5931'},
  // The ring of the scoop for the first soil. Place and lean from its outline in 5864,
  // whose camera was solved for this file. The size is the museum's: 14.3 by 12.1 cm
  // and 3.2 cm high, https://www.si.edu/object/soil-sampler-contingency-apollo:nasm_A19740860000
  // The scoop's handle was pushed into the soil in the lander's shadow. It is left out,
  // because our copy of 5869 shows nothing there.
  ring:{from:parse('109:36:08'),x:-2.51,z:1.88,error:.25,seen:'AS11-40-5864'},
  // Beside the reflector, from the plate to the red tip.
  boom:{from:parse('111:04:30'),x:-.86,z:21.2,tip:[-.58,21.75],error:.7,seen:'AS11-40-5952'},
  strip:{from:parse('111:02:00'),x:1.48,z:22.77,tip:[1.88,22.87],error:.6,seen:'AS11-40-5946 to 5953'},
  // The first of two, nine tenths of a metre in front of the solar wind sheet. It
  // leans a little. The hammer is seen on television from 111:15:04 to 111:15:36.
  core:{from:parse('111:14:50'),until:parse('111:15:45'),x:-3.42,z:-7.05,error:.6,seen:'AS11-40-5963 and 5964'}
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
    if(Math.min(u,1-u)<.03&&Math.min(v,1-v)<.03)return [.5,.5,1] // flat: all smooth parts look at this corner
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
// Mirrors show all of these, and their own shadow on the ground. Two things more
// show only in them: 'wings', two flat panels that run north and south, each as x
// and y of its foot and of its top, with 'ends' in z and 'open' for whether it is
// out, and 'bars', two white channels: from, to, half as wide.
// gleam is how bright the Sun's own line is on film that is stretched tight, and
// haze what a mirror's face scatters by itself. back is light that comes down again
// on what lies level, from a tray that hangs over it or from lit cloth beside it.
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
uniform float coatFloor,coatShine,coatGleam,coatBack;uniform vec2 coatDust,coatHalf,coatTall,coatEnds,coatOpen;uniform vec3 coatDeck,coatDrum,coatHaze;
uniform vec4 coatWing[2],coatFrom[2];uniform vec3 coatTo[2];
float coatGrain(vec3 p){vec3 q=fract(floor(p)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float coatStain(vec3 p){
  vec3 f=fract(p);f=f*f*(3.-2.*f);
  vec4 a=vec4(coatGrain(p),coatGrain(p+vec3(1.,0.,0.)),coatGrain(p+vec3(0.,1.,0.)),coatGrain(p+vec3(1.,1.,0.)));
  vec4 b=vec4(coatGrain(p+vec3(0.,0.,1.)),coatGrain(p+vec3(1.,0.,1.)),coatGrain(p+vec3(0.,1.,1.)),coatGrain(p+vec3(1.)));
  a=mix(a,b,f.z);a.xy=mix(a.xz,a.yw,f.x);return mix(a.x,a.y,f.y);
}
vec4 coatEase(float t){float s=1.-t;return vec4(s*s*s,4.-3.*t*t*(2.-t),4.-3.*s*s*(2.-s),t*t*t)/6.;}
// Is this spot lit? Sixteen dots of the shadow map run into one another, so that a
// mirror shows an even edge and no grain. 'wide' metres lie between two of them.
float coatSun(vec3 g,float wide){
  vec3 a=(moonStillFrom*vec4(g,1.)).xyz;
  if(any(lessThan(a,vec3(.002)))||any(greaterThan(a,vec3(.998))))return 1.;
  vec2 size=vec2(textureSize(moonStill,0)),far=vec2(max(1.,floor(wide/moonStillSize.w+.5)),1.),p=a.xy*size/far-.5,o=floor(p);
  vec4 x=coatEase(p.x-o.x),y=coatEase(p.y-o.y);float z=a.z-.02/moonStillSize.z,sum=0.;
  for(int j=0;j<4;j++)for(int i=0;i<4;i++)sum+=x[i]*y[j]*step(z,texelFetch(moonStill,ivec2(clamp((o+vec2(i,j)-.5)*far,vec2(0.),size-1.)),0).r);
  return sum;
}
// A white channel from a to b, half as wide as w, before what is 'seen' behind it:
// two bright walls and a darker floor between them.
vec3 coatBar(vec3 p,vec3 r,vec3 a,vec3 b,float w,float turn,vec3 seen){
  vec3 u=b-a,o=p-a;float ur=dot(u,r),ro=dot(r,o),s=clamp((dot(u,o)-ur*ro)/max(dot(u,u)-ur*ur,1e-5),0.,1.),t=max(ur*s-ro,0.),e=t*turn*.6+.004;
  float d=length(o+r*t-u*s),k=1.-smoothstep(w-e,w+e,d);
  return k>0.?mix(seen,vec3(.050,.046,.043)+mix(.03,.26,smoothstep(w*.45-e,w*.45+e,d))*coatSun(a+u*s+vec3(0.,.03,0.)+moonSun*.02,0.),k):seen;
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
    if(p.y>coatDeck.y+.002&&q.x<coatHalf.x&&q.y<coatHalf.y)seen*=.05*coatShine*coatShine*mix(.06,1.,coatSun(vec3(d.x,coatDeck.y+.01,d.y),0.)); // tiles are mirrors of a black sky
    else seen*=mix(.04,1.,coatSun(vec3(g.x,coatFloor+.02,g.y),.02+far*.05));
  }
  for(int i=0;i<2;i++)if(coatOpen[i]>.5){
    vec2 e=coatWing[i].zw-coatWing[i].xy,n=vec2(-e.y,e.x)/length(e);float k=dot(r.xy,n),t=dot(coatWing[i].xy-p.xy,n)/(abs(k)<1e-4?1e-4:k);
    vec3 h=p+r*t;float s=dot(h.xy-coatWing[i].xy,e)/dot(e,e);
    // The back of a wing is dull in the shade and a pale blue in the Sun.
    if(t>.03&&s>0.&&s<1.&&h.z>coatEnds.x&&h.z<coatEnds.y)seen=vec3(.012,.0085,.0075)+vec3(.044,.066,.078)*max(-sign(k)*dot(n,moonSun.xy),0.)*coatSun(h+moonSun*.02,0.);
  }
  vec2 way=r.xz/max(length(r.xz),1e-3);
  if(coatDrum.z>0.){
    vec3 m=coatPass(p,r,coatDrum.xy,coatDrum.z);float y=p.y+r.y*m.z,k=dot(m.xy,m.xy);
    if(m.z>coatDrum.z*1.1&&k<1.&&y>coatTall.x&&y<coatTall.y)seen=vec3(.034,.0125,.0075)*(.5+2.*max(dot(m.xy-way*sqrt(1.-k),moonSun.xz),0.))*(1.-.88*smoothstep(-.1,.1,r.y)); // on the way up it shows the black sky
  }
  for(int i=0;i<2;i++)if(coatFrom[i].w>0.)seen=coatBar(p,r,coatFrom[i].xyz,coatTo[i],coatFrom[i].w,turn,seen);
  if(coatSelf.w>0.){
    // The arms and the camera shade much of a chest.
    vec3 m=coatPass(p,r,coatSelf.xz,.27);float y=p.y+r.y*m.z-coatSelf.y+1.24,k=dot(m.xy,m.xy);
    float body=(1.-smoothstep(.8,1.15,k))*step(.3,m.z)*smoothstep(0.,.06,y)*(1.-smoothstep(1.76,1.86,y));
    seen=mix(seen,vec3(.74,.73,.70)*(.04+.3*max(dot(m.xy-way*sqrt(max(1.-k,0.)),moonSun.xz),0.)),body);
  }
  return seen;
}
// Fine level wrinkles in tight film draw the Sun out into an upright line. In
// four photographs it is there, on the side half way between the Sun and the
// camera, and as bright from above as from far away.
float coatLine(vec3 n,vec3 v){
  float flat_=length(n.xz),a=1.-clamp(dot(normalize(normalize(moonSun.xz)+v.xz/max(length(v.xz),1e-3)),n.xz/max(flat_,1e-3)),0.,1.);
  return (.65*exp(-a*330.)+.65*exp(-a*4000.))*flat_*smoothstep(0.,.1,dot(n,moonSun))*coatSun(moonAt+n*.02+moonSun*.03,0.);
}`
const SKIN=`
float coatHigh=moonAt.y-coatFloor;
vec3 coatUp=inverseTransformDirection(normal,viewMatrix),coatOwn=vec3(0.);
#ifdef USE_COLOR
  coatOwn=max(-vColor.rgb,0.)+max(vColor.rgb-1.,0.);
  if(coatOwn.r>0.)coatOwn*=moonEclipse(moonAt+moonSun*.17+vec3(0.,.16,0.),moonSun,moonSun); // while the Sun reaches the place above
  diffuseColor.rgb=vColor.r>1.?vec3(.7):max(diffuseColor.rgb,0.);
#endif
if(coatHaze.g>0.&&dot(coatUp,moonSun)>0.)coatOwn+=coatHaze*dot(coatUp,moonSun)*moonEclipse(moonAt,coatUp,moonSun);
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
  float lit=on?coatSun(vec3(moonAt.xz+run*min(wide*.5,.03+high*.6),coatDeck.y+.01).xzy,0.):coatSun(vec3(moonAt.xz+coatOut.xz*(.25+1.1*max(coatHigh,0.)),coatFloor+.03).xzy,.14);
  iblIrradiance*=max(1.-1.8*part,.1)*mix(.16+.5*smoothstep(0.,.16,coatHigh),1.,on?1.:lit); // from low down the lit ground is hard to see
  iblIrradiance+=PI*.1*moonSun.y*coatShine*part*(on?mix(.05,1.,lit):1.);
  iblIrradiance+=PI*(coatSuit(moonAt,coatOut)+coatBack*max(coatOut.y,0.));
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
const SHOW=`
radiance=coatMirror(moonAt,inverseTransformDirection(reflect(-geometryViewDir,geometryNormal),viewMatrix),radiance);
if(coatGleam>0.)radiance+=coatGleam*coatLine(coatOut,inverseTransformDirection(geometryViewDir,viewMatrix));`
export function coat({T,patch},{floor=0,dust=.6,top=.2,deck=null,half=[0,0],shine=1,drum=null,wings=null,ends=[0,0],open=null,bars=[],gleam=0,haze=[0,0,0],back=0,mirror=false},options){
  const material=new T.MeshStandardMaterial(options),shows=mirror||options.metalness>.5,two=[0,1]
  const uniforms={
    coatFloor:{value:floor},coatShine:{value:shine},coatDust:{value:new T.Vector2(dust,top)},coatDeck:{value:new T.Vector3(...(deck??[0,-99,0]))},coatHalf:{value:new T.Vector2(...half)},
    coatDrum:{value:new T.Vector3(...(drum?.slice(0,3)??[0,0,0]))},coatTall:{value:new T.Vector2(...(drum?.slice(3)??[0,0]))},coatSelf:lent?.self??{value:new T.Vector4()},
    coatWing:{value:two.map(i=>new T.Vector4(...(wings?.[i]??[0,0,0,1])))},coatEnds:{value:new T.Vector2(...ends)},coatOpen:open??{value:new T.Vector2()},coatGleam:{value:gleam},coatBack:{value:back},coatHaze:{value:new T.Vector3(...haze)},
    coatFrom:{value:two.map(i=>new T.Vector4(...(bars[i]??[0,0,0]).slice(0,3),bars[i]?.[6]??0))},coatTo:{value:two.map(i=>new T.Vector3(...(bars[i]??[0,0,0,0,1,0]).slice(3,6)))}
  }
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms)
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>'+NEAR).replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>'+SKIN).replace('#include <lights_fragment_maps>','#include <lights_fragment_maps>'+FILL+(shows?SHOW:''))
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
// The bag of rubbish that went out first, a white sack as high as a man's knee.
// Its outline, the line where the light ends and every fold of its front were
// lifted from AS11-40-5850, and drawn back over it they agree to four millimetres.
// The size is good to about a tenth. The far side is in none of the photographs
// used here. Directions are in hundredths, from the middle of the bag: toward the
// knot, which looks west at the photographer, then up, then north.
//
// The skin is tight, so it has flat faces. The last number is their distance in
// millimetres. Eleven make the outline, then come the front, a corner that the Sun
// just grazes, and the level top.
const FACES=[[-39,92,9,292],[-35,84,-40,290],[-21,53,-82,200],[4,-6,-100,239],[17,-37,-91,230],[37,-86,-36,249],[39,-92,1,284],[25,-61,75,236],[-1,-2,100,279],[-19,40,90,251],[-37,85,38,277],[100,-8,2,237],[18,44,88,213],[64,-13,-76,287],[0,100,-8,248],[-100,0,0,250],[0,-100,0,225],[-71,0,71,265],[-71,0,-71,265],[-55,83,0,262],[-60,-80,0,270],[60,-80,0,262],[66,-21,73,285]]
// Folds run through these directions. Then come a height in millimetres and half
// the width of the fold. The first is a crease like a belt.
const FOLDS=[
  [[95,-21,22,-6,5],[89,-19,41,-9,5],[83,-14,54,-14,6],[68,-18,71,-20,7],[60,-13,79,-26,8],[16,-24,96,-26,9]],
  [[99,-4,-14,3,5],[90,19,-38,9,10],[77,36,-53,9,12]],[[100,-5,-7,-4,4],[94,19,-28,-12,6],[84,42,-35,-13,8],[78,55,-31,-10,9],[75,61,-24,-4,9]],
  [[98,-11,-19,-4,4],[89,3,-45,-9,7],[71,16,-68,-9,9]],[[100,6,6,4,3],[97,25,-5,8,4],[91,39,-16,7,5],[88,45,-18,2,5]],
  [[98,11,14,5,3],[96,25,9,7,3],[95,31,7,2,3]],[[94,11,31,3,3],[93,30,23,8,4],[91,38,18,8,4],[91,41,11,3,4]],
  [[99,7,10,-4,3],[95,32,2,-7,4],[87,50,-5,-3,5]],[[98,8,20,-5,3],[95,25,17,-7,3],[93,35,13,-3,3]],
  [[95,2,32,3,3],[89,11,45,7,4],[81,20,56,6,5]],[[93,5,36,-3,3],[87,18,46,-7,4],[82,29,49,-5,6]],
  [[94,-7,32,3,4],[87,-1,49,8,6],[76,3,65,8,7]],[[97,-22,9,-5,4],[96,-27,-10,-9,5],[93,-16,-32,-9,6],[84,-12,-54,-8,7]]
]
// The shallow valley across the top: its eastern edge, how deep it is, how far it
// is to the bottom and from there to the front. The near side lies in the shade,
// the other one faces the Sun. Both edges lie on the lines of 5850, and it is just
// deep enough to turn that side from the Sun.
const VALLEY=[[-6,57,82,2,3,64],[4,70,71,3,17,58],[20,82,54,4,25,42],[27,86,43,6,28,30],[25,90,35,14,28,34],[7,97,22,13,20,57],[-15,98,11,18,16,83],[-30,95,-11,15,17,87],[-21,93,-28,8,5,77]]
// Where the skin is darker or paler: what lies inside shows through.
const STAINS=[[82,43,37,30,.70],[79,35,51,15,.78],[90,34,-27,13,.78],[83,53,-19,13,.80],[76,65,1,20,1.14],[83,-29,47,26,1.10],[92,-25,-29,24,.82]]
const CORDS=[
  [[96,-16,21],[96,-24,14],[93,-34,12],[93,-36,2],[92,-39,-10],[88,-44,-19],[81,-52,-27],[78,-55,-30]],[[93,-37,8],[91,-41,3],[88,-47,-2],[86,-52,-6],[81,-57,-10]],
  [[96,-22,14],[97,-21,10],[97,-24,5],[95,-30,-5],[93,-35,-12],[90,-41,-15]],[[90,-34,-28],[86,-38,-33],[81,-41,-41]],[[90,-34,-28],[89,-32,-32],[87,-33,-37]],
  [[82,-36,-44],[81,-31,-49],[80,-29,-52]],[[93,-19,31],[95,-18,27],[96,-19,21]]
]
const KNOTS=[[97,-21,11,5.5],[93,-36,8,5],[90,-40,-14,4.5]]
// Scraps beside the valley: four that turn away from the Sun, two that stand in it.
const SCRAPS=[
  [[-18,75,64],[-15,81,57],[5,88,48],[25,89,37],[25,86,45],[5,82,57]],[[-8,28,96],[-3,41,91],[3,50,87],[19,58,79],[14,47,87]],
  [[33,31,89],[39,36,85],[50,39,77],[59,34,73],[66,28,70],[68,22,70],[61,18,77],[51,21,83]],[[51,42,75],[61,44,65],[74,45,49],[73,42,54],[66,40,64],[56,39,73]],
  [[82,29,50],[81,35,48],[83,33,45],[84,28,47],[83,24,49],[82,23,52],[77,24,59],[80,27,54]],[[76,41,49],[77,44,46],[80,46,40],[80,43,41],[80,41,44]]
]
function sack(h,T,quality){
  const [nu,nv]=quality==='high'?[112,66]:quality==='medium'?[68,42]:[32,18],MID=.222,roll=dice(7)
  const unit=([x,y,z])=>{const l=1/Math.sqrt(x*x+y*y+z*z);return [x*l,y*l,z*l]},from=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
  const faces=new Float64Array(FACES.flatMap(([x,y,z,d])=>[x*10/d,y*10/d,z*10/d])),stains=STAINS.map(v=>({at:unit(v),wide:(v[3]/100)**2,k:v[4]-1}))
  // A row of directions as short pieces: start, way, one over its length squared, the
  // direction across. And how far its fold can reach.
  const pieces=row=>{
    const p=row.map(unit),mid=unit(p.reduce((s,v)=>s.map((c,i)=>c+v[i]))),reach=(Math.max(...p.map(v=>from(v,mid)))+Math.max(...row.map(v=>v[5]?v[4]+v[5]:v[4]*2.3))/100)**2
    return {row,mid,reach,count:row.length-1,list:new Float64Array(p.slice(1).flatMap((b,i)=>{
      const a=p[i];return [...a,...b.map((c,j)=>c-a[j]),1/from(a,b)**2,...unit([a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]])]
    }))}
  }
  const folds=FOLDS.map(pieces),valley=pieces(VALLEY)
  // The place on a row that is nearest to a direction: which piece, how far along it,
  // how far away, and whether it lies beside the row and not beyond its ends.
  let which=0,part=0,off=0,beside=false
  const near=({mid,reach,count,list:s},x,y,z)=>{
    const u=x-mid[0],v=y-mid[1],w=z-mid[2]
    if(u*u+v*v+w*w>reach)return false
    off=4
    for(let i=0,o=0;i<count;i++,o+=10){
      const f=((x-s[o])*s[o+3]+(y-s[o+1])*s[o+4]+(z-s[o+2])*s[o+5])*s[o+6],k=f<0?0:f>1?1:f,p=s[o]+s[o+3]*k,q=s[o+1]+s[o+4]*k,r=s[o+2]+s[o+5]*k,m=1/Math.sqrt(p*p+q*q+r*r),a=x-p*m,b=y-q*m,c=z-r*m,d=a*a+b*b+c*c
      if(d<off){off=d;which=i;part=k;beside=(i>0||f>=0)&&(i<count-1||f<=1)}
    }
    off=Math.sqrt(off);return true
  }
  const read=({row},i)=>row[which][i]+(row[which+1][i]-row[which][i])*part
  // Metres beyond the eastern edge of the valley, as a share of the radius.
  const past=(x,y,z)=>{const s=valley.list,o=which*10;return x*s[o+7]+y*s[o+8]+z*s[o+9]<0?off:-off}
  let tint=1,into=-9,wide=0
  // How deep the valley is in a direction, in millimetres. 'into' is how far that lies
  // beyond its eastern edge. Where the edge bends its pieces run into one another, and
  // past its ends it soon fades out.
  const dent=(x,y,z)=>{
    const {row,mid,reach,count,list:s}=valley,u=x-mid[0],v=y-mid[1],q=z-mid[2];into=-9
    if(u*u+v*v+q*q>reach)return 0
    let best=9,over=0,sum=0,deep=0,one=0,two=0,side=0
    for(let i=0,o=0;i<count;i++,o+=10){
      const f=((x-s[o])*s[o+3]+(y-s[o+1])*s[o+4]+(z-s[o+2])*s[o+5])*s[o+6],k=f<0?0:f>1?1:f,p=s[o]+s[o+3]*k,q=s[o+1]+s[o+4]*k,r=s[o+2]+s[o+5]*k,m=1/Math.sqrt(p*p+q*q+r*r),d=(x-p*m)**2+(y-q*m)**2+(z-r*m)**2
      if(d<best){best=d;side=x*s[o+7]+y*s[o+8]+z*s[o+9]<0?1:-1;over=f<0&&!i?-f/Math.sqrt(s[o+6]):f>1&&i===count-1?(f-1)/Math.sqrt(s[o+6]):0}
      const w=1/(d*d*d+1e-9),a=row[i],b=row[i+1];sum+=w;deep+=w*(a[3]+(b[3]-a[3])*k);one+=w*(a[4]+(b[4]-a[4])*k);two+=w*(a[5]+(b[5]-a[5])*k)
    }
    const g=side*Math.sqrt(best);wide=one/sum/100
    if(over<.01)into=g
    return g<=0||over>.15?0:deep/sum*(1-over/.15)*(g<wide?g/wide:Math.max(0,1-(g-wide)*100*sum/two))
  }
  // Metres from the middle to the skin.
  const far=(x,y,z)=>{
    let sum=0,out=0;tint=1
    for(let i=0;i<faces.length;i+=3){let k=x*faces[i]+y*faces[i+1]+z*faces[i+2];if(k>.5){k*=k*k;k*=k;k*=k;sum+=k*k}}
    into=-9;if(y>.4)out-=dent(x,y,z)
    if(x>0)for(let i=0;i<folds.length;i++)if(near(folds[i],x,y,z)){
      const w=read(folds[i],4)/100,k=read(folds[i],3)*Math.exp(-off*off/(w*w));out+=k;tint*=1+k*(k<0?.030:.012)
    }
    return sum**(-1/24)+out/1000
  }
  // The skin is a ball, drawn from the knot to the far side. Corners near an edge of
  // the valley move onto it, so that the edge is sharp.
  const knot=new T.Vector3(...unit([97,-2,24])),e1=new T.Vector3(0,1,0).cross(knot).normalize(),e2=new T.Vector3().crossVectors(knot,e1),p=[],c=[],uv=[],index=[],snap=1.45/nv
  const rays=Array.from({length:40},()=>roll()) // small wrinkles round the knot: where, and how deep
  for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
    const v=j/nv,b=Math.PI*v*(.74+.26*v),a=i%nu/nu*Math.PI*2,s=Math.sin(b),o=Math.cos(b),u=Math.cos(a)*s,w=Math.sin(a)*s
    let x=knot.x*o+e1.x*u+e2.x*w,y=knot.y*o+e1.y*u+e2.y*w,z=knot.z*o+e1.z*u+e2.z*w
    if(y>.4&&near(valley,x,y,z)&&beside){
      const g=past(x,y,z),one=read(valley,4)/100,all=one+read(valley,5)/100,close=Math.min(snap,one*.5),d=Math.abs(g)<close?g:Math.abs(g-one)<close?g-one:Math.abs(g-all)<close?g-all:0,n=which*10+7
      if(d)[x,y,z]=unit([x+valley.list[n]*d,y+valley.list[n+1]*d,z+valley.list[n+2]*d])
    }
    // The gathered end of the skin stands out of a hollow.
    let r=far(x,y,z)-.014*Math.exp(-(((b-.12)/.055)**2))+(b<.065?.003*Math.sin(a*3+1):0)
    if(into>-.012&&into<wide+.03)r-=.008
    if(b>.065&&b<.75)for(let q=Math.floor(a/.3142)-1,e=q+3;q<e;q++){const k=(q+20)%20,d=(a-(q+rays[k]*.7)*.3142)*s/.045;if(d*d<4)r-=.0065*rays[k+20]*Math.exp(-d*d)*Math.min(1,b*9)*Math.exp(-b*b*7)}
    if(x>.2)for(const {at,wide,k} of stains){const d=(x-at[0])**2+(y-at[1])**2+(z-at[2])**2;if(d<wide*5)tint*=1+k*Math.exp(-d/wide)}
    if(b<.4)tint*=1-.42*Math.exp(-(((b-.05)/.09)**2))
    p.push(x*r,Math.max(y*r+MID,-.004),z*r);uv.push(i/nu*1.5,v*.75)
    const k=Math.max(.42,tint);c.push(.70*k**.85,.660*k,.625*k**1.12)
    if(i<nu&&j<nv){const o=j*(nu+1)+i;index.push(o,o+nu+2,o+1,o,o+nu+1,o+nu+2)}
  }
  const s=new T.BufferGeometry();s.setIndex(index)
  for(const [name,v,size] of [['position',p,3],['color',c,3],['uv',uv,2]])s.setAttribute(name,new T.Float32BufferAttribute(v,size))
  s.computeVertexNormals()
  // The seam where the skin closes must not show.
  const {normal:q}=s.attributes,m=new T.Vector3()
  for(let j=0;j<=nv;j++){
    const a=j*(nu+1),b=a+nu;m.set(q.getX(a)+q.getX(b),q.getY(a)+q.getY(b),q.getZ(a)+q.getZ(b)).normalize()
    q.setXYZ(a,m.x,m.y,m.z);q.setXYZ(b,m.x,m.y,m.z)
  }
  h.add(s)
  // The shaded side of the valley is a strip of its own, with a margin on both sides,
  // so that the light ends on a sharp line. The skin dips away below it.
  const CLOTH=[.70,.66,.625],shape=(p,q,index)=>{const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(q,3));g.setIndex(index);return g}
  {
    const fine=quality==='low'?1:quality==='high'?5:3,path=VALLEY.map(unit),last=VALLEY.length-2,l=valley.list,p=[],q=[],index=[],along=new T.Vector3(),n=new T.Vector3()
    const side=path.map((_,i)=>{const a=Math.max(0,i-1)*10+7,b=Math.min(i,last)*10+7;return unit([l[a]+l[b],l[a+1]+l[b+1],l[a+2]+l[b+2]])})
    const rows=Array.from({length:(last+1)*fine+1},(_,k)=>{
      const i=Math.min(Math.floor(k/fine),last),t=Math.min(Math.max(k/fine-i,i?0:.02),i<last?1:.98),mix=(a,b)=>a.map((v,c)=>v+(b[c]-v)*t),d=mix(path[i],path[i+1]),a=mix(side[i],side[i+1]),w=(VALLEY[i][4]+(VALLEY[i+1][4]-VALLEY[i][4])*t)/100
      return [-.10,0,w*.985,w+.10].map((g,j)=>{const e=unit(d.map((v,c)=>v-a[c]*g)),r=far(...e)+(j%3?.0016:.0004);return new T.Vector3(e[0]*r,e[1]*r+MID,e[2]*r)})
    })
    for(let j=0;j<3;j++)rows.forEach((row,k)=>{
      const a=rows[Math.max(0,k-1)],b=rows[Math.min(rows.length-1,k+1)],o=p.length/3
      along.subVectors(b[j],a[j]).add(b[j+1]).sub(a[j+1]);n.subVectors(row[j+1],row[j]).cross(along).normalize()
      for(const v of [row[j],row[j+1]]){p.push(v.x,v.y,v.z);q.push(n.x,n.y,n.z)}
      if(k)index.push(o-2,o-1,o+1,o-2,o+1,o)
    })
    h.add(shape(p,q,index),CLOTH,{spot:true})
  }
  if(quality!=='low')SCRAPS.forEach((row,i)=>{
    const p=[],q=[],index=[]
    row.forEach((d,k)=>{const [x,y,z]=unit(d),r=far(x,y,z)+.003;p.push(x*r,y*r+MID,z*r);q.push(...(i>3?[x,y,z]:[.55,.83,0]));if(k>1)index.push(0,k,k-1)})
    h.add(shape(p,q,index),i>3?[1.07,1.068,1.06]:[.54,.52,.50],{spot:true})
  })
  // Dark cords hang from the knot and lie on the skin toward the south.
  CORDS.slice(0,quality==='low'?3:7).forEach((row,i)=>h.cord(row.map((d,j)=>{const [x,y,z]=unit(d),r=far(x,y,z)+.0025+(i?0:.003*(j%2));return [x*r,y*r+MID,z*r]}),[.0025,.0017,.0019,.0018,.0015,.0013,.0013][i],quality==='low'?6:i?8:18,quality==='high'?6:4,[.075,.062,.050]))
  if(quality!=='low')for(const [a,b,c,size] of KNOTS){const [x,y,z]=unit([a,b,c]),r=far(x,y,z)+.002;h.ball(x*r,y*r+MID,z*r,size/1e3,[.060,.050,.042],6)}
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
  const thing=(name,x,z,build,{turn=0,dust=.55,back=0,options}={})=>{
    const o=new T.Group(),y=height(x,z),h=heap(T);o.name=name
    o.position.set(x,y,z);o.rotation.y=turn*Math.PI/180
    const m=coat(kit,{floor:y,dust,top:.16,back},{vertexColors:true,roughness:.62,map:loan.holes,alphaTest:.5,...options})
    build(h);lay(T,o,h,m)
    o.visible=false;group.add(o);return o
  }
  const {camera:stations,bag,ring,boom,strip:ribbon,core}=PLACES,round=fine?12:6
  const stick=thing('stereo camera',0,0,h=>walkingStick(h,fine),{dust:.8})
  stick.add(stout(T,[[[.012,.36,-.079],[.012,.826,-.079]],[[.0,.826,-.079],[.146,.826,-.079]]],quality))
  const sackOf=thing('jettison bag',bag.x,bag.z,h=>sack(h,T,quality),{turn:176,dust:.35,back:.055,options:{map:null,alphaTest:0,roughness:.75,normalMap:loan.film,normalScale:new T.Vector2(.15,.15)}})
  // An oval hoop, dug in with its north-east side. In 5864 it leans by 15 degrees, but
  // the ground falls that way there and is level here, so ten must do. Its wall has one
  // dark joint, a little to the right of the middle.
  const hoop=thing('sampler ring',ring.x,ring.z,h=>{
    const up=new T.Vector3(...ground.normal(ring.x,ring.z)).add(new T.Vector3(.141,0,-.106)).normalize(),n=quality==='high'?44:fine?28:12,k=[.62,.585,.545],top=.0318
    const m=new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),up)).setPosition(0,-.003,0).multiply(new T.Matrix4().makeRotationY(1.4)).multiply(new T.Matrix4().makeScale(1,1,.845))
    h.at(m)
    h.rod([0,-.006,0],[0,top,0],.0715,{sides:n,open:true},k);h.pipe([0,-.006,0],[0,top,0],.0692,{sides:n},k)
    h.rod([0,top,0],[0,top+.0004,0],.0715,{sides:n,end:.0692,open:true},[.75,.72,.68])
    h.at(m.multiply(new T.Matrix4().makeRotationY(2.78)));h.box(.0014,.0260,.0062,.0714,.0142,0,[.13,.118,.108])
  },{dust:.35,options:{map:null,alphaTest:0,metalness:.45,roughness:.42}})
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
  spot('jettison-bag',sackOf,bag,.24,.45,'A bag of rubbish','Empty food packets and other waste went out in this sack, and it lay here from the first photograph on.','Place measured on AS11-40-5872, 5915, 5927, 5929 and 5931. '+JOURNAL+'images11.html','photographed',bag.from)
  spot('sampler-ring',hoop,ring,.03,.35,'The ring Armstrong threw','This ring held open the bag for the first soil, and when Armstrong had thrown it away he said: “You can really throw things a long way up here.”','AS11-40-5864. His words, 109:36:08: https://apollo11.spacelog.org/page/04:13:34:54/. That it is this ring was found by a reader of the journal: https://flic.kr/photos/apollo4ever/54181731220','photographed',ring.from)
  spot('boom',rod,boom,.05,.5,'Part of the reflector’s handle','Once the mirror was aimed, this boom had done its work and was dropped.','AS11-40-5952. That it is the boom is our reading of the crew handbook: '+JOURNAL+'a11EASEPHandbkCrew.pdf','photographed',boom.from)
  spot('strip',band,ribbon,.02,.4,'A red and white strip','It lies in several photographs, and we found no word about what it was.','AS11-40-5946 to 5953','photographed',ribbon.from)
  spot('core-tube',probe,core,.6,.45,'A core tube','Aldrin drove it fifteen to twenty centimetres into the ground, and the blows left dents in the handle.','AS11-40-5963 and 5964. Two cores, six to eight inches deep: https://www.lpi.usra.edu/lunar/documents/NASA-SP-214.pdf. The dents: https://apollo11.spacelog.org/04:18:29:04/','photographed',core.from,core.until)
  stations.forEach((s,i)=>spot('stereo-camera-'+(i+1),stick,s,s.lying?.1:.6,.45,'The walking-stick camera',
    ['Pressed on the soil, this camera took pairs of pictures of a patch no wider than a hand.','Armstrong had put it down on a stone while the instruments were set up.','He took it along to the crater and stood it here while he photographed the rim.','Here it was put down for the last time that we can place. Its film went home, and the camera stayed on the Moon.'][i],
    s.seen+'. Seventeen pairs, 72 by 83 mm: https://an.rsl.wustl.edu/apollo/data/a11/stationLM/csp/docs/csp_psr.pdf',s.lying?'reconstructed':'photographed',s.from,s.until))

  let station=null
  const shown=[[sackOf,bag,{x:bag.x,z:bag.z,r:.27,top:.47}],[hoop,ring],[rod,boom],[band,ribbon],[probe,core,{x:core.x,z:core.z,r:.04,top:.88}]]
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
