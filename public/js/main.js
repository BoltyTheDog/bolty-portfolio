// The page: scrolling only says where to go, a spring takes the picture there. That keeps every movement even, however coarse the wheel is.
// one stop each, the two oldest projects share the last one and have no points
const solo=P.slice(0,-2),OLD=solo.length+1,END=OLD+1,stops=[...solo,P.at(-2)].map(p=>$('#'+p.id)),cards=[[$('.intro')],...stops.map(e=>$$('.card',e))],vids=[[],...stops.map(e=>$$('video',e))],pics=[[],...stops.map(e=>$$('[data-clip]',e))],marks=$$('#idx .pr a'),mine=$$('#idx .me a'),parts=['work','skills','education'].map(i=>$('#'+i))
const order=['portrait',...solo.map(p=>p.id),'ground','ground']
const cv=$('#gl'),gl=cv.getContext('webgl2',{antialias:false,alpha:true,premultipliedAlpha:true,powerPreference:innerWidth<900?'default':'high-performance'}),phone=innerWidth<900,thrifty=!!navigator.connection?.saveData,N=phone?34000:84000
const VS=`#version 300 es
precision highp float;in vec3 a,b;in vec4 na,nb;in float ea,eb;uniform float m,t,asp,size,N,wild;uniform vec2 rot,off,ptr;uniform float zoom,light,dim,text,born;out vec3 col;out float al;
vec3 ramp(float x){return clamp(vec3(smoothstep(.45,.72,x)-.12*smoothstep(.9,1.,x),smoothstep(.02,.4,x)-smoothstep(.72,1.,x)*.85,1.-smoothstep(.3,.55,x)),0.,1.);}
// the same scale for white paper: clear colours that are never darkened, dark dots on white look like dirt
vec3 day(float x){vec3 c=mix(vec3(.20,.36,.96),vec3(.05,.66,.86),smoothstep(0.,.3,x));c=mix(c,vec3(.16,.75,.47),smoothstep(.25,.5,x));c=mix(c,vec3(1.,.70,.10),smoothstep(.48,.72,x));return mix(c,vec3(.95,.22,.24),smoothstep(.72,.97,x));}
vec3 h3(float n){return fract(sin(n*vec3(12.9898,78.233,37.719))*43758.5453);}
void main(){float id=float(gl_VertexID),q=id/N;vec3 r=h3(id+1.);float k=clamp(m*1.75-q*.6-r.x*.15,0.,1.);k=k*k*(3.-2.*k);float fly=max(sin(k*3.14159),smoothstep(0.,1.,clamp(born*1.6-q*.5-r.y*.1,0.,1.)));
 vec3 p=mix(a,b,k),n=mix(na.xyz,nb.xyz,k);float e=k<.5?ea*255.:eb*255.;
 vec3 s=vec3(sin(p.y*3.1+t*.7+r.x*6.),cos(p.z*2.7+t*.6+r.y*6.),sin(p.x*3.3-t*.8+r.z*6.));p+=fly*(s*.42*wild+(r-.5)*.75*wild+vec3(sin(q*9.),.15,cos(q*9.))*.35*wild);
 float spark=step(253.,e)*(1.-fly);if(spark>.5){float f=floor(t*16.);p+=(h3(floor(p.y*9.)+f*7.3)-.5)*.055;}
 float cy=cos(rot.x),sy=sin(rot.x),cx=cos(rot.y),sx=sin(rot.y);mat3 R=mat3(1,0,0,0,cx,sx,0,-sx,cx)*mat3(cy,0,-sy,0,1,0,sy,0,cy);p=R*p;vec3 nn=R*n;
 float z=5.2-p.z*zoom,F=3.1;vec2 c=vec2(p.x/asp,p.y)*zoom*F/z+off;
 vec2 d=(c-ptr)*vec2(asp,1.);float L=length(d);c+=d/max(L,.001)/vec2(asp,1.)*.035*exp(-L*L*38.);
 float solid=step(.3,length(n)),face=dot(normalize(nn+1e-4),normalize(vec3(-p.xy*.18,1.)));float lit=solid>.5?.2+.8*pow(max(dot(normalize(nn+1e-4),normalize(vec3(-.45,.75,.65))),0.),.8)+.12*pow(1.-abs(face),2.):.62+.38*r.x;
 // a scan runs through the object every few seconds
 float w=fract(t*.13)*4.6-1.6,band=exp(-pow((p.y*.8+p.x*.35-w+1.)*9.,2.));
 float show=solid>.5&&face<-.02?fly:1.;if(dim>.985)show=0.;if(text>.5&&k<.0015)show=0.;float depth=clamp((p.z+1.3)/2.6,0.,1.);lit*=mix(.72,1.,depth);
 vec3 ink=mix(vec3(.93,.95,.94),vec3(.05,.06,.075),light),bg=mix(vec3(.027,.031,.039),vec3(.953,.953,.941),light);
 float f=p.x*.35+p.y*.2+nn.x*.3+t*.05;vec3 base=light>.5?mix(vec3(.36,.43,.60),vec3(.70,.77,.90),clamp(lit,0.,1.)):mix(bg,ink,clamp(.34+.72*lit,0.,1.));vec3 pearl=light>.5?vec3(.62,.46,.84)+vec3(.34,.16,.14)*cos(6.283*(vec3(0.,.45,.2)+f)):.62+.38*cos(6.283*(vec3(0.,.33,.62)+f));float op=step(250.5,e)*(1.-step(253.,e));
 col=e>.5&&spark<.5?(light>.5?day(e/250.)*mix(.86,1.03,lit):mix(ramp(e/250.),ink,.2)*mix(.86,1.08,lit)):base;
 // glass: blue where it faces the viewer, cyan towards its outline, with a slight shimmer
 vec3 sheen=pearl;if(op>.5&&e<251.5){float g=smoothstep(.3,.85,1.-abs(face)+.08*cos(6.283*f*1.5));sheen=light>.5?mix(vec3(.13,.36,.98),vec3(.05,.76,.90),g):mix(vec3(.12,.38,1.),vec3(.25,.95,1.),g);}
 if(op>.5)col=light>.5?sheen*mix(.78,1.05,lit):sheen*1.05*mix(.8,1.12,lit);if(spark>.5)col=light>.5?vec3(.30,.12,.85):vec3(.80,.78,1.);
 col=mix(col,light>.5?pearl:pearl*1.15,band*(light>.5?.7:.85));col=mix(col,bg,dim);al=show;
 gl_Position=vec4(c*z,(z-2.)/8.*z,z);gl_PointSize=show<.05?0.:size*zoom*(1.+band*.7-spark*.35+fly*.5)*(.8+.4*r.y)*5.2/z;if(show<.05)gl_Position=vec4(9.,9.,9.,1.);}`
