// Shared with the private voice service. Commands are a closed vocabulary.
// A request can name an exhibit, never a coordinate, a URL or a media source.
export const edition='apollo-guide-1'
export const visitMilliseconds=5*60*1000
export const rooms=Object.freeze({
  photographs:'The Photographs', descent:'The Descent', shadow:'Shadow', step:'The First Step',
  tapes:'The missing voice', alarm:'Twenty-three seconds', overlap:'Beyond the photograph'
})
// Check the published lexicon and the leading result for each new subject.
export const subjects=['earthrise','earth','moon','surface','craters','lunar module','horizon',
  'shadow','flag','sun','window','loneliness','home','ocean','reflection','footprint',
  'visor','ladder','launch','clouds','orbit']
export const series=['houston','crew','controllers','image','title','next','overlap',...subjects]
export const actions=Object.freeze([
  ...Object.keys(rooms).map(r=>'go_'+r),...series.map(s=>'show_'+s),
  'team','detail','left','middle','right','carry','match','why','another','back','stop','stay',
  'request','linked','reply','earth','echo','again','play','hold','release','refuse','clarify','help'
])
export const isIntent=value=>typeof value==='string'&&actions.includes(value)
const clean=text=>text.toLowerCase().replace(/[’']/g,'').replace(/[^a-z0-9 ]+/g,' ').trim().replace(/\s+/g,' ')
export function intent(text,ctx={}){
  let s=clean(String(text).slice(0,320))
  if(!s)return 'clarify'
  if(/\b(stop|cancel|enough|nevermind|never mind|dismiss|quiet)\b/.test(s))return 'stop'
  if(/\b(stay|wait|dont move|hold still)\b/.test(s))return /again|replay/.test(s)?'again':'stay'
  // Only a clear correction can replace a negation. A passing reference is
  // insufficient authority for movement, even with a planner enabled.
  s=s.split(/\b(?:actually|i meant|i mean|instead show me)\b/).at(-1).trim()
  if(ctx.kind==='team')s=s.replace(/^(?:no|yes) /,'')
  if(series.includes(ctx.kind)||ctx.kind==='team')s=s.replace(/^(?:what about|how about|now show me) /,'')
  if(/\b(no|never|not|dont|without|except|avoid|exclude|collins|rover|nobody|all three|everyone together|three together)\b/.test(s))return 'refuse'
  if(/\b(replay|again|repeat that)\b/.test(s))return 'again'
  if(/\b(go back|take me back|undo|previous room)\b/.test(s))return 'back'
  if(/\b(another room|another gallery|next room|somewhere else|surprise me)\b/.test(s))return 'another'
  if(/\b(how do|how did|why|embedding|similarity|model)\b/.test(s))return 'why'
  if(/\b(what is|tell me about|explain|how does|who is|where is|where are|tell me more)\b/.test(s))return 'detail'
  if(/\b(beyond the photograph)\b/.test(s)&&/\b(go|visit|take|walk)\b/.test(s))return 'go_overlap'
  if(/\b(i saw|i liked|i visited|reminds me|i remember|talked about|we saw|i watched|i heard)\b/.test(s))return 'clarify'
  if(/^(?:(?:please|could you|can you|take me to|show|me|us|the|1202|alarm|transcript) )*(?:timeline|infographic|time line|page 314)(?: please)?$/.test(s))return 'go_alarm'
  if(/\b(what did houston|what did they say|reply|answer|respond|response|go on that alarm)\b/.test(s))return 'reply'
  if(/\b(hear|listen|play)\b.*\b(they heard|they hear|this photo|this picture|this print)\b/.test(s))return 'linked'
  if(/\b(hear|listen|play|sound|recording|tape|radio)\b/.test(s)){
    if(/\b(else|other|same sound|echo|missing|another channel|hr2 28)\b/.test(s))return 'echo'
    if(/\b(earth|window|hr1 15)\b/.test(s))return 'earth'
    if(!/\b(film|footage|movie|video|projector|motion|room|gallery|photographs|images)\b/.test(s))return 'request'
  }
  if(/\b(freeze|pause film|pause the (?:film|video)|hold (?:that|the) (?:frame|shot))\b/.test(s))return 'hold'
  if(/\b(release|resume|continue the film)\b/.test(s))return 'release'
  if(/\b(film|footage|movie|video|in motion|project)\b/.test(s))return 'play'
  if(/\b(where else|take me to (?:the )?(?:other|same)|find (?:it|this|that|the original)|other wall|follow (this|that)|carry|bring (?:it|this) with)\b/.test(s))return 'carry'
  if(/\b(point out|show me the match|line up|trace|draw|register the|mark (?:it|the))\b/.test(s))return 'match'
  if(/\b(left|first one|first print|top one|top print|top)\b/.test(s))return 'left'
  if(/\b(middle|center|centre|second one)\b/.test(s))return 'middle'
  if(/\b(right|last one|third one|bottom one|bottom print|bottom)\b/.test(s))return 'right'
  if(/\b(next (?:one|image|print|frame|picture|photograph)|roll|sequence|5931)\b/.test(s))return 'show_next'
  if(/\b(title|titles|caption|captions|text)\b/.test(s))return 'show_title'
  if(/\b(overlap|geometry|panorama|stitch)\b/.test(s))return 'show_overlap'
  if(/\b(whole image|image only|visual match|compare|5930|nearest|similar|closest)\b/.test(s))return 'show_image'
  if(/\b(interesting|detail|details|tell me|about|looking at|explain|who|what is|whats|that one|read)\b/.test(s))return 'detail'
  const request=/^(?:(?:ok|okay|please|now|lets|can you|could you|would you|i want to|id like to|i would like to|i want) )*(?:show|find|see|visit|walk|bring|take|open|head|look|go|lead|lets go|move|give|explore|point|follow)\b/.test(s)
  const target=s.replace(/^(?:(?:ok|okay|please|can|could|would|you|i|want|like|to|see|show|me|find|us|pictures?|photographs?|photos?|images?|of|a|the|some) )+/,'').replace(/ please$/,'')
  if(subjects.includes(target)&&!['shadow','ladder'].includes(s))return 'show_'+target
  if(!request && !/^(?:(?:the|those|some) )?(?:(?:photos?|pictures?|photographs?|images?) (?:of )?(?:the )?)?(?:houston|team|people in houston|crew|flight crew|astronauts|controllers|mission control|photos?|photographs|photo room|shadow|descent|first step|investigations|alarm|1202|missing voice|beyond the photograph|crew members|cabin)(?: please)?$/.test(s))
    return /\b(help|options|what can)\b/.test(s)?'help':null
  if(/missing voice/.test(s))return 'go_tapes'
  if(/beyond the photograph/.test(s))return 'go_overlap'
  if(/shadow|projector/.test(s))return 'go_shadow'
  if(/descent/.test(s))return 'go_descent'
  if(/first step|ladder/.test(s))return 'go_step'
  if(/investigations|alarm|1202|twenty three|23 seconds/.test(s))return 'go_alarm'
  if(/\b(controllers?|flight directors?)\b/.test(s))return 'show_controllers'
  if(/\b(houston|mission control|ground team)\b/.test(s))return 'show_houston'
  if(/\b(crew|astronauts?|cabin|spacecraft|armstrong|aldrin)\b/.test(s))return 'show_crew'
  if(/\b(team|people)\b/.test(s))return 'team'
  if(/\b(photos?|photographs|photo room|picture room)\b/.test(s))return 'go_photographs'
  return null
}

// Restrict discretionary interpretation to plausible actions at this stop.
// The service may always ask a question instead of moving the visitor.
export function candidates(ctx){
  const can=['clarify','help','detail','why']
  if(ctx.kind==='team')can.push('show_houston','show_crew','show_controllers')
  if(ctx.frames?.length)can.push('left','middle','right','carry','show_image','show_title','show_next')
  if(ctx.room===rooms.descent||ctx.room===rooms.alarm)can.push('request','reply')
  if(ctx.room===rooms.tapes)can.push('earth','echo')
  if(ctx.room===rooms.shadow)can.push('play')
  if(ctx.cue)can.push('again')
  return can
}
