import * as T from 'three'
import {smooth,clamp,label,box,ink,amber,mint,paper,plane,texture,screen} from './stage.js'

import {shelves,slot} from './shelves.js'

export const modeAt=x=>x< -2?'mixed':x< -.55?'image':x<.37?'anchor':'geometry'
const scale=3.05
function point(x,y){
  return [(x-.165)*scale*.95625,2.45+(.53-y)*scale]
}
// Project from the common support plane to each unmodified scan in the fragment
// shader. Never extend a texture past a corner or synthesize unseen terrain.
function register(g,a,b,photo,baseline){
  const inverse=values=>new T.Matrix3().set(...values).invert()
  const ha=baseline?[1,0,-.5,0,1,0,0,0,1]:photo.HA
  const hb=baseline?[1,0,.5,0,1,0,0,0,1]:photo.HB
  const uniforms={leftScan:{value:a},rightScan:{value:b},leftMap:{value:inverse(ha)},rightMap:{value:inverse(hb)},
    frontier:{value:0},alignment:{value:0}}
  const mat=new T.ShaderMaterial({uniforms,
    vertexShader:`varying vec2 q;
    void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 q;
    uniform sampler2D leftScan,rightScan;
    uniform mat3 leftMap,rightMap;
    uniform float frontier,alignment;
    bool valid(vec2 p){return min(p.x,p.y)>=0. && max(p.x,p.y)<=1.;}
    vec2 projectUV(mat3 H,vec2 p){vec3 v=H*vec3(p,1.);return v.xy/v.z;}
    void main(){
      vec2 p=vec2(-.51+q.x*2.04,1.16-q.y*1.54);
      vec2 l=projectUV(leftMap,p),r=projectUV(rightMap,p);
      bool A=valid(l),B=valid(r)&&p.x<=frontier;
      if(!A&&!B)discard;
      vec3 a=texture2D(leftScan,vec2(l.x,1.-l.y)).rgb;
      vec3 b=texture2D(rightScan,vec2(r.x,1.-r.y)).rgb;
      // A moving hard comparison boundary preserves distinct detail on either side.
      float seam=mix(.64,.37,alignment);
      vec3 c=A&&(!B||p.x<seam)?a:b;
      if(B&&abs(p.x-frontier)<.0015)c=vec3(1.,.63,.22);
      if(A&&B&&abs(p.x-seam)<.0009)c=vec3(.95,.77,.39);
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`})
  plane(g,2.04*.95625*scale,1.54*scale,...point(.51,.39),.4,mat)
  const dots=new T.Group();g.add(dots)
  const loc=new T.Vector3(),H=new T.Matrix3().set(...ha)
  const marks=new T.InstancedMesh(new T.RingGeometry(.011,.017,15),ink(amber),photo.points.length)
  const m=new T.Matrix4()
  photo.points.forEach(([x,y],i)=>{
    loc.set(x,y,1).applyMatrix3(H)
    marks.setMatrixAt(i,m.makeTranslation(...point(loc.x/loc.z,loc.y/loc.z),.43))
  })
  marks.instanceMatrix.needsUpdate=true;dots.add(marks)
  return (fraction,ties)=>{
    uniforms.frontier.value=.29+fraction*1.26
    uniforms.alignment.value=clamp(fraction*1.7)
    dots.visible=!baseline&&ties
  }
}
function racks(g,atlas,map){
  const geometry=new T.PlaneGeometry(.121,.096)
  const uv=[],slots=[[],[]]
  atlas.cells.forEach(([frame,[x,y,w,h]],i)=>{
    uv.push(x/atlas.side,1-(y+h)/atlas.side,w/atlas.side,h/atlas.side)
    atlas.ranks[i].forEach((r,k)=>{
      slots[k].push([...slot(r),.27])
    })
  })
  geometry.setAttribute('crop',new T.InstancedBufferAttribute(new Float32Array(uv),4))
  const mat=new T.ShaderMaterial({uniforms:{atlas:{value:map}},
    vertexShader:`attribute vec4 crop; varying vec2 v;
    void main(){v=crop.xy+uv*crop.zw;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform sampler2D atlas;varying vec2 v;
    void main(){gl_FragColor=vec4(texture2D(atlas,v).rgb*.55,1.);
    #include <colorspace_fragment>
    }`})
  const slides=new T.InstancedMesh(geometry,mat,atlas.cells.length);slides.frustumCulled=false;g.add(slides)
  const m=new T.Matrix4()
  let last
  return f=>{
    if(last===f)return
    last=f
    slots[0].forEach((a,i)=>{
      const b=slots[1][i]
      const r=atlas.ranks[i]
      // A changing rank carries the emulsion toward the light. Opposite sides
      // cross behind the two originals. Each end is an exact catalogue slot.
      const lift=.10*Math.sin(Math.PI*f)*Math.abs(r[0]-r[1])/1360
      slides.setMatrixAt(i,m.makeTranslation(a[0]+f*(b[0]-a[0]),a[1]+f*(b[1]-a[1]),a[2]+lift))
    })
    slides.instanceMatrix.needsUpdate=true
  }
}
export async function panorama(g,kit,data,baseline){
  const p=data.photo
  const [a,b,first,second,atlas]=await Promise.all(['/a.jpg','/b.jpg','/AS11-40-5906.jpg','/AS11-40-5941.jpg','/atlas.jpg'].map(k=>texture(k,data.hashes)))
  const library=shelves(g,kit,data.atlas)
  const rank=racks(g,data.atlas,atlas)
  const field=new T.Group();g.add(field)
  const glass=register(field,a,b,p,baseline)
  const board=screen(g,9.5,.55,0,5.56,.5,1920,110,()=>{})
  const rail=screen(g,5,.43,0,.83,.71,1500,129,()=>{})
  const candidate=new T.Group()
  candidate.position.set(-3.42,2.52,.48);g.add(candidate)
  box(candidate,2.45,2.62,.04,0,0,0,kit.brass)
  const companion=plane(candidate,2.38,2.49,0,0,.025,new T.MeshBasicMaterial({map:first}))
  const l=screen(candidate,2.45,.31,0,-1.45,.04,735,93,()=>{})
  const cursor=box(g,.003,3.6,.003,0,2.5,.418,ink('#ffd69d'))
  const status={name:'photo'}
  let prev=''
  const hints={mixed:'Titles and pixels find 5906 first. Frame 5931 ranks 565th.',
    image:'Without titles, 5941 rises to first. Frame 5931 ranks 259th.',
    anchor:'A sliver of gold at the right edge of 5930. Approach with W, then step right.',
    geometry:baseline?'Two consecutive exposures, unregistered.':'41 shared points constrain this join. The terrain’s depth is unknown.'}
  function update(x,z,dt,active,replay,span,muted,look,picked){
    const mode=modeAt(x),f=smooth((x-.14)/2.05)
    const scanning=Math.abs(x)>3.03&&z<3.62
    const u=Math.max(smooth((x+2.65)/1.3),Math.abs(x)>3.03?smooth((4.31-z)/.69):0)
    field.visible=!scanning
    rank(u)
    glass(f,x>.36&&x<1.7)
    cursor.visible=f>0&&f<1
    cursor.position.x=point(.29+f*1.26,0)[0]
    candidate.visible=x<-.55&&!scanning
    const mixed=mode==='mixed',other=mixed?'5906':'5941'
    companion.material.map=mixed?first:second
    rail.mesh.position.x=clamp(x,-3,3)
    if(mode!==prev){
      board.paint((c,w,h)=>{
        c.fillStyle='#152120';c.fillRect(0,0,w,h)
        label(c,'1,361 PRINTS    /    '+(mixed?'IMAGE + TITLE':'IMAGE ONLY')+'    /    5930 FIXED     /    '+(baseline?'UNREGISTERED':'41 LOCAL TIES'),w/2,h/2,40,mint,'center',1820)
      })
      rail.paint((c,w,h)=>{
        c.fillStyle='#111d1d';c.fillRect(0,0,w,h)
        label(c,mode==='geometry'?'5930    /    5931      •      '+(baseline?'SEQUENCE ONLY':'LOCAL FIT    •    41 TIES'):'AS11-40-5930      •      THE PHOTOGRAPHER’S SHADOW',750,42,39,amber,'center',1420)
        label(c,'NASA   /   JOHNSON SPACE CENTER      •      NO INFILL',750,94,29,paper,'center',1430)
      })
      l.paint((c,w,h)=>{
        c.fillStyle='#121e1e';c.fillRect(0,0,w,h)
        label(c,'AS11-40-'+other+'    /    '+(mixed?'MIXED':'IMAGE')+'   01',w/2,46,36,amber,'center')
      })
      prev=mode
    }
    status.ids=[p.a.id,...(f>0?[p.b.id]:candidate.visible?['record-photo-as11-40-'+other]:[])]
    status.mode=mode;status.f=f;status.metric=u
    status.line=mode==='geometry'&&x<1.7&&!baseline?'Rings mark matched features. Step right for the rest of 5931. S steps back.':hints[mode]
    status.hint='A  ←  TITLES    /    PIXELS    /    5930    /    OVERLAP  →  D'
    status.evidence=p.a.frame+'    '+p.a.label+'\n'+p.b.frame+'    '+p.b.label+
      '\nConsecutive exposures • 7.87 m apart in the gallery. 41 original ties. Independent detector • 164 of 191 matches within 3 px, versus 40 by translation.\n'+p.limitation+
      '\nThe two flanking contact sheets alternate rank left and right from the inner top corners. Moving between mixed and image scoring reorders them. Original scans below.'
    status.picked=null;status.cell=null;status.comparison=null;status.loaded=null
    if(Math.abs(x)>2.8&&z>=3.62)status.hint='W   approach a contact sheet to choose any print     /     A D   change method'
    if(active)library?.update(x,z,dt,look,status,picked)
    if(status.comparison)candidate.visible=false
    return status
  }
  return {status,update,reset(){prev='';library?.reset()}}
}
