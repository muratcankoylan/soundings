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
// The first argument of every pow() in a piece of shader text, with what stands in the brackets of
// another function left out.
export function powers(text){
  const out=[]
  for(const m of text.matchAll(/(?<![.\w])pow\(/g)){
    let depth=0,call=0,part=''
    for(const c of text.slice(m.index+4)){
      if(c===','&&!depth||c===')'&&!depth)break
      if(c==='('){depth++;if(!call&&/\w$/.test(part))call=depth}
      if(!call)part+=c
      if(c===')'){if(call===depth)call=0;depth--}
    }
    out.push(part)
  }
  return out
}
test('no shader takes a power of what may be less than nothing',async()=>{
  // GLSL ES 3.00, section 8.2: nobody knows the answer. Cards say 'not a number' (HLSL promises it), and a point
  // of the soil round the visitor that has no height is a hole in the ground. The software in which this museum
  // is tested drops the sign, so no picture of ours shows it. A difference is safe when it is taken from one, or
  // stands in abs, max or clamp.
  const risky=text=>powers(text).filter(base=>/-/.test(base.replace(/(^|\()1\.?-/g,'$1')))
  assert.deepEqual(risky('exp(-pow((r-.2)/.3,2.))+pow(a-b,3.)'),['(r-.2)/.3','a-b'])
  assert.deepEqual(risky('pow(abs(r-.2)/.3,2.)+pow(1.-c,5.)+pow(max(0.,a-b),3.)+pow(q/(1.-q),.8)'),[])
  const bad=[]
  let seen=0
  for(const file of await files('../walk/')){
    const text=await readFile(new URL(file,import.meta.url),'utf8')
    seen+=powers(text).length
    for(const base of risky(text))bad.push(file.slice(3)+': '+base)
  }
  assert.ok(seen>80,'only '+seen+' powers found')
  assert.deepEqual(bad,[])
  // Clods break the edge of a small crater, and its middle comes to lie a little below nought.
  const {dishCode}=await import('../walk/moon/ground.js'),[,old]=dishCode('').match(/float old=(.+?);/)
  const soft=new Function('r','depth','exp','abs','max','pow','return '+old)
  for(let r=-.05;r<2;r+=.01)assert.ok(Number.isFinite(soft(r,.1,Math.exp,Math.abs,Math.max,(x,y)=>x<0?NaN:x**y)),'in a small crater, at '+r)
})
