// What a visitor hears inside the helmet. There is no air out there, so nothing
// outside makes a sound: a boot is felt through the suit and a voice comes by
// radio. Breath, fan and steps are made here, and the museum says so. Every
// voice is an original tape and passes through untouched.
import {clamp} from './frame.js'

export function createHelmet(ctx,{to=ctx.destination}={}){
  const gain=(value,next)=>{const g=ctx.createGain();g.gain.value=value;g.connect(next);return g}
  const out=gain(0,to),made=gain(1,out),voices=gain(1,out),suit=gain(1,made)
  // Two seconds of noise, the same for everybody.
  const hiss=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate),data=hiss.getChannelData(0)
  let seed=1969
  for(let i=0;i<data.length;i++){seed=Math.imul(seed,48271)%2147483647;data[i]=seed/1073741823.5}
  const noise=ctx.createBufferSource();noise.buffer=hiss;noise.loop=true
  const band=(type,frequency,q)=>{const f=ctx.createBiquadFilter();f.type=type;f.frequency.value=frequency;f.Q.value=q;noise.connect(f);return f}
  // The fan that moved the oxygen, and the pump that moved the water.
  const fan=band('bandpass',430,.7),pump=ctx.createOscillator()
  pump.type='triangle';pump.frequency.value=186
  fan.connect(gain(.010,suit));pump.connect(gain(.0016,suit))
  // Air in is brighter than air out.
  const into=band('bandpass',1450,1.1),from=band('bandpass',640,.8),lungs=gain(1,suit)
  const drawn=gain(0,lungs),given=gain(0,lungs)
  into.connect(drawn);from.connect(given)
  const thud=band('lowpass',210,.4)
  // Eagle's engine. It is felt through the floor more than it is heard.
  const roar=gain(0,suit);band('lowpass',74,.6).connect(roar)
  noise.start();pump.start()

  let effort=0,due=0,level=0,talk=0,plain=false,dead=false
  function ramp(param,points){
    param.cancelScheduledValues(points[0][0]);param.setValueAtTime(Math.max(0,points[0][1]),points[0][0])
    for(const [t,v] of points.slice(1))param.linearRampToValueAtTime(v,t)
  }
  function breathe(t){
    const pace=4.7-2.4*effort,loud=.012+.030*effort
    const a=pace*.32,b=pace*.40
    ramp(drawn.gain,[[t,0],[t+a*.45,loud],[t+a,0]])
    ramp(given.gain,[[t+a+pace*.04,0],[t+a+b*.3,loud*1.15],[t+a+pace*.04+b,0]])
    due=t+pace
  }
  return {
    // 0 in the museum, 1 outside. In the open doorway only the radio, softly.
    level(k,opening=0){
      const next=Math.max(k,opening*.3)
      if(Math.abs(next-level)<.004&&next!==0&&next!==1)return
      if(next===level)return
      level=next
      out.gain.setTargetAtTime(level,ctx.currentTime,.06)
      suit.gain.setTargetAtTime(k,ctx.currentTime,.25)
    },
    update(dt,{speed=0,air=false}={}){
      if(dead||level<=0||ctx.state!=='running')return
      // Lungs follow the legs slowly, and calm down more slowly still.
      const goal=clamp(speed/2.4+(air?.12:0),0,1)
      effort+=(goal-effort)*(1-Math.exp(-dt/(goal>effort?9:24)))
      if(ctx.currentTime>due-.2)breathe(Math.max(ctx.currentTime+.03,due))
    },
    // A boot comes down. The suit carries it up to the ear.
    step({impact=.4,leap=false}={}){
      if(dead||level<=0||plain||ctx.state!=='running')return
      const t=ctx.currentTime,k=clamp(impact,.1,1.6),o=ctx.createOscillator(),g=ctx.createGain(),n=ctx.createGain()
      o.frequency.setValueAtTime(leap?66:78,t);o.frequency.exponentialRampToValueAtTime(leap?34:46,t+.11)
      g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.11*k,t+.006);g.gain.exponentialRampToValueAtTime(.0004,t+(leap?.30:.17))
      n.gain.setValueAtTime(0,t);n.gain.linearRampToValueAtTime(.030*k,t+.004);n.gain.exponentialRampToValueAtTime(.0003,t+.075)
      o.connect(g);g.connect(suit);thud.connect(n);n.connect(suit)
      o.onended=()=>{o.disconnect();g.disconnect();n.disconnect();try{thud.disconnect(n)}catch{}}
      o.start(t);o.stop(t+.32)
    },
    // How hard an engine under the floor works, from 0 to about 2.
    engine(k){if(!dead)roar.gain.setTargetAtTime(.17*clamp(k,0,2.2),ctx.currentTime,k?.35:.05)},
    // For the player of the tapes: see pickup.js. Breath makes way for a voice.
    bus:{input:voices,balance(pcm){
      // The channels were cut at very different levels. This only sets the volume.
      let sum=0;for(let i=0;i<pcm.length;i+=7)sum+=pcm[i]*pcm[i]
      const rms=Math.sqrt(sum/Math.max(1,Math.ceil(pcm.length/7)))
      voices.gain.setTargetAtTime(clamp(.085/Math.max(rms,.004),.35,3.2),ctx.currentTime,.004)
    },active(on){
      talk=on?1:0;lungs.gain.setTargetAtTime(talk?.34:1,ctx.currentTime,talk?.12:.6)
    }},
    // "The original channel without room effects" and "Silence generated footsteps".
    dry(on){plain=on;made.gain.setTargetAtTime(on?0:1,ctx.currentTime,.08)},
    get state(){return {level,effort,talk:!!talk,plain}},
    dispose(){if(dead)return;dead=true;noise.stop();pump.stop();out.disconnect()}
  }
}
