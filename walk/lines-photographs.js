const titles='plates.json, the titles of all 1,361 prints in the room'
const roll='plates.json, AS11-44-6565 to 6643, event and roll order. mission.js, event ranges'
const table='words.js and flock.js, the word table and how the prints gather'
const stood='The photographs the visitor matched outside. Places of the cameras in walk/moon/poses.js'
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
    'photographs.who':{text:'The catalogue here gives the roll, the lens and the event. It doesn’t say who held the camera.',source:'plates.json, the notes carry no photographer'},
    'photographs.hint':{text:'Say one word, and the prints that might fit it leave the wall. Then you decide.',source:table}
  },
  answers:[
    {ask:/^(?:who (?:took|shot|made) (?:it|this|that|these|those|them)(?: one| photos?| pictures?| photographs?| prints?)?|who (?:was|is) the photographer|who held the camera)$/,id:'photographs.who',room:'The Photographs'},
    {ask:/^(?:what (?:can|do|should) (?:i|we) do (?:here|in here|in this room|now)|how does this (?:room )?work|what is this room(?: for)?)$/,id:'photographs.hint',room:'The Photographs'}
  ]
}
