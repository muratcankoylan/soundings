// What visitors see of themselves: looking down the front of the suit, the legs
// and the boots; raised before the eye two gloves with a silver camera; and the
// left forearm with a page on its cuff. All of it is the same figure that throws
// the shadow (suit.js), drawn a second time with the eye in its proper place.
//
// Reconstructed: by the measures of suit.js the control unit hides the boots from
// whoever wears it. So that they can be seen, the trunk stands a hand further back. The
// checklist of Apollo 11 was cloth, sewn on the back of the left glove's cuff:
//   https://www.smithsonianmag.com/air-space-magazine/the-fourth-crewmember-37046329/
// The size of this page and the way its lines run are ours.
//
// The visor: with the gold one down a ninth or a tenth of the light came through,
// and colours hardly changed, so there is only a trace of tint. All of this is told
// second hand. The ninth is the product of three layers in a post that cites NASA
// TN D-8093, the tenth and the colours are another observer's:
//   https://apollohoax.net/forum/index.php?topic=33.85
//   https://www.collectspace.com/ubb/Forum29/HTML/001289.html
// Where its rim and its scratches lie is reconstructed.
import {createSuit,suitMaterials,shadowed,PAGE} from './suit.js'
import {clamp,smooth,dice} from './frame.js'

const OWN=3 // the layer that only the visitor's own eye sees
const EASE=14 // how fast something raised arrives, 1/s: about a third of a second
// Where the trunk stands, seen from the eye: hips, then the joint of the chest.
const HIPS=[0,-.79,.285],CHEST=[0,-.770,.290]

