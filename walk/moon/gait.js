// Walking at one sixth of your weight and all of your mass. Every pace is a
// short flight. Starting and stopping take two or three of them, because the
// boots can only push as hard as you press on the ground.
import {GRAVITY,clamp} from './frame.js'

export const EYE=1.64
const grip=.92,contact=.13
const rates={walk:1.18,hurry:2.35,crouch:.5,slow:.42},SLIDE=1.1

// height(x,z) is the ground. block(x,z,last) returns the nearest free point.
export function createGait({height,block=(x,z)=>[x,z],step,land}={}){
  const s={
    x:0,y:0,z:0,vx:0,vy:0,vz:0,air:false,leap:false,lift:0,speed:0,
    // Eye height above the boots, tilt, and phase of the stride from 0 to 1.
    eye:EYE,roll:0,stride:0,side:1,bend:0,hold:0
  }
  let rest=0,dip=0,sink=0,sinkRate=0,pressed=false,flown=0
  // Whoever walks in keeps the speed they came with.
  function place(x,z,{y,vx=0,vz=0}={}){
    Object.assign(s,{x,z,y:y??height(x,z),vx,vy:0,vz,air:false,leap:false,lift:0,speed:0,eye:EYE,roll:0,bend:0,hold:0})
    rest=dip=sink=flown=sinkRate=0;pressed=false
    return s
  }
  function touch(kind,impact,yaw){
    const across=kind==='leap'?[-1,1]:[s.side]
    for(const side of across){
      // Boots land beside the line of travel, about a hand apart.
      const c=Math.cos(yaw),n=Math.sin(yaw),wide=kind==='leap'?.15:.10
      const go=Math.hypot(s.vx,s.vz),reach=kind==='leap'?0:.16
      step?.({
        x:s.x+c*side*wide+(go>.05?s.vx/go*reach:0),z:s.z-n*side*wide+(go>.05?s.vz/go*reach:0),
        yaw,side,kind,speed:go,impact,vx:s.vx,vz:s.vz
      })
    }
    if(kind!=='leap')s.side=-s.side
  }
  function tick(dt,input){
    const {yaw,reduced=false}=input
    const ground=height(s.x,s.z),want=Math.max(1,Math.hypot(input.across,input.forward))
    const rate=(input.slow?rates.slow:input.crouch?rates.crouch:input.hurry?rates.hurry:rates.walk)/want
    const c=Math.cos(yaw),n=Math.sin(yaw)
    const dx=(input.across*c-input.forward*n)*rate,dz=(-input.across*n-input.forward*c)*rate
    const going=Math.hypot(dx,dz)>.01
    // Friction is all there is to push against. In a real leap there is nothing.
    const most=GRAVITY*grip*(s.leap?.10:1)*dt,ax=dx-s.vx,az=dz-s.vz,a=Math.hypot(ax,az),share=a>most?most/a:1
    s.vx+=ax*share;s.vz+=az*share
    if(!going&&!s.air&&Math.hypot(s.vx,s.vz)<.03)s.vx=s.vz=0
    const [bx,bz]=block(s.x+s.vx*dt,s.z+s.vz*dt,[s.x,s.z,s.y])
    const px=bx-s.x-s.vx*dt,pz=bz-s.z-s.vz*dt,push=Math.hypot(px,pz)
    if(push>1e-7){
      // What stands in the way takes the speed that goes against it and never gives any.
      // Whoever has come down on top of something slides off, no faster than one walks.
      const far=Math.hypot(bx-s.x,bz-s.z)/dt,most=Math.max(Math.hypot(s.vx,s.vz),SLIDE),k=far>most?most/far:1
      const against=(s.vx*px+s.vz*pz)/push
      s.x+=(bx-s.x)*k;s.z+=(bz-s.z)*k
      if(against<0){s.vx-=px/push*against;s.vz-=pz/push*against}
    }else{s.x=bx;s.z=bz}
    s.speed=Math.hypot(s.vx,s.vz)
    const under=height(s.x,s.z)
    if(s.air){
      s.y+=s.vy*dt-.5*GRAVITY*dt*dt;s.vy-=GRAVITY*dt;flown+=dt
      if(s.y<=under&&s.vy<(under-ground)/dt+.02){
        const impact=-s.vy,leap=s.leap
        s.y=under;s.vy=0;s.air=s.leap=false;rest=leap?.22:contact
        sink=Math.min(1.7,impact*(leap?1.05:.85))
        // Whoever wants to stop or turn while they still move ploughs up the soil.
        const plough=!leap&&s.speed>.75&&dx*s.vx+dz*s.vz<.3*s.speed*s.speed
        touch(leap?'leap':plough?'scuff':'pace',impact,yaw)
        land?.({leap,impact,seconds:flown,x:s.x,z:s.z})
        flown=0
      }
    }else{
      s.y+=(under-s.y)*(1-Math.exp(-dt/.05))
      rest=Math.max(0,rest-dt)
      if(input.jump){pressed=true;s.hold=Math.min(.45,s.hold+dt)}
      if(pressed&&(!input.jump||s.hold>=.45)&&rest<=0){
        // Longer in the knees is higher. The best leap is about two metres.
        s.vy=1.42+2.45*s.hold;s.air=s.leap=true;s.y=under+.001;s.hold=0;pressed=false;flown=0
      }else if(!pressed&&going&&s.speed>.12&&rest<=0){
        s.vy=reduced?.18:clamp(.20+.21*s.speed,.2,.66)*(input.crouch?.45:1)
        s.air=true;s.y=under+.001;flown=0
      }
    }
    s.lift=Math.max(0,s.y-under)
    // The stride runs on through flight and contact, and stops with you.
    if(s.speed>.05&&!s.leap){
      const flight=2*clamp(.20+.21*s.speed,.2,.66)/GRAVITY
      s.stride=(s.stride+dt/(2*(flight+contact)))%1
    }
    // Knees take the landing: a stiff spring that does not bounce back.
    const pull=-(dip*230+sink*0)-26*sinkRate
    sinkRate+=pull*dt+(sink?sink*2.4:0);sink=0
    dip+=sinkRate*dt
    const low=input.crouch?1:0
    s.bend+=(low-s.bend)*(1-Math.exp(-dt/.16))
    const ready=pressed?Math.min(1,s.hold/.3)*.13:0
    s.eye=EYE-(reduced?0:clamp(dip,-.02,.34)+ready)-.46*s.bend
    s.roll=reduced||s.leap?0:.007*Math.min(1,s.speed)*Math.sin(s.stride*Math.PI*2)
  }
  return {
    state:s,place,
    update(seconds,input){
      const dt=clamp(seconds,0,.1),n=Math.max(1,Math.ceil(dt*120))
      for(let i=0;i<n;i++)tick(dt/n,input)
      return s
    }
  }
}
