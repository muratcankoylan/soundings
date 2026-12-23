// The solar wind sheet: thin aluminium foil, hung on a staff to face the Sun. It
// caught atoms that the Sun blows out, was rolled up again after 77 minutes and
// went home. The bare staff stayed.
//
// Its shape was measured for this museum on NASA's photographs AS11-40-5872 and 5873
// (the shaded side), 5916 (the sunlit side), 5885 and 5886. Its place and lean come from
// the survey of the whole site: see places.js.
import {bar,folds,gather} from './shapes.js'
import {time as at,LIFTOFF,toward} from './frame.js'
import {among,bump,crumple,dots,finer,strips,swings} from './flag.js'
import {PLACES,stands} from './places.js'

// What   | Value               | How well it is known
// Foot   | 3.99 m west, 7.54 m | Measured here on nineteen photographs, within 0.1 m: 8.5 m
//        | north               | from the centre and 4.3 m from the flag
// Staff  | 1.475 m, leaning    | Measured here, within 0.05 m and 1 degree. Its joints were
//        | 3.7 degrees to the  | measured on 5967 to 5969, within 0.01 m, and its five tubes,
//        | south-east          | 34 to 28 mm thick, on 5873, 5916 and 5967, within 3 mm
// Arm    | 0.35 m, to the      | Measured here, within 2 degrees. The foil hangs from it and
//        | north, at 1.45 m    | so faces bearing 87. The Sun stood at 89
// Foil   | 0.30 x 1.40 m       | NASA SP-214: https://www.lpi.usra.edu/lunar/documents/NASA-SP-214.pdf
// Edges  | see EDGE            | Its four corners were measured here from three photographs,
//        |                     | within 0.02 m. The foil turns by 14 degrees on its way down
// Print  | see print()         | Measured here on 5873, within 0.005 m. The D stands in a dark fold
//        |                     | there, and the staff hides the E, which is supplied here. NASA's
//        |                     | Genesis project writes that the sunlit side was marked
//        |                     | SUN. That cannot be made out in 5916, so it is left out
// Up     | 110:03:20           | "Deployed." Air-to-ground transcript, printed page 389
// Down   | 111:20:25           | "Move the solar wind in", 111:20:11, printed page 405, and the 77 minutes that
//        |                     | NASA published. Within 10 seconds. Rolled up by 111:26:22
// Staff  | from 111:21:20,     | Planted again. The time is the one of crew.js, within 10 seconds. The
// again  | 0.34 m to the       | place was measured here on 5967 to 5969, within 0.25 m. What the start
//        | east-south-east     | of Eagle at 124:22 did to it is not known, so it is not shown after that
// Its    | 5.5 degrees, to the | Measured here on 5967 to 5969: 3 degrees to the west, within one, and
// lean   | north-west          | 4.5 to the north, within two
const FOOT=PLACES.sheet,LATER=PLACES.staff,UP=1.475,LEAN=[.041,.046],ARM={long:.352,up:1.463,end:1.439,bearing:1}
// The shapes were measured in an older frame, against Eagle's upright instead of gravity's.
// They belong together, so all of them are turned as one to what the survey of the site says.
const DRAWN={bearing:ARM.bearing,lean:[Math.atan2(Math.hypot(...LEAN),UP)*180/Math.PI,Math.atan2(LEAN[0],-LEAN[1])*180/Math.PI]}
const SET=at(110,3,20),TAKEN=at(111,20,25),AGAIN=at(111,21,20)
const WIDE=.30,LONG=1.36,BAND=.10
// North, out to the Sun, and up from the foot of the staff, for both ends of the
// upper and of the lower edge. South comes first.
// The southern edge is drawn in where the foil leans on the staff: bow says how far,
// at which height, and over what length.
const EDGE={top:[[-.014,.033,1.459],[.288,.033,1.443]],low:[[-.119,.052,.132],[.163,-.019,.108]],bow:[.011,1.13,.36]}
// The strip is cut open on both sides of a narrow tongue, which hangs before the staff
// and carries its clip. The cut goes down to the thin rod along the foot, and its upper
// edge rises to the north.
const CUT={from:.034,to:.178,tongue:[.110,.135],high:[.040,.064]}

