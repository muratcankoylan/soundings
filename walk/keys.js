// The keys go by where they lie. What is printed on them differs: a French or Belgian
// keyboard has Z Q S D where others have W A S D, and A where others have Q. Chrome and
// Edge know the keyboard. The other browsers know only the language.
const {keyboard,language=''}=globalThis.navigator??{},french=/^fr(-fr|-be)?$/i.test(language)
let map=null
export const known=(async()=>{try{map=await keyboard?.getLayoutMap?.()??null}catch{}})()
export const keycap=code=>(map?.get(code)??(french?{KeyW:'Z',KeyA:'Q',KeyQ:'A'}[code]:null)??code.slice(3)).toUpperCase()
