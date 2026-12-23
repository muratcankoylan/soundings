// A loose stone in the hand, and what becomes of it. Nothing slows it down and
// nothing bends its way, so one arc from hand to ground is one sum. It strikes,
// throws up some soil, hops on the firmer ground below, tumbles and lies still.
// There it stays for as long as the visit lasts.
//
// Measured: at the end of the last moonwalk a hammer of 1.3 kg was thrown to
// about 44 m from the lander, Scotti in the Apollo 17 Lunar Surface Journal,
// https://www.nasa.gov/history/alsj/a17/a17.hammer.html. That takes at least
// 8.3 m/s here, so an arm in a pressure suit can do that much.
// Measured: grains of basalt rich in titanium weigh 3.46 g/cm3, Kiefer and
// others 2012, https://stars.library.ucf.edu/facultybib2010/2858. With its small
// holes a stone is a little lighter. The soil grows firmer with depth:
// https://an.rsl.wustl.edu/apollo/data/A11/pages/../resources/NASA_eCR_134306.pdf
// Estimated: how much of its speed a stone keeps at each touch.
import {GRAVITY,GONE,clamp,dice,smooth} from './frame.js'
import {formOf,seedOf,stoneShape} from './stones.js'
import {soilCode} from './regolith.js'
import {FORMS,SHADE,sideCode} from './rocks.js'
import {shadowCode} from './sun.js'
import {kinds} from './prints.js'
import {toSite} from './lander.js'
import {stayCode,YOURS} from './witness.js'

export const REACH=1.9,LEAST=.02,MOST=.14 // metres: how far a hand goes, and what it can hold
// Of the twelve rocks above a centimetre in the first bag that was filled here
// five were lava and seven breccias, soil and splinters pressed together by an
// impact: https://www.nasa.gov/history/alsj/a11/a11ContingencySample.html
export const lava=s=>s.tone*997%1<5/12
// A broken lump fills about six tenths of the egg that would just hold it.
export const kilos=s=>3250*.6*Math.PI/6*s.d**3*s.wide*s.tall
// Speeds in metres a second. The arm has to bring itself up to speed as well, so
// a pebble leaves at 13 at the most and something as heavy as the hammer at 9.
export const speedOf=(strength,weight)=>(4+9*clamp(strength,0,1))/Math.sqrt(1+weight/1.2)
// How far a throw goes to the level it came from 'up' metres above, without air.
export const range=(speed,angle,up=0,g=GRAVITY)=>{const v=speed*Math.sin(angle);return speed*Math.cos(angle)*(v+Math.sqrt(v*v+2*g*up))/g}

export const place=(a,t,out={})=>{out.x=a.x+a.vx*t;out.y=a.y+a.vy*t-a.g/2*t*t;out.z=a.z+a.vz*t;return out}
// The moment at which an arc comes down to 'lift' above the ground.
export function fall(a,lift,height,most=60){
  const over=t=>a.y+a.vy*t-a.g/2*t*t-lift-height(a.x+a.vx*t,a.z+a.vz*t)
  for(let t=.02;t<most;t+=.02)if(over(t)<=0){
    let from=t-.02,to=t
    for(let i=0;i<30;i++){const m=(from+to)/2;if(over(m)>0||m<1e-5)from=m;else to=m}
    return to
  }
  return most
}
// The moment at which an arc meets one of the obstacles of solid.js, and the way
// that points off it. A distance divided by the speed is a safe step, so not
// even a thin pole is jumped over. Unlike a boot, a stone can also pass above a
// 'top' and below a 'base', both in metres above the ground.
export function strike(a,until,s,r,height){
  const [px,pz]=s.from??[s.x,s.z],[qx,qz]=s.to??[px,pz],ux=qx-px,uz=qz-pz,l=ux*ux+uz*uz,go=Math.hypot(a.vx,a.vz)
  if(go<1e-4)return null
  const base=s.base??-9,top=s.top??7,at={};let dx,dz,over=false
  const gap=t=>{place(a,t,at);const k=l?clamp(((at.x-px)*ux+(at.z-pz)*uz)/l,0,1):0;dx=at.x-px-ux*k;dz=at.z-pz-uz*k;return Math.hypot(dx,dz)-s.r-r}
  // A hand can be inside an obstacle already. The stone may leave it.
  if(gap(0)<=.003)return null
  for(let t=0;t<until;){
    const d=gap(t)
    if(d>.002){if(over)return null;t+=Math.max(d/go,.0005);continue}
    const up=at.y-height(at.x,at.z)
    if(up<top&&up>base){
      const m=Math.hypot(dx,dz)||1
      return over&&up>top-.3?{t,normal:[0,1,0]}:{t,normal:[dx/m,0,dz/m]}
    }
    over=true;t+=.01
  }
  return null
}

