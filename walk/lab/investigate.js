// Retrieval chooses which archive checks to run. Words in a question are
// never interpolated into a historical claim. No visitor state is stored here.
const exhibits=[
  ['time','Guidance',-4.32,'guidance guido assessment executive overflow conditional continue repeating clearance descent landing uncertain uncertainty computer risk 1202 warning alarm decision problem'],
  ['time','Flight',-1.44,'flight director mission control question asking code team location knowledge Houston crew astronauts information loop controller traffic'],
  ['time','CAPCOM',1.44,'capcom air ground transmission astronauts crew channel overlap circuit speech conversation radio Houston instructions sent eagle'],
  ['time','Relay',4.32,'reply relay response answer code go ahead 1202 alarm 23 seconds reading printed transcript text time timing landing descent reported request clearance'],
  ['voice','Captions',-3.6,'caption missing missed absent uncaptained silence overlooked transcript search text written only machine transcription removing audio hidden voice HR2.28'],
  ['voice','Clock',-1.2,'clock alignment timing simultaneous when Earth window observation time compare timestamp HR2.28'],
  ['voice','Sound',1.2,'waveforms spectrum voice hear sound acoustic matching fingerprint Earth front window audio missing recordings recover recognize comparison HR2.28'],
  ['voice','One family',3.6,'shared repeated relay copies channels circuits single line transmission transmissions duplicate independent witnesses sources evidence duplicates same speech dependency collapse count corroboration'],
  ['photo','SigLIP 2',-3,'siglip siglip2 title titles catalogue description text embedding labels captions semantics similarity nearest rankings photograph'],
  ['photo','DINOv2',-1,'dinov2 dino image pixels alone visual appearance missing resemblance photography visual match camera embedding'],
  ['photo','Exposure',0,'exposure sequence shadows panorama magazine 5930 photographer shot consecutive next original camera photograph'],
  ['photo','Overlap',2.6,'overlap geometry correspondence feature gold ladder module shadow lander 5931 photographs outside frame alignment registration panorama physical location contradiction disagree evidence']
]
const empty=new Set(('a an the on in of and that be what how where when can was is are as only not by if about show me to from for with i you could find did do same we your looking while my at have they does make something without any put give this there it into whose').split(' '))
function terms(s) {
  return (s.toLowerCase().match(/hr[12]\.\d\d|[0-9a-z]+/g)||[]).filter(w=>!empty.has(w))
}
function features(s) {
  const out=new Map()
  for(const w of terms(s)){
    out.set(w,1)
    const gram=' '+w+' '
    for(let i=0;i+2<gram.length;i++)out.set('#'+gram.slice(i,i+3),.34)
  }
  return out
}
const vocabulary=new Map()
const training=exhibits.map(([,,,words])=>features(words))
for(const doc of training)for(const key of doc.keys())vocabulary.set(key,(vocabulary.get(key)||0)+1)
function vector(doc) {
  const v=new Map()
  let ss=0
  for(const [k,n] of doc) {
    const weight=n*(1+Math.log((1+training.length)/(1+(vocabulary.get(k)||0))))
    v.set(k,weight)
    ss+=weight*weight
  }
  for(const [k,n] of v)v.set(k,n/Math.sqrt(ss))
  return v
}
const docs=training.map(vector)
function scores(q){
  const v=vector(features(q))
  return docs.map(d=>{
    let dot=0
    for(const [k,n] of v)dot+=n*(d.get(k)||0)
    return dot
  })
}

