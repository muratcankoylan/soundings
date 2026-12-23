// Dust in flight. There is no air here, so a grain that leaves the ground comes
// back on a true arc, the finest as soon as the coarsest. Nothing hangs: a sheet
// opens, breaks up into streaks, and all of it is down within two seconds.
//
// Grains that leave one spot in one direction at different speeds stay on one
// straight line, and the whole line falls as one. So a piece of a sheet is known
// from its two edges: where they begin, and the fastest grain on each. The
// graphics card finds the four corners from place, speed and time. The slowest
// grains are down first, and the piece ends where they lie.
//
// Reported from this place: Aldrin kicked the soil at 110:20:06 and saw that most
// grains left at about the same angle and speed, so that a large part of them came
// down at one distance. Technical air-to-ground transcript, printed page 393.
// Photographed: the dust that flew ahead of a boot, a frame of the 16 mm film in
// https://www.nasa.gov/wp-content/uploads/static/history/alsj/a11/a11.mobility.html
// Measured: the dust behind the car of Apollo 16 flew on true arcs, Hsu and
// Horanyi, https://doi.org/10.1119/1.3699957. A tenth to a fifth of the soil, by
// weight, is finer than 0.02 mm, https://arxiv.org/abs/2408.05823.
// Estimated: how fast the grains leave and how many there are.
import {GRAVITY,clamp,dice} from './frame.js'
import {soilCode} from './regolith.js'
import {shadowCode} from './sun.js'

// The numbers of one piece, in fours. First edge: place and moment of birth, then
// the speed of its fastest grain and how many seconds that one flies. Second edge:
// place and moment counted from the first, then again speed and seconds. The two
// directions in radians, how many square metres of light its grains stop, and half
// the size of a crumb that flies alone. Slope of the ground, and two to spare.
export const SIZE=24
// Where a grain is t seconds after it left. 'share' is its speed as a part of the
// fastest one's. The shader and the tests use the same sum.
export const arcCode=`vec3 arc(vec3 from,vec3 way,float share,float t){return from+way*(share*t)-vec3(0.,${(GRAVITY/2).toFixed(4)}*t*t,0.);}`
export function arc(a,o,share,t,second=false){
  const v=o+(second?12:4),at=i=>a[o+i]+(second?a[o+8+i]:0)+a[v+i]*share*t
  return [at(0),at(1)-GRAVITY/2*t*t,at(2)]
}
// Most soil leaves in one low sheet, some of it steeper and slower, some flat.
// Share of the pieces, of the soil, of the lift and of the speed.
const sheets=[[.5,.6,1,1],[.3,.27,1.45,.74],[.2,.13,.55,.9]]

