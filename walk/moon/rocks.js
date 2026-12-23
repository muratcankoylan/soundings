// The stones as solid things. Near ones hide part of the ground and turn a
// bright and a dark side. Within two metres of the visitor their shadows are already in
// the soil; farther away each brings its own. A standing eye sees far land so low that it is made
// of what stands up on it. There thousands of small stones are drawn, each a few points
// wide, and between them lumps of soil.
import {RADIUS,dice,smooth} from './frame.js'
import {ball,formOf,lumpsOn,seedOf,stoneForm} from './stones.js'
import {soilCode,heightCode} from './regolith.js'
import {windowCode} from './field.js'
import {witnessCode,stayCode,YOURS} from './witness.js'
import {shadowCode} from './sun.js'

// What looks narrower than this is no point of the picture: metres for each metre that it is away.
const LEAST=.0021,SLIM=.0014
// Nobody has to see the smallest of all from as far off as they could be seen: they are common, and made up.
const LATER=2
// Where the shadow of a stone goes over from the composed ground (field.js, the fine window, which fades from 2.1 to 2.9 m) to one of
// its own. For a while there are both: the darker of the two stays.
const BESIDE=[2.,2.5]

// Measured from the outlines in 24 photographs: a shadow is a quarter longer than the height of its stone says, for it ends on the clods and
// not between them, and it is broader than the stone at its foot. In the distance one sees the sides of the clods and not the ground between
// them, so there it is as high as they are. All this only where it lies beside the stone: where it runs away behind it, none is seen over its top,
// and beyond forty metres five stones of seven show no shadow at all then ('unseen'). Where it goes over from the composed one it is no larger
// than that, or the dark had a grey ring round it.
const LONGER=1.27,BROADER=1.36
// The shadow of a small stone is as black as that of a large one, and as a hollow of the ground.
const BLACK='.985'
// The highest place of a stone is a corner, and what one sees of its height is less: this much was missing beside the photographs.
export const TALLER=1.12
// How light the soil is in the shade, for each part of sunlight. The same as on level ground in regolith.js (bounce), or a shadow that is laid by itself
// has another black than one that is composed there, and the dark side of a stone has a seam at its foot.
export const SHADE=.0096
const clodCode=`float aside(vec2 middle,vec3 eye,vec3 sun){vec2 a=middle-eye.xz;float off=length(a),far=smoothstep(12.,36.,off);return smoothstep(${BESIDE[1].toFixed(1)},5.,off)*(1.-smoothstep(mix(.82,.68,far),mix(.97,.88,far),-dot(a,sun.xz)/max(off*length(sun.xz),.001)))*(1.-smoothstep(.35,.7,sun.y));}
float unseen(vec2 middle,vec3 eye,vec3 sun){vec2 a=middle-eye.xz;float off=length(a);return smoothstep(20.,45.,off)*smoothstep(.6,.85,-dot(a,sun.xz)/max(off*length(sun.xz),.001))*(1.-smoothstep(.35,.7,sun.y));}
float clods(vec2 p,vec2 middle,vec3 eye,float wide){vec2 o=p-middle,a=middle-eye.xz;float off=length(a);return (.02+.045*min(wide,1.2))*(smoothstep(3.,12.,off)+1.3*smoothstep(20.,50.,off))*clamp(.5+dot(o,a)/off/max(length(o),.001)*.5,0.,1.);}`
// The ground has small relief that a flat piece of shadow does not follow. Seen from the eye it stays where it is, but
// whatever lies less than a hand in front of it does not hide it. The stone itself is drawn later.
const ONTOP='vec4 at0=viewMatrix*vec4(world,1.),at1=projectionMatrix*at0;at0.z+=min(.10+.012*length(at0.xyz),-.5*at0.z);vec4 at2=projectionMatrix*at0;gl_Position=vec4(at1.xy,at2.z/at2.w*at1.w,at1.w);'

// Light that only grazes a rough side falls on its grains and leaves the pits between them dark. The law of the soil (moonSoil) knows no
// grains, it goes from black to bright within a degree. Under a high Sun and under the Earth every side of a stone is grazed like that,
// and it had a net of hard black cracks. This is what grains that lean by up to seventeen degrees catch together.
export const sideCode=`
float moonSide(float toSun){return toSun>.3?toSun:pow(max(0.,toSun+.3),2.)/1.2;}`

// Rock is rough at every size. What an eye sees of a rough face are those sides of its bumps that look to the eye. With the Sun behind
// the eye they are lit, and looking toward the Sun they are the dark ones: there no stone in the photographs has a bright top,
// though the soil beside it is as bright as ever. ROUGH is how steep the bumps are that no point of the picture shows by itself.
const rockCode=`
const float ROUGH=.22;
float moonRock(vec3 n,vec3 sun,vec3 toEye,float sunny,float high,float g,float even){
  float l=length(n+ROUGH*toEye),s=(sunny+(ROUGH*dot(toEye,sun)-.03)*(1.-high))/l,e=(max(dot(n,toEye),0.)+ROUGH)/l;
  return s<=0.?0.:pow(2.*s/(s+e),.85)*pow(moonPhase(g),even);
}`
// The skin of broken rock: ledges, chips and pits. Heights from 0 to 1 over a square that repeats, how steep they are both ways, and
// how pale the stuff is. One side of the square is as long as a stone is wide.
const STEEP=2.6,HIGH=.13
export function rindMap(n=128){
  const roll=dice(4177),h=new Float32Array(n*n),pale=new Float32Array(n*n)
  const cells=(many,write)=>{
    const p=Array.from({length:many*many},()=>[roll(),roll(),roll(),roll()*2-1,roll()*2-1])
    for(let j=0,k=0;j<n;j++)for(let i=0;i<n;i++,k++){
      const x=i/n*many,y=j/n*many,a=Math.floor(x),b=Math.floor(y);let near=9,q=p[0],u=0,v=0
      for(let d=b-1;d<b+2;d++)for(let c=a-1;c<a+2;c++){
        const s=p[(d+many)%many*many+(c+many)%many],r=x-c-s[0],t=y-d-s[1],l=r*r+t*t
        if(l<near){near=l;q=s;u=r;v=t}
      }
      write(k,near,q,u,v)
    }
  }
  // Flat pieces, each with a height and a lean of its own: between two of them there is a step.
  for(const [many,share] of [[4,.46],[9,.30],[21,.16]])cells(many,(k,near,q,u,v)=>{h[k]+=share*(.25+.5*q[2]+.55*(q[3]*u+q[4]*v));if(many<21)pale[k]+=q[2]*.5})
  cells(15,(k,near,q)=>{const r=near/(.02+.16*q[2]);if(r<1&&q[3]>.1)h[k]-=.10*(1-r)})
  // A step is no wall: the edges are chipped off.
  const soft=(f,out=new Float32Array(n*n))=>{for(let j=0,k=0;j<n;j++)for(let i=0;i<n;i++,k++){const l=(i+n-1)%n,r=(i+1)%n,u=(j+n-1)%n*n,d=(j+1)%n*n,m=j*n;out[k]=(f[m+i]*4+2*(f[m+l]+f[m+r]+f[u+i]+f[d+i])+f[u+l]+f[u+r]+f[d+l]+f[d+r])/16}return out}
  const a=soft(h),out=new Uint8Array(n*n*4),byte=v=>Math.max(0,Math.min(255,Math.round(v*255)))
  for(let j=0,k=0;j<n;j++)for(let i=0;i<n;i++,k++){
    const x=(a[j*n+(i+1)%n]-a[j*n+(i+n-1)%n])*n/2,y=(a[(j+1)%n*n+i]-a[(j+n-1)%n*n+i])*n/2
    out[k*4]=byte(a[k]);out[k*4+1]=byte(.5+.5*x*HIGH/STEEP);out[k*4+2]=byte(.5+.5*y*HIGH/STEEP);out[k*4+3]=byte(pale[k])
  }
  return out
}