function refuse(answer){
  return {answer,stops:[],abstain:true}
}
const outside='I can check the 1202 exchange, the missing Earth caption or frames 5930 and 5931. I cannot verify that question here.'
// Only the full room has a catalogue. A pair's two ranks cannot identify
// the winners. In the atlas row zero by rank is the query itself.
export function nearest(data,column){
  const a=data.atlas
  if(!Array.isArray(a?.ranks)||!a.cells?.[a.a]||a.cells[a.a][0]!==data.photo?.a?.frame)return
  const index=a.shelves?a.shelves[a.a]?.[column===0?'mixed':'image']?.[0]:
    a.ranks.findIndex(row=>row?.[column]===1)
  if(!Number.isInteger(index)||index===a.a||a.ranks[index]?.[column]!==1)return
  const frame=a.cells[index]?.[0]
  if(!/^AS11-\d\d-\d{4}$/.test(frame))return
  const id='record-photo-'+frame.toLowerCase()
  if(a.shelves&&a.shelves[index]?.id!==id)return
  return {index,frame,id}
}
function records(room,data,muted){
  if(room==='time'){
    const t=data?.time
    if(!Array.isArray(t?.lines)||(!muted&&!Array.isArray(t.channels))||t.start!==369510||t.end!==369533)return []
    const channel=code=>t.channels.find(c=>c.code===code)
    const cut=(code,sec)=>channel(code)?.clips?.find(c=>c.start<=t.start+sec&&c.start+c.duration>t.start+sec&&c.status==='speech')?.id
    const print=sec=>t.lines.find(l=>l.start===t.start+sec)?.id
    const ids=[print(0),print(18),print(23)]
    const relay=[ids,'The printed request is at +18 s and the reply at +23 s.', ['reply','clock','print'],'answer']
    if(muted)return [null,null,null,relay]
    ids.push(cut('HR2.13',1),cut('HR2.13',19),cut('HR2.13',24))
    return [
      [[cut('HR1.21',11)],'Listen for the condition attached to continuing.', ['condition','inside'],'guidance'],
      [[cut('HR1.08',9)],'Listen for the question about the alarm code.', ['question','inside'],'flight'],
      [[cut('HR1.15',24)],'Compare overlapping traffic with the relay. A circuit is not a listener.', ['reply','overlap'],'answer'],
      relay
    ]
  }
  if(room==='voice'){
    const v=data?.voice
    if(!Array.isArray(v?.rows))return []
    const t=v.rows.find(r=>r.id===v.target)
    if(!t||(!muted&&!t.match)||!v.rows.every(r=>r.rank&&r.id)||t.captioned!==false||!v.rows.some(r=>r.id===v.source&&(muted||r.match)))return []
    const ids=[v.source,t.id]
    const count=muted?0:v.rows.filter(r=>r.match).length
    const tied=v.rows.filter(r=>r.text===t.text).length
    return [
      [[t.id],`No machine caption. Its text rank ${t.rank.text} is in a ${tied}-way tie.`,['text'],'target'],
      [ids,`The clock alone places this recording at ${t.rank.clock}. Timing cannot identify words.`,['clock'],'target'],
      [ids,`Rank ${t.rank.sound} by sound. Compare the candidate with HR1.15.`,['acoustic','reference'],'target'],
      [ids,`Group ${count} possible relays. A match supplies no independent testimony.`,['dependency'],'family']
    ]
  }
  const p=data?.photo
  if(!p?.a?.id||!p.b?.id||!p.stats?.ties)return []
  const byTitle=data.atlas?.captionQuery
  const ids=[p.a.id,p.b.id]
  const withWinner=column=>{
    const winner=nearest(data,column)
    return winner?[...new Set([...ids,winner.id])]:ids
  }
  return [
    [withWinner(0),`SigLIP 2 searches with the ${byTitle?'catalogue title':'photograph'}. Frame 5931 ranks ${p.stats.mixedRank}.`,[byTitle?'text':'vision'],'projection'],
    [withWinner(1),`DINOv2 compares the whole photograph. Frame 5931 ranks ${p.stats.imageRank}.`,['vision'],'projection'],
    [[p.a.id],'Look for the gold fragment at the right edge. Sequence alone proposes the next frame.', ['order'],'sequence'],
    [ids,`Check ${p.stats.ties} local ties in the overlap. The rest has no measured depth.`,['geometry'],'registration']
  ]
}

// A finite design calculation for the voice case. Under a uniform draw
// from the 98 rows, how many bits about row identity would seeing this
// test reveal after earlier tests? This is *not* historical confidence.
function entropy(rows,fields){
  const bins=new Map()
  for(const r of rows){
    const key=fields.map(k=>Number([r.captioned,r.rank.clock<=10,r.rank.sound<=10,r.match][k])).join('')
    bins.set(key,(bins.get(key)||0)+1)
  }
  let bits=0
  for(const n of bins.values()){
    const p=n/rows.length
    bits-=p*Math.log2(p)
  }
  return bits
}
function conditional(rows,fixed,ix){
  return entropy(rows,[...fixed,ix])-entropy(rows,fixed)
}

