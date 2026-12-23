import {landmarks} from '../walk/guide-map.js'
import {rooms} from '../walk/guide-intent.js'

// A thread is a link between two pieces of evidence. The speaker chooses
// the words. Only a visitor turn can turn a suggestion into a tool call.
const links={
  visor:['portrait','a close look at the photographer in the visor','search_helmet reflection astronaut'],
  ladder:['returnPrints','the ladder, boot print and boot together in The Photographs','show_first_steps'],
  clock:['dial24','the red dial and the repeated timestamp in The First Step','go_step'],
  ground:['doorDescent','photographs of the people at the consoles in Houston','show_controllers'],
  alarm:['timeline','the 1202 decision in Investigations','go_alarm'],
  voice:['waveforms','the recording that a caption search misses in The missing voice','go_tapes'],
  pair:['panorama','the overlapping photographs on the table in Beyond the photograph','go_overlap'],
  crew:['doorPhotos','pictures from inside the spacecraft','show_crew']
}
const first={
  [rooms.shadow]:'visor',[rooms.photographs]:'pair',[rooms.step]:'ladder',
  [rooms.descent]:'alarm',[rooms.alarm]:'ground',[rooms.tapes]:'crew',
  [rooms.overlap]:'visor',Investigations:'alarm'
}
const after={
  show_first_steps:'clock',show_ladder:'clock',show_footprint:'clock',go_step:'ladder',
  show_controllers:'alarm',show_houston:'alarm',team:'alarm',show_crew:'ground',
  go_descent:'alarm',go_alarm:'voice',request:'ground',reply:'ground',
  show_visor:'ladder','search_helmet reflection astronaut':'ladder',show_related:'pair',
  show_next:'pair',show_earth:'voice',show_earthrise:'voice',go_tapes:'crew',go_overlap:'visor'
}

export function trail(room,action,visited,{explore=true}={}){
  // Nothing in the museum is worth an offer to somebody on the Moon.
  if(!first[room])return null
  const start=after[action]??first[room]
  const options=explore?[start,first[room],...Object.keys(links)]:[after[action]]
  const key=options.find(k=>k&&
    !visited.has(k)&&rooms[links[k][2].replace(/^go_/,'')]!==room)
  if(!key)return null
  const [id,idea,choice]=links[key]
  return {key,idea,choice,facts:landmarks[id].facts}
}
