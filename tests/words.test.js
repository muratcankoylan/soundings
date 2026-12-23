import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import {SURE,MAYBE,lexicon} from '../walk/words.js'

const raw=readFileSync(new URL('../site/words.bin',import.meta.url))
const book=lexicon(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.length))
const frames=JSON.parse(readFileSync(new URL('../site/projection.json',import.meta.url))).map(p=>p[0])
const at=frame=>frames.indexOf(frame)
const head=JSON.parse(raw.subarray(8,8+raw.readUInt32LE(4)))
// A finished calculation, with every exchange between lookalikes complete.
function ask(text,told){
  const answer=book.ask(book.find(text),told)
  while(answer.consult());
  return answer
}
const heard=text=>book.find(text).heard

test('the table answers for this hang and for no other',()=>{
  assert.equal(head.frames,createHash('sha256').update(frames.join('\n')).digest('hex'))
  const photographs=readFileSync(new URL('../walk/photographs.js',import.meta.url),'utf8')
  assert.ok(photographs.includes("const WORDS='"+createHash('sha256').update(raw).digest('hex')+"'"))
})

test('words are found however they are asked for',()=>{
  for(const text of ['footprint','Show me a footprint','a photograph of a footprint!'])
    assert.equal(heard(text),'footprint')
  assert.equal(heard('a man on the moon'),'man on the moon')
  assert.equal(heard('the far side of the Moon'),'far side of the moon')
  assert.equal(heard('Buzz Aldrin'),'Buzz Aldrin')
  // What was not understood is never shown as if it had been, nor swapped for a neighbour.
  assert.equal(heard('first steps'),'steps')
  for(const text of ['fotprint','first','thrust','rabbi'])assert.deepEqual(book.find(text).parts,[],text)
  assert.equal(heard('a zzyzx dog'),'dog')
  assert.equal(heard('dog zzyzx flag'),'dog, flag')
  assert.deepEqual(book.find('zzyzx').parts,[])
  assert.equal(book.find('  ?! '),null)
  // Signs above a letter are no hindrance, and an unknown word is quoted as it was typed.
  assert.equal(heard('Éagle'),'Eagle');assert.equal(heard('cra\u0301ter'),'crater')
  for(const [text,said] of [['Größe','größe'],['ombre portée','ombre portée'],['gölge','gölge']])assert.deepEqual(book.find(text),{text:book.find(text).text,heard:said,parts:[]},text)
  assert.equal(book.find('тень'),null)
})

test('likeness is never offered as evidence for or against the landing',()=>{
  for(const text of ['fake','hoax','staged','real','genuine','proof','a fake flag','is this moon real?'])
    assert.deepEqual({...book.find(text),text:'',heard:''},{text:'',heard:'',parts:[],claim:true},text)
  for(const word of ['ugly','stupid'])assert.deepEqual(book.find(word).parts,[],word)
})

test('the paper replays one answer about the boot for each fresh footprint search',()=>{
  const markup=readFileSync(new URL('../site/figures.html',import.meta.url),'utf8')
  const shown=[...markup.matchAll(/data-scores="([^"]+)"/g)].map(m=>m[1].split(' '))
  const rows=['AS11-40-5878','AS11-40-5880'].map(at)
  assert.equal(shown.length,rows.length)
  for(const [state,feedback] of [null,true,false].entries()){
    const answer=ask('footprint')
    assert.equal(book.choose(answer.p).length,6)
    if(feedback!==null)answer.answer(rows[1],feedback)
    const picks=book.choose(answer.p)
    rows.forEach((row,i)=>{
      assert.equal(answer.p[row].toFixed(3),shown[i][state])
      assert.equal(picks.includes(row),answer.p[row]>=MAYBE)
    })
  }
})

test('a footprint is certain, a dog is not here',()=>{
  const print=ask('footprint'),dog=ask('dog')
  for(const frame of ['AS11-40-5877','AS11-40-5878'])assert.ok(print.p[at(frame)]>=SURE,frame)
  assert.ok(book.choose(print.p).includes(at('AS11-40-5877')))
  assert.ok(dog.p.every(p=>p<MAYBE))
  assert.deepEqual(book.choose(dog.p),[])
  assert.ok(book.closest(dog.p)>=0)
})

