// makes the objects one after the other, away from the page
self.window=self;importScripts('art.js','shapes.js')
const pause=ms=>new Promise(r=>setTimeout(r,ms))
// a measured cloud: 10 bytes a point, in random order, so a phone simply asks for a shorter piece. A download that fails is tried again
const cloud=async(name,most,k)=>{for(const ms of[0,500,1500,4000]){if(ms)await pause(ms);try{const r=await fetch(`/clouds/${name}.bin`,{headers:{Range:`bytes=0-${most*10-1}`}});if(!r.ok)continue;const v=new DataView(await r.arrayBuffer()),D=[];for(let o=0;o+10<=v.byteLength&&D.length<most;o+=10)D.push([[0,2,4].map(i=>v.getInt16(o+i,true)/k),[6,7,8].map(i=>v.getInt8(o+i)/127),v.getUint8(o+9)]);if(D.length)return D}catch{}}return null}
// what each object needs: cloud, share of the points, scale
const D={radiasight:[['drone',.74,32000]],minisight:[['minisight',.34,20000],['scan',.71,20000]],gammadron:[['m400',.6,20000]],heatseeker:[['m400',.6,20000]],gammavision:[['quest3',.56,20000]],terrorsim:[['spain',.67,20000]]},have={},done=new Set
let N=0,todo=[],busy=false,font
const load=k=>Promise.all((D[k]||[]).map(([c,part,s])=>have[c]??=cloud(c,Math.ceil(N*part),s).then(d=>{if(!d)delete have[c];return d})))
// one object after the other; while one is made only the clouds of the next are on their way
async function run(){if(busy)return;busy=true;await font
  while(todo.length){const k=todo.shift();if(done.has(k))continue;const got=load(k);await pause(0);const l=await got;if(todo[0])load(todo[0]);if(l.includes(null))continue
    const d={};(D[k]||[]).forEach(([c],i)=>d[c]=l[i]);if(k==='radiasight')d.drone=d.drone.map(([q,n])=>[[q[1]*1.02,q[2]*1.02+.1,q[0]*1.02],[n[1],n[2],n[0]],0])
    const{pos,nor}=SHAPES[k](N,d);done.add(k);postMessage({k,pos,nor},[pos.buffer,nor.buffer])}
  busy=false}
// what the visitor is heading for goes first
onmessage=({data:q})=>{if(q.N){N=q.N;todo=q.order;font=(async()=>{try{const f=new FontFace('Google Sans Code','url(/fonts/google-sans-code.woff2)',{weight:'300 800'});await f.load();self.fonts.add(f)}catch{}})()}else{const l=q.next.filter(k=>!done.has(k));todo=[...l,...todo.filter(k=>!l.includes(k))]}run()}
