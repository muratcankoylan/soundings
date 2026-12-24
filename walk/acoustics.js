// Acoustic model of the built installation. No asset loading and no ownership
// of the visitor's AudioContext, decoded buffers or recording clocks.
import {away,placed} from './programme.js'
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x))
const C=343
// Two notes, how long they last, where the brightness of the contact ends, and how much
// of it there is.
const modes={
  wood:[131,248,.11,1500,1.5],stone:[112,660,.075,2800,1.6],metal:null,fabric:[88,127,.051,620,3.2]
}
function vector(p){
  const a=[p?.x??p?.[0],p?.y??p?.[1],p?.z??p?.[2]]
  if(!a.every(Number.isFinite))throw RangeError('Expected a finite point in metres')
  return a
}
function gate(axis,plane,lo,hi){
  const end=v=>axis===0?[plane,0,v]:[v,0,plane]
  return {axis,plane,lo,hi,ends:[end(lo),end(hi)]}
}
// Cut faces of the two-stage aperture and the two side openings. All paths
// follow this connected room plan. A jamb can bend a ray, a wall cannot.
const rear=gate(2,-8,-1.46,1.46),front=gate(2,-6.65,-1.46,1.46)
const west=gate(0,-8,2,5.2),east=gate(0,8,2,5.2)
function apertures([x,,z]){
  if(z< -8)return [rear,front]
  if(z< -6.65)return [front]
  if(x< -8)return [west]
  if(x>8)return [east]
  return []
}
function visible(a,b,gates,lo,hi){
  let prev=0
  for(let i=lo;i<hi;i++){
    const {axis,plane,lo:min,hi:max}=gates[i],across=2-axis
    const denom=b[axis]-a[axis]
    if(!denom)return false
    const t=(plane-a[axis])/denom
    const x=a[across]+t*(b[across]-a[across])
    if(t<prev-1e-9||t>1+1e-9||x<min-1e-9||x>max+1e-9)return false
    prev=t
  }
  return true
}
const flat=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2])
function path(ear,point){
  const a=apertures(ear),b=apertures(point)
  while(a.length&&a.at(-1)===b.at(-1)){a.pop();b.pop()}
  const gates=a.concat(b.reverse())
  if(!gates.length||visible(ear,point,gates,0,gates.length))return [flat(ear,point),point,0]
  // A taut string through ordered slits only bends at their endpoints.
  // Relax eight or fewer vertices. No separate graph or ray field is stored.
  const reached=[{at:ear,cost:0,gate:-1,bends:0}]
  for(let i=0;i<=gates.length;i++){
    for(const v of i<gates.length?gates[i].ends:[point]){
      let best=Infinity,prior
      for(const p of reached){
        if(p.gate===i||!visible(p.at,v,gates,p.gate+1,i))continue
        const k=p.cost+flat(p.at,v)
        if(k<best){best=k;prior=p}
      }
      if(i===gates.length)return [best,prior.first||v,prior.bends]
      reached.push({at:v,cost:best,first:prior.first||v,gate:i,bends:prior.bends+1})
    }
  }
}
const projector=[-4.35,1.36,.15]
const cabinets=[
  [[-4.68,0,-.35],[-4.02,1.74,.65]],
  [[1.58,0,.805],[3.14,.924,1.915]],
  [[3.625,0,-2.42],[6.315,.924,-1.26]],
  [[-5.59,0,-4.27],[-3.15,.924,-3.17]]
]
function obstruction(a,b,box){
  let lo=0,hi=1
  for(let i=0;i<3;i++){
    const d=b[i]-a[i]
    if(!d){if(a[i]<=box[0][i]||a[i]>=box[1][i])return 0;continue}
    const l=(box[0][i]-a[i])/d,h=(box[1][i]-a[i])/d
    lo=Math.max(lo,Math.min(l,h));hi=Math.min(hi,Math.max(l,h))
    if(lo>=hi)return 0
  }
  // The apparatus must not absorb a motor mounted inside itself.
  if(!lo||hi===1)return 0
  const mid=(lo+hi)*.5
  let inside=Infinity
  for(let i=0;i<3;i++){
    const v=a[i]+mid*(b[i]-a[i])
    inside=Math.min(inside,v-box[0][i],box[1][i]-v)
  }
  return clamp(inside/.12,0,1)
}
// How large the place around the listener is. Shadow is one. The room sends change
// inside the passage. The opening edge itself never selects an abrupt new impulse or
// a new delay.
function around(ear){
  const entry=clamp((-6.35-ear[2])/1.95,0,1)
  const side=clamp((Math.abs(ear[0])-7)/2,0,1)*(ear[0]<0?.42:-.2)
  return (1-entry)*(1+side)+entry*.52
}
function route(ear,point,right,forward,boxes){
  const [length,first,bends]=path(ear,point),dy=point[1]-ear[1]
  const distance=Math.hypot(length,dy),straight=Math.hypot(flat(ear,point),dy)
  const excess=Math.max(0,distance-straight)
  const blocked=boxes.reduce((max,b)=>Math.max(max,obstruction(ear,point,b)),0)
  // The path is geometric. Spectral loss is a tunable surrogate for
  // diffraction, with no claim of phase or wave-field reconstruction.
  const transmission=(1-.64*blocked)/(1+1.3*excess)
  const d=flat(ear,first),k=bends?clamp(d/1.2,0,1):1
  function projection(axis){
    const head=(first[0]-ear[0])*axis[0]+ (first[2]-ear[2])*axis[2]
    const direct=(point[0]-ear[0])*axis[0]+ (point[2]-ear[2])*axis[2]
    return clamp(k*head/Math.max(.25,d)+(1-k)*direct/Math.max(.25,flat(ear,point)),-1,1)
  }
  const aim=(projection(forward)+1)*.5
  // Never in one ear alone. With headphones on that is a voice inside the head.
  const pan=.72*projection(right)*Math.min(1,length/.65)
  const gain=(.23+.77*transmission)*(.7+.3*aim)/(1+.154*Math.max(0,distance-1))
  const cutoff=880+15400*transmission*(.42+.58*aim)/(1+.038*distance)
  const room=around(ear),ceiling=6.2+(room-1)*3
  return {distance,straight,excess,bends,blocked,transmission,pan,aim,gain,cutoff,
    delay:distance/C,floor:Math.hypot(length,ear[1]+point[1])/C,
    roof:Math.hypot(length,2*ceiling-ear[1]-point[1])/C,
    wet:room*(.07+.14*distance/(distance+5)),room}
}
export function trace(ear,point,yaw=0,boxes=cabinets){
  if(!Number.isFinite(yaw))throw RangeError('Expected yaw in radians')
  return route(vector(ear),vector(point),[Math.cos(yaw),0,-Math.sin(yaw)],
    [-Math.sin(yaw),0,-Math.cos(yaw)],boxes)
}
function rank(voices){
  let peak=0,drySum=0
  for(const v of voices){
    v.score=v.on?v.level*v.path.gain*2**v.priority:0
    drySum+=v.on?v.dryLevel:0
  }
  for(const v of voices){
    let other=0
    for(const b of voices)if(b!==v)other+=b.score*(1-.28*Math.abs(b.path.pan-v.path.pan))
    v.focus=.16+.84*v.score/(v.score+.8*other+1e-8)
    v.amplitude=v.on?v.level*v.path.gain*v.focus:0
    peak+=v.amplitude
  }
  for(const v of voices){
    v.amplitude/=(Math.max(1,peak/.82))
    v.clean=v.on?v.dryLevel/Math.max(1,drySum):0
  }
}
function noise(key){
  let x=key
  return ()=>{x^=x<<13;x^=x>>>17;x^=x<<5;return (x>>>0)/2147483648-1}
}
// Noise whose end runs into its beginning. The filter has heard the end before it writes the
// beginning, so a loop has no seam and no gap that an ear could count.
function endless(size,random,step){
  const out=new Float32Array(size)
  for(let i=0;i<size;i++)out[i]=random()
  for(let i=size-4000;i<size;i++)step(out[i])
  for(let i=0;i<size;i++)out[i]=step(out[i])
  return out
}
// One pole of a low-pass filter.
function pole(hz,rate){
  const k=1-Math.exp(-2*Math.PI*hz/rate)
  let y=0
  return x=>y+=k*(x-y)
}
function generated(ctx,seconds,channels,fn,rate=ctx.sampleRate){
  const b=ctx.createBuffer(channels,Math.round(rate*seconds),rate)
  for(let c=0;c<channels;c++){
    const out=b.getChannelData(c)
    for(let i=0;i<out.length;i++)out[i]=fn(i/rate,c)
  }
  return b
}
function impulse(ctx){
  const random=noise(3417)
  // Fixed stereo response after the explicitly modelled first two returns.
  // Normalize the L2 energy per ear so level survives a sample rate change.
  const ir=generated(ctx,.91,2,t=>t<.036?0:random()*Math.exp(-7.2*(t-.036)/.83))
  for(let c=0;c<2;c++){
    const v=ir.getChannelData(c)
    const norm=Math.sqrt(v.reduce((n,x)=>n+x*x,0))
    for(let j=0;j<v.length;j++)v[j]/=norm
  }
  return ir
}
const sin=(hz,t)=>Math.sin(2*Math.PI*hz*t)
// Synthetic heel loading a metal plate, followed by weight on the forefoot.
// Decay factors and filter poles follow the device rate.
function metal(ctx,side,take){
  const random=noise(28913+side+613*take),rate=ctx.sampleRate
  const pole=hz=>1-Math.exp(-2*Math.PI*hz/rate)
  const edge=pole(810),mid=pole(300),low=pole(75)
  const a=Math.exp(-41/rate),b=Math.exp(-32/rate),c=Math.exp(-88/rate)
  const pulse=u=>Math.abs(u)>5?0:(1-u*u)*Math.exp(-.5*u*u)
  const roll=.091+.004*side+unlike[take]
  const clip=ctx.createBuffer(1,Math.round(rate*.31),rate),out=clip.getChannelData(0)
  let grit=0,sole=0,load=0,heelDecay=1,toeDecay=1,ring=.073
  for(let i=0;i<out.length;i++){
    const t=i/rate
    grit+=edge*(random()-grit)
    sole+=mid*(grit-sole)
    load+=low*(sole-load)
    const friction=.30*(grit-sole)+1.55*(sole-load)
    const heel=.46*pulse((t-.009)/.00245)
    const plate=ring*sin(317+side*8,t)
    const press=friction*Math.min(1,t/.007)*heelDecay
    const toe=.27*pulse((t-roll-.013)/.0032)+.65*friction*clamp((t-roll)/.012,0,1)*toeDecay
    out[i]=(heel+plate+press+toe)*Math.min(1,t/.003)
    ring*=c;heelDecay*=a
    if(t>=roll)toeDecay*=b
  }
  return clip
}
// Three takes of every foot. Steps are the sound that comes back most often in this museum, and
// between heel and toe nobody is a machine.
const unlike=[0,-.007,.008]
function contact(ctx,material,side,take){
  if(material==='metal')return metal(ctx,side,take)
  const [low,high,decay,bright,much]=modes[material],random=noise(75031+low+side+613*take)
  const step=side<0?.976:1.019,one=pole(bright,ctx.sampleRate),two=pole(bright*1.6,ctx.sampleRate)
  return generated(ctx,.31,1,t=>{
    const toe=Math.max(0,t-.071-unlike[take])
    // A sole is soft. White noise here sounded like a sheet of paper.
    const n=much*two(one(random()))
    const strike=(.48*sin(low*step,t)+.12*sin(high*step,t)+.55*n)*Math.exp(-t*4/decay)
    const scrape=.50*n*toe*85*Math.exp(-toe*61)
    return (strike+scrape)*Math.min(1,t/.002)
  })
}
// An exhibit projector. A claw pulls the film on 24 times a second, a second pin follows,
// and a small motor blows air. No frame sounds quite like the one before it.
function mechanism(ctx){
  const random=noise(2011),rate=24000,frames=84,size=rate*frames/24
  const b=ctx.createBuffer(1,size,rate),out=b.getChannelData(0)
  const soft=pole(620,rate),low=pole(130,rate),wind=endless(size,random,x=>{const y=soft(x);return y-low(y)})
  for(let i=0;i<size;i++){
    const t=i/rate
    out[i]=.24*wind[i]*(1+.18*sin(4/7,t))+.020*sin(96,t)+.008*sin(192,t)+.010*sin(48,t)
  }
  // Four notes of a small metal frame, and the film that rubs in it.
  const die=(last,f=()=>1)=>Float32Array.from({length:Math.round(rate*.04)},(_,i)=>f(i/rate)*Math.exp(-i/rate/last)*Math.min(1,i/rate/.0009))
  const claw=[[430,.0085],[790,.0052],[1430,.0030],[2700,.0016]].map(([hz,last])=>die(last,t=>sin(hz,t))),rub=die(.0045)
  const dull=pole(5200,rate)
  function blow(t,much){
    const at=Math.round(t*rate),[a,b,c,d]=[.17,.21,.18,.11].map(v=>v*much*(1+.35*random()))
    for(let i=0;i<rub.length;i++)
      out[(at+i)%size]+=a*claw[0][i]+b*claw[1][i]+c*claw[2][i]+d*claw[3][i]+.30*much*rub[i]*dull(random())
  }
  for(let f=0;f<frames;f++){
    blow(f/24+.0004*(1+random()),.9+.1*random())
    blow((f+.40)/24+.0006*(1+random()),.34+.08*random())
  }
  return b
}
// What a room does when nobody speaks: a little air in the ducts, far away. Without it the
// pauses between the recordings are as empty as the Moon, and the Moon has nothing to take away.
// Eight thousand samples a second are plenty, nothing in it is higher than a voice.
function air(ctx){
  const rate=8000,size=rate*11,b=ctx.createBuffer(2,size,rate)
  const one=pole(210,rate),two=pole(560,rate),slow=pole(45,rate),x=endless(size,noise(4099),x=>{const y=two(one(x));return y-slow(y)})
  // A part of it stands in the middle. Each ear hears the rest at another time of the loop.
  for(let c=0;c<2;c++){const out=b.getChannelData(c),late=rate*(3+c*4);for(let i=0;i<size;i++)out[i]=.6*x[i]+.8*x[(i+late)%size]}
  return b
}
// Loose photographic paper. Short creases over a little moving air, or the
// quicker ticking of a sheet that cannot hold still. Both are generated.
const LAP=.06
function paper(ctx,nervous){
  // Paper is duller than noise, which sounds like a television without a station. Half the
  // samples a second are enough for it, and an ear learns six seconds less easily than three.
  // Of many beginnings these two have no hole and no heap that anybody could wait for.
  const random=noise(nervous?47089:6767),rate=24000,seconds=nervous?3.4:5.8,soft=pole(3800,rate)
  const low=1-Math.exp(-2*Math.PI*(nervous?2100:1500)/rate),decay=Math.exp(-1/((nervous?.0035:.009)*rate))
  let slow=0,crease=0
  const b=generated(ctx,seconds+LAP,2,t=>{
    const n=random()
    slow+=low*(n-slow)
    const beat=nervous?13*(1+.18*Math.sin(5.1*t)):62
    if((random()+1)*.5<beat/rate)crease=Math.min(1,crease+.35+.65*Math.abs(random()))
    crease*=decay
    return soft((n-slow)*(crease+(nervous?0:.045)))
  },rate)
  // What follows the last sample is laid over the first ones. The leaves never hold still.
  for(let c=0;c<2;c++){
    const x=b.getChannelData(c),m=Math.round(rate*LAP),n=x.length-m
    for(let i=0;i<m;i++)x[i]=x[i]*Math.sqrt(i/m)+x[n+i]*Math.sqrt(1-i/m)
  }
  return b
}
function gain(ctx,value=0){
  const n=ctx.createGain();n.gain.value=value;return n
}
function controlled(ctx){
  const last=new WeakMap()
  return function set(param,value,tau=.022,instant=false){
    if(!Number.isFinite(value))throw RangeError('Unsafe audio parameter')
    if(instant){param.setValueAtTime(value,ctx.currentTime)}
    else if(Math.abs(value-(last.get(param)??Infinity))>1e-6)param.setTargetAtTime(value,ctx.currentTime,tau)
    last.set(param,value)
  }
}
function channel(ctx,dry,bus,late,set,separateOriginal=false){
  const input=gain(ctx,1),clean=gain(ctx),filter=ctx.createBiquadFilter()
  filter.type='lowpass';filter.Q.value=-3
  if(!separateOriginal)input.connect(clean)
  clean.connect(dry);input.connect(filter)
  const send=gain(ctx)
  const taps=Array.from({length:3},()=>{
    const wait=ctx.createDelay(.5),pan=ctx.createStereoPanner(),level=gain(ctx)
    filter.connect(wait);wait.connect(pan);pan.connect(level);level.connect(bus)
    return {wait,pan,level}
  })
  taps[0].level.connect(send);send.connect(late)
  function apply(p,amount,direct,initial){
    set(clean.gain,direct,.014)
    set(filter.frequency,Math.min(p.cutoff,ctx.sampleRate*.46),.032,initial)
    set(send.gain,p.wet,.05,initial)
    const delays=[p.delay,p.floor,p.roof]
    const power=[amount,amount*.115,amount*.071*p.room]
    const pans=[p.pan,p.pan*.76,p.pan*.44]
    for(let i=0;i<3;i++){
      const {wait,pan,level}=taps[i]
      set(wait.delayTime,Math.min(.49,delays[i]),.05,initial)
      set(pan.pan,pans[i],.025,initial)
      set(level.gain,power[i],.017)
    }
  }
  function dispose(){
    for(const n of [input,clean,filter,send])n.disconnect()
    for(const {wait,pan,level} of taps)for(const n of [wait,pan,level])n.disconnect()
  }
  return {input,original:separateOriginal?clean:null,apply,dispose}
}
export function acoustics(ctx,{destination=ctx.destination,boxes=cabinets,motorPoint=projector}={}){
  const set=controlled(ctx)
  const voices=[],steps=new Set(),contacts=new Map()
  const stage=gain(ctx,1),dry=gain(ctx),ambient=gain(ctx,1),exhibits=gain(ctx,1)
  // Attenuate active footfalls too. The projector and source channels
  // keep their own levels while the receiver carries an answer.
  const feet=gain(ctx,1),stride=noise(33804)
  feet.connect(ambient)
  const echo=ctx.createConvolver()
  echo.normalize=false;echo.buffer=impulse(ctx)
  const damp=ctx.createBiquadFilter()
  damp.type='lowpass';damp.frequency.value=4300
  // Stop delayed copies of the outgoing recording too. Keep the projector,
  // paper and footsteps on a separate path.
  echo.connect(damp);damp.connect(exhibits);exhibits.connect(stage)
  // The recordings themselves, without their echo. Whether one can be heard is measured
  // here and not guessed from the state of every player.
  const tapes=gain(ctx,1)
  tapes.connect(exhibits)
  // Everything this museum can be heard through passes one door. There is no air
  // on the other side of the photograph that opens.
  const door=gain(ctx,1)
  door.connect(destination)
  ambient.connect(stage);stage.connect(door);dry.connect(door)
  // The First Step places its own recorders. It leaves here, so a spoken guide
  // can lower it like every other exhibit.
  const ring=gain(ctx,1)
  ring.connect(door)
  const shaft=channel(ctx,dry,ambient,ambient,set)
  // Synthetic exhibit sound. This branch feeds only the machinery
  // bus, never the historical source, questions, or original-only mix.
  const pinch=channel(ctx,dry,ambient,ambient,set)
  const transportPoint=[2.36,1.25,1.62]
  let rolling=false,roller=null
  function capstan(on){
    if(dead||rolling===on)return
    if(on&&!roller){
      // Tape over a head and two reels that turn, on a quiet motor.
      const rate=16000,one=pole(900,rate),two=pole(1900,rate),rub=endless(rate*4,noise(1969),x=>two(one(x)))
      roller=ctx.createBufferSource()
      roller.buffer=ctx.createBuffer(1,rate*4,rate)
      roller.buffer.getChannelData(0).set(rub.map((v,i)=>{
        const t=i/rate
        return (1+.13*sin(3,t))*(.075*sin(60,t)+.05*sin(120,t)+.022*sin(241,t))+(.75+.25*sin(.75,t))*.62*v
      }))
      roller.loop=true;roller.connect(pinch.input);roller.start()
    }
    rolling=on
    updateAll(true)
  }
  // Moving prints are heard from everywhere around the visitor.
  let leaves=null
  function paperwork(sound,nerves){
    if(dead||!leaves&&sound<.004&&nerves<.004)return
    leaves??=[false,true].map(nervous=>{
      const source=ctx.createBufferSource(),level=gain(ctx)
      source.buffer=paper(ctx,nervous);source.loop=true;source.loopEnd=source.buffer.duration-LAP
      source.connect(level);level.connect(ambient);source.start()
      return {source,level}
    })
    // All 1,360 at once stay a little above a footstep, one trembling print well below it.
    set(leaves[0].level.gain,.13*Math.min(1,sound)**.8,.06)
    set(leaves[1].level.gain,.28*Math.min(1,nerves)**.6,.03)
  }
  const motorPosition=vector(motorPoint)
  let running=false,env=true,guided=false,clean=false,dead=false,spinner=null,breeze=null,footfalls=0
  function roomTone(){
    if(!dead)set(ambient.gain,env?(guided?.24:1):0,.014,ctx.currentTime===0)
  }
  let ear=[0,1.64,5],right=[1,0,0],forward=[0,0,-1]
  let last=-Infinity
  function updateAll(force=false){
    if(dead||(!force&&ctx.currentTime-last<1/60))return
    last=ctx.currentTime
    for(const v of voices)if(v.on||!v.path)v.path=route(ear,v.point,right,forward,boxes)
    rank(voices)
    // The air of a hall is deeper than the air of a passage.
    if(breeze)set(breeze.src.playbackRate,1/Math.sqrt(around(ear)),.4)
    const replying=voices.some(v=>v.on&&v.priority===2)
    set(feet.gain,replying?.3:1,replying?.009:.14)
    for(const v of voices)if(v.on||v.changed){
      v.node.apply(v.path,v.amplitude,v.clean,v.initial)
      v.changed=false;v.initial=false
    }
    if(roller){
      const p=route(ear,transportPoint,right,forward,boxes)
      pinch.apply({...p,wet:0},rolling?.032*p.gain:0,0,false)
    }
    if(mouth?.on){
      const p=route(ear,mouth.point,right,forward,boxes)
      // It may walk ahead, and is still understood. Nobody asks a friend to repeat every sentence.
      mouth.node.apply({...p,wet:p.wet*.7,cutoff:Math.max(p.cutoff,7000)},mouth.loud*clamp(p.gain,.62,1),0,mouth.initial)
      mouth.initial=false
    }
    if(spinner){
      const p=route(ear,motorPosition,right,forward,boxes)
      shaft.apply({...p,wet:0},running?.09*p.gain:0,0,spinner.initial)
      spinner.initial=false
    }
  }
  function update(camera){
    if(dead)return
    if(!breeze){
      breeze={src:ctx.createBufferSource(),level:gain(ctx,.015)}
      breeze.src.buffer=air(ctx);breeze.src.loop=true;breeze.src.start()
      breeze.src.connect(breeze.level);breeze.level.connect(ambient)
    }
    if(camera.parent&&camera.updateWorldMatrix){
      camera.updateWorldMatrix(true,false)
      const m=camera.matrixWorld.elements
      ear=[m[12],m[13],m[14]];right=[m[0],m[1],m[2]];forward=[-m[8],-m[9],-m[10]]
    }else{
      const {x,y,z,w}=camera.quaternion
      ear=vector(camera.position)
      right=[1-2*(y*y+z*z),2*(x*y+w*z),2*(x*z-w*y)]
      forward=[-2*(x*z+w*y),-2*(y*z-w*x),2*(x*x+y*y)-1]
    }
    updateAll()
  }
  // A separate original feeds the dry mix at unity before any room-only gain.
  function source({id,point,level=.75,priority=1,separateOriginal=false}){
    if(dead||voices.length>=8||typeof id!=='string'||!id.length||voices.some(v=>v.id===id))
      throw Error('Cannot allocate voice')
    if(!(Number.isFinite(level)&&level>=0&&level<=1&&Number.isFinite(priority)&&priority>=0&&priority<=2))
      throw RangeError('Bad source level or priority')
    // Without the room there is no distance to make up for.
    const v={id,point:vector(point),level,dryLevel:separateOriginal?1:level/away,priority,on:false,
      node:channel(ctx,dry,tapes,echo,set,separateOriginal),initial:true}
    voices.push(v);updateAll(true)
    let released=false,left=-1
    return {input:v.node.input,original:v.node.original,
      // The archive cut its channels at very different levels. A player that hands over a
      // whole cut gets it as loud as every other one. Only the level changes. Without a cut
      // the tape is as loud as the archive has it.
      balance(pcm){if(!dead&&!released)v.node.input.gain.setTargetAtTime(pcm?placed(pcm):1,ctx.currentTime,.002)},
      active(flag){
        if(dead||released||v.on===!!flag)return
        // The last word of one tape is still fading here when the next begins. A place that
        // changed at once would tear its wave. So the first moment of a neighbour glides over.
        v.on=!!flag;v.changed=true;v.initial=v.on&&(left<0||ctx.currentTime>left+.08);updateAll(true)
        if(!flag)left=ctx.currentTime
      },
      move(p){
        if(dead||released)return
        v.point=vector(p)
        if(!v.on)v.path=null
        updateAll(true)
      },
      dispose(){
        if(released||dead)return
        released=true
        voices.splice(voices.indexOf(v),1)
        v.node.dispose()
        updateAll(true)
      }}
  }
  // The companion's voice comes from its lamp. It has a path of its own to the door, so
  // that it takes no place from a recording and is no part of the original channel.
  let mouth=null
  function speech(loud=1){
    if(dead)return null
    if(!mouth){
      const out=gain(ctx,1),meter=ctx.createAnalyser(),samples=new Float32Array(1024)
      meter.fftSize=1024
      out.connect(door)
      mouth={out,meter,samples,on:false,initial:true,point:[0,1.2,0],loud,node:channel(ctx,dry,out,echo,set)}
      mouth.node.input.connect(meter)
    }
    const v=mouth
    return {input:v.node.input,
      active(flag){if(!dead&&v.on!==!!flag){v.on=!!flag;v.initial=v.on;if(v.on)updateAll(true)}},
      move(p){if(!dead)v.point=vector(p)},
      get level(){v.meter.getFloatTimeDomainData(v.samples);return Math.sqrt(v.samples.reduce((n,x)=>n+x*x,0)/v.samples.length)}}
  }
  // How loud the recordings are at the ear at this moment, wherever they come from.
  let meter=null,samples=null
  function ears(){
    if(!meter){
      meter=ctx.createAnalyser();meter.fftSize=2048;samples=new Float32Array(2048)
      tapes.connect(meter);ring.connect(meter)
    }
    return meter
  }
  function recordings(){
    if(dead)return 0
    ears().getFloatTimeDomainData(samples)
    let power=0
    for(const x of samples)power+=x*x
    return Math.sqrt(power/samples.length)
  }
  function motor(on){
    if(dead||running===!!on)return
    running=!!on
    if(running&&!spinner){
      const src=ctx.createBufferSource()
      src.buffer=mechanism(ctx);src.loop=true;src.connect(shaft.input)
      spinner={src,initial:true};src.start()
    }
    updateAll(true)
  }
  // The companion walks on the same floor. Place its footfall where its lamp is.
  function step(position,speed,side,material='wood',yaw=null){
    if(dead||!env||clean||steps.size>=(yaw===null?4:6))return
    const beside=yaw===null?null:trace(ear,position,yaw)
    vector(position)
    if(!Object.hasOwn(modes,material)||!Number.isFinite(speed)||![-1,1].includes(side))throw Error('Foot contact')
    const take=footfalls++%unlike.length,key=material+side+take
    if(!contacts.has(key))contacts.set(key,contact(ctx,material,side,take))
    const src=ctx.createBufferSource(),pan=ctx.createStereoPanner(),level=gain(ctx,.23*(1+.14*stride())*clamp(speed/1.55,.18,1.35)*(beside?.62*Math.min(1,beside.gain):1))
    pan.pan.value=beside?beside.pan:.23*side
    src.buffer=contacts.get(key)
    // Nobody puts the same foot down twice.
    src.playbackRate.value=(beside?.9:1)+.062*stride()
    src.connect(pan);pan.connect(level);level.connect(feet)
    src.onended=()=>{steps.delete(src);src.disconnect();pan.disconnect();level.disconnect()}
    // Two feet that come down in the same moment are one person. The companion's falls a little later.
    steps.add(src);src.start(beside?ctx.currentTime+.1+.045*stride():0)
  }
  function snapshot(){
    return {dry:clean,generated:env&&!clean,motor:running&&env&&!clean,capstan:rolling&&env&&!clean,steps:steps.size,
      ear:[...ear],voices:voices.map(v=>({id:v.id,point:[...v.point],on:v.on,
        gain:clean?v.clean:v.amplitude,focus:v.focus,path:{...v.path}}))}
  }
  function dispose(){
    if(dead)return
    dead=true
    if(spinner){spinner.src.stop();spinner.src.disconnect()}
    if(breeze){breeze.src.stop();breeze.src.disconnect();breeze.level.disconnect()}
    for(const src of steps)src.stop()
    for(const v of voices)v.node.dispose()
    if(roller){roller.stop();roller.disconnect()}
    if(leaves)for(const {source,level} of leaves){source.stop();source.disconnect();level.disconnect()}
    if(mouth){mouth.node.dispose();mouth.out.disconnect();mouth.meter.disconnect()}
    meter?.disconnect()
    pinch.dispose()
    shaft.dispose()
    for(const n of [feet,ambient,dry,stage,echo,damp,tapes,exhibits,ring,door])n.disconnect()
    voices.length=0;steps.clear();contacts.clear()
  }
  return {source,ring,speech,recordings,get ears(){return ears()},update,motor,capstan,step,paper:paperwork,snapshot,dispose,
    dry(flag){if(!dead){clean=!!flag;set(stage.gain,clean?0:1,.014,ctx.currentTime===0);set(dry.gain,clean&&!guided?1:0,.014,ctx.currentTime===0)}},
    guide(flag){
      if(dead)return
      // true gives the guide the whole room. A number keeps the exhibits
      // audible underneath a spoken sentence.
      guided=flag===true
      const level=typeof flag==='number'?clamp(flag,0,1):guided?0:1
      set(exhibits.gain,level,level?.09:.006)
      set(ring.gain,level,level?.09:.006)
      set(dry.gain,clean&&!guided?1:0,.006)
      roomTone()
    },
    // 1 is the museum as it is, 0 is a vacuum.
    world(level){if(!dead)set(door.gain,clamp(level,0,1),.09)},
    environment(flag){env=!!flag;roomTone()}}
}
