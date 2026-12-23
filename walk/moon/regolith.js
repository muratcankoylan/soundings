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
import {layCode,calmCode,windowCode} from './field.js'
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
    eye:{value:new T.Vector3()},atRest:{value:0},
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
    defines:{...more,TILTS:`vec2(${tilts})`,GRAIN:`vec3(${[usual(shades,34,i=>number(shades[i])),usual(shades,34,i=>number(shades[i+1])),usual(grain,68,i=>number(grain[i+3]))]})`,BLOCK:BLOCK.toFixed(1),SEARCH:quality==='low'?5:8,TAPS:quality==='low'?5:8,...(quality==='low'?{}:{BREAK:1}),...(quality==='low'||more.FLIGHT?{}:{STEPS:quality==='high'?7:5})},
    vertexShader:`
      attribute vec4 place; // corner, side, whether the outer ring is coarser
      uniform vec3 eye;
      #ifdef FIELD
      uniform sampler2D nearHeight,midHeight;uniform vec4 nearAt,midAt;uniform float nearDatum,midDatum;${windowCode}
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
        vec2 held=windows(p,m,n);float mk=held.x,nk=held.y;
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
      uniform vec3 eye,moonSun,soil,sunLight,earth,earthLight;uniform float moonSunTangent,atRest;
      uniform sampler2D shapeA,shadeA,shapeB,shadeB,trails;uniform vec2 spans;uniform vec4 trailsAt;
      #ifdef FIELD
      uniform sampler2D nearLight,nearMore,midLight,midMore;uniform vec4 nearAt,midAt;${windowCode}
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
        return (side*q.x+ahead*q.y*.5)*.18*rayShare(p,r);
      }
      #endif
      // The same tile laid down with changing offsets, so that no row of craters repeats. Only in
      // the narrow seams between two of them are both read: long filters make every reading dear.
      void lay(sampler2D shape,sampler2D shade,vec2 uv,vec2 dx,vec2 dy,float pick,out vec4 s,out vec2 h){
        #if defined(BREAK)||defined(FLIGHT)
        float k=pick*8.,i=floor(k),f=smoothstep(.44,.56,fract(k));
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
      #endif
      // Craters and lumps look alike at every size. So the same tile is laid down twice, four
      // times and eight times as large for an eye that is higher up or looks farther. Every other
      // size is a mirror image: north and south change places, and the Sun does not.
      vec4 laid(float k){return vec4(vec2(1.,mod(k,2.)<.5?1.:-1.)/(spans.x*exp2(k)),step(.5,k)*moonHash(k+3.));}
      float picked(vec2 p,float k){return moonWash(p/(21.*exp2(k))+3.7+k*5.1);}
      void sized(vec2 p,vec2 dx,vec2 dy,float k,float pick,out vec4 s,out vec2 h){
        vec4 at=laid(k);lay(shapeA,shadeA,p*at.xy+at.zw,dx*at.xy,dy*at.xy,pick,s,h);s.z*=sign(at.y);
      }
      // How much of this patch the Sun reaches, when its horizon has this mean and spread.
      float clears(vec2 h,float slope,float spare){
        float mean=h.x+slope,spread=sqrt(max(h.y-h.x*h.x,0.))+.0047+spare;
        return smoothstep(-1.15,1.15,(moonSunTangent-mean)/spread);
      }
      // What the jet leaves of the grain: little of the loose soil, but whole clods that sat fast.
      float firmer(float gone,float high){return mix(gone,1.,smoothstep(.0015,.005,high));}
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
        float mk=0.,nk=0.,sole=0.,over=0.,free=0.;vec2 under=vec2(0.);
        #ifdef FIELD
        vec2 m=(p-midAt.xy)/midAt.z,n=(p-nearAt.xy)/nearAt.z;
        vec2 held=windows(p,m,n);mk=held.x;nk=held.y;
        #endif
        vec2 dx=dFdx(p),dy=dFdy(p),line=(eye.xz-p)/max(away,.01);
        float soft=1.;
        #ifndef FLIGHT
        // Neither a lens nor an eye sees far lumps as sharply as a texture shows them.
        soft+=.12*smoothstep(3.,8.,away);dx*=soft;dy*=soft;
        #endif
        // How wide a point of the picture is there, across the view.
        float point=max(length(dx),length(dy))/soft,uneven=worn;
        #ifdef STEPS
        vec3 ray=world-eye;float far=length(ray);point=length(dFdx(ray/far))*far;
        // A lump as small as a point loses its shade in the mean of the tile sooner than on film. So far relief counts more.
        uneven*=1.+.3*smoothstep(.003,.009,point);
        #endif
        // Of the smallest shadows the photographs have fewer than the tile of the grain alone would cast.
        float grainy=.82*uneven,left=uneven,reach=1.-smoothstep(${{high:'.017,.028,point',medium:'.0145,.0245,point',low:'4.,5.5,away'}[quality]}),pickB=moonWash(p/3.3+9.1);
        #ifdef FLIGHT
        float grown=max(log2(min(length(dx),length(dy))/soft/.05),0.);
        #elif defined(STEPS)
        float grown=max(log2(away/12.),0.);
        #else
        float grown=0.;
        #endif
        float k0=floor(grown),f0=smoothstep(.35,.65,grown-k0),pick0=picked(p,k0),pick1=f0>0.?picked(p,k0+1.):0.;
        if(nk<1.){
          // From the large to the small. Each layer lies on the slope of the one
          // before, and must see the Sun over that slope as well.
          here=vec4(big.zw,1.,0.);
          vec2 q=(p-trailsAt.xy)/trailsAt.z+.5;
          if(trailsAt.w>0.&&all(greaterThan(q,vec2(.002)))&&all(lessThan(q,vec2(.998))))more.y=texture2D(trails,q).g*.8;
          #ifdef FIELD
          if(mk>0.){
            here=mix(here,textureGrad(midLight,m+.5,dx/midAt.z,dy/midAt.z),mk);
            vec4 c=textureGrad(midMore,m+.5,dx/midAt.z,dy/midAt.z);sole=c.a;over=c.b*.1;
            more.yz=mix(more.yz,max(vec2(2.*c.g-1.,1.-2.*c.g),0.),mk);
          }
          #endif
          #ifndef FLIGHT
          if(mk<1.&&dot(p,p)<169.)more.z=mix(swept(p,.1).x*(1.-more.y),more.z,mk);
          #endif
          // Where the jet has swept, little is left of the clods and small craters.
          left=(1.-.7*more.z)*uneven;
          #ifndef FLIGHT
          // Farther off one sees the sides of the lumps that stand on the ground (rocks.js). What lies flat in it is a line there.
          left*=1.-.75*smoothstep(12.,50.,away);
          #endif
        }
        // Where the line of sight ends, and what a point of the picture covers there, across the view and along it.
        vec2 met=p,across=dx,ahead=dy;
        #ifdef STEPS
        // What stands up hides what lies behind it. So the line of sight is followed down from above to the first lump in its
        // way, always in steps of about one point. Without that, soil seen low from afar is a carpet of lines. The heights are
        // read as wide as a point is, and a lump of that size loses the better half of its own in that: so they count more there,
        // but only where a point is wider than half a centimetre. The steps must be shorter than the lumps are high: begun at
        // three centimetres and with all heights drawn out, each row of the picture met another lump, and soil fell apart into dashes.
        {
          float flatly=(eye.y-world.y)/max(away,.01),up=clamp(flatly-dot(big.zw,line),max(.02,.35*flatly),9.),wide=point*soft,top=max(.015,1.5*wide),drop=top*2./float(STEPS),t=top,was=1.,h=0.,before=-9.,loose=1.-.8*smoothstep(.62,1.,more.y),gone=1.-.75*more.z,tall=1.+1.5*smoothstep(.004,.012,wide);
          vec2 way=line/up*(1.-smoothstep(60.,90.,away)),ob=moonHash(floor(pickB*8.+.5));
          vec4 at0=laid(k0),at1=laid(k0+1.);at0.zw+=moonHash(floor(pick0*8.+.5));at1.zw+=moonHash(floor(pick1*8.+.5));
          float la=max(0.,log2(wide*1.2*1024./spans.x)-k0),l1=max(0.,la-1.),lb=max(0.,log2(wide*1.2*1024./spans.y)),level=nk<1.?textureLod(shapeA,p*at0.xy+at0.zw,max(5.5,la+4.5)).x:0.,next=f0>0.?textureLod(shapeA,p*at1.xy+at1.zw,max(5.5,l1+4.5)).x:0.,w0=left*exp2(k0)*(1.-f0)*(1.-nk),w1=left*exp2(k0+1.)*f0*(1.-nk);
          #ifdef FIELD
          float ln=max(0.,log2(wide*float(textureSize(nearMore,0).x)/nearAt.z)),mean=nk>0.?textureLod(nearMore,n+.5,6.).b:0.;
          #endif
          for(int i=0;i<=STEPS;i++){
            vec2 q=p+way*t;h=0.;
            #ifdef FIELD
            if(nk>0.){vec4 c=textureLod(nearMore,(q-nearAt.xy)/nearAt.z+.5,ln);h=nk*(c.b-mean)*.08;loose=1.-.8*smoothstep(.62,1.,2.*c.g-1.);gone=1.-.75*max(1.-2.*c.g,0.);}
            #endif
            if(w0>0.)h+=w0*(textureLod(shapeA,q*at0.xy+at0.zw,la).x-level);
            if(w1>0.)h+=w1*(textureLod(shapeA,q*at1.xy+at1.zw,l1).x-next);
            if(reach>0.){float e=textureLod(shapeB,q/spans.y+ob,lb).x;h+=loose*grainy*firmer(gone,e)*e;}
            h*=mix(1.,tall,loose);float over=h-t;
            if(over>0.){if(i>0)t+=drop*over/(over+was);break;}
            was=-over;before=h;t-=drop;
          }
          t=max(t,-top);met+=way*t;
          // The side of a lump that looks at the eye is seen less slantingly than the flat ground. Two and a half times as long as
          // wide is enough: more of it draws streaks. While one walks, a point covers all of its ground, or the grain would glitter.
          // But then the thinnest marks, two to four points, lie there as flat dashes. An eye at rest gets them sharper: round.
          wide*=mix(1.1,.9,atRest);
          float face=before>-9.?(h-before)/drop*up:0.;
          across=vec2(-line.y,line.x)*wide;ahead=line*clamp(wide/max(up+face,.001),.7*wide,wide*clamp(mix(1.,.4,atRest)*sqrt(1.+1./(up*up)),.7,2.5));
        }
        #endif
        if(nk<1.){
          vec4 a;vec2 ha;
          sized(met,across,ahead,k0,pick0,a,ha);
          if(f0>0.){vec4 a1;vec2 h1;sized(met,across,ahead,k0+1.,pick1,a1,h1);a=mix(a,a1,f0);ha=mix(ha,h1,f0);}
          #ifdef FIELD
          // A lump that is higher than the shade of a small crater reaches the light. So no such shade has a smooth edge.
          if(over>0.){free=mk*smoothstep(-.002,.004,a.x*left-over);here.z=max(here.z,free);}
          #endif
          float rise=dot(here.xy,sunWay);
          // Boots have turned the soil over between their prints, and pressed it flat in them.
          left*=1.+.35*smoothstep(.15,.45,more.y)-.85*smoothstep(.55,1.,more.y);
          ha*=vec2(left,left*left);
          here+=vec4(a.yz*left,0.,a.w*(1.-.4*more.z));here.z*=clears(ha,rise,0.);more.x=ha.x+rise;
        }
        #ifdef FIELD
        if(nk>0.){
          vec2 bx=across/nearAt.z,by=ahead/nearAt.z;
          under=n+.5;n=(met-nearAt.xy)/nearAt.z+.5;
          vec4 c=textureGrad(nearMore,n,bx,by);more=mix(more,vec3(2.*c.r,max(vec2(2.*c.g-1.,1.-2.*c.g),0.)),nk);sole=mix(sole,c.a,nk);
          free=mix(free,smoothstep(.3,.9,2.*textureLod(nearMore,under,4.).r/max(moonSunTangent,.02)),nk);
        }
        #endif
        // The grain lies on all of it. No window round the visitor is fine enough to hold it. Farther
        // off nobody sees it, and what it adds is the same everywhere: its mean is GRAIN.
        float still=(1.-.8*smoothstep(.62,1.,more.y))*grainy,gone=1.-.75*more.z;
        vec4 b=vec4(0.,0.,0.,GRAIN.z);vec2 hb=GRAIN.xy;
        if(reach>0.){
          lay(shapeB,shadeB,met/spans.y,across/spans.y,ahead/spans.y,pickB,b,hb);
          b=mix(vec4(0.,0.,0.,GRAIN.z),b,reach);hb=mix(GRAIN.xy,hb,reach);
        }
        #ifdef FIELD
        // A grain that stands up reaches the light farther inside a shadow. So no shadow has a smooth edge, but for those of a sole.
        if(nk>0.)here=mix(here,textureGrad(nearLight,n-sunWay*clamp(b.x*still/max(moonSunTangent,.1),-.015,.015)*(1.-smoothstep(.62,.9,more.y))/nearAt.z,across/nearAt.z,ahead/nearAt.z),nk);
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
        float fast=still*firmer(gone,.025*hb.x);hb*=vec2(fast,fast*fast);
        // The shade between low crumbs is never quite black, because a point of the picture is as large as some of them. Behind
        // a tall clod it is, and where the ground under the crumbs looks away from the Sun all of them lie in one shadow. Under a high Sun a tile of two
        // millimetres has not the steep sides of a crumb: there its low slopes count more, and nothing else is left to see at noon.
        // With the Sun behind, the photographs show a third of the small shadows that the tile knows of: the clods stand before them.
        float high=smoothstep(.35,.9,moonSun.y),back=1.-smoothstep(.3,1.3,acos(clamp(dot(line,sunWay),-1.,1.)));vec2 broad=here.xy;
        b.yz*=still*firmer(gone,b.x);b.yz*=mix(1.,1.4/(1.+2.*length(b.yz)),high);
        here+=vec4(b.yz,0.,b.w*.6);here.z*=mix(clears(hb,steep,.02),1.,max((.5-.5*smoothstep(1.1,2.3,hb.x/max(moonSunTangent,.02)))*clears(vec2(0.),steep,.02),.75*back));more.x=max(more.x,hb.x+steep);
        vec3 face=normalize(vec3(-here.x,1.,-here.y)),level=normalize(vec3(-big.z,1.,-big.w));
        vec3 toEye=normalize(eye-world);
        // The land's own map is coarse and smooth. Near the edge of a shade that the windows know better they decide.
        float wide=clears(vec2(big.y,ridge),-.1*free,.004);
        float g=acos(clamp(dot(moonSun,toEye),-1.,1.));
        // With the Sun behind you every clod hides its own shadow.
        float flatEye=max(length(toEye.xz),1e-4);vec2 way=toEye.xz/flatEye;
        float behind=1.-smoothstep(.2,.9,acos(clamp(dot(way,sunWay),-1.,1.)));
        float hidden=max(max(behind*smoothstep(-.20,-.02,more.x-toEye.y/flatEye),smoothstep(0.,.3,dot(here.xy,way)-toEye.y/flatEye)*(1.-smoothstep(.5,.9,length(here.xy)))),exp(-g*g/.005));
        float lit=wide*mix(here.z,1.,hidden);
        // Seen low, the slopes that face you fill more of the picture than those that turn
        // away. Toward the Sun these are the dark ones. Low against the slope of the ground,
        // which may stand higher than the eye.
        float low=max(toEye.y/flatEye-dot(big.zw,way),.01),foot=point;
        float lost=.75*(TILTS.x*smoothstep(.04,.3,foot)+.6*TILTS.y*smoothstep(.008,.06,foot)),lean=sqrt(lost);
        // With the Sun behind and no lower than the eye, every slope that can be seen looks at the Sun as well. From seven metres
        // on the photographs show little of the relief there, and hardly any of the lighter and darker grains.
        float faint=(1.-smoothstep(.1,.65,g))*(1.-smoothstep(-.09,.03,toEye.y/flatEye-moonSunTangent));here.w*=1.-.9*faint;
        here.xy=mix(big.zw,here.xy,1.-.7*faint);broad=mix(big.zw,broad,1.-.7*faint);
        vec3 turned=vec3(way.x,0.,way.y)*lean*min(lean/low,.6),bulk=normalize(vec3(-broad.x,1.,-broad.y)+turned);
        face=normalize(vec3(-here.x,1.,-here.y)+turned);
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
        // full of small shade itself. In no photograph has a small crater a white rim. A crumb is not: its side in the light is
        // one bright point, and at the size of one or two points the photographs have as much light as dark in them.
        float c0=max(dot(bulk,moonSun),0.),c1=max(dot(bulk,toEye),a1*.35),plain=a0/(a0+a1),wall=max(c0/(c0+c1),.12*plain);
        float glow=moonSoil(a0,a1,g)*dull(pow(wall/plain,.9))*min(b0/(b0+b1)/wall,2.5);
        float tone=1.+.03*(1.-.7*faint)*(moonWash(p*.37)+moonWash(p*1.7)-1.)+here.w;
        tone*=1.-.09*more.y;
        #ifndef FLIGHT
        tone*=moonHalo(p); // from the landing on, so not in the ride
        #endif
        // Light from lit ground reaches a little way into the shadows.
        float bounce=.0016+.0030*max(0.,-dot(face.xz,sunWay))+.0012*(1.-face.y);bounce*=min(1.,4.*moonSun.y); // little of it is lit when the Sun is low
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
  const seat=new Float64Array(16)
  let when=0
  function update(camera,still=false){
    uniforms.eye.value.setFromMatrixPosition(camera.matrixWorld)
    // How still the eye is, over a fifth of a second. Someone who only breathes stands still, and so does a photograph.
    const now=performance.now(),seconds=Math.min(1,Math.max(1e-3,(now-when)/1e3)),{elements}=camera.matrixWorld;let moved=0
    for(let i=0;i<16;i++)moved+=Math.abs(elements[i]-seat[i])
    seat.set(elements);when=now
    uniforms.atRest.value=still?1:uniforms.atRest.value+(Math.max(0,1-moved/seconds/.12)-uniforms.atRest.value)*(1-Math.exp(-seconds/.2))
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
