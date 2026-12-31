// One object of points for every project, all built the same way: surfaces with a size, points spread evenly over them.
// Every point: place (3 floats), normal (3 signed bytes; 0,0,0 = visible from all sides), e (0 plain, 1-250 radiation from blue to red, 251 blue glass, 252 pearl, 255 spark)
const V={add:(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub:(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],mul:(a,k)=>[a[0]*k,a[1]*k,a[2]*k],len:a=>Math.hypot(...a),unit(a){const l=Math.hypot(...a)||1;return[a[0]/l,a[1]/l,a[2]/l]},cross:(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],mix:(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]}
const TAU=Math.PI*2
let seed=7;const rnd=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296}
const heatOf=t=>1+Math.round(249*Math.max(0,Math.min(1,t)))
class Body{
  constructor(){this.parts=[];this.at=[0,0,0];this.r=[[1,0,0],[0,1,0],[0,0,1]]}
  move(p,yaw=0,pitch=0,roll=0){const c=Math.cos,s=Math.sin,[a,b,g]=[yaw,pitch,roll];this.at=p
    this.r=[[c(a)*c(g)+s(a)*s(b)*s(g),-c(a)*s(g)+s(a)*s(b)*c(g),s(a)*c(b)],[c(b)*s(g),c(b)*c(g),-s(b)],[-s(a)*c(g)+c(a)*s(b)*s(g),s(a)*s(g)+c(a)*s(b)*c(g),c(a)*c(b)]];return this}
  put(area,fn){const{at,r}=this,R=v=>[r[0][0]*v[0]+r[0][1]*v[1]+r[0][2]*v[2],r[1][0]*v[0]+r[1][1]*v[1]+r[1][2]*v[2],r[2][0]*v[0]+r[2][1]*v[1]+r[2][2]*v[2]]
    this.parts.push([area,(u,v)=>{const[p,n,e=0]=fn(u,v);return[V.add(R(p),at),n?R(n):[0,0,0],e]}]);return this}
  frame(d){const z=V.unit(d),x=V.unit(V.cross(Math.abs(z[1])>.9?[1,0,0]:[0,1,0],z));return[x,V.cross(z,x),z]}
  tube(a,b,r0,r1=r0,e=0,k=1){const d=V.sub(b,a),[x,y]=this.frame(d),L=V.len(d);return this.put(Math.PI*(r0+r1)*L*k,(u,v)=>{const w=u*TAU,n=V.add(V.mul(x,Math.cos(w)),V.mul(y,Math.sin(w)));return[V.add(V.add(a,V.mul(d,v)),V.mul(n,r0+(r1-r0)*v)),n,typeof e==='function'?e(v,u):e]})}
  disc(c,ax,R,r=0,e=0,two=0,k=1){const[x,y,z]=this.frame(ax);return this.put(Math.PI*(R*R-r*r)*k,(u,v)=>{const q=Math.sqrt(r*r+(R*R-r*r)*v),w=u*TAU;return[V.add(c,V.add(V.mul(x,q*Math.cos(w)),V.mul(y,q*Math.sin(w)))),two?null:z,typeof e==='function'?e(q/R,u):e]})}
  ball(c,r,e=0,sq=[1,1,1],pw=1,k=1){const f=q=>Math.sign(q)*Math.abs(q)**pw;return this.put(4*Math.PI*r*r*((sq[0]*sq[1]+sq[1]*sq[2]+sq[0]*sq[2])/3)*k,(u,v)=>{const y=v*2-1,s=Math.sqrt(1-y*y),w=u*TAU,p=[f(s)*f(Math.cos(w)),f(y),f(s)*f(Math.sin(w))];const n=V.unit([Math.sign(p[0])*Math.abs(p[0])**(2/pw-1)/sq[0],Math.sign(p[1])*Math.abs(p[1])**(2/pw-1)/sq[1],Math.sign(p[2])*Math.abs(p[2])**(2/pw-1)/sq[2]]);return[V.add(c,[p[0]*r*sq[0],p[1]*r*sq[1],p[2]*r*sq[2]]),n,e]})}
  ring(c,ax,R,r,e=0,a0=0,a1=1,k=1,el=1){const[x,y,z]=this.frame(ax);return this.put(TAU*R*(a1-a0)*TAU*r*k,(u,v)=>{const w=(a0+(a1-a0)*u)*TAU,q=v*TAU,o=V.add(V.mul(x,Math.cos(w)),V.mul(y,Math.sin(w)*el)),n=V.add(V.mul(o,Math.cos(q)),V.mul(z,Math.sin(q)));return[V.add(c,V.add(V.mul(o,R),V.mul(n,r))),n,typeof e==='function'?e(u):e]})}
  wire(pts,r,e=0,k=1){let L=0;const l=pts.map((p,i)=>i?(L+=V.len(V.sub(p,pts[i-1]))):0);return this.put(Math.max(.004,TAU*r*L)*k,(u,v)=>{const s=v*L;let i=1;while(i<pts.length-1&&l[i]<s)i++;const t=(s-l[i-1])/((l[i]-l[i-1])||1),d=V.sub(pts[i],pts[i-1]),[x,y]=this.frame(d),w=u*TAU,n=V.add(V.mul(x,Math.cos(w)),V.mul(y,Math.sin(w)));return[V.add(V.mix(pts[i-1],pts[i],t),V.mul(n,r)),n,typeof e==='function'?e(v):e]})}
  // n points in one array, ordered from top to bottom so that a change runs through the object like a scan
  bake(n,extra,by,same){const total=this.parts.reduce((s,p)=>s+p[0],0),list=extra?[...extra]:[],left=n-list.length;let acc=0,done=0
    for(const[area,fn]of this.parts){acc+=area;const to=Math.round(left*acc/total),o1=rnd(),o2=rnd();for(let i=0;done<to;done++,i++)list.push(fn((o1+i*.7548776662)%1,(o2+i*.5698402910)%1))}
    if(same){const l=same(list);list.length=0;for(const q of l)list.push(q)}
    // always exactly n: a browser may refuse to draw a cloud that is one point short
    for(let i=0;list.length&&list.length<n;i++)list.push(list[i]);while(list.length>n)list.pop();return pack(list,by)}
}
function pack(list,by=p=>p[1]){const n=list.length,key=list.map(l=>by(l[0])+(rnd()-.5)*.25),ix=[...key.keys()].sort((a,b)=>key[b]-key[a]),pos=new Float32Array(n*3),nor=new Int8Array(n*4);ix.forEach((j,i)=>{const[p,m,e]=list[j];pos.set(p,i*3);nor[i*4]=m[0]*127;nor[i*4+1]=m[1]*127;nor[i*4+2]=m[2]*127;new Uint8Array(nor.buffer)[i*4+3]=e||0});return{pos,nor}}

