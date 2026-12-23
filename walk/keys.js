// The keys go by where they lie. What is printed on them differs: a French or Belgian
// keyboard has Z Q S D where others have W A S D, and A where others have Q. Chrome and
// Edge know the keyboard. The other browsers know only the language.
const {keyboard,language=''}=globalThis.navigator??{},french=/^fr(-fr|-be)?$/i.test(language)
let map=null
export const known=(async()=>{try{map=await keyboard?.getLayoutMap?.()??null}catch{}})()
export const keycap=code=>(map?.get(code)??(french?{KeyW:'Z',KeyA:'Q',KeyQ:'A'}[code]:null)??code.slice(3)).toUpperCase()
// Fingers, and no keyboard.
export const hand=globalThis.matchMedia?.('(any-pointer:coarse) and (hover:none)')
const stride={'←':'KeyA','→':'KeyD','↑':'KeyW','↓':'KeyS'}
// The signs of Investigations show with arrows where a step leads. The arrow keys of a keyboard
// turn the head there, so with a keyboard a sign names the keys that step. Fingers keep the arrows.
export const steps=sign=>hand?.matches?sign:sign.split(/ {5,}/).map(part=>part.replace(/^([^←→]+?) +→$/,'→  $1').replace(/[←→↑↓]/g,arrow=>keycap(stride[arrow]))).join('     ')
// The companion says “step sideways” to everybody. On the screen the keys for it stand beside that.
export const sideways=text=>hand?.matches?text:text.replace(/\bstep sideways\b/i,`$& with ${keycap('KeyA')} or ${keycap('KeyD')}`)