// The printed side: matt metal, a brown strip along the foot, and one word, so
// that nobody would turn the wrong side to the Sun.
function print(T,w){
  const c=document.createElement('canvas'),k=w/WIDE,g=c.getContext('2d'),ink=(r,b,l)=>{g.fillStyle='#'+new T.Color().setRGB(r,b,l).getHexString()}
  c.width=w;c.height=Math.round(k*.2)
  const y=h=>c.height-h*k
  ink(.77,.80,.86);g.fillRect(0,0,w,c.height)
  ink(.62,.48,.42);g.fillRect(0,y(BAND),w,BAND*k)
  ink(.48,.37,.32);g.fillRect(0,y(BAND),w,.0015*k)
  // A thin frame stands on the strip, and the word above it.
  ink(.31,.26,.25);g.fillRect(.047*k,y(.1365),.206*k,.002*k);for(const m of [.047,.251])g.fillRect(m*k,y(.1365),.002*k,(.1365-BAND)*k)
  // North is on the left from there, so the word runs the other way on the canvas.
  g.font=`${Math.round(.029*k)}px "Helvetica Neue",Arial,sans-serif`;g.textAlign='center';g.setTransform(-1,0,0,1,w,0)
  Array.from('SHADE').forEach((l,i)=>g.fillText(l,(.15+(i-2)*.0345)*k,y(.158)))
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  map.repeat.set(1/WIDE,1/.2);return map
}
// The long folds, in millimetres toward the Sun: eight rows from the roller to the
// foot, each from south to north. They were reckoned here from the light on the foil
// in 5916, with the staff behind it: where the foil falls away from the staff it
// lies toward the Sun and is bright.
const FOLDS=[
  [-6,4,3,-1,-4,-3,-2,-2,-1,1,1,1,0,0,1,2,2,1,0,0,-3],
  [2,3,3,2,0,-3,-5,-6,-6,-4,-3,0,2,3,4,5,5,5,6,3,1],
  [0,4,5,4,3,0,-4,-7,-9,-9,-7,-4,-1,3,6,9,8,6,7,6,5],
  [-5,-1,6,7,4,1,-1,-4,-7,-8,-7,-6,-3,0,3,6,9,8,9,8,6],
  [-6,-4,4,6,6,4,2,0,-2,-3,-2,-2,-2,0,3,5,8,10,10,9,10],
  [-2,0,1,2,5,6,5,3,2,1,0,0,1,1,2,4,6,8,10,10,12],
  [0,1,2,2,2,3,5,6,5,3,2,1,0,0,1,2,3,4,6,8,11],
  Array(21).fill(0)
]
// It is crumpled along its foot and near the roller. In 5916 the small creases at the
// foot lie level. Above them it is smooth, with long soft folds that lean a little, and
// they break up into short creases toward the roller, on the north side sooner than on
// the south side. One tile of crumples is as wide as the foil, so that no glint repeats
// beside another.
const TILE=.15,PIECES=[[10,22,.26],[34,40,.26]]
const crumpled=`float up=vNormalMapUv.y*${TILE},side=vNormalMapUv.x*${WIDE},north=up+1.5*(side-.15),over=max(up-.75,0.),turn=smoothstep(.25,.43,up-.03*sin(side*25.));
  float rag=max(.46-.46*smoothstep(.10,.33,up),.70*smoothstep(.90,1.22,north)*smoothstep(.03,.12,side));
  vec2 levelAt=vec2((1.35*side+.9*up)*${(1/WIDE).toFixed(4)},up*${(1/TILE).toFixed(4)}),foldAt=vec2((.04*up+.7*over*over+.35*side)*${(1/WIDE).toFixed(4)},(side+.1*up)*${(1/TILE).toFixed(4)});`
const pieces='mix(texture2D(normalMap,levelAt),mix(texture2D(normalMap,foldAt*vec2(1.,.3)),texture2D(normalMap,foldAt*vec2(1.,.75)),smoothstep(.85,1.15,north)),turn)'
// The foil is a dull mirror. Seen from the north it shows the lander, lit from the
// side, as streaks of gold. Here the lander is a round body of its size and place.
const gold=`{
    vec3 way=reflect(normalize(moonAt-cameraPosition),inverseTransformDirection(normal,viewMatrix));
    float level=max(length(way.xz),.05);vec2 to=way.xz/level;
    float ahead=-dot(moonAt.xz,to),aside=abs(moonAt.x*to.y-moonAt.z*to.x),high=moonAt.y+way.y/level*ahead;
    outgoingLight+=diffuseColor.rgb*vec3(.073,.062,.045)*step(0.,ahead)*(1.-smoothstep(1.2,3.4,aside))*smoothstep(-.6,1.,high)*(1.-smoothstep(3.,6.,high));
  }
`

