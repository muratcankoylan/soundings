const front='front.json, 98 cuts between 102:38:09 and 102:38:35 on the tape clock, ±2.5 s'
const book='Machine captions in spindle/369480.json'
const page='Air-to-ground transcript, scan 313 (printed page 311), 102:38:20 to 102:38:26'
export default {
  lines:{
    'descent.come':{text:'Ninety-eight tapes, one short moment. Walk along the rail with me.',source:front},
    'descent.same':{text:'Keep walking. The sentence comes with you. Only the tape changes.',source:'chorus.js, thirty-four matching cuts on one clock'},
    'descent.raja':{text:'The machine wrote “Raja week copy”. You can see why I like this room.',sure:false,source:book+', HR1.13'},
    'descent.car':{text:'Oh, this one. The machine wrote “our personal car”.',sure:false,source:book+', HR2.23'},
    'descent.close':{text:'Careful. Its words come second of ninety-eight. Its sound comes ninety-fifth.',source:'front.json, HR1.26, ranks by line and by sound'},
    'descent.ask':{text:'The machine wrote nothing here. What do you hear?',source:'front.json, a matching cut with captioned:false'},
    'descent.yours':{text:'Then that’s what it says. Your words are on the tape now.',source:'host'},
    'descent.fell':{text:'No machine words, so it hangs down there. Wait. I’ll get it.',source:'front.json, line score. Tapes without a caption tie in places 48 to 80 of 98'},
    'descent.move':{text:'It has words now, so it hangs somewhere else. Follow my light.',source:'chorus.js, the filing rule printed on the label'},
    'descent.alone':{text:'No machine wrote two words like yours. It stays with the silent ones.',source:book+', compared in chorus.js'},
    'descent.compare':{text:'Here’s yours. The machine’s nearest words are on the tape beside it.',source:book+', most shared words in the same order'},
    'descent.blank':{text:'All right. We leave it blank.',source:'host'},
    'descent.unsure':{text:'That’s an answer too. We leave it blank.',source:'host'},
    'descent.gone':{text:'The sound test stops here. After this it finds no match.',source:'front.json, match:false after the first thirty-four by sound'},
    'descent.end':{text:'There’s one long piece of tape at the far end. Shall we go and stand there?',source:'chorus.js, HR1.15 for 14.7 seconds'},
    'descent.lead':{text:'This way. I’ll be quiet when it plays.',source:'host'},
    'descent.free':{text:'Then we keep walking.',source:'host'},
    'descent.six':{text:'Six seconds on the page, from the window to the alarm.',source:page},
    'descent.back':{text:'Your words are still on that tape.',source:'host'},
    // For somebody who has been out on the Moon, see lines-outside.js
    'descent.there':{text:'On this tape it’s seven minutes to the landing. You’ve already stood where they come down.',source:page+'. The landing at 102:45:40, walk/moon/frame.js'},
    'descent.there.seen':{text:'They’re talking about the Earth in their window. You’ve seen it from up there yourself.',source:page+', “Got the Earth right out our front window.” The visitor looked at it outside'},
    'descent.there.missed':{text:'They’re talking about the Earth in their window. It hung over you too, high in the west.',source:page+', “Got the Earth right out our front window.” The sky over the landing site, walk/moon/ephemeris.js'},
    'descent.hint':{text:'Walk along the rail and watch the paper. The voice stays, the words change.',source:'chorus.js'},
    'descent.twice':{text:'See the tapes light up twice? Fifteen, then nineteen, a second later. I can’t tell you why.',sure:false,
      source:'front.json, begin plus sync falls in two groups 1.34 to 1.38 s apart, clocks ±2.5 s'},
    'descent.what':{text:'The printed page has “Got the Earth right out our front window.” Now watch the paper.',source:page},
    'descent.who':{text:'The page gives the line about Earth to the lunar module pilot.',source:page+', LMP'},
    'descent.why':{text:'Ten tapes match by sound and have no words. The archive doesn’t say why.',source:'front.json, match:true and captioned:false on ten cuts'},
    'descent.how':{text:'Thirty-four tapes sound like one sentence. Your steps choose which one you hear.',source:'front.json, match:true on 34 of 98 cuts'},
    'descent.order':{text:'By how much they sound like one tape, or by the machine’s words. The cabinet by the door switches it.',source:'descent.js, the scores in front.json'},
    'descent.quiet':{text:'Ten of these match by sound and have no words. The nearest one is over here.',source:'front.json, match:true and captioned:false on ten cuts'},
    'descent.near':{text:'Walk up to the rail. The sleeve you face is the one that speaks.',source:'host'},
    'descent.sound':{text:'Sorted by sound. The closest matches come first.',source:'front.json, sound score'},
    'descent.words':{text:'Sorted by the machine’s words. A tape without words drops past the middle.',source:'front.json, line score. Thirty-three cuts tie in places 48 to 80'},
    'descent.already':{text:'They already are.',source:'host'}
  },
  answers:[
    {ask:/^what (?:are|were|do|did|is|does) (?:they|he|the (?:voice|voices|man|tape|tapes)|it) (?:say|saying|talking about)$|^what is (?:the|this|that) sentence$|^what (?:am i|are we) (?:hearing|listening to)$/,id:'descent.what',room:'The Descent'},
    {ask:/^who (?:is|was) (?:speaking|talking|saying (?:this|that|it)|the voice)$|^whose voice is (?:this|that|it)$/,id:'descent.who',room:'The Descent'},
    {ask:/^why (?:is|are|does|do|did) .*\b(?:blank|empty|no words|without words|no caption|wrote nothing|write nothing)\b/,id:'descent.why',room:'The Descent'},
    {ask:/^why (?:does|is|do) .*\b(?:same|repeat|repeating|loop|looping|again)\b|^how does (?:this|it) work$/,id:'descent.how',room:'The Descent'},
    {ask:/^how are (?:they|the tapes|these|these tapes) (?:sorted|ordered|arranged)$|^what order (?:is this|are they in)$/,id:'descent.order',room:'The Descent'}
  ]
}
