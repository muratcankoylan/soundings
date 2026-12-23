// The ascent stage: the upper half of Eagle, in which two people lived for a
// day and flew home. Lander frame: metres, x to crew left, y up, z to the front.
//
// Most corners below were measured on photographs of the walk (AS11-40-5862 to
// 5962), good to two or three centimetres once settle() has set them right. What
// no photograph shows, such as the backs of plates, is reconstructed.
// Sizes: Apollo News Reference, https://apollojournals.org/alsj/LM04_Lunar_Module_ppLV1-17.pdf
//   and https://apollojournals.org/alsj/CSM08_LM_&_SLA_Overview_pp61-68.pdf
// Structure: NASA TN D-7084, https://apollojournals.org/alsj/tnd7084-LM-StructuralSubsystem.pdf
// Windows: https://www.lpi.usra.edu/lunar/documents/apolloSpacecraftWindows.pdf
// Thrusters: https://www.enginehistory.org/Rockets/RPE09.45/RPE09.45.shtml
// Docking target: https://www.nasa.gov/wp-content/uploads/static/history/alsj/a11/LM_NewsRefCPE10-11.pdf
// Radar: NASA TN D-6849, https://ntrs.nasa.gov/api/citations/19720016521/downloads/19720016521.pdf
// Steerable antenna: https://ntrs.nasa.gov/api/citations/19720023255/downloads/19720023255.pdf
import {dice,parse,HATCH,INSIDE,LIFTOFF} from './frame.js'

// The hatch was drawn partly closed at about this time, so that nobody could be
// locked out: Apollo 11 Lunar Surface Journal, 'One Small Step'.
const AJAR=parse('109:41:00')
const add=(a,b,k=1)=>[a[0]+b[0]*k,a[1]+b[1]*k,a[2]+b[2]*k]
const mix=(a,b,k)=>[a[0]+(b[0]-a[0])*k,a[1]+(b[1]-a[1])*k,a[2]+(b[2]-a[2])*k]
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
const unit=a=>{const l=Math.hypot(a[0],a[1],a[2])||1;return [a[0]/l,a[1]/l,a[2]/l]}
const far=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
const face=(a,b,c)=>unit(cross(add(b,a,-1),add(c,a,-1)))
const ease=x=>x<=0?0:x>=1?1:x*x*(3-2*x)
// The same shape on the other side of the lander, still facing outward.
const side=(s,list)=>s>0?list:list.map(([x,y,z])=>[-x,y,z]).reverse()
// Corners in the order that makes the face look toward 'way'.
const look=(list,way)=>dot(face(list[0],list[1],list[2]),way)<0?[...list].reverse():list
// A place along a bent line, k from 0 to 1.
const along=(line,k)=>{const s=Math.min(line.length-1.0001,k*(line.length-1)),i=s|0;return mix(line[i],line[i+1],s-i)}
// A row between the rows of a table, by the first number of each.
const between=(rows,y)=>{let i=0;while(i<rows.length-2&&(y-rows[i+1][0])*(rows[1][0]-rows[0][0])>0)i++;const a=rows[i],b=rows[i+1],k=(y-a[0])/(b[0]-a[0]);return a.map((v,j)=>v+(b[j]-v)*k)}

// Folds in thin sheet, of the same kind as folds() in shapes.js: tilted planes, of
// which the topmost is the surface. All of them come from one table of random
// cells here, because this half asks for some ten thousand places.
const cells=new Float32Array(32*32*5),luck=dice(7)
for(let i=0;i<cells.length;i+=5){cells[i]=.15+.7*luck();cells[i+1]=.15+.7*luck();for(let k=2;k<5;k++)cells[i+k]=luck()*2-1}
const folds=(seed,{size,depth})=>(u,v)=>{
  const x=u/size,y=v/size,i=Math.floor(x),j=Math.floor(y),fx=x-i,fy=y-j;let high=-1
  for(let b=-1;b<2;b++)for(let a=-1;a<2;a++){
    const k=((j+b+seed*13&31)*32+(i+a+seed*7&31))*5,dx=fx-a-cells[k],dy=fy-b-cells[k+1],h=cells[k+4]*.35+(cells[k+2]*dx+cells[k+3]*dy)*.8-(dx*dx+dy*dy)*.9
    if(h>high)high=h
  }
  return depth*Math.min(1.2,high)
}
// A number from 0 to 1 that is the same for all places in one patch.
const blot=(x,y)=>{
  const i=Math.floor(x),j=Math.floor(y);let best=9,r=0
  for(let b=-1;b<2;b++)for(let a=-1;a<2;a++){const k=((j+b&31)*32+(i+a&31))*5,dx=x-i-a-cells[k],dy=y-j-b-cells[k+1],d=dx*dx+dy*dy;if(d<best){best=d;r=cells[k+4]*.5+.5}}
  return r
}
// The four corners of a small bump.
const QUARTER=[0,1,2,3].map(i=>[Math.cos(i*Math.PI/2+.4),Math.sin(i*Math.PI/2+.4)])

// The knobs beside the drum, crew left and crew right.
const KNOBS=[[1.215,4.404,1.004],[-1.245,4.423,.917]]
// The middle of the rim of the steerable dish, found in five photographs.
const DISH=[-2.226,6.067,-.282]
// Most corners below were read through cameras that had been solved one by one.
// When all 118 photographs of the walk were solved together, the near cameras
// turned out to have stood up to a degree and a half askew. These moves, in
// centimetres, bring the edges of each part onto every photograph that shows it.
// The front of the cabin and the bay behind bend a little as a whole: the first
// row is for their middle, then so much more for each metre of x, y and z. Each
// group of rockets moves by itself: front left, front right, aft left, aft right,
// as the crew sees it. After that all four stand equally far out and equally
// high, to three centimetres, which nothing here had asked for. The tanks between
// front and bay come in and forward on both sides alike, but the one on crew left
// stands further out than the other: AS11-40-5893.
const FRONT=[[-1.2,.8,-3.9],[.9,1.5,2],[-1.3,.8,-2],[-2.1,-.8,.8]],BAY=[[3,-.7,.3],[-2.1,.2,-.1],[-1.9,.1,-.8],[0,1.5,1.8]],GROUPS=[[-.4,4.6,-2.8],[2.6,-3.7,-.3],[-3.5,-.5,5],[5.1,-1.2,3.1]],TANKS=[-3.6,.8,2.6],LEFT=[2.6,0,-.6]
function settle(p,n){
  for(let k=0;k<n*3;k+=3){
    const x=p[k],y=p[k+1],z=p[k+2],ahead=z>0,w=.01*ease(ahead?(z-.8)/.45:(-.84-z)/.12)
    const t=.01*(ease((.8-z)/1.1)-ease((-.84-z)/.12))*ease((Math.abs(x)-.9)/.35)*ease((6.05-y)/.25)
    for(let e=0;t&&e<3;e++)p[k+e]+=t*(TANKS[e]*(e||x>0?1:-1)+LEFT[e]*ease((x-1.5)/.9))
    if(!w)continue
    const m=ahead?FRONT:BAY,own=GROUPS[(ahead?0:2)+(x<0?1:0)],g=ease((Math.abs(x)-1.28)/.2),h=Math.min(y,6.1)-4.8,l=z-(ahead?1.7:-1.4)
    for(let e=0;e<3;e++)p[k+e]+=w*(g*own[e]+(1-g)*(m[0][e]+m[1][e]*x+m[2][e]*h+m[3][e]*l))
  }
  return p
}
// Paints for what is too small for a covering of its own: linear reflectance.
// The pale plates of the aft bay have .21, so white things are held down beside
// them. Film lost them in a glare, but not all of them.
const CREAM=[.36,.33,.27],PALE=[.3,.29,.275],WHITE=[.66,.65,.61],GREY=[.2,.2,.21],SILVER=[.34,.34,.35],
  DARK=[.03,.028,.029],COAL=[.01,.01,.01],RIVET=[.165,.135,.12],SHY=[.4,.4,.4],BRIGHT=[.6,.59,.56],COOL=[.21,.215,.195],WARM=[.208,.203,.17],
  // Tape of dark film. Where it is thin it glows amber.
  RUST=[.036,.017,.009],AMBER=[.115,.052,.013],
  // Orange film in the shade, with the share of each tone.
  REDFILM=[[.34,[.17,.034,.018]],[.33,[.115,.021,.012]],[.33,[.075,.013,.009]]],SILL=[[.4,[.3,.085,.037]],[.35,[.265,.073,.031]],[.25,[.335,.1,.045]]],
  // Foil as metal: clean, dull, under film, and stained.
  FOIL=[.64,.62,.6],DULL=[.42,.4,.38],BRONZE=[.36,.285,.25],STAIN=[.3,.13,.035]

