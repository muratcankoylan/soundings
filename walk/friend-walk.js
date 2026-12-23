import {landmarks} from './guide-map.js'
import {rooms} from './guide-intent.js'
import {tripMemory} from './friend-trip.js'

// One walk, shared by two and kept in this page only. A reload forgets it.
// It knows where the visitor stood, what was ahead of them and which tapes
// played to the end. It never claims to know what they saw or felt.
const ways=/^(?:door|from|passage|return|voiceEnd|photoEnd)/
const series=/^(?:bay|dial|westTapes|eastTapes|westRuler|eastRuler|directoryReturn)/
const keys=Object.fromEntries(Object.entries(rooms).map(([key,name])=>[name,key]))
export const list=items=>items.length<2?items.join(''):items.slice(0,-1).join(', ')+' and '+items.at(-1)

export function sharedWalk(){
  const visited=[],dwell=new Map(),faced=new Set(),heard=new Map(),said=new Set(),kept=[],trip=tripMemory(said)
  let steps=0,metres=0,last=null
  function enter(room){
    const again=visited.includes(room)
    if(!again)visited.push(room)
    return again
  }
  // Looking past something is not looking at it. Count only a held view.
  function face(id,seconds=0){
    if(!id||!landmarks[id])return
    faced.add(id)
    if(seconds>0&&!ways.test(id))dwell.set(id,(dwell.get(id)??0)+seconds)
  }
  // Both sets of footprints use the visitor's real steps.
  function step({x,z,yaw,side,beside}){
    if(last)metres+=Math.min(2,Math.hypot(x-last.x,z-last.z))
    last={x,z}
    const prints=[]
    const add=(px,pz,foot,own)=>{
      const dx=foot*.085
      prints.push({x:px+Math.cos(yaw)*dx,z:pz-Math.sin(yaw)*dx,yaw,own,n:steps})
    }
    add(x,z,side,true)
    if(beside)add(beside[0],beside[1],-side,false)
    steps++
    return prints
  }
  // One pool of light for each place the visitor stood, wider for a longer stay.
  const stops=[]
  function stand(room,x,z,dt){
    const near=stops.find(s=>s.room===room&&Math.hypot(s.x-x,s.z-z)<.9)
    if(near)near.seconds+=dt
    else{
      if(stops.length===48)stops.splice(stops.indexOf(stops.reduce((a,b)=>b.seconds<a.seconds?b:a)),1)
      stops.push({room,x,z,seconds:dt})
    }
  }
  function longest(){
    let best=null,most=6
    for(const [id,seconds] of dwell)if(seconds>most){most=seconds;best=id}
    return best
  }
  // “Never faced” is a fact about direction, so that is all a line may say.
  function behind(room){
    return Object.keys(landmarks).find(id=>landmarks[id].room===room&&!faced.has(id)&&!ways.test(id)&&!series.test(id))??null
  }
  // With the voice on, the reply leaves the page. A word the visitor asked for,
  // the print they kept and their time on the Moon stay here.
  function recap(room,{keepsake=true}={}){
    const lines=['So far we’ve walked '+(visited.length>1?'through '+list(visited.map(plain)):'around '+plain(visited[0]??room))+
      (metres>30?', about '+Math.round(metres/10)*10+' metres':'')+'.']
    const id=longest()
    if(id)lines.push('You stayed longest with '+landmarks[id].name+'.')
    const cuts=[...heard.values()]
    if(cuts.length)lines.push('We heard '+list(cuts.slice(-2))+'.')
    const word=kept.at(-1)
    if(word&&keepsake)lines.push('For “'+word.word+'” you kept '+word.frame+'.')
    const n=trip.times,moon=trip.away?'Right now you’re out on the Moon':!trip.been?'':n<2?'You also went out to the Moon':'You went out to the Moon '+(n>2?n+' times':'twice')
    if(moon&&keepsake)lines.push(moon+', without me.')
    return lines.join(' ')
  }
  function goodbye(room){
    const id=longest(),missed=behind(room),lines=[]
    if(id)lines.push('You stayed longest with '+landmarks[id].name+'.')
    if(missed)lines.push('We never turned to '+landmarks[missed].name+'. I’ll leave the light on there.')
    if(!lines.length)lines.push('Come back any time. The tapes keep running.')
    return {text:lines.join(' '),point:missed}
  }
  return {enter,face,step,stand,stood:room=>stops.filter(s=>s.room===room&&s.seconds>3),longest,behind,recap,goodbye,said,trip,
    hear(id,label){if(id&&label)heard.set(id,label)},
    keep(word,frame){kept.push({word,frame})},
    get visited(){return visited.slice()},get kept(){return kept.at(-1)??null},
    get metres(){return metres},get steps(){return steps},
    // Only catalogue ids leave this page, and only during a voice visit.
    wire(room){
      const id=longest(),missed=behind(room)
      return {rooms:visited.map(name=>keys[name]).filter(Boolean),heard:[...heard.keys()].filter(k=>/^[a-z]{3,12}$/.test(k)).slice(-4),
        seen:[...dwell].filter(([,seconds])=>seconds>2.5).map(([key])=>key).slice(-10),
        ...(id?{longest:id}:{}),...(missed?{behind:missed}:{})}
    }}
}
function plain(name){return name==='Investigations'?'the passage':name}
