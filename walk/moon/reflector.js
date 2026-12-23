// The Laser Ranging Retroreflector: a hundred corners of clear glass in a tray
// that is tilted toward the Earth. A corner sends light back exactly where it
// came from. That is why lasers on Earth still use this one, and why a visitor
// who looks into it meets a hundred times the visor of their own helmet.
//
// Measured for this file on AS11-40-5952, a camera 3.8 m away, with the 46 cm
// tray as the ruler: it leans by 25.5 degrees, so the face looks 64.5 up, give or take
// one. Where it points: see places.js. The common solution of all cameras gives 66.7 up.
// The Earth stands on average at 268 and 66. The base came out 64 by 62 cm.
// Places on it are good to about two centimetres. The north side is in none of the
// photographs used here. It is taken to be like the south side, but without a strut:
// through the gap under the tray 5952 shows none.
// Published: 100 cubes of fused silica, 3.8 cm wide, 46 cm of aluminium,
// https://ilrs.gsfc.nasa.gov/missions/satellite_missions/current_missions/ap11_reflector.html,
// set 1.9 cm deep and held by rings of Teflon,
// https://en.wikipedia.org/wiki/Laser_Ranging_Retroreflector.
import {panel,sheet,folds} from './shapes.js'
import {parse} from './frame.js'
import {soilCode} from './regolith.js'
import {coat,heap,lay,borrow,stout,SUIT} from './tools.js'
import {PLACES} from './places.js'

// The middle of the tray. The crew's own photographs put it there, and the orbiter saw it
// at x -2.1, z 21.8 or x -1.5, z 20.6.
// https://pdfs.semanticscholar.org/da05/350af666349aada3d5fc8247878487aaac76.pdf
export const PLACE=PLACES.reflector
// In 5945, at 110:59:28, it still stands folded two metres farther east. "Installed,
// levelled, aligned" is heard at 111:03:57. The minutes between are not shown.
export const TIMES={down:parse('111:00:30'),aimed:parse('111:03:57')}
const TURN=(270-PLACE.bearing)*Math.PI/180,TILT=.446,HIGH=.43 // radians, radians, metres
const WHITE=[.76,.76,.74],GREY=[.36,.36,.36],DARK=[.035,.03,.028],SILVER=[.88,.88,.88],OLIVE=[.19,.145,.075],RED=[.60,.06,.03]

