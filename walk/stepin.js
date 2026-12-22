// Every photograph whose camera has a known place on the Moon is a way out. Its
// large print on the easel says so. Whoever walks on toward it, although it is in
// the way, hears a shutter: it closes, it opens, and they stand where the picture
// was taken, with the picture still in front of them.
const NEED=.9,REACH=1.5

export function stepIn({T,vault,outside,camera,shutter,record=()=>{},issue=()=>{}}){
  const easel=vault.easel,local=new T.Vector3(),ahead=new T.Vector3(),inverse=new T.Matrix4()
  const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=80
  const c=canvas.getContext('2d')
  c.fillStyle='#17130d';c.fillRect(0,0,1024,80)
  c.fillStyle='#ffd99b';c.font='600 37px system-ui,sans-serif';c.textAlign='center';c.textBaseline='middle'
  c.fillText('WALK ON, AND STAND WHERE IT WAS TAKEN',512,43,980)
  const words=new T.CanvasTexture(canvas);words.colorSpace=T.SRGBColorSpace;words.anisotropy=4
  const plate=new T.PlaneGeometry(.8,.0625),line=new T.PlaneGeometry(.8,.007);line.translate(.4,0,0)
  // One slip for each of the two prints, on top of the rail that holds them.
  const signs=[-1,1].map(side=>{
    const slip=new T.Mesh(plate,new T.MeshBasicMaterial({map:words,toneMapped:false}))
    const bar=new T.Mesh(line,new T.MeshBasicMaterial({color:0xffc46b,toneMapped:false}))
    slip.position.set(.514*side,.683,.02);bar.position.set(-.4,-.035,.001);bar.scale.x=.0001
    slip.visible=false;slip.name='Way into the photograph';slip.add(bar);easel.add(slip)
    return {slip,bar,side}
  })
  let push=0,busy=false,done=false
  const stats={lead:null,push:0,entered:0}
  async function enter(id){
    busy=done=true
    shutter?.(1)
    try{
      // The picture is fetched while the shutter is closed.
      if(await outside.into(id)){stats.entered++;record('outside/into',id)}
      else done=false
    }catch{issue('This photograph could not be opened.');done=false}
    finally{busy=false;push=0;shutter?.(0)}
  }
  return {stats,
    // 'pressing' is how long the visitor has been walking against something.
    update(dt,pressing){
      const pair=vault.lifting?vault.stats.active:null
      for(const [i,sign] of signs.entries()){
        const id=pair?.[i]
        if(id&&!outside.leads(id))outside.wake?.(id)
        sign.slip.visible=!!id&&outside.leads(id)
      }
      if(busy)return
      local.copy(camera.position).applyMatrix4(inverse.copy(easel.matrixWorld).invert())
      camera.getWorldDirection(ahead).transformDirection(inverse)
      const near=!!pair&&local.z>0&&local.z<REACH&&Math.abs(local.x)<1.1&&ahead.z<-.72
      const i=local.x<0?0:1,lead=near&&signs[i].slip.visible?pair[i]:null
      if(lead!==stats.lead){push=0;stats.lead=lead}
      if(!pressing)done=false
      push=lead&&pressing>.12&&!done?Math.min(NEED,push+dt):Math.max(0,push-dt*2)
      stats.push=push
      signs.forEach((sign,k)=>{sign.bar.scale.x=Math.max(.0001,k===i?push/NEED:0)})
      if(lead&&push>=NEED)void enter(lead)
    },
    dispose(){for(const {slip,bar} of signs){slip.removeFromParent();slip.material.dispose();bar.material.dispose()}plate.dispose();line.dispose();words.dispose()}
  }
}
