// Exercise the Pages modules with their installed assets. No network,
// GPU, lettering or image decoding is needed for the geometry tests.
import assert from 'node:assert/strict'
import {resolveObjectURL} from 'node:buffer'
import {readFileSync} from 'node:fs'
import {resolve} from 'node:path'
import {pathToFileURL} from 'node:url'

export const root=pathToFileURL(resolve(process.argv[2]||'_site','museum')+'/')
globalThis.fetch=async input=>{
  const file=new URL(input,root)
  assert.ok(file.href.startsWith(root.href),file.href)
  return new Response(readFileSync(file))
}
globalThis.Image=class {
  async decode(){
    const bytes=Buffer.from(await resolveObjectURL(this.src).arrayBuffer())
    // Skip EXIF thumbnails and ICC data to the main JPEG frame.
    let at=2
    while(bytes[at]===255&&![192,194].includes(bytes[at+1]))at+=2+bytes.readUInt16BE(at+2)
    assert.ok([192,194].includes(bytes[at+1]))
    this.width=this.naturalWidth=bytes.readUInt16BE(at+7)
    this.height=this.naturalHeight=bytes.readUInt16BE(at+5)
  }
}
const context={measureText:()=>({width:0}),drawImage(){},getImageData:()=>({data:[]}),fillRect(){},fillText(){},strokeRect(){},beginPath(){},arc(){},stroke(){},
  save(){},restore(){},translate(){},scale(){},rotate(){},createRadialGradient:()=>({addColorStop(){}})}
export const win=Object.assign(new EventTarget(),{matchMedia:()=>({matches:false})})
globalThis.document=Object.assign(new EventTarget(),{defaultView:win,createElement:()=>({getContext:()=>context})})
