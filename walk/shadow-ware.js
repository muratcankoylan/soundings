// What stands on the tables of Shadow was painted, turned or cast in a few
// finishes. Here they are one material: colour, metal and polish travel with the
// corners, so that whatever stands still together is one piece and one drawing.
import * as T from 'three'
import {patina,wear} from './patina.js'

// The marks of use for this room. They are soft, so they are read straight and not
// drawn out along the slant of a floor. Without a graphics card that cost a view of
// the floor 15 % of its time.
let soft
export function marks(){
  if(!soft){soft=patina().clone();soft.anisotropy=1}
  return soft
}

// A box with bevelled edges. Its corners look the same way whatever its size, so
// that is worked out once, and each box only has to be drawn out to its measures.
let pattern
export function bevelled(w,h,d,r){
  if(!pattern){
    const g=new T.BoxGeometry(2,2,2,3,3,3),p=g.attributes.position.array,face=new Float32Array(p.length)
    for(let i=0;i<p.length;i+=3){
      // Only the rim of a side leans over to the next side.
      const v=[p[i],p[i+1],p[i+2]].map(k=>Math.abs(k)>.8?Math.sign(k):0),long=Math.hypot(...v)
      face.set(v.map(k=>k/long),i)
    }
    pattern={face,side:p.map(v=>Math.sign(v)),index:g.index.array}
  }
  const {face,side,index}=pattern,at=new Float32Array(face.length),e=Math.min(r,w/2,h/2,d/2),half=[w/2-e,h/2-e,d/2-e]
  for(let i=0;i<at.length;i++)at[i]=side[i]*half[i%3]+face[i]*e
  return {at,face,index}
}
// One shape out of many, already in place, like merge(). But sides keep the corners
// that they share, so the card works out each of them once and not for every triangle.
export function joined(pieces){
  const whole=new T.BufferGeometry()
  const index=new Uint32Array(pieces.reduce((n,g)=>n+(g.index??g.attributes.position).count,0))
  let row=0,side=0
  for(const g of pieces){
    const n=g.attributes.position.count
    if(g.index)for(const i of g.index.array)index[side++]=row+i
    else for(let i=0;i<n;i++)index[side++]=row+i
    row+=n
  }
  for(const [name,size] of [['position',3],['normal',3],['uv',2]]){
    const all=new Float32Array(row*size)
    let at=0
    for(const g of pieces){
      const own=g.attributes[name].array
      all.set(own,at);at+=own.length
    }
    whole.setAttribute(name,new T.BufferAttribute(all,size))
  }
  whole.setIndex(new T.BufferAttribute(index,1))
  for(const g of pieces)g.dispose()
  return whole
}
export function box(w,h,d,r){
  const {at,face,index}=bevelled(w,h,d,r),g=new T.BufferGeometry()
  g.setAttribute('position',new T.BufferAttribute(at,3))
  g.setAttribute('normal',new T.BufferAttribute(face,3))
  g.setIndex(new T.BufferAttribute(index,1))
  g.type='Box'
  return g
}

