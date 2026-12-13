// An explicit local question listens to one mounted item. Ordinary guided
// paths are deliberately untouched. Distances are in metres, times in MET s.
export const reach=4.5
export const spaces=['Shadow','The Photographs','The Descent','The First Step']
const [dark,prints,descent,step]=spaces
const clip=/^radio-[12]-\d\d-\d+-\d+$/
const distance=(p,q)=>Math.hypot(p[0]-q[0],p[1]-q[1],p[2]-q[2])
const vec=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite)
const motifs=new Map([
  ['A window','window'],['The ladder','ladder'],['Earth','earth'],['Eagle’s shadow','shadow'],
  ['Columbia','columbia'],['Rendezvous','rendezvous'],['Recovery','recovery'],
  ['Craters','craters'],['Television','television'],['Lunar rocks','rocks'],['Powered descent','powered descent']
])
const topics={warning:'alarm','eva-step':'first step','eva-leap':'giant leap',
  'eva-ladder':'ladder','eva-print':'footprints','eva-soil':'soil','eva-toe':'toe'}

export function question(text){
  if(typeof text!=='string'||text.length>220)return null
  const q=text.toLowerCase().trim().replace(/[?.!]+$/,'').replace(/\s+/g,' ')
  if(/^(what (can i hear|can we hear|is recorded|is playing) (here|nearby)|play (the )?(nearest|closest) recording|what is (here|nearby))$/.test(q))return '*'
  if(!/\b(here|nearby|near me|nearest|closest)\b/.test(q))return null
  const m=q.match(/^(?:can i hear|play|let me hear|where can i hear|is there) (?:the |an? )?([a-z ]+) (?:here|nearby|near me)$/)
  if(!m)return ''
  const topic=m[1].replace(/^program alarm$/,'alarm').replace(/^small step$/,'first step')
  return [...motifs.values(),...Object.values(topics)].includes(topic)?topic:''
}

function source({mount,id,p,topic,channel,start,end,sha,basis,uncertainty,url,parts}){
  if(!clip.test(id)||typeof mount!=='string'||!mount||!vec(p)||!topic||!channel||
      !Number.isFinite(start)||!Number.isFinite(end)||end<=start||uncertainty!==2.5||
      !/^[a-f0-9]{64}$/.test(sha))throw Error('Invalid local evidence')
  if(parts&&(!parts.length||parts[0]!==id||parts.some(k=>!clip.test(k))))throw Error('Invalid programme')
  if(url&&!['/voice/'+id,'/loops/media/'+id,'/surface/passage.wav'].includes(url))throw Error('Invalid source')
  return {mount,id,p,topic,channel,start,end,sha,basis,uncertainty,
    url:url||'/loops/media/'+id,parts:parts||[id]}
}

export function records(room,{receivers,shadow,photos,photoPoint,bank,desks}){
  const rows=[]
  const add=o=>rows.push(source(o))
  if(room===dark){
    for(const {key,s,m,position,src} of receivers)
      add({...m,mount:key,id:s.audio,p:position,topic:topics[key]||key,sha:m.sha256,url:src,
        parts:m.assembled,basis:s.title})
    for(const o of shadow)add({...o,topic:'shadow',basis:'Printed line · heard words uncertain'})
  }else if(room===prints){
    for(const v of photos)for(const i of v.photos){
      const {id,p}=photoPoint(i)
      add({...v,mount:id,p,topic:motifs.get(v.motif),basis:v.motif+' · related subject only'})
    }
  }else if(room===descent){
    for(const {r,p,alarm} of bank()){
      if(!alarm&&!r.match)continue
      add({mount:r.id,id:r.id,p,channel:r.channel,start:r.begin,end:r.end,sha:r.hash,
        uncertainty:r.tolerance,topic:alarm?'alarm':'earth',
        basis:alarm?'Program alarm · CAPCOM':'Earth phrase · sound match'})
    }
  }else if(room===step){
    for(const {r,p} of desks){
      const mark=r.hits[1]
      if(mark===null)continue
      const cue=r.clips.find(c=>c.start<=mark&&c.end>mark)
      if(!cue?.speech)throw Error('Incomplete channel')
      add({mount:r.code,id:cue.id,p,channel:r.code+' '+r.desk,start:393840+cue.start,
        end:393840+cue.end,sha:cue.sha256,uncertainty:2.5,topic:'first step',
        basis:'Small step · signal match on '+r.code})
    }
  }else throw Error('Unknown room')
  return rows
}

export function nearest(rows,topic,eye,aim,accessible,inFrame=null){
  if(!vec(eye)||typeof accessible!=='function')throw Error('Missing point of view')
  if(!topic)return null
  const options=[]
  for(const r of rows){
    if(topic!=='*'&&topic!==r.topic)continue
    const d=distance(eye,r.p)
    if(d<=reach&&d>.035)options.push({...r,d,inFrame:inFrame?inFrame(r):false})
  }
  // A deliberate gaze wins ties to the room's cues. An explicitly nearest
  // request passes null gaze. ID tie-breaking is independent of locale.
  options.sort((a,b)=>Number(b.mount===aim)-Number(a.mount===aim)||
    Number(b.inFrame)-Number(a.inFrame)||a.d-b.d||
    (a.mount<b.mount?-1:a.mount>b.mount?1:a.id<b.id?-1:a.id>b.id?1:0))
  return options.find(accessible)??null
}

export function recap(r){
  const t=r.start
  const met=[Math.floor(t/3600),Math.floor(t/60)%60,Math.floor(t)%60].map(v=>String(v).padStart(2,'0')).join(':')
  return [r.basis,r.channel,met+' ±'+r.uncertainty+' s',r.mount===r.id?'':r.mount,r.parts.join(' + ')].filter(Boolean).join(' · ')
}
