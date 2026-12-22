const page='Air-to-ground transcript, scan 314 (printed page 312)'
const flight='Machine caption of radio-1-08-369000-8287744 (HR1.08), lab/data.json'
const gold='AS11-40-5930 and AS11-40-5931, NASA scans'
const ear='Machine caption field of radio-2-28-369000-7982080 (HR2.28), lab/data.json'
const guidance='Machine caption of radio-1-21-369000-8299008 (HR1.21), lab/data.json'

export default {
  lines:{
    // Your call
    'call.on':{text:'Keep walking. The next mark is where they ask.',source:page+', 102:38:48'},
    'call.ask':{text:'The crew asks about the alarm. You’re Houston. Keep landing, or turn back?',source:page+', 102:38:48'},
    'call.fresh':{text:'That was five seconds. Take longer if you like. Keep landing, or turn back?',source:page+', 102:38:48 to 102:38:53'},
    'call.taken':{text:'That’s your call. It’s up on the wall.',source:'host'},
    'call.walked':{text:'You kept walking. In here, that’s a go.',source:'host'},
    'call.unsure':{text:'That’s an honest answer. Let’s hear two other desks first.',source:'host'},
    'call.hall':{text:'Come on into the hall. There are more tapes of this.',source:'host'},
    'call.flight':{text:'Let’s go back ten seconds. Take one step left, to the flight director’s tape.',source:flight},
    'call.guidance':{text:'The machine wrote “What’s a 1202?” there. One more step left.',source:flight},
    'call.second':{text:'There’s an “if” in that one. Same question. Keep landing, or turn back?',source:guidance},
    'call.beside':{text:'That’s what the page has. Yours stays next to it.',source:page+', 102:38:53'},
    'call.page312':{text:'That’s what the page has.',source:page+', 102:38:53'},
    'call.back':{text:'Twenty-one seconds after that, they report the alarm again. Turn round. The page is behind you.',source:page+', 102:38:53 and 102:39:14'},
    'call.page':{text:'“Same alarm.” Now look down the rest of the page. Nobody says stop.',source:page+', 102:39:14 to the end of the page'},
    'call.offer':{text:'There’s a question on this wall. Would you answer it for Houston?',source:page+', 102:38:48'},
    'call.later':{text:'All right. Tell me to ask you again if you change your mind.',source:'host'},
    'call.redo':{text:'Once more, then. Ready?',source:'host'},
    'call.why':{text:'On the Guidance tape the machine wrote “executive overflow”. That’s the only explanation on this wall.',source:guidance},
    'call.who':{text:'I know what this channel carried. I don’t know who was listening.',source:'host'},
    'call.said':{text:'The machine wrote “executive overflow”. Then, “If it does not occur again, we’re fine.”',source:guidance},
    'call.desks':{text:'Step left or right. Each desk has its own tape of the same seconds.',source:'lab/data.json, time.focus'},
    'call.edge':{text:'There’s something at the edge of a photograph down there. Come and see?',source:gold},
    'call.label':{text:'There’s an empty label at the other end of the hall. Shall we?',source:ear},
    'call.way':{text:'This way. Follow the light.',source:'host'},
    'call.free':{text:'All right. Then we just wander.',source:'host'},
    // For somebody who has been out on the Moon, see lines-outside.js
    'call.there':{text:'When this alarm came, nobody had ever stood on the Moon. You’ve been out there already.',source:page+', 102:38:30. The first step came at 109:24, page 377'},
    // Walk off the edge
    'edge.come':{text:'Come and stand here. One of these pictures has something at its edge.',source:gold},
    'edge.gold':{text:'See the scrap of gold, high up at the right edge? What could it be?',source:gold},
    'edge.look':{text:'Two searches started from this picture too. Watch the left.',source:'lab/data.json, atlas ranks for 5930'},
    'edge.image':{text:'This one compared the whole picture. Do you see any gold?',source:'AS11-40-5941, first by DINOv2 in lab/data.json'},
    'edge.title':{text:'This one only had the title to go on.',source:'AS11-37-5502, first by SigLIP 2 title in lab/data.json'},
    'edge.feet':{text:'So trust your feet. Step to the right, off the edge of the picture.',source:'host'},
    'edge.next':{text:'It was the very next picture on the roll. The image search had it 725th.',source:'lab/data.json, photo.stats.imageRank'},
    'edge.proof':{text:'Forty-one points line up. They show how the pictures fit, not when they were taken.',source:'lab/data.json, photo.stats.ties'},
    'edge.why':{text:'A search looks at the whole picture. The gold is a tiny bit of this one.',source:gold},
    // The blank label
    'ear.come':{text:'Over here. One label on this wall is empty.',source:ear},
    'ear.offer':{text:'The machine left this one blank. Blank isn’t the same as silent. Shall we listen?',source:ear},
    'ear.free':{text:'All right. It’ll keep.',source:'host'},
    'ear.words':{text:'Did you catch any words? Tell me, and they go on the label.',source:'host'},
    'ear.yours':{text:'Then that’s what it says, for you and me.',source:'host'},
    'ear.write':{text:'Go on. What did you hear?',source:'host'},
    'ear.lost':{text:'This tape isn’t sounding right now, so I can’t ask you. Let’s walk on.',source:'host'},
    'ear.fine':{text:'Fine. It’s a hard one.',source:'host'},
    'ear.other':{text:'Now another tape, then yours again.',source:'host'},
    'ear.same':{text:'The same call, do you think?',source:'host'},
    'ear.yes':{text:'The sound search says so too. It only says maybe.',source:'lab/data.json, voice.rows HR2.28 match, score 0.836'},
    'ear.no':{text:'You could be right. The sound test is sometimes wrong.',source:'Fifteen of 480 shifted controls passed the cutoff, walk/lab/missing.js'},
    'ear.unsure':{text:'That’s where the search stopped too. It only says maybe.',source:'lab/data.json, voice.rows HR2.28 match, score 0.836'},
    'ear.many':{text:'Thirty-four tapes sound like this one. They could all be copies of one call.',source:'lab/data.json, 34 of 98 rows match'},
    'call.right':{text:'I’m not going to mark it. On the page, Houston’s answer comes five seconds later.',source:page+', 102:38:48 to 102:38:53'}
  },
  answers:[
    {ask:/^(?:please )?(?:ask me(?: again| once more)?|(?:let me |can i )?(?:try|do|answer|play) (?:that|it|the call)? ?again|let me (?:try|answer|do it)|my call|id like to answer)(?: please)?$/,id:'call.redo',room:'Twenty-three seconds'},
    {ask:/^(?:whats|what is|what was|what does|what did)(?: a| an| the| that)? (?:1202|twelve oh two|twelve o two|program alarm|1202 alarm|alarm|1202 program alarm)(?: mean| about)?$/,id:'call.why',room:'Twenty-three seconds'},
    {ask:/^what (?:did|does|do) (?:the )?guidance(?: desk| tape| officer)? (?:say|answer|tell them)$/,id:'call.said',room:'Twenty-three seconds'},
    {ask:/^(?:next|another|other|change|the next) (?:desk|tape|channel)s?$|^step (?:sideways|to the side|across)$|^(?:who|what) else (?:is there|was there)$/,id:'call.desks',room:'Twenty-three seconds'},
    {ask:/^who (?:heard|was listening|listened|could hear|else heard)\b/,id:'call.who',room:'Twenty-three seconds'},
    {ask:/^(?:was|am|is) (?:i|that|it) (?:right|correct|wrong)$|^did i get (?:it|that) right$|^(?:whats|what is) the (?:right|correct) answer$/,id:'call.right',room:'Twenty-three seconds'},
    {ask:/^why$|^why (?:didnt|did not|couldnt|could not|cant|cannot|did|dont)\b.*\b(?:search|searches|computer|machine|model|models|it|they|find|found|miss|missed|see)\b/,id:'edge.why',room:'Beyond the photograph'}
  ]
}
