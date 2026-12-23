// Every dial has two hands. The red one is a second hand. The dark one has a
// small scale of its own and says how loud the dial's tape is in the second that
// begins where the red one stands. The bars round the dial say the same for each
// second, and the strip above it draws all the marks. Where the archive kept nothing
// it lies at zero, and it never moves unless the red one does.
const degree=Math.PI/180
export const scale=Object.freeze({zero:235*degree,step:3.75*degree,top:28})

// 240 marks, each the loudest point of a quarter of a second. A minus only says
// that the machine found no speech there.
export function level(marks,second){
  const k=Math.floor(second*4+1e-6)
  let loud=0
  for(let j=k;j<k+4;j++)loud=Math.max(loud,Math.abs(marks[j]??0))
  return loud
}
export const lean=loud=>scale.zero+scale.step*Math.min(scale.top,loud)

// Where the dark hand stands when the red one, which rests at 'rest', has come to
// 'second'. While a tape runs it takes half of each quarter to get to the next
// value. For visitors who want no motion it takes one step a second.
export function swing(marks,second,rest=-1,calm=false){
  if(second===rest)return lean(level(marks,rest))
  if(calm)return lean(level(marks,rest+Math.floor(second-rest+1e-6)))
  const at=second*4,k=Math.floor(at+1e-6),u=Math.min(1,2*(at-k)),was=level(marks,(k-1)/4)
  return lean(was+(level(marks,k/4)-was)*u*u*(3-2*u))
}

// Sixty seconds round the rim, on a face of 256 points. 'c' stands in the middle of it.
// Each has one bar, as long as its loudest mark. It is paler where no speech was found.
export function rim(c,marks){
  for(let k=0;k<60;k++){
    const loud=level(marks,k),speech=marks.slice(k*4,k*4+4).some(n=>n>0)
    c.save();c.rotate(6*k*degree)
    c.fillStyle='#6b492c';c.fillRect(-.77,-121,1.54,k%5?4:8)
    c.rotate(3*degree)
    c.fillStyle=speech?'#30281d':'#94815f'
    if(loud)c.fillRect(-3,-110,6,2+loud*.7)
    c.restore()
  }
}

// The scale of the dark hand, on the same face.
export function engraved(c,label){
  for(let n=0;n<=scale.top;n++){
    c.save();c.rotate(scale.zero+n*scale.step)
    c.fillStyle='#4a3626';c.fillRect(-.55,-67,1.1,n%5?3.4:6.5)
    c.restore()
    if(n%10)continue
    const a=scale.zero+n*scale.step
    c.save();c.translate(Math.sin(a)*54,-Math.cos(a)*54);label(n,3.4,9.5);c.restore()
  }
  c.save();c.translate(-35,0);label('LEVEL',9,7.5);c.restore()
}

// A flat hand that gets narrower towards its tip, one metre long.
export function blade(T){
  const g=new T.BoxGeometry(),p=g.attributes.position
  for(let i=0;i<p.count;i++)if(p.getY(i)>0)p.setX(i,p.getX(i)*.42)
  g.computeVertexNormals()
  return g
}
