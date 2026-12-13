const arcs=[-24,-23,-22,-21,-20,-19,-18,-17,-16,-15,-14,-13,-12,-11,-10,-9,-8,-7,-6,-5,-4,-3,-2,-1,0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,-25]
// Keep the graduated index and level strips on the existing ink atlas.
// The shortest signed count to each recording depends on acoustic order,
// not recorder number. The opposite desk has two equal paths.
function indexAndLevel(channels,titles,ink){
  const c=titles.c
  c.save()
  c.textAlign='center';c.textBaseline='middle'
  // The six finishes fit in unused cells on the original last index row.
  for(const [i,n] of arcs.entries()){
    const zero=n===0,fork=Math.abs(n)===26,one=Math.abs(n)===1
    const key=zero?0:fork?1:(n>0?2:4)+Number(one)
    const x=512+key*128,y=480
    c.fillStyle=zero?'#a0341b':fork?'#27272c':n>0?'#173f3c':'#49372a'
    c.fillRect(x,y,128,48)
    c.fillStyle='#fff3c8'
    c.font='bold 21px Menlo,monospace'
    c.fillText(zero?'RED DIAL':one?'DIAL':'DIALS',x+64,y+14,105)
    c.fillText(zero?channels[24].code:'FROM RED',x+64,y+35,105)
    ink.bend(i-24+.108/(4.902*arc),2.252,.252,.104,[x+8,y+1,112,46],4.902)
  }
  let slot=0
  for(const [i,row] of channels.entries()){
    const n=arcs[i],zero=n===0,fork=Math.abs(n)===26
    const stamp=(zero||fork?'':n>0?'+':'−')+String(Math.abs(n)).padStart(2,'0')
    const x=(i%12)*128,y=288+Math.floor(i/12)*48
    c.fillStyle=zero?'#a0341b':fork?'#27272c':n>0?'#173f3c':'#49372a'
    c.fillRect(x,y,128,48)
    c.font='bold 43px Menlo,monospace'
    c.fillStyle='#100b07';c.fillText(stamp,x+64,y+28,115)
    c.fillStyle=zero?'#fff3c8':'#f1dfa9';c.fillText(stamp,x+64,y+26,115)
    ink.bend(i-24-.126/(4.902*arc),2.252,.216,.104,[x+16,y+1,96,46],4.902)
    if(i>=22&&i<=32)continue

    const u=(slot%6)*256,v=528+Math.floor(slot/6)*108
    slot++
    c.fillStyle='#151e20';c.fillRect(u,v,256,108)
    c.font='bold 18px Menlo,monospace'
    if(row.clips.length){
      c.fillStyle='#d3c19e';c.fillText('109 h 24 m   ± 2.5 s',u+128,v+15,236)
      // Each mark is the 250 ms maximum in cycle 344. Its sign denotes
      // the noise proxy. A gap has no peak and no drawn stroke.
      for(let k=0;k<240;k++){
        const h=row.marks[k]
        if(!h)continue
        c.fillStyle=h>0?'#ebd09a':'#67999c'
        c.fillRect(u+8+k,v+57-Math.abs(h),1,Math.abs(h))
      }
      for(let k=0;k<=60;k+=5){
        c.fillStyle='#96815c';c.fillRect(u+8+k*4,v+59,1,k%15?4:10)
      }
      // Red ticks carry the same timing estimates as the original dial.
      for(const t of row.hits)if(t!==null){
        c.fillStyle='#fc703f';c.fillRect(u+7+Math.floor(t*4),v+58,3,14)
      }
      c.fillStyle='#dcc59a'
      c.fillText('TAPE LEVEL',u+128,v+88,132)
      c.fillText('0',u+14,v+88);c.fillText('60 s',u+227,v+88)
    }else{
      c.fillStyle='#85908b'
      c.fillText('109 h 24 m',u+128,v+37)
      c.fillText('NO SAMPLE',u+128,v+72)
    }
    ink.bend(i-24,2.038,.453,.193,[u+1,v+1,254,106],4.8825)
  }
  c.restore()
}
// The paper carries the printed time even when a fragment from the other
// clock is playing. Do not smooth, correct or infer a time between them.
const evidence={"atlas":"04271f04a8454072ae3b78f4e736026807a2495b47d6026fbdbc9ef667a27ad6","contacts":[{"credit":"Image courtesy of the Earth Science and Remote Sensing Unit, NASA Johnson Space Center, AS11-40-5867","crop":[221,2162,98,103],"frame":"AS11-40-5867","key":"record-photo-as11-40-5867","near":null,"sha":"a84edaa4989baf7d3e0f7c9d35cb228cef862a9fc4fa547fb75aadbfd4388c3f","side":0,"slot":-2,"topic":"ladder"},{"credit":"Image courtesy of the Earth Science and Remote Sensing Unit, NASA Johnson Space Center, AS11-40-5866","crop":[437,2162,98,103],"frame":"AS11-40-5866","key":"record-photo-as11-40-5866","near":9860,"sha":"580440bd336056a73aa7e278d12d61e3afc15ba3d93b4c3e66d6d928f1366186","side":1,"slot":-2,"topic":"ladder"},{"credit":"Image courtesy of the Earth Science and Remote Sensing Unit, NASA Johnson Space Center, AS11-40-5859","crop":[2705,1946,98,103],"frame":"AS11-40-5859","key":"record-photo-as11-40-5859","near":null,"sha":"f56525442f89697df0cfd1f2f878a98b9e45f772a520095313a04c19bf6e7bbd","side":0,"slot":2,"topic":"step"},{"credit":"Image courtesy of the Earth Science and Remote Sensing Unit, NASA Johnson Space Center, AS11-40-5860","crop":[2813,1946,98,103],"frame":"AS11-40-5860","key":"record-photo-as11-40-5860","near":9774,"sha":"75136198f81999482351e3d61739253d374506cbff302ee3c5c5d584d78356b6","side":1,"slot":2,"topic":"step"},{"credit":"Image courtesy of the Earth Science and Remote Sensing Unit, NASA Johnson Space Center, AS11-40-5871","crop":[2597,3890,98,103],"frame":"AS11-40-5871","key":"record-photo-as11-40-5871","near":null,"sha":"2307acd039fa02778b2cc951002f2dc1f7c04bc0bed6583ffa1d86ef036006fe","side":0,"slot":3,"topic":"leap"},{"credit":"Image courtesy of the Earth Science and Remote Sensing Unit, NASA Johnson Space Center, AS11-40-5851","crop":[2705,3134,98,103],"frame":"AS11-40-5851","key":"record-photo-as11-40-5851","near":7915,"sha":"42bafa54dc5293ab7bb3b7c3007408116c3bfd4a3e98a8d6b415a4d8d8146833","side":1,"slot":3,"topic":"leap"},{"credit":"Image courtesy of the Earth Science and Remote Sensing Unit, NASA Johnson Space Center, AS11-40-5876","crop":[1517,2,98,103],"frame":"AS11-40-5876","key":"record-photo-as11-40-5876","near":null,"sha":"6ea8d3bf4e6432bdc0ed27f9b9b232408c7f085496ae6d58343223aa78fec994","side":0,"slot":4,"topic":"soil"},{"credit":"Image courtesy of the Earth Science and Remote Sensing Unit, NASA Johnson Space Center, AS11-40-5925","crop":[761,2,98,103],"frame":"AS11-40-5925","key":"record-photo-as11-40-5925","near":7494,"sha":"e706d05a380d461dc3f43afcb958c6aa8e771f0c3367f9af2f2bcddbde77fbf7","side":1,"slot":4,"topic":"soil"},{"credit":"Image courtesy of the Earth Science and Remote Sensing Unit, NASA Johnson Space Center, AS11-40-5880","crop":[1193,2,98,103],"frame":"AS11-40-5880","key":"record-photo-as11-40-5880","near":null,"sha":"de4d096a314dc3d1aba6d1e7fedfa962d7ce52b11d1cd56ffd915e11c1edd7fa","side":0,"slot":5,"topic":"toe"},{"credit":"NASA / Lunar and Planetary Institute, AS11-40-5882A","crop":[2702,434,103,103],"frame":"AS11-40-5882A","key":"record-photo-as11-40-5882a","near":7837,"sha":"b8d84e4f2f6f33eb3ff69768391e4c70efe0bb62da1b76207de8784208c38cbd","side":1,"slot":5,"topic":"toe"},{"credit":"Image courtesy of the Earth Science and Remote Sensing Unit, NASA Johnson Space Center, AS11-40-5878","crop":[113,2,98,103],"frame":"AS11-40-5878","key":"record-photo-as11-40-5878","near":null,"sha":"fd3f61136dbdae7c909856db5ff647ecb03c3c2a104ff47055433c1368c3e309","side":0,"slot":6,"topic":"print"},{"credit":"Image courtesy of the Earth Science and Remote Sensing Unit, NASA Johnson Space Center, AS11-40-5877","crop":[1409,2,98,103],"frame":"AS11-40-5877","key":"record-photo-as11-40-5877","near":9900,"sha":"aad6234ff7ed20f1469eec7af3343dd42710cedb465981cc88aa3e2422a720d7","side":1,"slot":6,"topic":"print"},{"credit":"Image courtesy of the Earth Science and Remote Sensing Unit, NASA Johnson Space Center, AS11-40-5903","crop":[5,2,98,103],"frame":"AS11-40-5903","key":"record-photo-as11-40-5903","near":null,"sha":"563ac0219c11d42413f35f7c70523d4585364b16c4e3bf083a074ba64063e145","side":0,"slot":7,"topic":"walk"},{"credit":"Image courtesy of the Earth Science and Remote Sensing Unit, NASA Johnson Space Center, AS11-40-5950","crop":[221,2,98,103],"frame":"AS11-40-5950","key":"record-photo-as11-40-5950","near":7383,"sha":"4fd43aee2afc0b9c8dc30d1ab907a0dbaa537f2212e5333285f811de870808ff","side":1,"slot":7,"topic":"walk"},{"credit":"Image courtesy of the Earth Science and Remote Sensing Unit, NASA Johnson Space Center, AS11-40-5943","crop":[1625,1946,98,103],"frame":"AS11-40-5943","key":"record-photo-as11-40-5943","near":null,"sha":"048d23b4edf92e8796bec88ae1d7d4796cc7cb2a74c980e08d642974791e53af","side":0,"slot":8,"topic":"training"},{"credit":"Image courtesy of the Earth Science and Remote Sensing Unit, NASA Johnson Space Center, AS11-40-5944","crop":[3569,1946,98,103],"frame":"AS11-40-5944","key":"record-photo-as11-40-5944","near":9873,"sha":"0b1179b077fe4ed55b9df391077b9c7e8a4a471395f0636167cb3add47592d77","side":1,"slot":8,"topic":"training"}],"cue":{"end":27.552,"id":"radio-1-03-393360-8074240","sha256":"1e23a1a2e8cfb351e089bafdfe7631b3c884a818598e13ea1028e9c22c19a087","speech":true,"start":24.64},"page":"record-page-379","paperHash":"fd29350ae118e617b61aee232cb1d3035a5f48bc528847003d381e9ec2c5fa19","printedPage":377,"scanBytes":157136,"source":{"bytes":16388404,"catalogue":"https://www.nasa.gov/history/mission-transcripts-mercury-gemini-and-apollo/","credit":"NASA, Apollo 11 Technical Air-to-Ground Voice Transcription, July 1969","generated":false,"id":"record-tec","license":"NASA media usage guidelines. Educational and informational use with NASA credit. No endorsement, insignia branding or commercial personality rights.","policy":"https://www.nasa.gov/nasa-brand-center/images-and-media/","retrieved":"2026-12-11","sha256":"d519ee18dfa0c318f39d36a6b6c492f1de286134988e23b594d63f3a18703870","url":"https://www.nasa.gov/wp-content/uploads/2026/01/as11-tec.pdf"},"uncertainty":2.5}
const arc=2*Math.PI/52
const drum=-9.6
const radius=4.892

