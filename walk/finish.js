import {visibility,returnLight,company} from './light.js'
import {grounds} from './practical.js'
import {patina,wear} from './patina.js'
import {ways,waysAt} from './shadow-ways.js'
import * as T from 'three'

export function photograph(image,repeat=false,linear=false) {
  const t=new T.Texture(image)
  if(!linear)t.colorSpace=T.SRGBColorSpace
  if(repeat)t.wrapS=t.wrapT=T.RepeatWrapping
  t.anisotropy=4
  t.needsUpdate=true
  return t
}

export function atlas(bytes){
  const t=new T.DataTexture(new Uint8Array(bytes),1024,1024,T.RGBAFormat)
  t.magFilter=t.minFilter=T.LinearFilter
  t.needsUpdate=true
  return t
}

const surface=grounds+`
  varying vec2 baked,metric;
  varying vec3 world;
  uniform sampler2D plate,film,directLight,bounceLight,albedo,normalScan,scanARM;
  varying vec3 U,V,N;
  uniform float repeatM,projection,print,gi,polish,grey;
  uniform vec2 fit;
  uniform vec3 dye;
  uniform vec2 perMetre;
  uniform float adaptation;
  ${visibility}
  ${returnLight}
  ${wear}
  float square(float x){return x*x;}
  float band(float x,float width){
    float d=max(.00001,fwidth(x));
    return (1.-smoothstep(width,width+d,abs(x)))*min(1.,width/d);
  }
  vec3 lightAt(sampler2D lamp,vec2 uv){
    vec3 l=texture2D(lamp,uv).rgb;
    return l*l;
  }
  float mask(vec2 uv,float edge){
    vec2 q=abs(uv-.5);
    return 1.-smoothstep(.5-edge,.5+edge,max(q.x,q.y));
  }
  void main() {
    if(world.z>7.999 && abs(world.x)<1.56 && world.y<3.95 && world.y>.0001)discard;
    vec3 ray=world-cameraPosition;
    float dist=length(ray);
    vec3 view=normalize(ray);
    vec2 scanUV=metric/repeatM;
    vec3 grain=texture2D(albedo,scanUV).rgb;
    vec3 orm=texture2D(scanARM,scanUV).rgb;
    vec3 bump=texture2D(normalScan,scanUV).xyz*2.-1.;
    vec4 age=worn(world,N);
    // Where people walk the varnish is thin and the boards are flat and bare. In
    // the corners grit lies on it.
    float used=polish>.5?${waysAt}:0.;
    float way=max(0.,used),lie=max(0.,-used)*age.z;
    bump.xy*=1.-.4*way;
    vec3 normal=normalize(N+(.13+.21*(1.-polish))*(bump.x*U+bump.y*V));
    vec3 diff=mix(grain,vec3(dot(grain,vec3(.2126,.7152,.0722))),grey)*dye*mix(1.,age.x,.8);
    // Soft wood gives way first and the grain last. The varnish goes in long marks, on
    // one board sooner than on the next. Nine boards of the scan lie on two metres.
    float fibre=dot(grain,vec3(.3,.56,.14)),bare=0.;
    if(polish>.5){
      float board=metric.y*4.5-.525,own=fract(sin(floor(board)*12.9898)*43758.5453)-.5;
      // They are alike at a joint, and far off, where a board is thinner than a pixel.
      own*=smoothstep(.05,.16,.5-abs(fract(board)-.5))*(1.-smoothstep(.25,.8,fwidth(board)));
      float mark=texture2D(patinaMap,vec2(world.x*.25,world.z*6.)).r-.31;
      bare=smoothstep(0.,.3,way)*smoothstep(.1,.9,way+.6*(age.x-.75)+.45*own+.6*mark+3.*(fibre-.072));
    }
    // Bare boards are walked smooth. Their grain is fainter, and they are lighter.
    vec3 pale=mix(dot(diff,vec3(.3,.6,.1)),.036,.45)*vec3(1.16,1.,.82);
    diff=mix(diff,pale*2.7+.003,.9*bare);
    diff*=1.+.08*age.w*(1.+way);
    diff=mix(diff,vec3(.115,.102,.084),.42*lie);
    float rough=clamp(.27+.62*orm.y-.3*polish+.34*age.y-.12*way+.3*lie,.12,.92);
    float gloss=pow(1.-rough,2.);
    // Close to a foot the light is read beside it.
    vec2 beside=polish>.5?clearOf(world.xz):vec2(0.),lit=baked+beside*perMetre;
    vec3 L=lightAt(directLight,lit)+.0625*gi*lightAt(bounceLight,lit);
    if(polish>.5){
      // The bake spreads the lamps overhead evenly. Their housings do not.
      float even=dot(L,vec3(.2126,.7152,.0722)),part=min(1.,.085/max(even,.001));
      L*=1.-part+part*(.60+1.4*pools(world.xz+beside));
      L+=vec3(.10,.05,.022)*(under(world.xz,vec2(2.36,1.36),.55)+under(world.xz,vec2(4.97,-1.84),1.1)+under(world.xz,vec2(-4.37,-3.72),.99));
      // The tubes in the two kerbs shine out below a lip.
      float lip=max(0.,world.z+5.91);
      L+=vec3(.62,.32,.147)*smoothstep(1.3,1.75,abs(world.x))*smoothstep(-6.2,-5.95,world.z)/(1.+lip*lip*90.);
    }
    float ao=orm.x;
    vec3 c=diff*L*ao*(polish>.5?5.8:5.1);
    c*=clamp(.83+.26*dot(normal,normalize(vec3(.32,.54,.14))),.48,1.3);
    vec3 reflection=reflect(view,normal);
    // Image radiance reaches the floor along the true mirror ray, with a
    // mip bias controlled by the measured roughness. The directional
    // term is kept separate from the broad light reflected by the room.
    float t=(-6.39-world.z)/min(-.005,reflection.z);
    vec3 X=world+reflection*t;
    vec2 exposure=(X.xy-vec2(4.38,2.858))/vec2(4.69,4.904)+.5;
    vec2 gate=(X.xy-vec2(-4.35,2.24))/vec2(5.4,2.514375)+.5;
    float blur=clamp(3.+rough*6.,3.,8.);
    vec3 copy=texture2D(plate,clamp(exposure,.001,.999),blur-1.).rgb*mask(exposure,.068);
    gate=(gate-.5)*fit+.5;
    vec3 motion=texture2D(film,clamp(gate,.001,.999),blur-1.5).rgb*mask(gate,.082);
    motion=sRGBTransferEOTF(vec4(motion,1.)).rgb*lampVisibility(X);
    float grazing=pow(1.-clamp(dot(-view,normal),0.,1.),4.);
    float Fresnel=.034+.65*grazing;
    float live=projection*smoothstep(.02,.15,-reflection.z)*step(0.,t);
    float stain=clamp((fibre+.028)*4.,.27,1.)*(1.+.3*way)*(1.-.75*lie);
    c+=live*(motion*1.1+copy*.68*print)*polish*ao*Fresnel*stain*(.23+gloss);
    if(world.z> -6.35){
      const float g=.288675135;
      vec3 scatter=returnNode(vec2(-g,-g),normal)+returnNode(vec2(g,-g),normal)
                  +returnNode(vec2(-g,g),normal)+returnNode(vec2(g,g),normal);
      c+=projection*ao*diff*scatter*(4.75/(fit.x*fit.y));
    }
    if(polish>.5){
      // High side light skims a narrow inlaid joint either side of the
      // passage. Door width continues outward into the approach.
      // Cool light from six fittings in the adjoining gallery, clipped by both jambs.
      vec2 st=clamp(vec2(abs(world.x),world.z+8.),vec2(0.),vec2(8.,16.));
      float transfer=.05*square(texture2D(directLight,(st*8.+.5)/1024.).a);
      c+=vec3(.28,.672,.597)*diff*ao*transfer*35.*clamp(normal.y,0.,1.);
      c+=reflectedRail(world,reflection,rough,grazing,stain)*ao;
      vec2 alcove=vec2(world.x-.09,world.z-1.197);
      float along=dot(alcove,vec2(.96746,-.253));
      float across=dot(alcove,vec2(.253,.96746));
      float reach=length(vec2(max(0.,abs(along)-2.37),across));
      c+=vec3(1.,.56,.226)*diff*ao*.115/(1.+reach*reach*.57);
      c=varnish(world,reflection,rough,grazing,stain,c);
      float rail=abs(world.x)-1.426;
      float inlay=band(rail,.009)+band(rail-.026,.0026);
      c=mix(c,vec3(.13,.072,.029)*(1.+grazing)*(.51+5.*L),min(1.,inlay));
      float b=length(vec2(max(abs(world.x-2.36)-.77,0.),max(abs(world.z-1.36)-.553,0.)));
      float d=length(vec2(max(abs(world.x+4.35)-.33,0.),max(abs(world.z-.15)-.49,0.)));
      c*=.88+.12*smoothstep(0.,.7,min(b,d));
    }
    c+=L*gloss*vec3(.046,.041,.033);
    if(abs(N.x)>.9){
      // Bearing footprint on the wall, from the 112 by 148 mm pads.
      float z=min(abs(world.z-6.65),min(abs(world.z+4.62),abs(world.z+1.62)));
      vec2 d=max(vec2(z,abs(abs(world.y-2.15)-.52))-vec2(.074,.056),0.);
      c*=.41+.59*smoothstep(.0,.095,length(d));
    }
    gl_FragColor=vec4(c*adaptation,1.);
    #include <colorspace_fragment>
  }`