const wave=(x,z)=>.05*Math.sin(x*3.1+z*1.7)+.04*Math.sin(x*-1.9+z*4.3)+.025*Math.sin(x*7.7+z*5.1)
const sources=[[-.62,.25,.28,1],[.3,-.35,.22,.8],[.85,.4,.18,.62]]
const hot=(x,z)=>{let h=0;for(const[a,b,r,k]of sources)h=Math.max(h,k*Math.exp(-((x-a)**2+(z-b)**2)/(2*r*r)));return h}
// made up land: calm hills in layers, higher towards the back, with a river bed winding through
const dice=(i,j)=>{let h=Math.imul(i,374761393)+Math.imul(j,668265263)|0;h=Math.imul(h^h>>>13,1274126177);return((h^h>>>16)>>>0)/4294967296}
const noise=(x,z)=>{const i=Math.floor(x),j=Math.floor(z),f=x-i,g=z-j,a=f*f*f*(f*(f*6-15)+10),b=g*g*g*(g*(g*6-15)+10);return(dice(i,j)*(1-a)+dice(i+1,j)*a)*(1-b)+(dice(i,j+1)*(1-a)+dice(i+1,j+1)*a)*b}
const land=(x,z)=>{let h=0,a=1,f=1.5;for(let i=0;i<4;i++){h+=a*(noise(x*f+i*17+3.4,z*f+i*31+7.9)-.5);a*=.36;f*=2.1}
  const back=Math.max(0,.25-z)/1.3,side=Math.abs(x)/1.36,q=z-.12-.2*Math.sin(x*2.3+.9),bed=Math.exp(-((q/.085)**2));return h*(.16+.34*back+.12*side*side)+.16*back*back-.06*bed}
