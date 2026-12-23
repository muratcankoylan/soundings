#!/usr/bin/env python3
"""How long, wide and high the boulders are, which way they lie and which of the museum's lumps comes closest, for make_land.py.

  python3 survey/make_land.py [folder] --stones

calls this and then uses the result, land/shapes.json. The survey gives each boulder a place, a width and a height. Its
heights were read from the picture as they stand there, so a stone seen from above came out too high, and nothing says
which way a stone lies. Here every boulder is drawn into the photographs that show it, with its shadow, as the lump that
the museum will draw, and turned, stretched and exchanged until the drawing comes closest. The places stay the survey's.
"""
import sys,json,re,subprocess,os
import numpy as np
from PIL import Image
from scipy import ndimage as ni
from scipy.ndimage import map_coordinates
from scipy.spatial import ConvexHull
from scipy.optimize import minimize
import importlib.util
S=os.path.dirname(os.path.abspath(__file__))+'/'
_=importlib.util.spec_from_file_location('light',S+'shadows.py');light=importlib.util.module_from_spec(_);_.loader.exec_module(light)
CAM=light.CAM;SUNK=.2
# Something of the crew's stands in front of the stone there, or it is cut off.
HIDDEN={('gt11','5948'),('gt11','5949'),('gt9','5851'),('gt10','5851'),('lw_front','5954'),('lw_front','5955')}
def lumps(tree): # the museum's own four shapes, as flat faces: n.x<=b
    p=json.loads(subprocess.run(['node','--input-type=module','-e',"const s=await import('%s/walk/moon/stones.js');console.log(JSON.stringify([0,1,2,3].map(k=>[...s.stoneShape(k,1).position])))"%tree],capture_output=True,text=True,check=True).stdout);out=[]
    for q in p:
        e=np.unique(np.round(ConvexHull(np.array(q).reshape(-1,3)).equations,3),axis=0);out.append((e[:,:3],-e[:,3]))
    return out
def linear(f):
    a=np.asarray(Image.open(light.MEDIA%f).convert('RGB')).astype(float)[...,1];c=np.clip((a-63.5)/175.5,.004,.985);return (c/(1-c))**(1/1.2)
seen={}
def views(b,H,most=4): # what the photographs show round this stone
    text=(b.get('source') or b.get('frames') or '').split('http')[0];names=re.findall(r'\b(5[89]\d\d)\b',text)
    for a,c in re.findall(r'(5[89]\d\d)-(5[89]\d\d)',text):names+=[str(n) for n in range(int(a),int(c)+1)]
    out=[];foot=np.array([b['x'],float(H(np.array([b['x']]),np.array([b['z']]))[0]),b['z']])
    for f in dict.fromkeys(names):
        if f not in CAM or (b['id'],f) in HIDDEN:continue
        c=CAM[f];R=light.turn(c['quaternion']);v=(foot+[0,b['high']*.5,0]-np.array(c['position']))@R;k=c['focal']/-v[2]
        if v[2]>-1:continue
        u0,v0=c['centre'][0]+k*v[0],c['centre'][1]-k*v[1]
        if not(70<u0<1115 and 70<v0<light.low(f)-15):continue
        out.append((k,f,u0,v0,R))
    out.sort(key=lambda v:-v[0]);done=[]
    if not out or out[0][0]*b['d']<14: return []
    for k,f,u0,v0,R in out[:most]:
        if k*b['d']<8: continue
        c=CAM[f];big=max(b['d'],b['high']*1.3,.2);step=max(1.,3.6*big*k/76);n=int(3.6*big*k/step/2);m=int(2.*big*k/step/2);pad=max(3,min(14,int(np.ceil(9/step))))
        if f not in seen:seen[f]=linear(f)
        im=ni.gaussian_filter(seen[f],.45*step) if step>1.2 else ni.gaussian_filter(seen[f],.5)
        vv,uu=np.mgrid[-m-pad:m+pad+1,-n-pad:n+pad+1]*step;P=map_coordinates(im,[vv+v0,uu+u0],order=1,mode='nearest')
        U,V=uu+u0,vv+v0;frame=~light.inside(f,U,V)
        vv,uu=np.mgrid[-m:m+1,-n:n+1]*step;d=np.stack([(uu+u0-c['centre'][0])/c['focal'],-(vv+v0-c['centre'][1])/c['focal'],-np.ones_like(uu)],-1);d/=np.linalg.norm(d,axis=-1,keepdims=True);d=(d@R.T).reshape(-1,3)
        o=np.array(c['position']);t=light.meet(H,o,d,140.);sky=~np.isfinite(t).reshape(uu.shape);t=np.where(np.isfinite(t),t,1e4)
        # The brightness of the ground is the unit. Past the edge of the picture nothing is known, so it counts as ground.
        wide=np.pad(sky,pad,mode='edge');P=P/np.percentile(P[~(wide|frame)],60);P=np.where(frame,1.,np.clip(P,0,1.7));sx,sz,tan=light.sun(c['t']);L=np.array([sx,tan,sz])/np.hypot(1,tan)
        done.append(dict(f=f,P=P,pad=pad,sky=sky.ravel(),shape=uu.shape,o=o,d=d,t=t,L=L,step=step,k=k,foot=foot,w=np.exp(-((uu/(1.5*big*k))**2+(vv/(.8*big*k))**2)**2)))
    return done
