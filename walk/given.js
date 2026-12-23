// The walk that came with a link, on the page behind Escape: who made it, and every place
// with its words. A press on one leads there. Words of places where the visitor has not been
// yet stay covered until they ask for them, because somebody may have hidden a riddle.
// Anybody can have written all this, so it stands here as text and nothing else: see
// moon/tour.js.
import {signed} from './moon/walks.js'
import {print} from './moon/frame.js'

// 'ready' resolves to true once the Moon is loaded, and 'enter' closes that page.
export function createGiven({el,outside,ready,enter}){
  let open=false
  // Before the Moon is there nobody knows which of the places exist, nor their seconds.
  const list=tour=>tour.places??tour.stops.map(({words},i)=>({n:i+1,words,known:false}))
  async function go(i,places){
    if(!await ready())return
    if(outside.tour?.places.length!==places.length)return show()
    enter();outside.stop(i)
  }
  function row({n,words,t,known},i,places){
    const {phase='way',begun=false,n:now}=outside.tour,li=document.createElement('li'),b=document.createElement('button'),line=document.createElement('span'),seen=known||open
    const part=text=>{const p=document.createElement('b');p.textContent=text;b.append(p)}
    b.type='button';part(String(n));if(t!==undefined)part(print(t))
    line.dir='auto';line.textContent=seen?words:'You have not been here yet.';line.className=seen?'':'covered'
    if(begun&&phase!=='off'&&now===n)b.setAttribute('aria-current','step')
    b.append(line);b.onclick=()=>go(i,places);li.append(b);return li
  }
  function show(){
    const tour=outside.tour;el('gift').hidden=!tour
    if(!tour)return
    const places=list(tour)
    el('gift-title').textContent=tour.title||'A walk on the Moon';el('gift-title').classList.toggle('said',!!tour.title)
    el('gift-by').textContent=signed(tour,tour.stops.some(s=>s.words)?'Written':'Chosen')+'. Choose a place, and you stand there.'
    el('gift-places').replaceChildren(...places.map(row))
    el('gift-words').hidden=open||places.every(p=>p.known||!p.words)
    el('gift-map').hash='tour='+tour.letters
    el('gift-leave').hidden=!outside.active||tour.phase==='off'
  }
  el('gift-words').onclick=()=>{open=true;show();el('gift-places').querySelector('button')?.focus()}
  el('gift-leave').onclick=()=>{outside.unfollow();show();el('gift-map').focus()}
  return {show}
}
