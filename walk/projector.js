import {visibility,particles,company} from './light.js'
import {patina,wear} from './patina.js'
import {merge} from './merge.js'
import {box} from './shadow-ware.js'
// Original mechanical exhibit. Coordinates in metres, Y up, print faces +Z.
// The viewer supplies the video and retains exclusive ownership of playback.
const PI=Math.PI, tau=2*PI, speed=.00762*24
const glassY=1.36, glassZ=-.42
const reels=[[-.204,.14],[.204,.09]]
const metal={
  case:[0x314139,.17,.38], black:[0x181a1b,.26,.39], key:[0x272420,.24,.41],
  recess:[0x09090a,.03,.86], felt:[0x251807,.04,.91], iron:[0x58575b,.69,.42],
  ivory:[0xded2ae,.13,.48], bronze:[0xbe8051,.74,.33], brass:[0xe7bb75,.83,.28],
  satin:[0xd6ccba,.77,.29], steel:[0xa7aeb1,.81,.33], wound:[0x462215,.26,.28],
  wire:[0x211e1b,.12,.61], red:[0xb03e1c,.13,.32], amber:[0xff960f,0,.3,1],
  slate:[0x201f1d,.25,.52], silver:[0xe0d6c4,.89,.21], lens:[0x626685,.84,.12]
}

// Shared material attributes permit one draw per independently moving assembly.
// Parts are baked to the local frame once. No extra renderer, render target or
// environment-light change leaks out to the host room.
// Reels and rollers are in the same drawing. Each corner knows the axle that it
// turns about, and the shader turns it.
function batch(T,parent,material,name){
  const points=[],normals=[],tones=[],finish=[],axles=[],indices=[]
  let axle=[0,0,0]
  const colours=Object.fromEntries(Object.entries(metal).map(([id,[hex]])=>[id,new T.Color(hex)]))
  const transform=new T.Matrix4(),seat=new T.Vector3(),q=new T.Quaternion(),scale=new T.Vector3(1,1,1)
  // Screws, ribs and rings repeat. Each shape is made once and read from there.
  const shapes=new Map(),shape=(name,...size)=>{
    const key=name+size
    if(!shapes.has(key))shapes.set(key,new T[name](...size))
    return shapes.get(key)
  }
  const axes={x:new T.Vector3(1,0,0),y:new T.Vector3(0,1,0),z:new T.Vector3(0,0,1)}
  // What follows turns about this axis along x, as number 'which'. Nothing turns as 0.
  function spin(y=0,z=0,which=0){axle=[y,z,which]}
  function part(geometry,surface,x=0,y=0,z=0,rotation,edge=0){
    q.identity()
    if(typeof rotation==='string')q.setFromUnitVectors(axes.y,axes[rotation])
    else if(rotation?.isQuaternion)q.copy(rotation)
    else if(rotation)q.setFromEuler(new T.Euler(...rotation))
    const e=transform.compose(seat.set(x,y+axle[0],z+axle[1]),q,scale).elements
    const p=geometry.attributes.position.array,n=geometry.attributes.normal.array
    const first=points.length/3
    const c=colours[surface], [,m,r,hot=0]=metal[surface]
    for(let i=0;i<p.length;i+=3){
      const X=p[i],Y=p[i+1],Z=p[i+2],u=n[i],v=n[i+1],w=n[i+2]
      points.push(e[0]*X+e[4]*Y+e[8]*Z+e[12],e[1]*X+e[5]*Y+e[9]*Z+e[13],e[2]*X+e[6]*Y+e[10]*Z+e[14])
      normals.push(e[0]*u+e[4]*v+e[8]*w,e[1]*u+e[5]*v+e[9]*w,e[2]*u+e[6]*v+e[10]*w)
      tones.push(c.r,c.g,c.b)
      finish.push(m,r,hot,edge);axles.push(axle[0],axle[1],axle[2])
    }
    if(geometry.index)for(const i of geometry.index.array)indices.push(i+first)
    else for(let i=0;i<p.length/3;i++)indices.push(i+first)
  }
  function block(surface,x,y,z,w,h,d,r=0,rotation){
    const bevel=Math.min(r,.48*Math.min(w,h,d))
    part(bevel?box(w,h,d,bevel):shape('BoxGeometry',w,h,d),surface,x,y,z,rotation,bevel>.002?1:0)
  }
  function cyl(surface,x,y,z,r,h,axis='x',segments=24,r2=r){
    part(shape('CylinderGeometry',r,r2,h,segments),surface,x,y,z,axis)
  }
  function rim(surface,x,y,z,rad,tube,axis='x',segments=48){
    const turn=axis==='x'?[0,PI/2,0]:axis==='y'?[PI/2,0,0]:null
    part(shape('TorusGeometry',rad,tube,4,segments),surface,x,y,z,turn)
  }
  function line(surface,a,b,r,n=8){
    const A=new T.Vector3(...a),B=new T.Vector3(...b)
    const mid=A.clone().lerp(B,.5)
    const rot=new T.Quaternion().setFromUnitVectors(axes.y,B.clone().sub(A).normalize())
    cyl(surface,mid.x,mid.y,mid.z,r,A.distanceTo(B),rot,n)
  }
  function screw(x,y,z,r=.005,side=1){
    cyl('iron',x,y,z,r*1.27,.002,'x',12)
    cyl('silver',x+side*.0012,y,z,r,.0022,'x',12)
    block('recess',x+side*.0024,y,z,.0006,r*.29,r*1.47,0,[Math.sin(y*15+z*41)*2,0,0])
  }
  function finishMesh(){
    const g=new T.BufferGeometry()
    for(const made of shapes.values())made.dispose()
    for(const [label,buffer,size] of [['position',points,3],['normal',normals,3],['ink',tones,3],['finish',finish,4],['axle',axles,3]])
      g.setAttribute(label,new T.Float32BufferAttribute(buffer,size))
    g.setIndex(indices)
    const mesh=new T.Mesh(g,material)
    mesh.name=name;parent.add(mesh)
    return mesh
  }
  return {part,block,cyl,rim,line,screw,spin,finishMesh}
}

