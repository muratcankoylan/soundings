// The stones as solid things. Near ones hide part of the ground and turn a
// bright and a dark side. Within three metres of the visitor their shadows are already in
// the soil; farther away each brings its own. A standing eye sees far land so low that it is made
// of what stands up on it. There thousands of small stones are drawn, each a few points
// wide, and between them lumps of soil.
import {RADIUS,smooth} from './frame.js'
import {lumpsOn,stoneShape} from './stones.js'
import {soilCode,heightCode} from './regolith.js'
import {witnessCode,stayCode,YOURS} from './witness.js'
import {shadowCode} from './sun.js'

// What looks narrower than this is no point of the picture: metres for each metre that it is away.
const LEAST=.0018,SLIM=.0014
// Nobody has to see the smallest of all from as far off as they could be seen: they are common, and made up.
const LATER=2
// Where the shadow of a stone goes over from the composed ground (field.js, the fine window) to one of its own.
const BESIDE=[2.5,3.]

// The ground has small relief that a flat piece of shadow does not follow. Seen from the eye it stays where it is, but
// whatever lies less than a hand in front of it does not hide it. The stone itself is drawn later.
const ONTOP='vec4 at0=viewMatrix*vec4(world,1.),at1=projectionMatrix*at0;at0.z+=min(.10+.012*length(at0.xyz),-.5*at0.z);vec4 at2=projectionMatrix*at0;gl_Position=vec4(at1.xy,at2.z/at2.w*at1.w,at1.w);'

// Light that only grazes a rough side falls on its grains and leaves the pits between them dark. The law of the soil (moonSoil) knows no
// grains, it goes from black to bright within a degree. Under a high Sun and under the Earth every side of a stone is grazed like that,
// and it had a net of hard black cracks. This is what grains that lean by up to seventeen degrees catch together.
export const sideCode=`
float moonSide(float toSun){return toSun>.3?toSun:pow(max(0.,toSun+.3),2.)/1.2;}`

// Where a stone lies: on the soil as it is drawn, with its prints, small craters and crumbs (field.js). On the bare land it would hang a
// finger over a hollow, with a strip of light between its foot and its shadow. wide: of the stone, or nought for a bare point. h: the land there.
const seatCode=`
#ifdef FIELD
uniform sampler2D nearHeight,midHeight;uniform vec4 nearAt,midAt;uniform float nearDatum,midDatum;
#endif
float seat(vec2 p,float wide,float h){
  #ifdef FIELD
  vec2 m=(p-midAt.xy)/midAt.z,n=(p-nearAt.xy)/nearAt.z;
  float mk=1.-smoothstep(.38,.46,max(abs(m.x),abs(m.y))),nk=wide>0.?1.-smoothstep(.36,.43,max(abs(n.x),abs(n.y))):0.;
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
  vec3 c=sunLight*(.036*min(1.,4.*moonSun.y)+1.5*lit*(1.-dark));
  if(earthLight.g>0.)c+=earthLight*moonSoil(earth.y,max(toEye.y,.05),acos(clamp(dot(earth,toEye),-1.,1.)));
  return soil*c;
}
// How much of the Sun is hidden at one place of a shadow. at: along it, from the middle of the stone (0) to the end (1), and across.
// far: how many widths of the stone that is from its middle. The edge is as soft as the film, a point or two of the picture, and no stone is round.
float moonCast(vec2 at,float far,float other){
  float wide=sqrt(max(0.,1.-at.x*at.x*.92))*smoothstep(-.5,.42,far)*(.94+.10*sin(far*4.1+other)+.07*sin(far*9.7-other*2.));
  float soft=min(.4,.05+1.3*fwidth(at.y)),end=min(.12,.015+1.3*fwidth(at.x));
  return (1.-smoothstep(wide-soft,wide+soft,abs(at.y)))*(1.-smoothstep(1.-end,1.+end,at.x));
}`

