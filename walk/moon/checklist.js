// What there is to do outside, printed on the cuff of the visitor's left glove.
// Two of the crew had theirs sewn on at the same place:
// https://www.smithsonianmag.com/air-space-magazine/the-fourth-crewmember-37046329/
// Nothing on it has to be done. It ticks itself off and remembers the best.
import {print,GRAVITY} from './frame.js'

const STORE='soundings.outside'
// How it is written on the cuff, how it is said in a sentence, and what its
// number means: a share of so many, seconds, or metres. 'at' says where it begins.
export const TASKS=[
  {id:'leap',cuff:'JUMP',said:'jump',unit:'s'},
  {id:'match',cuff:'SEE WHAT A CAMERA SAW',said:'see what a camera saw',of:1},
  {id:'picture',cuff:'TAKE PICTURES YOURSELF',said:'take pictures yourself',of:12},
  {id:'label',cuff:'LOOK CLOSELY AT SIX THINGS',said:'look closely at six things',of:6},
  {id:'stone',cuff:'THROW A STONE',said:'throw a stone',unit:'m'},
  {id:'quake',cuff:'SHAKE THE SEISMOMETER',said:'shake the seismometer'},
  {id:'word',cuff:'ASK THE PHOTOGRAPHS A WORD',said:'ask the photographs a word'},
  {id:'radio',cuff:'HEAR THE REAL RADIO',said:'hear the real radio'},
  {id:'wish',cuff:'MAKE THE JUMP HOUSTON WANTED',said:'make the jump that Houston wanted at 111:24'},
  {id:'call',cuff:'CALL THE EARTH',said:'call the Earth'},
  {id:'crater',cuff:'RUN TO THE CRATER IN THE EAST',said:'run to the crater in the east'},
  {id:'liftoff',cuff:'TURN THE CLOCK TO LIFTOFF',said:'turn the clock to liftoff'},
  {id:'land',cuff:'LAND EAGLE YOURSELF',said:'land Eagle yourself',at:'at the ladder'}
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
    lines:()=>TASKS.map(t=>({id:t.id,cuff:t.cuff,done:done(t),value:value(t)})),
    // The same for the page behind Escape.
    sentence(){
      const say=t=>t.said+(value(t)?' ('+value(t)+')':''),a=TASKS.filter(done).map(say),b=TASKS.filter(t=>!done(t)).map(say)
      return [a.length&&'Done outside: '+a.join(', ')+'.',b.length&&(a.length?'Still open: ':'To do outside: ')+b.join(', ')+'.'].filter(Boolean).join(' ')
    },
    clear(){best={};try{storage?.removeItem(STORE)}catch{}}
  }
}

const WIDE=512,HIGH=640,LEFT=34,TOP=118,STEP=34
// The line of the list at a place on the page, from 0 to 1 from its upper left corner.
export const lineAt=([x,y])=>x<.02||x>.98?null:TASKS[Math.floor((y*HIGH-TOP+25)/STEP)]??null
// The page of cloth, with what the visitor has done so far.
export function createPage({T,list,keys=true}){
  const canvas=document.createElement('canvas');canvas.width=WIDE;canvas.height=HIGH
  const pen=canvas.getContext('2d'),texture=new T.CanvasTexture(canvas)
  texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=8
  const face=(size,weight=600)=>`${weight} ${size}px "Helvetica Neue",Arial,sans-serif`
  let shown=''
  return {
    texture,
    draw(clock){
      const now=print(clock).slice(0,-3),key=now+list.version
      if(key===shown)return
      shown=key
      pen.fillStyle='#ded9cc';pen.fillRect(0,0,WIDE,HIGH)
      // Threads, one lighter and one darker.
      pen.lineWidth=1
      for(let i=0;i<WIDE;i+=4){pen.strokeStyle=i%8?'#ffffff1c':'#5a503c14';pen.beginPath();pen.moveTo(i+.5,0);pen.lineTo(i+.5,HIGH);pen.stroke()}
      for(let i=0;i<HIGH;i+=4){pen.strokeStyle=i%8?'#ffffff1c':'#5a503c14';pen.beginPath();pen.moveTo(0,i+.5);pen.lineTo(WIDE,i+.5);pen.stroke()}
      pen.setLineDash([9,6]);pen.strokeStyle='#8d8672';pen.lineWidth=2;pen.strokeRect(10,10,WIDE-20,HIGH-20);pen.setLineDash([])
      pen.fillStyle='#16150f';pen.textBaseline='alphabetic'
      pen.font=face(36,700);pen.textAlign='left';pen.fillText('OUTSIDE',LEFT,62)
      pen.font=face(27);pen.textAlign='right';pen.fillText(now,WIDE-LEFT,60)
      pen.fillRect(LEFT,76,WIDE-2*LEFT,3)
      const rows=list.lines()
      rows.forEach((row,i)=>{
        const y=TOP+i*STEP
        pen.strokeStyle='#16150f';pen.lineWidth=2.5;pen.strokeRect(LEFT+1,y-19,21,21)
        if(row.done){
          // Ticked with a felt pen.
          pen.strokeStyle='#1c3f96';pen.lineWidth=5;pen.lineCap='round';pen.lineJoin='round'
          pen.beginPath();pen.moveTo(LEFT+4,y-10);pen.lineTo(LEFT+11,y-1);pen.lineTo(LEFT+29,y-25);pen.stroke()
        }
        const value=row.value.toUpperCase()
        pen.font=face(row.done||/\d/.test(value)?20:16);pen.textAlign='right';pen.fillText(value,WIDE-LEFT,y)
        const room=WIDE-2*LEFT-36-(value?pen.measureText(value).width+12:0)
        pen.font=face(22);pen.textAlign='left';pen.fillText(row.cuff,LEFT+36,y,room)
      })
      const foot=TOP+rows.length*STEP-10
      pen.fillRect(LEFT,foot,WIDE-2*LEFT,2)
      if(keys){pen.font=face(17);pen.fillText('SPACE JUMP   F CAMERA   E ACT   / WORD   [ ] CLOCK',LEFT,foot+25,WIDE-2*LEFT)}
      pen.font=face(15);pen.fillText(keys?'Click a line, or press G and ask: “How do I throw a stone?”':'Touch a line to read how it is done.',LEFT,foot+(keys?46:26),WIDE-2*LEFT)
      pen.font=face(13.5,500);pen.fillStyle='#4a463a'
      pen.fillText('This list is the museum’s. The crew had theirs sewn on here.',LEFT,foot+(keys?66:49),WIDE-2*LEFT)
      texture.needsUpdate=true
    },
    dispose(){texture.dispose()}
  }
}
