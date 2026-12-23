// One hard light and nothing to scatter it. The Sun is half a degree wide, so a
// shadow is sharp at the boot and soft by the time it has crossed the site.
// When it is down the Earth takes its place, four times as wide: see sky.js.
// Things that stand still share one large shadow map, drawn again only when the
// light has moved. Whatever moves has a small one of its own.
export const WIDTH=.00916 // the Sun's diameter in radians, seen from here in July

export const shadowCode=`
uniform sampler2D moonStill,moonMoving;
uniform mat4 moonStillFrom,moonMovingFrom;
uniform vec4 moonStillSize,moonMovingSize; // metres across, metres up, metres deep, one texel in metres
uniform float moonSunHalf; // half the width of the light, in radians
float moonGrain(vec2 p){return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715))));}
vec2 moonDisk(int i,float n,float turn){
  float r=sqrt((float(i)+.5)/n),a=float(i)*2.399963+turn;
  return vec2(cos(a),sin(a))*r;
}
// How much of the light passes at one point of the map: its four nearest texels are
// asked and weighed. One texel alone would show the grid as a halftone at the edge.
float moonPass(sampler2D map,vec2 uv,float z){
  vec2 p=uv*vec2(textureSize(map,0))-.5,f=fract(p);ivec2 i=ivec2(floor(p));
  vec4 pass=step(vec4(z),vec4(texelFetch(map,i,0).r,texelFetch(map,i+ivec2(1,0),0).r,texelFetch(map,i+ivec2(0,1),0).r,texelFetch(map,i+ivec2(1,1),0).r));
  return mix(mix(pass.x,pass.y,f.x),mix(pass.z,pass.w,f.x),f.y);
}
float moonCast(sampler2D map,vec3 at,vec4 size,float slack){
  if(any(lessThan(at,vec3(.001)))||any(greaterThan(at.xy,vec2(.999))))return 1.;
  float z=min(at.z,.9999),turn=moonGrain(gl_FragCoord.xy)*6.2831853,sum=0.,hit=0.;
  // The coarser the map, the more slack a face needs before it counts as in its own shadow.
  float bias=(slack+max(0.,size.w-.03)*.5)/size.z,far=max(z*size.z,.4);
  vec2 wide=vec2(max(moonSunHalf*min(far,35.),size.w*1.4))/size.xy;
  // The first look goes straight at the light, so that a thin rod is never missed.
  for(int i=0;i<SEARCH;i++){
    float d=textureLod(map,at.xy+(i==0?vec2(0.):moonDisk(i,float(SEARCH),turn))*wide,0.).r;
    if(d<z-bias){sum+=d;hit+=1.;}
  }
  if(hit<.5)return 1.;
  float gap=(z-sum/hit)*size.z;
  vec2 soft=vec2(max(moonSunHalf*gap,size.w*.9))/size.xy;
  float lit=0.;
  for(int i=0;i<TAPS;i++)lit+=moonPass(map,at.xy+moonDisk(i,float(TAPS),turn+1.3)*soft,z-bias);
  return lit/float(TAPS);
}
// 1 in the light, 0 in the shadow of anything that stands here.
float moonEclipse(vec3 world,vec3 face,vec3 sun){
  float slope=clamp(1.-dot(face,sun),0.,1.);
  vec3 p=world+face*(.006+.022*slope);
  vec3 a=(moonStillFrom*vec4(p,1.)).xyz,b=(moonMovingFrom*vec4(p,1.)).xyz;
  float lit=moonCast(moonStill,a,moonStillSize,.012+.03*slope);
  return lit>0.?lit*moonCast(moonMoving,b,moonMovingSize,.012):0.;
}
`

export function createSun({T,renderer,quality='high'}){
  const direction=new T.Vector3(1,.25,0).normalize()
  const wide=quality==='high'?4096:quality==='medium'?2048:1024
  const make=(w,h)=>{
    const depth=new T.DepthTexture(w,h,T.UnsignedIntType)
    depth.minFilter=depth.magFilter=T.NearestFilter
    const target=new T.WebGLRenderTarget(w,h,{depthTexture:depth,minFilter:T.NearestFilter,magFilter:T.NearestFilter,format:T.RedFormat,type:T.UnsignedByteType,generateMipmaps:false})
    const view=new T.OrthographicCamera(-1,1,1,-1,0,1);view.layers.enable(1)
    return {target,view,from:new T.Matrix4(),size:new T.Vector4()}
  }
  // The region whose contents throw shadows: x, z and height in metres. It reaches from
  // the television camera in the north to the seismometer in the south.
  const site={x:-1,z:4.8,w:58,d:50.4,h:8.4}
  const still=make(wide,wide/2),moving=make(quality==='low'?256:512,quality==='low'?256:512)
  const flat=new T.MeshBasicMaterial({colorWrite:false,side:T.DoubleSide})
  const bias=new T.Matrix4().set(.5,0,0,.5, 0,.5,0,.5, 0,0,.5,.5, 0,0,0,1)
  const uniforms={
    moonStill:{value:still.target.depthTexture},moonMoving:{value:moving.target.depthTexture},
    moonStillFrom:{value:still.from},moonMovingFrom:{value:moving.from},
    moonStillSize:{value:still.size},moonMovingSize:{value:moving.size},
    moonSun:{value:direction},moonSunTangent:{value:.25},moonSunHalf:{value:WIDTH/2},
    // How much of all light a shadow takes away: less than 1 while the Earth lights it.
    moonShare:{value:1}
  }
  const up=new T.Vector3(0,1,0),side=new T.Vector3(),rise=new T.Vector3(),middle=new T.Vector3()
  function aim(map,centre,half,tall,deep){
    // Light space: across the Sun's direction and level, then up, then along it.
    side.crossVectors(up,direction).normalize();rise.crossVectors(direction,side)
    const c=map.view
    c.position.copy(centre).addScaledVector(direction,deep/2)
    c.up.copy(rise);c.lookAt(centre)
    c.left=-half;c.right=half;c.top=tall/2;c.bottom=-tall/2;c.near=0;c.far=deep
    c.updateProjectionMatrix();c.updateMatrixWorld()
    map.from.copy(bias).multiply(c.projectionMatrix).multiply(c.matrixWorldInverse)
    map.size.set(half*2,tall,deep,Math.max(half*2/map.target.width,tall/map.target.height))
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
  const drawn=new T.Vector3()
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
    cast(group){
      if(!stale&&drawn.dot(direction)>.9999995)return false
      const e=Math.asin(direction.y),tall=site.w*Math.sin(e)+site.h*Math.cos(e)+.6
      middle.set(site.x,site.h/2-.4,site.z)
      // Near noon the light may come from any side, and then the longer one counts.
      aim(still,middle,(e>1.2?site.w:site.d)/2,tall,site.w*Math.cos(e)+site.h*Math.sin(e)+2)
      draw(still,group);drawn.copy(direction);stale=false
      return true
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