const slope=(x,z)=>{const d=.01;return V.unit([land(x-d,z)-land(x+d,z),2*d,land(x,z-d)-land(x,z+d)])}
// another piece of it, for a second scene: rounder, without the river
const moor=(x,z)=>{let h=0,a=1,f=1.15;for(let i=0;i<4;i++){h+=a*(noise(x*f+i*13+41.2,z*f+i*23+17.6)-.5);a*=.34;f*=2.2}return h*.42+.1*Math.max(0,-z-.1)**1.5}
const tilt=(x,z)=>{const d=.01;return V.unit([moor(x-d,z)-moor(x+d,z),2*d,moor(x,z-d)-moor(x,z+d)])}
// a place on it: a round piece that thins out at its rim, evenly filled as long as the wish (u, v) lies on it
const spot=(u=rnd(),v=rnd())=>{for(;;){const x=(u*2-1)*1.36,z=(v*2-1)*1.06;if(Math.hypot(x/1.36,z/1.06)+rnd()**3*.2<1)return[x,z];u=rnd();v=rnd()}}
// one grain for everything: no two points closer than this, whether they lie on a small drone or on the land below it. A phone has fewer points, so its grain is coarser
const grain=n=>.0083*Math.sqrt(84000/n)
const even=(list,h)=>{const at=new Map,key=(x,y,z)=>(x+512)*1048576+(y+512)*1024+z+512;return list.filter(([p])=>{const[x,y,z]=p.map(q=>Math.floor(q/h));for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(let k=-1;k<2;k++){const l=at.get(key(x+i,y+j,z+k));if(l)for(const q of l)if((q[0]-p[0])**2+(q[1]-p[1])**2+(q[2]-p[2])**2<h*h)return false}
  const c=key(x,y,z),l=at.get(c);l?l.push(p):at.set(c,[p]);return true})}
// the points of a measured cloud, put where they belong, in the common grain
const take=(D,n,m,o,k=1)=>even(D.slice(0,Math.floor(m)).map(q=>[[q[0][0]*k+o[0],q[0][1]*k+o[1],q[0][2]*k+o[2]],q[1],q[2]]),grain(n))
function sampled(draw,w,h,n,place){const c=new OffscreenCanvas(w,h),g=c.getContext('2d',{willReadFrequently:true});draw(g);const d=g.getImageData(0,0,w,h).data,on=[];for(let i=0;i<w*h;i++)if(d[i*4+3]>110)on.push(i);const list=[];for(let i=0;i<n;i++){const q=on[Math.floor((i+rnd())/n*on.length)%on.length];list.push(place((q%w+rnd())/w,(Math.floor(q/w)+rnd())/h,d[q*4]))}return list}

