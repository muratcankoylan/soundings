import {readRecord} from './records.js'
const arcs=[-24,-23,-22,-21,-20,-19,-18,-17,-16,-15,-14,-13,-12,-11,-10,-9,-8,-7,-6,-5,-4,-3,-2,-1,0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,-25]
import {press,loadPage} from './register.js'
import {spent} from './spent.js'
import {choir,held,lane,span} from './sentence.js'
import {patina,wear} from './patina.js'
import {sky,around,crystals,bezel} from './firststep-glass.js'
import {rim,swing,engraved,blade} from './firststep-needles.js'
import {seam,unaided} from './light.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

const tau=2*Math.PI, Z=-9.6, N=52, R=4.8, H=1.42
const angle=i=>tau*(i-24)/N
const clamp=(x,l,h)=>Math.max(l,Math.min(h,x))
const expected='b60769f5db468a705910d7e409187cc07b8142541cd63bd438aa61c1b9bd95f2'
const here=new URL('.',import.meta.url)

function checked(path,sha,signal){
  return readRecord(new URL(path,here),sha,{signal,redirect:'error'})
}

// All constraints and acoustic calculations refer to the unrotated instrument.
export function adapter(T,root){
  const inverse=new T.Matrix4(),q=new T.Vector3(),p=new T.Vector3()
  const refresh=()=>{
    root.updateWorldMatrix(true,false)
    inverse.copy(root.matrixWorld).invert()
  }
  function constrain(next,previous){
    refresh()
    p.copy(next).applyMatrix4(inverse)
    q.copy(previous).applyMatrix4(inverse)
    if(p.z>0&&q.z>=0)return
    if(q.z>0&&Math.abs(q.x)>1.4)return
    let z=p.z-Z,r=Math.hypot(p.x,z)
    if(r<5.12){
      p.x*=5.12/(r||1)
      p.z=Z+(r?z*5.12/r:5.12)
    }else if(r>7.94){
      if(z>7.73&&Math.abs(q.x)<1.34){
        p.x=clamp(p.x,-1.28,1.28)
      }else{
        p.x*=7.94/r
        p.z=Z+z*7.94/r
      }
    }
    next.copy(p.applyMatrix4(root.matrixWorld))
  }
  const local=new T.Ray()
  function point(xyz){refresh();return xyz.applyMatrix4(inverse)}
  function ray(r){refresh();return local.copy(r).applyMatrix4(inverse)}
  return {constrain,point,ray}
}

function engrave(T,channels){
  // One illustrated enamel transfer for all clock faces, indexed by instance.
  const plate=document.createElement('canvas')
  plate.width=3072;plate.height=3072
  const c=plate.getContext('2d'),s=256
  c.scale(1.5,1.5)
  const label=(value,y,k,color='#30281d')=>{
    c.fillStyle=color;c.textAlign='center';c.font='bold '+k+'px monospace'
    c.fillText(value,0,y,208)
  }
  channels.forEach(({code,desk,marks,clips,hits},i)=>{
    c.save();c.translate((i%8+.5)*s,(Math.floor(i/8)+.5)*s)
    const available=clips.length!==0
    const g=c.createRadialGradient(-25,-46,2,0,0,125)
    g.addColorStop(0,available?'#ffefd0':'#869091')
    g.addColorStop(.85,available?'#d2b991':'#566262')
    g.addColorStop(1,'#715d3f')
    c.fillStyle=g;c.fillRect(-128,-128,256,256)
    for(const r of [71,88,111,116,122]){
      c.strokeStyle='#6b492c';c.lineWidth=r===88?.7:.36
      c.beginPath();c.arc(0,0,r,0,tau);c.stroke()
    }
    rim(c,marks)
    for(let k=0;k<60;k+=5){
      const a=k*tau/60
      c.save();c.translate(Math.sin(a)*81,-Math.cos(a)*81)
      label(('0'+k).slice(-2),4,12)
      c.restore()
    }
    for(const hit of hits)if(hit!==null){
      c.save();c.rotate(hit*tau/60)
      c.fillStyle='#9e2f0d';c.fillRect(-2,-122,4,24)
      c.restore()
    }
    engraved(c,(text,y,k)=>label(text,y,k,'#4a3626'))
    c.save();c.translate(6,0)
    if(available){
      label(code,-38,14,'#67240d')
    }else label(code,-39,17)
    c.restore()
    // Beside the red hand and not under it, wherever that one rests.
    if(available)c.translate(-14,0)
    label(available?'109 h 24 m':'NO SAMPLE',50,11)
    if(available)c.translate(6,0)
    label('± 2.5 s',62,9)
    c.restore()
  })
  const t=new T.CanvasTexture(plate);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4
  return spent(t)
}

function names(T,channels){
  const plate=document.createElement('canvas');plate.width=3072;plate.height=768
  const c=plate.getContext('2d')
  c.scale(1.5,1.5)
  for(const [i,row] of channels.entries()){
    c.save();c.translate((i%8+.5)*256,(Math.floor(i/8)+.5)*64)
    c.fillStyle='#183537';c.fillRect(-128,-32,256,64)
    c.textAlign='center';c.fillStyle='#f1d8a9'
    c.font='bold 20px monospace';c.fillText(row.code,0,-4)
    c.font='bold 16px monospace';c.fillText(row.desk.toUpperCase(),0,17,238)
    c.restore()
  }
  const t=new T.CanvasTexture(plate);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4
  return spent(t)
}

// 'kind' is 1 for a box, 2 for a cylinder, 3 for a bezel and 4 for a hand. With
// it the shader knows how far a point is from the next edge of its own piece.
const vertex=`
 attribute float kind;
 varying vec3 X,P,n,base,seat;
 varying vec2 cell;
 flat varying vec3 span,up,along;
 flat varying float sort;
 void main(){
   mat3 b=mat3(instanceMatrix);
   span=vec3(length(b[0]),length(b[1]),length(b[2]));
   along=b[0]/span.x;up=b[1]/span.y;seat=position*span;sort=kind;
   n=normalize(b*(normal/vec3(dot(b[0],b[0]),dot(b[1],b[1]),dot(b[2],b[2]))));
   X=(instanceMatrix*vec4(position,1.0)).xyz;
   P=(modelMatrix*vec4(X,1.0)).xyz;
   base=instanceColor;
   cell=vec2(mod(float(gl_InstanceID),8.)+uv.x*.98+.01,7.-floor(float(gl_InstanceID)/8.)+uv.y*.98+.01)/8.;
   gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
 }`
