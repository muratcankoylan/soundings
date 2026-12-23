#!/usr/bin/env python3
"""What the shadows in the photographs say about the ground, for make_land.py.

  python3 survey/make_land.py [folder] --shadows

calls this with the ground as the survey alone gives it and then uses the result, land/shadows.json. Nothing can be
measured inside a black shadow, so there the survey's heights are only carried on from the edges and its walls come out
too gentle. But the shadow itself is a measure: ground is black where the Sun does not clear the crest to its east. For
the wide craters inside the metre square this finds the smallest smooth change of the ground that puts the black where
the photographs have it. For the others it finds the width, depth and place that do. How black rough soil is when the
Sun clears its slope only just comes from the museum's own soil (CURVE, from tiles.js by land/work/rough.mjs), and the
photographs agree with that curve within a few hundredths.
"""
from functools import lru_cache
import sys,json,subprocess,os
import numpy as np
from PIL import Image
from scipy import ndimage as ni
from scipy.ndimage import map_coordinates
from scipy.sparse import csr_matrix,vstack,diags
from scipy.sparse.linalg import lsqr
from scipy.optimize import minimize_scalar
S=os.path.dirname(os.path.abspath(__file__))+'/';MEDIA=S+'../_site/museum/media/record-as11-40-%s.jpg' # after npm run pages
land=json.load(open(S+'land.json'));CAM={c['id'][-4:]:c for c in json.load(open(S+'poses.json'))['cameras']}
for k,b in enumerate(land['stones_small']): # The survey has used a name twice.
    if any(b['id']==o['id'] for o in land['stones_small'][:k]): b['id']+='_'+str(k)
CURVE=[(-.02,1.),(0,.97),(.01,.82),(.02,.67),(.03,.54),(.04,.44),(.05,.36),(.06,.30),(.08,.21),(.1,.15),(.12,.11),(.15,.07),(.2,.04),(.26,.02),(.4,.01)]
black_of=lambda c:np.interp(c,*zip(*CURVE))
clear_of=lambda s:np.interp(-np.asarray(s,float),*zip(*sorted((-b,a) for a,b in CURVE)))
def sun(t): # as in walk/moon/sky.js: toward the Sun over the ground, and the tangent of its height
    F,La=102.5*3600,124.5*3600;q=(2*t-F-La)/(La-F);a=np.radians(88.850824+.04224007*q-.005180965*q*q);return np.sin(a),-np.cos(a),np.tan(np.radians(16.171843+5.602451*q))
def turn(q):
    x,y,z,w=np.array(q,float)/np.linalg.norm(q);return np.array([[1-2*(y*y+z*z),2*(x*y-z*w),2*(x*z+y*w)],[2*(x*y+z*w),1-2*(x*x+z*z),2*(y*z-x*w)],[2*(x*z-y*w),2*(y*z+x*w),1-2*(x*x+y*y)]])
def black(f,k): # share of black in blocks of k points of the scan
    a=np.asarray(Image.open(MEDIA%f).convert('RGB')).astype(float)[...,1];c=np.clip((a-63.5)/175.5,.004,.985);e=(c/(1-c))**(1/1.2)
    e=e[:1280,:1224].reshape(320,4,306,4).mean((1,3));e8=e.reshape(160,2,153,2).mean((1,3));ground=e8[e8>.03*np.percentile(e8,99)];level=np.maximum(ni.percentile_filter(e8,65,size=31),max(.12,.6*np.percentile(ground,60)))
    b=(e<.25*np.kron(level,np.ones((2,2)))).astype(float);n=k//4;h,w=320//n*n,306//n*n;return b[:h,:w].reshape(h//n,n,w//n,n).mean((1,3))
@lru_cache(None)
def low(f): # The last row of the picture: the film is black below it, and the frames do not all end at the same row.
    a=np.asarray(Image.open(MEDIA%f).convert('L'))[1160:1236,150:950];k=np.nonzero(np.percentile(a,90,axis=1)>62)[0];return 1154+k[-1] if len(k) else 1172
def inside(f,u,v): # in the picture, and not on the notch at its lower edge
    return (u>46)&(u<1135)&(v>46)&(v<low(f))&~((u>970)&(u<1045)&(v>1155))
