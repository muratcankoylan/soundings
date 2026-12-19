// Printed once on the enamel faces. All distances are in the 2020 × 315
// artwork, independent of the size of the sign or its backing texture.
export const amber='#ffcc80', mint='#9ce6ce', paper='#fff2dc'
const night='#101b1b',tau=Math.PI*2

function glow(c,x,y,r,colour){
  const light=c.createRadialGradient(x,y,0,x,y,r)
  light.addColorStop(0,colour)
  light.addColorStop(1,colour.slice(0,7)+'00')
  c.fillStyle=light
  c.fillRect(x-r,y-r,r*2,r*2)
}

function arc(c,r,width,colour,start=0,end=tau){
  c.beginPath()
  c.arc(0,0,r,start,end)
  c.lineWidth=width;c.strokeStyle=colour;c.stroke()
}

function negative(c,kind){
  c.save()
  const lens=c.createLinearGradient(-145,-108,112,148)
  lens.addColorStop(0,paper);lens.addColorStop(.28,mint)
  lens.addColorStop(.67,'#9ce6ce30');lens.addColorStop(1,amber)
  glow(c,-46,-66,297,'#9ce6ce40')
  glow(c,99,104,206,'#ffcc803d')
  arc(c,166,2,'#fff2dc70')
  arc(c,184,2,'#9ce6ce52')
  // The horizon runs behind the print. Only the exhibition graphic is
  // masked here. No filters or marks ever touch an archival photograph.
  c.fillStyle='#9ce6ce80';c.fillRect(-331,-1,767,2)
  c.beginPath();c.arc(0,0,136,0,tau);c.clip()
  c.fillStyle=night;c.fillRect(-136,-136,272,272)
  c.fillStyle=lens
  if(kind==='photographs'){
    // 34 bays, in the same two banks of 17 as the contact prints.
    for(let i=-8;i<=8;i++){
      const x=15*i
      c.fillRect(x-6,-135,12,127+24*Math.sin(i*.36))
      c.fillRect(x-6,3+24*Math.sin(i*.36),12,142)
    }
  }else if(kind==='step'){
    for(let i=0;i<52;i++){
      const inner=i%13===0?37:68
      c.fillStyle=i%13===0?amber:lens
      c.fillRect(-3,-132,6,132-inner)
      c.rotate(tau/52)
    }
    arc(c,26,3,mint)
  }else if(kind==='descent'){
    // Two tape banks. The cut falls as you read from left to right.
    for(let i=-24;i<=24;i++){
      const y=i*5.35,cut=88*Math.sin(y/69)
      c.fillRect(-136,y,119+cut,3.65)
      c.fillRect(cut+17,y,139-cut,3.65)
    }
  }else if(kind==='alarm'){
    // The three studies open onto one room.
    for(let i=-1;i<=1;i++)c.fillRect(i*94-42,-136,84,272)
  }else if(kind==='shadow'){
    c.fillRect(-136,-136,272,272)
    c.beginPath();c.arc(52,28,122,0,tau);c.fillStyle=night;c.fill()
    glow(c,94,114,124,'#ffcc8040')
  }else if(kind==='time'){
    for(let i=0;i<23;i++){
      c.fillRect(-5,-132,10,92);c.rotate(tau/23)
    }
  }else if(kind==='voice'){
    for(const x of [-57,57]){
      c.save();c.translate(x,0)
      for(let i=0;i<7;i++)arc(c,12+i*14,6,lens)
      c.restore()
    }
  }else if(kind==='photo'){
    c.rotate(-.4)
    c.fillRect(-109,-105,140,140)
    c.strokeStyle=paper;c.lineWidth=7;c.strokeRect(-29,-32,140,140)
  }
  c.restore()
}

// An exposure trails off to the edge like light caught through a train window.
export function exposure(c,kind){
  c.save()
  c.translate(1680,158)
  const streak=c.createLinearGradient(-450,0,350,0)
  streak.addColorStop(0,'#9ce6ce00');streak.addColorStop(.26,'#9ce6ce46')
  streak.addColorStop(.54,'#9ce6ce08');streak.addColorStop(.82,'#9ce6ce55')
  streak.addColorStop(.92,'#ffcc8066');streak.addColorStop(1,'#ffcc8000')
  c.fillStyle=streak
  for(let i=-21;i<=21;i++){
    const y=i*7.4
    const x=-425+106*Math.sin(i*.47)+56*Math.cos(i*8.6)
    c.fillRect(x,y,350-x,i%4===0?4:2)
  }
  negative(c,kind)
  c.fillStyle=amber;c.fillRect(205,-6,12,12)
  c.restore()
}

export function doorPrint(c,{stop,name,detail}){
  c.fillStyle=night;c.fillRect(0,0,2020,315)
  exposure(c,stop)
  c.textBaseline='middle';c.textAlign='left'
  c.fillStyle=paper;c.font='144px Georgia,serif'
  c.fillText(name,68,114,1270)
  c.fillStyle=amber;c.font='57px Menlo,monospace'
  c.fillText(detail,75,248,1310)
}

// Two tall walls face each other across Shadow. Read the collection from a
// distance as one rising arc, and see its individual units as you approach.
export function fan(c,kind,print){
  c.save()
  c.fillStyle=night;c.fillRect(0,0,1200,600)
  c.translate(600,567)
  const photos=kind==='photographs',colour=photos?mint:amber
  glow(c,0,0,570,colour+'41')
  for(let i=0;i<5;i++)arc(c,537+i*6,i===0?3:1,colour+(i===0?'bc':'62'),Math.PI,tau)
  if(photos){
    // Each pair of radial strips represents one bay. The 1,361st print
    // hangs alone at the end of the real aisle and sits on the horizon here.
    for(let bay=0;bay<34;bay++){
      c.save();c.rotate(((bay+.5)/34-.5)*Math.PI)
      for(let row=0;row<20;row++){
        const r=164+row*18.7
        const size=Math.min(17,r*Math.PI/68*.87)
        for(let col=0;col<2;col++){
          const x=(col-.5)*r*Math.PI/68
          print(c,bay*40+col*20+row,x,-r,size)
        }
      }
      c.restore()
    }
    arc(c,144,2,mint,Math.PI,tau)
    c.save();c.beginPath();c.arc(0,0,136,Math.PI,tau);c.clip()
    print(c,1360,18,-131,515)
    c.restore()
  }else{
    const beam=c.createLinearGradient(0,-520,0,-170)
    beam.addColorStop(0,paper);beam.addColorStop(.16,amber)
    beam.addColorStop(.51,amber+'70');beam.addColorStop(.94,mint+'30')
    for(let i=0;i<52;i++){
      c.save();c.rotate(((i+.5)/52-.5)*Math.PI)
      c.fillStyle=beam
      c.beginPath();c.moveTo(-12,-516);c.lineTo(12,-516)
      c.lineTo(3,-165);c.lineTo(-3,-165);c.fill()
      c.fillStyle=paper;c.fillRect(-3,-512,6,i%13===0?86:31)
      c.restore()
    }
    glow(c,0,0,215,amber+'9e')
    arc(c,144,3,amber,Math.PI,tau)
    c.fillStyle=night;c.beginPath();c.arc(0,0,118,Math.PI,tau);c.fill()
    arc(c,117,7,paper,Math.PI*1.5,tau)
    c.fillStyle=paper;c.fillRect(-3,-424,6,425)
  }
  c.fillStyle=colour;c.fillRect(-600,0,1200,3)
  c.restore()
}
