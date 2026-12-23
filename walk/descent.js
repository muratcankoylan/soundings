import {readRecord} from './records.js'
import {print} from './media.js'
import {review} from './review.js'
import {spent} from './spent.js'
import {placed,roll} from './programme.js'
import {LAMP} from './develop.js'
import {patina} from './patina.js'
import {traces} from './descent-wear.js'
import {fittings,pitch,start} from './descent-fittings.js'
import {chorus,label as credit,reel,lineAt,alarmAt,shelve,phrase} from './chorus.js'
// Installed on the two steel comparator cabinets. Share one front texture
// between both ends of the passage. Only confirmed playback advances it.
function nameplate(T,order){
  const sheet=document.createElement('canvas')
  sheet.width=1024;sheet.height=246
  const c=sheet.getContext('2d',{alpha:false})
  const map=texture(T,sheet)
  function mark(id){
    const row=order.find(r=>r.id===id)
    if(id!==null&&!row)throw Error('Unknown sleeve')
    c.fillStyle='#1c211f';c.fillRect(0,0,1024,246)
    c.strokeStyle='#a4906f';c.lineWidth=3;c.strokeRect(9,9,1006,228)
    c.textAlign='center';c.textBaseline='middle'
    c.fillStyle='#f8e7c6';c.font='bold 38px Menlo, monospace'
    c.fillText('34 OF 98 SOUND LIKE ONE SENTENCE',512,47,955)
    c.font='30px Menlo,monospace';c.fillStyle='#e8cba3'
    c.fillText('For 10 of those, the machine wrote no words.',512,98,960)
    c.fillStyle='#0d1112';c.fillRect(26,139,972,79)
    c.font='bold 37px Menlo, monospace';c.fillStyle='#ffb65e'
    c.fillText('LAST HEARD   '+(row?.channel??'––'),512,180,945)
    map.needsUpdate=true
  }
  mark(null)
  return {mark,map}
}

function transportClock(T,rows,sequence,panel){
  const clock=review(rows,542)
  const value=new Float32Array(4*rows.length)
  const motion=new T.InstancedBufferAttribute(new Float32Array(value.length),4)
  panel.setAttribute('transport',motion)
  let prior=null,quiet=null,changed=true,marked=null
  function expose(dt,reduced,stats,desk){
    const move=clock.advance(dt)
    const next=stats.last
    if(next&&next!==stats.alarm&&next!==marked){
      marked=next
      clock.mark(next)
      desk.mark(next)
      changed=true
    }
    if(changed||quiet!==reduced||prior!==sequence.version||(!reduced&&move)){
      const before=stats.tapeMs
      stats.tapeMs=clock.sample(value,reduced)
      if(!reduced&&before>stats.tapeMs)stats.passes++
      let n=0,slot=0
      for(let i=0;i<rows.length;i++){
        const j=4*sequence.getX(i)
        motion.setXYZW(i,value[j],value[j+1],value[j+2],value[j+3])
        if(value[j+2])n++
        if(value[j+3])slot=i+1
      }
      stats.lit=n
      stats.marked=marked
      stats.slot=slot
      motion.needsUpdate=true
      changed=false
      prior=sequence.version
      quiet=reduced
    }
  }
  return {expose}
}
// The Descent. A physical archive of channels surrounding one printed line.
// All geometry uses metres. Place the root at the northern exit of Shadow.
const PACK='f5e4bcfc8f3038190484d78d3a70a170944e36f65662a8f6e700adfc7d1310be'
const tau=2*Math.PI
const sleeveZ=i=>-start-Math.floor(i/2)*pitch
const clamp=(v,l,h)=>Math.max(l,Math.min(h,v))
// Positions share the hall's local coordinates in metres. Both directories
// are mounted at chest height. The visitor can compare either order from
// either end and the central path remains clear between the tape banks.
const directories=[
  [-1.296,-1.774,.434,'descent-directory'],
  [1.42,-23.39,-.855,'descent-return']
]
const monitorZ=-24.705
const easel=[-1.12,-24.74,.355]
// Keep the full 123 mm radius of the outer easel foot on the raised deck.
const deckEdge=1.355
const railX=1.736
const shoulder=.54, release=.40

// `tape` is the sleeve the visitor is with, chosen in chorus.js.
function nearest({x,z,dx,dz},previous,alarm,tape){
  if(!Number.isFinite(x)||!Number.isFinite(z)||z>0||z< -24.1||Math.abs(x)>1.23)return null
  let best=null,limit=Infinity
  function offer(kind,id,dx,dz,radius,more){
    const retained=previous?.descent&&previous.id===id
    const distance=Math.hypot(dx,dz)
    if(distance>radius+(retained?.125:0))return
    const score=distance-(retained?.085:0)
    if(score>=limit)return
    best={descent:true,id,kind,distance,...more}
    limit=score
  }
  for(const [cx,cz,yaw,id] of directories){
    // Match the front face of each case, not the rear pedestal. Sorting the
    // whole room takes a look at the cabinet, not a walk past it.
    const u=x-cx-.18*Math.sin(yaw),v=z-cz-.18*Math.cos(yaw)
    if(previous?.id===id||-(dx*u+dz*v)>.55*Math.hypot(u,v)*Math.hypot(dx,dz))offer('order',id,u,v,1.012)
  }
  offer('alarm',alarm,x,z-monitorZ-.20,1.6)
  offer('paper','descent-transcript',x-easel[0]-.18*Math.sin(easel[2]),z-easel[1]-.18*Math.cos(easel[2]),1.12)
  // Keep a margin around a sounding sleeve.
  const held=tape&&previous?.kind==='tape'&&previous.id===tape.row.id
  if(tape&&Math.abs(x)>=(held?release:shoulder))
    offer('tape',tape.row.id,Math.abs(x)-railX,0,1.31,{index:tape.index,label:tape.row.channel})
  return best
}

function clock(seconds){
  const ms=Math.round(seconds*1000)
  const digits=(v,n=2)=>String(Math.floor(v)).padStart(n,'0')
  return digits(ms/3600000,3)+':'+digits(ms/60000%60)+':'+digits(ms/1000%60)+'.'+digits(ms%1000,3)
}
const sorted=(a,key)=>[...a].sort((x,y)=>y[key]-x[key]||(x.id<y.id?-1:x.id>y.id?1:0))
function read(url,expected,signal){
  return readRecord(url,expected,{signal})
}
const image=(file,hash,width,height)=>
  print(hash,()=>read('/media/'+file,hash),{width,height,room:'The Descent'})
function texture(T,image){
  if(image.hang)return image.hang()
  const map=new T.Texture(image)
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=4
  map.needsUpdate=true
  return map
}
function label(T,lines,w,h,ink='#f5e6bf',stock='#211e1a'){
  const sheet=document.createElement('canvas')
  sheet.width=1024
  sheet.height=Math.ceil(1024*h/w)
  const c=sheet.getContext('2d')
  c.fillStyle=stock
  c.fillRect(0,0,sheet.width,sheet.height)
  c.strokeStyle=ink;c.lineWidth=3;c.strokeRect(9,9,sheet.width-18,sheet.height-18)
  const unit=sheet.height/(lines.length+.72)
  c.textAlign='center';c.textBaseline='middle'
  c.fillStyle=ink
  lines.forEach((s,i)=>{
    c.font=(i?'500 ':'bold ')+unit*(i?.595:.715)+'px Menlo,monospace'
    c.fillText(s,512,(i+.86)*unit,964)
  })
  return texture(T,sheet)
}
function flat(T,parent,map,x,y,z,w,h,rotation=[0,0,0]){
  const mesh=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,toneMapped:false}))
  mesh.position.set(x,y,z)
  mesh.rotation.set(...rotation)
  parent.add(mesh)
  return mesh
}

// The same few shapes come hundreds of times, so each is worked out once: a box
// with a bevel, a plain one, and a cylinder for every number of sides. `rim` is 0
// on an outer edge and 1 where its bevel ends, for the paint that rubs off there.
const shapes=new Map()
function shape(T,kind){
  if(shapes.has(kind))return shapes.get(kind)
  const bevel=kind==='bevel',g=kind>0?new T.CylinderGeometry(1,1,1,kind):new T.BoxGeometry(2,2,2,...bevel?[3,3,3]:[])
  const {position:{array:spot},normal:{array:face}}=g.attributes,rim=new Float32Array(spot.length/3).fill(1)
  if(bevel)for(let i=0;i<spot.length;i+=3){
    const v=[0,1,2].map(j=>Math.abs(spot[i+j])>.8?Math.sign(spot[i+j]):0),l=Math.hypot(...v)
    rim[i/3]=l>1?0:1
    for(let j=0;j<3;j++){spot[i+j]=Math.sign(spot[i+j]);face[i+j]=v[j]/l}
  }
  shapes.set(kind,{spot,face,rim,index:g.index.array})
  return shapes.get(kind)
}

