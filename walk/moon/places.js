// Where everything stood that the crew carried out, in one table. The parts out here take
// their places from it, so that a better survey changes this file alone.
//
// The places come from the crew's own photographs. The cameras of 118 frames were solved
// together, with Eagle's known corners as the ruler, and the lines of sight to a thing in
// several frames were crossed. docs/tranquility.md tells how, and how it was tested.
//
// x, z     metres east and south of the middle of Eagle. How high a thing stands says the
//          ground, for each of its feet.
// error    how many metres that may be off
// bearing  where it points, in degrees from north, and within: how many degrees that may be off
// lean     how many degrees it leans out of the upright, and toward where
// seen     the frames of film AS11-40 that show it and were used
// from     when it was put there, and until: when it was taken away again
import {parse,toward} from './frame.js'

export const PLACES={
  // The foot of the pole. The rod along the top points to the bearing.
  flag:{x:-8.21,z:-6.49,error:.12,bearing:109.1,within:1,lean:[2.5,86],seen:'5874, 5875, 5885, 5886, 5905, 5920, 5925, 5948 to 5950, 5961 and 5962'},
  // The middle of the tripod. Where the camera on it looked: see television.js.
  television:{x:-15.52,z:-18.39,error:.27,seen:'5884, 5907, 5920, 5946 to 5950 and 5961'},
  // The foot of the staff. Its arm points to the bearing, so the foil faces 87.
  sheet:{x:-3.99,z:-7.54,error:.1,bearing:357.1,within:2,lean:[3.7,139],seen:'5872, 5873, 5885, 5886, 5895, 5916, 5920, 5925, 5946 to 5950 and 5961 to 5963'},
  // The same staff without its foil, planted again. All three frames look at it from one
  // side: how it leans across that view is good to one degree, and along it to two.
  staff:{x:-3.68,z:-7.41,error:.25,lean:[5.5,325],seen:'5967 to 5969'},
  // The middle of the drum. The bearing is that of the long sides of its base. Drawn over
  // 5948, 5951 and 5953 its outline lies at x -.03, z 28.29 and points to 359.
  seismometer:{x:-.04,z:28.30,error:.32,bearing:0,within:8,seen:'5948 to 5951 and 5953'},
  // The middle of the tray, which is low on the side of the bearing. Drawn over 5952 its
  // outline lies at x -2.27, z 21.05 and points to 266.6. The survey says -2.29, 21.10 and
  // 263.8.
  reflector:{x:-2.28,z:21.08,error:.24,bearing:265.3,within:1.5,seen:'5946 to 5950 and 5952'},
  // The walking-stick camera, in four places. The grip points to the bearing.
  camera:[
    // Put down and taken up again in the television picture.
    {from:parse('110:55:34'),until:parse('110:57:40'),x:11.51,z:5.03,error:.3,bearing:219,within:10,seen:'5931'},
    // Set down on a stone that is half buried. He looks at the stone in the television
    // picture, and takes the camera up again at 111:10:50.
    {from:parse('111:00:00'),until:parse('111:10:50'),x:.79,z:19.63,error:.22,bearing:94,within:8,seen:'5946 to 5952'},
    // At the edge of Little West. Four frames, a few steps apart, meet its foot within 5 cm.
    {from:parse('111:11:55'),until:parse('111:13:12'),x:58.28,z:8.27,error:.5,bearing:267,within:8,lean:[4,302],seen:'5954, 5957, 5958 and 5959'},
    // At the left end of the shelf in the television picture, "underneath the MESA" on
    // the radio. How it lay is not known, nor where it went when its film was out.
    {from:parse('111:14:58'),until:parse('111:23:28'),x:-1.91,z:-2,error:.6,bearing:198.4,within:90,lying:true}
  ],
  // The bag of rubbish. Its knot points to the bearing. Its shape was measured against
  // Eagle, so it leans as she does. It lay in a hollow: y is the height of its underside,
  // from its top in 5850, 5864, 5865, 5872, 5915, 5927 and 5931, within .03. Where the
  // ground here is higher, it sits that much deeper in the soil.
  bag:{from:parse('109:31:00'),x:-.99,z:2.08,y:-.135,error:.12,bearing:282.4,within:4,lean:[4.7,97],seen:'5850, 5864, 5872 to 5874, 5887, 5961 and 5962'},
  // The ring of the scoop for the first soil.
  ring:{from:parse('109:36:08'),x:-3,z:2.55,error:.12,lean:[18.6,62],seen:'5864'},
  // Beside the reflector, from the plate to the red tip.
  boom:{from:parse('111:04:30'),x:-1.24,z:21.43,tip:[-.955,21.805],error:.3,seen:'5952'},
  // A red strip, from its bare west end to its east end.
  strip:{from:parse('111:02:00'),x:1.21,z:22.71,tip:[1.575,22.93],error:.35,seen:'5946 to 5953'},
  // The first of two core tubes. The hammer is seen on television from 111:15:04 to 111:15:36.
  // How far it leaned toward the camera follows from the way its shadow runs, within 6 degrees.
  core:{from:parse('111:14:50'),until:parse('111:15:45'),x:-3.83,z:-6.95,error:.16,lean:[21.5,118],seen:'5963 and 5964'},
  // The television cable: metres east, metres south, and how high it stands off the
  // ground. At 0 it is pressed into the dust. It kept the curl of its reel. Each point is
  // where the line of sight of its photograph meets our ground, so when the ground changes
  // they have to be worked out again. In the shadow of Eagle, within 4.8 m before it was
  // moved and from 4.9 to 6.5 m after, nothing of it can be seen, and there the course is a guess.
  cable:{error:.3,seen:'5872 to 5874, 5901, 5905, 5907 and 5920',
    // Armstrong's foot was caught in it at 110:22:41. Aldrin freed him, and then pulled the
    // cable straight past the flag.
    moved:parse('110:23:20'),
    // Before that it lay as 5872 to 5874 show it, closer to Eagle: from 6.2 to 7.6 m west 5873
    // shows it from three metres away, and the furrows it cut in the soil on its west side.
    first:[
      [-2.79,-1.57,.01],[-3.01,-1.69,0],[-3.21,-1.81,.01],[-3.4,-1.9,.01],[-3.58,-1.97,.02],[-3.77,-2.03,.01],[-4,-2.09,0],[-4.17,-2.14,.02],
      [-4.26,-2.18,.03],[-4.32,-2.23,.02],[-4.38,-2.3,0],[-4.44,-2.41,0],[-4.5,-2.57,0],[-4.55,-2.78,.01],[-4.61,-3,.01],[-4.67,-3.2,.01],
      [-4.75,-3.39,0],[-4.83,-3.58,0],[-4.94,-3.77,.01],[-5.05,-3.96,.01],[-5.13,-4.12,0],[-5.19,-4.3,0],[-5.25,-4.52,.01],[-5.31,-4.7,.03],
      [-5.38,-4.83,.03],[-5.45,-4.93,.02],[-5.59,-5.08,.01],[-5.71,-5.21,.02],[-5.79,-5.32,.05],[-5.81,-5.37,.06],[-5.84,-5.44,.08],[-5.86,-5.5,.1],
      [-5.89,-5.55,.09],[-5.96,-5.65,.07],[-6,-5.69,.06],[-6.09,-5.78,.01],[-6.12,-6.02,.01],[-6.15,-6.26,.01],[-6.21,-6.45,.01],[-6.33,-6.58,.02],
      [-6.45,-6.72,.01],[-6.49,-6.87,.01],[-6.52,-7.02,.01],[-6.6,-7.1,.03],[-6.67,-7.17,.03],[-6.76,-7.27,.01],[-6.83,-7.36,.01],[-6.93,-7.59,.01],
      [-6.99,-7.7,.01],[-7.04,-7.77,.02],[-7.09,-7.91,.01],[-7.15,-7.98,.01],[-7.17,-8.03,.02],[-7.25,-8.05,.02],[-7.29,-8.08,.01],[-7.35,-8.26,.01],
      [-7.42,-8.46,.01],[-7.48,-8.51,.01],[-7.55,-8.63,.01],[-7.61,-8.75,.02],[-7.61,-8.81,.03],[-7.73,-8.9,.04],[-7.78,-8.99,.04],[-7.79,-9.05,.05],
      [-7.79,-9.1,.05],[-7.78,-9.19,.07],[-7.79,-9.26,.06],[-7.84,-9.35,.05],[-7.88,-9.4,.04],[-7.91,-9.44,.04],[-7.95,-9.5,.02],[-7.97,-9.56,.01],
      [-7.98,-9.62,.01],[-7.97,-9.73,0],[-7.99,-9.81,0],[-8.03,-9.85,0]
    ],
    // After that, as in 5905 and 5920, and beside the table as in 5901.
    then:[
      [-2.79,-1.57,.01],[-2.94,-1.92,.01],[-3.12,-2.03,.01],[-3.28,-2.06,.01],[-3.45,-2.09,.01],[-3.53,-2.24,.01],[-3.67,-2.28,.01],[-3.83,-2.3,.01],
      [-4.02,-2.33,.01],[-4.13,-2.3,.03],[-4.23,-2.32,.01],[-4.3,-2.35,.01],[-4.34,-2.44,.01],[-4.44,-2.49,.01],[-4.56,-2.47,.01],[-4.68,-2.4,.01],
      [-4.85,-2.42,.01],[-5.08,-2.52,.01],[-5.4,-2.66,.01],[-5.75,-2.78,.01],[-6.1,-2.85,.01],[-6.42,-2.86,0],[-6.49,-2.85,0],[-6.55,-2.85,0],
      [-6.59,-2.89,0],[-6.62,-2.98,.02],[-6.66,-3.05,.02],[-6.72,-3.11,.01],[-6.83,-3.2,.01],[-6.87,-3.24,0],[-6.9,-3.31,0],[-6.89,-3.38,0],
      [-6.85,-3.52,0],[-6.84,-3.6,0],[-6.85,-3.64,0],[-6.88,-3.71,.02],[-6.89,-3.76,.03],[-6.89,-3.82,.06],[-6.88,-3.9,.09],[-6.86,-3.97,.11],
      [-6.85,-4.04,.13],[-6.87,-4.08,.14],[-6.91,-4.11,.12],[-6.97,-4.12,.11],[-7.13,-4.12,.08],[-7.31,-4.11,.02],[-7.4,-4.12,0],[-7.45,-4.14,0],
      [-7.48,-4.17,0],[-7.49,-4.24,0],[-7.46,-4.37,0],[-7.45,-4.48,0],[-7.45,-4.57,0],[-7.48,-4.67,0],[-7.53,-4.76,0],[-7.59,-4.84,.05],
      [-7.62,-4.92,.06],[-7.62,-5.03,.07],[-7.62,-5.09,.04],[-7.61,-5.19,.02],[-7.59,-5.26,0],[-7.53,-5.36,0],[-7.49,-5.43,0],[-7.49,-5.5,.01],
      [-7.52,-5.56,.05],[-7.58,-5.64,.05],[-7.61,-5.7,.03],[-7.62,-5.78,.01],[-7.57,-5.86,0],[-7.47,-5.94,0],[-7.39,-6.01,0],[-7.37,-6.06,0],
      [-7.4,-6.12,.01],[-7.49,-6.2,.03],[-7.57,-6.29,.02],[-7.6,-6.33,0],[-7.61,-6.38,0],[-7.61,-6.47,0],[-7.6,-6.65,.01],[-7.61,-6.81,0],
      [-7.63,-6.99,0],[-7.63,-7.17,.04],[-7.62,-7.27,.04],[-7.61,-7.41,.02],[-7.6,-7.64,.01],[-7.6,-7.83,0],[-7.61,-8.01,.01],[-7.65,-8.2,.01],
      [-7.71,-8.4,0],[-7.78,-8.61,.03],[-7.8,-8.66,.05],[-7.83,-8.76,.04],[-7.86,-8.84,0],[-7.85,-8.9,0],[-7.82,-8.97,0],[-7.74,-9.12,.01],
      [-7.71,-9.21,.01],[-7.7,-9.26,.01],[-7.71,-9.32,.01],[-7.74,-9.4,0],[-7.84,-9.58,0],[-7.94,-9.74,0],[-8.03,-9.85,0]
    ],
    // From there on to the tripod it lay still. From 9.55 to 10.1 m west and from 10.55 to
    // 10.9 m west it is a guess: nothing shows it there.
    north:[
      [-8.08,-9.89,0],[-8.23,-9.98,0],[-8.3,-10.05,0],[-8.34,-10.11,0],[-8.41,-10.25,0],[-8.45,-10.32,0],[-8.49,-10.35,0],[-8.57,-10.39,0],[-8.67,-10.44,0],
      [-8.7,-10.47,0],[-8.73,-10.51,0],[-8.75,-10.58,0],[-8.77,-10.71,0],[-8.79,-10.76,0],[-8.85,-10.81,0],[-8.92,-10.84,0],[-9,-10.86,.01],[-9.04,-10.9,.02],
      [-9.06,-10.95,.03],[-9.08,-11.01,.04],[-9.14,-11.14,.01],[-9.24,-11.28,0],[-9.31,-11.39,.02],[-9.4,-11.47,.01],[-9.45,-11.53,0],[-9.5,-11.62,.01],
      [-9.56,-11.77,.02],[-9.63,-11.88,.01],[-9.72,-11.99,0],[-9.86,-12.11,.02],[-10.03,-12.25,.02],[-10.13,-12.35,0],[-10.18,-12.42,0],[-10.2,-12.48,.01],
      [-10.21,-12.54,.01],[-10.2,-12.6,.01],[-10.15,-12.72,0],[-10.1,-12.85,0],[-10.09,-12.92,0],[-10.09,-12.99,0],[-10.11,-13.06,0],[-10.16,-13.14,0],
      [-10.23,-13.21,0],[-10.33,-13.28,.04],[-10.47,-13.37,.03],[-10.53,-13.42,.02],[-10.57,-13.49,.01],[-10.57,-13.56,0],[-10.55,-13.71,.01],[-10.56,-13.79,.01],
      [-10.58,-13.87,.01],[-10.63,-13.95,.01],[-10.72,-14.05,0],[-10.87,-14.19,0],[-11.03,-14.34,0],[-11.21,-14.52,0],[-11.37,-14.68,0],[-11.52,-14.81,.01],
      [-11.68,-14.92,.02],[-11.79,-15,.01],[-11.82,-15.04,0],[-11.83,-15.1,0],[-11.74,-15.23,.02],[-11.72,-15.29,.03],[-11.74,-15.37,.02],[-11.79,-15.44,.02],
      [-11.9,-15.54,0],[-12.02,-15.63,.04],[-12.06,-15.66,.05],[-12.14,-15.73,.06],[-12.25,-15.89,.02],[-12.36,-16.05,.03],[-12.47,-16.17,.06],[-12.59,-16.3,.03],
      [-12.66,-16.41,.01],[-12.75,-16.57,0],[-12.81,-16.64,.01],[-12.89,-16.7,.01],[-13.03,-16.78,0],[-13.18,-16.86,0],[-13.28,-16.94,0],[-13.36,-17.02,0],
      [-13.43,-17.11,.02],[-13.47,-17.14,.02],[-13.54,-17.17,.01],[-13.67,-17.19,0],[-13.87,-17.21,0],[-14,-17.23,.01],[-14.1,-17.27,.02],[-14.2,-17.33,.04],
      [-14.34,-17.45,.01],[-14.44,-17.53,0],[-14.51,-17.56,0],[-14.57,-17.57,0],[-14.63,-17.57,.01],[-14.71,-17.54,.03]
    ]}
}

// How a shape has to be turned to stand as its row in the table says. 'as' is how it was
// drawn: where it points there, and how it leans.
export function stands(T,{bearing,lean=[0,0]},as={}){
  const {bearing:drawn=90,lean:out=[0,0]}=as,up=new T.Vector3(0,1,0),q=new T.Quaternion()
  const staff=([deg,to])=>{const a=deg*Math.PI/180,[e,s]=toward(to);return new T.Vector3(e*Math.sin(a),Math.cos(a),s*Math.sin(a))}
  // First upright, then round, then over to its own side.
  return new T.Quaternion().setFromUnitVectors(up,staff(lean))
    .multiply(q.setFromAxisAngle(up,(drawn-(bearing??drawn))*Math.PI/180))
    .multiply(new T.Quaternion().setFromUnitVectors(staff(out),up))
}
