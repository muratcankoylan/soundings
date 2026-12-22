// The photographs off the wall. Distance and movement carry one meaning only:
// near and still is agreement, far and restless is doubt. Local metres, seconds
// and radians. Nothing here draws, so the same motion runs in the tests.
import {SURE,MAYBE} from './words.js'

const clamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,x))
const mix=(a,b,t)=>a+(b-a)*t
const ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t)}
const GAP=4.2,LEAVE=4.6,END=-47.1,BEAT=.14,REACH=.74
// Where the prints wait, as turns from the line of sight. Surest first. The floor
// in front stays open, because the word is written there.
const YAW=.42,PITCH=.345
const wide=[[0,0],[1,0],[-1,0],[.5,1],[-.5,1],[1.26,-1],[-1.26,-1],[1.5,1],[-1.5,1],[2,0],[-2,0],[2.26,-1],[-2.26,-1]]
const narrow=[[0,.15],[0,1.15],[.9,.15],[-.9,.15],[.9,1.15],[-.9,1.15],[0,2.15],[.95,-.85],[-.95,-.85],[1.8,.15],[-1.8,.15],[1.8,1.15],[-1.8,1.15]]
const FARTHEST=2.3

export function flock({places,rows,book,edge,reduced=false}){
  const N=places.length-1,K=8,{near,weight}=book
  const make=(n=1)=>new Float32Array(N*n)
  const at=make(3),speed=make(3),home=make(3),wall=make(3),face=make(3),chance=make(4)
  const gone=make(),level=make().fill(1),belief=make(),next=make(),due=make(),start=make(),lean=make(),roll=make(),bow=make().fill(-9)
  const width=make(),height=make(),scale=make().fill(1),seat=new Int16Array(N).fill(-1),arrived=new Uint8Array(N)
  let seed=1969
  for(let i=0;i<N;i++){
    const q=places[i],a=rows[i].w/rows[i].h
    home.set([q.p.x,q.p.y,q.p.z],i*3);wall.set([q.n.x,q.n.y,q.n.z],i*3)
    width[i]=q.width*Math.min(1,a);height[i]=q.width/Math.max(1,a)
    for(let k=0;k<4;k++){seed=seed*16807%2147483647;chance[i*4+k]=seed/2147483647}
  }
  at.set(home);face.set(wall)
  const eye=[0,1.64,0],gaze=[0,0,-1]
  let clock=0,out=false,idle=true,tall=false,word=null,hint=null,held=-1,looking=-1,looked=0,stirred=0
  const last=[0,0,0,0,0,0]
  // Nobody is sought by this name. The prints all come out, look, and draw aside.
  let parted=null
  const aside=make()

  const inside=(x,z,margin)=>clamp(x,edge(-1,z)+margin,edge(1,z)-margin)
  const place=(k,d,yaw)=>{
    const [a,b]=(tall?narrow:wide)[k]
    const turn=yaw+a*YAW,lift=b*PITCH+.03
    return [Math.sin(turn)*Math.cos(lift)*d,Math.sin(lift)*d,-Math.cos(turn)*Math.cos(lift)*d]
  }
  // Freeze the bearing once the prints can be looked at in turn. The
  // delivery point continues to track a sidestep or a change in eye height.
  function arrange(){
    const seats=word.belief.seats
    if(!word.framed){
      word.yaw=Math.atan2(gaze[0],-gaze[2])
      word.pitch=clamp(Math.asin(clamp(gaze[1],-1,1)),-1.08,1.08)
    }
    const sin=Math.sin(word.yaw),cos=Math.cos(word.yaw)
    const directions=seats.map((_,k)=>{
      // The primary print stays centred. On a phone put two companions
      // above and below it, or a single companion below.
      const row=k===0?0:k===1&&seats.length===3?1:-1
      const pitch=word.pitch+(tall ? .14+.32*row : .03)
      const turn=tall?0:wide[k][0]*YAW
      const front=Math.cos(pitch)*Math.cos(turn),right=Math.sin(turn)
      return [front*sin+right*cos,Math.sin(pitch)*Math.cos(turn),right*sin-front*cos]
    })
    // A full-size fan can intersect the case when facing a print close up.
    // Bring the whole set nearer at the same angular size, down to arm's reach.
    const radius=tall?1.5:1.15
    let d=radius
    const clear=([x,y,z])=>{
      const X=eye[0]+x*d,Z=eye[2]+z*d
      return eye[1]+y*d>.34&&Z>END&&(Z<-.48||Math.abs(X)<1.25)&&X===inside(X,Z,.29)
    }
    while(d>.80&&!directions.every(clear))d=Math.max(.80,d-.025)
    word.scale=d/radius
    word.targets=directions.map(([x,y,z],k)=>{
      const Z=Math.max(END,eye[2]+z*d)
      const point=[inside(eye[0]+x*d,Z,.24),Math.max(.34,eye[1]+y*d),Z]
      // On final approach use a moving reference frame. Otherwise the
      // damped spring lags a walking visitor by nearly a metre. Leave large
      // jumps (e.g. rotating a phone) to the normal flight and avoidance.
      const previous=word.targets?.[k],o=3*seats[k]
      if(!reduced&&previous&&Math.hypot(point[0]-previous[0],point[1]-previous[1],point[2]-previous[2])<.24){
        const follow=ease((3-Math.hypot(at[o]-eye[0],at[o+1]-eye[1],at[o+2]-eye[2]))/1.5)
        for(let j=0;j<3;j++)at[o+j]+=follow*(point[j]-previous[j])
      }
      return point
    })
  }
  const fits=p=>word.belief.feeling&&p<SURE?1.3+.6*(1-p):1.15+1.53*(1-Math.max(MAYBE,p))
  // Face the way the visitor faces. Turn only as far as the walls require.
  function aim(yaw,count){
    let best=yaw,least=Infinity
    for(let n=0;n<36;n++){
      const turn=(n%2?-1:1)*Math.ceil(n/2)*Math.PI/18
      let cost=.05*Math.abs(turn)
      for(let k=0;k<count;k++){
        const [x,,z]=place(k,1.25,yaw+turn),X=word.eye[0]+x,Z=word.eye[2]+z
        const Zin=clamp(Z,END,-.95)
        cost+=(X-inside(X,Zin,.34))**2+(Z-Zin)**2
      }
      if(cost<least-1e-6){least=cost;best=yaw+turn}
    }
    return best
  }
  function settle(all){
    const list=book.choose(belief,word.belief.feeling).slice(0,wide.length)
    if(!list.length){
      seat.fill(-1)
      // A visitor who sends away the last of them has answered the question.
      if(word.answered){word.lone=-1;word.over??=clock+1}
      else if(word.lone<0&&word.belief.settled){
        word.lone=book.closest(belief);word.since=clock
        if(word.lone>=0)start[word.lone]=Math.min(start[word.lone],clock)
      }
      return
    }
    word.lone=-1;word.over=null
    if(all){seat.fill(-1);list.forEach((i,k)=>{seat[i]=k});return}
    const stay=new Set(list),taken=new Set()
    for(let i=0;i<N;i++)if(seat[i]>=0){if(stay.has(i))taken.add(seat[i]);else seat[i]=-1}
    let k=0
    for(const i of list)if(seat[i]<0){while(taken.has(k))k++;seat[i]=k;taken.add(k)}
  }
  function ask(answer,camera,direction,portrait=false){
    tall=portrait
    for(let k=0;k<3;k++){eye[k]=camera[k];gaze[k]=direction[k]}
    const prior=word
    const replace=!!prior?.belief.seats
    if(!out||replace)for(let i=0;i<N;i++){
      const away=Math.abs(home[i*3+2]-eye[2])
      start[i]=clock+away/13+chance[i*4]*Math.min(.9,.15+away*.1)
    }
    out=true;idle=false;hint=parted=null;held=looking=-1;due.fill(0);stirred=clock
    word={belief:answer,eye:eye.slice(),yaw:0,asked:clock,since:clock,beat:clock+1.3,lone:-1,over:null,fresh:true,answered:0}
    arrived.fill(0)
    // These are catalogue selections. There is no combined probability,
    // uncertainty display or fallback candidate. Other prints stay on the wall.
    if(answer.seats){
      seat.fill(-1);start.fill(clock);belief.fill(0)
      answer.seats.forEach((row,k)=>{seat[row]=k})
      // Preserve a shared anchor while studying its companion. If the
      // visitor turned away, bring a fresh request into the new view.
      if(replace&&prior.framed&&answer.seats[0]===prior.belief.seats[0]&&
          Math.cos(Math.atan2(gaze[0],-gaze[2])-prior.yaw)>.82&&Math.abs(gaze[1]-Math.sin(prior.pitch))<.5){
        word.framed=true
        word.yaw=prior.yaw
        word.pitch=prior.pitch
      }
      return
    }
    belief.set(answer.p.subarray(0,N))
    settle(true)
    let count=1
    for(let i=0;i<N;i++)count=Math.max(count,seat[i]+1)
    word.yaw=aim(Math.atan2(gaze[0],-gaze[2]),Math.max(3,count))
    // Those who are wanted do not wait for the crowd.
    for(let i=0;i<N;i++)if(seat[i]>=0)start[i]=Math.min(start[i],clock+Math.min(.35,Math.abs(home[i*3+2]-eye[2])/40))
  }
  function rest(){
    if(!out)return
    const guided=!!word?.belief.seats
    out=false;word=parted=null;held=looking=-1;seat.fill(-1);due.fill(0)
    for(let i=0;i<N;i++)start[i]=guided?clock:clock+Math.abs(home[i*3+2]-eye[2])/18+chance[i*4]*.5
  }
  function part(camera){
    for(let k=0;k<3;k++)eye[k]=camera[k]
    if(!out)for(let i=0;i<N;i++){
      const away=Math.abs(home[i*3+2]-eye[2])
      start[i]=clock+away/17+chance[i*4]*.5
    }
    out=true;idle=false;hint=word=null;held=looking=-1;seat.fill(-1);due.fill(0);aside.fill(0)
    parted={since:clock,gate:null,done:false,pane:null}
  }
  // How much a print at this spot would hide of the frame.
  function shaded(x,z){
    if(!parted.pane)return 0
    const [px,pz,half]=parted.pane,fx=px-eye[0],fz=pz-eye[2],d=Math.hypot(fx,fz)||.01
    const dx=x-eye[0],dz=z-eye[2],on=(dx*fx+dz*fz)/d,across=Math.abs(dx*fz-dz*fx)/d
    if(on<-1.2||on>d+1.4)return 0
    // One beside a shoulder would be pushed round into the view.
    return Math.max(ease((1.9-Math.hypot(dx,dz))/.3),on<0?0:ease((half*clamp(on/d,.25,1)+.62-across)/.3))
  }
  // A visitor has decided. That print stays, the ones most like it come round it
  // and everything else goes home.
  function gather(row,limit=6){
    if(!word||word.belief.seats||!(row>=0&&row<N))return []
    const kin=[]
    for(let k=0;k<K;k++){
      const j=near[row*K+k]
      if(j<N&&j!==row&&weight[row*K+k]&&!kin.includes(j))kin.push(j)
    }
    kin.length=Math.min(limit,kin.length)
    seat.fill(-1);seat[row]=0;kin.forEach((i,k)=>{seat[i]=k+1})
    word.kept=row;word.lone=-1;word.over=null;due.fill(0);held=looking=-1
    belief.set(word.belief.p.subarray(0,N))
    for(let i=0;i<N;i++)if(seat[i]<0)start[i]=clock+.2+Math.abs(home[i*3+2]-eye[2])/16+chance[i*4]*.6
    return kin
  }
  // While a word is being typed the prints that fit it lean out of their slides.
  function tease(p){hint=p;idle=false}
  function answer(yes,row=-1){
    if(!word||word.belief.seats||word.kept!=null)return null
    if(row<0)row=held
    if(row<0)return null
    const before=belief.slice(),hops=word.belief.answer(row,yes)
    let moved=0
    for(let i=0;i<N;i++){
      next[i]=word.belief.p[i]
      if(Math.abs(next[i]-before[i])>.004)due[i]=clock+(i===row?0:.35)+Math.min(8,hops[i])*.24
      if(i!==row&&(before[i]>=MAYBE||next[i]>=MAYBE)&&Math.abs(next[i]-before[i])>.06)moved++
    }
    bow[row]=yes?clock:-clock-1e3
    word.fresh=false;word.answered++
    if(yes&&word.lone===row){word.lone=-1;seat[row]=0}
    return {row,moved}
  }

  function think(){
    const b=word.belief
    if(word.kept!=null){word.last=clock;return}
    if(word.fresh&&!b.settled&&clock>word.beat){
      // Each exchange is one real round of the calculation, slowed to be seen.
      word.beat=clock+BEAT
      b.consult();belief.set(b.p.subarray(0,N));settle(true)
    }
    let heard=false
    if(word.answered)for(let i=0;i<N;i++)if(due[i]&&clock>=due[i]){belief[i]=next[i];due[i]=0;heard=true}
    if(heard)settle(false)
    if(word.lone>=0){
      const u=clock-word.since,o=word.lone*3
      // It may have to cross the whole room. Its hesitation starts on arrival.
      const far=Math.hypot(at[o]-eye[0],at[o+1]-eye[1],at[o+2]-eye[2])>3.2&&clock-word.asked<13
      if(far&&u>1.7)word.since+=clock-word.last
      else if((held===word.lone||word.front===word.lone)&&u>3&&u<9)word.since+=Math.min(.6,(9-u)/6)*(clock-word.last)
      if(!far&&u>7.4)rest()
    }
    if(word?.over&&clock>word.over)rest()
    if(word)word.last=clock
  }
  // The print nearest the middle of the view. A nod moves the view, so the choice
  // holds while the head is turning.
  function look(turning){
    if(!word){held=looking=-1;return}
    let best=-1,least=Infinity
    for(let i=0;i<N;i++){
      if(seat[i]<0&&i!==word.lone)continue
      const x=at[i*3]-eye[0],y=at[i*3+1]-eye[1],z=at[i*3+2]-eye[2],d=Math.hypot(x,y,z)
      const angle=Math.acos(clamp((x*gaze[0]+y*gaze[1]+z*gaze[2])/d,-1,1)),size=.5*width[i]*scale[i]/d
      if(d<3&&angle<size+.07&&angle-size<least){least=angle-size;best=i}
    }
    if(held>=0&&seat[held]<0&&held!==word.lone)held=-1
    if(best!==looking){looking=best;looked=clock}
    if(best!==held&&!(turning&&held>=0)&&clock-looked>(held<0?.12:.3))held=best
  }

  function advance(dt){
    clock+=dt
    let busy=false
    const guided=word?.belief.seats
    const doubt=word&&!guided&&!word.belief.feeling,asking=!!word&&word.fresh&&!word.belief.settled
    for(let i=0;i<N;i++){
      const o=i*3,r=i*4,seated=word&&(seat[i]>=0||i===word.lone)
      const going=clock>=start[i]
      const flying=out&&(!guided&&word?.kept==null||seated)
      if(flying){
        if(going){
          // The first thing a print does is jump.
          if(!gone[i]){const jump=.6+.7*chance[r];speed[o]+=wall[o]*jump;speed[o+1]+=(chance[r+3]-.5)*.7;speed[o+2]+=wall[o+2]*jump}
          gone[i]=Math.min(1,gone[i]+dt/(seated?.9:1.3))
        }
      }
      else if(going)gone[i]=Math.max(0,gone[i]-dt/1.3)
      const f=ease(gone[i]),p=belief[i]
      if(guided&&seated)scale[i]=mix(1,word.scale,reduced?1:f)
      else if(scale[i]!==1)scale[i]=reduced||scale[i]>.999?1:mix(scale[i],1,dt*7)
      const hx=home[o],hy=home[o+1],hz=home[o+2],nx=wall[o],nz=wall[o+2]
      let x=hx,y=hy,z=hz,k=3.2,c=3.4,top=3.4,light=1,calm=1,shakeX=0,shakeY=0,tuck=0
      // Last stretch home is straight into the slide.
      if(!flying||f<1){
        const dx=at[o]-hx,dy=at[o+1]-hy,dz=at[o+2]-hz,away=dx*nx+dz*nz
        const aside=Math.sqrt(Math.max(0,dx*dx+dy*dy+dz*dz-away*away))
        const step=.32*ease(aside/.5)
        x+=nx*step;z+=nz*step
        if(!flying){k=mix(15,3.4,f);c=mix(7.6,3.4,f);top=Math.max(3.4,1.5*Math.hypot(dx,dy,dz))}
      }
      if(hint&&!out){
        lean[i]+=((hint[i]>=MAYBE?hint[i]:0)-lean[i])*Math.min(1,dt*7)
        light=.5+.8*hint[i]
      }else if(lean[i])lean[i]=lean[i]<.004?0:lean[i]*Math.exp(-dt*6)
      if(lean[i]){x+=nx*.15*lean[i];z+=nz*.15*lean[i];k=30;c=9}
      if(f>0){
        // Each waits near its own bay, in a crowd that leaves the visitor room.
        const t=clock,away=hz-eye[2]+(chance[r+2]-.5)*4
        const side=away<0&&eye[2]-GAP>END+1||eye[2]+GAP>-1.3?-1:1
        const deep=Math.hypot(away,word||!out?GAP:2)
        let lz=clamp(eye[2]+side*deep,END+.6,-1.25),lx=hx*(.12+.74*chance[r+1]),ly=.95+2.85*chance[r+3]**.8
        lx+=Math.sin(t*.37+chance[r+1]*6.3+lz*.31)*.16;ly+=Math.sin(t*.43+chance[r+2]*6.3+lx*.5)*.13;lz+=Math.cos(t*.31+chance[r+3]*6.3)*.2
        // Keep a clear view down the room to the photograph at its end.
        const ax=eye[0]*Math.exp(-deep/8),ay=1.75+.02*deep,open=Math.min(1.35,.24*deep),h=Math.hypot(lx-ax,ly-ay)||.01
        if(h<open){const out=(open+.15*h)/h;lx=ax+(lx-ax)*out;ly=ay+(ly-ay)*out}
        if(parted){
          // Closed at first, like a curtain. The frame comes through and each
          // print keeps to the wall it came from.
          const wall=hx<0?-1:1,past=parted.gate==null?parted.done?1:0:Math.sign(parted.gate-eye[2])*(hz-parted.gate)>-1.5||(hz-eye[2])*Math.sign(parted.gate-eye[2])<0?1:0
          aside[i]+=(past-aside[i])*Math.min(1,dt*2.6)
          const q=ease(aside[i]),mz=clamp(hz+(chance[r+2]-.5)*1.2,END+.6,-1.25)
          lz=mix(lz,mz,q)
          lx=mix(lx,inside(wall*9,lz,.24+.62*chance[r+1])+Math.sin(t*.37+chance[r+1]*6.3)*.05,q)
          ly=mix(ly,.5+3.1*chance[r+3]+Math.sin(t*.43+chance[r+2]*6.3)*.08,q)
          tuck=shaded(lx,lz)
        }
        lx=inside(lx,lz,parted?.2:.3);ly=clamp(ly,.36,3.82)
        // Nothing hangs between the visitor and the frame. Such a print waits in its slide.
        if(tuck){lx=mix(lx,hx+nx*.03,tuck);ly=mix(ly,hy,tuck);lz=mix(lz,hz+nz*.03,tuck);k=mix(k,16,tuck);c=mix(c,7.8,tuck)}
        x=mix(x,lx,f);y=mix(y,ly,f);z=mix(z,lz,f)
        light=mix(light,parted?mix(.8,.27,ease(aside[i])):word?.15+(word.belief.feeling?.3:.85)*p**1.3:1,f)
        if(seated){
          const alone=i===word.lone,u=clock-word.since,q=clamp((SURE-p)/.65,0,1)
          let hold=f,d=fits(p)-(seat[i]===0?.08:0),pull=1-q
          if(word.kept!=null){d=i===word.kept?1.04:1.36;pull=1}
          else if(i===word.front)d=Math.max(1.05,d-.26)
          if(alone){
            // It comes halfway, hesitates and gives up.
            hold=f*ease((u-.3)/1.5)*(1-ease((u-6.2)/1.1));d=FARTHEST+.35*(1-ease((u-.8)/2));pull=.25
          }
          if(!guided&&word.kept==null&&i===held)d-=.07
          if(guided)pull=1
          else if(word.belief.feeling&&p<SURE)d+=.06*Math.sin(t*.9+chance[r]*6.3)
          else d+=.15*q*Math.sin(t*(1.9+.6*chance[r])+chance[r+1]*6.3)
          let sx,sy,sz
          if(guided)[sx,sy,sz]=word.targets[seat[i]]
          else{
            const spot=place(alone?0:seat[i],d,word.yaw)
            sz=clamp(word.eye[2]+spot[2],END+.2,-.95)
            sx=inside(word.eye[0]+spot[0],sz,.34);sy=clamp(word.eye[1]+spot[1],.42,3.7)
          }
          if(doubt&&!reduced){
            const burst=Math.max(0,Math.sin(t*1.15+chance[r+2]*6.3))**2*(alone?1:q)
            shakeX=(Math.sin(t*23+chance[r]*9)+.6*Math.sin(t*37))*burst;shakeY=Math.sin(t*27+chance[r+1]*9)*burst
            sx+=shakeX*.011;sy+=shakeY*.009
          }
          x=mix(x,sx,hold);y=mix(y,sy,hold);z=mix(z,sz,hold)
          k=mix(k,mix(6,12,pull),hold);c=mix(c,mix(4.6,6.8,pull),hold);top=mix(9,17,pull)
          light=mix(light,.8+.34*p+(i===held?.1:0),hold);calm=1-.92*hold
          if(guided){
            light=mix(1,1.18,hold);calm=0
            arrived[i]=f===1&&(reduced||Math.hypot(x-at[o],y-at[o+1],z-at[o+2])<.055)?1:0
          }
          // Arrive gently. Nothing overshoots its place.
          top=Math.min(top,.5+3.2*Math.hypot(x-at[o],y-at[o+1],z-at[o+2]))
        }
        // Prints that look alike fly alike.
        const flockTogether=f*(seated?0:.9)*dt
        if(flockTogether>0){
          let sx=0,sy=0,sz=0,total=0
          for(let n=0;n<K;n++){
            const j=near[i*K+n]*3,w=weight[i*K+n]
            if(j<N*3&&w){sx+=speed[j]*w;sy+=speed[j+1]*w;sz+=speed[j+2]*w;total+=w}
          }
          if(total){speed[o]+=(sx/total-speed[o])*flockTogether;speed[o+1]+=(sy/total-speed[o+1])*flockTogether;speed[o+2]+=(sz/total-speed[o+2])*flockTogether}
        }
      }
      if(f>0&&!reduced&&(seated||Math.hypot(at[o]-eye[0],at[o+2]-eye[2])<3)){
        // Where the straight way leads past the visitor, go round a shoulder instead.
        const ax=at[o]-eye[0],ay=at[o+1]-eye[1],az=at[o+2]-eye[2],bx=x-at[o],by=y-at[o+1],bz=z-at[o+2]
        const s=-(ax*bx+ay*by+az*bz)/Math.max(1e-6,bx*bx+by*by+bz*bz)
        if(s>0&&s<1){
          let cx=ax+bx*s,cy=ay+by*s,cz=az+bz*s,c=Math.hypot(cx,cy,cz)
          if(c<1.2){
            if(c<.05){cx=-bz;cy=0;cz=bx;c=Math.max(.01,Math.hypot(cx,cz))}
            x=inside(eye[0]+cx/c*1.35,eye[2]+cz/c*1.35,.25);y=clamp(eye[1]+cy/c*1.35,.36,3.8);z=eye[2]+cz/c*1.35
          }
        }
      }
      if(reduced){
        at[o]=seated?x:hx;at[o+1]=seated?y:hy;at[o+2]=seated?z:hz
        speed[o]=speed[o+1]=speed[o+2]=0;gone[i]=seated?1:0
        if(!seated)light=parted||word?.kept!=null ? .3 : word&&!guided ? .15+.85*p**1.3 : hint?light:1
      }else{
        speed[o]+=((x-at[o])*k-speed[o]*c)*dt;speed[o+1]+=((y-at[o+1])*k-speed[o+1]*c)*dt;speed[o+2]+=((z-at[o+2])*k-speed[o+2]*c)*dt
        let v=Math.hypot(speed[o],speed[o+1],speed[o+2])
        if(v>top){const s=top/v;speed[o]*=s;speed[o+1]*=s;speed[o+2]*=s;v=top}
        // A print in flight steers around the visitor. None ever comes within reach of a face.
        const ex=at[o]-eye[0],ey=at[o+1]-eye[1],ez=at[o+2]-eye[2],e=Math.max(.01,Math.hypot(ex,ey,ez))
        if(f>0&&e<1.5){const push=(1.5-e)*v*5*dt/e;speed[o]+=ex*push;speed[o+1]+=ey*push;speed[o+2]+=ez*push}
        at[o]+=speed[o]*dt;at[o+1]+=speed[o+1]*dt;at[o+2]+=speed[o+2]*dt
        if(f>0){
          const rx=at[o]-eye[0],ry=at[o+1]-eye[1],rz=at[o+2]-eye[2],r=Math.hypot(rx,ry,rz)
          if(r<REACH){
            const s=REACH/Math.max(.01,r),into=Math.min(0,(speed[o]*rx+speed[o+1]*ry+speed[o+2]*rz)/Math.max(1e-4,r*r))
            at[o]=eye[0]+rx*s;at[o+1]=eye[1]+(r<.01?REACH:ry*s);at[o+2]=eye[2]+rz*s
            speed[o]-=rx*into;speed[o+1]-=ry*into;speed[o+2]-=rz*into
          }
        }
      }
      level[i]+=(light-level[i])*Math.min(1,dt*(reduced?60:3))
      // Turn from the wall toward the visitor, rocking like loose paper. While they are
      // asking one another, prints turn to a lookalike and show the visitor their backs.
      let fx=nx,fy=0,fz=nz
      if(gone[i]>0){
        let to=-1
        if(!seated&&asking&&clock-start[i]>.5){
          const j=near[i*K+Math.floor(clock*1.4+chance[r+1]*K)%K]
          if(j<N&&j!==i)to=j*3
        }
        if(to<0){fx=eye[0]-at[o];fy=eye[1]-at[o+1];fz=eye[2]-at[o+2]}
        else{fx=at[to]-at[o];fy=(at[to+1]-at[o+1])*.5;fz=at[to+2]-at[o+2]}
        const l=Math.hypot(fx,fy,fz)||1,t=clock,sway=reduced?0:calm
        const nod=bow[i]>0?clock-bow[i]:9,no=bow[i]<-999?clock+bow[i]+1e3:9
        const yaw=Math.sin(t*.5+chance[r+2]*6.3)*.5*sway+shakeX*.05+(no<.7?Math.sin(no*18)*.3*(1-no/.7):0)
        const tip=Math.sin(t*.9+chance[r+1]*6.3)*.1*sway+(nod<.62?Math.sin(nod*10.1)*.2*(1-nod/.62):0)
        const gx=fx/l,gz=fz/l,cs=Math.cos(yaw),sn=Math.sin(yaw)
        fx=mix(nx,gx*cs+gz*sn,f);fy=f*(fy/l+tip);fz=mix(nz,gz*cs-gx*sn,f)
      }
      const turn=reduced?1:1-Math.exp(-dt*(seated?9:6))
      face[o]+=(fx-face[o])*turn;face[o+1]+=(fy-face[o+1])*turn;face[o+2]+=(fz-face[o+2])*turn
      const bank=reduced||!f?0:(Math.sin(clock*.8+chance[r+3]*6.3)*.07*calm+shakeY*.02-clamp((speed[o]*face[o+2]-speed[o+2]*face[o])*.06,-.4,.4)*calm)*f
      roll[i]+=(bank-roll[i])*turn
      if(!out&&!hint&&gone[i]===0&&!lean[i]&&Math.abs(level[i]-1)<.01&&
        Math.hypot(at[o]-hx,at[o+1]-hy,at[o+2]-hz)<.0015&&Math.hypot(speed[o],speed[o+1],speed[o+2])<.02){
        at[o]=hx;at[o+1]=hy;at[o+2]=hz;speed[o]=speed[o+1]=speed[o+2]=0
        face[o]=nx;face[o+1]=0;face[o+2]=nz;roll[i]=0;level[i]=1
      }else busy=true
    }
    return busy
  }

  // Returns false when every print is back in its slide and nothing needs drawing.
  function update(dt,camera,direction,turning=false,portrait=tall){
    if(idle)return false
    if(word?.belief.seats)tall=portrait
    for(let k=0;k<3;k++){eye[k]=camera[k];gaze[k]=direction[k]}
    if(word){
      let change=0
      for(let k=0;k<3;k++){change+=Math.abs(last[k]-eye[k])+Math.abs(last[k+3]-gaze[k]);last[k]=eye[k];last[k+3]=gaze[k]}
      if(change>.002)stirred=clock
      // A distant print can spend four seconds in flight. Extend the
      // walk-away radius only during delivery and never through the doorway.
      const leaving=Math.hypot(eye[0]-word.eye[0],eye[2]-word.eye[2])>LEAVE
      const inFlight=word.belief.seats&&!word.framed&&clock-word.asked<5
      if((leaving&&!inFlight)||eye[2]>.1||clock-stirred>120)rest()
      else if(word.belief.seats){
        if(leaving)word.eye=eye.slice()
        arrange()
      }
    }
    const n=Math.max(1,Math.ceil(dt*45))
    let busy=false
    for(let i=0;i<n;i++){if(word)think();busy=advance(dt/n)}
    if(word?.belief.seats?.every(i=>arrived[i]))word.framed=true
    look(turning)
    if(!busy)idle=true
    return true
  }
  // Four corners per print, in the order the wall was built.
  function write(xyz,tone){
    for(let i=0;i<N;i++){
      const o=i*3;let nx=face[o],ny=face[o+1],nz=face[o+2]
      const l=Math.hypot(nx,ny,nz)||1;nx/=l;ny/=l;nz/=l
      const m=Math.hypot(nz,nx)||1,rx=nz/m,rz=-nx/m
      const ux=ny*rz,uy=nz*rx-nx*rz,uz=-ny*rx
      const c=Math.cos(roll[i])*.5,s=Math.sin(roll[i])*.5,w=width[i]*scale[i],h=height[i]*scale[i]
      const ax=(rx*c+ux*s)*w,ay=uy*s*w,az=(rz*c+uz*s)*w,bx=(ux*c-rx*s)*h,by=uy*c*h,bz=(uz*c-rz*s)*h
      for(let n=0;n<4;n++){
        const a=n===1||n===2?1:-1,b=n>1?1:-1,v=(i*4+n)*3
        xyz[v]=at[o]+a*ax+b*bx;xyz[v+1]=at[o+1]+a*ay+b*by;xyz[v+2]=at[o+2]+a*az+b*bz
        tone[v]=tone[v+1]=tone[v+2]=level[i]
      }
    }
  }
  // How much paper is moving near the visitor, and how much of it is trembling.
  function rustle(){
    let sound=0,nerves=0
    if(!idle)for(let i=0;i<N;i++){
      const o=i*3,v=Math.hypot(speed[o],speed[o+1],speed[o+2])
      if(gone[i]>0&&v>.05)sound+=v/(1+(at[o]-eye[0])**2+(at[o+1]-eye[1])**2+(at[o+2]-eye[2])**2)
      if(word&&!word.belief.seats&&word.kept==null&&!word.belief.feeling&&(seat[i]>=0||i===word.lone)&&belief[i]<SURE)
        nerves+=Math.max(0,Math.sin(clock*1.15+chance[i*4+2]*6.3))**2*(i===word.lone?1:clamp((SURE-belief[i])/.65,0,1))
    }
    return {sound:Math.min(1,sound/9),nerves:Math.min(1,nerves/3)}
  }
  return {ask,rest,tease,answer,part,gather,update,write,rustle,at,
    // Local depth of the frame on its way down the room, null once it has arrived.
    gate(z){if(parted&&(parted.gate!==null||z!==null)){parted.done||=z===null;parted.gate=z}},
    pane(value){if(parted)parted.pane=value},
    // The room's own first choice stands a little forward until somebody decides.
    front(i){if(word)word.front=i},
    get first(){
      let best=-1
      if(word&&!word.belief.seats)for(let i=0;i<N;i++)if(seat[i]>=0&&(best<0||belief[i]>belief[best]))best=i
      return best
    },
    get parted(){return !!parted},get kept(){return word?.kept??-1},
    set reduced(value){reduced=!!value;idle=idle&&!out},
    get idle(){return idle},get out(){return out},get held(){return held},
    get lone(){return word?.lone??-1},get answered(){return word?.answered??0},
    get settled(){return !!word&&(word.belief.settled||!word.fresh)},get age(){return word?clock-word.asked:0},
    get selection(){return word?.belief.seats??null},
    arrived:i=>!!arrived[i]&&seat[i]>=0,
    chance:i=>word?.belief.seats?null:belief[i],
    get seated(){const list=[];if(word)for(let i=0;i<N;i++)if(seat[i]>=0||i===word.lone)list.push(i);return list}}
}
