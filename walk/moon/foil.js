// What the lander is covered with: film, foil, blankets, thin sheet and paint.
// The big folds belong to whoever builds the shapes. Everything smaller than a
// hand is painted here, as the tilt of the surface, so that a mirror breaks up
// the way the real one did.
//
// Photographed: how creases, pleats, tape, rivets and tints look, in AS11-40-5862,
// 5863 and 5866 (film on the faces), 5897 and 5899 (wraps and tape), 5900, 5915,
// 5922, 5924 and 5927 (blankets, plates, legs).
// Estimated: every reflectance. Each was set so that the covering stands to the
// sunlit ground beside it as in those frames, seen through the same film curve.
// That is good to about a third. Nobody has published measurements of these surfaces.
// Reconstructed: where each single crease, pleat and rivet lies.
import {dice} from './frame.js'

const {PI,abs,exp,min,max,sin,cos}=Math
// linear reflectance, metal, roughness, then what else is special:
//   relief   which of the squares below, and how strongly it is tilted
//   size     stretches that square across and along
//   fine     strength of small crinkles on top
//   film     1 when the light passes through amber film on its way in and out
//   mark     what the painted marks are made of: tape, or the heads of rivets
//   heat     metres from one tint of a heated metal to the next
//   dust     how high the soil has settled, in metres, and how thickly
//   worn     how uneven the tone is
//   fold     how far its creases stand in each other's way
//   soft     how much it bends slowly
//   clear    how much of what lies behind shows through
const amber=[.62,.13,.06],steel=[.42,.4,.38]
const looks={
  kapton_amber:[.83,.36,.18,1,.075,{relief:'film',tilt:1.05,fine:.1,film:1,fold:.42,soft:.03}],
  kapton_copper:[.80,.33,.24,1,.11,{relief:'film',tilt:.85,size:[.55,1.5],fine:.3,film:1,fold:.42,soft:.03}],
  kapton_gold:[.9,.57,.25,1,.14,{relief:'crumple',tilt:1.15,size:[.8,2.1],film:.2,dust:[.35,.35],fold:.36}],
  pad_gold:[.9,.56,.25,1,.16,{relief:'crumple',tilt:1.05,size:[1.3,1.3],film:.2,dust:[.20,.6],fold:.36}],
  foil_silver:[.8,.79,.78,1,.15,{relief:'crumple',tilt:1.2,size:[1,1.3],fine:.3,fold:.3,soft:.04}],
  strut_silver_banded:[.78,.77,.76,1,.15,{relief:'wrap',tilt:1.05,fine:.24,mark:amber,markRough:.2,fold:.14,soft:.03}],
  blanket_grey_q3:[.037,.0365,.039,0,.78,{relief:'cloth',tilt:.65,worn:.10,soft:.05}],
  blanket_grey_q2:[.026,.0255,.0275,0,.74,{relief:'cloth',tilt:.75,worn:.14,soft:.05}],
  strut_sleeve_grey:[.028,.0275,.03,0,.72,{relief:'cloth',tilt:.45,size:[.6,.6],worn:.14}],
  inconel_black:[.030,.029,.031,0,.48,{relief:'sheet',tilt:1,mark:steel,worn:.16}],
  inconel_dark:[.060,.054,.051,.3,.48,{relief:'sheet',tilt:.8,mark:steel,worn:.22}],
  columbium_bell:[.1,.09,.095,.2,.62,{relief:'cloth',tilt:.06,worn:.16}],
  panel_tan:[.335,.29,.225,0,.45,{relief:'sheet',tilt:1.3,mark:[.42,.38,.33],worn:.06}],
  panel_lavender:[.039,.037,.0415,0,.5,{relief:'sheet',tilt:1.3,mark:steel,worn:.1}],
  panel_pale:[.215,.207,.175,0,.55,{relief:'sheet',tilt:1.6,mark:[.17,.17,.18],worn:.05}],
  deflector_sheet:[.028,.027,.0275,0,.75,{relief:'cloth',tilt:.55,size:[.6,.35],worn:.12}],
  aluminium_grey:[.5,.49,.48,.8,.4,{relief:'cloth',tilt:.05,worn:.1}],
  white_paint:[.72,.72,.69,0,.55,{relief:'cloth',tilt:.06,worn:.05}],
  decal_white:[.72,.71,.67,0,.55,{relief:'cloth',tilt:.10,worn:.03}],
  plaque_steel:[.55,.54,.52,1,.3,{relief:'cloth',tilt:.02,worn:.08,fold:.05}],
  rcs_nozzle:[.42,.34,.3,.95,.3,{relief:'cloth',tilt:.05,heat:.145,worn:.1,fold:.05}],
  window_glass:[.38,.37,.62,1,.05,{relief:'film',tilt:.03,fold:.05,clear:.55}],
  cabin_dark:[.02,.02,.02,0,.9,{relief:'cloth',tilt:.3}],
  bay_interior_white:[.25,.246,.234,0,.6,{relief:'cloth',tilt:.2,worn:.1}],
  antenna_dark:[.06,.055,.055,0,.55,{relief:'cloth',tilt:.08,worn:.15}],
  antenna_grey:[.1,.09,.095,0,.55,{relief:'cloth',tilt:.08,worn:.12}]
}
export const names=Object.keys(looks)

