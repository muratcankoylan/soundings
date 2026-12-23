// Speak to the photographs. A word arrives by keyboard, voice or touch. Where the
// models are unsure, a nod or a shaken head settles it for the visitor.
import {SURE} from './words.js'

// A nod is a swing that goes on: strokes of about the same size, one right after
// the other, along one axis. How large they are says nothing, because a mouse easily
// makes half a turn of the head. Aiming at something ends in ever smaller strokes, and
// whoever compares two prints rests on each of them. After an answer the head must
// come to rest before it can give another.
export const NOD='Nod or shake your head: look up and down twice, or left and right.'
// The answer that is on its way lights up, so that nobody wonders whether a nod is seen.
export function nodding(node,said){
  for(const b of node.querySelectorAll('button'))b.classList.toggle('half',b.value===said)
}
export function gesture({swing=.05,strokes=3,alike=.4,longest=.8,seconds=3,rest=.3}={}){
  let seen=[],ready=true,half=null
  // Where the last swing on one axis turned, as [where, when]. It ends with the
  // stroke that is still on its way.
  function corners(axis){
    const [first]=seen,near=swing*.1
    let low=[first[axis],first[0]],high=low,out=null,far=null,way=0
    for(const s of seen){
      const x=s[axis],now=[x,s[0]]
      if(!way){
        // Not yet on its way: the swing begins where the head last stood still.
        if(x<low[0]+near)low=[Math.min(x,low[0]),s[0]]
        if(x>high[0]-near)high=[Math.max(x,high[0]),s[0]]
        if(high[0]-low[0]<swing)continue
        way=high[1]>low[1]?1:-1;out=[way>0?low:high];far=now
      }else if((x-far[0])*way>0)far=now
      else if(Math.abs(x-far[0])>=swing){out.push(far);way=-way;far=now}
    }
    return out?[...out,far]:[low]
  }
  function swinging(p){
    let n=0,least=Infinity,most=0
    for(let i=p.length-2;i>0;i--){
      const size=Math.abs(p[i][0]-p[i-1][0]),a=Math.min(least,size),b=Math.max(most,size)
      if(a<b*alike||p[i][1]-p[i-1][1]>longest)break
      least=a;most=b;n++
    }
    return {n,size:most,from:p[p.length-2-n]?.[1]??Infinity}
  }
  function span(axis,from=-Infinity){
    let low=Infinity,high=-Infinity
    for(const s of seen)if(s[0]>=from){low=Math.min(low,s[axis]);high=Math.max(high,s[axis])}
    return high-low
  }
  return {
    // Once down and up again has been seen. Whoever asks can say so.
    get half(){return half},
    clear(){seen=[];ready=true;half=null},
    update(t,pitch,yaw){
      seen.push([t,pitch,yaw])
      while(t-seen[0][0]>(ready?seconds:rest))seen.shift()
      if(!ready){
        ready=t-seen[0][0]>rest*.9&&span(1)<swing*.5&&span(2)<swing*.5
        return null
      }
      const up=swinging(corners(1)),side=swinging(corners(2)),axis=up.n>side.n||up.n===side.n&&up.size>side.size?1:2,main=axis===1?up:side
      const clean=main.n>0&&span(3-axis,main.from)<.6*span(axis,main.from),said=axis===1?'yes':'no'
      half=clean&&main.n===strokes-1?said:null
      if(!clean||main.n<strokes)return null
      seen=[];ready=false;half=null
      return said
    }
  }
}

// Answers stay on this device as word -> frame -> [yes, no]. Nothing else is kept.
export function memory(storage,key='soundings.words'){
  let all={}
  try{
    const saved=JSON.parse(storage?.getItem(key)??'{}')
    for(const [word,frames] of Object.entries(saved))for(const [frame,count] of Object.entries(frames))
      if(Array.isArray(count)&&count.length===2&&count.every(n=>Number.isInteger(n)&&n>=0)&&count[0]+count[1]>0)
        (all[word]??={})[frame]=count
  }catch{all={}}
  const keep=()=>{try{storage?.setItem(key,JSON.stringify(all))}catch{}}
  return {
    recall(word,rows){
      const told=new Map()
      for(const [frame,count] of Object.entries(Object.hasOwn(all,word)?all[word]:{}))
        if(rows.has(frame))told.set(rows.get(frame),[...count])
      return told
    },
    save(word,frame,count){
      if(!Object.hasOwn(all,word))all[word]={}
      all[word][frame]=[...count];keep()
    },
    forget(){all={};keep()},
    get count(){return Object.values(all).reduce((n,frames)=>n+Object.values(frames).reduce((m,[y,z])=>m+y+z,0),0)},
    toJSON:()=>all
  }
}

