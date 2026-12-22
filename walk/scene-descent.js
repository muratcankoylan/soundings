import {tidy} from './friend-talk.js'

// The two of you walk side by side along the rail. One sentence comes along.
// The companion keeps a little ahead, steps away from words it does not
// trust, and stops at the first tape the machine left without any. There it
// asks. What the visitor writes stays on that tape for the rest of the visit.
const edge=1.1,start=-10.7,far=-29.4
const oddities={'radio-1-13-369000-7979520':'descent.raja','radio-2-23-369000-7986176':'descent.car'}
// Second by its words, ninety-fifth by its sound. Only that order shows it.
const lookalike='radio-1-26-369000-8024576'
// The archive's own score of a caption against the printed line, as distance.
export const unlike=row=>!row?.match||!row.captioned?0:Math.max(0,Math.min(1,(.7-row.line)/.22))
export const blank=(row,notes)=>!!row?.match&&!row.captioned&&!notes.has(row.id)
// The nearest sleeve without words on this side. Three steps is close enough
// to be seen from here, and the way they are walking comes first.
export function awaiting(order,at,dir,notes,skip){
  if(at==null)return null
  for(let k=0;k<4;k++)for(const i of [at+2*k*dir,at-2*k*dir])
    if(blank(order[i],notes)&&!skip.has(order[i].id))return i
  return null
}
export const written=text=>String(text??'').replace(/[\u0000-\u001f<>]+/g,' ').replace(/\s+/g,' ').trim().slice(0,90)

// In the guide's box a question is for the guide, not for the tape.
export const inquiry=text=>/\?\s*$/.test(text)||/^(?:what|who|where|why|how|when|which|can you|can we|could you|tell me)\b/.test(tidy(text))||command(text)!=null

export function command(text){
  const s=tidy(text)
  if(/\b(?:tapes?|sleeves?|them|these|bank|recordings?)\b/.test(s)&&/\b(?:sort|order|switch|arrange|resort)\b/.test(s)||/^(?:sort|order|switch)\b.*\b(?:sound|words?|captions?)$/.test(s))
    return /\bsounds?\b(?!.*\b(?:words?|captions?|lines?)\b)/.test(s)?'sort sound':/\b(?:words?|captions?|lines?|text)\b/.test(s)?'sort line':'sort'
  if(/\b(?:far|other) end\b|\bend of (?:the|this) (?:room|aisle|hall|rails?|corridor)\b/.test(s))return 'far'
  if(/\b(?:no|without|missing|blank|empty) (?:a |any )?(?:captions?|words?|paper|tapes?|text)\b/.test(s)&&/^(?:which|where|show|find|take|go|bring|lead|is there|are there|play)\b/.test(s))return 'blank'
  if(/^(?:please )?(?:can (?:i|we|you) |let me |id like to )?(?:play|hear|listen to|repeat)\b.*\b(?:this|that|nearest|closest|next)\b(?: \w+)?(?: again)?$/.test(s)&&!/\balarm\b/.test(s))return 'play'
  return null
}

