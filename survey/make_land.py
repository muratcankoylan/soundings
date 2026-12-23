#!/usr/bin/env python3
"""Writes walk/moon/land.js: the ground of Tranquility Base as measured in the crew's photographs.

  python3 survey/make_land.py [folder that holds walk/] [--shadows] [--stones]

Reads the survey beside it (land.json, poses.json and relief.json) afresh each time and runs the real
walk/moon/ground.js in Node to see where its skyline runs, so it also has to run again when ground.js changes.
It works in a folder of its own, puts walk/moon/land.js and tests/moon-land.json in place at the end, and prints how
well everything agrees. That takes a minute or two.

With --shadows it first compares the shadows in the photographs with those that the ground of the survey alone would
throw (shadows.py beside it, three to ten minutes) and keeps what they say in shadows.json, which every later run uses.
With --stones it does the same for the sizes and shapes of the stones whose row in the survey has changed (shapes.py and
shapes.json), and with --stones --all for every stone, which takes five to fifteen minutes.
Both are needed again when the craters, heights or stones of the survey have changed; the script says so.
"""
import sys,json,os,re,shutil,subprocess,tempfile,multiprocessing
import numpy as np
from functools import lru_cache
from scipy.ndimage import gaussian_filter as blur,spline_filter,map_coordinates
from scipy.sparse import csr_matrix,vstack
from scipy.sparse.linalg import lsqr

S=os.path.dirname(os.path.abspath(__file__))+'/'
args=[a for a in sys.argv[1:] if not a.startswith('-')];TREE=os.path.abspath(args[0]) if args else os.path.dirname(S[:-1])
OUT=TREE+'/walk/moon/land.js'
land=json.load(open(S+'land.json'))
land['craters']=[c for c in land['craters'] if c['id']!='e_l6'] # 5930 and 5940 show only trodden clods there, no black hole
for k,b in enumerate(land['stones_small']): # The survey has used a name twice.
    if any(b['id']==o['id'] for o in land['stones_small'][:k]): b['id']+='_'+str(k)
grids=json.load(open(S+land['relief']))
cameras={c['id'][-4:]:c['position'] for c in json.load(open(S+'poses.json'))['cameras']}
patch=land.get('cameras_patch') # until they stood in poses.json
if isinstance(patch,str) and os.path.exists(patch):cameras.update({c['id'][-4:]:c['position'] for c in json.load(open(patch))['cameras']})
RADIUS=1737400.;EYE=1.6;EDGE=120;STEP=8
# The land from 25 to 130 metres: heights that photographs from places far apart agree on, and the stones and hollows that lie
# there. far.json beside this program holds what was read there.
FARLAND=os.path.join(os.path.dirname(os.path.abspath(__file__)),'far.json');farland=json.load(open(FARLAND)) if os.path.exists(FARLAND) else dict(heights=[],agreed=[],stones=[],hollows=[])
SHADOWS=S+'shadows.json';afresh='--shadows' in sys.argv;told={} if afresh or not os.path.exists(SHADOWS) else json.load(open(SHADOWS))
SHAPES=S+'shapes.json';formed=json.load(open(SHAPES)) if os.path.exists(SHAPES) and '--stones' not in sys.argv else {}
smooth=lambda a,b,x:(lambda t:t*t*(3-2*t))(np.clip((np.asarray(x,float)-a)/(b-a),0,1))

