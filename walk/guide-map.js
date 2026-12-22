import {doors} from './guide-doors.js'
import {rooms} from './guide-intent.js'
// Metres in the shared scene, after the transforms in crossing.js and museum.js.
// Positions are points to look at. The corresponding stop is a safe place to
// walk to, often quite different (e.g. the centre of a photograph on a wall).
const {shadow,photographs:vault,step:clock,descent:bank,alarm,tapes,overlap:photo}=rooms
const passage=doors.doorLab.name
const hall=[alarm,tapes,photo]
const records=Object.create(null)
const areas=new Map()
function place(room,key,stop,name,x,y,z,...facts){
  records[key]=Object.freeze({room,name,stop,x,y,z,facts:Object.freeze(facts)})
  const area=hall.includes(room)?alarm:room
  if(!areas.has(area))areas.set(area,[])
  areas.get(area).push(key)
}

// Shadow. The desk cards and wall enlargements show different kinds of evidence.
place(shadow,'doorPhotos','photographs','the door to The Photographs',8,1.72,3.6,
  'That arch holds all 1,361 photographs. Each pair of strips is one bay. The Earth in the middle hangs at the far end of the aisle.',
  'Two frames used to hang on opposite walls. One shows a shadow, the next shows the lander. A patch of ground ties them together.')
place(shadow,'doorStep','step','the door to The First Step',-8,1.72,3.6,
  'Each ray above the door stands for one of the 52 dials inside. They follow the minute of Armstrong’s first step.',
  'The red dial is a good place to start. The paper above it gives the same time twice.')
place(shadow,'doorDescent','descent','the entrance to The Descent',0,1.8,-7.6,
  'The aisle runs between two rows of tapes under photographs from Houston and the spacecraft.',
  'There’s a picture of Earth at the far end. The crew talked about seeing it through the front window.')
place(shadow,'doorLab','alarm','the passage to Investigations',0,1.9,7.72,
  'Each floor mark in that passage is a second in the transcript of the 1202 alarm.',
  'At the far end you can compare a radio call, a computer alarm and a pair of photographs.')
place(shadow,'screen','shadow','the film screen',-4.35,2.24,-6.35,
  'The film runs on its own clock. The radio can keep going through a cut.',
  'The projector has 96 shots from twelve reels. There’s no verified mission time for every frame.')
place(shadow,'portrait','shadow','the portrait of Buzz Aldrin',4.38,2.858,-6.36,
  'The catalogue names the man facing us. Someone else is taking the picture. The magnifier goes where you look.',
  'Look in the visor. The astronaut taking the picture is in the reflection.',
  'That’s frame 5903. The crew discussed a shadow during descent, hours before this portrait.',
  'Look for a small white figure where the long shadow ends.')
place(shadow,'prints','shadow','the two contact prints',4.97,1.21,-1.72,
  'In frame 5903 the photographer turns up in a visor. In 5906 his shadow falls across the ground.',
  'Three frame numbers separate those two views of the photographer.')
place(shadow,'papers','shadow','the transcript stand',-4.37,1.19,-3.575,
  'The two pages mention a shadow 77 seconds apart.',
  'The printed words are clearer than the start of the first transmission.')
place(shadow,'projector','shadow','the 16 mm projector',-4.35,1.42,.15,
  'The reels feed the image on the screen. The voices come from separate radio tapes.',
  'You can hold a film frame here while you look around the room.')
place(shadow,'deck','shadow','the tape deck',2.36,1.1,1.61,
  'The word “shadow” comes through on the first tape. Its opening words are harder to make out.',
  'The second line in print is just two words, “Faint shadow.”')
place(shadow,'receiversEast','shadow','the descent receivers',4.47,1.95,7.63,
  'The cards above the speakers run in mission order.',
  'The transcript pages overhead let you check the words against the radio.')
place(shadow,'receiversWest','shadow','the surface receivers',-4.47,1.95,7.63,
  'The pictures overhead show the ladder, a boot print and an astronaut carrying instruments.',
  'Each photograph has its own exposure. The radio time below belongs to the recording.')

