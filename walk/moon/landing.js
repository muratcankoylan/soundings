// The way down. The recorded data of the flight no longer exist, but Aldrin read
// the height and the speed out loud all the way, and the archive has the tape. So
// the path is a smooth curve through what he said, at the second at which he said
// it: within seven feet of every height but the first two. His heights and his
// speeds do not fit each other there, and the curve passes at 786 and 690 feet. It
// is reconstructed, and labelled so.
// Sources: NASA's Apollo 11 Technical Air-to-Ground Voice Transcription, printed
// pages 314 to 317, on the tape of the capsule communicator (HR1.15). Height and
// speed at the change to manual control (410 feet, 50 feet a second): NASA TN
// D-6846. The control room's calls of 60 and 30 seconds agree on one moment. Twenty
// seconds after it Eagle had to be down or turn back.
import {clamp} from './frame.js'

// NASA's timeline has the engine off at 102:45:41.4 (SP-4029). At the speed at which
// Eagle touched down the probes' length takes longer, so here it stops at the ground.
export const CONTACT=369939.6,STOP=369943.5,LAST=369961.5
export const FEET=.3048
// [second on the tape, feet above the ground, feet a second down, feet a second forward], as called.
export const calls=[
  [369783.4,750,23],[369787.8,700,21],[369791.9,600,19],[369796,540,15],[369806.6,400,9],[369812.4,350,4],[369815,330],
  [369826.7,300,3.5,47],[369837.1,270],[369847.7,250,2.5,19],[369857.2,220,3.5,13],[369864.8,200,4.5,11],[369871.3,160,6.5,9],
  [369879.8,120],[369884.9,100,3.5,9],[369895,75,.5,6],[369917,40,2.5],[369920.9,30,2.5,4]
]
// Everything that this desk recorded from the last alarm to the first quiet minute
// on the ground, laid out as in voices.js. A is Armstrong, B Aldrin, H Houston: in
// NASA’s printed words. C is the control room among themselves, written down by a
// machine. The crew could not hear that.
export const tape=["The last minutes","HR1.15",369600,0,221.68,
  [2845184,2876416,2982400,2999296,3048960,3067904,3098112,3131392,3190272,3217408,3255296,3281408,3368960,3383296,3397120,3437568,3475456,3552256,3566080,3586048,3614720,3625984,3686912,3697152,3707392,3730944,3760128,3792896,3806208,3916800,3945472,3961344,3991040,4020224,4048896,4089344,4131328,4155392,4178432,4203520,4283904,4338176,4423168,4434432,4448768,4460032,4470272,4497408,4563456,4606464,4621824,4636672,4654592,4669440,4712960,4817920,4830208,4851200,4860416,4877312,4887040,4896256,4926976,4946944,4988928,5001216,5018624,5048320,5057536,5074944,5101568,5123072,5138432,5167616,5188096,5202432,5220352,5229568,5261312,5294080,5320192,5335552,5353984,5440512,5456896,5495808,5517312,5550592,5603840,5612544,5630464,5642240,5665792,5700608,5709824,5744640,5752832,5804544,5970944,6024704,6040064,6076928,6128128,6155264,6172160,6212608,6227968,6305280,6364160],
  [
    [0,"H",314,"Roger. 1202. We copy it."],
    [3.0,"B",314,"35 degrees. 35 degrees. 750. Coming down to 23."],
    [9.5,"B",314,"700 feet, 21 down, 33 degrees."],
    [13.7,"B",314,"600 feet, down at 19."],
    [18.2,"B",314,"540 feet, down at 30. Down at 15."],
    [27.4,"C",0,"I think we better be quiet."],
    [28.0,"B",314,"At 400 feet, down at 9."],
    [30.2,"C",0,"Okay, the only call-outs from now on will be fuel."],
    [32.1,"B",314,"... forward."],
    [35.0,"B",315,"350 feet, down at 4."],
    [37.4,"B",315,"30, ... one-half down."],
    [44.4,"B",315,"We’re pegged on horizontal velocity."],
    [49.1,"B",315,"300 feet, down 3½, 47 forward."],
    [53.5,"B",315,"... up."],
    [54.4,"B",315,"On 1 a minute, 1½ down."],
    [59.2,"A",315,"70."],
    [66.4,"B",315,"Watch your shadow out there."],
    [69.7,"B",315,"50, down at 2½, 19 forward."],
    [75.6,"B",315,"Altitude-velocity light."],
    [78.6,"B",315,"3½ down, 220 feet, 13 forward."],
    [85.3,"B",315,"11 forward. Coming down nicely."],
    [86.9,"B",315,"200 feet, 4½ down."],
    [88.5,"B",315,"5½ down."],
    [93.4,"B",315,"160, 6 - 6½ down."],
    [95.3,"B",315,"5½ down, 9 forward. That’s good."],
    [99.4,"C",0,"Low level."],
    [102.2,"B",315,"120 feet."],
    [107.0,"B",316,"100 feet, 3½ down, 9 forward. Five percent."],
    [116.4,"B",316,"Okay. 75 feet. There’s looking good. Down a half, 6 forward."],
    [123.9,"H",316,"60 seconds."],
    [126.4,"B",316,"Lights on. ..."],
    [130.2,"B",316,"Down 2½. Forward. Forward. Good."],
    [139.1,"B",316,"40 feet, down 2½. Kicking up some dust."],
    [143.1,"B",316,"30 feet, 2½ down. Faint shadow."],
    [147.1,"B",316,"4 forward. 4 forward. Drifting to the right a little. Okay. Down a half."],
    [152.8,"H",316,"30 seconds."],
    [154.4,"A",316,"Forward drift?"],
    [155.4,"B",316,"Yes."],
    [156.4,"B",316,"Okay."],
    [161.9,"B",316,"CONTACT LIGHT."],
    [165.4,"B",316,"Okay. ENGINE STOP."],
    [167.8,"B",316,"ACA - out of DETENT."],
    [168.5,"A",316,"Out of DETENT."],
    [169.5,"B",316,"MODE CONTROL - both AUTO. DESCENT ENGINE COMMAND OVERRIDE - OFF. ENGINE ARM - OFF."],
    [174.9,"B",317,"413 is in."],
    [179.1,"H",317,"We copy you down, Eagle."],
    [181.2,"C",0,"Okay, everybody, T1. Stand by for T1."],
    [184.9,"A",317,"Houston, Tranquility Base here."],
    [186.6,"A",317,"The Eagle has landed."],
    [188.4,"H",317,"Roger, Tranquility. We copy you on the ground. You got a bunch of guys about to turn blue. We’re breathing again. Thanks a lot."],
    [198.6,"A",317,"Thank you."],
    [200.5,"H",317,"You’re looking good here."],
    [205.1,"A",317,"Okay. We’re going to be busy for a minute."],
    [207.9,"B",317,"MASTER ARM, ON. Take care of the ... I’ll get this ..."],
    [212.5,"C",0,"Okay, all flight controllers, about 45 seconds to T1 stay, no stay."],
    [220.4,"B",317,"Very smooth touchdown."]
  ]]
