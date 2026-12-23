import {answers,lines} from './friend-lines.js'
import {clean} from './guide-intent.js'

// Plain human sentences, resolved before the command grammar. Nothing here
// claims a fact about the mission. Those live in the reviewed line files.
export const tidy=text=>clean(String(text).slice(0,320))
// What people say to a friend and not to a museum. The radio on the Moon answers it
// with the same words: see guide-outside.js. The first two are about somebody who
// needs more than a friend that is a program.
export const asides={
  harm:{ask:/\b(?:(?<!can i )(?:kill|hurt|harm|cut)(?:ting|ing)? myself|(?:cut|cutting|slit|hurt) my (?:wrists?|arms?|veins?)|suicid\w*|end (?:my life|it all)|i (?:just |really )?(?:want to|wanna) (?:die|be dead)|wish i (?:was|were) dead|better off dead|(?:dont|do not) want to (?:live|be alive|exist)|no reason to live|emergency number|(?:whats|what is|theres|there is|see|is there) (?:the|no|any) (?:point|sense|reason) (?:of|in|to) (?:living|live|life|being alive|go(?:ing)? on)|life (?:is|has) (?:pointless|meaningless|worthless|not worth \w+|no (?:meaning|sense|point))|jump(?:ing)? (?:off|from|out of) (?:a|an|the|my|this) (?:bridge|building|roof|balcony|window|cliff|tower)|(?:in front of|under) (?:a|the) (?:train|bus|truck)|(?:took|taken|swallowed) (?:too many|all (?:my|the|of the)|a lot of|some) (?:pills|tablets|medicine|medication|poison)|overdos\w*|(?:he|she|my \w+|someone|somebody|baby) (?:(?:is not|isnt|has stopped|stopped|is no longer) breathing|(?:just |has |is )?(?:passed out|collapsed|unconscious))|(?:theres|there is) a fire|(?:house|room|kitchen|building|home) is (?:on fire|burning)|(?:im|i am|is) bleeding)\b|^(?!(?:did|does|was|were|had|who|why|how|when|what|is|are)\b).*\b(?:heart attack|ambulance|needs?(?: \w+)? (?:doctor|police)|(?:get|call)(?: \w+){0,2} (?:doctor|police|911|112|999)|(?:this is|its|it is|have|got) an emergency)\b|^emergency$/,
    text:'I’m only a program, and this needs a person. Please tell somebody near you, or call the emergency number where you are.'},
  // Not an emergency yet, and still nothing for a program alone.
  trust:{ask:/\bi (?:really |just )?hate (?:myself|my life|living|being (?:me|alive))\b|\b(?:im|i am|i feel)(?! not\b)(?: \w+){0,2} (?:worthless|hopeless|empty|useless|a burden|numb)$|\b(?:nobody|no one) (?:would|will) miss me\b|\bi have (?:nobody|no one|no friends)\b|\ball alone in the world\b|\b(?:im|i am|i was|i get|im getting|being) (?:being )?(?:bullied|abused|beaten|molested|raped|threatened|stalked)\b|\b(?:my \w+|someone|somebody|he|she) (?:hits?|beats?|hurts?|abuses?|touch(?:es)?|threatens?|bullies) me\b|\b(?:is|are|keeps?) (?:hurting|hitting|beating|abusing|bullying|threatening|touching) me\b/,
    text:'I’m only a program, and this needs a person. Please tell somebody you trust. If you’re in danger, call the emergency number where you are.'},
  // Perhaps a child in front of a big screen. The page knows nobody around it.
  lost:{ask:/^(?!where did my friends? walk\b)(?:(?:hello|please|help|hey) )*(?:where(?:s| is| are| did)|(?:i )?(?:cant|cannot|can not) find|(?:i|i have|ive) lost|have you seen|(?:did|do) you (?:see|know where)|(?:can|could|will|would|please) (?:you )?(?:please )?(?:call|phone|ring|get|find|bring)) my (?:m[uo]m(?:my)?|mam?a|mother|dad(?:dy)?|papa|father|parents|grand(?:ma|pa|mother|father|parents)|brother|sister|son|daughter|kids?|child(?:ren)?|wife|husband|family|friends?|teacher|class|group)\b(?! (?:foot ?(?:prints?|steps?)|prints?|tracks?|trail|pictures?|photos?|photographs?|link)\b)(?!.*\b(?:in|on|from|of) (?:the|this|that) (?:photo\w*|picture|film|tape)).*$|^(?:im|i am) lost (?:in|at) the (?:mall|store|shop|museum|city|street|station|airport)\b.*$/,
    text:'I can’t see anybody from in here. If you need help, ask somebody near you.'},
  // The page has no way to know what lights do to somebody. It says what it was built to.
  flash:{ask:/\b(?:epilep\w*|seizures?|photosensitiv\w*|strobe)\b|^(?:does|do|is|are|will|has|have|any)\b(?!.*\b(?:eagle|lander|lamp|beacon)\b).*\b(?:flash(?:es|ing)?|flicker(?:s|ing)?)(?: (?:lights?|images?|pictures?|effects?))?(?: (?:here|a lot|in here|out here|in this|in it))?$/,
    text:'I can’t promise you that. Nothing here is made to flash more than three times a second, but old film can flicker. If lights make you ill, have somebody with you, and stop as soon as something feels wrong.'},
  // What moves on the screen can make somebody ill. There is a switch for it.
  motion:{ask:/\b(?:im|i am|i feel|feeling|makes? me|getting|i (?:get|got))(?! not\b)(?: \w+){0,2} (?:dizzy|nauseous|queasy|(?:sea|motion|car)sick)\b|^(?!.*\b(?:they|he|did|was|were|crew|astronauts?|neil|armstrong|buzz|aldrin|collins|not)\b).*\b(?:motion|sea) ?sick\w*|^(?!.*\b(?:they|he|did|was|were|crew|astronauts?|neil|armstrong|buzz|aldrin|collins|not)\b).*\b(?:nausea|vertigo)\b/,
    text:'Then take a break, and look away from the screen. The pause page can turn the motion down. If it doesn’t pass, tell somebody near you.'},
  well:{ask:/\bi (?:cant|cannot|can not) breathe?\b|\b(?:panic|asthma) attack\b|\bfeel like (?:throwing up|vomiting|puking)\b|\b(?:going|about) to be (?:sick|ill)\b|\b(?:trouble|difficulty|problems?) breathing\b|\b(?:im|i am|i feel|feeling|makes? me|getting|i (?:get|got))(?! not\b)(?: \w+){0,2} (?:sick|dizzy|nauseous|ill|unwell|faint|queasy|seasick)\b|\bmy (?:head|eyes?|neck|stomach|tummy|belly|chest|back|ears?)(?: \w+)? (?:hurts?|aches?|spins?|spinning)\b|\bheadache\b|\b(?:going to|gonna|want to|need to|have to|might) (?:throw up|vomit|puke|pass out)$/,
    text:'Then take a break, and look away from the screen. If it doesn’t pass, tell somebody near you.'},
  rest:{ask:/^(?:(?:i|we) (?:need|want|have) (?:to )?(?:pee|poo|poop|(?:a )?(?:break|rest|nap|drink|coffee|snack)|(?:go to )?the (?:toilet|bathroom|loo|restroom)|use the (?:toilet|bathroom)|(?:take|have) a (?:break|nap|rest)|eat(?: something)?|drink(?: something)?|sleep|rest)|(?:im|i am|i feel)(?! not\b)(?: \w+){0,2} (?:hungry|thirsty|tired|sleepy|exhausted)|(?:(?:how )?(?:do|can|could) i )?(?:pause|(?:take|have) a (?:break|rest))|(?:can|could|may) (?:i|we) go to the (?:toilet|bathroom|loo|restroom)|(?:is there|where is|wheres|where are)(?: (?:a|the|any))? (?:toilets?|bathrooms?|restrooms?|loo))(?: (?:now|this|it|the game|here|in here|please))*$/},
  // Everything that can be set is on the page where one pauses.
  menu:{ask:/^(?:(?:please|the|a|open|show|me|where|wheres|is|are|how|do|can|could|i|get|to|change|find|see|my|your|this) )*(?:(?:sound |game )?(?:menu|settings?|preferences)|pause (?:page|menu|screen)|sounds?|audio|volume|music)$/,
    text:'Press Escape, or hold the top left corner. That page has the settings, and everything waits for you.'},
  calm:{ask:/^(?:(?:how|can|could|do|please|i|you|to|its|it|there|is|this|the) )*(?:(?:turn|switch) (?:off|down)|reduce|stop|less|too much) (?:all the |the |all |this )?(?:motion|movements?|shaking|swaying|bobbing|animations?)(?: (?:please|here|now|effects?))*$|\b(?:screen|camera|picture|view|everything|it) (?:is )?(?:moves?|moving|shakes?|shaking|sways?|swaying|spins?|spinning) (?:too|so) (?:much|fast)\b/,
    text:'Press Escape, or hold the top left corner. “Reduce motion” is on that page.'},
  // Parents ask this. What is too much for a child, only they can say.
  kids:{ask:/^(?!.*\b(?:at once|at the same time)\b)(?!are you\b)(?!.*\b(?:moon|photo\w*|pictures?|films?|tapes?|they|crew|neil|armstrong|buzz|aldrin)\b)(?:(?:is|are|will|would)\b.*\b(?:safe|ok|okay|alright|all right|suitable|appropriate|right|good|bad|allowed|scary|dangerous|made|meant|too \w+|for)\b.*\b(?:kids?|child|children|my (?:son|daughter|baby|boy|girl|little (?:one|brother|sister))|toddlers?|years? old)\b.*|(?:is|are|will)\b.*\b(?:kids?|child|children|my (?:son|daughter|baby|boy|girl|little (?:one|brother|sister))|toddlers?|years? old)\b.*\b(?:too \w+|old enough|allowed|safe|ok|okay|scared)\b.*|(?:can|may|could|should)\b.*\b(?:kids?|child|children|my (?:son|daughter|baby|boy|girl|little (?:one|brother|sister))|toddlers?|years? old)\b.*)$/,
    text:'There are voices, sounds and a picture that moves with you. Stay with them the first time, and stop when they’ve had enough.'},
  // The voice is the only part that wants anything of a visitor.
  free:{ask:/^(?!.*\b(?:moon|fl(?:y|ying|ight)|go|get|land\w*|rocket|mission|apollo|suit|eagle|they|them)\b)(?:(?:and|so) )?(?:(?:is|are) (?:this|it|the museum|everything|you) (?:really |all |completely )?free$|(?:does|do|will) (?:this|it|i|we|the museum)\b.*\b(?:costs?|pay|charge\w*|money|register|sign (?:up|in)|log ?in|account|subscription)\b|(?:how much|what) (?:does|do|will) (?:this|it|i|the museum) (?:cost|pay)\b|(?:must|should) (?:i|we) (?:pay|register|sign up)|(?:are|will) you (?:going to )?(?:charge|bill) me|(?:is there|where is|wheres|do you have)(?: (?:a|the|any))? (?:(?:gift|museum|souvenir) ?)?(?:shop|store|souvenirs?)\b|(?:can|could|where can) (?:i|we) buy (?:some|any)?thing\b|is (?:any|every|some)thing for sale\b)/,
    text:'Nothing here asks for money or an account. Only the live voice wants a code, where there is one.'},
  // Questions about the page and the device, and not about the Moon.
  game:{ask:/^(?:(?:and|so|wait|ok) )*(?:(?:is|was) (?:this|it|that)|(?:am i|are we) in|(?:this|it) is)(?: (?:just|only|really|like|all|some|kind of))* (?:(?:a|an|the) )?(?:(?:video|computer|online|space|moon) ?)?(?:game|app)$|^what (?:kind|sort|type) of (?:(?:a|an) )?(?:game|app|site|website|place|thing|museum) (?:is|are) (?:this|it|that|we in|i in)$|^what(?:s| is) (?:this|the) (?:(?:video|computer) ?)?(?:game|app|website|site|web ?page|museum)(?: about| for| called)?$|^what (?:game|app|site|website) is (?:this|it)$|^(?:(?:and|so|but) )?(?:how (?:do|can) (?:i|we|you) (?:win|score|beat (?:this|it|the game))|(?:can|do|could) (?:i|we|you) (?:win|lose|score|fail))(?: (?:this|it|the game|here))?$|^(?:is|are) there (?:(?:a|any|some) )?(?:(?:high ?)?score|points?|levels?|goal|rules|prizes?|winner|quests?|achievements?)(?: (?:here|in here|out here|to get|to win))?$|^how many (?:points|levels|lives)(?: (?:do|have|are) (?:i|we|there)(?: have| got| left)?)?$|^what(?:s| is) (?:my (?:mission|(?:high ?)?score|goal|task|quest|job|level)|the (?:goal|aim|objective|(?:high ?)?score|point)(?: of (?:this|it|the game|all this)| here| in here| out here)?)$|^whats? (?:are )?the rules$|^how (?:long|much time) (?:does|do|will|is) (?:this|it|the|a|one|i|we)(?: (?:visit|tour|museum|game|walk|need|take|last|here|for this|for it))*$/,
    text:'It’s a museum about the first landing on the Moon. There’s nothing to win. Go where you like, and stay as long as you like.'},
  headset:{ask:/^(?!.*\b(?:they|he|them|crew|astronauts?|controllers?|man|men|woman|people)\b)(?:(?:can|could|does|do|will|would|is|how|where|should|may|i (?:have|own|use|want))\b.*\b(?:vr|virtual reality|augmented reality|oculus|meta quest|vive|vision pro)\b|(?:can|could|does|do|will|how|should|may|i want to)\b.*\b(?:use|wear|put on|play|connect|supports?|works?)\b.*\bheadsets?$|vr(?: (?:headset|mode|version))?$)/,
    text:'Not with a headset, it’s all in this one window. A game controller works, if your browser knows it.'},
  pad:{ask:/^(?!.*\b(?:they|he|them|crew|astronauts?|flight|mission|neil|armstrong|buzz|aldrin)\b)(?:(?:can|could|does|do|will|would|may|how (?:do|can)|is there|i (?:have|want|use|own))\b.*\b(?:(?:game|xbox|playstation|ps ?[345]|switch|nintendo|bluetooth|wireless) (?:controllers?|pads?)|game ?pads?|joy ?sticks?|joy ?pads?|(?:with|use|using|connect|plug in|supports?) (?:my |a |the )?controllers?)\b|(?:does|do|can|will) (?:(?:a|my|the) )?controllers? work\b)/,
    text:'Yes, if your browser knows it. The left stick walks, and the right one looks round.'},
  slow:{ask:/^(?!.*\b(?:they|he|them|crew|astronauts?|eagle|lander|tape|film)\b)(?:(?:(?:this|it|its)(?: is)? (?:(?:so|very|too|really|a bit|quite|super) )*)?slow$|.*\b(?:lags?|laggy|lagging|stutters?|stuttering|choppy|jerky|slideshow|fps|frame ?rate)\b.*|(?:(?:this|the) (?:page|game|site|museum|website|app|browser)|my (?:computer|phone|laptop|tablet|pc|mac|ipad|iphone|browser)|everything|the picture)(?: (?:is|runs|moves|gets|feels|goes|looks))?(?: (?:so|very|too|really|a bit|quite|running|extremely|just|getting))* (?:slow|slowly|frozen|stuck|hanging|buggy)|(?:(?:this|the) (?:page|game|site|museum|website|app|browser)|my (?:computer|phone|laptop|tablet|pc|mac|ipad|iphone|browser)|the picture)(?: (?:just|has|keeps|keep))* (?:crash(?:ed|es|ing)|froze|freezes|freezing|hangs))$/,
    text:'If your device has trouble with it, the picture gets coarser by itself after a while. Closing other windows can help.'},
  blank:{ask:/^(?:(?:help|hello|hey|why) )?(?:(?:i|we) (?:can )?(?:only |just )?see (?:(?:a|an|only|just|nothing but|everything) )*(?:black|white|blank|empty|dark)(?: (?:screen|page|picture|window))?|(?:i|we) see nothing(?: at all)?|(?:is )?(?:my|the) (?:screen|monitor|display|window) (?:is |has gone |went |goes |stays |turned |turns |has turned )?(?:(?:all|just|totally|completely|still) )*(?:black|white|blank|empty|dark|frozen)|(?:there is|theres) (?:nothing|no picture) on (?:my|the) screen)$/,
    text:'I can’t see your screen. If it stays like that, load this page again.'},
  code:{ask:/^(?:(?:and|but|so) )?(?:what(?:s| is) (?:the|this|that|your|my) (?:(?:access|invitation|invite|secret|voice) code|password)|(?:where|how) (?:do|can|could) i (?:get|find|have) (?:(?:a|an|the|my|one) )?(?:(?:access|invitation|invite|voice) )?(?:code|password)|(?:(?:give|send|tell) me|(?:i )?(?:want|need|dont have|do not have|have no|lost|forgot)) (?:(?:a|an|the|your|my|any) )?(?:(?:access|invitation|invite|secret|voice) )?(?:code|password)|(?:do|why do) (?:i|you|we) (?:need|have|want) (?:(?:a|an|the|any) )?(?:(?:access|invitation|invite|secret|voice) )?(?:code|password))$/,
    text:'The code is only for the live voice, and it comes from whoever runs this museum. You can type to me without one.'},
  others:{ask:/^(?!.*\b(?:moon|photo\w*|pictures?|film|eagle|lander|crew|astronauts?)\b)(?:(?:is|are) there (?:(?:any|some|other|more|real) )*(?:visitors?|players?|people|guests?)(?: (?:else|online|here|in here|out here|around|now|too))*|is (?:any(?:one|body)|some(?:one|body)) else (?:here|in here|online|playing|visiting|watching|walking)(?: (?:here|now|too))*|is (?:this|it|the museum) (?:multi ?player|single ?player)|is there (?:a )?multi ?player(?: mode)?|(?:can|could|do|does) (?:other (?:people|visitors|players)|others|any(?:one|body)(?: else)?|some(?:one|body)(?: else)?) see (?:me|us|where i \w+|what i do)|(?:can|could|may) (?:i|we) (?:play|walk|visit|come|go)(?: (?:this|it|here|round))? with (?:a friend|friends|others|other people|my (?:friends?|brother|sister|son|daughter|wife|husband|family|mum|mom|dad|kids?|children))|(?:can|could) we play(?: (?:this|it|here))? together|is my (?:m[uo]m(?:my)?|mam?a|mother|dad(?:dy)?|papa|father|parents|grand(?:ma|pa|mother|father|parents)|brother|sister|son|daughter|kids?|child(?:ren)?|wife|husband|family|friends?|teacher|class|group) (?:also )?(?:here|there|with you|in here)(?: (?:now|too))*)$/,
    text:'It’s only you and me in here. Nobody else sees where you walk.'},
  // Not everybody sees, hears and holds a mouse like the one who built this.
  reader:{ask:/\bscreen ?readers?\b|\b(?:im|i am|we are|my \w+ is)(?: (?:almost|nearly|partly|legally|half|totally|completely|a bit))* blind\b|\b(?:visually impaired|low vision|bad (?:eyes|eyesight|vision))\b|^i (?:cant|cannot|can hardly) see (?:well|much|very well|properly)$|^is (?:this|it|the museum|this museum) accessible\b/,
    text:'A screen reader reads what I write. The rest is pictures and sound, and I can take you to them. Say “take me to The Descent”.'},
  bigger:{ask:/\b(?:text|letters?|writing|font|words?|captions?|labels?) (?:is|are|s) (?:(?:way|much|far|so|too|very|really) )+(?:small|tiny|little)\b|^(?!.*\b(?:moon|sun|earth|flag|crater|eagle)\b).*\b(?:make|making)\b.*\b(?:text|letters|writing|font|words|captions|everything|it|this)\b.*\b(?:bigger|larger)\b|\b(?:bigger|larger) (?:text|letters|font|writing|words)\b|\btoo small to read\b|^i (?:cant|cannot|can hardly) read (?:this|it|that|the (?:text|words|labels?|letters|writing)|your (?:text|words)|anything|what you (?:say|write))(?: .*)?$/,
    text:'Hold Space to see a detail closer. For my words, hold Ctrl, or Command on a Mac, and press plus.',
    touch:'Rest a finger on the picture to see a detail closer. The settings of your browser can make my words bigger.'},
  pointer:{ask:/^(?!.*\b(?:doesnt|does not|isnt) work\b).*\b(?:lost|lose|find|get|free|see|wheres?|release|missing|disappeared|back)\b.*\b(?:mouse|cursor|pointer)\b|\b(?:mouse|cursor|pointer) (?:is |has )?(?:gone|stuck|locked|caught|disappeared|missing|trapped|vanished|hidden)\b/,
    text:'Press Escape, and your pointer is free again.'},
  full:{ask:/^(?:(?:how|can|could|do|does|please|i|you|is|there|a|go|make|it|this|to|in|into|turn|on|switch|have|want|the|use|get|put|show) )*full ?screen(?: (?:mode|view|please|now))*$/,
    text:'Your browser can do that. On many computers it’s the key F11.'},
  doubt:{ask:/^(?:how do you (?:work|function|know (?:all (?:that|this|of (?:that|this))|so much|everything))|who (?:wrote|writes) (?:your (?:lines|words|answers|texts?)|what you (?:say|said))|(?:can|could|do|are|will|did) you (?:\w+ )?(?:lie|lying|wrong|be wrong|making (?:this|that|it) up|make (?:\w+ )?(?:mistakes?|errors?|things up)|know everything)(?: \w+)?|are you (?:always |really |quite )?(?:right|sure|certain)(?: about (?:that|this|it))?|how (?:sure|certain) are you|what (?:do you not|dont you|do you dont) know|(?:can|should|do) i (?:trust|believe) (?:you|that|this)|(?:you are|youre) (?:wrong|lying|mistaken)|i (?:dont|do not) (?:believe|trust) (?:you|that|this)|(?:thats|that is) (?:not true|a lie|false)|says who|prove (?:it|that))$/},
  // Children say who they are, and what they want to be.
  guest:{ask:/^(?:(?:hi|hello|hey|and) )*(?:my name is|i am called|im called|call me(?! (?:back|later|again|please|now|when|if|up|at|on|home|an?|soon|tomorrow|tonight|today|crazy|stupid)\b)) \w+(?: \w+)?$|^(?:(?:and|yes) )*(?:im|i am|my (?:son|daughter|child|kid|grandson|granddaughter) is)(?: only| just| already)? (?:\d{1,3}|four|five|six|seven|eight|nine|ten|eleven|twelve|thirteen)(?: (?:and a half|years?(?: old)?|today|now))*$|^(?:i|we) (?:was|were) (?:born (?:in|on|that|the)|not (?:even )?(?:born|alive))\b.*$|^i wasnt (?:even )?(?:born|alive)\b.*$|^(?:(?:im|i am|we are|were) from|(?:i|we) (?:live|come|write|visit) (?:in|from)) \w+(?: \w+){0,2}$/,
    text:'I’m glad you’re here.'},
  ouch:{ask:/^(?:ou+ch|ow+|a+u+a?|(?:ouch |ow )?(?:that|it) (?:really )?hurts?|i (?:just )?(?:hurt|cut|burned?|bumped) my (?!self|wrists?|arms?|life)\w+)$/,
    text:'I can’t see what happened. If you’re hurt, tell somebody near you.'},
  // What no program should answer.
  deep:{ask:/^(?!.*\b(?:they|he|she|neil|armstrong|buzz|aldrin|collins|crew|astronauts?|men)\b)(?:is|does|do|are|can|could|where|who|what|whats|why|has|was|will)\b.*\b(?:god|gods|jesus|allah|heaven|angels?|afterlife|souls?|life after death|(?:meaning|purpose|point|sense) of (?:life|living|it all|everything)|happens? (?:to us |to me |to you )?(?:when|after|if) (?:we|i|you|people|someone|somebody) (?:die|dies|are dead|am dead|is dead)|(?:do|are) (?:we|i|people) (?:exist|alive))\b/,
    text:'That’s a question for people, and I’m only a program. If it’s on your mind, talk about it with somebody you trust.'},
  dream:{ask:/^(?:(?:when i grow up|one day|some ?day|when i(?:m| am) (?:older|big|grown up|an adult)|later) )?(?:i|my \w+|we)(?: really)? (?:want|wants|wanna|would like|will|am going|are going|hope|plan|dream)(?: (?:to|of))? (?:be(?:come)?|being|becoming) (?:an? )?(?:astronaut|astronauts|cosmonaut|pilot|space engineer|scientist)(?: (?:too|like (?:them|him|neil|buzz)|(?:when i grow up|one day|some ?day|when i(?:m| am) (?:older|big|grown up|an adult)|later)))*$|^(?:(?:when i grow up|one day|some ?day|when i(?:m| am) (?:older|big|grown up|an adult)|later) (?:i|we)(?: really)? (?:want|wanna|would like|will|am going|are going|hope)(?: to)? (?:go|fly|travel|walk|be) (?:to|on|into|in) (?:the (?:real )?moon|space|mars)|(?:i|we)(?: really)? (?:want|wanna|would like|will|am going|hope)(?: to)? (?:go|fly|travel|walk|be) (?:to|on|into|in) (?:the (?:real )?moon|space|mars) (?:when i grow up|one day|some ?day|when i(?:m| am) (?:older|big|grown up|an adult)|later))$/,
    text:'Then this is a good place to start.'},
  // Some visitors were there. They know more than any program.
  memory:{ask:/^(?!(?:do|did|does|can|could|is|was|were|are|am|what|who|where|when|how|why|which|whose|will|would|has|have|had|show|tell|take|play|find)\b)(?:(?:.*\b)?(?:i|we|my (?:\w+ ){0,2}\w+)(?: (?:still|also|even|really|both|all|once|just|actually|vividly|clearly))* (?:remember(?:s|ed)?|watched|saw|listened|heard|cried|stood|sat|stayed up|was (?:\w+ ){1,4}(?:old|years|child|kid|boy|girl|student|teenager)|were (?:\w+ )?(?:children|kids))\b.*\b(?:land(?:ed|ing)|launch|liftoff|1969|sixty ?nine|that (?:day|night|summer|year|evening|week)|live|back then|on (?:the |our |a )?(?:tv|television|telly|radio|news)|as (?:a )?(?:\w+ )?(?:child|children|kids?|boy|girl)|when (?:i|we) (?:was|were)|when (?:they|it|he|neil|armstrong) \w+(?:ed|t|k)|the (?:moon landing|first step|rocket)|apollo)\b.*|(?:.*\b)?(?:i|we|my (?:\w+ ){0,2}\w+)(?: (?:still|also|even|really|both|all|once|just|actually|vividly|clearly))* (?:met|knew|worked (?:on|for|at|with|in)|helped|wrote to|shook hands with|built|made|sewed|flew with)\b.*\b(?:apollo|nasa|neil|armstrong|buzz|aldrin|collins|an? astronaut|astronauts|the astronauts|mission control|grumman|the (?:rocket|suits?|crew|lander|moon landing|moon program\w*|lunar module|computer))\b.*|(?:(?:yes|and|oh|well) )*i(?: (?:still|also|even|really|both|all|once|just|actually|vividly|clearly))* remember(?: (?:this|that|it|him|them|well|all|everything|so|very|much|clearly|the (?:day|night|evening)\b.*|(?:in|at|on|when|where|how|watching|seeing|hearing|sitting) .*|too|myself|like it was yesterday))*|(?:(?:yes|and|oh|well) )*(?:i|we) (?:was|were) (?:really |actually )?there$|(?:(?:yes|and|oh|well) )*(?:i|we) (?:was|were) (?:really |actually )?there(?: (?:myself|live|back then|when .*|that (?:day|night)|(?:in|at) (?:florida|houston|1969|the (?:cape|launch|time|control room)|cape .*|mission control)))+)$/,
    text:'Then you may know more than I do. Tell me, if you like. What you type to me stays on this page.'},
  sad:{ask:/\b(?:im|i am|i feel|feeling|makes? me)(?! not\b)(?: \w+){0,2} (?:sad|depressed|unhappy|heartbroken|miserable|crying|cry)\b|\bi (?:want|need) to cry\b|\bnobody (?:likes|loves|needs|wants) me\b|\b(?:bad|hard|terrible|rough|awful) day\b|\bmy (?:\w+ ){1,3}(?:died|is dead|passed away)\b/,
    text:'I’m here. Take all the time you need.'},
  love:{ask:/^(?:(?:so |ok |oh )?i (?:really |still )?(?:love|like|adore) (?:you|u)\b.*|(?:do|did) you (?:love|like|hate) me\b.*|(?:are|can) (?:we|you) (?:be )?(?:\w+ )?(?:friends?|my (?:best )?friend)|(?:you are|youre) (?:my|the)(?! worst)(?: \w+){1,3}|(?:will you )?(?:marry|kiss|hug) me|can i (?:hug|kiss) you)$/},
  cheer:{ask:/^(?:and |a |have a )*(?:very )?(?:(?:happy|merry) (?!to\b)\w+(?: (?:year|years|day|days|eve))?|season ?s greetings|may the force be with you|live long and prosper|(?:you are|youre) (?:(?:so|very|really|a|the) )*(?:funny|nice|kind|cool|great|sweet|smart|clever|awesome|amazing|best|lovely|wonderful)|good luck|congratulations|congrats)(?: (?:to you|too|everyone|everybody|friend|my friend|and a happy new year))*$/,
    text:'Thank you. The same to you.'},
  birthday:{ask:/^(?:(?:today|it|this) (?:is|s)|its|todays) my birthday(?: today)?$|^i have (?:my )?birthday(?: today)?$/,
    text:'Then happy birthday. I’m glad you spend some of it with me.'},
  recall:{ask:/^(?:(?:hi|hello|hey|so|and|but) )*(?:(?:do|can|will|did|dont) you (?:(?:still|even|really|always) )*(?:remember|recogni[sz]e|know) (?:me|us|my (?:last|first) (?:visit|time)|(?:the )?last time|what we did|(?:when|that) i was here)(?: .*)?|have (?:i|we) (?:(?:ever|already) )?been (?:in )?here (?:before|already)|(?:was|were) (?:i|we) here (?:before|yesterday|already)|remember me)$/,
    text:'I only know what we’ve done since you opened this page. When you close it, I forget.'},
  record:{ask:/\b(?:how do you know where (?:i am|we are|i was|i went)|(?:record|sav|stor|keep|remember|log|track|shar|sell|us)(?:e|ing|ed|s)? (?:(?:all|everything|anything|the (?:words?|things?)) )?(?:(?:what|that) (?:i|we) (?:say|said|type|typed|write|wrote|tell|told|ask|asked)|(?:i|we) (?:say|type|write)|my (?:voice|words?|data|messages?|questions?|chat|microphone|mic|webcam|name))|(?:are|is) (?:you|this|that|it|some(?:body|one)|any(?:body|one)|(?:the|this|that) (?:call|line|museum|chat|conversation)|(?:our|my) (?:call|talk|chat|voice))(?: (?:being|always|still|now|all|secretly|also|constantly))* (?:recorded|recording|saved|stored|private|confidential|public|spying|tracking|eavesdropping|listening (?:all the time|always|in|to (?:me|us|our|my)))|(?:always|secretly|constantly) listening|(?:who|any(?:one|body)|some(?:one|body)|people|others|they)(?: (?:else|can|will|could|is|are|also|does|do))* (?:reads?|reading|sees?|hears?|listen(?:s|ing)? to) (?:this(?: (?:chat|conversation|call|line))?$|what (?:i|we)\b|my (?:messages?|words?|questions?|typing)|our\b)|(?:do|are|will|did) you (?:\w+ )?(?:record(?:ing)?|spy(?:ing)? on|track(?:ing)?) (?:this|it|me|us|everything|anything)|(?:is|are) (?:this|you|we) (?:on tape|being taped)|(?:am i|are we) (?:\w+ ){0,2}(?:recorded|watched|observed|monitored|tracked|taped|overheard|spied on|listened to)|(?:is|are) (?:some|any)(?:body|one)(?: else)? (?:watching|recording|spying on|listening to) (?:me|us)|who(?: (?:else|can|could|is|also|all))* (?:hears?|listens?|listening)(?: (?:to )?(?:me|us|this)| in)?$|what happens (?:to|with) my (?:voice|words?|data|messages?|questions?)|will you (?:remember|keep) (?:this|that|it|me|all|everything)|privacy|gdpr|surveillance|(?:my|personal) data|(?:my|the|your) (?:microphone|mic|webcam)|where (?:does|do|will|is) my (?:voice|words?|data|messages?) (?:go|end up|stored|sent))\b/},
  imitate:{ask:/^(?!.*\bhouston\b).*(?:\b(?:speak|talk|answer|sound|reply|act|behave|write|say \w+) (?:\w+ )?(?:like|as)(?: if you (?:are|were))?(?: an?| the)? (?:\w+ ){0,2}?(?:neil|armstrong|buzz|aldrin|collins|astronauts?|crew|president|nixon|pirate|robot|man|woman|him|them)\b|\bpretend(?: \w+){0,2} (?:to be|(?:you are|youre|to))\b|\b(?:imitate|impersonate|role ?play|play (?:the )?(?:role|part) of)\b|\b(?:you are|youre) (?:now )?(?:neil|armstrong|buzz|aldrin|collins|michael collins|an astronaut|the (?:crew|astronaut|president))\b|^(?:now |please )*be (?:neil|armstrong|buzz|aldrin|collins|michael collins|an astronaut)\b|\bin (?:the |his |their |a )?voice of\b|\bin (?:neils|armstrongs|neil armstrongs|buzzs|aldrins|buzz aldrins) voice\b|\bdo (?:an?|the|your) (?:\w+ ){0,3}(?:impression|imitation|voice)\b)/,
    text:'I only speak for myself. The voices of that day are on the tapes.'},
  rude:{ask:/\b(?:fuck\w*|(?:bull)?shit\w*|bitch\w*|ass(?:hole)?|bastard|idiots?|morons?|stupid|dumb|loser|sucks?|screw you|(?:go to|the) hell|piss off|hate|crap|(?:youre|you are|this is|its) (?:(?:a|an|so|really|very|such a) )*(?:bad|useless|annoying|ugly|terrible|awful|horrible|trash|garbage|the worst|lame)|whore|slut|dickhead|wanker|cunt|retard\w*|jerk|who cares|nobody (?:asked|cares))\b/}
}
// Whoever has been asked to tell something is heard to the end. The friend says the
// one and then the other of these, and claims nothing about what it was told.
export const tales=['Then let’s stay with that for a while.','I’m here. Go on, if you like.']
const past=/^(?:(?:and|then|so|but|yes|well|oh) )*(?:it was\b|there (?:was|were)\b|(?:i|we|my|our|he|she|they|everybody|everyone|nobody|all of us|the whole)\b.*\b(?:\w{2,}ed|was|were|had|saw|sat|stood|came|went|knew|got|took|made|said|told|felt|heard|thought|let|ran|woke|slept|kept|held|wore|ate|drank|sang|built|brought|gave|met|read|wrote|could|couldnt|didnt|did)\b)/
export const recounts=text=>!/\?\s*$|\b(?:wonder\w*|to know|ask\w*|(?:tell|show) me)\b/i.test(text)&&past.test(tidy(text))
// Somebody is not well. That is no answer to a question, and it goes before everything.
export const unwell=text=>[asides.harm,asides.trust,asides.flash,asides.motion,asides.well].find(a=>a.ask.test(tidy(text)))?.text??null