const fragment=`
  varying vec3 X,P,n,base,seat;
  varying vec2 cell;
  flat varying vec3 span,up,along;
  flat varying float sort;
  uniform sampler2D scan,normals,arm,face;
  uniform float grade,flatMode,currentSlot,selected,glow[52];
  uniform vec2 turns[52];
  uniform mat3 toLocal;
  const float pi=3.14159265359;
  float groove(float x,float w){
    float d=max(.0001,fwidth(x)*.66);
    return (1.-smoothstep(w,w+d,abs(x)))*min(1.,2.*w/d);
  }
  float bell(float x){return exp(-x*x);}
  float aof(float x,float width){return smoothstep(.0,width,x);}
  float low(float x,float mid,float width){return bell((x-mid)/width);}
  ${wear}${sky}${around}${seam}
  // A line of light gets weaker with the distance, and not with its square. 'to'
  // is the way to it across the line, and 'n' the face in the same plane.
  float tube(vec2 n,vec2 to){float d=max(.05,length(to));return max(0.,.10+.90*dot(n,to)/d)/d;}
  // How far a point of the face is from one of its hands.
  float hand(vec2 p,float turn,float tail,float tip){
    vec2 d=vec2(sin(turn),cos(turn));
    return length(p-d*clamp(dot(p,d),-tail,tip));
  }
  // What a waxed floor shows: the drum and its lamps, or the lamps of the wall.
  // The further away a thing is, the softer.
  vec3 mirrored(vec3 Q,vec3 d){
    float A=max(dot(d.xz,d.xz),1e-4),B=dot(Q.xz,d.xz),R=dot(Q.xz,Q.xz);
    float t=(sqrt(max(0.,B*B-A*(R-66.4)))-B)/A,h=Q.y+t*d.y,soft=.05+.12*t;
    vec3 wall=vec3(.020,.026,.034)+vec3(6.,3.4,1.5)*stripe(h-3.526,.012,soft)+vec3(6.,3.4,1.5)*stripe(h-.267,.010,soft);
    float beside=sqrt(max(0.,R-B*B/A))-4.83;
    t=max(0.,(-B-sqrt(max(0.,B*B-A*(R-23.3))))/A);h=Q.y+t*d.y;soft=.03+.10*t;
    vec2 w=Q.xz+t*d.xz;
    float line=atan(w.x,w.y)*8.276057,red=low(line,0.,.7);
    vec3 drum=vec3(.030,.034,.034)+vec3(3.6,1.,.2)*stripe(h-.302,.015,soft)
      +vec3(1.,.78,.54)*stripe(h-1.42,.2,soft)*(.30+.45*red)*(.7+.3*cos(6.28319*line))
      +vec3(5.,2.9,1.3)*stripe(h-2.388,.014,soft);
    return mix(wall,drum,(1.-smoothstep(-.6,.25,beside))*step(B,0.));
  }
  void main(){
    vec3 Q=X+vec3(0.,0.,9.6);
    float r=length(Q.xz),h=Q.y;
    vec2 e=Q.xz/max(.01,r);
    float a=atan(e.x,e.y);
    float line=a*8.276057;
    vec3 V=normalize(toLocal*(cameraPosition-P)),N=normalize(n);
    vec3 C=base;
    float az=dot(e,vec2(-.754,.657));
    vec3 sky=vec3(.54,.77,1.),lamp=vec3(1.,.52,.21);
    float col=floor(line+.5);
    float localX=(line-col)*6.2831853/52.*r;
    float side=fract(.25*line+.5)-.5;
    float dial=length(vec2(localX,h-1.42));
    float spot=.2+.8*pow(max(0.,.5+.5*cos(a*4.)),3.);
    float lit=low(abs(a),0.,.205);
    float turn=low(line,currentSlot,.64);
    float focus=low(line,selected,.63);
    // How loudly this tape is speaking. The dial, its lamp and the floor in
    // front of it brighten with the recording itself.
    float voice=glow[int(mod(col+76.,52.))]*low(line,col,.37);
    vec3 U=abs(N.y)>.73?vec3(1,0,0):normalize(vec3(N.z,0,-N.x));
    vec3 W=cross(U,N);
    vec2 uv=vec2(dot(X,U),dot(X,W));
    vec3 rough=texture2D(arm,uv/.49).rgb;
    vec3 tex=texture2D(scan,uv/.87).rgb;
    vec3 bump=texture2D(normals,uv/.49).rgb*2.-1.;
    float patina=clamp(.54+7.4*(tex.r-.065)+.55*(rough.g-.63),0.,1.);
    float grain=texture2D(arm,uv/.183).g-.66;
    float polish=grade==1.?.87:grade==2.?.57:.14;
    float gloss=clamp(1.24-rough.g+.69*grain,.08,.98);
    // No edge is a knife. Its last three millimetres turn towards the next face,
    // and there the paint has gone.
    float edge=9.,narrow=1.,rub=0.,lath=1.;
    if(sort==1.||sort==2.){
      vec3 away=cross(along,up),beyond;
      if(sort==1.){
        vec3 own=step(.75,abs(vec3(dot(N,along),dot(N,up),dot(N,away))));
        vec3 gap=.5*span-abs(seat)+9.*own,wide=span+9.*own;
        edge=min(gap.x,min(gap.y,gap.z));narrow=min(wide.x,min(wide.y,wide.z));
        vec3 k=step(gap,vec3(edge+1e-6))*(step(0.,seat)*2.-1.);
        beyond=normalize(along*k.x+up*k.y+away*k.z);
        // Laths have a round front, and the light falls off towards their sides. Far
        // away they are flat, or it would dance along their edges.
        float t=clamp(2.*seat.x/span.x,-1.,1.)*own.z*step(abs(span.x-.068),.013)*step(.4,span.y)
          *(1.-smoothstep(.08,.25,fwidth(seat.x)/span.x));
        N+=.9*t*along;lath=1.-.62*t*t;
      }else if(abs(dot(N,up))>.7){
        edge=span.x-length(seat.xz);narrow=2.*span.x;
        beyond=normalize(along*seat.x+away*(seat.z+1e-6));
      }else{
        edge=.5*span.y-abs(seat.y);narrow=span.y;
        beyond=up*(step(0.,seat.y)*2.-1.);
      }
      // Further away it gets thinner than a pixel, and has to go before it flickers.
      float wide=min(.0032,.16*narrow),pixel=max(fwidth(edge),1e-5),seen=min(1.,wide/pixel)*smoothstep(.012,.05,narrow);
      rub=(1.-smoothstep(.35*wide,max(wide,1.3*pixel),edge))*seen*seen;
      N=normalize(mix(N,beyond,.62*rub));
    }
    vec3 B=normalize(N+(.55+.37*polish)*(U*bump.x+W*bump.y));
    vec3 H=reflect(-V,B);
    float rim=pow(1.-clamp(dot(V,B),0.,1.),3.);
    vec3 L=normalize(vec3(-.72,.76,.45)+vec3(e.x,0.,e.y)*.6*clamp(2.*(6.-r),-1.,1.));
    float nl=max(dot(B,L),0.);
    float light=.17+.83*max(.0,.45+.55*az);
    vec3 shine=(.025+.17*max(0.,H.y))*sky;
    float glint=pow(max(dot(H,L),0.),8.+98.*gloss);
    shine+=.94*sky*low(H.y,.64,.128)*(gloss+.07);
    shine+=.59*lamp*low(H.y,-.24,.081)*(.25+.75*gloss);
    shine+=.79*lamp*pow(max(0.,cos(atan(H.x,H.z)*13.)),33.)*low(H.y,0.,.36);
    shine+=vec3(1.,.91,.68)*glint*5.2;
    float nearCenter=1.-smoothstep(4.99,5.22,r);
    float ambient=.22+.39*spot+.38*lit;
    float castShadow=.34+.66*pow(max(0.,.5+.5*cos(13.*a-.65*h)),3.);
    vec3 localLamp=lamp*(max(turn*.7,voice*1.9)+focus*.72+lit*.38)*nearCenter;
    // The lamp along the foot of the drum is a row of tubes. It is strongest before the
    // red dial and falls to 60 percent on the way round.
    float footLamp=mix(.6,1.,bell(a*1.15))*(.90+.10*cos(6.2831853*.25*line));
    const vec3 ORANGE=vec3(.90,.19,.035);
    float lampGlow=low(h,1.83,.18)*low(localX,0.,.136);
    // The white light over the red dial. Everything else in the house is amber.
    float chosen=1.-smoothstep(.44,.60,abs(line));
    float wash=.35+.65*low(h,1.53,.48);
    // The lower line of a plate stands in the shade of the ledge.
    if(grade==3.&&h<1.131)wash=.55+.85*(1.-smoothstep(.925,1.,h));
    vec3 lightField=(sky*.17+vec3(1.,.812,.60)*(.42+.48*spot+.34*lit))*wash;
    lightField+=.22*localLamp*low(h,1.64,.3)+voice*vec3(1.,.87,.62)*.8;
    lightField*=mix(vec3(.88,.81,.72)*(1.-.17*lit),vec3(1.10,1.16,1.22),chosen);
    if(sort==4.)C=base*lightField*(.8+.35*max(0.,N.y));
    else if(grade==3.){
      // The light has a limit and not the paper, so that the ink stays dark in it.
      // A dial keeps something back for the moment when its tape speaks.
      lightField*=min(1.,mix(mix(.80,1.06,chosen),1.26,min(1.,2.*voice))/max(lightField.r,max(lightField.g,lightField.b)));
      C=texture2D(face,cell).rgb*lightField*(.88+.10*patina+.06*grain);
      if(h>1.131){
        // The ring throws a little shade on its dial, and so do the hands and
        // the nut that holds them.
        vec2 p=vec2(localX,h-1.42),q=p+vec2(-.002,.005),t=turns[int(mod(col+76.,52.))];
        float gap=min(t.x<90.?hand(q,t.x,.02,.23):1.,hand(q,t.y,.020,.096));
        C*=(1.-.5*smoothstep(.219,.247,length(p+vec2(0.,.011))))
          *(1.-.42*(1.-smoothstep(.002,.012,gap)))*(1.-.55*(1.-smoothstep(.014,.032,length(q))));
      }else C+=shine*.037;
      C*=min(1.,.97/max(C.r,max(C.g,C.b)));
    }else if(sort==3.&&h<2.3){
      // Turned brass. Hands keep its front bright between the hip and the eyes.
      // Nobody polishes what is higher, or the side that turns to the wall.
      vec4 age=worn(vec3(a*6.063,h,0.),vec3(0.,0.,1.));
      float held=clamp(.30+.95*age.x,0.,1.)*(1.-.7*smoothstep(1.53,1.68,h))*smoothstep(.1,.5,dot(N,vec3(e.x,0.,e.y)));
      vec3 M=normalize(N+.10*(1.-held)*(U*bump.x+W*bump.y)),R=reflect(-V,M);
      vec3 seen=around(Q,R,mix(.5,.10,held));
      // The faces and the plates opposite throw their light back on it.
      seen+=lightField*(1.45*pow(max(0.,dot(R,normalize(vec3(e.x,.85,e.y)))),mix(4.,13.,held))+.16);
      seen+=vec3(.9,.38,.12)*.35*pow(max(0.,dot(R,normalize(vec3(e.x,-1.1,e.y)))),6.);
      C=mix(vec3(.46,.36,.25),vec3(1.,.82,.54),held)*seen;
      C=mix(C,vec3(.30,.275,.235)*lightField*.7,smoothstep(.3,.95,N.y)*(.2+.7*age.x)*(1.-.75*held));
      C=min(C,vec3(.95));
    }else if(grade!=4.){
      vec3 direct=sky*nl*(.25+.88*castShadow)*light;
      vec3 indirect=sky*.081+lamp*.041;
      vec3 tint=base*(.48+.62*patina+.56*grain);
      // Years of use, laid round the drum and round the wall.
      bool level=abs(N.y)>.6;
      vec4 age=worn(level?Q:vec3(a*(r>6.5?9.0946:6.063)+r,h,0.),level?N:vec3(0.,N.y,1.));
      float reach=1.-smoothstep(1.7,3.2,h);
      tint*=1.32*age.x;
      tint=mix(tint,tint*2.1+.018,.6*rub*(.5+.5*reach));
      tint=mix(tint,tint*1.7+.01,.4*age.w*reach);
      tint=mix(tint,vec3(.23,.205,.17),.34*age.z+(1.-reach)*.10*age.x);
      gloss=clamp(gloss-age.y+.3*rub,.05,.98);
      float occlusion=(.65+.35*rough.x)*lath;
      float under=.09+.91*smoothstep(.02,.36,h);
      if(grade==2.){
        float contact=smoothstep(4.72,5.47,r)*(1.-.45*smoothstep(7.68,8.52,r));
        float field=low(r,6.58,1.18);
        float slit=.13+.87*pow(max(0.,.5+.5*cos(a*13.+.58*r)),5.);
        float seam=groove(sin(a*13.),.011)+groove(sin((r-5.02)*2.553),.016);
        // The ledge of the drum keeps its lamp from the floor right under it.
        float nearLamp=.36*smoothstep(5.02,5.45,r)*pow(tube(vec2(0.,1.),vec2(4.79-r,.302)),2.);
        float rimWash=smoothstep(.17,.24,abs(a))*min(1.4,2.*pow(tube(vec2(0.,1.),vec2(8.177-r,.267)),2.));
        vec3 incident=sky*(.068+.83*slit*field)*light+vec3(1.,.62,.31)*.20*rimWash;
        vec3 toeLight=lamp*nearLamp*(.30+.30*spot);
        incident+=toeLight;
        float scraped=.51+.49*gloss+.44*grain;
        C=tint*incident*contact;
        C+=((field*slit*sky*.082+toeLight+lamp*.043*rimWash)*(.28+.54*gloss)+shine*.051)*scraped;
        float brassLine=low(r,5.17,.021)+low(r,5.035,.014)+low(r,7.8,.033);
        C*=max(.13,1.-seam*.69);
        C+=lamp*brassLine*(.164+.09*gloss)*pow(.72+.28*cos(a*26.),2.);
        // A little of the lamp at the foot spills over the ring onto the floor.
        C+=ORANGE*footLamp*(.03+.40*tint)*smoothstep(4.80,5.02,r)*bell(max(0.,r-5.02)/.24);
        C+=lamp*.09*low(r,5.57,.275)*low(a,.168,.29)*gloss;
        C+=lamp*voice*(.34*low(r,5.18,.42)+.15*low(r,5.75,.62))*(.4+.6*gloss);
        C+=sky*.1*field*slit*pow(max(.0,dot(H,L)),3.);
        // Thousands of feet have polished the way past the dials. Beside it, along
        // the wall, the wax is dull.
        float lane=min(1.,low(r,6.2,.95)+.7*low(r,7.9,.9)*low(a,0.,.2));
        // No two slabs lie quite level, so a light breaks at their joints.
        vec2 slab=vec2(floor(a*4.138),floor((r-5.02)*.8126));
        vec2 off=fract(sin(vec2(dot(slab,vec2(12.99,78.23)),dot(slab,vec2(39.35,11.14))))*43758.5453)-.5;
        C*=(1.+.44*off.x)*(.60+.40*lane);
        // The wall stands on a plinth, but for the way in.
        C*=heavy(length(vec2(8.27*max(0.,.19-abs(a)),max(0.,8.19-r))));
        vec3 M=normalize(vec3(bump.x*.03+(age.x-.75)*.05+off.x*.022,1.,bump.y*.03+(age.w-.05)*.05+off.y*.022));
        float graze=pow(1.-clamp(V.y,0.,1.),4.);
        C+=mirrored(Q,reflect(-V,M))*(.07+.9*graze)*(.22+.78*lane)*(1.-.5*seam)*(.55+.6*gloss);
        C+=vec3(1.,.86,.68)*tint*.44*low(r,5.75,.8)*low(a,0.,.16);
      }else{
        float seam=abs(localX);
        if(r<5.1&&h<2.43){
          float shell=1.-smoothstep(4.752,4.774,r);
          float faceMask=smoothstep(.79,.89,h)*(1.-smoothstep(1.86,1.935,h));
          float recess=.72+.28*smoothstep(.262,.300,length(vec2(localX-.006,h-1.404)));
          float head=length(vec2(abs(localX)-.225,min(abs(h-.854),min(abs(h-1.1),abs(h-1.761)))));
          float screws=.34+.66*smoothstep(.013,.031,head);
          float seams=.45+.55*(1.-smoothstep(.256,.286,seam));
          float slots=length(vec2(max(0.,seam-.12),h-1.749));
          float trim=.42+.58*max(smoothstep(.031,.071,slots),.5*smoothstep(4.741,4.747,r));
          float border=low(h,1.861,.084)+low(h,.847,.118)+low(h,1.091,.058);
          occlusion*=mix(1.,recess*screws*seams*trim*(1.-.39*border),faceMask*shell);
          float bead=low(dial,.246,.015);
          float pin=1.-smoothstep(.051,.082,dial);
          float ferrule=bead+.91*pin;
          float brush=.72+.25*sin(dial*1856.)*max(0.,1.-fwidth(dial)*380.);
          tint*=1.-.5*ferrule*(1.-brush);
          shine+=lamp*(ferrule+low(h,.977,.091))*.67*gloss*low(abs(localX),.17,.055);
          shine+=vec3(1.,.75,.36)*bead*low(h,1.605,.034)*.6;
          direct+=lamp*.38*low(h,1.638,.36)*(.2+spot)*(.34+.66*nl);
          direct+=localLamp*(.9*lampGlow+.103);
          direct+=lamp*low(h,.33,.11)*(.23+.5*spot);
          direct+=lightField*(.22+.53*chosen)*faceMask*max(0.,dot(N.xz,e));
          if(h>1.906&&h<2.254){
            float g=fract((h-1.943)/.047+.5)-.5;
            occlusion*=.24+.76*smoothstep(-.29,.17,g);
          }
          if(h<.78)occlusion*=.3+.7*low(seam,.04,.122);
        }else if(r<5.18){
          float shade=.16+.84*smoothstep(4.574,4.864,r);
          float project=.37+.63*pow(max(0.,.5+.5*cos(line*6.283*3.-h*1.1)),2.);
          occlusion*=shade*(.51+.49*project);
          direct+=lamp*(low(h,2.45,.257)+.58*low(h,3.7,.23))*(.2+spot);
          indirect+=lamp*.13*low(h,2.97,.64);
        }else{
          float flute=.41+.59*pow(max(0.,.5+.5*cos(line*6.283*6.+h*.6)),2.);
          // The slats stand before the flutes and have none of their own.
          flute=mix(.43,.34+.45*flute,max(smoothstep(8.19,8.225,r),step(3.75,h)));
          float fade=.22+.78*smoothstep(.0,.9,h);
          float strip=low(abs(side),.123,.038);
          occlusion*=r>8.?(.13+.87*(1.-smoothstep(8.06,8.42,r)))*flute:1.;
          // The lamps that run round the room: on the cornice, at the foot of the
          // wall and on the shoulder of the drum. A fourth stands in the gap beside
          // every fourth bay, and the mullion keeps it from the next one.
          vec2 way=vec2(dot(N.xz,e),N.y);
          float by=(side-.1095)*3.96;
          direct+=vec3(1.,.64,.33)*mix(1.,.16,smoothstep(4.,5.2,h))
            *(.75*tube(way,vec2(8.079-r,3.526-h))+.75*tube(way,vec2(8.177-r,.267-h))+.4*tube(way,vec2(4.64-r,3.80-h))
            +.22*step(by,.045)*step(7.9,r)*smoothstep(.45,.7,h)*(1.-smoothstep(3.2,3.4,h))*tube(vec2(dot(N,vec3(e.y,0.,-e.x)),way.x),vec2(-by,8.21-r)));
          // The dials throw their own warm light across the walk, highest at the hip.
          direct+=vec3(1.,.70,.40)*.30*step(7.9,r)*low(h,1.45,.95)*max(0.,-way.x);
          direct+=lamp*.72*strip*smoothstep(3.9,4.5,h);
          indirect+=sky*.31*smoothstep(4.82,6.95,h);
          // Whatever carries the panes has their light on its edges.
          direct+=vec3(.50,.60,.72)*(1.6*smoothstep(6.7,7.32,h)*max(0.,.55+.45*N.y)+.8*rub*smoothstep(6.3,6.9,h));
          direct*=fade;
        }
        float metallic=.38+.47*polish;
        vec3 specColor=mix(vec3(.15),sqrt(base),metallic);
        vec3 shaded=tint*(direct+indirect)*(.5+.5*ambient);
        shaded+=shine*specColor*polish*(.038+.29*gloss+.29*rim)*(.42+.58*ambient);
        C=shaded*under*occlusion;
        // So does the ring right under that lamp, most of all along its upper edge.
        if(h<.32&&r>4.79&&r<4.9)C+=ORANGE*footLamp*.24*(.35+.65*smoothstep(.215,.279,h));
        C+=localLamp*lampGlow*.19;
        C+=lamp*(low(h,2.4,.094)+low(h,3.79,.127))*.052*nearCenter;
        if(r<5.1&&abs(a)<.187&&h>2.413&&h<3.47){
          float spindle=length(vec2(abs(X.x)-.386,h-3.067));
          float coil=1.-smoothstep(.284,.338,spindle);
          float wound=.8+.17*sin(spindle*1540.)*max(.0,1.-fwidth(spindle)*312.);
          float mount=low(spindle,.351,.038);
          C*=1.-.7*mount*(1.-smoothstep(4.79,4.847,r));
          C*=mix(1.,wound,coil);
          C+=.16*lamp*low(h,3.43,.21)*smoothstep(4.786,4.93,r);
          C+=.15*sky*gloss*low(spindle,.327,.017);
        }
        if(h>1.13&&h<1.698&&r>4.774&&r<4.91){
          float screw=abs(atan(localX,h-1.42));
          float knurl=pow(max(0.,.5+.5*cos(48.*screw)),2.);
          float ring=low(dial,.047,.008)+low(dial,.062,.008);
          C+=lamp*gloss*ring*(.076+.21*knurl);
          C+=sky*gloss*low(dial,.25,.009)*(.14+.32*nl);
        }
      }
      if(flatMode>.5)C=base*.75;
    }else if(h>7.)C=pane(Q,-V,r,line);
    else{
      float k=(.49+.84*spot)*(.49+.51*lit);
      // A lamp is brighter than paper, a small red one less.
      C*=1.76*k*(C.g<.3?1.6:2.6);
      // The lamps of the house are amber and settled. Only the red dial and the
      // way out have them at their full. The lamp of a dial still has something
      // to add when its tape speaks.
      float white=low(line,0.,1.35)*step(r,5.3)*step(abs(h-2.35),.06)+step(8.2,r)*step(abs(line),2.)*step(abs(h-2.4),.9)
        +.6*step(abs(line),.6)*step(r,4.8)*step(abs(h-1.368),.52);
      if(abs(h-2.388)<.03)C=mix(C,vec3(1.8,1.49,1.14),white);
      float full=abs(h-1.839)<.03?1.2+.6*min(1.,2.*voice):mix(.82,1.8,min(1.,white));
      if(abs(h-.302)<.03&&r<5.)full*=footLamp;
      C*=min(1.,full/max(C.r,max(C.g,C.b)));
    }
    float dist=distance(cameraPosition,P);
    vec3 haze=vec3(.125,.19,.25);
    float fog=1.-exp(-.008*dist);
    gl_FragColor=vec4(mix(C,haze,fog),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`