const vert=`
  varying vec2 baked,metric;
  varying vec3 world,U,V,N;
  attribute vec2 metres;
  attribute vec3 across,along;
  void main(){
    baked=uv;metric=metres;
    U=across;V=along;N=cross(across,along);
    world=(modelMatrix*vec4(position,1.)).xyz;
    gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
  }`

export function finish(scene,description,media,control) {
  const {wood,stone,metal}=media.surfaces
  // Store scalar fields in unused channels before first upload. Preserve baked RGB.
  ways(media.bounce)
  const recipes={wood:[wood,2,[.53,.52,.50],1,.62],
    stone:[stone,3,[.38,.36,.34],.15,.39],
    soot:[metal,2,[.18,.19,.22],.2,.7]}
  // Sheets of one stuff are one mesh: the floor, the ceiling, and all the walls.
  for(const stuff of Object.keys(recipes)){
    const [skin,pitch,dye,polish,grey]=recipes[stuff],sheets=description.sheets.filter(r=>r.mat===stuff)
    const points=[],uv=[],physical=[],across=[],along=[],corners=[]
    for(const r of sheets){
      const [x,y,w,h]=r.rect,first=points.length/3
      const p=new T.Vector3(...r.p),u=new T.Vector3(...r.u),v=new T.Vector3(...r.v)
      for(const [s,t] of [[0,0],[1,0],[1,1],[0,1]]){
        points.push(...p.clone().addScaledVector(u,s).addScaledVector(v,t).toArray())
        uv.push((x+1+(w-2)*s)/1024,(y+1+(h-2)*t)/1024)
        physical.push(u.length()*s,v.length()*t)
        across.push(...u.clone().normalize().toArray());along.push(...v.clone().normalize().toArray())
      }
      corners.push(...[0,1,2,0,2,3].map(i=>first+i))
    }
    const geometry=new T.BufferGeometry()
    geometry.setIndex(corners)
    for(const [k,a,n] of [['position',points,3],['uv',uv,2],['metres',physical,2],['across',across,3],['along',along,3]])
      geometry.setAttribute(k,new T.Float32BufferAttribute(a,n))
    const properties={albedo:skin.diff,scanARM:skin.arm,normalScan:skin.nor_gl,patinaMap:patina(),
      directLight:media.direct,bounceLight:media.bounce,plate:media.portrait,film:media.video,
      repeatM:pitch,dye:new T.Vector3(...dye),polish,grey,alone:0,
      // The boards lie along x and against z.
      perMetre:new T.Vector2(1,-1).multiplyScalar(stuff==='wood'?502/1024/16:0)}
    const uniforms=Object.fromEntries(Object.entries(properties).map(([k,value])=>[k,{value}]))
    Object.assign(uniforms,company)
    uniforms.adaptation=control.adaptation
    uniforms.film=media.gate.texture
    uniforms.fit=media.gate.fit
    uniforms.gi=control.gi;uniforms.projection=control.projection;uniforms.print=control.print
    const material=new T.ShaderMaterial({vertexShader:vert,fragmentShader:surface,uniforms})
    const mesh=new T.Mesh(geometry,material)
    mesh.name=sheets.length>1?'Walls':sheets[0].name;scene.add(mesh)
    // Drawn after everything that stands before it, so what is hidden costs nothing.
    mesh.renderOrder=1
    // Four samples are the mark of a fast card, where develop.js shades the corners.
    mesh.onBeforeRender=renderer=>{uniforms.alone.value=renderer.getRenderTarget()?.samples>2?0:1}
  }
}
