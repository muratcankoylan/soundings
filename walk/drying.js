// What a visitor photographed on the Moon hangs to dry in Shadow: two cords between
// two columns, twelve prints, wooden pegs. A new print comes up while somebody stands
// before it, the dark parts first. The museum knows where each of them was taken, so
// each is a way back to that place: see stepin.js.
import {merge} from './merge.js'
import {print} from './moon/frame.js'

// The bay of the east wall that has no lamp, between the columns at -.95 and 1.46.
const X=7.43,Z=.255,HALF=1.2
export const ROW=6
const PITCH=.335,WIDE=.3,HIGH=.36,SAG=.03
const CORDS=[1.8,2.25]
// How close somebody gets, and how far from the middle of a print they may look.
const STOP=X-.6,REACH=1.4
// One sheet for all prints, and a slip that says whose they are.
const CELL=[300,360],EDGE=15,SLIP=[600,120]

const across=i=>(i%ROW-(ROW-1)/2)*PITCH
const cord=(row,x)=>CORDS[row]-SAG*(1-(x/HALF)**2)
// The way in is written right under a print, and the card hangs below it.
const bottom=CORDS[0]-HIGH-.075,card=bottom-.085

export function createDrying({T,outside,small=false,reduced=()=>false}){
  const group=new T.Group();group.name='Your pictures'
  // Local z points into the room, and local x to the right of whoever looks at them.
  group.position.set(X,0,Z);group.rotation.y=-Math.PI/2;group.visible=false
  const size=small?.6:1,W=4*CELL[0],H=3*CELL[1]+SLIP[1]
  const paper=document.createElement('canvas');paper.width=W*size;paper.height=H*size
  const pen=paper.getContext('2d')
  const map=new T.CanvasTexture(paper);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  const place=(g,u,v,w,h)=>{const at=g.attributes.uv;for(let k=0;k<at.count;k++)at.setXY(k,(u+at.getX(k)*w)/W,1-(v+(1-at.getY(k))*h)/H);return g}

  // Wet paper curls a little, and no two pegs are set alike.
  const sheets=[]
  for(let i=0;i<2*ROW;i++){
    const g=new T.PlaneGeometry(WIDE,HIGH,2,6),p=g.attributes.position,lean=Math.sin(i*2.4)
    for(let k=0;k<p.count;k++){
      const down=.5-p.getY(k)/HIGH
      p.setXYZ(k,p.getX(k),p.getY(k)-HIGH/2,.02*down*down+p.getX(k)*.05*lean*down)
    }
    g.rotateZ(.012*Math.sin(i*4.1)).translate(across(i),cord(i/ROW|0,across(i))-.004,.006)
    g.computeVertexNormals()
    sheets.push(place(g,i%4*CELL[0],(i/4|0)*CELL[1],...CELL))
  }
  const round=2*6*6 // points of one print, once it is no longer indexed
  const shape=merge(sheets),slot=new Float32Array(shape.attributes.position.count)
  for(let k=0;k<slot.length;k++)slot[k]=k/round|0
  shape.setAttribute('slot',new T.BufferAttribute(slot,1))
  const uniforms={image:{value:map},come:{value:new Array(2*ROW).fill(1)}}
  const prints=new T.Mesh(shape,new T.ShaderMaterial({uniforms,toneMapped:false,side:T.DoubleSide,
    vertexShader:`attribute float slot;uniform float come[${2*ROW}];varying vec2 at;varying float there,high;
      void main(){at=uv;there=come[int(slot+.5)];high=position.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform sampler2D image;varying vec2 at;varying float there,high;
      void main(){
        const vec3 paper=vec3(.80,.77,.71);
        vec3 held=texture2D(image,at).rgb;
        // What is dark comes first, and what is bright takes its time.
        float grey=dot(held,vec3(.3,.6,.1)),k=smoothstep(0.,.32,there*1.32-sqrt(grey));
        // The backs are blank. The lamps are high on the wall.
        vec3 c=gl_FrontFacing?mix(paper,held,k):paper*.5;
        gl_FragColor=vec4(c*mix(.56,.82,smoothstep(1.4,2.3,high)),1.);
        #include <colorspace_fragment>
      }`}))
  prints.name='Prints that dry'

  // The cords, each followed by the pegs of its row, so that a count draws what is there.
  const line=row=>new T.TubeGeometry(new T.CatmullRomCurve3(Array.from({length:9},(_,i)=>{const x=(i/4-1)*HALF;return new T.Vector3(x,cord(row,x),0)})),24,.0028,5)
  const pegs=i=>[-1,1].map(s=>new T.BoxGeometry(.011,.052,.022).rotateZ(.05*s).translate(across(i)+s*.1,cord(i/ROW|0,across(i))-.008,.004))
  const wood=[],ends=[0]
  for(const row of [0,1]){
    wood.push(line(row));ends.push(ends.at(-1)+wood.at(-1).index.count)
    for(let i=row*ROW;i<(row+1)*ROW;i++){wood.push(...pegs(i));ends.push(ends.at(-1)+72)}
  }
  const rig=new T.Mesh(merge(wood),new T.MeshStandardMaterial({color:0xbf9d6a,roughness:.82}))
  rig.name='Cords and pegs'
  const slip=new T.Mesh(place(new T.PlaneGeometry(.36,.072),0,3*CELL[1],...SLIP),new T.MeshBasicMaterial({map,color:new T.Color().setScalar(.7)}))
  slip.position.set(0,card,.004)
  group.add(prints,rig,slip);group.updateMatrixWorld(true)

  let held=null,count=0,job=0
  const dry=new Set(),name=s=>s.clock+' '+s.position
  async function hang(shots){
    const mine=++job,images=await Promise.all(shots.map(async s=>{const image=new Image();image.src=s.image;await image.decode();return image}).map(p=>p.catch(()=>null)))
    if(mine!==job)return
    pen.setTransform(size,0,0,size,0,0);pen.imageSmoothingQuality='high'
    pen.fillStyle='#e9e1cf';pen.fillRect(0,0,W,H);pen.textBaseline='middle'
    images.forEach((image,i)=>{
      const x=i%4*CELL[0],y=(i/4|0)*CELL[1],side=CELL[0]-2*EDGE
      if(image)pen.drawImage(image,x+EDGE,y+EDGE,side,side)
      pen.fillStyle='#2a241c';pen.textAlign='left';pen.font='600 23px Menlo,Consolas,monospace';pen.fillText(String(i+1),x+EDGE,y+CELL[1]-36)
      pen.textAlign='right';pen.font='23px Menlo,Consolas,monospace';pen.fillText(print(shots[i].clock),x+CELL[0]-EDGE,y+CELL[1]-36)
    })
    pen.fillStyle='#1b1712';pen.textAlign='center'
    pen.font='600 38px Menlo,Consolas,monospace';pen.fillText('YOUR PICTURES',SLIP[0]/2,3*CELL[1]+40)
    pen.font='24px Menlo,Consolas,monospace';pen.fillText('Taken on this museum’s Moon.',SLIP[0]/2,3*CELL[1]+86)
    map.needsUpdate=true
    shots.forEach((s,i)=>{uniforms.come.value[i]=dry.has(name(s))||reduced()?1:0;dry.add(name(s))})
    count=Math.min(shots.length,2*ROW)
    prints.geometry.setDrawRange(0,count*round)
    // With one row there is one cord.
    rig.geometry.setDrawRange(0,ends[count>ROW?count+2:count+1])
    group.visible=count>0
  }
  const from=new T.Vector3()
  return {group,below:bottom,at:across,
    get count(){return count},
    // Pictures of an earlier visit are dry.
    settle(shots){for(const s of shots)dry.add(name(s))},
    // Whoever walks up to them stops an arm's length away.
    block(p,last){if(group.visible&&Math.abs(p.z-Z)<HALF&&last.x<=STOP)p.x=Math.min(p.x,STOP)},
    // The print that somebody looks at from close by, or -1.
    facing(camera){
      if(!group.visible||camera.position.x>X||X-camera.position.x>REACH)return -1
      camera.getWorldDirection(from)
      if(from.x<.5)return -1
      const far=(X-camera.position.x)/from.x,x=camera.position.z+from.z*far-Z,y=camera.position.y+from.y*far
      let best=-1,least=PITCH*.62
      for(let i=0;i<count;i++){
        const d=Math.max(Math.abs(x-across(i)),Math.abs(y-CORDS[i/ROW|0]+HIGH/2)*.7)
        if(d<least){least=d;best=i}
      }
      return best
    },
    update(dt,{x,z}){
      const shots=outside.prints
      if(shots!==held&&!outside.active){held=shots;void hang(shots)}
      if(!count||Math.hypot(x-X,z-Z)>7)return
      for(let i=0;i<count;i++)uniforms.come.value[i]=Math.min(1,uniforms.come.value[i]+dt/5)
    },
    dispose(){++job;group.removeFromParent();map.dispose();for(const o of [prints,rig,slip]){o.geometry.dispose();o.material.dispose()}}
  }
}
