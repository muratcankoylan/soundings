// One hard light and nothing to scatter it. The Sun is half a degree wide, so a
// shadow is sharp at the boot and soft by the time it has crossed the site.
// When it is down the Earth takes its place, four times as wide: see sky.js.
// Things that stand still share one large shadow map, drawn again only when the
// light has moved. Its lower half holds the whole site. Its upper half holds the few
// metres round the visitor, five times as fine: under a low Sun one dot of the lower
// half is ten centimetres long on the ground, and a strut would throw a comb.
// Whatever moves has a small one of its own.
import {PLACES} from './places.js'

export const WIDTH=.00916 // the Sun's diameter in radians, seen from here in July

export const shadowCode=`
uniform sampler2D moonStill,moonMoving;
uniform mat4 moonStillFrom,moonCloseFrom,moonMovingFrom;
uniform vec4 moonStillSize,moonCloseSize,moonMovingSize; // metres across the picture, metres up, metres deep, one texel in metres
uniform float moonSunHalf; // half the width of the light, in radians
float moonGrain(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
vec2 moonDisk(int i,float n,float turn){
  float r=sqrt((float(i)+.5)/n),a=float(i)*2.399963+turn;
  return vec2(cos(a),sin(a))*r;
}
// How much of the light passes at one point of the map: four texels round it are asked
// and weighed. One alone would show the grid as a halftone at the edge. In a wide soft
// edge they lie 'n' texels apart, so that few of them make an even slope.
float moonPass(sampler2D map,vec2 uv,float z,float n){
  vec2 p=uv*vec2(textureSize(map,0))/n-.5,f=fract(p);ivec2 i=ivec2((floor(p)+.5)*n),j=ivec2(int(n),0);
  vec4 pass=step(vec4(z),vec4(texelFetch(map,i,0).r,texelFetch(map,i+j,0).r,texelFetch(map,i+j.yx,0).r,texelFetch(map,i+j.xx,0).r));
  return mix(mix(pass.x,pass.y,f.x),mix(pass.z,pass.w,f.x),f.y);
}
// 'at' is looked up between 'low' and 'high', a part of the picture.
float moonCastIn(sampler2D map,vec3 at,vec4 size,float slack,vec2 low,vec2 high){
  if(at.z<.001||any(lessThan(at.xy,low+.001))||any(greaterThan(at.xy,high-.001)))return 1.;
  float z=min(at.z,.9999),turn=moonGrain(gl_FragCoord.xy)*6.2831853,sum=0.,hit=0.;
  // The coarser the map, the more slack a face needs before it counts as in its own shadow.
  float bias=(slack+max(0.,size.w-.03)*.5)/size.z,far=max(z*size.z,.4);
  vec2 wide=vec2(max(moonSunHalf*min(far,35.),size.w*1.4))/size.xy;
  // The first look goes straight at the light, so that a thin rod is never missed. The
  // others lie closer together towards the middle: what is near throws a narrow edge.
  for(int i=0;i<SEARCH;i++){
    float a=float(i)*2.399963+turn,d=textureLod(map,at.xy+(i==0?vec2(0.):vec2(cos(a),sin(a))*pow((float(i)+.5)/float(SEARCH),1.5))*wide,0.).r;
    if(d<z-bias){sum+=d;hit+=1.;}
  }
  if(hit<.5)return 1.;
  float gap=(z-sum/hit)*size.z;
  float soft=max(moonSunHalf*gap,size.w*1.4),n=max(1.,floor(soft/size.w*.5)),lit=0.;
  for(int i=0;i<TAPS;i++)lit+=moonPass(map,at.xy+moonDisk(i,float(TAPS),turn+1.3)*soft/size.xy,z-bias,n);
  return lit/float(TAPS);
}
float moonCast(sampler2D map,vec3 at,vec4 size,float slack){return moonCastIn(map,at,size,slack,vec2(0.),vec2(1.));}
// 1 in the light, 0 in the shadow of anything that stands here.
float moonEclipse(vec3 world,vec3 face,vec3 sun){
  float slope=clamp(1.-dot(face,sun),0.,1.);
  vec3 p=world+face*(.006+.022*slope),q=world+face*(.003+.011*slope);
  vec3 a=(moonCloseFrom*vec4(q,1.)).xyz,b=(moonMovingFrom*vec4(p,1.)).xyz;
  // Towards its edge the fine half gives way to the other one.
  vec2 e=min(a.xy-vec2(0.,.5),1.-a.xy)*vec2(1.,2.);
  float fine=smoothstep(.02,.12,min(e.x,e.y)),lit=0.;
  if(fine>0.)lit=moonCastIn(moonStill,a,moonCloseSize,.006+.015*slope,vec2(0.,.5),vec2(1.));
  if(fine<1.)lit=mix(moonCastIn(moonStill,(moonStillFrom*vec4(p,1.)).xyz,moonStillSize,.012+.03*slope,vec2(0.),vec2(1.,.49)),lit,fine);
  return lit>0.?lit*moonCast(moonMoving,b,moonMovingSize,.012):0.;
}
`

