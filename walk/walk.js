import {readRecord,readAhead,onArrival} from './records.js'
import {opening as arrivals,comeback,returning,PLACES} from './opening.js'
import {print,later,shadow,openMedia,beginMedia,firstView,modern,opened,updateMedia,furnished,mediaStats} from './media.js'
import {createFriend} from './friend.js'
import {createVoice} from './friend-aloud.js'
import {presence} from './friend-presence.js'
import {scenes} from './friend-scenes.js'
import {openGraphics,device} from './graphics.js'
import {museum,boundary} from './museum.js'
import {proximity,shadowAt} from './proximity.js'
import {loadFilm} from './repeat.js'
import {contactPrinter} from './strip.js'
import {broadcast} from './radio.js'
import {history,placed,roll} from './programme.js'
import {mountView,pointAnswer} from './point.js'
import {filmBench} from './print.js'
import {register} from './transport.js'
import {contacts} from './contact.js'
import * as T from 'three'
import {atlas} from './finish.js'
import {darkroom} from './room.js'
import {join,halls} from './crossing.js'
import {address} from './address.js'
import {relay} from './relay.js'
import {NOD,asking,nodding} from './asking.js'
import {body} from './body.js'
import {pace} from './pace.js'
import {developer} from './develop.js'
import {wayOut,carried,bring} from './outside.js'
import {stepIn} from './stepin.js'
import {moonButton} from './moon-button.js'
import {touches} from './touch.js'
import {acoustics} from './acoustics.js'
import {hearComparisons} from './lab/audio.js'
import {guide} from './guide.js'
import {meanwhile} from './day.js'
import {known,keycap,sideways} from './keys.js'
import {greenish} from './teal.js'

const el=id=>document.getElementById(id)
const canvas=el('room'),entry=el('status'),pause=el('pause')
const mark=performance.now(),arriving=arrivals(el)
if(carried(location.hash).photo)el('meanwhile').textContent=carried(location.hash).from==='plan'?'The view you chose is waiting inside, on an easel.':'Somebody took a photograph on the Moon and sent it to you. It is waiting inside, on an easel.'
else el('meanwhile').append(Object.assign(document.createElement('span'),{textContent:' '+meanwhile()}))
if(carried(location.hash).tour)el('meanwhile').textContent=carried(location.hash).from==='plan'?'The walk is waiting inside, on an easel.':'Somebody made a walk on the Moon for you. It is waiting inside, on an easel.'
if(carried(location.hash).find)el('meanwhile').textContent='Somebody sent you a piece of a photograph. The rest of it hangs inside. Your companion knows in which room.'
if(carried(location.hash).ride)el('meanwhile').textContent='Eagle’s window is waiting for you, for the last minutes of the landing. Put your headphones on if you have them. You will hear the crew.'
let received=0

async function read(url,expected,signal){
  const bytes=await readRecord(url,expected,{signal})
  received+=bytes.byteLength
  return bytes
}
async function emulsion(bytes,sha){
  const v=await loadFilm(await bytes,sha,.72)
  const texture=new T.VideoTexture(v)
  texture.needsUpdate=true
  texture.colorSpace=T.SRGBColorSpace
  texture.generateMipmaps=true
  texture.minFilter=T.LinearMipmapLinearFilter
  return texture
}
// The empty mounts are there at once, and every room is built round them. On the
// line the film and the baked light go first, because Shadow is made of them.
async function load(description){
  const local=file=>read('./'+file,description.files[file])
  const original=file=>read('/media/'+file,description.media[file])
  const film=description.film.src
  const core=[original(film),local('light-DIRECT.bin'),local('light-INDIRECT.bin')]
  // The pictures follow when two of the three are in. The last one alone would
  // leave the line half empty.
  const free=new Promise(go=>{
    let left=2
    for(const one of core)one.then(()=>{if(!--left)go()},go)
  })
  const after=ask=>async()=>{await free;return ask()}
  const photo=async(file,width,height=1280,options)=>
    (await print(description.media[file],after(()=>original(file)),{width,height,...options})).hang()
  const surfaces={}
  const scans=Object.entries({wood:'dark_wooden_planks',metal:'metal_plate_02',stone:'sandstone_blocks_04'})
  async function surface([name,asset]){
    const skin=surfaces[name]={}
    await Promise.all(['diff','arm','nor_gl'].map(async map=>{
      const file=asset+'/'+map+'_1k',jpeg=file+'.jpg',avif=file+'.avif'
      skin[map]=(await print(description.files[jpeg],after(()=>local(jpeg)),{first:true,width:1024,height:1024,
        avif:description.files[avif]&&after(()=>local(avif))})).hang({tiles:1,linear:map!=='diff'})
    }))
  }
  // These hang on the wall behind the visitor's first step, and the two cuts
  // play from the desk. Both follow as soon as the room is open.
  const register=await Promise.all([['page-314',1025],['page-316',1026],['as11-40-5867',1224],['as11-40-5878',1224],['as11-40-5943',1224]]
    .map(([key,width])=>photo('record-'+key+'.jpg',width)))
  const tapes=later(shadow,()=>Promise.all(description.recordings.map(t=>read('/loops/media/'+t.id,t.sha))))
  tapes.catch(()=>{})
  const first={first:true}
  // The Earth at the far end of The Descent is in the first view, through the door.
  const [portrait,companion,a,b,earth]=await Promise.all([
    photo('record-as11-40-5903.jpg',1224,1280,first),photo('record-as11-40-5906.jpg',1224,1280,first),
    photo('record-page-317.jpg',1025,1280,first),photo('record-page-318.jpg',1026,1280,first),
    photo('record-as11-44-6549.jpg',1280,1252,first),...scans.map(surface)])
  return {filmCredit:description.film.plate,portrait,shadow:companion,register,earth,pages:[a,b],surfaces,tapes,
    core:Promise.all([emulsion(core[0],description.media[film]),core[1],core[2]])}
}

// Every room asks for one of these before it can be built. Start them now, so
// that no room waits for the one before it.
const plans=[
  ['./plates.json','c53b4f1b705cf0427685e15ac6bcc35b2934d8f8ebd2c7d06dd556d8a502e608'],
  ['./comparison.json','25c6e0301a35a0d7dda28c4e0770c11017ffc742f3f3412b913c1658f37e7768'],
  ['./front.json','f5e4bcfc8f3038190484d78d3a70a170944e36f65662a8f6e700adfc7d1310be'],
  ['./firststep.json','b60769f5db468a705910d7e409187cc07b8142541cd63bd438aa61c1b9bd95f2'],
  ['./lab/data.json','dbbd9a0aa89e8ac42ace6c4e5308a998771b224f45980f15a8f594b63500fcde']]

// Building a room is one long job. Between two of them the pictures that have
// come in are handed on, and a tap is answered.
const breathe=()=>new Promise(resolve=>setTimeout(resolve))

