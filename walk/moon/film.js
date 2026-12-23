// The way light becomes a picture. The world is drawn with the real range of
// brightness, then exposed like a slide film: a long shoulder, deep blacks, a
// little glow round what is too bright, fine grain. On request it also carries
// the small crosses of the plate that sat in front of the crew's film.
// 'shared' is the museum's own canvas of light: never two of them at once.
export function createFilm({T,renderer,quality='high',shared=null}){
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
  // 'dim' holds the picture back when the light is very low or gone: see sky.js.
  const gain=`float gain(){
      float seen=texelFetch(meter,ivec2(0),0).r,near=clamp(seen,-5.4,-3.2);
      return exposure*key*exp2(-.5*(near+seen))*dim;
    }`
  const shrink=pass({image:{value:null},meter:{value:null},key:{value:.62},texel:{value:new T.Vector2()},least:{value:0},exposure:{value:1},dim:{value:1}},`
    uniform sampler2D image,meter;uniform vec2 texel;uniform float least,exposure,key,dim;varying vec2 at;
    ${gain}${sound}
    vec3 see(vec2 p){vec3 c=sound(texture2D(image,p).rgb,64.);if(least<=0.)return c;c*=gain();float l=max(c.r,max(c.g,c.b));return min(c*max(0.,l-least)/max(l,1e-4),vec3(24.));}
    void main(){
      vec3 c=see(at)*4.+see(at+texel*vec2(-1.,-1.))+see(at+texel*vec2(1.,-1.))+see(at+texel*vec2(-1.,1.))+see(at+texel*vec2(1.,1.));
      gl_FragColor=vec4(c/8.,1.);
    }`)
  const grow=pass({image:{value:null},wide:{value:null},texel:{value:new T.Vector2()},share:{value:.5}},`
    uniform sampler2D image,wide;uniform vec2 texel;uniform float share;varying vec2 at;
    void main(){
      vec3 c=texture2D(wide,at+texel*vec2(-1.,0.)).rgb+texture2D(wide,at+texel*vec2(1.,0.)).rgb+texture2D(wide,at+texel*vec2(0.,-1.)).rgb+texture2D(wide,at+texel*vec2(0.,1.)).rgb;
      c=c*.166667+(texture2D(wide,at+texel*vec2(-.5,-.5)).rgb+texture2D(wide,at+texel*vec2(.5,.5)).rgb+texture2D(wide,at+texel*vec2(-.5,.5)).rgb+texture2D(wide,at+texel*vec2(.5,-.5)).rgb)*.083333;
      gl_FragColor=vec4(texture2D(image,at).rgb*(1.-share)+c*share,1.);
    }`)
  // The eye, and the crew with their lens ring, opened up in the shade and
  // closed down with the Sun behind them. One pixel remembers how bright it is.
  const light=[0,1].map(()=>new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,depthBuffer:false,minFilter:T.NearestFilter,magFilter:T.NearestFilter}))
  const meter=pass({image:{value:null},before:{value:null},blend:{value:1},turn:{value:0}},`
    uniform sampler2D image,before;uniform float blend,turn;
    ${sound}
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
      gl_FragColor=vec4(mix(old.r,now,blend),0.,0.,1.);
    }`)
  let turn=0
  const uniforms={
    image:{value:target.texture},meter:{value:light[0].texture},key:{value:.62},halo:{value:glow[0][1].texture},exposure:{value:1},glow:{value:.5},grain:{value:.02},seed:{value:0},
    dim:{value:1},dusk:{value:0},size:{value:new T.Vector2(1,1)},crosses:{value:0},veil:{value:0},fade:{value:0},fadeTo:{value:new T.Color(0,0,0)},tint:{value:new T.Color(1,1,1)}
  }
  const code=`
    uniform sampler2D image,halo,meter;uniform float key,exposure,dim,dusk,glow,grain,seed,crosses,veil,fade;uniform vec2 size;uniform vec3 fadeTo,tint;
    varying vec2 at;
    // The film the crew used, measured on the soft edge of the photographer's own
    // shadow: black where there is little light, and a shoulder that hardly burns out.
    vec3 slide(vec3 x){
      vec3 e=pow(max(x,vec3(0.)),vec3(1.2)),v=pow(max((175.5*e/(1.+e)-2.5)/172.,vec3(0.)),vec3(.72));
      return mix(v/12.92,pow((v+.055)/1.055,vec3(2.4)),step(.04045,v)); // the last step turns this back
    }
    float rand(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
    ${gain}
    vec3 develop(vec2 uv,vec2 pixel){
      vec4 seen=texture2D(image,uv);vec3 c=seen.rgb*gain()+texture2D(halo,uv).rgb*glow;
      c+=veil;
      // A lens of the time gives a little less light to the corners.
      vec2 q=uv-.5;c*=1.-(.448+.25*dusk)*dot(q,q);
      if(dusk>0.){
        // By so little light the ground loses some of its colour and leans to blue, and lit
        // and unlit part a little more. The Earth is bright enough to keep all of its own.
        float night=dusk*clamp(seen.a,0.,1.),grey=dot(c,vec3(.3,.59,.11));
        c=mix(c,grey*vec3(.80,1.,1.34),.55*night)*pow(max(grey,.001)*2.7,.35*night);
      }
      c=slide(c*tint);
      float l=dot(c,vec3(.3,.59,.11));
      float n=(rand(pixel+seed*61.7)+rand(pixel*1.7+seed*17.3+9.)-1.);
      c+=n*grain*(.10+1.55*sqrt(max(l*(1.-l),0.)));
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
      draw(meter,light[1]);light.reverse()
      uniforms.meter.value=light[0].texture
      for(const name of ['exposure','key','meter','dim'])shrink.uniforms[name].value=uniforms[name].value
      for(let i=0;i<steps;i++){
        const from=i?glow[i-1][0]:target
        shrink.uniforms.image.value=from.texture;shrink.uniforms.texel.value.set(1/from.width,1/from.height).multiplyScalar(i?1:2)
        shrink.uniforms.least.value=i?0:1.6
        draw(shrink,glow[i][0])
      }
      let wide=glow[steps-1][0]
      for(let i=steps-2;i>=0;i--){
        grow.uniforms.image.value=glow[i][0].texture;grow.uniforms.wide.value=wide.texture
        grow.uniforms.texel.value.set(1/wide.width,1/wide.height);grow.uniforms.share.value=.62
        draw(grow,glow[i][1]);wide=glow[i][1]
      }
      uniforms.halo.value=wide.texture
      if(hole)renderer.autoClear=false
      draw(hole?around:finish,to)
      renderer.setRenderTarget(null);renderer.autoClear=auto
    },
    dispose(){if(!shared)target.dispose();for(const pair of [...glow,light])for(const t of pair)t.dispose();meter.dispose();plane.dispose();shrink.dispose();grow.dispose();finish.dispose();around.dispose()}
  }
}
