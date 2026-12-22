// The visitor's own body, in the suit of that summer. It is an invented visitor
// and nobody of the crew: no name, no commander's stripes, no patch, and the gold
// visor is down. Mostly it is what the Sun makes of it, a long shadow with a pack
// on its back. A television camera, or the visitor's own eye, can see it too.
//
// Measured on AS11-40-5874, 5875 and 5948 from the side, 5927 and 5929 from
// behind and 5903 from the front, with the eye 1.64 m above the soles as the
// scale: lengths of the limbs, the lean, the pack, the helmet, the boots. How the
// elbows stand out of the shadow is measured on 5961 and 5962. All of it agrees with
//   the pack, 66 x 46 x 25 cm without its cover: https://en.wikipedia.org/wiki/Primary_life_support_system
//   the helmet, 37 cm wide and 36 deep: https://si.edu/object/helmet-ev-aldrin-apollo-11:nasm_A19730041001
//   the overshoe, 33 cm long: https://dashboard.si.edu/object/boot-left-lunar-overshoe-cernan-apollo-17-flown%3Anasm_A19740133005
// Reconstructed by eye: every fold, the hoses, the fittings and how it all moves.
import {GRAVITY,clamp,smooth,dice} from './frame.js'

export const HIP=.90,THIGH=.40,SHIN=.41,UPPER=.285,FORE=.265
const OUT=.5 // how far the arms stand out while the suit is cut, in radians
const EYE=[0,HIP+.801,-.174] // the visitor's eye when the figure stands upright

const sides=[-1,1]
// Joints of the figure as it is cut: x to the right, y up, z to the back.
const joints=['hips','chest','head','camera']
const rest=[[0,HIP,0],[0,HIP+.15,-.012],[0,HIP+.66,-.05],[0,HIP+.80,-.52]]
const limb={}
for(const s of sides){
  const x=Math.sin(OUT)*s,y=-Math.cos(OUT),shoulder=[.212*s,HIP+.585,-.045]
  const elbow=[shoulder[0]+x*UPPER,shoulder[1]+y*UPPER,shoulder[2]],wrist=[elbow[0]+x*FORE,elbow[1]+y*FORE,elbow[2]]
  const names=['shoulder','elbow','cuff','wrist','thigh','knee','ankle'],at=[shoulder,elbow,wrist,wrist,[.105*s,HIP,0],[.108*s,HIP-THIGH,-.004],[.112*s,HIP-THIGH-SHIN,0]]
  limb[s]={}
  names.forEach((n,i)=>{limb[s][n]=joints.length;joints.push(n);rest.push(at[i])})
}

// Small squares of one plain look each, side by side at the foot of the sheet of
// labels: how rough and how metallic. The colour comes with the shape.
export const looks={cloth:[.93,0],paint:[.42,0],silver:[.72,.70],black:[.95,0],glass:[.05,.35],steel:[.28,1]}
export const SHEET=512,CHIP=32
const chips=Object.keys(looks)
const chip=name=>[(chips.indexOf(name)+.5)*CHIP/SHEET,CHIP/2/SHEET]
// Where the labels lie on the sheet: left, top, width, height, in dots.
export const labels={unit:[0,0,416,184],front:[0,190,200,150],card:[208,190,176,132],stops:[0,346,512,34],feet:[0,384,512,34],ribs:[0,424,512,44]}

const KINDS=['gloves','boots','cloth','visor','fittings'],TILE=.5,WEFT={cloth:1,gloves:3,boots:2}
// Gloves and boots wear the cloth of the suit, so their tints are shares of its white.
const CLOTH=[.80,.785,.75],WHITE=[1,1,1],SHELL=[.44,.427,.424],TIP=[.225,.25,.293],BAND=[.085,.083,.087],SOLE=[.205,.195,.187],VAMP=[.37,.36,.345],WEAVE=[.50,.49,.47],SILVER=[.66,.66,.65],BLACK=[.035,.035,.038],PALE=[.72,.71,.68]
const CHEST=[1],ACROSS=[1,0,0],ALONG=[0,0,1]
const hump=(x,m,w)=>Math.exp(-(((x-m)/w)**2))

// Collects cut pieces. A skin is stretched over a row of rings, and every point
// knows which joints carry it, so that cloth bends at a knee and does not break.
// All of it goes straight into the lists of one shape: this runs while somebody
// is walking about in the next room.
function tailor(T,sparse=false){
  const most=15000,p=new Float32Array(most*3),n=new Float32Array(most*3),t=new Float32Array(most*2),c=new Float32Array(most*3),j=new Uint8Array(most*4),w=new Float32Array(most*4),index=new Uint16Array(most*6)
  const runs=[],circles=[],v=new T.Vector3(),m=new T.Matrix4(),none=[1],dye=[1,1,1]
  let points=0,corners=0
  const circle=round=>circles[round]??=Array.from({length:round+1},(_,k)=>{const a=k%round/round*Math.PI*2;return [Math.cos(a),Math.sin(a),a]})
  function wear(o,tint,bones,k){
    c[o*3]=tint[0];c[o*3+1]=tint[1];c[o*3+2]=tint[2]
    j[o*4]=bones[0];j[o*4+1]=bones[1]??0;w[o*4]=1-k;w[o*4+1]=k
  }
  function triangle(a,b,d){index[corners]=a;index[corners+1]=b;index[corners+2]=d;corners+=3}
  // 'near' is what the visitor can see of themselves.
  const run=(kind,near,start)=>runs.push({kind,near,start,count:corners-start})
  // A shape of Three.js, carried whole by one joint.
  function put(kind,g,{matrix,bone=1,tint=WHITE,look='cloth',near=true,label=null}){
    const {position,normal,uv}=g.attributes,P=position.array,N=normal.array,U=uv.array,e=matrix.elements,from=points,start=corners,[s,r]=chip(look),area=label&&labels[label]
    none[0]=bone
    for(let i=0;i<position.count;i++){
      const o=points++,x=P[i*3],y=P[i*3+1],z=P[i*3+2],a=N[i*3],b=N[i*3+1],d=N[i*3+2]
      for(let k=0;k<3;k++){p[o*3+k]=e[k]*x+e[k+4]*y+e[k+8]*z+e[k+12];n[o*3+k]=e[k]*a+e[k+4]*b+e[k+8]*d}
      t[o*2]=area?(area[0]+U[i*2]*area[2])/SHEET:kind==='cloth'?U[i*2]*.4:s
      t[o*2+1]=area?1-(area[1]+(1-U[i*2+1])*area[3])/SHEET:kind==='cloth'?U[i*2+1]*.4:r
      wear(o,tint,none,0)
    }
    const list=g.index.array;for(let i=0;i<list.length;i+=3)triangle(from+list[i],from+list[i+1],from+list[i+2])
    run(kind,near,start);g.dispose()
  }
  // A box without sharp edges: every edge is cut off by 'cut', except on a slow computer.
  function box(kind,wide,high,deep,cut,{matrix,bone=1,tint=WHITE,look='cloth',near=true}){
    if(sparse)cut=0
    const X=wide/2,Y=high/2,Z=deep/2,x=X-cut,y=Y-cut,z=Z-cut,e=matrix.elements,start=corners,[s,r]=chip(look)
    none[0]=bone
    const face=(...q)=>{
      const ux=q[3]-q[0],uy=q[4]-q[1],uz=q[5]-q[2],wx=q[6]-q[0],wy=q[7]-q[1],wz=q[8]-q[2],from=points
      let a=uy*wz-uz*wy,b=uz*wx-ux*wz,d=ux*wy-uy*wx
      // The box stands round the origin, so a face that looks inward is turned over.
      const over=a*q[0]+b*q[1]+d*q[2]<0?-1:1,l=over/Math.sqrt(a*a+b*b+d*d);a*=l;b*=l;d*=l
      for(let i=0;i<q.length;i+=3){
        const o=points++
        for(let k=0;k<3;k++){p[o*3+k]=e[k]*q[i]+e[k+4]*q[i+1]+e[k+8]*q[i+2]+e[k+12];n[o*3+k]=e[k]*a+e[k+4]*b+e[k+8]*d}
        t[o*2]=kind==='cloth'?(i===3||i===6?.3:0):s;t[o*2+1]=kind==='cloth'?(i>3?.4:0):r
        wear(o,tint,none,0)
        if(i>3){if(over>0)triangle(from,o-1,o);else triangle(from,o,o-1)}
      }
    }
    for(const f of sides){
      face(-x,-y,f*Z,x,-y,f*Z,x,y,f*Z,-x,y,f*Z);face(f*X,-y,z,f*X,-y,-z,f*X,y,-z,f*X,y,z);face(-x,f*Y,z,x,f*Y,z,x,f*Y,-z,-x,f*Y,-z)
      if(cut)for(const g of sides){
        face(f*X,g*y,z,f*X,g*y,-z,f*x,g*Y,-z,f*x,g*Y,z);face(f*X,y,g*z,f*x,y,g*Z,f*x,-y,g*Z,f*X,-y,g*z);face(-x,f*Y,g*z,-x,f*y,g*Z,x,f*y,g*Z,x,f*Y,g*z)
        for(const h of sides)face(f*X,g*y,h*z,f*x,g*Y,h*z,f*x,g*y,h*Z)
      }
    }
    run(kind,near,start)
  }
  // Each ring: {at,a,b,n,u,w,f,bones,k,tint}. a and b are half its widths along u
  // and w, n how square it is. f gives a point outright. k is the share of bones[1].
  // A tint is a colour, or a function of angle and place that leaves one in 'dye'.
  function skin(kind,rings,round,{near=true,look='cloth',wrap=1,start=false,end=false,fold=null,matrix=null,mirror=1,label=null,ball=null}={}){
    if(sparse&&rings.length>7)rings=rings.filter((_,i)=>!(i&1)||i===rings.length-1)
    const from=points,first=corners,row=round+1,size=rings.length,way=circle(round),[cu,cv]=chip(look),strip=label&&labels[label],weft=WEFT[kind]??0,e=matrix?.elements
    let along=0,last=null
    const place=(o,x,y,z)=>{
      x*=mirror
      if(e){p[o*3]=e[0]*x+e[4]*y+e[8]*z+e[12];p[o*3+1]=e[1]*x+e[5]*y+e[9]*z+e[13];p[o*3+2]=e[2]*x+e[6]*y+e[10]*z+e[14]}
      else{p[o*3]=x;p[o*3+1]=y;p[o*3+2]=z}
    }
    const colour=(o,r,a)=>wear(o,typeof r.tint==='function'?r.tint(a,p[o*3],p[o*3+1],p[o*3+2],dye):r.tint??WHITE,r.bones??CHEST,r.k??0)
    for(let i=0;i<size;i++){
      const r=rings[i],[x,y,z]=r.at,u=r.u??ACROSS,d=r.w??ALONG,power=2/(r.n??2)
      if(last)along+=Math.hypot(x-last[0],y-last[1],z-last[2])
      last=r.at
      for(let k=0;k<=round;k++){
        const o=points++,[C,S,a]=way[k]
        if(r.f){const q=r.f(C,S);place(o,q[0],q[1],q[2])}
        else{
          const g=fold?fold(a,i):1,s=r.a*Math.sign(C)*Math.abs(C)**power*g,h=r.b*Math.sign(S)*Math.abs(S)**power*g
          place(o,x+u[0]*s+d[0]*h,y+u[1]*s+d[1]*h,z+u[2]*s+d[2]*h)
        }
        t[o*2]=weft?k/round*wrap:strip?(strip[0]+k/round*strip[2])/SHEET:cu
        t[o*2+1]=weft?along/TILE*weft:strip?1-(strip[1]+(1-i/(size-1))*strip[3])/SHEET:cv
        colour(o,r,a)
        if(i&&k){triangle(o-row-1,o-row,o);triangle(o-row-1,o,o-1)}
      }
    }
    // A lid may bulge: 'lid' is how far, away from the ring next to it.
    for(const [lid,ring] of [[start,0],[end,size-1]])if(lid!==false){
      const o=points++,edge=from+ring*row,next=from+(ring?ring-1:1)*row
      let x=0,y=0,z=0,X=0,Y=0,Z=0
      for(let k=0;k<round;k++){const a=(edge+k)*3,b=(next+k)*3;x+=p[a]/round;y+=p[a+1]/round;z+=p[a+2]/round;X+=p[b]/round;Y+=p[b+1]/round;Z+=p[b+2]/round}
      const l=(lid===true?0:lid)/(Math.hypot(x-X,y-Y,z-Z)||1)
      p[o*3]=x+(x-X)*l;p[o*3+1]=y+(y-Y)*l;p[o*3+2]=z+(z-Z)*l
      t[o*2]=weft?0:cu;t[o*2+1]=weft?along/TILE*weft*ring/(size-1):cv
      colour(o,rings[ring],0)
      for(let k=0;k<round;k++)ring?triangle(edge+k,edge+k+1,o):triangle(edge+k+1,edge+k,o)
    }
    // Which way round is outside depends on how the rings lie. Faces that look away
    // from the middle of their own rings tell.
    let outward=0,x0=0,y0=0,z0=0
    for(let i=0;i<size;i++){
      let x=0,y=0,z=0
      for(let k=0;k<round;k++){const o=(from+i*row+k)*3;x+=p[o]/round;y+=p[o+1]/round;z+=p[o+2]/round}
      if(i)for(let k=0;k<round;k+=2){
        const f=first+((i-1)*round+k)*6,a=index[f]*3,b=index[f+1]*3,d=index[f+2]*3,ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2],wx=p[d]-p[a],wy=p[d+1]-p[a+1],wz=p[d+2]-p[a+2]
        outward+=(uy*wz-uz*wy)*(p[a]+p[d]-x-x0)+(uz*wx-ux*wz)*(p[a+1]+p[d+1]-y-y0)+(ux*wy-uy*wx)*(p[a+2]+p[d+2]-z-z0)
      }
      x0=x;y0=y;z0=z
    }
    // Then every face adds to its corners.
    for(let i=first;i<corners;i+=3){
      if(outward<0){const o=index[i+1];index[i+1]=index[i+2];index[i+2]=o}
      const a=index[i]*3,b=index[i+1]*3,d=index[i+2]*3,ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2],wx=p[d]-p[a],wy=p[d+1]-p[a+1],wz=p[d+2]-p[a+2]
      const x=uy*wz-uz*wy,y=uz*wx-ux*wz,z=ux*wy-uy*wx
      n[a]+=x;n[a+1]+=y;n[a+2]+=z;n[b]+=x;n[b+1]+=y;n[b+2]+=z;n[d]+=x;n[d+1]+=y;n[d+2]+=z
    }
    // The first and the last column of a ring are one place.
    for(let i=0;i<size;i++)for(let k=0;k<3;k++){const a=(from+i*row)*3+k,b=a+round*3;n[a]=n[b]=n[a]+n[b]}
    // A mirror shows every fault, so what is a part of a ball faces as a ball does.
    if(ball)for(let o=from*3;o<points*3;o+=3)for(let k=0;k<3;k++)n[o+k]=(p[o+k]-ball[0][k])/ball[1][k]**2
    for(let o=from*3;o<points*3;o+=3){const l=Math.sqrt(n[o]*n[o]+n[o+1]*n[o+1]+n[o+2]*n[o+2])||1;n[o]/=l;n[o+1]/=l;n[o+2]/=l}
    run(kind,near,first)
  }
  // A row of rings along a bent line. 'flat' is the direction of their width.
  const U=new T.Vector3(),D=new T.Vector3(),W=new T.Vector3(),F=new T.Vector3()
  function pipe(kind,line,widths,round,{flat=ALONG,tint,tints,bones,...rest}={}){
    F.fromArray(flat)
    skin(kind,line.map((at,i)=>{
      const a=line[Math.max(0,i-1)],b=line[Math.min(line.length-1,i+1)],s=widths[i]??widths[0]
      W.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize();U.copy(F).addScaledVector(W,-F.dot(W)).normalize();D.crossVectors(W,U)
      return {at,a:s[0]??s,b:s[1]??s,u:[U.x,U.y,U.z],w:[D.x,D.y,D.z],bones,tint:tints?tints[i]:tint}
    }),round,rest)
  }
  return {put,box,skin,pipe,build(){
    // What the visitor sees of themselves lies first in the list.
    const g=new T.BufferGeometry(),order=new Uint16Array(corners),parts=[]
    let at=0
    for(const near of [true,false,null])for(const kind of KINDS){
      const start=at
      for(const r of runs)if(r.near===near&&r.kind===kind){order.set(index.subarray(r.start,r.start+r.count),at);at+=r.count}
      if(at>start)parts.push({kind,near,start,count:at-start})
    }
    for(const [name,list,size] of [['position',p,3],['normal',n,3],['uv',t,2],['color',c,3],['skinIndex',j,4],['skinWeight',w,4]])g.setAttribute(name,new T.BufferAttribute(list.slice(0,points*size),size))
    g.setIndex(new T.BufferAttribute(order,1));g.boundingSphere=new T.Sphere(new T.Vector3(0,.95,0),1.7)
    return {geometry:g,parts}
  }}
}

