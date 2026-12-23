// The ground as it is drawn. Rings of the same square block follow the eye, each
// ring twice as coarse as the one inside it, and take their height from
// textures. Every ring moves in steps of its own grid, so distant ground never
// shivers as you walk. Light is worked out per pixel: the Sun either clears the ground to
// the east or it does not, at every scale from a hill to a grain.
import {horizon,lens,SPAN,CELLS,WIDE,WIDECELLS,FAR,FARCELLS} from './ground.js'
import {half} from './tiles.js'
import {RADIUS} from './frame.js'
import {shadowCode,WIDTH} from './sun.js'

// Eagle's shadow while it comes down: a picture of its outline from the Sun,
// blurred by as much as the Sun is wide at that distance.
export const flightCode=`
uniform sampler2D eagle;uniform vec3 eagleAt,eagleSide,eagleRise;uniform float eagleWide;
float eagleShade(vec3 world){
  vec3 d=world-eagleAt;float gap=-dot(d,moonSun);
  vec2 q=vec2(dot(d,eagleSide),dot(d,eagleRise))/eagleWide+.5;
  if(gap<0.||any(lessThan(q,vec2(0.)))||any(greaterThan(q,vec2(1.))))return 0.;
  return textureLod(eagle,q,log2(max(${WIDTH}*gap/eagleWide*float(textureSize(eagle,0).x),1.))).r;
}
`
import {layCode} from './field.js'
import {sweptCode,grainCode,haloCode} from './scour.js'
import {witnessCode} from './witness.js'

export const heightCode=`
uniform sampler2D moonNear,moonWide,moonFar;
vec4 moonShape(vec2 p){
  float d=max(abs(p.x),abs(p.y)),k=smoothstep(${(SPAN*.4).toFixed(1)},${(SPAN*.49).toFixed(1)},d),m=smoothstep(${(WIDE*.42).toFixed(1)},${(WIDE*.49).toFixed(1)},d);
  vec4 a=vec4(0.),b=vec4(0.),c=vec4(0.);
  if(k<1.)a=textureLod(moonNear,p/${SPAN.toFixed(1)}+.5,0.);
  if(k>0.&&m<1.)b=textureLod(moonWide,p/${WIDE.toFixed(1)}+.5,0.);
  if(m>0.)c=textureLod(moonFar,p/${FAR.toFixed(1)}+.5,0.);
  return mix(a,mix(b,c,m),k);
}
`
// Brightness of bare soil. Dust throws light back where it came from, so the
// ground shines around the shadow of your own head and dulls toward the Sun. The
// curve was measured on eight photographs of this ground and is 1 at ten degrees.
export const soilCode=`
float moonPhase(float g){ // g is the angle at the ground between the Sun and the eye
  float a=max(g-1.6,0.);
  return (exp(-.46*g)+.19*exp(-g/.121)+.052*a*a)/.9678;
}
float moonSoil(float toSun,float toEye,float g){
  return toSun<=0.?0.:pow(2.*toSun/(toSun+max(toEye,.03)),.55)*moonPhase(g);
}
`
// Seen straight on with the Sun behind you, the soil of the site gives back a
// tenth of the light. The colour is chosen to look like prints of the film.
export const SOIL=[.0823,.0780,.0722]

