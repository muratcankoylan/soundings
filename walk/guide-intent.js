// Shared with the private voice service. Commands are a closed vocabulary.
// A request can name an exhibit, never a coordinate, a URL or a media source.
export const edition='apollo-guide-2'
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
export const sides=['left','right','ahead','behind']
export const observations=['survey','inspect','more','heard','layout','other_side','notice','story','alarm_story','photo_story','earth_story',
  ...Object.keys(rooms).map(r=>'way_'+r),
  ...sides.map(s=>'look_'+s),'print_left','print_right']
export const actions=Object.freeze([
  ...observations,'there','turn_there','follow_story','next_stop',
  ...sides.flatMap(s=>['turn_'+s,'visit_'+s]),
  ...Object.keys(rooms).map(r=>'go_'+r),...series.map(s=>'show_'+s),
  'team','detail','left','middle','right','carry','match','why','another','back','stop','stay',
  'request','linked','reply','earth','echo','again','play','hold','release','refuse','clarify','help'
])
export const isIntent=value=>typeof value==='string'&&actions.includes(value)
const clean=text=>text.toLowerCase().replace(/[’']/g,'').replace(/[^a-z0-9 ]+/g,' ').trim().replace(/\s+/g,' ')

// “Right” can be a print choice, a bearing or just an acknowledgement.
// Resolve spatial questions before matching words like "film" and "radio".
function spatial(s,ctx){
  const relative=s.match(/\b(left|right|ahead|behind|in front|forward|backwards|straight on)\b/)?.[1]
  if(!relative)return null
  const side=['behind','backwards'].includes(relative)?'behind':['left','right'].includes(relative)?relative:'ahead'
  const fixed=/\b(door|exit|wall|hall|passage|corridor|room|side|our|my|me|us|over there|happening|going on)\b/.test(s)
  const picture=/\b(print|picture|photo|photograph|image|one)\b/.test(s)
  const question=/\b(whats|what|who|whos|where|which|anything|happening|see|tell|describe|explain|about|over|ahead|behind|in front)\b/.test(s)
  const request=!/\b(if|would happen|i did|we went|we could|i turned|we turned|we walked|we saw|i saw|what|where|why|which)\b/.test(s)
  if(request&&/\b(turn|face|look towards?|look to|look (?:left|right|behind))\b/.test(s))return 'turn_'+side
  if(request&&/\b(go|walk|take (me|us)|lead (me|us)|head|lets visit)\b/.test(s))return 'visit_'+side
  if(['left','right'].includes(side)){
    if(ctx.frames?.length&&(!fixed||picture)&&!/\b(wall|door)\b/.test(s))return side
    if(picture&&ctx.frames?.length===0)return 'print_'+side
    if(!question&&!fixed&&ctx.frames?.length!==0)return null
  }
  return 'look_'+side
}

export function intent(text,ctx={}){
  let s=clean(String(text).slice(0,320))
  if(!s)return 'clarify'
  if(/\b(stop|cancel|enough|nevermind|never mind|dismiss|quiet)\b/.test(s.replace(/\bnext stop\b/g,'')))return 'stop'
  if(/\b(stay|wait|dont move|hold still)\b/.test(s))return /again|replay/.test(s)?'again':'stay'
  // Only a clear correction can replace a negation. A passing reference is
  // insufficient authority for movement, even with a planner enabled.
  s=s.split(/\b(?:actually|i meant|i mean|instead show me)\b/).at(-1).trim()
  s=s.replace(/^(?:(?:oh |all )?right (?!side|hand|now|there|one|print|photo)|okay |ok |hey |so |well |um |uh )+/,'')
  if(ctx.kind==='team'||/^no (?:the )?(?:other side|opposite side|one on the (?:left|right))$/.test(s))s=s.replace(/^(?:no|yes) /,'')
  if(/\b(no|never|not|dont|without|except|avoid|exclude|collins|rover|nobody|all three|everyone together|three together)\b/.test(s))return 'refuse'
  if(/\b(where is|wheres|which (way|door)|how (do|can|would) (i|we) get|directions to|way to|how far)\b/.test(s)){
    if(/\b(missing voice|earth call)\b/.test(s))return 'way_tapes'
    if(/\b(beyond the photograph|alignment table|overlap)\b/.test(s))return 'way_overlap'
    if(/\b(alarm|timeline|1202|twenty three seconds|investigations)\b/.test(s))return 'way_alarm'
    if(/\b(shadow|opening room|main room)\b/.test(s))return 'way_shadow'
    if(/\b(descent|tape room)\b/.test(s))return 'way_descent'
    if(/\b(first step|red dial)\b/.test(s))return 'way_step'
    if(/\b(photographs|photo room|photo gallery)\b/.test(s))return 'way_photographs'
  }
  if(/\b(what (am i|are we) missing|what should (we|i) (notice|look (at|for))|easy to miss|might (have )?miss|hidden detail|point something out|something (i|we) missed|something i would have missed)\b/.test(s))return 'notice'
  if(/\b(other side|opposite side|opposite direction)\b/.test(s))return 'other_side'
  if(/\b(left and right|right and left|both sides|around (us|me)|where are we|where am i|whats here|what room|what can (i|we) see|whats in (here|this room)|(whats|what is) (going on|happening) (around )?here)\b/.test(s))return 'survey'
  if(/\b(layout|floor plan|map|what rooms|which rooms|how many rooms|other rooms|how .*rooms connect|how .*get to|way out)\b/.test(s))return 'layout'
  if(/\b(look at (it|that|this)|turn (towards?|to|around)|face (it|that))\b/.test(s)&&!/\b(if|what|where|why|which|left|right|behind|ahead)\b/.test(s))
    return s.includes('turn around')?'turn_behind':'turn_there'
  if(/\b(take (me|us) there|go there|lets go there|walk there|go (over )?to (it|that)|take (me|us) to (it|that|this one)|lets go (see|look at) (it|that))\b/.test(s)&&!/\b(left|right|ahead|behind|what|if)\b/.test(s))return 'there'
  if(/\b(what (am i|are we) (looking at|seeing|facing)|whats (that|this)( here)?$|describe (this|that)|what is (that|this)( here)?$|in my sights)\b/.test(s))return 'inspect'
  if(/\b(what (did (i|we) (just )?hear|was that (sound|voice|recording))|who (was that|said that)|what did that mean)\b/.test(s))return 'heard'
  if(/\b(next stop|next chapter|take (me|us) to the next part|follow (the|that|this) story|continue the tour)\b/.test(s))return 'next_stop'
  if(/\b(give (me|us) a tour|show (me|us) around|lead the way|take (me|us) on a tour|walk (me|us) through (the )?(landing|story|museum)|start (the |a )?tour)\b/.test(s))return 'follow_story'
  const spatialIntent=spatial(s,ctx)
  if(spatialIntent)return spatialIntent
  if(/\b(what happened next|what happens next|and then|then what|go on$|keep going|another detail|what else|anything else|say more|another thing)\b/.test(s)||/\b(tell (me|us) )?more( about (it|that|this))?( please)?$/.test(s))return 'more'
  if(ctx.kind==='team'){
    if(/^(the )?(people |ones |team )?(in houston|on (the )?ground|on earth)( please)?$/.test(s))return 'show_houston'
    if(/^(the )?(people |ones |team )?(in (the )?(spacecraft|cabin|space)|on board|on the moon)( please)?$/.test(s))return 'show_crew'
  }
  if(/\b(story|stories|something interesting|something surprising|what happened|what was|why|explain|tell (me|us) about|whats|what is)\b/.test(s)){
    if(/\b(alarm|1202|twelve oh two|1201|landing|landed|23 seconds)\b/.test(s))return 'alarm_story'
    if(/\b(5930|5931|sliver|gold|panorama)\b/.test(s))return 'photo_story'
    if(/\b(earth|window|relay|echo|missing voice)\b/.test(s))return 'earth_story'
    if(/\b(story|stories|something interesting|something surprising|what happened)\b/.test(s))return 'story'
  }
  if(series.includes(ctx.kind)||ctx.kind==='team')s=s.replace(/^(?:what about|how about|now show me) /,'')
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
  if(/\b(what|whats|why|who|which|when|how|where)\b/.test(s)&&/\b(film|video|radio|tape|recording|hear|sound)\b/.test(s))return 'detail'
  if(/\b(hear|listen|play)\b/.test(s)||/^(the )?(radio|tape|recording)$/.test(s)){
    if(/\b(else|other|same sound|echo|missing|another channel|hr2 28)\b/.test(s))return 'echo'
    if(/\b(earth|window|hr1 15)\b/.test(s))return 'earth'
    if(!/\b(film|footage|movie|video|projector|motion|room|gallery|photographs|images)\b/.test(s))return 'request'
  }
  if(/\b(freeze|pause film|pause the (?:film|video)|hold (?:that|the) (?:frame|shot))\b/.test(s))return 'hold'
  if(/\b(release|resume|continue the film)\b/.test(s))return 'release'
  if(/\b(film|footage|movie|video|in motion|project)\b/.test(s)&&(/\b(show|play|watch|see|start|roll|project)\b/.test(s)||/^(the )?(film|video|movie)$/.test(s)))return 'play'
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
  const can=['clarify','help','detail','why',...observations]
  if(ctx.kind==='team')can.push('show_houston','show_crew','show_controllers')
  if(ctx.frames?.length)can.push('left','middle','right','carry','show_image','show_title','show_next')
  if(ctx.room===rooms.descent||ctx.room===rooms.alarm)can.push('request','reply')
  if(ctx.room===rooms.tapes)can.push('earth','echo')
  if(ctx.room===rooms.shadow)can.push('play')
  if(ctx.cue)can.push('again')
  return can
}
