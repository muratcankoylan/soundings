// A panorama. Five times one of the two turned on the spot and photographed all
// round. The prints lie on the world, each in the direction in which it was taken, and
// they open one after another in the order in which he took them. Where two overlap, the
// one whose middle is nearer is on top, so they join like tiles.
import {clamp} from './frame.js'
import {scanCode} from './scan.js'

export const LEAST=4,MOST=12
// The scans go past the edge of the film. This is the part that saw light, measured
// on all prints of the five panoramas: its middle, and half of its width and height.
// Its corners are round.
const MID=[.4804,.507],HALF=[.4428,.4195],CORNER=.53
const ACROSS=4,DOWN=3,EACH=.3 // seconds between one print and the next
const PATIENCE=20 // seconds for one print to arrive. Three at a time need as long on a slow line
// He did not turn on one point. His lens went round a circle of one to two metres, and
// whatever stands near fits only from where the lens was. So the eye goes round with the
// look: the lens whose bearing is nearest counts most, and its neighbours a little.
const BLEND=.19
export function along(places,yaw){
  const off=places.map(p=>Math.atan2(Math.sin(p.yaw-yaw),Math.cos(p.yaw-yaw))**2),least=Math.min(...off),sum=[0,0,0,0]
  places.forEach(({p},i)=>{const w=Math.exp((least-off[i])/(2*BLEND*BLEND));[p.x,p.y,p.z,1].forEach((v,k)=>{sum[k]+=v*w})})
  return sum.slice(0,3).map(v=>v/sum[3])
}
// Where a look falls on one print: 0 to 1 across it and up, or null behind it.
export function onPrint({focal,centre:[cx,cy],width,height},[x,y,z]){
  return z<0?[cx/width-x/z*focal/width,1-cy/height-y/z*focal/height]:null
}
// Which of the prints a look falls on. 'turn' brings it into the frame of a camera.
export function pick(prints,ray,turn){
  let best=null,least=1
  for(const p of prints){
    const at=onPrint(p,turn(p,ray));if(!at)continue
    const x=Math.abs(at[0]-MID[0])/HALF[0],y=Math.abs(at[1]-MID[1])/HALF[1],far=Math.max(x,y,(x+y)*CORNER)
    if(far<least){least=far;best={print:p,at,far}}
  }
  return best
}
// The same sum on the graphics card. 'up' prints hang, the last one is opening like
// a shutter. 'rim' is how far the nearest edge or join is, from 0 to 1.
const pickCode=`
    uniform mat3 turns[${MOST}];uniform vec4 lenses[${MOST}];uniform float up;varying vec3 look;
    int pick(out vec2 at,out float rim){
      int best=-1;float least=1.,next=2.;
      for(int i=0;i<${MOST};i++){
        float open=min(up-float(i),1.);if(open<=0.)break;
        vec3 v=turns[i]*look;if(v.z>=0.)continue;
        vec2 p=lenses[i].zw-v.xy/v.z*lenses[i].xy,q=abs(p-vec2(${MID}))/vec2(${HALF});
        float far=max(max(q.x,q.y),(q.x+q.y)*${CORNER});if(far>=open)continue;
        if(far<least){next=least;least=far;best=i;at=p;}else next=min(next,far);
      }
      rim=min(next-least,1.-least);
      return best;
    }`

