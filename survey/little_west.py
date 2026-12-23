#!/usr/bin/env python3
"""The ground at Little West, from the eight photographs that Armstrong took on its rim, 5954 to 5961, for make_land.py.

  python3 survey/little_west.py            (after npm run pages, some minutes)

He turned round as he took them and moved his feet: the lenses stood up to 1.4 metres apart. So most of what they show was
seen from two places. This looks for thousands of small patches of soil of one photograph in its neighbours and crosses the
lines of sight. Up to 15 metres away two photographs give the same height within a centimetre, at 20 within six, at 35
within eighteen. Then it fits the small fresh crater on the rim, by its black shadow and by those points, and carries the
ground on into the great shadow, where nothing can be seen, so that the shadow ends where it ends in the photographs.
little_west.json keeps all of it.
"""
import sys,json,subprocess,os,re,tempfile,shutil
os.environ.setdefault('OPENBLAS_NUM_THREADS','1')
from multiprocessing import get_context
import numpy as np
from PIL import Image
from scipy import ndimage as ni
from scipy.ndimage import map_coordinates
from scipy.optimize import least_squares
from scipy.sparse import csr_matrix,vstack,diags
from scipy.sparse.linalg import lsqr
from scipy.spatial import cKDTree
S=os.path.dirname(os.path.abspath(__file__))+'/';sys.path.insert(0,S);import shadows as light # its cameras, its Sun, its black
FRAMES=('5954','5955','5956','5957','5958','5959','5960') # In 5961 too little of the soil is sharp.
FROM,NORTH,SIZE=46,-30,45 # the square that make_land.py packs: 'there' in land.js
KEPT=S+'little_west.json'
land=light.land;great=next(c for c in land['craters'] if c['id']=='little_west')

# --- the ground without the small crater, from the museum's own program
ASK=("import {writeFileSync} from 'node:fs';const {createGround}=await import('./walk/moon/ground.js');const g=createGround(),n=1024,o=new Float32Array(n*n);for(let j=0,k=0;j<n;j++)for(let i=0;i<n;i++,k++)o[k]=g.height((i+.5)*.25-128,(j+.5)*.25-128);writeFileSync(process.argv[2],Buffer.from(o.buffer))")
LETTERS='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'
value=lambda s:sum(LETTERS.index(c)*64**(len(s)-1-i) for i,c in enumerate(s));signed=lambda s:value(s)-64**len(s)//2
def bare(TREE): # without what this program adds, so that a second run finds the same as the first
    room=tempfile.mkdtemp(prefix='little-west-');os.makedirs(room+'/walk/moon');open(room+'/package.json','w').write('{"type":"module"}');open(room+'/grid.mjs','w').write(ASK)
    for f in('ground.js','frame.js'):shutil.copy(TREE+'/walk/moon/'+f,room+'/walk/moon/')
    t=open(TREE+'/walk/moon/land.js').read();pits=re.search(r"export const pits='([^']*)'",t)[1];rows=[pits[i:i+12] for i in range(0,len(pits),12)]
    here=lambda r:np.hypot(signed(r[:3])/100-57.3,signed(r[3:6])/100-2.6)<1 and value(r[6:8])>400
    t=t.replace(pits,''.join(r for r in rows if not here(r)));there=re.search(r"export const there=\{[^\n]*text:'([^']*)'\}",t)
    if there:t=t.replace(there[1],'f'*SIZE*SIZE)
    open(room+'/walk/moon/land.js','w').write(t);subprocess.run(['node',room+'/grid.mjs',room+'/g'],check=True);g=np.fromfile(room+'/g','f4').reshape(1024,1024).astype(float);shutil.rmtree(room);return g

