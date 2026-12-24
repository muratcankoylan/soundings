// Whoever turns their phone on the page behind Escape clears the picture behind it: a canvas
// of another size is an empty one. The very lines of walk.js run here.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const code=readFileSync(new URL('../walk/walk.js',import.meta.url),'utf8')
const any=new Proxy(function(){},{get:(o,k)=>k===Symbol.toPrimitive?()=>0:k==='then'?undefined:any,apply:()=>any,set:()=>true})
const cut=(from,to)=>{const a=code.indexOf(from),b=code.indexOf(to,a);assert.ok(a>0&&b>a,from);return code.slice(a,b)}

test('behind the pause the picture is drawn once more after the window has changed, and not without need',()=>{
  for(const active of [false,true]){
    let inside=0,out=0,next=null
    const picture={render(){++inside}},outside={active,open:+active,step(){},live(){},draw(){++out;return active}}
    const names={T:any,canvas:{clientWidth:390,clientHeight:844},camera:any,renderer:any,devicePixelRatio:3,speed:{scale:1,frame:()=>false},afar:{scale:1,frame:()=>false},grain:.7,picture,scene:null,plain:false,given:outside,
      requestAnimationFrame:f=>{next=f},watch(){},updateMedia(){},walker:any,annex:{replay:false,name:'',update(){},guide(){}},el:()=>({checked:false}),state:{reduced:false}}
    const {paint,resize,set}=new Function(...Object.keys(names),`let running=false,started=true,previous=0,drawn=0,first=1,location='',score=null,escort=null,friend=null,audio=null,letter=null,drying=null;
      ${cut('  let least=1,stale=false','\n')}\n${cut('  function resize(){','\n  }\n')}\n  }\n${cut('  function moonlit(dt','  const snapshot=()=>({running,first')};outside=given;resize();return {paint,resize,set:v=>{cleared=v}}`)(...Object.values(names))
    next=paint;set(false);let now=0;const frames=n=>{for(let i=0;i<n;i++){const f=next;next=null;f(now+=17)}},count=()=>{const n=active?out:inside;inside=out=0;return n}
    frames(9);assert.equal(count(),0,'the pause costs nothing');resize();frames(9);assert.equal(count(),1,active?'outside':'inside');resize();frames(1);resize();frames(9);assert.equal(count(),2)
  }
})