let stage='room manifest'
async function main(){
  onArrival(arriving.take)
  void modern()
  for(const [url,sha] of plans)readAhead(url,sha)
  const description=JSON.parse(new TextDecoder().decode(await read('./room.json','d671458ca0a64adeacb2870f05f5d1074a44c0b23892c16fe6e037f2da1dda06')))
  stage='graphics'
  const renderer=new T.WebGLRenderer({canvas,context:await openGraphics(canvas)})
  // Three.js warns at every drawing whose vertices and points together read more pictures than one of the two may.
  // The ground of the Moon does. What a card allows both together is this number, 32 or more.
  renderer.capabilities.maxTextures=renderer.getContext().getParameter(renderer.getContext().MAX_COMBINED_TEXTURE_IMAGE_UNITS)
  openMedia(renderer)
  const camera=new T.PerspectiveCamera(60,1,.035,105)
  comeback(canvas,el,{lost:arriving.failed,place:()=>started?[camera.position.x,camera.position.z,new T.Euler().setFromQuaternion(camera.quaternion,'YXZ').y]:null})
  const scene=new T.Scene()
  scene.background=new T.Color(0x080609)
  const narrow=innerWidth<innerHeight,{at,look,easel}=PLACES[narrow?'narrow':'wide'],came=carried(window.location.hash)
  camera.position.set(...at)
  camera.lookAt(...(came.tour||came.photo||came.frame?easel:look))
  const again=returning()
  if(again){camera.position.set(again[0],1.64,again[1]);camera.rotation.set(0,again[2],0,'YXZ')}
  // The Moon has a pace of its own, on top of what the rooms have settled for.
  // Its picture has the grain of a film, so it may go below the screen's pixels.
  // Another size costs a picture. Larger ones wait until the visitor stands still, and with less motion
  // smaller ones too, but not in Eagle, where the view never rests. A phone gets warm, so it tries only twice.
  const {drawn:plain,memory:gigabytes,coarse}=device(renderer),picture=developer(renderer,{lean:plain})
  const may=up=>still>.6||!up&&(!state.reduced||!!outside.riding),tries=coarse?2:Infinity
  const speed=pace({spare:true,may,tries}),afar=pace({slow:21,may,tries}),grain=.7
  let still=0,stood={},hectic=0
  function watch(real){
    // While the Moon is built, or the far rooms go to the graphics card, slow pictures say little about it.
    hectic=outside.loading||!outside.active&&wings.busy?2:hectic-real
    if(hectic>0){speed.rest();afar.rest()}
    const s=walker.pose(),moved=Math.hypot(s.x-stood.x,s.z-stood.z)+Math.abs(s.yaw-stood.yaw)+Math.abs(s.pitch-stood.pitch)
    still=moved<.002&&!outside.riding?still+real:0;stood=s
  }
  let least=1,stale=false,outside=null,cleared=false
  function resize(){
    const {clientWidth:w,clientHeight:h}=canvas
    if(w<1||h<1)return
    camera.aspect=w/h
    // Preserve the horizontal angle of the 16:10 composition where possible.
    const span=Math.tan(Math.PI/6)*1.6
    const framed=2*Math.atan(span/Math.max(1,camera.aspect))*180/Math.PI
    // Approach the near-square projection without snapping during a resize.
    const ratio=Math.max(0,Math.min(1,(camera.aspect-.85)/.15))
    camera.fov=74+(Math.max(60,framed)-74)*ratio
    camera.updateProjectionMatrix()
    const density=Math.min(devicePixelRatio,2,Math.sqrt(3200000/(w*h)))
    least=Math.min(1,1/density)
    renderer.setPixelRatio(density*(outside?.active?Math.max(least*grain,speed.scale*afar.scale):Math.max(least,speed.scale)))
    renderer.setSize(w,h,false);cleared=true
  }
  resize()
  window.addEventListener('resize',resize)
  stage='Shadow'
  const films=read('./films.json','1269bd615f48fd8dc1c22c7fdc93f0f5897e8ad44d113c8aaef8d9cb56815a00')
  const media=await load(description)
  const state={reduced:matchMedia('(prefers-reduced-motion: reduce)').matches,playing:false}
  const behind=halls(media.surfaces,{reduced:state.reduced,notify,credits:description.panel.credits})
  const stations=relay(scene,{read,media,levels:description.levels,record,issue:interrupted,describe(text){caption=text;captions()}})
  const core=Promise.all([films,media.core])
  const complete=Promise.all([core,firstView()]).then(()=>{onArrival(null);arriving.ready();beginMedia(camera)})
  // Each of them is waited for further down, and may fail before that.
  for(const job of [behind,stations,complete])job.catch(()=>{})
  // A movement gesture while the assets are arriving can also grant audio.
  let standby,score,musicLevel,last,shut=0
  function context(){
    try{
      if(!standby){
        // An iPhone on silent mutes whatever it takes for a sound in passing, and to it that
        // is all of Web Audio. Tapes and voices are what one comes here for, like the sound of a film.
        if(navigator.audioSession)navigator.audioSession.type='playback'
        standby=new AudioContext({latencyHint:'interactive'})
        // What every part of the museum calls the destination is one last gain. A pause
        // would otherwise cut a word, a step or the music in the middle of a wave.
        last=standby.createGain();last.connect(standby.destination)
        Object.defineProperty(standby,'destination',{value:last})
      }
      return standby
    }catch{return null}
  }
  function wake(){
    if(document.hidden||pause.open)return
    const bus=context()
    if(shut){clearTimeout(shut);shut=0;last.gain.setTargetAtTime(1,bus.currentTime,.02)}
    // After a call, or after another program had the sound, a browser may say 'interrupted'.
    const resume=bus&&bus.state!=='running'&&bus.state!=='closed'?bus.resume().catch(()=>{}):null
    score?.gesture(musicRoom(),resume)
  }
  function hold(){
    if(!last||shut)return
    last.gain.setTargetAtTime(0,standby.currentTime,.008)
    shut=setTimeout(()=>{score?.pause();standby.suspend().catch(()=>interrupted('Audio suspension failed.'))},60)
  }
  for(const name of ['keydown','pointerdown','pointerup','touchend']){
    window.addEventListener(name,wake,{capture:true,passive:true})
  }
  const [book,[video,direct,bounce]]=await core
  Object.assign(media,{video,direct:atlas(direct),bounce:atlas(bounce)})
  const registry=JSON.parse(new TextDecoder().decode(book))
  let film=media.video.image
  media.gate={texture:{value:media.video},fit:{value:new T.Vector2(1,1)}}
  el('motion').checked=state.reduced
  let audio,ctx,channel,tape,stock,escort,friend,held=false,running=false,started=false,drawn=0
  let nextTape=0,level=null,current=null,selection=0,caption='',spoken='',standing='',previous,first
  let storage
  try{storage=window.sessionStorage}catch{}
  const music=el('music'),toggle=el('room-music')
  function musicRoom(){return annex.active?'Investigations':wings.name()}
  try{music.checked=storage?.getItem('soundings.music')!=='off'}catch{}
  function musicSettings(){
    const blocked=el('single').checked||el('dry').checked
    const on=music.checked&&!blocked
    music.disabled=toggle.disabled=blocked
    toggle.textContent=on?'Music on':'Music off'
    toggle.setAttribute('aria-pressed',String(on))
    score?.enable(on)
  }
  function rememberMusic(){
    try{storage?.setItem('soundings.music',music.checked?'on':'off')}catch{}
    musicSettings()
  }
  // An iPhone does not take a finger that was drawn across the glass for leave to make a
  // sound, and nobody has to tap in order to walk. After the second one the museum says so.
  let drawnAcross=0,forSound=false
  window.addEventListener('pointerup',e=>{
    if(e.pointerType==='touch'&&running&&ctx&&ctx.state!=='running'&&++drawnAcross===2)
      setTimeout(()=>{if(running&&ctx.state!=='running'){forSound=true;tell('Tap the picture once to hear the museum.')}},900)
  })
  music.onchange=rememberMusic
  toggle.onclick=()=>{
    music.checked=!music.checked
    rememberMusic()
    canvas.focus({preventScroll:true})
  }
  // Somebody who wants to walk alone, hears with one ear or reads the voices says so once.
  for(const id of ['alone','mono','notes']){
    const box=el(id),key='soundings.'+id
    try{box.checked=window.localStorage.getItem(key)==='on'}catch{}
    box.addEventListener('change',()=>{try{window.localStorage.setItem(key,box.checked?'on':'off')}catch{}})
  }
  // The companion's lines are heard unless somebody would rather read them, or pays for every byte.
  const hear=el('hear')
  hear.checked=!navigator.connection?.saveData
  try{const kept=window.localStorage.getItem('soundings.hear');if(kept)hear.checked=kept==='on'}catch{}
  hear.addEventListener('change',()=>{
    try{window.localStorage.setItem('soundings.hear',hear.checked?'on':'off')}catch{}
    // Whoever switches it on gets another try, also when its files did not come before.
    if(hear.checked)aloud.choose(true)
  })
  const choose=on=>{if(hear.checked!==on){hear.checked=on;hear.dispatchEvent(new Event('change'))}}
  el('friend-read').onclick=()=>{choose(false);el('friend-heard').hidden=true;canvas.focus({preventScroll:true})}
  // Whoever wants the tapes and nothing else, or no company, does not hear it either.
  const hushed=()=>['alone','single','dry'].map(el).find(box=>box.checked)?.closest('label').textContent.trim()??null
  const aloud=createVoice({read:(url,sha)=>readRecord(url,sha,{priority:'low'}),context:()=>ctx,output:()=>audio.speech(),recordings:()=>audio.recordings(),
    choose,hushed,wanted:()=>hear.checked,taken:()=>questions.busy||!!escort?.recording})
  let introduced=0
  // What everybody hears first is fetched when the first picture is complete, and takes nothing from it.
  // The name of the room is called location in here.
  const sent=!!carried(window.location.hash).find
  complete.then(()=>aloud.room('Shadow',sent?['photographs.riddle.sent']:[]),()=>{})
  known.then(()=>{
    for(const s of document.querySelectorAll('.wasd'))s.textContent=['KeyW','KeyA','KeyS','KeyD'].map(keycap).join(' ')
    for(const s of document.querySelectorAll('[data-key]'))s.textContent=keycap(s.dataset.key)
  })
  document.body.classList.toggle('still',state.reduced)
  const memory=history(storage,'soundings.446')
  const events=[]
  function record(type,id){
    const cut=type==='association'||type==='audition'?id.id:type==='relay'?id.audio:type==='sounding'?id:null
    if(cut){memory.note(cut);memory.save()}
    if(events.length>=200)events.shift()
    events.push({type,id,t:performance.now()-mark,position:camera.position.toArray()})
  }
  let lately=null
  // Other words stand above the note of the radio and its caption, however high the two are.
  new ResizeObserver(([{contentRect:{height}}])=>document.body.style.setProperty('--aloud',(height&&height+16)+'px')).observe(el('aloud'))
  new ResizeObserver(([{contentRect:{height}}])=>document.body.style.setProperty('--line',(height&&height+34)+'px')).observe(el('walkhelp'))
  new ResizeObserver(([{contentRect:{height}}])=>document.body.style.setProperty('--title',height+'px')).observe(el('named'))
  function captions(){
    if(caption)lately={text:caption,at:ctx?.currentTime??0}
    // The words, and in small letters below them where they are from.
    const [words,origin]=(standing||spoken||caption).split('\n'),box=el('caption')
    box.textContent=words
    if(origin)box.append(Object.assign(document.createElement('small'),{textContent:origin}))
    box.hidden=!standing&&!spoken&&!(el('notes').checked&&caption)
  }
  function interrupted(message){record('unavailable',message);el('reason').textContent=message}
  // The same for whoever stands there and waits: nobody opens the pause page to look.
  function tell(message){
    interrupted(message);el('told').textContent=message // for a screen reader
    if(spoken)return
    spoken=message;captions();setTimeout(()=>{if(spoken===message){spoken='';captions()}},7000)
  }
  // And this one stands until what it waits for has come. The note of a tape gives way to it.
  function stand(message){
    if(el('reason').textContent===standing)el('reason').textContent=''
    standing=message;document.body.classList.toggle('waits',!!message);captions()
    if(message){interrupted(message);el('told').textContent=message}
  }
  function play(i,source){
    if(!stock)return
    if(source==='tape')i=nextTape
    const ticket=++selection
    stock.then(buffers=>{
      if(ticket!==selection||!running)return
      const r=description.recordings[i]
      if(current)current.stop()
      tape.move(source==='paper'?[-4.37+(i?.501:-.501),1.24,-3.57]:[2.36,1.25,1.62])
      tape.active(true)
      const node=ctx.createBufferSource()
      node.buffer=buffers[i]
      const fade=ctx.createGain()
      level=fade.gain
      node.connect(fade);fade.connect(tape.input)
      current=node
      state.turn=i;state.deck=source==='tape';state.playing=true
      caption='Printed at '+(i?'102:45:21':'102:44:04')+' · '+r.text+' / '+r.channel+' · '+(r.note||'Possible match.')
      captions()
      if(source==='tape')state.revealed=false
      node.onended=()=>{
        node.disconnect();fade.disconnect()
        if(node!==current||ticket!==selection)return
        memory.note(r.id);memory.save()
        audio.capstan(false)
        // Exiting mid-word keeps the same excerpt ready. A listener who
        // stays to the end can follow the second line by returning.
        nextTape=1-i
        if(source==='tape'&&i===0){
          state.revealed=true
          record('heard',r.id)
        }
        tape.active(false);state.playing=false;current=null
        caption='';captions()
      }
      // The two tapes last this long without what the coder added.
      const at=roll(ctx,node,level,placed(node.buffer.getChannelData(0)),[1.792,1.824][i])
      if(source==='tape'){
        audio.capstan(true)
        state.signal={clock:ctx,start:at,rate:node.buffer.sampleRate,
          pcm:node.buffer.getChannelData(0)}
      }
      record('play',r.id)
    }).catch(()=>interrupted('A tape could not be decoded.'))
  }
  function projector(){
    if(!running||bench?.stats.held){film.pause();audio?.motor(false);return}
    const active=film
    active.play().then(()=>{if(active===film&&!bench?.stats.held)audio?.motor(running)}).catch(()=>{
      if(active!==film||bench?.stats.held)return
      if(running)interrupted('The film could not start.')
    })
  }
  // An iPhone that saves power lets it run only after a touch.
  window.addEventListener('pointerup',()=>{if(running&&film.paused&&!bench.stats.held)projector()},{passive:true})
  function settings(){
    musicSettings()
    if(el('unmarked').checked)el('dispatch').hidden=true
    if(el('single').checked||el('dry').checked)continuation.stop()
    state.reduced=el('motion').checked
    document.body.classList.toggle('still',state.reduced)
    walker.setReduced(state.reduced)
    wings.motion(state.reduced)
    wings.clock.setDry(el('dry').checked)
    audio?.environment(!el('quiet').checked)
    audio?.dry(el('dry').checked)
    // One earphone would lose what stands on its other side. The browser adds both sides up.
    if(last){last.channelCount=el('mono').checked?1:2;last.channelCountMode=el('mono').checked?'explicit':'max'}
    captions()
  }
  stage='listening stations'
  const listening=await stations
  function stopTape(){
    ++selection
    if(!current)return
    level.cancelScheduledValues(ctx.currentTime);level.setTargetAtTime(0,ctx.currentTime,.009)
    current.stop(ctx.currentTime+.05)
    audio.capstan(false)
    current=null;state.playing=false;tape.active(false);caption='';captions()
  }
  const questions=address({
    show(text){spoken=text;captions()},
    interrupt(){
      continuation.stop()
      stopTape();listening.stop();links.stop();wings.bank.stop();wings.clock.stop();transport.close()
    },
    local:()=>listener,play:listening.start,record
  })
  await breathe()
  const room=darkroom(scene,description.layout,media,{state:()=>state,play,listening,recordings:description.recordings})
  const bench=filmBench(T,registry,room,renderer,media,{read,record,
    thread(video){film=video;projector()}})
  const printer=contactPrinter(T,scene,registry,bench,read)
  window.addEventListener('pagehide',event=>{
    if(!event.persisted){printer.close();bench.close()}
  })
  let activeChannel=null
  function notify(event){
    if(!ctx)return null
    if(event.type==='move'){channel.move(event.point);return null}
    record(event.type,event.id)
    if(event.descent){
      if(event.type==='play'){
        activeChannel=event.id
        channel.move(event.point)
        channel.active(true)
        caption=event.caption??'';captions()
      }else if(event.id===activeChannel){activeChannel=null;channel.active(false);caption='';captions()}
      return {context:ctx,destination:channel.input}
    }
    return {context:ctx,destination:audio.ring}
  }
  await breathe()
  stage='galleries'
  const wings=await join(scene,room,camera,renderer,media,{picture,halls:behind})
  const links=contacts(wings.vault,description.panel.voices,{read,record,issue:interrupted,memory,
    narration:()=>!!(escort?.active||continuation.stats.pending||continuation.stats.playing||questions.busy||nearby.busy||spoken),
    describe(text){caption=text;captions()}})
  const transport=register(wings.clock,{read,issue:interrupted,record,describe(text){caption=text;captions()}})
  await breathe()
  stage='Investigations'
  const annex=await museum(scene,camera,wings,media,{rest,enter,running:()=>running,speak:()=>outside.active?outside.ask():wish.open(),
    reset:()=>walker.reset(),
    interrupt(){
      questions.stop();stopTape();listening.stop();links.stop()
      if(!escort?.active)continuation.stop()
      wings.bank.stop();wings.clock.stop();transport.close();repeat=null
      if(!continuation.stats.playing)caption=''
      captions()
    }})
  const shaders=wings.prime()
  void wings.letter(complete,shaders)
  let location=wings.name()
  // One photograph in Shadow is also a door. See outside.js.
  const beyond={T,camera,scene,renderer,picture,wings,room,record,read,el,
    running:()=>running,reduced:()=>state.reduced,keycap,
    inside:()=>!annex.active&&wings.name()==='Shadow',heard:()=>!!friend?.heard,
    // Nobody is listening to anything, and every picture has arrived.
    calm:()=>arrived&&beyond.inside()&&!sounding(),
    allowed:()=>running&&beyond.inside()&&!friend?.asking&&!escort?.moving&&!annex.replay&&!el('dry').checked,
    issue:message=>record('unavailable',message),tell,stand,
    // One frame of the Moon took this many milliseconds.
    heavy(ms){afar.begin(Math.max(grain,Math.min(1,Math.sqrt(13/ms))));record('outside/frame',Math.round(ms))},
    // The archive's own pictures and tapes, for whoever is outside.
    title:id=>wings.vault.asked.rows.find(r=>r.id==='record-photo-'+id)??{},
    photo:(id,signal)=>{
      const {src,sha,w,h}=beyond.title(id)
      return print(sha,()=>read('/media/'+src,sha,signal),{width:w,height:h,signal}).then(p=>p.hang())
    },
    // One word, weighed by all of them. 'draw' paints one from the contact sheet.
    ask:(take,hint)=>wish.open({take,hint}),
    seek:text=>wish.weigh(text).then(r=>r&&({...r,draw:(pen,id,x,y,size)=>wings.vault.drawContact(pen,r.row?.(id)??0,x,y,size)})),
    // Whoever calls the Earth is answered from here, by the friend who stayed.
    reply:q=>friend?.called(q),
    sound:()=>ctx&&{ctx},plain:()=>el('dry').checked||el('quiet').checked,
    storage:(()=>{try{return window.localStorage}catch{return null}})(),
    opening(){visits.reset();repeat=null},
    out(){
      annex.leave();hush();continuation.stop();wish.pause();friend?.suspend(true);wings.spare()
      audio?.world(0);stale=afar.scale<1
      document.body.classList.add('outside')
    },
    back(){
      friend?.suspend(false);escort?.abroad(null);audio?.world(1);stale=afar.scale<1
      // The room comes back first, and a moment later its voices.
      continuation.stop()
      document.body.classList.remove('outside');unhung=.4
    }
  }
  let arrived=false,unhung=6
  outside=wayOut(beyond)
  // Somebody opens another link while the museum stands in this window.
  addEventListener('hashchange',()=>{
    const link=window.location
    if(Object.keys(carried(link.hash)).length){outside.rest();link.reload()}
  })
  // The easel of a photograph that came with the link: see letter.js.
  const rooms=boundary(wings.constrain)
  let letter=null,drying=null
  const walker=beyond.walker=body(T,camera,canvas,{
    reduced:state.reduced,constrain:outside.constrain((p,last)=>{
      const {x,z}=p
      rooms(p,last);letter?.block(p,last);drying?.block(p,last)
      if(!escort?.moving)inward.hold(p,last,x,z)
    }),
    onStep(p,v,side){
      audio?.step(p,v,side,wings.floor());friend?.step(p,v,side,wings.floor())
      outside.trod(p,side,camera.rotation.y)
    },
    onAddress:value=>{if(!value||(!annex.active&&!escort?.active&&!outside.active))questions.held(value)},
    onPause:rest,onTap:(x,y,finger)=>{if(!outside.active)touched.tap(x,y,finger)}
  })
  // A touch that is no drag: see touch.js. 'spot' counts as the camera does, from -1 to 1.
  const pointer=new T.Raycaster(),spot=new T.Vector2(),fingers=matchMedia('(any-pointer:coarse) and (hover:none)')
  const touched=touches({line:el('walkhelp'),hand:walker.hand,glass:fingers.matches,
    metres:()=>friend?.walk.metres??0,leading:()=>!!escort?.moving,
    open:()=>fingers.matches&&!outside.trips&&outside.open>.9?'It is open. Touch it to go through.':'',
    take(x,y){
      // A touch that the museum itself has asked for, so that it can be heard, leads nowhere.
      if(forSound||outside.ahead){forSound=false;return true}
      const r=canvas.getBoundingClientRect()
      spot.set((x-r.left)/r.width*2-1,1-(y-r.top)/r.height*2)
      camera.updateMatrixWorld();pointer.setFromCamera(spot,camera)
      const own=letter&&location==='Shadow'&&pointer.intersectObject(letter.group,true).length?letter.stop:null
      return friend?.touch(pointer)||inward.touch(pointer)||(escort?.show(spot.x,spot.y,own)??null)
    }})
  const inward=stepIn({T,vault:wings.vault,descent:wings.bank.root,outside,camera,record,issue:tell,
    shutter:k=>el('shutter').classList.toggle('closed',!!k)})
  const signs=moonButton({T,el,camera,outside,out:()=>inward.out(),tell,stand,running:()=>running,enter,
    room:()=>annex.name||wings.name(),quiet:()=>!!friend?.asking||!!escort?.active||annex.replay||
      // In a low window the companion's first words, with the note about its voice, stand where the sign is.
      window.innerHeight<480&&!el('friend-heard').hidden})
  // Its sheet stays blank until the picture is there. What hangs meanwhile is an empty
  // mount, and that is black.
  const whole=id=>beyond.photo(id).then(t=>t.source.picture.ready.then(()=>t))
  const posted=outside.letter?bring(['letter.js','moon/frame.js','moon/tour.js','moon/walks.js']).then(()=>import('./letter.js')).then(async m=>{
    const easel=m.createLetter({T,outside,photo:whole,title:beyond.title,async cast(id){
      const {asked,drawContact}=wings.vault,i=asked.rows.findIndex(r=>r.id==='record-photo-'+id)
      if(i<0)return ''
      await drawContact.ready
      return greenish((pen,x,y,size)=>drawContact(pen,i,x,y,size),id)
    },reduced:()=>state.reduced,narrow})
    await picture.prime(easel.group,camera,scene).catch(()=>{})
    letter=easel;scene.add(easel.group);inward.offer(easel)
  }).catch(()=>interrupted('The photograph from the link could not be shown.')):null
  // Its list, when the link brought a whole walk: see given.js.
  let gift=null
  if(outside.letter?.tour!==undefined)bring(['given.js','moon/frame.js','moon/magazine.js','moon/poses.js','moon/postcard.js','moon/tour.js','moon/walks.js']).then(()=>import('./given.js')).then(m=>{gift=m.createGiven({el,outside,ready:loaded,enter})}).catch(()=>{})
  // The visitor's own pictures dry on a line in Shadow: see drying.js. It is put up when
  // there is something to hang on it.
  async function hang(){
    if(drying||!outside.prints.length)return
    const early=!outside.trips,m=await bring(['drying.js','moon/frame.js']).then(()=>import('./drying.js')),line=m.createDrying({T,outside,small:gigabytes<=4,reduced:()=>state.reduced})
    if(early)line.settle(outside.prints)
    line.update(0,camera.position)
    await picture.prime(line.group,camera,scene).catch(()=>{})
    if(drying)return line.dispose()
    drying=line;scene.add(line.group);inward.hang(line)
  }
  const nearby=pointAnswer({read,record,
    describe(text){caption=text;captions()},
    view:mountView(T,wings,camera,listening,[{"channel":"HR1.15 CAPCOM R","end":369846.592,"id":"radio-1-15-369600-3916800","mount":"tape","p":[2.36,1.25,1.62],"sha":"3cd69d3bdbeefd06d1be7a17ba610ffb75c91240748c3c5e40c5a0f8e50363ba","start":369844.8,"uncertainty":2.5},{"channel":"HR1.15 CAPCOM R","end":369846.592,"id":"radio-1-15-369600-3916800","mount":"paper0","p":[-4.871,1.24,-3.57],"sha":"3cd69d3bdbeefd06d1be7a17ba610ffb75c91240748c3c5e40c5a0f8e50363ba","start":369844.8,"uncertainty":2.5},{"channel":"HR1.15 CAPCOM R","end":369922.976,"id":"radio-1-15-369600-5138432","mount":"paper1","p":[-3.869,1.24,-3.57],"sha":"411012d0a8b1d3059b683dbd7d95806a893439788521e4a53eff7d5f06424ecb","start":369921.152,"uncertainty":2.5}],description.panel.voices.voices)})
  // In The Photographs a typed or spoken word goes to the prints first.
  const wish=asking({asked:wings.vault.asked,camera,record,hint:annex.hint,running:()=>running,
    here:()=>!annex.active&&wings.name()==='The Photographs',send:text=>questions.type(text),voice:()=>questions.voice,
    storage:(()=>{try{return window.localStorage}catch{return null}})()})
  const listener={get busy(){return nearby.busy},stop:()=>nearby.stop(),
    async respond(answer,signal,elapsed,status){
      if(await wish.take(answer)){status('');return true}
      return nearby.respond(answer,signal,elapsed,status)
    }}
  // The room alone owns its geometry. The visitor has one foreground exhibit
  // and an explicit question always keeps priority over automatic listening.
  let inbound=false,opening,repeat=null
  function fixedID(hit){
    if(hit.relay)return listening.localReceivers.find(v=>v.key===hit.id)?.s.audio
    if(hit.descent)return hit.id
    const i=hit.id==='tape'?nextTape:hit.id==='paper0'?0:hit.id==='paper1'?1:-1
    return description.recordings[i]?.id
  }
  let from=null
  const visits=proximity({
    nearest(name,held){
      if(annex.active||friend?.claim.exhibits)return null
      switch(name){
        case 'The Photographs':return wings.vault.approach(camera,held)
        case 'The First Step':return transport.approach(camera,held)??wings.clock.approach(camera,held)
        case 'The Descent':
        case 'Shadow':{
          const {x,z}=camera.position,bank=wings.bank,s=bank.stats
          const inside=name==='The Descent'
          if(inside)inbound=false
          else if(z> -4.4)inbound=true
          const hit=inside?bank.approach(camera,held):shadowAt(camera.position,held,listening.localReceivers,printer.mounts)
          if(el('single').checked||el('dry').checked)return hit
          if(held?.passage){
            if(s.pending&&ctx.currentTime>held.until)return null
            // Keep one transport across the seam. The directory may reorder
            // only once the original cut has actually finished sounding.
            if(z< -4.85&&Math.abs(x)<1.30){
              if((s.pending||s.playing)&&z>held.limit-3)return held
              if(!hit&&z>held.limit)return held
            }
            return hit
          }
          if(hit||held||!inbound||memory.has(s.reference)||z> -5.35||Math.abs(x)>1.16||ctx?.state!=='running'||
            current||activeChannel||links.busy||continuation.stats.playing||continuation.stats.pending)return hit
          if(opening?.mode!==s.mode){
            const mounts=bank.localBank(),index=mounts.findIndex(m=>m.r.id===s.reference)
            if(index<0)return null
            opening={passage:['Shadow','The Descent'],descent:true,kind:'tape',
              id:s.reference,index,mode:s.mode,limit:mounts[index].p[2]-.46}
          }
          return opening
        }
      }
    },
    arrive(hit){
      repeat=null
      if(hit.passage){inbound=false;hit.until=ctx.currentTime+1.5}
      record('approach',hit.id)
      printer.focus(hit)
      wings.focus(hit.tapeKey||hit.printer||hit.projector?null:hit)
      if(hit.printer||hit.projector){
        bench.approach(hit)
        return
      }
      if(!hit.photo)links.stop()
      const uid=fixedID(hit)
      // Turning from one page to the other is a comparison. Always play it.
      const turned=hit.id?.startsWith?.('paper')&&from?.id.startsWith('paper')&&ctx.currentTime-from.at<6
      if(uid&&memory.has(uid)&&!walker.inspecting&&!turned&&!hit.descent){
        repeat=hit
        if(hit.id==='tape'||hit.id.startsWith('paper'))room.objects.use(hit.id,true)
        record('already-heard',uid)
        return
      }
      if(uid||hit.step||hit.tapeKey)continuation.stop()
      const result=hit.tapeKey?transport.use(hit):wings.use(hit)
      if(hit.photo&&result)links.touch(hit)
      Promise.resolve(result).catch(()=>interrupted('The selected record is unavailable.'))
    },
    depart(hit){
      repeat=null;from={id:String(hit.id),at:ctx?.currentTime??0}
      record('withdraw',hit.id)
      printer.focus(null);wings.focus(null)
      if(hit.printer||hit.projector)bench.withdraw()
      else if(hit.photo){wings.vault.withdraw();links.stop()}
      else if(hit.tapeKey)transport.close()
      else if(hit.step)wings.clock.stop()
      else if(hit.descent)wings.bank.stop()
      else if(hit.relay)listening.stop()
      else{
        room.objects.withdraw()
        stopTape()
      }
    }
  })
  let aired=''
  const continuation=broadcast({read,record,memory,links,listening,wings,
    // Its words outlast it, until they are read. Those of an exhibit that has begun since stay.
    describe(text){if(text||caption===aired){caption=aired=text;captions()}},
    seen:(note,words)=>(el('unmarked').checked?'':note)+' '+(el('notes').checked?words:''),
    enabled:()=>!el('single').checked&&!el('dry').checked&&
      (wings.name()!=='The Photographs'||!el('still').checked),
    // The guide holds the lab's comparison players and manages radio gain.
    // Routes and floating photographs leave the underlying programme intact.
    // Whoever still waits for Eagle's window would hear the landing before they fly it.
    allow:()=>running&&!outside.ahead&&!annex.active&&(escort?.active||!wings.vault.asked.out)&&!friend?.asking&&!friend?.claim.radio&&
      !current&&!spoken&&!questions.busy&&!nearby.busy&&!wish.typing&&
      !transport.stats.open&&!activeChannel,
    show(cue){
      el('dispatch').hidden=!cue||el('unmarked').checked
      if(!cue)return
      el('chapter').textContent=cue.title
      el('source').textContent=cue.clock+'  ±2.5 s    /    '+cue.channel
      el('line').textContent=cue.line
    }})
  // Any recording that comes from an exhibit, as opposed to the room radio.
  function sounding(){
    const bank=wings.bank.stats,clock=wings.clock.stats
    return !!(current||activeChannel||listening.busy||links.busy||transport.stats.open||
      bank.pending||bank.playing||clock.pending||clock.playing||annex.silenceMusic)
  }
  links.complete=listening.complete=id=>{memory.note(id);memory.save()}
  links.interrupt=continuation.stop
  walker.setEnabled(false)
  // Everything that an exhibit has started comes to an end.
  function hush(){
    visits.reset();repeat=null
    questions.stop();nearby.stop();stopTape()
    listening.stop();links.stop();wings.bank.stop();wings.clock.stop()
    transport.close();bench.withdraw()
    if(!continuation.stats.playing)caption=''
    spoken='';captions()
  }
  function rest(){
    if(!running)return
    outside.rest()
    escort?.end()
    running=false;questions.stop();walker.setEnabled(false);projector()
    hold()
    el('walked').textContent=friend?.recap()??''
    const trip=outside.snapshot()
    el('errands').textContent=outside.done;el('errands').hidden=!outside.done
    gift?.show();el('make').hidden=!(outside.active||outside.trips||outside.tour)
    // The printed map beside the museum, open at this place and this second.
    const spot=outside.place?.map;el('map').hidden=!spot;if(spot)el('map').hash=spot
    el('home').hidden=!outside.active;el('send').hidden=!trip.prints;el('smooth').hidden=!trip.prints&&!outside.done;el('film').hidden=!outside.prints.length;el('tvfilm').hidden=!outside.film();el('flight').hidden=!outside.flight()
    tidy()
    pictures()
    annex.pause();wish.pause();pause.showModal()
    // Whoever has only keys goes on with Enter, and need not look for the button.
    el('resume').focus()
  }
  function enter(){
    if(running)return
    if(!started){
      started=true;touched.begin()
      try{
        ctx=context()
        if(!ctx)throw Error('No audio context')
        audio=acoustics(ctx)
        audio.update(camera)
        listening.init(ctx,audio)
        links.init(ctx,audio)
        nearby.init(ctx,audio)
        continuation.init(ctx,audio);annex.init(ctx);hearComparisons(ctx,audio.ears)
        transport.init(ctx,audio)
        tape=audio.source({id:'CAPCOM',point:[2.36,1.25,1.62],level:1})
        channel=audio.source({id:'Descent',point:[0,1.2,-11],level:1})
        const companion=presence(scene)
        picture.lamp=companion.light
        friend=createFriend({walker,body:companion,record,running:()=>running,
          where:()=>annex.name||wings.name(),scene:()=>escort?.scene()??{},
          enabled:()=>!el('alone').checked,talkative:()=>!el('unmarked').checked,
          // Three quarters of the way from the middle of the picture to its edge. On an upright phone the light would else walk outside of it.
          aside:()=>Math.min(.6,Math.atan(.74*Math.tan(camera.fov*Math.PI/360)*camera.aspect)),reduced:()=>state.reduced,touch:()=>fingers.matches,
          moving:()=>!!escort?.moving,live:()=>escort?.connected?escort.talking?'speaking':escort.owes?'owing':'listening':false,
          speak:id=>!!escort?.speak(id),voice:aloud,
          // The recording that is playing, or the one that just ended.
          hearing:()=>lately&&(caption||ctx.currentTime-lately.at<25)?{text:lately.text,now:!!caption}:null,
          busy:()=>sounding()||questions.busy||nearby.busy||!!spoken||wish.typing||!el('consent').hidden||wings.vault.asked.out||
            !!wings.vault.asked.moving||!!escort?.recording||!!escort?.talking||annex.replay||!!annex.snapshot().recording,
          sound(p,v,side,material,yaw){audio?.step(p,v,side,material,yaw)},
          show(text,sure=true,heard=false){
            // Nobody hears the same sentence from a screen reader and from the room at once.
            el('friend-line').setAttribute('aria-live',heard?'off':'polite')
            el('friend-line').textContent=text&&sideways(text)
            // Three times it stands there whose voice that is, and how to do without it.
            el('friend-heard').hidden=!heard||++introduced>3
            el('friend').hidden=!text
            el('friend').classList.toggle('unsure',!sure)
            // Its words begin on the side of its lamp, and stay there until they are read.
            const at=friend?.at
            if(text)el('friend').classList.toggle('left',!!at&&new T.Vector3(at.x,1.2,at.z).applyMatrix4(camera.matrixWorldInverse).x<-.2)
          },
          question(job){
            el('friend-ask').hidden=!job
            // The guide panel can carry the words. The buttons still belong here.
            if(!job)el('friend').hidden=!el('friend-line').textContent
            else{
              el('friend').hidden=false
              el('friend-ask').querySelector('.how').textContent=job.how??NOD
              ;[...el('friend-ask').querySelectorAll('button')].forEach((b,i)=>{b.lastChild.textContent=job.choices[i]})
            }
          },
          nod(said){nodding(el('friend-ask'),said)}})
        for(const button of el('friend-ask').querySelectorAll('button'))button.onclick=()=>{
          friend.answer(button.value==='yes','button');canvas.focus({preventScroll:true})
        }
        const kit={T,camera,scene,walker,friend,wings,annex,wish,audio,ctx,read,media,description,record,room,bench,
          visits,listening,links,transport,continuation,registry,memory,companion,el,
          get escort(){return escort},outside,easel:()=>!!letter?.ready&&outside.leads(outside.letter.id),running:()=>running,reduced:()=>state.reduced,sounding,storage:beyond.storage,
          caption(text){caption=text;captions()}}
        for(const make of scenes)friend.add(make(kit))
        escort=guide({walker,wish,wings,camera,scene,annex,shadow:room,enter,running:()=>running,friend,sounding,outside,easel:()=>letter?.stop,through:()=>inward.through(),
          dry:()=>el('dry').checked,quiet:()=>el('quiet').checked,
          room:()=>annex.name||wings.name(),reduced:()=>state.reduced,
          ctx,audio,read,bench,memory,record,radio:continuation,
          describe(text){spoken=text;if(text)friend.forget();captions()},
          interrupt:hush})
        stock=media.tapes.then(tapes=>Promise.all(tapes.map(bytes=>ctx.decodeAudioData(bytes))))
        stock.then(([first])=>{
          // The idle deck shows the waveform of its real cut, with no playhead.
          state.signal??={clock:ctx,start:0,rate:first.sampleRate,pcm:first.getChannelData(0)}
        }).catch(error=>interrupted(/^Could not load/.test(error.message)?'The tapes did not arrive. Check your connection.':'This browser cannot decode the tape.'))
      }catch{
        interrupted('Audio unavailable. You can continue walking.')
        if(sent&&!friend)tell('Somebody sent you a piece of a photograph. Your companion has it, and needs a browser with sound.')
      }
      // The pictures come first on a slow line, then the music.
      furnished().then(()=>{arrived=true})
      if(ctx)Promise.race([furnished(),new Promise(resolve=>setTimeout(resolve,8000))])
        .then(()=>bring(['music.js'])).then(()=>import('./music.js')).then(module=>{
        musicLevel=module.musicLevel
        score=module.createScore(ctx,message=>record('unavailable',message))
        musicSettings()
      }).catch(()=>record('unavailable','Background music'))
    }
    annex.resume()
    // Whoever goes on has read what stands on this page, and has seen their pictures.
    if(pause.open){pause.close();el('reason').textContent=el('copied').textContent=''}
    seen=new Set(outside.prints.map(shot=>shot.image))
    canvas.tabIndex=0
    canvas.focus({preventScroll:true})
    settings()
    running=true;previous=performance.now()
    walker.setEnabled(true)
    if(ctx&&navigator.userActivation?.hasBeenActive)wake()
    projector()
    record('enter',location)
  }
  // A press beside the page leaves it. The finger that has just opened it from the corner
  // came down on the picture, and the click that follows such a finger closes nothing.
  let pressed;addEventListener('pointerdown',e=>{pressed=e.target},true)
  pause.addEventListener('click',event=>{
    if(event.target!==pause||pressed!==pause)return
    const r=pause.getBoundingClientRect()
    if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)enter()
  })
  pause.oncancel=e=>{e.preventDefault();enter()}
  el('resume').onclick=enter;el('halt').onclick=rest
  // Enter that is still held from the button before it does not press this one.
  el('resume').onkeydown=e=>{if(e.repeat)e.preventDefault()}
  el('home').onclick=()=>{outside.home();enter()}
  // What came of a button on this page. In a small window that stands below the edge. The
  // newest pictures stand at the top, and so does their answer.
  let reply=el('reason')
  pause.addEventListener('click',e=>{reply=el(e.target.closest?.('#latest')?'copied':'reason')},true)
  function answer(text){reply.textContent=text;if(text)reply.scrollIntoView({block:'nearest'})}
  async function hand(link,done){
    if(!link)return
    // A telephone passes things on in its own way.
    if(navigator.share&&matchMedia('(pointer:coarse)').matches)try{return await navigator.share({url:link})}catch(error){if(error?.name==='AbortError')return}
    try{await navigator.clipboard.writeText(link);answer(done)}
    catch{answer('Your browser did not allow copying. '+link)}
  }
  el('send').onclick=()=>hand(outside.link(),'The link is copied. Whoever opens it finds your footprints behind the big photograph.')
  el('flight').onclick=()=>hand(outside.flight(),'The link is copied. Whoever opens it stands at Eagle’s window, three minutes before the landing.'+(outside.landed?' Outside they will find the place where you landed.':''))
  // Buttons that no longer apply are gone. Returns the one that takes their place.
  function tidy(){
    const left=[...el('beyond').children].find(b=>!b.hidden)
    el('beyond').hidden=!left
    return left??el('start-guide')
  }
  // The pictures of an earlier visit lie here before the Moon is loaded. Whatever is done
  // with them needs it.
  async function loaded(){
    if(outside.ready)return true
    answer('One moment. The Moon is loading.')
    await outside.call(true)
    answer(outside.ready?'':'The Moon could not be loaded. Check the connection, and try once more. If that does not help, reload the museum.')
    return outside.ready
  }
  // WebKit, and so every browser on an iPhone, empties what a page has stored after seven days
  // without a visit: webkit.org/tracking-prevention.
  if(globalThis.GestureEvent)el('shots').querySelector('p').append(' This browser forgets them after a week without a visit. “Save my pictures” keeps them.')
  // The visitor's own pictures of the Moon. Each is also a link into itself. What was taken
  // since the last pause stands once more at the top of the page.
  let seen=new Set(outside.prints.map(shot=>shot.image))
  function pictures(){
    const shots=outside.prints
    el('shots').hidden=!shots.length
    el('fresh').textContent='Put in a new film';el('fresh').value=''
    el('smooth').textContent='Smooth out my footprints on the Moon';el('smooth').value=''
    const slide=(shot,i)=>{
      const b=document.createElement('button'),p=document.createElement('img')
      b.type='button';p.src=shot.image;p.alt='';b.append(p)
      b.setAttribute('aria-label',`Copy a link that leads into picture ${i+1}`)
      b.onclick=async()=>{
        if(!await loaded())return
        const link=outside.card(outside.prints.findIndex(p=>p.image===shot.image))
        if(link)hand(link,`The link is copied. Whoever opens it finds picture ${i+1} on an easel, and can walk into it.`)
        else answer(`Picture ${i+1} has no link. A link reaches 300 metres from Eagle, and no farther.`)
      }
      return b
    }
    el('shots').querySelector('div').replaceChildren(...shots.map(slide))
    const fresh=shots.flatMap((shot,i)=>seen.has(shot.image)?[]:[slide(shot,i)])
    el('latest').hidden=!fresh.length;el('latest').firstElementChild.replaceChildren(...fresh)
  }
  const keep=(file,name)=>{
    const a=document.createElement('a');a.href=URL.createObjectURL(file);a.download=name;a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),60_000) // an iPhone asks first, and reads it after the answer
  }
  el('film').onclick=async()=>{
    if(!await loaded())return
    const sheet=await outside.sheet().catch(()=>null)
    if(sheet)keep(sheet,'soundings-moon-pictures.jpg');else answer('This browser could not save the pictures.')
  }
  // Nobody loses twelve pictures to one click.
  el('fresh').onclick=e=>{
    const n=outside.prints.length
    if(!e.target.value)return void(e.target.value='sure',e.target.textContent=n>1?`Throw these ${n} pictures away`:'Throw this picture away')
    outside.fresh();pictures();el('film').hidden=true;tidy().focus()
  }
  el('tvfilm').onclick=()=>{const film=outside.film();if(film)keep(film.file,film.name)}
  // More than footprints goes, so the button says first what that is. The friend forgets
  // the outing together with them.
  el('smooth').onclick=e=>{
    if(!e.target.value){
      const all=[outside.snapshot().prints&&'my footprints',outside.done&&'my list',outside.landed&&'my own landing',outside.film()&&'the television film'].filter(Boolean)
      return void(e.target.value='sure',e.target.textContent='Erase '+all.join(', ').replace(/, (?=[^,]*$)/,' and '))
    }
    outside.forget();friend?.smooth();el('walked').textContent=friend?.recap()??''
    el('send').hidden=el('smooth').hidden=el('errands').hidden=true;el('tvfilm').hidden=!outside.film();tidy().focus()
  }
  pause.onchange=settings
  el('ask').onsubmit=e=>{
    e.preventDefault()
    const text=el('question').value
    el('question').value=''
    const handled=annex.ask(text)
    enter()
    if(!handled){wish.defer();questions.type(text)}
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)rest();else if(!started&&first)enter()})
  // A frame on the other side. The museum stands still, but its film runs on.
  function moonlit(dt,real){
    if(location!==outside.name){location=outside.name;record('threshold',location)}
    escort?.abroad(outside.place)
    outside.live(dt,real)
    if(running){score?.update('Shadow',0);escort?.after(dt)}
    outside.draw(dt)
    drawn++
  }
  // One picture that fails is not the last one, and whoever stands there reads of it once.
  let failed=false
  function paint(now){
    requestAnimationFrame(paint)
    try{frame(now)}catch(error){
      if(failed)return
      failed=true;globalThis.reportError?.(error)
      tell('Something in here has failed. If the picture stands still, reload the museum.')
    }
  }
  function frame(now){
    // 'dt' is for what moves: nobody walks through a wall because one picture took long. 'real' is
    // for whoever waits. Counted in short steps, six seconds become a minute on a slow computer.
    const dt=Math.max(0,Math.min(.075,(now-previous)*.001||0)),real=Math.max(dt,(now-previous)*.001||0)
    watch(real)
    // While the photograph stands open both worlds are drawn, and no step is taken. That says nothing about the rooms.
    if(running&&(outside.active?afar.frame(now-previous,least*grain):!outside.open&&speed.frame(now-previous,least)))stale=true
    // New buffers cost a frame that would be seen while the photograph opens.
    if(stale&&(outside.active||!outside.open)){stale=false;picture.lean=speed.lean||plain;resize()}
    previous=now
    updateMedia(dt,camera)
    // Another size clears the picture, also the one that stands behind the pause.
    if(cleared&&started&&!running&&!outside.draw(0))picture.render(scene,camera,{still:true})
    cleared=false
    if(running||!started){
      if(!annex.replay){
        escort?.before(dt)
        walker.update(dt)
        outside.step(dt,real)
      }
      touched.update(real,outside.active)
      if(started)signs.update()
      if(outside.active)return moonlit(dt,real)
      outside.live(dt,real)
      annex.update(dt)
      audio?.update(camera)
      wings.update(dt,now*.001)
      letter?.update(real)
      // Nobody waits for them at the entrance.
      if(running&&unhung>0&&(unhung-=real)<=0)hang().catch(()=>record('unavailable','The drying line'))
      drying?.update(real,camera.position)
      // One picture that took long is no walk against the easel yet. Three of them are.
      inward.update(Math.min(real,.3),running?walker.pressing:0)
      transport.update(dt,camera,real)
      printer.update()
      listening.update(state.reduced)
      const here=annex.name||wings.name()
      const p=camera.position
      // A guided answer can itself own the receiver wall. Do not cancel
      // it on the next frame of walking through a neighbouring bay.
      const guided=escort?.holding||questions.busy||nearby.busy||spoken||(listening.busy&&!visits.active?.relay)
      // A guided walk lets go of the exhibit it starts from. A guide tape
      // marks its own lines on the timeline while it plays.
      if(!!escort?.moving!==held){held=!!escort?.moving;if(held)visits.reset()}
      if(escort)annex.guide(escort.recording)
      if(running&&!guided&&!outside.open)visits.update(dt,here)
      if(running&&!guided&&repeat&&visits.active===repeat&&walker.inspecting){
        const exact=repeat
        repeat=null
        continuation.stop()
        Promise.resolve(wings.use(exact)).catch(()=>interrupted('The recording is unavailable.'))
      }
      if(running)bench.update(dt)
      if(running)links.update(camera,here==='The Photographs'&&!guided&&!friend?.claim.exhibits&&!visits.active&&!visits.pending&&
        !wings.vault.lifting&&!wings.vault.asked.moving&&!el('still').checked&&!el('dry').checked)
      if(running){
        wish.update(dt)
        const {sound,nerves}=wings.vault.asked.rustle()
        audio?.paper(sound,nerves)
      }
      if(here!==location){location=here;record('threshold',here)}
      if(running)continuation.update()
      if(running&&friend)friend.update(Math.min(real,1),walker.pose())
      // The room radio stays on, very quietly, while the companion says something.
      if(running&&!escort?.active)continuation.level(friend?.heard?.09:1)
      if(!outside.draw(dt))picture.render(scene,camera,{still:state.reduced||el('still').checked})
      if(running)escort?.after(dt)
      if(running&&score){
        const bank=wings.bank.stats,clock=wings.clock.stats
        const foreground=current||activeChannel||questions.busy||nearby.busy||listening.busy||
          links.busy||transport.stats.open||bank.pending||bank.playing||clock.pending||clock.playing||annex.silenceMusic||
          !!friend?.claim.radio // two people are listening
        score.update(musicRoom(),musicLevel(foreground,escort,continuation.stats)*(1-outside.open))
      }
      drawn++
      if(!first){
        first=performance.now()-mark
        opened(scene,()=>interrupted('A picture did not arrive. Check your connection.'))
        // The picture first. The sound is set up behind it. A lost graphics card
        // has left a message, and that one stays.
        entry.hidden=el('recovery').hidden
        el('cloud')?.flight?.leave(new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).elements,camera.projectionMatrix.elements[0])
        setTimeout(()=>{if(!document.hidden)enter()})
        if(sent&&el('alone').checked)tell('Somebody sent you a piece of a photograph. Your companion has it. Untick “Walk alone” on the pause page, and you get it.')
      }
    }
  }
  const snapshot=()=>({running,first,received,drawn,media:mediaStats(),music:score?.snapshot(),events:events.slice(),pose:camera.position.toArray(),
    location,moon:outside.snapshot(),guide:escort?.snapshot(),friend:friend?.snapshot(),museum:annex.snapshot(),continuation:continuation.stats,transport:transport.stats,associations:links.stats,relay:listening.stats,bank:wings.bank.stats,vault:wings.vault.stats,asked:wish.snapshot(),clock:wings.clock.stats,
    contactPrinter:printer.state,projection:bench.stats,proximity:visits.active?.id??null,pending:visits.pending,sound:ctx?.state,film:film.currentTime,metres:room.rig.metres,paused:film.paused,
    adaptation:room.control.adaptation.value,nextTape:description.recordings[nextTape].id,audio:audio?.snapshot(),targets:{...room.objects.target},
    render:{...picture.info,lean:picture.lean},memory:{...renderer.info.memory,programs:renderer.info.programs.length}})
  // Nothing is drawn before all that the first view shows is on the graphics card.
  stage='pictures'
  await Promise.all([shaders,complete,posted])
  window.house=Object.freeze({snapshot})
  requestAnimationFrame(paint)
}
// For ten minutes after a release a browser may still open the old page out of its own store, and these new scripts
// would miss a part of it. The build writes into both that they belong together. Loaded once more, the page is the new one.
const PAGE='',came=performance.getEntriesByType('navigation')[0]?.type
if(PAGE&&document.documentElement.dataset.page!==PAGE&&came&&came!=='reload')location.reload()
else main().catch(e=>{
  arriving.failed()
  entry.hidden=false
  el('opening').textContent=stage==='graphics'
    ? 'WebGL 2 couldn’t start. Check that graphics acceleration is on, then restart your browser.'
    : e?.message==='Cannot decode film'?'This browser can’t play the museum’s film, an MP4 with H.264. Please try another browser.'
    : 'The museum couldn’t finish loading. Check your connection and try again.'
  el('recovery').hidden=false
  console.error('Soundings failed to open during '+stage,e)
})