function hall(T,root,channels,maps,simplified){
  const atlas=engrave(T,channels),caption=names(T,channels)
  const casting=new RoundedBoxGeometry(1,1,1,1,.055)
  const cube=new T.BoxGeometry(),band=new T.CylinderGeometry(1,1,1,128)
  const spindle=new T.CylinderGeometry(1,1,1,32)
  const nut=new T.CylinderGeometry(1,1,1,6)
  const bead=bezel(T),pointer=blade(T)
  const ring=new T.TorusGeometry(1,.006,4,144)
  const badge=new T.CircleGeometry(1,64),plane=new T.PlaneGeometry()
  for(const [k,...list] of [[1,cube,casting],[2,band,spindle],[3,bead],[4,pointer]])for(const g of list){
    g.setAttribute('kind',new T.BufferAttribute(new Float32Array(g.attributes.position.count).fill(k),1))
  }
  const groups=new Map(),materials=new Map(),probe=new T.Object3D()
  const localOrientation=new T.Matrix3(),active={value:99},selectedSlot={value:99},level={value:new Float32Array(N)},turns={value:new Float32Array(2*N)}
  const bronze=0xa77344,alloy=0xc6af8a,iron=0x243239,gun=0x4b5451,velvet=0x131c21
  const mineral=0x455960,screw=0x85735a,enamel=0x366963,ivory=0xddd2b8,silk=0xffead1,orange=0xf86a27,amber=0xffc68c
  function material(mode){
    if(!materials.has(mode)){
      const uniforms={
        scan:{value:maps.diff},normals:{value:maps.nor_gl},arm:{value:maps.arm},
        grade:{value:typeof mode==='string'?3:mode},face:{value:mode==='clock'?atlas:caption},
        toLocal:{value:localOrientation},currentSlot:active,selected:selectedSlot,glow:level,flatMode:{value:Number(simplified)},
        turns,patinaMap:{value:patina()},alone:{value:0}
      }
      materials.set(mode,new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,uniforms}))
    }
    return materials.get(mode)
  }
  function transform(a,r,y,x,w,h,d,rx=0,rz=0){
    probe.position.set(r*Math.sin(a)+x*Math.cos(a),y,Z+r*Math.cos(a)-x*Math.sin(a))
    probe.scale.set(w,h,d)
    probe.rotation.set(rx,a,rz,'YXZ')
    probe.updateMatrix()
    return probe.matrix
  }
  function add(geo,mode,colour,...args){
    const id=geo.id+' '+mode
    if(!groups.has(id))groups.set(id,{geo,mode,list:[]})
    groups.get(id).list.push([transform(...args).clone(),new T.Color(colour)])
  }
  const box=(c,...args)=>add(cube,0,c,...args)
  const brass=(c,...args)=>add(cube,1,c,...args)
  const lit=(c,...args)=>add(cube,4,c,...args)
  const arch=(c,...args)=>add(casting,1,c,...args)
  const flange=(r,y,d,c,m=1)=>add(band,m,c,0,0,y,0,r,d,r)
  const fillet=(r,y,c,m=1)=>add(ring,m,c,0,0,y,0,r,r,r,Math.PI/2)

  // Flush connections at the entrance. The spun terrazzo field ends under the iron.
  add(band,2,0x998a75,0,0,-.071,0,8.52,.14,8.52)
  add(cube,2,0xb3a48b,0,8.81,-.061,0,3.2,.122,1.59)
  for(const side of [-1,1]){
    box(iron,0,8.86,1.6,side*1.68,.16,3.2,1.48)
    brass(bronze,0,8.85,1.19,side*1.548,.075,.058,1.5)
    for(let k=0;k<6;k++){
      brass(gun,0,8.23+.232*k,1.6,side*1.57,.067,3.2,.095)
      lit(silk,0,8.25+.232*k,2.37,side*1.533,.012,1.47,.018)
    }
  }
  box(iron,0,8.89,3.31,0,3.42,.22,1.48)
  for(const r of [5.025,5.16,7.77])fillet(r,-.022,bronze)
  flange(8.65,7.51,.16,0xd4ebed,4)
  flange(4.54,7.40,.07,gun)
  // Seat the rings in the soffit. Each torus has a tube radius of .006 r.
  for(const r of [4.8,6.93,8.3])fillet(r,7.43-r*.003,iron)
  // A compression ring, suspended panes and staggered absorbers over the annulus.
  for(let i=0;i<N;i++){
    const a=angle(i),column=i%4===0,door=Math.abs(i-24)<=1
    const width=1.03,face=door?5.42:3.84
    box(mineral,a,8.5,face,0,width+.015,door?4.42:7.7,.22)
    box(iron,a,8.38,face,.496,.1,door?4.42:7.7,.22)
    if(!door){
      arch(iron,a,8.31,.24,0,1.03,.48,.24)
      brass(bronze,a,8.18,.44,0,1.025,.029,.033)
      lit(amber,a,8.186,.267,0,1.021,.016,.018)
      arch(column?bronze:gun,a,8.318,1.98,0,.946,2.94,.098)
      box(column?enamel:iron,a,8.254,1.96,0,.89,2.795,.057)
      if(!simplified)for(let j=0;j<6;j++){
        const y=1.8+.55*Math.cos(a*3+j*.36)
        const x=(j-2.5)*.145
        brass(column?alloy:0xa16a45,a,8.208,y+.26,x,.062,2.02,.181,.032)
        box(iron,a,8.18,y-1.004+.26,x,.074,.093,.119)
      }
      if(column){
        // Keep the mullion clear of the visitor's 7.94 m outer limit. Its lamp
        // stands in the gap beside it.
        lit(amber,a,8.215,1.94,.434,.020,2.79,.03)
        box(velvet,a,8.18,1.96,.498,.07,3.82,.24)
      }
    }
    box(iron,a,8.289,3.6,0,1.027,.23,.373)
    arch(column?ivory:mineral,a,8.145,5.14,0,.919,2.70,.21,-.112)
    // Each inclined panel bears on the cornice and ties back to the wall.
    box(iron,a,8.235,6.32,0,.49,.116,.36)
    for(const j of [-1,1]){
      if(!simplified)brass(iron,a,8.003,5.33,j*.392,.063,2.81,.14,-.112)
      brass(bronze,a,8.18,3.938,j*.285,.1,.51,.12,-.112)
    }
    lit(amber,a,8.092,3.526,0,.985,.018,.026)
    brass(gun,a,6.44,7.13,0,.068,.39,4.08,.126)
    brass(iron,a,6.44,6.947,0,.145,.056,4.08,.126)
    const depth=5.56+.56*Math.sin(a*3+.68)
    if(!simplified)for(const r of [5.41,6.91]){
      const foot=depth+.115-(r-6.14)*Math.tan(.21)
      const top=7.22-(r-6.44)*Math.tan(.126)
      brass(bronze,a,r,(foot+top)*.5,0,.017,top-foot,.017)
      brass(gun,a,r,foot+.036,0,.058,.071,.082)
    }
    arch(i%3===0?0xb3774b:0xf5d7a4,a,6.14,depth,0,.592,.152,1.95,.21)
    box(iron,a,6.14,depth+.087,0,.316,.12,2.04,.21)
  }

  // The stacked reel has continuous flanges. Its 52 individual mechanisms
  // carry every observation, including explicitly empty supports.
  flange(4.70,.145,.29,iron)
  flange(4.815,.244,.067,bronze)
  // A lip over the lamp at the foot leaves one clean line of it.
  flange(4.774,.302,.03,orange,4)
  flange(4.757,.38,.124,iron)
  flange(4.545,1.86,3.19,velvet)
  flange(4.802,.61,.34,gun)
  flange(4.84,.805,.076,alloy)
  flange(4.752,2.196,.055,bronze)
  flange(4.856,2.295,.14,iron)
  flange(4.824,2.388,.032,amber,4)
  flange(4.405,4.29,3.15,iron)
  flange(4.654,3.58,.207,gun)
  flange(4.74,3.7,.047,alloy)
  flange(4.632,3.782,.03,amber,4)
  flange(4.57,5.93,.165,mineral)
  flange(4.35,6.14,.24,iron)
  flange(4.31,6.275,.03,amber,4)

  const targets=[],glass=[]
  for(let i=0;i<N;i++){
    const a=angle(i),row=channels[i],live=!!row.clips.length,center=i===24
    const coverage=row.marks.reduce((s,n)=>s+Number(n!==0),0)/240
    const count=row.hits.filter(x=>x!==null).length
    const r=4.663,coat=center?0xaf4025:live?enamel:gun
    arch(coat,a,r,1.366,0,.544,1.066,.151)
    brass(iron,a,4.745,.977,0,.512,.193,.025)
    arch(bronze,a,4.77,.977,0,.496,.167,.027)
    add(plane,'code',0xffffff,a,4.787,.977,0,.466,.12,1)
    const disc=(geo,colour,y,x,radius,z,thickness,m=1)=>add(geo,m,colour,a,z,y,x,radius,thickness,radius,Math.PI/2)
    disc(spindle,iron,H,0,.271,4.711,.112)
    disc(spindle,live?bronze:gun,H,0,.256,4.76,.036)
    add(badge,'clock',0xffffff,a,4.782,H,0,.247,.247,1)
    disc(bead,bronze,H,0,.272,4.769,.272)
    glass.push(transform(a,4.784,H,0,1,1,1,Math.PI/2).clone())
    disc(nut,iron,H,0,.019,4.789,.012)
    disc(nut,bronze,H,0,.010,4.7955,.006)
    if(!simplified){
      for(const x of [-.225,.225])for(const y of [1.774,1.113,.866]){
        disc(nut,screw,y,x,.016,4.742,.022)
        disc(nut,iron,y,x,.007,4.754,.007)
      }
      // The slats of a vent have the paint of their plate.
      for(let j=0;j<7;j++)brass(coat,a,4.731,1.76,(j-3)*.042,.018,.078,.042,.21)
      for(const x of [-.172,.172]){
        brass(iron,a,4.772,.555,x,.042,.39,.12)
        disc(nut,bronze,.54,x,.036,4.828,.047)
      }
    }
    box(iron,a,4.833,.57,0,.582,.264,.098)
    box(iron,a,4.787,2.038,0,.581,.299,.154)
    brass(bronze,a,4.871,2.19,0,.589,.013,.045)
    brass(alloy,a,4.871,1.889,0,.589,.015,.045)
    // Continuous trim and a closed slot under each desk. The old lip sits
    // behind the slate. Other desks keep their silent shutters.
    box(gun,a,4.804,.871,0,.493,.085,.111)
    brass(bronze,a,4.855,.871,0,.474,.079,.021)
    box(velvet,a,4.865,.871,0,.453,.068,.009)
    if(i===22||(i>=26&&i<=32)){
      for(const side of [-1,1]){
        const off=side*.131
        brass(bronze,a,4.862,2.044,off,.224,.212,.032)
        box(iron,a,4.879,2.046,off,.196,.202,.012)
        for(const j of [-1,1])disc(nut,alloy,2.041,off+j*.109,.008,4.889,.014)
      }
    }else if(i===23||i===25){
      const side=Math.sign(i-24)
      brass(bronze,a,4.883,2.038,side*.242,.048,.283,.039)
      brass(gun,a,4.906,2.039,side*.241,.026,.154,.023)
      for(const y of [1.941,2.134])disc(nut,alloy,y,side*.241,.011,4.906,.029)
      for(const y of [1.973,2.105])brass(alloy,a,4.911,y,side*.224,.062,.012,.035)
    }
    const step=arcs[i]
    const edge=step===0?0x983a1c:Math.abs(step)===26?gun:step>0?0x427472:bronze
    brass(edge,a,4.861,2.252,0,.579,.110,.05)
    box(velvet,a,4.888,2.252,0,.480,.108,.009)
    for(const x of [-.258,.258])disc(nut,alloy,2.252,x,.013,4.89,.016)
    // The surviving eleven bays belong exclusively to the page and prints.
    if(i<22||i>32){
      box(iron,a,4.866,2.038,0,.462,.229,.019)
      brass(edge,a,4.876,2.148,0,.464,.013,.032)
      brass(bronze,a,4.876,1.928,0,.464,.012,.031)
    }
    if(i<22||i>32)for(const side of [-1,1]){
      brass(gun,a,4.867,2.04,side*.257,.031,.238,.036)
      for(const y of [1.958,2.121])disc(nut,alloy,y,side*.257,.009,4.889,.016)
    }
    for(let j=0;j<5;j++)if(row.hits[j]!==null){
      const right=i+1<N&&channels[i+1].hits[j]!==null
      const left=i>0&&channels[i-1].hits[j]!==null
      const x=((right?1:0)-(left?1:0))*.086
      const width=.232+(right?.172:0)+(left?.172:0)
      brass(j%2?alloy:bronze,a,4.891,.476+.047*j,x,width,.026,.04)
    }
    const height=1.09+coverage*.87
    if(Math.abs(i-24)>1||simplified){
      arch(0xccac7c,a,4.538,2.96,0,.523,1.03,.202)
      box(velvet,a,4.644,2.96,0,.455,.974,.066)
      // A rising stack of angled fins expresses how much sampled time survives.
      for(let j=0;j<3;j++){
        const x=(j-1)*.162
        const l=.58+coverage*.33+.07*Math.cos(a*3+j)
        arch(0xb47d4d,a,4.722,2.983,x,.076,l,.257,.09)
        if(!simplified)brass(bronze,a,4.856,2.94,x,.012,l,.028,.09)
      }
    }
    box(i%2?0x813e2a:0x99583d,a,4.46,4.91,0,.546,2.05,.173)
    arch(alloy,a,4.614,4.92,0,.425,height,.228,-.21)
    box(iron,a,4.81,4.924,0,.25,height-.09,.189,-.21)
    for(let j=0;j<count;j++)brass(bronze,a,4.958+(j-2)*.047,4.981-(j-2)*.201,0,.277,.061,.215,-.21)
    if(center){
      arch(gun,a,4.910,2.352,0,.516,.034,.172)
      lit(silk,a,4.934,2.331,0,.470,.010,.090)
      for(const x of [-.251,.251])lit(0xffad61,a,4.75,1.368,x,.014,1.024,.022)
    }
    targets.push({x:Math.sin(a)*R,y:H,z:Z+Math.cos(a)*R,s:Math.sin(a),c:Math.cos(a)})
  }

  // Two connected take-up reels over the first spindle. The running
  // band is deliberately distinct from the five measured adjacency rails.
  const drive=new T.InstancedMesh(casting,material(1),12)
  if(!simplified){
    root.add(drive)
    arch(iron,0,4.62,2.957,0,1.674,1.079,.178)
    arch(bronze,0,4.706,2.957,0,1.603,1.037,.068)
    arch(0x242e30,0,4.734,2.957,0,1.581,1.008,.065)
    arch(gun,0,4.768,3.064,0,1.498,.737,.057)
    for(const s of [-1,1]){
      const c=s*.386
      const wheel=(colour,x,y,r,z,d)=>add(spindle,1,colour,0,z,y,x,r,d,r,Math.PI/2)
      const lip=(colour,x,y,r,z)=>add(bead,1,colour,0,z-.04*r,y,x,1.05*r,1.05*r,1.05*r,Math.PI/2)
      wheel(velvet,c,3.067,.351,4.80,.082)
      wheel(bronze,c,3.067,.338,4.836,.047)
      wheel(0x130f09,c,3.067,.318,4.866,.061)
      wheel(0x703826,c,3.067,s<0?.295:.187,4.898,.037)
      lip(alloy,c,3.067,.334,4.92)
      lip(bronze,c,3.067,.306,4.913)
      wheel(gun,c,3.067,.109,4.911,.091)
      wheel(alloy,c,3.067,.074,4.963,.039)
      wheel(0x482d1c,c,3.067,.052,4.99,.042)
      add(nut,1,bronze,0,5.011,3.067,c,.026,.019,.026,Math.PI/2)
      for(let j=0;j<6;j++)drive.setColorAt(j+(s>0?6:0),new T.Color(j===1?0xa45126:alloy))
      // Tangent spans wrap into the head assembly.
      const tip=s*(s<0?.681:.573)
      brass(0x532315,0,4.895,2.855,tip,.012,.424,.034)
      wheel(gun,tip-s*.054,2.633,.058,4.903,.088)
      wheel(bronze,tip-s*.054,2.633,.028,4.966,.057)
      brass(0x5f321c,0,4.899,2.58,tip*.5,Math.abs(tip),.016,.061)
      wheel(iron,s*.247,2.605,.081,4.835,.129)
      lip(bronze,s*.247,2.605,.075,4.913)
      wheel(alloy,s*.247,2.605,.039,4.938,.053)
      for(const y of [2.506,3.392])add(nut,1,bronze,0,4.794,y,s*.745,.019,.029,.019,Math.PI/2)
    }
    arch(iron,0,4.851,2.561,0,.31,.182,.172)
    arch(bronze,0,4.948,2.554,0,.27,.091,.05)
    lit(silk,0,4.973,2.57,0,.165,.015,.011)
    lit(amber,0,4.803,3.469,0,1.417,.016,.05)
    arch(iron,0,4.836,3.51,0,1.647,.073,.336)
  }

  for(const {geo,mode,list} of groups.values()){
    const mesh=new T.InstancedMesh(geo,material(mode),list.length)
    for(const [i,[m,color]] of list.entries()){
      mesh.setMatrixAt(i,m);mesh.setColorAt(i,color)
    }
    if(mode===2)mesh.onBeforeRender=unaided(mesh.material.uniforms)
    // What stands in front is drawn first, so that nobody has to shade what it
    // hides: the faces, the castings round them and the drum. Then the room.
    mesh.renderOrder=typeof mode==='string'?-3:mode!==1?0:geo===bead||geo===casting?-2:geo.type==='CylinderGeometry'?-1:0
    root.add(mesh)
  }
  const crystal=crystals(T,patina(),localOrientation)
  const covers=new T.InstancedMesh(crystal.geometry,crystal.material,N)
  covers.name='Dial glass'
  glass.forEach((m,i)=>covers.setMatrixAt(i,m))
  // A red hand for the second and a dark one for the level, on every dial. They
  // lie so close to the face that they need no room under the glass.
  const hands=new T.InstancedMesh(pointer,material(1),2*N)
  hands.name='Dial hands'
  const bulbs=new T.InstancedMesh(casting,material(4),N)
  bulbs.name='Channel lamps'
  for(let i=0;i<N;i++){
    hands.setColorAt(i,new T.Color(0xbd2c0e));hands.setColorAt(i+N,new T.Color(0x1d2326))
    bulbs.setMatrixAt(i,transform(angle(i),4.776,1.839,0,.165,.026,.048))
  }
  root.add(hands,bulbs,covers)
  // Every hand waits at the second where its own tape holds the sentence.
  const rest=channels.map((row,i)=>held(i)?.from??row.clips[0]?.start??0),paint=new T.Color(),warm=new T.Color(0xff5a16)
  let rolling=.3
  function dial(where,time,selected,glow,turning,calm=true){
    rolling+=turning
    active.value=where<0?99:Math.atan2(Math.sin(angle(where)),Math.cos(angle(where)))*N/tau
    selectedSlot.value=selected<0?99:Math.atan2(Math.sin(angle(selected)),Math.cos(angle(selected)))*N/tau
    level.value.set(glow)
    if(!simplified){
      for(let k=0;k<12;k++){
        const side=k<6?-1:1
        const u=(k%6)*tau/6+rolling*(k<6?.86:1.36)
        drive.setMatrixAt(k,transform(0,4.917,3.067+.212*Math.cos(u),side*.386+.212*Math.sin(u),.074,.237,.037,0,-u))
      }
      drive.instanceMatrix.needsUpdate=true
    }
    for(let i=0;i<N;i++){
      const {marks,clips}=channels[i],second=time(i,rest[i]),angleRad=second*tau/60
      const slope=swing(marks,second,rest[i],calm)
      hands.setMatrixAt(i,transform(angle(i),4.7885,H+.105*Math.cos(angleRad),.105*Math.sin(angleRad),
          .010,clips.length?.2505:.0001,.003,0,-angleRad))
      hands.setMatrixAt(i+N,transform(angle(i),4.785,H+.038*Math.cos(slope),.038*Math.sin(slope),.0105,.116,.003,0,-slope))
      turns.value[2*i]=clips.length?angleRad:99;turns.value[2*i+1]=slope
      paint.setHex(selected===i?0xffedbf:i===24?0xff852e:0x402417).lerp(warm,Math.min(1,glow[i]*1.25))
      bulbs.setColorAt(i,paint)
    }
    hands.instanceMatrix.needsUpdate=true
    bulbs.instanceColor.needsUpdate=true
  }
  dial(-1,(i,at)=>at,-1,new Float32Array(N),0)
  hands.computeBoundingSphere();hands.boundingSphere.radius+=.33
  function orient(){localOrientation.setFromMatrix4(root.matrixWorld).transpose()}
  function destroy(){
    for(const g of [cube,band,spindle,bead,ring,nut,badge,casting,plane,pointer,crystal.geometry])g.dispose()
    for(const m of [...materials.values(),crystal.material])m.dispose()
    for(const mesh of root.children)mesh.dispose()
    if(simplified)drive.dispose()
    atlas.dispose();caption.dispose()
    root.clear()
  }
  return {dial,targets,orient,destroy}
}


