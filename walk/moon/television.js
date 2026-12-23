// The television camera. First it looked at the ladder from the lander's equipment
// table. Then it was carried out to a tripod, from which the whole world watched
// the rest of the walk, and there it was left.
//
// The places were measured for this museum. The tripod stands on five photographs of
// the walk. Where the camera looked shows on the big screen in Mission Control: the
// first view on S69-39593, the last on S69-39815 and S69-39817. The cable was traced
// on AS11-37-5545 and 39-5815, taken from the window after the walk, and on
// AS11-40-5874, 5905 and 5907.
import {bar,gather} from './shapes.js'
import {time as at,clamp,dice,toward} from './frame.js'
import {bump,dots,finer,floor,strips,swings} from './flag.js'

// What   | Value                | How well it is known
// Tripod | 15.45 m west,        | Measured here, within 0.5 m: 24.8 m from the centre and
//        | 19.37 m north        | 14.4 m from the flag. NASA's survey has 14.3 m to the flag:
//        |                      | https://history.nasa.gov/alsj/a11/a11Photogrammetry.html
// Lens   | 1.22 m above ground  | Measured here on 5907, within 0.05 m
// Aim    | bearing 145.3        | Measured here, within 1 degree
// Field  | 28.3 x 21.4 degrees  | Measured on the big screen. It is the lens of 35 degrees, if
//        |                      | that angle runs from corner to corner
// Table  | 2.9 m west, 1.3 m    | Measured here on S69-39593, on which the leg, its struts and
//        | north, 1.4 m up      | their shadows can be told apart: within 0.5 m
// Aim    | bearing 200, 6 up,   | The same, within 8 degrees. The level of the Moon sloped by 11
// there  | 11 over to the left  | degrees on the screens
// Field  | 67.7 x 53.4 degrees  | The same: 68 across, within 2. So it is the lens of 80 degrees,
// there  |                      | from corner to corner
// Body   | 28 x 17 x 10 cm      | https://si.edu/object/camera-television-lunar-surface-apollo:nasm_A19720828000
// Times  | see AIMS             | Technical air-to-ground transcript, printed pages 376 to 388
const FOOT={x:-15.45,z:-19.37},LENS=1.215,LEGS=[84,202.3,322.3],REACH=.47
const DOWN=at(109,21,18),PICTURE=at(109,22,0),TURNED=at(109,22,34),LONGER=at(109,51,35),LIFTED=at(109,53,38),PLACED=at(109,58,2)
// In the lander's own frame: to the crew's left, up, and toward the ladder.
const TABLE={x:-1.92,y:1.49,z:2.53,bearing:200.4,rise:6.1,over:11.25}
// Where it looked from the tripod: the time, the bearing and who says so. The rows
// marked 'reckoned' were not said in degrees and follow from what was.
const AIMS=[
  [PLACED,141], // reckoned. "I'll just leave it sit like that and walk around it", 109:57:59
  [at(109,58,28),149.5], // reckoned. Houston: "aim it a little bit more to the right", 109:58:20
  [at(109,58,45),145], // Houston: "bring it back left about 4 or 5 degrees", 109:58:40
  [at(109,59,28),22.5], // "That's the first picture in the panorama." "About north, north east", 109:59:40
  [at(110,0,5),340],[at(110,0,18),305], // reckoned: two more pictures on the way round to the west
  [at(110,0,29),270], // "straight west"
  [at(110,1,42),180], // "straight south"
  [at(110,2,22),147.8], // "How's that for a final?"
  [at(110,2,30),142.8], // Houston: "come left about 5 degrees", 110:02:26
  [at(110,2,40),145.3] // Houston: "back to the right about half as much", 110:02:36. "That looks good", 110:02:53
]
const WIDE={fov:53.4,aspect:4/3},LONG={fov:21.4,aspect:28.3/21.4}

