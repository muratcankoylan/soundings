function time(t){
  const digits=n=>String(Math.floor(n)).padStart(2,'0')
  return digits(t/3600)+':'+digits(t/60%60)+':'+digits(t%60)+'.'+String(Math.round(t*1000)%1000).padStart(3,'0')
}
export function counter(T,width,height){
  const canvas=document.createElement('canvas')
  canvas.width=1280;canvas.height=Math.round(1280*height/width)
  const c=canvas.getContext('2d')
  const texture=new T.CanvasTexture(canvas)
  texture.colorSpace=T.SRGBColorSpace
  const pane=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map:texture}))
  pane.name='Secondary channel counter'
  return function indicate(r,parent,x,y,z){
    pane.removeFromParent()
    if(!r)return
    const unit=canvas.height/2,lead=r.before?'EARLIER':'LATER'
    c.fillStyle='#0c201f';c.fillRect(0,0,canvas.width,canvas.height)
    c.fillStyle='#99e5ca'
    c.textAlign='center';c.textBaseline='middle'
    c.font='bold '+Math.round(unit*.79)+'px Menlo, monospace'
    c.fillText(lead+'    /    '+r.channel.toUpperCase(),630,unit*.53,1165)
    c.fillStyle='#f8dfa4'
    c.fillText('TAPE   '+time(r.start)+'    ±2.5 s',630,unit*1.50,1165)
    texture.needsUpdate=true
    pane.position.set(x,y,z);parent.add(pane)
  }
}
