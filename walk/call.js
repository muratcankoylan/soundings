import {tidy} from './friend-talk.js'
import {lines} from './friend-lines.js'
import {zOf,reply as last} from './passage.js'

// Your call. Somebody asks Houston a question on tape, and the visitor gets the
// five seconds between two printed lines. The marks in the passage are the seconds, the
// wall of the hall is the page, and its answer stays blank until the visitor
// has given one. Nothing here scores an answer or calls it right.
const cuts={
  code:'radio-2-13-369000-8168448',again:'radio-2-13-369000-8198656',
  request:'radio-2-13-369000-8456192',reply:'radio-2-13-369000-8535552'}
const page='PRINTED PAGE 312'
const request='Give us a reading on the 1202 PROGRAM ALARM.'
export const wait=5
const apart=1.89,paired=3.04,asked=2.56,answered=2.24
// Tape seconds after 102:38:30 in which two other desks talk about the code.
export const around=[7.9,14.9]
const breath=2.4,passes=5
export const desks=['GUIDANCE','FLIGHT','CAPCOM','RELAY']
const deskX=i=>4.32-2.88*i
export const deskNear=x=>Math.max(0,Math.min(3,Math.floor((5.76-x)/2.88)))

// What a visitor might say to a request for a reading. Anything else, even a
// question about the alarm, goes on to the ordinary guide.
const lead='(?:(?:oh|um|uh|well|okay|ok|roger|houston|flight|eagle|apollo 11|this is houston|i say|id say|i would say|say|tell them|its|it is|its a|thats a|were|we are|you are|youre|theyre|my call is|i think|i think its) )*'
const tail='(?: (?:on that|on the|for|with) (?:alarm|landing|it|that))?(?: (?:houston|eagle|flight|please|for landing|over|i think|i guess))*'
const refuse=new RegExp('^'+lead+'(?:no go|nogo|not go|no go no go|abort|abort abort|abort the landing|turn back|turn around|come back|come home|hold|hold off|wait|dont land|do not land|dont go|get out|get out of there|negative|too risky|not safe)'+tail+'$')
const agree=new RegExp('^'+lead+'(?:go|go go|go go go|a go|go ahead|go for it|go on|go for landing|keep going|keep(?: on)? landing|continue landing|carry on|continue|land|land it|proceed|affirmative|all good|its fine|fine)'+tail+'$')
export function verdict(text){
  const s=tidy(text)
  return refuse.test(s)?'no go':agree.test(s)?'go':null
}

// One lamp goes out for every second that has passed.
export const lamps=t=>Array.from({length:wait},(_,i)=>t<i+1?1:0)

// The words a machine wrote for the desk in front of the visitor, lit as they
// come round. `from` and `to` are tape seconds after 102:38:30.
const heard=[
  [{from:8.69,to:13.9,parts:[[8.69,'1202 alarm. It’s executive overflow.'],[11.86,'If it does not occur again, we’re fine.']]}],
  [{from:7.98,to:10.6,parts:[[7.98,'What’s a 1202? 1202 alarm.']]},{from:10.67,to:13.49,parts:[[10.67,'1202 alarm. What’s that?']]}],
  [{from:9.52,to:10.67,parts:[[9.52,'1202 alarm.']]}],[]]
const tapes=['HR1.21','HR1.08','HR1.15','HR2.13']
export function witness(desk,t){
  const said=heard[desk].find(w=>t>=w.from-.05&&t<w.to+.6)
  return {head:'THE MACHINE’S CAPTION   ·   '+tapes[desk]+' '+desks[desk]+'   ·   102:38:'+Math.floor(30+t),desk,
    lines:said?said.parts.map(([at,text])=>({text,lit:t>=at?1:.3})):[],
    silent:!said}
}
const wanted=[2.6,1.5]
const talking=(desk,t)=>heard[desk].some(w=>t>=w.from&&t<w.to)

