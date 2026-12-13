const arcs=[-24,-23,-22,-21,-20,-19,-18,-17,-16,-15,-14,-13,-12,-11,-10,-9,-8,-7,-6,-5,-4,-3,-2,-1,0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,-25]
import {press,loadPage} from './register.js'
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js'

const tau=2*Math.PI, Z=-9.6, N=52, R=4.8, H=1.42
const angle=i=>tau*(i-24)/N
const clamp=(x,l,h)=>Math.max(l,Math.min(h,x))
const expected='b60769f5db468a705910d7e409187cc07b8142541cd63bd438aa61c1b9bd95f2'
const here=new URL('.',import.meta.url)

async function checked(path,sha,signal) {
  const response=await fetch(new URL(path,here),{signal,redirect:'error'})
  if(!response.ok)throw Error('Missing record '+path)
  const bytes=await response.arrayBuffer()
  const sha256=[...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))]
    .map(x=>x.toString(16).padStart(2,'0')).join('')
  if(sha256!==sha)throw Error('Digest mismatch '+path)
  return bytes
}

// All constraints and acoustic calculations refer to the unrotated instrument.
export function adapter(T,root){
  const inverse=new T.Matrix4(),q=new T.Vector3(),p=new T.Vector3()
  const refresh=()=>{
    root.updateWorldMatrix(true,false)
    inverse.copy(root.matrixWorld).invert()
  }
  function constrain(next,previous){
    refresh()
    p.copy(next).applyMatrix4(inverse)
    q.copy(previous).applyMatrix4(inverse)
    if(p.z>0&&q.z>=0)return
    if(q.z>0&&Math.abs(q.x)>1.4)return
    let z=p.z-Z,r=Math.hypot(p.x,z)
    if(r<5.12){
      p.x*=5.12/(r||1)
      p.z=Z+(r?z*5.12/r:5.12)
    }else if(r>7.94){
      if(z>7.73&&Math.abs(q.x)<1.34){
        p.x=clamp(p.x,-1.28,1.28)
      }else{
        p.x*=7.94/r
        p.z=Z+z*7.94/r
      }
    }
    next.copy(p.applyMatrix4(root.matrixWorld))
  }
  const local=new T.Ray()
  function point(xyz){refresh();return xyz.applyMatrix4(inverse)}
  function ray(r){refresh();return local.copy(r).applyMatrix4(inverse)}
  return {constrain,point,ray}
}

function engrave(T,channels){
  // One illustrated enamel transfer for all clock faces, indexed by instance.
  const plate=document.createElement('canvas')
  plate.width=3072;plate.height=3072
  const c=plate.getContext('2d'),s=256
  c.scale(1.5,1.5)
  const label=(value,y,k,color='#30281d')=>{
    c.fillStyle=color;c.textAlign='center';c.font='bold '+k+'px monospace'
    c.fillText(value,0,y,208)
  }
  channels.forEach(({code,desk,marks,clips,hits},i)=>{
    c.save();c.translate((i%8+.5)*s,(Math.floor(i/8)+.5)*s)
    const available=clips.length!==0
    const g=c.createRadialGradient(-25,-46,2,0,0,125)
    g.addColorStop(0,available?'#ffefd0':'#869091')
    g.addColorStop(.85,available?'#d2b991':'#566262')
    g.addColorStop(1,'#715d3f')
    c.fillStyle=g;c.fillRect(-128,-128,256,256)
    for(const r of [71,88,111,116,122]){
      c.strokeStyle='#6b492c';c.lineWidth=r===88?.7:.36
      c.beginPath();c.arc(0,0,r,0,tau);c.stroke()
    }
    for(let k=0;k<240;k++){
      c.save();c.rotate(k*tau/240)
      const n=marks[k]
      c.fillStyle=n>0?'#482411':n<0?'#705f49':'#ab9d88'
      if(n)c.fillRect(-.98,-111,1.96,2+Math.abs(n)*.59)
      if(k%4===0)c.fillRect(-.77,-121,1.54,k%20?4:8)
      c.restore()
    }
    for(let k=0;k<60;k+=5){
      const a=k*tau/60
      c.save();c.translate(Math.sin(a)*81,-Math.cos(a)*81)
      label(('0'+k).slice(-2),4,12)
      c.restore()
    }
    for(const hit of hits)if(hit!==null){
      c.save();c.rotate(hit*tau/60)
      c.fillStyle='#9e2f0d';c.fillRect(-2,-122,4,24)
      c.restore()
    }
    if(available){
      label(code,-38,14,'#67240d')
    }else label(code,-39,17)
    label(available?'109 h 24 m':'NO SAMPLE',50,11)
    label('± 2.5 s',62,9)
    c.restore()
  })
  const t=new T.CanvasTexture(plate);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4
  return t
}

function names(T,channels){
  const plate=document.createElement('canvas');plate.width=3072;plate.height=768
  const c=plate.getContext('2d')
  c.scale(1.5,1.5)
  for(const [i,row] of channels.entries()){
    c.save();c.translate((i%8+.5)*256,(Math.floor(i/8)+.5)*64)
    c.fillStyle='#183537';c.fillRect(-128,-32,256,64)
    c.textAlign='center';c.fillStyle='#f1d8a9'
    c.font='bold 20px monospace';c.fillText(row.code,0,-4)
    c.font='bold 16px monospace';c.fillText(row.desk.toUpperCase(),0,17,238)
    c.restore()
  }
  const t=new T.CanvasTexture(plate);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4
  return t
}

const vertex=`
 varying vec3 X,P,n,base;
 varying vec2 cell;
 void main(){
   mat3 b=mat3(instanceMatrix);
   n=normalize(b*(normal/vec3(dot(b[0],b[0]),dot(b[1],b[1]),dot(b[2],b[2]))));
   X=(instanceMatrix*vec4(position,1.0)).xyz;
   P=(modelMatrix*vec4(X,1.0)).xyz;
   base=instanceColor;
   cell=vec2(mod(float(gl_InstanceID),8.)+uv.x*.98+.01,7.-floor(float(gl_InstanceID)/8.)+uv.y*.98+.01)/8.;
   gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
 }`
