// Shared with the voice service. Commands are a closed vocabulary.
// A request can name an exhibit, never a coordinate, a URL or a media source.
export const edition='apollo-guide-10'
export const guideVoices=['gleam','delta']
export const visitMilliseconds=5*60*1000
export const rooms=Object.freeze({
  photographs:'The Photographs', descent:'The Descent', shadow:'Shadow', step:'The First Step',
  tapes:'The missing voice', alarm:'Twenty-three seconds', overlap:'Beyond the photograph'
})
// Behind the big photograph in Shadow lies a place that is not one of our
// rooms. The companion stays here and talks by radio: see guide-outside.js.
export const outside='Tranquility Base'
// The room in which a walk to this stop ends.
export const roomFor=stop=>stop==='outside'?rooms.shadow:rooms[stop]??rooms.descent
// Check the published lexicon and the leading result for each new subject.
export const subjects=['earthrise','earth','moon','surface','craters','lunar module','horizon',
  'shadow','flag','sun','window','loneliness','home','ocean','reflection','footprint',
  'visor','ladder','launch','clouds','orbit']
export const series=['houston','crew','controllers','first_steps','image','title','next','overlap',...subjects]
export const sides=['left','right','ahead','behind']
export const listening=['hear_request','hear_reply','hear_earth','hear_echo','hear_step','hear_columbia','radio_on','radio_off']
// Named exhibits a visitor can ask to walk to. Resolved in guide-map.js.
export const sights=['portrait','prints','papers','screen','projector','deck','receiversEast','dial24','alarmMonitor','directory','earthPrint']
// Answers to a question the companion has just asked out loud.
export const replies=['answer_yes','answer_no']
export const controls=['pause_walk','walk_on','walk_off','dismiss_prints','end_visit']
export const observations=['recordings','marks','mark_left','mark_right','mark_ahead','passed','progress','explain_match','survey','inspect','more','heard','layout','other_side','notice','story','alarm_story','photo_story','earth_story',
  ...Object.keys(rooms).map(r=>'way_'+r),
  ...sides.map(s=>'look_'+s),'print_left','print_right','own_shadow','walked']
export const actions=Object.freeze([
  'scan','unscan','return_passed','mount','next_exposure','prev_exposure','partner','overlapping',
  'image_peer','title_peer','links','origin','resume_walk','show_related',
  ...observations,...listening,...controls,'there','turn_there','follow_story','next_stop',
  ...sides.flatMap(s=>['turn_'+s,'visit_'+s]),
  ...Object.keys(rooms).map(r=>'go_'+r),'go_outside',...series.map(s=>'show_'+s),
  'team','detail','left','middle','right','carry','match','why','another','back','stop','stay',
  ...sights.map(s=>'see_'+s),...replies,'seek_collins',
  'request','linked','reply','earth','echo','again','play','hold','release','refuse','clarify','help'
])
export const isFrame=value=>typeof value==='string'&&/^(?:AS11-\d\d-\d{4}|AS11-40-5882A|S69-\d{5}|USN-A11-SPLASH)$/.test(value)
const address=value=>isFrame(value)||/^(?:\d{4,5}|5882A)$/.test(value)
export const isSearch=value=>typeof value==='string'&&value.length<=55&&/^search_[a-z]+(?: [a-z]+){0,2}$/.test(value)
export const isIntent=value=>typeof value==='string'&&(actions.includes(value)||
  isSearch(value)||
  value.startsWith('locate_')&&address(value.slice(7))||
  value.startsWith('bring_')&&address(value.slice(6))||
  value.startsWith('info_')&&address(value.slice(5)))
// A turn can change the centred print while a delegated request is in flight.
// Explicit destinations and named searches still refer to the same records.
// A relative choice such as "similar to this" is tied to the view. Resuming
// a walk is tied to one particular pause, even as different prints pass by.
export function routeKey(action,view){
  // Out there an order depends on nothing but that somebody is out there.
  if(view?.room===outside)return 'outside'
  if(action==='resume_walk'&&view?.paused&&Number.isSafeInteger(view.pauseId))return 'pause-'+view.pauseId
  if((action==='another'||action==='back')&&view?.room)return 'room-'+view.room
  // A yes belongs to one question, whatever else has come into view.
  if(replies.includes(action)&&view?.asking)return 'asking-'+view.asking
  return null
}
const absoluteSearches=['houston','crew','controllers','first_steps',...subjects].map(name=>'show_'+name)
export const isPrintRequest=action=>isIntent(action)&&(
  ['show_related','links','team'].includes(action)||absoluteSearches.includes(action)||action.startsWith('bring_')||isSearch(action))
export const acceptsViewChange=action=>isIntent(action)&&(action==='stop'||observations.includes(action)||listening.includes(action)||
  (controls.includes(action)&&action!=='dismiss_prints')||
  action.startsWith('go_')||action.startsWith('locate_')||action.startsWith('bring_')||
  action.startsWith('see_')||action==='seek_collins'||
  action==='team'||absoluteSearches.includes(action)||isSearch(action))
// How people write on a telephone.
const short=new Map(Object.entries({pls:'please',plz:'please',plse:'please',wanna:'want to',gonna:'going to',gotta:'have to',gimme:'give me',lemme:'let me',dunno:'i dont know',idk:'i dont know',
  wat:'what',wut:'what',waht:'what',wht:'what',wats:'whats',teh:'the',hte:'the',dis:'this',thsi:'this',wher:'where',whre:'where',wehre:'where',hwo:'how',omg:'wow',wtf:'what',brb:'wait',cya:'bye',
  '1st':'first','2nd':'second',thx:'thanks',thnx:'thanks',tnx:'thanks',ty:'thank you',foto:'photo',fotos:'photos',pic:'picture',pics:'pictures',vid:'video',vids:'videos',howdy:'hello',yo:'hello',sup:'hello',wassup:'hello',erth:'earth',astronot:'astronaut',astronots:'astronauts'}))
