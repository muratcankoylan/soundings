import * as T from 'three'
import {smooth,clamp,label,box,ink,amber,mint,paper,plane,texture,screen,studyHeader} from './stage.js'

import {shelves,slot,tile} from './shelves.js'
import {nearest} from './investigate.js'
import {steps} from '../keys.js'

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
    frontier:{value:0},alignment:{value:0},come:{value:new T.Vector2()}}
  const mat=new T.ShaderMaterial({uniforms,
    vertexShader:`varying vec2 q;
    void main(){q=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`varying vec2 q;
    uniform sampler2D leftScan,rightScan;
    uniform mat3 leftMap,rightMap;
    uniform float frontier,alignment;
    uniform vec2 come;
    // Where a photograph is still on its way, its empty mount hangs.
    vec3 mount(vec2 p){
      vec2 e=min(p,1.-p);
      return vec3(.017,.031,.029)*(1.+1.5*(1.-smoothstep(.005,.007,min(e.x,e.y))));
    }
    bool valid(vec2 p){return min(p.x,p.y)>=0. && max(p.x,p.y)<=1.;}
    vec2 projectUV(mat3 H,vec2 p){vec3 v=H*vec3(p,1.);return v.xy/v.z;}
    void main(){
      vec2 p=vec2(-.51+q.x*2.04,1.16-q.y*1.54);
      vec2 l=projectUV(leftMap,p),r=projectUV(rightMap,p);
      bool A=valid(l),B=valid(r)&&p.x<=frontier;
      if(!A&&!B)discard;
      vec3 a=mix(mount(l),texture2D(leftScan,vec2(l.x,1.-l.y)).rgb,come.x);
      vec3 b=mix(mount(r),texture2D(rightScan,vec2(r.x,1.-r.y)).rgb,come.y);
      // A moving hard comparison boundary preserves distinct detail on either side.
      float seam=mix(.64,.37,alignment);
      vec3 c=A&&(!B||p.x<seam)?a:b;
      if(B&&abs(p.x-frontier)<.0015)c=vec3(1.,.63,.22);
      if(A&&B&&abs(p.x-seam)<.0009)c=vec3(.95,.77,.39);
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`})
  const scans=plane(g,2.04*.95625*scale,1.54*scale,...point(.51,.39),.4,mat)
  const dots=new T.Group();g.add(dots)
  const loc=new T.Vector3(),H=new T.Matrix3().set(...ha)
  const marks=new T.InstancedMesh(new T.RingGeometry(.011,.017,15),ink(amber),photo.points.length)
  const m=new T.Matrix4()
  photo.points.forEach(([x,y],i)=>{
    loc.set(x,y,1).applyMatrix3(H)
    marks.setMatrixAt(i,m.makeTranslation(...point(loc.x/loc.z,loc.y/loc.z),.43))
  })
  marks.instanceMatrix.needsUpdate=true
  // Measured with all of them. With none it would be nowhere, and never drawn.
  marks.computeBoundingSphere();marks.count=0;dots.add(marks)
  const calm=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  let counted=0
  const come=[0,0]
  // The picture first and the proof afterwards. Once the next frame is all the
  // way out, the matched points are ringed one after another.
  function update(fraction,ties,dt=0){
    uniforms.frontier.value=.29+fraction*1.26
    uniforms.alignment.value=clamp(fraction*1.7)
    // A photograph comes up like a print in the tray. It has a version as soon as it is on the graphics card.
    for(const [i,scan] of [a,b].entries())if(scan.version)come[i]=calm||!dt?1:Math.min(1,come[i]+dt/.9)
    uniforms.come.value.set(smooth(come[0]),smooth(come[1]))
    counted=baseline||!ties||come[0]+come[1]<2?0:calm?photo.points.length:Math.min(photo.points.length,counted+dt*16)
    marks.count=Math.floor(counted);dots.visible=marks.count>0
  }
  // A hit on the glass can be transparent, or on either side of a moving
  // seam. Use the shader's actual homographies and current reveal fraction.
  function sample(ray){
    const hit=ray.intersectObjects([scans],false)[0]
    if(!hit)return null
    const id=exposure(hit.uv,uniforms,photo)
    return id?{id,distance:hit.distance}:null
  }
  return {update,sample,get ringed(){return marks.count},get there(){return !!(a.version&&b.version)}}
}
export function exposure(uv,uniforms,photo){
  const x=-.51+uv.x*2.04,y=1.16-uv.y*1.54
  function inside(map){
    const p=new T.Vector3(x,y,1).applyMatrix3(map.value)
    return p.x/p.z>=0&&p.x/p.z<=1&&p.y/p.z>=0&&p.y/p.z<=1
  }
  const a=inside(uniforms.leftMap)
  const b=inside(uniforms.rightMap)&&x<=uniforms.frontier.value
  if(a&&(!b||x<.64-.27*uniforms.alignment.value))return photo.a.id
  return b?photo.b.id:null
}
function racks(g,atlas,map){
  const geometry=new T.PlaneGeometry(tile.width,tile.height)
  const uv=[],slots=[[],[]]
  atlas.cells.forEach(([frame,[x,y,w,h]],i)=>{
    uv.push(x/atlas.side,1-(y+h)/atlas.side,w/atlas.side,h/atlas.side)
    atlas.ranks[i].forEach((r,k)=>{
      slots[k].push([...slot(r),tile.z])
    })
  })
  geometry.setAttribute('crop',new T.InstancedBufferAttribute(new Float32Array(uv),4))
  const mat=new T.ShaderMaterial({uniforms:{atlas:{value:map},light:{value:.55},come:{value:0}},
    vertexShader:`attribute vec4 crop; varying vec2 v;
    void main(){v=crop.xy+uv*crop.zw;gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform sampler2D atlas;uniform float light,come;varying vec2 v;
    void main(){gl_FragColor=vec4(mix(vec3(.012,.022,.021),texture2D(atlas,v).rgb*light,come),1.);
    #include <colorspace_fragment>
    }`})
  const slides=new T.InstancedMesh(geometry,mat,atlas.cells.length);slides.frustumCulled=false;g.add(slides)
  const m=new T.Matrix4()
  let last
  return (f,light,dt=0)=>{
    const {come}=mat.uniforms
    mat.uniforms.light.value=light
    if(map.version&&come.value<1)come.value=dt?Math.min(1,come.value+dt/.9):1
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
  const {photo:p,atlas:catalogue}=data
  const {ties,metres,imageRank,mixedRank}=p.stats
  const siglip=nearest(data,0),dino=nearest(data,1)
  if(!siglip||!dino||catalogue.cells[catalogue.b]?.[0]!==p.b.frame||
     catalogue.ranks[catalogue.b][0]!==mixedRank||catalogue.ranks[catalogue.b][1]!==imageRank)
    throw Error('Photo rankings disagree with the comparison table')
  const scans=new Map()
  const [a,b,first,second,atlas]=await Promise.all(['/a.jpg','/b.jpg','/'+siglip.frame+'.jpg','/'+dino.frame+'.jpg','/atlas.jpg'].map(k=>{
    if(!scans.has(k))scans.set(k,texture(k,data.hashes))
    return scans.get(k)
  }))
  const library=shelves(g,kit,data.atlas)
  const rank=racks(g,data.atlas,atlas)
  const field=new T.Group();g.add(field)
  const glass=register(field,a,b,p,baseline)
  const board=studyHeader(g,1920,110)
  const rail=screen(g,5,.43,0,.83,.71,1500,129,()=>{})
  const candidate=new T.Group()
  candidate.position.set(-3.42,2.52,.48);g.add(candidate)
  box(candidate,2.45,2.62,.04,0,0,0,kit.brass)
  const companion=plane(candidate,2.38,2.49,0,0,.025,new T.MeshBasicMaterial({map:first}))
  const l=screen(candidate,2.45,.31,0,-1.45,.04,735,93,()=>{})
  const cursor=box(g,.003,3.6,.003,0,2.5,.418,ink('#ffd69d'))
  const status={name:'photo'}
  let prev='',staged=null,light=.55
  const query=catalogue.captionQuery?'title':'image'
  const hints={mixed:`SigLIP 2 searched with the ${query} and put ${siglip.frame} first. Frame 5931 ranks ${mixedRank}.`,
    image:`DINOv2 searched with the picture and put ${dino.frame} first. Frame 5931 ranks ${imageRank}.`,
    anchor:'There’s a scrap of gold at the right edge. Step right and follow it.',
    geometry:baseline?'Two pictures in a row, not lined up.':ties+' points line up. They show how the frames fit, not when they were taken.'}
  const evidence=[p.a.frame+'    '+p.a.label,p.b.frame+'    '+p.b.label,'',
    'These consecutive frames hang '+metres.toFixed(2)+' m apart in The Photographs. '+ties+' matched points line up in the overlap.',
    p.limitation,'',hints.image,hints.mixed,
    'Read the two contact sheets from their inner top corners, alternating left and right. Walk across to see the order change.'].join('\n')
  function update(x,z,dt,active,replay,span,muted,look,picked){
    // A scene keeps the contact sheets dark and chooses what hangs on the left.
    const show=staged?staged.side:undefined
    const mode=modeAt(x),f=smooth((x-.14)/2.05)
    const scanning=!staged&&Math.abs(x)>3.03&&z<3.62
    const u=Math.max(smooth((x+2.65)/1.3),Math.abs(x)>3.03?smooth((4.31-z)/.69):0)
    field.visible=!scanning
    light+=((staged?.05:.55)-light)*(1-Math.exp(-dt/.35))
    rank(u,dt?light:light=staged?.05:.55,dt)
    glass.update(f,f>.985&&(!staged||staged.proof),dt)
    status.there=glass.there
    cursor.visible=f>0&&f<1
    cursor.position.x=point(.29+f*1.26,0)[0]
    candidate.visible=staged?!!show&&!scanning:x<-.55&&!scanning
    const mixed=(staged?show:mode)==='mixed'&&!scanning,other=mixed?siglip:dino
    const aspect=catalogue.shelves[other.index].aspect
    companion.material.map=mixed?first:second
    companion.visible=companion.material.map.version>0
    // On a narrow screen the search hangs in front of the picture, and leaves
    // the gold at the right edge uncovered.
    const reach=Math.max(1,(z-.5)*(span??2)*.5),near=clamp(reach*.4,.5,1)
    candidate.scale.setScalar(near)
    candidate.position.x=Math.max(-3.42,x-reach+1.31*near)
    companion.scale.set(Math.min(1,2.49*aspect/2.38),Math.min(1,2.38/(2.49*aspect)),1)
    // The caption stays under the pair, and out of the companion's corner.
    rail.mesh.position.x=clamp(x-1.5*f,-3,3)
    board.mesh.visible=!staged;rail.mesh.visible=!staged&&!scanning
    const display=(scanning?'scanning':mode)+(show??'')+(status.there?'':' waiting')
    if(display!==prev){
      board.paint((c,w,h)=>{
        c.fillStyle='#152120';c.fillRect(0,0,w,h)
        label(c,'1,361 prints, sorted by how close each one is to 5930. '+(mixed?'By '+query+' here.':'By picture here.'),w/2,h/2,48,mint,'center',1820,'Georgia')
      })
      rail.paint((c,w,h)=>{
        c.fillStyle='#111d1d';c.fillRect(0,0,w,h)
        label(c,mode==='geometry'?'AS11-40-5930, then AS11-40-5931':'AS11-40-5930   ·   The photographer’s shadow',750,42,45,amber,'center',1420)
        label(c,status.there?'NASA, Johnson Space Center. Nothing between the frames is filled in.':'The two photographs are on their way.',750,96,36,paper,'center',1430,'Georgia')
      })
      l.paint((c,w,h)=>{
        c.fillStyle='#121e1e';c.fillRect(0,0,w,h)
        label(c,other.frame+'   ·   '+(mixed?'SigLIP 2, by '+query:'DINOv2, by picture'),w/2,46,33,amber,'center',695)
      })
      prev=display
    }
    status.ids=[p.a.id,...(f>0?[p.b.id]:candidate.visible?[other.id]:[])]
    status.mode=mode;status.f=f;status.metric=u
    status.line=!status.there&&!scanning?'The two photographs are on their way.':
      mode==='geometry'&&f<.985&&!baseline?'Keep going right. The next picture is behind the edge.':hints[mode]
    status.ringed=glass.ringed
    status.hint=steps('←  found by title      found by picture      5930      the next picture  →')
    status.evidence=evidence
    status.picked=null;status.cell=null;status.comparison=null;status.loaded=null
    if(Math.abs(x)>2.8&&z>=3.62)status.hint=steps('↑  walk up to the small prints and choose any one')
    if(active)library?.update(x,z,dt,look,status,picked)
    if(status.comparison)candidate.visible=false
    return status
  }
  function inspect(ray){
    let hit
    if(status.comparison)hit=library.panelAt(ray,status.ids)
    else if(!field.visible)hit=library?.contactAt(ray)
    else{
      const front=candidate.visible&&ray.intersectObjects([companion],false)[0]
      hit=front?{id:status.ids[1],distance:front.distance}:glass.sample(ray)
    }
    return hit?.id?{kind:'photo',...hit}:null
  }
  return {status,update,inspect,stage(state){staged=state},reset(){prev='';library?.reset()}}
}