const fragment=`
  varying vec3 X,P,n,base;
  varying vec2 cell;
  uniform sampler2D scan,normals,arm,face;
  uniform float grade,flatMode,currentSlot,selected;
  uniform mat3 toLocal;
  const float pi=3.14159265359;
  float groove(float x,float w){
    float d=max(.0001,fwidth(x)*.66);
    return (1.-smoothstep(w,w+d,abs(x)))*min(1.,2.*w/d);
  }
  float bell(float x){return exp(-x*x);}
  float aof(float x,float width){return smoothstep(.0,width,x);}
  float low(float x,float mid,float width){return bell((x-mid)/width);}
  void main(){
    vec3 Q=X+vec3(0.,0.,9.6);
    float r=length(Q.xz),h=Q.y;
    vec2 e=Q.xz/max(.01,r);
    float a=atan(e.x,e.y);
    float line=a*8.276057;
    vec3 V=normalize(toLocal*(cameraPosition-P)),N=normalize(n);
    vec3 C=base;
    float az=dot(e,vec2(-.754,.657));
    vec3 sky=vec3(.54,.77,1.),lamp=vec3(1.,.52,.21);
    float col=floor(line+.5);
    float localX=(line-col)*6.2831853/52.*r;
    float side=fract(.25*line+.5)-.5;
    float dial=length(vec2(localX,h-1.42));
    float spot=.2+.8*pow(.5+.5*cos(a*4.),3.);
    float lit=low(abs(a),0.,.205);
    float turn=low(line,currentSlot,.64);
    float focus=low(line,selected,.63);
    vec3 U=abs(N.y)>.73?vec3(1,0,0):normalize(vec3(N.z,0,-N.x));
    vec3 W=cross(U,N);
    vec2 uv=vec2(dot(X,U),dot(X,W));
    vec3 rough=texture2D(arm,uv/.49).rgb;
    vec3 tex=texture2D(scan,uv/.87).rgb;
    vec3 bump=texture2D(normals,uv/.49).rgb*2.-1.;
    float patina=clamp(.54+7.4*(tex.r-.065)+.55*(rough.g-.63),0.,1.);
    float grain=texture2D(arm,uv/.183).g-.66;
    float polish=grade==1.?.87:grade==2.?.57:.14;
    float gloss=clamp(1.24-rough.g+.69*grain,.08,.98);
    vec3 B=normalize(N+(.55+.37*polish)*(U*bump.x+W*bump.y));
    vec3 H=reflect(-V,B);
    float rim=pow(1.-max(0.,dot(V,B)),3.);
    vec3 L=normalize(vec3(-.72,.76,.45)+vec3(e.x,0.,e.y)*.6*sign(6.-r));
    float nl=max(dot(B,L),0.);
    float light=.17+.83*max(.0,.45+.55*az);
    vec3 shine=(.025+.17*max(0.,H.y))*sky;
    float glint=pow(max(dot(H,L),0.),8.+98.*gloss);
    shine+=.94*sky*low(H.y,.64,.128)*(gloss+.07);
    shine+=.59*lamp*low(H.y,-.24,.081)*(.25+.75*gloss);
    shine+=.79*lamp*pow(max(0.,cos(atan(H.x,H.z)*13.)),33.)*low(H.y,0.,.36);
    shine+=vec3(1.,.91,.68)*glint*5.2;
    float nearCenter=1.-smoothstep(4.99,5.22,r);
    float ambient=.22+.39*spot+.38*lit;
    float castShadow=.34+.66*pow(.5+.5*cos(13.*a-.65*h),3.);
    vec3 localLamp=lamp*(turn*.97+focus*.72+lit*.38)*nearCenter;
    float lampGlow=low(h,1.83,.18)*low(localX,0.,.136);
    if(grade==3.){
      vec3 body=texture2D(face,cell).rgb;
      float glass=step(1.131,h);
      float nearRim=smoothstep(.17,.25,dial);
      float gasket=1.-.55*nearRim;
      float spindle=length(vec2(localX-.015,h-1.385));
      float shadow=.17+.83*smoothstep(.048,.126,spindle);
      float wash=.35+.65*low(h,1.53,.48);
      vec3 lightField=(sky*.17+vec3(1.,.812,.60)*(.42+.48*spot+.34*lit))*wash;
      lightField+=.37*localLamp*low(h,1.64,.3);
      C=body*lightField*(.76+.31*patina+.31*grain);
      if(glass>.5){
        vec3 bend=B+U*(-localX*.66)+vec3(0.,(h-1.42)*.72,0.);
        vec3 reflected=reflect(-V,normalize(bend));
        float aperture=low(reflected.y,.38,.042)+.32*low(reflected.y,.46,.026);
        float rail=pow(max(0.,cos(atan(reflected.x,reflected.z)*13.)),18.);
        C*=shadow*gasket;
        C+=sky*(aperture*(.19+.29*gloss)+rail*.11*low(reflected.y,.38,.29));
        C+=sky*.24*low(reflected.y,.253,.017)*low(localX,-.088,.124);
        C+=lamp*low(reflected.y,-.24,.049)*.11;
        C+=sky*(.02+.24*rim)*(.68+.34*patina);
        C+=lamp*.21*groove(dial-.243,.0016);
      }else C+=shine*.037;
    }else if(grade!=4.){
      vec3 direct=sky*nl*(.25+.88*castShadow)*light;
      vec3 indirect=sky*.081+lamp*.041;
      vec3 tint=base*(.48+.62*patina+.56*grain);
      float occlusion=.65+.35*rough.x;
      float under=.09+.91*smoothstep(.02,.36,h);
      if(grade==2.){
        float contact=smoothstep(4.72,5.47,r)*(1.-.78*smoothstep(7.68,8.52,r));
        float field=low(r,6.58,1.18);
        float slit=.13+.87*pow(.5+.5*cos(a*13.+.58*r),5.);
        float seam=groove(sin(a*13.),.011)+groove(sin((r-5.02)*2.553),.016);
        float nearLamp=low(r,5.165,.35);
        float rimWash=low(r,8.031,.46);
        float shimmer=pow(max(0.,.54+.46*cos(line*6.283)),4.);
        vec3 incident=sky*(.068+.83*slit*field)*light+lamp*.23*rimWash;
        vec3 toeLight=lamp*nearLamp*(.09+.27*shimmer)*spot;
        incident+=toeLight*.32;
        float scraped=.51+.49*gloss+.44*grain;
        C=tint*incident*contact;
        C+=((field*slit*sky*.082+toeLight+lamp*.043*rimWash)*(.28+.54*gloss)+shine*.051)*scraped;
        float brassLine=low(r,5.17,.021)+low(r,5.035,.014)+low(r,7.8,.033);
        C*=max(.13,1.-seam*.69);
        C+=lamp*brassLine*(.164+.09*gloss)*pow(.72+.28*cos(a*26.),2.);
        C+=lamp*.09*low(r,5.57,.275)*low(a,.168,.29)*gloss;
        C+=sky*.1*field*slit*pow(max(.0,dot(H,L)),3.);
      }else{
        float seam=abs(localX);
        if(r<5.1&&h<2.43){
          float shell=1.-smoothstep(4.72,4.762,r);
          float faceMask=smoothstep(.79,.89,h)*(1.-smoothstep(1.86,1.935,h));
          float off=length(vec2(localX-.022,h-1.375));
          float recess=(.16+.84*smoothstep(.24,.319,off))*(.54+.46*smoothstep(.248,.283,dial));
          float head=length(vec2(abs(localX)-.225,min(abs(h-.854),min(abs(h-1.1),abs(h-1.761)))));
          float screws=.34+.66*smoothstep(.013,.031,head);
          float seams=.37+.63*(1.-smoothstep(.225,.282,seam));
          float slots=length(vec2(max(0.,seam-.12),h-1.749));
          float trim=.42+.58*smoothstep(.031,.071,slots);
          float border=low(h,1.861,.084)+low(h,.847,.118)+low(h,1.091,.058);
          occlusion*=mix(1.,recess*screws*seams*trim*(1.-.39*border),faceMask*shell);
          float bead=low(dial,.246,.015);
          float pin=1.-smoothstep(.051,.082,dial);
          float ferrule=bead+.91*pin;
          float brush=.72+.25*sin(dial*1856.)*max(0.,1.-fwidth(dial)*380.);
          tint*=1.-.5*ferrule*(1.-brush);
          shine+=lamp*(ferrule+low(h,.977,.091))*.67*gloss*low(abs(localX),.17,.055);
          shine+=vec3(1.,.75,.36)*bead*low(h,1.605,.034)*.6;
          direct+=lamp*.38*low(h,1.638,.36)*(.2+spot)*(.34+.66*nl);
          direct+=localLamp*(.9*lampGlow+.103);
          direct+=lamp*low(h,.409,.103)*(.23+.5*spot);
          if(h>1.906&&h<2.254){
            float g=fract((h-1.943)/.047+.5)-.5;
            occlusion*=.24+.76*smoothstep(-.29,.17,g);
          }
          if(h<.78)occlusion*=.3+.7*low(seam,.04,.122);
        }else if(r<5.18){
          float shade=.16+.84*smoothstep(4.574,4.864,r);
          float project=.37+.63*pow(.5+.5*cos(line*6.283*3.-h*1.1),2.);
          occlusion*=shade*(.51+.49*project);
          direct+=lamp*(low(h,2.45,.257)+.58*low(h,3.7,.23))*(.2+spot);
          indirect+=lamp*.13*low(h,2.97,.64);
        }else{
          float flute=.41+.59*pow(.5+.5*cos(line*6.283*6.+h*.6),2.);
          float fade=.22+.78*smoothstep(.0,.9,h);
          float strip=low(abs(side),.123,.038);
          occlusion*=r>8.?(.13+.87*(1.-smoothstep(8.06,8.42,r)))*flute:1.;
          direct+=lamp*(.63*low(h,3.49,.37)+.79*low(h,.37,.18)+.72*strip);
          indirect+=sky*.31*smoothstep(4.82,6.95,h);
          direct*=fade;
        }
        float metallic=.38+.47*polish;
        vec3 specColor=mix(vec3(.15),sqrt(base),metallic);
        vec3 shaded=tint*(direct+indirect)*(.5+.5*ambient);
        shaded+=shine*specColor*polish*(.038+.29*gloss+.29*rim)*(.42+.58*ambient);
        C=shaded*under*occlusion;
        C+=localLamp*lampGlow*.19;
        C+=lamp*(low(h,2.4,.094)+low(h,3.79,.127))*.052*nearCenter;
        if(r<5.1&&abs(a)<.187&&h>2.413&&h<3.47){
          float spindle=length(vec2(abs(X.x)-.386,h-3.067));
          float coil=1.-smoothstep(.284,.338,spindle);
          float wound=.8+.17*sin(spindle*1540.)*max(.0,1.-fwidth(spindle)*312.);
          float mount=low(spindle,.351,.038);
          C*=1.-.7*mount*(1.-smoothstep(4.79,4.847,r));
          C*=mix(1.,wound,coil);
          C+=.16*lamp*low(h,3.43,.21)*smoothstep(4.786,4.93,r);
          C+=.15*sky*gloss*low(spindle,.327,.017);
        }
        if(h>1.13&&h<1.698&&r>4.774&&r<4.91){
          float screw=abs(atan(localX,h-1.42));
          float knurl=pow(.5+.5*cos(48.*screw),2.);
          float ring=low(dial,.047,.008)+low(dial,.062,.008);
          C+=lamp*gloss*ring*(.076+.21*knurl);
          C+=sky*gloss*low(dial,.25,.009)*(.14+.32*nl);
        }
      }
      if(flatMode>.5)C=base*.75;
    }else{
      float k=(.49+.84*spot)*(.49+.51*lit);
      C*=h>7.?1.67:1.76*k;
    }
    float dist=distance(cameraPosition,P);
    vec3 haze=vec3(.125,.19,.25);
    float fog=1.-exp(-.008*dist);
    gl_FragColor=vec4(mix(C,haze,fog),1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`


