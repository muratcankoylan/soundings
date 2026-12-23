// The signs over the way into each bay. They say only what the catalogue says about
// the prints that hang there: the film magazine most of them were exposed on, and
// the hours of the mission between which that was. The catalogue dates events, never
// a shutter. Where an event took days, nobody knows the hour, and the sign says so.
import {evidence} from './mission.js'

// In metres. They hang so high that no one ever has a sign before a print, or before
// the number on the cornice.
export const SIGN={width:.80,height:.65,letter:.21,bottom:4.11,off:.16}

// The hours that hold every event a list of prints belongs to.
export function hours(rows){
  let lo=Infinity,hi=0
  for(const {id} of rows){
    const [from,to]=evidence({},id).event
    lo=Math.min(lo,from);hi=Math.max(hi,to)
  }
  const from=Math.floor(lo/3600),to=Math.ceil(hi/3600)
  return {from,to,hours:to-from>4?'SOMETIME IN HOURS':'MISSION HOURS'}
}
export function bays(rows){
  const signs=[]
  for(let k=0;k<1360;k+=40){
    const films=new Map()
    for(const row of rows.slice(k,k+40)){
      const film=/Magazine (\S+ \S+)/.exec(row.note)?.[1]
      if(film)films.set(film,[...films.get(film)??[],row])
    }
    const [[film,most],...others]=[...films].sort((a,b)=>b[1].length-a[1].length)
    signs.push({place:'BAY '+String(k/40+1).padStart(2,'0'),film,count:most.length,...hours(most),also:others.map(([name])=>name)})
  }
  return signs
}

// Letters of a given height, whatever typeface this computer has. To measure them takes
// longer than to paint them, so every height is measured once.
const FACE='px Menlo,Consolas,monospace',cut=new Map()
function face(c,tall){
  if(!cut.has(tall)){
    c.font='bold 100'+FACE
    cut.set(tall,'bold '+(tall*100/(c.measureText('H').actualBoundingBoxAscent||73)).toFixed(2)+FACE)
  }
  return cut.get(tall)
}
export function letter(c,sign,x,y,w,h){
  const metre=w/SIGN.width
  const set=(text,tall,left,line,width,colour)=>{
    c.font=face(c,tall*metre);c.fillStyle=colour
    c.fillText(text,x+left*metre,y+line*metre,width*metre)
  }
  // The film and the hours are the message. The rest steps back.
  const small='#bda782'
  c.fillStyle='#2a1d15';c.fillRect(x,y,w,h)
  c.textAlign='left'
  set(sign.place,.045,.05,.092,.32,small)
  c.textAlign='right';set('MAGAZINE',.045,SIGN.width-.05,.092,.34,small);c.textAlign='left'
  set(sign.film,SIGN.letter,.05,.336,SIGN.width-.10,'#ffd690')
  set(sign.hours,.048,.05,.417,SIGN.width-.10,'#d3bd95')
  set(sign.from+'–'+sign.to,.090,.05,.530,SIGN.width-.10,'#fff1cc')
  if(sign.also.length)set('ALSO '+sign.also.join(' · '),.038,.05,.605,SIGN.width-.10,small)
}
