// What each photograph makes of a word. words.py ran the models and stored their
// answers, so nothing here guesses. A print starts from its own opinion, asks the
// eight prints that look most like it, and can be overruled by a visitor.
export const SURE=.9,MAYBE=.25
const WALL=1360,ROUNDS=12,TRUST=2,LIMIT=6
const chance=x=>1/(1+Math.exp(-x)),odds=p=>Math.log(p/(1-p))
const clamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,x))
const opening=/^(?:(?:please|can|could|you|show|find|bring|give|me|us|i|want|would|like|to|see|look|looking|for|where|is|are|there|do|have|any|some|something|anything|with|about|a|an|the|my) |(?:pictures?|photos?|photographs?|images?|prints?) of )+/
// 'Größe' is looked up without its signs.
const spelt={ß:'ss',æ:'ae',œ:'oe',ø:'o',ł:'l',đ:'d',ı:'i'}
const plainly=text=>text.normalize('NFD').replace(/\p{M}/gu,'').replace(/[ßæœøłđı]/g,c=>spelt[c])
const small=new Set('a an the of in on at with and or to for from by my your his her their our its it is are was were be this that these those there here me you i we they us he she some any please'.split(' '))

export function wordTableHeader(buffer){
  const view=new DataView(buffer)
  if(view.getUint32(0)!==0x574f5244)throw Error('Expected a word table')
  return JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,8,view.getUint32(4,true))))
}

function unpack(buffer){
  const head=wordTableHeader(buffer)
  const start=8+new DataView(buffer).getUint32(4,true),kinds={int8:Int8Array,uint8:Uint8Array,uint16:Uint16Array,float32:Float32Array}
  const arrays=Object.fromEntries(Object.entries(head.arrays).map(([name,[kind,offset,shape]])=>
    [name,new kinds[kind](buffer,start+offset,shape.reduce((a,b)=>a*b,1))]))
  return {head,...arrays}
}

