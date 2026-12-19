// Guide requests are canonical concepts. The room's conversational search
// may drop words it doesn't know. Doing so here could change the request.
export function searchPrints(query,book,rows){
  if(typeof query!=='string'||query.length>48||!/^[a-z]+(?: [a-z]+){0,2}$/.test(query))return null
  const q=book.find(query)
  if(!q?.parts.length||q.claim||q.text!==query||q.parts.some(p=>p.rows&&!p.rows.length))return null
  const answer=book.ask(q)
  if(answer.feeling)return null
  while(answer.consult());
  // The catalogue decides eligibility, the gallery's models decide order.
  // A rare, explicitly catalogued subject (e.g. the plaque) can score below
  // the exploratory room's default cut. Never relax a zero or fill an empty seat.
  const scores=answer.p.map((p,i)=>p>0&&rows[i]?.frame&&book.supports(q,i)?p:0)
  const seats=book.choose(scores,false,3,0)
  if(!seats.length)return null
  const first=rows[seats[0]]
  return {label:query,seats,note:first.label?first.frame+' · '+first.label:first.frame}
}
