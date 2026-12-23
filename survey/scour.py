#!/usr/bin/env python3
# scour.py : what the engine and the probes did to the soil, from the survey into walk/moon/scour.js.
#   python3 survey/scour.py [write]
# Without "write" it only shows what it would write. Places in metres, x east, z south, depths in millimetres.
# The survey (land.json, entry "engine") gives the outlines, the marks and the trenches. The finer shape of the marks
# was read by eye in photographs 5892, 5921, 5917, 5918, 5925 and 5858 laid flat on the measured relief
# (scour/py/ortho.py), to about 0.1 m. It hangs on the marks of the survey and moves with them.
import json,os,sys,re,base64,struct
import numpy as np
S=os.path.dirname(os.path.abspath(__file__))+'/'
E=json.load(open(S+'land.json'))['engine']
FILE=S+'../walk/moon/scour.js'
named=lambda l,n:next(q for q in l if n in q['name'])
poly=lambda q:[(p['x'],p['z']) for p in q['polygon']]

# Laid on the ground as it now stands (NORTH in make_land.py), 5858, 5866, 5870, 5872 and 5873 agree to 5 cm on the trench,
# from the south-west and from the north-west. In 5886 it still lies open, at 110:32:50. In 5902, at 110:42:21, it is trodden
# under: Aldrin has just come round this foot. Beside the pad the probe lies in it. FURROW is the part beyond the probe's tip.
FURROW=[[-1.74,-5.64],[-1.75,-6.],[-1.77,-6.42],[-1.82,-6.66],[-1.86,-6.86]]
named(E['trenches'],'north rod')['line'][1:]=[[-1.31,-4.8],[-1.4,-5.12],[-1.47,-5.42],FURROW[-1]]

# 1. The slide. The probe of the north leg cut its trench while Eagle still moved: from the far end to the pad.
t=np.array(named(E['trenches'],'north rod')['line'],float)
slide=t[0]-t[-1]          # so far, and that way, did Eagle move
origin=-slide             # there the engine stood when the probe first touched

# 2. West edge of the swept ground, as x for each z, with the width of the change in metres and a step in millimetres.
#    Where 5892 shows it as a sharp line I traced it. It moves with the three points of the survey.
#    South of the broken step it goes on as two low wedges, straight like the grooves: the shadow of the first grows
#    to 7 cm and stops at z 2.2, that of the second to 3 cm at z 2.6.
line=np.array(poly(E['unswept'][0])[:3]);old=np.array([(0,.2),(.7,.9),(1.,3.)])
moved=lambda z:np.interp(z,line[:,1],line[:,0])-np.interp(z,old[:,1],old[:,0])
north=poly(named(E['swept'],'north'));west=[north[0],north[5],north[4]]
deep=1000*named(E['marks'],'step')['depth']/40
edge=[(west[2][1]-4,west[2][0]+1.5,2.,0),(west[2][1],west[2][0],1.6,0),(west[1][1],west[1][0],1.,0),(west[0][1],west[0][0],.5,0),(-.15,-.22,.2,0)]
for z,x,step in [(.1,.05,0),(.25,.15,34),(.42,.25,44),(.6,.3,46),(.78,.3,46),(1.02,.35,46),(1.25,.5,44),(1.42,.52,30),(1.5,.6,9),(1.65,.68,3),(1.9,.75,5),(2.1,.81,12),(2.26,.84,0),(2.38,.86,2),(2.58,.905,5),(2.68,.93,0),(3.4,1.,0)]:
    edge.append((z,x+moved(z),.05,step*deep))
edge+=[(4.5,1.25,.5,0),(8.,2.6,2.,0)]

# 3. Clods beside the east pad: middle and half axes.
c=np.array(poly(E['unswept'][1]));lo,hi=c.min(0),c.max(0);clods=[*(lo+hi)/2,*((hi-lo)/2*1.2)]

# 4. Marks: what, width and depth in millimetres, points.
CRACK,TRENCH,PLATE,PIT,WALL,DITCH=range(6)
marks=[]
add=lambda what,wide,deep,*pts:marks.append((what,wide,deep,[tuple(map(float,p)) for p in pts]))
def tied(name,x,z):       # my reading follows the mark of the survey
    m=named(E['marks'],name);return lambda *p:[(a+m['x']-x,b+m['z']-z) for a,b in p]
for q in E['trenches']:
    l=[tuple(v) for v in q['line']]
    # 5918: the second furrow starts as the crack among the grooves below, and its clods lie to the west.
    if 'second' in q['name']: l=[(l[0][0],l[0][1]-.27),*l[1:]][::-1]
    if 'north rod' in q['name']: l=l[:-1]
    add(TRENCH,1000*q['width'],1000*q['depth'],*l)
