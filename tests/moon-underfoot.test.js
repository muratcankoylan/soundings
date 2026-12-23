// The crew's photographs under the visitor's feet: they come when somebody asks for them and not
// before, a little in every frame, and nothing is lost when they do not come at all.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from 'three'
import {moon} from './robot-moon.mjs'
import {visitor} from './robot-body.mjs'
import {createUnderfoot,lightOf} from '../walk/moon/underfoot.js'
import {createRegolith,SOIL} from '../walk/moon/regolith.js'
import {createSun} from '../walk/moon/sun.js'
import {CELLS,WIDECELLS,FARCELLS} from '../walk/moon/ground.js'

globalThis.Image??=class{decode(){return Promise.resolve()}}
const soon=()=>new Promise(setImmediate)
// Two small pictures and a table: the north half belongs to a photograph of 109:32, the south half to one of 111:12.
const [EARLY,LATE]=['as11-40-5854','as11-40-5943']
const TABLE={whole:{file:'whole.webp',box:[-28,-34,92,38],perMetre:5,sha:'1'},near:{file:'near.webp',box:[-18,-16,14,32],perMetre:10,sha:'2'},
  box:[-28,-34,92,38],perMetre:1,photographs:[EARLY,LATE],who:Array.from({length:72},(_,j)=>(j<34?'01':'02').repeat(120))}
function files({fail='',lean=false}={}){
  const f={lean,fail,asked:[],open:0,async table(){f.asked.push('table');if(f.fail==='table')throw Error('HTTP 404');return structuredClone(TABLE)},
    async picture({file,box:[a,b,c,d],perMetre:k}){f.asked.push(file);if(f.fail===file)throw Error('HTTP 404');f.open++;return {width:(c-a)*k,height:(d-b)*k,close(){f.open--}}}}
  return f
}
// A graphics card that writes down what it is asked for.
function card(){
  const drawn=[],c={drawn,target:null,capabilities:{maxTextureSize:4096,getMaxAnisotropy:()=>16},autoClear:true,getRenderTarget:()=>c.target,setRenderTarget(t){c.target=t},getClearColor:v=>v,getClearAlpha:()=>1,setClearColor(){},clear(){},async compileAsync(){},
    render(){drawn.push(c.target.viewport.toArray().concat(c.target.texture.mipmapsAutoUpdate))}}
  return c
}
function sheet(options={},from=files(options)){
  const renderer=card(),issues=[],came=[],uniforms={seenPhotos:{value:null},seenWhole:{value:new T.Vector4()},seenNear:{value:new T.Vector4()},seenEdge:{value:new T.Vector4()},seenLight:{value:new T.Color()},soil:{value:new T.Color(...SOIL)}}
  const under=createUnderfoot({T,renderer,uniforms,flat:from,issue:t=>issues.push(t),laid:t=>came.push(t),quality:'medium',...options})
  return {under,renderer,issues,came,uniforms,from,async run(frames=200){for(let i=0;i<frames;i++){await soon();under.step(1/60)}}}
}
// As the page has them before anybody goes out.
const page=async(from,quality='low')=>{
  const issues=[],m=await moon('_site',{walk:new URL('../walk',import.meta.url).pathname,issue:t=>issues.push(t),link:{flat:from,quality}}),read=[],{scenes,world}=m.outside
  const say=scenes.words.say.bind(scenes.words);scenes.words.say=(w,...more)=>{const ok=say(w,...more);if(ok)read.push(w);return ok}
  const v=visitor(m,{x:4,z:9,rate:20});m.lively=true
  return {...m,scenes,issues,read,u:world.regolith.uniforms,async run(seconds,until=()=>false){for(let t=0;t<seconds&&!until();t+=.05){v.step();await soon()}}}
}

