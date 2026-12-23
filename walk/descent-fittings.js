// What stands round the tapes and is no exhibit: the ends of both banks, the bays
// beside them, the wall behind the large photograph, and the lamps with what
// holds them. All of it belongs to this museum and says nothing about Houston.
// Metres of the room, with the door at z 0 and the photograph at z -26.65.

// The last lamp is shorter and leaves the photograph alone.
export const lamp=j=>j<7?{z:1.68+3.35*j,half:1.43}:{z:24.83,half:1.13}
// Two sleeves face each other every `pitch` metres. A board or a rail is as long
// as seven of them, and its joint is between two sleeves.
export const start=3.22,pitch=.399
export const board={from:start-pitch/2,length:7*pitch}
export const bank={near:2.70,far:22.92}
// The shader looks for the marks of use at these places, so they are written once.
// The edges at hip height, and the light under the nose of the kerb.
export const grip={x:1.4425,low:.7335,high:.8385,rail:.641,top:.761}
export const strip={x:1.3515,y:.1385,from:2.795,to:22.925}
// The tubes over the tapes, as seen along the room.
export const lit={x:1.848,y:3.622}
// What the bays are laid with and what the wall and the vault are lined with.
// Their joints are 4 mm wide, and as real gaps they would break up into dots.
// The shader draws them, and the pieces overlap a little so that none shines through.
export const bays=[{from:.158,to:2.672,rows:3},{from:22.95,to:26.36,rows:4}]
export const plates=[1.407,2.12,2.83,3.60,6.84]
export const sheets={across:[1.58,2.60,3.85,5.30,6.62],up:[.176,1.03,2.52,4.01]}
export const lining={radius:6.952,middle:.74,from:23.5975,length:1.385,joints:[50,60,70,80].map(a=>a*Math.PI/180)}
const pairs=list=>list.slice(1).map((b,i)=>[list[i],b])
const tray=[[1.512,.05],[1.512,.612],[1.430,.676],[1.430,.853],[1.462,.870],[1.966,1.442],[2.100,1.622],[2.535,1.622],[2.535,1.202],[2.845,.836],[2.845,.05]].reverse()
const lower=[[1.545,.095],[1.545,.603],[1.463,.668],[1.463,.796],[2.812,.796],[2.812,.095]].reverse()
const upper=[[1.463,.806],[1.463,.841],[1.984,1.434],[2.115,1.592],[2.504,1.592],[2.504,1.190],[2.812,.826],[2.812,.806]].reverse()