// A hundred cubes in one flat pane. For every spot of it the way of the light is
// followed: into the hole, through the front of the glass, off its three back
// faces and out again. PITCH is measured, the rest is published.
const PITCH=.0446,HOLE=.0203,GLASS=.019,RECESS=.019,DEPTH=1.4142*GLASS
const cubeCode=`
uniform mat3 cubeTurn;uniform vec3 cubeSoil,cubeAcross,cubeOver,cubeLight,cubeEarth;uniform vec2 cubePlace;
uniform vec4 cubeSelf; // the visitor's eye, and 1 while somebody stands there
uniform float cubeFloor,cubeSize,cubeBright;uniform sampler2D cubeMap;
varying vec2 cubeAt; // metres: x climbs the slope, y goes south
${soilCode}${SUIT}
float cubeRoll(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
// The Earth, as the sky draws it, a little plainer.
vec3 cubeGlobe(vec3 way,float blur){
  vec2 q=vec2(dot(way,cubeAcross),dot(way,cubeOver))/cubeSize;float r=length(q);
  if(dot(way,cubeEarth)<0.||r>1.+blur)return vec3(0.);
  vec3 n=vec3(q,sqrt(max(0.,1.-r*r)));
  float cl=cos(cubePlace.y),sl=sin(cubePlace.y),lat=asin(clamp(n.y*cl+n.z*sl,-1.,1.)),lon=cubePlace.x+atan(n.x,n.z*cl-n.y*sl);
  vec3 m=textureLod(cubeMap,vec2(lon/6.2831853+.5,.5-lat/3.14159265),1.5).rgb;
  float high=dot(n,cubeLight),day=smoothstep(-.02,.30,high)*(.35+.65*max(high,0.));
  vec3 e=mix(mix(vec3(.013,.040,.105),vec3(.2,.165,.09),m.r),vec3(.86,.88,.90),max(m.g,m.b*.8))+vec3(.045,.085,.165)*(1.+2.6*pow(1.-n.z,2.5));
  return e*day*.62*cubeBright*(1.-smoothstep(1.-blur,1.+blur,r));
}
// Light that comes from the direction 'way' to a point: black sky or lit ground,
// with every shadow that lies on it.
vec3 cubeWorld(vec3 from,vec3 way){
  if(way.y>-.01)return vec3(0.);
  vec3 g=from+way*((from.y-cubeFloor)/-way.y);
  float lit=moonEclipse(vec3(g.x,cubeFloor,g.z),vec3(0.,1.,0.),moonSun);
  return coatLamp*cubeSoil*vec3(1.,.985,.955)*moonSoil(moonSun.y,-way.y+.1,acos(clamp(dot(moonSun,-way),-1.,1.)))*mix(.03,1.,lit);
}
float cubeFront(float c){return .035+.965*pow(1.-c,5.);}
`
const cubeShade=`
  vec3 cubeGlow=vec3(0.);
  {
    vec3 ray=normalize(moonAt-cameraPosition),d=cubeTurn*ray;
    float px=max(length(fwidth(cubeAt))*.75,.00008),down=max(-d.y,.02);
    vec2 cell=floor(cubeAt/${PITCH}),c=(fract(cubeAt/${PITCH})-.5)*${PITCH};
    float hole=1.-smoothstep(${HOLE}-px,${HOLE}+px,length(c));
    // Bare aluminium between the holes, with a bright edge where each was cut.
    float lip=smoothstep(.0013+px,0.,abs(length(c)-${HOLE}));
    vec3 metal=mix(vec3(.34,.33,.32),vec3(.62),lip*.6),suit=coatSuit(moonAt,vec3(0.,1.,0.)*cubeTurn);
    diffuseColor.rgb=metal;metalnessFactor=.72;roughnessFactor=.42;cubeGlow=metal*.28*suit;
    if(hole>0.){
      vec2 q=c+d.xz/down*${RECESS};
      float on=1.-smoothstep(${GLASS}-px,${GLASS}+px,length(q));
      // The wall of the hole, then the white ring that holds the glass.
      float ring=smoothstep(${GLASS}-.0022-px,${GLASS}-.0022+px,length(q));
      vec3 wall=mix(vec3(.26,.21,.18),vec3(.60,.57,.53),on*ring);
      vec3 body=mix(wall,vec3(.030,.026,.024),on*(1.-ring)),glow=vec3(0.);
      if(on>0.&&ring<1.){
        float front=cubeFront(down);
        vec3 s=refract(d,vec3(0.,1.,0.),1./1.46);
        // Where on the front a ray would run straight into the corner, and where
        // this one comes out: as far from there, on the other side.
        vec2 m=s.xz*(${DEPTH.toFixed(5)}/s.y),e=2.*m-q,o=e+d.xz/down*-${RECESS};
        float spin=(mod(cell.x+cell.y,2.)<.5?0.:1.0472)+.08*(cubeRoll(cell)-.5);
        float back=(1.-smoothstep(${GLASS}-px,${GLASS}+px,length(e)))*(1.-smoothstep(${HOLE}-px,${HOLE}+px,length(o)));
        float edge=0.;
        for(int k=0;k<3;k++){
          float a=spin+float(k)*2.0944;vec2 w=vec2(cos(a),sin(a));
          // Below 43 degrees a face of the corner lets the light through.
          float x=abs(dot(s,vec3(w.x*.8165,.57735,w.y*.8165))),t=1.-2.1316*(1.-x*x);
          back*=t<=0.?1.:cubeFront(sqrt(t));
          // The three edges, and what the glass makes of them on the other side.
          vec2 r=w*${GLASS}-m*.5,l=q-m;
          float along=clamp(dot(l,r)/dot(r,r),-1.,1.);
          edge=max(edge,1.-smoothstep(.00022,.00022+px,length(l-r*along)));
        }
        vec3 seen=vec3(0.);
        if(back>.002&&cubeSelf.w>0.){
          // The ray comes back beside the one that went in, and meets the visor.
          vec3 shift=vec3(e.x-q.x,0.,e.y-q.y);shift-=d*dot(shift,d);shift=shift*cubeTurn;
          float bend=min(dot(shift,shift)/(.135*.135),.96);
          vec3 n=normalize(ray*sqrt(1.-bend)+shift/.135),way=reflect(-ray,n),at=cubeSelf.xyz+shift;
          // What the visor mirrors: this very tray in the middle, ground round it.
          vec3 u=cubeTurn*way,v=cubeTurn*(at-moonAt)+vec3(cubeAt.x,0.,cubeAt.y);
          vec2 hit=abs(v.xz+u.xz*(v.y/max(-u.y,.01)));
          float tray=step(u.y,-.01)*step(max(hit.x,hit.y),.235);
          seen=mix(cubeWorld(at,way),vec3(.0012),tray)*vec3(.95,.66,.27)*.82;
        }
        glow=seen*back*(1.-front)*(1.-front)*(1.-edge*.75);
        // The front itself mirrors four parts in a hundred. No two cubes lie
        // quite flat, so the Earth jumps from one to the next.
        vec3 flat_=normalize(vec3((cubeRoll(cell+3.)-.5)*.006,1.,(cubeRoll(cell+9.)-.5)*.006));
        vec3 way=reflect(d,flat_)*cubeTurn;
        glow+=front*(cubeGlobe(way,.12)+cubeWorld(moonAt,way));
        glow*=on*(1.-ring);
      }
      // The ground gives these holes hardly any light. What shows them in 5952 is
      // the white suit of the man with the camera, on the wall across from him.
      vec3 far=vec3(-d.x,.0001,-d.z)/max(length(d.xz),.01);
      glow+=body*(coatLamp*cubeSoil*.022+.75*mix(coatSuit(moonAt,far*cubeTurn),suit,on));
      diffuseColor.rgb=mix(diffuseColor.rgb,body,hole);metalnessFactor*=1.-hole;roughnessFactor=mix(roughnessFactor,.7,hole);
      cubeGlow=mix(cubeGlow,glow,hole);
    }
  }
  totalEmissiveRadiance+=cubeGlow;
`
// The film on the long side of the tray, as bright as it is in AS11-40-5952: a letter for
// every 6 by 7 millimetres, from the low end to the high end, in fifths of the light of
// the sunlit ground, with a for none. What stands in front of the film there was filled in
// from both sides.
const FILM=[
  'vjcddddddcdicdcfcdcccbccccccccccbcbccccccccccdddbcbcccccccbcccbffcccccccddddcdl',
  'feefeedeikkrilivjrfeekpgfefgedehiukdedcccddddcesghegefedefneimllzvfehjileegjdfu',
  'gfgeffedmrpgqoollnghhozghiijifgojlphffkkeeeeeeemqkjlikmhkmzjjkrsxvkmttpnfffnqnz',
  'gffffeedqxnhxznjkjillmoigiikjihiffhjhhmrflsjifegzjfptppnkkmmmlmwtootopslefenzwz',
  'gfihjjlmnnppqqkihijjjllijjmrnjijiiijlnjjknonopppppqppnmlijmmjmtzzwqummpmhfeezzz',
  'ffgfokjjihhhgghiiijkkkkmlorxlijjjkllnmmmmonqppppppplqjkmmoppponllllljkpmkkhfwzz',
  'fffhgghhhhhhihjkjjjijklmntytjijijmmlmmppportttttuuulxqjnrusppomlkjhgghqusopjkzz',
  'fghgfgghhhhiiiomiijikmmlpzzlhhiijnnmmnoonstrsrqpomlgxrlqzztnonmlkjihhhtzznigfzz',
  'hjhgghhiijjkkkonhijkmnmlozyniiiikonnmllnnzxptrqonmlgrtlvzyorqponlkjiiiszzsfhhvz',
  'ijkolonnmmlkkjomjlkmponmoropoiiklrpkkonmnzvotsqpnmlhmrpzzzosqponmlkjikrxznfjhuz',
  'jjjkghhhiiiiiikkkklqpnmmlmmopnmokppkntotrvzrvtsqpnmmkoszzqmnnnmmmmllmoppzpejkxz',
  'ggffcefghiklmmnqqrppsqsqqsrsrprstrtpijkjlkojjiihgffgdgfhijkkllmnopqsqstqrzmmouw',
  'bccccccbcbbbffffghihfdfhillmmmnpqpqsmgeeifghgggffffffjgcfcbbcccddddddcdfghnjgfb'
]


