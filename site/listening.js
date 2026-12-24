import {duration,rate,synth,tracks} from './demo/score.js'

const find = id=>document.getElementById(id)
const moon=find('moon')
if (typeof Worker !== 'undefined') {
  const worker=new Worker(new URL('./lunar.js',import.meta.url))
  worker.onmessage=event=>{
    moon.getContext('2d').putImageData(new ImageData(event.data,moon.width,moon.height),0,0)
    worker.terminate()
  }
  worker.postMessage(moon.width)
}
const play=document.querySelector('.play'), ruler=document.querySelector('.ruler')
let voice=0, ctx, node, started, position=0, frame, playing=false
const buffers=new Map()
function instrument(){
  if(!buffers.has(voice))buffers.set(voice,synth(voice,0))
  return buffers.get(voice)
}
// Fold the very same sound envelope around the disk and onto the time ruler.
function draw(){
  const {samples}=instrument()
  const strip=document.createElement('canvas')
  strip.width=1280
  strip.height=92
  const c=strip.getContext('2d')
  c.fillStyle='#93a6a0'
  const points=[]
  for(let i=0;i<320;i++){
    const start=i*samples.length/320,stop=(i+1)*samples.length/320
    let sum=0
    for(let j=start;j<stop;j++)sum+=samples[j]*samples[j]
    const level=Math.sqrt(sum/(stop-start))
    const height=Math.min(45,2+level*92)
    c.fillRect(i*4,46-height,2.5,height*2)
    const [x,y]=orbit(i/320)
    const amp=level*39
    points.push('M'+x+' '+(y-amp)+'v'+(amp*2+1))
  }
  find('wave').setAttribute('d',points.join(''))
  ruler.style.backgroundImage='url('+strip.toDataURL()+')'
  find('name').textContent=tracks[voice].id
  find('counter').textContent='Instrument 0'+(voice+1)+' / 03'
  paint()
}
function orbit(t){
  const x=(t-.5)*742
  return [x,85*Math.sqrt(1-(x/403)**2)]
}
function paint(){
  const t=playing?Math.min(duration,Math.max(0,ctx.currentTime-started)):position
  if(document.activeElement!==ruler || playing)ruler.value=Math.round(t*1000)
  find('time').textContent=t.toFixed(1)+' / '+duration+' s'
  const [x,y]=orbit(t/duration)
  find('beacon').setAttribute('transform','translate('+x+' '+y+')')
  if(playing)frame=requestAnimationFrame(paint)
}
function stop(){
  if(playing)position=Math.min(duration,Math.max(0,ctx.currentTime-started))
  playing=false
  if(node){
    node.onended=null
    node.stop()
    node.disconnect()
    node=null
  }
  cancelAnimationFrame(frame)
  play.classList.remove('playing')
  play.setAttribute('aria-label','Play preview')
}
// A source clip, the synthesizer and the film share the listener's attention.
const tapes = [...document.querySelectorAll('article audio')]
function pauseTapes(except) {
  for (const tape of tapes) if (tape !== except) tape.pause()
}
for (const tape of tapes) tape.addEventListener('play', () => {
  pauseTapes(tape)
  stop()
  paint()
})
function start(){
  // The film, the tape of the landing and the source clips fall silent.
  document.dispatchEvent(new Event('soundings:film'))
  if(position>=duration-.001)position=0
  const {samples,gain}=instrument()
  const buffer=ctx.createBuffer(1,samples.length,rate)
  buffer.copyToChannel(samples,0)
  node=ctx.createBufferSource()
  node.buffer=buffer
  const volume=ctx.createGain()
  volume.gain.value=gain
  node.connect(volume).connect(ctx.destination)
  node.onended=()=>{
    stop()
    position=0
    ruler.value=0
    paint()
  }
  started=ctx.currentTime-position
  node.start(0,position)
  playing=true
  play.classList.add('playing')
  play.setAttribute('aria-label','Pause preview')
}
play.onclick=async()=>{
  if(playing){stop();paint();return}
  try{
    ctx??=new AudioContext()
    await ctx.resume()
    find('error').hidden=true
    if(!playing&&!document.hidden&&!document.querySelector("#film-viewer[open]")){start();paint()}
  }catch{
    stop()
    find('error').hidden=false
    find('error').textContent='Audio unavailable. Check browser sound permissions and try again.'
  }
}
function change(by){
  const resume=playing
  stop()
  voice=(voice+by+tracks.length)%tracks.length
  if(resume)start()
  draw()
}
find('previous').onclick=()=>change(-1)
find('next').onclick=()=>change(1)
ruler.oninput=()=>{
  const resume=playing
  stop()
  position=ruler.valueAsNumber/1000
  if(resume)start()
  paint()
}
document.addEventListener('visibilitychange',()=>{if(document.hidden){pauseTapes();stop()}})
document.addEventListener('soundings:film',()=>{pauseTapes();stop();paint()})
window.addEventListener('pagehide',stop)
draw()
document.querySelector('.player').hidden=false
