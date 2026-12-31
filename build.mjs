// Writes the finished site to dist/: node build.mjs
// Texts come from cv-en.json and cv-es.json, the few words of the page itself from content/words.json, everything else is copied from public/.
import {cpSync,existsSync,mkdirSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
const here=f=>new URL(f,import.meta.url),json=f=>JSON.parse(readFileSync(here(f),'utf8'))
const SITE='https://bolty.website',LANGS=['en','es'],WORDS=json('content/words.json'),NAMES=json('content/names.json'),LOGO=json('content/logo.json')

const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c])
const bold=s=>esc(s).replace(/\*\*(.+?)\*\*/g,'<mark>$1</mark>')
const out=(t,u)=>!u?t:`<a href="${esc(u)}"${u.startsWith('mailto')?'':' target="_blank" rel="noopener noreferrer"'}>${t}</a>`
const shape=(o,label,extra='',empty)=>`<svg ${extra} viewBox="${o.box[0]} ${o.box[1]} ${o.box[2]-o.box[0]} ${o.box[3]-o.box[1]}" role="img" aria-label="${esc(label)}">${empty?'':`<path fill="currentColor" d="${o.d}"/>`}</svg>`

// ---- the CV as the page needs it
const span=(a,b,now)=>{const m=/^\d{4}/.exec(b??'')?.[0];return!m?`${a.slice(0,4)}-${now}`:m===a.slice(0,4)?m:`${a.slice(0,4)}-${m}`}
const idOf=name=>({'Personal Website':'website','Web Personal':'website','Darwin I':'darwin'})[name]??name.toLowerCase().replace(/[^a-z0-9]/g,'')
function read(lang){
  const d=json(`cv-${lang}.json`),w=WORDS[lang],b=d.basics,kind=u=>u.includes('youtube.com')?w.video:u.includes('github.com')?w.code:u.includes('google.com')?w.document:'bolty.website'
  const projects=d.projects.map(p=>{
    const name=p.name.replace(' (WIP)',''),id=idOf(name)
    if(!NAMES[id])throw Error(`cv-${lang}.json: "${name}" has no lettering yet. Add it to tools/names.py and run that.`)
    for(const f of id==='website'?['website.png','website.webp']:[id+'.mp4',id+'.s.mp4',id+'.webp'])if(!existsSync(here('public/projects/'+f)))throw Error(`public/projects/${f} is missing for "${name}". tools/shrink.sh makes the .webp and .s.mp4 files.`)
    return{id,name,text:p.description,tags:p.highlights,years:span(p.startDate,p.endDate,w.now),links:[...new Set([p.urls.website,p.urls.gitHub])].filter(Boolean).map(u=>[kind(u),u])}})
  return{w,projects,name:b.name,label:b.label,summary:b.summary,place:`${b.location.city}, ${b.location.region}`,
    contact:[[w.email,b.email,'mailto:'+b.email],...b.profiles.map(p=>[p.network.toLowerCase(),'@'+p.username,p.url])],
    work:d.work.map(x=>({name:x.name,url:x.url,role:x.position,years:span(x.startDate,x.endDate,w.now),text:x.summary})),
    education:d.education.map(x=>({name:x.institution,years:span(x.startDate,x.endDate,w.now),text:x.area})),
    awards:d.awards.filter(x=>x.title).map(x=>({name:x.title,sub:[x.awarder,x.date.slice(0,4)].filter(Boolean),text:x.summary})),
    skills:d.skills.map(s=>[s.name,s.level]),spoken:d.languages.map(s=>[s.language,s.fluency])}
}