// The whole figure, cut standing upright with its arms a little out.
function cut(T,quality){
  const {put,box,skin,pipe,build}=tailor(T,quality==='low'),fine=quality==='low'?.5:.8,H=HIP
  const round=n=>Math.max(3,Math.round(n*fine/2))*2
  const spot=(x=0,y=0,z=0,rx=0,ry=0,rz=0)=>new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,ry,rz,'YXZ')),new T.Vector3(1,1,1))
  const can=(from,to,h,n,open=false)=>new T.CylinderGeometry(to,from,h,round(n),1,open)
  const curve=(points,n)=>new T.CatmullRomCurve3(points.map(q=>new T.Vector3(...q))).getPoints(n).map(q=>q.toArray())
  const flip=points=>points.map(([x,y,z])=>[-x,y,z]),both=(s,points)=>s>0?points:flip(points)
  // Dust clings to the shins, most of it where the boots throw it.
  const dust=(a,x,y,z,to)=>{const k=clamp(smooth(.17,.66,y)+.11*Math.sin(y*31+a*3)+.08*Math.sin(y*67-a*5),0,1);to[0]=.47+.53*k;to[1]=.45+.55*k;to[2]=.43+.57*k;return to}
  const dyed=(to,[r,g,b],k)=>{to[0]=r*k;to[1]=g*k;to[2]=b*k;return to}
  const soft=(a,i)=>1+.014*Math.sin(2*a+i*1.7)+.011*Math.sin(3*a-i*2.3)

  // Trunk, from between the legs up to the ring of the neck.
  const trunk=[[-.110,.050,.036,.008],[-.075,.115,.080,.007],[-.035,.175,.124,.005],[.008,.214,.155,.003],[.050,.231,.169,0],[.095,.234,.167,-.005],[.135,.231,.160,-.010],[.180,.227,.153,-.014],[.235,.226,.151,-.020],[.300,.227,.154,-.027],[.380,.229,.158,-.034],[.460,.229,.158,-.040],[.530,.222,.154,-.043],[.590,.204,.150,-.043],[.650,.172,.146,-.040]]
    .map(([y,a,b,z])=>({at:[0,H+y,z],a,b,n:2.35,bones:[0,1],k:smooth(.02,.24,y)}))
  skin('cloth',[...trunk,{at:[0,H+.654,-.040],a:.13,b:.11,bones:[0,1],k:1,tint:[.05,.05,.05]}],round(28),{wrap:2,fold:soft,end:true})

  // The overshoe on level ground: height, how far its middle lies behind the ankle,
  // half its width, half its length and how square it is.
  const shoe=[[0,-.083,.060,.148,2.6],[.009,-.083,.073,.161,2.6],[.032,-.084,.0765,.166,2.6],[.060,-.084,.0755,.163,2.5],[.084,-.079,.071,.153,2.4],[.097,-.070,.065,.139,2.3],[.106,-.060,.0655,.128,2.3],[.120,-.042,.065,.111,2.2],[.143,-.026,.067,.098,2.1],[.175,-.011,.073,.090,2],[.212,-.003,.082,.091,2],[.243,0,.091,.100,2],[.270,.001,.095,.103,2]]
  for(const s of sides){
    const L=limb[s]
    // Legs. The knee and the shin are nearly as wide as the thigh.
    const leg=[[.070,.082,.112],[.030,.108,.140],[-.028,.121,.152],[-.085,.125,.150],[-.140,.123,.141],[-.200,.117,.131],[-.250,.111,.125],[-.293,.106,.121],[-.327,.102,.118],[-.356,.104,.122],[-.386,.102,.119],[-.410,.099,.116],[-.440,.097,.112],[-.478,.097,.110],[-.522,.096,.109],[-.566,.094,.105],[-.605,.093,.104],[-.632,.089,.099],[-.656,.080,.089],[-.708,.070,.079]]
    skin('cloth',leg.map(([y,a,b])=>{
      const low=y<-.2,k=low?(y<-.59?smooth(-.664,-.78,y):smooth(-.33,-.47,y)):smooth(.05,-.07,y)
      return {at:[s*(.106-.007*y),H+y,y>-.40?.01*y:-.004-(y+.40)*.012],a,b,n:2.15,bones:y<-.59?[L.knee,L.ankle]:low?[L.thigh,L.knee]:[0,L.thigh],k,tint:dust}
    }),round(20),{wrap:1,fold:(a,i)=>1+.016*Math.sin(2*a+i*2.1+s)+.012*Math.sin(3*a-i*1.3)})

    // Overshoes, after the one that its wearer photographed from above on 5880: a
    // sole whose slats are drawn up over the toes, a creased upper, a strap with a
    // black buckle and a white tab, and a shaft of woven metal. Dust has made all
    // of it grey, least of all the shaft.
    const [ax,,az]=rest[L.ankle],up=S=>.047+.050*smooth(.28,.94,-S)+.010*smooth(.5,1,S)
    const onto=(y,C,S,out=0)=>{
      const k=Math.max(1,shoe.findIndex(r=>r[0]>=y)),p=shoe[k-1],q=shoe[k],e=(y-p[0])/(q[0]-p[0]),at=n=>p[n]+(q[n]-p[n])*e,w=2/at(4)
      return [ax+(at(2)+out)*Math.sign(C)*Math.abs(C)**w,y,az+at(1)+(at(3)+out)*Math.sign(S)*Math.abs(S)**w]
    }
    // Folds run from the buckle down to the toes.
    const folds=(C,S)=>{const a=Math.atan2(C,-S);return Math.cos(8*a)*smooth(.12,.75,-S)*(.72+.28*Math.sin(3*a+s))}
    // A ring at the height that 'y' gives for every direction.
    const foot=(y,tint,out=0,deep=0,mean=y(0))=>({at:[ax,mean,az],tint,bones:[L.ankle,L.knee],k:.86*smooth(.115,.255,mean),f:(C,S)=>onto(y(S),C,S,out+deep*folds(C,S))})
    const worn=(a,x,y,z,to)=>dyed(to,SOLE,.90+.10*Math.sin(y*90+a*7)*Math.sin(a*3+x*40))
    const upper=(a,x,y,z,to)=>{const k=smooth(.135,.180,y+.012*Math.sin(a*5)),l=.88+.10*Math.sin(y*140+a*4)*Math.sin(a*9)+.12*folds(Math.cos(a),Math.sin(a))*(1-k);for(let i=0;i<3;i++)to[i]=(VAMP[i]+(WEAVE[i]-VAMP[i])*k)*l;return to}
    skin('fittings',[[0,0],[.09,0],[.36,.0005],[.70,.0015],[1,.0025],[1,-.014]].map(([k,out])=>foot(S=>k*up(S),worn,out)),round(30),{label:'ribs',start:true})
    skin('boots',[foot(S=>up(S)-.008,upper,-.010),foot(S=>up(S)*.4+.108*.6,upper,-.001,.003),...[[.113,.0068],[.127,.0072],[.146,.0035],[.175,0],[.212,0],[.243,0],[.264,0]].map(([y,deep])=>foot(()=>y,upper,0,deep)),foot(()=>.2655,[.05,.05,.05],-.008),foot(()=>.250,[.05,.05,.05],-.018)],round(20),{wrap:1.6})
    const strap=[-1.25,-.7,-.19,.19,.20,.55,.56,1.25],across=t=>onto(.147-.034*Math.abs(t)**1.6,Math.sin(t)*s,-Math.cos(t),.0062)
    pipe('boots',strap.map(across),strap.map(t=>t>.19&&t<.56?[.0095,.0032]:[.0065,.0030]),4,{flat:[0,.62,.78],tints:strap.map(t=>t>.19&&t<.56?[.80,.79,.77]:[.36,.35,.34]),bones:[L.ankle]})
    const [bx,by,bz]=across(-.02);box('fittings',.030,.010,.027,.003,{bone:L.ankle,matrix:spot(bx,by+.002,bz-.002,-.80),tint:BLACK,look:'black'})

    // Arms. 'd' runs down the arm from the shoulder.
    const sh=rest[L.shoulder],dx=Math.sin(OUT)*s,dy=-Math.cos(OUT),u=[Math.cos(OUT),Math.sin(OUT)*s,0]
    const on=(d,a,b,more)=>({at:[sh[0]+dx*d,sh[1]+dy*d,sh[2]],a,b,u,...more})
    const arm=[[-.105,.040,.052],[-.075,.080,.092],[-.035,.100,.112],[.015,.106,.117],[.060,.104,.114],[.105,.098,.107],[.150,.093,.100],[.190,.089,.096],[.225,.087,.093],[.255,.085,.090],[.283,.087,.093],[.310,.083,.088],[.345,.080,.085],[.385,.077,.081],[.425,.073,.076],[.455,.071,.074]]
    skin('cloth',arm.map(([d,a,b])=>on(d,a,b,{n:2.1,bones:d<.14?[1,L.shoulder]:d<.35?[L.shoulder,L.elbow]:[L.elbow,L.cuff],k:d<.14?smooth(-.07,.06,d):d<.35?smooth(UPPER-.06,UPPER+.06,d):smooth(.36,.47,d)})),round(18),{wrap:1,fold:(a,i)=>1+.016*Math.sin(2*a+i*2.3)+.014*Math.sin(3*a+i*1.9+s)})
    // The long cuff of the glove goes over the sleeve and turns with the hand.
    skin('cloth',[[.402,.070,.078],[.400,.080,.089],[.436,.077,.084],[.476,.071,.076],[.512,.064,.067],[.538,.058,.060],[.552,.054,.056]].map(([d,a,b],i)=>on(d,a,b,{n:2.1,bones:[L.cuff],tint:i?[.97,.97,.97]:[.2,.2,.2]})),round(18),{wrap:1,fold:(a,i)=>1+.010*Math.sin(3*a+i)})
    skin('gloves',[[.540,.0575,.0595],[.541,.0605,.0625],[.558,.0585,.0605],[.559,.052,.054]].map(([d,a,b])=>on(d,a,b,{n:2.1,bones:[L.cuff],tint:BAND})),round(14))

    // The hand hangs from the wrist: fingers down, thumb forward, palm to the
    // body, half closed, which is how a glove full of air wants to be.
    const palm=spot(...rest[L.wrist],0,0,s*OUT),glove={matrix:palm,mirror:s},hold={bones:[L.wrist]}
    const cloth=(a,x,y,z,to)=>dyed(to,SHELL,.90+.12*Math.sin(y*120+z*90)*Math.sin(z*70-x*60))
    skin('gloves',[[.014,0,0,.050,.051],[-.008,0,0,.045,.047],[-.026,0,-.001,.037,.045],[-.050,.001,-.002,.032,.0475],[-.074,.002,-.002,.0275,.050],[-.094,.001,-.001,.0225,.049],[-.107,-.004,0,.014,.043]].map(([y,x,z,a,b])=>({at:[x,y,z],a,b,n:2.7,tint:cloth,...hold})),round(16),{...glove,wrap:2,end:.004})
    const fingers=[[-.0365,.0148,.046,.030,.026,.40,.60,.34,-.05],[-.0125,.0154,.051,.033,.027,.48,.66,.38,-.01],[.0120,.0149,.048,.031,.026,.54,.70,.40,.03],[.0350,.0136,.039,.025,.023,.60,.72,.44,.08]]
    for(const [z,r,a,b,c,first,second,third,spread] of fingers){
      const reach=a+b+c,line=[],wide=[],colour=[]
      let x=.002,y=-.090,w=z,done=0
      const angle=d=>first+second*smooth(a-.009,a+.009,d)+third*smooth(a+b-.008,a+b+.008,d)
      for(const d of [-.012,.010,a*.6,a-.007,a+.005,a+b*.55,a+b-.004,a+b+.007,reach-.013,reach-.005,reach]){
        const n=6;for(let i=0;i<n;i++){const step=(d-done)/n,q=angle(done+step*(i+.5));x-=Math.sin(q)*step;y-=Math.cos(q)*step;w+=spread*step}
        done=d;line.push([x,y,w])
        const joint=(d<0?.74:d<.02?.90:1)-.07*hump(d,a,.008)-.06*hump(d,a+b,.007)
        wide.push(r*(d>reach-.002?.42:d>reach-.008?.80:d>reach-.015?.97:joint));colour.push(d>a+b-.006?TIP:SHELL)
      }
      pipe('gloves',line,wide,round(10),{...glove,...hold,tints:colour,end:.002})
    }
    pipe('gloves',[[.001,-.006,-.006],[-.012,-.022,-.031],[-.024,-.040,-.049],[-.035,-.057,-.062],[-.044,-.071,-.070],[-.054,-.086,-.075],[-.061,-.097,-.077],[-.065,-.103,-.078]],[.015,.0205,.0205,.0175,.0180,.0172,.0135,.007],round(10),{...glove,...hold,flat:[.7,0,-.7],tints:[SHELL,SHELL,SHELL,SHELL,SHELL,TIP,TIP,TIP],end:.002})

    // Breathing hoses from the pack round the waist to the chest, and the
    // harness that carries the control unit.
    pipe('cloth',curve(both(s,[[.170,H+.10,.16],[.232,H+.115,.05],[.222,H+.165,-.085],[.150,H+.255,-.182],[.078,H+.325,-.206]]),round(12)),[.0185],round(8),{flat:[0,1,0],bones:[1],tint:[.93,.93,.92],look:'cloth'})
    for(const line of [[[.072,H+.640,-.205],[.095,H+.662,-.150],[.118,H+.655,-.085],[.140,H+.625,.01]],[[.086,H+.485,-.225],[.140,H+.410,-.175],[.192,H+.320,-.095],[.214,H+.240,.01]]])pipe('cloth',curve(both(s,line),6),[[.014,.004]],4,{flat:[1,.5,0],bones:[1],tint:[.86,.85,.82]})
    for(const [x,y,z,tint] of [[.074,.345,-.186,[.075,.085,.19]],[.082,.272,-.178,[.30,.045,.045]]]){
      put('fittings',can(.027,.024,.026,14),{matrix:spot(s*x,H+y,z,-Math.PI/2+.1,-s*.35),tint,look:'paint'});put('fittings',can(.015,.014,.044,10),{matrix:spot(s*x,H+y,z,-Math.PI/2+.1,-s*.35),tint:SILVER,look:'silver'})
    }
  }
  // A pocket is strapped to the left thigh.
  box('cloth',.145,.205,.050,.016,{matrix:spot(-.128,H-.235,-.128,.03,.18),bone:limb[-1].thigh,tint:[.95,.95,.94]})
  box('cloth',.150,.055,.056,.014,{matrix:spot(-.128,H-.148,-.129,.03,.18),bone:limb[-1].thigh,tint:[.90,.90,.88]})

  // The control unit on the chest, measured on 5903: the bracket for the camera on
  // its front, dark fittings down its right side, below it a strap and the plug of a
  // cable. On top are the switch of the fan, the gauge for oxygen and the knob of
  // the radio, and the switch of the pump is on the side. The left side has only the
  // bar and the strap that let the unit go. The sources stand at paint().
  const unit=spot(0,H+.545,-.236,.19),part=(...at)=>unit.clone().multiply(spot(...at))
  box('fittings',.195,.165,.088,.011,{matrix:unit,tint:PALE,look:'cloth'})
  put('fittings',new T.PlaneGeometry(.176,.078),{matrix:part(0,.0832,0,-Math.PI/2),label:'unit'})
  put('fittings',new T.PlaneGeometry(.172,.140),{matrix:part(0,0,-.0447,0,Math.PI),label:'front'})
  box('fittings',.046,.106,.012,.003,{matrix:part(.010,.020,-.050),tint:[.50,.45,.33],look:'steel'});box('fittings',.030,.092,.010,.002,{matrix:part(.007,.022,-.0545),tint:[.34,.31,.23],look:'steel'})
  box('fittings',.043,.012,.018,.003,{matrix:part(.008,-.042,-.053),tint:[.85,.84,.80],look:'paint'})
  const lever=at=>{
    put('fittings',can(.0050,.0040,.004,8),{matrix:at,tint:SILVER,look:'steel'})
    put('fittings',can(.0022,.0034,.015,6),{matrix:at.clone().multiply(spot(0,.007,-.002,-.35)),tint:SILVER,look:'steel'})
  }
  lever(part(-.0546,.085,.012));lever(part(.117,.028,.004,0,0,-Math.PI/2))
  box('fittings',.020,.100,.034,.003,{matrix:part(.1055,.006,.004),tint:[.07,.07,.075],look:'black'});box('fittings',.026,.006,.038,.001,{matrix:part(.1055,-.019,.004),tint:SILVER,look:'steel'})
  box('fittings',.005,.100,.012,.002,{matrix:part(-.101,.006,.004),tint:SILVER,look:'steel'});box('cloth',.004,.050,.024,.001,{matrix:part(-.1045,-.040,.004),tint:[.86,.83,.76]})
  put('fittings',can(.022,.025,.050,12),{matrix:part(.037,-.103,.010,0,0,.5),tint:[.045,.055,.08],look:'black'});box('cloth',.030,.088,.004,.001,{matrix:part(-.016,-.122,.016,-.30),tint:[.86,.83,.76]})
  put('fittings',can(.0125,.0110,.012,14),{matrix:part(.066,.089,.004),tint:BLACK,look:'black'});box('fittings',.004,.004,.020,.001,{matrix:part(.066,.0965,.004,0,.5),tint:PALE,look:'paint'})
  put('fittings',can(.0205,.0195,.005,18,true),{matrix:part(.014,.0855,.008),tint:SILVER,look:'steel'})

  camera({put,box,can,spot,T})

  // Everything from here on is behind the visitor's eye.
  const far={near:false},head={bones:[2]}
  // The pack: a stiff box in a cloth cover, with the purge unit on its top.
  const crate=list=>list.map(([y,a,b,z])=>({at:[0,H+y,z],a,b,n:7}))
  skin('cloth',crate([[-.020,.212,.112,.250],[-.012,.236,.132,.252],[.012,.247,.142,.255],[.130,.253,.148,.257],[.412,.254,.149,.256],[.418,.249,.144,.256],[.424,.253,.148,.256],[.620,.248,.143,.254],[.660,.240,.135,.253],[.678,.222,.118,.252]]),round(36),{...far,wrap:3,start:.004,end:.004,fold:(a,i)=>1+.004*Math.sin(5*a+i*1.7)})
  skin('cloth',crate([[.690,.232,.114,.274],[.702,.245,.127,.274],[.870,.244,.126,.272],[.905,.237,.119,.270],[.926,.219,.102,.268],[.934,.190,.078,.266]]),round(36),{...far,wrap:3,start:true,end:.004,fold:(a,i)=>1+.006*Math.sin(4*a+i*2.1)+.004*Math.sin(7*a-i)})
  // Pads of brown tape on its back, five rows of two, as in 5927 and 5916.
  for(let i=0;i<5;i++)for(const x of [-.085,.140])box('fittings',.108,.024,.004,.001,{...far,matrix:spot(x+(i%2)*.012,H+.625-i*.079,.4055),tint:[.42,.31,.22],look:'cloth'})
  // The antenna, a flat strip of steel. It is too thin for the picture that the
  // shadows come from, where it would only leave specks: it is seen, and throws none.
  box('fittings',.009,.27,.003,.001,{near:null,matrix:spot(-.045,H+1.06,.185,.03),tint:[.60,.58,.55],look:'steel'})

  // The cover over the helmet: a white shell, open in front, with a skirt that
  // hides the ring of the neck. Behind it stands the gold visor.
  const skirt=[[.600,.236,.184,-.014],[.632,.217,.180,-.014],[.668,.194,.174,-.020],[.710,.177,.168,-.032],[.755,.168,.163,-.048],[.800,.159,.156,-.060]]
  const collar=(part,close=1)=>({at:[0,H+.615+.1*part,-.035],...head,tint:close<1?[.42,.41,.39]:WHITE,f:(C,S)=>{
    const y=.600+(.200-.112*smooth(.25,.95,-S))*part,i=skirt.findIndex(r=>r[0]>=y-1e-9),[p,q]=[skirt[Math.max(0,i-1)],skirt[i]],k=i?(y-p[0])/(q[0]-p[0]):0,on=n=>p[n]+(q[n]-p[n])*k
    return [on(1)*C*close,H+y-(1-close)*.03,on(3)+on(2)*S*close]
  }})
  skin('cloth',[collar(0),collar(.25),collar(.5),collar(.75),collar(1),collar(1,.80)],round(26),{...far,wrap:2,fold:null})
  const rim=S=>(112+22*Math.max(0,S)**1.6+13*smooth(.3,1,-S))*Math.PI/180,shell=[0,H+.84,-.073]
  const dome=(k,r,tint)=>({at:shell,...head,tint,f:(C,S)=>{const q=rim(S)*k,l=r*(1+.16*smooth(.35,1,-S)*k**5+.05*Math.max(0,S)*k**6),o=Math.sin(q)*l;return [shell[0]+.178*o*C,shell[1]+.172*o*S,shell[2]+.183*Math.cos(q)*l]}})
  skin('cloth',[.10,.24,.38,.52,.65,.77,.88,.955,.99].map(k=>dome(k,1)).concat(dome(1.004,.985),dome(1.006,.962,[.60,.58,.55]),dome(.99,.935,[.05,.045,.04]),dome(.94,.905,[.03,.03,.03])),round(28),{...far,wrap:2,start:true})
  const glass=[0,H+.815,-.074],wide=[.159,.166,.187]
  skin('visor',[.16,.34,.52,.70,.88,1.06,1.22,1.38,1.54].map(q=>({at:glass,...head,f:(C,S)=>[glass[0]+wide[0]*Math.sin(q)*C,glass[1]+wide[1]*Math.sin(q)*S,glass[2]-wide[2]*Math.cos(q)]})),round(28),{...far,start:.0024,ball:[glass,wide]})
  for(const s of sides)put('fittings',can(.021,.018,.016,14),{...far,matrix:spot(s*.176,H+.815,-.045,0,0,-s*Math.PI/2),bone:2,tint:[.62,.60,.57],look:'paint'})
  return build()
}

