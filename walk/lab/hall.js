// The surfaces of Investigations and of the passage that leads there. Boards,
// stone and brass keep one size everywhere, whatever they are cut to. Their
// light comes from the lamps that a visitor can see, and the lacquered floor
// shows those lamps again.
import * as T from 'three'
import {patina,wear} from '../patina.js'
import {seam,unaided} from '../light.js'

// The hall in the museum's metres. Three study walls stand side by side at the
// far end, 13 m apart, and the passage comes in opposite the middle one.
const BAY=13,LAMPS=5.846,ROW=23.9,WALL=24.38
const code=`
  // A long lamp along x, seen from P: the way to its nearest point.
  vec3 toward(vec3 P,float middle,float half_,float y,float z){return vec3(middle+clamp(P.x-middle,-half_,half_),y,z)-P;}
  float reach(vec3 L,vec3 N,float wide,float size){
    float d=length(L);
    return max(0.,dot(N,L)/d*.88+.12)/((d+size)*(1.+d/wide));
  }
  float bay(float x){return clamp(floor(x/${BAY.toFixed(1)}+.5),-1.,1.)*${BAY.toFixed(1)};}
  const vec3 LAMP_=vec3(1.,.77,.52),STRIP_=vec3(1.,.66,.33),SCREEN_=vec3(.20,.62,.55);
  // 1 in the hall, 0 in the passage, and both where the one opens on the other.
  float inside(vec3 P){return abs(P.x)<1.62?smoothstep(12.2,14.4,P.z):step(13.3,P.z);}
  // Light that has no highlight of its own: the strips and the screens.
  vec3 around(vec3 P,vec3 N,float hall){
    vec3 c=vec3(0.);
    if(hall>0.){
      float m=bay(P.x),side=P.x>m?1.:-1.;
      c+=STRIP_*.16*reach(toward(P,m,5.6,.15,24.25),N,5.,.05);
      c+=STRIP_*.17*reach(vec3(m+side*5.744,clamp(P.y,.5,5.4),24.34)-P,N,3.,.06);
      c+=SCREEN_*.75*reach(vec3(clamp(P.x,m-4.8,m+4.8),clamp(P.y,1.2,4.6),24.4)-P,N,4.,1.2);
      // The lamps over the prints on the wall behind the visitor.
      c+=STRIP_*.5*reach(toward(P,P.x<0.?-10.1:10.1,7.6,4.2,13.62),N,3.,.12);
      c*=hall;
    }
    if(hall<1.){
      // The passage: a strip along each foot and each head, and three lit bars.
      float z=clamp(P.z,7.9,13.3);
      vec3 q=STRIP_*.20*(reach(vec3(1.5,.129,z)-P,N,4.,.05)+reach(vec3(-1.5,.129,z)-P,N,4.,.05));
      q+=STRIP_*.26*(reach(vec3(1.49,3.61,z)-P,N,4.,.05)+reach(vec3(-1.49,3.61,z)-P,N,4.,.05));
      q+=LAMP_*(1.6*reach(toward(P,0.,1.45,3.752,8.68),N,3.,.2)+1.*reach(toward(P,0.,1.45,3.752,11.77),N,3.,.1));
      c+=q*(1.-hall);
    }
    return c;
  }
  // How much of a lit rectangle a dull mirror shows at h.
  float seen(vec2 h,vec2 half_,vec2 blur){
    vec2 a=smoothstep(-blur,blur,h+half_)-smoothstep(-blur,blur,h-half_);
    return a.x*a.y;
  }
  vec3 polished(vec3 P,vec3 R,float rough){
    vec3 c=vec3(0.);
    if(P.z>13.3&&R.z>.03){
      float t=(${WALL.toFixed(2)}-P.z)/R.z;vec2 h=P.xy+R.xy*t;
      h.x-=bay(h.x);
      // A low look smears a light towards the eye, never across.
      vec2 blur=vec2(.02+.10*rough*t,.03+.42*rough*t);
      c+=LAMP_*3.*seen(h-vec2(0.,${LAMPS.toFixed(3)}),vec2(5.73,.10),blur);
      c+=SCREEN_*.12*seen(h-vec2(0.,2.9),vec2(5.5,2.2),blur);
      c+=STRIP_*2.*seen(h-vec2(0.,.15),vec2(5.6,.02),blur);
      c+=STRIP_*2.*(seen(h-vec2(5.744,2.98),vec2(.012,2.4),blur)+seen(h-vec2(-5.744,2.98),vec2(.012,2.4),blur));
    }else if(P.z<13.3&&R.y>.03){
      float t=(3.752-P.y)/R.y;vec2 h=P.xz+R.xz*t,blur=vec2(.02+.10*rough*t,.03+.42*rough*t);
      for(int i=0;i<3;i++)c+=LAMP_*3.*seen(h-vec2(0.,i==0?8.49:i==1?8.86:11.77),vec2(1.45,.04),blur);
    }
    return c;
  }`
