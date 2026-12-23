// Eagle, as it stood after the landing. Its shape was measured on fourteen
// photographs of the moonwalk and in NASA's own handbook of the lander.
import {gather} from './shapes.js'
import {createFoils} from './foil.js'
import {steps as lower} from './lander-lower.js'
import {steps as upper} from './lander-upper.js'

// The ladder leg pointed west, thirteen degrees round to the south.
export const HEADING=257
export async function create(kit){
  const {T,standing,ground,next}=kit,group=new T.Group();group.name='Eagle'
  // Inside the group +z is forward, toward the ladder, and +x is crew left.
  group.rotation.y=Math.PI-HEADING*Math.PI/180
  group.position.y=ground.height(0,0)-.08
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
    time(t,before){for(const h of halves)h.time?.(t,before)},
    update(dt,view){for(const h of halves)h.update?.(dt,view)},
    dispose(){for(const h of halves)h.dispose?.();group.traverse(o=>o.geometry?.dispose())}
  }
}
