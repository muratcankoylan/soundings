// The stones as solid things. Near ones hide part of the ground and turn a
// bright and a dark side. Their shadows are already in the soil; only the large
// ones far away bring their own.
import {stoneShape} from './stones.js'
import {soilCode,heightCode} from './regolith.js'
import {witnessCode} from './witness.js'
import {shadowCode} from './sun.js'

export function createRocks({T,ground,stones,regolith,sun,quality='high'}){
  const group=new T.Group();group.name='stones'
  const scale=quality==='high'?1:quality==='medium'?.75:.5,u=regolith.uniforms
  const uniforms={...sun.uniforms,moonNear:u.moonNear,moonWide:u.moonWide,moonFar:u.moonFar,eye:u.eye,soil:u.soil,sunLight:u.sunLight,earth:u.earth,earthLight:u.earthLight,seenGround:u.seenGround,seenHow:u.seenHow,shapeB:u.shapeB}
  const material=new T.ShaderMaterial({
    uniforms,defines:{SEARCH:4,TAPS:quality==='low'?4:8},
    vertexShader:`attribute vec4 place,look;uniform float moonSunTangent;varying vec3 world,face;varying float tone,foot,sunlit;
      ${heightCode}
      void main(){
        // A stone that lies in the shadow of a hill or of a crater wall is dark too.
        sunlit=smoothstep(-.012,.012,moonSunTangent-moonShape(place.xz).y);
        // place: middle and turn. look: width, share across, height, brightness.
        vec3 size=vec3(look.x,look.z,look.x*look.y),p=position*size,n=normalize(normal/size);
        float c=cos(place.w),s=sin(place.w);
        p=vec3(p.x*c+p.z*s,p.y,-p.x*s+p.z*c);n=vec3(n.x*c+n.z*s,n.y,-n.x*s+n.z*c);
        world=p+place.xyz;face=n;tone=look.w;foot=position.y;
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader:`uniform vec3 eye,moonSun,soil,sunLight,earth,earthLight;uniform sampler2D shapeB;varying vec3 world,face;varying float tone,foot,sunlit;
      ${shadowCode}${soilCode}${witnessCode}
      void main(){
        vec3 n=normalize(face),toEye=normalize(eye-world);
        // Pits and grains, taken from the soil and laid on from the side that a face looks to.
        vec3 a=abs(n);float top=step(max(a.x,a.z),a.y),side=step(a.z,a.x);
        vec2 s=texture2D(shapeB,mix(mix(world.xy,world.zy,side),world.xz,top)*.3).yz*.8;
        n=normalize(n-mix(mix(vec3(s,0.),vec3(0.,s.yx),side),vec3(s.x,0.,s.y),top));
        float g=acos(clamp(dot(moonSun,toEye),-1.,1.)),sunny=dot(n,moonSun);
        float lit=sunny>0.&&sunlit>0.?sunlit*moonEclipse(world,n,moonSun):0.;
        // Bare rock is a little brighter than the dust, and dust lies on top of it.
        vec3 stuff=soil*tone*mix(1.42,1.02,smoothstep(.45,.9,n.y));
        float bounce=(.0024+.011*max(0.,-dot(n.xz,normalize(moonSun.xz)))+.006*max(0.,-n.y))*smoothstep(-.6,.1,foot);
        // Under a high light the ground is bright all round a stone and close up to it.
        bounce=mix(bounce,.0085+.0095*max(0.,-n.y),smoothstep(.4,.9,moonSun.y));
        vec3 c=sunLight*(moonSoil(sunny,max(dot(n,toEye),.05),g)*lit+bounce*2.6);
        if(earthLight.g>0.)c+=earthLight*moonSoil(dot(n,earth),max(dot(n,toEye),.05),acos(clamp(dot(earth,toEye),-1.,1.)));
        gl_FragColor=witness(stuff*c,world);
      }`
  })
  const levels=[{detail:2,from:.15,shapes:4,most:Math.round(900*scale)},{detail:1,from:0,shapes:4,most:Math.round(2400*scale)}]
  const batches=levels.flatMap(({detail,from,shapes,most},l)=>Array.from({length:shapes},(_,k)=>{
    const {position,normal}=stoneShape(l*10+k,detail),geometry=new T.InstancedBufferGeometry()
    geometry.setAttribute('position',new T.BufferAttribute(position,3));geometry.setAttribute('normal',new T.BufferAttribute(normal,3))
    const place=new T.InstancedBufferAttribute(new Float32Array(most*4),4),look=new T.InstancedBufferAttribute(new Float32Array(most*4),4)
    place.setUsage(T.DynamicDrawUsage);look.setUsage(T.DynamicDrawUsage)
    geometry.setAttribute('place',place);geometry.setAttribute('look',look);geometry.instanceCount=0
    const mesh=new T.Mesh(geometry,material);mesh.frustumCulled=false;group.add(mesh)
    return {l,k,from,most,place,look,geometry,count:0}
  }))
  // A long shadow behind each large stone that lies beyond the composed ground.
  const strip=new T.InstancedBufferGeometry(),many=700
  strip.setAttribute('position',new T.Float32BufferAttribute([0,0,-1, 1,0,-1, 1,0,1, 0,0,1],3));strip.setIndex([0,2,1,0,3,2])
  const from=new T.InstancedBufferAttribute(new Float32Array(many*4),4),size=new T.InstancedBufferAttribute(new Float32Array(many*2),2)
  from.setUsage(T.DynamicDrawUsage);size.setUsage(T.DynamicDrawUsage)
  strip.setAttribute('from',from);strip.setAttribute('size',size);strip.instanceCount=0
  const dark=new T.ShaderMaterial({
    uniforms:{moonSun:sun.uniforms.moonSun,moonSunTangent:sun.uniforms.moonSunTangent,moonShare:sun.uniforms.moonShare,eye:u.eye},
    transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4,side:T.DoubleSide,
    blending:T.CustomBlending,blendSrc:T.ZeroFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,
    vertexShader:`attribute vec4 from;attribute vec2 size;uniform vec3 moonSun,eye;uniform float moonSunTangent;varying vec2 at;varying float far;
      void main(){
        vec2 way=-normalize(moonSun.xz),side=vec2(-way.y,way.x);float reach=size.y/moonSunTangent;
        vec2 p=from.xz+way*position.x*reach+side*position.z*size.x*.5;
        at=position.xz;far=distance(eye.xz,p);
        gl_Position=projectionMatrix*viewMatrix*vec4(p.x,mix(from.y,from.w,position.x)+.012,p.y,1.);
      }`,
    fragmentShader:'uniform float moonShare;varying vec2 at;varying float far;void main(){float wide=sqrt(max(0.,1.-at.x*at.x*.92));gl_FragColor=vec4(0.,0.,0.,.96*moonShare*(1.-smoothstep(wide-.22,wide,abs(at.y)))*smoothstep(11.5,13.8,far));}'
  })
  const strips=new T.Mesh(strip,dark);strips.frustumCulled=false;strips.renderOrder=2;group.add(strips)
  let atX,atZ
  return {
    group,
    get count(){return batches.reduce((n,b)=>n+b.count,0)},
    touch(){atX=undefined},
    // From high up only what is larger than a point is drawn, and it is looked for less often.
    update(x,z,high=0){
      if(atX!==undefined&&(x-atX)**2+(z-atZ)**2<.6+high*high*.01)return
      atX=x;atZ=z
      for(const b of batches)b.count=0
      let dark=0
      const list=stones.within(x,z,see=>see*Math.sqrt(scale),high>6?high*.0035:0)
      for(const s of list){
        const l=s.d/Math.max(1,Math.hypot(s.x-x,s.z-z))>.03&&s.d>=levels[0].from?0:1
        const b=batches.find(v=>v.l===l&&v.k===s.shape%levels[l].shapes)
        if(!b||b.count>=b.most)continue
        const o=b.count++*4,tall=s.d*s.tall,y=ground.height(s.x,s.z)
        b.place.array[o]=s.x;b.place.array[o+1]=y+tall*(.5-s.sunk);b.place.array[o+2]=s.z;b.place.array[o+3]=s.yaw
        b.look.array[o]=s.d;b.look.array[o+1]=s.wide;b.look.array[o+2]=tall;b.look.array[o+3]=s.tone
        if(s.d>.16&&dark<many&&Math.hypot(s.x-x,s.z-z)>10){
          const high=tall*(1-s.sunk),long=high/sun.tangent,way=sun.direction,h=Math.hypot(way.x,way.z)
          from.array[dark*4]=s.x;from.array[dark*4+1]=y;from.array[dark*4+2]=s.z;from.array[dark*4+3]=ground.height(s.x-way.x/h*long,s.z-way.z/h*long)
          // As wide as the stone is, seen from the Sun.
          const c=Math.cos(s.yaw),n=Math.sin(s.yaw),a=way.x/h,b=way.z/h
          size.array[dark*2]=s.d*Math.hypot(b*c+a*n,s.wide*(b*n-a*c));size.array[dark*2+1]=high;dark++
        }
      }
      for(const b of batches){b.geometry.instanceCount=b.count;b.place.needsUpdate=b.look.needsUpdate=true}
      strip.instanceCount=dark;from.needsUpdate=size.needsUpdate=true
    },
    dispose(){for(const b of batches)b.geometry.dispose();strip.dispose();material.dispose();dark.dispose()}
  }
}
