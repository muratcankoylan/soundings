// Who speaks on a walk that came as a link: see tour.js. Anybody can have typed its
// words, so every place that shows them says so. The map of Tranquility Base also offers
// a few walks of the museum's own. A link is known as one of those only while every word
// and every place in it is the same. Whoever changes one has made a walk of their own.
import {write} from './tour.js'

// As write() takes them: {title,stops:[{at,words}]}. Every sentence in here is true, and
// has its source beside it.
export const WALKS=[]
export const ours=(tour,list=WALKS)=>{const letters=write(tour??{});return !!letters&&list.some(walk=>write(walk)===letters)}
// A name is only what somebody typed, and the quotation marks say that. Inside them stand
// two signs that nobody sees: a name in Arabic or Hebrew turns itself round, and not the
// line that it stands in.
export const signed=(tour,did='Written',list=WALKS)=>ours(tour,list)?'Made by Soundings':
  did+' by a visitor'+(tour?.by?', signed “\u2068'+tour.by+'\u2069”':'')
