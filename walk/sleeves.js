// The shaded side faces -Z. The opening faces +Z and rakes the wall.
// Keep the lamp centres from the original light bake. All dimensions in m.
export function housings(layout,T,{iron,steel,bronze,place,shim,stud}){
  for(const b of layout.parts){
    if(b.name==='Column'){
      // The existing bronze hex heads bear against the steel washers.
      const [x,,z]=b.p,sign=Math.sign(x)
      for(const y of [1.48,3.63,5.12])for(const edge of [-1,1]){
        const washer=new T.CylinderGeometry(.032,.034,.012,10).toNonIndexed()
        place(steel,washer.rotateZ(Math.PI/2),x-.398*sign,y,z+edge*.149)
      }
    }
    if(b.name!=='Wall shade')continue
    const [x,y,z]=b.p,sign=Math.sign(x)
    // Side returns bridge the rolled service cover and the original back.
    for(const edge of [-1,1])
      shim(iron,x+.121*edge,y,z-.041,.018,1.25,.052)
    shim(steel,x,y,z-.058,.226,.658,.011)
    for(const end of [-1,1]){
      const foot=y+.52*end
      // Transfer the load through the void behind the back to a bearing
      // pad on the stone. A pair of stand-offs keeps the housing plumb.
      shim(steel,7.989*sign,foot,z,.022,.112,.148)
      shim(iron,7.833*sign,foot,z,.306,.042,.064)
      const cap=y+end*.585
      shim(iron,x,cap,z-.048,.253,.086,.05)
      // Lapped sheet lips. The openings have a 31 mm deep dark return.
      for(let row=0;row<6;row++){
        const fold=new T.BoxGeometry(.226,.032,.008).toNonIndexed()
        place(steel,fold.rotateX(-.52),x,y+end*(.351+row*.034),z-.058)
      }
      for(const side of [-1,1]){
        const sx=x+.079*side
        stud(bronze,sx,cap,z-.076,.011,.009,'z')
        shim(iron,sx,cap,z-.081,.014,.002,.002)
      }
      // Ceramic seat and retaining ferrule bear on a folded angle.
      const tubeX=7.48*sign
      const socketY=2.12+end*.538
      shim(steel,tubeX,socketY,z+.062,.079,.053,.056)
      const seat=new T.CylinderGeometry(.044,.044,.06,16).toNonIndexed()
      place(iron,seat,tubeX,socketY,z+.09)
      const lip=new T.CylinderGeometry(.047,.047,.012,16).toNonIndexed()
      place(bronze,lip,tubeX,2.12+end*.508,z+.09)
    }
  }
}

export function sleeves(T,scene,layout,merge){
  const rods=[]
  for(const lamp of layout.emitters){
    if(lamp.name!=='Raking filament')continue
    const tube=new T.CylinderGeometry(.032,.032,lamp.d[1],24,1,true).toNonIndexed()
    rods.push(tube.translate(...lamp.p))
  }
  if(rods.length!==6)throw Error('Review glass seats')
  const material=new T.ShaderMaterial({
    vertexShader:`
      varying vec2 tex;
      varying vec3 P,N;
      void main(){
        tex=uv;
        P=(modelMatrix*vec4(position,1.)).xyz;
        N=normal;
        gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
      }`,
    fragmentShader:`
      varying vec2 tex;
      varying vec3 P,N;
      void main(){
        float cosine=clamp(dot(normalize(N),normalize(cameraPosition-P)),0.,1.);
        // Prismatic longitudinal ribs fall back to the mean when their
        // angular spacing drops below two picture samples per period.
        float phase=tex.x*24.;
        float rib=cos(phase*6.2831853)*(1.-smoothstep(.22,.5,fwidth(phase)));
        float falloff=smoothstep(.002,.065,min(tex.y,1.-tex.y));
        vec3 opal=vec3(.96,.68,.363)*(.43+.40*cosine+.10*rib);
        vec3 glint=vec3(.28,.24,.19)*pow(1.-cosine,4.);
        gl_FragColor=vec4(mix(.10*opal,opal,falloff)+glint,1.);
        #include <colorspace_fragment>
      }`
  })
  const mesh=new T.Mesh(merge(rods),material)
  mesh.name='Prismatic sleeves'
  scene.add(mesh)
}
