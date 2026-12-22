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

export function seen(camera,found=new Set()){
  matrix.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
  frustum.setFromProjectionMatrix(matrix)
  found.clear()
  const look=(room,from,shape)=>{
    found.add(room)
    for(const gate of gates){
      const next=gate.room===room?gate.next:gate.next===room?gate.room:null
      if(!next||next===from)continue
      const part=outline(gate.box,shape)
      if(part)look(next,room,part)
    }
  }
  look(roomAt(camera.position),null,[-1,-1,1,1])
  return found
}
