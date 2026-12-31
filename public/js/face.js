// The portrait of the readme as plain text, printed on a thin gas: the pointer shoves it ahead, and it curls back around both sides of the way as a pair of vortices.
// The gas reaches further than the picture (MX, MY characters on every side) so that nothing is cut off, but only a pointer over the bust itself moves it.
// It only moves the ink that is there and adds none. Once the pointer rests everything drifts back into place.
const FACE=(()=>{
  const el=$('#face'),ink_=document.createElement('span'),MX=14,MY=7,L=PORTRAIT.split('\n'),PC=Math.max(...L.map(l=>l.length)),PR=L.length,C_=PC+2*MX,R_=PR+2*MY,n=C_*R_,INK='@%#*+=-:.',src=' '.repeat(MY*C_)+L.map(l=>(' '.repeat(MX)+l).padEnd(C_)).join('')+' '.repeat(MY*C_)
  let u=new Float32Array(n),v=new Float32Array(n),X=new Float32Array(n),Y=new Float32Array(n),u2=new Float32Array(n),v2=new Float32Array(n),X2=new Float32Array(n),Y2=new Float32Array(n)
  const heat=new Float32Array(n),ink=Float32Array.from(src,c=>c===' '?0:9-INK.indexOf(c)),p=new Float32Array(n),div=new Float32Array(n),curl=new Float32Array(n),turn=new Float32Array(n),gone=new Float32Array(n)
  // the moment each character flies off, the same as for the points that start inside it (see the shader)
  const total=[...src].filter(c=>c!==' ').length;let sum=0;for(let r=0;r<R_;r++){const k=[...src.slice(r*C_,r*C_+C_)].filter(c=>c!==' ').length;sum+=k;for(let c=0;c<C_;c++)gone[r*C_+c]=((sum-k/2)/total*.6+Math.random()*.15)/1.75+.004}
  if(!calm)for(let r=0;r<R_;r++)for(let c=0;c<C_;c++)heat[r*C_+c]=.5+1.6*c/C_+.9*Math.random()
  let box,m=0,drawn=-1,running=false,last=0,from=null,to=null,seen=0,idle=0,tick=0,any=0;const TALL=1.0972/.6,THICK=3
  // the bust: in every line from its first to its last character
  const span=Array.from({length:R_},(_,r)=>{const l=src.slice(r*C_,r*C_+C_);return[l.search(/\S/),l.trimEnd().length-1]}),over=(x,y)=>{const q=span[Math.round(y)];return!!q&&q[0]>=0&&x>=q[0]-.5&&x<=q[1]+.5}
  // towards the rim the gas comes to rest
  const rim=Float32Array.from({length:n},(_,k)=>{const c=k%C_,r=k/C_|0,d=Math.min(1,Math.min(c,C_-1-c)/8,Math.min(r,R_-1-r)/5);return d*(2-d)})
  const read=(a,x,y)=>{x=x<0?0:x>C_-1.001?C_-1.001:x;y=y<0?0:y>R_-1.001?R_-1.001:y;const i=x|0,j=y|0,f=x-i,g=y-j,k=j*C_+i;return(a[k]*(1-f)+a[k+1]*f)*(1-g)+(a[k+C_]*(1-f)+a[k+C_+1]*f)*g}
  // u, v: speed of the gas in characters a second. X, Y: how far the ink now at a character has been carried from its place
  const stirred=new Uint8Array(R_),W=1/TALL/TALL
  function flow(dt){let any=0,hit=false
    if(from&&(from[0]!==to[0]||from[1]!==to[1])){
      const[x,y]=from,dx=to[0]-x,dy=to[1]-y,len=dx*dx+dy*dy*TALL*TALL,fast=Math.sqrt(len)/dt,k=Math.min(1,130/fast)/dt,U=dx*k,V=dy*k,B=7,b=B/TALL
      for(let r=Math.max(0,Math.ceil(Math.min(y,to[1])-b));r<Math.min(R_,Math.max(y,to[1])+b);r++)for(let c=Math.max(0,Math.ceil(Math.min(x,to[0])-B));c<Math.min(C_,Math.max(x,to[0])+B);c++){
        const q=Math.max(0,Math.min(1,((c-x)*dx+(r-y)*dy*TALL*TALL)/len)),d=Math.hypot(c-x-q*dx,(r-y-q*dy)*TALL)/B;if(d>=1||!over(x+q*dx,y+q*dy))continue;hit=true
        const i=r*C_+c,s=(1-d*d)**2;u[i]+=(U-u[i])*s*.85;v[i]+=(V-v[i])*s*.85}}
    idle=hit?0:idle+dt;from=to
    const a=THICK*dt,va=1/(1+a*(2+2*W)),E=C_-1,F=R_-1,hT=.5*TALL,hR=.5/TALL
    // viscosity: moving gas takes its neighbours along, so that the swirls stay round
    u2.set(u);v2.set(v);for(let i=0;i<2;i++)for(let r=1;r<F;r++)for(let k=r*C_+1,e=r*C_+E;k<e;k++){u[k]=(u2[k]+a*(u[k-1]+u[k+1]+(u[k-C_]+u[k+C_])*W))*va;v[k]=(v2[k]+a*(v[k-1]+v[k+1]+(v[k-C_]+v[k+C_])*W))*va}
    // so few characters blur every swirl: push along its rim, so that it keeps turning
    for(let r=1;r<F;r++)for(let k=r*C_+1,e=r*C_+E;k<e;k++){const q=(v[k+1]-v[k-1])*hT-(u[k+C_]-u[k-C_])*hR;curl[k]=q;turn[k]=q<0?-q:q}
    for(let r=2;r<F-1;r++)for(let k=r*C_+2,e=r*C_+E-1;k<e;k++){if(turn[k]<.02)continue;const g=turn[k+1]-turn[k-1],h=(turn[k+C_]-turn[k-C_])/TALL,q=11*dt*curl[k]/(Math.sqrt(g*g+h*h)+.5),x=u[k]+h*q,y=v[k]-g*q/TALL;u[k]=x>160?160:x<-160?-160:x;v[k]=y>87?87:y<-87?-87:y}
    // no gas is made or lost: what is pushed ahead has to come back around the sides, and that is the pair of vortices. The last pressure is a good first guess, and every step overshoots a little (1.7) to get there sooner.
    // A row is taller than a character is wide, so it counts for less
    for(let r=1;r<F;r++)for(let k=r*C_+1,e=r*C_+E;k<e;k++)div[k]=(u[k+1]-u[k-1]+v[k+C_]-v[k-C_])*.5
    const O=1.7/(2+2*W);for(let i=0;i<14;i++)for(let r=1;r<F;r++){let k=r*C_+1,l=p[k-1];for(const e=r*C_+E;k<e;k++)p[k]=l=p[k]*-.7+(l+p[k+1]+(p[k-C_]+p[k+C_])*W-div[k])*O}
    for(let r=1;r<F;r++)for(let k=r*C_+1,e=r*C_+E;k<e;k++){u[k]-=(p[k+1]-p[k-1])*.5;v[k]-=(p[k+C_]-p[k-C_])*.5*W}
    // the gas carries itself and the ink. The ink drifts along first and is drawn home gently, a little more the longer the pointer rests
    const rest=Math.min(1,(idle/.8)**2),slow=Math.exp(-dt*(.4+1.6*rest)),back=Math.exp(-dt*(.6+4.4*rest)),xm=C_-1.001,ym=R_-1.001
    for(let r=0,k=0;r<R_;r++){let far=0;for(let c=0;c<C_;c++,k++){const a=u[k]*dt,b=v[k]*dt;let x=c-a,y=r-b;x=x<0?0:x>xm?xm:x;y=y<0?0:y>ym?ym:y
      const i=x|0,j=y|0,f=x-i,g=y-j,q=j*C_+i,o=q+C_,A=(1-f)*(1-g),B=f*(1-g),C=(1-f)*g,D=f*g,z=slow*rim[k]
      u2[k]=(u[q]*A+u[q+1]*B+u[o]*C+u[o+1]*D)*z;v2[k]=(v[q]*A+v[q+1]*B+v[o]*C+v[o+1]*D)*z
      const s=X2[k]=(X[q]*A+X[q+1]*B+X[o]*C+X[o+1]*D+a)*back,t=Y2[k]=(Y[q]*A+Y[q+1]*B+Y[o]*C+Y[o+1]*D+b)*back,m=Math.max(s<0?-s:s,(t<0?-t:t)*1.5);if(m>far)far=m}
      stirred[r]=far>=.3?1:0;if(far>any)any=far}
    [u,u2,v,v2,X,X2,Y,Y2]=[u2,u,v2,v,X2,X,Y2,Y]
    if(any<.3){for(const a of[u,v,X,Y,p])a.fill(0);stirred.fill(0);return 0}return any}
  const inked=(c,r,k)=>{if(Math.abs(X[k])<.3&&Math.abs(Y[k])<.2)return src[k];const q=Math.round(read(ink,c-X[k],r-Y[k]));return q?INK[9-q]:' '}
  // every line is a piece of its own, and only those that change are touched
  const plain=span.map((_,r)=>src.slice(r*C_,r*C_+C_)+'\n'),lines=plain.map(()=>{const d=document.createElement('span');d.style.cssText='display:block;height:1.0972em;contain:strict';d.textContent='';ink_.append(d);return d}),shown=[]
  let warm=!calm
  function text(cool){let hot=false;const wild=any>0;for(let r=0,k=0;r<R_;r++){let out;if(!warm&&!(wild&&stirred[r])&&m===0)out=plain[r];else{out='';k=r*C_;for(let c=0;c<C_;c++,k++){if(warm&&heat[k]>.12){if(cool)heat[k]=heat[k]>1?heat[k]-.14:heat[k]*.905;hot=true}
    const ch=wild?inked(c,r,k):src[k];out+=ch===' '||m>gone[k]?' ':warm&&heat[k]>.12||m>gone[k]-.05&&m>0?INK[Math.random()*9|0]:ch}out+='\n'}
    if(shown[r]!==out)lines[r].textContent=shown[r]=out}if(!hot)warm=false;return hot}
  const step=now=>{if(now-last<28)return requestAnimationFrame(step);const dt=Math.min(.05,(now-last)/1000);last=now;const f=now-tick>=41;if(f)tick=now;if(any||from!==to)any=flow(dt);if(text(f)||any)requestAnimationFrame(step);else running=false},go=()=>{if(!running){running=true;requestAnimationFrame(step)}}
  addEventListener('pointermove',e=>{if(calm||!box||m>.3)return;const p=[(e.clientX-box.left)/box.width*PC-.5+MX,(e.clientY-box.top)/box.height*PR-.5+MY],rest=e.timeStamp-seen>120;seen=e.timeStamp
    // after a rest, or far away, the pointer only says where it is
    if(!to||rest||p[0]<-8||p[0]>C_+8||p[1]<-5||p[1]>R_+5){from=to=p;return}to=p;go()},{passive:true})
  ink_.style.cssText=`position:absolute;left:${-MX*.6}em;top:${-MY*1.0972}em;width:${C_*.6}em;pointer-events:none`;el.append(ink_);text(false);if(!calm)go()
  return{place(){box=el.getBoundingClientRect()},leave(q){q=q>=.999?1:q;if(q===drawn)return;drawn=m=q;const hide=q>.46;if((el.style.visibility==='hidden')!==hide)el.style.visibility=hide?'hidden':'visible';if(!hide)text(false)}}
})()
