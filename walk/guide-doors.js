import {rooms} from './guide-intent.js'

// Investigations is an open hall. Its three studies share one entrance.
export const galleryNames=Object.freeze({
  time:rooms.alarm,voice:rooms.tapes,photo:rooms.overlap,passage:'Investigations'
})
const {shadow,photographs,step,descent,alarm}=rooms
const {passage}=galleryNames
const back='FILM     /     RADIO     /     TRANSCRIPT'
const studies='←  MISSING VOICE     /     1202     /     PHOTOGRAPH  →'
const wings='←  FIRST STEP     /     DESCENT     /     PHOTOGRAPHS  →'

// World metres at the face of each enamel sign. The normal points into
// the reader’s room. Guide walking targets stay at floor level.
function sign(room,stop,detail,x,y,z,yaw,width){
  const name=stop==='alarm'?passage:rooms[stop]
  return Object.freeze({room,stop,name,detail,x,y,z,yaw,width,height:width*.63/4.04})
}
const half=Math.PI/2
export const doors=Object.freeze({
  doorPhotos:sign(shadow,'photographs','1,361 PRINTS     /     34 BAYS',7.76,3.55,3.6,-half,3.04),
  doorStep:sign(shadow,'step','52 DIALS     /     ONE MINUTE',-7.76,3.55,3.6,half,3.04),
  doorDescent:sign(shadow,'descent','98 TAPES     /     MISSION CONTROL',0,3.37,-6.35,0,2.56),
  // Keep the frame inside Shadow's receiver cabinets on both jambs.
  doorLab:sign(shadow,'alarm',studies,0,4.34,7.58,Math.PI,3.20),
  fromPhotos:sign(photographs,'shadow',back,8.33,3.61,3.6,half,3.04),
  fromStep:sign(step,'shadow',back,-9.65,3.20,3.6,-half,2.88),
  fromDescent:sign(descent,'shadow',back,0,3.84,-8.28,Math.PI,2.82),
  fromLab:sign(alarm,'shadow',wings,0,4.34,13.55,0,4.04),
  passageIn:sign(passage,'alarm',studies,0,3.68,13.18,Math.PI,2.96),
  passageOut:sign(passage,'shadow',wings,0,3.68,8,0,2.96)
})
