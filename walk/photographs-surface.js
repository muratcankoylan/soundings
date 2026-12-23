// The surfaces of The Photographs. Bronze, lacquer and stone are lit only by the
// lamps that hang in the room, and carry the marks of the people who use it. The
// floor is polished where they walk, and shows a soft trace of the lit walls.
import {wear} from './patina.js'
import {LAMP} from './develop.js'
import {seam} from './light.js'
import {dimly} from './teal.js'

// The way from P to a lamp, how much of its light a face takes, and what the lamps
// of this room add up to. 'fold' holds the two case lines, post by post.
const light=`
  uniform vec2 fold[18];
  // On which side the chosen bay stands, -1 or 1, and which one it is.
  uniform vec2 chosen;
  uniform vec4 reels[REEL_COUNT];
  const vec3 WARM=vec3(1.,.77,.53),EMBER=vec3(1.3,.26,.07),COOL=vec3(.62,.79,1.),TEAL=vec3(.25,.86,.74),EARTH=vec3(.62,.80,.95);
  const vec3 AIR=vec3(.011,.0135,.0155);
  vec2 walls(float z){
    float f=clamp((-z-1.1)/2.6,0.,16.999);int j=int(f);
    return mix(fold[j],fold[j+1],fract(f));
  }
  float reach(vec3 L,vec3 N,float wide,float size){
    float d=length(L);
    return max(0.,dot(N,L)/d*.88+.12)/((d+size)*(1.+d/wide));
  }
  // The lamp along the foot is there for the sill and the floor. Its light does not
  // reach the height of a face, and the lamp is no longer than the row of cases. The
  // chosen bay is marked by that lamp alone, and the floor before it takes its colour.
  vec3 foot(vec3 P,vec3 N,float x){
    vec3 L=vec3(x-P.x,.105-P.y,clamp(P.z,-45.19,-1.27)-P.z);
    float bay=abs((-P.z-1.1)/2.6-chosen.y-.5),on=step(.5,chosen.x*sign(x))*(1.-smoothstep(.40,.56,bay));
    return mix(WARM,EMBER,on)*1.5*reach(L,N,.8,.045)*mix(.25,1.,smoothstep(-.03,.02,L.y));
  }
  vec3 shine(vec3 P,vec3 N,vec3 V,float hard,out float glint){
    vec2 w=walls(P.z);
    vec3 c=vec3(.026,.029,.033)*(1.+.35*N.y),L;
    glint=0.;
    for(int i=0;i<2;i++){
      float s=i==0?1.:-1.,x=i==0?w.x:w.y;
      // The picture lamp stands in a trough that throws its light into the aisle and
      // down the case, and lets nothing up. The trough itself is lit from within.
      L=vec3(x+s*.42-P.x,4.20-P.y,0.);
      float d=length(L),down=smoothstep(-.02,.16,L.y/d);
      float here=3.*(max(0.,dot(N,L)/d)*.7+.3)/((d+.35)*(1.+d*.125))*down;
      c+=WARM*here/(1.+.5*here);
      #ifndef DECK
        glint+=pow(max(0.,dot(N,normalize(L/d+V))),hard)*down/(.6+d*d*.12);
        if(P.y>3.9&&P.y<4.3)c+=WARM*.2*reach(vec3(x+s*.176-P.x,4.216-P.y,0.),N,.4,.12);
        if(P.y<1.6)c+=foot(P,N,x+s*.092)*(1.-smoothstep(1.,1.6,P.y));
      #endif
      // Cool tubes run along the lining, over the cornices.
      L=vec3(s*-4.96-P.x,7.56-P.y,0.);
      c+=COOL*1.6*reach(L,N,6.,.12);
      #ifndef DECK
        if(P.y>4.2)glint+=.5*pow(max(0.,dot(N,normalize(normalize(L)+V))),hard)/(.6+dot(L,L)*.12);
      #endif
    }
    #ifndef DECK
      // One lit rib in four, and what the lining gives back of the tubes.
      if(P.y>4.2){
        vec2 arch=vec2(P.x,P.y-5.87);
        float k=clamp(floor((-P.z-1.1)/10.4+.5),0.,4.),ring=length(arch);
        L=vec3(arch*((4.35+.67*cos(k*3.24))/max(.1,ring)-1.),-1.1-10.4*k-P.z);
        c+=WARM*.8*reach(L,N,2.2,.1)*smoothstep(5.,6.2,P.y)+COOL*.05*smoothstep(4.2,7.,P.y);
      }
    #endif
    // The light under the rim of each hanging reel falls on the floor and into the vault.
    float open=P.y<.3?1.:smoothstep(4.3,5.,P.y);
    if(open>0.)for(int i=0;i<REEL_COUNT;i++){
      vec2 d=P.xz-reels[i].xy;
      float near=1.-smoothstep(7.,9.5,abs(d.y));
      if(near<=0.)continue;
      float r=length(vec2(d.x/reels[i].z,d.y))+.001;
      L=vec3(d.x*(reels[i].w/r-1.),5.02-P.y,d.y*(reels[i].w/r-1.));
      c+=TEAL*.22*open*near*reach(L,N,1.8,.25)*smoothstep(-.1,.3,L.y/length(L));
    }
    // The Earth on the end wall is as bright as a window. The sky round it is black.
    if(P.z<-24.){
      L=vec3(clamp(P.x,-2.5,2.5)-P.x,clamp(P.y,1.5,6.)-P.y,-47.2-P.z);
      c+=EARTH*.6*reach(L,N,2.5,1.4)*(1.-smoothstep(-32.,-24.,P.z));
    }
    return c;
  }`