// All stones that have left a hand. No graphics here, so a test can throw too.
// tell(what,flight,touch) hears 'left', 'touch' and 'lying'.
export function createFlights({height,normal,solids=()=>[],roll=dice(11),tell=()=>{}}){
  const list=[]
  let count=0
  // Everything about the next arc is known when it begins.
  function plan(f,x,y,z,vx,vy,vz){
    const a=f.arc={x,y,z,vx,vy,vz,g:GRAVITY};f.age=0;f.state='flying'
    f.ends=fall(a,f.lift,height);f.hit=null
    for(const s of solids()){const h=strike(a,f.ends,s,f.d*.4,height);if(h&&h.t<f.ends){f.ends=h.t;f.hit={...h,solid:s}}}
  }
  function touch(f){
    const p=place(f.arc,f.ends),v=[f.arc.vx,f.arc.vy-GRAVITY*f.ends,f.arc.vz],n=f.hit?f.hit.normal:normal(p.x,p.z)
    const into=-(v[0]*n[0]+v[1]*n[1]+v[2]*n[2]),speed=Math.hypot(...v)
    const mark={...p,vx:v[0],vy:v[1],vz:v[2],speed,on:f.hit?'thing':'ground',part:f.hit?.solid.part??null,kilos:f.kilos,seconds:f.seconds}
    if(!f.touches.some(t=>t.on==='ground')&&!f.hit){
      f.length=Math.hypot(p.x-f.from[0],p.z-f.from[2]);f.air=f.seconds
    }
    f.touches.push(mark);tell('touch',f,mark)
    const slide=v.map((w,i)=>w+n[i]*into),go=Math.hypot(...slide)
    // Foil and thin metal give way. Soil takes most of what goes straight down.
    const back=f.hit?.16:(f.hops?.27:.20)*(.8+.4*roll()),keep=f.hit?.5:.50+.16*roll()
    // A lump that is not round trips over its own corners.
    const trip=f.hit?0:go*.07*roll(),turn=(roll()-roll())*.35,c=Math.cos(turn),s=Math.sin(turn)
    const out=slide.map((w,i)=>w*keep+n[i]*(Math.max(0,into)*back+trip))
    const vx=out[0]*c-out[2]*s,vz=out[2]*c+out[0]*s
    if(f.hit)return plan(f,p.x,p.y,p.z,vx,out[1],vz)
    if(into*back+trip>.32&&f.hops<2){f.hops++;return plan(f,p.x,p.y,p.z,vx,out[1],vz)}
    // The last bit of the way it tumbles.
    const last=Math.hypot(vx,vz),way=last>.02?[vx/last,vz/last]:[1,0]
    let far=Math.min(last*last/(2*1.1*GRAVITY),1.4)
    for(const s of solids()){const h=strike({x:p.x,y:p.y,z:p.z,vx:way[0],vy:0,vz:way[1],g:0},far,s,f.d*.5,height);if(h)far=Math.min(far,Math.max(0,h.t-.01))}
    f.state='rolling';f.age=0;f.ends=far>.01?2*far/Math.max(last,.05):.12;f.roll={x:p.x,y:p.y,z:p.z,way,far}
  }
  function where(f){
    if(f.state==='flying')return place(f.arc,Math.min(f.age,f.ends),f)
    const {x,z,way,far,y}=f.roll,t=Math.min(1,f.age/f.ends),gone=far*t*(2-t)
    f.x=x+way[0]*gone;f.z=z+way[1]*gone
    f.y=height(f.x,f.z)+f.rest+(y-height(x,z)-f.rest)*(1-t)**2
    f.left=far-gone
    return f
  }
  return {
    list,
    launch(stone,x,y,z,vx,vy,vz){
      const speed=Math.hypot(vx,vy,vz),go=Math.hypot(vx,vz),angle=Math.atan2(vy,go),level=height(x,z)
      // What is thrown is a stone among others again when it comes to rest.
      const sunk=.10+.12*roll(),f={
        id:'thrown '+ ++count,stone,d:stone.d,kilos:kilos(stone),state:'flying',from:[x,y,z],speed,angle:angle*180/Math.PI,
        seconds:0,air:0,length:0,high:y+Math.max(0,vy)**2/2/GRAVITY-level,home:range(speed,angle,Math.max(0,y-level),9.81),
        touches:[],hops:0,x,y,z,lift:stone.d*stone.tall*.36,rest:stone.d*stone.tall*(.5-sunk),sunk,yaw:roll()*Math.PI*2
      }
      plan(f,x,y,z,vx,vy,vz);list.push(f);tell('left',f)
      return f
    },
    update(dt){
      for(const f of list){
        if(f.state==='lying')continue
        let left=dt
        // One long picture can hold several touches.
        for(let i=0;i<12&&left>0&&f.state!=='lying';i++){
          const step=Math.min(left,f.ends-f.age)
          f.age+=step;left-=step;f.seconds+=step
          if(f.age<f.ends-1e-9)break
          if(f.state==='flying')touch(f)
          else{f.age=f.ends;where(f);f.state='lying';tell('lying',f)}
        }
        if(f.state!=='lying')where(f)
      }
    }
  }
}