// A square of covering, 'wide' by 'tall' metres, as the tilt of its surface at
// every point. It wraps round at all four edges. Tilts are whole numbers, 4096
// for a slope of 45 degrees: a browser is quicker with those in code it has just
// met. The working memory is shared, so finish one square before the next.
const ONE=4096,SIZE=512,LAST=SIZE-1,ALL=SIZE*SIZE
const root=Uint8Array.from({length:4096},(_,i)=>min(255,255*Math.sqrt(i/4096)))
let desk=null
function slate(wide,tall,seed){
  desk??=[Int16Array,Int16Array,Uint8Array,Int32Array].map(A=>new A(ALL))
  const [x,y,mark,spread]=desk.map(a=>a.fill(0)),roll=dice(seed),odd=()=>roll()*2-1,X=SIZE/wide,Y=SIZE/tall
  const fill=(k,row,n,dx,dy)=>{for(;n>0;n--,k++){const i=row+(k&LAST);x[i]+=dx;y[i]+=dy}}
  // Stiff film creases into flat faces with straight edges. A flat face has one
  // tilt, so it is one number filled into a triangle. 'most' keeps thin slivers
  // from standing up steeper than all the others.
  function face(ax,ay,ah,bx,by,bh,cx,cy,ch,most){
    const p=bx-ax,q=by-ay,r=bh-ah,s=cx-ax,t=cy-ay,u=ch-ah,area=p*t-s*q
    if(area<1e-9&&area>-1e-9)return
    const dx=max(-most,min(most,(u*q-r*t)/area))*ONE|0,dy=max(-most,min(most,(s*r-p*u)/area))*ONE|0
    // From here on in pixels, corners in order from top to bottom, so that two
    // faces that share an edge agree on it.
    let x0=ax*X-.5,y0=ay*Y-.5,x1=bx*X-.5,y1=by*Y-.5,x2=cx*X-.5,y2=cy*Y-.5,h
    if(y1<y0){h=x0;x0=x1;x1=h;h=y0;y0=y1;y1=h}
    if(y2<y1){h=x1;x1=x2;x2=h;h=y1;y1=y2;y2=h;if(y1<y0){h=x0;x0=x1;x1=h;h=y0;y0=y1;y1=h}}
    const long=(x2-x0)/(y2-y0),upper=(x1-x0)/(y1-y0),lower=(x2-x1)/(y2-y1)
    for(let j=Math.ceil(y0);j<y2;j++){
      const f=x0+(j-y0)*long,g=j<y1?x0+(j-y0)*upper:x1+(j-y1)*lower,from=Math.ceil(min(f,g))
      fill(from,(j&LAST)*SIZE,Math.ceil(max(f,g))-from,dx,dy)
    }
  }
  return {
    x,y,mark,roll,odd,
    // Corners pushed up and down at random, with two flat faces between four of
    // them. 'live' says how much is going on at a place, 0 to 1.
    net(a,b,steep,live,loose=.36){
      const w=wide/a,t=tall/b,rise=steep*min(w,t),most=steep*1.6,px=[],py=[],ph=[]
      for(let j=0,k=0;j<b;j++)for(let i=0;i<a;i++,k++){px[k]=(i+.5+loose*odd())*w;py[k]=(j+.5+loose*odd())*t;ph[k]=rise*odd()*(live?live(px[k],py[k]):1)}
      for(let j=0;j<b;j++)for(let i=0;i<a;i++){
        const I=(i+1)%a,J=(j+1)%b,r=I?0:wide,d=J?0:tall,k=j*a+i,m=j*a+I,o=J*a+I,q=J*a+i
        const K=[px[k],py[k],ph[k]],M=[px[m]+r,py[m],ph[m]],O=[px[o]+r,py[o]+d,ph[o]],Q=[px[q],py[q]+d,ph[q]]
        if(roll()<.5){face(...K,...M,...O,most);face(...K,...O,...Q,most)}else{face(...K,...M,...Q,most);face(...M,...O,...Q,most)}
      }
    },
    // One pleat: a straight ridge that runs out at both ends. 'turn' is its way in
    // radians from u toward v, 'peak' where along it it stands highest.
    pleat(a,b,turn,long,broad,steep,peak=.4,bend=0,steps=2){
      let lx=a,ly=b,mx=a,my=b,rx=a,ry=b,mh=0
      for(let k=1;k<=steps;k++){
        const f=k/steps,g=f<peak?f/peak:(1-f)/(1-peak+1e-6),way=turn+bend*(f-.5),c=cos(way),s=sin(way),half=broad*.5*(k===steps?.02:.3+.7*g)
        a+=c*long/steps;b+=s*long/steps
        const h=steep*half*g,Lx=a-s*half,Ly=b+c*half,Rx=a+s*half,Ry=b-c*half
        face(lx,ly,0,mx,my,mh,a,b,h,.9);face(lx,ly,0,a,b,h,Lx,Ly,0,.9)
        face(mx,my,mh,rx,ry,0,Rx,Ry,0,.9);face(mx,my,mh,Rx,Ry,0,a,b,h,.9)
        lx=Lx;ly=Ly;mx=a;my=b;rx=Rx;ry=Ry;mh=h
      }
    },
    // A crease has a small radius. This also takes the steps out of slanting edges.
    round(){
      let up=new Int16Array(SIZE),here=new Int16Array(SIZE),down=new Int16Array(SIZE);const first=new Int16Array(SIZE)
      const across=(g,row,to)=>{for(let i=0;i<SIZE;i++)to[i]=g[row+(i-1&LAST)]+2*g[row+i]+g[row+(i+1&LAST)]>>2}
      const along=(g,row,a,b,c)=>{for(let i=0;i<SIZE;i++)g[row+i]=a[i]+2*b[i]+c[i]>>2}
      for(const g of [x,y]){
        across(g,LAST*SIZE,up);across(g,0,here);first.set(here)
        for(let j=0;j<SIZE;j++){
          if(j<LAST)across(g,(j+1)*SIZE,down);else down.set(first)
          along(g,j*SIZE,up,here,down)
          const old=up;up=here;here=down;down=old
        }
      }
    },
    // The same square at every smaller size. What gets too small to be seen as a
    // tilt is kept as a spread, and the shader turns that into roughness.
    levels(){
      const out=[]
      const first=(to,k,end)=>{for(let o=k*4;k<end;k++,o+=4){const a=x[k],b=y[k];spread[k]=a*a+b*b;to[o]=128+(a*127>>12);to[o+1]=128+(b*127>>12);to[o+3]=mark[k]}}
      const next=(to,k,end)=>{for(let o=k*4;k<end;k++,o+=4){const a=x[k],b=y[k],s=spread[k]-a*a-b*b>>12;to[o]=128+(a*127>>12);to[o+1]=128+(b*127>>12);to[o+2]=root[s<0?0:s>4095?4095:s];to[o+3]=mark[k]}}
      // Each smaller copy takes the place of the one before.
      const halve=(k,a,size,end)=>{
        for(;k<end;k++,a+=2){
          const b=a+1,c=a+size,d=c+1
          x[k]=x[a]+x[b]+x[c]+x[d]>>2;y[k]=y[a]+y[b]+y[c]+y[d]>>2;mark[k]=mark[a]+mark[b]+mark[c]+mark[d]>>2
          spread[k]=(spread[a]>>2)+(spread[b]>>2)+(spread[c]>>2)+(spread[d]>>2)
        }
      }
      for(let size=SIZE;;size>>=1){
        const data=new Uint8ClampedArray(size*size*4),half=size>>1
        for(let j=0;j<size;j++)(size===SIZE?first:next)(data,j*size,(j+1)*size)
        out.push({data,width:size,height:size})
        if(size===1)return out
        for(let j=0;j<half;j++)halve(j*half,2*j*size,size,(j+1)*half)
      }
    }
  }
}