const FS=`#version 300 es
precision mediump float;in vec3 col;in float al;out vec4 o;void main(){vec2 p=gl_PointCoord*2.-1.;if(dot(p,p)>1.)discard;o=vec4(col,1.);}`
const mixn=(a,b,k)=>a+(b-a)*k,sm=(a,b,x)=>{x=Math.max(0,Math.min(1,(x-a)/(b-a)));return x*x*(3-2*x)}

// ---- the points, made by a worker so that the page never stands still
const buf={};let u,A,w=null,asked=''
if(gl){
  const sh=(t,s)=>{const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(x));return x},pr=gl.createProgram()
  gl.attachShader(pr,sh(gl.VERTEX_SHADER,VS));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pr));gl.useProgram(pr)
  u=Object.fromEntries('m t asp size N wild rot off ptr zoom light dim text born'.split(' ').map(n=>[n,gl.getUniformLocation(pr,n)]));A=Object.fromEntries(['a','b','na','nb','ea','eb'].map(n=>[n,gl.getAttribLocation(pr,n)]))
  gl.enable(gl.DEPTH_TEST);gl.clearColor(0,0,0,0)
  w=new Worker('/js/worker.js');w.onmessage=({data:{k,pos,nor}})=>{const p=gl.createBuffer(),n=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,p);gl.bufferData(gl.ARRAY_BUFFER,pos,gl.STATIC_DRAW);gl.bindBuffer(gl.ARRAY_BUFFER,n);gl.bufferData(gl.ARRAY_BUFFER,nor,gl.STATIC_DRAW);buf[k]={p,n,c:pos.length/3,s:k===order[act]&&act>0?0:1};room[k]=reach(k,pos)}
  w.postMessage({N,order:[...new Set(phone||thrifty?order.slice(0,3):order)]})
}
const bind=(s,p,n,e)=>{gl.bindBuffer(gl.ARRAY_BUFFER,s.p);gl.enableVertexAttribArray(A[p]);gl.vertexAttribPointer(A[p],3,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ARRAY_BUFFER,s.n);gl.enableVertexAttribArray(A[n]);gl.vertexAttribPointer(A[n],3,gl.BYTE,true,4,0);gl.enableVertexAttribArray(A[e]);gl.vertexAttribPointer(A[e],1,gl.UNSIGNED_BYTE,true,4,3)}

