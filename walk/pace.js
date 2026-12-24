// A weak graphics card draws fewer pixels and nothing else changes. The room
// watches its own frames, two seconds at a time, and takes one step down when
// most of them are slow. If fewer pixels do not help, the pixels were not the
// trouble, so it puts them back and leaves them alone, until the frames have been
// quick again and slow once more. With 'spare' there is
// something to leave out before any pixel goes: then 'lean' comes first, and that
// too is taken back where it did not help: a phone that saves its battery holds
// every picture for a thirtieth of a second. 'slow' is the length of a frame, in
// milliseconds, that is too long.
//
// What made the frames slow may pass. After twenty seconds in which nearly every one was
// quick, one step is tried back up. If the next four seconds are no worse, it stays. If they are, it
// goes, and the next try waits four times as long, up to five minutes: a card that is
// too weak for the step would show that each time. 'tries' is how often this may happen in
// one visit. 'may' is asked before the size changes, with true when it goes up.
const settle=4,span=2,step=.8,pause=60,first=10,most=150
// Sixty pictures a second are quick on every screen, also on one that could show more.
const smooth=17.5

export function pace({spare=false,slow=26,tries=Infinity,may=()=>true}={}){
  let lean=!spare,scale=1,age=0,frames=[],length=0,late=0,before=0,prior=1,over=0,whole=0
  let best=Infinity,good=0,need=first,trial=0,quick=false,was=null,busy=false
  return {
    get scale(){return scale},get lean(){return spare&&lean},
    // Somebody has measured beforehand how much this card can do.
    begin(s){scale=Math.min(scale,s)},
    // Something else keeps the computer busy just now, so these two seconds say nothing about the card.
    // Only frames that are twice too long do: no work beside them explains that.
    rest(){busy=true},
    // 'least' is the scale at which one pixel is drawn for one on the screen.
    frame(ms,least){
      age+=ms/1000
      // Loading, or a hidden tab, says nothing about the card.
      if(age<settle||ms>400){frames=[];length=0;return false}
      frames.push(ms);length+=ms/1000
      if(length<span)return false
      const median=frames.sort((a,b)=>a-b)[frames.length>>1],usual=Math.ceil(frames.length*.9)
      // The screen shows a picture for whole sixtieths of a second, so most of them take 17 ms or 33, whatever the card needs.
      // What helped shows in the mean, without the few longest.
      const mean=frames.slice(0,usual).reduce((sum,ms)=>sum+ms,0)/usual,strained=busy
      best=Math.min(best,median)
      const even=median<=slow&&median<Math.max(smooth,best*1.15),tardy=frames.filter(ms=>ms>slow).length/frames.length,fine=even&&tardy<=.03
      frames=[];length=0;busy=false
      if(strained&&median<slow*2){late=0;return false}
      if(over){
        quick||=median<=slow
        if(age<over||!quick)return false
        over=before=whole=late=0
      }
      if(trial){
        if(fine)--trial
        // A few late pictures say neither yes nor no.
        if(even&&tardy<=.1||!may(false))return false
        trial=good=0;need=Math.min(most,need*4);({scale,lean}=was);return true
      }
      // 'whole' is what a frame took while nothing was left out.
      if(before||whole&&scale<=least){
        const vain=whole&&mean>whole*.92
        if(before?mean>before*.92:vain){if(!may(false))return false;over=age+pause;quick=false;scale=prior;if(vain)lean=false;return true}
        before=0;if(scale<=least)whole=0
      }
      // Every computer hesitates now and then. Two seconds with a few late pictures only set it back a little.
      good=fine?good+1:even?Math.max(0,good-1):0
      if(good>=need&&tries>0&&(scale<1||spare&&lean)&&may(true)){
        was={scale,lean};--tries;good=late=whole=0;trial=2
        if(scale<1)scale=Math.min(1,Math.max(scale,least)/step);else lean=false
        return true
      }
      late=median>slow?late+1:0
      if(late<2||lean&&scale<=least||!may(false))return false
      if(!lean){late=0;whole=mean;return lean=true}
      const next=Math.max(least,scale*step)
      // A last small step at the limit proves nothing either way.
      late=0;before=(next/scale)**2<.92?mean:0;prior=scale
      scale=next
      return true
    }
  }
}