export function create(kit){
  const {T,ground,standing,sun,sky,regolith,patch,quality}=kit
  const n=(low,medium,high)=>quality==='high'?high:quality==='medium'?medium:low
  const {x:X,z:Z}=PLACE,turned=(x,z)=>[X+x*Math.cos(TURN)+z*Math.sin(TURN),Z-x*Math.sin(TURN)+z*Math.cos(TURN)]
  const FEET=[[-.15,-.23],[-.15,.23],[.45,-.2],[.45,.2]],under=[...FEET,[.15,0]].map(p=>ground.height(...turned(...p)))
  // On the slope no foot hangs more than two centimetres over the soil.
  const floor=Math.min(under.reduce((s,h)=>s+h/5,0),Math.min(...under)+.018)
  // Heights below were read with a zero that lies seven centimetres under the soil.
  const SINK=.070,group=new T.Group();group.name='reflector';group.position.set(X,floor-SINK,Z);group.rotation.y=TURN;group.visible=false;standing.add(group)
  const loan=borrow(T),{film,holes}=loan
  const near={floor,dust:.42,top:.09,deck:[turned(.17,0)[0],floor+.112-SINK,turned(.17,0)[1]],half:[.32,.31],shine:8,back:.055}
  const painted=coat(kit,near,{vertexColors:true,roughness:.55,map:holes,alphaTest:.5})
  const metal=coat(kit,near,{vertexColors:true,metalness:.56,roughness:.34,normalMap:film,normalScale:new T.Vector2(.18,.18)})
  const paint=heap(T),plain=heap(T),thin=heap(T),fine=quality!=='low'
  const {box,rod}=paint,at=m=>{paint.at(m);thin.at(m)},ball=(x,y,z,r,c,tall)=>paint.ball(x,y,z,r,c,n(5,8,12),tall)
  const white=(s,c=WHITE)=>paint.add(s,c,{spot:true}),foil=(s,c=SILVER)=>plain.add(s,c)
  // A square bar from a to b, h high and w wide.
  const beam=(a,b,h,w,c)=>{
    const p=new T.Vector3(...a),q=new T.Vector3(...b),l=p.distanceTo(q),m=new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(1,0,0),q.clone().sub(p).normalize()))
    at(m.setPosition(p.lerp(q,.5)));box(l+w*.25,h,w,0,0,0,c);at()
  }

  // --- The base: a flat white plate with its edge turned down ---
  const TOP=.112,LOW=.084,plate=[[-.146,-.306],[-.146,.312],[.336,.312],[.491,.160],[.491,-.155],[.336,-.306]]
  white(panel(T,plate.map(([x,z])=>[x,TOP,z])))
  plate.forEach((a,i)=>{const b=plate[(i+1)%6];white(panel(T,[[a[0],LOW,a[1]],[b[0],LOW,b[1]],[b[0],TOP,b[1]],[a[0],TOP,a[1]]]),i===1?[.30,.27,.24]:[.70,.68,.64])})
  box(.47,.08,.48,.125,.042,.003,DARK)
  box(.032,.0012,.010,-.129,TOP,-.122,RED);if(fine)ball(-.115,TOP+.001,.046,.0035,RED,.5)
  // A narrow shelf on the west side, and a black bar where the strut ends.
  box(.046,.003,.174,-.169,.1070,.026,[.72,.72,.70]);box(.003,.021,.174,-.1905,.0985,.026,[.42,.35,.29]);box(.046,.019,.003,-.169,.0985,.1125,[.60,.54,.48])
  box(.024,.027,.160,-.156,.1175,.132,[.040,.032,.025])
  if(fine){
    for(const [x,z] of [[.096,.169],[.216,.200],[.02,.285],[.27,.285],[.44,.10],[.44,-.09]])rod([x,TOP-.002,z],[x,TOP+.0028,z],.0042,{sides:7},[.42,.42,.41])
    // Dust and scuffs from the boots of the man who set it down.
    for(const [x,z,w,d,t] of [[.342,.238,.050,.0035,1.2],[.302,.262,.045,.0030,1.0],[.405,.198,.040,.0090,.75],[.23,.272,.130,.0030,.02],[.255,.292,.130,.0040,-.01],[.05,.292,.090,.0025,.01],[.12,.236,.050,.0025,.03]]){at(new T.Matrix4().makeRotationY(t).setPosition(x,TOP+.0002,z));box(w,.0006,d,0,0,0,[.33,.31,.285])}
    at()
  }
  // The sun compass: a pin at the southern edge, a sheet with marks and a round
  // bubble level. All are in 5952, but the marks are reconstructed.
  box(.098,.0014,.116,-.088,TOP+.0005,.250,[.82,.82,.80]);box(.036,.0010,.011,-.096,TOP+.0016,.200,[.42,.30,.13])
  const PIN=[-.0885,.302],SHADOW=.056
  thin.rod([-.090,TOP-.006,PIN[1]],[-.0865,.1735,PIN[1]],.0012,{sides:n(4,5,7)},[.12,.09,.07]);box(.013,.020,.004,-.090,.101,.3140,[.42,.38,.33])
  rod([-.095,TOP,.255],[-.095,.1285,.255],.0145,{sides:n(8,16,28)},[.20,.19,.18]);rod([-.095,.128,.255],[-.095,.1293,.255],.0118,{sides:n(8,14,24)},[.05,.055,.03]);rod([-.097,.129,.257],[-.097,.1298,.257],.0034,{sides:n(5,8,12)},[.42,.45,.30])
  // The marks stand round the pin. The long one is where its shadow fell when the
  // mirror was aimed: four degrees to the north of the plate's own west.
  if(fine){
    for(let i=0;i<8;i++){const a=.0645+(i-1)*.12,l=i===1?.016:i%2?.009:.006;at(new T.Matrix4().makeRotationY(-a).setPosition(PIN[0]-Math.cos(a)*(.046-l/2),TOP+.0013,PIN[1]-Math.sin(a)*(.046-l/2)));box(l,.0006,i===1?.0012:.0008,0,0,0,[.10,.09,.08])}
    at()
  }
  // Four cones carried the tray while it was folded flat. One of them is hidden.
  for(const [x,z] of [[-.036,-.208],[-.050,.095],[.270,.186],[.270,-.200]]){
    rod([x,TOP,z],[x,.221,z],.040,{sides:n(8,20,34),end:.0195},[.80,.80,.78]);if(fine)white(new T.TorusGeometry(.0105,.0038,n(4,6,8),n(8,12,18)).translate(x-.009,.232,z),[.78,.78,.76])
  }
  // The stay on each side: a white plate with two windows. Its western edge is an
  // arc, turned in under the tray. In 5952 it is as bright as the plate below, so it
  // must look a little toward the Sun. The strut runs from its top to the black bar.
  for(const k of [1,-1]){
    const turn=new T.Matrix4().makeTranslation(.125,0,k*.257).multiply(new T.Matrix4().makeRotationY(k*.10)).multiply(new T.Matrix4().makeTranslation(-.125,0,-k*.257))
    const z=k*.257,v=(x,y)=>new T.Vector2(x,y),arc=[[.079,.126],[.092,.155],[.0945,.200],[.092,.245],[.081,.285],[.060,.316]]
    const edge=new T.SplineCurve(arc.map(([x,y])=>v(x,y))).getPoints(n(5,10,18)),s=new T.Shape(edge)
    s.lineTo(.112,.362);s.absarc(.129,.356,.016,2.4,.4,true);s.splineThru([v(.160,.318),v(.171,.279),v(.1725,.227)]);s.lineTo(.170,.133);s.lineTo(.135,TOP);s.closePath()
    for(const [x,y,a,b] of [[.1265,.2375,.0235,.0265],[.1200,.1810,.0230,.0240],[.113,.302,.009,.009]]){const h=new T.Path();h.absellipse(x,y,a,b,0,Math.PI*2,true);s.holes.push(h)}
    white(new T.ExtrudeGeometry(s,{depth:.0025,bevelEnabled:false,curveSegments:n(4,9,16)}).translate(0,0,z-.00125).applyMatrix4(turn),[.78,.78,.76])
    for(let i=1;i<edge.length;i++){const a=edge[i-1],b=edge[i],o=z-k*.026,q=[[a.x,a.y,o],[a.x,a.y,z],[b.x,b.y,z],[b.x,b.y,o]],g=panel(T,k>0?q:q.reverse()).applyMatrix4(turn);paint.add(g,[.72,.71,.69],{spot:true,keep:true});paint.add(g,[.72,.71,.69],{spot:true,flip:true})}
    if(fine){
      at(turn);rod([.1355,TOP,z+k*.0022],[.1375,.330,z+k*.0022],.0008,{sides:4},[.32,.33,.36])
      box(.018,.006,.008,.113,.302,z+k*.001,[.09,.08,.07]);box(.006,.016,.008,.113,.302,z+k*.001,[.09,.08,.07])
      box(.024,.014,.010,.066,.274,z-k*.014,[.50,.49,.47]);box(.040,.004,.020,.118,TOP+.002,z,[.62,.62,.61]);at()
    }
    if(k<0)continue
    const top=[.129,.357,z-k*.012],foot=[-.150,.133,k*.064],mid=foot.map((c,i)=>c+(top[i]-c)*.44)
    rod(foot,mid,.0062,{sides:n(5,8,12)},[.075,.062,.052]);rod(mid,top,.0105,{sides:n(5,8,12)},[.105,.088,.072]);if(fine)rod(foot.map((c,i)=>c+(top[i]-c)*.42),foot.map((c,i)=>c+(top[i]-c)*.47),.0145,{sides:n(6,10,16)},[.050,.042,.036])
  }
  // The handle by which it was carried: a flat bar with raised edges, bent over
  // the high side, with a gusset at its foot. No photograph shows its northern foot, so
  // that one simply ends at the edge of the plate.
  {
    const x=.437,way=[[.030,.187],[.407,.194],[.482,.119],[.479,-.163],[.404,-.238],[.086,-.232]].map(([y,z])=>[x,y,z])
    for(let i=1;i<way.length;i++){
      const a=way[i-1],b=way[i],o=i>2&&i<4?[0,1,0]:i<3?[0,b[2]-a[2]?.7:0,b[2]-a[2]?.7:1]:[0,i===4?.7:0,i===4?-.7:-1]
      const p=new T.Vector3(...a),q=new T.Vector3(...b),along=q.clone().sub(p),l=along.length(),up=new T.Vector3(...o),side=new T.Vector3().crossVectors(along.normalize(),up).normalize();up.crossVectors(side,along)
      at(new T.Matrix4().makeBasis(along,up,side).setPosition(p.lerp(q,.5)))
      // A bar in its own frame: x runs along it, y points out of the bow.
      thin.box(l+.004,.0030,.0085,0,-.0085,0,[.58,.545,.52]);for(const k of [-1,1])thin.box(l+.006,.0200,.0022,0,0,k*.0052,[1.080,1.076,1.064])
    }
    at()
    for(const k of [1,-1]){
      const z=k>0?.176:-.220,s=new T.Shape([[0,0],[.082,0],[.012,.074],[0,.078]].map(([a,b])=>new T.Vector2(a,b))),h=new T.Path();h.absarc(.026,.024,.0075,0,Math.PI*2,true);s.holes.push(h)
      white(new T.ExtrudeGeometry(s,{depth:.0025,bevelEnabled:false,curveSegments:n(3,6,10)}).rotateY(k*Math.PI/2).translate(x-.004,TOP,z),[.52,.50,.48])
    }
  }
  // The aiming pole: a dull olive channel out from the corner to a joint, then a
  // rod that rises to the west.
  {
    const j=[-.351,.143,-.290],b=[-.810,.534,-.290]
    beam([-.050,.151,-.290],[-.352,.146,-.290],.031,.022,OLIVE);beam([-.050,.1675,-.290],[-.330,.1625,-.290],.0025,.025,[.44,.38,.25]);rod(j,b,.0098,{sides:n(6,10,14)},[.24,.19,.10]);ball(...b,.0115,OLIVE)
    rod([j[0],j[1],j[2]-.017],[j[0],j[1],j[2]+.017],.014,{sides:n(6,10,16)},[.32,.25,.13]);ball(j[0],j[1]+.013,j[2]+.016,.005,[.75,.66,.42])
    box(.012,.044,.030,-.045,.144,-.289,[.52,.51,.49]);box(.036,.005,.013,-.206,.1705,-.286,WHITE);box(.034,.017,.004,-.195,.1345,-.277,[.36,.27,.14])
  }

  // --- The tray ---
  const lean=new T.Matrix4().makeRotationZ(TILT).setPosition(0,HIGH,0),S=.23,DEEP=.104,OUT=S+.009
  at(lean)
  box(S+OUT-.004,.004,OUT*2-.006,.004,-DEEP,0,GREY)
  // The west side is smooth and dull. The others wear silver film with creases. Its
  // upper edge leans out, two brown bands under a grey lip. In 5952 the west side is
  // twice as bright as the ground, and the handle four times, so both glow a little.
  white(panel(T,[[-S,-DEEP,-OUT],[-S,-DEEP,OUT],[-S,-.004,S+.001],[-S,-.004,-S-.001]]).applyMatrix4(lean),[1.028,1.026,1.021])
  const quilt=seed=>{const big=folds(seed,{size:.055,depth:.0040}),small=folds(seed+5,{size:.019,depth:.0013});return (u,v)=>Math.min(1,Math.min(v+.012,.064-v)*45)*(big(u,v)+small(u,v)+.0030)}
  const side=([ax,az],[bx,bz],seed)=>{
    const edge=(v,o)=>v===-S?v:Math.sign(v)*(S+o),row=(y,o)=>[[edge(ax,o),y,edge(az,o)],[edge(bx,o),y,edge(bz,o)]]
    if(seed)foil(sheet(T,[...row(-DEEP,.009),...row(-.040,.0085).reverse()],{nx:n(7,18,34),ny:n(2,4,6),lift:quilt(seed)}).applyMatrix4(lean))
    for(const [y0,o0,y1,o1,c] of [[-.040,.0085,-.0285,.0058,[.46,.39,.345]],[-.0285,.0058,-.0270,.0055,[.11,.093,.085]],[-.0270,.0055,-.0165,.0030,[.50,.425,.375]],[-.0165,.0030,-.0140,.0030,[.055,.048,.044]],[-.0140,.0030,0,.0020,[.35,.33,.325]]])white(panel(T,[...row(y0,o0),...row(y1,o1).reverse()]).applyMatrix4(lean),c)
  }
  side([-S,OUT],[OUT,OUT]);side([OUT,OUT],[OUT,-OUT],42);side([OUT,-OUT],[-S,-OUT])
  // The Sun only grazes the long sides, so each small fold there is lit or not. The
  // southern one is as photographed. The northern one is in no photograph: it has the same
  // film, darker, because it looks away from the Sun.
  const skin=(k,step,much)=>{
    const g=new T.BufferGeometry(),p=[],q=[],c=[],index=[],nu=78/step,nv=12/step,light=(i,j)=>(FILM[j*step].charCodeAt(i*step)-97)*.2
    for(let j=0;j<=nv;j++)for(let i=0;i<=nu;i++){
      const y=-.022-(DEEP-.022)*j/nv,l=light(i,j),w=Math.min(Math.max((l-.6)/.9,0),1),e=-.0225*l*much
      // A small fold stands out as far as it is bright. Between the folds a brown band shows.
      p.push(-S+(S+OUT)*i/nu,y,k*(S+Math.min(.009,.0045-(y+.022)*.22)+.0006+.0007*Math.max(l-1,0)));q.push(0,0,k);c.push(e*(1.21-.21*w),e*(.88+.11*w),e*(.92+.10*w))
      if(i===nu||j===nv)continue
      const a=j*(nu+1)+i,b=a+nu+1,t=Math.abs(l-light(i+1,j+1))<Math.abs(light(i+1,j)-light(i,j+1))?[a,b,b+1,a,b+1,a+1]:[a,b,a+1,a+1,b,b+1]
      index.push(...(k>0?t:t.reverse()))
    }
    for(const [name,v] of [['position',p],['normal',q],['color',c]])g.setAttribute(name,new T.Float32BufferAttribute(v,3))
    g.setIndex(index);white(g.applyMatrix4(lean),null)
  }
  skin(1,n(3,1,1),1);skin(-1,n(3,2,1),.45)
  ball(-.2275,-.0145,OUT-.003,.0062,[1.055,1.056,1.055],1.1) // one fold of it at the low corner
  // A pale edge round the face, a dark strip inside it, and red dots.
  for(const k of [-1,1]){
    box(S*2,.004,.0055,0,0,k*(S-.0025),[.34,.33,.32]);box(.0055,.004,S*2,k*(S-.0025),0,0,[.34,.33,.32])
    box(S*2,.001,.008,0,.0008,k*.2265,[.10,.095,.09]);box(.008,.001,S*2,k*.2265,.0008,0,[.10,.095,.09])
    for(const z of [-1,1])ball(k*(S-.003),.002,z*(S-.003),.0052,RED,.6)
    ball(OUT-.004,-.020,k*(OUT-.002),.0045,RED)
    // The lower edge of the film is bright from the plate below it, and at the upper
    // corner the film is folded over and meets the Sun.
    const flap=[[OUT-.007,-DEEP+.002,k*(OUT+.0110)],[OUT+.0100,-DEEP+.002,k*(OUT-.006)],[OUT+.0055,-.014,k*(OUT-.008)],[OUT-.024,-.014,k*(OUT+.0045)]]
    box(.153,.0060,.0040,-.086,-DEEP+.0030,k*(OUT+.0040),k>0?[1.066,1.066,1.064]:[.80,.77,.70]);white(panel(T,k>0?flap:flap.reverse()).applyMatrix4(lean),[.80,.80,.79])
    // Two brown plates where it is held, each with four screws, and a white latch with a hole.
    for(const [x,y,w,h,c] of [[.054,-.083,.046,.050,[.74,.68,.60]],[-.180,-.068,.044,.052,[.38,.30,.28]]]){
      box(w,h,.012,x,y,k*(OUT+.002),c)
      if(fine)for(const u of [-.0125,.0125])for(const v of [0,.0195])paint.disc([x+u,y+v,k*(OUT+.0083)],[0,0,k],.0044,7,[.15,.11,.10])
    }
    box(.013,.064,.009,.133,-.105,k*(OUT+.012),[.66,.66,.64]);if(fine){ball(.133,-.130,k*(OUT+.0155),.0040,DARK,1);box(.022,.020,.008,.152,-.076,k*(OUT+.010),[.36,.28,.25])}
  }
  at()
  lay(T,group,paint,painted);lay(T,group,plain,metal);lay(T,group,thin,painted,{clear:true})
  // The shadow of the pin is finer than the shadow map can show. So it is a black
  // line that turns with the Sun, as long as the plate is wide there.
  thin.box(SHADOW,.0003,.0024,-SHADOW/2,0,0,[0,0,0])
  const hand=lay(T,group,thin,painted,{clear:true});hand.name='shadow of the pin';hand.position.set(PIN[0],TOP+.0020,PIN[1])
  const point=()=>{const {x,z}=sun.direction;hand.rotation.y=Math.atan2(-x*Math.sin(TURN)-z*Math.cos(TURN),x*Math.cos(TURN)-z*Math.sin(TURN))}
  group.add(stout(T,[[[-.05,.151,-.290],[-.351,.146,-.290]],[[-.351,.143,-.290],[-.810,.534,-.290]]],quality))

  // --- The hundred cubes ---
  const s=sky.uniforms,uniforms={
    cubeTurn:{value:new T.Matrix3()},cubeSoil:{value:regolith.uniforms.soil.value},cubeEarth:{value:sky.earth},
    cubeAcross:s.across,cubeOver:s.over,cubeLight:s.light,cubePlace:s.place,cubeSize:s.size,cubeBright:s.bright,cubeMap:s.picture,
    cubeSelf:{value:new T.Vector4()},cubeFloor:{value:floor},coatSelf:loan.self,coatLamp:{value:sun.light}
  }
  const cube=new T.MeshStandardMaterial({roughness:.4,metalness:.5})
  cube.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,uniforms)
    shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 cubeAt;').replace('#include <begin_vertex>','#include <begin_vertex>\ncubeAt=position.xz;')
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>\n'+cubeCode).replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n'+cubeShade)
  }
  cube.customProgramCacheKey=()=>'cubes'
  patch(cube)
  const face=new T.Mesh(new T.PlaneGeometry(PITCH*10,PITCH*10).rotateX(-Math.PI/2).translate(0,.0012,0),cube)
  face.name='cubes';face.userData.clear=true;face.applyMatrix4(lean);group.add(face)
  group.updateMatrixWorld(true)
  // From the world to the pane. Nothing is stretched, so the turn alone will do.
  uniforms.cubeTurn.value.setFromMatrix4(face.matrixWorld).transpose()
  const solid=[]
  const shape=[{from:turned(.02,-.05),to:turned(.02,.05),r:.27,top:.56},{from:turned(.36,-.13),to:turned(.36,.13),r:.15,top:.43},{from:turned(-.25,-.29),to:turned(-.80,-.29),r:.03,top:.50}]
  const spot=(id,x,y,z,r,name,line,source,kind)=>{const [wx,wz]=turned(x,z);return {id,x:wx,y:floor-SINK+y,z:wz,r,name,line,source,kind,from:TIMES.down}}
  const LASER='https://ilrs.gsfc.nasa.gov/missions/satellite_missions/current_missions/ap11_reflector.html',HAND='https://www.nasa.gov/wp-content/uploads/static/history/alsj/a11/a11EASEPHandbkCrew.pdf'
  const spots=[
    spot('reflector',.02,.40,0,.36,'The mirror for lasers','A hundred corners of glass send a beam back exactly where it came from, and lasers on Earth still use them.','AS11-40-5952. '+LASER,'photographed'),
    spot('reflector-cubes',-.06,.44,.02,.16,'What a corner shows','Stand on the Earth’s side and look in: each cube shows you your own visor, and one of them may catch the Earth.','Traced through glass of the published size: '+LASER+'. What is mirrored is calculated.','reconstructed'),
    spot('reflector-tilt',.13,.30,.26,.12,'Tilted toward home','It leans 25 degrees to the west, because the Earth hangs almost still over that side of the sky.','Measured on AS11-40-5952: it faces 265 degrees from true north and 64.5 up. The mean Earth is at 268 and 66.','measured'),
    spot('reflector-pin',-.09,.13,.29,.09,'A pin and its shadow','The crew turned the whole mirror until the shadow of this pin fell on a mark, made for this place and this day.','The pin and its plate are in AS11-40-5952. How it was used, and that it stood level to half a degree: https://an.rsl.wustl.edu/apollo/data/a11/stationLM/lrr/docs/lrr_psr.pdf. The marks are reconstructed.','photographed')
  ]
  return {
    group,solid,spots,feet:FEET.map(p=>[...turned(...p),floor]),
    // Where no stone of ours may lie: x, z and how many metres round it.
    clear:[[.05,0,.38],[.36,0,.36],[-.55,-.29,.2]].map(([x,z,r])=>({x:turned(x,z)[0],z:turned(x,z)[1],r})),
    time(t){
      const here=t>=TIMES.down
      if(group.visible!==here){group.visible=here;solid.length=0;if(here)solid.push(...shape);sun.touch()}
    },
    update(dt,view){
      const e=view?.camera?.matrixWorld.elements
      if(!group.visible||!e)return
      loan.meet(view,sun);point()
      uniforms.cubeSelf.value.set(e[12],e[13],e[14],view.here?1:0)
    },
    dispose(){group.traverse(o=>{o.geometry?.dispose();o.material?.dispose()});group.removeFromParent();loan.back()}
  }
}
