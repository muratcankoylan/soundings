// What there is to do outside, printed on the cuff of the visitor's left glove.
// Two of the crew had theirs sewn on at the same place:
// https://www.smithsonianmag.com/air-space-magazine/the-fourth-crewmember-37046329/
// Nothing on it has to be done. It ticks itself off and remembers the best. missions.js leads
// through it, one thing at a time.
import {print,GRAVITY} from './frame.js'

const STORE='soundings.outside'
// How it is said in a sentence, and what its number means: a share of so many, seconds, or
// metres. 'at' says where it begins.
export const TASKS=[
  {id:'leap',said:'jump',unit:'s'},
  {id:'match',said:'see what a camera saw',of:1},
  {id:'picture',said:'take pictures yourself',of:12},
  {id:'label',said:'look closely at six things',of:6},
  {id:'stone',said:'throw a stone',unit:'m'},
  {id:'quake',said:'shake the seismometer'},
  {id:'word',said:'ask the photographs a word'},
  {id:'radio',said:'hear the real radio'},
  {id:'wish',said:'make the jump that Houston wanted at 111:24'},
  {id:'call',said:'call the Earth'},
  {id:'crater',said:'run to the crater in the east'},
  {id:'liftoff',said:'see Eagle leave'},
  {id:'land',said:'land Eagle yourself',at:'at the ladder'}
]
// How high somebody was who came down so many seconds after a jump from level ground.
export const high=seconds=>GRAVITY*seconds*seconds/8
const known=new Set(TASKS.map(t=>t.id))
const tidy=v=>Number.isFinite(v)&&v>0?Math.min(9999,v):0

// 'of' says how many there are of something, by id.
export function createList({storage=null,of={},record=()=>{}}={}){
  let best={}
  // The museum may be open in another window as well. The better of the two counts.
  function read(){try{for(const [id,v] of Object.entries(JSON.parse(storage?.getItem(STORE)??'{}')??{}))if(known.has(id)&&tidy(v)>(best[id]??0))best[id]=tidy(v)}catch{}}
  const keep=()=>{read();try{storage?.setItem(STORE,JSON.stringify(best))}catch{}}
  read()
  const most=t=>of[t.id]??t.of??0
  const done=t=>(best[t.id]??0)>=(most(t)&&t.id==='label'?most(t):t.unit||most(t)?1e-9:1)
  const value=t=>{
    const v=best[t.id]??0
    if(!v)return t.at??''
    if(t.id==='leap')return `${high(v).toFixed(1)} m, ${v.toFixed(1)} s`
    if(t.unit)return v.toFixed(v<10?1:0)+' '+t.unit
    return most(t)?Math.min(v,most(t))+' of '+most(t):''
  }
  return {
    // Keeps the best. True when this was done for the first time ever.
    mark(id,v=1){
      const t=TASKS.find(t=>t.id===id),was=best[id]??0
      if(!t||!(tidy(v)>was))return false
      const before=done(t);best[id]=tidy(v);keep()
      if(before||!done(t))return false
      record('outside/done',id);return true
    },
    get version(){return JSON.stringify(best)},
    get done(){return TASKS.filter(done).length},
    story:()=>({done:TASKS.filter(done).map(t=>t.id),best:{...best}}),
    lines:()=>TASKS.map(t=>({id:t.id,done:done(t),value:value(t)})),
    // The same for the page behind Escape.
    sentence(){
      const say=t=>t.said+(value(t)?' ('+value(t)+')':''),a=TASKS.filter(done).map(say),b=TASKS.filter(t=>!done(t)).map(say)
      return [a.length&&'Done outside: '+a.join(', ')+'.',b.length&&(a.length?'Still open: ':'To do outside: ')+b.join(', ')+'.'].filter(Boolean).join(' ')
    },
    clear(){best={};try{storage?.removeItem(STORE)}catch{}}
  }
}

