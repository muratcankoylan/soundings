// The way to the Moon, for whoever does not know yet that the large photograph is a door.
// A button stands in every room, the same words stand on the photograph itself, and the
// page behind Escape has them as well.
import {pressed} from './asking.js'

const DOOR=[4.38,.95,-6.36],NEAR=3.6 // from there the photograph opens by itself
const lost='The Moon could not be loaded. Check the connection, and try once more. If that does not help, reload the museum.'

export function moonButton({T,el,camera,outside,out,tell,stand,running,enter,room,quiet=()=>false}){
  const open=el('moon-open'),pin=el('moon-pin'),page=el('moon'),p=new T.Vector3()
  const words=(node,text)=>{const s=node.querySelector('span');if(s.textContent!==text)s.textContent=text}
  const flag=(node,name,on)=>{if(node.classList.contains(name)!==on)node.classList.toggle(name,on)}
  // Lives until the visitor is out there. Behind the pause nobody goes anywhere, and it waits.
  let wanted=false,known=false
  function want(){
    if(outside.active||wanted)return false
    wanted=true;known=false
    if(!outside.ready)stand('The Moon is loading. You will be there in a moment.')
    Promise.resolve(outside.call(true)).catch(()=>{}).then(()=>{known=true})
    return true
  }
  const done=()=>{wanted=false;stand('')}
  open.onclick=pin.onclick=()=>{want();el('room').focus?.({preventScroll:true})}
  page.onclick=()=>{want();enter()}
  window.addEventListener('keydown',e=>{
    if(!running()||outside.active||e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.target?.closest?.('input,textarea,select,dialog')||!pressed(e,'m'))return
    e.preventDefault();want()
  })
  // Where the photograph hangs in the picture, or null.
  function place(){
    const d=Math.hypot(camera.position.x-DOOR[0],camera.position.z-DOOR[2])
    if(d<NEAR||outside.open>.05)return null
    p.set(...DOOR).applyMatrix4(camera.matrixWorldInverse);if(p.z>-.1)return null
    p.applyMatrix4(camera.projectionMatrix)
    return Math.abs(p.x)<.96&&Math.abs(p.y)<.9?[(p.x+1)/2*innerWidth,(1-p.y)/2*innerHeight]:null
  }
  return {want,get wanted(){return wanted},
    update(){
      if(wanted){
        if(outside.active)done()
        else if(outside.ready){if(out())done()}
        else if(known){done();tell(lost)}
      }
      const away=outside.active,first=!outside.trips
      open.hidden=away;page.hidden=away
      flag(open,'new',first);flag(open,'ready',first&&outside.ready)
      words(open,wanted&&!outside.ready?'Loading the Moon…':'Walk on the Moon')
      // Whoever has been through it knows the photograph.
      const at=!away&&first&&!wanted&&running()&&room()==='Shadow'&&!quiet()?place():null
      pin.hidden=!at
      if(!at)return
      const w=pin.offsetWidth/2+10,x=Math.round(Math.max(w,Math.min(innerWidth-w,at[0]))),y=Math.round(at[1])
      pin.style.transform=`translate(-50%,-50%) translate(${x}px,${y}px)`
    }
  }
}