# From rim to rim 24 to 27 cm. The Sun, 13 degrees high, never reached its floor, so it was 5 cm deep at least. It ran out toward
# the far end. What the probe threw out lies on its west side. Round its near end the soil sank toward it.
for i,j,wide,d in [(0,3,270,56),(2,4,240,52),(3,5,190,46)]: add(DITCH,wide,d,*FURROW[i:j])
add(PIT,380,22,(-1.62,-5.66),(-1.3,-5.92))
n=tied('cracked crust',.15,-1.6)
for wide,d,pts in [(13,11,[(-.02,-1.51),(.05,-1.58)]),(12,15,[(-.25,-1.57),(-.28,-1.45),(-.2,-1.44),(-.1,-1.45)]),(12,14,[(-.3,-1.42),(-.27,-1.36),(-.3,-1.33)]),
  (11,14,[(-.15,-1.45),(-.17,-1.35)]),(10,12,[(-.1,-1.4),(-.12,-1.36)]),(12,14,[(0,-1.45),(.01,-1.4)]),(13,16,[(.2,-1.55),(.27,-1.58),(.3,-1.56),(.37,-1.59),(.43,-1.65),(.47,-1.71)]),
  (12,15,[(.55,-1.68),(.59,-1.63),(.63,-1.66)]),(13,16,[(.59,-1.63),(.56,-1.55),(.6,-1.53),(.65,-1.5)]),(12,14,[(.2,-1.25),(.19,-1.22),(.22,-1.18)]),
  (12,14,[(-.75,-1.12),(-.69,-1.06),(-.7,-.98),(-.62,-.92)]),(11,12,[(-.69,-1.06),(-.6,-1.09)])]: add(CRACK,wide,d*.6,*n(*pts))
# East of them the crust is broken, with some open holes.
add(WALL,150,3,*n((.44,-1.36),(.45,-1.17)))
for x,z,wide,d in [(.5,-1.44,50,12),(.46,-1.29,42,12),(.4,-1.35,42,11),(.78,-1.28,40,9),(.56,-1.03,55,14)]: add(PIT,wide,d,*n((x,z)))
s=tied('step',.3,.8)
for x,z,wide,d in [(-.02,1.57,110,24),(.45,1.7,160,30),(.67,1.2,150,26),(.12,1.28,110,24),(-.3,2.7,200,26),(.95,3.35,140,22),(1.2,.85,120,22),(1.65,.8,90,16),(.95,.22,90,16)]: add(PIT,wide,d,*s((x,z)))
p=tied('raised crust',-1.75,-4.7)
# 5918 and 5858: a plate with a sharp edge is the west side of the trench, .24 m wide. Behind it is a crack, and another plate.
rod=np.array(named(E['trenches'],'north rod')['line'],float);side=lambda z:np.interp(-z,-rod[:,1],rod[:,0])-.055
add(PLATE,240,30,*[(side(z),z) for z in (-5.35,-5.1,-4.85,-4.6)])
add(PLATE,200,20,*p((-1.98,-4.98),(-1.78,-4.66)))
# On the plate stands a lump that throws a shadow of 25 cm to the west, the same in 5858, 5870, 5902 and 5903.
add(WALL,56,46,(-1.56,-5.09),(-1.53,-4.99))
for wide,d,pts in [(24,20,[(-1.55,-4.5),(-1.57,-4.59),(-1.6,-4.67),(-1.61,-4.78),(-1.68,-4.95)]),(10,8,[(-1.1,-4.6),(-1.17,-4.68),(-1.2,-4.8),(-1.17,-4.9)])]: add(CRACK,wide,d,*p(*pts))
w=tied('pushed-up soil',4.3,-1.9)
# 5925 and 5926 laid on the relief both put the broken crust here, in an arc along the pad, .24 m from the point of the survey.
# The survey says 3 to 5 cm high. The soil west of it is as bright as any, which only a slow swelling of 2 cm allows.
add(WALL,80,20,*w((4.22,-1.73),(4.31,-1.62),(4.39,-1.54),(4.48,-1.5)))
for wide,d,pts in [(16,12,[(4.22,-1.7),(4.25,-1.68),(4.28,-1.65),(4.3,-1.61),(4.34,-1.58),(4.35,-1.55),(4.34,-1.51),(4.36,-1.48)]),(14,10,[(4.36,-1.6),(4.41,-1.57)]),
  (14,10,[(4.37,-1.55),(4.39,-1.51)]),(10,8,[(4.47,-1.44),(4.49,-1.38),(4.49,-1.33)])]: add(CRACK,wide,d,*w(*pts))
# The first of the four grooves is the thin line south of the step, which is part of the edge above.
for q in E['grooves'][1:]:
    if 'ridge' in q['how']: add(PLATE,70,9,*q['line'])
    else: add(CRACK,18 if 'crack' in q['how'] else 16,13 if 'crack' in q['how'] else 9,*q['line'])

cm=lambda v:int(round(100*v))
out=[cm(origin[0]),cm(origin[1]),*map(cm,clods),len(edge)]
for z,x,soft,step in edge: out+=[cm(z),cm(x),cm(soft),int(round(step))]
for what,wide,deep_,pts in marks:
    out+=[what,int(round(wide)),int(round(deep_)),len(pts)]
    for x,z in pts: out+=[cm(x),cm(z)]
data=base64.b64encode(struct.pack('<%dh'%len(out),*out)).decode()
print('Eagle slid',np.round(slide,2),'m; engine at first touch',np.round(origin,2),'; edge',len(edge),'points; marks',len(marks),'; numbers',len(out),'; characters',len(data))
if sys.argv[1:2]==['write']:
    text=open(FILE).read();new,n=re.subn(r"const DATA='[^']*'","const DATA='%s'"%data,text);assert n==1
    open(FILE,'w').write(new);print('written into',FILE)
else: print(data)