// The fine half in metres: how far it reaches to each side, how high it is, how far its
// middle lies above the boots, and how far one may walk before it follows.
const FINE={half:6.5,high:3.6,up:.9,step:1.5}
// What stands outside the lower half: the close-up camera beside the great crater.
const OUT=PLACES.camera.filter(p=>p.x>30)

export function createSun({T,renderer,quality='high'}){
  const direction=new T.Vector3(1,.25,0).normalize()
  const wide=quality==='high'?4096:quality==='medium'?2048:1024
  const make=(w,h)=>{
    // Sixteen bits are a millimetre here, and everything is given more slack than that.
    const depth=new T.DepthTexture(w,h,T.UnsignedShortType)
    depth.minFilter=depth.magFilter=T.NearestFilter
    const target=new T.WebGLRenderTarget(w,h,{depthTexture:depth,minFilter:T.NearestFilter,magFilter:T.NearestFilter,format:T.RedFormat,type:T.UnsignedByteType,generateMipmaps:false})
    return {target,...eye()}
  }
  const eye=()=>{
    const view=new T.OrthographicCamera(-1,1,1,-1,0,1);view.layers.enable(1)
    return {view,from:new T.Matrix4(),size:new T.Vector4()}
  }
  // The region whose contents throw shadows: x, z and height in metres. It reaches from
  // the television camera in the north to the seismometer in the south.
  const site={x:-1,z:4.8,w:58,d:50.4,h:8.4}
  const still=make(wide,wide),moving=make(quality==='low'?256:512,quality==='low'?256:512)
  const close={target:still.target,...eye()}
  still.target.scissorTest=true
  const flat=new T.MeshBasicMaterial({colorWrite:false,side:T.DoubleSide})
  // From the light's view to the place in the picture: all of it, or one of its halves.
  const onto=(tall,from)=>new T.Matrix4().set(.5,0,0,.5, 0,tall/2,0,from+tall/2, 0,0,.5,.5, 0,0,0,1)
  const whole=onto(1,0),lower=onto(.5,0),upper=onto(.5,.5)
  const uniforms={
    moonStill:{value:still.target.depthTexture},moonMoving:{value:moving.target.depthTexture},
    moonStillFrom:{value:still.from},moonCloseFrom:{value:close.from},moonMovingFrom:{value:moving.from},
    moonStillSize:{value:still.size},moonCloseSize:{value:close.size},moonMovingSize:{value:moving.size},
    moonSun:{value:direction},moonSunTangent:{value:.25},moonSunHalf:{value:WIDTH/2},
    // How much of all light a shadow takes away: less than 1 while the Earth lights it.
    moonShare:{value:1}
  }
  const up=new T.Vector3(0,1,0),side=new T.Vector3(),rise=new T.Vector3(),middle=new T.Vector3()
  function aim(map,centre,half,tall,deep,part=whole){
    // Light space: across the Sun's direction and level, then up, then along it.
    side.crossVectors(up,direction).normalize();rise.crossVectors(direction,side)
    const c=map.view,share=part===whole?1:.5,w=map.target.width,h=map.target.height*share
    if(part===upper){
      // It moves along with the visitor by whole dots, or every edge would tremble.
      const dot=(axis,size)=>{const at=centre.dot(axis);centre.addScaledVector(axis,Math.round(at/size)*size-at)}
      dot(side,half*2/w);dot(rise,tall/h)
    }
    c.position.copy(centre).addScaledVector(direction,deep/2)
    c.up.copy(rise);c.lookAt(centre)
    c.left=-half;c.right=half;c.top=tall/2;c.bottom=-tall/2;c.near=0;c.far=deep
    c.updateProjectionMatrix();c.updateMatrixWorld()
    map.from.copy(part).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse)
    map.size.set(half*2,tall/share,deep,Math.max(half*2/w,tall/h))
    if(share<1){const low=part===upper?h:0;map.target.viewport.set(0,low,w,h);map.target.scissor.set(0,low,w,h)}
  }
  // A group is drawn on its own, with one plain material and only for its depth.
  // Anything marked with userData.clear lets the Sun through.
  const box=new T.Scene();box.overrideMaterial=flat;box.matrixWorldAutoUpdate=false
  function draw(map,group){
    const target=renderer.getRenderTarget(),auto=renderer.autoClear,parent=group.parent,hidden=[]
    group.traverse(o=>{if(o.userData.clear&&o.visible){o.visible=false;hidden.push(o)}})
    box.children.length=0;box.children.push(group);group.parent=box
    renderer.setRenderTarget(map.target);renderer.autoClear=true
    renderer.render(box,map.view)
    renderer.setRenderTarget(target);renderer.autoClear=auto
    box.children.length=0;group.parent=parent
    for(const o of hidden)o.visible=true
  }
  const drawn=new T.Vector3(),spot=new T.Vector3(),shift=new T.Vector3()
  const none=new T.Group()
  let stale=true,bare=false
  return {
    direction,uniforms,still,moving,site,
    // Its colour and strength. The Sun high in the sky is white and 1.
    light:new T.Color(1,1,1),
    get tangent(){return uniforms.moonSunTangent.value},
    // Bearing, height and width in degrees. Straight overhead a light would have no
    // side, and a shadow no end at the horizon. So it never quite gets to either.
    set(azimuth,elevation,width=.525){
      const a=azimuth*Math.PI/180,e=Math.min(89.9,Math.max(.25,elevation))*Math.PI/180
      uniforms.moonSunHalf.value=width*Math.PI/360
      direction.set(Math.sin(a)*Math.cos(e),Math.sin(e),-Math.cos(a)*Math.cos(e))
      uniforms.moonSunTangent.value=Math.tan(e)
    },
    touch(){stale=true},
    // 'here' is where the visitor stands.
    cast(group,here=null){
      const e=Math.asin(direction.y),deep=site.w*Math.cos(e)+site.h*Math.sin(e)+2,again=stale||drawn.dot(direction)<=.9999995
      middle.set(site.x,site.h/2-.4,site.z)
      if(again){
        // Near noon the light may come from any side, and then the longer one counts.
        aim(still,middle,(e>1.2?site.w:site.d)/2,site.w*Math.sin(e)+site.h*Math.cos(e)+.6,deep,lower)
        draw(still,group);drawn.copy(direction);stale=false
      }
      const {x,z}=here??spot,y=(here?.y??0)+FINE.up,home=Math.abs(x-site.x)<site.w/2+FINE.half&&Math.abs(z-site.z)<site.d/2+FINE.half
      // Out where nothing stands the fine half keeps what it has.
      if(again||shift.set(x,y,z).distanceTo(spot)>FINE.step&&(home||OUT.some(p=>Math.hypot(p.x-x,p.z-z)<12))){
        spot.set(x,y,z);shift.copy(spot)
        // The same depth as in the other half, so that whatever stands towards the Sun is in it.
        // Outside of that half the visitor is in the middle.
        if(home)shift.addScaledVector(direction,middle.sub(spot).dot(direction))
        aim(close,shift,FINE.half,FINE.half*2*Math.sin(e)+FINE.high*Math.cos(e)+.3,deep,upper)
        draw(close,group)
      }
      return again
    },
    // The box behind a mover is long enough for its shadow to reach the ground.
    follow(group,x,y,z,{half=1.5,tall=3}={}){
      middle.set(x,y+tall*.36,z).addScaledVector(direction,-7)
      aim(moving,middle,half,tall,18)
      if(group||!bare)draw(moving,group??none)
      bare=!group
    },
    dispose(){still.target.dispose();still.target.depthTexture.dispose();moving.target.dispose();moving.target.depthTexture.dispose();flat.dispose()}
  }
}
