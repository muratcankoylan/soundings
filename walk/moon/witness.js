// How well the photographs know the ground. Every picture whose camera has a known
// place lights the ground that it shows well, from the second in which it was
// taken. The panoramas see everything as far as the horizon, but at thirty metres a
// boulder is a dot. So 'well' means that a stone as large as a fist is two points
// high in the museum's scan. What stays dark was worked out from measurements and
// from what lies around it, and only lines of equal height are drawn there.
// The visitor's own pictures light the ground as well, in another colour, because
// they show the museum's Moon and not the real one.
export const SIDE=192,CELLS=512
const CELL=SIDE/CELLS,HALF=CELLS/2
// Points of the scan for each metre of ground, away from the camera.
export const FIST=2/.1

export const seenCode=`
uniform sampler2D seenGround;uniform float seenHow,seenLaid;
// Whether the crew's photographs know this place, whether the visitor's own do, and
// whether one of the crew's lies here on the ground: see underfoot.js.
vec4 seenAt(vec2 p){
  // Beyond the map it is as at its edge, in the same direction.
  vec2 q=p/${SIDE.toFixed(1)};q/=max(max(abs(q.x),abs(q.y))*2.02,1.);
  return textureLod(seenGround,q+.5,0.);
}
`
// What stood up lies on its back in such a photograph, stones and all. So our own stones sink into the
// ground there, 1 stays and 0 is gone, and so does every shadow that is drawn by itself. Only those that would
// stop a boot remain (world.js): nobody walks into something that cannot be seen.
// What the visitor threw stays as well: it is turned by so many circles more, and by that a shader knows it.
export const YOURS=Math.PI*100
export const stayCode=`${seenCode}
float stays(vec2 p,float wide){
  float laid=seenHow*seenLaid;return laid>0.&&wide<.45?1.-laid*seenAt(p).b:1.;
}
`
export const witnessCode=`${seenCode}
// Grey is what the film saw, amber is ours. 'flatly' is how much of a photograph lies under a thing.
vec4 witness(vec3 c,vec3 place,float flatly){
  if(seenHow<=0.)return vec4(c,1.);
  vec4 seen=seenAt(place.xz);
  float level=place.y*5.,wide=max(fwidth(level),1e-6),bold=abs(fract(level*.2+.5)-.5)*5.;
  float line=(1.-smoothstep(wide*.5,wide*1.5,abs(fract(level+.5)-.5)))*(1.-smoothstep(.07,.22,wide))*.4
    +(1.-smoothstep(wide*.6,wide*1.7,bold))*(1.-smoothstep(.5,1.6,wide));
  vec3 dark=vec3(.0165,.0092,.0030)*min(line,1.)+c*.012,amber=c*vec3(1.42,1.,.55);
  float known=max(seen.r,seen.g);
  // Without the photographs themselves the ground that they know stays lit. Once they lie there it only
  // glows where none of them does yet, and what stands on them is ours as well.
  vec3 lit=mix(mix(amber,c,smoothstep(0.,.6,seen.r)),mix(mix(dark+amber*.12,amber,seen.g),c*.8,flatly),seenLaid);
  // The light meter does not look at the dark, nor at a glow.
  float counts=mix(known,max(seen.g,flatly),seenLaid);
  return vec4(mix(c,mix(dark,lit,max(known,flatly)),seenHow),counts>.5||seenHow<.5?1.:.4);
}
vec4 witness(vec3 c,vec3 place){return witness(c,place,seenHow>0.?seenAt(place.xz).b*seenLaid:0.);}
`

