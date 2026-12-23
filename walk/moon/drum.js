// A strip of chart paper beside the seismometer. It draws what the instrument
// feels of the visitor, the way pens in Houston drew the crew. It belongs to the
// museum: it throws no shadow, and only somebody who comes close brings it up. In the Sun it
// is a grey sheet and no lamp, and nobody finds it before a photograph.
import {clamp,smooth,ours} from './frame.js'

const NEAR=8,WIDE=1.3,HIGH=.52,W=1040,H=416,EVERY=.09 // metres, pixels, seconds

// The paper, with a line for each second and a stronger one for every ten.
export function paper(c,part,{seconds=30,shift=0}={}){
  const x=92,y=58,w=W-x-22,h=H-y-52
  c.fillStyle='#e7dec8';c.fillRect(0,0,W,H)
  c.lineWidth=1
  for(let s=0;s<=seconds;s++){
    const at=x+w*(1-(s+shift%1)/seconds)
    if(at<x)continue
    c.strokeStyle=(Math.floor(shift)-s)%10===0?'#a8977a':'#d0c4a9'
    c.beginPath();c.moveTo(at,y);c.lineTo(at,y+h);c.stroke()
  }
  c.strokeStyle='#d0c4a9'
  for(let i=0;i<=6;i++){c.beginPath();c.moveTo(x,y+h*i/6);c.lineTo(x+w,y+h*i/6);c.stroke()}
  c.fillStyle='#2a2118';c.textBaseline='middle'
  c.font='600 21px Menlo,Consolas,monospace';c.textAlign='left';c.fillText('YOU, AS THE SEISMOMETER FEELS YOU',x,31)
  c.font='17px Menlo,Consolas,monospace';c.fillText('Calculated from your steps, not recorded',x,H-25)
  c.textAlign='right';c.fillText(seconds+' seconds',x+w,H-25)
  ;['UP','N S','E W'].forEach((name,i)=>c.fillText(name,x-14,y+h*(i+.5)/3))
  part.draw(c,{x,y,w,h,seconds,colour:'#1b130c'})
}

export function createDrum({T,parent,part,ground,reduced=()=>false}){
  const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H
  const pen=canvas.getContext('2d'),texture=new T.CanvasTexture(canvas)
  texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;texture.generateMipmaps=false;texture.minFilter=T.LinearFilter
  const sheet=new T.Mesh(new T.PlaneGeometry(WIDE,HIGH).translate(0,HIGH/2,0),new T.MeshBasicMaterial({map:texture,color:new T.Color(.21,.21,.21),side:T.DoubleSide,toneMapped:false}))
  sheet.name='Chart paper';sheet.visible=false;parent.add(ours(sheet))
  let up=0,wait=0,time=0
  return {
    sheet,get up(){return up},
    // The instrument stopped answering in August 1969, so in our own time no paper comes up.
    // 'away' sends it down again, also from somebody who stands beside it.
    update(dt,{x,z},works=true,away=false){
      const s=works?part():null,group=s?.group,stands=!!group?.visible&&!!s.draw
      const {x:gx=0,z:gz=0}=group?.position??{},near=stands&&!away&&Math.hypot(x-gx,z-gz)<NEAR+(up>0?1:0)
      up=stands?clamp(up+(near?dt:-dt)/(reduced()?.01:.7),0,1):0
      sheet.visible=up>0
      if(!up)return
      time+=dt;wait-=dt
      // It stands on the far side for somebody who comes from the lander.
      const px=gx+.1,pz=gz+1.45
      sheet.position.set(px,ground.height(px,pz)+.98,pz)
      sheet.rotation.y=Math.atan2(x-px,z-pz)
      sheet.scale.set(1,Math.max(.001,smooth(0,1,up)),1)
      if(wait>0)return
      wait=EVERY;paper(pen,s,{shift:time});texture.needsUpdate=true
    },
    dispose(){sheet.geometry.dispose();sheet.material.dispose();texture.dispose();parent.remove(sheet)}
  }
}
