// What a visitor sees while the first room comes in. The bar counts bytes as
// they arrive, so on a slow line it moves slowly and still tells the truth.
// These are the records that Shadow and the plans of the other rooms need.
const weight=10_150_000
// This much less if the browser reads the scanned surfaces as AVIF.
const spared=3_270_000
// The baked light is counted here once it is unpacked, to eight times its size.
const share=url=>url.includes('light-')?.125:1

export function wait(got,seconds,total=weight){
  if(seconds<3||!got)return ''
  const left=(total-got)*seconds/got
  if(left>100)return 'About '+Math.ceil(left/60)+' minutes to go.'
  if(left>45)return 'About a minute to go.'
  return left>12?'Less than a minute to go.':'Nearly there.'
}

export function opening(el,now=()=>performance.now()/1000,hear=(kind,f)=>globalThis.addEventListener?.(kind,f)){
  const line=el('opening'),bar=el('arriving')
  const first=line.textContent
  let start=now(),got=0,before=0,total=weight,shown=-1,told=0,slow=false,lean=false,over=false,shut=false
  // The photographs that fly meanwhile, if this browser shows them: see cloud.js.
  const cloud=()=>el('cloud')?.flight
  // While the host refuses files nothing comes, and that says nothing about the line: see
  // site/patience.js. The guess begins anew with the next bytes, or it would speak of ten minutes.
  hear('busy',()=>{start=null;before=got;shown=-1;told=0;shut=true})
  return {
    take(bytes,url){
      if(over)return
      start??=now()
      got+=bytes*share(url)
      if(!lean&&url.endsWith('.avif')){lean=true;total-=spared}
      // A slow bar moves in hundreds of small pieces. Twenty steps a second look the same.
      const t=now()-start
      if(t-shown<.05)return
      shown=t
      bar.value=Math.min(.98,got/total);cloud()?.share(got/total)
      const text=wait(got-before,t,total-before)
      if(text&&text!=='Nearly there.')slow=true
      // start.js has said that the archive is busy. After two seconds in which files come and none
      // is refused, it no longer is.
      if(shut&&t>2){shut=false;line.textContent=first}
      // A screen reader reads each change, so do not chatter.
      if(slow&&t-told>4&&!line.textContent.endsWith(text)){told=t;line.textContent=first+' '+text}
    },
    ready(){if(over)return;over=true;bar.value=1;cloud()?.ready();line.textContent='Turning the lights on…'},
    // Something else has to be said now, and this page is quiet from here on.
    failed(){over=true}
  }
}

// Where somebody stands who has just come in, and what they look at. The film on its screen
// is the brightest thing there, and neither the lamp of the table nor its loupe hangs before
// the photograph that is a door. Whoever comes with a link looks at the middle of its easel
// (letter.js), so that the first steps lead into the picture. On a narrow frame the film, the
// light lane and whoever stands in it have to fit one column.
export const PLACES={wide:{at:[1.25,1.64,4.11],look:[-1.62,1.998,-6.88],easel:[-.95,1.5,.35]},
  narrow:{at:[-.6,1.64,5.1],look:[-4.6,1.78,-3.2],easel:[-2.1,1.5,1]}}

// A driver or another program can take the graphics card away. When it is back,
// three.js sends every picture again, but the sheets in spent.js are gone. So the
// museum opens again by itself, once. A card that keeps failing would never let it
// finish, so within ten minutes the second time is up to the visitor. 'place' says
// where they stand, as [x, z, yaw], and they find themselves there again.
export function comeback(canvas,el,{lost=()=>{},place=()=>null,store=()=>window.sessionStorage,reload=()=>location.reload(),now=()=>Date.now()}={}){
  const say=text=>{el('opening').textContent=text;el('status').hidden=el('recovery').hidden=false}
  canvas.addEventListener('webglcontextlost',()=>{
    canvas.ownerDocument?.exitPointerLock?.()
    lost()
    say('The graphics card dropped out. The museum opens again when it is back.')
  })
  canvas.addEventListener('webglcontextrestored',()=>{
    let last,at=null
    // Nobody has a place yet while the museum opens.
    try{at=place()}catch{}
    try{
      last=Number(store().getItem('soundings.card'));store().setItem('soundings.card',now())
      if(at)store().setItem('soundings.place',JSON.stringify([...at,now()]))
    }catch{last=now()}
    if(now()-last>600_000)reload()
    else say('The graphics card is back. Retry opens the museum again.')
  })
}
// The place that was kept, once, and only for the opening that follows.
export function returning({store=()=>window.sessionStorage,now=()=>Date.now()}={}){
  try{
    const at=JSON.parse(store().getItem('soundings.place'));store().removeItem('soundings.place')
    return Array.isArray(at)&&at.length===4&&at.every(Number.isFinite)&&now()-at[3]<600_000&&Math.abs(at[0])<90&&Math.abs(at[1])<90?at.slice(0,3):null
  }catch{return null}
}