// Photographs. Each five-column bay has forty prints. The examples are
// the middle column's fourth or fifth print, following the serpentine hang.
const widths=[2.15,3.72,3.92,2.21,2.68,4.22,3.76,3.03,2.02,3.33,4.14,2.94,2.13,3.06,4.23,3.56,2.26,3.48]
const rail=(side,j)=>3.6+side*(widths[j]+(side>0?.43*Math.sin(j*1.75):0))
const examples=[
  '5886|an astronaut at work beside Eagle, behind the landing strut|The first two prints in this bay, 5930 and 5931, share 41 measured points.',
  '5955|rocks on the floor of a small crater|Step down one print to 5848. That’s the ground around Eagle.',
  '5963|an astronaut near the solar wind experiment|A different experiment is just above it. Frame 5952 shows a laser reflector with Eagle in the distance.',
  '5458|a rock casting a dark shadow below a ridge|The rocks are close to the horizon in 5457, one print below.',
  '5552|the flag and TV camera seen from Eagle|Try finding both objects again in 5555, just above it.',
  '5761|Eagle’s shadow through its own window|The same shape turns up in 5738 below it, 23 frames earlier.',
  '5828|a flag beside the lander’s shadow|The flag is a useful marker. Look for it again in 5822, one print above.',
  '5762|the shape of Eagle’s shadow on the ground|The previous frame hangs two bays away, in bay 6. Both views came through Eagle’s window.',
  '5508|a glimpse of Earth past the lunar module|The picture above it, 5539, brings the lander’s thrusters into close view.',
  '5396|a crew member working on the outward flight|That photograph hangs above the tapes in The Descent too. The catalogue leaves the crew member unnamed.',
  '5352|Africa and the Mediterranean|Follow the coastline into 5353, one print above it.',
  '5322|Earth on the way to the Moon|The large Earth print at the far end comes from the flight home.',
  '5407|a slanting view of the cratered surface|The telephoto lens in 5422, one print up, gives you a closer look at the craters.',
  '6498|a view west across the far side|The next exposure hangs just below it. The catalogue places 6499 north of Chaplygin.',
  '5999|the view looking west from lunar orbit|Look one print up for 6005. The catalogue places that view around Saenger and Saha.',
  '6011|the Moon around Babcock and Purkyne|The view below it faces west too. Those frames are 31 exposures apart.',
  '6132|the far side looking south|One print up takes you one frame back, to 6131.',
  '6077|the westward view from lunar orbit|Frame 6075 hangs above it. Two exposures apart, both facing west.',
  '6219|the lunar surface seen from Columbia|Look below it at 5599. That telephoto shot came from a different film magazine.',
  '6343|unnamed craters north of Vening Meinesz|The print above, 6347, is four frames later and carries the same description.',
  '6389|the view north across the lunar terrain|The frame below is the previous exposure. The catalogue places both near Krasovskij.',
  '6346|a view north of Vening Meinesz|In 6254 just above, the viewing area shifts west of the same crater.',
  '6234|the area around Censorinus|Frame 6244, one print below, is another view from Columbia ten frames later.',
  '6350|the terrain toward Erro and Saenger|Look above it for 6296. Bright rays spread from a small crater near Mare Smythii.',
  '6620|the Sea of Tranquility from orbit|In the next exposure, 6621, Eagle’s ascent stage comes into view.',
  '5602|a telephoto view of the Moon|The catalogue puts this near Messier A. The next frame moves on to Messier D.',
  '6264|the surface seen from Columbia|The label places this view around Becvar. One print down takes you south of Green.',
  '6613|craters and the distant horizon|Trace that horizon in 6608, directly above. Five frames separate those views.',
  '6585|Eagle against dark space before descent|Frame 6584 hangs just below. It’s the previous exposure of Eagle.',
  '5440|Earth beyond the Moon seen from Eagle|The next exposure hangs just above. Look for Earth again in 5441.',
  '5679|a view on the way back from the Moon|Frame 5678, directly below, comes from the same magazine on the return flight.',
  '5694|the return flight to Earth|Look just above it for 5699. Both come from magazine 38.',
  '6678|light and shadow on Earth|Compare that light with the large Earth print at the end of the gallery, four frames earlier.',
  '6667|the Moon getting smaller on the journey home|One frame later, in 6668, the subject changes from the Moon to Earth.'
]
examples.forEach((entry,i)=>{
  const [frame,detail,followup]=entry.split('|'),j=i%17,side=i<17?-1:1
  const a=rail(side,j),b=rail(side,j+1),scale=side*.036/Math.hypot(2.6,b-a)
  place(vault,'bay'+(i+1),'photographs','bay '+(i+1),10.4+j*2.6+scale*(b-a),j%2?1.85:2.30,(a+b)/2-scale*2.6,
    'In the middle column, frame '+frame+' shows '+detail+'.',followup)
})
place(vault,'earthPrint','photographs','the large Earth print',55.43,4.24,3.6,
  'Frame 6674 shows Earth on the way home.',
  'Search by its title and you can end up looking at Earth on the way out. The catalogue tells the journeys apart.')