// ---- phones: the object stands in the space between the header and its card, whatever the screen leaves of it
// how far an object reaches up and down at zoom 1, seen the way it is shown and swaying; the outermost few points do not count
const room={},reach=(k,pos)=>{const cx=Math.cos(pitch[k]??.12),sx=Math.sin(pitch[k]??.12),l=[];for(let i=0;i<pos.length;i+=93)for(const s of[-.3,0,.3]){const w=(yaw[k]||0)+s,x=pos[i],y=pos[i+1],z=pos[i+2],d=x*-Math.sin(w)+z*Math.cos(w);l.push((y*cx-d*sx)*3.1/(5.2-(y*sx+d*cx)*.5))}l.sort((a,b)=>a-b);return[l[l.length*.004|0],l[l.length*.996|0]]}
let small=false,wide=false,fitW=0,fitH=0,free=[];const TOP=60
const fit=()=>{const el=$('#face');small=W<=900;wide=small&&W>=H*1.2;if(!small){if(fitW){el.style.removeProperty('--w');el.style.removeProperty('top');cards.flat().forEach(e=>e.style.removeProperty('--f'))}fitW=0;return}
  // the smallest height seen so far sets the sizes, so that nothing grows and shrinks with the browser's bar; it only moves
  const anew=W!==fitW||H<fitH;if(anew){fitW=W;fitH=H}
  free=cards.slice(0,OLD+1).map((c,j)=>{const e=c.at(-1);if(anew&&(wide||j<OLD))for(let f=1;f>.4;f-=.05){c.forEach(q=>q.style.setProperty('--f',f.toFixed(2)));if(wide?Math.max(...c.map(q=>q.offsetHeight))<=H-(j?104:68):f<.6||e.offsetTop>=TOP+H*(j?.27:.33))break}return wide?H-TOP-56:e.offsetTop-TOP-(j?14:16)})
  const h=Math.max(40,free[0]);el.style.setProperty('--w',Math.min(W*(wide?.35:.56),Math.max(40,h-(H-fitH))/1.2032)+'px');el.style.top=TOP+h/2+'px'}

