// A walk that somebody laid out for somebody else: up to eight places at Tranquility
// Base, each with a few words of their own. All of it lies in the link. Nothing is
// kept on a server, so the museum can neither read these words nor vouch for them.
// It shows them as plain text, and always says that a visitor wrote them.
export const MOST=8,WORDS=160,TITLE=60,NAME=40

// A frame of the crew, or a place and a second as postcard.js writes them.
const PLACE=/^(?:as11-40-5[89]\d\da?|[\w-]{20}(?:[\w-]{2})?)$/
// Signs that nobody sees can turn a line round or tear it apart. The joiner stays,
// because some scripts and small pictures need it.
const UNSEEN=/[\u0000-\u001f\u007f-\u009f\u00ad\u061c\u180e\u200b\u200e\u200f\u2028-\u202e\u2060-\u206f\ufeff\ufff9-\ufffb]|[\u{e0000}-\u{e007f}]/gu
// Marks that stack up on one letter climb over the lines above it.
const PILE=/(\p{M}{3})\p{M}+/gu
export function tidy(text,most=WORDS){
  const raw=String(text??''),plain=(raw.toWellFormed?.()??raw).normalize('NFC').replace(UNSEEN,' ').replace(PILE,'$1').replace(/\s+/g,' ').trim()
  return Array.from(plain).slice(0,most).join('').trim()
}

// The letters of a link. Null when there is no place to go to.
export function write({title='',by='',stops=[]}={}){
  const list=stops.filter(s=>PLACE.test(s?.at??'')).slice(0,MOST).map(s=>[s.at.replace(/^as11-40-/,''),tidy(s.words)])
  if(!list.length)return null
  const bytes=new TextEncoder().encode(JSON.stringify([tidy(title,TITLE),tidy(by,NAME),...list]))
  let raw='';for(const b of bytes)raw+=String.fromCharCode(b)
  return '1'+btoa(raw).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'')
}

// What arrives was written by anybody. Null for anything that is not a walk; a stop
// that leads nowhere is left out.
export function read(letters){
  if(!/^1[\w-]{8,8000}$/.test(letters??''))return null
  let list
  try{
    const raw=atob(letters.slice(1).replace(/-/g,'+').replace(/_/g,'/'))
    list=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Uint8Array.from(raw,c=>c.charCodeAt(0))))
  }catch{return null}
  if(!Array.isArray(list))return null
  const [title,by,...rest]=list,text=(v,most)=>typeof v==='string'?tidy(v,most):''
  const stops=rest.filter(Array.isArray).map(([at,words])=>({at:/^5[89]\d\da?$/.test(at)?'as11-40-'+at:String(at),words:text(words,WORDS)})).filter(s=>PLACE.test(s.at)).slice(0,MOST)
  return stops.length?{title:text(title,TITLE),by:text(by,NAME),stops}:null
}
