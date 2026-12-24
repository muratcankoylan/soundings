import {riddles,riddle} from './riddles.js'
import {tidy,reply} from './friend-talk.js'
import {lines} from './friend-lines.js'

// A piece of one photograph, and a light that grows calm as the visitor comes near it.
// How warm a place is follows from the lookalikes that words.py found, and from how far
// it is along the room.
const K=8,FAR=9,REACH=2.5,BAY=2.4,BAYS=19,STEP=.25
const clamp=(x,lo=0,hi=1)=>Math.min(hi,Math.max(lo,x))

// How many lookalikes lie between each print and this one, counted in both directions.
export function links({near,weight},row){
  const N=near.length/K,back=Array.from({length:N},()=>[]),far=new Uint8Array(N).fill(FAR)
  for(let i=0;i<N*K;i++)if(weight[i])back[near[i]].push(Math.floor(i/K))
  far[row]=0
  const queue=[row]
  for(const i of queue){
    if(far[i]>=FAR-1)continue
    const next=[...back[i]]
    for(let k=0;k<K;k++)if(weight[i*K+k])next.push(near[i*K+k])
    for(const j of next)if(far[j]===FAR){far[j]=far[i]+1;queue.push(j)}
  }
  return far
}
export function alike({near,weight},i,j){
  let most=0
  for(let k=0;k<K;k++){
    if(near[i*K+k]===j)most=Math.max(most,weight[i*K+k])
    if(near[j*K+k]===i)most=Math.max(most,weight[j*K+k])
  }
  return most/255
}

// Along holds how far down the room each print hangs. The warmest place of a riddle is
// 1 and its coldest is 0, so that every riddle uses the whole light.
export function warmth(book,row,along){
  const far=links(book,row),from=Math.min(...along)-1,size=Math.ceil((Math.max(...along)+1-from)/STEP)+1
  const raw=Array.from({length:size},(_,n)=>{
    const x=from+n*STEP,close=[]
    along.forEach((a,i)=>{if(Math.abs(a-x)<=REACH)close.push(far[i])})
    close.sort((a,b)=>a-b)
    const near=close.slice(0,5),mean=near.length?near.reduce((n,v)=>n+v,0)/near.length:FAR
    return .6*(1-mean/FAR)+.4*(1-clamp(Math.abs(x-along[row])/BAY/BAYS))
  })
  const even=raw.map((_,n)=>{
    let sum=0
    for(let k=-4;k<=4;k++)sum+=raw[clamp(n+k,0,size-1)]
    return sum/9
  })
  // A group of lookalikes on the way is no summit. Whoever walks towards the print never gets
  // colder, or the light would tell a lie. Along a level stretch the distance still counts.
  const top=Math.round((along[row]-from)/STEP),span=Math.max(top,size-1-top)*STEP
  for(let n=1;n<=top;n++)even[n]=Math.max(even[n],even[n-1])
  for(let n=size-2;n>=top;n--)even[n]=Math.max(even[n],even[n+1])
  even[top]=Math.max(even[top],even[top-1]??0)
  for(let n=0;n<size;n++)even[n]=.75*even[n]+.25*(1-Math.abs(n-top)*STEP/span)
  const low=Math.min(...even),high=Math.max(...even)
  return x=>{
    const n=clamp((x-from)/STEP,0,size-1),i=Math.min(size-2,Math.floor(n))
    return clamp((even[i]+(even[i+1]-even[i])*(n-i)-low)/Math.max(1e-6,high-low))
  }
}

// What was found stays on this device, as the numbers of riddles.js and nothing else.
export function finds(storage,key='soundings.riddles'){
  let found=[],no=0
  try{
    const saved=JSON.parse(storage?.getItem(key)??'{}')
    if(Array.isArray(saved.found))found=[...new Set(saved.found.filter(id=>riddle(id)))]
    if(Number.isInteger(saved.no)&&saved.no>0)no=saved.no
  }catch{}
  const keep=()=>{try{storage?.setItem(key,JSON.stringify({found,no}))}catch{}}
  return {
    has:id=>found.includes(id),add(id){if(!found.includes(id)){found.push(id);keep()}},
    // The first one that is still open, or the first one after 'from' for somebody who wants another.
    // Once all are found they come round again, one after the other.
    next(skip=[],from=0){
      const list=[...riddles.slice(from),...riddles.slice(0,from)].filter(r=>!skip.includes(r.id))
      return (list.find(r=>!found.includes(r.id))??list[0])?.id??null
    },
    refuse(){no++;keep()},forget(){found=[];no=0;keep()},
    get count(){return found.length},get noes(){return no}
  }
}

