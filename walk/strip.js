// Transfer frames have a known order, but no mission clock. These six
// openings and the existing bench use the same selection and playback state.
export function contactPrinter(T,scene,registry,bench,read){
  const frames=Array.from({length:6},(_,i)=>registry.shots.find(s=>s.id==='record-ksc-dvc1560-'+(i+1)))
  let abort=null,dead=false,faces=null,metal=null,focus=null,last=null
  const state={ready:false,failed:false,lit:null}
  const group=new T.Group()
  group.name='KSC / DVC 1560 / 3'
  const edges=[],lamps=[],indices=[],xyz=[],uv=[],centres=[]
  const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z)
  const up=V(0,1,0),normal=V(.253,0,.96746).normalize()
  const right=up.clone().cross(normal)
  const centre=V(.09,0,1.197)
  const tmp=new T.Object3D(),rot=new T.Matrix4()
  const width=.947,height=width*208/336
  const pitch=.974
  const measure=x=>centre.clone().addScaledVector(right,x).setY(3.48-.072*x*x+.086*x)
  const pigment=new T.Color()
  const steel=0x282521,burnished=0x624630,lip=0xcb9a57,ivory=0xffe1a8
  function piece(a,b,u,v,w,h,d,col){
    tmp.position.copy(a)
    tmp.quaternion.setFromRotationMatrix(rot.makeBasis(b,u,v))
    tmp.scale.set(w,h,d)
    tmp.updateMatrix()
    edges.push([tmp.matrix.clone(),col])
    return edges.length-1
  }
  function hanger(p,r){
    const q=V(p.x,5.56,.66)
    const y=q.clone().sub(p).normalize(),x=y.clone().cross(normal).normalize()
    const z=x.clone().cross(y)
    piece(p.clone().lerp(q,.5),x,y,z,.014,p.distanceTo(q),.014,burnished)
    piece(q,right,up,normal,.132,.085,.112,steel)
    piece(p.clone().lerp(q,.045),x,y,z,.032,.095,.032,lip)
    piece(p,right,up,normal,.07,.064,.065,r)
  }
  function aperture(i){
    const a=measure((i-3)*pitch),b=measure((i-2)*pitch)
    const p=a.clone().lerp(b,.5),u=b.clone().sub(a).normalize(),v=normal.clone().cross(u)
    const at=(x,y,z)=>p.clone().addScaledVector(u,x).addScaledVector(v,y).addScaledVector(normal,z)
    const part=(x,y,z,w,h,d,c)=>piece(at(x,y,z),u,v,normal,w,h,d,c)
    centres.push({id:frames[i].id,x:p.x,z:p.z})
    part(0,0,0,width+.032,height+.025,.085,steel)
    for(const s of [-1,1]){
      // Make the reverse face readable from the corridor behind the carrier.
      const o=xyz.length/3
      for(const [x,y] of [[0,0],[1,0],[1,1],[0,1]]){
        xyz.push(...at((x-.5)*width*s,(y-.5)*height,s*.0435).toArray())
        uv.push((336*i+.5+335*x)/2016,(.5+207*y)/208)
      }
      indices.push(o,o+1,o+2,o,o+2,o+3)
      part(0,s*(height/2+.012),0,a.distanceTo(b)+.008,.024,.127,burnished)
      part(0,s*(height/2+.022),0,a.distanceTo(b)+.008,.004,.13,lip)
      part(0,s*(height/2+.028),0,a.distanceTo(b)+.009,.009,.106,steel)
      part(0,-height/2-.006,s*.064,width,.008,.004,ivory)
      part(s*(width/2+.009),0,0,.019,height+.008,.103,burnished)
      for(const t of [-1,1]){
        part(s*(width/2+.009),t*(height/2-.026),0,.048,.05,.107,steel)
        part(s*(width/2+.009),t*(height/2-.026),0,.017,.017,.111,lip)
      }
    }
    const run=a.distanceTo(b)
    part(0,-height/2-.041,0,run+.003,.022,.107,burnished)
    part(0,-height/2-.057,0,run-.006,.013,.099,steel)
    for(const side of [-1,1]){
      part(0,-height/2-.046,.055*side,run-.004,.015,.004,0xffc575)
      part(0,-height/2-.042,.058*side,run-.004,.006,.002,0xffedbf)
      part(0,-height/2-.066,.051*side,run+.006,.005,.014,lip)
      for(let n=0;n<16;n++){
        part((n-7.5)*run/16,-height/2-.043,.059*side,.003,.022,.004,steel)
      }
    }
    lamps.push(part(0,-height/2-.022,0,.098,.014,.135,steel))
    if(i%2===0)hanger(at(-width/2,height/2+.022,0),burnished)
    if(i===5)hanger(at(width/2,height/2+.022,0),burnished)
  }
  function install(images){
    const c=document.createElement('canvas')
    c.width=2016;c.height=208
    const g=c.getContext('2d',{alpha:false})
    g.fillStyle='#141211';g.fillRect(0,0,c.width,c.height)
    for(const [i,img] of images.entries()){
      const x=336*i
      g.drawImage(img,x+8,19)
      for(let j=0;j<20;j++){
        g.fillStyle='#ba996d';g.fillRect(x+10+16*j,6,8,6)
        g.fillStyle='#61513d';g.fillRect(x+10+16*j,6,8,2)
      }
      const lines=['HOUSTON','AT THE CONSOLE','ON HEADSET',
        'DURING DESCENT','HEADSETS','LUNAR TERRAIN']
      g.font='bold 16px monospace';g.fillStyle='#ffe5b7'
      g.fillText('0'+(i+1)+'  '+lines[i],x+14,184,306)
      g.font='12px monospace';g.fillStyle='#e1c297'
      g.fillText('NASA KSC · DVC 1560/3   TIME UNKNOWN',x+14,201,306)
      aperture(i)
    }
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
    geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    geo.setIndex(indices)
    const map=new T.CanvasTexture(c)
    map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
    faces=new T.Mesh(geo,new T.MeshBasicMaterial({map,toneMapped:false}))
    // Approximate overhead light on the undersides and brass edges.
    const box=new T.BoxGeometry()
    const n=box.getAttribute('normal'),tones=[]
    for(let j=0;j<n.count;j++){
      const t=n.getY(j)<0?.19:n.getY(j)>0?.97:n.getX(j)?.49:.83
      tones.push(t,t,t)
    }
    box.setAttribute('color',new T.Float32BufferAttribute(tones,3))
    metal=new T.InstancedMesh(box,new T.MeshBasicMaterial({vertexColors:true}),edges.length)
    for(const [i,[m,col]] of edges.entries()){
      metal.setMatrixAt(i,m);metal.setColorAt(i,pigment.set(col))
    }
    group.add(faces,metal);scene.add(group)
    state.ready=true
  }
  async function proof(r,signal){
    const body=await read(r.poster,r.posterSha,signal)
    if(body.byteLength!==r.posterBytes)throw Error('print length')
    const img=new Image()
    const url=URL.createObjectURL(new Blob([body],{type:'image/jpeg'}))
    try{
      img.src=url;await img.decode()
      if(img.naturalWidth!==320||img.naturalHeight!==148)throw Error('different transfer')
      return img
    }finally{URL.revokeObjectURL(url)}
  }
  // On a slow line the first room's own pictures come first. So a strip that is
  // late is asked for again, with more patience each time.
  async function load(){
    for(const [rest,patience] of [[0,12],[4,25],[15,60]]){
      await new Promise(resolve=>setTimeout(resolve,rest*1000))
      if(dead)return
      const own=abort=new AbortController(),alarm=setTimeout(()=>own.abort(),patience*1000)
      try{
        const pictures=await Promise.all(frames.map(r=>proof(r,own.signal)))
        if(!dead)install(pictures)
        return
      }catch{own.abort()}
      finally{clearTimeout(alarm)}
    }
    state.failed=!dead
  }
  load()
  function update(){
    if(!metal)return
    const lit=focus||bench.stats.pending||bench.stats.active
    if(lit===last)return
    last=lit;state.lit=null
    for(const [i,r] of frames.entries()){
      const on=lit===r.id
      if(on)state.lit=r.id
      metal.setColorAt(lamps[i],pigment.set(on?0xffaf44:steel))
    }
    metal.instanceColor.needsUpdate=true
  }
  function close(){
    dead=true;abort?.abort();group.removeFromParent()
    if(faces){faces.geometry.dispose();faces.material.map.dispose();faces.material.dispose()}
    if(metal){metal.geometry.dispose();metal.material.dispose();metal.dispose()}
    faces=metal=null
  }
  return {update,close,state,mounts:centres,focus(hit){focus=hit?.printer?hit.id:null}}
}