export function fittings({box:B,round:C,rod:R,cut,tube,glow},{steel,brass,iron,slate,black,apron,mint,ivory,gold}){
  const kick=0x33291f,edge=0x474d4e,shade=0x55635f,fold=0x29353b,deck=[0x373f42,0x3b4346,0x333b3f],sheet=[0x2d3b42,0x31424a,0x2a383f]
  const screw=(x,y,z,axis='z',r=.0085)=>C(steel,x,y,z,r,.007,axis,6)
  for(const s of [-1,1]){
    lights(s)
    ends(s)
    for(const bay of bays)floor(s,bay)
    wall(s)
    gable(s)
  }
  junction()
  function lights(s){
    const x=d=>s*(1.868+d)
    for(let j=0;j<8;j++){
      const {z:deep,half}=lamp(j),z=-deep,long=2*half+.07,k=j<3?mint:j<5?ivory:gold
      // The shade on the side of the aisle covers the tube for everybody who looks
      // down the room. What they see is the lit enamel behind it, which reaches
      // round the lip. A bare lip faces the floor and would be a black line.
      B(shade,x(-.1209),3.5785,z,.006,.212,long,0,[0,0,-s*.070])
      glow(k,x(-.1189),3.5779,z,.008,.212,long-.01,[0,0,-s*.070])
      glow(k,x(-.0075),3.6545,z,.209,.004,long-.01)
      B(shade,x(.134),3.592,z,.006,.166,long,0,[0,0,s*.464])
      glow(k,x(.1324),3.5907,z,.008,.166,long-.01,[0,0,s*.464])
      tube(k,s*lit.x,lit.y,z,.019,2*half-.04,'z',-s*.66)
      for(const e of [-1,1]){
        B(shade,x(.02),3.573,z+e*(half+.038),.312,.207,.007)
        C(steel,s*lit.x,lit.y,z+e*(half-.026),.0212,.054,'z',10)
        B(black,s*lit.x,lit.y+.01,z+e*(half+.018),.044,.066,.034)
        B(brass,x(0),3.752,z+e*(half-.42),.256,.183,.028)
      }
    }
    // The race ends in a cap and leaves the picture its air.
    B(steel,x(0),3.752,-26.075,.262,.190,.022,.005)
  }
  function ends(s){
    for(const [z,e] of [[-bank.near,1],[-bank.far,-1]]){
      cut(fold,tray,s,z,e,.046,.006)
      cut(apron,lower,s,z+e*.006,e,.012,.003)
      cut(apron,upper,s,z+e*.006,e,.012,.003)
      const face=z+e*.0135
      for(const [x,y] of [[1.575,.125],[2.782,.125],[1.51,.768],[2.782,.768],[1.51,.832],[2.782,.834],[2.142,1.562],[2.474,1.562]])screw(s*x,y,face)
      for(let i=0;i<6;i++)B(black,s*2.2,.30+i*.034,face,.46,.013,.006)
      // An angle along the floor carries the panel.
      B(steel,s*2.182,.071,z+e*.018,1.316,.040,.024,.004)
      for(const x of [1.62,2.18,2.74])screw(s*x,.076,z+e*.031,'z',.01)
      B(edge,s*1.429,.0865,-12.86+e*10.231,.154,.137,.014,.004)
    }
    // The nose of the kerb hides a strip light. Nobody can see that one, so there
    // is only its light on the floor.
    B(edge,s*1.3575,.1505,-12.86,.029,.013,20.45,.004)
    B(black,s*1.4365,.1495,-12.86,.127,.013,20.45,.003,null,7)
    B(edge,s*1.3445,.1430,-12.86,.004,.022,20.45)
    const joints=[bank.near+.052,...Array.from({length:6},(_,i)=>board.from+(i+1)*board.length),bank.far-.052]
    for(let i=0;i<7;i++){
      const [a,b]=[joints[i]+.002,joints[i+1]-.002]
      B(kick,s*1.540,.379,-(a+b)/2,.022,.476,b-a,0,null,6)
      for(const z of [a+.05,b-.05])for(const y of [.2,.55])screw(s*1.5285,y,-z,'x',.007)
    }
  }
  function floor(s,{from,to,rows}){
    const step=(to-from)/rows
    // Two millimetres before the plate it lies on, so that no two faces share a place.
    B(edge,s*1.379,.0425,-(from+to)/2,.052,.017,to-from,.004)
    for(let i=0;i<=2*rows;i++)C(steel,s*1.379,.0512,-(from+.06+i*(to-from-.12)/(2*rows)),.0075,.003,'y',6)
    for(let i=0;i<rows;i++)pairs(plates).forEach(([a,b],j)=>
      B(deck[(i*2+j)%3],s*(a+b)/2,.0445,-(from+(i+.5)*step),b-a+.001,.013,step+.001))
  }
  // Sheets, a rail to lean on and a skirting where the floor begins.
  function wall(s){
    pairs(sheets.up).forEach(([a,b],i)=>pairs(sheets.across).forEach(([l,r],j)=>{
      B(sheet[(i+2*j)%3],s*(l+r)/2,(a+b)/2,-.146,r-l+.001,b-a+.001,.013)
      if(i<2&&j<2)for(const x of [l+.04,r-.04])for(const y of [a+.045,b-.045])screw(s*x,y,-.154)
    }))
    B(iron,s*4.10,.112,-.149,5.04,.124,.020,.005)
    B(iron,s*4.10,1.030,-.172,5.04,.056,.040,.006)
    B(edge,s*4.10,4.030,-.152,5.04,.044,.022,.006)
    // The long shelf stands on a foot at each end.
    for(const [z,cap] of [[-.44,-.318],[-26.17,-26.316]]){
      B(slate,s*3.48,.35,z,.17,.58,.10,.006)
      B(iron,s*3.48,.059,z,.34,.018,.27,.004)
      for(const u of [-1,1]){
        B(steel,s*(3.48+u*.10),.35,z,.014,.58,.158)
        for(const v of [-1,1])C(brass,s*(3.48+u*.138),.071,z+v*.095,.012,.012,'y',6)
      }
      B(iron,s*3.57,.7185,cap,.785,.156,.012,.004)
    }
  }
  // Reeds from the photograph to the vault, and sheets on the side of the last bay.
  // Before, both were black there and looked like holes.
  function gable(s){
    const top=x=>.71+Math.sqrt(6.93**2-x*x)
    for(let j=0;j<15;j++){
      const a=3.5835+j*.219,b=a+.093
      cut(iron,[[a,.09],[b,.09],[b,top(b)],[a,top(a)]],s,-26.3765,1,.347,.016)
    }
    for(const j of [0,1,2,3])for(const i of [0,1]){
      const a=(85-10*j)*Math.PI/180,{radius,middle,from,length}=lining,r=radius+.006
      B(sheet[(i+2*j)%3],s*r*Math.sin(a),middle+r*Math.cos(a),-(from+(i+.5)*length),1.218,.012,length+.001,0,[0,0,-s*a])
    }
    B(slate,s*5.20,.108,-26.545,3.36,.115,.392,.010)
    B(edge,s*5.13,.171,-26.360,3.22,.012,.030,.004)
  }
  // A box where the pipes to the lamps part. It hangs above the heads and has no
  // handle, because the cabinet by the door is the one that puts the tapes in order.
  function junction(){
    const x=2.685,y=2.36,z=-.212
    B(iron,x,y,z,.46,.30,.110,.008)
    B(apron,x,y,z-.060,.43,.27,.012,.004)
    for(const u of [-1,1])for(const v of [-1,1])C(steel,x+u*.19,y+v*.11,z-.0675,.009,.006,'z',6)
    for(const [px,top] of [[2.83,4.96],[2.54,3.752]]){
      R(steel,[px,y+.14,z],[px,top,z],.0165,10)
      C(iron,px,y+.162,z,.027,.034,'y',10)
      for(let h=2.95;h<top;h+=.95){B(steel,px,h,z+.035,.074,.022,.10);C(steel,px,h,z,.0205,.024,'y',10)}
    }
    C(iron,2.83,4.96,z,.075,.13,'z',14)
    R(steel,[2.54,3.752,z],[1.98,3.752,z],.0165,10);C(iron,2.54,3.752,z,.026,.052,'y',10)
    // Over the door to the other side.
    R(steel,[-1.75,3.752,z],[1.75,3.752,z],.0165,10)
    for(const px of [-1.1,0,1.1]){B(steel,px,3.752,z+.030,.022,.074,.06);C(steel,px,3.752,z,.0205,.024,'x',10)}
  }
}
