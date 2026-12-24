// What a visitor sees while the first room comes in: all photographs of the archive, on one sheet by
// their numbers. One after the other leaves it and goes to those that look like it. When the room is
// there they fly to where they hang in it, and 5903 to its own place on the wall.
// It is drawn beside the museum, in a worker, and by the processor. The graphics card has the museum
// to build, and nothing in there waits for anything in here. The build writes this file into the page.
const CELL=48,ACROSS=37,LARGE=192 // as site/cloud.py made the sheet
// The large photograph in Shadow: its middle, its width and its height. walk/objects.js hangs it there.
export const DOOR=[4.38,2.858,-6.36,4.69,4.904]

export function unpack(buffer){
  const v=new DataView(buffer),n=buffer.byteLength/20
  return Array.from({length:n},(_,i)=>{
    const at=k=>v.getInt16(i*20+k*2,true)
    return {like:[at(0)/5e4,at(1)/5e4,at(2)/5e4],hangs:[at(3)/500,at(4)/500,at(5)/500],near:[at(6),at(7)],turn:v.getUint16(i*20+16,true),
      w:v.getUint8(i*20+18),h:v.getUint8(i*20+19)}
  })
}
// Who leaves the sheet when. The first one goes alone, and then always the one that is nearest to
// any that are there already. So the cloud grows from one place, as a crystal does.
export function order(all,first){
  const n=all.length,far=new Float32Array(n).fill(Infinity),went=new Uint16Array(n).fill(n);let i=first
  for(let k=0;k<n;k++){
    went[i]=k
    const [x,y,z]=all[i].like;let next=-1,least=Infinity
    for(let j=0;j<n;j++){
      if(went[j]<n)continue
      const [a,b,c]=all[j].like,d=(a-x)**2+(b-y)**2+(c-z)**2
      if(d<far[j])far[j]=d
      if(far[j]<least){least=far[j];next=j}
    }
    i=next
  }
  return went
}
// How many have left, from 0 to 1. It follows the bytes, and on a slow line or before the first of
// them the time. It never goes back, and the last few wait until the room is ready.
export function progress(){
  let share=0,over=false,p=0,t=0
  return {
    share(v){if(v>share)share=v},ready(){over=true},
    step(dt){
      t+=dt
      const to=over?1:Math.min(.97,Math.max(share,.8*(1-Math.exp(-t/9))))
      // The first one goes alone, then a few, then many.
      const quick=Math.min(1,t/1.2)
      return p=Math.max(p,Math.min(to,p+(over?1.3:.55*quick*quick)*dt))
    }
  }
}

