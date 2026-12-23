import {visibility,company,seam} from './light.js'
import {housings,sleeves} from './sleeves.js'
import {fixtures} from './shadow-lamps.js'
import {patina,wear} from './patina.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'
// The same ceiling and wall strips illuminate both the moving view of the
// timber floor and the metal fittings at hand. Geometry in m, linear RGB.
// A finite-width lobe on the mirror ray approximates the area response.
// Increasing its width with roughness and distance reduces the peak as well.
const strips = `
  float bar(vec2 miss, vec2 halfSize, float spread) {
    vec2 q = max(abs(miss) - halfSize, 0.) / spread;
    float fall = 1. / (1. + dot(q,q));
    return fall * fall / (1. + spread * 2.5);
  }
  float rakes(float z) {
    return min(abs(z-6.65),min(abs(z+4.62),abs(z+1.62)));
  }
  vec3 fixtures(vec3 p,vec3 r,float rough) {
    vec3 amber=vec3(1.,.68,.43);
    float slope=.011+.32*rough*rough;
    vec3 glow=vec3(0.);
    if (r.y>.042 && p.y<5.38) {
      float t=(5.376-p.y)/r.y;
      vec2 q=p.xz+r.xz*t;
      q.x=abs(q.x);
      float b=bar(vec2(q.x-4.02,min(abs(q.y-.66),abs(q.y-5.24))),
                  vec2(1.46,.062),.065+t*slope);
      b+=.65*bar(q-vec2(5.34,-3.92),vec2(1.46,.062),.065+t*slope);
      // A lip hides the tubes from a flat look, sharply only where it shines.
      glow+=amber*b*2.4*smoothstep(.44-.3*rough,.74,r.y/length(r.yz));
    }
    if (abs(r.x)>.08) {
      float t=(sign(r.x)*7.48-p.x)/r.x;
      vec2 q=p.yz+r.yz*t;
      float b=bar(vec2(q.x-2.12,rakes(q.y-.09)),vec2(.51,.055),.082+abs(t)*slope);
      float entry=bar(q-vec2(3.128,3.6),vec2(.061,1.485),.12+abs(t)*slope);
      glow+=step(.0,t)*(b*vec3(2.,.95,.45)+entry*vec3(.49,.76,1.));
    }
    if (r.z<-.065 && p.z> -6.58) {
      float t=(-6.58-p.z)/r.z;
      vec2 q=p.xy+r.xy*t;
      q.x=abs(q.x);
      float k=.08+slope*t;
      float portal=bar(q-vec2(0.,1.64),vec2(1.42,1.64),k+.34);
      float jamb=bar(q-vec2(1.43,1.69),vec2(.025,1.6),k);
      float head=bar(q-vec2(0.,3.53),vec2(1.43,.029),k);
      float low=bar(q-vec2(4.73,.045),vec2(3.24,.04),k);
      glow+=amber*(.4*jamb+head+.5*low)+vec3(.39,.63,.79)*portal;
    }
    return glow;
  }
  // The light of one fitting overhead, a slot 2.9 m long. Its lips give the
  // light an edge in front and behind.
  float slotLight(vec2 p,vec2 slot){
    vec2 d=vec2(max(abs(p.x-slot.x)-1.3,0.),p.y-slot.y);
    float fall=1./(1.+.07*dot(d,d));
    return fall*fall*(1.-smoothstep(1.2,2.9,abs(d.y)))*(1.-smoothstep(.3,2.5,d.x));
  }
  float overhead(vec2 p){
    vec2 q=vec2(abs(p.x),p.y);
    return slotLight(q,vec2(5.34,-3.92))+slotLight(q,vec2(4.02,.66))+slotLight(q,vec2(4.02,5.24));
  }`