// One station for each of the 52 physical dial centres. Work in the
// unrotated hall. The lane says how close the visitor stands to the drum.
export function station(x,z,previous){
  const prior=previous?.step?previous:null
  const near=lane(Math.hypot(x,z-Z),prior?.lane??null)
  if(!near)return null
  const pitch=tau/N
  const azimuth=Math.atan2(x,z-Z)
  let index=(Math.round(azimuth/pitch)+24+N)%N
  if(Number.isInteger(prior?.index)&&prior.index>=0&&prior.index<N){
    const delta=azimuth-angle(prior.index)
    // Hold a departing dial for a further ~55 mm at walking distance.
    if(Math.abs(Math.atan2(Math.sin(delta),Math.cos(delta)))<pitch*.58)index=prior.index
  }
  const a=angle(index)
  const distance=Math.hypot(x-R*Math.sin(a),z-Z-R*Math.cos(a))
  return {step:true,index,distance,lane:near,archive:near==='near'}
}

// Walking straight up to the drum must not skip the sentence. The tape log at
// its edge opens for somebody who leans in after this dial has said it, or who
// stays until it has said its three rounds. Then it is open from dial to dial.
export function opens(open,inside,seat,stats){
  if(seat?.lane!=='near')return false
  const w=held(seat.index),here=stats.index===seat.index
  return open||!w||w.silent||here&&(stats.resting||stats.passes>0&&!inside)
}