// How far a place on the floor is from the nearest wall. The three study walls stand on
// plinths, a narrow pier between each two, and the wall behind them lies .43 m deeper.
export const toe=`
  float toe(vec3 P){
    float x=abs(P.x),z=24.28-P.z;
    if(P.z<13.35)return 1.506-x;
    float m=abs(P.x-bay(P.x)),foot=length(vec2(max(0.,min(m-5.9,6.37-m)),max(0.,z)));
    return min(min(foot,z+.43),min(19.49-x,length(vec2(max(0.,1.55-x),P.z-13.35))));
  }`
const turn='float turnOver(float n){return fract(sin(n*91.345)*47453.5453);}'

// 'pitch' is how many metres one scan covers. The boxes in this room are all one
// unit box, drawn out, so their edges can be found and rubbed bright.
function aged(material,{pitch,floor=false,edge=.5,relief=null,polish=null,shine=0}){
  const alone={value:0}
  if(floor)material.onBeforeRender=unaided({alone})
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,{patinaMap:{value:patina()},reliefMap:{value:relief},polishMap:{value:polish},alone})
    shader.vertexShader='varying vec3 seat,face,cube,span;\n'+shader.vertexShader.replace('#include <project_vertex>',`#include <project_vertex>
      mat4 put=modelMatrix;
      #ifdef USE_INSTANCING
        put*=instanceMatrix;
      #endif
      seat=(put*vec4(position,1.)).xyz;
      span=vec3(length(put[0].xyz),length(put[1].xyz),length(put[2].xyz));
      face=normalize(mat3(put)*(normal/(span*span)));cube=position;`)
    shader.fragmentShader='varying vec3 seat,face,cube,span;\nuniform sampler2D reliefMap,polishMap;\n'+turn+wear+code+(floor?toe+seam:'')+'\n'+shader.fragmentShader
      .replace('#include <map_fragment>',`
        float hall=inside(seat);
        vec3 way=abs(face);
        vec2 st=(way.y>.6?seat.xz:way.x>way.z?seat.zy:seat.xy)/${pitch.toFixed(2)};
        vec2 sx=dFdx(st),sy=dFdy(st);
        ${floor?'st.x+=turnOver(floor(st.y));':''}
        vec4 age=worn(seat,normalize(face));
        diffuseColor.rgb*=textureGrad(map,st,sx,sy).rgb*${floor?'mix(1.,age.x,.45)':'age.x'};
        float rubbed=0.;
        ${floor?'':`vec3 gap=(.5-abs(cube))*span;
        float side=gap.x+gap.y+gap.z-max(gap.x,max(gap.y,gap.z))-min(gap.x,min(gap.y,gap.z));
        float worn_=.002+.009*age.x*age.x,soft=max(fwidth(side),.0008);
        rubbed=(1.-smoothstep(worn_,worn_+soft*1.5,side))*min(1.,worn_/soft)*step(.02,min(span.x,min(span.y,span.z))*4.);
        diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*2.1+.018,rubbed*${edge.toFixed(2)});`}
        diffuseColor.rgb=mix(diffuseColor.rgb,diffuseColor.rgb*1.7+.01,age.w*.55);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.23,.205,.17),age.z*${floor?'.05':'.30'});`)
      .replace('#include <roughnessmap_fragment>',`float roughnessFactor=roughness;
        ${polish?'roughnessFactor*=.45+.9*textureGrad(polishMap,st,sx,sy).g;':''}
        roughnessFactor=clamp(roughnessFactor+age.y+.25*age.z-.18*rubbed-.12*age.w,.14,1.);`)
      .replace('#include <normal_fragment_maps>',relief?`{
        vec3 bump=textureGrad(reliefMap,st,sx,sy).xyz*2.-1.;
        vec3 U=way.x>.6?vec3(0.,0.,1.):vec3(1.,0.,0.),V=way.y>.6?vec3(0.,0.,1.):vec3(0.,1.,0.);
        normal=normalize(normal+mat3(viewMatrix)*(bump.x*U+bump.y*V)*.7);}`:'')
      // Shadow's lamps used to shine through six metres of wall. They stay there.
      .replace('#include <lights_fragment_begin>',T.ShaderChunk.lights_fragment_begin.replace(/NUM_(?:SUN|DIR|POINT|SPOT)_LIGHTS/g,'0')+`
        irradiance*=.68;
        material.multiScatteringCompensation=vec3(1.);
        if(hall>0.){
          vec3 L=toward(seat,bay(seat.x),5.7,${LAMPS.toFixed(3)},${ROW.toFixed(1)});float d=length(L);
          // Their housings let next to nothing up to the ceiling.
          directLight.color=LAMP_*(hall*30./((d+.5)*(1.+d/7.)))*(.06+.94*smoothstep(-.25,.35,L.y/d));
          directLight.direction=normalize((viewMatrix*vec4(L,0.)).xyz);directLight.visible=true;
          RE_Direct(directLight,geometryPosition,geometryNormal,geometryViewDir,geometryClearcoatNormal,material,reflectedLight);
        }`)
      .replace('#include <emissivemap_fragment>',`totalEmissiveRadiance+=diffuseColor.rgb*around(seat,inverseTransformDirection(normal,viewMatrix),hall);
        ${floor?`{
          vec3 V=normalize(cameraPosition-seat),up=normalize(vec3(texture2D(patinaMap,seat.xz*.83).r-.45,70.,texture2D(patinaMap,seat.zx*.71+.31).r-.45));
          float graze=pow(1.-max(0.,V.y),5.);
          totalEmissiveRadiance+=polished(seat,reflect(-V,up),roughnessFactor)*(.03+.8*graze)*${shine.toFixed(2)}*(1.-.75*roughnessFactor);
        }`:''}`)
      .replace('#include <opaque_fragment>',floor?'outgoingLight*=heavy(max(0.,toe(seat)));\n#include <opaque_fragment>':'#include <opaque_fragment>')
  }
  material.customProgramCacheKey=()=>['aged',pitch,floor,edge,!!relief,!!polish,shine].join()
  return material
}

// 'scans' are the museum's own three. Without them the room is plain.
export function hall({wood,metal,stone},scans){
  return {
    oak:aged(new T.MeshStandardMaterial({map:wood,roughness:.62,color:0xcbb497}),
      {pitch:2,floor:true,relief:scans?.wood.nor_gl,polish:scans?.wood.arm,shine:1}),
    brass:aged(new T.MeshStandardMaterial({map:metal,roughness:.5,color:0xd7a678,metalness:.28}),{pitch:1.1,edge:.8}),
    black:aged(new T.MeshStandardMaterial({color:0x334046,map:metal}),{pitch:2,edge:.7}),
    stone:aged(new T.MeshStandardMaterial({map:stone,color:0x6d747f}),
      {pitch:3,edge:.5,relief:scans?.stone.nor_gl,polish:scans?.stone.arm})
  }
}
