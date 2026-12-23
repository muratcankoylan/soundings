const page='Air-to-ground transcript, scan 317 (printed page 315), 102:44:04'
const captions='Machine captions in spindle/369840.json'
export default {
  lines:{
    'shadow.come':{text:'I’m over by the projector. Come and stand in the light with me.',source:'host'},
    'shadow.yours':{text:'There. That one’s your shadow, on the Moon.',source:'light.js, the visitor blocks the projector lamp'},
    'shadow.mine':{text:'And this one is me.',source:'host'},
    'shadow.listen':{text:'Somebody is talking about a shadow on this tape. Which words do you get?',source:page},
    'shadow.step':{text:'Now step sideways. Same second, another tape.',source:captions},
    'shadow.battle':{text:'Here the machine wrote “battle”. I’m not sure, so I’m backing away.',sure:false,source:captions+', HR1.11'},
    'shadow.panel':{text:'And here a “panel”. I wouldn’t bet on that one either.',sure:false,source:captions+', HR1.27'},
    'shadow.page':{text:'This is the printed page. It’s a witness too, not the answer.',source:page},
    'shadow.learn':{text:'That’s how this place works. Stay in one moment and step sideways. You hear the same second on another tape.',source:'host'},
    'shadow.next':{text:'Shall we go and hear it happen? I’ll walk ahead with the light.',source:'host'},
    'shadow.lead':{text:'This way. Follow the light.',source:'host'},
    'shadow.free':{text:'Then we just wander. Go anywhere, I’ll keep up.',source:'host'},
    'shadow.count':{text:'I counted fifteen recorders on that second. The machine wrote “shadow” four times and “battle” six.',
      source:'spindle/369840.json, 15 captioned cuts starting 4.8 to 6.2 s into the minute'},
    'shadow.second':{text:'Seventy-seven seconds later the page has another one. “Faint shadow.”',source:'Air-to-ground transcript, scan 318 (printed page 316), 102:45:21'},
    'shadow.film':{text:'Nobody knows the exact time of this film. Your shadow is the only one in it happening now.',source:'room.json film plate, EXACT FRAME TIMES UNKNOWN'},
    'visor.find':{text:'Someone is taking this picture. Can you find them?',source:'plates.json AS11-40-5903, “the photographer reflected in his visor”'},
    'visor.hint':{text:'Look up, into the gold of the visor. Then hold still.',source:'plates.json AS11-40-5903'},
    'visor.person':{text:'There, very small and white. Is that a person?',source:'plates.json AS11-40-5903'},
    'visor.yes':{text:'I think so too. The catalogue says it’s the photographer, reflected.',source:'plates.json AS11-40-5903'},
    'visor.no':{text:'Hard to tell, isn’t it? The catalogue says it’s the photographer, reflected.',source:'plates.json AS11-40-5903'},
    'visor.lead':{text:'There’s one more picture you should see. This way.',source:'host'},
    'visor.shadow':{text:'Three frame numbers later. The photographer again, and still no face.',source:'plates.json AS11-40-5906, “The photographer’s shadow on the Moon”'},
    'shadow.door':{text:'That big photograph is a door. Walk on into it, and you’re on the Moon. I’ll wait here.',source:'host'},
    'shadow.letter':{text:'Somebody sent you a photograph. Let it come up. Then walk into it.',source:'the address of this page, #photo'},
    'shadow.plan':{text:'There’s the view you chose on the plan. Walk into it.',source:'the address of this page, #from=plan'},
    'shadow.chosen':{text:'There’s the photograph you chose, on the easel. Walk into it.',source:'the address of this page, #frame'},
    'shadow.tour':{text:'A walk on the Moon is waiting for you. It begins on the easel. Walk into it.',source:'the address of this page, #tour'},
    // Until this computer has made the picture, nobody is sent into a blank sheet.
    'shadow.letter.soon':{text:'Somebody sent you a photograph. It is still being made. Wait here with me.',source:'the address of this page, #photo'},
    'shadow.plan.soon':{text:'The view you chose on the plan is still being made. Wait here with me.',source:'the address of this page, #from=plan'},
    'shadow.chosen.soon':{text:'The photograph you chose goes on this easel. The way into it is still being made. Wait here with me.',source:'the address of this page, #frame'},
    'shadow.tour.soon':{text:'A walk on the Moon is waiting for you. Its first picture is still being made. Wait here with me.',source:'the address of this page, #tour'},
    'shadow.there':{text:'There it is, on the easel. Now walk into it.',source:'letter.js, the picture has come up'},
    'shadow.guest':{text:'Somebody left you a trail of footprints. It’s behind that big photograph.',source:'the address of this page, #walk'},
    'shadow.dust':{text:'You’re back. And you brought some of it in on your boots.',source:'host'},
    'shadow.air':{text:'Turn round. The photograph is showing your walk, the way a television in 1969 would have.',source:'moon/broadcast.js'},
    'shadow.tv':{text:'That’s you, the way a television in 1969 would have shown it.',source:'moon/broadcast.js'},
    'shadow.back':{text:'Here we are again. Our footprints are still on the floor.',source:'host'},
    'shadow.which':{text:'Walk between the projector and its screen, and the film falls on you. The rounder shadow next to yours is mine.',source:'light.js'}
  },
  answers:[
    {ask:/^(?:is that|whats that|what is that|whose is that)(?: my| your| a)? shadow$|^(?:where|which) (?:is|one is) (?:my|your) shadow$/,id:'shadow.which',room:'Shadow'}
  ]
}
