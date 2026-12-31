// makes the objects one after the other, away from the page
self.window=self;importScripts('art.js','shapes.js')
const pause=ms=>new Promise(r=>setTimeout(r,ms))
// a measured cloud: 10 bytes a point, in random order, so a phone simply asks for a shorter piece. A download that fails is tried again
const cloud=async(name,most,k)=>{for(const ms of[0,500,1500,4000]){if(ms)await pause(ms);try{const r=await fetch(`/clouds/${name}.bin`,{headers:{Range:`bytes=0-${most*10-1}`}});if(!r.ok)continue;const v=new DataView(await r.arrayBuffer()),D=[];for(let o=0;o+10<=v.byteLength&&D.length<most;o+=10)D.push([[0,2,4].map(i=>v.getInt16(o+i,true)/k),[6,7,8].map(i=>v.getInt8(o+i)/127),v.getUint8(o+9)]);if(D.length)return D}catch{}}return null}
// the object the visitor is heading for comes first, the others follow in the order of the page
let first=null
onmessage=async({data:{N,order,next}})=>{if(next){first=next;return}
  try{const f=new FontFace('Google Sans Code','url(/fonts/google-sans-code.woff2)',{weight:'300 800'});await f.load();self.fonts.add(f)}catch{}
  const D={radiasight:[['drone',.74,32000]],minisight:[['minisight',.34,20000],['scan',.71,20000]],gammadron:[['m400',.6,20000]],heatseeker:[['m400',.6,20000]],gammavision:[['quest3',.56,20000]],terrorsim:[['spain',.67,20000]]},got={}
  const have={};for(const k in D)got[k]=D[k].map(c=>have[c[0]]??=cloud(c[0],Math.ceil(N*c[1]),c[2]))
  for(let todo=[...order];todo.length;){await pause(0);const k=todo.includes(first)?first:todo[0];todo=todo.filter(q=>q!==k);const d={};if(D[k]){for(const[i,c]of D[k].entries())d[c[0]]=await got[k][i];if(Object.values(d).includes(null))continue;if(k==='radiasight')d.drone=d.drone.map(([q,n])=>[[q[1]*1.02,q[2]*1.02+.1,q[0]*1.02],[n[1],n[2],n[0]],0])}
    const{pos,nor}=SHAPES[k](N,d);postMessage({k,pos,nor},[pos.buffer,nor.buffer])}
}