def rays(f,k):
    c=CAM[f];n=k//4;h,w=320//n,306//n;v,u=np.mgrid[0:h,0:w]*k+(k-1)/2.;d=np.stack([(u-c['centre'][0])/c['focal'],-(v-c['centre'][1])/c['focal'],-np.ones_like(u)],-1);d/=np.linalg.norm(d,axis=-1,keepdims=True)
    return np.array(c['position']),d@turn(c['quaternion']).T,inside(f,u,v)
def meet(H,o,d,far): # where rays meet the ground
    t=np.full(len(d),np.nan);last=np.full(len(d),.4);open_=d[:,1]<.03
    for T in np.geomspace(1.,far,110):
        i=np.nonzero(open_)[0]
        if not len(i):break
        q=o+d[i]*T;low=q[:,1]<H(q[:,0],q[:,2]);t[i[low]]=T;last[i[~low]]=T;open_[i[low]]=False
    a,b=last.copy(),t.copy();ok=np.isfinite(t)
    for _ in range(12):
        m=(a+b)/2;q=o+d*np.where(ok,m,1.)[:,None];low=q[:,1]<H(q[:,0],q[:,2]);b=np.where(low,m,b);a=np.where(low,a,m)
    return np.where(ok,b,np.nan)
def clearance(H,x,z,t,far=40.): # how far the Sun's ray clears the ground toward it, as a slope, and where that is
    sx,sz,tan=sun(t);h=H(x,z);top=np.full(np.shape(x),-9.);at=np.full(np.shape(x),1.)
    for q in np.geomspace(.3,far,44):
        s=(H(x+sx*q,z+sz*q)-h)/q;k=s>top;top=np.where(k,s,top);at=np.where(k,q,at)
    return tan-top,at
def field(g): return lambda x,z:map_coordinates(g,[(np.asarray(z)+128)/.25-.5,(np.asarray(x)+128)/.25-.5],order=1,mode='nearest')
AX=(np.arange(1024)+.5)*.25-128;GX,GZ=np.meshgrid(AX,AX)
def spline(f):o=1-f;return np.stack([o**3/6,(4-6*f*f+3*f**3)/6,(4-6*o*o+3*o**3)/6,f**3/6],-1)

