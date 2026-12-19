// Carry archive identities across rooms. The scene supplies a confirmed
// playback, active easel, or explicitly selected print in the air.
import {bank,ink} from './lab/stage.js'
import {seat} from './lab/missing.js'

export function thread(index,group,wings){
  const {atlas,voice,time}=index
  const prints=new Map(atlas.shelves.map((r,i)=>[r.id,i]))
  const tapes=new Map(voice.rows.map(r=>[r.id,r]))
  const alarm=wings.bank.stats.alarm
  const alarmCut=time.channels.flatMap(c=>c.clips).find(c=>c.id===alarm)
  if(!alarmCut||tapes.size!==wings.bank.stats.count||prints.size!==wings.vault.stats.printed)
    throw Error('Archive identifiers changed')
  const prior=time.lines.find(line=>line.start<time.start)
  const margin=time.start-(alarmCut.start+alarmCut.duration)
  const alarmNote='The Descent   /   HR1.15   /   102:38:26   “Program alarm.”\nThe printed 1202 report follows four seconds later. The previous clip ends '+margin.toFixed(2)+' s before the display starts on the archive clock. Tape alignment is uncertain by ±2.5 s.'
  const locator=bank(group,ink(0x93eaff),[
    [.8,.023,.01,0,.186,0],[.8,.023,.01,0,-.186,0],
    [.023,.38,.01,.39,0,0],[.023,.38,.01,-.39,0,0]])
  locator.visible=false
  let pinned=null,carried=null,previous,source,alarmHeard=false
  // A floating print can be many bays from its physical easel. Only accept
  // a visible selection if it is the same scan on the comparison table.
  let selected=null
  function selectPhoto(photo){
    if(!photo){
      if(selected!==null)carried=null
      selected=null
      return true
    }
    const i=prints.get(photo.id)
    if(i===undefined||atlas.cells[i][0]!==photo.frame||atlas.shelves[i].sha!==photo.sha)return false
    carried=selected=i
    return true
  }
  if(wings.vault.asked)wings.vault.asked.study={atlas,photo:index.photo,selectPhoto,get selected(){return selected}}
  function observe(room){
    const print=room==='The Photographs'?wings.vault.stats.active?.[0]:null
    const id=print||(room==='The Descent'?wings.bank.stats.playing:null)
    if(id===previous)return source
    previous=id;source=null
    if(!id)return
    if(print&&prints.has(print)&&selected===null){
      carried=prints.get(print)
      const p=atlas.shelves[carried],frame=i=>atlas.cells[i][0]
      const row=(k,v)=>k+'   '+(v?frame(v[0]):'No result')
      const ties=p.links.length
      const companions=wings.vault.stats.companions
      const ids=companions?.ids??[]
      const caseNotes=[]
      if(companions){
        const {reason,support}=companions
        const first=reason==='overlap'?support+' matching points':reason==='next'?'Next number on the roll':'DINOv2 · image'
        const methods=[first,reason==='visual'?'DINOv2 · next result':'DINOv2 · image',atlas.captionQuery?'SigLIP 2 · title':'SigLIP 2 · image']
        ids.forEach((id,i)=>caseNotes.push(frame(prints.get(id))+'   /   '+methods[i]))
        caseNotes.push('The case skips repeats. The table in Investigations shows the first result for each search.','')
      }
      source={name:'photo',picked:carried,ids:[print,...ids],line:frame(carried)+'   ·   Take this print through Shadow to the comparison table.',
        evidence:[frame(carried)+'   /   '+p.label,'',...caseNotes,
          row('DINOv2 · photograph',p.image),row(atlas.captionQuery?'SigLIP 2 · catalogue title':'SigLIP 2 · photograph',p.mixed),
          row('Next frame on the roll',p.next),ties+' geometric '+(ties===1?'link':'links'),'',
          'Walk along the right wall in Investigations. Your print stays on the left as the picture on the right changes. Matching details can suggest overlap. They cannot date an exposure.'].join('\n')}
    }else if(tapes.has(id)){
      pinned=tapes.get(id)
      const r=pinned
      const result=r.sound==null?'Too short to test':(r.match?'Candidate match':'Below cutoff')+'   /   '+r.sound.toFixed(3)
      source={name:'voice',ids:[id,voice.source],line:r.channel.split(' ')[0]+'   ·   Follow the blue outline in The missing voice.',
        evidence:[r.channel,'“'+voice.text+'”   /   Printed at 102:38:20','',
          r.captioned?'Machine caption present':'No machine caption',
          'Clock rank '+r.rank.clock+' of '+voice.rows.length,
          'Sound rank '+r.rank.sound+' of '+voice.rows.length,result,'',
          'The blue outline follows this cut as the left wall in Investigations changes order. Several channels can carry one call.'].join('\n')}
    }else if(id===alarm&&alarmCut){
      alarmHeard=true
      source={name:'time',ids:[alarm,prior.id],line:'Follow the 1202 report through Shadow to the four desks.',
        evidence:alarmNote}
    }
    return source
  }
  function mark(s,muted){
    locator.visible=false
    if(alarmHeard&&s?.name==='time'&&!muted){
      s.ids.push(alarm,prior.id)
      s.evidence+='\n\n'+alarmNote
    }
    if(!pinned||s?.name!=='voice'||muted)return
    const k=s.transition,i=Math.floor(k)
    const a=seat(pinned,i,voice.source),b=seat(pinned,Math.min(i+1,3),voice.source)
    locator.position.set(...a.map((v,j)=>v+(k-i)*(b[j]-v)))
    locator.position.z+=.052+Math.sin((k-i)*Math.PI)*.23
    // When related cuts form a stack, indicate the whole family.
    if(k>2.94&&pinned.match)locator.position.set(3.26,2.66,.951)
    locator.visible=true
    if(s.inspect)return
    const label=pinned.channel.split(' ')[0]+'   ·   '+(k>2.94&&pinned.match?'grouped':'slot '+pinned.rank[s.mode])
    s.ids=[...new Set([...s.ids,pinned.id])]
    s.evidence+='\n\nFrom The Descent   /   '+label+'. A slot is a display position. Caption scores may tie.'
    s.hint='Blue   ·   '+label+'    /    Walk sideways to change order.'
  }
  function take(){const v=carried;carried=selected=null;return v}
  return {observe,mark,take,get carried(){return carried},
    get tape(){return pinned?.id},get alarm(){return alarmHeard}}
}
