// The hours of the mission that have something to show, and which minutes of the radio
// the museum has from the time when the crew stood on the Moon. They are a selection. The
// tapes themselves are hours long.
import {time} from './frame.js'
import {clockOf,dateOf,tonight} from './today.js'

const at=(id,h,m,s,title,line)=>({id,t:time(h,m,s),title,line})
// The one hour before there is anything to walk on: see ride.js.
export const coming=at('coming',102,42,56,'Coming down','The last minutes of the landing, at Eagle’s window.')
export const hours=[
  at('landed',102,50,0,'Eagle has just landed','Nobody has opened the hatch. None of the crew’s footprints are here yet.'),
  at('step',109,23,31,'The first step','Neil Armstrong stands at the foot of the ladder. Listen.'),
  at('camera',109,57,24,'The camera is carried out','The television camera leaves the lander, as far as its cable goes.'),
  at('flag',110,10,1,'The flag','It is up. Houston is watching on television.'),
  at('ways',110,13,11,'Ways to walk','Buzz Aldrin tries out how to walk here, in front of the camera. Try it with him.'),
  at('washington',110,16,6,'A call from Washington','Both of them stand still in front of the camera.'),
  at('door',110,42,33,'The big photograph in Shadow','The picture on the museum’s wall is from this minute. The museum has no tape of it.'),
  at('instruments',110,55,38,'The instruments','A seismometer and a mirror for lasers are ready to be carried out to the south.'),
  at('wish',111,24,32,'One jump, please','The walk is nearly over. In Houston somebody has a wish.'),
  at('inside',111,37,28,'Back inside','The stones are up, and the hatch is about to close. The footprints stay.'),
  at('before',124,20,0,'Before liftoff','The Sun has climbed to twenty-two degrees. The shadows are half as long as on arrival.')
]
// The museum lets the clock that started with the rocket run on. This is what it says
// now, and whether it is day or night there.
const soon=s=>{const d=Math.round(s/86400);return d>1?'in '+d+' days':d?'in a day':'within hours'}
export const today={id:'now',get t(){return clockOf(Date.now())},title:'This very minute',get line(){
  const t=today.t,{day,sun,next,earth}=tonight(t),high=Math.round(sun)
  // So thin a rim of the Earth is lit only while it covers the Sun.
  return 'The museum lets the mission clock run on. This is Tranquility Base as it is now. '+(earth<4e-5?'The Earth stands before the Sun. ':'')+
    (!day?'It is night, and the Earth is the only lamp. The Sun comes up ':high>1?`The Sun stands ${high} degrees high and goes down `:'The Sun stands on the horizon and goes down ')+soon(next.seconds-t)+
    '. Nobody has stood here since the crew left, so you leave no footprints.'
}}
// The next time that the Sun goes there or comes back, as whoever opens the museum then
// will see it. A shadow needs hours for its way and the last of the Sun one, so eight
// hours pass in about a minute, and those round the event more slowly.
export function twilight(now=today.t){
  const {kind,seconds:at}=tonight(now).next,goes=kind==='sunset',hours=t=>(t-at)/3600*(goes?1:-1)
  return {kind,at,goes,from:Math.max(now+60,at-(goes?8:.4)*3600),until:at+(goes?.4:8)*3600,pace:t=>hours(t)>-1.2&&hours(t)<.4?230:620,
    when:dateOf(at).toLocaleString('en-GB',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'})}
}
export const evening={id:'twilight',get t(){return twilight().from},get title(){return twilight().goes?'The next sunset':'The next sunrise'},get line(){
  const {goes,when}=twilight()
  return goes?`On ${when} by your clock the Sun goes down here. This is how it will look. Its last eight hours pass in a minute.`:
    `On ${when} by your clock the Sun comes up here, after two weeks of night. This is how it will look. Eight hours pass in a minute.`
}}
// The day on Earth that belongs to a second of the mission.
export const dated=t=>dateOf(t).toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'})
// The minutes of radio that the museum has, as starts and ends in mission seconds.
export const kept=[[102,10,100],[109,6,20],[109,55,10],[110,10,10],[110,50,10],[111,18,10],[111,31,10],[112,17,10],[113,11,10],[114,27,10],[121,41,10],[122,24,10],[122,57,10],[123,14,10]]
  .map(([h,m,minutes])=>[time(h,m),time(h,m+minutes)])
// Where the crew can be heard in the hours that voices.js does not list, clearest
// first.
export const desks=['HR2.25','HR1.14','HR1.15']
