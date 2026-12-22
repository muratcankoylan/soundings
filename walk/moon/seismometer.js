// The Passive Seismic Experiment Package. Four seismometers stand in a drum
// wrapped in copper-coloured film. The base below it holds the radio, two wings
// of solar cells feed it, and a tube aims at the Earth.
//
// Measured for this file on AS11-40-5948 to 5953, seven solved cameras in all,
// against the lander's known corners. Lengths near the drum are good to about
// one centimetre. Two things confirm the scale: 420 cells of two centimetres
// fill each panel, and the tiles on the base come out at an inch and a gap.
// Published: four sensors, 21 days of work, in the 1969 science report,
// https://an.rsl.wustl.edu/apollo/data/a11/stationLM/pse/docs/pse_psr.pdf.
// Six panels of 420 cells and 30 to 46 watts, in the crew handbook,
// https://www.nasa.gov/wp-content/uploads/static/history/alsj/a11/a11EASEPHandbkCrew.pdf.
// Two heaters of 15 watts, plutonium-238:
// https://world-nuclear-news.org/Articles/Nuclears-small-role-in-humanitys-biggest-adventu.
import {sheet,folds} from './shapes.js'
import {parse,clamp,smooth,dice} from './frame.js'
import {coat,paint,heap,lay,borrow,strip,stout} from './tools.js'

// Metres east and south of the lander's middle. The orbiter saw it at x .3,
// z 28.5, and the photographs of the walk say x .05, z 28.15. The 16.8 m of the
// 1969 report fits neither.
// https://lroc.im-ldi.com/data/support/downloads/2016_LROC_Coordinates_of_Human_Features.pdf
export const PLACE={x:.2,z:28.3,error:.5}
// Mission time, as heard on the radio and seen from frame to frame.
export const TIMES={
  down:parse('111:01:00'), // trouble with the level is heard at 111:02, error 1 min
  west:parse('111:05:40'), // open in 5947, still shut in 5946, error 40 s
  east:parse('111:06:20')  // "deployed automatically" is heard at 111:06:34
}
const COPPER=[.76,.30,.185],DEEP=[.60,.19,.105],SILVER=[.80,.80,.79],WHITE=[.68,.68,.65],BLACK=[.018,.018,.02],DARK=[.07,.05,.045],BACK=[.66,.61,.56],RED=[.55,.07,.05],ORANGE=[.62,.17,.05],STAR=[.125,.150,.210]
// Copper film that is crumpled gives back light on all sides, like paint.
const CRUMPLED=[.72,.28,.15],TAPE=[.44,.06,.04]
// Where the Sun stood in 5953: 89 degrees and 14.6 up.
const THEN=[.967,.252,-.022]

