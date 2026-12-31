// small helpers, light or dark from the system
const $=(s,e=document)=>e.querySelector(s),$$=(s,e=document)=>[...e.querySelectorAll(s)]
// the projects in the order of the page; the last two share one stop
const P=[...$$('section.stop'),$('.pair i')].map(e=>({id:e.id}))
const calm=matchMedia('(prefers-reduced-motion: reduce)').matches
// light or dark: the system decides until the button is used; choosing what the system already has hands it back to the system
const sys=matchMedia('(prefers-color-scheme: light)'),light={get matches(){const t=document.documentElement.dataset.theme;return t?t==='light':sys.matches}}
const swap=()=>{const to=light.matches?'dark':'light',own=(to==='light')!==sys.matches;if(own)document.documentElement.dataset.theme=to;else delete document.documentElement.dataset.theme;try{own?localStorage.theme=to:localStorage.removeItem('theme')}catch{}}
$('#theme').onclick=swap
// the other language without leaving the page: its words are taken from its own page and put in place, everything that moves goes on moving. If that fails the link simply works as a link
const pages={},page=l=>pages[l]??=fetch(`/${l}/`).then(r=>{if(!r.ok)throw Error(r.status);return r.text()}).then(t=>new DOMParser().parseFromString(t,'text/html')).catch(e=>{delete pages[l];throw e})
const WORDS='.intro>h1,.intro>.label,.intro>.sum,.intro>.contact,.card .what,.hint,#idx a,#work,#skills,#awards,#education,.thanks'
let wish='';const speak=async l=>{wish=l;const d=await page(l);if(wish!==l)return;const a=$$(WORDS),b=$$(WORDS,d);if(a.length!==b.length)throw Error('the two pages differ')
  a.forEach((e,i)=>{if(e.innerHTML!==b[i].innerHTML)e.innerHTML=b[i].innerHTML});document.title=d.title;document.documentElement.lang=l
  for(const q of['meta[name=description]','meta[property="og:description"]','meta[property="og:url"]','meta[property="og:title"]'])$(q).content=$(q,d).content;$('link[rel=canonical]').href=$('link[rel=canonical]',d).href
  for(const k of['title','aria-label'])$('#theme').setAttribute(k,$('#theme',d).getAttribute(k));$$('[data-lang]').forEach(e=>e.dataset.lang===l?e.setAttribute('aria-current','true'):e.removeAttribute('aria-current'))
  history.replaceState(null,'',`/${l}/`+location.search+location.hash);place();clips.forEach(cut)}
$$('[data-lang]').forEach(a=>{const l=a.dataset.lang;a.addEventListener('pointerenter',()=>page(l).catch(()=>{}));a.addEventListener('click',e=>{try{localStorage.lang=l}catch{}
  if(e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;e.preventDefault();if(document.documentElement.lang===l){wish=l;return}speak(l).catch(()=>location.assign(a.href))})})
// every clip leaves a corner free for its links; the side of that corner leans like the letters
const notch=(g,w,h,nw)=>{const small=w<500,nh=small?38:46,r=small?12:18,P=[[0,0],[w,0],[w,h-nh],[w-nw,h-nh],[w-nw-nh*.62,h],[0,h]];g.beginPath();g.moveTo(0,h/2);P.forEach(([x,y],i)=>{const q=P[(i+1)%P.length];g.arcTo(x,y,(x+q[0])/2,(y+q[1])/2,r)});g.closePath();g.fill()}
const masks={},mask=(w,h,nw)=>masks[[w,h,nw,devicePixelRatio]]??=new Promise(done=>{const k=devicePixelRatio||1,cv=Object.assign(document.createElement('canvas'),{width:Math.round(w*k),height:Math.round(h*k)}),g=cv.getContext('2d');g.scale(k,k);notch(g,w,h,nw);cv.toBlob(b=>done(URL.createObjectURL(b)))})
const cut=async e=>{const w=e.offsetWidth,h=e.offsetHeight;if(!w||!h)return;const top=e.closest('.under').nextElementSibling;top.style.setProperty('--cut',e.offsetTop+h+'px');const u=await mask(w,h,$('.links',top).offsetWidth+(w<500?10:16));if(e.offsetWidth===w&&e.offsetHeight===h){e.style.mask=`url(${u}) 0 0/100% 100% no-repeat`;e.style.borderRadius=0}}
const clips=$$('.under .clip'),sized=new ResizeObserver(l=>l.forEach(q=>cut(q.target)));clips.forEach(e=>sized.observe(e));document.fonts.ready.then(()=>clips.forEach(cut))
