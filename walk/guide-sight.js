// Raw gaze, the last sustained look and a deliberately chosen reference are
// different things. Moving past a print on a turn must not change a comparison.
export function createSight({room,read,atlas}){
  let elapsed=0,candidate=null,since=0,now=0,current=null,recent=null,prior=null
  let suppressed=false,scanning=false,reference=null,anchor=null,links=null,relation=null
  let approach=null,selected=null,fact=0,area,ranks=false
  function drop(){
    reference=approach=selected=anchor=links=relation=null
    fact=0
    ranks=false
  }
  function clear(){
    drop()
    scanning=suppressed=false
    current=recent=prior=candidate=area=null
    elapsed=since=now=0
  }
  function lock(point){
    if(current===point)return
    if(point&&point!==recent){prior=recent;recent=point}
    current=point
  }
  function previous(){return current?prior:recent}
  function centre(c){
    if(c.held)return atlas.find(c.held)
    if(c.frames.length)return null
    const hit=read(room())
    return hit?.kind==='photo'?atlas.byId(hit.id):null
  }
  function update(dt,c){
    if(!atlas)return
    now+=dt
    elapsed+=dt
    if(area!==room()){
      lock(null)
      if(!approach&&area!=null)drop()
      area=room()
      candidate=null
      elapsed=.2
    }
    if(elapsed<.16)return
    elapsed=0
    const point=centre(c)
    if(candidate!==point){
      candidate=point
      since=now
      if(current!==point)lock(null)
    }
    if(point&&now-since>=.24){
      if(point!==recent&&point!==reference&&!approach)select(null)
      lock(point)
    }
  }
  function observe(point){
    if(!point)return
    lock(point)
    candidate=point
    since=now
  }
  function select(point){
    if(reference!==point)fact=0
    reference=point
  }
  function subject(c){
    return atlas.find(c.held)??reference??centre(c)??current??atlas.find(c.carried)
  }
  function compare(point){
    suppressed=false
    if(anchor===point)return
    anchor=point
    ranks=false
    const modes=['image','title','next','match']
    links=modes.flatMap(mode=>{
      const peer=atlas.neighbour(point,mode)
      return peer?[{mode,point:peer,rank:atlas.evidence(point,peer)}]:[]
    })
    relation=null
  }
  function source(c,method){
    // “Next” after a model result asks for the source’s next exposure.
    // A second “next” advances the roll instead of repeating the same walk.
    if(anchor&&method){
      if(['next','previous'].includes(method)&&['next','previous'].includes(relation))
        return approach??selected??anchor
      return anchor
    }
    return subject(c)
  }
  function explain(){
    if(!anchor)return null
    const next=links.find(l=>l.mode==='next')?.point
    const print=approach??selected
    const peer=print&&print!==anchor?print:next??links[0]?.point
    if(!peer)return 'There’s no comparison for this frame.'
    const rank=atlas.evidence(anchor,peer)
    if(!rank)return 'I don’t have both search ranks for those two prints.'
    const label=p=>p.frame.split('-').at(-1)
    ranks=true
    const distance=Math.hypot(anchor.x-peer.x,anchor.y-peer.y,anchor.z-peer.z).toFixed(2)
    const note=rank.points?' The scans share '+rank.points+' matched points.':
      ' A high rank alone can’t establish that the views overlap.'
    const intro=peer===next?label(peer)+' follows '+label(anchor)+' on the roll. It':
      'In a search from '+label(anchor)+', '+label(peer)
    return intro+' ranks '+rank.image+' by image and '+rank.title+' by title.'+note+
      ' The prints hang '+distance+' m apart.'
  }
  function start(point,mode){
    if(!mode)drop()
    suppressed=false
    relation=mode
    approach=point
    selected=null
    select(point)
  }
  function arrive(c,walking){
    const p=approach
    approach=null
    selected=p
    select(p)
    if(!walking)return 'You’re beside '+p.name+'. '+p.location
    const exact=centre(c)===p
    if(exact)observe(p)
    return exact?p.frame+' · '+p.detail:'We’ve reached the aisle for '+p.frame+'. '+p.location
  }
  function more(){
    if(!reference)return null
    if(fact<reference.facts.length)return reference.facts[fact++]
    return 'That’s all I can verify for this print. The catalogue entry is '+reference.frame+'.'
  }
  // The same atlas that powers the chart can answer a question before the
  // visitor opens it. A passing glance never changes the chart's source.
  function comparison(){
    const source=anchor??current
    if(!source)return null
    const image=atlas.neighbour(source,'image'),title=atlas.neighbour(source,'title')
    if(!image||!title)return null
    const next=atlas.neighbour(source,'next')
    const points=next&&atlas.evidence(source,next)?.points
    return {source:source.frame,image:image.frame,title:title.frame,
      ...(next?{next:next.frame,...(points?{points}:{})}:{})}
  }
  function view(distance){
    const peers=comparison()
    return {...(peers?{peers}:{}),frame:current?.frame??null,last:previous()?.frame??null,tracking:approach?.frame??reference?.frame??null,
      ...(anchor?{anchor:anchor.frame}:{}),
      scanning,distance:distance>0?Math.min(250,Math.ceil(distance)):null}
  }
  return {update,clear,drop,source,explain,select,compare,start,arrive,observe,more,view,
    inspect(c){const p=centre(c);if(p)observe(p);return p},
    scan(value){scanning=value;suppressed=!value;if(!value){anchor=links=relation=selected=null}},
    visual:()=>({scanning,anchor,links,ranks,relation,approach:suppressed?null:approach,selected:!suppressed&&reference===selected?selected:null,current}),
    get anchor(){return anchor},get reference(){return reference},get last(){return previous()},
    get target(){return approach},get current(){return current}}
}

const method={image:'DINOv2’s nearest image',title:'The first SigLIP 2 title result',
  next:'The next frame number on this roll',previous:'The preceding frame number on this roll'}
export function connection(source,mode,point){
  if(mode==='origin')return 'Back to the starting print, '+source.frame+'.'
  if(mode==='match')return source.relation
  return method[mode]+' for '+source.frame+' is '+point.frame+'.'
}
export function compareCaption(sight){
  const {anchor,links}=sight.visual()
  const match=mode=>links.find(l=>l.mode===mode)?.point
  const image=match('image'),title=match('title'),next=match('next')
  const short=p=>p.frame.split('-').at(-1)
  const parts=[]
  if(image&&title)parts.push(image===title?'Both searches lead from '+short(anchor)+' to '+short(image)+'.':
    'For '+short(anchor)+', DINOv2 finds '+short(image)+' by image. SigLIP 2 finds '+short(title)+' by title.')
  if(image&&!title)parts.push('DINOv2’s nearest image is '+short(image)+'.')
  if(title&&!image)parts.push('The first title result is '+short(title)+'.')
  if(next&&anchor.reason==='overlap'&&next===match('match')){
    parts.push('The next frame, '+short(next)+', shares '+anchor.support+' matched points with this one.')
  }else{
    if(next)parts.push('Next on the roll is '+short(next)+'.')
    if(anchor.relation&&next!==match('match')&&image!==match('match'))parts.push(anchor.relation)
  }
  return parts.join(' ')||anchor.detail
}