// Where a stone lies: on the soil as it is drawn, with its prints, small craters and crumbs (field.js). On the bare land it would hang a
// finger over a hollow, with a strip of light between its foot and its shadow. wide: of the stone, or nought for a bare point. h: the land there.
const seatCode=`
#ifdef FIELD
uniform sampler2D nearHeight,midHeight;uniform vec4 nearAt,midAt;uniform float nearDatum,midDatum;${windowCode}
#endif
float seat(vec2 p,float wide,float h){
  #ifdef FIELD
  vec2 m=(p-midAt.xy)/midAt.z,n=(p-nearAt.xy)/nearAt.z;
  vec2 held=windows(p,m,n);float mk=held.x,nk=wide>0.?held.y:0.;
  if(mk>0.&&nk<1.)h=mix(h,textureLod(midHeight,m+.5,0.).r+midDatum,mk);
  if(nk>0.){
    vec2 o=vec2(.3,-.3)*wide/nearAt.z;n+=.5;
    h=mix(h,.25*(textureLod(nearHeight,n+o.xx,0.).r+textureLod(nearHeight,n+o.xy,0.).r+textureLod(nearHeight,n+o.yx,0.).r+textureLod(nearHeight,n+o.yy,0.).r)+nearDatum,nk);
  }
  #endif
  return h;
}`

// What the ground is in the shade of a stone. 'dark': how much of the Sun it hides there. The darker of the two stays, the ground or
// this: where the land, Eagle or another stone hides the Sun already, no shadow lies on it, and none is blacker than the soil's own (regolith.js).
const shadeCode=`uniform float moonShare;
vec3 moonShade(float dark,vec3 toEye){
  float lit=moonSoil(moonSun.y,toEye.y,acos(clamp(dot(moonSun,toEye),-1.,1.)));
  vec3 c=sunLight*(${SHADE}*min(1.,4.*moonSun.y)+1.5*lit*(1.-dark));
  if(earthLight.g>0.)c+=earthLight*moonSoil(earth.y,max(toEye.y,.05),acos(clamp(dot(earth,toEye),-1.,1.)));
  return soil*c;
}
// How much of the Sun is hidden at one place of a shadow. at: along it, from the middle of the stone (0) to the end (1), and across.
// far: how many widths of the stone that is from its middle. row: whose outline it is (castMap). A shadow is the outline of the stone that
// throws it, drawn out over the ground, and the clods there fray it. The edge is as soft as the film, a point or two of the picture.
uniform sampler2D casts;
float moonCast(vec2 at,float far,float other,float row){
  float x=max(at.x,0.),y=at.y*(mix(1.36,1.,smoothstep(.15,.5,far))+.06*sin(far*6.1+other*4.+1.9*sin(far*2.7+other))+.035*sin(far*17.+other*7.+2.3*sin(far*4.9)))+.10*sin(other*3.)*x+.045*sin(far*4.3+other+1.3*sin(far*1.9))+.025*sin(far*13.+other*2.+2.*sin(far*3.7+other));
  float high=textureLod(casts,vec2(y*.5+.5,row),0.).r*(1.-.06*smoothstep(0.,1.,sin(y*9.3+other*2.3)));
  float soft=min(.4,.03+1.2*fwidth(at.y)),end=min(.15,.02+1.2*fwidth(at.x));
  // Where it is thinner than a point of the picture, the clods before it hide more and more of it.
  return (1.-smoothstep(1.-soft,1.+soft,abs(y)))*(1.-smoothstep(high-end,high+end,x))*(1.-.25*x*smoothstep(.3,1.5,fwidth(at.y)));
}`

// All thirty-two forms of stones.js in one picture for the graphics card. A row holds the points of one of them. The first twelve are a
// lump, the first 42 the same lump a little finer, and so on up to 642: walking up to a stone one sees more of it and never another one.
// After them come nine that a far one is made of: five in the soil, and above them four, one of which is its highest place.
// The lower half of the picture says where the surface looks there.
export const FORMS=32
const POINTS=642,SOLE=[0,1,2,3,4].map(k=>k*Math.PI*.4),RING=[0,1,2,3].map(k=>(k+.4)*Math.PI/2)
const chunky=[0,5,1, 1,5,6, 1,6,2, 2,6,7, 2,7,3, 3,7,4, 4,7,8, 4,8,0, 0,8,5, 5,8,6, 6,8,7]
export function formMap(detail=3){
  const wide=POINTS+9,out=new Float32Array(wide*FORMS*2*4)
  for(let f=0;f<FORMS;f++){
    const {points,smooth:ways,on}=stoneForm(seedOf(f),detail),put=(k,p,n)=>{out.set(p,(f*wide+k)*4);out.set(n,((f+FORMS)*wide+k)*4)}
    points.forEach((p,k)=>put(k,p,ways[k]))
    const far=[...SOLE.map(a=>{const [x,,z]=on(Math.cos(a),0,Math.sin(a));return [x,-.3,z]}),...RING.map(a=>on(.68*Math.cos(a),.73,.68*Math.sin(a)))]
    const top=points.reduce((a,p)=>p[1]>a[1]?p:a),near=[5,6,7,8].reduce((a,k)=>Math.hypot(far[k][0]-top[0],far[k][2]-top[2])<Math.hypot(far[a][0]-top[0],far[a][2]-top[2])?k:a);far[near]=top
    const sum=far.map(()=>[0,0,0])
    for(let i=0;i<chunky.length;i+=3){
      const t=chunky.slice(i,i+3),[a,b,c]=t.map(k=>far[k]),u=b.map((v,j)=>v-a[j]),v=c.map((w,j)=>w-a[j])
      const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];for(const k of t)n.forEach((w,j)=>{sum[k][j]+=w})
    }
    far.forEach((q,k)=>{const l=Math.hypot(...sum[k])||1;put(POINTS+k,q,sum[k].map(v=>v/l))})
  }
  return {data:out,wide,high:FORMS*2}
}

