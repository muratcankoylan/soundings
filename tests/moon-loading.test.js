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
  // All but one curve: it takes the teal cast out of the museum's own large prints as well.
  assert.deepEqual([...found].filter(n=>n.startsWith('moon/')),['moon/scan.js'])
  assert.ok(read('moon/scan.js').length<1200);assert.deepEqual(links('moon/scan.js',read('moon/scan.js')),[])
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
test('three.js does not warn about the ground in every picture',()=>{
  // It holds what vertices and points read together against what the points alone may read, and wrote three lines into
  // the console for each picture of the Moon. Sixteen for each of the two, and 32 together, is what every card allows.
  const line=/\n\s*(renderer\.capabilities\.maxTextures=.+)\n/.exec(read('walk.js'));assert.ok(line)
  const renderer={capabilities:{maxTextures:16},getContext:()=>({MAX_COMBINED_TEXTURE_IMAGE_UNITS:35661,getParameter:n=>n===35661?32:16})}
  new Function('renderer',line[1])(renderer);assert.equal(renderer.capabilities.maxTextures,32)
  // Nothing in three.js but that warning may read this number.
  const three=readFileSync(new URL(import.meta.resolve('three')),'utf8')
  assert.equal(three.match(/capabilities\.maxTextures\b/g).length,2);assert.match(three,/if \( textureUnit >= capabilities\.maxTextures \) \{\s*warn\([^\n]+capabilities\.maxTextures \);\s*\}/)
})
