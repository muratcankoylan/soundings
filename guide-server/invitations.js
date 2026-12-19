import {createHash,randomBytes} from 'node:crypto'
import {mkdirSync,readFileSync,renameSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'

function digest(code){
  if(typeof code!=='string'||!/^[A-Za-z0-9_-]{22}$/.test(code))return null
  return createHash('sha256').update(code).digest('hex')
}

// Keep this directory on one persistent local filesystem outside the web root.
// The operator gets the random code once. Only its digest identifies the file.
export function invitations(directory){
  mkdirSync(directory,{recursive:true,mode:0o700})
  const active=id=>join(directory,id+'.invite')
  function issue({ttlMinutes=60}={}){
    const createdAt=Date.now(),expiresAt=createdAt+ttlMinutes*60000
    if(!Number.isSafeInteger(ttlMinutes)||ttlMinutes<1||!Number.isSafeInteger(expiresAt))
      throw Error('Choose a positive whole number of minutes.')
    const code=randomBytes(16).toString('base64url'),id=digest(code)
    writeFileSync(active(id),JSON.stringify({createdAt,expiresAt}),{flag:'wx',mode:0o600,flush:true})
    return {code,id,expiresAt}
  }
  function expires(id){
    if(!id)return 0
    try{
      const record=JSON.parse(readFileSync(active(id),'utf8'))
      if(Number.isSafeInteger(record?.createdAt)&&record.createdAt<=Date.now()&&
        Number.isSafeInteger(record.expiresAt))return record.expiresAt
    }catch(error){
      if(error.code!=='ENOENT'&&!(error instanceof SyntaxError))throw error
    }
    return 0
  }
  // Both operations remove the same source name. Even when two offers
  // passed the eligibility check, only one rename can win.
  function retire(id,state){
    if(typeof id!=='string'||!/^[a-f0-9]{64}$/.test(id))return false
    try{renameSync(active(id),join(directory,id+'.'+state));return true}
    catch(error){if(error.code==='ENOENT')return false;throw error}
  }
  function consume(code){
    const id=digest(code),end=expires(id)
    return end>Date.now()&&retire(id,'used')&&end>Date.now()
  }
  return {issue,eligible:code=>expires(digest(code))>Date.now(),consume,revoke:id=>retire(id,'revoked')}
}

if(process.argv[1]===fileURLToPath(import.meta.url)){
  const [operation,folder,arg,...extra]=process.argv.slice(2)
  try{
    if(!folder||extra.length)throw Error()
    if(operation==='issue'){
      const ttlMinutes=arg===undefined?60:Number(arg)
      console.log(JSON.stringify(invitations(folder).issue({ttlMinutes})))
    }else if(operation==='revoke'&&arg){
      if(!invitations(folder).revoke(arg)){
        console.error('No outstanding invitation for that ID.')
        process.exitCode=1
      }
    }else throw Error()
  }catch{
    console.error('Check the private directory and arguments. Use issue <directory> [ttlMinutes] or revoke <directory> <id>.')
    process.exitCode=1
  }
}
