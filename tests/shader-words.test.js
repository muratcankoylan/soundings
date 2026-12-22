import test from 'node:test'
import assert from 'node:assert/strict'
import {readFile,readdir} from 'node:fs/promises'

// GLSL ES 3.00, section 3.7. A shader that uses one of these as a name does not
// compile, and what it should have drawn is missing from the picture.
const reserved=new Set(`coherent volatile restrict readonly writeonly resource atomic_uint noperspective patch sample subroutine
common partition active asm class union enum typedef template this goto inline noinline public static extern external interface
long short double half fixed unsigned superp input output hvec2 hvec3 hvec4 dvec2 dvec3 dvec4 fvec2 fvec3 fvec4 sampler3DRect filter
image1D image2D image3D imageCube iimage1D iimage2D iimage3D iimageCube uimage1D uimage2D uimage3D uimageCube
image1DArray image2DArray sampler1D sampler1DShadow sampler1DArray sampler2DRect sampler2DRectShadow sampler2DMS samplerBuffer
sizeof cast namespace using layout centroid flat smooth switch case default precision invariant`.split(/\s+/))
const kinds='float|int|uint|bool|[iub]?vec[234]|mat[234]|sampler2D|samplerCube'
async function files(dir){
  const out=[]
  for(const e of await readdir(new URL(dir,import.meta.url),{withFileTypes:true})){
    if(e.isDirectory())out.push(...await files(dir+e.name+'/'))
    else if(e.name.endsWith('.js'))out.push(dir+e.name)
  }
  return out
}
// The names that a piece of shader text declares, with commas between brackets left alone.
export function names(text){
  const out=[]
  for(const m of text.matchAll(new RegExp(`\\b(?:${kinds})\\s+(?=[A-Za-z_])([^;(){}]*(?:\\([^;{}]*)?)`,'g'))){
    let depth=0,part='',parts=[]
    for(const c of m[1]){if('(['.includes(c))depth++;if(')]'.includes(c)&&--depth<0)break;if(c===','&&!depth){parts.push(part);part=''}else part+=c}
    parts.push(part)
    for(const p of parts){const n=/^\s*([A-Za-z_]\w*)/.exec(p)?.[1];if(n)out.push(n)}
  }
  return out
}
test('no shader uses a reserved word as a name',async()=>{
  assert.deepEqual(names('uniform float edge,line,cast;varying vec2 at;'),['edge','line','cast','at'])
  assert.deepEqual(names('float a=max(b,c),long=1.;'),['a','long'])
  const bad=[]
  let seen=0
  for(const file of await files('../walk/')){
    const text=await readFile(new URL(file,import.meta.url),'utf8')
    for(const [,shader] of text.matchAll(/`((?:[^`\\]|\\.)*)`/g)){
      if(!/\b(?:vec[234]|float|gl_\w+)\b/.test(shader))continue
      for(const name of names(shader)){seen++;if(reserved.has(name))bad.push(file.slice(3)+': '+name)}
    }
  }
  assert.ok(seen>1500,'only '+seen+' names found')
  assert.deepEqual(bad,[])
})