place(vault,'fromPhotos','shadow','the doorway back to Shadow',8,1.6,3.6,
  'Through that door the central aisle leads straight across Shadow to The First Step.',
  'The same photographs can turn up elsewhere. Look for Aldrin’s visor in the opening room.')

// The dial order is acoustic. Preserve positions for empty channels too.
const dials=[
  '1.01 IRIG B','1.02 Flight ops director','1.06 Assistant flight director','1.26 TIC',
  '1.15 CAPCOM R','1.21 GUIDO L','1.16 INCO','2.24 MOCR dynamics','2.28 LM EECOM',
  '2.27 LM GNC','1.30 Voice annotation','1.28 Track L','2.26 GOSS 4','1.27 CCATS TM',
  '1.23 Load control','1.08 Flight director R','1.09 Flight plans','1.07 Flight director L',
  '2.18 Booster C','1.18 GNC','1.22 GUIDO R','1.19 RETRO','1.20 FIDO','2.17 Booster L',
  '1.03 Mission director','2.13 Comm controller','2.12 Comm tech','2.29 Experiment activities',
  '1.29 Track R','1.25 CCATS CMD','2.23 ALSEP EAO 2','2.03 Assistant recovery coordinator',
  '1.24 RTC','1.05 Ops and pro','2.19 Booster R','2.16 SPAN','1.14 CAPCOM L','1.17 EECOM',
  '2.15 Computer support','2.14 Space environment','1.13 Surgeon R','1.11 Network controller R',
  '2.02 Recovery coordinator','1.12 Surgeon L','2.04 Recovery status','2.30 Voice annotation',
  '2.25 GOSS conference','2.22 GOSS 2','2.21 AFD conference','2.20 Flight director loop',
  '2.05 Recovery evaluator','2.01 IRIG B'
]
// firststep.json, channel.clips.length, including the cuts spanning the minute boundary.
const counts=[0,11,7,9,12,17,7,15,10,13,6,15,13,18,18,12,20,14,20,15,17,15,17,19,15,17,
  18,18,18,14,14,14,18,13,16,16,19,11,17,14,20,21,15,22,13,0,5,5,0,0,0,0]
dials.forEach((label,i)=>{
  const a=(i-24)*2*Math.PI/52
  const steps=Math.min(Math.abs(i-24),52-Math.abs(i-24))
  place(clock,'dial'+i,'step',i===24?'the red dial':'the '+label.slice(5)+' dial',
    -17.6+4.8*Math.cos(a),1.42,3.6-4.8*Math.sin(a),
    i===24?'That red face marks HR1.03, the mission director’s channel. Look for the printed line above it.':
    'The plate reads HR'+label+'. '+(counts[i]?'There are '+counts[i]+' audio segments from this channel in the minute of the first step.':'There’s no sample for this minute.'),
    i===24?'The page gives the same timestamp twice. The exact instant of the step is still uncertain.':
    i===50?'The red dial is exactly halfway around the drum from here, 26 places in either direction.':
    'The number above the dial puts it '+steps+(steps===1?' place':' places')+' from the red dial. Their order follows shared sounds.')
})
place(clock,'fromStep','shadow','the exit to Shadow',-8,1.6,3.6,
  'Across Shadow, the photographs are through the opposite door.',
  'The round instrument faces this opening with its red dial.')

