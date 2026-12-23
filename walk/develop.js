// The museum's picture. The rooms are drawn in the light they really have, where
// a lamp is brighter than white paper. Here they are developed once for the
// screen: a little shade where two things meet, a glow round whatever is
// brighter than paper, a shoulder instead of a hard cut, and a last step too
// small to see that keeps a dark wall from falling into bands.
import * as T from 'three'

const own=new WeakMap()
// True while the visitor's own view is drawn, and not a thumbnail or a strip.
export const facing=renderer=>(renderer.getRenderTarget?.()??null)===(own.get(renderer)??null)
// How bright a lamp is drawn when white paper is 1. In truth it is far brighter,
// and its glow is worked out as if it were. But the edge of a lamp is the mean of
// lamp and wall, and next to a very bright one that mean is a row of steps.
export const LAMP=1.8
// Whatever writes this as its alpha is a finished picture and stays as it is.
const FINISHED=1000
// Whatever writes this has its shade in its own colours and gets none from here.
// It still glows and takes the tone of the room.
export const PAINTED=50

const triangle=new T.BufferGeometry()
triangle.setAttribute('position',new T.Float32BufferAttribute([-1,3,0,-1,-1,0,3,-1,0],3))
const vertexShader='varying vec2 at;void main(){at=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}'
const value=v=>({value:v})
const pass=(uniforms,fragmentShader)=>new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,
  depthTest:false,depthWrite:false,toneMapped:false,blending:T.NoBlending})
const buffer=(format=T.RGBAFormat)=>new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,format,depthBuffer:false,generateMipmaps:false})
const nearest=target=>{target.texture.minFilter=target.texture.magFilter=T.NearestFilter;return target}

// Exact up to .72, so words and pictures keep their colours. Above it nothing
// is cut off: orange goes to yellow and then to white, never to pink.
export const shoulder=`
  vec3 shoulder(vec3 c){
    const float s=.72;
    float m=max(c.r,max(c.g,c.b));
    if(m<=s)return c;
    vec3 each=mix(c,1.-(1.-s)*(1.-s)/(max(c,vec3(s))+1.-2.*s),step(vec3(s),c));
    return mix(c*((1.-(1.-s)*(1.-s)/(m+1.-2.*s))/m),each,.55);
  }`