def place(p,foot): # p: x, z off the survey's place, long, share across, high, turn
    dx,dz,long,wide,high,yaw=p;tall=high/(1-SUNK);c,s=np.cos(yaw),np.sin(yaw)
    M=np.array([[c/long,0,-s/long],[0,1/tall,0],[s/(long*wide),0,c/(long*wide)]]);return M,foot+[dx,tall*(.5-SUNK),dz]
def cut(M,at,faces,o,d): # where rays enter and leave a stone, asked only for those that pass close to it
    r=np.sqrt(1/(M*M).sum(1)).sum()*.52;e=at-o;along=(e*d).sum(-1);k=np.nonzero(((e*e).sum(-1)-along**2<r*r)&(along>-r))[0];t0,t1,i=np.full(len(d),1e9),np.full(len(d),-1e9),np.zeros(len(d),int)
    if len(k):t0[k],t1[k],i[k]=slab(M,at,faces,o if np.ndim(o)<2 else o[k],d[k])
    return t0,t1,i
def slab(M,at,faces,o,d):
    n,b=faces;a=(o-at)@M.T@n.T;v=d@M.T@n.T;v=np.where(np.abs(v)<1e-9,1e-9,v);t=(b-a)/v;i=np.where(v<0,t,-1e9).argmax(-1);return np.take_along_axis(t,i[:,None],-1)[:,0],np.where(v>0,t,1e9).min(-1),i
def draw(v,stones,faces): # lit ground, and lit stone by how it faces the Sun
    near=np.full(len(v['d']),1e9);face=np.zeros((len(near),3));N=[]
    for shape,p in stones:
        M,at=place(p,v['foot']);t0,t1,i=cut(M,at,faces[shape],v['o'],v['d']);hit=(t0<t1)&(t0>0)&(t0<near)&(t0<v['t']);near=np.where(hit,t0,near);n=faces[shape][0][i]@M;face=np.where(hit[:,None],n/np.linalg.norm(n,axis=-1,keepdims=True),face);N.append((M,at,shape))
    on=near<1e8;t=np.where(on,near,np.minimum(v['t'],1e3));q=v['o']+v['d']*t[:,None]+np.where(on[:,None],face*.004,0);lit=np.ones(len(near),bool)
    for M,at,shape in N:
        t0,t1,i=cut(M,at,faces[shape],q,np.broadcast_to(v['L'],q.shape));lit&=~((t0<t1)&(t1>.002))
    sun=face@v['L'];G=((~on)&lit&~v['sky']).astype(float);A=np.where(on&lit&(sun>0),.6+.4*np.maximum(sun,0),0.)
    s=v['shape'];return ni.gaussian_filter(G.reshape(s),.6),ni.gaussian_filter(A.reshape(s),.6),on.reshape(s)
def miss(v,stones,faces,loose=1.): # how far the best drawing stays from the photograph, over small shifts of it
    G,A,_=draw(v,stones,faces);P,pad,w=v['P'],v['pad'],v['w'];h,q=G.shape
    size=[a+2*pad for a in(h,q)];F=np.fft.rfft2;conv=lambda a,b:np.fft.irfft2(F(b,size)*np.conj(F(a,size)),size)[:2*pad+1,:2*pad+1]
    if 'Pf' not in v:v['PP']=conv(w,P*P);v['Pf']=1
    g,a=G*w,A*w;gg,ga,aa=(g*G).sum(),(g*A).sum(),(a*A).sum()+1e-6;pg,pa=conv(g,P),conv(a,P);D=gg*aa-ga*ga+1e-9
    x=np.clip((pg*aa-pa*ga)/D,0,9);y=np.clip((pa*gg-pg*ga)/D,.5*x,2.2*x);r=v['PP']-2*x*pg-2*y*pa+x*x*gg+2*x*y*ga+y*y*aa
    j,i=np.mgrid[-pad:pad+1,-pad:pad+1]*v['step'];r=r/v['PP'].mean()+loose*.0006*(i*i+j*j)/16;k=np.unravel_index(np.argmin(r),r.shape);return float(r[k]),(float(i[k]),float(j[k])),float(x[k]),float(y[k])