// The Descent. The wall prints stay fixed when the tape order changes.
place(bank,'fromDescent','shadow','the doorway to Shadow',0,1.65,-8,
  'That opening leads back to the projector and the portrait.',
  'Keep going straight through Shadow to reach the 1202 timeline.')
place(bank,'horizon','descent','Earth above the Moon',0,3.362,-34.6,
  'Earth is just above the lunar horizon near Mare Smythii.',
  'This photograph comes from orbit before separation. The remark about seeing Earth came later.')
const plates=[
  ['39601','the flight controllers','The headsets and consoles are in Houston during the descent.','A headset in a photograph can’t tell us which channels that person heard.'],
  ['39600','the Apollo 12 observers','Those are Apollo 12 astronauts watching Apollo 11 land from Houston.','The catalogue ties the picture to the landing. The precise exposure time is unknown.'],
  ['39370','the flight director','Clifford Charlesworth is at Mission Control during launch.','This view of Houston comes from launch day, several days before the landing.'],
  ['39817','the control room display','The controllers face the wall display while the astronauts work on the Moon.','You can find this same view in the photograph gallery.'],
  ['5396','the cabin photograph','A crew member is working on the outward flight. The catalogue leaves the name open.','Look for that same cabin picture in bay 10 of The Photographs.'],
  ['5531','the view inside Eagle','The crew are inside Eagle at Tranquility Base.','The catalogue gives the setting. The precise exposure time is unknown.'],
  ['6574','Eagle against dark space','Eagle has separated from Columbia. The landing is still ahead.','Look for the shape of the lander against the black sky.'],
  ['6565','the landing pads','Those are Eagle’s landing pads after separation.','The photograph shows the feet of the lander before they touched the surface.'],
  ['5449','the view through Eagle’s window','A thruster sticks out over the ground below the left window.','The view is from roughly an hour and a half after touchdown.'],
  ['5454','Eagle’s shadow','The crew saw this shadow through the window after landing.','The calls about a shadow in the opening room came during descent.'],
  ['5923','Earth behind the lander','Look past the lunar module for Earth in the sky.','This is a view from the surface during the moonwalk.'],
  ['6642','the rendezvous photograph','Eagle is returning to Columbia with Earth beyond the lunar horizon.','The lander has already left the Moon here.']
]
plates.forEach(([frame,name,...facts],i)=>{
  const key='wall'+frame
  place(bank,key,['39601','39817','5396'].includes(frame)?key:'descent',name,
    i<6?-4.73:4.73,3.385,-13.032-3.35*(i%6),...facts)
})
for(const side of [-1,1]){
  for(let i=0;i<5;i++){
    place(bank,(side<0?'west':'east')+'Tapes'+i,'descent','the row of tape sleeves',
      side*1.736,1.32,-12.816-3.99*i,
      'Ninety-eight recordings hang on these two rails. Walk along them and one sentence about Earth comes with you.',
      'Thirty-four tapes sound like that sentence. For ten of them the machine wrote no words at all.')
  }
}
place(bank,'directory','descent','the tape directory',-1.296,1.16,-9.774,
  'Stand close and look at the cabinet. The whole room sorts itself again, by sound or by the machine’s words.',
  'Sort by words and the tapes without any drop past the middle, all tied.')
place(bank,'directoryReturn','descent','the second tape directory',1.42,1.16,-31.39,
  'This cabinet sorts the same tapes as the one by the door.',
  'The green lamp marks HR2.28. It has no caption. By words it ties with dozens of others, and by sound it comes eighth.')
// Aim above the speaker, so the printed line and the photograph of Earth are both in view.
place(bank,'alarmMonitor','descent','the program alarm monitor',0,1.92,-32.42,
  'This plays one uncut stretch of tape, from the remark about Earth to the 1202. The printed page gives the first part six seconds.',
  'Four seconds later comes the number, 1202. The timeline in Investigations follows the rest of the call.')