// 'maps' comes from make.js: half floats, ready for the graphics card.
export function createRegolith({T,maps:{near:close,wide:land,far:distant,tiles},sun,quality='high'}){
  const texture=(data,w,h,format,wrap)=>{
    const t=new T.DataTexture(data,w,h,format,T.HalfFloatType)
    t.wrapS=t.wrapT=wrap?T.RepeatWrapping:T.ClampToEdgeWrapping
    t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter
    t.generateMipmaps=true;t.anisotropy=quality==='high'?8:quality==='medium'?4:2
    t.needsUpdate=true
    return t
  }
  const near=texture(close,CELLS,CELLS,T.RGBAFormat,false),wide=texture(land,WIDECELLS,WIDECELLS,T.RGBAFormat,false),far=texture(distant,FARCELLS,FARCELLS,T.RGBAFormat,false)
  // From high up the plain is seen past the last grid. It goes on as in a mirror.
  far.wrapS=far.wrapT=T.MirroredRepeatWrapping
  const maps=tiles.map(tile=>({
    span:tile.span,
    shape:texture(tile.shape,tile.size,tile.size,T.RGBAFormat,true),
    shade:texture(tile.shade,tile.size,tile.size,T.RGFormat,true)
  }))

  const BLOCK=quality==='high'?24:quality==='medium'?16:12,levels=11
  const spacing=5.12/2/(BLOCK*4) // the innermost ring always reaches 2.56 m
  const grid=new T.InstancedBufferGeometry(),points=[],index=[]
  for(let j=0;j<=BLOCK;j++)for(let i=0;i<=BLOCK;i++)points.push(i/BLOCK,0,j/BLOCK)
  for(let j=0;j<BLOCK;j++)for(let i=0;i<BLOCK;i++){
    const a=j*(BLOCK+1)+i,b=a+1,c=a+BLOCK+1,d=c+1
    if(i+j&1)index.push(a,c,b,b,c,d);else index.push(a,c,d,a,d,b)
  }
  grid.setAttribute('position',new T.Float32BufferAttribute(points,3));grid.setIndex(index)
  const most=64+48*(levels-1),place=new T.InstancedBufferAttribute(new Float32Array(most*4),4)
  place.setUsage(T.DynamicDrawUsage);grid.setAttribute('place',place)
  grid.boundingSphere=new T.Sphere(new T.Vector3(),1e6)

  const uniforms={
    ...sun.uniforms,moonNear:{value:near},moonWide:{value:wide},moonFar:{value:far},
    shapeA:{value:maps[0].shape},shadeA:{value:maps[0].shade},shapeB:{value:maps[1].shape},shadeB:{value:maps[1].shade},
    spans:{value:new T.Vector2(maps[0].span,maps[1].span)},
    eye:{value:new T.Vector3()},
    earth:{value:new T.Vector3(-.5,.86,0)},earthLight:{value:new T.Color(0,0,0)},
    soil:{value:new T.Color(...SOIL)},sunLight:{value:new T.Color(1,.985,.955)},
    trails:{value:null},trailsAt:{value:new T.Vector4(0,0,0,0)},
    seenGround:{value:null},seenHow:{value:0}
  }
  // How steep the tiles are from east to west, once they are too far away to be seen.
  const tilts=tiles.map(({shape})=>{let sum=0,n=0;for(let i=1;i<shape.length;i+=68){const v=T.DataUtils.fromHalfFloat(shape[i]);sum+=v*v;n++}return (sum/n).toFixed(5)})
  const recipe=(uniforms,more={})=>new T.ShaderMaterial({
    uniforms,
    defines:{...more,TILTS:`vec2(${tilts})`,...(quality==='low'?{}:{GRAIN:1}),BLOCK:BLOCK.toFixed(1),SEARCH:quality==='low'?5:8,TAPS:quality==='low'?5:8,...(quality==='low'?{}:{BREAK:1})},
    vertexShader:`
      attribute vec4 place; // corner, side, whether the outer ring is coarser
      uniform vec3 eye;
      #ifdef FIELD
      uniform sampler2D nearHeight,midHeight;uniform vec4 nearAt,midAt;uniform float nearDatum,midDatum;
      #endif
      varying vec3 world;varying float away;
      ${heightCode}
      void main(){
        float step=place.z/BLOCK;
        vec2 p=place.xy+position.xz*place.z;
        // Toward its outer edge a ring takes on the shape of the next one. That edge is at
        // least three blocks from the eye, and the edge of the hole at most two and a half.
        vec2 off=abs(p-eye.xz)/(place.z*4.);
        float melt=place.w*smoothstep(.625,.75,max(off.x,off.y));
        p-=mod(floor(position.xz*BLOCK+.5),2.)*step*melt;
        float h=moonShape(p).x;
        #ifdef FIELD
        // Close by, the surface is the one that was put together for this spot.
        vec2 m=(p-midAt.xy)/midAt.z,n=(p-nearAt.xy)/nearAt.z;
        float mk=1.-smoothstep(.38,.46,max(abs(m.x),abs(m.y))),nk=1.-smoothstep(.36,.43,max(abs(n.x),abs(n.y)));
        if(mk>0.)h=mix(h,textureLod(midHeight,m+.5,0.).r+midDatum,mk);
        if(nk>0.){
          // The corners stand too far apart for a narrow trench. Each takes the mean of four points.
          vec2 o=vec2(.5,-.5)*step*(1.+melt)/nearAt.z;n+=.5;
          h=mix(h,.25*(textureLod(nearHeight,n+o.xx,0.).r+textureLod(nearHeight,n+o.xy,0.).r+textureLod(nearHeight,n+o.yx,0.).r+textureLod(nearHeight,n+o.yy,0.).r)+nearDatum,nk);
        }
        #endif
        away=distance(p,eye.xz);
        h-=dot(p,p)/${(RADIUS*2).toFixed(1)};
        world=vec3(p.x,h,p.y);
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader:`
      uniform vec3 eye,moonSun,soil,sunLight,earth,earthLight;uniform float moonSunTangent;
      uniform sampler2D shapeA,shadeA,shapeB,shadeB,trails;uniform vec2 spans;uniform vec4 trailsAt;
      #ifdef FIELD
      uniform sampler2D nearLight,nearMore,midLight,midMore;uniform vec4 nearAt,midAt;
      #endif
      varying vec3 world;varying float away;
      ${heightCode}
      ${shadowCode}
      ${soilCode}
      ${layCode}
      ${witnessCode}
      #ifndef FLIGHT
      ${sweptCode}${grainCode}${haloCode}
      #endif
      // The same tile laid down with changing offsets, so that no row of craters repeats.
      void lay(sampler2D shape,sampler2D shade,vec2 uv,vec2 dx,vec2 dy,float pick,out vec4 s,out vec2 h){
        #if defined(BREAK)||defined(FLIGHT)
        float k=pick*8.,i=floor(k),f=smoothstep(.25,.75,fract(k));
        vec2 a=uv+moonHash(i),b=uv+moonHash(i+1.);
        s=mix(textureGrad(shape,a,dx,dy),textureGrad(shape,b,dx,dy),f);
        h=mix(textureGrad(shade,a,dx,dy).rg,textureGrad(shade,b,dx,dy).rg,f);
        #else
        s=texture2D(shape,uv);h=texture2D(shade,uv).rg;
        #endif
      }
      #ifdef FLIGHT
      ${flightCode}
      // Craters look alike at every size. So the same tile is laid down twice, four
      // times and eight times as large for an eye that is higher up. Every other
      // size is a mirror image: north and south change places, and the Sun does not.
      void sized(vec2 p,vec2 dx,vec2 dy,float k,out vec4 s,out vec2 h){
        float size=exp2(k),m=mod(k,2.)<.5?1.:-1.;vec2 turn=vec2(1.,m)/(spans.x*size);
        lay(shapeA,shadeA,p*turn+step(.5,k)*moonHash(k+3.),dx*turn,dy*turn,moonWash(p/(21.*size)+3.7+k*5.1),s,h);
        s.z*=m;
      }
      #endif
      // How much of this patch the Sun reaches, when its horizon has this mean and spread.
      float clears(vec2 h,float slope,float spare){
        float mean=h.x+slope,spread=sqrt(max(h.y-h.x*h.x,0.))+.0047+spare;
        return smoothstep(-1.15,1.15,(moonSunTangent-mean)/spread);
      }
      void main(){
        vec2 p=world.xz;
        vec4 big=moonShape(p);
        vec2 sunWay=normalize(moonSun.xz);
        float east=dot(big.zw,sunWay);
        // Slope both ways, light, brightness of the stuff; then how high the
        // obstacle in the way of the Sun stands, disturbed soil, and swept soil.
        vec4 here=vec4(0.);vec3 more=vec3(0.);
        float mk=0.,nk=0.;
        #ifdef FIELD
        vec2 m=(p-midAt.xy)/midAt.z,n=(p-nearAt.xy)/nearAt.z;
        mk=1.-smoothstep(.38,.46,max(abs(m.x),abs(m.y)));nk=1.-smoothstep(.36,.43,max(abs(n.x),abs(n.y)));
        #endif
        vec2 dx=dFdx(p),dy=dFdy(p);
        if(nk<1.){
          // From the large to the small. Each layer lies on the slope of the one
          // before, and must see the Sun over that slope as well.
          here=vec4(big.zw,1.,0.);
          vec2 q=(p-trailsAt.xy)/trailsAt.z+.5;
          if(trailsAt.w>0.&&all(greaterThan(q,vec2(.002)))&&all(lessThan(q,vec2(.998))))more.y=texture2D(trails,q).g*.8;
          #ifdef FIELD
          if(mk>0.){
            here=mix(here,textureGrad(midLight,m+.5,dx/midAt.z,dy/midAt.z),mk);
            more.yz=mix(more.yz,textureGrad(midMore,m+.5,dx/midAt.z,dy/midAt.z).gb,mk);
          }
          #endif
          #ifndef FLIGHT
          if(mk<1.&&dot(p,p)<169.)more.z=mix(swept(p,.1).x*(1.-more.y),more.z,mk);
          #endif
          // Where the jet has swept, little is left of the clods and small craters.
          float left=1.-.7*more.z;
          vec4 a;vec2 ha;
          #ifdef FLIGHT
          float grown=max(log2(min(length(dx),length(dy))/.05),0.),k0=floor(grown),f0=smoothstep(.2,.8,grown-k0);
          sized(p,dx,dy,k0,a,ha);
          if(f0>0.){vec4 a1;vec2 h1;sized(p,dx,dy,k0+1.,a1,h1);a=mix(a,a1,f0);ha=mix(ha,h1,f0);}
          #else
          lay(shapeA,shadeA,p/spans.x,dx/spans.x,dy/spans.x,moonWash(p/21.+3.7),a,ha);
          #endif
          float rise=dot(here.xy,sunWay);
          ha*=vec2(left,left*left);
          here+=vec4(a.yz*(1.-.5*more.y)*left,0.,a.w*(1.-.4*more.z));here.z*=clears(ha,rise,0.);more.x=ha.x+rise;
          #ifdef GRAIN
          vec4 b;vec2 hb;
          lay(shapeB,shadeB,p/spans.y,dx/spans.y,dy/spans.y,moonWash(p/3.3+9.1),b,hb);
          #ifndef FLIGHT
          // The firm crumbs that the jet laid bare go on where the window round the visitor ends.
          if(more.z>0.){
            float k=.6*more.z,stand=1.+k*smoothstep(.10,.30,hb.x);
            hb*=vec2(stand,stand*stand);b.yz*=1.+k*smoothstep(.0006,.0018,b.x);
          }
          #endif
          rise=dot(here.xy,sunWay);
          here+=vec4(b.yz*(1.-.5*more.y),0.,b.w*.6);here.z*=clears(hb,rise,0.);more.x=max(more.x,hb.x+rise);
          #ifndef FLIGHT
          if(more.z>0.)here.xy+=more.z*raySlope(p,dx,dy);
          #endif
          #endif
        }
        #ifdef FIELD
        if(nk>0.){
          vec4 a=textureGrad(nearLight,n+.5,dx/nearAt.z,dy/nearAt.z);vec3 b=textureGrad(nearMore,n+.5,dx/nearAt.z,dy/nearAt.z).rgb;b.x*=2.;
          here=mix(here,a,nk);more=mix(more,b,nk);
        }
        #endif
        #ifdef BREAK
        // Grain finer than the window can hold, for an eye close to the ground.
        if(away<3.2){
          vec2 uv=p/spans.y+.37;
          vec2 grain=textureGrad(shapeB,uv,dx/spans.y,dy/spans.y).yz-textureLod(shapeB,uv,2.).yz;
          here.xy+=grain*(1.-smoothstep(1.4,3.2,away))*(1.-.6*more.y)*.9;
        }
        #endif
        vec3 face=normalize(vec3(-here.x,1.,-here.y)),level=normalize(vec3(-big.z,1.,-big.w));
        vec3 toEye=normalize(eye-world);
        float wide=clears(vec2(big.y,big.y*big.y),0.,.004);
        float g=acos(clamp(dot(moonSun,toEye),-1.,1.));
        // With the Sun behind you every clod hides its own shadow.
        float flatEye=max(length(toEye.xz),1e-4),line=exp(-pow(acos(clamp(dot(toEye.xz/flatEye,sunWay),-1.,1.))/.34,2.));
        float hidden=max(line*smoothstep(-.03,.05,more.x-toEye.y/flatEye),exp(-g*g/.005));
        float lit=wide*mix(here.z,1.,hidden);
        // Seen low, the slopes that face you fill more of the picture than those that turn
        // away. Toward the Sun these are the dark ones. Low against the slope of the ground,
        // which may stand higher than the eye.
        vec2 way=toEye.xz/flatEye;float low=max(toEye.y/flatEye-dot(big.zw,way),.01),foot=max(length(dx),length(dy));
        float lost=TILTS.x*smoothstep(.04,.3,foot)+TILTS.y*smoothstep(.008,.06,foot),lean=sqrt(lost);
        face=normalize(vec3(-here.x,1.,-here.y)+vec3(way.x,0.,way.y)*lean*min(lean/low,.6));
        lit=pow(lit,1.+.8*smoothstep(-.2,.8,-dot(way,sunWay))*(1.-smoothstep(.05,.5,low)));
        #ifdef FLIGHT
        float shade=eagleShade(world);lit*=1.-shade;
        #else
        if(lit>.002)lit*=moonEclipse(world,level,moonSun);
        #endif
        // The curve holds for whole patches. Within them each clump follows its own
        // slope, and more steeply.
        float a0=max(dot(level,moonSun),.02),a1=max(dot(level,toEye),.03),b0=max(dot(face,moonSun),0.),b1=max(dot(face,toEye),a1*.35);
        float glow=moonSoil(a0,a1,g)*min(pow(b0/(b0+b1)*(a0+a1)/a0,.9),2.6);
        float tone=1.+.10*(moonWash(p*.37)+moonWash(p*1.7)-1.)+here.w;
        tone*=1.-.09*more.y;
        #ifndef FLIGHT
        tone*=moonHalo(p); // from the landing on, so not in the ride
        #endif
        // Light from lit ground reaches a little way into the shadows.
        float bounce=.0016+.0030*max(0.,-dot(face.xz,sunWay))+.0012*(1.-face.y);
        vec3 c=soil*tone*sunLight*(glow*lit+bounce*6.*(1.-.8*lit));
        // Round sunset and sunrise the Earth lights what the Sun does not: see sky.js.
        if(earthLight.g>0.){
          a0=max(dot(level,earth),.02);b0=max(dot(face,earth),0.);
          c+=soil*tone*earthLight*moonSoil(a0,a1,acos(clamp(dot(earth,toEye),-1.,1.)))*min(pow(b0/(b0+b1)*(a0+a1)/a0,.9),2.6);
        }
        gl_FragColor=witness(c,world);
      }`
  })
  const material=recipe(uniforms)
  // The ground as it is seen from Eagle before the landing. Made when it is asked for.
  const flight={eagle:{value:null},eagleAt:{value:new T.Vector3()},eagleSide:{value:new T.Vector3()},eagleRise:{value:new T.Vector3()},eagleWide:{value:16}}
  let high=null
  const mesh=new T.Mesh(grid,material)
  mesh.frustumCulled=false;mesh.name='regolith'

  const box=new T.Box3(),frustum=new T.Frustum(),through=new T.Matrix4(),array=place.array
  function update(camera){
    uniforms.eye.value.setFromMatrixPosition(camera.matrixWorld)
    const {x,z}=uniforms.eye.value
    let count=0,innerX=0,innerZ=0
    // Whoever is high up needs no small rings, and sees farther.
    const lift=2**Math.max(0,Math.min(5,Math.ceil(Math.log2(Math.max(1,uniforms.eye.value.y)/9))))
    through.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);frustum.setFromProjectionMatrix(through)
    for(let l=0;l<levels;l++){
      const side=spacing*BLOCK*lift*2**l // a ring is eight blocks across, with a hole of four
      const cx=Math.round(x/side/2)*side*2,cz=Math.round(z/side/2)*side*2
      for(let j=-4;j<4;j++)for(let i=-4;i<4;i++){
        const px=cx+i*side,pz=cz+j*side
        if(l&&px>=innerX-side*2-1e-6&&px<innerX+side*2-1e-6&&pz>=innerZ-side*2-1e-6&&pz<innerZ+side*2-1e-6)continue
        const drop=(Math.max(Math.abs(px),Math.abs(px+side))**2+Math.max(Math.abs(pz),Math.abs(pz+side))**2)/(RADIUS*2)
        box.min.set(px,-60-drop,pz);box.max.set(px+side,18,pz+side)
        if(!frustum.intersectsBox(box))continue
        array[count*4]=px;array[count*4+1]=pz;array[count*4+2]=side;array[count*4+3]=l<levels-1?1:0
        count++
      }
      innerX=cx;innerZ=cz
    }
    grid.instanceCount=count;place.needsUpdate=true
    place.clearUpdateRanges();place.addUpdateRange(0,count*4)
  }
  // The maps say how high the ground stands to the east of every point, because the
  // Sun was there while the crew was. For an evening they are made again, in a mirror.
  // That holds up the picture, so it is done once and both are kept: in the museum the
  // photograph may show a walk of 1969 while the clock outside stands at this evening.
  const sides=[near,wide,far,...maps.map(m=>m.shade)]
  let west=false,kept=null
  function face(to){
    if(to===west)return false
    west=to
    const made=kept
    kept=sides.map(t=>t.image.data)
    sides.forEach((t,i)=>{t.image.data=made?.[i]??kept[i].slice();t.needsUpdate=true})
    if(made)return true
    const each=(texture,heights,cell,wrap,write)=>{
      const n=texture.image.width,line=new Float32Array(n*n),there=(j,i)=>j*n+(west?n-1-i:i)
      for(let j=0,k=0;j<n;j++)for(let i=0;i<n;i++,k++)line[there(j,i)]=T.DataUtils.fromHalfFloat(heights[k*4])
      const rise=horizon(texture===near?lens(line,n):line,n,cell,{wrap})
      write(texture.image.data,half(rise),there,n,rise)
    }
    for(const [t,cell] of [[near,SPAN/CELLS],[wide,WIDE/WIDECELLS],[far,FAR/FARCELLS]])each(t,t.image.data,cell,false,(data,rise,there,n)=>{
      for(let j=0,k=0;j<n;j++)for(let i=0;i<n;i++,k++)data[k*4+1]=rise[there(j,i)]
    })
    for(const m of maps)each(m.shade,m.shape.image.data,m.span/m.shape.image.width,true,(data,rise,there,n,plain)=>{
      const square=half(plain.map(v=>v*v))
      for(let j=0,k=0;j<n;j++)for(let i=0;i<n;i++,k++){const h=there(j,i);data[k*2]=rise[h];data[k*2+1]=square[h]}
    })
    return true
  }
  return {mesh,material,uniforms,update,flight,face,
    fly(on){mesh.material=on?high??=recipe({...uniforms,...flight},{FLIGHT:1}):material;return mesh.material},
    // The windows close to the visitor are ready to be read.
    attach(){material.defines.FIELD=1;material.needsUpdate=true},
    textures:{near,wide,far,maps},
    dispose(){grid.dispose();material.dispose();high?.dispose();near.dispose();wide.dispose();far.dispose();for(const m of maps){m.shape.dispose();m.shade.dispose()}}}
}
