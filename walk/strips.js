import {Texture,Vector2} from 'three'

// A large picture would hold up a step while it goes to the graphics card. So it
// goes in strips, one after the other, and its smaller copies are made at the end.
// The strips fill a twin that nobody looks at. Should the picture be wanted before
// the last of them, three.js sends it whole, as it always did. An <img> is still
// packed, and would have to be unpacked for every strip.
const rows=256,at=new Vector2()
export function* strips(renderer,map){
  const {source,image}=map,{width=0,height=0}=image??{}
  const sent=()=>renderer.properties.get(map).__version===map.version
  const large=map.version&&!sent()&&(image?.getContext||image?.close)&&width*height>2**20&&height>rows
    &&Math.max(width,height)<=renderer.capabilities.maxTextureSize
  const sheet=large?Object.assign(document.createElement('canvas'),{width,height:rows}):null
  const pen=sheet?.getContext('2d')
  // Small, or one canvas too many for this browser.
  if(!pen){
    renderer.initTexture(map)
    return
  }
  const twin=map.clone(),strip=new Texture(sheet)
  pen.globalCompositeOperation='copy'
  try{
    // Room for the picture, and nothing in it yet.
    source.dataReady=false
    renderer.initTexture(twin)
    source.dataReady=true
    // Until it is complete, the card's copy counts as out of date.
    const version=++source.version
    for(let y=0;y<height;y+=rows){
      yield
      if(sent()||source.version!==version)return
      const from=Math.min(y,height-rows)
      pen.drawImage(image,0,-from)
      twin.mipmapsAutoUpdate=y+rows>=height
      renderer.copyTextureToTexture(strip,twin,null,at.set(0,map.flipY?height-rows-from:from))
    }
    source.version--
    // three.js knows a picture on the card by its source and its settings, so the one
    // that asked finds its twin's.
    renderer.initTexture(map)
    map.onUpdate?.(map)
  }finally{
    source.dataReady=true
    twin.dispose()
    sheet.width=sheet.height=0
  }
}
