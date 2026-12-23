// What was left behind, from the last minutes of the walk on. After the hatch was shut
// for good nobody walked here, so no photograph from the ground shows any of it. What went
// out of the hatch is known from the radio and from the crew's own report, and what
// Eagle's start did from what they saw through the windows. Where each thing came to
// rest, every fold and every shred are reconstructed, and each label says so.
import {heap,coat,borrow,paint} from './tools.js'
import {gather,folds} from './shapes.js'
import {createFoils} from './foil.js'
import {strips,dots} from './flag.js'
import {beside as at,pose as eagle} from './lander.js'
import {PLACES} from './places.js'
import {parse,dice,toward,bearing,clamp,smooth,LIFTOFF} from './frame.js'

// The cabin stood open a second time from 114:10:37 to some minutes before 114:18:27.
// The Lunar Surface Journal puts the throw at about 114:14.
export const THROWN=parse('114:14:00')
// At 111:36:56 Armstrong would still fetch the small packet from the cabin. At 111:37:12
// he asks "Okay?" at the foot of the ladder, so it lay there by then: scan page 410.
export const DROPPED=parse('111:37:12')
const YEAR=365.25*86400
const far=(p,d,l)=>[p[0]+d[0]*l,p[1]+d[1]*l],spot=({x,z})=>[x,z]
// Metres to the crew's left and out from Eagle's middle, along the ladder. What is pushed over the end of the porch falls for two seconds, so it comes down
// round the foot of the ladder. The way from there to the north stays free.
const THINGS={packet:at(.62,5.25),pack:at(.15,6.4),second:at(1.35,5.3),bag:at(1.05,6.75),filter:at(-.35,5.9)}
// The flag stood at FOOT, and its pole fell away from Eagle. Then the rod that held the
// cloth out turned to one side. The staff of the solar wind sheet stood at STAFF, and it
// leaned away from Eagle already.
const FOOT=spot(PLACES.flag),STAFF=spot(PLACES.staff),OUT=toward(PLACES.staff.lean[1]),AWAY=toward(bearing(...FOOT)),ACROSS=toward(bearing(...FOOT)+90),TALL=.9144,ROD=1.18,POLE=2.18
export const LEFT={...THINGS,flag:far(far(FOOT,AWAY,1.8),ACROSS,.55),staff:STAFF}
// How the cloth lies. Its fall was calculated once: threads that do not stretch, a
// sixth of the weight, no air, the exhaust for a second, and dust that holds what
// touches it. 31 knots along the rod by 19 down the pole, and one sign for each length:
// how far it slipped along the pole, how high it lies, how far it slipped along the rod.
const LIES='(((((((((((((((((((((((((((((((())((((()(((())**)(((()()))+*+-()))))()))(())**+*)()))*)*+,--/()))))))))(())*+++))))*+*+,-.00())*))))))()))*+++*))**+,+,-/12())*))))))))))*++++*)**+,--./13())*)))))))))**++++****+,-./024(()))))))))))**++,++**++,-./026(()))))))))))**++,++**+,-../16<(()))))))))))**++,+++++,-./15;B(()))))))))))*+++,++++,--.04:AH(()))))))))))*+++,,++,,-.04:AHO(()))))))))))*+++,,,,,,-/39@GNU(())))))))))**+++,,,,,-/39?FMU](())))))))))**+++,,,,-/38?FMT[c(())))))))))**+++,,,-/38>ELSZbi(())))))))))**+++,,-/28>ELSZbip(())))))))))**+++,-/27=DKRYahov(())))))))))*+++,,.27=DKRYahov}.88/;LE34AG@98>EE<14DNB13DH<7>E.@B9BMC/,<IC32DTUG52?MI81<LJ<36.BJELO@-*7EA45FY^P=3:IMB57EOH9/.COOTO=,)4@>46G[dYG86BLK@9?KOF8.CRWXN;,)2;928I^haP?8<HNKB?FNND.CS]ZM:,(/530:MajgXH=;CMRNHHMOH.CT^[N<.(+/-0=Qdmk`PD?BKSVSQSM@.CU_]P?0)(**1AUfoneWKEFKSYZWPB2.CU_^SB2*((*4DXiqqj]QLMQX][RD4).CU__UE5+((+6GZkttnbWSUZ`^TF6+(.CT_`VG7,((,8I]mvwqf^[_caVG7,((.CT_aXJ9-((.:K_oxztkeegcXI9-(((.CT_aYK;/))/<Maqz|yrnlf[K:.)(((.CT_aZM=0))0>Pdr{}{vqj^M=0)((((.CT_b[N>1)*2@Sft{}zumaP?1*(((((.CT_b]O?1*+4CViv|}xpcRA3+((((((.BS_c^P@2+-6FYkx}{sfUC5+(((((((.BS`d_QA3,.9I^oz|viWF7-((((((((.AS`e`SB4-0;Larzym[I9.)((((((((jjjjjjikijjjkijkijjijjjkijjjjjjjhijjkkjkjjkklkjlkjkkkllmmmnnnojghijlkikkkllnmkmmklmmnnoppqrrsjggijkjijkkmnonlmnmlnnoqqsttvvvjgghjjihjklmopomnonmopqrstvwxyzjgfhiihhiklnopomnopopqrsuvwyz|}jgfgiihhiklnppnmnoppqrtuvwyz|}}jgfgiihhikmnpommnoqqqstvwxz|}|yjgfgijiijkmopommnoqqrsuvxy{|{xsjgfgijiijkmopommnoqqrtuwxz{zwrljgfgijjijlmopommnoqqstvwyzyvqkdjgfgijjjjlnopommnoqrsuvxyxupic]jgggijkjklnoonmmnoqrtuwwvsnhb[TjgghikkjklnoonmmnpqstuvurmgaZSMjhghikkkklnoonmmnpqsttsqlf`YRLFjhghikkkklnoomlmnpqrsroke_WQKE>jhghikkkklnoomlmnpqqpnid^VPJC=7jhghjkkkklnonmlmnopolhb[UOIB<6/jhhhjklkklnonlklnonkfaZTNHA;5.('
const RANGE=[[0,.606],[.006,.19],[-.444,.131]]