// What the Sun sees of each form from sixteen sides: how high it stands in sixteen columns from one edge to the other. The upper seven tenths
// of it, for the rest stands in the soil. map: what formMap gives.
export const TURNS=16
const COLUMNS=16
export function castMap({data,wide},detail=3){
  const out=new Uint8Array(COLUMNS*FORMS*TURNS),many=[12,42,162,642][detail]
  for(let f=0;f<FORMS;f++)for(let t=0;t<TURNS;t++){
    const c=Math.cos(t/TURNS*Math.PI*2),s=Math.sin(t/TURNS*Math.PI*2),top=new Float32Array(COLUMNS)
    for(let k=0;k<many;k++){
      const o=(f*wide+k)*4,i=Math.floor((data[o]*c+data[o+2]*s+.5)*COLUMNS-.5),h=(data[o+1]+.2)/.7
      if(i>=0&&i<COLUMNS)top[i]=Math.max(top[i],h)
      if(i>=-1&&i<COLUMNS-1)top[i+1]=Math.max(top[i+1],h)
    }
    const most=Math.max(...top);top.forEach((h,i)=>{out[(f*TURNS+t)*COLUMNS+i]=Math.round(255*h/most)})
  }
  return out
}

const shape=(T,points,ways,index)=>{
  const g=new T.InstancedBufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3));g.setAttribute('normal',new T.Float32BufferAttribute(ways.flat(),3));g.setIndex(index)
  return g
}
// Its points come from the picture of the forms: here stand only their numbers.
const numbered=(T,first,count,index)=>shape(T,Array.from({length:count},(_,k)=>[first+k,0,0]),Array(count).fill([0,1,0]),index)
const chunk=T=>numbered(T,POINTS,9,chunky)
// And its shadow, in two pieces. It is drawn before any stone: lying nearer to the eye than the ground, it
// would lie across the stone too, and looking away from the Sun one would see each of them with a black hat.
const shade=T=>shape(T,[0,.54,1.08].flatMap(x=>[[x,-2,1.4],[x,-2,-1.4]]),Array(6).fill([0,1,0]),[0,2,1,1,2,3,2,4,3,3,4,5])
// Sixteen lumps, and two sides of each. The shader puts the corners in their places.
const lumps=T=>{
  const all=Array.from({length:16},(_,k)=>k)
  return shape(T,all.flatMap(k=>[0,1,2,3].map(c=>[k,c,0])),all.flatMap(()=>Array(4).fill([0,1,0])),all.flatMap(k=>[0,1].flatMap(c=>[k*4+3,k*4+c+1,k*4+c])))
}
// Many things of one shape in one piece of work for the graphics card. They are kept in the order of
// the direction in which they lie, and only those in front of the camera are drawn.
const PARTS=64
// None lies nearer than 'nearest' metres: whoever looks down before his feet sees none of them.
function createCrowd({T,pieces,names,most,nearest=0}){
  const each=names.length*4,data=new Float32Array(most*2*each),buffer=new T.InstancedInterleavedBuffer(data,each)
  buffer.setUsage(T.DynamicDrawUsage)
  const start=new Int32Array(PARTS*2+1),part=new Uint8Array(most),side=new T.Vector3()
  let count=0,atX=0,atZ=0,floor=-Infinity,close=nearest,half=0,foot=-Infinity
  const first=new Map()
  // The card's memory is read from where the first one in the picture lies.
  const from=(geometry,k)=>{
    if(k===first.get(geometry))return
    first.set(geometry,k);names.forEach((name,i)=>geometry.setAttribute(name,new T.InterleavedBufferAttribute(buffer,4,start[k]*each+i*4)))
  }
  const look=geometry=>(renderer,scene,camera)=>{
    const m=camera.matrixWorld.elements,middle=Math.atan2(-m[8],m[10])
    let low=Infinity,high=-Infinity,top=-1,along=1,down=0
    for(let i=0;i<8;i++){
      // The four corners, and the middles of the edges: one of them looks down most.
      side.set(i>3?(i>5?i*2-13:0):i&1?1:-1,i>3?(i>5?0:i*2-9):i&2?1:-1,.5).applyMatrix4(camera.projectionMatrixInverse).transformDirection(camera.matrixWorld)
      down=Math.min(down,side.y);if(i>3)continue
      const turn=Math.atan2(side.x,-side.z)-middle,a=Math.atan2(Math.sin(turn),Math.cos(turn))
      low=Math.min(low,a);high=Math.max(high,a);top=Math.max(top,side.y);along=Math.min(along,Math.cos(a)*Math.hypot(side.x,side.z))
    }
    if(top<0&&(m[13]-floor)*Math.sqrt(1/top**2-1)<nearest){geometry.instanceCount=0;return}
    // Looking so far down or up that the picture reaches behind the visitor, or from somewhere else, it may be any of them.
    // Seen from a step beside the place where they were put in order, a near one lies in another direction.
    // How near one can be that is still in the picture: not nearer than the lower edge of it meets the ground.
    const moved=Math.hypot(m[12]-atX,m[14]-atZ),edge=down<0?Math.max(0,m[13]-foot)*Math.sqrt(1/down**2-1):1e3
    const all=along<.1||moved>1.5,slack=.12+half+Math.asin(Math.min(1,moved/Math.max(.01,close-moved,Math.min(edge,1e3))))
    const a=(middle+low-slack)/(Math.PI*2)+1,b=(middle+high+slack)/(Math.PI*2)+1
    const k=all?0:(Math.floor(a*PARTS)+PARTS)%PARTS,n=all?PARTS:Math.min(PARTS,Math.ceil(b*PARTS)-Math.floor(a*PARTS))
    from(geometry,k);geometry.instanceCount=start[k+n]-start[k]
  }
  const meshes=pieces.map(([geometry,material])=>{const mesh=new T.Mesh(geometry,material);mesh.frustumCulled=false;mesh.onBeforeRender=look(geometry);return mesh})
  return {
    meshes,get count(){return count},
    // level: no ground round about lies lower. y: what stands up at the visitor's feet is not higher.
    fill(list,x,z,write,level=-Infinity,y=Infinity){
      count=Math.min(most,list.length);atX=x;atZ=z;floor=level;foot=y;start.fill(0);close=nearest||1e3;half=0
      for(let i=0;i<count;i++){
        const s=list[i],k=Math.floor((Math.atan2(s.x-x,z-s.z)/(Math.PI*2)+1)*PARTS)%PARTS;part[i]=k;start[k+1]++
        if(!nearest){const off=Math.hypot(s.x-x,s.z-z);close=Math.min(close,off);half=Math.max(half,Math.asin(Math.min(1,.7*s.d/Math.max(off,.01))))}
      }
      for(let k=0;k<PARTS;k++)start[k+1]+=start[k]
      const next=start.slice(0,PARTS)
      for(let i=0;i<count;i++)write(list[i],data,next[part[i]]++*each)
      // Once round and once more, so that every view is one piece.
      data.copyWithin(count*each,0,count*each)
      for(let k=1;k<=PARTS;k++)start[PARTS+k]=start[k]+count
      buffer.clearUpdateRanges();buffer.addUpdateRange(0,count*2*each);buffer.needsUpdate=true;first.clear()
      for(const [geometry] of pieces){from(geometry,0);geometry.instanceCount=count}
    },
    dispose(){for(const p of pieces)for(const thing of p)thing.dispose()}
  }
}

