import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {createAtlas} from '../walk/guide-atlas.js'
import {relatedPrints} from '../walk/guide-catalog.js'

const load=file=>JSON.parse(readFileSync(new URL('../site/'+file+'.json',import.meta.url)))
const projection=load('projection')
const gallery=load('gallery')
const inverse=[]
gallery.order.forEach((record,slot)=>{inverse[record]=slot})

// Reconstruct the study ranks from the public paper's data. gallery.json uses
// the original indices, projection.json and the mounted prints use slot order.
function fixture(){
  const rows=projection.map(([frame],i)=>({
    frame,id:'record-photo-'+frame.toLowerCase(),label:'Print '+frame,sha:'scan-'+i
  }))
  const shelves=rows.map(({id,sha},i)=>{
    const r=gallery.rows[gallery.order[i]]
    const rank=([item,dino,siglip])=>[inverse[item],0,dino,siglip]
    return {id,sha,image:rank(r.visual),mixed:rank(r.title)}
  })
  const atlas={cells:projection,shelves,captionQuery:true}
  Object.assign(rows[0],{label:'The photographer’s shadow beside Eagle',partner:1,reason:'overlap',support:41})
  return {asked:{rows,study:{atlas}},point(i){
    const [,,,,x,y,z]=projection[i]
    return {id:rows[i].id,point:{x,y,z}}
  }}
}

test('all 1,361 mounts have stable identities and addresses as seen facing each wall',()=>{
  const vault=fixture(),atlas=createAtlas(vault)
  const addresses=new Set()
  for(const [i,r] of vault.asked.rows.entries()){
    const p=atlas.find(r.frame)
    assert.ok(Object.isFrozen(p)&&Object.isFrozen(p.facts))
    assert.equal(p,atlas.byId(r.id))
    assert.equal(p.index,i)
    assert.equal(p.detail,r.label)
    assert.equal(p.name,r.frame)
    assert.deepEqual([p.x,p.y,p.z],projection[i].slice(4,7))
    if(i===1360){
      assert.deepEqual([p.bay,p.column,p.row],[null,null,null])
      assert.equal(p,atlas.find('6674'))
      continue
    }
    if(r.frame!=='USN-A11-SPLASH')assert.equal(p,atlas.find(r.frame.split('-').at(-1)))
    assert.ok(p.bay>=1&&p.bay<=34&&p.column>=1&&p.column<=5&&p.row>=1&&p.row<=8)
    assert.ok(Math.abs(p.y-(.5+.45*(p.row-1)))<1e-5)
    addresses.add([p.bay,p.column,p.row].join('/'))
  }
  assert.equal(addresses.size,1360)
  assert.equal(atlas.find(5930).column,1)
  assert.equal(atlas.find(projection[680][0]).column,5)
  assert.equal(atlas.find(projection[712][0]).column,1)
  assert.equal(atlas.find('usn-a11-splash').index,1358)
})

test('next and previous respect the roll and keep the separately catalogued 5882A distinct',()=>{
  const atlas=createAtlas(fixture())
  const prev=p=>atlas.neighbour(p,'previous'),next=p=>atlas.neighbour(p,'next')
  const shadow=atlas.find(5930),lander=atlas.find(5931)
  assert.equal(next(shadow),lander)
  assert.equal(prev(lander),shadow)
  assert.equal(next(atlas.find(5882)),atlas.find(5883))
  assert.equal(atlas.find('5882a'),atlas.find('AS11-40-5882A'))
  assert.equal(next(atlas.find('5882A')),null)
  assert.equal(prev(atlas.find('5882A')),null)
  assert.equal(next(atlas.find('39600')),null)
  let pairs=0
  for(const [frame] of projection){
    const point=atlas.find(frame),other=next(point)
    if(!other)continue
    assert.equal(prev(other),point)
    assert.equal(other.frame.slice(0,8),frame.slice(0,8))
    pairs++
  }
  assert.equal(pairs,1320)
})

