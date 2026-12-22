// What a visitor sees while the first room comes in. The bar counts bytes as
// they arrive, so on a slow line it moves slowly and still tells the truth.
// These are the records that Shadow and the plans of the other rooms need.
const weight=10_150_000
// The baked light is counted here once it is unpacked, to eight times its size.
const share=url=>url.includes('light-')?.125:1

export function wait(got,seconds,total=weight){
  if(seconds<3||!got)return ''
  const left=(total-got)*seconds/got
  if(left>100)return 'About '+Math.ceil(left/60)+' minutes to go.'
  if(left>45)return 'About a minute to go.'
  return left>12?'Less than a minute to go.':'Nearly there.'
}

export function opening(el,now=()=>performance.now()/1000){
  const line=el('opening'),bar=el('arriving'),start=now()
  const first=line.textContent
  let got=0,told=0,slow=false,over=false
  return {
    take(bytes,url){
      if(over)return
      got+=bytes*share(url)
      bar.value=Math.min(.98,got/weight)
      const t=now()-start,text=wait(got,t)
      if(text&&text!=='Nearly there.')slow=true
      // A screen reader reads each change, so do not chatter.
      if(slow&&t-told>4&&!line.textContent.endsWith(text)){told=t;line.textContent=first+' '+text}
    },
    ready(){over=true;bar.value=1;line.textContent='Turning the lights on…'},
    failed(){over=true}
  }
}
