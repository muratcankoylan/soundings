import {photograph} from './finish.js'
import {passage,seconds,red} from './sentence.js'
import {trail,spread} from './trail.js'
import {lines} from './friend-lines.js'

// One sentence on a whole ring of tapes. The visitor holds the three seconds
// still and changes the witness by walking. Later the two of them walk the
// time between two printed lines that carry the same second.
const centre={x:-17.6,z:3.6},pitch=Math.PI/26,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
export const around=({x,z})=>({a:Math.atan2(centre.z-z,x-centre.x),r:Math.hypot(x-centre.x,z-centre.z)})
export const floorAt=(a,r)=>({x:centre.x+Math.cos(a)*r,z:centre.z-Math.sin(a)*r})
const dialAngle=i=>(i-red)*pitch

// Where HR1.03 carries a voice, read from its own waveform in seconds of the
// minute. Two spoken fragments sit inside the first words after the silence.
const voiced=[[24.64,27.55],[29.63,30.1],[30.37,33.09],[47.86,48.93],[51.07,53.8]]
export const speaks=t=>voiced.some(([a,b])=>Math.min(b,t+1)-Math.max(a,t)>.15)

// The way along the ring, from the visitor's own movement or, standing still,
// from where they look. Facing the drum says nothing, so the last one holds.
export function heading(me,last,previous){
  const now=around(me)
  if(last){
    const turned=wrap(now.a-around(last).a)*now.r
    if(Math.abs(turned)>.012)return Math.sign(turned)
  }
  const along=Math.cos(me.yaw-now.a)
  return Math.abs(along)>.45?Math.sign(along):previous
}

// Points along the floor to a dial, the shorter way round.
export function path(me,i,r=6.35){
  const from=around(me).a,way=wrap(dialAngle(i)-from),n=Math.max(1,Math.ceil(Math.abs(way)/.3))
  return Array.from({length:n},(_,k)=>{const p=floorAt(from+way*(k+1)/n,r);return [p.x,p.z]})
}

// One remark for each kind of witness, the first time it has been heard.
export const remarks={6:'step.twice',12:'step.buildings',32:'step.wall',36:'step.twice',38:'step.other',40:'step.hiss'}
export const dark=new Set([0,45,48,49,50,51]),busy=38

