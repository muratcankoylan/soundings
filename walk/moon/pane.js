// The photograph as a door. In the museum a pane hangs just in front of the
// print and shows the Moon at the same place on the screen. On the Moon a frame
// stands where the visitor stepped out, and shows the room. From afar it is no
// larger than a picture on an easel. It grows when they come back to it.
import {BESIDE,multiply,oblique} from './gate.js'
import {block,gather} from './shapes.js'
import {scanCode} from './scan.js'

const through='varying vec2 at;void main(){at=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}'
// Any closer and the first panels behind the wall tear apart.
const CLEAR=.66
// How large it is for somebody so many metres away from it: 1 is as large as the
// print, and nobody can touch it before it is. It is less than half at 4.5 metres, and
// goes on shrinking to 15 percent at 15, so that it never outshines what stood here.
export const grown=metres=>{const far=Math.max(0,Math.min(13.7,metres-1.3));return 1/(1+far*far/(2.333*(far+.5)))}

export function createPane({T,renderer,print,sheet,door,matter,parent,finished=1}){
  const {width,height,y}=sheet
  // Eight bits with the curve of a screen, or the dark ground would show bands.
  const target=new T.WebGLRenderTarget(4,4,{colorSpace:T.SRGBColorSpace,depthBuffer:false,generateMipmaps:false})
  const uniforms={world:{value:target.texture},print:{value:print.material.map},blend:{value:0},size:{value:new T.Vector2(1,1)}}
  const picture=options=>new T.ShaderMaterial({uniforms,vertexShader:through,toneMapped:false,...options,
    fragmentShader:`uniform sampler2D world,print;uniform float blend;uniform vec2 size;varying vec2 at;${scanCode}
      void main(){
        vec3 c=texture2D(world,gl_FragCoord.xy/size).rgb;
        // The print hangs without the teal cast of its scan, and so it fades.
        if(blend<1.)c=mix(scan(texture2D(print,at).rgb),c,blend);
        // The Moon is developed already. The museum leaves it as it is.
        gl_FragColor=vec4(c,1.+blend*${(finished-1).toFixed(1)});
        #include <colorspace_fragment>
      }`})
  const glass=new T.Mesh(print.geometry,picture())
  glass.position.copy(print.position);glass.position.z+=.002
  glass.renderOrder=1;glass.visible=false
  // With the eye almost in the sheet the near plane cuts it. What shows through
  // the cut is a shallow box behind it, and that carries the same picture.
  const deep={side:T.BackSide,depthFunc:T.AlwaysDepth}
  const recess=new T.Mesh(new T.BoxGeometry(width,height,.3),picture(deep))
  recess.position.copy(print.position);recess.position.z-=.15
  recess.renderOrder=1e4;recess.visible=false;recess.frustumCulled=false
  print.parent.add(glass,recess)

  // Outside. The opening writes an alpha of -1, which film.js leaves open.
  const nothing=options=>new T.ShaderMaterial({vertexShader:through,fragmentShader:'void main(){gl_FragColor=vec4(0.,0.,0.,-1.);}',blending:T.NoBlending,...options})
  const frame=new T.Group();frame.name='The way back'
  frame.matrixAutoUpdate=false;frame.matrix.fromArray(door.outside)
  const hole=new T.Mesh(new T.PlaneGeometry(width,height).rotateY(Math.PI),nothing())
  const pit=new T.Mesh(new T.BoxGeometry(width,height,.3),nothing(deep))
  hole.position.y=pit.position.y=y;pit.position.z=.15
  pit.renderOrder=1e4;pit.visible=false;pit.frustumCulled=false
  const colour=(r,g,b)=>new T.Color().setRGB(r,g,b)
  // Dark enough for a Sun that shines straight at it: polished bronze burns out there,
  // and on a grey step no letters can be read. As a metal the step has no sheen, which
  // would be brighter in that Sun than black paint itself.
  const bronze=matter({color:colour(.15,.094,.042),metalness:1,roughness:.52}),board=matter({color:colour(.017,.016,.015),metalness:1,roughness:1})
  const kit=gather(T),low=y-height/2,top=y+height/2,edge=.09
  for(const side of [-1,1])kit.add(block(T,edge,top+edge+.5,edge,side*(width+edge)/2,(top+edge-.5)/2,.01),bronze)
  kit.add(block(T,width,edge,edge,0,top+edge/2,.01),bronze)
  // Its lip is short, or it would hide the words from somebody who stands before it.
  kit.add(block(T,width,.05,.27,0,low-.025,.035),bronze)
  // The step is closed down to the soil, and the back is the back of a print.
  kit.add(block(T,width,low+.45,.06,0,(low-.5)/2,.01),board)
  kit.add(block(T,width,height,.012,0,y,.04),board)
  kit.build(frame,{shadow:false})
  const paper=write(T,2048,166,(c,w,h)=>{
    c.font='600 64px Menlo,Consolas,monospace';c.textAlign='center';c.textBaseline='middle'
    ;['BACK TO THE MUSEUM','THIS FRAME WAS NEVER HERE. IT THROWS NO SHADOW.'].forEach((line,i)=>c.fillText(line,w/2,h/2+(i-.5)*64,w-40))
  })
  const reverse=write(T,1024,512,(c,w,h)=>{
    c.textAlign='left';c.textBaseline='top'
    c.font='600 76px Menlo,Consolas,monospace';c.fillText('AS11-40-5903',60,70)
    c.font='34px Menlo,Consolas,monospace'
    ;['The back of a photograph.','The ground in front of it is a reconstruction','from photographs, maps and measurements.','Walk round to go back to the museum.'].forEach((line,i)=>c.fillText(line,60,200+i*56,w-100))
  })
  const words=(map,w,h,x,yy,z,back)=>{
    // White paint in the same Sun as the frame. Where no Sun is, a little light of its own.
    const m=matter({map,color:colour(.5,.5,.5),roughness:1,emissive:0xffffff,emissiveMap:map,emissiveIntensity:back?.012:.075,transparent:true,depthWrite:false})
    const o=new T.Mesh(new T.PlaneGeometry(w,h),m);if(!back)o.rotation.y=Math.PI
    o.position.set(x,yy,z);frame.add(o)
  }
  words(paper,3.72,.3015,0,low-.236,-.024)
  words(reverse,2.2,1.1,-.9,1.9,.049,true)
  frame.add(hole,pit);frame.visible=false
  parent.add(frame);frame.updateMatrixWorld(true)

  const full=frame.matrix.clone(),scale=new T.Vector3(),plane=new T.Plane(),lens=new T.Matrix4(),up=new T.Vector3(0,0,1)
  let wide=0,high=0,part=1
  return {
    target,frame,glass,recess,
    // The opening as it is now, in the doorway's own metres.
    get area(){return [-width/2*part,low*part,width/2*part,top*part]},
    resize(w,h){
      if(w===wide&&h===high)return
      wide=w;high=h;target.setSize(w,h);uniforms.size.value.set(w,h)
    },
    // blend 0 is the photograph, 1 the Moon. distance is from the eye to the sheet.
    inside(blend,distance){
      uniforms.blend.value=blend
      glass.visible=blend>0;recess.visible=blend>=1&&Math.abs(distance)<BESIDE
      frame.visible=false
    },
    outside(distance,size=1){
      glass.visible=recess.visible=false
      if(size!==part){part=size;frame.matrix.copy(full).scale(scale.setScalar(size));frame.updateMatrixWorld(true)}
      frame.visible=true;pit.visible=Math.abs(distance)<BESIDE
    },
    // 'glance' becomes the eye outside as it would stand in the museum, behind
    // the wall. Its near plane moves onto the sheet, so that the wall is gone.
    museum(eye,glance,{near,far}){
      multiply(door.leave,eye.matrixWorld.elements,glance.matrixWorld.elements)
      glance.matrixWorld.decompose(glance.position,glance.quaternion,scale)
      glance.matrixWorldInverse.copy(glance.matrixWorld).invert()
      glance.fov=eye.fov;glance.aspect=eye.aspect;glance.zoom=eye.zoom;glance.near=near;glance.far=far
      glance.updateProjectionMatrix()
      const wall=Math.max(print.position.z+.06,glance.position.z+CLEAR)
      plane.set(up,-wall).applyMatrix4(glance.matrixWorldInverse)
      oblique(glance.projectionMatrix.elements,[plane.normal.x,plane.normal.y,plane.normal.z,plane.constant],lens.elements)
      glance.projectionMatrix.copy(lens);glance.projectionMatrixInverse.copy(lens).invert()
      return glance
    },
    dispose(){target.dispose();for(const o of [glass,recess]){o.removeFromParent();o.material.dispose()}recess.geometry.dispose();frame.removeFromParent();paper.dispose();reverse.dispose()}
  }
}
// Pale letters on nothing.
function write(T,w,h,draw){
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h
  const c=canvas.getContext('2d');c.fillStyle='#e9dcc0';draw(c,w,h)
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  return map
}
