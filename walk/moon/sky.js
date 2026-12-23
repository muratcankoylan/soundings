// Black sky, one Sun and the Earth. From sunlit ground nothing else was bright
// enough to be seen. When the Sun is down the Earth lights the ground in its
// place, about ten thousand times more weakly, and the stars are out.
import {sky as ephemeris} from './ephemeris.js'
import {skyline} from './today.js'
import {paintEarth} from './earth.js'
import {createStars} from './stars.js'

// How strong the light of the full Earth is in these pictures, with the Sun as 1. True
// would be .0001, but after a while the eye opens up. film.js then keeps the night dark.
// Its colour against sunlight was measured on the Moon's dark side: a fifth more blue.
// https://arxiv.org/abs/1401.1994
const NIGHT=.3,PALE=[.97,1.01,1.23]
const share=x=>Math.min(1,Math.max(0,x)),soft=x=>x*x*(3-2*x)

export function createSky({T,sun,map=paintEarth()}){
  const picture=new T.DataTexture(map.data,map.width,map.height,T.RGBAFormat,T.UnsignedByteType)
  picture.wrapS=T.RepeatWrapping;picture.minFilter=T.LinearMipmapLinearFilter;picture.magFilter=T.LinearFilter
  picture.generateMipmaps=true;picture.anisotropy=4;picture.flipY=false;picture.needsUpdate=true
  const at=new T.Vector3(-.51,.86,0),across=new T.Vector3(),over=new T.Vector3(),up=new T.Vector3(0,1,0)
  const uniforms={
    at:{value:at},across:{value:across},over:{value:over},picture:{value:picture},
    place:{value:new T.Vector2()},light:{value:new T.Vector3(0,1,0)},size:{value:.0165},
    trueSun:{value:new T.Vector3(1,.25,0)},burn:{value:1},bright:{value:1},halo:{value:0},ring:{value:0},corona:{value:0}
  }
  const material=new T.ShaderMaterial({
    uniforms,side:T.BackSide,depthWrite:false,
    vertexShader:`varying vec3 ray;
      void main(){
        ray=position;
        // As far away as anything can be, wherever the visitor stands.
        gl_Position=(projectionMatrix*vec4(mat3(viewMatrix)*position,1.)).xyww;
      }`,
    fragmentShader:`
      varying vec3 ray;uniform vec3 trueSun,at,across,over,light;uniform vec2 place;uniform float size,burn,bright,halo,ring,corona;uniform sampler2D picture;
      void main(){
        vec3 d=normalize(ray),e=d-at,o=d-trueSun;
        // A disc half a degree wide, far too bright to look at.
        float s=acos(clamp(dot(d,trueSun),-1.,1.));
        vec3 c=vec3(1.,.985,.95)*60.*(1.-smoothstep(.0042,.0050,s))*burn;
        // Where the Sun went down its outer corona still stands over the horizon, a cone of
        // light along the way that the planets go. Surveyor 7 took pictures of it in 1968.
        if(corona>0.){o.z*=1.7;c+=vec3(1.,.97,.91)*corona*.000018*pow(max(dot(o,o),.00002),-1.15);}
        vec2 q=vec2(dot(d,across),dot(d,over))/size;float r=dot(q,q);
        if(dot(d,at)>0.&&r<1.2){
          float wide=fwidth(sqrt(r)),edge=1.-smoothstep(1.-wide,1.+wide*.3,sqrt(r));
          vec3 n=vec3(q,sqrt(max(0.,1.-r)));
          // From the disc to the globe: tilt by the latitude below the Moon.
          float cl=cos(place.y),sl=sin(place.y);
          float lat=asin(clamp(n.y*cl+n.z*sl,-1.,1.)),lon=place.x+atan(n.x,n.z*cl-n.y*sl);
          vec2 uv=vec2(lon/6.2831853+.5,.5-lat/3.14159265);
          vec2 dx=dFdx(uv),dy=dFdy(uv);dx.x-=floor(dx.x+.5);dy.x-=floor(dy.x+.5);
          vec3 m=textureGrad(picture,uv,dx,dy).rgb;
          float high=dot(n,light),day=smoothstep(-.02,.30,high)*(.35+.65*max(high,0.));
          vec3 sand=mix(vec3(.115,.125,.055),vec3(.30,.205,.12),smoothstep(.12,.45,abs(lat))*(1.-smoothstep(.45,.75,abs(lat))));
          vec3 land=mix(vec3(.013,.040,.105),sand,m.r);
          land=mix(land,vec3(.72,.76,.80),m.b*.85);
          land=mix(land,vec3(.86,.88,.90),m.g);
          // Air over the sea, thicker toward the edge.
          land+=vec3(.045,.085,.165)*(1.+2.6*pow(1.-n.z,2.5));
          // Sunlight on open water.
          float glint=pow(max(dot(normalize(light+vec3(0.,0.,1.)),n),0.),60.)*(1.-m.r)*(1.-m.g);
          c=mix(c,(land*day+vec3(.5,.47,.40)*glint*.5)*.62*bright,edge);
          // With the Sun behind it, every sunrise and sunset on Earth at once.
          c+=vec3(1.,.20,.045)*ring*exp(-abs(sqrt(r)-1.)/max(wide,.011))*(.45+.55*max(dot(normalize(q),normalize(light.xy+1e-5)),0.));
        }
        // The glare of a lens, and at night the light that the eye itself spreads round the Earth.
        c+=vec3(1.,.985,.95)*(.030*exp(-s*24.)+.006*exp(-s*5.))*burn+vec3(.65,.88,1.22)*halo*.000016/(dot(e,e)+.0012);
        gl_FragColor=vec4(c,0.);
      }`
  })
  const mesh=new T.Mesh(new T.IcosahedronGeometry(1,2),material)
  mesh.frustumCulled=false;mesh.renderOrder=9;mesh.name='sky'
  const stars=createStars({T,earth:uniforms.at,size:uniforms.size})
  let now,dusk=0,dim=1,cool=0
  const other=new T.Color(),fill=new T.Color(0,0,0)
  const rad=Math.PI/180,toward=(v,{azimuth,elevation})=>v.set(Math.sin(azimuth*rad)*Math.cos(elevation*rad),Math.sin(elevation*rad),-Math.cos(azimuth*rad)*Math.cos(elevation*rad))
  return {
    mesh,stars:stars.points,uniforms,earth:at,
    get now(){return now},
    // For film.js. How much of the picture is seen by the light of the Earth, from 0 to 1.
    get dusk(){return cool},
    // And how far it is held back. The ground gets less light the lower the Sun
    // stands, and Eagle does not. A night should look like one, and noon should dazzle.
    get dim(){return dim},
    // What the weaker of the two lights gives while the stronger one throws the shadows.
    fill,
    // Puts the Sun and the Earth where they stood at this moment of the mission, or
    // where they stand now, and lets the stronger of the two throw the shadows.
    set(seconds){
      now=ephemeris(seconds)
      const {sun:s,earth:e}=now,day=toward(uniforms.trueSun.value,s);toward(at,e)
      // How much of the Sun's width stands over the skyline, and past the edge of the Earth.
      const risen=(s.elevation-skyline(s))/s.width+.5,past=(day.angleTo(at)/rad-e.width/2)/s.width+.5,seen=Math.min(risen,past)
      const low=.45+.55*soft(share(s.elevation/9))+.5*soft(share((s.elevation-22)/45))
      // 'late' grows while the last of the Sun goes. The stars wait until it is gone.
      const hidden=past<risen,late=1-soft(share(seen));dusk=1-soft(share(seen*20))
      dim=low+(.6-low)*late;cool=late*(hidden?.2:1)
      // The Earth shines like a ball of chalk in its phase. The less there is of it, the
      // more the eye opens. Eclipsed, nothing is left but the red light that the air bends.
      const a=Math.acos(share(e.lit)*2-1),open=Math.sqrt((Math.sin(a)+(Math.PI-a)*Math.cos(a))/Math.PI)
      if(hidden)other.setRGB(.10,.03,.011)
      else other.setRGB(...PALE).multiplyScalar(NIGHT*open)
      uniforms.halo.value=0;uniforms.corona.value=dusk*(hidden?.1:1/Math.max(open,.2))
      if(seen>0){
        sun.set(s.azimuth,s.elevation,s.width);sun.light.setScalar(soft(share(seen)))
        // While the shadows grow over the whole ground, the eye begins to see in them.
        fill.copy(other).multiplyScalar(hidden?soft(share(1-seen/.3)):.1*soft(share((9-seen)/8))+.9*soft(share(1-seen/1.2)))
      }else{
        // Some minutes after the last of the Sun, things throw shadows by the other light.
        const ready=share(-seen*8)
        sun.set(e.azimuth,e.elevation,e.width);sun.light.copy(other).multiplyScalar(ready)
        fill.copy(other).multiplyScalar(1-ready);if(!hidden)uniforms.halo.value=open*ready
      }
      // In the pictures level ground takes light from high up better than from low down.
      sun.uniforms.moonShare.value=sun.light.g/(sun.light.g+1.6*fill.g+1e-9)
      uniforms.burn.value=share(seen*4);uniforms.bright.value=1-.76*late;uniforms.ring.value=hidden?share(1-past)*dusk*.7:0
      stars.set(seconds,dusk)
      const right=new T.Vector3().crossVectors(at,up).normalize(),rise=new T.Vector3().crossVectors(right,at)
      // North on the disc, turned clockwise from straight up.
      const n=e.north*rad
      over.copy(rise).multiplyScalar(Math.cos(n)).addScaledVector(right,Math.sin(n))
      across.copy(right).multiplyScalar(Math.cos(n)).addScaledVector(rise,-Math.sin(n))
      uniforms.place.value.set(e.longitude*rad,e.latitude*rad);uniforms.size.value=e.width*rad/2
      uniforms.light.value.set(day.dot(across),day.dot(over),-day.dot(at)).normalize()
      return now
    },
    dispose(){mesh.geometry.dispose();material.dispose();picture.dispose();stars.dispose()}
  }
}
