// The commander's place in Eagle: the window, the marks on its glass and the
// instruments beside it. The window's corners were measured on photographs (see
// lander.js). The panel shows what the words on the tape are about, and no more:
// height and descent, the two needles that stop at twenty feet a second, the
// ball, and the lamps. Its layout is simplified, and all of it is reconstructed.
import {clamp} from './frame.js'
import {SOIL} from './regolith.js'
import {WINDOW} from './approach.js'

// Everything here is in the frame of the ship: x to the right, y up, z back. The
// middle lies 3.6 metres above the feet.
const A=[-.45,1.74,-1.89],B=[-.87,1.67,-1.38],C=[-.51,1.27,-1.57] // inner top, outer top, bottom
export const EYE=[WINDOW.side,WINDOW.up-3.6,-WINDOW.fore]
const sub=(a,b)=>a.map((v,i)=>v-b[i]),add=(a,b,k=1)=>a.map((v,i)=>v+b[i]*k),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0)
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],unit=a=>{const l=Math.hypot(...a);return a.map(v=>v/l)}
const O=[0,1,2].map(i=>(A[i]+B[i]+C[i])/3)
let N=unit(cross(sub(B,A),sub(C,A)));if(dot(N,sub(EYE,O))<0)N=N.map(v=>-v) // toward the eye
const U=unit(cross([0,1,0],N)),V=cross(N,U)
const flat=p=>[dot(sub(p,O),U),dot(sub(p,O),V)],solid=([u,v],n=0)=>add(add(add(O,U,u),V,v),N,n)

// The outline of the opening with round corners, larger or smaller by 'grow'.
function outline(grow=0,round=.045,parts=7){
  const p=[A,B,C].map(flat),m=[0,1].map(i=>(p[0][i]+p[1][i]+p[2][i])/3),out=[]
  // Every side is moved outward by the same width.
  const sides=p.map((a,i)=>{const b=p[(i+1)%3],d=[b[0]-a[0],b[1]-a[1]],l=Math.hypot(...d);let n=[d[1]/l,-d[0]/l];if((a[0]-m[0])*n[0]+(a[1]-m[1])*n[1]<0)n=[-n[0],-n[1]];return {n,c:a[0]*n[0]+a[1]*n[1]+grow}})
  const corner=(s,t)=>{const D=s.n[0]*t.n[1]-s.n[1]*t.n[0];return [(s.c*t.n[1]-t.c*s.n[1])/D,(s.n[0]*t.c-t.n[0]*s.c)/D]}
  const q=[0,1,2].map(i=>corner(sides[(i+2)%3],sides[i])),r=round+grow*.6
  for(let i=0;i<3;i++){
    const a=q[(i+2)%3],b=q[i],c=q[(i+1)%3],to=(p,k)=>{const d=[p[0]-b[0],p[1]-b[1]],l=Math.hypot(...d);return [b[0]+d[0]/l*k,b[1]+d[1]/l*k]}
    const s=to(a,r*1.6),e=to(c,r*1.6)
    for(let k=0;k<=parts;k++){const f=k/parts,g=1-f;out.push([g*g*s[0]+2*g*f*b[0]+f*f*e[0],g*g*s[1]+2*g*f*b[1]+f*f*e[1]])}
  }
  return out
}
// Where the glass is met by a look that far down from straight ahead. The marks
// are true for an eye at its place, as they were for the commander.
export function mark(degrees,deep=0,aside=0){
  const a=degrees*Math.PI/180,d=[Math.sin(aside)*Math.cos(a),-Math.sin(a),-Math.cos(aside)*Math.cos(a)]
  const k=dot(sub(add(O,N,-deep),EYE),N)/dot(d,N)
  return add(EYE,d,k)
}

