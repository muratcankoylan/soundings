// Verify the actual built edition, including associations created at runtime.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {join} from 'node:path'
import {missionIndex, evidence, heardOnAnyChannel} from '../walk/mission.js'
import {matchingMount,selectPrints} from '../walk/guide-catalog.js'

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

// Validate the handoff against the *installed* exhibition. A matching
// catalogue title alone isn't enough to connect two physical prints.
const {plates}=read('museum/front')
const mounts=new Map(plates.map(m=>[m.id,m]))
const joins=photos.filter(p=>matchingMount(p,mounts))
assert.equal(joins.length,13)
assert.equal(mounts.size,joins.length)
for(const frame of ['S69-39600','S69-39601','S69-39817','AS11-36-5396'])
  assert(joins.some(row=>row.frame===frame),frame)
const study=read('museum/lab/data')
for(const [method,expected] of [['image','AS11-40-5941'],['title','AS11-37-5502'],['next','AS11-40-5931']]){
  const group=selectPrints(method,null,photos,study)
  assert.deepEqual(group.seats.map(i=>photos[i].frame),['AS11-40-5930',expected])
}
assert.equal(study.photo.points.length,41)
const channel=study.time.channels.find(c=>c.code==='HR2.13')
for(const [role,start,end] of [['CDR',369528,'8456192'],['CC',369533,'8535552']]){
  const id='radio-2-13-369000-'+end
  const clip=channel.clips.find(c=>c.id===id)
  assert(study.time.lines.some(l=>l.start===start&&l.role===role&&l.page===314))
  assert(Math.abs(clip.start-start)<1)
  assert.equal(clip.sha,createHash('sha256').update(readFileSync(join(root,'museum/radio',id+'.mp3'))).digest('hex'))
}
console.log('Guide verified',joins.length,'duplicate mounts, 3 comparisons and 2 transcript links')