export const grounds = strips + seam + `
  // What stands under a fitting keeps its light off the boards. The slot is long
  // and narrow, so that shade is sharp in front and behind, and soft at the ends.
  float keeps(vec2 p,vec2 slot,vec2 seat,vec2 span,float top){
    float k=top/(5.34-top);
    vec2 blur=vec2(1.46,.07)*k+.015,q=abs(p-seat-(seat-slot)*k)-span*(1.+k);
    vec2 s=1.-smoothstep(-blur,blur,q);
    return 1.-.55*s.x*s.y;
  }
  // The boards under a table lie in the light of its strip, and what they give back
  // reaches the feet.
  float under(vec2 p,vec2 seat,float along){
    vec2 d=vec2(max(abs(p.x-seat.x)-along,0.),p.y-seat.y);
    float fall=1./(1.+5.*dot(d,d));
    return fall*fall;
  }
  float pools(vec2 p){
    float s=p.x<0.?-1.:1.;
    vec2 a=vec2(5.34*s,-3.92),b=vec2(4.02*s,.66),c=vec2(4.02*s,5.24);
    float A=slotLight(p,a),B=slotLight(p,b),C=slotLight(p,c);
    const vec2 tape=vec2(2.36,1.36),prints=vec2(4.97,-1.84),pages=vec2(-4.37,-3.72),reels=vec2(-4.35,.15);
    if(s>0.){
      A*=keeps(p,a,prints,vec2(1.345,.58),.9);
      B*=keeps(p,b,tape,vec2(.78,.555),.9)*keeps(p,b,prints,vec2(1.345,.58),.9);
      C*=keeps(p,c,tape,vec2(.78,.555),.9);
    }else{
      A*=keeps(p,a,pages,vec2(1.22,.55),.9);
      B*=keeps(p,b,reels,vec2(.275,.35),1.02)*keeps(p,b,reels,vec2(.12,.28),1.5);
    }
    return A+B+C;
  }
  // A seam of dark where a plate meets the boards, and a ring round it that the
  // thing keeps from the light. 0 is the edge of the plate, in metres. A fast card
  // adds shade in the corners when the picture is developed. A slow one does not,
  // and then all of it is made here.
  float press(float gap){
    return 1.-.34*exp(-gap*110.)-.16*exp(-gap*gap*420.)-.3*alone*exp(-gap*gap*160.);
  }
  // The baked light is black under each foot, in squares too coarse for the edge
  // of a plate. Close to a foot it is read a little farther out.
  vec2 aside(vec2 p,vec2 offset,vec2 span){
    vec2 q=p-offset;
    q-=sign(q)*span;
    return q*max(0.,.25/max(.03,max(abs(q.x),abs(q.y)))-1.);
  }
  vec2 clearOf(vec2 p){
    vec2 q=p-vec2(-4.35,.15),c=max(abs(q)-vec2(.274,.355),0.);
    return sign(q)*c*max(0.,.34/max(.001,length(c))-1.)+aside(p,vec2(2.36,1.36),vec2(.626,.439))
      +aside(p,vec2(4.97,-1.84),vec2(1.191,.464))+aside(p,vec2(-4.37,-3.72),vec2(1.066,.434));
  }
  // How far the nearest foot is. A table has four legs, each on a plate 170 mm square.
  float bench(vec2 p,vec2 offset,vec2 span) {
    return length(max(abs(abs(p-offset)-span)-.085,0.));
  }
  // Columns stand on iron blocks, and the projector rests on four pads.
  float columns(vec2 p){
    vec3 u=abs(vec3(p.y)-vec3(-5.75,-3.34,-.95)),v=abs(vec3(p.y)-vec3(1.46,5.72,7.65));
    u=min(u,v);
    return length(max(vec2(abs(abs(p.x)-7.756),min(min(u.x,u.y),u.z))-vec2(.24,.235),0.));
  }
  float stands(vec2 p){
    return min(columns(p),max(0.,length(abs(p-vec2(-4.35,.15))-vec2(.285,.365))-.044));
  }
  // The two long walls with their doors and the piers beside them, the wall of the
  // entrance, and the kerbs before the pictures. A doorway has no seam.
  float walls(vec2 p){
    float x=abs(p.x),side=length(vec2(8.-x,max(0.,min(p.y-2.,5.2-p.y)))),back=length(vec2(max(0.,1.56-x),8.-p.y));
    vec2 pier=max(vec2(abs(x-7.9),abs(abs(p.y-3.6)-1.63))-vec2(.16,.06),0.),kerb=max(vec2(1.46-x,p.y+5.97),0.);
    return min(min(side,back),min(length(pier),length(kerb)));
  }
  vec3 varnish(vec3 p,vec3 r,float rough,float grazing,float stain,vec3 light){
    vec3 outLight=fixtures(p,r,rough)*stain*(.053+.37*grazing);
    // Broad colour returns near the side and northern apertures.
    float side=length(vec2(8.-abs(p.x),max(abs(p.z-3.6)-1.32,0.)));
    float front=length(vec2(max(abs(p.x)-1.2,0.),p.z+7.72));
    float edge=min(side,front);
    outLight+=vec3(.012,.023,.033)*stain/(1.+edge*edge);
    // No board is close to more than one foot.
    float gap=min(min(bench(p.xz,vec2(2.36,1.36),vec2(.626,.439)),
      bench(p.xz,vec2(4.97,-1.84),vec2(1.191,.464))),
      min(bench(p.xz,vec2(-4.37,-3.72),vec2(1.066,.434)),stands(p.xz)));
    float occlusion=heavy(min(walls(p.xz),columns(p.xz)));
    if(gap<.3)occlusion*=press(gap);
    // The kick of the projector is 5 cm above the floor.
    vec2 kick=max(abs(p.xz-vec2(-4.35,.15))-vec2(.274,.355),0.);
    occlusion*=1.-.10*exp(-dot(kick,kick)*90.);
    return (light+outLight)*occlusion;
  }`