// “A riddle”, “let’s play a game” and “find the photograph”. Asking to see one is a wish for the guide.
const manners=/^(?:(?:please|now|ok|can you|could you|would you|i want|i would like|id like|give me|show me|ask me|tell me|lets|let us|shall we|do you have|play|solve|do|have|to|with me) )*/
const names=/^(?:(?:(?:a|an|the|another|one more|the next|a new|your) )?(?:riddle|puzzle|game|torn corner|(?:torn )?piece)s?(?: (?:please|again|now))?|find (?:a|the|another)(?: rest of (?:a|the))? (?:photograph|photo|picture))$/
export const wanted=text=>names.test(tidy(text).replace(manners,''))

// In the middle of a game these are about the game. The prints would take “stop” and “a hint” for words of their own.
const over=/^(?:please )?(?:(?:stop|quit|end|cancel|finish|enough|no more)(?: (?:it|this|that|now|please|playing|looking|searching|(?:the |this )?(?:game|riddle|puzzle)))*|(?:i )?give up)$/
const follow=/^(?:(?:please|can you|could you) )?(?:(?:lead|show|take|guide|bring) me(?: there| to it| the way)?|lead the way)(?: please)?$/
const clue=/^(?:(?:please|can i have|can you|could you|i need|i want|give me|tell me|get me|show me|a|an|another|some|one more|the) )*(?:hints?|clues?|tips?)(?: (?:please|for me))*$|^(?:am i |is it |are we |getting |how )?(?:warm|warmer|cold|colder|close|closer|near|far)(?: (?:am i|is it|now|here|yet))*$|^(?:(?:but )?where is it|i cant find it)$/
const guess=/^(?:i think |maybe |perhaps )*(?:(?:is it|is this|is that|its|it is|this is|that is|thats)(?: it| this| that| the)?(?: one| print| photograph| photo| picture)?|(?:this|that) one|(?:i |ive |i have )?(?:found|got) it|(?:here|there) it is)$/
// “Next”, “another one” or “skip this one”, with a piece in the hand.
export const onto=text=>/^(?:(?:the )?next|another|one more|skip|(?:a )?(?:different|new)(?= one| piece))(?: (?:it|this|that|one|piece))*(?: (?:please|now))?$/.test(tidy(text).replace(manners,''))
// What somebody says to “Shall we go on?” The words on the buttons count too.
export const another=text=>{const s=tidy(text);return wanted(text)||/^(?:next|again|another|more|one more|go on)(?: one)?(?: please)?$/.test(s)?'yes':over.test(s)?'no':reply(text)}

// How near a print is that somebody looks at, for how long they do, and what counts as warmer.
const HAND=3.4,LOOK=1.1,WARMER=.03
// How far somebody has to turn to look at a place. To the left it is more than nothing.
export function aside(me,x,z){const a=Math.atan2(me.x-x,me.z-z)-me.yaw;return Math.atan2(Math.sin(a),Math.cos(a))}
// One to four dots, for about 15, 14, 10 and 6 metres of the room. The fifth is for the print itself.
export const level=(heat,here)=>here?5:1+[.42,.68,.88].filter(v=>heat>=v).length