// Writes 'many' pieces that leave from round the foot of something, and returns
// the moment when the last grain is down. 'ahead' is the direction in which most
// go, 'open' how far they spread to either side of it, 'back' how much slower
// they are behind, 'rise' how steeply they leave and 'flare' how much steeper at
// the sides. No grain goes past 'reach' or above 'high'. 'loose' is the share of
// single crumbs.
export function fan(out,from,many,{x,y,z,now=0,ahead=[0,-1],open=Math.PI,fast=1,back=0,rise=.45,flare=0,area=.1,reach=1.2,high=.4,lasting=.06,foot=[.03,.03],yaw=0,carry=[0,0],loose=.28},{height,normal},roll){
  const [nx,ny,nz]=normal(x,z),slope=[-nx/ny,-nz/ny],rx=Math.cos(yaw),rz=-Math.sin(yaw)
  let until=now,o=from*SIZE
  function edge(turn,lift,speed,born,wide=1){
    const u=Math.cos(turn),v=Math.sin(turn),hx=ahead[0]*u-ahead[1]*v,hz=ahead[1]*u+ahead[0]*v
    lift=clamp(lift+flare*v*v,.12,1.4);speed*=fast*(1-back*(1-u)/2)
    speed*=Math.sqrt(Math.min(1,reach*GRAVITY/(speed*speed*Math.sin(2*lift)+1e-6),2*GRAVITY*high/((speed*Math.sin(lift))**2+1e-6)))
    // The sheet stands on the slope, not on the horizon.
    const tilt=-(nx*hx+nz*hz)/ny,s=Math.sin(lift),k=Math.cos(lift)/Math.hypot(1,tilt)
    const vx=speed*(hx*k+nx*s)+carry[0],vy=speed*(tilt*k+ny*s),vz=speed*(hz*k+nz*s)+carry[1]
    // It comes from under the edge of the sole.
    const across=hx*rx+hz*rz,along=-hx*rz+hz*rx,far=wide/Math.hypot(across/foot[0],along/foot[1])
    const px=x+hx*far,pz=z+hz*far,py=y+slope[0]*hx*far+slope[1]*hz*far
    // How long it flies follows from where it lands, not from the slope here.
    let air=2*(vy-slope[0]*vx-slope[1]*vz)/GRAVITY
    air=(vy+Math.sqrt(Math.max(0,vy*vy-2*GRAVITY*(height(px+vx*air,pz+vz*air)-py))))/GRAVITY
    air=clamp(air,.02,2*Math.hypot(vx,vy,vz)/GRAVITY)
    until=Math.max(until,born+air)
    return [px,py,pz,born,vx,vy,vz,air]
  }
  const put=(...n)=>{out.set(n,o);o+=SIZE}
  const single=Math.round(many*loose);let left=many-single
  sheets.forEach(([part,soil,steep,quick],i)=>{
    const n=i===2?left:Math.round((many-single)*part),[a,b,c,d,e]=Array.from({length:5},()=>roll()*6.28),seed=roll()*20
    left-=n
    // Uneven from the start: whatever is slower here is a fold a moment later.
    const at=k=>{
      const turn=open*(2*k/n-1)
      return [turn,...edge(turn,rise*steep+.07*Math.sin(2*turn+a)+.05*Math.sin(5*turn+b),quick*(.9+.06*Math.sin(3*turn+c)+.04*Math.sin(7*turn+d)),now+lasting*(.5+.5*Math.sin(turn+e)),.8+.1*i)]
    }
    let p=at(0)
    for(let k=1;k<=n;k++){
      const q=at(k),m=(p[0]+q[0])/2/open
      put(...p.slice(1),q[1]-p[1],q[2]-p[2],q[3]-p[3],q[4]-p[4],...q.slice(5),
        seed+p[0],seed+q[0],area*soil/n*(open<3?1.25*(1-m**4):1),0,...slope,0,0)
      p=q
    }
  })
  for(let i=0;i<single;i++){
    const p=edge(open*(2*roll()-1),rise+(roll()+roll()-1)*.6,.45+.55*roll(),now+lasting*roll(),.5+.5*roll()),half=.0004+.0034*roll()**5
    put(...p,0,0,0,0,...p.slice(4),0,0,half*half*3.14,half,...slope,0,0)
  }
  return until
}

