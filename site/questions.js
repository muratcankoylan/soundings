// Select reviewed stops in the same order as the installation. Unknown subjects,
// unsupported claims and ambiguous clocks fall through without a guessed route.
// The original text is also needed for room-relative requests in walk/point.js.
export function resolve(text) {
  if (typeof text !== 'string' || !text.trim() || text.length > 220) {
    throw new TypeError('Expected a question of 1 to 220 characters')
  }
  if (text.length <= 200) {
    const surface = surfaceRoute(text)
    if (surface) return {text, intent:'surface-' + surface, path:[...surfacePaths[surface]]}
    const intent = descentRoute(screen(text))
    if (intent) return {
      text, intent, path:[...descentPaths[intent]],
      confidence:intent === 'ground' ? 'contextual' : 'interpretive',
      reason:reasons[intent]
    }
  }
  return {text, intent:null, path:[], confidence:'declined',
    reason:'This descent guide has no reviewed route for that question.'}
}

function words(text) {
  return (text.toLowerCase().match(/[a-z0-9]+/g) || []).join(' ')
}

function known(q, vocabulary) {
  return q && q.split(' ').every(word => vocabulary.has(word))
}

function surfaceRoute(text) {
  const source = text.toLowerCase().replace(/’/g, "'").replace(/[–—]/g, '-')
  if (/[^a-z0-9\s.,?!'"-]/.test(source)) return
  const q = words(source)
    .replace(/\bmoon (walk(?:ing)?)\b/g, 'moon$1')
    .replace(/\bfoot (prints?)\b/g, 'foot$1')
    .replace(/\bapollo (?:eleven|one one|1 1)\b/g, 'apollo 11')
    .replace(/\b1st\b/g, 'first')
  if (!known(q, surfaceWords)) return
  if (/\b(?:apollo (?!11\b)|11 1|11 6|command module|earth|[a-z]+n t)\b/.test(q)) return
  if (/\b(?:for a man|say a|said a|word a|first words|first (?:man|voice)|how much gravity)\b/.test(q)) return

  const context = /\b(?:apollo 11|moon|moons|lunar|armstrong|neil|moonwalk(?:ing)?|eva|eagle)\b/.test(q)
  const first = /\b(?:first steps?|(?:one|1) small step|small step for man|giant leap|set foot on (?:the )?(?:moon|lunar surface)|(?:first )?stepp(?:ed|ing) (?:out )?on(?:to)? (?:the )?(?:moon|lunar surface)|first (?:moon|lunar) steps?)\b/.test(q)
  const documents = /\b(?:transcript|transcription|printed|scan)\b/.test(q)
  const timing = /\b(?:clocks|disagree\w*|mismatch|conflict\w*|gap|timestamps|timing|discrepancy)\b/.test(q)
  if (timing || /\b(?:clock|times?|timestamp|agree|match|contradict)\b/.test(q) || (documents && /\bcompare\b/.test(q))) {
    if (!first || !(documents || timing)) return
    if (/\b(?:when|what was said|what did|what s in|what time (?:did|was))\b/.test(q)) return
    return 'clock'
  }
  if (/\b(?:when (?:did|was|were|is)|when (?:the )?first)\b/.test(q)) return
  if (first) {
    if (/\b(?:how (?:far|deep)|training|simulations?|footprints?)\b/.test(q)) return
    return 'first-step'
  }
  const ladder = /\bladder\b/.test(q)
  const prints = /\b(?:footprints?|boot (?:marks?|prints?|treads?)|treads?|boots? (?:sink|sinking)|how (?:far|deep).*boots?)\b/.test(q)
  const soil = /\b(?:surface|dust|soil|powder\w*|regolith|under (?:their|his|the) (?:feet|boots)|toe)\b/.test(q)
  const walk = /\b(?:walk(?:ed|ing)?|moonwalk(?:ing)?|moving|movement|move|gravity|simulations?|training)\b/.test(q)
  if (!context && !(ladder && /\b(?:houston|lander|module|crew|astronauts?)\b/.test(q) ||
      prints && /\b(?:play|hear|boots?|dust|soil|crew|astronauts?|how deep)\b/.test(q) ||
      soil && /\b(?:boots?|astronauts?)\b/.test(q))) return
  if (!prints && /\bhow (?:far|deep)\b/.test(q)) return
  if (ladder) return prints || walk ? null : 'ladder'
  if (prints) {
    if (/\b(?:gravity|training|first|this|that|these|those|which|from (?:neil|armstrong)|armstrong s (?:boot|footprint))\b/.test(q)) return
    return 'footprints'
  }
  if (/\b(?:moonwalk|eva)\b/.test(q) && !soil && !/\b(?:gravity|mov\w*|train\w*|walk(?:ing|ed)?)\b/.test(q) &&
      /\b(?:explore|follow|take|show|play|hear|listen|through|tour)\b/.test(q)) return 'overview'
  if (walk && !/\b(?:toe|powder\w*|fine)\b/.test(q)) return 'walking'
  if (soil) return 'soil'
}

function normalize(text) {
  return words(text)
    .replace(/\b(?:twelve|12|one two|1 2) (?:oh |o |zero |0 ?|hundred (?:and )?)(one|two|too|won|[12])\b/g,
      (_, n) => ['one','won','1'].includes(n) ? '1201' : '1202')
    .replace(/\bapollo (?:eleven|1 1)\b/g, 'apollo 11')
    .replace(/\b(?:a larm|all arm)\b/g, 'alarm')
    .replace(/\bun certainty\b/g, 'uncertainty')
    .replace(/\b(?:not sure|no longer sure)\b/g, 'unsure')
    .replace(/\b(?:go no go|go or no go)\b/g, 'decision')
}

// Keep 12:02 distinct from 1202. Screen the phase, speaker and claim before
// treating playback instructions as part of the question.
function screen(text) {
  if (/\b(?:ascent|climb\w*|(?:way|go|going|went|back|coming|come|lift) (?:back )?up|away from (?:the )?(?:moon|surface)|liftoff|lift off|return to (?:earth|orbit)|(?:start|begin|initiate|commence|enter)(?:s|ing|ning|ed)? (?:the |their |its |our )?(?:powered )?descen\w*)\b/.test(normalize(text))) return
  text = text.replace(/^\s*pardon me\b[ ,]*/i, '')
  if (/\d[.:/]\d|[^\x00-\x7f‘’“”–—…]/.test(text)) return
  const q = normalize(text)
    .replace(/\b(?:abort or (?:carry on|continue|go|keep going)|(?:go|continue) or abort)\b/g, 'decision')
    .replace(/\b(?:might|could|would) not make it\b/g, 'at risk')
    .replace(/\bpress on\b/g, 'proceed')
    .replace(/\bon board\b/g, 'onboard')
  if (!known(q, descentWords)) return
  if (/\bhow (?:much longer|long)\b/.test(q) && !/\b(?:callout\w*|count\w*)\b/.test(q)) return
  if (/\b(?!(?:11|60|30|1201|1202)\b)\d+\b/.test(q)) return
  if (unsupported.some(test => test.test(q))) return
  return q.replace(/\breplay(?:s|ed|ing)?\b/g, 'play')
    .replace(/\b(?:readout|(?:to|please) read)\b/g, 'a reading')
    .replace(/\b(?:come|comes|came|coming) back\b/g, 'again')
    .replace(/\b(?:the )?room (?:in|at) houston\b|\bhouston side conversation\b/g, 'control room')
    .replace(/\bstart(?:s|ed)? (?=complain\w*\b)/g, '')
    .trim().replace(/\s+/g, ' ')
}

const unsupported = [
  /\b(?:apollo(?! 11\b)|airplane|after (?:the |they |eagle |lunar |moon |already )*(?:land\w*|touch ?down|descent)|once (?:they )?land\w*|(?:on|from) the (?:lunar |moon )?surface)\b/,
  /\b(?:go for (?:the )?landing|(?:permission|clear\w*) (?:for|to) (?:the )?land\w*|powered descent|take off)\b/,
  /\b(?:beep\w*|buzzer|buzzing|noise|sound of|prove|cause\w*|why|explain|what if|would have|would ve)\b/,
  /\b(?:how many|what time|exact|when exactly|(?:which|what|whose) (?:person|voice|speaker))\b/,
  /\b(?:would .*have (?:been|happened)|(?:who|which) (?:exactly )?(?:said|spoke|person))\b/,
  /\b(?:feeling|felt|identify|plane|fix|reason|technical|step|cause|actual time|at what time)\b/,
  /\b(?:who (?:is|was|s|said|spoke)|what does .*stand for|which .*voice|names?|order|(?:they|crew|astronauts|neil|buzz|armstrong) (?:think|feel))\b/,
  /\b(?:after (?:they |eagle |the |crew |had )*touched down|on the moon|who .*voice|how did .*work)\b/,
  /\bstop(?:ped)? (?:the )?(?:descent|computer|landing|descending)\b/,
  /\b(?:afraid|panic\w*|nerv\w*|scared|worried|blame|abort\w*|press|forget|without|leave out)\b/,
  /\b(?:what (?:do|does|did) .*mean\w*|what (?:is|are|was|were) (?:a |the )?120[12]$)\b/
]

function descentRoute(q) {
  if (!q) return
  const descent = /\b(?:land(?:ed|ing)?|touch ?down|descen\w*|(?:final|lunar) approach|(?:way|coming|going|carry on|came|make it|started|getting) down|eagle|to the surface)\b/.test(q)
  const mission = /\b(?:crew\w*|astronaut\w*|houston|lunar module|lm|capcom|apollo 11|a11|onboard)\b/.test(q)
  const code = /\b(?:1201|1202)\b/.test(q)
  const computer = /\b(?:program(?:me)?|computer\w*|agc|overflow|overload)\b/.test(q)
  const warning = /\b(?:alarm\w*|warning\w*|alert\w*|overflow|overload|error codes?)\b/.test(q) ||
    computer && /\b(?:trouble|issue\w*|problem\w*|complain\w*|malfunction\w*|acting up|error\w*|flash\w*|glitch\w*|wrong)\b/.test(q)
  const fuel = /\b(?:fuel|propellant|gas|reserves?|burn time|hover\w*)\b/.test(q)
  const timing = /\b(?:(?:sixty|thirty|60|30) seconds?|(?:a|one|half) minute|countdown|count(?:ing)? down|call\w* (?:out )?(?:the )?seconds)\b/.test(q)
  const calls = /\b(?:call\w*|count\w*|warning\w*|hear|tell|told)\b/.test(q)
  const risk = /\b(?:uncertain\w*|unsure|doubt\w*|risk\w*|at stake|in question|concern\w*|hesita\w*|hairy|iffy|dicey|shaky|critical|rough|high stakes|tense|tension|call it off|pressure|trouble|tight|uneasy|touch and go|sure thing|close (?:call|one)|how close|give up|going to plan|go wrong|danger\w*|problems|stressful)\b/.test(q)
  if (fuel || timing) {
    if (code || computer || /\b(?:alarm\w*|guidance|flight)\b/.test(q)) return
    if (/\bout of\b/.test(q) && !(/\brunning out\b/.test(q) && (calls || risk))) return
    if (/\b(?:how much|how little|seconds? (?:before|until|to))\b/.test(q) && !calls) return
    if (/\b(?:until touchdown|until landing|seconds? to (?:touchdown|landing))\b/.test(q)) return
    if (fuel && (timing || calls || /\b(?:margin|low|dwindling|decision)\b/.test(q) || (descent && risk))) return 'margin'
    if (timing && (descent || /\b(?:hover\w*|fuel|propellant|calls?|callouts?)\b/.test(q) ||
        /\b(?:60|sixty)\b/.test(q) && /\b(?:30|thirty)\b/.test(q))) return 'margin'
    return
  }

  // Houston's transmitted answer and the internal controller loops have
  // different audiences. Only explicit controller context selects the latter.
  const guidance = /\b(?:guidance(?! computer)|guido)\b/.test(q)
  const control = /\b(?:flight (?:director|loop)|ground loop|control room|backroom|mcc|mocr|guido|guidance loop)\b/.test(q)
  const internal = /\b(?:one another|each other|internal|among\w*|chatter|behind|inside|back and forth|confer\w*|advise\w*|advice|recommend\w*|discuss\w*|loop\w*|talk it over|work out|channel\w*)\b/.test(q)
  if ((guidance && /\b(?:flight|director)\b/.test(q)) || (control || guidance) && (internal || warning || code) ||
      (/\b(?:controllers?|houston|mission control|ground|flight)\b/.test(q) && internal)) {
    return /\b1201\b/.test(q) ? null : 'ground'
  }
  const again = /\b(?:repeat\w*|recurr\w*|again|other|another|same (?:kind|type|code|alarm)|differen\w*|twice|multiple|keeps|more than once|compar\w*|change\w*|next|both|after (?:the )?first|more than one|second (?:time|alarm|warning))\b/.test(q)
  if (/\b1201\b/.test(q) || (again && (code || warning || /\bcodes?\b/.test(q)))) return 'repeat'
  const reading = /\b(?:(?:a|the|for) read(?:ing)?|request for help|ask\w* .*reading)\b/.test(q)
  if (((warning || code) && (/\b(?:first|initial\w*|starts?)\b/.test(q) || reading)) ||
      (reading && /\bgo ahead\b/.test(q))) return 'first'
  const decision = /\b(?:decis\w*|decid\w*|clear\w*|continu\w*|respond\w*|response|repl\w*|answer\w*|greenli\w*|go (?:ahead|on|call)|the go|permission|proceed\w*|green light|say back|said back|keep (?:going|descending|landing)|authoriz\w*|approv\w*|carry on|okay|ok|(?:give|gave|saying|said|say) .*go|(?:say|said|saying) go)\b/.test(q)
  if (decision && (code || warning || descent || (mission && /\b(?:go|continue|proceed|keep going)\b/.test(q)))) {
    if (!(code || warning) && /\b(?:for (?:the )?descent|to land)\b/.test(q)) return
    return 'decision'
  }
  if (code) return 'first'
  if (descent && ((risk && !computer) || /\bconcern\b/.test(q))) return 'uncertainty'
  if (warning && (descent || computer || mission || /\b(?:error codes?|on the radio)\b/.test(q))) return 'alarm'
}

const surfaceWords = new Set(`
1 11 6 a about across agree all an and apollo are armstrong around as ask astronaut astronauts at
audio back be begin between boot boots both bring but by call called calls came can clip clips clock
clocks come coming command commander compare comparison conflict conflicting contradict control could
crew d day deep describe described describes description detail details did differ difference
different difficult difficulty disagree disagreement discrepancy do does down during dust dusty eagle
early earth easier easy eleven eva experience explore far feel feet felt find fine first follow foot
footprint footprints for forward fragment fragments from gap get getting giant go going gravity ground
had hard he hear heard here his houston how i impressions in into is it its ladder lander leap let
like line lines listen live loose low lunar m man mankind mark marks match me mismatch mission module
moment moon moons moonwalk moonwalking move movement moving much neil of off on one onto original out
outside part parts passage people play please powder powdery pressure print printed prints radio read
record recording recordings regolith relay replay report reported right s said say saying says scan
see seen sees separate set show simulation simulations sink sinking sixth small soil some sound sounds
spoken start step stepped stepping steps suit surface t take taking talk talking tape tell than that
the their them then there these they this those through time times timestamp timestamps timing to toe
toes took tour training transcript transcription tread treads two under us view voice voices walk
walked walking want was we were what when where which with word words would written you your
`.trim().split(/\s+/))

const descentWords = new Set(`
11 1201 1202 30 60 a a11 about above across acted acting action actions actual actually advice advise
advised advising after again agc agree agreed ahead air airground airplane alarm alarms aldrin alert
alerts all allowed allowing almost along already alright amid among amongst an and another answer
answered answering answers any anybody anything apollo appear appeared appears approach approached
approaching approve approved archive are area armstrong around as ask asked asking asks astronaut
astronauts at attention audible audio authorization authorize authorized away awkward back background
backroom bad basically be became becomes been beep beeping before beforehand began begin beginning
begins behind being believe best better between big bit bits board both brief bring brought burn but
buzz buzzer by call called calling callout callouts calls came can capcom carried carry carrying catch
certain certainty chance change changed changes changing channel channels chat chatter chatting check
checked checking choices choose clarify clear clearance cleared clearing clears clip clips close
closer cockpit code codes come comes comfortably coming communicate communication communications
compare compared comparing comparison complain complained complaining complains computer computers
concern concerned concerning concerns conclusion conditions confer conferring confidence confident
confirmation confirming confused confusing confusion console consoles context continue continued
continuing control controller controllers conversation conversations correct could count countdown
counted counting counts couple covered crew crewman crewmen critical crucial cue cut d danger
dangerous decide decided deciding decision decisions declining decreasing descend descending descent
describe described describing despite detail details dicey did difference different difficult
difficulty digit digits direct direction directly director discuss discussed discussing discussion
display displayed do does doing doubt doubts down during dwindling each eagle earlier earliest early
edge eh either else end ending enough entire episode er err error errors especially even event events
ever every everybody everyone evidence exactly example exchange exchanged exchanges excuse executive
explain explained explanation extremely facing fall falling familiar famous far fast few figure
figuring final find fine first flash flashed flashing flight fly flying folks follow followed
following follows for forth forward fourth from fuel full further gas gave get gets getting give given
gives giving glitch glitches go going good got great greatest green greenlight greenlit ground group
guaranteed guess guidance guide guido guy guys had hairy half handle handled happen happened happening
happens hard has have having he headset hear heard hearing hello help helps here hesitate hesitated
hesitating hesitation hey hi high hint hit hmm hold houston houstons hover hovering how i if iffy
immediate immediately important in include including information initial initially inside instead
intercom interested internal interrupt interrupted interrupts into is issue issues it its jump just
keep keeps kept kicked kind kinda kinds knew know knows land landed lander landing last late later
lead leading least left less let light like limit line lines listen listening lit little live lm long
longer looking loop loops lot loud low lower lunar m machine made main make makes making malfunction
malfunctioning manage managed margin margins mark matter may maybe mcc me mean means meant meanwhile
mention mentioned message messages middle might minute minutes mission mixed mocr module moment
moments moon more most much multiple near nearing nearly need needed needs neil new next nice normal
notice noticed now number numbered numbers of off officer officers oh ok okay okays old on onboard
once one only open operations operator or original other others out outcome over overflow overhead
overload part particularly parts pass passed past pause people perhaps permission pick picked piling
pilot pilots place plan planned planning play playback playing please pls point popped popping pops
portion possible possibly powered pressed pressure pretty previous prior problem problems proceed
proceeded proceeding program programme prompted propellant pull put question questions quick quickly
quite radio radioed raised ran rang re reach reached react reacted reaction read reading readout reads
ready real really reassuring receive received recognize recommend recommendation recommendations
recommended record recorded recorder recording recordings recur recurred recurring recurs remaining
remember remind repeat repeated repeating replay replied replies reply report reported reporting
request requested requests rerun reserve reserves respond responded responding responds response
result right risk risks risky role room rough run running runs s safe safely safety said same saw say
saying says scenes screen search second seconds section see seeing seemed seems segment send sent
sentence sequence series serious several shaky shift short shortly should show showing shows side sign
signal signals signs since single situation sixty slow small so some someone something sort sound
sounded sounding sounds spare speak speakers speaking specific spoke spoken spot staff stage stake
stakes start started starts stay still stop stopped story straight stress stressful stuff suddenly
sure surface system take taking talk talked talking talks team tell telling tells tense tension terms
text than thanks that the their them then there these they thing things think third thirty this those
though thought threw through thrown tight till time times timing to together told too touch touchdown
toward towards transcript transmission transmissions treat treated trouble troubled try trying turn
turned turns twice two type uh uhh um umm uncertain uncertainties uncertainty under understand
understanding uneasy unsure until unusual up us use used usually ve versus very voice voices vs wait
waiting want wanted warning warnings was watch way ways we well went were what whatever whats when
where whether which while who whole whose why will with within wondering word words work worked
working worry worrying worse worst worth would wow wrong yeah yes yet you your
`.trim().split(/\s+/))

const surfacePaths = {
  'first-step': ['eva-step', 'eva-leap'],
  'clock': ['eva-step', 'eva-leap'],
  'ladder': ['eva-ladder', 'eva-soil'],
  'walking': ['eva-walk', 'eva-training'],
  'soil': ['eva-soil', 'eva-toe', 'eva-print'],
  'footprints': ['eva-print', 'eva-toe'],
  'overview': ['eva-ladder', 'eva-step', 'eva-leap', 'eva-soil', 'eva-toe', 'eva-print', 'eva-walk', 'eva-training'],
}

const descentPaths = {
  uncertainty: ['warning', 'request', 'clearance', 'recurrence', 'sixty', 'thirty'],
  alarm: ['warning', 'request', 'clearance', 'recurrence'],
  first: ['warning', 'request', 'clearance'],
  repeat: ['warning', 'recurrence'],
  ground: ['warning', 'flight', 'guidance', 'request', 'clearance'],
  decision: ['request', 'clearance', 'recurrence'],
  margin: ['sixty', 'thirty'],
}

const reasons = {
  uncertainty: 'One reading of uncertainty is a crew question, a decision and a shrinking propellant margin. The recordings cannot tell us how anyone felt.',
  alarm: 'Listen for the crew reporting a computer alarm and asking Houston for a reading.',
  first: 'The crew reports 1202 and requests a reading. The printed transcript records the reply.',
  repeat: 'Compare the 1202 and 1201 calls. Houston treats the later warning as the same type. This is a selection of calls.',
  decision: 'The printed exchange records permission to continue after a program alarm. This route concerns that decision during descent.',
  ground: 'Two controller channels offer possible context for the 1202 decision. Captions are automatic. Speakers and a direct exchange are unverified.',
  margin: 'One interpretation of the 60 and 30 second calls is a margin for a decision. The calls do not measure time to fuel exhaustion or touchdown.',
}