function hall(T,root,channels,maps,simplified){
  const atlas=engrave(T,channels),caption=names(T,channels)
  const casting=new RoundedBoxGeometry(1,1,1,1,.055)
  const cube=new T.BoxGeometry(),band=new T.CylinderGeometry(1,1,1,128)
  const spindle=new T.CylinderGeometry(1,1,1,32)
  const nut=new T.CylinderGeometry(1,1,1,6)
  const bead=new T.TorusGeometry(1,.033,5,36)
  const ring=new T.TorusGeometry(1,.006,4,144)
  const badge=new T.CircleGeometry(1,64),plane=new T.PlaneGeometry()
  const groups=new Map(),materials=new Map(),probe=new T.Object3D()
  const localOrientation=new T.Matrix3(),active={value:99},selectedSlot={value:99}
  const bronze=0xa77344,alloy=0xc6af8a,iron=0x243239,gun=0x4b5451,velvet=0x131c21
  const mineral=0x455960,enamel=0x366963,ivory=0xddd2b8,silk=0xffead1,orange=0xf86a27
  function material(mode){
    if(!materials.has(mode)){
      const uniforms={
        scan:{value:maps.diff},normals:{value:maps.nor_gl},arm:{value:maps.arm},
        grade:{value:typeof mode==='string'?3:mode},face:{value:mode==='clock'?atlas:caption},
        toLocal:{value:localOrientation},currentSlot:active,selected:selectedSlot,flatMode:{value:Number(simplified)}
      }
      materials.set(mode,new T.ShaderMaterial({vertexShader:vertex,fragmentShader:fragment,uniforms}))
    }
    return materials.get(mode)
  }
  function transform(a,r,y,x,w,h,d,rx=0,rz=0){
    probe.position.set(r*Math.sin(a)+x*Math.cos(a),y,Z+r*Math.cos(a)-x*Math.sin(a))
    probe.scale.set(w,h,d)
    probe.rotation.set(rx,a,rz,'YXZ')
    probe.updateMatrix()
    return probe.matrix
  }
  function add(geo,mode,colour,...args){
    const id=geo.id+' '+mode
    if(!groups.has(id))groups.set(id,{geo,mode,list:[]})
    groups.get(id).list.push([transform(...args).clone(),new T.Color(colour)])
  }
  const box=(c,...args)=>add(cube,0,c,...args)
  const brass=(c,...args)=>add(cube,1,c,...args)
  const lit=(c,...args)=>add(cube,4,c,...args)
  const arch=(c,...args)=>add(casting,1,c,...args)
  const flange=(r,y,d,c,m=1)=>add(band,m,c,0,0,y,0,r,d,r)
  const fillet=(r,y,c,m=1)=>add(ring,m,c,0,0,y,0,r,r,r,Math.PI/2)

  // Flush connections at the entrance. The spun terrazzo field ends under the iron.
  add(band,2,0x998a75,0,0,-.071,0,8.52,.14,8.52)
  add(cube,2,0xb3a48b,0,8.81,-.061,0,3.2,.122,1.59)
  for(const side of [-1,1]){
    box(iron,0,8.86,1.6,side*1.68,.16,3.2,1.48)
    brass(bronze,0,8.85,1.19,side*1.548,.075,.058,1.5)
    for(let k=0;k<6;k++){
      brass(gun,0,8.23+.232*k,1.6,side*1.57,.067,3.2,.095)
      lit(silk,0,8.25+.232*k,2.37,side*1.533,.012,1.47,.018)
    }
  }
  box(iron,0,8.89,3.31,0,3.42,.22,1.48)
  for(const r of [5.025,5.16,7.77])fillet(r,-.022,bronze)
  flange(8.65,7.51,.16,0xd4ebed,4)
  flange(4.54,7.40,.07,gun)
  for(const r of [4.8,6.93,8.3])fillet(r,7.36,iron)
  // A compression ring, suspended panes and staggered absorbers over the annulus.
  for(let i=0;i<N;i++){
    const a=angle(i),column=i%4===0,door=Math.abs(i-24)<=1
    const width=1.03,face=door?5.42:3.84
    box(mineral,a,8.5,face,0,width+.015,door?4.42:7.7,.22)
    box(iron,a,8.38,face,.496,.1,door?4.42:7.7,.22)
    if(!door){
      arch(iron,a,8.31,.24,0,1.03,.48,.24)
      brass(bronze,a,8.171,.44,0,1.025,.029,.033)
      lit(silk,a,8.178,.267,0,1.021,.019,.018)
      arch(column?bronze:gun,a,8.318,1.98,0,.946,2.94,.098)
      box(column?enamel:iron,a,8.254,1.96,0,.89,2.795,.057)
      if(!simplified)for(let j=0;j<6;j++){
        const y=1.8+.55*Math.cos(a*3+j*.36)
        const x=(j-2.5)*.145
        brass(column?alloy:0xa16a45,a,8.208,y+.26,x,.062,2.02,.181,.032)
        box(iron,a,8.18,y-1.004+.26,x,.074,.093,.119)
      }
      if(column){
        lit(0xffb071,a,8.145,1.94,.435,.042,2.79,.078)
        box(velvet,a,8.062,1.96,.498,.07,3.82,.3)
      }
    }
    box(iron,a,8.289,3.6,0,1.027,.23,.373)
    arch(column?ivory:mineral,a,8.145,5.14,0,.919,2.70,.21,-.112)
    if(!simplified)for(const j of [-1,1]){
      brass(iron,a,8.003,5.33,j*.392,.063,2.81,.14,-.112)
      brass(bronze,a,8.05,4.03,j*.285,.1,.45,.12,-.112)
    }
    lit(0xffdda0,a,8.089,3.528,0,.985,.032,.052)
    brass(gun,a,6.44,7.13,0,.068,.39,4.08,.126)
    brass(iron,a,6.44,6.947,0,.145,.056,4.08,.126)
    const depth=5.56+.56*Math.sin(a*3+.68)
    if(!simplified)for(const r of [5.41,6.91]){
      const foot=depth+.115-(r-6.14)*Math.tan(.21)
      const top=7.22-(r-6.44)*Math.tan(.126)
      brass(bronze,a,r,(foot+top)*.5,0,.017,top-foot,.017)
      brass(gun,a,r,foot+.036,0,.058,.071,.082)
    }
    arch(i%3===0?0xb3774b:0xf5d7a4,a,6.14,depth,0,.592,.152,1.95,.21)
    box(iron,a,6.14,depth+.087,0,.316,.12,2.04,.21)
  }

  // The stacked reel has continuous flanges. Its 52 individual mechanisms
  // carry every observation, including explicitly empty supports.
  flange(4.70,.145,.29,iron)
  flange(4.815,.244,.067,bronze)
  flange(4.774,.32,.068,orange,4)
  flange(4.545,1.86,3.19,velvet)
  flange(4.802,.61,.34,gun)
  flange(4.84,.805,.076,alloy)
  flange(4.752,2.196,.055,bronze)
  flange(4.856,2.295,.14,iron)
  flange(4.824,2.396,.046,silk,4)
  flange(4.405,4.29,3.15,iron)
  flange(4.654,3.58,.207,gun)
  flange(4.74,3.7,.047,alloy)
  flange(4.632,3.79,.071,silk,4)
  flange(4.57,5.93,.165,mineral)
  flange(4.35,6.14,.24,iron)
  flange(4.31,6.29,.061,silk,4)

  const targets=[]
  for(let i=0;i<N;i++){
    const a=angle(i),row=channels[i],live=!!row.clips.length,center=i===24
    const coverage=row.marks.reduce((s,n)=>s+Number(n!==0),0)/240
    const count=row.hits.filter(x=>x!==null).length
    const r=4.623
    arch(center?0xaf4025:live?enamel:gun,a,r,1.366,0,.544,1.066,.151)
    brass(iron,a,4.705,.977,0,.512,.193,.025)
    arch(bronze,a,4.73,.977,0,.496,.167,.027)
    add(plane,'code',0xffffff,a,4.747,.977,0,.466,.12,1)
    const disc=(geo,colour,y,x,radius,z,thickness,m=1)=>add(geo,m,colour,a,z,y,x,radius,thickness,radius,Math.PI/2)
    disc(spindle,iron,H,0,.271,4.711,.112)
    disc(spindle,live?bronze:gun,H,0,.256,4.76,.036)
    add(badge,'clock',0xffffff,a,4.782,H,0,.247,.247,1)
    add(bead,1,alloy,a,4.787,H,0,.249,.249,.254)
    if(!simplified)add(bead,1,bronze,a,4.773,H,0,.261,.261,.263)
    disc(nut,iron,H,0,.019,4.801,.012)
    disc(nut,bronze,H,0,.010,4.808,.006)
    if(!simplified){
      for(const x of [-.225,.225])for(const y of [1.774,1.113,.866]){
        disc(nut,alloy,y,x,.016,4.708,.022)
        disc(nut,iron,y,x,.007,4.72,.007)
      }
      for(let j=0;j<7;j++)brass(iron,a,4.71,1.76,(j-3)*.042,.018,.078,.042,.21)
      for(const x of [-.172,.172]){
        brass(iron,a,4.772,.555,x,.042,.39,.12)
        disc(nut,bronze,.54,x,.036,4.828,.047)
      }
    }
    box(iron,a,4.833,.57,0,.582,.264,.098)
    box(iron,a,4.787,2.038,0,.581,.299,.154)
    brass(bronze,a,4.871,2.19,0,.589,.013,.045)
    brass(alloy,a,4.871,1.889,0,.589,.015,.045)
    // Continuous trim and a closed slot under each desk. The old lip sits
    // behind the slate. Other desks keep their silent shutters.
    box(gun,a,4.804,.871,0,.493,.085,.111)
    brass(bronze,a,4.855,.871,0,.474,.079,.021)
    box(velvet,a,4.865,.871,0,.453,.068,.009)
    if(i===22||(i>=26&&i<=32)){
      for(const side of [-1,1]){
        const off=side*.131
        brass(bronze,a,4.862,2.044,off,.224,.212,.032)
        box(iron,a,4.879,2.046,off,.196,.202,.012)
        for(const j of [-1,1])disc(nut,alloy,2.041,off+j*.109,.008,4.889,.014)
      }
    }else if(i===23||i===25){
      const side=Math.sign(i-24)
      brass(bronze,a,4.883,2.038,side*.242,.048,.283,.039)
      brass(gun,a,4.906,2.039,side*.241,.026,.154,.023)
      for(const y of [1.941,2.134])disc(nut,alloy,y,side*.241,.011,4.906,.029)
      for(const y of [1.973,2.105])brass(alloy,a,4.911,y,side*.224,.062,.012,.035)
    }
    const step=arcs[i]
    const edge=step===0?0x983a1c:Math.abs(step)===26?gun:step>0?0x427472:bronze
    brass(edge,a,4.861,2.252,0,.579,.110,.05)
    box(velvet,a,4.888,2.252,0,.480,.108,.009)
    for(const x of [-.258,.258])disc(nut,alloy,2.252,x,.013,4.89,.016)
    // The surviving eleven bays belong exclusively to the page and prints.
    if(i<22||i>32){
      box(iron,a,4.866,2.038,0,.462,.229,.019)
      brass(edge,a,4.876,2.148,0,.464,.013,.032)
      brass(bronze,a,4.876,1.928,0,.464,.012,.031)
    }
    if(i<22||i>32)for(const side of [-1,1]){
      brass(gun,a,4.867,2.04,side*.257,.031,.238,.036)
      for(const y of [1.958,2.121])disc(nut,alloy,y,side*.257,.009,4.889,.016)
    }
    for(let j=0;j<5;j++)if(row.hits[j]!==null){
      const right=i+1<N&&channels[i+1].hits[j]!==null
      const left=i>0&&channels[i-1].hits[j]!==null
      const x=((right?1:0)-(left?1:0))*.086
      const width=.232+(right?.172:0)+(left?.172:0)
      brass(j%2?alloy:bronze,a,4.891,.476+.047*j,x,width,.026,.04)
    }
    const height=1.09+coverage*.87
    if(Math.abs(i-24)>1||simplified){
      arch(0xccac7c,a,4.538,2.96,0,.523,1.03,.202)
      box(velvet,a,4.644,2.96,0,.455,.974,.066)
      // A rising stack of angled fins expresses how much sampled time survives.
      for(let j=0;j<3;j++){
        const x=(j-1)*.162
        const l=.58+coverage*.33+.07*Math.cos(a*3+j)
        arch(0xb47d4d,a,4.722,2.983,x,.076,l,.257,.09)
        if(!simplified)brass(bronze,a,4.869,2.94,x,.012,l,.028,.09)
      }
    }
    box(i%2?0x813e2a:0x99583d,a,4.46,4.91,0,.546,2.05,.173)
    arch(alloy,a,4.614,4.92,0,.425,height,.228,-.21)
    box(iron,a,4.81,4.924,0,.25,height-.09,.189,-.21)
    for(let j=0;j<count;j++)brass(bronze,a,4.958+(j-2)*.047,4.981-(j-2)*.201,0,.277,.061,.215,-.21)
    if(center){
      lit(silk,a,4.912,2.337,0,.492,.029,.164)
      for(const x of [-.251,.251])lit(0xffad61,a,4.71,1.368,x,.014,1.024,.022)
    }
    targets.push({x:Math.sin(a)*R,y:H,z:Z+Math.cos(a)*R,s:Math.sin(a),c:Math.cos(a)})
  }

  // Two connected take-up reels over the first spindle. The running
  // band is deliberately distinct from the five measured adjacency rails.
  const drive=new T.InstancedMesh(casting,material(1),12)
  if(!simplified){
    root.add(drive)
    arch(iron,0,4.62,2.957,0,1.674,1.079,.178)
    arch(bronze,0,4.706,2.957,0,1.603,1.037,.068)
    arch(0x242e30,0,4.734,2.957,0,1.581,1.008,.065)
    arch(gun,0,4.768,3.064,0,1.498,.737,.057)
    for(const s of [-1,1]){
      const c=s*.386
      const wheel=(colour,x,y,r,z,d)=>add(spindle,1,colour,0,z,y,x,r,d,r,Math.PI/2)
      const lip=(colour,x,y,r,z)=>add(bead,1,colour,0,z,y,x,r,r,r)
      wheel(velvet,c,3.067,.351,4.80,.082)
      wheel(bronze,c,3.067,.338,4.836,.047)
      wheel(0x130f09,c,3.067,.318,4.866,.061)
      wheel(0x703826,c,3.067,s<0?.295:.187,4.898,.037)
      lip(alloy,c,3.067,.334,4.92)
      lip(bronze,c,3.067,.306,4.913)
      wheel(gun,c,3.067,.109,4.911,.091)
      wheel(alloy,c,3.067,.074,4.963,.039)
      wheel(0x482d1c,c,3.067,.052,4.99,.042)
      add(nut,1,bronze,0,5.011,3.067,c,.026,.019,.026,Math.PI/2)
      for(let j=0;j<6;j++)drive.setColorAt(j+(s>0?6:0),new T.Color(j===1?0xa45126:alloy))
      // Tangent spans wrap into the head assembly.
      const tip=s*(s<0?.681:.573)
      brass(0x532315,0,4.895,2.855,tip,.012,.424,.034)
      wheel(gun,tip-s*.054,2.633,.058,4.903,.088)
      wheel(bronze,tip-s*.054,2.633,.028,4.966,.057)
      brass(0x5f321c,0,4.899,2.58,tip*.5,Math.abs(tip),.016,.061)
      wheel(iron,s*.247,2.605,.081,4.835,.129)
      lip(bronze,s*.247,2.605,.075,4.913)
      wheel(alloy,s*.247,2.605,.039,4.938,.053)
      for(const y of [2.506,3.392])add(nut,1,bronze,0,4.794,y,s*.745,.019,.029,.019,Math.PI/2)
    }
    arch(iron,0,4.851,2.561,0,.31,.182,.172)
    arch(bronze,0,4.948,2.554,0,.27,.091,.05)
    lit(silk,0,4.973,2.57,0,.165,.015,.011)
    lit(silk,0,4.803,3.469,0,1.417,.024,.079)
    arch(iron,0,4.836,3.51,0,1.647,.073,.336)
  }

  for(const {geo,mode,list} of groups.values()){
    const mesh=new T.InstancedMesh(geo,material(mode),list.length)
    for(const [i,[m,color]] of list.entries()){
      mesh.setMatrixAt(i,m);mesh.setColorAt(i,color)
    }
    root.add(mesh)
  }
  const hands=new T.InstancedMesh(cube,material(1),N)
  const bulbs=new T.InstancedMesh(casting,material(4),N)
  bulbs.name='Channel lamps'
  for(let i=0;i<N;i++){
    hands.setColorAt(i,new T.Color(0xbd2c0e))
    bulbs.setMatrixAt(i,transform(angle(i),4.736,1.839,0,.165,.026,.048))
  }
  root.add(hands,bulbs)
  const phase=Float32Array.from(channels,home),paint=new T.Color()
  let rolling=.3,previous=null
  function dial(where,time,selected,litIndices,reduced=false){
    if(where>=0&&previous!==null&&!reduced)rolling+=clamp(time-previous,0,.125)
    previous=where<0?null:time
    active.value=where<0?99:Math.atan2(Math.sin(angle(where)),Math.cos(angle(where)))*N/tau
    selectedSlot.value=selected<0?99:Math.atan2(Math.sin(angle(selected)),Math.cos(angle(selected)))*N/tau
    if(!simplified){
      for(let k=0;k<12;k++){
        const side=k<6?-1:1
        const u=(k%6)*tau/6+rolling*(k<6?.86:1.36)
        drive.setMatrixAt(k,transform(0,4.917,3.067+.212*Math.cos(u),side*.386+.212*Math.sin(u),.074,.237,.037,0,-u))
      }
      drive.instanceMatrix.needsUpdate=true
    }
    for(let i=0;i<N;i++){
      const active=litIndices.includes(i)
      // A common capstan advances the entire transfer at one rate. Only
      // audible pickup heads light. The pointers keep their place at stop.
      if(where>=0)phase[i]=time
      const angleRad=phase[i]*tau/60
      hands.setMatrixAt(i,transform(angle(i),4.796,H+.135*Math.cos(angleRad),.135*Math.sin(angleRad),
          .009,channels[i].clips.length?.191:.0001,.008,0,-angleRad))
      bulbs.setColorAt(i,paint.setHex(active?0xff450c:selected===i?0xffedbf:i===24?0xff852e:0x402417))
    }
    hands.instanceMatrix.needsUpdate=true
    bulbs.instanceColor.needsUpdate=true
  }
  dial(-1,0,-1,[])
  hands.computeBoundingSphere();hands.boundingSphere.radius+=.33
  function orient(){localOrientation.setFromMatrix4(root.matrixWorld).transpose()}
  function destroy(){
    for(const g of [cube,band,spindle,bead,ring,nut,badge,casting,plane])g.dispose()
    for(const m of materials.values())m.dispose()
    for(const mesh of root.children)mesh.dispose()
    if(simplified)drive.dispose()
    atlas.dispose();caption.dispose()
    root.clear()
  }
  return {dial,targets,orient,destroy}
}


