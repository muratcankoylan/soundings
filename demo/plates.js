// Original procedural prints. This pattern generator does not describe real terrain.
export function sheet(width,height,paint){
  const c=document.createElement('canvas')
  c.width=width;c.height=height
  paint(c.getContext('2d'))
  return c
}

let seed=91
const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
function grain(c,depth){
  const {width:w,height:h}=c.canvas
  const pixels=c.getImageData(0,0,w,h),v=pixels.data
  for(let i=0;i<v.length;i+=4){
    const n=(rand()+rand()-1)*depth
    v[i]+=n;v[i+1]+=n;v[i+2]+=n
  }
  c.putImageData(pixels,0,0)
}

export function boards(){
  return sheet(1024,1024,c=>{
    for(let k=0;k<16;k++){
      const y=k*64
      c.fillStyle='hsl(28 28% '+(22+rand()*8)+'%)'
      c.fillRect(0,y,1024,64)
      for(let i=0;i<150;i++){
        c.fillStyle='rgba(30,14,2,'+rand()*.20+')'
        c.fillRect(rand()*1024-200,y+rand()*64,60+rand()*520,.2+rand()*2)
      }
      c.fillStyle='#251b13';c.fillRect(0,y,1024,2);c.fillRect(rand()*1024,y,2,64)
      c.fillStyle='#9e846c';c.fillRect(0,y+2,1024,.7)
    }
    grain(c,18)
  })
}

export function plate(index,title){
  return sheet(960,1180,c=>{
    c.fillStyle='#e1d1af';c.fillRect(0,0,960,1180)
    c.fillStyle=['#192d32','#121919','#422820'][index]
    c.fillRect(42,42,876,958)
    c.save();c.translate(480,521)
    const ring=(r,x=0,y=0)=>{c.beginPath();c.arc(x,y,r,0,Math.PI*2)}
    c.strokeStyle='#dabf9629'
    for(let i=-400;i<=400;i+=50){
      c.beginPath();c.moveTo(i,-450);c.lineTo(i,450);c.stroke()
      c.beginPath();c.moveTo(-400,i);c.lineTo(400,i);c.stroke()
    }
    c.fillStyle='#ffe7cd'
    for(let i=0;i<750;i++){
      const s=.5+rand()**5*2.5
      c.fillRect(rand()*820-410,rand()*910-455,s,s)
    }
    if(index===1){
      ring(342);c.strokeStyle='#cf9e60';c.lineWidth=2;c.stroke()
      c.save();ring(300);c.clip()
      c.fillStyle='#cbbda5';c.fillRect(-300,-300,600,600)
      for(let i=0;i<4600;i++){
        const r=2+rand()**11*42,x=rand()*610-305,y=rand()*610-305
        const g=c.createRadialGradient(x,y,0,x,y,r)
        g.addColorStop(0,'#23231d49');g.addColorStop(.78,'#25201825')
        g.addColorStop(.91,'#fff4cf70');g.addColorStop(1,'#fff4cf00')
        ring(r,x,y);c.fillStyle=g;c.fill()
      }
      const shade=c.createRadialGradient(-225,-185,0,-225,-185,560)
      shade.addColorStop(0,'#fff9e549');shade.addColorStop(.62,'#231b1191')
      shade.addColorStop(.81,'#131613ed');shade.addColorStop(1,'#0d1110')
      c.fillStyle=shade;c.fillRect(-300,-300,600,600);c.restore()
      for(let k=0;k<120;k++){
        c.rotate(Math.PI/60);c.fillStyle='#d2a364';c.fillRect(348,-.8,k%5===0?24:8,1.6)
      }
    }else{
      for(let k=0;k<62;k++){
        const t=k/61
        c.beginPath()
        c.ellipse(0,0,360-90*t,55+185*t,index===0?t*2.9:1.36+t*Math.PI*.34,0,Math.PI*2)
        c.strokeStyle=index===0?'#cce7dfb0':'#f7bb89ba';c.lineWidth=1.65;c.stroke()
      }
      ring(26);c.fillStyle='#e49257';c.fill()
    }
    c.restore()
    c.fillStyle='#252018';c.font='50px Georgia';c.fillText(title,52,1101)
    c.font='24px monospace';c.textAlign='right';c.fillText('STUDY   /   0'+(index+1),899,1097)
    grain(c,27)
  })
}