// Near its edges sit two brown frames, no larger than a thumb, and a thin line runs from
// one to the other. They are seen in 5916. What they were for is not known here.
const marks=`{
    bool south=side<.15;
    vec2 box=abs(vec2(side,up)-(south?vec2(.0270,.1432):vec2(.2764,.1217)))-vec2(south?.0165:.0195,.0109);
    vec2 off=vec2(abs(max(box.x,box.y)),side>.046&&side<.255?abs(up-.1515+.035*side):1.),r=vec2(.0021,.0011);
    float fine=max(max(fwidth(side),fwidth(up)),1e-5);
    off=clamp((r-off)/fine+.5,0.,1.)*min(vec2(1.),2.*r/fine);
    outgoingLight*=mix(vec3(1.),vec3(.72,.52,.44),off.x)*(1.-.66*off.y);
    // Against such a mirror the foil of 5916 is a quarter darker across its middle, and at
    // its foot, where it is most crumpled, up to two thirds brighter.
    float middle=(up-.8)/.3;outgoingLight*=(1.-.26*exp(-middle*middle))*(1.65-.70*smoothstep(.02,.20,up));
  }
`

// The shaded side is lit by the ground alone. In 5873 it is a quarter darker near the
// foot, where its own shadow lies on the ground before it. A dark fold runs down it
// beside the staff, and above that a light one. off is the way north from the staff.
const dim=`{
    float bow=(up-1.02)/${(EDGE.bow[2]*LONG/1.327).toFixed(3)},off=side-.116+.109*up+${EDGE.bow[0]}*exp(-bow*bow),low=(off-.021)/.009,high=(off-.032+.020*smoothstep(.89,1.24,up))/.010;
    outgoingLight*=mix(.78,1.16,smoothstep(.4,1.1,up))*(1.-.25*exp(-low*low))*(1.+.38*exp(-high*high)*smoothstep(.60,.80,up));
  }
`

