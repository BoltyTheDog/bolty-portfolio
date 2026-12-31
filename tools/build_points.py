#!/usr/bin/env python3
"""Makes the measured point clouds: public/clouds/drone.bin, public/clouds/m400.bin, public/clouds/minisight.bin, public/clouds/scan.bin, public/clouds/quest3.bin, public/clouds/spain.bin (needs numpy, scipy, pillow).
A point is 10 bytes: place (3 x int16, /20000), normal (3 x int8), colour (0 plain, 1-250 blue to red, 251 shimmering blue glass). The order is random, so any first part is a thinner picture of the whole."""
import json,os,re,struct,sys,zlib,numpy as np
from concurrent.futures import ThreadPoolExecutor
from PIL import Image,ImageDraw
from scipy import ndimage
from scipy.spatial import cKDTree
H=os.path.dirname(os.path.abspath(__file__)); SRC=H+'/sources/'; WHERE={k:os.path.expanduser(v) for k,v in json.load(open(SRC+'paths.json')).items()}   # where the originals lie on this computer, not in git

# ---- readers
def glb(f):
    b=open(f,'rb').read(); n=struct.unpack_from('<I',b,12)[0]; j=json.loads(b[20:20+n]); B=b[28+n:]
    def acc(i,c,t):
        a=j['accessors'][i]; v=j['bufferViews'][a['bufferView']]; return np.frombuffer(B,t,a['count']*c,v.get('byteOffset',0)+a.get('byteOffset',0))
    p=j['meshes'][0]['primitives'][0]; return acc(p['attributes']['POSITION'],3,'<f4').reshape(-1,3).astype(float),acc(p['indices'],1,'<u4').reshape(-1,3)
def stl(f):
    b=open(f,'rb').read(); n=struct.unpack_from('<I',b,80)[0]; v=np.frombuffer(b,np.dtype([('n','<f4',3),('v','<f4',(3,3)),('a','<u2')]),n,84)['v'].reshape(-1,3).astype(float); return v,np.arange(3*n).reshape(-1,3)