place(bank,'easel','descent','the Earth call transcript',-1.12,1.342,-32.74,
  'Look down the page and the magnifier goes where you look. The line about Earth is near the bottom.',
  'It’s on printed page 311, which is page 313 in the scan.')

// The two rulers flank the same passage. Beyond it all three studies
// share an open sightline even when the nearest study changes.
place(passage,'passageIn','alarm','the entrance to Investigations',0,1.78,13.52,
  'The middle display picks up the printed exchange about the alarm.',
  'One side study follows a missing caption. The other follows a pair of overlapping pictures.')
place(passage,'passageOut','shadow','the way back to Shadow',0,1.78,7.26,
  'The two lines of receivers flank this opening into Shadow.',
  'The projection screen and the portrait are on the far side of the room.')
for(const side of [-1,1]){
  place(passage,side<0?'westRuler':'eastRuler','alarm','the brass time scale',side*1.527,1.465,10.585,
    'Every mark is one printed second. The four long marks pick out the alarm number, its repeat, the request and the reply.',
    'From the first “1202” to Houston’s answer you can walk 23 seconds in just over four metres.')
}
place(alarm,'timeline','alarm','the 1202 timeline',0,3.13,24.12,
  'The crew asked for a reading. On the page, Houston’s answer comes five seconds later.',
  'Start at the first printed “1202” instead and the same reply is 23 seconds away.')
place(tapes,'waveforms','tapes','The missing voice',13,2.85,24.25,
  'One of the recordings carries no machine caption. Its sound puts it close to the Earth call.',
  'The search used six frequency bands to line up the tapes. Six more tested the alignment.')
place(photo,'panorama','overlap','Beyond the photograph',-13,2.85,24.15,
  'At the right edge of frame 5930 there’s a scrap of gold. Step to the right to see what it belongs to.',
  'Forty-one matching points let the two views line up.')
place(alarm,'fromLab','shadow','the passage back to Shadow',0,1.78,13.52,
  'The numbers along this passage follow the crew’s alarm call.',
  'Each brass mark is a second on the printed clock.')
place(tapes,'returnPages','tapes','the enlarged transcript pages',12.16,2.55,13.472,
  'These are air-to-ground transcript pages. Scan 314, printed as page 312, carries the first alarm exchange.',
  'Two more of those pages appear on the reading stand in Shadow.')
place(photo,'returnPrints','overlap','the surface photographs',-12.16,2.55,13.472,
  'Look for the boot print and the astronaut on the ladder. They’re separate exposures.',
  'The portrait of Aldrin also hangs beside the projector screen in Shadow.')
place(tapes,'voiceEnd','tapes','the end wall beside The missing voice',19.51,2,18.5,
  'That’s the end of this gallery. The tape comparison wraps up here with a recording that has no caption.',
  'The alarm timeline sits between this study and the photograph comparison at the other end.')
place(photo,'photoEnd','overlap','the end wall beside Beyond the photograph',-19.51,2,18.5,
  'That’s the end of the gallery. Beside it, the contact sheet lets you look up another photograph.',
  'The alarm timeline sits between the photograph study and the tape comparison at the other end.')
export const landmarks=Object.freeze(records)

// Names a visitor would use for something they can point at.
export const aliases=Object.freeze({
  portrait:'portrait',visor:'portrait','big photograph':'portrait','contact prints':'prints','two prints':'prints',
  transcript:'papers','transcript stand':'papers','reading stand':'papers',pages:'papers',
  screen:'screen','film screen':'screen',projector:'projector',
  'tape deck':'deck',deck:'deck',receivers:'receiversEast',receiver:'receiversEast',
  'red dial':'dial24','alarm monitor':'alarmMonitor',monitor:'alarmMonitor',
  'tape directory':'directory',directory:'directory','big earth':'earthPrint','large earth':'earthPrint','earth print':'earthPrint'
})