export function create(kit){
  const {T,quality,ground,matter,standing,sun,reduced}=kit
  const [across,down,grain]={high:[40,80,88],medium:[21,48,72],low:[11,22,48]}[quality]
  const places=[FOOT,LATER].map(({x,z})=>new T.Vector3(x,ground.height(x,z),z)),y=places[0].y
  const root=new T.Group(),sheet=new T.Group();root.name='solar wind sheet';root.add(sheet);standing.add(root)
  const turn=ARM.bearing*Math.PI/180
  // North along the arm, height, and out toward the Sun, all from the foot.
  const place=(north,h,out)=>new T.Vector3(Math.sin(turn)*north+Math.cos(turn)*out,h,-Math.cos(turn)*north+Math.sin(turn)*out)
  const lean=h=>[LEAN[0]*h/UP,LEAN[1]*h/UP],on=h=>{const [e,s]=lean(h);return new T.Vector3(e,h,s)}

  // ---- the staff ----
  // Its faces that are seen edge on are drawn a little farther away. Else they shine
  // through the foil in front of them, as a line of light dashes.
  const paint=finer(matter({color:0xffffff,roughness:.5,vertexColors:true,polygonOffset:true,polygonOffsetFactor:1})),b=gather(T),arm=gather(T),sides=quality==='low'?12:14
  // The foil hangs between the Sun and the staff, too close for the shadow map of the
  // site. So the staff itself knows where the foil covers it: north of its southern edge.
  // There two light lines run down the shaded staff, one on its north side and one on its
  // south-west side. They are seen in 5872 and 5873. What lit them is not known here.
  const behind={value:0},plain=paint.onBeforeCompile,key=paint.customProgramCacheKey(),slope=(EDGE.top[0][0]-EDGE.low[0][0])/(EDGE.top[0][2]-EDGE.low[0][2])
  paint.onBeforeCompile=(shader,r)=>{
    plain(shader,r);shader.uniforms.behindFoil=behind
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec4 onStaff;').replace('#include <begin_vertex>','#include <begin_vertex>\n  onStaff=vec4(-position.z,position.y,normal.x,-normal.z);')
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\nvarying vec4 onStaff;uniform float behindFoil;').replace('directLight.color*=moonEclipse(',`directLight.color*=1.-behindFoil*step(.176,onStaff.y)*step(onStaff.y,1.4)*smoothstep(-.0005,.0005,onStaff.x-(${EDGE.top[0][0].toFixed(4)})+${slope.toFixed(4)}*(${EDGE.top[0][2].toFixed(4)}-onStaff.y)-${EDGE.bow[0]}*exp(-pow(abs((onStaff.y-${EDGE.bow[1]})/${EDGE.bow[2]}),2.)));
        directLight.color*=moonEclipse(`).replace('#include <aomap_fragment>','reflectedLight.indirectDiffuse*=vec3(.94,.98,1.06);\n  #include <aomap_fragment>').replace('#include <opaque_fragment>',`{
    vec2 way=normalize(onStaff.zw+vec2(1e-5,0.));
    outgoingLight*=1.+1.6*behindFoil*(smoothstep(.80,.92,dot(way,vec2(-.74,-.67)))*smoothstep(.2,.9,onStaff.y)*step(onStaff.y,1.38)+smoothstep(.86,.95,dot(way,vec2(.17,.98)))*smoothstep(.3,.5,onStaff.y)*(1.-smoothstep(.95,1.1,onStaff.y)));
  }
  #include <opaque_fragment>`)
  }
  paint.customProgramCacheKey=()=>key+'|behind the foil'
  const tint=(g,rgb)=>{
    const n=g.attributes.position.count,c=new Float32Array(n*3);for(let i=0;i<n;i++)c.set(rgb,i*3)
    g.setAttribute('color',new T.BufferAttribute(c,3));return g
  }
  // Five tubes slide into each other. A thin red ring marks the lowest joint, and the
  // red clip that held the foil down stayed on the staff.
  const pale=k=>[.63*k,.60*k,.50*k],cream=pale(1),red=[.42,.022,.034]
  const tubes=[[-.14,.198,.0172,.95],[.198,.507,.0162,1.08],[.507,.826,.0153,.86],[.826,1.13,.0146,.92],[1.13,1.386,.0140,1]]
  tubes.forEach(([from,to,r,k],i)=>{
    b.add(tint(bar(T,on(from),on(to),r,{sides}),pale(k)),paint)
    if(i<4)b.add(tint(bar(T,on(to-.002),on(to+.002),r+.0003,{sides}),i?[.17,.15,.14]:[.36,.03,.035]),paint)
  })
  b.add(tint(bar(T,on(1.382),on(1.459),.0168,{sides}),red),paint)
  b.add(tint(bar(T,on(1.459),on(UP),.0105,{sides}),cream),paint)
  // The arm is the roller on which the foil had travelled, with a disc at its end.
  const [e0,s0]=lean(ARM.up),from=place(-s0,ARM.up,e0),to=place(-s0+ARM.long,ARM.end,e0),mix=k=>from.clone().lerp(to,k)
  arm.add(tint(bar(T,from,mix(.985),.0095,{sides}),cream),paint)
  arm.add(tint(bar(T,mix(.972),mix(1.005),.0265,{sides:sides+6}),[.50,.45,.39]),paint)
  arm.add(tint(bar(T,mix(1.004),mix(1.01),.024,{sides:sides+6,end:.0225}),[.36,.31,.27]),paint)
  // A thin rod stiffens the lower edge, the clip holds it to the staff, and the loop of
  // wire by which the foil was pulled down hangs under it.
  const [low0,low1]=EDGE.low,foot=(m,h=0,out=0)=>place(...[0,2,1].map(i=>low0[i]+(low1[i]-low0[i])*m+(i===2?h:i===1?out:0)))
  arm.add(tint(bar(T,foot(0),foot(1),.0021,{sides:6}),[.60,.55,.42]),paint)
  b.add(tint(bar(T,foot(.425,0,.002),foot(.470,0,.002),.0055,{sides:8}),red),paint)
  const loop=new T.CatmullRomCurve3([[.09,0],[.10,-.022],[.18,-.043],[.34,-.042],[.55,-.031],[.72,-.023],[.85,-.010],[.88,0]].map(([m,h])=>foot(m,h,.004-h*.2)),false,'centripetal').getPoints(quality==='low'?7:16)
  for(let i=1;i<loop.length;i++)arm.add(tint(bar(T,loop[i-1],loop[i],.0013,{sides:4}),[.30,.33,.35]),paint)
  arm.build(sheet,{shadow:false});b.build(root,{shadow:false})

  // ---- the foil ----
  // It hangs from the far side of the roller, north of the staff. On its way down it
  // comes round in front of the staff and turns a little.
  const even=(from,to,n)=>Array.from({length:n},(_,i)=>from+(to-from)*(i+1)/n)
  const ends=[0,CUT.from,...CUT.tongue,CUT.to,WIDE],steps=ends.slice(1).map((e,i)=>Math.max(1,Math.round(across*(e-ends[i])/WIDE)));steps[4]+=across-steps.reduce((a,b)=>a+b)
  const cols=[0,...steps.flatMap((n,i)=>even(ends[i],ends[i+1],n))],gap=steps.flatMap((n,i)=>Array(n).fill(i===1||i===3))
  const rows=[0,...even(0,1-CUT.high[1]/LONG,down-2)],wide=across+1,count=wide*(down+1),flat=new Float32Array(count*3),uv=new Float32Array(count*2),index=[],back=[]
  // The staff is 17 mm from its middle to its skin at the foot and 14 at the top. A
  // coarse net needs a little more room to pass round it.
  const room={high:.0194,medium:.0212,low:.0224}[quality],cut=cols.map(m=>among(m/WIDE*20,20)),rough=folds(3,{size:.052,depth:.0030}),ease=x=>x*x*(3-2*x),mixed=(a,b,k)=>a+(b-a)*k
  // What is the same all along one level of the foil: its two edges, the staff behind
  // it, how crumpled it is, and the knots of the folds.
  const level=t=>{
    const [south,north]=EDGE.top.map((end,i)=>end.map((v,j)=>mixed(v,EDGE.low[i][j],t)))
    south[0]+=EDGE.bow[0]*Math.exp(-(((south[2]-EDGE.bow[1])/EDGE.bow[2])**2))
    return {t,south,north,lean:lean(south[2]),rags:.05+.5*Math.max(1-ease(Math.min(1,t/.35)),ease(Math.max(0,(t-.84)/.1))),knots:among(t*7,7)}
  }
  for(let j=0;j<=down;j++){
    const line=j<down-2&&level(rows[j])
    for(let i=0;i<=across;i++){
      const k=j*wide+i,m=cols[i],u=m/WIDE,open=mixed(...CUT.high,Math.min(1,Math.max(0,(m-CUT.from)/(CUT.to-CUT.from))))
      const {t,south,north,lean:[es,ss],rags,knots:[r,w]}=line||level(1-open*(down-j)/2/LONG),northward=mixed(south[0],north[0],u),[c,q]=cut[i]
      const fold=r.reduce((s,row,a)=>s+w[a]*c.reduce((x,col,b)=>x+q[b]*FOLDS[row][col],0),0)*.001
      const smooth=mixed(south[1],north[1],u)+fold+rough(m,t*LONG*.62)*rags
      // The staff presses a ridge into it.
      const out=smooth+Math.exp(-(((northward+ss)/.018)**2))*Math.max(0,es+room-.0024*south[2]-smooth)*Math.min(1,t/.1)
      place(northward,mixed(south[2],north[2],u),out).toArray(flat,k*3)
      uv[k*2]=m;uv[k*2+1]=LONG*(1-t)
      if(i<across&&j<down&&!(gap[i]&&j>=down-2)){index.push(k,k+1,k+wide,k+1,k+wide+1,k+wide);back.push(k,k+wide,k+1,k+1,k+wide,k+wide+1)}
    }
  }
  const words=print(T,quality==='low'?256:512),crinkle=crumple(T,grain,PIECES,9);crinkle.repeat.set(1/WIDE,1/TILE)
  const foil=(list,mirror,options)=>{
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.BufferAttribute(flat,3));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setIndex(list);g.computeVertexNormals()
    const skin=matter({metalness:1,normalMap:crinkle,...options}),before=skin.onBeforeCompile
    skin.onBeforeCompile=(shader,r)=>{
      before(shader,r)
      shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',crumpled+'\n'+T.ShaderChunk.normal_fragment_maps.replaceAll('texture2D( normalMap, vNormalMapUv )',pieces).replace('mapN.xy *= normalScale;','mapN.xy*=normalScale*(.11+.58*rag);roughnessFactor+=.02*rag;')).replace('#include <opaque_fragment>',mirror+'#include <opaque_fragment>')
    }
    skin.customProgramCacheKey=()=>'solar wind sheet'+(mirror===dim?'':'|sunlit')
    const m=new T.Mesh(g,skin);sheet.add(m);return m
  }
  // Matched to 5916, where the film still holds it: 189 of 255 on average, and 28 from fold
  // to fold. As bright as new aluminium it was one white bar with a glow round it.
  foil(back,gold+marks,{color:new T.Color().setRGB(.51,.555,.58),roughness:.28,normalScale:new T.Vector2(3,1.6)})
  const matt=foil(index,dim,{map:words,roughness:.62,normalScale:new T.Vector2(.2,.1)})
  matt.userData.clear=true
  // The staff and the arm are too thin for the shadow map of the site.
  const n=quality==='low'?16:48,line=(a,b,r,dim)=>({points:dots(a,b,n),r,dim})
  const thin=strips(kit,[line(on(0),on(UP),.0155),line(from,to,.0095),line(mix(.972),mix(1.01),.0265)]),lines=thin.lines

  // ---- time and touch ----
  const swinging=swings([[2.1,.012,.016],[2.1,.012,.016]]),{parts,still,stop}=swinging,least=[.0005,.0005]
  let there=false,hung=false,drawn=0
  const light=new T.Vector3(),rest=[FOOT,LATER].map(p=>stands(T,p,DRAWN)),push=new T.Euler()
  function lay(){lines[1].off=lines[2].off=!hung;root.updateWorldMatrix(true,false);thin.lay(root.matrixWorld)}
  // The bare staff stands in another place and leans another way than before.
  function pose(){
    const i=hung?0:1
    behind.value=hung?1:0;root.position.copy(places[i]);root.quaternion.setFromEuler(push.set(parts[1].x,0,-parts[0].x)).multiply(rest[i]);lay()
    const now=Math.hypot(parts[0].x,parts[1].x)
    if(Math.abs(now-drawn)>.006||!now&&drawn){drawn=now;sun.touch()}
  }
  // A push toward (x,z). A strength of 1 is a visitor who walks into the staff.
  function nudge(x,z,strength=.5){
    const l=Math.hypot(x,z)
    if(!there||!l||reduced?.())return false
    const s=Math.min(1.3,strength)*.13;parts[0].v+=x/l*s;parts[1].v+=z/l*s
    return true
  }
  const staffs=[FOOT,LATER].map(({x,z})=>({x,z,r:.03})),touched=staffs.map(s=>bump(s,nudge)),[armEast,armSouth]=toward(FOOT.bearing),rail={from:[FOOT.x,FOOT.z],to:[FOOT.x+armEast*.30,FOOT.z+armSouth*.30],r:.04}
  return {
    nudge,group:root,
    // Where no stone of ours may lie: x, z and how many metres round it.
    clear:[{x:FOOT.x,z:FOOT.z,r:.12},{x:LATER.x,z:LATER.z,r:.1}],
    get solid(){return !there?[]:hung?[staffs[0],rail]:[staffs[1]]},
    spots:[
      {id:'solar-wind',x:FOOT.x,y:y+.95,z:FOOT.z-.15,r:.5,from:SET,until:TAKEN,name:'The solar wind sheet',kind:'photographed',
        line:'For 77 minutes this foil caught atoms that the Sun blows out, and then it was rolled up and taken home.',
        source:'Geiss and others, Space Science Reviews, 2004. Photographs AS11-40-5872 and 5916. https://ui.adsabs.harvard.edu/abs/2004SSRv..110..307G/abstract'},
      {id:'solar-wind-shade',x:FOOT.x,y:y+.2,z:FOOT.z-.06,r:.25,from:SET,until:TAKEN,name:'The word on the foil',kind:'photographed',
        line:'SHADE is printed on the side that had to face away from the Sun.',source:'Photograph AS11-40-5873. The staff hides the last letter there'},
      {id:'solar-wind-staff',x:LATER.x,y:places[1].y+1.1,z:LATER.z,r:.4,from:AGAIN,until:LIFTOFF,name:'The bare staff',kind:'photographed',
        line:'The foil went home, and its bare staff was planted again, one short step to the side.',source:'Photographs AS11-40-5963, 5964 and 5967 to 5970'}
    ],
    time(t){
      if(light.distanceTo(sun.direction)>1e-3){light.copy(sun.direction);lay()}
      // In between he held both in his hands.
      const foiled=t>=SET&&t<TAKEN,now=foiled||t>=AGAIN&&t<LIFTOFF
      if(now===there&&foiled===hung&&root.visible===now)return
      root.visible=thin.mesh.visible=there=now;sheet.visible=hung=foiled;stop();pose();sun.touch()
    },
    update(dt,{here}){
      if(!there)return
      const step=Math.min(dt,.1);touched[hung?0:1](step,here)
      if(still())return
      if(reduced?.())stop();else swinging.step(step,least)
      pose()
    },
    dispose(){standing.remove(root);thin.dispose();root.traverse(o=>o.geometry?.dispose());words.dispose();crinkle.dispose()}
  }
}