export async function loadPage(T,checked){
  const bytes=await checked('paper-377.jpg',evidence.paperHash)
  const image=new Image()
  const url=URL.createObjectURL(new Blob([bytes],{type:'image/jpeg'}))
  try{image.src=url;await image.decode()}finally{URL.revokeObjectURL(url)}
  if(image.naturalWidth!==1025||image.naturalHeight!==1280)throw Error('Transcript extent changed')
  const texture=new T.Texture(image)
  texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;texture.needsUpdate=true
  return texture
}

function bank(T,root,texture,color=0xffffff){
  const vertices=[],uv=[],faces=[]
  const {width:W,height:H}=texture.image
  function bend(s,y,w,h,crop,r=radius,n=1){
    const [left,top,width,height]=crop
    for(let i=0;i<n;i++){
      const k=vertices.length/3
      for(let u=0;u<2;u++){
        const f=(i+u)/n
        const a=s*arc+w*(f-.5)/r
        for(let v=0;v<2;v++){
          vertices.push(r*Math.sin(a),y+h*(v-.5),drum+r*Math.cos(a))
          uv.push((left+width*f)/W,1-(top+height*(1-v))/H)
        }
      }
      faces.push(k,k+2,k+1,k+2,k+3,k+1)
    }
  }
  function seal(){
    const g=new T.BufferGeometry()
    g.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    g.setIndex(faces)
    const m=new T.Mesh(g,new T.MeshBasicMaterial({map:texture,color,toneMapped:false}))
    root.add(m)
    return m
  }
  return {bend,seal}
}

