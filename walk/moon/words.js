// The few words that a visitor reads outside, the mission clock, and the frame
// of the raised camera. Everything else is in the world itself.
import {print} from './frame.js'

// 'plain' is true while the visitor hides the notes. Whoever still asks for captions
// ('voices') goes on reading the voices.
export function createWords({el,plain=()=>false,voices=()=>false}){
  let second='' // what was written in the second line last
  const box=el('dispatch'),act=el('act'),clock=el('hours'),finder=el('finder'),below=el('aside'),told=el('told')
  const hidden=rank=>plain()&&!(rank===2&&voices())
  let now=null,left=0,offer='',calm=0,read='',shown='',side=0,arm=0,rest=0,under=0,sunk=false,pale=false
  function write(words){
    now=words;box.hidden=!words||hidden(words.rank)
    if(!words)return
    el('chapter').textContent=words.title??''
    el('source').textContent=words.source??''
    el('line').textContent=words.line??''
    // For a screen reader. The voices are heard, and would talk into each other.
    if(words.rank!==2&&!plain())told.textContent=[words.title,words.line].filter(Boolean).join('. ')
  }
  return {
    // Something new replaces what is there, unless that matters more. 'rank' 3 is
    // what the visitor has just done, 2 is a voice, 1 is a hint. What nobody can see
    // stands in nobody's way. Words with 'only' go as soon as that is no longer true.
    say(words,rank=1,seconds=3.2+.058*(words?.line?.length??0)){
      if(now&&left>0&&rank<now.rank&&(hidden(rank)||!hidden(now.rank)))return false
      write({...words,rank});left=seconds
      return true
    },
    // Keep the words that are there a little longer, or only those of one rank.
    stay(seconds,rank=now?.rank){if(now?.rank===rank)left=Math.max(left,seconds)},
    // What a voice said goes with it, also from the second line.
    hush(rank=9){if(now&&now.rank<=rank){write(null);left=0}if(under===2&&rank>=2)this.aside()},
    // A quieter second line, for what goes with the first, for numbers in flight, and
    // for a voice while the first line is taken.
    aside(text='',seconds=5,rank=1){
      if(text&&rest>0&&rank<under)return
      rest=text?seconds:0;under=text?rank:0
      if(second!==text)below.textContent=second=text;below.hidden=!text||hidden(rank)
    },
    // What the E key would do now. Also a button, for a hand on glass. 'low' while the list
    // is up: the words keep off the cloth, below the glove. 'faint' while somebody compares a
    // photograph with the place: then there is no dark patch on either of them.
    prompt(text='',low=false,faint=false){
      if(low!==sunk)act.classList.toggle('low',sunk=low)
      if(faint!==pale)act.classList.toggle('faint',pale=faint)
      if(text===offer)return
      offer=text;act.hidden=!text;calm=0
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
    // A screen reader hears the offer as well, once it has stood there for a moment.
    update(dt){
      if(offer&&offer!==read&&(calm+=dt)>1.2){read=offer;told.textContent='E: '+offer+'.'}
      if(now&&((left-=dt)<=0||now.only&&!now.only()))write(null);if(rest>0&&(rest-=dt)<=0)this.aside()
    }
  }
}