export function create({T,ground,stones,rocks,field,prints,sun,regolith,film,moving,bare,quality='high',reduced=()=>false,part=()=>null,parts=null}){
  // own: brightness, height of the soil line, how much of a pixel it fills, size.
  // more: how far to the side its shade is looked up, and 1 for lava with bubbles.
  const u=regolith.uniforms,own={value:new T.Vector4(1,0,1,.1)},more={value:new T.Vector4(0,0,0,1)}
  const uniforms={...sun.uniforms,eye:u.eye,soil:u.soil,sunLight:u.sunLight,earth:u.earth,earthLight:u.earthLight,own,more}
  // The same light as on the stones that lie about, with what a hand can see.
  const material=new T.ShaderMaterial({
    uniforms,defines:{SEARCH:4,TAPS:quality==='low'?4:8},transparent:true,
    blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,
    vertexShader:`varying vec3 world,skin,body;
      void main(){
        vec3 size=vec3(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz),length(modelMatrix[2].xyz));
        body=position*size;skin=normal/size;world=(modelMatrix*vec4(position,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader:`uniform vec3 eye,moonSun,soil,sunLight,earth,earthLight;uniform vec4 own,more;uniform mat4 modelMatrix;varying vec3 world,skin,body;
      ${shadowCode}${soilCode}${sideCode}
      float hash(vec3 p){p=fract(p*.3183099+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
      float cloud(vec3 p){
        vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
        return mix(mix(mix(hash(i),hash(i+vec3(1.,0.,0.)),f.x),mix(hash(i+vec3(0.,1.,0.)),hash(i+vec3(1.,1.,0.)),f.x),f.y),
          mix(mix(hash(i+vec3(0.,0.,1.)),hash(i+vec3(1.,0.,1.)),f.x),mix(hash(i+vec3(0.,1.,1.)),hash(i+1.),f.x),f.y),f.z);
      }
      // One ball in some of the cells of a grid: how deep a point lies in it, in cells.
      float ball(vec3 p,float share,float wide,out float rim){
        vec3 i=floor(p);rim=9.;if(hash(i)>share)return 0.;
        float r=wide*(.3+.7*hash(i+1.3));vec3 c=r+(1.-2.*r)*vec3(hash(i+3.1),hash(i+5.7),hash(i+9.2));
        rim=length(p-i-c)/r;
        return rim<1.?sqrt(1.-rim*rim)*r:0.;
      }
      // Broken lumps, and in lava the open halves of its bubbles. In metres.
      float relief(vec3 q,float near,out float open){
        float a,b,c=ball(q*135.,.40*more.w,.37,a)/135.,d=near>0.?ball(q*310.,.55*more.w,.42,b)/310.*near:0.;
        open=(c+d)*1100.;
        return cloud(q*62.)*.0030+cloud(q*185.)*.0011+cloud(q*560.)*.00034*near-c-d;
      }
      // One broken splinter in some of the cells of a grid: 1 inside it, and its kind.
      float splinter(vec3 p,float share,out float kind){
        vec3 i=floor(p);kind=hash(i+3.);if(hash(i)>share)return 0.;
        float r=.20+.24*hash(i+1.3);vec3 o=p-i-mix(vec3(r),vec3(1.-r),vec3(hash(i+3.1),hash(i+5.7),hash(i+9.2)));
        vec3 a=normalize(vec3(hash(i+2.),hash(i+4.),hash(i+6.))-.5),b=normalize(cross(a,vec3(.31,.83,.47))),c=cross(a,b);
        float x=dot(o,a),y=dot(o,b),z=dot(o,c);
        return 1.-smoothstep(r*.56,r*.70,max(max(abs(x),abs(y+.4*x)*1.3),abs(z-.35*y)*1.1));
      }
      const mat3 aside=mat3(.36,.48,-.8,-.8,.6,0.,.48,.64,.6);
      void main(){
        mat3 turn=mat3(normalize(modelMatrix[0].xyz),normalize(modelMatrix[1].xyz),normalize(modelMatrix[2].xyz));
        vec3 up=normalize(skin),n=turn*up,toEye=normalize(eye-world),q=aside*body;
        float speck=length(fwidth(body))*.6,near=1.-smoothstep(.0005,.0016,speck),e=max(.0004,speck),open,x;
        float high=relief(q,near,open),broad=cloud(q*48.+5.),fine=cloud(q*310.);
        // Soil still clings to the part that lay in the ground, and dust to the top.
        float dusty=clamp(max((up.y-.62)*1.5+(broad-.5)*2.2+(fine-.5)*.9,(own.y-body.y)*130.+(broad-.4)*1.8),0.,1.)*.85;
        vec3 slope=(vec3(relief(q+aside[0]*e,near,x),relief(q+aside[1]*e,near,x),relief(q+aside[2]*e,near,x))-high)/e;
        slope-=up*dot(slope,up);
        vec3 m=turn*normalize(up-slope*(1.-.6*dusty));
        // Dust from space has struck every stone that lay open. Such a pit is lined
        // with dark glass, and a pale ring 2.3 times as wide lies round it. Most are
        // 0.1 to 3 mm across: https://ntrs.nasa.gov/citations/19710007860
        float rim;ball(q*74.+3.,.30,.10,rim);
        float ring=(1.-smoothstep(1.3,2.3,rim))*smoothstep(.8,1.1,rim)*near,glass=(1.-smoothstep(.7,1.,rim))*near;
        // Crystals smaller than a millimetre: pale feldspar, black ilmenite.
        float grain=cloud(q*1500.)-.5,tone=1.+(broad-.5)*.30+(fine-.5)*.34+grain*.75*near+ring*.42-glass*.55;
        // A breccia is grey soil with pale and dark splinters in it.
        if(more.w<.5){
          float a,b,c=splinter(q*105.,.8,a),d=splinter(q*230.+3.,.85,b)*near;
          tone=mix(mix(tone*.92,b>.66?1.35+.45*fine:.42+.55*b+.3*fine,d*.9),a>.72?1.25+.35*fine:.45+.55*a+.3*fine,c*.9);
        }
        float g=acos(clamp(dot(moonSun,toEye),-1.,1.)),sunny=min(dot(m,moonSun),dot(n,moonSun)*1.5+.2);sunny=mix(sunny,moonSide(sunny),smoothstep(.4,.9,moonSun.y));
        // Past its own size, or the coarse map would lay steps on its dark side.
        float lit=dot(n,moonSun)>-.2?moonEclipse(world+more.xyz+moonSun*own.w,moonSun,moonSun):0.;
        vec3 stuff=soil*own.x*mix(1.42*tone,1.02+(fine-.5)*.2,dusty)
          // Light from behind the eye reaches the bottom of a hole. Light from the side does not.
          *(1.-mix(.12,.8,smoothstep(.15,1.2,g))*clamp(open,0.,1.)*(1.-dusty));
        float bounce=(${(SHADE/2.6*2).toFixed(5)}+.0012*max(0.,-dot(m.xz,normalize(moonSun.xz)))+.0012*max(0.,-m.y))*min(1.,4.*max(0.,moonSun.y));
        // A crystal face here and there throws the Sun straight back.
        vec3 k=floor(q*1200.);
        float flash=hash(k)>.965?pow(max(dot(normalize(m+(vec3(hash(k+7.),hash(k+13.),hash(k+19.))-.5)*1.4),normalize(moonSun+toEye)),0.),260.)*near*(1.-dusty)*.5:0.;
        vec3 light=sunLight*(moonSoil(sunny,max(dot(m,toEye),.05),g)*lit+bounce*2.6);
        // Without this a stone in the hand was black at night.
        if(earthLight.g>0.)light+=earthLight*(moonSoil(moonSide(dot(m,earth)),max(dot(m,toEye),.05),acos(clamp(dot(earth,toEye),-1.,1.)))+.03);
        gl_FragColor=vec4(stuff*light+sunLight*flash*lit*step(0.,sunny),own.z);
      }`
  })
  const forms=[],spare=[]
  // The lump that rocks.js draws for this stone, with finer faces and a rougher edge.
  function form(k){
    if(forms[k])return forms[k]
    const {position:p}=stoneShape(seedOf(k),3),normal=new Float32Array(p.length),roll=dice(k+5),whole=v=>Math.round(v*2e4)+32768
    const waves=Array.from({length:9},(_,i)=>[...Array.from({length:3},()=>(roll()-.5)*[9,19,38][i%3]),roll()*6.28,[.05,.028,.014][i%3]])
    // A corner belongs to several faces. It is moved once, and its normal is their mean.
    const known=new Map(),who=new Uint16Array(p.length/3),out=[],sum=[]
    for(let i=0,o=0;o<p.length;i++,o+=3){
      const x=p[o],y=p[o+1],z=p[o+2],key=(whole(x)*65536+whole(y))*65536+whole(z);let n=known.get(key)
      if(n===undefined){
        known.set(key,n=known.size);let r=1
        for(const w of waves)r+=w[4]*(Math.abs(Math.sin(w[0]*x+w[1]*y+w[2]*z+w[3]))-.6)
        out.push(r);sum.push(0,0,0)
      }
      who[i]=n;for(let j=0;j<3;j++)p[o+j]*=out[n]
    }
    for(let o=0;o<p.length;o+=9){
      const a=p[o+3]-p[o],b=p[o+4]-p[o+1],c=p[o+5]-p[o+2],d=p[o+6]-p[o],e=p[o+7]-p[o+1],f=p[o+8]-p[o+2],x=b*f-c*e,y=c*d-a*f,z=a*e-b*d
      for(let i=o/3;i<o/3+3;i++){const j=who[i]*3;sum[j]+=x;sum[j+1]+=y;sum[j+2]+=z}
    }
    who.forEach((n,i)=>{const l=Math.hypot(sum[n*3],sum[n*3+1],sum[n*3+2])||1;for(let j=0;j<3;j++)normal[i*3+j]=sum[n*3+j]/l})
    const g=forms[k]=new T.BufferGeometry()
    g.setAttribute('position',new T.BufferAttribute(p,3));g.setAttribute('normal',new T.BufferAttribute(normal,3))
    return g
  }
  const nothing=new T.BufferGeometry()
  for(const name of ['position','normal'])nothing.setAttribute(name,new T.Float32BufferAttribute([0,0,0,0,0,0,0,0,0],3))
  function lump(stone){
    const m=spare.pop()??new T.Mesh(nothing,material),v=m.userData;m.name='stone in flight'
    Object.assign(v,{size:[1,1,1],tone:1,line:0,cover:1,gas:1,beside:new T.Vector3()})
    m.onBeforeRender=()=>{own.value.set(v.tone,v.line,v.cover,v.size[0]*1.1);more.value.set(v.beside.x,v.beside.y,v.beside.z,v.gas);material.uniformsNeedUpdate=true}
    if(stone){
      m.geometry=form(formOf(stone));v.size=[stone.d,stone.d*stone.tall,stone.d*stone.wide]
      Object.assign(v,{tone:stone.tone,line:stone.d*stone.tall*(stone.sunk-.5),gas:lava(stone)?1:0})
      m.scale.set(...v.size);m.visible=true
    }
    moving.add(m)
    return m
  }
  // One is there from the start, so that its shader is ready when it is needed.
  const first=lump();first.visible=false;spare.push(first)

  // The shadow of a stone on its way: small and dark when it is low, as wide as a
  // room and too faint to see when it is high. A stone at rest throws one like all
  // the others (field.js, rocks.js). It keeps this one only on a photograph that is
  // laid on the ground: the soil that would hold its shadow lies below.
  const many=40,flat=new T.InstancedBufferGeometry()
  flat.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0, 1,-1,0, 1,1,0, -1,1,0],3));flat.setIndex([0,1,2,0,2,3])
  const spot=new T.InstancedBufferAttribute(new Float32Array(many*4),4),size=new T.InstancedBufferAttribute(new Float32Array(many*4),4),edge=new T.InstancedBufferAttribute(new Float32Array(many*2),2)
  for(const [name,a] of [['spot',spot],['size',size],['edge',edge]]){a.setUsage(T.DynamicDrawUsage);flat.setAttribute(name,a)}
  flat.instanceCount=0
  const dark=new T.ShaderMaterial({
    uniforms:{moonSun:sun.uniforms.moonSun,eye:u.eye,seenGround:u.seenGround,seenHow:u.seenHow,seenLaid:u.seenLaid},transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4,side:T.DoubleSide,
    blending:T.CustomBlending,blendSrc:T.ZeroFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,
    // spot: middle and darkness. size: half length, half width, slope. edge: how soft, and 1 for a stone at rest.
    vertexShader:`attribute vec4 spot,size;attribute vec2 edge;uniform vec3 moonSun,eye;varying vec2 at,how;${stayCode}
      void main(){
        vec2 s=normalize(moonSun.xz),o=s*position.x*size.x+vec2(-s.y,s.x)*position.y*size.y;
        vec3 p=spot.xyz+vec3(o.x,dot(size.zw,o)+.01,o.y);
        at=position.xy;how=vec2(spot.w*mix(1.,1.-stays(p.xz,0.),edge.y),edge.x);
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:'varying vec2 at,how;void main(){gl_FragColor=vec4(0.,0.,0.,how.x*(1.-smoothstep(1.-how.y,1.,length(at))));}'
  })
  const shades=new T.Mesh(flat,dark);shades.frustumCulled=false;shades.renderOrder=2;shades.visible=false;bare.add(shades)
  let shown=0
  function shadow(x,y,z,half,rest){
    if(shown>=many||sun.direction.y<.02)return
    const {x:sx,y:sy,z:sz}=sun.direction,up=y-ground.height(x,z)
    let way=Math.max(0,up)/sy
    for(let i=0;i<3;i++)way=Math.max(0,y-ground.height(x-sx*way,z-sz*way))/sy
    const blur=.0046*way,wide=half+blur,o=shown++,[nx,ny,nz]=ground.normal(x-sx*way,z-sz*way)
    // On the ground the shadow of something that lies begins at its foot.
    const px=x-sx*way*(rest?.5:1),pz=z-sz*way*(rest?.5:1),long=wide/sy+(rest?way*Math.hypot(sx,sz)*.5-half/sy*.5:0)
    spot.array.set([px,ground.height(px,pz),pz,.95*Math.min(1,(half/wide)**2*1.15)],o*4)
    size.array.set([long,wide,-nx/ny,-nz/ny],o*4);edge.array.set([clamp(blur*2/wide+.18,0,1),rest?1:0],o*2)
  }

  // Where a stone came down or was dug out. 'wide' is the radius of the pit in
  // metres, and 'deep' is 1 for a bowl half as deep as that.
  const dig=(x,z,wide,deep)=>{if(kinds.pit!==undefined)prints.add({x,z,yaw:0,side:1,deep,wide,kind:kinds.pit})}
  // The ground near the eye is put together with its stones in it.
  const redo=(x,z)=>{if((x-eye.x)**2+(z-eye.z)**2<300)field?.touch(x,z)}
  // A stone that was thrown lies among the others from then on: it is drawn with
  // them, it is in the way of the light like them, and it can be picked up again.
  const laid=new Map(),spots=[],native=stones.within
  stones.within=(x,z,reach,least=0,out=[])=>{
    const r=typeof reach==='function'?Infinity:reach
    for(const s of laid.values())if(s.d>=least&&(s.x-x)**2+(s.z-z)**2<r*r)out.push(s)
    return native(x,z,reach,least,out)
  }

  // Boots need not know how high a thing is, or that there is room below the
  // lander: it stands on legs, and only the engine's bell hangs lower.
  const names=['lander','flag','solarwind','seismometer','reflector','tools','way back']
  const tops={lander:3.4,flag:2.2,solarwind:1.5,'way back':5.3},[bx,,bz]=toSite(0,.9,0),bell={x:bx,z:bz,r:.72,base:.4,top:1.4,part:'lander'}
  function solids(){
    const all=(parts??names.map(n=>part(n)).filter(Boolean)).flatMap(p=>(p.solid??[]).map(s=>({top:tops[p.name]??2,...s,...(s.r>1.3?{base:1.2,top:7}:{}),part:p.name})))
    if(part('lander'))all.push(bell)
    return all
  }
  const listeners=new Set(),say=(what,f,mark)=>{for(const fn of listeners)fn(what,f,mark)}
  const X=new T.Vector3(1,0,0),Y=new T.Vector3(0,1,0),axis=new T.Vector3(),way=new T.Vector3(),eye=new T.Vector3(),at=new T.Vector3(),hand=new T.Vector3()
  const turn=new T.Quaternion(),still=new T.Quaternion(),gaze=new T.Quaternion(),grip=new T.Quaternion().setFromEuler(new T.Euler(.10,.35,-.16)),lean=new T.Euler(),roll=dice(47)
  const flights=createFlights({
    height:ground.height,normal:(x,z)=>ground.normal(x,z),roll:dice(11),solids,
    tell(what,f,mark){
      if(what==='touch'&&mark.on==='ground'){
        const into=Math.max(0,-mark.vy),kg=Math.cbrt(f.kilos)
        part('dust')?.burst?.({x:mark.x,y:ground.height(mark.x,mark.z),z:mark.z,vx:mark.vx,vy:mark.vy,vz:mark.vz,amount:f.kilos*2})
        dig(mark.x,mark.z,clamp(f.d*(.5+.045*into)+.012*kg,.02,.14),clamp(.2+.085*into,0,1))
        // Boots bring down a visitor and a suit, about 160 kg by estimate. A stone
        // counts for as much less, so the needle feels it only from close by.
        part('seismometer')?.feel?.(mark.x,mark.z,f.kilos*into/160)
      }
      if(what==='touch'&&mark.part)part(mark.part)?.nudge?.(mark.vx,mark.vz,clamp(f.kilos*mark.speed/5,.05,.8))
      if(what==='lying'){
        const {d,wide,tall,tone,shape}=f.stone
        laid.set(f.id,{x:f.x,z:f.z,d,wide,tall,tone,shape,yaw:f.yaw+YOURS,sunk:f.sunk,id:f.id})
        redo(f.x,f.z)
        if(f.length>1)spots.push({id:f.id,x:f.x,y:f.y,z:f.z,r:Math.max(.25,d*1.5),name:'Your stone',kind:'reconstructed',until:GONE,
          line:`It flew ${f.length.toFixed(f.length<10?1:0)} m in ${f.air.toFixed(1)} seconds. At home the same throw would end after ${f.home.toFixed(1)} m.`,
          source:'Worked out from the speed and the direction of your throw, without air in both places.'})
        // Without the others there is nobody to draw it but this file.
        if(rocks){rocks.touch();f.mesh.visible=false;spare.push(f.mesh);f.mesh=null}
      }
      say(what,f,mark)
    }
  })
  let held=null,body=null,seen=null,made=0,waited=0
  // Called with a camera, with where the visitor stands and a camera, or with both in one.
  const lens=(a,b)=>[a,b,a?.eye,a?.camera].find(o=>o?.isCamera)??seen

  // How a stone turns until its next touch. Nothing can change its spin in between.
  function spin(f){
    f.seen=f.state==='rolling'?f.roll:f.arc;f.turn.copy(f.mesh.quaternion)
    const {vx,vz}=f.state==='rolling'?{vx:f.roll.way[0],vz:f.roll.way[1]}:f.arc
    axis.set(vz,0,-vx);if(axis.lengthSq()<1e-6)axis.copy(X)
    if(f.state==='rolling'){
      f.axis.copy(axis.normalize());f.rate=1/(f.d*.42)
      still.setFromAxisAngle(f.axis,-f.roll.far*f.rate).multiply(turn.setFromAxisAngle(Y,f.yaw))
      f.turn.multiply(still.invert())
    }else{
      f.axis.copy(axis.normalize()).add(at.set(roll()-.5,roll()-.5,roll()-.5).multiplyScalar(1.3)).normalize()
      f.rate=reduced()?0:Math.PI*2*(.7+.6*roll())*(f.hops||roll()<.5?1:-1)
    }
  }
  function draw(f,camera){
    if(!f.mesh)return
    if(f.seen!==(f.state==='rolling'?f.roll:f.arc))spin(f)
    const m=f.mesh,q=m.quaternion
    if(f.state==='flying')q.setFromAxisAngle(f.axis,f.rate*f.age).multiply(f.turn)
    else{
      // It comes to rest on the side on which it will lie.
      still.setFromAxisAngle(f.axis,-f.left*f.rate).multiply(turn.setFromAxisAngle(Y,f.yaw))
      q.copy(f.turn).slerp(turn.identity(),smooth(0,1,f.age/f.ends)).multiply(still)
    }
    m.position.set(f.x,f.y,f.z)
    // Smaller than a pixel and a half it would flicker, so it is drawn that wide
    // and as much fainter.
    const pixel=camera?m.position.distanceTo(eye)*2/(camera.projectionMatrix.elements[5]*film.uniforms.size.value.y):0
    const grow=Math.max(1,1.6*pixel/f.d),[a,b,c]=m.userData.size
    m.scale.set(a*grow,b*grow,c*grow);m.userData.cover=1/grow**2
    m.userData.beside.copy(f.beside).multiplyScalar(clamp(1-f.seconds*4,0,1))
  }

  // strength runs from 0, which only opens the hand, to 1. The stone goes where
  // the visitor looks, a little higher when they look level, and it keeps the
  // speed they have themselves.
  function release(a,strength=a?.strength??.6){
    const view=lens(a)
    if(!held||!view)return null
    const {stone,mesh}=held,e=view.matrixWorld.elements
    way.set(-e[8],-e[9],-e[10]).normalize()
    const look=Math.asin(clamp(way.y,-1,1)),go=Math.hypot(way.x,way.z)||1,open=strength<.02
    const speed=open?.3:speedOf(strength,held.kilos),up=open?0:Math.min(1.5,look+.35*clamp(1-Math.abs(look)/.8,0,1)),c=Math.cos(up)*speed/go
    const f=flights.launch(stone,mesh.position.x,mesh.position.y,mesh.position.z,way.x*c+(body?.vx??0),Math.sin(up)*speed+(body?.air?body.vy??0:0),way.z*c+(body?.vz??0))
    Object.assign(f,{mesh,axis:new T.Vector3(1,0,0),turn:new T.Quaternion(),rate:0,beside:mesh.userData.beside.clone()})
    held=null
    return f
  }
  return {
    flights:flights.list,
    // fn(what,flight,touch) hears 'left', 'touch' and 'lying'. Returns its own end.
    watch(fn){listeners.add(fn);return ()=>listeners.delete(fn)},
    // What is in the hand, or null. Its mesh says where: a glove can reach for it.
    get held(){return held&&{id:held.stone.id,d:held.stone.d,kilos:held.kilos,stone:held.stone,mesh:held.mesh}},
    // The longest way from a hand to the first touch of the ground, in metres.
    best:()=>flights.list.reduce((far,f)=>f.touches[0]?.on==='ground'?Math.max(far,f.length):far,0),
    // The stone in the middle of the view, or close to it, that a hand can reach.
    nearest(a,b){
      const view=lens(a,b)
      if(held||!view)return null
      const e=view.matrixWorld.elements
      eye.set(e[12],e[13],e[14]);way.set(-e[8],-e[9],-e[10]).normalize()
      let best=null,least=1
      for(const s of stones.within(eye.x,eye.z,REACH,LEAST)){
        if(s.d>MOST)continue
        const y=ground.height(s.x,s.z)+s.d*s.tall*(.5-s.sunk)
        at.set(s.x,y,s.z).sub(eye);const along=at.dot(way)
        const off=at.addScaledVector(way,-along).length()/(s.d*.7+.11)
        if(along>0&&off<least){least=off;best={s,y}}
      }
      if(!best)return null
      const {s,y}=best,weight=kilos(s),grams=k=>k<.1?Math.max(1,Math.round(k*1e3)):Math.round(k*100)*10
      form(formOf(s))
      // Where a stone lies and how large it is may be measured. What it is made of never is.
      const real=s.id.startsWith('photographed')
      return {id:s.id,x:s.x,y,z:s.z,r:s.d/2,d:s.d,kilos:weight,stone:s,name:lava(s)?'A piece of lava':'A breccia',kind:real?'measured':'reconstructed',
        line:`${lava(s)?'Gas left the holes while it was still liquid.':'Soil and splinters, pressed together by an impact.'} ${grams(weight)} g, and in the hand as light as ${grams(weight*GRAVITY/9.80665)} g at home.`,
        source:real?'Place, width and height come from the crew’s photographs. What it is made of, and so its weight, is a guess: five of the twelve larger rocks in the first bag were lava.'
          :'Sizes and numbers of stones follow the counts made from the pictures of Surveyor, and five of the twelve larger rocks in the first bag were lava. This one is made up.'}
    },
    take(target){
      const s=target?.stone??target
      if(!s||held||stones.gone.has(s.id)||s.d>MOST)return null
      if(!laid.delete(s.id))stones.gone.add(s.id)
      else{const i=spots.findIndex(p=>p.id===s.id);if(i>=0)spots.splice(i,1)}
      const mesh=lump(s),y=ground.height(s.x,s.z)+s.d*s.tall*(.5-s.sunk)
      mesh.position.set(s.x,y,s.z);mesh.quaternion.setFromAxisAngle(Y,s.yaw)
      held={stone:s,kilos:kilos(s),mesh,age:0,from:mesh.position.clone(),lay:mesh.quaternion.clone(),fresh:true}
      rocks?.touch();dig(s.x,s.z,s.d*.55,clamp(s.sunk*s.tall*1.4,.1,1));redo(s.x,s.z)
      return s
    },
    release,
    laid,spots,uniforms,
    update(dt,{camera,here}={}){
      body=here??null;seen=camera??seen
      if(!camera)return
      // The shapes are made one by one during the first steps outside.
      if(here&&made<FORMS&&++waited%15===0)form(made++)
      // Nothing is taken home. Whoever goes in lets go of it.
      if(!here&&held)release(camera,0)
      const e=camera.matrixWorld.elements
      eye.set(e[12],e[13],e[14])
      flights.update(dt)
      shown=0
      for(let i=flights.list.length;i--;){
        const f=flights.list[i]
        if(f.state!=='lying'||!rocks)draw(f,camera)
        if(f.state!=='lying')shadow(f.x,f.y-f.rest*.4,f.z,f.d*.42,false)
        else if(laid.has(f.id))shadow(f.x,f.y+f.rest*.7,f.z,f.d*.42,true)
      }
      shades.visible=shown>0
      if(shown){flat.instanceCount=shown;for(const a of [spot,size,edge]){a.clearUpdateRanges();a.addUpdateRange(0,shown*a.itemSize);a.needsUpdate=true}}
      if(!held)return
      // Low on the right, wherever that is on this screen. The hand follows the
      // eye a little late, and later with a heavy stone: it still has all its mass.
      camera.getWorldQuaternion(gaze)
      if(held.fresh){held.gaze=gaze.clone();held.last=eye.clone();held.sway=new T.Vector3();held.fresh=false}
      held.gaze.slerp(gaze,reduced()?1:1-Math.exp(-dt/(.035+.05*Math.min(1.5,held.kilos))))
      const p=camera.projectionMatrix.elements,far=.29+held.stone.d*.85,wide=far/p[0],high=far/p[5]
      // With every step it stays behind a little and catches up.
      at.copy(eye).sub(held.last);held.last.copy(eye)
      if(reduced()||at.lengthSq()>.25)held.sway.set(0,0,0)
      else held.sway.addScaledVector(at,-.3).multiplyScalar(Math.exp(-8*dt)).clampLength(0,.05)
      hand.set(Math.min(.30,wide*.58),-Math.min(.28,high*.64),-far).applyQuaternion(held.gaze).add(eye).add(held.sway)
      held.age+=dt
      const k=reduced()?1:smooth(0,.55,held.age),m=held.mesh
      // Its upper side stays up, so that it catches light from in front as well.
      lean.setFromQuaternion(held.gaze,'YXZ');lean.x*=.4;lean.z=0
      m.position.lerpVectors(held.from,hand,k);m.quaternion.setFromEuler(lean).multiply(grip);if(k<1)m.quaternion.slerp(held.lay,1-k)
      // The body stands between the Sun and what is held on its far side. An arm
      // would hold a stone out into the light, further than a screen can show. So
      // the light is looked up there. The arm of the shadow reaches as far: hands.js.
      const {x:sx,z:sz}=sun.direction,l=Math.hypot(sx,sz)||1,ox=hand.x-here.x,oz=hand.z-here.z,off=(oz*sx-ox*sz)/l,clear=.46+held.stone.d/2
      if(!held.side||off*held.side<-.06)held.side=off<0?-1:1
      const go=ox*sx+oz*sz<.1&&Math.abs(off)<clear?held.side*clear-off:0
      m.userData.beside.lerp(at.set(-sz/l*go,0,sx/l*go),1-Math.exp(-8*dt))
    },
    dispose(){
      stones.within=native;listeners.clear()
      for(const f of flights.list)f.mesh?.removeFromParent()
      for(const m of [...spare,held?.mesh])m?.removeFromParent()
      shades.removeFromParent();for(const g of [...forms,nothing,flat])g?.dispose()
      material.dispose();dark.dispose()
    }
  }
}
