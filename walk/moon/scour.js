// What the engine and the feet did to the soil. The jet dug no crater. To the north,
// the east and the south-east it took the loose top away and left smooth, firm ground
// with a fine grain that runs away from the engine. West and south-west of a sharp line
// the soil lies as lumpy as ever. All of it was read from the crew's photographs.
import {clamp,smooth} from './frame.js'

// Whole numbers, two bytes each, in centimetres and millimetres: where the engine stood
// when the first probe touched, the clods at the east pad, the west edge of the swept
// ground, then every mark as a line. Made by scour.py from the survey of photographs
// 5850 to 5926. Places are good to .1 m near the engine and to 1 m at the far edges.
const DATA='vv8Z/8wBOP8wAHgAGADs+sgAyAAAAHz8MgCgAAAAcP6I/2QAAACw/7D/MgAAAPH/6v8UAAAACgAFAAUAAAAZAA8ABQAiACoAGQAFACwAPAAeAAUALgBOAB4ABQAuAGYAIwAFAC4AfQAyAAUALACOADQABQAeAJYAPAAFAAkApQBEAAUAAwC+AEsABQAFANIAUQAFAAwA4gBUAAUAAADuAFYABQACAAIBWgAFAAUADAFdAAUAAABUAWQABQAAAMIBfQAyAAAAIAMEAcgAAAABANwAKAAEAIj/Of59/yD+dP8A/m3/4v0BAHgAHgADAL//lP2//+79uP8U/gEAMgAUAAIAJP+2/jv/EP8FAA4BOAADAFL/zP1R/6j9T/9+/QUA8AA0AAIAT/9+/Ur/Zv0FAL4ALgACAEr/Zv1G/1L9AwB8ARYAAgBe/8r9fv+w/QAADQAHAAIA/v9p/wUAYv8AAAwACQAEAOf/Y//k/2//7P9w//b/b/8AAAwACAADAOL/cv/l/3j/4v97/wAACwAIAAIA8f9v/+//ef8AAAoABwACAPb/dP/0/3j/AAAMAAgAAgAAAG//AQB0/wAADQAKAAYAFABl/xsAYv8eAGT/JQBh/ysAW/8vAFX/AAAMAAkAAwA3AFj/OwBd/z8AWv8AAA0ACgAEADsAXf84AGX/PABn/0EAav8AAAwACAADABQAg/8TAIb/FgCK/wAADAAIAAQAtf+Q/7v/lv+6/57/wv+k/wAACwAHAAIAu/+W/8T/k/8EAJYAAwACACwAeP8tAIv/AwAyAAwAAQAyAHD/AwAqAAwAAQAuAH//AwAqAAsAAQAoAHn/AwAoAAkAAQBOAID/AwA3AA4AAQA4AJn/AwBuABgAAQD+/50AAwCgAB4AAQAtAKoAAwCWABoAAQBDAHgAAwBuABgAAQAMAIAAAwDIABoAAQDi/w4BAwCMABYAAQBfAE8BAwB4ABYAAQB4AFUAAwBaABAAAQClAFAAAwBaABAAAQBfABYAAgDwAB4ABABp/+n9b/8C/nb/G/6A/zT+AgDIABQAAgA6/w7+Tv8u/gQAOAAuAAIAZP8D/mf/Df4AABgAFAAFAGX/Pv5j/zX+YP8t/l//Iv5Y/xH+AAAKAAgABACS/zT+i/8s/oj/IP6L/xb+BABQABQABACmAVP/rwFe/7cBZv/AAWr/AAAQAAwACACmAVb/qQFY/6wBW/+uAV//sgFi/7MBZf+yAWn/tAFs/wAADgAKAAIAtAFg/7kBY/8AAA4ACgACALUBZf+3AWn/AAAKAAgAAwC/AXD/wQF2/8EBe/8CAEYACQACAIUA4QCeAAIBAAAQAAkAAgBYAO8AYgASAQAAEgANAAIAuP8r/rb/Gv4='
const raw=new Int16Array(Uint8Array.from(atob(DATA),c=>c.charCodeAt(0)).buffer)
export const weight=DATA.length
let at=0
const take=(n,k=100)=>Array.from({length:n},()=>raw[at++]/k)
// The trench of the north probe shows that Eagle slid 2.5 m to the south while it
// touched down. So the jet blew from two places: the last one, and this one before.
export const before=take(2)
const clods=take(4)
// From north to south: z, x of the edge, how wide the change is, how deep the step in it.
export const edge=Array.from({length:take(1,1)[0]},()=>[...take(3),...take(1,1000)])
export const kinds={crack:0,trench:1,plate:2,pit:3,wall:4,ditch:5}
// The ditch is that trench beyond the tip of the probe. 5886 shows it open at 110:32:50, and 5902 trodden under at
// 110:42:21: Aldrin had just come round this foot. How much of it is left, from 1 to 0.
export const left=clock=>1-smooth(398520,398534,clock)
export const marks=[]
while(at<raw.length){const [kind]=take(1,1),[wide,deep]=take(2,1000),[n]=take(1,1);marks.push({kind,wide,deep,line:Array.from({length:n},()=>take(2))})}
// One piece for each step of a line, and the room that all of them need.
export const pieces=marks.flatMap(({kind,wide,deep,line})=>line.length<2?[{kind,wide,deep,a:line[0],b:line[0]}]:line.slice(1).map((b,i)=>({kind,wide,deep,a:line[i],b})))
export const room=[0,1].map(i=>{const v=marks.flatMap(m=>m.line.map(p=>p[i])).concat(i?edge.filter(e=>e[3]).map(e=>e[0]):edge.filter(e=>e[3]).map(e=>e[1]));return [Math.min(...v)-.4,Math.max(...v)+.4]})