const SHAPES={
  // the picture of the readme, flat: every point starts inside its character (the page shows the text itself until they fly)
  portrait(n){const L=PORTRAIT.split('\n'),cw=14,ch=25.6,W=Math.max(...L.map(l=>l.length))*cw,H=Math.ceil(L.length*ch)
    return pack(sampled(g=>{g.font=`600 ${cw/.6}px "Google Sans Code", monospace`;g.textBaseline='middle';L.forEach((t,i)=>g.fillText(t,0,(i+.5)*ch))},W,H,n,(u,v)=>[[(u-.5)*2.35,(.5-v)*2.35*H/W,0],[0,0,0],0]))},
  radiasight(n,D){const b=new Body(),g=grain(n),rings=[]
    // rings on the ground: single dots at equal steps
    for(let i=0;i<13;i++){const R=.35+i*.075,m=Math.round(TAU*R/(g*2.3));for(let k=0;k<m;k++){const w=k/m*TAU,x=R*Math.cos(w),z=R*Math.sin(w);rings.push([[x,wave(x,z)*.8-.5,z],[0,0,0],i%5===4?heatOf(.15+i/22):0])}}
    return b.bake(n,[...take(D.drone,n,n*.74,[0,0,0]),...rings])},
  // the same drone with MiniSight's box on the third mount, LiDAR and antenna on the front one, over a real survey
  minisight(n,D){return new Body().bake(n,[...take(D.minisight,n,n*.3,[-.03,.3,0],.46),...take(D.scan,n,n*.7,[0,-.74,0],.95)])},
  // the Matrice 400 with the detector and the Aire on its two gimbal connectors, all three measured; the land below is made up
  gammadron(n,D){const b=new Body(),list=take(D.m400,n,n*.36,[-.03,.36,0],.6),F=.66,warm=h=>h>.05+rnd()*.13?heatOf(h):0
    b.move([0,-F,0]).put(3,(u,v)=>{const[x,z]=spot(u,v);return[[x,land(x,z),z],slope(x,z),warm(hot(x,z))]})
    // contour lines
    b.put(1.5,()=>{let x,z,y,k=0;do{[x,z]=spot();y=land(x,z)}while(Math.abs(y/.03-Math.round(y/.03))>.045&&++k<120);return[[x,y+.005,z],null,warm(hot(x,z))]})
    for(const[x,z]of sources){const y=land(x,z);b.tube([x,y-.01,z],[x,y+.08,z],.03,.03,250,5).disc([x,y+.08,z],[0,1,0],.03,0,250,0,5)}return b.bake(n,list)},
  // a small Matrice 400 over bare land; the arrow is what the locator on the third mount says: the source lies over there, where the radiation sign falls on the ground
  heatseeker(n,D){const b=new Body(),F=.66,K=.38,at=[-.5,.5,-.1],list=take(D.m400.filter(q=>!q[2]),n,n*.17,at,K),sx=.74,sz=-.1,R=.2,from=V.add(at,[0,-.125*K,-.052*K]),d=V.sub([sx,moor(sx,sz)-F,sz],from),p=k=>V.add(from,V.mul(d,k))
    const sign=(x,z)=>{const r=Math.hypot(x-sx,z-sz)/R,w=((Math.atan2(z-sz,x-sx)-Math.PI/2)/TAU*3%1+1)%1;return r<.19||r>.31&&r<1&&(w<.25||w>.75)},red=(x,z)=>sign(x,z)?250:0
    b.move([0,-F,0]).put(3,(u,v)=>{const[x,z]=spot(u,v);return[[x,moor(x,z),z],tilt(x,z),red(x,z)]})
    b.put(1.3,()=>{let x,z,y,k=0;do{[x,z]=spot();y=moor(x,z)}while((Math.abs(y/.03-Math.round(y/.03))>.045||Math.hypot(x-sx,z-sz)<R*1.12)&&++k<120);return[[x,y+.005,z],null,red(x,z)]})
    b.put(.42,(u,v)=>{let x,z;do{x=sx+(u*2-1)*R;z=sz+(v*2-1)*R;u=rnd();v=rnd()}while(!sign(x,z));return[[x,moor(x,z)+.006,z],null,250]})
    b.move([0,0,0]).tube(p(0),p(.37),.013,.013,250,7).tube(p(.37),p(.5),.04,.001,250,7).disc(p(.37),V.mul(d,-1),.04,.013,250,0,7);return b.bake(n,list,undefined,l=>[...l.filter(q=>q[2]!==250),...even(l.filter(q=>q[2]===250),grain(n))])},
  radixml(n){const b=new Body(),N=[[-.77,.5,.08,3,.72],[-.8,.02,-.12,2,.12],[-.75,-.45,.12,3,.12],[-.05,.34,.2,4,.45],[.02,-.28,-.06,4,.45],[.74,.5,-.09,2,.9],[.77,.06,.15,3,.3],[.73,-.42,0,2,.9]],E=[[0,3],[1,3],[1,4],[2,4],[3,5],[3,6],[4,6],[4,7]],hw=.235,T=.006,R=.014
    // a thin card with barely rounded corners: header in the colour of its kind, a fine edge, sockets, a few lines of text
    const inside=(x,y,h)=>{const a=Math.max(0,Math.abs(x)-hw+R),c=Math.max(0,Math.abs(y)-h+R);return a*a+c*c<=R*R},edge=h=>{const p=[];for(let q=0;q<4;q++){const cx=(q===0||q===3?1:-1)*(hw-R),cy=(q<2?1:-1)*(h-R);for(let i=0;i<=8;i++){const w=(q+i/8)*TAU/4;p.push([cx+R*Math.cos(w),cy+R*Math.sin(w)])}}p.push(p[0]);return p}
    const top=k=>.045+k*.042,row=(k,i)=>top(k)-.09-i*.077
    for(const[x,y,z,k,c]of N){const h=top(k),face=(s,y0,y1,e,m=[0,0,s])=>(u,v)=>{let p=(u*2-1)*hw,q=y0+(y1-y0)*v;while(!inside(p,q,h)){p=(rnd()*2-1)*hw;q=y0+(y1-y0)*rnd()}return[[x+p,y+q,z+s*T],m,e]}
      // the face is turned away from the light a little, so that the lines on it stand out
      b.put(4*hw*(h-.025)*1.5,face(1,-h,h-.05,0,[.42,-.6,.68])).put(2*hw*.05*4,face(1,h-.05,h,heatOf(c))).put(4*hw*h*.3,face(-1,-h,h,0)).wire(edge(h).map(p=>[x+p[0],y+p[1],z]),.0036,0,5)
      for(let i=0;i<k;i++){const v=y+row(k,i),w=.16-.035*((i+k)%3);b.wire([[x-hw+.045,v,z+T+.003],[x-hw+.045+w*1.6,v,z+T+.003]],.0052,0,6).ball([x-hw,v,z+T],.0115,0,[1,1,1],1,7).ball([x+hw,v,z+T],.0115,heatOf(c),[1,1,1],1,7)}}
    const outs={},ins={};E.forEach(([i,j])=>{const A=N[i],B=N[j],u=outs[i]=(outs[i]??-1)+1,w=ins[j]=(ins[j]??-1)+1,a=[A[0]+hw,A[1]+row(A[3],u%A[3]),A[2]+T],c=[B[0]-hw,B[1]+row(B[3],w%B[3]),B[2]+T],d=Math.max(.16,Math.abs(c[0]-a[0])*.5),p=[];for(let s=0;s<=32;s++){const t=s/32,o=1-t;p.push([o**3*a[0]+3*o*o*t*(a[0]+d)+3*o*t*t*(c[0]-d)+t**3*c[0],(o**3+3*o*o*t)*a[1]+(3*o*t*t+t**3)*c[1],(o**3+3*o*o*t)*a[2]+(3*o*t*t+t**3)*c[2]])}b.wire(p,.0032,heatOf(A[4]),5.5)});return b.bake(n,undefined,undefined,l=>even(l.reverse(),grain(n)*.75))},
  // a scanned Quest 3 with its two controllers over the heat map
  gammavision(n,D){const b=new Body(),list=take(D.quest3,n,n*.55,[0,.2,.1]);b.move([0,-.74,0])
    for(let i=0;i<9;i++)for(let j=0;j<5;j++){const x=(i-4)*.29,z=(j-2)*.29,h=Math.exp(-((x-.5)**2+(z+.1)**2)/.28)+.35*Math.exp(-((x+.8)**2+(z-.2)**2)/.1);if(h>.05){const e=heatOf(h*1.02),y=-.2+.04+h*.56;b.put(TAU*.112*(y+.2)*.8,()=>{const w=rnd()*TAU,o=[Math.cos(w),0,Math.sin(w)];return[[x+o[0]*.112,-.2+(y+.2)*rnd(),z+o[2]*.112],o,e]}).put(.06,()=>{const r=.112*Math.sqrt(rnd()),w=rnd()*TAU;return[[x+r*Math.cos(w),y,z+r*Math.sin(w)],[0,1,0],e]})}}return b.bake(n,list,undefined,l=>even(l,grain(n)))},
  website(n){const s=BOLTY,[x0,y0,x1,y1]=s.box,W=1500,k=W/(x1-x0),H=Math.ceil((y1-y0)*k),P=new Path2D(s.d),draw=(edge)=>g=>{g.setTransform(k,0,0,k,-x0*k,-y0*k);edge?(g.lineWidth=9,g.stroke(P)):g.fill(P)},S=2.3,T=.16,at=(u,v,z)=>[(u-.5)*S,(.5-v)*S*H/W,z]
    return pack([...sampled(draw(0),W,H,Math.floor(n*.42),(u,v)=>[at(u,v,T),[0,0,1],252]),...sampled(draw(0),W,H,Math.floor(n*.22),(u,v)=>[at(u,v,-T),[0,0,-1],252]),...sampled(draw(1),W,H,n-Math.floor(n*.42)-Math.floor(n*.22),(u,v)=>[at(u,v,(rnd()*2-1)*T),[0,0,0],0])])},
  // Spain as measured from above, seen from orbit; flights between real airports over real waypoints (AIP Espana), heights stretched
  terrorsim(n,D){const b=new Body(),list=take(D.spain,n,n*.60,[0,0,0]),A={LEMD:[40.472,-3.561],LEBL:[41.297,2.078],LEPA:[39.552,2.739],LEZL:[37.418,-5.893],LEBB:[43.301,-2.911],LEMG:[36.675,-4.499],LEST:[42.896,-8.415],LEAL:[38.282,-.558],LEVC:[39.489,-.482],LEIB:[38.873,1.373],RBO:[40.8539,-3.2466],BAN:[41.3236,-2.6298],MLA:[41.1296,.1653],VLA:[41.3426,1.5477],CJN:[40.372,-2.5446],CLS:[39.7072,-.9863],MJV:[39.4352,2.7583],HIJ:[38.5081,-5.0997],TLD:[39.9695,-4.3374],NVS:[40.3687,-4.2494],SIE:[41.1517,-3.6047],DGO:[42.4533,-2.8807],BLN:[38.1526,-3.6247],YES:[38.3608,-2.3528],CMA:[40.8673,-1.2981],ZMR:[41.5302,-5.6397],VTB:[39.7807,-3.464],VAB:[38.9471,-1.8593],ZAR:[41.6579,-1.0309],HUE:[42.0734,-.3188],CCS:[39.5245,-6.4347],VJF:[36.2393,-5.9755],VES:[43.5571,-6.0071],CTN:[40.2188,.0892],BGR:[41.9477,3.2089],LPA:[42.4605,-2.3269],GDA:[37.1832,-3.9909]}
    const at=([la,lo],h)=>{const x=(lo+2.75)*Math.cos(la*TAU/360)*111.32/500,z=-(la-40.05)*110.95/500;return[x,h-(x*x+z*z)/5.2,z]}
    // colour, height of the cruise, airport, waypoints, airport; the last three only pass over the country
    const F=[[.95,.17,'LEMD RBO BAN MLA VLA LEBL'],[.62,.15,'LEMD CJN CLS LEPA'],[.40,.19,'LEZL HIJ TLD NVS SIE DGO LEBB'],[.78,.21,'LEMG BLN YES CLS CTN LEBL'],[.22,.18,'LEST ZMR NVS VTB VAB LEAL'],[.52,.13,'LEVC CMA ZAR LPA LEBB'],[.10,.25,'VJF CCS ZMR VES'],[.30,.23,'GDA BLN VTB CJN ZAR HUE']]
    for(const[e,top,r]of F){const ids=r.split(' '),K=ids.map(i=>A[i]),p=[],over=!ids[0].startsWith('LE'),M=K.length-1,H=t=>over?top:top*Math.min(1,Math.sin(Math.min(1,t/.3)*Math.PI/2),Math.sin(Math.min(1,(1-t)/.36)*Math.PI/2))
      for(let i=0;i<M;i++)for(let s=0;s<16;s++){const t=s/16,P=[K[i-1]||K[i],K[i],K[i+1],K[i+2]||K[i+1]],q=[0,1].map(k=>.5*(2*P[1][k]+(P[2][k]-P[0][k])*t+(2*P[0][k]-5*P[1][k]+4*P[2][k]-P[3][k])*t*t+(3*P[1][k]-P[0][k]-3*P[2][k]+P[3][k])*t**3));p.push(at(q,.012+H((i+t)/M)))}p.push(at(K[M],.012+H(1)));b.wire(p,.0019,heatOf(e),14)
      ids.forEach((id,i)=>{const g=at(A[id],.012),h=at(A[id],.012+H(i/M));if(id.startsWith('LE'))b.ring(g,[0,1,0],.022,.0028,heatOf(e),0,1,5);else{b.ring(g,[0,1,0],.011,.0022,0,0,1,5);const m=Math.round((h[1]-g[1])/.016);for(let k=1;k<m;k++)b.wire([V.mix(g,h,k/m),V.mix(g,h,(k+.4)/m)],.0012,0,3);b.ball(h,.0085,heatOf(e),[1,1,1],1,4)}})
      // one aircraft on its way
      const k=Math.round(p.length*(.38+.3*rnd())),d=V.unit(V.sub(p[k+1],p[k])),w=V.unit(V.cross(d,[0,1,0])),o=V.add(p[k],[0,.012,0]),L=(f,s)=>V.add(o,V.add(V.mul(d,f),V.mul(w,s)));b.wire([L(-.04,0),L(.04,0)],.0045,0,14).wire([L(-.016,-.044),L(.011,0),L(-.016,.044)],.003,0,14).wire([L(-.047,-.016),L(-.036,0),L(-.047,.016)],.0026,0,14)}
    return b.bake(n,list,p=>-p[2])},
  ground(n){const b=new Body();b.put(1,(u,v)=>{const r=.25+3.6*Math.floor(v*44)/44,a=u*TAU,x=r*Math.cos(a),z=r*Math.sin(a);return[[x,-.95+wave(x,z)*2.2,z],null,0]});return b.bake(n)}
}