// The sign names Y, N and X, so follow the letter a key types. German keyboards
// swap Y and Z. Without Latin letters, go by where the key sits.
export const pressed=(e,letter)=>/^[a-z]$/i.test(e.key)?e.key.toLowerCase()===letter:e.code==='Key'+letter.toUpperCase()

// Who somebody is cannot be read from a picture. The room answers these words
// from its titles or not at all, for men and women alike.
const persons=/^(?:(?:wo)?m[ae]n|(?:gentle|crew)m[ae]n|girls?|boys?|lad(?:y|ies)|(?:fe)?males?|mothers?|fathers?|mum|dad|wi(?:fe|ves)|husbands?|daughters?|sons?|sisters?|brothers?)$/
export function judges(query,rows){
  const asked=query.parts.map(p=>p.word).find(w=>persons.test(w))??(query.parts.length?null:persons.exec(query.text)?.[0])
  if(!asked)return null
  const titled=new RegExp('\\b'+asked+'\\b','i')
  return rows.some(r=>titled.test(r.label))?null:asked
}

const listens=/\b(?:hear|listen|play|sounds?|radio|recordings?|tapes?|said|say|says)\b/i

export function asking({asked,camera,here,running,send,record,hint,voice=()=>false,storage}){
  const el=id=>document.getElementById(id)
  const form=el('wish'),input=el('word'),sign=el('named'),said=el('said'),about=el('about')
  const settle=el('settle'),which=el('which'),invite=el('invite'),kept=el('kept'),tally=el('tally')
  const touch=matchMedia('(pointer: coarse)').matches
  const head=gesture(),told=memory(storage)
  let rows=null,current=null,note='',until=0,clock=0,typing=false,other=null,inRoom=0,offered=0,used=false,shown=''
  // The companion can put the question in the room's place, and can take a name
  // that no title has. `mine` is what was answered during this visit.
  let handed=false,seek=null,answered=null,mine=new Set()
  const set=(node,text)=>{if(node.textContent!==text)node.textContent=text}
  function say(text,seconds=3.4){note=text;until=clock+seconds}

  function close(){
    if(!typing)return
    typing=false;form.hidden=true;input.value=''
    if(other)other=null;else asked.tease(null)
    el('room').focus({preventScroll:true})
  }
  // Returns false outside this room, so the same key still opens Pause elsewhere.
  // On the Moon the same field is lent out: 'take' gets the text, or null.
  const usual=input.placeholder
  function open({take=null,hint=usual}={}){
    if(!take&&!here()||!running())return false
    other=take;input.placeholder=take?hint:usual
    typing=true;note='';form.hidden=false;sign.hidden=true
    input.value='';input.focus()
    void asked.load()
    return true
  }
  input.oninput=()=>{
    if(other)return
    const book=asked.book,query=book?.find(input.value)
    if(!query?.parts.length||query.parts.some(p=>p.rows&&!p.rows.length)){asked.tease(null);return}
    const answer=book.ask(query)
    while(answer.consult());
    asked.tease(answer.p)
  }
  input.onkeydown=e=>{
    if(e.code==='Escape'){e.preventDefault();e.stopPropagation();close()}
  }
  // Dragging to look around must not swallow a half-typed word. A phone hides its
  // keyboard by blurring the field, so there an empty field closes instead.
  input.onblur=()=>setTimeout(()=>{
    if(!typing||!running())return
    if(!touch)input.focus()
    else if(!input.value.trim())close()
  },0)
  form.onsubmit=e=>{
    e.preventDefault()
    const text=input.value.trim(),lent=other
    close()
    if(lent)lent(text)
    else if(text)send(text);else asked.rest()
  }
  invite.onclick=()=>open()

  // A request to hear something still belongs to the recordings. So does a question
  // typed in Pause when the archive has a reviewed answer for it.
  let archive=false,steering=false,request=0
  // The same words, weighed for somebody who is not in this room.
  async function weigh(text){
    const book=await asked.load(),query=book?.find(text)
    if(!query)return null
    const person=judges(query,asked.rows)
    if(person)return {heard:query.heard,sorry:'I don’t judge who someone is from a picture. No title says “'+person+'”.'}
    if(!query.parts.length)return {heard:query.heard,sorry:query.claim?'Looking alike can’t settle “'+query.heard+'”.':'The photographs don’t know “'+query.heard+'”.'}
    if(query.parts.some(p=>p.rows&&!p.rows.length))return {heard:query.heard,sorry:'No title here mentions “'+query.heard+'”.'}
    rows??=new Map(asked.frames.map((frame,i)=>[frame,i]))
    const answer=book.ask(query,told.recall(query.text,rows)),row=id=>rows.get(id.toUpperCase())??-1
    while(answer.consult());
    return {heard:query.heard,feeling:answer.feeling,row,chance:id=>answer.p[row(id)]??0,all:answer.p.reduce((n,p)=>n+(p>=.5),0)}
  }
  async function take({text='',path=[]}){
    const token=++request
    if(here()&&running()&&seek?.(text)){archive=false;used=true;return true}
    const reviewed=path?.length>0&&(archive||text.trim().split(/\s+/).length>3)
    archive=false
    if(!here()||listens.test(text)||reviewed)return false
    const book=await asked.load()
    if(!book||!here()||token!==request||!running())return false
    const query=book.find(text)
    if(!query)return false
    used=true
    const person=judges(query,asked.rows)
    if(person){
      current=null;asked.rest()
      say('I don’t judge who someone is from a picture. No title here says “'+person+'”.'+(/m[ae]n$|male/.test(person)?' Try “astronaut”.':''),7)
      record('word',{known:false})
      return true
    }
    // Prints that came for the last word must not seem to answer this one.
    if(!query.parts.length){
      current=null;asked.rest()
      say(query.claim?'Looking alike can’t settle “'+query.heard+'”.':'The photographs don’t know “'+query.heard+'”.',4.5)
      record('word',{known:false})
      return true
    }
    const missing=query.parts.find(p=>p.rows&&!p.rows.length)
    if(missing){
      current=null;asked.rest()
      const name=query.parts.every(p=>p.rows&&!p.rows.length)?query.heard:missing.word[0].toUpperCase()+missing.word.slice(1)
      say('No title here mentions “'+name+'”.',4.5)
      record('word',{known:false})
      return true
    }
    rows??=new Map(asked.frames.map((frame,i)=>[frame,i]))
    const answer=book.ask(query,told.recall(query.text,rows))
    if(!asked.call(answer,camera))return false
    current=answer;note='';handed=false;head.clear()
    // Somebody answered this before the visit began. Nobody knows who.
    answer.before=new Set([...answer.told].filter(([i,[yes]])=>yes&&!mine.has(answer.text+'/'+asked.frames[i])).map(([i])=>i))
    record('word',{known:true,feeling:answer.feeling})
    return true
  }
  // A visitor answers for the print they look at. The companion can also name one.
  function reply(yes,index=-1){
    const print=index>=0?{index,frame:asked.frames[index]}:asked.held
    if(!current||current.seats||!print||asked.age<1)return false
    const result=asked.answer(yes,index)
    if(!result)return false
    mine.add(current.text+'/'+print.frame)
    told.save(current.text,print.frame,current.told.get(print.index))
    say((yes?'You said yes.':'You said no.')+(result.moved?' The ones like it are thinking again.':''))
    record('settled',{frame:print.frame,yes,moved:result.moved})
    answered?.(yes,print.index)
    return true
  }
  addEventListener('keydown',e=>{
    if(!running()||!asked.out||e.repeat||e.ctrlKey||e.metaKey||e.altKey||e.target===input)return
    const yes=pressed(e,'y')
    if(yes||pressed(e,'n')){if(reply(yes))e.preventDefault()}
    else if(pressed(e,'x'))dismiss()
  })
  settle.querySelector('.how').textContent=NOD
  for(const button of settle.querySelectorAll('button'))button.onclick=()=>{
    reply(button.value==='yes');el('room').focus({preventScroll:true})
  }

  function remember(){
    const n=told.count
    kept.hidden=!n
    set(tally,n===1?'The photographs remember one answer on this device.':'The photographs remember '+n+' answers on this device.')
  }
  el('keep').onclick=()=>{
    const url=URL.createObjectURL(new Blob([JSON.stringify(told,null,2)],{type:'application/json'}))
    const link=document.createElement('a')
    link.href=url;link.download='soundings-answers.json';link.click()
    setTimeout(()=>URL.revokeObjectURL(url),60_000)
  }
  el('forget').onclick=()=>{told.forget();mine.clear();remember()}

  function describe(){
    const print=asked.held,alone=asked.lone>=0
    if(asked.kept>=0)return [asked.rows[asked.kept].label,'']
    if(clock<until)return [note,'']
    if(!asked.out||!current)return ['','']
    if(current.seats)return [asked.selectedLabel??'','']
    if(alone)return ['Probably not here.',print&&asked.age>1&&!handed?'Unless this is it?':'']
    if(!print||!asked.settled)return ['','']
    const answers=current.told.get(print.index)
    const visitors=!answers?'':answers[0]&&answers[1]?'Visitors disagree.':answers[0]?'A visitor said yes.':'A visitor said no.'
    const open=print.chance<SURE&&!(answers&&!(answers[0]&&answers[1]))
    return [print.title+(visitors?'  ·  '+visitors:''),open&&!handed?current.feeling?'Does it fit?':'Is this it?':'']
  }
  function update(dt){
    clock+=dt
    const inside=here()
    if(!inside){close();inRoom=0}else inRoom+=dt
    if(asked.out&&!inside)asked.rest()
    if(!asked.out&&!asked.moving)current=null
    invite.hidden=!touch||!inside||typing
    if(inside&&!used&&!touch&&offered<3&&inRoom>1.6&&inRoom-dt<=1.6){
      offered++;hint('Ask the photographs for something. Press / and type a word'+(voice()?', or hold V and say it.':'.'),9)
    }
    const [line,question]=describe(),name=asked.out&&current?(current.seats?current.heard:'“'+current.heard+'”'):''
    sign.hidden=typing||!name&&!line
    set(said,name);set(about,line);set(which,question)
    settle.hidden=!question
    document.body.classList.toggle('asking',typing||!sign.hidden)
    const print=asked.held
    const move=!steering&&!handed&&!current?.seats&&head.update(clock,camera.rotation.x,camera.rotation.y)
    nodding(settle,question?head.half:null)
    // A print the models are sure of asks nothing. A visitor may still say no to it.
    if(move&&print&&(question||move==='no'&&asked.settled))reply(move==='yes')
    shown=line
  }
  function dismiss(){
    ++request
    asked.rest()
    current=null;note='';handed=false;head.clear()
  }
  function present(heard,seats,roles){
    if(typing||!here()||!running())return false
    const answer={heard,seats,roles,settled:true}
    if(!asked.call(answer,camera))return false
    ++request
    current=answer;used=true;note='';handed=false;head.clear()
    return true
  }
  remember()
  return {open,take,weigh,update,present,dismiss,reply,say,get out(){return asked.out},
    get current(){return current},
    // While the companion asks, the room keeps the word and the title on show
    // and leaves the nod to the companion.
    hand(value){if(handed!==!!value){handed=!!value;head.clear()}},
    // Another exhibit may answer a sentence before the word table does.
    set seek(value){seek=value},
    // Told about every answer, whoever asked the question.
    set answered(value){answered=value},
    // Somebody else explains how to ask, so the room need not print it as well.
    greet(){used=true},
    get question(){return !settle.hidden},steer(value){
      if(steering!==value){head.clear();steering=value}
    },defer(){archive=true},pause(){++request;close();remember()},
    get typing(){return typing},
    snapshot:()=>({word:current?.text??null,feeling:!!current?.feeling,typing,line:shown,out:asked.out,moving:asked.moving,
      settled:asked.settled,count:asked.count,lone:asked.lone,held:asked.held,answers:told.count})}
}
