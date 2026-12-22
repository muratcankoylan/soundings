import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {posix} from 'node:path'

const read=name=>readFileSync(new URL('../walk/'+name,import.meta.url),'utf8')
const files=readdirSync(new URL('../walk/moon/',import.meta.url)).filter(n=>n.endsWith('.js')).map(n=>'moon/'+n)
const links=(name,source)=>[...source.matchAll(/^(?:import|export)\b[^'\n]*?from\s*'(\.[^']+)'|^import '(\.[^']+)'/gm)]
  .map(m=>posix.normalize(posix.join(posix.dirname(name),m[1]??m[2])))

test('the museum opens without loading any of the Moon',()=>{
  const found=new Set(),queue=['walk.js']
  while(queue.length){
    const name=queue.pop();if(found.has(name))continue
    found.add(name);queue.push(...links(name,read(name)))
  }
  assert.ok(found.has('outside.js'));assert.ok(found.size>40)
  assert.deepEqual([...found].filter(n=>n.startsWith('moon/')),[])
  assert.match(read('outside.js'),/import\('\.\/moon\/index\.js'\)/)
})
test('a file of the Moon stands on its own',()=>{
  assert.ok(files.length>20)
  for(const name of files){
    const source=read(name)
    // Three.js, the renderer and every record are handed in. A bare import
    // would also fail in the worker, where no import map reaches.
    assert.doesNotMatch(source,/^(?:import|export)\b[^'\n]*\bfrom\s*'[^.]|^import '[^.]/m,name+' imports a package')
    assert.doesNotMatch(source,/\bfetch\(/,name+' fetches')
    for(const link of links(name,source))assert.ok(link.startsWith('moon/')&&files.includes(link),name+' imports '+link)
  }
})
test('the worker needs only sums',()=>{
  const found=new Set(),queue=['moon/worker.js']
  while(queue.length){const name=queue.pop();if(!found.has(name)){found.add(name);queue.push(...links(name,read(name)))}}
  for(const name of found)assert.doesNotMatch(read(name),/\bdocument\.|\bwindow\.|OffscreenCanvas/,name+' needs a page')
})