# --- inside the metre square: a smooth change of the ground, on knots one metre apart
def bend(near,places,frames,certain,bendy=.12,tell=print):
    """places: (x, z, reach) of craters; certain(x,z): how well the survey knows the height there, in metres"""
    x0,x1=min(p[0]-p[2] for p in places)-3,max(p[0]+p[2] for p in places)+3;z0,z1=min(p[1]-p[2] for p in places)-3,max(p[1]+p[2] for p in places)+3
    x0,z0=np.floor(x0),np.floor(z0);nx,nz=int(x1-x0)+2,int(z1-z0)+2;free=np.zeros((nz,nx),bool);KX,KZ=np.meshgrid(x0+np.arange(nx),z0+np.arange(nz))
    inside=lambda x,z,more=0:np.any([np.hypot(x-a,z-b)<r+more for a,b,r in places],0);free=inside(KX,KZ)&(KX>x0+1)&(KX<x0+nx-3)&(KZ>z0+1)&(KZ<z0+nz-3)
    def rows(x,z):
        u=x-x0;v=z-z0;i=np.clip(np.floor(u).astype(int),1,nx-3);j=np.clip(np.floor(v).astype(int),1,nz-3);p=spline(u-i);q=spline(v-j);out=(u<1)|(v<1)|(u>nx-3)|(v>nz-3);w=(q[:,:,None]*p[:,None,:]).reshape(len(x),16)*~out[:,None]
        J=(j[:,None]-1+np.arange(4))[:,:,None];I=(i[:,None]-1+np.arange(4))[:,None,:];return csr_matrix((w.ravel(),(np.repeat(np.arange(len(x)),16),(J*nx+I).reshape(len(x),16).ravel())),shape=(len(x),nx*nz))
    k=(GX>x0)&(GX<x0+nx-1)&(GZ>z0)&(GZ<z0+nz-1);G=rows(GX[k],GZ[k]);c=np.zeros(nx*nz);shares={f:black(f,8) for f in frames};pix={f:rays(f,8) for f in frames}
    sigma=certain(KX,KZ).ravel();idx=np.arange(nx*nz).reshape(nz,nx);soft=[]
    for a,b,e,s in((idx[:,:-2],idx[:,1:-1],idx[:,2:],1),(idx[:-2],idx[1:-1],idx[2:],1)):
        q=a.size;soft.append(csr_matrix((np.r_[np.ones(q),-2*np.ones(q),np.ones(q)],(np.tile(np.arange(q),3),np.r_[a.ravel(),b.ravel(),e.ravel()])),shape=(q,nx*nz)))
    soft=vstack(soft).tocsr()
    for it in range(14):
        g=near.copy();g[k]+=G@c;H=field(g);R=[];B=[];say=[];found={}
        for f in frames:
            o,d,ok=pix[f];d=d[ok];s=shares[f][ok];t=meet(H,o,d,30.);m=np.isfinite(t);x=o[0]+d[m,0]*t[m];z=o[2]+d[m,2]*t[m];s=s[m];m=inside(x,z);x,z,s=x[m],z[m],s[m]
            if len(x)<20:continue
            # squares of half a metre
            u=np.floor(x*2).astype(int);v=np.floor(z*2).astype(int);_,at,n=np.unique(u*10000+v,return_inverse=True,return_counts=True);mean=lambda a:np.bincount(at,a)/n
            px,pz,ps=mean(x),mean(z),mean(s);m=n>=4;px,pz,ps=px[m],pz[m],ps[m];cl,q=clearance(H,px,pz,CAM[f]['t'])
            if CAM[f]['t']>390000:
                for a,b,e in zip(px,pz,ps):found.setdefault((np.floor(a*2),np.floor(b*2)),[]).append((a,b,e))
            sx,sz,_=sun(CAM[f]['t']);aim=clear_of(ps);bad=np.where(ps>.9,np.maximum(cl+.01,0),np.where(ps<.08,np.minimum(cl-.13,0),cl-aim))
            r=(rows(px,pz)-rows(px+sx*q,pz+sz*q)).multiply((1/q)[:,None]);w=1/(.035*np.sqrt(1+(bad/.08)**2));R.append(csr_matrix(r.multiply(w[:,None])));B.append((-bad+r@c)*w);say.append('%s %.3f'%(f,np.abs(black_of(cl)-ps).mean()))
        fixed=~free.ravel();A=vstack([*R,diags(1/sigma).tocsr(),soft*(1/bendy)]).tocsc()[:,np.nonzero(~fixed)[0]];y=np.concatenate([*B,np.zeros(nx*nz+soft.shape[0])]);new=np.zeros(nx*nz);new[~fixed]=lsqr(A,y,atol=1e-8,btol=1e-8,iter_lim=2000)[0];c=c+(.7 if it<6 else .35)*(new-c)
        if it in(0,4,13):tell('  round %d, black share off by'%it,', '.join(say),' largest change %.2f and %.2f m'%(c.min(),c.max()))
    # Besides the change: the squares that are wholly black, and those that are wholly lit, in every photograph of the walk.
    clear=[(round(float(np.mean([p[0] for p in v])),2),round(float(np.mean([p[1] for p in v])),2),int(v[0][2]>.5)) for v in found.values() if all(p[2]>.85 for p in v) or all(p[2]<.01 for p in v)]
    return (rows(KX.ravel(),KZ.ravel())@c).reshape(nz,nx),int(x0),int(z0),clear

