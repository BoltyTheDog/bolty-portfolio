// The portrait of the readme as plain text. A small fluid lies over it: the pointer pushes it, it swirls on by itself,
// and wherever it carries heat the characters flicker through others until they cool down. A click drops into it like into water.
const FACE=(()=>{
  const el=$('#face'),L=PORTRAIT.split('\n'),C_=Math.max(...L.map(l=>l.length)),R_=L.length,n=C_*R_,INK='@%#*+=-:.',src=L.map(l=>l.padEnd(C_)).join('')
  const heat=new Float32Array(n),u=new Float32Array(n),v=new Float32Array(n),p=new Float32Array(n),div=new Float32Array(n),tmp=[0,1,2].map(()=>new Float32Array(n)),gone=new Float32Array(n)
  // the moment each character flies off, the same as for the points that start inside it (see the shader)
  const total=[...src].filter(c=>c!==' ').length;let sum=0;for(let r=0;r<R_;r++){const k=[...src.slice(r*C_,r*C_+C_)].filter(c=>c!==' ').length;sum+=k;for(let c=0;c<C_;c++)gone[r*C_+c]=((sum-k/2)/total*.6+Math.random()*.15)/1.75+.004}
  if(!calm)for(let r=0;r<R_;r++)for(let c=0;c<C_;c++)heat[r*C_+c]=.5+1.6*c/C_+.9*Math.random()
  let box,m=0,drawn=-1,running=false,last=0,from=null,tick=0,any=0,drops=[];const push=[],TALL=1.0972/.6,LIFE=1700
  const read=(a,x,y)=>{x=x<0?0:x>C_-1.001?C_-1.001:x;y=y<0?0:y>R_-1.001?R_-1.001:y;const i=x|0,j=y|0,f=x-i,g=y-j,k=j*C_+i;return(a[k]*(1-f)+a[k+1]*f)*(1-g)+(a[k+C_]*(1-f)+a[k+C_+1]*f)*g}
  const carry=(a,b,keep)=>{for(let r=0,k=0;r<R_;r++)for(let c=0;c<C_;c++,k++)b[k]=read(a,c-u[k],r-v[k])*keep;}
  function flow(){let any=0
    for(const[x,y,dx,dy]of push){for(let r=Math.max(0,Math.ceil(y-4));r<Math.min(R_,y+4);r++)for(let c=Math.max(0,Math.ceil(x-7));c<Math.min(C_,x+7);c++){const d=Math.hypot((c-x)/7,(r-y)/4);if(d<1){const k=r*C_+c,s=1-d;heat[k]=Math.max(heat[k],.9*s+.1);u[k]+=dx*s*.42;v[k]+=dy*s*.42}}}push.length=0
    for(let k=0;k<n;k++){const s=Math.abs(u[k])+Math.abs(v[k]);if(s>any)any=s}
    if(any>.02){
      // no water is made or lost: that turns a push into swirls
      p.fill(0);for(let r=1;r<R_-1;r++)for(let c=1;c<C_-1;c++){const k=r*C_+c;div[k]=(u[k+1]-u[k-1]+v[k+C_]-v[k-C_])*.5}
      for(let i=0;i<14;i++)for(let r=1;r<R_-1;r++)for(let c=1;c<C_-1;c++){const k=r*C_+c;p[k]=(p[k-1]+p[k+1]+p[k-C_]+p[k+C_]-div[k])*.25}
      for(let r=1;r<R_-1;r++)for(let c=1;c<C_-1;c++){const k=r*C_+c;u[k]-=(p[k+1]-p[k-1])*.5;v[k]-=(p[k+C_]-p[k-C_])*.5}
      carry(heat,tmp[0],1);carry(u,tmp[1],.968);carry(v,tmp[2],.968);heat.set(tmp[0]);u.set(tmp[1]);v.set(tmp[2])
    }else{u.fill(0);v.fill(0)}
    return any}
  // rings around every click, as they stand now: height and slope of the water at one character
  let hi=0,gx=0,gy=0;const water=(c,r,now)=>{hi=gx=gy=0;for(const d of drops){const t=Math.max(0,now-d.t)/1000,x=c-d.x,y=(r-d.y)*TALL,far=Math.hypot(x,y)||.001,q=19*t-far;if(q<-3||q>26)continue
      const a=Math.exp(-t*.9)*(1-t*1000/LIFE)*(q<0?Math.exp(-q*q/2):Math.exp(-q/9)),s=a*Math.cos(q*.8);hi+=a*Math.sin(q*.8+.6);gx+=s*x/far;gy+=s*y/far}}
  // the picture seen through the water: shifted by the slope, full ink on the crests, next to nothing in the troughs, faint rings where it is empty
  const wet=(c,r)=>{const x=Math.round(c+gx*3.2),y=Math.round(r+gy*3.2/TALL),ch=x<0||y<0||x>=C_||y>=R_?' ':src[y*C_+x];g=Math.tanh(hi*5);if(ch===' ')return g>.3?INK[Math.round(8.4-(g-.3)*7)]:' ';const i=INK.indexOf(ch),q=i<0?4:i,k=Math.round(g>0?q*(1-g):q-(9.3-q)*g);return k>8?' ':INK[k]}
  function text(cool,now=0){let hot=false,out='';const rain=drops.length>0;for(let r=0,k=0;r<R_;r++){for(let c=0;c<C_;c++,k++){const ch=src[k];if(heat[k]>.12){if(cool)heat[k]=heat[k]>1?heat[k]-.14:heat[k]*.905;hot=true}if(rain&&m<=gone[k]){water(c,r,now);if(hi*hi+gx*gx+gy*gy>.004){out+=wet(c,r);continue}}out+=ch===' '||m>gone[k]?' ':heat[k]>.12||m>gone[k]-.05&&m>0?INK[Math.random()*9|0]:ch}out+='\n'}el.textContent=out;return hot}
  const step=now=>{if(now-last<(drops.length?28:42))return requestAnimationFrame(step);last=now;const f=now-tick>=41;if(f){tick=now;any=flow()}drops=drops.filter(d=>now-d.t<LIFE);if(text(f,now)||any>.02||drops.length)requestAnimationFrame(step);else running=false},go=()=>{if(!running){running=true;requestAnimationFrame(step)}}
  addEventListener('pointermove',e=>{if(calm||!box||m>.3)return;const x=(e.clientX-box.left)/box.width*C_,y=(e.clientY-box.top)/box.height*R_,was=from;from=[x,y];if(!was||x<-8||x>C_+8||y<-5||y>R_+5)return
    const dx=x-was[0],dy=y-was[1],far=Math.hypot(dx/5,dy/3),k=Math.min(8,Math.max(1,Math.ceil(far))),lim=q=>Math.max(-3.2,Math.min(3.2,q));for(let i=1;i<=k;i++)push.push([was[0]+dx*i/k,was[1]+dy*i/k,lim(dx),lim(dy)]);go()},{passive:true})
  const drop=e=>{if(calm||!box||m>.3)return;drops=drops.slice(-5);drops.push({x:(e.clientX-box.left)/box.width*C_-.5,y:(e.clientY-box.top)/box.height*R_-.5,t:performance.now()});go()}
  el.addEventListener('pointerdown',e=>{if(e.pointerType==='mouse'&&e.button===0)drop(e)});el.addEventListener('click',e=>{if(e.pointerType!=='mouse')drop(e)})   // a finger may be about to scroll, so it counts when it lifts
  text(false);if(!calm)go()
  return{place(){box=el.getBoundingClientRect()},leave(q){q=q>=.999?1:q;if(q===drawn)return;drawn=m=q;const hide=q>.46;if((el.style.visibility==='hidden')!==hide)el.style.visibility=hide?'hidden':'visible';if(!hide)text(false)}}
})()
