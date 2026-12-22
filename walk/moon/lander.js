// Eagle, as it stood after the landing. Its shape was measured on fourteen
// photographs of the moonwalk and in NASA's own handbook of the lander.
import {gather} from './shapes.js'
import {createFoils} from './foil.js'
import {lower} from './lander-lower.js'
import {upper} from './lander-upper.js'

// The ladder leg pointed west, thirteen degrees round to the south.
export const HEADING=257
export function create(kit){
  const {T,standing,ground}=kit,group=new T.Group();group.name='Eagle'
  // Inside the group +z is forward, toward the ladder, and +x is crew left.
  group.rotation.y=Math.PI-HEADING*Math.PI/180
  group.position.y=ground.height(0,0)-.08
  standing.add(group);group.updateMatrixWorld()
  const foil=createFoils(kit),tools={...kit,foil,group,gather:()=>gather(T),
    // From the lander's own frame to a place at the site.
    at:(x,y,z)=>group.localToWorld(new T.Vector3(x,y,z))}
  const halves=[lower(tools),upper(tools)].filter(Boolean)
  return {
    group,at:tools.at,
    solid:halves.flatMap(h=>h.solid??[]),spots:halves.flatMap(h=>h.spots??[]),
    time(t,before){for(const h of halves)h.time?.(t,before)},
    update(dt,view){for(const h of halves)h.update?.(dt,view)},
    dispose(){for(const h of halves)h.dispose?.();group.traverse(o=>o.geometry?.dispose())}
  }
}
