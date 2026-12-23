// A weak graphics card draws fewer pixels and nothing else changes. The room
// watches its own frames, two seconds at a time, and takes one step down when
// most of them are slow. If fewer pixels do not help, the pixels were not the
// trouble, so it puts them back and leaves them alone. With 'spare' there is
// something to leave out before any pixel goes: then 'lean' comes first, and that
// too is taken back where it did not help: a phone that saves its battery holds
// every picture for a thirtieth of a second. 'slow' is the length of a frame, in
// milliseconds, that is too long.
const settle=4,span=2,step=.8

export function pace({spare=false,slow=26}={}){
  let lean=!spare,scale=1,age=0,frames=[],length=0,late=0,before=0,prior=1,over=false,whole=0
  return {
    get scale(){return scale},get lean(){return spare&&lean},
    // Somebody has measured beforehand how much this card can do.
    begin(s){scale=Math.min(scale,s)},
    // 'least' is the scale at which one pixel is drawn for one on the screen.
    frame(ms,least){
      if(over||lean&&scale<=least&&!before&&!whole)return false
      age+=ms/1000
      // Loading, or a hidden tab, says nothing about the card.
      if(age<settle||ms>400){frames=[];length=0;return false}
      frames.push(ms);length+=ms/1000
      if(length<span)return false
      const median=frames.sort((a,b)=>a-b)[frames.length>>1],most=Math.ceil(frames.length*.9)
      // The screen shows a picture for whole sixtieths of a second, so most of them take 17 ms or 33, whatever the card needs.
      // What helped shows in the mean, without the few longest.
      const mean=frames.slice(0,most).reduce((sum,ms)=>sum+ms,0)/most
      frames=[];length=0
      // 'whole' is what a frame took while nothing was left out.
      if(before||whole&&scale<=least){
        const vain=whole&&mean>whole*.92
        if(before?mean>before*.92:vain){over=true;scale=prior;if(vain)lean=false;return true}
        before=0;if(scale<=least)whole=0
      }
      late=median>slow?late+1:0
      if(late<2)return false
      if(!lean){late=0;whole=mean;return lean=true}
      const next=Math.max(least,scale*step)
      // A last small step at the limit proves nothing either way.
      late=0;before=(next/scale)**2<.92?mean:0;prior=scale
      scale=next
      return true
    }
  }
}