export const vertex=`
varying vec3 p,n,ink,v,cube,span,seat,face;
uniform mat4 inverseRoot;
// The light on the floor changes slowly, but for the lamps along the foot. It is
// worked out every half metre.
#ifdef DECK
  varying vec3 wide;
${light}
#endif
void main(){
  mat4 local=inverseRoot*modelMatrix;
  span=vec3(0.);
  vec4 own=vec4(position,1.);
  #ifdef USE_INSTANCING
    local*=instanceMatrix;own=instanceMatrix*own;
    span=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
    ink=instanceColor;
  #elif defined(USE_COLOR)
    ink=color;
  #else
    ink=vec3(1.);
  #endif
  cube=position;face=abs(normal);
  p=(local*vec4(position,1.)).xyz;
  // Marks belong to a part, also when it rises.
  #ifdef MOVING
    seat=own.xyz+vec3(0.,3.,0.);
  #else
    seat=p;
  #endif
  v=(inverseRoot*vec4(cameraPosition,1.)).xyz-p;
  n=normalize(mat3(local)*normal);
  gl_Position=projectionMatrix*modelViewMatrix*own;
  #ifdef DECK
    float none;
    wide=shine(p,vec3(0.,1.,0.),vec3(0.),1.,none);
  #endif
}`

const marks=`
  float hash(vec2 q){
    vec3 a=fract(vec3(q.xyx)*vec3(.1031,.11369,.13787));
    a+=dot(a,a.yzx+19.19);
    return fract((a.x+a.y)*a.z);
  }
  float band(float x,float width){
    float d=max(.00001,fwidth(x));
    return (1.-smoothstep(width,width+d,abs(x)))*min(1.,width/d);
  }`

