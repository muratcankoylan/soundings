import * as T from 'three'
import {photograph} from './finish.js'
import {spent} from './spent.js'

// The rail measures elapsed time in the printed transcript. Its cursor
// points at the selected *page*, never an inferred playback timestamp.
export function interval(parent,turns,work){
  const {cube,brass,metal,enamel,black}=work
  const [a,b]=turns
  const seconds=b.met-a.met
  if(seconds!==77||a.page!==317||b.page!==318||!b.text.endsWith('Faint shadow.'))
    throw Error('Check the printed interval')
  const wall=new T.Group()
  wall.position.set(-2.84,4.513,-6.49)
  parent.add(wall)
  const w=8.66,h=1.66
  cube(wall,black,0,0,0,w+.065,h+.046,.099,.009)
  const plate=document.createElement('canvas')
  plate.width=4096;plate.height=Math.round(plate.width*h/w)
  const c=plate.getContext('2d'),H=plate.height
  const pigment=c.createLinearGradient(0,0,0,H)
  pigment.addColorStop(0,'#181716');pigment.addColorStop(.31,'#292622')
  pigment.addColorStop(1,'#141415')
  c.fillStyle=pigment;c.fillRect(0,0,4096,H)
  const paper='#ffedcc',gold='#d9b587'
  function ink(x,y,text,font,color=paper,max=3500,align='left'){
    c.font=font;c.fillStyle=color;c.textAlign=align
    c.fillText(text,x,y,max)
  }
  const mono='600 87px Menlo, monospace'
  const serif='220px Georgia, serif'
  const time=t=>[Math.floor(t/3600),Math.floor(t/60)%60,t%60].map(n=>String(n).padStart(2,'0')).join(':')
  const x0=122,x1=3974
  ink(x0,142,'APOLLO 11   /   EAGLE TRANSCRIPT',mono,gold,1960)
  ink(2210,142,'HR1.15   /   TAPE ±2.5 s',mono,'#94f8d4',1210)
  ink(x1,142,'+'+seconds+' s', '116px Georgia, serif',gold,800,'right')
  ink(87,417,'“'+a.text+'”',serif,paper,2470)
  ink(4008,417,'“Faint shadow.”',serif,paper,1280,'right')
  ink(x0,709,time(a.met),mono,paper)
  ink(x1,709,time(b.met),mono,paper,900,'right')
  ink(2048,708,'WHICH WORDS CAN YOU HEAR?',mono,gold,2140,'center')
  for(let i=0;i<=seconds;i++){
    const x=x0+(x1-x0)*i/seconds
    const long=i%5===0||i===seconds
    c.fillStyle=i===0||i===seconds?paper:gold
    c.fillRect(x-3,532,long?9:5,long?55:24)
  }
  c.fillRect(x0,531,x1-x0,5)
  const inked=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map:spent(photograph(plate),true)}))
  inked.position.z=.051;wall.add(inked)
  for(const s of [-1,1]){
    cube(wall,metal,0,s*(h*.5+.003),.044,w+.079,.025,.066)
    cube(wall,brass,0,s*(h*.5+.005),.076,w+.08,.009,.007)
    cube(wall,enamel,s*(w*.5+.012),0,.042,.035,h+.029,.057)
  }
  const point=new T.MeshBasicMaterial({color:0xffae59})
  const reader=cube(wall,brass,0,-.233,.097,.134,.108,.02)
  cube(reader,black,0,0,.013,.112,.091,.009)
  cube(reader,point,0,0,.021,.038,.074,.01)
  const glass=new T.MeshBasicMaterial({color:0x94f8d4})
  const pickup=cube(wall,metal,0,-.247,.128,.073,.125,.021)
  cube(pickup,brass,0,0,.014,.061,.111,.012)
  cube(pickup,glass,0,0,.022,.024,.100,.006)
  pickup.name='HR1.15 tape position'
  pickup.visible=false
  return (index,on,tape)=>{
    pickup.visible=Number.isFinite(tape)
    if(pickup.visible)pickup.position.x=((tape-a.met)/seconds-.5)*(x1-x0)*w/4096
    reader.position.x=(index?1:-1)*(x1-x0)*.5*w/4096
    point.color.setHex(on?0xffc87d:0x634732)
  }
}
