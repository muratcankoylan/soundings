// Verify the actual built edition, including associations created at runtime.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {join} from 'node:path'
import {missionIndex, evidence, heardOnAnyChannel} from '../walk/mission.js'

const root = process.argv[2] || '_site'
const read = name => JSON.parse(readFileSync(join(root,name + '.json')))
const cases = read('cases')
const photos = read('museum/plates').rows
const {atlas} = read('museum/lab/data')
const voices = read('museum/room').panel.voices.voices
const point = i => photos[i]
const normal = missionIndex(voices,point)
const noModel = missionIndex(voices.map(v=>({...v,preference:[]})),point)
const noTime = missionIndex(voices,point)
for(const list of noTime.probes.values()) for(const row of list) row.order = 'unknown'
const clips = new Set(), exchanges = new Set()
let modelChanges = 0, clockChanges = 0
assert.equal(photos.length,1361)
assert.equal(cases.length,photos.length)
for(const [i,photo] of photos.entries()){
  const {frame,src,id,sha,partner} = photo
  assert.equal(sha,createHash('sha256').update(readFileSync(join(root,'museum/media',src))).digest('hex'))
  assert.equal(atlas.shelves[i].sha,sha)
  assert.equal(atlas.shelves[i].id,id)
  assert.deepEqual(atlas.cells[i],[frame,photo.crop])
  assert.equal(cases[i].frame,frame)
  assert.equal(cases[i].src,src)
  assert.equal(cases[i].picks[0],partner)
  assert.equal(new Set([i,...cases[i].picks]).size,4)
  for(const method of ['image','mixed']) assert.ok(cases[i].picks.includes(atlas.shelves[i][method][0]))
  const bounds = evidence(voices[0],id)
  assert.ok(bounds.event && bounds.event[0] < bounds.event[1])
  assert.equal(bounds.exposureMET,null)
  const pair = [id,point(partner).id]
  const fresh = index => index.choose(pair,()=>false)?.id
  const selected = fresh(normal)
  if(selected!==fresh(noModel)) modelChanges++
  if(selected!==fresh(noTime)) clockChanges++
  for(const {v} of normal.probes.get(id) ?? []){
    clips.add(v.id)
    if(!heardOnAnyChannel(v.id,key=>exchanges.has(key))) exchanges.add(v.id)
  }
}
const metrics = {prints:normal.probes.size,cuts:clips.size,exchanges:exchanges.size,modelChanges,clockChanges}
assert.deepEqual(metrics,{prints:632,cuts:37,exchanges:34,modelChanges:13,clockChanges:7})
console.log('Gallery verified',metrics)
