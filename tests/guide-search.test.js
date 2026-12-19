import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import {searchPrints} from '../walk/guide-search.js'
import {lexicon} from '../walk/words.js'

const file=name=>readFileSync(new URL('../site/'+name,import.meta.url))
const raw=file('words.bin')
const book=lexicon(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.length))
// The mounted order is committed alongside the word table. Supplying only
// the frame IDs also checks that the ranker never searches the display copy.
const rows=JSON.parse(file('projection.json')).map(([frame])=>({frame}))
const frames=query=>searchPrints(query,book,rows)?.seats.map(i=>rows[i].frame)

test('rank from the installed table, including phrases and rare subjects',()=>{
  assert.deepEqual(frames('solar wind'),['AS11-40-5884','AS11-40-5970','AS11-40-5969'])
  assert.deepEqual(frames('helmet'),['AS11-36-5385','AS11-36-5386','AS11-40-5903'])
  assert.deepEqual(frames('seismometer'),['AS11-40-5953','AS11-37-5551','AS11-37-5550'])
  assert.deepEqual(frames('helicopter'),['S69-41567'])
  assert.deepEqual(frames('plaque'),['AS11-40-5899','AS11-40-5898','AS11-40-5900'])
})

test('require evidence for all concepts, without padding a short result',()=>{
  assert.deepEqual(frames('astronaut flag'),['AS11-40-5875','AS11-40-5874'])
  assert.deepEqual(frames('helmet reflection astronaut'),['AS11-40-5903'])
  assert.deepEqual(frames('visor aldrin'),['AS11-40-5903'])
  assert.deepEqual(frames('splashdown'),['USN-A11-SPLASH'])
  assert.deepEqual(frames('blue earth'),['AS11-37-5434','AS11-36-5308','AS11-44-6696'])
  for(const q of ['red moon','blue','dark white','astronaut crater','michael collins'])
    assert.equal(searchPrints(q,book,rows),null,q)
})

test('a plausible model score, a dropped term or a claim cannot justify lifting a print',()=>{
  const weak=book.ask(book.find('telescope'))
  while(weak.consult());
  assert.ok(Math.max(...weak.p)>.7)
  assert.equal(book.find('flying saucer').text,'flying')
  for(const q of ['telescope','rover','flying saucer','fake moon','real flag','no people',
    'not earth','helmet xyzzy','moon or flag','heroic astronaut','constructor'])
    assert.equal(searchPrints(q,book,rows),null,q)
})

test('accept only canonical terms and describe the leading mounted record',()=>{
  for(const q of [null,1,{},['rocket'],'',' Rocket','rocket ','Rocket','rocket  launch',
    'flag\n','moon.','AS11-40-5903','helmet reflection astronaut visor','a'.repeat(49)])
    assert.equal(searchPrints(q,book,rows),null)
  const index=rows.findIndex(row=>row.frame==='AS11-40-5884')
  const copy=rows.slice()
  copy[index]={...rows[index],label:'The flag and the solar wind collector'}
  const result=searchPrints('solar wind',book,copy)
  assert.equal(result.label,'solar wind')
  assert.equal(result.note,'AS11-40-5884 · The flag and the solar wind collector')
  copy[index]=null
  assert.ok(!searchPrints('solar wind',book,copy).seats.includes(index))
})
