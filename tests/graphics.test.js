import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync,readdirSync} from 'node:fs'
import {openGraphics} from '../walk/graphics.js'

const canvas=context=>({addEventListener(){},removeEventListener(){},getContext:()=>context})
test('a triangle asks its first corner for a flat number, wherever a browser lets us choose',async()=>{
  // WebGL asks the last one. Direct3D and Metal cannot, and the browser makes up for it at every drawing (WebKit bug 246335).
  const said=[],able={isContextLost:()=>false,getExtension:name=>name==='WEBGL_provoking_vertex'?{FIRST_VERTEX_CONVENTION_WEBGL:0x8E4D,provokingVertexWEBGL:n=>said.push(n)}:null}
  assert.equal(await openGraphics(canvas(able)),able);assert.deepEqual(said,[0x8E4D])
  const plain={isContextLost:()=>false,getExtension:()=>null};assert.equal(await openGraphics(canvas(plain)),plain)
})
test('every flat number is the same at all corners of its piece',()=>{
  // Or the choice above would change the picture. One comes from the piece as a whole, one is written with fill().
  const flat=[],read=name=>readFileSync(new URL('../walk/'+name,import.meta.url),'utf8')
  for(const name of readdirSync(new URL('../walk/',import.meta.url),{recursive:true}))if(name.endsWith('.js'))
    for(const [,names] of read(name).matchAll(/\bflat\s+(?:varying|out|in)\s+\w+\s+([\w,\s]+);/g))flat.push(name.replaceAll('\\','/')+': '+names)
  assert.deepEqual([...new Set(flat)],['firststep.js: span,up,along','firststep.js: sort'])
  const source=read('firststep.js')
  assert.match(source,/mat3 b=mat3\(instanceMatrix\);\s*span=vec3\(length\(b\[0\]\),length\(b\[1\]\),length\(b\[2\]\)\);\s*along=b\[0\]\/span\.x;up=b\[1\]\/span\.y;seat=position\*span;sort=kind;/)
  assert.match(source,/setAttribute\('kind',new T\.BufferAttribute\(new Float32Array\(g\.attributes\.position\.count\)\.fill\(k\),1\)\)/)
})
