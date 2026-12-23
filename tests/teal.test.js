// The archive's scans are teal where the film is black. The three largest pictures of the
// museum light a dark room with that, so there the cast is taken out, and a label says so.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import * as T from 'three'
import {cleared,dimly} from '../walk/teal.js'
import {scanCode} from '../walk/moon/scan.js'

const code=name=>readFileSync(new URL('../walk/'+name,import.meta.url),'utf8')
const numbers=text=>text.match(/-?\d*\.\d+|-?\d+/g).map(Number)
const [dark,width,bend]=[...scanCode.match(/255\.-vec3\((.*?)\)\)\/vec3\((.*?)\),0\.,1\.\),vec3\((.*?)\)/)].slice(1).map(numbers)
const plain=c=>c<=.04045?c/12.92:((c+.055)/1.055)**2.4
const scan=held=>held.map((v,i)=>plain(Math.min(1,Math.max(0,(v-dark[i])/width[i]))**bend[i]))

test('the black sky of the two large photographs comes out black, and the suit stays white',()=>{
  // Middle values of the sky in the scans of AS11-40-5903 and AS11-44-6674, and the white
  // of the suit: the brightest three in a hundred points of 5903.
  for(const sky of [[24,63,63],[38,58,57]])for(const v of scan(sky))assert.ok(v<1e-3,sky+' becomes '+v)
  const suit=scan([170,174,173]);assert.ok(Math.min(...suit)>.4&&Math.max(...suit)-Math.min(...suit)<.12,String(suit))
})

test('the curve finds its place in the material of the big print',()=>{
  const m=cleared(new T.MeshBasicMaterial({map:new T.Texture()})),shader={fragmentShader:T.ShaderLib.basic.fragmentShader}
  m.onBeforeCompile(shader)
  assert.match(shader.fragmentShader,/vec3 scan\(vec3 held\)/)
  assert.match(shader.fragmentShader,/diffuseColor\.rgb\*=scan\(texture2D\(map,vMapUv\)\.rgb\);/)
  assert.doesNotMatch(shader.fragmentShader,/<map_fragment>/)
  // Without a key of its own it would share the shader of a print that keeps its cast.
  assert.notEqual(m.customProgramCacheKey(),new T.MeshBasicMaterial().customProgramCacheKey())
})

// A floor mirrors no more than a part of the light, so two lines that are right up to six
// tenths of the scan's range do for it.
test('a dull floor shows the same colours as the picture above it',()=>{
  const [off,by]=dimly.match(/held-vec3\((.*?)\),0\.\)\*vec3\((.*?)\)/).slice(1).map(numbers)
  for(const light of [0,30,60,90,120])for(const [i,v] of scan(dark.map((d,i)=>d+light/210*width[i])).entries()){
    const held=plain((dark[i]+light/210*width[i])/255),line=Math.max(0,held-off[i])*by[i]
    assert.ok(Math.abs(line-v)<.05,`${light}: ${line} for ${v}`)
  }
})

test('whatever is shown without its cast says so in the words of the museum',()=>{
  const objects=code('objects.js'),vault=code('photographs.js')
  assert.equal([...objects.matchAll(/cleared\(/g)].length,3)
  assert.match(objects,/AS11–40–5903 {3}\/ {3}LATER ON THE SURFACE {3}\/ {3}TEAL CAST OF THE SCAN TAKEN OUT/)
  assert.match(objects,/CONTACT PRINTS {2}\/ {2}VISOR AND SHADOW {2}\/ {2}TEAL CAST OF THE SCANS TAKEN OUT/)
  assert.ok(vault.includes("replace('texture2D(map,at).rgb','scan(texture2D(map,at).rgb)')")&&vault.includes("'Teal cast of the scan taken out'"))
  // The print fades into the Moon behind it, so both have the same black.
  assert.match(code('moon/pane.js'),/mix\(scan\(texture2D\(print,at\)\.rgb\),c,blend\)/)
  // The small prints stay as the archive has them.
  assert.equal([...vault.matchAll(/'scan\(/g)].length,1)
})