const paint={
  // Aluminised film on the faces: taut, almost flat, with a few hard pleats that
  // run out from the points where it is tied down.
  film(){
    const s=slate(1.28,1.28,11),{roll,odd}=s
    s.net(6,5,.10,null,.42);s.net(16,11,.05)
    for(let i=0;i<11;i++){
      const a=roll()*1.28,b=roll()*1.28,way=odd()*PI,open=.5+1.5*roll(),many=4+roll()*6|0
      for(let k=0;k<many;k++)s.pleat(a,b,way+open*((k+.5*roll())/many-.5),.10+.26*roll(),.012+.022*roll(),.12+.26*roll(),.25+.3*roll(),.3*odd())
    }
    for(let i=0;i<26;i++)s.pleat(roll()*1.28,roll()*1.28,PI/2+odd()*.9,.2+.4*roll(),.006+.01*roll(),.08+.14*roll(),.4,.5*odd(),4)
    s.round()
    return {wide:1.28,tall:1.28,levels:s.levels()}
  },
  // Thin foil that was crumpled by hand, pulled straight again and gathered:
  // smooth stretches, and fans of narrow pleats that run mostly along v.
  crumple(){
    const W=.42,s=slate(W,W,23),{roll,odd}=s,busy=(a,b)=>.5+.5*sin(a*30+2*sin(b*15))*sin(b*30+1)
    s.net(6,4,.15,null,.42);s.net(13,9,.13,(a,b)=>.3+.7*busy(a,b));s.net(36,26,.17,(a,b)=>max(0,busy(a,b)*1.6-.65))
    for(let i=0;i<17;i++){
      const a=roll()*W,b=roll()*W,way=(roll()<.5?-PI:PI)/2+odd()*.35,open=.4+.9*roll(),many=9+roll()*11|0
      for(let k=0;k<many;k++)s.pleat(a+odd()*.05,b+odd()*.012,way+open*((k+roll())/many-.5),.03+.12*roll()**1.6,.003+.007*roll(),.22+.45*roll(),.15+.3*roll(),.6*odd(),3)
    }
    s.round()
    return {wide:W,tall:W,levels:s.levels()}
  },
  // Foil wrapped round a strut and tied with tape. u runs round, v along.
  wrap(){
    const W=.6,H=.92,s=slate(W,H,31),{roll,odd,y,mark}=s
    const bands=[[.05,.034],[.26,.046],[.50,.032],[.725,.05]]
    const away=(b,at)=>((b-at)%H+H*1.5)%H-H/2
    s.net(5,8,.07);s.net(13,20,.10,(a,b)=>max(...bands.map(([at,broad])=>exp(-max(0,abs(away(b,at))-broad/2)/.03))))
    for(const [at,broad] of bands){
      for(let i=0;i<64;i++){const side=roll()<.5?-1:1;s.pleat(roll()*W,at+side*broad*.4,side*PI/2+odd()*.3,.03+.13*roll()**1.4,.006+.011*roll(),.25+.45*roll(),.14,.4*odd())}
      for(let i=0;i<70;i++)s.pleat(roll()*W,at+broad*.42*odd(),PI/2*(roll()<.5?1:-1)+odd()*1.1,.008+.02*roll(),.002+.003*roll(),.3+.3*roll(),.5,odd())
    }
    s.round()
    // The foil is drawn in where the tape holds it, and the edge of a torn tape wanders.
    for(const [at,broad] of bands){
      const cell=H/SIZE,edges=[0,1].map(()=>{const e=new Int16Array(SIZE);let h=0;for(let i=0;i<SIZE;i++){h=h*.9+odd()*.0007;e[i]=(h+.0016*sin(i/SIZE*PI*6+at*50))/.0018*255}return e})
      for(let j=Math.floor((at-.13)/cell);j*cell<at+.13;j++){
        const d=(j+.5)*cell-at,out=abs(d)-broad/2,row=(j&LAST)*SIZE,edge=edges[d<0?0:1],pull=out>0?.2*Math.sign(d)*exp(-out/.026)*ONE|0:0,on=-out/.0018*255|0
        if(pull)for(let i=0;i<SIZE;i++)y[row+i]-=pull
        if(out<.006)for(let i=0;i<SIZE;i++){const t=on+edge[i];if(t>0)mark[row+i]=t>255?255:t}
      }
    }
    return {wide:W,tall:H,levels:s.levels()}
  },
  // The dull outer side of a blanket of many layers: like paper that was folded
  // small once, then hung up.
  cloth(){
    const W=1.1,s=slate(W,W,47),{roll,odd}=s,busy=(a,b)=>.5+.5*sin(a*11.42+1.3*sin(b*11.42))*sin(b*5.71+2)
    s.net(6,6,.10,null,.42);s.net(17,15,.08,(a,b)=>.2+.8*busy(a,b));s.net(46,40,.09,(a,b)=>max(0,busy(a,b)*1.6-.6))
    for(let i=0;i<44;i++)s.pleat(roll()*W,roll()*W,(roll()<.6?PI/2:0)+odd()*.5,.1+.35*roll(),.008+.016*roll(),.10+.16*roll(),.3+.4*roll(),.5*odd(),3)
    for(let i=0;i<70;i++)s.pleat(roll()*W,roll()*W,odd()*PI,.06+.3*roll()**2,.004+.004*roll(),.2+.25*roll(),.5,.4*odd(),3)
    s.round()
    return {wide:W,tall:W,levels:s.levels()}
  },
  // Thin sheet on a frame, overlapping along both edges of the square, with a
  // rivet every 31 mm. Some rivets are still bright, others were painted over.
  sheet(){
    const W=.5,s=slate(W,W,59),{roll,odd,x,y,mark}=s,cell=W/SIZE,R=.003
    for(let k=0;k<16;k++)for(const flip of [0,1]){
      const a=(k+.5)*W/16+odd()*.002,b=.012+odd()*.0008,bright=64+190*roll()**2
      for(let j=-6;j<=6;j++)for(let i=-6;i<=6;i++){
        const ci=Math.round(a/cell)+i,cj=Math.round(b/cell)+j,dx=(ci+.5)*cell-a,dy=(cj+.5)*cell-b,r=Math.hypot(dx,dy)/R
        if(r>1.8)continue
        const [I,J]=flip?[cj,ci]:[ci,cj],[DX,DY]=flip?[dy,dx]:[dx,dy],q=(J&LAST)*SIZE+(I&LAST),slope=(r<1?.55*r:-.12*(1.8-r)/.8)/R/max(r,.1)*ONE
        x[q]+=slope*DX;y[q]+=slope*DY;if(r<1)mark[q]=bright
      }
    }
    for(let i=0;i<SIZE;i++)for(let j=0;j<2;j++){y[j*SIZE+i]+=1200;x[i*SIZE+j]+=1200}
    return {wide:W,tall:W,levels:s.levels()}
  },
  // Uneven tone for everything: blotches in red, grain in green.
  worn(){
    const S=256,data=new Uint8Array(S*S*4),roll=dice(71)
    const cloud=(a,b,o,gain)=>{
      const g=Uint8Array.from({length:a*b},()=>roll()*255),soft=n=>Array.from({length:S},(_,i)=>{const u=i/S*n,I=u|0,f=u-I;return [I,(I+1)%n,f*f*(3-2*f)*256|0]}),U=soft(a),at=U.map(u=>u[0]),to=U.map(u=>u[1]),part=U.map(u=>u[2])
      soft(b).forEach(([J,K,f],j)=>{
        const r=J*a,t=K*a,row=(j*S)*4+o
        for(let i=0;i<S;i++){const d=part[i],I=at[i],L=to[i];data[row+i*4]+=((g[r+I]*(256-d)+g[r+L]*d>>8)*(256-f)+(g[t+I]*(256-d)+g[t+L]*d>>8)*f>>8)*gain>>8}
      })
    }
    cloud(5,4,0,154);cloud(19,17,0,102);cloud(83,79,1,128)
    let h=71
    for(let o=0;o<data.length;o+=4){h=h*1103+12345&0xfffff;data[o+1]+=h>>13;data[o+3]=255}
    return {wide:1,tall:1,data,size:S}
  }
}

