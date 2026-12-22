// The empty frame. Ask for the man no title names, and the room brings a brass
// frame with nothing in it. The visitor's own steps turn one roll of film in it:
// Eagle leaving Columbia, twenty frames nobody can date, Eagle coming back.
// Everything above emptyFrame() is plain arithmetic, so the tests can walk it.
const clamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,x))
const ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t)}
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
const FIRST=6565,LAST=6643
export const OPENING=1.12,TALL=OPENING*1280/1224,REACH=1.72
const PULL=.22

// The 79 frames of magazine 44 between the separation and the return, and the
// six where Eagle looks back at Columbia. `event` is the catalogue's own word.
export function reels(rows){
  const at=new Map(rows.map((r,i)=>[r.frame,i]))
  const pick=(roll,first,last)=>{
    const list=[]
    for(let n=first;n<=last;n++){
      const index=at.get('AS11-'+roll+'-'+n)
      if(index==null)throw Error('Missing frame '+n+' on the roll')
      const row=rows[index],event=row.note.split(' · ')[0]
      list.push({index,number:n,frame:row.frame,title:row.label,event,lens:/(\d+) mm/.exec(row.note)?.[1]??null,
        // Every other event has a start and an end. Lunar orbit is only a place on the roll.
        dated:event!=='Lunar orbit'})
    }
    return list
  }
  return {out:pick('44',FIRST,LAST),back:pick('37',5443,5448)}
}

// Metres walked are the film transport. A few frames are given a longer step.
const linger={6565:1.05,6600:.95,6621:.95,6642:.9,6643:1.5}
export function track(numbers,{pitch=.39,lead=.42}={}){
  const starts=[]
  let total=lead
  for(const n of numbers){starts.push(total);total+=linger[n]??pitch}
  return {starts,total,end:total+.7,
    // -1 is the empty frame before the roll, numbers.length the empty frame after it.
    at(metres){
      let i=-1
      if(metres>=total)i=numbers.length
      else{
        let lo=0,hi=starts.length-1
        while(lo<=hi){const mid=lo+hi>>1;if(metres>=starts[mid]){i=mid;lo=mid+1}else hi=mid-1}
      }
      const from=i<0?-Infinity:i===numbers.length?total:starts[i]
      // Film moves by one frame and then stands still in the gate.
      return {index:i,slip:ease((metres-from)/PULL)}
    }}
}

// A step to the side turns the slats of the window. Walking on straightens a
// slightly crooked path, and leaves a deliberate step alone.
export function sidestep({near=.13,far=.43,reach=.6}={}){
  let s=0,over=false
  return {
    move(forward,across){
      if(Math.abs(across)>.7*Math.abs(forward))s=clamp(s+across,-reach,reach)
      else if(!over)s*=Math.exp(-Math.abs(forward)/.7)
      over=over?Math.abs(s)>.2:Math.abs(s)>=far
    },
    clear(){s=0;over=false},
    get offset(){return s},get over(){return over},
    get turn(){return ease((Math.abs(s)-near)/(far-near))}
  }
}

// Where the empty frame is left. Between the visitor and the big Earth, so that
// it hangs in the open frame, or null when they are facing another way.
export function rest(eye,bearing,earth){
  const dx=earth.x-eye.x,dy=earth.y-eye.y,dz=earth.z-eye.z,far=Math.hypot(dx,dz)
  if(far<1.6||far>26||(-Math.sin(bearing)*dx-Math.cos(bearing)*dz)/far<.6)return null
  const k=Math.min(2.05,far*.45)/far
  return {x:eye.x+dx*k,y:eye.y+dy*k,z:eye.z+dz*k,bearing:Math.atan2(-dx,-dz)}
}

// The pose is split along the direction of the window, not along the aisle, so
// a visitor who reaches the end wall turns round and the same roll goes on.
export function split(from,to,bearing){
  const dx=to.x-from.x,dz=to.z-from.z
  return {forward:-dx*Math.sin(bearing)-dz*Math.cos(bearing),across:dx*Math.cos(bearing)-dz*Math.sin(bearing)}
}

// Which scans to want next. Three ahead in the direction of travel, one behind.
export function wanted(index,count,way=1){
  const list=[]
  for(const k of [0,1,2,3,-1]){
    const i=clamp(index,0,count-1)+k*(way<0?-1:1)
    if(i>=0&&i<count&&!list.includes(i))list.push(i)
  }
  return list
}

// Columbia seen from Eagle, six frames before the landing. No later view back
// hangs in this room, so the rest of the roll keeps the last of them.
export function reverse(index,out,back){
  const left=out.findLastIndex(f=>f.event===out[0].event)
  return index>left?back.length-1:Math.floor(clamp(index,0,left)/(left+1)*back.length)
}

