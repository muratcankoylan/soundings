// What use has left on this room, and where. Every mark has a cause: feet, hands,
// shoes against a board, a cloth that does not reach. Nothing of it can get onto
// what is written, drawn or printed, because that has materials of its own.
import {wear} from './patina.js'
import {bays,board,grip,lining,lit,plates,sheets,strip} from './descent-fittings.js'

const f=n=>n.toFixed(4)
export const traces=wear+`
  // How far a place is from a joint that comes back every so many metres.
  float joint(float at,float every){return abs(fract(at/every+.5)-.5)*every;}
  // Dirt beside a line, spread out and paler where a pixel covers more than the line.
  float dirt(float away,float pixel){float k=62./(1.+45.*pixel);return exp(-away*k)*k/62.;}
  // x where feet go, y where hands rest, z where shoes knock, w what nobody reaches.
  vec4 causes(vec3 P,vec3 n,float mottled){
    float side=abs(P.x),deep=-P.z;
    float row=smoothstep(2.4,2.9,deep)*(1.-smoothstep(22.7,23.2,deep));
    // People come through the middle of the door and spread out to the tapes.
    float lane=mix(.62,.96,smoothstep(.3,3.4,deep))-.40*(mottled-.75);
    float feet=(1.-smoothstep(lane-.26,lane+.14,side))*smoothstep(.5,.95,n.y)*step(P.y,.02);
    float hands=row*smoothstep(${f(grip.rail-.02)},${f(grip.rail+.03)},P.y)*(1.-smoothstep(${f(grip.high+.02)},${f(grip.high+.12)},P.y))*(1.-smoothstep(1.52,1.60,side));
    float shoes=(1.-smoothstep(.14,.46,P.y))*(1.-smoothstep(.3,.8,n.y))*(1.-smoothstep(1.6,1.9,side)*(1.-smoothstep(23.5,24.5,deep)));
    float idle=max(max(smoothstep(1.66,1.95,P.y),smoothstep(1.75,2.25,side)),smoothstep(25.2,26.3,deep));
    return vec4(feet,hands,shoes,idle);
  }
  // How far the hands of the visitors have rubbed the four edges at hip height.
  float held(vec2 at){
    vec4 h=vec4(${[grip.high,grip.low,grip.top,grip.rail].map(f)})-at.y;
    vec4 x=vec4(vec2(${f(grip.x)}),vec2(${f(grip.x+.022)}))-at.x,d=h*h+x*x;
    return sqrt(min(min(d.x,d.y),min(d.z,d.w)));
  }
  // The light behind the nose of the kerb falls on the first hand's breadth of floor.
  float kerb(vec3 P,vec3 n){
    vec2 q=vec2(${f(strip.x)}-abs(P.x),${f(strip.y)}-P.y);float d=length(q),deep=-P.z;
    return step(P.y,${f(strip.y+.006)})*step(abs(P.x),${f(strip.x+.02)})*smoothstep(${f(strip.from)},${f(strip.from+.25)},deep)*(1.-smoothstep(${f(strip.to-.25)},${f(strip.to)},deep))
      *(q.x>0.?smoothstep(.42,1.1,q.y/q.x):1.)*max(0.,dot(n,vec3(sign(P.x)*q.x,q.y,0.))/max(d,.004))/(d+.03);
  }
  // White enamel round a tube takes its light, most where it is nearest, and it
  // is glossy enough to show the tube as a line. The rest stays well below the
  // paper, so that the lamps are not what this room is about.
  float enamel(vec3 P,vec3 n,vec3 v){
    vec2 q=vec2(${f(lit.x)}-abs(P.x),${f(lit.y)}-P.y),m=normalize(reflect(-v,n).xy*vec2(sign(P.x),1.)+vec2(.0001,0.));
    float e=max(0.,dot(n,vec3(sign(P.x)*q.x,q.y,0.)))/(dot(q,q)+.0004);
    float mirrored=(1.-smoothstep(.010,.030,abs(m.x*q.y-m.y*q.x)))*step(0.,dot(m,q));
    return .12+.50*(1.-exp(-.046*e*sqrt(e)))+.15*mirrored;
  }
  // The same light on what stands behind the tapes and at both ends of them. The
  // outer shade cuts it off along a slant, softly, because a tube is no point.
  float wash(vec3 P,vec3 n){
    float side=abs(P.x),deep=-P.z,past=side-${f(lit.x)};
    vec3 l=vec3(-sign(P.x)*past,${f(lit.y)}-P.y,deep-clamp(deep-1.2*n.z,.8,25.4));
    float under=${f(lit.y)}-P.y-.556*past,soft=.05+.10*abs(past);
    float free=max(smoothstep(2.35,2.75,side),1.-smoothstep(2.715,2.73,deep)*(1.-smoothstep(22.88,22.90,deep)));
    // Where the way to the lamp meets the long shelf there is no light under it.
    float met=${f(lit.x)}+past*${f(lit.y-.718)}/max(.1,${f(lit.y)}-P.y);
    free*=1.-.9*smoothstep(3.14,3.23,met)*(1.-smoothstep(3.90,4.01,met))*(1.-smoothstep(.60,.65,P.y));
    return smoothstep(1.35,2.1,side)*free*smoothstep(-soft,soft,under)*max(0.,dot(n,l))/(dot(l,l)+.25);
  }
  // The joints between plates and between sheets, thinner than a pixel and paler
  // with every step away from them.
  float hair(float away,float pixel){return (1.-smoothstep(.0018,.0018+pixel,away))*min(1.,.0044/pixel);}
  float seam(vec3 P,vec3 n,float pixel,float stride){
    float side=abs(P.x),deep=-P.z,across=1.,lengthways=1.;bool last=deep>12.;
    if(n.y>.9&&abs(P.y-.051)<.002&&side>${f(plates[0])}){
      vec3 x=abs(side-vec3(${plates.slice(1,-1).map(f)}));
      across=min(x.x,min(x.y,x.z));
      lengthways=joint(deep-(last?${f(bays[1].from)}:${f(bays[0].from)}),last?${bays.map(b=>f((b.to-b.from)/b.rows)).reverse().join(':')});
    }else if(abs(deep-.1525)<.002&&n.z<-.9){
      vec3 x=abs(side-vec3(${sheets.across.slice(1,-1).map(f)}));
      across=min(min(x.x,abs(P.y-${f(sheets.up[2])})),min(x.y,x.z));
    }else if(deep>${f(lining.from)}&&n.y<-.05){
      // The sheets on the vault meet at 50, 60, 70 and 80 degrees from the top.
      vec2 r=vec2(side,P.y-${f(lining.middle)});
      if(abs(length(r)-${f(lining.radius)})<.03){
        vec4 x=abs(r.x*vec4(${lining.joints.map(a=>f(Math.cos(a)))})-r.y*vec4(${lining.joints.map(a=>f(Math.sin(a)))}));
        across=min(min(x.x,x.y),min(x.z,x.w));
        lengthways=joint(deep-${f(lining.from)},${f(lining.length)});
      }
    }
    return max(hair(across,pixel),hair(lengthways,stride));
  }
  // The small lamp over the paper, on whatever is near the paper.
  vec3 paperlight(vec3 P,vec3 n,vec4 lamp){
    vec3 l=lamp.xyz-P;float d=dot(l,l);
    return vec3(1.,.84,.62)*lamp.w*(.30+.70*max(0.,dot(n,l)/sqrt(d+.001)))*.30/(d+.12);
  }
  const float BOARD=${f(board.length)},FIRST=${f(board.from)};`
