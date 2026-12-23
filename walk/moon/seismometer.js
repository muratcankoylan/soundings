// The Passive Seismic Experiment Package. Four seismometers stand in a drum
// wrapped in copper-coloured film. The base below it holds the radio, two wings
// of solar cells feed it, and a tube aims at the Earth.
//
// Measured for this file on AS11-40-5947 to 5953, seven solved cameras in all,
// against the lander's known corners. Lengths near the drum are good to about
// one centimetre. Two things confirm the scale: 420 cells of two centimetres
// fill each panel, and the tiles on the base come out at an inch and a gap.
// Published: four sensors, 21 days of work, in the 1969 science report,
// https://an.rsl.wustl.edu/apollo/data/a11/stationLM/pse/docs/pse_psr.pdf.
// Six panels of 420 cells and 30 to 46 watts, in the crew handbook,
// https://www.nasa.gov/wp-content/uploads/static/history/alsj/a11/a11EASEPHandbkCrew.pdf.
// Two heaters of 15 watts, plutonium-238: https://science.nasa.gov/?p=306180.
import {panel,sheet,folds} from './shapes.js'
import {parse,clamp,smooth,dice,GONE} from './frame.js'
import {SOLID,coat,paint,heap,lay,borrow,strip,stout} from './tools.js'
import {PLACES} from './places.js'

// The middle of the drum. The crew's own photographs put it there, and the orbiter saw it
// at x .3, z 28.5. The 16.8 m of the 1969 report fits neither.
// https://lroc.im-ldi.com/data/support/downloads/2016_LROC_Coordinates_of_Human_Features.pdf
export const PLACE=PLACES.seismometer
// Mission time, as heard on the radio and seen from frame to frame.
export const TIMES={
  down:parse('111:00:00'), // still carried in 5945, at 110:59:28, error 20 s
  west:parse('111:06:06'), // still shut in 5946, open in 5947, error 16 s
  east:parse('111:06:25')  // still shut in 5947, open in 5948 and at 111:06:31, error 6 s
}
const COPPER=[.77,.285,.17],DEEP=[.60,.19,.105],SILVER=[.80,.80,.79],WHITE=[.68,.68,.65],BLACK=[.018,.018,.02],DARK=[.07,.05,.045],BACK=[.66,.59,.54],RED=[.55,.07,.05],ORANGE=[.62,.17,.05],STAR=[.125,.150,.210]
const TAPE=[.44,.06,.04]
// Film that was crumpled small, as AS11-40-5953 shows it: how bright it is at the
// corners of a net on each piece, from black over dark red to bright copper. The
// numbers are thousandths of a white sheet in the Sun.
const TONES=[[4,1,1],[14,2,1],[24,4,3],[18,8,6],[36,8,6],[54,16,12],[63,28,21],[88,44,30],[114,59,37],[142,83,49]].map(c=>c.map(v=>-v/1e3))
const FILM={
  skirt:'11111 01211 12695 46840 55620 25410 13512 14121 11331 54111',
  corner:'13152000003 03620001030 00430001433 00000002237 00000001136 42120511326 20010422453 22254254453 12254414110 12511115600 21111667503 21114442614 44131001638',
  rag:'0110 1110 2441 4450 2551 6521 3410 4330',loose:'8877981 6868997 2878894 6898994 6789885 6889877 7789883 7889610 7898641',lump:'01421 47761 57552 06653 05543 07752 00001'
}
// Where the Sun stood in 5953: 89 degrees and 14.6 up.
const THEN=[.967,.252,-.022]