// Reflectances. The last ones are the flag on its last day, and the cloth of today.
const WHITE=[.45,.44,.415],CLOTH=[.43,.415,.385],HOSE=[.43,.42,.395],WEB=[.34,.33,.31],GREY=[.36,.36,.355],STEEL=[.5,.49,.47],TAPE=[.42,.31,.22],GOLD=[.42,.29,.11],RED=[.30,.045,.045],DEEP=[.075,.085,.19]
const STRIPES=[[.245,.026,.038],[.385,.38,.37]],BLUE=[.034,.042,.094],PALE=[.33,.32,.295]
// The backpack: height, half its width and half its depth, as the visitor's shadow
// wears it (suit.js). Without its cover a real one measures 66 by 44 by 25 to 28 cm.
const PACK=[[-.02,0,0],[-.02,.212,.112],[-.012,.236,.132],[.012,.247,.142],[.13,.253,.148],[.412,.254,.149],[.418,.249,.144],[.424,.253,.148],[.62,.248,.143],[.66,.24,.135],[.678,.222,.118],[.678,0,0]]
// The sack along its length. Empty and flat it is 101 by 70 cm. Tied up, its mouth
// stands out behind the knot.
const SACK=[[-.40,0,0],[-.395,.10,.06],[-.375,.17,.10],[-.32,.225,.135],[-.22,.255,.16],[-.1,.265,.17],[.03,.26,.17],[.14,.235,.155],[.23,.185,.125],[.30,.115,.08],[.34,.05,.04],[.36,.04,.032],[.385,.075,.04],[.42,.125,.05],[.455,.15,.05],[.45,.13,.035],[.40,.04,.015]]
const PACKET=[[-.08,0,0],[-.08,.045,.005],[-.066,.054,.013],[0,.057,.017],[.066,.054,.013],[.08,.045,.005],[.08,0,0]]
const JOURNAL='https://www.nasa.gov/wp-content/uploads/static/history/alsj/',RADIO=', air-to-ground transcript, scan page ',TAPE_PDF='https://www.nasa.gov/wp-content/uploads/2026/01/as11-tec.pdf'

