// What things at the site are made of. Every object uses the standard physical
// material with two changes: the only lamp is the Sun, or the Earth at night, with the
// site's own soft shadows, and all other light comes from the ground and the black sky.
import {shadowCode} from './sun.js'
import {soilCode} from './regolith.js'

export function createMatter({T,renderer,sun,soil,quality='high'}){
  const lamp=new T.DirectionalLight(0xffffff,Math.PI);lamp.name='Sun'
  // The surroundings as something shiny would mirror them two metres up.
  const dome=new T.Mesh(new T.SphereGeometry(10,48,32),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    uniforms:{moonSun:sun.uniforms.moonSun,sunLight:{value:sun.light},soil:{value:soil}},
    vertexShader:'varying vec3 way;void main(){way=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 way;uniform vec3 moonSun,sunLight,soil;
      ${soilCode}
      void main(){
        vec3 d=normalize(way),c=vec3(0.);
        if(d.y<.004){
          float up=max(-d.y,.02),g=acos(clamp(dot(moonSun,-d),-1.,1.));
          // Rough ground seen low is mostly its own small slopes.
          c=soil*moonSoil(moonSun.y,up+.10,g)*vec3(1.,.985,.955)*sunLight*smoothstep(.004,-.012,d.y);
        }
        gl_FragColor=vec4(c,1.);
      }`
  }))
  const around=new T.Scene();around.add(dome)
  const maker=new T.PMREMGenerator(renderer)
  let made=null,height=-1,level=0
  const users=new Set()
  function surround(){
    if(Math.abs(sun.direction.y-height)<.012&&Math.abs(sun.light.g-level)<=.04*level+.002)return false
    height=sun.direction.y;level=sun.light.g
    const old=made
    const target=renderer.getRenderTarget(),auto=renderer.autoClear
    made=maker.fromScene(around,0,.1,100,{size:128})
    renderer.setRenderTarget(target);renderer.autoClear=auto
    for(const m of users)m.envMap=made.texture
    old?.dispose()
    return true
  }
  const taps=quality==='high'?10:quality==='medium'?7:4
  function patch(material){
    material.defines={...material.defines,SEARCH:quality==='low'?3:5,TAPS:taps}
    const before=material.onBeforeCompile,key=material.customProgramCacheKey?.()??''
    material.onBeforeCompile=(shader,r)=>{
      before?.call(material,shader,r)
      Object.assign(shader.uniforms,{moonStill:sun.uniforms.moonStill,moonMoving:sun.uniforms.moonMoving,moonStillFrom:sun.uniforms.moonStillFrom,moonMovingFrom:sun.uniforms.moonMovingFrom,moonStillSize:sun.uniforms.moonStillSize,moonMovingSize:sun.uniforms.moonMovingSize,moonSun:sun.uniforms.moonSun,moonSunHalf:sun.uniforms.moonSunHalf})
      shader.vertexShader=shader.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 moonAt;').replace('#include <project_vertex>',`#include <project_vertex>
        vec4 moonHere=vec4(transformed,1.);
        #ifdef USE_BATCHING
          moonHere=batchingMatrix*moonHere;
        #endif
        #ifdef USE_INSTANCING
          moonHere=instanceMatrix*moonHere;
        #endif
        moonAt=(modelMatrix*moonHere).xyz;`)
      shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
        varying vec3 moonAt;uniform vec3 moonSun;
        ${shadowCode}`).replace('#include <lights_fragment_begin>',T.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );',`getDirectionalLightInfo( directionalLight, directLight );
        directLight.color*=moonEclipse(moonAt,inverseTransformDirection(geometryNormal,viewMatrix),moonSun);`))
    }
    material.customProgramCacheKey=()=>key+'|moon'
    users.add(material);if(made)material.envMap=made.texture
    return material
  }
  return {
    lamp,surround,patch,
    // matter({color,roughness,metalness,map,normalMap,…}): options of
    // MeshStandardMaterial, or of MeshPhysicalMaterial with physical:true.
    matter({physical=false,...options}={}){
      return patch(new T[physical?'MeshPhysicalMaterial':'MeshStandardMaterial']({roughness:.8,metalness:0,envMapIntensity:1,...options}))
    },
    follow(){lamp.color.copy(sun.light);lamp.position.copy(sun.direction).multiplyScalar(50);lamp.target.position.set(0,0,0);lamp.target.updateMatrixWorld()},
    dispose(){dome.geometry.dispose();dome.material.dispose();maker.dispose();made?.dispose();for(const m of users)m.dispose();users.clear()}
  }
}