test('nothing of the photographs is asked for before somebody presses P. Then the coarse picture comes first',async()=>{
  const from=files(),{outside,scenes,run,read,issues,u}=await page(from,'medium')
  outside.home();assert.ok(await outside.into('as11-40-5927'));await run(8);scenes.place.turn('door');await run(4);assert.deepEqual(from.asked,[]);assert.equal(u.seenPhotos.value,null)
  scenes.key('KeyP');await run(30,()=>u.seenNear.value.w===1&&read.some(w=>/laid flat/.test(w.title)))
  assert.deepEqual(from.asked,['table','whole.webp','near.webp']);assert.ok(u.seenPhotos.value?.isTexture);assert.ok(u.seenLaid.value===1&&u.seenHow.value===1);assert.equal(from.open,0,'the unpacked pictures are given back')
  const said=read.at(-1);assert.match(said.line,/^Now one of the crew’s own photographs lies on the ground\. It covers \d+ %/);assert.ok(Number(/covers (\d+)/.exec(said.line)[1])>30)
  // P away and back again: nothing is asked for twice.
  scenes.key('KeyP');await run(2);assert.equal(u.seenHow.value,0);assert.match(read.at(-1).line,/museum’s own ground again/)
  scenes.key('KeyP');await run(6);assert.equal(from.asked.length,3);assert.equal(u.seenHow.value,1)
  // The finished picture that somebody takes shows the Moon, and not what is known of it.
  outside.home();assert.equal(u.seenHow.value,0);assert.deepEqual(issues,[]);outside.dispose?.()
})
test('when the photographs do not come, P does what it did before, and nobody reads of an error',async()=>{
  for(const fail of ['table','whole.webp']){
    const from=files({fail}),{outside,scenes,run,read,issues,u}=await page(from)
    outside.home();assert.ok(await outside.into('as11-40-5927'));await run(6);scenes.place.turn('door');await run(4)
    scenes.key('KeyP');await run(25,()=>read.some(w=>/have been taken out here/.test(w.line)));await run(2)
    assert.match(read.at(-1).line,/^By now 51 photographs have been taken out here\. Lit is the ground/);assert.equal(u.seenHow.value,1);assert.equal(u.seenLaid.value,0);assert.equal(u.seenPhotos.value,null)
    assert.equal(issues.length,1);assert.match(issues[0],/photographs on the ground/);assert.ok(read.every(w=>!/HTTP|error|failed/i.test(w.line+w.title)))
    // The line is there again: the next time that somebody presses P they come.
    // What was said when P was switched off goes at once, and not only when they are here.
    const line=()=>document.getElementById('dispatch').hidden?'':document.getElementById('line').textContent
    from.fail='';scenes.key('KeyP');await run(1);assert.match(line(),/^Everything is back/);scenes.key('KeyP');await run(.05);assert.doesNotMatch(line(),/^Everything is back/);await run(25,()=>u.seenLaid.value===1);assert.equal(u.seenLaid.value,1);assert.equal(issues.length,1);outside.dispose?.()
  }
})
test('whoever goes home while they come keeps no unpacked picture in the museum, and finds them there the next time',async()=>{
  const from=files(),{outside,scenes,run,issues,u}=await page(from,'medium')
  outside.home();assert.ok(await outside.into('as11-40-5927'));await run(6);scenes.place.turn('door');await run(4)
  scenes.key('KeyP');await run(5,()=>from.open>0);assert.ok(from.open>0,'one is unpacked and waits');outside.home();await run(5)
  assert.equal(from.open,0,'and it is laid down and closed at home as well');assert.equal(u.seenHow.value,0)
  assert.ok(await outside.into('as11-40-5927'));await run(8);assert.equal(u.seenHow.value,0,'nobody pressed P on this walk')
  scenes.key('KeyP');await run(4);assert.deepEqual(from.asked,['table','whole.webp','near.webp']);assert.ok(u.seenLaid.value===1&&u.seenNear.value.w===1);assert.deepEqual(issues,[]);outside.dispose?.()
})
test('a picture is laid on the sheet in strips, one in a frame, and its small copies are made once',async()=>{
  const {under,renderer,uniforms,run,came,from}=sheet();assert.equal(under.state,'asleep');under.step(1);assert.deepEqual(from.asked,[]);under.start();under.start();assert.equal(under.state,'coming')
  const before=[];for(let i=0;i<120;i++){await soon();await soon();const n=renderer.drawn.length;under.step(1/60);before.push(renderer.drawn.length-n)}
  assert.ok(Math.max(...before)===1,'never two in one frame');assert.deepEqual(from.asked,['table','whole.webp','near.webp']);assert.equal(came.length,1);assert.equal(renderer.target,null,'the card is left as it was')
  // The whole one is 600 by 360 points and lies at the top. The finer one, 320 by 480, lies under it on its side.
  const coarse=renderer.drawn.slice(0,3),fine=renderer.drawn.slice(3),[w,h,a,b]=uniforms.seenEdge.value.toArray();assert.deepEqual([w,h,a,b],[600,360,320,480])
  assert.deepEqual(coarse,[[0,0,600,128,false],[0,128,600,128,false],[0,256,600,104,true]]);assert.deepEqual(fine,[[0,376,128,320,false],[128,376,128,320,false],[256,376,128,320,false],[384,376,96,320,true]])
  const {width,height,texture}=uniforms.seenPhotos.value.renderTarget??under.sheet;assert.ok(width===600&&height===376+320);assert.equal(texture.format,T.RGFormat)
  assert.equal(uniforms.seenNear.value.w,1);assert.equal(under.busy,false);assert.equal(from.open,0)
})
test('whoever has little room or pays for every byte gets the coarse picture alone',async()=>{
  for(const options of [{quality:'low'},{lean:true}]){
    const {under,uniforms,run,from}=sheet(options);under.start();await run()
    assert.deepEqual(from.asked,['table','whole.webp']);assert.equal(under.state,'here');assert.deepEqual(uniforms.seenEdge.value.toArray(),[600,360,0,0]);assert.equal(uniforms.seenNear.value.w,0);assert.equal(from.open,0)
  }
})
test('without the finer picture the coarse one stays, and a card that is too small gets none',async()=>{
  const a=sheet({fail:'near.webp'});a.under.start();await a.run();assert.equal(a.under.state,'here');assert.equal(a.uniforms.seenNear.value.w,0);assert.equal(a.issues.length,1);assert.equal(a.from.open,0)
  // The next time that somebody presses P only the one that is missing is asked for.
  a.from.fail='';a.from.asked.length=0;a.under.start();await a.run();assert.deepEqual(a.from.asked,['near.webp']);assert.equal(a.uniforms.seenNear.value.w,1);assert.equal(a.came.length,1);a.under.start();await a.run(5);assert.equal(a.from.asked.length,1)
  const b=sheet();b.renderer.capabilities.maxTextureSize=512;b.under.start();await b.run();assert.equal(b.under.state,'asleep');assert.equal(b.uniforms.seenPhotos.value,null);assert.match(b.issues.join(),/600 by 696 points/);assert.deepEqual(b.from.asked,['table'],'and no picture is fetched for it')
  const c=sheet({},null);assert.equal(c.under.state,'none');c.under.start();c.under.step(1);assert.equal(c.under.state,'none');c.under.dispose()
})
test('whoever leaves while they come leaves nothing behind',async()=>{
  for(const frames of [0,1,3,5,40]){
    const {under,uniforms,run,from,came}=sheet();let freed=0;under.start();await run(frames)
    uniforms.seenPhotos.value?.addEventListener('dispose',()=>freed++);const had=!!uniforms.seenPhotos.value;under.dispose();await run(20)
    assert.equal(from.open,0,frames+' frames: a picture was left open');assert.equal(uniforms.seenPhotos.value,null);if(had)assert.ok(came.length)
  }
})
test('a photograph is as bright as the soil in the Sun beside it, and can still be read at night',()=>{
  const {under,uniforms}=sheet(),light=new T.Color(1,1,1),sun=deg=>({direction:{y:Math.sin(deg*Math.PI/180)},light}),grey=()=>uniforms.seenLight.value.g*lightOf(147/255)
  const at=(deg,dusk=0)=>{under.step(.1,{sun:sun(deg),sky:{dusk}});return grey()},[walk,noon,low,night]=[at(14.7),at(74),at(1),at(-40,1)]
  // Level soil under the Sun of the walk sends back .03 of the light, and never does a photograph shine more than twice as bright.
  assert.ok(walk>.025&&walk<.045,walk+'');assert.ok(noon>walk&&noon<walk*2,noon+'');assert.ok(low>walk*.4&&low<=walk&&night===low,low+' '+night)
  // film.js lays blue over a night. A photograph leaves it as grey as by day, for that much is taken out before.
  const film=readFileSync(new URL('../walk/moon/film.js',import.meta.url),'utf8'),[,...tint]=film.match(/grey\*vec3\(([\d.]+),([\d.]+),([\d.]+)\),([\d.]+)\*night/).map(Number),share=tint.pop(),weigh=film.match(/grey=dot\(c,vec3\(([\d.,]+)\)\)/)[1].split(',').map(Number)
  const after=dusk=>{under.step(.1,{sun:sun(-40),sky:{dusk}});const c=uniforms.seenLight.value.toArray(),all=c.reduce((n,v,i)=>n+v*weigh[i],0);return c.map((v,i)=>v+(all*tint[i]-v)*share*dusk)}
  const [r,g,b]=after(0);for(const dusk of [.3,1]){const c=after(dusk);assert.ok(Math.abs(c[0]/c[1]-r/g)<.02&&Math.abs(c[2]/c[1]-b/g)<.02,dusk+': '+c)}
  // And the curve of the film is turned round exactly: whatever grey goes in comes out again.
  const [,one,two,three]=film.match(/\(\(([\d.]+)\*e\/\(1\.\+e\)-([\d.]+)\)\/([\d.]+)/).map(Number)
  for(const v of [.1,.4,.576,.86]){const e=lightOf(v)**1.2;assert.ok(Math.abs(((one*e/(1+e)-two)/three)**.72-v)<1e-9,v+'')}
})
test('the ground asks for sixteen pictures at the most, for a phone has no room for more',()=>{
  const many=(n,k)=>new Uint16Array(n*n*k),tiles=[0,1].map(()=>({size:16,span:1.6,shape:many(16,4),shade:many(16,2)})),maps={near:many(CELLS,4),wide:many(WIDECELLS,4),far:many(FARCELLS,4),tiles}
  for(const quality of ['low','medium','high']){
    const ground=createRegolith({T,maps,sun:createSun({T,quality}),quality});ground.attach()
    for(const flight of [false,true]){
      // As the graphics card reads it: without what the other kind of ground is made of.
      const {defines,fragmentShader}=ground.fly(flight),on=[true],text=fragmentShader.split('\n').filter(line=>{
        const [,word,name]=/^\s*#\s*(ifdef|ifndef|if|else|endif)\b\s*(\w*)/.exec(line)??[],has=name in defines
        if(word==='ifdef')on.push(has);else if(word==='ifndef')on.push(!has);else if(word==='if')on.push(true);else if(word==='else')on.push(!on.pop());else if(word==='endif')on.pop()
        return !word&&on.every(Boolean)
      }).join('\n')
      const names=new Set([...text.matchAll(/uniform\s+(?:\w+p\s+)?sampler\w+\s+([^;]+);/g)].flatMap(m=>m[1].split(',').map(n=>n.trim())))
      assert.ok(names.size<=16,`${quality}, ${flight?'from the air':'on foot'}: ${names.size}`);assert.equal(names.has('seenPhotos'),!flight,'nobody walks on photographs in the air')
      // The four of the field near the visitor (field.js) are counted too.
      assert.equal(names.has('nearLight'),!flight)
    }
  }
})
test('no file of the Moon asks for anything over the network by itself',()=>{
  assert.doesNotMatch(readFileSync(new URL('../walk/moon/underfoot.js',import.meta.url),'utf8'),/fetch\(|https?:/)
})