// The work in steps, like those of the lower half.
export function* steps({T,group,foil,matter,quality,at,sun,sky}){
  const low=quality==='low',dense=low?.5:quality==='high'?1.6:1
  // What flies away at the end, and what stays behind on the descent stage.
  const goes=new T.Group(),stays=new T.Group()
  goes.name='Ascent stage';stays.name='Plume deflectors';group.add(goes,stays)
  const paint=matter({vertexColors:true,roughness:.78});paint.name='upper_paint'
  const metal=matter({vertexColors:true,metalness:.9,roughness:.32});metal.name='upper_metal'
  const bare=(rgb=FOIL)=>({on:metal,rgb}),roll=dice(1969);let seed=11
  // A covering of foil.js in another state: its own colour and polish, the same
  // creases, and the same program on the graphics card. 'whole' is the share that
  // shines like metal, the rest is haze.
  function like(name,label,rgb,roughness,tilt=1,whole=1,rest){
    const a=foil(name),m=matter({color:new T.Color().setRGB(...rgb),metalness:a.metalness*whole,roughness,normalMap:a.normalMap,normalScale:a.normalScale.clone().multiplyScalar(tilt),...rest})
    m.name='upper_'+label;m.defines={...a.defines};m.onBeforeCompile=a.onBeforeCompile;m.customProgramCacheKey=a.customProgramCacheKey
    return {on:m,rgb:[1,1,1]}
  }
  // The black panels shimmer more than those of the descent stage, the tan ones are
  // duller. The foil of the thruster groups is satin in front, where stains of amber
  // film lie on it, and sharp behind.
  const black=like('inconel_black','black',[.04,.036,.042],.42,1,1,{vertexColors:true}),satin=like('foil_silver','satin',[.42,.39,.375],.38,.9,.88,{vertexColors:true}),crisp=like('foil_silver','crisp',[.53,.51,.5],.31,1,.92),
    // The film beside the hatch is drawn smoother than that of the descent stage.
    copper=like('kapton_copper','film',[.72,.3,.215],.17,.55),
    sheet=like('aluminium_grey','sheet',[.56,.54,.6],.22,1.8,1.15,{vertexColors:true}),lavender=like('panel_lavender','lavender',[.04,.0305,.038],.5),tanned=like('panel_tan','tan',[.34,.287,.235],.85,1,1,{vertexColors:true}),
    // Coated glass that turns the sunlit ground pale blue.
    coated=like('window_glass','glass',[.48,.51,.95],.07,.6,1,{transparent:true,opacity:.45,side:T.DoubleSide,forceSinglePass:true})
  // On the underside of the groups the same foil is burnt brown, no two faces alike.
  const burnt={on:satin.on,rgb:[.62,.39,.33]},scorched=()=>{const k=.4+1.1*roll();return [.62*k,.39*k,.33*k]}
  // The bells behind are satin steel: the Sun is one thin line on them.
  const polish={on:matter({vertexColors:true,metalness:.86,roughness:.17}),rgb:WHITE};polish.on.name='upper_bell'

  // --- Pencils ---------------------------------------------------------------
  // Everything is written straight into the arrays that go to the graphics card,
  // one set for each covering: place, normal, metres on the covering, colour.
  // This half has some thirty thousand corners and must stand in a blink.
  let pens=new Map()
  function pen(what){
    const m=typeof what==='string'?foil(what):Array.isArray(what)?paint:what.on
    let q=pens.get(m)
    if(!q){const n=m===paint||m===metal?low?9e3:quality==='high'?48e3:32e3:4e3;pens.set(m,q={n:0,i:0,p:new Float32Array(n*3),q:new Float32Array(n*3),uv:new Float32Array(n*2),c:m.vertexColors?new Float32Array(n*3):null,index:new Uint32Array(n*3),rgb:WHITE})}
    q.rgb=Array.isArray(what)?what:what.rgb??WHITE
    return q
  }
  const more=a=>{const b=new a.constructor(a.length*2);b.set(a);return b}
  function corner(q,x,y,z,a,b,c,u,v,rgb=q.rgb){
    const n=q.n++,k=n*3
    if(k>=q.p.length){q.p=more(q.p);q.q=more(q.q);q.uv=more(q.uv);if(q.c)q.c=more(q.c)}
    q.p[k]=x;q.p[k+1]=y;q.p[k+2]=z;q.q[k]=a;q.q[k+1]=b;q.q[k+2]=c;q.uv[n*2]=u;q.uv[n*2+1]=v
    if(q.c){q.c[k]=rgb[0];q.c[k+1]=rgb[1];q.c[k+2]=rgb[2]}
    return n
  }
  function three(q,a,b,c){if(q.i+3>q.index.length)q.index=more(q.index);q.index[q.i++]=a;q.index[q.i++]=b;q.index[q.i++]=c}
  const four=(q,a,b,c,d)=>{three(q,a,b,c);three(q,a,c,d)}
  // One mesh for each covering. In front Eagle looks down its own long shadow, and
  // less light comes back from there than from open ground: matt things are darker,
  // the lower the more. AS11-40-5862 and 5866.
  function close(to,front=to===goes){
    for(const [m,q] of pens){
      if(to===goes)settle(q.p,q.n)
      if(front&&(m===paint||m===tanned.on))for(let i=0;i<q.n*3;i+=3){const k=1-.42*ease(q.q[i+2]*1.6-.3)*ease(8-q.p[i+1]*1.25);for(let j=i;j<i+3;j++)q.c[j]*=k}
      const g=new T.BufferGeometry(),give=(name,list,size)=>g.setAttribute(name,new T.BufferAttribute(list.slice(0,q.n*size),size))
      give('position',q.p,3);give('normal',q.q,3);give('uv',q.uv,2);if(q.c)give('color',q.c,3)
      g.setIndex(new T.BufferAttribute(q.n>65535?q.index.slice(0,q.i):new Uint16Array(q.index.subarray(0,q.i)),1))
      to.add(new T.Mesh(g,m))
    }
    pens=new Map()
  }

  // A surface given by a formula, f(u,v), both from 0 to 1. Seen from its front
  // u runs to the right and v upward. With 'facets' every face stays flat.
  // 'tint' gives a colour of its own to a place, or to a flat face, which is told
  // where in the lander it stands.
  function weave(f,nu,nv,what,{facets=false,uv=null,tint=null,blur=false}={}){
    const q=pen(what),w=nu+1,n=w*(nv+1),p=new Float32Array(n*3),m=facets?null:new Float32Array(n*3),first=q.n
    for(let j=0,k=0;j<=nv;j++)for(let i=0;i<=nu;i++){const a=f(i/nu,j/nv);p[k++]=a[0];p[k++]=a[1];p[k++]=a[2]}
    if(!uv){
      const gap=(a,b)=>Math.hypot(p[a*3]-p[b*3],p[a*3+1]-p[b*3+1],p[a*3+2]-p[b*3+2]),row=(nv>>1)*w,column=nu>>1
      uv=[roll()*3,roll()*3,0,0]
      for(let i=0;i<nu;i++)uv[2]+=gap(row+i,row+i+1)
      for(let j=0;j<nv;j++)uv[3]+=gap(j*w+column,(j+1)*w+column)
    }
    const put=(k,x,y,z,rgb)=>corner(q,p[k*3],p[k*3+1],p[k*3+2],x,y,z,uv[0]+k%w/nu*uv[2],uv[1]+(k/w|0)/nv*uv[3],rgb)
    const lean=(k,X,Y,Z)=>{m[k]+=X;m[k+1]+=Y;m[k+2]+=Z}
    // A tint belongs to a whole facet, or with 'blur' to each corner.
    const hue=blur?Array.from({length:n},(_,k)=>tint(uv[0]+k%w/nu*uv[2],uv[1]+(k/w|0)/nv*uv[3],p[k*3],p[k*3+1],p[k*3+2])):null
    function tri(a,b,c,rgb){
      const x=p[a*3],y=p[a*3+1],z=p[a*3+2],bx=p[b*3]-x,by=p[b*3+1]-y,bz=p[b*3+2]-z,cx=p[c*3]-x,cy=p[c*3+1]-y,cz=p[c*3+2]-z
      const X=by*cz-bz*cy,Y=bz*cx-bx*cz,Z=bx*cy-by*cx
      if(facets){const l=Math.hypot(X,Y,Z);if(l>1e-9)three(q,put(a,X/l,Y/l,Z/l,hue?hue[a]:rgb),put(b,X/l,Y/l,Z/l,hue?hue[b]:rgb),put(c,X/l,Y/l,Z/l,hue?hue[c]:rgb));return}
      lean(a*3,X,Y,Z);lean(b*3,X,Y,Z);lean(c*3,X,Y,Z);three(q,first+a,first+b,first+c)
    }
    // Every other diagonal the other way, or all creases would lean together.
    const own=(i,j,k)=>facets&&tint&&!blur?tint(uv[0]+i/nu*uv[2],uv[1]+j/nv*uv[3],p[k*3],p[k*3+1],p[k*3+2]):undefined
    for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){const k=j*w+i,one=own(i+.4,j+.4,k),two=own(i+.6,j+.6,k+w+1);if(i*7+j*3&1){tri(k,k+1,k+w+1,one);tri(k,k+w+1,k+w,two)}else{tri(k,k+1,k+w,one);tri(k+1,k+w+1,k+w,two)}}
    if(!facets)for(let k=0;k<n;k++){const l=Math.hypot(m[k*3],m[k*3+1],m[k*3+2])||1;put(k,m[k*3]/l,m[k*3+1]/l,m[k*3+2]/l,tint?.(k%w/nu,(k/w|0)/nv))}
  }
  // Every small face takes one of a few colours, each with its share. They come
  // in patches of a few centimetres, and here and there one face is different.
  const mixed=(...list)=>(x,y)=>{let r=roll()<.75?blot(x*21,y*26):roll();for(const [k,rgb] of list)if((r-=k)<0)return rgb;return list[0][1]}
  const worn=mixed([.54,FOIL],[.22,DULL],[.15,BRONZE],[.09,STAIN])
  const steps=(l,step)=>Math.max(1,Math.min(48,Math.round(l/step*dense)))
  // A thin plate with three or four corners, held at its edges and never flat
  // between them. 'bend' is the depth of its dents, 'swell' lifts its middle.
  // The coverings of sheet have a row of rivets every half metre: 'rows' puts
  // them on the edges of the plate, otherwise the plate is cut between them.
  // 'rough' keeps its faces flat, 'soft' bends it without a crease, 'more' adds
  // folds of another kind, 'blur' softens the edges of stains, and 'grain' draws
  // all creases out along one direction: [angle, how many times as long as wide].
  function plate([a,b,c,d=c],what,{bend=.012,size=.32,swell=0,step=.12,pin=.07,rough=false,rows=false,soft=false,tint=null,blur=false,more=null,grain=null}={}){
    const wide=(far(a,b)+far(d,c))/2,tall=(far(a,d)+far(b,c))/2,n=unit(cross(add(b,a,-1),add(d,a,-1))),su=roll()*3,sv=roll()*3
    const wave=soft?(x,y)=>bend*.5*(Math.sin(x*3/size)+Math.sin((y*2.6+x*1.4)/size)):folds(seed+=3,{size,depth:bend}),[turn,long]=grain??[0,1],gc=Math.cos(turn),gs=Math.sin(turn)
    const fit=l=>rough?[roll()*3,l*1.5]:rows&&l>.35?[0,Math.round(l*2)/2||.5]:l<.44?[.03+roll()*(.44-l),l]:[.03,.45]
    const [u0,du]=fit(wide),[v0,dv]=fit(tall)
    weave((u,v)=>{
      const x=u*wide,y=v*tall,e=Math.min(x,wide-x,y,tall-y)/pin,k=e<=0?0:ease(e)*(wave((x*gc+y*gs)/long+su,y*gc-x*gs+sv)+swell+(more?more(u,v):0)),i=(1-u)*(1-v),j=u*(1-v),l=u*v,m=(1-u)*v
      return [a[0]*i+b[0]*j+c[0]*l+d[0]*m+n[0]*k,a[1]*i+b[1]*j+c[1]*l+d[1]*m+n[1]*k,a[2]*i+b[2]*j+c[2]*l+d[2]*m+n[2]*k]
    },steps(wide,step),steps(tall,step),what,{facets:rough,uv:[u0,v0,du,dv],tint,blur})
  }
  // Foil on a stiff backing: small flat faces, like paper that was folded and
  // pulled straight again. Its covering has the creases that are smaller still.
  const crumple=(corners,how,what=satin)=>plate(corners,what,{bend:.016,size:.05,step:.03,pin:.01,rough:true,...how})
  // A flat piece with any number of corners.
  function shut(list,what){
    const q=pen(what),n=[0,0,0],k=q.n
    list.forEach((a,i)=>{const b=list[(i+1)%list.length];n[0]+=(a[1]-b[1])*(a[2]+b[2]);n[1]+=(a[2]-b[2])*(a[0]+b[0]);n[2]+=(a[0]-b[0])*(a[1]+b[1])})
    const [x,y,z]=unit(n),u=unit(cross(Math.abs(y)>.9?[0,0,-1]:[0,1,0],[x,y,z])),w=cross([x,y,z],u)
    for(const a of list)corner(q,a[0],a[1],a[2],x,y,z,dot(a,u),dot(a,w))
    for(let i=2;i<list.length;i++)three(q,k,k+i-1,k+i)
  }
  // A place where a hand or the heat pressed thin sheet: sharp folds, 'l' long,
  // that run out from one point toward 'way'.
  // Where they turn down they mirror the sunlit ground, in streaks.
  function dent(at,n,way,l,what=tanned,wide=1.4){
    const x=unit(add(way,n,-dot(way,n))),y=cross(n,x),m=low?4:9,top=add(at,n,l*.05)
    const ends=Array.from({length:m+1},(_,i)=>{const t=(i/m-.5)*wide,k=l*(i%2?.6+.5*roll():.4+.3*roll());return add(add(add(at,x,Math.cos(t)*k),y,Math.sin(t)*k),n,i%2?.001:l*.045)})
    for(let i=0;i<m;i++)shut([top,ends[i],ends[i+1]],what)
    const q=pen(bare()),[a,b,c]=unit(add(n,[0,-1,0],.9)),dim=[.15,.12,.105],from=add(at,n,l*.05+.006)
    for(let i=0;i<(low?2:5);i++){
      const t=i?(roll()-.5)*wide*.5:0,d=add(x.map(v=>v*Math.cos(t)),y,Math.sin(t)),e=cross(n,d),long=l*(i?.4+.8*roll():1.2),w=l*(i?.04+.06*roll():.3),o=i?add(add(from,y,(roll()-.5)*l*1.2),x,roll()*l*.4):from,k=q.n
      for(const [r,h] of [[.3,0],[1,0],[.3,w],[0,0],[.3,-w]]){const p=add(add(o,d,r*long),e,h);corner(q,p[0],p[1],p[2],a,b,c,0,0,r===.3&&!h?[.66,.63,.62]:dim)}
      for(let j=0;j<4;j++)three(q,k,k+1+j,k+1+(j+1)%4)
    }
  }
  // A grey dome on an amber foot, point up. There are three in front, two on the
  // cheeks and one on the wall to crew left. What they cover has not been found.
  // Its upper faces see little of the ground, but on film the whole dome is evenly
  // light, so it is painted the paler the higher.
  function dome(at,s,light,k=1){
    const way=[s*.1,.95,k===1?0:.07],big=l=>l.map(([r,h,c])=>[r*k,h*k,c]),lit=v=>[v*light,v*light,v*light*1.03]
    spin(big([[0,-.013],[.011,-.009],[.016,.002,DARK],[.037,.001,DARK]]),at,way,[.24,.11,.035],8);spin(big([[.036,0,lit(.06)],[.05,-.001,lit(.08)],[.051,.006,lit(.3)],[.043,.025,lit(.5)],[.024,.047,lit(.8)],[0,.059,lit(.95)]]),at,way,WHITE,12)
  }
  // A soft pale smear from a to b, 'w' wide, where a tan sheet bends a little and
  // mirrors the ground. It fades into the panel on which it lies.
  function smear(a,b,w,k,n){
    const q=pen(tanned),o=q.n,x=add(b,a,-1),y=cross(n,unit(x))
    for(const [s,t,g] of [[.25,0,1],[.75,0,1],[0,0],[.15,-.4],[.85,-.5],[1,0],[.8,.45],[.2,.5]]){const p=add(add(add(a,x,s),y,t*w),n,.006);corner(q,p[0],p[1],p[2],n[0],n[1],n[2],s*.3,t*w,g?[1+.75*k,1+1.3*k,1+2*k]:[1,1,1])}
    for(const [i,j,l] of [[0,2,3],[0,3,1],[1,3,4],[1,4,5],[1,5,6],[1,6,0],[0,6,7],[0,7,2]])three(q,o+i,o+j,o+l)
  }
  // A torn scrap of film or foil, 'w' by 'h', that looks toward 'n'.
  function scrap(at,n,w,h,what){n=unit(n);const [x,y]=frame(n),o=roll()*6;shut([0,1,2,3,4,5].map(i=>{const a=o+i*1.047,k=.35+.35*roll();return add(add(at,x,Math.cos(a)*w*k),y,Math.sin(a)*h*k)}),what)}
  // The flat ring between two outlines with the same number of points.
  function rim(outer,inner,what,way=face(outer[0],outer[outer.length/3|0],outer[outer.length*2/3|0])){
    const q=pen(what),n=outer.length,k=q.n
    for(let i=0;i<n;i++)for(const a of [outer[i],inner[i]])corner(q,a[0],a[1],a[2],way[0],way[1],way[2],a[0],a[1])
    for(let i=0;i<n;i++){const a=k+i*2,b=k+(i+1)%n*2;four(q,a,b,b+1,a+1)}
  }
  // The belly stands a hand above the lower stage, where no light comes. Its
  // normals point up into the black sky, or it would shine with the ground.
  function under(list){const q=pen(COAL),k=q.n;for(const [x,y,z] of list)corner(q,x,y,z,0,1,0,x,z);for(let i=2;i<list.length;i++)three(q,k,k+i-1,k+i)}
  // A strip of tape, 'width' across, laid along points. Hands left it uneven.
  // With 'spot' it has patches of that colour, broader than the rest.
  function tape(points,up,width,what=CREAM,{lift=.003,rag=.12,spot=null,every=.12}={}){
    const q=pen(what);let run=0,last=-1
    for(let k=0;k+1<points.length;k++){
      const a=points[k],b=points[k+1],l=far(a,b),n=Math.max(1,Math.round(l/(low?every*5:every))),x=unit(cross(up,add(b,a,-1)))
      for(let i=k?1:0;i<=n;i++){
        const bit=spot&&roll()<.34,c=add(mix(a,b,i/n),up,lift),w=width/2*(bit?1.3:1)*(1+rag*(roll()*2-1)),o=width*rag*.4*(roll()*2-1),s=q.n
        for(const d of [o-w,o+w])corner(q,c[0]+x[0]*d,c[1]+x[1]*d,c[2]+x[2]*d,up[0],up[1],up[2],d,run+l*i/n,bit?spot:undefined)
        if(last>=0)four(q,last,s,s+1,last+1)
        last=s
      }
      run+=l
    }
  }
  const amber=(points,up,width=.009,how)=>tape(points,up,width,RUST,{lift:.012,rag:.6,spot:AMBER,every:.045,...how})
  // A strip along the edge between two faces of a box around 'heart'.
  function seam(a,b,heart,width,what=CREAM,how){const n=add(mix(a,b,.5),heart,-1),e=unit(add(b,a,-1));tape([a,b],unit(add(n,e,-dot(n,e))),width,what,{lift:.006,...how})}
  // The head of a rivet, or any other small bump: four faces round a point.
  function cap([x,y,z],up,s,rgb=RIVET){
    const q=pen(rgb),[a,b,c]=up,[[d,e,f],[g,h,i]]=frame(up),k=q.n
    for(let n=0;n<4;n++){
      const [m,o]=QUARTER[n],X=d*m+g*o,Y=e*m+h*o,Z=f*m+i*o
      corner(q,x+X*s+a*.0012,y+Y*s+b*.0012,z+Z*s+c*.0012,(a+X*.8)*.781,(b+Y*.8)*.781,(c+Z*.8)*.781,0,0);three(q,k+n,k+(n+1)%4,k+4)
    }
    corner(q,x+a*s*.5,y+b*s*.5,z+c*s*.5,a,b,c,0,0)
  }
  function rivets(a,b,up,{gap=.05,size=.006,rgb=RIVET,always=false}={}){
    if(low&&!always)return
    const n=Math.max(1,Math.round(far(a,b)/gap/(low?2:1)))
    for(let i=0;i<=n;i++)cap(mix(a,b,i/n),up,size*(low?1.5:1),rgb)
  }
  // Round things: a straight rod, and a turned piece. The profile of the latter
  // is [radius,height,colour?] from its foot upward, and downward again inside.
  // 'slip' moves its covering along it, so that no two look the same.
  const frame=way=>{const x=unit(cross(Math.abs(way[1])>.9?[1,0,0]:[0,1,0],way));return [x,cross(way,x)]}
  function rod(a,b,r,what=WHITE,sides=7,end=r){
    const way=unit(add(b,a,-1)),[x,y]=frame(way),n=low?Math.min(5,sides):sides,l=far(a,b),q=pen(what),k=q.n
    for(let i=0;i<=n;i++){
      const t=i/n*Math.PI*2,c=Math.cos(t),s=Math.sin(t),X=x[0]*c+y[0]*s,Y=x[1]*c+y[1]*s,Z=x[2]*c+y[2]*s
      corner(q,a[0]+X*r,a[1]+Y*r,a[2]+Z*r,X,Y,Z,t*r,0);corner(q,b[0]+X*end,b[1]+Y*end,b[2]+Z*end,X,Y,Z,t*r,l)
      if(i<n)four(q,k+i*2,k+i*2+2,k+i*2+3,k+i*2+1)
    }
  }
  function spin(profile,from,way,what,sides=16,uneven=0,slip=0){
    way=unit(way);const [x,y]=frame(way),n=Math.max(5,Math.round(sides*(low?.6:quality==='high'?1.4:1))),q=pen(what),k=q.n,rows=profile.length
    const slope=profile.map((p,j)=>{const a=profile[Math.max(0,j-1)],b=profile[Math.min(rows-1,j+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1;return [(b[1]-a[1])/l,-(b[0]-a[0])/l]})
    for(let i=0;i<=n;i++){
      const t=i%n/n*Math.PI*2,c=Math.cos(t),s=Math.sin(t),X=x[0]*c+y[0]*s,Y=x[1]*c+y[1]*s,Z=x[2]*c+y[2]*s
      for(let j=0;j<rows;j++){
        const [r0,h,rgb]=profile[j],[a,b]=slope[j],r=uneven?r0*(1+uneven*Math.sin(t*2+j*2.4)*Math.cos(t*3+j)):r0
        corner(q,from[0]+X*r+way[0]*h,from[1]+Y*r+way[1]*h,from[2]+Z*r+way[2]*h,X*a+way[0]*b,Y*a+way[1]*b,Z*a+way[2]*b,i/n*Math.PI*2*r0,h+slip,rgb??q.rgb)
        if(i<n&&j+1<rows){const e=k+i*rows+j;four(q,e,e+rows,e+rows+1,e+1)}
      }
    }
  }
  // An aerial for talking in flight: two strips of dark metal wound into a cone
  // 19 cm long. It hears equally well on all sides.
  function coil(from,way,what){
    way=unit(way);const [x,y]=frame(way)
    for(const o of [0,Math.PI])for(const s of [1,-1])weave((u,v)=>{
      const a=o+v*Math.PI*4,w=(u-.5)*s*(.029-.012*v),k=.31**v,r=.044*k-w*.16,d=.016+.264*(1-k)+w
      return [0,1,2].map(i=>from[i]+way[i]*d+(x[i]*Math.cos(a)+y[i]*Math.sin(a))*r)
    },1,low?14:26,what)
    spin([[.012,0],[.014,.004],[0,.012]],add(from,way,.191),way,what,7)
  }
  // Foil wrapped round something: rings of [middle, direction, radius], crumpled
  // between them, and every small face flat. Hands have stained it. Its corners
  // stand out of line, or the faces would look like a chequerboard.
  const wound={on:satin.on,rgb:[1.5,1.45,1.42]}
  function wrap(rings,{sides=11,deep=.011,size=.05,rows=1,tint=worn}={}){
    const lump=folds(seed+=3,{size,depth:deep}),n=rings.length-1,o=roll()*3,N=low?6:sides,M=n*(low?1:rows)
    weave((u,v)=>{
      const h=Math.round(u*N)%N*2.4+Math.round(v*M)*5.1,inner=v>0&&v<1,seam=u>0&&u<1,b=v+(inner?Math.sin(h*1.7)*.3/M:0)
      const t=Math.min(n-1e-6,b*n),i=t|0,A=rings[i],B=rings[i+1],k=t-i,c=mix(A[0],B[0],k),[x,y]=frame(unit(mix(A[1],B[1],k))),a=(u+(Math.sin(h)*.3+(Math.round(v*M)&1)*.5)/N)*Math.PI*2,r=A[2]+(B[2]-A[2])*k
      const R=r+(seam?lump(a*r*1.1+o,b*n*.1+o):0)*(inner?1:.5);return add(add(c,x,Math.cos(a)*R),y,Math.sin(a)*R)
    },N,M,wound,{facets:true,uv:[o,o,rings[n>>1][2]*6.3,far(rings[0][0],rings[n][0])],tint:tint&&((u,v)=>tint(u,v).map(c=>c*2.3))})
  }
  const ball=(a,r,what=WHITE)=>spin([[0,-r],[r*.8,-r*.6],[r,0],[r*.8,r*.6],[0,r]],a,[0,1,0],what,8)
  // A box round 'm' with its own three directions.
  function box(m,[x,y,z],w,h,d,what){
    const q=pen(what)
    for(const [n,a,b,i,j,l] of [[x,y,z,w,h,d],[y,z,x,h,d,w],[z,x,y,d,w,h]])for(const s of [1,-1]){
      const c=add(m,n,s*i/2),k=q.n
      for(const [e,f] of [[-1,-1],[1,-1],[1,1],[-1,1]])corner(q,...add(add(c,a,e*s*j/2),b,f*l/2),n[0]*s,n[1]*s,n[2]*s,e*j/2,f*l/2)
      four(q,k,k+1,k+2,k+3)
    }
  }
  const square=[[1,0,0],[0,1,0],[0,0,1]]
  // A flat bar with an edge, along points. 'ups' tells where its broad face looks.
  function strap(points,ups,wide,thick,what){
    for(let k=0;k+1<points.length;k++){const a=points[k],b=points[k+1],u=ups[k]??ups[0],y=unit(add(b,a,-1)),z=unit(add(u,y,-dot(u,y)));box(mix(a,b,.5),[cross(y,z),y,z],wide,far(a,b)+thick,thick,what)}
  }
  // A flat outline with round corners.
  function rounded(corners,r){
    const n=low?3:6,out=[]
    corners.forEach((c,i)=>{
      const a=unit(add(corners[(i+corners.length-1)%corners.length],c,-1)),b=unit(add(corners[(i+1)%corners.length],c,-1)),half=Math.acos(Math.max(-1,Math.min(1,dot(a,b))))/2
      const p=add(c,a,r/Math.tan(half)),q=add(c,b,r/Math.tan(half)),o=add(c,unit(add(a,b)),r/Math.sin(half))
      for(let k=0;k<=n;k++)out.push(add(o,unit(add(mix(p,q,k/n),o,-1)),r))
    })
    return out
  }

  midsection();tank();yield
  bay();cabin();yield
  thrusters();yield
  roof();aerials();engine();yield
  close(goes);yield
  deflectors();close(stays)
  const hatch=swing(),dish=steerable()

  // --- The middle of the ship ------------------------------------------------
  // Thin sheets stand off its frames, folded from corner to corner.
  function midsection(){
    // The Sun grazes the tan sheets, crew left more than crew right. Beside the
    // photographs ours burnt out there, so these are a little darker.
    const grazed={on:tanned.on,rgb:[.56,.56,.56]},evening={on:tanned.on,rgb:[.8,.8,.8]}
    const left={ta:[1.377,5.773,-.833],tf:[1.35,5.76,.81],ma:[1.37,5.101,-.832],mf:[1.36,5.09,.81],c1:[1.568,5.086,-.312],c2:[1.543,5.088,.274],d1:[1.572,4.657,-.305],d2:[1.552,4.66,.27],ba:[1.4,4.7,-.834],bf:[1.4,4.7,.81],u1:[1.383,5.76,-.3],u2:[1.378,5.76,.224],ra:[.79,6.13,-.82],rf:[.785,6.105,.81]}
    // The other side is written with x turned round, so that both read alike.
    // Its corners are solved from four photographs: AS11-40-5872, 5873, 5915, 5922.
    const right={ta:[1.392,5.749,-.843],tf:[1.382,5.738,.77],ma:[1.394,5.055,-.85],mf:[1.375,5.062,.765],c1:[1.566,5.06,-.297],c2:[1.565,5.059,.236],d1:[1.556,4.632,-.308],d2:[1.555,4.637,.225],ba:[1.387,4.66,-.85],bf:[1.386,4.62,.755],u1:[1.408,5.733,-.258],u2:[1.398,5.729,.184],ra:[.79,6.13,-.82],rf:[.79,6.105,.785],
      fa:[1.38,4.437,-.849],ff:[1.301,4.103,.767],e1:[1.697,4.456,-.295],e2:[1.688,4.459,.245],ga:[1.554,3.962,-.878],g1:[1.893,3.949,-.324],g2:[1.864,3.979,.243],gf:[1.299,3.998,.761],h1:[1.714,3.461,-.321],h2:[1.676,3.469,.233],ha:[1.703,3.447,-.856],hd:[1.331,3.83,.742],m1:[1.423,5.056,-.756]}
    for(const [s,p] of [[1,left],[-1,right]]){
      const list=names=>side(s,names.split(' ').map(k=>p[k])),heart=[s*.6,4.9,0],M=k=>[s*p[k][0],p[k][1],p[k][2]]
      for(const f of ['mf c2 tf','c2 u2 tf','c2 c1 u1 u2','c1 ta u1','bf d2 c2 mf','d2 d1 c1 c2','tf ta ra rf',...s>0?['c1 ma ta','d1 ma c1','d1 ba ma']:['c1 m1 ta','m1 ma ta','d1 m1 c1','d1 ba m1','ba ma m1']])plate(list(f),s<0?/ma|m1|ba d1/.test(f)?grazed:tanned:evening,{bend:.016,size:.34})
      if(s<0){
        // The Sun grazes the lower ones, and a deep dent would throw waves there.
        for(const f of ['fa ba d1','e1 fa d1','g1 ga fa e1','e2 e1 d1 d2','g2 g1 e1 e2','e2 d2 bf','ff e2 bf','gf g2 e2 ff','h1 ga g1'])plate(list(f),tanned,{bend:.003,size:.3})
        // A dent low down, AS11-40-5922, and high up the soft smears of 5872.
        dent([-1.695,4.45,-.3],[-.82,.32,-.48],[-.1,-.8,-.7],.24)
        for(const [a,b,w,k] of [[[-1.431,5.625,-.04],[-1.481,5.42,.01],.07,.7],[[-1.439,5.58,.082],[-1.548,5.135,.17],.075,1],[[-1.433,5.59,.226],[-1.54,5.16,.263],.05,1.1],[[-1.467,5.45,.288],[-1.524,5.18,.36],.09,.8],[[-1.465,5.44,.452],[-1.534,5.18,.32],.06,.9]])smear(a,b,w,k,[-.969,.248,0])
        // Farther down it is black, also the corner that turns away from the Sun.
        for(const f of ['g2 g1 h1 h2','gf g2 h2 hd','ga h1 ha'])plate(look(list(f),[-1,.2,.1]),COAL)
        for(const [a,b,w] of [['g1','h1',.02],['ga','ha',.014],['h1','h2',.008],['ga','g1',.005]])seam(...list(a+' '+b),[s*1.2,4,0],w,PALE)
        // Below, a dark sheet slopes in under the ship. In front the corner is cut
        // off along a thin rod, and a tan sheet stands farther in.
        const [low1,low2,far1,h1,h2,ha,hd]=[[-1.39,3.37,-.83],[-1.391,3.38,.405],[-1.298,3.742,.75],...['h1','h2','ha','hd'].map(M)]
        shut(look([h1,h2,low2,low1,ha],[-1,-2,0]),bare([.13,.1,.095]));shut(look([h2,hd,far1],[-1,-.5,0]),COAL);shut(look([h2,far1,low2],[-1,-.5,0]),COAL);shut(look([far1,[-1.355,3.365,.769],low2],[-1,0,0]),tanned)
        rod(add(h2,[-.004,.02,.03]),hd,.011,[.3,.26,.25],5);if(!low)for(const a of [add(h2,[-.01,.025,.035]),add(hd,[-.008,0,0])])cap(a,[-.8,-.2,.4],.026,PALE)
        // A small box hangs under the edge, with a few studs round it.
        box([-1.875,3.908,.165],[[0,0,1],[-.054,.998,0],[-.998,-.054,0]],.083,.11,.045,[.34,.33,.31]);shut([[-1.902,3.853,.122],[-1.902,3.853,.208],[-1.9,3.9,.208],[-1.9,3.9,.122]],WHITE)
        if(!low)for(const a of [[-1.884,3.926,-.199],[-1.783,3.704,.203],[-1.758,3.689,.259],[-1.809,3.942,.238],[-1.6,3.94,.535]])cap(a,[-.94,.33,.05],.014,PALE)
        // Something wrapped in black foil comes out of an arched opening with a pale
        // rim, and a stump of copper colour stands before its foot. AS11-40-5873, 5915
        // and 5922 show them. What they are has not been found.
        if(!low){
          const a=[-1.651,3.785,-.619],b=[-1.711,3.522,-.626],n=[-.964,.266,-.023],e=unit(cross(add(b,a,-1),n)),arch=(x,y)=>add(add([-1.648,3.775,-.619],[-.34,-.189,.92],x),[.033,.976,.214],y)
          weave((u,v)=>{const t=(u-.5)*3.2,r=.06*(1+.06*Math.sin(u*9+v*5));return add(add(mix(a,b,v),n,Math.cos(t)*r),e,Math.sin(t)*r)},6,2,bare([.13,.12,.12]))
          tape([[-.066,-.02],[-.06,.015],[-.02,.044],[.03,.042],[.062,.008],[.066,-.08]].map(([x,y])=>arch(x,y)),n,.026,PALE,{lift:.016,rag:0,every:1})
          rod([-1.798,3.492,-.633],[-1.765,3.373,-.628],.021,bare([.8,.46,.3]),5)
        }
        // Seams that AS11-40-5872 shows: bright tape toward the front, dark lines aft.
        for(const [a,b,w,every] of [['e2','ff',.012,.05],['e2','d2',.007,.1],['bf','ff',.006,.12],['e2','bf',.009,.05]])seam(...list(a+' '+b),heart,w,BRIGHT,{rag:.7,every})
        for(const [a,b,w] of [['fa','d1',.011],['d1','d2',.01],['d2','bf',.01],['e1','e2',.006],['e2','g2',.011],['e1','g1',.007]])seam(M(a),M(b),heart,w,DARK,{lift:.004,rag:.4})
      }else shut([add(p.c1,[.006,.004,0]),add(p.c1,[.006,-.002,0]),add(p.c2,[.008,-.02,0]),add(p.c2,[.008,.002,0])],COAL)
      // A small white scoop on each side. What it is for has not been found.
      spin([[.037,0],[.034,.014],[.02,.028],[0,.032]],s>0?[1.561,4.944,-.17]:[-1.568,4.919,-.237],[s,.1,0],BRIGHT,9)
      // Where sheets meet, a dark line; where hands closed it, a strip of tape.
      for(const f of ['ma c1','c1 c2','c2 mf','c1 u1','c2 u2','c1 d1','c2 d2']){
        const [a,b]=list(f);seam(a,b,heart,.011,DARK,{lift:.004,rag:.5})
        if(!low)for(let i=0;i<2;i++){const m=mix(a,b,.1+roll()*.8);seam(m,add(m,unit(add(b,a,-1)),.03+roll()*.05),heart,.016,PALE,{lift:.007})}
      }
      seam(...list('ta tf'),heart,.012,PALE);seam(...list('ra rf'),[0,4.9,0],.009,PALE)
    }
    // The aft wall, with a bright strip down its crew-left corner. Below the
    // equipment bay all is black, but for the hole through which engine() is seen.
    const z=-.832,back=(list,what,d=0,how)=>plate(look(list.map(([x,y])=>[x,y,z-d]),[0,0,-1]),what,{bend:.01,step:.16,...how})
    back([[1.375,5.1],[0,5.1],[0,5.77],[1.375,5.77]],lavender);back([[0,5.1],[-1.396,5.1],[-1.396,5.75],[0,5.77]],lavender)
    back([[1.375,5.77],[-1.396,5.75],[-.79,6.13],[.79,6.13]],lavender)
    shut(look([[1.375,4.6,z],[-1.396,4.6,z],[-1.396,5.1,z],[1.375,5.1,z]],[0,0,-1]),lavender);for(const l of [[[-.454,3.447],[-1.704,3.447],[-1.58,3.962],[-1.39,4.437],[-1.392,4.6],[-.335,4.6],[-.335,3.865]],[[-.335,3.865],[-.335,4.6],[.95,4.6],[.95,3.865]],[[.95,3.45],[.95,4.6],[1.375,4.6],[1.375,3.45]]])shut(look(l.map(([x,y])=>[x,y,z]),[0,0,-1]),black)
    tape([[1.366,5.77,z],[1.372,4.72,z],[1.38,4.3,z]],[0,0,-1],.02,CREAM,{lift:.006});rivets([1.366,5.74,z-.007],[1.372,4.72,z-.007],[0,0,-1],{gap:.11,size:.007})
    tape([[1.37,5.773,z],[.79,6.132,z],[-.79,6.132,z],[-1.39,5.752,z]],[0,0,-1],.009,PALE,{lift:.005})
    // On crew right it has a crease, and two strips of silver tape low down.
    tape([[-1.37,5.74,z],[-1.26,5.53,z],[-1.18,5.28,z]],[0,0,-1],.006,DARK,{lift:.011})
    for(const l of [[[-1.045,5.592],[-1.089,5.557],[-1.113,5.412],[-1.064,5.449]],[[-1.134,5.516],[-1.191,5.471],[-1.175,5.328],[-1.083,5.416]]])crumple(look(l.map(([x,y])=>[x,y,z-.012]),[0,0,-1]),{step:.022,tint:mixed([.7,[.8,.8,.82]],[.3,DULL])},bare())
    // Thin rods that braced the two stages against each other cross it low on
    // crew right, seen in AS11-40-5922 and 5927.
    for(const [a,b] of [[[-1.381,4.431,-.85],[-.43,3.85,-.852]],[[-1.492,4.006,-.842],[-1.033,3.472,-.866]],[[-.523,3.871,-.862],[-1.229,3.709,-.847]]])rod(a,b,.0085,[.24,.19,.175],5)
    // The foot of the aerial for the walk stands before a pale plate, under a
    // small open hood.
    back([[.4,5.76],[-.545,5.76],[-.545,6.095],[.4,6.115]],COOL,.012,{bend:.005});tape([[.42,6.12,z-.014],[.4,5.7,z-.014]],[0,0,-1],.03,CREAM)
    shut(look([[-.1,6.1,z-.04],[-.47,6.09,z-.04],[-.47,6.165,z+.02],[-.1,6.175,z+.02]],[0,-.3,-1]),COAL)
    strap([[-.09,6.178,z+.01],[-.475,6.168,z+.01]],[[0,1,-.2]],.1,.01,WHITE);for(const x of [-.1,-.22,-.345,-.468])strap([[x,6.1,z-.04],[x,6.17,z-.03]],[[0,0,-1]],.02,.012,PALE)
    // The front wall, seen over the brow: tan beside the cabin, black farther out.
    // On crew right it stands a little farther back.
    const f=.808,g=.765;shut([[1.17,3.45,f],[1.2,4.72,f],[-1.386,4.62,g-.01],[-1.301,4.103,g],[-1.299,3.998,g],[-1.331,3.83,.742],[-1.355,3.365,g]],black);shut([[-1.386,4.62,g-.01],[1.36,4.72,f],[1.35,5.76,f],[-1.382,5.738,g+.005]],black);shut([[-1.382,5.738,g+.005],[1.35,5.76,f],[.785,6.105,f],[-.785,6.105,.785]],black)
    const tan=[[.47,6.08],[.5,5.74],[.806,5.63],[.896,5.545],[.925,5.615],[1.017,5.927],[.77,6.09]]
    shut(tan.map(([x,y])=>[x,y,f+.006]),tanned);shut([[-.475,6.08],[-.907,6.075],[-1.06,5.826],[-.921,5.448],[-.495,5.741]].map(([x,y])=>[x,y,f+.006+x*.029]),tanned)
    shut([[-.942,3.47,.785],[-.63,3.467,.785],[-.575,3.634,.785],[-.905,3.623,.785]],tanned)
    tape([[.925,5.615,f],[1.017,5.927,f]],[0,0,1],.012,PALE,{lift:.01});for(let i=0;i<6;i++)cap([.49+i*.045,6.092+roll()*.006,f],[0,1,0],.007+roll()*.007,BRIGHT)
    // Its belly and its roof.
    under([[-1.39,3.37,-.83],[1.4,3.45,-.83],[1.4,3.45,f],[-1.355,3.365,g],[-1.391,3.38,.405]])
    plate(look([[.785,6.105,.8],[.79,6.13,-.82],[-.79,6.13,-.82],[-.785,6.105,.785]],[0,1,0]),tanned,{step:.25})
  }

  // The gap between the stages shows the bell of the engine for the way up, in a
  // box of orange film. Where the bay hides them from the Sun both still shine like the
  // sunlit film outside, because the foil on the deck throws its light up at them. Our
  // light does not bounce like that, so these faces are turned down and take many times
  // the light of the ground. The edge of the film and the bell's outline are measured in
  // AS11-40-5927, 5928, 5929, 5931 and 5962, to 5 centimetres. How far the film goes on
  // behind the bell is reconstructed.
  function engine(){
    const z=-.832,f=.22,lit=matter({vertexColors:true,roughness:.7,envMapIntensity:18});lit.name='upper_lit'
    const film={on:lit,rgb:WHITE},q=pen(film)
    const wall=(s,nu,nv,a,b,c,d)=>{
      const fold=folds(s,{size:.12,depth:.034}),n=face(a,b,c),w=far(a,b),h=far(a,d)
      weave((u,v)=>add(mix(mix(a,b,u),mix(d,c,u),v),n,Math.min(1,9*Math.min(u,1-u,v,1-v))*fold(u*w,v*h)),low?Math.round(nu/6):nu,low?1:nv,film,{facets:true,uv:[s*.37,s*.19,w,h],
        tint:(x,y)=>{const k=low?.45:.2+.6*blot(x*6,y*19);return [.36*k,.1*k,.058*k]}})
    }
    const a=[-.465,3.41,z],b=[-.335,3.865,z],c=[-.29,4.02,f],d=[-.465,3.41,f],e=[.95,3.41,z],g=[.95,3.865,z],h=[.95,4.02,f],i=[.95,3.41,f]
    // On crew right, in front, above, and on crew left: AS11-40-5922 looks up into it.
    wall(301,13,7,d,a,b,c);wall(302,5,2,i,d,c,h);wall(303,5,3,b,g,h,c);wall(304,5,2,e,i,h,g)
    spin(low?[[.385,0],[.24,.33],[.185,.68]]:[[.385,0],[.305,.15],[.24,.33],[.205,.47],[.185,.68]],[.02,3.33,0],[0,1,0],{on:lit,rgb:[.7,.64,.58]},low?9:14)
    for(let i=0;i<q.n*3;i+=3)unit([q.q[i],q.q[i+1]-.7,q.q[i+2]]).forEach((v,j)=>q.q[i+j]=v)
    if(!low)rod([-.46,3.447,z-.004],[-.338,3.865,z-.004],.007,PALE,4)
  }

  // The big fuel tank stands out on crew left under flat plates with taped
  // seams. The smaller one on the other side is part of the midsection above.
  function tank(){
    const p=[[2.06,4.7],[2.49,4.29],[2.49,3.67],[2.1,3.27]],q=[[1.88,4.19],[2.01,4.07],[2.01,3.89],[1.86,3.27]],heart=[1.7,4,0]
    const P=(i,s)=>[...p[i],s*.27],Q=(i,s)=>[i>2&&s>0?1.8:q[i][0],q[i][1],s*.82],how={bend:.012,size:.3}
    for(let i=0;i<3;i++){
      plate([P(i+1,1),P(i+1,-1),P(i,-1),P(i,1)],i===1?tanned:lavender,how)
      plate([Q(i+1,1),P(i+1,1),P(i,1),Q(i,1)],black,how)
      // The lowest one on the aft end is folded along a line from corner to corner.
      if(i<2)plate([P(i+1,-1),Q(i+1,-1),Q(i,-1),P(i,-1)],lavender,how);else{plate([P(3,-1),Q(3,-1),Q(2,-1)],lavender,how);plate([P(3,-1),Q(2,-1),P(2,-1)],lavender,how)}
    }
    // Sheets close the gap to the wall. The one on top behind bends over, so it has
    // only half the light of the others in AS11-40-5927 and 5931.
    const d1=[1.572,4.657,-.305],d2=[1.552,4.66,.27],ba=[1.4,4.446,-.834],be=[1.37,3.835,-.834],bf=[1.4,4.7,.81],bw=[1.41,4.565,.8],out=(l,way,what=tanned)=>plate(look(l,way),what,how)
    out([P(0,1),P(0,-1),d1,d2],[0,1,0]);plate(look([P(0,-1),Q(0,-1),d1],[0,1,-1]),tanned,{...how,tint:(u,v)=>{const k=.4+.4*u*(1-v);return [k,k*.93,k*.92]}});out([d1,Q(0,-1),ba],[1,1,-.2]);out([P(0,1),Q(0,1),d2],[0,1,1]);out([d2,Q(0,1),bw],[1,1,.2],black)
    // Behind the tank the wall is tan above a slanting row of rivets, as in
    // AS11-40-5927 and 5929, and dark below it.
    out([Q(3,-1),[1.37,3.3,-.834],be,Q(0,-1)],[0,0,-1],lavender);shut(look([Q(0,-1),be,ba],[0,0,-1]),tanned);shut(look([d1,[1.4,4.7,-.834],ba],[1,0,0]),tanned)
    shut(look([[.004,.004,0],[.006,-.005,0]].flatMap((o,i)=>i?[add(ba,o),add(d1,o)]:[add(d1,o),add(ba,o)]),[1,0,0]),COAL)
    rivets(add(Q(0,-1),[-.05,-.055,-.006]),add(be,[.03,0,-.004]),[0,0,-1],{gap:.08,rgb:GREY});shut(look([Q(3,-1),Q(0,-1),Q(1,-1),Q(2,-1)],[0,0,-1]),lavender)
    // In front the black wall ends low. Above it stands a sheet of bare metal. An
    // upright mirror would show only the black sky here, but on film the sheet is
    // bright, so its faces are turned down a little toward the sunlit ground.
    shut([[1.17,3.3,.82],[1.8,3.27,.82],[1.91,3.6,.82],[1.767,3.686,.82],[1.712,3.738,.82],[1.609,3.804,.82],[1.525,3.83,.82],[1.17,3.842,.82]],black)
    // Its tones, in hundredths, are read from AS11-40-5862. 5866 sees the dark end.
    const tones=[[3,3,4,8,13,20,25,20,15],[4,4,5,10,13,30,38,26,19],[4,5,6,11,17,26,27,21,23],[5,6,6,10,20,27,34,26,27],[4,5,8,18,30,45,46,59,41],[4,5,7,23,32,30,29,26,36],[4,4,3,4,5,6,7,8,19]],satiny=k=>[k*1.02,k,k*1.03]
    const tone=(u,v)=>{const x=Math.min(u*8,7.99),y=Math.min(v*6,5.99),i=x|0,j=y|0,s=x-i,t=y-j,a=tones[j],b=tones[j+1];return satiny(.011*((a[i]*(1-s)+a[i+1]*s)*(1-t)+(b[i]*(1-s)+b[i+1]*s)*t))}
    const stiff={bend:.007,size:.34,swell:.012,step:.06,pin:.2,soft:true,tint:tone},a=[1.07,3.825,.788],b=[1.554,4,.788],c=[2,3.92,.8],d=[1.88,4.205,.822],e=[1.628,4.397,.822],f=[1.2,4.722,.822]
    const shine=pen(polish),from=shine.n
    plate([a,b,e,f],polish,stiff);plate([b,c,d,e],polish,{...stiff,bend:.004,pin:.14,tint:(u,v)=>satiny(.14+.26*v)});shut([c,[2.01,4.07,.816],d],{on:polish.on,rgb:satiny(.32)})
    // Right of the pipe it goes on downward and fades. Left of that the wall is black.
    weave((u,v)=>mix(mix([1.58,3.8,.784],[1.92,3.58,.784],u),mix([1.58,4.02,.784],[2.01,3.94,.792],u),v),1,2,polish,{uv:[0,0,.4,.3],tint:(u,v)=>[.05+.08*v,.04+.075*v,.042+.077*v]})
    shut([[1.1,3.78,.783],[1.582,3.78,.783],[1.582,4.02,.781],[1.552,4.02,.781],[1.1,3.855,.781]],black)
    for(let i=from*3;i<shine.n*3;i+=3)unit([shine.q[i]+.085,shine.q[i+1]-.46,shine.q[i+2]]).forEach((n,j)=>shine.q[i+j]=n)
    rivets([1.54,4.03,.795],[1.603,4.385,.826],[0,0,1],{gap:.07,rgb:GREY});rivets(add(f,[.03,-.04,.004]),add(d,[-.03,-.01,.004]),[0,-.1,1],{gap:.07,rgb:[.09,.08,.08]})
    shut([[1.341,4.656,.826],[1.461,4.552,.826],[1.465,4.728,.826],[1.348,4.739,.826]],tanned);shut(look([bw,d2,bf],[1,0,0]),tanned);tape([[1.2,4.735,.826],[1.88,4.215,.826]],[0,0,1],.014,[.05,.042,.04],{lift:.004})
    // A polished pipe with flutes comes out from under the cabin and goes into
    // the wall through a crumpled collar. The flutes draw light and dark lines
    // along it. A thin golden edge runs below its near end. AS11-40-5862, 5863,
    // 5866 and 5893.
    rod([.666,3.526,1.466],[.928,3.667,1.159],.005,bare([.8,.52,.24]),4)
    const near=[.688,3.514,1.685],end=[1.67,3.978,.75],way=unit(add(end,near,-1)),[px,py]=frame(way),ring=(o,t,k)=>add(add(o,px,Math.cos(t)*k),py,Math.sin(t)*k)
    weave((u,v)=>{const t=u*Math.PI*2;return ring(mix(near,end,v),t,(.046-.003*v)*(1+.075*Math.cos(t*7+.6)))},low?14:42,1,bare([.44,.41,.41]))
    spin([[.108,0],[.085,.028],[.04,.012]],[1.63,3.96,.785],[0,0,1],bare([.2,.165,.15]),8,.16)
    amber([0,1,2,3,4,5,6,7,8].map(i=>ring(near,i*Math.PI/4,.05)),[-.4,-.3,.8],.022)
    // Where the round cabin meets the wall, a thin bright line follows the corner.
    tape([[.965,3.806,.822],[.88,3.7,.826],[.806,3.625,.832],[.723,3.556,.842],[.628,3.488,.854]],unit([.46,-.53,.71]),.007,GREY,{lift:.006,rag:0,every:1})
    dome([1.285,3.697,.85],1,1,1.08)
    // A pale knob hangs point down on each side of the drum, purpose not found.
    // AS11-40-5872 shows one from afar, 5893 the other from below.
    for(const a of KNOBS)spin([[0,-.058],[.036,-.036],[.051,-.004],[.036,.018],[0,.027]],a,[0,1,0],PALE,7)
    under(look([[1.17,3.3,.82],[1.17,3.3,-.82],Q(3,-1),P(3,-1),P(3,1),Q(3,1)],[0,-1,0]))
    // Most edges are taped. Some have only a row of small rivets.
    const strip=(a,b)=>seam(a,b,heart,.013,CREAM),dots=(a,b,how)=>{const n=unit(add(mix(a,b,.5),heart,-1));rivets(add(mix(a,b,.04),n,.004),add(mix(a,b,.96),n,.004),n,{gap:.05,size:.0045,...how})},pale=[.3,.25,.23]
    for(const s of [-1,1]){
      for(const [a,b] of [[P(0,s),P(1,s)],[P(1,s),P(2,s)],[P(1,s),Q(1,s)],[P(0,s),Q(0,s)],[Q(0,s),Q(1,s)],[Q(1,s),Q(2,s)],[Q(2,s),Q(3,s)]])strip(a,b)
      if(s<0){dots(P(2,s),Q(2,s));dots(P(2,s),P(3,s));dots(Q(2,s),P(3,s))}
    }
    // In front two of the edges have a narrow strip and larger heads beside it.
    for(const [a,b,o] of [[P(2,1),Q(2,1),[0,-.016,0]],[P(2,1),P(3,1),[-.01,0,.012]]]){
      const n=unit(add(mix(a,b,.5),heart,-1)),w=cross(n,unit(add(b,a,-1))),at=(q,k)=>add(add(q,n,.005),w,k)
      shut([at(a,.004),at(a,-.004),at(b,-.004),at(b,.004)],pale);dots(add(a,o),add(b,o),{gap:.078,size:.007,rgb:pale})
    }
    for(let i=0;i<4;i++)strip(P(i,1),P(i,-1));strip(P(0,-1),d1);strip(Q(0,-1),d1)
    for(const [u,v] of [[.3,.5],[.72,.4],[.5,.8]])cap(add(mix(mix(P(1,1),P(1,-1),u),mix(P(2,1),P(2,-1),u),v),[1,0,0],.012),[1,0,0],.008,DARK)
    // Pale heads of fasteners below it in front, from AS11-40-5893.
    for(const [x,y,z,s] of [[2,3.821,.804,.006],[2.032,3.74,.736,.006],[2.053,3.618,.646,.006],[2.049,3.574,.627,.011],[2.069,3.567,.598,.011],[2.073,3.501,.551,.007]])cap(add([x,y,z],[.71,-.33,.62],.004),[.71,-.33,.62],s,pale)
  }

  // The aft equipment bay: pale plates so thin that every seam gapes in waves.
  function bay(){
    const z=-1.782,out=[0,0,-1],on=(x,y,d=0)=>[x,y,z-d],crest=x=>5.46-.49*Math.max(0,x>0?x-.44:-.46-x)
    shut(look([on(1.03,3.94,-.02),on(-1.04,3.94,-.02),on(-1.04,5.19,-.02),on(-.46,5.45,-.02),on(.46,5.45,-.02),on(1.03,5.19,-.02)],out),COAL)
    // Two plates above, four below. Each edge draws back a few millimetres and
    // lifts off in waves, nowhere the same.
    const sill=x=>4.958-x*.012,hem=x=>3.929-.014*ease((.85-x)*4)*ease((x+.35)*3),near=t=>(t<.5?1:-1)*Math.max(0,1-Math.min(t,1-t)*8),rise=(t,k)=>.0075*Math.max(0,Math.sin(t*5.3+k))**2,rim9=t=>Math.max(0,1-t*9)
    function lay(x0,x1,foot,head,rgb){
      const wave=folds(seed+=3,{size:.42,depth:.009}),k=roll()*6,o=roll()*2
      weave((u,v)=>{
        const x=x0+(x1-x0)*u,y0=foot(x),y=y0+(head(x)-y0)*v,e=ease(Math.min(u,1-u,v,1-v)*6),loose=rise(v,k)*rim9(u)+rise(v,k+2)*rim9(1-u)+rise(u*1.4,k+4)*rim9(v)+rise(u*1.4,k+1)*rim9(1-v)
        return on(x-near(u)*(.0015+.0012*Math.sin(v*7+k)),y+near(v)*(.0012+.0014*Math.sin(u*6+k)),.002+e*(wave(u+o,v*1.4)+.007)+loose)
      },steps(x0-x1,.075),steps(head(x0)-foot(x0)+.1,.08),rgb,{uv:[0,0,1,1],tint:(u,v)=>{const g=1+.03*Math.sin(u*4+k)+.03*Math.sin(v*6+k*2);return rgb.map(c=>c*g)}})
    }
    // One seam stands open like a mouth.
    lay(1.03,-.195,x=>sill(x)+.013*Math.max(0,1-((x-.77)/.19)**2),crest,COOL);lay(-.195,-1.035,sill,crest,WARM)
    lay(1.03,.545,hem,sill,COOL);lay(.545,0,hem,sill,WARM);lay(0,-.558,hem,sill,COOL);lay(-.558,-1.035,hem,sill,WARM)
    // Pale tape closes the upright seams. Tabs hold the corners. The hem is bright.
    for(const x of [1.027,.545,0,-.558])tape([on(x,3.95),on(x,4.945)],out,.0075,[.27,.285,.29],{lift:.0125,rag:.25,every:.07})
    tape([on(-.19,5.43),on(-.203,4.98)],out,.0075,[.27,.285,.29],{lift:.0125,rag:.25,every:.07})
    tape([1.03,.85,.72,.6,.3,0,-.2,-.35,-.7,-1.035].map(x=>on(x,hem(x)+.003)),out,.008,[.36,.365,.36],{lift:.012,rag:.3})
    for(const [x,y] of [[.543,4.968],[.366,4.971],[-.206,4.98],[-.546,4.975],[1.01,4.956],[1.014,4.548],[1.014,4.268],[1.016,3.985],[.54,4.412],[-.004,4.38],[-.55,4.384],[.54,3.935],[.038,3.935],[-.042,3.935],[-.562,3.942],[-1.056,4.57],[-1.055,4.282],[-1.06,3.998]]){const o=roll();shut([0,1,2,3,4,5,6].map(i=>on(x-.0135*Math.cos(i*.9+o),y+.0135*Math.sin(i*.9+o),.0145)),[.18,.195,.22])}
    if(!low)for(let i=0;i<9;i++)cap(on(roll()*1.9-.95,4.05+roll()*1.1,.016),out,.004,[.12,.11,.105])
    // A narrow rim follows the crest, with half-round tabs that come down over the plates.
    tape([on(1.03,5.165),on(.44,5.449),on(-.46,5.449),on(-1.035,5.17)],out,.024,[.34,.35,.35],{lift:.012,rag:.08})
    for(const [x,a] of [[.8,.45],[.52,.45],[.354,0],[.158,0],[0,0],[-.178,0],[-.377,0],[-.524,-.45],[-.815,-.45]]){
      const w=x?1:.8,o=x?[crest(x)-.016,.0135]:[4.955,.015],c=Math.cos(a),s=Math.sin(a)
      shut([[0,0],[.046,0],[.026,-.014],[.019,-.03],[0,-.038],[-.019,-.03],[-.026,-.014],[-.046,0]].map(([u,v])=>on(x+(u*c+v*s)*w,o[0]+(v*c-u*s)*w,o[1])),x?[.31,.32,.32]:[.15,.165,.19])
    }
    // Pale blue tape at the crew-left end of the upper seam.
    tape([on(1.012,4.995),on(1.01,5.17)],out,.04,[.19,.215,.24],{lift:.016});tape([on(-1.045,4.975),on(-1.042,5.165)],out,.018,[.05,.055,.065],{lift:.018,rag:.7,every:.03})
    amber([on(-1.035,5.178,.016),on(-1.18,5.1,.012)],out,.007,{lift:.004})
    for(const [x,y] of [[-.66,3.942],[-.87,3.942],[-1.03,3.968]])shut(look(rounded([on(x-.011,y-.012,.017),on(x+.01,y-.012,.017),on(x+.011,y+.011,.017),on(x-.01,y+.012,.017)],.003),out),[.24,.11,.025])
    // A small brown cover, pressed in the shape of a capsule, on a riveted flange.
    const pill=(r,d)=>{const n=low?8:16;return Array.from({length:n},(_,i)=>{const a=(i+.5)/n*Math.PI*-2,e=Math.sin(a)>0?1:-1,x=r*Math.cos(a),y=r*Math.sin(a)+e*.048;return on(.7725+x*.848+y*.53,4.15-x*.53+y*.848,d)})}
    const rings=low?[[.041,.0145],[.029,.016],[.018,.026]]:[[.041,.0145],[.0295,.0155],[.0265,.022],[.0185,.0275],[.008,.03]]
    for(let i=1;i<rings.length;i++)rim(pill(...rings[i-1]),pill(...rings[i]),i<2?[.235,.2,.155]:[.225,.165,.105]);shut(look(pill(...rings[rings.length-1]),out),[.225,.165,.105])
    if(!low)for(const a of pill(.035,.0165))cap(a,out,.0035,[.5,.5,.48])
    shut(look([on(-.468,5.392,.017),on(-.503,5.392,.017),on(-.503,5.365,.017),on(-.468,5.365,.017)],out),DARK)
    // Up both sides a plain edge, then a column of crinkled foil held by tape. On
    // crew left it bends forward a little, AS11-40-5924 and 5927 together.
    const left=[[1.14,4.04,-1.746],[1.245,4.09,-1.73],[1.262,5.02,-1.739],[1.134,5.085,-1.753]]
    for(const s of [1,-1]){
      const [a,b,c,d]=s>0?left:[on(-1.18,4.04),on(-1.31,4.09),on(-1.287,5.02),on(-1.16,5.085)]
      plate(look([on(s*1.032,3.94),a,d,on(s*1.032,5.18)],out),WARM,{bend:.006});rivets(on(s*1.07,4,s>0?0:.012),on(s*1.06,5.1,s>0?0:.012),out,{gap:.19,size:.007,rgb:GREY})
      crumple(look([a,b,c,d],out),{step:.021,bend:.018,size:.045},crisp);amber([a,d],out,.008);amber([b,c],out,.008)
      // Its lower corner is cut off by a sheet of bare metal that leans in and
      // runs forward to the wall. From the front it mirrors bright ground, from
      // behind the shadow of the lander.
      const foot=[s*1.03,3.934,z],edge=s>0?[1.246,4.15,-1.731]:[-1.305,4.15,z],end=[s*1.53,4.44,-1.21]
      plate(look([foot,[s*.41,3.862,-.76],[s*1.39,4.42,-.85],end],[s,-1,0]),sheet,{bend:.004,size:.7,swell:.004,step:.16,pin:.25,soft:true});shut(look([foot,end,edge],[s,-1,0]),sheet)
    }
    // The rear one of the two small aerials that kept the lander in touch while it
    // turned in flight, in a white ring. AS11-40-5922, 5923 and 5924 show it.
    spin([[.071,0],[.069,.011],[.064,.02],[.06,.022],[.055,.017],[.053,.004],[0,.003]],on(-1.12,4.735,.002),out,[.33,.32,.3],22);coil(on(-1.12,4.735,.004),[.06,-.11,-1],[.042,.024,.018])
    // Its roof falls to both sides: grey on crew left, crinkled foil on crew right.
    const f=-.835
    plate(look([[.455,5.462,z],[.455,5.48,f],[-.455,5.48,f],[-.455,5.462,z]],[0,1,0]),lavender,{step:.25})
    plate(look([[.455,5.462,z],[.455,5.48,f],[1.385,5.14,f],left[2]],[1,2,0]),lavender,{bend:.008});crumple(look([[-.455,5.462,z],[-.455,5.48,f],[-1.385,5.14,f],[-1.287,5.02,z]],[-1,2,0]),{step:.07,bend:.024,size:.12})
    // A pale dome stands on it, and a white cone on a bracket. AS11-40-5927, 5929
    // and 5931 show them. What they were for we do not know.
    spin([[.045,0],[.041,.02],[.025,.042],[0,.05]],[.48,5.468,-1.53],[.2,1,0],PALE,10)
    const tip=[1.189,5.428,-.889],base=[1.206,5.338,-.93],up=add(tip,base,-1);spin([[0,.002],[.046,0],[.047,.008],[.034,.05],[.016,.09],[0,.101]],base,up,BRIGHT,14);rod(base,add(base,up,-.45),.02,DARK,7)
    strap([add(base,up,-.3),[1.2,5.27,-.955],[1.207,5.2,-.96]],[[.2,0,-1]],.022,.012,WHITE)
    // Its floor runs forward and in. Ribs cross it from side to side, 3.5 cm apart:
    // a wide shallow slope, then a narrow one that catches light.
    // Sunlight thrown up by the foil on the deck below makes it glow brown in
    // AS11-40-5924 and 5927. Our light does not bounce like that, so its paint is
    // much lighter than the real one. The Sun itself never reaches it.
    const ribs=low?14:29,rib=(x,k)=>[x*(1-.6*k),3.934-.072*k,z+1.022*k],lit=[2,1.42,1.38],ridge=lit.map(c=>c*1.2),valley=lit.map(c=>c*.86)
    weave((u,v)=>{const j=Math.round(v*ribs*2),[x,y,w]=rib(-1.035+2.055*u,((j>>1)+(j&1?.66:0))/ribs);return [x,y-(j&1)*.0035,w]},1,ribs*2,lit,{facets:true,uv:[0,0,1,1],tint:(u,v)=>v*ribs*2%2<1?valley:ridge})
    strap([[.0325,3.943,-1.775],[.031,3.921,-1.69],[.004,3.855,-.78]],[[0,-1,0]],.042,.012,ridge);if(!low)for(let i=0;i<13;i++)cap([.0305-.026*i/13,3.914-.0665*i/13,-1.67+.89*i/13],[0,-1,0],.0055,[.5,.3,.28])
    for(const s of [1,-1])strap([[s*1.02,3.943,-1.775],[s*.985,3.921,-1.69],[s*.414,3.852,-.78]],[[0,-1,0]],.02,.012,lit)
    if(!low)for(let i=0;i<8;i++)cap([-1.0+.025*i,3.917-.0035*i,-1.67+.043*i],[0,-1,0],.004,[.45,.28,.26])
    // A crumpled scrap of foil fills its corner on crew right.
    crumple(look([[-.79,3.916,-1.772],[-1.028,3.918,-1.79],[-1.008,3.91,-1.685],[-.868,3.908,-1.63]],[0,-1,-.2]),{step:.03,bend:.02,tint:()=>{const k=.3+1.2*roll();return [.75*k,.6*k,.5*k]}},PALE);amber([[-1.028,3.915,-1.788],[-1.008,3.906,-1.685],[-.92,3.903,-1.629],[-.868,3.906,-1.63]],[0,-1,0],.01,{lift:.012})
    tape([on(1.03,3.936),on(-1.035,3.936)],out,.008,[.24,.235,.215],{lift:.012})
  }

  // --- The front of the cabin, where the crew stood at their windows ---------
  function cabin(){
    // The cabin is a drum 2.34 m across that lies fore and aft. The wall with
    // the window leans back: 'glass' tells how far forward it is at a place.
    const mid=4.5,R=1.19,glass=(x,y)=>(-.0146-.718*x+.29*y)/.632,arc=a=>[R*Math.cos(a),mid+R*Math.sin(a)]
    for(const s of [1,-1]){
      const S=list=>side(s,list),wall=s>0?.806:.77,f=folds(seed+=3,{size:.3,depth:.01}),dark=(l,how)=>plate(S(l),black,{rows:true,...how})
      // The cheek below the window: one flat sheet on each side of a taped seam.
      // On crew left it ends with the drum, on crew right in a line of its own.
      const brim=s>0?Array.from({length:low?7:11},(_,i,n=low?6:10)=>{const [x,y]=arc(-1.02+i/n*1.04);return [y,x]}):[[3.6,.625],[3.656,.813],[3.717,1.058],[3.759,1.105],[3.804,1.125],[4.028,1.192],[4.28,1.26],[4.561,1.237]]
      const inner=y=>.511+(4.523-y)*.124,outer=s>0?y=>Math.sqrt(Math.max(.01,R*R-(y-mid)**2)):y=>between(brim,y)[1],deep=y=>1.727-.012*(4.523-y)-Math.max(0,3.86-y)*.11
      const cheek=(y0,y1,step,rows)=>weave((u,v)=>{
        const k=s>0?u:1-u,y=rows?rows[Math.round(v*(rows.length-1))]:y0+(y1-y0)*v,a=inner(y),b=Math.max(a+.004,outer(y)),x=a+(b-a)*k,e=ease(Math.min(Math.min(k,1-k)*(b-a)/.06,(y-y0)/.05,(y1-y)/.05))
        return [s*x,y,deep(y)+e*(f(x,y)+.004)+(y0<3.6?-.004:0)]
      },steps(.65,step),rows?rows.length-1:steps(y1-y0,step),s>0?tanned:black,{uv:s>0?[.03,.03,.44,Math.min(.45,y1-y0)]:[0,0,.5,Math.round((y1-y0)*2)/2]})
      const cut=s>0?3.825:4.07,on=(x,y,d=.006)=>[s*x,y,deep(y)+d]
      cheek(cut,4.523,.09);if(s>0)cheek(3.515,cut,.07);else cheek(3.6,cut,.07,[3.6,3.63,3.656,3.69,3.717,3.759,3.804,3.88,3.96,4.028,4.07])
      // The sheets behind, from the edge of a flat face back to the wide middle.
      const hull=line=>weave((u,v)=>{const a=line[Math.round(v*(line.length-1))],k=s>0?u:1-u;return [s*a[0],a[1],a[2]+(wall-a[2])*k]},2,line.length-1,black,{uv:[0,0,1,1],tint:s>0?()=>SHY:null})
      const curve=brim.map(([y,x])=>[x,y,deep(y)]);hull(curve.map(([x,y,z])=>[x,y,z-.004]))
      if(s<0)shut([[-.625,3.6,1.687],[-.625,3.6,wall],[-.66,3.47,wall],[-.66,3.5,1.7]],black)
      // Rows of rivets run along it. On crew right AS11-40-5915 shows them, and a
      // thin pale line below.
      for(const [a,z,e,gap] of s>0?[[-.85,1.66,.84,.09],[-.55,1.66,.84,.09],[-.25,1.66,.84,.09]]:[[-2.74,1.39,.88,.05],[-2.48,1.485,.9],...quality==='high'?[[-2.98,1.38,.88,.09]]:[]]){
        const n=[Math.cos(a),Math.sin(a),0],p=z=>[n[0]*(R+.002),mid+n[1]*(R+.002),z];if(gap)rivets(p(z),p(e),n,{gap});else tape([p(z),p(e)],n,.012,PALE,{lift:.006,rag:0,every:1})
      }
      // On crew right that tape shines only where it leans toward the ground.
      tape([on(.505,4.518),on(s>0?1.19:1.222,4.517)],[0,0,1],s>0?.015:.01,s>0?BRIGHT:[.13,.085,.07],{lift:.008,rag:.5});if(s<0)for(const [i,j,rgb] of [[.8,1.045,BRIGHT],[.52,.76,BRIGHT],[.22,.42,AMBER]])tape([on(.505+.685*i,4.518),on(.505+.685*(i+j)/2,4.518),on(.505+.685*j,4.517)],[0,0,1],.014,rgb,{lift:.01,rag:.9,every:.04});tape([on(inner(cut),cut),on(outer(cut),cut)],[0,0,1],s>0?.009:.007,s>0?SILVER:[.2,.19,.18],{lift:.008,rag:.6})
      const hem=curve.map(([x,y,z])=>[s*x,y,z]);tape(s>0?hem:hem.slice(1),[0,0,1],s>0?.012:.008,s>0?[.2,.17,.13]:[.12,.1,.1],{lift:.004})
      if(s<0){
        rod([-.64,3.612,1.71],[-1.06,3.714,1.716],.004,PALE,5);for(const y of [4.49,4.1,4.04])rivets(on(inner(y)+.02,y,.012),on(outer(y)-.03,y,.012),[0,0,1],{gap:.055})
        const heart=[-.86,4.14,1.73];for(let i=1;i<7;i++)rivets(mix(hem[i],heart,.07),mix(hem[i+1],heart,.07),[0,0,1],{gap:.06})
      }else{rivets(on(.6,3.87,.012),on(.95,3.87,.012),[0,0,1],{gap:.12,rgb:DARK});for(const i of [1,4,7])if(hem[i+1])amber([hem[i],mix(hem[i],hem[i+1],.5)],[0,0,1],.02,{lift:.007})}
      dome(on(...s>0?[.726,3.893]:[.956,3.801],.035),s,s>0?1:.5)
      // Above the cheek a black face leans back and meets the window along a
      // slanting edge. The window itself looks inward and down.
      const lean=(s>0?[[1.225,4.525],[1.23,4.68],[1.235,4.89],[1.196,5.03],[1.16,5.06],[1.048,5.09]]:[[1.225,4.525],[1.262,4.68],[1.268,4.82],[1.243,4.93],[1.196,5.05],[1.048,5.09]]).map(([x,y])=>[x,y,1.727-.378*(y-4.525)]),fold=[.66,5,1.53],peak=[.929,5.254,1.387]
      shut(look(S([[.51,4.525,1.727],...lean,fold,[.515,4.835,1.61],[.41,4.7,1.664],[.41,4.6,1.7]]),[0,.4,1]),black);shut(look(S([fold,lean[5],peak,[.875,5.243,1.389]]),[0,.6,1]),black);hull([...lean,peak])
      rivets([s*.6,4.56,1.716],[s*1.19,4.56,1.716],[0,.35,.93],{gap:.055});rivets([s*1.2,4.6,1.7],[s*1.2,4.9,1.587],[0,.35,.93],{gap:.055});rivets([s*.56,4.87,1.602],[s*.85,5.2,1.42],[0,.35,.93],{gap:.055})
      // A sliver of sheet on crew left that the Sun reaches through the gap behind
      // it. It looks to the side: AS11-40-5863 and 5866 show it as a white blade,
      // from the foot of the ladder it is hidden.
      if(s>0){const q=pen([.36,.355,.33]),k=q.n;for(const a of [[1.224,5.008,1.499],[1.283,4.742,1.655],[1.27,4.843,1.488],[1.24,4.94,1.47]])corner(q,...a,.6,.3,-.74,0,0);four(q,k,k+1,k+2,k+3)}
      pane(s,glass)
      // The sides of the nose, black below and tan above.
      dark([[.41,4.66,2.245],[.41,4.7,1.668],[.423,5.361,1.957],[.405,5.36,2.212]],{bend:.006})
      plate(S([[.405,5.36,2.212],[.423,5.361,1.957],[.392,5.736,2.007],[.34,5.7,2.18]]),tanned,{bend:.005});tape(S([[.427,5.357,1.963],[.397,5.732,2.015]]),[s*.75,.1,.65],.022,s>0?COAL:[.27,.225,.18],{lift:.006})
      if(s<0)shut(look(S([[.42,5.355,1.957],[.45,5.355,1.954],[.426,5.742,2.003],[.39,5.738,2.007]]),[0,0,1]),tanned)
      rivets([s*.424,5.4,1.98],[s*.402,5.7,2.02],[s*.75,.1,.65],{gap:.045,size:.005,rgb:WHITE});rivets([s*.402,4.72,2.25],[s*.398,5.34,2.217],[0,0,1],{gap:.05})
      // The brow, a long tan plate over the window that ends in a curve.
      // On crew right it stands two to three centimetres farther out.
      const out=s>0?0:.022,brow=[[.392,5.738,2.006],[.51,5.69,1.872],[.6,5.635,1.77],[.7,5.575,1.658],[.78,5.51,1.566],[.86,5.42,1.472],[.94,5.32,1.378]].map(([x,y,z])=>s>0?[x+.01,y+.012,z]:[x+.03,y,z]),wave=folds(seed+=3,{size:.3,depth:.01})
      weave((u,v)=>{const k=s>0?u:1-u,a=mix([.425+out,5.36,1.957],[.929+out,5.254,1.387],k),b=along(brow,k),e=ease(Math.min(k,1-k,v,1-v)*5)*(wave(k*.8,v*.4)+.004);return [s*(a[0]+(b[0]-a[0])*v+.747*e),a[1]+(b[1]-a[1])*v,a[2]+(b[2]-a[2])*v+.665*e]},steps(.8,.1),steps(.3,.1),tanned,{uv:[.03,.03,.45,.35]})
      spin([[.042,0],[.042,.004],[0,.006]],s>0?[.596,5.533,1.822]:[-.592,5.545,1.844],[s*.74,-.03,.66],[.07,.055,.045],14)
      for(const [x,y,z] of [[.52,5.45,1.875],[.68,5.45,1.71],[.8,5.38,1.565],[.47,5.62,1.94]])cap([s*(x+.01+out),y,z+.012],[s*.74,-.03,.66],.007,DARK)
      // Behind the brow lies a dark valley beside the raised middle of the roof.
      dark(brow.filter((_,i)=>i%3===0).slice(0,2).concat([[.68,5.55,wall],[.4,5.72,wall]]),{bend:.006});dark([brow[3],brow[6],[.96,5.31,wall],[.68,5.55,wall]],{bend:.006})
      dark([[.372,5.985,1.985],[.392,5.73,2.0],[.4,5.72,wall],[.372,s>0?5.975:6.05,wall]],{bend:.006});dark([[.933,5.239,1.39],[.933,5.239,wall],[.96,5.31,wall],[.94,5.32,1.378]],{bend:0})
      recess(s,S)
    }
    // The nose: a black front with a row of rivets up its middle line.
    plate([[-.405,4.7,2.236],[.405,4.655,2.251],[.4,5.36,2.212],[-.4,5.36,2.212]],black,{bend:.007,size:.4});plate([[-.4,5.36,2.212],[.4,5.36,2.212],[.335,5.6,2.198],[-.335,5.6,2.198]],black,{bend:.004})
    rivets([0,5.19,2.22],[0,5.59,2.204],[0,0,1],{gap:.047,size:.0065,rgb:[.34,.25,.21],always:true});for(const s of [1,-1])rivets([s*.39,4.76,2.246],[s*.385,5.34,2.219],[0,0,1],{gap:.06})
    // Four plates lean back from it to the roof: tan at the corners, bare
    // metal beside them, black in the middle.
    const foot=[[-.335,5.6,2.198],[-.2,5.6,2.2],[.2,5.6,2.2],[.335,5.6,2.198]],head=[[-.404,6.015,1.98],[-.225,6.012,1.997],[.225,6.0,1.997],[.375,5.985,1.985]]
    for(const [i,what] of [[0,tanned],[1,black],[2,tanned]])plate([foot[i],foot[i+1],head[i+1],head[i]],what,{bend:.005})
    shut([[-.325,5.612,2.202],[-.19,5.605,2.207],[-.085,5.75,2.126],[-.172,5.945,2.042]],[.2,.19,.2]);shut([[.19,5.605,2.207],[.3,5.61,2.204],[.24,5.76,2.136],[.15,5.7,2.158]],[.2,.19,.2])
    for(const s of [1,-1])shut(look([[s*.335,5.6,2.198],[s*.34,5.7,2.18],s<0?head[0]:head[3],[s*.392,5.736,2.007]],[s,0,1]),tanned)
    // The raised middle, with crinkled foil along the edge that the Sun meets, and
    // a tan strip below it.
    plate(look([head[0],head[3],[.372,5.975,.81],[-.4,6.05,.81]],[0,1,0]),black,{step:.25})
    wrap([[1.04,6.02],[1.17,6.06],[1.27,6.08],[1.37,6.074],[1.49,6.045],[1.62,6.015],[1.75,6.02],[1.9,6.0]].map(([z,y],i)=>[[-.4,y,z],[0,0,1],.026+.012*Math.sin(i*3.3)]),{sides:7,rows:low?1:2,tint:null})
    for(const [z,l] of [[1.17,.05],[1.26,.06],[1.35,.085]])rod([-.42,6.05,z],[-.424,6.03-l,z+.01],.011,bare(),5,.005)
    strap([[-.408,5.972,1.66],[-.408,5.982,2]],[[-1,.2,0]],.06,.01,tanned)
    // A small round block stands on it, tan, with one flat side to the front and
    // the round one to the crew's right. What it is has not been found.
    spin([[0,.035],[.066,.035],[.066,-.035],[0,-.035]].reverse(),[.1,6.23,1.345],[1,0,0],[.3,.25,.2],12);box([.1,6.09,1.345],square,.05,.2,.05,DARK)
    beacon();fittings()
  }

  // A window: an opening in the black wall, brown tape round it, and a pane.
  function pane(s,glass){
    const way=unit([.718*s,-.29,.632]),flat=([x,y])=>[x,y,glass(x,y)]
    const wall=[[.41,4.7],[.5,4.75],[.94,5.2],[.929,5.254],[.423,5.361]].map(flat),corners=[[.439,5.311],[.511,4.824],[.856,5.23]].map(flat),c=[0,1,2].map(i=>(corners[0][i]+corners[1][i]+corners[2][i])/3)
    // An outline inside or outside the opening, 'd' in front of the wall.
    const at=(k,d)=>{const l=rounded(corners.map(a=>mix(c,a,k)),.036*k).map(a=>add(a,[.718,-.29,.632],d));return s>0?l:l.map(([x,y,z])=>[-x,y,z]).reverse()}
    const hole=at(1,0),q=pen(black),first=q.n,edge=side(s,wall),flatly=l=>l.map(([x,y])=>new T.Vector2(x,y))
    for(const [x,y,z] of [...edge,...hole])corner(q,x,y,z,...way,x,y)
    for(const [i,j,k] of T.ShapeUtils.triangulateShape(flatly(edge),[flatly(hole)]))three(q,first+i,first+j,first+k)
    const band=(a,b,what)=>rim(a,b,what,way)
    band(at(1.05,.004),at(1.008,.005),[.17,.09,.052]);band(at(1.008,.005),at(.98,.004),[.06,.038,.03]);band(at(.98,.004),at(.955,-.012),[.11,.062,.04])
    // Amber tape goes round its two upper corners.
    for(const [a,b,l] of [[0,2,.06],[0,1,.07],[2,0,.07],[2,1,.06]]){const e=unit(add(corners[b],corners[a],-1)),m=k=>{const [x,y,z]=add(corners[a],e,k);return [s*x,y,z]};tape([m(.012),m(.012+l)],way,.016,AMBER,{lift:.007,rag:.4})}
    // Inside the pane there is a second one with a frame of its own, and the
    // dark cabin with a card and a cord that AS11-40-5862 shows.
    band(at(.965,-.012),at(.965,-.055),COAL);band(at(.965,-.05),at(.915,-.05),[.12,.065,.04]);band(at(.915,-.05),at(.96,-.34),COAL);shut(at(.96,-.34),COAL)
    const thing=(list,what)=>shut(look(list.map(([x,y,z])=>[s*x,y,z]),way),what)
    thing([[.543,5.31,1.47],[.603,5.325,1.408],[.609,5.24,1.363],[.541,5.226,1.434]],[.1,.075,.06])
    rod([s*.541,5.37,1.49],[s*.527,5.03,1.36],.006,[.1,.07,.045],5);rod([s*.459,5.2,1.515],[s*.621,5.18,1.322],.009,[.08,.06,.05],5)
    // The pane hangs a little steeper than its wall. Seen from the ladder it
    // mirrors the ground and not the sky.
    const g=pen(coated),n=unit([.718*s,-.325,.632]),o=at(.962,-.008),k0=g.n
    for(const [x,y,z] of o)corner(g,x,y,z,...n,x,y);for(let i=2;i<o.length;i++)three(g,k0,k0+i-1,k0+i)
  }

  // One side of the hollow in front of the hatch. Its wall is loose orange film:
  // dull red in the shade toward the hatch, shining on the rounded front edge,
  // which looks at the ground.
  function recess(s,S){
    // The film on crew left is seen from the sunlit side: AS11-40-5872.
    const front=[[4.66,.411,2.238],[4.52,.42,2.21],[4.14,.488,2.085],[3.97,.512,1.985],[3.62,.532,1.862]]
    const edge=y=>between(front,y).slice(1),wall=s>0?REDFILM.map(([k,c])=>[k,[c[0]*4.2,c[1]*6.5,c[2]*6]]):REDFILM,a=folds(seed+=3,{size:.09,depth:.014}),b=folds(seed+=3,{size:.2,depth:.016}),nv=low?10:quality==='high'?40:27
    const round=y=>s>0?.015+.027*ease((4.62-y)/.5):.021+.007*ease((4.16-y)/.12)
    const rows=Array.from({length:nv+1},(_,j)=>{const y=3.55+1.095*j/nv,[x,z]=edge(y);return [y,x,z,round(y),.511+(4.523-y)*.124]}),at=v=>rows[Math.round(v*nv)]
    weave((u,v)=>{
      const k=s>0?u:1-u,[y,x,z,r]=at(v),b0=[.447,1.715+(4.44-Math.min(4.44,y))*.13],c0=[x-.02,z-r],d=(a(k*.9+s,y*1.3)+b(k*.9,y*.6+s))*Math.min(1,k*6,(1-k)*6)
      return [s*(b0[0]+(c0[0]-b0[0])*k-d),y,b0[1]+(c0[1]-b0[1])*k+d*.3]
    },low?3:quality==='high'?9:6,nv,REDFILM[0][1],{facets:true,tint:mixed(...wall)})
    // On crew left the film hangs loose round a broad edge, in pleats that overlap
    // like shingles, and ends a hand behind it. On crew right it is drawn tight as
    // far as the cheek, and creased only below.
    const ends=([y,x,z,r,c],part)=>{const a=x-.02+2*r,b=z-r;return [a+(c-a)*part,b+(1.722-.012*(4.523-y)-Math.max(0,3.86-y)*.11-b)*part]}
    weave((u,v)=>{
      const k=s>0?u:1-u,row=at(v),[y,x,z,r]=row;let p,way
      if(k<.64){const q=k/.64*Math.PI;p=[x-.02+r-r*Math.cos(q),z-r+r*Math.sin(q)];way=[-Math.cos(q),Math.sin(q)]}else{p=ends(row,(k-.64)/.36*(s>0?.2:1));way=[1,.4]}
      const held=Math.min(1,k*6,(1-k)*6),loose=s>0?1:.12+.88*ease((4.12-y)/.08),pleat=s>0?.022*((y*6.3+b(k*2,y)*40+9)%1):0,d=((a(k*.5+s,y*1.3)+b(k*.5,y*.6+s))*loose*.6+pleat)*held
      return [s*(p[0]+d*way[0]),y+d*.2,p[1]+d*way[1]]
    },low?6:quality==='high'?16:10,nv,copper,{facets:true})
    if(s>0)weave((u,v)=>{const row=rows[Math.round(v*nv)],a=ends(row,.17),b=ends(row,1);return [a[0]+(b[0]-a[0])*u,row[0],a[1]+(b[1]-a[1])*u]},1,low?3:9,black,{uv:[0,0,.25,1]})
    // Bands hold the film: dark tape on crew left, on crew right two wraps of foil
    // with a pale strap between them.
    for(const y of s<0?[4.09,3.965]:[4.33,3.84]){const [x,z]=edge(y),r=s<0?.034:.043;wrap([-.022,-.008,.008,.022].map((d,i)=>[[s*(x+.002),y+d,z-r+.006],[0,1,0],r*(i%3?1.12:.95)]),{sides:9,deep:.007,size:.03,tint:s<0?null:mixed([.7,RUST],[.3,AMBER])})}
    if(s<0)strap([[-.527,3.99,2.0],[-.515,4.065,2.055]],[[-.6,0,1]],.03,.008,PALE)
    const fold=[[.411,4.655,2.236],[.413,4.518,2.203],[.312,4.572,2.11]]
    shut(look(S(fold),[-s,-.4,0]),[.36,.315,.28]);shut(look(S([fold[0],fold[2],[.33,4.6,2.11]]),[0,-1,0]),[.36,.315,.28])
  }

  // The round light by which the command module could find Eagle in the dark.
  function beacon(){
    const from=[.004,5.002,2.224],out=[0,.03,1]
    spin([[.156,0],[.156,.012],[.148,.018],[.142,.018],[.14,.022],[.128,.022],[.126,.026],[.112,.026],[.104,.02],[.1,.006]],from,out,WHITE,40)
    // The glass is ribbed from side to side, not evenly.
    const n=low?5:9,row=i=>{const y=-.1+.2*(i+(i%n?.35*Math.sin(i*2.3):0))/n,x=Math.sqrt(Math.max(0,.0101-y*y));return [x,from[1]+y,from[2]+.012+(i%2)*.006]}
    for(let i=0;i<n;i++){const [a,b,c]=row(i),[d,e,f]=row(i+1);shut([[from[0]-a,b,c],[from[0]+a,b,c],[from[0]+d,e,f],[from[0]-d,e,f]],i%2?[.056,.041,.034]:[.085,.063,.053])}
    for(const [x,y] of [[-.27,5.016],[.279,5.006]]){spin([[.034,0],[.03,.012],[.018,.024],[0,.03]],[x,y,2.224],out,[.5,.46,.45],12);cap([x,y+.012,2.252],out,.008,DARK)}
    for(const [x,y] of [[-.091,5.184],[.108,5.187],[-.36,4.86],[.33,5.3],[-.3,5.42]])cap([x,y,2.228],out,.012,[.24,.19,.17])
    // The front one of the two small aerials. In AS11-40-5872 its tip looks out
    // past the white rail.
    spin([[.06,0],[.058,.012],[0,.012]],[.182,5.449,2.204],out,[.045,.037,.036],12);coil([.182,5.449,2.212],[0,0,1],bare([.11,.09,.082]))
    amber(Array.from({length:17},(_,i)=>[.182+.067*Math.cos(i*Math.PI/8),5.449+.067*Math.sin(i*Math.PI/8),2.207]),out,.011,{every:.02,lift:.006,rag:1.4})
    // A crumpled hose runs up from it.
    wrap([[.215,5.49],[.18,5.53],[.13,5.565],[.095,5.6]].map(([x,y])=>[[x,y,2.216],[-.75,.65,0],.009]),{sides:6,deep:.003,size:.02,tint:mixed([.3,FOIL],[.4,BRONZE],[.3,DULL])})
  }

  // Everything round the hatch that does not swing: ceiling, frame, sill, rail.
  function fittings(){
    const down=unit([0,-.92,.42]),ceil=(x,z)=>[x,4.445+(z-1.72)*.43-(x+.4)*.03*(z-1.72)/.52,z]
    // It looks at ground that lies in the shadow of the lander, so it is dim.
    plate([ceil(.402,2.246),ceil(-.403,2.236),ceil(-.44,1.715),ceil(.44,1.715)],[.17,.14,.108],{bend:.004,size:.4,tint:(u,v)=>{const g=1+.06*Math.sin(u*9+v*4)+.05*Math.sin(v*13-u*3);return [.17*g,.14*g,.108*g]}})
    // The lip of the overhang, with a piece of crinkled tape.
    strap([[-.405,4.683,2.243],[.405,4.638,2.256]],[[0,.1,1]],.026,.012,[.5,.43,.34]);rivets([-.38,4.682,2.252],[.38,4.64,2.264],[0,.1,1],{gap:.19,size:.006,rgb:GREY})
    // The tape looks a little down, and so it mirrors bright ground.
    plate([[.13,4.628,2.246],[.41,4.611,2.248],[.41,4.657,2.268],[.13,4.674,2.266]],bare(),{rough:true,bend:.014,size:.03,step:.016,pin:.004,tint:mixed([.6,[.8,.78,.76]],[.4,DULL])})
    // Two channels with a slot, light in front and brown behind.
    for(const x of [-.163,.17]){
      const a=add(ceil(x,2.215),down,.004),b=add(ceil(x,1.735),down,.004),m=k=>add(mix(a,b,k),down,.007)
      strap([a,b],[down],.062,.014,[.036,.028,.026]);strap([m(.03),m(.66)],[down],.026,.004,[.11,.05,.028]);strap([m(.04),m(.27)],[down],.017,.009,[.3,.27,.25])
      for(const d of [-.025,.025])rivets(add(m(0),[d,0,0]),add(m(1),[d,0,0]),down,{gap:.055,size:.0035,rgb:[.2,.18,.165]})
    }
    for(const [z,x0,x1] of [[2.02,-.33,.37],[1.865,-.38,.4]])rivets(add(ceil(x0,z),down,.002),add(ceil(x1,z),down,.002),down,{gap:.032,size:.0032,rgb:[.3,.27,.235]})
    spin([[.047,0,[.045,.035,.032]],[.045,.008,[.045,.035,.032]],[.034,.012,[.2,.165,.1]],[.024,.012,[.2,.165,.1]],[.02,.004,COAL],[0,.004,COAL]],ceil(.075,1.918),down,COAL,14)
    // The frame of the opening, .82 m wide, with a black seal round it.
    const wall=(x,y,d=0)=>[x,y,1.72+(4.44-y)*.13+d],hole=(w,h,r,d)=>rounded([[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]].map(([x,y])=>wall(x+.01,y+4.075,d)),r)
    rim(rounded([[-.455,3.66],[.455,3.66],[.455,4.45],[-.455,4.45]].map(([x,y])=>wall(x,y)),.004),hole(.86,.76,.09,0),tanned);rim(hole(.866,.766,.093,.008),hole(.826,.726,.076,.012),COAL)
    amber([wall(-.22,4.452,.004),wall(.44,4.452,.004)],[0,0,1],.014,{lift:.003});amber([wall(-.41,4.36,.014),wall(-.37,4.42,.014),wall(-.3,4.45,.014)],[0,0,1],.018,{lift:.003})
    // Behind it the cabin is a dark room.
    const room=[[-.41,3.7],[.43,3.7],[.43,4.45],[-.41,4.45]],shade=[.009,.009,.0095]
    for(let i=0;i<4;i++){const a=room[i],b=room[(i+1)%4];shut(look([wall(...a,-.005),wall(...b,-.005),[b[0],b[1],.95],[a[0],a[1],.95]],add([.01,4.07,0],[...mix([...a,0],[...b,0],.5)],-1)),shade)}
    shut(room.map(([x,y])=>[x,y,.96]),shade)
    // The sill, under more of the orange film.
    plate([[-.45,3.59,1.85],[.47,3.59,1.87],[.47,3.665,1.862],[-.45,3.665,1.842]],SILL[0][1],{bend:.014,size:.08,step:.04,pin:.02,rough:true,tint:mixed(...SILL)});plate(look([[-.45,3.665,1.842],[.47,3.665,1.862],[.455,3.69,1.815],[-.455,3.69,1.815]],[0,1,0]),SILL[1][1],{bend:.004,size:.1,step:.08,pin:.02,rough:true,tint:mixed(...SILL)})
    for(const x of [-.235,.191]){strap([[x-.045,3.64,1.872],[x+.045,3.64,1.875]],[[0,.3,1]],.014,.01,SILVER);strap([[x-.028,3.648,1.88],[x+.028,3.648,1.882]],[[0,.3,1]],.034,.012,BRIGHT)}
    // Under the hatch the cabin is black.
    shut([[-.66,3.5,1.72],[.66,3.5,1.72],[.53,3.6,1.84],[-.53,3.6,1.84]],COAL);shut([[-.53,3.6,1.84],[.53,3.6,1.84],[.53,3.655,1.822],[-.53,3.655,1.822]],COAL)
    for(const s of [1,-1])shut(look([[s*.53,3.6,1.84],[s*.636,s>0?3.515:3.6,1.675],[s*.66,3.5,1.72]],[s,-.2,.6]),COAL)
    under(look([[-.66,3.5,1.72],[.66,3.5,1.72],[.66,3.47,.8],[-.66,3.47,.8]],[0,-1,0]))
    // A pale scrap sticks to it below the sill, the same shape in five photographs.
    shut([[.066,3.533,1.768],[.05,3.56,1.8],[.022,3.572,1.815],[-.007,3.562,1.803],[-.037,3.539,1.776],[-.05,3.506,1.736],[-.037,3.499,1.727],[.013,3.509,1.739]],[.3,.28,.26])
    // The white rail that a hand finds first. It turns back over the roof.
    const rail=[[.524,3.64,1.858],[.486,4.056,2.113],[.437,4.539,2.268],[.391,4.975,2.27],[.312,5.7,2.245],[.33,5.84,2.232],[.37,5.915,2.19],[.413,5.937,2.136],[.398,6.005,1.296]]
    strap(rail.slice(0,5),[[.05,.4,1],[.05,.3,1],[.03,.05,1],[.03,.05,1]],.04,.013,WHITE);strap(rail.slice(4),[[.1,.3,1],[-.1,.7,1],[0,1,.6],[0,1,0]],.04,.013,WHITE)
    for(const [i,k] of [[2,0],[1,.02],[0,.04],[3,.02]]){const a=mix(rail[i],rail[i+1],k);for(const x of [-.009,.009])for(const y of [0,.028])cap(add(a,[x,y,.0085]),[.03,.1,1],.0035,GREY)}
    for(const [a,b] of [[[.392,4.97,2.262],[.392,4.97,2.24]],[[.435,4.55,2.26],[.42,4.58,2.225]],[[.35,5.35,2.25],[.35,5.35,2.21]],[[.4,5.96,1.8],[.4,5.88,1.8]],[[.398,6,1.32],[.42,5.93,1.32]]])rod(a,b,.009,GREY,6)
    // Under it stands a white frame, which the Sun catches from behind.
    const w1=[.405,5.93,2.06],w2=[.4,5.79,2.02],w3=[.4,5.88,1.68],w4=[.4,5.96,1.68]
    strap([w1,w2,w3],[[1,0,0]],.05,.012,WHITE);strap([w2,mix(w1,w4,.55)],[[1,0,0]],.035,.012,WHITE);strap([mix(w1,w2,.4),w3],[[1,0,0]],.02,.012,WHITE)
  }

  // --- Four groups of four small rockets -------------------------------------
  function thrusters(){
    // Behind, in the Sun, a seam is a dark line with a few specks of amber.
    const dull=(points,up,width,how)=>tape(points,up,width,[.017,.0085,.005],{lift:.012,rag:.8,spot:AMBER,every:.03,...how})
    // Clean foil, and patches where amber film still lies on it: 'much' of them,
    // and one on each side where the photographs show it. 'k' dims foil that looks
    // down.
    const film=[[.98,.72,.46],[.72,.37,.12],[.93,.84,.76]],clean=[1,1,1],spots=[[-1.47,4.42,1.74,.032],[1.435,4.42,1.737,.028]]
    const stain=(much,k=0)=>(u,v,x,y,z)=>{
      let c=clean;for(const a of spots)if(Math.hypot(x-a[0],y-a[1],z-a[2])<a[3])c=film[1]
      if(c===clean){const r=blot(u*10,v*11)/much;if(r<1)c=film[r*3|0]}
      const d=k*(.72+.56*roll());return k?[c[0]*d,c[1]*d*.92,c[2]*d*.88]:c
    }
    // The housing seen from above, from the body out, round its end and back:
    // across, along, then the heights of its lower edge, its taped seam and its
    // lid. Measured aft on crew right and in front on crew left, then mirrored.
    // Past its fourth corner the aft one lies in the shade, AS11-40-5922.
    const aft=[[1.297,1.777,4.15,4.595,5.02],[1.575,1.797,4.42,4.603,4.845],[1.705,1.812,4.49,4.662,4.855],[1.835,1.781,4.455,4.612,4.768],[1.853,1.7,4.44,4.6,4.775],[1.83,1.47,4.43,4.59,4.82],[1.53,1.21,4.44,4.62,4.96]]
    // The front one on crew right was measured by itself, because its foil hangs a
    // little otherwise. settle() brings both to the same distance from the middle.
    const port=[[1.305,1.74,4.372,4.585,4.69],[1.505,1.765,4.46,4.605,4.78],[1.6,1.83,4.433,4.583,4.785],[1.752,1.793,4.428,4.558,4.795],[1.832,1.643,4.408,4.556,4.78],[1.77,1.556,4.418,4.566,4.77],[1.3,1.173,4.458,4.628,4.81]]
    const star=[[1.345,1.705,4.345,4.63,4.735],[1.52,1.745,4.445,4.638,4.815],[1.64,1.79,4.495,4.643,4.83],[1.76,1.77,4.485,4.633,4.835],[1.832,1.643,4.465,4.595,4.825],[1.77,1.5,4.455,4.595,4.815],[1.3,1.173,4.46,4.64,4.84]]
    // Behind, the lid is drawn in, and an apron of foil hangs from the lower edge.
    const peak={2:[1.768,4.82,1.835],5:[1.71,4.8,1.38],6:[1.53,5.0,1.215]},apron=[[1.31,4.08,1.7],[1.43,4.115,1.7],[1.535,4.195,1.7],[1.64,4.35,1.72]]
    for(const sx of [1,-1])for(const sz of [1,-1]){
      const ahead=sz>0,plan=ahead?sx>0?port:star:sx>0?[[1.25,1.736,4.15,4.595,5.02],...aft.slice(1)]:aft,near=sx>0?1.195:1.255
      const M=p=>[sx*p[0],p[1],sz*p[2]],P=(i,h)=>M(h===4&&!ahead&&peak[i]||[plan[i][0],plan[i][h],plan[i][1]]),heart=M([1.6,4.6,1.5])
      const outward=l=>look(l,add([0,1,2].map(i=>l.reduce((s,a)=>s+a[i],0)/l.length),heart,-1)),normal=(a,b)=>{const n=unit(cross(add(b,a,-1),[0,1,0]));return dot(n,add(a,heart,-1))<0?n.map(v=>-v):n}
      for(let i=0;i<6;i++){
        plate(outward([P(i,3),P(i+1,3),P(i+1,4),P(i,4)]),ahead||i>2?black:lavender,ahead&&i<4?{bend:.006,size:.2,pin:.03}:{bend:.018,size:.1,pin:.03,step:.045})
        // The corner of the aft groups is gathered in upright pleats.
        // In front long creases run across the foil, brown on the outer side.
        crumple(outward([P(i,2),P(i+1,2),P(i+1,3),P(i,3)]),ahead?{step:.023,bend:.02,size:.042,grain:[sx>0?.35:.8,3],blur:i<3,tint:i<3?stain(.05):sx<0?scorched:null}:{step:.028,more:i===2?(u=>.012*Math.abs((u*5)%1-.5)):null},ahead?satin:crisp)
        if(ahead)amber([P(i,3),P(i+1,3)],normal(P(i,3),P(i+1,3)),.004);else dull([P(i,3),P(i+1,3)],normal(P(i,3),P(i+1,3)),.009);if(!ahead&&i<4)dull([P(i,2),P(i+1,2)],normal(P(i,2),P(i+1,2)),.007,{lift:.008,rag:1.2})
      }
      const lid=[0,1,2,3,4,5,6].map(i=>P(i,4)),deep=M(ahead?sx>0?[1.565,4.288,1.67]:[1.6,4.42,1.5]:[1.58,4.3,1.5])
      const below=(l,way=[0,-1,sz*.4],brown=!ahead)=>crumple(look(l,way),brown?{step:.034,bend:.022,size:.05,tint:scorched}:{step:.042,bend:.016,size:.1,tint:stain(.2,.72),blur:true})
      if(ahead){
        plate(look([lid[0],lid[1],lid[5],lid[6]],[0,1,0]),black,{bend:.006});shut(look([lid[1],lid[2],lid[3],lid[4],lid[5]],[0,1,0]),black)
        // Below, foil runs down to the frame of the deflector and back up to the body.
        const body=M([1.2,4.52,1.15]),lip=M(sx>0?[1.21,4.248,1.7]:[1.23,4.31,1.66]),a=M([near,sx>0?4.293:4.315,1.705]),b=M([near,sx>0?4.583:4.62,1.7]),c=P(0,2),d=P(0,3),low=M(sx>0?[1.627,4.4,1.705]:[1.662,4.437,1.682])
        for(let i=1;i<5;i++)below([P(i,2),P(i+1,2),deep],undefined,sx<0&&i>3)
        below([lip,deep,body],[0,-1,-sz*.4]);below([deep,P(5,2),P(6,2),body],[0,-1,-sz*.2],sx<0);amber([c,d],[0,0,sz])
        // In front the foil goes on to the cabin, and its lower edge hangs free.
        // On crew right only scraps of it shine before a black sheet.
        if(sx>0){crumple(look([a,c,d,b],[0,0,1]),{step:.024,bend:.02,size:.04,grain:[-.5,3],tint:u=>u%.05<.02?[.95,.78,.62]:[.72,.58,.5]});amber([a,b],[0,0,1],.007)}
        else{
          shut(look([a,c,d,b],[0,0,1]),black);amber([c,d],[0,0,1],.012,{lift:.012})
          for(const [x,y,w,h] of [[1.316,4.622,.016,.016],[1.293,4.616,.016,.015],[1.289,4.598,.025,.013],[1.313,4.548,.02,.026],[1.262,4.525,.036,.021],[1.279,4.472,.038,.021],[1.322,4.482,.026,.015],[1.317,4.44,.03,.021],[1.289,4.426,.022,.015],[1.262,4.456,.034,.026],[1.3,4.522,.05,.009]])scrap([-x,y,1.718],[(roll()-.5)*.9,-.45-roll()*.3,1],w*.9,h*.9,bare([.62,.57,.52]))
        }
        below([lip,deep,P(1,2),c]);below([lip,c,a]);below([a,lip,body,M([near-.005,4.52,1.15])],[0,-1,-.4])
        // Amber film round the lower bell.
        amber(Array.from({length:9},(_,i)=>add(low,[.056*Math.cos(i*.785),sx>0?-.018:.03,.056*Math.sin(i*.785)])),[0,-1,0],.016,{lift:.006,rag:1.4,every:.03})
        shut(look([b,d,M([plan[0][0],4.665,1.735]),M([near+.035,4.65,1.64])],[0,0,1]),black);shut(look([d,P(6,3),P(6,4),P(0,4)],[-sx,0,0]),black)
        for(const [x,y,z] of sx>0?[[1.331,4.634,1.752],[1.489,4.648,1.768],[1.68,4.638,1.82]]:[[1.385,4.665,1.72],[1.735,4.67,1.775]])rod(M([x,y-.03,z]),M([x,y+.025,z]),.012,[.09,.075,.08],6)
        // A bolt, and small tabs on the black sheet beside it.
        ball(M(sx>0?[1.654,4.62,1.838]:[1.694,4.84,1.72]),.013,sx>0?[.3,.275,.32]:bare([.8,.76,.7]))
        for(const [x,y,z,w,h,rgb] of sx>0?[[1.587,4.72,1.832,.013,.036,[.2,.175,.23]],[1.717,4.75,1.806,.036,.013,[.3,.25,.21]]]:[[1.355,4.832,1.69,.027,.032,[.24,.18,.135]]])shut(look([[-w,-h],[w,-h],[w,h],[-w,h]].map(([a,b])=>M([x+a/2,y+b/2,z])),[0,0,1]),rgb)
      }else{
        // Its lid slopes up to the wall, and a black sheet goes with it. On crew
        // right the lid is foil too: AS11-40-5872 shows it as a silver wedge.
        const wall=M([1.385,5.14,.845]),cover=l=>sx<0?crumple(look(l,[0,1,0]),{step:.06,bend:.022,size:.1}):shut(look(l,[0,1,0]),lavender)
        cover([lid[0],lid[1],lid[5],lid[6]]);cover([lid[1],lid[2],lid[3]]);cover([lid[1],lid[3],lid[4],lid[5]]);cover([lid[0],lid[6],wall])
        plate(look([P(6,2),M([1.385,4.42,.845]),wall,lid[6]],[sx,0,.4]),black)
        // On crew left bright foil edges it, as in AS11-40-5927.
        if(sx>0)for(const [a,b] of [[wall,lid[6]],[lid[6],lid[5]],[lid[5],P(5,3)]]){const d=[.012,.004,-.012],e=[-.03,.012,-.016];crumple(look([add(a,d),add(b,d),add(b,e),add(a,e)],[.3,.3,-1]),{step:.02,bend:.012},crisp)}
        const low1=mix(P(0,2),P(1,2),.5),A=(sx>0?[[1.262,4.078,1.731],[1.43,4.112,1.765],[1.49,4.24,1.76],[1.6,4.41,1.765]]:apron).map(M),rest=[...A,P(3,2),P(4,2),P(5,2),P(6,2),A[0]]
        // It hangs straight on crew left, in the Sun. On crew right it is tucked under.
        const hang=(l,what)=>crumple(look(l,[0,-.4,-1]),{step:.032,tint:what===burnt?scorched:null},what),edge=face(A[0],A[1],P(1,2))
        hang([P(0,2),low1,A[1],A[0]],crisp);hang([low1,P(1,2),A[2],A[1]],sx>0?crisp:satin);hang([P(1,2),P(2,2),A[3],A[2]],sx>0?crisp:burnt);hang([P(2,2),P(3,2),A[3]],burnt)
        amber(A,edge[2]>0?edge.map(v=>-v):edge,.012)
        for(let i=0;i<8;i++)below([rest[i],rest[i+1],deep],i<3?[0,-1,1]:i<5?[0,-1,-.4]:[0,-1,.2])
        // Patches of silver under a frame of amber tape.
        const patch=(c,n,w,h,rgb)=>{n=unit(M(n));const e=unit(cross([0,1,0],n)),u=cross(n,e),q=[[-w,-h],[w,-h],[w,h],[-w,h]].map(([a,b])=>add(add(add(c,n,.02),e,a/2),u,b/2));shut(q,bare(rgb));amber([...q,q[0]],n,.007,{lift:.003,rag:1})}
        patch(M([1.541,4.324,1.752]),[0,-.5,1],.052,.048,[.5,.4,.42]);patch(M([1.602,4.388,1.768]),[0,-.5,1],.05,.04,[.55,.55,.56])
        for(const [i,k,l] of [[3,.45,.4],[3,.75,.62]])patch(mix(mix(P(i,2),P(i+1,2),k),deep,l),face(P(i+1,2),P(i,2),deep).map((v,j)=>v*[sx,1,sz][j]*(face(P(i+1,2),P(i,2),deep)[1]<0?1:-1)),.05,.052,[.34,.29,.29])
        amber(Array.from({length:7},(_,i)=>M([1.703+.056*Math.cos(i*.785),4.405,1.719+.056*Math.sin(i*.785)])),[0,-1,0],.016,{lift:.006,rag:1.4,every:.03})
        // Pale blue labels on its corner, and small ones beside it.
        const a=P(2,3),b=P(3,3),label=(k,l,w,h,rgb)=>{
          const o=l>0?4:2,m=mix(P(2,o),P(3,o),k),f=face(a,b,m),n=dot(f,normal(a,b))<0?f.map(v=>-v):f,e=unit(cross([0,1,0],n)),u=cross(n,e),c=add(mix(mix(a,b,k),m,Math.abs(l)),n,.025)
          shut([[-w,-h],[w,-h],[w,h],[-w,h]].map(([d,g])=>add(add(c,e,d/2),u,g/2)),rgb)
        }
        if(sx<0){label(.5,.6,.042,.058,[.03,.046,.08]);label(.5,-.45,.042,.062,[.035,.055,.09])}else label(.7,.2,.032,.032,[.03,.046,.08])
        // A bolt mirrors the Sun, on each side in another place.
        ball(M(sx>0?[1.796,4.77,1.795]:[1.562,4.606,1.81]),.013,bare([.9,.86,.78]))
        for(const [x,y,z] of [[1.325,4.915,1.782],[1.32,4.76,1.782]])shut(look([[-.012,-.019],[.012,-.019],[.012,.019],[-.012,.019]].map(([a,b])=>M([x+a,y+b,z+.012])),[0,0,sz]),[.055,.075,.12])
        amber([P(0,2),P(0,3)],[0,0,sz])
      }
      // The jet that points aft is turned a little inward.
      const bells=ahead?sx>0?[[1.638,4.795,1.7],[1.627,4.4,1.705],[1.53,4.615,1.765],[1.742,4.61,1.585]]:[[1.665,4.865,1.67],[1.662,4.437,1.682],[1.57,4.673,1.715],[1.745,4.668,1.585]]:[[1.702,4.833,1.714],[1.703,4.409,1.72],[1.608,4.605,1.815],[1.807,4.612,1.614]]
      bells.forEach((a,i)=>nozzle(M(a),[[0,1,0],[0,-1,0],ahead?[0,.03,1]:[-sx*.22,.12,-1],[sx,.03,0]][i],ahead,!ahead&&i===2))
    }
  }
  // One bell, 146 mm across its mouth. Heat has drawn colours along it: mauve at
  // the throat and bronze toward the mouth in front, steel with a breath of plum
  // behind. Those that point aft turn from silver to plum to gold: sunlit foil just
  // below lights them, which ours does not, so their tones are lifted. Nine round
  // ribs, each with its own glint, so the Sun draws a line down them. The side
  // toward the ship mirrors its black wall. Behind, only what looks down to the sunlit
  // foil is bright, as in AS11-40-5922 and 5924. The front ones are painted dull where
  // they look forward, or in the shade they would mirror nothing but the black
  // sky. Their aft side, in the Sun, is as bright as the others.
  function nozzle(from,way,warm,lit){
    way=unit(way)
    const l=.176,[x,y]=frame(way),n=low?8:quality==='high'?26:12,rows=low?2:quality==='high'?20:18,turn=roll()*6,tone=[0,0,0],ahead=way[2]>.5,steel=[[.4,.36,.39],[.47,.48,.51],[.42,.36,.39]]
    const wide=v=>.0225+.0505*v**.8,wall=[-Math.sign(from[0])*.9,Math.sign(from[2])*.43],rib=low?0:.15,dark=.45
    for(const half of warm?ahead?[1]:[1,-1]:[0]){
      const dull=half>0,q=pen(dull?WHITE:polish),k=q.n,ripple=dull?.12:.3
      const [a,b,c]=dull?ahead?[[.19,.12,.11],[.31,.17,.1],[.19,.1,.07]]:[[.2,.135,.165],[.29,.195,.125],[.17,.105,.09]]:lit?[[.66,.62,.69],[.55,.35,.38],[.62,.46,.27]]:steel
      for(let i=0;i<=n;i++){
        const t=i%n/n*Math.PI*2,c1=Math.cos(t),s1=Math.sin(t),X=x[0]*c1+y[0]*s1,Y=x[1]*c1+y[1]*s1,Z=x[2]*c1+y[2]*s1,next=t+Math.PI/n
        const streak=ease(.5+.9*Math.sin(t*2+turn)*Math.cos(t*3+turn*2))*.85,shade=(dull?(way[1]<-.5?.7:1)*(1-.7*ease((.1-Z)/.3)):warm?1:1-.58*ease(Y*2+1))*(1-dark*ease((X*wall[0]+Z*wall[1]-.5)/.35))
        const here=!half||ahead||(x[2]*Math.cos(next)+y[2]*Math.sin(next))*half>0
        for(let j=0;j<=rows;j++){
          const v=j/rows,r=wide(v),h=l*v,up=low?-.25:-.25+(j&1?ripple:-ripple),m=1/Math.hypot(1,up),near=ease(v*1.6-.2),late=lit?ease(v*2.2-1.1):streak,d=shade*(j&1?1+rib:1-rib)
          for(let e=0;e<3;e++)tone[e]=(a[e]+(b[e]+(c[e]-b[e])*late-a[e])*near)*d
          corner(q,from[0]+X*r+way[0]*h,from[1]+Y*r+way[1]*h,from[2]+Z*r+way[2]*h,(X+way[0]*up)*m,(Y+way[1]*up)*m,(Z+way[2]*up)*m,t*r,h,tone)
          if(here&&i<n&&j<rows){const e=k+i*(rows+1)+j;four(q,e,e+rows+1,e+rows+2,e+1)}
        }
      }
    }
    spin([[.036,-.05],[.036,-.014],[.024,-.01],[.024,.004]],from,way,warm?[.075,.068,.08]:[.05,.042,.04],8)
    const end=lit?[.3,.275,.25]:[.03,.027,.025],deep=lit?[.14,.125,.11]:COAL,lip=warm?[.035,.029,.028]:[.17,.16,.16]
    spin([[.073,l,lip],[.0752,l+.001,lip],[.0715,l,end],[wide(.45)-.002,l*.45,mix(deep,end,.4)],[.02,.004,deep],[0,.004,COAL]],from,way,COAL,18)
  }

  // --- On the roof -----------------------------------------------------------
  // The tunnel to the command module, a small window beside it, and the target.
  function roof(){
    spin([[.47,-.02],[.47,.05],[.455,.066],[.42,.066],[.4,.045],[.4,0]],[0,6.135,0],[0,1,0],PALE,28);spin([[.4,.01],[.2,.04],[0,.05]],[0,6.135,0],[0,1,0],[.09,.085,.08],20)
    const a=[.392,5.73,2.0],n=face(a,[.94,5.32,1.378],[.54,5.635,.81]),on=(x,z,d)=>add([x,a[1]-((x-a[0])*n[0]+(z-a[2])*n[2])/n[1],z],n,d)
    const frame=(w,l,d)=>rounded([[.62-w,1.12+l],[.62+w,1.12+l],[.62+w,1.12-l],[.62-w,1.12-l]].map(([x,z])=>on(x,z,d)),.02)
    rim(frame(.09,.19,.012),frame(.0635,.16,.024),[.1,.09,.085]);shut(frame(.0635,.16,.016),COAL);shut(frame(.0635,.16,.02),coated)
    target()
  }
  // The other ship lined up on this when the two met again: a round plate 45 cm
  // across, sunk into the slope so that only its outer edge stands clear, and a
  // white cross 38 cm above it (LM News Reference, CPE-10). With that size the
  // plate fits its rim in AS11-40-5893, 5927 and 5929.
  function target(){
    const foot=[1.221,5.862,-.057],t=[1.167,6.232,-.048],up=unit([.061,1,.092]),post=add(t,foot,-1),arm=add(foot,post,.87)
    const n=low?5:9,x=unit(cross(up,[0,0,1])),z=cross(x,up),at=(i,h)=>{const a=(i/n-.5)*2;return add(add(add([1.197,5.803,-.048],x,Math.cos(a)*.2245),z,Math.sin(a)*.2245),up,h)}
    for(const h of [-.012,.004])shut(look(Array.from({length:n+1},(_,i)=>at(i,h)),[0,h,0]),h>0?PALE:[.3,.3,.32]);weave((u,v)=>at(n-u*n,-.012+v*.016),n,1,WHITE)
    spin([[.055,0],[.05,.012],[.016,.03]],add(foot,up,-.012),up,PALE,14);rod(foot,t,.011,WHITE,8);ball(t,.015)
    rod(add(arm,[.03,0,0]),add(arm,[-.15,0,0]),.008,WHITE,6);rod(add(foot,post,.6),add(arm,[-.09,0,0]),.007,WHITE,6);rod(add(arm,[0,0,.055]),add(arm,[0,0,-.055]),.006,WHITE,6)
  }

  function aerials(){
    const film=mixed([.6,[.4,.2,.09]],[.25,STAIN],[.15,[.5,.36,.24]])
    vhf([1.348,6.115,.671],[.815,.489,.31],[.065,-.256,.232],.11,[[[1.113,5.906,.721],.044],[[1.242,5.827,.737],.036],[[.79,6.12,.3],.026]],film)
    vhf([-.712,6.018,-1.374],[-.495,.509,-.705],[-.268,-.224,.02],.14,[[[-.5,6.07,-.85],.028],[[-.25,5.52,-.84],.03],[[-.5,5.47,-1.15],.042,film]],film)
    // Loose film hangs on a leg of the aft one, seen in AS11-40-5922.
    for(const way of [1,-1]){shut(look([[-.699,5.969,-1.151],[-.732,6.02,-1.115],[-.746,5.94,-1.06]],[way,0,0]),[.34,.27,.2]);shut(look([[-.744,5.929,-1.059],[-.771,5.991,-1.037],[-.754,5.918,-1.037]],[way,0,0]),[.3,.12,.03])}
    // The aerial for the walk: a mast, opened from inside, with a collar from which
    // eleven thin wires run down to a hoop. Solved from seven photographs.
    const foot=[.344,5.96,-.939],tip=[.32,7.177,-1.025],up=unit(add(tip,foot,-1)),m=h=>add(foot,up,h),knob=[.303,6.846,-.99]
    const hub=[.306,6.701,-.981],down=unit(add(m(1.02),hub,-1)),x=unit(cross(down,[0,0,1])),y=cross(down,x),n=low?7:11,knot=i=>{const a=i/n*Math.PI*2-.91;return add(add(hub,x,Math.cos(a)*.105),y,Math.sin(a)*.105)}
    rod(m(0),m(.68),.012,[.45,.45,.46],8);rod(m(.68),m(1.03),.0105,[.5,.5,.51],7);rod(m(1.03),tip,.005,PALE,5);ball(tip,.012);spin([[.0135,-.012],[.0135,.012]],m(.68),up,[.2,.13,.08],8);spin([[.012,-.018],[.018,-.004],[.012,.024]],m(1.02),up,[.34,.28,.24],8)
    rod(m(.89),knob,.004,PALE,3);ball(knob,.009);for(let i=0;i<n;i++){rod(m(1.02),knot(i),.0028,PALE,3);rod(knot(i),knot(i+1),.0026,PALE,3)}
    box([.339,5.98,-.927],square,.17,.05,.09,bare([.7,.69,.67]));box([.339,6.01,-.927],square,.19,.012,.11,PALE);box([.339,5.945,-.917],square,.13,.03,.06,DARK)
    radar();mount()
  }
  // One of the two aerials for talking in flight: two crossed rods 70 cm long
  // with white balls on their ends, and over them a post with four flat bars.
  // Its head and its legs are wrapped in foil of many tones, with a collar of
  // brown film. 'half' is half of the first rod, 'back' the length of the head.
  function vhf(m,way,half,back,legs,film){
    way=unit(way);half=add(half,way,-dot(half,way))
    const other=cross(way,half),x=unit(half),y=cross(way,x),p=(u,v,w)=>add(add(add(m,x,u),y,v),way,w),k=low?3:7
    wrap([[-.02-back,.046],[-.02-back*.6,.063],[-.055,.067],[-.02,.067]].map(([h,r])=>[p(0,0,h),way,r]),{rows:2,tint:mixed([.5,FOIL],[.28,[.42,.21,.095]],[.22,BRONZE])});wrap([[-.06,.069],[-.035,.074],[-.018,.071]].map(([h,r])=>[p(0,0,h),way,r]),{tint:film})
    for(const [g,r,tint] of legs){const a=p(0,0,-.01-back),w=add(g,a,-1);wrap([0,.25,.5,.75,1].map((q,i)=>[add(a,w,q),unit(w),r*(i%2?.9:1.08)]),{sides:8,rows:Math.max(1,Math.round(Math.hypot(...w)/.16)),deep:r*.25,size:.035,tint})}
    // The long rods, and a thin plate under a small box.
    for(const h of [half,other]){rod(add(m,h),add(m,h,-1),.0036,[.055,.045,.045],4);ball(add(m,h),.0135);ball(add(m,h,-1),.0135)}
    spin([[0,-.012],[.07,-.012],[.07,-.007],[0,-.007]],m,way,[.16,.13,.15],14);box(p(0,0,.018),[x,y,way],.075,.062,.045,PALE)
    rod(p(0,0,.04),p(0,0,.172),.0095,WHITE,7);box(p(0,0,.17),[x,y,way],.05,.024,.01,WHITE)
    // Each bar leaves the head of the post, winds half a turn round it eleven
    // centimetres out, and comes back in at the foot. One shape for both aerials
    // fits AS11-40-5862, 5866 and 5924 within two centimetres.
    const strip=bare([.5,.48,.5]),steps=low?[0,.06,.35,.65,.94,1]:[0,.015,.1,.22,.36,.5,.64,.78,.9,.985,1]
    for(let i=0;i<4;i++){
      const at=(q,o=0)=>{const t=q*Math.PI,a=.62+i*Math.PI/2-3.32*(q-.5),r=.11*Math.sin(t)**.2+o*Math.sin(t);return p(r*Math.cos(a),r*Math.sin(a),.098+(.077+o)*Math.cos(t))}
      for(const s of [1,-1])weave((u,v)=>{const q=steps[Math.round(v*(steps.length-1))],c=at(q),l=add(at(Math.min(1,q+.01)),at(Math.max(0,q-.01)),-1);return add(c,unit(cross(add(at(q,.01),c,-1),l)),s*(u-.5)*(.005+.006*Math.sin(q*Math.PI)))},1,steps.length-1,strip)
    }
  }

  // The rendezvous radar, as it was parked: two dark legs, and a dish that
  // looks up past the front of the cabin.
  function radar(){
    const leg=(l,w,t=.03)=>strap(l,[[0,.1,1]],w,t,[.036,.029,.028])
    leg([[.03,5.6,2.16],[-.225,6.3,2.2]],.07);leg([[.2,5.6,2.17],[.235,6.3,2.18]],.05);leg([[.205,6.04,2.185],[.215,6.31,2.185]],.1);leg([[-.235,6.25,2.18],[.24,6.29,2.18]],.04);leg([[.1,5.62,2.1],[-.02,5.95,2]],.045)
    // Bundles of cable in crumpled foil. The thickest rises over the middle of the
    // roof. Between the legs run thin dark bars.
    for(const [a,b,r,dim] of [[[-.028,6.24,1.71],[0,6.365,2.01],.066],[[.322,5.935,2.12],[.264,6.16,2.12],.036,1],[[-.137,6.095,2.215],[-.178,6.225,2.215],.03]]){const w=add(b,a,-1),l=unit(w);wrap([0,.25,.5,.75,1].map((q,i)=>[add(a,w,q),l,r*(i%2?1.06:.94)]),{sides:12,rows:3,deep:r*.2,size:.035,tint:dim?mixed([.5,[.24,.21,.2]],[.5,[.13,.11,.105]]):mixed([.6,FOIL],[.4,[.42,.4,.39]])})}
    spin([[.07,-.006],[.072,.004],[.062,.01],[0,.008]],[-.028,6.24,1.71],[-.09,-.39,-.92],[.33,.28,.22],12)
    leg([[-.02,6.155,1.735],[-.079,6.288,1.993]],.035,.02);for(const [a,b] of [[[0,6.28,2.1],[-.2,6.36,2.1]],[[0,6.245,2.1],[-.19,6.313,2.1]],[[-.033,6.228,2.1],[-.181,6.263,2.1]]])rod(a,b,.009,[.08,.062,.066],5)
    rod([-.12,6.1,2.21],[-.085,6.01,2.17],.006,bare(),5);shut([[-.1,6.015,2.17],[-.038,5.965,2.17],[-.08,6.035,2.17]],PALE)
    // Behind the dish the works are packed in a dark cone. A pale disc beside it
    // stands in the Sun on two short struts.
    box([0,6.335,2.27],square,.34,.1,.16,[.05,.042,.04]);const lens=[-.26,6.372,2.357]
    spin([[0,-.03],[.07,-.022],[.096,0],[.07,.02],[0,.03]],lens,[-.76,.55,-.34],WHITE,16);for(const a of [[-.17,6.29,2.31],[-.2,6.27,2.42]])rod(lens,a,.012,PALE,5)
    const c=[0,6.405,2.545],way=unit([0,.98,.19]),R=.305,D=.125,inner=[],n=low?3:6
    for(let i=0;i<=n;i++){const r=i/n;inner.push([R*r*.985,D*r*r-D+.006,[.075,.066,.064]])}
    spin([[0,-.285,DARK],[.15,-.285,DARK],[.168,-.272,[.05,.036,.033]],[.302,-.014,[.06,.043,.038]],[R+.003,.004,[.12,.085,.07]],...inner.reverse()],c,way,WHITE,26)
    // Four thin struts carry the small mirror in front of the dish.
    const [x,y]=frame(way),q=(u,v,w)=>add(add(add(c,x,u),y,v),way,w)
    for(const [u,v] of [[1,1],[-1,1],[1,-1],[-1,-1]])rod(q(u*.12,v*.12,-.1),q(u*.02,v*.02,.12),.0055,[.3,.27,.25],4)
    spin([[.02,-.03],[.045,-.012],[.045,.006],[0,.012]],q(0,0,.135),way,PALE,10)
  }

  // What carries the steerable dish, out on the crew's right, as AS11-40-5922
  // shows it from below and 5872 from the side: three legs in foil, a pleated
  // drum, two arms, and a box with cooling fins.
  function mount(){
    for(const [top,foot,r,tint] of [[[-1.66,6.072,-.09],[-1.37,5.8,-.475],.034,mixed([.5,DULL],[.3,BRONZE],[.2,[.2,.15,.15]])],[[-1.66,6.035,-.05],[-1.37,5.787,-.23],.054,mixed([.6,FOIL],[.28,DULL],[.12,STAIN])],[[-1.66,6.05,.03],[-1.335,5.815,.305],.052,mixed([.45,BRONZE],[.35,DULL],[.2,STAIN])]]){
      const way=add(foot,top,-1),l=Math.hypot(...way);wrap([0,.35,.7,1].map((k,i)=>[add(top,way,k),way,r*(i%2?1.02:.9)]),{rows:5,sides:10,deep:r*.22,size:.035,tint})
      spin([[r*.3,-.03],[r,-.02],[r*1.06,.0],[r*1.05,.05/l*.6]],top,way,[.16,.066,.019],9,.12);spin([[r*.97,-.014],[r*1.04,0],[r*.97,.014]],add(top,way,.9),way,[.13,.055,.016],9,.1)
    }
    // A crumpled sleeve rises from their meeting place and widens. On its end sits
    // the drum of the joint that turns the dish, 24 cm across, in pleated foil.
    const h=unit([-.83,-.24,.5]),hub=[-1.82,6.015,-.032],[hx,hy]=frame(h),pleats=low?9:quality==='high'?34:26,back=add(hub,h,-.055)
    wrap([[[-1.64,6.035,.0],[-.72,.69,.03],.05],[[-1.681,6.056,-.029],[-.85,.45,.1],.066],[[-1.722,6.036,-.055],[-.86,.1,.3],.082],[back,h,.097]],{sides:12,rows:3,size:.04,tint:mixed([.5,FOIL],[.28,DULL],[.14,BRONZE],[.08,STAIN])})
    ball([-1.655,6.045,-.01],.06,[.12,.05,.013]);spin([[.095,-.012],[.103,0],[.095,.008]],back,h,AMBER,12,.08)
    weave((u,v)=>{const a=u*Math.PI*2,r=(.095+.015*v**.6)*((Math.round(u*pleats*2)&1)?.87:1);return add(add(add(back,h,v*.115),hx,Math.cos(a)*r),hy,Math.sin(a)*r)},pleats*2,2,satin,{facets:true,uv:[0,0,1,1],tint:u=>u*pleats*2&1?[.2,.17,.165]:[2,1.95,1.95]});spin([[.107,.058],[.103,.066],[.05,.07],[0,.071]],hub,h,[.42,.38,.36],18)
    // A pale plate closes it and runs on, narrower, down to the box. One outline fits
    // AS11-40-5862, 5866 and 5872 within two centimetres.
    const lid=[[-1.852,6.065,.083,-1.77,6.017,.103],[-1.876,6.063,.074,-1.743,6,.098],[-1.914,6.063,.05,-1.741,6.012,.083],[-1.959,6.011,.006,-1.789,5.967,.041],[-2.025,5.979,-.037,-1.901,5.941,-.012],[-2.12,5.901,-.036,-2.075,5.875,-.011],[-2.06,5.819,.082,-2.02,5.799,.104]]
    const n=unit([-.3,-.45,.84]),pale=[.6,.545,.51];weave((u,v)=>{const i=Math.round(u*4),a=lid[Math.round(v*6)];return add(i%3?a.slice(0,3):a.slice(3),n,i>1&&i<4?-.016:0)},4,6,pale,{facets:true,uv:[0,0,1,1],tint:u=>u*4>2&&u*4<3?DARK:pale})
    for(const l of [[[-1.89,6.036,.049],[-1.852,6.022,.054],[-1.87,5.989,.029],[-1.908,6.003,.024]],[[-1.869,5.992,.031],[-1.843,5.982,.035],[-1.854,5.961,.02],[-1.881,5.972,.016]]])shut(look(l,n),[.33,.22,.16]);tape([[-1.828,6.043,.074],[-1.765,5.983,.064]],n,.012,[.25,.15,.1],{lift:.004})
    // The box: a dark back, fins across it, and three bars that catch the Sun
    // between them. In its gap hangs a small ribbed cylinder.
    const m=[-1.992,5.69,.104],long=[-.848,-.238,.473],wide=[.524,-.239,.818],up=unit(cross(long,wide)),q=(l,w,h)=>add(add(add(m,long,l),wide,w),up,h),N=low?6:11
    box(q(0,.03,.028),[long,wide,up],.29,.26,.014,[.06,.05,.054]);box(q(.147,.032,0),[long,wide,up],.008,.27,.07,[.15,.115,.115])
    for(let i=0;i<N;i++){const l=(i/(N-1)-.5)*.285;if(!low&&Math.abs(l)<.02)continue;box(q(l,.032,-.004),[long,wide,up],.004,.265,.055,[.065,.05,.048])}
    for(const w of [-.099,-.03,.085])for(const [a,b] of w<-.05?[[-.145,-.01],[.02,.145]]:[[-.145,-.03],[.035,.145]])rod(q(a,w,-.012),q(b,w,-.012),.0055,bare([.6,.59,.56]),6)
    const tin=[[.012,-.008,GREY]];for(let i=0;i<7;i++)tin.push([.026,i*.02,[.85,.84,.8]],[.019,i*.02+.01,[.12,.11,.11]]);spin(tin,q(0,.03,-.03),wide,bare(),10);ball(q(0,.01,-.03),.017,[.4,.3,.28])
    // It hangs on a mauve bracket whose two edges are bent back: AS11-40-5872 shows
    // its face and 5922 its edges. A dark strut goes from there to the works close
    // behind the bowl, where a few bolts catch the Sun.
    const hang=[[-2.101,5.884,-.026],[-2.183,5.757,-.063],[-2.087,5.724,.077],[-2.041,5.809,.093]],aside=[-.8,-.3,.5],under=[[-.49,-.72,-.49]]
    shut(look(hang,aside),[.36,.3,.29]);shut(look(hang.map(a=>add(a,aside,-.01)),[.8,.3,-.5]),DARK)
    strap([[-1.935,5.963,.045],[-1.956,5.8,.032]],under,.028,.008,[.24,.165,.13])
    strap([[-2.032,5.747,.042],[-2.153,5.82,-.172],[-2.277,5.925,-.4]],[[-.5,-.6,.3]],.04,.022,[.1,.07,.075])
    const foot=[-2.229,5.937,-.353];spin([[.02,-.05],[.045,-.04],[.05,.01],[.03,.03]],foot,[-.143,.858,.494],[.06,.045,.045],9)
    for(const [x,y,z,r] of [[-2.292,5.919,-.4,.012],[-2.298,5.884,-.38,.008],[-2.322,5.93,-.38,.006],[-2.348,5.904,-.376,.007],[-2.331,5.945,-.384,.005]])ball([x,y,z],r,bare([.85,.82,.78]));ball([-2.109,5.788,-.114],.012,bare([.85,.82,.78]));rod([-2.092,5.89,-.105],[-2.105,5.84,-.109],.007,bare([.8,.77,.74]),5)
  }
  // The dish itself turns, so it is a piece of its own. Its middle is the hub.
  function steerable(){
    const holder=new T.Group(),R=.333,D=.11,H=.13,n=low?4:8,sides=low?20:quality==='high'?48:36,inner=[],back=like('aluminium_grey','dish',[1,1,1],.36,1,.9,{vertexColors:true})
    for(let i=n;i>=0;i--)inner.push([R*i/n*.985,H+D*(i/n)**2-D+.007])
    // Its back is satin brown with a cold gloss toward the Sun, as in AS11-40-5923
    // and 5927. Its hollow side glows in AS11-40-5872 although the Sun stands
    // behind it: light seems to come through the thin shell. Ours does not let light
    // through, so its paint is much lighter than the real one.
    weave((u,v)=>{const a=1.92-u*Math.PI*2,r=Math.max(.09,v);return [R*r*Math.cos(a),H+D*r*r-D,R*r*Math.sin(a)]},sides,n,back,{uv:[0,0,2,.33],tint:(u,v)=>{const a=1.92-u*Math.PI*2;const t=v*(.341*Math.cos(a)-.94*Math.sin(a));return mix(mix([.5,.4,.41],[.17,.11,.12],ease(t*1.8+1.1)),[.36,.39,.46],ease(t*2-.85))}})
    spin([[R,H,PALE],[R+.004,H+.001,PALE],[R+.004,H+.006,PALE],[R-.002,H+.008],...inner],[0,0,0],[0,1,0],[3.2,2.75,2.7],36)
    // Its small feed stands on a stem where the dish gathers the beam.
    const f=H+.127
    rod([0,H-D,0],[0,f-.03,0],.0165,[.5,.47,.44],8);spin([[.018,-.062],[.032,-.058],[.034,-.035],[.057,-.033],[.064,-.025],[.064,.025],[.058,.031],[0,.031]],[0,f,0],[0,1,0],BRIGHT,16)
    close(holder);holder.position.set(...DISH);goes.add(holder);return {holder,H}
  }

  // --- Four curved sheets that keep the lower rockets from scorching the legs
  // They belong to the descent stage and stayed on the Moon. Their hollow side
  // looks outward, their tubes stand behind them.
  function deflectors(){
    // Each has its own shape, solved from every photograph that shows its edges:
    // the lower and the upper edge from the end near the leg to the far one, how
    // deep the two edges are bent, how far their middle hangs, how the ends bow,
    // and the tube behind. The misfit is one to three pixels of 1,224.
    // The struts are the same on all four corners. One set of lines, mirrored, lies
    // within a pixel or two on most photographs that show them, once a corner may
    // move by a finger's breadth, 'by'. First the two points they run toward, then
    // the places where they stand on the descent stage.
    const rods=[[1.553,4.22,1.554],[1.712,3.123,1.668],[1.924,3.297,.852],[.854,3.308,1.933],[1.936,3.165,.886],[.872,3.155,1.996],[1.921,2.84,.898],[.852,2.85,1.958]]
    const shapes=[
      // Crew left, behind: AS11-40-5927 and 5931.
      {sx:1,sz:-1,foot:[[1.586,3.165,1.969],[2.038,3.159,1.565]],head:[[1.52,4.257,1.735],[1.78,4.251,1.506]],deep:[.111,.083],hang:[.023,0],bow:[0,.008,.002],U:[1.543,4.206,1.531],J:[1.681,3.105,1.67],by:[.021,.006,-.016]},
      // Crew right, behind: AS11-40-5922, 5923 and 5924.
      {sx:-1,sz:-1,foot:[[1.543,3.146,2.015],[1.972,3.137,1.604]],head:[[1.47,4.243,1.742],[1.732,4.168,1.537]],deep:[.128,.058],hang:[.035,-.01],bow:[.013,.012,.017],U:[1.487,4.13,1.631],J:[1.638,3.066,1.701],by:[-.027,-.016,.022]},
      // Crew left, in front: AS11-40-5862, 5863 and 5866, which cut its outer half.
      {sx:1,sz:1,foot:[[1.545,3.178,2.016],[1.998,3.181,1.577]],head:[[1.469,4.264,1.703],[1.765,4.291,1.526]],deep:[.121,.034],hang:[.053,.047],bow:[.026,.012,-.017],U:[1.553,4.214,1.556],J:[1.661,3.106,1.688],by:[.001,.006,.028]},
      // Crew right, in front: the same three and 5872.
      {sx:-1,sz:1,foot:[[1.569,3.154,1.987],[1.982,3.137,1.557]],head:[[1.493,4.242,1.715],[1.797,4.15,1.467]],deep:[.126,.104],hang:[.032,0],bow:[0,.016,.035],U:[1.563,4.171,1.469],J:[1.647,3.084,1.681],by:[-.002,-.01,-.016]}
    ]
    const cover=like('deflector_sheet','deflector',[1,1,1],.6,1.7,1,{vertexColors:true})
    for(const {sx,sz,foot,head,deep,hang,bow,U,J,by} of shapes){
      const M=p=>[sx*p[0],p[1],sz*p[2]],odd=sx*sz<0,behind=sz<0,creased=behind&&sx<0,wave=folds(seed+=3,{size:.17,depth:.017}),fine=folds(seed+=3,{size:.06,depth:.004}),k0=roll()*5
      // A round line from a to b that bends 'deep' toward the ship.
      const arc=([a,b],deep,hang)=>{const c=mix(a,b,.5),half=far(a,b)/2,R=(half*half+deep*deep)/(2*deep),m=Math.asin(Math.min(1,half/R)),e=unit(add(b,a,-1)),n=unit([-c[0],0,-c[2]]);return u=>{const t=(u*2-1)*m,i=R*Math.sin(t),j=R*Math.cos(t)-R+deep;return [c[0]+e[0]*i+n[0]*j,c[1]+e[1]*i-hang*4*u*(1-u),c[2]+e[2]*i+n[2]*j]}}
      const below=arc(foot,deep[0],hang[0]),above=arc(head,deep[1],hang[1])
      const on=(u,v)=>{const a=below(u),b=above(u),d=Math.sin(Math.PI*Math.min(1,v*1.1));return [a[0]+(b[0]-a[0])*v-d*bow[0]*(1-u)**3,a[1]+(b[1]-a[1])*v,a[2]+(b[2]-a[2])*v-d*(bow[1]*u**3+bow[2]*(1-u)**3)]},how={uv:[.03,.03,1.2,.9]}
      // It hangs like cloth: long folds that run from edge to edge. Over the tube
      // in the middle they can only go outward.
      const cloth=(u,v,d)=>{const [x,y,z]=on(u,v),l=Math.hypot(x,z),w=wave(u*.72+k0,v*.33)+fine(u*1.1+k0,v*.35)+.008*Math.sin(u*17+v*2+k0)-(creased?.05*Math.exp(-(((u-.17-.1*(1-v))/.055)**2))*ease(v*2.5-.5):0),k=(d+ease(Math.min(u,1-u,v,1-v)*8)*(w<0?w*ease(Math.abs(u-.5)*6-.5):w))/l;return [sx*x*(1+k),y,sz*z*(1+k)]}
      // Soft upright streaks. The ship's side is lighter: in front it shows as a
      // brown band beside the tube, AS11-40-5862. Behind, the sunlit foil of the
      // deck throws light on it, AS11-40-5924. Our light does not bounce like that,
      // so there the paint does it. The Sun hardly comes to that side.
      const outside=(u,v)=>{const k=1+.3*Math.sin(u*21+Math.sin(v*3.5+k0)*1.6)*Math.sin(u*8+k0*2);return sz<0?[.045*k,.0325*k,.036*k]:[.026*k,.02*k,.021*k]}
      const inside=(u,v)=>behind?sx<0&&u<.05&&v<.5?[.3,.15,.045]:mix([.95,.76,.74],[.5,.34,.28],v).map(c=>c*(sx<0?.3+.7*ease(u*5-.5-ease(v*3-1)):1)):mix([.095,.052,.046],[.045,.034,.036],ease(u*2.4-.1)),turn=u=>odd?u:1-u
      const nu=low?8:quality==='high'?40:30,nv=low?5:quality==='high'?24:14
      weave((u,v)=>cloth(1-turn(u),v,0),nu,nv,cover,{...how,tint:(a,b)=>outside(1-turn((a-.03)/1.2),(b-.03)/.9)});weave((u,v)=>cloth(turn(u),v,-.006),nu,nv>>1,cover,{...how,tint:(u,v)=>inside(turn(u),v)})
      // Short light creases lie across the middle of the two behind.
      if(behind&&!low)for(let i=0;i<(creased?70:26);i++){
        const u=.34+(creased?.44:.3)*roll(),v=creased?.32+.6*roll():.58+.38*roll(),a=(roll()<.5?1:-1)*(.25+.5*roll()),l=.014+.034*roll()**2,g=.05*(creased?1.5+1.3*roll():1.3+.7*roll()),c=[g*1.02,g*.88,g*.9],p=(s,t)=>cloth(u+(Math.cos(a)*s-Math.sin(a)*t)/.55,v+(Math.sin(a)*s+Math.cos(a)*t)/1.08,.0022),n=unit([sx*.7,.3,sz*.7]),q=pen(cover),k=q.n
        for(const [s,t] of [[-l,0],[l*.2,-.0038],[l,0],[-l*.1,.003]]){const [x,y,z]=p(s,t);corner(q,x,y,z,...n,.4+s,.4+t,c)}
        if(odd)four(q,k,k+3,k+2,k+1);else four(q,k,k+1,k+2,k+3)
      }
      // Its two long edges are folded over, thin light lines from the side. Rivets
      // run closely beside them.
      if(!low)for(const [u,k] of [[0,-1],[1,1]]){const p=[0,1,2,3,4,5,6,7,8,9,10].map(i=>cloth(u,i/10,-.003)),a=below(0),b=below(1);tape(p,unit([sx*(b[0]-a[0])*k,0,sz*(b[2]-a[2])*k]),.009,sz>0?[.1,.08,.08]:[.07,.056,.052],{lift:.002,every:.2})}
      const line=(f,n,through)=>{for(let i=0;i<=n;i++){const [u,v]=f(i/n),a=on(u,v),o=unit([a[0],0,a[2]]);for(const d of through||quality==='high'?[1,-1]:[1])cap(M(add(a,o,d>0?.002:-.008)),M(o.map(x=>x*d)),.0044,sz>0?[.15,.125,.11]:[.34,.32,.3])}}
      if(!low){line(t=>[.018,t],38,sz<0);line(t=>[.982,t],38);line(t=>[t,.014],22)}
      // A pale curved rib with pointed ends holds the lower edge, a small one the upper.
      const rib=(e,h,out)=>weave((u,v)=>{const a=add(e(odd===out>0?u:1-u),[0,1,0],(v-.5)*h*(.2+.8*Math.sin(Math.PI*u))),n=unit([a[0],0,a[2]]);return M(add(a,n,out>0?-.004:-.016))},low?6:14,1,behind?[.09,.07,.068]:[.72,.59,.54])
      rib(below,.06,-1);rib(below,.06,1);rib(above,.035,-1)
      for(const u of behind?[0,1]:[0])for(const [e,h] of [[below,.006],[above,-.008]])box(M(add(e(u),[0,1,0],h)),square,.022-u*.008,.026-u*.01,.022-u*.008,PALE)
      // The frame of tubes: a spine, and six struts to the corners below.
      const u=M(U),j=M(J),tube=(a,b,r,rgb=sz>0?[.4,.35,.395]:[.42,.415,.42])=>{rod(a,b,r,rgb,9);for(const [p,q] of [[a,b],[b,a]])spin([[r*.55,-.012],[r*1.22,.022],[r*1.18,.05],[r,.056]],p,add(q,p,-1),[.2,.185,.185],7)}
      tube(u,j,sz>0?.018:.022,behind?sx<0?[.065,.05,.049]:[.42,.36,.35]:[.09,.055,.05])
      // Measured on film: the two upper struts are 4 cm thick, the lower ones 3.
      // Each ends a little before the tube, on a dark pin.
      for(let i=0;i<6;i++){
        const [m,b]=[i<2?0:1,i+2].map(k=>M(add(rods[k],by))),e=unit(add(b,m,-1)),a=add(m,e,.055),r=i<2?.0195:.0145
        rod(i<2?u:j,a,.009,[.1,.075,.07],low?3:5);tube(a,b,r,sz<0&&sx<0&&!(i&1)?[.7,.55,.52]:undefined);spin([[r,0],[r+.005,.02],[r+.001,.05]],b,e.map(v=>-v),i%3?[.055,.045,.043]:AMBER,7)
      }
      spin([[.03,-.03],[.034,0],[.026,.035],[0,.04]],j,[sx*.4,-.3,sz*.4],[.24,.215,.2],8);spin([[.024,-.025],[.026,0],[.02,.03],[0,.034]],u,[0,1,0],[.3,.28,.26],8)
    }
  }

  // --- The door --------------------------------------------------------------
  // Two shades of tan, labels in silver tape, a round valve. It turns on the
  // crew's right, into the cabin.
  function swing(){
    const pivot=new T.Group(),X=.41,shape=(d,k=0)=>rounded([[.01+k,-.355+k],[.81-k,-.355+k],[.81-k,.355-k],[.01+k,.355-k]].map(([x,y])=>[x,y,d]),.075),front=[0,0,1]
    const edge=shape(0),back=shape(-.03);shut(shape(.018,.004),[.32,.275,.215]);shut([...back].reverse(),GREY);rim(edge,shape(.018,.004),[.2,.17,.14])
    edge.forEach((a,i)=>{const j=(i+1)%edge.length;shut([edge[j],a,back[i],back[j]],[.16,.14,.13])})
    shut([[.5,-.34,.02],[.78,-.34,.02],[.78,.34,.02],[.5,.34,.02]],[.33,.3,.27])
    const on=(x,y)=>[x+X,y-4.07,.02]
    spin([[.1,0],[.1,.01],[.085,.014],[.08,.004],[.05,.012],[.03,.004],[0,.006]],on(-.262,4.181),front,[.24,.17,.09],16,.05);spin([[.106,0],[.106,.008],[.097,.013]],on(-.262,4.181),front,SILVER,20)
    spin([[.128,0],[.128,.007],[.112,.011],[0,.008]],on(.316,3.966),front,[.08,.028,.02],20)
    for(const [x0,y0,x1,y1] of [[-.142,4.253,-.007,4.241],[-.111,4.179,.069,4.159],[.093,4.053,.236,4.037],[.068,3.998,.241,3.968]])tape([on(x0,y0),on(x1,y1)],front,.024,[.21,.2,.2],{lift:.004})
    close(pivot,true);pivot.position.set(...settle([-X,4.07,1.755],1));goes.add(pivot);return pivot
  }

  // --- The clock --------------------------------------------------------------
  const earth=new T.Vector3(),flat=new T.Quaternion(),up=new T.Vector3(0,1,0);let shown=null
  function time(t){
    const stands=t<LIFTOFF,k=(from,length)=>ease((t-from)/length)
    // The hatch opens inward, is drawn nearly shut, and closes behind the crew.
    hatch.rotation.y=1.5*k(HATCH,20)-1.34*k(AJAR,15)-.16*k(INSIDE-12,12)
    if(sky?.earth){
      group.getWorldQuaternion(flat).invert();earth.copy(sky.earth).applyQuaternion(flat).normalize()
      dish.holder.quaternion.setFromUnitVectors(up,earth);dish.holder.position.set(...DISH).addScaledVector(earth,-dish.H)
    }
    if(shown!==stands){shown=goes.visible=stands;sun?.touch?.()}
  }

  const about=(id,[x,y,z],r,name,line,source,kind='photographed',rest)=>{const p=at(x,y,z);return {id,x:p.x,y:p.y,z:p.z,r,name,line,source,kind,until:LIFTOFF,...rest}}
  const news='Apollo News Reference, Lunar Module, Grumman 1969',walk=(...n)=>'AS11-40-'+n.join(', ')
  const spots=[
    about('window',[.61,5.12,1.63],.4,'Window','Through two of these triangles, each about a fifth of a square metre, two people looked down for a place to land; coated glass turns the sunlit ground pale blue.',walk(5863,5866,5872)+'; '+news),
    about('hatch',[0,4.07,1.8],.5,'Front hatch','A door about 80 centimetres square: it opened at 109:07:33, and half an hour later it was drawn nearly shut.',walk(5862,5866,5867)+'; Apollo 11 Lunar Surface Journal'),
    about('tracking-light',[0,5,2.24],.2,'Tracking light','A lamp that flashed in the dark so that the command module could find Eagle from far away; here it is off.',walk(5862,5866)+'; '+news),
    about('thrusters',[-1.7,4.62,-1.72],.4,'Thrusters','Sixteen small rockets in groups of four turned Eagle and held it level; heat has coloured their bells.',walk(5862,5923,5924)+'; bell 146 mm across: enginehistory.org, RPE 9.45'),
    about('steerable-dish',[-2.23,6.07,-.28],.4,'Steerable antenna','This dish, 66 centimetres wide, is turned to the Earth and followed it by itself.',walk(5866,5872,5923)+'; NASA NTRS 19720023255'),
    about('rendezvous-radar',[0,6.4,2.5],.4,'Rendezvous radar','Parked looking up, this dish of 61 centimetres would find the command module again on the way home.',walk(5866,5872)+'; NASA TN D-6849'),
    about('eva-antenna',[.31,6.8,-.99],.3,'Antenna for the walk','It caught the small radios in the suits, and Eagle passed them on to the Earth.',walk(5872,5927,5947)+'; '+news),
    about('docking-target',[1.18,6.04,-.04],.3,'Docking target','A white cross stands 38 centimetres above a round plate: seen from the command module, the two showed whether the ships were in line.',walk(5893,5927,5929)+'; '+news),
    about('plume-deflector',[-1.8,3.7,-1.8],.5,'Plume deflector','Curved sheets kept the hot gas of the lower rockets off the descent stage, and stayed on the Moon with it.',walk(5862,5924,5927),'photographed',{until:undefined})
  ]
  return {time,spots}
}
