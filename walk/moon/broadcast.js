// The visitor's own walk through the television camera of 1969. While they are
// outside their steps are noted down ten times a second. Back in the museum the
// photograph that they came through shows them, as homes on Earth would have
// seen them: black and white, 320 lines, ten pictures a second, and slow to
// forget whatever was bright. It is drawn anew from the notes. Whoever wants to
// keep it can save it as a film: see souvenir.js.
import {clamp,print,toward} from './frame.js'
import {PLACES} from './places.js'
import {createSouvenir} from './souvenir.js'

export const RATE=10,KEEP=RATE*300,CUT=RATE*24
const WIDTH=12
export function createTape(){
  const data=new Float32Array(KEEP*WIDTH);let count=0,wait=0,boots=[]
  const first=()=>Math.max(0,count-KEEP)
  return {
    get from(){return first()},get to(){return count},
    note(s,clock,dt){
      if((wait-=dt)>0)return
      wait=Math.max(0,wait+1/RATE)
      const o=count%KEEP*WIDTH
      data[o]=s.x;data[o+1]=s.y;data[o+2]=s.z;data[o+3]=s.yaw;data[o+4]=s.stride;data[o+5]=s.speed;data[o+6]=s.lift;data[o+7]=s.bend;data[o+8]=s.side
      data[o+9]=(s.air?1:0)+(s.leap?2:0)+(s.inspecting?4:0);data[o+10]=clock;data[o+11]=s.eye??0
      ++count
    },
    // A boot came down, and threw dust.
    boot(e){boots.push([count,e]);if(boots.length>1200)boots=boots.slice(-900)},
    boots:i=>boots.filter(b=>b[0]===i).map(b=>b[1]),
    read(i,s={}){
      const o=i%KEEP*WIDTH,f=data[o+9]
      s.x=data[o];s.y=data[o+1];s.z=data[o+2];s.yaw=data[o+3];s.stride=data[o+4];s.speed=data[o+5];s.lift=data[o+6];s.bend=data[o+7];s.side=data[o+8]
      s.air=!!(f&1);s.leap=!!(f&2);s.inspecting=!!(f&4);s.hold=0;s.clock=data[o+10];s.eye=data[o+11]||undefined
      return s
    },
    clear(){count=0;wait=0;boots=[]}
  }
}

const angle=(x,z)=>Math.atan2(x,-z),turn=a=>Math.atan2(Math.sin(a),Math.cos(a))
// How much of the picture a figure fills, and how much it does there.
function worth(s,lens,aim,low,half,tall){
  const dx=s.x-lens.x,dz=s.z-lens.z,d=Math.hypot(dx,dz)
  if(d<3.2||Math.abs(turn(angle(dx,dz)-aim))>half*.93)return 0
  if(Math.abs(Math.atan2(s.y+1-lens.y,d)-low)>tall*.8)return 0
  return Math.min(1,2.4*Math.atan2(.95,d)/tall)*(.3+.5*Math.min(1,s.speed/1.2)+(s.leap?1.1:0))
}
// The best stretch of the tape. First as the camera stood. When the visitor was
// never in front of it, somebody has turned it on its tripod.
export function choose(tape,lens,most=CUT){
  const from=tape.from,n=tape.to-from
  if(!lens||n<RATE*5)return null
  const long=Math.min(most,n),s={},at=lens.position,step=RATE
  const tall=lens.fov*Math.PI/360,half=Math.atan(Math.tan(tall)*lens.aspect)
  const best=(aim,low,half,tall,a,b)=>{
    let sum=0,k=0
    for(let i=a;i<b;i+=2){sum+=worth(tape.read(i,s),at,aim,low,half,tall);++k}
    return sum/k
  }
  const direction=lens.direction,aim=angle(direction.x,direction.z),low=Math.asin(clamp(direction.y,-1,1))
  let cut=null
  for(let a=from;a+long<=tape.to;a+=step){
    const score=best(aim,low,half,tall,a,a+long)
    if(!cut||score>cut.score)cut={from:a,to:a+long,score,aim,low,fov:lens.fov,aspect:lens.aspect,turned:false}
  }
  if(cut.score>=.16)return cut
  for(let a=from;a+long<=tape.to;a+=step){
    // Toward the middle of what happens there, with the longer lens if it fits.
    let x=0,z=0,y=0,k=0
    for(let i=a;i<a+long;i+=2){tape.read(i,s);const d=Math.hypot(s.x-at.x,s.z-at.z)||1;x+=(s.x-at.x)/d;z+=(s.z-at.z)/d;y+=Math.atan2(s.y+.9-at.y,d);++k}
    const to=angle(x,z),down=y/k
    for(const [fov,share] of [[21.4,1],[53,.8]]){
      const t=fov*Math.PI/360,h=Math.atan(Math.tan(t)*4/3),score=best(to,down,h,t,a,a+long)*share*.9
      if(score>cut.score)cut={from:a,to:a+long,score,aim:to,low:down,fov,aspect:4/3,turned:true}
    }
  }
  return cut.score>.02?cut:null
}