// Every two seconds from START: metres above the ground, metres a second over it.
export const START=369750,STEP=2
const way=[[635.7,26.15],[600.9,25.85],[567.7,25.55],[536,25.25],[505.7,24.95],[476.9,24.64],[449.6,24.32],[423.7,23.99],[399.3,23.66],[376.3,23.31],[354.6,22.95],[334.3,22.58],[315.2,22.19],[297.3,21.78],[280.5,21.35],[264.7,20.9],[249.7,20.43],[235.5,19.93],[221.9,19.41],[208.9,18.88],[196.3,18.34],[184.3,17.82],[173.1,17.31],[162.8,16.84],[153.2,16.4],[144.3,16.01],[136.1,15.69],[128.7,15.43],[122.1,15.25],[116.2,15.16],[111,15.14],[106.8,15.17],[103.6,15.22],[101.2,15.28],[99.3,15.32],[97.5,15.32],[95.7,15.25],[93.8,15.1],[91.7,14.85],[89.5,14.46],[87.4,13.93],[85.8,13.27],[84.6,12.49],[83.5,11.63],[82.3,10.73],[81,9.8],[79.8,8.87],[78.6,7.98],[77.4,7.15],[76,6.42],[74.4,5.8],[72.5,5.32],[70.5,4.94],[68.3,4.61],[66.4,4.3],[64.7,3.95],[63.2,3.55],[61.5,3.2],[59.2,2.95],[55.9,2.8],[52,2.72],[47.8,2.7],[44,2.71],[40.8,2.75],[38.3,2.79],[36.1,2.82],[33.9,2.84],[31.6,2.84],[29.3,2.8],[27.3,2.72],[25.6,2.6],[24.2,2.44],[23.2,2.27],[22.6,2.09],[22.3,1.91],[22,1.75],[21.6,1.62],[20.9,1.51],[19.7,1.42],[18.3,1.35],[16.8,1.3],[15.4,1.26],[14.2,1.24],[12.9,1.22],[11.5,1.21],[9.9,1.21],[8.3,1.21],[7,1.22],[6.4,1.22],[6.1,1.2],[5.9,1.11],[5.5,0.98],[4.6,0.82],[3.6,0.64],[2.5,0.48],[1.5,0.34],[0.6,0.24],[0,0.1],[0,0],[0,0]]

const N=way.length
const knot=(i,k)=>i<0?2*way[0][k]-way[1][k]:way[Math.min(i,N-1)][k]
// A smooth curve through the table, and its slope.
function curve(u,k){
  const i=clamp(Math.floor(u),0,N-2),f=clamp(u-i,0,1),a=knot(i,k),b=knot(i+1,k),p=(b-knot(i-1,k))/2,q=(knot(i+2,k)-a)/2
  const c=3*(b-a)-2*p-q,d=2*(a-b)+p+q
  return [a+f*(p+f*(c+f*d)),(p+f*(2*c+f*3*d))/STEP,(2*c+6*f*d)/STEP/STEP]
}
// How far there still is to go, added up from the end.
const togo=new Float64Array(N)
for(let i=N-2;i>=0;i--)togo[i]=togo[i+1]+STEP*(way[i][1]+way[i+1][1])/2+STEP*((knot(i,1)-knot(i+2,1))/2-(knot(i-1,1)-knot(i+1,1))/2)/12

const G=1.622
// Where Eagle is at a second of the mission: metres above the ground, metres a
// second downward and forward, metres still to go, and how far it leans back.
// Only its one engine slows it down, so the lean follows from the speeds.
export function flight(t){
  const u=clamp((t-START)/STEP,0,N-1),[height,climb,push]=curve(u,0),[over,slower]=curve(u,1)
  const i=clamp(Math.floor(u),0,N-2),f=u-i,m=8;let rest=togo[i+1]
  for(let j=0;j<m;j++)rest+=curve(i+f+(1-f)*(j+.5)/m,1)[0]*(1-f)*STEP/m
  const landed=t>=STOP+1
  return {height:Math.max(0,height),down:landed?0:-climb,forward:landed?0:Math.max(0,over),togo:Math.max(0,rest),lean:landed?0:Math.atan2(-slower,G+push)}
}