// Where each photograph is in the picture. 'at' has five numbers for each: x and y of its middle, how
// large its longer side is, how much light it has, and how near it is.
export function flight(all,{first=0,still=false}={}){
  const n=all.length,FLY=.95,AWAY=1.05,went=order(all,first),left=new Float64Array(n).fill(-1),at=new Float32Array(n*5),from=new Float32Array(n*5)
  const ease=v=>(v=Math.max(0,Math.min(1,v)))*v*(3-2*v),mix=(a,b,k)=>a+(b-a)*k
  let w=1,h=1,upright=false,cols=1,cell=1,rows=1,size=1,gone=-1,to=null
  function resize(wide,high){
    w=wide;h=high;upright=h>w
    cols=Math.ceil(Math.sqrt(n*w/h));cell=w/cols;rows=Math.ceil(n/cols)
    size=upright?Math.min(h*.54,w*1.12):Math.min(w*.6,h*.79)
  }
  function sheet(i,t,out){
    const k=all[i].turn,x=(k%cols+.5)*cell-w/2,y=(Math.floor(k/cols)+.5)*cell-rows*cell/2
    // It draws back a little while it empties. The light comes up from the middle.
    const back=1.16-.12*ease(t/3)
    out[0]=w/2+x*back;out[1]=h/2+y*back;out[2]=cell*back*.93
    out[3]=.2+.4*ease((t-.4*Math.hypot(x/w,y/h))/.35);out[4]=-9
  }
  function cloud(i,t,out){
    const [a,c,z]=all[i].like,b=c+.07,x=upright?-b:a,y=upright?a:b,turn=still?-.5:-.62+.09*t,tip=-.16
    const depth=z*Math.cos(turn)-x*Math.sin(turn),d=depth*Math.cos(tip)+y*Math.sin(tip),q=size/(1-.95*d)
    out[0]=w/2+(x*Math.cos(turn)+z*Math.sin(turn))*q;out[1]=h*(upright?.4:.43)-(y*Math.cos(tip)-depth*Math.sin(tip))*q
    out[2]=.036*q;out[3]=Math.max(.3,Math.min(1,.8+1.3*d));out[4]=d
  }
  const a=new Float32Array(5),b=new Float32Array(5)
  function place(i,t,p){
    if(left[i]<0&&p*n>went[i])left[i]=t
    const o=i*5
    if(still){cloud(i,0,a);at.set(a,o);at[o+3]*=.16+.84*(left[i]<0?0:ease((t-left[i])/.5));return}
    const f=left[i]<0?0:(t-left[i])/FLY
    if(f<=0){sheet(i,t,a);at.set(a,o);return}
    cloud(i,t,b)
    if(f>=1){at.set(b,o);return}
    sheet(i,t,a)
    // Up from the sheet, towards the eye, and down among the others, on a way that is a little bent.
    const e=ease(f),up=Math.sin(Math.PI*f),bend=(i%2?.16:-.16)*up,dx=b[0]-a[0],dy=b[1]-a[1]
    at[o]=a[0]+dx*e-dy*bend;at[o+1]=a[1]+dy*e+dx*bend
    at[o+2]=mix(a[2],b[2],e)*(1+.7*up);at[o+3]=mix(a[3],b[3],Math.min(1,e*2.5))+.3*up*(1-a[3]);at[o+4]=mix(-1.2,b[4],e)+.9*up
  }
  // The room is there. 'm' takes a point of it to the picture, as the camera sees it, and 'focal' is how
  // large a metre is at one metre. A straight way in the room is a straight way before this division.
  function leave(t,m,focal){
    gone=t;from.set(at)
    const see=(x,y,z)=>[0,1,3].map(r=>m[r]*x+m[4+r]*y+m[8+r]*z+m[12+r])
    to=all.map(o=>see(...o.hangs));to.focal=focal*w/2
    const [x,y,z,wide,high]=DOOR,corners=[-1,1].map(s=>[1,-1].map(u=>see(x+s*wide/2,y+u*high/2,z)))
    // It only flies there if all of it is in front of the camera.
    to.door=!still&&corners.flat().every(c=>c[2]>1&&Math.abs(c[0])<c[2]*1.5)?corners.map(side=>side.map(([a,b,c])=>[(a/c+1)*w/2,(1-b/c)*h/2])):null
  }
  function depart(i,t){
    const o=i*5,s=from[o+2],light=from[o+3]
    if(still){at[o+3]=light*(1-ease((t-gone)/.35));return}
    // Who is on that side goes first.
    const f=Math.max(0,Math.min(1,(t-gone-.12*Math.max(0,Math.min(1,1-from[o]/w)))/AWAY)),e=f*f
    const far=5/Math.max(.55,Math.min(2.4,1+from[o+4])),[x,y,z]=to[i]
    const c=mix(far,z,e),k=c>.05?1/c:0
    at[o]=(1+mix((from[o]/w*2-1)*far,x,e)*k)*w/2;at[o+1]=(1-mix((1-from[o+1]/h*2)*far,y,e)*k)*h/2
    at[o+2]=mix(s*far/to.focal,.42,e)*to.focal*k
    // Close to the eye it is only a shadow that passes.
    at[o+3]=k?light*ease((c-.4)/.8)*(1-ease((f-.8)/.2)):0;at[o+4]=9-c
  }
  return {at,went,left,resize,leave,get leaving(){return gone},get over(){return gone>=0},get door(){return to?.door},
    first,still,FLY,AWAY,
    step(t,p){for(let i=0;i<n;i++)gone<0?place(i,t,p):depart(i,t)}}
}

// Whether the browser comes too late to show the pictures. A telephone that saves its battery shows 30
// in a second, and that is not late. There a single early one proves nothing, but four in a row do.
export function rhythm(){
  let beat=34,early=0,wait=0
  // 'gap' is the time from one picture to the next, and 'own' what of it was drawing.
  return (gap,own=0)=>{
    const step=Math.max(17,gap)
    early=step<beat*.8?early+1:0
    if(!early||early>3)beat=Math.min(beat,step)
    wait+=(Math.min(200,gap-own)-wait)*.1
    return wait>beat*1.3
  }
}

