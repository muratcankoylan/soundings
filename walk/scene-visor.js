// Who is taking this picture? The magnifier follows the visitor's eyes across
// the portrait. Finding the small white figure in the visor is the visitor's
// own discovery, and the catalogue is only asked afterwards. Whoever has looked
// that closely may want to stand there too. 'invite' says so, if it is possible.
export function visor({friend,room},arrive=()=>{},invite=()=>false){
  const look=room.objects.look
  let phase='wait',time=0
  const to=next=>{phase=next;time=0}
  function update(dt,me){
    time+=dt
    if(phase==='wait'&&look.near&&me.still>.5&&!friend.asking){
      arrive()
      if(look.found)return to('found')
      friend.say('visor.find',{hold:7});to('search')
    }else if(phase==='search'){
      if(!look.near)return to('wait')
      if(look.found)return to('found')
      if(time>13&&!friend.speaking){friend.say('visor.hint',{hold:6});to('help')}
    }else if(phase==='help'){
      if(!look.near)return to('wait')
      if(look.found)to('found')
    }else if(phase==='found'&&time>.5){
      const next=line=>()=>{to('told');return line}
      friend.ask({id:'visor.person',text:friend.line('visor.person'),yes:next('visor.yes'),no:next('visor.no'),
        unsure:next('visor.no'),silence:next('visor.no'),seconds:16})
      to('asked')
    }else if(phase==='told'&&time>5.5&&!friend.speaking){
      if(!invite()){friend.say('visor.lead',{hold:6});friend.lead([[4.97,-.45]],{seconds:45})}
      to('walk')
    }else if(phase==='walk'){
      if(me.ahead==='prints'&&me.still>.5&&Math.hypot(me.x-4.97,me.z+.35)<1.1){friend.say('visor.shadow',{hold:7});to('done')}
      else if(time>60)to('done')
    }
  }
  return {update,get phase(){return phase},
    leave(){if(phase!=='done')to(phase==='walk'||phase==='told'||phase==='asked'?'done':'wait')},
    get busy(){return !['wait','done'].includes(phase)}}
}