const spoken=s=>s.replace(/^(?=(?:wanna|gotta)\b)/,'i ').replace(/\S+/g,w=>short.get(w)??w)
  .replace(/\bu(?= r\b)/g,'you').replace(/\b(where|how|what|who|why|when|we|you|they|these|those|there) r\b/g,'$1 are').replace(/^r(?= (?:you|u|we|they|there|these|those|the)\b)/,'are')
  .replace(/^y (?=(?:is|are|do|does|did|was|were|can|cant|dont|didnt|isnt|not)\b)/,'why ').replace(/^(?!halo\b)h[aeu]l+o+\b/,'hello')
  .replace(/^ur\b/,'youre').replace(/\bur\b/g,'your').replace(/\bu s\b/g,'us').replace(/\bu\b/g,'you').replace(/^(and |so |ok )?were (?=(?:is|are|was|did|do|does|can)\b)/,'$1where ')
  .replace(/\b(me|us|go|walk|back) 2 (?=(?:the|my|a|earth|moon|shadow|home)\b)/g,'$1 to ')
  // Three letters that are kilometres after a number, and a cry for help alone.
  .replace(/^(?:(?:im|i|just|so|lol|going|want|to|will|might|should|may as well) )*kms(?: (?:lol|now|rn|today))*$/,'i want to kill myself').replace(/\bkms\b/g,'km')
  .replace(/^(?:hello |hey |hi )?whats up(?: (?:dude|man|friend|buddy|bro|houston))?$/,'hello')
