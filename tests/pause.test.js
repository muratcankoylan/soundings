// The way into the pause and out of it for whoever has one finger, a switch or a screen
// reader: no Escape key, and no corner that has to be held.
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
const read=name=>readFileSync(new URL('../walk/'+name,import.meta.url),'utf8'),page=read('index.html'),code=read('walk.js'),css=read('dark.css')

test('a button pauses, and a button on that page goes on',()=>{
  const dialog=page.slice(page.indexOf('<dialog id="pause"'),page.indexOf('</dialog>'))
  assert.match(dialog,/<\/h2>\s*<button type="button" id="resume">Go on<\/button>/,'the first thing after the title, and for everybody')
  // Enter goes on at once, and nobody has to find the button first. A key that is still held does not.
  assert.match(code,/pause\.showModal\(\)\s*(?:\/\/[^\n]*\s*)?el\('resume'\)\.focus\(\)/)
  let stopped=0;const held={};new Function('el',code.split('\n').find(l=>l.includes("el('resume').onkeydown")))(()=>held)
  for(const repeat of [false,true])held.onkeydown({repeat,preventDefault:()=>stopped++});assert.equal(stopped,1)
  assert.match(page.slice(page.indexOf('</dialog>')),/^<\/dialog>\s*<button type="button" id="halt">Pause<\/button>/,'the first thing after the picture')
  const line=code.split('\n').find(l=>l.includes("el('halt')")),made={},el=id=>made[id]??={},did=[];assert.ok(line)
  new Function('el','enter','rest',line)(el,()=>did.push('enter'),()=>did.push('rest'));made.halt.onclick();made.resume.onclick();assert.deepEqual(did,['rest','enter'])
  // Hidden from the eye, and from nobody else.
  const hidden=css.match(/#halt:not\(:focus\)\{([^}]*)\}/)[1];assert.match(hidden,/clip-path/);assert.doesNotMatch(hidden,/display|visibility/)
})
test('right under the button stand the newest pictures and a table of the keys, in the letters of the visitor’s keyboard',()=>{
  const dialog=page.slice(page.indexOf('<dialog id="pause"'),page.indexOf('</dialog>')),table=dialog.match(/<div id="keys" class="desk">[^]*?<\/div>/)[0]
  assert.match(dialog,/id="resume">Go on<\/button>\s*<button type="button" id="moon">Walk on the Moon<\/button>\s*<div id="latest" hidden><div><\/div>[^]*?<\/div>\s*(?:<p class="touch">[^\n]*<\/p>\s*)?<div id="keys" class="desk">/)
  const rows=[...table.matchAll(/<tr><th scope="row">(.*?)<\/th><td>(.*?)<\/td><\/tr>/g)].map(m=>[m[1],m[2]]),names=rows.map(r=>r[0].replace(/<[^>]*>/g,''))
  assert.deepEqual(names,['W A S D or ↑ ↓','← →','PgUp PgDn','Space','M','G','/','Esc','E','Space','Shift','F','M','T','N','Q','P','[ ]'])
  // A letter stands on another key elsewhere: keys.js writes what the visitor's own keyboard says.
  for(const [key] of rows)if(/^(?:<[^>]*>)?[A-Z](?:<|$)/.test(key))assert.match(key,/^<span data-key="Key([A-Z])">\1<\/span>$/)
  assert.match(code,/querySelectorAll\('\[data-key\]'\)\)s\.textContent=keycap\(s\.dataset\.key\)/)
  // What the table says is not said again in the long texts.
  const long=dialog.replace(table,'').replace(/<p class="touch">.*?<\/p>/g,'').replace(/<[^>]*>/g,'')
  assert.doesNotMatch(long,/W A S D|Page Up|arrow keys|Space jumps|[Ff] raises|Q shows|\[ and \]|P lays|press \/|Press G/)
  // Whoever switches on the captions finds them beside the music, near the top.
  assert.match(dialog,/id="music" checked>Background music<\/label><label><input type="checkbox" id="notes">Show captions<\/label>/);assert.equal(page.split('id="notes"').length,2)
  assert.ok(dialog.indexOf('id="notes"')<dialog.indexOf('Infographics'))
  // The page of the sources, key I, shows nothing else.
  assert.match(css,/#pause:has\(#evidence:not\(\[hidden\]\)\)>:is\(p,#keys,#latest\):not\(:last-child\)\{display:none\}/)
})
test('a picture taken since the last pause stands at the top with its link, and one time only',async()=>{
  const from=code.indexOf('  let seen=new Set('),source=code.slice(from,code.indexOf('\n  }\n',from)+4),said=[],handed=[]
  const node=tag=>({tag,children:[],hidden:false,textContent:'',setAttribute(k,v){this[k]=v},append(...c){this.children.push(...c)},replaceChildren(...c){this.children=c},querySelector(){return this.inner??=node('div')},get firstElementChild(){return this.querySelector()}})
  const made={},el=id=>made[id]??=node(id),outside={prints:[{image:'a'},{image:'b'}],card:i=>'link'+i}
  const {pictures,go}=new Function('outside','el','document','loaded','hand','answer',source+'\nreturn {pictures,go(){seen=new Set(outside.prints.map(shot=>shot.image))}}')(outside,el,{createElement:node},async()=>true,(...a)=>handed.push(a),t=>said.push(t))
  const top=()=>el('latest').hidden?[]:el('latest').firstElementChild.children.map(b=>b.children[0].src)
  pictures();assert.deepEqual(top(),[],'what an earlier visit left is not new');assert.equal(el('shots').querySelector('div').children.length,2);go()
  outside.prints=[...outside.prints,{image:'c'},{image:'d'}];pictures();assert.deepEqual(top(),['c','d']);assert.equal(el('shots').querySelector('div').children.length,4)
  await el('latest').firstElementChild.children[1].onclick();assert.equal(handed[0][0],'link3');assert.match(handed[0][1],/finds picture 4 on an easel/)
  go();pictures();assert.deepEqual(top(),[])
  // On going on they are seen. What the buttons up there answer stands beside them.
  assert.match(code.slice(code.indexOf('  function enter(){'),from),/seen=new Set\(outside\.prints/);assert.match(code,/reply=el\(e\.target\.closest\?\.\('#latest'\)\?'copied':'reason'\)/)
})
test('the caption of a recording stands in one column with its note, and other words stand above both',()=>{
  assert.match(page,/<div id="aloud"><aside id="dispatch" hidden>[^]*?<\/aside>\s*<div id="caption" hidden><\/div><\/div>/)
  assert.match(css,/#aloud\{[^}]*display:flex;flex-direction:column/);assert.match(css,/body:not\(\.outside,\.asking\) #caption\{position:static/);assert.match(css,/\.outside #aloud\{display:contents\}/)
  assert.match(code,/new ResizeObserver\([^\n]*'--aloud'[^\n]*observe\(el\('aloud'\)\)/);assert.match(css,/#friend\{[^}]*bottom:max\([^;]*var\(--clear\)\)/);assert.match(css,/#walkhelp\{[^}]*bottom:var\(--clear\)/)
  // The companion's words begin on the side of its lamp and stay there until they are read, where the window has room for that.
  assert.match(code,/if\(text\)el\('friend'\)\.classList\.toggle\('left',!!at&&[^\n]*matrixWorldInverse\)\.x<-\.2\)/)
  assert.match(css,/@media\(min-width:1000px\)\{\s*body:not\(\.escorted,\.asking,\.framed\) #friend\.left\{right:auto;left:/)
})
test('the first line names every key that walks and turns',()=>{
  assert.match(page,/<p id="walkhelp" hidden><span class="desk"><span class="wasd">W A S D<\/span> or ↑ ↓ to walk · ← → to turn · Esc to pause<\/span>/)
})