export function scene(kit){
  const {friend,wings,el,reduced}=kit,bank=wings.bank,sing=bank.sing
  let phase='idle',time=0,breath=0,dir=-1,lastZ=null,stop=null,skip=new Set(),asked=new Set(),mine=null
  let order=null,quietUntil=0,clock=0,reach=2,runs=0,offered=false,field=null,open=null,seen=0,passes=0,steps=0,lastRow=null,visited=false,greeted=null
  const to=next=>{phase=next;time=0}
  const row=()=>sing.state?.row??null

  // One line, in a silence the sentence makes for it.
  function whisper(id,hold=3.4){
    if(friend.asking||friend.speaking||sing.resting||clock<quietUntil||friend.walk.said.has(id))return false
    if(!sing.state?.sounding&&breath<.6)return false
    quietUntil=clock+hold+9
    sing.hush(hold+.7,()=>friend.say(id,{hold}))
    return true
  }

  // A line to write on, under the question. Enter or a tap reaches it.
  function paper(){
    if(field)return field
    const form=document.createElement('form'),input=document.createElement('input')
    form.hidden=true;form.id='friend-write';form.autocomplete='off'
    form.style.cssText='pointer-events:auto;margin:.5em 0 0'
    Object.assign(input,{type:'text',maxLength:90,spellcheck:false,enterKeyHint:'done'})
    input.setAttribute('aria-label','What do you hear?')
    input.style.cssText='width:100%;min-height:44px;padding:4px 0;border:0;border-bottom:1px solid #c9e9dd99;border-radius:0;background:none;color:#ffd9bd;font:italic clamp(18px,1.5vw,23px)/1.3 Georgia,serif;text-shadow:inherit;outline-offset:6px'
    form.append(Object.assign(document.createElement('style'),{textContent:style}),input);el('friend').append(form)
    input.oninput=()=>{if(open)sing.draft(open.id,input.value)}
    input.onfocus=()=>{input.placeholder='Then press Enter'}
    input.onblur=()=>{input.placeholder=prompt()}
    input.onkeydown=e=>{
      e.stopPropagation()
      if(e.key==='Escape')home()
    }
    form.onsubmit=e=>{
      e.preventDefault()
      const next=open&&receive(input.value)
      home()
      if(next){friend.dismiss();friend.say(next,{hold:2.6})}
    }
    // The guide's box is another way to answer. The paper follows it too.
    el('guide-query').addEventListener('input',e=>{if(open)sing.draft(open.id,e.target.value)})
    window.addEventListener('keydown',e=>{
      if(!open||form.hidden||e.key!=='Enter'||e.repeat||e.target.closest?.('input,textarea,button,dialog,a'))return
      e.preventDefault();input.focus()
    })
    return field={form,input}
  }
  const style='#friend-write input::placeholder{color:#f3dfc9;opacity:.92}#friend-write input:focus{outline:none;border-bottom:2px solid #ffb98c}'
  const prompt=()=>matchMedia('(hover:none)').matches?'Tap here and write it down':'Press Enter and write it down'
  const home=()=>kit.camera&&el('room').focus({preventScroll:true})
  function question(tape){
    open=tape
    const {form,input}=paper()
    friend.ask({id:'descent.ask',text:'The machine wrote nothing here. What do you hear?',seconds:80,
      // A nod while reading the sleeve is not an answer to this one.
      yes(){setTimeout(()=>{if(open===tape)question(tape)});return null},
      no(how){
        if(how==='head'){setTimeout(()=>{if(open===tape)question(tape)});return null}
        return close('descent.blank')
      },
      unsure:()=>close('descent.unsure'),silence:()=>{close();return null},words:text=>inquiry(text)?false:receive(text)})
    el('friend-ask').hidden=true
    form.hidden=false;input.placeholder=prompt()
  }
  function close(line=null){
    if(field){field.form.hidden=true;if(document.activeElement===field.input)home();field.input.value=''}
    open=null;stop=null
    sing.draft(null);sing.pin(false);sing.limit(4)
    if(phase==='ask')to('walk')
    return line
  }
  function receive(text){
    const words=written(text),tape=open
    if(!tape||!words)return false
    const note=sing.write(tape.id,words)
    close()
    if(!note)return false
    mine={id:tape.id,note};sing.pin(true)
    sing.hush(2.8)
    kit.record('descent-words',tape.id)
    to('said')
    return 'descent.yours'
  }

  function beside(me){
    const s=sing.state
    if(me.z<far){visited=true;return {x:.5,z:-31.75}}
    if(!s?.row)return me.z>start-.6?{x:edge,z:start}:null
    const side=s.at%2?1:-1,sleeve=i=>-8-3.22-(i>>1)*.399
    if(stop!=null){
      // Beside the empty sleeve, on the far side of it from the visitor.
      const off=Math.abs(sleeve(stop)-me.z)>.3?Math.sign(sleeve(stop)-me.z):dir
      return {x:(stop%2?1:-1)*edge,z:sleeve(stop)+off*.36}
    }
    const z=sleeve(s.at)+dir*(.6+.5*unlike(s.row))
    return {x:side*edge,z:Math.abs(z-me.z)<.5&&Math.abs(me.x-side*edge)<.5?me.z+dir*.9:z}
  }
  // `null` hands the lamp back, so keep it close by instead.
  const along=me=>beside(me)??{x:me.x>0?me.x-.7:me.x+.7,z:me.z+dir*.9}
  const walk=()=>friend.go(along,{seconds:3600})
  function lead(){friend.lead([[0,-20],[0,-27],[0,-31.75]],{seconds:90,done:walk})}
  function invite(){
    if(offered||visited||friend.asking)return
    offered=true
    sing.hush(5,()=>friend.ask({id:'descent.end',text:'There’s one long piece of tape at the far end. Shall we go and stand there?',
      yes(){sing.speak();lead();return 'descent.lead'},no:()=>'descent.free',words:null}))
  }

  return {rooms:['The Descent'],
    enter(again){
      if(el('alone').checked)return
      friend.hold({radio:true})
      dir=-1;lastZ=null;breath=0
      walk()
      sing.hold(!again)
      if(again){to('walk');if(sing.notes.size)friend.say('descent.back',{after:1})}
      else{to('greet');friend.wave(3)}
    },
    leave(){
      close();mine=null
      sing.hold(false);sing.carry(null);sing.hang()
      to('idle')
    },
    doubt:()=>phase==='walk'&&sing.state?.sounding?unlike(row()):0,
    hint:()=>sing.uncut.at!=null?null:friend.walk.said.has('descent.hint')?null:'descent.hint',
    idle:()=>friend.walk.said.has('descent.twice')||!row()?.match||!sing.state.sounding?null:'descent.twice',
    hear(text){
      if(sing.uncut.at!=null)return null
      const what=command(text),s=sing.state
      if(!what)return null
      if(what==='far'){visited=false;lead();return 'descent.lead'}
      if(what.startsWith('sort')){
        const mode=what.slice(5)||(bank.stats.mode==='sound'?'line':'sound')
        const done=sing.sort(mode)
        return done==='already'?'descent.already':done?mode==='sound'?'descent.sound':'descent.words':null
      }
      if(what==='blank'){
        const me=kit.walker.pose(),near=sing.order.map((r,i)=>({r,i,z:sing.spot(r.id).z}))
          .filter(o=>blank(o.r,sing.notes)).sort((a,b)=>Math.abs(a.z-me.z)-Math.abs(b.z-me.z))[0]
        if(!near)return null
        asked.delete(near.r.id);skip.delete(near.r.id)
        friend.go({x:(near.i%2?1:-1)*edge,z:near.z},{seconds:60,leave:p=>Math.abs(p.z-near.z)<.5,done:walk})
        return 'descent.quiet'
      }
      if(!s?.row)return 'descent.near'
      const words=sing.caption(s.row)
      if(s.row.match)sing.wake()
      else void Promise.resolve(bank.use({descent:true,kind:'tape',id:s.row.id,index:s.at})).catch(()=>{})
      return {id:'descent.tape',text:s.row.channel+'. '+(words?'The machine wrote “'+words+'”':'The machine wrote nothing.')}
    },
    update(dt,me){
      time+=dt;clock+=dt
      // Company came back in the middle of the room.
      if(phase==='idle'){friend.hold({radio:true});walk();to('walk')}
      const s=sing.state,run=sing.uncut
      if(mine?.from&&(time>14||Math.hypot(me.x-mine.from.x,me.z-mine.from.z)>.22||Math.abs(me.yaw-mine.from.yaw)>.3)){mine.from=null;sing.pin(false)}
      breath=me.busy||friend.speaking?0:breath+dt
      if(lastZ!=null&&Math.abs(me.z-lastZ)>.004*60*dt)dir=me.z<lastZ?-1:1
      lastZ=me.z
      // Signature two. Nobody talks. Then one sentence, after a breath.
      if(run.at!=null||run.pending){
        if(phase!=='uncut'){
          close();friend.dismiss();sing.speak();visited=offered=true
          walk()
          runs=bank.stats.runs??0
          to('uncut')
        }
        return
      }
      if(phase==='uncut'){
        // One line, a breath after the tape. Walking off early earns none.
        if((bank.stats.runs??0)>runs&&!friend.walk.said.has('descent.six'))friend.say('descent.six',{after:1.3,hold:6})
        // They have just heard what this would explain.
        friend.walk.said.add('fact.alarmMonitor.0')
        return to('walk')
      }
      if(phase==='greet'){
        // The sentence starts under their feet once the invitation is out.
        if(greeted==null&&time<14){
          if(breath>.7&&time>.8){friend.say('descent.come',{hold:4.2});greeted=clock}
          return
        }
        if(clock-greeted<2.4)return
        sing.hold(false);quietUntil=clock+7
        return to('walk')
      }
      if(!s)return
      if(s.passes>seen&&s.sounding)passes++
      seen=s.passes
      if(s.sounding&&s.row!==lastRow){lastRow=s.row;steps++}
      // The tapes were hung in another order. Whoever waited, waits elsewhere.
      if(order!==sing.order){order=sing.order;if(phase==='walk')stop=null}
      if(phase==='walk'){
        const next=asked.size<2&&s.row?.match?awaiting(sing.order,s.at,-dir,sing.notes,skip):null
        if(next!==stop&&(next!=null||stop!=null)){
          // It waits at the empty sleeve until the visitor has gone past.
          if(next!=null)stop=next
          else if(Math.abs(sing.spot(sing.order[stop].id).z-me.z)>1.3){skip.add(sing.order[stop].id);stop=null}
        }
        if(blank(s.row,sing.notes)&&!asked.has(s.row.id)&&asked.size<2&&s.passes>0&&s.stay>3&&me.still>.4&&!friend.asking&&!sing.resting){
          const tape=s.row
          asked.add(tape.id);stop=s.at;reach=Math.abs(sing.spot(tape.id).z-me.z)+1.3
          friend.unsay('descent.same','descent.come')
          sing.pin(true);sing.limit(99)
          to('ask')
          sing.hush(kit.escort?.connected?9:4.6,()=>{if(phase==='ask')question(tape)})
          return
        }
        if((passes>0||steps>3)&&whisper('descent.same',3.4))return
        const odd=oddities[s.row?.id]
        if(odd&&s.stay>1.6&&s.passes>0&&whisper(odd,4))return
        if(s.row?.id===lookalike&&bank.stats.mode==='line'&&s.stay>1.4&&whisper('descent.close',4.4))return
        if(s.row&&!s.row.match&&bank.stats.mode==='sound'&&steps>0&&s.stay>1&&breath>.8&&me.z<-17&&!friend.walk.said.has('descent.gone')&&!friend.asking)
          friend.say('descent.gone',{hold:4.4})
        else if(!offered&&friend.walk.said.has('descent.gone')&&breath>2.4)invite()
      }else if(phase==='ask'){
        const tape=open??sing.order[stop]
        const spot=tape&&sing.spot(tape.id)
        if(!spot||Math.abs(spot.z-me.z)>reach){friend.dismiss();close();to('walk')}
      }else if(phase==='said'&&time>2.9){
        // By the machine's words this tape belongs with the silent ones. The
        // light runs down the rail after it and carries it back.
        sing.pin(false);sing.carry(mine.id)
        friend.go(()=>({x:(sing.state?.at%2?1:-1)*edge,z:sing.z-.34}),{seconds:60,done:walk})
        if(bank.stats.mode==='sound'){
          sing.hush(3.8,()=>friend.say('descent.fell',{hold:3.4}))
          sing.drop();to('fall')
        }else to('fetch')
      }else if(phase==='fall'&&!sing.turning&&time>6.4)to('fetch')
      else if(phase==='fetch'){
        if(mine.note.beside){sing.refile();to('bring')}
        else{
          sing.hang();sing.carry(null)
          sing.hush(4.6,()=>friend.say('descent.alone',{hold:4.4}))
          walk();to('compare')
        }
      }else if(phase==='bring'&&!sing.turning&&time>3){
        const spot=mine.spot=sing.spot(mine.id)
        sing.carry(null)
        friend.go({x:spot.side*edge,z:spot.z-.36},{seconds:90,done:walk})
        // Close by, the paper stays on their tape until they move. Otherwise
        // the light waits there.
        if(Math.abs(spot.z-me.z)<2.2){mine.from={...me};sing.pin(true);to('follow')}
        else{sing.hush(4.4,()=>friend.say('descent.move',{hold:4.2}));to('follow')}
      }else if(phase==='follow'){
        const near=Math.abs(mine.spot.z-me.z)<1.2
        if(near&&time>.6&&!friend.speaking&&!sing.resting){sing.hush(4.4,()=>friend.say('descent.compare',{hold:4.2}));to('compare')}
        else if(time>50){walk();to('walk');quietUntil=clock+4}
      }else if(phase==='compare'&&(time>16||s.row?.id===mine.note.beside&&s.passes>0)){
        walk();to('walk');quietUntil=clock+12
        invite()
      }
    },
    snapshot:()=>({phase,at:sing.state?.at??null,row:row()?.channel??null,sounding:!!sing.state?.sounding,passes:sing.state?.passes??0,
      phrase:sing.state?.phase??null,stop,asked:asked.size,open:open?.channel??null,mine:mine&&{...mine.note,spot:mine.spot??null},run:sing.uncut.at,gap:!!sing.uncut.gap,mode:bank.stats.mode})
  }
}