export function yourCall({stage,friend,where,record=()=>{},steered=()=>false,asking=()=>false,busy=()=>false,echo=null,after=()=>{}}){
  let phase='armed',time=0,own=0,mark=null,z=null,crossed=false,put=false,pass=0,playing=false,gap=0
  let spent=[0,0],told=new Set(),from=null,silent=false,turned=0,lastSecond=-1,walked=0,lapses=0
  const calls=[],marks=stage.marks
  const live=()=>!['armed','lapsed','done','declined'].includes(phase)
  // Every wait that belongs to the recording runs on the audio clock. A walk
  // without sound still gets its five seconds, from the frame clock.
  const start=at=>{mark=at==null?{at:own,clock:()=>own}:{at,clock:()=>stage.clock}}
  const since=()=>mark?mark.clock()-mark.at:-1
  function to(next){phase=next;time=0}
  function play(name,list){
    mark=null
    const ticket=phase
    void Promise.resolve(stage.cue('call '+name,list)).then(at=>{if(phase===ticket&&!mark)start(at)},()=>{})
  }
  // The page does not wait for a tape that will not come.
  const ready=()=>{if(!mark&&time>2.4)start(null);return !!mark}
  const mine=()=>{
    const said=calls.filter(c=>c.value).map(c=>c.value.toUpperCase())
    return said.length?(said.length>1?'YOUR CALLS   ·   ':'YOUR CALL   ·   ')+said.join(',   THEN   '):''
  }
  const line=(second,who,text,more={})=>stage.show({head:'102:38:'+second+'   ·   '+who+'   ·   '+page,lines:text?[{text,lit:1}]:[],calls:mine(),...more})

  function attend(){friend.hold({exhibits:true,radio:true})}
  // Ahead of the visitor, at the dark mark while there is still a way to it.
  function ahead(){
    friend.go(me=>({x:me.x>.35?-.72:.72,z:Math.min(22.3,Math.max(zOf(last),me.z+1.75))}),{seconds:600})
  }
  function begin(how){
    calls.length=0;told=new Set();spent=[0,0];pass=0;playing=false;put=false;crossed=how!=='passage'
    stage.open();attend();ahead()
    record('call',{begin:how})
    to('pair')
    play('pair',[{id:cuts.code,at:0},{id:cuts.again,at:apart}])
    line(30,'CDR','')
  }
  function quiet(){
    marks.clear();stage.close();friend.hold(null);friend.come()
    playing=false;mark=null
  }
  // Walking away is an answer nobody has to explain. Before the request it
  // can still start again. After it, the answer waits on the wall.
  function lapse(){
    if(!live())return
    const fresh=phase==='pair'||phase==='wait'
    if(asking()?.startsWith('call.'))friend.dismiss()
    friend.unsay('call.on','call.flight','call.guidance','call.fresh','call.back')
    const next=phase==='offer'?'declined':fresh?'armed':phase==='back'||phase==='page'?'done':'lapsed'
    quiet();echo?.stop()
    record('call',{lapse:phase})
    if(next==='lapsed')lapses++
    to(next)
  }
  function reveal(){stage.seal(false)}
  function decline(){quiet();to('declined')}

  // The visitor's word goes on Houston's empty line, in the visitor's colour.
  function sign(more={}){
    const value=calls.at(-1)?.value
    line(53,'HOUSTON','',{blank:true,...more,...value?{calls:'YOUR CALL',lines:[{text:value==='go'?'Go.':'No go.',lit:1,mine:true}]}:{}})
  }
  function take(value,how){
    calls.push({value,how})
    record('call',{value,how})
    if(phase==='request'){
      sign({lamps:lamps(since())})
      walked=0
      return how==='walk'?'call.walked':'call.taken'
    }
    sign();to('beat')
    return null
  }
  function ask(id){
    put=true
    friend.ask({id,choices:['go','no go'],seconds:id==='call.second'?34:46,text:lines[id].text,
      yes:how=>take('go',how),no:how=>take('no go',how),
      words:text=>{const v=verdict(text);return v?take(v,'words')??true:false},
      unsure(){calls.push({value:null,how:'unsure'});if(phase==='second'){to('beat');return null}return 'call.unsure'},
      silence(){if(phase==='second'){to('beat');return null}lapse();return null}})
  }

  function enter(name){
    if(!live())return
    if(name!=='Investigations'&&name!=='Twenty-three seconds')return lapse()
    // The hall and its passage are two rooms to the companion and one scene here.
    attend()
    if(phase==='page')return
    // Back in the passage, the marks underfoot ask in their own way.
    if(phase==='offer'){if(name==='Investigations'){quiet();to('armed')}return}
    if(phase==='tapes'||phase==='second')beside()
    else ahead()
    if(put&&!calls.length)ask('call.ask')
    if(phase==='second')ask('call.second')
  }
  function beside(){
    const want=spent[1]<wanted[1]?1:0
    friend.go(me=>({x:deskX(want)-.62,z:Math.min(22.3,Math.max(16.4,me.z+1.5))}),{seconds:600})
  }

  function underfoot(me,room){
    const s=Math.round((me.z-zOf(0))/.182)
    if(room==='Investigations'&&s!==lastSecond&&s>=0&&s<24){
      const step=lastSecond<0||lastSecond>23?s:lastSecond+Math.sign(s-lastSecond)
      for(let i=step;i!==s;i+=Math.sign(s-step))marks.flare(i)
      marks.flare(s)
    }
    lastSecond=s
  }

  function update(dt,me){
    time+=dt;own+=dt
    const before=z,room=where()
    z=me.z
    if(before==null)return
    underfoot(me,room)
    if(live()&&(!stage.free||steered()))return lapse()
    const inHall=room==='Twenty-three seconds'
    if(['armed','declined','lapsed'].includes(phase)){
      // The marks ask again, but nobody is asked a third time.
      if(room==='Investigations'&&stage.sealed&&lapses<2&&!steered()&&stage.free&&!asking()&&before<zOf(0)&&z>=zOf(0)&&z-before<1)begin('passage')
      else if(phase==='armed'&&inHall&&stage.sealed&&stage.free&&!steered()&&!asking()&&z<18.8&&stage.heard<.5){
        // Somebody who came another way finds the blank line, and is asked.
        stage.open();line(53,'HOUSTON','',{blank:true})
        put=false;from=z;to('offer')
      }
      return
    }
    if(!live())return
    if(phase==='offer'){
      if(!put&&time>1.2&&!busy()&&!friend.speaking){
        put=true
        friend.ask({id:'call.offer',text:lines['call.offer'].text,yes(){begin('hall');return null},
          no(){decline();return 'call.later'},silence(){decline();return null},seconds:14})
      }
      // The offer was sent away. Give the wall back.
      if(put&&asking()!=='call.offer')return decline()
      if(z-from>3.4||!put&&time>7){friend.dismiss();decline()}
      return
    }
    if(z>=zOf(18))crossed=true

    if(phase==='pair'){
      if(!ready())return
      const t=since()
      marks.hold(0,t<apart-.3?1:0);marks.hold(2,t>=apart&&t<paired+.1?1:0)
      if(t>=apart&&!told.has('again')){told.add('again');line(32,'LMP','1202.')}
      else if(t>=0&&!told.has('code')){told.add('code');line(30,'CDR','It’s a 1202.')}
      if(t>paired+.4){marks.clear();marks.hold(18,crossed?0:.6);to('wait')}
    }else if(phase==='wait'){
      if(crossed){
        marks.clear()
        to('request');put=false
        play('request',[{id:cuts.request,at:0}])
      }else if(time>6.5&&!told.has('on')&&me.still>1.5){told.add('on');friend.say('call.on')}
    }else if(phase==='request'){
      if(!ready())return
      const t=since(),lit=lamps(t)
      lit.forEach((v,i)=>marks.hold(18+i,v))
      if(!calls.length)line(48,'CDR',request,{lamps:lit})
      else sign({lamps:lit})
      if(!put&&t>=asked+.12){ask('call.ask');from=z;walked=0}
      if(calls.length){
        if(t>wait+1&&!friend.speaking){marks.clear();to('tapes');gap=.9;beside()}
        return
      }
      if(!put)return
      // The question was dismissed or another one took its place.
      if(asking()!=='call.ask')return lapse()
      walked=Math.max(0,z-from)
      // Walking on is an answer too, once the question has been asked and the
      // five lights are out.
      if(t>wait+.7&&walked>2.2&&me.still<.3&&!steered()){friend.answer(true,'walk');return}
      if(t>wait+1.6&&!told.has('fresh')&&asking()==='call.ask'){
        told.add('fresh')
        friend.say({id:'call.ask',text:lines['call.fresh'].text},{hold:40})
      }
    }else if(phase==='tapes'){
      if(!inHall||z<14.2){
        if(!told.has('hall')&&!friend.speaking){told.add('hall');friend.say('call.hall')}
        if(playing){stage.stop();playing=false;time=0;gap=1}
        if(time>50)lapse()
        return
      }
      const desk=deskNear(me.x)
      if(!playing){
        const next=spent[1]<wanted[1]?'flight':spent[0]<wanted[0]?'guidance':null
        if(!next||pass>=passes){
          if(time>.7&&!friend.speaking){to('second');ask('call.second')}
          return
        }
        if(!told.has(next)&&!friend.speaking&&time>.5){told.add(next);friend.say('call.'+next,{hold:next==='flight'?4.6:5.2});beside();return}
        if(time<gap||friend.speaking)return
        playing=true;pass++;time=0;silent=false
        stage.run(around[0],around[1],desk)
        return
      }
      let t=stage.met
      if(t==null||silent){
        // No sound yet, or none at all. Then the captions still go round.
        if(time<3)return
        if(!silent){silent=true;stage.stop()}
        t=around[0]+time-3
      }
      stage.mix(me.x)
      stage.show({...witness(desk,t),calls:mine()})
      if(desk<2&&talking(desk,t))spent[desk]+=dt
      if(t>=around[1]-.03){
        stage.stop();playing=false;time=0;gap=breath
        // Between the tapes, the question that is still open.
        line(53,'HOUSTON','',{blank:true})
      }
    }else if(phase==='second'){
      if(time<.1)line(53,'HOUSTON','',{blank:true})
      if(!asking()&&time>1)to('beat')
    }else if(phase==='beat'){
      if(time>.9&&(!friend.speaking||time>5&&!friend.voicing)){to('reply');play('reply',[{id:cuts.reply,at:0}])}
    }else if(phase==='reply'){
      if(!ready())return
      const t=since()
      if(t<0)return
      if(!told.has('reply')){told.add('reply');reveal();record('call',{reply:mine()});void echo?.load?.()}
      marks.hold(last,1)
      stage.show({head:'102:38:53   ·   HOUSTON   ·   '+page,calls:mine(),shown:Math.min(1,.04+t/answered),
        lines:[{text:'Roger. We got - We’re GO on that alarm.',lit:1}]})
      if(t>answered+1.2&&!told.has('beside')){told.add('beside');friend.say(mine().length?'call.beside':'call.page312')}
      if(t>answered+2.4&&!friend.speaking&&told.has('beside')){to('back');void echo?.play()}
    }else if(phase==='back'){
      // The same alarm, from the page behind the visitor. Then the companion.
      if(echo?.playing)return
      if(time<(echo?.pending?4:.2))return
      echo?.stop()
      stage.page(0,true)
      friend.say('call.back',{hold:7})
      friend.go({x:2.95,z:15.05},{seconds:60})
      marks.clear();turned=0
      to('page')
    }else if(phase==='page'){
      const looking=facing(me,4.04,13.4)
      turned=looking?turned+dt:0
      if(turned>1.1&&!told.has('page')){told.add('page');friend.unsay('call.back');friend.say('call.page',{hold:7});stage.page(1,true);time=20}
      if(told.has('page')?time>28:time>24&&!friend.speaking){
        quiet();to('done');after()
      }
    }
  }
  return {enter,update,lapse,reveal,
    again(){lapse();begin('asked')},
    tapes:Object.values(cuts),get live(){return live()},get phase(){return phase},
    snapshot:()=>({phase,calls:calls.map(c=>[c.value,c.how]),since:since(),spent:spent.map(v=>+v.toFixed(2)),pass,crossed})}
}
// Turned towards something on the wall behind, and close enough to read it.
export function facing(me,x,z,reach=8,angle=.5){
  const dx=x-me.x,dz=z-me.z,d=Math.hypot(dx,dz)
  if(d>reach||d<.3)return false
  return (-Math.sin(me.yaw)*dx-Math.cos(me.yaw)*dz)/d>Math.cos(angle)
}