# --- elsewhere: the width, depth and place of one crater
def fit(near,dish,now,frames,spread,leave=lambda x,z:np.zeros(np.shape(x),bool),reach=1.5,block=16,shy=.06,tell=print):
    """dish(p,x,z): height of the crater with the numbers p=(x,z,d,depth); now: the ones in 'near'; spread: how far each may go"""
    base=near-dish(now,GX,GZ);data=[]
    for f in frames:
        o,d,ok=rays(f,block);s=black(f,block);H=field(near);t=np.full(ok.shape,np.nan);t[ok]=meet(H,o,d[ok],60.);x=o[0]+d[...,0]*t;z=o[2]+d[...,2]*t
        use=np.isfinite(t)&(np.hypot(x-now[0],z-now[1])<reach*now[2]/2)&~leave(x,z)
        if use.sum()>8:data.append((f,o,d[use],s[use],np.sqrt(1/use.sum())))
    def look(q):
        p=np.array(now)+np.array([q[0],q[1],0,0]);p[2]*=np.exp(q[2]);p[3]*=np.exp(q[3]);a=int((p[0]-p[2]*1.4+128)/.25),int((p[0]+p[2]*1.4+128)/.25);b=int((p[1]-p[2]*1.4+128)/.25),int((p[1]+p[2]*1.4+128)/.25)
        cut=(slice(max(0,b[0]),b[1]),slice(max(0,a[0]),a[1]));g=base.copy();g[cut]+=dish(p,GX[cut],GZ[cut]);H=field(g);out=[]
        for f,o,d,s,w in data:
            t=meet(H,o,d,60.);t=np.where(np.isfinite(t),t,60.);x=o[0]+d[:,0]*t;z=o[2]+d[:,2]*t;c,_=clearance(H,x,z,CAM[f]['t'],30.);out.append((f,(black_of(c)-s)*w))
        return p,out
    spread=np.array(spread,float);cost=lambda q:np.concatenate([*(r for _,r in look(q)[1]),shy*q/spread]);best=None;step=spread*.12
    for start in((0,0,0,0),(0,0,1,1),(0,0,-1,1),(0,0,1,-1)): # downhill from four places
        q=np.array(start)*spread*.7;v=cost(q);damp=.03
        for _ in range(14):
            J=np.stack([(cost(q+e)-cost(q-e))/(2*step[i]) for i,e in enumerate(np.diag(step))],1);A=J.T@J
            for _ in range(5):
                to=q-np.linalg.solve(A+damp*np.diag(np.diag(A)+1e-9),J.T@v);w=cost(to)
                if w@w<v@v:break
                damp*=4
            else:break
            done=v@v-w@w<1e-4*(v@v);q,v,damp=to,w,damp/3
            if done:break
        if best is None or v@v<best[0]:best=(v@v,q)
    a,b=look(np.zeros(4))[1],look(best[1]);tell('  ',', '.join('%s %.3f>%.3f'%(f,np.sqrt((r**2).sum()),np.sqrt((n**2).sum())) for (f,r),(_,n) in zip(a,b[1])),' from',np.round(now,2),'to',np.round(b[0],2));return b[0]