# --- crossing
W=6;jj,ii=np.mgrid[-W:W+1,-W:W+1]
def linear(f):
    a=np.asarray(Image.open(light.MEDIA%f).convert('RGB')).astype(float)/255;l=np.where(a<=.04045,a/12.92,((a+.055)/1.055)**2.4);return np.log(np.clip(l-np.percentile(l[110:1180,45:1115].reshape(-1,3),1.,axis=0),0,1).mean(2)+.02)
class Lens:
    def __init__(s,f):c=light.CAM[f];s.p=np.array(c['position'],float);s.R=light.turn(c['quaternion']);s.F=c['focal'];s.c=c['centre']
    def ray(s,u,v):d=np.stack([(np.asarray(u,float)-s.c[0])/s.F,(s.c[1]-np.asarray(v,float))/s.F,-np.ones(np.shape(u))],-1);return d/np.linalg.norm(d,axis=-1,keepdims=True)@s.R.T
    def point(s,P):q=(np.asarray(P,float)-s.p)@s.R;d=-q[...,2];e=np.where(d>.05,d,np.nan);return s.c[0]+s.F*q[...,0]/e,s.c[1]-s.F*q[...,1]/e,d
flat=lambda a:a.reshape(-1,(2*W+1)**2)
def patch(img,u,v):return map_coordinates(img,[flat(np.nan_to_num(v,nan=-9)).ravel(),flat(np.nan_to_num(u,nan=-9)).ravel()],order=1,mode='nearest',prefilter=False).reshape(-1,(2*W+1)**2)
def even(a):a=a-a.mean(-1,keepdims=True);return a/np.maximum(1e-6,np.linalg.norm(a,axis=-1,keepdims=True))
def corners(img,many=3400,apart=3): # places with something to hold on to, both ways
    g=ni.gaussian_filter(img,1.);x,z=ni.sobel(g,1),ni.sobel(g,0);a,b,c=(ni.uniform_filter(q,5) for q in(x*x,z*z,x*z));least=(a+b)/2-np.sqrt((a-b)**2/4+c*c);top=(least==ni.maximum_filter(least,2*apart+1));top[:104]=0;top[1182:]=0;top[:,:54]=0;top[:,1122:]=0
    v,u=np.nonzero(top);k=np.argsort(-least[v,u])[:many];return u[k].astype(float),v[k].astype(float)
def cross(job): # corners of one photograph, each looked for within a third of the distance at which the ground of today lies
    f,g=job;lens={q:Lens(q) for q in FRAMES};c=lens[f];look=lambda q:lens[q].ray(*lens[q].c);apart=lambda q:float(np.hypot(*(lens[q].p-c.p)[[0,2]]))
    others=[q for q in FRAMES if q!=f and apart(q)>.25 and look(q)@look(f)>.72];img={q:linear(q) for q in[f,*others]};u,v=corners(img[f]);mid=c.ray(u,v);t=light.meet(light.field(g),c.p,mid,48.)
    k=np.isfinite(t);u,v,mid,t=u[k],v[k],mid[k],t[k];far=np.geomspace(.62,1.6,110);U,V=u[:,None,None]+ii,v[:,None,None]+jj;ref=even(patch(img[f],U,V));rays=c.ray(U,V);dot=np.einsum('nijk,nk->nij',rays,mid);score=np.full((len(others),len(u),len(far)),-1.)
    for n,q in enumerate(others):
        o=lens[q];a,b,d=o.point(c.p+mid*t[:,None]);see=np.nonzero((d>.3)&(a>20)&(a<1160)&(b>60)&(b<1220))[0]
        for k,s in enumerate(far):
            if not len(see):break
            r=(t*s)[see];best=np.full(len(see),-1.) # the patch may lie level, or face the lens
            for X in(c.p+rays[see]*((mid[see,1]*r)[:,None,None]/np.minimum(rays[see][...,1],-.01))[...,None],c.p+rays[see]*(r[:,None,None]/np.maximum(.2,dot[see]))[...,None]):
                a,b,d=o.point(X);a,b=flat(a),flat(b);out=~(np.nanmin(a,-1)>46)|~(np.nanmax(a,-1)<1129)|~(np.nanmin(b,-1)>97)|~(np.nanmax(b,-1)<1189);s_=(even(patch(img[q],a,b))*ref[see]).sum(-1);best=np.maximum(best,np.where(out,-1,s_))
            score[n,see,k]=best
    rows=[]
    for i in range(len(u)):
        see=[n for n in range(len(others)) if score[n,i].max()>.6 and (score[n,i]>-1).mean()>.4]
        if not see:continue
        w=np.minimum(1,[apart(others[n]) for n in see]);all_=(score[see,i]*np.array(w)[:,None]).sum(0)/sum(w);b=int(all_.argmax())
        if not 2<=b<=len(far)-3:continue
        second=all_[np.abs(np.log(far/far[b]))>.1].max();p,q,r=all_[b-1:b+2]
        if q<.78 or q-second<.05:continue # no place fits well, or two do
        dist=t[i]*far[b]*(far[1]/far[0])**np.clip(.5*(p-r)/(p-2*q+r+1e-9),-.5,.5);rows.append((*(c.p+mid[i]*dist),dist,max(apart(others[n]) for n in see),int(f)))
    print('  %s: %d of %d places found again in %s'%(f,len(rows),len(u),', '.join(others)),flush=True);return rows