// The panel, in centimetres from its lower left corner.
const PANEL={w:50,h:88,at:[-.405,.86,-1.70],turn:.30}
const feet=v=>v/.3048
export function createCabin({T,quality='high'}){
  const group=new T.Group();group.name='cabin'
  const canvas=(w,h)=>{const e=document.createElement('canvas');e.width=w;e.height=h;return [e,e.getContext('2d')]}
  const texture=(e,mips=true)=>{const t=new T.CanvasTexture(e);t.colorSpace=T.SRGBColorSpace;t.anisotropy=quality==='low'?2:8;t.generateMipmaps=mips;if(!mips)t.minFilter=T.LinearFilter;return t}
  // The only light in here comes from the ground outside, through the two windows,
  // and from the instruments themselves.
  const uniforms={art:{value:null},soil:{value:new T.Vector3(...SOIL)},day:{value:1},lamps:{value:.05}}
  const inside=(more={},defines={})=>new T.ShaderMaterial({uniforms:{...uniforms,...more},defines,side:T.DoubleSide,
    vertexShader:'attribute vec3 tint;uniform vec3 base;varying vec3 p,n,c;varying vec2 at;void main(){p=position;\n#ifdef BASE\np+=base;\n#endif\nn=normal;c=tint;at=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`uniform sampler2D art;uniform vec3 soil;uniform float day,lamps;varying vec3 p,n,c;varying vec2 at;
      const vec3 O=vec3(${O.map(v=>v.toFixed(4))}),N=vec3(${N.map(v=>v.toFixed(4))}),E=vec3(${EYE.map(v=>v.toFixed(4))});
      float dots(vec3 q){return fract(sin(dot(q,vec3(127.1,311.7,74.7)))*43758.5453);}
      float patchy(vec3 q){vec3 i=floor(q),k=q-i;k=k*k*(3.-2.*k);return mix(mix(mix(dots(i),dots(i+vec3(1.,0.,0.)),k.x),mix(dots(i+vec3(0.,1.,0.)),dots(i+vec3(1.,1.,0.)),k.x),k.y),mix(mix(dots(i+vec3(0.,0.,1.)),dots(i+vec3(1.,0.,1.)),k.x),mix(dots(i+vec3(0.,1.,1.)),dots(i+vec3(1.,1.,1.)),k.x),k.y),k.z);}
      float pane(vec3 o,vec3 m,vec3 f){vec3 w=o-p;float d=dot(w,w);w/=sqrt(d);return .19*max(dot(f,w),0.)*max(dot(-w,m),0.)/(d+.04);}
      void main(){
        vec3 f=normalize(n);if(dot(f,E-p)<0.)f=-f;
        float e=pane(O,N,f)+pane(O*vec3(-1.,1.,1.),N*vec3(-1.,1.,1.),f);
        vec4 a=vec4(c,0.);
        #ifdef ART
        a=texture2D(art,at);a.rgb*=c;
        #endif
        a.rgb*=.86+.16*patchy(p*17.)+.14*patchy(p*61.);
        // Less than half: the light meter of the film looks past it, at the ground.
        gl_FragColor=vec4(a.rgb*(soil*(e*2.6+.11)*day+vec3(1.,.93,.8)*lamps*.02),.4);
      }`})
  const shape=()=>({position:[],normal:[],uv:[],tint:[]})
  const face=(g,a,b,c,colour,uv=[[0,0],[0,0],[0,0]],normal=null)=>{
    const n=normal??unit(cross(sub(b,a),sub(c,a)));[a,b,c].forEach((p,i)=>{g.position.push(...p);g.normal.push(...n);g.uv.push(...uv[i]);g.tint.push(...colour)})
  }
  const quad=(g,a,b,c,d,colour,uv=[[0,0],[1,0],[1,1],[0,1]],n=null)=>{face(g,a,b,c,colour,[uv[0],uv[1],uv[2]],n);face(g,a,c,d,colour,[uv[0],uv[2],uv[3]],n)}
  const mesh=(g,material)=>{
    const b=new T.BufferGeometry();for(const [k,size] of [['position',3],['normal',3],['uv',2],['tint',3]])b.setAttribute(k,new T.Float32BufferAttribute(g[k],size))
    const m=new T.Mesh(b,material);m.frustumCulled=false;group.add(m);return m
  }

  // --- The wall, the frame and its screws --------------------------------------
  const wall=shape(),PAINT=[.30,.31,.29],EDGE=[.46,.46,.44],DARK=[.055,.055,.055]
  const hole=outline(0),n=hole.length
  const ring=(a,na,b,nb,colour)=>{for(let i=0;i<n;i++){const j=(i+1)%n;quad(wall,solid(a[i],na),solid(a[j],na),solid(b[j],nb),solid(b[i],nb),colour)}}
  // Out through the thickness of the wall, then the raised rim, then the wall.
  ring(outline(-.004),-.075,hole,0,DARK);ring(hole,0,outline(.004),.012,EDGE);ring(outline(.004),.012,outline(.026),.012,EDGE);ring(outline(.026),.012,outline(.030),0,EDGE)
  const far=outline(.030)
  {
    // The wall goes on in every direction, until it meets the hull.
    const steps=[.030,.10,.24,.5,1.0,1.9]
    for(let k=0;k+1<steps.length;k++){const a=k?outline(steps[k]):far,b=outline(steps[k+1]);ring(a,0,b,0,PAINT.map(v=>v*(1-.1*(k%2))))}
  }
  for(let i=0;i<21;i++){
    const o=outline(.015),f=(i+.5)/21*n,a=o[Math.floor(f)%n],b=o[(Math.floor(f)+1)%n],k=f%1,m=[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k],R=.0032
    const at=j=>solid([m[0]+Math.cos(j*Math.PI/3)*R,m[1]+Math.sin(j*Math.PI/3)*R],.0142),low=j=>solid([m[0]+Math.cos(j*Math.PI/3)*R*1.15,m[1]+Math.sin(j*Math.PI/3)*R*1.15],.012)
    for(let j=0;j<6;j++){face(wall,solid(m,.0142),at(j),at(j+1),[.62,.62,.6]);quad(wall,low(j),low(j+1),at(j+1),at(j),[.4,.4,.39])}
  }
  const fixed=wall.position.length/3
  // A grip above the window.
  const bar=(a,b,r,colour,sides=10)=>{
    const d=unit(sub(b,a)),x=unit(cross(d,Math.abs(d[1])>.8?[1,0,0]:[0,1,0])),y=cross(d,x),at=(p,i)=>{const w=i/sides*Math.PI*2;return add(add(p,x,Math.cos(w)*r),y,Math.sin(w)*r)}
    for(let i=0;i<sides;i++){const q=add(add([0,0,0],x,Math.cos((i+.5)/sides*Math.PI*2)),y,Math.sin((i+.5)/sides*Math.PI*2));quad(wall,at(a,i),at(a,i+1),at(b,i+1),at(b,i),colour,undefined,q)}
  }
  {const t=[-.10,.125],e=[.20,.135];bar(solid(t,.05),solid(e,.05),.009,[.55,.5,.2]);bar(solid(t,0),solid(t,.052),.008,EDGE);bar(solid(e,0),solid(e,.052),.008,EDGE)}

  // --- The panel ----------------------------------------------------------------
  const px=1024/PANEL.w*(quality==='low'?.5:1),[sheet,c]=canvas(Math.round(PANEL.w*px),Math.round(PANEL.h*px)),X=v=>v*px,Y=v=>(PANEL.h-v)*px
  c.fillStyle='#7d807c';c.fillRect(0,0,sheet.width,sheet.height)
  for(let i=0;i<2600;i++){c.fillStyle=i%2?'rgba(255,255,255,.018)':'rgba(0,0,0,.028)';const s=X(.1+2.2*((i*.6180339)%1)**3);c.fillRect((i*.7548776)%1*sheet.width,(i*.5698402)%1*sheet.height,s,s*(.3+(i*.381)%1))}
  const text=(t,x,y,size=1,colour='#eceae0',align='center')=>{c.fillStyle=colour;c.font=`600 ${X(size)}px "Helvetica Neue",Arial,sans-serif`;c.textAlign=align;c.textBaseline='middle';c.fillText(t,X(x),Y(y))}
  const well=(x,y,w,h,r=.6)=>{c.fillStyle='#141514';c.beginPath();c.roundRect(X(x-w/2),Y(y+h/2),X(w),X(h),X(r));c.fill();c.strokeStyle='rgba(225,225,215,.55)';c.lineWidth=X(.13);c.stroke()}
  const at=(x,y,n=0)=>{const a=PANEL.turn,q=[x/100,y/100];return [PANEL.at[0]+q[0]*Math.cos(a)+n*-Math.sin(a),PANEL.at[1]+q[1]-n*.0,PANEL.at[2]+q[0]*Math.sin(a)+n*Math.cos(a)]}
  const FRONT=unit([-Math.sin(PANEL.turn),0,Math.cos(PANEL.turn)])
  for(const [x,y] of [[1.4,1.4],[48.6,1.4],[1.4,86.6],[48.6,86.6],[25,86.6],[1.4,44],[48.6,44]]){c.fillStyle='#55575a';c.beginPath();c.arc(X(x),Y(y),X(.55),0,7);c.fill();c.strokeStyle='#26282a';c.lineWidth=X(.14);c.beginPath();c.moveTo(X(x-.35),Y(y+.2));c.lineTo(X(x+.35),Y(y-.2));c.stroke()}
  // The needles: how fast over the ground, forward and to the side.
  const NEEDLE={x:12,y:75,r:5.6}
  well(NEEDLE.x,NEEDLE.y,13.6,13.6,1);text('X POINTER',NEEDLE.x,83.6,1.15);text('FEET A SECOND',NEEDLE.x,66.9,.85)
  c.strokeStyle='#d9d7cc';c.lineWidth=X(.09)
  for(let i=-4;i<=4;i++){const d=i*NEEDLE.r/4,l=i%2?.45:.9;for(const [a,b,e,f] of [[-NEEDLE.r-.6,d,-NEEDLE.r-.6+l,d],[d,-NEEDLE.r-.6,d,-NEEDLE.r-.6+l]]){c.beginPath();c.moveTo(X(NEEDLE.x+a),Y(NEEDLE.y+b));c.lineTo(X(NEEDLE.x+e),Y(NEEDLE.y+f));c.stroke()}}
  text('20',NEEDLE.x-NEEDLE.r-.1,NEEDLE.y+NEEDLE.r+.75,.75);text('20',NEEDLE.x+NEEDLE.r+.1,NEEDLE.y-NEEDLE.r-.1+.8,.75)
  // Height and descent, each on a tape that runs past a line.
  const TAPE={y:69,h:21,w:5.4,alt:30.5,rate:39.5}
  for(const [x,t] of [[TAPE.alt,'ALT'],[TAPE.rate,'ALT RATE']]){well(x,TAPE.y,TAPE.w+1,TAPE.h+1);text(t,x,81.6,1.15);text('FEET',x,56.6,.85)}
  // The ball, the lamps, the clock and the display of the computer.
  const BALL={x:14,y:52.8,r:8.2}
  c.fillStyle='#101110';c.beginPath();c.arc(X(BALL.x),Y(BALL.y),X(BALL.r+1.5),0,7);c.fill();c.strokeStyle='rgba(225,225,215,.55)';c.lineWidth=X(.13);c.stroke()
  const LAMPS=[['contact',47.0,77.5,'LUNAR','CONTACT'],['low',47.0,70.2,'DES','QTY']]
  for(const [,x,y] of LAMPS)well(x,y,4.6,4.6,.5)
  const BOX={x:32,y:29,w:33,h:31}
  well(BOX.x,BOX.y-2,BOX.w,BOX.h,.8)
  text('MISSION TIME',9,33.6,.95);text('WHAT THE COMPUTER SHOWS',BOX.x,43.9,.95)
  text('RECONSTRUCTED AND SIMPLIFIED',25,3.2,.85,'#cfcdc2')
  const art=texture(sheet);uniforms.art.value=art
  const board=shape();quad(board,at(0,0),at(PANEL.w,0),at(PANEL.w,PANEL.h),at(0,PANEL.h),[1,1,1],undefined,FRONT)
  const edge=shape()
  const boardMesh=mesh(board,inside({art:{value:art}},{ART:1}))
  for(const [a,b] of [[[0,0],[PANEL.w,0]],[[PANEL.w,0],[PANEL.w,PANEL.h]],[[PANEL.w,PANEL.h],[0,PANEL.h]],[[0,PANEL.h],[0,0]]])quad(wall,at(...a),at(...b),at(...b,-.12),at(...a,-.12),EDGE)

  // --- What lights up or moves ------------------------------------------------
  // Tapes, digits and lamps give light of their own: small amounts of it, since the
  // eye is used to the ground outside.
  const glow=(map,k,more={})=>new T.ShaderMaterial({uniforms:{map:{value:map},k:{value:k},shift:{value:new T.Vector4(0,0,1,1)},...more},transparent:true,depthWrite:false,
    blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,
    vertexShader:'uniform vec4 shift;varying vec2 at;void main(){at=uv*shift.zw+shift.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'uniform sampler2D map;uniform float k;varying vec2 at;void main(){vec4 a=texture2D(map,at);gl_FragColor=vec4(a.rgb*a.a*k,a.a);}'})
  const plane=(x,y,w,h,material,lift=.004,order=3)=>{const g=shape();quad(g,at(x-w/2,y-h/2,lift),at(x+w/2,y-h/2,lift),at(x+w/2,y+h/2,lift),at(x-w/2,y+h/2,lift),[1,1,1],undefined,FRONT);const m=mesh(g,material);m.renderOrder=order;return m}
  // One turn of the tape: a span of values, seen through a window of 'open' of them.
  function band(x,{from,to,step,every,open,write}){
    const length=(to-from)/open*TAPE.h,k=quality==='low'?18:30,w=Math.round(TAPE.w*k),h=Math.min(4096,Math.round(length*k)),s=h/length,[e,g]=canvas(w,h)
    g.fillStyle='#e6e3d6';g.fillRect(0,0,w,h);g.fillStyle='#15160f';g.textAlign='right';g.textBaseline='middle';g.font=`700 ${Math.round(1.55*s)}px "Helvetica Neue",Arial,sans-serif`
    for(let v=from;v<=to+1e-6;v+=step){
      const y=h-(v-from)/(to-from)*h,big=Math.abs(v/every-Math.round(v/every))<1e-6
      g.fillRect(0,y-.06*s,(big?1.1:.6)*s,.12*s);if(big)g.fillText(write(v),w-.35*s,Math.min(h-.8*s,Math.max(.8*s,y)))
    }
    const map=texture(e);map.wrapS=map.wrapT=T.ClampToEdgeWrapping
    const m=glow(map,.055),share=open/(to-from);m.uniforms.shift.value.set(0,0,1,share);plane(x,TAPE.y,TAPE.w,TAPE.h,m)
    return v=>{m.uniforms.shift.value.y=clamp((v-from)/(to-from)-share/2,-share/2,1-share/2)}
  }
  const height=band(TAPE.alt,{from:-60,to:1000,step:10,every:50,open:170,write:v=>v<0?'':String(Math.round(v))})
  const rate=band(TAPE.rate,{from:-40,to:20,step:1,every:5,open:19,write:v=>v>0?'+'+Math.round(v):String(Math.round(v))})
  const plain=(colour)=>new T.MeshBasicMaterial({color:new T.Color().setRGB(...colour)})
  for(const x of [TAPE.alt,TAPE.rate]){const g=shape();quad(g,at(x-TAPE.w/2,TAPE.y-.07,.0052),at(x+TAPE.w/2,TAPE.y-.07,.0052),at(x+TAPE.w/2,TAPE.y+.07,.0052),at(x-TAPE.w/2,TAPE.y+.07,.0052),[1,1,1],undefined,FRONT);const m=mesh(g,plain([.10,.035,.008]));m.renderOrder=4}
  const needle=tall=>{const g=shape(),r=NEEDLE.r+.4,a=tall?[.075,r]:[r,.075],p=(u,v)=>at(NEEDLE.x+u,NEEDLE.y+v,.0052).map((q,i)=>q-at(NEEDLE.x,NEEDLE.y,.0052)[i]);quad(g,p(-a[0],-a[1]),p(a[0],-a[1]),p(a[0],a[1]),p(-a[0],a[1]),[1,1,1],undefined,FRONT);const m=mesh(g,plain([.07,.065,.05]));m.renderOrder=4;return m}
  const across=needle(true),along=needle(false)
  const place=(m,u,v)=>m.position.set(...at(NEEDLE.x+u,NEEDLE.y+v,.0052))
  // The ball stays level while the ship leans: light above, dark below.
  const [skin,b]=canvas(512,256);b.fillStyle='#b9b7ab';b.fillRect(0,0,512,128);b.fillStyle='#1b1c1a';b.fillRect(0,128,512,128)
  for(let i=-8;i<=8;i++){const y=128-i*256/18;b.fillStyle=i>0?'#1b1c1a':'#d8d6ca';b.fillRect(0,y-.7,512,i?1.4:3);if(i&&i%2===0){b.font='700 11px Arial';b.textAlign='center';b.textBaseline='middle';for(let q=0;q<8;q++)b.fillText(String(Math.abs(i)*10),q*64+32,y-7)}}
  for(let q=0;q<24;q++){b.fillStyle='rgba(120,118,108,.7)';b.fillRect(q*512/24,0,1,256)}
  const ballSkin=texture(skin),ball=new T.Mesh(new T.SphereGeometry(BALL.r/100,40,24),new T.ShaderMaterial({uniforms:{map:{value:ballSkin}},
    vertexShader:'varying vec2 at;varying vec3 n;void main(){at=uv;n=normalize(normalMatrix*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'uniform sampler2D map;varying vec2 at;varying vec3 n;void main(){gl_FragColor=vec4(texture2D(map,at).rgb*.05*(.25+.75*max(n.z,0.)),1.);}'}))
  ball.position.set(...at(BALL.x,BALL.y,-.035));ball.rotation.order='ZXY';group.add(ball)
  {const g=shape(),l=.0535;for(const s of [-1,1])quad(g,at(BALL.x+s*2.2-1,BALL.y-.12,l),at(BALL.x+s*2.2+1,BALL.y-.12,l),at(BALL.x+s*2.2+1,BALL.y+.12,l),at(BALL.x+s*2.2-1,BALL.y+.12,l),[1,1,1],undefined,FRONT);quad(g,at(BALL.x-.14,BALL.y-.14,l),at(BALL.x+.14,BALL.y-.14,l),at(BALL.x+.14,BALL.y+.14,l),at(BALL.x-.14,BALL.y+.14,l),[1,1,1],undefined,FRONT);mesh(g,plain([.12,.05,.01])).renderOrder=4}
  // The lamps: blue when a probe has touched the ground, amber when fuel runs low.
  const lamp={}
  for(const [name,x,y,one,two] of LAMPS){
    const [e,g]=canvas(128,128);g.fillStyle=name==='contact'?'#8fc4ff':'#ffb65e';g.fillRect(0,0,128,128);g.fillStyle='#0a0d10';g.font='700 27px Arial';g.textAlign='center';g.textBaseline='middle';g.fillText(one,64,46);g.fillText(two,64,82)
    const m=glow(texture(e),.012);plane(x,y,3.9,3.9,m);lamp[name]=m.uniforms.k
  }
  // The digits: drawn again only when one of them has changed.
  const [face0,d]=canvas(512,480),digits=texture(face0,false);let written=''
  plane(BOX.x,BOX.y-2,BOX.w-1.6,BOX.h-1.6,glow(digits,.30))
  const [clock0,q]=canvas(256,64),clocks=texture(clock0,false);plane(9,36.2,11.4,2.85,glow(clocks,.22));let told=''
  function show(program,rows){
    const key=program+rows.join();if(key===written)return
    written=key;d.clearRect(0,0,512,480)
    d.fillStyle='#4a5a50';d.font='600 21px Arial';d.textAlign='left';d.fillText('PROG',360,34);d.textAlign='right'
    d.fillStyle='#8dffb0';d.font='700 52px "Courier New",monospace';d.fillText(program,480,84)
    rows.forEach(([name,value],i)=>{const y=172+i*118;d.fillStyle='#33443a';d.fillRect(24,y-66,464,3);d.fillStyle='#7d9486';d.font='600 23px Arial';d.textAlign='left';d.fillText(name,28,y-34);d.fillStyle='#8dffb0';d.font='700 72px "Courier New",monospace';d.textAlign='right';d.fillText(value,484,y+34)})
    digits.needsUpdate=true
  }
  function tell(t){if(t===told)return;told=t;q.clearRect(0,0,256,64);q.fillStyle='#ffd9a0';q.font='700 44px "Courier New",monospace';q.textAlign='center';q.textBaseline='middle';q.fillText(t,128,34);clocks.needsUpdate=true}

  // --- The marks on the glass ---------------------------------------------------
  // A line down the pane with a mark for every two degrees, drawn on both panes.
  // Where they cover each other, the eye is at its place.
  const lines=shape(),W=.00042
  const stroke=(a,b,deep,w=W)=>{const s=unit(sub(b,a)),x=cross(N,s).map(v=>v*w);quad(lines,sub(a,x),add(a,x),add(b,x),sub(b,x),[1,1,1],undefined,N)}
  for(const deep of [.012,.045]){
    for(let a=2;a<62;a+=2)stroke(mark(a,deep),mark(a+2,deep),deep)
    for(let a=2;a<=62;a+=2){const l=a%10===0?.040:.022;stroke(mark(a,deep,-l),mark(a,deep,a%10===0?l:0),deep)}
  }
  const scratch=new T.MeshBasicMaterial({color:new T.Color().setRGB(.16,.155,.14),transparent:true,opacity:.62,depthWrite:false,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor})
  const scale=mesh(lines,scratch);scale.renderOrder=7
  const label=(t,wide=2)=>{
    const [e,g]=canvas(64*wide,64);g.fillStyle='#fff';g.font='700 50px "Helvetica Neue",Arial,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(t,32*wide,34);return texture(e)
  }
  const numbers=[]
  function write(t,a,aside,size,k,colour=[1,1,1]){
    const o=mark(a,.012,aside),right=unit(cross([0,1,0],unit(sub(EYE,o)))),up=unit(cross(unit(sub(EYE,o)),right)),g=shape(),h=size/2
    const p=(u,v)=>add(add(o,right,u*size),up,v*h);quad(g,p(-1,-1),p(1,-1),p(1,1),p(-1,1),[1,1,1],undefined,N)
    const m=glow(label(t),k);m.fragmentShader=m.fragmentShader.replace('a.rgb*a.a*k',`vec3(${colour.map(v=>v.toFixed(3))})*a.a*k`);const o2=mesh(g,m);o2.renderOrder=7;numbers.push(o2);return m.uniforms.k
  }
  for(let a=10;a<=60;a+=10)write(String(a),a,.085,.0075,.17)
  // The museum's hand: it lights the mark that Aldrin reads out.
  const pointer={}
  for(const a of [33,35]){
    const g=shape(),keep=lines.position.length
    const s=(x,y)=>{const e=unit(sub(y,x)),w=cross(N,e).map(v=>v*.0009);quad(g,sub(x,w),add(x,w),add(y,w),sub(y,w),[1,1,1],undefined,N)}
    s(mark(a,.011,-.075),mark(a,.011,.05))
    const m=new T.MeshBasicMaterial({color:new T.Color().setRGB(.95,.55,.18),transparent:true,opacity:0,depthWrite:false,side:T.DoubleSide,blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor})
    const line=mesh(g,m);line.renderOrder=8;pointer[a]={m,k:write(String(a),a,.10,.0105,0,[.95,.55,.18])}
  }
  // The right window is the left one in a mirror. The two walls meet in the middle.
  {
    const q=wall.position,n=wall.normal,count=q.length/3
    for(let i=0;i<q.length;i+=3)if(i/3<fixed)q[i]=Math.min(q[i],0)
    for(let i=0;i<count;i+=3)if(i<fixed)for(const k of [0,2,1]){
      const v=(i+k)*3;q.push(-q[v],q[v+1],q[v+2]);n.push(-n[v],n[v+1],n[v+2]);wall.uv.push(0,0);wall.tint.push(wall.tint[v],wall.tint[v+1],wall.tint[v+2])
    }
  }
  // The hull: a round room that lies on its side, a floor and a wall behind.
  {
    const R=1.17,sides=44,mid=.98,from=.75,paint=PAINT.map(v=>v*.8),p=i=>[Math.sin(i/sides*Math.PI*2)*R,mid+Math.cos(i/sides*Math.PI*2)*R]
    // How far it reaches forward: to the wall with the window.
    const back=i=>[...p(i),from],front=i=>{const [x,y]=p(i);return [x,y,(dot(N,O)+N[0]*Math.abs(x)-N[1]*y)/N[2]]}
    for(let i=0;i<sides;i++){quad(wall,back(i),back(i+1),front(i+1),front(i),i%4?paint:paint.map(v=>v*.8));face(wall,[0,mid,from],back(i),back(i+1),paint)}
    const y=EYE[1]-1.62;quad(wall,[-1.2,y,from],[1.2,y,from],[1.2,y,-1.6],[-1.2,y,-1.6],DARK.map(v=>v*2))
  }
  mesh(wall,inside())
  // Rows of breakers at both sides. They stand for the real ones without naming any.
  {
    const [e,g]=canvas(512,256);g.fillStyle='#72756f';g.fillRect(0,0,512,256)
    for(let row=0;row<4;row++){
      g.fillStyle='rgba(20,21,20,.5)';g.fillRect(14,64*row+60,484,1.5)
      for(let i=0;i<17;i++){
        const x=30+i*28.2,y=64*row+34;if((i*7+row*5)%11===3)continue
        g.fillStyle='#24262a';g.beginPath();g.arc(x,y,8.5,0,7);g.fill();g.fillStyle='#cfcdc3';g.beginPath();g.arc(x,y,6,0,7);g.fill();g.fillStyle='#1c1d1e';g.beginPath();g.arc(x+.8,y+.8,4.4,0,7);g.fill()
        g.fillStyle='rgba(232,230,220,.75)';for(let k=0;k<2;k++)g.fillRect(x-9+((i+k)%3),y-22+k*5,11+((i*3+row+k*4)%8),2)
      }
    }
    const map=texture(e),rows=shape(),both=(a,b,c,d,n)=>{for(const m of [1,-1])quad(rows,...[a,b,c,d].map(v=>[v[0]*m,v[1],v[2]]),[1,1,1],undefined,[n[0]*m,n[1],n[2]])}
    both([-1.09,.98,-.28],[-1.09,.98,-1.12],[-1.0,1.40,-1.12],[-1.0,1.40,-.28],unit([1,.25,0]))
    mesh(rows,inside({art:{value:map}},{ART:1})).userData.map=map
  }
  // The stick under the right hand. It leans as the ship is told to.
  const stick=new T.Group();stick.position.set(EYE[0]+.27,EYE[1]-.60,EYE[2]-.40)
  {
    const g=shape(),turned=(list,colour)=>{for(let k=0;k+1<list.length;k++)for(let i=0;i<12;i++){const [r,y]=list[k],[R,Y]=list[k+1],a=i/6*Math.PI,b=(i+1)/6*Math.PI,m=(a+b)/2;quad(g,[Math.cos(a)*r,y,Math.sin(a)*r],[Math.cos(b)*r,y,Math.sin(b)*r],[Math.cos(b)*R,Y,Math.sin(b)*R],[Math.cos(a)*R,Y,Math.sin(a)*R],colour,undefined,[Math.cos(m),0,Math.sin(m)])}}
    turned([[.020,0],[.017,.02],[.017,.045],[.021,.07],[.019,.10],[.022,.125],[.017,.145],[.001,.150]],[.10,.10,.10])
    const m=mesh(g,inside({base:{value:new T.Vector3(...stick.position)}},{BASE:1}));group.remove(m);stick.add(m);group.add(stick)
    const box=shape(),b=.045,h=-.09;for(let i=0;i<4;i++){const c=[[-b,-b],[b,-b],[b,b],[-b,b]],p=c[i],q=c[(i+1)%4],o=[EYE[0]+.27,EYE[1]-.60,EYE[2]-.40];quad(box,[o[0]+p[0],o[1]+h,o[2]+p[1]],[o[0]+q[0],o[1]+h,o[2]+q[1]],[o[0]+q[0]*.7,o[1],o[2]+q[1]*.7],[o[0]+p[0]*.7,o[1],o[2]+p[1]*.7],EDGE.map(v=>v*.5))}
    mesh(box,inside())
  }
  const owned=[];group.traverse(o=>{if(o.isMesh)owned.push(o)})

  let lit={33:0,35:0}
  return {
    group,stick,
    // Metres and metres a second; angles in radians; 'program' and 'clock' as text.
    set({height:h=0,descent=0,forward=0,right=0,lean=0,roll=0,heading=0,clock='',program='66',contact=false,low=false,point=0,fore=0,aside=0},dt=1/60){
      stick.rotation.set(-fore*.24,0,-aside*.24)
      height(feet(h));rate(-feet(descent))
      const r=NEEDLE.r,limit=v=>clamp(feet(v)/20,-1,1)*r
      place(across,limit(right),0);place(along,0,limit(forward))
      ball.rotation.set(-lean,PANEL.turn*0-heading,roll)
      lamp.contact.value=contact?.85:.012;lamp.low.value=low?.6:.012
      tell(clock)
      const sign=(v,n=5)=>(v<-.5?'-':'+')+String(Math.min(99999,Math.round(Math.abs(v)))).padStart(n,'0')
      // While the computer lands by itself it shows where, and later the speed.
      show(program,[program==='64'?['LANDING POINT, DEGREES DOWN',point?String(point):'--']:['FORWARD, FEET A SECOND',sign(feet(forward))],['UP OR DOWN, FEET A SECOND',sign(-feet(descent))],['HEIGHT, FEET',sign(feet(h))]])
      for(const a of [33,35]){lit[a]+=((point===a?1:0)-lit[a])*Math.min(1,dt*5);pointer[a].m.opacity=.95*lit[a];pointer[a].k.value=.95*lit[a]}
    },
    // How bright the ground outside is, against a full view of it.
    light(k){uniforms.day.value=k},
    dispose(){for(const o of owned){o.geometry.dispose();o.material.uniforms?.map?.value?.dispose?.();o.material.dispose()}art.dispose()}
  }
}
