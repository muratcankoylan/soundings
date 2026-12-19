import * as T from 'three'
import {clamp,smooth,box,amber,mint,paper,label,screen,ink} from './stage.js'

const ways=['text','clock','sound','collapsed']
const names=['CAPTIONS','CLOCK','SOUND','ONE FAMILY']
export const modeAt=x=>clamp(Math.floor((x+4.8)/2.4),0,3)
export function seat(r,k,source){
  const n=r.rank[ways[k]]-1
  // The first family closes like a stack of slides. Keep the reference on top.
  if(k===3){
    if(r.match){
      const d=r.id===source?0:r.rank.sound
      return [3.26+d*.014,2.66+d*.012,.92-d*.016]
    }
    // The stack is separate from the 64 residual cuts, kept in sound order.
    return [((n-1)%10-6.5)*.785,4-Math.floor((n-1)/10)*.377,.29]
  }
  return [(n%14-6.5)*.785,4-Math.floor(n/14)*.377,.29]
}
export function missing(g,kit,v,audio,baseline){
  const rows=v.rows,origin=rows.find(r=>r.id===v.source),target=rows.find(r=>r.id===v.target)
  const status={name:'voice'}
  const focus=new T.Group();g.add(focus)
  box(focus,.797,.39,.065,0,0,-.034,ink('#ffc577'))
  const at=document.createElement('canvas');at.width=7*410;at.height=14*194
  const c=at.getContext('2d')
  rows.forEach((r,i)=>{
    c.save();c.translate(i%7*410,Math.floor(i/7)*194)
    const key=r===target,ref=r===origin
    c.fillStyle=key?'#facc7f':ref?'#abe8ce':'#152724';c.fillRect(0,0,410,194)
    const col=key||ref?'#17221f':r.match?mint:'#8d9e97'
    label(c,r.channel.split(' ')[0],21,37,38,col)
    label(c,r.captioned?'TXT':'–',388,37,31,col,'right')
    c.fillStyle=col
    r.envelope.forEach((a,j)=>{const h=2+Math.sqrt(a/255)*94;c.fillRect(16+j*3.95,121-h/2,3,h)})
    c.restore()
  })
  const tex=new T.CanvasTexture(at);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4
  // Render a genuinely different plate when recording evidence is removed.
  const textAtlas=document.createElement('canvas')
  textAtlas.width=at.width;textAtlas.height=at.height
  const t=textAtlas.getContext('2d')
  rows.forEach((r,i)=>{
    t.save();t.translate(i%7*410,Math.floor(i/7)*194)
    t.fillStyle=r===target?'#facc7f':'#152724';t.fillRect(0,0,410,194)
    const col=r===target?'#17221f':paper
    label(t,r.channel.split(' ')[0],22,46,43,col)
    label(t,r.captioned?'HAS CAPTION':'NO CAPTION',22,112,35,col)
    label(t,(r.start-369500).toFixed(3)+' s from print',22,161,25,col)
    t.restore()
  })
  const print=new T.CanvasTexture(textAtlas);print.colorSpace=T.SRGBColorSpace;print.anisotropy=4
  const geo=new T.PlaneGeometry(.754,.353)
  geo.setAttribute('slot',new T.InstancedBufferAttribute(Float32Array.from(rows,(_,i)=>i),1))
  const mat=new T.ShaderMaterial({uniforms:{plates:{value:tex}},
    vertexShader:`attribute float slot; varying vec2 coord;
    void main(){
      coord=vec2((mod(slot,7.)+uv.x)/7.,1.-(floor(slot/7.)+1.-uv.y)/14.);
      gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform sampler2D plates; varying vec2 coord;
    void main(){gl_FragColor=texture2D(plates,coord);
    #include <colorspace_fragment>
    }`})
  const bank=new T.InstancedMesh(geo,mat,98);bank.frustumCulled=false;g.add(bank)
  const block=new T.Object3D()
  screen(g,10.9,.3,0,4.44,.26,2400,68,(c,w,h)=>{
    c.fillStyle='#182523';c.fillRect(0,0,w,h)
    label(c,'HR1.15    /    “'+v.text+'”     /    PRINT   102:38:20',w/2,34,39,paper,'center',2280)
  })
  for(let i=0;i<4;i++){
    const x=(i-1.5)*2.4
    box(g,2.36,.53,.31,x,.82,.39,kit.brass)
    screen(g,2.31,.47,x,.82,.55,700,140,c=>{
      c.fillStyle='#162221';c.fillRect(0,0,700,140)
      label(c,names[i],350,49,52,amber,'center')
      label(c,['48–80   /   TIE','7TH   /   BY TIME','8TH   /   MATCH','34   →   1   ?'][i],350,105,29,mint,'center')
    })
  }
  const stack=screen(g,2.97,.39,3.48,2.05,.37,990,130,c=>{
    c.fillStyle='#182523';c.fillRect(0,0,990,130)
    label(c,'“Earth right out our front window.”',495,38,46,paper,'center',930,'Georgia')
    label(c,'34 POSSIBLE RELAYS   /   10 UNCAPTIONED',495,94,36,mint,'center',937)
  })
  const info=screen(g,4.5,.49,0,1.334,.592,1450,158,()=>{})
  const notes=['Find the Earth call in print. No caption here.','Clock distance ranks it seventh. Who spoke is unknown.',
    'Hear the reference, then the cut without a caption.','One possible family. The other 64 cuts remain unclassified.']
  const header=screen(g,9.52,.57,0,5.57,.46,1960,120,()=>{})
  const reticle=box(g,1.58,.018,.035,0,.542,.576,ink(amber))
  const positions=rows.map(()=>new T.Vector3())
  const lens=new T.Group();g.add(lens)
  const yellow=ink('#ffe5ac')
  for(const side of [-1,1]){
    box(lens,.80,.011,.011,0,.183*side,0,yellow)
    box(lens,.011,.377,.011,.394*side,0,0,yellow)
  }
  let last=-1,lastRank=-1,age=0,played=false,watch=null,still=0
  function examine(x,z,dt,look,muted){
    const close=z<3.62&&look
    let hit=null
    lens.visible=false
    if(close&&Math.cos(look.y)>0){
      for(let j=0;j<rows.length;j++){
        const p=positions[j]
        const u=x-Math.tan(look.y)*(z-p.z)
        const h=look.eye+Math.tan(look.x)*(z-p.z)/Math.cos(look.y)
        if(Math.abs(u-p.x)>.377||Math.abs(h-p.y)>.177)continue
        if(!hit||p.z>lens.position.z-.01){
          hit=rows[j];lens.position.copy(p);lens.position.z+=.01
        }
      }
    }
    if(hit!==watch){audio.stop();watch=hit;still=0;played=false;age=0}
    status.inspect=hit?.id??null
    if(!close)return false
    if(!hit){
      if(played){audio.stop();played=false}
      status.line='Look directly at a trace to isolate it. Step back to return to the comparison.'
      return true
    }
    lens.visible=true
    still+=dt
    if(!muted&&audio.ready&&still>.46)audio.cue('isolate '+hit.id,[{c:hit}])
    status.ids=[hit.id]
    const caption=hit.captioned?'caption present':'no caption'
    const score=hit.sound==null?'too short to test':hit.match?'candidate match':'below joint cutoff'
    status.line=hit.channel+'   ·   '+caption+(muted?'':'   ·   '+score)
    status.hint='Drag to follow another tape   /   S  back to comparison'
    status.evidence=hit.channel+'   '+hit.duration.toFixed(3)+' s   '+caption+
      '\nTape start '+hit.start.toFixed(3)+' s MET   ±2.5 s. Clock rank '+hit.rank.clock+'.'+
      (muted?'':('\n'+score+(hit.sound==null?'':'. Held-out score '+hit.sound.toFixed(3)+'. '+hit.votes+' of 34 reference templates selected it.')+
      '\nThe full retained cut may include other voices. Its identity as an independent observation is unknown.'))
    status.listening=audio.current??null
    return true
  }
  function reset(){watch=null;still=0;lens.visible=false;last=-1;lastRank=-1;age=0;played=false}
  function update(x,z,dt,active,replay,span=1.4,muted=false,look){
    const m=muted?Math.min(1,modeAt(x)):modeAt(x)
    mat.uniforms.plates.value=muted?print:tex
    const k=baseline?m:smooth((x+2.84)/.88)+(muted?0:smooth((x+.44)/.88)+smooth((x-1.96)/.88))
    stack.mesh.visible=k>2.93&&!muted
    const i=Math.floor(k),u=k-i
    if(k!==lastRank){
      rows.forEach((r,n)=>{
        const a=seat(r,i,v.source),b=seat(r,Math.min(3,i+1),v.source)
        const v0=r===target?.22:r===origin?.16:.018+(n%16)*.008
        block.position.set(...a.map((t,l)=>t+(b[l]-t)*u))
        block.position.z+=Math.sin(u*Math.PI)*v0
        if(r===target&&k<3)block.position.z+=.032
        positions[n].copy(block.position)
        bank.setMatrixAt(n,block.matrix.makeTranslation(block.position.x,block.position.y,block.position.z))
        if(r===target)focus.position.copy(block.position)
      })
      bank.instanceMatrix.needsUpdate=true
      // The instance bounds change when the tapes move into a stack.
      bank.boundingSphere=null
      lastRank=k
    }
    reticle.position.x=(m-1.5)*2.4
    focus.visible=!muted&&k<2.94
    const s=ways[m]
    const scale=clamp((z-.592)*span*.9/4.5,.15,1)
    info.mesh.scale.set(scale,scale,1)
    info.mesh.position.y=1.334+.28*(1-scale)
    info.mesh.position.x=clamp(x,-5.67+2.25*scale,5.67-2.25*scale)
    if(last!==m){
      info.paint((c,w,h)=>{
        c.fillStyle='#0e181a';c.fillRect(0,0,w,h)
        label(c,'HR2.28    /    '+names[m]+'    /    '+['48–80   NO CAPTION','07   TIME ONLY','08   SCORE 0.836','01   HYPOTHESIS'][m],37,48,46,amber,'left',1374)
        label(c,notes[m],37,111,37,paper,'left',1370)
      })
      header.paint((c,w,h)=>{
        c.fillStyle='#111b1a';c.fillRect(0,0,w,h)
        label(c,muted?'AUDIO REMOVED     /     CAPTION STATUS AND RECORDER TIMES':m===3?'34 POSSIBLE RELAYS   /   ONE TEMPLATE   /   64 OTHER CUTS':'MINT   SIGNAL MATCH     /     GOLD   HR2.28     /     TXT   CAPTION EXISTS',w/2,60,39,mint,'center',1880)
      })
      if(active)audio.stop()
      age=0;played=false;last=m
    }
    status.mode=s;status.rank=target.rank[s];status.transition=k;status.position=focus.position.toArray()
    status.ids=m===0?[origin.id,'record-line-313-369500-13']:[origin.id,target.id]
    status.line=names[m]+'   ·   '+notes[m]
    status.hint='A  ←  CAPTIONS     /     CLOCK     /     SOUND     /     ONE FAMILY  →  D'
    status.evidence='“'+v.text+'”   Printed page '+v.printed+'   /   PDF '+v.page+
      '\nReference HR1.15 at +1.120 s. HR2.28 at +1.152 s. Compare 1.568 s from each.\nHR2.28 was retrieved by '+target.votes+' of 34 reference templates. Ten matches lack captions. The cutoff also accepted 15 of 480 displaced controls.\nOne family is a test of dependence. It cannot tell us who heard the call.'
    if(muted)status.evidence='Printed page '+v.printed+'   /   “'+v.text+'”\nHR2.28 has no machine caption. Clock distance ranks it seventh. Audio is excluded.'
    if(active){
      if(examine(x,z,dt,look,muted))return status
      if(muted||m===0||z>7.65){if(played)audio.stop();played=false;age=0;status.line=z>7.65?'Which recording has no words to search? Walk forward with W.':muted?'Audio removed for this investigation. X restores it.':'Captions alone leave 33 cuts tied. Step right to add the tape clocks.'}
      else if(audio.ready&&!played&&(age+=dt)>.38){
        const extract=(r,at,pan)=>({c:r,at,offset:r.offset,duration:v.span,pan})
        const cuts=m===1?[{c:target}]:m===2?[extract(origin,0,-.32),extract(target,1.95,.32)]:[extract(origin,0,0)]
        audio.cue('voice '+s,cuts)
        played=true
      }
      const current=audio.current
      if(current===origin.id)status.line=m===2?'Left   ·   HR1.15   ·   reference excerpt':'One possible family   ·   HR1.15 plays once for 34 candidates'
      else if(current===target.id)status.line=m===2?'Right   ·   HR2.28   ·   same excerpt? No machine caption.':'HR2.28   ·   uncaptioned cut, retrieved by its clock'
      else if(m===2&&played)status.line='Step right to group 34 candidates. Ten of them have no caption.'
      if(!muted&&z<=7.65)status.hint+='     /     W   isolate a trace'
      status.listening=current??null
    }
    return status
  }
  function inspect(ray){
    const surfaces=stack.mesh.visible?[bank,info.mesh,stack.mesh]:[bank,info.mesh]
    const hit=ray.intersectObjects(surfaces,false)[0]
    const row=hit?.object===bank&&rows[hit.instanceId]
    return row?{kind:'tape',row,distance:hit.distance}:null
  }
  return {reset,status,update,inspect}
}
