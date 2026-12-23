// A browser may keep a file of the program that did not arrive, and then answers every
// further request for it with the same failure, until the page is loaded again.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
test('whoever is asked to try once more also reads what helps if that does not',()=>{
  for(const name of ['walk.js','moon/index.js']){
    const lines=[...readFileSync(new URL('../walk/'+name,import.meta.url),'utf8').matchAll(/could not be (?:loaded|opened)\. Check the connection, and try once more\.([^']*)'/g)];assert.ok(lines.length,name)
    for(const [,more] of lines)assert.match(more,/reload the museum/,name)
  }
})
