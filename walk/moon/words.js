// The few words that a visitor reads outside, the mission clock, and the frame
// of the raised camera. Everything else is in the world itself.
import {print} from './frame.js'

export function createWords({el,plain=()=>false}){
  const box=el('dispatch'),act=el('act'),clock=el('hours'),finder=el('finder'),below=el('aside')
  let now=null,left=0,offer='',shown='',side=0,arm=0,rest=0
  function write(words){
    now=words;box.hidden=!words||plain()
    if(!words)return
    el('chapter').textContent=words.title??''
    el('source').textContent=words.source??''
    el('line').textContent=words.line??''
  }
  return {
    // Something new replaces what is there, unless that matters more. 'rank' 3 is
    // what the visitor has just done, 2 is a voice, 1 is a hint.
    say(words,rank=1,seconds=3.2+.058*(words?.line?.length??0)){
      if(now&&left>0&&rank<now.rank)return false
      write({...words,rank});left=seconds
      return true
    },
    // Keep the words that are there a little longer.
    stay(seconds){left=Math.max(left,seconds)},
    hush(rank=9){if(now&&now.rank<=rank){write(null);left=0}},
    // A quieter second line, for what goes with the first and for numbers in flight.
    aside(text='',seconds=5){rest=text?seconds:0;if(below.textContent!==text)below.textContent=text;below.hidden=!text||plain()},
    // What the E key would do now. Also a button, for a hand on glass.
    prompt(text=''){
      if(text===offer)return
      offer=text;act.hidden=!text
      if(text)act.lastElementChild.textContent=text
    },
    // How far the arm is drawn back, from 0 to 1.
    wind(k){k=Math.round(k*50)/50;if(k!==arm){arm=k;act.style.setProperty('--wind',k)}},
    hour(t){const text=print(t);if(text!==shown){shown=text;el('hour').textContent=text}},
    // Side of the square plate in pixels of the page, or 0 when the camera is down.
    frame(px,count=''){
      px=Math.round(px)
      if(px!==side){side=px;finder.hidden=!px;if(px)finder.style.setProperty('--side',px+'px')}
      if(px&&finder.dataset.left!==count)finder.dataset.left=count
    },
    flash(){finder.classList.remove('taken');void finder.offsetWidth;finder.classList.add('taken')},
    open(on){clock.hidden=!on;if(!on){write(null);left=0;this.prompt();this.aside();this.frame(0)}},
    update(dt){if(now&&(left-=dt)<=0)write(null);if(rest>0&&(rest-=dt)<=0)this.aside()}
  }
}
