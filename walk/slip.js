// The torn piece in the visitor's hand: a small paper at the edge of the picture, five dots
// under it that say warmer or colder, and at the end the way back onto its photograph.
const EDGE=.055,SIZE=560
const clamp=(x,lo=0,hi=1)=>Math.min(hi,Math.max(lo,x))
// The same number always tears the same way.
function dice(seed){let a=seed*2654435761>>>0;return ()=>{a=Math.imul(a^a>>>15,1|a);a^=a+Math.imul(a^a>>>7,61|a);return ((a^a>>>14)>>>0)/4294967296}}
// Points round a rectangle that stay inside it, by up to 'deep'.
function torn(w,h,deep,random){
  const p=[],step=Math.max(w,h)/46
  const run=(x,y,dx,dy,nx,ny,length)=>{
    let d=random()*deep
    for(let s=0;s<length;s+=step*(.6+random()*.8)){d=clamp(d+(random()-.5)*deep*.9,0,deep);p.push([x+dx*s+nx*d,y+dy*s+ny*d])}
  }
  run(0,0,1,0,0,1,w);run(w,0,0,1,-1,0,h);run(w,h,-1,0,0,-1,w);run(0,h,0,-1,1,0,h)
  return p
}
export function tear(canvas,picture,{id,box:[x,y,w,h]}){
  const iw=picture.width,ih=picture.height,a=w*iw/(h*ih),k=SIZE/Math.max(a,1),W=Math.round(k*a),H=Math.round(k),e=Math.round(SIZE*EDGE)
  canvas.width=W+2*e;canvas.height=H+2*e
  const c=canvas.getContext('2d'),random=dice(id)
  const path=(points,dx,dy)=>{c.beginPath();points.forEach(([x,y],i)=>c[i?'lineTo':'moveTo'](x+dx,y+dy));c.closePath()}
  c.fillStyle='#f3ecdd';path(torn(W+1.5*e,H+1.5*e,e*.55,random),e*.25,e*.25);c.fill()
  c.save();path(torn(W,H,e*.5,random),e,e);c.clip()
  c.imageSmoothingQuality='high';c.drawImage(picture,x*iw,y*ih,w*iw,h*ih,e,e,W,H);c.restore()
  // Where the picture lies on the paper, as shares of the paper.
  return [e/canvas.width,e/canvas.height,W/canvas.width,H/canvas.height]
}