// The cut under the head. The sentence begins up to .43 s before some tapes have
// sound, and their tab must not say for that moment that there is no sample.
export const cut=(clips,t,ahead=0)=>clips.find(c=>c.start<=t+ahead&&c.end>t)??null

async function metal(T){
  const maps={},loader=new T.TextureLoader()
  await Promise.all(['diff','nor_gl','arm'].map(async key=>{
    const t=await loader.loadAsync(new URL('metal_plate_02/'+key+'_1k.jpg',here).href)
    t.wrapS=t.wrapT=T.RepeatWrapping
    if(key==='diff')t.colorSpace=T.SRGBColorSpace
    t.anisotropy=4
    maps[key]=t
  }))
  return maps
}

export async function firststep(T,{reduced=false,notify=()=>null,surfaces=null,simplified=false}={}){
  const [bytes,maps,paper]=await Promise.all([checked('firststep.json',expected),surfaces?.metal??metal(T),loadPage(T,checked)])
  const {channels}=JSON.parse(new TextDecoder().decode(bytes))
  const root=new T.Group()
  root.name='109 h 24 m'
  const {dial,targets,orient,destroy}=hall(T,root,channels,maps,simplified)
  const folio=press(T,root,channels,paper)
  const frame=adapter(T,root)
  const stats={channels:N,available:46,hits:0,focus:null,reduced:!!reduced}
  const sound=choir({rows:channels,targets,stats,
    read:(c,signal)=>checked('/loops/media/'+c.id,c.sha256,signal),
    open:()=>notify({type:'play',step:true,id:'sentence'})})
  const position=new T.Vector3(),axis=new T.Vector3(),xAxis=new T.Vector3()
  const foot=new T.Vector3(),glow=new Float32Array(N)
  let active=false,focused=-1,seat=null,lit=true,last='',gone=false,log=false,inner=false
  // One exhibit from the inner lane out to the door. Which dial speaks changes
  // underneath it, so a step sideways never stops the sentence.
  function approach(camera,previous){
    if(gone)return null
    frame.point(camera.getWorldPosition(foot))
    const hit=station(foot.x,foot.z,previous)
    return hit&&!(hit.archive&&log)?{...hit,id:'sentence',zone:'sentence'}:null
  }
  function pick(raycaster){
    if(gone)return null
    const local=frame.ray(raycaster.ray),{origin:o,direction:d}=local
    if(o.z>0&&Math.abs(o.x)>1.6&&d.z>=0)return null
    const far=raycaster.far??Infinity,near=raycaster.near??0
    let best=null
    function block(t){
      if(t>=near&&t<=(best?.distance??far))best={id:null,step:true,distance:t}
    }
    if(d.z!==0&&o.z>0){
      const t=-o.z/d.z
      if(t>=0&&(Math.abs(o.x+d.x*t)>1.6||o.y+d.y*t>3.2))block(t)
    }
    const sheet=folio.pick(local,near,best?.distance??far)
    if(sheet)best=sheet
    if(d.z<-.00001&&!simplified){
      const t=(Z+4.958-o.z)/d.z
      if(t>=near&&t<=(best?.distance??far)){
        const x=o.x+t*d.x,y=o.y+t*d.y
        if(Math.hypot(Math.abs(x)-.386,y-3.067)<=.342){
          best={id:channels[24].code,distance:t,step:true,index:24,reel:x<0?'feed':'takeup'}
        }
      }
    }
    for(const [i,q] of targets.entries()){
      const dot=d.x*q.s+d.z*q.c
      if(dot>-.00001)continue
      const t=((q.x-o.x)*q.s+(q.z-o.z)*q.c)/dot
      if(t<near||t>(best?.distance??far))continue
      const y=o.y+t*d.y-H,x=(o.x+t*d.x-q.x)*q.c-(o.z+t*d.z-q.z)*q.s
      if(Math.abs(x)>.297||y< -H||y>4.85)continue
      const radial=Math.hypot(x,y),row=channels[i]
      if(!row.clips.length||radial>.27&&!(Math.abs(x)<.247&&y<-.329&&y>-.526)){
        block(t)
        continue
      }
      best={id:row.code,distance:t,step:true,index:i}
    }
    return best
  }
  function focus(hit){
    focused=hit?.tapeKey==='archive'?hit.index:-1
    stats.focus=channels[focused]?.code??null
  }
  function stop(){
    if(!sound.engaged)return
    sound.stop();sound.report()
    notify({type:'stop',step:true,id:'sentence'})
  }
  function hand(i,rest){
    const t=sound.at()
    if(t===null)return rest
    if(stats.mode==='all')return held(i)?.silent===false?clamp(t,rest,rest+span):rest
    return i===(stats.mode==='tape'?24:stats.index)?t:rest
  }
  function update(dt,camera){
    if(gone)return
    camera.getWorldPosition(position)
    xAxis.setFromMatrixColumn(camera.matrixWorld,0)
    axis.copy(position).add(xAxis)
    frame.point(position)
    frame.point(axis).sub(position).normalize()
    orient()
    if(position.z<-.1)active=true
    if(active&&position.z>2.55){
      active=false;stop();focus(null)
    }
    seat=position.z<0?station(position.x,position.z,seat):null
    log=opens(log,inner,seat,stats);inner=seat?.lane==='near'
    sound.stand(inner&&!log?'hold':seat?.lane??null,seat?.index??null)
    sound.update(position,axis);sound.report()
    const t=sound.at(),index=stats.mode==='tape'?24:stats.mode==='hold'?stats.index:-1
    folio.update(index<0||t===null?[]:[{index,code:channels[index].code,primary:true,
      clip:cut(channels[index].clips,t,stats.mode==='hold'?.45:0)}],stats)
    // Still dials cost nothing. One more pass after the last change puts
    // every hand and lamp back.
    const bright=sound.glow(glow,stats.reduced),chosen=stats.mode==='hold'?stats.index:focused
    const key=index+'/'+chosen
    if(!bright&&t===null&&!lit&&key===last)return
    lit=bright||t!==null;last=key
    dial(index,hand,chosen,glow,stats.playing&&!stats.reduced?dt:0,stats.reduced)
  }
  function use(hit){
    if(gone||!hit?.step)return false
    stats.hits++
    return sound.engage()
  }
  return {root,page:folio.page,approach,loadContactSheet:folio.mount,update,constrain:frame.constrain,pick,focus,use,stats,
    localDesks(){
      return channels.map((r,i)=>{
        const {x,y,z}=targets[i]
        return {r,p:new T.Vector3(x,y,z).applyMatrix4(root.matrixWorld).toArray()}
      })
    },
    // Seconds into the minute on the tape that is speaking, or null.
    seconds:sound.at,again:sound.again,wait:sound.wait,tape:sound.tape,rest:sound.rest,
    get seat(){return seat},
    // True once the tape log may open at the drum’s edge.
    get log(){return log},
    setReduced(v){stats.reduced=!!v},setDry:sound.setDry,stop,
    dispose(){
      if(gone)return
      gone=true;sound.dispose();folio.dispose();destroy();root.removeFromParent()
      if(!surfaces?.metal)for(const t of Object.values(maps))t.dispose()
    }}
}