// The camera of the surface: an electric Hasselblad, all silver against the heat,
// with a 60 mm lens, large tabs on its rings, a magazine for 70 mm film and a
// handle with a trigger. It has no finder: whoever held it looked over it.
//   https://www.nasa.gov/history/alsj/alsj-hass.html
//   https://airandspace.si.edu/collection-objects/camera-hasselblad-70mm-apollo-lunar-surface/nasm_A19781496000
// The size of the body is that of the 500EL, 10 x 15 x 18 cm with its usual lens:
//   https://lens-db.com/camera/hasselblad-500el-1965
// Tabs, screws and the place of each ring are reconstructed. It bears no maker's name.
function camera({put,box:brick,can,spot,T}){
  const [ox,oy,oz]=rest[3],at=(x,y,z,...turn)=>spot(ox+x,oy+y,oz+z,...turn)
  const box=(w,h,d,r,x,y,z,tint=SILVER,look='silver',...turn)=>brick('fittings',w,h,d,r,{matrix:at(x,y,z,...turn),tint,look,bone:3})
  const ring=(back,front,long,z,n=26,tint=SILVER,look='silver')=>put('fittings',can(back,front,long,n),{matrix:at(0,0,z,-Math.PI/2),tint,look,bone:3})
  const DARK=[.05,.05,.052]
  box(.094,.100,.074,.007,0,0,0);box(.097,.030,.086,.006,0,-.066,-.002) // body and motor
  box(.062,.006,.060,.002,0,.052,.002);box(.050,.003,.050,.001,0,.056,.002,DARK,'black') // where a finder would sit
  box(.092,.106,.064,.017,0,.002,.072);box(.088,.096,.005,.002,0,0,.0385,DARK,'black') // magazine
  put('fittings',new T.PlaneGeometry(.060,.045),{matrix:at(0,.008,.1043),label:'card',bone:3})
  put('fittings',can(.0125,.0115,.010,16),{matrix:at(.050,.026,.070,0,0,-Math.PI/2),tint:SILVER,look:'steel',bone:3}) // film winder
  put('fittings',can(.0085,.0085,.006,12),{matrix:at(-.049,.000,-.012,0,0,Math.PI/2),tint:DARK,look:'black',bone:3})
  // Lens: mount, two rings with their numbers, a tab on each, and a black throat.
  ring(.0370,.0370,.010,-.041);ring(.0350,.0350,.003,-.047,22,DARK,'black');ring(.0392,.0392,.013,-.055);ring(.0360,.0360,.003,-.063,22,DARK,'black')
  ring(.0405,.0405,.018,-.0735);ring(.0375,.0375,.003,-.084,22,DARK,'black');ring(.0400,.0418,.017,-.094)
  put('fittings',new T.CylinderGeometry(.0394,.0394,.010,14,1,true,-Math.PI/3,Math.PI*2/3),{matrix:at(0,0,-.055,-Math.PI/2),label:'stops',bone:3})
  put('fittings',new T.CylinderGeometry(.0407,.0407,.010,14,1,true,-Math.PI/3,Math.PI*2/3),{matrix:at(0,0,-.0735,-Math.PI/2),label:'feet',bone:3})
  put('fittings',new T.RingGeometry(.0245,.0416,26,1),{matrix:at(0,0,-.1027,0,Math.PI),tint:DARK,look:'black',bone:3})
  put('fittings',new T.CylinderGeometry(.0245,.0380,.022,22,1,true).scale(1,1,1),{matrix:at(0,0,-.0920,Math.PI/2),tint:[.02,.02,.021],look:'black',bone:3})
  put('fittings',new T.SphereGeometry(.036,14,4,0,Math.PI*2,0,.74),{matrix:at(0,0,-.0660,-Math.PI/2),tint:[.045,.045,.075],look:'glass',bone:3})
  box(.012,.020,.010,.003,-.0325,.0375,-.055,SILVER,'silver',0,0,.72);box(.012,.022,.012,.003,.0345,.0385,-.0735,SILVER,'silver',0,0,-.72)
  // Handle, with the trigger where the first finger lies.
  box(.034,.018,.060,.004,0,-.088,.004);box(.029,.100,.037,.009,0,-.142,.012,SILVER,'silver',-.12);box(.012,.026,.009,.003,0,-.112,-.018,DARK,'black',.2)
}