test('case partner, nearest photograph and nearest title are independent choices',()=>{
  const vault=fixture(),atlas=createAtlas(vault)
  const p=atlas.find('5930')
  assert.equal(p.reason,'overlap')
  assert.equal(p.support,41)
  assert.equal(p.partner,'AS11-40-5931')
  assert.match(p.relation,/41 matched points/)
  assert.equal(atlas.neighbour(p,'match'),atlas.find('5931'))
  assert.equal(atlas.neighbour(p,'image'),atlas.find(5941))
  assert.equal(atlas.neighbour(p,'title'),atlas.find(5502))
  for(const [frame] of projection){
    const anchor=atlas.find(frame)
    const published=gallery.rows[gallery.order[anchor.index]]
    assert.equal(gallery.order[atlas.neighbour(anchor,'image').index],published.visual[0])
    assert.equal(gallery.order[atlas.neighbour(anchor,'title').index],published.title[0])
  }
  assert.equal(atlas.neighbour({...p},'match'),null)
  assert.equal(atlas.neighbour(p,'toString'),null)
})

test('every comparison lifts exactly the distinct movable source and first-ranked neighbours',()=>{
  const vault=fixture(),atlas=createAtlas(vault)
  const counts={2:0,3:0}
  for(const [i,row] of vault.asked.rows.entries()){
    const source=atlas.find(row.frame)
    const result=relatedPrints(atlas,source)
    const record=gallery.rows[gallery.order[i]]
    const expected=[...new Set([i,inverse[record.visual[0]],inverse[record.title[0]]])].filter(slot=>slot!==1360)
    assert.deepEqual(result.seats,expected,row.frame)
    assert.equal(result.roles.length,expected.length)
    counts[result.seats.length]++
  }
  assert.deepEqual(counts,{2:21,3:1340})
  const p=atlas.find('5903')
  assert.deepEqual(relatedPrints(atlas,p).seats.map(i=>projection[i][0]),['AS11-40-5903','AS11-40-5951','AS11-37-5515'])
  assert.equal(relatedPrints(atlas,{...p}),null)
  vault.asked.study.atlas.shelves[p.index].image[2]=7
  assert.equal(relatedPrints(atlas,p),null)
})

test('a missing study, changed scan, rank or search method never falls back to another comparison',()=>{
  const vault=fixture()
  const atlas=createAtlas(vault),p=atlas.find(5930)
  const {shelves}=vault.asked.study.atlas
  shelves[0].image[2]=2
  assert.equal(atlas.neighbour(p,'image'),null)
  shelves[0].image[2]=1
  shelves[shelves[0].image[0]].sha='unknown'
  assert.equal(atlas.neighbour(p,'image'),null)
  vault.asked.study.atlas.captionQuery=false
  assert.equal(atlas.neighbour(p,'title'),null)
  vault.asked.study=null
  assert.equal(atlas.neighbour(p,'image'),null)
  assert.equal(atlas.neighbour(p,'title'),null)
  assert.equal(atlas.neighbour(p,'match'),atlas.find(5931))
  Object.assign(vault.asked.rows[1],{reason:'overlap',support:0,partner:0})
  assert.equal(atlas.neighbour(atlas.find(5931),'match'),null)
})

test('unknown frames, ambiguous suffixes and broken mounts cannot supply coordinates',()=>{
  const vault=fixture(),rows=vault.asked.rows
  rows[2].frame='AS11-41-5930'
  const mount=vault.point
  vault.point=i=>i===4?{...mount(i),id:'wrong'}:i===5?{...mount(i),point:{x:Infinity,y:1,z:3}}:mount(i)
  const atlas=createAtlas(vault)
  for(const value of [null,{},[],1.4,5930,'5930','frame 5930','__proto__','AS11-40-0000','SPLASH']){
    assert.equal(atlas.find(value),null)
  }
  assert.equal(atlas.find('AS11-40-5930').index,0)
  assert.equal(atlas.find('AS11-41-5930').index,2)
  assert.equal(atlas.byId(rows[4].id),null)
  assert.equal(atlas.find(rows[5].frame),null)
  assert.equal(atlas.byId('constructor'),null)
})