// Only the static shell shares this shader. The projector, labels,
// photographs and moving recorder mechanisms keep their own materials.
const metal = strips+`
${visibility}
${wear}
  // Hands: the front of each table where people lean, and the posts of the doors.
  float handled(vec3 p){
    if(p.y<.76||p.y>1.58)return 0.;
    float side=step(7.6,abs(p.x))*(1.-smoothstep(.10,.18,abs(abs(p.z-3.6)-1.63)));
    float way=step(abs(p.x),1.6)*step(p.z,-6.4)*step(-6.8,p.z);
    float post=(side+way)*smoothstep(.80,.98,p.y)*(1.-smoothstep(1.36,1.58,p.y));
    vec3 front=vec3(p.z)-vec3(1.915,-1.26,-3.17);
    vec3 along=abs(vec3(p.x)-vec3(2.36,4.97,-4.37))/vec3(.66,1.12,.98);
    vec3 rest=exp(-along*along*along*along)*smoothstep(-.20,-.01,front)*(1.-smoothstep(.03,.06,front));
    return max(post,max(rest.x,max(rest.y,rest.z))*smoothstep(.76,.86,p.y)*(1.-smoothstep(.95,.97,p.y)));
  }
  // Dust stays over a visitor's head, below their knees, and at the back of a table.
  float forgotten(vec3 p){
    if(p.y<.5||p.y>1.8)return 1.;
    vec3 back=vec3(p.z)-vec3(.805,-2.42,-4.27);
    vec3 there=step(-.03,back)*(1.-smoothstep(.03,.30,back))*step(abs(vec3(p.x)-vec3(2.36,4.97,-4.37)),vec3(.8,1.36,1.24));
    float desk=smoothstep(.86,.90,p.y)*(1.-smoothstep(1.,1.1,p.y));
    return max(max(smoothstep(1.5,1.8,p.y),1.-smoothstep(.5,.65,p.y)),.8*desk*max(there.x,max(there.y,there.z)));
  }
  // One image, shared by the screen and all five construction finishes.
  // Receiver and emitter are in metres. The Shadow screen faces +Z.
  uniform sampler2D film;
  uniform vec2 fit, gateSize;
  uniform vec3 emulsion;
  uniform float live, exposure, projection;

  vec3 lightSample(vec2 a, float lod) {
    // The enclosing texture is the projector's sRGB video. Match its
    // transfer curve, exposure and falloff, including the masked borders.
    vec2 gate = 2. * a / fit;
    return sRGBTransferEOTF(textureLod(film, a + .5, lod)).rgb
         * exposure * max(.66, 1. - .17 * dot(gate, gate));
  }
  vec3 diffuseNode(vec2 a, vec3 d, vec2 size, vec3 n, inout vec3 mean) {
    vec3 v = d + vec3(a * size, 0.);
    float k = 1. / max(.01, dot(v,v));
    // The cosines supply one inverse length each. The remaining pair
    // convert emitter area to solid angle.
    vec3 node = lightSample(a,7.)*lampVisibility(emulsion+vec3(a*size,0.));
    mean += .25 * node;
    return node * max(0., dot(n,v)) * (-v.z * k * k);
  }
  // Approximate the rectangular footprint with the product of two
  // normalized GGX slope marginals. The old strip function suppressed
  // wide images even when they covered the entire reflected cone.
  vec2 slopeIntegral(vec2 x,float width) {
    return .5*x*inversesqrt(x*x+width*width);
  }
  vec3 screenReturn(vec3 p, vec3 n, vec3 r, vec3 body, vec3 fresnel, float rough) {
    vec3 d = emulsion - p;
    if (d.z >= 0. || live * projection == 0.) return vec3(0.);
    vec2 size = gateSize / fit;
    const float g = .288675135;
    vec3 mean = vec3(0.);
    vec3 diffuse = diffuseNode(vec2(-g,-g),d,size,n,mean);
    diffuse += diffuseNode(vec2( g,-g),d,size,n,mean);
    diffuse += diffuseNode(vec2(-g, g),d,size,n,mean);
    diffuse += diffuseNode(vec2( g, g),d,size,n,mean);
    diffuse *= size.x * size.y / 12.566370614;
    vec3 shine = vec3(0.);
    if (r.z < -.025) {
      float t = d.z / r.z;
      vec2 hit = r.xy * t - d.xy;
      float spread = max(.001,2. * t * rough * rough);
      vec2 mass = slopeIntegral(hit + .5*size, spread) - slopeIntegral(hit - .5*size, spread);
      float lobe = mass.x * mass.y * smoothstep(.025, .17, -r.z);
      vec2 sampleAt = clamp(hit / size, -.46, .46);
      vec3 direction = d + vec3(sampleAt * size, 0.);
      float facing = smoothstep(0., .14, dot(n,direction) / max(.1,length(direction)));
      float coverage = smoothstep(.0, min(size.x,size.y), spread);
      vec3 highlight = mix(lightSample(sampleAt,4. + 3.5 * rough)*lampVisibility(emulsion+vec3(sampleAt*size,0.)),mean,coverage);
      shine = highlight * (lobe * facing);
    }
    // Match the far-field return of a white, full-width aperture in
    // finish.js. Keep this gain fixed as the loaded picture narrows.
    return 4.031012738 * live * projection * (body * diffuse + fresnel * shine);
  }
  uniform sampler2D albedo, micro;
  uniform vec3 tint;
  uniform sampler2D ore,metalARM;
  float nearPost(float z){
    vec3 a=abs(vec3(z)-vec3(-5.75,-3.34,-.95));
    vec3 b=abs(vec3(z)-vec3(1.46,5.72,7.65));
    vec3 d=min(a,b);
    return min(min(d.x,d.y),d.z);
  }
  float jointShade(vec3 x, vec3 face){
    float a=abs(x.x);
    float post=nearPost(x.z);
    float height=min(abs(x.y-1.48),min(abs(x.y-3.63),abs(x.y-5.12)));
    float collar=length(max(vec2(post,height)-vec2(.198,.083),0.));
    float inward=smoothstep(.80,.98,-sign(x.x)*face.x);
    float behind=inward*(1.-smoothstep(.001,.004,abs(a-7.460)));
    float contact=1.-.54*behind*(1.-smoothstep(0.,.055,collar));
    // Bearing contact on the strap around each washer, not the bolt head.
    float washer=length(vec2(post-.149,height));
    float strap=inward*(1.-smoothstep(.001,.003,abs(a-7.433)));
    contact*=1.-.66*strap*(1.-smoothstep(.031,.047,washer));
    float dz=x.z-(x.z< -3.12?-4.62:x.z<2.515?-1.62:6.65);
    vec3 q=vec3(abs(a-7.30),abs(x.y-2.15),dz);
    if(face.z<-.96 && q.x<.138 && q.y<.64 && abs(q.z)<.088){
      // Recess at the back of the open louvres and the pressure lines of
      // the folded cover. The lips are real geometry and occlude this face.
      float vent=smoothstep(.32,.34,q.y)*(1.-smoothstep(.533,.55,q.y));
      contact*=1.-.91*vent*(1.-smoothstep(.109,.112,q.x))*(1.-smoothstep(.001,.003,abs(q.z+.026)));
      float edge=min(abs(q.x-.112),abs(q.y-.329));
      float panel=(1.-smoothstep(.110,.115,q.x))*(1.-smoothstep(.327,.332,q.y));
      contact*=1.-.49*panel*(1.-smoothstep(.0,.014,edge))*(1.-smoothstep(.001,.003,abs(q.z+.0635)));
      float head=length(vec2(q.x-.079,q.y-.585));
      contact*=1.-.66*(1.-smoothstep(.011,.021,head))*(1.-smoothstep(.001,.003,abs(q.z+.073)));
    }
    return contact;
  }
  uniform float textureAmount,metalness,stockRoughness;
  varying vec2 sampleUV;
  varying vec3 p,n0,seat;
  void main(){
    vec3 delta=p-cameraPosition;
    // A table top is boards along its length, with a cross piece pegged to each end
    // that keeps it flat.
    vec2 at=sampleUV,px=fwidth(p.xz);
    float joint=1.;
    if(textureAmount>.5&&metalness<.1&&p.y>.8&&p.y<.93){
      vec4 top=p.x<0.?vec4(-4.37,-3.72,1.22,.55):p.z>0.?vec4(2.36,1.36,.78,.555):vec4(4.97,-1.84,1.345,.58);
      vec2 q=abs(p.xz-top.xy),wide=.0011+px;
      float past=q.x-top.z+.13,peg=length(vec2(past-.065,q.y-.56*top.w));
      if(past>0.)at=at.yx;
      joint=1.-.72*(1.-smoothstep(0.,wide.x,abs(past)))*min(1.,.0024/wide.x);
      joint*=1.-step(.9,n0.y)*(.3*(1.-smoothstep(.008,.009,peg))+.5*(1.-smoothstep(0.,wide.x,abs(peg-.009)))*min(1.,.0024/wide.x));
    }
    vec3 grain=texture2D(albedo,at).rgb;
    vec3 base=tint*mix(vec3(1.),grain,textureAmount)*joint;
    vec2 bump=texture2D(micro,at).xy*2.-1.;
    vec2 roll=.72*vec2(p.z+abs(p.x)-7.30,p.y);
    vec2 rollX=dFdx(roll),rollY=dFdy(roll);
    float roughness=stockRoughness;
    float sideWall=smoothstep(7.05,7.14,abs(p.x))*(1.-smoothstep(5.20,5.37,p.y));
    float steelZone=sideWall*step(.3,metalness);
    float occlusion=1.;
    if(steelZone>0.){
      // The vertical return has a continuous coordinate around the fold.
      // Explicit derivatives are taken before the branch below.
      vec3 rolled=textureGrad(ore,roll,rollX,rollY).rgb;
      vec3 orm=textureGrad(metalARM,roll,rollX,rollY).rgb;
      vec2 pressed=textureGrad(micro,roll,rollX,rollY).rg*2.-1.;
      vec3 relief=clamp(rolled/vec3(.08985,.06713,.04845),.42,1.9);
      vec3 enamel=tint*mix(vec3(1.),relief,.72);
      base=mix(base,enamel,steelZone*(1.-.34*textureAmount));
      bump=mix(bump,pressed,steelZone);
      roughness=clamp(stockRoughness+steelZone*.76*(orm.y-.66),.19,.90);
      occlusion=mix(1.,orm.x*jointShade(p,normalize(n0)),steelZone);
    }
    vec3 v=normalize(n0),turned=abs(v);
    // Years of use, and each mark has its cause: hands make it bare and smooth,
    // shoes scratch it, paint leaves an outer edge first, dust stays where it fell.
    vec4 age=worn(seat,v);
    float corner=1.-max(turned.x,max(turned.y,turned.z));
    float hand=handled(p),shoe=1.-smoothstep(.15,.29,p.y);
    float near=1.-.8*smoothstep(1.9,2.6,p.y);
    float rub=near*smoothstep(.04,.2,corner)*smoothstep(.62,.98,age.x+.4*shoe+.5*hand);
    float lie=age.z*forgotten(p)*(1.-hand);
    // Hands rub brass bright. Wood they only make smooth.
    base*=mix(1.,age.x,.62-.4*hand)*(1.+age.w*(.35+1.3*shoe)+hand*mix(.12,1.2*smoothstep(.1,.6,age.x),step(.3,metalness)));
    base=mix(base,base*2.1+.018,.6*rub);
    base=mix(base,vec3(.17,.152,.126),.46*lie);
    // A smear is no mirror, or it would look like writing in the light of the lamps.
    roughness=clamp(roughness+.5*max(age.y,-.15)-.19*hand-.1*rub+.3*lie,.16,.92);
    float tarnish=metalness*(1.-.75*lie);
    vec3 axis=abs(v.y)>.92 ? vec3(0.,0.,-sign(v.y)) : vec3(0.,1.,0.);
    vec3 tangent=normalize(cross(axis,v));
    vec3 n=normalize(v+.44*(bump.x*tangent+bump.y*cross(v,tangent)));
    vec3 spec=mix(vec3(.04),base,tarnish);
    vec3 body=base*(1.-tarnish);
    vec3 key=normalize(vec3(2.,7.,3.));
    vec3 rimKey=normalize(vec3(-3.,5.,-6.));
    vec3 irradiance=mix(vec3(.17,.09,.044),vec3(.14,.16,.20),.5+.5*n.y);
    irradiance+=vec3(.455,.34,.23)*max(dot(key,n),0.)+vec3(.16,.18,.28)*max(dot(rimKey,n),0.);
    vec3 outgoingLight=body*irradiance;
    vec3 eye=normalize(delta);
    vec3 r=reflect(eye,n);
    float edge=pow(1.-clamp(dot(-eye,n),0.,1.),4.);
    vec3 fresnel=mix(spec,vec3(.7),edge);
    vec3 warm=vec3(1.,.57,.29);
    vec3 cool=vec3(.46,.68,1.);
    float over=abs(p.x);
    // Raking wall filaments wash the adjacent fins, continuing onto the
    // underside of the I-beams. The term is evaluated at each fragment.
    vec3 d=vec3(over-7.48,p.y-2.12,rakes(p.z-.09));
    float wall=1./(1.+dot(d,d)*1.38);
    vec2 roof=vec2(p.y-5.34,p.z+3.92);
    float farLight=1./(1.+.7*dot(roof,roof));
    float rim=1./(1.+22.*pow(abs(p.z+6.5),2.));
    float head=exp(-2.5*abs(p.y-5.37));
    float gate=1./(1.+dot(p.xy-vec2(0.,3.5),p.xy-vec2(0.,3.5)));
    float seam=abs(p.z-.66);
    float task=1./(1.+abs(p.y-5.4)+min(seam,abs(p.z-5.24)));
    float fromAbove=.46+.54*max(0.,n.y);
    float across=.34+.66*abs(n.x);
    float refWash=smoothstep(.21,.89,r.y);
    vec3 fill=warm*(wall*1.4*across+task*.18*fromAbove)+cool*(farLight*.3+gate*rim*.37);
    // The tops of things lie in the same light as the boards round them.
    if(n.y>0.&&p.y<5.2)fill+=warm*n.y*1.15*overhead(p.xz)*(1.-smoothstep(3.6,5.2,p.y));
    // The tubes on the jambs shine along the way through.
    float jamb=(p.z+7.28)*(p.z+7.28);
    fill+=vec3(1.,.63,.31)*step(abs(p.x),1.5)*step(p.z,-6.55)*step(p.y,3.6)*.55/(1.+9.*jamb);
    vec3 sheen=fixtures(p,r,roughness);
    vec3 indirect=vec3(.021,.018,.015)+warm*.38*task*fromAbove+cool*.29*farLight;
    indirect+=mix(warm*.035,cool*.16,refWash);
    // A small broad highlight from the two work lights. Keep it too
    // rough to imply a sharp image on unpolished steel or painted fins.
    float exponent=mix(42.,8.,roughness);
    vec3 specular=warm*pow(max(0.,dot(r,key)),exponent)
      +.66*cool*pow(max(0.,dot(r,rimKey)),exponent);
    outgoingLight+=fresnel*specular*(1.-roughness)*.55;
    outgoingLight+=body*fill;
    outgoingLight+=fresnel*(.66*sheen+.44*indirect+.26*wall*warm);
    // Grazing spill at the fillet where the wall meets the carrying rail.
    outgoingLight+=rim*(.004+.024*head)*mix(cool,warm,smoothstep(.0,3.,over));
    // Contact shadow beneath the recorder. The emissive booth and
    // moving equipment stay separate from the baked floor atlas.
    vec2 rest=max(abs(p.xz-vec2(2.36,1.464))-vec2(.468,.124),0.);
    float baseContact=(1.-smoothstep(0.,.135,length(rest)))*(1.-smoothstep(.93,.966,p.y));
    outgoingLight+=screenReturn(p,n,r,body,fresnel,roughness);
    // Whatever stands on the boards is darkest where it meets them.
    float sole=1.-.62*exp(-max(0.,p.y)*34.)*(1.-max(0.,v.y));
    outgoingLight*=occlusion*sole*(1.-.64*baseContact);
    gl_FragColor=vec4(outgoingLight,1.);
    #include <colorspace_fragment>
  }`