// ---- sizes, read once and again only when the window changes
const end=$('#end');let maskY=-1,endY,W,H,at,tops,face0,res=Math.min(devicePixelRatio||1,1.5)
const place=()=>{W=innerWidth;H=innerHeight;fit();at=$$('.stop').map(e=>e.getBoundingClientRect().top+scrollY);at.push(at.at(-1)+H*.95);endY=end.getBoundingClientRect().top+scrollY;const r=$('#face').getBoundingClientRect();face0={zo:r.width/(2.35*3.1/5.2*H/2),ox:(r.left+r.width/2)/W*2-1,oy:1-(r.top+r.height/2)/H*2};tops=parts.map(e=>e.getBoundingClientRect().top+scrollY);FACE.place();end.style.setProperty('--h',H+'px');maskY=-1;size()}
const size=()=>{cv.width=Math.round(W*res);cv.height=Math.round(H*res);gl?.viewport(0,0,cv.width,cv.height)}
document.fonts.ready.then(place);place();new ResizeObserver(()=>{if(innerWidth!==W||innerHeight!==H||Math.abs(end.getBoundingClientRect().top+scrollY-endY)>1)place()}).observe(document.body);addEventListener('resize',place)

// ---- where the scroll wants to go: a flat step at every stop, a quick change between two; at rest always exactly one stop
let moved=-1e9,seen=-1;const want=now=>{const s=scrollY;if(s!==seen){seen=s;moved=now}let j=0;while(j<END&&at[j+1]<=s)j++;if(j>=END)return END;const f=(s-at[j])/(at[j+1]-at[j]),g=sm(.28,.72,f);return now-moved>170?j+Math.round(g):j+g}
let v=null,vel=0,jump=null
const travel=(goal,dt)=>{if(v===null||calm){v=goal;vel=0;return}
  if(jump){jump.t=Math.min(1,jump.t+dt/1.25);if(jump.t>=1){v=jump.b;vel=0;jump=null}return}
  const near=Math.round(v);if(Math.abs(goal-v)>1.7&&Math.abs(v-near)<.12){jump={a:near,b:Math.round(goal),t:0};return}
  const w=2/.40,x=w*dt,e=1/(1+x+.48*x*x+.235*x*x*x),c=v-goal,q=(vel+w*c)*dt;vel=(vel-w*q)*e;v=goal+(c+q)*e;if(Math.abs(v-goal)<.0004&&Math.abs(vel)<.002){v=goal;vel=0}}

const yaw={portrait:0,radiasight:.7-Math.PI,minisight:-.8,gammadron:.3,heatseeker:-.25,radixml:.25,gammavision:-.34,website:.3,terrorsim:-.12,ground:0},pitch={portrait:0,minisight:.34,heatseeker:.44,gammadron:.33,radiasight:.3,gammavision:.2,terrorsim:.98,ground:.16},fine={portrait:.62}
// one size of dot for every scene; the portrait has its own because it takes over from text
const DOT=1;let blank=false,dockN=-9,dockQ=-9,mx=0,my=0,px=9,py=9,sx=0,sy=0,last=performance.now(),slow=0;const t0=last,shown=cards.map(()=>-1);let act=-9,mode='',own=-9,lit=light.matches?1:0
addEventListener('pointermove',e=>{if(e.pointerType==='touch')return;mx=e.clientX/innerWidth*2-1;my=e.clientY/innerHeight*2-1;px=mx;py=-my},{passive:true})
// pictures come when a stop is two away, a clip when it is next (or, to save data, only when it is there); phones get the small one
let ready=false;const pic=j=>{for(const e of pics[j]||[])if(!e.dataset.on){e.dataset.on=1;e[e.tagName==='IMG'?'src':'poster']=`/projects/${e.dataset.clip}.webp`}},film=j=>{pic(j);for(const d of vids[j]||[])if(!d.src){d.preload='auto';d.src=`/projects/${d.dataset.clip}${phone||thrifty?'.s':''}.mp4`}}
const near=n=>{if(n>0)film(n);if(!ready)return;for(const j of[n+1,n+2,n-1])pic(j);if(!thrifty)film(n+1)}
const settle=()=>setTimeout(()=>{ready=true;near(Math.max(0,act))},300);document.readyState==='complete'?settle():addEventListener('load',settle)
const setCard=(j,g)=>{const o=1-sm(.12,.36,Math.abs(g)),key=o<.01?0:Math.round(g*2000)+9000;if(shown[j]===key)return;const was=shown[j];shown[j]=key
  for(const e of cards[j]){if(!key){e.style.visibility='hidden'}else{if(was<=0)e.style.visibility='visible';e.style.opacity=o.toFixed(3);e.style.transform=`translate3d(0,${(-g*H*.16).toFixed(1)}px,0)`}}
  if(key&&was<=0)film(j);if(!calm)for(const d of vids[j]){if(key&&was<=0)d.play().catch(()=>{});else if(!key&&was>0)d.pause()}}