export function create({T,ground,sun,regolith,film,bare,quality='high',reduced=()=>false}){
  const [most,few,many]={low:[360,42,54],medium:[900,84,108],high:[1700,150,190]}[quality]??[1700,150,190]
  const roll=dice(1969),site={height:ground.height,normal:(x,z)=>ground.normal(x,z)}
  const numbers=new T.InstancedInterleavedBuffer(new Float32Array(most*SIZE),SIZE);numbers.setUsage(T.DynamicDrawUsage)
  const shape=new T.InstancedBufferGeometry()
  shape.setAttribute('position',new T.Float32BufferAttribute([0,-1,0, 1,-1,0, 1,1,0, 0,1,0],3));shape.setIndex([0,1,2,0,2,3])
  ;['from','wayA','next','wayB','look','land'].forEach((name,i)=>shape.setAttribute(name,new T.InterleavedBufferAttribute(numbers,4,i*4)))
  shape.instanceCount=0
  const u=regolith.uniforms,uniforms={...sun.uniforms,eye:u.eye,soil:u.soil,sunLight:u.sunLight,now:{value:0},size:film.uniforms.size}
  // What both drawings need: the corner of a piece at this vertex, and the grains
  // on it as seen from one side.
  const start=`attribute vec4 from,wayA,next,wayB,look,land;uniform float now;uniform vec2 size;uniform vec3 moonSun,eye;
    varying vec4 along,what;
    ${arcCode}
    bool corner(out vec3 at,out float span,out vec3 off){
      vec2 t=max(vec2(now-from.w,now-from.w-next.w),0.),low=min(t/vec2(wayA.w,wayB.w),1.);
      if(t.x+t.y<=0.||low.x+low.y>=2.)return false;
      if(position.x>.5)low=vec2(1.);
      vec3 from2=from.xyz+next.xyz,a=arc(from.xyz,wayA.xyz,low.x,t.x),b=arc(from2,wayB.xyz,low.y,t.y);
      float s=position.y<0.?low.x:low.y,u=position.y*.5+.5,wide=length(b-a)+1e-4;
      vec3 way=u<.5?wayA.xyz:wayB.xyz;
      at=u<.5?a:b;off=normalize(cross(vec3(-way.z,0.,way.x),way)+vec3(0.,1e-6,0.));
      // How many square metres all speeds between both edges would take up.
      span=length(cross(arc(from2,wayB.xyz,s,t.y)-arc(from.xyz,wayA.xyz,s,t.x),(wayA.xyz*t.x+wayB.xyz*t.y)*.5));
      // A piece is narrow at one end. Weighed by its width, a direction stays straight.
      along=vec4(u*wide,wide,s,position.x);
      return true;
    }
    // More grains stand in line where a sheet is seen at a slant. It is some
    // centimetres thick, so its very edge is soft and not a bright wire.
    void slant(float span,float c,float soft){what=vec4(look.xy,look.z*smoothstep(.02,soft,c),span*max(c,.34)+2e-5);}`
  // How many grains stand behind one another here.
  const depth=`
    varying vec4 along,what;
    float crumb(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
    float crumbs(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(crumb(i),crumb(i+vec2(1.,0.)),f.x),mix(crumb(i+vec2(0.,1.)),crumb(i+1.),f.x),f.y);}
    float depth(){
      float a=mix(what.x,what.y,along.x/along.y),s=along.z,w=max(fwidth(a),1e-5);
      // Some directions got more speed than others, so the front is a row of
      // fingers, broad ones and thin ones, and some directions got hardly any soil.
      float rough=crumbs(vec2(a*1.7,5.)),tip=mix(.34,1.,rough*.5+crumbs(vec2(a*5.3,3.))*.36+crumbs(vec2(a*17.,9.))*.14),y=s/tip;
      if(y>=1.)return 0.;
      // Most grains are nearly as fast as the fastest beside them.
      float n=22.*y*y*(1.-y)*(1.-y)*smoothstep(0.,.5,along.w)*mix(.1,1.7,crumbs(vec2(a*2.9,14.))*rough*2.);
      // Streaks: soil that lay together flies together, and is drawn out along its
      // way. They belong to the grains, so they widen as the sheet does.
      float b=crumbs(vec2(a*17.,s*2.6+a*3.)),c=crumbs(vec2(a*58.,s*7.)),d=crumbs(vec2(a*190.,s*26.)),e=crumbs(vec2(a*610.,s*150.));
      n*=mix(1.,.35+1.7*b*b,1.-smoothstep(.02,.06,w))*mix(1.,.45+1.5*c*c,1.-smoothstep(.006,.017,w))*mix(1.,.5+1.4*d*d,1.-smoothstep(.0018,.0052,w))*mix(1.,.4+1.6*e*e,1.-smoothstep(.0006,.0016,w));
      return n*what.z;
    }`
  const veil=new T.ShaderMaterial({
    uniforms,defines:{SEARCH:2,TAPS:3},transparent:true,depthWrite:false,side:T.DoubleSide,
    blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,
    vertexShader:`${start}
      varying vec2 light;vec2 moonOwn;
      ${soilCode}${shadowCode.replace('gl_FragCoord.xy','moonOwn')}
      void main(){
        gl_Position=vec4(0.,0.,2.,1.);
        vec3 here,off;float span,lump=1.;
        if(look.w>0.){
          float t=now-from.w;if(t<=0.||t>=wayA.w)return;
          // A crumb alone, drawn out as far as it goes while a shutter is open for
          // 1/125 of a second. Never smaller than a pixel, but then as much paler.
          vec3 p=(viewMatrix*vec4(arc(from.xyz,wayA.xyz,1.,max(0.,t-.008)),1.)).xyz,q=(viewMatrix*vec4(arc(from.xyz,wayA.xyz,1.,t),1.)).xyz,d=q-p,e=normalize(q);
          d-=e*dot(d,e);
          float wire=length(d),r=max(look.w*1.2,-q.z*1.5/(projectionMatrix[1][1]*size.y));
          vec3 u=wire>1e-5?d/wire:normalize(cross(e,vec3(.31,.95,.02))),v=cross(e,u);
          along=vec4(position.x>.5?wire+r:-r,position.y*r,wire,r);
          what=vec4(0.,0.,min(1.,look.z/(2.2*r*r+1.6*r*wire)),-1.);
          here=arc(from.xyz,wayA.xyz,1.,t);lump=0.;
          gl_Position=projectionMatrix*vec4((position.x>.5?q:p)+u*(position.x*2.-1.)*r+v*position.y*r,1.);
        }else{
          if(!corner(here,span,off))return;
          slant(span,abs(dot(off,normalize(eye-here))),.30);
          gl_Position=projectionMatrix*viewMatrix*vec4(here,1.);
        }
        moonOwn=here.xz*911.;
        float g=acos(clamp(dot(moonSun,normalize(eye-here)),-1.,1.)),lit=moonEclipse(here,moonSun,moonSun);
        // The ground shines round the shadow of your head because each grain hides
        // its own shadow there. Grains that fly apart have none to hide.
        light.x=moonPhase(max(g,.35))*lit*mix((sin(g)+(3.14159-g)*cos(g))/3.14159,1.,lump);
        // The finest grains bend light round themselves by a few degrees, so a
        // sheet before the Sun is a bright veil. The share falls with the cube of
        // the angle, as for all small round things. How many are loose is a guess.
        float bent=3.14159-g;
        light.y=.018/pow(bent*bent+.014,1.5)*lit*lump;
      }`,
    fragmentShader:`uniform vec3 soil,sunLight;varying vec2 light;${depth}
      void main(){
        float t,a;
        if(what.w<0.){
          a=what.z*(1.-smoothstep(.5,1.,length(vec2(max(max(-along.x,along.x-along.z),0.),along.y))/along.w));t=a*2.;
        }else{t=min(depth()/what.w,8.);a=1.-exp(-t);}
        if(a<.002)discard;
        // Light goes in and comes out again, so it is held up twice.
        gl_FragColor=vec4(soil*sunLight*light.x*(1.-exp(-2.*t))+sunLight*light.y*t*exp(-1.6*t)+soil*.012*a,a);
      }`
  })
  // The same sheet as the Sun lays it on the ground. With the light behind you
  // the dust is hard to see, and its shadow is not.
  const shade=new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4,
    blending:T.CustomBlending,blendSrc:T.ZeroFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,
    vertexShader:`${start}
      void main(){
        gl_Position=vec4(0.,0.,2.,1.);
        // Along the light down to the slope from which the sheet rose.
        float sink=moonSun.y-land.x*moonSun.x-land.y*moonSun.z,span;vec3 at,off;
        if(look.w>0.||sink<.03||!corner(at,span,off))return;
        vec3 h=at-from.xyz;
        at-=moonSun*max(0.,h.y-land.x*h.x-land.y*h.z)/sink;
        slant(span,abs(dot(off,moonSun)),.45);
        gl_Position=projectionMatrix*viewMatrix*vec4(at+vec3(0.,.008,0.),1.);
      }`,
    fragmentShader:`${depth}void main(){float a=1.-exp(-depth()/what.w);if(a<.002)discard;gl_FragColor=vec4(0.,0.,0.,a);}`
  })
  const meshes=[[veil,3],...(quality==='low'?[]:[[shade,1]])].map(([material,order])=>{
    const m=new T.Mesh(shape,material);m.frustumCulled=false;m.visible=false;m.renderOrder=order;m.name='dust';bare.add(m)
    return m
  })

  // Every fan has its own stretch of the buffer. A new one takes the lowest that
  // is free, so the card is never handed grains that have long been down.
  const flying=[]
  function show(){
    const last=flying.at(-1)
    shape.instanceCount=last?last.from+last.many:0
    for(const m of meshes)m.visible=!!last
  }
  function send(many,how){
    if(reduced())many=Math.ceil(many/3)
    let from=0,i=0
    for(;i<flying.length&&from+many>flying[i].from;i++)from=flying[i].from+flying[i].many
    if(from+many>most)return 0
    how.y??=ground.height(how.x,how.z)
    const until=fan(numbers.array,from,many,{...how,now:uniforms.now.value,area:how.area*(reduced()?1/3:1)},site,roll)
    flying.splice(i,0,{from,many,until})
    numbers.addUpdateRange(from*SIZE,many*SIZE);numbers.needsUpdate=true
    show()
    return many
  }
  const sole=[.078,.16]
  let leaping=false
  return {
    // One touch of a boot, as gait.js reports it. A pace throws a low fan forward
    // and to both sides, a little more to its own. A landing after a leap throws a
    // ring, half by each boot. Returns how many pieces fly.
    kick({x,y,z,vx=0,vz=0,impact=.4,leap=false,yaw=0,side=0,kind}){
      const go=Math.hypot(vx,vz),turn=go>.08?Math.atan2(-vx,-vz):yaw,out=turn-side*.22,scuff=kind==='scuff'
      if(leap)return send(many,{x,y,z,yaw,ahead:[-Math.sin(turn),-Math.cos(turn)],foot:sole,open:Math.PI,back:.2,fast:.6+.5*impact,rise:.34,area:.085+.11*impact,reach:1.7,high:.26,lasting:.12,loose:.45,carry:[vx*.22,vz*.22]})
      return send(scuff?many:few,{x,y,z,yaw,ahead:[-Math.sin(out),-Math.cos(out)],foot:sole,open:2,back:.55,fast:.62+.34*go+.6*impact+(scuff?.2:0),rise:.46,flare:.25,area:(.05+.105*go)*(scuff?2.2:1),lasting:.08})
    },
    // What a stone throws up where it strikes: a small crown, a little stronger on
    // the far side. An amount of 1 is a stone of half a kilogram.
    burst({x,y,z,vx=0,vy=-1,vz=0,amount=1}){
      const go=Math.hypot(vx,vz),speed=Math.hypot(go,vy),wide=.02+.03*Math.cbrt(amount)
      return send(amount*speed>1?many:few,{x,y,z,ahead:go>.05?[vx/go,vz/go]:[1,0],foot:[wide,wide],open:Math.PI,back:.45*go/(speed+.01),fast:Math.min(2.4,.35+.2*speed),
        rise:.8,area:Math.min(1.2,.07*amount*speed),reach:3,high:1.2,lasting:.05,loose:.4})
    },
    get flying(){return flying.reduce((n,f)=>n+f.many,0)},
    numbers,shape,uniforms,
    update(dt,{here}={}){
      // Soil that clings to the soles is shaken off by the push of a leap. It has
      // the speed of the boot, and rises and falls beside it.
      const up=!!here?.leap
      if(up&&!leaping&&!reduced())send(Math.ceil(few/3),{x:here.x,z:here.z,yaw:here.yaw??0,foot:[.22,.16],open:Math.PI,fast:Math.min(2.2,here.vy*.75),rise:1.3,area:.012,reach:.5,high:1.6,lasting:.04,carry:[here.vx,here.vz],loose:.7})
      leaping=up
      if(!flying.length)return
      uniforms.now.value+=dt
      const now=uniforms.now.value,before=flying.length
      for(let i=before;i--;)if(flying[i].until<=now)flying.splice(i,1)
      if(flying.length<before)show()
      // Small numbers are exact numbers.
      if(!flying.length)uniforms.now.value=0
    },
    dispose(){for(const m of meshes)m.removeFromParent();shape.dispose();veil.dispose();shade.dispose()}
  }
}