const X=0,Y=1,Z=2
// Everything about how the figure stands. Lengths are metres in the frame of the
// body: x to the right, y up from the ground below the visitor, z to the back.
function solver(T){
  const v=()=>new T.Vector3(),q=()=>new T.Quaternion(),m=new T.Matrix4()
  const a=v(),b=v(),c=v(),d=v(),e=v(),h=v(),p=v(),r=q(),turn=new T.Euler(0,0,0,'YXZ')
  const at=i=>c.set(...rest[i])
  // The turn that carries a limb from the way it was cut to a new direction.
  const back=joints.map(()=>null)
  function basis(out,along,front){
    a.copy(along).negate();b.copy(front).negate().addScaledVector(a,-a.dot(b.copy(front).negate())).normalize()
    m.makeBasis(d.crossVectors(a,b),a,b);return out.setFromRotationMatrix(m)
  }
  for(const s of sides){
    const L=limb[s],pairs=[['shoulder','elbow'],['elbow','wrist'],['cuff',null],['thigh','knee'],['knee','ankle']]
    for(const [from,to] of pairs){
      const way=to?v().set(...rest[L[to]]).sub(e.set(...rest[L[from]])).normalize():v().set(Math.sin(OUT)*s,-Math.cos(OUT),0)
      back[L[from]]=basis(q(),way,e.set(0,0,-1)).clone().invert()
    }
  }
  const square=sides.map(s=>q().setFromAxisAngle(e.set(0,0,1),-s*OUT))
  const aim=(bone,i,along,front)=>bone.quaternion.copy(basis(r,along,front)).multiply(back[i])
  // Two bones of known length from one place to another. 'pole' is where the knee
  // or the elbow points. A leg shows its front there, an arm its back.
  const mid=v(),first=v(),second=v(),reach=v(),side=v()
  function bend(bones,i,k,from,to,l1,l2,pole,sign){
    reach.subVectors(to,from);let far=reach.length()
    const most=(l1+l2)*.9995
    reach.divideScalar(far||1);far=clamp(far,Math.abs(l1-l2)+.02,most)
    p.copy(pole).addScaledVector(reach,-reach.dot(pole)).normalize()
    const along=(far*far+l1*l1-l2*l2)/(2*far),up=Math.sqrt(Math.max(0,l1*l1-along*along))
    mid.copy(from).addScaledVector(reach,along).addScaledVector(p,up)
    first.subVectors(mid,from).normalize();second.copy(from).addScaledVector(reach,far).sub(mid).normalize()
    h.crossVectors(p,reach).normalize()
    bones[i].position.copy(from);aim(bones[i],i,first,side.crossVectors(h,first).multiplyScalar(sign))
    bones[k].position.copy(mid);aim(bones[k],k,second,side.crossVectors(h,second).multiplyScalar(sign))
    return second
  }
  // A point of the cut figure that is carried by one bone.
  const carry=(out,bone,i,x,y,z)=>out.set(x,y,z).sub(at(i)).applyQuaternion(bone.quaternion).add(bone.position)
  const rot=(bone,x,y=0,z=0)=>bone.quaternion.setFromEuler(turn.set(x,y,z))
  const hip=v(),ankle=v(),pole=v(),shoulder=v(),wrist=v(),thumb=v()
  // Trunk and legs. 'lean' is the pitch of the chest; the hips take part of it.
  function trunk(bones,{hips,lean,roll=0,twist=0,chest=null,feet}){
    bones[0].position.set(...hips);rot(bones[0],-lean*.6,twist*.5,roll*.6)
    if(chest)bones[1].position.set(...chest);else carry(bones[1].position,bones[0],0,...rest[1])
    rot(bones[1],-lean,twist,roll)
    carry(bones[2].position,bones[1],1,...rest[2]);bones[2].quaternion.copy(bones[1].quaternion)
    feet.forEach((f,n)=>{
      const s=sides[n],L=limb[s]
      // A boot rolls over its toes when the heel comes up, and over its heel.
      const bone=bones[L.ankle],pivot=f.tip<0?-.130:.120
      rot(bone,f.tip,f.turn);p.set(0,.09,.084-pivot).applyQuaternion(bone.quaternion)
      e.set(0,0,pivot).applyAxisAngle(b.set(0,1,0),f.turn)
      ankle.set(f.x+e.x+p.x,f.y+p.y,f.z+e.z+p.z)
      carry(hip,bones[0],0,...rest[L.thigh])
      // A leg that is too short lets the boot hang from it.
      const far=ankle.distanceTo(hip),most=(THIGH+SHIN)*.997
      if(far>most)ankle.sub(hip).multiplyScalar(most/far).add(hip)
      pole.set(s*.16+Math.sin(-f.turn)*.7,.12,-1)
      bend(bones,L.thigh,L.knee,hip,ankle,THIGH,SHIN,pole,-1)
      bone.position.copy(ankle)
    })
  }
  // One arm. 'to' is the wrist, 'hand' the turn of the hand, 'pole' the elbow.
  function arm(bones,s,{to,hand,pole:where,loose=0}){
    const L=limb[s]
    carry(shoulder,bones[1],1,...rest[L.shoulder])
    const far=wrist.copy(to).sub(shoulder).length(),most=(UPPER+FORE)*.985
    if(far>most)shoulder.addScaledVector(wrist,Math.min(.09,far-most)/far)
    // An arm before the visitor's own eye: the forearm goes on in the line of the
    // hand, and the shoulder, which nobody sees, comes along.
    if(loose){
      e.set(0,FORE,0).applyQuaternion(hand).add(to)
      wrist.copy(shoulder).sub(e).setLength(UPPER).add(e);shoulder.lerp(wrist,loose)
      where.lerp(e.sub(shoulder),loose)
    }
    const fore=bend(bones,L.shoulder,L.elbow,shoulder,to,UPPER,FORE,where,1)
    const w=bones[L.wrist];w.quaternion.copy(hand).multiply(square[s<0?0:1])
    w.position.copy(mid).addScaledVector(fore,FORE)
    // The cuff of the glove turns with the hand, along the line of the arm.
    thumb.set(0,0,-1).applyQuaternion(hand);bones[L.cuff].position.copy(w.position);aim(bones[L.cuff],L.cuff,fore,thumb)
  }
  return {v,q,trunk,arm,carry,rot,aim}
}

