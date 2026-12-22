// A weak graphics card draws fewer pixels and nothing else changes. The room
// watches its own frames, two seconds at a time, and takes one step down when
// most of them are slow. If fewer pixels do not help, the pixels were not the
// trouble, so it puts them back and leaves them alone. With 'spare' there is
// something to leave out before any pixel goes: then 'lean' comes first. 'slow'
// is the length of a frame, in milliseconds, that is too long.
const settle=4,span=2,step=.8

export function pace({spare=false,slow=26}={}){
  let lean=!spare,scale=1,age=0,frames=[],length=0,late=0,before=0,prior=1,over=false
  return {
    get scale(){return scale},get lean(){return spare&&lean},
    // Somebody has measured beforehand how much this card can do.
    begin(s){scale=Math.min(scale,s)},
    // 'least' is the scale at which one pixel is drawn for one on the screen.
    frame(ms,least){
      if(lean&&(over||scale<=least&&!before))return false
      age+=ms/1000
      // Loading, or a hidden tab, says nothing about the card.
      if(age<settle||ms>400){frames=[];length=0;return false}
      frames.push(ms);length+=ms/1000
      if(length<span)return false
      const median=frames.sort((a,b)=>a-b)[frames.length>>1]
      frames=[];length=0
      if(before){
        if(median>before*.92){over=true;scale=prior;return true}
        before=0
      }
      late=median>slow?late+1:0
      if(late<2)return false
      if(!lean){late=0;return lean=true}
      const next=Math.max(least,scale*step)
      // A last small step at the limit proves nothing either way.
      late=0;before=(next/scale)**2<.92?median:0;prior=scale
      scale=next
      return true
    }
  }
}