const shape=(T,points,ways,index)=>{
  const g=new T.InstancedBufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3));g.setAttribute('normal',new T.Float32BufferAttribute(ways.flat(),3));g.setIndex(index)
  return g
}
// A low mound: six corners in the soil, three half way up and one on top.
const dome=T=>{
  const base=[0,1,2,3,4,5].map(k=>k*Math.PI/3),ring=[0,1,2].map(k=>(k*4+1)*Math.PI/6)
  return shape(T,[...base.map(a=>[.5*Math.cos(a),-.2,.5*Math.sin(a)]),...ring.map(a=>[.42*Math.cos(a),.33,.42*Math.sin(a)]),[0,.5,0]],
    [...base.map(a=>[Math.cos(a),.2,Math.sin(a)]),...ring.map(a=>[.7*Math.cos(a),.8,.7*Math.sin(a)]),[0,1,0]],
    [0,1,2].flatMap(k=>{const a=k*2,b=a+1,c=(a+2)%6,t=6+k,u=6+(k+1)%3;return [a,t,b,b,t,c,c,t,u,t,9,u]}))
}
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
  let count=0,atX=0,atZ=0,floor=-Infinity
  const first=new Map()
  // The card's memory is read from where the first one in the picture lies.
  const from=(geometry,k)=>{
    if(k===first.get(geometry))return
    first.set(geometry,k);names.forEach((name,i)=>geometry.setAttribute(name,new T.InterleavedBufferAttribute(buffer,4,start[k]*each+i*4)))
  }
  const look=geometry=>(renderer,scene,camera)=>{
    const m=camera.matrixWorld.elements,middle=Math.atan2(-m[8],m[10])
    let low=Infinity,high=-Infinity,top=-1,along=1
    for(let i=0;i<4;i++){
      side.set(i&1?1:-1,i&2?1:-1,.5).applyMatrix4(camera.projectionMatrixInverse).transformDirection(camera.matrixWorld)
      const turn=Math.atan2(side.x,-side.z)-middle,a=Math.atan2(Math.sin(turn),Math.cos(turn))
      low=Math.min(low,a);high=Math.max(high,a);top=Math.max(top,side.y);along=Math.min(along,Math.cos(a)*Math.hypot(side.x,side.z))
    }
    if(top<0&&(m[13]-floor)*Math.sqrt(1/top**2-1)<nearest){geometry.instanceCount=0;return}
    // Looking so far down or up that the picture reaches behind the visitor, or from somewhere else, it may be any of them.
    // Seen from a step beside the place where they were put in order, a near one lies in another direction.
    const moved=Math.hypot(m[12]-atX,m[14]-atZ),all=along<.1||moved>1.5,slack=.12+Math.asin(Math.min(1,moved/Math.max(1.8,nearest)))
    const a=(middle+low-slack)/(Math.PI*2)+1,b=(middle+high+slack)/(Math.PI*2)+1
    const k=all?0:(Math.floor(a*PARTS)+PARTS)%PARTS,n=all?PARTS:Math.min(PARTS,Math.ceil(b*PARTS)-Math.floor(a*PARTS))
    from(geometry,k);geometry.instanceCount=start[k+n]-start[k]
  }
  const meshes=pieces.map(([geometry,material])=>{const mesh=new T.Mesh(geometry,material);mesh.frustumCulled=false;mesh.onBeforeRender=look(geometry);return mesh})
  return {
    meshes,get count(){return count},
    fill(list,x,z,write,level=-Infinity){
      count=Math.min(most,list.length);atX=x;atZ=z;floor=level;start.fill(0)
      for(let i=0;i<count;i++){const s=list[i],k=Math.floor((Math.atan2(s.x-x,z-s.z)/(Math.PI*2)+1)*PARTS)%PARTS;part[i]=k;start[k+1]++}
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
  const uniforms={...sun.uniforms,moonNear:u.moonNear,moonWide:u.moonWide,moonFar:u.moonFar,eye:u.eye,soil:u.soil,sunLight:u.sunLight,earth:u.earth,earthLight:u.earthLight,seenGround:u.seenGround,seenHow:u.seenHow,seenLaid:u.seenLaid,shapeB:u.shapeB}
  const seen=u.nearHeight?{nearHeight:u.nearHeight,midHeight:u.midHeight,nearAt:u.nearAt,midAt:u.midAt,nearDatum:u.nearDatum,midDatum:u.midDatum}:{},FIELD=u.nearHeight?{FIELD:1}:{}
  Object.assign(uniforms,seen)
  // Three kinds of the same stuff: a stone with faces of its own, a far one that gets its shape as it is
  // drawn and lays its shadow behind itself, and a square of soil with sixteen lumps.
  const BLOCK=quality==='high'?24:quality==='medium'?16:12
  const make=(kind,more={})=>new T.ShaderMaterial({
    uniforms,defines:{SEARCH:4,TAPS:quality==='low'?4:8,STEP:(.64/BLOCK).toFixed(6),...(kind?{AWAY:1,[kind]:1}:{}),...FIELD},
    ...more,
    vertexShader:`attribute vec4 place,look,more;uniform vec3 moonSun,eye;uniform float moonSunTangent;varying vec3 world,face;varying float tone,foot,above,dark,soft,cut;
      ${heightCode}${seatCode}${stayCode}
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
        vec2 way=normalize(moonSun.xz);float grown=1.;dark=0.;soft=0.;cut=0.;
        #ifdef SOIL
        // place: a corner of the square, its side, and the widest lump. look: how many of the lumps there are,
        // and between which distances. position: which lump, and which of its four corners.
        vec2 square=vec2(mod(position.x,4.),floor(position.x*.25));vec3 r=luck(vec3(place.xy+square*7.31,1.)),q=luck(vec3(place.xy-square*5.17,2.));
        vec2 at=place.xy+(square+r.xy)*place.z*.25;float wide=place.w*inversesqrt(1.+q.x*19.),off=distance(eye.xz,at);
        // Few are wide and most are narrow. Coming nearer or farther, they rise one after the other over a long way.
        float share=look.x*smoothstep(look.y,look.y*2.4,off)*(1.-smoothstep(look.z*.4,look.z,off));
        grown=stays(at,0.)*clamp((share-r.z)*7.,0.,1.)*smoothstep(${SLIM*rough},${SLIM*rough}*1.5,wide/off);
        // Each has three sides, and the one that looks away from the eye is never seen. So only two are drawn, those
        // beside the corner that is nearest to it.
        float top=step(2.5,position.y),turn=q.z*6.2832,corner=mod(floor((atan(eye.z-at.y,eye.x-at.x)-turn)/2.0944+.5)+position.y+2.,3.);
        float high=wide*(.11+q.y*.18)*grown,a=turn+corner*2.0944;
        vec3 s=luck(vec3(position.x,mix(corner,3.,top),q.x));float s0=fract(q.x*7.7+q.y*3.1);
        vec3 p=mix(vec3(cos(a),0.,sin(a))*wide*(.4+.3*s.x),vec3((s.x-.5)*wide*.4,high*1.3,(s.y-.5)*wide*.4),top);
        face=normalize(mix(vec3(cos(a),1.9,sin(a)),vec3((s.y-.5)*.8,1.,(s.z-.5)*.8),top));
        // What is hardly higher than a line of the picture has soft light on it: the lens lays it over the rest.
        face=normalize(mix(vec3(0.,1.,0.),face,mix(.3,1.,smoothstep(.0008,.0034,high/off))));
        vec4 land=moonShape(at);above=moonSunTangent-land.y;tone=.9+.22*s0*s0;foot=.5;soft=1.;
        world=vec3(at.x,lies(at,0.)-high*.3,at.y)+p;
        if(grown<=0.){gl_Position=vec4(0.,0.,2.,1.);return;}
        #else
        // place: middle and turn. look: width, share across, height, brightness. more: how high up the
        // shadow of the land reaches, from the middle; how long and wide its own is; how high the ground lies.
        vec3 size=vec3(look.x,look.z,look.x*look.y),q=position,n=normal;
        float c=cos(place.w),s=sin(place.w),lift=0.;tone=abs(look.w);foot=position.y;
        // It comes out of the ground as one walks up to it..
        float off=distance(eye.xz,place.xz),least=look.w<0.?${(LEAST*rough*LATER).toFixed(5)}:${(LEAST*rough).toFixed(5)};grown=stays(place.xz,place.w>${(YOURS-1).toFixed(1)}?1.:look.x)*smoothstep(least,least*1.4,look.x/off);if(grown<=0.){gl_Position=vec4(0.,0.,2.,1.);return;}
        #ifdef AWAY
        // A stone two points wide has no black side: the lens lays light and shade over each other.
        soft=.7*(1.-smoothstep(.002,.007,look.x/off));
        if(position.y<-1.){
          // The shadow, along the ground. Where the land hides the Sun, there is no light left to take away.
          // Of a small one the lens leaves only a grey mark.
          vec2 at=place.xz-way*position.x*more.y*grown+vec2(way.y,-way.x)*position.z*more.z*.5;bool thrown=more.y*grown>0.&&stays(place.xz,place.w>${(YOURS-1).toFixed(1)}?1.:0.)>.5;
          tone=position.x;foot=position.z;cut=place.w;soft=position.x*more.y/look.x;
          dark=thrown?max(.001,smoothstep(${BESIDE[0].toFixed(1)},${BESIDE[1].toFixed(1)},off)*mix(.78,.93,smoothstep(.003,.010,look.x/off))):0.;
          world=vec3(at.x,thrown?lies(at,look.x)+.012:-9.,at.y);face=vec3(0.,1.,0.);above=1.;
        }else{
          // No two of them alike: every corner is moved by numbers that belong to it and to the stone.
          vec3 r=luck(position+place.xwz);lift=lies(place.xz,look.x)-more.w;
          q.xz*=.8+.4*r.xz;if(q.y>0.)q+=vec3(r.x-.5,(r.y-.55)*.5,r.z-.5)*.55;
        #else
        // In the photographs a stone is a low lump with one steep side: its highest place is not over its middle. And no two of
        // them are alike: each has its own humps and hollows.
        vec3 w=luck(place.xwz)*6.283;const mat3 waves=mat3(5.1,3.7,-4.3,-3.9,6.2,5.3,8.7,-5.5,7.1);
        vec3 t=q*waves+w,hump=vec3(.030,.028,.022);
        q+=normalize(position)*dot(sin(t),hump);t=waves*(cos(t)*hump);n=normalize(n-t+n*dot(t,n));
        if(q.y>0.){
          float y=min(2.*q.y,.96);vec2 lean=(.03+.055*w.z)*vec2(cos(w.x*3.),sin(w.x*3.));
          q.xz*=1.+.5*(pow(1.-pow(y,2.6),.385)/sqrt(1.-y*y)-1.);q.xz+=lean*q.y;n=normalize(vec3(n.x,n.y-dot(lean,n.xz),n.z));
        }
        // Most small stones have been worn round, some not. A large one is a broken block: flat faces that meet in edges, and a rough
        // skin. They go across its corners, so it stays as wide and as high as it was measured.
        float big=smoothstep(.25,.42,look.x);cut=max(big,.8*step(3.5,w.y));dark=smoothstep(.2,.6,look.x);
        if(cut>0.){
          q+=(luck(position*7.+place.xwz)-.5)*.05*cut;
          // Its ends are blunt, and below its widest place it goes straight down into the soil: no thin edge hangs in the air.
          vec2 blunt=clamp(q.xz,-.42,.42)*1.19;if(q.y<0.)blunt/=sqrt(max(.4,1.-4.*q.y*q.y));
          q.xz=mix(q.xz,clamp(blunt,-.5,.5),cut);q.y-=.35*cut*(1.-smoothstep(-.42,-.2,q.y));
          for(int i=0;i<6;i++){
            // The first lies on top, the second comes down from it at one side, the others stand round about.
            vec3 r=luck(vec3(place.xz,float(i)));float a=i<2?r.x*6.283:(float(i)+.38+.24*r.x)*1.571;
            vec3 w=normalize(vec3(cos(a),i==0?mix(1.1+3.4*r.y,2.6+3.*r.y,big):i==1?.7+.5*r.y:.5*r.y,sin(a)));float over=dot(q,w)-(i==0?.27+.1*r.z:i==1?.32+.08*r.z:.38+.08*r.z);
            if(over>0.){q-=w*over*cut;n=normalize(mix(n,w,cut));}
          }
          if(q.y>0.)q.y*=1.+.25*cut;
        }
        #endif
        #ifndef AWAY
        lift=seat(place.xz,look.x,more.w)-more.w;
        // The soil lies heaped against its foot: it has no edge where it goes into the ground. A block stays a block.
        float heap=1.-smoothstep(-.02,.34,q.y+(place.y-more.w)/look.z);
        q.xz*=1.+mix(.24,.05,smoothstep(.14,.4,look.x))*heap;
        #endif
        vec3 p=q*size;n=normalize(n/size);
        p=vec3(p.x*c+p.z*s,p.y-(1.-grown)*look.z,-p.x*s+p.z*c);face=vec3(n.x*c+n.z*s,n.y,-n.x*s+n.z*c);
        #ifndef AWAY
        // That soil looks up like any other, but behind the stone it lies in its shade.
        face=normalize(face+vec3(0.,heap*(1.1-face.y)*(1.-.6*dark)*smoothstep(-.1,.4,dot(face.xz,way)/(length(face.xz)+.001)),0.));
        #endif
        // A stone that lies in the shadow of a hill or of a crater wall is dark as high up as the shadow
        // reaches. What stands higher is in the light.
        above=p.y-more.x-dot(p.xz,way)*moonSunTangent;world=p+place.xyz+vec3(0.,lift,0.);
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
    fragmentShader:`uniform vec3 eye,moonSun,soil,sunLight,earth,earthLight;uniform sampler2D shapeB;varying vec3 world,face;varying float tone,foot,above,dark,soft,cut;
      ${shadowCode}${soilCode}${sideCode}${witnessCode}
      #ifdef AWAY
      ${shadeCode}
      #endif
      void main(){
        #ifdef AWAY
        if(dark>0.){
          float hid=dark*moonCast(vec2(tone,foot),soft,cut);if(moonShare<=0.||hid<.02)discard;
          gl_FragColor=vec4(moonShade(hid,normalize(eye-world)),1.);return;
        }
        #endif
        vec3 n=normalize(face),toEye=eye-world;float off=length(toEye);toEye/=off;
        #ifdef AWAY
        // A stone has flat faces, a lump of soil has none.
        vec3 flatly=normalize(cross(dFdx(world),dFdy(world)));flatly*=dot(flatly,toEye)<0.?-1.:1.;n=normalize(mix(n,flatly,mix(.5,.25,soft)));
        #else
        // Pits and grains, taken from the soil and laid on from the side that a face looks to.
        vec3 a=abs(n);float top=step(max(a.x,a.z),a.y),side=step(a.z,a.x);
        vec2 at=mix(mix(world.xy,world.zy,side),world.xz,top),s=texture2D(shapeB,at*.3).yz*.5+texture2D(shapeB,at.yx*.11).yz*(.4-.25*dark)+texture2D(shapeB,at.yx*1.3).yz*.3;
        if(cut>0.){vec3 flatly=normalize(cross(dFdx(world),dFdy(world)));flatly*=dot(flatly,toEye)<0.?-1.:1.;n=normalize(mix(n,flatly,.7*cut));}
        n=normalize(n-mix(mix(vec3(s,0.),vec3(0.,s.yx),side),vec3(s.x,0.,s.y),top)*.9);
        #endif
        float sunlit=smoothstep(-.02,.02,above),far=smoothstep(8.,36.,off);
        float g=acos(clamp(dot(moonSun,toEye),-1.,1.)),high=smoothstep(.4,.9,moonSun.y),sunny=dot(n,moonSun);sunny=mix(sunny,moonSide(sunny),high);
        float lit=sunny>0.&&sunlit>0.?sunlit*moonEclipse(world,n,moonSun):0.;
        // Bare rock is a little brighter than the dust, and dust lies on top of it: less on a block ('dark' says how large it is).
        #ifdef SOIL
        vec3 stuff=soil*tone;
        #else
        vec3 stuff=soil*tone*(mix(1.42,1.12+.14*dark,smoothstep(.45,.9,n.y))+.32*far);
        #endif
        #ifndef AWAY
        // Dust in its pits: it is mottled where the Sun behind the visitor leaves no shade.
        stuff*=clamp(1.+.45*(s.x-s.y),.78,1.2);
        #endif
        float bounce=(mix(.0105,mix(.016,.045*(1.+.7*smoothstep(50.,110.,off)),soft),far)+.011*max(0.,-dot(n.xz,normalize(moonSun.xz)))+.006*max(0.,-n.y))*smoothstep(-.6,.1,foot);
        // Under a high light the ground is bright all round a stone and close up to it.
        bounce=mix(bounce,.012+.0095*max(0.,-n.y),high);
        // With the Sun on the horizon little of the ground is lit, and it lights nothing.
        float low=min(1.,4.2*moonSun.y);bounce*=mix(low,low*low,far);
        // Far soil shows the eye the sides of its clods and not how flat it lies. So does whatever lies on it.
        float turned=max(dot(n,toEye),mix(.05,.35,far));
        vec3 c=sunLight*(moonSoil(sunny,turned,g)*lit+bounce*2.6);
        if(earthLight.g>0.)c+=earthLight*(moonSoil(moonSide(dot(n,earth)),max(dot(n,toEye),.05),acos(clamp(dot(earth,toEye),-1.,1.)))+.03);
        gl_FragColor=witness(stuff*c,world);
        #ifdef AWAY
        gl_FragColor.a=1.;
        #endif
      }`
  })
  const material=make(null)
  // Which one a stone gets depends on how large it looks. 'from' is its width for each metre that it is away.
  const levels=[{detail:2,from:.03,shapes:4,most:Math.round(900*scale)},{detail:1,from:.0115,shapes:1,most:Math.round(3000*scale)}]
  const batches=levels.flatMap(({detail,shapes,most},l)=>Array.from({length:shapes},(_,k)=>{
    const {position,normal}=stoneShape(l*10+k,detail),geometry=new T.InstancedBufferGeometry()
    geometry.setAttribute('position',new T.BufferAttribute(position,3));geometry.setAttribute('normal',new T.BufferAttribute(normal,3))
    const [place,look,more]=['place','look','more'].map(name=>{const a=new T.InstancedBufferAttribute(new Float32Array(most*4),4);a.setUsage(T.DynamicDrawUsage);geometry.setAttribute(name,a);return a})
    geometry.instanceCount=0
    const mesh=new T.Mesh(geometry,material);mesh.frustumCulled=false;group.add(mesh)
    return {l,k,most,place,look,more,geometry,count:0}
  }))
  // A shadow is laid over the picture, and of the two the darker stays.
  const over={depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4,side:T.DoubleSide,blending:T.CustomBlending,blendEquation:T.MinEquation,blendSrc:T.OneFactor,blendDst:T.OneFactor}
  const crowd=createCrowd({T,pieces:[[shade(T),make('FAR',over)],[dome(T),make('FAR')]],names:['place','look','more'],most:Math.round(8000*scale)})
  const cover=createCrowd({T,pieces:[[lumps(T),make('SOIL')]],names:['place','look'],most:Math.round(10000*scale),nearest:14})
  group.add(...crowd.meshes,...cover.meshes)
  // The shadow behind each stone that stands beyond the composed ground.
  const strip=new T.InstancedBufferGeometry(),many=1800
  // Eight pieces each, so that it lies on the ground and does not hang over a hollow.
  const parts=Array.from({length:9},(_,i)=>i),steps=parts.slice(1).map(i=>i*2)
  strip.setAttribute('position',new T.Float32BufferAttribute(parts.flatMap(i=>[i/8,0,-1,i/8,0,1]),3));strip.setIndex(steps.flatMap(i=>[i-2,i+1,i,i-2,i-1,i+1]))
  const from=new T.InstancedBufferAttribute(new Float32Array(many*3),3),size=new T.InstancedBufferAttribute(new Float32Array(many),1)
  from.setUsage(T.DynamicDrawUsage);size.setUsage(T.DynamicDrawUsage)
  strip.setAttribute('from',from);strip.setAttribute('size',size);strip.instanceCount=0
  const dark=new T.ShaderMaterial({
    uniforms:{...sun.uniforms,...seen,eye:u.eye,moonNear:u.moonNear,moonWide:u.moonWide,moonFar:u.moonFar,soil:u.soil,sunLight:u.sunLight,earth:u.earth,earthLight:u.earthLight,seenGround:u.seenGround,seenHow:u.seenHow,seenLaid:u.seenLaid},defines:FIELD,
    ...over,
    vertexShader:`attribute vec3 from;attribute float size;uniform vec3 moonSun,eye;varying vec4 at;varying float near;varying vec3 world;
      ${heightCode}${seatCode}${stayCode}
      void main(){
        vec2 way=-normalize(moonSun.xz),side=vec2(-way.y,way.x),q=vec2(position.x*1.08,position.z*1.4);
        vec2 p=from.xy+way*q.x*from.z+side*q.y*size*.5;
        // A stone close to the visitor throws its shadow in the composed ground.
        float off=distance(eye.xz,from.xy);near=stays(from.xy,0.)*smoothstep(${BESIDE[0].toFixed(1)},${BESIDE[1].toFixed(1)},off)*mix(.86,.98,smoothstep(.012,.05,size/off));
        at=vec4(q,q.x*from.z/size,fract(from.x*7.3+from.y*3.1)*6.283);world=vec3(p.x,seat(p,size,moonShape(p).x)+.006+min(.006,size*.05)-dot(p,p)/${(RADIUS*2).toFixed(1)},p.y);
        ${ONTOP}
      }`,
    fragmentShader:`uniform vec3 eye,moonSun,soil,sunLight,earth,earthLight;varying vec4 at;varying float near;varying vec3 world;${soilCode}${shadeCode}
      void main(){
        if(moonShare<=0.)discard;
        float dark=near*moonCast(at.xy,at.z,at.w);if(dark<.02)discard;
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
    const high=s.d*s.tall*(1-s.sunk),step=high/t/4
    let long=0,over=high
    if(s.d<.09)long=high/Math.max(t*.6,t+(ground.height(s.x-a*.25,s.z-b*.25)-y)*4)
    else for(let i=1;i<13&&over>0;i++){
      const next=y+high-i*step*t-ground.height(s.x-a*i*step,s.z-b*i*step)
      long=(next>0?i:i-1+over/(over-next))*step;over=next
    }
    // As wide as the stone is, seen from the Sun.
    const c=Math.cos(s.yaw),n=Math.sin(s.yaw)
    s.up=up;s.long=long;s.across=s.d*Math.hypot(b*c+a*n,s.wide*(b*n-a*c));s.sunAt=sunAt
  }
  const moved=(p,q,s)=>Math.abs(p.x-q.x)+Math.abs(p.y-q.y)+Math.abs(p.z-q.z)>.0012+.0018*s.wide
  const write=(s,place,look,more,o,w=o,v=o)=>{
    if(!s.sunAt||s.sunAt!==sunAt&&moved(s.sunAt,sunAt,s))meet(s)
    const tall=s.d*s.tall,middle=tall*(.5-s.sunk)
    place[o]=s.x;place[o+1]=s.y+middle;place[o+2]=s.z;place[o+3]=s.yaw
    look[w]=s.d;look[w+1]=s.wide;look[w+2]=tall;look[w+3]=s.slight?-s.tone:s.tone
    more[v]=s.up-middle;more[v+1]=s.long;more[v+2]=s.across;more[v+3]=s.y
  }
  const soil=lumpsOn(ground),far=[],squares=[]
  let atX,atZ
  return {
    group,
    get count(){return batches.reduce((n,b)=>n+b.count,crowd.count)},
    touch(){atX=undefined},
    // From high up only what is larger than a point is drawn, and it is looked for less often.
    update(x,z,high=0){
      if(atX!==undefined&&(x-atX)**2+(z-atZ)**2<.6+high*high*.01)return
      atX=x;atZ=z
      const {x:a,y:b,z:c}=sun.direction
      if(!sunAt||sunAt.x!==a||sunAt.y!==b||sunAt.z!==c)sunAt={x:a,y:b,z:c}
      for(const b of batches)b.count=0
      let dark=0
      far.length=0
      for(const s of stones.within(x,z,see=>see*Math.sqrt(scale),high>6?high*.0035:0)){
        const off=Math.hypot(s.x-x,s.z-z),wide=s.d/Math.max(1,off)
        if(wide<LEAST*rough*(s.slight?LATER:1))continue
        const l=wide>levels[0].from?0:wide>levels[1].from?1:2,shape=s.shape%4
        if(l>1){far.push(s);continue}
        const b=batches.find(v=>v.l===l&&v.k===shape%levels[l].shapes)
        if(!b||b.count>=b.most)continue
        write(s,b.place.array,b.look.array,b.more.array,b.count++*4)
        if(dark<many&&off>BESIDE[0]-1&&s.long>0){
          from.array[dark*3]=s.x;from.array[dark*3+1]=s.z;from.array[dark*3+2]=s.long*smooth(LEAST*rough,LEAST*rough*1.4,wide/(s.slight?LATER:1));size.array[dark++]=s.across
        }
      }
      crowd.fill(far,x,z,(s,data,o)=>write(s,data,data,data,o,o+4,o+8))
      squares.length=0
      if(high<=6)soil.within(x,z,scale,squares)
      cover.fill(squares,x,z,(s,data,o)=>{data[o]=s.x-s.side/2;data[o+1]=s.z-s.side/2;data[o+2]=s.side;data[o+3]=s.d;data[o+4]=s.many;data[o+5]=s.from;data[o+6]=s.to},Math.min(...[0,1,2,3,4,5,6,7].map(k=>ground.height(x+14*Math.cos(k*Math.PI/4),z+14*Math.sin(k*Math.PI/4))))-1)
      for(const b of batches){b.geometry.instanceCount=b.count;b.place.needsUpdate=b.look.needsUpdate=b.more.needsUpdate=true}
      strip.instanceCount=dark;from.needsUpdate=size.needsUpdate=true
    },
    dispose(){for(const b of batches)b.geometry.dispose();crowd.dispose();cover.dispose();strip.dispose();material.dispose();dark.dispose()}
  }
}