// ---- the page
// main.js fetches a clip and its picture when the visitor gets near
const clip=p=>p.id==='website'?'<img data-clip="website" alt="">':`<video data-clip="${p.id}" muted loop playsinline preload="none"></video>`
// every project stands on the page twice: the clip under the points, the words above them. The lower one only keeps the room for the words
const body=(p,under)=>{const o=NAMES[p.id],long=o.box[2]-o.box[0]>5200;return`${shape(o,p.name,`class="name${long?' long':''}"`,under)}<div class="clip">${under?clip(p):''}</div><div class="what"><p>${esc(p.text)}</p><p class="years">${p.years}</p><p class="tags">${p.tags.map(esc).join(', ')}</p><p class="links">${p.links.map(l=>under?`<span>${l[0]}</span>`:out(l[0],l[1])).join('')}</p></div>`}
const both=(p,side)=>`<div class="card ${side} under" aria-hidden="true">${body(p,true)}</div><div class="card ${side} over">${body(p,false)}</div>`
function page(lang){
  const C=read(lang),{w,projects:P}=C,[left,right]=P.slice(-2),title=`${C.name} - bolty.website`,about=esc(C.summary.replaceAll('**',''))
  const row=(head,sub,text)=>`<div class="row"><div><h3>${head}</h3><span>${sub}</span></div><p>${esc(text)}</p></div>`
  // three columns read downwards; the languages keep the lower right corner, with at least one free line above them
  const skills=({skills:a,spoken:b})=>{const h=Math.max(b.length+1,Math.ceil((a.length+b.length+1)/3)),li=(s,at='')=>`<li${at}>${esc(s[0])}<span>${esc(s[1])}</span></li>`
    return`<ul class="cols" style="--rows:${h}">${a.map(s=>li(s)).join('')}${b.map((s,i)=>li(s,` class="tongue" style="--row:${h-b.length+i+1}"`)).join('')}</ul>`}
  return`<!doctype html>
<html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)}</title>
<meta name="description" content="${about}"><link rel="canonical" href="${SITE}/${lang}/">${LANGS.map(l=>`<link rel="alternate" hreflang="${l}" href="${SITE}/${l}/">`).join('')}
<meta property="og:type" content="website"><meta property="og:url" content="${SITE}/${lang}/"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${about}"><meta property="og:image" content="${SITE}/projects/website.png"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.png" sizes="32x32" type="image/png"><link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="preload" href="/fonts/google-sans-code.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="/style.css">
<script>
// a reload starts at the top
history.scrollRestoration='manual';if(performance.getEntriesByType('navigation')[0]?.type==='reload'&&location.hash)history.replaceState(null,'',location.pathname+location.search)
try{const t=localStorage.theme;if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch{}</script>
${['art','base','face','main'].map(f=>`<script defer src="/js/${f}.js"></script>`).join('')}<noscript><link rel="stylesheet" href="/plain.css"></noscript></head><body>
<canvas id="gl" aria-hidden="true"></canvas>
<header><a href="#top">${shape(LOGO,'bolty.website')}</a><div class="lang">${LANGS.map(l=>`<a href="/${l}/" data-lang="${l}"${l===lang?' aria-current="true"':''}>${l}</a>`).join('')}<button type="button" id="theme" aria-label="${w.theme}" title="${w.theme}"><svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="8.2" fill="none" stroke="currentColor" stroke-width="2"/><path d="M10 2a8 8 0 0 1 0 16z" fill="currentColor"/></svg></button></div></header>
<nav id="idx"><div class="me"><a href="#top">${w.about}</a></div><div class="pr">${P.map(p=>`<a href="#${p.id}">${esc(p.name)}</a>`).join('')}</div><div class="me">${['work','skills','education'].map(k=>`<a href="#${k}">${w[k]}</a>`).join('')}</div></nav>
<main><div class="stop" id="top"></div><pre id="face" role="img" aria-label="${esc(C.name)}"></pre>
<div class="card l over intro">${shape(LOGO,'bolty.website')}<h1>${esc(C.name)}</h1><p class="label">${esc(C.label)}<br>${esc(C.place)}</p><p class="sum">${bold(C.summary)}</p><dl class="contact">${C.contact.map(c=>`<dt>${c[0]}</dt><dd>${out(esc(c[1]),c[2])}</dd>`).join('')}</dl></div><a class="hint" href="#${P[0].id}">${w.hint}<svg viewBox="0 0 10 14" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="M5 0v12.6M1 8.8l4 4 4-4"/></svg></a>
${P.slice(0,-2).map((p,i)=>`<section class="stop" id="${p.id}">${both(p,i%2?'r':'l')}</section>`).join('\n')}
<section class="stop pair" id="${left.id}"><i id="${right.id}"></i>${both(left,'l')}${both(right,'r')}</section>
<div class="end" id="end"><section id="work"><h2>${w.work}</h2>${C.work.map(x=>row(out(esc(x.name),x.url),`${esc(x.role)}<br>${x.years}`,x.text)).join('')}</section><section id="skills"><h2>${w.skills}</h2>${skills(C)}</section>${C.awards.length?`<section id="awards"><h2>${w.awards}</h2>${C.awards.map(x=>row(esc(x.name),x.sub.map(esc).join('<br>'),x.text)).join('')}</section>`:''}<section id="education"><h2>${w.education}</h2>${C.education.map(x=>row(esc(x.name),x.years,x.text)).join('')}</section><p class="thanks">${w.thanks}</p></div></main>
</body></html>
`}
// the bare address leads to the language chosen last, or to that of the browser
const door=`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="robots" content="noindex"><title>bolty.website</title><script>
let l;try{l=localStorage.lang}catch{}
if(l!=='en'&&l!=='es')l=/^(es|ca)/i.test(navigator.languages?.[0]??navigator.language??'')?'es':'en'
location.replace('/'+l+'/')</script><noscript><meta http-equiv="refresh" content="0;url=/en/"></noscript></head><body></body></html>
`
rmSync(here('dist'),{recursive:true,force:true});cpSync(here('public'),here('dist'),{recursive:true})
// without scripts, and on paper, the page is a plain list: the same rules serve both
const css=readFileSync(here('public/style.css'),'utf8'),print=css.slice(css.lastIndexOf('@media print{')+13).trimEnd().slice(0,-1);writeFileSync(here('dist/plain.css'),print+'\nheader,#theme{position:static}#theme{display:none!important}\n')
for(const l of LANGS){mkdirSync(here(`dist/${l}`),{recursive:true});writeFileSync(here(`dist/${l}/index.html`),page(l))}
writeFileSync(here('dist/index.html'),door);console.log('dist/ is ready:',LANGS.map(l=>`/${l}/`).join(' '))
