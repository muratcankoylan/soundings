// The solar wind sheet: thin aluminium foil, hung on a staff to face the Sun. It
// caught atoms that the Sun blows out, was rolled up again after 77 minutes and
// went home. The bare staff stayed.
//
// Its place, lean and shape were measured for this museum on NASA's photographs
// AS11-40-5872 and 5873 (the shaded side), 5916 (the sunlit side), 5885 and 5886.
import {bar,folds,gather} from './shapes.js'
import {time as at,LIFTOFF} from './frame.js'
import {bump,crumple,dots,strips,swings} from './flag.js'

// What   | Value               | How well it is known
// Foot   | 3.86 m west, 7.84 m | Measured here, within 0.1 m: 8.7 m from the centre and
//        | north               | 4.4 m from the flag
// Staff  | 1.475 m, leaning    | Measured here, within 0.05 m and 2 degrees
//        | 2.4 degrees         |
// Arm    | 0.35 m, to the      | Measured here, within 3 degrees. The foil hangs from it and
//        | north, at 1.44 m    | so faces bearing 91. The Sun stood at 89
// Foil   | 0.30 x 1.40 m       | NASA SP-214: https://www.lpi.usra.edu/lunar/documents/NASA-SP-214.pdf
// Edges  | see EDGE            | Its four corners were measured here from three photographs,
//        |                     | within 0.02 m. The foil turns by 14 degrees on its way down
// Up     | 110:03:20           | "Deployed." Air-to-ground transcript, page 391
// Down   | 111:20              | "Move the solar wind in", 111:20:11, page 407. Rolled up by 111:26:22
// Staff  | still there         | Photographs AS11-40-5967 to 5970. What the start of Eagle at
// alone  | afterwards          | 124:22 did to it is not known, so it is not shown after that
const FOOT={x:-3.86,z:-7.835},UP=1.475,LEAN=[.041,.046],ARM={long:.352,up:1.442,bearing:1}
const SET=at(110,3,20),TAKEN=at(111,20,0)
const WIDE=.30,LONG=1.36,BAND=.07
// North, out to the Sun, and up from the foot of the staff, for both ends of the
// upper and of the lower edge. South comes first.
const HOLE={from:.048,to:.184,low:.012,high:.056} // the window that leaves room for the staff
const EDGE={top:[[-.014,.033,1.450],[.288,.033,1.444]],low:[[-.119,.038,.132],[.163,-.033,.108]]}

// The printed side: matt metal, a brown strip along the foot, and one word, so
// that nobody would turn the wrong side to the Sun.
function print(T,w){
  const c=document.createElement('canvas'),k=w/WIDE,g=c.getContext('2d'),ink=(r,b,l)=>{g.fillStyle='#'+new T.Color().setRGB(r,b,l).getHexString()}
  c.width=w;c.height=Math.round(k*.2)
  const y=h=>c.height-h*k
  ink(.80,.80,.82);g.fillRect(0,0,w,c.height)
  ink(.40,.285,.205);g.fillRect(0,y(BAND),w,BAND*k)
  ink(.30,.205,.145);g.fillRect(0,y(BAND),w,.0015*k)
  ink(.30,.27,.26);g.fillRect(.028*k,y(BAND+.017),.244*k,.0014*k);g.fillRect(.028*k,y(BAND+.017),.0014*k,.014*k)
  // North is on the left from there, so the word runs the other way on the canvas.
  g.font=`${Math.round(.036*k)}px "Helvetica Neue",Arial,sans-serif`;g.textAlign='center';g.setTransform(-1,0,0,1,w,0)
  Array.from('SHADE').forEach((l,i)=>g.fillText(l,(.070+i*.0445)*k,y(BAND+.030)))
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  map.repeat.set(1/WIDE,1/.2);return map
}
// The foil is crumpled finely near the roller and most of all along its foot, and
// between them it hangs smooth, as in 5916. One tile of crumples is a hand wide.
const TILE=.15,PIECES=[[9,11,.26],[23,26,.26]]
const crisp=`{float up=vNormalMapUv.y*${TILE},side=vNormalMapUv.x*${TILE};mapN.xy*=normalScale*(1.04-.95*smoothstep(.13,.25,up-.15*side)+.5*smoothstep(.80,1.06,up));}`

