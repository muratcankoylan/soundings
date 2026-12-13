// One draw per rotating assembly. Axis +Z, metres in each wheel's frame.
// The winding pack and cut-through flanges stay in phase during replay.
const tau=Math.PI*2
const colors=[
  [0x282622,.42,.54], // back flange
  [0x714434,.19,.43], // magnetic stock
  [0xc2b5a1,.73,.29], // machined alloy
  [0xe5b07f,.84,.27], // recessed chuck
  [0x1c1c19,.04,.57], // lock and punch
  [0xe8d9bc,.41,.38], // satin spoke face
]
export function wheelGeometry(T,radius){
  const points=[],normals=[],tones=[],properties=[],indices=[]
  const swatch=colors.map(([hex])=>new T.Color(hex))
  const scratch=new T.Vector3()
  function vertex(position,n,k){
    const c=swatch[k]
    points.push(...position);normals.push(n.x,n.y,n.z)
    tones.push(c.r,c.g,c.b);properties.push(colors[k][1],colors[k][2],k)
  }
  function mount(g,k,x,y,z){
    const base=points.length/3
    const {position,normal}=g.attributes
    for(let i=0;i<position.count;i++){
      scratch.fromBufferAttribute(normal,i)
      vertex([x+position.getX(i),y+position.getY(i),z+position.getZ(i)],scratch,k)
    }
    for(const i of g.index.array)indices.push(base+i)
    g.dispose()
  }
  function turn(m,z,r,d,n=64,x=0,y=0){
    mount(new T.CylinderGeometry(r,r,d,n).rotateX(Math.PI/2),m,x,y,z)
  }
  function bead(m,z,r,t){
    mount(new T.TorusGeometry(r,t,6,80),m,0,0,z)
  }
  turn(0,0,.145,.012)
  turn(1,.018,radius,.036,96)
  bead(2,.039,.142,.0059)
  bead(3,.044,.144,.0012)
  bead(2,.042,.136,.0023)
  // A web with a pierced, tapered slot. The hole and rim are real edges
  // so the oxidised winding below is visible at oblique angles.
  const outside=[[.036,-.021],[.056,-.019],[.114,-.012],[.140,-.019],
                 [.140,.019],[.114,.012],[.056,.019],[.036,.021]]
  const hole=[[.057,-.004],[.063,-.009],[.109,-.006],[.117,-.002],
              [.117,.002],[.109,.006],[.063,.009],[.057,.004]]
  const A=new T.Vector3(),B=new T.Vector3()
  function face(a,b,c,d,m){
    const start=points.length/3
    const n=A.fromArray(b).sub(B.fromArray(a))
    n.cross(B.fromArray(c).sub(scratch.fromArray(a))).normalize()
    for(const p of [a,b,c,d])vertex(p,n,m)
    indices.push(start,start+1,start+2,start+2,start+3,start)
  }
  for(let i=0;i<5;i++){
    const a=tau*i/5,s=Math.sin(a),c=Math.cos(a)
    function point([x,y],z){
      return [c*x-s*y,s*x+c*y,z]
    }
    for(let j=0;j<8;j++){
      const h=(j+1)%8
      const p=point(outside[j],.045),q=point(outside[h],.045)
      const u=point(hole[j],.045),v=point(hole[h],.045)
      const p0=point(outside[j],.038),q0=point(outside[h],.038)
      const u0=point(hole[j],.038),v0=point(hole[h],.038)
      face(p,q,v,u,5)
      face(p0,u0,v0,q0,0)
      face(p0,q0,q,p,2)
      face(v0,u0,u,v,2)
    }
    turn(0,.045,.0055,.002,20,.049*c,.049*s)
    turn(3,.047,.004,.003,12,.049*c,.049*s)
    turn(0,.045,.0037,.002,18,.129*c,.129*s)
  }
  turn(2,.044,.043,.013)
  bead(0,.05,.04,.003)
  bead(3,.051,.033,.0018)
  turn(4,.054,.027,.014)
  turn(3,.062,.017,.007,36)
  turn(0,.066,.009,.004,12)
  const g=new T.BufferGeometry()
  for(const [key,values] of [['position',points],['normal',normals],['tone',tones],['stock',properties]])
    g.setAttribute(key,new T.Float32BufferAttribute(values,3))
  g.setIndex(indices)
  return g
}

export function reelStock(T,skin,grounds){
  return new T.ShaderMaterial({
    uniforms:{micro:{value:skin.nor_gl},grain:{value:skin.diff}},
    vertexShader:`
      varying vec3 world,N,metal,base,local;
      varying vec3 tangent;
      attribute vec3 stock,tone;
      void main(){
        world=(modelMatrix*vec4(position,1.)).xyz;
        local=position;
        N=mat3(modelMatrix)*normal;
        metal=stock;base=tone;
        tangent=mat3(modelMatrix)*vec3(-position.y,position.x,0.);
        gl_Position=projectionMatrix*viewMatrix*vec4(world,1.);
      }`,
    fragmentShader:grounds+`
      uniform sampler2D micro,grain;
      varying vec3 world,N,metal,base,local,tangent;
      void main(){
        vec3 v=normalize(cameraPosition-world);
        float radius=length(local.xy);
        vec3 t=tangent/max(.001,radius);
        vec2 uv=.5+local.xy*.82;
        vec3 fleck=texture2D(grain,uv).rgb;
        vec2 bump=texture2D(micro,uv).xy*2.-1.;
        vec3 n=normalize(N+.145*(t*bump.x+cross(N,t)*bump.y));
        vec3 r=reflect(-v,n);
        float metalness=metal.x,rough=metal.y;
        vec3 warm=vec3(1.,.74,.51),cool=vec3(.57,.74,1.);
        vec3 pigment=base*clamp(vec3(.78)+fleck*1.38,.82,1.14);
        float rim=pow(1.-clamp(dot(n,v),0.,1.),4.);
        // Rear inspection strip catches rims and shoulders. A broad
        // return from the overhead rafters models the satin front.
        vec3 lamp=normalize(vec3(2.36,1.775,1.003)-world);
        vec3 key=normalize(vec3(.51,.87,.54));
        vec3 fill=vec3(.25,.23,.205)+.42*warm*max(dot(key,n),0.);
        fill+=1.4*warm*max(dot(n,lamp),0.);
        vec3 f=mix(mix(vec3(.04),pigment,metalness),vec3(.83),rim);
        float cut=pow(abs(dot(t,normalize(key+v))),2.);
        vec3 sheen=fixtures(world,r,rough)*.65;
        sheen+=warm*(.09+.47*exp(-cut*12.))*max(dot(n,key),0.);
        sheen+=cool*(.13+.14*n.y)+warm*.57*pow(max(dot(r,lamp),0.),14.);
        vec3 c=pigment*(1.-metalness)*fill+f*sheen;
        // Radial machining and winding lines fade before aliasing. The
        // latter are grouped bands, never individual sample positions.
        float line=radius*1800.;
        float visibility=1.-smoothstep(.7,3.1,fwidth(line));
        float shade=1.-.43*exp(-abs(radius-.043)*108.);
        if(abs(metal.z-1.)<.2){
          float th=atan(local.y,local.x);
          float spoke=radius*abs(sin(2.5*th))*.4;
          shade*=.62+.38*smoothstep(.009,.025,spoke);
          c*=.94+.21*cos(line)*visibility;
        }
        if(abs(metal.z-2.)<.2)c*=1.+.08*cos(line)*visibility;
        gl_FragColor=vec4(c*shade,1.);
        #include <colorspace_fragment>
      }`
  })
}