export function createRing({T,renderer,parent,layer,photo,quality='high'}){
  // Every print has its cell on one sheet, small enough for a telephone.
  const wide=quality==='low'?512:816,high=Math.round(wide*1280/1224)
  const turns=Array.from({length:MOST},()=>new T.Matrix3()),lenses=Array.from({length:MOST},()=>new T.Vector4())
  const uniforms={turns:{value:turns},lenses:{value:lenses},up:{value:0},sheet:{value:null},show:{value:0},fine:{value:0}}
  const vertexShader='varying vec3 look;void main(){look=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}'
  const shape=new T.SphereGeometry(2.2,24,16)
  const all=new T.Mesh(shape,new T.ShaderMaterial({uniforms,vertexShader,toneMapped:false,side:T.BackSide,depthTest:false,depthWrite:false,
    fragmentShader:`uniform sampler2D sheet;uniform float fine;${pickCode}
    void main(){
      vec2 at;float rim;int i=pick(at,rim);if(i<0)discard;
      vec2 cell=(vec2(float(i%${ACROSS}),float(i/${ACROSS}))+at)/vec2(${ACROSS}.,${DOWN}.);
      vec3 c=textureLod(sheet,cell,fine).rgb;
      // The white edge of the paper, as thin as a hair.
      gl_FragColor=vec4(mix(vec3(.62,.60,.56),c,.7+.3*smoothstep(.0,.004,rim)),1.);
      #include <colorspace_fragment>
    }`}))
  // As in views.js: here the Moon's picture stays open for what lies underneath.
  const hole=new T.Mesh(shape,new T.ShaderMaterial({uniforms,vertexShader,side:T.BackSide,transparent:true,depthTest:false,depthWrite:false,
    blending:T.CustomBlending,blendSrc:T.ZeroFactor,blendDst:T.OneFactor,blendSrcAlpha:T.OneFactor,blendDstAlpha:T.ZeroFactor,
    fragmentShader:`uniform float show;${pickCode}
    void main(){vec2 at;float rim;if(pick(at,rim)<0)discard;gl_FragColor=vec4(0.,0.,0.,-show);}`}))
  hole.renderOrder=51
  for(const m of [all,hole]){m.frustumCulled=false;m.visible=false}
  layer.add(all);parent.add(hole)
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:{image:{value:null}},toneMapped:false,depthTest:false,depthWrite:false,
    vertexShader:'varying vec2 at;void main(){at=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`uniform sampler2D image;varying vec2 at;${scanCode}
    void main(){gl_FragColor=vec4(scan(texture2D(image,at).rgb),1.);}`}))
  quad.frustumCulled=false
  const press=new T.Scene(),flat=new T.OrthographicCamera(-1,1,1,-1,0,1);press.add(quad)
  let sheet=null,stand=null,job=null,ready=[],due=[],laid=0,time=0
  function print(texture,i){
    const auto=renderer.autoClear,x=i%ACROSS*wide,y=(i/ACROSS|0)*high
    quad.material.uniforms.image.value=texture
    sheet.viewport.set(x,y,wide,high);sheet.scissor.set(x,y,wide,high);sheet.scissorTest=true
    renderer.autoClear=false;renderer.setRenderTarget(sheet);renderer.render(press,flat)
    renderer.setRenderTarget(null);renderer.autoClear=auto
    texture.dispose()
  }
  function clear(){
    job?.abort();job=null;for(const t of ready)t?.dispose?.()
    ready=[];due=[];laid=0;time=0;stand=null;uniforms.up.value=uniforms.show.value=0;all.visible=hole.visible=false
    sheet?.dispose();sheet=uniforms.sheet.value=null
  }
  return {
    all,hole,uniforms,
    get on(){return !!stand},get up(){return uniforms.up.value},get full(){return !!stand&&uniforms.up.value>=stand.places.length},
    // The prints of one stand, first to last. Three are fetched at a time.
    open(next,{onTrouble=()=>{}}={}){
      clear();stand=next
      const mine=job=new AbortController(),list=next.places.slice(0,MOST)
      list.forEach(({pose,q},i)=>{
        turns[i].setFromMatrix4(new T.Matrix4().makeRotationFromQuaternion(q)).transpose()
        const {focal,centre:[cx,cy],width,height}=pose;lenses[i].set(focal/width,focal/height,cx/width,1-cy/height)
      })
      sheet=new T.WebGLRenderTarget(ACROSS*wide,DOWN*high,{colorSpace:T.SRGBColorSpace,depthBuffer:false,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
      uniforms.sheet.value=sheet.texture
      let at=0
      const work=()=>{
        if(at>=list.length||mine.signal.aborted)return
        const i=at++
        // Once for every print. What comes after its time is thrown away.
        const come=t=>{
          if(mine.signal.aborted||!due[i])return void t?.dispose()
          due[i]=null;ready[i]=t??false;if(!t)onTrouble(list[i])
          work()
        }
        due[i]={left:PATIENCE,come}
        photo(list[i].pose.id,mine.signal).then(come,()=>come(null))
      }
      for(let k=0;k<3;k++)work()
    },
    // 'show' is how much of the prints there is, 0 to 1. 'start' lets them open.
    update(dt,{show=1,start=true,still=false,fine=0}={}){
      if(!stand)return
      if(show<=0&&!start)return clear()
      for(const d of due)if(d&&(d.left-=dt)<=0)d.come(null)
      // One print a frame goes on the sheet, in their order. A missing one leaves a gap.
      if(laid<stand.places.length&&ready[laid]!==undefined){
        if(ready[laid])print(ready[laid],laid)
        else lenses[laid].set(1e6,1e6,.5,.5)
        ready[laid++]=null
      }
      if(start)time+=dt
      const most=laid
      // Without motion they come up together, or after two seconds as many as there are.
      uniforms.up.value=still?(laid===stand.places.length||time>2?laid:0):Math.min(most,start?Math.max(uniforms.up.value,uniforms.up.value+dt/EACH):uniforms.up.value)
      uniforms.show.value=clamp(show,0,1);uniforms.fine.value=fine
      all.visible=hole.visible=uniforms.up.value>0&&show>0
    },
    // The prints hang round the eye, wherever on the circle it is.
    follow(eye){all.position.copy(eye);hole.position.copy(eye)},
    // How many points of the sheet fall on one of the screen, as a power of two.
    fine:(eye,rows)=>clamp(Math.log2(wide/(stand?.places[0].pose.width??1224)*(stand?.places[0].pose.focal??1280)*2*Math.tan(eye.fov*Math.PI/360)/eye.zoom/rows),0,2),
    close:clear,
    dispose(){clear();all.removeFromParent();hole.removeFromParent();shape.dispose();all.material.dispose();hole.material.dispose();quad.geometry.dispose();quad.material.dispose()}
  }
}
