// Ask for the fast graphics card first. If the browser refuses that context, give
// the graphics process a moment, then let it choose. The canvas itself needs no
// smooth edges: develop.js draws them into a picture of its own.
export async function openGraphics(canvas){
  let reason
  const report=event=>{reason=event.statusMessage}
  canvas.addEventListener('webglcontextcreationerror',report)
  try{
    for(const preferred of [true,false]){
      if(!preferred){
        console.warn('Soundings: retrying WebGL 2 on any graphics card',reason||'Context unavailable')
        await new Promise(resolve=>setTimeout(resolve,400))
      }
      try{
        const context=canvas.getContext('webgl2',{
          alpha:false,antialias:false,powerPreference:preferred?'high-performance':'default'
        })
        if(context&&!context.isContextLost()){
          // The First Step gives every corner of a piece the same flat number, so it does not matter which corner a triangle asks.
          // Windows and Mac cards ask the first. For the last one the browser would sort the triangles again at every drawing.
          const corner=context.getExtension('WEBGL_provoking_vertex')
          corner?.provokingVertexWEBGL(corner.FIRST_VERTEX_CONVENTION_WEBGL)
          return context
        }
      }catch(error){reason=error.message}
    }
    throw Error(reason||'WebGL 2 context unavailable')
  }finally{
    canvas.removeEventListener('webglcontextcreationerror',report)
  }
}
// What draws the pictures here. 'drawn' means the processor does it by itself.
export function device(renderer){
  const gl=renderer.getContext(),info=gl.getExtension('WEBGL_debug_renderer_info')
  const card=String(gl.getParameter(info?info.UNMASKED_RENDERER_WEBGL:gl.RENDERER)??'')
  return {card,drawn:/swiftshader|llvmpipe|softpipe|basic render/i.test(card),
    coarse:matchMedia('(pointer: coarse)').matches,memory:navigator.deviceMemory??8}
}
