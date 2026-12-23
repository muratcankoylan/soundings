// Who speaks on a walk that came as a link: see tour.js. Anybody can have typed its
// words, so every place that shows them says so. The map of Tranquility Base also offers
// a few walks of the museum's own. A link is known as one of those only while every word
// and every place in it is the same. Whoever changes one has made a walk of their own.
import {write} from './tour.js'

// As write() takes them: {title,stops:[{at,words}]}. Every sentence in here is true, and
// has its source beside it: a time without a name is a moment, a photograph or a line of
// the two men's ways in site/tranquility.json. The map also reads this list line by line,
// so it stays in this form: see made() in site/plan.py.
export const WALKS=[
  // Questions for a class. Each slip begins with the answer to the one before.
  {title:'What is not in the picture?',stops:[
    // 109:33:10, Armstrong takes three pictures back past the ladder. 109:39:30, Aldrin comes through the hatch.
    {at:'as11-40-5860',words:'Nobody stands on the ladder. Two men landed here, and one of them took this picture. Where is the other one?'},
    // 110:31:22, Aldrin takes the panorama that this shadow is in, 59 minutes later.
    {at:'as11-40-5882',words:'He was still inside Eagle. An hour later he is out here too. In front of you lies a long shadow, but you see nobody. Who throws it?'},
    // The engine of the landing, among the things: it left no crater, only a few faint rays.
    {at:'as11-40-5921',words:'The man with the camera himself. Now look under Eagle. This engine slowed the landing down. What did you expect to see on the ground?'},
    // 111:10:55, Armstrong runs to the crater in the east, 60 metres away. 111:09:08, Aldrin puts the first tube for a core of soil on its handle.
    {at:'as11-40-5961',words:'There is no crater, only a few faint rays. Now you are sixty metres from Eagle. One man ran here alone. What is the other one doing?'},
    // The title of the photograph: the photographer is reflected in his visor. It stands last, because the way home hangs beside this place.
    {at:'as11-40-5903',words:'He gets a tube ready, to bring up soil from below. And here? Do not only look at the man. Look into his visor: who is there?'}
  ]},
  // How the Sun moved in 21 hours. Its height is worked out in ephemeris.js. Where the shadow ends was measured with
  // rays from this museum's ground past its Eagle to the Sun: 26.8 metres from Eagle's middle at the first place, then
  // 21.7, 21.0, 20.4 and 15.0. The ground is still being made better, and half a metre may change. In photograph 5882a
  // the end lies at 20.7 metres. Each view stands about three metres farther out. tests/moon-walks.test.js measures again.
  {title:'Follow the shadow',stops:[
    // 102:50:00. LANDING in frame.js is 102:45:40. The Sun: 10.7 degrees.
    {at:'AY5w9FwAcwZowZP45AAA',words:'Eagle landed four minutes ago. The Sun stands eleven degrees high. In front of you Eagle’s shadow ends, about 27 metres from its middle.'},
    // 109:24:15, the first step. The place of it lay in the shade. The Sun: 14.1 degrees.
    {at:'BSp29jwAaQZowbb45AAA',words:'Six and a half hours later. Neil Armstrong takes the first step, over there in the shade. The Sun is higher, and the shadow about five metres shorter.'},
    // 110:32:10, AS11-40-5882a. It is not among the pictures of the museum's archive, so these are the letters of its place.
    {at:'Bcmk-hcBJwUoJU74hQDO',words:'Here Buzz Aldrin photographed the end of the shadow. We compared it with his picture: on this ground it ends in the same place, to half a metre.'},
    // 111:39:13, the hatch is closed: 2 hours, 31 minutes and 40 seconds. When it opened, the shadow ended at 21.8 metres.
    {at:'BmbK9rQAZgZowcH45AAA',words:'The hatch is closed. The whole walk took two and a half hours, and in that time the shadow has drawn back by only about one and a half metres.'},
    // 124:20:00, in hours.js. LIFTOFF in frame.js is 124:22:01. The Sun: 21.7 degrees.
    {at:'DV3g-MYAWwZowgP45AAA',words:'The Sun has climbed to 22 degrees. The shadow ends more than ten metres nearer than on arrival. In two minutes the upper half of Eagle takes off.'}
  ]},
  // Who held the camera. That is the field 'by' of the photographs in site/tranquility.json.
  {title:'The way of one camera',stops:[
    // 109:26:58, he pulls it down on the line. 109:31:17, the first photograph. The four changes: 110:23:52, 110:41:14, 110:42:56 and 110:51:59.
    {at:'as11-40-5850',words:'Neil Armstrong has just pulled the camera down on a line. This is its first picture outside. It will change hands four times. Follow it.'},
    // 110:23:52, Aldrin takes it from the table. 110:30:40, Armstrong stands at the scale with the soil. Of the 116 photographs outside whose place is known, 77 are his.
    {at:'as11-40-5886',words:'Buzz Aldrin has it now. So for once we see Neil Armstrong: he stands at the scale with the soil. He took about two of every three pictures out here.'},
    // 110:41:14, Aldrin hands it to Armstrong. The plaque, among the things: it is still there.
    {at:'as11-40-5899',words:'Aldrin has just handed it back. Armstrong photographs the plaque on the leg with the ladder. It is still there.'},
    // 110:42:56, Aldrin takes it at the table. 110:49:40, he tries to catch the Earth above the lander. In the photograph
    // it is blue and white, and one twenty-seventh as wide as the picture.
    {at:'as11-40-5923',words:'Aldrin has it again, and he holds it up. High over Eagle stands the Earth, small and blue. He tries to catch it in a picture. Can you find it?'},
    // 110:51:59, Aldrin gives it to Armstrong. 111:25:12, pictures 5967 to 5970 go off by accident, and he takes the film off.
    // 111:31:06, the film falls. 111:31:45, he picks it up.
    {at:'as11-40-5970',words:'Armstrong has it back. The last picture outside went off by accident. He took the film out. It fell on its way up to the door, and he picked it up.'}
  ]}
]
export const ours=(tour,list=WALKS)=>{const letters=write(tour??{});return !!letters&&list.some(walk=>write(walk)===letters)}
// The last slip of the first walk asks a question, and no slip comes after it. So the end
// of that walk answers. The map shows the slips and not this. Source: the field 'by' of
// as11-40-5903 in site/tranquility.json, and the title of the photograph.
export const closing=(tour,list=WALKS)=>ours(tour,list.slice(0,1))?'Neil Armstrong, with the camera, the record says.':''
// A name is only what somebody typed, and the quotation marks say that. Inside them stand
// two signs that nobody sees: a name in Arabic or Hebrew turns itself round, and not the
// line that it stands in.
export const signed=(tour,did='Written',list=WALKS)=>ours(tour,list)?'Made by Soundings':
  did+' by a visitor'+(tour?.by?', signed “\u2068'+tour.by+'\u2069”':'')