// The cable from the lander to the tripod: metres east, metres south, and how high
// it stands off the ground. At 0 it is pressed into the dust, as the thin line that
// it draws in the window photographs shows. It kept the curl of its reel. Its course
// was seen from the lander's edge to 10 m north and again near the tripod. The rows
// marked 'gap' join what was seen, and there the course is a guess.
const COURSE=[
  [-2.78,-1.62,.01],[-3.22,-2.0,0],[-3.72,-2.34,.02],[-4.28,-2.86,0], // gap, in the shadow of the lander
  [-4.62,-3.22,.01],[-4.80,-3.44,.07],[-5.06,-3.70,.01],[-5.38,-4.0,0],[-5.50,-4.22,.10],[-5.72,-4.40,.01],[-6.01,-4.68,0],[-6.19,-4.78,.02],[-6.33,-4.98,0],
  [-6.62,-5.15,0],[-6.80,-5.39,0],[-7.02,-5.53,0],[-7.20,-5.72,0],[-7.29,-5.95,.01],[-7.25,-6.12,0],[-7.34,-6.44,0],[-7.38,-6.71,0],[-7.46,-7.22,0],
  [-7.54,-7.49,.01],[-7.60,-7.76,.05],[-7.58,-7.95,.02],[-7.68,-8.25,0],[-7.69,-8.50,0],[-7.81,-8.86,0],[-7.88,-9.25,0],[-7.94,-9.55,.03],[-8.05,-9.83,.045],[-8.10,-10.05,.01],
  [-8.33,-10.44,0],[-8.62,-10.92,.03],[-8.82,-11.35,0], // gap
  [-9.05,-11.70,0],[-9.20,-12.05,.03],[-9.42,-12.48,0],[-9.62,-12.63,.03],[-9.85,-12.80,0],[-10.10,-12.88,.03],[-10.30,-13.03,0],
  [-10.52,-13.45,.01],[-10.50,-14.02,.04],[-10.70,-14.62,0],[-10.98,-15.16,.02], // gap
  [-11.15,-15.48,.03],[-11.40,-15.72,0],[-11.60,-16.03,.07],[-11.78,-16.36,0],[-12.05,-16.62,.07],[-12.20,-16.93,0],[-12.45,-17.24,.06],[-12.72,-17.46,0],[-13.05,-17.72,.07],[-13.32,-17.88,0],
  [-13.74,-18.05,.06],[-14.05,-18.24,0],[-14.40,-18.40,.08],[-14.70,-18.55,0],[-14.98,-18.70,.03]
]
// The same at the tripod: to the right and toward the lander as seen in 5907, and up.
const CLIMB=[[-.40,.32,.01],[-.33,.16,.09],[-.22,.12,.012],[-.06,.17,.006],[.06,.13,.04],[.085,.06,.15],[.068,.02,.29],[.014,.017,.37],[-.030,.012,.50],[.014,.017,.59],[.052,.017,.74],[.034,.015,.90],[.008,.008,.985]]

