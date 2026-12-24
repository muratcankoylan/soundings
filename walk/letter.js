// Somebody took a photograph on the Moon, in here, and sent it as a link. The
// picture did not come along, only the few letters that it is made from. So the
// sheet on this easel is blank until this computer has made it. Then it comes up
// as in a dish of developer, the dark parts first. Walk on against it, and you
// stand where it was taken.
//
// The plan of Tranquility Base, a page beside the museum, sends people here as well.
// They have chosen a place, or one of the crew's photographs. That one is the scan
// from the archive.
//
// Or somebody laid out a whole walk for them: see moon/tour.js. Then the picture of its
// first place stands here, and later that of the place where they left it.
import {merge} from './merge.js'
import {LAMP} from './develop.js'
import {PLACES} from './opening.js'
import {print} from './moon/frame.js'
import {ours,signed} from './moon/walks.js'

const SIDE=1,PICTURE=.93
// How close somebody comes to its front, to its back and round its sides.
const FRONT=.62,BACK=.72,HALF=.8

// Its sign is read from two metres and more, and in this type every letter is .602 as wide as it
// is high. What is too long for one line stands on two of about the same length. Only if that is
// too long as well do the letters get smaller.
export const SIGN={wide:1.06,sheet:1024,room:960,from:2}
export function halves(text,size){
  const most=SIGN.room/.602,words=text.split(' ');let lines=[text],long=text.length
  if(long*size>most)for(let i=1;i<words.length;i++){
    const pair=[words.slice(0,i).join(' '),words.slice(i).join(' ')],n=Math.max(pair[0].length,pair[1].length)
    // No single letter stands alone at the end of a line.
    if(n<long&&!/(?:^| )[“‘(«„]?.$/u.test(pair[0])){long=n;lines=pair}
  }
  return {size:Math.min(size,most/long),lines}
}

// 'cast' has a line about the colour of a scan, where it needs one: see teal.js.
export function createLetter({T,outside,photo=null,title=null,cast=()=>'',narrow=false,reduced=()=>false}){
  // It faces whoever has just come in.
  const {at:[x,,z],easel:[X,HIGH,Z]}=PLACES[narrow?'narrow':'wide'],YAW=Math.atan2(x-X,z-Z)
  const group=new T.Group();group.name='A photograph for you'
  group.position.set(X,0,Z);group.rotation.y=YAW
  const bar=(from,to,r)=>{
    const a=new T.Vector3(...from),b=new T.Vector3(...to),d=b.clone().sub(a),g=new T.CylinderGeometry(r,r,d.length(),10)
    return g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize())).translate(...a.add(b).multiplyScalar(.5).toArray())
  }
  const box=(w,h,d,x,y,z)=>new T.BoxGeometry(w,h,d).translate(x,y,z)
  const bronze=new T.MeshStandardMaterial({color:0xc49e72,metalness:.58,roughness:.35}),dark=new T.MeshStandardMaterial({color:0x1a1613,roughness:.86})
  const lit=new T.MeshBasicMaterial({color:new T.Color(0xffecd7).multiplyScalar(LAMP)})
  // The front legs lean back behind the sheet. It stands upright on their ledge and
  // is held from above.
  const leg=y=>.05-.088*y,TOP=2.12
  const frame=new T.Mesh(merge([bar([-.4,0,leg(0)],[-.07,TOP,leg(TOP)],.013),bar([.4,0,leg(0)],[.07,TOP,leg(TOP)],.013),bar([0,0,-.66],[0,TOP,leg(TOP)-.02],.013),
    bar([-.31,.6,leg(.6)],[.31,.6,leg(.6)],.009),box(1.1,.028,.12,0,HIGH-SIDE/2-.034,-.005),box(1.1,.02,.012,0,HIGH-SIDE/2-.012,.045),
    bar([0,HIGH+SIDE/2+.03,leg(TOP)],[0,HIGH+SIDE/2+.03,.022],.007),box(.09,.036,.02,0,HIGH+SIDE/2+.014,.014),
    bar([0,TOP-.02,leg(TOP)],[0,2.2,.06],.008),bar([0,2.2,.06],[0,2.17,.27],.008),box(.66,.018,.06,0,2.172,.28)]),bronze)
  const board=new T.Mesh(box(SIDE+.03,SIDE+.03,.016,0,HIGH,-.012),dark),lamp=new T.Mesh(box(.6,.008,.022,0,2.158,.28),lit)
  const uniforms={image:{value:null},come:{value:0},wide:{value:1}}
  const sheet=new T.Mesh(new T.PlaneGeometry(SIDE,SIDE).translate(0,HIGH,0),new T.ShaderMaterial({uniforms,toneMapped:false,
    vertexShader:'varying vec2 at;void main(){at=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`uniform sampler2D image;uniform float come,wide;varying vec2 at;
      void main(){
        vec2 p=(at-.5)*${(SIDE/PICTURE).toFixed(5)}/vec2(wide,1.)+.5,e=min(p,1.-p);
        const vec3 paper=vec3(.80,.77,.71);
        vec3 held=texture2D(image,clamp(p,0.,1.)).rgb;
        // What is dark comes first, and what is bright takes its time.
        float grey=dot(held,vec3(.3,.6,.1)),there=smoothstep(0.,.32,come*1.32-sqrt(grey));
        float soft=max(fwidth(p.x),.0008),inside=smoothstep(-soft,soft,min(e.x,e.y))*step(1e-4,come);
        vec3 c=mix(paper,held,there*inside);
        // The lamp hangs over its upper edge.
        gl_FragColor=vec4(c*mix(.42,.92,smoothstep(-.35,1.05,at.y)),1.);
        #include <colorspace_fragment>
      }`}))
  // Whoever walks round it finds the back of a sheet. The words about a walk need more room,
  // and so does the line about the green, on a walk perhaps only at a later place.
  const {tour,scan:held}=outside.letter,walk=tour!==undefined,crew=held||tour===null||!!tour?.stops?.some(s=>/^as/.test(s.at)),high=(walk?250:216)+(crew?walk?72:89:0),deep=high*SIGN.wide/SIGN.sheet,slip=document.createElement('canvas');slip.width=SIGN.sheet;slip.height=high
  const words=new T.CanvasTexture(slip);words.colorSpace=T.SRGBColorSpace;words.anisotropy=8
  const label=new T.Mesh(new T.PlaneGeometry(SIGN.wide,deep).translate(0,HIGH-SIDE/2-.0575-deep/2,.05),new T.MeshBasicMaterial({map:words,color:new T.Color().setScalar(.72)}))
  group.add(frame,board,lamp,sheet,label);group.updateMatrixWorld(true)
  let told='',map=null,scan=null,shown=outside.letter.id,turn=0,green=''
  const plan=outside.letter.from==='plan'
  function said({id,scan,state,t}){
    // The plan offers only what is here. Somebody may have typed another number.
    const named=scan&&title?.(id)
    if(named&&!named.label)return ['THE PHOTOGRAPH YOU CHOSE','The archive here has no photograph with this number.']
    if(state==='failed')return [plan?'THE VIEW YOU CHOSE':'A PHOTOGRAPH FOR YOU','It could not be shown on this computer. Reload the museum to try again.']
    if(scan)return [plan?'THE PHOTOGRAPH YOU CHOSE':'A PHOTOGRAPH FOR YOU',[id.toUpperCase(),named?.label].filter(Boolean).join(' · ')]
    if(state==='ready')return plan?['THE VIEW YOU CHOSE',print(t)+' mission time, in this museum’s reconstruction.']:['SOMEBODY SENT YOU THIS PHOTOGRAPH','Taken by a visitor at '+print(t)+' mission time, in this museum’s reconstruction.']
    return plan?['THE VIEW YOU CHOSE','This computer is making the picture.']:['SOMEBODY SENT YOU A PHOTOGRAPH','It came as a few letters. This computer is making the picture.']
  }
  // What it is, its title, how many places it has, and who speaks.
  function given({state,tour,n,of=(tour||null)?.stops.length,begun=false}){
    if(state==='broken')return ['THIS LINK IS NOT COMPLETE','','Some of its letters are missing.','Ask for the link once more.']
    const own=!!tour&&ours(tour),written=tour?.stops.every(s=>s.words),some=tour?.stops.some(s=>s.words)
    return [begun?'YOUR WALK GOES ON HERE':plan?'THE WALK FROM THE MAP':own?'A WALK MADE BY SOUNDINGS':'SOMEBODY MADE A WALK FOR YOU',tour?.title?'“\u2068'+tour.title+'\u2069”':'',
      state==='failed'?'It could not be shown here. Reload the museum to try again.':state==='waiting'?'This computer is making the picture.':begun?`Place ${n} of ${of}.`:
        (of>1?of+' places':'One place')+' on the Moon'+(written?(of>1?', each with':', with')+' a few words.':'.'),
      tour&&(plan||begun||!own)?signed(tour,some?'Written':'Chosen'):'']
  }
  function write(letter){
    const {state,id,n,begun}=letter,key=(walk?[state,id,n,begun,!!letter.tour].join():state)+green
    if(told===key)return
    told=key
    const c=slip.getContext('2d'),mono='px Menlo,Consolas,monospace',plain=(text,size=walk?36:48)=>({...halves(text,size),kind:'',type:mono,lead:1.2})
    c.fillStyle='#e9dfc9';c.fillRect(0,0,1024,high);c.fillStyle='#1b1712';c.textAlign='center';c.textBaseline='middle'
    const [first,...rest]=(walk?given:said)(letter),title=walk?rest.shift():''
    const rows=[{...halves(first,48),kind:'600 ',type:mono,lead:1.4}]
    if(title)rows.push({size:40,lines:[title],kind:'italic ',type:'px Georgia,serif',lead:1.35})
    for(const text of rest)if(text)rows.push(plain(text))
    if(green)rows.push(plain(green,36))
    const all=rows.reduce((sum,r)=>sum+r.lines.length*r.size*r.lead,0),k=Math.min(1,(high-30)/all)
    let y=(high-all*k)/2
    for(const {size,lines,kind,type,lead} of rows){
      c.font=kind+size*k+type
      for(const text of lines){c.fillText(text,512,y+size*lead*k/2,SIGN.room);y+=size*lead*k}
    }
    words.needsUpdate=true
  }
  const cos=Math.cos(YAW),sin=Math.sin(YAW)
  const into=({x,z})=>[(x-X)*cos-(z-Z)*sin,(x-X)*sin+(z-Z)*cos],from=(u,v)=>[X+u*cos+v*sin,Z-u*sin+v*cos]
  return {group,top:HIGH+SIDE/2+.055,
    // Where the guide leads whoever touches it: see guide-route.js.
    stop:Object.freeze({room:'Shadow',stop:'shadow',name:'the photograph on the easel',x:X,y:HIGH,z:Z,at:Object.freeze(from(0,1.3))}),
    // It has come up, and one may walk on into it.
    get ready(){return uniforms.come.value>=1},
    // The easel stands in the way like the furniture of the room.
    block(p,last){
      let [u,v]=into(p);const [a,b]=into(last),hair=1e-6
      if(Math.abs(u)>=HALF||v>=FRONT||v<=-BACK)return
      if(b>=FRONT-hair)v=FRONT
      else if(b<=hair-BACK)v=-BACK
      else if(Math.abs(a)>=HALF-hair)u=Math.sign(a)*HALF
      else return
      ;[p.x,p.z]=from(u,v)
    },
    update(dt){
      // The walk has gone on out there, and here stands another picture.
      const {id}=outside.letter
      if(id!==shown){shown=id;++turn;scan=null;green='';map?.dispose();map=uniforms.image.value=null;uniforms.come.value=0;uniforms.wide.value=1}
      const letter=scan==='failed'?{...outside.letter,state:'failed'}:outside.letter
      write(letter)
      if(letter.scan){
        if(!scan){
          scan='waiting';const mine=turn,{w,h}=title?.(id)??{};if(w&&h)uniforms.wide.value=w/h
          photo(id).then(t=>{if(mine!==turn)return t.dispose();map=uniforms.image.value=t;scan='ready';return cast(id)}).then(line=>{if(mine===turn)green=line??''},()=>{if(mine===turn&&scan!=='ready')scan='failed'})
        }
        if(scan!=='ready')return
        // It was developed long ago.
        uniforms.come.value=reduced()?1:Math.min(1,uniforms.come.value+dt);return
      }
      if(!letter.canvas)return
      if(!map){map=uniforms.image.value=new T.CanvasTexture(letter.canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8}
      uniforms.come.value=reduced()?1:Math.min(1,uniforms.come.value+dt/5)
    },
    dispose(){group.removeFromParent();map?.dispose();words.dispose();for(const o of [frame,board,lamp,sheet,label]){o.geometry.dispose();o.material.dispose()}}
  }
}