// Marginal coverage of editorial checks. Shared recordings receive a
// diminishing return. An explicit comparison can still require both views.
function plan(room,order,data,visited,relevance,muted=false) {
  const base=room==='time'?0:room==='voice'?4:8
  const rows=records(room,data,muted)
  const candidates=order.map((ix,i)=>{
    const r=rows[ix]
    if(!r||!r[0].every(id=>typeof id==='string'&&id.length))return null
    const [,label,x]=exhibits[base+ix]
    return {index:ix,label,x,ids:r[0],why:r[1],facts:r[2],family:r[3],priority:[1,.7,.33,.16][i],score:relevance[base+ix]}
  })
  if(candidates.some(c=>!c))return []
  const covered=new Set(),seen=new Set(),tested=[]
  function mark(c){tested.push(c.index);for(const f of c.facts)covered.add(f);seen.add(c.family)}
  for(const c of candidates)if(visited.includes(c.label))mark(c)
  const stops=[]
  let pending=candidates.filter(c=>!visited.includes(c.label))
  if(!pending.length){pending=candidates;covered.clear();seen.clear();tested.length=0}
  while(pending.length&&stops.length<3){
    function utility(c){
      const fresh=c.facts.filter(f=>!covered.has(f)).length/c.facts.length
      const bits=room==='voice'?conditional(data.voice.rows,tested,c.index):0
      return c.priority+.3*c.score+.35*fresh-.125*Number(seen.has(c.family))+.25*bits
    }
    pending.sort((a,b)=>utility(b)-utility(a))
    const c=pending.shift()
    mark(c)
    const {label,x,why,ids}=c
    stops.push({room,x,z:room==='time'?5:room==='voice'?4.8:4.5,label,why,ids})
  }
  return stops
}

// Do not let a familiar topic word turn a request for absent evidence into
// an apparent answer. A request to play a recording differs from a question
// about what a particular participant heard.
function unsupported(q) {
  if(/\b(?:what|which|whose) (?:(?:kind|type|model|make) of |surface |film )?(?:camera|lens)\b|\bcamera (?:type|make|model)\b/.test(q))
    return 'These scans support comparing frames. I cannot identify the camera body here.'
  if(/\b(?:photos?|pictures?|shots?|frames?|exposures?|panorama|593[01])\b/.test(q)&&
     /\b(?:when|seconds?|minutes?|hours?|time|how long|simultaneous|same instant)\b/.test(q))
    return 'The frame order is known. The overlap gives no exact exposure times or interval.'
  if(/\b(?:1202|alarm|warning)\b/.test(q)&&
     /\b(?:cause[ds]?|reason|trigger(?:ed)?|set off|mean(?:ing|s)?|why did|why was|why the)\b/.test(q))
    return 'This exchange records the alarm and reply. I cannot establish the cause or diagnose the computer here.'
  if(/\b(?:whose (?:voice|words)|who(?:se)? .*?(?:speak|voice|talking)|identify .*?(?:speaker|voice)|(?:which|what) (?:astronaut|person|speaker)|voice .*belong)\b/.test(q))
    return 'A signal match cannot identify an individual speaker.'
  if(/\b(?:what .* (?:say|said|discuss|discussed)|quote|last words|first words)\b/.test(q)&&!/\b(?:1202|alarm|go.ahead|reading|transcript)\b/.test(q))
    return outside
  if(/\b(?:journey|trip|splashdown|launch|orbit|return(?:ed|ing)? (?:home|to earth)|back to earth|collins|armstrong|aldrin)\b/.test(q))
    return outside
  if(/\b(?:mars|president|propellant|fuel|temperature|shutter time|deception|crash|conspiracy|movie|exact time|fatal|take over|took over|fake|forged|life on|panic|panicked|1201)\b|apollo\s+(?!11\b)\d+|\b\d{1,3}:\d\d:\d\d\b/.test(q))
    return outside
}
function voiceCount(rows){
  const paths=rs=>new Set(rs.map(r=>r.channel.split(' ')[0])).size
  const tested=rows.filter(r=>Number.isFinite(r.sound))
  return `I compared ${tested.length} clips on ${paths(tested)} channels. ${paths(tested.filter(r=>r.match))} channels matched, including the reference.`
}

