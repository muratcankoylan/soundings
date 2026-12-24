import {notice} from './lines-outside.js'

// One photograph in Shadow is also a door: see outside.js. The companion stays
// at home. It speaks of the door twice in a visit at most, with a good while in
// between and never into something else, and it waits beside the frame. Whoever
// comes home is met there. It has noticed one thing, lets the photograph have
// its turn, and may ask one question.
const print={x:4.38,z:-6.36},post={x:2.05,z:-5.1},pause=90
export const invitations=['shadow.letter','shadow.plan','shadow.chosen','shadow.tour','shadow.there','shadow.guest','shadow.door','door.stood','door.again','door.prints']

export function door(kit){
  const {friend,outside}=kit,{said,trip}=friend.walk
  const far=me=>Math.hypot(me.x-print.x,me.z-print.z)
  // Whether the photograph is somewhere in front of them.
  const facing=me=>-(Math.sin(me.yaw)*(print.x-me.x)+Math.cos(me.yaw)*(print.z-me.z))>far(me)*.5
  let trips=0,last=-Infinity,home=-1,dark=0,open=false,shown=false,taken=false
  trip.follow(outside)

  // The line that would fit now, or null. Somebody has been out there from this
  // browser before, and whoever it was knows the door.
  function choose(id){
    if(!outside.ready||outside.open||outside.trips||friend.clock-last<pause||invitations.filter(id=>said.has(id)).length>1)return null
    const next=/^(?:shadow\.door|door\.again)$/.test(id)&&trip.traces&&!said.has('door.prints')?'door.prints':id
    return said.has(next)?null:next
  }
  function wait(seconds,leave=me=>far(me)>9){friend.go(post,{seconds,leave})}
  function shine(){last=friend.clock;friend.wave(3);wait(40)}
  function invite(id,options){
    const next=choose(id)
    if(!next||!friend.say(next,{hold:7,...options}))return false
    shine();return true
  }

  function welcome(){
    trips=outside.trips;dark=0
    // Company that was only asked back later has nothing to welcome.
    if(friend.clock-trip.at>8)return
    home=0;friend.wave(3);wait(14,me=>far(me)>5)
    const line=notice(trip.news,{said,through:outside.through&&trip.from==='The Photographs',rooms:friend.walk.visited})
    if(line)friend.say(line,{after:1.6,hold:6})
    // Only boots that were on the ground bring something in.
    else if(trip.walked&&!said.has('shadow.dust'))friend.say('shadow.dust',{after:1.6,hold:6})
  }
  function ask(){
    const missed=()=>{trip.earth=false;return 'after.earth.no'}
    friend.ask({id:'after.earth',text:friend.line('after.earth'),seconds:16,words:null,
      yes(){trip.earth=true;return 'after.earth.yes'},no:missed,unsure:missed})
  }
  function homecoming(dt,me,busy){
    home+=dt
    dark=outside.open||outside.airing||friend.speaking?0:dark+dt
    // An open question keeps the photograph shut. Nobody has to answer first.
    if(friend.asking?.id==='after.earth'&&far(me)<3.2)friend.dismiss()
    if(home<3||busy||friend.speaking||friend.asking)return
    if(outside.airing){
      if(!shown){shown=true;friend.say(facing(me)?'shadow.tv':'shadow.air',{hold:8})}
    }else if(home>120)home=-1
    else if(home>12&&dark>3&&me.still>1.2&&!me.busy&&far(me)>3.2&&trip.been&&trip.earth===null&&!said.has('after.earth'))ask()
  }

  return {invite,
    // busy: the room is in the middle of something with them.
    update(dt,me,busy=false){
      taken=busy
      // It does not come along. While the photograph is open it stands aside.
      if(open!==outside.open>.05){open=!open;if(open)wait(900,()=>!outside.open)}
      if(trips!==outside.trips)welcome()
      if(home>=0)return homecoming(dt,me,busy)
      if(busy||me.busy||friend.speaking||friend.asking||kit.escort?.moving)return
      if(outside.guest&&!outside.letter&&!said.has('shadow.guest'))invite('shadow.guest')
      else if(me.still>.8&&far(me)<4.6)invite('shadow.door')
    },
    leave(){home=-1;open=false},
    // In a quiet moment, once there has been time for the projector. Nobody finds out by
    // themselves that a photograph is a door.
    idle(){
      const next=friend.clock>30&&!taken?choose('door.again'):null
      if(next)shine()
      return next
    },
    // For somebody who is lost.
    hint:()=>outside.ready&&!outside.trips?friend.line('door.again'):null,
    // They are home again, and nobody has greeted them yet.
    get fresh(){return trips!==outside.trips},
    snapshot:()=>({trips,home,shown,told:invitations.filter(id=>said.has(id))})
  }
}
