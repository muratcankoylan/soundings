// Day and night at Tranquility Base, for everybody who is not there: the door of the
// museum, the companion at home and the voice service. walk/moon/today.js knows them to
// the minute, but the Moon is not loaded with the museum. This is right to about an hour,
// and tests/guide-outside.test.js compares the two.

// Mission time in seconds. It began when the rocket left Florida, and the museum lets that
// clock run on.
export const START=Date.UTC(1969,6,16,13,32),LANDING=369940,LIFTOFF=447721
export const now=()=>(Date.now()-START)/1000,lately=t=>t>LIFTOFF+86400

// Degrees that the place has turned past its noon, for any day: the mean way of the
// Moon after Meeus, Astronomical Algorithms, and Cassini's laws. Less than nothing is
// morning, when the Sun stands in the east.
export function pastNoon(t){
  const d=(START+t*1000-Date.UTC(2000,0,1,12))/864e5,m=(357.5291+.98560028*d)*Math.PI/180
  return ((38.3165+23.473+13.17639648*d-280.4665-.98564736*d-1.915*Math.sin(m)-.02*Math.sin(2*m))%360+540)%360-180
}
// Degrees above the horizon. Over the whole stay it climbed steadily. For today this
// is right to two degrees at noon, and to a quarter of one near the horizon.
export const sunHeight=t=>lately(t)?90-Math.abs(pastNoon(t)):10.7+(t-LANDING)/(LIFTOFF-LANDING)*11
const TURN=12.190749   // degrees from one noon to the next, in a day of the Earth
// Its height in degrees when the last of it goes in the west and the first comes in the
// east. The upper edge counts, .27 above its middle. In the east the plain falls away, and
// in the west a ridge is near: see SKYLINE in walk/moon/frame.js.
export const SKYLINE={east:-.39,west:2.04}
const COMES=SKYLINE.east-.27,GOES=SKYLINE.west-.27
export const night=t=>sunHeight(t)<(pastNoon(t)<0?COMES:GOES)
const soon=n=>n<1?'in less than a day':n<1.5?'in about a day':'in about '+Math.round(n)+' days'
// How long until the Sun is at the skyline again.
export const sinks=t=>soon((90-GOES-pastNoon(t))/TURN),rises=t=>soon(((270+COMES-pastNoon(t))%360)/TURN)
// When the next of the two is, and when it begins to show. The place itself knows it to
// the minute, and this is right to about an hour.
export function dusk(){
  const t=now(),goes=!night(t),at=t+(goes?90-GOES-pastNoon(t):(270+COMES-pastNoon(t))%360)/TURN*86400
  return {goes,at,from:Math.max(t+60,at-(goes?8:.4)*3600)}
}
// What somebody at home hears about the day over there.
export const daylight=t=>(night(t)?'It’s night where Eagle stands, and the Sun comes up '+rises(t):'It’s day where Eagle stands, and the Sun goes down '+sinks(t))+'. From one noon to the next it takes 29 and a half days.'
// And what the door of the museum says about it, before anybody has gone in.
export const meanwhile=(t=now())=>`At this minute it is ${night(t)?'night':'day'} at Tranquility Base on the Moon. The Sun ${night(t)?'comes up there '+rises(t):'goes down there '+sinks(t)}.`
