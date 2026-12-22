import * as T from 'three'
import {bank,plane,screen,label,amber,paper} from './lab/stage.js'

// These are the actual prints at the other end of the passage, including
// their original aspect ratios. Reuse the museum's decoded textures.
// The alarm did come back. These are the two lines that say so, in pixels of
// the scans: 102:39:14 on scan 314 and 102:42:25 on scan 316.
const again=[[533,683,812,70],[536,519,842,70]]
export function returnWall(foyer,kit,media){
  const rails=[],cases=[],lights=[],marks=[]
  const wall=new T.Group()
  wall.position.z=11.21;wall.rotation.y=Math.PI;foyer.add(wall)
  for(const side of [-1,1]){
    const words=side>0
      ?['←   Shadow    /    The Descent','EARTH CALL     ·     98 TAPES     ·     102:38:20']
      :['Shadow    /    The Photographs   →','1,361 PRINTS     ·     40 S ON THIS WALL']
    const tag=screen(wall,10.5,.92,side*12,5.03,.084,2100,184,(c,w,h)=>{
      c.fillStyle='#102020';c.fillRect(0,0,w,h)
      label(c,words[0],w/2,65,91,paper,'center',1950,'Georgia')
      label(c,words[1],w/2,142,37,amber,'center')
    })
    tag.mesh.name='Return to Shadow'
    // The plaster is 40 mm behind this group's origin. Set the case into it
    // and leave 5–8 mm for the prints and enamel in front.
    cases.push([11,.99,.12,side*12,5.03,.017])
    for(let j=0;j<4;j++){
      const x=side*(4.04+j*4.06)
      const map=side>0?[media.register[0],media.register[1],...media.pages][j]:
        [media.portrait,...media.register.slice(2)][j]
      const credit=side>0?['314','316','317','318'][j]:['5903','5867','5878','5943'][j]
      const ratio=map.image.width/map.image.height
      const w=Math.min(3.16,2.74*ratio),h=w/ratio
      const y=2.55
      cases.push([3.81,3.76,.12,x,y-.125,.017])
      for(const v of [-1,1]){
        rails.push([.055,3.77,.16,x+v*1.878,y-.125,.045],[3.75,.054,.16,x,y-.125+v*1.854,.045])
      }
      rails.push([3.4,.12,.45,x,4.29,.19])
      lights.push([3.25,.035,.27,x,4.22,.23])
      plane(wall,w,h,x,y,.082,new T.MeshBasicMaterial({map,color:side>0?0xbeb29c:0xe4dcd3}))
      if(side>0&&again[j]){
        const [px,py,pw,ph]=again[j],s=w/map.image.width
        const mark=new T.Group()
        mark.position.set(x+px*s-w/2,y+h/2-py*s,.089)
        plane(mark,pw*s,ph*s,0,0,0,new T.MeshBasicMaterial({color:0xff9d2e,transparent:true,opacity:.3,
          depthWrite:false,blending:T.AdditiveBlending}))
        const edge=new T.MeshBasicMaterial({color:0xffc15e})
        for(const v of [-1,1]){
          plane(mark,pw*s+.012,.008,0,v*ph*s/2,.001,edge);plane(mark,.008,ph*s,v*pw*s/2,0,.001,edge)
        }
        mark.name='The alarm again';mark.visible=false
        wall.add(mark);marks.push(mark)
      }
      screen(wall,3.41,.21,x,.887,.085,1080,68,(c,width)=>{
        c.fillStyle='#141717';c.fillRect(0,0,width,68)
        label(c,side>0?'AIR TO GROUND     ·     PRINTED PAGE '+(credit-2):'NASA JSC     ·     AS11-40-'+credit,width/2,34,36,amber,'center')
      })
    }
  }
  bank(wall,kit.brass,rails);bank(wall,kit.black,cases);bank(wall,kit.strip,lights)
  return {mark(i,on){if(marks[i])marks[i].visible=on}}
}