function casting(T,uniforms){
  return new T.ShaderMaterial({uniforms,vertexShader:`
    attribute vec3 ink,axle;
    attribute vec4 finish;
    uniform float turns[9];
    varying vec3 paint,N,P,grain,facing;
    varying vec4 metal;
    void main(){
      paint=ink;metal=finish;facing=normal;
      grain=position-vec3(0.,axle.xy);
      float a=turns[int(axle.z+.5)];
      mat2 turn=mat2(cos(a),sin(a),-sin(a),cos(a));
      vec3 at=vec3(position.x,turn*grain.yz+axle.xy);
      P=(modelMatrix*vec4(at,1.)).xyz;
      N=mat3(modelMatrix)*vec3(normal.x,turn*normal.yz);
      gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
    }`,
    fragmentShader:`
      uniform mat4 inverseRig;
      uniform sampler2D film;
      uniform vec2 fit;
      uniform float live;
      varying vec3 paint,N,P,grain,facing;
      varying vec4 metal;
      ${wear}
      float hash(vec3 x){
        vec3 v=fract(x*.1031);
        v+=dot(v,v.yzx+31.32);
        return fract((v.x+v.y)*v.z);
      }
      float noise(vec3 x){
        vec3 a=floor(x);
        vec3 f=fract(x);f=f*f*(3.-2.*f);
        vec3 e=vec3(1.,0.,0.);
        return mix(
          mix(mix(hash(a),hash(a+e),f.x),mix(hash(a+e.yxy),hash(a+e+e.yxy),f.x),f.y),
          mix(mix(hash(a+e.yyx),hash(a+e+e.yyx),f.x),mix(hash(a+e.yyx+e.yxy),hash(a+1.),f.x),f.y),
          f.z);
      }
      // GGX highlights broaden on oxide and brushed parts. Solid-angle
      // enlargement approximates two strips in the exhibit case.
      vec3 illuminate(vec3 n,vec3 v,vec3 l,vec3 colour,vec3 spec,float alpha,float spread){
        vec3 h=normalize(v+l);
        float nl=max(0.,dot(n,l));
        float nv=max(.035,dot(n,v));
        float nh=clamp(dot(n,h),0.,1.);
        float a2=alpha*alpha+spread;
        float k=(alpha+.13)*.5;
        float f=1.-(1.-a2)*nh*nh;
        float d=a2/max(.00001,3.1415927*f*f);
        float vis=.25/((nv*(1.-k)+k)*(nl*(1.-k)+k));
        vec3 fres=spec+(1.-spec)*pow(1.-clamp(dot(v,h),0.,1.),5.);
        return nl*(colour*.31831+fres*vis*d);
      }
      void main(){
        vec3 point=(inverseRig*vec4(P,1.)).xyz;
        vec3 n=normalize(mat3(inverseRig)*N);
        vec3 v=normalize(mat3(inverseRig)*(cameraPosition-P));
        float micro=noise(grain*vec3(182.,350.,424.));
        float macro=noise(grain*vec3(19.,25.,13.));
        float tooth=1.-smoothstep(.0005,.004,length(fwidth(grain)));
        float patina=(macro-.45)*.16 + tooth*(micro-.5)*.24;
        // Paint goes first from outer edges, and there the iron shows. Hands keep
        // the handles, the latch and the focus ring bright. Dust lies where nobody
        // reaches: on the kick and on top of the lamp house.
        vec3 side=abs(normalize(facing));
        vec4 age=worn(grain+vec3(0.,1.,0.),normalize(facing));
        float corner=1.-max(side.x,max(side.y,side.z));
        float rub=metal.w*smoothstep(.05,.22,corner)*smoothstep(.6,.95,age.x+.35*age.w+.25*(1.-smoothstep(.05,.2,point.y)));
        vec3 pull=vec3(abs(point.x)-.262,point.y-.80,point.z*.5),latch=point-vec3(.1,1.41,-.105),ring=vec3(length(point.xy-vec2(0.,1.36))-.068,0.,point.z+.4);
        float hand=max(exp(-dot(pull,pull)*420.),max(exp(-dot(latch,latch)*500.),exp(-dot(ring,ring)*1800.)));
        float lie=age.z*(1.-hand)*max(smoothstep(1.44,1.5,point.y)*(1.-smoothstep(1.56,1.6,point.y)),1.-smoothstep(.14,.19,point.y));
        float m=mix(metal.x,max(metal.x,.72),rub)*(1.-.7*lie);
        float rough=clamp(metal.y+patina*.8+.26*age.y-.12*hand-.06*rub+.3*lie,.13,.89);
        vec3 dye=paint*(1.+patina)*mix(1.,age.x,.55-.45*hand)*(1.+.28*age.w+.3*hand);
        dye=mix(dye,vec3(.33,.32,.30),.47*rub);
        dye=mix(dye,vec3(.19,.17,.14),.55*lie);
        vec3 diffuse=dye*(1.-m);
        vec3 spec=mix(vec3(.042),dye,m);
        vec3 R=reflect(-v,n);
        float a=rough*rough;
        float facing=smoothstep(-.13,.21,n.y);
        float rim=pow(1.-max(0.,dot(v,n)),3.);
        float shade=clamp(.86+point.y*.12,.45,1.)*(.72+.28*smoothstep(.01,.26,point.y));
        if(point.y>1.037)shade*=.6+.4*smoothstep(1.04,1.16,point.y);
        float axial=smoothstep(.95,1.,abs(n.x));
        // The spin direction only affects the engraved rings. Their brushed
        // reflection streak stays locked to the room as the roll rotates.
        vec2 spindle=vec2(point.y-1.8,abs(point.z)-.204);
        float radius=length(spindle);
        float lathe=1.+.083*axial*cos(2050.*radius)*tooth;
        if(point.y>1.607&&radius<.18){
          if(abs(point.x)<=.0087&&abs(n.x)>.7){
            float wind=.86+.09*cos(2580.*radius)*tooth;
            float ribs=smoothstep(.09,.52,cos(6.*atan(grain.y,grain.z)));
            shade*=wind*(1.-.47*ribs);
          }
          if(abs(point.x)<.016&&m>.6&&radius>.03){
            vec2 dial=spindle/max(.001,radius);
            float streak=abs(dot(dial,normalize(vec2(.77,-.37)+v.yz*.44)));
            lathe*=.52+1.8*pow(streak,10.);
          }
        }
        // Gradual occlusion around the cast base, levellers and reel bearings.
        vec2 shoe=abs(point.xz+vec2(.048,0.))-vec2(.178,.28);
        float under=exp(-length(max(shoe,0.))*37.)*exp(-abs(point.y-1.052)*98.);
        shade*=1.-.69*under;
        vec2 cowling=abs(point.xz+vec2(.046,-.114))-vec2(.135,.143);
        shade*=1.-.83*exp(-length(max(cowling,0.))*26.)*exp(-abs(point.y-1.152)*72.);
        float contact=exp(-length(abs(point.yz-vec2(1.36,.119))-vec2(.128,.14))*37.);
        shade*=1.-.42*contact*smoothstep(.082,.142,point.x);
        float fan=exp(-abs(point.z-.331)*74.);
        shade*=1.-.59*fan*(1.-smoothstep(.088,.125,length(point.xy-vec2(-.042,1.365))));
        vec3 hot=illuminate(n,v,normalize(vec3(.61,.88,.21)),diffuse,spec,a,.012);
        vec3 cool=illuminate(n,v,normalize(vec3(-.8,.37,-.71)),diffuse,spec,a,.026);
        vec3 c=hot*vec3(2.72,2.08,1.58)+cool*vec3(1.32,1.65,2.02);
        vec3 env=mix(vec3(.082,.054,.038),vec3(.21,.232,.27),smoothstep(-.13,.53,R.y));
        float horizon=exp(-abs(R.y-.32)*8.);
        float left=pow(max(0.,dot(R,normalize(vec3(.72,.39,-.4)))),9.);
        env+=vec3(1.,.82,.58)*(horizon*.65+left*.75);
        c+=diffuse*mix(vec3(.092,.071,.064),vec3(.24,.22,.213),facing)+spec*env*lathe;
        c+=rim*mix(vec3(.048,.042,.032),env*.43,m);
        vec3 flare=texture2D(film,vec2(.5)+(vec2(-.02,.02)+n.xy*.14)*fit).rgb;
        c+=live*(diffuse+spec*.33)*flare*flare*max(.0,-n.z)*.84;
        float vents=smoothstep(.11,.155,point.x)*(1.-smoothstep(.035,.13,abs(point.z-.119)));
        c+=vec3(1.,.36,.065)*vents*exp(-abs(point.y-1.36)*11.)*.036*live;
        c*=shade*(.97+.03*macro);
        c+=metal.z*live*vec3(1.9,.41,.031);
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`})
}

