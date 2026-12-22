// Black sky, one Sun and the Earth. Nothing else was bright enough to be seen
// from sunlit ground.
import {sky as ephemeris} from './ephemeris.js'
import {paintEarth} from './earth.js'

export function createSky({T,sun,map=paintEarth()}){
  const picture=new T.DataTexture(map.data,map.width,map.height,T.RGBAFormat,T.UnsignedByteType)
  picture.wrapS=T.RepeatWrapping;picture.minFilter=T.LinearMipmapLinearFilter;picture.magFilter=T.LinearFilter
  picture.generateMipmaps=true;picture.anisotropy=4;picture.flipY=false;picture.needsUpdate=true
  const at=new T.Vector3(-.51,.86,0),across=new T.Vector3(),over=new T.Vector3(),up=new T.Vector3(0,1,0)
  const uniforms={
    ...sun.uniforms,at:{value:at},across:{value:across},over:{value:over},picture:{value:picture},
    place:{value:new T.Vector2()},light:{value:new T.Vector3(0,1,0)},size:{value:.0165}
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
      varying vec3 ray;uniform vec3 moonSun,at,across,over,light;uniform vec2 place;uniform float size;uniform sampler2D picture;
      void main(){
        vec3 d=normalize(ray),c=vec3(0.);
        float s=acos(clamp(dot(d,moonSun),-1.,1.));
        // A disc half a degree wide, far too bright to look at, and the glare of a lens.
        c+=vec3(1.,.985,.95)*(60.*(1.-smoothstep(.0042,.0050,s))+.030*exp(-s*24.)+.006*exp(-s*5.));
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
          vec3 e=mix(vec3(.013,.040,.105),sand,m.r);
          e=mix(e,vec3(.72,.76,.80),m.b*.85);
          e=mix(e,vec3(.86,.88,.90),m.g);
          // Air over the sea, thicker toward the edge.
          e+=vec3(.045,.085,.165)*(1.+2.6*pow(1.-n.z,2.5));
          // Sunlight on open water.
          float glint=pow(max(dot(normalize(light+vec3(0.,0.,1.)),n),0.),60.)*(1.-m.r)*(1.-m.g);
          c=mix(c,(e*day+vec3(.5,.47,.40)*glint*.5)*.62,edge);
        }
        gl_FragColor=vec4(c,0.);
      }`
  })
  const mesh=new T.Mesh(new T.IcosahedronGeometry(1,2),material)
  mesh.frustumCulled=false;mesh.renderOrder=9;mesh.name='sky'
  let now
  return {
    mesh,uniforms,earth:at,
    get now(){return now},
    // Puts the Sun and the Earth where they stood at this moment of the mission.
    set(seconds){
      now=ephemeris(seconds)
      const {sun:s,earth:e}=now,rad=Math.PI/180
      sun.set(s.azimuth,s.elevation)
      at.set(Math.sin(e.azimuth*rad)*Math.cos(e.elevation*rad),Math.sin(e.elevation*rad),-Math.cos(e.azimuth*rad)*Math.cos(e.elevation*rad))
      const right=new T.Vector3().crossVectors(at,up).normalize(),rise=new T.Vector3().crossVectors(right,at)
      // North on the disc, turned clockwise from straight up.
      const n=e.north*rad
      over.copy(rise).multiplyScalar(Math.cos(n)).addScaledVector(right,Math.sin(n))
      across.copy(right).multiplyScalar(Math.cos(n)).addScaledVector(rise,-Math.sin(n))
      uniforms.place.value.set(e.longitude*rad,e.latitude*rad);uniforms.size.value=e.width*rad/2
      const l=sun.direction
      uniforms.light.value.set(l.dot(across),l.dot(over),-l.dot(at)).normalize()
      return now
    },
    dispose(){mesh.geometry.dispose();material.dispose();picture.dispose()}
  }
}
