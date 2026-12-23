// Whoever rests their eyes on something out here reads what it is, and how that
// is known. Every part says so itself, in its 'spots'.
import {clamp} from './frame.js'

export const KINDS={photographed:'In the photographs',measured:'Measured',reconstructed:'Reconstructed'}
// The first part of a source, without addresses, for one line on the screen.
export function short(source='',most=84){
  // The stop after an address belongs to the sentence, and '.07' is a number.
  const text=source.replace(/\s*:?\s*https?:\/\/\S*?(?=[.,;]?(?:\s|$))/g,'').replace(/\s+([.,;])(?=\s|$)/g,'$1').replace(/[.,;](?=[.,;])/g,'').trim()
  if(text.length<=most)return text.replace(/[.,;:]$/,'')
  const cut=text.slice(0,most),end=Math.max(cut.lastIndexOf('. '),cut.lastIndexOf('; '))
  return (end>24?cut.slice(0,end):cut.slice(0,cut.lastIndexOf(' '))+' …').replace(/[.,;:]$/,'')
}
// What the eye at 'e' looks at along 'f', out of all spots that exist at 't'.
// Something small counts only from close by, and wins against the large thing
// it sits on.
export function gazed(spots,e,f,t){
  let best=null,least=1
  for(const s of spots){
    if(s.from!==undefined&&t<s.from||s.until!==undefined&&t>=s.until)continue
    const x=s.x-e.x,y=s.y-e.y,z=s.z-e.z,d=Math.hypot(x,y,z)
    if(d<.25||d>clamp(s.r*26,2.6,26))continue
    const c=(x*f.x+y*f.y+z*f.z)/d
    if(c<=0)continue
    // How far the eye passes from its middle, as a part of its size. Nobody
    // holds their eyes stiller than about a degree and a half.
    const miss=d*Math.sqrt(1-Math.min(1,c*c))/Math.max(s.r,d*.026)
    if(miss>=1)continue
    const score=miss*.6+clamp(s.r,0,1)*.4
    if(score<least){least=score;best=s}
  }
  return best
}
const REST=.55,AGAIN=25

export function createLabels({T,world,eye,words,record}){
  const forward=new T.Vector3(),told=new Map(),read=new Map(),seen=new Set()
  let on=null,rest=0,off=0,time=0,shown=null
  const all=function*(){for(const p of world.parts)if(p.spots)yield* p.spots}
  return {
    seen,get on(){return rest>REST?on:null},
    // 'free' is false while something else has the visitor's eyes.
    update(dt,clock,free=true){
      time+=dt
      eye.getWorldDirection(forward)
      const s=free?gazed(all(),eye.position,forward,clock):null
      if(s!==on){on=s;rest=0}
      else rest+=dt
      if(shown&&shown!==on){off+=dt;if(off>1.4){words.hush(1.5);shown=null}}else off=0
      // Not everybody reads as fast as the words go. They wait for the eyes that rest there.
      if(s&&shown===s&&time-told.get(s.id)<AGAIN)words.stay?.(1,1.5)
      if(!s||rest<REST)return
      // What has changed before the visitor's eyes, because they pushed it, is told at once.
      const line=typeof s.line==='function'?s.line():s.line,news=line&&read.has(s.id)&&line!==read.get(s.id)
      if(!news&&(shown===s||time-(told.get(s.id)??-99)<AGAIN))return
      // “Measured · Measured on” says it twice.
      const kind=KINDS[s.kind],from=short(s.source)
      if(!words.say({title:s.name,source:[from.startsWith(kind)?'':kind,from].filter(Boolean).join(' · '),line},1.5))return
      told.set(s.id,time);read.set(s.id,line);shown=s;off=0
      if(!seen.has(s.id)){seen.add(s.id);record('outside/label',s.id)}
    }
  }
}
