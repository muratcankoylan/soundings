import {rooms} from '../walk/guide-intent.js'
import {galleryNames} from '../walk/guide-doors.js'
import {landmarks} from '../walk/guide-map.js'
import {script} from '../walk/script.js'
import {deskNames} from '../walk/shuttle.js'
import {away,moonFacts} from './outside.js'

// Resolve a cut against the museum's own programme. A desk identifies a
// channel, never a particular speaker. Ignore titles supplied by clients.
const reviewed=new Map(script.map(cut=>[cut.id,cut]))
export function radioGuide(id,onAir){
  const match=typeof id==='string'&&/^radio-([12])-(\d{2})-\d{1,6}-\d{1,9}$/.exec(id)
  if(!match)return null
  const cut=reviewed.get(id)
  const desk=cut?.channel??deskNames.find(name=>name.startsWith('HR'+match[1]+'.'+match[2]+' '))
  if(!desk)return null
  return (onAir?'Room radio playing on ':'Last room broadcast on ')+desk+
    (cut?'. Programme note, not a quote: '+cut.line:'. Channel alone cannot identify the voice.')
}

const {shadow,photographs,descent,step,alarm,tapes,overlap}=rooms
const {passage}=galleryNames

// Keep routable destinations distinct from the subjects people can ask to see.
// The planner calls the clock room by its disambiguated schema name.
export const museumGuide=[
  'Soundings connects five spaces in Three.js. Blender baked the opening room’s light. Web Audio places voices around you. Keep tool names silent.',
  shadow+' (go_shadow) is the hub. Four doors lead to '+photographs+' (go_photographs, the embeddings gallery), '+descent+' (go_descent, Mission Control and 98 tapes), '+step+' (visit_52_dials_room, 52 clocks) and '+passage+'. For pictures of the first moonwalk use show_first_steps. Frame 5903 there opens onto the Moon (go_outside).',
  passage+' is one open hall. Entering from '+shadow+', '+tapes+' (go_tapes, Earth call) is to the left, '+alarm+' (go_alarm, 1202 timeline and entrance to the hall) straight ahead and '+overlap+' (go_overlap, comparison table) to the right.',
  'recordings lists six radio excerpts. Listen with hear_request for the crew asking about 1202 or hear_reply for Houston’s go, both from HR2.13. hear_earth plays the front-window call on HR1.15. hear_echo plays its possible relay on HR2.28, hear_step the first step, hear_columbia a line from the command module pilot. again replays the last cut. radio_on and radio_off control room radio. Only play on request.',
  'For the Mission Control film use play in '+shadow+'. hold freezes the picture and release restarts it. another visits another room. resume_walk continues a paused route.'
].join('\n')

// These are room facts, not a script or a claim that a particular object is
// visible. A current bearing or selected landmark supplies the close detail.
const roomNotes=new Map([
  [shadow,'The projector cycles through 96 shots from twelve reels. The radio runs on a separate clock. Two printed mentions of a shadow are 77 seconds apart. Aldrin’s visor portrait came hours later.'],
  [photographs,'There are 1,361 prints across 34 bays and the far wall. A word can bring prints into the aisle. DINOv2 compares images and SigLIP 2 searches by catalogue title. The opposite door across Shadow leads to the clocks.'],
  [step,'Each dial follows one channel during the same minute. Neighbours share sounds. The page above the red mission director dial repeats a timestamp, leaving the instant of Armstrong’s step uncertain. The exit faces Shadow.'],
  [descent,'Two rails hold the recordings of the Earth exchange. The photographs overhead stay fixed when the tape order changes. The transcript at the far end mentions Earth six seconds before “Program alarm.” Cross Shadow for the alarm timeline.'],
  [passage,'Each brass mark in the passage is a second on the printed transcript. Four long marks pick out the alarm number, its repeat, the request and the reply. Shadow and the timeline sit at opposite ends.'],
  [alarm,'On printed page 312 the crew asks for a reading and Houston answers five seconds later, 23 seconds after the first printed 1202. Let the visitor answer first, go or no go, and never mark it. If they ask directly, the printed reply is “We’re GO on that alarm.” This timeline lies between the tape and photograph studies. The brass time scale leads back to Shadow.'],
  [tapes,'A tape without a machine caption ranks eighth by sound. Six frequency bands aligned it with the Earth call. Six others tested the match. Follow the timeline in the middle of the hall to the passage back to Shadow.'],
  [overlap,'There is a scrap of gold at the right edge of frame 5930. Let the visitor guess and step to the right before you name it. It belongs to the lunar module in 5931. The table lines up 41 matched points on the ground. The alarm timeline stands between this table and the tape study.']
])
const studies=[alarm,tapes,overlap]

// Twelve gallery prints have a second mount over the tapes in The Descent.
// Use complete catalogue IDs so a number from another roll cannot inherit a face.
const printNotes=new Map([
  ['AS11-36-5291','The catalogue identifies Armstrong in the cabin.'],
  ['AS11-36-5393','The catalogue identifies Aldrin in the cabin.'],
  ['AS11-40-5903',landmarks.portrait.facts[1]],
  ['AS11-40-5930',landmarks.panorama.facts[0]],
  ['AS11-40-5931','This is the next exposure after 5930. '+landmarks.panorama.facts[1]],
  ['AS11-44-6674',landmarks.earthPrint.facts[0]]
])
for(const id of ['S69-39601','S69-39600','S69-39370','S69-39817','AS11-36-5396','AS11-37-5531',
  'AS11-44-6574','AS11-44-6565','AS11-37-5449','AS11-37-5454','AS11-40-5923','AS11-44-6642']){
  printNotes.set(id,landmarks['wall'+id.split('-').at(-1)].facts[0])
}

export function roomGuide(context){
  if(away(context))return moonFacts(context)
  const room=context?.room,about=roomNotes.get(room)
  if(!about)return ''
  if(room===photographs){
    const prints=context.frames?.length?context.frames:[context.sight?.frame]
    // A bay landmark describes an example in its middle column, which may
    // have nothing to do with what the visitor actually asked to see.
    if(prints[0]){
      const facts=prints.filter(id=>printNotes.has(id)).map(id=>id+' — '+printNotes.get(id))
      return [about,...facts].join('\n')
    }
  }
  // The three studies share sightlines. Don't carry an old point back through
  // a doorway or use any caller-provided text as an exhibit description.
  for(const key of [context.point,context.scene?.ahead]){
    if(typeof key!=='string'||!Object.hasOwn(landmarks,key))continue
    const place=landmarks[key]
    if(place.room===room||(studies.includes(room)&&studies.includes(place.room))){
      const heading=place.name[0].toUpperCase()+place.name.slice(1)
      return about+'\n'+heading+'. '+place.facts.join(' ')
    }
  }
  return about
}
