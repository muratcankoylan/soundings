// What lies underfoot when somebody presses P: the crew's photographs themselves, laid flat
// on the ground that they show. They were made for the map page (site/above.webp and
// site/above-near.webp) and lie on one sheet here, because only one place was left for a
// picture among the sixteen that every phone has. Seen from where its camera stood a piece looks
// like the photograph. As one walks away from there it smears, because that is all that
// this picture knows. Nothing is painted in. witness.js lets a piece appear in the second in which its
// photograph was taken.

// So many rows go to the graphics card in one frame, and so many points stay clear between the two pictures.
const ROWS=128,GAP=16
// The grey of a scan as light, and back: film.js run the other way round.
export const lightOf=v=>{const q=(172*v**(1/.72)+2.5)/175.5;return (q/(1-q))**(1/1.2)}
// The mean grey of all ground within 30 metres of Eagle in these pictures, its shades with it. It gives as much
// light as level soil in the Sun, and never less than LEAST, or nobody could read it after the Sun has gone.
const GREY=147/255,LEAST=.026

export const underfootCode=`
uniform sampler2D seenPhotos;uniform vec4 seenWhole,seenNear,seenEdge;uniform vec3 seenLight;
// One look at the sheet, 'at' in points. Close to the feet a point is as large as a coin or a hand. There
// sixteen of them, weighed by a soft curve, give a soft picture and never squares.
vec2 underfootRead(vec2 at,vec2 dx,vec2 dy){
  vec2 n=vec2(textureSize(seenPhotos,0)),c=vec2(0.);
  float k=smoothstep(.3,1.3,max(dot(dx,dx),dot(dy,dy)));
  if(k>0.)c=k*textureGrad(seenPhotos,at/n,dx/n,dy/n).rg;
  if(k<1.){
    vec2 g=at-.5,i=floor(g),f=g-i,o=1.-f,w0=o*o*o/6.,w1=(4.-6.*f*f+3.*f*f*f)/6.,w3=f*f*f/6.,g0=w0+w1,g1=1.-g0,a=(i-.5+w1/g0)/n,b=(i+1.5+w3/g1)/n;
    c+=(1.-k)*mix(mix(textureLod(seenPhotos,b,0.).rg,textureLod(seenPhotos,vec2(a.x,b.y),0.).rg,g0.x),mix(textureLod(seenPhotos,vec2(b.x,a.y),0.).rg,textureLod(seenPhotos,a,0.).rg,g0.x),g0.y);
  }
  return c;
}
bool underfootIn(vec2 q,vec2 size){return all(greaterThan(q,vec2(0.)))&&all(lessThan(q,size));}
// The light of the photograph that lies at p, and how far it covers the ground there. The finer picture
// lies over the coarse one, and on the sheet it is turned by a quarter.
vec4 underfoot(vec2 p,vec2 dx,vec2 dy){
  vec2 c=vec2(0.),q=(p-seenNear.xy)*seenNear.z;
  if(seenNear.w>0.&&underfootIn(q,seenEdge.zw))c=seenNear.w*underfootRead(q.yx+vec2(0.,seenEdge.y+${GAP.toFixed(1)}),dx.yx*seenNear.z,dy.yx*seenNear.z);
  q=(p-seenWhole.xy)*seenWhole.z;
  if(c.y<.998&&underfootIn(q,seenEdge.xy))c+=(1.-c.y)*underfootRead(q,dx*seenWhole.z,dy*seenWhole.z);
  // The film's curve backwards: so a grey leaves the film as it came into it.
  float v=clamp(c.x/max(c.y,1e-4),0.,.86),l=(172.*pow(v,1.38889)+2.5)/175.5;
  return vec4(seenLight*pow(l/(1.-l),.83333),c.y);
}
`

