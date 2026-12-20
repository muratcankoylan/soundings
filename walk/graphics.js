// Ask for the exhibition settings first. If the browser refuses that context,
// give the graphics process a moment, then let it choose the GPU without MSAA.
export async function openGraphics(canvas){
  let reason
  const report=event=>{reason=event.statusMessage}
  canvas.addEventListener('webglcontextcreationerror',report)
  try{
    for(const preferred of [true,false]){
      if(!preferred){
        console.warn('Soundings: retrying WebGL 2 without antialiasing',reason||'Context unavailable')
        await new Promise(resolve=>setTimeout(resolve,400))
      }
      try{
        const context=canvas.getContext('webgl2',{
          alpha:false,antialias:preferred,powerPreference:preferred?'high-performance':'default'
        })
        if(context&&!context.isContextLost())return context
      }catch(error){reason=error.message}
    }
    throw Error(reason||'WebGL 2 context unavailable')
  }finally{
    canvas.removeEventListener('webglcontextcreationerror',report)
  }
}