const WIDE=512,HIGH=640,LEFT=34
// The page of cloth: the mission that is on, in letters that can be read at arm's length, and
// a box for each of all of them. 'page' comes from missions.js.
export function createPage({T,more='M shows all of them.'}){
  const canvas=document.createElement('canvas');canvas.width=WIDE;canvas.height=HIGH
  const pen=canvas.getContext('2d'),texture=new T.CanvasTexture(canvas)
  texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=8
  const face=(size,weight=600)=>`${weight} ${size}px "Helvetica Neue",Arial,sans-serif`
  // Writes words into lines of that width, and returns where the next line would stand.
  function lines(text,x,y,wide,high){
    let line=''
    for(const word of text.split(' ')){
      const next=line?line+' '+word:word
      if(line&&pen.measureText(next).width>wide){pen.fillText(line,x,y);y+=high;line=word}else line=next
    }
    if(line)pen.fillText(line,x,y)
    return y+high
  }
  function tick(x,y,size){
    // Ticked with a felt pen.
    pen.strokeStyle='#1c3f96';pen.lineWidth=5;pen.lineCap='round';pen.lineJoin='round'
    pen.beginPath();pen.moveTo(x+size*.15,y+size*.5);pen.lineTo(x+size*.45,y+size*.88);pen.lineTo(x+size*1.25,y-size*.22);pen.stroke()
  }
  function box(x,y,size,done){pen.strokeStyle='#16150f';pen.lineWidth=2.5;pen.strokeRect(x,y,size,size);if(done)tick(x,y,size)}
  let shown=''
  return {
    texture,
    draw(clock,{n=0,title='',steps=[],done=[]}={}){
      const now=print(clock).slice(0,-3),key=now+JSON.stringify([n,title,steps,done])
      if(key===shown)return
      shown=key
      pen.fillStyle='#ded9cc';pen.fillRect(0,0,WIDE,HIGH)
      // Threads, one lighter and one darker.
      pen.lineWidth=1
      for(let i=0;i<WIDE;i+=4){pen.strokeStyle=i%8?'#ffffff1c':'#5a503c14';pen.beginPath();pen.moveTo(i+.5,0);pen.lineTo(i+.5,HIGH);pen.stroke()}
      for(let i=0;i<HIGH;i+=4){pen.strokeStyle=i%8?'#ffffff1c':'#5a503c14';pen.beginPath();pen.moveTo(0,i+.5);pen.lineTo(WIDE,i+.5);pen.stroke()}
      pen.setLineDash([9,6]);pen.strokeStyle='#8d8672';pen.lineWidth=2;pen.strokeRect(10,10,WIDE-20,HIGH-20);pen.setLineDash([])
      pen.fillStyle='#16150f';pen.textBaseline='alphabetic'
      pen.font=face(27,700);pen.textAlign='left';pen.fillText(n?`MISSION ${n} OF ${done.length}`:'OUTSIDE',LEFT,60)
      pen.font=face(27);pen.textAlign='right';pen.fillText(now,WIDE-LEFT,60);pen.textAlign='left'
      pen.fillRect(LEFT,76,WIDE-2*LEFT,3)
      pen.font=face(38,700);let y=lines(n?title.toUpperCase():'WALK AS YOU LIKE',LEFT,126,WIDE-2*LEFT,43)+4
      for(const {key,say,state} of steps){
        if(y>470)break
        box(LEFT+1,y-20,23,state==='done')
        pen.fillStyle='#16150f';let x=LEFT+42
        if(key){pen.font=face(23,700);const wide=pen.measureText(key).width+16;pen.lineWidth=2;pen.strokeStyle='#16150f';pen.strokeRect(x,y-23,wide,30);pen.fillText(key,x+8,y);y+=33}
        pen.font=face(23);y=lines(say,x,y,WIDE-LEFT-x,28)+10
      }
      const size=22,gap=(WIDE-2*LEFT-size)/Math.max(1,done.length-1)
      done.forEach((d,i)=>box(LEFT+i*gap,536,size,d))
      pen.fillStyle='#16150f';pen.font=face(18);pen.fillText(`${done.filter(Boolean).length} of ${done.length} done. ${more}`,LEFT,589)
      pen.font=face(13.5,500);pen.fillStyle='#4a463a';pen.fillText('This page is the museum’s. The crew had their list sewn on here.',LEFT,613,WIDE-2*LEFT)
      texture.needsUpdate=true
    },
    dispose(){texture.dispose()}
  }
}