// 'flat' comes with the kit, because no file of this folder asks for anything over the
// network: table() says what the pictures are, picture(one) brings one of them, unpacked.
// 'laid' hears of the table when the first of them lies there.
export function createUnderfoot({T,renderer,uniforms,quality='high',flat=null,issue=console.warn,laid=()=>{}}){
  const {seenPhotos,seenWhole,seenNear,seenEdge,seenLight,soil}=uniforms
  let state=flat?'asleep':'none',table=null,sheet=null,coming=false,fine=false,fade=null,gone=false
  const jobs=[],stage=new T.Scene(),view=new T.Camera(),paper={value:null},part={value:new T.Vector3()}
  // Prints a strip onto the sheet: grey times cover, and cover. 'part' says where, and whether it is turned.
  const quad=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms:{paper,part},depthTest:false,depthWrite:false,toneMapped:false,blending:T.NoBlending,
    vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:'uniform sampler2D paper;uniform vec3 part;void main(){ivec2 p=ivec2(gl_FragCoord.xy-part.xy);vec4 c=texelFetch(paper,part.z>.5?p.yx:p,0);gl_FragColor=vec4(dot(c.rgb,vec3(.299,.587,.114)),c.a,0.,1.);}'}))
  quad.frustumCulled=false;stage.add(quad)
  // The card is left as it was.
  function upon(draw){
    const target=renderer.getRenderTarget(),auto=renderer.autoClear
    renderer.autoClear=false;renderer.setRenderTarget(sheet);const done=draw();renderer.setRenderTarget(target);renderer.autoClear=auto
    return done
  }
  // The coarse picture lies at the top of the sheet and the finer one under it, if there is room for one and somebody wants it.
  function spread(){
    const size=({box:[a,b,c,d],perMetre:k})=>[Math.round((c-a)*k),Math.round((d-b)*k)],{whole,near}=table,[w,h]=size(whole),[n,m]=quality!=='low'&&!flat.lean&&near?size(near):[0,0]
    const wide=Math.max(w,m),high=h+(n?GAP+n:0),most=renderer.capabilities.maxTextureSize
    if(Math.max(wide,high)>most)throw Error(`they need ${wide} by ${high} points, and this graphics card takes ${most}`)
    sheet=new T.WebGLRenderTarget(wide,high,{format:T.RGFormat,type:T.UnsignedByteType,depthBuffer:false,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter,magFilter:T.LinearFilter,
      anisotropy:Math.min(renderer.capabilities.getMaxAnisotropy(),{high:16,medium:8,low:4}[quality])})
    seenEdge.value.set(w,h,n,m);seenWhole.value.set(whole.box[0],whole.box[1],whole.perMetre,1);seenNear.value.set(...n?[near.box[0],near.box[1],near.perMetre]:[0,0,1],0)
    const was=new T.Color(),alpha=renderer.getClearAlpha();renderer.getClearColor(was)
    // Its smaller copies are made once, when a picture is all there.
    sheet.texture.mipmapsAutoUpdate=false
    return upon(()=>{renderer.setClearColor(0,0);renderer.clear();renderer.setClearColor(was,alpha);return renderer.compileAsync(stage,view)})
  }
  function* print(bitmap,turned){
    const {width,height}=bitmap,canvas=document.createElement('canvas'),pen=canvas.getContext('2d'),strip=new T.Texture(canvas),top=turned?seenEdge.value.y+GAP:0
    canvas.width=width;canvas.height=ROWS;pen.globalCompositeOperation='copy'
    strip.flipY=false;strip.generateMipmaps=false;strip.minFilter=strip.magFilter=T.NearestFilter;strip.premultiplyAlpha=true
    try{
      for(let y=0;y<height;y+=ROWS){
        const rows=Math.min(ROWS,height-y)
        pen.drawImage(bitmap,0,-y);strip.needsUpdate=true;paper.value=strip
        if(turned){part.value.set(y,top,1);sheet.viewport.set(y,top,rows,width)}else{part.value.set(0,y,0);sheet.viewport.set(0,y,width,rows)}
        sheet.texture.mipmapsAutoUpdate=y+rows>=height
        upon(()=>renderer.render(stage,view));yield
      }
    }finally{strip.dispose();canvas.width=canvas.height=0;paper.value=null}
  }
  // Whatever happens, an unpacked picture is closed again: it takes four bytes for each of its points.
  async function fetched(one,turned,done){
    const bitmap=await flat.picture(one),close=()=>bitmap.close?.()
    if(gone)close();else jobs.push({work:print(bitmap,turned),close,done})
  }
  async function bring(){
    if(state!=='here'){
      state='coming';table=await flat.table();if(gone)return
      await spread();if(gone)return
      await fetched(table.whole,false,()=>{seenPhotos.value=sheet.texture;state='here';laid(table)})
    }
    if(seenEdge.value.z&&!fine&&!gone)await fetched(table.near,true,()=>{fine=true;fade=0})
  }
  function drop(){sheet?.dispose();sheet=null}
  // A photograph is as bright as level soil that the Sun lights now, seen across the Sun from thirty degrees above
  // (moonSoil in regolith.js). At night and while the Sun goes it keeps a light of its own, like a slide on a
  // table, and the blue that film.js lays over a night is taken out of it.
  function shine({direction,light},{dusk=0}){
    const up=Math.max(0,direction.y),lit=Math.max(LEAST,.5*soil.value.g*light.g*(2*up/(up+.5))**.55)/lightOf(GREY),blue=.55*dusk,back=(v,tint)=>lit*(v-blue*tint)/(1-blue)
    seenLight.value.setRGB(back(1.016,.80),lit,back(.971,1.34))
  }
  return {
    get state(){return state},get table(){return table},
    // Whether anything of it is still on its way.
    get busy(){return coming||jobs.length>0||fade!==null},
    // P was pressed. What did not come the last time is asked for again.
    start(){
      if(!flat||coming||jobs.length)return
      coming=true
      bring().catch(error=>{
        if(gone)return
        // The coarse one may be here already, or on its way onto the sheet. Then it stays.
        if(state==='coming'&&!jobs.length){state='asleep';drop()}
        issue('The photographs on the ground: '+(error?.message??error))
      }).finally(()=>{coming=false})
    },
    // One strip in a frame, and the light of the hour.
    step(dt,{reduced=false,sun=null,sky={}}={}){
      if(sun)shine(sun,sky)
      const job=jobs[0]
      if(job?.work.next().done){jobs.shift();job.close();job.done()}
      if(fade!==null){fade=reduced?1:Math.min(1,fade+dt/1.4);seenNear.value.w=fade;if(fade===1)fade=null}
    },
    dispose(){
      gone=true;for(const {work,close} of jobs.splice(0)){work.return();close()}
      drop();quad.geometry.dispose();quad.material.dispose();seenPhotos.value=null
    }
  }
}