// One station for each of the 52 physical dial centres. Work in the
// unrotated hall, where the gallery floor constrains radius to 5.12–7.94 m.
export function station(x,z,previous){
  const radius=Math.hypot(x,z-Z)
  const prior=previous?.step?previous:null
  const limit=prior?6.78:6.60
  if(!(radius>=5.12-1e-5&&radius<=limit))return null
  const pitch=tau/N
  const azimuth=Math.atan2(x,z-Z)
  let index=(Math.round(azimuth/pitch)+24+N)%N
  if(Number.isInteger(prior?.index)&&prior.index>=0&&prior.index<N){
    const delta=azimuth-angle(prior.index)
    // Hold a departing dial for a further ~55 mm at walking distance.
    if(Math.abs(Math.atan2(Math.sin(delta),Math.cos(delta)))<pitch*.58)index=prior.index
  }
  const archive=radius<=(prior?.tapeKey==='archive'?5.70:5.56)
  const a=angle(index)
  const distance=Math.hypot(x-R*Math.sin(a),z-Z-R*Math.cos(a))
  return {step:true,index,distance,archive}
}

function home(row){
  const first=row.hits[1]??row.hits.find(x=>x!==null)
  const clip=row.clips.find(c=>first>=c.start&&first<c.end)
    ??row.clips.find(c=>c.speech)??row.clips[0]
  return Math.max(0,clip?.start??0)
}
function seek(row,t){
  const next=row.clips.find(c=>c.end>t)
  return next?Math.max(t,next.start):Math.max(0,row.clips.at(-1)?.start??0)
}

