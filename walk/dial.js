// Exhibition meter for the local file. Values are measured upstream of
// listener gain and room acoustics. No second audio graph or playback.
const sweep=104*Math.PI/180
export const angularSpeed=radius=>.19/radius
export function samplePeak(pcm,rate,seconds){
  const end=Math.min(pcm.length,Math.max(0,Math.floor(seconds*rate)))
  const begin=Math.max(0,end-Math.round(rate*.040))
  let peak=.01
  for(let i=begin;i<end;i++)peak=Math.max(peak,Math.abs(pcm[i]))
  return Math.min(1,1+Math.log10(peak)*.5)
}
export function meterMotion(arm){
  let angle=0
  return (dt,source,reduced)=>{
    if(reduced)angle=0
    else{
      const target=source?samplePeak(source.pcm,source.rate,source.clock.currentTime-source.start):0
      const tau=target>angle?.033:.104
      angle+=(target-angle)*(1-Math.exp(-dt/tau))
    }
    arm.rotation.z=sweep*(.5-angle)
  }
}

export function indicator(T,cabinet,{cube,ring,flat,brass,black,metal}){
  const rack=new T.Group()
  rack.position.set(0,-.017,.135)
  cabinet.add(rack)
  cube(rack,black,0,0,.006,.213,.116,.014,.006)
  cube(rack,metal,0,0,.014,.203,.108,.013,.006)
  cube(rack,brass,0,0,.020,.187,.099,.009,.004)
  cube(rack,black,0,0,.024,.18,.094,.006,.002)
  const paper=document.createElement('canvas')
  paper.width=704;paper.height=352
  const c=paper.getContext('2d')
  const lamp=c.createRadialGradient(348,290,43,348,240,408)
  lamp.addColorStop(0,'#fff3d1')
  lamp.addColorStop(.69,'#ebd0a0')
  lamp.addColorStop(.96,'#be9362')
  lamp.addColorStop(1,'#996e4b')
  c.fillStyle=lamp;c.fillRect(0,0,704,352)
  c.textAlign='center';c.textBaseline='middle'
  c.fillStyle='#3b302c';c.font='bold 33px Menlo, monospace'
  c.fillText('PEAK',122,292)
  c.fillText('dBFS',582,292)
  c.font='bold 35px Menlo, monospace'
  // 4,000 face pixels per metre. Needle centre is 33 mm below middle.
  c.translate(352,308)
  for(let i=0;i<=40;i++){
    const angle=(i/40-.5)*sweep
    const x=Math.sin(angle),y=-Math.cos(angle)
    c.fillStyle=c.strokeStyle=i>=36?'#9b2f1a':'#292626'
    c.lineWidth=i%5?2.6:5
    c.beginPath()
    c.moveTo(x*(i%5?235:214),y*(i%5?235:214))
    c.lineTo(x*253,y*253)
    c.stroke()
    if(i%10===0)c.fillText(String(i-40),x*280,y*280)
  }
  c.lineWidth=6;c.strokeStyle='#9b2f1a'
  c.beginPath();c.arc(0,0,200,-Math.PI/2+.4*sweep,-Math.PI/2+.5*sweep);c.stroke()
  const map=new T.CanvasTexture(paper)
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
  flat(rack,map,0,0,.0274,.176,.088)
  const arm=new T.Group()
  arm.name='Source peak'
  arm.position.set(0,-.033,.029)
  rack.add(arm)
  cube(arm,black,0,.030,0,.0023,.062,.0015,.00035)
  const needle=new T.MeshBasicMaterial({color:0xa5230e})
  cube(arm,needle,0,.052,.001,.002,.020,.001)
  ring(rack,black,0,-.033,.032,.009,.007,24)
  ring(rack,brass,0,-.033,.036,.005,.003,24)
  const move=meterMotion(arm)
  move(0,null,true)
  return move
}