export function createRocks({T,ground,stones,regolith,sun,quality='high'}){
  const group=new T.Group();group.name='stones'
  // At low nothing smooths the edges, and what is hardly wider than a point would crackle as one walks.
  const scale=quality==='high'?1:quality==='medium'?.75:.5,rough=quality==='low'?1.6:1,u=regolith.uniforms
  const RIND=quality==='low'?64:128,rind=new T.DataTexture(rindMap(RIND),RIND,RIND,T.RGBAFormat,T.UnsignedByteType)
  rind.wrapS=rind.wrapT=T.RepeatWrapping;rind.magFilter=T.LinearFilter;rind.minFilter=T.LinearMipmapLinearFilter;rind.generateMipmaps=true;rind.anisotropy=quality==='low'?1:4;rind.needsUpdate=true
  const fine=quality==='low'?2:3,map=formMap(fine),forms=new T.DataTexture(map.data,map.wide,map.high,T.RGBAFormat,T.FloatType);forms.needsUpdate=true
  const casts=new T.DataTexture(castMap(map,fine),COLUMNS,FORMS*TURNS,T.RedFormat,T.UnsignedByteType);casts.magFilter=casts.minFilter=T.LinearFilter;casts.needsUpdate=true
  const uniforms={...sun.uniforms,forms:{value:forms},casts:{value:casts},moonNear:u.moonNear,moonWide:u.moonWide,moonFar:u.moonFar,eye:u.eye,soil:u.soil,sunLight:u.sunLight,earth:u.earth,earthLight:u.earthLight,seenGround:u.seenGround,seenHow:u.seenHow,seenLaid:u.seenLaid,rind:{value:rind}}
  const seen=u.nearHeight?{nearHeight:u.nearHeight,midHeight:u.midHeight,nearAt:u.nearAt,midAt:u.midAt,nearDatum:u.nearDatum,midDatum:u.midDatum}:{},FIELD=u.nearHeight?{FIELD:1}:{}
  Object.assign(uniforms,seen)
  // Three kinds of the same stuff: a stone with faces of its own, a far one that gets its shape as it is
  // drawn and lays its shadow behind itself, and a square of soil with sixteen lumps.
  const BLOCK=quality==='high'?24:quality==='medium'?16:12
  const make=(kind,more={})=>new T.ShaderMaterial({
    uniforms,defines:{SEARCH:4,TAPS:quality==='low'?4:8,STEP:(.64/BLOCK).toFixed(6),...(kind?{AWAY:1,[kind]:1}:{}),...FIELD},
    ...more,
    vertexShader:`attribute vec4 place,look,more;uniform vec3 moonSun,eye;uniform float moonSunTangent;uniform highp sampler2D forms;varying vec3 world,face,skin;varying float tone,foot,above,dark,soft,cut;
      ${heightCode}${seatCode}${stayCode}${clodCode}
      vec3 luck(vec3 p){return fract(sin(vec3(dot(p,vec3(12.99,78.23,37.72)),dot(p,vec3(39.35,11.14,83.16)),dot(p,vec3(73.16,52.24,9.15))))*4375.85);}
      #ifdef AWAY
      // Far away the corners of the ground stand metres apart, and it is flat between them (regolith.js).
      // What lies there has to lie on that, or it sinks in or hangs in the air.
      float corner(vec2 p){return moonShape(p).x;}
      float lies(vec2 p,float wide){
        float off=max(abs(p.x-eye.x),abs(p.y-eye.z)),n=STEP*exp2(max(0.,ceil(log2(off/1.76))));vec2 q=p/n,i=floor(q),f=q-i;i*=n;
        return off<16.?seat(p,wide,corner(p)):mix(mix(corner(i),corner(i+vec2(n,0.)),f.x),mix(corner(i+vec2(0.,n)),corner(i+n),f.x),f.y);
      }
      #endif
      void main(){
        vec2 way=normalize(moonSun.xz);float grown=1.;dark=0.;soft=0.;cut=0.;skin=vec3(0.);
        #ifdef SOIL
        // place: a corner of the square, its side, and the widest lump. look: how many of the lumps there are,
        // and between which distances. position: which lump, and which of its four corners.
        vec2 square=vec2(mod(position.x,4.),floor(position.x*.25));vec3 r=luck(vec3(place.xy+square*7.31,1.)),q=luck(vec3(place.xy-square*5.17,2.));
        vec2 at=place.xy+(square+r.xy)*place.z*.25;float wide=place.w*inversesqrt(1.+q.x*7.),off=distance(eye.xz,at);
        // Few are wide and most are narrow. Coming nearer or farther, they rise one after the other over a long way.
        float share=look.x*smoothstep(look.y,look.y*2.4,off)*(1.-smoothstep(look.z*.4,look.z,off));
        grown=stays(at,0.)*clamp((share-r.z)*7.,0.,1.)*smoothstep(${SLIM*rough},${SLIM*rough}*1.5,wide/off);
        // Each has three sides, and the one that looks away from the eye is never seen. So only two are drawn, those
        // beside the corner that is nearest to it.
        float top=step(2.5,position.y),turn=q.z*6.2832,corner=mod(floor((atan(eye.z-at.y,eye.x-at.x)-turn)/2.0944+.5)+position.y+2.,3.);
        float high=wide*(.09+q.y*q.y*.30)*grown,a=turn+corner*2.0944;float hid=unseen(at,eye,moonSun);vec2 there=vec2(cos(a),sin(a));
        vec3 s=luck(vec3(position.x,mix(corner,3.,top),q.x));float s0=fract(q.x*7.7+q.y*3.1);
        vec3 p=mix(vec3(there.x,0.,there.y)*wide*(.45+.35*s.x),vec3((s.x-.5)*wide*.4,high*1.3,(s.y-.5)*wide*.4),top);
        // The side that looks away from the Sun runs out into its own shadow: far land is full of dark dashes, and not of dots.
        p.xz-=way*(1.-top)*max(0.,-dot(there,way))*min(1.5*high/max(moonSunTangent,.1),1.2*wide)*(1.-hid);
        face=normalize(mix(vec3(there.x,mix(1.9,.75,q.y),there.y),vec3((s.y-.5)*.8,1.,(s.z-.5)*.8),top));
        // What is hardly higher than a line of the picture has soft light on it: the lens lays it over the rest. With the Sun behind
        // the visitor a clod hides its own dark side.
        face=normalize(mix(vec3(0.,1.,0.),face,mix(.6,1.,smoothstep(.0007,.0022,high/off))*(1.-.6*hid)));
        vec4 land=moonShape(at);above=moonSunTangent-land.y;skin=vec3(-land.z,1.,-land.w);tone=.92+.18*s0*s0;foot=.5;soft=1.;cut=smoothstep(.05,.2,fract(s0*5.3+q.y));
        world=vec3(at.x,lies(at,0.)-high*.3+dot(land.zw,p.xz),at.y)+p;
        if(grown<=0.){gl_Position=vec4(0.,0.,2.,1.);return;}
        #else
        // place: middle and turn. look: width, share across, height, and the number of its form with a quarter of its brightness behind the
        // point, and thirty-two for each step of its turn before the Sun. more: how high up the shadow of the land reaches, from the middle; how long and wide its own is; how high the ground lies.
        float c=cos(place.w),s=sin(place.w),own=abs(look.w),form=mod(floor(own),${FORMS}.),lift=0.;tone=fract(own)*4.;
        // It comes out of the ground as one walks up to it.
        float off=distance(eye.xz,place.xz),least=look.w<0.?${(LEAST*rough*LATER).toFixed(5)}:${(LEAST*rough).toFixed(5)};grown=stays(place.xz,place.w>${(YOURS-1).toFixed(1)}?1.:look.x)*smoothstep(least,least*1.4,look.x/off);if(grown<=0.){gl_Position=vec4(0.,0.,2.,1.);return;}
        #ifdef AWAY
        // A stone two points wide has no black side: the lens lays light and shade over each other.
        soft=.7*(1.-smoothstep(.002,.007,look.x/off));
        if(position.y<-1.){
          // The shadow, along the ground. Where the land hides the Sun, there is no light left to take away.
          float beside=aside(place.xz,eye,moonSun),reach=more.y*mix(1.,${LONGER},beside);vec2 at=place.xz-way*position.x*reach*grown+vec2(way.y,-way.x)*position.z*more.z*.5*mix(1.,${BROADER},beside);bool thrown=more.y*grown>0.&&stays(place.xz,place.w>${(YOURS-1).toFixed(1)}?1.:0.)>.5;
          tone=position.x;foot=position.z;cut=place.w;soft=position.x*reach/look.x;skin.x=(form*${TURNS}.+floor(own/${FORMS}.)+.5)/${FORMS*TURNS}.;
          dark=thrown?max(.001,${BLACK}*smoothstep(${BESIDE[0].toFixed(1)},${BESIDE[1].toFixed(1)},off))*(1.-.8*unseen(place.xz,eye,moonSun)):0.;
          world=vec3(at.x,thrown?lies(at,look.x)+.012+beside*clods(at,place.xz-way*position.x*reach*grown,eye,look.x):-9.,at.y);face=vec3(0.,1.,0.);above=1.;
        }else{
          lift=lies(place.xz,look.x)-more.w;
        #else
          lift=seat(place.xz,look.x,more.w)-more.w;dark=smoothstep(.2,.6,look.x);
        #endif
        ivec2 at=ivec2(position.x+.5,form+.5);vec3 q=texelFetch(forms,at,0).xyz,n=texelFetch(forms,at+ivec2(0,${FORMS}),0).xyz;
        // No two are alike: each has humps and hollows of its own.
        vec3 w=luck(place.xwz)*6.283;const mat3 waves=mat3(5.1,3.7,-4.3,-3.9,6.2,5.3,8.7,-5.5,7.1);
        vec3 t=q*waves+w,hump=vec3(.024,.018,.012);
        // They come on top of its width, and soil at its foot does too: so it begins a little narrower.
        q+=normalize(q)*dot(sin(t),hump);t=waves*(cos(t)*hump);n=normalize(n-t+n*dot(t,n));
        vec3 size=vec3(look.x*.95,look.z,look.x*look.y*.95),p=q*size;n=normalize(n/size);
        p=vec3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c);face=vec3(n.x*c+n.z*s,n.y,-n.x*s+n.z*c);
        // How high above the soil, as a share of the whole stone. Soil lies against its foot all round, and most of it in the lee, where
        // no light goes: so its dark side runs in a hollow curve into its shadow, and both are one.
        float high=look.z*.5+place.y-more.w,up=p.y+place.y-more.w,low=1.-clamp(up/high,0.,1.);vec2 out1=p.xz/max(length(p.xz),1e-4);foot=1.-low;
        p.xz-=way*low*low*low*max(0.,-dot(out1,way))*min(.5*high,.18*look.x)*(1.-.5*smoothstep(.3,.8,look.x))*(1.-smoothstep(.35,.7,moonSun.y));
        p.y+=${(TALLER-1).toFixed(2)}*max(0.,up);
        #ifndef AWAY
        soft=up/look.x;
        // What lies there on the sunny side looks up like any other soil.
        face=normalize(face+vec3(0.,(1.-smoothstep(-.01,.05,soft))*(1.1-face.y)*(1.-.6*dark)*smoothstep(-.1,.4,dot(face.xz,way)/(length(face.xz)+.001)),0.));
        #endif
        // A stone that lies in the shadow of a hill or of a crater wall is dark as high up as the shadow
        // reaches. What stands higher is in the light.
        above=p.y-more.x-dot(p.xz,way)*moonSunTangent;p.y-=(1.-grown)*look.z;world=p+place.xyz+vec3(0.,lift,0.);
        #ifndef AWAY
        skin=p/look.x+w.zxy;
        #endif
        #ifdef AWAY
        }
        #endif
        #endif
        world.y-=dot(world.xz,world.xz)/${(RADIUS*2).toFixed(1)};
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
        #ifdef FAR
        if(dark>0.){${ONTOP}}
        #endif
      }`,
    fragmentShader:`uniform vec3 eye,moonSun,soil,sunLight,earth,earthLight;uniform sampler2D rind;varying vec3 world,face,skin;varying float tone,foot,above,dark,soft,cut;
      ${shadowCode}${soilCode}${sideCode}${rockCode}${witnessCode}
      #ifdef AWAY
      ${shadeCode}
      #endif
      void main(){
        #ifdef AWAY
        if(dark>0.){
          float hid=dark*moonCast(vec2(tone,foot),soft,cut,skin.x);if(moonShare<=0.||hid<.02)discard;
          gl_FragColor=vec4(moonShade(hid,normalize(eye-world)),1.);return;
        }
        #endif
        vec3 n=normalize(face),toEye=eye-world;float off=length(toEye),open=1.;toEye/=off;
        vec3 flatly=normalize(cross(dFdx(world),dFdy(world)));flatly*=dot(flatly,toEye)<0.?-1.:1.;
        #ifdef AWAY
        // A stone has flat faces, a lump of soil has none.
        n=normalize(mix(n,flatly,mix(.7,.5,soft)));vec3 m=n;
        #else
        // Its faces are as small as the chips of a stone when one sees it from a few steps away. Close to it they are not.
        vec3 dx=dFdx(skin),dy=dFdy(skin);float points=1./max(length(dx)+length(dy),.0001);n=normalize(mix(n,flatly,mix(.25,.45,smoothstep(20.,60.,points))*mix(1.,.22,smoothstep(120.,300.,points))));
        // The broken skin is laid on from the side that a face looks to, twice: once as wide as the stone, once four times finer.
        vec3 a=abs(n);float top=step(max(a.x,a.z),a.y),side=step(a.z,a.x);
        #define seen2(v) mix(mix(v.xy,v.zy,side),v.xz,top)
        vec2 at=seen2(skin),gx=seen2(dx),gy=seen2(dy);
        vec4 r=textureGrad(rind,at,gx,gy),q=textureGrad(rind,at*4.3+.37,gx*4.3,gy*4.3);
        vec2 s=((r.yz-.5)*.65+(q.yz-.5)*.75)*${STEEP.toFixed(1)}*mix(.5,1.,smoothstep(20.,70.,points));
        // On top there is dust in the pits.
        float dusty=smoothstep(.45,.9,n.y)*(.75-.25*dark);s*=1.-.6*dusty;
        vec3 m=normalize(n-mix(mix(vec3(s,0.),vec3(0.,s.yx),side),vec3(s.x,0.,s.y),top));
        // What stands up in it throws its own small shadows, the longer the lower the light comes over the face.
        float up=dot(n,moonSun);vec3 along=moonSun-n*up;float l=max(length(along),.05);vec2 go=seen2(along)/l;
        // What throws them from farther off is as broad as it is far: single grains would lie as long hairs over the stone.
        float finest=log2(${RIND.toFixed(1)}*max(length(gx),length(gy))+.001);
        for(int i=0;i<3;i++){float k=i==0?.03:i==1?.075:.18;open=min(open,1.-smoothstep(.0,.35,${(HIGH*.8).toFixed(3)}*(textureLod(rind,at+go*k,max(finest,log2(${RIND.toFixed(1)}*.55*k))).x-r.x)/k-up/l));}
        open=mix(open,1.,.7*dusty);
        #endif
        // Bare rock is a little brighter than the dust, and dust lies on top of it: less on a block ('dark' says how large it is).
        #ifdef SOIL
        vec3 stuff=soil*tone;
        #else
        vec3 stuff=soil*tone*mix(mix(1.10,1.22,smoothstep(20.,45.,off)),.92+.10*dark,smoothstep(.45,.9,n.y))*(1.-.12*smoothstep(20.,45.,off)*smoothstep(1.8,2.3,acos(clamp(dot(moonSun,toEye),-1.,1.))));
        #endif
        #ifndef AWAY
        // Pale and dark pieces in it: it is mottled where the Sun behind the visitor leaves no shade.
        stuff*=.92+.11*r.w+.09*q.w;
        // Soil lies against its foot, higher here and lower there, and is as bright as any other.
        float bank=1.-smoothstep(.0,.07,soft-.10*r.x+.02);stuff=mix(stuff,soil*1.02,bank);m=normalize(mix(m,normalize(vec3(n.x*.25,1.,n.z*.25)),bank*.75*step(0.,up)));
        #endif
        float sunlit=smoothstep(-.02,.02,above),far=smoothstep(8.,36.,off);
        float g=acos(clamp(dot(moonSun,toEye),-1.,1.)),high=smoothstep(.4,.9,moonSun.y),sunny=dot(m,moonSun);sunny=mix(sunny,moonSide(sunny),high);
        open=mix(1.,open,(1.-.8*high)*smoothstep(.55,1.5,g));
        #ifndef AWAY
        // The dark side of a stone is black all over. No chip on it catches the light.
        open*=mix(smoothstep(-.10,.05,min(up,dot(normalize(face),moonSun)+.07)),1.,high);
        #endif
        float lit=sunny>0.&&sunlit>0.?sunlit*open*moonEclipse(world,n,moonSun):0.;
        // Its dark side sees its own shadow before it. At the foot it is as black as that, and higher up it looks over it to the lit soil.
        #ifdef SOIL
        float bounce=mix(.0075,.024,far);
        #else
        float bounce=${(SHADE/2.6).toFixed(5)}*mix(1.,2.,foot);
        #ifdef AWAY
        bounce+=.012*soft*far;
        #endif
        #endif
        bounce+=.0012*max(0.,-dot(n.xz,normalize(moonSun.xz)))+.0012*max(0.,-n.y);
        // Whoever looks toward the Sun sees that side of a stone that looks at its own shadow.
        bounce*=mix(.85,1.,smoothstep(.7,1.5,g));
        // Under a high light the ground is bright all round a stone and close up to it.
        bounce=mix(bounce,.012+.0095*max(0.,-n.y),high);
        // With the Sun on the horizon little of the ground is lit, and it lights nothing.
        float low=min(1.,4.2*moonSun.y);bounce*=mix(low,low*low,far);
        // In the shadow of the land everything is as dark as the soil there: whoever looks into the great crater sees no stone in the black.
        bounce=mix(${(SHADE/2.6).toFixed(5)}*min(1.,4.*moonSun.y)*(.96+.08*n.y),bounce,sunlit);
        // Far soil shows the eye the sides of its clods and not how flat it lies. So does whatever lies on it.
        // Dust throws light back to where it came from, bare rock throws it more evenly to all sides: a clod full of chips is bright from the side
        // and looks like the rest with the Sun behind the visitor. Beyond fifty metres the lens lays several of them over each other, and few look pale.
        #ifdef SOIL
        float glow=moonSoil(sunny,max(dot(n,toEye),mix(.05,.35,far)),g)*mix(1.,.77*pow(moonPhase(g),-1.05),cut*(1.-high)*(1.-smoothstep(1.7,2.15,g))*(1.-.7*smoothstep(45.,80.,off)));
        // None is much paler than the soil that it lies on, or a wall of a crater that looks to the Sun is full of white dots.
        vec3 slope=normalize(skin);float full=dot(slope,moonSun);glow=min(glow,mix(mix(1.16,.95,smoothstep(.28,.42,full)),2.,high)*moonSoil(full,max(dot(slope,toEye),.05),g));
        #else
        float glow=moonRock(m,moonSun,toEye,sunny,high,g,mix(.24,.72,smoothstep(1.75,2.3,g)))*(1.+.13*(1.-high)*(1.-smoothstep(6.,18.,off))*(1.-smoothstep(1.6,2.1,g)));
        #ifndef AWAY
        glow=mix(glow,moonSoil(sunny,max(dot(m,toEye),.05),g),bank);
        #endif
        #endif
        vec3 c=sunLight*(glow*lit+bounce*2.6);
        if(earthLight.g>0.)c+=earthLight*(moonSoil(moonSide(dot(m,earth)),max(dot(m,toEye),.05),acos(clamp(dot(earth,toEye),-1.,1.)))+.03);
        gl_FragColor=witness(stuff*c,world);
        #ifdef AWAY
        gl_FragColor.a=1.;
        #endif
      }`
  })
  const material=make(null)
  // How many points it gets depends on how large it looks. 'from' is its width for each metre that it is away.
  const levels=[{detail:3,from:quality==='low'?9:.066,most:60},{detail:2,from:quality==='low'?.022:.019,most:Math.round(3000*scale)},{detail:1,from:quality==='low'?.0115:.0128,most:Math.round(3000*scale)}]
  const batches=levels.map(({detail,most})=>{
    const {points,faces}=ball(detail),crowd=createCrowd({T,pieces:[[numbered(T,0,points.length,faces.flat()),material]],names:['place','look','more'],most});group.add(...crowd.meshes)
    return {most,crowd,list:[]}
  })
  // A shadow is laid over the picture, and of the two the darker stays.
  const over={depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4,side:T.DoubleSide,blending:T.CustomBlending,blendEquation:T.MinEquation,blendSrc:T.OneFactor,blendDst:T.OneFactor}
  const crowd=createCrowd({T,pieces:[[shade(T),make('FAR',over)],[chunk(T),make('FAR')]],names:['place','look','more'],most:Math.round(13000*scale)})
  const cover=createCrowd({T,pieces:[[lumps(T),make('SOIL')]],names:['place','look'],most:Math.round(10000*scale),nearest:14})
  group.add(...crowd.meshes,...cover.meshes)
  // The shadow behind each stone that stands beyond the composed ground.
  const strip=new T.InstancedBufferGeometry(),many=1800
  // Eight pieces each, so that it lies on the ground and does not hang over a hollow.
  const parts=Array.from({length:9},(_,i)=>i),steps=parts.slice(1).map(i=>i*2)
  strip.setAttribute('position',new T.Float32BufferAttribute(parts.flatMap(i=>[i/8,0,-1,i/8,0,1]),3));strip.setIndex(steps.flatMap(i=>[i-2,i+1,i,i-2,i-1,i+1]))
  const from=new T.InstancedBufferAttribute(new Float32Array(many*3),3),size=new T.InstancedBufferAttribute(new Float32Array(many*2),2)
  from.setUsage(T.DynamicDrawUsage);size.setUsage(T.DynamicDrawUsage)
  strip.setAttribute('from',from);strip.setAttribute('size',size);strip.instanceCount=0
  const dark=new T.ShaderMaterial({
    uniforms:{...sun.uniforms,...seen,casts:{value:casts},eye:u.eye,moonNear:u.moonNear,moonWide:u.moonWide,moonFar:u.moonFar,soil:u.soil,sunLight:u.sunLight,earth:u.earth,earthLight:u.earthLight,seenGround:u.seenGround,seenHow:u.seenHow,seenLaid:u.seenLaid},defines:FIELD,
    ...over,
    vertexShader:`attribute vec3 from;attribute vec2 size;uniform vec3 moonSun,eye;varying vec4 at;varying float near,row;varying vec3 world;
      ${heightCode}${seatCode}${stayCode}${clodCode}
      void main(){
        vec2 way=-normalize(moonSun.xz),side=vec2(-way.y,way.x),q=vec2(position.x*1.08,position.z*1.4);
        float beside=aside(from.xy,eye,moonSun),reach=from.z*mix(1.,${LONGER},beside),wide=size.x*mix(1.,${BROADER},beside);row=size.y;vec2 p=from.xy+way*q.x*reach+side*q.y*wide*.5;
        // A stone close to the visitor throws its shadow in the composed ground.
        float off=distance(eye.xz,from.xy);near=stays(from.xy,0.)*smoothstep(${BESIDE[0].toFixed(1)},${BESIDE[1].toFixed(1)},off)*${BLACK}*(1.-.8*unseen(from.xy,eye,moonSun));
        at=vec4(q,q.x*reach/size.x,fract(from.x*7.3+from.y*3.1)*6.283);world=vec3(p.x,seat(p,size.x,moonShape(p).x)+.006+min(.006,size.x*.05)+beside*clods(p,from.xy+way*q.x*reach,eye,size.x)-dot(p,p)/${(RADIUS*2).toFixed(1)},p.y);
        ${ONTOP}
      }`,
    fragmentShader:`uniform vec3 eye,moonSun,soil,sunLight,earth,earthLight;varying vec4 at;varying float near,row;varying vec3 world;${soilCode}${shadeCode}
      void main(){
        if(moonShare<=0.)discard;
        float dark=near*moonCast(at.xy,at.z,at.w,row);if(dark<.02)discard;
        gl_FragColor=vec4(moonShade(dark,normalize(eye-world)),1.);
      }`
  })
  const strips=new T.Mesh(strip,dark);strips.frustumCulled=false;group.add(strips)
  // First the ground, then the shadows on it, then the stones. A stone drawn before its own
  // shadow has a black bar across its foot, seen from the side of the Sun.
  for(const m of group.children)m.renderOrder=m===strips||m===crowd.meshes[0]?1:2
  // How the land and the Sun meet at a stone. It does not depend on where the visitor stands, so it is kept,
  // and found again when the Sun has moved a tenth of a degree: not for all of them at the same moment.
  let sunAt=null
  function meet(s){
    const t=sun.tangent,h=Math.hypot(sunAt.x,sunAt.z),a=sunAt.x/h,b=sunAt.z/h,y=s.y??=ground.height(s.x,s.z)
    // The shadow of the land: how high above the foot of the stone it passes. The land begins where the stone ends,
    // or its own foot would lie in the shade.
    let up=-1e5
    if(t<1.2){
      const over=r=>{up=Math.max(up,ground.height(s.x+a*r,s.z+b*r)-y-r*t)}
      // In a crater less than a step wide the rim is near.
      if(s.d<.13)over(.08);if(s.d<.26)over(.16)
      for(let r=Math.max(.3,s.d*.6);r<120;r*=1.22)over(r)
    }
    // Its own shadow ends where the line from the Sun over the stone meets the ground: sooner on
    // rising land than on a level, later on land that falls away.
    const high=s.d*s.tall*(1-s.sunk)*TALLER,step=high/t/4
    let long=0,over=high
    if(s.d<.09)long=high/Math.max(t*.6,t+(ground.height(s.x-a*.25,s.z-b*.25)-y)*4)
    else for(let i=1;i<13&&over>0;i++){
      const next=y+high-i*step*t-ground.height(s.x-a*i*step,s.z-b*i*step)
      long=(next>0?i:i-1+over/(over-next))*step;over=next
    }
    // As wide as the stone is, seen from the Sun.
    const c=Math.cos(s.yaw),n=Math.sin(s.yaw)
    // And which of its sixteen sides that is.
    const p=b*c+a*n,q=s.wide*(b*n-a*c)
    s.up=up;s.long=long;s.across=s.d*Math.hypot(p,q);s.turn=(Math.round(Math.atan2(q,p)/(Math.PI*2)*TURNS)+TURNS)%TURNS;s.sunAt=sunAt
  }
  const moved=(p,q,s)=>Math.abs(p.x-q.x)+Math.abs(p.y-q.y)+Math.abs(p.z-q.z)>.0012+.0018*s.wide
  const write=(s,place,look,more,o,w=o,v=o)=>{
    if(!s.sunAt||s.sunAt!==sunAt&&moved(s.sunAt,sunAt,s))meet(s)
    const tall=s.d*s.tall,middle=tall*(.5-s.sunk)
    place[o]=s.x;place[o+1]=s.y+middle;place[o+2]=s.z;place[o+3]=s.yaw
    s.form??=formOf(s)+Math.min(.99,s.tone*.25)
    look[w]=s.d;look[w+1]=s.wide;look[w+2]=tall;look[w+3]=(s.form+s.turn*FORMS)*(s.slight?-1:1)
    more[v]=s.up-middle;more[v+1]=s.long;more[v+2]=s.across;more[v+3]=s.y
  }
  const soil=lumpsOn(ground),far=[],squares=[]
  let atX,atZ
  return {
    group,
    get count(){return batches.reduce((n,b)=>n+b.crowd.count,crowd.count)},
    touch(){atX=undefined},
    // From high up only what is larger than a point is drawn, and it is looked for less often.
    update(x,z,high=0){
      if(atX!==undefined&&(x-atX)**2+(z-atZ)**2<.6+high*high*.01)return
      atX=x;atZ=z
      const {x:a,y:b,z:c}=sun.direction
      if(!sunAt||sunAt.x!==a||sunAt.y!==b||sunAt.z!==c)sunAt={x:a,y:b,z:c}
      for(const b of batches)b.list.length=0
      far.length=0
      for(const s of stones.within(x,z,see=>see*Math.sqrt(scale),high>6?high*.0035:0)){
        const off=Math.hypot(s.x-x,s.z-z),wide=s.d/Math.max(1,off)
        if(wide<LEAST*rough*(s.slight?LATER:1))continue
        const b=batches[levels.findIndex(v=>wide>v.from)]
        if(!b){far.push(s);continue}
        if(b.list.length<b.most)b.list.push(s)
      }
      const put=(s,data,o)=>write(s,data,data,data,o,o+4,o+8),y=ground.height(x,z)+.45
      let dark=0
      for(const b of batches){
        b.crowd.fill(b.list,x,z,put,-Infinity,y)
        for(const s of b.list){
          const off=Math.hypot(s.x-x,s.z-z)
          if(dark>=many||off<=BESIDE[0]-1||!(s.long>0))continue
          from.array[dark*3]=s.x;from.array[dark*3+1]=s.z;from.array[dark*3+2]=s.long*smooth(LEAST*rough,LEAST*rough*1.4,s.d/Math.max(1,off)/(s.slight?LATER:1));size.array[dark*2]=s.across;size.array[dark++*2+1]=(Math.floor(s.form)*TURNS+s.turn+.5)/(FORMS*TURNS)
        }
      }
      crowd.fill(far,x,z,put,-Infinity,y)
      squares.length=0
      if(high<=6)soil.within(x,z,scale,squares)
      cover.fill(squares,x,z,(s,data,o)=>{data[o]=s.x-s.side/2;data[o+1]=s.z-s.side/2;data[o+2]=s.side;data[o+3]=s.d;data[o+4]=s.many;data[o+5]=s.from;data[o+6]=s.to},Math.min(...[0,1,2,3,4,5,6,7].map(k=>ground.height(x+14*Math.cos(k*Math.PI/4),z+14*Math.sin(k*Math.PI/4))))-1)
      strip.instanceCount=dark;from.needsUpdate=size.needsUpdate=true
    },
    dispose(){for(const b of batches)b.crowd.dispose();crowd.dispose();cover.dispose();strip.dispose();rind.dispose();forms.dispose();casts.dispose();material.dispose();dark.dispose()}
  }
}
