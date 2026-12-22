// A weak graphics card draws fewer pixels and nothing else changes. The room
// watches its own frames, two seconds at a time, and takes one step down when
// most of them are slow. If fewer pixels do not help, the pixels were not the
// trouble, so it puts them back and leaves them alone.
const settle=4,span=2,slow=26,step=.8

export function pace(){
  let scale=1,age=0,frames=[],length=0,late=0,before=0,over=false
  return {
    get scale(){return scale},
    // 'least' is the scale at which one pixel is drawn for one on the screen.
    frame(ms,least){
      if(over||scale<=least)return false
      age+=ms/1000
      // Loading, or a hidden tab, says nothing about the card.
      if(age<settle||ms>400){frames=[];length=0;return false}
      frames.push(ms);length+=ms/1000
      if(length<span)return false
      const median=frames.sort((a,b)=>a-b)[frames.length>>1]
      frames=[];length=0
      if(before){
        if(median>before*.92){over=true;scale=Math.min(1,scale/step);return true}
        before=0
      }
      late=median>slow?late+1:0
      if(late<2)return false
      late=0;before=median
      scale=Math.max(least,scale*step)
      return true
    }
  }
}
