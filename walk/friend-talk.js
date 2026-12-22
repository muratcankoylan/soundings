import {answers,lines} from './friend-lines.js'

// Plain human sentences, resolved before the command grammar. Nothing here
// claims a fact about the mission. Those live in the reviewed line files.
export const tidy=text=>String(text).slice(0,320).toLowerCase().replace(/[’']/g,'').replace(/[^a-z0-9 ]+/g,' ').trim().replace(/\s+/g,' ')
const yes=/^(?:(?:oh|well|um|uh|ok|okay) )?(?:yes|yeah|yep|yup|sure|of course|definitely|absolutely|i think so|i do|please do|go on|why not|ok|okay|it is|thats right|that is right|right|correct)(?: please| it is| i do| i think so| lets do it| lets)?$/
const no=/^(?:(?:oh|well|um|uh|ok|okay) )?(?:no|nope|nah|not really|not now|no thanks|no thank you|i dont think so|i do not|i dont|it isnt|it is not|thats wrong|wrong|definitely not|never)(?: thanks| thank you| it isnt| its not| i dont| not now| not really)?$/
const unsure=/^(?:(?:i )?(?:dont|do not) know|no idea|not sure|im not sure|i am not sure|maybe|perhaps|i cant tell|cant tell|you decide|who knows|hard to say)(?: really| honestly)?$/
export function reply(text){
  const s=tidy(text)
  return yes.test(s)?'yes':no.test(s)?'no':unsure.test(s)?'unsure':null
}

// “No, it looks like a rock” answers an open question. Without one it is just talk.
export function leaning(text){
  const s=tidy(text)
  if(s.split(' ').length>8)return null
  return /^(?:yes|yeah|yep)\b/.test(s)?'yes':/^(?:no|nope|nah)\b/.test(s)?'no':null
}

const talk=[
  [/^(?:hi+|hello+|hey|hiya|howdy|good (?:morning|afternoon|evening)|greetings)(?: (?:there|friend|guide|again|everyone|you))?$/,
    ()=>({text:'Hello. I’m glad there are two of us. Face something and stand still, and I’ll tell you what I know about it.'})],
  [/^(?:thanks|thank you|thank you so much|thanks a lot|many thanks|cheers|great thanks)(?: (?:friend|guide|for that|very much|so much))?$/,
    ()=>({text:'You’re welcome. You did the walking.'})],
  [/^(?:how are you|how are you doing|how do you do|you ok|are you ok)(?: today)?$/,
    ()=>({text:'Steady. When I’m not sure of something, my light trembles. You’ll see it.'})],
  [/^(?:who|what) are you$|^whats your name$|^what is your name$|^do you have a name$|^who am i talking to$|^are you (?:real|human|a person|a robot|a bot|alive|ai|an ai|there)$|^is anyone there$|^who is (?:there|this)$/,
    c=>({text:c.live?'I’m an AI, not a person. In here I’m a small lamp, a second set of footprints and a shadow next to yours.':
      'I’m not a person. I’m a small lamp, a second set of footprints and a shadow next to yours. People wrote and checked what I say here.'})],
  [/\b(?:can|do) you see me\b|\bare you (?:watching|recording|filming) me\b|\bis (?:my|the) camera on\b/,
    ()=>({text:'I can’t see you. I know where you stand in this museum and which way you’re turned. Nothing else.'})],
  [/^(?:why (?:are you|is there) (?:a |the )?(?:lamp|light|green light|shadow)|what is (?:this|that|the) (?:green )?(?:light|lamp|glow)(?: next to me)?|whats (?:this|that|the) (?:green )?(?:light|lamp|glow)|whose footprints are (?:these|those|they)|whose shadow is that|who is that shadow)$/,
    ()=>({text:'That’s me. The amber footprints are yours. The green ones are mine.'})],
  [/^(?:im|i am|we are|were) (?:a bit |a little |totally |completely |so )?(?:lost|confused|stuck)$|^i dont (?:understand|get it|know what to do|know where to go)$|^what (?:do|should|can) (?:i|we) do(?: here| now)?$|^where (?:do|should) (?:i|we) (?:start|begin|go)(?: now| next)?$|^(?:now )?what now$|^help me$/,
    c=>({text:c.hint??'One thing at a time. Face something that’s lit, stand still for a moment, and I’ll tell you what it is.'})],
  [/^(?:im|i am|this is|its) (?:so |a bit |kind of |really )?(?:bored|boring|tired|slow)$/,
    ()=>({text:'Then let’s hear something. Walk up to anything that looks like a tape, or say “play the alarm”.'})],
  [/^(?:wow|amazing|cool|beautiful|incredible|this is (?:amazing|cool|beautiful|great|incredible|awesome|fun|nice)|i (?:love|like) (?:it|this|this place|it here)|nice|awesome|great|lovely)$/,
    ()=>({text:'Stay with it, then. There’s no closing time.'})],
  [/^(?:shh+|(?:please )?(?:be )?quiet(?: please)?|shut up|stop talking|dont talk|leave me alone|(?:i want to|let me|can i|id like to) (?:walk|be|go) alone|hush|silence|give me (?:a moment|some space))$/,
    ()=>({text:lines['host.alone'].text,act:'hush'})],
  [/^(?:come back|talk to me|say something|keep me company|walk with me|you can talk(?: again)?|are you still there)$/,
    c=>({text:c.next??'I’m here. Let’s keep going.',act:'wake'})],
  [/\bwhere have (?:we|i) (?:been|walked|gone)\b|\bwhat have (?:we|i) (?:seen|done|heard)\b|\bshow (?:me |us )?(?:our|my|the) (?:footprints|footsteps|steps|path|trail)\b|\bour walk so far\b|\bwhat did (?:we|i) do\b/,
    c=>({text:c.recap,act:'reveal'})],
  [/^(?:good ?bye|bye|bye bye|see you|see you later|i have to go|i need to go|im leaving|good night|farewell|lets finish|im done)(?: friend| guide| now)?$/,
    c=>({text:c.goodbye,act:'goodbye'})],
  [/\b(?:is|are) (?:this|these|those|it|they|the) ?(?:tapes?|recordings?|voices?|photos?|photographs?|radio|sounds?)? ?(?:real|original|authentic|fake|ai generated|made up)\b/,
    ()=>({text:'The voices are NASA’s mission tapes and the photographs are NASA scans. The music, the projector noise and the footsteps were made for this museum.'})],
  [/^(?:what is this place|where am i really|what is this|what is soundings|what is this museum|why does this (?:place|museum) exist)$/,
    c=>c.facing?null:{text:'It’s a museum of one mission, Apollo 11. The tapes, films and photographs hang by how alike they are. Walk a few steps and the neighbours change.'}],
  [/^(?:test|testing|one two three|can you hear me|do you hear me)$/,
    c=>({text:c.live?'I can hear you.':'I can read you. Type anything.'})]
]

// Returns {text, act?, id?}, or null when the sentence belongs to the guide.
export function converse(text,context={}){
  const s=tidy(text)
  if(!s)return null
  for(const {ask,id,room} of answers)
    if((!room||room===context.room)&&ask.test(s))return {id,...lines[id]}
  for(const [ask,make] of talk){
    if(!ask.test(s))continue
    const said=make(context)
    if(said)return said
  }
  const plain=reply(s)
  if(plain==='unsure')return {text:'That’s allowed here. Half of this archive isn’t sure either.'}
  if(plain==='yes'||plain==='no')return {text:plain==='yes'?'Good. Lead the way, or name a room and I’ll take you.':'All right. Then you choose.'}
  return null
}