# --- the small ones, too small for the grid: each was seen in one or two photographs, as a black spot
def spot(H,relief,c,others,frames,block=4,tell=print):
    """H: the ground without this crater; c: dict with id, x, z, d and now=(depth, fresh); others: (x, z, radius) of black spots that are not its own;
    relief(p,x,z) with p=(x,z,d,depth)"""
    now=np.array([c['x'],c['z'],c['d'],c['now'][0]]);data=[]
    for f in frames:
        o,d,ok=rays(f,block);s=black(f,block);e=np.array(CAM[f]['position']);far=np.hypot(now[0]-e[0],now[1]-e[2]);v=(np.array([now[0],float(H(now[:1],now[1:2])[0]),now[1]])-e)@turn(CAM[f]['quaternion'])
        if v[2]>-.6 or now[2]*CAM[f]['focal']/-v[2]<22:continue
        u,w=CAM[f]['centre'][0]-CAM[f]['focal']*v[0]/v[2],CAM[f]['centre'][1]+CAM[f]['focal']*v[1]/v[2];k=CAM[f]['focal']/-v[2];wide=max(1.1*now[2],now[2]*.5+.28)*k;j,i=np.mgrid[0:ok.shape[0],0:ok.shape[1]]*block+(block-1)/2.
        # A window in the picture, wide enough for a spot that lies a little beside its place.
        use=ok&(np.abs(i-u)<wide)&(np.abs(j-w)<max(wide*.62,18.))
        if use.sum()<16:continue
        if len(others):
            t=meet(H,o,d[use],60.);x=o[0]+d[use][:,0]*t;z=o[2]+d[use][:,2]*t;use[use]=~(np.any([np.hypot(x-a,z-b)<1.25*r+.04 for a,b,r in others],0)&(np.hypot(x-now[0],z-now[1])>.6*now[2]))
            if use.sum()<16:continue
        thin=max(1,int(np.sqrt(use.sum()/260.)+.7))
        if thin>1:keep=np.zeros_like(use);keep[::thin,::thin]=True;s=ni.uniform_filter(s,thin);use&=keep
        t=meet(H,o,d[use],60.);good=np.isfinite(t);use[use]=good;t=t[good];D=d[use];x=o[0]+D[:,0]*t;z=o[2]+D[:,2]*t;sx,sz,tan=sun(CAM[f]['t']);S_=s[use]
        far_top=np.max([(H(x+sx*q,z+sz*q)-H(x,z))/q for q in np.geomspace(3.,40.,18)],0);data.append((f,o,D,t,S_,far_top,(sx,sz,tan),k))
    if not data:return None
    Q=np.geomspace(.012,3.,34)
    def look(q):
        p=now+np.array([q[0],q[1],0,0]);p[2]*=np.exp(q[2]);p[3]*=np.exp(q[3]);G=lambda x,z:H(x,z)+relief(p,x,z);out=[]
        for f,o,D,t,s,top,(sx,sz,tan),k in data:
            up=np.minimum((p[3]*1.2+.02)/np.maximum(-D[:,1],.02),.9*t);T=t[:,None]+up[:,None]*np.linspace(-.35,1.05,36);X,Z=o[0]+D[:,:1]*T,o[2]+D[:,2:]*T;low=o[1]+D[:,1:2]*T-G(X,Z);i=np.argmax(low<0,1);i=np.where((low<0).any(1),np.maximum(i,1),35);r=np.arange(len(t));a,b=low[r,i-1],low[r,i];th=T[r,i-1]+(T[r,i]-T[r,i-1])*np.clip(a/np.maximum(a-b,1e-9),0,1)
            x=o[0]+D[:,0]*th;z=o[2]+D[:,2]*th;h=G(x,z);steep=((G(x[:,None]+sx*Q,z[:,None]+sz*Q)-h[:,None])/Q).max(1);out.append((f,black_of(tan-np.maximum(steep,top)),s))
        return p,out
    # The last number: hardly any crater is deeper than a quarter of its width.
    n=len(data);pull=np.array([.35,.35,.5,.8]);cost=lambda q:np.concatenate([*((b-s)/np.sqrt(len(s)*n) for _,b,s in look(q)[1]),.035*q/pull,[.03*max(0,now[3]*np.exp(q[3]-q[2])/now[2]-.28)/.06]]);best=None;step=np.array([.02,.02,.06,.08])
    # Where the black lies in the picture tells where to begin.
    f,o,D,t,s,*_=data[0];w=s*(s>.5);first=np.zeros(2)
    if w.sum()>2:first=np.array([(o[0]+D[:,0]*t)@w/w.sum()-now[0]+.12*now[2],(o[2]+D[:,2]*t)@w/w.sum()-now[1]])*-1;first=-first;first*=min(1,.6*max(now[2],.3)/max(np.hypot(*first),1e-9))
    for start in((0,0,0,0),(*first,0,0),(*first,-.5,.2),(*first,.1,.6),(*first,-.8,-.1)):
        q=np.array(start,float);v=cost(q);damp=.03
        for _ in range(16):
            J=np.stack([(cost(q+e)-cost(q-e))/(2*step[i]) for i,e in enumerate(np.diag(step))],1);A=J.T@J
            for _ in range(5):
                to=q-np.linalg.solve(A+damp*np.diag(np.diag(A)+1e-9),J.T@v);w=cost(to)
                if w@w<v@v:break
                damp*=4
            else:break
            done=v@v-w@w<1e-4*(v@v);q,v,damp=to,w,damp/3
            if done:break
        if best is None or v@v<best[0]:best=(v@v,q)
    a,b=look(np.zeros(4))[1],look(best[1]);rms=lambda l:float(np.sqrt(np.mean([((b-s)**2).mean() for _,b,s in l])));old,new=rms(a),rms(b[1]);dark=float(max((s>.6).mean() for _,_,s in b[1]))
    p=b[0];tell('  %-10s %-20s off by %.3f > %.3f   place %+.2f %+.2f   width %.2f > %.2f   depth %.3f > %.3f'%(c['id'],' '.join(d[0] for d in data),old,new,p[0]-now[0],p[1]-now[1],now[2],p[2],now[3],p[3]),flush=True)
    return dict(x=float(p[0]),z=float(p[1]),d=float(p[2]),depth=float(p[3]),old=old,new=new,dark=dark,frames=[d[0] for d in data])