// The game itself. It knows nothing of the scene graph or of the page: 'slip()' is the paper
// in the visitor's hand, 'look' says which print they look at, and 'scan' brings a photograph.
export function hunt({friend,wish,vault,walker,store,slip,look,scan,ahead=()=>null,lead=()=>{},focus=()=>{},record=()=>{},reduced=()=>false,view=()=>.5}){
  const {asked}=vault
  let phase='idle',now=null,row=-1,twins=new Set(),heatAt=null,along=null,spot=null,time=0
  let heat=0,ago=0,best=0,since=0,helped=0,dwell=0,on=-1,lit=-1,lost=0,beat=0,ticket=0,shown=null,led=false,told=0,skipped=[],sent=null,seen=null,was=null,fresh=false,met=false,folded=false,lamp=false
  const to=next=>{phase=next;time=0}
  const mine=()=>!!friend.asking?.id?.startsWith('photographs.riddle')
  // After a find the easiest one that is left, and after all 24 the one behind it.
  const onward=()=>store.next([now.id],store.count<riddles.length?0:now.id)
  // Metres along the room, and whether they face the place where the print hangs, high or low. 'view' is half of what they see, as an angle.
  function place(me){
    const far=spot.point.x-me.x,off=aside(me,spot.point.x,spot.point.z)
    return {far:Math.abs(far),here:Math.abs(far)<=REACH&&Math.abs(off)<view(),x:far,
      turn:Math.abs(off)>2.2?'Turn round.':off<0?'Look right.':'Look left.'}
  }
  function clear(){
    ++ticket;focus(null);on=lit=-1;dwell=0;helped=told=0
    // The light may be on its way to the last print, and has nothing to do there any more.
    if(led)friend.come()
    led=false
    if(mine())friend.dismiss()
    const own=shown&&wish.current===shown
    shown=null
    if(own){wish.hand(false);wish.dismiss()}
  }
  function stop(){
    if(phase==='idle')return
    clear();slip().close();now=null;row=-1
    friend.hold(null);friend.come()
    to('idle')
  }
  const photograph=r=>Promise.race([scan(asked.rows[asked.frames.indexOf(r.frame)]),new Promise((_,no)=>setTimeout(()=>no(Error('Too slow')),8000))])
  // A photograph that does not come within eight seconds gives way to another riddle.
  async function bringOne(id,mineOnly){
    const own=++ticket
    for(const next of [id,...mineOnly?[]:[0,0]]){
      const r=riddle(next||store.next(skipped))
      if(!r||!asked.frames.includes(r.frame))continue
      try{const picture=await photograph(r);return own===ticket?{r,picture}:null}
      catch{if(own!==ticket)return null;skipped.push(r.id)}
    }
    return own===ticket?{}:null
  }
  async function begin(id=0){
    // Whoever asks for another one with a piece in their hand does not want the same.
    const given=id===sent||!met?id:0;met=true
    if(!id&&now)id=phase==='hunt'?store.next([now.id],now.id):onward()
    const gift=seen?.r.id===id?seen:null
    clear();sent=seen=null
    friend.wake();to('fetching')
    friend.hold({exhibits:true,radio:true})
    slip().wait()
    if(!asked.book)await asked.load()
    if(phase!=='fetching')return false
    const got=gift??await bringOne(id)
    if(!got||phase!=='fetching')return false
    if(!got.r||!asked.book){stop();friend.say('photographs.riddle.slow');return false}
    now=got.r;row=asked.frames.indexOf(now.frame)
    twins=new Set(now.also.map(f=>asked.frames.indexOf(f)))
    along??=asked.rows.slice(0,1360).map((_,i)=>vault.point(i).point.x)
    heatAt=warmth(asked.book,row,along);spot=vault.point(row)
    heat=best=was=null;since=beat=ago=lost=0
    slip().show(got.picture,now,{found:store.count,all:riddles.length})
    record('riddle',now.id)
    to('hunt')
    // The one that somebody sent them has not come. This is said before anything about the light.
    if(given&&now.id!==given){friend.say('photographs.riddle.other');time=-4}
    return true
  }
  function height(){const y=spot.point.y;return y<1.2?'low':y>2.3?'high':'level'}
  function nudge(me){const p=place(me);return 'photographs.riddle.'+(p.far>REACH?p.x>0?'in':'out':p.here?height():'turn')}
  function guide(){
    led=friend.clock+150
    const n=spot.normal,at={x:spot.point.x+n.x*.95,z:spot.point.z+n.z*.95},off={x:spot.point.x+n.x*.7+n.z*.5,z:spot.point.z+n.z*.7-n.x*.5}
    friend.go(me=>{
      const x=at.x-me.x,z=at.z-me.z,d=Math.hypot(x,z)
      if(d<3.3)return walker.passable([me.x,me.z],[off.x,off.z])?off:at
      const s={x:me.x+x*3.3/d,z:me.z+z*3.3/d}
      return ahead(me,x,z)??s
    },{seconds:150,done(){led=false;since=0}})
    return 'photographs.way'
  }
  // What the visitor points at or keeps looking at.
  function judge(i,touched){
    if(i===row||twins.has(i)){found(i);return true}
    if(!touched||i<0||i>=1360)return false
    slip().shake()
    friend.unsay('photographs.riddle.alike','photographs.riddle.not','photographs.riddle.near')
    if(!friend.asking)friend.say(other(i))
    return true
  }
  // Whoever stands before the right wall already is not sent on, whatever they touch there.
  const other=i=>'photographs.riddle.'+(alike(asked.book,row,i)>0?'alike':place(walker.pose()).far<=REACH||heatAt(along[i])>.9?'near':'not')
  function found(i){
    if(phase!=='hunt')return
    if(mine())friend.dismiss()
    focus(null)
    fresh=!store.has(now.id)
    store.add(now.id)
    record('riddle-found',now.id)
    friend.unsay(...['light','dots','in','out','turn','low','high','level','alike','not','near'].map(k=>'photographs.riddle.'+k),'photographs.way')
    friend.come()
    slip().found({found:store.count,all:riddles.length})
    if(i!==row)friend.say('photographs.riddle.twin',{hold:4})
    if(wish.present('You found it',[row],['Found'])){shown=wish.current;asked.mark(row);wish.hand(true)}
    to('rising')
  }
  function next(){
    const all=fresh&&store.count>=riddles.length
    friend.ask({id:all?'photographs.riddle.all':'photographs.riddle.again',text:lines[all?'photographs.riddle.all':'photographs.riddle.again'].text,
      choices:['another one','enough'],seconds:40,how:'',
      yes:()=>{void begin(onward());return ''},no:()=>{stop();return 'photographs.riddle.done'},
      words:text=>{if(another(text)!=='yes')return false;void begin(onward());return ''},
      silence:()=>{stop();return null}})
    to('asked')
  }
  return {
    begin,stop,store,get able(){return !!vault.point},
    // The lamp stands still for whoever wants no motion, so only the dots can tell them.
    get hint(){return 'photographs.riddle.'+(reduced()?'dots':'light')},
    get on(){return phase!=='idle'},get phase(){return phase},
    // The prints that hang before the visitor are the ones of this game.
    get own(){return !!shown&&wish.current===shown},
    offer(){
      friend.ask({id:'photographs.riddle',text:lines['photographs.riddle'].text,seconds:26,
        yes:()=>{void begin();return ''},no:()=>{store.refuse();return 'photographs.riddle.later'},
        words:text=>{if(!wanted(text))return false;void begin();return ''}})
    },
    // Somebody came by a link with a piece in it. They have it in their hand before they are here.
    async bring(id){
      const r=riddle(id)
      if(!r||sent)return false
      sent=r.id;met=true
      const got=await bringOne(r.id,true)
      if(got?.r&&sent===r.id&&phase==='idle'){seen=got;if(!folded)slip().show(got.picture,r,{found:store.count,all:riddles.length,away:true})}
      return true
    },
    // Whoever has seen enough need not wait for the question.
    more(){if(phase==='landing'||phase==='asked')void begin(onward())},
    get sent(){return sent},drop(){if(phase==='idle'){if(sent)friend.come();sent=seen=null;slip().close()}else stop()},
    // Whether the piece from a link, or any other, has been in their hand.
    get met(){return met},
    // Outside Shadow the piece from a link waits with the companion, also when it comes late.
    fold(){folded=true;if(phase==='idle'&&seen)slip().close()},
    unfold(){folded=false;if(phase==='idle'&&seen)slip().show(seen.picture,seen.r,{found:store.count,all:riddles.length,away:true})},
    // In Shadow the piece from a link says where the door to the rest of it is.
    door(me,x,z){
      if(phase!=='idle'||!seen||folded)return
      const off=aside(me,x,z),far=Math.abs(off)
      slip().lead(far<.5?'straight ahead':far>2.2?'behind you':off<0?'on your right':'on your left')
    },
    // What somebody typed or said that is about this game, or null.
    about(text){
      if(phase==='idle')return null
      const s=tidy(text)
      if(over.test(s)){stop();return 'photographs.riddle.done'}
      if(phase!=='hunt')return null
      if(follow.test(s)){if(mine())friend.dismiss();return guide()}
      const tip=guess.test(s)&&on>=0&&on!==row&&!twins.has(on)?other(on):clue.test(s)||guess.test(s)?nudge(walker.pose()):null
      // “Shall I lead you?” may be open just now, and nothing is said over a question.
      if(tip&&mine())friend.dismiss()
      return tip
    },
    link:()=>now?.id??0,
    // Calm where it is warm, and far away more restless than over any answer, so that nobody has to
    // look twice. In every other phase the lamp isn't looking for anything.
    doubt:()=>phase==='hunt'&&heat!=null?1.6*(1-heat):0,
    // 'hit' is the print that was touched, or null. True says that the touch has been used.
    touch(hit){
      if(phase==='idle')return false
      if(phase==='hunt'&&hit?.index>=0&&hit.index<1360&&hit.distance<9)judge(hit.index,true)
      return true
    },
    update(dt,me){
      time+=dt
      if(phase==='hunt'){
        const raw=heatAt(me.x),p=place(me)
        heat=heat==null?raw:heat+(raw-heat)*(1-Math.exp(-dt/.35))
        was??=heat
        if(!told&&time>1){told=1;friend.say(this.hint,{hold:6})}
        // Six times a second is enough for a look, and it need not hold up a picture.
        if((beat-=dt)<=0){
          const step=.16-beat,hit=look()
          beat=.16
          const i=hit&&!hit.drawer&&hit.index>=0&&hit.index<1360&&hit.distance<=HAND?hit.index:-1
          if(i===on)lost=0
          else if(i<0&&on>=0&&(lost+=step)<.4);
          else{on=i;dwell=lost=0}
          // A brass frame shows which print they look at. Whoever was led here is shown the right one.
          const show=on>=0?on:led&&p.far<1.6?row:-1
          if(show!==lit){lit=show;focus(show<0?null:{photo:true,index:show})}
          if(i>=0&&i===on)dwell+=step
          if(dwell>LOOK&&on>=0&&judge(on,false))return
        }
        // A print that comes into view lights the last dot at once.
        if((ago+=dt)>.7||p.here&&!lamp&&ago>.1){
          const way=heat-was
          was=heat;ago=0;lamp=p.here
          slip().meter({level:level(heat,p.here),word:p.here?'It hangs on this wall. Touch it when you see it.':p.far<=REACH?'Very near. '+p.turn:way>.012?'Warmer':way<-.012?'Colder':me.still>1.2?'Walk, and watch the dots.':null})
        }
        if(best==null||heat>best+WARMER){best=heat;since=0}
        else since+=dt
        const busy=friend.asking||friend.speaking
        // Something else may have taken the light away on its way there.
        if(led&&friend.clock>led){led=false;since=0}
        if(!busy&&!led&&since>90){
          helped=since=0
          friend.ask({id:'photographs.riddle.lead',text:lines['photographs.riddle.lead'].text,seconds:20,yes:guide,no:()=>'photographs.riddle.on'})
        }else if(!busy&&!led&&since>45&&!helped){helped=1;friend.say(nudge(me),{hold:6})}
        if(led&&p.far<1.6&&p.here&&!busy&&told<2){told=2;friend.say('photographs.riddle.'+height(),{hold:6})}
      }else if(phase==='rising'){
        const show=shown&&wish.current===shown?asked.display(row):null
        if(!shown||wish.current!==shown){stop();return}
        // The scan may be slow, or not come at all. What was found is found.
        if(show?.hung&&time>.6){slip().land(()=>shown&&wish.current===shown?asked.display(row).hung:null,now.box);to('landing')}
        else if(show?.failed||time>7){slip().land(null);to('landing')}
      }else if(phase==='landing'){
        if(!shown||wish.current!==shown){stop();return}
        if(time>.7&&told<3&&!friend.speaking){told=3;friend.say(now.line,{hold:4})}
        else if(told===3&&time>2&&!friend.speaking)next()
      }else if(phase==='asked'){
        if(!shown||wish.current!==shown){stop();return}
        const p=asked.at(row)
        if(p&&Math.hypot(p.x-me.x,p.z-me.z)>3.6&&time>2)stop()
      }else if(phase==='fetching'&&time>30)stop()
    },
    lead,
    snapshot:()=>({phase,id:now?.id??null,row,heat:heat==null?null:+heat.toFixed(3),looking:on,dwell:+dwell.toFixed(2),since:+since.toFixed(1),led:!!led,found:store.count,sent})
  }
}