function stand(s){
  const {block,cyl,rim,screw}=s
  // Four levelling feet, kick, floating cover, ventilation slots and latch.
  // Each foot is a rubber pad in an iron cup, on a rod through a bracket that
  // is outside the kick, where a spanner gets at the nuts.
  for(const a of [-1,1])for(const b of [-1,1]){
    const x=a*.285,z=b*.365
    cyl('wire',x,.005,z,.044,.010,'y',24)
    cyl('iron',x,.017,z,.030,.014,'y',24,.041)
    cyl('steel',x,.030,z,.017,.014,'y',16)
    cyl('steel',x,.078,z,.0095,.096,'y',12)
    cyl('steel',x,.0835,z,.0185,.012,'y',6)
    cyl('steel',x,.1105,z,.0185,.012,'y',6)
    block('iron',a*.272,.097,b*.350,.096,.014,.098,.003)
    block('iron',a*.279,.120,b*.300,.010,.052,.05,.002)
  }
  block('black',0,.093,0,.548,.079,.709,.013)
  block('iron',0,.145,0,.516,.036,.684,.008)
  block('case',0,.562,0,.465,.814,.615,.027)
  for(const side of [-1,1]){
    for(const z of [-.279,.279])block('steel',.221*side,.566,z,.028,.798,.022,.005)
    block('recess',.234*side,.565,0,.009,.738,.49,.004)
    block('slate',.24*side,.566,0,.016,.721,.473,.007)
    for(let j=0;j<14;j++){
      const y=.256+j*.0171
      block('recess',.249*side,y,0,.002,.009,.37)
      // Louvres are pressed out of the sheet itself and carry its paint.
      block('slate',.2505*side,y+.0045,0,.005,.0038,.368)
    }
    for(const y of [.226,.898])for(const z of [-.217,.217])screw(.248*side,y,z,.006,side)
    block('black',.25*side,.822,0,.012,.078,.172,.005)
    block('recess',.259*side,.822,0,.011,.066,.157,.005)
    block('steel',.265*side,.836,0,.009,.01,.14,.003)
    cyl('iron',side*.256,.762,0,.021,.018,'x')
    block('recess',side*.266,.762,0,.001,.022,.004)
    block('recess',0,.303,side*.308,.396,.01,.002)
    for(let j=0;j<5;j++){
      const z=.153-j*.076
      block('iron',z,.636,side*.309,.012,.558,.006,.002)
    }
  }
  block('black',0,.959,0,.504,.037,.666,.008)
  block('bronze',0,.979,0,.529,.009,.691,.003)
  block('key',0,1.012,0,.55,.063,.716,.013)
  block('wire',-.033,1.047,0,.451,.017,.648,.008)
  for(const z of [-.206,.19])for(const x of [-.161,.118]){
    cyl('black',x,1.069,z,.039,.035,'y')
    rim('bronze',x,1.077,z,.037,.003,'y')
  }
}