const frame=now=>{requestAnimationFrame(frame);const dt=Math.min(.05,(now-last)/1000);
  // a slow graphics card gets fewer pixels, never fewer frames
  slow=slow*.96+(now-last>24?1:0)*.04;if(slow>.45&&res>.76&&now-t0>4000){res=Math.max(.75,res*.75);slow=0;size()}last=now
  const t=(now-t0)/1000,goal=want(now);travel(goal,dt)
  // from a to b, m of the way
  let a,b,m;if(jump){const q=sm(0,1,jump.t);[a,b,m]=jump.a<jump.b?[jump.a,jump.b,q]:[jump.b,jump.a,1-q]}else{a=Math.min(END-1,Math.max(0,Math.floor(v)));b=a+1;m=v-a}
  for(let j=0;j<cards.length;j++)setCard(j,j===a?m:j===b?m-1:9)
  const n=Math.round(goal),md=goal<.5?'home':goal>END-.5?'ended':'';if(n!==act){act=n;marks.forEach((e,j)=>Math.min(j+1,OLD)===n?e.setAttribute('aria-current','true'):e.removeAttribute('aria-current'));near(n);w?.postMessage({next:[n,n+1,n+2,n-1].map(j=>order[j]).filter(Boolean)})}if(md!==mode){mode=md;document.body.className=md}
  if(scrollY>endY-H&&scrollY!==maskY){maskY=scrollY;end.style.setProperty('--y',maskY-endY+'px')}
  let q=md==='home'?0:-1;if(md==='ended'){q=1;tops.forEach((y,i)=>{if(scrollY>y-H*.45)q=i+1});if(scrollY+H>document.documentElement.scrollHeight-4)q=3}if(q!==own){own=q;mine.forEach((e,j)=>j===q?e.setAttribute('aria-current','true'):e.removeAttribute('aria-current'))}
  if(n!==dockN||q!==dockQ){const e=q>=0?mine[q]:marks[n-1],d=$('#idx');if(e&&d.scrollWidth>d.clientWidth)d.scrollTo({left:e.offsetLeft-W/2+e.offsetWidth/2,behavior:'smooth'})}dockN=n;dockQ=q
  lit+=((light.matches?1:0)-lit)*Math.min(1,dt*9)
  const fly=sm(.03,.97,m);FACE.leave(a===0?fly:1)
  if(!gl)return
  // the portrait at rest is text alone: the canvas stays empty and costs nothing
  if(a===0&&fly===0){if(!blank){blank=true;gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT)}return}blank=false
  // a cloud that is still on its way: ask for it first, show nothing in its place, and let it gather once it is there
  const need=order[n];if(!buf[need]&&asked!==need)w.postMessage({next:[asked=need]})
  const ra=buf[order[a]]?buf[order[a]].s=Math.min(1,buf[order[a]].s+dt/1.2):0,rb=buf[order[b]]?order[b]===order[a]?ra:buf[order[b]].s=Math.min(1,buf[order[b]].s+dt/1.2):0
  const A0=buf[order[a]]?order[a]:order[b],B0=buf[order[b]]?order[b]:order[a];if(!buf[A0]||!buf[B0]){gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);return}
  const there=mixn(ra,rb,fly);bind(buf[A0],'a','na','ea');bind(buf[B0],'b','nb','eb');sx+=(mx-sx)*Math.min(1,dt*4);sy+=(my-sy)*Math.min(1,dt*4)
  const box=j=>{const r=room[order[j]]||[-.6,.6],h=Math.max(40,free[j]),z=Math.min(wide?.98:Math.min(.62,W/H*1.05)*.94,Math.max(40,h-(H-fitH))/H*1.8/(r[1]-r[0]));return[z,1-(TOP+h/2)/H*2-z*(r[0]+r[1])/2]},ox=j=>j===0?face0.ox:j>=OLD||small&&!wide?0:(j-1)%2?-.54:.54,oy=j=>j===0?face0.oy:j>=OLD?-.62:small?box(j)[1]:0,zo=j=>j===0?face0.zo:j>=OLD?1.5:small?box(j)[0]:Math.min(.98,W/H*.62)
  const gone=j=>j===OLD?1:j===END?.68:0,sway=calm?0:Math.sin(t*.32)*.3,yw=j=>j===0?0:order[j]==='ground'?t*.03:(yaw[order[j]]||0)+sway,turn=a===0?fly:1
  gl.uniform1f(u.text,a===0?1:0);gl.uniform1f(u.dim,1-(1-mixn(gone(a),gone(b),fly))*sm(0,.55,there));gl.uniform1f(u.born,1-there);gl.uniform1f(u.m,fly);gl.uniform1f(u.t,calm?3:t);gl.uniform1f(u.asp,W/H);gl.uniform1f(u.N,N);gl.uniform1f(u.wild,calm?0:1)
  gl.uniform2f(u.rot,mixn(yw(a),yw(b),fly)+sx*.45*turn,mixn(pitch[order[a]]??.12,pitch[order[b]]??.12,fly)+sy*.22*turn);gl.uniform2f(u.off,mixn(ox(a),ox(b),fly),mixn(oy(a),oy(b),fly));gl.uniform2f(u.ptr,px,py);gl.uniform1f(u.zoom,mixn(zo(a),zo(b),fly));gl.uniform1f(u.light,lit)
  gl.uniform1f(u.size,cv.height/900*(small?3.6:2.75)*mixn(fine[A0]||DOT,fine[B0]||DOT,fly));gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);gl.drawArrays(gl.POINTS,0,Math.min(buf[A0].c,buf[B0].c))}
