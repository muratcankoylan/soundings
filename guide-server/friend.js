import {landmarks} from '../walk/guide-map.js'
import {rooms} from '../walk/guide-intent.js'
import {list} from '../walk/friend-walk.js'
import {tidy} from '../walk/friend-talk.js'
import {lines} from '../walk/friend-lines.js'
import {cues,quoted,reviewed} from '../walk/friend-voice.js'

// How a reviewed line reaches the voice. A line that rests on the archive is
// said as written. The companion may put its own small talk in its own words.
export function phrase(line,{asks=false}={}){
  const how=line.source==='host'?
    'Your own thought, now. Say it once in your own warm words, about this short. Keep the meaning and add no facts.':
    'Now, word for word. Say exactly this once and add nothing before or after it.'
  return [how,line.sure===false?'You are not sure of this one, so sound unsure.':'',
    asks?'It is your question to them. Ask it, then wait.':'','\n'+line.text].filter(Boolean).join(' ')
}
// A reply comes back from the page as text. Most replies are reviewed lines.
const written=new Map(Object.values(lines).map(line=>[line.text,line]))
// The rest are facts the page has put together, such as what they are looking at.
// Words of 1969 stay in writing. Their own voices are on the tapes.
export const spoken=text=>quoted(text)?'The page has written the answer, because words of 1969 stand in it. Say nothing.':
  phrase(written.get(text)??{text,source:'page'})
// An answer from the Moon or from a walk may hold some of them beside words of the museum.
export const unquoted=text=>quoted(text)?'Leave out what the crew or Mission Control said, where it stands in quotation marks. The page shows it in writing. ':''

const names=ids=>list(ids.map(id=>landmarks[id].name))
// One quiet note from the ids of a shared walk. For referring back, never for reciting.
export function memories(walk){
  if(!walk)return ''
  const {rooms:been=[],heard=[],seen=[],said=[],longest}=walk,notes=[]
  if(been.length)notes.push('You have walked together through '+list(been.map(key=>rooms[key]))+'.')
  if(seen.length)notes.push('You stood together at '+names(seen)+'.')
  if(longest)notes.push('They stayed longest with '+landmarks[longest].name+'.')
  if(heard.length)notes.push('You listened together to '+list(heard.map(key=>cues[key]))+'.')
  const lines=said.slice(-6).map(id=>reviewed(id).text)
  if(lines.length)notes.push('You have already told them this, so do not say it again. '+lines.join(' '))
  return notes.length?'Your walk so far. Refer back to it when it fits. Never recite it. '+notes.join(' '):''
}
// What is new since the last list. Earlier entries are already in the conversation.
export function added(before,next){
  const fresh=key=>next[key].filter(id=>!before?.[key]?.includes(id))
  const out={rooms:[],heard:fresh('heard'),seen:fresh('seen'),said:fresh('said')}
  if(next.longest&&next.longest!==before?.longest)out.longest=next.longest
  return out
}
// For the planner, which sees names and never ids it could mistake for actions.
export const remembered=walk=>walk?{rooms:walk.rooms.map(key=>rooms[key]),stoodAt:walk.seen.map(id=>landmarks[id].name),
  heard:walk.heard.map(key=>cues[key]),...(walk.longest?{longest:landmarks[walk.longest].name}:{})}:undefined

export const winding='Your voice has less than a minute left. Start no new subject, walk or offer. Answer briefly if they speak. Say nothing about the time until you are asked to say goodbye.'
export function goodbye(walk,out=false){
  if(out)return 'Say goodbye now, once, over the radio. One or two short sentences. Tell them your voice stops soon, that they can stay out there as long as they like, and that you still answer when they type. No question and no new subject.'
  const {longest,behind}=walk??{}
  return ['Say goodbye now, once'+(walk?', as the friend who walked with them':'')+'. One or two short sentences.',
    // Without a walk there is no lamp beside them either.
    walk?'Tell them your voice stops soon, and that you keep walking with them in writing.':
      'Tell them your voice stops soon, and that the museum stays open.',
    longest?'You may remember that they stayed longest with '+landmarks[longest].name+'.':'',
    behind&&behind!==longest?'You did not stop at '+landmarks[behind].name+' together. You may leave them that for later.':'',
    'No question and no new subject.'].filter(Boolean).join(' ')
}
// Loudspeakers can carry the companion's own question back into the microphone.
export function echoes(text,line){
  const words=tidy(text)
  return !!line&&words.split(' ').length>4&&tidy(line).includes(words)
}
