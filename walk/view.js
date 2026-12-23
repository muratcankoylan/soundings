import {Box3,Frustum,Matrix4,Vector3} from 'three'

// Which rooms can be seen from here. Every room is closed except for its
// doorways, so a neighbour shows only inside the outline of a door, and a room
// beyond that only where two outlines overlap. The boxes reach past the jambs.
const box=(room,next,x,y,z,dx,dy,dz)=>({room,next,box:new Box3(new Vector3(x-dx,y-dy,z-dz),new Vector3(x+dx,y+dy,z+dz))})
export const gates=[
  box('Shadow','The Photographs',8,1.6,3.6,.49,1.78,1.82),
  box('Shadow','The First Step',-8,1.6,3.6,.49,1.78,1.82),
  box('Shadow','The Descent',0,3.1,-7.29,1.76,3.34,1.06),
  box('Shadow','passage',0,2.1,7.4,1.76,2.2,1),
  box('passage','Investigations',0,2.1,13.45,1.76,2.2,.4)]
export const roomAt=({x,z})=>z>13.52?'Investigations':x>8?'The Photographs':x<-8?'The First Step':z<-8?'The Descent':z>7.26?'passage':'Shadow'

const frustum=new Frustum(),matrix=new Matrix4(),p=new Vector3()
// The part of the picture that a doorway covers, or null. An eye inside the
// doorway, or beside it, gets everything the wider outline allows.
function outline(gate,[l,b,r,t]){
  if(!frustum.intersectsBox(gate))return null
  let left=1,bottom=1,right=-1,top=-1
  const e=matrix.elements
  for(let i=0;i<8;i++){
    p.set(i&1?gate.max.x:gate.min.x,i&2?gate.max.y:gate.min.y,i&4?gate.max.z:gate.min.z)
    if(e[3]*p.x+e[7]*p.y+e[11]*p.z+e[15]<.05)return [l,b,r,t]
    p.applyMatrix4(matrix)
    left=Math.min(left,p.x);right=Math.max(right,p.x)
    bottom=Math.min(bottom,p.y);top=Math.max(top,p.y)
  }
  const shape=[Math.max(l,left),Math.max(b,bottom),Math.min(r,right),Math.min(t,top)]
  return shape[0]<shape[2]&&shape[1]<shape[3]?shape:null
}

// 'start' is the room to look from. The camera's own place decides, unless it
// looks in through a wall. 'shapes' receives the part of the picture in which
// each room shows, as left, bottom, right and top between -1 and 1, and 'frame'
// is the part that will be drawn at all.
const whole=[-1,-1,1,1]
export function seen(camera,found=new Set(),start=roomAt(camera.position),shapes=null,frame=whole){
  matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
  frustum.setFromProjectionMatrix(matrix)
  found.clear();shapes?.clear()
  const look=(room,from,shape)=>{
    found.add(room);shapes?.set(room,shape)
    for(const gate of gates){
      const next=gate.room===room?gate.next:gate.next===room?gate.room:null
      if(!next||next===from)continue
      const part=outline(gate.box,shape)
      if(part)look(next,room,part)
    }
  }
  look(start,null,frame)
  return found
}

// What a camera sees through an opening, and a finger's breadth round it for the
// few shaders that move a point.
const pad=.02,opening=new Frustum(),crop=new Matrix4(),middle=new Vector3(),half=new Vector3()
function narrow([l,b,r,t]){
  const x=2/(r-l+2*pad),y=2/(t-b+2*pad)
  crop.set(x,0,0,-x*(l+r)/2, 0,y,0,-y*(b+t)/2, 0,0,1,0, 0,0,0,1).multiply(matrix)
  opening.setFromProjectionMatrix(crop)
}
// The ball round a mesh is asked first, as three.js does it. A long beam has a far
// too big one, so its box is asked as well, unless its points have moved since.
function shows(mesh){
  if(!opening.intersectsObject(mesh))return false
  const {geometry}=mesh,e=mesh.matrixWorld.elements
  if(!mesh.isMesh||mesh.isInstancedMesh||geometry.attributes.position.version)return true
  if(!geometry.boundingBox)geometry.computeBoundingBox()
  geometry.boundingBox.getSize(half).multiplyScalar(.5)
  geometry.boundingBox.getCenter(middle).applyMatrix4(mesh.matrixWorld)
  for(const {normal:n,constant} of opening.planes)
    if(n.dot(middle)+constant<-Math.abs(n.x*e[0]+n.y*e[1]+n.z*e[2])*half.x
      -Math.abs(n.x*e[4]+n.y*e[5]+n.z*e[6])*half.y-Math.abs(n.x*e[8]+n.y*e[9]+n.z*e[10])*half.z)return false
  return true
}

// Shows the rooms that can be seen, and of a room behind a door only what stands
// in the opening. The rest is left out of that one drawing and is back before
// anybody else can look for it: a ray, a thumbnail or the next frame.
export function openings(scene,rooms,visitor){
  const found=new Set(),shapes=new Map(),absent=[]
  let eye=null,from
  function show(frame){
    seen(eye,found,from,shapes,frame)
    for(const [name,root] of rooms)root.visible=found.has(name)
  }
  // From the Moon the museum is only seen through the photograph.
  function drawn(to){
    if(!to?.scissorTest)return whole
    const {scissor:s,viewport:v}=to,x=2/v.z,y=2/v.w,l=(s.x-v.x)*x-1,b=(s.y-v.y)*y-1
    return [l,b,l+s.z*x,b+s.w*y]
  }
  function leave(mesh){
    if(!mesh.geometry||!mesh.frustumCulled||shows(mesh))return
    absent.push(mesh,mesh.layers.mask)
    mesh.layers.mask=0
  }
  function restore(){
    for(let i=0;i<absent.length;i+=2)absent[i].layers.mask=absent[i+1]
    absent.length=0
  }
  scene.onBeforeRender=(renderer,_,camera)=>{
    restore()
    if(camera!==eye)return
    show(drawn(renderer.getRenderTarget()))
    for(const [name,shape] of shapes)if(shape!==whole&&rooms.has(name)){
      narrow(shape)
      rooms.get(name).traverseVisible(leave)
    }
  }
  scene.onAfterRender=restore
  return (view=visitor,start)=>{
    eye=view;from=start
    view.updateMatrixWorld()
    show(whole)
  }
}