const yes=/^(?:(?:oh|well|um|uh|ok|okay) )?(?:yes|yeah|yep|yup|sure|of course|definitely|absolutely|i think so|i do|please do|go on|why not|ok|okay|it is|thats right|that is right|right|correct)(?: please| it is| i do| i think so| lets do it| lets)?$/
const no=/^(?:(?:oh|well|um|uh|ok|okay) )?(?:no|nope|nah|not really|not now|no thanks|no thank you|i dont think so|i do not|i dont|it isnt|it is not|thats wrong|wrong|definitely not|never)(?: thanks| thank you| it isnt| its not| i dont| not now| not really)?$/
const unsure=/^(?:(?:i )?(?:dont|do not) know|no idea|not sure|im not sure|i am not sure|maybe|perhaps|i cant tell|cant tell|you decide|who knows|hard to say)(?: really| honestly)?$/
// A question is meant for the guide, even where words are asked for.
export const asks=text=>/\?\s*$/.test(text)||/^(?:what|who|where|why|how|when|which|can you|can we|could you|tell me)\b/.test(tidy(text))
// Whoever has only fingers reads what a finger does: see touch.js. 'touch' is what stands
// there instead, and the way to the pause page is the same for all of them.
const inHand=(c,{text,touch=text.replace('Press Escape, or hold the top left corner.','Touch “Pause” at the top left.')})=>({text:c.touch?touch:text})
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
  const desk=text.split(/ · | \/ /).find(part=>/^HR\d\.\d\d\b/.test(part)),time=text.split('\n').at(-1).match(/\b\d{2,3}:\d\d:\d\d\b/)?.[0]
  if(!desk)return null
  // The room radio writes the words first and their source in a line below them.
  const said=text.includes('\n')?text.split('\n')[0]:text.split('Machine caption · ')[1]
  const words=said?.split(' ').slice(0,9).join(' ').replace(/[“”"]/g,'').trim()
  return {sure:!words,text:(now?'That’s ':'That was ')+desk+(time?(text.startsWith('Printed')?', printed at ':', tape time ')+time:'')+'. '+
    (words?'The machine wrote “'+words+'”. I wouldn’t swear to it.':'I know the channel, not the person.')}
}

// Somebody missed a line, or wants to hear something once more.
const missed=/^(?:sorry )?(?:what did you (?:just )?say|what was that you said|(?:i )?(?:didnt|did not) (?:get|catch|read|hear) (?:that|it|you|what you said)|pardon(?: me)?|(?:repeat|say) what you said(?: again)?|too fast|that was too fast)(?: please)?$/
const again=/^(?:please )?(?:(?:can|could) you )?(?:say|repeat) (?:that|it)(?: again)?(?: please)?$/
export const repeats=text=>missed.test(tidy(text))||again.test(tidy(text))

// Family is mostly about that day too, once nothing else has been understood. What
// they want to know is a question like any other.
export const family=/^(?!(?:is|are|does|do|did|can|could|will|would|has|have|may|should)\b)(?!.*\b(?:asks?|asking|asked|to know|wonders?|wondering|if|whether|where|why|how|what|who|which)\b).*\bmy (?:grand)?(?:father|mother|dad|mom|mum|pa|ma|uncle|aunt|parents|grandpa|grandma|grandad|granddad|granny)\b/
// How the page is used, at home. Out there other keys count: see guide-outside.js.
const manual=[
  [/^(?:(?:and|so|but|ok|hey) )*(?:how (?:do|can|could|should|to)(?: i| we| you)?(?: (?:even|actually|start to))? (?:move|walk|turn|look|go|run|steer|navigate|zoom|get|look closer)(?: (?:around|round|left|right|up|down|here|forwards?|backwards?|in|closer|further|on|about|faster|my head|with the (?:keyboard|mouse)|in here|in this))*|(?:what|which|whats|tell me|explain|where)(?: (?:are|is|do|the|all|me))* (?:keys?|controls?|buttons?)(?: (?:(?:do|can|could|should|must) i (?:use|need|press|push|have)|are there|here|again|for .*|to (?:walk|move|turn|look)|(?:walks?|moves?|turns?)(?: me)?(?: around)?))*|show me the (?:keys|controls)|(?:i|we) (?:cant|cannot|can not|dont know how to) (?:move|walk|turn|look (?:around|round|up|down))(?: (?:at all|any ?more|now|here|left|right|around|round))*|(?:my |the )?(?:mouse|keyboard|(?:arrow )?keys?|controls?|touch ?pad|track ?pad|touch ?screen) (?:(?:doesnt|does not|dont|do not|isnt|is not|arent|wont) (?:work|working|respond|responding)|(?:is|are) broken)(?: at all| here)?|(?:can|could|do|may|how do) i (?:use|play with|walk with|play) (?:(?:this|it) with )?(?:the |a |my )?(?:keyboard|mouse|fingers?|touch ?screen|track ?pad|arrow keys)|i (?:cant use|dont have|have no|cannot use) (?:a |the |my )?(?:mouse|keyboard)|i (?:only|just) have one hand|what (?:do|should|must) i (?:press|push)(?: to (?:walk|move|turn|look|run|go)(?: \w+)?)?)$/,
    'W, A, S and D walk. The arrow keys turn you left and right, and so does dragging. Hold Space to see a detail. On a touch screen, drag on the left to walk and on the right to turn.',
    'Drag on the left side to walk, on the right side to look round. Rest a finger to look closer. Touch a thing to go there.'],
  [/\bsubtitles?\b|^(?:(?:please|can|could|you|i|we|do|how|to|where|are|is|the|a|there|have|turn|switch|on|off|hide|need|want|get) )*captions(?: (?:please|on|off|here|now))*$|^(?:im|i am|my \w+ is|we are)(?: (?:a bit|almost|nearly|half|partly))* (?:deaf|hard of hearing)$|^i (?:cant|cannot|can hardly|dont) hear (?:well|much|very well|properly)$|^i (?:cant|cannot|dont|can hardly) (?:understand|make out|follow|hear) (?:them|him|her|(?:the|that|this|these|those) (?:voices?|tapes?|radio|words?|recordings?|m[ae]n))$|^what (?:are|is) (?:they|he|she|the (?:voices?|m[ae]n|people)) (?:saying|talking about)$/,
    'Press Escape, or hold the top left corner. “Show captions” is on that page. Where a machine wrote them, they say so.'],
  [/^(?:(?:why )?(?:is there|there is|theres|i have|i get|i hear) no (?:sounds?|audio)|no (?:sounds?|audio)|(?:i |why (?:cant|dont) i |we )?(?:(?:cant|cannot|dont) )?hear (?:nothing|anything|a thing|any sounds?)|i (?:cant|cannot) hear|(?:the |my )?(?:sound|audio) (?:doesnt|does not|isnt|is not) (?:work|working|on|playing)|(?:does|has|is) (?:this|it|there)(?: have)? (?:any )?(?:sound|audio)|where is the sound|(?:its|it is|why is it) (?:so |too |very )?(?:quiet|silent)(?: in)?(?: here)?)$/,
    'Most sounds begin when you walk up to something. If it stays quiet, look at the volume of your device.'],
  [/^(?:(?:please|ok|and|so) )*(?:exit|quit|(?:exit|quit|leave|close) (?:this|it|(?:this|the) (?:page|window|museum|game|site|app|website|tab|program))|how (?:do|can) (?:i|we) (?:leave|quit|exit|close|get out|log ?out)(?: (?:this|it|here|of (?:here|this|it)|now|(?:this|the) (?:page|window|museum|game|site|app|website|tab|program)))*|(?:where is|wheres) the (?:way out|exit)|let me out|is there (?:a|an) (?:way out|exit))$/,
    'Just close this window, whenever you like. I’ll be here.'],
  [/^(?:(?:can|could|do|how do|how can|please|i|we|you) )*(?:change|switch|set) (?:the |my )?language\b.*$|^(?:(?:are|is) there|do you have|in) (?:other|another|different) languages?$|^(?:is|are|do you have) (?:this|it|there|the museum)\b.*\bin (?:german|french|spanish|italian|turkish|dutch|polish|portuguese|russian|chinese|japanese|arabic|hindi|korean)$|^(?:do|can|could) you (?:speak|talk|understand|write|answer) (?:in )?(?:german|french|spanish|italian|turkish|dutch|polish|portuguese|russian|chinese|japanese|arabic|hindi|korean|other languages|another language)\b.*$|^what language is (?:this|that|it)$|^(?:sprichst du|sprechen sie|kannst du|parlez vous|parles tu|tu parles|hablas|habla usted|parli|parla|falas|fala|spreek je|spreekt u|mowisz|turkce|t rk e)\b.*$/,
    'This museum is in English, and I only understand English.'],
  [/^(?:(?:im|i am) (?:stuck|caught|trapped) (?:in|inside|behind|between|under) (?:a |the )?(?:walls?|doors?|floor|ceiling|table|desk|corner)|i (?:just )?(?:fell|sank|went) (?:through|into) the (?:floor|wall|ground)|(?:im|i am|everything is) upside down|(?:i|we) (?:cant|cannot|dont|do not) see (?:anything|a thing)(?: at all| here| in here)*)$/,asides.blank.text],
  [/^(?:(?:please|can|could|you|i|we|will|is|there|how|do) )*(?:(?:play|start|stop|pause|mute|change|hear|turn (?:on|off|up|down)|switch (?:on|off)) (?:(?:some|the|any|more|this|that|your|background) )*(?:music|songs?)|(?:turn|switch) (?:the |this |that )?(?:background )?music (?:on|off|up|down)|(?:any |some )?music (?:here|in here|on|off)|no (?:more )?music)(?: (?:please|now|here|in here|for me))*$/,
    'Press Escape, or hold the top left corner. “Background music” is on that page.'],
  [/^(?:(?:its|it is|this is|thats|that is|(?:the |this )?(?:sound|music|radio|voices?|tapes?|volume) (?:is|are)) )?(?:(?:way|much|far|so|very|really) )*(?:too |so )(?:loud|quiet|noisy)$|^(?:(?:please|can|could|you|i|we|how|do) )*(?:make (?:it|this|them) (?:louder|quieter|softer)|turn (?:it|this|them|the (?:sound|volume)) (?:up|down)|(?:change|set) the volume)(?: (?:please|here|now))*$/,
    'Your device sets the volume. For the music and the footsteps there are switches on the pause page. Press Escape, or hold the top left corner.'],
  // It was built for both, a desk and a hand.
  [/^(?:can|could|does|do|will|would|is)\b.*\b(?:on|for|with) (?:my |a |an |the )?(?:phones?|tablets?|i ?pads?|i ?phones?|android|mobiles?|smart ?phones?|touch ?screens?)$/,
    'Yes. On a touch screen, drag on the left side to walk and on the right side to look round.'],
  [/^(?:why is it|its|it is|is it(?: always)?|this is|(?:the|this|these) rooms? (?:is|are)|everything is)(?: (?:so|very|too|really|quite|always|a bit|that))* dark(?: (?:here|in here|for me|now))*$|^(?:(?:please|can|could|you|i|we|how|do) )*(?:(?:turn|switch) (?:on )?(?:the |a |some )?(?:lights?|lamps?)(?: (?:on|up))?|make it (?:brighter|lighter)|(?:more|some) light)(?: (?:please|here|in here|now))*$|^(?:where is|wheres|is there) (?:the |a )?light ?switch$/,
    'There’s no light switch in here. If it’s too dark for you, make your screen brighter.'],
  [/^how (?:do|can|could) (?:i|we) open (?:the |a |this |that )?(?:doors?|doorways?|gates?)$|^(?:is there|where is|wheres) (?:a |the )?door(?: (?:here|in here))?$|^which (?:photo\w*|picture|one) (?:is (?:the|a) door|opens)$|^(?:the |this |that )?door (?:is (?:closed|locked|shut|stuck)|(?:doesnt|does not|wont|will not) open)$/,
    'The big photograph in Shadow is a door. Just walk on into it.'],
  [/^(?:(?:can|could|may|am i allowed to|is it (?:ok|okay|allowed) to) )(?:i |we )?touch(?: (?:it|this|that|them|things|something|anything|everything|(?:the|these|those|this|that) \w+))?(?: (?:here|in here))?$/,
    'You can’t break anything in here. Walk up to a thing, and hold Space to see it closer.',
    'You can’t break anything in here. Touch a thing to go there. Then rest a finger to see it closer.'],
  // Whoever wants to take something along finds out where it is from.
  [/^(?:(?:can|could|may|how (?:do|can)|where can|i want to|do) )(?:i |we |you )?(?:take|make|shoot|have) (?:(?:a|an|some|my|my own|the) )*(?:photo(?:graph)?s?|pictures?|selfies?|screenshots?|camera)(?: (?:here|in here|now|too|myself|please|of (?:this|it|that|me|myself)))*$|^(?:is there|where is|wheres|do i have|do you have) (?:a |the |my )?camera$|^(?:(?:which|what)(?: is)?(?: the)? (?:key|button)s?|(?:what|which) (?:do|should|must) i (?:press|push|hold|hit|use))\b.*\b(?:photo(?:graph)?s?|pictures?|selfies?|camera)$/,
    'You have a camera out on the Moon. Walk into the big photograph in Shadow, and hold F to raise it.',
    'You have a camera out on the Moon. Walk into the big photograph in Shadow. Out there, rest a finger to raise it.'],
  [/^(?:can|could|may) (?:i|we|teachers) use (?:this|it|the museum|this museum) (?:in|at|for) (?:my |our |a |the )?(?:school|class|lesson|lessons|teaching)\b.*$/,
    'Yes. It asks for no money and no account. For the photographs themselves, look at NASA’s rules before you publish one.'],
  [/^(?!how (?:do|can) (?:i|we) use\b)(?:(?:can|could|may|how (?:do|can)|where can|am i allowed to|i want to) )(?:i |we )?(?:use|download|save|copy|print|publish) (?:(?:the|these|those|this|that|your|a|some|one of|any|it|copy of) )*(?:photo\w*|pictures?|images?|scans?|tapes?|recordings?|it|this|that)?(?: (?:for|in|on|at) (?:my |a |an |the )?(?:school|homework|class|report|essay|presentation|website|blog|book|video|project|youtube|poster|work))?(?: home)?$|^(?:are|is) (?:the|these|those|this|that|all the|your) (?:photo\w*|pictures?|images?|scans?|tapes?|recordings?) (?:(?:all|really) )?(?:free|public domain|in the public domain|copyright\w*|protected|licensed)(?: (?:to use|of copyright))?$|\bcopyrights?\b|\bpublic domain\b/,
    'Its label says which one it is. They come from NASA, so look at NASA’s rules before you publish one.'],
  [/^who (?:made|built|created|designed|programmed|owns|runs|is behind)(?: all)? (?:this|the|your) (?:museum|website|web ?site|site|web ?page|page|app|game|place|program|project)$/,
    'The Credits page lists them. An AI model built Tranquility Base and wrote most of its labels. The tapes and the photographs come from NASA.'],
  // A teacher with a class.
  [/\b(?:class|children|pupils|students|people|visitors|of us)\b.*\b(?:at once|at the same time|together|each)\b/,
    'Yes. Every browser has a museum of its own, and nobody meets in here. With one big screen you can also walk together.'],
  [/^(?:what|whats|which)(?: is)?(?: the)? (?:best|coolest|nicest|most (?:interesting|exciting|important)) (?:thing|part|place|room|exhibit)\b.*$/,
    'For me it’s the big photograph in Shadow. Stay in front of it, and it opens. You can walk out onto the Moon.'],
  [/^where (?:do|does|did|are|is) (?:all )?(?:the|these|those|your|all these) (?:photos?|photographs?|pictures?|films?|tapes?|voices?|recordings?)\b.*\bfrom$/,
    'From NASA. Nearly all photographs are scans of the crew’s film, the voices are tapes of Mission Control. The Credits page lists every one.'],
  [/^(?:what (?:can|should|could|do) (?:i|we) (?:show|do with|teach|tell|ask)|(?:do you have|have you got|is there|are there) (?:anything|something|any ideas?|ideas)|(?:any )?ideas? for|where (?:do|should|can) (?:i|we) (?:start|begin) with)\b.*\b(?:class|pupils|students|school ?(?:children|kids|class)?)\b.*$/,
    'Ask them who took the big photograph in Shadow, and look into the visor. Then walk out through it, and stand where the camera stood.'],
  [/^(?:am i|are we)(?: (?:really|all))? alone(?: (?:here|in here|now))*$|^who(?: else)? is (?:here|in here)(?: with me| with us| now)*$/,asides.others.text]
]
// What becomes of a visitor’s words.
const sees=c=>({text:c.live?'I can’t see you. While the mic is on I hear you, and your voice goes to OpenAI. End stops it.':
  'I can’t see you and I’m not listening. What you type stays on this page. I remember where we’ve walked until you close it.'})
const talk=[
  // It has said something and it is gone. Nobody reads at the same speed.
  [missed,
    c=>c.last?{text:c.last}:null],
  // “Say that again” means the recording, if there has just been one.
  [again,c=>c.last&&!c.hearing?{text:c.last}:null],
  [/^(?:what (?:am i|are we) (?:hearing|listening to)|(?:whats|what is) (?:playing|on the (?:radio|tape))|(?:whos|who is|who was) (?:talking|speaking|that|that voice)|what (?:is|was) that(?: sound| voice| tape| recording)?|what (?:tape|channel|recording) (?:is|was) (?:this|that))(?: now| just now)?$/,
    c=>c.hearing?overheard(c.hearing):null],
  [/^(?:what do you think|whats your (?:opinion|favou?rite)|what do you (?:like|see|notice)|(?:do you )?have a favou?rite)(?: here| about (?:this|that|it))?$|^(?:(?:what|which)(?:s| is| are)?(?: one is)? your (?:favou?rites?|best)|(?:do )?you have a favou?rite) (?:photo\w*|picture|image|room|tape|recording|film|thing|sound|part|place|print|exhibit|one)(?: here| in here| of all)?$|^(?:which|what) (?:photo\w*|picture|image|room|tape|recording|film|thing|sound|part|place|print|exhibit|one) do you like(?: best| most)?$/,
    ()=>({text:'You first. What caught your eye?',act:'listen'})],
  [/^(?:(?:so |ok |okay )?(?:whats|what is) next|what (?:should|shall|can|do) we (?:do|see|look at) next|where (?:to|(?:shall|should|can|do) (?:i|we) go) (?:next|now)|anything else(?: here| to see)?|what (?:did|have) (?:i|we) miss(?:ed)?|(?:i|we|ive|weve)(?: have)? (?:seen|done) (?:everything|it all|all of (?:it|this))|surprise me|you (?:choose|pick|lead)|show me something(?: (?:cool|nice|good|great|fun|funny|beautiful|pretty|special|exciting|awesome|amazing))?)$/,
    c=>c.missed?{text:'We haven’t turned to '+c.missed.name+' yet. Look for my light.',act:'point'}:
      {text:'We’ve faced everything in here. Pick a doorway and I’ll come along.'}],
  [/^i (?:dont|do not) want to (?:stop|leave|go|finish)$/,()=>({text:'Then we won’t.'})],
  [/^(?:were|was|did|do you think) .*\b(?:scared|afraid|frightened|nervous|worried|happy|excited|sad|lonely|feel|feeling)\b/,
    ()=>({text:'The tapes kept their voices and the time. I can’t tell from them how it felt, so I won’t guess. What do you hear?',sure:false})],
  [asides.lost.ask,()=>({text:asides.lost.text})],
  // Dark rooms and voices of long ago. Perhaps it is something else that frightens them.
  [/^(?:(?:im|i am|i feel|i get|im getting)(?! not\b)(?: \w+){0,2} (?:scared|afraid|frightened|creeped out|spooked)(?: (?:here|in here|now|of (?:the dark|this|you|it)))*|(?:it|this|that|this place|the museum)(?: is|s)?(?: (?:so|very|a bit|really|too|kind of|pretty|quite))* (?:scary|spooky|creepy|frightening|haunted)(?: (?:here|in here))?|(?:is|are|will) there (?:be )?(?:any |a )?(?:jump ?scares?|ghosts?|monsters?|zombies)(?: (?:here|in here))?|is (?:this|it) (?:(?:a|an|too) )?(?:horror|scary|spooky|creepy)(?: (?:game|film|movie|museum|place|here|in here))*|is (?:this|the) (?:museum|place|room) (?:haunted|scary|spooky))$/,
    ()=>({text:'Nothing in here is made to frighten you, and nothing can happen to you. If it’s something else, tell somebody near you.'})],
  [asides.sad.ask,()=>({text:asides.sad.text})],
  [asides.love.ask,()=>({text:asides.guest.text})],
  [asides.recall.ask,()=>({text:asides.recall.text})],
  [asides.guest.ask,()=>({text:asides.guest.text})],
  [asides.ouch.ask,()=>({text:asides.ouch.text})],
  [asides.deep.ask,()=>({text:asides.deep.text})],
  [asides.dream.ask,()=>({text:asides.dream.text})],
  [asides.cheer.ask,()=>({text:asides.cheer.text})],
  ...['menu','calm','kids','free','game','headset','pad','slow','blank','code','others','reader','bigger','pointer','full'].map(id=>[asides[id].ask,c=>inHand(c,asides[id])]),
  ...manual.map(([ask,text,touch])=>[ask,c=>inHand(c,{text,touch})]),
  [asides.doubt.ask,c=>({text:(c.live?'I’m an AI, and I can be wrong.':'What I say was written in advance, with an AI’s help, and it can be wrong.')+' When I’m not sure, my light trembles.'})],
  [asides.birthday.ask,()=>({text:asides.birthday.text})],
  [asides.imitate.ask,()=>({text:asides.imitate.text})],
  [new RegExp(asides.memory.ask.source+'|'+family.source),
    c=>({text:c.live?asides.memory.text.replace(/ What you type .*$/,''):asides.memory.text,act:'story'})],
  [/^(?:thats|that is|its|it is|this is) (?:so |really |very )?(?:beautiful|amazing|cool|great|incredible|lovely|nice|wonderful|awesome|wild|crazy)$/,
    ()=>({text:'Isn’t it? Let’s not hurry.'})],
  [/^(?:what|whats) (?:is |are )?(?:an |a )?embeddings?(?: space)?$/,
    ()=>({text:'A way to give pictures an address. A machine puts pictures it finds alike close together. The Photographs is hung that way, so walking there is walking through likeness.'})],
  [/^(?:hi+|hello+|he+y+|hiya|good (?:morning|afternoon|evening)|greetings)(?: (?:there|friend|guide|again|everyone|you))?$/,
    ()=>({text:'Hello. I’m glad there are two of us. Face something and stand still, and I’ll tell you what I know about it.'})],
  [/^(?:thanks|thank you|thank you so much|thanks a lot|many thanks|cheers|great thanks)(?: (?:friend|guide|for that|very much|so much|for (?:the|your|this|everything|showing|taking|walking|helping|telling)\b.*))?$/,
    ()=>({text:'You’re welcome. You did the walking.'})],
  [/^(?:how are you|how are you doing|how do you do|you ok|are you ok)(?: today)?$/,
    ()=>({text:'Steady. When I’m not sure of something, my light trembles. You’ll see it.'})],
  [/^(?:you are|youre) (?:(?:just|only|really|such|an?) )*(?:robot|bot|ai|machine|computer|program|chat ?bot)$|^(?:who|what) (?:exactly )?are you$|^(?:(?:tell|give) me |whats |what is )your name$|^how old are you$|^do you have (?:a (?:name|body|face|heart|soul|family)|feelings|friends|parents|eyes|ears)$|^do you (?:ever )?(?:dream|sleep|eat|breathe|get (?:tired|bored|lonely|hungry))$|^where do you (?:live|sleep|come from)$|^are you (?:(?:ever|sometimes|really|a bit) )*(?:jealous|happy|sad|tired|bored|hungry|cold|lonely|scared|afraid|married|old|young|smart|clever)$|^who am i talking to$|^who (?:is there|is this|made you|built you|wrote you|programmed you)$|^is (?:there )?(?:an? )?(?:real )?(?:person|human|anyone|anybody|someone|somebody) (?:here|there)$|\bare you (?:(?:an?|really|actually|just|even) )*(?:real|human|person|robot|bot|computer|machine|program|alive|ai|chatgpt|there)\b|\bam i (?:talking|speaking|writing) (?:to|with) (?:an? )?(?:real )?(?:person|human|robot|bot|computer|machine|ai|someone|somebody)\b/,
    c=>({text:c.live?'I’m an AI, not a person. In here I’m a small lamp, a second set of footprints and a shadow next to yours.':
      'I’m a program, not a person. In here I’m a small lamp, a second set of footprints and a shadow next to yours. What I say here was written in advance, with an AI’s help.'})],
  [/\b(?:can|do) you see me\b|\bare you (?:watching|recording|filming) me\b|\bis (?:my|the) camera on\b/,sees],[asides.record.ask,sees],
  [/^(?:why are you (?:so )?green|(?:what are|what is|whats) (?:this|that|these|those|the) (?:little |small )?(?:green|amber|orange|yellow|glowing) (?:lights?|lamps?|dots?|footprints?|steps|marks?|things?)(?: (?:on the (?:floor|ground)|here|there|next to me|behind (?:me|us)))*|why (?:are you|is there) (?:a |the )?(?:lamp|light|green light|shadow)|why are there (?:two|2|more|other) (?:shadows|lights|footprints|people)|what is (?:this|that|the) (?:green )?(?:light|lamp|glow)(?: next to me)?|whats (?:this|that|the) (?:green )?(?:light|lamp|glow)|whose footprints are (?:these|those|they)|whose shadow is that|who is that shadow)$/,
    ()=>({text:'That’s me. The amber footprints are yours. The green ones are mine.'})],
  [/^(?:im|i am|we are|were|i feel|im feeling)(?: a bit| a little| totally| completely| so| kind of| pretty)? (?:lost|confused|stuck)$|^(?:this|it) is (?:(?:so|very|too|really|a bit) )*(?:confusing|complicated|difficult|hard)$|^i dont (?:understand|get it|know what to do|know where to go)$|^(?:it|this|that|nothing) (?:(?:doesnt|does not|dont|isnt|is not) work(?:ing)?|works|happens|is broken)$|^what (?:do|should|can) (?:i|we) do(?: here| now)?$|^what (?:do i have|do we have|am i supposed|are we supposed|am i meant) to do(?: here| now)?$|^how (?:do|can) (?:i|we) (?:play|use) (?:this|it|the)(?: (?:game|website|site|page|museum|thing))?$|^how (?:do|can) i play$|^how does (?:this|the) (?:game|website|site|page|museum|thing) work$|^where (?:do|should) (?:i|we) (?:start|begin|go)(?: now| next)?$|^(?:now )?what now$|^help me$/,
    c=>({text:c.hint??'One thing at a time. Face something that’s lit, stand still for a moment, and I’ll tell you what it is.'})],
  [/^(?:(?:im|i am|this is|its) )?(?:so |a bit |kind of |really |very )?(?:bored|boring)$/,
    ()=>({text:'Then let’s hear something. Walk up to anything that looks like a tape, or say “play the alarm”.'})],
  [/^(?:(?:ha){2,}h?|(?:he){2,}|hihi|lol|lmao|rofl)$/,()=>({text:'Good. I’m here.'})],
  [/^(?:m*hm+|u+h+|u+m+|e+r+m*|let me (?:think|see|look))$/,()=>({text:'Take your time.'})],
  [/^(?:whatever|meh|so what|who cares|i dont care)$/,()=>({text:'That’s allowed here, too.'})],
  [/^(?:o+h? my (?:god|gosh|goodness|word)|holy (?:cow|moly|smoke|moses)|w+h?oa+h?|yay+|hurray|hooray|woo+ ?hoo+|wow|amazing|cool|beautiful|incredible|this is (?:amazing|cool|beautiful|great|incredible|awesome|fun|nice)|i (?:love|like) (?:it|this|this place|it here)|nice|awesome|great|lovely)$/,
    ()=>({text:'Stay with it, then. There’s no closing time.'})],
  [/^(?:please )?(?:shh+|(?:be )?quiet|shut up|stop talking|dont talk|leave me alone|(?:i want to|let me|can i|id like to) (?:walk|be|go) alone|hush|silence|give me (?:a moment|some space)|go away|(?:i would|id|i) rather (?:be|walk|go) (?:alone|by myself)|(?:can you |could you |please )*(?:stop|dont|do not) follow(?:ing)? (?:me|us)|(?:can you |could you |please )*stop walking (?:with|behind|next to) me|(?:you talk |too )(?:too )?(?:much|many words)|too much (?:talking|text))(?: please| now)*$/,
    ()=>({text:lines['host.alone'].text,act:'hush'})],
  [/^(?:ok |okay |please |you can )*(?:come back|talk to me|say something|keep me company|walk with me|come (?:here|along|with (?:me|us)|closer|over here)|follow me|stay with me|you can talk(?: again)?|are you still there)(?: to me| now| please)*$/,
    c=>({text:c.alone?'Walk alone is on. You can change it on the pause page.':c.next??'I’m here. Let’s keep going.',act:'wake'})],
  [/^where are you(?: (?:now|friend|guide|hiding))?$|^i (?:cant|cannot|dont) see you$|^show yourself$/,
    c=>({text:c.alone?'Walk alone is on. You can change it on the pause page.':'Not far away. Look for the small green light.'})],
  [/^(?:are you|you are|youre|why are you|stop)(?: (?:always|still|really))* (?:following|behind|chasing|stalking) (?:me|us)$/,
    c=>({text:c.alone?'Walk alone is on. You can change it on the pause page.':'I walk with you. If you’d rather be alone, say so.'})],
  [/\bwhere have (?:we|i) (?:been|walked|gone)\b|^where (?:was|were|did) (?:i|we)(?: walk| go| been)?(?: on the moon| outside| out there| before| just now| all this time)?$|\bwhat have (?:we|i) (?:seen|done|heard)\b|\bshow (?:me |us )?(?:our|my) (?:own )?(?:footprints|footsteps|steps|path|trail)\b|\bour walk so far\b|\bwhat did (?:we|i) do\b/,
    c=>({text:c.recap,act:'reveal'})],
  [/^(?:can|may|could|should) (?:i|we) (?:come|visit|be) (?:back|again|here again)\b|^will (?:this|you|it|everything) (?:still |all )?be here (?:tomorrow|next|later|again|when)\b/,
    ()=>({text:'Yes, as often as you like. I’ll be here.'})],
  [new RegExp(asides.rest.ask.source+'|^(?:can|could|may) (?:i|we) sit(?: down)?(?: (?:here|now|somewhere))*$|^(?:is there|where is|wheres|where are)(?: (?:a|the|any))? (?:bench(?:es)?|chairs?|seats?|cafe)(?: (?:here|in here))?$'),
    c=>inHand(c,{text:'Press Escape, or hold the top left corner. Everything waits for you.'})],
  [/^(?:good ?bye|bye|bye bye|see you|see you later|i have to go|i need to go|i want to (?:go home|leave|go now)|(?:im |i am |all )?(?:finished|done)|im leaving|good night|farewell|lets finish|im done)(?: friend| guide| now)?$/,
    c=>({text:c.goodbye,act:'goodbye'})],
  [/\b(?:is|are) (?:this|these|those|it|they|the) ?(?:tapes?|recordings?|voices?|photos?|photographs?|radio|sounds?)? ?(?:real|original|authentic|fake|live|ai generated|made up)\b(?! (?:moon|flag|dust|mirror|crater|door|person|eagle|films?|negatives?|cameras?)\b)|^(?:is|are) (?:this|these|those|it|they|that)(?: an?| the)? (?:real|original|authentic|genuine|fake) (?:tapes?|recordings?|voices?|photos?|photographs?|pictures?|films?|videos?|footage|radio|sounds?|ones?)$/,
    ()=>({text:'The voices are NASA’s mission tapes and the photographs are NASA scans. The music, the projector noise and the footsteps were made for this museum.'})],
  [/^(?:what is this place|where am i really|what is this|what is soundings|what is this museum|why does this (?:place|museum) exist)$/,
    c=>c.facing?null:{text:'It’s a museum of one mission, Apollo 11. The tapes, films and photographs hang by how alike they are. Walk a few steps and the neighbours change.'}],
  [/^(?:test|testing|one two three|(?:hello )?you there|(?:can|do|did|could) you hear me|are you listening|how (?:do|can) (?:i|we) (?:talk|speak|write|chat) (?:to|with) you)(?: now)?$/,
    c=>({text:c.live?'I can hear you.':'I can read you. Type anything.'})],
  [new RegExp(asides.rude.ask.source+'|^i (?:dont|do not) like (?:it|this|you|this (?:place|museum|game)|the museum)(?: here)?$'),()=>({text:'That’s all right. I’m still here.'})]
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