export function ware(scan){
  const finishes=new Map()
  const skin=new T.MeshStandardMaterial({normalMap:scan.nor_gl,roughnessMap:scan.arm,metalness:1,roughness:1})
  skin.normalScale.set(.25,.25)
  skin.onBeforeCompile=shader=>{
    shader.uniforms.patinaMap={value:marks()}
    shader.vertexShader='attribute vec3 ink;attribute vec4 finish;varying vec3 tone,seat,facing;varying vec4 made;\n'
      +shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
      // In the frame of the piece itself, so that marks move with what they are on.
      // Two metres up, where no shoe comes.
      tone=ink;made=finish;facing=normal;seat=position+vec3(0.,2.,0.);`)
    shader.fragmentShader='varying vec3 tone,seat,facing;varying vec4 made;\n'+wear+'\n'+shader.fragmentShader
      .replace('#include <color_fragment>',`
        vec3 turned=abs(normalize(facing));
        vec4 age=worn(seat,normalize(facing));
        // Paint leaves an outer edge first, and there the metal shows.
        float rub=made.w*smoothstep(.05,.2,1.-max(turned.x,max(turned.y,turned.z)))*smoothstep(.55,.95,age.x+.3*age.w);
        diffuseColor.rgb=tone*mix(1.,age.x,.34)*(1.+.3*age.w*made.w);
        diffuseColor.rgb=mix(diffuseColor.rgb,mix(vec3(.42,.40,.37),tone*1.35,smoothstep(.45,.65,made.x)),.6*rub);`)
      .replace('#include <roughnessmap_fragment>',`float roughnessFactor=made.y*mix(1.,texture2D(roughnessMap,vRoughnessMapUv).g,made.z);
        roughnessFactor=clamp(roughnessFactor+.3*age.y-.08*rub,.12,1.);`)
      .replace('#include <metalnessmap_fragment>','float metalnessFactor=mix(made.x,max(made.x,.7),rub);')
      // A glint on brass is bright, but it is no lamp and does not glow like one.
      .replace('#include <opaque_fragment>',`
        outgoingLight/=1.+max(0.,max(outgoingLight.r,max(outgoingLight.g,outgoingLight.b))-.6)*1.1;
        #include <opaque_fragment>`)
      .replace('#include <normal_fragment_maps>',T.ShaderChunk.normal_fragment_maps.replace('*= normalScale','*= normalScale*made.z'))
  }
  skin.customProgramCacheKey=()=>'ware of Shadow'

  // A finish is only a name for a part until gather() has read it. scanned: how much
  // of the scanned plate shows in it. rub: how readily its edges go bare.
  function finish(color,metalness,roughness,scanned=0,rub=0){
    const name=new T.MeshStandardMaterial({color,metalness,roughness})
    finishes.set(name,[...name.color.toArray(),metalness,roughness,scanned,rub])
    return name
  }

  // One piece out of everything below 'root' that has a finish and does not move
  // against it. What a visitor points at stays, unseen, for the finger to find.
  const place=new T.Matrix4(),turn=new T.Matrix3(),p=new T.Vector3()
  function gather(root,moving=[]){
    root.updateMatrixWorld(true)
    const home=root.matrixWorld.clone().invert(),parts=[]
    const look=o=>{
      if(o!==root&&moving.includes(o))return
      if(o.isMesh&&finishes.has(o.material))parts.push(o)
      for(const child of o.children)look(child)
    }
    look(root)
    if(!parts.length)return null
    const times=o=>o.isInstancedMesh?o.count:1
    const rows=parts.reduce((n,o)=>n+times(o)*o.geometry.attributes.position.count,0)
    const sides=parts.reduce((n,o)=>n+times(o)*(o.geometry.index??o.geometry.attributes.position).count,0)
    const at=new Float32Array(3*rows),face=new Float32Array(3*rows),uv=new Float32Array(2*rows)
    const ink=new Float32Array(3*rows),made=new Float32Array(4*rows),index=new Uint32Array(sides)
    let row=0,side=0
    for(const o of parts){
      const {geometry:g}=o,{position,normal,color}=g.attributes,[r,b,l,...how]=finishes.get(o.material)
      // Only a box has edges. A turned part looks the same from every side.
      if(!g.type.includes('Box'))how[3]=0
      for(let n=0;n<times(o);n++){
        place.multiplyMatrices(home,o.matrixWorld)
        if(o.isInstancedMesh){const own=new T.Matrix4();o.getMatrixAt(n,own);place.multiply(own)}
        turn.getNormalMatrix(place)
        const first=row
        for(let i=0;i<position.count;i++,row++){
          p.fromBufferAttribute(position,i).applyMatrix4(place).toArray(at,3*row)
          p.fromBufferAttribute(normal,i).applyMatrix3(turn).normalize().toArray(face,3*row)
          // The scan is laid on from the side that a face looks to, half a metre wide.
          const a=3*row,x=Math.abs(face[a]),y=Math.abs(face[a+1]),z=Math.abs(face[a+2])
          uv[2*row]=2*(x>y&&x>z?at[a+2]:at[a]);uv[2*row+1]=2*(y>x&&y>z?at[a+2]:at[a+1])
          const k=color?color.getX(i):1
          ink[a]=r*k;ink[a+1]=b*k;ink[a+2]=l*k;made.set(how,4*row)
        }
        if(g.index)for(const i of g.index.array)index[side++]=first+i
        else for(let i=0;i<position.count;i++)index[side++]=first+i
      }
    }
    const piece=new T.BufferGeometry()
    for(const [name,data,size] of [['position',at,3],['normal',face,3],['uv',uv,2],['ink',ink,3],['finish',made,4]])
      piece.setAttribute(name,new T.BufferAttribute(data,size))
    piece.setIndex(new T.BufferAttribute(index,1))
    for(const o of parts){
      if(o===root)continue
      if(o.userData.contact)o.visible=false
      else{o.geometry.dispose();o.removeFromParent()}
    }
    if(finishes.has(root.material)){root.geometry.dispose();root.geometry=piece;root.material=skin;return root}
    const mesh=new T.Mesh(piece,skin)
    root.add(mesh)
    return mesh
  }
  return {finish,gather,skin}
}
