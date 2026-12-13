// A passive register of the film in the gate. All dimensions in metres.
export function changer(T,rig){
  const base=new T.Group()
  rig.machine.add(base)
  base.name='Film register'
  base.position.set(0,.87,.444)
  base.rotation.x=-.458
  const cast=rig.hardware(base,'Enamel, lamp box and grille')
  const {block:B,cyl:C,rim:R}=cast
  B('case',0,0,-.033,.656,.479,.082,.019)
  B('wire',0,0,.007,.64,.463,.017,.009)
  B('slate',0,0,.015,.627,.448,.009,.005)
  B('brass',0,.119,.021,.608,.189,.007,.003)
  B('black',0,.119,.026,.601,.182,.006,.003)
  for(const side of [-1,1]){
    // Lugs return to the steel stand behind the instrument.
    B('iron',side*.182,-.109,-.148,.032,.083,.224,.006)
    B('case',side*.182,.037,-.104,.032,.094,.147,.006)
    B('silver',side*.304,-.102,.021,.005,.216,.004)
    for(const e of [-1,1]){
      C('steel',side*.311,e*.219,.019,.007,.011,'z',12)
      B('black',side*.311,e*.219,.025,.011,.0014,.001,0,[0,0,e*side*.62])
    }
  }
  // A perforated grille fills the lower apron. The brass film report is flush.
  B('black',0,-.105,.023,.586,.211,.008,.002)
  for(const side of [-1,1]){
    for(let i=0;i<13;i++)B('bronze',side*(.176+i*.0086),-.102,.032,.0024,.186,.004)
    B('brass',side*.144,-.102,.032,.005,.187,.004)
  }
  cast.finishMesh()
  function paper(w,h,x,y,z,parent=base){
    const sheet=document.createElement('canvas')
    sheet.width=parent===base?1024:256;sheet.height=Math.round(sheet.width*h/w)
    const map=new T.CanvasTexture(sheet)
    map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
    const face=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map}))
    face.position.set(x,y,z);parent.add(face)
    const c=sheet.getContext('2d',{alpha:false})
    c.textBaseline='middle';c.textAlign='center'
    return {map,c}
  }
  const slip=paper(.594,.175,0,.119,.030)
  const brass=paper(.274,.164,0,-.105,.031)
  return {slip,brass}
}