export function program(rows,i,second){
  const row=rows[i]
  if(!row?.clips.length)return null
  const begin=Number.isFinite(second)?seek(row,clamp(second,0,59.999)):home(row)
  const end=Math.min(60,begin+9.5,row.clips.at(-1).end)
  const strips=[]
  for(const j of [i,i-1,i+1]){
    const r=rows[j]
    if(!r)continue
    if(j!==i&&!rows[Math.min(i,j)].shared)continue
    const clips=r.clips.filter(c=>c.end>begin&&c.start<end)
    if(clips.length)strips.push({index:j,code:r.code,clips})
  }
  return {begin,end,strips}
}

function transport(T,rows,targets,notify,stats){
  const visits=new Map(),beginnings=[]
  let now=null,ticket=0,cancel=null,solo=false,removed=false
  let dry=false
  const cache=new Map(),ear=new T.Vector3(0,1.64,0),right=new T.Vector3(1,0,0)
  function finish(active){
    if(!active)return
    const t=active.ctx.currentTime
    active.level.gain.setTargetAtTime(0,t,.014)
    for(const n of active.sources)n.stop(t+.082)
  }
  function stop(){
    const sound=now||cancel
    ticket++
    if(cancel)cancel.abort()
    cancel=null
    finish(now);now=null;solo=false
    stats.playing=false;stats.pending=false;stats.solo=false;stats.voices=[]
    if(sound)notify({type:'stop',step:true})
  }
  async function decode(ctx,c,signal){
    if(cache.has(c.id))return cache.get(c.id)
    const raw=await checked('/loops/media/'+c.id,c.sha256,signal)
    const buf=await ctx.decodeAudioData(raw)
    if(signal.aborted)throw Error('Stale recording')
    if(buf.duration<=0||buf.duration>21||buf.numberOfChannels!==1)throw Error('Unexpected tape format')
    stats.decoded++
    // Keep less than 24 seconds of decoded sound across seeks.
    let length=buf.duration
    for(const [key,b] of [...cache].reverse()){
      length+=b.duration
      if(length>24)cache.delete(key)
    }
    cache.set(c.id,buf)
    return buf
  }
  function mix(s,initial){
    const t=s.ctx.currentTime
    for(const bus of s.buses){
      const q=targets[bus.index]
      const dx=q.x-ear.x,dz=q.z-ear.z,d=Math.max(.1,Math.hypot(dx,dz))
      const outside=Math.max(ear.z,0)
      const crossX=ear.x+dx*outside/Math.max(.001,outside-q.z)
      const edgeX=clamp(crossX,-1.54,1.54)
      const bend=(outside>0)?Math.abs(crossX-edgeX):0
      const direct=Math.exp(-bend*1.35)
      const via=Math.max(.001,Math.hypot(edgeX-ear.x,outside))
      const edge=((edgeX-ear.x)*right.x-outside*right.z)/via
      const direction=clamp(direct*(dx*right.x+dz*right.z)/d+(1-direct)*edge,-1,1)
      const primary=s.index===bus.index
      const offAxis=Math.max(0,(q.s*dx+q.c*dz)/d)
      const wall=1-.8*offAxis
      const transmission=(.25+.75*direct)/(1+.58*outside**2)
      let gain=(primary?.743:.112)*wall*transmission/(1+.27*Math.max(0,d-.8))
      let pan=direction*.91
      if(!primary&&solo)gain=0
      if(dry){
        gain=primary?1:0
        pan=0
      }
      const hz=Math.min(s.ctx.sampleRate*.45,900+16000*wall*transmission)
      bus.gain=gain;bus.pan=pan;bus.hz=dry?null:hz
      if(initial){
        bus.volume.gain.value=gain
        bus.place.pan.value=pan
        bus.filter.frequency.value=hz
        bus.bypass.gain.value=Number(dry)
        bus.wet.gain.value=Number(!dry)
      }else{
        bus.volume.gain.setTargetAtTime(gain,t,.028)
        bus.place.pan.setTargetAtTime(pan,t,.017)
        bus.filter.frequency.setTargetAtTime(hz,t,.038)
        bus.bypass.gain.setTargetAtTime(Number(dry),t,.015)
        bus.wet.gain.setTargetAtTime(Number(!dry),t,.015)
      }
    }
  }
  function clock(){
    return now?now.begin+clamp(now.ctx.currentTime-now.start,0,now.end-now.begin):null
  }
  async function play(hit){
    if(removed)return false
    const i=hit.index,row=rows[i]
    if(!row||row.code!==hit.id||!row.clips.length)return false
    const same=now&&hit.second==null&&i===now.index
    if(same)return true
    const sameClock=now&&hit.second==null
    if(sameClock&&now.buses.some(b=>b.index===i)&&row.clips.some(c=>clock()>=c.start&&clock()<c.end)){
      now.index=i;solo=false;stats.solo=false;stats.lead=row.code
      mix(now,false)
      return true
    }
    let second=hit.second
    if(!sameClock&&second==null){
      const earlier=visits.get(i)??[]
      const candidates=row.clips.filter(c=>c.speech&&c.end>0&&c.start<60)
      const fresh=(c,times)=>times.every(t=>Math.abs(t-c.start)>4)
      const preferred=home(row)
      if(earlier.length||!fresh({start:preferred},beginnings)){
        const choice=candidates.find(c=>fresh(c,beginnings)&&fresh(c,earlier))??
          candidates.find(c=>fresh(c,earlier))??candidates.find(c=>c.start!==earlier.at(-1))
        if(choice)second=choice.start
      }
    }
    const schedule=program(rows,i,sameClock?clock():second)
    if(!schedule)return false
    const {begin,end,strips}=schedule
    const generation=++ticket
    if(cancel)cancel.abort()
    cancel=new AbortController()
    const signal=cancel.signal
    const started=performance.now()
    stats.pending=true;stats.error=null
    try{
      const {context:ctx,destination}=await notify({type:'play',step:true,id:row.code,
        met:393840+begin,recording:strips[0].clips[0].id})
      if(signal.aborted)return false
      if(!ctx||!destination||destination.context!==ctx)throw Error('Missing shared audio bus')
      const packets=[]
      for(const strip of strips)for(const c of strip.clips)packets.push({strip,c})
      await Promise.all(packets.map(async p=>{p.buf=await decode(ctx,p.c,signal)}))
      if(generation!==ticket)return false
      const level=ctx.createGain()
      level.connect(destination)
      const buses=strips.map(({index,code})=>{
        const volume=ctx.createGain(),place=ctx.createStereoPanner()
        const filter=ctx.createBiquadFilter(),bypass=ctx.createGain(),wet=ctx.createGain()
        filter.type='lowpass';filter.Q.value=-3
        volume.connect(filter);filter.connect(wet);wet.connect(place)
        volume.connect(bypass);bypass.connect(level);place.connect(level)
        return {volume,place,index,code,filter,bypass,wet}
      })
      let alive=0
      const start=ctx.currentTime+.028
      const next={ctx,level,start,index:i,begin,end,buses,sources:[],support:[]}
      solo=false
      mix(next,true)
      for(const {strip,c,buf} of packets){
        const from=Math.max(begin,c.start),last=Math.min(end,c.end)
        // Follow the 64 ms codec allowance used in cycle 202, bounded by
        // decoded support. No resampling for time alignment between channels.
        const pad=Math.min(.064,Math.max(0,buf.duration-(c.end-c.start)))
        const offset=from-c.start+pad
        const seconds=Math.min(last-from,buf.duration-offset)
        if(seconds<=0)continue
        const n=ctx.createBufferSource(),shape=ctx.createGain()
        n.buffer=buf;n.connect(shape)
        shape.connect(buses.find(b=>b.index===strip.index).volume)
        const at=start+from-begin,edge=Math.min(.004,seconds*.33)
        shape.gain.setValueAtTime(0,at)
        shape.gain.linearRampToValueAtTime(1,at+edge)
        shape.gain.setValueAtTime(1,at+seconds-edge)
        shape.gain.linearRampToValueAtTime(0,at+seconds)
        n.onended=()=>{
          n.disconnect();shape.disconnect()
          if(--alive===0){
            for(const b of buses)for(const node of [b.volume,b.place,b.filter,b.wet,b.bypass])node.disconnect()
            level.disconnect()
            if(now===next){
              now=null;stats.playing=false;stats.voices=[];stats.solo=false
              if(!cancel)notify({type:'stop',step:true})
            }
          }
        }
        n.start(at,offset,seconds)
        next.support.push({index:strip.index,clip:c,from:at,to:at+seconds})
        next.sources.push(n);alive++
      }
      if(!alive){level.disconnect();throw Error('No decoded support')}
      finish(now)
      visits.set(i,[...(visits.get(i)??[]),begin].slice(-8))
      beginnings.push(begin)
      if(beginnings.length>6)beginnings.shift()
      now=next;cancel=null
      Object.assign(stats,{playing:true,pending:false,solo:false,lead:row.code,cue:begin,
        met:393840+begin,scheduled:packets.map(p=>p.c.id),
        requested:hit.second,scheduledMs:performance.now()-started+28})
      return true
    }catch(e){
      if(generation!==ticket)return false
      stats.error=String(e.message??e)
      stop()
      throw e
    }
  }
  function update(position,axis){
    ear.copy(position);right.copy(axis)
    if(now){
      mix(now,false)
      stats.met=393840+clock()
      stats.voices=now.buses.map(b=>({channel:b.code,gain:b.gain,pan:b.pan,cutoff:b.hz}))
    }
    return now
  }
  return {stop,play,update,clock,setDry(v){dry=!!v;stats.dry=dry},dispose(){
    removed=true;stop();cache.clear()
  }}
}

