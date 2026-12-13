import {proximity} from '../walk/proximity.js'
import {balance} from '../walk/programme.js'

export const tracks=[
  {id:'Inclination',x:-2.88,hz:146.83},
  {id:'Terminator',x:0,hz:196},
  {id:'Precession',x:2.88,hz:220}
]
export const liveLine=-.43, holdLine=-1.40, duration=4.8, rate=24000

export const phrases=[
    [1,1.5,2,2.25,1.5,1],
    [2,1.5,1.2,1,1.25,1.5],
    [1,1.25,1.875,1.5,2,1.25]
]

// One phrase, three simultaneous voices. The chart and speaker read the same samples.
export function synth(track,take){
  const notes=phrases[take]
  const samples=new Float32Array(rate*duration)
  for(let j=0;j<notes.length;j++){
    const pitch=tracks[track].hz*notes[j]
    const start=Math.round((j*.68+(track===1?0:(track+1)*.065))*rate)
    for(let k=start;k<samples.length;k++){
      const t=(k-start)/rate,a=2*Math.PI*pitch*t
      const partials=Math.sin(a)+.38*Math.sin(a*2.004)+.13*Math.sin(a*4.71)
      samples[k]+=partials*(1-Math.exp(-t*90))*Math.exp(-t*(1.9+track*.27))*
        Math.min(1,(samples.length-k)/(.09*rate))
    }
  }
  return {samples,gain:balance(samples)}
}

// The audio clock advances in live mode only. Crossing a channel boundary
// switches voices without clearing either the phrase or its held instant.
export function score(){
  let position,channel=null,take=0,offset=0,started=0,mode='idle'
  const visit=proximity({
    nearest(_,held){
      if(position.z>liveLine+(held ? .18 : 0))return null
      const x=position.x
      const id=held&&Math.abs(x-tracks[held.id].x)<1.52?held.id:x< -1.44?0:x>1.44?2:1
      return {id}
    },
    arrive(hit){channel=hit.id},
    depart(){channel=null}
  })
  return function sample(p,dt,now){
    position=p
    const before=channel
    visit.update(dt,'gallery')
    const t=mode==='live'?Math.min(duration,offset+now-started):offset
    if(channel===null){
      if(before!==null)take=(take+1)%3
      offset=0;mode='idle'
      return {mode,t:0,take,channel,changed:before!==null}
    }
    const next=p.z<=holdLine+(mode==='held' ? .12 : 0)?'held':'live'
    const changed=next!==mode||channel!==before
    if(changed){
      offset=next==='held'?Math.min(t,duration-1):t
      mode=next;started=now
    }
    return {mode,t:changed?offset:t,take,channel,changed}
  }
}