def thin(P):
    x,y,z,far,apart,f=P.T;ok=np.ones(len(x),bool)
    for i,n in enumerate(cKDTree(np.c_[x,z]).query_ball_point(np.c_[x,z],np.clip(far*.06,.35,1.6))): # what stands alone is a wrong match
        n=[q for q in n if q!=i]
        if len(n)<4:ok[i]=False;continue
        A=np.c_[np.ones(len(n)),x[n]-x[i],z[n]-z[i]];w=np.ones(len(n))
        for _ in range(4):c=np.linalg.lstsq(A*w[:,None],y[n]*w,rcond=None)[0];r=y[n]-A@c;m=np.median(np.abs(r))+.01;w=1/(1+(r/(2*m))**2)
        ok[i]=abs(y[i]-c[0])<4*m+.02
    P=P[ok];x,y,z,far,apart,f=P.T;sure=np.hypot(.012,far*far*.0000875/apart);out=[];gap=[]
    _,inv=np.unique(np.floor(x*2)*4096+np.floor(z*2),return_inverse=True)
    for i in np.split(np.argsort(inv,kind='stable'),np.cumsum(np.bincount(inv))[:-1]):
        m=np.median(y[i]);i=i[np.abs(y[i]-m)<max(.25,3*np.median(np.abs(y[i]-m)))];g=[np.median(y[i][f[i]==q]) for q in np.unique(f[i])]
        if len(g)>1:gap.append((far[i].mean(),max(g)-min(g)))
        # Only stones stick out of the soil, so the soil lies a little below the middle.
        out.append((x[i].mean(),z[i].mean(),np.percentile(y[i],42),max(.015,np.median(sure[i])/np.sqrt(min(len(i),4)),np.std(y[i])/np.sqrt(len(i)))))
    gap=np.array(gap);agree=[[a,b,int(k.sum()),round(float(np.median(gap[k,1])),3)] for a,b in((0,8),(8,15),(15,25),(25,50)) for k in[(gap[:,0]>=a)&(gap[:,0]<b)]]
    return P,np.array(out),agree

# --- a sheet on knots one metre apart
def weights(x,z):
    u,v=np.asarray(x)-FROM,np.asarray(z)-NORTH;i,j=np.floor(u).astype(int),np.floor(v).astype(int);p,q=light.spline(u-i),light.spline(v-j);J=(j[:,None]-1+np.arange(4))[:,:,None];I=(i[:,None]-1+np.arange(4))[:,None,:]
    return csr_matrix(((q[:,:,None]*p[:,None,:]).ravel(),(np.repeat(np.arange(len(u)),16),(J*SIZE+I).reshape(len(u),16).ravel())),shape=(len(u),SIZE*SIZE))