// Where the boots are. One that stands stays on its spot until it is lifted. One
// in the air follows the gait: the leading boot to where the next print will be,
// the other hanging back with its toes down. Changes from one path to the next
// are blended, so that nothing ever jumps.
const PACE=1.18,AHEAD=.16,WIDE=.10,STAND=.155,SUNK=.010
const curve=(a,da,b,db,t)=>{const u=t*t,w=u*t;return a*(2*w-3*u+1)+da*(w-2*u+t)+b*(3*u-2*w)+db*(w-u)}
const near=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b)) // the short way round
function stepper(){
  const feet=sides.map(s=>({s,x:s*STAND,y:0,z:0,turn:-s*.16,tip:0,mode:'',age:9,over:.16,off:[0,0,0,0,0],spot:null,step:null}))
  let last=null,since=9,flat=0
  return {feet,forget(){last=null},go(s,dt,{x,y,z,yaw},height){
    const C=Math.cos(yaw),S=Math.sin(yaw),lift=s.lift??0,ground=y-lift
    const into=(wx,wz)=>[(wx-x)*C-(wz-z)*S,(wx-x)*S+(wz-z)*C],out=(lx,lz)=>[x+lx*C+lz*S,z-lx*S+lz*C]
    const vx=s.vx??-S*(s.speed??0),vz=s.vz??-C*(s.speed??0),speed=Math.hypot(vx,vz)
    const [ux,uz]=speed>.05?[(vx*C-vz*S)/speed,(vx*S+vz*C)/speed]:[0,-1]
    const air=s.air??lift>.004,leap=!!s.leap,side=s.side??1,start=!last||Math.hypot(x-last.x,z-last.z)>1.2
    // How far through the flight: what goes up comes down just as fast.
    const up=Math.sqrt((s.vy??0)**2+2*GRAVITY*lift)||.01,f=clamp((up-(s.vy??0))/(2*up),0,1)
    if(start){since=9;flat=0}else since+=dt
    const landed=!start&&last.air&&!air,left=!start&&!last.air&&air
    // It happened some time since the last picture. On television that is long ago.
    if(landed||left)since=dt/2
    flat=air?0:landed?dt/2:flat+dt
    const m=clamp(speed/PACE,.3,2),wide=m**.7,ahead=Math.max(0,-uz),flight=2*up/GRAVITY
    // Paths, as: along the way of travel, height above the ground, tip of the toes.
    const paths={
      reach:()=>[curve(-.20*wide,.42*m,AHEAD,-.10*m,f),(.085+.02*m)*(1-f)**1.15+.035*Math.sin(Math.PI*f),ahead*(-.50*(1-f)**2+.30*Math.sin(Math.PI*f)*f)],
      trail:()=>[curve(AHEAD-speed*.13,-speed*flight,-.30*wide,0,f),(.105+.035*m)*smooth(-.05,.75,f),-.30-(.06+.30*ahead)*smooth(0,.55,f)],
      pass:()=>{const c=clamp(since/.13,0,1);return [(-.30+.10*c)*wide,.105+.035*m-(.02+.015*m)*c,-(.36+.30*ahead)+(.20*ahead)*c]},
      hang:()=>{const k=smooth(0,.22,f)*(1-smooth(.70,.97,f));return [-.13*k*(speed>.3?1:.8),lift+.085*k,-.42*k]}
    }
    const plant=(foot,lx,lz,turn=yaw-foot.s*.16)=>{const [wx,wz]=out(lx,lz);foot.spot={x:wx,z:wz,turn};foot.step=null}
    for(const foot of feet){
      const {s:n}=foot,w=n*(leap?.15:WIDE)
      let mode
      if(air)mode=leap?'hang':n===side?'reach':'trail'
      else if(landed&&(leap||last.leap)){plant(foot,n*.15,0);mode='stand'}
      else if(landed&&n===-side){plant(foot,w+ux*AHEAD,uz*AHEAD);mode='stand'}
      // The other boot swings through, unless the visitor has come to a stop.
      else if((landed||foot.mode==='pass'||foot.mode==='trail')&&n===side&&flat<.19&&speed>.25)mode='pass'
      else mode='stand'
      if(mode!=='stand')foot.step=null
      else if(start||!foot.spot)plant(foot,n*STAND,0)
      let to
      if(mode==='stand'){
        if(foot.mode!=='stand'&&!landed&&!start){
          // It comes down from its flight, beside the other one.
          const [wx,wz]=out(foot.x,foot.z);foot.spot={x:wx,z:wz,turn:yaw+foot.turn};foot.step={t:0,x:wx,z:wz,turn:yaw+foot.turn,high:foot.y+lift+SUNK}
        }
        const mate=feet[n<0?1:0],[hx,hz]=out(n*STAND+ux*Math.min(.10,speed*.12),uz*Math.min(.10,speed*.12)),turned=near(yaw-n*.16,foot.spot.turn)
        // Standing about, a boot is set down anew when the body has left it.
        if(!foot.step&&!mate.step&&mate.mode==='stand'&&flat>.12&&(Math.hypot(hx-foot.spot.x,hz-foot.spot.z)>.15||Math.abs(turned)>.42))foot.step={t:0,...foot.spot,high:0}
        let high=0,tip=0
        if(foot.step){
          const q=foot.step,k=q.t=Math.min(1,q.t+dt/.30),e=smooth(0,1,k)
          foot.spot={x:q.x+(hx-q.x)*e,z:q.z+(hz-q.z)*e,turn:q.turn+near(yaw-n*.16,q.turn)*e}
          high=q.high*(1-smooth(0,1,k))+.045*Math.sin(Math.PI*k);tip=-.28*Math.sin(Math.PI*k)
          if(k>=1)foot.step=null
        }
        const [lx,lz]=into(foot.spot.x,foot.spot.z),behind=-((lx-n*WIDE)*ux+lz*uz)
        if(!foot.step)tip=-clamp((behind+.02)*1.6,0,.5)*ahead
        to=[lx,(height?height(foot.spot.x,foot.spot.z):ground)+high-SUNK-y,lz,near(foot.spot.turn,yaw),tip]
      }else{
        const [along,high,tip]=paths[mode](),part=1-.45*Math.abs(ux),lx=w+ux*along*part,lz=uz*along
        const [wx,wz]=out(lx,lz)
        to=[lx,(height?height(wx,wz):ground)+high-SUNK*(1-f)-y,lz,-n*(mode==='hang'?.10:.06),tip]
      }
      if(mode!==foot.mode){
        const now=[foot.x,foot.y,foot.z,foot.turn,foot.tip]
        foot.off=start?[0,0,0,0,0]:now.map((v,i)=>v-to[i]);foot.age=dt;foot.over=mode==='stand'?.07:mode==='hang'?.28:.17;foot.mode=mode
      }else foot.age+=dt
      const k=1-smooth(0,foot.over,foot.age);
      [foot.x,foot.y,foot.z,foot.turn,foot.tip]=to.map((v,i)=>v+foot.off[i]*k)
    }
    last={x,z,air,leap,side}
    return {f,up,speed,air,leap,landed,start,ux,uz,ahead}
  }}
}

