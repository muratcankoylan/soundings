import * as T from 'three'
import {screen,fade,label,amber,mint,clamp} from './stage.js'

// A study as a stage, for one moment shared with the companion. One line at a
// time, in letters that can be read from the passage. A blank answer is a
// rule, a tape is its own waveform, and whatever the visitor said is in mint.
const W=2340,H=520,small='Menlo,monospace',serif='Georgia,serif',ground='#091312'
const width=10.2,half=5.42
// A phone sees a narrow piece of the wall. There the board becomes a column.
const column=.56
const chars=lines=>Math.max(1,...lines.map(l=>l.text.length))
export const fit=(lines,room=2180,tall=300)=>
  Math.min(lines.length>1?112:138,Math.floor(tall/(lines.length*1.22)),Math.round(room/(chars(lines)*.475)))
// Break each line once, near its middle.
export function fold(lines){
  return lines.flatMap(l=>{
    const middle=l.text.length/2
    let at=-1
    for(let i=l.text.indexOf(' ');i>0;i=l.text.indexOf(' ',i+1))if(at<0||Math.abs(i-middle)<Math.abs(at-middle))at=i
    return at<0?[l]:[{...l,text:l.text.slice(0,at)},{...l,text:l.text.slice(at+1)}]
  })
}
export function place(x,z,span,part=1){
  const reach=Math.max(.6,(z-.5)*span*.47)
  const from=Math.max(-half,x-reach),to=Math.min(half,x+reach)
  const scale=clamp((to-from)/(2*half*part),.2,1),room=half-half*scale*part
  return [scale,clamp((from+to)/2,-room,room)]
}
export function board(g){
  const group=new T.Group()
  group.name='One line at a time'
  group.position.set(0,3.13,.5);group.visible=false;g.add(group)
  const face=screen(group,width,width*H/W,0,0,0,W,H,()=>{})
  const at=i=>[(i-2)*.86,-.8,.03]
  const bulbs=new T.InstancedMesh(new T.CircleGeometry(.135,30),new T.MeshBasicMaterial({color:'#ffffff'}),5)
  bulbs.frustumCulled=false;group.add(bulbs)
  const m=new T.Matrix4(),on=new T.Color('#ffd58e'),off=new T.Color('#2a2519'),tint=new T.Color()
  const halos=Array.from({length:5},(_,i)=>{
    bulbs.setMatrixAt(i,m.makeTranslation(...at(i)));bulbs.setColorAt(i,off)
    return fade(group,.98,.98,at(i)[0],at(i)[1],.02,0xffb45e,0)
  })
  const level=[0,0,0,0,0]
  let key='',part=1
  function paint({head='',lines=[],blank,calls=[],lamps,shown=1,silent,wave,played=0}){
    face.paint((c,w,h)=>{
      const across=w*part,room=across-90,tall=wave?part<1?182:112:lamps&&part<1?240:300
      c.fillStyle=ground;c.fillRect(0,0,w,h)
      label(c,head,w/2,60,42,amber,'center',room,small)
      const folded=part<1?fold(lines):lines
      const rows=fit(folded,room,tall)>fit(lines,room,tall)?folded:lines
      const size=Math.min(wave?92:138,fit(rows,room,tall)),centre=wave?344:lamps&&rows.length<2?200:232
      if(wave){
        // The tape itself. What has already sounded is lit.
        const long=across*.8,step=long/wave.length,high=part<1?116:172
        wave.forEach((a,i)=>{
          const loud=5+(a/255)**.8*high
          c.fillStyle=i/wave.length<played?'#ffc678':'#59482c'
          c.fillRect(w/2-long/2+i*step,(part<1?172:190)-loud/2,step*.62,loud)
        })
      }
      rows.forEach((l,i)=>{
        const y=centre+(i-(rows.length-1)/2)*size*1.22
        label(c,l.text,w/2,y,size,l.mine?mint:l.lit>=1?'#fff6e2':'#5d655f','center',room,serif)
        // A line that is being spoken comes out from the left.
        const out=clamp(shown*rows.length-i)
        if(out<1){c.fillStyle=ground;c.fillRect((w-across)/2+across*out,y-size*.61,across,size*1.22)}
      })
      if(blank){
        const rule=Math.min(1120,across*.84)
        c.fillStyle='#8f7446';c.fillRect(w/2-rule/2,centre+(rows.length?size*(rows.length*1.22-.22)/2:44),rule,5)
      }
      if(silent)label(c,'No words written down on this one just now',w/2,centre,62,'#7d8a83','center',room,serif)
      if(calls.length)label(c,calls,w/2,wave?466:lamps?322:430,52,mint,'center',room,small)
    })
  }
  return {group,update(state,dt,x,z,span){
    group.visible=!!state
    if(!state){key='';return}
    // Fill the part of the bay in front of the visitor, from any distance and
    // at either end, so no line runs out of sight.
    part=span<1.15||place(x,z,span)[0]<(part<1?.66:.58)?column:1
    const [scale,centre]=place(x,z,span,part)
    face.mesh.scale.x=part
    face.mesh.material.map.repeat.x=part;face.mesh.material.map.offset.x=(1-part)/2
    group.scale.set(scale,scale,1)
    group.position.x=centre
    group.position.y=3.13-(1-scale)*.42
    const next=JSON.stringify([part,state.head,state.lines,state.blank,state.calls,!!state.lamps,Math.floor((state.shown??1)*36),
      state.silent,!!state.wave,Math.floor((state.played??0)*98)])
    if(next!==key){key=next;paint(state)}
    bulbs.visible=!!state.lamps
    halos.forEach((halo,i)=>{
      halo.visible=bulbs.visible
      const to=state.lamps?.[i]??0
      level[i]+=(to-level[i])*(1-Math.exp(-dt/(to>level[i]?.05:.1)))
      halo.material.opacity=.5*level[i]
      bulbs.setColorAt(i,tint.copy(off).lerp(on,level[i]))
    })
    bulbs.instanceColor.needsUpdate=true
  }}
}
