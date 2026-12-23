// The stones as solid things. Near ones hide part of the ground and turn a
// bright and a dark side. Their shadows are already in the soil; only the large
// ones far away bring their own. A standing eye sees far land so low that it is made
// of what stands up on it. There thousands of small stones are drawn, each a few points
// wide, and between them lumps of soil.
import {RADIUS} from './frame.js'
import {lumpsOn,stoneShape} from './stones.js'
import {soilCode,heightCode} from './regolith.js'
import {witnessCode} from './witness.js'
import {shadowCode} from './sun.js'

// What looks narrower than this is no point of the picture: metres for each metre that it is away.
const LEAST=.0018,SLIM=.0014

const shape=(T,points,ways,index)=>{
  const g=new T.InstancedBufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(points.flat(),3));g.setAttribute('normal',new T.Float32BufferAttribute(ways.flat(),3));g.setIndex(index)
  return g
}
// Six corners below and three above, and a shadow in two pieces.
const dome=T=>{
  const base=[0,1,2,3,4,5].map(k=>k*Math.PI/3),top=[0,1,2].map(k=>(k*4+1)*Math.PI/6)
  return shape(T,[...base.map(a=>[.5*Math.cos(a),-.5,.5*Math.sin(a)]),...top.map(a=>[.27*Math.cos(a),.5,.27*Math.sin(a)]),...[0,.5,1].flatMap(x=>[[x,-2,1],[x,-2,-1]])],
    [...base.map(a=>[Math.cos(a),.3,Math.sin(a)]),...top.map(a=>[.5*Math.cos(a),1,.5*Math.sin(a)]),...Array(6).fill([0,1,0])],
    [...[0,1,2].flatMap(k=>{const a=k*2,b=a+1,c=(a+2)%6,t=6+k,u=6+(k+1)%3;return [a,t,b,b,t,c,c,t,u]}),6,8,7,9,11,10,10,11,12,11,13,12,12,13,14])
}
// Sixteen lumps, and two sides of each. The shader puts the corners in their places.
const lumps=T=>{
  const all=Array.from({length:16},(_,k)=>k)
  return shape(T,all.flatMap(k=>[0,1,2,3].map(c=>[k,c,0])),all.flatMap(()=>Array(4).fill([0,1,0])),all.flatMap(k=>[0,1].flatMap(c=>[k*4+3,k*4+c+1,k*4+c])))
}
// Many things of one shape in one piece of work for the graphics card. They are kept in the order of
// the direction in which they lie, and only those in front of the camera are drawn.
const PARTS=64
function createCrowd({T,geometry,material,names,most}){
  const each=names.length*4,data=new Float32Array(most*2*each),buffer=new T.InstancedInterleavedBuffer(data,each)
  buffer.setUsage(T.DynamicDrawUsage)
  const start=new Int32Array(PARTS*2+1),part=new Uint8Array(most),side=new T.Vector3()
  let count=0,atX=0,atZ=0,first=-1
  // The card's memory is read from where the first one in the picture lies.
  const from=k=>{
    if(k===first)return
    first=k;names.forEach((name,i)=>geometry.setAttribute(name,new T.InterleavedBufferAttribute(buffer,4,start[k]*each+i*4)))
  }
  const mesh=new T.Mesh(geometry,material);mesh.frustumCulled=false
  mesh.onBeforeRender=(renderer,scene,camera)=>{
    const m=camera.matrixWorld.elements,middle=Math.atan2(-m[8],m[10])
    let low=Infinity,high=-Infinity
    for(let i=0;i<4;i++){
      side.set(i&1?1:-1,i&2?1:-1,.5).applyMatrix4(camera.projectionMatrixInverse).transformDirection(camera.matrixWorld)
      const turn=Math.atan2(side.x,-side.z)-middle,a=Math.atan2(Math.sin(turn),Math.cos(turn))
      low=Math.min(low,a);high=Math.max(high,a)
    }
    // Looking far down or up, or from somewhere else, it may be any of them.
    const all=Math.abs(m[9])>.6||high-low>4||Math.hypot(m[12]-atX,m[14]-atZ)>1.5,a=(middle+low-.17)/(Math.PI*2)+1,b=(middle+high+.17)/(Math.PI*2)+1
    const k=all?0:Math.floor(a*PARTS)%PARTS,n=all?PARTS:Math.min(PARTS,Math.ceil(b*PARTS)-Math.floor(a*PARTS))
    from(k);geometry.instanceCount=start[k+n]-start[k]
  }
  return {
    mesh,get count(){return count},
    fill(list,x,z,write){
      count=Math.min(most,list.length);atX=x;atZ=z;start.fill(0)
      for(let i=0;i<count;i++){const s=list[i],k=Math.floor((Math.atan2(s.x-x,z-s.z)/(Math.PI*2)+1)*PARTS)%PARTS;part[i]=k;start[k+1]++}
      for(let k=0;k<PARTS;k++)start[k+1]+=start[k]
      const next=start.slice(0,PARTS)
      for(let i=0;i<count;i++)write(list[i],data,next[part[i]]++*each)
      // Once round and once more, so that every view is one piece.
      data.copyWithin(count*each,0,count*each)
      for(let k=1;k<=PARTS;k++)start[PARTS+k]=start[k]+count
      buffer.clearUpdateRanges();buffer.addUpdateRange(0,count*2*each);buffer.needsUpdate=true;first=-1;from(0);geometry.instanceCount=count
    },
    dispose(){geometry.dispose();material.dispose()}
  }
}