export function create(kit){
  const {T,ground,standing,sun,quality,reduced}=kit,fine=quality!=='low'
  const n=(low,medium,high)=>quality==='high'?high:quality==='medium'?medium:low
  // Its own x runs east and its z south while it points to north. The drum does not stand
  // in the middle of that frame. The base was levelled by hand, so it does not follow the slope.
  const TURN=-PLACE.bearing*Math.PI/180,DRUM=[.0385,.005],turned=(x,z)=>[x*Math.cos(TURN)+z*Math.sin(TURN),z*Math.cos(TURN)-x*Math.sin(TURN)]
  const [X,Z]=turned(...DRUM).map((v,i)=>(i?PLACE.z:PLACE.x)-v),at=(x,z)=>turned(x,z).map((v,i)=>(i?Z:X)+v)
  const FEET=[[.24,.28],[-.24,.28],[.24,-.22],[-.24,-.22]],under=[[0,0],...FEET].map(p=>ground.height(...at(...p)))
  // On the slope no foot hangs more than two centimetres over the soil.
  const floor=Math.min(under.reduce((s,h)=>s+h/5,-.012),Math.min(...under)+.018)
  const group=new T.Group();group.name='seismometer';group.position.set(X,floor,Z);group.rotation.y=TURN;group.visible=false;standing.add(group)

  const loan=borrow(T),{film,holes}=loan
  // One mirror tile of the base, with the pale seam round it.
  const tile=paint(T,32,32,(u,v)=>{
    const seam=Math.min(u,1-u,v,1-v)<.032?.066:0
    return [.010+seam,.0105+seam,.0145+seam*.97]
  })
  // One solar cell. Rows of them overlap, so that only the gap between two rows is
  // bright. On 5948 the cells are two thirds as bright as the ground beside them.
  const cell=paint(T,32,32,(u,v)=>{
    const gap=Math.min(v,1-v)<.05?.105:Math.min(u,1-u)<.03?.012:0
    return [.0165+gap,.0168+gap,.0190+gap]
  })
  const TOP=.158,low=new T.Vector3(.038,.274,.009),high=new T.Vector3(.039,.500,.001),R=.145
  // Both wings as the mirrors see them: x and y of the foot, then of the top.
  const WING=[[-.850,.110,-.680,.385],[1.016,.0805,.862,.364]],ARM=[-.202,.150],open={value:new T.Vector2()}
  const near={
    floor,dust:.62,top:.20,deck:[at(.025,0)[0],floor+TOP,at(0,-.0545)[1]],half:[.277,.3455],drum:[...at(...DRUM),R,floor+low.y,floor+high.y],open,ends:[Z-1.02,Z+.89],
    wings:WING.map(([a,b,c,d])=>[X+a,floor+b,X+c,floor+d]),// The two white channels in the south.
    bars:[[-.161,.200,.282,-.161,.154,.607],[.329,.200,.285,.361,.154,.608]].map(([a,b,c,d,e,f])=>{const [p,q]=at(a,c),[r,s]=at(d,f);return [p,floor+b,q,r,floor+e,s,.032]})
  }
  const painted=coat(kit,near,{vertexColors:true,roughness:.6,map:holes,alphaTest:.5})
  // Every triangle a little lighter or darker, as in film that was crumpled small.
  const mottled=(s,c,seed)=>{
    const roll=dice(seed),a=new Float32Array(s.attributes.position.count*3)
    for(let i=0;i<a.length;i+=9){const k=.20+1.9*roll()**4;for(let j=0;j<9;j++)a[i+j]=c[j%3]*k}
    s.setAttribute('color',new T.BufferAttribute(a,3));return s
  }
  const mirror=coat(kit,{...near,dust:.4,gleam:.085},{vertexColors:true,metalness:1,roughness:.1,normalMap:film,normalScale:new T.Vector2(.14,.14)})
  const glass=map=>coat(kit,{...near,dust:.25,top:.16,mirror:true},{vertexColors:true,map,roughness:.13}),tiled=glass(tile),celled=glass(cell)
  const plain=new T.MeshBasicMaterial({vertexColors:true})

  // Local metres: x east, y up from the ground, z south.
  const workshop=(metal=mirror,squares=tiled)=>{
    const paint=heap(T),plain=heap(T),tiles=heap(T),thin=heap(T),round=n(5,8,12)
    return {
      at(m){paint.at(m);plain.at(m);thin.at(m)},
      box:(w,h,d,x,y,z,c=WHITE)=>paint.box(w,h,d,x,y,z,c),rod:(a,b,r,o,c=WHITE)=>paint.rod(a,b,r,o,c),ball:(x,y,z,r,c=WHITE)=>paint.ball(x,y,z,r,c,round),
      dot:(p,d,r,c)=>paint.disc(p,d,r,n(5,7,10),c),pipe:(a,b,r,o,c)=>paint.pipe(a,b,r,o,c),
      mball:(x,y,z,r,c=COPPER,k=round)=>plain.ball(x,y,z,r,c,k),
      // Rods and wires thinner than a dot of the shadow map let the Sun through.
      cord:paint.cord,line:(a,b,r,o,c=WHITE)=>thin.rod(a,b,r,o,c),wire:(points,r,c)=>thin.cord(points,r,n(4,10,18),n(3,4,6),c),
      // Finished shapes. Shiny ones are smooth, foil has the creases of the film.
      white:(s,c=WHITE)=>paint.add(s,c,{spot:true}),slot:(s,c=WHITE)=>paint.add(s,c),
      shiny:(s,c=COPPER)=>plain.add(s,c,{spot:true}),foil:(s,c=COPPER)=>plain.add(s,c),
      leaf:(s,c)=>{paint.add(s,c,{spot:true,keep:true});paint.add(s,c,{spot:true,flip:true})},gloss:(s,c)=>{plain.add(s,c,{spot:true,keep:true});plain.add(s,c,{spot:true,flip:true})},
      cells:(s,k=1)=>tiles.add(s,[k,k,k]),
      build(to){lay(T,to,paint,painted);lay(T,to,plain,metal);lay(T,to,tiles,squares);lay(T,to,thin,painted,{clear:true})}
    }
  }

  // --- The body ---
  // Its corners, edges and films were placed on two to five photographs together,
  // and drawn back over them the lines agree to a few millimetres. The drum is as
  // tall and as wide as the one in the Smithsonian, 23 and 28 cm without the film:
  // https://www.si.edu/object/passive-seismic-experiment-apollo:nasm_A19730062000.
  const {at:frame,box,rod,ball,dot,pipe,mball,line,wire,white,slot,shiny,foil,leaf,gloss,cells,build}=workshop()
  // A smooth skin: 'at' gives the place for two shares from 0 to 1 and 'tint' the
  // colour there. Its face is where a turn from u to v goes to the left. 'high' can
  // move its corners up and down in their own plane.
  const skin=(at,nx,ny,tint,high)=>{
    const p=[],q=[],c=[],index=[],[a,b,d,e]=[0,0,0,0].map(()=>new T.Vector3()),s=1e-3
    for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
      const u=i/nx,v=j/ny,o=j*(nx+1)+i
      a.fromArray(at(u+s,v)).sub(b.fromArray(at(u-s,v))).cross(d.fromArray(at(u,v+s)).sub(e.fromArray(at(u,v-s)))).normalize()
      const [x,y,z]=at(u,v);p.push(x,high?high(u,v):y,z);q.push(a.x,a.y,a.z);c.push(...tint(u,v))
      if(i<nx&&j<ny)index.push(o,o+1,o+nx+2,o,o+nx+2,o+nx+1)
    }
    const g=new T.BufferGeometry();g.setIndex(index)
    for(const [name,v] of [['position',p],['normal',q],['color',c]])g.setAttribute(name,new T.Float32BufferAttribute(v,3))
    return g
  }
  const mix=(a,b,k)=>a.map((v,i)=>v+(b[i]-v)*k),along=(row,v)=>{const k=v*(row.length-1),i=clamp(Math.floor(k),0,row.length-2);return mix(row[i],row[i+1],k-i)}
  const between=(a,b)=>(u,v)=>mix(along(a,v),along(b,v),u) // two edges, each a row of points
  const waves=(at,much)=>(u,v)=>{const [x,y,z]=at(u,v),w=much*Math.sin(u*23+v*9)*Math.sin(v*31-u*7);return [x+w*.3,y+w*.2,z+w]}
  const read=name=>{ // the tint of a net in FILM
    const rows=FILM[name].split(' '),w=rows[0].length-1,h=rows.length-1
    return (u,v)=>{const x=clamp(u,0,1)*w,y=clamp(v,0,1)*h,i=Math.min(Math.floor(x),w-1),j=Math.min(Math.floor(y),h-1),at=(p,q)=>TONES[rows[q][p]];return mix(mix(at(i,j),at(i+1,j),x-i),mix(at(i,j+1),at(i+1,j+1),x-i),y-j)}
  }
  // The base: black sides, and mirror tiles an inch wide on top, so that it stays
  // cool by day. The seams are where 5953 has them. The corners are cut out for the
  // posts. The north edge is in no photograph: the museum's base is 70 cm long.
  for(const [w,d,x,z] of [[.433,.691,.0215,-.0545],[.057,.590,-.2235,-.050],[.064,.590,.270,-.050]]){
    box(w,.053,d,x,TOP-.0265,z,BLACK)
    const s=new T.PlaneGeometry(w-.002,d-.002).rotateX(-Math.PI/2).translate(x,TOP+.0004,z),{uv,position:p}=s.attributes
    for(let i=0;i<uv.count;i++)uv.setXY(i,(p.getX(i)+.1109)/.0269,(p.getZ(i)-.2633)/.0269)
    cells(s)
  }
  if(fine){
    // On the southern side a pale edge, a red line and a brown one, three rivets.
    for(const [h,y,c] of [[.0018,.1575,[.085,.105,.170]],[.0036,.1530,[.20,.030,.030]],[.0110,.1380,[.13,.060,.045]]])box(.431,h,.0012,.0215,y,.2914,c)
    for(let i=0;i<3;i++)dot([-.043+.0095*i,.125,.2916],[0,0,1],.0024,WHITE)
  }
  // White beams stand on edge round it, lower than the black sides. Dark soil covers
  // them up to six centimetres in the south and three in the west, in four photographs.
  for(const [a,b,h,soil] of [[[-.174,.300],[.185,.300],.104,.060],[[.300,.236],[.300,-.340],.104,.045],[[.185,-.411],[-.174,-.411],.104,.045],[[-.247,-.340],[-.247,.300],.116,.026]]){
    const [dx,dz]=[b[0]-a[0],b[1]-a[1]].map(v=>Math.sign(v)*Math.min(1,Math.abs(v)*9)),high=(u,v)=>[0,soil-.004,soil+.004,h][Math.round(v*3)]+(v>.2&&v<.8?.005*Math.sin(u*23+a[0]*9)+.003*Math.sin(u*61):0)
    white(skin((u,v)=>[a[0]+(b[0]-a[0])*u,v*h,a[1]+(b[1]-a[1])*u],n(1,9,18),3,(u,v)=>v<.5?[.085,.076,.067]:[.60,.60,.57],high),null)
    box(Math.abs(b[0]-a[0])+.009,h-.004,Math.abs(b[1]-a[1])+.009,(a[0]+b[0])/2+dz*.0055,h/2,(a[1]+b[1])/2-dx*.0055,[.30,.29,.27])
  }
  if(fine)for(const [x,y] of [[-.066,.066],[-.030,.058],[.004,.063],[.052,.060],[.112,.071],[.166,.062]])dot([x,y,.3004],[0,0,1],.0032,DARK)
  box(.049,.047,.006,.2245,.0905,.317,[.50,.50,.48]);if(fine){box(.082,.005,.034,.276,.1060,.300,[.56,.56,.54]);box(.046,.050,.009,-.222,.134,.2965,[.50,.50,.47])}
  // Four posts, each with a lever on top. Those in the south are a plate and a bar,
  // those in the north two prongs that show beside the drum in 5953.
  for(const [x,z,s,t] of [[-.214,.272,-1,.230],[.283,.281,1,.214],[-.217,-.205,-1,.222],[.286,-.222,1,.222]]){
    rod([x,.104,z],[x,.174,z],.0190,{sides:n(6,14,22)});dot([x,.1746,z],[0,1,0],.0150,DARK)
    if(z>0){
      box(.011,t-.170,.022,x+s*.005,(t+.170)/2,z-.005,[.72,.72,.70]);box(.016,.0035,.024,x+s*.005,t,z-.005,[.78,.78,.76])
      if(fine){box(.030,.008,.010,x+s*.026,.199,z,[.70,.70,.68]);ball(x+s*.045,.198,z+.001,.0062,[.72,.72,.70]);box(.012,.016,.012,x-s*.011,.183,z+.006,[.34,.33,.31]);box(.020,.006,.006,x+s*.027,.130,z+.018,[.70,.70,.68])}
    }else if(fine){
      const [e,f]=s<0?[[.044,-.008],[.047,.016]]:[[.036,.036],[.018,.078]],o=[x+(s<0?.008:0),t,z+(s<0?.003:.005)]
      for(const [dx,dz] of [e,f])line(o,[o[0]+dx,t-.001,o[2]+dz],.0040,{sides:5},[.46,.46,.44]);rod([x,.17,z],[o[0],t+.003,o[2]],.0060,{sides:6},[.46,.46,.44])
    }
  }
  // The arms of the wings start at white hinges: a plate across the arm's end, a
  // round lug on both sides of it, a block with a tongue below, and a short dark
  // channel. Those in the east lie in the shade of the wing.
  for(const [o,s] of [[-.250,-1],[.379,1]])for(const z of ARM){
    const at=x=>o+s*x
    box(.006,.046,.058,at(0),.180,z,[.66,.65,.62]);box(.028,.034,.036,at(.007),.140,z,[.60,.59,.56]);rod([at(.011),.128,z],[at(.018),.088,z],.0130,{sides:n(4,8,12),end:.0070},[.60,.59,.56])
    if(fine)for(const k of [-1,1]){
      rod([at(.013),.176,z+k*.0235],[at(.013),.176,z+k*.0320],.0165,{sides:n(6,10,20)},[.66,.65,.62])
      dot([at(.013),.176,z+k*.0322],[0,0,k],.0042,DARK);rod([at(-.003),.186,z+k*.018],[at(-.003),.206,z+k*.021],.0062,{sides:5,end:.0045},[.62,.61,.58]);box(.012,.010,.012,at(-.007),.150,z+k*.022,[.55,.54,.51])
    }
    box(.070,.026,.038,at(.055),.150,z,[.24,.25,.22]);box(.076,.003,.046,at(.057),.1355,z,[.60,.58,.55])
    if(s>0){box(.084,.020,.026,.338,.126,z,[.075,.072,.07]);if(fine){box(.030,.012,.012,.332,.158,z-.010,[.50,.50,.48]);box(.014,.022,.010,.322,.166,z+.012,[.55,.55,.53])}}
  }
  // Two white channels stick out toward the south and sink a little. Each begins
  // with a plate across and a window in its floor, then a dark rod and a round hole.
  for(const [x,z,turn] of [[-.161,.282,0],[.329,.285,.10]]){
    const m=new T.Matrix4().makeRotationFromEuler(new T.Euler(.141,turn,0)).setPosition(x,.200,z),c=[.76,.76,.74]
    frame(m)
    for(const k of [-1,1]){box(.0032,.034,.190,k*.034,0,.095,c);box(.0032,.020,.140,k*.034,.007,.258,c);if(fine){box(.006,.037,.020,k*.034,0,.010,c);box(.0045,.012,.030,k*.034,-.003,.172,DARK)}}
    box(.066,.030,.003,0,0,.004,c);box(.066,.003,.045,0,-.0145,.0765,c);box(.066,.003,.155,0,-.0045,.2505,c)
    rod([-.034,-.0125,.087],[.034,-.0125,.087],.0030,{sides:n(4,6,8)},DARK)
    frame()
    slot(strip(T,[0,-.0145,.099],[0,-.0060,.173],[1,0,0],.066,{step:.075}).applyMatrix4(m),[.70,.70,.68])
  }
  // The box under the drum, square to the base, under a lid that mirrors the black
  // sky. The south side of its film is one tight sheet with a crease from the middle
  // of the lid to the western third of the foot. West of it the film hangs upright
  // and shows the lit ground, in brown. East of it the foot comes forward, so that
  // from far away it shows the sky, and it was darker there.
  {
    const SW=[-.133,.274,.190],SE=[.196,.254,.229],NE=[.192,.265,-.147],NW=[-.139,.272,-.147],H=[.166,.263,.190],FOOT=.159,GLOOM=[.085,.025,.014]
    const rim=x=>.274-.037*(x+.133),down=(x,y)=>clamp((rim(x)-y)/(rim(x)-FOOT),0,1),bend=k=>.032-.068*k
    const face=(x,y)=>{const k=down(x,y);return .190+.0045*(1-Math.exp(-k*11))+.005*k+clamp(.32*(x-bend(k)),0,.024*k)}
    shiny(panel(T,[SW,H,NE,NW]),DEEP);shiny(panel(T,[H,SE,NE]),DEEP)
    const row=t=>1-Math.max(0,1-t)**1.6,hang=(from,to)=>(u,t)=>{const v=row(t),k=1-v,x=from(k)+(to(k)-from(k))*u;return [x,FOOT+v*(rim(x)-FOOT),face(x,FOOT+v*(rim(x)-FOOT))]}
    const edge=k=>bend(k)+.0008
    shiny(skin(hang(k=>-.133-.008*k,k=>edge(k)-.0016),n(1,3,5),n(2,5,8),()=>DEEP),null);shiny(skin(hang(edge,k=>.166+.005*k),n(3,7,12),n(2,5,8),()=>GLOOM),null)
    // Three soft folds in it, laid out flat from 5953, as pairs of millimetres.
    if(fine)for(const line of [
      [[44,267,45,269],[57,256,60,262],[72,246,75,255],[91,241,93,250],[107,236,110,242],[121,227,123,231]],
      [[123,229,124,226],[104,230,108,218],[78,227,86,208],[53,218,63,196],[28,207,36,187],[6,197,10,183],[-12,187,-11,184]],
      [[161,262,163,259],[143,246,151,239],[125,226,137,217],[108,202,123,193],[95,177,112,168],[89,162,107,160]]
    ]){
      const lie=between(line.map(v=>[v[2]/1e3,v[3]/1e3]),line.map(v=>[v[0]/1e3,v[1]/1e3]))
      shiny(skin((u,v)=>{const [x,y]=lie(u,v);return [x,y,face(x,y)+.0018]},3,line.length-1,u=>u>.1&&u<.9?[.56,.125,.068]:GLOOM),null)
    }
    white(strip(T,[-.128,.2705,.1936],[.160,.2600,.1936],[0,1,0],.0070,{plain:true}),[.17,.048,.030])
    foil(sheet(T,[[-.141,FOOT,-.150],[-.141,FOOT,.193],SW,NW],{nx:n(2,8,14),ny:n(1,3,5),lift:folds(11,{size:.12,depth:.0045})}),DEEP)
    foil(sheet(T,[[.197,FOOT,-.150],[-.141,FOOT,-.150],NW,NE],{nx:n(1,3,6),ny:n(1,2,3),lift:folds(10,{size:.13,depth:.006})}));foil(sheet(T,[[.197,FOOT,.230],[.197,FOOT,-.150],NE,SE],{nx:n(1,4,7),ny:n(1,2,3),lift:folds(8,{size:.13,depth:.006})}),DEEP)
    // Loose film at the south-west corner. It turns a little to the east, where the
    // Sun reaches it over the wing, and it is one of the brightest things there. The
    // tiles below mirror it.
    const loose=between([[-.142,.160],[-.1415,.190],[-.141,.222],[-.1405,.250],[-.140,.278]],[[-.074,.161],[-.090,.190],[-.0965,.222],[-.1035,.249],[-.128,.278]])
    shiny(skin((u,v)=>{const [x,y]=loose(u,v);return [x,y,face(x,y)+.0105-.0085*u+Math.max(0,1-u*2.4)*.0022*Math.sin(v*37+u*6)+.0010*Math.sin(u*7-v*9)]},n(2,6,12),n(4,8,16),read('loose')),null)
    white(panel(T,[[-.149,TOP+.001,.224],[-.116,TOP+.001,.237],[-.075,TOP+.001,.202],[-.141,TOP+.001,.207]]),[.36,.13,.070])
    // A white tab sticks to the foot of the sheet, and a flap beside it. The flap is
    // bright in 5953 alone, so it is a mirror too: it finds the lit ground from there.
    leaf(panel(T,[[-.021,.186,.2225],[-.007,.177,.2235],[.010,.171,.2235],[.010,.184,.2190],[-.005,.188,.2190]]),[.52,.55,.61]);shiny(panel(T,[[.011,.173,.2250],[.075,.166,.2230],[.076,.195,.2130],[.047,.188,.2160],[.011,.188,.2195]]),[1.028,1.009,1.003])
    // At the south-east corner it is gathered into pleats. Two of them catch the
    // light, and from the west they look like an A.
    for(const [a,b] of [[[[.1605,.2625,.1935],[.1380,.2150,.2140],[.1100,.1620,.2260]],[[.1650,.2625,.1925],[.1470,.2140,.2125],[.1220,.1620,.2240]]],[[[.1655,.2625,.1935],[.1560,.2150,.2140],[.1610,.1620,.2270]],[[.1690,.2620,.1925],[.1730,.2150,.2120],[.1760,.1620,.2245]]]])
      leaf(skin(between(a,b),1,n(2,3,5),()=>[.32,.105,.055]),null)
    foil(mottled(sheet(T,[[.112,.160,.2200],[.1965,.160,.2300],[.196,.255,.2285],[.166,.262,.1910]],{nx:n(3,9,15),ny:n(1,3,5),lift:(u,v)=>.0045*Math.sin(u*210+9*v)+.0028*Math.sin(u*520-v*80+1)}),COPPER,17),null)
    shiny(skin(waves(between([[.118,.160,.2225],[.1620,.2625,.1935]],[[.1985,.160,.2325],[.1965,.2550,.2305]]),.0035),n(4,8,16),n(5,10,20),read('corner')),null)
    white(strip(T,[.196,.256,.2325],[.1975,FOOT,.2340],[1,0,0],.0055,{plain:true}),[.72,.75,.80])
    wire([[.1925,.2675,.150],[.1940,.2635,.180],[.1955,.2595,.205],[.1978,.2570,.2310],[.1988,.2400,.2345]],.0021,[-.100,-.068,-.061])
    // A skirt of film goes from the foot of the drum to that corner. The drum throws
    // warm light on it.
    shiny(skin(between([[.0530,.279,.1545],[.1110,.280,.1350],[.1575,.281,.0920],[.1815,.281,.0340],[.1815,.280,-.0160]],[[.0550,.2725,.1760],[.1120,.2680,.1905],[.1670,.2650,.1935],[.1930,.2640,.1250],[.1935,.2655,.0050]]),n(2,4,8),n(5,9,18),read('skirt')),null)
    // The curved film gathers sunlight into glowing lines. They are where 5953 has
    // them, and they go out when a shadow falls on the drum.
    if(fine){
      wire([[.139,.2815,.1155],[.135,.2785,.1334],[.128,.2768,.1560]],.0018,[-.13,-.040,-.014]);wire([[.128,.2768,.1560],[.1420,.2772,.1453],[.1480,.2778,.1352],[.1554,.2776,.1297],[.1578,.2748,.1479],[.1495,.2728,.1647],[.1328,.2733,.1743],[.1284,.2760,.1610]],.0021,[-.13,-.036,-.012])
      wire([[.128,.2768,.1560],[.1161,.2748,.1652],[.1111,.2718,.1775],[.1075,.2692,.1870]],.0023,[-.17,-.052,-.018]);wire([[.137,.2678,.1870],[.144,.2675,.1895],[.155,.2668,.1900]],.0016,[-.05,-.013,-.006])
      ball(.1286,.300,.1243,.0030,[-.90,-.42,-.18])
    }
  }
  // The drum. Its film is tight and as smooth as a mirror: unrolled from five
  // photographs it shows the same upright bands, and they are the wings, the ground
  // between them and the Sun. It is only a very little wavy.
  {
    const around=n(20,48,80),tall=2,p=[],q=[],uv=[],index=[],c=new T.Vector3()
    for(let j=0;j<=tall;j++){
      c.lerpVectors(low,high,j/tall)
      for(let i=0;i<=around;i++){
        const a=i/around*Math.PI*2,x=Math.sin(a),z=Math.cos(a),turn=.010*Math.cos(a*7+1+j)+.008*Math.cos(a*12+j*2),lean=(j-1)*-.012*Math.sin(a*3+1)
        p.push(c.x+x*R,c.y,c.z+z*R);uv.push(...SOLID)
        const l=1/Math.hypot(1,turn,lean);q.push((x+z*turn)*l,lean*l,(z-x*turn)*l)
      }
    }
    for(let j=0;j<tall;j++)for(let i=0;i<around;i++){const k=j*(around+1)+i;index.push(k,k+1,k+around+2,k,k+around+2,k+around+1)}
    const s=new T.BufferGeometry()
    for(const [name,a,size] of [['position',p,3],['normal',q,3],['uv',uv,2]])s.setAttribute(name,new T.Float32BufferAttribute(a,size))
    s.setIndex(index);shiny(s)
    const hoop=(at,r,c)=>shiny(new T.TorusGeometry(R,r,n(3,3,6),n(14,20,72)).rotateX(Math.PI/2).translate(at.x,at.y,at.z),c)
    if(fine)hoop(low,.0015,DEEP)
    // Sunlight runs along the rim in the south-east only, white and wide.
    {
      const s=new T.TorusGeometry(R,.0015,n(3,3,6),n(20,36,72)).rotateX(Math.PI/2),{position:p}=s.attributes,c=[]
      for(let i=0;i<p.count;i++){const k=Math.exp(-(((Math.atan2(p.getX(i),-p.getZ(i))-2.44)/.42)**2));c.push(.24+.66*k,.10+.70*k,.07+.67*k)}
      s.setAttribute('color',new T.Float32BufferAttribute(c,3));shiny(s.translate(high.x,high.y,high.z),null)
    }
    // The seam on the south side, a strip of grey tape, with its row of ties.
    const seam=v=>new T.Vector3().lerpVectors(low,high,v).add(new T.Vector3(0,0,R+.0045))
    shiny(strip(T,seam(0).toArray(),seam(1).toArray(),[1,0,0],.021,{plain:true}),[.24,.26,.28])
    for(let i=0,k=n(7,14,14);i<k;i++){const q=seam((i+.5)/k);box(.0032,.0085,.0015,q.x+.0055,q.y,q.z+.001,[.66,.60,.56])}
    // On the east side a band of film leaves the drum at a third of its height, turns
    // up and ends in a small plate, half red and half grey, with a white tag.
    const A=[[.168,.347,-.058],[.224,.348,-.057],[.238,.358,-.056],[.242,.386,-.028]],B=[[.148,.347,-.100],[.226,.350,-.130],[.248,.364,-.137],[.253,.391,-.108]],top=[[.278,.440,-.039],[.278,.456,-.075]]
    leaf(skin(between(A,B),1,n(3,6,9),()=>[.80,.42,.27]),null)
    const step=k=>[mix(A[3],top[0],k),mix(B[3],top[1],k)]
    for(const [from,to,c] of [[0,.15,[.62,.60,.58]],[.15,.62,TAPE],[.62,1,[.22,.14,.115]]]){const [a,b]=step(from),[d,e]=step(to);leaf(panel(T,[a,b,e,d]),c)}
    if(fine)for(const [a,b] of [[A[3],top[0]],[top[0],top[1]],[top[1],B[3]]])line(a,b,.0014,{sides:4},[.62,.56,.51])
    leaf(panel(T,[[.272,.437,-.044],[.281,.441,-.034],[.286,.418,-.026],[.278,.412,-.032]]),[.80,.80,.78])
    // From its far side a silver tape hangs down and forward past the box.
    const kink=(u,v)=>(Math.round(v/.0092)%2?.0034:-.0034)*(u>.004?1:-1),tape=[.74,.78,.84]
    leaf(sheet(T,[[.222,.346,-.108],[.231,.346,-.112],[.235,.290,-.124],[.226,.294,-.126]],{nx:1,ny:n(2,5,8),lift:kink}),tape)
    leaf(sheet(T,[[.226,.288,-.126],[.235,.296,-.124],[.2265,.227,.057],[.2180,.218,.055]],{nx:1,ny:n(4,16,24),lift:kink}),tape)
    // A label at the western edge of the lid, pink and blue.
    if(fine){const y=high.y+.0006;white(panel(T,[[-.104,y,.002],[-.089,y,.009],[-.084,y,-.016],[-.102,y,-.020]]),[.56,.34,.35]);box(.0050,.0008,.020,-.0905,y,-.005,[.10,.12,.36]);box(.0045,.0008,.011,-.0980,y,-.006,[.62,.12,.12])}
  }
  // On the lid: a plate with three arms, a ball in a cup, and three rods.
  {
    const s=new T.Shape(),y=high.y,[mx,mz]=[.042,.003]
    // The first arm points to 46 degrees.
    for(let k=0;k<3;k++)for(const [r,a] of [[.139,-.063],[.139,.063],[.042,1.0472]]){const b=.803+k*2.0944+a;s[k||a+.063?'lineTo':'moveTo'](r*Math.sin(b),r*Math.cos(b))}
    const plate=(deep,up,c)=>white(new T.ExtrudeGeometry(s,{depth:deep,bevelEnabled:false}).rotateX(-Math.PI/2).translate(mx,y+up,mz),c)
    plate(.0050,.0004,BLACK);plate(.0008,.0054,STAR)
    // The arm in the north-east shines: it mirrors the white joint of the aerial. The
    // western one is the darkest.
    if(fine)for(const [b,c] of [[.803,[.42,.45,.51]],[4.992,[.082,.106,.154]]]){const at=(l,w)=>[mx+l*Math.sin(b)+w*Math.cos(b),y+.0066,mz-l*Math.cos(b)+w*Math.sin(b)];white(skin((u,v)=>at(.030+.106*v,(u-.5)*(.044-.030*v)),1,4,(u,v)=>v<.1?STAR:v<.4&&c[0]<.1?[.045,.050,.070]:c),null)}
    // The cup of the level is as wide as a thumbnail.
    rod([.045,y+.006,.010],[.045,y+.0135,.010],.0084,{sides:n(6,14,24),end:.0078},[.74,.70,.60]);rod([.045,y+.0130,.010],[.045,y+.0139,.010],.0064,{sides:n(6,12,20)},[.20,.17,.075])
    mball(.0425,y+.0152,.0065,.0019,SILVER);if(fine)ball(.0545,y+.0110,.0125,.0030,WHITE)
    const feet=[[.0205,-.0155],[.0435,.0050],[.0665,.0260]],top=.657,bar=[[.0165,-.0190],[.0705,.0295]]
    for(const [x,z] of feet)line([x,y+.004,z],[x,top,z],.0021,{sides:n(4,6,8)})
    for(const [x,z] of [feet[0],feet[2]]){rod([x+.0020,y+.0145,z+.0040],[x+.0062,y+.0145,z+.0095],.0090,{sides:n(6,12,18)},[.80,.80,.78]);if(fine)box(.0070,.0140,.0070,x-.0035,y+.0130,z-.0015,[.15,.15,.14])}
    line([bar[0][0],top,bar[0][1]],[bar[1][0],top,bar[1][1]],.0024,{sides:n(4,6,8)},[.55,.16,.09])
    if(fine)feet.forEach(([x,z],i)=>box(.0062,.0070,.0062,x,top+.001,z,i<2?ORANGE:WHITE))
    // The lid is a mirror under a black sky. So it is left open, and inside the
    // drum the same rods stand once more, upside down and in the colour of the
    // film, a little bent, because the film is not quite flat. The colour of the wall
    // behind them is the lid's own faint shine, which grows toward the north.
    if(fine){
      const h=heap(T),haze=[.0085,.0028,.0021],pale=[.46,.17,.10],bent=[.0010,-.0026,.0021,-.0017,.0028,-.0012,.0006],turn=v=>2*y-v,k=n(6,8,12),wide=n(20,34,72),inside=[low.x,low.y+.010,low.z]
      feet.forEach(([x,z],i)=>h.cord([...bent.map((d,j)=>[x+d*(i-1.6),y-.003-j*.0145,z+d]),[x,turn(top),z]],.0022,n(8,11,30),n(3,3,6),pale))
      for(const [x,z] of [feet[0],feet[2]])h.rod([x+.0020,y-.0145,z+.0040],[x+.0062,y-.0145,z+.0095],.0090,{sides:k},pale)
      h.rod([bar[0][0],turn(top),bar[0][1]],[bar[1][0],turn(top),bar[1][1]],.0026,{sides:k},pale)
      const g=h.take(0,0,[THEN[0],-THEN[1],THEN[2]])
      h.pipe(inside,[high.x,y-.0005,high.z],R-.002,{sides:wide},haze);h.disc(inside,[0,1,0],R-.002,wide,haze)
      const w=h.take(),{position:p,color:c}=w.attributes
      for(let i=0;i<p.count;i++){const k=(1.35+1.45*clamp((low.z-p.getZ(i))/R,0,1)**2)*(p.getY(i)>.4?1:.24);c.setXYZ(i,c.getX(i)*k,c.getY(i)*k,c.getZ(i)*k)}
      h.add(w);h.add(g);h.rod([high.x,y-.0012,high.z],[high.x,y-.0008,high.z],R-.0115,{sides:wide,end:R-.0128,open:true},[.021,.0070,.0050]) // a seam near its edge
      h.disc([.1375,.4555,-.0985],[-.7,0,.7],.017,14,[.050,.036,.034]) // the joint of the aerial in it
      const m=lay(T,group,h,plain);m.name='mirrored'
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
    if(fine)for(const [x,y,z] of [[.128,.602,-.415],[.236,.585,-.340],[.150,.560,-.350]])rod([x,y,z],[x+.014,y+.006,z-.012],.0095,{sides:k},[.62,.62,.62])
    rod([.128,.600,-.405],[.215,.572,-.362],.006,{sides:6},[.55,.55,.55])
    rod([.222,TOP,-.385],[.222,.575,-.366],.0165,{sides:k});box(.052,.022,.046,.220,.560,-.366)
    group.add(stout(T,[[a,b],[[.222,TOP,-.385],[.222,.575,-.366]],[[.0734,TOP,-.2013],[.099,.755,-.551]]],quality))
  }
  // A lever, black and silver, that stands behind the drum. It leans north.
  {
    const a=new T.Vector3(.072,.125,-.182),b=new T.Vector3(.099,.755,-.551),at=v=>new T.Vector3().lerpVectors(a,b,v)
    for(const [from,to,c] of [[.04,.42,[.10,.10,.10]],[.42,.50,SILVER],[.50,.585,BLACK],[.585,.65,[.74,.74,.72]],[.65,.70,BLACK],[.70,1,[.74,.74,.72]]])rod(at(from),at(to),.0118,{sides:n(5,8,12)},c)
    wire([[.099,.755,-.551],[.080,.772,-.560],[.066,.742,-.571],[.070,.700,-.583],[.079,.672,-.590]],.0017,[.6,.6,.58])
    box(.026,.030,.003,.079,.657,-.590,RED);box(.022,.010,.0034,.079,.652,-.590)
    // Tags and labels round its foot.
    if(fine)for(const [x,y,z,w,h,t] of [[.035,.485,-.335,.050,.034,.3],[.062,.440,-.372,.034,.060,-.4],[.012,.300,-.310,.050,.022,.7]]){frame(new T.Matrix4().makeRotationY(t).setPosition(x,y,z));box(w,h,.002,0,0,0)}
    frame()
  }
  // Two round cans stand behind the drum, wrapped in the same film. We take them
  // for the heaters. The eastern one is as wide as a heater was, 7.6 cm:
  // https://apolloexplorer.co.uk/books/SP-4205/app-d.html. The other is 13 cm wide.
  {
    const around=n(10,26,40),[x,z]=[-.062,-.234]
    shiny(new T.CylinderGeometry(.0650,.0655,.112,around,1,true).translate(x,.214,z),DEEP);shiny(new T.TorusGeometry(.0625,.0036,n(3,4,6),around).rotateX(Math.PI/2).translate(x,.2695,z),[.82,.46,.32])
    shiny(new T.CircleGeometry(.0620,around).rotateX(-Math.PI/2).translate(x,.2705,z),[-.0092,-.0030,-.0026])
    const red=new T.CylinderGeometry(.0370,.0380,.104,n(7,11,18),1,true).toNonIndexed();red.computeVertexNormals();foil(mottled(red.translate(.251,.210,-.203),[.62,.15,.10],3),null)
    shiny(new T.CircleGeometry(.0370,n(7,11,18)).rotateX(-Math.PI/2).translate(.251,.262,-.203),DEEP)
  }
  // Wires on the east side, and a curl of film on the lid west of the drum.
  wire([[.410,.218,.014],[.415,.212,.045],[.420,.204,.085],[.425,.197,.123]],.0032,[.58,.25,.17]);rod([.4095,.2190,.008],[.4110,.2160,.022],.0042,{sides:n(5,7,10)},[.62,.10,.07])
  wire([[.415,.213,.052],[.411,.184,.039],[.407,.140,.020],[.403,.110,.016],[.400,.096,.034],[.398,.098,.068],[.394,.120,.110]],.0034,[.60,.16,.07])
  frame(new T.Matrix4().makeRotationZ(-.90).setPosition(.380,.140,.202));box(.066,.0100,.0030,0,0,0,[.80,.80,.78]);frame()
  wire([[-.103,.334,-.024],[-.118,.322,-.016],[-.1275,.302,-.012],[-.1285,.286,.002],[-.1290,.2745,.030]],.0030,[.50,.13,.07])
  // Small copper and white parts along the southern edge, and a thin chain.
  if(fine){
    gloss(skin(waves(between([[.1248,.160,.2534],[.1311,.1969,.2382]],[[.1397,.160,.2593],[.1461,.1979,.2437]]),.0025),3,n(3,7,12),read('rag')),null)
    const lump=between([[.1334,.160,.2851],[.1412,.1888,.2744]],[[.1512,.160,.2921],[.1568,.1888,.2806]]);gloss(skin((u,v)=>{const w=.007*Math.sin(u*Math.PI)*Math.sin(v*Math.PI)+.0012*Math.sin(u*19+v*13),[x,y,z]=lump(u,v);return [x-w*.3,y+w*.5,z+w*.8]},4,6,read('lump')),null)
    rod([.2028,.184,.2852],[.207,.168,.3046],.0085,{sides:n(6,9,14)},[-.070,-.027,-.021]);rod([.2048,.1885,.2905],[.2082,.1760,.3056],.0050,{sides:n(5,7,12)},[-.120,-.125,-.120])
    box(.020,.010,.009,.215,.1640,.226,[.78,.79,.80]);box(.008,.014,.008,.203,.1650,.215,[.78,.79,.80]);rod([.262,.170,.207],[.293,.170,.213],.0100,{sides:10},[.46,.46,.45])
    wire([[.076,.165,.223],[.088,.160,.229],[.107,.161,.232],[.133,.166,.230],[.153,.179,.225]],.0018,[.17,.150,.135]);box(.008,.003,.012,-.154,TOP+.002,.148,[.60,.66,.74])
  }
  // A flag of copper film stands on the corner, its upper half bent into the light
  // of the drum. A dark one lies before it.
  leaf(skin(between([[.243,TOP,.205],[.2435,.200,.2035],[.245,.258,.202]],[[.247,TOP,.233],[.250,.205,.234],[.254,.256,.235]]),1,n(2,4,6),(u,v)=>along([[.17,.042,.028],[.32,.090,.060],[.62,.225,.150]],v)),null)
  gloss(panel(T,[[.214,TOP,.207],[.245,TOP,.208],[.2435,.214,.205],[.213,.206,.206]]),[-.0135,-.0010,-.0010])
  line([.245,.2585,.202],[.254,.2565,.235],.0017,{sides:n(4,5,7)},[.86,.66,.50]);if(fine)white(strip(T,[.2545,.2540,.2362],[.2475,.1600,.2345],[1,0,0],.006,{plain:true}),[.40,.39,.37])
  build(group)

  // --- The wings ---
  // Each has three panels hinged to each other. The cells look outward and up, in a
  // white frame. The back is a mirror with a pale blue skin, with two brown ribs and
  // a red label. An arm ends below each rib: a stay goes from its knee to the head
  // of the rib and a link from its end to the middle. Six photographs agree on it.
  // The eastern wing is a degree off the line of the base, and its foot is lower.
  const BROAD=.042,RIB=[.27,.165,.12],FRAME=[.20,.205,.20]
  const wings=[
    {s:-1,z0:-1.030,z1:.885,off:[0,0],hinge:-.250,knee:-.495,end:-.600,hold:[-.774,.208],tip:[-.690,.368]},
    {s:1,z0:-1.018,z1:.894,off:[-.013,.022],hinge:.379,knee:.635,end:.740,hold:[.930,.206],tip:[.850,.350]}
  ].map(({s,z0,z1,off,hinge,knee,end,hold,tip},which)=>{
    const [x0,y0,x1,y1]=WING[which],mid=[(x0+x1)/2,(y0+y1)/2,(z0+z1)/2]
    const back=coat(kit,{...near,dust:.15,top:.3,haze:[.030,.051,.063]},{vertexColors:true,metalness:1,roughness:.12})
    const wing=new T.Group(),bench=workshop(back,celled),{at,box,ball,white,shiny,cells,build,mball}=bench,wide=Math.hypot(x1-x0,y1-y0),long=(z1-z0)/3
    const lean=new T.Matrix4().makeRotationFromEuler(new T.Euler(...off,0)).multiply(new T.Matrix4().makeRotationZ(Math.atan2(y1-y0,x1-x0))).setPosition(...mid)
    const up=s<0?1:-1,roll=dice(77),d=long-.014 // up: which face of a panel looks outward
    for(let i=0;i<3;i++){
      // In a panel's own frame x climbs from the low edge and y points at the sky.
      const m=lean.clone().multiply(new T.Matrix4().makeTranslation(0,0,long*(i-1)));at(m)
      box(wide,.0126,d,0,up*.0004,0,[.05,.045,.05]);shiny(new T.PlaneGeometry(wide,d).rotateX(up>0?Math.PI/2:-Math.PI/2).translate(0,-up*.0064,0).applyMatrix4(m),BACK)
      const front=new T.PlaneGeometry(.60,.28).rotateX(up>0?-Math.PI/2:Math.PI/2).rotateY(Math.PI/2),{uv}=front.attributes
      for(let k=0;k<4;k++)uv.setXY(k,uv.getX(k)*30,uv.getY(k)*14)
      cells(front.translate(0,up*.0072,0).applyMatrix4(m))
      // The frame, with a red line under its upper edge and red marks on top.
      for(const k of [-1,1])box(wide,.0024,.0100,0,up*.0070,k*(d/2-.005),FRAME)
      box(.0085,.0024,d,-wide/2+.0043,up*.0070,0,FRAME);box(.0150,.0024,d,wide/2-.0075,up*.0070,0,FRAME)
      if(fine){box(.0030,.0008,.21,wide/2-.0165,up*.0078,.10-.06*i,RED);for(const [k,c] of [[-.22,RED],[.06,WHITE],[.235,RED]])box(.0062,.0120,.022,wide/2+.0005,-up*.0012,k,c)}
      if(i)shiny(new T.PlaneGeometry(wide,.016).rotateX(up>0?Math.PI/2:-Math.PI/2).translate(0,-up*.0066,-long/2).applyMatrix4(m),BACK) // no gap shows from behind
      // Knuckles of the hinges on both sides of a joint.
      if(i&&fine)for(const v of [.92,.77,.48,.23,.06]){
        for(const k of quality==='high'?[-.012,.012]:[0])mball((v-.5)*wide,up*.0095,k-long/2,quality==='high'?.0062:.0080,SILVER,4)
        mball((v*.62-.13)*wide,-up*.0120,-long/2,.0085,SILVER,4)
      }
      if(i===1&&fine){
        for(const z of ARM)box(wide-.012,.0070,.026,0,-up*.0095,z-mid[2],RIB)
        // Five lines of red letters, too small to read on any photograph.
        const p=[]
        for(let k=0;k<5;k++)for(let z=-.059;z<.003;){const w=.010+.014*roll(),x=(.20+.13*k-.5)*wide,a=[x-.013,z],b=[x+.013,z+w],y=-up*.0068;for(const [u,v] of up>0?[a,[b[0],a[1]],b,a,b,[a[0],b[1]]]:[a,b,[b[0],a[1]],a,[a[0],b[1]],b])p.push(u,y,v);z+=w+.005}
        const s=new T.BufferGeometry();s.setAttribute('position',new T.Float32BufferAttribute(p,3));s.setAttribute('uv',new T.Float32BufferAttribute(p.length/3*2,2));s.computeVertexNormals();white(s.applyMatrix4(m),RED)
      }
    }
    if(s<0&&fine){at(lean);box(.072,.0008,.046,-.02,-up*.0068,.755-mid[2],[.76,.77,.76])}
    const panels=new T.Group()
    at();if(fine)build(panels)
    // The arms are white channels with oval holes.
    const arm=fine?new T.Group():null,a=fine?workshop():bench,length=Math.abs(end-hinge),dip=.010
    for(const z of ARM){
      a.slot(strip(T,[hinge,.180,z],[end,.180-dip,z],[0,0,1],BROAD,{step:.0385}))
      a.at(new T.Matrix4().makeRotationZ(-s*dip/length).setPosition((hinge+end)/2,.172-dip/2,z));for(const k of [-1,1])a.box(length,.013,.0022,0,.0015,k*BROAD/2);a.at()
      a.slot(strip(T,[knee,.186,z],[...tip,z],[0,0,1],.033,{step:.030}));if(fine)a.rod([knee,.176,z-.027],[knee,.176,z+.027],.0062,{sides:6},[.5,.5,.5])
      a.white(strip(T,[end-s*.018,.166,z],[...hold,z],[0,0,1],.020,{plain:true}),[.46,.37,.32]);if(fine)a.rod([end-s*.008,.168,z-.026],[end-s*.008,.168,z+.026],.0055,{sides:6},[.5,.42,.38])
      a.box(.018,.022,.030,...hold,z,[.62,.52,.46])
    }
    a.cord([[hinge,.180,.110],[hinge+s*.10,.192,.116],[hinge+s*.18,.186,.128],[knee,.189,.120],[end,.176,.130]],.0020,n(4,10,18),n(3,4,6),[.45,.13,.05])
    a.build(arm??wing)
    if(arm){arm.position.x=hinge;for(const o of arm.children)o.geometry.translate(-hinge,0,0);wing.add(panels,arm)}
    wing.visible=fine;group.add(wing)
    // 0 is folded against the body as in 5946, 1 is open.
    const pose=k=>{
      open.value.setComponent(which,k>.5?1:0)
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

  const body={x:at(.03,0)[0],z:at(.03,0)[1],r:.27,top:.68},solids={
    west:{from:at(-.77,-1.0),to:at(-.77,.86),r:.11,top:.42},east:{from:at(.95,-.95),to:at(.95,.88),r:.11,top:.42},
    tube:{x:at(.09,-.40)[0],z:at(.09,-.40)[1],r:.13,top:1.16},
    // The ends of the two girders that reach out to the south.
    girders:{from:at(-.22,.55),to:at(.30,.55),r:.10,top:.30}
  },solid=[]
  const spot=(id,x,y,z,r,name,line,source,kind,from=TIMES.down,until)=>({id,x:at(x,z)[0],y:floor+y,z:at(x,z)[1],r,name,line,source,kind,from,until})
  const HAND='https://www.nasa.gov/wp-content/uploads/static/history/alsj/a11/a11EASEPHandbkCrew.pdf',SAID='https://www.nasa.gov/wp-content/uploads/static/history/alsj/a11/a11.clsout.html'
  const spots=[
    spot('seismometer',.04,.36,0,.32,'The seismometer','Four sensors in this drum could feel a footstep, and for three weeks they listened to the Moon.','AS11-40-5946 to 5953. Footsteps and backpacks on the record: https://ga.gov.au/news/news-archive/seismic-recording-marks-first-moon-walk','photographed'),
    spot('seismometer-level',.045,.515,.010,.09,'The ball that would not settle','To level the drum the crew had to bring a small ball to rest in a cup, and it kept rolling away from the middle.','The radio from 111:02 to 111:05: '+SAID+'. A small round thing shows on the lid in AS11-40-5953. That it is the cup is our reading, and its inside is reconstructed.','reconstructed'),
    spot('seismometer-wings',.94,.24,0,.55,'The eastern wing','The other wing opened by itself, and this one had to be freed by hand. The six panels gave 30 to 46 watts, and only by day.','The radio at 111:06:34 speaks of the right and the left hand: '+SAID+'. In AS11-40-5947 only the western wing is open, and it is to the right of the man who speaks. Power: '+HAND,'photographed',TIMES.east),
    spot('seismometer-aerial',-.03,1.10,-.34,.22,'The aerial','This tube sent every tremor to the Earth, and it still points there.','Measured on AS11-40-5948 to 5953: it points to 263 degrees from true north and 67 up. The mean Earth is at 268 and 66.','measured'),
    spot('seismometer-heaters',-.062,.25,-.234,.12,'Two heaters','Two heaters of 15 watts, fed by plutonium, were there to bring it through a night of two weeks.','Power: https://science.nasa.gov/?p=306180. Size, 7.6 cm: https://apolloexplorer.co.uk/books/SP-4205/app-d.html. Two round cans show behind the drum in AS11-40-5948, 5951 and 5953. That they are the heaters is our reading.','reconstructed'),
    spot('seismometer-needle',.04,.30,.12,.2,'Your own footsteps','Jump, and watch it arrive: the ground carries your landing here and goes on ringing, because hardly anything damps it.','Calculated, not recorded: a push that travels at 104 m/s, https://ntrs.nasa.gov/citations/19760018052, and rings between .07 and 1 hertz.','reconstructed',TIMES.down,GONE)
  ]

  let moment=null
  return {
    group,solid,spots,feel,trace,draw,rate:RATE,feet:FEET.map(p=>[...at(...p),floor]),
    // Where no stone of ours may lie: x, z and how many metres round it. The wings nearly
    // touch the ground.
    clear:[[0,0,.42],[.04,.55,.32],[-.77,-.7,.3],[-.77,-.1,.3],[-.77,.55,.3],[.94,-.7,.3],[.94,-.1,.3],[.94,.55,.3]].map(([x,z,r])=>({x:at(x,z)[0],z:at(x,z)[1],r})),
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
        solid.push(body,solids.tube,solids.girders)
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
    dispose(){group.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});group.removeFromParent();loan.back();tile.dispose();cell.dispose();plain.dispose()}
  }
}