// All of this runs in the worker, with the functions above.
export function worker(){
  const pace=progress(),late=rhythm()
  let pen,canvas,all,crowd,atlas,last=0,t=0,cost=0,drawn=0,scale=1,crowded=false,turned=0,spent=0,wide=1,high=1,said=false,dim=1,quiet=false,leave=null,fitting=null,turn
  const pictures=self.requestAnimationFrame?.bind(self)??(f=>setTimeout(()=>f(performance.now()),16))
  function resize(w,h){
    const k=Math.min(1,Math.sqrt(1.1e6/(w*h)))*scale;wide=w;high=h
    canvas.width=Math.round(w*k);canvas.height=Math.round(h*k);crowd.resize(canvas.width,canvas.height)
  }
  function threads(at){
    // A photograph that has just arrived shows the two that look most like it.
    const steps=4;pen.lineWidth=Math.max(1,canvas.width/900)
    for(let s=0;s<steps;s++){
      pen.beginPath()
      for(let i=0;i<all.length;i++){
        const age=(t-crowd.left[i])/crowd.FLY-.85
        if(crowd.left[i]<0||age<0||Math.floor(age/1.3*steps)!==s)continue
        for(const j of all[i].near)if(crowd.left[j]>=0&&t-crowd.left[j]>crowd.FLY*.85){pen.moveTo(at[i*5],at[i*5+1]);pen.lineTo(at[j*5],at[j*5+1])}
      }
      pen.strokeStyle=`rgba(255,214,150,${.55*(1-s/steps)*dim})`;pen.stroke()
    }
  }
  function draw(){
    const {width:w,height:h}=canvas,{at}=crowd,since=crowd.over?t-crowd.leaving:0
    const ground=crowd.over?1-Math.min(1,since/(crowd.still?.35:.5)):1
    pen.clearRect(0,0,w,h);pen.globalAlpha=1
    pen.fillStyle=`rgba(8,7,9,${ground*ground})`;pen.fillRect(0,0,w,h)
    if(!crowd.still&&!crowd.over)threads(at)
    pen.fillStyle='#070609';const rim=Math.max(1,w/1000)
    turn.sort((i,j)=>at[i*5+4]-at[j*5+4])
    for(const i of turn){
      const o=i*5,s=at[o+2],light=at[o+3]*dim,x=at[o],y=at[o+1]
      if(light<.01||s<1||x<-s||y<-s||x>w+s||y>h+s||crowd.door&&i===crowd.first)continue
      const {w:a,h:b}=all[i],k=s/CELL
      // A thin dark edge keeps one photograph apart from the next.
      pen.globalAlpha=crowd.over?light*light:Math.min(1,light*1.6);pen.fillRect(x-a*k/2-rim,y-b*k/2-rim,a*k+rim*2,b*k+rim*2)
      pen.globalAlpha=light
      pen.drawImage(atlas,i%ACROSS*CELL,Math.floor(i/ACROSS)*CELL,a,b,x-a*k/2,y-b*k/2,a*k,b*k)
    }
    if(crowd.door)door(since)
  }
  // Frame 5903 goes to its place on the wall. Seen from the side that is no rectangle, so it is
  // drawn in upright strips.
  function door(since){
    const o=crowd.first*5,f=Math.min(1,since/.7),e=1-(1-f)**3,tall=LARGE,W=LARGE,top=Math.ceil(all.length/ACROSS)*CELL
    const s=crowd.began??=[crowd.at[o],crowd.at[o+1],crowd.at[o+2]],[[a,b],[c,d]]=crowd.door,N=24,mix=(p,q,k)=>p+(q-p)*k
    pen.globalAlpha=Math.max(0,1-Math.max(0,since-.62)/.38)
    const x0=mix(s[0]-s[2]/2,a[0],e),x1=mix(s[0]+s[2]/2,c[0],e),y0=mix(s[1]-s[2]/2,a[1],e),y1=mix(s[1]-s[2]/2,c[1],e),z0=mix(s[1]+s[2]/2,b[1],e),z1=mix(s[1]+s[2]/2,d[1],e)
    for(let i=0;i<N;i++){const k=(i+.5)/N,y=mix(y0,y1,k),x=Math.round(mix(x0,x1,i/N));pen.drawImage(atlas,W*i/N,top,W/N,tall,x,y,Math.round(mix(x0,x1,(i+1)/N))-x,mix(z0,z1,k)-y)}
  }
  function frame(now){
    pictures(frame)
    // A quick machine draws every picture. A slow one has the museum to open, so it draws far fewer, and
    // eight in a second at most where the browser itself comes too late to show them.
    if(turned)crowded=late(now-turned,spent)
    turned=now;spent=0
    if(now-last<Math.max(15,leave?cost*1.5:crowded?Math.max(120,Math.min(1000,cost*12)):Math.max(cost*2,Math.min(300,cost*cost/2.5)))||quiet&&dim<.27)return
    // The end is not missed when the first picture of the room holds up the graphics card.
    const dt=last?Math.min(leave?.1:.4,(now-last)/1000):0;last=now;t+=dt
    if(quiet)dim=Math.max(.25,dim-dt*2)
    const before=performance.now()
    // A canvas is empty when its size has changed, so that waits until something is drawn on it.
    if(fitting&&!crowd.over){resize(...fitting);fitting=null}
    if(leave&&!crowd.over)crowd.leave(t,...leave)
    crowd.step(t,pace.step(dt));draw()
    // The browser only draws when somebody asks for a point.
    pen.getImageData(0,0,1,1)
    // The first one unpacks the sheet too and can take a hundred times as long. It says nothing about the others.
    const took=spent=performance.now()-before;cost=drawn>1?cost*.8+took*.2:drawn&&took;drawn++
    if(!said){said=true;postMessage('on')}
    if(drawn===8&&cost>14&&!leave){scale=Math.max(.55,Math.sqrt(12/cost));fitting??=[wide,high];cost*=scale**2}
    if(crowd.over&&t-crowd.leaving>(crowd.still?.36:1.2)){postMessage('gone');close()}
  }
  const tell={
    async start({stage,size,still,numbers,sheet}){
      canvas=stage;all=unpack(numbers);atlas=await createImageBitmap(new Blob([sheet],{type:'image/avif'}))
      if(atlas.height!==Math.ceil(all.length/ACROSS)*CELL+LARGE)throw Error('Another sheet')
      crowd=flight(all,{first:FIRST,still});turn=Uint16Array.from(all,(_,i)=>i)
      // By the processor: see the first lines of this file.
      pen=canvas.getContext('2d',{willReadFrequently:true});fitting??=size;pictures(frame)
    },
    share:pace.share,ready:pace.ready,leave(v){leave=v},size(v){fitting=v},quiet(){quiet=true}
  }
  self.onmessage=({data:[what,value]})=>Promise.resolve(tell[what](value)).catch(()=>{postMessage('no');close()})
}
// Frame 5903 in the order of the walls. tests/cloud.test.js looks it up.
export const FIRST=15

