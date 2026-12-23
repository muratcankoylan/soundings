// A walk for somebody else: up to eight places, a few words for each, and all of it in one
// link. plan.js loads this file when somebody adds a place, opens such a walk, or has left
// one in this browser. What a link can hold is decided in walk/moon/tour.js, and the museum
// reads the same file.
//
// The words may come from anybody. On this page they are text, and nothing else.
import {MOST,NAME,TITLE,WORDS,read,tidy,write} from '../walk/moon/tour.js'
import {signed} from '../walk/moon/walks.js'
import {angles,unpack} from '../walk/moon/postcard.js'
import {ahead,away,clamp,clock,compass,count} from './plan.js'

const RAD=Math.PI/180
export const APART=20 // pixels between two numbers on the chart
const BROKEN='This link is not complete. Some of its letters are missing. Ask for it once more.'
// What a door of this page leads to: a photograph that the museum hangs up, or the letters of a view.
export const held=href=>{const p=new URLSearchParams(new URL(href,'https://example.org').hash.slice(1));return p.get('frame')??p.get('photo')}
const LONG=5 // times as much as a link can hold goes into a field, and no whole book
// How many characters still fit, and below nothing how many are too many. Nobody has to know before the end comes near.
export const left=(text,most)=>{const n=most-Array.from(text.trimEnd()).length;return n<=most/8?n:null}
// One line of so many characters. Unlike tidy() it leaves the space at the end: somebody is writing.
export const cut=(text,most)=>Array.from(text.replace(/\s*[\n\r]\s*/g,' ')).slice(0,most).join('')

// Where and when the places of a walk are. 'known' has the crew's photographs by what their doors hold. One that
// nobody can step into is left out here as it is in the museum, or the two would count differently: see laid() in
// walk/moon/stops.js.
export function places(stops,known){
  const list=[]
  for(const {at,words} of stops){
    const shot=known.get(at)??null,n=list.length+1;if(!shot&&/^as11-/.test(at))continue
    if(shot){list.push({n,at,words,shot,t:shot.t,x:shot.east,z:shot.south,heading:shot.heading,tilt:shot.tilt});continue}
    const {t,position:[x,,z],quaternion}=unpack(at,()=>0),[yaw,tilt]=angles(quaternion)
    list.push({n,at,words,shot,t,x,z,heading:(360-yaw/RAD)%360,tilt:tilt/RAD})
  }
  return list
}
// Each number stands behind its camera, so that the slice of the photograph and the man who takes it stay free. Where two
// would lie on each other, the later one goes to the side. None lies on the middle of Eagle, where whoever is inside has
// his mark. In pixels from its place, at 'k' pixels for a metre. A sheet of paper has an edge, 'edge': the number of a
// place beyond it stands at the edge, one below the other.
export function spread(list,k,[l,t,r,b]=[-Infinity,-Infinity,Infinity,Infinity]){
  const put=[],free=(x,y)=>x>=l&&x<=r&&y>=t&&y<=b&&Math.hypot(x,y)>=APART&&put.every(p=>Math.hypot(p[0]-x,p[1]-y)>=APART)
  // Asked in every frame in which the scale changes, and the first try is nearly always good. So the next one waits.
  function* tries({x,z,heading}){
    const px=x*k,py=z*k
    for(const far of [17,29,41,53])for(const turn of [180,135,225,90,270,45,315,0]){const a=(heading+turn)*RAD;yield [px+far*Math.sin(a),py-far*Math.cos(a)]}
    for(let i=0;i<32;i++)yield [clamp(px,l,r),clamp(clamp(py,t,b)+(i%2?1:-1)*Math.ceil(i/2)*APART,t,b)]
    yield [px,py]
  }
  for(const s of list){let at;for(at of tries(s))if(free(...at))break;put.push(at)}
  return put.map(([a,b],i)=>[a-list[i].x*k,b-list[i].z*k])
}