// The shader. A tilt too small to be seen has become a spread in the smaller
// copies of each square; here it is given back as roughness, so that far foil
// glows evenly and does not sparkle.
const helpers=`
uniform sampler2D coverFine,coverWorn;
uniform vec4 coverSize; // the square in metres, across and along; the fine one; its strength
uniform vec4 coverMark; // colour and share of what is marked
uniform vec4 coverMore; // roughness of the marks, film, metres between heat tints, unevenness
uniform vec4 coverSoil; // colour of the dust, and its share
uniform vec4 coverLevel; // the ground as a plane, and how high the dust lies
uniform vec2 coverFold; // how far a sheet stands in its own way, and how much it bends slowly
#ifdef ENVMAP_TYPE_PMREM
// The ground or the black sky, as metal sees it along 'way'.
vec3 coverLook(vec3 way,float rough,int rays){
  vec3 c=textureLod(envMap,envMapRotation*way,roughnessToMip(rough)).rgb*envMapIntensity;
  #ifdef COVER_MIRROR
  // A mirror shows the ground where its light really comes from: also the shadow
  // of the lander on it, and that of the visitor.
  float high=max(moonAt.y-coverLevel.x-coverLevel.y*moonAt.x-coverLevel.z*moonAt.z,.03),wide=rough*rough*1.5;
  if(way.y<-.004){
    vec3 a=normalize(cross(way,vec3(0.,1.,.013))),b=cross(a,way);
    // The rays always fan out the same way: steps are lost among the creases, noise is not.
    float lit=0.,all=0.;
    for(int i=0;i<COVER_MIRROR;i++){
      if(i>=rays)break;
      vec2 d=moonDisk(i,float(rays),.7);
      vec3 w=way+(a*d.x+b*d.y)*wide;
      if(w.y>-.003)continue;
      vec3 p=moonAt+w*(high/-w.y);p.xz+=d*.05;
      vec3 s=(moonStillFrom*vec4(p,1.)).xyz,m=(moonMovingFrom*vec4(p,1.)).xyz;
      float on=1.;
      if(s.x>.001&&s.y>.001&&s.z>.001&&s.x<.999&&s.y<.999)on*=step(s.z-.06/moonStillSize.z,textureLod(moonStill,s.xy,0.).r);
      if(m.x>.001&&m.y>.001&&m.z>.001&&m.x<.999&&m.y<.999)on*=step(m.z-.06/moonMovingSize.z,textureLod(moonMoving,m.xy,0.).r);
      lit+=on;all+=1.;
    }
    if(all>0.)c*=mix(.05,1.,lit/all);
  }
  #endif
  return c;
}
vec3 coverSee(vec3 eye,vec3 face,vec3 sheet,float rough,vec3 tint){
  vec3 way=reflect(-eye,face);
  float into=dot(way,sheet);
  #ifdef COVER_MIRROR
  // Light that leaves close along the sheet has met the next fold before. That
  // wall looks back and outward, and the light takes on the colour twice.
  float twice=1.-smoothstep(-.03,coverFold.x,into);
  vec3 wall=normalize(sheet*.6-(way-into*sheet)),other=reflect(way,wall),c=vec3(0.);
  if(twice<.99)c=coverLook(transformDirectionByInverseViewMatrix(normalize(mix(way,face,pow4(rough))),viewMatrix),rough,COVER_MIRROR)*(1.-twice);
  if(twice>.01)c+=coverLook(transformDirectionByInverseViewMatrix(other,viewMatrix),min(rough+.12,1.),COVER_MIRROR/2)*tint*twice;
  // What looks dim has mostly come by such detours too, and slide film deepens it
  // again: in AS11-40-5862 green is .37 of red where film is brightest, but .08
  // where it is a quarter as bright.
  float full=max(c.r,max(c.g,c.b));
  return c*pow(tint/max(tint.r,max(tint.g,tint.b)),vec3(1.2*coverMore.y*(1.-smoothstep(0.,.04,full))));
  #else
  if(into<0.)way-=2.*into*sheet;
  return coverLook(transformDirectionByInverseViewMatrix(normalize(mix(way,face,pow4(rough))),viewMatrix),rough,0);
  #endif
}
#endif
float coverLoose=0.; // the part of the roughness that is really creases
float coverGap=0.; // how much sharper the mirror is than the glitter
float coverVeil=0.; // the share that dust hides
// Creased foil in the Sun has a faint sheen, and on it a white point for every
// crease that throws the Sun at the eye. Where creases are too small to draw,
// the light above the sheen is dealt out to such points. They keep their place on
// the foil and are about three pixels wide. What film cannot hold is lost.
float coverDots(vec2 at,float cell,float share){
  vec2 g=at/cell,i=floor(g);
  vec3 h=fract(vec3(i.xyx+cell*913.)*vec3(.1031,.1030,.0973));h+=dot(h,h.yxz+33.33);h=fract((h.xxy+h.yzz)*h.zyx);
  return (1.-smoothstep(.10,.38,length(g-i-.5-(h.xy-.5)*.4)))*clamp((share-h.z)/(.3*share+.002)+.5,0.,1.);
}
vec3 coverSpark(vec3 c,vec2 at){
  float mean=max(c.r,max(c.g,c.b));
  if(coverLoose<.02||mean<.03)return c;
  vec2 wide=fwidth(at);
  float size=log2(max(max(wide.x,wide.y)*4.,.008)),step=floor(size),share=(mean-.03)/3.6,cell=exp2(step);
  float dots=mix(coverDots(at,cell,share),coverDots(at,cell*2.,share),smoothstep(.3,.7,size-step));
  vec3 hue=c/mean;
  return mix(c,pow(hue,vec3(1.+coverMore.y))*.03+hue*dots*3.,coverLoose);
}
`
const relief=`
  {
    vec2 at=vNormalMapUv; // metres
    vec4 big=texture2D(normalMap,at/coverSize.xy);
    const mat2 turn=mat2(.8,.6,-.6,.8);
    vec4 small=texture2D(coverFine,turn*at/coverSize.z),worn=texture2D(coverWorn,at*vec2(1.7,1.1));
    // Small crinkles gather in patches, and all over the tape.
    float mark=big.w*coverMark.w,gain=coverSize.w*(mix(.25,1.5,smoothstep(.42,.66,texture2D(coverWorn,at*vec2(.62,.37)).r))+3.*mark);
    vec2 tilt=coverFold.y*(vec2(.8,.6)*sin(dot(at,vec2(3.9,2.9))+1.3)+vec2(-.5,.87)*sin(dot(at,vec2(-5.1,8.8))+.4)*.8+vec2(.97,-.26)*sin(dot(at,vec2(13.7,-3.6)))*.6)+(big.xy*255.-128.)/127.*normalScale.x+((small.xy*255.-128.)/127.*gain)*turn;
    float loose=pow2(big.z*normalScale.x)+pow2(small.z*gain);
    vec3 across=tbn[0]/max(length(tbn[0]),1e-6),along=tbn[1]/max(length(tbn[1]),1e-6),eye=normalize(vViewPosition);
    if(coverMore.z>0.){
      // Metal that has been hot carries skins of oxide, straw, then brown, purple
      // and blue, and the nozzle has ribs round it.
      float s=at.y/coverMore.z,rib=at.y/.021,f=1.-smoothstep(.2,.6,fwidth(rib));
      diffuseColor.rgb*=vec3(.95,.76,.68)+vec3(.13,.17,.22)*cos(6.2831853*s+vec3(0.,.7,2.6))+.10*cos(6.2831853*s*2.7);
      tilt.y+=f*.3*sin(6.2831853*rib);roughnessFactor=sqrt(sqrt(pow4(roughnessFactor)+(1.-f*f)*.02));
    }
    normal=normalize(normal+across*tilt.x+along*tilt.y);
    normal=normalize(normal+eye*max(.03-dot(normal,eye),0.));
    diffuseColor.rgb*=1.+coverMore.w*(worn.r*1.4+worn.g*.6-1.);
    roughnessFactor*=1.+(worn.g-.5)*min(coverMore.w*3.,.5);
    diffuseColor.rgb=mix(diffuseColor.rgb,coverMark.rgb,mark);
    metalnessFactor=mix(metalnessFactor,1.,mark);
    roughnessFactor=mix(roughnessFactor,coverMore.x,mark);
    // Amber film: at a slant the way through it is longer, and the colour deeper.
    float nv=max(dot(normal,eye),0.);
    diffuseColor.rgb=pow(diffuseColor.rgb,vec3(mix(1.,1./sqrt(1.-(1.-nv*nv)/2.89),coverMore.y)));
    if(coverSoil.w>0.){
      float h=moonAt.y-coverLevel.x-coverLevel.y*moonAt.x-coverLevel.z*moonAt.z,up=transformDirectionByInverseViewMatrix(normal,viewMatrix).y;
      float dust=coverSoil.w*(1.-smoothstep(.02,coverLevel.w,h+(worn.r-.5)*.12))*(.62+.38*up)*(.7+.6*worn.g);
      // Dust hides a part of the mirror. What is left of it stays a mirror.
      coverVeil=clamp(dust,0.,1.);
      metalnessFactor*=1.-coverVeil;roughnessFactor=mix(roughnessFactor,.8,coverVeil*coverVeil);
    }
    coverLoose=smoothstep(.2,.85,loose/(loose+pow4(roughnessFactor)));
    // Bends of the shape itself can be too small for a pixel too.
    vec3 nx=dFdx(normal),ny=dFdy(normal);
    float even=pow4(roughnessFactor)+min(.2*(dot(nx,nx)+dot(ny,ny)),.1);
    roughnessFactor=sqrt(sqrt(min(1.,even+loose*mix(1.,.7,metalnessFactor))));
    // Real foil is creased at every scale, and stays black beside white from any
    // distance. Our squares are not, so the mirror takes only a third of the spread.
    // The Sun finds all of it.
    coverGap=roughnessFactor-sqrt(sqrt(min(1.,even+loose*mix(1.,.34,metalnessFactor))));
  }
`

