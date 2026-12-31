// small helpers, light or dark from the system
const $=(s,e=document)=>e.querySelector(s),$$=(s,e=document)=>[...e.querySelectorAll(s)]
// the projects in the order of the page; the last two share one stop
const P=[...$$('section.stop'),$('.pair i')].map(e=>({id:e.id}))
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches
// light or dark: the system decides until the button is used; choosing what the system already has hands it back to the system
const sys=matchMedia('(prefers-color-scheme: light)'),light={get matches(){const t=document.documentElement.dataset.theme;return t?t==='light':sys.matches}}
const swap=()=>{const to=light.matches?'dark':'light',own=(to==='light')!==sys.matches;if(own)document.documentElement.dataset.theme=to;else delete document.documentElement.dataset.theme;try{own?localStorage.theme=to:localStorage.removeItem('theme')}catch{}}
$('#theme').onclick=swap
$$('[data-lang]').forEach(a=>a.addEventListener('click',()=>{try{localStorage.lang=a.dataset.lang}catch{}}))
// every clip leaves a corner free for its links; the side of that corner leans like the letters
const notch=(g,w,h,nw)=>{const small=w<500,nh=small?38:46,r=small?12:18,P=[[0,0],[w,0],[w,h-nh],[w-nw,h-nh],[w-nw-nh*.62,h],[0,h]];g.beginPath();g.moveTo(0,h/2);P.forEach(([x,y],i)=>{const q=P[(i+1)%P.length];g.arcTo(x,y,(x+q[0])/2,(y+q[1])/2,r)});g.closePath();g.fill()}
const masks={},mask=(w,h,nw)=>masks[[w,h,nw,devicePixelRatio]]??=new Promise(done=>{const k=devicePixelRatio||1,cv=Object.assign(document.createElement('canvas'),{width:Math.round(w*k),height:Math.round(h*k)}),g=cv.getContext('2d');g.scale(k,k);notch(g,w,h,nw);cv.toBlob(b=>done(URL.createObjectURL(b)))})
const cut=async e=>{const w=e.offsetWidth,h=e.offsetHeight;if(!w||!h)return;const top=e.closest('.under').nextElementSibling;top.style.setProperty('--cut',e.offsetTop+h+'px');const u=await mask(w,h,$('.links',top).offsetWidth+(w<500?10:16));if(e.offsetWidth===w&&e.offsetHeight===h){e.style.mask=`url(${u}) 0 0/100% 100% no-repeat`;e.style.borderRadius=0}}
const clips=$$('.under .clip'),sized=new ResizeObserver(l=>l.forEach(q=>cut(q.target)));clips.forEach(e=>sized.observe(e));document.fonts.ready.then(()=>clips.forEach(cut))