def sldprt(f):
    """The display mesh SolidWorks keeps in its files: packed streams with swapped half bytes in their names, triangle strips in metres."""
    b=open(f,'rb').read(); best=b''
    for m in re.finditer(rb'\x14\x00\x06\x00\x08\x00',b):
        i=m.start(); c,u,l=struct.unpack_from('<III',b,i+14)
        if l==21 and u>len(best) and bytes(((x<<4)|(x>>4))&255 for x in b[i+26:i+47])==b'Contents/DisplayLists':
            try: best=zlib.decompress(b[i+47:i+47+c],-15)
            except zlib.error: pass   # SolidWorks strews in entries that only look real
    b=best; key=struct.pack('<III',12,100,2); V=[];T=[];base=0;done=set();i=b.find(key)
    while i>=0:
        n=struct.unpack_from('<I',b,i+12)[0]; e=i+16+12*n
        if i not in done and n>=3 and b[e:e+12]==key and struct.unpack_from('<I',b,e+12)[0]==n:
            for m in range(1,n//3+2):
                h=struct.unpack_from('<4I',b,i-4*m-16)
                if h[0]==4 and h[2]==2 and h[3]==m and (s:=np.frombuffer(b,'<u4',m,i-4*m)).sum()==n:
                    done.add(e); V.append(np.frombuffer(b,'<f4',3*n,i+16).reshape(-1,3)); a=base
                    for q in s: k=np.arange(a,a+q-2); t=np.stack([k,k+1,k+2],1); t[1::2]=t[1::2][:,[1,0,2]]; T.append(t); a+=q
                    base+=n; break
        i=b.find(key,i+4)
    return np.concatenate(V).astype(float),np.concatenate(T)
def tube(a,b,r,n=40):
    """a closed cylinder as a mesh"""
    a,b=np.array(a,float),np.array(b,float); z=(b-a)/np.linalg.norm(b-a); x=np.cross(z,[1,0,0] if abs(z[0])<.9 else [0,1,0]); x/=np.linalg.norm(x); y=np.cross(z,x); w=np.linspace(0,2*np.pi,n,False); o=r*(np.cos(w)[:,None]*x+np.sin(w)[:,None]*y)
    V=np.vstack([a+o,b+o,a,b]); i=np.arange(n); j=(i+1)%n; return V,np.vstack([np.stack([i,j,i+n],1),np.stack([j,j+n,i+n],1),np.stack([j,i,0*i+2*n],1),np.stack([i+n,j+n,0*i+2*n+1],1)])
def box(c,h):
    c,h=np.array(c,float),np.array(h,float); V=c+h*np.array([[x,y,z] for x in(-1,1) for y in(-1,1) for z in(-1,1)]); return V,np.array([[0,1,3],[0,3,2],[4,6,7],[4,7,5],[0,4,5],[0,5,1],[2,3,7],[2,7,6],[0,2,6],[0,6,4],[1,5,7],[1,7,3]])

# ---- from surfaces to points
def surface(parts,rng):
    """parts: (V,T,colour,samples). Even random samples with normals"""
    X=[];N=[];E=[]
    for V,T,e,m in parts:
        a,b,c=V[T[:,0]],V[T[:,1]],V[T[:,2]]; n=np.cross(b-a,c-a); L=np.linalg.norm(n,axis=1); k=np.flatnonzero(L>0); i=rng.choice(k,m,p=L[k]/L[k].sum()); u,v=rng.random((2,m)); f=u+v>1; u[f]=1-u[f]; v[f]=1-v[f]
        X.append(a[i]+(b[i]-a[i])*u[:,None]+(c[i]-a[i])*v[:,None]); N.append(n[i]/L[i,None]); E.append(np.full(m,e))
    return np.concatenate(X),np.concatenate(N),np.concatenate(E)
def outside(X,N,tol,res=1000,views=42):
    """keeps what can be seen from somewhere around it, and turns the normals outwards"""
    c=(X.min(0)+X.max(0))/2; S=np.linalg.norm(X.max(0)-X.min(0)); i=np.arange(views)+.5; ph=np.arccos(1-2*i/views); th=np.pi*(1+5**.5)*i; D=np.stack([np.cos(th)*np.sin(ph),np.cos(ph),np.sin(th)*np.sin(ph)],1)
    def one(d):
        r=np.cross([0,1,0] if abs(d[1])<.95 else [1,0,0],d); r/=np.linalg.norm(r); u=np.cross(d,r); q=X-c; px=((q@r)/S*res+res/2).astype(int).clip(0,res-1)*res+((q@u)/S*res+res/2).astype(int).clip(0,res-1); h=q@d; z=np.full(res*res,-9e9); np.maximum.at(z,px,h); return (h>=z[px]-tol)&(abs(N@d)>.12)
    seen=np.zeros(len(X)); to=np.zeros_like(X)
    with ThreadPoolExecutor(6) as ex:
        for d,s in zip(D,ex.map(one,D)): seen+=s; to[s]+=d
    k=seen>=1; N=N.copy(); f=(N*to).sum(1)<0; N[f]*=-1; return k,N
def even(X,n,rng):
    """n points with even gaps: one per cell, the cell found by halving"""
    lo,hi=1e-5,1.; ix=rng.permutation(len(X)); P=X[ix]
    for _ in range(26):
        g=(lo*hi)**.5; q=np.floor(P/g).astype(np.int64); q-=q.min(0); s=q.max(0)+1; k=np.unique(q[:,0]*s[1]*s[2]+q[:,1]*s[2]+q[:,2],return_index=True)[1]; lo,hi=(g,hi) if len(k)>n else (lo,g)
    k=np.unique((lambda q:(q[:,0]*(q[:,1].max()+1)+q[:,1])*(q[:,2].max()+1)+q[:,2])((lambda q:q-q.min(0))(np.floor(P/lo).astype(np.int64))),return_index=True)[1]; return ix[rng.permutation(k)[:n]]
def save(name,X,N,E,rng):
    o=rng.permutation(len(X)); r=np.zeros(len(X),np.dtype([('p','<i2',3),('n','i1',3),('e','u1')])); assert abs(X).max()<1.63,abs(X).max(); r['p']=(X[o]*20000).round(); r['n']=(N[o]*127).round(); r['e']=E[o]; open(f'{H}/../public/clouds/{name}.bin','wb').write(r.tobytes()); print(name,len(X),'points,',r.nbytes//1000,'kB, from',X.min(0).round(2),'to',X.max(0).round(2),flush=True)
heat=lambda t:1+round(249*t)

def drone():
    # RadiaSight: every part of the own model, without the cage and without what stands in the file only as a pattern; mm, y up, the nose along x; here it looks away from the viewer
    rng=np.random.default_rng(8); skip={'cage','e_motor','e_prop','usbpark','w_Module USB, parked'}; parts=[]; glass=[]
    for f in('frame_f','parts_f'):
        b=open(f"{WHERE['radiasight']}/{f}.glb",'rb').read(); n=struct.unpack_from('<I',b,12)[0]; j=json.loads(b[20:20+n]); B=b[28+n:]
        def acc(i,c,t): a=j['accessors'][i]; v=j['bufferViews'][a['bufferView']]; return np.frombuffer(B,t,a['count']*(c if a['type']=='VEC3' else 1),v.get('byteOffset',0)+a.get('byteOffset',0)).reshape(-1,c)
        for q in j['nodes']:
            if q.get('name') in skip: continue
            for p in j['meshes'][q['mesh']]['primitives']:
                parts.append((acc(p['attributes']['POSITION'],3,'<f4').astype(float),acc(p['indices'],3,{5123:'<u2',5125:'<u4'}[j['accessors'][p['indices']]['componentType']]).astype(np.int64))); c=j['materials'][p['material']]['pbrMetallicRoughness'].get('baseColorFactor',[1]*4); glass.append(q.get('name')=='lidar' and c[2]>c[0]+.2)   # the blue glass dome of the LiDAR
    V=np.concatenate([v for v,_ in parts]); o=np.cumsum([0]+[len(v) for v,_ in parts]); T=np.concatenate([t+k for (_,t),k in zip(parts,o)]); V=np.stack([V[:,2],V[:,1]-21.46,-V[:,0]],1)/150*1.02+[0,.1,0]
    g=np.repeat(glass,[len(t) for _,t in parts]); X,N,E=surface([(V,T[~g],0,4000000),(V,T[g],251,150000)],rng); k,N=outside(X,N,.012); X,N,E=X[k],N[k],E[k]; i=even(X,62000,rng); save('drone',X[i],N[i],E[i],rng); print('blue',(E[i]>0).sum())

def m400():
    rng=np.random.default_rng(4); V,T=glb(WHERE['m400']); V=np.stack([-V[:,1],V[:,2],-V[:,0]],1)   # x right, y up, the nose looks at the viewer; metres
    # DJI's dual gimbal mount: a bar with two round connectors where the single one sits
    y,z,d=-.076,.212,.068; mount=[box([0,y-.005,z],[d+.03,.005,.024])]+[tube([s*d,y-.008,z],[s*d,y-.026,z],.0235) for s in(1,-1)]; top=y-.026
    det,dt=sldprt(WHERE['detector']); det=np.stack([d+(det[:,1]-.0157),top-(det[:,2]+.101),z-(det[:,0]+.0031)],1)   # on the right as we look at it, its plate to the front
    air,at=sldprt(WHERE['aire']); air=np.stack([.04-d-(air[:,1]-.0329),top-(air[:,2]+.0708),z+(air[:,0]-.004)],1)   # on the left, the antenna to the front; 4 cm towards the detector, away from the propellers
    out=[]
    for parts,n in (([(V,T,0,1500000)],38000),([(a,b,0,90000) for a,b in mount],900),([(det,dt,heat(.60),500000)],4600),([(air,at,heat(.16),900000)],4600)):
        X,N,E=surface(parts,rng); k,N=outside(X,N,.004 if len(X)>1e6 else .002); X,N,E=X[k],N[k],E[k]; i=even(X,n,rng); out.append((X[i],N[i],E[i]))
    X,N,E=(np.concatenate(q) for q in zip(*out)); save('m400',X*1.38,N,E,rng)

CAD=WHERE['minisight']
def minisight():
    # the CAD holds the payload on the underside of the same drone: moved by the fit of the two landing gears (0.4 mm), then everything that is not the drone itself is the payload
    rng=np.random.default_rng(6); V,T=glb(WHERE['m400']); V=np.stack([-V[:,1],V[:,2],-V[:,0]],1); c,ct=sldprt(CAD); c=c+[-.0795,-.3352,.1858]
    X,N,E=surface([(V,T,0,1500000)],rng); own=cKDTree(X); k,N=outside(X,N,.004); X,N,E=X[k],N[k],E[k]; i=even(X,37500,rng); out=[(X[i],N[i],E[i])]
    X,N,E=surface([(c,ct,0,2500000)],rng); k,N=outside(X,N,.002); X,N=X[k],N[k]; k=own.query(X,workers=8)[0]>.004; X,N=X[k],N[k]
    box=(abs(X[:,0])<.075)&(X[:,1]<-.105)&(X[:,2]<.03); eye=(abs(X[:,0])<.06)&(X[:,2]>.13)&(X[:,1]<-.02)
    for q,e,n in((box,heat(.30),5600),(eye,heat(.80),5000)): i=even(X[q],n,rng); out.append((X[q][i],N[q][i],np.full(len(i),e))); print(q.sum(),(X[q].min(0)*1000).round(),(X[q].max(0)*1000).round())
    X,N,E=(np.concatenate(q) for q in zip(*out)); save('minisight',X*1.38,N,E,rng)

def scan():
    # a drone survey of our own (LAS, not kept here): a round piece of 74 m, the part the survey covers without gaps, with a walled yard, houses and orchards; no coordinates are kept. Grey ground, the rest coloured by its height above it
    f=WHERE['survey']; h=open(f,'rb').read(375); off=struct.unpack('<I',h[96:100])[0]; rl=struct.unpack('<H',h[105:107])[0]; n=struct.unpack('<I',h[107:111])[0] or struct.unpack('<Q',h[247:255])[0]; rng=np.random.default_rng(7)
    a=np.array(np.memmap(f,np.uint8,'r',off,(n,rl))[::4,:12]); p=a.copy().view('<i4')*np.array(struct.unpack('<3d',h[131:155])); lo,hi=np.percentile(p[::50],1,0),np.percentile(p[::50],99,0); p-=[lo[0]+.44*(hi[0]-lo[0]),lo[1]+.39*(hi[1]-lo[1]),lo[2]]; R=37.; d=np.hypot(p[:,0],p[:,1]); p=p[d<R*(1-.16*rng.random(len(p))**3)]
    g=2.; ij=np.floor((p[:,:2]+R)/g).astype(int); G=np.full((int(2*R/g)+1,)*2,np.nan); o=np.argsort(-p[:,2]); G[ij[o,0],ij[o,1]]=p[o,2]; G=ndimage.grey_opening(np.where(np.isnan(G),np.nanmedian(G),G),13); G=ndimage.gaussian_filter(G,2); base=ndimage.map_coordinates(G,((p[:,:2]+R)/g-.5).T,order=1,mode='nearest'); up=p[:,2]-base; k=(up>-1.5)&(up<14); p,up=p[k],up[k]
    w=np.r_[1,1,.8]; i=even(p*w,60000,rng); t=cKDTree(p); q=t.query(p[i],24,workers=8)[1]; Q=p[q]-p[q].mean(1,keepdims=True); N=np.linalg.eigh(np.einsum('nki,nkj->nij',Q,Q))[1][:,:,0]; N[N[:,2]<0]*=-1
    X,u=p[i],up[i]; e=np.where(u<.45,0,1+(249*(.08+.86*np.clip(u/6.5,0,1))).round()); turn=lambda v:np.stack([v[:,0],v[:,2],-v[:,1]],1); X=turn(X)/R*1.36; X[:,1]*=1.35; save('scan',X,turn(N),e,rng); print('coloured %.2f, heights %.1f to %.1f m'%((e>0).mean(),u.min(),u.max()))

def quest3():
    rng=np.random.default_rng(3); k=1/160; out=[]
    def turn(a,b,c):   # about y, x, z
        s,o=np.sin,np.cos; return np.array([[o(a),0,s(a)],[0,1,0],[-s(a),0,o(a)]])@np.array([[1,0,0],[0,o(b),-s(b)],[0,s(b),o(b)]])@np.array([[o(c),-s(c),0],[s(c),o(c),0],[0,0,1]])
    for f,R,at,n in (('3',np.array([[1.,0,0],[0,0,1],[0,-1,0]]),[0,.30,.05],27000),('Touch_Plus_Controller_Left',turn(.25,-.35,np.pi+.22),[-.79,-.02,.28],9500),('Touch_Plus_Controller_Right',turn(-.25,-.35,np.pi-.22),[.79,-.02,.28],9500)):
        V,T=stl(SRC+f'Oculus_Meta_Quest_{f}.stl'); V=(V-(V.min(0)+V.max(0))/2)@R.T*k+at; X,N,E=surface([(V,T,0,900000)],rng); q,N=outside(X,N,.02); X,N,E=X[q],N[q],E[q]; i=even(X,n,rng); out.append((X[i],N[i],E[i]))
    save('quest3',*(np.concatenate(q) for q in zip(*out)),rng)

LON,LAT,KM,LIFT,BEND=-2.75,40.05,500.,21.,2.6     # the map: middle, kilometres per unit, heights drawn 21 times, how round the Earth looks
def place(lon,lat,h=0.):
    x=(lon-LON)*np.cos(np.radians(lat))*111.32/KM; n=(lat-LAT)*110.95/KM; return np.stack([x,h*LIFT/KM/1000-(x*x+n*n)/(2*BEND),-n],-1)
def spain():
    rng=np.random.default_rng(5); xs,ys=range(29,34),range(22,26); D=np.block([[np.asarray(Image.open(f'{SRC}terrain/t6_{x}_{y}.png').convert('RGB')).astype(float)@[256,1,1/256]-32768 for x in xs] for y in ys])
    px=lambda lon,lat:(np.stack([(np.asarray(lon)+180)/360*64-29,(1-np.arcsinh(np.tan(np.radians(lat)))/np.pi)/2*64-22],-1)*256)
    def height(lon,lat):
        q=px(lon,lat)-.5; i=np.floor(q).astype(int); f=q-i; x,y=i[...,0].clip(0,D.shape[1]-2),i[...,1].clip(0,D.shape[0]-2); fx,fy=f[...,0],f[...,1]; return (D[y,x]*(1-fx)+D[y,x+1]*fx)*(1-fy)+(D[y+1,x]*(1-fx)+D[y+1,x+1]*fx)*fy
    K=4; land=Image.new('L',(D.shape[1]*K,D.shape[0]*K)); own=land.copy(); lines=[]
    for g in json.load(open(SRC+'countries.geojson'))['features']:
        es=g['properties']['ADM0_A3']=='ESP'; c=g['geometry']['coordinates']
        for poly in (c if g['geometry']['type']=='MultiPolygon' else [c]):
            r=np.array(poly[0])[:,:2]
            if r[:,0].max()<-13 or r[:,0].min()>8 or r[:,1].max()<33 or r[:,1].min()>47: continue
            p=[tuple(t) for t in px(r[:,0].clip(-179,179),r[:,1].clip(-80,80))*K]; ImageDraw.Draw(land).polygon(p,fill=255)
            if es: ImageDraw.Draw(own).polygon(p,fill=255); lines.append(r)
    land,own=np.asarray(land)>0,np.asarray(own)>0
    def grid(km):   # a hexagonal grid, a little shaken
        a=np.arange(-11.8,6.4,km/111.32/np.cos(np.radians(LAT))); b=np.arange(34.3,45.4,km*.866/110.95); A,B=np.meshgrid(a,b); A[1::2]+=(a[1]-a[0])/2; s=km/111*.33; return (A+rng.normal(0,s,A.shape)).ravel(),(B+rng.normal(0,s*.77,B.shape)).ravel()
    def look(m,lon,lat): q=(px(lon,lat)*K).astype(int); return m[q[:,1].clip(0,m.shape[0]-1),q[:,0].clip(0,m.shape[1]-1)]
    def ground(lon,lat):
        d=.02; h=np.maximum(height(lon,lat),0); P=place(lon,lat,h); e=place(lon+d,lat,np.maximum(height(lon+d,lat),0))-place(lon-d,lat,np.maximum(height(lon-d,lat),0)); n=place(lon,lat+d,np.maximum(height(lon,lat+d),0))-place(lon,lat-d,np.maximum(height(lon,lat-d),0)); N=np.cross(e,n); return P,N/np.linalg.norm(N,axis=1)[:,None]
    out=[]; near=lambda lon,lat:np.hypot((lon-LON)*.766,(lat-LAT))<5.6
    a,b=grid(3.42); k=look(own,a,b)&near(a,b); out.append((*ground(a[k],b[k]),np.zeros(k.sum()))); print('Spain',k.sum())
    a,b=grid(10.5); k=look(land,a,b)&~look(own,a,b)&(np.hypot((a-LON)*.766,b-LAT)<5.3+rng.random(len(a))*.5); out.append((*ground(a[k],b[k]),np.zeros(k.sum()))); print('neighbours',k.sum())
    # the border and the coast as a line, the sea as a faint net of degrees
    L=[]
    for r in lines:
        d=np.diff(r,axis=0); s=np.hypot(d[:,0]*.766,d[:,1])*111; c=np.r_[0,np.cumsum(s)]
        if c[-1]<25: continue
        t=np.arange(0,c[-1],1.75); L.append(np.stack([np.interp(t,c,r[:,0]),np.interp(t,c,r[:,1])],1))
    L=np.concatenate(L); L=L[near(L[:,0],L[:,1])]; P=place(L[:,0],L[:,1],np.maximum(height(L[:,0],L[:,1]),0)+90); out.append((P,np.zeros_like(P),np.zeros(len(P)))); print('outline',len(P))
    n=[(x,y) for x in np.arange(-14,9,2) for y in np.arange(33,47,.07)]+[(x,y) for y in np.arange(33,47,2) for x in np.arange(-14,9,.09)]; n=np.array(n); k=near(n[:,0],n[:,1])&~look(land,n[:,0],n[:,1]); P=place(n[k,0],n[k,1]); out.append((P,np.zeros_like(P),np.zeros(len(P)))); print('sea',k.sum())
    save('spain',*(np.concatenate(q) for q in zip(*out)),rng)

if __name__=='__main__':
    for f in sys.argv[1:] or ['drone','m400','minisight','scan','quest3','spain']: globals()[f]()