export function createSlip(el,{T,camera,reduced=()=>false,close:shut=()=>{},send=()=>{},more=()=>{}}){
  const paper=el('slip'),open=el('slip-picture'),canvas=open.querySelector('canvas'),dots=[...el('slip-dots').children]
  const words=el('slip-words'),way=el('slip-way'),told=el('slip-told'),share=el('slip-send'),onward=el('slip-next'),room=()=>el('room').focus({preventScroll:true})
  let inner=[0,0,1,1],from=null,mesh=null,box=null,t=0,ago=9,last='',frame=0,before=0
  const p=new T.Vector3()
  const set=(node,text)=>{if(node.textContent!==text)node.textContent=text}
  const large=on=>{paper.classList.toggle('large',on);open.setAttribute('aria-expanded',String(on));open.setAttribute('aria-label',on?'Make the piece small again':'Enlarge the piece');el('slip-shut').setAttribute('aria-label',on?'Make the piece small again':'Stop looking')}
  function flat(){cancelAnimationFrame(frame);frame=0;mesh=null;canvas.style.transform=canvas.style.opacity='';paper.classList.remove('flying')}
  open.onclick=()=>{large(!paper.classList.contains('large'));room()}
  // Before a large picture a cross and Escape close the picture, and not the game.
  el('slip-shut').onclick=()=>{if(paper.classList.contains('large'))large(false);else shut();room()}
  globalThis.addEventListener?.('keydown',e=>{if(e.code==='Escape'&&paper.classList.contains('large')&&!el('pause').open){e.preventDefault();e.stopImmediatePropagation();large(false)}},true)
  share.onclick=()=>{send();room()}
  onward.onclick=()=>{more();room()}
  const after=on=>{share.hidden=onward.hidden=!on}
  // Where three corners of the piece belong on the print, in pixels of the window.
  function place(sheet){
    const at=sheet.geometry.attributes.position,view=el('room').getBoundingClientRect(),[x,y,w,h]=box
    const q=[0,1,2,3].map(i=>p.fromBufferAttribute(at,i).applyMatrix4(sheet.matrixWorld).clone())
    if(q.some(v=>v.clone().applyMatrix4(camera.matrixWorldInverse).z>-.05))return null
    const s=q.map(v=>{v.project(camera);return [view.left+(v.x+1)/2*view.width,view.top+(1-v.y)/2*view.height]})
    // The print's corners run from the lower left, and the box from the upper left.
    const spot=(a,b)=>[0,1].map(i=>s[3][i]+(s[2][i]-s[3][i])*a+(s[0][i]-s[3][i])*b)
    return [spot(x,y),spot(x+w,y),spot(x,y+h)]
  }
  function fly(now){
    const dt=Math.min(.05,(now-before)/1000);before=now;t+=dt
    const sheet=mesh?.(),to=sheet&&place(sheet)
    if(!to||t>2.6){flat();paper.classList.add('gone');return}
    const k=reduced()?1:clamp(t/.6),s=k*k*(3-2*k),w=from.w,h=from.h,[ix,iy,iw,ih]=inner
    // Three corners of the piece as it lies in the hand, and the same three on the print.
    const own=[[from.x+ix*w,from.y+iy*h],[from.x+(ix+iw)*w,from.y+iy*h],[from.x+ix*w,from.y+(iy+ih)*h]]
    const [o,r,d]=own.map((c,i)=>c.map((v,j)=>v+(to[i][j]-v)*s))
    const a=(r[0]-o[0])/(iw*w),b=(r[1]-o[1])/(iw*w),c=(d[0]-o[0])/(ih*h),e=(d[1]-o[1])/(ih*h)
    canvas.style.transform=`matrix(${a},${b},${c},${e},${o[0]-from.x-a*ix*w-c*iy*h},${o[1]-from.y-b*ix*w-e*iy*h})`
    canvas.style.opacity=reduced()?String(clamp(t/.3)*clamp(2.6-t)):String(clamp((2.5-t)/.7))
    frame=requestAnimationFrame(fly)
  }
  return {
    wait(){flat();paper.classList.remove('gone','found');paper.classList.add('empty');large(false);set(words,'One moment. I’m getting it.');set(way,'');paper.hidden=false;after(false)},
    show(picture,riddle,{found=0,all=24,away=false}={}){
      flat();large(false)
      inner=tear(canvas,picture,riddle)
      paper.classList.remove('empty','gone','found');paper.classList.toggle('away',away)
      paper.style.setProperty('--shape',canvas.width/canvas.height)
      set(words,away?'A piece of a photograph. The rest hangs in The Photographs.':'A piece of a photograph. The rest hangs in this room.')
      set(way,'');set(told,'');last='';ago=9
      for(const d of dots)d.className=''
      paper.hidden=false;after(false)
    },
    lead(where){if(paper.classList.contains('away'))set(words,'The rest hangs in The Photographs, '+where+'.')},
    // The dots follow at once. The word waits a little, and a screen reader hears it at most every four seconds.
    meter({level,word}){
      dots.forEach((d,i)=>{const on=i<level?'on':'';if(d.className!==on)d.className=on})
      paper.classList.toggle('here',level>4)
      if(word!=null)set(way,word)
      ago+=.7
      if(word&&word!==last&&ago>=4){last=word;ago=0;set(told,word)}
    },
    // Not this one: a small shake, or nothing where nothing may move.
    shake(){if(!reduced())open.animate?.([0,-5,4,-2,0].map(x=>({transform:`translateX(${x}px)`})),{duration:320})},
    found({found,all}){
      large(false);paper.classList.add('found');paper.classList.remove('here')
      set(way,'');set(words,found===1?'You’ve found 1 of '+all:'You’ve found '+found+' of '+all);set(told,'You found it.')
    },
    // 'get' returns the print while it hangs before the visitor. Without one the piece only goes.
    land(get,where){
      after(true)
      if(!get||!canvas.width)return void paper.classList.add('gone')
      const r=canvas.getBoundingClientRect()
      from={x:r.left,y:r.top,w:r.width,h:r.height};mesh=get;box=where;t=0;before=performance.now()
      paper.classList.add('flying');frame=requestAnimationFrame(fly)
    },
    say(text){paper.classList.toggle('copy',/^http/.test(text));set(words,text);set(told,text)},
    close(){flat();paper.hidden=true;large(false)},
    get open(){return !paper.hidden}
  }
}
