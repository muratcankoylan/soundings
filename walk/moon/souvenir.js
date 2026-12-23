// The visitor's own television film as a file to take home. While it runs on the
// print for the first time, its pictures are also recorded, by the browser itself
// and on this machine only.
const KINDS=['video/mp4;codecs=avc1.42E01F','video/webm;codecs=vp9','video/webm;codecs=vp8','video/webm']
export const kindOf=(R=globalThis.MediaRecorder)=>R?.isTypeSupported?KINDS.find(k=>R.isTypeSupported(k))??null:null

// From the tube to paper: the last row first, and the tone of the glass in the room.
export function develop(from,to,wide,high){
  for(let y=0;y<high;y++)for(let x=0,i=(high-1-y)*wide*4,o=y*wide*4;x<wide;x++,i+=4,o+=4){
    const v=from[i]/255,k=Math.sqrt(Math.min(1,v*v*.92))*255
    to[o]=k*.905+9;to[o+1]=k*.955+10;to[o+2]=k*.985+11;to[o+3]=255
  }
  return to
}

export function createSouvenir({wide,high,rate=10,address='',onReady=()=>{}}){
  const type=kindOf();if(!type||!globalThis.HTMLCanvasElement?.prototype.captureStream)return null
  const W=960,H=720,STRIP=92,canvas=document.createElement('canvas');canvas.width=W;canvas.height=H+STRIP
  const c=canvas.getContext('2d',{alpha:false}),small=document.createElement('canvas');small.width=wide;small.height=high
  const s=small.getContext('2d'),image=s.createImageData(wide,high)
  let recorder=null,parts=[],count=0,file=null
  function begin(title,note){
    cancel();file=null;count=0
    c.fillStyle='#070808';c.fillRect(0,0,W,H+STRIP)
    c.fillStyle='#ffe2b0';c.font='600 30px Menlo,Consolas,monospace';c.fillText(title,22,H+37,W-44)
    c.fillStyle='#b9ae98';c.font='19px Menlo,Consolas,monospace';c.fillText(note,22,H+70,W-44)
    if(address){c.textAlign='right';c.fillText(address,W-22,H+37,430);c.textAlign='left'}
    let stream=null
    try{
      stream=canvas.captureStream(rate)
      const mine=recorder=new MediaRecorder(stream,{mimeType:type,videoBitsPerSecond:3.2e6});parts=[]
      mine.ondataavailable=e=>{if(mine===recorder&&e.data.size)parts.push(e.data)}
      mine.onstop=()=>{
        stream.getTracks().forEach(t=>t.stop())
        if(mine!==recorder)return
        recorder=null
        if(count>=rate*5){file=new Blob(parts,{type:type.split(';')[0]});onReady(file)}
        parts=[]
      }
      mine.start(1000)
    }catch{
      // Some browsers name a recorder and then refuse it. The walk is shown all the
      // same, and there is no film to take home.
      recorder=null;stream?.getTracks().forEach(t=>t.stop())
    }
  }
  function add(pixels){
    if(!recorder)return
    if(recorder.state==='paused')recorder.resume()
    develop(pixels,image.data,wide,high);s.putImageData(image,0,0)
    c.imageSmoothingEnabled=true;c.drawImage(small,0,0,W,H)
    // The lines of the old standard, one of them two and a quarter pixels high.
    c.fillStyle='rgba(0,0,0,.16)';for(let y=0;y<H;y+=H/high)c.fillRect(0,y+1.2,W,.9)
    ++count
  }
  // The visitor looks away: the film waits as well.
  const wait=()=>{if(recorder?.state==='recording')recorder.pause()}
  const finish=()=>{if(recorder&&recorder.state!=='inactive')recorder.stop()}
  function cancel(){const old=recorder;recorder=null;parts=[];if(old&&old.state!=='inactive')old.stop()}
  return {begin,add,wait,finish,cancel,get recording(){return !!recorder},get file(){return file},
    get name(){return 'my-walk-at-tranquility-base.'+(type.includes('mp4')?'mp4':'webm')},
    clear(){cancel();file=null}}
}