export function createRocks({T,ground,stones,regolith,sun,quality='high'}){
  const group=new T.Group();group.name='stones'
  // At low nothing smooths the edges, and what is hardly wider than a point would crackle as one walks.
  const scale=quality==='high'?1:quality==='medium'?.75:.5,rough=quality==='low'?1.6:1,u=regolith.uniforms
  const uniforms={...sun.uniforms,moonNear:u.moonNear,moonWide:u.moonWide,moonFar:u.moonFar,eye:u.eye,soil:u.soil,sunLight:u.sunLight,earth:u.earth,earthLight:u.earthLight,seenGround:u.seenGround,seenHow:u.seenHow,shapeB:u.shapeB}
  // Three kinds of the same stuff: a stone with faces of its own, a far one that gets its shape as it is
  // drawn and lays its shadow behind itself, and a square of soil with sixteen lumps.
  const BLOCK=quality==='high'?24:quality==='medium'?16:12
  const make=kind=>new T.ShaderMaterial({
    uniforms,defines:{SEARCH:4,TAPS:quality==='low'?4:8,STEP:(.64/BLOCK).toFixed(6),...(kind?{AWAY:1,[kind]:1}:{})},
    // A shadow only takes light away from what is there. So these are laid over the picture.
    ...(kind==='FAR'?{polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor}:{}),
    vertexShader:`attribute vec4 place,look,more;uniform vec3 moonSun,eye;uniform float moonSunTangent;varying vec3 world,face;varying float tone,foot,above,dark,soft,cut;
      ${heightCode}
      vec3 luck(vec3 p){return fract(sin(vec3(dot(p,vec3(12.99,78.23,37.72)),dot(p,vec3(39.35,11.14,83.16)),dot(p,vec3(73.16,52.24,9.15))))*4375.85);}
      #ifdef AWAY
      // Far away the corners of the ground stand metres apart, and it is flat between them (regolith.js).
      // What lies there has to lie on that, or it sinks in or hangs in the air.
      float corner(vec2 p){return moonShape(p).x;}
      float lies(vec2 p){
        float off=max(abs(p.x-eye.x),abs(p.y-eye.z)),n=STEP*exp2(max(0.,ceil(log2(off/1.76))));vec2 q=p/n,i=floor(q),f=q-i;i*=n;
        return off<16.?corner(p):mix(mix(corner(i),corner(i+vec2(n,0.)),f.x),mix(corner(i+vec2(0.,n)),corner(i+n),f.x),f.y);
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
        grown=clamp((share-r.z)*7.,0.,1.)*smoothstep(${SLIM*rough},${SLIM*rough}*1.5,wide/off);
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
        world=vec3(at.x,lies(at)-high*.3,at.y)+p;
        if(grown<=0.){gl_Position=vec4(0.,0.,2.,1.);return;}
        #else
        // place: middle and turn. look: width, share across, height, brightness. more: how high up the
        // shadow of the land reaches, from the middle; how long and wide its own is; how high the ground lies.
        vec3 size=vec3(look.x,look.z,look.x*look.y),q=position,n=normal;
        float c=cos(place.w),s=sin(place.w),lift=0.;tone=look.w;foot=position.y;
        #ifdef AWAY
        // It comes out of the ground as one walks up to it.
        float off=distance(eye.xz,place.xz);grown=smoothstep(${LEAST*rough},${LEAST*rough}*1.4,look.x/off);
        // A stone two points wide has no black side: the lens lays light and shade over each other.
        soft=.7*(1.-smoothstep(.002,.007,look.x/off));
        if(position.y<-1.){
          // The shadow, along the ground. Near the visitor it is already in the soil.
          // Where the land hides the Sun, there is no light left to take away.
          vec2 at=place.xz-way*position.x*more.y*grown+vec2(way.y,-way.x)*position.z*more.z*.5;bool thrown=more.y*grown>0.;
          dark=thrown?max(.001,smoothstep(11.5,13.8,off)*smoothstep(-.012,.012,moonSunTangent-moonShape(at).y)):0.;
          world=vec3(at.x,thrown?lies(at)+.012:-9.,at.y);face=vec3(0.,1.,0.);above=1.;
        }else{
          // No two of them alike: every corner is moved by numbers that belong to it and to the stone.
          vec3 r=luck(position+place.xwz);lift=lies(place.xz)-more.w;
          q.xz*=.78+.44*r.xz;if(q.y>0.)q+=vec3(r.x-.5,(r.y-.7)*.9,r.z-.5)*.4;
        #else
        // A small stone has been worn round. A large one is a broken block: flat faces that meet in edges, and a rough
        // skin. They go across its corners, so it stays as wide and as high as it was measured.
        cut=smoothstep(.25,.42,look.x);
        if(cut>0.){
          q+=(luck(position*7.+place.xwz)-.5)*.05*cut;
          // Its ends are blunt, and below its widest place it goes straight down into the soil: no thin edge hangs in the air.
          vec2 blunt=clamp(q.xz,-.42,.42)*1.19;if(q.y<0.)blunt/=sqrt(max(.4,1.-4.*q.y*q.y));
          q.xz=mix(q.xz,clamp(blunt,-.5,.5),cut);q.y-=.35*cut*(1.-smoothstep(-.42,-.2,q.y));
          for(int i=0;i<6;i++){
            // The first lies on top, the second comes down from it at one side, the others stand round about.
            vec3 r=luck(vec3(place.xz,float(i)));float a=i<2?r.x*6.283:(float(i)+.38+.24*r.x)*1.571;
            vec3 w=normalize(vec3(cos(a),i==0?2.6+3.*r.y:i==1?.7+.5*r.y:.5*r.y,sin(a)));float over=dot(q,w)-(i==0?.27+.1*r.z:i==1?.32+.08*r.z:.38+.08*r.z);
            if(over>0.){q-=w*over*cut;n=normalize(mix(n,w,cut));}
          }
          if(q.y>0.)q.y*=1.+.25*cut;
        }
        #endif
        vec3 p=q*size;n=normalize(n/size);
        p=vec3(p.x*c+p.z*s,p.y-(1.-grown)*look.z,-p.x*s+p.z*c);face=vec3(n.x*c+n.z*s,n.y,-n.x*s+n.z*c);
        // A stone that lies in the shadow of a hill or of a crater wall is dark as high up as the shadow
        // reaches. What stands higher is in the light.
        above=p.y-more.x-dot(p.xz,way)*moonSunTangent;world=p+place.xyz+vec3(0.,lift,0.);
        #ifdef AWAY
        }
        #endif
        #endif
        world.y-=dot(world.xz,world.xz)/${(RADIUS*2).toFixed(1)};
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader:`uniform vec3 eye,moonSun,soil,sunLight,earth,earthLight;uniform sampler2D shapeB;varying vec3 world,face;varying float tone,foot,above,dark,soft,cut;
      #ifdef AWAY
      uniform float moonShare;
      #endif
      ${shadowCode}${soilCode}${witnessCode}
      void main(){
        #ifdef AWAY
        if(dark>0.){gl_FragColor=vec4(0.,0.,0.,.75*moonShare*dark);return;}
        #endif
        vec3 n=normalize(face),toEye=eye-world;float off=length(toEye);toEye/=off;
        #ifdef AWAY
        // A stone has flat faces, a lump of soil has none.
        vec3 flatly=normalize(cross(dFdx(world),dFdy(world)));flatly*=dot(flatly,toEye)<0.?-1.:1.;n=normalize(mix(n,flatly,mix(.5,.25,soft)));
        #else
        // Pits and grains, taken from the soil and laid on from the side that a face looks to.
        vec3 a=abs(n);float top=step(max(a.x,a.z),a.y),side=step(a.z,a.x);
        vec2 s=texture2D(shapeB,mix(mix(world.xy,world.zy,side),world.xz,top)*.3).yz*.58;
        if(cut>0.){vec3 flatly=normalize(cross(dFdx(world),dFdy(world)));flatly*=dot(flatly,toEye)<0.?-1.:1.;n=normalize(mix(n,flatly,.7*cut));}
        n=normalize(n-mix(mix(vec3(s,0.),vec3(0.,s.yx),side),vec3(s.x,0.,s.y),top)*(1.+.6*cut));
        #endif
        float sunlit=smoothstep(-.02,.02,above),far=smoothstep(8.,36.,off);
        float g=acos(clamp(dot(moonSun,toEye),-1.,1.)),sunny=dot(n,moonSun);
        float lit=sunny>0.&&sunlit>0.?sunlit*moonEclipse(world,n,moonSun):0.;
        // Bare rock is a little brighter than the dust, and dust lies on top of it.
        #ifdef SOIL
        vec3 stuff=soil*tone;
        #else
        vec3 stuff=soil*tone*(mix(1.42,1.02,smoothstep(.45,.9,n.y))+.32*far);
        #endif
        float bounce=(mix(.0105,mix(.016,.045*(1.+.7*smoothstep(50.,110.,off)),soft),far)+.011*max(0.,-dot(n.xz,normalize(moonSun.xz)))+.006*max(0.,-n.y))*smoothstep(-.6,.1,foot);
        // Under a high light the ground is bright all round a stone and close up to it.
        bounce=mix(bounce,.0085+.0095*max(0.,-n.y),smoothstep(.4,.9,moonSun.y));
        // With the Sun on the horizon little of the ground is lit, and it lights nothing.
        float low=min(1.,4.2*moonSun.y);bounce*=mix(low,low*low,far);
        // Far soil shows the eye the sides of its clods and not how flat it lies. So does whatever lies on it.
        float turned=max(dot(n,toEye),mix(.05,.35,far));
        vec3 c=sunLight*(moonSoil(sunny,turned,g)*lit+bounce*2.6);
        if(earthLight.g>0.)c+=earthLight*moonSoil(dot(n,earth),max(dot(n,toEye),.05),acos(clamp(dot(earth,toEye),-1.,1.)));
        gl_FragColor=witness(stuff*c,world);
        #ifdef AWAY
        gl_FragColor.a=1.;
        #endif
      }`
  })
  const material=make(null)
  // Which one a stone gets depends on how large it looks. 'from' is its width for each metre that it is away.
  const levels=[{detail:2,from:.03,shapes:4,most:Math.round(900*scale)},{detail:1,from:.012,shapes:2,most:Math.round(1600*scale)}]
  const batches=levels.flatMap(({detail,shapes,most},l)=>Array.from({length:shapes},(_,k)=>{
    const {position,normal}=stoneShape(l*10+k,detail),geometry=new T.InstancedBufferGeometry()
    geometry.setAttribute('position',new T.BufferAttribute(position,3));geometry.setAttribute('normal',new T.BufferAttribute(normal,3))
    const [place,look,more]=['place','look','more'].map(name=>{const a=new T.InstancedBufferAttribute(new Float32Array(most*4),4);a.setUsage(T.DynamicDrawUsage);geometry.setAttribute(name,a);return a})
    geometry.instanceCount=0
    const mesh=new T.Mesh(geometry,material);mesh.frustumCulled=false;group.add(mesh)
    return {l,k,most,place,look,more,geometry,count:0}
  }))
  const crowd=createCrowd({T,geometry:dome(T),material:make('FAR'),names:['place','look','more'],most:Math.round(8000*scale)})
  const cover=createCrowd({T,geometry:lumps(T),material:make('SOIL'),names:['place','look'],most:Math.round(10000*scale)})
  group.add(crowd.mesh,cover.mesh)
  // A long shadow behind each large stone that lies beyond the composed ground.
  const strip=new T.InstancedBufferGeometry(),many=700
  // Eight pieces each, so that it lies on the ground and does not hang over a hollow.
  const parts=Array.from({length:9},(_,i)=>i),steps=parts.slice(1).map(i=>i*2)
  strip.setAttribute('position',new T.Float32BufferAttribute(parts.flatMap(i=>[i/8,0,-1,i/8,0,1]),3));strip.setIndex(steps.flatMap(i=>[i-2,i+1,i,i-2,i-1,i+1]))
  const from=new T.InstancedBufferAttribute(new Float32Array(many*3),3),size=new T.InstancedBufferAttribute(new Float32Array(many*2),2)
  from.setUsage(T.DynamicDrawUsage);size.setUsage(T.DynamicDrawUsage)
  strip.setAttribute('from',from);strip.setAttribute('size',size);strip.instanceCount=0
  const dark=new T.ShaderMaterial({
    uniforms:{moonSun:sun.uniforms.moonSun,moonSunTangent:sun.uniforms.moonSunTangent,moonShare:sun.uniforms.moonShare,eye:u.eye,moonNear:u.moonNear,moonWide:u.moonWide,moonFar:u.moonFar},
    depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4,side:T.DoubleSide,
    blending:T.CustomBlending,blendSrc:T.ZeroFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,
    vertexShader:`attribute vec3 from;attribute vec2 size;uniform vec3 moonSun,eye;uniform float moonSunTangent;varying vec2 at;varying float far,sunlit;
      ${heightCode}
      void main(){
        vec2 way=-normalize(moonSun.xz),side=vec2(-way.y,way.x);
        vec2 p=from.xy+way*position.x*from.z+side*position.z*size.x*.5;vec4 land=moonShape(p);
        // Where a hill or a crater wall hides the Sun, there is no light left to take away.
        sunlit=smoothstep(-.012,.012,moonSunTangent-land.y);
        // A stone in the composed ground throws its shadow there. One outside it needs the whole strip.
        at=position.xz;far=size.y>0.?20.:distance(eye.xz,p);
        gl_Position=projectionMatrix*viewMatrix*vec4(p.x,land.x+.012-dot(p,p)/${(RADIUS*2).toFixed(1)},p.y,1.);
      }`,
    fragmentShader:'uniform float moonShare;varying vec2 at;varying float far,sunlit;void main(){float wide=sqrt(max(0.,1.-at.x*at.x*.92));gl_FragColor=vec4(0.,0.,0.,.9*moonShare*sunlit*(1.-smoothstep(wide-.22,wide,abs(at.y)))*smoothstep(11.5,13.8,far));}'
  })
  const strips=new T.Mesh(strip,dark);strips.frustumCulled=false;group.add(strips)
  // First the ground, then the shadows on it, then the stones. A stone drawn before its own
  // shadow has a black bar across its foot, seen from the side of the Sun.
  strips.renderOrder=1;for(const m of group.children)if(m!==strips)m.renderOrder=2
  // How the land and the Sun meet at a stone. It does not depend on where the visitor stands, so it is kept,
  // and found again when the Sun has moved a tenth of a degree: not for all of them at the same moment.
  let sunAt=null
  function meet(s){
    const t=sun.tangent,h=Math.hypot(sunAt.x,sunAt.z),a=sunAt.x/h,b=sunAt.z/h,y=s.y??=ground.height(s.x,s.z)
    // The shadow of the land: how high above the foot of the stone it passes. The land begins where the stone ends,
    // or its own foot would lie in the shade.
    let up=-99
    if(t<1.2)for(let r=Math.max(.3,s.d*.6);r<120;r*=1.22)up=Math.max(up,ground.height(s.x+a*r,s.z+b*r)-y-r*t)
    // Its own shadow ends where the line from the Sun over the stone meets the ground: sooner on
    // rising land than on a level, later on land that falls away.
    const high=s.d*s.tall*(1-s.sunk),step=high/t/4
    let long=0,over=high
    if(s.d>=.09)for(let i=1;i<13&&over>0;i++){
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
    look[w]=s.d;look[w+1]=s.wide;look[w+2]=tall;look[w+3]=s.tone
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
        if(wide<LEAST*rough)continue
        const l=wide>levels[0].from&&s.d>=.15?0:wide>levels[1].from||off<7?1:2,shape=s.shape%4
        if(l>1){far.push(s);continue}
        const b=batches.find(v=>v.l===l&&v.k===(shape<levels[l].shapes?shape:1))
        if(!b||b.count>=b.most)continue
        write(s,b.place.array,b.look.array,b.more.array,b.count++*4)
        if(s.d>.16&&dark<many&&off>10){
          from.array[dark*3]=s.x;from.array[dark*3+1]=s.z;from.array[dark*3+2]=s.long
          size.array[dark*2]=s.across;size.array[dark*2+1]=Math.max(Math.abs(s.x-x),Math.abs(s.z-z))>17?1:0;dark++
        }
      }
      crowd.fill(far,x,z,(s,data,o)=>write(s,data,data,data,o,o+4,o+8))
      squares.length=0
      if(high<=6)soil.within(x,z,scale,squares)
      cover.fill(squares,x,z,(s,data,o)=>{data[o]=s.x-s.side/2;data[o+1]=s.z-s.side/2;data[o+2]=s.side;data[o+3]=s.d;data[o+4]=s.many;data[o+5]=s.from;data[o+6]=s.to})
      for(const b of batches){b.geometry.instanceCount=b.count;b.place.needsUpdate=b.look.needsUpdate=b.more.needsUpdate=true}
      strip.instanceCount=dark;from.needsUpdate=size.needsUpdate=true
    },
    dispose(){for(const b of batches)b.geometry.dispose();crowd.dispose();cover.dispose();strip.dispose();material.dispose();dark.dispose()}
  }
}
