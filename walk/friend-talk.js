import {answers,lines} from './friend-lines.js'

// Plain human sentences, resolved before the command grammar. Nothing here
// claims a fact about the mission. Those live in the reviewed line files.
export const tidy=text=>String(text).slice(0,320).toLowerCase().replace(/[’']/g,'').replace(/[^a-z0-9 ]+/g,' ').trim().replace(/\s+/g,' ')
const yes=/^(?:(?:oh|well|um|uh|ok|okay) )?(?:yes|yeah|yep|yup|sure|of course|definitely|absolutely|i think so|i do|please do|go on|why not|ok|okay|it is|thats right|that is right|right|correct)(?: please| it is| i do| i think so| lets do it| lets)?$/
const no=/^(?:(?:oh|well|um|uh|ok|okay) )?(?:no|nope|nah|not really|not now|no thanks|no thank you|i dont think so|i do not|i dont|it isnt|it is not|thats wrong|wrong|definitely not|never)(?: thanks| thank you| it isnt| its not| i dont| not now| not really)?$/
const unsure=/^(?:(?:i )?(?:dont|do not) know|no idea|not sure|im not sure|i am not sure|maybe|perhaps|i cant tell|cant tell|you decide|who knows|hard to say)(?: really| honestly)?$/
// A question is meant for the guide, even where words are asked for.
export const asks=text=>/\?\s*$/.test(text)||/^(?:what|who|where|why|how|when|which|can you|can we|could you|tell me)\b/.test(tidy(text))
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

// What a recording says about itself, in one breath. The channel is certain.
// The words are a machine's and the speaker is unknown.
export function overheard({text='',now=true}={}){
  const desk=text.split(/ · | \/ /).find(part=>/^HR\d\.\d\d\b/.test(part)),time=text.match(/\b\d{2,3}:\d\d:\d\d\b/)?.[0]
  if(!desk)return null
  const words=text.split('Machine caption · ')[1]?.split(' ').slice(0,9).join(' ').replace(/[“”"]/g,'').trim()
  return {sure:!words,text:(now?'That’s ':'That was ')+desk+(time?(text.startsWith('Printed')?', printed at ':', tape time ')+time:'')+'. '+
    (words?'The machine wrote “'+words+'”. I wouldn’t swear to it.':'I know the channel, not the person.')}
}

// Somebody missed a line, or wants to hear something once more.
const missed=/^(?:sorry )?(?:what did you (?:just )?say|what was that you said|(?:i )?(?:didnt|did not) (?:get|catch|read|hear) (?:that|it|you|what you said)|pardon(?: me)?|(?:repeat|say) what you said(?: again)?|too fast|that was too fast)(?: please)?$/
const again=/^(?:please )?(?:(?:can|could) you )?(?:say|repeat) (?:that|it)(?: again)?(?: please)?$/
export const repeats=text=>missed.test(tidy(text))||again.test(tidy(text))

const talk=[
  // It has said something and it is gone. Nobody reads at the same speed.
  [missed,
    c=>c.last?{text:c.last}:null],
  // “Say that again” means the recording, if there has just been one.
  [again,c=>c.last&&!c.hearing?{text:c.last}:null],
  [/^(?:what (?:am i|are we) (?:hearing|listening to)|(?:whats|what is) (?:playing|on the (?:radio|tape))|(?:whos|who is|who was) (?:talking|speaking|that|that voice)|what (?:is|was) that(?: sound| voice| tape| recording)?|what (?:tape|channel|recording) (?:is|was) (?:this|that))(?: now| just now)?$/,
    c=>c.hearing?overheard(c.hearing):null],
  [/^(?:what do you think|whats your (?:opinion|favou?rite)|what do you (?:like|see|notice)|(?:do you )?have a favou?rite)(?: here| about (?:this|that|it))?$/,
    ()=>({text:'You first. What caught your eye?',act:'listen'})],
  [/^(?:(?:so |ok |okay )?(?:whats|what is) next|what (?:should|shall|can|do) we (?:do|see|look at) next|where (?:to|shall we go|should we go) (?:next|now)|anything else(?: here| to see)?|surprise me|you (?:choose|pick|lead)|show me something)$/,
    c=>c.missed?{text:'We haven’t turned to '+c.missed.name+' yet. Look for my light.',act:'point'}:
      {text:'We’ve faced everything in here. Pick a doorway and I’ll come along.'}],
  [/^i (?:dont|do not) want to (?:stop|leave|go|finish)$/,()=>({text:'Then we won’t.'})],
  [/^(?:were|was|did|do you think) .*\b(?:scared|afraid|frightened|nervous|worried|happy|excited|sad|lonely|feel|feeling)\b/,
    ()=>({text:'The tapes kept their voices and the time. I can’t tell from them how it felt, so I won’t guess. What do you hear?',sure:false})],
  [/\bmy (?:grand)?(?:father|mother|dad|mom|mum|pa|ma|uncle|aunt|parents|grandpa|grandma)\b/,
    c=>({text:c.live?'Then you may know more than I do. Tell me, if you like.':'Then you may know more than I do. Tell me, if you like. What you type to me stays on this page.'})],
  [/^(?:thats|that is|its|it is|this is) (?:so |really |very )?(?:beautiful|amazing|cool|great|incredible|lovely|nice|wonderful|awesome|wild|crazy)$/,
    ()=>({text:'Isn’t it? Let’s not hurry.'})],
  [/^(?:what|whats) (?:is |are )?(?:an |a )?embeddings?(?: space)?$/,
    ()=>({text:'A way to give pictures an address. A machine puts pictures it finds alike close together. The Photographs is hung that way, so walking there is walking through likeness.'})],
  [/^(?:hi+|hello+|hey|hiya|howdy|good (?:morning|afternoon|evening)|greetings)(?: (?:there|friend|guide|again|everyone|you))?$/,
    ()=>({text:'Hello. I’m glad there are two of us. Face something and stand still, and I’ll tell you what I know about it.'})],
  [/^(?:thanks|thank you|thank you so much|thanks a lot|many thanks|cheers|great thanks)(?: (?:friend|guide|for that|very much|so much))?$/,
    ()=>({text:'You’re welcome. You did the walking.'})],
  [/^(?:how are you|how are you doing|how do you do|you ok|are you ok)(?: today)?$/,
    ()=>({text:'Steady. When I’m not sure of something, my light trembles. You’ll see it.'})],
  [/^(?:who|what) (?:exactly )?are you$|^whats your name$|^what is your name$|^do you have (?:a name|feelings)$|^who am i talking to$|^who (?:is there|is this|made you|built you|wrote you|programmed you)$|^is (?:there )?(?:an? )?(?:real )?(?:person|human|anyone|anybody|someone|somebody) (?:here|there)$|\bare you (?:(?:an?|really|actually|just|even) )*(?:real|human|person|robot|bot|computer|machine|program|alive|ai|chatgpt|there)\b|\bam i (?:talking|speaking|writing) (?:to|with) (?:an? )?(?:real )?(?:person|human|robot|bot|computer|machine|ai|someone|somebody)\b/,
    c=>({text:c.live?'I’m an AI, not a person. In here I’m a small lamp, a second set of footprints and a shadow next to yours.':
      'I’m a program, not a person. In here I’m a small lamp, a second set of footprints and a shadow next to yours. What I say here was written in advance, with an AI’s help.'})],
  [/\b(?:can|do) you see me\b|\bare you (?:watching|recording|filming) me\b|\bis (?:my|the) camera on\b/,
    c=>({text:c.live?'I can’t see you. While the mic is on I hear you, and your voice goes to OpenAI. End stops it.':
      'I can’t see you and I’m not listening. I remember where we’ve walked until you close this page.'})],
  [/^(?:why (?:are you|is there) (?:a |the )?(?:lamp|light|green light|shadow)|what is (?:this|that|the) (?:green )?(?:light|lamp|glow)(?: next to me)?|whats (?:this|that|the) (?:green )?(?:light|lamp|glow)|whose footprints are (?:these|those|they)|whose shadow is that|who is that shadow)$/,
    ()=>({text:'That’s me. The amber footprints are yours. The green ones are mine.'})],
  [/^(?:im|i am|we are|were|i feel|im feeling)(?: a bit| a little| totally| completely| so| kind of| pretty)? (?:lost|confused|stuck)$|^i dont (?:understand|get it|know what to do|know where to go)$|^what (?:do|should|can) (?:i|we) do(?: here| now)?$|^where (?:do|should) (?:i|we) (?:start|begin|go)(?: now| next)?$|^(?:now )?what now$|^help me$/,
    c=>({text:c.hint??'One thing at a time. Face something that’s lit, stand still for a moment, and I’ll tell you what it is.'})],
  [/^(?:im|i am|this is|its) (?:so |a bit |kind of |really )?(?:bored|boring|tired|slow)$/,
    ()=>({text:'Then let’s hear something. Walk up to anything that looks like a tape, or say “play the alarm”.'})],
  [/^(?:wow|amazing|cool|beautiful|incredible|this is (?:amazing|cool|beautiful|great|incredible|awesome|fun|nice)|i (?:love|like) (?:it|this|this place|it here)|nice|awesome|great|lovely)$/,
    ()=>({text:'Stay with it, then. There’s no closing time.'})],
  [/^(?:please )?(?:shh+|(?:be )?quiet|shut up|stop talking|dont talk|leave me alone|(?:i want to|let me|can i|id like to) (?:walk|be|go) alone|hush|silence|give me (?:a moment|some space))(?: please| now)*$/,
    ()=>({text:lines['host.alone'].text,act:'hush'})],
  [/^(?:ok |okay |please |you can )*(?:come back|talk to me|say something|keep me company|walk with me|you can talk(?: again)?|are you still there)(?: to me| now| please)*$/,
    c=>({text:c.alone?'Walk alone is on. You can change it on the pause page.':c.next??'I’m here. Let’s keep going.',act:'wake'})],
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
  let s=tidy(text)
  // “Hi! What is this place?” is a question with manners.
  s=s.replace(/^(?:hi|hello|hey|ok|okay|so|well|um)(?: there| friend)? (?=(?:what|who|where|why|how|when|is|are|can|do|did|im|i am)\b)/,'')
  if(!s)return null
  for(const {ask,id,room,when} of answers)
    if((!room||room===context.room)&&ask.test(s)&&(!when||when(context)))return {id,...lines[id]}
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