const deck=`
  uniform sampler2D trace,earth;
  ${dimly}
  ${seam}
  uniform float hung;
  varying vec3 wide;
  // Follows a mirrored ray along the folded wall, bay by bay. Metres to the wall,
  // how far along the bay, and which bay it is. No case comes nearer to the middle
  // than NARROW, so there is nothing to look for before that.
  vec3 follow(vec2 o,vec2 d){
    float first=max(0.,(NARROW-sign(d.x)*o.x)/max(.0001,abs(d.x)));
    float go=d.y<0.?1.:-1.,j=clamp(floor((-o.y-d.y*first-1.1)/2.6),0.,16.);
    for(int i=0;i<10;i++){
      int k=int(j);
      vec2 post=d.x<0.?vec2(fold[k].x,fold[k+1].x):vec2(fold[k].y,fold[k+1].y);
      vec2 A=vec2(post.x,-1.1-2.6*j)-o;
      float b=post.y-post.x,den=2.6*d.x+b*d.y;
      float t=(2.6*A.x+b*A.y)/den,f=(d.x*A.y-d.y*A.x)/den;
      if(t>0.&&f>-.001&&f<1.001)return vec3(t,f,j);
      j+=go;
      if(j<0.||j>16.)break;
    }
    return vec3(1000.,0.,0.);
  }
  // A thin lamp as a dull mirror shows it.
  float smear(float x,float thick,float blur){return thick/blur*exp(-x*x/(blur*blur));}
  void main(){
    vec3 V=normalize(v),up=vec3(0.,1.,0.);
    vec4 age=worn(p,up);
    vec2 w=walls(p.z);
    float near=min(p.x-w.x,w.y-p.x);
    vec2 tile=p.xz/vec2(.855,1.71);
    tile.y+=.5*mod(floor(tile.x),2.);
    vec2 edge=(fract(tile+.5)-.5)*vec2(.855,1.71),slab=floor(tile);
    float seam=max(band(edge.x,.003),band(edge.y,.003)),one=hash(slab);
    // People walk down the middle and stand before the prints. Nobody walks along
    // the foot of a case, and nobody polishes there.
    float stand=smoothstep(.74,1.02,near)*(1.-smoothstep(1.5,2.6,near));
    float used=clamp(max(exp(-p.x*p.x*1.2),.85*stand)*(.35+.85*age.x),0.,1.),dull=1.-smoothstep(.62,1.12,near);
    float rough=clamp(.42+age.y*.9+.26*dull-.24*used+.3*seam,.08,.95);
    vec3 c=mix(vec3(.028,.029,.031),vec3(.086,.085,.081),clamp(age.x*1.5-.80+.40*(one-.5),0.,1.));
    c=c*(1.+.42*used)+.045*age.w*(.4+used);
    c=mix(c,vec3(.112,.098,.080),dull*(.16+.5*age.z));
    float copper=max(band(abs(p.x)-.963,.012),band(abs(p.x)-1.022,.003));
    c=mix(c*(1.-.72*seam),vec3(.38,.235,.10)*(.7+.5*used),copper);
    c*=wide+foot(p,up,w.x+.092)+foot(p,up,w.y-.092);
    // No two slabs lie quite in one plane.
    vec3 R=reflect(-V,normalize(vec3((one-.5)*.009+(age.x-.9)*.016,1.,(hash(slab+7.3)-.5)*.009)));
    float run=max(.0001,length(R.xz)),slope=max(.002,R.y/run);
    vec2 d=R.xz/run;
    vec3 hit=follow(p.xz,d);
    float wall=d.y<0.?(-47.43-p.z)/min(-.0001,d.y):1000.,t=min(hit.x,wall),h=t*slope;
    float spread=.025+.50*rough*rough*t;
    vec3 seen=vec3(0.);
    if(hit.x<wall){
      vec2 at=vec2((hit.z+hit.y)/17.,(clamp((h-.275)/.45,.5,7.5)+(d.x<0.?0.:8.))/16.);
      // Towards a post the picture fades by as much as it is blurred. So nothing
      // ends in a hard line where the ray leaves one case for another.
      float bay=smoothstep(.03,.14+min(spread,.55),2.6*min(hit.y,1.-hit.y));
      seen=texture2D(trace,at).rgb*(1.45*hung*bay*smoothstep(.15-spread,.45+spread,h)*(1.-smoothstep(3.7-spread,4.+spread,h)));
      seen+=WARM*bay*(3.2*smear(h-.105,.012,spread)+2.4*smear(h-4.21,.02,spread+.14));
    }else{
      vec2 at=vec2(p.x+d.x*wall,h),uv=vec2(at.x/WIDE+.5,(at.y-4.24)/7.89+.5),e=abs(uv-.5);
      float blur=.02+spread*.12;
      seen=dimly(textureLod(earth,uv,clamp(log2(1.+spread*150.),1.,8.)).rgb)*(1.-smoothstep(.5-blur,.5+blur,max(e.x,e.y)));
    }
    // The rims of the reels, where the mirrored ray passes over the cases.
    if(h>4.4){
      vec2 over=p.xz+d*(5.02/slope);
      float rims=0.,soft=.12+1.1*rough*rough*5.02/slope;
      for(int i=0;i<REEL_COUNT;i++){
        vec2 q=over-reels[i].xy;
        rims+=smear(length(vec2(q.x/reels[i].z,q.y))-reels[i].w,.03,soft);
      }
      seen+=TEAL*rims;
    }
    float graze=.065+.86*pow(max(0.,1.-V.y),4.5);
    c+=seen*graze*(1.-.55*rough)*(1.-.6*seam);
    // Along the toe of the sills, before the wall of the Earth and behind the way in.
    c*=mix(1.,heavy(near-.641),.75)*heavy(min(p.z+47.4,length(max(vec2(1.6-abs(p.x),-.24-p.z),0.))));
    gl_FragColor=vec4(mix(c,AIR,1.-exp(-max(0.,length(v)-4.)*.024)),1.);
    #include <colorspace_fragment>
  }`

