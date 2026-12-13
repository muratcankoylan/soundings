export const visibility=`
// Shadow. World coordinates are in metres. The pupil at the end of
// the barrel is 420 mm forward of the machine origin. A point between
// the pupil and the visitor is still lit. Project onto a plane through
// the visitor and use the remaining pupil radius for the penumbra.
float lampVisibility(vec3 receiver) {
  vec3 pupil=vec3(-4.35,1.36,-.27);
  float distanceZ=pupil.z-receiver.z;
  float at=pupil.z-cameraPosition.z;
  if(at<=0. || at>=distanceZ)return 1.;
  float f=at/distanceZ;
  vec2 p=mix(pupil.xy,receiver.xy,f)-cameraPosition.xy;
  if(abs(p.x)>.36||p.y>.19)return 1.;
  float head=length((p-vec2(0.,.008))*vec2(1.08,.88))-.113;
  vec2 shoulder=vec2(abs(p.x)-.143,max(p.y+.266,-.81-p.y));
  float coat=length(max(shoulder,vec2(0.)))-.091;
  float neck=length(vec2(p.x,max(0.,abs(p.y+.146)-.054)))-.077;
  float penumbra=.004+.031*(1.-f);
  float openRay=smoothstep(-penumbra,penumbra,min(head,min(coat,neck)));
  return 1.-(1.-openRay)*smoothstep(.0,.09,at)*smoothstep(.0,.076,distanceZ-at);
}
`

export const returnLight=`
  // Four-point rectangular quadrature over the actual lit aperture.
  // Keep primary shadows and the view across the reading desk separate.
  vec3 returnNode(vec2 a,vec3 n){
    vec3 src=vec3(-4.35,2.24,-6.35)+vec3(a*vec2(5.4,2.514375)/fit,0.);
    vec3 d=src-world;
    float k=1./max(.33,dot(d,d));
    float ang=max(0.,dot(d,n))*max(0.,-d.z)*k*k;
    float t=clamp((-3.72-world.z)/min(-.001,d.z),0.,1.);
    vec2 q=world.xy+d.xy*t;
    float edge=.025+max(.0,world.z+3.72)*.084;
    float desk=(1.-smoothstep(1.05-edge,1.05+edge,abs(q.x+4.37)))
               *(1.-smoothstep(1.29-edge,1.29+edge,q.y))
               *smoothstep(-4.12,-3.32,world.z);
    vec3 light=sRGBTransferEOTF(textureLod(film,a+.5,6.)).rgb;
    return light*ang*lampVisibility(src)*(1.-.74*desk);
  }
  // Mirror the physical brass light line on the hanging contact sheet.
  // Width follows the footprint of the reflection, to avoid a crawling
  // single-pixel filament when crossing the room.
  vec3 reflectedRail(vec3 p,vec3 r,float rough,float grazing,float wear){
    vec3 n=vec3(.253,0.,.96746);
    vec3 local=p-vec3(.09,0.,1.197);
    float t=-dot(local,n)/min(-.015,dot(n,r));
    vec3 hit=local+t*r;
    float x=dot(hit,vec3(.96746,0.,-.253));
    float h=3.48-.072*x*x+.086*x-.339;
    float sigma=.043+abs(t)*rough*rough*.24;
    float bandY=(hit.y-h)/sigma;
    float maskX=1.-smoothstep(2.8,3.02,abs(x));
    float lobe=maskX*exp(-.5*bandY*bandY)*.027/max(.05,sigma);
    return vec3(1.,.59,.227)*wear*(.42+2.*grazing)*lobe*step(.0,t)
           *smoothstep(.06,.16,-dot(n,r));
  }
`

// Only the small volume illuminated by this lens carries visible dust.
// Flight paths stay fixed in the room as the visitor turns. Keep source
// assets intact and take the colour from their current frame.
export function particles(T,parent,uniforms) {
  const count=512
  let seed=810109
  function uniform(){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296}
  const a=new Float32Array(3*count)
  for(let i=0;i<a.length;i+=3){
    const t=.095+.884*Math.cbrt(uniform())
    a[i]=(uniform()-.5)*5.4*t
    a[i+1]=1.36+.88*t+(uniform()-.5)*2.514375*t
    a[i+2]=-.42-6.08*t
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(a,3))
  const material=new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,
    vertexShader:`
      uniform sampler2D film;
      uniform float airTime,live;
      uniform vec2 fit;
      varying vec4 mote;
      ${visibility}
      void main(){
        vec3 p=position;
        float seed=position.z*35.+position.x*23.;
        p.x+=.049*sin(airTime*.35+seed)+.014*cos(airTime*1.13-seed);
        p.y+=.097*sin(airTime*.23-seed)+.012*cos(airTime*.8+seed);
        vec4 view=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*view;
        float t=(-.42-p.z)/6.08;
        vec2 uv=(p.xy-vec2(0.,1.36+.88*t))/(vec2(5.4,2.514375)*t)*fit;
        float edge=1.-smoothstep(.41,.495,max(abs(uv.x),abs(uv.y)));
        float flux=edge*lampVisibility(p+vec3(-4.35,0.,.15))*live;
        vec3 frame=textureLod(film,clamp(uv+.5,.004,.996),3.).rgb;
        float depth=max(.1,-view.z);
        gl_PointSize=clamp((2.7+.8*sin(seed))/depth,1.,3.3);
        mote=vec4((.14+frame*.86)*vec3(1.,.91,.72),
          flux*.36*smoothstep(.2,.95,depth)/(1.+.47*depth));
      }`,
    fragmentShader:`
      varying vec4 mote;
      void main(){
        vec2 xy=gl_PointCoord-.5;
        gl_FragColor=vec4(mote.rgb,mote.a*(1.-smoothstep(.01,.25,dot(xy,xy))));
      }`
  })
  const motes=new T.Points(g,material)
  motes.name='Lamp house • suspended dust'
  parent.add(motes)
}
