// A camera for the visitor, with the angle of the crew's lens and the crosses of
// their plate. Its magazine holds twelve pictures. They stay in this browser
// and go nowhere else.
import {print,clamp} from './frame.js'

const PLATE=53,LENS=61.1 // millimetres, Hasselblad data camera with the Biogon 60
export const ANGLE=2*Math.atan(PLATE/2/LENS)*180/Math.PI
export const MOST=12
// The same lens in the points of the museum's scans.
export const OWN={focal:612*LENS/(PLATE/2),centre:[612,612],width:1224,height:1224}
const STORE='soundings.magazine'
// How much of the picture's height the square takes while the camera is up.
const FILL=.9

// What the view must be multiplied by, so that the square plate just fits.
export const raise=(fov,aspect)=>clamp(Math.tan(fov*Math.PI/360)*Math.min(1,aspect)*FILL/Math.tan(ANGLE*Math.PI/360),.7,2)
// What this browser kept can be shown and walked into only while it is whole. The same
// test stands in outside.js, which hangs the pictures up before the Moon is loaded.
const numbers=(list,n)=>Array.isArray(list)&&list.length===n&&list.every(Number.isFinite)
export const whole=s=>/^data:image\/jpeg;base64,/.test(s?.image)&&Number.isFinite(s.clock)&&(!s.position||numbers(s.position,3)&&numbers(s.quaternion,4))
// Side of that square in a picture 'height' pixels high.
export const square=(camera,height)=>height*Math.tan(ANGLE*Math.PI/360)/Math.tan(camera.fov*Math.PI/360)*camera.zoom

// 'behind' draws what a frame out there opens onto, before the Moon goes round it.
export function createMagazine({T,renderer,world,quality='high',storage=null,record=()=>{},behind=()=>false}){
  const side=quality==='low'?640:960
  const target=new T.WebGLRenderTarget(side,side,{colorSpace:T.SRGBColorSpace,depthBuffer:false,generateMipmaps:false})
  const lens=new T.PerspectiveCamera(ANGLE,1,.06,9000),pixels=new Uint8Array(side*side*4)
  // 'known' is the text that this window has read or written last, and 'lost' says how
  // many pictures this browser had no room for.
  let known=null,waiting=0,lost=0
  const stored=()=>{try{return storage?.getItem(STORE)??null}catch{return null}},same=s=>[s.clock,s.position,s.image].join()
  const unfold=text=>{try{const list=JSON.parse(text??'[]');return Array.isArray(list)?list.filter(whole):[]}catch{return []}}
  let shots=unfold(known=stored()).slice(0,MOST)
  // The museum may be open in another window as well. The pictures that were taken there
  // are on the same film. They go to its end, so that every number stays what it was.
  const others=()=>{const mine=new Set(shots.map(same));return unfold(stored()).filter(s=>!mine.has(same(s)))}
  function join(){if(stored()!==known){shots=[...shots,...others()].slice(0,MOST);known=stored()}}
  function keep(){
    // The oldest gives way when the browser has no more room.
    for(lost=0;lost<shots.length;lost++)try{const text=JSON.stringify(shots.slice(lost));storage.setItem(STORE,text);known=text;return}catch{}
  }
  // The picture is what the eye has in the square, at the exposure of the eye, but
  // without the museum's pins and rings. A camera that nobody looks through finds
  // its own exposure.
  function expose(from,settle){
    lens.position.copy(from.position);lens.quaternion.copy(from.quaternion);lens.updateMatrixWorld()
    const crosses=world.film.uniforms.crosses,before=crosses.value,{glare,lens:ghosts}=world
    crosses.value=world.glare=world.lens=1
    try{
      const hole=behind(lens,target)
      world.render(lens,target,{seconds:0,settle,hole})
      renderer.readRenderTargetPixels(target,0,0,side,side,pixels)
    }finally{crosses.value=before;world.glare=glare;world.lens=ghosts;renderer.setRenderTarget(null)}
  }
  function sheet(){
    const canvas=document.createElement('canvas');canvas.width=canvas.height=side
    const pen=canvas.getContext('2d'),data=pen.createImageData(side,side),row=side*4
    for(let y=0;y<side;y++)data.data.set(pixels.subarray((side-1-y)*row,(side-y)*row),y*row)
    for(let i=3;i<data.data.length;i+=4)data.data[i]=255
    pen.putImageData(data,0,0)
    return canvas
  }
  async function develop(shot){
    const canvas=sheet()
    shot.image=await new Promise((done,fail)=>setTimeout(()=>{
      // A browser that is short of memory throws here, or hands out an empty page.
      try{const image=canvas.toDataURL('image/jpeg',.82);if(whole({...shot,image}))done(image);else fail(Error('No picture'))}catch(error){fail(error)}
    }))
  }
  return {
    get shots(){return shots},get left(){return MOST-shots.length-waiting},get lost(){return lost},
    // The picture that a camera with this lens would take from there, on a canvas.
    from(camera){expose(camera,true);return sheet()},
    // Null when the film is full.
    async take(eye,details={}){
      if(!waiting)join()
      if(shots.length+waiting>=MOST)return null
      ++waiting
      const shot={clock:world.clock,position:eye.position.toArray().map(v=>+v.toFixed(2)),quaternion:eye.quaternion.toArray().map(v=>+v.toFixed(5)),...details}
      try{expose(eye);await develop(shot)}finally{--waiting}
      shots=[...shots,shot].slice(-MOST);keep()
      record('outside/picture',print(shot.clock))
      return shot
    },
    // All twelve on one sheet, as a contact print.
    async sheet(){
      const cell=420,gap=26,canvas=document.createElement('canvas');canvas.width=4*cell+5*gap;canvas.height=3*(cell+44)+4*gap+70
      const pen=canvas.getContext('2d');pen.fillStyle='#0b0a09';pen.fillRect(0,0,canvas.width,canvas.height)
      for(const [i,s] of shots.entries()){
        const image=new Image(),x=gap+i%4*(cell+gap),y=gap+(i/4|0)*(cell+44+gap);image.src=s.image
        // One that cannot be read any more leaves its place empty.
        try{await image.decode();pen.drawImage(image,x,y,cell,cell)}catch{}
        pen.fillStyle='#e8c283';pen.font='600 17px Menlo,Consolas,monospace';pen.fillText(String(i+1).padStart(2,'0')+'   '+print(s.clock),x,y+cell+26)
      }
      pen.fillStyle='#cfc6b4';pen.font='18px Menlo,Consolas,monospace'
      pen.fillText('Taken by a visitor of Soundings, in a reconstruction of Tranquility Base. These are not NASA photographs.',gap,canvas.height-32,canvas.width-2*gap)
      return new Promise(done=>canvas.toBlob(done,'image/jpeg',.9))
    },
    // What another window has taken since was not among the pictures that were thrown away.
    clear(){
      shots=stored()===known?[]:others().slice(0,MOST);lost=0
      if(shots.length)return void keep()
      known=null;try{storage?.removeItem(STORE)}catch{}
    },
    // The pictures stay, without the footprints that led to them.
    forget(){join();for(const s of shots)delete s.way;if(shots.length)keep()},
    dispose(){target.dispose()}
  }
}