const HIGH=320,WIDE=426,RUNS=2
export function createBroadcast({T,renderer,world,film,sheet,over,reduced=()=>false,address='',keeps=true}){
  const tape=createTape(),eye=new T.PerspectiveCamera(21.4,4/3,.2,9000),here={}
  let small=null,raw=null,tube=null,screen=null,cut=null,due=0,at=0,runs=0,on=0,want=0,turn=0
  const note='Drawn from your steps, as television showed them in 1969'
  const souvenir=keeps?createSouvenir({wide:WIDE,high:HIGH,rate:RATE,address}):null,pixels=souvenir&&new Uint8Array(WIDE*HIGH*4);let reading=false,still=false
  const plane=new T.PlaneGeometry(2,2),view=new T.OrthographicCamera(-1,1,1,-1,0,1),stage=new T.Scene(),quad=new T.Mesh(plane)
  quad.frustumCulled=false;stage.add(quad)
  // The camera tube: soft along the line, hard in its contrast, and what was
  // bright takes a moment to go.
  const scan=new T.ShaderMaterial({uniforms:{now:{value:null},last:{value:null},texel:{value:new T.Vector2(1/WIDE,1/HIGH)},keep:{value:0}},depthTest:false,depthWrite:false,toneMapped:false,
    vertexShader:'varying vec2 at;void main(){at=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`uniform sampler2D now,last;uniform vec2 texel;uniform float keep;varying vec2 at;
      float y(float x){return dot(texture2D(now,at+vec2(x*texel.x,0.)).rgb,vec3(.30,.59,.11));}
      void main(){
        float v=y(0.)*.34+(y(1.)+y(-1.))*.22+(y(2.2)+y(-2.2))*.11;
        // A bright edge drags a dark one behind it, as a narrow channel does.
        v+=(v-y(-4.))*.10;
        v=smoothstep(.0,1.,pow(clamp(v*1.55,0.,1.),.62)*1.06-.05);
        float old=texture2D(last,at).r;
        gl_FragColor=vec4(vec3(max(mix(v,old,.20*keep),old*.60*keep)),1.);
      }`})
  const card=document.createElement('canvas');card.width=2048;card.height=192
  const words=new T.CanvasTexture(card);words.colorSpace=T.SRGBColorSpace;words.anisotropy=4
  const glass=new T.ShaderMaterial({
    uniforms:{tube:{value:null},words:{value:words},on:{value:0},seconds:{value:0},sheet:{value:new T.Vector2(sheet.width,sheet.height)}},transparent:true,toneMapped:false,
    vertexShader:'varying vec2 at;void main(){at=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:`uniform sampler2D tube,words;uniform float on,seconds;uniform vec2 sheet;varying vec2 at;
      float rand(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
      void main(){
        const vec2 face=vec2(4.36,3.27);
        vec2 p=(at-.5)*sheet-vec2(0.,.24),s=p/face*2.;
        // The front of a picture tube was round.
        s*=1.+.035*dot(s,s)-.03;
        vec2 q=abs(s*face*.5)-face*.5+.24;
        float out1=length(max(q,0.))+min(max(q.x,q.y),0.)-.24,edge=max(fwidth(out1),.004);
        float inside=1.-smoothstep(-edge,edge,out1);
        // It opens from the middle line, as a warm tube does.
        inside*=1.-smoothstep(on*1.25-.12,on*1.25,abs(s.y));
        vec2 u=s*.5+.5;
        float v=texture2D(tube,u).r;
        float line=u.y*${HIGH}.;
        v*=mix(1.,.80+.20*cos(line*6.28318),1.-smoothstep(.25,.6,fwidth(line)));
        v+=(rand(floor(u*vec2(${WIDE}.,${HIGH}.))+floor(seconds*10.)*17.)-.5)*.055;
        v=max(v,0.)*(1.-.28*dot(s,s)*.5);
        vec3 c=vec3(.020,.022,.024)+vec3(.80,.90,.96)*v*v*.92;
        c*=inside;
        vec2 w=(p-vec2(0.,-2.02))/vec2(4.36,4.36*192./2048.)+.5;
        if(w.x>0.&&w.x<1.&&w.y>0.&&w.y<1.){vec4 t=texture2D(words,w);c=mix(c,t.rgb,t.a*smoothstep(.5,1.,on));}
        gl_FragColor=vec4(c,smoothstep(0.,.35,on));
        #include <colorspace_fragment>
      }`})
  function build(){
    if(raw)return
    small=film()
    const colour={colorSpace:T.SRGBColorSpace,depthBuffer:false,generateMipmaps:false}
    raw=new T.WebGLRenderTarget(WIDE,HIGH,colour)
    tube=[0,1].map(()=>new T.WebGLRenderTarget(WIDE,HIGH,{type:T.UnsignedByteType,depthBuffer:false,generateMipmaps:false}))
    screen=new T.Mesh(over.geometry,glass);screen.name='The visitor on television'
    screen.position.copy(over.position);screen.position.z+=.004;screen.renderOrder=2;screen.visible=false
    over.parent.add(screen)
  }
  function title(){
    const c=card.getContext('2d');c.clearRect(0,0,2048,192);c.textAlign='left';c.textBaseline='alphabetic'
    c.fillStyle='#ffe2b0';c.font='600 68px Menlo,Consolas,monospace'
    c.fillText('YOU, AT '+print(tape.read(cut.from).clock),6,74,1300)
    c.fillStyle='#cfc4ae';c.font='40px Menlo,Consolas,monospace'
    c.fillText(cut.turned?'Drawn from your steps, as the television camera on its tripod would have shown you, had somebody turned it.':'Drawn from your steps, as the television camera on its tripod would have shown you.',6,146,2030)
    words.needsUpdate=true
  }
  function picture(){
    const s=tape.read(at,here)
    for(const e of tape.boots(at))world.part('dust')?.kick?.(e)
    world.update(1/RATE,{camera:eye,here:s,seen:true})
    world.render(eye,raw,{film:small,seconds:1/RATE,settle:at===cut.from})
    const target=renderer.getRenderTarget(),auto=renderer.autoClear
    scan.uniforms.now.value=raw.texture;scan.uniforms.last.value=tube[turn].texture;scan.uniforms.keep.value=at===cut.from?0:1
    turn=1-turn;quad.material=scan;renderer.autoClear=false;renderer.setRenderTarget(tube[turn]);renderer.render(stage,view)
    renderer.setRenderTarget(target);renderer.autoClear=auto
    glass.uniforms.tube.value=tube[turn].texture
    still=false
    if(souvenir?.recording&&!reading){
      reading=true
      // A picture that only arrives in the pause would start the recorder again.
      renderer.readRenderTargetPixelsAsync(tube[turn],0,0,WIDE,HIGH,pixels).then(()=>{if(!still)souvenir.add(pixels)}).catch(()=>souvenir.cancel()).finally(()=>{reading=false})
    }
  }
  function begin(){
    world.time(tape.read(cut.from).clock)
    at=cut.from;due=0;world.suit?.look?.(true)
  }
  const api={
    tape,
    // Everything that would stop the room later. 'compile' does it for the museum's canvas.
    async prime(compile){
      build();const target=renderer.getRenderTarget()
      quad.material=scan;renderer.setRenderTarget(tube[0]);renderer.compile(stage,view);renderer.setRenderTarget(target)
      await compile(screen)
    },
    get playing(){return !!cut},get on(){return on},get cut(){return cut},
    note(s,clock,dt){tape.note(s,clock,dt)},boot(e){tape.boot(e)},
    // Is there anything worth showing? Then it starts with the next picture.
    ready(){
      const {x,z}=PLACES.television,[east,south]=toward(143.7)
      const camera=world.part('television')?.lens?.()??{position:new T.Vector3(x,world.ground.height(x,z)+1.175,z),direction:new T.Vector3(east,-.06,south).normalize(),fov:21.4,aspect:4/3}
      cut=choose(tape,camera);if(!cut)return false
      build();title();runs=0
      eye.position.copy(camera.position);eye.fov=cut.fov;eye.aspect=cut.aspect
      const far=Math.cos(cut.low)
      eye.up.set(0,1,0);eye.lookAt(eye.position.x+Math.sin(cut.aim)*far,eye.position.y+Math.sin(cut.low),eye.position.z-Math.cos(cut.aim)*far)
      eye.updateProjectionMatrix();eye.updateMatrixWorld()
      begin()
      souvenir?.begin('ME, AT '+print(tape.read(cut.from).clock),note)
      return true
    },
    // 'show' is false while the photograph has something else to do. True when
    // a picture was drawn.
    update(dt,show=true){
      if(!cut&&on<=0)return false
      want=cut&&show?1:0
      on=reduced()?want:clamp(on+(want?dt/.7:-dt/.35),0,1)
      if(screen){screen.visible=on>0;glass.uniforms.on.value=on;glass.uniforms.seconds.value=reduced()?0:(glass.uniforms.seconds.value+dt)%600}
      if(!cut||!show){if(cut)api.wait();return false}
      if((due-=dt)>0)return false
      due=Math.max(0,due+1/RATE)
      picture()
      if(++at>=cut.to){souvenir?.finish();if(++runs>=RUNS)api.stop();else begin()}
      return true
    },
    // The screen goes dark. What was walked stays on the tape until the next walk.
    stop(){if(cut){cut=null;souvenir?.finish();world.suit?.look?.(false)}},
    clear(){api.stop();souvenir?.clear();tape.clear()},
    // The museum pauses: so does the film.
    wait(){still=true;souvenir?.wait()},
    // The film as a file, once it has run: {name, file}, or null.
    get kept(){return souvenir?.file?{name:souvenir.name,file:souvenir.file}:null},
    dispose(){
      api.stop();screen?.removeFromParent();plane.dispose();scan.dispose();glass.dispose();words.dispose()
      raw?.dispose();tube?.forEach(t=>t.dispose());small?.dispose()
    }
  }
  return api
}
