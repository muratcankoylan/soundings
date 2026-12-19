import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn,spawnSync} from 'node:child_process'
import {mkdtempSync,readdirSync,readFileSync,rmSync,statSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {invitations} from './invitations.js'

const here=fileURLToPath(new URL('.',import.meta.url))
function fixture(t){
  const root=mkdtempSync(join(here,'.invite-test-'))
  t.after(()=>rmSync(root,{recursive:true,force:true}))
  return join(root,'private')
}

test('eligibility leaves a code available until a single redemption, including after restart',t=>{
  const dir=fixture(t),store=invitations(dir)
  const {code,id}=store.issue()
  assert.ok(/^[A-Za-z0-9_-]{22}$/.test(code))
  assert.match(id,/^[0-9a-f]{64}$/)
  assert.deepEqual(readdirSync(dir),[id+'.invite'])
  const file=join(dir,id+'.invite')
  assert.equal(statSync(dir).mode&0o077,0)
  assert.equal(statSync(file).mode&0o077,0)
  assert.ok(!readFileSync(file,'utf8').includes(code))
  assert.ok(store.eligible(code)&&invitations(dir).eligible(code))
  assert.equal(invitations(dir).consume(code),true)
  assert.equal(store.eligible(code),false)
  assert.equal(invitations(dir).consume(code),false)
  assert.equal(store.revoke(id),false)
  assert.deepEqual(readdirSync(dir),[id+'.used'])
})

test('the deadline is checked again after an eligible visitor joins',t=>{
  t.mock.timers.enable({apis:['Date'],now:1000})
  const store=invitations(fixture(t))
  const {code,expiresAt}=store.issue({ttlMinutes:1})
  assert.equal(expiresAt,61000)
  t.mock.timers.tick(59999)
  assert.equal(store.eligible(code),true)
  t.mock.timers.tick(1)
  assert.equal(store.eligible(code),false)
  assert.equal(store.consume(code),false)
  for(const ttlMinutes of [NaN,Infinity,-1,0,1.5,Number.MAX_SAFE_INTEGER,'60'])
    assert.throws(()=>store.issue({ttlMinutes}))
})

test('operator revocation and malformed records deny access without affecting other visitors',t=>{
  const dir=fixture(t),store=invitations(dir)
  const a=store.issue(),b=store.issue()
  for(const invalid of [null,undefined,42,{},[a.code],a.id,'../test','x'.repeat(22)]){
    assert.equal(store.eligible(invalid),false)
    assert.equal(store.consume(invalid),false)
  }
  assert.equal(store.revoke('../'+a.id),false)
  assert.ok(store.eligible(a.code))
  assert.ok(invitations(dir).revoke(a.id))
  assert.equal(store.consume(a.code),false)
  assert.equal(store.revoke(a.id),false)
  assert.ok(store.eligible(b.code))
  for(const invalid of ['{','null','{}','{"createdAt":0,"expiresAt":"9999999999999"}']){
    writeFileSync(join(dir,b.id+'.invite'),invalid)
    assert.equal(store.eligible(b.code),false)
    assert.equal(store.consume(b.code),false)
  }
})

test('two separate processes cannot both claim the same invitation',async t=>{
  const dir=fixture(t),{code}=invitations(dir).issue()
  function claim(){
    return new Promise((resolve,reject)=>{
      const worker=spawn(process.execPath,['--input-type=module','-e',`
        import {readFileSync} from 'node:fs'
        import {invitations} from './invitations.js'
        const accepted=invitations(process.argv[1]).consume(readFileSync(0,'utf8'))
        process.exitCode=accepted?0:2
      `,dir],{cwd:here})
      worker.on('error',reject)
      worker.on('close',resolve)
      worker.stdin.end(code)
    })
  }
  assert.deepEqual((await Promise.all([claim(),claim()])).sort(),[0,2])
})

test('the local CLI prints only the issued credential and revokes by digest',t=>{
  const dir=fixture(t)
  const run=(cmd,arg)=>spawnSync(process.execPath,['invitations.js',cmd,dir,arg],{cwd:here,encoding:'utf8'})
  const issued=run('issue','2')
  assert.equal(issued.status,0)
  assert.equal(issued.stderr,'')
  const {code,id}=JSON.parse(issued.stdout)
  assert.ok(invitations(dir).eligible(code))
  const revoked=run('revoke',id)
  assert.equal(revoked.status,0)
  assert.equal(revoked.stdout+revoked.stderr,'')
  assert.equal(invitations(dir).eligible(code),false)
  assert.equal(run('revoke',id).status,1)
  assert.equal(run('issue','0').status,1)
})