# --- the largest one: how deep it is, from the wide shadow in it. The survey says its bottom may be half a metre deeper.
HEAP=[(414,761),(421,710),(455,675),(516,658),(585,631),(673,626),(762,607),(898,622),(1062,635),(1089,662),(1069,689),(994,706),(980,744),(748,750)] # outline of the heap on its floor in 5954; its rough shadows are left out
def great(near,c,bowl,frames=('5954','5956','5957','5958','5959'),spare=(),tell=print):
    """near: the ground with it; c: x, z, d and depth as in near; bowl(r,depth): its shape below the rim; spare: (x, z, reach) of other craters"""
    r=np.hypot(GX-c['x'],GZ-c['z'])/(c['d']/2);old=bowl(r,c['depth']);level=near[int((c['z']+128)/.25),int((c['x']+128)/.25)]+.5;o=np.array(CAM['5954']['position']);q=CAM['5954']
    flat=lambda o,d:o+d*((level-o[1])/np.minimum(d[:,1],-1e-3))[:,None]
    d=np.array([[(u-q['centre'][0])/q['focal'],-(v-q['centre'][1])/q['focal'],-1.] for u,v in HEAP])@turn(q['quaternion']).T;P=flat(o,d);data=[];H=field(near)
    for f in frames:
        o,d,ok=rays(f,8);D=d[ok];t=meet(H,o,D,70.);x,z=o[0]+D[:,0]*t,o[2]+D[:,2]*t;F=flat(o,D);on=np.zeros(len(D),bool)
        for a,b in zip(P,np.roll(P,1,0)): on^=((a[2]>F[:,2])!=(b[2]>F[:,2]))&(F[:,0]<(b[0]-a[0])*(F[:,2]-a[2])/(b[2]-a[2]+1e-12)+a[0])
        use=np.isfinite(t)&(np.hypot(x-c['x'],z-c['z'])<c['d']*.508)&~on
        for a,b,w in spare: use&=~(np.hypot(x-a,z-b)<w)
        if use.sum()>400: data.append((f,o,D[use],black(f,8)[ok][use],sun(CAM[f]['t'])))
    def off(k):
        H=field(near+bowl(r,k*c['depth'])-old);e=n=0
        for f,o,D,s,(sx,sz,tan) in data:
            t=meet(H,o,D,70.);t=np.where(np.isfinite(t),t,70.);x,z=o[0]+D[:,0]*t,o[2]+D[:,2]*t;h=H(x,z)
            # Rough soil is patchy where its own slope leans away from the Sun. The shadow of a crest far away has a clean edge.
            a,b=(np.max([(H(x+sx*g,z+sz*g)-h)/g for g in G],0) for G in(np.geomspace(.3,4,20),np.geomspace(4,46,60)))
            w=np.maximum(black_of(tan-a),np.clip(.5-(tan-b)/.009,0,1))-s;e+=w@w;n+=len(w)
        return float(np.sqrt(e/n))
    k=minimize_scalar(off,bounds=(.85,1.35),method='bounded',options=dict(xatol=.004)).x
    tell('great crater\n   black share off by %.3f > %.3f in %s   depth %.2f > %.2f'%(off(1.),off(k),' '.join(d[0] for d in data),c['depth'],k*c['depth']));return float(k*c['depth'])