def total(vs,stones,faces): return float(np.mean([miss(v,stones,faces)[0] for v in vs]))
def fit(b,H,faces,tell=print,most=4,shapes=(0,1,2,3)):
    vs=views(b,H,most)
    if not vs:return None
    def cost(p,shape):
        long,wide,high,yaw=np.exp(p[0]),np.exp(p[1]),np.exp(p[2]),p[3]
        if not(.4<=wide<=1.):return 9+abs(p[1])
        return total(vs,[(shape,(0,0,long,wide,high,yaw))],faces)+.0035*((p[0]-np.log(b['d']))/.22)**2+.0015*((p[2]-np.log(b['high']*.85))/.35)**2+.0010*((wide-.75)/.2)**2
    first=[]
    for shape in shapes:
        for yaw in np.arange(8)*np.pi/4:
            for h in(.55,.85):p=[np.log(b['d']*1.02),np.log(.75),np.log(b['high']*h),yaw];first.append((cost(p,shape),shape,p))
    first.sort(key=lambda v:v[0]);best=None
    for c,shape,p in first[:5]:
        r=minimize(cost,p,args=(shape,),method='Nelder-Mead',options=dict(maxfev=130,xatol=.01,fatol=1e-5,initial_simplex=np.array([p]+[[p[j]+(.18,.18,-.25,.35)[j]*(i==j) for j in range(4)] for i in range(4)])))
        if best is None or r.fun<best[0]:best=(float(r.fun),shape,r.x)
    c,shape,p=best;out=dict(shape=shape,long=round(float(np.exp(p[0])),3),wide=round(float(np.exp(p[1])),2),high=round(float(np.exp(p[2])),3),yaw=round(float(p[3]%(2*np.pi)),2))
    if out['wide']>1 or out['long']*out['wide']>out['long']*1.0001:pass
    start=min(cost([np.log(b['d']),np.log(.75),np.log(b['high']),y],s) for s in shapes for y in np.arange(8)*np.pi/4)
    out.update(before=round(start,4),after=round(c,4),photos=[v['f'] for v in vs]);tell('%-13s d %.2f high %.2f (survey)  ->  long %.2f across %.2f high %.2f turn %3d lump %d   rest %.4f > %.4f   %s'%(b['id'],b['d'],b['high'],out['long'],out['long']*out['wide'],out['high'],np.degrees(out['yaw']),shape,start,c,' '.join(out['photos'])),flush=True);return out