// Disallow sightlines across the drum and through the folded gallery walls.
// A radius touching the front of a dial is normal to its face. Between bay
// joints each gallery wall is straight, so only the intervening joints matter.
function clear(x,z,p){
  // The end walls only help when the visitor is in the outer studies.
  if(Math.abs(p.x)===19.51&&Math.abs(x-p.x)>12)return false
  if(p.room===clock){
    const dx=p.x-x,dz=p.z-z
    const t=Math.max(0,Math.min(1,-((x+17.6)*dx+(z-3.6)*dz)/(dx*dx+dz*dz)))
    return Math.hypot(x+17.6+t*dx,z-3.6+t*dz)>=4.8-1e-8
  }
  if(p.room===vault){
    for(let j=0;j<widths.length;j++){
      const joint=9.1+j*2.6
      if(joint<=Math.min(x,p.x)||joint>=Math.max(x,p.x))continue
      const at=z+(p.z-z)*(joint-x)/(p.x-x)
      if(at<rail(-1,j)||at>rail(1,j))return false
    }
  }
  return true
}

// A lintel is above its walking target. Read the sign only where the
// centre ray meets its face, keeping side bearings at eye level.
export function facingSign(key,{x,y=1.64,z,yaw,pitch=0}){
  const sign=doors[key]
  if(!sign)return false
  const normalX=Math.sin(sign.yaw),normalZ=Math.cos(sign.yaw)
  const dx=x-sign.x,dz=z-sign.z,front=dx*normalX+dz*normalZ
  const angle=yaw-sign.yaw,cos=Math.cos(angle)
  if(front<=0||cos<=0)return false
  const across=dx*normalZ-dz*normalX-front*Math.tan(angle)
  const up=y+front*Math.tan(pitch)/cos-sign.y
  return Math.abs(across)<=sign.width/2&&Math.abs(up)<=sign.height/2
}

// This is asked for every frame, so what it needs on the way is kept.
const scores={left:0,right:0,ahead:0,behind:0},eye={x:0,y:0,z:0,yaw:0,pitch:0}
// Compass sectors relative to the visitor, not a claim of pixel visibility.
// In Three's Y-up frame positive yaw turns towards -X. Pitch only changes
// what we're looking at, so looking down leaves both side bearings stable.
export function survey({x,y=1.64,z,yaw,pitch=0,room}={}){
  const result={left:null,right:null,ahead:null,behind:null}
  const candidates=areas.get(hall.includes(room)?alarm:room)
  if(!candidates||![x,y,z,yaw,pitch].every(Number.isFinite))return result
  const s=Math.sin(yaw),c=Math.cos(yaw)
  scores.left=scores.right=scores.ahead=scores.behind=Infinity
  eye.x=x;eye.y=y;eye.z=z;eye.yaw=yaw;eye.pitch=pitch
  for(const key of candidates){
    const p=landmarks[key],dx=p.x-x,dz=p.z-z,d=Math.hypot(dx,dz)
    if(d<.08||!clear(x,z,p))continue
    if(facingSign(key,eye)){
      scores.ahead=-Infinity
      result.ahead=key
      continue
    }
    const right=c*dx-s*dz,forward=-s*dx-c*dz
    const lateral=Math.abs(right),axial=Math.abs(forward)
    const side=lateral>axial?(right>0?'right':'left'):(forward>0?'ahead':'behind')
    const offset=Math.atan2(Math.min(lateral,axial),Math.max(lateral,axial))
    const elevation=Math.atan2(p.y-y,d)
    // The bearing matters most. For similar angles prefer nearby exhibits,
    // side exits in the hub, and the main studies over the return-wall prints.
    let score=offset+.56*Math.abs(elevation-(side==='ahead'?pitch:0))+.04*Math.log1p(d)
    if(side!=='ahead'&&key.startsWith('door'))score-=.18
    if(side!=='ahead'&&key.startsWith('return'))score+=.26
    if(side!=='ahead'&&hall.includes(room)&&d>18)score+=.3
    if(key==='alarmMonitor'&&d>7)score+=.2
    if(score<scores[side]){
      scores[side]=score
      result[side]=key
    }
  }
  return result
}