export async function create(kit){
  // Between two pieces of work the page draws a frame.
  const {T,quality,standing,ground,sun,next=async()=>{}}=kit,{PI}=Math,low=quality==='low',n=(a,b,c=b)=>low?a:quality==='high'?c:b,roll=dice(1969),height=ground.height,mix=(a,b,k)=>a+(b-a)*k,loan=borrow(T)
  // A skin over a net of points, and at(u,v) says where each of them is, and how far
  // down its wrinkles have come there.
  function skin(at,nu,nv,{wide=1,tall=1,flat=false}={}){
    let g=new T.PlaneGeometry(1,1,nu,nv)
    const {position:p,uv}=g.attributes
    for(let i=0;i<p.count;i++){const u=p.getX(i)+.5,v=.5-p.getY(i),[x,y,z,down=v]=at(u,v);p.setXYZ(i,x,y,z);uv.setXY(i,u*wide,down*tall)}
    if(flat){const cut=g.toNonIndexed();g.dispose();g=cut}
    g.computeVertexNormals()
    return g
  }
  // A closed one round rings of [place, half width, half depth]. A power of 2 makes an
  // ellipse of them, and 7 a box with round corners.
  const loft=(rings,sides,power,fold=()=>1,how)=>skin((u,v)=>{
    const j=Math.round(v*(rings.length-1)),[y,a,b]=rings[j],t=(u-.25)*PI*2,k=fold(t,y),to=x=>k*Math.sign(x)*Math.abs(x)**(2/power)
    return [a*to(Math.cos(t)),y,b*to(Math.sin(t)),y]
  },sides,rings.length-1,{wide:.75,tall:.53,...how})
  const pose=(x,y,z,a=0,b=0,c=0)=>new T.Matrix4().makeRotationFromEuler(new T.Euler(a,b,c,'YXZ')).setPosition(x,y,z)
  // Stout cloth round something hard: a tile of long folds that bend and gather, as
  // slopes. Its corner is flat, and everything smooth looks at that corner.
  const linen=(()=>{
    const {sin,abs}=Math,many=48,high=Float32Array.from({length:many*many},(_,k)=>{
      const u=k%many/many*2*PI,v=(k/many|0)/many*2*PI,w=sin(u+v)+.7*sin(2*u-v+1),a=sin(2*u+v+1.7*w),b=sin(u-3*v+1.7*a+2)
      return .8*a+.6*b-.7*abs(sin(2*u-1.5*v+w+1.1*b))-.25*abs(sin(5*u+3.5*v+2*a))
    }),at=(i,j)=>high[(j+many)%many*many+(i+many)%many]*.255
    const map=paint(T,many,many,(u,v)=>{
      const i=u*many|0,j=v*many|0,x=at(i+1,j)-at(i-1,j),y=at(i,j+1)-at(i,j-1),l=.5/Math.sqrt(x*x+y*y+1)
      return i%(many-1)||j%(many-1)?[.5-x*l,.5-y*l,.5+l]:[.5,.5,1]
    },{colour:false})
    map.repeat.set(4,4)
    return map
  })()
  // Cloth, tape and paint. Dust settles on all of it: see coat() in tools.js.
  const stuff=(floor,o,normalMap=linen,creased=1,side=T.FrontSide)=>coat(kit,{floor,dust:.5,top:.17,...o},{vertexColors:true,side,roughness:.75,normalMap,normalScale:new T.Vector2(creased,creased)})
  const mesh=(h,material)=>{const m=new T.Mesh(h.take(),material);group.add(m);return m}
  // The ground round a place as one slanting plane.
  const plane=(x,z,l)=>{const o=height(x,z),a=(height(x+l,z)-height(x-l,z))/(2*l),b=(height(x,z+l)-height(x,z-l))/(2*l);return (u,v)=>o+(u-x)*a+(v-z)*b}
  const group=new T.Group(),torn=new T.Group(),porch=eagle(T)
  group.name='Left behind';group.visible=torn.visible=false;standing.add(group)

  // --- What was thrown out ---
  const h=heap(T),put=(g,m,k)=>h.add(g.applyMatrix4(m),k),both=(h,g,k)=>{h.add(g,k,{keep:true});h.add(g,k,{flip:true})}
  const strap=(m,points,to=[.042,0,0])=>{const c=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));both(h,skin((u,v)=>c.getPoint(v).toArray().map((x,i)=>x+(u-.5)*to[i]),1,n(6,10),{wide:0,tall:0}).applyMatrix4(m),WEB)}
  {
    // The one piece that stayed on the porch hangs over its end.
    const crease=folds(5,{size:.07,depth:.014})
    both(h,skin((u,v)=>{const b=Math.max(0,v-.6)/.4,f=crease(u*.2,v*.4),out=2.5+Math.min(v,.6)*.5;return [-.13+(u-.5)*(.19-.05*v)+.03*Math.sin(v*5),3.302-(out-1.846)*.2246+.02+f-.17*b**1.3,out+.024*Math.sin(b*2)+f*b]},n(4,6),n(6,9),{wide:.2,tall:.4}).applyMatrix4(porch),CLOTH)
  }
  const rag=h.size()
  put(loft(PACKET,n(12,20),5,undefined,{wide:.25,tall:1}),pose(THINGS.packet[0],height(...THINGS.packet)+.02,THINGS.packet[1],-PI/2+.05,.9,0),CLOTH)
  // The middle of each bundle of hoses in the frame of its backpack, how wide, how high.
  const packet=h.size(),loops=[]
  await next()
  // A hose ends in a coupling: blue where oxygen went into the suit, red where it came out.
  const hose=(points,k)=>{
    const [a,b]=points.slice(-2),d=b.map((v,i)=>v-a[i]),l=Math.hypot(...d),on=f=>b.map((v,i)=>v+d[i]/l*f),sides=n(6,9,12)
    h.cord(points,.0185,n(8,14,18),n(5,7,8),HOSE);h.rod(on(-.012),on(.016),.025,{sides},STEEL);h.rod(on(.016),on(.040),.028,{sides},k)
  }
  {
    // One lies on its back and shows the side that he carried against his own.
    const [x,z]=THINGS.pack,m=pose(x,height(x,z)+.135,z,PI/2+.05,.5,0).multiply(pose(0,-.33,0));loops.push([m,.12,-.24,.05,.17,.12],[m,-.2,-.26,.05,.15,.12],[m,-.42,-.23,.1,.06,.06])
    const body=()=>loft(PACK,n(20,32,36),7,(t,y)=>1+.005*Math.sin(5*t+y*14))
    put(body(),m,WHITE);h.at(m);h.box(.30,.20,.012,0,.42,-.152,WEB)
    hose([[.17,.13,-.135],[.20,.05,-.20],[.23,-.09,-.13],[.25,-.21,.05],[.16,-.36,.125],[.02,-.40,.128]],DEEP);hose([[-.17,.13,-.135],[-.20,.04,-.21],[-.19,-.10,-.10],[-.23,-.22,.08],[-.36,-.28,.125],[-.47,-.20,.125]],RED)
    strap(m,[[-.12,.64,-.140],[-.15,.60,-.20],[-.17,.42,-.215],[-.15,.22,-.17],[-.19,.10,-.146]]);strap(m,[[.12,.64,-.140],[.10,.61,-.19],[.07,.46,-.20],[.05,.30,-.165],[.13,.15,-.147]])
    // The other one fell on its side. On its back are pads of brown tape, five rows of two.
    const [a,b]=THINGS.second,o=pose(a,height(a,b)+.235,b,0,-2.3,0).multiply(pose(0,0,0,0,0,-PI/2-.09)).multiply(pose(0,-.33,0));loops.push([o,.1,.18,-.32,.13,.25],[o,.2,-.2,-.12,.12,.1])
    await next();put(body(),o,WHITE);h.at(o)
    for(let i=0;i<5;i++)for(const c of [-.085,.140])h.box(.108,.024,.004,c+(i%2)*.012,.625-i*.079,.150,TAPE)
    hose([[-.10,.10,-.135],[-.09,.02,-.24],[.06,-.02,-.34],[.20,.08,-.42],[.228,.24,-.44],[.225,.38,-.37]],RED);hose([[.12,.10,-.135],[.14,-.02,-.22],[.20,-.16,-.22],[.226,-.27,-.10],[.225,-.30,.06]],DEEP)
    strap(o,[[-.1,.62,-.14],[-.06,.55,-.26],[.10,.45,-.33],[.215,.52,-.36],[.232,.66,-.31]],[0,.042,0]);h.at()
  }
  {
    // Boots push at the sack from inside, so its skin is drawn into flat faces between
    // blunt ridges. It is slack, and lies flat on the ground.
    await next()
    const [x,z]=THINGS.bag,sides=Array.from({length:16},(_,i)=>{const y=1-2*(i+.5)/16,a=i*2.4+roll(),r=Math.sqrt(1-y*y);return [r*Math.cos(a),y,r*Math.sin(a),.86+.24*roll()]})
    const crease=folds(8,{size:.13,depth:.08}),push=(a,b,c)=>sides.reduce((s,[x,y,z,d])=>s+Math.max(0,(a*x+b*y+c*z)/d)**16,0)**(-1/16),g=loft(SACK,n(22,40,44),2.2,(t,y)=>{
      const f=clamp(y/.42,-1,.8),r=Math.sqrt(1-f*f);return mix(push(r*Math.cos(t),f,r*Math.sin(t))+crease(.26*Math.cos(t),y+.2*Math.sin(t)),1,smooth(.2,.32,y))*(1+.2*smooth(.12,.34,y)*Math.sin(9*t+2*Math.sin(2*t)))
    }),p=g.attributes.position
    for(let i=0;i<p.count;i++)p.setZ(i,Math.max(-.115-.01*Math.sin(p.getX(i)*9),p.getZ(i)))
    g.computeVertexNormals();put(g,pose(x,height(x,z)+.10,z,-PI/2,-1.1,0),CLOTH)
  }
  {
    // A grey can with gold tape round both ends and white straps on one.
    const [x,z]=THINGS.filter,m=pose(x,height(x,z)+.088,z,PI/2-.03,.75,0),sides=n(12,22,28);h.at(m)
    h.rod([0,-.143,0],[0,.143,0],.0925,{sides},GREY);for(const y of [-.144,.113])h.rod([0,y,0],[0,y+.031,0],.0945,{sides},GOLD)
    h.at();strap(m,[[-.075,.146,0],[-.04,.175,.01],[.03,.18,-.008],[.075,.146,0]],[0,0,.03])
  }
  await next()
  const thrown=h.size(),things=mesh(h,stuff(height(...THINGS.pack)+.08,{back:.008}))

  // --- What fell when Eagle left ---
  // Something straight, laid over the ground. It is lifted until nothing pierces it.
  // Its shadow is too thin for the shadow map: see strips() in flag.js.
  const line=[],sticks=heap(T),rod=(a,b,low,high,parts)=>{
    const p=k=>[mix(a[0],b[0],k),mix(height(...a)+low,height(...b)+high,k)+up,mix(a[1],b[1],k)];let up=0,last=0
    up=Math.max(0,...Array.from({length:9},(_,i)=>{const [x,y,z]=p(i/8);return height(x,z)+.017-y}))
    for(const [k,r,colour] of parts){sticks.rod(p(last),p(k),r,{sides:n(6,10)},colour);last=k}
    line.push({points:dots(new T.Vector3(...p(0)),new T.Vector3(...p(1)),n(8,24)),r:parts[0][1]})
    return p
  }
  const tip=far(STAFF,OUT,1.475),top=far(FOOT,AWAY,POLE)
  // The staff of the solar wind sheet has a red clip near its top.
  rod(STAFF,tip,.02,.02,[[.93,.0165,[.63,.60,.50]],[.965,.024,[.42,.022,.034]],[1,.0145,[.63,.60,.50]]])
  rod(FOOT,top,.02,.05,[[.09,.0125,[.30,.24,.18]],[.573,.0125,[.655,.44,.283]],[1,.0108,[.55,.44,.33]]])
  const bar=rod(top,far(top,ACROSS,ROD),.05,.05,[[1,.0085,[.55,.44,.33]]])
  const rods=mesh(sticks,stuff(height(...FOOT),{dust:.3,top:.04})),thin=strips(kit,line),light=new T.Vector3()
  rods.userData.clear=true;rods.visible=thin.mesh.visible=false
  await next()
  // The deck on which the upper half stood. From orbit it is more than five times as
  // bright as the ground, so it cannot be a sooty plate. How it is torn is a guess.
  const f=heap(T),TOP=3.277,D=2.112,edge=t=>{const c=Math.abs(Math.cos(t)),s=Math.abs(Math.sin(t));return Math.min(D/Math.max(c,s),(D+.704)/(c+s))},bump=folds(31,{size:.34,depth:.05})
  f.add(skin((u,v)=>{
    u=u*2-1;v=1-v*2;const m=Math.max(Math.abs(u),Math.abs(v)),k=m?.99*edge(Math.atan2(v,u))*m/Math.hypot(u,v):0,x=u*k,z=-v*k
    return [x,TOP+.02+Math.max(0,bump(x,z)+.03)*(m>.99?.3:1),z]
  },n(7,12),n(7,12),{wide:2,tall:2}).applyMatrix4(porch),[.52,.51,.49])
  const bare=f.size()
  await next()
  // The place of the cloth s of its width from the pole and v of its height from the
  // rod. Between the knots it bends softly. Its hem goes round the rod, and its middle
  // keeps off the ground, which is drawn rougher than height() knows.
  const under=plane(...LEFT.flag,.7),lumps=(kit.stones?.within(...LEFT.flag,()=>1.3,.02)??[]).map(s=>[s.x,s.z,s.d*s.d*.6,kit.stones.top(s)-height(s.x,s.z)])
  const least=(x,z,inner)=>height(x,z)+.017+.03*smooth(.02,.2,inner)+Math.max(0,...lumps.map(([a,b,d,up])=>up*Math.exp(-((x-a)**2+(z-b)**2)/d)))
  const four=f=>[((2-f)*f-1)*f/2,((3*f-5)*f*f+2)/2,((4-3*f)*f+1)*f/2,(f-1)*f*f/2]
  const cloth=(s,v)=>{
    const i=Math.min(29,s*30|0),j=Math.min(17,v*18|0),p=four(s*30-i),q=four(v*18-j),[along,up,across]=RANGE.map(([a,b],c)=>{
      let sum=0
      for(let m=0;m<4;m++)for(let l=0;l<4;l++){const k=LIES.charCodeAt((c*19+clamp(j+m-1,0,18))*31+clamp(i+l-1,0,30))-40;sum+=p[l]*q[m]*(k-(k>52?1:0))}
      return a+(b-a)*sum/84
    }),[x,z]=far(far(FOOT,AWAY,POLE-v*TALL+along),ACROSS,s*ROD+across)
    return [x,mix(bar(clamp(s+across/ROD,0,1))[1]+.01,Math.max(under(x,z)+up+.004,least(x,z,Math.min(s*ROD,(1-s)*ROD,v*TALL,(1-v)*TALL))),smooth(0,.17,v)),z]
  }
  {
    const nu=n(20,30),nv=n(13,26),knots=[]
    for(let j=0;j<=nv;j++){for(let i=0;i<=nu;i++)knots.push(cloth(1-i/nu,j/nv));if(j%7===6)await next()}
    const whole=skin((u,v)=>knots[Math.round(v*nv)*(nu+1)+Math.round(u*nu)],nu,nv,{wide:1.5,tall:.9}),g=whole.toNonIndexed(),{position:{count},uv}=g.attributes,c=new Float32Array(count*3)
    for(let i=0;i<count;i+=3){
      const s=1-(uv.getX(i)+uv.getX(i+1)+uv.getX(i+2))/4.5,v=(uv.getY(i)+uv.getY(i+1)+uv.getY(i+2))/2.7
      for(let j=0;j<9;j++)c[i*3+j]=(s<.4&&v<7/13?BLUE:STRIPES[(v*13|0)%2])[j%3]
    }
    g.setAttribute('color',new T.BufferAttribute(c,3));whole.dispose();f.add(g,null);await next()
    for(let i=0;i<99&&!low;i+=2){
      const star=new T.CircleGeometry(1,10),p=star.attributes.position,s=.4*(i%11+1)/12,v=7/13*((i/11|0)+1)/10
      for(let j=0;j<p.count;j++){const r=!j?0:j%2?.0282:.011,t=j*PI/5,[x,y,z]=cloth(s+Math.sin(t)*r/1.524,v-Math.cos(t)*r/TALL);p.setXYZ(j,x,y+.003,z)}
      star.computeVertexNormals();f.add(star,STRIPES[1],{flip:star.attributes.normal.getY(0)<0})
    }
  }
  const flag=mesh(f,stuff(height(...LEFT.flag),{dust:.3,top:.08,back:.05},loan.film,.3,T.DoubleSide)),{color}=flag.geometry.attributes,own=color.array.slice(),first=flag.geometry.index.array[bare]*3
  // The Sun takes the colours out of nylon, and nobody knows how fast it did.
  await next()
  let faded=0
  function fade(k){
    if(k===faded)return
    faded=k;for(let i=first;i<own.length;i++)color.array[i]=mix(own[i],PALE[i%3],k)
    color.needsUpdate=true
  }

  // --- Torn film ---
  // Amber on one side and bright metal on the other, as the film of the blankets was.
  const foil=createFoils(kit),amber=foil('kapton_amber'),silver=foil('foil_silver'),film=gather(T)
  const sheet=(on,nu,nv,wide,tall,matrix)=>{const how={wide,tall,flat:true},turn=roll()<.5;film.add(skin(on,nu,nv,how),turn?amber:silver,matrix);film.add(skin((u,v)=>on(1-u,v),nu,nv,how),turn?silver:amber,matrix)}
  // Nothing lies in the way, on the instruments or on the things above.
  const KEEP=[[-4.6,.7,1.9],[-5.6,2,2.1],[-3,-4,2.6],[-3.5,-1.8,1.5],[...LEFT.flag,1.5],[...FOOT,.7],[...far(STAFF,OUT,.7),1.1],[...spot(PLACES.sheet),.6],[...spot(PLACES.seismometer),1.7],[...spot(PLACES.reflector),1.2],[...spot(PLACES.television),1.2],[...spot(PLACES.strip),1.2]],large=[]
  for(let made=0,i=0,most=n(56,104);made<most&&i<999;i++){
    const big=made%13===4,r=big?7+(made<56?17:30)*roll():made%6===5?30+95*roll():5.2+26*roll()**1.35,a=roll()*PI*2,x=Math.cos(a)*r,z=Math.sin(a)*r,size=big?.6+.6*roll():.07+.30*roll()**1.8
    if(r<5.2+size/2||KEEP.some(([a,b,l])=>Math.hypot(x-a,z-b)<l+size/2))continue
    ++made
    const wide=size*(.7+.7*roll()),tall=size*(.6+.6*roll()),turn=roll()*7,c=Math.cos(turn),s=Math.sin(turn),bend=folds(made+40,{size:size*.45,depth:size*.13}),curl=[roll()-.35,roll()-.35].map(v=>v*size*2.2),p=[roll()*7,roll()*7],under=plane(x,z,size/2)
    sheet((u,v)=>{
      u-=.5;v-=.5
      const t=Math.atan2(v,u),k=1+.22*Math.sin(2*t+p[0])+.2*Math.sin(3*t+p[1]),a=u*wide*k,b=v*tall*k,X=x+a*c-b*s,Z=z+a*s+b*c
      return [X,under(X,Z)+.016+Math.max(0,bend(a,b)+size*.09+curl[0]*u*Math.abs(u)+curl[1]*v*v),Z]
    },big?n(4,6):r>30?2:n(2,3),big?n(4,5):r>30?2:n(2,3),wide,tall)
    if(big&&made<56)large.push([x,height(x,z)+size*.12,z,size])
    if(made%16===0)await next()
  }
  await next()
  // Shreds round the edge of the deck.
  for(let i=0,m=n(20,38);i<m;i++){
    const t=(i+roll())/m*PI*2,r=edge(t),x=Math.cos(t)*r,z=Math.sin(t)*r,a=Math.abs(x),b=Math.abs(z)
    if(z>1.8&&a<.62)continue // the porch
    // The way out from the edge here. Some shreds stand and some hang down the side.
    const [ox,oz]=a>=D-.01?[Math.sign(x),0]:b>=D-.01?[0,Math.sign(z)]:[Math.sign(x)*Math.SQRT1_2,Math.sign(z)*Math.SQRT1_2]
    const big=i%3===1,hang=roll()<.5,wide=(big?.26:.12)+.32*roll(),tall=hang?-(big?.4+.5*roll():.1+.2*roll()):big?.3+.35*roll():.08+.2*roll(),lean=hang?.06+.08*roll():(roll()-.4)*tall*1.3,bend=folds(i+90,{size:.1,depth:.03}),slant=(roll()-.5)*wide
    const rip=Array.from({length:5},()=>.3+.7*roll()) // how far up each part of it was torn off
    sheet((u,v)=>{const l=v*rip[Math.round(u*4)],a=(u-.5)*wide*(1-.35*v)+slant*l,o=-.03+(hang?.045*smooth(0,.3,l):0)+lean*l*l+bend(u*wide,l*tall)*(v?1:.2);return [x-oz*a+ox*o,TOP+.02+tall*l*(1-.2*l),z+ox*a+oz*o]},big?n(2,4):n(2,3),big?n(3,5):n(2,3),wide,Math.abs(tall),porch)
  }
  await next()
  film.build(torn);group.add(torn)
  await next()

  // --- What somebody would bump into, and what they read ---
  const long=(p,turn,l,r,top)=>({from:far(p,[Math.sin(turn),Math.cos(turn)],-l),to:far(p,[Math.sin(turn),Math.cos(turn)],l),r,top}),post=([x,z],r,top)=>({x,z,r,top})
  // The packet is four centimetres high. One steps over it.
  const lying=[long(THINGS.pack,.5,.12,.24,.3),long(THINGS.second,PI/2-2.3,.15,.17,.5),post(THINGS.bag,.27,.28),post(THINGS.filter,.12,.19),
    ...loops.map(([m,x,y,z,r,top])=>{const p=new T.Vector3(x,y,z).applyMatrix4(m);return post([p.x,p.z],r,top)})]
  // The pole and the staff are as thin as a finger, so boots go over them.
  const fallen=[{from:far(LEFT.flag,ACROSS,-.3),to:far(LEFT.flag,ACROSS,.3),r:.4,top:.19}]
  const on=(...p)=>new T.Vector3(...p).applyMatrix4(porch),rest=(id,p,r,name,line,source,from,until)=>({id,x:p.x,y:p.y,z:p.z,r,name,line,source,kind:'reconstructed',from,until}),mark=(id,[x,z],up,...more)=>rest(id,{x,y:height(x,z)+up,z},...more)
  const spots=[
    mark('packet',THINGS.packet,.02,.13,'The small packet','In it are a disc with messages from 73 countries, a gold olive branch, and keepsakes for five who died.','Lunar Surface Journal, EASEP Deployment and Closeout. Its size and place are a guess: '+JOURNAL+'a11/a11.clsout.html',DROPPED),
    mark('backpack',THINGS.pack,.2,.35,'A backpack','It gave air, water and radio for the walk. Then it went out of the hatch, to save weight.','Houston, 114:18:31'+RADIO+'424. Where it lies is a guess: '+TAPE_PDF,THROWN),
    mark('backpack-second',THINGS.second,.3,.35,'The other backpack','The seismometer felt each of them fall. “You can’t get away with anything anymore, can you?” said Armstrong.','The radio, 114:18:47'+RADIO+'424. Where it lies is a guess: '+TAPE_PDF,THROWN),
    mark('overshoes',THINGS.bag,.15,.35,'The bag with the boots','The overshoes that made the prints were thrown out in a bag. They never went home.','NASA, 50 Years Ago: One Small Step, One Giant Leap. Shape and place are a guess: https://www.nasa.gov/history/50-years-ago-one-small-step-one-giant-leap/',THROWN),
    mark('air-filter',THINGS.filter,.1,.2,'A used air filter','It cleaned the cabin’s air. Aldrin told Houston that it lies in front of this leg.','Aldrin, 123:31:52'+RADIO+'455. Its exact place is a guess: '+TAPE_PDF,THROWN),
    rest('porch-piece',on(-.13,3.05,2.8),.22,'What stayed on the porch','One small piece of a stowage bag did not make it over the edge.','Armstrong, debriefing of 1969, in the Lunar Surface Journal, Trying to Rest: '+JOURNAL+'a11/a11.posteva.html',THROWN,LIFTOFF),
    mark('flag-fallen',LEFT.flag,.08,.6,'The flag, fallen','Buzz Aldrin looked up long enough to see it fall. How it lies here was calculated. Nobody has seen it.','Aldrin, Return to Earth, 1973, quoted in Six Flags on the Moon: '+JOURNAL+'ApolloFlags-Condition.html',LIFTOFF,LIFTOFF+YEAR),
    mark('flag-today',LEFT.flag,.08,.6,'The flag today','It fell when Eagle left. Nobody knows what colour it has now, so the museum’s pale cloth is a guess.','Paul Spudis, Faded Flags on the Moon, 2011, expects it to be white: https://www.smithsonianmag.com/air-space-magazine/faded-flags-on-the-moon-32929921/',LIFTOFF+YEAR),
    mark('bare-staff-fallen',far(STAFF,OUT,.7),.03,.3,'The bare staff','It stood closer to Eagle than the flag did. Whether it still stands, nobody knows.','No word about it was found. It lies here because the flag behind it fell: '+JOURNAL+'ApolloFlags-Condition.html',LIFTOFF),
    ...large.map(([x,y,z,size])=>rest('torn-film',{x,y,z},size*.6,'Torn film','Armstrong saw pieces of the lander fly out “in all directions, usually for great distances”.','Armstrong, 137:18:02'+RADIO+'514. Each piece is a guess: '+TAPE_PDF,LIFTOFF)),
    rest('deck',on(0,TOP+.1,1.2),1.1,'Where the upper half stood','From orbit this deck is more than five times as bright as the ground. Its shreds are a guess.','Lunar Reconnaissance Orbiter Camera team, High Noon at Tranquility Base: https://lroc.im-ldi.com/images/65',LIFTOFF)
  ]
  // What there is: nothing, the packet, what was thrown out, and what the start left.
  let now=0
  return {
    group,spots,
    get solid(){return now<2?[]:now<3?lying:[...lying,...fallen]},
    time(t,before){
      const next=t<DROPPED?0:t<THROWN?1:t<LIFTOFF?2:3
      if(next===3)fade(Math.round(.7*(1-Math.exp((LIFTOFF-t)/(8*YEAR)))*25)/25)
      // Each backpack weighed 38 kilograms at home and struck the ground at three metres
      // a second. While the clock runs, the seismometer feels both.
      if(now===1&&next===2&&t-before<3)for(const [x,z] of [THINGS.pack,THINGS.second])kit.part?.('seismometer')?.feel?.(x,z,38*3.2/160)
      if(next===3&&light.distanceTo(sun.direction)>1e-3){light.copy(sun.direction);thin.lay()}
      if(next===now)return
      now=next;group.visible=now>0;flag.visible=torn.visible=rods.visible=thin.mesh.visible=now===3
      const from=now===2?0:rag;things.geometry.setDrawRange(from,(now<2?packet:thrown)-from);sun.touch()
    },
    dispose(){standing.remove(group);thin.dispose();group.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});linen.dispose();loan.back()}
  }
}
