import {readFileSync,readdirSync,statSync} from 'node:fs'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'

// Group transcript fragments by speaker and capture time. Keep the server's
// receive time on the timeline so out-of-order delegations remain visible.
export function timeline(rows){
  const lines=[],seen=new Set()
  const turns=new Map()
  let mix,room,route,mode,broadcast
  for(const {event,ms,data:d={},at} of rows){
    const add=text=>lines.push({ms,text})
    if(event.startsWith('speech.')){
      if(d.event_id&&seen.has(d.event_id))continue
      if(d.event_id)seen.add(d.event_id)
      let speech=turns.get(event)
      if(!speech||d.start_ms-speech.end>1100){
        speech={event,ms,text:''}
        turns.set(event,speech)
        lines.push(speech)
      }
      speech.text+=d.delta
      speech.end=d.end_ms
    }else if(event==='visit.open')add(at)
    else if(event==='live.open')add([d.model,d.voice].filter(Boolean).join('  '))
    else if(event==='decisions.result'){
      const answers=d.answers.map(a=>a.name+' '+(a.choice??a.type)+' '+(a.confidence??'')).join('  ')
      const result=d.superseded?'superseded':d.id?d.action??'needs context':'handover check'
      add('Decision '+d.number+'  '+answers+'  → '+result+'  '+d.elapsedMs+' ms')
    }
    else if(event==='live.delegate')add('Delegate '+d.id)
    else if(event==='planner.request')add('Astra plan '+d.number+'  '+d.input.question)
    else if(event==='planner.decision')add('Plan '+d.number+'  '+(d.action??'no result')+'  '+d.elapsedMs+' ms'+(d.superseded?' (superseded)':''))
    else if(event==='tool.dispatch')add('#'+d.seq+'  '+d.action+(d.preview?' (preview)':''))
    else if(event==='friend.moment')add((d.said?'Speaks first  ':'Lets go  ')+d.id)
    else if(event==='friend.words')add('#'+d.seq+'  an answer to '+d.asking+' goes to the page')
    else if(event==='friend.goodbye')add('Goodbye')
    else if(event==='friend.crossing')add(d.out?'Walks out onto the Moon':'Home again')
    else if(event==='tool.receipt')add('#'+d.seq+'  '+d.state+' in '+d.room+'  '+d.message)
    else if(event==='browser.state'){
      if(d.action&&d.origin==='panel')add('Panel  '+d.action)
      if(!d.mode)continue
      if(room!==d.room||route!==d.route||mode!==d.mode){
        room=d.room;route=d.route;mode=d.mode
        add([room,d.mode,route,d.paused?'paused':''].join('  '))
      }
      const sound=[d.mic?'mic on':'mic off',
        d.owner==='archive'?[d.channel,d.cut,d.state].join(' '):'room radio '+(d.background?d.radioLevel:'off')].join('  ')
      if(sound!==mix)add(sound)
      mix=sound
      if(d.broadcast?.id&&d.broadcast.id!==broadcast){
        broadcast=d.broadcast.id
        add('On air  '+d.broadcast.channel+'  '+d.broadcast.title+'  '+broadcast)
      }
    }else if(event==='routing'&&['stale','unrouted','unavailable','limit'].includes(d.key))add(d.key)
    else if(event==='visit.settled'||event.endsWith('.error')||event==='error')add(event+' '+JSON.stringify(d))
    else if(['browser.takeover','visit.truncated','visit.closing','planner.deferred'].includes(event))add(event+' '+(d.why??''))
  }
  return lines.filter(row=>row.text.trim()).map(({ms,event,text})=>{
    const who=event==='speech.guide'?'Guide   ':event==='speech.visitor'?'Visitor ':''
    return (ms/1000).toFixed(2).padStart(7)+'  '+who+text.replace(/[\p{Cc}]/gu,' ').trim()
  }).join('\n')
}

if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
  let path=process.argv[2]??process.env.SOUNDINGS_TRACE_DIR
  if(!path)throw Error('Pass a visit .jsonl file or the local trace directory')
  if(statSync(path).isDirectory()){
    const last=readdirSync(path).filter(name=>name.endsWith('.jsonl')).sort().at(-1)
    if(!last)throw Error('No voice visits yet')
    path=join(path,last)
  }
  const lines=readFileSync(path,'utf8').split('\n')
  lines.pop() // The last append may still be in flight.
  console.log(timeline(lines.map(line=>JSON.parse(line))))
}
