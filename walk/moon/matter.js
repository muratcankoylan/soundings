// What things at the site are made of. Every object uses the standard physical
// material with two changes: the only lamp is the Sun, or the Earth at night, with the
// site's own soft shadows, and all other light comes from the ground and the black sky.
// Round sunset and sunrise a second one without shadows gives the light of the Earth, and
// what stands low is in the shade of the land before its top is.
import {shadowCode} from './sun.js'
import {soilCode} from './regolith.js'
import {SPAN} from './ground.js'
import {SKYLINE} from './frame.js'

export function createMatter({T,renderer,sun,soil,near=null,earth=new T.Vector3(-.5,.86,0),fill=new T.Color(0,0,0),quality='high'}){
  const lamp=new T.DirectionalLight(0xffffff,Math.PI);lamp.name='Sun'
  const pale=new T.HemisphereLight(0x000000,0x000000,Math.PI);pale.name='Earth'
  // The surroundings as something shiny would mirror them two metres up.
  const dome=new T.Mesh(new T.SphereGeometry(10,48,32),new T.ShaderMaterial({
    side:T.BackSide,depthWrite:false,
    uniforms:{moonSun:sun.uniforms.moonSun,sunLight:{value:sun.light},soil:{value:soil},earth:{value:earth},earthLight:{value:fill}},
    vertexShader:'varying vec3 way;void main(){way=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`varying vec3 way;uniform vec3 moonSun,sunLight,soil,earth,earthLight;
      ${soilCode}
      void main(){
        vec3 d=normalize(way),c=vec3(0.);
        if(d.y<.004){
          float up=max(-d.y,.02),g=acos(clamp(dot(moonSun,-d),-1.,1.));
          // Rough ground seen low is mostly its own small slopes.
          c=soil*(moonSoil(moonSun.y,up+.10,g)*vec3(1.,.985,.955)*sunLight+moonSoil(earth.y,up+.10,acos(clamp(dot(earth,-d),-1.,1.)))*earthLight)*smoothstep(.004,-.012,d.y);
        }
        gl_FragColor=vec4(c,1.);
      }`
  }))
  const around=new T.Scene();around.add(dome)
  const maker=new T.PMREMGenerator(renderer)
  let made=null,height=-1,level=0,weak=0
  const users=new Set()
  function surround(){
    if(Math.abs(sun.direction.y-height)<.012&&Math.abs(sun.light.g-level)+Math.abs(fill.g-weak)<=.04*(level+weak)+.002)return false
    height=sun.direction.y;level=sun.light.g;weak=fill.g
    const old=made
    const target=renderer.getRenderTarget(),auto=renderer.autoClear
    made=maker.fromScene(around,0,.1,100,{size:128})
    renderer.setRenderTarget(target);renderer.autoClear=auto
    for(const m of users)m.envMap=made.texture
    old?.dispose()
    return true
  }
  // The skyline under a low Sun, the Sun itself and half its width, all as slopes, and
  // whether it is low at all.
  const low={value:new T.Vector4(0,1,.005,0)}
  const taps=quality==='high'?10:quality==='medium'?7:4
  function patch(material){
    material.defines={...material.defines,SEARCH:quality==='low'?4:7,TAPS:taps}
    const before=material.onBeforeCompile,key=material.customProgramCacheKey?.()??''
    material.onBeforeCompile=(shader,r)=>{
      before?.call(material,shader,r)
      Object.assign(shader.uniforms,{moonStill:sun.uniforms.moonStill,moonMoving:sun.uniforms.moonMoving,moonStillFrom:sun.uniforms.moonStillFrom,moonCloseFrom:sun.uniforms.moonCloseFrom,moonMovingFrom:sun.uniforms.moonMovingFrom,moonStillSize:sun.uniforms.moonStillSize,moonCloseSize:sun.uniforms.moonCloseSize,moonMovingSize:sun.uniforms.moonMovingSize,moonSun:sun.uniforms.moonSun,moonSunHalf:sun.uniforms.moonSunHalf})
      Object.assign(shader.uniforms,{moonLand:near,moonLow:low})
      shader.vertexShader=shader.vertexShader.replace('#include <common>',`#include <common>
        varying vec3 moonAt;varying float moonClear;uniform sampler2D moonLand;uniform vec4 moonLow;`).replace('#include <project_vertex>',`#include <project_vertex>
        vec4 moonHere=vec4(transformed,1.);
        #ifdef USE_BATCHING
          moonHere=batchingMatrix*moonHere;
        #endif
        #ifdef USE_INSTANCING
          moonHere=instanceMatrix*moonHere;
        #endif
        moonAt=(modelMatrix*moonHere).xyz;moonClear=1.;
        if(moonLow.w>0.){
          // What the land hides at the foot it does not hide farther up: at the height of the
          // eyes only the skyline is left, and the ridge in the west is 266 metres away.
          vec4 land=textureLod(moonLand,moonAt.xz/${SPAN.toFixed(1)}+.5,0.);float up=max(moonAt.y-land.x,0.)/1.64;
          moonClear=smoothstep(-moonLow.z,moonLow.z,moonLow.y-(up<1.?mix(max(land.y,moonLow.x),moonLow.x,up):moonLow.x-(up-1.)*.00617));
        }`)
      shader.fragmentShader=shader.fragmentShader.replace('#include <common>',`#include <common>
        varying vec3 moonAt;varying float moonClear;uniform vec3 moonSun;
        ${shadowCode}`).replace('#include <lights_fragment_begin>',T.ShaderChunk.lights_fragment_begin.replace('getDirectionalLightInfo( directionalLight, directLight );',`getDirectionalLightInfo( directionalLight, directLight );
        directLight.color*=moonEclipse(moonAt,inverseTransformDirection(geometryNormal,viewMatrix),moonSun);directLight.color*=moonClear;`))
    }
    material.customProgramCacheKey=()=>key+'|moon'
    users.add(material);if(made)material.envMap=made.texture
    return material
  }
  return {
    lamp,pale,surround,patch,
    // matter({color,roughness,metalness,map,normalMap,…}): options of
    // MeshStandardMaterial, or of MeshPhysicalMaterial with physical:true.
    matter({physical=false,...options}={}){
      return patch(new T[physical?'MeshPhysicalMaterial':'MeshStandardMaterial']({roughness:.8,metalness:0,envMapIntensity:1,...options}))
    },
    follow(){
      low.value.set(Math.tan((sun.direction.x<0?SKYLINE.west:SKYLINE.east)*Math.PI/180),sun.tangent,sun.uniforms.moonSunHalf.value,near&&sun.tangent<.16?1:0)
      pale.color.copy(fill);pale.position.copy(earth);lamp.color.copy(sun.light);lamp.position.copy(sun.direction).multiplyScalar(50);lamp.target.position.set(0,0,0);lamp.target.updateMatrixWorld()
    },
    dispose(){dome.geometry.dispose();dome.material.dispose();maker.dispose();made?.dispose();for(const m of users)m.dispose();users.clear()}
  }
}