export function scene(kit){
  const {T,scene:world,friend,wings,visits,record}=kit
  const clock=wings.clock,told=new Set(),met=new Set()
  let phase='meet',time=0,here=0,since=0,ticket=0,way=1,side=-1,last=null,floor=null,spots=[],placed=-1,laid=0
  let looked=false,asked=0,invited=false,goal=null,darkness=0,resting=0
  const to=next=>{phase=next;time=0}
  const narrow=()=>kit.camera?.aspect<1
  const once=(id,options)=>{
    if(told.has(id)||!friend.say(id,options))return false
    told.add(id);since=0
    return true
  }

  // The two printed lines, cut from the page itself and never typed again.
  const cuts=[[[113,562,120,24],[388,563,470,44]],[[113,624,120,24],[388,626,470,44]]]
  function printed(k){
    const w=1024,h=440,cv=document.createElement('canvas');cv.width=w;cv.height=h
    const c=cv.getContext('2d'),image=clock.page.image
    c.fillStyle='#efe0bd';c.beginPath();c.roundRect(0,0,w,h,14);c.fill()
    c.globalCompositeOperation='multiply'
    const [[x,y,a,b],[u,v,m,n]]=cuts[k]
    c.drawImage(image,x,y,a,b,72,88,880,176)
    c.drawImage(image,u,v,m,n,62,300,900,84)
    c.globalCompositeOperation='source-over'
    c.fillStyle='#8a2c14';c.font='600 30px Menlo,Consolas,monospace';c.textAlign='center'
    c.fillText('PRINTED PAGE 377',w/2,54)
    return photograph(cv)
  }
  function lay(k,me){
    // Beside both trails, between the drum's rail and the foot of the wall.
    const at=around(friend.at),mine=around(me).r,width=narrow()?1:1.3
    const limit=8.1-width/2,out=Math.max(at.r,mine)+width/2+.2
    const fits=out<limit+.1||narrow()&&mine<6.8
    const p=floorAt(at.a+way*.06,fits?Math.min(limit,out):Math.max(5.2+width/2,Math.min(at.r,mine)-width/2-.2))
    floor.card(printed(k),{...p,yaw:Math.atan2(me.x-p.x,me.z-p.z),width,ratio:1024/440})
  }
  function drop(k,me){
    const voice=speaks(passage.step+k),at=friend.at
    const mine=spread(spots,me.x,me.z);spots.push(mine)
    // The companion leaves a smaller light ahead, where the visitor can see it.
    const theirs=spread(drop.ahead,at.x,at.z,.22);drop.ahead.push(theirs)
    floor.add([{x:mine.x,z:mine.z,size:1.06,own:true,voice,order:k},{x:theirs.x,z:theirs.z,size:.72,own:false,voice,order:k}])
  }
  drop.ahead=[]
  function sweep(){
    floor?.dispose();floor=null
    spots=[];drop.ahead=[];placed=-1;laid=0;looked=false
  }
  const carry=()=>{const p=friend.at??floorAt(0,6.3);return {x:centre.z-p.z,z:p.x+8}}
  // A few steps in front, for as long as they walk, and one lane to the side,
  // so that the two trails never cover each other. The ring curves inwards, so
  // the outer lane is the one straight ahead. A narrow frame needs that.
  const beside=r=>r<6.1||r>(narrow()?6:6.65)&&r<7.15?1:-1
  const lead=me=>{
    const {a,r}=around(me)
    return floorAt(a+way*3.1/Math.max(5.6,r),Math.max(5.6,Math.min(7.75,r+side*(narrow()?.5:.6))))
  }
  function begin(){
    if(phase==='carry'||phase==='walk')return
    ++ticket
    // Whatever it was saying or asking belongs to something else.
    friend.dismiss()
    sweep();floor=trail(world)
    friend.hold({exhibits:true,radio:true});visits.reset()
    friend.go(lead,{seconds:120})
    record('step-walk','begin')
    to('carry')
  }
  async function roll(){
    const mine=++ticket
    side=beside(around(last).r)
    to('roll')
    const ok=await clock.tape(carry)
    if(mine!==ticket)return
    if(!ok){finish();friend.say('step.broken');return}
    to('walk')
  }
  function finish(){
    ++ticket
    if(clock.stats.mode==='tape'||clock.stats.mode==='loading')clock.stop()
    clock.rest();clock.wait(false)
    friend.hold({radio:true});friend.come()
    to('meet');since=0
  }
  function invite(){
    invited=true
    friend.ask({id:'step.invite',...lines['step.invite'],
      yes(){begin();return 'step.carry'},no:()=>'step.later'})
  }
  function guideTo(i){
    goal=i
    friend.lead(path(friend.at??{x:-9.7,z:3.6},i),{seconds:80})
  }
  // Plain requests reach this room as the id of their answer.
  function requests(){
    const said=friend.walk.said
    if(said.delete('step.replay')&&phase==='meet')clock.again()
    if(said.delete('step.walk'))begin()
    if(said.delete('step.round')&&phase==='meet')guideTo(busy)
    for(const id of said)if(id.startsWith('step.find.')){
      said.delete(id)
      if(phase==='meet')guideTo(Number(id.slice(10)))
    }
  }

  function meet(dt,me){
    const c=clock.stats,seat=clock.seat,i=c.mode==='hold'?c.index:-1
    if(i!==here){
      here=i;meet.heard=0
      // What was said about the last dial is not true of this one.
      friend.unsay('step.crowd','step.side',...Object.values(remarks))
    }
    if(i>=0&&c.voices.length)meet.heard+=dt
    if(i>=0&&(meet.heard>1.7||c.passes>0))met.add(i)
    if(goal!==null&&seat&&Math.abs(wrap(around(me).a-dialAngle(goal)))<pitch*1.6){
      const there=goal
      goal=null;friend.come()
      if(there===red&&asked&&!invited)meet.look=1.2
    }
    if(meet.look>0&&(meet.look-=dt)<=0)return invite()
    // Everything below is said in a pause, one line at a time.
    if(friend.speaking||friend.asking||kit.escort?.moving||kit.escort?.talking||since<2.2)return
    const nearRed=seat&&Math.abs(wrap(around(me).a))<pitch*2.2
    if(c.mode==='all'&&c.passes>0&&!met.size){
      if(once('step.crowd',{hold:10}))friend.go(p=>floorAt(around(p).a+pitch*.9,5.95),{seconds:16,leave:p=>around(p).r<6.7})
      return
    }
    if(c.mode==='hold'&&c.passes>0){
      if(met.size===1){
        if(once('step.side',{hold:9}))friend.go(p=>floorAt(around(p).a+pitch*2.3,6.05),{seconds:9})
        return
      }
      const id=remarks[i]
      if(id&&since>5&&once(id,{hold:6.5}))return
    }
    darkness=seat&&dark.has(seat.index)&&me.still>.3?darkness+dt:0
    if(darkness>.7&&once('step.dark',{hold:6}))return
    if(c.playing&&c.passes<1||me.still<.6)return
    // Somebody who has been out there has stood close to where this was said.
    const trip=friend.walk.trip,there=trip?.hour('step')?'step.there.hour':trip?.left('Shadow')?'step.there':null
    if(there&&met.size>1&&since>5&&trip.untold('step')&&once(there,{hold:7}))return
    // Three dials that agree are enough to know the game. Now the one that
    // does not, a good few metres round.
    if(met.size>=3&&!met.has(busy)&&since>4&&once('step.further',{hold:7}))return guideTo(busy)
    if(invited||!told.has('step.further')&&!met.has(busy))return
    if(nearRed&&since>(met.has(busy)?4:18))return invite()
    if(met.has(busy)&&!asked&&since>(told.has('step.dark')?5:14)){
      asked=1
      friend.ask({id:'step.back',...lines['step.back'],yes(){guideTo(red);return 'step.follow'},no:()=>'step.later'})
    }
  }

  function walk(me){
    const c=clock.stats,t=clock.seconds()
    if(c.mode!=='tape'&&c.mode!=='after')return finish()
    if(t!==null){
      if(!laid&&t>passage.step-.5){lay(0,me);laid=1}
      const k=Math.min(seconds,Math.floor(t-passage.step))
      while(placed<k)drop(++placed,me)
      if(laid===1&&t>=passage.back){
        lay(1,me);laid=2
        // The walk ends where the voice comes back.
        const at={...friend.at}
        friend.go(at,{seconds:90,leave:p=>Math.hypot(p.x-at.x,p.z-at.z)>9})
      }
    }
    if(c.mode==='after')to('look')
  }
  function look(me){
    const back=Math.cos(me.yaw-around(me).a)*way<-.35
    if(time>.9&&!told.has('look')){told.add('look');friend.say('step.look',{hold:6.5});floor.run()}
    if(back&&!looked){looked=true;floor.run()}
    if(time>(looked?6.2:9)&&!told.has('touch')){told.add('touch');friend.say('step.touch',{hold:6});floor.run()}
    if(time>16&&!told.has('both')){told.add('both');friend.say('step.both',{hold:7})}
    if(time>25||time>17&&!friend.speaking){for(const id of ['look','touch','both'])told.delete(id);record('step-walk','end');finish()}
  }

  return {rooms:['The First Step'],
    enter(again){
      since=again?0:9;here=-1;goal=null;darkness=0;last=null
      to('meet')
      friend.hold({radio:true})
      if(again)friend.say('step.again',{after:2.5})
    },
    leave(){
      ++ticket
      if(phase!=='meet')clock.stop()
      clock.rest();clock.wait(false)
      friend.hold(null)
      sweep();to('meet');goal=null
      for(const id of ['look','touch','both'])told.delete(id)
    },
    doubt:()=>phase==='look'&&told.has('both')?1:0,
    update(dt,me){
      time+=dt;since+=friend.speaking?0:dt
      way=heading(me,last,way);last={x:me.x,z:me.z}
      const c=clock.stats
      // The next time round waits for a line that is still up.
      clock.wait(friend.speaking&&!friend.asking||!!friend.voicing)
      // A tape that has said its three rounds leaves the air to the radio.
      resting=c.playing||phase!=='meet'?0:resting+dt
      const radio=resting<14
      if(phase==='meet'&&!!friend.claim.radio!==radio)friend.hold(radio?{radio}:null)
      requests()
      floor?.update(dt,kit.reduced());floor?.face(me)
      if(phase!=='meet'&&kit.escort?.moving)return finish()
      if(phase==='meet')meet(dt,me)
      else if(phase==='carry'){
        // Start once the visitor looks the way we are going, or soon anyway.
        if(time>2.4&&!friend.speaking&&(Math.cos(me.yaw-around(me).a)*way>.3||time>8))void roll()
      }else if(phase==='walk')walk(me)
      else if(phase==='look')look(me)
    },
    idle:()=>clock.stats.mode==='hold'&&clock.stats.resting&&met.size>1&&!told.has('step.lean')?(told.add('step.lean'),'step.lean'):null,
    hint:()=>lines[phase==='meet'?'step.hint.near':'step.hint.walk'].text,
    snapshot:()=>({phase,time,met:[...met],way,lights:floor?.count??0,cards:laid,goal,invited,since})
  }
}