// The swept ground ends slowly, round a place between the first touch and the last.
const NEAR=4.5,FAR=10.5,middle=before.map(v=>v/2)
const along=(z,k)=>{let i=0;while(i<edge.length-2&&z>edge[i+1][0])i++;const a=edge[i],b=edge[i+1];return a[k]+(b[k]-a[k])*clamp((z-a[0])/(b[0]-a[0]),0,1)}
export const border=z=>along(z,1)
// How much of the loose top is gone. The shader below adds a little noise to the edge.
export const swept=(x,z)=>smooth(-.5,.5,(x-border(z))/along(z,2))*(1-smooth(NEAR,FAR,Math.hypot(x-middle[0],z-middle[1])))*smooth(.7,1.3,Math.hypot((x-clods[0])/clods[2],(z-clods[1])/clods[3]))
// Which way the newer grooves run there, as a direction on the ground: from the nozzle.
export const grain=(x,z)=>{const l=Math.hypot(x,z)||1;return [x/l,z/l]}
// The farther from the path of the engine, the more firm clods stayed. Shadows longer than
// 2 cm on a square metre of 5921, 5918 and 5892: 7 at .8 m, 21 at 2 m, 94 at 2.9 m.
const FIRM=[1,3.2]
export const firm=(x,z)=>{const [a,b]=before,k=clamp((x*a+z*b)/(a*a+b*b),0,1);return smooth(...FIRM,Math.hypot(x-a*k,z-b*k))}
// Small stones went with the dust. For stones.js, which asks for every one of its own.
export const blown=(x,z,d)=>{const s=Math.sin(x*127.1+z*311.7)*43758.5453;return swept(x,z)*(1-smooth(.05,.16,d))*(.9-.6*firm(x,z))>s-Math.floor(s)}
// Published: the soil is some 8 percent brighter for tens of metres round the lander,
// and darker right under the engine.
export const HALO=[.08,30,.18,1.15]
export const bright=(x,z)=>1+HALO[0]*Math.exp(-(x*x+z*z)/HALO[1]**2)-HALO[2]*Math.exp(-(x*x+z*z)/HALO[3]**2)