// Two models once agreed, wrongly, that 42 pictures showed a crescent Earth.
test('a print is only sure of a thing its own title names',()=>{
  const title=raw.subarray(8+raw.readUInt32LE(4)+head.arrays.title[1]).subarray(0,frames.length)
  for(const word of ['full moon','crescent earth','lunar module','earth','crater','spacecraft','moon']){
    const {p}=ask(word),said=new Set(head.said[word])
    for(let i=0;i<1360;i++)if(p[i]>=SURE)assert.ok(said.has(title[i]),word+' '+frames[i])
  }
  assert.ok(ask('full moon').p.every(p=>p<SURE))
  // A visitor can still settle what the models could not.
  const moon=ask('full moon'),first=book.choose(moon.p)[0]
  moon.answer(first,true)
  assert.ok(moon.p[first]>=SURE)
})

test('a word that names nothing to point at is asked as a feeling',()=>{
  for(const word of ['far','life','journey','orbit','return','south'])assert.equal(ask(word).feeling,true,word)
  for(const word of ['moon','landing','footprint'])assert.equal(ask(word).feeling,false,word)
})

test('a feeling is offered and never certain',()=>{
  const lonely=ask('loneliness'),chosen=book.choose(lonely.p,true)
  assert.equal(lonely.feeling,true)
  assert.ok(lonely.p.every(p=>p<SURE))
  // The photographer's own shadow, alone on the plain.
  assert.equal(frames[chosen[0]],'AS11-40-5882')
  assert.ok(chosen.length<=9)
})

test('a name is answered by the titles alone',()=>{
  const {parts:[collins]}=book.find('collins'),{parts:[buzz]}=book.find('buzz')
  assert.deepEqual(collins.rows,[])
  assert.ok(buzz.rows.length>0)
  const answer=ask('buzz')
  for(let i=0;i<1360;i++)assert.equal(answer.p[i]>.5,buzz.rows.includes(i))
})

test('no description calls up the portrait of a person, unless their title says so',()=>{
  for(const word of ['monkey','mask','ghost','statue','animal','robot','old','monster']){
    const {parts}=book.find(word)
    if(!parts.length)continue
    const answer=ask(word),said=new Set(head.said[parts[0].word])
    for(const i of head.people)if(!said.size)assert.equal(answer.p[i],0,word+' '+frames[i])
  }
  assert.ok(head.people.length>=37)
})

test('one answer moves the word and the prints that look like it',()=>{
  const row=at('AS11-40-5903'),before=ask('walking').p.slice()
  const yes=ask('walking'),hops=yes.answer(row,true)
  assert.ok(yes.p[row]>=SURE)
  assert.equal(hops[row],0)
  const alike=[...hops.keys()].filter(i=>hops[i]===1&&before[i]>0),others=[...hops.keys()].filter(i=>hops[i]>3&&before[i]>.05&&before[i]<SURE)
  const gain=rows=>rows.reduce((sum,i)=>sum+yes.p[i]-before[i],0)/rows.length
  assert.ok(alike.length>2&&others.length>2)
  assert.ok(alike.every(i=>yes.p[i]>before[i]))
  assert.ok(gain(alike)>gain(others),gain(alike)+' '+gain(others))
  const no=ask('walking');no.answer(row,false)
  assert.ok(no.p[row]<.05)
  // Two visitors who disagree leave it open.
  no.answer(row,true)
  assert.ok(no.p[row]>MAYBE&&no.p[row]<SURE)
  assert.deepEqual(no.told.get(row),[1,1])
  // The same answers remembered from an earlier visit have the same effect.
  const later=ask('walking',new Map([[row,[1,1]]]))
  for(let i=0;i<later.p.length;i++)assert.ok(Math.abs(later.p[i]-no.p[i])<1e-5)
})

test('the large photograph at the end of the room never leaves its wall',()=>{
  for(const word of ['earth','planet','blue','home'])assert.equal(ask(word).p[1360],0)
})