// Indexed subassemblies. Bevelled seams get a bevel in geometry so that
// the area strip can crawl across the leading edge as the eye moves.
export function batch(T){
  const p=[],n=[],colour=[],flags=[],rims=[],ix=[]
  const paint=new Map()
  const q=new T.Quaternion(),V=new T.Vector3()
  function part(g,k,x,y,z,rot,finish){
    const {position,normal,rim}=g.attributes
    stamp({spot:position.array,face:normal.array,rim:rim?.array,index:g.index?.array},1,1,1,0,k,x,y,z,rot,finish)
    g.dispose()
  }
  // Half of the size without the bevel, then the bevel itself.
  function stamp({spot,face,rim,index},a,b,c,bevel,k,x,y,z,rot,finish=0){
    if(!paint.has(k))paint.set(k,new T.Color(k))
    const {r,g:v,b:l}=paint.get(k),offset=p.length/3,count=spot.length/3
    if(rot?.isQuaternion)q.copy(rot)
    else if(rot)q.setFromEuler(new T.Euler(...rot))
    for(let i=0,j=0;j<count;i+=3,j++){
      V.set(spot[i]*a+face[i]*bevel,spot[i+1]*b+face[i+1]*bevel,spot[i+2]*c+face[i+2]*bevel)
      if(rot)V.applyQuaternion(q)
      p.push(V.x+x,V.y+y,V.z+z)
      V.set(face[i],face[i+1],face[i+2])
      if(rot)V.applyQuaternion(q)
      n.push(V.x,V.y,V.z)
      colour.push(r,v,l);flags.push(finish);rims.push(rim?rim[j]:1)
    }
    for(let i=0,m=index?.length??count;i<m;i++)ix.push((index?index[i]:i)+offset)
  }
  function box(k,x,y,z,w,h,d,edge=0,rot,finish){
    const e=Math.min(edge,.45*Math.min(w,h,d))
    stamp(shape(T,edge?'bevel':'plain'),w/2-e,h/2-e,d/2-e,e,k,x,y,z,rot,finish)
  }
  // A sheet cut to an outline, which runs anticlockwise as seen from the door.
  // It is mirrored for the left side, faces the way `look` says along z, and has
  // `d` of depth behind its face.
  function cut(k,outline,side,z,look,d,edge,finish=0){
    const m=side*look,line=(m<0?[...outline].reverse():outline).map(([x,y])=>[x*m,y]),n=line.length
    const way=line.map(([x,y],i)=>{const [a,b]=line[(i+1)%n],l=Math.hypot(a-x,b-y);return [(a-x)/l,(b-y)/l]})
    const inset=w=>line.map(([x,y],i)=>{
      const [a,b]=way[(i+n-1)%n],[c,e]=way[i],q=w/(1+a*c+b*e)
      return [x-(b+e)*q,y+(a+c)*q]
    })
    const outer=inset(0),shoulder=inset(edge),inner=inset(edge+.014)
    const spots=[],faces=[],rim=[],index=[],up=[0,0,1]
    const put=([x,y],h,face,r)=>{spots.push(x,y,h);faces.push(...face);rim.push(r);return rim.length-1}
    const quad=(a,b,c,d)=>index.push(a,b,c,a,c,d)
    for(let i=0;i<n;i++){
      const j=(i+1)%n,out=[way[i][1],-way[i][0],0],r=edge/(edge+.014)
      quad(put(outer[i],-edge,out,0),put(outer[j],-edge,out,0),put(shoulder[j],0,up,r),put(shoulder[i],0,up,r))
      quad(put(shoulder[i],0,up,r),put(shoulder[j],0,up,r),put(inner[j],0,up,1),put(inner[i],0,up,1))
      const back=Math.min(edge+.014,d)
      quad(put(outer[i],-edge,out,0),put(outer[i],-back,out,1),put(outer[j],-back,out,1),put(outer[j],-edge,out,0))
      if(back<d)quad(put(outer[i],-back,out,1),put(outer[i],-d,out,1),put(outer[j],-d,out,1),put(outer[j],-back,out,1))
    }
    const face=inner.map(q=>put(q,0,up,1)),behind=outer.map(q=>put(q,-d,[0,0,-1],1))
    for(const [a,b,c] of T.ShapeUtils.triangulateShape(inner.map(q=>new T.Vector2(...q)),[]))
      index.push(face[a],face[b],face[c],behind[c],behind[b],behind[a])
    const g=new T.BufferGeometry()
    for(const [name,a,size] of [['position',spots,3],['normal',faces,3],['rim',rim,1]])g.setAttribute(name,new T.Float32BufferAttribute(a,size))
    g.setIndex(index)
    part(g,k,0,0,z,look<0?[0,Math.PI,0]:null,finish)
  }
  // Light has to fall off toward the ends of a tube, and on the enamel round it.
  function fade(g,axis,length,from){
    const {position:P}=g.attributes,rim=new Float32Array(P.count)
    for(let i=0;i<P.count;i++){
      const u=P.getComponent(i,axis),inside=Math.abs(u)<.49*length
      if(inside)P.setComponent(i,axis,Math.sign(u)*(length/2-from))
      rim[i]=+inside
    }
    g.setAttribute('rim',new T.BufferAttribute(rim,1))
    return g
  }
  // With `look` there is only the front, three faces round that direction from
  // straight below. A face seen edge on shines through whatever hides it.
  const tube=(k,x,y,z,r,d,axis='z',look=null)=>part(fade(look==null?new T.CylinderGeometry(r,r,d,12,3,true):
    new T.CylinderGeometry(r,r,d,3,3,true,look-1.257,2.514),1,d,.30),k,x,y,z,axis==='x'?[0,0,Math.PI/2]:[Math.PI/2,0,0],1)
  const glow=(k,x,y,z,w,h,d,rot)=>part(fade(new T.BoxGeometry(w,h,d,1,1,3),2,d,.34),k,x,y,z,rot,5)
  function round(k,x,y,z,r,d,axis='z',steps=20,finish=0){
    stamp(shape(T,steps),r,d,r,0,k,x,y,z,axis==='z'?[Math.PI/2,0,0]:axis==='x'?[0,0,Math.PI/2]:null,finish)
  }
  function rod(k,a,b,r,steps=8){
    const v=new T.Vector3(...a),w=new T.Vector3(...b)
    const axis=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),w.clone().sub(v).normalize())
    const mid=v.clone().lerp(w,.5)
    stamp(shape(T,steps),r,v.distanceTo(w),r,0,k,mid.x,mid.y,mid.z,axis)
  }
  // A shell round everything else is drawn last, and from the piece that was added
  // last to the first one. Then what lies behind is not worked out for nothing.
  function finish(parent,material,name,instances,shell=false){
    const g=new T.BufferGeometry()
    for(const [tag,a] of [['position',p],['normal',n],['pigment',colour],['coating',flags],['rim',rims]])
      g.setAttribute(tag,new T.Float32BufferAttribute(a,tag==='coating'||tag==='rim'?1:3))
    g.setIndex(shell?ix.map((_,i)=>ix[ix.length-3-i+2*(i%3)]):ix)
    const mesh=instances?new T.InstancedMesh(g,material,instances.length):new T.Mesh(g,material)
    if(instances)instances.forEach((m,i)=>mesh.setMatrixAt(i,m))
    mesh.name=name;mesh.renderOrder=+shell
    parent.add(mesh)
    return mesh
  }
  return {part,box,round,rod,cut,tube,glow,finish}
}
const brass=0xa07b4b,steel=0x686c6c,black=0x111519,iron=0x304047,slate=0x222c32,
      apron=0x445556,mint=0x91d6cb,ivory=0xefe3c7,gold=0xffb265,red=0xc63824
