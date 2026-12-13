import * as T from 'three'
import {clamp,smooth} from './stage.js'

// Bins run out from the wall toward the visitor. Gaps have no geometry.
// A matched phrase marks a candidate circuit for the span of the template,
// without asserting that any of the recorder clocks are mutually calibrated.
export function ribbons(g,channels){
  const tapes=new T.Group()
  g.add(tapes)
  const film=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshStandardMaterial({roughness:.42,metalness:.26}),52*50)
  film.frustumCulled=false
  tapes.add(film)
  const obj=new T.Object3D(),dark=new T.Color('#19282c'),mint=new T.Color('#93e7d3')
  const ice=new T.Color('#a3c1d0'),gold=new T.Color('#ffb758')
  const color=new T.Color()
  let last=''
  return (z,second,source,peers,enabled)=>{
    const unfolded=enabled?smooth((4.22-z)/.77):0
    tapes.visible=unfolded>0
    if(!tapes.visible)return
    tapes.scale.z=unfolded
    tapes.position.z=.57
    const first=Math.round(clamp(second,0,25)*50)
    const key=first+source+(peers?.name??'')
    if(key===last)return
    last=key
    const related=new Set(peers?.peers.map(p=>p.code))
    if(peers)related.add(peers.channel)
    let count=0
    channels.forEach((path,i)=>{
      const on=path.code===source
      const match=related.has(path.code)
      for(let j=0;j<50;j++){
        const p=path.peaks?.[first+j]
        if(!p)continue
        const level=(p-1)/254
        const u=(j+.5)/50
        const y=2.13+1.32*Math.sqrt(u)
        const h=.019+level*(on?.48:.30)
        obj.position.set((i-25.5)*.21,y-h/2,u*4.2)
        obj.rotation.x=-Math.atan(.157/Math.sqrt(u))
        obj.scale.set(.006+.071*Math.sqrt(level),h,.034)
        obj.updateMatrix()
        color.copy(dark).lerp(on?gold:match?ice:mint,clamp((on?.72:match?.18:.016)+level*.87))
        film.setMatrixAt(count,obj.matrix);film.setColorAt(count++,color)
      }
    })
    film.count=count
    film.instanceMatrix.needsUpdate=true
    if(film.instanceColor)film.instanceColor.needsUpdate=true
  }
}