requestAnimationFrame(frame)
// inside the last part the links glide, everywhere else the points make the way
$$('#idx a,.hint').forEach(a=>a.addEventListener('click',e=>{const t=$(a.getAttribute('href'));e.preventDefault();t.scrollIntoView({behavior:mode==='ended'&&parts.includes(t)&&!calm?'smooth':'instant'})}))

// ---- one gesture is one stop, for fingers, trackpad, wheel and keys alike
// fingers: one swipe is one stop, however hard it is. The page follows the finger, but never past the neighbour, and there is no momentum to carry it on
// the last part is long and scrolls as usual; its own momentum ends at its top, from there the next swipe leads back to the projects
{const root=document.documentElement,foot=()=>Math.max(at[OLD]+H*.72,tops[0]-120),spot=j=>j>=END?foot():at[j],go=y=>scrollTo({top:y,behavior:'instant'});let s=null,low=false,free=0
  const unlock=()=>{clearTimeout(free);root.style.overflow=''}
  addEventListener('touchstart',e=>{unlock();const y=scrollY,t=e.touches[0];if(e.touches.length>1||e.target.closest?.('#idx')||visualViewport?.scale>1.01){if(s?.on)go(spot(s.j));s=null;low=false;return}
    low=y>=foot()-2;let j=END;if(!low){j=0;for(let i=1;i<=END;i++)if(Math.abs(spot(i)-y)<Math.abs(spot(j)-y))j=i}
    s={j,x:t.clientX,y:t.clientY,on:false,top:y<=foot()+2,d:0,v:0,t:e.timeStamp}},{passive:true})
  addEventListener('touchmove',e=>{if(!s)return;const t=e.touches[0],d=s.y-t.clientY
    if(!s.on){if(!d&&t.clientX===s.x)return
      // left to the browser: reading the last part, and pulling the page down at the very top
      if(s.j===END&&(d>=0||!s.top)||s.j===0&&d<0||!e.cancelable){s=null;return}s.on=true;low=false}
    if(e.cancelable)e.preventDefault();const dt=e.timeStamp-s.t;if(dt>0){s.v=s.v*.4+(d-s.d)/dt*.6;s.t=e.timeStamp;s.d=d}
    go(Math.max(spot(Math.max(0,s.j-1)),Math.min(spot(Math.min(END,s.j+1)),spot(s.j)+d)))},{passive:false})
  const lift=e=>{if(!s?.on){s=null;return}const v=e.timeStamp-s.t>90?0:s.v,side=Math.sign(s.d),back=v*side<-.25,far=Math.abs(s.d)>H*.16||Math.abs(s.d)>18&&v*side>.2;go(spot(e.type==='touchend'&&far&&!back?Math.max(0,Math.min(END,s.j+side)):s.j));s=null}
  addEventListener('touchend',lift);addEventListener('touchcancel',lift);addEventListener('click',()=>{low=false},true)
  addEventListener('scroll',()=>{if(low&&scrollY<foot()-2){root.style.overflow='hidden';go(foot());clearTimeout(free);free=setTimeout(unlock,150)}},{passive:true})
  // wheel and trackpad: the first push goes one stop on, all that follows belongs to the same push (a trackpad runs on for a second or more) until it pauses, turns round or clearly picks up speed again
  const here=()=>{const y=scrollY;if(y>=foot()-2)return END;let j=0;for(let i=1;i<=END;i++)if(Math.abs(spot(i)-y)<Math.abs(spot(j)-y))j=i;return j}
  let last=-1e9,since=-1e9,sum=0,dir=0,level=0,used=false,reads=false
  const step=d=>go(spot(Math.max(0,Math.min(END,here()+d))))
  addEventListener('wheel',e=>{if(e.ctrlKey||visualViewport?.scale>1.01||Math.abs(e.deltaX)>Math.abs(e.deltaY)||!e.deltaY)return
    const d=e.deltaY*(e.deltaMode===1?33:e.deltaMode===2?H:1),n=Math.abs(d),s=Math.sign(d),t=e.timeStamp
    if(t-last>180||s!==dir||used&&t-since>350&&n>level*1.7+12){used=reads=false;sum=0;level=n;since=t}
    last=t;dir=s;level=Math.max(n,level*.86)
    // the last part is read like any page; upwards it ends at its top
    if(!used&&here()===END&&(s>0||scrollY>foot()+2)){reads=true;if(s<0&&scrollY+d<foot()){if(e.cancelable)e.preventDefault();go(foot());used=true}return}
    if(e.cancelable)e.preventDefault();if(used)return;sum+=n;if(sum>=16){used=true;since=t;step(s)}},{passive:false})
  addEventListener('scroll',()=>{if(reads&&dir<0&&scrollY<foot()-1){used=true;reads=false;go(foot())}},{passive:true})
  addEventListener('keydown',e=>{const s=e.key==='ArrowDown'||e.key==='PageDown'||e.key===' '&&!e.shiftKey?1:e.key==='ArrowUp'||e.key==='PageUp'||e.key===' '?-1:0
    if(!s||e.ctrlKey||e.altKey||e.metaKey||e.key===' '&&e.target.closest?.('a,button'))return;const j=here();if(j===END&&(s>0||scrollY>foot()+2))return;e.preventDefault();if(!e.repeat)step(s)})}