// All the ground in one picture, cell by cell. A look goes out along the ground in
// every direction that the picture has, and whatever lies lower than what came
// before is hidden. 'least' asks for so many points of the scan to a metre of
// ground. Pauses now and then, for whoever has no time to wait.
export function* sight({position:[px,py,pz],quaternion:[x,y,z,w],focal,centre:[cx,cy],width,height},level,mark,{least=0,reach=least?Math.sqrt(focal*6/least):135,step=.3,fine=Math.min(.02,.5/reach)}={}){
  const right=[1-2*(y*y+z*z),2*(x*y+w*z),2*(x*z-w*y)],up=[2*(x*y-w*z),1-2*(x*x+z*z),2*(y*z+w*x)],back=[2*(x*z+w*y),2*(y*z-w*x),1-2*(x*x+y*y)]
  const inside=(dx,dy,dz)=>{
    const c=-(back[0]*dx+back[1]*dy+back[2]*dz);if(c<=0)return false
    const u=cx+focal*(right[0]*dx+right[1]*dy+right[2]*dz)/c,v=cy-focal*(up[0]*dx+up[1]*dy+up[2]*dz)/c
    return u>=0&&u<=width&&v>=0&&v<=height
  }
  const bearing=(u,v)=>{
    const a=(u-cx)/focal,b=(cy-v)/focal
    return Math.atan2(right[0]*a+up[0]*b-back[0],-(right[2]*a+up[2]*b-back[2]))
  }
  let from=-Math.PI,to=Math.PI
  const middle=bearing(width/2,height/2)
  // Looking down past your own boots there is ground all round.
  if(!inside(0,-1,0)){
    from=Infinity;to=-Infinity
    for(let i=0;i<=12;i++)for(const [u,v] of [[width*i/12,0],[width*i/12,height],[0,height*i/12],[width,height*i/12]]){
      const d=bearing(u,v)-middle,a=Math.atan2(Math.sin(d),Math.cos(d));from=Math.min(from,a);to=Math.max(to,a)
    }
  }
  const n=Math.ceil((to-from)/fine)
  for(let i=0;i<=n;i++){
    const a=middle+from+(to-from)*i/n,s=Math.sin(a),c=-Math.cos(a)
    let rise=-Infinity
    for(let r=.3;r<reach;r+=step){
      const gx=px+s*r,gz=pz+c*r,i=Math.floor(gx/CELL)+HALF,j=Math.floor(gz/CELL)+HALF
      if(i<0||j<0||i>=CELLS||j>=CELLS)break
      const drop=level(gx,gz)-py
      // Far away a small bump would hide a great deal, but never all of a cell.
      if((drop+.10+.004*r)/r<rise)continue
      rise=Math.max(rise,drop/r)
      if((!least||-drop*focal>=least*r*r)&&inside(s*r,drop,c*r))mark(j*CELLS+i)
    }
    if(i%12===11)yield
  }
}

