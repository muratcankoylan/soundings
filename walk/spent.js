import {send} from './media.js'

// A large sheet of lettering is drawn once and never changed. When it is on the
// graphics card, the canvas it was drawn on is given back. What the first view
// shows goes up as soon as it is drawn, the rest when there is time. Safari cannot
// wait: it counts every canvas on the page and refuses new ones above a limit.
const counted=/^Apple/.test(globalThis.navigator?.vendor)
export function spent(sheet,first=false){
  sheet.onUpdate=()=>{sheet.onUpdate=null;sheet.image.width=sheet.image.height=0}
  if(first||counted)send(sheet)
  return sheet
}
