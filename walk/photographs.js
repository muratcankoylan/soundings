import {readRecord} from './records.js'
import {print} from './media.js'
import {spent} from './spent.js'
// The silver vault. All geometry is in local metres. The host owns the camera.
import {lexicon} from './words.js'
import {flock} from './flock.js'
import {emptyFrame} from './roll.js'
import {facing} from './develop.js'
import {patina} from './patina.js'
import {vertex,stone,traces} from './photographs-surface.js'
import {SIGN,bays,hours,letter} from './photographs-signs.js'
import {scanCode} from './moon/scan.js'
import {greenish} from './teal.js'
import {unaided} from './light.js'
const WORDS='89b051e67c28c19e8dc59aecc3d95d182b123ea1557d3106b81dfbd61f22782a'
const MANIFEST='c53b4f1b705cf0427685e15ac6bcc35b2934d8f8ebd2c7d06dd556d8a502e608'
const clamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,x))
const pi=Math.PI,TWO=pi*2,BAYS=17,LENGTH=2.6,LEAD=1.1,SPARE=64
const half=[2.15,3.72,3.92,2.21,2.68,4.22,3.76,3.03,2.02,3.33,4.14,2.94,2.13,3.06,4.23,3.56,2.26,3.48]
const depth=j=>-LEAD-j*LENGTH
const bank=(s,j)=>s*(half[j]+(s===1?.43*Math.sin(j*1.75):0))
const smooth=t=>t*t*(3-2*t)

function bytes(name,hash,signal){
  return readRecord(new URL(name,import.meta.url),hash,{signal})
}
async function jpeg(T,name,hash,w,h,signal,small){
  const picture=await print(hash,()=>bytes(name,hash,signal),{width:w,height:h,signal,small,room:'The Photographs'})
  return picture.hang()
}
// The two prints on the easel arrive while somebody watches the lift. Unpacked off
// the main thread they do not hold it up. They stay as they lie in the file, with
// the first row first.
async function unpacked(T,{src,sha,w,h},signal){
  const name='/media/'+src,blob=new Blob([await bytes(name,sha,signal)],{type:'image/jpeg'})
  const image=await globalThis.createImageBitmap?.(blob,{premultiplyAlpha:'none',colorSpaceConversion:'none'}).catch(()=>null)
  if(!image)return jpeg(T,name,sha,w,h,signal)
  if(image.width!==w||image.height!==h)throw Error('Image bounds '+sha)
  const map=new T.Texture(image)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  map.flipY=false;map.needsUpdate=true
  return map
}
function drop(map){map.dispose();map.image.close?.()}