export function create(kit){
  const {T,quality,ground,matter,patch,standing,sun,reduced,part}=kit
  const [sides,step,around]={high:[14,.03,6],medium:[12,.06,5],low:[7,.17,3]}[quality]
  const eagle=part?.('lander'),up=new T.Vector3(0,1,0),paint=finer(matter({color:0xffffff,roughness:.55,vertexColors:true})),metal=finer(matter({color:0xffffff,metalness:1,roughness:.24,vertexColors:true}))
  const tint=(g,rgb)=>{
    const n=g.attributes.position.count,c=new Float32Array(n*3);for(let i=0;i<n;i++)c.set(rgb,i*3)
    g.setAttribute('color',new T.BufferAttribute(c,3));return g
  }
  const white=[.38,.38,.365],tube=[.29,.295,.29],steel=[.44,.43,.42],dark=[.10,.10,.105]

  // ---- the camera, looking along -z, with its lens at the origin ----
  const head=new T.Group();head.name='television camera'
  {
    const b=gather(T),place=(x,y,z)=>new T.Matrix4().makeTranslation(x,y,z)
    // The lower edges are cut away, which is what makes it look so flat.
    const shell=(w,h,cut,rise,long)=>{
      const s=new T.Shape([[-w/2,h],[-w/2,rise],[-w/2+cut,0],[w/2-cut,0],[w/2,rise],[w/2,h]].map(p=>new T.Vector2(...p)))
      return new T.ExtrudeGeometry(s,{depth:long,bevelEnabled:quality!=='low',bevelThickness:.003,bevelSize:.003,bevelOffset:-.003,bevelSegments:1})
    }
    b.add(tint(shell(.160,.078,.032,.042,.258),steel),metal,place(0,-.047,.028))
    // The white plate on top sheds the heat.
    const lid=new T.BoxGeometry(.171,.020,.279);b.add(tint(lid,white),paint,place(0,.043,.157))
    b.add(tint(new T.BoxGeometry(.150,.006,.250),dark),paint,place(0,.031,.157))
    // Lens, ring and glass.
    b.add(tint(bar(T,[0,-.004,.030],[0,-.004,-.014],.0265,{sides:sides+4}),steel),metal)
    b.add(tint(bar(T,[0,-.004,-.012],[0,-.004,-.017],.0265,{sides:sides+4,end:.0235}),white),paint)
    b.add(tint(bar(T,[0,-.004,-.0165],[0,-.004,-.0178],.0205,{sides:sides+4}),[.012,.013,.02]),paint)
    for(const [x,y] of [[-.066,.018],[.066,.018],[-.046,-.034],[.046,-.034]])b.add(tint(bar(T,[x,y,.030],[x,y,.023],.0052,{sides:7}),white),paint)
    // A pale plate on the side that 5907 shows.
    b.add(tint(new T.BoxGeometry(.004,.026,.044),white),paint,place(-.0845,.012,.252))
    // The grip, through which the cable goes in.
    b.add(tint(bar(T,[0,-.047,.150],[0,-.185,.150],.0155,{sides}),white),paint)
    b.add(tint(bar(T,[0,-.047,.150],[0,-.058,.150],.027,{sides}),steel),metal)
    b.build(head,{shadow:false})
  }

  // ---- the tripod ----
  const y=ground.height(FOOT.x,FOOT.z),tripod=new T.Group();tripod.name='tripod';tripod.position.set(FOOT.x,y,FOOT.z)
  const right=toward(30),near=toward(120),spot3=(r,n,h)=>new T.Vector3(right[0]*r+near[0]*n,h,right[1]*r+near[1]*n)
  const wood=gather(T),frame=[]
  {
    const hub=spot3(.012,0,.242),low=spot3(.012,0,.040),joint=spot3(-.010,0,1.005),dust=[.17,.16,.15]
    frame.push([low,spot3(0,0,LENS-.05),.0115],null,[spot3(-.034,0,1.016),spot3(.030,0,1.016),.0175])
    wood.add(tint(bar(T,low,hub,.0085,{sides}),tube),paint);wood.add(tint(bar(T,hub,joint,.0105,{sides}),tube),paint)
    wood.add(tint(bar(T,spot3(.012,0,.226),spot3(.012,0,.262),.019,{sides}),white),paint)
    wood.add(tint(bar(T,spot3(-.034,0,1.016),spot3(.030,0,1.016),.0175,{sides}),white),paint)
    for(const b of LEGS){
      const [e,s]=toward(b),x=e*REACH,z=s*REACH,tip=new T.Vector3(x,ground.height(FOOT.x+x,FOOT.z+z)-y,z),middle=hub.clone().lerp(tip,.55)
      wood.add(tint(bar(T,hub,hub.clone().lerp(tip,.93),.0066,{sides:Math.max(5,sides-5)}),tube),paint)
      wood.add(tint(bar(T,hub.clone().lerp(tip,.93),tip.clone().setY(tip.y-.012),.0074,{sides:Math.max(5,sides-5)}),dust),paint)
      wood.add(tint(bar(T,low,middle,.0044,{sides:5}),tube),paint)
      frame.push([hub,tip,.0068],[low,middle,.0044])
    }
    wood.build(tripod,{shadow:false})
  }

  // ---- the cable ----
  const cord=new T.Group();cord.name='television cable'
  // It follows every hollow of the ground as it is drawn.
  const under=floor(kit),vinyl=new T.MeshStandardMaterial({roughness:.55,vertexColors:true})
  vinyl.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,under.uniforms)
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>','#include <common>\nattribute vec4 laid;'+under.code)
      .replace('#include <begin_vertex>','#include <begin_vertex>\ntransformed.y+=laid.w*(moonFloor(laid.xy,laid.z)-laid.z);')
      .replace('#include <project_vertex>','#include <project_vertex>\ngl_Position=moonLift(mvPosition);')
  }
  vinyl.customProgramCacheKey=()=>'cable'
  finer(patch(vinyl))
  const roll=dice(1969),half=.0044,above=p=>p.setY(p.y-ground.height(p.x,p.z)-half)
  const beyond=CLIMB.map(([r,n,h])=>{const p=spot3(r,n,h),x=FOOT.x+p.x,z=FOOT.z+p.z;return new T.Vector3(x,h<.05?h:y+h-ground.height(x,z),z)})
  const begin=above(eagle?.at?.(-1.82,.86,2.0)??new T.Vector3(-2.33,.88,-1.13))
  // The curve is drawn with heights above the ground, so that it follows every rise.
  const points=[begin,begin.clone().lerp(new T.Vector3(-2.70,.16,-1.52),.55).add(new T.Vector3(-.06,.05,-.04)),...COURSE.map(([x,z,h])=>new T.Vector3(x,h,z)),...beyond]
  const curve=new T.CatmullRomCurve3(points,false,'centripetal');curve.arcLengthDivisions=1200
  const long=curve.getLength(),count=Math.ceil(long/step),line=curve.getSpacedPoints(count)
  // Between the points it goes on in small waves, and here and there it springs out
  // of the dust again: in 5905 and 5907 only such short white pieces can be seen.
  const spring=s=>.05*Math.max(0,Math.sin(s*2.3+1.1)*Math.sin(s*.71+.4)-.62)
  const wave=roll()*6
  line.forEach((p,i)=>{
    const s=i*step;let h=p.y>.2?p.y:Math.max(p.y-.012,0)*1.064
    if(s>=1.4&&s<=long-1.9){
      const a=Math.sin(s*9.3+wave+Math.sin(s*1.7)*1.4)*.014,q=line[Math.min(i+1,count)],b=line[Math.max(i-1,0)],l=Math.hypot(q.x-b.x,q.z-b.z)||1
      p.x-=(q.z-b.z)/l*a;p.z+=(q.x-b.x)/l*a;h+=spring(s)
    }
    // Where it lies, more than half of it is in the dust.
    p.y=ground.height(p.x,p.z)+h+half*(h<.02?-.35+h*67.5:1)
  })
  {
    const place=new Float32Array((count+1)*(around+1)*3),normal=place.slice(),uv=new Float32Array((count+1)*(around+1)*2),laid=new Float32Array((count+1)*(around+1)*4),color=place.slice(),index=[]
    const way=new T.Vector3(),side=new T.Vector3(),top=new T.Vector3(),n=new T.Vector3()
    line.forEach((p,i)=>{
      way.subVectors(line[Math.min(i+1,count)],line[Math.max(i-1,0)]).normalize()
      side.crossVectors(way,up);if(side.lengthSq()<1e-4)side.set(1,0,0);side.normalize();top.crossVectors(side,way)
      const h=ground.height(p.x,p.z),clean=clamp((p.y-h)*90,0,1),lies=clamp((.2-p.y+h)*10,0,1)
      for(let j=0;j<=around;j++){
        const a=j/around*2*Math.PI,k=i*(around+1)+j
        n.set(0,0,0).addScaledVector(side,Math.cos(a)).addScaledVector(top,Math.sin(a))
        place[k*3]=p.x+n.x*half;place[k*3+1]=p.y+n.y*half;place[k*3+2]=p.z+n.z*half;uv[k*2]=j/around;uv[k*2+1]=i*step
        // Dust covers it where it lies, and there it takes the light as the dust does.
        n.y+=1.8*(1-clean);n.normalize().toArray(normal,k*3)
        const c=.075+clean*(.29+.03*Math.sin(a));color.set([c,c*.99,c*.955],k*3);laid.set([p.x,p.z,h,lies],k*4)
        if(i<count&&j<around)index.push(k,k+around+1,k+1,k+1,k+around+1,k+around+2)
      }
    })
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.BufferAttribute(place,3));g.setAttribute('normal',new T.BufferAttribute(normal,3));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setAttribute('color',new T.BufferAttribute(color,3));g.setAttribute('laid',new T.BufferAttribute(laid,4));g.setIndex(index)
    const m=new T.Mesh(g,vinyl);m.userData.clear=true;cord.add(m)
  }
  // All of this is too thin for the shadow map of the site. Only the part of the cable
  // that shows above the dust throws a shadow.
  const shadow=strips(kit,[{points:line,r:half,dim:line.map(p=>clamp((p.y-ground.height(p.x,p.z)+half)/(2*half),0,1))}]),many={high:72,medium:48,low:20}[quality],few=quality==='low'?4:10
  const [stem,,...rods]=frame
  const thin=strips(kit,[{points:dots(stem[0],stem[1],many),r:stem[2]},{points:[-.072,-.028,.031,.075].map(h=>new T.Vector3(0,LENS+h,0)),r:.16,dim:[0,1,1,0]},...rods.map(([a,b,r])=>({points:dots(a,b,few),r}))]),crate=thin.lines[1]
  const light=new T.Vector3()

  // ---- where it stands and where it looks ----
  const turnTo=new T.Matrix4(),eye=new T.Vector3(),ahead=new T.Vector3(0,0,1),seat=new T.Group()
  {
    const [e,s]=toward(TABLE.bearing),a=TABLE.rise*Math.PI/180,b=gather(T)
    seat.userData.way=new T.Vector3(e*Math.cos(a),Math.sin(a),s*Math.cos(a))
    seat.position.copy(eagle?.at?.(TABLE.x,TABLE.y,TABLE.z)??new T.Vector3(-2.894,1.41,-1.30))
    // It travelled folded away upside down, and stayed so on the table.
    seat.quaternion.setFromRotationMatrix(turnTo.lookAt(eye,seat.userData.way,up)).multiply(new T.Quaternion().setFromAxisAngle(ahead,Math.PI+TABLE.over*Math.PI/180))
    seat.updateMatrixWorld()
    // How it was held there no photograph shows. A plain bracket stands for it.
    const held=seat.worldToLocal(eagle?.at?.(-1.72,1.38,2.10)??new T.Vector3(-2.43,1.3,-1.2))
    b.add(tint(new T.BoxGeometry(.150,.006,.215),tube),paint,new T.Matrix4().makeTranslation(0,.057,.160))
    for(const z of [.09,.23])b.add(tint(bar(T,[0,.060,z],held,.009,{sides:6}),tube),paint)
    b.build(seat,{shadow:false})
  }
  standing.add(head,tripod,cord,seat)
  const pose={position:new T.Vector3(),direction:new T.Vector3(),up:new T.Vector3(0,1,0),fov:0,aspect:4/3,place:'',turned:false}
  const swinging=swings([[1.9,.010,.02],[1.9,.010,.02]]),{parts,still,stop}=swinging,least=[.0004,.0004]
  const pivot=new T.Vector3(),bend=new T.Euler()
  let now=null,stage='',looking=new T.Vector3(0,0,-1)
  const aim=t=>AIMS.reduce((b,[from,deg])=>t>=from?deg:b,AIMS[0][1])
  function set(){
    const table=stage==='table',out=stage==='tripod'
    seat.visible=table;head.visible=table||out;tripod.visible=cord.visible=shadow.mesh.visible=thin.mesh.visible=out
    if(table){
      pose.position.copy(seat.position);looking.copy(seat.userData.way);head.position.copy(seat.position);head.quaternion.copy(seat.quaternion)
      // Houston turned the picture round, so its upper edge is the camera's lower one.
      pose.up.set(0,-1,0).applyQuaternion(seat.quaternion)
    }else if(out){
      const [e,s]=toward(aim(now)),h=y+LENS
      // In the last picture the middle passed 1.12 m above the ground under the lander.
      looking.set(e,Math.tan(Math.atan2(1.12+ground.height(0,0)-h,25)),s).normalize()
      pivot.set(FOOT.x,h,FOOT.z);pose.position.copy(pivot).addScaledVector(looking,.150);pose.up.copy(up)
      head.position.copy(pose.position);head.quaternion.setFromRotationMatrix(turnTo.lookAt(eye,looking,up))
      lay()
    }
  }
  // The shadow of the tripod. The box on top is as wide as the Sun sees it.
  function lay(){
    const a=Math.hypot(looking.x,looking.z)*Math.hypot(light.x,light.z)||1,across=Math.abs(looking.x*light.z-looking.z*light.x)/a,along=Math.abs(looking.x*light.x+looking.z*light.z)/a
    crate.r=.14*across+.0855*along;tripod.updateWorldMatrix(true,false);thin.lay(tripod.matrixWorld)
  }
  function shake(){
    tripod.rotation.set(parts[1].x,0,-parts[0].x)
    set()
    if(parts[0].x||parts[1].x){
      bend.set(parts[1].x,0,-parts[0].x);pose.position.x-=FOOT.x;pose.position.y-=y;pose.position.z-=FOOT.z
      pose.position.applyEuler(bend);pose.position.x+=FOOT.x;pose.position.y+=y;pose.position.z+=FOOT.z
      head.position.copy(pose.position);head.quaternion.premultiply(new T.Quaternion().setFromEuler(bend));looking.applyEuler(bend);pose.up.applyEuler(bend)
    }
  }
  // The camera as an eye: position, direction, which way is up in the picture, its
  // upright field in degrees and its shape. Null while nobody could see a picture.
  // 'turned' says that Earth saw it upside down.
  function lens(){
    if(now===null||now<PICTURE||!stage||stage==='table'&&now>=at(109,50,59)&&now<LONGER)return null
    const view=stage==='table'&&now<LONGER?WIDE:LONG
    pose.direction.copy(looking);pose.fov=view.fov;pose.aspect=view.aspect;pose.place=stage;pose.turned=now<TURNED
    return pose
  }
  // A push toward (x,z). A strength of 1 is a visitor who walks into the tripod.
  function nudge(x,z,strength=.5){
    const l=Math.hypot(x,z)
    if(stage!=='tripod'||!l||reduced?.())return false
    const s=clamp(strength,0,1.3)*.12;parts[0].v+=x/l*s;parts[1].v+=z/l*s
    return true
  }
  const post={x:FOOT.x,z:FOOT.z,r:.30},solid=[post],touched=bump(post,nudge)
  return {
    lens,nudge,group:tripod,
    get solid(){return stage==='tripod'?solid:[]},
    spots:[
      {id:'television-table',x:seat.position.x,y:seat.position.y,z:seat.position.z,r:.3,from:DOWN,until:LIFTED,name:'The television camera',kind:'reconstructed',
        line:'It was held here upside down, so for half a minute Earth saw the Moon the wrong way up.',
        source:'Technical air-to-ground transcript, 109:22:11, printed page 376. The place was measured on S69-39593, where the first view stands on the big screen. The bracket is a guess'},
      {id:'television',x:FOOT.x,y:y+LENS,z:FOOT.z,r:.4,from:PLACED,name:'The television camera',kind:'photographed',
        line:'Most of the moonwalk reached the screens on Earth through this camera.',source:'Photograph AS11-40-5907. Air-to-ground transcript, 109:58:02 to 110:02:53'},
      {id:'television-cable',x:-7.60,y:ground.height(-7.6,-7.76)+.05,z:-7.76,r:.45,from:PLACED,name:'The television cable',kind:'photographed',
        line:'It kept the curl of its reel, and at 110:22 Neil Armstrong was told that he stood on it.',source:'"Neil, you\'re on the cable." Air-to-ground transcript, 110:21:24, printed page 393. Traced on AS11-37-5545, 39-5815, 40-5874, 5905 and 5907, with three short gaps'}
    ],
    time(t){
      const next=t>=DOWN&&t<LIFTED?'table':t>=PLACED?'tripod':'',moved=next!==stage||next==='tripod'&&aim(t)!==aim(now??0)||now===null
      now=t;stage=next
      if(stage==='tripod'&&light.distanceTo(sun.direction)>1e-3){light.copy(sun.direction);shadow.lay();if(!moved)lay()}
      if(moved){stop();tripod.rotation.set(0,0,0);set()}
    },
    update(dt,{here}){
      if(stage!=='tripod')return
      const s=Math.min(dt,.1);touched(s,here)
      if(still())return
      if(reduced?.())stop();else swinging.step(s,least)
      shake()
    },
    dispose(){standing.remove(head,tripod,cord,seat);for(const o of [head,tripod,cord,seat])o.traverse(m=>m.geometry?.dispose());shadow.dispose();thin.dispose()}
  }
}
