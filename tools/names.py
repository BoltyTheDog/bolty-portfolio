"""Makes content/names.json (project names as outlines), public/js/art.js (the portrait and the letters of the cloud) and public/clouds/drone.bin.
Needed only for a new project name or a new portrait. Places of the originals: sources/paths.json
uv run --python 3.12 --with fonttools --with numpy --with scipy --with pillow names.py"""
import json,os,re,numpy as np
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from PIL import Image,ImageDraw,ImageFont
from scipy import ndimage as nd
H=os.path.dirname(os.path.abspath(__file__)); WHERE={k:os.path.expanduser(v) for k,v in json.load(open(H+'/sources/paths.json')).items()}; FONT=WHERE['font']
IDS=['radiasight','minisight','gammadron','heatseeker','radixml','gammavision','website','terrorsim','darwin','vttc']
portrait=open(f'{H}/portrait.txt').read().rstrip('\n')

def shoulders(text,side=11,below=8):
    """The picture ends in straight cuts left, right and below. Carry the shoulders on round the arms and let them dissolve."""
    import random
    rnd=random.Random(4); ink='@%#*+=-:.'; L=[l.ljust(76) for l in text.split('\n')]; R=len(L); out=[]
    left=[-2.6,-4.6,-6.1,-7.3,-8.2,-8.9,-9.4,-9.8,-10.1,-10.3,-10.4,-10.5,-10.5,-10.5]; right=[77.2,79.2,80.8,82,82.9,83.6,84.1,84.5,84.8,85,85.1,85.2,85.2,85.2]
    soft=lambda a,b,x:(lambda t:t*t*(3-2*t))(min(1,max(0,(x-a)/(b-a))))
    for r in range(R+below):
        row=''
        for c in range(-side,76+side):
            q=r if r<R else R-1-(r-R)%3                            # below the picture its last rows go on
            x=c if 0<=c<76 else -c if c<0 else 151-c               # beside it the cloth is mirrored
            ch=L[q][x] if r>=36 or 0<=c<76 else ' '
            if r>=36:
                a,b=left[r-36],right[r-36]
                if c<a or c>b: ch=' '
                elif (c<0 or c>75) and ch==' ': ch='@' if c<0 else '+'
            if ch!=' ' and r>=35:
                # the lower and the further out, the lighter; a little chance keeps it from looking like stripes
                mid=abs((c-37.5)/48); fade=soft(37.5,R+below+.5,r+4*mid**4)
                k=ink.index(ch) if ch in ink else 4
                k+=fade*(10-k*.5)+(rnd.random()-.5)*2.6*min(1,fade*4)
                ch=ink[max(0,min(8,int(k+.5)))] if k<8.6 else ' '
            row+=ch
        out.append(row)
    return '\n'.join(out)
portrait=shoulders(portrait)

f=TTFont(FONT); gs=f.getGlyphSet(); cm=f.getBestCmap(); Q=.25; im=ImageFont.truetype(FONT,int(1000*Q)); GAP=30
def ink(ch):
    a=Image.new('L',(500,420)); ImageDraw.Draw(a).text((100,300),ch,font=im,fill=255,anchor='ls'); return np.array(a)>127
def line(t):
    """places the letters so that the smallest gap between neighbours is always the same"""
    xs=[]; right=None
    for ch in t:
        a=ink(ch); has=a.any(1); L=np.where(has,a.argmax(1),9999)-100; Rr=np.where(has,a.shape[1]-1-a[:,::-1].argmax(1),-9999)-100
        if right is None: x=-L[has].min()
        else:
            # a letter also keeps its distance from rows a little above and below
            r2=nd.maximum_filter1d(right,9); x=(r2-L)[(r2>-5000)&has]; x=(x.max() if len(x) else right.max())+GAP*Q
        xs.append(x/Q); right=np.where(has,np.maximum(Rr+x,-9999 if right is None else right-0),-9999 if right is None else right)
    return xs
def outline(lines):
    d='';rows=[line(t) for t in lines]; ext=[]
    from fontTools.pens.boundsPen import BoundsPen
    y=0
    for t,xs in zip(lines,rows):
        p=SVGPathPen(gs,ntos=lambda v:('%.1f'%v).rstrip('0').rstrip('.')); b=BoundsPen(gs)
        for ch,x in zip(t,xs):
            for q in(p,b): gs[cm[ord(ch)]].draw(TransformPen(q,(1,0,0,-1,x,y)))
        d+=p.getCommands(); ext.append(b.bounds); y+=0
    return d,ext
def name(lines):
    parts=[]; 
    one=[outline([t]) for t in lines]; widest=max(e[0][2]-e[0][0] for _,e in one); y=0; res=[]
    for (d,e),t in zip(one,lines):
        x0,y0,x1,y1=e[0]; res.append(dict(d=d,box=[round(v,1) for v in(x0,y0,x1,y1)]))
    return res
ONE=dict(minisight='MiniSight',radiasight='RadiaSight',gammadron='GammaDron',heatseeker='HeatSeeker',radixml='RadiXML',gammavision='GammaVision',website='bolty.website',terrorsim='TerrorSim',darwin='Darwin I',vttc='VTTC')
N={k:name([ONE[k]])[0] for k in IDS if ' ' not in ONE[k]}
# "Darwin I": the space is set by hand
d1,e1=outline(['Darwin']); d2,e2=outline(['I']); from fontTools.svgLib.path import parse_path
p=SVGPathPen(gs,ntos=lambda v:('%.1f'%v).rstrip('0').rstrip('.')); dx=e1[0][2]+110-e2[0][0]; gs[cm[ord('I')]].draw(TransformPen(p,(1,0,0,-1,dx,0))); N['darwin']=dict(d=d1+p.getCommands(),box=[round(v,1) for v in(e1[0][0],min(e1[0][1],e2[0][1]),dx+e2[0][2],max(e1[0][3],e2[0][3]))])
json.dump(N,open(H+'/../content/names.json','w'))     # the logo is spaced by hand: content/logo.json
open(H+'/../public/js/art.js','w').write('// made by tools/names.py\nself.PORTRAIT='+json.dumps(portrait)+';\nself.BOLTY='+json.dumps(name(['bolty.'])[0])+';\n')
z=np.load(WHERE['radiasight']); P,n,c=z['p'],z['n'],z['c']; lum=(c@[.3,.59,.11])
q=np.zeros(len(P),dtype=[('p','<i2',3),('n','i1',3),('l','u1')]); q['p']=np.round(P/1.0*32000); q['n']=np.round(n*127); q['l']=np.clip(lum*255,0,255); q=q[np.random.default_rng(1).permutation(len(q))]; q.tofile(H+'/../public/clouds/drone.bin')