def broken(b,one,H,faces,tell=print,most=4): # a stone in two pieces, if that comes closer than one lump
    vs=views(b,H,most);roll=np.random.default_rng(sum(map(ord,b['id'])));d,h=one['long'],one['high']
    def parts(p): return [(int(p[12+i]),(p[6*i],p[6*i+1],np.exp(p[6*i+2]),np.clip(p[6*i+3],.45,1.),np.exp(p[6*i+4]),p[6*i+5])) for i in(0,1)]
    def cost(p):
        q=parts(p);gap=np.hypot(p[0]-p[6],p[1]-p[7]);want=.42*(q[0][1][2]*(1+q[0][1][3])+q[1][1][2]*(1+q[1][1][3]))/2
        more=.02*max(0,want-gap)/d+.004*max(0,gap-1.5*want)/d+.004*((p[0]+p[6])**2+(p[1]+p[7])**2)/d**2+.0015*sum((v-np.log(.62*d))**2+(w-np.log(.9*h))**2 for v,w in((p[2],p[4]),(p[8],p[10])))
        return total(vs,q,faces)+more
    first=[]
    for _ in range(260):
        a=roll.uniform(0,2*np.pi);g=roll.uniform(.22,.34)*d;k=roll.uniform(.75,1.3);p=[g*np.cos(a),g*np.sin(a),np.log(.6*d*k),roll.uniform(.6,.95),np.log(h*roll.uniform(.75,1.15)),roll.uniform(0,6.28),-g*np.cos(a),-g*np.sin(a),np.log(.6*d/k),roll.uniform(.6,.95),np.log(h*roll.uniform(.6,1.1)),roll.uniform(0,6.28),roll.integers(4),roll.integers(4)]
        first.append((cost(p),p))
    # One behind the other as well, seen from where the nearest photograph was taken.
    o=vs[0]['o']-vs[0]['foot'];l=np.hypot(o[0],o[2]);x,z=o[0]/l,o[2]/l
    for _ in range(90):
        g=roll.uniform(.26,.42)*d;p=[g*x,g*z,np.log(d*roll.uniform(.6,.85)),roll.uniform(.5,.9),np.log(h*roll.uniform(.8,1.5)),np.arctan2(x,z)+roll.uniform(-.5,.5),-g*x,-g*z,np.log(d*roll.uniform(.6,.85)),roll.uniform(.5,.9),np.log(h*roll.uniform(.8,1.5)),np.arctan2(x,z)+roll.uniform(-.5,.5),roll.integers(4),roll.integers(4)]
        first.append((cost(p),p))
    first.sort(key=lambda v:v[0]);best=None;size=np.array([.08*d,.08*d,.15,.12,.18,.4]*2)
    for c,p in first[:4]:
        tail=p[12:];r=minimize(lambda q:cost(list(q)+tail),p[:12],method='Nelder-Mead',options=dict(maxfev=420,xatol=.004,fatol=1e-5,initial_simplex=np.array([p[:12]]+[np.array(p[:12])+np.eye(12)[i]*size[i] for i in range(12)])))
        if best is None or r.fun<best[0]:best=(float(r.fun),list(r.x)+tail)
    c,p=best;out=[dict(shape=s,dx=round(float(q[0]),3),dz=round(float(q[1]),3),long=round(float(q[2]),3),wide=round(float(q[3]),2),high=round(float(q[4]),3),yaw=round(float(q[5]%(2*np.pi)),2)) for s,q in parts(p)]
    tell('%-13s in two pieces: rest %.4f > %.4f  '%(b['id'],one['after'],c),' and '.join('long %.2f across %.2f high %.2f at %+.2f %+.2f'%(q['long'],q['long']*q['wide'],q['high'],q['dx'],q['dz']) for q in out),flush=True);return dict(one,parts=out,after=round(c,4)) if c<one['after']*.95 else one

# In the heap on the floor of Little West every block has others in front of it and behind it. Their heights above it
# were read by hand from 5954 and 5956, with the survey's blocks drawn over them (land/work/heapview.py): good to .15 m.
# The pale tooth stands in the edge of the lander's shadow, which nothing here knows of: its height is the survey's.
READ=dict(x1=.15,x2=.12,x3=.13,x4=.14,n11=.09,pale=.24,lw_k2=.50,lw_k3=.80,lw_k4=.42,lw_k5=.45,lw_k6=.48,lw_k7=.66,lw_k8=.70)
def everything(near,tree,known=None,tell=print): # one entry for each stone of the survey. 'known' was found before, and stays where the survey says the same as then
    global one_of
    stones=[b for b in light.land['boulders']+light.land['stones_small'] if b.get('x') is not None and b['id'] not in READ];known=known or {}
    out={b['id']:known[b['id']] for b in stones if known.get(b['id'],{}).get('survey')==[b['x'],b['z'],b['d'],b['high']]}
    H=light.field(near);faces=lumps(tree);todo=[b for b in stones if b['id'] not in out]
    def one_of(i):
        b=todo[i]
        try:
            r=fit(b,H,faces,tell=lambda *a,**k:None)
            if r and b.get('split') and b['d']>=.4: r=broken(b,r,H,faces,tell=lambda *a,**k:None)
            return r
        except Exception as e: return dict(failed=repr(e))
    import multiprocessing
    with multiprocessing.get_context('fork').Pool(2) as pool: found=pool.map(one_of,range(len(todo)),chunksize=2)
    for b,r in zip(todo,found):
        if not r or 'failed' in r: tell('  %-12s %s'%(b['id'],r and r['failed'] or 'in no photograph large enough'));continue
        out[b['id']]=dict(r,survey=[b['x'],b['z'],b['d'],b['high']]);tell('  %-12s %.2f wide %.2f high  >  %.2f by %.2f, %.2f high, turned %3.0f, lump %d%s   off by %.4f > %.4f  in %s'%(b['id'],b['d'],b['high'],r['long'],r['long']*r['wide'],r['high'],np.degrees(r['yaw']),r['shape'],', in two pieces' if 'parts' in r else '',r['before'],r['after'],' '.join(r['photos'])))
    return out