// Two indexed triangles per print keep the ray result tied to its source.
function batch(T){
  const xyz=[],uv=[],indices=[],tones=[],corners=[]
  function quad(origin,u,v,[x,y,w,h],W,H,level=1){
    const o=xyz.length/3
    for(const [a,b] of [[0,0],[1,0],[1,1],[0,1]]){
      xyz.push(...origin.clone().addScaledVector(u,a-.5).addScaledVector(v,b-.5).toArray())
      uv.push((x+.5+(w-1)*a)/W,1-(y+.5+(h-1)*(1-b))/H)
      tones.push(level,level,level);corners.push(a,b)
    }
    indices.push(o,o+1,o+2,o,o+2,o+3)
  }
  function mesh(map,side=T.FrontSide){
    const shape=new T.BufferGeometry()
    for(const [k,a,w] of [['position',xyz,3],['uv',uv,2],['color',tones,3],['corner',corners,2]])
      shape.setAttribute(k,new T.Float32BufferAttribute(a,w))
    shape.setIndex(indices)
    const mesh=new T.Mesh(shape,new T.ShaderMaterial({
      side,vertexColors:true,uniforms:{map:{value:map},developed:{value:1},guideEdge:{value:0},air:{value:1}},
      vertexShader:`
        attribute vec2 corner;
        varying vec2 c,at;
        varying vec3 p,d;
        varying float level;
        void main(){
          c=corner;at=uv;level=color.r;
          p=position;
          d=cameraPosition-(modelMatrix*vec4(position,1.)).xyz;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader:`
        uniform sampler2D map;
        uniform float guideEdge,developed,air;
        varying vec2 c,at;
        varying vec3 p,d;
        varying float level;
        void main(){
          vec3 normal=normalize(cross(dFdx(d),dFdy(d)));
          float rim=pow(max(0.,1.-abs(dot(normal,normalize(d)))),3.);
          float edge=min(min(c.x,1.-c.x),min(c.y,1.-c.y));
          float veil=air*(1.-exp(-max(0.,length(d)-4.)*.024));
          // The back is bare fibre paper. It catches the lamps overhead as a print turns.
          float fibre=fract(sin(dot(floor(c*vec2(210.,190.)),vec2(12.9898,78.233)))*43758.5453);
          float lamp=.30+.70*pow(abs(dot(normal,normalize(vec3(.35,.80,.48)))),1.6);
          vec3 film=gl_FrontFacing?texture2D(map,at).rgb*developed:vec3(.80,.74,.62)*lamp*(.965+.035*fibre);
          // The lamps hang above the cases. Their light is a little weaker lower down.
          float falloff=1.-air*.19*(1.-smoothstep(.3,3.9,p.y));
          vec3 plate=film*level*falloff+vec3(.69,.74,.83)*rim*.030*air;
          plate+=guideEdge*vec3(1.,.62,.24)*(1.-smoothstep(.004,.014,edge));
          gl_FragColor=vec4(mix(plate,vec3(.011,.0135,.0155),veil),1.);
          #include <colorspace_fragment>
        }`
    }))
    // Pictures and writing are drawn first. No light is worked out for what they hide.
    mesh.renderOrder=-1
    return mesh
  }
  return {quad,mesh}
}
function paper(T,w,h){
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  const ctx=canvas.getContext('2d')
  const texture=new T.CanvasTexture(canvas)
  texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4
  return {texture,ctx}
}

export async function photographs(T,{reduced=false,credits={}}={}){
  const book=JSON.parse(new TextDecoder().decode(await bytes('./plates.json',MANIFEST)))
  const {side,rows,groups}=book
  const large=rows[1360]
  const [atlas,enlargement]=await Promise.all([
    jpeg(T,'./contact.jpg',book.atlas,side,side,undefined,1000),
    jpeg(T,'/media/'+large.src,large.sha,large.w,large.h)
  ])
  const root=new T.Group()
  root.name='Silver vault'
  const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
  const X=V(1),Y=V(0,1),Z=V(0,0,1)
  const mirror=new T.Matrix4(),scratch=new T.Object3D()
  const stats={printed:0,groups:groups.length,pressed:0,paired:0,failures:0,active:null,detail:0}
  const contacts=batch(T),ribbon=batch(T),inscriptions=batch(T),places=[],cast=[],barriers=[]
  // Under the cornice a line for each bay, in two columns, then the signs over the way in.
  const signs=bays(rows),paint=paper(T,2048,17*64+5*208+16)
  const lamp=new T.Color(1.6,1.03,.56),tube=new T.Color(1.05,1.28,1.34),high=new T.Color(.96,1.17,1.22)
  const bronze=0x806341,gun=0x474f52,brown=0x4a3224,black=0x18191b,brass=0xb28e5e,card=new T.Color(-1,0,0)
  // Each depth and radius also locates its pool of light on the floor.
  // Tilt is the difference in height from the centre to the rim in metres.
  // Choose anchor posts between the roof arches (spaced every 2.6 metres).
  const reels=[
    {z:-8,   radius:2.65,tilt: .58,rows:2,start:0,  anchor:2},
    {z:-18.8,radius:3.38,tilt: .66,rows:3,start:120,anchor:0},
    {z:-30.5,radius:2.47,tilt:-.52,rows:2,start:766,anchor:0},
    {z:-40.6,radius:3.02,tilt: .49,rows:3,start:984,anchor:2}
  ]
  // A tilted rim projects an ellipse, offset from the centre of its drum.
  const pools=[],chosen=new T.Vector2()
  const silver=new T.Color(.37,1.08,.93)
  const fold=half.map((_,j)=>new T.Vector2(bank(-1,j),bank(1,j))),glow=traces(T,rows),hung={value:0}
  const narrow=Math.min(...fold.flatMap(({x,y})=>[-x,y]))-.01
  const drawing=(kind='')=>new T.ShaderMaterial({
    vertexShader:vertex,fragmentShader:stone,
    defines:{REEL_COUNT:reels.length,WIDE:(7.89*large.w/large.h).toFixed(4),NARROW:narrow.toFixed(3),...(kind?{[kind]:1}:{})},
    uniforms:{inverseRoot:{value:mirror},patinaMap:{value:patina()},fold:{value:fold},reels:{value:pools},chosen:{value:chosen},
      ...(kind==='DECK'?{trace:{value:glow.map},earth:{value:enlargement},hung,alone:{value:0}}:{})}
  })
  function block(p,u,w,h,d,colour,target=cast){
    scratch.position.copy(p)
    scratch.rotation.set(0,Math.atan2(-u.z,u.x),0)
    scratch.scale.set(w,h,d);scratch.updateMatrix()
    target.push([scratch.matrix.clone(),colour])
  }
  function span(a,b,h,d,colour){
    const dir=b.clone().sub(a)
    scratch.position.copy(a).lerp(b,.5)
    scratch.quaternion.setFromUnitVectors(X,dir.clone().normalize())
    scratch.scale.set(dir.length(),h,d);scratch.updateMatrix()
    cast.push([scratch.matrix.clone(),colour])
  }
  // The room's own furniture keeps some places free for the receivers.
  function frame(list=cast){
    const m=new T.InstancedMesh(new T.BoxGeometry(1,1,1),drawing(list===cast?'':'MOVING'),list.length+(list===cast?SPARE:0))
    const c=new T.Color()
    m.count=list.length
    for(let i=0;i<list.length;i++){
      const [matrix,colour]=list[i]
      m.setMatrixAt(i,matrix);m.setColorAt(i,c.set(colour))
    }
    return m
  }
  function plate(b,i,p,u,size,level=1){
    const r=rows[i],a=r.w/r.h
    b.quad(p,u.clone().multiplyScalar(size*Math.min(1,a)),V(0,size/Math.max(1,a),0),r.crop,side,side,level)
  }
  function hang(i,p,u,n,width,slot,base,offset){
    places.push({p,u,n,width,slot,base,offset})
    plate(contacts,i,p,u,width)
  }
  const fittings=[],tabs=[]
  function wall(s,j){
    const rail=[],posts=[]
    fittings.push({rail,posts})
    const a=V(bank(s,j),0,depth(j)),b=V(bank(s,j+1),0,depth(j+1))
    const mid=a.clone().lerp(b,.5),w=a.distanceTo(b)
    const u=b.clone().sub(a).normalize().multiplyScalar(-s),n=u.clone().cross(Y)
    const pt=(x,y,h=0)=>mid.clone().addScaledVector(u,x).addScaledVector(n,h).setY(y)
    const bar=(x,y,z,dx,dy,dz,c)=>block(pt(x,y,z),u,dx,dy,dz,c)
    const k=places.length
    block(pt(0,2.215,-.095),u,w,4.39,.19,black,barriers)
    bar(0,.123,.033,w,.246,.095,gun)
    // The lamps stand in brass sockets, the upper one under a cover. From the aisle one
    // sees what they light, and of the lamps themselves no more than a line.
    const long=w-.46
    bar(0,.105,.090,w-.3,.016,.018,lamp)
    rail.push(cast.length-1)
    bar(0,4.323,-.041,w,.132,.332,bronze)
    bar(0,4.216,.176,long,.024,.030,lamp)
    rail.push(cast.length-1)
    bar(0,4.240,.176,long+.05,.014,.078,bronze)
    bar(0,4.2275,.2115,long+.05,.038,.007,bronze)
    bar(0,4.035,.01,w,.292,.047,brown)
    for(let c=-1;c<=1;c+=2){
      bar(c*(w/2-.138),.108,.092,.026,.032,.034,brass)
      bar(c*(long/2+.012),4.217,.176,.026,.036,.044,brass)
      bar(c*(long/2-.18),4.262,.100,.022,.020,.170,gun)
      bar(c*(w/2-.032),2.28,.046,.076,4.29,.146,gun)
      block(pt(c*(w/2-.047),2.28,.046),u,.092,4.29,.15,gun,barriers)
      bar(c*(w/2-.069),2.28,.122,.021,4.25,.034,bronze)
      posts.push(cast.length-1)
      for(let step=0;step<5;step++){
        const h=.272+.90*step
        bar(c*(w/2-.048),h,.119,.087,.093,.018,bronze)
        bar(c*(w/2-.048),h,.136,.039,.041,.017,brass)
        bar(c*(w/2-.048),h,.145,.004,.034,.004,brown)
      }
    }
    const pitch=(w-.175)/5
    for(let r=0;r<=8;r++){
      const y=.275+.45*r
      bar(0,y,.045,w-.1,.031,.102,r%4?gun:bronze)
      block(pt(0,y,.055),u,w-.1,.032,.11,gun,barriers)
      bar(0,y+.012,.102,w-.123,.009,.018,r%4?bronze:brass)
    }
    for(let c=0;c<5;c++){
      const x=(c-2)*pitch*(-s)
      if(c<4)bar(x-pitch*.5*s,2.075,.026,.016,3.59,.042,bronze)
      // Traverse back down each neighbouring column.
      for(let r=0;r<8;r++){
        const y=.50+.45*((c+j)%2?7-r:r)
        // The sheet lies on its card. The shader lets the card show round it by a hair.
        const {w:wide,h:high}=rows[places.length],a=wide/high
        bar(x,y,.0315,.383*Math.min(1,a)+.010,.383/Math.max(1,a)+.010,.007,card)
        bar(x,y,.012,pitch-.016,.419,.036,new T.Color(-2,.1915*Math.min(1,a),.1915/Math.max(1,a)))
        bar(x-.066,y-.207,.118,.127,.014,.024,brass)
        tabs.push(cast.length-1)
        hang(places.length,pt(x,y,.036),u,n,.383,w,mid,x)
      }
    }
    // The back comes last. What stands before it is already drawn, and hides most of it.
    bar(0,2.215,-.095,w,4.39,.19,black)
    const ctx=paint.ctx,row=k/40,left=Math.floor(row/17)*1024,top=row%17*64,labels=[...new Set(rows.slice(k,k+40).map(r=>groups[r.group]))]
    const line=names=>names.join(' · ').toUpperCase()
    ctx.save();ctx.translate(left,top)
    ctx.fillStyle='#291c15';ctx.fillRect(0,0,1024,64)
    ctx.fillStyle='#ffd690';ctx.font='bold 45px monospace'
    ctx.fillText(String(row+1).padStart(2,'0'),27,48)
    ctx.font='37px Georgia';ctx.fillStyle='#fff1cc'
    // A few bays span as many as six mission phases. Keep the labels
    // legible by splitting at the most even break between phase names.
    if(labels.length>1&&ctx.measureText(line(labels)).width>865){
      ctx.font='25px Georgia'
      let split=1,width=Infinity
      for(let j=1;j<labels.length;j++){
        const size=Math.max(ctx.measureText(line(labels.slice(0,j))).width,ctx.measureText(line(labels.slice(j))).width)
        if(size<width){split=j;width=size}
      }
      ctx.fillText(line(labels.slice(0,split)),124,27,735)
      ctx.fillText(line(labels.slice(split)),124,54,735)
    }else ctx.fillText(line(labels),124,46,735)
    ctx.font='30px monospace';ctx.fillText(String(k+1).padStart(4,'0'),898,44)
    ctx.restore()
    inscriptions.quad(pt(0,4.036,.042),u.clone().multiplyScalar(w-.2),V(0,.222,0),[left,top,1024,64],2048,2144)
    const x=bank(s,j),z=depth(j)
    span(V(x,4.29,z),V(5.2*s,6.04,z),.12,.16,gun)
    block(V(x,4.51,z),X,.17,.56,.184,gun)
    block(V(x,4.72,z),X,.19,.043,.206,brass)
    block(V(x,4.39,z),X,.198,.068,.211,bronze)
    span(V(x,4.44,z),V(5.2*s,6.50,z),.042,.055,bronze)
    span(V(x,4.49,z),V(5.2*s,6.55,z),.018,.027,brass)
  }
  for(const s of [-1,1])for(let j=0;j<BAYS;j++)wall(s,j)
  // Whoever walks in reads the front of a sign and is about to enter that bay. Whoever
  // walks back reads its other side. None hangs before the photograph on the end wall.
  signs.forEach((sign,i)=>letter(paint.ctx,sign,i%8*256,1088+Math.floor(i/8)*208,256,208))
  for(const s of [-1,1])for(let j=0;j<BAYS;j++){
    const x=bank(s,j)-s*(SIGN.off+SIGN.width/2),y=SIGN.bottom+SIGN.height/2,z=depth(j)
    block(V(bank(s,j)-s*.49,SIGN.bottom+SIGN.height+.050,z),X,1.0,.024,.030,gun)
    for(const c of [-1,1])block(V(x+c*.29,SIGN.bottom+SIGN.height+.021,z),X,.012,.050,.012,brass)
    block(V(x,y,z),X,SIGN.width+.016,SIGN.height+.016,.016,bronze)
    for(const face of [1,-1]){
      const i=(face>0?j:Math.max(0,j-1))+(s>0?BAYS:0)
      inscriptions.quad(V(x,y,z+face*.0095),V(face*SIGN.width),V(0,SIGN.height),[i%8*256,1088+Math.floor(i/8)*208,256,208],2048,2144,.54)
    }
  }
  fittings.push({rail:[],posts:[]})
  hang(1360,V(0,4.24,-47.43),X,Z,7.89,8.28,V(0,0,-47.43),0)
  stats.printed=places.length
  const ceiling=11.415
  block(V(0,ceiling/2,-47.67),X,12,ceiling,.29,black)
  // The Earth enlargement sits in a recessed mount with a continuous rebate.
  block(V(0,4.24,-47.478),X,8.08,8.15,.09,gun)
  for(const s of [-1,1])block(V(0,4.24+s*4,-47.423),X,7.94,.086,.088,bronze)
  for(const s of [-1,1]){
    block(V(3.85*s,ceiling/2,-.16),X,4.5,ceiling,.153,gun)
    block(V(3.85*s,5.5,-.16),X,4.5,11,.153,gun,barriers)
    block(V(s*1.665,1.65,-.243),X,.125,3.3,.12,bronze)
    block(V(s*1.665,1.555,-.307),X,.017,2.93,.027,tube)
    block(V(4.01*s,4.24,-47.423),X,.086,8.08,.088,bronze)
    block(V(3.986*s,4.24,-47.378),X,.023,8.08,.008,tube)
    fittings[34].posts.push(cast.length-1)
  }
  // The cases end two metres before the end wall. A panel closes the way behind them.
  const niche=s=>[V(bank(s,BAYS),0,depth(BAYS)),V(4.12*s,0,-47.42)]
  for(const s of [-1,1]){
    const [a,b]=niche(s),u=b.clone().sub(a),w=u.length(),mid=a.lerp(b,.5)
    u.normalize()
    block(mid.setY(2.2),u,w,4.39,.07,0x3a3029)
    block(mid,u,w,4.39,.07,black,barriers)
    block(mid.setY(4.42),u,w,.066,.10,bronze)
    block(mid.setY(.123),u,w,.246,.11,gun)
    block(mid.setY(1.18),u,w,.022,.09,bronze)
    if(s>0)continue
    // The left one says what hangs there, in the words of the catalogue. Its cream card
    // lies apart from the signs, or from afar they would get a pale edge from it.
    const n=u.clone().cross(Y),c=paint.ctx,when=hours([large])
    block(mid.setY(1.56).addScaledVector(n,.037),u,1.34,.292,.012,bronze)
    inscriptions.quad(mid.addScaledVector(n,.0075),u.clone().multiplyScalar(1.31),V(0,.266,0),[768,1936,1024,208],2048,2144,.8)
    c.fillStyle='#e6d4ab';c.fillRect(768,1936,1024,208)
    c.fillStyle='#3a261b';c.font='bold 46px monospace';c.fillText(large.frame,804,1983,400)
    c.font='bold 28px monospace';c.textAlign='right';c.fillText(when.hours+' '+when.from+'–'+when.to,1756,1979,520);c.textAlign='left'
    c.font='41px Georgia';c.fillText(large.label,804,2028,952)
    c.fillStyle='#643d24';c.font='25px monospace';c.fillText(large.note,804,2063,952)
    c.fillText('Teal cast of the scan taken out',804,2094,952)
    c.font='19px monospace';c.fillText(large.credit||credits[large.id],804,2124,952)
  }
  block(V(0,(ceiling+3.2)/2,-.16),X,3.2,ceiling-3.2,.153,0x4a4542)
  block(V(0,3.26,-.22),X,3.27,.12,.12,bronze)
  // Tilt the entire reel as a rigid object. A vertical offset between
  // individually tilted panels would leave steps at their common edges.
  const suspension=[]
  let repeated=0
  for(const reel of reels){
    const {z,radius,tilt,rows:tiers,start,anchor}=reel
    const count=24,pitch=.83,height=pitch*tiers
    const sin=tilt/radius,cos=Math.sqrt(1-sin*sin)
    const up=V(-sin,cos,0),across=V(cos,sin,0)
    // The lowest centreline of the light clears the 4.79 m post caps.
    const rim=V(sin*height/2,5.05+Math.abs(tilt),z)
    pools.push(new T.Vector4(rim.x,z,cos,radius))
    const vertex=i=>rim.clone().addScaledVector(across,radius*Math.sin(i*TWO/count))
      .addScaledVector(Z,radius*Math.cos(i*TWO/count))
    const first=cast.length
    for(let i=0;i<count;i++){
      const a=vertex(i),b=vertex(i+1),w=a.distanceTo(b)
      const u=b.clone().sub(a).normalize(),n=u.clone().cross(up)
      const mid=a.clone().lerp(b,.5)
      const mount=(point,y,width,h,d,colour)=>{
        const m=new T.Matrix4().makeBasis(u,up,n).scale(V(width,h,d))
        cast.push([m.setPosition(point.clone().addScaledVector(up,y)),colour])
      }
      mount(mid,height/2,w+.011,height,.083,black)
      mount(a,height/2,.031,height,.095,gun)
      for(let k=0;k<=tiers;k++)mount(mid,pitch*k,w+.014,.052,.108,bronze)
      mount(mid,-.039,w+.012,.026,.09,silver)
      for(let k=0;k<tiers;k++){
        const rec=rows[start+i+k*count],aspect=rec.w/rec.h
        const size=Math.min(.71,w-.070)
        const p=mid.clone().addScaledVector(up,(k+.5)*pitch)
        for(const s of [-1,1]){
          ribbon.quad(p.clone().addScaledVector(n,.043*s),
            u.clone().multiplyScalar(s*size*Math.min(1,aspect)),
            up.clone().multiplyScalar(size/Math.max(1,aspect)),rec.crop,side,side,.56)
          repeated++
        }
      }
      if(i%4===anchor){
        const pin=a.clone().addScaledVector(up,height+.054)
        block(pin,X,.095,.078,.095,bronze)
        span(pin,pin.clone().setY(ceiling-.044),.024,.024,bronze)
        block(pin.clone().setY(ceiling-.025),X,.16,.05,.16,gun)
        block(pin.clone().setY(ceiling-.068),X,.074,.036,.074,brass)
      }
    }
    suspension.push({first,end:cast.length})
  }
  stats.overheadCopies=repeated
  // The shell comes after the reels, which hide much of it. Line it continuously
  // behind the folded cases, including the space before the first bay and the return
  // behind the last one. It begins two centimetres in, so as not to lie in one plane
  // with the wall of Shadow.
  for(const s of [-1,1]){
    block(V(5.51*s,4.1,-23.81),X,.28,8.2,47.58,0x2f3d46)
    block(V(5.36*s,(ceiling+8.2)/2,-23.81),X,.12,ceiling-8.2,47.58,0x2b363c)
    block(V(s*5.07,7.56,-23.88),X,.094,4.11,47.30,0x304953)
    block(V(s*5.02,7.56,-23.88),X,.073,.046,47.30,high)
    block(V(s*5.34,5.29,-23.88),X,.14,.085,47.30,0x66645e)
  }
  block(V(0,11.55,-23.86),X,11.7,.27,47.68,0x282d35)
  // Raking ribs follow a changing aperture above the casework.
  for(let j=0;j<=BAYS;j++){
    const z=depth(j),radius=4.45+.67*Math.cos(j*.81)
    for(const s of [-1,1]){
      // Carry the rib across the lining to a shoe on the structural wall.
      span(V(s*radius,5.87,z),V(s*5.37,5.87,z),.16,.19,gun)
      block(V(s*5.14,6.20,z),X,.40,.99,.24,bronze)
    }
    const ring=(k,off)=>V((radius+off)*Math.cos(k*pi/22),5.87+(radius+off)*Math.sin(k*pi/22),z)
    for(let k=0;k<22;k++){
      span(ring(k,0),ring(k+1,0),.17,.19,j%4?gun:bronze)
      span(ring(k,-.100),ring(k+1,-.100),.032,.041,j%4?bronze:lamp)
    }
  }
  // Sweep the slot, inlays and beveled toe along the folded cases. At each
  // corner both bays cut to the same bisector, even on a reverse bend.
  const throat=.354,lip=.052
  const profile=[[.055,0],[.055,.045,gun],[.189,.045,gun],[.207,lip,gun],
    [.225,lip,bronze],[.233,.045,gun],[.477,.045,black],[.483,lip,bronze],
    [.502,lip,brass],[.516,.045,gun],[.529,.045,bronze],[.592,.045,gun],[.641,0,gun]]
  const track=[],colours=[],limits=[]
  for(let j=0;j<=2*BAYS;j++){
    const {base,u,n,slot}=places[j*40]
    const half=(j===2*BAYS?2.29:slot)/2
    const ends=[-1,1].map(s=>{
      const k=j+s*(j<BAYS?1:-1)
      const corner=base.clone().addScaledVector(u,s*half)
      const adjacent=j<2*BAYS&&Math.floor(j/BAYS)===Math.floor(k/BAYS)
      const normal=adjacent?places[k*40].n:n
      const tangent=n.clone().add(normal).divideScalar(1+n.dot(normal))
      if(!adjacent)block(corner.clone().addScaledVector(n,.348).setY(.023),u,.012,.046,.586,gun)
      return {s,corner,tangent}
    })
    // Keep the whole 2.14 m carriage inside its own bay throughout the
    // lift, including the leading edge at 0.44 m from the print wall.
    limits.push(ends.map(({s,tangent})=>s*(half-1.105+Math.min(0,s*tangent.dot(u)*.44))))
    const [a,b]=ends.map(({corner,tangent})=>profile.map(([z,y])=>
      corner.clone().addScaledVector(tangent,z).setY(y)))
    for(let k=1;k<profile.length;k++){
      const c=new T.Color(profile[k][2])
      for(const p of [a[k-1],a[k],b[k],b[k],b[k-1],a[k-1]]){
        track.push(p.x,p.y,p.z)
        colours.push(c.r,c.g,c.b)
      }
    }
  }
  const rails=new T.BufferGeometry()
  rails.setAttribute('position',new T.Float32BufferAttribute(track,3))
  rails.setAttribute('color',new T.Float32BufferAttribute(colours,3))
  rails.computeVertexNormals()
  const enamel=drawing()
  enamel.vertexColors=true
  const sill=new T.Mesh(rails,enamel)
  sill.name='Gallery carriage track'
  root.add(sill)
  const skeleton=frame(),prints=contacts.mesh(atlas,T.DoubleSide)
  // From twenty metres on, the depth cannot tell a print from its card, a millimetre
  // behind it. So the furniture gives way by a few steps, and no print has holes.
  Object.assign(skeleton.material,{polygonOffset:true,polygonOffsetUnits:4})
  skeleton.name='Gallery structure'
  skeleton.userData.suspension=suspension
  // Use the existing lamp channels. Of the chosen bay only the lamp along its foot
  // burns red, and its light lands on the floor. Only update the instances on a
  // detent. The last relation survives closing the hood.
  const ember=new T.Color(1.7,.203,.044), relay=new T.Color()
  const trim=new T.Color(bronze), tab=new T.Color(brass)
  let lastTab=-1
  function conduct(left,right){
    const a=Math.floor(left/40),b=Math.floor(right/40)
    const start=a===34?BAYS:a%BAYS,end=b===34?BAYS:b%BAYS
    const side=Math.floor((b===34?a:b)/BAYS)
    chosen.set(b===34?0:b<BAYS?-1:1,b%BAYS)
    for(const [k,{rail,posts}] of fittings.entries()){
      const j=k%BAYS
      const along=Math.floor(k/BAYS)===side&&(j-start)*(j-end)<=0
      const t=Math.abs(start-j)/Math.max(1,Math.abs(end-start))
      if(along)relay.setRGB(1.44,.72-.37*t,.285-.18*t)
      rail.forEach((i,high)=>skeleton.setColorAt(i,k===b&&!high?ember:along&&k!==b?relay:lamp))
      for(const i of posts)skeleton.setColorAt(i,k!==34?trim:k===b?ember:tube)
    }
    if(lastTab!==-1)skeleton.setColorAt(lastTab,tab)
    lastTab=tabs[right]??-1
    if(lastTab!==-1)skeleton.setColorAt(lastTab,ember)
    skeleton.instanceColor.needsUpdate=true
  }
  // More still furniture for the same mesh, so that it needs no draw of its own.
  // Returns a way to paint it anew.
  function fit(list){
    const first=skeleton.count
    if(first+list.length>cast.length+SPARE)throw Error('No room for more furniture')
    list.forEach(([matrix,colour],i)=>{
      skeleton.setMatrixAt(first+i,matrix);skeleton.setColorAt(first+i,relay.set(colour))
    })
    skeleton.count+=list.length
    skeleton.boundingBox=skeleton.boundingSphere=null
    skeleton.instanceMatrix.needsUpdate=skeleton.instanceColor.needsUpdate=true
    return (i,colour)=>{skeleton.setColorAt(first+i,relay.set(colour));skeleton.instanceColor.needsUpdate=true}
  }
  const solids=frame(barriers)
  solids.visible=false
  const end=batch(T)
  end.quad(V(0,4.24,-47.426),V(7.89*large.w/large.h),V(0,7.89),
    [0,0,large.w,large.h],large.w,large.h)
  // The Earth has its own light, and no air of this room between it and the visitor. It
  // is as bright as in the file, but the black round it is black: see teal.js.
  const goal=end.mesh(enlargement)
  goal.material.uniforms.air.value=0
  goal.material.fragmentShader=scanCode+goal.material.fragmentShader.replace('texture2D(map,at).rgb','scan(texture2D(map,at).rgb)')
  root.add(goal)
  const deck=new T.Mesh(new T.PlaneGeometry(11,47.6,22,95),drawing('DECK'))
  deck.rotation.x=-pi/2;deck.position.z=-23.8
  deck.onBeforeRender=unaided(deck.material.uniforms)
  root.add(skeleton,prints,ribbon.mesh(atlas),inscriptions.mesh(spent(paint.texture)),solids,deck)
  // The original sheet never leaves its slide. Two facsimiles rise from
  // an attached, sliding hood. The open instrument stays fixed in the room.
  const easel=new T.Group(),follower=new T.Group()
  root.add(easel,follower)
  const pieces=[],seam=[]
  block(V(0,0,-.054),X,2.12,1.332,.104,0x241f19,pieces)
  block(V(0,.613,.008),X,2.139,.065,.132,bronze,pieces)
  block(V(0,.578,.077),X,2.037,.012,.018,ember,pieces)
  block(V(0,-.662,.007),X,2.14,.079,.139,bronze,pieces)
  block(V(0,-.631,.077),X,2.09,.008,.014,brass,pieces)
  block(V(0,0,.013),X,.018,1.255,.043,brass,pieces)
  for(const s of [-1,1]){
    block(V(1.035*s,-.031,.009),X,.047,1.23,.069,bronze,pieces)
    block(V(.512*s,-.026,-.003),X,.99,1.20,.017,0xffe8be,pieces)
    block(V(.155*s,-.201,.01),X,.088,.016,.023,lamp,seam)
    block(V(.195*s,-.156,.01),X,.011,.084,.023,brass,seam)
    block(V(.195*s,0,.009),X,.009,.365,.023,bronze,seam)
    block(V(.175*s,.191,.011),X,.045,.011,.027,lamp,seam)
    block(V(.087*s,-.195,.027),X,.011,.039,.041,brass,seam)
  }
  block(V(0,-.19,.047),X,.179,.017,.012,brass,seam)
  block(V(0,-.19,.054),X,.102,.007,.009,lamp,seam)
  // Telescoping steel insets stay behind the reading face. Their common
  // lower end rests in the slot through the entire lift.
  const shafts=[]
  for(const s of [-1,1]){
    block(V(.836*s,.5,0),X,.082,1,.075,gun,shafts)
    block(V(.836*s,.5,.038),X,.051,1,.008,bronze,shafts)
    block(V(.836*s,.5,.043),X,.012,1,.006,brass,shafts)
    block(V(.836*s,.5,-.041),X,.042,1,.009,black,shafts)
    block(V(.836*s,-.604,-.05),X,.127,.141,.102,gun,pieces)
    block(V(.836*s,-.675,-.048),X,.138,.038,.12,bronze,pieces)
    block(V(.836*s,-.698,-.049),X,.118,.012,.1,brass,pieces)
  }
  const lift=frame(shafts)
  lift.name='Print carriage rails'
  lift.visible=false
  root.add(lift)
  let stopY=0,queued=null
  easel.add(frame(pieces));follower.add(frame(seam))
  easel.visible=follower.visible=false
  const names=paper(T,2048,288)
  function face(map,w,h,x,y,z){
    const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,toneMapped:false}))
    m.position.set(x,y,z);easel.add(m);return m
  }
  face(names.texture,1.99,.28,0,-.471,.018)
  const pages=[-1,1].map(s=>face(atlas,1,1,.514*s,.119,.017))
  const back=new T.Mesh(new T.BoxGeometry(2.13,1.347,.1),new T.MeshBasicMaterial())
  back.position.z=-.005;back.visible=false;easel.add(back)
  const observer=V(),p=V(),last=V(),origin=V()

  const mechanism=carriage({T,rows,captionQuery:book.captionQuery,places,easel,root,block,frame,paper,face,V,X,lamp,bronze,brass,ember,
    table:JSON.parse(new TextDecoder().decode(await bytes('./comparison.json','25c6e0301a35a0d7dda28c4e0770c11017ffc742f3f3412b913c1658f37e7768')))})
  let reach=0,show=false,active=-1,disposed=false,loading=null,right=null
  function compare(index){
    right?.abort()
    right=new AbortController()
    stats.active[1]=rows[index].id
    stats.stop=mechanism.slot
    stats.locator=index
    conduct(active,index)
    stats.detail=Number(pages[0].material.map!==atlas)
    enlarge(pages[1],1,rows[index],right)
  }
  function adopt(m,map,crop=[0,0,side,side]){
    if(m.material.map!==atlas)drop(m.material.map)
    m.material.map=map
    const uv=m.geometry.attributes.uv
    const [x,y,w,h]=crop
    for(let i=0;i<4;i++){
      const down=(y+Math.floor(i/2)*h)/side
      uv.setXY(i,(x+(i%2)*w)/side,map.flipY?1-down:down)
    }
    uv.needsUpdate=true
  }
  function label(i,r){
    const c=names.ctx,x=36+i*1024
    c.fillStyle='#e6d4ab';c.fillRect(i*1024,0,1024,288)
    c.fillStyle='#3a261b';c.font='bold 55px monospace';c.fillText(r.frame,x,63,643)
    c.font='bold 28px monospace';c.fillText(groups[r.group].toUpperCase(),x+660,56,276)
    c.font='39px Georgia'
    let acc='',y=119
    for(const word of r.label.split(' ')){
      if(c.measureText(acc+word).width>943&&y<191){c.fillText(acc,x,y,942);acc='';y+=41}
      acc+=word+' '
    }
    c.fillText(acc,x,y,942)
    c.fillStyle='#643d24';c.font='25px monospace'
    c.fillText(r.note,x,243,940)
    const green=greenish((pen,...at)=>drawContact(pen,rows.indexOf(r),...at),r.id)
    if(y<200)c.fillText(green,x,207,940)
    c.font='19px monospace';c.fillText((r.credit||credits[r.id])+(y<200||!green?'':'  ·  '+green),x,271,935)
    names.texture.needsUpdate=true
  }
  async function enlarge(m,i,r,session){
    const a=r.w/r.h
    m.scale.set(.878*Math.min(1,a),.878/Math.max(1,a),1)
    label(i,r);adopt(m,atlas,r.crop)
    try {
      const tex=await unpacked(T,r,session.signal)
      if(session.signal.aborted){drop(tex);return}
      adopt(m,tex)
      if(++stats.detail===2)stats.paired++
    }catch(err){
      if(!session.signal.aborted){
        stats.failures++
        stats.lastError=String(err)
      }
    }
  }
  function release(){
    mechanism.rest()
    right?.abort();right=null
    loading?.abort()
    loading=null
    for(const m of pages)adopt(m,atlas)
    stats.active=null;stats.companions=null;stats.detail=0
    active=-1;easel.visible=lift.visible=false
  }
  // Camera and plate positions are compared in the vault's own metre grid.
  // Register a bank by distance alone. Its 8 rows share a footprint, so use
  // the direction of view only to resolve prints within reach of that bank.
  let dwell=0
  const look=V()
  function approach(camera,held){
    if(disposed||!root.visible||observer.z>-.84||air&&!air.idle)return null
    const prior=held?.photo?held.index:-1
    const end=1360,step=40
    const hit=(index,distance)=>({id:rows[index].id,index,distance,photo:true,drawer:false,entryX:observer.x,entryZ:observer.z})
    const terminal=observer.z-places[end].p.z
    if(terminal<=(prior===end?3.35:2.68)&&Math.abs(observer.x)<1.07)
      return hit(end,terminal)
    // Leave a clear through-route, including where the two walls fold inward.
    const side=observer.x<0?-1:1
    if(Math.abs(observer.x)<.46)return null
    let fallback=null,nearest=Infinity,target=Infinity,first=-1,horizontal=0,vertical=0
    look.set(0,0,-1).transformDirection(camera.matrixWorld).transformDirection(mirror)
    const start=side<0?0:end/2
    for(let k=start;k<start+end/2;k+=step){
      const q=places[k]
      const dx=observer.x-q.base.x,dz=observer.z-q.base.z
      const d=dx*q.n.x+dz*q.n.z-.036
      const x=dx*q.u.x+dz*q.u.z
      if(d<.24||d>2.42||Math.abs(x)>q.slot/2+.62)continue
      if(prior>=k&&prior<k+step&&Math.abs(places[prior].offset-x)<.82){
        fallback=hit(prior,d)
        if(Math.hypot(observer.x-held.entryX,observer.z-held.entryZ)<.16)return fallback
      }
      if(d>1.96)continue
      const excess=Math.max(0,Math.abs(x)-q.slot/2)
      const distance=d*d+excess*excess
      if(distance>1.96**2)continue
      // A pair of folded racks may both be close. Resolve the front face
      // when looking straight at a print near their shared corner.
      const facing=-look.dot(q.n)
      const eye=facing>.25?d/facing:0
      const u=x+eye*look.dot(q.u)
      const aim=eye&&Math.abs(u)<q.slot/2-.05&&Math.abs(u-x)<.78?eye:Infinity
      if(aim<target||aim===target&&distance<nearest){
        nearest=distance;target=aim;first=k
        horizontal=Number.isFinite(aim)?u:x
        vertical=observer.y+eye*look.y
      }
    }
    if(fallback&&(!Number.isFinite(target)||Math.floor(first/step)===Math.floor(prior/step)))return fallback
    if(first<0)return null
    let index=first,score=Infinity
    for(let k=first;k<first+step;k++){
      const r=places[k]
      const distance=(r.offset-horizontal)**2+(r.p.y-vertical)**2
      if(distance<score){index=k;score=distance}
    }
    return hit(index,Math.sqrt(nearest))
  }
  function withdraw(){
    queued=null
    show=false
    follower.visible=false
  }

  function use(hit){
    if(disposed||!hit?.photo||!rows[hit.index]||rows[hit.index].id!==hit.id)return false
    if(active!==-1){
      // A quick return resumes the same lift without repeating the fetch.
      if(active===hit.index){
        queued=null
        if(!show)origin.copy(observer)
        show=true
      }else{
        queued=hit
        origin.copy(observer)
        show=false
        focus(hit)
      }
      return true
    }
    release()
    const i=hit.index,r=rows[i],q=places[i]
    dwell=0;reach=0;show=true;active=i;origin.copy(observer)
    easel.position.copy(q.base).addScaledVector(q.u,clamp(q.offset,...limits[Math.floor(i/40)]))
    stopY=i===1360?2.03:clamp(q.p.y,1.02,3.22)
    easel.position.addScaledVector(q.n,throat)
    easel.position.y=stopY
    easel.rotation.y=Math.atan2(q.n.x,q.n.z)
    if(i!==1360){
      follower.position.copy(q.p).addScaledVector(q.n,.074)
      follower.rotation.y=easel.rotation.y
      follower.visible=true
    }else follower.visible=false
    loading=new AbortController()
    stats.pressed++;stats.active=[r.id,rows[r.partner].id]
    enlarge(pages[0],0,r,loading)
    compare(mechanism.open(i))
    stats.companions={reason:r.reason,support:r.support,ids:mechanism.peers.map(k=>rows[k].id)}
    return true
  }
  function focus(hit){
    if(show&&reach<.82)return
    const q=hit?.photo&&places[hit.index]
    follower.visible=!!q&&hit.index!==1360&&!hit.drawer&&!show
    if(!follower.visible)return
    follower.position.copy(q.p).addScaledVector(q.n,.072)
    follower.rotation.y=Math.atan2(q.n.x,q.n.z)
  }
  function update(dt,camera){
    if(disposed)return
    root.updateWorldMatrix(true,false)
    mirror.copy(root.matrixWorld).invert()
    observer.copy(camera.position).applyMatrix4(mirror)
    if(observer.z<0)void words()
    drift(dt,camera)
    // The floor shows the prints only while they hang on the wall.
    const there=glow.known&&!air?.out
    hung.value=clamp(hung.value+(there?dt:-dt)/(reduced?dt||1:.8),0,1)
    if(show&&(observer.distanceTo(origin)>3.2||observer.distanceTo(easel.position)>5.6||observer.z>.1))show=false
    if(active===-1)return
    const q=places[active]
    // Fifth-order rest-to-rest profile. Longer travel allows more
    // braking distance. An interrupted lift reverses along its own track.
    const home=lip-.66,span=stopY-home
    const seconds=.76+span*.177
    reach=reduced?Number(show):clamp(reach+(show?dt:-dt*1.08)/seconds,0,1)
    if(!reach&&!show){
      release()
      const next=queued
      queued=null
      if(next&&observer.z<=.1&&observer.distanceTo(origin)<3.2)use(next)
      return
    }
    const t=reach*reach*reach*(10+reach*(-15+6*reach))
    easel.position.y=home+span*t
    easel.visible=true
    lift.position.copy(easel.position).addScaledVector(q.n,-.05).setY(.039)
    lift.rotation.y=easel.rotation.y
    lift.scale.y=Math.max(.001,easel.position.y-.68-lift.position.y)
    lift.visible=lift.scale.y>.004
    if(show&&reach>.82)follower.visible=false
    if(show){
      // Each of the two alternative comparisons advances once. The static
      // contact sheet remains readable even if a larger print fails to load.
      if(reach===1&&mechanism.slot<2){
        dwell+=dt
        if(dwell>=6){dwell=0;mechanism.turn()}
      }
      mechanism.move(dt,reduced,compare)
    }
    easel.updateWorldMatrix(false,true)
  }
  function pick(ray){
    if(disposed||!root.visible||air&&!air.idle)return null
    const hits=ray.intersectObjects(easel.visible?[prints,solids,back]:[prints,solids],false)
    if(!hits.length||hits[0].point.y<lip)return null
    const h=hits[0],drawer=h.object===back
    const i=drawer?active:h.object===prints?Math.floor(h.faceIndex/2):-1
    return {id:rows[i]?.id??null,distance:h.distance,photo:true,index:i,drawer}
  }
  function constrain(next,previous){
    p.copy(next).applyMatrix4(mirror)
    last.copy(previous).applyMatrix4(mirror)
    if(p.z>0&&(last.z>0||(Math.abs(last.x)<=1.304&&Math.abs(p.x)<=1.304)))return
    p.z=clamp(p.z,-46.43,0)
    const f=clamp((-p.z-LEAD)/LENGTH,0,BAYS-.0001),j=Math.floor(f)
    const edge=s=>{
      const width=bank(s,j)+(bank(s,j+1)-bank(s,j))*(f-j)
      // Behind the last case there is no sill to stay clear of, only the panel. The way widens
      // slowly, or its edge would push whoever runs back along it.
      const past=clamp((-p.z+depth(BAYS))/2.12,0,1)
      return width+(4.12*s-width)*past-s*(.83+clamp(-p.z-.76,0,.48)*.5-.5*Math.min(1,past*2))
    }
    if(p.z>-.72){
      if(Math.abs(last.x)>1.304&&last.z<=-.72)p.z=-.72
      else p.x=clamp(p.x,-1.304,1.304)
    }
    p.x=clamp(p.x,edge(-1),edge(1))
    next.copy(p).applyMatrix4(root.matrixWorld)
  }
  function dispose(){
    if(disposed)return
    disposed=true
    release();lookup.abort();for(const i of [...near.keys()])putAway(i)
    roll?.dispose()
    const data=new Set([atlas,enlargement,paint.texture,names.texture,mechanism.texture,glow.map])
    root.traverse(o=>{if(o.isMesh){data.add(o.geometry);data.add(o.material);if(o.isInstancedMesh)data.add(o)}})
    for(const d of data)d.dispose()
    root.removeFromParent()
  }
  function point(index){
    const q=places[index]
    return q?{id:rows[index].id,point:q.p.clone().applyMatrix4(root.matrixWorld),
      normal:q.n.clone().transformDirection(root.matrixWorld)}:null
  }
  // A word calls the prints off the wall. words.bin holds every print's opinion of
  // every word, so it is fetched once, on the first visit to this room.
  let air=null,table=null,reading=null
  const lookup=new AbortController()
  function wallAt(s,z){
    const f=clamp((-z-LEAD)/LENGTH,0,BAYS-.0001),j=Math.floor(f)
    return bank(s,j)+(bank(s,j+1)-bank(s,j))*(f-j)
  }
  function words(){
    // The prints themselves come first on a slow line.
    return reading??=atlas.source.picture.ready.catch(()=>{}).then(()=>bytes('./words.bin',WORDS,lookup.signal)).then(raw=>{
      table=lexicon(raw)
      air=flock({places,rows,book:table,reduced,edge:wallAt})
      stats.words=table.size
      return table
    }).catch(error=>{reading=null;stats.failures++;stats.lastError=String(error);return null})
  }
  const shape=prints.geometry,still=shape.attributes.position.array.slice(),aim=V(),before=V()
  let resting=true
  shape.attributes.position.setUsage(T.DynamicDrawUsage);shape.attributes.color.setUsage(T.DynamicDrawUsage)
  // Contact prints are about 100 pixels wide. One that comes close is replaced by
  // its photograph, a little in front of the same moving sheet.
  const near=new Map(),FINE=640
  let viewedBy=null,marked=-1,roles
  let developing=0
  // Print the archive number on its own slip below the photograph. Attach
  // it in the moving sheet's coordinates so no part of the scan is covered.
  const horizontal=V(),vertical=V(),normal=V(),basis=new T.Matrix4()
  function caption(item,i,pos){
    if(!air.selection||!air.arrived(i)){
      if(item.slip)item.slip.visible=false
      return
    }
    const role=roles?.[air.selection.indexOf(i)]
    if(!item.slip){
      const {texture,ctx}=paper(T,384,64)
      item.label={texture,ctx}
      item.slip=new T.Mesh(new T.PlaneGeometry(.30,.05),new T.MeshBasicMaterial({map:texture,toneMapped:false}))
      item.mesh.add(item.slip)
    }
    if(item.role!==role||!item.printed){
      const {ctx,texture}=item.label
      ctx.fillStyle='#101918';ctx.fillRect(0,0,384,64)
      ctx.fillStyle='#fff1d5';ctx.font='bold 42px monospace';ctx.textAlign='center'
      ctx.fillText(role?role+' · '+rows[i].frame.split('-').at(-1):rows[i].frame,192,47,362)
      texture.needsUpdate=true
      item.role=role;item.printed=true
    }
    const {slip}=item
    slip.visible=true
    slip.material.color.setHex(i===marked?0xffce8f:0xffffff)
    slip.position.fromBufferAttribute(pos,0)
    horizontal.fromBufferAttribute(pos,1).sub(slip.position)
    vertical.fromBufferAttribute(pos,3).sub(slip.position).normalize()
    const scale=horizontal.length()/(places[i].width*Math.min(1,rows[i].w/rows[i].h))
    slip.scale.setScalar(scale)
    slip.position.addScaledVector(horizontal,.5).addScaledVector(vertical,-.032*scale)
    horizontal.normalize()
    slip.quaternion.setFromRotationMatrix(basis.makeBasis(horizontal,vertical,normal.crossVectors(horizontal,vertical)))
  }
  // One frame of the roll at about the size it is seen. The full scan is only
  // held while it is being reduced.
  async function reduce(i,signal){
    const r=rows[i],source=await jpeg(T,'/media/'+r.src,r.sha,r.w,r.h,signal)
    const scale=Math.min(1,900/Math.max(r.w,r.h)),w=Math.round(r.w*scale),h=Math.round(r.h*scale)
    const {texture,ctx}=paper(T,w,h)
    ctx.imageSmoothingQuality='high';ctx.drawImage(source.image,0,0,w,h)
    source.dispose()
    return texture
  }
  // Built the first time somebody asks for a name that no title here has.
  // The lit half of the Earth on the end wall, measured on the scan.
  const globe=V((.52-.5)*7.89*large.w/large.h,4.24+(.5-.637)*7.89,-47.43)
  let roll=null
  function part(camera){
    if(!air||observer.z>0)return null
    roll??=emptyFrame({T,root,rows,side,atlas,frame,block,paper,load:reduce,V,X,lamp,bronze,brass,gun,
      inside:(x,z,margin)=>clamp(x,wallAt(-1,z)+margin,wallAt(1,z)-margin)})
    marked=-1;roles=null
    withdraw()
    air.part(observer.toArray())
    aim.set(0,0,-1).transformDirection(camera.matrixWorld).transformDirection(mirror)
    roll.come(observer,Math.atan2(-aim.x,-aim.z),reduced)
    return roll
  }
  async function develop(i){
    const r=rows[i],session=new AbortController(),item={session,mesh:null}
    near.set(i,item);developing++
    try{
      const source=await jpeg(T,'/media/'+r.src,r.sha,r.w,r.h,session.signal)
      if(near.get(i)!==item)return
      const scale=Math.min(1,FINE/Math.max(r.w,r.h)),w=Math.round(r.w*scale),h=Math.round(r.h*scale)
      const {texture,ctx}=paper(T,w,h),one=batch(T)
      ctx.imageSmoothingQuality='high';ctx.drawImage(source.image,0,0,w,h)
      one.quad(V(),V(1),V(0,1),[0,0,w,h],w,h)
      item.mesh=one.mesh(texture);item.mesh.frustumCulled=false
      item.mesh.onAfterRender=(renderer,scene,camera)=>{
        if(camera===viewedBy&&facing(renderer))item.drawn=true
      }
      for(const k of ['position','color'])item.mesh.geometry.attributes[k].setUsage(T.DynamicDrawUsage)
      root.add(item.mesh)
    }catch(error){if(!session.signal.aborted){item.failed=true;item.wait=6;stats.failures++;stats.lastError=String(error)}}
    finally{developing--}
  }
  function putAway(i){
    const item=near.get(i)
    if(!item)return
    near.delete(i);item.session.abort()
    if(item.slip){item.slip.material.map.dispose();item.slip.material.dispose();item.slip.geometry.dispose()}
    if(item.mesh){root.remove(item.mesh);item.mesh.material.uniforms.map.value.dispose();item.mesh.material.dispose();item.mesh.geometry.dispose()}
  }
  function drift(dt,camera){
    if(!air)return
    viewedBy=camera
    aim.set(0,0,-1).transformDirection(camera.matrixWorld).transformDirection(mirror)
    if(roll){
      roll.update(dt,observer,Math.atan2(-aim.x,-aim.z),camera,reduced)
      air.gate(roll.gate);air.pane(roll.pane)
      // Walked past the last frame. The prints go home and the empty frame stays.
      if(roll.done){roll.leave(globe);air.rest()}
    }
    const turning=before.distanceTo(aim)>.016*Math.max(1,dt*60)
    before.copy(aim)
    const moved=air.update(dt,observer.toArray(),aim.toArray(),turning,camera.aspect<1)
    if(!moved){
      if(!resting){
        shape.attributes.position.array.set(still);shape.attributes.color.array.fill(1)
        shape.attributes.position.needsUpdate=shape.attributes.color.needsUpdate=true
        for(const i of [...near.keys()])putAway(i)
        resting=true
      }
      return
    }
    resting=false
    const {position,color}=shape.attributes
    // The end enlargement keeps its own four corners.
    air.write(position.array,color.array)
    position.needsUpdate=color.needsUpdate=true
    // Surest first and two at a time, so that opening them never holds up a frame.
    // A scan that failed is asked for again a little later.
    for(const [i,item] of near)if(item.failed&&(item.wait-=dt)<0)putAway(i)
    const close=new Set(air.seated)
    for(const i of [...close].sort((a,b)=>air.chance(b)-air.chance(a)))
      if(developing<2&&near.size<18&&!near.has(i))void develop(i)
    for(const [i,item] of near){
      const {mesh}=item
      const o=i*12,d=Math.hypot(air.at[i*3]-observer.x,air.at[i*3+1]-observer.y,air.at[i*3+2]-observer.z)
      if(!close.has(i)&&d>3.4||!air.out&&d>2.2){putAway(i);continue}
      if(!mesh)continue
      item.drawn=false
      mesh.material.uniforms.guideEdge.value=air.selection&&marked===i?1:0
      const to=mesh.geometry.attributes,a=position.array
      // Two millimetres toward the viewer, along the sheet's own normal.
      p.set(a[o+3]-a[o],a[o+4]-a[o+1],a[o+5]-a[o+2]);last.set(a[o+9]-a[o],a[o+10]-a[o+1],a[o+11]-a[o+2])
      p.cross(last).normalize().multiplyScalar(.002)
      for(let n=0;n<4;n++){
        const v=o+n*3
        to.position.setXYZ(n,a[v]+p.x,a[v+1]+p.y,a[v+2]+p.z)
        to.color.setXYZ(n,color.array[v],color.array[v],color.array[v])
      }
      to.position.needsUpdate=to.color.needsUpdate=true
      caption(item,i,to.position)
    }
  }
  function call(answer,camera){
    if(!air||observer.z>0)return false
    if(answer.seats&&(!answer.seats.length||answer.seats.length>3||new Set(answer.seats).size!==answer.seats.length||
        answer.seats.some(i=>!Number.isInteger(i)||i<0||i>=rows.length-1)))return false
    marked=-1
    roles=answer.roles
    withdraw()
    roll?.dismiss(reduced)
    aim.set(0,0,-1).transformDirection(camera.matrixWorld).transformDirection(mirror)
    air.ask(answer,observer.toArray(),aim.toArray(),camera.aspect<1)
    return true
  }
  // Plain facts for the words on screen. The title is the museum's own.
  // A settled lookup can still be crossing the room or waiting for a JPEG.
  // Report only the moving, decoded quad drawn by the visitor's own camera.
  const asked={call,frames:rows.map(r=>r.frame),rows,
    get selection(){return air?.selection??null},
    // The drawer interaction returns the anchor for either panel. A sight
    // line must distinguish it from the companion currently on the right.
    easelPrint(ray){
      if(!easel.visible||!stats.active)return null
      const hit=ray.intersectObjects(pages,false)[0]
      return hit?stats.active[pages.indexOf(hit.object)]:null
    },
    display(i){
      const item=near.get(i)
      // Between two pictures nothing is drawn yet, and 'hung' only says that the sheet is in its place.
      const hung=air?.arrived(i)&&root.visible?item?.mesh??null:null
      return {failed:!!item?.failed,hung,mesh:item?.drawn?hung:null}
    },
    mark(i){marked=i??-1},
    get selectedLabel(){
      const row=air?.selection?.includes(marked)&&rows[marked]
      return row?row.frame+'   ·   '+row.label:null
    },
    load:words,
    rest(){air?.rest();roll?.dismiss(reduced)},
    // The empty frame, its roll of film and the prints that stand aside for it.
    part,get roll(){return roll},get parted(){return !!air?.parted},
    // Which print the room put first, where any of them is now, and the
    // visitor's own choice drawing its nearest lookalikes round it.
    get first(){return air?.first??-1},
    front(i){air?.front(i)},
    gather:i=>air?.gather(i)??[],
    get kept(){return air?.kept??-1},
    chance:i=>air?.chance(i)??0,
    at(i){return air&&i>=0?root.localToWorld(V(air.at[i*3],air.at[i*3+1],air.at[i*3+2])):null},
    tease(p){if(air&&!air.out)air.tease(p)},
    answer:(yes,i)=>air?.answer(yes,i)??null,
    rustle:()=>air?.rustle()??{sound:0,nerves:0},
    get book(){return table},get out(){return !!air?.out},get moving(){return !!air&&!air.idle},
    get settled(){return !!air?.settled},get age(){return air?.age??0},get lone(){return air?.lone??-1},get count(){return air?.seated.length??0},
    get held(){
      const i=air?.held??-1
      return i<0?null:{index:i,frame:rows[i].frame,title:rows[i].label,chance:air.chance(i)}
    }}
  // Reuse both decoded textures. Earth is large enough on the entrance
  // to need the same detail as the print on the far wall.
  function drawContact(c,i,x,y,size){
    const row=rows[i],{crop,w,h}=row,scale=size/Math.max(w,h)
    const left=x-w*scale/2,top=y-h*scale/2
    if(row===large)c.drawImage(enlargement.image,left,top,w*scale,h*scale)
    else{
      const sheet=atlas.source.picture.copy??atlas.image,k=sheet===atlas.image?1:sheet.width/side
      c.drawImage(sheet,...crop.map(v=>v*k),left,top,w*scale,h*scale)
    }
  }
  drawContact.ready=Promise.all([atlas,enlargement].map(t=>t.source.picture.ready))
  drawContact.ready.then(()=>glow.read(atlas.source.picture.copy??atlas.image,side)).catch(()=>{})
  return {drawContact,asked,root,easel,fit,get queued(){return queued},get lifting(){return show},contactSheet:atlas,manifest:MANIFEST,update,pick,focus,use,approach,withdraw,constrain,dispose,stats,point,setReduced(value){reduced=!!value;if(air)air.reduced=reduced}}
}

// A light-tight roller covers the second mount during a change of print.
// Travel is symmetric. Even a slow frame presents a closed shade once.
export function advance(drive,dt,reduced,swap){
  if(!drive.direction)return
  const x=drive.cover+drive.direction*Math.min(.06,dt)/.275
  if(reduced||x>=1){
    if(drive.direction>0)swap()
    drive.cover=reduced?0:1
    drive.direction=reduced?0:-1
  }else if(x<=0){
    drive.cover=0;drive.direction=0
  }else drive.cover=x
}

// The first comparison follows local geometry, magazine order, then
// appearance. Each subsequent search skips prints already in the case.
export function comparisons(rows,table){
  if(!Array.isArray(table)||table.length!==rows.length)throw Error('Wrong set of plates')
  return rows.map(({partner,reason,support},i)=>{
    if(!Array.isArray(table[i])||table[i].length!==2)throw Error('Missing comparison')
    const peers=[partner,...table[i]]
    if(new Set([i,...peers]).size!==4||!peers.every(k=>Number.isInteger(k)&&rows[k]))
      throw Error('Unknown or repeated comparison')
    if(!['overlap','next','visual'].includes(reason)||!Number.isInteger(support)||
       (reason==='overlap'?support<=0:support!==0))throw Error('Unknown comparison evidence')
    return peers
  })
}

export function carriage({T,rows,captionQuery,places,table,easel,root,block,frame,paper,face,V,X,lamp,bronze,brass,ember}){
  const sequences=comparisons(rows,table)
  const drive={direction:0,cover:0}
  const cloth=[],slider=[],casework=[],springs=[]
  // Tongue and guide channels are proud of the emulsion, under the hood.
  for(const s of [-1,1]){
    const x=.514+.495*s
    block(V(x,-.03,.036),X,.016,1.206,.056,0x35271e,casework)
    block(V(x,-.03,.067),X,.019,1.206,.007,bronze,casework)
    block(V(x,-.03,.072),X,.006,1.196,.003,brass,casework)
    for(let i=0;i<=5;i++)block(V(x,.53-i*.221,.076),X,.009,.009,.005,0x59412c,casework)
  }
  // A pleated light trap runs in the guides. A rigid leading edge stays square.
  block(V(.514,-.5,.041),X,.985,1,.012,0x252927,cloth)
  for(let i=1;i<22;i++){
    block(V(.514,-i/22,.051),X,.984,.004,.004,0x685945,cloth)
    block(V(.514,-i/22-.006,.052),X,.984,.005,.005,0x130f0e,cloth)
  }
  block(V(.514,0,.056),X,.996,.027,.027,bronze,slider)
  block(V(.514,.008,.071),X,.956,.004,.004,brass,slider)
  // Tighten an illuminated spring clip around the corresponding wall print.
  for(const s of [-1,1]){
    block(V(.154*s,.185,.078),X,.086,.033,.059,bronze,springs)
    block(V(.157*s,.185,.11),X,.063,.019,.01,ember,springs)
    block(V(.186*s,.148,.095),X,.015,.072,.027,brass,springs)
    block(V(.186*s,.149,.111),X,.009,.075,.006,ember,springs)
  }
  const shade=frame(cloth),bar=frame(slider),target=frame(springs)
  target.visible=false
  root.add(target)
  easel.add(frame(casework),shade,bar)
  const band=paper(T,2048,72)
  face(band.texture,2.016,.063,0,.614,.076)
  const number=['I','II','III']
  let current=-1,slot=0

  function select(){
    const index=sequences[current][slot],q=places[index]
    const {reason,support}=rows[current]
    const first=reason==='overlap'?support+' SHARED POINTS':reason==='next'?'NEXT FRAME':'DINOv2 · IMAGE'
    const suffix=[first,reason==='visual'?'DINOv2 · NEXT':'DINOv2 · IMAGE',captionQuery?'SigLIP 2 · TITLE':'SigLIP 2 · IMAGE']
    const bank=i=>Math.floor(i/680)
    const label=current===1360?(bank(index)?'RIGHT ':'LEFT '):bank(current)===bank(index)?'BAY ':'ACROSS '
    const bay=index===1360?'END WALL':label+String(1+Math.floor(index/40)).padStart(2,'0')
    const c=band.ctx
    c.fillStyle='#281e18';c.fillRect(0,0,2048,72)
    c.fillStyle='#e7bd7f';c.font='bold 44px monospace'
    c.fillText('SELECTED FRAME',36,51,555)
    c.fillStyle='#fff1d6'
    c.textAlign='center'
    c.fillText(number[slot]+'  '+suffix[slot]+' / '+bay,1024,51,810)
    c.textAlign='right';c.fillStyle='#ffda9a'
    c.fillText('LIGHT MARKS ITS BAY',2014,51,555)
    c.textAlign='left'
    band.texture.needsUpdate=true
    target.position.copy(q.p)
    target.rotation.y=Math.atan2(q.n.x,q.n.z)
    target.visible=true
    return index
  }
  function draw(){
    const t=drive.cover,travel=t*t*(3-2*t)
    bar.position.y=.555-1.17*travel
    shade.position.y=.555
    shade.scale.y=Math.max(.001,1.17*travel)
    shade.visible=t>0
  }
  function rest(){drive.cover=drive.direction=0;draw()}
  function open(i){rest();current=i;slot=0;return select()}
  function turn(){if(!drive.direction)drive.direction=1}
  function move(dt,reduced,swap){
    if(!drive.direction)return
    advance(drive,dt,reduced,()=>{slot=(slot+1)%3;swap(select())})
    draw()
  }
  return {open,turn,move,rest,texture:band.texture,get peers(){return sequences[current]},get target(){return target},get slot(){return slot}}
}
