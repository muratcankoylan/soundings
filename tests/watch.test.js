// The page of the film says how long and how large the film is, and which second shows what.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read=name=>readFileSync(new URL('../site/'+name,import.meta.url)),page=read('watch.html').toString(),film=read('soundings.mp4')
const boxes=(from,to)=>{const found={};for(let at=from;at<to;){const size=film.readUInt32BE(at);assert.ok(size>=8);found[film.toString('latin1',at+4,at+8)]=[at+8,at+size];at+=size}return found}
const top=boxes(0,film.length),[head]=boxes(...top.moov).mvhd,seconds=film.readUInt32BE(head+16)/film.readUInt32BE(head+12)
test('the film begins before all of it has arrived',()=>assert.ok(top.moov[0]<top.mdat[0]))
test('the page and the home page know how long the film is, and how large',()=>{
  const said=Math.round(seconds);assert.equal(page.match(/\b73 seconds/g).length,4);assert.equal(said,73)
  assert.ok(read('index.html').toString().includes(`Watch the film <span>${Math.floor(said/60).toString().padStart(2,'0')}:${said%60}</span>`))
  assert.equal(Math.round(film.length/1e6),+/film, (\d+) MB/.exec(page)[1])
})
test('the list of what you see follows the film from its first second',()=>{
  const at=[...page.matchAll(/<li><b>(\d):(\d\d)<\/b>/g)].map(([,m,s])=>m*60+ +s)
  assert.equal(at.length,7);assert.equal(at[0],0);assert.ok(at.every((s,i)=>s<(at[i+1]??seconds)))
})