async function metal(T){
  const maps={},loader=new T.TextureLoader()
  await Promise.all(['diff','nor_gl','arm'].map(async key=>{
    const t=await loader.loadAsync(new URL('metal_plate_02/'+key+'_1k.jpg',here).href)
    t.wrapS=t.wrapT=T.RepeatWrapping
    if(key==='diff')t.colorSpace=T.SRGBColorSpace
    t.anisotropy=4
    maps[key]=t
  }))
  return maps
}

export async function firststep(T,{reduced=false,notify=()=>null,surfaces=null,simplified=false}={}){
  const [bytes,maps,paper]=await Promise.all([checked('firststep.json',expected),surfaces?.metal??metal(T),loadPage(T,checked)])
  const {channels}=JSON.parse(new TextDecoder().decode(bytes))
  const root=new T.Group()
  root.name='109 h 24 m'
  const {dial,targets,orient,destroy}=hall(T,root,channels,maps,simplified)
  const folio=press(T,root,channels,paper)
  const frame=adapter(T,root)
  const stats={playing:false,decoded:0,pending:false,voices:[],error:null,channels:N,available:46,
    hits:0,lead:null,met:null,focus:null,reduced:!!reduced,solo:false,dry:false}
  const sound=transport(T,channels,targets,notify,stats)
  const position=new T.Vector3(),axis=new T.Vector3(),xAxis=new T.Vector3()
  let active=false,focused=-1,last='',gone=false
  const foot=new T.Vector3()
  function approach(camera,previous){
    if(gone)return null
    frame.point(camera.getWorldPosition(foot))
    const hit=station(foot.x,foot.z,previous)
    if(!hit||hit.archive)return null
    const row=channels[hit.index]
    if(!row.clips.length)return null
    return {...hit,id:row.code,zone:'clock-'+row.code,second:null}
  }
  function pick(raycaster){
    if(gone)return null
    const local=frame.ray(raycaster.ray),{origin:o,direction:d}=local
    if(o.z>0&&Math.abs(o.x)>1.6&&d.z>=0)return null
    const far=raycaster.far??Infinity,near=raycaster.near??0
    let best=null
    function block(t){
      if(t>=near&&t<=(best?.distance??far))best={id:null,step:true,distance:t}
    }
    if(d.z!==0&&o.z>0){
      const t=-o.z/d.z
      if(t>=0&&(Math.abs(o.x+d.x*t)>1.6||o.y+d.y*t>3.2))block(t)
    }
    const sheet=folio.pick(local,near,best?.distance??far)
    if(sheet)best=sheet
    // The left hub returns to the departure. The right hub cues the
    // first step, both on the illuminated HR1.03 pickup below.
    if(d.z<-.00001&&!simplified){
      const t=(Z+4.958-o.z)/d.z
      if(t>=near&&t<=(best?.distance??far)){
        const x=o.x+t*d.x,y=o.y+t*d.y
        if(Math.hypot(Math.abs(x)-.386,y-3.067)<=.342){
          const row=channels[24],offset=row.hits[x<0?0:1]
          const second=row.clips.find(c=>c.start<=offset&&c.end>offset).start
          best={id:row.code,distance:t,step:true,index:24,second,reel:x<0?'feed':'takeup'}
        }
      }
    }
    for(const [i,q] of targets.entries()){
      const dot=d.x*q.s+d.z*q.c
      if(dot>-.00001)continue
      const t=((q.x-o.x)*q.s+(q.z-o.z)*q.c)/dot
      if(t<near||t>(best?.distance??far))continue
      const y=o.y+t*d.y-H,x=(o.x+t*d.x-q.x)*q.c-(o.z+t*d.z-q.z)*q.s
      if(Math.abs(x)>.297||y< -H||y>4.85)continue
      const radial=Math.hypot(x,y),row=channels[i]
      if(!row.clips.length||radial>.27&&!(Math.abs(x)<.247&&y<-.329&&y>-.526)){
        block(t)
        continue
      }
      let second=null
      if(radial>.103&&radial<.275&&t<2.25)second=((Math.atan2(x,y)/tau+1)%1)*60
      best={id:row.code,distance:t,step:true,index:i,second}
    }
    return best
  }
  function focus(hit){
    focused=hit?.step&&hit.id!=null?hit.index:-1
    stats.focus=channels[focused]?.code??null
  }
  function update(dt,camera){
    if(gone)return
    camera.getWorldPosition(position)
    xAxis.setFromMatrixColumn(camera.matrixWorld,0)
    axis.copy(position).add(xAxis)
    frame.point(position)
    frame.point(axis).sub(position).normalize()
    orient()
    if(position.z<-.1)active=true
    if(active&&position.z>2.55){
      active=false;sound.stop();focus(null)
    }
    const player=sound.update(position,axis)
    const followIndex=stats.listenIndex??-1
    const second=sound.clock()??(followIndex>=0?stats.listenAt:null)
    const where=player?.index??followIndex
    folio.update(player,stats)
    const key=[where,focused,Math.floor((second??0)*(stats.reduced?1:24)),stats.solo,stats.dry].join('/')
    if(key!==last){
      const indices=player?.buses.filter(b=>b.gain>0).map(b=>b.index)??[]
      if(!player&&followIndex>=0)indices.push(followIndex)
      dial(where,second,focused,indices,stats.reduced)
      last=key
    }
  }
  function use(hit){
    if(gone||!hit?.step||!hit.id)return false
    stats.hits++
    return sound.play(hit)
  }
  return {root,approach,loadContactSheet:folio.mount,update,constrain:frame.constrain,pick,focus,use,stats,
    localDesks(){
      return channels.map((r,i)=>{
        const {x,y,z}=targets[i]
        return {r,p:new T.Vector3(x,y,z).applyMatrix4(root.matrixWorld).toArray()}
      })
    },
    invite(){
      if(gone||stats.pending||stats.playing)return false
      return sound.play({index:24,id:channels[24].code,step:true,second:null})
    },
    setReduced(v){stats.reduced=!!v},setDry:sound.setDry,stop:sound.stop,
    dispose(){
      if(gone)return
      gone=true;sound.dispose();folio.dispose();destroy();root.removeFromParent()
      if(!surfaces?.metal)for(const t of Object.values(maps))t.dispose()
    }}
}
