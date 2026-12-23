// Integrated LUFS measured on the distributed MP3s. Match the room beds at
// -40 LUFS before any radio or voice attenuation, preserving their dynamics.
const pieces=new Map([
  ['Shadow',          [new URL('./music/shadow.mp3',import.meta.url),-20.81]],
  ['The Photographs', [new URL('./music/photographs.mp3',import.meta.url),-23.08]],
  ['The Descent',     [new URL('./music/descent.mp3',import.meta.url),-34.25]],
  ['The First Step',  [new URL('./music/step.mp3',import.meta.url),-13.94]],
  ['Investigations',  [new URL('./music/investigations.mp3',import.meta.url),-19.26]]
])
const rests=[18,32,46]

export function musicLevel(foreground,guide,radio){
  if(foreground||guide?.recording)return 0
  if(guide?.talking)return .08
  if(guide?.connected)return .25
  return radio?.playing||radio?.pending ? .5 : 1
}

export function createScore(ctx,issue){
  const bus=ctx.createGain(),tracks=new Map()
  bus.gain.value=0
  bus.connect(ctx.destination)
  let enabled=false,room=null,level=0,resuming=null,ending=0

  // Keep a streaming player per visited room. Returning resumes that phrase.
  function open(name){
    const [url,lufs]=pieces.get(name)
    const track={name,trim:10**((-40-lufs)/20),gap:0,round:0}
    tracks.set(name,track)
    try{
      const player=track.player=new Audio()
      const channel=track.channel=ctx.createGain()
      channel.gain.value=0
      ctx.createMediaElementSource(player).connect(channel)
      channel.connect(bus)
      player.preload='none'
      player.onended=()=>{
        track.gap=rests[track.round++%rests.length]
        track.last=ctx.currentTime
        silence(track)
      }
      player.onerror=()=>failed(track)
      player.src=url.href
    }catch{failed(track)}
    return track
  }
  function silence(track){
    if(track.channel){
      track.channel.gain.cancelScheduledValues(ctx.currentTime)
      track.channel.gain.value=0
    }
    track.target=0
    track.ticket=null
    track.blocked=false
    track.player?.pause()
  }
  function failed(track){
    if(track.failed)return
    // One lost request is not the end of the music. It is asked for again after a minute.
    track.failed=true;track.again=ctx.currentTime+60
    silence(track)
    if(!track.told)issue('Music unavailable in '+track.name)
    track.told=true
  }
  function play(track){
    if(track.failed||track.ticket||track.gap||track.blocked||!track.player.paused)return
    const ticket=track.ticket={}
    function reject(error){
      if(track.ticket!==ticket)return
      track.ticket=null
      if(error?.name==='NotAllowedError')track.blocked=true
      else failed(track)
    }
    try{
      if(track.player.ended)track.player.currentTime=0
      track.player.play().then(()=>{
        if(track.ticket===ticket)track.ticket=null
      },reject)
    }catch(error){reject(error)}
  }
  function fade(track,target){
    if(track.target===target)return
    track.target=target
    track.channel.gain.setTargetAtTime(target,ctx.currentTime,.85)
    if(!target)track.until=ctx.currentTime+4
  }
  function pause(){
    room=null
    resuming=null
    level=0
    bus.gain.cancelScheduledValues(ctx.currentTime)
    bus.gain.value=0
    for(const track of tracks.values())silence(track)
  }
  function update(name,mix){
    // A frame can arrive between the activating event and resume() settling.
    if(resuming&&ctx.state!=='running')return
    if(!enabled||ctx.state!=='running'||!pieces.has(name)){
      if(room&&!ending)pause()
      return
    }
    const now=ctx.currentTime,changed=room!==name
    if(changed){
      for(const t of tracks.values()){
        if(t.name===name)continue
        if(t.name!==room||t.ticket)silence(t)
        else if(!t.failed)fade(t,0)
      }
      room=name
    }
    if(mix!==level){
      bus.gain.setTargetAtTime(mix,now,mix<level ? .012 : 1.6)
      level=mix
    }
    for(const t of tracks.values()){
      if(t.name!==room&&t.until<=now&&t.player&&!t.player.paused)silence(t)
    }
    const t=tracks.get(name)??open(name)
    if(t.failed){
      if(!t.player||now<t.again)return
      t.failed=false;t.player.load()
    }
    if(t.gap){
      if(!changed)t.gap=Math.max(0,t.gap-(now-t.last))
      t.last=now
      if(t.gap)return
    }
    play(t)
    if(!t.ticket&&!t.player.paused){
      fade(t,t.player.duration-t.player.currentTime<4?0:t.trim)
    }
  }
  return {
    enable(value){
      enabled=value
      clearTimeout(ending);ending=0
      if(value||!room)return
      // The switch is in reach while the music plays, and a wave cut in the middle is a click.
      level=0;bus.gain.setTargetAtTime(0,ctx.currentTime,.008)
      ending=setTimeout(()=>{ending=0;pause()},50)
    },
    gesture(name=room,resume){
      if(!enabled||!pieces.has(name)||(room&&room!==name))return
      if(resume){
        resuming=resume
        const done=()=>{if(resuming===resume)resuming=null}
        resume.then(done,done)
      }
      // Resume inside the activating event. Some browsers only grant play()
      // here, before the next frame or the AudioContext resume promise.
      const t=tracks.get(name)??open(name)
      if(!room){room=name;t.last=ctx.currentTime}
      t.blocked=false
      play(t)
    },
    update,pause,
    snapshot(){
      const t=tracks.get(room)
      return {enabled,room,level,playing:!!t?.player&&!t.player.paused&&!t.ticket,
        position:t?.player?.currentTime??0,gap:t?.gap??0,failed:!!t?.failed,
        gain:(t?.channel?.gain.value??0)*bus.gain.value}
    }
  }
}