// How a hand lies on the camera, and how the left arm is held to be read. Seen
// from the eye that looks along -z.
const hands={
  right:{at:[.047,-.148,.098],turn:[Math.PI/2-.10,.16,-.10],pole:[1,-.22,.22]},
  left:{at:[-.109,-.056,-.028],turn:null,pole:[-1,-.30,.22]}
}
// Way of the camera from below the picture up to the eye, by how far it is raised:
// to the right, up, back and how far it is tipped down. The crew held it at the
// chest with their elbows out, as the shadows on 5961 and 5962 tell. So does the
// figure that others see, while the visitor's own eye has it nearer.
const RISE=[[.02,-.56,-.30,.75],[0,-.225,-.42,.10],[0,-.168,-.285,0]],CARRY=[[.02,-.56,-.30,.75],[0,-.34,-.33,.10],[0,-.250,-.235,0]]

// The figure. 'materials' may name cloth, boots, gloves, fittings and visor. With
// one plain 'material' all of it looks alike, which is enough for a shadow.
export function createSuit({T,material=null,materials=null,quality='high',height=null}={}){
  const tool=solver(T),steps=stepper(),body=new T.Group(),v=tool.v
  body.name='visitor'
  let made=cut(T,quality),plain=material??(materials?null:new T.MeshStandardMaterial({color:0xd9d6cf,roughness:.9})),dressed=materials,seen=false
  // Every bone hangs from the body itself, so one can be placed without the rest.
  function figure(parent){
    const bones=joints.map((name,i)=>{const b=new T.Bone();b.name=name;b.position.set(...rest[i]);parent.add(b);return b})
    const skeleton=new T.Skeleton(bones,rest.map(p=>new T.Matrix4().makeTranslation(-p[0],-p[1],-p[2])))
    skeleton.computeBoneTexture()
    return {bones,skeleton}
  }
  const main=figure(body),mesh=new T.SkinnedMesh(made.geometry,plain??materials.cloth)
  mesh.bind(main.skeleton,new T.Matrix4());mesh.frustumCulled=false;body.add(mesh)
  let wears=null
  function sort(){
    const all=[],index=made.parts.map(p=>{const m=dressed[p.kind];let i=all.indexOf(m);return i<0?all.push(m)-1:i})
    wears={all,index};group(made.geometry,0,made.parts.length,index)
  }
  // Neighbours in the same material are drawn together.
  function group(g,from,to,index){
    g.clearGroups();let last=null
    for(let i=from;i<to;i++){
      const p=made.parts[i]
      if(last&&last.materialIndex===index[i])last.count+=p.count
      else{g.addGroup(p.start,p.count,index[i]);last=g.groups.at(-1)}
    }
  }
  const own=()=>made.parts.filter(p=>p.near).length
  // For a shadow one material does, and so one call.
  const wear=()=>{mesh.material=!dressed?plain:seen?wears.all:dressed.cloth}
  // A camera inside the figure, which is the visitor's own eye, sees nothing of it.
  const from=v()
  mesh.onBeforeRender=(r,scene,camera)=>{
    from.setFromMatrixPosition(camera.matrixWorld).sub(body.position)
    made.geometry.drawRange.count=from.x*from.x+from.z*from.z<.2&&from.y>.5&&from.y<2.2?0:seen?Infinity:made.parts.at(-1).start
  }
  function look(on=true){
    seen=!!on;wear()
    body.traverse(o=>{o.layers.set(1);if(seen)o.layers.enable(0)})
  }

  const state={lean:.21,go:0,push:0,swing:0,float:0,dip:0,vx:0,vz:0,sway:0},held={camera:0,cuff:0,grab:0,size:.05,stone:new T.Vector3(),look:new T.Quaternion()}
  const eye=v(),to=v(),place=v(),pole=v(),off=v(),turn=tool.q(),view=tool.q(),flat=tool.q(),spare=v(),euler=new T.Euler(0,0,0,'YXZ')
  const upright=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(v().set(0,0,-1),v().set(0,-1,0),v().set(-1,0,0)))
  const cradle=new T.Quaternion()
  {
    // The left hand lies under the lens: its fingers point to the right, its palm
    // looks up. From these two follows where the thumb is.
    const finger=v().set(.95,.00,-.27).normalize(),palm=v().set(.12,.94,.30);palm.addScaledVector(finger,-palm.dot(finger)).normalize()
    const y=finger.clone().negate();cradle.setFromRotationMatrix(new T.Matrix4().makeBasis(palm,y,v().crossVectors(palm,y)))
  }
  // A stone lies in the right hand: palm up, fingers forward and a little inward.
  const bowl=new T.Quaternion()
  {
    const finger=v().set(-.42,.16,-.88).normalize(),back=v().set(.38,-.90,-.10);back.addScaledVector(finger,-back.dot(finger)).normalize()
    const y=finger.clone().negate();bowl.setFromRotationMatrix(new T.Matrix4().makeBasis(back,y,v().crossVectors(back,y)))
  }
  const holds={left:cradle,right:new T.Quaternion().setFromEuler(euler.set(...hands.right.turn,'XYZ'))}
  euler.order='YXZ'
  // Both arms of one figure. 'eye' and 'view' are its eye in the frame of the body.
  function arms(bones,{eye,view,camera=0,cuff=0,read=.235,loose=false,drop=0,jolt=0,grab=0,stone=null,size=.05}){
    const cam=bones[3],k=clamp(camera,0,1),hold=smooth(.0,.45,k),i=k<.5?0:1,u=k<.5?k*2:k*2-1
    const way=loose?RISE:CARRY,[ax,ay,az,at]=way[i],[bx,by,bz,bt]=way[i+1]
    off.set(ax+(bx-ax)*u,ay+(by-ay)*u-drop-jolt*.0016,az+(bz-az)*u)
    // Held at the chest it stays before the chest, wherever the head turns.
    if(loose)turn.copy(view);else turn.identity().slerp(view,.3)
    cam.position.copy(off).applyQuaternion(turn).add(eye)
    cam.quaternion.copy(view).multiply(turn.setFromEuler(euler.set(-(at+(bt-at)*u)+jolt*.016,0,jolt*.010)))
    // Others see it only while the hands are on it. For the visitor's own eye it
    // comes from below the picture and goes back there.
    cam.scale.setScalar((loose?k>.002:hold>.5)?1:1e-4)
    const {go,swing,float}=state
    sides.forEach((s,n)=>{
      const L=limb[s],name=s<0?'left':'right'
      // At rest: held out and bent by the air inside, with a small swing.
      const wide=.36+.06*go+.34*float,ahead=.14*go-s*.17*swing*go+.20*float+state.lean*.25+(loose?.10:0),flex=.36+.44*go+.10*float+.10*s*swing*go+(loose?.16*(1-Math.min(1,go)):0)
      tool.carry(place,bones[1],1,...rest[L.shoulder])
      spare.set(0,-1,0).applyEuler(euler.set(ahead,0,0)).applyAxisAngle(pole.set(0,0,1),s*wide)
      to.copy(place).addScaledVector(spare,UPPER)
      pole.set(0,-1,0).applyEuler(euler.set(ahead+flex,0,0)).applyAxisAngle(spare.set(0,0,1),s*(wide*.55-.16))
      to.addScaledVector(pole,FORE)
      // The hand goes on in the line of the arm, its back to the front and outward.
      euler.set(ahead+flex-.12,-s*.42,s*(wide*.55-.16));turn.setFromEuler(euler)
      pole.set(s*.62,-.35,1)
      if(hold>0){
        place.set(...hands[name].at).applyQuaternion(cam.quaternion).add(cam.position);to.lerp(place,hold)
        turn.slerp(flat.copy(cam.quaternion).multiply(holds[name]),hold)
        pole.lerp(spare.set(...hands[name].pole).applyQuaternion(view),hold)
      }
      if(s<0&&cuff>0){
        // The page stands upright before the eye, the arm behind it leans a little.
        const e=smooth(0,1,cuff)
        flat.copy(view).multiply(turn2.setFromEuler(euler.set(0,0,-.09))).multiply(upright)
        place.set(0,-.004-drop,-read).applyQuaternion(view).add(eye)
        place.add(spare.set(0,-PAGE.along,0).applyQuaternion(flat)).add(spare.set(PAGE.out,0,0).applyQuaternion(flat))
        to.lerp(place,e);turn.slerp(flat,e)
        pole.lerp(spare.set(-.55,-1,.10).applyQuaternion(view),e)
      }
      if(s>0&&grab>0){
        const e=smooth(0,1,grab)
        flat.copy(view).multiply(bowl)
        place.set(.020+size*.92,.078,.004).applyQuaternion(flat).add(stone);to.lerp(place,e);turn.slerp(flat,e)
        pole.lerp(spare.set(.80,-.85,.35).applyQuaternion(view),e)
      }
      tool.arm(bones,s,{to,hand:turn,pole,loose:loose&&s<0?cuff:0})
    })
  }
  const turn2=tool.q(),spare2=v(),UP=v().set(0,1,0)
  // The tape of broadcast.js holds less than gait.js knows. The rest follows from
  // the note before it: which way the visitor went, whether they rise or fall,
  // and how the knees took the landing, with the same spring as there.
  const full={},was={x:0,z:0,lift:0,air:false,leap:false,push:0,sag:0,rate:0}
  function complete(s,dt,{x,z,yaw}){
    const speed=s.speed??0,lift=s.lift??0,air=s.air??lift>.004,dx=x-was.x,dz=z-was.z,d=Math.hypot(dx,dz),same=d<1.2
    Object.assign(full,s,{vx:-Math.sin(yaw)*speed,vz:-Math.cos(yaw)*speed,vy:0})
    if(same&&d>.003){full.vx=dx/d*speed;full.vz=dz/d*speed}
    if(air){
      if(!was.air||!same)was.push=s.leap?2:clamp(.20+.21*speed,.2,.66)*(s.bend>.5?.45:1)
      if(s.leap&&was.air&&same&&dt>0)full.vy=(lift-was.lift)/dt-.5*GRAVITY*dt
      else full.vy=Math.sqrt(Math.max(0,was.push**2-2*GRAVITY*lift))*(same&&was.air&&lift<was.lift?-1:1)
      if(s.leap)was.push=Math.sqrt(full.vy**2+2*GRAVITY*lift)
    }
    if(!same)was.sag=was.rate=0
    const down=same&&was.air&&!air;if(down)was.rate+=2.4*Math.min(1.7,was.push*(was.leap?1.05:.85))
    // It came down somewhere between the two notes.
    for(let t=down?dt/2:dt;t>1e-6;t-=1/120){const e=Math.min(t,1/120);was.rate-=(was.sag*230+was.rate*26)*e;was.sag+=was.rate*e}
    full.eye=1.64-clamp(was.sag,-.02,.34)-.46*(s.bend??0)
    was.x=x;was.z=z;was.lift=lift;was.air=air;was.leap=!!s.leap
    return full
  }
  // Takes the state of gait.js, or what a tape kept of it. Where that has no place
  // or speed in it, the figure still stands and strides, by 'stride' and 'side' alone.
  let clock=0
  function pose(s={},dt=null){
    const now=typeof performance==='undefined'?0:performance.now()
    dt??=clamp((now-clock)/1000,.001,.1);clock=now
    const yaw=body.rotation.y,here={x:s.x??body.position.x,y:s.y??body.position.y,z:s.z??body.position.z,yaw}
    if(s.vx===undefined)s=complete(s,dt,here)
    const {start,air,leap,f,speed,uz}=steps.go(s,dt,here,height),q=state,ease=t=>start?1:1-Math.exp(-dt/t)
    // How hard the visitor pushes or brakes, along the way they face.
    const vx=s.vx??0,vz=s.vz??0,push=start||!dt?0:clamp(-((vx-q.vx)*Math.sin(yaw)+(vz-q.vz)*Math.cos(yaw))/dt/1.5,-1,1)
    q.vx=vx;q.vz=vz;q.push+=(push-q.push)*ease(.16);q.go+=(Math.min(1.5,speed/PACE)-q.go)*ease(.2)
    const bend=s.bend??0,tall=s.eye??1.64-.46*bend,dip=clamp(1.64-.46*bend-tall,-.05,.35);q.dip=dip
    const goal=.21+(s.lean??0)+.05*q.go*Math.max(.2,-uz)+.45*bend+.55*dip+.12*q.push-(leap?.05:0);q.lean+=(goal-q.lean)*ease(.11)
    const [l,r]=steps.feet;q.swing+=(clamp((l.z-r.z)*1.7,-1,1)-q.swing)*ease(.10)
    q.float+=((leap?.35+.65*smooth(.35,.9,f):air?.15*f:0)-q.float)*ease(.20);q.sway+=(clamp((l.mode==='stand'?-1:0)+(r.mode==='stand'?1:0),-1,1)*.012*q.go-q.sway)*ease(.12)
    // The head must be where the eye is. From the lean follows where the hips are.
    main.bones[0].position.set(0,0,0);tool.trunk(main.bones,{hips:[0,0,0],lean:q.lean,feet:[]})
    tool.carry(eye,main.bones[2],2,...EYE)
    const hips=[q.sway,tall-eye.y,.19*bend-.035*q.go+.10*dip]
    tool.trunk(main.bones,{hips,lean:q.lean,roll:-q.sway*1.6,twist:q.swing*.05*q.go,feet:steps.feet})
    tool.carry(eye,main.bones[2],2,...EYE)
    view.copy(held.look);arms(main.bones,{eye,view,camera:held.camera,cuff:held.cuff,drop:dip*.15,grab:held.grab,stone:spare2.copy(held.stone).sub(body.position).applyAxisAngle(UP,-yaw),size:held.size})
    mesh.visible=true
  }
  // The same figure again, for whoever looks out of it: only what they can see of
  // themselves, on bones of its own.
  function twin(parent){
    const f=figure(parent),g=new T.BufferGeometry()
    for(const [name,a] of Object.entries(made.geometry.attributes))g.setAttribute(name,a)
    g.setIndex(made.geometry.index);g.boundingSphere=made.geometry.boundingSphere
    group(g,0,own(),wears.index)
    const m=new T.SkinnedMesh(g,wears.all);m.bind(f.skeleton,new T.Matrix4());m.frustumCulled=false;parent.add(m)
    const last=made.parts[own()-1]
    return {...f,mesh:m,count:last.start+last.count,dispose(){parent.remove(m,...f.bones);g.dispose();f.skeleton.dispose()}}
  }
  function dress(next){dressed=next;sort();wear();return api}
  // Hangs the page of hands.js where the back of the left cuff is.
  const L=limb[-1],lies=new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(v().set(0,0,-1),v().set(Math.sin(-OUT),-Math.cos(OUT),0),v().set(-Math.cos(OUT),Math.sin(OUT),0)))
  function page(bones,mesh){
    const b=bones[L.wrist];mesh.quaternion.copy(b.quaternion).multiply(lies)
    mesh.position.copy(b.position).add(spare.set(0,-PAGE.along,PAGE.out).applyQuaternion(mesh.quaternion))
  }
  // Cuts it again for a slow computer, when it was made for a quick one.
  function fit({quality:next=api.quality,height:h=height}={}){
    height=h
    const again=(next==='low')!==(api.quality==='low');api.quality=next
    if(again){made.geometry.dispose();made=cut(T,next);mesh.geometry=made.geometry;if(dressed)sort();wear()}
    return api
  }
  const parts={hips:main.bones[0],chest:main.bones[1],head:main.bones[2],camera:main.bones[3]}
  for(const [name,s] of [['left',-1],['right',1]])parts[name]=Object.fromEntries(['shoulder','elbow','cuff','wrist','thigh','knee','ankle'].map(n=>[n,main.bones[limb[s][n]]]))
  const api={
    body,mesh,parts,pose,look,dress,fit,quality,arms,page,tool,state,feet:steps.feet,skeleton:main.skeleton,
    twin,get geometry(){return made.geometry},get seen(){return seen},
    // What the visitor holds up, from 0 to 1, and how steeply they look. 'stone' is
    // the place in the world of what lies in the right hand, 'size' its radius.
    hold({camera=0,cuff=0,pitch=0,grab=0,stone=null,size=.05}={}){
      Object.assign(held,{camera,cuff,grab:stone?grab:0,size});if(stone)held.stone.copy(stone)
      held.look.setFromEuler(euler.set(clamp(pitch,-.6,.6),0,0))
    },
    dispose(){made.geometry.dispose();main.skeleton.dispose();if(plain&&!material)plain.dispose()}
  }
  body.userData.suit=api
  if(dressed)sort()
  look(false);pose({},1/60)
  return api
}
// The page on the left cuff: its size, how far along the arm from the wrist its
// middle lies and how far from the middle of the arm it stands.
export const PAGE={width:.128,height:.160,along:.092,out:.088,bow:.010}