function slate(T,w,h){
  const canvas=document.createElement('canvas')
  canvas.width=w;canvas.height=h
  const c=canvas.getContext('2d')
  const texture=new T.CanvasTexture(canvas)
  texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4
  function legend(y,height,text,ink='#ead0a0',paper='#272923',size=height*.77){
    c.fillStyle=paper;c.fillRect(0,y,w,height)
    c.fillStyle=ink;c.font='bold '+size+'px monospace';c.textAlign='center';c.textBaseline='middle'
    c.fillText(text,w*.5,y+height*.54,w-12)
  }
  return {c,texture,legend}
}

export function press(T,parent,channels,paper){
  const root=new T.Group()
  parent.add(root)
  const bow=bank(T,root,paper,0xf1d2a1)
  // Both lines of the disputed quotation, bracket, timestamp and first
  // line under the second timestamp as printed on page 377.
  const w=1.613,h=124*w/900
  bow.bend(0,2.04,w,h,[6,535,960,132],radius,32)
  const scan=bow.seal()
  scan.userData.page=evidence.page
  const titles=slate(T,1536,1284),ink=bank(T,root,titles.texture)
  titles.legend(0,32,'NASA  •  AIR TO GROUND   /   P. 377      TWO STAMPS  109:24:48      STEP TIME UNRESOLVED')
  titles.legend(32,32,'EVA AUDIO     •   HR1.03     109:24:24.640   ± 2.5 s    /    FIRST FRAGMENT')
  for(let i=0;i<2;i++)ink.bend(0,2.168-i*.257,w,.031,[1,32*i+1,1534,30],radius,32)
  const mounted=new Set()
  for(const [i,r] of evidence.contacts.entries()){
    const col=r.slot+(r.side?1:-1)*.222
    const x=(i%6)*256,y=76+Math.floor(i/6)*46
    const c=titles.c
    c.fillStyle='#302d27';c.fillRect(x,y,256,46)
    c.font='bold 29px monospace';c.fillStyle='#ffe0a0'
    c.fillText(r.frame,x+128,y+23,242)
    ink.bend(col,1.927,.256,.044,[x+1,y+1,254,44])
    if(!mounted.has(r.slot)){
      mounted.add(r.slot)
      c.fillStyle='#413728';c.fillRect(0,235,512,40)
      c.fillStyle='#ffe1ae';c.font='bold 27px monospace'
      c.fillText('NASA   /   EXPOSURE TIME UNKNOWN',256,255,498)
      ink.bend(r.slot,2.164,.514,.039,[1,236,510,38])
    }
  }
  indexAndLevel(channels,titles,ink)
  ink.seal()
  function mount(atlas){
    const images=bank(T,root,atlas)
    for(const r of evidence.contacts){
      const [x,y,w,h]=r.crop
      const center=r.slot+(r.side?1:-1)*.222
      images.bend(center,2.046,.194*w/h,.194,[x+.5,y+.5,w-1,h-1])
    }
    images.seal().userData.study=evidence.contacts.map(r=>({id:r.key}))
  }


  function pick(ray,near,far){
    const o=ray.origin,d=ray.direction,z=o.z-drum
    const a=d.x*d.x+d.z*d.z,b=o.x*d.x+z*d.z
    if(a<1e-8)return null
    const det=b*b-a*(o.x*o.x+z*z-radius*radius)
    if(det<0)return null
    const t=(-b-Math.sqrt(det))/a
    if(t<near||t>far)return null
    if(Math.abs(o.y+t*d.y-2.04)>.143)return null
    if(Math.abs(Math.atan2(o.x+t*d.x,z+t*d.z))*radius>w/2)return null
    return {id:channels[24].code,index:24,step:true,second:evidence.cue.start,
      distance:t,transcript:evidence.page}
  }
  const display=slate(T,448,3*64),tabs=[]
  const mask=new T.PlaneGeometry(.448,.064)
  for(let i=0;i<3;i++){
    const geom=mask.clone()
    const u=geom.attributes.uv
    for(let j=0;j<u.count;j++)u.setY(j,(u.getY(j)+2-i)/3)
    const mesh=new T.Mesh(geom,new T.MeshBasicMaterial({map:display.texture,toneMapped:false}))
    root.add(mesh);mesh.visible=false;tabs.push(mesh)
  }
  mask.dispose()
  let previous=null
  function update(player,stats){
    const t=player?.ctx.currentTime
    const rows=player?.buses.filter(b=>b.gain>0).map(b=>{
      const support=player.support.find(r=>r.index===b.index&&r.from<=t&&t<r.to)
      return {index:b.index,code:b.code,primary:player.index===b.index,clip:support?.clip??null}
    })??[]
    const stamp=rows.map(r=>r.code+(r.primary?'*':'')+(r.clip?.id??'-')).join('/')
    if(stamp===previous)return
    previous=stamp
    stats.fragments=rows


    tabs.forEach((m,i)=>{
      const r=rows[i]
      m.visible=!!r
      if(!r)return
      const a=(r.index-24)*arc
      m.position.set(4.875*Math.sin(a),.871,drum+4.875*Math.cos(a));m.rotation.y=a
      const msg=r.clip?r.code+(r.clip.speech?'  •  ':'  ~  ')+r.clip.id.split('-').at(-1):'NO SAMPLE'
      display.legend(i*64,64,msg,r.primary?'#ffecb8':'#e3bf8b',r.primary?'#682509':'#262623',43)
    })
    if(rows.length)display.texture.needsUpdate=true
  }
  return {mount,pick,update,dispose(){
    root.removeFromParent()
    for(const obj of root.children){obj.geometry.dispose();obj.material.dispose()}
    paper.dispose();titles.texture.dispose();display.texture.dispose()
  }}
}
