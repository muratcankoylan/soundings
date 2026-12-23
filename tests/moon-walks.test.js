// The museum's own walks ask questions and give answers: see walk/moon/walks.js. Here every
// one of their sentences is held against the data, and the shadow is measured on the ground.
// Whoever changes a sentence has to change its line in here as well.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {moon} from './robot-moon.mjs'
import {WALKS} from '../walk/moon/walks.js'
import {WORDS,TITLE,read,write} from '../walk/moon/tour.js'
import {unpack} from '../walk/moon/postcard.js'
import {sky} from '../walk/moon/ephemeris.js'
import {HATCH,INSIDE,LANDING,LIFTOFF,STEP} from '../walk/moon/frame.js'

globalThis.Image??=class{decode(){return Promise.resolve()}}
const {cameras,paths,events,things}=JSON.parse(readFileSync(new URL('../site/tranquility.json',import.meta.url)))
const outside=cameras.filter(c=>c.on!=='window'),moment=id=>events.find(e=>e.id===id),thing=id=>things.find(r=>r.id===id)
const shot=n=>outside.find(c=>c.id==='as11-40-'+n),far=c=>Math.hypot(c.east,c.south)
// What one of them did at a second, or null while he was inside. What he did when his words were these.
const doing=(who,t)=>paths[who].findLast(s=>s.t<=t+3)?.what??null,deed=(who,words)=>{const s=paths[who].find(s=>words.test(s.what));assert.ok(s,`${who}: ${words}`);return s}
const minutes=(a,b)=>(b-a)/60,within=(v,a,b,what)=>assert.ok(v>=a&&v<=b,`${what}: ${v}`)
const [picture,shadow,camera]=WALKS,says=(walk,n,...parts)=>{for(const p of parts)assert.ok(walk.stops[n-1].words.includes(p),`${walk.title}, ${n}: “${p}” is not there any more`)}