function mechanism(s){
  const {block,cyl,rim,screw,line}=s
  // A rigid casting carries the optical gate and the lamp on separate shoes.
  block('case',-.048,1.116,0,.382,.072,.594,.022)
  block('black',-.109,1.319,0,.191,.385,.553,.035)
  block('case',-.107,1.324,.005,.194,.366,.559,.032)
  block('case',-.046,1.355,.114,.34,.321,.322,.039)
  block('black',-.046,1.359,.29,.296,.29,.045,.011)
  block('case',-.042,1.366,.315,.256,.253,.026,.011)
  // Removable lamphouse access cover and vent caps.
  block('iron',.127,1.36,.119,.007,.254,.275,.003)
  block('black',.133,1.36,.119,.011,.248,.268,.005)
  for(let j=0;j<13;j++){
    const y=1.269+j*.015
    block('recess',.14,y,.116,.005,.009,.211)
    if(j>3&&j<10)block('amber',.143,y,.128,.001,.002,.132)
    block('iron',.143,y+.003,.115,.007,.003,.211)
  }
  for(const y of [1.254,1.468])for(const z of [.003,.234])screw(.138,y,z,.006)
  for(let i=0;i<10;i++)block('iron',-.031,1.517,.014+i*.023,.245,.016,.01,.003)
  // Round fan grille on the rear. The motor axis coincides with its hub.
  cyl('recess',-.042,1.365,.333,.109,.011,'z',48)
  for(let j=0;j<8;j++)rim('steel',-.042,1.365,.34,.03+j*.011,.00125,'z',36)
  for(let j=0;j<6;j++){
    const a=j*tau/6
    line('iron',[-.042,1.365,.34],[-.042+Math.cos(a)*.108,1.365+Math.sin(a)*.108,.34],.0024)
  }
  cyl('case',-.042,1.365,.343,.03,.01,'z')
  // Gate carriers and spring latch.
  block('black',0,1.363,-.103,.121,.156,.1,.018)
  block('iron',0,1.349,-.164,.154,.172,.045,.016)
  block('black',0,1.355,-.196,.127,.127,.034,.012)
  block('brass',.076,1.363,-.136,.006,.142,.018,.002)
  for(const y of [1.308,1.413])screw(.08,y,-.137,.004)
  cyl('iron',.081,1.38,-.098,.018,.033,'x')
  block('satin',.103,1.411,-.103,.014,.073,.012,.005,[-.21,0,0])
  cyl('black',.108,1.452,-.112,.013,.026,'x')
  // A shift objective sends the picture above its horizontal axis.
  for(const [radius,depth,z,type] of [
    [.062,.050,-.238,'black'],[.063,.006,-.264,'steel'],[.059,.018,-.276,'bronze'],
    [.065,.056,-.31,'key'],[.067,.004,-.34,'brass'],[.058,.035,-.36,'iron'],
    [.063,.016,-.384,'black'],[.068,.017,-.4,'brass'],[.069,.011,-.414,'black'],
    [.064,.004,-.419,'silver'],[.059,.004,-.422,'recess'],[.052,.004,-.425,'lens']
  ])cyl(type,0,glassY,z,radius,depth,'z',56)
  for(const z of [-.428,-.396,-.38,-.28])rim(z===-.428?'bronze':'silver',0,glassY,z,z===-.428?.05:.059,.00165,'z',56)
  for(let j=0;j<48;j++){
    const a=j*tau/48
    block('iron',.065*Math.cos(a),glassY+.065*Math.sin(a),-.311,.0035,.004,.049,0,[0,0,a])
  }
  // Ventilation slots in the cast side wall.
  for(let i=0;i<17;i++)block('recess',.143,1.117,(i-8)*.027,.008,.065,.009,.002)
  for(const side of [-1,1]){
    block('satin',-.177,1.552,side*.112,.03,.088,.019,.003)
    cyl('black',-.161,1.53,side*.112,.012,.018,'x',16)
    screw(-.15,1.53,side*.112,.0048)
    cyl('bronze',-.177,1.593,side*.097,.018,.013,'z',18)
  }
  block('black',-.177,1.59,0,.038,.032,.197,.012)
  for(let j=0;j<4;j++)rim('iron',-.19,.905,.312+j*.007,.012,.002,'z',16)
  cyl('iron',-.19,.902,.312,.024,.017,'z',18)
  cyl('black',-.19,.902,.322,.018,.01,'z',18)
  cyl('black',-.19,1.148,.333,.014,.021,'z',18)
  for(const y of [1.132,1.472])for(const z of [-.213,.21])screw(-.213,y,z,.007,-1)
  for(let j=0;j<13;j++)block('iron',-.214,1.215+j*.014,0,.015,.003,.34)
  for(const x of [-.19,-.123])cyl('black',x,1.148,.307,.021,.037,'z')
  let prev
  for(let i=0;i<=20;i++){
    const a=i/20
    const bend=Math.min(1,Math.min(a,1-a)*3)
    const v=[-.19-.18*Math.sin(bend*PI*.5),1.147-.244*(.5-.5*Math.cos(a*PI)),.333+.038*Math.sin(PI*a)*(1-a)-.009*a]
    if(prev)line('wire',prev,v,.008)
    prev=v
  }
  // Two supported reel arms. Each spindle runs to the centre of a reel.
  for(const [z] of reels){
    const a=z<0?-1:1
    const A=[-.129,1.437,.021*a],B=[-.129,1.8,z]
    line('iron',A,B,.034,16)
    line('satin',[-.101,A[1],A[2]],[-.101,B[1],B[2]],.0075,12)
    cyl('case',-.138,A[1],A[2],.048,.16)
    cyl('satin',-.137,1.8,z,.039,.09)
    cyl('black',-.056,1.8,z,.023,.128)
    cyl('bronze',-.095,1.8,z,.035,.012)
    cyl('brass',.025,1.8,z,.015,.027)
    cyl('black',.045,1.8,z,.01,.012)
    screw(.052,1.8,z,.005)
  }
}

