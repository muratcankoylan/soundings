// The archive's scans are teal where the film is black. The small prints stay as the
// archive has them. The largest ones light a dark room, so for them the cast is taken
// out with the same curve as on the Moon, and their labels say so.
import {scanCode} from './moon/scan.js'

export const cleared=material=>Object.assign(material,{
  onBeforeCompile(shader){
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>','#include <common>'+scanCode)
      .replace('#include <map_fragment>','diffuseColor.rgb*=scan(texture2D(map,vMapUv).rgb);')
  },
  customProgramCacheKey:()=>'teal'
})
// A dull floor shows the same print. So far out of focus a straight line will do, which
// was fitted to that curve.
export const dimly=`vec3 dimly(vec3 held){return max(held-vec3(.0272,.055,.0568),0.)*vec3(1.2,1.24,1.1);}`
// A print that keeps its cast, but hangs large, has one line about it. Whoever remembers a
// black sky would think that their screen is broken. 'draw' paints the print from the contact
// sheet, small, with its middle at x and y. Prints without colour have no such dark parts,
// and of the film of the walk (magazine 40) nearly all show the sky.
const SMALL=24
export function greenish(draw,id=''){
  const c=document.createElement('canvas');c.width=c.height=SMALL
  const pen=c.getContext('2d',{willReadFrequently:true});draw(pen,SMALL/2,SMALL/2,SMALL)
  const {data}=pen.getImageData(0,0,SMALL,SMALL);let all=0,dark=0,above=0
  for(let i=0;i<data.length;i+=4)if(data[i+3]>127){
    const r=data[i],g=data[i+1],b=data[i+2];all++
    if(Math.max(g,b)<100&&Math.min(g,b)-r>12){dark++;if(i<data.length/2)above++}
  }
  return !dark||dark<.12*all?'':`The green is in the scan. On the film ${/as11-40-/i.test(id)&&above>dark/2?'the sky':'it'} is black.`
}