const kept=new WeakMap()
export function createFoils(kit){
  const {T,matter,quality='high',ground,regolith,issue}=kit
  if(kept.has(matter))return kept.get(matter)
  const squares=new Map(),made=new Map()
  function texture(name){
    if(!squares.has(name)){
      const {wide,tall,levels,data=levels[0].data,size=SIZE}=paint[name](),t=new T.DataTexture(data,size,size)
      if(levels)t.mipmaps=levels
      t.generateMipmaps=!levels;t.name=name
      t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter
      t.anisotropy=quality==='high'?8:quality==='medium'?4:2;t.needsUpdate=true
      squares.set(name,{t,wide,tall})
      if(squares.size===6)desk=null // all painted
    }
    return squares.get(name)
  }
  // The ground round the lander as a plane, so that dust and mirrors know how high they are.
  const h=(x,z)=>ground?.height(x,z)??0,R=4.2,[n,e,s,w]=[h(0,-R),h(R,0),h(0,R),h(-R,0)]
  const level=[(n+e+s+w)/4,(e-w)/(2*R),(s-n)/(2*R)]
  const soil=regolith?.uniforms.soil.value??new T.Color(.09,.082,.073)
  const mirrors={high:8,medium:6,low:4}[quality]??6
  const foil=name=>{
    if(!looks[name])throw Error('No such covering: '+name)
    if(made.has(name))return made.get(name)
    const [r,g,b,metalness,roughness,{relief:square,tilt=1,size=[1,1],fine=0,film=0,mark=null,markRough=.4,heat=0,dust=[.3,0],worn=0,fold=.2,soft=.02,clear=0}]=looks[name]
    const {t,wide,tall}=texture(square),metal=metalness>.5
    const m=matter({color:new T.Color().setRGB(r,g,b),...(clear?{transparent:true,opacity:1-clear,side:T.DoubleSide,forceSinglePass:true}:{}),metalness,roughness,normalMap:t,normalScale:new T.Vector2(tilt,tilt)}),small=texture('crumple')
    m.name=name
    const own={
      coverFine:{value:small.t},coverWorn:{value:texture('worn').t},
      coverSize:{value:new T.Vector4(wide*size[0],tall*size[1],small.wide*.62,fine)},
      coverMark:{value:new T.Vector4(...mark??[0,0,0],mark?1:0)},
      coverMore:{value:new T.Vector4(markRough,film,heat,worn)},
      coverFold:{value:new T.Vector2(fold,soft)},
      coverSoil:{value:new T.Vector4(soil.r,soil.g,soil.b,dust[1])},coverLevel:{value:new T.Vector4(...level,dust[0])}
    }
    if(metal)m.defines.COVER_MIRROR=mirrors
    const before=m.onBeforeCompile,key=m.customProgramCacheKey
    m.onBeforeCompile=(shader,renderer)=>{
      before.call(m,shader,renderer)
      Object.assign(shader.uniforms,own)
      const swap=(code,from,to)=>{if(!code.includes(from))issue?.('foil.js finds no place for its shader: '+from);return code.replace(from,()=>to)}
      let code=shader.fragmentShader
      code=swap(code,'void main() {',helpers+'void main() {')
      code=swap(code,'#include <normal_fragment_maps>',relief)
      // A sheet that faces away from the Sun gets none, whatever its creases do.
      code=swap(code,'directLight.color*=moonEclipse(','directLight.color*=smoothstep(-.02,.10,dot(nonPerturbedNormal,directLight.direction))*moonEclipse(')
      code=swap(code,'#include <lights_physical_fragment>','#include <lights_physical_fragment>\nif(coverSoil.w>0.)material.diffuseContribution=coverSoil.rgb*coverVeil;')
      const around=swap(T.ShaderChunk.lights_fragment_maps,'getIBLRadiance( geometryViewDir, geometryNormal, material.roughness )','coverSee( geometryViewDir, geometryNormal, nonPerturbedNormal, max( material.roughness - coverGap, .045 ), material.specularColorBlended )')
      shader.fragmentShader=swap(code,'#include <lights_fragment_maps>',(metal?'reflectedLight.directSpecular=coverSpark(reflectedLight.directSpecular,vNormalMapUv);\n':'')+around)
    }
    m.customProgramCacheKey=()=>key.call(m)+'|cover'+metal
    m.addEventListener('dispose',()=>{for(const q of squares.values())q.t.dispose()})
    made.set(name,m)
    return m
  }
  // Paints everything beforehand, one square in each step.
  foil.paint=function*(){for(const name of Object.keys(paint)){texture(name);yield}}
  kept.set(matter,foil)
  return foil
}