idx=np.arange(SIZE*SIZE).reshape(SIZE,SIZE);soft=[]
for a,b,c in((idx[:,:-2],idx[:,1:-1],idx[:,2:]),(idx[:-2],idx[1:-1],idx[2:])):q=a.size;soft.append(csr_matrix((np.r_[np.ones(q),-2*np.ones(q),np.ones(q)],(np.tile(np.arange(q),3),np.r_[a.ravel(),b.ravel(),c.ravel()])),shape=(q,SIZE*SIZE)))
a,b,c,d=idx[:-1,:-1],idx[:-1,1:],idx[1:,:-1],idx[1:,1:];q=a.size;soft.append(csr_matrix((np.r_[np.ones(q),-np.ones(q),-np.ones(q),np.ones(q)]*1.4,(np.tile(np.arange(q),4),np.r_[a.ravel(),b.ravel(),c.ravel(),d.ravel()])),shape=(q,SIZE*SIZE)))
soft=vstack(soft).tocsr();where=abs(soft).multiply(1/abs(soft).sum(1)).tocsr()@np.c_[FROM+idx.ravel()%SIZE,NORTH+idx.ravel()//SIZE];edge=np.ones((SIZE,SIZE),bool);edge[3:-3,3:-3]=False;free=np.nonzero(~edge.ravel())[0]
def lay(x,z,miss,s,bendy=.1,pit=None): # what has to be added, so that it goes through the points, turns little, and is nothing where nobody saw the ground
    G=weights(x,z);w=1/np.hypot(s,.02);c=np.zeros(SIZE*SIZE);B=soft*(1/bendy)
    if pit is not None:B=diags(np.where(np.hypot(*(where-pit[:2]).T)<pit[2]*.55,5.,1.))@B # under a crater lies the calm ground into which it was dug
    for _ in range(12):
        r=miss-G@c;W_=w*np.sqrt(np.minimum(1,np.where(r>0,.05+s,.10+s)/np.maximum(1e-6,np.abs(r)))) # a stone may stick out, a hole is rarer
        A=vstack([csr_matrix(G.multiply(W_[:,None])),B,diags(np.full(SIZE*SIZE,1/1.5)).tocsr()]).tocsc()[:,free];c=np.zeros(SIZE*SIZE);c[free]=lsqr(A,np.r_[miss*W_,np.zeros(soft.shape[0]+SIZE*SIZE)],atol=1e-8,btol=1e-8,iter_lim=3000)[0]
    return c
# --- the small fresh crater: the same shape as 'relief' in ground.js
smooth=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((np.asarray(v,float)-a)/(b-a),0,1));crest=lambda d,deep:min(.22,.036*d/deep)
def relief(r,deep,fresh,high):
    rim=high*deep;sharp=np.where(r<1,deep*(r*r-1)+rim,rim*np.maximum(r,1)**-3.2);old=-deep*np.exp(-((r/.72)**2.2))+.10*deep*np.exp(-(((r-1.15)/.38)**2));out=fresh*sharp+(1-fresh)*old
    return np.where(r>1.7,out*smooth(2.6,1.7,r),out)*(r<2.6)
def dish(p,x,z):a,b,d,deep,o,f=p;o=np.exp(o);return relief(np.hypot((x-a)/o,(z-b)*o)/(d/2),deep,f,crest(d,deep))
def drop(at,p): # from the crest, wherever it is highest, down to the middle, as make_land.py asks of every large crater
    a=np.arange(16)*np.pi/8;ring=[np.mean(at(p[0]+q*p[2]/2*np.cos(a),p[1]+q*p[2]/2*np.sin(a))) for q in(1,1.1,1.2,1.3)];return float(max(ring)-np.mean(at(p[0]+np.array([0,.1,0,-.1,0])*p[2]/2,p[1]+np.array([0,0,.1,0,-.1])*p[2]/2)))