export function create(kit){
  const {T,matter,standing,moving,bare,sun,ground,quality='high',reduced=()=>false}=kit
  const root=new T.Group();root.name='What the visitor sees of themselves';root.visible=false;bare.add(root)
  // The figure whose shadow this is. Without one, this part brings its own.
  let suit=kit.suit??moving.getObjectByName('visitor')?.userData.suit,mine=null
  if(!suit){suit=mine=createSuit({T,quality});moving.add(suit.body)}
  suit.fit({quality,height:ground.height})
  const materials=suitMaterials({T,matter,quality},suit.skeleton)
  suit.dress(materials)
  const self=suit.twin(root)

  // The page, bent a little round the arm. It hangs from the cuff of the left glove.
  const blank=new T.DataTexture(new Uint8Array([214,211,200,255]),1,1,T.RGBAFormat);blank.colorSpace=T.SRGBColorSpace;blank.needsUpdate=true
  // Its own white suit lights it a little, also with the Sun behind it.
  const lies=new T.Matrix4(),paper=shadowed(matter({map:blank,roughness:.75,emissive:0xffffff,emissiveMap:blank,emissiveIntensity:.05}),lies)
  const sheet=new T.PlaneGeometry(PAGE.width,PAGE.height,8,1),bow=x=>-PAGE.bow*(x/(PAGE.width/2))**2
  {
    const p=sheet.attributes.position,n=sheet.attributes.normal
    for(let i=0;i<p.count;i++){const x=p.getX(i),k=2*PAGE.bow*x/(PAGE.width/2)**2,l=Math.hypot(k,1);p.setZ(i,bow(x));n.setXYZ(i,k/l,0,1/l)}
  }
  const page=new T.Mesh(sheet,paper),there=new T.Object3D();page.frustumCulled=false;page.visible=false;root.add(page)

  const glass=visor(kit);root.add(glass.mesh)
  root.traverse(o=>o.layers.set(OWN))

  const v=()=>new T.Vector3(),q=()=>new T.Quaternion(),tool=suit.tool
  const eye=v(),view=q(),facing=q(),last=q(),lag=v(),euler=new T.Euler(0,0,0,'YXZ'),spare=v(),turn=q()
  const raised={camera:0,cuff:0,grab:0},speed={...raised},want={...raised},asked={...raised},before={...raised},names=Object.keys(raised)
  const stone=v(),aside=v(),inside=v()
  let hidden=false,fresh=true,watcher=null,near=false,jolt=0,size=.05,shown=0,thrown=0
  // A weight on a stiff arm: it comes quickly, slows down and does not swing. The
  // sum is exact, so a slow computer gets there in the same time.
  function carry(name,dt){
    if(reduced()){raised[name]=want[name];speed[name]=0;return}
    const x=raised[name]-want[name],b=speed[name]+EASE*x,e=Math.exp(-EASE*dt)
    raised[name]=want[name]+(x+b*dt)*e;speed[name]=(speed[name]-EASE*b*dt)*e
    if(Math.abs(raised[name]-want[name])<5e-4&&Math.abs(speed[name])<5e-3){raised[name]=want[name];speed[name]=0}
  }
  // Another camera, or the visitor's own eye when it is moved to the place of a
  // photograph, finds nobody here.
  self.mesh.onBeforeRender=(r,s,camera)=>{self.mesh.geometry.drawRange.count=spare.setFromMatrixPosition(camera.matrixWorld).distanceToSquared(glass.at)<.0025?self.count:0}

  function update(dt,{camera,here,seen=false}){
    // Whoever goes in puts everything down.
    if(!here){root.visible=false;fresh=true;for(const n of names)asked[n]=0;suit.hold();return}
    if(!seen&&watcher!==camera){watcher?.layers.disable(OWN);camera.layers.enable(OWN);watcher=camera}
    const yaw=here.yaw??euler.setFromQuaternion(camera.quaternion,'YXZ').y
    root.position.set(here.x,here.y,here.z);root.rotation.y=yaw
    eye.copy(camera.position).sub(root.position).applyAxisAngle(spare.set(0,1,0),-yaw)
    glass.at.copy(camera.position)
    // Somebody else's camera: the visitor is seen, and sees nothing of this.
    near=!seen&&eye.x*eye.x+eye.z*eye.z<.36&&Math.abs(eye.y-(here.eye??1.64))<.5
    if(mine){suit.body.visible=true;suit.body.position.copy(root.position);suit.body.rotation.y=yaw;suit.pose(here,dt)}
    root.visible=near&&!hidden
    // A stone that was picked up lies in the right hand: see throw.js.
    const held=seen?null:kit.part?.('throw')?.held
    if(held?.mesh){stone.copy(held.mesh.position);aside.copy(held.mesh.userData.beside??spare.set(0,0,0));size=held.d/2;thrown=.26}
    asked.grab=!seen&&thrown>0?1:0
    // On television the figure does what the tape says: it had the camera up, or not.
    if(seen){asked.camera=here.inspecting?1:0;asked.cuff=0}
    // Whoever asks for a little more every frame wants all of it in the end.
    for(const n of names){const way=Math.sign(asked[n]-before[n]);want[n]=way>0?1:way<0?0:asked[n];before[n]=asked[n]}
    if(fresh){for(const n of names){raised[n]=want[n];speed[n]=0}last.copy(camera.quaternion);lag.set(0,0,0);fresh=false}
    else for(const n of names)carry(n,dt)
    // The arm that threw it goes on a little way.
    if(!held?.mesh&&thrown>0){thrown-=dt;stone.addScaledVector(spare.set(-.15,.30,-1).applyQuaternion(camera.quaternion),1.4*Math.min(dt,.05)*thrown/.26)}
    jolt*=Math.exp(-dt/.055);if(jolt<.01||reduced())jolt=0
    // What the arms hold follows the eye a little late.
    facing.setFromAxisAngle(spare.set(0,1,0),yaw).invert();view.copy(facing).multiply(camera.quaternion)
    turn.copy(camera.quaternion).invert().multiply(last);last.copy(camera.quaternion)
    if(reduced())lag.set(0,0,0)
    else{
      const e=Math.exp(-dt/.09);lag.x=clamp((lag.x+2*turn.x)*e,-.07,.07);lag.y=clamp((lag.y+2*turn.y)*e,-.09,.09)
    }
    view.multiply(turn.setFromEuler(euler.set(lag.x,lag.y,0,'YXZ')))
    const pitch=seen?here.pitch??0:euler.setFromQuaternion(camera.quaternion,'YXZ').x
    // Nobody reads with a camera before the eyes: it goes down while the page comes up.
    const hand={camera:raised.camera*(1-raised.cuff),cuff:raised.cuff,grab:raised.grab,size}
    if(hidden)suit.hold()
    else suit.hold({...hand,pitch,stone:inside.copy(stone).add(aside)})
    if(!root.visible)return
    // The trunk stands back from what is held before the eye when that is low.
    const {lean,dip,go}=suit.state,tip=lean-.21-.05*go,up=Math.max(hand.camera,hand.cuff),away=.20*up*smooth(.25,1,-pitch)+.05*smooth(.9,1.4,-pitch)
    const C=Math.cos(tip),S=Math.sin(tip),place=([x,y,z])=>[x+eye.x,eye.y+y*C+z*S,eye.z+z*C-y*S+away]
    tool.trunk(self.bones,{hips:place(HIPS),chest:place(CHEST),lean:tip+.03,twist:suit.state.swing*.04*go,feet:suit.feet})
    // Far enough for the whole page to be seen, also on a narrow screen.
    const m=camera.projectionMatrix.elements,read=clamp(Math.max(PAGE.height/2*m[5]/.62,PAGE.width/2*m[0]/.90),.215,.46)
    suit.arms(self.bones,{eye,view,...hand,read,loose:true,drop:clamp(dip,-.02,.2)*.12,jolt,stone:inside.copy(stone).sub(root.position).applyAxisAngle(spare.set(0,1,0),-yaw)})
    page.visible=raised.cuff>.002||shown>0;--shown
    if(page.visible){
      suit.page(self.bones,page);suit.page(suit.skeleton.bones,there);there.updateMatrix();suit.body.updateMatrix()
      lies.multiplyMatrices(suit.body.matrix,there.matrix)
    }
    glass.look(camera)
  }
  const corner=[[-1,1],[1,1],[1,-1],[-1,-1]],ray=v(),from=v(),back=new T.Matrix4()
  return {
    group:root,suit,materials,glass:glass.uniforms,
    // Raises the camera: 0 is out of sight, 1 is before the eye.
    camera(k){asked.camera=clamp(k,0,1)},
    // Raises the left arm and shows a page of about 512 x 640 dots.
    cuff(k,texture=null){
      asked.cuff=clamp(k,0,1)
      // A new page is drawn twice out of sight, so that it is ready when it is wanted.
      if(texture&&texture!==paper.map){shown=2;texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=Math.max(texture.anisotropy,4);paper.map=paper.emissiveMap=texture}
    },
    // The shutter was released: the motor turns the film on, and it can be felt.
    click(){if(!reduced())jolt=1},
    get raised(){return {...raised}},
    // Where the page is now, or null. 'corners' are in the world, from the upper
    // left and on with the clock. at(x,y) takes a place on the screen, both from
    // -1 to 1 with y up, and returns the place on the page from its upper left
    // corner, both from 0 to 1, or null beside it.
    page(){
      if(!root.visible||!page.visible||raised.cuff<.6||!watcher)return null
      // With all that carries them, so that it is right before the next picture is drawn.
      page.updateWorldMatrix(true,false);watcher.updateWorldMatrix(true,false)
      const put=([x,y])=>v().set(x*PAGE.width/2,y*PAGE.height/2,bow(PAGE.width/2)).applyMatrix4(page.matrixWorld)
      return {corners:corner.map(put),at(x,y){
        back.copy(page.matrixWorld).invert()
        from.setFromMatrixPosition(watcher.matrixWorld).applyMatrix4(back)
        ray.set(x,y,.5).unproject(watcher).applyMatrix4(back).sub(from)
        let t=-from.z/ray.z;for(let i=0;i<3;i++)t=(bow(from.x+ray.x*t)-from.z)/ray.z
        const a=(from.x+ray.x*t)/PAGE.width+.5,b=.5-(from.y+ray.y*t)/PAGE.height
        return t>0&&a>=0&&a<=1&&b>=0&&b<=1?[a,b]:null
      }}
    },
    // Takes all of it out of the picture, and brings it back.
    hide(on=true){hidden=on;if(on)root.visible=false},
    // How much of the visor is seen, from 0 to 1.
    strength(k){glass.uniforms.strength.value=clamp(k,0,1)},
    // For film.uniforms.tint: the trace of gold in everything seen through it.
    tint:k=>[1,1-.012*k,1-.045*k],
    update,
    dispose(){watcher?.layers.disable(OWN);bare.remove(root);self.dispose();materials.dispose();blank.dispose();sheet.dispose();glass.dispose();if(mine){moving.remove(suit.body);suit.dispose()}}
  }
}

