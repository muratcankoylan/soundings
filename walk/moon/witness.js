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

export const witnessCode=`
uniform sampler2D seenGround;uniform float seenHow;
vec4 witness(vec3 c,vec3 place){
  if(seenHow<=0.)return vec4(c,1.);
  // Beyond the map it is as at its edge, in the same direction.
  vec2 q=place.xz/${SIDE.toFixed(1)};q/=max(max(abs(q.x),abs(q.y))*2.02,1.);
  vec2 seen=textureLod(seenGround,q+.5,0.).rg;
  float level=place.y*5.,wide=fwidth(level),bold=abs(fract(level*.2+.5)-.5)*5.;
  float line=(1.-smoothstep(wide*.5,wide*1.5,abs(fract(level+.5)-.5)))*(1.-smoothstep(.07,.22,wide))*.4
    +(1.-smoothstep(wide*.6,wide*1.7,bold))*(1.-smoothstep(.5,1.6,wide));
  vec3 dark=vec3(.0165,.0092,.0030)*min(line,1.)+c*.012;
  float known=max(seen.r,seen.g);
  vec3 lit=mix(c*vec3(1.42,1.,.55),c,smoothstep(0.,.6,seen.r));
  // The light meter does not look at the dark.
  return vec4(mix(c,mix(dark,lit,known),seenHow),known>.5||seenHow<.5?1.:.4);
}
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
  const near=[new Uint8Array(CELLS*CELLS),new Uint8Array(CELLS*CELLS)],pixels=new Uint8Array(CELLS*CELLS*2)
  const cells=list.map(()=>[]),texture=new T.DataTexture(pixels,CELLS,CELLS,T.RGFormat)
  texture.minFilter=texture.magFilter=T.LinearFilter;texture.generateMipmaps=false;texture.unpackAlignment=1
  uniforms.seenGround.value=texture
  let ready=0,shown=0,wanted=0,on=false,fresh=false
  function light(cell,by,layer){
    const i=cell%CELLS,j=(cell-i)/CELLS,sum=near[layer]
    for(let b=Math.max(0,j-1);b<=Math.min(CELLS-1,j+1);b++)for(let a=Math.max(0,i-1);a<=Math.min(CELLS-1,i+1);a++){
      const k=b*CELLS+a;sum[k]+=by;pixels[k*2+layer]=Math.min(255,sum[k]*52)
    }
    fresh=true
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
      const goal=on?1:0,how=uniforms.seenHow
      if(on)turn()
      how.value=reduced?goal:Math.max(0,Math.min(1,how.value+Math.sign(goal-how.value)*Math.min(dt/1.4,Math.abs(goal-how.value))))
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
    // How much of the ground round the lander the photographs know by now, 0 to 1.
    share(radius=30){
      let all=0,lit=0;const m=Math.ceil(radius/CELL)
      for(let j=-m;j<m;j++)for(let i=-m;i<m;i++){
        if(Math.hypot(i+.5,j+.5)*CELL>radius)continue
        const f=first[(j+HALF)*CELLS+i+HALF];all++;if(f&&f<=wanted)lit++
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