const parts=`
  void main(){
    vec3 N=normalize(n),V=normalize(v),c;
    float most=max(ink.r,max(ink.g,ink.b)),glint;
    // Where on its box this is, in metres, how much of it one pixel covers, and how
    // many pixels the face is wide. 'own' leaves out the way the face looks.
    vec3 own=1.-step(.5,face),q=cube*span,w=fwidth(q)+.00005,many=span/w+1000.*(1.-own);
    float few=span.x>0.?min(many.x,min(many.y,many.z)):1000.;
    if(most>1.){
      // A lamp is a tube, or a row of them. It is brightest in the middle, and its
      // ends are capped.
      float whole=max(span.x,max(span.y,span.z));
      vec3 axis=step(vec3(whole-.0001),span),across=abs(cube)*2.*(1.-axis);
      float at=dot(cube*span,axis);
      if(whole>4.){whole=2.6;at=(fract(dot(p,axis)/2.6+.4231)-.5)*2.6;}
      float end=.5*whole-abs(at),cap=min(.030,.10*whole),soft=max(fwidth(end),.0005);
      float lit=smoothstep(cap-soft,cap+soft,end),round_=across.x+across.y+across.z-max(across.x,max(across.y,across.z));
      c=ink*(.5+${(LAMP*.75).toFixed(2)}*(most-1.))*mix(.52,1.,smoothstep(0.,.42*whole,end))*(1.-.28*round_*round_);
      c=mix(vec3(.075,.052,.030),c,lit);
    }else{
      vec4 age=worn(seat,N);
      // The tile suits stone. Bronze and lacquer that age are darker.
      age.x*=.775;
      float metal=smoothstep(.02,.16,ink.r),bevel=abs(ink.r+1.)<.1?0.:min(.0032,min(span.x,min(span.y,span.z))*.22)*(.55+.6*age.x);
      // Every edge has a small bevel. Hands and sleeves have rubbed it bright. On a
      // face of a few pixels there is no room for it, and it would only flicker. Far
      // off a thin bar is lit as one thing, not face by face.
      vec3 worked=(1.-smoothstep(vec3(bevel),bevel+w,.5*span-abs(q)))*min(vec3(1.),bevel/w)*smoothstep(4.,9.,many)*own*step(.00001,bevel);
      float rim=max(worked.x,max(worked.y,worked.z));
      vec3 X=dFdx(p),Y=dFdy(p),A=cross(Y,N),B=cross(N,X);
      float area=dot(X,A);
      worked*=sign(q);
      vec3 turn=(dot(dFdx(q),worked)*A+dot(dFdy(q),worked)*B)*sign(area)/max(abs(area),1e-12);
      N=normalize(mix(V,N,smoothstep(1.,6.,few))+turn*.75);
      vec3 lamps=shine(p,N,V,mix(60.,16.,clamp(.5+age.y*1.6,0.,1.)),glint);
      vec3 skin=ink*age.x;
      // Two colours below nothing mark the mount behind a print and the card under it.
      // They carry no wear. On both lies the shade of the sheet, which stands a little
      // off them. Of the card one sees two millimetres of paper round the picture. They
      // are drawn and not built, for a line that thin would break up into dashes.
      if(ink.r<0.){
        vec2 sheet=ink.r<-1.5?ink.gb:.5*span.xy-.005,off=max(abs(q.xy+vec2(0.,.011))-sheet,0.);
        skin=vec3(.046,.033,.024)*(1.-.82*exp(-dot(off,off)*6500.));
        if(ink.r>-1.5){
          float past=max(abs(q.x)-sheet.x,abs(q.y)-sheet.y),px=max(w.x,w.y);
          skin=mix(skin,vec3(.31,.29,.25),face.z*pow(min(1.,.002/px),1.5)*clamp(min(.002-past,past+.004)/px+1.,0.,1.));
        }
        glint=0.;
      }else{
        #ifdef MOVING
          float held=.7;
        #else
          float held=smoothstep(.80,1.02,p.y)*(1.-smoothstep(1.30,1.55,p.y));
        #endif
        // Hands polish the metal where they rest, shoes scuff what stands on the floor,
        // and dust lies where neither of them comes. A shoe leaves a smear and not a
        // line, so the scratches are read blurred.
        held*=metal*smoothstep(.55,1.05,age.x);
        float scuff=0.;
        if(p.y<.27)scuff=min(1.,2.4*textureLod(patinaMap,vec2(seat.z*.43,seat.y*3.1+seat.x*.2),2.2+log2(1.+length(v))).g)*(1.-smoothstep(.06,.27,p.y))*(1.-metal);
        skin=mix(skin,skin*1.6+vec3(.010,.008,.005),rim*(.35+.65*metal));
        skin=mix(skin,skin*1.5+.004,age.w*(.28+.32*metal));
        skin=mix(skin*(1.+.45*held),vec3(.185,.165,.138),max(age.z*.34*(1.-held),scuff*.32));
        glint*=1.+held;
      }
      c=skin*lamps+mix(vec3(.05),ink*1.5+.03,metal)*glint*(.22+.5*metal)*(.55+age.x*.6);
      // The bright walls across the aisle, on metal seen at a low angle.
      c+=ink*WARM*.10*pow(max(0.,1.-abs(dot(V,N))),4.)*metal;
      c*=.70+.30*smoothstep(0.,.20,p.y);
    }
    gl_FragColor=vec4(mix(c,AIR,1.-exp(-max(0.,length(v)-4.)*.024)),1.);
    #include <colorspace_fragment>
  }`