export function investigate(question,data,visited=[]){
  if(typeof question!=='string'||question.length>210)return refuse(outside)
  const q=question.trim().toLowerCase().replace(/[’]/g,"'").replace(/\s+/g,' ')
    .replace(/\b(?:twelve|one[ -]two)[ -](?:oh|o|zero)[ -]two\b|\btwelve hundred (?:and )?two\b/g,'1202')
  if(!q)return refuse(outside)
  if(!Array.isArray(visited))visited=[]
  if(/first step|first moonwalk|small step|giant leap/.test(q))return refuse('The first step falls outside these seconds. The original walk has a 52-channel First Step room.')
  const decline=unsupported(q)
  if(decline)return refuse(decline)
  const retrieval=/\b(?:did|can|could) you (?:\w+ )?hear\b/.test(q)&&/\b(?:caption|recording|voice|match|sound|audio)\b/.test(q)
  const inaccessible=!retrieval&&/\b(?:who (?:first )?(?:heard|knew|listened|decided|said|made the decision)|did .* (?:hear|know|understand)|who .*listened|did .* tell|what information.*had|information did|knew|didn't hear|didn't know|what .* (?:heard|know)|how many .*speakers|heard (?:one another|each other)|(?:both|everyone|crew|controllers?|astronauts?|they|people) .*heard|certain|convinced|afraid)\b/.test(q)
  const hearing=/guidance|guido|flight|houston|eagle|capcom|alarm|1202|astronaut|landing|descent/.test(q)
  if(inaccessible&&!hearing)return refuse('A recording cannot establish who heard a transmission or what they knew.')
  const transcriptOnly=/\bonly (?:the )?(?:written|printed|transcripts?)\b|\btranscripts? only\b|\bwritten evidence alone\b/.test(q)
  const noSound=/\b(?:without (?:the )?(?:sound|audio)|turn off (?:acoustic|audio|sound)|throw away audio|mute (?:the )?(?:audio|sound)|no audio)\b/.test(q)
  const follow=/^(why|why not|next|then what|what else|what next|what happened next|another|challenge|prove it|other side|compare|show more|more)[?.! ]*$/.test(q)
  const previous=exhibits.findIndex(([,label])=>label===visited.at(-1))
  if(follow&&previous<0)return refuse(outside)
  const relevance=scores(q)
  if(/\bhr\d\.\d{2}\b/.test(q)&&/\bhr(?!1\.(?:21|08|15)|2\.(?:13|28))\d\.\d{2}\b/.test(q))return refuse(outside)
  if(/\b(59\d\d)\b/.test(q)&&/\b59(?!30|31)\d\d\b/.test(q))return refuse(outside)
  const times=/alarm|1202|go.ahead|guido|flight director|capcom|guidance|mission control|houston|landing/.test(q)
  const sounds=/hr2\.28|missing voice|voice match|duplicate|uncaptioned|acoustic|earth|copies|waveform|independent (witness|recording)|same transmission/.test(q)||!times&&/audio/.test(q)
  const siglip=/\bsig[ -]?lip(?:[ -]?2)?\b/.test(q)
  const dino=/\bdino(?:[ -]?v?2)?\b/.test(q)
  const photos=siglip||dino||/5930|5931|image|photo|panorama|exposure|geometry|geometric|shadow|location|camera/.test(q)
  let best=relevance.indexOf(Math.max(...relevance))
  if(follow&&previous>=0)best=previous
  else if(transcriptOnly||noSound)best=(times||transcriptOnly&&!sounds)?3:4
  else if(/hr1\.21|guidance|guido/.test(q))best=0
  else if(/hr1\.08|flight director/.test(q))best=1
  else if(/capcom/.test(q)&&!sounds)best=2
  else if(/hr2\.13|go.ahead/.test(q))best=3
  else if(hearing&&!sounds)best=exhibits[best][0]==='time'?best:3
  else if(/duplicates?|independent witnesses|same transmission|copies/.test(q))best=7
  else if(sounds&&!photos)best=exhibits[best][0]==='voice'?best:6
  else if(/hr2\.28|hr1\.15|machine caption|transcript(s)? (alone|miss)|recorded voice/.test(q))best=exhibits[best][0]==='voice'?best:4
  else if(dino||/without (?:the )?titles?|pixels? alone|image alone/.test(q))best=9
  else if(siglip)best=8
  else if(/contradict|5930|5931|panorama|photograph/.test(q))best=exhibits[best][0]==='photo'?best:11
  else if(relevance[best]<.09)return refuse(outside)
  const room=exhibits[best][0]
  const count=/\b(?:how many|count|number|total)\b/.test(q)&&/\b(?:desks?|channels?|circuits?|loops?|paths?|clips?)\b/.test(q)
  let order,answer
  const muted=room!=='photo'&&(transcriptOnly||noSound)
  if(room==='time'){
    order=[[0,1,3,2],[1,0,3,2],[2,3,0,1],[3,0,1,2]][best]
    answer='The printed 1202 code precedes Houston’s go-ahead by 23 seconds. Deliberation may have begun earlier.'
    if(/who gave/.test(q))answer='The printed transcript credits the go-ahead to CC. That role alone cannot identify an individual.'
    if(/when|time|second/.test(q)&&/first|occur|begin|start/.test(q))answer='The printed alarm report precedes the code by four seconds. The go-ahead follows the code by 23 seconds.'
    if(count&&data?.time?.focus&&data.time.channels)
      answer=`The display follows ${data.time.focus.length} desks across ${data.time.channels.length} circuits. Gaps mark missing cuts.`
    if(muted){
      order=[3]
      answer='In print, the request came 18 seconds after the 1202 code and the go-ahead came at 23 seconds.'
    }
    if(inaccessible)answer=muted?'The printed exchange cannot establish who heard or knew what.':'A tape cannot establish who heard or knew what. Compare the internal traffic with the air-to-ground reply.'
  }else if(room==='voice'){
    order=[[0,2,1,3],[1,2,0,3],[2,0,1,3],[3,2,0,1]][best-4]
    answer='HR2.28 lacks a caption. It matches HR1.15 by sound. Timing finds it too.'
    if(best===7)answer='Multiple channels can carry the same line. Collapsing the matches tests a possibility, not a speaker count.'
    if(/\b(?:silent|silence|nobody|no one|no speech|nothing|spoke)\b/.test(q))
      answer='A missing caption is no proof of silence. HR2.28 matches HR1.15 by sound.'
    if(count&&Array.isArray(data?.voice?.rows)&&data.voice.rows.every(r=>typeof r.channel==='string'))
      answer=voiceCount(data.voice.rows)
    if(noSound){order=[0,1];answer='The clock still places HR2.28 nearby. Without sound we cannot compare waveforms.'}
    if(transcriptOnly){order=[0];answer='HR2.28 lacks a machine caption. The text alone cannot identify a match.'}
  }else{
    order=[[0,1,3,2],[1,3,0,2],[2,3,1,0],[3,2,1,0]][best-8]
    const stats=data?.photo?.stats
    const byTitle=data?.atlas?.captionQuery
    answer='5931 follows 5930 on the roll. Follow the sliver of gold on the right of 5930 into the next frame.'
    if(/contradict|disagree/.test(q))answer='The searches rank entire images. Geometry tests whether details line up in one small area.'
    if(stats&&(siglip||dino||/\b(?:titles?|labels?|metadata|file info|catalogue|rank(?:ed|s|ing)?|image alone|pixels? alone|first|top|nearest|best|win(?:s|ner)?)\b/.test(q))){
      const method=byTitle?'the title of 5930':'the image of 5930'
      answer=`DINOv2 ranks 5931 at ${stats.imageRank} by appearance. SigLIP 2 ranks it at ${stats.mixedRank} using ${method}.`
      if(/\b(?:first|top|nearest|win(?:s|ner)?|best)\b/.test(q)){
        const a=nearest(data,0),b=nearest(data,1)
        if(!a||!b)return refuse('These two ranks alone cannot identify the highest-ranked photographs.')
        answer=`DINOv2 puts ${b.frame} first for 5930. SigLIP 2 puts ${a.frame} first using ${method}.`
      }
    }
  }
  if(inaccessible&&room!=='time')answer='The evidence here cannot establish who heard or knew what.'
  const stops=plan(room,order,data,visited,relevance,muted)
  if(follow&&previous>=0&&stops.length)answer=stops[0].why
  // Cross-room prompts carry one contrasting observation into another bay.
  // They do not turn two records into evidence of a common event.
  if(stops.length&&!inaccessible&&!muted&&order.length>2){
    const other=room!=='photo'&&photos?'photo':room!=='time'&&times?'time':room!=='voice'&&sounds?'voice':null
    if(other){
      const extra=plan(other,other==='photo'?[3,2]:other==='voice'?[2,3]:[3,0],data,visited,relevance)
      if(extra.length){
        stops.splice(2,1,extra[0])
        answer='Compare the two investigations. The records support different tests and do not establish a shared event.'
      }
    }
  }
  return stops.length?{answer,stops,abstain:inaccessible,muted}:refuse('The supporting records are missing from this edition. I cannot verify this route.')
}