function surface(T,mat,light){
  const props={albedo:mat.map||mat.normalMap,micro:mat.normalMap,tint:mat.color,patinaMap:patina(),
    textureAmount:mat.map?1:0,metalness:mat.metalness,stockRoughness:mat.roughness}
  return new T.ShaderMaterial({
    uniforms:{...light,...Object.fromEntries(Object.entries(props).map(([name,value])=>[name,{value}]))},
    vertexShader:`
      varying vec2 sampleUV;
      varying vec3 p,n0,seat;
      void main(){
        p=(modelMatrix*vec4(position,1.)).xyz;
        // The hood over the pages slides. Its marks slide with it, and it is too
        // high for shoes.
        seat=position+vec3(0.,step(.01,modelMatrix[3].y)*2.,0.);
        n0=mat3(modelMatrix)*normal;sampleUV=uv;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:metal
  })
}

// Luminous tubes scatter a small amount of light into the air. Keep the
// finite tube length and the fixture depth. Shelves and reels in front mask
// the scattered light. Faces behind the emitter never need a second camera.
function diffusion(T,scene,layout){
  const position=[],axis=[],width=[],rgb=[],uv=[],faces=[],air=new T.Box3()
  for(const lamp of layout.emitters){
    const radius=lamp.name==='Reading light'?.58:lamp.name==='Raking filament'?.45:
      lamp.name.endsWith(' inspection')?.14:0
    if(!radius)continue
    const horizontal=lamp.d[0]>lamp.d[1],hooded=lamp.name.endsWith(' inspection')
    // Under a hood the air is lit below it, and not beside it.
    const h=.5*Math.max(lamp.d[0],lamp.d[1])-(hooded?radius:0)
    const [x,y,z]=lamp.p,at=[x,y-(hooded?.07:lamp.name==='Reading light'?.09:0),z]
    const i=position.length/3
    for(const [s,t] of [[-1,-1],[-1,1],[1,1],[1,-1]]){
      position.push(...at)
      axis.push(horizontal?1:0,horizontal?0:1,0)
      rgb.push(...lamp.rgb.map(v=>hooded?.7*v:v))
      width.push(h,radius)
      uv.push(s,t)
    }
    faces.push(i,i+1,i+2,i,i+2,i+3)
    const reach=new T.Vector3(horizontal?h:0,horizontal?0:h,0).addScalar(radius*Math.SQRT2),seat=new T.Vector3(...at)
    air.expandByPoint(seat.clone().add(reach)).expandByPoint(seat.sub(reach))
  }
  const g=new T.BufferGeometry()
  for(const [name,data,size] of [['position',position,3],['axis',axis,3],['ink',rgb,3],
      ['width',width,2],['uv',uv,2]]){
    g.setAttribute(name,new T.Float32BufferAttribute(data,size))
  }
  g.setIndex(faces)
  // The shader draws each point out to a sheet as long as its tube and as wide as the
  // lit air. Whoever asks whether that can be seen has to know.
  g.boundingBox=air;g.boundingSphere=air.getBoundingSphere(new T.Sphere())
  const m=new T.ShaderMaterial({
    transparent:true,side:T.DoubleSide,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false,
    vertexShader:`
      attribute vec3 axis,ink;
      attribute vec2 width;
      varying vec2 q;
      varying vec3 colour;
      varying float lengthToRadius;
      void main(){
        vec3 e=cameraPosition-position;
        vec3 crossAxis=cross(e,axis);
        float widthAtEye=max(length(crossAxis),.00001);
        vec3 u=crossAxis/widthAtEye;
        vec3 v=normalize(cross(u,normalize(e))+.0000001*axis);
        // Foreshortening is continuous as the eye comes into line.
        float k=widthAtEye/max(.001,length(e));
        lengthToRadius=width.x*k/width.y;
        q=uv*vec2(lengthToRadius+1.,1.);
        vec3 p=position+axis*uv.x*width.x+width.y*(v*uv.x+u*uv.y);
        colour=ink*min(1.,k*3.)*smoothstep(.18,1.2,length(e));
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
        // The sheet leans to the eye, but it is only as near as its tube, so that a
        // lip in front hides it.
        vec4 seat=projectionMatrix*viewMatrix*vec4(position+axis*uv.x*(width.x+width.y),1.);
        gl_Position.z=seat.z/seat.w*gl_Position.w;
      }`,
    fragmentShader:`
      varying vec2 q;
      varying vec3 colour;
      varying float lengthToRadius;
      void main(){
        vec2 d=vec2(max(0.,abs(q.x)-lengthToRadius),q.y);
        float r=dot(d,d);
        float haze=max(0.,1.-r);
        gl_FragColor=vec4(colour,.24*haze*haze/(1.+r*19.));
      }`
  })
  const field=new T.Mesh(g,m)
  field.name='Light scatter'
  scene.add(field)
}

function fittings(layout,T,materials) {
  const batches=new Map()
  const place=(mat,g,x,y,z)=>{
    const list=batches.get(mat)??[]
    list.push(g.translate(x,y,z))
    batches.set(mat,list)
  }
  const shim=(mat,x,y,z,w,h,d)=>place(mat,new T.BoxGeometry(w,h,d),x,y,z)
  const stud=(mat,x,y,z,r,h,axis)=>{
    const g=new T.CylinderGeometry(.90*r,r,h,6)
    if(axis==='z')g.rotateX(Math.PI/2)
    if(axis==='x')g.rotateZ(Math.PI/2)
    place(mat,g,x,y,z)
  }
  const {iron,bronze,steel}=materials
  const trays=layout.parts.filter(b=>b.name==='Service tray')
  for(const b of layout.parts){
    const [x,y,z]=b.p
    if(b.name==='Web'){
      // A pair of rolled angle plates at the ends of each spanning web,
      // with a through-bolt group above the seat and bearing below it.
      for(const sign of [-1,1]){
        const a=sign*7.39
        shim(iron,a,y-.285,z,.92,.107,.515)
        for(const side of [-1,1]){
          shim(steel,a,y,z+side*.064,.86,.311,.039)
          for(const dx of [-.31,.31])
            for(const dy of [-.088,.088])
              stud(bronze,a+dx,y+dy,z+side*.094,.025,.026,'z')
        }
        for(const step of [-1,1]){
          shim(bronze,a+step*.22,y-.348,z,.077,.02,.44)
          for(const off of [-.15,.15])
            stud(iron,a+step*.22,y-.37,z+off,.036,.046,'y')
        }
      }
      // Saddles fasten the longitudinal cable trays to each flange.
      for(const tray of trays){
        const [a,,mid]=tray.p
        const run=tray.d[2]/2-.08
        const at=Math.max(mid-run,Math.min(z,mid+run))
        shim(iron,a,5.326,at,.26,.024,.119)
        for(const offset of [-.106,.106]){
          shim(iron,a+offset,5.448,at,.026,.236,.104)
          stud(bronze,a+offset,5.305,at,.021,.024,'y')
        }
      }
    }
    if(b.name.endsWith(' ferrule')){
      // The socket is welded to a plate, and four screws hold that to the boards.
      place(iron,new RoundedBoxGeometry(.17,.013,.17,1,.004),x,.0065,z)
      shim(iron,x,.018,z,.13,.012,.13)
      for(const side of [-1,1])stud(steel,x,y,z+side*.061,.014,.009,'z')
      for(const a of [-1,1])for(const c of [-1,1])stud(steel,x+a*.071,.0145,z+c*.071,.0085,.005,'y')
    }
    if(b.name.endsWith(' skirt')){
      const w=b.d[0]*.5,front=z+b.d[2]*.5
      shim(iron,x,y-.057,front+.001,w*2,.028,.014)
      for(const s of [-1,1]){
        const outer=x+s*(w-.074)
        shim(bronze,outer,y,front+.014,.071,.173,.017)
        for(const dy of [-.054,.054])
          stud(iron,outer,y+dy,front+.029,.012,.015,'z')
      }
    }
    if(b.name==='Column'){
      for(const dy of [1.48,3.63,5.12]){
        shim(iron,x-.3*Math.sign(x),dy,z,.186,.166,.396)
        for(const off of [-.149,.149])
          stud(bronze,x-.407*Math.sign(x),dy,z+off,.023,.044,'x')
      }
    }
    if(b.name==='Lower flange'){
      for(const dx of [-4.18,-.6,.6,4.18]){
        shim(steel,dx,y-.052,z,.37,.018,.435)
        for(const s of [-1,1])
          stud(bronze,dx+s*.127,y-.073,z,.026,.026,'y')
      }
    }
  }
  housings(layout,T,{iron,steel,bronze,place,shim,stud})
  fixtures(layout,{iron,steel,bronze,place,shim,stud})
  return batches
}

export function practical(T,scene,layout,merge,rig,projection,scan){
  const {film,fit,size,live,exposure}=rig.screen.material.uniforms
  const emulsion=rig.screen.getWorldPosition(new T.Vector3())
  const light={ore:{value:scan.diff},metalARM:{value:scan.arm},film,fit,gateSize:size,live,exposure,emulsion:{value:emulsion},projection,...company}
  const names=['iron','bronze','steel','wood','soot']
  const stock=Object.fromEntries(scene.children.filter(x=>names.includes(x.name))
    .map(m=>[m.name,m.material]))
  if(names.some(k=>!stock[k]?.normalMap))throw Error('Missing Shadow finish')
  const batches=fittings(layout,T,stock)
  sleeves(T,scene,layout,merge)
  diffusion(T,scene,layout)
  // The bearings are of the same iron, bronze and steel as the beams they carry.
  for(const [material,parts] of batches){
    const beams=scene.children.find(o=>o.material===material)
    beams.geometry=merge([beams.geometry,...parts])
  }
  const skins=new Map(Object.values(stock).map(m=>[m,surface(T,m,light)]))
  for(const mesh of scene.children){
    const skin=skins.get(mesh.material)
    if(skin)mesh.material=skin
  }
}
