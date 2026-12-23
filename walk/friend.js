import {gesture,pressed} from './asking.js'
import {landmarks} from './guide-map.js'
import {intent,rooms} from './guide-intent.js'
import {lines} from './friend-lines.js'
import {converse,leaning,overheard,recounts,repeats,reply,tales,tidy,unwell} from './friend-talk.js'
import {personal} from './friend-trip.js'
import {sharedWalk} from './friend-walk.js'
import {replies} from './lines-outside.js'

// Someone to walk with. This layer needs no key and no network. It decides
// when a person would say something, and mostly decides not to. The guide
// panel, the live voice and the rooms all share it.
const angle=.60,ahead=1.95,near=1.45
// How long somebody may think or type before a story counts as told.
const TALE=180
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a))
export const reading=text=>Math.max(3.6,1.5+text.split(/\s+/).length*.38)

export function createFriend({walker,where,running,busy=()=>false,moving=()=>false,scene=()=>({}),enabled=()=>true,talkative=()=>true,
    reduced=()=>false,touch=()=>false,live=()=>false,hearing=()=>null,record=()=>{},show=()=>{},question=()=>{},nod=()=>{},body=null,sound=()=>{},speak=()=>false,walk=sharedWalk()}){
  const head=gesture(),quiet=new Set(),told=new Map()
  let clock=0,room=null,entered=0,still=0,calm=0,last=null,at=null,side=1,checked=0,stand=null
  let line=null,asking=null,nextAt=0,doubt=0,strides=0,claim=null,was=true,sweep=0,muted=false,idles=0,suspended=false,tale=-1,part=0
  let replying=false,aloud=false,latest=null,missed=null,half=null
  const acts=new Map(),answered=replies(walk.said)

  // Rooms add their own behaviour. A scene is a small object, see scene-*.js.
  function add(act){for(const name of act.rooms)acts.set(name,act);return act}

  function say(what,{sure,hold,after=0}={}){
    const entry=typeof what==='string'?lines[what]:what
    // Asked to be quiet, it speaks only when it is spoken to. Nobody is here to
    // read a line while they stand on the Moon.
    if(!entry?.text||!enabled()||suspended||muted&&!replying)return false
    const id=typeof what==='string'?what:entry.id??null
    // Nothing talks over an open question.
    if(asking&&id!==asking.id)return false
    if(id)walk.said.add(id)
    const certain=sure??entry.sure??true
    line={id,text:entry.text,until:clock+after+Math.max(hold??0,reading(entry.text)),from:clock+after,shown:false,sure:certain!==false}
    latest={text:entry.text,at:clock+after}
    nextAt=Math.max(nextAt,line.until+16)
    record('friend',id??'line')
    return true
  }
  function drop(){
    if(line?.shown)show('')
    line=null
  }
  function write(l){l.given=null;l.written=true;show(l.text,l.sure)}
  // One question at a time. A nod, a key, a typed or a spoken word can answer.
  function ask({id=null,text,yes=()=>{},no=()=>{},words=null,unsure=null,silence=null,seconds=26,sure=true,choices=['yes','no'],how=null}){
    if(!enabled()||suspended||muted&&!replying)return false
    if(asking)finish()
    asking={id,text,yes,no,words,unsure,silence,until:clock+seconds,choices,how}
    head.clear()
    if(text)say({id,text},{sure,hold:seconds})
    // An open question has no buttons.
    question(choices?asking:null)
    record('friend-ask',id)
    return true
  }
  function finish(){
    if(!asking)return null
    const job=asking
    asking=null;head.clear();question(null)
    if(half)nod(half=null)
    if(line?.id===job.id)drop()
    return job
  }
  function answer(value,how='key'){
    const job=finish()
    if(!job)return null
    body?.gesture(value?'yes':'no')
    record('friend-answer',{id:job.id,yes:!!value,how})
    const next=(value?job.yes:job.no)?.(how)
    return tell(next)
  }
  function tell(next){
    if(next==null||next===true||next===false)return ''
    say(next)
    return typeof next==='string'?lines[next]?.text??'':next.text
  }
  const recap=()=>walk.recap(room??'Shadow',{keepsake:!live()})
  // Typed and transcribed sentences arrive here before the command grammar.
  function hear(text,spoken=false){
    replying=true;aloud=spoken
    try{return understand(text)}finally{replying=aloud=false}
  }
  function understand(text){
    // Somebody is not well. No question stays open, and no remark follows soon.
    const need=unwell(text)
    if(need){finish();drop();latest={text:need,at:clock};nextAt=Math.max(nextAt,clock+90);return need}
    // “Leave me alone” is never an answer. One word such as “silence” can be,
    // when the question was what they hear.
    const away=converse(text,context())?.act==='hush'&&(!asking?.words||/^shh|\s/.test(tidy(text)))
    if(asking&&!away){
      const kind=reply(text)??(asking.words?null:leaning(text))
      if(kind==='yes'||kind==='no')return answer(kind==='yes','words')
      if(kind==='unsure'){
        const job=finish()
        return tell(job.unsure?.()??{text:'No answer is an answer too.'})
      }
      // “Say that again” is about the question. It is not what they heard.
      if(asking.words&&!repeats(text)&&!/^(?:stop|end|cancel|enough|go to|take me|walk me|lead me|help|show|play|find|bring)\b/.test(tidy(text))){
        const job=asking,next=job.words(text)
        if(next!==false&&next!=null){finish();return tell(next)}
      }
    }
    const listening=clock<tale
    tale=-1
    // A request that only this room understands.
    const local=acts.get(room)?.hear?.(text)
    // The room has begun already. Its late welcome must not start over it.
    if(local){if(muted)missed=null;muted=false;return tell(local)}
    // Whoever tells of that day is heard for as long as they like. That is no open
    // question: the photograph still opens, and the tapes play. A command or a
    // question is what it always is, and ends it. So does a single word, which is
    // meant for the photographs.
    if(listening&&!/\?\s*$/.test(text)){
      const more=reply(text)==='yes'
      if(more||recounts(text)||/\S\s+\S+\s+\S/.test(text)&&!intent(text)&&!converse(text,context())){
        tale=clock+TALE
        return tell({text:tales[more?1:part++%2]})
      }
    }
    const said=converse(text,context())
    // The last chance before the museum's commands. One word is enough for the photographs.
    // “Silence” is a word for them too. Anywhere else it means quiet.
    if(!said||tidy(text)==='silence'){
      const word=acts.get(room)?.otherwise?.(text)??null
      if(word!=null)muted=false
      if(word!=null||!said)return word
    }
    if(said.act==='hush'){muted=true;drop();finish()}
    if(said.act==='wake'){muted=false;quiet.clear()}
    if(said.act==='reveal')reveal()
    if(said.act==='goodbye')farewell()
    if(said.act==='point')beside(walk.behind(room??'Shadow'),40)
    // “What do you think?” gets the same reply, and an open question stays open.
    if(said.act==='listen'&&!asking)ask({id:'host.listen',choices:null,seconds:40,
      words:heard=>intent(heard)||/\?\s*$/.test(heard)?false:{text:tales[0]}})
    if(said.act==='story'){tale=clock+TALE;part=0}
    if(said.sure===false)doubt=1
    if(said.id)walk.said.add(said.id)
    // A room carries these out by itself. Whoever asks for one wants company.
    if(/^(?:step\.(?:walk|replay|round|find)|call\.redo)/.test(said.id??''))muted=false
    latest={text:said.text,at:clock}
    nextAt=Math.max(nextAt,clock+14)
    return said.text
  }
  const reveal=seconds=>body?.reveal(seconds,walk.stood(room))
  // The last thing it does is leave a light on beside what was never faced.
  function farewell(){
    reveal(24);body?.wave(3)
    beside(walk.goodbye(room??'Shadow').point,90)
  }
  function beside(id,seconds){
    const p=landmarks[id]
    if(p&&p.room===room)stand={spot:()=>before(p),until:clock+seconds}
  }
  // A step in front of an exhibit, on the visitor's side of it.
  function before(p){
    const me=walker.pose(),dx=me.x-p.x,dz=me.z-p.z,d=Math.hypot(dx,dz)||1,k=Math.min(.95,d*.5)/d
    return {x:p.x+dx*k,z:p.z+dz*k}
  }
  function context(){
    const act=acts.get(room)
    return {room,trip:walk.trip,live:live(),touch:touch(),alone:!enabled(),recap:recap(),goodbye:walk.goodbye(room??'Shadow').text,
      hint:act?.hint?.()??null,next:null,hearing:hearing(),missed:landmarks[walk.behind(room??'Shadow')]??null,facing:near5(scene().ahead),
      // Asked aloud, it is about what the voice said last. The voice knows that.
      last:latest&&!aloud&&clock-latest.at<60?latest.text:null}
  }
  function near5(id){
    const p=landmarks[id],me=walker.pose()
    return p&&p.room===room&&Math.hypot(p.x-me.x,p.z-me.z)<5.2?id:null
  }

  // A sustained look at a nearby exhibit invites one sourced sentence.
  function remark(){
    const id=near5(scene().ahead)
    if(!id||/^(?:door|from|passage|return)/.test(id))return null
    const facts=landmarks[id].facts,n=told.get(id)??0
    if(n>=facts.length)return null
    told.set(id,n+1)
    return {id:'fact.'+id+'.'+n,text:facts[n]}
  }

  // Stay in view, a little ahead and to one side, and never inside a wall.
  function follow(me,dt){
    if(stand){
      const spot=typeof stand.spot==='function'?stand.spot(me):stand.spot
      if(clock>stand.until||!spot||stand.leave?.(me)){const job=stand;stand=null;job.done?.(!!spot)}
      else return spot
    }
    const reach=still>.8?near:ahead
    const spot=(s,k)=>{
      const a=me.yaw-s*angle
      return {x:me.x-Math.sin(a)*reach*k,z:me.z-Math.cos(a)*reach*k}
    }
    checked-=dt
    if(checked<=0){
      checked=.24
      let found=null
      for(const s of [side,-side]){
        for(const k of [1,.62]){
          const p=spot(s,k)
          if(walker.passable([me.x,me.z],[p.x,p.z])){found={s,k};break}
        }
        if(found)break
      }
      side=found?.s??side
      follow.k=found?.k??.36
    }
    return spot(side,follow.k??1)
  }

  function update(dt,me){
    if(!running())return
    clock+=dt
    const name=where(),on=enabled(),awake=on&&!muted
    const moved=last?Math.hypot(me.x-last.x,me.z-last.z):0
    const turned=last?Math.abs(wrap(me.yaw-last.yaw)):0
    still=moved>.012||turned>.014||!last?0:still+dt
    last={x:me.x,z:me.z,yaw:me.yaw}
    if(name!==room){
      acts.get(room)?.leave?.()
      const again=walk.enter(name)
      const previous=room
      room=name;entered=clock;idles=0
      if(asking)finish()
      drop();claim=null
      if(!stand?.through)stand=null
      if(again)reveal(5)
      missed=awake?null:{again,previous}
      if(awake)acts.get(name)?.enter?.(again,previous)
    }
    // “Walk alone” and “leave me alone” take effect at once, wherever a scene
    // had got to. When company is back the scene starts again from update(), or
    // from the door if the visitor came through it alone.
    if(awake!==was){
      was=awake
      if(!awake){acts.get(room)?.leave?.();finish();drop();stand=claim=null}
      else if(missed){acts.get(room)?.enter?.(missed.again,missed.previous);missed=null}
    }
    const target=follow(me,dt)
    at??={x:target.x,z:target.z}
    const gap=Math.hypot(target.x-at.x,target.z-at.z)
    if(gap>9){at.x=target.x;at.z=target.z}
    const k=1-Math.exp(-dt/(stand?.7:.38))
    at.x+=(target.x-at.x)*k;at.z+=(target.z-at.z)*k
    const ahead=near5(scene().ahead)
    if(ahead)walk.face(ahead,still>.35?dt:0)
    if(still>1)walk.stand(name,me.x,me.z,dt)
    // Anything that came into view counts as faced, near or far.
    sweep-=dt
    if(sweep<=0){
      sweep=.4
      for(const id in landmarks){
        const p=landmarks[id]
        if(p.room!==name)continue
        const dx=p.x-me.x,dz=p.z-me.z,d=Math.hypot(dx,dz)
        if(d<18&&-(Math.sin(me.yaw)*dx+Math.cos(me.yaw)*dz)>d*.82)walk.face(id)
      }
    }
    // How long nobody has said, asked or played anything.
    const act=acts.get(room),sounds=busy()
    calm=line||asking||sounds?0:calm+dt
    if(awake&&!suspended)act?.update?.(dt,{...me,still,calm,seconds:clock-entered,ahead,busy:sounds})

    if(line&&!line.shown&&clock>=line.from){
      line.shown=true
      // The live voice says a reviewed line in its own words. Its caption
      // replaces this text, so nobody has to read and listen at once.
      // A line from before goes with it.
      if(live()&&line.id&&speak(line.id)){line.given=clock;show('')}
      else write(line)
      doubt=line.sure?0:1
    }
    // A spoken line lasts until it has been said.
    const aloud=line?.given!=null&&live()==='speaking'
    if(aloud)line.begun=true
    // While the voice still owes it, it can come back to be written.
    const owed=line?.given!=null&&live()==='owing'
    if(line&&clock>line.until&&asking?.id!==line.id&&!aloud&&!owed)drop()
    if(!line)doubt=Math.max(0,doubt-dt*.8)
    if(asking){
      const move=head.update(clock,me.pitch,me.yaw)
      if(half!==head.half)nod(half=head.half)
      if(move)answer(move==='yes','head')
      else if(clock>asking.until){const job=finish();tell(job.silence?.())}
    }else if(awake&&!line&&!quiet.has(room)&&talkative()&&clock>nextAt&&clock-entered>5&&
        still>4&&idles<6&&!busy()&&!moving()){
      const next=act?.idle?.({ahead,still})??remark()
      if(next){
        idles++;say(next);nextAt=clock+24
        // It walks up to the thing it is talking about, and back again.
        const p=landmarks[ahead],from={x:me.x,z:me.z}
        if(p&&!stand)stand={spot:()=>before(p),until:line?line.until:clock,leave:m=>Math.hypot(m.x-from.x,m.z-from.z)>.8}
      }
      else nextAt=clock+5
    }
    const speaking=!!line?.shown||live()==='speaking'
    body?.update(dt,{x:at.x,z:at.z,present:on,speaking,doubt:Math.max(doubt,act?.doubt?.()??0),
      step:Math.abs(Math.sin(strides*Math.PI/2))*(still>.3?0:1),reduced:reduced()})
  }
  function step(p,v,foot,material){
    strides++
    if(!enabled())return
    const me=walker.pose()
    const made=walk.step({x:me.x,z:me.z,yaw:me.yaw,side:foot,beside:at&&!stand?[at.x,at.z]:null})
    body?.prints(made)
    if(at&&!stand)sound([at.x,0,at.z],v,-foot,material,me.yaw)
  }
  return {add,say,ask,answer,hear,update,step,walk,line:id=>lines[id]?.text??'',
    // Send the lamp somewhere, as {x,z} or as a function of the visitor's pose.
    // It comes back by itself after a while, or when leave(pose) says so.
    // `through` keeps the lamp leading when the way crosses a doorway.
    go(spot,{seconds=30,leave,done,through=false}={}){stand={spot,until:clock+seconds,leave,done,through}},
    // Walk ahead with the light and wait. The visitor still does the walking.
    lead(points,{seconds=70,done}={}){
      let i=0
      stand={until:clock+seconds,done,spot(me){
        while(i<points.length&&Math.hypot(points[i][0]-me.x,points[i][1]-me.z)<1.5)i++
        if(i===points.length)return null
        const [x,z]=points[i],d=Math.hypot(x-me.x,z-me.z),k=Math.min(1,3.3/d)
        return {x:me.x+(x-me.x)*k,z:me.z+(z-me.z)*k}
      }}
    },
    // A scene can keep other exhibits or the room radio silent for a while.
    hold(value){claim=value&&enabled()&&!muted?{exhibits:!!value.exhibits,radio:!!value.radio}:null},
    get claim(){return claim??{}},
    come(){stand=null},
    wave:seconds=>body?.wave(seconds),reveal,farewell,
    tremble(){doubt=1},
    // The visitor steps out of the museum, or is home again. The companion stays
    // behind and its clock stands still. What was open is closed. Its light is at
    // the place where it waits, for whoever looks back in.
    suspend(value){
      if(suspended===!!value)return
      suspended=!!value
      if(!suspended)return walk.trip.back(clock)
      finish();drop();walk.trip.leave(room)
      if(!at)return
      Object.assign(at,follow(walker.pose(),0))
      body?.update(.5,{x:at.x,z:at.z,present:enabled(),speaking:false,doubt:0,reduced:true})
    },
    // Its answer to a call from the Moon: see lines-outside.js. 'q' is {call,
    // story, look} as they were when the visitor called. The Moon shows it once
    // light has been there and back.
    called(q){
      const line=enabled()?answered({...q,story:walk.trip.known(q?.story),light:walk.trip.from==='Shadow'},{quiet:muted}):{id:'outside.alone',...lines['outside.alone'],title:'The Earth'}
      if(enabled())latest={text:line.text,at:clock}
      record('friend',line.id)
      return {...line,hold:reading(line.text)}
    },
    // The visitor has smoothed out their footprints on the Moon. Nothing that was
    // said about them stays behind either.
    smooth(){
      walk.trip.forget();latest=null
      if(personal(asking?.id??line?.id))finish(),drop()
    },
    hush(){muted=true;drop();finish()},
    // Opening the guide is asking for company again.
    wake(){muted=false;quiet.clear()},
    // A recording came after the last line. “Say that again” is about that now.
    forget(){latest=null},
    dismiss(){drop();return !!finish()},
    // The voice was given this line and did not say it. Write it after all.
    // Without an id, a line already in writing gets its reading time again.
    write(id){
      if(!line?.shown||(id===undefined?!line.written:line.id!==id))return false
      line.until=Math.max(line.until,clock+reading(line.text));write(line)
      return true
    },
    // The room's scene is playing a recording of its own.
    get playing(){return !!acts.get(room)?.snapshot?.()?.playing},
    // The voice is talking, or about to. A scene waits for this before it plays
    // the recording it has just asked about.
    get voicing(){return live()==='speaking'||line?.given!=null&&!line.begun&&clock-line.given<3},
    // Take back one line that has stopped being true.
    unsay(...ids){if(line&&ids.includes(line.id))drop()},
    overheard:()=>overheard(hearing()??{})?.text??null,
    // Somebody walks here, unless the visitor chose to walk alone.
    get with(){return !!enabled()},
    recap,goodbye:()=>walk.goodbye(room??'Shadow'),
    get asking(){return asking&&{id:asking.id,text:asking.text}},
    get at(){return at&&{...at}},get still(){return still},get clock(){return clock},get quiet(){return muted||quiet.has(room)},
    get speaking(){return !!line?.shown},get saying(){return line?.text??null},
    snapshot:()=>({at:at&&[at.x,at.z],standing:!!stand,line:line?.shown?line.text:null,id:line?.id??null,asking:asking?.id??null,
      doubt,still,room,muted,said:[...walk.said],visited:walk.visited,metres:walk.metres,scene:acts.get(room)?.snapshot?.()??null,lit:body?.lit??0})}
}
export {rooms}
