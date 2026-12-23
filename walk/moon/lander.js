// Eagle, as it stood after the landing. Its shape was measured on fourteen
// photographs of the moonwalk and in NASA's own handbook of the lander, and the way it
// stands in all 118 photographs of the site together: see docs/tranquility.md.
import {gather} from './shapes.js'
import {createFoils} from './foil.js'
import {steps as lower} from './lander-lower.js'
import {steps as upper} from './lander-upper.js'
import {toward} from './frame.js'

// The ladder leg points west, 14.6 degrees round to the south (.3 more or less). The
// ground falls to the east, so Eagle leans back from its ladder by 4.4 degrees (.2), and
// to the south by 1.7 (.35). Published are 13 to 15 degrees, 4.5 and .5.
export const HEADING=255.4,LEAN={back:4.36,south:1.7}
// Eagle's own frame: +z is forward, toward the ladder, +x is crew left, +y is up from
// the undersides of the feet. This is how it lies in the frame of the site.
const PLACE=[-.008,-.1,-.001],TURN=[-.02103,-.6117,-.03497,.79004]
const AXES=(([x,y,z,w])=>{
  const l=2/(x*x+y*y+z*z+w*w)
  return [[1-l*(y*y+z*z),l*(x*y+w*z),l*(x*z-w*y)],[l*(x*y-w*z),1-l*(x*x+z*z),l*(y*z+w*x)],[l*(x*z+w*y),l*(y*z-w*x),1-l*(x*x+y*y)]]
})(TURN)
// A place on Eagle as [x,y,z] of the site, and a place of the site in Eagle's frame.
export const toSite=(x,y,z)=>PLACE.map((v,i)=>v+AXES[0][i]*x+AXES[1][i]*y+AXES[2][i]*z)
export const toEagle=(x,y,z)=>AXES.map(a=>a[0]*(x-PLACE[0])+a[1]*(y-PLACE[1])+a[2]*(z-PLACE[2]))
// The same as a matrix, for something that hangs on Eagle.
export const pose=T=>new T.Matrix4().compose(new T.Vector3(...PLACE),new T.Quaternion(...TURN).normalize(),new T.Vector3(1,1,1))
// Metres to the crew's left and out along the ladder, on the ground. Only the heading
// counts here: this is for what lies or stands beside Eagle and does not lean with it.
const [E,S]=toward(HEADING)
export const beside=(left,out)=>[S*left+E*out,S*out-E*left]

export async function create(kit){
  const {T,standing,next}=kit,group=new T.Group();group.name='Eagle'
  pose(T).decompose(group.position,group.quaternion,group.scale)
  standing.add(group);group.updateMatrixWorld()
  const foil=createFoils(kit),tools={...kit,foil,group,gather:()=>gather(T),
    // From the lander's own frame to a place at the site.
    at:(x,y,z)=>group.localToWorld(new T.Vector3(x,y,z))}
  // Nothing out here is more work than Eagle. Between two steps the room in which
  // the visitor still stands draws a frame.
  for(const work=foil.paint();!work.next().done;)await next()
  const halves=[]
  for(const half of [lower,upper])for(const work=half(tools);;await next()){
    const {done,value}=work.next()
    if(done){halves.push(value);break}
  }
  return {
    group,at:tools.at,
    solid:halves.flatMap(h=>h.solid??[]),spots:halves.flatMap(h=>h.spots??[]),
    // The low posts are the foot pads. No stone of ours may lie in one.
    clear:halves.flatMap(h=>h.solid??[]).filter(s=>!s.from&&s.top===.16).map(({x,z})=>({x,z,r:.48})),
    time(t,before){for(const h of halves)h.time?.(t,before)},
    update(dt,view){for(const h of halves)h.update?.(dt,view)},
    dispose(){for(const h of halves)h.dispose?.();group.traverse(o=>o.geometry?.dispose())}
  }
}
