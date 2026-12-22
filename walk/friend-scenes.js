import {scene as shadow} from './scene-shadow.js'
import {scene as descent} from './scene-descent.js'
import {scene as step} from './scene-step.js'
import {scene as photographs} from './scene-photographs.js'
import {scene as investigations} from './scene-investigations.js'

// One thing per room that only two people can do there. Each scene receives
// the same kit from walk.js and returns {rooms, enter, update, leave, idle}.
export const scenes=[shadow,descent,step,photographs,investigations]