test('each of them has five places that a link can hold, with a sentence for every one',()=>{
  assert.equal(WALKS.length,3)
  for(const walk of WALKS){
    assert.equal(walk.stops.length,5);assert.ok([...walk.title].length<=TITLE);assert.deepEqual(read(write(walk)),{by:'',...walk})
    for(const {at,words} of walk.stops){
      assert.ok(words&&[...words].length<=WORDS&&!/['"]|\bfirst ever\b/.test(words),words);assert.ok(/^as11-/.test(at)?outside.some(c=>c.id===at):unpack(at,()=>0),at)
    }
  }
})
test('“What is not in the picture?” gives true answers',()=>{
  assert.deepEqual(picture.stops.map(s=>s.at.slice(8)),['5860','5882','5921','5961','5903'])
  const [one,two,three,four,five]=picture.stops.map(s=>shot(s.at.slice(8)))
  says(picture,1,'one of them took this picture');assert.equal(one.by,'armstrong');assert.match(one.title,/ladder/)
  says(picture,2,'He was still inside Eagle','An hour later he is out here too','a long shadow');assert.equal(doing('aldrin',one.t),null);within(minutes(one.t,two.t),55,65,'an hour');assert.ok(two.by==='aldrin'&&/shadow/.test(two.title))
  says(picture,3,'The man with the camera himself','This engine slowed the landing down');assert.equal(three.by,'aldrin');assert.match(three.title,/descent engine/)
  says(picture,4,'There is no crater, only a few faint rays','sixty metres from Eagle','One man ran here alone','What is the other one doing');assert.match(thing('eagle-engine').line,/left no crater here, only a few faint rays/);within(far(four),57,63,'sixty metres');assert.equal(four.by,'armstrong')
  assert.match(paths.armstrong.find(s=>/5954 to 5961/.test(s.what)).source,/he runs/)
  says(picture,5,'He gets a tube ready, to bring up soil','Look into his visor');assert.match(doing('aldrin',four.t),/tube for a core of soil/);assert.ok(five.by==='armstrong'&&/reflected in his visor/.test(five.title))
})
test('“The way of one camera” is the way it went',()=>{
  assert.deepEqual(camera.stops.map(s=>s.at.slice(8)),['5850','5886','5899','5923','5970'])
  const [one,two,three,four,five]=camera.stops.map(s=>shot(s.at.slice(8))),changes=[/^Takes the camera from the table/,/^Hands the camera to Armstrong/,/^Takes the camera from Armstrong/,/^Gives the camera to Armstrong/].map(w=>deed('aldrin',w).t)
  says(camera,1,'just pulled the camera down on a line','its first picture outside','change hands four times');assert.equal(outside[0],one);assert.ok(outside.every(c=>c.t>=one.t));within(one.t-deed('armstrong',/^Pulls the camera down on the line/).until,0,120,'just')
  // Between two changes all photographs are of one man.
  const hands=t=>changes.filter(c=>c<=t).length;assert.deepEqual([one,two,three,four,five].map(c=>hands(c.t)),[0,1,2,3,4]);for(const c of outside)assert.equal(c.by,hands(c.t)%2?'aldrin':'armstrong',c.id)
  says(camera,2,'Buzz Aldrin has it now','we see Neil Armstrong: he stands at the scale with the soil','about two of every three');assert.match(doing('armstrong',two.t),/^Stands at the scale with the soil/);within(outside.filter(c=>c.by==='armstrong').length/outside.length,.62,.71,'two of three')
  says(camera,3,'just handed it back','the plaque on the leg with the ladder','It is still there');within(three.t-changes[1],0,60,'just');assert.match(three.title,/plaque/);assert.match(thing('eagle-plaque').line,/still there/)
  says(camera,4,'High over Eagle stands the Earth','He tries to catch it');assert.match(four.title,/Earth in the sky/);assert.match(doing('aldrin',four.t),/tries to catch the Earth/)
  says(camera,5,'Armstrong has it back','The last picture outside went off by accident','He took the film out','It fell on its way up','he picked it up');assert.ok(outside.every(c=>c.t<=five.t))
  const packs=deed('armstrong',/then the film off the camera/),falls=moment('film-falls'),lifts=deed('armstrong',/^Picks up the dropped film/);assert.match(packs.source,/5970 went off by accident/);assert.match(falls.what,/falls off .+ on its way up/);assert.ok(packs.t<falls.t&&falls.t<lifts.t)
})
test('“Follow the shadow” has the Sun and the shadow where they were',async()=>{
  const {T,world}=await moon('_site',{walk:new URL('../walk',import.meta.url).pathname}),stops=shadow.stops.map(s=>unpack(s.at,()=>0)),times=stops.map(s=>s.t),ray=new T.Raycaster(),real=shot('5882a')
  ray.layers.enableAll();ray.far=80;const high=t=>Math.round(sky(t).sun.elevation)
  // The farthest spot in the shade behind Eagle, in metres from its middle. The ground there falls into the shade in steps of ten centimetres.
  const end=t=>{
    world.time(t);world.standing.updateMatrixWorld(true);const {azimuth,elevation}=sky(t).sun,[a,e]=[azimuth,elevation].map(v=>v*Math.PI/180),dir=new T.Vector3(Math.sin(a)*Math.cos(e),Math.sin(e),-Math.cos(a)*Math.cos(e))
    const dark=(d,u)=>{const x=-Math.sin(a)*d-Math.cos(a)*u,z=Math.cos(a)*d-Math.sin(a)*u;ray.set(new T.Vector3(x,world.ground.height(x,z)+.02,z),dir);return ray.intersectObject(world.standing,true).some(h=>h.object.visible&&Math.hypot(h.point.x,h.point.z)<6)}
    for(let d=29;d>12;d-=.1)for(let u=-1;u<0;u+=.1)if(dark(d,u))return d
  }
  const [one,two,three,four,five]=times.map(end),open=end(HATCH)
  says(shadow,1,'Eagle landed four minutes ago','eleven degrees high','about 27 metres from its middle');assert.equal(Math.floor(minutes(LANDING,times[0])),4);assert.equal(high(times[0]),11);within(one,26,28,'about 27 metres')
  says(shadow,2,'Six and a half hours later','the first step','about five metres shorter');assert.equal(times[1],STEP);within(minutes(times[0],times[1])/60,6.4,6.7,'six and a half hours');within(one-two,4.4,5.7,'about five metres')
  says(shadow,3,'Here Buzz Aldrin photographed the end of the shadow','to half a metre');assert.ok(real.by==='aldrin'&&/shadow of Eagle/.test(real.title));assert.ok(Math.abs(times[2]-real.t)<.1&&Math.hypot(stops[2].position[0]-real.east,stops[2].position[2]-real.south)<.01)
  // Where its outermost dark point lies in the scan, laid on the ground through the measured camera: 20.65 to 20.75 metres.
  within(three,20.2,21.2,'the end in his picture')
  says(shadow,4,'The hatch is closed','two and a half hours','about one and a half metres');assert.equal(times[3],INSIDE);within(minutes(HATCH,INSIDE)/60,2.45,2.6,'two and a half hours');within(open-four,1.1,1.9,'about one and a half metres')
  says(shadow,5,'22 degrees','more than ten metres nearer','In two minutes the upper half of Eagle takes off');assert.equal(high(times[4]),22);assert.ok(one-five>10.3,one-five);within(LIFTOFF-times[4],100,140,'two minutes')
  // Whoever stands there has the end of the shadow before them, a few steps away.
  for(const i of [0,1,3,4])within(-stops[i].position[0]-[one,two,three,four,five][i],2,5,'steps to the end from place '+(i+1))
})