// The side of a reel, with its six openings.
function spokes(T){
  const plate=new T.Shape()
  for(let j=0;j<48;j++){
    const a=j*tau/48
    if(!j)plate.moveTo(.177,0)
    else plate.lineTo(.177*Math.cos(a),.177*Math.sin(a))
  }
  plate.closePath()
  for(let i=0;i<6;i++){
    const angle=i*tau/6
    const hole=new T.Path()
    const v=(radius,theta)=>[radius*Math.cos(theta+angle),radius*Math.sin(theta+angle)]
    hole.moveTo(...v(.159,-.31))
    hole.absarc(0,0,.159,angle-.31,angle+.31,false)
    hole.quadraticCurveTo(...v(.159,.43),...v(.146,.382))
    hole.lineTo(...v(.068,.246))
    hole.quadraticCurveTo(...v(.055,.205),...v(.055,.123))
    hole.absarc(0,0,.055,angle+.123,angle-.123,true)
    hole.quadraticCurveTo(...v(.055,-.205),...v(.068,-.246))
    hole.lineTo(...v(.146,-.382))
    hole.quadraticCurveTo(...v(.159,-.43),...v(.159,-.31))
    plate.holes.push(hole)
  }
  return new T.ExtrudeGeometry(plate,{curveSegments:4,depth:.0016,
    bevelThickness:.00055,bevelSize:.0005,bevelSegments:1})
}

function bobbin(T,s,flange,z,r,which){
  const {part,cyl,rim,screw}=s
  s.spin(1.8,z,which)
  for(const side of [-1,1]){
    part(flange,'satin',side*.012-.0008,0,0,[0,PI/2,0])
    rim('silver',side*.012,0,0,.177,.0025,'x')
    rim('iron',side*.013,0,0,.16,.0012,'x')
    rim('bronze',side*.013,0,0,.047,.0018,'x',24)
    cyl('iron',side*.015,0,0,.038,.009)
    cyl('silver',side*.021,0,0,.029,.009)
    cyl('black',side*.025,0,0,.02,.008)
    for(let j=0;j<6;j++)screw(side*.014,.041*Math.cos(j*tau/6),.041*Math.sin(j*tau/6),.0034,side)
  }
  cyl('wound',0,0,0,r,.017,'x',48)

  cyl('iron',0,0,0,.039,.03)
  s.spin()
}