export const stone=`
varying vec3 p,n,ink,v,cube,span,seat,face;
${wear}
${light}
${marks}
#ifdef DECK
${deck}
#else
${parts}
#endif`

// How light each print is, in the order they hang: five to a bay and eight high, the
// left wall in the first eight rows. The floor needs no more of a picture than that.
export function traces(T,rows){
  const W=85,H=16,data=new Uint8Array(W*H*4)
  const map=new T.DataTexture(data,W,H)
  map.colorSpace=T.SRGBColorSpace;map.minFilter=map.magFilter=T.LinearFilter;map.needsUpdate=true
  return {map,known:false,read(sheet,side){
    const n=Math.round(side/108),canvas=document.createElement('canvas')
    canvas.width=canvas.height=n
    const pen=canvas.getContext('2d',{willReadFrequently:true})
    pen.imageSmoothingQuality='high';pen.drawImage(sheet,0,0,n,n)
    const from=pen.getImageData(0,0,n,n).data
    for(let k=0;k<1360;k++){
      const bay=Math.floor(k/40)%17,column=Math.floor(k%40/8),step=k%8,[x,y,w,h]=rows[k].crop
      const row=((column+bay)%2?7-step:step)+(k<680?0:8)
      const to=4*(row*W+bay*5+column),at=4*(Math.floor((y+h/2)/108)*n+Math.floor((x+w/2)/108))
      for(let i=0;i<3;i++)data[to+i]=from[at+i]
      data[to+3]=255
    }
    map.needsUpdate=this.known=true
  }}
}
