import {smooth} from './frame.js'

// The way light becomes a picture. The world is drawn with the real range of
// brightness, then exposed like a slide film: a long shoulder, deep blacks, a
// little glow round what is too bright, fine grain. On request it also carries
// the small crosses of the plate that sat in front of the crew's film.
// 'shared' is the museum's own canvas of light: never two of them at once.
export function createFilm({T,renderer,quality='high',shared=null,sun=null}){
  const samples=quality==='high'?4:quality==='medium'?2:0
  const target=shared??new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,format:T.RGBAFormat,samples,depthBuffer:true,minFilter:T.LinearFilter,magFilter:T.LinearFilter,generateMipmaps:false})
  const steps=quality==='low'?3:5,glow=[]
  for(let i=0;i<steps;i++)glow.push([0,1].map(()=>new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,depthBuffer:false,minFilter:T.LinearFilter,magFilter:T.LinearFilter})))
  const plane=new T.PlaneGeometry(2,2),view=new T.OrthographicCamera(-1,1,1,-1,0,1),stage=new T.Scene(),quad=new T.Mesh(plane)
  quad.frustumCulled=false;stage.add(quad)
  const vertexShader='varying vec2 at;void main(){at=uv;gl_Position=vec4(position.xy,0.,1.);}'
  const pass=(uniforms,fragmentShader)=>new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,depthTest:false,depthWrite:false,toneMapped:false})
  // From due west to due east the ground loses more than a stop, and the crew
  // turned their lens ring after it. Beyond that the eye follows only half way:
  // shade still looks like shade.
  // One pixel that is less than black, or no number at all, would blacken the
  // whole picture through the meter and the glow. So neither ever sees one.
  const sound='vec3 sound(vec3 c,float most){return mix(vec3(0.),min(c,vec3(most)),greaterThan(c,vec3(0.)));}'
  // The film the crew used, measured on the soft edge of the photographer's own
  // shadow: black where there is little light, and a shoulder that hardly burns out.
  const slide=`vec3 slide(vec3 x){
      vec3 e=pow(max(x,vec3(0.)),vec3(1.2)),v=pow(max((175.5*e/(1.+e)-2.5)/172.,vec3(0.)),vec3(.72));
      return mix(v/12.92,pow((v+.055)/1.055,vec3(2.4)),step(.04045,v)); // the last step turns this back
    }`
  // 'dim' holds the picture back when the light is very low or gone: see sky.js.
  const gain=`float gain(){
      float seen=texelFetch(meter,ivec2(0),0).r,near=clamp(seen,-5.4,-3.2);
      return exposure*key*exp2(-.5*(near+seen))*dim;
    }`
  const shrink=pass({image:{value:null},meter:{value:null},key:{value:.62},texel:{value:new T.Vector2()},least:{value:0},exposure:{value:1},dim:{value:1}},`
    uniform sampler2D image,meter;uniform vec2 texel;uniform float least,exposure,key,dim;varying vec2 at;
    ${gain}${sound}${slide}
    // What is too bright, and in the fourth part how light everything will be on the finished picture.
    vec4 see(vec2 p){vec4 c=texture2D(image,p);if(least<=0.)return c;c.rgb=sound(c.rgb,64.)*gain();float l=max(c.r,max(c.g,c.b));return vec4(min(c.rgb*max(0.,l-least)/max(l,1e-4),vec3(24.)),slide(vec3(dot(c.rgb,vec3(.3,.59,.11)))).g);}
    void main(){
      gl_FragColor=(see(at)*4.+see(at+texel*vec2(-1.,-1.))+see(at+texel*vec2(1.,-1.))+see(at+texel*vec2(-1.,1.))+see(at+texel*vec2(1.,1.)))/8.;
    }`)
  const grow=pass({image:{value:null},wide:{value:null},texel:{value:new T.Vector2()},share:{value:new T.Vector4()}},`
    uniform sampler2D image,wide;uniform vec2 texel;uniform vec4 share;varying vec2 at;
    void main(){
      vec4 c=texture2D(wide,at+texel*vec2(-1.,0.))+texture2D(wide,at+texel*vec2(1.,0.))+texture2D(wide,at+texel*vec2(0.,-1.))+texture2D(wide,at+texel*vec2(0.,1.));
      c=c*.166667+(texture2D(wide,at+texel*vec2(-.5,-.5))+texture2D(wide,at+texel*vec2(.5,.5))+texture2D(wide,at+texel*vec2(-.5,.5))+texture2D(wide,at+texel*vec2(.5,-.5)))*.083333;
      gl_FragColor=mix(texture2D(image,at),c,share);
    }`)
  // The eye, and the crew with their lens ring, opened up in the shade and
  // closed down with the Sun behind them. One pixel remembers how bright it is.
  const light=[0,1].map(()=>new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false,minFilter:T.NearestFilter,magFilter:T.NearestFilter}))
  // In its second number it remembers how much of the Sun reaches the eye past Eagle and
  // whatever else stands here. The large map of the shadows knows that, and nothing flickers
  // while somebody walks behind a strut.
  const meter=pass({image:{value:null},before:{value:null},blend:{value:1},turn:{value:0},quick:{value:1},eye:{value:new T.Vector3()},
    ...sun?{moonStill:sun.uniforms.moonStill,moonStillFrom:sun.uniforms.moonStillFrom,moonStillSize:sun.uniforms.moonStillSize}:{}},`
    uniform sampler2D image,before;uniform float blend,turn;
    ${sound}
    ${sun?`uniform sampler2D moonStill;uniform mat4 moonStillFrom;uniform vec4 moonStillSize;uniform vec3 eye;uniform float quick;
    float open(){
      vec3 p=(moonStillFrom*vec4(eye,1.)).xyz;
      if(any(lessThan(p,vec3(.01)))||any(greaterThan(p,vec3(.99,.49,.999))))return 1.;
      float sum=0.;
      for(int i=0;i<9;i++)sum+=step(p.z-.25/moonStillSize.z,textureLod(moonStill,p.xy+(vec2(float(i%3),float(i/3))-1.)*.05/moonStillSize.xy,0.).r);
      return sum/9.;
    }`:''}
    void main(){
      float sum=0.,all=0.;
      for(int j=0;j<12;j++)for(int i=0;i<12;i++){
        vec2 p=(vec2(float(i),float(j))+fract(vec2(turn*.7548+float(j)*.38,turn*.5698+float(i)*.27)))/12.;
        vec4 c=textureLod(image,p,0.);vec2 q=p-vec2(.5,.45);
        float w=step(.5,c.a)*exp(-5.*dot(q,q)); // not the sky, and not the way home
        sum+=w*sqrt(dot(sound(c.rgb,1.),vec3(.3,.59,.11)));all+=w;
      }
      vec4 old=texelFetch(before,ivec2(0),0);
      float now=all>4.?2.*log2(sum/all+.004):old.r;
      gl_FragColor=vec4(mix(old.r,now,blend),${sun?'mix(old.g,open(),quick)':'0.'},0.,1.);
    }`)
  let turn=0
  const uniforms={
    image:{value:target.texture},meter:{value:light[0].texture},key:{value:.62},halo:{value:glow[0][1].texture},exposure:{value:1},glow:{value:.5},stray:{value:0},grain:{value:.0045},seed:{value:0},
    dim:{value:1},dusk:{value:0},size:{value:new T.Vector2(1,1)},crosses:{value:0},veil:{value:0},ghosts:{value:0},sunWay:{value:new T.Vector3(0,0,1)},glass:{value:new T.Vector4(1,1,0,0)},fade:{value:0},fadeTo:{value:new T.Color(0,0,0)},tint:{value:new T.Color(1,1,1)},soft:{value:new T.Vector2()}
  }
  const code=`
    uniform sampler2D image,halo,meter;uniform float key,exposure,dim,dusk,glow,stray,grain,seed,crosses,veil,ghosts,fade;uniform vec2 size,soft;uniform vec3 fadeTo,tint,sunWay;uniform vec4 glass;
    varying vec2 at;
    ${slide}
    float rand(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
    ${gain}
    // The softness of the crew's lens, their film and the scan of it: with 1224 points across a frame the photographs
    // hold six tenths of the finest contrast that a drawing has. So a point takes its light from four places round it.
    // The sky keeps its stars, and nothing is taken from behind the way home.
    vec4 look(vec2 uv){
      vec4 seen=texture2D(image,uv);
      if(soft.x<=0.||seen.a<.5)return seen;
      vec4 sum=vec4(0.);
      for(int i=0;i<4;i++){
        vec2 o=i==0?vec2(1.,.4):i==1?vec2(-.4,1.):i==2?vec2(-1.,-.4):vec2(.4,-1.);
        vec4 c=texture2D(image,uv+o*soft);if(c.a>-.01)sum+=vec4(c.rgb,1.);
      }
      return sum.a>0.?vec4(sum.rgb/sum.a,seen.a):seen;
    }
    // Toward the Sun a part of its light goes astray in the glass and lies over the whole
    // picture. How much, by the angle from the Sun, and in what colour, is measured on the
    // black sky of 5935 and 5936, and how fast it goes once the Sun has left the picture on
    // 5872, 5873 and 5955.
    vec3 astray(vec2 uv){
      vec2 p=(uv*2.-1.+glass.zw)*glass.xy;float far=length(normalize(vec3(p,-1.))-sunWay)*57.3;
      vec3 c=vec3(2.9,3.6,4.2)*exp(-far/8.5)+vec3(.46,.55,.74)*mix(.35,1.,ghosts)*exp(-far/65.);
      if(ghosts>0.&&sunWay.z<-.3){
        // The iris and two small coloured spots lie on the line from the Sun through the middle
        // of the picture. Along it they keep their distance: 5872, 5935, 5936, 5955.
        vec2 s=sunWay.xy/-sunWay.z;float off=length(s);vec2 way=s/max(off,1e-4),q=vec2(dot(p,way),dot(p,vec2(-way.y,way.x)));
        vec2 a=q-vec2(off/(.927+1.165*off),0.),b=q-vec2(off/(1.087+1.421*off),0.),i=q-vec2(.216,0.);
        float five=length(i)/(.122*(1.-.035*cos(5.*atan(i.y,i.x+1e-6)))),along=max(off-q.x,0.),cone=smoothstep(.62,.70,off);
        // From a Sun inside the picture a beam runs through the middle, and a wide cone from
        // one that has just left it.
        float aside=q.y/((.007+.045*along)*(1.+3.2*cone));
        c+=ghosts*smoothstep(.15,.45,off)*(vec3(.065,.08,.115)*smoothstep(1.,.95,five)
          +vec3(3.4,2.7,1.7)*smoothstep(1.,.3,length(a*vec2(62.,88.)))+vec3(1.2,2.2,3.8)*smoothstep(1.,.3,length((a-vec2(.006,.004))*vec2(74.,100.)))
          +vec3(3.2,2.7,1.9)*smoothstep(1.,.3,length(b*vec2(84.,112.)))
          +vec3(1.,1.02,.98)*(2.+1.8*cone)*step(1e-4,along)*exp(-along/.40-aside*aside)*smoothstep(.88,.74,off));
      }
      return c*veil;
    }
    vec3 develop(vec2 uv,vec2 pixel){
      vec4 seen=look(uv),spread=texture2D(halo,uv);vec3 c=seen.rgb*gain()+spread.rgb*glow;
      if(veil>0.)c+=astray(uv)*texelFetch(meter,ivec2(0),0).g;
      // A lens of the time gives a little less light to the corners.
      vec2 q=uv-.5;float corner=1.-(.448+.25*dusk)*dot(q,q);c*=corner;
      if(dusk>0.){
        // By so little light the ground loses some of its colour and leans to blue, and lit
        // and unlit part a little more. The Earth is bright enough to keep all of its own.
        float night=dusk*clamp(seen.a,0.,1.),grey=dot(c,vec3(.3,.59,.11));
        c=mix(c,grey*vec3(.80,1.,1.34),.55*night)*pow(max(grey,.001)*2.7,.35*night);
      }
      c=slide(c*tint);
      // A little light goes astray in lens, film and scan. So a small shadow is not as black as a large one, and the middle of
      // a large one is as black as the sky (see below). The sky itself keeps its black and its stars.
      c=mix(c,spread.aaa*corner,stray*clamp(seen.a,0.,1.)*(1.-.6*dusk));
      // Grain: in the calmest places of the photographs four tenths of a step of the screen, in light and shade alike.
      float l=clamp(dot(c,vec3(.3,.59,.11)),0.,1.);
      float n=(rand(pixel+seed*61.7)+rand(pixel*1.7+seed*17.3+9.)-1.);
      c+=n*grain*(.07+2.2*pow(max(l,1e-5),.545));
      if(crosses>0.){
        // Five by five, a centimetre apart on the film. The middle one is larger.
        float side=min(size.x,size.y);vec2 m=(uv-.5)*size/side*5.3,k=floor(m+.5);
        if(max(abs(k.x),abs(k.y))<2.5){
          vec2 d=abs(m-k);float arm=dot(k,k)<.5?.12:.07,thin=max(.0042,.7*5.3/side);
          float ink=(1.-smoothstep(thin*.6,thin*1.5,min(d.x,d.y)))*step(max(d.x,d.y),arm);
          c*=1.-ink*.86*crosses;
        }
      }
      return mix(max(c,0.),fadeTo,fade);
    }`
  const finish=pass(uniforms,`${code}
    void main(){gl_FragColor=vec4(develop(at,gl_FragCoord.xy),1.);
      #include <colorspace_fragment>
    }`)
  // With a way home in the picture: whatever is behind it stays as it was drawn.
  const around=pass(uniforms,`${code}
    void main(){
      float hole=clamp(-texture2D(image,at).a,0.,1.);
      gl_FragColor=vec4(develop(at,gl_FragCoord.xy),1.);
      #include <colorspace_fragment>
      gl_FragColor=vec4(gl_FragColor.rgb*(1.-hole),1.-hole);
    }`)
  Object.assign(around,{transparent:true,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor})
  let width=0,height=0
  function draw(material,to){quad.material=material;renderer.setRenderTarget(to);renderer.render(stage,view)}
  const before=new T.Color(),nothing=new T.Color(0,0,0),stats={calls:0,triangles:0}
  return {
    target,uniforms,code,stats,light,
    passes:[meter,shrink,grow,finish].map(m=>new T.Mesh(plane,m)), // as in field.js
    resize(w,h){
      w=Math.max(2,Math.round(w));h=Math.max(2,Math.round(h))
      if(w===width&&h===height&&target.width===w&&target.height===h)return
      width=w;height=h;target.setSize(w,h);uniforms.size.value.set(w,h)
      for(let i=0;i<steps;i++)for(const t of glow[i])t.setSize(Math.max(2,w>>i+2),Math.max(2,h>>i+2))
    },
    // The last step on the screen has a program of its own. Without this it would be built
    // when somebody first turns away from the way home, or just as night falls.
    prime(){quad.material=finish;return renderer.compileAsync(stage,view)},
    // Where the Sun stands for this camera, how much of it stands over the land, and how much
    // of its glare is wanted: 1 is the crew's lens, less is an eye. 'ghosts' are the lens alone.
    dazzle(camera,{way,share=0,ghosts=0}){
      const {elements:e}=camera.projectionMatrix,at=uniforms.sunWay.value.copy(way).transformDirection(camera.matrixWorldInverse)
      const half=Math.atan(Math.hypot(1/e[0],1/e[5])),off=Math.acos(Math.max(-1,Math.min(1,-at.z)))
      uniforms.glass.value.set(1/e[0],1/e[5],e[8],e[9])
      uniforms.veil.value=share*(1-smooth(half+.03,half+.28,off));uniforms.ghosts.value=ghosts
      meter.uniforms.eye.value.setFromMatrixPosition(camera.matrixWorld)
    },
    // Draws the scene, spreads what is too bright, and leaves the finished
    // picture on 'to' (null is the screen).
    // 'box' is the part of the picture that is needed, in pixels from the lower
    // left. 'hole' leaves open what the scene marks with an alpha of -1.
    shoot(scene,camera,to=null,{seconds=1/60,settle=false,box=null,hole=false}={}){
      const auto=renderer.autoClear
      renderer.autoClear=true
      if(box){
        renderer.getClearColor(before);const alpha=renderer.getClearAlpha()
        target.scissorTest=false;renderer.setRenderTarget(target)
        renderer.setClearColor(nothing,0);renderer.clear();renderer.setClearColor(before,alpha)
        target.scissor.set(...box);target.scissorTest=true
      }
      target.resolveDepthBuffer=false
      renderer.setRenderTarget(target);renderer.render(scene,camera)
      target.scissorTest=false
      stats.calls=renderer.info.render.calls;stats.triangles=renderer.info.render.triangles
      meter.uniforms.image.value=target.texture;meter.uniforms.before.value=light[0].texture
      meter.uniforms.blend.value=settle||!turn?1:1-Math.exp(-seconds/.55);meter.uniforms.turn.value=turn=(turn+1)%4096||1
      meter.uniforms.quick.value=settle||turn===1?1:1-Math.exp(-seconds/.13)
      draw(meter,light[1]);light.reverse()
      uniforms.meter.value=light[0].texture
      for(const name of ['exposure','key','meter','dim'])shrink.uniforms[name].value=uniforms[name].value
      for(let i=0;i<steps;i++){
        const from=i?glow[i-1][0]:target
        shrink.uniforms.image.value=from.texture;shrink.uniforms.texel.value.set(1/from.width,1/from.height).multiplyScalar(i?1:2)
        shrink.uniforms.least.value=i?0:1.6
        draw(shrink,glow[i][0])
      }
      const {elements:e}=camera.projectionMatrix
      // How much light goes astray, and how far, is an angle too. In the shade the photographs have a light of 50 on a scale
      // to 255 two to four of their points from lit ground, 30 up to seven, 12 up to eleven, 3 up to seventeen, and black
      // beyond (ten frames, 1283 points to a radian). Each step of the glow carries its part of that.
      const astray=glow.map((_,i)=>.04*Math.exp(-(4<<i)*2/(e[5]*height)/.007));let sum=astray[steps-1]
      let wide=glow[steps-1][0]
      for(let i=steps-2;i>=0;i--){
        grow.uniforms.image.value=glow[i][0].texture;grow.uniforms.wide.value=wide.texture
        grow.uniforms.texel.value.set(1/wide.width,1/wide.height);const more=sum/(sum+=astray[i]);grow.uniforms.share.value.set(.62,.62,.62,more)
        draw(grow,glow[i][1]);wide=glow[i][1]
      }
      uniforms.halo.value=wide.texture;uniforms.stray.value=sum
      // An angle, as with every lens. But a small picture does not get muddy: never more than .6 of a point.
      if(quality!=='low')uniforms.soft.value.set(Math.min(.000275*e[0],.6/target.width),Math.min(.000275*e[5],.6/target.height))
      if(hole)renderer.autoClear=false
      draw(hole?around:finish,to)
      renderer.setRenderTarget(null);renderer.autoClear=auto
    },
    dispose(){if(!shared)target.dispose();for(const pair of [...glow,light])for(const t of pair)t.dispose();meter.dispose();plane.dispose();shrink.dispose();grow.dispose();finish.dispose();around.dispose()}
  }
}
