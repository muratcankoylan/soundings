// The 24 corners, from the plain ones to the hard ones. Each is one clear thing on one
// print: left, top, width and height as shares of the whole scan. Every one was looked at
// beside its print and beside the prints that look like it. 'also' names the neighbours on
// the film that show the same thing just as well, so whoever finds one of those has found it.
// The number stands in links that people send to each other. It never changes its picture.
// No corner shows a person, and none gives away what another room asks about 5903 or 5931.
const list=[
  [1,'AS11-40-5850',[.13,.60,.26,.26]],
  [2,'AS11-44-6547',[.32,.35,.28,.24],['AS11-44-6548','AS11-44-6549']],
  [3,'S69-39961',[.38,.26,.26,.24],['S69-39959']],
  [4,'AS11-36-5365',[.42,.38,.44,.44],['AS11-36-5363','AS11-36-5364']],
  [5,'AS11-40-5878',[.46,.48,.32,.32],['AS11-40-5877']],
  [6,'AS11-40-5953',[.36,.33,.30,.30]],
  [7,'AS11-37-5446',[.38,.47,.24,.24],['AS11-37-5443','AS11-37-5444','AS11-37-5445']],
  [8,'S69-41567',[.39,.40,.18,.24]],
  [9,'AS11-40-5962',[.33,.30,.28,.26],['AS11-40-5961']],
  [10,'AS11-36-5313',[.21,.22,.48,.48],['AS11-36-5312']],
  [11,'AS11-42-6305',[.08,.30,.36,.28],['AS11-42-6303','AS11-42-6304']],
  [12,'USN-A11-SPLASH',[.28,.03,.30,.40]],
  [13,'AS11-44-6541',[.56,.25,.34,.33],['AS11-44-6542','AS11-44-6543']],
  [14,'AS11-40-5924',[.36,.20,.28,.20],['AS11-40-5923']],
  [15,'AS11-36-5293',[.62,.66,.32,.30]],
  [16,'AS11-40-5952',[.36,.32,.26,.24]],
  [17,'AS11-36-5382',[.24,.42,.50,.52],['AS11-36-5383','AS11-36-5384']],
  [18,'AS11-42-6307',[.20,.44,.44,.26]],
  [19,'AS11-38-5590',[.42,.53,.26,.26],['AS11-38-5574','AS11-38-5591']],
  [20,'AS11-44-6692',[.40,.40,.36,.34]],
  [21,'AS11-42-6326',[.38,.37,.34,.28]],
  [22,'AS11-41-6151',[.36,.52,.42,.24]],
  [23,'AS11-38-5606',[.52,.50,.46,.46]],
  [24,'AS11-38-5609',[.38,.43,.24,.38]]
]
export const riddles=Object.freeze(list.map(([id,frame,box,also=[]])=>Object.freeze({id,frame,box,also,line:'photographs.riddle.'+id})))
export const riddle=id=>riddles.find(r=>r.id===Number(id))??null