// What the suit is made of. Colours are linear reflectance, measured on 5903 beside
// soil and cloth of the same brightness, because the scan has a cast of its own in
// every tone: gloves of grey woven metal, .43 as bright as the cloth, their finger
// tips blue rubber gone dull with dust, grey soles. The gloves:
//   https://airandspace.si.edu/collection-objects/glove-right-a7-l-extravehicular-apollo-11-aldrin-flown/nasm_A19730041003
// Gloves and boots wear the folds of the cloth, two or three times as fine. All of
// it uses the same set of pictures, so that one shader is enough.
// 'cast' is the skeleton whose shadow falls on whoever wears them.
export function suitMaterials({T,matter,quality='high'},cast=null){
  const made=[],keep=t=>{made.push(t);return t}
  const data=(size,array,srgb=false,repeat=false)=>{
    const t=keep(new T.DataTexture(array,size,size,T.RGBAFormat,T.UnsignedByteType))
    if(srgb)t.colorSpace=T.SRGBColorSpace
    if(size>1){t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4}
    if(repeat)t.wrapS=t.wrapT=T.RepeatWrapping
    t.needsUpdate=true;return t
  }
  const white=data(1,new Uint8Array([255,255,255,255])),flat=data(1,new Uint8Array([128,128,255,255])),many=quality==='low'?128:256,[folds,relief]=weave(many)
  const common={vertexColors:true,color:0xffffff,map:white,normalMap:flat,roughnessMap:white,metalnessMap:white,roughness:1,metalness:1}
  const own=options=>shadowed(matter({...common,...options}),cast),colour=(r,g,b)=>new T.Color().setRGB(r,g,b)
  const cloth=own({color:colour(...CLOTH),map:data(many,folds,true,true),normalMap:data(many,relief,false,true),roughness:.93,metalness:0})
  // The same sheet once more, very small: rough in green, metal in blue.
  const finish=new Uint8Array(64*64*4)
  for(let i=0;i<64*64;i++){finish[i*4+1]=150;finish[i*4+3]=255}
  chips.forEach((name,k)=>{for(let y=0;y<4;y++)for(let x=0;x<4;x++){const o=(y*64+k*4+x)*4;finish[o+1]=looks[name][0]*255;finish[o+2]=looks[name][1]*255}})
  const rough=data(64,finish);rough.generateMipmaps=false;rough.minFilter=T.LinearFilter
  const sheet=typeof document==='undefined'?white:keep(new T.CanvasTexture(paint()));sheet.colorSpace=T.SRGBColorSpace;sheet.anisotropy=4
  const hard=own({map:sheet,roughnessMap:rough,metalnessMap:rough})
  const visor=own({color:colour(.56,.44,.33),roughness:.07})
  return {cloth,boots:cloth,gloves:cloth,fittings:hard,visor,dispose(){for(const t of made)t.dispose()}}
}
// Whoever looks out of the suit is drawn a little differently from the figure
// that throws the shadow. So the shadow is looked up where that figure has the
// same point, and an arm darkens the chest just as it does on the ground.
export function shadowed(material,cast){
  if(!cast)return material
  const before=material.onBeforeCompile,key=material.customProgramCacheKey()
  material.onBeforeCompile=(shader,r)=>{
    before.call(material,shader,r)
    if(cast.isMatrix4){
      // A thing that is not skinned, and where that figure holds it.
      shader.uniforms.castPlace={value:cast}
      shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nuniform mat4 castPlace;').replace('moonAt=(modelMatrix*moonHere).xyz;','moonAt=(castPlace*moonHere).xyz;')
      return
    }
    shader.uniforms.castBones={value:cast.boneTexture}
    shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>
      uniform highp sampler2D castBones;
      mat4 castBone(float i){int w=textureSize(castBones,0).x,j=int(i)*4;return mat4(texelFetch(castBones,ivec2(j%w,j/w),0),texelFetch(castBones,ivec2((j+1)%w,(j+1)/w),0),texelFetch(castBones,ivec2((j+2)%w,(j+2)/w),0),texelFetch(castBones,ivec2((j+3)%w,(j+3)/w),0));}`)
      .replace('moonAt=(modelMatrix*moonHere).xyz;','moonAt=(castBone(skinIndex.x)*vec4(position,1.)).xyz*skinWeight.x+(castBone(skinIndex.y)*vec4(position,1.)).xyz*skinWeight.y;')
  }
  material.customProgramCacheKey=()=>key+(cast.isMatrix4?'|held':'|suit')
  return material
}
// Half a metre of the white cloth, laid in small soft folds. Most of them run
// round the limb. The first picture is how much light a fold keeps, the second
// which way it faces.
function weave(size){
  const roll=dice(5903),h=new Float32Array(size*size),dot=TILE/size,all=size-1
  for(let i=0;i<78;i++){
    const steep=roll()<.72,turn=(roll()-.5)*(steep?.55:2.6),long=.025+.075*roll(),wide=.0032+.0085*roll()**1.6,tall=(roll()<.62?1:-1)*wide*(.10+.16*roll()),bow=(roll()-.5)*9,cx=roll()*size|0,cy=roll()*size|0
    // Row by row or column by column, whichever crosses the fold.
    const C=Math.cos(turn),S=Math.sin(turn),lies=Math.abs(C)>=Math.abs(S),D=lies?C:S,E=lies?S:C,run=Math.abs(long*D/dot)|0,half=Math.abs(1.73*wide/dot/D)
    for(let u=-run;u<=run;u++){
      const a=u*dot/D,k=tall*(1-(a/long)**2),mid=(u*E+bow*a*a/dot)/D
      for(let w=Math.ceil(mid-half);w<=mid+half;w++){
        const e=1-((w-mid)*dot*D/wide)**2/3
        if(e>0)h[lies?(cy+w&all)*size+(cx+u&all):(cy+u&all)*size+(cx+w&all)]+=k*e*e
      }
    }
  }
  // Both are written one whole dot at a time: red in the lowest byte, then on.
  const light=new Uint32Array(size*size),face=new Uint32Array(size*size),grain=Float32Array.from({length:1024},()=>roll()-.5),steep=1/(2*dot)
  for(let y=0,i=0;y<size;y++){
    const row=y*size,under=(y-1&all)*size,over=(y+1&all)*size
    for(let x=0;x<size;x++,i++){
      const l=h[row+(x-1&all)],r=h[row+(x+1&all)],d=h[under+x],u=h[over+x],here=h[i],g=grain[i*7+y*13&1023]
      const thread=((x^y)&1?.012:-.012)+g*.03,sx=(l-r)*steep+thread,sy=(d-u)*steep-thread,m=127/Math.sqrt(sx*sx+sy*sy+1)
      const k=255*Math.min(1,Math.max(.55,.965+(here-(l+r+d+u)/4)*260+Math.min(0,here)*60+g*.02))|0
      light[i]=0xff000000|k<<16|k<<8|k
      face[i]=0xff000000|128+m<<16|128+sy*m<<8|128+sx*m
    }
  }
  return [light,face].map(p=>new Uint8Array(p.buffer))
}
// Everything with a word or a scale on it, on one sheet. The handbook of the suit
// names the controls of the unit: fan, pump, the mode of the radio, two knobs for
// its volume underneath, a gauge for oxygen. Four windows in front of the fan's
// switch were marked O2, PRES, VENT and H2O. Where each one lies on the top, and
// how the letters look, is reconstructed.
//   https://www.nasa.gov/wp-content/uploads/static/history/alsj/alsj-EMU1Sec2.6.pdf
//   https://www.nasa.gov/wp-content/uploads/static/history/alsj/alsj-RCU.html
//   https://www.hq.nasa.gov/alsj/alsj-RCU_StatusIndicators_Flags.html
// The stops are those of the Biogon, f/5.6 to f/45. A 250th of a second at f/11 in
// the Sun and f/5.6 in the shade is what the crew used. How the card looks that
// says so, on the back of the magazine, is reconstructed.
//   https://www.nasa.gov/wp-content/uploads/static/history/alsj/Biogon5.6_60mm_ZEISS.pdf
//   https://sterileeye.com/2009/07/23/the-apollo-11-hasselblad-cameras/
function paint(){
  const c=document.createElement('canvas');c.width=c.height=SHEET
  const pen=c.getContext('2d'),ink='#17181a',font=(size,weight=600)=>{pen.font=`${weight} ${size}px "Helvetica Neue",Arial,sans-serif`}
  const text=(t,x,y,size,weight,wide)=>{font(size,weight);pen.fillText(t,x,y,wide)}
  const rect=(x,y,w,h,fill)=>{pen.fillStyle=fill;pen.fillRect(x,y,w,h)}
  const disc=(x,y,r,fill)=>{pen.fillStyle=fill;pen.beginPath();pen.arc(x,y,r,0,Math.PI*2);pen.fill()}
  rect(0,0,SHEET,SHEET,'#fff');pen.textAlign='center';pen.textBaseline='middle'
  // The top of the control unit, as its wearer reads it.
  rect(0,0,416,184,'#c9c8c2');rect(4,4,408,176,'#d8d7d0')
  ;['O2','PRES','VENT','H2O'].forEach((t,i)=>{rect(14+i*34,16,28,17,'#26282a');rect(16+i*34,18,24,13,'#0c0d0e');pen.fillStyle=ink;text(t,28+i*34,42,11,700,30)})
  disc(79,105,19,'#a9a8a2');disc(79,105,15,'#7d7c78');pen.fillStyle=ink;text('FAN',79,150,14,700);text('ON',79,78,10,600);text('OFF',79,133,10,600)
  disc(240,72,50,'#8f8e88');disc(240,72,46,'#f3f1e8')
  pen.strokeStyle=ink
  for(let i=0;i<=20;i++){const a=(-220+i*13)*Math.PI/180,l=i%5?6:11;pen.lineWidth=i%5?1.2:2.4;pen.beginPath();pen.moveTo(240+Math.cos(a)*43,72+Math.sin(a)*43);pen.lineTo(240+Math.cos(a)*(43-l),72+Math.sin(a)*(43-l));pen.stroke()}
  pen.fillStyle=ink;text('O2',240,94,13,700)
  {const a=(-220+.78*260)*Math.PI/180;pen.lineWidth=3;pen.beginPath();pen.moveTo(240-Math.cos(a)*9,72-Math.sin(a)*9);pen.lineTo(240+Math.cos(a)*35,72+Math.sin(a)*35);pen.stroke();disc(240,72,4,ink)}
  disc(364,82,36,'#a9a8a2');pen.fillStyle=ink;text('MODE',364,150,14,700);for(let i=0;i<5;i++){const a=(-160+i*35)*Math.PI/180;disc(364+Math.cos(a)*43,82+Math.sin(a)*43,2.6,ink)}
  // Its front as on 5903: a printed strip, a square of tape and three small lines.
  // Nothing of the print can be read there, so nothing can be read here.
  rect(0,190,200,150,'#dddbd3');rect(12,254,29,77,'#cbc3b0');rect(170,195,27,23,'#b58f7b')
  for(let i=0;i<9;i++)rect(17,260+i*7.6,9+i*7%8,3.4,'#5a5560')
  for(const [y,w] of [[320,17],[328,48],[336,22]])rect(173-w/2,y,w,2.6,'#6a6670')
  // What to set the lens to, on the back of the magazine.
  rect(208,190,176,132,'#f4f2ea');pen.strokeStyle=ink;pen.lineWidth=2;pen.strokeRect(213,195,166,122);pen.fillStyle=ink
  text('1/250',296,218,21,700);pen.textAlign='left';text('SUN',224,254,19,600);text('SHADE',224,288,19,600);pen.textAlign='right';text('f/11',368,254,20,700);text('f/5.6',368,288,20,700)
  pen.textAlign='center'
  rect(0,346,512,34,'#d9d9d6');rect(0,384,512,34,'#d9d9d6');pen.fillStyle=ink
  ;['45','32','22','16','11','8','5.6'].forEach((t,i)=>{const x=40+i*72;text(t,x,365,21,700);rect(x-1.5,346,3,6,ink);pen.fillStyle=ink})
  for(let i=0;i<=48;i++)rect(10+i*10.2,384,i%6?1.6:3.2,i%6?10:18,ink)
  // The slats of the sole. All round they end at the ground, and over the toes,
  // which are three quarters of the way along, they run up to a gathered seam.
  rect(0,424,SHEET,44,'#e2e1de')
  for(let i=0;i<52;i++){
    const x=(i+.5)*SHEET/52,toe=clamp(1.9-Math.abs(x/SHEET-.75)*11,0,1),high=9+27*toe
    rect(x,468-high,2,high,`rgba(38,37,36,${.62+.3*toe})`);rect(x+2,468-high,1.5,high,'rgba(255,255,255,.55)')
    rect(x+1,425,1.5,5,'rgba(60,58,56,.5)')
  }
  rect(0,430,SHEET,1.5,'rgba(60,58,56,.55)')
  rect(0,480,SHEET,32,'#fff')
  return c
}
