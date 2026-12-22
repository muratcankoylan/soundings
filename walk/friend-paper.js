// A line to write on, under the companion's question. Enter or a tap reaches
// it, Escape leaves it. The guide's box is another way to answer the same one.
const css='#friend-write input::placeholder{color:#f3dfc9;opacity:.92}#friend-write input:focus{outline:none;border-bottom:2px solid #ffb98c}'
const prompt=()=>matchMedia('(hover:none)').matches?'Tap here and write it down':'Press Enter and write it down'
const sheets=new WeakMap()

// One sheet for each page, shared by every room that asks for words.
export function paper(el,home=()=>{}){
  if(sheets.has(el))return sheets.get(el)
  let form=null,input=null,job=null
  function make(){
    form=document.createElement('form');input=document.createElement('input')
    form.hidden=true;form.id='friend-write';form.autocomplete='off'
    form.style.cssText='pointer-events:auto;margin:.5em 0 0'
    Object.assign(input,{type:'text',spellcheck:false,enterKeyHint:'done'})
    input.style.cssText='width:100%;min-height:44px;padding:4px 0;border:0;border-bottom:1px solid #c9e9dd99;border-radius:0;background:none;color:#ffd9bd;font:italic clamp(18px,1.5vw,23px)/1.3 Georgia,serif;text-shadow:inherit;outline-offset:6px'
    form.append(Object.assign(document.createElement('style'),{textContent:css}),input);el('friend').append(form)
    input.oninput=()=>job?.draft?.(input.value)
    input.onfocus=()=>{input.placeholder='Then press Enter'}
    input.onblur=()=>{input.placeholder=prompt()}
    input.onkeydown=e=>{
      e.stopPropagation()
      if(e.key==='Escape')home()
    }
    form.onsubmit=e=>{
      e.preventDefault()
      const now=job
      now?.done(input.value)
      home()
    }
    el('guide-query').addEventListener('input',e=>job?.draft?.(e.target.value))
    window.addEventListener('keydown',e=>{
      if(!job||form.hidden||e.key!=='Enter'||e.repeat||e.target.closest?.('input,textarea,button,dialog,a'))return
      e.preventDefault();input.focus()
    })
  }
  const sheet={
    open({label,draft,done,most=90}){
      if(!form)make()
      input.maxLength=most
      job={draft,done}
      input.setAttribute('aria-label',label);input.placeholder=prompt()
      el('friend-ask').hidden=true;form.hidden=false
    },
    close(){
      job=null
      if(!form)return
      form.hidden=true
      if(document.activeElement===input)home()
      input.value=''
    }
  }
  sheets.set(el,sheet)
  return sheet
}
