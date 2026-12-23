// Ways out of the museum that ask for no key and no click, only for feet.
//
// Every photograph whose camera has a known place on the Moon is one. Its large
// print on the easel says so. The console at the end of The Descent is the other. It
// plays the first alarm, and four and a half minutes later, on the same channel, the last
// stretch of the landing begins. A photograph that came with a link is a third, on an
// easel of its own: see letter.js. And the visitor's own pictures hang on a line: see
// drying.js. Whoever walks on toward one of them, although it is in the way, hears a
// shutter: it closes, it opens, and they are there.
const NEED=.9,REACH=1.5,DOOR='as11-40-5903'
const LAMP=[0,.905,-24.49],FAR=-24.054 // the console's front, and how far a visitor gets, in the room's own metres

export function stepIn({T,vault,descent=null,outside,camera,shutter,record=()=>{},issue=()=>{}}){
  const local=new T.Vector3(),ahead=new T.Vector3(),inverse=new T.Matrix4(),owned=[]
  const WIDE=.8,plate=new T.PlaneGeometry(WIDE,.0625),line=new T.PlaneGeometry(.8,.007);line.translate(.4,0,0)
  function write(text){
    const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=80
    const c=canvas.getContext('2d')
    c.fillStyle='#17130d';c.fillRect(0,0,1024,80)
    c.fillStyle='#ffd99b';c.font='600 37px system-ui,sans-serif';c.textAlign='center';c.textBaseline='middle'
    c.fillText(text,512,43,980)
    const words=new T.CanvasTexture(canvas);words.colorSpace=T.SRGBColorSpace;words.anisotropy=4;owned.push(words)
    return words
  }
  // A slip of paper with a line under it that grows while somebody walks on.
  function sign(parent,words,name,x,y,z){
    const slip=new T.Mesh(plate,new T.MeshBasicMaterial({map:words,toneMapped:false}))
    const bar=new T.Mesh(line,new T.MeshBasicMaterial({color:0xffc46b,toneMapped:false}))
    slip.position.set(x,y,z);bar.position.set(-.4,-.035,.001);bar.scale.x=.0001
    slip.visible=false;slip.name=name;slip.add(bar);parent.add(slip);owned.push(slip.material,bar.material)
    return {slip,bar}
  }
  const easel=vault.easel,prints=write('WALK ON, AND STAND WHERE IT WAS TAKEN')
  // One slip for each of the two prints, on top of the rail that holds them.
  const signs=[-1,1].map(side=>sign(easel,prints,'Way into the photograph',.514*side,.683,.02))
  const console=descent&&sign(descent,write('WALK ON, AND STAND AT EAGLE’S WINDOW'),'Way into the landing',...LAMP)
  if(console)signs.push(console)
  let push=0,busy=false,done=false,letter=null,own=null,cords=null,hook=null,front=null
  const stats={lead:null,push:0,entered:0}
  async function enter(id){
    busy=done=true
    shutter?.(1)
    try{
      // The picture is fetched, or Eagle made ready, while the shutter is closed. When that
      // fails it opens again, and does not close on the same push for another try.
      // For the way out itself nothing is fetched, so the shutter gets its time.
      if(id==='moon')await new Promise(done=>setTimeout(done,140))
      if(await(id==='eagle'?outside.board():id==='moon'?outside.out():outside.into(id))){stats.entered++;record('outside/into',id)}
    }catch{issue(id==='eagle'?'Eagle could not be boarded.':'This photograph could not be opened.')}
    finally{busy=false;push=0;shutter?.(0)}
  }
  // Where the visitor is, and where they look, in an object's own metres.
  function from(object){
    local.copy(camera.position).applyMatrix4(inverse.copy(object.matrixWorld).invert())
    camera.getWorldDirection(ahead).transformDirection(inverse)
    return ahead.z<-.72
  }
  // A phone held upright sees less than a slip's width from close by.
  function fit(){
    const view=2*Math.tan(camera.fov*Math.PI/360)*camera.aspect*.92/WIDE
    for(const {slip} of signs)if(slip.visible)slip.scale.setScalar(Math.max(.2,Math.min(1,-view*slip.getWorldPosition(ahead).applyMatrix4(camera.matrixWorldInverse).z)))
  }
  return {stats,
    // The easel with the photograph that somebody sent.
    offer(easel){letter=easel;own=sign(easel.group,prints,'Way into the photograph for you',0,easel.top,.02);signs.push(own)},
    // The cords with the visitor's own pictures.
    hang(drying){cords=drying;hook=sign(drying.group,write('WALK ON, AND STAND WHERE YOU TOOK IT'),'Way into your own picture',0,drying.below,.03);signs.push(hook)},
    // Whoever walks on toward the way in that they face stands still at it. In every other
    // place a wall lets people slide along, and so most of them slid past. 'x' and 'z' are
    // where the step was meant to end. Turning aside and walking back stay free.
    hold(next,last,x,z){
      if(!front||next.x===x&&next.z===z)return
      const {8:a,10:b}=front.matrixWorld.elements,u=last.x-x,v=last.z-z
      if(Math.abs(u*b-v*a)<(u*a+v*b)*.9){next.x=last.x;next.z=last.z}
    },
    // The large photograph in Shadow, for whoever touches it and wants no moving view.
    through(){if(busy||!outside.leads(DOOR))return false;void enter(DOOR);return true},
    // Out to the Moon from any room: see moon-button.js.
    out(){if(busy||!outside.ready||outside.active)return false;void enter('moon');return true},
    // Whoever stands before it and touches it goes in as well. On the rail with two prints
    // it is the one that they have touched.
    touch(ray){
      if(!front||busy)return false
      const slips=signs.flatMap(({slip})=>slip.visible?[slip]:[]),hit=ray.intersectObjects(front===descent?slips:[...slips,front],true)[0]
      if(!hit)return false
      const side=front.worldToLocal(local.copy(hit.point)).x<0?0:1
      if(front===easel&&!signs[side].slip.visible)return false
      void enter(front===easel?vault.stats.active[side]:stats.lead)
      return true
    },
    // 'pressing' is how long the visitor has been walking against something.
    update(dt,pressing){
      const pair=vault.lifting?vault.stats.active:null
      for(const i of [0,1]){
        const id=pair?.[i]
        if(id&&!outside.leads(id))outside.wake?.(id)
        signs[i].slip.visible=!!id&&outside.leads(id)
      }
      let lead=null,which=-1;front=null
      if(from(easel)&&pair&&local.z>0&&local.z<REACH&&Math.abs(local.x)<1.1){which=local.x<0?0:1;if(signs[which].slip.visible){lead=pair[which];front=easel}}
      if(console){
        const facing=from(descent),deep=local.z<-20.5&&local.z>FAR-1&&Math.abs(local.x)<1.3
        if(deep&&!outside.ready)outside.call?.()
        console.slip.visible=outside.ready&&local.z<-10&&local.z>FAR-1
        if(!lead&&facing&&outside.ready&&deep&&local.z<FAR+.5&&Math.abs(local.x)<.62){which=2;lead='eagle';front=descent}
      }
      if(letter){
        const id=outside.letter?.id;own.slip.visible=letter.ready&&outside.leads(id)
        if(!lead&&own.slip.visible&&from(letter.group)&&local.z>0&&local.z<REACH&&Math.abs(local.x)<.62){which=signs.indexOf(own);lead=id;front=letter.group}
      }
      if(cords){
        const i=cords.facing(camera),id=i<0?null:'own-'+i
        if(id&&!outside.ready)outside.call?.()
        hook.slip.visible=!!id&&outside.leads(id)
        if(hook.slip.visible){hook.slip.position.x=cords.at(i);if(!lead){which=signs.indexOf(hook);lead=id;front=cords.group}}
      }
      fit()
      if(busy)return
      if(lead!==stats.lead){push=0;stats.lead=lead}
      if(!pressing)done=false
      push=lead&&pressing>.12&&!done?Math.min(NEED,push+dt):Math.max(0,push-dt*2)
      stats.push=push
      signs.forEach((sign,k)=>{sign.bar.scale.x=Math.max(.0001,k===which?push/NEED:0)})
      if(lead&&push>=NEED)void enter(lead)
    },
    dispose(){for(const {slip} of signs)slip.removeFromParent();for(const o of owned)o.dispose();plate.dispose();line.dispose()}
  }
}