// A worker cannot be fetched from this page before the page is there. So it gets its own text.
export const source=()=>`const CELL=${CELL},ACROSS=${ACROSS},LARGE=${LARGE},DOOR=${JSON.stringify(DOOR)},FIRST=${FIRST}
${[unpack,order,progress,flight,rhythm,worker].join('\n')}\nworker()`

function begin(){
  const el=id=>document.getElementById(id),canvas=el('cloud')
  if(!canvas?.transferControlToOffscreen||!globalThis.Worker||!globalThis.createImageBitmap)return
  // Not with fetch, which asks a busy host again and says on the page that it is busy. Without these
  // two files the page is as black as it always was, and nobody has to know.
  const bring=url=>new Promise((yes,no)=>{
    const ask=new XMLHttpRequest();ask.open('GET',url);ask.responseType='arraybuffer'
    ask.onload=()=>ask.status===200?yes(ask.response):no(Error('HTTP '+ask.status));ask.onerror=no;ask.send()
  })
  let hand,over=false,seen=false
  const size=()=>{const k=Math.min(2,devicePixelRatio||1);return [Math.max(1,innerWidth*k),Math.max(1,innerHeight*k)]}
  const tell=(what,value,give)=>{if(!over)hand?.postMessage([what,value],give??[])}
  function end(){
    if(over)return
    over=true;hand?.terminate();canvas.remove();removeEventListener('resize',fit);watch.disconnect()
  }
  const fit=()=>tell('size',size())
  // Something has gone wrong, and a sentence about it has to be read.
  const recovery=el('recovery'),watch=new MutationObserver(()=>{if(!recovery.hidden)tell('quiet')})
  try{
    const link=URL.createObjectURL(new Blob([source()],{type:'text/javascript'}))
    hand=new Worker(link);hand.onerror=end
    hand.onmessage=({data})=>{
      if(data!=='on')return end()
      seen=true;canvas.classList.add('seen');URL.revokeObjectURL(link);if(!recovery.hidden)tell('quiet')
    }
  }catch{return end()}
  watch.observe(recovery,{attributes:true,attributeFilter:['hidden']});addEventListener('resize',fit)
  Promise.all(['../cloud.bin','../cloud.avif'].map(bring)).then(([numbers,sheet])=>{
    if(over)return
    const stage=canvas.transferControlToOffscreen()
    tell('start',{stage,size:size(),still:matchMedia('(prefers-reduced-motion: reduce)').matches,numbers,sheet},[stage,numbers,sheet])
  }).catch(end)
  // The words stand below the photographs from the beginning, and go back to the middle if none come.
  canvas.classList.add('on')
  // walk/opening.js and walk/walk.js find this at the canvas, or nothing.
  canvas.flight={
    share:v=>tell('share',v),ready:()=>tell('ready'),
    leave(m,focal){
      if(!seen)return end()
      canvas.classList.add('away');tell('leave',[Array.from(m),focal])
      // Should the worker not get to it, the room is seen all the same.
      setTimeout(end,3000)
    }
  }
}
if(globalThis.document?.getElementById)begin()
