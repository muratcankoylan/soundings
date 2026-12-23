// What a visitor hears inside the helmet. There is no air out there, so nothing
// outside makes a sound: a boot is felt through the suit and a voice comes by
// radio. Breath, fan and steps are made here, and the museum says so. Every
// voice is an original tape and passes through untouched.
import {clamp} from './frame.js'

export function createHelmet(ctx,{to=ctx.destination}={}){
  const gain=(value,next)=>{const g=ctx.createGain();g.gain.value=value;g.connect(next);return g}
  const out=gain(0,to),made=gain(1,out),voices=gain(1,out),suit=gain(1,made)
  // Seven seconds of noise, the same for everybody. An ear finds out within a minute
  // when two seconds come back again and again.
  const hiss=ctx.createBuffer(1,ctx.sampleRate*7,ctx.sampleRate),data=hiss.getChannelData(0)
  let seed=1969
  for(let i=0;i<data.length;i++){seed=Math.imul(seed,48271)%2147483647;data[i]=seed/1073741823.5}
  const noise=ctx.createBufferSource();noise.buffer=hiss;noise.loop=true
  const band=(type,frequency,q)=>{const f=ctx.createBiquadFilter();f.type=type;f.frequency.value=frequency;f.Q.value=q;noise.connect(f);return f}
  // The fan that moved the oxygen, and the pump that moved the water. They stay just above
  // nothing: between two breaths this has to be a quieter place than any room at home.
  const fan=band('bandpass',430,.7),pump=ctx.createOscillator()
  pump.type='triangle';pump.frequency.value=186
  fan.connect(gain(.0032,suit));pump.connect(gain(.0005,suit))
  // Air in is brighter than air out.
  const into=band('bandpass',1450,1.1),from=band('bandpass',640,.8),lungs=gain(1,suit)
  const drawn=gain(0,lungs),given=gain(0,lungs)
  into.connect(drawn);from.connect(given)
  const thud=band('lowpass',320,.4)
  // The cloth of the suit gives way at every step. It is soft beside the thud, but a telephone
  // plays nothing as low as a boot, and there it is all that is left of one.
  const cloth=band('lowpass',650,.4)
  // Eagle's engine. It is felt through the floor more than it is heard.
  const roar=gain(0,suit);band('lowpass',74,.6).connect(roar)
  noise.start();pump.start()

  let effort=0,due=0,level=0,talk=0,fell=-1,plain=false,dead=false,on=false
  function ramp(param,points){
    param.cancelScheduledValues(points[0][0]);param.setValueAtTime(Math.max(0,points[0][1]),points[0][0])
    for(const [t,v] of points.slice(1))param.linearRampToValueAtTime(v,t)
  }
  // Air comes in with a swell and ends soon. It goes out at once and dies away. No two
  // breaths are quite alike.
  const drawing=[[0,0],[.06,.05],[.16,.26],[.30,.66],[.46,.93],[.60,1],[.76,.84],[.88,.42],[.95,.12],[1,0]]
  const giving=[[0,0],[.03,.18],[.08,.62],[.15,.95],[.21,1],[.33,.76],[.48,.47],[.64,.25],[.80,.10],[.92,.03],[1,0]]
  const some=()=>{seed=Math.imul(seed,48271)%2147483647;return seed/2147483647}
  function breathe(t){
    const pace=(4.7-2.4*effort)*(1+.09*some()),loud=(.017+.025*effort)*(1+.16*some())
    const a=pace*.30,b=pace*.42,c=t+a+pace*.05
    ramp(drawn.gain,drawing.map(([u,v])=>[t+a*u,loud*v]))
    ramp(given.gain,giving.map(([u,v])=>[c+b*u,loud*1.15*v]))
    into.frequency.setValueAtTime(1050,t);into.frequency.linearRampToValueAtTime(1650,t+a*.8)
    from.frequency.setValueAtTime(760,c);from.frequency.linearRampToValueAtTime(470,c+b)
    due=t+pace
  }
  return {
    // 0 in the museum, 1 outside. In the open doorway only the radio, softly.
    level(k,opening=0){
      // Outside, one moment in which nothing at all can be heard. Then the first breath.
      if((k>0)!==on){on=k>0;due=ctx.currentTime+.9;for(const g of [drawn.gain,given.gain]){g.cancelScheduledValues(ctx.currentTime);g.setTargetAtTime(0,ctx.currentTime,.03)}}
      const next=Math.max(k,opening*.3)
      if(Math.abs(next-level)<.004&&next!==0&&next!==1)return
      if(next===level)return
      level=next
      out.gain.setTargetAtTime(level,ctx.currentTime,.06)
      suit.gain.setTargetAtTime(k,ctx.currentTime,.25)
    },
    update(dt,{speed=0,air=false}={}){
      if(dead||!on||ctx.state!=='running')return
      // Lungs follow the legs slowly, and calm down more slowly still.
      const goal=clamp(speed/2.4+(air?.12:0),0,1)
      effort+=(goal-effort)*(1-Math.exp(-dt/(goal>effort?9:24)))
      if(ctx.currentTime>due-.2)breathe(Math.max(ctx.currentTime+.03,due))
    },
    // A boot comes down. The suit carries it up to the ear.
    step({impact=.4,leap=false}={}){
      if(dead||level<=0||plain||ctx.state!=='running')return
      // Two boots never come down in the same moment, and no two steps are the same. The clock
      // is already past when an order arrives, and a step that begins "now" begins with a tick.
      const now=ctx.currentTime+.025,t=leap&&now-fell<.05?now+.03+.03*some():now,k=1.2*clamp(impact,.1,1.3)**.75*(1+.12*some()),tone=1+.07*some()
      fell=now
      const o=ctx.createOscillator(),g=gain(0,suit),n=gain(0,suit),c=gain(0,suit)
      o.frequency.setValueAtTime((leap?66:78)*tone,t);o.frequency.exponentialRampToValueAtTime((leap?34:46)*tone,t+.11)
      g.gain.setValueAtTime(0,t);g.gain.linearRampToValueAtTime(.11*k,t+.007);g.gain.exponentialRampToValueAtTime(.0004,t+(leap?.30:.17))
      n.gain.setValueAtTime(0,t);n.gain.linearRampToValueAtTime(.045*k,t+.006);n.gain.exponentialRampToValueAtTime(.0003,t+.085)
      c.gain.setValueAtTime(0,t);c.gain.linearRampToValueAtTime(.045*k,t+.02);c.gain.exponentialRampToValueAtTime(.0003,t+.16)
      o.connect(g);thud.connect(n);cloth.connect(c)
      o.onended=()=>{for(const node of [o,g,n,c])node.disconnect();try{thud.disconnect(n);cloth.disconnect(c)}catch{}}
      o.start(t);o.stop(t+.32)
    },
    // How hard an engine under the floor works, from 0 to about 2.
    engine(k){if(!dead)roar.gain.setTargetAtTime(.17*clamp(k,0,2.2),ctx.currentTime,k?.35:.05)},
    // For the player of the tapes: see pickup.js. Breath makes way for a voice.
    bus:{input:voices,balance(pcm){
      // The channels were cut at very different levels. This only sets the volume, and never
      // so high that a crack on the tape goes over the top.
      let sum=0,peak=0;for(let i=0;i<pcm.length;i++){sum+=pcm[i]*pcm[i];peak=Math.max(peak,Math.abs(pcm[i]))}
      voices.gain.setTargetAtTime(Math.min(3.2,.8/Math.max(peak,.01),.085/Math.max(Math.sqrt(sum/Math.max(1,pcm.length)),.004)),ctx.currentTime,.004)
    },active(on){
      talk=on?1:0;lungs.gain.setTargetAtTime(talk?.34:1,ctx.currentTime,talk?.12:.6)
    }},
    // "The original channel without room effects" and "Silence generated footsteps".
    dry(on){plain=on;made.gain.setTargetAtTime(on?0:1,ctx.currentTime,.08)},
    get state(){return {level,effort,talk:!!talk,plain}},
    dispose(){if(dead)return;dead=true;noise.stop();pump.stop();out.disconnect()}
  }
}
