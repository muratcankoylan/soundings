// What a touch does in the rooms, and the one line that says how to walk.
//
// Many people touch what they want to see. When nothing answers, some of them believe that
// they have broken something. So a touch that is no drag is taken as a wish: the guide knows
// the way to most things in here, also when nobody has opened it, and walks there with them.
// A drag, a key or a second touch gives the walk back at once: see body.js. A touch on
// nothing brings back the line that says how to walk. Outside, a touch jumps.
const WALKED=1.6,LOOKED=.6 // metres and radians, by the visitor's own hand
const STAY=9,CALM='You can’t break anything in here.'

// 'take' leads to whatever lies at that point of the picture. It returns the name of it, true
// when the touch has already done something else, or null. 'open' has a line for whoever stands
// where a touch does what nobody would guess: before the photograph that has opened.
export function touches({line,hand,glass=false,take,leading,metres=()=>0,open=()=>''}){
  const word=line.querySelector('.word')
  let clock=0,until=0,begun=false,calmed=false,name=''
  const learned=()=>glass?hand.walked>WALKED&&hand.looked>LOOKED:clock>20||metres()>WALKED
  function say(text,alone=false){
    if(word.textContent!==text)word.textContent=text
    line.classList.toggle('leads',alone)
  }
  return {
    // The visitor has come in. From now on the line stands there until it is no longer needed.
    begin(){begun=true;clock=0},
    tap(x,y,finger){
      const to=take(x,y)
      if(to===true)return
      // Somebody stands there already, or wants no moving view and is there in a moment.
      if(to&&!leading()){until=clock+3;return say(`This is ${to}.`,true)}
      if(to){name=to;return say(`Taking you to ${to}. ${finger?'Touch':'Click'} again to stop.`,true)}
      if(!finger&&learned())return
      until=clock+STAY;say(calmed?'':CALM);calmed=true
    },
    update(dt,away=false){
      clock+=dt
      const here=away?'':open()
      if(name&&(away||!leading())){name='';say('')}
      if(!name&&clock>=until&&word.textContent!==here)say(here,!!here)
      const show=!away&&(!!name||clock<until||!!here||begun&&!learned())
      if(line.hidden===show)line.hidden=!show
    }
  }
}