// What the brass plate says. Two lines, and never who held the camera.
export function inscription(state,film,mirror,cue){
  if(state==='tape')return ['“And don’t forget one in the command module.”','COMMAND MODULE PILOT · PRINTED 102:57:19 · SCAN PAGE 322']
  if(state==='empty')return ['Michael Collins','NO TITLE HERE NAMES HIM']
  if(state==='ready')return ['Walk. Your steps turn the roll.','STEP BACK AND IT RUNS BACKWARDS']
  if(state==='after')return ['Seventy-nine frames, all seen from Columbia','NO TITLE HERE NAMES MICHAEL COLLINS']
  if(mirror)return [mirror.title,'SEEN FROM EAGLE BEFORE LANDING · '+mirror.frame]
  if(cue)return [film.title,'ONE STEP TO THE SIDE: THE VIEW BACK FROM EAGLE']
  const when=!film.dated?'LUNAR ORBIT, HOUR UNKNOWN':film.event==='Rendezvous'?'RENDEZVOUS, MINUTE UNKNOWN':'SEPARATION, MINUTE UNKNOWN'
  if(film.number===6599||film.number===6600)return [film.title,'WIDER LENS LISTED AT 6600. THE JUMP ISN’T DISTANCE']
  return [film.title,film.frame+' · '+when]
}

const vertex=`
varying vec2 c;
void main(){c=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`
const fragment=`
uniform sampler2D now,last,back;
uniform vec4 nowAt,lastAt,backAt;
uniform float hasNow,hasLast,slip,turn,light;
varying vec2 c;
vec3 film(sampler2D m,vec4 at,vec2 p){return texture2D(m,at.xy+clamp(p,0.,1.)*at.zw).rgb;}
void main(){
  // One frame turns into the next. A frame that slides up with a dark bar in
  // front of it flashes too fast at a normal walk for some people's eyes.
  vec4 lit=mix(vec4(film(last,lastAt,c),1.)*hasLast,vec4(film(now,nowAt,c),1.)*hasNow,slip);
  // Upright slats, as on a printed card that changes when you pass it.
  float slat=fract(c.x*24.),cut=turn*1.12-.06;
  float over=1.-smoothstep(cut-.05,cut+.05,slat);
  over*=step(.001,turn);
  vec3 other=film(back,backAt,c);
  lit=mix(lit,vec4(other,1.),over);
  float ridge=(1.-smoothstep(0.,.05,abs(slat-cut)))*step(.001,turn)*step(turn,.999);
  lit.rgb+=vec3(1.,.78,.46)*ridge*.22;
  if(lit.a<.01)discard;
  vec2 e=min(c,1.-c);
  float shade=smoothstep(0.,.035,min(e.x,e.y));
  gl_FragColor=vec4(lit.rgb*light*mix(.35,1.,shade),lit.a);
  #include <colorspace_fragment>
}`

