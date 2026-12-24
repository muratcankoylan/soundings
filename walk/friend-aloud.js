import {lines} from './friend-lines.js'
import {landmarks} from './guide-map.js'

// The companion's own sentences, read by a computer's voice and recorded before the
// museum opened: see companion/. A recording is found by the words themselves, so nobody
// hears anything else than what is written there. What has no recording is only
// written, and so is everything as long as a tape can be heard.
export const table='84536454d4ab5f3c06cade3ff09de37df81e10902cf46dcc84b518f01541505f'
// The clips that a room needs first. The others are fetched shortly before they are said.
const first={
  Shadow:['shadow.come','shadow.yours','shadow.mine','shadow.listen'],
  'The Descent':['descent.come','descent.same'],
  'The First Step':['step.crowd','step.side','step.dark'],
  'The Photographs':['photographs.word','photographs.first'],
  Investigations:['call.offer','call.ask','edge.come','ear.come']
}
// Seconds: how long an answer waits for its file and how long any other sentence does, how
// long for a tape to end, and how much silence there must be behind a tape. A computer that
// draws only a few pictures a second needs some of them to fetch a file and to unpack it,
// so it gets at least that many.
const prompt=.8,patience=1.5,pictures=4,manners=4,breath=.35
// A tape is heard above the first level at the ear. Above the second it cuts in.
const faint=.0022,plain=.005

export function createVoice({read,context,output,recordings,wanted,hushed=()=>null,choose=()=>{},taken=()=>false}){
  const clips=new Map(),files=new Map(),queue=[]
  let book=null,busy=0,refused=0,lost=false,now=null,quiet=9,last=0,over=0,since=null,soft=0
  const willing=()=>!lost&&wanted()&&!hushed()
  const fail=()=>{if(++refused>1)lost=true}
  function open(){
    book??=read(new URL('./companion/lines.json',import.meta.url),table).then(bytes=>{
      for(const [text,[sha,seconds]] of Object.entries(JSON.parse(new TextDecoder().decode(bytes)).clips))clips.set(text,{sha,seconds})
      pump()
    }).catch(()=>{lost=true})
  }
  function pump(){
    while(busy<2&&queue.length&&clips.size&&willing()){
      const text=queue.shift(),clip=clips.get(text)
      if(clip&&!files.has(text))void load(text,clip)
    }
  }
  // What is about to be said is unpacked as soon as it is there, and does not wait for the next picture.
  const unpack=file=>{file.job??=context().decodeAudioData(file.bytes.slice(0)).then(b=>{file.buffer=b},()=>{lost=true}).finally(()=>{file.job=null})}
  async function load(text,{sha}){
    const file={bytes:null,buffer:null}
    files.set(text,file)
    busy++
    try{
      file.bytes=await read(new URL('./companion/'+sha.slice(0,16)+'.mp3',import.meta.url),sha)
      if(since?.text===text)unpack(file)
      // The oldest ones make room. What is said twice is fetched twice, mostly from the browser's own store.
      if(files.size>70)files.delete(files.keys().next().value)
    // Nobody asks again for a file that did not come.
    }catch{files.delete(text);clips.delete(text);fail()}
    finally{busy--;pump()}
  }
  function fetch(texts,front=false){
    if(!willing())return
    open()
    for(const text of front?texts.toReversed():texts){
      const at=queue.indexOf(text)
      if(at>=0)queue.splice(at,1)
      if(!files.has(text))front?queue.unshift(text):queue.push(text)
    }
    if(queue.length>24)queue.length=24
    pump()
  }
  const written=ids=>ids.map(id=>lines[id]?.text).filter(Boolean)

  function stop(fade=.05){
    const v=now
    now=since=null
    if(!v)return
    const ctx=context(),t=ctx.currentTime
    v.gate.gain.setTargetAtTime(0,t,fade/3)
    v.node.stop(t+fade*2)
  }
  // Seconds of speech once it has begun, 0 if this sentence is only written, and null
  // while it is worth another moment. 'keen' is an answer, and nobody waits for that.
  function begin(text,keen=false){
    const ctx=context(),clip=clips.get(text)
    if(!clip&&(clips.size||!book)||!willing()||taken()||ctx?.state!=='running'){since=null;return 0}
    if(since?.text!==text)since={text,at:ctx.currentTime,open:null,asked:0}
    const waited=ctx.currentTime-since.at,file=files.get(text),enough=keen?prompt:patience
    since.asked++
    // The table itself is still on its way.
    if(!clip)return waited<enough||since.asked<pictures?null:0
    if(!file)fetch([text],true)
    else if(file.bytes&&!file.buffer)unpack(file)
    if(quiet<breath&&waited<(keen?prompt:manners))return null
    // The file has its own moment, from when the room was quiet.
    if(since.open===null){since.open=ctx.currentTime;since.asked=1}
    if(quiet>=breath&&!file?.buffer&&(ctx.currentTime-since.open<enough||since.asked<pictures))return null
    since=null
    if(quiet<breath||!file?.buffer)return 0
    stop()
    const mouth=output(),node=ctx.createBufferSource(),gate=ctx.createGain(),v=now={text,node,gate,end:ctx.currentTime+file.buffer.duration}
    node.buffer=file.buffer;file.buffer=null
    node.connect(gate);gate.connect(mouth.input)
    mouth.active(true)
    node.onended=()=>{node.disconnect();gate.disconnect();if(now===v)now=null}
    node.start()
    return node.buffer.duration
  }
  return {begin,stop,fetch,
    // Somebody says whether they want to hear it. Whoever asks for it gets another try, and
    // the table at once: without it the next answer to something typed would only be written.
    choose(on){if(on){if(lost||refused){clips.clear();book=null}lost=false;refused=0}choose(on);if(on&&willing())open()},
    // Every frame. True when a tape has just taken the floor.
    update(at){
      const ctx=context()
      if(!clips.size||ctx?.state!=='running')return false
      const dt=Math.max(0,ctx.currentTime-last),loud=recordings()
      last=ctx.currentTime
      quiet=loud>faint?0:quiet+dt
      over=loud>plain?over+dt:0
      const mouth=now&&output()
      soft=mouth?Math.min(1,mouth.level/.11):0
      if(mouth&&at)mouth.move([at.x,1.2,at.z])
      if(!now||!(over>.03||taken()||!willing()))return false
      stop(.2)
      return true
    },
    room(name,more=[]){fetch(written([...more,...first[name]??first.Investigations]))},
    // What usually comes after a line stands behind it in the list.
    after(id){
      const word=String(id).split('.')[0],ids=Object.keys(lines),at=ids.indexOf(id)
      if(at>=0)fetch(written(ids.slice(at+1,at+4).filter(next=>next.split('.')[0]===word)))
    },
    ahead(place,n=0){const next=landmarks[place]?.facts[n];if(next)fetch([next],true)},
    // Seconds that a sentence would take, or 0 if it is only written.
    seconds:text=>willing()&&context()?.state==='running'?clips.get(text)?.seconds??0:0,
    get able(){return !!clips.size&&willing()&&context()?.state==='running'},
    // The setting that keeps it silent, in the words of the pause page.
    get hushed(){return hushed()},
    get playing(){return !!now},get text(){return now?.text??null},
    get left(){return now?Math.max(0,now.end-context().currentTime):0},
    get level(){return soft},
    snapshot:()=>({able:!!clips.size&&willing(),clips:clips.size,files:files.size,waiting:queue.length,lost,playing:now?.text??null,quiet,loud:recordings()})
  }
}