export function create(kit){
  const {T,quality,ground,matter,standing,sun,reduced}=kit
  const [across,down,grain]={high:[30,90,104],medium:[16,50,88],low:[9,22,56]}[quality]
  const y=ground.height(FOOT.x,FOOT.z),root=new T.Group(),sheet=new T.Group();root.name='solar wind sheet'
  root.position.set(FOOT.x,y,FOOT.z);root.add(sheet);standing.add(root)
  const turn=ARM.bearing*Math.PI/180
  // North along the arm, height, and out toward the Sun, all from the foot.
  const place=(north,h,out)=>new T.Vector3(Math.sin(turn)*north+Math.cos(turn)*out,h,-Math.cos(turn)*north+Math.sin(turn)*out)
  const lean=h=>[LEAN[0]*h/UP,LEAN[1]*h/UP],on=h=>{const [e,s]=lean(h);return new T.Vector3(e,h,s)}

  // ---- the staff ----
  const paint=matter({color:0xffffff,roughness:.5,vertexColors:true}),b=gather(T),arm=gather(T),sides=quality==='low'?8:14
  const tint=(g,rgb)=>{
    const n=g.attributes.position.count,c=new Float32Array(n*3);for(let i=0;i<n;i++)c.set(rgb,i*3)
    g.setAttribute('color',new T.BufferAttribute(c,3));return g
  }
  const cream=[.62,.60,.54],grey=[.46,.45,.43],red=[.42,.022,.034],dust=[.13,.12,.11]
  b.add(tint(bar(T,on(-.14),on(.05),.0125,{sides}),dust),paint)
  b.add(tint(bar(T,on(.05),on(.70),.0125,{sides}),grey),paint)
  b.add(tint(bar(T,on(.695),on(.71),.0135,{sides}),cream),paint)
  b.add(tint(bar(T,on(.70),on(1.36),.0112,{sides}),cream),paint)
  b.add(tint(bar(T,on(1.355),on(1.455),.0155,{sides}),red),paint)
  b.add(tint(bar(T,on(1.455),on(UP),.0128,{sides}),cream),paint)
  b.build(root,{shadow:false})
  // The arm is the roller on which the foil had travelled, with a disc at its end.
  const [e0,s0]=lean(ARM.up),from=place(-s0,ARM.up,e0),to=place(-s0+ARM.long,ARM.up-.004,e0),mix=k=>from.clone().lerp(to,k)
  arm.add(tint(bar(T,from,mix(.985),.0072,{sides}),cream),paint)
  arm.add(tint(bar(T,mix(.975),mix(1.012),.0205,{sides:sides+4}),[.40,.33,.27]),paint)
  arm.add(tint(bar(T,mix(1.008),mix(1.018),.0215,{sides:sides+4,end:.019}),[.52,.47,.41]),paint)
  // A thin rod stiffens the lower edge, a red clip holds it to the staff, and the
  // loop of wire by which the foil was pulled down hangs under it.
  const [low0,low1]=EDGE.low,foot=(m,h=0,out=0)=>place(...[0,2,1].map(i=>low0[i]+(low1[i]-low0[i])*m+(i===2?h:i===1?out:0)))
  arm.add(tint(bar(T,foot(0),foot(1),.0021,{sides:6}),[.60,.55,.42]),paint)
  arm.add(tint(bar(T,foot(.395,0,.001),foot(.435,0,.001),.0055,{sides:8}),red),paint)
  const loop=[[.09,0],[.10,-.028],[.20,-.038],[.42,-.041],[.64,-.031],[.84,-.012],[.87,0]].map(([m,h])=>foot(m,h,.004-h*.2))
  for(let i=1;i<loop.length;i++)arm.add(tint(bar(T,loop[i-1],loop[i],.0013,{sides:4}),cream),paint)
  arm.build(sheet,{shadow:false})

  // ---- the foil ----
  // It hangs from the far side of the roller, north of the staff. On its way down it
  // comes round in front of the staff and turns a little.
  const even=(from,to,n)=>Array.from({length:n},(_,i)=>from+(to-from)*(i+1)/n)
  const n1=Math.max(1,Math.round(across*HOLE.from/WIDE)),n2=Math.round(across*(HOLE.to-HOLE.from)/WIDE),cols=[0,...even(0,HOLE.from,n1),...even(HOLE.from,HOLE.to,n2),...even(HOLE.to,WIDE,across-n1-n2)]
  const high=1-HOLE.high/LONG,low=1-HOLE.low/LONG,rows=[0,...even(0,high,down-3),(high+low)/2,low,1]
  const wide=across+1,count=wide*(down+1),flat=new Float32Array(count*3),uv=new Float32Array(count*2),index=[],back=[]
  const rough=folds(3,{size:.052,depth:.0030}),ease=x=>x*x*(3-2*x),mixed=(a,b,k)=>a+(b-a)*k
  for(let j=0;j<=down;j++){
    const t=rows[j],edge=i=>mixed(EDGE.top[i>>2][i&3],EDGE.low[i>>2][i&3],t),h=edge(2),[,ss]=lean(h),es=lean(h)[0]
    // Crumpled at the top and at the foot, long upright folds between them.
    const rags=.10+.9*Math.max(1-ease(Math.min(1,t/.42)),ease(Math.max(0,(t-.84)/.1))),calm=Math.sin(Math.PI*Math.min(1,t*1.1))
    for(let i=0;i<=across;i++){
      const k=j*wide+i,m=cols[i],u=m/WIDE,north=mixed(edge(0),edge(4),u),fold=(m-.05*t)*(1+.4*t)
      const swell=(.0062*Math.sin(fold*47+1.1)+.0018*Math.sin(fold*96+2.6*Math.sin(m*17))+.0003*Math.sin(m*290+t*5))*calm
      // The staff presses a soft ridge into it.
      const close=Math.exp(-(((north+ss)/.022)**2)),behind=es+.0165-mixed(edge(1),edge(5),u)
      const out=mixed(edge(1),edge(5),u)+(swell+rough(m,t*LONG*.62)*rags)*(1-.7*close)+close*Math.max(0,behind)*(t<.9?1:Math.max(0,1-(t-.9)/.06))
      place(north,mixed(h,edge(6),u),out).toArray(flat,k*3)
      uv[k*2]=m;uv[k*2+1]=LONG*(1-t)
      if(i<across&&j<down&&!(i>=n1&&i<n1+n2&&(j===down-3||j===down-2))){index.push(k,k+1,k+wide,k+1,k+wide+1,k+wide);back.push(k,k+wide,k+1,k+1,k+wide,k+wide+1)}
    }
  }
  const words=print(T,quality==='low'?256:512),crinkle=crumple(T,grain,PIECES,9);crinkle.repeat.set(1/TILE,1/TILE)
  const foil=(list,options)=>{
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.BufferAttribute(flat,3));g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setIndex(list);g.computeVertexNormals()
    const skin=matter({metalness:1,normalMap:crinkle,...options}),before=skin.onBeforeCompile
    skin.onBeforeCompile=(shader,r)=>{
      before(shader,r)
      shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',T.ShaderChunk.normal_fragment_maps.replace('mapN.xy *= normalScale;',crisp))
    }
    skin.customProgramCacheKey=()=>'solar wind sheet'
    const m=new T.Mesh(g,skin);sheet.add(m);return m
  }
  foil(back,{color:new T.Color().setRGB(.72,.78,.84),roughness:.33,normalScale:new T.Vector2(1,1)})
  const matt=foil(index,{map:words,roughness:.62,normalScale:new T.Vector2(.16,.16)})
  matt.userData.clear=true
  // The staff and the arm are too thin for the shadow map of the site.
  const n=quality==='low'?16:48,line=(a,b,r,dim)=>({points:dots(a,b,n),r,dim})
  const thin=strips(kit,[line(on(0),on(UP),.012),line(from,to,.0072),line(mix(.975),mix(1.018),.0205)]),lines=thin.lines

  // ---- time and touch ----
  const swinging=swings([[2.1,.012,.016],[2.1,.012,.016]]),{parts,still,stop}=swinging,least=[.0005,.0005]
  let there=false,hung=false,drawn=0
  const light=new T.Vector3()
  function lay(){lines[1].off=lines[2].off=!hung;root.updateWorldMatrix(true,false);thin.lay(root.matrixWorld)}
  function pose(){
    root.rotation.set(parts[1].x,0,-parts[0].x);lay()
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
  const staff={x:FOOT.x,z:FOOT.z,r:.025},end=[FOOT.x+Math.sin(turn)*.30,FOOT.z-Math.cos(turn)*.30]
  const rail={from:[FOOT.x,FOOT.z],to:end,r:.04},touched=bump(staff,nudge)
  return {
    nudge,group:root,
    get solid(){return !there?[]:hung?[staff,rail]:[staff]},
    spots:[
      {id:'solar-wind',x:FOOT.x,y:y+.95,z:FOOT.z-.15,r:.5,from:SET,until:TAKEN,name:'The solar wind sheet',kind:'photographed',
        line:'For 77 minutes this foil caught atoms that the Sun blows out, and then it was rolled up and taken home.',
        source:'Geiss and others, Space Science Reviews 110, 2004: https://ui.adsabs.harvard.edu/abs/2004SSRv..110..307G/abstract. Photographs AS11-40-5872, 5873 and 5916'},
      {id:'solar-wind-shade',x:FOOT.x,y:y+.2,z:FOOT.z-.06,r:.25,from:SET,until:TAKEN,name:'The word on the foil',kind:'photographed',
        line:'SHADE is printed on the side that had to face away from the Sun.',source:'Photograph AS11-40-5873'},
      {id:'solar-wind-staff',x:FOOT.x,y:y+1.1,z:FOOT.z,r:.4,from:TAKEN,until:LIFTOFF,name:'The bare staff',kind:'photographed',
        line:'The foil went home, and only its staff was left standing here.',source:'Photographs AS11-40-5967 to 5970'}
    ],
    time(t){
      if(light.distanceTo(sun.direction)>1e-3){light.copy(sun.direction);lay()}
      const now=t>=SET&&t<LIFTOFF,foiled=t>=SET&&t<TAKEN
      if(now===there&&foiled===hung&&root.visible===now)return
      root.visible=thin.mesh.visible=there=now;sheet.visible=hung=foiled;stop();pose();sun.touch()
    },
    update(dt,{here}){
      if(!there)return
      const step=Math.min(dt,.1);touched(step,here)
      if(still())return
      if(reduced?.())stop();else swinging.step(step,least)
      pose()
    },
    dispose(){standing.remove(root);thin.dispose();root.traverse(o=>o.geometry?.dispose());words.dispose();crinkle.dispose()}
  }
}