export function lexicon(buffer){
  const t=unpack(buffer),{head}=t,N=t.title.length,K=8
  const words=head.words.split('\n'),index=new Map(words.map((w,i)=>[w,i]))
  const total=new Float32Array(N)
  for(let i=0;i<N;i++)for(let k=0;k<K;k++)total[i]+=t.weight[i*K+k]/255
  const people=new Set(head.people),claims=new Set(head.claims)

  function one(text,loose=true){
    const exact=w=>index.has(w)?{word:w,at:index.get(w)}:Object.hasOwn(head.named,w)?{word:w,rows:head.named[w]}:null
    const found=exact(text)
    if(found||!loose)return found
    for(const [end,swap] of [['ies','y'],['es',''],['s','']])
      if(text.endsWith(end)&&!text.endsWith('ss')&&text.length-end.length>2){
        const base=exact(text.slice(0,-end.length)+swap)
        if(base)return base
      }
    // A misspelt word stays unknown. Guessing turned “first” into “fist”.
    return null
  }
  const title=part=>part.rows?part.word[0].toUpperCase()+part.word.slice(1):part.word
  // Nothing is sent anywhere or stored. An unknown word stays unknown.
  function find(text){
    const typed=String(text).toLowerCase().normalize('NFC').replace(/[’‘]/g,"'").replace(/'s\b/g,'').replace(/[^\p{L}\p{M} ]+/gu,' ').replace(/ +/g,' ').trim()
    const said=(typed+' ').replace(opening,'').trim()||typed,asked=plainly(said).replace(/[^a-z ]+/g,' ').replace(/ +/g,' ').trim()
    if(!asked)return null
    if(asked.split(' ').some(w=>claims.has(w)))return {text:asked,heard:said,parts:[],claim:true}
    const whole=one(asked,!asked.includes(' '))
    if(whole)return {text:whole.word,heard:title(whole),parts:[whole]}
    const tokens=asked.split(' '),parts=[],heard=[]
    let lost=false
    for(let i=0;i<tokens.length;i++){
      if(small.has(tokens[i])){heard.push(tokens[i]);continue}
      const pair=tokens[i+1]&&one(tokens[i]+' '+tokens[i+1],false),hit=parts.length<3&&(pair||one(tokens[i]))
      if(pair)i++
      if(hit){parts.push(hit);heard.push(title(hit))}else lost=true
    }
    // Quoted as it was typed.
    if(!parts.length)return {text:asked,heard:said,parts}
    // Show the visitor what was understood, and nothing that was not.
    return {text:parts.map(p=>p.word).join(' '),heard:lost?parts.map(title).join(', '):heard.join(' '),parts}
  }

  // A guide can rank only records that support every requested subject.
  // Names have explicit rows. A pixel colour can narrow a catalogue search
  // but can't establish what object has that colour.
  function supports(query,i){
    let subject=false
    for(const {word,rows} of query.parts){
      if(Object.hasOwn(head.colours,word)){
        if(t.colour[head.colours[word]*N+i]<128)return false
      }else{
        const listed=rows?rows.includes(i):head.said[word]?.includes(t.title[i])
        if(!listed)return false
        subject=true
      }
    }
    return subject
  }

  // A colour was measured from the pixels. Any other word gets two opinions,
  // one from the picture and one from its title.
  function opinion(at){
    const colour=head.colours[words[at]]
    if(colour!=null)return {open:false,feeling:false,said:new Uint8Array(N),
      fixed:Float32Array.from({length:N},(_,i)=>clamp(odds(t.colour[colour*N+i]/255),-LIMIT,LIMIT))}
    const eye=new Float32Array(N),title=new Float32Array(N),seen=t.eyeScale.length,read=t.titleScale.length
    const facts=new Set(head.said[words[at]]),said=new Uint8Array(N),text=[]
    for(let j=0;j<t.titleText.length/read;j++){
      let sum=0
      for(let k=0;k<read;k++)sum+=t.titleText[j*read+k]*t.titleWord[at*read+k]*t.titleScale[k]
      text.push(sum)
    }
    for(let i=0;i<N;i++){
      let sum=0
      for(let k=0;k<seen;k++)sum+=t.eyePrint[i*seen+k]*t.eyeWord[at*seen+k]*t.eyeScale[k]
      eye[i]=sum;title[i]=text[t.title[i]];said[i]=facts.has(t.title[i])?1:0
    }
    return {eye,title,said,open:!!(t.mark[at]&1),feeling:!!(t.mark[at]&2),eyeNow:eye.slice(),titleNow:title.slice()}
  }
  // One exchange. Every print moves toward what its lookalikes think.
  function exchange(own,now){
    const next=new Float32Array(N)
    for(let i=0;i<N;i++){
      let sum=own[i]
      for(let k=0;k<K;k++)sum+=TRUST*t.weight[i*K+k]/255*now[t.near[i*K+k]]
      next[i]=sum/(1+TRUST*total[i])
    }
    return next
  }
  // A visitor outranks the models. Part of the answer is about the word and moves
  // every print. The rest reaches the prints that look like the answered one.
  function teach(x,told){
    const rows=[...told.keys()]
    if(!rows.length)return x
    const share=rows.map(i=>{const [yes,no]=told.get(i);return yes/(yes+no)})
    let all=0
    for(let n=0;n<25;n++){
      let g=-all/2,h=.5
      rows.forEach((i,k)=>{const q=chance(x[i]+all);g+=share[k]-q;h+=q*(1-q)})
      all+=clamp(g/h,-1.5,1.5)
    }
    const rest=rows.map((i,k)=>8*share[k]-4-x[i]-all)
    let heard=new Float32Array(N)
    rows.forEach((i,k)=>{heard[i]=rest[k]})
    for(let n=0;n<25;n++){
      const next=new Float32Array(N)
      for(let i=0;i<N;i++){
        let sum=0
        for(let k=0;k<K;k++)sum+=t.weight[i*K+k]/255*heard[t.near[i*K+k]]
        next[i]=sum/(.3+total[i])
      }
      rows.forEach((i,k)=>{next[i]=rest[k]})
      heard=next
    }
    return x.map((v,i)=>v+all+heard[i])
  }

  // Told holds earlier answers for these words as row -> [yes, no].
  function ask(query,told=new Map()){
    const models=query.parts.filter(p=>p.at!=null).map(p=>opinion(p.at))
    const names=query.parts.filter(p=>p.rows).map(p=>new Set(p.rows))
    const things=models.filter(m=>!m.feeling),feelings=models.filter(m=>m.feeling)
    const feeling=feelings.length>0
    const mood=feeling?feelings[0].eye.map((_,i)=>feelings.reduce((n,m)=>n+m.eye[i],0)/feelings.length):null
    const shut=i=>i===WALL||people.has(i)&&!names.some(n=>n.has(i))&&!models.some(m=>m.said[i])&&!models.every(m=>m.open)
    const p=new Float32Array(N)
    let round=0,floor=0
    function belief(){
      const [a,b,c]=head.weights,x=new Float32Array(N).fill(LIMIT)
      // Two models can share a mistake. A print is only sure when its title names the thing too.
      const alone=v=>v>0?head.alone*Math.tanh(v/head.alone):v
      for(let i=0;i<N;i++){
        for(const m of things){
          const both=m.fixed?0:a*Math.min(m.eyeNow[i],m.titleNow[i])+c
          x[i]=Math.min(x[i],m.fixed?m.fixed[i]:m.said[i]?both+b:alone(both))
        }
        for(const n of names)x[i]=Math.min(x[i],n.has(i)?LIMIT:-LIMIT)
        // No picture can prove a feeling. Each print answers alone and none is sure.
        if(feeling)x[i]=things.length||names.length?Math.min(1.2,x[i])+.25*clamp(mood[i],-2,2):Math.min(1.7,mood[i]-floor)
        if(shut(i))x[i]=-LIMIT
      }
      return x
    }
    function update(){
      const x=teach(belief(),told)
      for(let i=0;i<N;i++)p[i]=shut(i)?0:chance(x[i])
    }
    if(feeling&&!things.length&&!names.length){
      const first=choose(mood.map((v,i)=>shut(i)?0:chance(v)),true,7,0)
      floor=mood[first.at(-1)]-.02
    }
    update()
    return {
      text:query.text,heard:query.heard,feeling,p,told,
      get settled(){return feeling||round>=ROUNDS||!things.length},
      consult(){
        if(feeling||round>=ROUNDS)return false
        round++
        for(const m of things)if(!m.fixed){m.eyeNow=exchange(m.eye,m.eyeNow);m.titleNow=exchange(m.title,m.titleNow)}
        update()
        return true
      },
      // Returns how many lookalikes away from the answered print each one is.
      answer(row,yes){
        const [y,n]=told.get(row)??[0,0]
        told.set(row,yes?[y+1,n]:[y,n+1])
        update()
        const hops=new Uint8Array(N).fill(255)
        hops[row]=0
        for(let h=1;h<9;h++)for(let i=0;i<N;i++)if(hops[i]===255)
          for(let k=0;k<K;k++)if(t.weight[i*K+k]>0&&hops[t.near[i*K+k]]===h-1){hops[i]=h;break}
        return hops
      }
    }
  }

  const alike=(i,j)=>{
    let most=0
    for(let k=0;k<K;k++){
      if(t.near[i*K+k]===j)most=Math.max(most,t.weight[i*K+k])
      if(t.near[j*K+k]===i)most=Math.max(most,t.weight[j*K+k])
    }
    return most/255
  }
  // A few prints at a time, surest first. Near duplicates wait behind.
  function choose(p,feeling=false,limit=feeling?7:11,least=feeling?.5:MAYBE){
    const order=Array.from({length:WALL},(_,i)=>i).filter(i=>p[i]>least).sort((i,j)=>p[j]-p[i]||i-j)
    const out=[],twins=[]
    let sure=0,faint=0
    for(const i of order){
      if(out.length===limit)break
      const certain=p[i]>=SURE,weak=p[i]<.5
      if(!feeling&&(certain&&sure===7&&p[order.at(-1)]<SURE||weak&&faint===3))continue
      const same=out.some(k=>alike(i,k)>(feeling?.5:.8)||feeling&&t.title[i]===t.title[k])
      if(same){twins.push(i);continue}
      out.push(i)
      if(certain)sure++
      if(weak)faint++
    }
    for(const i of twins)if(out.length<Math.min(limit,5)&&(p[i]>=.5||faint++<3))out.push(i)
    return out.sort((i,j)=>p[j]-p[i]||i-j)
  }
  // When nothing fits, the likeliest print still makes an attempt.
  function closest(p){
    let best=-1
    for(let i=0;i<WALL;i++)if(p[i]>0&&(best<0||p[i]>p[best]))best=i
    return best
  }
  return {find,supports,ask,choose,closest,near:t.near,weight:t.weight,size:words.length}
}
