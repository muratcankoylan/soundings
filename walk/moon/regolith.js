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
import {layCode,calmCode} from './field.js'
import {sweptCode,grainCode,haloCode} from './scour.js'
import {witnessCode} from './witness.js'
import {underfootCode} from './underfoot.js'
import {treadCode} from './prints.js'
import {REACH,roughMap} from './rough.js'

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
  // How far a low view may draw a texture out. The lumps of the soil need twice as much as the rest.
  const stretch={high:8,medium:4,low:2}[quality],twice=quality==='low'?stretch:stretch*2
  const texture=(data,w,h,format,wrap,most=stretch)=>{
    const t=new T.DataTexture(data,w,h,format,T.HalfFloatType)
    t.wrapS=t.wrapT=wrap?T.RepeatWrapping:T.ClampToEdgeWrapping
    t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter
    t.generateMipmaps=true;t.anisotropy=most
    t.needsUpdate=true
    return t
  }
  const near=texture(close,CELLS,CELLS,T.RGBAFormat,false),wide=texture(land,WIDECELLS,WIDECELLS,T.RGBAFormat,false),far=texture(distant,FARCELLS,FARCELLS,T.RGBAFormat,false)
  // From high up the plain is seen past the last grid. It goes on as in a mirror.
  far.wrapS=far.wrapT=T.MirroredRepeatWrapping
  const rough=new T.DataTexture(roughMap(),REACH,REACH,T.RedFormat,T.UnsignedByteType)
  rough.magFilter=rough.minFilter=T.LinearFilter;rough.needsUpdate=true
  const maps=tiles.map(tile=>({
    span:tile.span,
    shape:texture(tile.shape,tile.size,tile.size,T.RGBAFormat,true,twice),
    shade:texture(tile.shade,tile.size,tile.size,T.RGFormat,true,twice)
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
    moonRough:{value:rough},
    seenGround:{value:null},seenHow:{value:0},seenLaid:{value:0},
    seenPhotos:{value:null},seenWhole:{value:new T.Vector4()},seenNear:{value:new T.Vector4()},seenEdge:{value:new T.Vector4()},seenLight:{value:new T.Color(.032,.0315,.0306)}
  }
  // How steep the tiles are from east to west, once they are too far away to be seen.
  const usual=(map,step,of)=>{let sum=0,n=0;for(let i=0;i<map.length;i+=step){sum+=of(i);n++}return (sum/n).toFixed(5)},number=T.DataUtils.fromHalfFloat
  const tilts=tiles.map(({shape})=>usual(shape,68,i=>number(shape[i+1])**2)),{shape:grain,shade:shades}=tiles[1]
  const recipe=(uniforms,more={})=>new T.ShaderMaterial({
    uniforms,
    defines:{...more,TILTS:`vec2(${tilts})`,GRAIN:`vec3(${[usual(shades,34,i=>number(shades[i])),usual(shades,34,i=>number(shades[i+1])),usual(grain,68,i=>number(grain[i+3]))]})`,BLOCK:BLOCK.toFixed(1),SEARCH:quality==='low'?5:8,TAPS:quality==='low'?5:8,...(quality==='low'?{}:{BREAK:1})},
    vertexShader:`
      attribute vec4 place; // corner, side, whether the outer ring is coarser
      uniform vec3 eye;
      #ifdef FIELD
      uniform sampler2D nearHeight,midHeight;uniform vec4 nearAt,midAt;uniform float nearDatum,midDatum;
      #endif
      varying vec3 world;varying float away,worn;
      ${heightCode}${layCode}${calmCode}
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
        away=distance(p,eye.xz);worn=calm(p);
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
      varying vec3 world;varying float away,worn;
      ${heightCode}
      ${shadowCode}
      ${soilCode}
      ${layCode}${treadCode}
      ${witnessCode}
      #ifndef FLIGHT
      ${underfootCode}
      ${sweptCode}${grainCode}${haloCode}
      // The grooves that the jet cut are the fine tile, laid along rays from the engine and drawn out to twice
      // its length. In 5921 they are as wide as a finger and wander. Five tiles go round, so there is no seam.
      vec2 groove(vec2 p,vec2 dx,vec2 dy){
        float r=max(length(p),.05),t=atan(p.y,p.x)+.09*(moonWash(p*1.3)-.5)+.05/max(r,.5)*(moonWash(p*9.+4.)-.5);
        vec2 ahead=p/r,side=vec2(-ahead.y,ahead.x),k=vec2(.795775/r,.5/spans.y);
        vec2 q=textureGrad(shapeB,vec2(t*.795775,r*k.y),vec2(dot(dx,side),dot(dx,ahead))*k,vec2(dot(dy,side),dot(dy,ahead))*k).yz;
        return (side*q.x+ahead*q.y*.5)*.6*rayShare(p,r);
      }
      #endif
      // The same tile laid down with changing offsets, so that no row of craters repeats. Only in
      // the narrow seams between two of them are both read: long filters make every reading dear.
      void lay(sampler2D shape,sampler2D shade,vec2 uv,vec2 dx,vec2 dy,float pick,out vec4 s,out vec2 h){
        #if defined(BREAK)||defined(FLIGHT)
        float k=pick*8.,i=floor(k),f=smoothstep(.38,.62,fract(k));
        vec2 a=uv+moonHash(f<1.?i:i+1.);
        s=textureGrad(shape,a,dx,dy);h=textureGrad(shade,a,dx,dy).rg;
        if(f>0.&&f<1.){a=uv+moonHash(i+1.);s=mix(s,textureGrad(shape,a,dx,dy),f);h=mix(h,textureGrad(shade,a,dx,dy).rg,f);}
        #else
        // Phones take twice as long when they are told how far to blur.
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
      float dull(float x){return x<1.?x:1.+(x-1.)/(1.+.8*(x-1.));}
      void main(){
        vec2 p=world.xz;
        #ifndef FLIGHT
        // P is pressed, and a photograph lies here. Where it covers all four points of a square of the picture nothing else is worked out.
        vec4 photo=vec4(0.);float counts=1.;
        if(seenHow>0.&&seenLaid>0.){
          vec2 q=dFdx(p),r=dFdy(p);float b=seenAt(p).b*seenLaid*seenHow;
          if(b>0.)photo=underfoot(p,q,r);
          photo.a*=b;
          // The light meter looks at sunlit ground and not at a shadow. So it stands still while one walks over the photographs.
          // What it does not look at also gets less of the blue of a night (film.js), and so less against it.
          counts=photo.g>seenLight.g*.16?1.:.45;photo.rgb=mix(photo.ggg,photo.rgb,counts);
          vec2 slope=vec2(dFdx(photo.a),dFdy(photo.a)),odd=mod(floor(gl_FragCoord.xy),2.);
          if(photo.a-dot(odd,slope)+min(slope.x,0.)+min(slope.y,0.)>.996){gl_FragColor=vec4(photo.rgb,counts);return;}
        }
        #endif
        vec4 big=moonShape(p);float ridge=big.y*big.y;
        #ifndef FLIGHT
        // Seen low from afar, one point of the picture covers metres of ground. A single look at it
        // would comb the land into lines.
        vec2 deep=dFdx(p),down=dFdy(p);if(dot(down,down)>dot(deep,deep))deep=down;
        if(dot(deep,deep)>.06){
          big*=.25;ridge*=.25;
          for(int i=0;i<3;i++){vec4 b=moonShape(p+deep*(i==0?-.5:i==1?-.25:.25));big+=b*.25;ridge+=b.y*b.y*.25;}
        }
        #endif
        vec2 sunWay=normalize(moonSun.xz);
        float east=dot(big.zw,sunWay);
        // Slope both ways, light, brightness of the stuff; then how high the
        // obstacle in the way of the Sun stands, disturbed soil, and swept soil.
        vec4 here=vec4(0.);vec3 more=vec3(0.);
        float mk=0.,nk=0.,sole=0.;vec2 under=vec2(0.);
        #ifdef FIELD
        vec2 m=(p-midAt.xy)/midAt.z,n=(p-nearAt.xy)/nearAt.z;
        mk=1.-smoothstep(.38,.46,max(abs(m.x),abs(m.y)));nk=1.-smoothstep(.36,.43,max(abs(n.x),abs(n.y)));
        #endif
        vec2 dx=dFdx(p),dy=dFdy(p),line=(eye.xz-p)/max(away,.01);
        float soft=1.,cot=away/max(eye.y-world.y,.2);
        #ifndef FLIGHT
        // Neither a lens nor an eye sees far lumps as sharply as a texture shows them.
        soft+=.12*smoothstep(3.,8.,away);dx*=soft;dy*=soft;
        #endif
        // Where the line of sight meets the ground. What stands up hides what lies behind it.
        vec2 met=p;
        if(nk<1.){
          // From the large to the small. Each layer lies on the slope of the one
          // before, and must see the Sun over that slope as well.
          here=vec4(big.zw,1.,0.);
          vec2 q=(p-trailsAt.xy)/trailsAt.z+.5;
          if(trailsAt.w>0.&&all(greaterThan(q,vec2(.002)))&&all(lessThan(q,vec2(.998))))more.y=texture2D(trails,q).g*.8;
          #ifdef FIELD
          if(mk>0.){
            here=mix(here,textureGrad(midLight,m+.5,dx/midAt.z,dy/midAt.z),mk);
            vec4 c=textureGrad(midMore,m+.5,dx/midAt.z,dy/midAt.z);sole=c.a;
            more.yz=mix(more.yz,max(vec2(2.*c.g-1.,1.-2.*c.g),0.),mk);
          }
          #endif
          #ifndef FLIGHT
          if(mk<1.&&dot(p,p)<169.)more.z=mix(swept(p,.1).x*(1.-more.y),more.z,mk);
          #endif
          // Where the jet has swept, little is left of the clods and small craters.
          float left=(1.-.7*more.z)*worn;
          #ifndef FLIGHT
          // Farther off one sees the sides of the lumps that stand on the ground (rocks.js). What lies flat in it is a line there.
          left*=1.-.7*smoothstep(22.,75.,away);
          #endif
          vec4 a;vec2 ha;
          #ifdef FLIGHT
          float grown=max(log2(min(length(dx),length(dy))/soft/.05),0.),k0=floor(grown),f0=smoothstep(.2,.8,grown-k0);
          sized(p,dx,dy,k0,a,ha);
          if(f0>0.){vec4 a1;vec2 h1;sized(p,dx,dy,k0+1.,a1,h1);a=mix(a,a1,f0);ha=mix(ha,h1,f0);}
          #else
          vec2 q0=p;float pick=moonWash(p/21.+3.7);
          #ifdef BREAK
          // Followed down from above to the first lump in its way, as far off as a lump is higher than a line of the picture.
          float stands=1.-smoothstep(9.,14.,away);
          if(stands>0.){
            float k=pick*8.,i=floor(k);vec2 at=p/spans.x+moonHash(smoothstep(.38,.62,fract(k))<.5?i:i+1.),rise=line*min(cot,8.)/spans.x;
            float blur=max(0.,.5*log2(length(dx)*length(dy)/soft/soft)+log2(1024./spans.x)),level=textureLod(shapeA,at,5.5).x,t=.014,was=1.;
            for(int j=0;j<4;j++){
              float over=left*(textureLod(shapeA,at+rise*t,blur).x-level)-t;
              if(over>0.){t+=.007*over/(over+was);break;}
              was=-over;t-=.007;
            }
            q0+=rise*t*stands*spans.x;met=q0;
          }
          #endif
          lay(shapeA,shadeA,q0/spans.x,dx/spans.x,dy/spans.x,pick,a,ha);
          #endif
          float rise=dot(here.xy,sunWay);
          // Boots have turned the soil over between their prints, and pressed it flat in them.
          left*=1.+.35*smoothstep(.15,.45,more.y)-.85*smoothstep(.55,1.,more.y);
          ha*=vec2(left,left*left);
          here+=vec4(a.yz*left*.88,0.,a.w*(1.-.4*more.z));here.z*=clears(ha,rise,0.);more.x=ha.x+rise;
        }
        #ifdef FIELD
        if(nk>0.){
          vec2 bx=dx/nearAt.z,by=dy/nearAt.z;
          n+=.5;under=n;
          #ifdef BREAK
          vec2 rise=line*min(cot,4.)/nearAt.z;float t=.018,was=1.,blur=max(0.,log2(length(by)*float(textureSize(nearMore,0).x)));
          for(int i=0;i<4;i++){
            float over=(textureLod(nearMore,n+rise*t,blur).b-.5)*.08-t;
            if(over>0.){t+=.010*over/(over+was);break;}
            was=-over;t-=.010;
          }
          n+=rise*t;met=mix(met,p+rise*t*nearAt.z,nk);
          #endif
          vec4 c=textureGrad(nearMore,n,bx,by);more=mix(more,vec3(2.*c.r,max(vec2(2.*c.g-1.,1.-2.*c.g),0.)),nk);sole=mix(sole,c.a,nk);
        }
        #endif
        // The grain lies on all of it. No window round the visitor is fine enough to hold it. Farther
        // off nobody sees it, and what it adds is the same everywhere: its mean is GRAIN.
        float still=(1.-.8*smoothstep(.62,1.,more.y))*(1.-.55*more.z)*worn;
        vec4 b=vec4(0.,0.,0.,GRAIN.z);vec2 hb=GRAIN.xy;
        float reach=1.-smoothstep(${{high:'14.,22.',medium:'8.,13.',low:'4.,5.5'}[quality]},away);
        if(reach>0.){
          float pick=moonWash(p/3.3+9.1);
          #ifdef BREAK
          // Crumbs are seen from the side, like the lumps they lie on.
          float stands=1.-smoothstep(3.,4.5,away);
          if(stands>0.){
            float k=pick*8.,i=floor(k);vec2 at=met/spans.y+moonHash(smoothstep(.38,.62,fract(k))<.5?i:i+1.),rise=line*min(cot,6.)/spans.y;
            float blur=max(0.,.5*log2(length(dx)*length(dy)/soft/soft)+log2(1024./spans.y)),t=.005,was=1.;
            for(int j=0;j<3;j++){
              float over=still*textureLod(shapeB,at+rise*t,blur).x-t;
              if(over>0.){t+=.003*over/(over+was);break;}
              was=-over;t-=.003;
            }
            met+=rise*t*stands*spans.y;
          }
          #endif
          lay(shapeB,shadeB,met/spans.y,dx/spans.y,dy/spans.y,pick,b,hb);
          b=mix(vec4(0.,0.,0.,GRAIN.z),b,reach);hb=mix(GRAIN.xy,hb,reach);
        }
        #ifdef FIELD
        // A grain that stands up reaches the light farther inside a shadow. So no shadow has a smooth edge, but for those of a sole.
        if(nk>0.)here=mix(here,textureGrad(nearLight,n-sunWay*clamp(b.x*still/max(moonSunTangent,.1),-.015,.015)*(1.-smoothstep(.62,.9,more.y))/nearAt.z,dx/nearAt.z,dy/nearAt.z),nk);
        // The bars of a sole: a flat top, a dark gap behind it and a thin bright edge that looks at the Sun.
        float tread=smoothstep(.68,.88,more.y)*smoothstep(.05,.10,sole);
        if(tread>0.){
          // How far the sole runs toward the Sun and across it is read from the map on the side where there is more of the print.
          bool close=nk>.5;float o=close?.02:.04;vec2 a=vec2(-sunWay.y,sunWay.x),s=close?under:m+.5,u=vec2(o/(close?nearAt.z:midAt.z));
          #define kept(v) (close?textureLod(nearMore,s+(v)*u,0.).a:textureLod(midMore,s+(v)*u,0.).a)
          sole=max(kept(vec2(0.)),.05);
          vec4 q=vec4(kept(sunWay),kept(-sunWay),kept(a),kept(-a));
          vec2 way=vec2(q.x>.05&&q.y>.05?.5*(q.x-q.y):q.x>.05?q.x-sole:sole-q.y,q.z>.05&&q.w>.05?.5*(q.z-q.w):q.z>.05?q.z-sole:sole-q.w)*.4886/o;
          way/=max(length(way),.3);
          vec2 along=sunWay*way.x+a*way.y;float wide=clamp((abs(dot(dx,along))+abs(dot(dy,along)))/.0315,.03,4.),x=-(way.x<0.?-1.:1.)*treadBars(sole)-.32;
          float gloom=min(.36,.0062*abs(way.x)/(max(moonSunTangent,.02)*.0315)),dark=strip(x,gloom,wide);
          here.z*=1.-tread*dark;here.xy-=sunWay*abs(way.x)*tread*strip(x-.36,.10,wide);here.w-=.022*tread*strip(x,.36,wide);
          more.x=max(more.x,.5*tread*dark);
        }
        #endif
        #ifndef FLIGHT
        // Where the jet has swept, the grain is a pattern of fine grooves.
        if(reach>0.&&more.z>0.)here.xy+=reach*more.z*groove(p,dx,dy);
        #endif
        float steep=dot(here.xy,sunWay);
        hb*=vec2(still,still*still);
        // A point of the picture is as large as several crumbs. Each has a side in the light, and so
        // the steepest of them give a dark grey and never black. Under a high Sun it is the other way about: a tile
        // of two millimetres has not the steep sides of a crumb, and nothing else is left to see at noon.
        float high=smoothstep(.35,.9,moonSun.y);
        b.yz*=still;b.yz*=mix(1.2/(1.+4.*length(b.yz)),2.,high);
        here+=vec4(b.yz,0.,b.w*.6);here.z*=1.-.5*(1.-clears(hb,steep,.02));more.x=max(more.x,hb.x+steep);
        vec3 face=normalize(vec3(-here.x,1.,-here.y)),level=normalize(vec3(-big.z,1.,-big.w));
        vec3 toEye=normalize(eye-world);
        float wide=clears(vec2(big.y,ridge),0.,.004);
        float g=acos(clamp(dot(moonSun,toEye),-1.,1.));
        // With the Sun behind you every clod hides its own shadow.
        float flatEye=max(length(toEye.xz),1e-4);vec2 way=toEye.xz/flatEye;
        float behind=1.-smoothstep(.2,.9,acos(clamp(dot(way,sunWay),-1.,1.)));
        float hidden=max(max(behind*smoothstep(-.10,.06,more.x-toEye.y/flatEye),smoothstep(0.,.3,dot(here.xy,way)-toEye.y/flatEye)*(1.-smoothstep(.5,.9,length(here.xy)))),exp(-g*g/.005));
        float lit=wide*mix(here.z,1.,hidden);
        // Seen low, the slopes that face you fill more of the picture than those that turn
        // away. Toward the Sun these are the dark ones. Low against the slope of the ground,
        // which may stand higher than the eye.
        float low=max(toEye.y/flatEye-dot(big.zw,way),.01),foot=max(length(dx),length(dy))/soft;
        float lost=.75*(TILTS.x*smoothstep(.04,.3,foot)+.6*TILTS.y*smoothstep(.008,.06,foot)),lean=sqrt(lost);
        face=normalize(vec3(-here.x,1.,-here.y)+vec3(way.x,0.,way.y)*lean*min(lean/low,.6));
        lit=pow(lit,1.+.8*smoothstep(-.2,.8,-dot(way,sunWay))*(1.-smoothstep(.05,.5,low)));
        #ifdef FLIGHT
        float shade=eagleShade(world);lit*=1.-shade;
        #else
        if(lit>.002)lit*=moonEclipse(world,level,moonSun);
        #endif
        // The curve holds for whole patches. Within them each clump follows its own
        // slope, and more steeply.
        // A slope that turns away from the eye gets no thin bright line along its edge.
        float a0=max(dot(level,moonSun),.02),a1=max(dot(level,toEye),max(.5*toEye.y,.03)),b0=max(dot(face,moonSun),0.),b1=max(dot(face,toEye),a1*.35);
        // Nor does a slope that looks at the Sun shine as brightly as a smooth one would: it is
        // full of small shade itself. In no photograph has a small crater a white rim.
        float glow=moonSoil(a0,a1,g)*dull(pow(b0/(b0+b1)*(a0+a1)/a0,.9));
        float tone=1.+.03*(moonWash(p*.37)+moonWash(p*1.7)-1.)+here.w;
        tone*=1.-.09*more.y;
        #ifndef FLIGHT
        tone*=moonHalo(p); // from the landing on, so not in the ride
        #endif
        // Light from lit ground reaches a little way into the shadows.
        float bounce=.0058+.0045*max(0.,-dot(face.xz,sunWay))+.0020*(1.-face.y);bounce*=min(1.,4.*moonSun.y); // little of it is lit when the Sun is low
        vec3 c=soil*tone*sunLight*(glow*lit+bounce*6.*(1.-.8*lit));
        // Round sunset and sunrise the Earth lights what the Sun does not: see sky.js.
        if(earthLight.g>0.){
          a0=max(dot(level,earth),.02);b0=max(dot(face,earth),0.);
          c+=soil*tone*earthLight*moonSoil(a0,a1,acos(clamp(dot(earth,toEye),-1.,1.)))*dull(pow(b0/(b0+b1)*(a0+a1)/a0,.9));
        }
        gl_FragColor=witness(c,world,0.);
        #ifndef FLIGHT
        gl_FragColor=mix(gl_FragColor,vec4(photo.rgb,counts),photo.a);
        #endif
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
    dispose(){grid.dispose();rough.dispose();material.dispose();high?.dispose();near.dispose();wide.dispose();far.dispose();for(const m of maps){m.shape.dispose();m.shade.dispose()}}}
}
