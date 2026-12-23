import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {openMoon} from '../walk/moon/index.js'

test('a graphics card that cannot keep real light leaves the photograph closed, and nobody steps into the dark',async()=>{
  // The rooms have a way round it (develop.js), the Moon has none: its soil, its film and its light meter are such pictures.
  // What the visitor reads then stands in walk/outside.js.
  const reason=(...names)=>openMoon({T,renderer:{extensions:{has:name=>names.includes(name)}},picture:{}}).then(()=>'open',error=>error.message)
  assert.match(await reason(),/cannot keep the light/)
  // One of the two is enough. Here the next thing that is missing is a page.
  for(const name of ['EXT_color_buffer_float','EXT_color_buffer_half_float'])assert.doesNotMatch(await reason(name),/cannot keep the light/)
})