const f=v=>v.toFixed(3),two=([a,b])=>`vec2(${f(a)},${f(b)})`,row=e=>`vec3(${e.slice(1).map(f)})`
export const haloCode=`
float moonHalo(vec2 p){float r=dot(p,p);return 1.+${f(HALO[0])}*exp(-r/${f(HALO[1]**2)})-${f(HALO[2])}*exp(-r/${f(HALO[3]**2)});}
`
// x: how much of the loose top is gone. y: the height of the step along the west edge.
// These need moonWash from field.js, and the grain needs its tile.
export const sweptCode=`
vec2 swept(vec2 p,float wide){
  float gone=1.-smoothstep(${f(NEAR)},${f(FAR)},distance(p,${two(middle)})+1.6*(moonWash(p*.7)-.5));
  if(gone<=0.)return vec2(0.);
  vec3 e=${row(edge[0])};
  ${edge.slice(1).map((b,i)=>`e=mix(e,${row(b)},clamp((p.y-(${f(edge[i][0])}))/${f(b[0]-edge[i][0])},0.,1.));`).join('\n  ')}
  // The step is ragged. The low wedges south of it are straight.
  float west=e.x-p.x-(moonWash(p*2.3)-.5)*min(e.y,1.)*.8-((moonWash(p*9.+5.)-.5)*.07+(moonWash(p*37.)-.5)*.022)*smoothstep(-.006,.03,e.z);
  e.z*=.5+moonWash(p*5.+2.);
  float down=e.z*smoothstep(-.6*wide,.6*wide,west)*(1.-smoothstep(.08,.40,west+.10*(moonWash(p*17.)-.5)));
  gone*=smoothstep(-.5,.5,-west/e.y)*smoothstep(.7,1.3,length((p-${two(clods)})/${two(clods.slice(2))}));
  return vec2(gone,-down);
}
`
// The grooves are the fine tile of tiles.js, laid along rays and drawn out to three times
// its length. It repeats a whole number of times on the way round, so it has no seam.
const RAYS=9,LONG=2.7,GAIN=.66,turns=RAYS/2/Math.PI
export const grainCode=`
float rayAngle(vec2 p,vec2 v,float r){return atan(v.y,v.x)+.09*(moonWash(p*1.3)-.5)+.02/max(r,.5)*(moonWash(p*9.+4.)-.5);}
float rayShare(vec2 p,float r){return (.8+.6*clamp(moonWash(p*1.9+3.)*1.6-.3,0.,1.))*smoothstep(.2,.8,r);}
// Their height, with nothing finer than 'wide' metres. v leads there from the engine.
float rays(vec2 p,vec2 v,float wide){
  float r=max(length(v),.05),t=rayAngle(p,v,r),size=r*${f(1/turns)}/spans.y;
  float h=${f(GAIN)}*textureLod(shapeB,vec2(t*${f(turns)},r/(${f(LONG)}*spans.y)),max(0.,log2(wide*1024./(spans.y*size)))).x;
  h=h/(1.+abs(h)/.0035)+.0014*(moonWash(vec2(t*60.+7.7,r*5.))-.5)*(1.-smoothstep(.02,.06,wide/size));
  return h*clamp(size,.3,1.5)*rayShare(p+v*.3,r);
}
float grain(vec2 p,float wide){return .85*rays(p,p,wide)+.5*rays(p,p-${two(before)},wide);}
float firm(vec2 p){vec2 b=${two(before)};return smoothstep(${FIRM.map(f)},distance(p,b*clamp(dot(p,b)/dot(b,b),0.,1.)));}
// Their slopes, for an eye that is farther away.
vec2 raySlope(vec2 p,vec2 dx,vec2 dy){
  float r=max(length(p),.05),t=rayAngle(p,p,r);
  vec2 ahead=p/r,side=vec2(-ahead.y,ahead.x),k=vec2(${f(turns)}/r,1./(${f(LONG)}*spans.y));
  vec2 q=textureGrad(shapeB,vec2(t*${f(turns)},r*k.y),vec2(dot(dx,side),dot(dx,ahead))*k,vec2(dot(dy,side),dot(dy,ahead))*k).yz;
  return (side*q.x+ahead*q.y*${f(1/LONG)})*${f(GAIN)}*rayShare(p,r);
}
`
// The marks. Each piece of a line is drawn on its own. What is dug and what is heaped up
// are kept apart, so that where two pieces meet the deeper cut counts, and the higher bank.
export const markCode={
  vertex:`attribute vec4 place,look;uniform vec2 middle;uniform float span,texel;varying vec2 at,ground;varying float far;varying vec4 how;
    void main(){
      vec2 d=place.zw-place.xy;far=length(d);d=far>.001?d/far:vec2(1.,0.);how=look;
      float big=look.x*1.6+.05+texel*2.;at=vec2(position.x*big,mix(-big,far+big,position.y*.5+.5));
      ground=place.xy+d*at.y+vec2(-d.y,d.x)*at.x;gl_Position=vec4((ground-middle)/span*2.,0.,1.);
    }`,
  // how: width, depth, kind. at: across and along the piece.
  fragment:`uniform float texel;varying vec2 at,ground;varying float far;varying vec4 how;
    // The clod that a point belongs to: how far off its middle and its edge are, and two numbers of its own.
    vec4 clod(vec2 p){
      vec2 i=floor(p),own=vec2(0.);float near=9.,next=9.;
      for(int k=0;k<9;k++){
        vec2 o=i+vec2(k%3-1,k/3-1),h=moonHash(dot(o,vec2(127.1,311.7)));float d=distance(o+h,p);
        if(d<near){next=near;near=d;own=h;}else next=min(next,d);
      }
      return vec4(near,next-near,fract(own*7.3));
    }
    void main(){
      float a=moonWash(ground*13.)-.5,b=moonWash(ground*37.+9.)-.5,x=at.x,past=max(max(-at.y,at.y-far),0.),r=length(vec2(x,past)),w=how.x*.5,deep=how.y,dug=0.,heap=0.;
      vec4 c=clod(how.z>3.5?ground*25.+1.2*vec2(a,b):ground*28.+vec2(a,b));
      float rough=moonWash(ground*41.+1.)+.6*moonWash(ground*87.+7.)-.8,lump=max(0.,1.-pow(c.x/(.28+.3*c.z),2.))*step(.3,c.w);
      if(texel>.02){c=vec4(.5);rough=lump=0.;}
      float crumbs=max(rough,0.);
      if(how.z<.5){ // a crack, thinner than a texel for most of its way
        x+=.04*a+.012*b+.008*(c.z-.5);w*=mix(.15,1.1,smoothstep(.6,.9,moonWash(ground*29.+6.)))*(1.+b);
        float v=max(w,texel*.6);dug=deep*w/v*(1.-smoothstep(.5,1.2,length(vec2(x,past))/v));
      }else if(how.z<1.5){ // a trench. Wide ones are whole and keep to their line, narrow ones are broken. More crumbs lie to one side.
        float whole=smoothstep(.12,.2,how.x);
        w=max(min(how.x*.45,mix(.036,.055,whole)),texel*.7);deep*=min(1.,how.x*.45/w);x+=mix(.09,.02,whole)*(moonWash(ground*4.+1.)-.5);r=(length(vec2(x,past))+.02*(a+b)+.012*rough)/w;
        float side=x>0.?1.:.5,n=moonWash(ground*19.+3.);
        dug=deep*(1.-smoothstep(.3,1.05,r))*(1.-.7*lump)*mix(1.1*smoothstep(.45,.7,n),.7+.5*smoothstep(.35,.6,n),whole);
        heap=smoothstep(.7,1.2,r)*((1.-smoothstep(1.2,2.8,r))*.01*whole*max(0.,.7+a+b)+(1.-smoothstep(2.,5.,r))*.014*crumbs);
        heap+=mix(.005+.012*c.z,.003+.009*c.z,whole)*lump*smoothstep(.6,1.,r)*step(smoothstep(.9,3.4,r),c.w);
        heap*=side*(1.-smoothstep(.02,.07,past));
      }else if(how.z<2.5){ // a plate of crust, lifted along the line
        x+=.05*a+.012*(c.z-.5)+.01*rough;
        heap=(1.-smoothstep(0.,how.x*.35,past+.05*a))*smoothstep(-.02-.4*texel,.006+.4*texel,x)*(1.-smoothstep(0.,how.x,x))*(deep*(.65+.15*c.w+.4*moonWash(ground*6.+2.))+min(.01,.4*deep)*crumbs);
      }else if(how.z<3.5){ // a hole, with three corners where only one piece broke out
        float wide=smoothstep(.06,.14,how.x);r=(r+.02*b+.06*a*wide)/w*(1.+.28*(1.-wide)*cos(3.*atan(at.y,at.x+.0001)+9.*moonWash(ground*1.7)));
        dug=deep*(1.-smoothstep(.6-.4*wide,1.+.2*wide,r));heap=.007*c.z*lump*smoothstep(.9,1.2,r)*(1.-smoothstep(1.5,2.4,r));
      }else if(how.z>4.5){ // the ditch. The Sun stands on the side where x is positive: there its wall is steep, and never lit.
        float rim=how.x*.5,k=x+.02*a+.014*b+.012*(c.z-.5)*step(texel,.02),ends=1.-smoothstep(0.,.07,past+.02*b),dents=smoothstep(.45,.75,moonWash(ground*6.));
        dug=deep*smoothstep(rim+.006,rim-.05,k)*smoothstep(-rim,-rim*.2,k)*ends*(1.-.35*lump*step(k,.0));
        // Boots pushed the walls in. A few hollows are left, and lumps.
        dug*=mix(.4*dents,1.,how.w);
        heap=smoothstep(-rim*.55,-rim-.02,k)*(1.-smoothstep(rim+.02,rim+.14+.1*a,-k))*(.009+(.008+.014*c.z)*lump+.012*crumbs)*(1.-smoothstep(0.,.1,past))*mix(.6,1.,how.w);
      }else{ // soil that swelled up, with a crust that broke into flat pieces
        float some=(1.-smoothstep(.3,1.2,(r+.1*a)/how.x+.4*(c.z-.5)))*smoothstep(.3,.55,moonWash(ground*17.+3.));
        heap=deep*(1.-smoothstep(0.,how.x*1.6+.05,r))+some*(.005*crumbs+.006*c.w);
        dug=some*.007*(1.-smoothstep(.02,.12,c.y))*smoothstep(.35,.6,moonWash(ground*23.+5.));
      }
      float seen=smoothstep(.5,1.3,how.x/texel);
      gl_FragColor=vec4(-dug*seen,-heap*seen,0.,1.);
    }`
}
