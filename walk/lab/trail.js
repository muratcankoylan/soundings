// The address carries quantized poses, mute, held time and plate numbers, never a question.
export function pathRecord(seed,previous=null){
  // path2 encodes positions from the first hanging. Keep shared walks tied
  // to the same photographs even after the wall order changes.
  const mounted=[]
  if(previous!==null){
    if(!Array.isArray(previous)||previous.length!==1361)throw Error('Missing print positions')
    for(const [i,old] of previous.entries()){
      if(!Number.isInteger(old)||old<0||old>=previous.length||mounted[old]!==undefined)
        throw Error('Invalid print position')
      mounted[old]=i
    }
  }
  const rows=[],step=.10
  let recording=false,playing=false,elapsed=0
  if(/^path2\.[A-Za-z0-9_-]{16,32000}$/.test(seed)){
    try{
      const bin=atob(seed.slice(6).replace(/-/g,'+').replace(/_/g,'/'))
      const view=new DataView(Uint8Array.from(bin,v=>v.charCodeAt(0)).buffer)
      for(let i=0;i<bin.length;i+=12){
        const r=Array.from({length:6},(_,j)=>view.getInt16(i+2*j,true))
        if(Math.abs(r[0])>1854||r[1]<150||r[1]>1072||Math.abs(r[2])>1571||Math.abs(r[3])>3142||r[4]<0||r[4]>27361||Math.abs(r[5])<1000||Math.abs(r[5])>2050)throw Error('Outside room')
        rows.push(r)
      }
      playing=rows.length>1
    }catch{rows.length=0}
  }
  function record(dt,c,t=0,muted=false,picked=null){
    elapsed+=dt
    if(elapsed>=step||!rows.length){
      elapsed%=step
      const yaw=Math.atan2(Math.sin(c.rotation.y),Math.cos(c.rotation.y))
      rows.push([c.position.x*100,c.position.z*100,c.rotation.x*1000,yaw*1000,picked===null?t*1000:26001+(previous?.[picked]??picked),c.zoom*(muted?-1000:1000)].map(Math.round))
    }
    return rows.length>=1800
  }
  function finish(){
    recording=false
    if(rows.length<2)return null
    const a=new DataView(new ArrayBuffer(12*rows.length))
    rows.forEach((r,i)=>r.forEach((v,j)=>a.setInt16(i*12+2*j,v,true)))
    return 'path2.'+btoa(String.fromCharCode(...new Uint8Array(a.buffer))).replaceAll('+','-').replaceAll('/','_')
  }
  function advance(dt,c){
    elapsed+=dt
    const k=Math.min(elapsed/step,rows.length-1),i=Math.floor(k),f=k-i
    const a=rows[i],b=rows[i+1]??a
    const r=a.map((v,j)=>v+(b[j]-v)*f)
    if(Math.abs(a[3]-b[3])>3142)r[3]+=Math.sign(a[3]-b[3])*f*Math.PI*2000
    r[5]=Math.abs(a[5])+(Math.abs(b[5])-Math.abs(a[5]))*f
    c.position.set(r[0]/100,1.64,r[1]/100)
    if(c.zoom!==r[5]/1000){c.zoom=r[5]/1000;c.updateProjectionMatrix()}
    c.rotation.set(r[2]/1000,r[3]/1000,0,'YXZ')
    if(!rows[i+1])playing=false
    return {t:a[4]>26000?0:(b[4]>26000?a[4]:r[4])/1000,muted:a[5]<0,picked:a[4]>26000?(mounted[a[4]-26001]??a[4]-26001):null}
  }
  return {begin(){rows.length=0;recording=true;elapsed=0},finish,record,advance,end(){playing=false},
    get playing(){return playing},get recording(){return recording}}
}
