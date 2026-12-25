import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,readFileSync} from 'node:fs'
import {KINDS} from '../walk/moon/labels.js'

const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8')
const page=read('site/credits.html'),text=page.replace(/<(?:style|svg)[\s\S]*?<\/(?:style|svg)>/g,'').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ')
const plan=JSON.parse(read('site/tranquility.json')),ledger=read('museum/CREDITS.md')

test('the page about what is real says the numbers of the data',()=>{
  assert.match(text,new RegExp(`Where ${plan.cameras.length} cameras stood`))
  assert.match(text,/1,361 photographs/)
  const c=plan.cameras.find(c=>c.id==='as11-40-5903')
  assert.match(page,new RegExp(`good to ${Math.round(c.sure*100)} cm`))
})
test('the drawing of the shadow is true: its length, its height and its angle belong together',()=>{
  const [,x0,x1]=/class="dark" d="M(\d+) 150H(\d+)/.exec(page),[,top]=/class="pole" d="M\d+ 150V(\d+)/.exec(page)
  const times=(x1-x0)/(150-top),said=+/([\d.]+) times as long/.exec(page)[1],angle=+/([\d.]+)°/.exec(page)[1]
  assert.ok(Math.abs(times-said)<.05,times+' and '+said)
  assert.ok(Math.abs(Math.atan(1/times)*180/Math.PI-angle)<.1)
})
test('it promises the words that the labels on the Moon really use',()=>{
  for(const word of [KINDS.measured,KINDS.reconstructed])assert.ok(text.includes(`“${word}”`),word)
  assert.ok(read('walk/lines-descent.js').includes('Raja week copy')&&text.includes('“Raja week copy”'))
})
test('what a teacher has to know first stands first, and every record has a list that a person can read',()=>{
  const lead=/<h1>[^]*?<p>([^]*?)<\/p>/.exec(page)[1]
  assert.match(page,/<h2 id="who">Who made it<\/h2>[^]*?Muratcan Koylan created Soundings/)
  for(const words of ['AI','Tranquility Base','most of the labels','No historian has checked it yet.'])assert.ok(lead.includes(words),words)
  assert.doesNotMatch(page,/href="[^"]+\.json"/)
  const lists=read('site/lists.py');for(const name of ['photographs','recordings','film'])assert.ok(page.includes(`href="./${name}.html"`)&&lists.includes(`'credits/${name}.html'`),name)
  assert.match(read('site/build.py'),/result\.update\(lists\(result\)\)/)
})
test('nobody who is named in the ledger is missing',()=>{
  for(const name of ['Bosmeny','James Bilbrey','Lowry Digital','Mitch Bucklew','Eric M. Jones','Ben Feist','Robin Wheeler','Floyd V. Bennett','Erik Anderson','Charles Francis','Olaf Frohn','Jean Meeus','NASSP','Spacelog','Eleven Music','Runway'])
    assert.ok(ledger.includes(name)&&text.includes(name),name)
  for(const name of ['Amal Kumar','Rob Tuytel'])assert.ok(read('museum/room/SOURCES.md').includes(name)&&text.includes(name),name)
  for(const by of ['Pustynski','Batson','Wagner'])assert.ok(plan.sources.some(s=>s.by.includes(by))&&text.includes(by),by)
})
test('every link of the project itself leads somewhere',()=>{
  for(const [,link] of page.matchAll(/(?:href|src)="(\.[^"]+)"/g)){
    if(/^\.\.\/(museum\/|tranquility\/|paper\/|$)|^\.\/(?:photographs|recordings|film)\.html$/.test(link))continue
    assert.ok(existsSync(new URL(link==='./credits.css'?'../site/credits.css':'../site/'+link.slice(3),import.meta.url)),link)
  }
})
