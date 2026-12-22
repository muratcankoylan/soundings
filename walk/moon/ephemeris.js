// Where the Sun and the Earth stood over the landing site, from a little before
// the landing until after the departure. The curves were fitted to a full
// calculation with the Moon's own wobble included, and agree with a second,
// independent one to five thousandths of a degree. The rest of the time comes from
// today.js, which is off by a fiftieth of a degree where the two meet.
import {sky as later} from './today.js'

export const FIRST=102.5*3600,LAST=124.5*3600
// Each quantity is a short polynomial over that time, running from -1 to 1.
const curves={
  sunAzimuth:[88.850824,.04224007,-.005180965],sunElevation:[16.171843,5.602451],sunWidth:[.52482758,-.00010442807],
  azimuth:[273.42841,1.2396183,-.020251956],elevation:[59.019647,-.18106252,.031275246],width:[1.8950254,.011354965],
  km:[385735.08,-2312.8785,-53.461138,2.8148856],phase:[75.137774,5.4632206,.034683799],
  limb:[4.5456856,.94671143,-.074617531],north:[71.106247,1.4603938,.081123599],
  longitude:[-212.70203,-160.17589,.061797384,.0051971127],latitude:[-7.0327717,-2.7547872,.013620015,.0039484473],
  noon:[-283.91644,-164.99423],season:[20.497883,-.08825696]
}
const wrap=d=>((d+180)%360+360)%360-180
// Bearings are clockwise from north, all angles in degrees. 'limb' and 'north'
// turn clockwise from straight up on the Earth's disc, as the visitor sees it.
export function sky(seconds){
  if(seconds<FIRST||seconds>LAST)return later(seconds)
  const t=(2*seconds-FIRST-LAST)/(LAST-FIRST),v={}
  for(const k in curves)v[k]=curves[k].reduceRight((sum,c)=>sum*t+c,0)
  return {
    time:seconds,
    sun:{azimuth:v.sunAzimuth,elevation:v.sunElevation,width:v.sunWidth},
    earth:{
      azimuth:v.azimuth,elevation:v.elevation,width:v.width,km:v.km,
      lit:(1+Math.cos(v.phase*Math.PI/180))/2,limb:v.limb,north:v.north,
      // The place on the Earth that faces the visitor, and the one below the Sun.
      longitude:wrap(v.longitude),latitude:v.latitude,noon:wrap(v.noon),season:v.season
    }
  }
}
// When the Sun stood at this height, in seconds of ground elapsed time.
export function sunTime(elevation){
  const [a,b]=curves.sunElevation,t=(elevation-a)/b
  return Math.min(LAST,Math.max(FIRST,(t*(LAST-FIRST)+FIRST+LAST)/2))
}