export function emptyFrame({T,root,rows,side,atlas,frame,block,paper,load,inside,V,X,lamp,bronze,brass,gun}){
  const {out,back}=reels(rows),film=track(out.map(f=>f.number)),lens=sidestep()
  const body=new T.Group(),parts=[],lip=.05
  body.name='The empty frame';body.visible=false
  // Four brass bars with a stepped inner edge. There is no glass and no back.
  for(const s of [-1,1]){
    block(V(0,s*(TALL/2+lip/2),0),X,OPENING+lip*2,lip,.062,bronze,parts)
    block(V(0,s*(TALL/2+.011),.036),X,OPENING+.022,.013,.012,brass,parts)
    block(V(0,s*(TALL/2+lip-.004),.02),X,OPENING+lip*2+.008,.008,.05,brass,parts)
    block(V(s*(OPENING/2+lip/2),0,0),X,lip,TALL+.002,.062,bronze,parts)
    block(V(s*(OPENING/2+.011),0,.036),X,.013,TALL+.03,.012,brass,parts)
    block(V(s*(OPENING/2+lip-.004),0,.02),X,.008,TALL+lip*2+.008,.05,brass,parts)
    block(V(s*(OPENING/2+.003),0,.03),X,.004,TALL+.004,.008,lamp,parts)
    block(V(0,s*(TALL/2+.003),.03),X,OPENING+.004,.004,.008,lamp,parts)
    // The two arms that carry the plate.
    block(V(s*OPENING*.42,-TALL/2-lip-.028,-.004),X,.028,.066,.02,gun,parts)
  }
  const bars=frame(parts)
  bars.frustumCulled=false
  const empty=new T.DataTexture(new Uint8Array(4),1,1)
  empty.needsUpdate=true
  const uniforms={now:{value:empty},last:{value:empty},back:{value:empty},
    nowAt:{value:new T.Vector4(0,0,1,1)},lastAt:{value:new T.Vector4(0,0,1,1)},backAt:{value:new T.Vector4(0,0,1,1)},
    hasNow:{value:0},hasLast:{value:0},slip:{value:1},turn:{value:0},light:{value:1.16}}
  const picture=new T.Mesh(new T.PlaneGeometry(OPENING,TALL),
    new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:fragment,transparent:true}))
  picture.position.z=.012;picture.renderOrder=3
  const wide=1536,high=250,plate=paper(T,wide,high)
  const sign=new T.Mesh(new T.PlaneGeometry(OPENING+lip*2,(OPENING+lip*2)*high/wide),
    new T.MeshBasicMaterial({map:plate.texture,toneMapped:false,transparent:true}))
  sign.position.set(0,-TALL/2-lip-.045-(OPENING+lip*2)*high/wide/2,.012);sign.renderOrder=3
  body.add(bars,picture,sign);root.add(body)

  // Scans arrive ahead of the visitor. Until one is there, the small print from
  // the contact sheet stands in for it. The window is never blank by accident.
  const cache=new Map()
  let busy=0,tick=0
  const whole=new T.Vector4(0,0,1,1),crop=i=>{
    const [x,y,w,h]=rows[i].crop
    return new T.Vector4((x+.5)/side,1-(y+h-.5)/side,(w-1)/side,(h-1)/side)
  }
  const crops=new Map()
  function show(i){
    const item=cache.get(i)
    if(item?.map){item.used=++tick;return [item.map,whole]}
    if(!crops.has(i))crops.set(i,crop(i))
    return [atlas,crops.get(i)]
  }
  async function fetchScan(i){
    const item={map:null,used:++tick,session:new AbortController()}
    cache.set(i,item);busy++
    try{
      const map=await load(i,item.session.signal)
      if(cache.get(i)!==item)return map.dispose()
      item.map=map
    }catch{
      // Leave the small print up and try again a little later.
      if(cache.get(i)===item)item.failed=clock+6
    }finally{busy--}
  }
  function stock(list){
    for(const i of list)if(cache.get(i)?.failed<clock)discard(i)
    for(const i of list)if(busy<3&&!cache.has(i))void fetchScan(i)
    // Nine decoded scans at most. Drop the one that was wanted longest ago.
    const extra=[...cache].filter(([i,item])=>!list.includes(i)&&(item.map||item.failed)).sort((a,b)=>a[1].used-b[1].used)
    while(cache.size>9&&extra.length)discard(extra.shift()[0])
  }
  function discard(i){
    const item=cache.get(i)
    cache.delete(i);item.session.abort();item.map?.dispose()
  }

  let mode='away',state='empty',since=0,clock=0,bearing=0,turning=false,distance=REACH,metres=0,way=1,index=-1,slip=1
  let crowded=false,room=1,portrait=false,tried=false,before=null,written='',from=null,put=null,hung=null,beyond=null,tidy=false,nerve=0,mirrored=-1,arrived=false,still=0,stood=0
  const place=V(),eye=V(),goal=V()
  const dir=a=>[-Math.sin(a),-Math.cos(a)]
  function write(){
    const over=lens.turn>.5&&index>=0&&index<out.length
    tried||=over
    const what=index>=0&&index<out.length?'film':index>=out.length?'after':state
    const mirror=over?back[reverse(index,out,back)]:null
    const cue=!tried&&index>7&&index<22,lines=inscription(what,out[index],mirror,cue),stamp=lines.join('|')+'|'+index+'|'+over+portrait
    if(stamp===written)return
    written=stamp
    const c=plate.ctx,on=what==='film'
    c.clearRect(0,0,wide,high)
    c.fillStyle='#0d0f0ef2';c.fillRect(0,0,wide,high)
    c.fillStyle='#8a6334';c.fillRect(0,0,wide,3)
    c.textAlign='center'
    c.font=(portrait?84:70)+'px Georgia, serif';c.fillStyle='#fff3dc';c.fillText(lines[0],wide/2,on?86:100,wide-70)
    c.font='600 '+(portrait?56:43)+'px Menlo, monospace';c.fillStyle=over||cue?'#9ff2d9':'#f2c488';c.fillText(lines[1],wide/2,on?(portrait?160:152):182,wide-70)
    if(on)ruler(c)
    plate.texture.needsUpdate=true
  }
  // The roll as a line. Solid where the catalogue gives the event, broken where
  // it only gives the order.
  function ruler(c){
    const left=48,width=wide-96,y=209,x=i=>left+width*i/(out.length-1)
    for(let i=0;i<out.length;i++){
      const tall=out[i].dated?22:8
      c.fillStyle=i===index?'#fff':out[i].dated?'#c89454':'#6d6a62'
      c.fillRect(x(i)-(i===index?5:3),y-tall/2-(i===index?10:0),i===index?10:6,tall+(i===index?20:0))
    }
  }
  // Hold the frame at arm's length. Beside a case it comes nearer and looks the same size.
  function clear(a,d,scale){
    const [x,z]=dir(a),half=(OPENING/2+lip+.05)*scale
    return [-1,0,1].every(s=>{
      const px=eye.x+x*d-s*z*half,pz=eye.z+z*d+s*x*half
      return pz<-.5&&pz>-47.1&&inside(px,pz,.22)===px
    })
  }
  function size(camera){
    // A phone held upright sees 34 degrees across.
    const half=Math.tan(camera.fov*Math.PI/360)/camera.zoom*camera.aspect*REACH
    return Math.min(1,half*.92/(OPENING/2+lip))
  }
  return {frames:out,mirrors:back,film,
    get mode(){return mode},get index(){return index},get metres(){return metres},get turn(){return lens.turn},
    get over(){return lens.over},get arrived(){return arrived},get place(){return body.visible?place.clone():null},
    get length(){return film.end},get bearing(){return bearing},get side(){return Math.sign(lens.offset)},
    // The guide's panel covers the lower left corner. Move up out of its way.
    set crowded(value){crowded=!!value},
    // The visitor walked on past the last frame.
    get done(){return mode==='held'&&metres>=film.end-1e-6},
    get current(){return index>=0&&index<out.length?lens.over?back[reverse(index,out,back)]:out[index]:null},
    get unsure(){return index>=0&&index<out.length&&!lens.over&&!out[index].dated},
    get sharp(){return !!cache.get(out[clamp(index,0,out.length-1)].index)?.map},
    say(next){state=next},
    // From far down the room, along the way the visitor can walk.
    come(at,yaw,reduced){
      eye.copy(at);bearing=yaw;metres=0;index=-1;slip=1;way=1;lens.clear();nerve=0
      state='empty';mode='coming';since=clock;arrived=false;turning=false;before=null;put=null
      // Down the way the visitor faces, or the longer way when facing a wall.
      const free=s=>s>0?-1.6-eye.z:eye.z+46.2
      let deep=-Math.cos(yaw)>0?1:-1
      if(free(deep)<5&&Math.abs(Math.cos(yaw))<.5)deep=-deep
      from=V(0,1.9,eye.z+deep*Math.min(17,Math.max(0,free(deep))))
      if(reduced)from=null
      place.copy(from??eye);body.visible=true
      stock([out[0].index,out[1].index,out[2].index])
      tried=false;written='';write()
    },
    // Where the frame is along the room, so that the prints can draw aside for it.
    get gate(){return mode==='coming'&&!arrived?place.z:null},
    // Where it hangs and half its width, so that no print gets in front of it.
    get pane(){return arrived&&mode==='held'?[place.x,place.z,(OPENING/2+lip)*body.scale.x]:null},
    walk(forward,across){
      if(mode!=='held')return
      lens.move(forward,across)
      if(Math.abs(forward)>Math.abs(across)*.5){
        metres=clamp(metres+forward,0,film.end)
        if(Math.abs(forward)>1e-4)way=Math.sign(forward)
      }
    },
    // Left standing in the room. The visitor can walk through it.
    leave(earth){
      if(mode!=='held')return
      mode='left';since=clock;put=place.clone();lens.clear();picture.visible=false
      // Nobody sees the film any more. Give its pictures back.
      for(const i of [...cache.keys()])discard(i)
      hung=null;tidy=false;beyond=earth
    },
    // Sent away before the end, it goes back down the room the way it came.
    dismiss(reduced){
      if(mode==='away'||mode==='left'||mode==='going')return
      if(reduced)return this.away()
      mode='going';since=clock;put=body.position.clone();lens.clear()
    },
    away(){
      mode='away';body.visible=false;arrived=false;lens.clear();before=null
      for(const i of [...cache.keys()])discard(i)
    },
    update(dt,at,yaw,camera,reduced){
      if(mode==='away')return
      clock+=dt;eye.copy(at)
      if(mode==='left'){
        // It follows the last steps and then stays. Once the visitor has gone it
        // moves to the middle of the aisle and squares up.
        if(beyond&&clock-since<2.6)hung=rest(eye,yaw,beyond)??hung
        tidy||=Math.hypot(eye.x-put.x,eye.z-put.z)>4.5
        const k=reduced?1:1-Math.exp(-dt/(tidy?1.2:.55))
        const to=tidy?{x:0,y:1.76,z:put.z,bearing:Math.cos(bearing)>0?0:Math.PI}:hung
        if(to){
          put.x+=(to.x-put.x)*k;put.y+=(to.y-put.y)*k;put.z+=(to.z-put.z)*k
          bearing=wrap(bearing+wrap(to.bearing-bearing)*k)
        }
        place.copy(put);body.position.copy(place);body.rotation.set(0,bearing,0)
        return
      }
      if(mode==='going'){
        const u=(clock-since)/.95,[x,z]=dir(bearing)
        if(u>=1)return this.away()
        body.position.set(put.x+x*u*u*11,put.y+u*u*.9,put.z+z*u*u*11)
        return
      }
      if(mode==='held'){
        // Feet turn the roll. A jump between rooms or a resize does not.
        const moved=before&&split(before,eye,bearing)
        if(moved&&Math.hypot(moved.forward,moved.across)<.6)this.walk(moved.forward,moved.across)
        before={x:eye.x,z:eye.z}
        if(state==='empty'&&clock-since>9)state='ready'
      }
      // Small turns of the head leave it hanging. A real turn brings it round.
      const off=wrap(yaw-bearing)
      if(Math.abs(off)>.3)turning=true
      if(turning){
        bearing=wrap(bearing+off*(reduced?1:1-Math.exp(-dt/.2)))
        if(Math.abs(off)<.02)turning=false
      }
      portrait=camera.aspect<1
      room+=((crowded?.84:1)-room)*(reduced?1:1-Math.exp(-dt/.25))
      const fit=Math.min(size(camera),room)
      let d=REACH
      while(d>.82&&!clear(bearing,d,fit*d/REACH))d-=.05
      distance+=(d-distance)*(reduced?1:1-Math.exp(-dt/.16))
      const [x,z]=dir(bearing),scale=fit*distance/REACH
      goal.set(eye.x+x*distance,1.64+(.115+(1-room)*1.05)*scale,eye.z+z*distance)
      const t=reduced||!from?1:ease((clock-since-1.25)/2.5)
      if(mode==='coming'){
        if(t>=1){mode='held';arrived=true;since=clock}
        place.copy(from??goal).lerp(goal,t)
      }else place.copy(goal)
      const now=film.at(metres)
      // Stop halfway through a pull and the frame still settles in the gate.
      if(now.index!==index){index=now.index;slip=now.slip}
      still=Math.abs(metres-stood)>1e-4?0:still+dt;stood=metres
      slip=still>.12?slip+(1-slip)*(1-Math.exp(-dt/.09)):now.slip
      const real=index>=0&&index<out.length
      nerve+=((real&&!out[index].dated&&lens.turn<.5?1:0)-nerve)*(1-Math.exp(-dt/.15))
      const shake=reduced?0:nerve
      body.position.copy(place)
      body.position.x+=shake*(.0052*Math.sin(clock*41)+.0034*Math.sin(clock*67))
      body.position.y+=shake*(.0046*Math.sin(clock*47+1)+.003*Math.sin(clock*73))
      body.rotation.set(0,bearing,shake*.0042*Math.sin(clock*37))
      body.scale.setScalar(scale)
      const old=index-1
      uniforms.hasNow.value=real?1:0
      uniforms.hasLast.value=old>=0&&old<out.length?1:0
      if(real)[uniforms.now.value,uniforms.nowAt.value]=show(out[index].index)
      if(uniforms.hasLast.value)[uniforms.last.value,uniforms.lastAt.value]=show(out[old].index)
      uniforms.slip.value=reduced?1:slip
      uniforms.turn.value=real?lens.turn:0
      const list=wanted(index,out.length,way).map(i=>out[i].index)
      if(real){
        const k=reverse(index,out,back)
        if(lens.turn>0||k!==mirrored)[uniforms.back.value,uniforms.backAt.value]=show(back[k].index)
        mirrored=k
        // The view back is one picture. Have it ready before the first step aside.
        list.push(back[k].index)
        if(lens.turn>0)list.unshift(list.pop())
      }
      picture.visible=real||old>=0&&slip<1
      stock(list)
      write()
    },
    dispose(){this.away();empty.dispose()}
  }
}