export function developer(renderer,{lean=false}={}){
  const {extensions}=renderer
  // Without a canvas for real light the rooms are drawn as they always were.
  if(!extensions.has('EXT_color_buffer_float')&&!extensions.has('EXT_color_buffer_half_float'))
    return {target:null,finished:1,info:renderer.info.render,lean:true,prime:(what,camera,scene=what)=>renderer.compileAsync(what,camera,scene),
      render(scene,camera,{box=null,to=null}={}){
        const r=renderer.getPixelRatio()
        if(to){
          if(box)to.scissor.set(...box)
          to.scissorTest=!!box;renderer.setRenderTarget(to)
          try{renderer.render(scene,camera)}finally{to.scissorTest=false;renderer.setRenderTarget(null)}
          return
        }
        if(box){renderer.setScissor(box[0]/r,box[1]/r,box[2]/r,box[3]/r);renderer.setScissorTest(true)}
        try{renderer.render(scene,camera)}finally{renderer.setScissorTest(false)}
      },
      corner(scene,camera){
        const size=renderer.getSize(new T.Vector2())
        renderer.setViewport(0,0,32,32);renderer.setScissor(0,0,32,32);renderer.setScissorTest(true)
        try{renderer.render(scene,camera)}
        finally{renderer.setScissorTest(false);renderer.setViewport(0,0,size.x,size.y)}
      }}

  const target=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,samples:lean?2:4,generateMipmaps:false})
  target.depthTexture=new T.DepthTexture(4,4)
  own.set(renderer,target)
  const raw=nearest(buffer()),soft=nearest(buffer())
  const LEVELS=5,down=[],up=[]
  for(let i=0;i<LEVELS;i++){down.push(buffer());if(i<LEVELS-1)up.push(buffer())}

  const texel=new T.Vector2(),lens=new T.Vector4(),depth=value(target.depthTexture)
  const metres=`uniform sampler2D depth;uniform vec2 texel;uniform vec4 lens;
    float eye(ivec2 p){return lens.w/(texelFetch(depth,p,0).r*2.-1.+lens.z);}`

  // How open a corner is, at half the size: ten looks within half a metre. The
  // place and the slope of every surface are known here, so the companion's lamp
  // is worked out in the same go. It lights what the two of you walk past.
  const seat=new T.Vector4()
  const corner=pass({depth,texel:value(texel),lens:value(lens),reach:value(1),lamp:value(seat)},`
    ${metres}
    uniform float reach;uniform vec4 lamp;
    ivec2 last;
    vec3 place(ivec2 p){
      p=clamp(p,ivec2(0),last);
      return vec3(((vec2(p)+.5)*texel*2.-1.)*lens.xy,-1.)*eye(p);
    }
    void main(){
      last=textureSize(depth,0)-1;
      // One pixel inside the border, where every look has a neighbour.
      ivec2 p=clamp(ivec2(gl_FragCoord.xy)*2,ivec2(1),last-1);
      vec3 P=place(p);
      float d=-P.z;
      if(d>26.){gl_FragColor=vec4(1.,d,0.,1.);return;}
      vec3 r=place(p+ivec2(1,0))-P,l=P-place(p-ivec2(1,0));
      vec3 u=place(p+ivec2(0,1))-P,b=P-place(p-ivec2(0,1));
      vec3 n=normalize(cross(abs(r.z)<abs(l.z)?r:l,abs(u.z)<abs(b.z)?u:b));
      // Fine reeds and slats jump from pixel to pixel. Their slope can not be
      // told here, and a guess would draw waves across them.
      // Where one thing ends in front of another, its own side tells the slope. Every
      // second step of a slanted outline would lose its shade without that.
      vec2 bend=abs(vec2(r.z-l.z,u.z-b.z));
      ivec2 own=ivec2(abs(r.z)<abs(l.z)?1:-1,abs(u.z)<abs(b.z)?1:-1);
      if(bend.x>.04+.05*d)bend.x=abs(P.z-2.*place(p+ivec2(own.x,0)).z+place(p+ivec2(own.x*2,0)).z);
      if(bend.y>.04+.05*d)bend.y=abs(P.z-2.*place(p+ivec2(0,own.y)).z+place(p+ivec2(0,own.y*2)).z);
      float sure=1.-smoothstep(1.5,5.,(bend.x+bend.y)/(2.*lens.x*texel.x*d));
      vec2 q=mod(floor(gl_FragCoord.xy),4.),q2=mod(q,2.),q3=floor(q*.5);
      float turn=(mod(2.*q2.x+3.*q2.y,4.)*4.+mod(2.*q3.x+3.*q3.y,4.)+.5)/16.;
      const float R=.5;
      float wide=min(R*reach/d,.13/texel.y),sum=0.;
      for(int i=0;i<10;i++){
        float k=(float(i)+fract(turn*5.))/10.,a=6.2831853*(turn+float(i)*.381966);
        float far=2.+k*sqrt(k)*wide;
        vec3 v=place(p+ivec2(vec2(cos(a),sin(a))*far))-P;
        float vv=dot(v,v),f=max(R*R-vv,0.);
        sum+=f*f*f*max(0.,dot(v,n)-.004-.0022*d)/(vv+.0016);
      }
      // Light finds its way into every corner, so no shade is ever quite black.
      float open=max(.14,1.-sum*.155/(R*R*R*R*R*R));
      vec3 way=lamp.xyz-P;float dd=dot(way,way);
      float lit=lamp.w*max(0.,dot(n,way)*inversesqrt(dd)*.82+.18)/(.10+.9*dd)*(1.-smoothstep(3.,9.5,dd));
      gl_FragColor=vec4(mix(open,1.,smoothstep(12.,26.,d)),d,lit,sure);
    }`)
  // Four by four, the size of the pattern above, and never across an edge.
  const settle=pass({raw:value(raw.texture)},`
    uniform sampler2D raw;
    void main(){
      ivec2 p=ivec2(gl_FragCoord.xy),last=textureSize(raw,0)-1;
      // Where too many of the sixteen are unsure there is no shade at all.
      vec2 here=texelFetch(raw,p,0).rg,sum=vec2(0.);
      float all=.001,near=.001;
      for(int j=-2;j<2;j++)for(int i=-2;i<2;i++){
        vec4 s=texelFetch(raw,clamp(p+ivec2(i,j),ivec2(0),last),0);
        float w=max(0.,1.-abs(s.y-here.y)/(.04+.05*here.y));
        near+=w;w*=s.a;sum+=s.xz*w;all+=w;
      }
      sum=mix(vec2(1.,0.),sum/all,smoothstep(.45,.9,all/near));
      gl_FragColor=vec4(sum.x,here.y,sum.y,1.);
    }`)
  // Nothing a visitor reads is brighter than 1. Only lamps are.
  const bright=pass({map:value(target.texture),texel:value(texel)},`
    uniform sampler2D map;uniform vec2 texel;varying vec2 at;
    // A broken pixel that glows would spread over the whole picture.
    vec3 take(float x,float y){
      vec4 s=texture2D(map,at+vec2(x,y)*texel);vec3 c=mix(vec3(0.),min(s.rgb,vec3(12.)),greaterThan(s.rgb,vec3(0.)));
      float m=max(c.r,max(c.g,c.b));
      return s.a>100.?vec3(0.):c*max(0.,m-1.)/max(m,.0001);
    }
    void main(){gl_FragColor=vec4((take(-1.,-1.)+take(1.,-1.)+take(-1.,1.)+take(1.,1.))*.25,1.);}`)
  const shrink=pass({map:value(null),texel:value(new T.Vector2())},`
    uniform sampler2D map;uniform vec2 texel;varying vec2 at;
    void main(){
      vec3 c=texture2D(map,at).rgb*4.+texture2D(map,at+texel).rgb+texture2D(map,at-texel).rgb
        +texture2D(map,at+vec2(texel.x,-texel.y)).rgb+texture2D(map,at+vec2(-texel.x,texel.y)).rgb;
      gl_FragColor=vec4(c/8.,1.);
    }`)
  const spread=pass({map:value(null),add:value(null),texel:value(new T.Vector2())},`
    uniform sampler2D map,add;uniform vec2 texel;varying vec2 at;
    void main(){
      vec3 c=vec3(0.);
      for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++)
        c+=texture2D(map,at+vec2(x,y)*texel).rgb*(x==0?2.:1.)*(y==0?2.:1.);
      gl_FragColor=vec4(texture2D(add,at).rgb+c/16.,1.);
    }`)
  const develop=pass({map:value(target.texture),depth,texel:value(texel),lens:value(lens),soft:value(soft.texture),
    halo:value(up[0].texture),shade:value(1),glow:value(.14),grain:value(1),seed:value(0),stored:value(0)},`
    ${metres}${shoulder}
    uniform sampler2D map,soft,halo;uniform float shade,glow,grain,seed,stored;varying vec2 at;
    float rand(vec2 p){vec3 a=fract(p.xyx*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
    // The four nearest looks, and of those the ones at the same distance.
    vec2 near(ivec2 p){
      vec2 h=vec2(p)*.5+.5,f=fract(h);ivec2 i=ivec2(h),last=textureSize(soft,0)-1;
      float z=eye(p),all=0.;vec2 sum=vec2(0.);
      for(int y=0;y<2;y++)for(int x=0;x<2;x++){
        vec3 s=texelFetch(soft,min(i+ivec2(x,y),last),0).rgb;
        float w=(x==0?1.-f.x:f.x)*(y==0?1.-f.y:f.y)+.02;
        w/=.012+abs(s.y-z)/z;
        sum+=s.xz*w;all+=w;
      }
      return sum/all;
    }
    void main(){
      ivec2 p=ivec2(gl_FragCoord.xy);
      vec4 s=texelFetch(map,p,0);
      vec3 c=s.rgb;
      float done=clamp((s.a-100.)/${(FINISHED-100).toFixed(1)},0.,1.);
      if(done<1.){
        if(shade>0.){
          // A lamp and a lit sheet are in nobody's shade, and light that gets
          // into a corner has touched wood on its way.
          float m=max(c.r,max(c.g,c.b));vec2 here=near(p);
          float some=shade*(1.-smoothstep(.42,1.,m))*(1.-smoothstep(5.,${PAINTED.toFixed(1)},s.a));
          c*=pow(vec3(mix(1.,here.x,some)),vec3(1.,1.05,1.09));
          c+=(c*1.5+.006)*here.y*vec3(.25,.80,.60)*(1.-smoothstep(.2,.8,m));
        }
        c=shoulder(c+texture2D(halo,at).rgb*glow);
        c=mix(c,s.rgb,done);
      }
      c=clamp(c,0.,1.);
      c=mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));
      float n=rand(gl_FragCoord.xy+seed*vec2(17.13,9.71))+rand(gl_FragCoord.xy*1.7+seed*7.3)-1.;
      float l=dot(c,vec3(.3,.6,.1));
      c+=n*(1.-done)*(.0025+grain*.008*(1.-.7*l)*smoothstep(0.,.1,l));
      // A picture that is kept has a curve of its own.
      if(stored>0.){c=clamp(c,0.,1.);c=mix(c/12.92,pow((c+.055)/1.055,vec3(2.4)),step(.04045,c));}
      gl_FragColor=vec4(c,1.);
    }`)

  const sheet=new T.Mesh(triangle),flat=new T.OrthographicCamera(-1,1,1,-1,0,1),size=new T.Vector2()
  sheet.frustumCulled=false
  const black=new T.Color(0,0,0),before=new T.Color(),info={calls:0,triangles:0,points:0,lines:0}
  let turn=0,wide=0,high=0,lamp=null
  function run(material,to){sheet.material=material;renderer.setRenderTarget(to);renderer.render(sheet,flat)}
  function fit(to=null){
    if(to)size.set(to.width,to.height);else renderer.getDrawingBufferSize(size)
    const w=Math.max(4,size.x),h=Math.max(4,size.y)
    if(target.width!==w||target.height!==h)target.setSize(w,h)
    if(w===wide&&h===high)return
    wide=w;high=h;texel.set(1/w,1/h)
    const half=[Math.ceil(w/2),Math.ceil(h/2)]
    raw.setSize(...half);soft.setSize(...half)
    for(const list of [down,up])list.forEach((t,i)=>t.setSize(Math.max(1,w>>i+2),Math.max(1,h>>i+2)))
  }
  function halo(){
    run(bright,down[0])
    for(let i=1;i<LEVELS;i++){
      const from=down[i-1]
      shrink.uniforms.map.value=from.texture;shrink.uniforms.texel.value.set(1/from.width,1/from.height)
      run(shrink,down[i])
    }
    let from=down[LEVELS-1]
    for(let i=LEVELS-2;i>=0;i--){
      spread.uniforms.map.value=from.texture;spread.uniforms.add.value=down[i].texture
      spread.uniforms.texel.value.set(1/from.width,1/from.height)
      run(spread,up[i]);from=up[i]
    }
  }
  return {
    target,finished:FINISHED,info,get lean(){return lean},
    passes:{corner,settle,bright,shrink,spread,develop},
    // {x,y,z,level}. 'real' tells its owner whether it lights the room by itself.
    set lamp(light){lamp=light},
    // A slow card keeps the light and leaves out the shade in the corners.
    set lean(on){
      if(on===lean)return
      lean=on;target.samples=on?2:4;target.dispose()
    },
    async prime(what,camera,scene=what){
      fit()
      renderer.setRenderTarget(target)
      const rooms=renderer.compileAsync(what,camera,scene)
      renderer.setRenderTarget(null)
      await rooms
    },
    // The visitor's view, or with 'box' only that part of the screen, in pixels
    // from the lower left. 'still' keeps the grain from moving. 'to' is a target that
    // stores colours like a screen, for a picture that somebody takes.
    render(scene,camera,{box=null,still=false,to=null}={}){
      fit(to)
      if(box){
        renderer.getClearColor(before);const alpha=renderer.getClearAlpha()
        target.scissorTest=false;renderer.setRenderTarget(target)
        renderer.setClearColor(black,1);renderer.clear();renderer.setClearColor(before,alpha)
        target.scissor.set(...box);target.scissorTest=true
      }
      // Only the shade in the corners looks at the depth. Without it a slow card need not hand that picture over.
      const shade=target.resolveDepthBuffer=!lean&&!box
      renderer.setRenderTarget(target)
      try{renderer.render(scene,camera)}finally{target.scissorTest=false}
      Object.assign(info,renderer.info.render)
      const e=camera.projectionMatrix.elements
      if(shade){
        lens.set(1/e[0],1/e[5],e[10],e[14])
        corner.uniforms.reach.value=e[5]*high*.5
        seat.set(lamp?.x??0,lamp?.y??0,lamp?.z??0,1).applyMatrix4(camera.matrixWorldInverse).w=lamp?.level??0
        run(corner,raw);run(settle,soft)
      }
      if(lamp&&!box)lamp.real=shade
      halo()
      const u=develop.uniforms
      u.shade.value=shade?1:0
      if(!still)u.seed.value=turn=(turn+1)%977
      u.stored.value=to?1:0
      if(to){
        if(box)to.scissor.set(...box)
        to.scissorTest=!!box
        try{run(develop,to)}finally{to.scissorTest=false}
        return
      }
      if(box){
        const r=renderer.getPixelRatio()
        renderer.setScissor(box[0]/r,box[1]/r,box[2]/r,box[3]/r);renderer.setScissorTest(true)
      }
      try{run(develop,null)}finally{if(box)renderer.setScissorTest(false)}
    },
    // One small drawing that nobody sees sends a room to the graphics card.
    corner(scene,camera){
      target.viewport.set(0,0,32,32);target.scissor.set(0,0,32,32);target.scissorTest=true
      renderer.setRenderTarget(target)
      try{renderer.render(scene,camera)}
      finally{target.scissorTest=false;target.viewport.set(0,0,target.width,target.height);renderer.setRenderTarget(null)}
    }
  }
}
