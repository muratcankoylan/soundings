import * as T from 'three'

// One shape out of many, already in place. Every skin in Shadow reads a point,
// the way its face looks and its place on the picture, and nothing else.
export function merge(items){
  const parts=items.map(g=>g.index?g.toNonIndexed():g)
  const count=parts.reduce((n,g)=>n+g.attributes.position.count,0)
  const result=new T.BufferGeometry()
  for(const name of ['position','normal','uv']){
    const stride=name==='uv'?2:3
    const buffer=new Float32Array(count*stride)
    let offset=0
    for(const geo of parts){
      const a=geo.attributes[name].array
      buffer.set(a,offset);offset+=a.length
    }
    result.setAttribute(name,new T.BufferAttribute(buffer,stride))
  }
  for(const g of items)g.dispose()
  return result
}

// An exhibit is many small parts in a few finishes. Those that never move against
// each other become one mesh for each finish, in the frame of their group, so the
// group can still slide or fold. 'moving' names the parts that do move or come and
// go. What a visitor points at keeps its own mesh, and so does whatever is seen
// through, or has a shader that might read the frame it was built in.
export function still(group,moving=[]){
  const finishes=new Map(),seat=new T.Matrix4()
  group.updateMatrixWorld(true)
  const home=group.matrixWorld.clone().invert()
  const look=node=>{
    for(const part of node.children){
      if(moving.includes(part))continue
      if(part.children.length){look(part);continue}
      const {material:skin}=part
      if(!part.isMesh||part.isInstancedMesh||part.userData.contact||skin.transparent||skin.isShaderMaterial)continue
      if(!finishes.has(skin))finishes.set(skin,[])
      finishes.get(skin).push(part)
    }
  }
  look(group)
  for(const [skin,parts] of finishes){
    if(parts.length<2)continue
    group.add(new T.Mesh(merge(parts.map(part=>
      part.geometry.clone().applyMatrix4(seat.multiplyMatrices(home,part.matrixWorld)))),skin))
    for(const part of parts)part.removeFromParent()
  }
}