# --- how numbers become letters: see 'words', 'whole' and 'square' in ground.js
LETTERS='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
def many(v,n):
    v=int(round(v));assert 0<=v<64**n,v
    return ''.join(LETTERS[v//64**(n-1-i)%64] for i in range(n))
signed=lambda v,n:many(round(v)+64**n//2,n)
def square(h,unit):
    a=np.rint(h/unit).astype(int);n=len(a);b=np.pad(a,((1,0),(1,0)))
    # Each height is told from its three neighbours: left + above - corner.
    e=b[1:,1:]-b[1:,:-1]-b[:-1,1:]+b[:-1,:-1];return ''.join(many(v+31,1) if -31<=v<=31 else '/'+signed(v,2) for v in e.ravel()),a*unit

# --- craters. The same two shapes as in ground.js. The softer one fits the survey's own points as well as its bowls
# do or better, because old craters have no edge (0.044 against 0.054 m left over at the north one).
def bowl(r,depth,rim):
    r=np.asarray(r,float);u=r*r
    return np.where(r<1,-depth*(1-u)*(1-.18*u)+rim*smooth(.55,1,r),np.where(r<2.6,rim*smooth(2.6,1,r)/np.maximum(r,1)**3,0))
crest=lambda d,depth:min(.22,.036*d/depth)
def relief(r,depth,fresh,high=.22):
    r=np.asarray(r,float);rim=high*depth;sharp=np.where(r<1,depth*(r*r-1)+rim,rim*np.maximum(r,1)**-3.2)
    return smooth(2.6,1.7,r)*(fresh*sharp+(1-fresh)*(-depth*np.exp(-((r/.72)**2.2))+.10*depth*np.exp(-(((r-1.15)/.38)**2))))
craters=[c for c in land['craters'] if c['id']!='west']
# Not in the survey, but 5956, 5957 and 5958 show it: a soft hollow on the north-west inner wall of Little West. Its place
# and size are read from its light and shade: good to 1 m, the depth to about 40 percent.
if all(np.hypot(c['x']-61.3,c['z']+13.7)>2.5 for c in craters): craters.append(dict(id='lw_wall',x=61.3,z=-13.7,d=5.,depth=.6,rim=0,fresh=0,how='seen in 5956, 5957 and 5958 from one place'))
# And a small one on its near wall, whose black spot stands in 5954 and 5956: good to 1 m along the line of sight.
if all(np.hypot(c['x']-67.8,c['z']+.9)>1.5 for c in craters): craters.append(dict(id='lw_near',x=67.8,z=-.9,d=1.,depth=.24,rim=0,fresh=1,source='AS11-40-5954, 5956'))
# The white bag lies in a hollow: its top is only .27 high in 5872, 5915, 5927 and 5931, within two centimetres (walk/moon/places.js).
if all(np.hypot(c['x']+.99,c['z']-2.08)>.7 for c in craters): craters.append(dict(id='bag',x=-.99,z=2.08,d=1.05,depth=.12,rim=0,fresh=0,source='AS11-40-5872, 5915, 5927, 5931'))
first=['little_west','double_west','double_east'];craters.sort(key=lambda c:(first.index(c['id']) if c['id'] in first else 9,-c['d']))
great=craters[0];assert great['id']=='little_west'
of_survey={c['id']:[c['x'],c['z'],c['d'],c['depth'],c.get('rim') or 0] for c in craters}
# Little West was measured once more, more closely: little_west.py tells how.
NEARER=S+'little_west.json';nearer=json.load(open(NEARER)) if os.path.exists(NEARER) else None
if nearer:
    v=nearer['crater'];next(c for c in craters if c['id']==v['id']).update(x=v['x'],z=v['z'],d=v['d'],dug=(v['depth'],v['fresh']),oval=dict(east_west=v['oval'],north_south=1/v['oval']),drop=v['drop'])
for id,v in told.get('craters',{}).items(): # width, place and depth that throw the shadow of the photographs
    c=next((c for c in craters if c['id']==id),None)
    if c is None or max(abs(a-b) for a,b in zip(v['survey'],of_survey[id]))>.02: print('NOTE: the survey of',id,'has changed since shadows.json was made: run once with --shadows')
    # A shallow one has no sharp edge. With one it would look like a plate.
    if c: c.update(x=v['x'],z=v['z'],d=v['d'],dug=(v['depth'],min(v['fresh'],max(0,v['depth']/v['d']/.1-.6))))
# The survey lists one dish at e_c8. 5934 looks down into it from 2.7 m and shows two hollows side by side, both full of
# shadow, so at least a quarter as deep as wide (places are good to 2 cm in this photograph).
for c in [c for c in craters if c['id']=='e_c8']:
    c.update(x=19.09,z=8.04,d=.17,dug=(.05,1.));craters.append(dict(c,id='e_c8b',x=19.23,z=8.1,d=.15,dug=(.045,1.)))
if told.get('great'): # as deep as its wide shadow says
    if max(abs(a-b) for a,b in zip(told['great']['survey'],of_survey['little_west']))>.02: print('NOTE: the survey of little_west has changed since shadows.json was made: run once with --shadows')
    great['depth']=told['great']['depth']
# An oval is used where the survey measured one alone. The two halves of the double crater overlap as rounds.
oval=lambda c:float(np.sqrt(c['oval']['east_west']/c['oval']['north_south'])) if c.get('oval') and 'double' not in c['id'] else 1.
# The survey gives a floor and a rim, both from the level around. The function for craters has other numbers, so they
# are worked out from those two. In the south-east crater the shadow of the rim proves it: in 5944 it reaches 0.95 m
# from the crest with the Sun at 14.9 degrees, so the crest is 0.25 m above the floor there, as in this shape.
@lru_cache(None)
def shape_of(id,d,depth,rim,more):
    c=dict(id=id,d=d,depth=depth,rim=rim,more=more or 1)
    if c['depth']<0: return c['depth'],0. # a heap
    q=(c.get('rim') or 0)/c['depth'];f=float(np.clip((q-.10)/(.12+.22*q),0,1));deep=c['depth']*c.get('more',1)
    if c['d']<1.4: # here not the depth was measured but how much of the width lies in the shade: that has to agree
        f=max(f,.5);want=shaded(lambda r:bowl(r,c['depth'],c.get('rim') or 0),c['d']);a,b=.02*c['d'],.3*c['d']
        for _ in range(12):m=(a+b)/2;a,b=(m,b) if shaded(lambda r:relief(r,m,f,crest(c['d'],m)),c['d'])<want else (a,m)
        return (a+b)/2,f
    return min(deep/(1-.22*f),deep+f*.036*c['d']),f
def shaded(profile,d): # share of the width without Sun, when it stands 14.6 degrees high in the east
    x=np.linspace(1.8,-1,281);g=profile(np.abs(x))-.2605*x*d/2;return float((np.maximum.accumulate(g)>g+1e-9)[x<=1].mean())
def shape(c): return c.get('dug') or shape_of(*(c.get(k) for k in('id','d','depth','rim','more')))
def broad(r,soft=.06): # the great one, its edge rounded as in ground.js
    r=np.asarray(r,float);return sum(bowl(np.abs(r+k),great['depth'],.55) for k in(-soft,0,soft))/3
lip=lambda:float(broad(np.linspace(.9,1.3,81)).max())
def dish(c,x,z):
    r=np.hypot((x-c['x'])/oval(c),(z-c['z'])*oval(c))/(c['d']/2)
    if c is great: return broad(r)
    depth,f=shape(c);return relief(r,depth,f,crest(c['d'],depth) if depth>0 else .22)

# --- the measured square of one metre. Large craters are taken out of it, and ground.js puts them back as clean
# bowls; the rest is smoothed by .7 m. That order agrees best with the light and shade in 56 photographs
# (correlation .321, against .312 for the heights as they are and .28 for a rest smoothed by 3 m).
T=grids['true'];Y=np.array(T['y'],float);SIZE=len(Y);FROM=T['x0'];assert T['z0']==FROM and T['step']==1
flag=lambda g:np.array([[int(v) for v in r] for r in g['measured']],float)
seen=flag(T);x=FROM+np.arange(SIZE);X,Z=np.meshgrid(x,x)
inside=[c for c in craters if c['d']>=1.5 and np.abs([c['x']-X.mean(),c['z']-Z.mean()]).max()<SIZE/2-1]
share={}
rest=Y.copy()
for turn in range(4): # how much of each bowl the grid holds already
    for c in inside:
        d=np.hypot(X-c['x'],Z-c['z']);k=d<max(2.4,c['d']*.85);b=dish(c,X,Z)[k];w=np.sqrt(np.where(seen[k]>0,1,.2))
        others=sum((share.get(o['id'],0)*dish(o,X,Z)[k] for o in inside if o is not c),np.zeros(k.sum()))
        A=np.c_[np.ones(k.sum()),X[k]-c['x'],Z[k]-c['z'],b];share[c['id']]=float(np.clip(np.linalg.lstsq(A*w[:,None],(Y[k]-others)*w,rcond=None)[0][3],0,1.25))
for c in inside:
    rest-=share[c['id']]*dish(c,X,Z)
    # Where the metres hold a wide crater well they are the better measure of its depth.
    if c['d']>=4 and seen[np.hypot(X-c['x'],Z-c['z'])<c['d']/2].mean()>.5: c['more']=float(np.clip(share[c['id']],.8,1.25))
w=np.where(seen>0,1,.3);even=lambda s:blur(rest*w,s,mode='nearest')/blur(w,s,mode='nearest')
# In the north and close round the lander the photographs do not confirm the smallest humps (shade6.py), so there it is
# smoothed by 2 m.
box=lambda a,b,c,d:smooth(a-2,a+2,X)*smooth(b+2,b-2,X)*smooth(c-2,c+2,Z)*smooth(d+2,d-2,Z)
doubt=np.maximum(box(2,26,-36,-10),box(-10,14,-10,2));calm=even(.7)*(1-doubt)+even(2.)*doubt
# It ends along the outline of what was measured, not along the edges of a square.
sure=smooth(.12,.62,blur(seen,2.2,mode='constant'))
# Where few points were solved, the feet of stones that were sighted from two places or more are the surest heights.
feet=[(b['x'],b['z'],b['y']-sum(float(dish(c,b['x'],b['z'])) for c in craters if c['d']>=.8)) for b in land['boulders'] if b.get('y') is not None and 'cross' in (b.get('how') or '') and max(abs(b['x']-X.mean()),abs(b['z']-Z.mean()))<SIZE/2-1]
reach=[np.exp(-((X-a)**2+(Z-b)**2)/(2*2.2**2)) for a,b,_ in feet];few=1-.75*smooth(.2,.7,blur(seen,1.3))
calm=calm+few*sum(w*(y-map_coordinates(calm,[[b-FROM],[a-FROM]],order=1)[0]) for w,(a,b,y) in zip(reach,feet))/(sum(reach)+.35);sure=np.maximum(sure,few*np.max(reach,0))

# What the shadows add to the heights, on the same square. Inside a black shadow the survey has no points.
bent=np.zeros((SIZE,SIZE))
for v in told.get('ground',[]):
    q=np.array(v['cm'],float)/100;j,i=v['z']-FROM,v['x']-FROM;bent[j:j+q.shape[0],i:i+q.shape[1]]+=q
    if np.abs(np.array(v['survey'])-Y[j:j+q.shape[0]:4,i:i+q.shape[1]:4]).max()>.05: print('NOTE: the heights of the survey have changed since shadows.json was made: run once with --shadows')

# --- the real ground, asked in Node
PROBE='''
import {readFileSync,writeFileSync} from 'node:fs'
const [,,tree,what,from,to]=process.argv,g=await import(tree+'/walk/moon/ground.js'),b=readFileSync(from),p=new Float64Array(b.buffer.slice(b.byteOffset,b.byteOffset+b.length)),out=new Float64Array(p.length/2)
const f=what==='height'?g.createGround().height:g[what]
for(let i=0;i<out.length;i++)out[i]=f(p[i*2],p[i*2+1])
writeFileSync(to,Buffer.from(out.buffer))
'''
room=tempfile.mkdtemp(prefix='make-land-');os.makedirs(room+'/walk/moon');open(room+'/probe.mjs','w').write(PROBE);open(room+'/package.json','w').write('{"type":"module"}')
for f in('ground.js','frame.js'):shutil.copy(TREE+'/walk/moon/'+f,room+'/walk/moon/')
def ask(what,x,z):
    x=np.asarray(x,float);np.stack([x.ravel(),np.asarray(z,float).ravel()],1).tofile(room+'/p');r=subprocess.run(['node',room+'/probe.mjs',room,what,room+'/p',room+'/h'],capture_output=True,text=True)
    if r.returncode: raise SystemExit(r.stderr)
    return np.fromfile(room+'/h').reshape(x.shape)

# --- the skyline: a slope and a distance for 120 bearings
sky=sorted(land['skyline'],key=lambda s:s['azimuth']);az=np.array([s['azimuth'] for s in sky],float);assert len(az)==120
want=np.array([s['elevation'] for s in sky],float)
def soft(v,s): return blur(np.asarray(v,float),s,mode='wrap')
line=lambda r,up:EYE+r*np.tan(np.radians(up))+r*r/(2*RADIUS)
ridge=np.full(120,np.nan)
for i,s in enumerate(sky):
    if s.get('ridge'):
        least,best,most=s['ridge']['metres'];ridge[i]=np.clip(best,least,most)
    elif s['elevation']<-.55: ridge[i]=2360 # no ridge: the plain itself ends there
near_ridge=ridge<130 # it stands on the measured square, not beyond it
k=np.isfinite(ridge)&~near_ridge;far=np.exp(np.interp(az,az[k],np.log(ridge[k]),period=360))
# A ridge that is only known within wide limits stands where it is no more than 11 m high.
far=np.minimum(far,np.maximum(170,np.where(want>.3,(11-EYE)/np.tan(np.radians(np.maximum(want,.3))),1e9)));far=np.clip(np.exp(soft(np.log(far),1.6)),150,2400)
inner=soft(near_ridge,1.2) # share of the bearings where a ridge closer by makes the line
up=want-.22*smooth(.25,.75,inner)

def spline(f):o=1-f;return np.stack([o**3/6,(4-6*f*f+3*f**3)/6,(4-6*o*o+3*o**3)/6,f**3/6],-1)
# --- the square of four metres: what the photographs from several places say and the one of eight cannot follow
MID=96;FOUR=4;mx=-MID+FOUR*np.arange(2*MID//FOUR+1);mn=len(mx);mid=np.zeros((mn,mn));seen_far=np.array(farland['heights'],float).reshape(-1,4)
if len(seen_far): # where the metres were measured themselves they stay
    a,b=seen_far[:,0],seen_far[:,1];within=np.maximum(np.abs(a-X.mean()),np.abs(b-Z.mean()))<SIZE/2-1;held=np.where(within,map_coordinates(sure*smooth(0,6,np.minimum(X-X.min(),X.max()-X)-1)*smooth(0,6,np.minimum(Z-Z.min(),Z.max()-Z)-1),[b-FROM,a-FROM],order=1,mode='nearest'),0.);seen_far=seen_far[held<.5]
def fours(x,z): # the weights of its points at some places
    x=np.asarray(x,float).ravel();z=np.asarray(z,float).ravel();u=(x+MID)/FOUR;v=(z+MID)/FOUR;i=np.floor(u).astype(int);j=np.floor(v).astype(int);k=(i>0)&(j>0)&(i<mn-2)&(j<mn-2);i=np.clip(i,1,mn-3);j=np.clip(j,1,mn-3);p=spline(u-i);q=spline(v-j)*k[:,None]
    R=np.repeat(np.arange(len(x)),16);J=(j[:,None]-1+np.arange(4))[:,:,None];I=(i[:,None]-1+np.arange(4))[:,None,:];return csr_matrix(((q[:,:,None]*p[:,None,:]).ravel(),(R,(J*mn+I).reshape(len(x),-1).ravel())),shape=(len(x),mn*mn))
def follow(points): # x, z, how much is missing there, how sure
    # It is nothing where nobody saw anything, and nothing along its edge.
    global mid
    B=fours(points[:,0],points[:,1]);w=1/points[:,3];i=np.arange(mn*mn).reshape(mn,mn);inner_=np.minimum(np.minimum(*np.mgrid[:mn,:mn]),mn-1-np.maximum(*np.mgrid[:mn,:mn]))>2
    turns=[]
    for a,b,c in((i[:,:-2],i[:,1:-1],i[:,2:]),(i[:-2],i[1:-1],i[2:])):
        q=a.size;turns.append(csr_matrix((np.r_[np.ones(q),-2*np.ones(q),np.ones(q)]/.10,(np.tile(np.arange(q),3),np.r_[a.ravel(),b.ravel(),c.ravel()])),shape=(q,mn*mn)))
    A=vstack([B.multiply(w[:,None]),*turns,csr_matrix((np.where(inner_,1/.22,1e4).ravel(),(i.ravel(),i.ravel())))]).tocsr();y=np.r_[(points[:,2]+B@mid.ravel())*w,np.zeros(A.shape[0]-len(w))]
    mid=lsqr(A,y,atol=1e-8,btol=1e-8,iter_lim=3000)[0].reshape(mn,mn);mid[~inner_]=0

# --- the square of eight metres
W=grids['wide'];G=np.array(W['y'],float);known=flag(W);n=len(G);assert W['x0']==-EDGE and W['step']==STEP and n==31
gx=-EDGE+STEP*np.arange(n);PAD=2;px=-EDGE+STEP*np.arange(-PAD,n+PAD);PX,PZ=np.meshgrid(px,px);m=len(px);free=(np.abs(PX)<=EDGE)&(np.abs(PZ)<=EDGE)
# How deep the land lies under the line at the edge: as the survey carries it on, within reason.
edge=np.array([map_coordinates(G,[[(-np.cos(np.radians(a))*112+EDGE)/STEP],[(np.sin(np.radians(a))*112+EDGE)/STEP]],order=1)[0] for a in az])
under=np.clip(soft(line(112.,up)-edge,2.5),.5,5.);under=np.where(inner>.4,np.minimum(under,1.2),np.maximum(under,.9));under=np.clip(soft(under,1.5),0,6.3)
def rows(x,z): # the weights of the padded square at some places
    x=np.asarray(x,float).ravel();z=np.asarray(z,float).ravel();u=(x-px[0])/STEP;v=(z-px[0])/STEP;i=np.clip(np.floor(u).astype(int),1,m-3);j=np.clip(np.floor(v).astype(int),1,m-3);p=spline(u-i);q=spline(v-j)
    R=np.repeat(np.arange(len(x)),16);J=(j[:,None]-1+np.arange(4))[:,:,None];I=(i[:,None]-1+np.arange(4))[:,None,:];return csr_matrix(((q[:,:,None]*p[:,None,:]).ravel(),(R,(J*m+I).reshape(len(x),-1).ravel())),shape=(len(x),m*m))
facts=[] # rows, heights, trust in 1/m
def fact(x,z,y,sigma): facts.append((rows(x,z),np.asarray(y,float).ravel(),1/np.broadcast_to(np.asarray(sigma,float),np.shape(np.ravel(y))).ravel()))
k=(X%2==0)&(Z%2==0);fact(X[k],Z[k],calm[k],np.where(blur(seen,1.)[k]>.3,.08,.25))
GX,GZ=np.meshgrid(gx,gx);out=np.maximum(np.abs(GX-X.mean()),np.abs(GZ-Z.mean()))>SIZE/2-3;away=np.hypot(GX-great['x'],GZ-great['z'])>great['d']*.72
near_far=np.array([np.hypot(seen_far[:,0]-a,seen_far[:,1]-b).min() if len(seen_far) else 1e9 for a,b in zip(GX.ravel(),GZ.ravel())]).reshape(GX.shape)
k=out&away&(known>0);fact(GX[k],GZ[k],G[k],np.where(near_far[k]<9,.6,.15))
k=out&away&(known==0);fact(GX[k],GZ[k],G[k],np.where(np.hypot(GX,GZ)[k]<90,1.,4.))
# The rim of the great crater is not level. Under its middle the land is the mean of that.
R=great['d']/2;rim=great['y_rim'] if isinstance(great.get('y_rim'),dict) else {k:great['y']+.1*great['depth'] for k in('west','south','north','east')}
for a in range(0,360,15):
    s,c=np.sin(np.radians(a)),-np.cos(np.radians(a));y=(rim['east' if s>0 else 'west']*s*s+rim['south' if c>0 else 'north']*c*c)-lip();fact([great['x']+s*R],[great['z']+c*R],[y],.10)
fact([great['x']],[great['z']],[np.mean(list(rim.values()))-lip()],.10)
# The lens hung 1.31 m over the ground. East of x 40 that is the best height there is.
for name in [c for c,p in cameras.items() if p[0]>30]:
    p=cameras[name];y=p[1]-1.31-sum(float(dish(c,p[0],p[2])) for c in craters if c['d']>=1.4);fact([p[0]],[p[2]],[y],.12)
# Farther out the feet of boulders and the edges of craters are the only heights that were crossed from two places.
for b in [*land['boulders'],*craters]:
    if b.get('y') is None or b is great or max(abs(b['x']-X.mean()),abs(b['z']-Z.mean()))<SIZE/2-3 or max(abs(b['x']),abs(b['z']))>EDGE-6 or 'cross' not in (b.get('how') or ''): continue
    fact([b['x']],[b['z']],[b['y']-sum(float(dish(c,b['x'],b['z'])) for c in craters if c is not b and c['d']>=1.4)],.15)
holes=[dict(id='far_%d'%i,x=x,z=z,d=d,dug=(depth,fresh)) for i,(x,z,d,depth,fresh) in enumerate(farland['hollows'])]
if len(seen_far):fact(seen_far[:,0],seen_far[:,1],seen_far[:,2]-sum(dish(c,seen_far[:,0],seen_far[:,1]) for c in craters+holes if c['d']>=1.4),np.hypot(seen_far[:,3],.06))
bend=[] # how little the land turns between the points
idx=np.arange(m*m).reshape(m,m)
for a,b,c,s in((idx[:,:-2],idx[:,1:-1],idx[:,2:],1),(idx[:-2],idx[1:-1],idx[2:],1)):
    q=a.size;bend.append(csr_matrix((np.r_[np.ones(q),-2*np.ones(q),np.ones(q)]*s,(np.tile(np.arange(q),3),np.r_[a.ravel(),b.ravel(),c.ravel()])),shape=(q,m*m)))
a,b,c,d=idx[:-1,:-1],idx[:-1,1:],idx[1:,:-1],idx[1:,1:];q=a.size;bend.append(csr_matrix((np.r_[np.ones(q),-np.ones(q),-np.ones(q),np.ones(q)]*1.4,(np.tile(np.arange(q),4),np.r_[a.ravel(),b.ravel(),c.ravel(),d.ravel()])),shape=(q,m*m)))
bend=vstack(bend).tocsr();loose=np.where(np.hypot(PX-great['x'],PZ-great['z'])<34,.25,.07).ravel() # on its walls it may turn faster
part=bend.copy();part.data=np.ones_like(part.data);bend=csr_matrix(bend.multiply((np.asarray(part.sum(1)).ravel()/(part@loose))[:,None]))
# West of the measured square nobody measured the ground, and carried on from there it swells up: from panorama 4 its
# line stood a sixth of a degree over the photographed one, from panorama 3 a tenth. So it is lower there, fading out over twelve metres.
SWELL=.25*(1-smooth(3,15,np.hypot(PX+44,PZ+3)))
def settle(outer,extra=()):
    fixed=~free.ravel();A=[];B=[]
    for r,y,w in [*facts,*extra]: A.append(csr_matrix(r.multiply(w[:,None])));B.append(y*w)
    A.append(bend);B.append(np.zeros(bend.shape[0]));A=vstack(A).tocsc();B=np.concatenate(B)-A[:,np.nonzero(fixed)[0]]@outer.ravel()[fixed]
    h=outer.copy().ravel();h[~fixed]=lsqr(A[:,np.nonzero(~fixed)[0]],B,atol=1e-8,btol=1e-8,iter_lim=4000)[0];return h.reshape(m,m)-SWELL

# --- places where photographs were taken, for the rules about what may be made up
spots=[]
for p in sorted(cameras.values()):
    if p[1]<4 and all(np.hypot(p[0]-a,p[2]-b)>1.5 for a,b in spots): spots.append((p[0],p[2]))

# --- stones: every one of the survey, as wide and as high as it was measured
def frames(b): return [f for f in re.findall(r'\b5\d{3}\b',str(b.get('frames') or '')+' '+str(b.get('source') or '')+' '+str(b.get('how') or '')) if f in cameras]
def share_across(b,seed): # how deep it is for its width: only a few are described from two sides
    how=(b.get('how') or '').lower();w=re.search(r'width (\d?\.\d+) to (\d?\.\d+)',how)
    if 'long' in how and 'longer than high' not in how: return .5
    if 'flat slab' in how or 'narrow' in how: return .6
    return np.clip(float(w[1])/float(w[2]),.55,.95) if w else .62+.3*seed
rocks=[];seen_ids={};other=[]
# What shapes.py found in the photographs. The rest get the share of the surveyed height that the found ones have in the middle.
lower=float(np.median([(r.get('parts') or [r])[0]['high']/r['survey'][3] for r in formed.get('stones',{}).values()])) if formed else .85
for b in land['boulders']+land['stones_small']:
    if b.get('x') is None: continue
    if seen_ids.get(b['id'])==(b['x'],b['z']): continue
    seen_ids[b['id']]=(b['x'],b['z']);how=(b.get('how') or '').lower();roll=np.random.default_rng(int(abs(b['x']*1000)+abs(b['z']*7000)));seed=roll.random()
    near=min((cameras[f] for f in frames(b)),key=lambda p:np.hypot(p[0]-b['x'],p[2]-b['z']),default=(0,0,0))
    vx,vz=b['x']-near[0],b['z']-near[2];l=np.hypot(vx,vz) or 1;vx/=l;vz/=l # it was looked at along this line
    said=how.split('rays from')[0].split('seen from')[0].split('measured in')[0];lump=0 if re.search('round|dome|mound|smooth',said) else 2 if re.search('point|wedge|tooth|triangle|pyramid|sharp tip|tip points',said) else (1,3)[int(roll.integers(2))]
    one=dict(id=b['id'],of=b['id'],x=b['x'],z=b['z'],d=b['d'],high=b['high']*lower,yaw=np.arctan2(-vx,-vz)+.35*(roll.random()-.5),wide=share_across(b,seed),pale=bool(re.search('pale|white|bright',how)) and 'bright east' not in how,lump=lump);found=formed.get('stones',{}).get(b['id'])
    if found and max(abs(v-w) for v,w in zip(found['survey'],(b['x'],b['z'],b['d'],b['high'])))>.02: found=None;other.append(b['id'])
    if found and found['after']>.19: found=None # nothing drawn there looks like the photographs
    if b['id']=='pair_r': # two stones, as the survey says
        for q,(x_,z_) in enumerate(re.findall(r'\((-?[\d.]+), (-?[\d.]+)\)',how)): rocks.append({**one,'id':'pair_r%d'%q,'x':float(x_),'z':float(z_)})
    elif b['id']=='ssw_53': # three or four low stones close together, a metre in all
        for q,(o,d_,h_) in enumerate(((-.31,.38,1.),(.05,.33,.7),(.36,.28,.75))): rocks.append({**one,'id':'ssw_53%d'%q,'x':b['x']-vz*o+vx*.1*(-1)**q,'z':b['z']+vx*o+vz*.1*(-1)**q,'d':d_,'high':one['high']*h_})
    elif b['id'] in formed.get('read',{}): rocks.append({**one,'high':formed['read'][b['id']]})
    elif found:
        for q,p in enumerate(found.get('parts') or [found]): rocks.append({**one,'id':b['id']+'b'*q,'x':b['x']+p.get('dx',0),'z':b['z']+p.get('dz',0),'d':p['long'],'high':p['high'],'wide':p['wide'],'yaw':p['yaw'],'lump':p['shape'],'solved':1})
    elif b.get('split') and b['d']>=.4: # two halves beside each other
        a_=max(one['wide'],.56)*b['d'];c_,s_=np.cos(one['yaw']),np.sin(one['yaw'])
        for way,h_ in((-1,1.),(1,.8)): rocks.append({**one,'id':b['id']+'b'*(way>0),'x':b['x']+way*.27*b['d']*c_,'z':b['z']-way*.27*b['d']*s_,'d':a_,'wide':min(1.,b['d']*.46/a_),'high':one['high']*h_,'yaw':one['yaw']+np.pi/2+way*.12})
    else: rocks.append(one)
if other and formed: print('NOTE: the survey of',', '.join(other),'has changed since shapes.json was made: run once with --stones')
def half(r,ux,uz): c,s=np.cos(r['yaw']),np.sin(r['yaw']);return r['d']/2*np.hypot(ux*c-uz*s,r['wide']*(ux*s+uz*c)) # half as wide as it is along a line
shifted=[]
def apart(): # Those that lie close together may touch but not cut into each other.
  for turn in range(3):
    for i,a in enumerate(rocks):
        for b in rocks[:i]:
            dx,dz=b['x']-a['x'],b['z']-a['z'];l=np.hypot(dx,dz)
            if l>=(a['d']+b['d'])/2: continue
            if l<.02: raise SystemExit('the survey has one stone twice: %s and %s'%(a['id'],b['id']))
            ux,uz=dx/l,dz/l;over=half(a,ux,uz)+half(b,ux,uz)-l
            if over>0 and turn<1 and not(a.get('solved') or b.get('solved')):
                for r in(a,b): r['yaw']=np.arctan2(-ux,-uz) # their narrow sides face
                over=half(a,ux,uz)+half(b,ux,uz)-l
            if over>0:
                for r in(a,b): r['wide']=max(.4,r['wide']-over/r['d'])
                over=half(a,ux,uz)+half(b,ux,uz)-l
            if over>.002:
                shifted.append('%s and %s %.2f m'%(a['id'],b['id'],over));a['x']-=ux*over/2;a['z']-=uz*over/2;b['x']+=ux*over/2;b['z']+=uz*over/2
apart()
def letters_of(r): return signed(r['x']*100,3)+signed(r['z']*100,3)+many(r['d']*100,2)+many(r['high']*100,2)+many(int(round((r['yaw']%(2*np.pi))/(2*np.pi)*64))%64,1)+many(int(np.clip(round((r['wide']-.4)/.08),0,7))+8*r['pale']+16*r['lump'],1)

def write(fine,coarse):
    texts={}
    texts['fine'],a=square(fine,.004);texts['coarse'],b=square(coarse,.02);texts['middle'],_=square(mid,.01);texts['there'],_=square(there,.01)
    bits=np.r_[np.array(farland['agreed'] or np.zeros(n*n),int).ravel(),np.zeros(5,int)];texts['agreed']=''.join(many(int(''.join(map(str,bits[i:i+6])),2),1) for i in range(0,n*n,6))
    size=lambda d:many(np.clip(np.log(d/.1)/np.log(30)*63,0,63),1)
    texts['distant']=''.join(signed(x*13,2)+signed(z*13,2)+size(d)+many(int(np.clip(round((high/d-.12)/.08),0,7))+8*int(np.clip(round((tone-.8)/.16),0,3))+32*bool(blocky),1) for x,z,d,high,tone,blocky in farland['stones'])
    texts['hollows']=''.join(signed(x*13,2)+signed(z*13,2)+size(d/3)+many(int(np.clip(round((depth/d-.02)/.02),0,7))+8*int(np.clip(round(fresh*7),0,7)),1) for x,z,d,depth,fresh in farland['hollows'])
    pits=''.join(signed(c['x']*100,3)+signed(c['z']*100,3)+many(min(4095,c['d']*100),2)+signed((c['depth'] if c is great else shape(c)[0])*250,2)+many(63*shape(c)[1],1)+many(32+64*np.log(oval(c)),1) for c in craters)
    text=f'''// The ground round Eagle, measured in the crew's own photographs. survey/make_land.py
// writes this file from the survey: change that, not this. One letter is a number
// from 0 to 63, and ground.js and stones.js say how they are put together.
// Heights in metres within 36 m of the lander: what lies on the second square.
export const fine={{from:{FROM},step:1,size:{SIZE},unit:.004,text:'{texts['fine']}'}}
// How much higher the land lies than the third square says, where photographs from places
// that lie apart tell it.
export const middle={{from:{-MID},step:{FOUR},size:{mn},unit:.01,text:'{texts['middle']}'}}
// Round Little West: what the photographs from its rim tell more closely, on knots one metre apart.
export const there={{from:{closer.FROM if nearer else 46},north:{closer.NORTH if nearer else -30},step:1,size:{len(there)},unit:.01,text:'{texts['there']}'}}
// The land to 120 m, without its craters. Where 'agreed' has a one, a letter for six points,
// it is measured, and elsewhere carried on.
export const coarse={{from:{-EDGE},step:{STEP},size:{n},unit:.02,text:'{texts['coarse']}'}}
export const agreed='{texts['agreed']}'
// Where land and sky meet, for a bearing every three degrees: its height in
// hundredths of a degree, the distance of the ridge, the depth of the land under it.
export const ring={{
  up:'{''.join(signed(v*100,2) for v in up)}',
  far:'{''.join(many(np.clip(np.log(v/EDGE)/np.log(1.05),0,63),1) for v in far)}',
  under:'{''.join(many(np.clip(v*10,0,63),1) for v in under)}'
}}
// Craters: x, z, width, depth and freshness for 'relief', and how much wider they are
// from east to west.
export const pits='{pits}'
// Stones: x, z, longest side, height, turn, shape.
export const stones='{''.join(map(letters_of,rocks))}'
// Stones farther than 25 m from Eagle: x and z in thirteenths of a metre, size, and what 'farther'
// in stones.js reads from the last letter. Then hollows of the same kind, for ground.js.
export const distant='{texts['distant']}'
export const hollows='{texts['hollows']}'
// Where the photographs were taken.
export const spots='{''.join(signed(a*20,2)+signed(b*20,2) for a,b in spots)}'
'''
    open(room+'/walk/moon/land.js','w').write(text);return len(text.encode()),texts
def taper(v): # the measured square ends in nothing
    f=lambda q:smooth(0,6,np.minimum(q-q.min(),q.max()-q)-1);return v*sure*f(X)*f(Z)
zero=0.
def patch_of(h): # what the measured square adds to the coarse one, as the weights of a spline
    sheet=(rows(X,Z)@h.ravel()+fours(X,Z)@mid.ravel()).reshape(X.shape);d=taper(calm-sheet)-zero*smooth(9,2,np.hypot(X,Z))+bent;c=spline_filter(np.pad(d,4),3,mode='constant')[4:-4,4:-4];c[:2]=c[-2:]=0;c[:,:2]=c[:,-2:]=0;return c

# --- pegs: heights of the soil that photographs give directly, by the foot of something that stands there or by a
# point that was crossed from two places (tests/moon-places.test.js): x, z, height, how sure. Where the height is None
# the soil was compared and lies right, so it stays. Between the pegs nothing changes but a smooth sheet.
PEGS=[(-8.21,-6.49,.82,.02),(-7.62,-8.61,.84,.03),(-7.70,-8.89,.86,.03),(-15.52,-18.39,1.51,.03),(-3.99,-7.54,.44,.02), # flag, cable twice, television, sheet
    (-.03,28.29,-.48,.02),(-2.15,21.04,-.10,.02),(.33,21.53,-.29,.08),(.06,19.71,-.15,.05),(6.18,19.46,-.84,.04), # seismometer, reflector, stones
    *((a,b,None,.035) for a,b in((-3.,2.55),(-3.81,-6.89),(-.01,-6.11),(.79,19.63),(11.51,5.03),(1.24,22.65),(-.27,25.72),(1.05,19.55)))]
# The soil round the north probe, by the points that the photographs from 5850 to 5916 share: 3 to 6 cm higher than the
# sheet, and only there. The edge of the trench is one line in 5858, 5870, 5902 and 5903 when it stands so high.
NORTH=[(-1.5,-5.3,.203,.015),(-1.5,-4.75,.19,.015),(-1.5,-6.1,.192,.02),(-.8,-6.3,.135,.02),(-.8,-7.5,.146,.02),(-2.2,-6.8,.26,.02),
    *((a,b,None,.012) for a,b in((-.1,-4.6),(-2.9,-5.9),(-2.2,-3.6),(-1.2,-3.6),(-3.,-4.6),(.9,-5.2),(1.3,-6.9),(-.4,-8.9),(-3.5,-7.6)))]
# Out in the west the shadow of Eagle tells how high the soil lies. Where that of her steerable dish falls, 5883 from the
# south and 5905 from the north put it 16 to 23 cm lower than the sheet does; the others are borders seen in 3 to 16 pieces.
WEST=[(-17.5,-1.85,1.39,.015),(-16.78,-.21,1.63,.03),(-14.43,-1.19,1.29,.03),(-13.42,-1.28,1.24,.03),(-14.94,1.15,1.4,.03),(-13.59,-6.21,1.04,.03),(-12.4,-6.23,.95,.03),
    *((a,b,None,.02) for a,b in((-20.7,.7),(-19.,.4),(-19.8,-3.4),(-16.4,-4.3),(-12.1,-1.9),(-10.7,-1.8),(-14.,2.5),(-12.,2.5),(-15.4,-7.6),(-10.4,-7.)))]
def pegs(given,wide):
    a,b=np.array([p[:2] for p in given],float).T;miss=np.array([0. if p[2] is None else p[2]-y for p,y in zip(given,ask('height',a,b))])
    near=lambda x,z:.1**2*np.exp(-((np.ravel(x)[:,None]-a)**2+(np.ravel(z)[:,None]-b)**2)/(2*wide**2))
    return (near(X,Z)@np.linalg.solve(near(a,b)+np.diag([p[3]**2 for p in given]),miss)).reshape(X.shape)

# --- the eyes
panoramas=land['skyline_by_panorama'];eyes=[('lander',(0,EYE,0),az,want,.05)]
for name,v in panoramas.items():
    r=np.array(v['rows'],float);eyes.append((name.split(',')[0],tuple(v['eye']),r[:,0],r[:,1],.15))
reach=np.r_[np.arange(3,40,1.),np.geomspace(40,2560,260)]
def rays(e):
    _,eye,a,_,_=e;s,c=np.sin(np.radians(a)),-np.cos(np.radians(a));return eye[0]+np.outer(reach,s),eye[2]+np.outer(reach,c)
def lines():
    P=[rays(e) for e in eyes];h=ask('height',np.concatenate([p[0].ravel() for p in P]),np.concatenate([p[1].ravel() for p in P]));got=[];q=0
    for e,(x,z) in zip(eyes,P):
        y=h[q:q+x.size].reshape(x.shape);q+=x.size;angle=np.degrees(np.arctan2(y-(x*x+z*z)/(2*RADIUS)-e[1][1],reach[:,None]));got.append((x,z,angle))
    return got
def report(got,full=False):
    for e,(x,z,angle) in zip(eyes,got):
        d=angle.max(0)-e[3];a=np.radians(e[2]);A=np.c_[np.ones(len(a)),np.cos(a),np.sin(a)];p=np.linalg.lstsq(A,d,rcond=None)[0];q=d-A@p;print('  %-11s off by %.3f in the mean, worst %.2f at %3.0f%s   without its own tilt %.3f, %.2f'%(e[0],abs(d).mean(),d[abs(d).argmax()],e[2][abs(d).argmax()],'',abs(q).mean(),abs(q).max()))
        if full:print('     ',' '.join('%.0f:%.2f'%(a,v) for a,v in zip(e[2],d) if abs(v)>.3))
if nearer:
    import importlib.util
    spec=importlib.util.spec_from_file_location('little_west',S+'little_west.py');closer=importlib.util.module_from_spec(spec);spec.loader.exec_module(closer);there=np.zeros((closer.SIZE,closer.SIZE))
else:there=np.zeros((4,4))
extra=[];h=None;lower_by=np.zeros((SIZE,SIZE));tops=np.zeros((0,4))
for turn in range(9):
    # The outer ring asks for the made-up land that belongs to the present line.
    write(np.zeros_like(calm) if h is None else patch_of(h),np.zeros((n,n)) if h is None else h[PAD:-PAD,PAD:-PAD])
    outer=ask('beyond',PX,PZ);h=settle(outer,extra);size,texts=write(patch_of(h),h[PAD:-PAD,PAD:-PAD])
    if len(seen_far): # The line of the sky is a height as well, where it stands on this square.
        goal=np.r_[seen_far,tops];goal=np.c_[goal[:,:2],goal[:,2]-ask('height',goal[:,0],goal[:,1]),goal[:,3]];goal[:,2]=np.clip(goal[:,2],-.6,.6);follow(goal);size,texts=write(patch_of(h),h[PAD:-PAD,PAD:-PAD])
    if nearer and turn in(2,5,8): # what the points round Little West add to all of this
        x_,z_,y_,s_=np.array(nearer['heights']+[[*v,.12] for v in nearer['dark']]).T;there=there+closer.lay(x_,z_,y_-ask('height',x_,z_),s_,pit=[nearer['crater'][k] for k in 'xzd']).reshape(there.shape);size,texts=write(patch_of(h),h[PAD:-PAD,PAD:-PAD])
    got=lines() # The middle keeps the height that the survey gives it: the foot pads and the soil round them prove it.
    if turn in(2,5):west=pegs(WEST,1.3);lower_by=lower_by+west;bent=bent+pegs(PEGS,2.4)+pegs(NORTH,1.1)+west
    if '-v' in sys.argv:print('turn',turn);report(got)
    if turn==8:break
    # Where the line is made: on the square its heights give way, beyond it the ring does.
    push=np.zeros(120);trust=np.full(120,1e-9);extra=[];tops=[]
    for e,(x,z,angle) in zip(eyes,got):
        top=angle.argmax(0)
        for i,a in enumerate(e[2]):
            q=top[i];d=e[3][i]-angle[q,i];px_,pz_=x[q,i],z[q,i];r=reach[q]
            if max(abs(px_),abs(pz_))<EDGE-2:
                if r<25:continue
                if max(abs(px_),abs(pz_))<MID-12:tops.append((px_,pz_,0.,max(.02,r/57.3*e[4]*1.4),d*np.pi/180*r))
                b=rows([px_],[pz_]);extra.append((b,b@h.ravel()+d*np.pi/180*r,np.array([57.3/r/e[4]*(1 if e[0]=='lander' else .7)])))
            else:
                u=(np.degrees(np.arctan2(px_,-pz_))%360)/3;j=int(np.floor(u));f=u-j;t=(1/e[4])**2*(1 if e[0]=='lander' else .5)
                for jj,ww in((j,1-f),(j+1,f)):push[jj%120]+=ww*t*np.clip(d,-.4,.4);trust[jj%120]+=ww*t
    if len(seen_far):tops=np.array(tops,float).reshape(-1,5);tops=np.c_[tops[:,:2],ask('height',tops[:,0],tops[:,1])+tops[:,4],tops[:,3]] if len(tops) else np.zeros((0,4))
    up=up+.8*blur(push,.7,mode='wrap')/np.maximum(blur(trust,.7,mode='wrap'),3.)
    lift=want-.10;up=np.where(inner>.4,np.minimum(up,lift),up)
# The survey put the stones inside the great crater where the line of sight to them met its own shallower bowl. All its
# pictures were taken from one place, so along that line each of them goes to where it meets this one. That is up to 2 m.
down={}
for b in land['boulders']:
    if b.get('y') is None or np.hypot(b['x']-great['x'],b['z']-great['z'])>great['d']*.46: continue
    e=np.mean([cameras[f] for f in frames(b) if cameras[f][0]>50] or [cameras['5956']],0);t=np.linspace(.7,1.5,801);way=np.array([b['x'],b['y'],b['z']])-e;low=e[1]+t*way[1]<ask('height',e[0]+t*way[0],e[2]+t*way[2])
    if low.any(): down[b['id']]=(t[low.argmax()],*e)
for r in rocks:
    if r['of'] in down:
        t,ex,_,ez=down[r['of']];b=next(b for b in land['boulders'] if b['id']==r['of']);r['x']+=(t-1)*(b['x']-ex);r['z']+=(t-1)*(b['z']-ez);r['d']*=t;r['high']*=t
print('stones inside the great crater, moved along the line of sight:',', '.join('%s %.2f m'%(k,(v[0]-1)*np.hypot(*[b[q]-e for q,e in(('x',v[1]),('z',v[3]))])) for k,v in down.items() for b in land['boulders'] if b['id']==k))
# w14 was read from one photograph, on the soil as it was before WEST lowered it. It stays on its line of sight.
for r in rocks:
    if r['of']!='w14': continue
    lay=float(map_coordinates(lower_by,[[r['z']-FROM],[r['x']-FROM]],order=1)[0]);e=np.array(cameras['5883']);t=np.linspace(1,1.3,1201);way=np.array([r['x'],float(ask('height',[r['x']],[r['z']])[0])-lay,r['z']])-e;low=e[1]+t*way[1]<ask('height',e[0]+t*way[0],e[2]+t*way[2])
    if low.any(): q=t[low.argmax()];r['x']+=(q-1)*way[0];r['z']+=(q-1)*way[2];r['d']*=q;r['high']*=q
# The small stones were read from one photograph each, by machine, and looked at one by one. Each lies where its line of sight meets the soil.
def lay_small():
    many_=json.load(open(S+'small.json'))['stones'];views={c['id'][-4:]:c for c in json.load(open(S+'poses.json'))['cameras']};E=np.array([views[o['f']]['position'] for o in many_]);laid=[];lost=[]
    def sight(o):
        c=views[o['f']];q=np.array(c['quaternion'],float)/np.linalg.norm(c['quaternion']);v=np.array([(o['u']-c['centre'][0])/c['focal'],(c['centre'][1]-o['v'])/c['focal'],-1.]);n=np.linalg.norm(v);v=v+2*np.cross(q[:3],np.cross(q[:3],v)+q[3]*v);return [*v/n,1/n] # toward it, and how straight ahead it lies
    way=np.array([sight(o) for o in many_]);t=np.geomspace(.8,45,2601);low=E[:,1:2]+t*way[:,1:2]<ask('height',E[:,:1]+t*way[:,:1],E[:,2:]+t*way[:,2:3])
    for i,o in enumerate(many_):
        away=t[low[i].argmax()];d=o['px']*away*way[i,3]/views[o['f']]['focal'];r=dict(id='small_%d'%i,of='small_%d'%i,small=1,x=E[i,0]+away*way[i,0],z=E[i,2]+away*way[i,2],d=d,high=max(.03,d*o['high']),**{k:o[k] for k in('yaw','wide','lump','pale')})
        if low[i].any() and all(np.hypot(r['x']-q['x'],r['z']-q['z'])>(d+q['d'])/2+.01 for q in rocks+laid): laid.append(r)
        else: lost.append('%d in %s'%(i,o['f']))
    print('small stones: %d laid, left out because another lies there already: %s'%(len(laid),', '.join(lost)));return laid
small_ones=lay_small();rocks+=small_ones
apart();size,texts=write(patch_of(h),h[PAD:-PAD,PAD:-PAD])
# --- what the test compares the ground with
def doubtful(e): # a bearing that stands out from its neighbours by more than a third of a degree is a stone or a slip
    v=e[3];return [bool(abs(v[i]-np.median(np.r_[v[max(0,i-3):i],v[i+1:i+4]]))>.33) for i in range(len(v))]
def drops(at,many): # from the crest, wherever it is highest, down to the middle
    a=np.arange(16)*np.pi/8;P=[]
    for c in many:
        R=c['d']/2;o=oval(c)
        for q in(1,1.1,1.2,1.3):P.append((c['x']+q*R*o*np.cos(a),c['z']+q*R/o*np.sin(a)))
        P.append((c['x']+R*np.r_[0,.1*np.cos(a[::4])],c['z']+R*np.r_[0,.1*np.sin(a[::4])]))
    h=np.split(at(np.concatenate([p[0] for p in P]),np.concatenate([p[1] for p in P])),np.cumsum([len(p[0]) for p in P])[:-1])
    return [float(max(v.mean() for v in h[i:i+4])-h[i+4].mean()) for i in range(0,len(h),5)]
metres=lambda x,z:map_coordinates(Y,[np.asarray(z)-FROM,np.asarray(x)-FROM],order=1)
dense=np.where(abs(bent)>.06,0,blur(seen,1.));sure_points=[[int(FROM+i),int(FROM+j),round(float(Y[j,i]),3)] for j in range(0,SIZE,2) for i in range(j//2%2,SIZE,2) if dense[j,i]>.85]
large=[c for c in craters if c['d']>=(4 if 'more' in c else 3) and c['depth']>=.4 and c['id'] not in('heap','hollow_se','lw_wall')]
wide_craters=[[c.get('name') or c['id'],c['x'],c['z'],c['d'],round(d if 'more' in c else c['drop'] if 'drop' in c else of_survey[c['id']][3]+(c.get('rim') or 0),2)] for c,d in zip(large,drops(metres,large))]
if '--stones' in sys.argv and not afresh: # look at the stones, keep what comes closest, and begin again
    import importlib.util
    before={} if '--all' in sys.argv or not os.path.exists(SHAPES) else json.load(open(SHAPES)).get('stones')
    m=importlib.util.spec_from_file_location('shapes',S+'shapes.py');sys.modules['shapes']=shapes=importlib.util.module_from_spec(m);m.loader.exec_module(shapes);print('stones, as listed and as found:')
    json.dump({'about':'Made by make_land.py --stones from the photographs: see shapes.py. Metres.','read':shapes.READ,'stones':shapes.everything(ask('height',shapes.light.GX,shapes.light.GZ),TREE,before)},open(SHAPES,'w'),indent=0)
    shutil.rmtree(room);sys.stdout.flush();os.execv(sys.executable,[sys.executable,'-I',os.path.abspath(__file__),TREE])
if afresh: # look at the shadows, keep what they say, and begin again
    import importlib.util
    m=importlib.util.spec_from_file_location('shadows',S+'shadows.py');light=importlib.util.module_from_spec(m);m.loader.exec_module(light)
    ground=ask('height',light.GX,light.GZ);certain=lambda x,z:np.where(map_coordinates(blur(seen,.8),[z-FROM,x-FROM],order=1,mode='nearest')>.6,.2,.7);out={'about':'Made by make_land.py --shadows from the photographs: see shadows.py. Metres, and hundredths of a metre for the ground.','craters':{},'ground':[]}
    for id,views,may in (('south_east',('5943','5944','5850','5942'),(.3,.3,.15,.3)),):
        c=next(c for c in craters if c['id']==id);deep,f=shape(c);o=oval(c);print(id)
        p=light.fit(ground,lambda p,x,z:relief(np.hypot((x-p[0])/o,(z-p[1])*o)/(p[2]/2),p[3],f,crest(p[2],p[3])),[c['x'],c['z'],c['d'],deep],views,may,block=8 if c['d']<4 else 12)
        out['craters'][id]=dict(x=round(p[0],2),z=round(p[1],2),d=round(p[2],2),depth=round(p[3],3),fresh=round(f,2),survey=of_survey[id])
    v=next(c for c in craters if c['id']=='little_west_small');out['great']=dict(depth=round(light.great(ground,great,lambda r,d:bowl(r,d,0),spare=[(v['x'],v['z'],4.)]),2),survey=of_survey['little_west'])
    rise=np.zeros_like(ground)
    for name,wide,views in (('double crater',('double_west','double_east'),('5847','5848','5852','5853','5888','5889','5890')),('crater on the way to Little West',('east',),('5934',))):
        print(name);places=[(c['x'],c['z'],c['d']*(.65 if len(wide)>1 else .8)) for c in craters if c['id'] in wide];d,x0,z0,clear=light.bend(ground,places,views,certain,bendy=.25)
        x1=min(x0+d.shape[1],FROM+SIZE);z1=min(z0+d.shape[0],FROM+SIZE);a,b=max(x0,FROM),max(z0,FROM);d=d[b-z0:z1-z0,a-x0:x1-x0]
        rise+=map_coordinates(d,[light.GZ-b,light.GX-a],order=1,mode='constant')
        out['ground'].append(dict(name=name,x=a,z=b,cm=np.rint(d*100).astype(int).tolist(),black=[p for p in clear if p[2]],lit=[p for p in clear if not p[2]][::4],survey=Y[b-FROM:z1-FROM:4,a-FROM:x1-FROM:4].round(3).tolist()))
    # The small ones: a black spot in one or two photographs each. Taken over where the spot comes out clearly better.
    # They lie on the ground as it is by now: it has just been bent under some of them.
    base=light.field(ground+rise);small=[c for c in craters if c['d']<1.8 and c['depth']>0 and 'dug' not in c and c['id'] not in out['craters']]
    def speck(i):
        c=small[i];deep,f=shape(c);names=[q for q in dict.fromkeys(re.findall(r'\b(5[89]\d\d)\b',(c.get('source') or '').split('http')[0])) if q in light.CAM];others=[(o['x'],o['z'],o['d']/2) for o in small if o is not c and np.hypot(o['x']-c['x'],o['z']-c['z'])<3];tries=[]
        for g in sorted({f,1.}):
            rel=lambda p,x,z:relief(np.hypot(x-p[0],z-p[1])/(p[2]/2),p[3],g,crest(p[2],p[3]));was=lambda x,z:relief(np.hypot(x-c['x'],z-c['z'])/(c['d']/2),deep,f,crest(c['d'],deep))
            r=light.spot((lambda x,z:base(x,z)-was(x,z)) if c['d']>=.8 else base,rel,dict(id=c['id'],x=c['x'],z=c['z'],d=c['d'],now=(deep,g)),others,names,tell=lambda *a,**k:None)
            if r:tries.append(dict(r,fresh=g))
        if not tries:return None
        r=min(tries,key=lambda r:r['new']);r['old']=min(r['old'],*(t['old'] for t in tries[:1]));far=np.hypot(r['x']-c['x'],r['z']-c['z']);return dict(r,good=bool(r['new']<.88*r['old'] and r['old']-r['new']>.02 and .5<=r['d']/c['d']<=1.9 and far<=.7*max(c['d'],.35)+.15 and r['depth']<=.4*r['d']))
    with multiprocessing.get_context('fork').Pool(2) as pool: found=pool.map(speck,range(len(small)),chunksize=4)
    for c,r in zip(small,found):
        if r: print('  %-10s black share off by %.3f > %.3f   place %+.2f %+.2f   width %.2f > %.2f   depth %.3f > %.3f  %s'%(c['id'],r['old'],r['new'],r['x']-c['x'],r['z']-c['z'],c['d'],r['d'],shape(c)[0],r['depth'],'' if r['good'] else 'left as it is'))
        if r and r['good']: out['craters'][c['id']]=dict(x=round(r['x'],2),z=round(r['z'],2),d=round(r['d'],2),depth=round(r['depth'],3),fresh=round(r['fresh'],2),survey=of_survey[c['id']])
    print('small craters: %d compared with their black spots, %d taken over'%(sum(r is not None for r in found),sum(bool(r and r['good']) for r in found)))
    json.dump(out,open(SHADOWS,'w'));shutil.rmtree(room);sys.stdout.flush();os.execv(sys.executable,[sys.executable,'-I',os.path.abspath(__file__),TREE,*(['--stones'] if '--stones' in sys.argv else [])])
shutil.copy(room+'/walk/moon/land.js',OUT)
if len(seen_far):
    d=ask('height',seen_far[:,0],seen_far[:,1])-seen_far[:,2];e=np.hypot(seen_far[:,0],seen_far[:,1]);print('far land, ground against the heights that photographs from several places agree on:',', '.join('%d to %d m: %d places, %.3f in the middle, %.3f for nine of ten'%(a,b,(q:=(e>=a)&(e<b)).sum(),np.median(abs(d[q])),np.percentile(abs(d[q]),90)) for a,b in((20,40),(40,60),(60,90),(90,130)) if ((e>=a)&(e<b)).sum()>3))
    print('far land: %d stones, %d hollows, %d of %d points of the square are measured, %d letters for the heights'%(len(farland['stones']),len(farland['hollows']),int(np.sum(farland['agreed'])),n*n,len(texts['middle'])))
if os.path.isdir(TREE+'/tests'):
    json.dump({'about':"Written by survey/make_land.py from the survey of the crew's photographs. Metres, x east, z south, angles in degrees clockwise from north.",
        'heights':sure_points,'far':[[round(float(v),2) for v in p[:3]] for p in seen_far[np.hypot(seen_far[:,0],seen_far[:,1])<95][::7]],'craters':wide_craters,'black':[p[:2] for v in told.get('ground',[]) for p in v['black']],'lit':[p[:2] for v in told.get('ground',[]) for p in v['lit']],
        'skylines':[{'from':e[0],'eye':[round(float(v),2) for v in e[1]],'rows':[[round(float(a),1),round(float(v),2)] for a,v,bad in zip(e[2],e[3],doubtful(e)) if not bad]} for e in eyes]},open(TREE+'/tests/moon-land.json','w'),separators=(',',':'),ensure_ascii=False)
    print('left out of the test as doubtful:',{e[0]:[int(a) for a,b in zip(e[2],doubtful(e)) if b] for e in eyes})
print('craters, from the crest to the middle, survey and ground:',', '.join('%s %.2f %.2f'%(c[0],c[4],d) for c,d in zip(wide_craters,drops(lambda x,z:ask('height',x,z),large))))
print('small craters, width, depth below the level around as listed and as dug for the same shade:',', '.join('%s %.2f %.2f>%.2f'%(c['id'],c['d'],c['depth'],shape(c)[0]-shape(c)[1]*crest(c['d'],shape(c)[0])*shape(c)[0]) for c in sorted(craters,key=lambda c:-c['d']) if .5<c['d']<1.4))
print('stones: %d with the size and shape that the photographs show best, %d as listed and %.2f of the height, %d small ones; lumps rounded %d, block %d, pointed %d, other block %d'%(sum('solved' in r for r in rocks),sum('solved' not in r and 'small' not in r for r in rocks),lower,len(small_ones),*(sum(r['lump']==k for r in rocks) for k in range(4))))
print('land.js: %d bytes (%d for the measured metres, %d for the eight-metre square, %d craters, %d stones, %d places)'%(size,len(texts['fine']),len(texts['coarse']),sum(c['depth']>0 for c in craters),len(rocks),len(spots)))
print('stones moved apart, because they would have cut into each other:',', '.join(shifted) or 'none')
print('share of the bowls that the survey\'s metres held already:',{k:round(v,2) for k,v in share.items()})
print('deeper or shallower than listed, because the metres say so:',{c['id']:round(c['more'],2) for c in craters if 'more' in c})
known=[b for b in land['boulders'] if b.get('y') is not None]
stand=[(b['id'],b['y'],h) for b,h in zip(known,ask('height',[b['x'] for b in known],[b['z'] for b in known]))]
print('boulders whose foot the survey has elsewhere (survey, ground):',', '.join('%s %.2f %.2f'%f for f in stand if abs(f[1]-f[2])>.2))
print('skyline, in degrees:');report(got,True)
y=ask('height',X,Z);k=seen>0;d=y-Y;print('heights at %d measured metres: off by %.3f m in the middle, %.3f for nine out of ten; at the origin %.4f'%(k.sum(),np.median(abs(d[k])),np.percentile(abs(d[k]),90),ask('height',[0.],[0.])[0]))
print('pegs, height given and got:',', '.join('%.1f %.1f %s %.2f'%(p[0],p[1],'as it is' if p[2] is None else '%.2f'%p[2],y) for p,y in zip(PEGS+NORTH+WEST,ask('height',*np.array([p[:2] for p in PEGS+NORTH+WEST],float).T))))
shutil.rmtree(room)
