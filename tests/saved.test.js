// An iPhone asks whether a file may be saved, and reads it only after the answer. Until
// then the address of the file has to lead somewhere.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
test('a file that somebody saves is there for a minute',()=>{
  for(const [name,count] of [['walk.js',1],['asking.js',1]]){
    const code=readFileSync(new URL('../walk/'+name,import.meta.url),'utf8'),waits=[...code.matchAll(/setTimeout\(\(\)=>URL\.revokeObjectURL\([^)]*\),([\d_]+)\)/g)].map(m=>Number(m[1].replace(/_/g,'')))
    assert.equal(waits.length,count,name);for(const ms of waits)assert.ok(ms>=60000,name+' '+ms)
    assert.equal(code.split('.download=').length-1,count,name+' saves something else as well')
  }
})