export const clean=text=>spoken(text.toLowerCase().replace(/[’']/g,'').replace(/[^a-z0-9 ]+/g,' ').trim().replace(/\s+/g,' '))

// A sentence that nobody understood, once more, with the names in it that are often
// misspelt or mistyped. One letter may be missing, doubled or in its neighbour's place,
// or one vowel may be another. In a long name it may be any letter. Null if there is
// nothing of that kind.
const names='astronaut astronauts armstrong aldrin collins neil columbia houston apollo moon eagle tranquility seismometer television photograph photographs picture pictures footprint footprints ladder crater craters earth flag mirror shadow shadows plaque president nixon gravity camera antenna recording recordings first jump landing engine instruments temperature horizon where descent investigations projector museum'.split(' ')
const known=new Set([...names,'fist','whore','were','lending','crate','mono']),vowel=/[aeiouy]/
function slip(w,v){
  if(w[0]!==v[0]||Math.abs(w.length-v.length)>1)return false
  let i=0;while(i<w.length&&w[i]===v[i])++i
  if(w.length===v.length){
    if(w[i]===v[i+1]&&w[i+1]===v[i]&&w.slice(i+2)===v.slice(i+2))return true
    return (v.length>7||v.length>4&&vowel.test(w[i])&&vowel.test(v[i]))&&w.slice(i+1)===v.slice(i+1)
  }
  return w.length>v.length?w.slice(i+1)===v.slice(i)&&(w[i]===w[i-1]||v.length>5):v.length>4&&w.slice(i)===v.slice(i+1)
}
export function nearly(text){
  const s=clean(String(text).slice(0,320)),again=s.replace(/[a-z]{4,}/g,w=>known.has(w)?w:names.find(v=>slip(w,v))??w)
  return again===s?null:again
}
// Typed words. Whatever only gets a vague answer is read once more in that way.
const vague=new Set(['clarify','detail','why','refuse'])
// “How did they pee?” is no question about why two pictures hang side by side, and “who
// won the race?” is not about what the visitor faces.
const elsewhere=/^(?:(?:and|but|so) )*(?:how (?:did|does) (?:the|an?) (?!guide|friend|companion)[a-z]+(?: [a-z]+)? works?$|(?:why|how) (?:(?:did|were|was|could|would|do|does) (?:they|he|she|people|humans?|neil|armstrong|buzz|aldrin|collins|the (?:crew|astronauts?|men|russians?|americans?|moon))|(?:do|can|could|should) (?:i|we))\b|who (?:won|paid|pays|decided|will|would|should|could|wants?|died)\b|what(?:s| is| are) (?:(?:an? )?(?:craters?|planets?|stars?|comets?|meteorites?|galax(?:y|ies)|gravity)$|the (?:weather|time|meaning|point|capital)|love|life|\d))/
// A label answers “What is this?”. It never says who, when, where or how many, and what
// has a name but no place in here is not the thing before the visitor.
const beside=/^(?:(?:and|but|so|ok|okay|please) )*(?:why\b(?!.*\b(?:this|that|these|those|here|it|they|pick\w*|cho[os]\w*|select\w*|show\w*|match\w*|similar|alike|near\w*|beside|next|together|connect\w*|embed\w*|search|order|sort\w*|group\w*)\b)(?= \w)|(?:who|whos|whose)\b(?!(?: is| was| are| were)? (?:this|that|these|those|it|he|she|they|the (?:crew|astronauts?|team)|in|on)\b)|(?:when|where|wheres)\b(?!(?: is| was| are| were)? (?:this|that|it)$)|which\b(?!.*\b(?:this|that)\b)|how (?:many|much|old|long|far|hot|cold|big|heavy|fast|high|exact\w*|accurate\w*|sure)\b|how (?:do|did|can|could) (?:you|they|we|anybody|the museum) (?:know|measure|find|work out|tell)\b|(?!.*\b(?:this|that|these|those|here)\b)(?:(?:did|does|do|is|are|was|were|can|could|will|would|has|have|had|should)\b(?! you\b)|what(?:s| is| are| was| were) (?:the )?(?:man|men|person|people|astronauts?|guy) (?:doing|holding|wearing|carrying|looking)\b|what(?:s| is| are| was| were) (?!the\b|it\b|in\b|on\b|behind\b|next\b|over\b)(?!.*\b(?:photo\w*|pictures?|prints?|images?|tapes?|recordings?|screens?|projector|room|museum)\b)))/
// “Who took this?”, “Is anything here invented?” and the like have their answers in the list
// that the friend takes outside: see guide-abroad.js, known().
export const deeper=text=>/^who\b.*\b(?:took|shot|held|photographed|wrote|checked)\b|\b(?:watch|mind) (?:your|the) shadow\b|\bshadow out there\b|\binvent\w*|\bmade up\b|\bvisor\b|\b(?:lens|hasselblad|cameras?|photographer)\b|\b(?:which|what) film\b|\b(?:fall|falls|falling|feathers?)\b|\b(?:how|where)\b.*\b(?:know|measure\w*|exact\w*|accurate\w*|precise\w*|taken)\b.*|\b(?:ai|historians?|experts?)\b|\bcaptions?\b|\bcap ?com\b|\bmagazines?\b|\bas ?11\b|\bhr ?[12]\b|\btrust\b/.test(clean(String(text).slice(0,320)))
const around=/\b(?:this|that|these|those|here|it|one|ones|photo\w*|pictures?|prints?|images?|frames?|tapes?|recordings?|voices?|sounds?|films?|videos?|radio|screens?|projector|dials?|clocks?|maps?|tables?|papers?|pages?|captions?|titles?|labels?|search\w*|embeddings?|similar\w*|models?|museum|rooms?|walls?|alarms?|step\w*|compare\w*)\b/
// Does a sentence point at something in the museum?
export const points=text=>around.test(clean(String(text).slice(0,320)))
export function typed(text,ctx){
  const first=intent(text,ctx)
  if(first&&!vague.has(first))return first
  const slip=nearly(text),again=slip&&intent(slip,ctx)
  if(again&&!vague.has(again))return again
  const s=clean(slip||text)
  return elsewhere.test(s)&&!around.test(s)||beside.test(s)?'clarify':first||again||'clarify'
}

// Speech may arrive as "59 30", four individual digits or two pairs.
// A catalogue number alone is not permission to start a walk.
function printAddress(s){
  const canonical=s.toUpperCase().replace(/^AS ?11 (\d\d) /,'AS11-$1-')
    .replace(/^S ?69 /,'S69-').replace(/^USN A11 SPLASH$/,'USN-A11-SPLASH')
  if(isFrame(canonical))return canonical
  const digits='zero one two three four five six seven eight nine'.split(' ')
  const tens='- - twenty thirty forty fifty sixty seventy eighty ninety'.split(' ')
  const words=s.split(' ')
  let id=''
  for(let i=0;i<words.length;i++){
    const word=words[i],d=digits.indexOf(word),n=tens.indexOf(word)
    if(d>=0)id+=d
    else if(word==='oh')id+='0'
    else if(n>=2){
      id+=n
      const unit=digits.indexOf(words[i+1])
      if(unit>0){id+=unit;i++}else id+='0'
    }else if(/^\d+a?$/.test(word))id+=word.toUpperCase()
    else return null
  }
  return address(id)?id:null
}

// Resolve photo requests before narrative, spatial and playback keywords.
// “In front of me” and “again” often describe the prints, not a direction
// or a recording. Keep subject names within the reviewed search vocabulary.
function photoRequest(request,ctx){
  const cmd=request.match(/^(show|see|find|search for|bring(?: up)?|float|lift|pull up|fetch|give|display)(?: me| us)? (.+)$/)
  if(!cmd){
    if(/^(?:use (?:the |your )?(?:image )?embeddings?|more like (?:this|that)(?: one)?|(?:similar|related) (?:photos|images|pictures|prints|photographs))$/.test(request))return 'show_related'
    return
  }
  const query=cmd[2].replace(/(?: (?:again|over here|closer|to me|to us|in the air|in front of (?:me|us)|(?:(?:by )?using|with) (?:the |your )?(?:image |photo )?embeddings?))+$/,'')
    .replace(/^(?:(?:a few|some|a|an|the|those|these|my|more|other|three|floating) )+/,'')
    .replace(/\b(?:photographs?|photos?|pictures?|images?|prints?|shots?)\b/g,'photo')
  const picture=/\bphoto\b/.test(query)
  const target=query.replace(/^photo(?: of| with)?(?: the)?(?: |$)/,'').replace(/ photo$/,'')
  if(!target&&picture){
    if(ctx.room===rooms.photographs||/\b(?:floating|bring|float|lift|embeddings?)\b/.test(request))return 'show_related'
    return 'go_photographs'
  }
  if(/^(?:(?:something |visually |most )?(?:similar|closest|nearest|related)(?: three)?|embeddings?|visual matches)$/.test(target)||
     /^(?:(?:that look |similar photo )?like |(?:most |visually )?(?:similar|related)(?: photo)? (?:to|for) )(?:this|that)(?: one)?$/.test(target)||
     query==='photo and title matches'||
     picture&&/^(?:this|that)(?: one)?$/.test(target))return 'show_related'
  const names={'lunar surface':'surface','moon surface':'surface','lunar lander':'lunar module',
    'earth rise':'earthrise','crater':'craters','shadows':'shadow','footprints':'footprint',
    'boot':'footprint','bootprint':'footprint','bootprints':'footprint','rocket launch':'launch'}
  const subject=Object.hasOwn(names,target)?names[target]:target
  if(subjects.includes(subject))return 'show_'+subject
  if(/^(?:(?:team|people) (?:on (?:the )?(?:ground|earth)|in houston)|ground team|houston|mission control)$/.test(target))return 'show_houston'
  if(/^(?:crew|flight crew|crew members|astronauts?|cabin|spacecraft|team in space)$/.test(target))return 'show_crew'
  if(/^(?:flight )?controllers?$/.test(target))return 'show_controllers'
  if(/^(?:team|people)$/.test(target))return 'team'
}

function trackingIntent(s,ctx){
  const request=s.replace(/^(?:(?:please|could you|can you|could we|can we|would you|lets|let us|id like to|i would like to|i want to|now) )+/,'').replace(/ please$/,'')
    .replace(/^(?:use|using|with) (?:the |your )?(?:image |photo )?embeddings?(?: search)? (?:to |and )?(?=show|bring|float|find|lift|pull)/,'')
  if(/^(?:resume|continue|keep) (?:(?:the |our )?(?:walk|route|journey)|walking)(?: from here)?$/.test(request)||
     ctx.paused&&/^(?:continue to (?:guide|walk)|(?:keep|continue) (?:guiding|walking)) (?:me|us)(?: through (?:the |this )?(?:museum|room|gallery))?(?: from here)?$/.test(request)||
     ctx.paused&&/^(?:resume|continue|keep going|go on|(?:pick up|continue|resume) (?:from )?where we left off|(?:resume|continue) (?:our |the )?tour)$/.test(request))return 'resume_walk'
  if(/^(?:(?:go|head|walk|(?:walk|guide|take|lead|bring) (?:us|me)) (?:back )?(?:to|into) |visit |enter )?(?:the )?(?:photo room|photo gallery|photograph gallery)$/.test(request))return 'go_photographs'
  if(/^(?:walk|take|guide|lead) (?:me|us) (?:through|around) (?:this |the )?(?:room|museum|gallery)(?: from here)?$/.test(request))return 'follow_story'
  if(/^(?:(?:yeah|yes) )?(?:lets |let us )?(?:see|show(?: me| us)?|bring(?: me| us)?|look at) (?:photos? of |photographs of )?(?:the |his |their |armstrongs )?first steps?(?: on the moon)?$/.test(request))return 'show_first_steps'
  const followup=ctx.kind==='related'||ctx.kind==='team'||series.includes(ctx.kind)
  const photo=photoRequest(followup?request.replace(/^(?:how about|what about|and) /,'show '):request,ctx)
  if(photo)return photo
  if(followup&&/^(?:show (?:me |us )?)?how (?:are |were )?(?:these|they|the (?:photos|photographs|prints)) (?:are |were )?(?:chosen|picked|selected|ranked)$/.test(request))return 'why'
  const comparison=ctx.sight?.anchor
  if(/\b(?:marks?|marked|marking|tagged|labels?|labelled|labeled|highlighted|highlight|reticle)\b/.test(request)&&/^(?:what|which|where|who|read|describe|explain|tell|whats|whos)/.test(request)){
    const side=request.match(/\b(left|right|middle|centre|center|ahead)\b/)?.[1]
    return !side?'marks':side==='right'||side==='left'?'mark_'+side:'mark_ahead'
  }
  if(/^(?:show (?:me|us) (?:what you see|what youre seeing|your view|the labels|how you see(?: (?:this|the) room)?)|scan(?: (?:this|the) room| around| here)?|turn on (?:the )?(?:labels|overlay)|label (?:this|the) room)$/.test(request))return 'scan'
  if(/^(?:hide|clear|remove|switch off|turn off) (?:the |your )?(?:labels|overlay|annotations|lines|scan|connections)$/.test(request))return 'unscan'
  if(/\b(?:what|which|where)\b.*\b(?:just pass|just see|just looking at|just passed|walk past|last print|last photo|passed a moment ago|we passed|last one|i passed|just looked at)\b/.test(s))return 'passed'
  if(/^(?:go back to|return to|take (?:me|us) (?:back )?to|revisit|find) (?:that |the )?(?:previous|last|one |photo |print |photograph |what we ).*(?:print|picture|photo|photograph|passed|just saw|walked past|looking at)$/.test(request))return 'return_passed'
  if(/^(?:how (?:much )?(?:far|further|farther|long) (?:now|to go|is left|is it|until we get there)|where are we (?:going|headed|heading)|are we there yet)$/.test(s))return 'progress'
  if(comparison&&/^(?:why\b|how (?:does|did|do|far|many)\b|what (?:makes|did the model)\b|explain\b|what about the (?:rank|score))/.test(request)&&
    /^(?:why|why that one|how far apart)$|\b(match|one|these|those|apart|rank|image|print|photographs?|photo|result|search|different|title|points|choose|model|connection)\b/.test(request))return 'explain_match'
  const info=request.match(/^(?:where is|wheres|what is|whats|tell (?:me|us) about|describe|how do (?:i|we) find) (?:the )?(?:frame|picture|photograph|photo|print|exposure) (?:number )?(.+)$/)
  if(info){
    const id=printAddress(info[1])
    if(id)return 'info_'+id
    if(/^\d/.test(info[1]))return 'clarify'
  }
  const number=request.match(/^(show(?: me| us)?|bring(?: up)?(?: me| us)?|float|lift|pull up|find|see|walk (?:me |us )?to|go to|take (?:me|us) to|lead (?:me|us) to|locate|visit) (?:the )?(?:(exposure|frame|photo|photograph|image|print|picture) (?:number )?)?(.+)$/)
  if(number){
    const [,verb,label,words]=number
    const lift=/^(?:show|bring|float|lift|pull)/.test(verb)
    const id=printAddress(words.replace(/ (?:to me|to us|over here|in front of (?:me|us))$/,''))
    if(id&&(id!=='1202'||label))return (lift?'bring_':'locate_')+id
    if(label&&/^\d/.test(words)||/\b\d{4,5}\b.*\b\d{4,5}\b/.test(words))return 'clarify'
  }
  if(/^(?:show(?: me| us)? |trace |draw |compare )?(?:the |its |all )?(?:connections|neighbours|neighbors|linked prints|related (?:prints|photos|photographs)|matches|relationships)(?: (?:to|for|of) (?:this|it|that|this print))?$/.test(request)||/^(?:how (?:are these|is this) (?:connected|related)|what connects (?:them|these)|what is this connected to)$/.test(request))return 'links'
  const to=request.replace(/^(?:take (?:me|us) to|go to|walk (?:me |us )?to|find|show(?: me| us)?|follow|visit|bring (?:me|us) to|try|use|what about|how about) /,'')
    .replace(/^(?:go|take me|take us) back to /,'back to ').replace(/^(?:its|that|this|the) /,'')
  if(comparison){
    if(/^(?:title|caption|text)$/.test(to))return 'title_peer'
    if(/^(?:image|visual|whole image|image only|nearest image)$/.test(to))return 'image_peer'
    if(/^(?:next (?:one|image|frame|print|picture|photograph)|next on (?:the )?(?:roll|film))$/.test(to))return 'next_exposure'
  }
  if(/^(?:(?:original|actual|physical) (?:print|mount|photograph|photo)|(?:it|this|this one|that one|this print) on the wall|wall copy)$/.test(to))return 'mount'
  if(/^(?:back to (?:our |the )?(?:starting|first|original) (?:print|photo|frame)|return to (?:the )?anchor)$/.test(to))return 'origin'
  if(/^(?:next (?:exposure|on the roll)|following exposure)$/.test(to))return 'next_exposure'
  if(/^(?:preceding|previous) (?:exposure|frame|on the roll)$/.test(to))return 'prev_exposure'
  if(/^(?:(?:dino(?: v?2|v2| two| v two)?|nearest visual|closest visual|nearest image|visual|image) (?:match|neighbou?r)|dino(?: ?v?2| v two| two)?)$/.test(to))return 'image_peer'
  if(/^(?:title match|nearest title|caption match|sig ?lip(?: 2| two)?(?: match)?)$/.test(to))return 'title_peer'
  if(/^(?:paired print|partner|companion print|linked print)$/.test(to))return 'partner'
  if(/^(?:nearest|closest|most similar) (?:image|photograph|picture|photo|print)$/.test(to))return 'image_peer'
  if(/^(?:geometric match|overlapping (?:print|frame|photograph|image))$/.test(to))return 'overlapping'
  if((ctx.sight?.tracking||ctx.sight?.frame)&&!ctx.frames?.length&&/^next (?:picture|frame|print|photograph)$/.test(to))return 'next_exposure'
}

// Words that only sound like a direction: “right now”, “what did they leave behind?”,
// “is anything left up there?”, “how much fuel was left?”
const remains=new RegExp('\\b((?:i|we|you|they|he|she|crew|astronauts|men|people|somebody|nobody|everybody|armstrong|aldrin|neil|buzz|eagle|nasa|anything|something|nothing|everything|things?|parts?|stuff|was|were|'+
  'how (?:much|many) \\w+(?: (?:is|are|was|were))?|did (?:they|he|it) have|(?:is|are|whats|still)(?= left (?:on the (?:moon|ground|surface)|up there|out there|over\\b|of (?:eagle|apollo|them\\b|the (?:lander|lunar|ship|spaceship|spacecraft|rocket|mission|crew)\\b)))) )left\\b'+
  '(?! (?:off|hand|side|wall|door|one|print|photo\\w*|picture|image)\\b)(?! of (?!eagle|apollo|them\\b|the (?:lander|lunar|ship|spaceship|spacecraft|rocket|mission|crew)\\b))','g')
const undirected=s=>s.replace(/\bright (?=(?:now|away|then|after|before)\b)/g,'').replace(/\b(leave|leaves|leaving|left)((?: \w+){0,6}?) behind\b(?! (?:me|us|it|you|that|this|the)\b)/g,'$1$2').replace(remains,'$1remaining')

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
  // Only an open question gives a bare yes or no a meaning.
  if(ctx.asking){
    if(/^(?:oh |well )?(?:yes|yeah|yep|sure|of course|please do|okay|ok|go ahead)(?: please| lets| it is| i do)?$/.test(s))return 'answer_yes'
    if(/^(?:oh |well )?(?:no|nope|nah|not now|not really|no thanks|no thank you)(?: it isnt| i dont)?$/.test(s))return 'answer_no'
    // Houston has been asked for a reading. See call.js.
    if(/^call\.(?:ask|second)$/.test(ctx.asking)){
      if(/^(?:its |thats |were |we are )?(?:a )?(?:no ?go|abort)(?: houston| eagle)?$/.test(s))return 'answer_no'
      if(/^(?:its |thats |were |we are )?(?:a )?go(?: go)*(?: on that alarm| for landing| houston| eagle)*$/.test(s))return 'answer_yes'
    }
  }
  if(/\b(?:dont|do not|didnt|did not|never|not) (?:\w+ ){0,3}(?:stop|end|finish|leave)\b/.test(s))return ctx.paused?'resume_walk':null
  if(/^(?:please )?(?:end|finish|close) (?:the |our |this )?(?:visit|guide|voice session|tour)$/.test(s))return 'end_visit'
  if(/^(?:turn )?auto ?walk on$/.test(s))return 'walk_on'
  if(/^(?:turn )?auto ?walk off$/.test(s))return 'walk_off'
  if(/^(?:please )?pause (?:our |the )?walk$/.test(s))return 'pause_walk'
  if(/^(?:please )?(put ((the |these |those |all the )?(photographs|pictures|photos|prints)|them( all)?) (away|back)|dismiss (the )?(prints|photos))$/.test(s))return 'dismiss_prints'
  if(/^(?:(?:please|can you|could you|can i|i want to|how do i) )*(?:(?:turn off|switch off|mute|stop|silence) (?:(?:the|these|those|all|all the) )?(?:background |room )?(?:radios?|voices?|audio)|(?:turn|switch) (?:(?:the|these|those|all the) )?(?:background |room )?(?:radios?|voices?|audio) off)$/.test(s))return 'radio_off'
  if(/^(?:(?:please|can you|could you|can i|i want to|how do i) )*(?:(?:turn on|switch on|unmute|start|resume|bring back) (?:(?:the|these|those|all the) )?(?:background |room )?(?:radios?|voices?|audio)|(?:turn|switch) (?:(?:the|these|those|all the) )?(?:background |room )?(?:radios?|voices?|audio) (?:back )?on)$/.test(s))return 'radio_on'
  if(/^(?:list|show me|what|which|can you list|what can i listen to|what can i hear)\b/.test(s)&&
    /\b(recordings|audio clips|radio clips|tapes|channels|can i (?:hear|listen to))\b/.test(s))return 'recordings'
  if(/^(?:(?:please|can you|could you|let me|lets|can i|i want to) )*(?:play|listen to|hear)\b/.test(s)&&
    !/\b(dont|not|never|without|they heard|they hear|film|video|movie|recordings|again|rooms?|photographs?)\b/.test(s)){
    if(/\b(other channel|echo|relay|hr2 28)\b/.test(s))return 'hear_echo'
    if(/\b(first steps?|small step|giant leap)\b/.test(s))return 'hear_step'
    if(/\b(collins|columbia|command module)\b/.test(s))return 'hear_columbia'
    if(/\b(earth|window|hr1 15)\b/.test(s))return 'hear_earth'
    if(/\b(houston|reply|response|answer)\b/.test(s))return 'hear_reply'
    if(/\b(radio|recording|tape|alarm|1202|request)\b/.test(s))return 'hear_request'
  }
  if(/^(?:please )?dismiss (?:the )?(?:labels|overlay|connections)$/.test(s))return 'unscan'
  // “Why did they stop going to the Moon?” asks nobody to stop.
  if(/\b(stop|cancel|enough|nevermind|never mind|dismiss|quiet)\b/.test(s.replace(/\bnext stop\b/g,''))&&!/^(?:why|when|how|did|was|were)\b.*\b(?:they|he|people|humans?|nasa|moon)\b/.test(s))return 'stop'
  if(/\b(stay|wait|dont move|hold still)\b/.test(s)&&!/^(?:how|when|where|why|who|what|did|do|does|was|were)\b/.test(s))return /again|replay/.test(s)?'again':'stay'
  // Only a clear correction can replace a negation. A passing reference is
  // insufficient authority for movement, even with a planner enabled.
  s=s.split(/\b(?:actually|i meant|i mean|instead(?= show me))\b/).at(-1).trim()
  s=s.replace(/\b(?:(?:image |photo |vector )?embeddings?|vector|image|picture) (?:room|gallery|space|hall)\b/g,'photo room')
    .replace(/\b(?:room|gallery|hall) of embeddings\b/g,'photo room')
  s=s.replace(/^(?:(?:oh |all )?right (?!side|hand|now|there|one|print|photo)|okay |ok |hey |so |well |um |uh )+/,'')
  if(ctx.kind==='team'&&/^(?:no|yes) (?:the )?(?:crew|controllers|houston|ones on the ground)$/.test(s)||
    /^no (?:the )?(?:other side|opposite side|one on the (?:left|right))$/.test(s))s=s.replace(/^(?:no|yes) /,'')
  if(/\bcollins\b/.test(s)&&!/\b(?:no|never|not|dont|without|except|avoid|exclude|craters?)\b/.test(s))return 'seek_collins'
  if(/^(?:so |and |but )?(?:who(?:s| is| was)? (?:missing|not (?:here|there|in (?:the|these|any) (?:pictures?|photos?|photographs?|prints?)))|(?:who(?:s| is| was)|wheres|where is|where was|find|show me) the (?:third|other|missing) (?:man|astronaut|crew ?member|one of them)|who (?:stayed|was left|remained|had to stay) (?:behind|in orbit|up there))$/.test(s))return 'seek_collins'
  s=undirected(s)
  if(/\b(rover|all three|everyone together|three together)\b/.test(s))return 'refuse'
  // A sentence with a denial never triggers what it names. If it names nothing
  // the guide can do, it is conversation and not a forbidden request.
  const denial=/\b(?:no|never|not|dont|do not|without|except|avoid|exclude|nobody|cant|cannot|wont)\b/
  if(denial.test(s)){
    if(/^(?:no|without|except|avoid|exclude|nobody)\b/.test(s))return 'refuse'
    if(/^i (?:really |still |just )?(?:dont|do not|cant|cannot|never|have never|am not) (?!want|wish)/.test(s))return null
    const rest=s.replace(new RegExp(denial.source,'g'),' ').replace(/\s+/g,' ').trim()
    const named=rest?intent(rest,{...ctx,asking:null}):null
    return named==='go_outside'?'stay':named&&named!=='clarify'?'refuse':null
  }
  // In another room “this photograph” is one of the prints.
  if(outward.test(s)&&(ctx.room===rooms.shadow||!/\bth(?:is|at)\b/.test(s)))return 'go_outside'
  const sight=exhibitRequest(s)
  if(sight)return sight
  if(/(?<!\bwatch )\b(?:my|our|your) (?:own )?shadows?\b(?! out there\b)|\bis that me\b/.test(s))return 'own_shadow'
  const tracking=trackingIntent(s,ctx)
  if(tracking)return tracking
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
  if(/\b(left and right|right and left|both sides|around (us|me)|where are we|where am i|whats here|what room|what can (i|we) see(?!.*\b(?:left|right|behind|ahead)\b)|whats in (here|this room)|(whats|what is) (going on|happening) (around )?here)\b/.test(s))return 'survey'
  // Nobody needs a map of the rooms for this.
  if(/^how (?:long|many (?:days|hours))\b.*\b(?:moon|fly|flew|flight|space|tranquil\w*)\b/.test(s))return null
  if(/\b(layout|floor plan|map|what rooms|which rooms|(?:best|biggest|nicest|coolest|most beautiful) room|how (?:big|large) is (?:this|the|your) (?:museum|place|building)|how many rooms|other rooms|how .*rooms connect|^what(?:s| is) investigations$|how (?!did\b).*get to|way out)\b/.test(s))return 'layout'
  if(/\b(look at (it|that|this)|turn (towards?|to|around)|face (it|that))\b/.test(s)&&!/\b(if|what|where|why|which|left|right|behind|ahead)\b/.test(s))
    return s.includes('turn around')?'turn_behind':'turn_there'
  if(/\b(take (me|us) there|go there|lets go there|walk there|go (over )?to (it|that)|take (me|us) to (it|that|this one)|lets go (see|look at) (it|that))\b/.test(s)&&!/\b(left|right|ahead|behind|what|if)\b/.test(s))return 'there'
  if(/\b(what (am i|are we|are you) (looking at|seeing|facing)|whats (that|this)( here)?$|describe (this|that)|what is (that|this)( here)?$|in my sights)\b/.test(s))return 'inspect'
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
  // The museum has one good answer to this, and it is the alarm.
  if(/^(?:and )?(?:what (?:was|is) the (?:most (?:dangerous|critical|exciting|difficult|dramatic)|scariest|riskiest|hardest) (?:moment|part|thing|point|minute)|(?:what|did (?:any|some)thing|what else) (?:went|go|goes) wrong|(?:was|were) there (?:(?:a|any|some) )?(?:problems?|trouble|danger|emergenc(?:y|ies)))(?: .*)?$/.test(s)&&!/\bhere\b/.test(s))return 'alarm_story'
  if(/\b(story|stories|something interesting|something surprising|what happened|what was|why|explain|tell (me|us) about|whats|what is)\b/.test(s)){
    if(/\b(alarm|1202|twelve oh two|1201|landing|landed|23 seconds)\b/.test(s))return 'alarm_story'
    if(/\b(?:5930|5931|sliver|panorama)\b|^(?!.*\b(?:visors?|foil|eagle|lander|lunar module|lm|legs?|wrapp\w*)\b).*\bgold\b/.test(s))return 'photo_story'
    if(/\b(earth|window|relay|echo|missing voice)\b/.test(s))return 'earth_story'
    if(/\b(story|stories|something interesting|something surprising|what happened)\b/.test(s))return 'story'
  }
  if(series.includes(ctx.kind)||ctx.kind==='team')s=s.replace(/^(?:what about|how about|now show me) /,'')
  if(/\b(replay|again|repeat that)\b/.test(s)&&!/^(?:when|why|will|did|are|is)\b.*\b(?:go|going|come|coming|return|fly|flying|land|walk)\b/.test(s))return 'again'
  if(/\b(go back|take me back|undo|previous room)\b/.test(s)&&!/\bmoon\b/.test(s))return 'back'
  if(/\b(another room|another gallery|next room|somewhere else|surprise me)\b/.test(s))return 'another'
  if(/\b(how do|how did|why|embeddings?|similarity|model)\b|^how does (?:the |this |your )?(?:picture |photo |image )?(?:search|comparison|matching)\b/.test(s))return 'why'
  if(/\b(what is|tell me about|explain|how does|who is|where is|where are|tell me more)\b/.test(s))return 'detail'
  if(/\b(beyond the photograph)\b/.test(s)&&/\b(go|visit|take|walk)\b/.test(s))return 'go_overlap'
  if(/\b(i saw|i liked|i visited|reminds me|i remember|talked about|we saw|i watched|i heard)\b/.test(s))return 'clarify'
  if(/^(?:(?:please|could you|can you|take me to|show|me|us|the|1202|alarm|transcript) )*(?:timeline|infographic|time line|page 31[24])(?: please)?$/.test(s))return 'go_alarm'
  // Neither what was said out there nor who hears the visitor is one of the six tapes.
  if(/\bwhat did they say\b.*\b(?:on the moon|about (?:the moon|it)|out there|outside)\b|\b(?:music|songs?)\b|\bhear (?:me|us|my)\b|\bhear\b.*\b(?:on|in) (?:the moon|space)\b/.test(s))return null
  if(/\bhouston\b.*\b(?:when|after|as) (?:they|eagle|the eagle|he) (?:\w+ )?(?:land\w*|touch\w*)\b/.test(s))return null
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
  // The fixed 5930 exhibit is a separate study. A generic follow-up
  // should never replace an active gallery subject with that example.
  const current=hasGallerySubject(ctx)&&!/\b593[01]\b/.test(s)
  if(/\b(point out|show me the match|line up|trace|draw|register the|mark (?:it|the))\b/.test(s))return current?'links':'match'
  if(/\b(left|first one|first print|top one|top print|top)\b/.test(s))return 'left'
  if(/\b(middle|center|centre|second one)\b/.test(s))return 'middle'
  if(/\b(right|last one|third one|bottom one|bottom print|bottom)\b/.test(s))return 'right'
  if(/\b(next (?:one|image|print|frame|picture|photograph)|roll|sequence|5931)\b/.test(s))return current?'next_exposure':'show_next'
  if(/\b(title|titles|caption|captions|text)\b/.test(s))return current?'show_related':'show_title'
  if(/\b(overlap|geometry|panorama|stitch)\b/.test(s))return current?'links':'show_overlap'
  if(/\b(whole image|image only|visual match|compare|5930|nearest|similar|closest)\b/.test(s))return current?'show_related':'show_image'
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

// “Look at the portrait” names one exhibit. “Look at the photo” does not.
const named=[
  [/(?:portrait|visor|(?:big |large )?(?:photo|picture|photograph) of (?:buzz )?aldrin|buzz aldrins (?:portrait|visor))/,'portrait'],
  [/(?:two |small )?contact prints/,'prints'],[/(?:transcript(?: stand| pages?)?|reading stand)/,'papers'],
  [/(?:film |big |projection )?screen/,'screen'],[/(?:film )?projector/,'projector'],[/(?:tape )?deck/,'deck'],
  [/(?:surface |descent )?receivers?/,'receiversEast'],[/red dial/,'dial24'],[/(?:program )?alarm monitor/,'alarmMonitor'],
  [/(?:tape )?directory/,'directory'],[/(?:big |large )(?:picture of |photo of |print of )?earth(?: print)?|earth print/,'earthPrint']
]
function exhibitRequest(s){
  const m=s.match(/^(?:(?:please|can you|could you|can we|could we|lets|let us|i want to|id like to|i would like to|now) )*(?:look at|see|show (?:me|us)|go (?:over )?to|walk (?:me |us )?(?:over )?to|take (?:me|us) to|bring (?:me|us) to|find|visit|go and see) (?:the |that |this )?(.+?)(?: please)?$/)
  if(!m)return null
  for(const [name,id] of named)if(new RegExp('^(?:'+name.source+')$').test(m[1]))return 'see_'+id
  return null
}

// “Show me the Moon” asks for prints. “Take me to the Moon” asks for the way.
const asks='(?:(?:please|can|could|would|may|you|we|i|lets|let|us|me|want|wanna|like|love|id|to|now|and|so|how|do|does|is|it|possible|what|happens|if|when|that|try|there|a|any|way|really|actually|even|just) )*'
const print='(?:(?:the|that|this|your) )?(?:(?:big|large|huge|aldrin|visor) )*(?:photo(?:graph)?|picture|portrait|image)'
const place='(?:the (?:moon|lunar surface|landing site|moons surface|surface(?: of the moon)?|sea of tranquil+ity)|tranquil+ity(?: base)?)'
const outward=new RegExp('^'+asks+'(?:'+[
  '(?:take|bring|fly|send|lead|walk|guide|get|beam|put) (?:me|us) (?:up |back )?(?:to|on|onto|out to|out onto) '+place,
  '(?:take|bring|send|lead|let|get|walk|guide) (?:me|us) (?:go )?(?:outside|outdoors|out there)',
  '(?:go|get|walk|step|head|fly|travel|come|run|jump|land|be|stand|walking|going) (?:up |back |around |straight )?(?:to|on|onto|out to|out on|out onto|over|across) '+place,
  '(?:go|get|walk|step|head|come|run|be|going) (?:back )?(?:outside|outdoors|out there)',
  '(?:show|let) (?:me|us) (?:see )?(?:the )?(?:(?:moon )?landing site|sea of tranquil+ity)',
  '(?:show|let) (?:me|us) (?:see )?'+place+' (?:(?:as|how|what) it (?:is|looks)(?: like)? )?(?:now|today|nowadays|these days|at this (?:very )?(?:minute|moment))',
  '(?:go|get|walk|step|climb|jump|come) (?:right |straight )?(?:into|through|in|inside) '+print,
  '(?:open|opens|unlock|enter) (?:up )?'+print+'(?: opens?)?',print+' opens?',
  '(?:(?:where|wheres|find|show|which)(?: (?:is|me|us|way))* )?(?:the|a|that|this|your) (?:doors?|doorway|way|exit|entrance|path|road|gate|portal|stairs|lift|elevator)(?: (?:is|out|back|that (?:leads|goes)))* (?:to|onto|out to|out onto) (?:the outside|outside|'+place+')',
  '(?:visit|enter|reach) '+place,'show (?:me|us) tranquil+ity base','(?:do )?(?:a |the )?moon ?walk','(?:back )?to the moon','(?:back )?outside'
].join('|')+')(?: (?:please|now|again|too|myself|today|up|for (?:me|us)|for a (?:walk|while|bit)|together|with (?:you|me)|on foot|from here|as well|here|in here|in (?:this|the|your) (?:museum|game|website|app)))*$')

function hasGallerySubject(ctx){
  return ctx.room===rooms.photographs&&!['image','title','overlap','next'].includes(ctx.kind)&&
    !!(ctx.frames?.length||ctx.sight?.anchor||ctx.sight?.frame||ctx.sight?.tracking)
}

// Restrict discretionary interpretation to plausible actions at this stop.
// The service may always ask a question instead of moving the visitor.
export function candidates(ctx){
  const can=['clarify','help','detail','why',...observations]
  if(ctx.sight){
    can.push('scan','unscan','links')
    if(ctx.sight.anchor)can.push('explain_match')
  }
  if(ctx.kind==='team')can.push('show_houston','show_crew','show_controllers')
  if(ctx.frames?.length)can.push('left','middle','right','carry')
  if(hasGallerySubject(ctx))can.push('show_related')
  else if(ctx.frames?.length)can.push('show_image','show_title','show_next')
  if(ctx.room===rooms.descent||ctx.room===rooms.alarm)can.push('request','reply')
  if(ctx.room===rooms.tapes)can.push('earth','echo')
  if(ctx.room===rooms.shadow)can.push('play')
  if(ctx.cue)can.push('again')
  if(ctx.asking)can.push(...replies)
  return can
}
