// The ground close to the visitor, put together afresh as they walk: soil, then
// stones, then every boot that has stood here. Two square windows of height
// follow the eye. The fine one holds everything. The wide one leaves out the
// small relief of the soil, which regolith.js adds more sharply than it could. The graphics card then finds what
// lies in shadow: a point is dark when the height of the shadow over it, carried
// away from the Sun from each obstacle and sinking with its angle, is above the ground.
// Doubling the distance at every pass makes that exact in eight.
import {SPAN,WIDE,FAR} from './ground.js'
import {sweptCode,grainCode,markCode,pieces,room,left} from './scour.js'
import {treadCode} from './prints.js'
import {REACH} from './rough.js'

export const layCode=`
vec2 moonHash(float n){return fract(sin(vec2(n,n+17.31))*vec2(43758.5453,22578.1459));}
float moonWash(vec2 p){
  vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  vec4 h=fract(sin(vec4(dot(i,vec2(127.1,311.7)),dot(i+vec2(1.,0.),vec2(127.1,311.7)),dot(i+vec2(0.,1.),vec2(127.1,311.7)),dot(i+1.,vec2(127.1,311.7))))*43758.5453);
  return mix(mix(h.x,h.y,f.x),mix(h.z,h.w,f.x),f.y);
}
`
// The windows follow the visitor in leaps: when he is that share of their span away from the middle. How much of them counts
// at p hangs on how far p is from the eye, so nothing in the picture changes when they leap. m and n say where p lies in
// the wide and in the fine one, from the middle: neither is read near its own edge.
export const LEAP=[.11,.10]
export const windowCode=`
vec2 windows(vec2 p,vec2 m,vec2 n){
  vec2 edge=max(abs(vec2(m.x,n.x)),abs(vec2(m.y,n.y))),far=length(p-eye.xz)/vec2(midAt.z,nearAt.z);
  return (1.-smoothstep(vec2(.46),vec2(.49),edge))*(1.-smoothstep(vec2(.267,.275),vec2(.33,.348),far));
}
`
// How much of its small relief the soil keeps from place to place: where photographs show it, as rough as there.
export const calmCode=`
uniform sampler2D moonRough;
float calm(vec2 p){return (.80+.30*moonWash(p/6.3+2.1))*exp2(2.*textureLod(moonRough,p/${REACH.toFixed(1)}+.5,0.).r-1.);}
`
const crumbCode=`
// Pieces of a rim have slid in and clods lie over it: no small crater is a clean ellipse.
vec2 frayed(vec2 p,float wide){
  vec2 a=vec2(moonWash(p*9.),moonWash(p*9.+31.))-.5,b=vec2(moonWash(p*29.+7.),moonWash(p*29.+43.))-.5;
  return min(wide,.2)*(.4*a+.28*b);
}
// Nor are the larger ones, which are part of the land. On calm ground this would only make lumps, and on the broad wall of
// a crater of five metres a washboard: that one goes on being steep half a metre further up and down.
float moonLand(vec2 p){
  vec2 at=p/${SPAN.toFixed(1)}+.5,fall=textureLod(moonNear,at,0.).zw;
  float steep=smoothstep(.16,.34,length(fall));
  if(steep<=0.)return moonBase(p);
  vec2 along=normalize(fall)*${(.5/SPAN).toFixed(7)};
  float broad=dot(textureLod(moonNear,at+along,0.).zw+textureLod(moonNear,at-along,0.).zw,fall)/(2.*dot(fall,fall));
  return moonBase(p+steep*(1.-.85*smoothstep(.3,.75,broad))*frayed(p,.2));
}
// Broken soil is a heap of round crumbs that touch, of all sizes and in no order.
float crumbled(vec2 p){
  float sum=-.003,size=.055;
  for(int k=0;k<3;k++){
    if(size<texel*2.2)break;
    vec2 q=p/size+float(k)*17.3,i=floor(q);float top=0.;
    for(int j=0;j<9;j++){
      vec2 o=i+vec2(j%3-1,j/3-1),h=moonHash(dot(o,vec2(127.1,311.7)));
      float own=fract(h.x*7.3+h.y*3.1),d=distance(o+h,q)/(.3+.55*own);
      if(d<1.)top=max(top,own*sqrt(1.-d*d));
    }
    sum+=size*.24*top;size*=.48;
  }
  return sum;
}
`
// Smooth height from the coarse grids, without their corners. Far out the near one gives way to
// the wider ones as in heightCode (regolith.js), or a visitor there would stand beside the ground.
export const baseCode=`
uniform sampler2D moonNear,moonWide,moonFar;
float moonSpline(sampler2D map,vec2 at){
  float n=float(textureSize(map,0).x);
  vec2 g=at*n-.5,i=floor(g),f=g-i,o=1.-f;
  vec2 w0=o*o*o/6.,w1=(4.-6.*f*f+3.*f*f*f)/6.,w3=f*f*f/6.,g0=w0+w1,g1=1.-g0;
  vec2 a=(i-.5+w1/g0)/n,b=(i+1.5+w3/g1)/n;
  return mix(mix(textureLod(map,b,0.).r,textureLod(map,vec2(a.x,b.y),0.).r,g0.x),mix(textureLod(map,vec2(b.x,a.y),0.).r,textureLod(map,a,0.).r,g0.x),g0.y);
}
float moonBase(vec2 p){
  float d=max(abs(p.x),abs(p.y)),k=smoothstep(${(SPAN*.4).toFixed(1)},${(SPAN*.49).toFixed(1)},d),m=smoothstep(${(WIDE*.42).toFixed(1)},${(WIDE*.49).toFixed(1)},d),h=0.;
  if(k<1.)h=(1.-k)*moonSpline(moonNear,p/${SPAN.toFixed(1)}+.5);
  if(k>0.&&m<1.)h+=k*(1.-m)*moonSpline(moonWide,p/${WIDE.toFixed(1)}+.5);
  if(m>0.)h+=m*moonSpline(moonFar,p/${FAR.toFixed(1)}+.5);
  return h;
}
`
// With the clock turned forward forty prints of a walk come at once. Whatever is composed anew costs the smaller
// copies of the whole window as well. So patches are drawn as one where that covers no more than 'spare' points beside them.
export function joined(list,spare){
  const size=([a,b,c,d])=>(c-a)*(d-b),out=[]
  for(let one of list){
    for(let i=0;i<out.length;i++){
      const o=out[i],both=[Math.min(one[0],o[0]),Math.min(one[1],o[1]),Math.max(one[2],o[2]),Math.max(one[3],o[3])]
      if(size(both)<=size(one)+size(o)+spare){one=both;out.splice(i,1);i=-1}
    }
    out.push(one)
  }
  return out
}
export function createField({T,renderer,ground,regolith,stones,prints,sun,quality='high'}){
  const plan={high:[[7.68,1536],[38.4,1024]],medium:[[8.192,1024],[38.4,768]],low:[[7.68,640],[38.4,512]]}[quality]
  const u=regolith.uniforms,tileA=u.shapeA,tileB=u.shapeB
  const target=(size,format,type,mips,linear=true)=>new T.WebGLRenderTarget(size,size,{format,type,depthBuffer:false,generateMipmaps:mips,
    magFilter:linear?T.LinearFilter:T.NearestFilter,minFilter:mips?T.LinearMipmapLinearFilter:linear?T.LinearFilter:T.NearestFilter,anisotropy:mips?quality==='low'?2:8:1})
  const windows=plan.map(([span,size],i)=>({
    span,size,fine:i===0,x:undefined,z:0,datum:0,at:new T.Vector4(),
    height:target(size,T.RGBAFormat,T.HalfFloatType,false),
    light:target(size,T.RGBAFormat,T.HalfFloatType,true),more:target(size,T.RGBAFormat,T.UnsignedByteType,true)
  }))
  const reach=[0,1].map(()=>target(Math.max(...plan.map(p=>p[1])),T.RGFormat,T.HalfFloatType,false))
  const stage=new T.Scene(),view=new T.Camera(),plane=new T.PlaneGeometry(2,2)
  const frame={middle:{value:new T.Vector2()},span:{value:1},datum:{value:0},texel:{value:1},whole:{value:1}}
  const flatVertex='varying vec2 at;void main(){at=uv;gl_Position=vec4(position.xy,0.,1.);}'
  const pass=(uniforms,fragmentShader,more={})=>new T.ShaderMaterial({uniforms:{...frame,...uniforms},vertexShader:flatVertex,fragmentShader,depthTest:false,depthWrite:false,...more})
  const tileCode=calmCode+`
    uniform vec2 spans;uniform sampler2D shapeA,shapeB;
    // As in regolith.js, or a crater would move when a visitor comes near.
    vec4 lay(sampler2D map,vec2 uv,float pick,float lod){${quality==='low'?`
      return textureLod(map,uv,lod);`:`
      float k=pick*8.,i=floor(k),f=smoothstep(.44,.56,fract(k));
      vec4 a=textureLod(map,uv+moonHash(f<1.?i:i+1.),lod);
      return f>0.&&f<1.?mix(a,textureLod(map,uv+moonHash(i+1.),lod),f):a;`}
    }
    ${sweptCode}${grainCode}
    // The small relief at p, and nothing finer than 'wide' metres. Where the jet has
    // swept, the larger forms are left, worn down, and the firmest clods. No window is fine enough
    // for the grain. regolith.js lays it on top.
    vec4 small(vec2 p,float wide){
      float pick=moonWash(p/21.+3.7);
      vec4 a=lay(shapeA,p/spans.x,pick,max(0.,log2(wide*1024./spans.x)));
      vec2 s=swept(p,wide);
      if(s.x>0.){
        float low=lay(shapeA,p/spans.x,pick,log2(.16*1024./spans.x)).x,clod=a.x-low;
        a.x=mix(a.x,.6*low/(1.+abs(low)/.015)+.08*clod+.6*firm(p)*max(clod-.010,0.),s.x);a.w*=1.-.4*s.x;
      }
      return vec4(a.x*calm(p)+s.y,s.x,0.,a.w);
    }
    // The marks of the landing, drawn beforehand: what was dug, and what was heaped up.
    uniform sampler2D dug;uniform float part,marked;
    float mark(vec2 uv){vec2 c=marked>0.?textureLod(dug,uv*part,0.).rg:vec2(0.);return c.x-c.y*exp(c.x*140.);}`
  const drawn={dug:{value:null},part:{value:1},marked:{value:0}}
  const soil=pass({moonNear:u.moonNear,moonWide:u.moonWide,moonFar:u.moonFar,shapeA:tileA,shapeB:tileB,spans:u.spans,moonRough:u.moonRough,...drawn},`
    uniform vec2 middle;uniform float span,datum,texel,whole;varying vec2 at;
    ${layCode}${baseCode}${tileCode}${crumbCode}
    void main(){
      vec2 p=middle+(at-.5)*span;float m=mark(at),turned=.6*smoothstep(.003,.02,abs(m));vec4 s;
      float base=moonLand(p)-datum+m;
      if(whole<.5)s=vec4(swept(p,texel).yx,0.,0.);else s=small(p,texel);
      // The wall of a crater has broken away: crumbs of all sizes lie on it. They reach the light inside its shade, so in no
      // photograph a small crater looks as if it were punched.
      float broken=whole*smoothstep(.16,.36,length(vec2(dFdx(base),dFdy(base)))/texel);
      if(broken>0.)s.x+=broken*crumbled(p);
      // The second number says how much the soil was turned over or, below nought, swept away.
      gl_FragColor=vec4(base+s.x,turned-s.y*max(1.-3.*turned,0.),s.w,-90.);
    }`)
  const marks=new T.ShaderMaterial({
    uniforms:{...frame},depthTest:false,depthWrite:false,side:T.DoubleSide,
    blending:T.CustomBlending,blendEquation:T.MinEquation,blendSrc:T.OneFactor,blendDst:T.OneFactor,
    vertexShader:markCode.vertex,fragmentShader:layCode+markCode.fragment
  })
  const blank=pass({},'void main(){gl_FragColor=vec4(0.);}')
  // Stones and soles share one list of instances: place, turn, and four numbers.
  // Stones only throw shadows here. Their height has a channel of its own.
  const most=6000,quad=new T.InstancedBufferGeometry()
  quad.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0, 1,-1,0, 1,1,0, -1,1,0],3));quad.setIndex([0,1,2,0,2,3])
  const place=new T.InstancedBufferAttribute(new Float32Array(most*4),4),look=new T.InstancedBufferAttribute(new Float32Array(most*4),4)
  place.setUsage(T.DynamicDrawUsage);look.setUsage(T.DynamicDrawUsage)
  quad.setAttribute('place',place);quad.setAttribute('look',look)
  const bare=pass({image:{value:null}},'uniform sampler2D image;varying vec2 at;void main(){gl_FragColor=vec4(texture2D(image,at).r,0.,0.,1.);}')
  const turnVertex=big=>`attribute vec4 place,look;uniform vec2 middle;uniform float span;varying vec2 at,ground;varying vec4 how;varying float up;
    void main(){
      float big=${big};at=position.xy*big;how=look;up=place.z;
      float c=cos(place.w),s=sin(place.w);
      vec2 p=place.xy+vec2(at.x*c+at.y*s,-at.x*s+at.y*c);ground=p;
      gl_Position=vec4((p-middle)/span*2.,0.,1.);
    }`
  const lumps=new T.ShaderMaterial({
    uniforms:{...frame,image:{value:null},part:{value:1}},depthTest:false,depthWrite:false,side:T.DoubleSide,
    blending:T.CustomBlending,blendEquation:T.MaxEquation,blendSrc:T.OneFactor,blendDst:T.OneFactor,
    // It lies on the soil that is here, and not on the bare land: rocks.js sets it down in the same way.
    vertexShader:'uniform sampler2D image;uniform float part;'+turnVertex('look.x*.62').replace('up=place.z;',`up=place.z;
      vec2 uv=(place.xy-middle)/span+.5,o=vec2(.3,-.3)*look.x/span;
      if(max(abs(uv.x-.5),abs(uv.y-.5))+o.x<.5)up=.25*(textureLod(image,(uv+o.xx)*part,0.).r+textureLod(image,(uv+o.xy)*part,0.).r+textureLod(image,(uv+o.yx)*part,0.).r+textureLod(image,(uv+o.yy)*part,0.).r)-look.w;`),
    fragmentShader:`varying vec2 at,ground;varying vec4 how;varying float up;
      void main(){
        // how: width, its share across, height, and how deep it sits.
        vec2 q=abs(at/(how.x*.5*vec2(1.,how.y)));
        float r=pow(q.x,2.6)+pow(q.y,2.6);
        if(r>=1.)discard;
        gl_FragColor=vec4(-90.,0.,0.,up+how.z*pow(1.-r,.42));
      }`
  })
  const soles=new T.ShaderMaterial({
    uniforms:{...frame,moonNear:u.moonNear,moonWide:u.moonWide,moonFar:u.moonFar,shapeA:tileA,shapeB:tileB,spans:u.spans,moonRough:u.moonRough,...drawn},depthTest:false,depthWrite:false,transparent:true,side:T.DoubleSide,
    blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,
    vertexShader:'uniform float whole;varying float level;'+layCode+tileCode+turnVertex('max(.30,look.w*2.7)').replace('ground=p;',`ground=p;level=small(place.xy,.25).x*whole;
      vec2 uv=(place.xy-middle)/span+.5,o=vec2(.07,0.)/span;level+=.25*(mark(uv+o)+mark(uv-o)+mark(uv+o.yx)+mark(uv-o.yx));`),
    fragmentShader:`uniform vec2 middle;uniform float datum,texel,whole,span;varying vec2 at,ground;varying vec4 how;varying float up,level;
      ${layCode}${baseCode}${tileCode}${crumbCode}${prints.code}
      // Later steps have crossed the prints of the crew: sides slid in, dust fills the pattern. And no
      // rim is a wall, it is a row of lumps.
      vec3 trodden(vec3 h,vec2 p,float seed,float old,float lumps){
        float n=.6*moonWash(p*15.+seed*9.)+.4*moonWash(p*41.+seed*5.),full=.88-.6*fract(seed*7.3),slid=old*smoothstep(full-.12,full+.12,n);
        h.x=min(h.x,0.)*(1.-.75*slid)*(1.-.35*old*fract(seed*3.7))+max(h.x,0.)*(1.-.5*old)*mix(1.,2.*smoothstep(.45,.8,n),.5+.4*old)+slid*(.9*lumps-.002);
        h.y=mix(h.y,min(h.y,.7),slid);
        return h;
      }
      void main(){
        float old=step(1.5,abs(how.y)),wide=spans.x*.5,lumps=0.,off=length(at/vec2(.075,.17));vec3 h;
        if(how.w<=0.&&off>2.3)discard; // nothing of a print reaches so far
        if(how.w>0.){vec2 at=at+frayed(ground,how.w);h=pit(at,how.x,how.w,how.z,texel);}
        else h=sole(vec2(at.x,-at.y),frayed(ground,.015+.045*old),how.x,sign(how.y),how.z,texel);
        // Where the crew went to and fro, the soil between their prints is churned as well. Not round a
        // measured one: there the photograph shows the soil, and the other prints in it.
        float churned=.85*step(1.85,abs(how.y))*(1.-smoothstep(1.2,2.3,off)),print=h.z;h.z=max(h.z,churned);
        if(h.z<=0.)discard;
        h.x*=print/h.z;h.y=mix(min(churned,.5),h.y,print/h.z);
        float own=small(ground,texel).x*whole+mark((ground-middle)/span+.5),soil=own;
        // A small crater is a part of the land and keeps the small relief of its soil. A sole
        // presses it flat. Round it, and over older prints, lies in lumps what it pushed aside.
        if(how.w<=0.||how.x>=0.){
          float inside=smoothstep(.62,1.,h.y);
          lumps=how.w<=0.?crumbled(ground):clamp(1.3*lay(shapeA,ground/wide,how.z,max(0.,log2(texel*1024./wide))).x,-.004,.012);
          if(how.w<=0.)h=trodden(h,ground,how.z,old,lumps);
          soil=mix(own+whole*(.5+.5*old)*lumps,mix(level,own,.3+.3*old),inside);
        }
        gl_FragColor=vec4(moonLand(ground)-datum+soil+h.x,h.y,0.,h.z);
      }`
  })
  // Where along the sole a point lies: see prints.js. It goes into the last channel of a finished map, a little past the
  // edge of the print, so that the map can be read between its points.
  const treads=new T.ShaderMaterial({
    uniforms:{...frame},depthTest:false,depthWrite:false,transparent:true,side:T.DoubleSide,
    blending:T.CustomBlending,blendSrc:T.ZeroFactor,blendDst:T.OneFactor,blendSrcAlpha:T.OneFactor,blendDstAlpha:T.ZeroFactor,
    vertexShader:turnVertex('.30'),
    fragmentShader:`uniform float texel;varying vec2 at,ground;varying vec4 how;varying float up;
      ${prints.code}${treadCode}
      void main(){
        vec2 p=bent(vec2(at.x,-at.y),sign(how.y));
        if(how.w>0.||outline(p)>max(.012,1.5*texel))discard;
        gl_FragColor=vec4(0.,0.,0.,treadKept(p.y));
      }`
  })
  const start=pass({image:{value:null},part:{value:1}},`uniform sampler2D image;varying vec2 at;void main(){vec4 h=texture2D(image,at);gl_FragColor=vec4(max(h.r,h.a),0.,0.,1.);}`)
  // One texel of the shared pair of maps covers one texel of the window.
  const carry=pass({image:{value:null},shift:{value:new T.Vector2()},fall:{value:0},far:{value:0},part:{value:1}},`
    uniform sampler2D image;uniform vec2 shift;uniform float fall,far,part;varying vec2 at;
    void main(){
      vec2 here=texture2D(image,at*part).rg,q=at+shift;
      if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){
        vec2 there=texture2D(image,q*part).rg;there.x-=fall;there.y+=far;
        if(there.x>here.x)here=there;
      }
      gl_FragColor=vec4(here,0.,1.);
    }`)
  const code=`uniform sampler2D height,shadow;uniform float texel,size,part,tangent,wide;varying vec2 at;
    float up(vec2 o){return texture2D(height,at+o/size).r;}
    // How much of the Sun's disc is hidden, and how steeply the obstacle stands. What stands
    // right over a point does not count, or a stone has a black ring on its sunny side.
    vec2 dark(){
      float hidden=0.,rise=0.;
      for(int i=-1;i<2;i++){
        vec2 q=at+vec2(0.,float(i)*.75/size),s=texture2D(shadow,q*part).rg;float over=s.x-texture2D(height,q).r;
        hidden+=(i==0?.5:.25)*min(s.y/texel,1.)*smoothstep(0.,s.y*wide+.0009,over-.0003);
        rise=max(rise,s.y>0.?tangent+over/s.y:0.);
      }
      return vec2(hidden,rise);
    }`
  const finish=pass({height:{value:null},shadow:{value:null},size:{value:1},part:{value:1},tangent:{value:0},wide:{value:0}},`${code}
    void main(){
      vec4 h=texture2D(height,at);
      vec2 slope=vec2(up(vec2(1.,0.))-up(vec2(-1.,0.)),up(vec2(0.,1.))-up(vec2(0.,-1.)))/(2.*texel);
      gl_FragColor=vec4(slope,1.-dark().x,h.b);
    }`)
  const rest=pass({height:{value:null},shadow:{value:null},size:{value:1},part:{value:1},tangent:{value:0},wide:{value:0}},`${code}uniform float whole;
    void main(){
      vec4 h=texture2D(height,at);vec2 s=texture2D(shadow,at*part).rg;
      // How high the point stands over what lies a hand away. The wide window knows no lumps: there it is how high the shade
      // stands over the point, for the lumps that regolith.js lays on it.
      vec2 o=vec2(.045/texel,0.);float mean=.25*(up(o.xy)+up(-o.xy)+up(o.yx)+up(-o.yx));
      gl_FragColor=vec4(min(dark().y*.5,1.),.5+.5*clamp(h.g,-1.,1.),clamp(whole<.5?s.y>0.?(s.x-h.r)*10.:0.:.5+(h.r-mean)/.08,0.,1.),0.);
    }`)
  const sheet=new T.Mesh(plane,soil),many=new T.Mesh(quad,lumps)
  sheet.frustumCulled=many.frustumCulled=false
  function run(mesh,to,rect){
    stage.children.length=0;stage.children.push(mesh)
    to.scissorTest=!!rect
    if(rect)to.scissor.set(...rect)
    renderer.setRenderTarget(to);renderer.render(stage,view)
  }
  const full=(material,to,rect)=>{sheet.material=material;run(sheet,to,rect)}
  function instances(material,to,list,write,rect){
    many.material=material
    for(let from=0;from<list.length;from+=most){
      const n=Math.min(most,list.length-from)
      for(let i=0;i<n;i++)write(list[from+i],i*4)
      place.needsUpdate=look.needsUpdate=true;quad.instanceCount=n
      run(many,to,rect)
    }
  }
  const low=new T.Vector2()
  function compose(w,rect){
    const target=renderer.getRenderTarget(),auto=renderer.autoClear,texel=w.span/w.size,part=w.size/reach[0].width
    renderer.autoClear=false
    frame.middle.value.set(w.x,w.z);frame.span.value=w.span;frame.datum.value=w.datum;frame.texel.value=texel;frame.whole.value=w.fine?1:0
    // The marks go to the maps that find the shadows later, which are still free. A boot
    // or a pit stands on the ground round its middle, which may lie outside the patch.
    const near=[w.x,w.z].every((v,i)=>v+w.span/2>room[i][0]&&v-w.span/2<room[i][1])
    drawn.marked.value=near?1:0;drawn.part.value=part;drawn.dug.value=reach[0].texture
    if(near){
      const more=Math.ceil(1.2/texel),wider=rect&&[Math.max(0,rect[0]-more),Math.max(0,rect[1]-more),rect[2]+2*more,rect[3]+2*more]
      reach[0].viewport.set(0,0,w.size,w.size)
      full(blank,reach[0],wider)
      instances(marks,reach[0],pieces,(s,o)=>{
        place.array[o]=s.a[0];place.array[o+1]=s.a[1];place.array[o+2]=s.b[0];place.array[o+3]=s.b[1]
        look.array[o]=s.wide;look.array[o+1]=s.deep;look.array[o+2]=s.kind;look.array[o+3]=open
      },wider)
    }
    full(soil,w.height,rect)
    const half=w.span/2+.4
    // The drawn stones are cut smaller than the patch that stays dark under them. With a
    // low Sun its rim looks like their foot, with a high light like a black ring.
    const high=Math.min(1,Math.max(0,sun.direction.y*2-.8)),fit=1-.27*high*high*(3-2*high)
    // A point of the wide window is as large as a small stone: its shadow would be a blur that begins beside its foot.
    // So stones out there bring their own (rocks.js).
    const list=w.fine?stones.within(w.x,w.z,()=>half*1.42,texel*1.2).filter(s=>Math.abs(s.x-w.x)<half&&Math.abs(s.z-w.z)<half):[]
    // Nobody crossed the prints that Aldrin photographed for the soil engineers (5876 to 5880, see crew.js), nor those of
    // which a photograph shows the bars.
    const crossed=p=>p.kind===2&&!p.fresh&&Math.hypot(p.x+7.76,p.z+3.49)>1.2,print=(p,o)=>{
      place.array[o]=p.x;place.array[o+1]=p.z;place.array[o+2]=0;place.array[o+3]=p.yaw
      look.array[o]=p.deep??.5;look.array[o+1]=(p.side??1)*(crossed(p)?p.measured?1.7:2:1);look.array[o+2]=Math.abs(Math.sin(p.x*12.9898+p.z*78.233)*43758.5453)%1;look.array[o+3]=p.wide??0
    }
    // The measured prints of the crew lie over the made-up ones, and under everybody else's.
    const later=p=>p.measured?1:p.kind===2?0:2,steps=prints.within(w.x,w.z,half).sort((a,b)=>later(a)-later(b))
    instances(soles,w.height,steps,print,rect)
    if(list.length){
      const more=Math.ceil(1.2/texel)
      reach[1].viewport.set(0,0,w.size,w.size);bare.uniforms.image.value=w.height.texture
      full(bare,reach[1],rect&&[Math.max(0,rect[0]-more),Math.max(0,rect[1]-more),rect[2]+2*more,rect[3]+2*more])
      lumps.uniforms.image.value=reach[1].texture;lumps.uniforms.part.value=part
      instances(lumps,w.height,list,(s,o)=>{
        const deep=s.d*s.tall*s.sunk
        place.array[o]=s.x;place.array[o+1]=s.z;place.array[o+2]=ground.height(s.x,s.z)-w.datum-deep;place.array[o+3]=s.yaw
        look.array[o]=s.d*fit;look.array[o+1]=s.wide;look.array[o+2]=s.d*s.tall;look.array[o+3]=deep
      },rect)
    }
    // The lower edge of the light decides where a shadow begins, and its width how soft
    // it ends. The Sun is half a degree wide, the Earth two.
    const rim=sun.uniforms.moonSunHalf.value,tangent=Math.tan(Math.asin(sun.direction.y)-rim),wide=2*rim/Math.max(.01,1-sun.direction.y**2)
    low.set(sun.direction.x,sun.direction.z).normalize()
    // Every obstacle that can reach the patch lies within the last pass toward the light:
    // to its east while the crew was here, to its west in the evening and at night.
    const passes=w.fine?8:7,reaches=(i,v,more)=>{const from=Math.max(0,Math.floor(rect[i]+Math.min(0,v)-more));return [from,Math.min(w.size,Math.ceil(rect[i]+rect[i+2]+Math.max(0,v)+more))-from]}
    let area=null
    if(rect){const [x,across]=reaches(0,low.x*2**passes,0),[y,down]=reaches(1,low.y*2**passes,4);area=[x,y,across,down]}
    const span=to=>{to.viewport.set(0,0,w.size,w.size)}
    reach.forEach(span)
    start.uniforms.image.value=w.height.texture
    full(start,reach[0],area)
    let a=0
    for(let i=0;i<passes;i++){
      const k=2**i
      carry.uniforms.image.value=reach[a].texture;carry.uniforms.part.value=part
      carry.uniforms.shift.value.set(low.x*k/w.size,low.y*k/w.size);carry.uniforms.fall.value=k*texel*tangent;carry.uniforms.far.value=k*texel
      full(carry,reach[1-a],area);a=1-a
    }
    for(const [material,to] of [[finish,w.light],[rest,w.more]]){
      const v=material.uniforms
      v.height.value=w.height.texture;v.shadow.value=reach[a].texture;v.size.value=w.size;v.part.value=part;v.tangent.value=tangent;v.wide.value=wide
      full(material,to,rect)
    }
    instances(treads,w.more,steps,print,rect)
    renderer.setRenderTarget(target);renderer.autoClear=auto
  }
  const lit=new T.Vector3(),changed=[]
  let open=1
  let turn=0
  const [near,mid]=windows
  Object.assign(u,{nearLight:{value:near.light.texture},nearMore:{value:near.more.texture},nearHeight:{value:near.height.texture},nearAt:{value:near.at},nearDatum:{value:0},
    midLight:{value:mid.light.texture},midMore:{value:mid.more.texture},midHeight:{value:mid.height.texture},midAt:{value:mid.at},midDatum:{value:0}})
  regolith.attach()
  return {
    windows,
    // For whoever builds the shaders before they are needed: see world.js.
    passes:[...[soil,blank,bare,start,carry,finish,rest].map(m=>new T.Mesh(plane,m)),...[marks,lumps,soles,treads].map(m=>new T.Mesh(quad,m))],
    // Everything that was drawn is out of date: a new Sun, another hour, a clean slate.
    // With a place, only what lies round it: a stone was taken from there, or lies there now.
    time(clock){const now=Math.round(left(clock)*8)/8;if(now!==open){open=now;for(const w of windows)w.old=true}},
    touch(x,z){if(x===undefined)for(const w of windows)w.x=undefined;else changed.push({x,z})},
    update(x,z){
      const moved=lit.distanceToSquared(sun.direction)>2.5e-7
      if(moved){lit.copy(sun.direction);for(const w of windows)w.old=true}
      const fresh=prints.take()
      if(!fresh)for(const w of windows)w.old=true
      const redo=[...fresh??[],...changed.splice(0)]
      windows.forEach((w,i)=>{
        const lost=w.x===undefined||Math.max(Math.abs(x-w.x),Math.abs(z-w.z))>w.span*LEAP[w.fine?1:0]
        if(lost){
          // Snap to whole texels, so that the ground does not crawl.
          const step=w.span/w.size*32
          w.x=Math.round(x/step)*step;w.z=Math.round(z/step)*step;w.datum=ground.height(w.x,w.z)
          w.at.set(w.x,w.z,w.span,1);u[i?'midDatum':'nearDatum'].value=w.datum
        }
        // While the Sun is being moved the wide window takes turns.
        if(lost||w.old&&(w.fine||++turn%2===0)){compose(w);w.old=false}
        else{
          const list=[]
          for(const p of redo){
            const t=w.span/w.size,px=(p.x-w.x+w.span/2)/t,pz=(p.z-w.z+w.span/2)/t,r=.32/t,x=-low.x*.8/t,z=-low.y*.8/t
            // The new shadow lies on the side away from the light.
            const a=Math.floor(Math.max(0,px-r+Math.min(0,x))),b=Math.floor(Math.max(0,pz-r-4+Math.min(0,z))),c=Math.ceil(Math.min(w.size,px+r+Math.max(0,x))),d=Math.ceil(Math.min(w.size,pz+r+4+Math.max(0,z)))
            if(c>a&&d>b)list.push([a,b,c,d])
          }
          for(const [a,b,c,d] of joined(list,w.size**2/8))compose(w,[a,b,c-a,d-b])
        }
      })
    },
    dispose(){for(const w of windows){w.height.dispose();w.light.dispose();w.more.dispose()}for(const t of reach)t.dispose();plane.dispose();quad.dispose();for(const m of [soil,marks,blank,bare,lumps,soles,treads,start,carry,finish,rest])m.dispose()}
  }
}