GX,GZ=light.GX,light.GZ;cut=(slice((NORTH+2+128)*4,(NORTH+SIZE-3+128)*4),slice((FROM+2+128)*4,(FROM+SIZE-3+128)*4))

if __name__=='__main__':
    base=bare(os.path.abspath(sys.argv[1]) if len(sys.argv)>1 else os.path.dirname(S[:-1]));print('crossing',flush=True)
    with get_context('fork').Pool(2) as pool:P=np.array([r for q in pool.map(cross,[(f,base) for f in FRAMES],chunksize=1) for r in q])
    P,T,agree=thin(P);print(len(P),'points on',len(T),'half metres. Two photographs differ by:',', '.join('%s m within %s to %s m (%d places)'%(v,a,b,n) for a,b,n,v in agree))
    on=(T[:,0]>FROM+2)&(T[:,0]<FROM+SIZE-3)&(T[:,1]>NORTH+2)&(T[:,1]<NORTH+SIZE-3);x,z,y,s=T[on].T;h=light.field(base)(x,z);G=weights(GX[cut].ravel(),GZ[cut].ravel())
    def ground(c,p):g=base+0;g[cut]+=(G@c).reshape(GX[cut].shape);return g if p is None else g+dish(p,GX,GZ)
    # The points tell how high its edge stands, the black how wide and deep it is. For every crater that is tried
    # the sheet round it is laid anew, on the knots within nine metres.
    first=np.array([57.3,2.5,4.5,1.,0.,.7]);local=np.nonzero((np.abs(np.arange(SIZE*SIZE)%SIZE+FROM-first[0])<9)&(np.abs(np.arange(SIZE*SIZE)//SIZE+NORTH-first[1])<9))[0];n=np.hypot(x-first[0],z-first[1])<10;Gn=weights(x[n],z[n])[:,local].toarray();Bn=(soft[:,local]*10.).tocsr();on_=np.nonzero(np.diff(Bn.indptr))[0];Bn=Bn[on_].toarray();wn=1/np.hypot(s[n],.02)
    a=(slice(int((first[1]-9+128)*4),int((first[1]+9+128)*4)),slice(int((first[0]-9+128)*4),int((first[0]+9+128)*4)));Ga=weights(GX[a].ravel(),GZ[a].ravel())[:,local].toarray();close=np.hypot(x[n]-first[0],z[n]-first[1])<3;data=[]
    def try_(p):
        miss=(y-h)[n]-dish(p,x[n],z[n]);B=Bn*np.where(np.hypot(*(where[on_]-p[:2]).T)<p[2]*.55,5.,1.)[:,None];K=B.T@B+np.eye(len(local))/1.5**2;c=np.zeros(len(local))
        for _ in range(8):r=miss-Gn@c;W_=wn*np.sqrt(np.minimum(1,np.where(r>0,.05+s[n],.10+s[n])/np.maximum(1e-6,np.abs(r))));A=Gn*W_[:,None];c=np.linalg.solve(A.T@A+K,A.T@(miss*W_))
        g=base+0;g[a]+=(Ga@c).reshape(GX[a].shape)+dish(p,GX[a],GZ[a]);return light.field(g),(miss-Gn@c)[close]
    H,_=try_(first)
    for f in('5957','5958','5959'):
        o,d,ok=light.rays(f,12);q=light.black(f,12);t=np.full(ok.shape,np.nan);t[ok]=light.meet(H,o,d[ok],60.);u=o[0]+d[...,0]*t;v=o[2]+d[...,2]*t;use=np.isfinite(t)&(np.hypot(u-first[0],v-first[1])<3.6)
        if f=='5957':use&=np.mgrid[0:ok.shape[0],0:ok.shape[1]][1]*12+5.5>330 # the close-up camera stands before the rest
        data.append((f,o,d[use],q[use]))
    def off(p,say=False):
        H,r_=try_(p);out=[]
        for f,o,d,q in data:
            t=light.meet(H,o,d,60.);t=np.where(np.isfinite(t),t,60.);clear,_=light.clearance(H,o[0]+d[:,0]*t,o[2]+d[:,2]*t,light.CAM[f]['t'],30.);r=light.black_of(clear)-q;out.append(r/np.sqrt(len(r)))
            if say:print('  %s black share off by %.3f'%(f,np.sqrt((r**2).mean())),end='')
        e=r_/np.hypot(s[n][close],.05);out.append(.25*np.sign(e)*np.sqrt(2*(np.sqrt(1+e*e)-1))/np.sqrt(close.sum()))
        if say:print('  %d points off by %.3f in the middle'%(close.sum(),np.median(np.abs(r_))),flush=True)
        return np.concatenate([*out,.04*(p-first)/np.array([.5,.5,.6,.4,.25,.3])])
    print('the small fresh crater');off(first,True);tries=[]
    for q in(first,first+[.1,-.3,-.2,-.25,.1,0],first+[.1,.2,.2,.2,-.05,.1],first+[.2,0,0,0,.1,.2]):
        r=least_squares(off,q,diff_step=[.0006,.012,.012,.03,.03,.05],x_scale=[.3,.3,.4,.2,.1,.2],bounds=([56,1.2,3.2,.3,-.4,.1],[58.4,3.6,5.6,1.8,.4,1.]),max_nfev=16);tries.append(r);print('  misfit %.4f at %s'%(r.cost,np.round(r.x,2)),flush=True)
    p=min(tries,key=lambda r:r.cost).x;off(p,True);c=lay(x,z,y-h-dish(p,x,z),s,pit=p)
    print('  at %.2f, %.2f, %.2f wide, %.2f deep, %.2f times as wide from east to west as from north to south, fresh %.2f'%(*p[:4],np.exp(2*p[4]),p[5]))
    # Into the great shadow: the heights there are the smoothest that end it where the photographs do.
    near=ground(c,p);tree=cKDTree(np.c_[x,z]);seen=lambda a,b:tree.query(np.c_[np.ravel(a),np.ravel(b)],k=3)[0][:,2].reshape(np.shape(a));pit=lambda a,b:np.hypot(a-p[0],b-p[1]) # the small one has its shape already
    print('the great shadow')
    q,x0,z0,_=light.bend(near,[(great['x'],great['z'],great['d']*.62)],('5954','5955','5956','5957'),lambda a,b:np.where((seen(a,b)<1.)|(pit(a,b)<3.4),.05,.5),bendy=.1,far=48.)
    j,i=np.nonzero(np.abs(q)>.004);u,v=x0+i.astype(float),z0+j.astype(float);k=(seen(u,v)>1.2)&(pit(u,v)>3.4)&(u>FROM+2)&(u<FROM+SIZE-3)&(v>NORTH+2)&(v<NORTH+SIZE-3);dark=np.c_[u[k],v[k],light.field(near)(u[k],v[k])+q[j[k],i[k]]]
    rows=lambda a,n=3:[[round(float(v),n) for v in r] for r in a]
    json.dump({'about':'Made by little_west.py from photographs AS11-40-5954 to 5960. Metres, in the frame of land.json.','points':len(P),'agree':agree,'heights':rows(np.c_[x,z,y,s]),'dark':rows(dark),
        'crater':dict(id='little_west_small',x=round(p[0],2),z=round(p[1],2),d=round(p[2],2),depth=round(p[3],3),fresh=round(p[5],2),oval=round(float(np.exp(p[4])),3),drop=round(drop(light.field(near),p),2))},open(KEPT,'w'),separators=(',',':'))
    print('wrote',KEPT,os.path.getsize(KEPT),'bytes')