// The bubble round the visitor's head, as one sheet before the whole picture: its
// rim in the corners, and scratches. A scratch lights up only where it lies across
// the way of the light, so together they stand in arcs round the Sun, and they are
// gone when the Sun is out of sight or behind something.
function visor({T,sun,quality='high'}){
  const size=quality==='low'?256:512,roll=dice(37),marks=new Uint8Array(size*size*4),at=v=>v&size-1
  new Uint32Array(marks.buffer).fill(0xff008080)
  for(let i=0;i<150;i++){
    // Rubbed marks: long faint ones, and many short hairs.
    const long=(i<26?.10+.20*roll():.012+.05*roll()**2)*size,a=roll()*Math.PI,bend=(roll()-.5)*(i<26?.9:.3)/long,power=i<26?.35+.45*roll():.25+.6*roll(),x0=roll()*size,y0=roll()*size
    let x=x0,y=y0,w=a
    for(let s=0;s<long;s+=.7){
      x+=Math.cos(w)*.7;y+=Math.sin(w)*.7;w+=bend*.7
      const k=255*power*Math.sin(Math.PI*s/long)**.6*(.75+.25*Math.sin(s*.31+i)),o=(at(Math.round(y))*size+at(Math.round(x)))*4
      if(k>marks[o+2]){marks[o]=128+127*Math.cos(2*w);marks[o+1]=128+127*Math.sin(2*w);marks[o+2]=k}
    }
  }
  const map=new T.DataTexture(marks,size,size,T.RGBAFormat);map.wrapS=map.wrapT=T.RepeatWrapping;map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.generateMipmaps=true;map.needsUpdate=true
  const uniforms={
    strength:{value:.35},marks:{value:map},shape:{value:new T.Vector2(1,1)},glare:{value:new T.Vector3(0,0,0)},at:{value:new T.Vector3()},
    moonStill:sun.uniforms.moonStill,moonStillFrom:sun.uniforms.moonStillFrom,moonStillSize:sun.uniforms.moonStillSize
  }
  const material=new T.ShaderMaterial({uniforms,transparent:true,depthTest:false,depthWrite:false,
    // What it adds is light. The mark that film.js keeps in alpha stays as it is.
    blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.OneMinusSrcAlphaFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,
    vertexShader:`uniform sampler2D moonStill;uniform mat4 moonStillFrom;uniform vec4 moonStillSize;uniform vec3 at,glare;
      varying vec2 on;varying float open;
      void main(){
        on=position.xy*2.;gl_Position=vec4(on,0.,1.);open=0.;
        if(glare.z>0.){
          // Is the Sun covered where the visitor's head is?
          vec3 p=(moonStillFrom*vec4(at,1.)).xyz;
          for(int i=0;i<8;i++){
            vec2 q=p.xy+vec2(cos(float(i)*2.4),sin(float(i)*2.4))*.05*sqrt(float(i)+.5)/moonStillSize.xy;
            open+=any(lessThan(vec3(q,p.z),vec3(0.)))||any(greaterThan(vec3(q,p.z),vec3(1.,.5,1.)))||p.z-.25/moonStillSize.z<textureLod(moonStill,q,0.).r?.125:0.;
          }
        }
      }`,
    fragmentShader:`uniform sampler2D marks;uniform float strength;uniform vec2 shape;uniform vec3 glare;varying vec2 on;varying float open;
      void main(){
        // The rim leaves the middle of every edge alone.
        float d=pow(pow(abs(on.x),2.7)+pow(abs(on.y),2.7),1./2.7),dark=.62*smoothstep(.99,1.33,d),lit=glare.z*open;
        // Its edge catches a little light, most of it on the side of the Sun.
        vec3 add=vec3(1.,.76,.46)*smoothstep(.016,.0,abs(d-1.19))*(.0015+.022*lit*exp(-.9*length((on-glare.xy)*shape)));
        if(lit>0.){
          vec2 way=(on-glare.xy)*shape;float far=length(way);way/=max(far,1e-3);
          vec4 m=texture2D(marks,on*shape*.42);vec2 lie=m.rg*2.-1.;
          // Across the way of the light: the double angle is that of 'way' turned round.
          float across=max(0.,-dot(normalize(lie+1e-4),vec2(way.x*way.x-way.y*way.y,2.*way.x*way.y)));
          add+=vec3(1.,.90,.74)*(m.b*pow(across,14.)*.16*exp(-far*1.15)+.010*exp(-far*2.2))*lit;
        }
        gl_FragColor=vec4(add*strength,dark*strength);
      }`})
  const mesh=new T.Mesh(new T.PlaneGeometry(1,1),material);mesh.frustumCulled=false;mesh.renderOrder=40
  const way=new T.Vector3(),turned=new T.Quaternion()
  return {
    mesh,uniforms,at:uniforms.at.value,
    look(camera){
      const m=camera.projectionMatrix.elements
      way.copy(sun.direction).applyQuaternion(turned.copy(camera.quaternion).invert())
      uniforms.shape.value.set(m[5]/m[0],1)
      // Gone when the Sun is more than about forty-five degrees from the middle.
      if(way.z<-.5)uniforms.glare.value.set(way.x*m[0]/-way.z,way.y*m[5]/-way.z,smooth(.66,.90,-way.z)*sun.light.g)
      else uniforms.glare.value.z=0
      mesh.visible=uniforms.strength.value>0
    },
    dispose(){map.dispose();material.dispose();mesh.geometry.dispose()}
  }
}
