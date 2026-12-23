// The companion stays at home while the visitor walks on the Moon. All it knows
// about an outing is what the outing wrote down in ids and numbers: see 'story'
// in outside.js. Like the rest of the walk this is kept in the page only, and a
// reload forgets it. The records and footprints of earlier visits are kept by
// the browser. They are never told as something the visitor did today.
const object=v=>v&&typeof v==='object'?v:{}
// A number that cannot be right counts as nothing.
const real=(v,most)=>typeof v==='number'&&v>0&&v<=most?v:0,whole=v=>Math.floor(real(v,1e6))
const ids=v=>Array.isArray(v)?[...new Set(v.filter(id=>typeof id==='string'&&/^[a-z0-9-]{1,40}$/.test(id)))].slice(0,200):[]

// A story with everything in its place, whatever arrived. Seconds and metres.
// 'done' and 'best' are records, which may be older than this page. 'today' is
// not: see moon/scenes.js.
export function tidy(raw){
  const s=object(raw),best=object(s.best),today=object(s.today),stone=object(today.stone)
  const metres=real(stone.metres,2000),home=real(stone.home,metres)
  return {trips:whole(s.trips),prints:whole(s.prints),calls:whole(s.calls),pictures:whole(s.pictures),
    matched:ids(s.matched),hours:ids(s.hours),labels:ids(s.labels),done:ids(s.done),
    best:{leap:real(best.leap,60),stone:real(best.stone,2000)},
    today:{leap:real(today.leap,60),steps:whole(today.steps),early:whole(today.early),done:ids(today.done),stone:metres&&home?{metres,home}:null}}
}
// What b has and a had not. A record that was only equalled is not new.
export function since(a,b){
  const fresh=(was,is)=>is.filter(id=>!was.includes(id)),more=(was,is)=>Math.max(0,is-was),record=(was,is)=>is>was?is:0,x=a.today,y=b.today
  return {trips:more(a.trips,b.trips),prints:more(a.prints,b.prints),calls:more(a.calls,b.calls),pictures:more(a.pictures,b.pictures),
    matched:fresh(a.matched,b.matched),hours:fresh(a.hours,b.hours),labels:fresh(a.labels,b.labels),done:fresh(a.done,b.done),
    best:{leap:record(a.best.leap,b.best.leap),stone:record(a.best.stone,b.best.stone)},
    today:{leap:record(x.leap,y.leap),steps:more(x.steps,y.steps),early:more(x.early,y.early),done:fresh(x.done,y.done),
      stone:record(x.stone?.metres??0,y.stone?.metres??0)?y.stone:null}}
}

// Lines about the visitor's own time out there. They are forgotten with it.
export const personal=id=>/^(?:outside|after)\.|\.there\b/.test(id)

export function tripMemory(said=new Set()){
  const nothing=tidy(null),matched=new Set(),hours=new Set(),ways=new Set()
  let outside=null,start=null,before=nothing,news=nothing,trips=0,from=null,away=false,at=-Infinity,earth=null,times=0,left=0
  const read=()=>tidy(outside?.story)
  // There were footprints when they came home, and there are none now. Whoever
  // only stood in a photograph never had any, and has smoothed out nothing.
  const smoothed=()=>left>0&&!read().prints
  function forget(){
    for(const id of said)if(personal(id))said.delete(id)
    for(const set of [matched,hours,ways])set.clear()
    start=read();news=nothing;trips=times=left=0;earth=null
  }
  return {forget,
    follow(source){outside=source},
    // The visitor steps out, and leaves the companion standing in this room.
    leave(room){
      if(smoothed())forget()
      start??=read();before=read();news=nothing;from=room;away=true
    },
    back(clock=0){
      if(!away)return
      news=since(before,read())
      for(const id of news.matched)matched.add(id)
      for(const id of news.hours)hours.add(id)
      ways.add(from)
      if(news.calls)earth=true
      if(this.walked||news.matched.length)times++
      away=false;at=clock;left=read().prints;trips++
    },
    // Everything since this page was opened, for a call in the middle of a trip.
    known:raw=>since(start??nothing,tidy(raw)),
    // What was new when they came home, which room they had left, and when it was.
    get news(){return news},get from(){return from},get at(){return at},
    get trips(){return trips},get away(){return away},
    // Whether they walked on the ground this time.
    get walked(){return news.prints>0||news.today.steps>0},
    // Whether they have been out since this page was opened. Whoever has smoothed
    // out their footprints has not.
    get out(){return trips>0&&!smoothed()},
    // Whether they stood on the ground there, and how often. Somebody can also
    // only fly.
    get been(){return times>0&&this.out},get times(){return times},
    // Their footprints that are out there now.
    get prints(){return read().prints},
    // Whether a room still has its one line about it to give. 'room' is the first
    // part of its ids.
    untold(room){return this.been&&![...said].some(id=>id.startsWith(room+'.there'))},
    matched:id=>matched.has(id),get frames(){return [...matched]},
    hour:id=>hours.has(id),
    // Whether they have ever stepped out of this room.
    left:room=>ways.has(room),
    // Whether they have called the Earth since this page was opened.
    get called(){return since(start??nothing,read()).calls>0},
    // Whether they looked up at the Earth: true, false, or null for not known.
    get earth(){return earth},set earth(value){earth=value},
    // Footprints that were there before this visit. Whose they are is not known.
    get traces(){return trips||away||outside?.trips?0:read().prints}}
}