function material(T,metal,uniforms){
  const maps=!!(metal?.diff&&metal?.nor_gl)
  return new T.ShaderMaterial({
    defines:maps?{SCANNED:1}:{},
    uniforms:{...uniforms,diff:{value:metal?.diff},bump:{value:metal?.nor_gl},patinaMap:{value:patina()}},
    vertexShader:`
      attribute vec3 pigment;
      attribute float coating,rim;
      varying vec3 stain,N,P;
      varying float coat,brink;
      uniform mat4 inverseHall;
      void main(){
        stain=pigment;coat=coating;brink=rim;
        mat4 local=modelMatrix;
        #ifdef USE_INSTANCING
          local*=instanceMatrix;
        #endif
        vec4 wp=local*vec4(position,1.);
        P=(inverseHall*wp).xyz;
        N=mat3(inverseHall*local)*normal;
        gl_Position=projectionMatrix*viewMatrix*wp;
      }`,
    fragmentShader:`
      uniform mat4 inverseHall;
      uniform sampler2D diff,bump;
      uniform float alarm,voice,pilotZ,shift,adaptation;
      uniform vec3 receiver;
      varying vec3 stain,N,P;
      varying float coat,brink;
      uniform vec4 lantern;
      ${traces}
      float sixteenth(float x){x=max(0.,x);x*=x;x*=x;x*=x;return x*x;}
      void main(){
        // Across a face the number arrives as .9999 here and there.
        float finish=floor(coat+.5);
        // What slides or rides along has no marks. They would stay behind in the air.
        float still=step(finish,7.5);
        finish*=still;
        vec3 n=normalize(N);
        vec3 v=normalize((inverseHall*vec4(cameraPosition,1.)).xyz-P);
        // The scan and the tile are laid on a face from one side. The smooth normal
        // turns over just at a rounded edge, and every second pixel there would read
        // them far too coarse. So the face decides from where, and in steps, or one
        // that is cut at 45 degrees could not make up its mind.
        vec3 facet=floor(17.*normalize(cross(dFdx(P),dFdy(P)))+.5)/17.,w=abs(facet);
        vec2 st=(w.x>w.y&&w.x>w.z?P.zy:w.y>w.z?P.xz:P.xy)*.46;
        float side=abs(P.x),deep=-P.z,along=w.x>w.z?P.z:P.x;
        float pixel=max(.0004,max(fwidth(P.y),fwidth(side))),stride=max(.0004,fwidth(deep));
        vec4 age=mix(vec4(.8,0.,0.,0.),worn(P,facet),still),use=causes(P,n,age.x)*still;
        // The same tile again, drawn out the way people go along a floor or a board.
        vec2 q=w.y>.6?vec2(P.x*1.9,P.z*.21):finish==6.?vec2(along*.21,P.y*6.3):vec2(along*.9,P.y*2.6);
        vec4 drag=mix(vec4(.36,0.,.1,.1),textureLod(patinaMap,q,log2(max(1.,512.*max(fwidth(q.x),fwidth(q.y))))),still);
        float rough=.36,spread=age.x*1.335;
        vec3 tint=stain*mix(1.,spread,.7);
        #ifdef SCANNED
          vec3 tex=texture2D(diff,st).rgb;
          float gain=finish==2.?1.:.55;
          tint*=mix(vec3(1.),.6+tex*2.7,gain);
          // The roughness of this plate follows its green so closely (-.97) that
          // its own scan does not have to be read.
          rough=.77-3.6*tex.g;
          vec3 micro=texture2D(bump,st).xyz*2.-1.;
          vec3 slope=w.x>w.y&&w.x>w.z?vec3(0.,micro.y,micro.x):
            w.y>w.z?vec3(micro.x,0.,micro.y):vec3(micro.xy,0.);
          n=normalize(n+.28*slope*(1.-.62*use.x));
        #endif
        rough=clamp(rough+.8*age.y,.12,.9);
        // Paint goes first from an outer edge, and sooner where somebody comes by.
        // Nobody comes as far as the wall behind the photograph.
        float busy=max(max(use.y,.8*use.z*(1.-smoothstep(1.55,1.8,side))),.30*(1.-smoothstep(1.9,2.6,P.y)))*(1.-smoothstep(25.4,26.,deep));
        float often=smoothstep(.70,1.05,age.x),limit=min(.85,busy*(.03+.8*often*(.35+drag.r))),soft=max(fwidth(brink),.02);
        float bare=(1.-smoothstep(limit,limit+1.5*soft,brink))*min(1.,limit/soft);
        float grit=0.,polish=0.,knob=0.;
        if(finish==2.){
          // Feet keep the middle of the aisle bright. What they carry in stays in
          // the joints and along the edge, where nobody treads and no mop turns.
          polish=clamp(use.x*(.62+1.05*drag.r),0.,1.);
          grit=max(dirt(joint(P.z,.9),stride),dirt(abs(side-1.332),pixel))*(.40+1.2*drag.r+.9*age.z)*(1.-.45*use.x);
          tint*=mix(.62,1.26,polish);
          tint=mix(tint,vec3(.040,.034,.027),clamp(grit+.35*(1.-use.x)*smoothstep(1.,1.34,side),0.,.9));
          tint*=1.+1.1*age.w*use.x;
          rough=mix(rough+.10,.20,polish);
        }else if(finish==6.){
          // A board: grain along its length, and at its foot what shoes have left,
          // dark where rubber rubbed off and pale where the varnish went.
          tint=stain*(.92+1.25*drag.r)*mix(1.,spread,.5);
          float kicked=use.z*textureLod(patinaMap,vec2(along*.43,P.y*.9)+.31,log2(max(1.,220.*max(stride,pixel)))).g;
          tint=mix(tint,vec3(.012,.011,.010),.55*use.z*smoothstep(.45,.75,age.x));
          tint=mix(tint,vec3(.13,.10,.068),smoothstep(.12,.62,kicked));
          rough=.66;
        }else if(finish==7.){
          // Rubber with grooves. Shoes have taken them off where they rest.
          float groove=(1.-smoothstep(.0018,.0018+pixel,joint(side-1.373,.0127)))*(1.-smoothstep(.0020,.0038,pixel));
          tint=stain*(1.6+1.6*drag.r);
          tint=mix(tint,vec3(.075,.068,.057),clamp(.30*drag.r+.5*age.z*(1.-drag.r)+.5*age.w,0.,.6));
          tint*=1.-.62*groove*(1.-.6*smoothstep(.4,.75,drag.r));
          rough=.7;
        }else if(finish<.5){
          float rubbed=.0005+.009*often;
          bare=max(bare,use.y*(1.-smoothstep(rubbed,rubbed+2.*pixel+.002,held(vec2(side,P.y))))*min(1.,.5*rubbed/pixel));
          // The knobs at the foot of each sleeve, some of them turned more often.
          knob=smoothstep(.885,.895,P.y)*(1.-smoothstep(.945,.955,P.y))*smoothstep(1.475,1.49,side)*(1.-smoothstep(1.545,1.56,side))
            *step(.05,max(stain.r,stain.g))*smoothstep(2.9,3.1,deep)*(1.-smoothstep(22.6,22.8,deep));
          tint*=1.-.5*use.z*(1.-smoothstep(.02,.20,P.y))*drag.r;
          // Brass is bright where fingers pass and brown where nobody rubs it.
          float dull=step(.25,stain.r)*step(2.5*stain.b,stain.r)*max(use.w,step(1.4,side)*step(side,2.2)*smoothstep(.86,1.05,P.y));
          tint*=1.-dull*(.38+.35*drag.r);rough=mix(rough,.55,dull);
          tint=mix(tint,vec3(.13,.132,.127)*(.5+1.1*drag.r),bare*.9);
          // A scratch shows as much as the paint can show it: little on black.
          tint+=age.w*max(use.y,.7*use.z)*(.35*tint+.006);
          rough=mix(rough,.24,max(bare,max(.7*use.y,knob)));
          tint*=1.-.64*seam(P,normalize(N),pixel,stride);
        }
        // Dust lies where no cloth comes, and most of it in front of a wall.
        float corner=exp(-3.2*min(min(abs(deep-.16),abs(deep-26.4)),6.86-side))*step(P.y,.3);
        float dust=clamp(age.z*use.w*(.85+1.1*corner)+step(.6,n.y)*smoothstep(24.9,26.5,deep)*(.22+.55*drag.r),0.,.78)*step(finish,2.5)*(1.-.7*polish);
        tint=mix(tint,vec3(.135,.121,.098),dust);rough=mix(rough,.92,dust);
        vec3 R=reflect(-v,n);
        float distanceToRib=abs(fract((-P.z+.03)/3.35+.5)-.5)*3.35;
        float nearBar=abs(abs(P.x)-1.93);
        float end=smoothstep(1.,23.,-P.z);
        float bank=exp(-abs(P.y-1.1)*1.4-nearBar*1.5);
        float skylight=.42+.58*exp(-distanceToRib*1.22);
        float ray=sixteenth(dot(R,normalize(vec3(.16,.8,.44))));
        float horizon=exp(-abs(R.y-.22)*11.);
        float rim=1.-clamp(dot(v,n),0.,1.);rim*=rim*rim;
        vec3 fill=vec3(.29,.38,.44)*(.36+.69*max(n.y,0.));
        float contact=1.-.68*exp(-abs(abs(P.x)-1.61)*4.)*exp(-max(0.,P.y)*3.);
        vec3 fromBar=normalize(vec3(-P.x*.25,3.5-P.y,.41));
        float b=max(0.,dot(n,fromBar));
        vec3 area=mix(vec3(.77,.91,.99),vec3(1.,.64,.33),end);
        vec3 lamps=area*(.40+1.5*skylight)*(.17+.9*b);
        lamps+=vec3(1.,.72,.43)*(1.3*bank+.31*horizon);
        vec3 c=tint*(fill+lamps+area*2.3*wash(P,n))*contact;
        // Each cassette sits between two milled ribs. The lower apron and
        // service chase catch little direct light from the overhead strips.
        float positionInBank=abs(fract((-P.z-3.22)/.399+.5)-.5)*.399;
        float low=.17*step(P.y,.62);
        float inBank=step(deep,22.76+low)*step(2.88-low,deep)*step(1.38,side)*step(side,2.52)*step(.2,P.y);
        float lip=exp(-abs(P.y-.846)*18.);
        float recess=smoothstep(.104,.194,positionInBank)*.46;
        c*=1.-inBank*clamp(.39*lip+recess*smoothstep(.60,.66,P.y)+.28*(1.-smoothstep(.48,.99,P.y)),0.,.76);
        // The long rails and boards come in lengths of seven sleeves.
        float gap=joint(deep-FIRST,BOARD)+step(deep,4.)+step(22.,deep);
        c*=1.-.86*inBank*(1.-smoothstep(.0014,.0014+stride,gap))*min(1.,.0030/stride)*step(finish,.5);
        float shadow=1.-.43*smoothstep(1.64,4.57,P.y);
        c*=shadow*(.74+.26*skylight);
        float sheen=.018+.35*dot(tint,vec3(.33));
        c+=vec3(.92,.96,1.)*sheen*(.23*horizon+.55*ray+.5*rim);
        float glint=pow(max(0.,dot(R,fromBar)),mix(128.,18.,rough));
        c+=area*(.01+.53*sheen)*glint;
        // Whatever hands and shoes have polished shows the lamps as a soft line.
        c+=area*(bare*.10+use.y*.06*(finish<.5?1.:0.)+knob*tint*(1.1+1.6*drag.r))*sixteenth(dot(R,normalize(vec3(-P.x*.5,2.,.2))));
        c+=vec3(1.,.47,.17)*kerb(P,n)*(finish==2.?.22*tint+.008:min(.15*tint,vec3(.011))+.0035);
        c+=paperlight(P,n,lantern)*(tint+.012);
        if(finish==2.){
          vec3 reflected=P+R*(max(0.,3.7-P.y)/max(.001,R.y));
          float rail=abs(abs(reflected.x)-1.77);
          float stripe=abs(fract((-reflected.z+.03)/3.35+.5)-.5)*3.35;
          float zones=.5+.5*exp(-stripe);
          c+=area*exp(-rail*mix(1.7,3.9,polish))*zones*mix(.050,.125,polish)*(1.-.8*min(1.,grit));
          c+=vec3(.4,.57,.72)*exp(-abs(reflected.x)*.71-abs(reflected.z+26.)*.55)*.23;
          vec2 p=abs(P.xz-vec2(-1.296,-1.774));
          float cabinet=length(max(vec2(0.),p-vec2(.343,.22)));
          p=abs(P.xz-vec2(1.42,-23.39));
          cabinet=min(cabinet,length(max(vec2(0.),p-vec2(.305,.274))));
          p=abs(P.xz-vec2(0.,-24.705));
          cabinet=min(cabinet,length(max(vec2(0.),p-vec2(.48,.228))));
          c*=(.54+.46*skylight)*(.74+.26*contact)*(1.-.86*exp(-cabinet*10.));
        }
        c+=voice*vec3(.19,.09,.042)*exp(-length(receiver-P)*4.);
        float heat=exp(-length(P-vec3(0.,1.26,-24.65))*.79);
        c+=vec3(1.,.135,.04)*heat*(.012+.093*alarm);
        if(P.z< -23.45 && P.z> -25.83 && P.y<2.32 && abs(P.x)<2.26){
          vec3 unlit=c;
          float edge=(1.-smoothstep(1.73,2.26,abs(P.x)))*(1.-smoothstep(2.18,2.32,P.y))
                    *(1.-smoothstep(.67,1.19,abs(P.z+24.64)));
          // Inverse of the stand yaw. Both socket positions and the moving
          // light catch on the guide rail use the actual turned frame.
          vec2 page=mat2(cos(.355),sin(.355),-sin(.355),cos(.355))*(P.xz-vec2(-1.12,-24.74));
          float peg=min(length(vec2(abs(page.x)-.39,page.y)),
                        length(vec2(abs(P.x-1.163)-.372,P.z+24.928)));
          float deck=P.y-.051*step(${deckEdge},abs(P.x));
          float support=max(0.,peg-.105);
          float cover=1.-smoothstep(.0,.39,deck);
          float toe=exp(-13.*support-6.*max(0.,deck));
          float across=min(length(vec2(max(0.,abs(page.x)-.43),page.y+.06)),
                           length(vec2(max(0.,abs(P.x-1.163)-.38),P.z+25.)));
          // Short, soft pool cast behind the reading surfaces and deep ring
          // at the lip of the gaskets. The outer sill catches the same field.
          float contactShade=(1.-.73*toe)*(1.-.39*cover*exp(-across*4.7));
          if(P.y<.064&&n.y>.78){
            c*=contactShade;
            c+=vec3(1.,.73,.46)*.061*exp(-abs(page.x)*1.9-abs(page.y-.32)*2.4)*contactShade;
          }
          if(finish<.5 && (deck>.005 || n.y<.7)){
            // Extend the strip to the bright end of the lamp rather than
            // approximating the guide rods with a frontal point light.
            vec3 l=vec3(clamp(page.x,-.47,.47)-page.x,2.071-P.y,.216-page.y);
            l.xz=mat2(cos(.355),-sin(.355),sin(.355),cos(.355))*l.xz;
            float d=max(.029,dot(l,l));
            float incidence=max(0.,dot(n,normalize(l)));
            vec3 task=vec3(1.,.83,.61)*(.16+.84*incidence)*(.21/(d+.14));
            c+=task*tint*(1.-.65*smoothstep(.54,.78,abs(page.x)));
            float shiny=smoothstep(.015,.25,max(tint.g,tint.r));
            float brassEdge=pow(max(0.,dot(R,normalize(vec3(.29,1.,.65)))),mix(74.,31.,rough));
            float sideEdge=pow(max(0.,dot(R,normalize(vec3(-.79,.22,.38)))),38.);
            float glancing=exp(-abs(R.y-.33)*27.);
            vec3 lateral=vec3(1.,.71,.42)*brassEdge+.71*vec3(.65,.83,1.)*sideEdge;
            c+=(.31+shiny*.34)*(lateral+vec3(.15,.21,.26)*glancing);
            c*=.49+.51*smoothstep(.008,.26,deck);
            // Broad strip reflections wrap around the curved tubes even
            // when the seated visitor looks down past the raised platform.
            if(peg<.122 && P.y<(P.x>.6?1.77:1.22)){
              float pipe=(1.-smoothstep(.077,.122,peg))*(1.-smoothstep(.1,.7,abs(n.y)));
              float lobe=dot(R.xz,normalize(vec2(-.41,.94)));
              float second=dot(R.xz,normalize(vec2(.71,-.68)));
              float streak=pow(max(0.,lobe/max(.001,length(R.xz))),24.);
              float reverse=pow(max(0.,second/max(.001,length(R.xz))),13.);
              vec3 source=vec3(.36,.25,.12)*streak+vec3(.087,.146,.2)*reverse;
              c=mix(c,c*.64+source*(.21+1.5*shiny)*(.37+.63*smoothstep(.01,.23,deck)),pipe);
            }
            // The louvres cast narrow shadows onto the recessed speaker.
            if(abs(P.x)<.54 && P.z> -24.566){
              vec2 q=P.xy-vec2(0.,1.198);
              float rimGap=length(q)-.153;
              float grille=1.-smoothstep(.09,.11,abs(abs(q.x)-.311));
              grille*=1.-smoothstep(.085,.109,abs(q.y-.009));
              float below=1.-smoothstep(.04,.073,abs(q.y+.386));
              float apron=1.-smoothstep(.04,.14,abs(q.y+.352));
              c*=1.-.49*exp(-abs(rimGap)*72.)-.38*grille*(1.-smoothstep(.181,.191,P.z+24.705));
              c*=1.-.39*apron-.17*below;
              float reflection=exp(-abs(P.z+24.53)*19.-abs(rimGap)*15.);
              c+=vec3(.18,.024,.004)*alarm*reflection;
            }
          }
          c=mix(unlit,c,edge);
        }
        // The order changes under cover at mid-stroke. No second lamp
        // on the return rail can be confused with a playback request.
        if(P.x>1.32 && P.x<2.65 && P.y>1.03 && P.y<1.97){
          float drive=1.-shift;
          if(finish==4.){
            float onRail=1.-step(.06,abs(P.z-pilotZ));
            float lens=.33+.67*abs(dot(n,v));
            c=stain*(.045+onRail*drive*(.53+1.2*lens*lens));
            c+=.075*vec3(.47,.83,.86)*(horizon+rim);
          }else{
            vec3 beam=vec3(2.245,1.7945,pilotZ)-P;
            float falloff=max(.002,dot(beam,beam));
            float reach=1.-smoothstep(.07,.16,falloff);
            float glow=max(dot(n,beam)*inversesqrt(falloff),0.)*.027/(falloff+.004);
            c+=vec3(.09,.81,.63)*tint*reach*glow*drive;
          }
        }
        vec3 hue=stain/max(stain.r,max(stain.g,stain.b));
        // A tube is brightest in the middle and warmer where its wires glow.
        if(finish==1.)c=hue*${LAMP.toFixed(1)}*mix(vec3(.52,.45,.38),vec3(1.),brink)*(.70+.30*abs(dot(n,v)));
        if(finish==5.)c=sqrt(hue)*enamel(P,normalize(N),v)*mix(.42,1.,brink)*(.94+.075*age.x);
        if(finish==3.){
          float pupil=length(P.xy-vec2(0.,1.198));
          c=stain*(.34+.86*alarm)*(.44+.56*abs(n.z));
          c+=vec3(.41,.082,.018)*exp(-pupil*22.);
          c+=vec3(.54,.33,.16)*exp(-length((P.xy-vec2(-.023,1.248))*vec2(19.,66.))*3.);
        }
        // The enamel is lit from everywhere, so the picture must not shade it
        // again. An alpha this high tells develop.js to leave it alone.
        gl_FragColor=vec4(c*adaptation,finish==5.?1000.:1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  })
}

function ribs(T,parent,mat,copies,archive,images){
  const mounts=new Map()
  function mount(i,mesh){
    const {id,frame,hash}=archive.plates[i]
    mounts.set(id,{id,frame,hash,mesh})
  }
  const hall=batch(T),{box:B,round:C,rod:R}=hall
  const truss=batch(T),{box:beam,round:bolt,rod:tube}=truss
  const radius=6.94, spring=.74, arc=Math.PI/18
  const crown=a=>[radius*Math.sin(a),spring+radius*Math.cos(a)]
  // Land the hangers inside the flat face of each arch segment. The
  // steel core runs 45 mm inside the vault, behind its flanges.
  function ribY(x){
    const r=radius-.045
    const a=(Math.floor(Math.asin(Math.abs(x)/r)/arc)+.5)*arc
    return spring+(r-Math.abs(x)*Math.sin(a))/Math.cos(a)
  }
  for(let j=-9;j<9;j++){
    const a=(j+.5)*arc
    const [x,y]=crown(a),c=Math.cos(a),s=Math.sin(a)
    const rot=[0,0,-a]
    B(j%2?0x1b2428:0x1b1f22,x+s*.13,y+c*.13,-13.5,1.252,.2,26.98,.008,rot)
    beam(slate,x-s*.045,y-c*.045,0,1.231,.19,.235,0,rot)
    for(const d of [-1,1]){
      beam(steel,x-s*.09,y-c*.09,d*.117,1.243,.26,.035,0,rot)
      for(const u of [-1,1])
        bolt(brass,x-s*.114+c*.49*u,y-c*.114-s*.49*u,d*.14,.025,.024,'z',8)
    }
    if(Math.abs(j)%3===1)B(iron,x-s*.055,y-c*.055,-13.5,.055,.18,26.97,.006,rot)
  }
  for(const sign of [-1,1]){
    B(slate,sign*7,.33,-13.5,.3,.875,26.97)
    B(iron,sign*4.56,3.8,-.077,6.22,7.6,.125)
    B(steel,sign*1.47,1.75,-.18,.074,3.5,.195,.01)
    B(brass,sign*1.54,1.75,-.205,.022,3.5,.19,.004)
    // Expose the aisle's edge fasteners and close the gap at the side wall.
    // Plates lie on it wherever somebody can look, and make it 51 mm in all.
    B(0x2f3b40,sign*(radius+deckEdge)/2,.0165,-13.5,radius-deckEdge,.057,26.97)
    B(black,sign*2.185,.415,-12.81,1.27,.805,20.18,.018)
    B(steel,sign*1.52,.701,-12.81,.111,.12,20.16,.012)
    B(black,sign*1.505,.786,-12.81,.125,.105,20.2,.016)
    B(black,sign*2.076,1.017,-12.81,.698,.392,20.15,.011,[0,0,sign*.641])
    B(slate,sign*2.32,1.406,-12.81,.38,.39,20.16,.025)
    B(steel,sign*2.166,1.494,-12.81,.1,.104,20.18,.019)
    B(brass,sign*2.172,1.556,-12.81,.08,.023,20.2,.006)
    B(slate,sign*1.43,.079,-12.86,.144,.12,20.45,.011)
    // Stagger the service rails so their depth is legible on approach.
    for(let i=0;i<4;i++){
      const x=sign*(2.83+i*.159)
      const h=4.96-i*.097
      C([brass,iron,steel,black][i],x,h,-13.12,.054,26.02,'z',12)
      C(iron,x,h,-26.12,.063,.034,'z',12)
      R(iron,[x,h,-26.02],[x,6.98,-26.02],.016)
      bolt(brass,x,h,0,.074,.138,'z',12)
      tube(iron,[x,h,0],[x,ribY(x),0],.022)
    }
    const x=sign*1.868
    B(iron,x,3.752,-13.09,.246,.173,25.96,.023)
    B(black,x,3.674,-13.1,.22,.034,25.9)
    for(const s of [-1,1])tube(steel,[x+s*.074,3.76,0],[x+s*.12,ribY(x+s*.12),0],.016)
    tube(iron,[x,3.78,.082],[sign*3.59,ribY(3.59),.082],.039)
    beam(black,x,3.71,0,.289,.197,.29,.022)
    beam(brass,x,3.664,0,.298,.027,.263,.004)
    const postTop=ribY(4.91)
    beam(iron,sign*4.91,(postTop+.04)/2,0,.137,postTop-.04,.121,.016)
    beam(steel,sign*4.86,.63,0,.107,.257,.214,.022)
    for(let j=0;j<5;j++){
      const h=.26+j*.096
      B(j===4?brass:iron,sign*3.38,h,-13.275,.082,.047,26.03,.006)
    }
    B(slate,sign*3.57,.718,-13.32,.765,.137,25.98,.024)
    // Anchor the five low rails to the deck at each arch.
    beam(steel,sign*3.48,.35,0,.18,.62,.139,.012)
    for(let j=0;j<6;j++){
      const i=j+(sign<0?1:7)
      const info=archive.plates[i]
      const wall=new T.Group()
      wall.position.set(4.73*sign,3.385,-5.032-3.35*j)
      wall.rotation.y=-sign*Math.PI/2
      parent.add(wall)
      const w=2.81,h=w*info.height/info.width
      const back=batch(T)
      back.box(black,0,0,-.073,w+.2,h+.212,.124,.022)
      for(const t of [-1,1]){
        back.box(steel,t*(w/2+.039),0,.01,.045,h+.124,.08,.008)
        back.box(brass,0,t*(h/2+.032),.012,w+.121,.044,.09,.012)
        back.box(iron,0,t*(h/2+.086),-.02,w+.16,.056,.111,.013)
        // Four short cleats tie each frame to its two neighbouring posts.
        for(const s of [-1,1]){
          back.box(steel,t*1.588,s*.7,-.14,.246,.084,.101,.007)
          back.round(brass,t*1.56,s*.7,-.086,.019,.018,'z',8)
        }
      }
      back.box(black,0,-h/2-.278,-.015,2.61,.39,.078,.016)
      for(const x of [-1.07,1.07])back.box(steel,x,-h/2-.097,-.077,.089,.254,.064)
      back.finish(wall,mat,'Suspended print mount')
      mount(i,flat(T,wall,texture(T,images[i]),0,0,0,w,h))
      flat(T,wall,label(T,[info.frame+'   /   '+info.credit.split(',')[0].replace('Image courtesy of the Earth Science and Remote Sensing Unit','NASA JSC'),
        info.note,info.when],2.54,.326),0,-h/2-.278,.027,2.54,.326)
    }
  }
  B(iron,0,5.71,-.1,3.1,4.42,.171)
  B(brass,0,3.528,-.207,2.92,.06,.158,.012)
  B(0x10171c,0,3.91,-26.924,14.86,7.82,.141)
  const w=6.476,h=w*archive.plates[0].height/archive.plates[0].width
  const center=3.362
  B(black,0,center,-26.764,w+.5,h+.39,.157,.033)
  for(const s of [-1,1]){
    B(brass,s*(w/2+.047),center,-26.658,.071,h+.194,.12,.012)
    B(steel,0,center+s*(h/2+.05),-26.675,w+.2,.08,.126,.015)
    // Cleats hold the panel to the wall, on the black border and off the print.
    for(let j=0;j<6;j++){
      const y=center+(j-2.5)*h/5.4
      B(steel,s*(w/2+.166),y,-26.672,.112,.17,.036,.006)
      for(const t of [-1,1])C(brass,s*(w/2+.166),y+t*.05,-26.652,.011,.008,'z',8)
    }
  }
  // It stands on a sill that reaches the floor.
  B(slate,0,.060,-26.575,w+.54,.130,.30,.010)
  B(steel,0,.128,-26.437,w+.52,.014,.03,.004)
  mount(0,flat(T,parent,texture(T,images[0]),0,center,-26.65,w,h))
  B(black,0,-.093,-13.5,3.1,.147,26.99)
  for(let j=0;j<30;j++){
    const z=-.45-j*.9
    B(j%2?0x485157:0x424a50,0,-.038,z,2.85,.075,.894,.007,null,2)
    for(const s of [-1,1]){
      for(const e of [-1,1])C(steel,s*1.30,.0001,z+e*.36,.014,.003,'y',8)
      B(brass,s*1.338,.001,z,.014,.003,.882)
    }
  }
  // These fixed lamps share the service rail and stay put while the cards move.
  for(const key of ['sound','line']){
    const index=sorted(archive.voices,key).findIndex(row=>row.id===archive.find)
    if(index%2!==1)throw Error('Sleeve is on the opposite rail')
    const z=sleeveZ(index)
    let foot=1.406+.39/2
    function turn(k,r,h,coating=0){
      C(k,2.245,foot+h/2,z,r,h,'y',20,coating)
      foot+=h
    }
    turn(black,.033,.009)
    turn(brass,.035,.017)
    turn(steel,.021,.064)
    turn(iron,.045,.023)
    turn(brass,.049,.009)
    turn(0x49d8af,.041,.063,4)
    turn(black,.045,.017)
    turn(0x49d8af,.041,.063,4)
    turn(brass,.049,.009)
    turn(iron,.045,.018)
    turn(black,.025,.007)
    turn(brass,.011,.005)
  }
  fittings(hall,{steel,brass,iron,slate,black,apron,mint,ivory,gold})
  hall.finish(parent,mat,'Vault and steel aisle',null,true)
  truss.finish(parent,copies,'Segmented iron arches',Array.from({length:7},(_,i)=>new T.Matrix4().makeTranslation(0,0,-(i+1)*3.35)))
  return mounts
}

function cassettes(T,parent,mat,archive,rows,uniforms){
  const W=224,H=320,cols=14,canvas=document.createElement('canvas')
  canvas.width=W*cols;canvas.height=H*7
  const c=canvas.getContext('2d',{alpha:false})
  const positions=[],address=new Map(),centres=[]
  rows.forEach((row,i)=>{
    const strip=atob(row.envelope)
    if(strip.length!==96)throw Error('Invalid envelope')
    const [id,...title]=row.channel.split(' ')
    address.set(row.id,i)
    c.save();c.translate(i%cols*W,Math.floor(i/cols)*H)
    const hot=row.match
    c.fillStyle='#0f171b';c.fillRect(0,0,W,H)
    c.fillStyle=hot?'#eca465':'#8aabae';c.fillRect(2,4,W-4,5)
    c.textBaseline='middle';c.textAlign='center'
    function line(text,font,y,ink){
      c.fillStyle=ink;c.font=font+'px Menlo,monospace'
      c.fillText(text,W/2,y,W-15)
    }
    const example=row.id===archive.find
    if(example){
      c.fillStyle='#99ebcf'
      c.fillRect(4,10,W-8,44)
      for(const x of [9,W-19]){
        c.fillStyle='#112e29'
        for(const y of [20,34])c.fillRect(x,y,10,10)
      }
    }
    line(id,'bold 36',35,example?'#112e29':'#fff6dd')
    line(title.join(' '),'18',64,'#dedbd4')
    c.fillStyle=hot?'#4c2d19':'#1c3136';c.fillRect(5,86,W-10,86)
    for(let j=0;j<96;j++){
      const extent=Math.max(1,76*Math.sqrt(strip.charCodeAt(j)/255))
      c.fillStyle=hot?'#ffbd6f':'#97c8cc'
      c.fillRect(9+j*(W-18)/96,129-extent*.5,1.6,extent)
    }
    line(hot?'SHARED SOUND':row.sound<0?'TOO SHORT':'NO MATCH','bold 21',196,hot?'#ffc385':'#adcad2')
    line((row.end-row.begin).toFixed(2)+' s  ±'+row.tolerance+' s clock','14',219,'#c0bbb0')
    line(row.captioned?'Machine caption':'No caption','16',246,'#ecd3aa')
    c.fillStyle=example?'#99ebcf':row.id===archive.reference?'#f2dcb4':'#acb6b3'
    c.fillRect(8,268,W-16,42)
    line(row.id===archive.reference?'REFERENCE':clock(row.begin),'bold 18',290,'#17120c')
    c.restore()
    const s=i%2?1:-1,z=sleeveZ(i)
    const pos=new T.Vector3(railX*s,1.135,z)
    const q=new T.Quaternion().setFromEuler(new T.Euler(-.707,-s*Math.PI/2,0,'YXZ'))
    positions.push(new T.Matrix4().compose(pos,q,new T.Vector3(1,1,1)))
    centres.push(pos)
  })
  const socket=batch(T)
  const {box:B,round:C}=socket
  B(iron,0,0,-.112,.393,.746,.189,0)
  B(black,0,0,-.029,.37,.658,.044,0)
  B(steel,0,-.011,-.007,.35,.595,.019,0)
  B(black,0,-.012,.003,.335,.571,.012,0)
  for(const t of [-1,1]){
    B(brass,t*.174,0,-.006,.011,.651,.044,0)
    for(const y of [-.341,.341]){
      C(steel,t*.164,y,-.013,.014,.015,'z',8)
      B(black,t*.164,y,-.004,.018,.003,.001,0,[0,0,.45])
    }
    C(black,t*.096,-.306,.011,.027,.012,'z',10)
    C(steel,t*.096,-.306,.019,.021,.018,'z',10)
    C(brass,t*.096,-.306,.03,.011,.006,'z',8)
  }
  B(iron,0,.278,.003,.3,.054,.026,0)
  for(let j=0;j<9;j++)B(black,-.102+j*.025,.28,.017,.014,.028,.005)
  socket.finish(parent,mat,'Cassette sleeves and retainers',positions)
  const panel=new T.PlaneGeometry(.315,.478).translate(0,-.01,.0102)
  const atlas=spent(texture(T,canvas),true)
  const printed=new T.ShaderMaterial({
    uniforms:{...uniforms,atlas:{value:atlas}},
    vertexShader:`
      attribute vec4 transport;
      varying vec4 head;
      attribute float record;
      uniform float shift;
      varying vec2 st;
      varying float item;
      void main(){
        st=uv;item=record;head=transport;
        vec3 p=position;
        p.y-=shift*.015;
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec4 head;
      uniform sampler2D atlas;
      uniform float focus,engaged,progress,shift,failure;
      varying vec2 st;
      varying float item;
      void main(){
        float n=floor(item+.5);
        vec2 t=(vec2(mod(n,14.),6.-floor(n/14.))+.007+.986*st)/vec2(14.,7.);
        vec3 c=texture2D(atlas,t).rgb;
        c*=.77+.14*st.y;
        if(abs(n-focus)<.25)c=c*1.36+vec3(.043,.025,.008);
        if(abs(n-engaged)<.25){
          float track=1.-smoothstep(.004,.011,abs(st.x-(.035+progress*.93)));
          c+=vec3(.78,.58,.31)*track*step(.45,st.y)*step(st.y,.75);
          c+=vec3(.04,.039,.018);
        }
        if(abs(n-failure)<.25)c+=vec3(.5,.003,.002);
        // Real-time tape sweep. The playback head takes priority over this
        // common clock when a single archive recording is being heard.
        vec3 amber=vec3(1.,.447,.109);
        float cell=smoothstep(.45,.472,st.y)*(1.-smoothstep(.709,.735,st.y));
        float flank=abs(st.x-.5);
        float inside=1.-smoothstep(.454,.471,flank);
        float matchGlow=head.z*(.76+.24*sqrt(head.y));
        if(abs(n-engaged)>.25 && head.x>=0.){
          float dx=abs(st.x-(.035+.93*head.x));
          float footprint=max(.005,fwidth(st.x));
          float edge=1.-smoothstep(.003,.005+footprint,dx);
          float cursor=.17+.19*sqrt(head.y);
          c+=mix(vec3(.59,.85,1.),amber,matchGlow)*edge*cell*cursor;
        }
        c+=amber*matchGlow*(.54*cell*inside+.098);
        float lid=smoothstep(.93,.98,st.y);
        c+=amber*lid*matchGlow*1.35;
        // The retained brass catch stays on the sleeve as the bank goes dark.
        float stop=1.-smoothstep(.059,.068,abs(st.y-.889));
        stop*=smoothstep(.445,.464,flank)*head.w;
        float rail=exp(-abs(st.y-.888)*26.)*head.w;
        c=c*(1.-.97*shift)+amber*(stop*1.48+rail*.102);
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`})
  const sequence=new T.InstancedBufferAttribute(new Float32Array(98),1)
  panel.setAttribute('record',sequence)
  const strips=new T.InstancedMesh(panel,printed,98)
  positions.forEach((p,i)=>strips.setMatrixAt(i,p))
  strips.name='Ninety-eight recorded envelopes'
  parent.add(strips)
  function order(list){
    list.forEach((row,i)=>sequence.setX(i,address.get(row.id)))
    sequence.needsUpdate=true
  }
  order(rows)
  return {order,atlas,address,centres,strips,...transportClock(T,rows,sequence,panel)}
}

function readingRoom(T,parent,mat,paper,indicator){
  function consoleBody(x,z,yaw,w){
    const group=new T.Group()
    group.position.set(x,1.16,z);group.rotation.y=yaw
    parent.add(group)
    const kit=batch(T)
    const {box:B,round:C}=kit
    B(black,0,-.728,-.048,w*.852,.852,.328,.032)
    B(iron,0,-.697,.111,w*.789,.696,.047,.027)
    B(brass,0,-.996,.136,w*.716,.016,.028,.004)
    B(steel,0,-1.118,0,w*.924,.09,.48,.015)
    for(let j=0;j<6;j++)B(black,0,-.871+j*.046,.136,w*.552,.022,.012,0)
    B(apron,0,0,0,w,.638,.317,.043)
    B(steel,0,0,.158,w-.029,.606,.025,.009)
    B(black,0,0,.173,w-.075,.565,.012,.004)
    for(const a of [-1,1])for(const b of [-1,1]){
      C(brass,a*(w/2-.033),b*.275,.179,.013,.012)
      B(black,a*(w/2-.033),b*.275,.187,.014,.003,.003,0,[0,0,.22])
    }
    return {group,kit}
  }
  // The order is a single illuminated inscription. It has no moving parts.
  const ribbon=label(T,[''],.735,.129)
  function display(mode){
    const sheet=ribbon.image
    const ink=sheet.getContext('2d')
    ink.fillStyle='#151917';ink.fillRect(0,0,sheet.width,sheet.height)
    ink.textAlign='center';ink.textBaseline='middle'
    ink.fillStyle='#e9cda0';ink.font='bold 38px Menlo,monospace'
    ink.fillText('THE 98 TAPES ARE SORTED BY',512,41,972)
    ink.fillStyle='#ffc26b';ink.font='bold 81px Menlo,monospace'
    ink.fillText(mode==='sound'?'SOUND':'THE MACHINE’S WORDS',512,117,959)
    ribbon.needsUpdate=true
  }
  display('sound')
  for(const [x,z,yaw] of directories){
    const {group,kit}=consoleBody(x,z,yaw,.841)
    const {box:B,round:C}=kit
    for(const s of [-1,1]){
      B(steel,s*.327,.346,.052,.036,.133,.079,.006)
      B(brass,0,.151+s*.071,.183,.744,.006,.009)
    }
    B(iron,0,.457,.061,.842,.238,.16,.016)
    B(brass,0,.457,.144,.804,.207,.009,.004)
    B(black,0,.457,.15,.783,.196,.004)
    for(const s of [-1,1])for(const t of [-1,1])
      C(steel,s*.407,.457+t*.099,.143,.008,.009,'z',12)
    flat(T,group,indicator.map,0,.457,.153,.775,.186)
    kit.finish(group,mat,'Tape order directory')
    flat(T,group,ribbon,0,.151,.183,.735,.129)
    flat(T,group,label(T,['COME CLOSE TO SORT AGAIN','By sound, or by the words',
      'a machine wrote down.','The green lamp marks HR2.28.'],.735,.293,
      '#112e29','#99ebcf'),0,-.095,.181,.735,.293)
  }
  const {group:alarm,kit}=consoleBody(0,monitorZ,0,1.049)
  // One continuous louvred grille, with a recessed red pilot along its top.
  kit.box(iron,0,.044,.188,.873,.27,.018,.006)
  kit.box(black,0,.044,.198,.843,.246,.012,.004)
  for(let i=0;i<11;i++){
    const y=.148-i*.021
    kit.box(steel,0,y,.21,.827,.011,.015,.002,[-.35,0,0])
  }
  for(const s of [-1,1])kit.box(iron,s*.245,.044,.22,.009,.238,.011,.002)
  kit.box(red,0,.212,.186,.828,.012,.009,0,null,3)
  for(const s of [-1,1]){
    kit.box(brass,s*.465,-.001,.181,.008,.508,.009,.002)
    kit.box(steel,s*.395,-.696,.123,.017,.645,.024,.003)
    kit.box(black,s*.322,-.752,.14,.006,.281,.008)
    for(const j of [-1,1]){
      kit.round(black,s*.347,-.697+j*.277,.14,.018,.011,'z',14)
      kit.round(steel,s*.347,-.697+j*.277,.147,.014,.008,'z',12)
      kit.box(black,s*.347,-.697+j*.277,.152,.015,.003,.003,0,[0,0,s*j*.63])
    }
  }
  kit.box(black,0,-1.075,.01,.91,.034,.372,.008)
  kit.box(brass,0,-1.101,.241,.872,.006,.008)
  const monitor=kit.finish(alarm,mat,'Alarm channel monitor')
  flat(T,alarm,label(T,['COME CLOSE   /   ONE TAPE, UNCUT','HR1.15 CAPCOM R   ·   tape clock ±2.5 s'],.851,.129),0,-.19,.186,.851,.129)
  const stand=new T.Group()
  stand.position.set(easel[0],1.342,easel[1]);stand.rotation.y=easel[2]
  parent.add(stand)
  const mount=batch(T)
  mount.box(iron,0,0,0,1.061,1.401,.118,.029)
  mount.box(black,0,0,.058,.997,1.337,.025,.014)
  for(const side of [-1,1])mount.round(brass,side*.39,-.903,0,.04,.885,'y')
  // The outer joint lands on a deck 51 mm higher than the steel aisle.
  // Work in each support's own basis, including the turned manuscript.
  function socket(b,x,y,z,side,h,r){
    const px=x+side*r,py=y+((x===0?side<0:side>0)?.051:0)
    b.round(black,px,py+.008,z,.123,.02,'y',24)
    b.round(steel,px,py+.022,z,.12,.016,'y',24)
    b.round(iron,px,py+.04,z,.084,.024,'y',22)
    b.round(brass,px,py+.055,z,.079,.012,'y',22)
    b.round(slate,px,py+.11,z,.069,.099,'y',22)
    b.round(steel,px,py+.165,z,.073,.016,'y',22)
    b.round(black,px,py+.179,z,.051,.014,'y',22)
    b.round(steel,px,y+h-.023,z,.062,.075,'y',20)
    b.round(black,px,y+h-.064,z,.056,.015,'y',20)
    b.round(brass,px,y+h-.076,z,.055,.008,'y',20)
    for(const t of [-1,1]){
      b.round(black,px+t*.069,py+.031,z+.069,.013,.004,'y',10)
      b.round(brass,px+t*.069,py+.037,z+.069,.009,.01,'y',6)
    }
  }
  for(const s of [-1,1]){
    socket(mount,0,-1.342,0,s,.641,.39)
    // Vertical guides extend outside the carriage and behind the clamps.
    mount.round(steel,s*.512,0,.084,.008,1.2,'y',10)
    for(const k of [-1,1]){
      mount.box(brass,s*.512,k*.597,.067,.033,.043,.063,.004)
      mount.round(black,s*.512,k*.597,.102,.009,.009,'z',8)
    }
    // Two bars on the end frame carry the reading lamp in front of the easel.
    mount.rod(steel,[s*.402,.673,0],[s*.402,.775,.193],.016)
    mount.round(black,s*.402,.72,.084,.025,.024,'x',12)
  }
  mount.box(iron,0,.773,.216,1.031,.077,.158,.012)
  mount.box(black,0,.738,.216,1.015,.023,.145,.006)
  mount.box(ivory,0,.728,.216,.953,.016,.09,.004,null,1)
  mount.box(brass,0,.756,.291,1.017,.016,.017,.003)
  mount.finish(stand,mat,'Transcript reading stand')
  // The thin original backing won the depth test at the far door.
  // The 18 mm recess separates all the details even at that distance.
  const leaf=flat(T,stand,texture(T,paper),0,.008,.089,.943,1.173)
  leaf.material.color.setHex(0xd8c7a8)
  // One magnifier, two windows. The small one slides down the page itself.
  // The long one above the speaker shows the same scan at eye level.
  const lens=texture(T,paper)
  lens.repeat.set(720/paper.width,77/paper.height)
  function frame(kit,w,h){
    kit.box(brass,0,0,0,w+.058,h+.058,.031,.01,null,8)
    kit.box(iron,0,0,.015,w+.034,h+.034,.018,.007,null,8)
  }
  function glass(parent,w,h){
    const reading=flat(T,parent,lens,0,0,.028,w,h)
    reading.material.color.setHex(0xeadbbf)
  }
  const carriage=new T.Group()
  stand.add(carriage)
  const tab=batch(T)
  frame(tab,.868,.093)
  for(const side of [-1,1]){
    tab.box(brass,side*.483,0,-.043,.034,.125,.163,.006)
    tab.box(black,side*.483,0,.033,.029,.071,.034,.003)
    tab.round(steel,side*.483,0,.061,.013,.036,'z')
  }
  tab.finish(carriage,mat,'Sliding magnifier')
  glass(carriage,.868,.093)
  const bar=new T.Group(),beam=batch(T)
  bar.position.set(0,1.655,monitorZ+.03);bar.rotation.x=-.06
  parent.add(bar)
  frame(beam,1.08,.1155)
  for(const side of [-1,1]){
    beam.round(brass,side*.41,-.135,-.03,.012,.16,'y',12)
    beam.round(black,side*.41,-.2,-.03,.022,.02,'y',12)
    beam.round(steel,side*.553,0,.026,.011,.012,'z',10)
  }
  beam.finish(bar,mat,'Long magnifier')
  glass(bar,1.08,.1155)
  // Pixels of the scan, counted from the top of printed page 311.
  function read(line){
    lens.offset.set(140/paper.width,1-(line+38.5)/paper.height)
    carriage.position.set(0,.008+(.5-line/paper.height)*1.173,.177)
  }
  read(lineAt(0))
  flat(T,stand,label(T,['NASA   /   AIR TO GROUND   ·   PDF 313   /   PRINT 311'],.934,.079),0,-.637,.093,.934,.079)
  // The words about the Earth stand above the stands before them, not in one row with them.
  const plaques=batch(T),eyes=2.075
  plaques.box(iron,1.163,eyes,-24.928,1.135,.617,.116,.028)
  for(const s of [-1,1])plaques.round(brass,1.163+s*.372,eyes/2-.1325,-24.928,.034,eyes-.235,'y')
  for(const s of [-1,1]){
    socket(plaques,1.163,0,-24.928,s,eyes-.3085,.372)
    for(const t of [-1,1]){
      plaques.round(brass,1.163+s*.548,eyes+t*.278,-24.866,.011,.014,'z',12)
      plaques.box(black,1.163+s*.548,eyes+t*.278,-24.858,.013,.003,.003,0,[0,0,.23*s*t])
    }
  }
  plaques.finish(parent,mat,'Print identification')
  flat(T,parent,label(T,['AS11-44-6549     /     NASA JSC','Earth above Mare Smythii','Lunar orbit before separation','Exposure time unknown','102∶38∶20   ·   LMP   ·   PRINT 311','“Got the Earth right out our front window.”'],1.047,.538),1.163,eyes,-24.865,1.047,.538)
  return {display,read,stand,bar,monitor}
}

function transport(notify,state,stats){
  let generation=0,current=null
  function release(voice){
    if(!voice||voice!==current)return
    current=null;stats.playing=null;stats.pending=null
    state.engaged.value=-1;state.voice.value=0
    notify({type:'stop',descent:true,id:voice.id})
  }
  function stop(){
    generation++
    const v=current
    if(!v)return
    v.abort.abort()
    if(v.src){
      const t=v.context.currentTime
      v.gain.gain.cancelScheduledValues(t)
      v.gain.gain.setTargetAtTime(0,t,.008)
      v.src.stop(t+.036)
    }
    release(v)
  }
  async function play(row,point,slot,caption=''){
    if(row.id===current?.id){stop();return false}
    stop()
    const token=generation
    const voice={id:row.id,abort:new AbortController()}
    current=voice
    stats.pending=row.id
    state.engaged.value=slot
    state.failure.value=-1
    state.progress.value=0
    try{
      const {context,destination}=notify({type:'play',id:row.id,descent:true,point,caption})||{}
      if(!context||!destination)throw Error('Audio unavailable')
      const bytes=await read('/loops/media/'+row.id,row.hash,voice.abort.signal)
      if(token!==generation)return false
      const buffer=await context.decodeAudioData(bytes)
      if(token!==generation)return false
      const src=context.createBufferSource(),gain=context.createGain()
      src.buffer=buffer
      src.connect(gain);gain.connect(destination)
      src.onended=()=>{src.disconnect();gain.disconnect();release(voice)}
      const now=roll(context,src,gain.gain,placed(buffer.getChannelData(0)),row.end-row.begin)
      Object.assign(voice,{src,gain,context,now,duration:buffer.duration})
      notify({type:'sounding',id:row.id})
      stats.playing=stats.last=row.id;stats.pending=null;stats.plays++
      return true
    }catch(e){
      if(token!==generation)return false
      stats.errors++;stats.lastError=String(e)
      state.failure.value=slot
      release(voice)
      throw e
    }
  }
  function update(){
    const v=current
    if(!v?.src)return
    state.progress.value=clamp((v.context.currentTime-v.now)/v.duration,0,1)
    state.voice.value=1
  }
  return {play,stop,update,get busy(){return !!current}}
}

export async function descent(T,{notify=()=>null,reduced=false,metal,adaptation={value:1}}={}){
  const data=await read('./front.json',PACK)
  const archive=JSON.parse(new TextDecoder().decode(data))
  const [images,paper]=await Promise.all([
    Promise.all(archive.plates.map(p=>image(p.file,p.hash,p.width,p.height))),
    image('record-page-313.jpg',archive.paper.sha256,archive.paper.w,archive.paper.h)])
  const rows=sorted(archive.voices,'sound'),printed=sorted(archive.voices,'line')
  const root=new T.Group()
  root.name='The Descent'
  const state={pilotZ:{value:sleeveZ(rows.findIndex(row=>row.id===archive.find))},inverseHall:{value:new T.Matrix4()},receiver:{value:new T.Vector3()},lantern:{value:new T.Vector4()}}
  for(const key of ['shift','voice','alarm','progress','engaged','focus','failure'])
    state[key]={value:['engaged','focus','failure'].includes(key)?-1:0}
  state.adaptation=adaptation
  // What stands in rows is drawn as copies, and that is a program of its own. If
  // one material served both, three.js would look it up again at every change.
  const mat=material(T,metal,state),copies=material(T,metal,state)
  const mounts=ribs(T,root,mat,copies,archive,images)
  const bank=cassettes(T,root,copies,archive,rows,state)
  const indicator=nameplate(T,rows)
  const desk=readingRoom(T,root,mat,paper,indicator)
  const stats={mode:'sound',passes:0,count:rows.length,matches:archive.hitCount,find:archive.find,rank:8,
    reference:archive.reference,alarm:archive.alarm.id,changes:0,playing:null,last:null,pending:null,plays:0,errors:0}
  const player=transport(notify,state,stats)
  const uncut=reel({notify,read,hashes:{[archive.reference]:rows.find(r=>r.id===archive.reference).hash,[archive.alarm.id]:archive.alarm.hash}})
  let order=rows,dead=false,phase=0,committed=false,focused=null,goal='line',pace=.48
  // The sentence, made when somebody first walks in. `beat` counts the frames
  // since the museum last asked who is near, so a guide tape, a question or
  // a closed door silences this room without telling it.
  let song=null,beat=9,view=null,pin=null,told=null,later=null,held=false,line=lineAt(0),glow=0
  const ear=new T.Vector3(),gaze=new T.Vector3()
  function look(camera){
    ear.copy(camera.position).applyMatrix4(state.inverseHall.value)
    camera.getWorldDirection(gaze).transformDirection(state.inverseHall.value)
    return {x:ear.x,y:ear.y,z:ear.z,dx:gaze.x,dy:gaze.y,dz:gaze.z,zoom:camera.zoom,narrow:camera.aspect<.85}
  }
  const place=p=>new T.Vector3().copy(p).applyMatrix4(root.matrixWorld).toArray()
  function build(page,w,h){
    const kit=batch(T)
    kit.box(iron,0,0,-.012,w+.022,h+.022,.03,.006,null,8)
    for(const s of [-1,1]){
      kit.box(brass,s*(w/2+.006),0,.004,.03,h+.05,.03,.005,null,8)
      for(const t of [-1,1])kit.round(steel,s*(w/2+.006),t*(h/2-.02),.021,.008,.008,'z',8)
      kit.rod(brass,[s*.2,-h/2,-.03],[s*.2,-h/2-.13,-.17],.011)
      kit.rod(brass,[s*w*.38,h/2-.004,-.018],[s*w*.38,h/2+.050,.026],.0055)
      kit.box(steel,s*w*.452,h/2+.034,.040,.014,.026,.030,.003,null,8)
    }
    // It brings its own lamp. The words are what this room is about.
    kit.box(iron,0,h/2+.054,.036,w*.92,.018,.062,.005,null,8)
    kit.tube(ivory,0,h/2+.036,.040,.0065,w*.895,'x')
    kit.finish(page,mat,'Paper carriage')
  }
  // The lamp on the carriage lights the sheet, and a little of what is round it.
  // Paper stays below 1, as all that is read.
  let carriage=null
  function lead(song){
    carriage=root.getObjectByName('The words that travel with you')
    carriage?.traverse(({material:m})=>{if(m?.map)m.color.setRGB(1.2,1.22,1.2)})
    return song
  }
  function shine(){
    const {x,y,z}=carriage?.position??eye
    state.lantern.value.set(x*.97,y+.30,z,carriage?.visible?carriage.scale.y/carriage.scale.x:0)
  }
  const sample=new T.Vector3(),prior=new T.Vector3()
  function constrain(next,previous){
    if(dead)return next
    prior.copy(previous).applyMatrix4(state.inverseHall.value)
    sample.copy(next).applyMatrix4(state.inverseHall.value)
    const z=sample.z=Math.max(-24.054,sample.z)
    const max=z>-.46?1.154:z>-2.75?1.22:z>-22.88?1.122:1.22
    let x=clamp(sample.x,-max,max)
    if(z<-1.008&&z>-2.47&&x<-.54){
      const before=prior.z
      if(before>=-1.008)sample.z=-1.008
      else if(before<=-2.47)sample.z=-2.47
      else x=-.54
    }
    if(z<-22.91&&x>.506){
      if(prior.z>=-22.91)sample.z=-22.91
      else x=.506
    }
    sample.x=x
    return next.copy(sample).applyMatrix4(root.matrixWorld)
  }
  // A nearby question rechecks sight lines against the rendered sleeves and
  // speaker. Query results cannot actuate anything, even if passed to use().
  const records=[bank.strips,desk.monitor]
  function pick(raycaster){
    if(dead||!raycaster)return null
    const hit=raycaster.intersectObjects(records,false)[0]
    if(!hit||hit.distance>3.15)return null
    const sleeve=hit.object===bank.strips
    if(sleeve&&phase>0)return null
    return {descent:true,kind:'query',distance:hit.distance,
      id:sleeve?order[hit.instanceId].id:archive.alarm.id}
  }
  function approach(camera,previous){
    if(dead)return null
    beat=0
    view=look(camera)
    // Leaning over to read the page does not stop the tape it belongs to.
    if(uncut.busy&&view.z< -22.3&&previous?.kind==='alarm')return previous
    const at=phase>0?null:song?.state.at??null
    const hit=nearest(view,previous,archive.alarm.id,at==null?null:{index:at,row:order[at]})
    // The sentence has its own clock. Holding Space plays that whole cut.
    if(hit?.kind==='tape'&&order[hit.index].match&&view.zoom<1.3)return null
    return hit
  }
  function leave(){
    player.stop()
    uncut.stop()
  }
  function focus(hit){
    focused=hit?.descent?hit:null
    state.focus.value=focused?.kind==='tape'?bank.address.get(focused.id):-1
  }
  function commit(){
    committed=true
    order=goal==='line'?shelve(printed,song?.notes??[]):rows
    stats.mode=goal==='line'?'line':'sound'
    stats.rank=order.findIndex(r=>r.id===archive.find)+1
    state.pilotZ.value=sleeveZ(stats.rank-1)
    stats.changes++
    bank.order(order)
    desk.display(stats.mode)
  }
  function turn(mode,seconds=.48){
    player.stop()
    goal=mode;pace=seconds;committed=false
    state.focus.value=state.failure.value=-1
    if(reduced){commit();update(0)}
    else phase=.0001
  }
  function use(hit){
    if(!hit?.descent||dead)return false
    if(hit.kind==='paper')return true
    if(hit.kind==='order'){
      if(phase>0)return false
      turn(stats.mode==='sound'?'line':'sound')
      return true
    }
    if(hit.kind==='alarm'){
      if(hit.id!==archive.alarm.id)return false
      later=null
      return uncut.play(place(speaker))
    }
    if(phase>0||hit.kind!=='tape')return false
    const row=order[hit.index]
    if(!row||row.id!==hit.id)return false
    state.receiver.value.copy(bank.centres[hit.index])
    return player.play(row,place(bank.centres[hit.index]),bank.address.get(row.id),
      credit(row,song?.caption(row)))
  }
  const speaker=new T.Vector3(0,1.21,-24.42),eye=new T.Vector3(),aim=new T.Vector3()
  // The magnifier reads whatever line of the page the visitor looks at.
  function sightline(camera){
    desk.stand.updateWorldMatrix(true,false)
    eye.copy(camera.position)
    aim.copy(eye).add(camera.getWorldDirection(gaze))
    desk.stand.worldToLocal(eye);desk.stand.worldToLocal(aim).sub(eye)
    if(aim.z>-.05)return line
    const y=eye.y+aim.y*(.089-eye.z)/aim.z
    return clamp((.5-(y-.008)/1.173)*archive.paper.h,64,1174)
  }
  // Investigations marks the last tape somebody heard to the end. It says so
  // on their way out, and not over the sentence.
  function remember(dt){
    if(pin){if(stats.playing===pin)stats.playing=null;pin=null}
    if(player.busy||uncut.busy)return
    if(later&&(later.wait-=dt)<=0){pin=stats.playing=archive.alarm.id;later=null}
    while(song?.heard.length){
      stats.last=told=song.heard.shift();stats.plays++
      notify({type:'sounding',id:told})
    }
    if(told&&!pin&&view&&view.z>-1.7&&view.dz>0){pin=stats.playing=told;told=null}
  }
  function update(dt,camera){
    if(dead)return
    root.updateWorldMatrix(true,false)
    state.inverseHall.value.copy(root.matrixWorld).invert()
    if(phase>0){
      phase=reduced?1:Math.min(phase+dt/pace,1)
      if(phase>=.5&&!committed)commit()
      state.shift.value=Math.sin(phase*Math.PI)
      if(phase>=1){phase=0;state.shift.value=0}
    }
    const here=beat++<3&&view&&view.z<0&&!!camera
    if(here){
      view=look(camera)
      song??=lead(chorus(T,{parent:root,rows,shelf:printed,rail:railX,start,pitch,centres:bank.centres,seat:i=>sleeveZ(i),notify,read,build,place}))
    }
    if(!here)state.focus.value=-1
    player.update();uncut.update()
    if(uncut.stats.heard){
      uncut.stats.heard=false;stats.runs=(stats.runs??0)+1
      later={wait:9}
      for(const id of [archive.reference,archive.alarm.id])notify({type:'sounding',id})
    }
    const near=song?.update(dt,{...view,order,live:here,busy:player.busy||uncut.busy,shifting:phase>0,held,
      hidden:uncut.busy,reduced,level:.5+.5*clamp((Math.abs(view.x)-.1)/.6,0,1)})
    song?.hang(order,phase===0||phase===1)
    shine()
    if(!player.busy){
      const row=near?.sounding?near.row:null
      const slot=row?bank.address.get(row.id):stats.listenID?bank.address.get(stats.listenID):-1
      const talking=row?near.phase<phrase.spoken:!!stats.listenID
      state.engaged.value=slot
      state.voice.value=+talking
      state.progress.value=!row?stats.listenID?stats.listenPhase:0:
        clamp((row.sync-phrase.before+Math.min(near.phase,phrase.spoken))/(row.end-row.begin),0,1)
      if(row)state.receiver.value.copy(bank.centres[near.at])
    }
    state.focus.value=near?.row&&!uncut.busy?bank.address.get(near.row.id):
      focused?.kind==='tape'?bank.address.get(focused.id):-1
    const at=uncut.stats.at
    const to=at!=null?lineAt(at):focused?.kind==='paper'&&camera?sightline(camera):line
    line=at!=null||reduced?to:line+(to-line)*(1-Math.exp(-dt/.12))
    desk.read(line)
    // An upright phone sees less than the bar is wide.
    if(here)desk.bar.scale.setScalar(view.narrow?.84:1)
    if(uncut.busy)state.receiver.value.copy(speaker)
    glow=at!=null&&at>=alarmAt?Math.min(1,glow+dt/.05):Math.max(at!=null?0:focused?.kind==='alarm'?.12:0,glow-dt/3)
    state.alarm.value=glow*.94
    remember(dt)
    bank.expose(dt,reduced,stats,indicator)
  }
  function dispose(){
    if(dead)return
    dead=true
    leave();song?.stop()
    root.removeFromParent()
    const geometries=new Set(),materials=new Set()
    root.traverse(o=>{
      if(o.isInstancedMesh)o.dispose()
      if(o.isMesh){geometries.add(o.geometry);materials.add(o.material)}
    })
    for(const g of geometries)g.dispose()
    for(const m of materials){m.map?.dispose();m.dispose()}
    bank.atlas.dispose()
    root.clear()
  }
  // What the companion and the guide can ask of this room.
  const sing={
    get state(){return song?.state??null},
    get ready(){return !!song?.ready},get resting(){return !!song?.resting},
    get order(){return order},get turning(){return phase>0},get notes(){return song?.notes??new Map()},
    get uncut(){return uncut.stats},get last(){return rows.filter(r=>r.match).length},
    caption:row=>song?.caption(row)??null,
    spot(id){
      const i=order.findIndex(r=>r.id===id)
      return i<0?null:{index:i,side:i%2?1:-1,x:bank.centres[i].x,z:bank.centres[i].z+root.position.z}
    },
    hush:(seconds,then)=>song?song.hush(seconds,then):then?.(),speak:()=>song?.speak(),wake:()=>song?.wake(),
    hold:v=>{held=!!v},pin:v=>song?.pin(v),carry:id=>song?.carry(id),get z(){return (song?.z??0)+root.position.z},limit:n=>song?.limit(n),draft:(...a)=>song?.draft(...a),
    // 'already' when the bank is in that order. The cabinets only toggle.
    sort(mode){
      if(phase>0)return false
      if(stats.mode===mode)return 'already'
      turn(mode);return true
    },
    // Whatever somebody wrote decides where the tape hangs, by the rule on
    // its label. The archive's own order stays as it was around it.
    write(id,text){
      const row=rows.find(r=>r.id===id)
      if(!song||!row)return null
      const note=song.note(row,text)
      return note
    },
    // First it falls to where the machine's silence puts it, then somebody
    // brings it back to where the words on it belong.
    drop(){if(phase>0)return false;turn('line',1.3);return true},
    refile(){
      if(phase>0)return false
      this.hang();turn('line',1.3);return true
    },
    hang(){for(const note of song?.notes.values()??[])note.hung=true}
  }
  update(0)
  return {root,sing,update,constrain,pick,approach,focus,use,stop:leave,mounts,
    localBank(){
      const rows=order.map((r,i)=>({r,p:bank.centres[i].clone().applyMatrix4(root.matrixWorld).toArray()}))
      rows.push({r:archive.alarm,p:new T.Vector3(0,1.21,-24.42).applyMatrix4(root.matrixWorld).toArray(),alarm:true})
      return rows
    },
    setReduced(value){reduced=!!value;if(reduced)update(0)},dispose,stats}
}
