const titles='plates.json, the titles of all 1,361 prints in the room'
const roll='plates.json, AS11-44-6565 to 6643, event and roll order. mission.js, event ranges'
const table='words.js and flock.js, the word table and how the prints gather'
const stood='The photographs the visitor matched outside. Places of the cameras in walk/moon/poses.js'
const corners='riddle.js and riddles.js, the lookalikes in words.bin and where each print hangs'
const catalogue=frame=>'plates.json, '+frame+', the title in the catalogue'
const ground='plates.json, prints of the Moonwalk. What is placed and what is made up: docs/tranquility.md'
export default {
  lines:{
    'photographs.word':{text:'Give me a word you can’t photograph.',source:'host'},
    'photographs.first':{text:'I’ll start, then. Loneliness.',source:'host'},
    'photographs.later':{text:'All right. Say one word whenever you like.',source:'host'},
    'photographs.fits':{text:'The room put this one first. Does it fit?',sure:false,source:table},
    'photographs.is':{text:'The room put this one first. Is this what you meant?',sure:false,source:table},
    // An answer from an earlier visit, so it is only ever written on the page.
    'photographs.before':{text:'Someone here said yes to this one. Would you?',sure:false,source:'soundings.words, answers kept on this device',private:true},
    'photographs.next':{text:'Then this one, maybe?',sure:false,source:table},
    'photographs.third':{text:'Last try. This one?',sure:false,source:table},
    'photographs.lone':{text:'Probably not here. Unless this is it?',sure:false,source:table},
    'photographs.none':{text:'Then it isn’t on this wall. That’s an answer too.',source:'host'},
    'photographs.time':{text:'No hurry. Walk up to the one you’d choose.',source:'host'},
    'photographs.agree':{text:'Then it’s yours. The prints like it are coming closer.',source:'flock.js, the prints nearest in the image comparison'},
    'photographs.yours':{text:'That one, then. The room had another idea. Yours counts.',source:table},
    'photographs.return':{text:'You kept this one. Does it still fit?',source:'friend.walk.kept, this visit only'},
    'photographs.still':{text:'Good. Then it stays yours.',source:'host'},
    'photographs.changed':{text:'Words move. So can you.',source:'host'},
    // For somebody who has been out on the Moon, see lines-outside.js
    'photographs.there':{text:'You stood where this was taken. Out there you could turn round. This print can’t.',source:stood},
    'photographs.there.these':{text:'You stood where these were taken. Out there you could turn round. A print can’t.',source:stood},
    'photographs.there.ground':{text:'You’ve walked on a copy of this ground. Its stones lie where photographs like these show them. The soil between is made up.',source:ground},
    'photographs.walk':{text:'No title in this museum has his name. Shall I show you what we have instead?',source:titles},
    'photographs.way':{text:'This way. Follow the light.',source:'host'},
    'photographs.alone':{text:'No title in this museum has his name. Go to The Photographs and ask me there.',source:titles},
    'photographs.nowalk':{text:'All right. Ask me again when you want to see it.',source:'host'},
    'photographs.empty':{text:'I looked. No title here has his name. So this frame came empty.',source:titles},
    'photographs.gap':{text:'The catalogue gives no time for these. On the roll they come between the others.',sure:false,source:roll},
    'photographs.out':{text:'That was the whole roll. The empty frame stays.',source:roll},
    'photographs.how':{text:'Two models scored every print for your word. Near and still means sure. Far and restless is a guess.',source:table},
    'photographs.hint':{text:'Say one word, and the prints that might fit it leave the wall. Then you decide.',source:table},
    // The game with the corner of a photograph, see riddle.js.
    'photographs.riddle':{text:'I have a corner of one photograph. Shall we find the rest?',source:corners},
    'photographs.riddle.later':{text:'All right. Say “a riddle” whenever you like.',source:'riddle.js, the words that begin it'},
    'photographs.riddle.get':{text:'One moment. I’ll get you a corner.',source:'riddles.js'},
    'photographs.riddle.light':{text:'Walk, and watch my light. The calmer it is, the nearer you are.',source:corners},
    'photographs.riddle.in':{text:'Try farther in, towards the big Earth on the end wall.',source:corners},
    'photographs.riddle.out':{text:'Try the other way, back towards Shadow.',source:corners},
    'photographs.riddle.low':{text:'It hangs right here. Look low, near the floor.',source:corners},
    'photographs.riddle.level':{text:'It hangs right here, about as high as your eyes.',source:corners},
    'photographs.riddle.high':{text:'It hangs right here. Look up, at the top rows.',source:corners},
    'photographs.riddle.lead':{text:'Shall I lead you?',source:'host'},
    'photographs.riddle.on':{text:'Good. It’s still in this room.',source:corners},
    'photographs.riddle.alike':{text:'These two look alike to the models. Yours is another one.',source:'words.bin, the nearest prints in the image comparison'},
    'photographs.riddle.near':{text:'Not this one. But you’re near.',source:corners},
    'photographs.riddle.not':{text:'Not close.',source:corners},
    'photographs.riddle.twin':{text:'That one shows it too. Here is the one your corner is from.',source:'riddles.js, its neighbours on the film'},
    'photographs.riddle.again':{text:'I have another corner. Shall we go on?',source:'riddles.js'},
    'photographs.riddle.all':{text:'You’ve found all 24. Shall we begin again?',source:'soundings.riddles, kept on this device',private:true},
    'photographs.riddle.done':{text:'All right. The other corners can wait.',source:'host'},
    'photographs.riddle.slow':{text:'The photograph isn’t arriving. Let’s try again later.',source:'host'},
    'photographs.riddle.hint':{text:'Find the photograph your corner is from. The calmer my light, the nearer you are.',source:corners},
    'photographs.riddle.there':{text:'I keep corners of photographs in The Photographs. Ask me there, and we’ll find the rest.',source:'riddles.js'},
    'photographs.riddle.sent':{text:'Somebody sent you a piece of a photograph. The rest hangs in The Photographs. Come.',source:'the address of this page, #find'},
    // What each of them is. The titles are the catalogue's, and what else is known has its own source.
    'photographs.riddle.1':{text:'A bag of rubbish. Empty food packets went out in it.',source:catalogue('AS11-40-5850')+'. The bag: walk/moon/lander-lower.js'},
    'photographs.riddle.2':{text:'Earth, above the horizon of the Moon near Mare Smythii.',source:catalogue('AS11-44-6547')},
    'photographs.riddle.3':{text:'The tip of Apollo 11, seen from the launch tower.',source:catalogue('S69-39961')},
    'photographs.riddle.4':{text:'The docking target. It helped Columbia and Eagle to meet exactly.',source:catalogue('AS11-36-5365')+'. AS11-36-5403, “The target used to dock with Eagle”'},
    'photographs.riddle.5':{text:'A boot print in lunar dust.',source:catalogue('AS11-40-5878')},
    'photographs.riddle.6':{text:'The seismometer. It listened to the ground of the Moon for three weeks.',source:catalogue('AS11-40-5953')+'. The three weeks: see after.quake in lines-outside.js'},
    'photographs.riddle.7':{text:'Columbia, over the Sea of Tranquility.',source:catalogue('AS11-37-5446')},
    'photographs.riddle.8':{text:'Columbia, upside down in the sea. Soon after, it righted itself.',source:catalogue('S69-41567')},
    'photographs.riddle.9':{text:'Eagle, at Tranquility Base.',source:catalogue('AS11-40-5962')},
    'photographs.riddle.10':{text:'Eagle, still attached to the upper stage of the rocket.',source:catalogue('AS11-36-5313')},
    'photographs.riddle.11':{text:'The crater Messier, seen from Columbia. It’s longer than it is wide.',source:catalogue('AS11-42-6305')},
    'photographs.riddle.12':{text:'One of three parachutes. Below them, Columbia reaches the Pacific.',source:catalogue('USN-A11-SPLASH')},
    'photographs.riddle.13':{text:'Small engines for steering, and the Moon behind them.',source:catalogue('AS11-44-6541')+', “A spacecraft thruster against the Moon”'},
    'photographs.riddle.14':{text:'The small half disk is Earth, in the sky behind Eagle.',source:catalogue('AS11-40-5924')},
    'photographs.riddle.15':{text:'The Sun shines into the lens here. Beside it are clouds over Earth.',source:catalogue('AS11-36-5293')},
    'photographs.riddle.16':{text:'The laser reflector. Lasers from Earth still hit it today.',source:catalogue('AS11-40-5952')+'. Lasers: see outside.mirror in lines-outside.js'},
    'photographs.riddle.17':{text:'Equipment inside the spacecraft, on the way to the Moon.',source:catalogue('AS11-36-5382')},
    'photographs.riddle.18':{text:'A valley east of the crater Secchi U, seen from Columbia.',source:catalogue('AS11-42-6307')},
    'photographs.riddle.19':{text:'A small bright crater near Chaplygin, through the long lens.',source:catalogue('AS11-38-5590')+', a telephoto view'},
    'photographs.riddle.20':{text:'Ethiopia and the Indian Ocean, near the line between day and night.',source:catalogue('AS11-44-6692')},
    'photographs.riddle.21':{text:'The crater Maskelyne G. The Sun is low, so its floor is dark.',source:catalogue('AS11-42-6326')},
    'photographs.riddle.22':{text:'Two small craters in a large one, Daedalus. It’s on the far side.',source:catalogue('AS11-41-6151')},
    'photographs.riddle.23':{text:'The rim of a crater near Hipparchus. Its floor lies in shadow.',source:catalogue('AS11-38-5606')},
    'photographs.riddle.24':{text:'A crater rim in very low light. The catalogue doesn’t name it.',source:catalogue('AS11-38-5609')}
  },
  answers:[
    {ask:/^(?:what (?:can|do|should) (?:i|we) do (?:here|in here|in this room|now)|how does this (?:room )?work|what is this room(?: for)?)$/,id:'photographs.hint',room:'The Photographs'},
    {ask:/^(?:(?:please|can you|give me|tell me|ask me|do you have|i want|lets play) )?(?:a|another) (?:riddle|puzzle)$/,id:'photographs.riddle.there'}
  ]
}
