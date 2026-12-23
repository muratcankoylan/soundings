// Eagle in the air, seen from the window behind which the commander stood. The
// ground knows three things about it: where it is, its shadow and its dust.
import {smooth,clamp} from './frame.js'
import {heightCode,soilCode,flightCode} from './regolith.js'
import {layCode} from './field.js'

// The eye of whoever stands at the left window, from the middle of the four feet:
// metres forward, to the right and up.
export const WINDOW={fore:1.33,side:-.56,up:5.15}
export const AXIS=3.6 // about which height Eagle leans

// The engine reaches the dust from about thirty metres on, and stirs it in
// earnest under ten.
export const stir=(height,thrust=1)=>thrust*(.12*smooth(36,18,height)+.88*smooth(22,1.5,height))

export function createApproach({T,renderer,world}){
  const {sun,regolith,ground,scene}=world,u=regolith.flight,N=256
  const outline=new T.WebGLRenderTarget(N,N,{format:T.RedFormat,type:T.UnsignedByteType,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter,generateMipmaps:true,depthBuffer:false})
  const white=new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide,depthTest:false,depthWrite:false,toneMapped:false}),box=new T.Scene(),lamp=new T.OrthographicCamera(-8,8,8,-8,0,60)
  box.overrideMaterial=white;box.matrixWorldAutoUpdate=false;lamp.layers.enable(1)
  const side=u.eagleSide.value,rise=u.eagleRise.value,before=new T.Color(),drawn=new T.Quaternion(),ahead=new T.Quaternion(0,-1,0,0)
  u.eagle.value=outline.texture;u.eagleWide.value=16
  // Its outline as the Sun sees it, drawn from the real shape. Eagle stands turned and
  // leaning, so for this one picture it goes to where the ship flies.
  function trace(){
    const eagle=world.part('lander')?.group,auto=renderer.autoClear,alpha=renderer.getClearAlpha(),{position:at,quaternion:turn}=ship
    drawn.copy(turn)
    side.set(0,1,0).cross(sun.direction).normalize();rise.copy(sun.direction).cross(side).normalize()
    lamp.position.copy(at).addScaledVector(sun.direction,30);lamp.up.copy(rise);lamp.lookAt(at);lamp.updateMatrixWorld();lamp.updateProjectionMatrix()
    renderer.getClearColor(before);renderer.setClearColor(0x000000,1);renderer.autoClear=true;renderer.setRenderTarget(outline)
    if(eagle){
      const parent=eagle.parent,seen=[],place=eagle.position.clone(),stand=eagle.quaternion.clone()
      eagle.traverse(o=>{if(o.userData.clear&&o.visible){o.visible=false;seen.push(o)}})
      box.children.length=0;box.children.push(eagle);eagle.parent=box
      // Its ladder points forward along +z, and the ship flies along -z.
      eagle.position.set(0,-AXIS,0).applyQuaternion(turn).add(at);eagle.quaternion.multiplyQuaternions(turn,ahead);eagle.updateMatrixWorld(true)
      renderer.render(box,lamp)
      box.children.length=0;eagle.parent=parent;for(const o of seen)o.visible=true
      eagle.position.copy(place);eagle.quaternion.copy(stand);eagle.updateMatrixWorld(true)
    }else renderer.clear()
    renderer.setRenderTarget(null);renderer.setClearColor(before,alpha);renderer.autoClear=auto
  }
  // The dust leaves along the ground on all sides, in streaks, a little higher the
  // farther it gets. Boulders stand out of it. It falls back at once when the
  // engine stops: there is no air to hold it.
  const rings=26,parts=72,points=[],index=[]
  for(let i=0;i<=rings;i++)for(let j=0;j<=parts;j++){const a=j/parts*Math.PI*2,r=.6*(130/.6)**(i/rings);points.push(Math.cos(a)*r,0,Math.sin(a)*r)}
  for(let i=0;i<rings;i++)for(let j=0;j<parts;j++){const a=i*(parts+1)+j,b=a+parts+1;index.push(a,a+1,b,b,a+1,b+1)}
  const disc=new T.BufferGeometry();disc.setAttribute('position',new T.Float32BufferAttribute(points,3));disc.setIndex(index)
  const blast={value:new T.Vector4()} // under the engine, strength, seconds
  const veil=new T.ShaderMaterial({
    uniforms:{...regolith.uniforms,...u,blast},transparent:true,depthWrite:false,side:T.DoubleSide,
    blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,
    vertexShader:`uniform vec4 blast;uniform vec3 eye;varying vec3 world;
      ${heightCode}
      void main(){vec2 p=blast.xy+position.xz;float r=length(position.xz);world=vec3(p.x,moonShape(p).x+.05+r*.024,p.y);gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);}`,
    fragmentShader:`uniform vec4 blast;uniform vec3 eye,moonSun,soil,sunLight;varying vec3 world;
      ${soilCode}${layCode}${flightCode}
      void main(){
        vec2 d=world.xz-blast.xy;float r=length(d);d/=max(r,.01);
        float ray=moonWash(d*9.+31.)*.6+moonWash(d*27.-7.)*.4,puff=moonWash(vec2(r*.16-blast.w*5.,ray*11.))*.6+moonWash(vec2(r*.5-blast.w*13.,ray*29.+5.))*.4;
        float thick=blast.z*smoothstep(.6,5.,r)*exp(-r/(9.+34.*blast.z))*(.25+2.2*ray*puff)*smoothstep(128.,90.,r);
        vec3 toEye=normalize(eye-world);
        float g=acos(clamp(dot(moonSun,toEye),-1.,1.));
        gl_FragColor=vec4(soil*sunLight*moonPhase(g)*(.86+.3*ray)*(1.-.75*eagleShade(world)),1.-exp(-thick*min(1./max(toEye.y,.05),7.)));
      }`
  })
  const sheet=new T.Mesh(disc,veil);sheet.frustumCulled=false;sheet.renderOrder=6;sheet.visible=false
  // The body of the ship, as something that the cabin and the eye hang on to.
  const ship=new T.Group();ship.name='Eagle in flight';ship.rotation.order='YXZ'
  const eye=new T.Object3D();eye.position.set(WINDOW.side,WINDOW.up-AXIS,-WINDOW.fore);ship.add(eye)
  let on=false,fresh=false,wait=0
  return {
    ship,eye,outline,
    get on(){return on},
    async prime(target,camera){world.fly(true);const m=regolith.mesh.material;renderer.setRenderTarget(target);const ready=renderer.compileAsync(scene,camera);renderer.setRenderTarget(null);await ready;return m},
    begin(){on=fresh=true;world.fly(true);scene.add(ship,sheet)},
    // height is that of the feet above the plain. lean is back, roll is to the
    // right, heading clockwise from north. dust is from 0 to 1.
    pose({x,z,height,lean=0,roll=0,heading=270,dust=null,seconds=0,still=false},dt=1){
      const floor=ground.height(0,0)
      ship.position.set(x,floor+height+AXIS,z);ship.rotation.set(lean,-heading*Math.PI/180,-roll);ship.updateMatrixWorld(true)
      u.eagleAt.value.copy(ship.position)
      // The outline follows the ship in steps. From high up nobody sees small ones, and in
      // the end it is drawn once more.
      wait-=dt;const off=drawn.angleTo(ship.quaternion)
      if(fresh||wait<=0&&off>(height<40?.045:.15)||still&&off>.002){fresh=false;wait=.2;trace()}
      // The dust lies where the axis of the engine meets the ground.
      const k=clamp((height+1)*Math.tan(lean),-60,60),a=heading*Math.PI/180
      blast.value.set(x+Math.sin(a)*k,z-Math.cos(a)*k,dust??stir(height),seconds%4096);sheet.visible=blast.value.z>.002
    },
    end(){if(!on)return;on=false;scene.remove(ship,sheet);world.fly(false)},
    dispose(){outline.dispose();white.dispose();disc.dispose();veil.dispose()}
  }
}