export function createWalk({$,data,photos,state,view,sheet:paper,store,make,choose,time,show,room,remember,announce,copied,sends,prints,listed,quiet}){
  const el=(tag,props={},...inside)=>{const e=document.createElement(tag);for(const k in props)if(k in e)e[k]=props[k];else e.setAttribute(k,props[k]);e.append(...inside);return e}
  const key=(text,onclick,props={})=>el('button',{type:'button',textContent:text,onclick,...props})
  // Nobody steps into what was taken out of Eagle's window before the walk.
  const known=new Map([...photos.values()].filter(c=>c.on!=='window').map(c=>[held(document.querySelector(`#${c.id} a`).href),c])),order=data.cameras.map(c=>c.id)
  // Whoever writes a link by hand can name a day of our own years. There the clock of the mission says nothing any more.
  const day=new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'})
  const when=t=>t<1e6?clock(t):day.format(Date.parse(data.clock.start)+t*1000)
  const place=s=>s.shot?s.shot.id.toUpperCase():away(s.x,s.z)+', looking '+compass(s.heading)
  const what=s=>{if(s.shot)return s.shot.title;const seen=ahead(data,s.t,{east:s.x,south:s.z,heading:s.heading});return seen.length?'Ahead: '+listed(seen,3):''}
  const upper=text=>text[0].toUpperCase()+text.slice(1),many=n=>count(n,'place'),ended=text=>/[.!?…。？！]$/.test(text)?text:text+'.'
  // Who speaks: the museum's own walks say so, and every other one says that a visitor wrote it.
  const said=(tour,words=tour.stops.some(s=>s.words))=>signed(tour,words?'Written':'Chosen')
  const tour=$('tour'),band=$('tour-band'),slip=$('slip'),root=document.documentElement,smooth=()=>({behavior:quiet()?'auto':'smooth'})
  const all=s=>[...tour.querySelectorAll(s)]

  // --- what this browser keeps ---

  // 'own' is the walk that somebody makes here, 'given' one that they opened, 'list' the places of the one they see.
  const empty=()=>({title:'',by:'',stops:[]})
  function kept(){
    try{
      // One place at a time. A sentence that is too long for a link is still here tomorrow, as it was written.
      const {title,by,stops}=JSON.parse(store.get()),mine=stops.map(s=>({at:read(write({stops:[s]}))?.stops[0].at,words:tidy(s?.words,LONG*WORDS)})).filter(s=>s.at).slice(0,MOST)
      return {title:tidy(title,LONG*TITLE),by:tidy(by,NAME),stops:places(mine,known).map(({at,words})=>({at,words}))}
    }catch{return empty()}
  }
  // Safari, and so every browser on an iPhone, empties what a page has stored after seven days without a visit.
  let own=kept(),given=null,list=[],lost=null,safe=true
  const keep=()=>{safe=store.set(own.stops.length||own.title||own.by?JSON.stringify(own):'')}
  const link=(from='')=>new URL('../museum/#tour='+write(given??own)+from,location).href

  // --- on the chart ---

  const steps=make('g',{id:'steps'}),marks=make('g',{id:'numbers'});$('eagle').before(steps);$('men').after(marks)
  const halo=make('path',{class:'halo'},steps),line=make('path',{},steps)
  let at=[],scaled=0
  function draw(){
    list=places((given??own).stops,known)
    const way=list.length>1?'M'+list.map(s=>`${+s.x.toFixed(2)} ${+s.z.toFixed(2)}`).join('L'):''
    for(const e of [halo,line])e.setAttribute('d',way)
    marks.replaceChildren(...list.map(s=>{
      const spot=make('g',{transform:`translate(${+s.x.toFixed(2)} ${+s.z.toFixed(2)})`}),disc=make('g',{},make('g',{class:'px'},spot))
      make('circle',{r:9},disc);make('text',{y:4.3,'text-anchor':'middle'},disc).textContent=s.n;return spot
    }))
    scaled=0;scale(view.k)
  }
  const put=()=>at.forEach(([dx,dy],i)=>{const disc=marks.children[i].querySelector('.px>g'),to=`translate(${dx.toFixed(1)} ${dy.toFixed(1)})`;if(disc.getAttribute('transform')!==to)disc.setAttribute('transform',to)})
  function scale(k){if(k!==scaled&&k){scaled=k;at=spread(list,k);put()}}
  // The printed chart has a scale and an edge of its own.
  addEventListener('beforeprint',()=>{const {k,x,z,wide,high}=paper;at=spread(list,k,[x*k+18,z*k+18,(x+wide)*k-18,(z+high)*k-18]);put();scaled=0})
  addEventListener('afterprint',()=>scale(view.k))
  const middle=i=>[(list[i].x-view.x)*view.k+at[i][0],(list[i].z-view.z)*view.k+at[i][1]]
  // The names on the chart give way to the numbers, and a finger finds them like everything else.
  const boxes=()=>list.map((_,i)=>{const [a,b]=middle(i);return [a-10,b-10,a+10,b+10]})
  const under=(px,py,see)=>list.forEach((s,i)=>{const [a,b]=middle(i);see(Math.hypot(px-a,py-b)-6,{kind:'stop',n:s.n})})
  const name=n=>{const s=list[n-1];return `Place ${n}. ${s.words?`“\u2068${s.words}\u2069”`:what(s)||place(s)}`}
  function visit(n){
    const s=list[n-1]
    if(s.shot)choose({kind:'photo',id:s.shot.id})
    else{time(s.t,{quiet:true});choose({kind:'spot',x:s.x,z:s.z,heading:s.heading,tilt:s.tilt,t:s.t,at:s.at})}
    if(given)announce([`${n} of ${list.length}`,s.words,said(given,s.words)].filter(Boolean).map(ended).join(' '),300)
  }

  // --- what somebody wrote for this place, and the key that adds one ---

  const no=el('b',{className:'no'}),of=el('span'),hour=el('span',{className:'hour'}),words=el('div',{className:'words'}),by=el('p',{className:'by'}),on=key('',()=>visit(+on.dataset.to))
  slip.append(el('p',{className:'head'},no,of,hour),words,el('div',{className:'foot'},by,on))
  const add=$('add'),plain=[...add.childNodes]
  function label(first='',second=''){
    if(add.dataset.now===first+second)return
    add.dataset.now=first+second;add.replaceChildren(...first?[el('b',{textContent:first}),' ',el('small',{textContent:second})]:plain)
    // On a phone there is no room for the second line. Whoever listens hears it all the same.
    if(second)add.setAttribute('aria-label',first+'. '+second);else add.removeAttribute('aria-label')
  }
  const chosen=()=>state.chosen?list.findIndex(s=>s.at===held($('door').href)):-1
  // The number of the chosen place in the walk that somebody makes here, and what comes when its arrow has been turned.
  const here=()=>given?0:chosen()+1,turned=()=>{keep();sheet()}
  // 'turning' is the number of a place whose arrow is in somebody's hand. The place gets the new address at once.
  function tell(turning){
    if(turning)list[turning-1].at=own.stops[turning-1].at=held($('door').href)
    const i=chosen(),s=list[i],full=own.stops.length>=MOST
    ;[...marks.children].forEach((g,j)=>g.classList.toggle('on',i===j));all('.stop').forEach((li,j)=>li.classList.toggle('on',i===j))
    // Whoever only looks at a place of somebody else's has nothing to turn there.
    slip.hidden=!given||!s;$('you').classList.toggle('theirs',!slip.hidden)
    if(!slip.hidden){
      no.textContent=s.n;of.textContent='of '+list.length;hour.textContent=when(s.t);[...words.children].forEach((p,j)=>p.classList.toggle('on',i===j))
      by.textContent=said(given,s.words);on.dataset.to=s.n%list.length+1;on.textContent=s.n<list.length?'On to '+(s.n+1):'Back to 1';on.hidden=list.length<2
    }
    add.hidden=!!given||photos.get(state.chosen?.id)?.on==='window'
    add.classList.toggle('in',!!s);if(full&&!s)add.setAttribute('aria-disabled','true');else add.removeAttribute('aria-disabled')
    if(s)label('Place '+s.n,own.stops[i]?.words?'Your sentence':'Write a sentence');else if(full)label('Walk is full','Eight at most');else label()
  }
  function press(){
    const i=chosen();if(i>=0)return pen(i)
    if(own.stops.length>=MOST)return announce(`Your walk is full. It has ${many(MOST)}. Remove one, and another fits in.`,0)
    own.stops.push({at:held($('door').href),words:''});lost=null;keep();sheet()
    // On a phone the key has no room to say what comes next. There the field for the sentence comes at once.
    if(!add.querySelector('small').offsetParent){pen(list.length-1);return announce(`Place ${list.length} of your walk. Write a sentence for it here.`,0)}
    announce(`Place ${list.length} of your walk. Press again to write a sentence for it. The list is below the chart.`,0)
  }
  function pen(i){const field=all('textarea')[i];field.focus({preventScroll:true});field.closest('.stop').scrollIntoView({block:'center',...smooth()})}
  // Up to where the chart begins, or the slip that stands above it on a phone.
  const chart=()=>scrollBy({top:Math.min(0,...[$('stage'),slip].filter(e=>!e.hidden).map(e=>e.getBoundingClientRect().top-8)),...smooth()})

  // --- the list ---

  // A small print of the photograph, cut from a sheet that has all of them. A place of the reader's own has the mark
  // that it has on the chart.
  function small(s){
    if(!s.shot){
      const e=make('svg',{viewBox:'-30 -31 60 62','aria-hidden':'true'}),g=make('g',{transform:`rotate(${s.heading.toFixed(0)})`},e)
      make('path',{class:'look',d:'M0 0L-12 -27A29.5 29.5 0 0 1 12 -27Z'},g);make('circle',{class:'here',r:5},e);make('circle',{class:'eye',r:1.6},e)
      return el('span',{className:'small'},e)
    }
    const i=order.indexOf(s.shot.id),{file,across}=prints,image=el('img',{src:'./'+file,alt:''})
    image.style.cssText=`width:${across*100}%;left:${-(i%across)*100}%;top:${-Math.floor(i/across)*100}%`
    return el('span',{className:'small'},image)
  }
  function row(s,i){
    const see=key('',()=>{visit(s.n);chart()},{className:'see','aria-label':`Show place ${s.n} on the chart: ${s.shot?s.shot.title:place(s)}`}),written=el('p',{className:'words',dir:'auto',textContent:s.words})
    see.append(el('b',{className:'no',textContent:s.n}),small(s))
    const li=el('li',{className:'stop'},see,el('p',{className:'at'},el('b',{textContent:when(s.t)}),el('span',{textContent:upper(place(s))}),el('span',{className:'what',textContent:what(s)})))
    if(given){li.append(written);return li}
    written.classList.add('on-paper')
    const id='rest-'+s.n,rest=el('small',{id,hidden:true}),field=el('textarea',{rows:4,value:s.words,dir:'auto',enterKeyHint:'next',placeholder:'What do you want to say here?','aria-label':`Your sentence for place ${s.n}, ${place(s)}`,'aria-describedby':id})
    limit(field,rest,WORDS,text=>{own.stops[i].words=written.textContent=text;tell()})
    // Enter leads to the next field, as nothing here has a second line. In Safari the Enter that chooses a Chinese or
    // Japanese sign has the number 229, and says nothing else about it.
    field.onkeydown=e=>{if(e.key!=='Enter'||e.isComposing||e.keyCode===229)return;e.preventDefault();(all('textarea')[i+1]??all('.keys-of button')[0]).focus()}
    li.append(field,rest,written,el('p',{className:'order'},key('Earlier',()=>move(i,-1),{disabled:!i,'aria-label':`Place ${s.n} earlier`}),
      key('Later',()=>move(i,1),{disabled:i===list.length-1,'aria-label':`Place ${s.n} later`}),key('Remove',()=>remove(i),{'aria-label':'Remove place '+s.n})))
    return li
  }
  // A field says in time that a link can hold no more, and then how much is too much. It cuts nothing off: half a
  // sentence says something else. The link waits until all of them fit.
  function limit(field,rest,most,change){
    field.dataset.most=most
    const near=()=>{const n=left(field.value,most),many=Math.abs(n);field.setAttribute('aria-invalid',n<0);rest.hidden=n===null;rest.textContent=n===null?'':`${many||'No'} character${many===1?'':'s'} ${n<0?'too many':'left'}`}
    const typed=()=>{
      const text=cut(field.value,LONG*most),p=field.selectionStart;if(text!==field.value){field.value=text;field.setSelectionRange(p,p)}
      change(text);keep();ways();near();if(!rest.hidden)announce(rest.textContent)
    }
    // Somebody who writes in Chinese or Korean is still choosing the sign.
    near();field.addEventListener('input',e=>{if(!e.isComposing)typed()});field.addEventListener('compositionend',typed)
  }
  // Leads to the first one that is too long, with everything marked that has to go.
  function tooLong(){
    const field=all('[aria-invalid=true]')[0];if(!field)return false
    field.focus({preventScroll:true});field.setSelectionRange(cut(field.value,+field.dataset.most).length,field.value.length);field.closest('.stop,label').scrollIntoView({block:'center',...smooth()})
    announce(`${$(field.getAttribute('aria-describedby')).textContent}. The link waits until it fits.`,0);return true
  }
  function field(id,text,name,most){
    const rest=el('small',{id:id+'-rest',hidden:true}),input=el('input',{id,value:own[name],dir:'auto',autocomplete:'off','aria-describedby':id+'-rest'})
    limit(input,rest,most,text=>{own[name]=text;titles()});return el('label',{},el('span',{textContent:text}),input,rest)
  }
  function move(i,by){
    own.stops.splice(i+by,0,...own.stops.splice(i,1));lost=null;keep();sheet()
    const pair=all('.stop')[i+by].querySelectorAll('.order button'),[same,other]=by<0?pair:[pair[1],pair[0]];(same.disabled?other:same).focus()
    announce(`Place ${i+1} is now place ${i+by+1}.`,0)
  }
  function remove(i){
    lost={i,stop:own.stops.splice(i,1)[0]};keep();sheet()
    const rows=all('.stop');(rows.length?rows[Math.min(i,rows.length-1)].querySelector('.order button:last-child'):$('tour-back')).focus({preventScroll:true})
    announce(`Place ${i+1} is gone. Below the list you can bring it back.`,0)
  }
  function back(){
    const {i,stop}=lost;own.stops.splice(i,0,stop);lost=null;keep();sheet();all('.see')[i].focus()
    announce(`Place ${i+1} is back.`,0)
  }
  const SEND=(sends?'Send':'Copy')+' the link'
  // What the links lead to is written this moment.
  function ways(){for(const a of document.querySelectorAll('.tour-go'))a.href=link('&from=plan');$('tour-open').href=link()}
  const go=(text,more='')=>el('a',{className:'tour-go'+more,onclick:e=>{if(tooLong())e.preventDefault()}},text+' ',el('span',{'aria-hidden':'true',textContent:'→'}))
  const copy=async e=>{
    if(tooLong())return
    const b=e.currentTarget,done=await copied(link(),b.parentNode);if(done===null)return
    b.style.minWidth=b.offsetWidth+'px' // The keys beside it stay where they are.
    // The sentence stays below the keys until the list changes. 'Copied' alone does not say what comes next.
    const text=done?'The link is copied. Now paste it into a message. Whoever opens it goes along this walk.':'The link could not be copied.'
    tour.querySelector('.sent')?.remove();b.parentNode.after(el('p',{className:'note sent',textContent:text}));b.textContent=done?'Copied':'Could not copy'
    announce(text,0);setTimeout(()=>{b.textContent=SEND;b.style.minWidth=''},2400)
  }
  // On paper the title and whoever wrote it stand over the chart and over the list.
  function titles(){
    const {title,by}=given??own,who=given?said(given):by?`Made by \u2068${by}\u2069`:title?'':'A walk for somebody else'
    const text=!list.length?'':[title&&`“\u2068${title}\u2069”`+(/[.!?…。？！]$/.test(title)?'':'.'),who&&who+'.'].filter(Boolean).join(' ')
    for(const e of document.querySelectorAll('.tour-paper'))e.textContent=text
  }
  function sheet(){
    draw()
    const making=!given&&(list.length>0||!!lost),box=$('tour-sheet'),stops=el('ol',{className:'stops',role:'list'},...list.map(row))
    tour.classList.toggle('making',making);root.classList.toggle('walking',list.length>0);stops.dataset.n=list.length;titles()
    $('tour-name').textContent=given?list.length>1?`The ${many(list.length)}`:'The place':making?'Your walk':'A walk for somebody else'
    $('tour-hint').hidden=making||!!given;box.hidden=!making&&!given
    if(making){
      if(list.length<MOST)stops.append(el('li',{className:'more'},key(list.length?'Choose the next place on the chart':'Choose a place on the chart',()=>{chart();$('stage').focus({preventScroll:true})}),
        // The keys cannot point at a slice. What they can choose stands far below, and it has a key of its own that adds it.
        key('Choose from a list',()=>{const all=$('pick').closest('details');all.open=true;all.scrollIntoView({block:'center',...smooth()});$('pick').focus({preventScroll:true})})))
      const keys=el('p',{className:'keys-of'});if(list.length)keys.append(key(SEND,copy,{className:'door'}),go('Try it'),key('Print it',()=>{if(!tooLong())print()}),key('Start again',clear))
      if(lost)keys.append(key('Bring back place '+(lost.i+1),back,{id:'tour-back'}))
      box.replaceChildren(el('div',{className:'head'},field('tour-title','Title','title',TITLE),field('tour-by','Your name, if you like','by',NAME)),stops,keys,
        el('p',{className:'note',textContent:safe?'Your words travel in the link. No server keeps them. This browser remembers the list '+(globalThis.GestureEvent?'for a week after your last visit.':'until you start again.'):'This browser keeps nothing. Copy the link before you leave the page.'}),
        el('p',{className:'note',textContent:'For a class: this map loads 1 MB on each computer, the museum 20 to 40. Open it before the lesson.'}))
    }else box.replaceChildren(...given?[el('p',{className:'keys-of'},key(SEND,copy),key('Print it',()=>print())),el('p',{className:'note',textContent:said(given)+'.'}),stops]:[])
    ways();tell();show()
  }
  // Asks before something is gone. The answer that changes nothing comes first and has the focus.
  function ask(keys,question,no,yes,act){
    const before=[...keys.childNodes],stay=()=>{keys.replaceChildren(...before);keys.firstElementChild.focus()}
    keys.replaceChildren(el('span',{className:'ask',textContent:question}),key(no,stay),key(yes,act));keys.children[1].focus();announce(question,0)
  }
  function clear(e){
    ask(e.currentTarget.parentNode,`Throw away ${own.stops.length===1?'this place':'all '+many(own.stops.length)} and the words?`,'No, keep them','Yes, throw them away',()=>{
      own=empty();lost=null;keep();sheet();$('tour-name').focus({preventScroll:true});announce('The walk is gone. The next place that you add begins a new one.',0)
    })
  }

  // --- a walk that somebody else made ---

  // It stands in the place of the page's own introduction, so the chart stays where it is.
  function gift(broken=false){
    band.hidden=!given&&!broken;root.classList.toggle('given',!band.hidden)
    if(broken)return band.replaceChildren(el('p',{className:'by',textContent:BROKEN,tabIndex:-1}),el('p',{className:'keys-of'},key('Close',()=>{gift();$('stage').focus({preventScroll:true})})))
    if(!given)return band.replaceChildren()
    // The sentences of all places lie on one another, and one is seen. So the key below them stays where it is.
    words.replaceChildren(...list.map(s=>el('p',{textContent:s.words,dir:'auto'})));words.hidden=!list.some(s=>s.words);tell()
    band.replaceChildren(el('div',{},el('h2',{className:given.title?'said':'',textContent:given.title||'A walk on the Moon',dir:'auto',tabIndex:-1}),el('p',{className:'by',textContent:`${upper(many(list.length))}. ${said(given)}.`})),
      el('p',{className:'keys-of'},go('Walk it',' door'),key('Change it',change),key(own.stops.length?'Back to your own':'Put it away',()=>{shut();$('stage').focus({preventScroll:true})})))
    ways()
  }
  function shut(){given=null;state.tour='';sheet();gift();remember()}
  // Whoever changes the words has made a walk of their own. The other name does not stay on it.
  function change(e){
    const mine=()=>{
      own={title:given.title,by:'',stops:given.stops};lost=null;keep();shut()
      tour.scrollIntoView({block:'start',...smooth()});$('tour-name').focus({preventScroll:true});announce('This is your walk now. Change what you like.',0)
    }
    if(!own.stops.length&&!own.title)return mine()
    ask(e.currentTarget.parentNode,`You have a walk of your own here${own.stops.length?', with '+many(own.stops.length):''}. Put this one in its place?`,'No, keep mine','Yes, replace mine',mine)
  }
  // 'letters' is what the address holds. 'stay': it also says what is chosen. 'first': the page has just come up, and this
  // is how it does without a walk.
  function open(letters,{stay=false,first=null}={}){
    const greet=()=>{scrollTo({top:0,...smooth()});band.querySelector('h2').focus({preventScroll:true})}
    if(letters&&letters===state.tour)return stay||(visit(1),greet())
    // One's own walk, back from the museum, is still one's own.
    const mine=letters===write(own),found=mine?null:read(letters),stops=places(found?.stops??[],known),broken=!!letters&&!mine&&!stops.length
    given=stops.length?{...found,stops:stops.map(({at,words})=>({at,words}))}:null;state.tour=given?letters:''
    sheet();gift(broken)
    if(broken){if(!stay)first?.();return announce(BROKEN,0)}
    if(!letters)return
    const c=state.chosen,there=stay&&c?.kind==='spot'?list.findIndex(s=>!s.shot&&Math.hypot(s.x-c.x,s.z-c.z)<.02&&Math.abs(s.heading-c.heading)<.1):-1
    if(!stay)visit(1);else if(there>=0)visit(there+1)
    if(!stay)room(list.map(s=>[s.x,s.z]),!!first)
    remember();if(!given)return
    if(!first)greet()
    announce([given.title||'A walk on the Moon',upper(many(list.length)),said(given)].map(ended).join(' '),300)
  }
  // The same list may be open in another window.
  store.watch(()=>{own=kept();lost=null;if(!given)sheet()})
  $('tour-name').tabIndex=-1
  return {open,press,tell,visit,scale,boxes,under,name,when,here,turned}
}