// 'uniforms' are those of the ground: what stands on it shares them.
export function createWitness({T,level,poses,uniforms}){
  const list=poses.filter(p=>p.t!==undefined).sort((a,b)=>a.t-b.t).slice(0,255)
  // The number of the first picture that shows each cell, and how many of the
  // nine cells round it are lit: that closes small holes and softens the edge.
  const first=new Uint8Array(CELLS*CELLS),own=new Uint8Array(CELLS*CELLS)
  const near=[new Uint8Array(CELLS*CELLS),new Uint8Array(CELLS*CELLS)],pixels=new Uint8Array(CELLS*CELLS*4)
  const cells=list.map(()=>[]),texture=new T.DataTexture(pixels,CELLS,CELLS,T.RGBAFormat)
  texture.minFilter=texture.magFilter=T.LinearFilter;texture.generateMipmaps=false;texture.unpackAlignment=1
  uniforms.seenGround.value=texture
  let ready=0,shown=0,wanted=0,on=false,fresh=false,pace=0
  function light(cell,by,layer){
    const i=cell%CELLS,j=(cell-i)/CELLS,sum=near[layer]
    for(let b=Math.max(0,j-1);b<=Math.min(CELLS-1,j+1);b++)for(let a=Math.max(0,i-1);a<=Math.min(CELLS-1,i+1);a++){
      const k=b*CELLS+a;sum[k]+=by;pixels[k*4+layer]=Math.min(255,sum[k]*52)
    }
    fresh=true
  }
  // The photographs on the ground. Each cell belongs to one of them. How much light a cell gets is
  // the mean of what lies in the nine round it, so the edge of a piece is soft. But it gets no more than
  // its own photograph has: nothing of a picture shows before the second in which it was taken.
  let pieces=null,laid=null,sums=null,all=null,whose=null
  const STEPS=64
  function lay(n,by){
    laid[n]+=by;fresh=true
    for(const cell of pieces[n]){
      const i=cell%CELLS,j=(cell-i)/CELLS
      for(let b=j-1;b<=j+1;b++)for(let a=i-1;a<=i+1;a++){
        const k=b*CELLS+a,mean=(sums[k]+=by)/all[k],own=whose[k]?laid[whose[k]-1]:mean
        pixels[k*4+2]=Math.round(255/STEPS*Math.min(own,mean))
      }
    }
  }
  const job=(function*(){
    for(const [n,pose] of list.entries()){
      yield* sight(pose,level,cell=>{if(!first[cell]){first[cell]=n+1;cells[n].push(cell)}},{least:FIST})
      ready=n+1
    }
  })()
  // As many pictures as had been taken by then, and have been worked out by now.
  function turn(){
    const goal=Math.min(wanted,ready)
    while(shown<goal){for(const c of cells[shown])light(c,1,0);shown++}
    while(shown>goal){shown--;for(const c of cells[shown])light(c,-1,0)}
    if(fresh){fresh=false;texture.needsUpdate=true}
  }
  // A piece appears within a second and goes as fast. The first time, all of them do.
  function settle(steps){
    for(let n=0;n<list.length;n++){
      const by=(n<wanted?STEPS:0)-laid[n]
      if(by&&pieces[n].length)lay(n,Math.sign(by)*Math.min(Math.abs(by),steps))
    }
  }
  return {
    texture,total:list.length,
    get on(){return on},get ready(){return ready===list.length},get taken(){return wanted},
    show(v=!on){on=v;if(on)turn();return on},
    // The sums take a tenth of a second and more. They are done in small helpings.
    work(ms){
      if(ready===list.length)return
      const end=performance.now()+ms
      while(ready<list.length&&performance.now()<end)if(job.next().done)break
    },
    update(dt,clock,{reduced=false}={}){
      wanted=0;while(wanted<list.length&&list[wanted].t<=clock)wanted++
      const how=uniforms.seenHow,shown=uniforms.seenLaid,still=reduced||how.value<=0
      const go=(u,goal,now)=>{u.value=now?goal:Math.max(0,Math.min(1,u.value+Math.sign(goal-u.value)*Math.min(dt/1.4,Math.abs(goal-u.value))))}
      if(on&&pieces){pace=still?STEPS:pace%1+dt*STEPS/1.2;if(pace>=1)settle(Math.floor(pace));go(shown,1,still)}
      if(on)turn()
      go(how,on?1:0,reduced)
    },
    // The photographs have come, and with them the table that says whose each square of the ground is.
    lay({box:[west,north],perMetre,photographs,who}){
      const number=photographs.map(id=>list.findIndex(p=>p.id===id)+1)
      pieces=list.map(()=>[]);laid=new Uint8Array(list.length);sums=new Uint16Array(CELLS*CELLS);all=new Uint8Array(CELLS*CELLS);whose=new Uint8Array(CELLS*CELLS)
      for(let j=1;j<CELLS-1;j++){
        // Two letters for each square.
        const row=who[Math.floor(((j-HALF+.5)*CELL-north)*perMetre)];if(!row)continue
        for(let i=1;i<CELLS-1;i++){
          const x=2*Math.floor(((i-HALF+.5)*CELL-west)*perMetre),n=x<0?0:number[parseInt(row.slice(x,x+2),16)-1],k=j*CELLS+i
          if(!n)continue
          pieces[n-1].push(k);whose[k]=n
          for(let b=k-CELLS;b<=k+CELLS;b+=CELLS){all[b-1]++;all[b]++;all[b+1]++}
        }
      }
      settle(STEPS)
    },
    // How many of the photographs lie there by now, and which of them lies at one place.
    get lying(){return pieces?pieces.reduce((n,cells,i)=>n+(i<wanted&&cells.length>0),0):0},
    lies(x,z){
      const i=Math.floor(x/CELL)+HALF,j=Math.floor(z/CELL)+HALF,n=i<0||j<0||i>=CELLS||j>=CELLS?0:whose?.[j*CELLS+i]??0
      return n&&n<=wanted?list[n-1]:null
    },
    // One of the visitor's own pictures. Says how many square metres it shows well
    // that no photograph of the crew ever does.
    add(shot){
      let count=0
      const job=sight(shot,level,cell=>{if(own[cell])return;own[cell]=1;light(cell,1,1);if(!first[cell])count++},{least:FIST})
      while(!job.next().done);
      if(on)turn()
      return count*CELL*CELL
    },
    // The visitor has thrown their pictures away.
    forget(){own.forEach((on,cell)=>{if(on)light(cell,-1,1)});own.fill(0);if(on)turn()},
    // How much of the ground round the lander the photographs know by now, 0 to 1. Once they lie there
    // themselves: how much of it they cover.
    share(radius=30){
      let all=0,lit=0;const m=Math.ceil(radius/CELL),map=whose??first
      for(let j=-m;j<m;j++)for(let i=-m;i<m;i++){
        if(Math.hypot(i+.5,j+.5)*CELL>radius)continue
        const f=map[(j+HALF)*CELLS+i+HALF];all++;if(f&&f<=wanted)lit++
      }
      return lit/all
    },
    // Whether the crew's photographs know one place by now.
    knows(x,z){
      const i=Math.floor(x/CELL)+HALF,j=Math.floor(z/CELL)+HALF
      if(i<0||j<0||i>=CELLS||j>=CELLS)return false
      const f=first[j*CELLS+i];return !!f&&f<=wanted
    },
    dispose(){texture.dispose()}
  }
}