function transport(T,parent,housing,uniforms){
  const guides=[
    [1.8,reels[0][0],reels[0][1],-1],
    [1.514,-.263,.021,-1],[1.475,-.143,.022,1],
    [1.217,-.158,.032,-1],[1.195,-.022,.036,-1],
    [1.196,.385,.023,-1],[1.516,.378,.019,-1],[1.8,reels[1][0],reels[1][1],-1]
  ]
  const drive=[]
  for(const [i,[y,z,r,sign]] of guides.slice(1,-1).entries()){
    const rotor=housing
    housing.cyl('black',-.04,y,z,r*.46,.114,'x')
    if(z>.28||z<-.23)housing.line('case',[-.06,y,z],[-.06,y-.07,z*.57],.015)
    housing.spin(y,z,3+i)
    rotor.cyl('iron',0,0,0,r,.018,'x',20)
    for(const s of [-1,1])rotor.cyl('satin',s*.011,0,0,r+.0025,.003,'x',20)
    rotor.cyl('black',.015,0,0,r*.78,.008,'x',18)
    rotor.cyl('brass',.022,0,0,r*.38,.012,'x',14)
    rotor.screw(.029,0,0,.004)
    rotor.block('ivory',.02,r*.57,0,.001,r*.24,.0035)
    housing.spin()
    drive.push({r,sign})
  }
  // Common tangents fix contact on both rollers. Sweep the web through the
  // intervening arc in the actual direction of wrap, with continuous pitch.
  const points=[],uv=[],indices=[]
  let distance=0,py,pz,angle
  function sample(y,z){
    const i=points.length/3
    if(i){
      distance+=Math.hypot(y-py,z-pz)
      indices.push(i-2,i-1,i,i,i-1,i+1)
    }
    for(const x of [-.008,.008]){
      points.push(x,y,z);uv.push(x>0?1:0,distance)
    }
    py=y;pz=z
  }
  for(let i=0;i<guides.length-1;i++){
    const [y,z,r,s]=guides[i],[Y,Z,R,S]=guides[i+1]
    const q=(r-s*S*R)/Math.hypot(Y-y,Z-z)
    const a=Math.atan2(Z-z,Y-y)-s*Math.acos(q)
    if(i===0)sample(y+r*Math.cos(a),z+r*Math.sin(a))
    else{
      const arc=s*((s*(a-angle)+tau)%tau)
      const n=Math.max(1,Math.ceil(Math.abs(arc)*11))
      for(let j=1;j<=n;j++){
        const t=angle+j*arc/n
        sample(y+r*Math.cos(t),z+r*Math.sin(t))
      }
    }
    angle=a+(s===S?0:PI)
    sample(Y+R*Math.cos(angle),Z+R*Math.sin(angle))
  }
  const strip=new T.BufferGeometry()
  strip.setAttribute('position',new T.Float32BufferAttribute(points,3))
  strip.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  strip.setIndex(indices)
  const print=new T.ShaderMaterial({uniforms,side:T.DoubleSide,
    vertexShader:`varying vec2 v;void main(){
      v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader:`varying vec2 v; uniform float advance;
      void main(){
        float phase=(v.y-advance)/.00762;
        float holes=1.-smoothstep(.08,.14,abs(abs(v.x-.5)-.402));
        float bar=1.-smoothstep(.065,.14,abs(fract(phase)-.5));
        if(holes*bar>.91&&fwidth(phase)<.58)discard;
        vec3 c=vec3(.052,.021,.014)*(.8+.9*holes+.26*bar);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`})
  const mesh=new T.Mesh(strip,print);mesh.name='Threaded 16 mm print'
  parent.add(mesh)
  return drive
}
const opticsVertex=`
  varying vec2 tex;
  varying vec3 point;
  uniform mat4 inverseRig;
  void main(){
    tex=uv;
    vec4 world=modelMatrix*vec4(position,1.);
    point=(inverseRig*world).xyz;
    gl_Position=projectionMatrix*viewMatrix*world;
  }`
const opticsHeader=`
${visibility}
  varying vec2 tex;
  varying vec3 point;
  uniform mat4 inverseRig;
  uniform sampler2D film;
  uniform vec2 size,fit;
  uniform vec3 centre;
  uniform float live,exposure;
  const vec3 origin=vec3(0.,1.36,-.42);
  vec3 gateSample(vec2 v){
    vec2 uv=(v-.5)*fit+.5;
    vec2 edge=abs(uv-.5);
    vec2 px=max(fwidth(uv),vec2(.0001));
    vec2 mask=1.-smoothstep(vec2(.5)-px,vec2(.5)+px,edge);
    return texture2D(film,clamp(uv,.002,.998)).rgb*mask.x*mask.y;
  }
  vec3 readFilm(vec2 v){
    return sRGBTransferEOTF(vec4(gateSample(v),1.)).rgb;
  }
  vec3 eye(){return (inverseRig*vec4(cameraPosition,1.)).xyz;}
  float random(vec2 p){
    vec3 a=fract(p.xyx*vec3(.1031,.103,.0973));
    a+=dot(a,a.yzx+33.33);
    return fract((a.x+a.y)*a.z);
  }
`
function lightSurface(T,parent,uniforms,name,geometry,code,settings){
  const mat=new T.ShaderMaterial({uniforms,vertexShader:opticsVertex,
    fragmentShader:opticsHeader+code+'\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}',
    ...settings})
  const mesh=new T.Mesh(geometry,mat)
  mesh.name=name;parent.add(mesh)
  return mesh
}

function show(T,parent,uniforms,w,h,d,y){
  const panel=lightSurface(T,parent,uniforms,'KSC projection',new T.PlaneGeometry(w,h),`
    void main(){
      vec2 u=tex*2.-1.;
      float falloff=max(.66,1.-.17*dot(u,u));
      vec3 image=readFilm(tex)*live*exposure*falloff;
      float warp=1.-smoothstep(.0005,.0023,length(fwidth(tex)));
      vec2 f=fract(tex*size*320.);
      float tooth=(.98+.02*sin(6.28318*f.x)*sin(6.28318*f.y));
      image*=mix(1.,tooth,warp)*lampVisibility(point+vec3(-4.35,0.,.15));
      image+=vec3(.0024,.0022,.0021);
      gl_FragColor=vec4(image,1.);
  `,{toneMapped:false})
  panel.position.set(0,y,-d)
  return panel
}

function beam(T,parent,uniforms,w,h,d,y){
  const shape=new T.BufferGeometry()
  const corners=[-1,-1, 1,-1, 1,1, -1,1]
  const p=[],ix=[]
  for(const t of [0,1]){
    for(let i=0;i<4;i++){
      p.push(corners[2*i]*(.034+t*(w*.5-.034)),glassY+(y-glassY)*t+
             corners[i*2+1]*(.025+t*(h*.5-.025)),glassZ-.012-(d+glassZ-.024)*t)
    }
  }
  for(let i=0;i<4;i++){
    const j=(i+1)%4
    ix.push(i,i+4,j+4, i,j+4,j)
  }
  ix.push(0,1,2,0,2,3,4,6,5,4,7,6)
  shape.setAttribute('position',new T.Float32BufferAttribute(p,3));shape.setIndex(ix)
  // Draw one exit face. The six inward half spaces recover the segment
  // inside the shaft even when the eye is inside it.
  const body=lightSurface(T,parent,uniforms,'Integrated projection beam',shape,`
    uniform float haze;
    void clipAt(float a,float b,inout float start){
      if(a<0.)start=max(start,-a/max(.000001,b-a));
    }
    void main(){
      vec3 E=eye();
      float a=(origin.z-E.z)/(origin.z-centre.z);
      float b=(origin.z-point.z)/(origin.z-centre.z);
      vec2 x=E.xy-mix(origin.xy,centre.xy,a);
      vec2 y=point.xy-mix(origin.xy,centre.xy,b);
      vec2 ax=mix(vec2(.034,.025),size*.5,a);
      vec2 by=mix(vec2(.034,.025),size*.5,b);
      float start=0.;
      clipAt(a,b,start);clipAt(1.-a,1.-b,start);
      clipAt(ax.x+x.x,by.x+y.x,start);clipAt(ax.x-x.x,by.x-y.x,start);
      clipAt(ax.y+x.y,by.y+y.y,start);clipAt(ax.y-x.y,by.y-y.y,start);
      vec3 entry=mix(E,point,clamp(start,0.,1.));
      float lengthInside=length(point-entry);\n      float coverage=0.;
      vec3 colour=vec3(0.);
      for(int i=0;i<8;i++){
        float f=(float(i)+.5)/8.;
        vec3 v=mix(entry,point,f);
        float t=(origin.z-v.z)/(origin.z-centre.z);
        vec2 p=(v.xy-mix(origin.xy,centre.xy,t))/mix(vec2(.068,.05),size,t);
        float edge=1.-smoothstep(.32,.49,max(abs(p.x),abs(p.y)));\n        edge*=lampVisibility(v+vec3(-4.35,0.,.15));coverage+=edge;
        vec2 fp=p*fit;
        float gateMask=1.-smoothstep(.489,.501,max(abs(fp.x),abs(fp.y)));
        vec3 source=textureLod(film,clamp(fp+.5,.002,.998),2.).rgb*gateMask;
        colour+=edge*(.079+source*source*.42)/(.073+2.7*t*t);
      }
      float angle=dot(normalize(point-E),normalize(centre-origin));
      float phase=.36+.64*pow(max(0.,-angle),3.);
      vec3 light=colour*vec3(1.,.935,.79)/8.;
      float head=1.-smoothstep(.0,.37,min(a+(b-a)*start,b));
      float opacity=1.-exp(-haze*lengthInside*phase*(.24+.40*head));
      opacity*=coverage*.125;\n      // Soften veiling glare across the field of the image. Near the
      // pupil the shaft should remain bright when approached head-on.
      if(point.z<E.z-.0001){
        vec2 onFilm=(E.xy+(point.xy-E.xy)*((centre.z-E.z)/(point.z-E.z))-centre.xy)/size;
        opacity*=.27+.73*smoothstep(.34,.53,max(abs(onFilm.x),abs(onFilm.y)));
      }
      gl_FragColor=vec4(min(light,vec3(1.8)),opacity*live);
  `,{transparent:true,side:T.BackSide,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false})
  body.renderOrder=3
  return body
}
function reflection(T,parent,uniforms,w,d){
  const floor=lightSurface(T,parent,uniforms,'Diffuse and polished film spill',
    new T.PlaneGeometry(w*1.53,d-.03),`
    uniform float bounce;
    void main(){
      vec3 e=eye();
      vec3 r=reflect(normalize(point-e),vec3(0.,1.,0.));
      if(r.z>=-.01||e.y<.001)discard;
      vec2 p=(point.xy+r.xy*(centre.z-point.z)/r.z-centre.xy)/size+.5;
      float grit=random(floor(point.xz*vec2(970.,41.)))-.5;
      float depth=(point.z-centre.z)/-centre.z;
      float mask=1.-smoothstep(.63,1.,abs(tex.x*2.-1.));
      mask*=smoothstep(0.,.041,depth)*(1.-smoothstep(.72,1.,depth));
      float light=1.-smoothstep(.36,.75,abs(tex.x-.5));
      vec3 image=vec3(0.);
      for(int i=0;i<7;i++){
        float dy=float(i)/6.-.5;
        vec2 st=p+vec2(grit*.014+dy*.034,dy*.227+grit*.05);
        vec2 uv=abs(st-.5);
        image+=readFilm(st)*(1.-smoothstep(.47,.54,max(uv.x,uv.y)))/7.;
      }
      vec3 back=readFilm(vec2(tex.x,.33))*.35+readFilm(vec2(.46,.58))*.3+readFilm(vec2(.63,.68))*.35;
      float fres=1.-abs(r.y);
      vec3 c=image*(.38+.42*grit)*(.42+.58*fres)+back*light*.37/(1.+12.*depth*depth);
      gl_FragColor=vec4(c,clamp(mask*bounce*live,0.,1.));
  `,{transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false})
  floor.rotation.x=-PI/2
  floor.position.set(0,.0035,-d*.5)
  return floor
}

function tag(T,parent,housing){
  if(typeof document==='undefined')return
  const canvas=document.createElement('canvas')
  canvas.width=768;canvas.height=236
  const c=canvas.getContext('2d')
  c.fillStyle='#ac9b78';c.fillRect(0,0,768,236)
  c.lineWidth=4;c.strokeStyle='#271f16';c.fillStyle='#30251a'
  c.strokeRect(14,14,740,208)
  c.fillRect(62,129,644,3)
  c.font='italic 86px Georgia, serif';c.fillText('Soundings',61,104)
  c.font='bold 35px monospace';c.fillText('16 mm',602,102)
  c.font='bold 31px monospace';c.fillText('EXHIBITION   /   FILM TRANSPORT',66,185)
  const ink=new T.CanvasTexture(canvas);ink.colorSpace=T.SRGBColorSpace;ink.anisotropy=4
  const mat=new T.MeshBasicMaterial({map:ink,color:0xb0a494}),faces=[]
  for(const sign of [-1,1]){
    housing.block('bronze',.25*sign,.634,0,.005,.106,.333,.002)
    faces.push(new T.PlaneGeometry(.318,.098).rotateY(sign*PI/2).translate(.253*sign,.634,0))
    for(const z of [-.151,.151])housing.screw(.254*sign,.634,z,.0032,sign)
  }
  parent.add(new T.Mesh(merge(faces),mat))
  return ink
}

function support(s,w,h,d,y){
  const {block,cyl}=s
  block('recess',0,y,-d-.037,w+.157,h+.145,.066,.011)
  for(const sign of [-1,1]){
    block('slate',sign*(w/2+.033),y,-d,.061,h+.124,.035,.01)
    block('bronze',sign*(w/2+.069),y,-d+.009,.006,h+.124,.021,.002)
    block('slate',0,y+sign*(h/2+.033),-d,w+.062,.062,.035,.009)
    block('iron',0,y+sign*(h/2+.067),-d,w+.145,.006,.021,.001)
    for(let j=0;j<=6;j++)cyl('satin',sign*(w/2+.033),y+h*(j/6-.5),-d+.017,.006,.004,'z',12)
  }
}

export function projector(T,videoTexture,options={}){
  let video=videoTexture?.image
  if(!videoTexture?.isVideoTexture || !video || videoTexture.colorSpace!==T.SRGBColorSpace)
    throw new TypeError('A playing sRGB VideoTexture is required')
  const {distance:d=6.8,width:w=5.4,centreY:y=2.08,
    aspect=(video.videoWidth&&video.videoHeight?video.videoWidth/video.videoHeight:640/298),
    beam:useBeam=true,screen:useScreen=true,spill:useFloor=true,
    haze=.52,bounce=.46,exposure=1.23}=options
  const h=w/aspect
  if(![d,w,y,aspect,haze,bounce,exposure].every(Number.isFinite) ||
     d<1.4 || w<.4 || h<.24 || y<h/2+.08 || haze<0 || bounce<0 || exposure<0)
    throw new RangeError('Invalid projector dimensions or radiance')
  const group=new T.Group(),machine=new T.Group()
  group.name='Shadow optical bench';machine.name='16 mm film transport'
  group.add(machine)
  const uniforms={film:options.gate.texture,fit:options.gate.fit,inverseRig:{value:new T.Matrix4()},live:{value:1},
    advance:{value:0},size:{value:new T.Vector2(w,h)},centre:{value:new T.Vector3(0,y,-d)},
    airTime:{value:0},turns:{value:new Float32Array(9)},patinaMap:{value:patina()},...company,haze:{value:haze},bounce:{value:bounce},exposure:{value:exposure}}
  const mat=casting(T,uniforms)
  const housing=batch(T,machine,mat,'Optical bench and cabinet')
  stand(housing);mechanism(housing)
  const plaque=tag(T,machine,housing)
  const flange=spokes(T)
  reels.forEach(([z,r],i)=>bobbin(T,housing,flange,z,r,i+1))
  flange.dispose()
  const rollers=transport(T,machine,housing,uniforms),turns=uniforms.turns.value
  housing.finishMesh()
  const pupil=lightSurface(T,machine,uniforms,'Projection objective',
    new T.CircleGeometry(.048,48),`
      void main(){
        vec2 st=tex-.5;
        float radius=length(st);
        vec3 ray=normalize(eye()-point);
        float align=pow(max(0.,dot(ray,normalize(centre-origin))),17.);
        vec3 bright=readFilm(.5+st*.63);
        vec2 shift=vec2(-ray.x,ray.y);
        vec2 glass=st+.22*shift;
        float shade=1.-smoothstep(.25,.47,radius);
        vec3 ring=vec3(.056,.17,.24)*(1.-smoothstep(0.,.013,abs(radius-.438)));
        vec3 fringe=.38+.35*cos(17.*length(glass)+vec3(0.,.9,1.7));
        vec3 c=vec3(.008,.013,.018)+fringe*.065;
        c+=live*(vec3(.94,.638,.328)+bright*.41)*(.26+.91*align)
           *(1.-smoothstep(.097,.19,length(glass)));
        c+=vec3(.35,.53,.76)*exp(-length((st-vec2(.13,.203)+.16*shift)*vec2(3.,12.))*3.);
        c+=vec3(.19,.32,.48)*exp(-abs(length(glass)-.346)*97.);
        gl_FragColor=vec4(c*(.33+.67*shade)+ring,1.);
      `,{toneMapped:false})
  pupil.rotation.y=PI;pupil.position.set(0,glassY,glassZ-.01)
  const screen=useScreen?show(T,group,uniforms,w,h,d,y):null
  if(screen){
    const frame=batch(T,group,mat,'Mask and mounting bolts')
    support(frame,w,h,d,y)
    frame.finishMesh()
  }
  if(useBeam)particles(T,group,uniforms)
  const shaft=useBeam?beam(T,group,uniforms,w,h,d,y):null
  const spill=useFloor?reflection(T,group,uniforms,w,d):null
  const power=lampPower()
  let alive=true,last=video.currentTime,metres=0
  function update(dtSeconds,reduced=false){
    if(!alive)throw new Error('Projector already released')
    if(!Number.isFinite(dtSeconds)||dtSeconds<0)throw new RangeError('Use finite nonnegative seconds')
    group.updateWorldMatrix(true,false)
    uniforms.inverseRig.value.copy(group.matrixWorld).invert()
    if(!reduced)uniforms.airTime.value+=dtSeconds
    const now=video.currentTime
    let delta=now-last
    if(delta<0 && video.loop && Number.isFinite(video.duration))delta+=video.duration
    // A seek changes the picture but cannot snap the handles through the viewer.
    if(!video.seeking && delta>=0 && delta<=Math.max(.15,dtSeconds*2.5*Math.abs(video.playbackRate))){
      metres+=delta*speed
    }
    last=now
    uniforms.live.value=power(video,performance.now())
    uniforms.advance.value=metres%.00762
    for(let i=0;i<2;i++)turns[i+1]=(-metres/reels[i][1]+i*.481)%tau
    rollers.forEach(({r,sign},i)=>{turns[i+3]=sign*metres/r%tau})
  }
  function dispose(){
    if(!alive)return
    alive=false
    group.removeFromParent()
    const materials=new Set(),geometries=new Set()
    group.traverse(m=>{if(m.isMesh||m.isPoints){materials.add(m.material);geometries.add(m.geometry)}})
    for(const g of geometries)g.dispose()
    for(const m of materials)m.dispose()
    plaque?.dispose()
    group.clear()
  }
  update(0)
  function thread(texture,fit){
    uniforms.film.value=texture
    uniforms.fit.value.set(...fit)
    video=texture.image
    last=video.currentTime
    uniforms.live.value=1
  }
  return {group,machine,screen,shaft,spill,update,dispose,thread,
    hardware:(base,name)=>batch(T,base,mat,name),get metres(){return metres}}
}

// The illuminated surfaces all refer to the existing verified VideoTexture.
// Only the last presented end of this transfer can bridge a short loop seek.
export function lampPower(){
  let end=null,stamp=-Infinity
  return function sample(video,ms){
    if(video.error){
      end=null
      return 0
    }
    const t=video.currentTime
    if(video.readyState>=2){
      const tail=video.duration-t
      end=video.loop&&Number.isFinite(tail)&&tail>=0&&tail<=.1?video:null
      stamp=ms
      return 1
    }
    if(video===end&&video.readyState===1&&video.seeking&&video.loop&&!video.paused&&
       t>=0&&t<=.1&&ms>=stamp&&ms-stamp<=50)return 1
    end=null
    return 0
  }
}
