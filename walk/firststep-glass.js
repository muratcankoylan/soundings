// The glass of The First Step: old panes in the roof, and a crystal over each of
// the 52 dials. Both show the same sky. Metres, in the room's own axes, with the
// drum's middle at x 0, z 0 and the west at -z.

// An evening with thin cloud. Low in the west, behind the drum, a warm light is left.
export const sky=`
  vec3 evening(vec3 d){
    float low=1.-smoothstep(.42,.97,d.y),west=max(0.,-d.z/max(.05,length(d.xz)));
    vec2 q=d.xz/(.35+d.y);
    float cloud=.64*texture2D(patinaMap,q*.13+.21).r+.36*texture2D(patinaMap,q.yx*.37).r;
    vec3 c=mix(vec3(.52,.67,.82),vec3(.40,.49,.60),low);
    c=mix(c,vec3(1.12,.80,.52),.85*low*(.18+.82*west*west));
    return c*(.62+1.15*cloud);
  }
  // One of the panes, r metres from the middle. The bars stand where 'line' is whole.
  vec3 pane(vec3 Q,vec3 d,float r,float line){
    float ring=step(6.93,r),own=fract(sin((floor(line)+57.*ring)*12.9898)*43758.5453);
    float bar=abs(fract(line+.5)-.5)*.12083*r,foot=mix(6.93,8.33,ring)-r,head=r-mix(4.8,6.93,ring);
    vec4 a=texture2D(patinaMap,Q.xz*.29),b=texture2D(patinaMap,Q.zx*1.07+.4);
    // Old glass isn't flat, and every pane bends the sky in its own way.
    vec2 bend=vec2(a.r-.31+.3*(b.r-.31),.8*(a.b-.1)+a.r-.31)+.35*(own-.5);
    vec3 c=evening(normalize(d+vec3(bend.x,0.,bend.y)*.22))*(.92+.16*own);
    // The roof falls outwards. Rain has run down it for years and has left its
    // dirt at the lower edge, along the bars and most of all in the corners.
    float runs=texture2D(patinaMap,vec2(line*.61,r*.045)).r;
    float dirt=(.8*exp(-foot/.12)+.3*exp(-head/.05)+.45*exp(-max(0.,bar-.05)/.05)+.8*exp(-(foot+bar)/.2))*(.4+1.3*a.r)
      +.40*max(0.,runs-.25)+.4*b.b*b.b;
    return c*mix(vec3(1.),vec3(.30,.27,.22),min(.9,dirt));
  }`

// What a mirror at Q shows in direction d: the wall with its lamps, the roof and
// the floor. 'rough' is how far a dull surface smears it, in metres on the wall.
export const around=`
  float stripe(float x,float wide,float soft){return smoothstep(-soft,soft,x+wide)-smoothstep(-soft,soft,x-wide);}
  vec3 around(vec3 Q,vec3 d,float rough){
    float A=max(dot(d.xz,d.xz),1e-5),B=dot(Q.xz,d.xz);
    float t=(sqrt(max(0.,B*B-A*(dot(Q.xz,Q.xz)-66.4)))-B)/A,h=Q.y+t*d.y;
    vec2 w=Q.xz+t*d.xz;
    float line=atan(w.x,w.y)*8.276057,soft=.7*fwidth(h)+rough+.004,wide=.7*fwidth(line)*.98+rough+.004;
    // The doorway is three places wide.
    float door=1.-smoothstep(1.55,1.65,abs(line));
    vec3 c=mix(vec3(.022,.030,.040),vec3(.070,.055,.040),door*step(h,3.3));
    c+=vec3(8.,4.8,2.2)*stripe(h-3.526,.009,soft)*(1.-door);
    c+=vec3(8.,4.8,2.2)*stripe(h-.267,.008,soft)*(1.-door);
    t=(7.4-Q.y)/max(.02,d.y);w=Q.xz+t*d.xz;line=atan(w.x,w.y)*8.276057;
    float roof=smoothstep(7.4-soft,7.4+soft,h);
    float bars=mix(.25+.75*smoothstep(.04,.13,abs(fract(line+.5)-.5)),.8,min(1.,1.6*fwidth(line)+4.*rough));
    c=mix(c,evening(d)*smoothstep(4.6,5.,length(w))*bars,roof);
    t=-Q.y/min(-.02,d.y);float r=length(Q.xz+t*d.xz);
    return mix(c,vec3(.030,.034,.040)+vec3(.30,.13,.04)*exp(-pow((r-5.2)/.4,2.)),1.-smoothstep(-soft,soft,h));
  }`

export function crystals(T,patina,toLocal){
  // Flat in the middle and round at the rim, like the glass of a ship's clock.
  const shape=[[.2462,0],[.2449,.0095],[.2392,.0162],[.2280,.0200],[.2060,.0216],[0,.0220]]
  const geometry=new T.LatheGeometry(shape.map(p=>new T.Vector2(...p)),40)
  const material=new T.ShaderMaterial({transparent:true,premultipliedAlpha:true,depthWrite:false,
    uniforms:{patinaMap:{value:patina},toLocal:{value:toLocal}},
    vertexShader:`
      varying vec3 X,P,n,axis;varying vec2 at;
      void main(){
        mat3 b=mat3(instanceMatrix);
        n=b*normal;axis=b[1];at=vec2(position.x,-position.z);
        X=(instanceMatrix*vec4(position,1.)).xyz;
        P=(modelMatrix*vec4(X,1.)).xyz;
        gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
      }`,
    fragmentShader:`
      varying vec3 X,P,n,axis;varying vec2 at;
      uniform sampler2D patinaMap;uniform mat3 toLocal;
      ${sky}${around}
      void main(){
        vec3 V=normalize(toLocal*(cameraPosition-P)),N=normalize(n),Q=X+vec3(0.,0.,9.6),R=reflect(-V,N);
        float facing=clamp(dot(V,N),0.,1.),bow=1.-dot(N,normalize(axis)),r=length(at);
        vec4 age=texture2D(patinaMap,at*1.9+X.xz*.7);
        // The flat part is coated and shows nothing to somebody who stands before
        // it. It gives itself away from the side, with the hands that have wiped it.
        float coat=max(smoothstep(.01,.16,bow),pow(1.-facing,2.)*(.55+.9*age.a));
        float back=.05+.95*pow(1.-facing,5.);
        // The sky is really far brighter than a room, so the glass shows more of it.
        vec3 c=vec3(0.);
        if(back*coat>.002)c=min(around(Q,R,.05)*(1.+4.*smoothstep(.5,.8,R.y))*back*coat,vec3(.8));
        // Dust lies on the upper rim. The thick edge is green, and dark where it
        // goes down into the brass.
        float dust=smoothstep(.15,.8,N.y)*(.30+.9*age.r)*(.6+.8*age.b);
        float edge=.18*smoothstep(.05,.4,bow)+.45*smoothstep(.2435,.2460,r);
        float a=min(.8,edge+.40*dust);
        c+=vec3(.30,.275,.235)*.40*dust+vec3(.010,.022,.018)*edge;
        gl_FragColor=vec4(c,a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`})
  return {geometry,material}
}

// A turned ring in one piece, with a round shoulder and a slope to the glass. Its
// outer edge is 1 wide.
export function bezel(T){
  const shape=[[.998,-.02],[1.001,.020],[.996,.046],[.982,.070],[.960,.082],[.938,.080],[.921,.066],[.909,.042],[.903,.012]]
  return new T.LatheGeometry(shape.map(p=>new T.Vector2(...p)),52)
}
