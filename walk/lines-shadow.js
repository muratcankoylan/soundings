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
    'shadow.learn':{text:'That’s how this whole place works. Stay with one moment, step sideways, and the witness changes.',source:'host'},
    'shadow.next':{text:'Shall we go and hear it happen? I’ll walk ahead with the light.',source:'host'},
    'shadow.lead':{text:'This way. Follow the light.',source:'host'},
    'shadow.free':{text:'Then we just wander. Go anywhere, I’ll keep up.',source:'host'},
    'shadow.back':{text:'Here we are again. Our footprints are still on the floor.',source:'host'},
    'shadow.which':{text:'Walk between the projector and its screen, and the film falls on you. The rounder shadow next to yours is mine.',source:'light.js'}
  },
  answers:[
    {ask:/^(?:is that|whats that|what is that|whose is that)(?: my| your| a)? shadow$|^(?:where|which) (?:is|one is) (?:my|your) shadow$/,id:'shadow.which',room:'Shadow'}
  ]
}