export function create(kit){
  const {T,ground,standing,sun,quality,reduced}=kit,fine=quality!=='low'
  const n=(low,medium,high)=>quality==='high'?high:quality==='medium'?medium:low
  const {x:X,z:Z}=PLACE,floor=[[0,0],[.24,.28],[-.24,.28],[.24,-.22],[-.24,-.22]].reduce((s,[x,z])=>s+ground.height(X+x,Z+z)/5,0)-.012
  const group=new T.Group();group.name='seismometer';group.position.set(X,floor,Z);group.visible=false;standing.add(group)

  const loan=borrow(T),{film,holes}=loan
  // One solar cell or one mirror tile, with the pale seam round it.
  const cell=paint(T,32,32,(u,v)=>{
    const seam=Math.min(u,1-u,v,1-v)<.032?.13:0
    return [.010+seam,.0105+seam,.0145+seam*.97]
  })
  const low=new T.Vector3(.036,.243,.011),high=new T.Vector3(.046,.481,-.001),R=.1445
  const near={floor,dust:.62,top:.20,deck:[X+.025,floor+.124,Z+.018],half:[.265,.255],drum:[X+.041,Z+.005,R,floor+low.y,floor+high.y]}
  const painted=coat(kit,near,{vertexColors:true,roughness:.6,map:holes,alphaTest:.5})
  // Every triangle a little lighter or darker, as in film that was crumpled small.
  const mottled=(s,c,seed)=>{
    const roll=dice(seed),a=new Float32Array(s.attributes.position.count*3)
    for(let i=0;i<a.length;i+=9){const k=.10+1.25*roll()**2;for(let j=0;j<9;j++)a[i+j]=c[j%3]*k}
    s.setAttribute('color',new T.BufferAttribute(a,3));return s
  }
  const mirror=coat(kit,{...near,dust:.4},{vertexColors:true,metalness:1,roughness:.1,normalMap:film,normalScale:new T.Vector2(.14,.14)})
  const glass=coat(kit,{...near,dust:.25,top:.16,mirror:true},{vertexColors:true,map:cell,roughness:.13})
  const plain=new T.MeshBasicMaterial({vertexColors:true})

  // Local metres: x east, y up from the ground, z south.
  const workshop=(metal=mirror)=>{
    const paint=heap(T),plain=heap(T),tiles=heap(T),thin=heap(T),round=n(5,8,12)
    return {
      at(m){paint.at(m);plain.at(m);thin.at(m)},
      box:(w,h,d,x,y,z,c=WHITE)=>paint.box(w,h,d,x,y,z,c),rod:(a,b,r,o,c=WHITE)=>paint.rod(a,b,r,o,c),ball:(x,y,z,r,c=WHITE)=>paint.ball(x,y,z,r,c,round),
      dot:(p,d,r,c)=>paint.disc(p,d,r,n(5,7,10),c),pipe:(a,b,r,o,c)=>paint.pipe(a,b,r,o,c),
      mbox:(w,h,d,x,y,z,c=COPPER)=>plain.box(w,h,d,x,y,z,c),mrod:(a,b,r,o,c=COPPER)=>plain.rod(a,b,r,o,c),mball:(x,y,z,r,c=COPPER)=>plain.ball(x,y,z,r,c,round),
      // Rods and wires thinner than a dot of the shadow map let the Sun through.
      cord:paint.cord,line:(a,b,r,o,c=WHITE)=>thin.rod(a,b,r,o,c),wire:(points,r,c)=>thin.cord(points,r,n(4,10,18),n(3,4,6),c),
      // Finished shapes. Shiny ones are smooth, foil has the creases of the film.
      white:(s,c=WHITE)=>paint.add(s,c,{spot:true}),slot:(s,c=WHITE)=>paint.add(s,c),
      shiny:(s,c=COPPER)=>plain.add(s,c,{spot:true}),foil:(s,c=COPPER)=>plain.add(s,c),
      leaf:(s,c=CRUMPLED)=>{paint.add(s,c,{spot:true,keep:true});paint.add(s,c,{spot:true,flip:true})},
      cells:(s,k=1)=>tiles.add(s,[k,k,k]),
      build(to){lay(T,to,paint,painted);lay(T,to,plain,metal);lay(T,to,tiles,glass);lay(T,to,thin,painted,{clear:true})}
    }
  }

  // --- The body ---
  const {at:frame,box,rod,ball,dot,pipe,mbox,mrod,mball,line,wire,white,slot,shiny,foil,leaf,cells,build}=workshop()
  // The base: black sides, and mirror tiles an inch wide on top, so that it stays
  // cool by day. The seams were read off 5953, unrolled into a plan.
  box(.53,.046,.509,.025,.0995,.0185,BLACK)
  {
    const s=new T.PlaneGeometry(.526,.505).rotateX(-Math.PI/2).translate(.025,.1238,.0185),{uv,position:p}=s.attributes
    for(let i=0;i<uv.count;i++)uv.setXY(i,(p.getX(i)+.1057)/.0277,(p.getZ(i)-.2183)/.0277)
    cells(s)
  }
  if(fine)for(let i=0;i<3;i++)dot([-.036+.009*i,.084,.2738],[0,0,1],.0022,WHITE)
  // White beams round the edge, lower than the black sides and set in from the
  // corners.
  for(const [w,d,x,z] of [[.383,.012,.0035,.281],[.372,.012,.01,-.243],[.012,.30,-.241,.03],[.012,.30,.290,.02]]){
    box(w,.070,d,x,.035,z);box(w+.004,.005,d+.012,x,.0725,z,[.62,.62,.60])
  }
  box(.075,.045,.010,.248,.012,.262,[.55,.55,.53])
  // Four posts, each with a lever on top. The one behind the drum shows only the
  // tip of its lever in 5953, and the two western ones are taken to be alike.
  for(const [x,z,s,o=0] of [[-.236,.262,-1],[.2765,.290,1],[-.244,-.205,-1],[.257,-.215,1,.019]]){
    const k=z>0?-1:1
    rod([x,.030,z],[x,.183,z],.0190,{sides:n(6,14,22)});if(fine)rod([x,.183,z],[x,.1845,z],.0150,{sides:14},DARK)
    if(fine)box(.076,.012,.062,x-s*.008,.062,z+.020,[.50,.50,.48]);box(.012,.040,.022,x+.003,.200,z,[.72,.72,.70])
    if(fine){box(.040,.007,.010,x+o+s*.026,.197,z+.012,[.70,.70,.68]);box(.036,.007,.010,x+o+s*.026,.170,z+.012,[.62,.62,.60]);mrod([x-.022,.196,z-.012],[x+.026,.196,z-.012],.0042,{sides:n(4,6,10)},SILVER)}
    if(s<0){box(.052,.044,.007,x-.012,.180,z+k*.05,[.70,.70,.68]);box(.007,.060,.095,x-.018,.165,z+k*.045,[.70,.70,.68])}
  }
  // On the east side the wing's two arms start at bulky white hinges.
  for(const z of [-.167,.170]){
    box(.046,.052,.050,.368,.222,z,[.70,.70,.68]);box(.060,.054,.042,.375,.169,z,[.64,.64,.62]);box(.034,.046,.030,.389,.122,z,[.66,.66,.64])
    box(.076,.052,.003,.427,.172,z+.024,[.34,.35,.33])
    if(fine){
      box(.082,.010,.009,.430,.146,z+.026,[.68,.68,.66]);if(z>0)box(.050,.030,.030,.318,.110,z,[.40,.40,.39]);box(.010,.020,.016,.351,.255,z-.012,[.72,.72,.70])
      rod([.402,.172,z+.018],[.402,.172,z+.034],.0170,{sides:16},[.70,.70,.68]);rod([.402,.172,z+.034],[.402,.172,z+.036],.0040,{sides:8},DARK)
    }
  }
  // Two white channels stick out toward the south. The floor has a window near
  // the root, a dark rod across it and one round hole.
  for(const [x,y,z,turn] of [[-.176,.183,.250,.055],[.306,.186,.282,.14]]){
    const m=new T.Matrix4().makeRotationFromEuler(new T.Euler(.05,turn,0)).setPosition(x,y,z),c=[.76,.76,.74]
    frame(m)
    for(const k of [-1,1]){
      box(.0032,.034,.215,k*.034,.002,.108,c);box(.0032,.026,.180,k*.032,-.002,.300,c)
      if(fine){box(.006,.040,.022,k*.034,.004,.010,c);box(.0045,.014,.034,k*.034,-.002,.196,DARK);box(.017,.003,.110,k*.026,-.0125,.120,c)}
    }
    box(.066,.003,.050,0,-.0125,.025,c);box(.066,.003,.120,0,-.0125,.330,c);rod([-.034,.004,.190],[.034,.004,.190],.0034,{sides:n(4,6,8)},DARK)
    frame()
    slot(strip(T,[0,-.0125,.180],[0,-.0125,.270],[1,0,0],.066,{step:.09}).applyMatrix4(m),[.70,.70,.68])
  }
  // The box under the drum, turned by seven degrees. Its film hangs tight and
  // flares out at the foot. On the south side flat folds run out from the upper
  // eastern corner. A tracer chose how deep each one is: seen from the camera of
  // 5953 three of them mirror the lit ground and the others shade or black sky.
  {
    const c=Math.cos(.128),q=Math.sin(.128),at=(u,v,y)=>[.038+u*c-v*q,y,.005+u*q+v*c]
    const a=[[-.156,.179],[.190,.179],[.200,-.179],[-.156,-.179]].map(([u,v])=>at(u,v,.124)),b=[[-.156,.148],[.156,.148],[.156,-.148],[-.156,-.148]].map(([u,v])=>at(u,v,.236))
    const m=[at(-.156,.1625,.150),at(.186,.1625,.150)],out=[-.126,.166,.978],on=([u,v,d])=>[0,1,2].map(i=>(m[0][i]+(m[1][i]-m[0][i])*u)*(1-v)+(b[0][i]+(b[1][i]-b[0][i])*u)*v+out[i]*d),tip=[.985,.97,.001]
    const rim=[[0,1,0],[0,.62,.0113],[0,.20,-.004],[.14,0,.0079],[.30,0,.0066],[.42,0,.0082],[.55,0,.0095],[.70,0,.0002],[.80,0,.0109],[.91,0,.0106],[1,0,-.0001],[1,.97,0]]
    const face=(...p)=>{const s=new T.BufferGeometry();s.setAttribute('position',new T.Float32BufferAttribute(p.flat(),3));s.setAttribute('uv',new T.Float32BufferAttribute(p.flatMap(([x,y])=>[x,y]),2));s.computeVertexNormals();foil(s,DEEP)}
    for(let i=1;i<rim.length;i++){
      const [o,e,f]=[tip,rim[i-1],rim[i]].map(on);face(o,e,f)
      if(rim[i][1]>0)continue
      const [g,h]=[rim[i-1],rim[i]].map(([u])=>[0,1,2].map(i=>a[0][i]+(a[1][i]-a[0][i])*u));face(e,g,h);face(e,h,f)
    }
    for(let i=1;i<4;i++){const j=(i+1)%4;foil(sheet(T,[a[i],a[j],b[j],b[i]],{nx:n(1,3,6),ny:n(1,2,3),lift:folds(8+i,{size:.13,depth:.006})}),i===1?DEEP:COPPER)}
    frame(new T.Matrix4().makeRotationY(-.128).setPosition(.038,.2395,.005));mbox(.316,.007,.300,0,0,0,DEEP);frame()
    // Loose film at the south-west corner. The tiles below mirror it.
    const crease=folds(21,{size:.030,depth:.008}),loose=(p,c,k=n(2,9,14))=>leaf(sheet(T,p,{nx:k,ny:k,lift:(u,v)=>crease(u,v)*Math.min(1,u*60,v*60)}),c)
    loose([[-.143,.1245,.174],[-.066,.1245,.183],[-.100,.182,.158],[-.137,.222,.140]])
    leaf(sheet(T,[[-.146,.1242,.236],[-.112,.1242,.222],[-.068,.1242,.182],[-.143,.1242,.172]],{nx:1,ny:1}),[.34,.11,.055])
    leaf(sheet(T,[[.021,.1255,.188],[.085,.1255,.199],[.096,.149,.186],[.052,.139,.186]],{nx:1,ny:1}),[.80,.34,.18])
    if(fine)ball(.008,.129,.187,.0085,[.80,.82,.86])
    // Film that was crumpled small hangs beside the south-east corner.
    leaf(mottled(sheet(T,[[.143,.160,.204],[.207,.150,.217],[.225,.200,.188],[.174,.235,.173]],{nx:n(3,11,18),ny:n(3,10,16),lift:folds(41,{size:.024,depth:.011})}),[.66,.17,.10],17),null)
    // A skirt runs from the foot of the drum to that corner and past it.
    const hollow=(u,v)=>-.009*Math.sin(Math.PI*u)*Math.sin(Math.PI*v)
    shiny(sheet(T,[[.107,.2385,.163],[.199,.236,.184],[.203,.250,.118],[.128,.268,.124]],{nx:n(2,8,14),ny:n(2,8,14),facets:false,lift:hollow}),DEEP)
    shiny(sheet(T,[[.128,.268,.124],[.203,.250,.118],[.190,.284,.042],[.174,.290,.050]],{nx:n(1,5,9),ny:n(1,5,9),facets:false}),DEEP)
    wire([[.200,.240,.182],[.211,.222,.185],[.221,.192,.181],[.224,.166,.182]],.0021,[.52,.27,.21])
    // The curved film gathers sunlight into glowing lines. They are where 5953 has
    // them, and they go out when a shadow falls on the drum.
    if(fine){
      wire([[.1251,.2593,.1397],[.1326,.2525,.1509],[.1446,.2537,.1516],[.1534,.2596,.1446],[.1511,.2662,.1345],[.1435,.2698,.1278]],.0015,[-.24,-.070,-.026])
      wire([[.1204,.2557,.1441],[.1138,.2496,.1517],[.1122,.2437,.1600],[.1147,.2390,.1675]],.0017,[-.30,-.100,-.040]);wire([[.1433,.2432,.1666],[.1574,.2412,.1721],[.1690,.2424,.1726]],.0012,[-.09,-.026,-.012])
      ball(.1247,.2931,.1266,.0030,[-.90,-.42,-.18])
    }
  }
  // The drum. Its film is as smooth as a mirror. It stands in flat faces between
  // a few creases that lean, some of them drawn in and some pushed out.
  {
    const steps=n(2,4,6),tall=n(3,9,14),p=[],uv=[],index=[],c=new T.Vector3(),roll=dice(5),creases=[]
    for(let a=.22;a<6.1;a+=.28+.30*roll())creases.push([a,(roll()-.5)*.24,creases.length%2?.0015+.0035*roll():-.0045-.0065*roll(),(roll()-.5)*1.5])
    const many=creases.length,around=many*steps
    for(let j=0;j<=tall;j++){
      const v=j/tall,tight=Math.sin(Math.PI*v)**.8,line=creases.map(([a,lean,h,up])=>[a+lean*(v-.5),R-.001+tight*h*(1+up*(v-.5))])
      line.push([line[0][0]+Math.PI*2,line[0][1]]);c.lerpVectors(low,high,v)
      for(let i=0;i<=around;i++){
        const k=Math.min(i/steps|0,many-1),t=i/steps-k,[a0,r0]=line[k],[a1,r1]=line[k+1],a=a0+(a1-a0)*t,r=r0+(r1-r0)*t,f=.5*tight
        // Half way between the round wall and the straight line from crease to crease.
        const x=Math.sin(a)*r*(1-f)+(Math.sin(a0)*r0*(1-t)+Math.sin(a1)*r1*t)*f,z=Math.cos(a)*r*(1-f)+(Math.cos(a0)*r0*(1-t)+Math.cos(a1)*r1*t)*f
        p.push(c.x+x,c.y,c.z+z);uv.push(0,0)
      }
    }
    for(let j=0;j<tall;j++)for(let i=0;i<around;i++){const k=j*(around+1)+i;index.push(k,k+1,k+around+2,k,k+around+2,k+around+1)}
    const s=new T.BufferGeometry()
    s.setAttribute('position',new T.Float32BufferAttribute(p,3));s.setAttribute('uv',new T.Float32BufferAttribute(uv,2));s.setIndex(index);s.computeVertexNormals()
    const q=s.attributes.normal,m=new T.Vector3()
    for(let j=0;j<=tall;j++){const a=j*(around+1),b=a+around;m.set(q.getX(a)+q.getX(b),q.getY(a)+q.getY(b),q.getZ(a)+q.getZ(b)).normalize();q.setXYZ(a,m.x,m.y,m.z);q.setXYZ(b,m.x,m.y,m.z)}
    shiny(s)
    const hoop=(at,r,c)=>shiny(new T.TorusGeometry(R,r,n(3,4,6),n(18,40,72)).rotateX(Math.PI/2).translate(at.x,at.y,at.z),c)
    hoop(high,.0015,DEEP);if(fine)hoop(low,.0015,DEEP)
    // The seam on the south side with its row of ties.
    const seam=v=>new T.Vector3().lerpVectors(low,high,v).add(new T.Vector3(0,0,R+.0045))
    white(strip(T,seam(0).toArray(),seam(1).toArray(),[1,0,0],.021,{plain:true}),[.06,.035,.03])
    for(let i=0,k=n(7,14,14);i<k;i++){const q=seam((i+.5)/k);box(.0032,.0085,.0015,q.x+.004,q.y,q.z+.001,[.6,.54,.50])}
    // On the east side a small plate rises outward, half red and half grey, with a
    // pale edge and a white tag. A silver and a copper strip hang below it.
    const L=[.205,.4605,.024],B=[.205,.4345,.0635],d1=[.2275,.476,.017],d2=[.2275,.467,.056],F=[.250,.486,0],G=[.250,.471,.031]
    leaf(sheet(T,[L,B,d2,d1],{nx:1,ny:1}),TAPE);leaf(sheet(T,[d1,d2,G,F],{nx:1,ny:1}),[.34,.22,.18])
    if(fine)for(const [a,b] of [[L,B],[B,d2],[d2,G],[G,F],[F,L]])line(a,b,.0014,{sides:4},[.62,.56,.51])
    leaf(sheet(T,[[.255,.4585,.014],[.253,.4585,.054],[.2387,.462,.0667],[.2407,.462,.0363]],{nx:1,ny:1}),[.80,.80,.78])
    leaf(sheet(T,[[.186,.413,.046],[.199,.424,.062],[.203,.447,.058],[.186,.468,.040]],{nx:1,ny:n(1,3,5)}),[.52,.27,.19])
    leaf(sheet(T,[[.187,.366,.042],[.194,.366,.047],[.209,.248,.101],[.202,.248,.096]],{nx:1,ny:n(4,14,22),lift:(u,v)=>(Math.round(v/.0092)%2?.0040:-.0040)*(u>.004?1:-1)}),[.74,.78,.84])
    if(fine)leaf(sheet(T,[[.186,.338,.050],[.191,.336,.058],[.204,.244,.084],[.198,.246,.076]],{nx:1,ny:n(4,9,14),lift:(u,v)=>.0025*Math.sin(v*190)}),[.60,.20,.11])
    if(fine){box(.006,.0012,.010,-.0975,.4835,.018,[.10,.12,.36]);box(.006,.0012,.010,-.0915,.4835,.020,[.62,.12,.12])}
  }
  // On the lid: a plate with three arms, a ball in a cup, and three rods.
  {
    const s=new T.Shape(),y=high.y
    for(let k=0;k<3;k++){
      const at=(r,a)=>[r*Math.sin(a+k*2.0944),r*Math.cos(a+k*2.0944)],p=[at(.138,-.135),at(.142,0),at(.138,.135),at(.066,.50),at(.044,1.047),at(.066,1.594)]
      p.forEach((q,i)=>k||i?s.lineTo(...q):s.moveTo(...q))
    }
    // The first arm points to 50 degrees.
    const plate=(deep,up,c)=>white(new T.ExtrudeGeometry(s,{depth:deep,bevelEnabled:false}).rotateX(-Math.PI/2).rotateY(-.87).translate(high.x,y+up,high.z),c)
    plate(.0050,.0004,BLACK);plate(.0008,.0054,STAR)
    rod([high.x,y+.006,high.z],[high.x,y+.0140,high.z],.0135,{sides:n(6,14,24),end:.0125},[.74,.62,.40]);rod([high.x,y+.0135,high.z],[high.x,y+.0144,high.z],.0105,{sides:n(6,12,20)},[.16,.17,.19])
    mball(high.x-.0035,y+.0166,high.z-.0052,.0027,SILVER)
    const feet=[[.027,-.041],[.049,-.011],[.073,.013]],top=.655,bar=[[.0235,-.0465],[.0765,.0165]]
    for(const [x,z] of feet){line([x,y+.004,z],[x,top,z],.0021,{sides:n(4,6,8)});rod([x,y+.006,z],[x,y+.029,z],.0098,{sides:n(5,10,14),end:.0088},[.76,.76,.74])}
    line([bar[0][0],top,bar[0][1]],[bar[1][0],top,bar[1][1]],.0026,{sides:n(4,6,8)})
    if(fine)for(const [x,z] of feet)box(.0062,.0062,.0062,x,top+.001,z,ORANGE)
    // The lid is a mirror under a black sky. So it is left open, and inside the
    // drum the same rods stand once more, upside down and in the colour of the
    // film. The colour of the wall behind them is the lid's own faint shine, which
    // grows toward the north-east, where the aerial stands.
    if(fine){
      const h=heap(T),haze=[.0125,.0036,.0019],pale=[.46,.17,.10],turn=v=>2*y-v,k=n(6,8,12),wide=n(20,40,72),inside=[low.x,low.y+.010,low.z]
      for(const [x,z] of feet){h.rod([x,turn(top),z],[x,y-.004,z],.0021,{sides:k},pale);h.rod([x,y-.029,z],[x,y,z],.0088,{sides:k,end:.0098},pale)}
      h.rod([bar[0][0],turn(top),bar[0][1]],[bar[1][0],turn(top),bar[1][1]],.0026,{sides:k},pale)
      const g=h.take(0,0,[THEN[0],-THEN[1],THEN[2]])
      h.pipe(inside,[high.x,y-.0005,high.z],R-.002,{sides:wide},haze);h.disc(inside,[0,1,0],R-.002,wide,haze)
      const w=h.take(),{position:p,color:c}=w.attributes
      for(let i=0;i<p.count;i++){const k=(.20+.80*clamp(((p.getX(i)-low.x)*.6-(p.getZ(i)-low.z)*.8)/R,0,1)**1.5)*(p.getY(i)>.4?1:.35);c.setXYZ(i,c.getX(i)*k,c.getY(i)*k,c.getZ(i)*k)}
      h.add(w);h.add(g);const m=lay(T,group,h,plain);m.name='mirrored'
    }else shiny(new T.CircleGeometry(R-.001,18).rotateX(-Math.PI/2).translate(high.x,y-.0005,high.z),DEEP)
  }
  // The tube that calls the Earth, on its aiming joint and post. It points to
  // 263 degrees and 67 up. The mean Earth stands at 268 and 66.
  {
    const a=new T.Vector3(.190,.637,-.361),b=new T.Vector3(-.026,1.146,-.334),way=new T.Vector3().subVectors(b,a).normalize(),k=n(8,14,22)
    rod(a.clone().addScaledVector(way,-.052),b,.0140,{sides:k},[.76,.76,.74]);rod(b.clone().addScaledVector(way,-.012),b.clone().addScaledVector(way,.003),.0152,{sides:k},[.6,.6,.58])
    // Its joint is an open white cup, thirteen centimetres wide and full of holes.
    // The Sun shines in through those on the east, and the whole inside glows. On
    // 5953 the cup's inside is a third as bright as its lit wall.
    const c=a.clone().addScaledVector(way,-.029),q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),way),light=new T.Vector3(...THEN).applyQuaternion(q.clone().invert())
    const wall=n(12,28,44),glow=[1.11,1.108,1.10]
    frame(new T.Matrix4().makeRotationFromQuaternion(q).setPosition(c))
    rod([0,-.029,0],[0,.029,0],.066,{sides:wall,open:true},[.72,.72,.70]);rod([0,.029,0],[0,.0294,0],.066,{sides:wall,end:.0632,open:true},[.76,.76,.74])
    pipe([0,-.024,0],[0,.029,0],.0632,{sides:wall},glow);dot([0,-.024,0],[0,1,0],.0632,glow);dot([0,-.029,0],[0,-1,0],.066,[.6,.6,.58])
    if(fine)for(let i=0;i<28;i++){
      const v=i*.2244,x=Math.cos(v),z=Math.sin(v),y=i%2?.013:-.014
      dot([x*.0662,y,z*.0662],[x,0,z],.0034,[-.17,-.168,-.16]);dot([x*.0630,y,z*.0630],[-x,0,-z],.0034,DARK)
      // Where the light through this hole meets the wall across.
      const into=x*light.x+z*light.z
      if(into>.25){const t=2*.0626*into/(light.x**2+light.z**2),u=y-light.y*t,o=[x*.0626-light.x*t,u,z*.0626-light.z*t];if(u<.024)dot(o,[-o[0]/.0626,0,-o[2]/.0626],.0040,[1.62,1.61,1.58])}
    }
    frame()
    ball(c.x-way.x*.041,c.y-way.y*.041,c.z-way.z*.041,.019,[.70,.70,.68])
    wire([[.196,.592,-.350],[.214,.560,-.338],[.206,.515,-.345],[.216,.455,-.350]],.0024,[.62,.30,.24])
    for(const [x,y,z] of [[.128,.602,-.415],[.236,.585,-.340],[.150,.560,-.350]])rod([x,y,z],[x+.014,y+.006,z-.012],.0095,{sides:k},[.62,.62,.62])
    rod([.128,.600,-.405],[.215,.572,-.362],.006,{sides:6},[.55,.55,.55])
    rod([.222,.30,-.385],[.222,.575,-.366],.0165,{sides:k});box(.052,.022,.046,.220,.560,-.366)
    group.add(stout(T,[[a,b],[[.222,.30,-.385],[.222,.575,-.366]],[[.072,.125,-.182],[.099,.755,-.551]]],quality))
    // Its foot is wrapped in film too.
    foil(sheet(T,[[.183,.12,-.345],[.262,.12,-.345],[.260,.325,-.350],[.186,.325,-.350]],{nx:n(2,4,6),ny:n(2,5,8),lift:folds(31,{size:.05,depth:.008})}),DEEP)
    foil(sheet(T,[[.183,.12,-.425],[.183,.12,-.345],[.186,.325,-.350],[.186,.325,-.420]],{nx:n(2,4,6),ny:n(2,5,8),lift:folds(32,{size:.05,depth:.008})}),DEEP)
    foil(sheet(T,[[.262,.12,-.345],[.262,.12,-.425],[.260,.325,-.420],[.260,.325,-.350]],{nx:n(2,4,6),ny:n(2,5,8),lift:folds(33,{size:.05,depth:.008})}),COPPER)
    foil(sheet(T,[[.262,.12,-.425],[.183,.12,-.425],[.186,.325,-.420],[.260,.325,-.420]],{nx:2,ny:2}),DEEP);mbox(.078,.004,.074,.223,.326,-.385,DEEP)
  }
  // A lever, black and silver, that stands behind the drum. It leans north.
  {
    const a=new T.Vector3(.072,.125,-.182),b=new T.Vector3(.099,.755,-.551),at=v=>new T.Vector3().lerpVectors(a,b,v)
    for(const [from,to,c] of [[0,.42,[.10,.10,.10]],[.42,.50,SILVER],[.50,.585,BLACK],[.585,.65,[.74,.74,.72]],[.65,.70,BLACK],[.70,1,[.74,.74,.72]]])rod(at(from),at(to),.0118,{sides:n(5,8,12)},c)
    wire([[.099,.755,-.551],[.080,.772,-.560],[.066,.742,-.571],[.070,.700,-.583],[.079,.672,-.590]],.0017,[.6,.6,.58])
    box(.026,.030,.003,.079,.657,-.590,RED);box(.022,.010,.0034,.079,.652,-.590)
    // Tags and labels round its foot.
    if(fine)for(const [x,y,z,w,h,t] of [[.035,.485,-.335,.050,.034,.3],[.062,.440,-.372,.034,.060,-.4],[.004,.300,-.300,.050,.022,.7]]){frame(new T.Matrix4().makeRotationY(t).setPosition(x,y,z));box(w,h,.002,0,0,0)}
    frame()
  }
  // The two heaters. On 5953 a round dark thing, seven centimetres wide, stands on
  // a shelf behind the drum. We take it for one of them, and the drum hides the
  // other. That each is as big as a cup: https://www.sandia.gov/labnews/?p=24557.
  for(const x of [-.101,-.024]){
    rod([x,.301,-.212],[x,.301,-.186],.0335,{sides:n(6,18,28)},[.075,.058,.052]);rod([x,.301,-.188],[x,.301,-.179],.0360,{sides:n(6,18,28)},[.17,.125,.11]);if(fine)dot([x,.301,-.1785],[0,0,1],.0305,[.085,.066,.060])
  }
  box(.160,.006,.040,-.066,.2615,-.196,[.12,.095,.085]);for(const x of [-.142,.008])rod([x,.124,-.196],[x,.260,-.196],.0030,{sides:n(4,6,8)},[.13,.105,.095])
  // Wires on the east side and a strap from the drum to the box on the west.
  wire([[.346,.310,.140],[.371,.269,.140],[.398,.229,.141],[.424,.206,.148]],.0034,[.58,.25,.17]);rod([.343,.315,.140],[.350,.304,.140],.0042,{sides:n(5,7,10)},[.62,.10,.07])
  wire([[.367,.268,.140],[.346,.219,.142],[.356,.167,.150],[.372,.140,.160],[.392,.097,.178],[.412,.120,.190],[.416,.152,.196]],.0036,[.60,.16,.07])
  frame(new T.Matrix4().makeRotationZ(-.90).setPosition(.380,.140,.202));box(.066,.0100,.0030,0,0,0,[.80,.80,.78]);frame()
  wire([[-.106,.318,.004],[-.117,.272,-.059],[-.119,.230,-.096],[-.118,.187,-.117],[-.116,.165,-.107],[-.112,.150,-.090]],.0034,[.50,.13,.07])
  // Small copper and white parts between the box and the corner of the base.
  if(fine){
    leaf(sheet(T,[[.136,.128,.244],[.152,.128,.246],[.150,.160,.236],[.137,.162,.234]],{nx:2,ny:4,lift:(u,v)=>.003*Math.sin(v*300)}),[.44,.09,.06])
    frame(new T.Matrix4().makeRotationX(.9).setPosition(.160,.1330,.258));rod([0,-.004,0],[0,.004,0],.0125,{sides:9,end:.0095},[.42,.15,.085]);rod([0,.004,0],[0,.0046,0],.0045,{sides:8},DARK)
    frame(new T.Matrix4().makeRotationZ(-.5).setPosition(.219,.1385,.262));rod([-.012,0,0],[.012,0,0],.0085,{sides:9},[.66,.17,.10]);rod([.006,.001,.002],[.0135,.001,.002],.0092,{sides:9},[.62,.64,.63])
    frame();box(.020,.010,.009,.224,.131,.199,[.78,.79,.80]);box(.008,.014,.008,.208,.132,.188,[.78,.79,.80]);rod([.262,.150,.212],[.300,.150,.216],.0105,{sides:10},[.46,.46,.45])
  }
  // A flag of copper film stands on the corner, its upper half bent into the light
  // of the drum. A dark one lies before it.
  leaf(sheet(T,[[.262,.126,.160],[.266,.126,.203],[.2675,.160,.2035],[.262,.180,.1615]],{nx:1,ny:n(1,2,3)}),[.30,.080,.050])
  leaf(sheet(T,[[.262,.180,.1615],[.2675,.160,.2035],[.268,.212,.204],[.262,.212,.162]],{nx:1,ny:1}),[.66,.20,.12]);box(.0025,.0030,.043,.265,.2125,.183,[.86,.66,.50]);if(fine)box(.0015,.082,.0015,.268,.170,.2050,[.60,.58,.55])
  leaf(sheet(T,[[.216,.126,.184],[.262,.126,.202],[.262,.172,.201],[.216,.166,.184]],{nx:1,ny:1}),[.22,.060,.040])
  build(group)

  // --- The wings ---
  // Each has three panels hinged to each other. The cells look outward and up.
  const BROAD=.050
  const wings=[[-1,-.850,.110,-.680,.385,-1.030,.885,[-.205,.130],-.492,-.240],[1,1.030,.088,.862,.372,-.975,.900,[-.167,.170],.650,.350]].map(([s,x0,y0,x1,y1,z0,z1,arms,knee,hinge])=>{
    // The back is a mirror, in which the arms and the stays show once more.
    const reach=x0+(.198-y0)*(x1-x0)/(y1-y0)-s*.012,stay=z=>[[knee,.202,z],[x1-(x1-x0)*.05+s*-.010,y1-.022,z-.045]]
    const bars=arms.flatMap(z=>[[[hinge,.200,z],[reach,.200,z],BROAD*.42],[...stay(z),.0085]]).map(([a,b,w])=>[X+a[0],floor+a[1],Z+a[2],X+b[0],floor+b[1],Z+b[2],w])
    const back=coat(kit,{...near,dust:.15,top:.3,bars},{vertexColors:true,metalness:1,roughness:.06,normalMap:film,normalScale:new T.Vector2(.02,.02)})
    const wing=new T.Group(),bench=workshop(back),{at,box,slot,foil,cells,build}=bench,wide=Math.hypot(x1-x0,y1-y0),lean=Math.atan2(y1-y0,x1-x0),long=(z1-z0)/3
    const up=s<0?1:-1 // which face of the panel looks outward
    for(let i=0;i<3;i++){
      // In a panel's own frame x climbs from the low edge and y points at the sky.
      const d=long-.014,m=new T.Matrix4().makeRotationZ(lean).setPosition((x0+x1)/2,(y0+y1)/2,z0+long*(i+.5))
      at(m);box(wide,.0126,d,0,up*.0004,0,[.05,.045,.05]);foil(new T.PlaneGeometry(wide,d).rotateX(up>0?Math.PI/2:-Math.PI/2).translate(0,-up*.0064,0).applyMatrix4(m),BACK)
      const front=new T.PlaneGeometry(.60,.28).rotateX(up>0?-Math.PI/2:Math.PI/2).rotateY(Math.PI/2),{uv}=front.attributes
      for(let k=0;k<4;k++)uv.setXY(k,uv.getX(k)*30,uv.getY(k)*14)
      cells(front.translate(0,up*.0072,0).applyMatrix4(m),.42)
      // Tape on the back, and marks along the top edge.
      if(i===1)box(.055,.0008,.085,.02,-up*.0070,.10,RED)
      box(.005,.0155,d,wide/2,0,0,[.05,.045,.05])
      if(fine)for(const [k,c] of [[-.22,RED],[.06,WHITE],[.235,RED]])box(.0062,.016,.022,wide/2,0,k,c)
      if(i)slot(strip(T,[-wide/2,up*.0078,-long/2],[wide/2,up*.0078,-long/2],[0,0,1],.020,{step:.03}).applyMatrix4(m),[.6,.6,.58])
      if(i&&fine)for(const k of [-.11,.09])box(.030,.010,.040,k,-up*.010,-long/2,[.6,.6,.58])
    }
    const panels=new T.Group()
    at();if(fine)build(panels)
    // The arms are white channels with slots. A stay runs from each to the top.
    const arm=fine?new T.Group():null,a=fine?workshop():bench
    for(const z of arms){
      a.slot(strip(T,[hinge,.200,z],[reach,.200,z],[0,0,1],BROAD,{step:.0415}))
      for(const k of [-1,1])a.box(Math.abs(reach-hinge),.017,.0022,(reach+hinge)/2,.1915,z+k*BROAD/2)
      a.slot(strip(T,...stay(z),[0,0,1],.019,{step:.026}))
      a.rod([knee,.196,z-.020],[knee,.196,z+.020],.0062,{sides:6},[.5,.5,.5])
      a.box(.036,.050,.004,reach+s*-.012,.200,z+.018)
    }
    a.cord([[hinge,.195,arms[1]-.03],[hinge+s*.11,.206,arms[1]-.024],[hinge+s*.20,.204,arms[1]-.012],[knee,.204,arms[1]-.020],[reach,.208,arms[1]-.010]],.0020,n(4,10,18),n(3,4,6),[.45,.13,.05])
    a.build(arm??wing)
    if(arm){arm.position.x=hinge;for(const o of arm.children)o.geometry.translate(-hinge,0,0);wing.add(panels,arm)}
    wing.visible=fine;group.add(wing)
    // 0 is folded against the body as in 5946, 1 is open.
    const pose=k=>{
      if(!arm){wing.visible=k>.5;return}
      const e=smooth(0,1,k)
      panels.position.x=-s*(s<0?.41:.52)*(1-e);panels.scale.z=.34+.66*e;panels.position.z=(1-e)*.02
      arm.scale.x=Math.max(.02,e);arm.visible=e>.03
    }
    return {pose,k:-1,want:1}
  })
  const show=(wing,k)=>{if(wing.k===k)return false;wing.k=k;wing.pose(k);return true}

  // --- What it feels ---
  // Reconstructed. The real needle moved in Houston, and it did show the crew's
  // footsteps: https://ga.gov.au/news/news-archive/seismic-recording-marks-first-moon-walk.
  // Here a step is a short push. It crosses the loose soil at 104 m/s, as at the
  // next landing site, and the ground rings on, because hardly anything damps it.
  // 92 to 114 m/s at five sites: https://ntrs.nasa.gov/citations/19760018052
  const RATE=20,LONG=60*RATE,SPEED=104
  // Hertz, seconds until it has sunk to a third, share, share of the vertical.
  // The slow one is the swing of the instrument itself.
  const modes=[[.067,10,.10,.12],[.31,17,.26,.35],[.46,15,.34,.6],[.63,13,.34,.8],[.89,10,.40,1]].map(([hz,last,share,rise])=>({
    c:Math.cos(2*Math.PI*hz/RATE)*Math.exp(-1/(last*RATE)),s:Math.sin(2*Math.PI*hz/RATE)*Math.exp(-1/(last*RATE)),share,rise,at:new Float32Array(6)
  }))
  const tracks=[0,1,2].map(()=>new Float32Array(LONG)),coming=[],roll=dice(1969)
  let head=0,seconds=0,left=0,here=false
  function sample(){
    seconds+=1/RATE
    for(let i=coming.length-1;i>=0;i--)if(coming[i].at<=seconds){
      const {push}=coming[i];coming[i]=coming[coming.length-1];coming.pop()
      // A push gives speed, not place, so every swing begins at rest.
      for(const m of modes)for(let a=0;a<3;a++)m.at[a*2+1]+=push[a]*m.share*(a===2?m.rise:1)
    }
    for(let a=0;a<3;a++){
      let sum=0
      for(const m of modes){
        const x=m.at[a*2],y=m.at[a*2+1]
        m.at[a*2]=x*m.c+y*m.s;m.at[a*2+1]=y*m.c-x*m.s
        sum+=m.at[a*2]
      }
      // The Moon is quiet. What is left is the last digit of the instrument.
      tracks[a][head]=sum+(roll()-.5)*.003
    }
    head=(head+1)%LONG
  }
  // Boots strike the ground at x, z with 'impact' metres a second.
  function feel(x,z,impact=.4){
    const dx=X-x,dz=Z-z,d=Math.hypot(dx,dz)
    if(!here||!(impact>0)||!(d<2000))return
    // One is a real leap three metres away. It weakens with the distance.
    const e=dx/Math.max(d,.01),s=dz/Math.max(d,.01),much=Math.min(impact,6)/2*4/(1+d),first=seconds+d/SPEED
    coming.push({at:first,push:[e*much*.8,-s*much*.8,much*.8]})
    // The broken ground throws parts of the wave about, and they come in late.
    // That is why records from the Moon swell, and look nothing like the Earth's.
    for(let i=0;i<8&&coming.length<240;i++){
      const late=.35+6.5*roll()**1.6,k=much*.75*Math.exp(-late/4.5)
      coming.push({at:first+late,push:[k*(roll()*2-1),k*(roll()*2-1),k*(roll()*2-1)]})
    }
  }
  // The last n samples, oldest first: 20 a second, east, north and up.
  function trace(n=LONG){
    n=clamp(Math.floor(n),1,LONG)
    const read=t=>{const out=new Float32Array(n);for(let i=0;i<n;i++)out[i]=t[(head-n+i+LONG)%LONG];return out}
    return {rate:RATE,kind:'reconstructed',east:read(tracks[0]),north:read(tracks[1]),up:read(tracks[2])}
  }
  // The three lines on a flat canvas, as a chart recorder would draw them. The
  // scale bends large swings in, so that a step and a leap both fit the paper.
  function draw(c,{x=0,y=0,w=300,h=120,seconds:back=20,colour='#e8e4da'}={}){
    const n=clamp(Math.round(back*RATE),2,LONG),{east,north,up}=trace(n)
    c.save();c.beginPath();c.rect(x,y,w,h);c.clip();c.strokeStyle=colour;c.lineWidth=1
    ;[up,north,east].forEach((line,row)=>{
      c.beginPath()
      for(let i=0;i<n;i++)c.lineTo(x+w*i/(n-1),y+h*((row+.5)/3-Math.asinh(line[i]*10)/4*.95/6))
      c.stroke()
    })
    c.restore()
  }

  const at=(x,z)=>[X+x,Z+z],body={x:X+.03,z:Z,r:.27,top:.68},solids={
    west:{from:at(-.77,-1.0),to:at(-.77,.86),r:.11,top:.42},east:{from:at(.95,-.95),to:at(.95,.88),r:.11,top:.42},
    tube:{x:X+.09,z:Z-.40,r:.13,top:1.16}
  },solid=[]
  const spot=(id,x,y,z,r,name,line,source,kind,from=TIMES.down)=>({id,x:X+x,y:floor+y,z:Z+z,r,name,line,source,kind,from})
  const HAND='https://www.nasa.gov/wp-content/uploads/static/history/alsj/a11/a11EASEPHandbkCrew.pdf',SAID='https://www.nasa.gov/wp-content/uploads/static/history/alsj/a11/a11.clsout.html'
  const spots=[
    spot('seismometer',.04,.36,0,.32,'The seismometer','Four sensors in this drum could feel a footstep, and for three weeks they listened to the Moon.','AS11-40-5946 to 5953. Footsteps and backpacks on the record: https://ga.gov.au/news/news-archive/seismic-recording-marks-first-moon-walk','photographed'),
    spot('seismometer-level',.046,.50,0,.09,'The ball that would not settle','To level the drum the crew had to bring a small ball to rest in a cup, and it kept rolling away from the middle.','The radio from 111:02 to 111:05: '+SAID+'. The cup itself is too small to see in 5953 and is reconstructed.','reconstructed'),
    spot('seismometer-wings',.94,.24,0,.55,'The eastern wing','It is reported to have opened by itself. The six panels together made 30 to 46 watts, and only by day.','The radio at 111:06:34: '+SAID+'. Power: '+HAND,'photographed',TIMES.east),
    spot('seismometer-aerial',-.03,1.10,-.34,.22,'The aerial','This tube sent every tremor to the Earth, and it still points there.','Measured on AS11-40-5948 to 5953: it points to 263 degrees and 67 up. The mean Earth is at 268 and 66.','measured'),
    spot('seismometer-heaters',-.07,.30,-.20,.12,'Two heaters','Two heaters of 15 watts, fed by plutonium, were there to bring it through a night of two weeks.','https://world-nuclear-news.org/Articles/Nuclears-small-role-in-humanitys-biggest-adventu. One round thing shows behind the drum in AS11-40-5953. That it is a heater is our reading, and the other one is reconstructed.','reconstructed'),
    spot('seismometer-needle',.04,.30,.12,.2,'Your own footsteps','Jump, and watch it arrive: the ground carries your landing here and goes on ringing, because hardly anything damps it.','Calculated, not recorded: a push that travels at 104 m/s, https://ntrs.nasa.gov/citations/19760018052, and rings between .07 and 1 hertz.','reconstructed')
  ]

  let moment=null
  return {
    group,solid,spots,feel,trace,draw,rate:RATE,
    time(t,before){
      const was=here,live=moment!==null&&t>=moment&&t-moment<3&&!reduced?.()
      here=t>=TIMES.down;moment=t
      let changed=was!==here
      group.visible=here
      wings.forEach((w,i)=>{
        w.want=t>=(i?TIMES.east:TIMES.west)?1:0
        // Whoever stands there at that minute sees it swing out.
        if(!live||quality==='low')changed=show(w,w.want)||changed
      })
      solid.length=0
      if(here){
        solid.push(body,solids.tube)
        const [west,east]=wings.map(w=>w.want)
        if(west)solid.push(solids.west);if(east)solid.push(solids.east)
        if(west||east)solid.push({from:at(west?-.70:0,-.03),to:at(east?.88:0,-.03),r:.17,top:.26})
      }
      if(changed)sun.touch()
    },
    update(dt,view){
      loan.meet(view,sun)
      let moved=false
      for(const w of wings)if(w.k!==w.want&&here)moved=show(w,w.want>w.k?Math.min(1,w.k+dt/1.8):w.want)||moved
      if(moved)sun.touch()
      if(!here)return
      // Twenty samples a second, whatever the pictures do.
      left=Math.min(left+dt*RATE,LONG)
      while(left>=1){sample();--left}
    },
    dispose(){group.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});group.removeFromParent();loan.back();cell.dispose();plain.dispose()}
  }
}
