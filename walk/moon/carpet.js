// Moon dust on the museum's floor. Whoever comes back leaves grey prints, and
// each is paler than the one before it.
const MOST=36
export function createDust({T,parent}){
  const canvas=document.createElement('canvas');canvas.width=64;canvas.height=128
  const c=canvas.getContext('2d'),shape=new Path2D()
  shape.ellipse(32,96,17,27,0,0,Math.PI*2);shape.ellipse(32,42,23,38,0,0,Math.PI*2)
  c.fillStyle='#000';c.fillRect(0,0,64,128);c.save();c.clip(shape)
  // Only the bars of the sole touch the floor.
  c.fillStyle='#fff';for(let y=4;y<128;y+=12)c.fillRect(0,y,64,6.5)
  c.restore()
  // Some of it stays on the boot.
  c.globalCompositeOperation='destination-out'
  for(let i=0;i<420;i++){c.globalAlpha=.25+.5*((i*7919%97)/97);c.beginPath();c.arc(i*37%64,i*101%128,.5+(i%5)*.35,0,7);c.fill()}
  const map=new T.CanvasTexture(canvas);map.anisotropy=4
  const plane=new T.PlaneGeometry(.155,.33).rotateX(-Math.PI/2),strength=new T.InstancedBufferAttribute(new Float32Array(MOST),1)
  plane.setAttribute('strength',strength)
  // The floor under a print is made lighter. A grey of its own would glow in
  // the dark parts of the room.
  const material=new T.ShaderMaterial({
    uniforms:{map:{value:map}},transparent:true,depthWrite:false,toneMapped:false,
    blending:T.CustomBlending,blendSrc:T.DstColorFactor,blendDst:T.OneFactor,
    vertexShader:'attribute float strength;varying vec2 at;varying float k;void main(){at=uv;k=strength;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}',
    fragmentShader:'uniform sampler2D map;varying vec2 at;varying float k;void main(){vec4 c=texture2D(map,at);gl_FragColor=vec4(vec3(1.25,1.5,1.85)*c.r*c.a*k,1.);}'
  })
  const mesh=new T.InstancedMesh(plane,material,MOST);mesh.count=0;mesh.frustumCulled=false;mesh.renderOrder=2;mesh.visible=false
  mesh.name='Moon dust';parent.add(mesh)
  const m=new T.Matrix4(),q=new T.Quaternion(),up=new T.Vector3(0,1,0),p=new T.Vector3(),one=new T.Vector3(1,1,1)
  let left=0,at=0
  return {
    mesh,begin(){left=MOST-8},
    step({x,z},side,yaw){
      if(left<=0)return
      const k=left--/(MOST-8),i=at++%MOST,c=Math.cos(yaw),s=Math.sin(yaw)
      q.setFromAxisAngle(up,yaw+side*-.07);p.set(x+c*side*.1,.011,z-s*side*.1)
      mesh.setMatrixAt(i,m.compose(p,q,one));mesh.instanceMatrix.needsUpdate=true
      strength.setX(i,.95*k*k);strength.needsUpdate=true
      mesh.count=Math.min(MOST,at);mesh.visible=true
    },
    dispose(){mesh.removeFromParent();plane.dispose();material.dispose();map.dispose()}
  }
}
