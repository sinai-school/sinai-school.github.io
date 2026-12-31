const {chromium}=require(process.env.PW||'playwright');const fs=require('fs');
(async()=>{const b=await chromium.launch();const FB=process.env.FB;
const p=await b.newPage({viewport:{width:1366,height:900}});const er=[];p.on('pageerror',e=>er.push(e.message.slice(0,150)));
await p.route(u=>!/127\.0\.0\.1/.test(u.href),r=>r.abort());
await p.goto('http://127.0.0.1:8811/index.html#staff');await p.waitForTimeout(3500);
const R=await p.evaluate(async(FB)=>{
 const out=[];const T=TPL.map(t=>t.k);
 const mk=(k,lng)=>{const t=TPL.find(x=>x.k==k);const L={no:'بلا',date:'2026-12-29',greet:'تحية طيبة ...',...t.L};
  for(const f of ['body','after','subj'])if(L[f])L[f]=String(L[f]).replace(/«المدرس»/g,'احمد عبد الرزاق حسين حمودي').replace(/«التاريخ»/g,fmtD('2026-12-29'));
  if(k=='ijaza')L.tbl='الحصة|الأولى|الثانية|الثالثة|الرابعة|الخامسة|السادسة|السابعة\n'+'المادة والشعبة|عربي / السادس الأدبي أ||عربي / السادس الأدبي ب||||\nالمدرس المكلف|||||||'+(lng?('\nالمادة والشعبة|عربي / السادس الأدبي أ||عربي / السادس الأدبي ب||||\nالمدرس المكلف|||||||').repeat(lng):'');return L};
 const host=document.createElement('div');host.style.cssText='position:absolute;left:0;top:0;width:210mm;font-synthesis:none';document.documentElement.appendChild(host);
 const m=(L,fit)=>{host.innerHTML=letterHTML(L);const pg=host.querySelector('.lpage');if(FB)pg.style.fontFamily=FB;const ok=fit?fit312(pg):null;const q=pg.getBoundingClientRect(),mm=q.height/297;const inn=[...pg.children].find(x=>x.style.position=='relative');const ft=pg.lastElementChild;const s=pg.querySelector('[data-k=sig]');
  return {bottom:+((inn.getBoundingClientRect().bottom-q.top)/mm).toFixed(1),foot:+((ft.getBoundingClientRect().top-q.top)/mm).toFixed(1),ok,h:pg.innerHTML}};
 for(const k of T){try{const L=mk(k),a=m(L,0),z=m(L,1);out.push([k,a.bottom,z.bottom,a.foot,z.ok,a.h==z.h?'same':'changed'])}catch(e){out.push([k,'ERR '+e.message])}}
 for(const n of [1,2,4]){const L=mk('ijaza',n),a=m(L,0),z=m(L,1);out.push(['ijaza+'+n,a.bottom,z.bottom,a.foot,z.ok])}
 let ras;try{const pg=await lRaster70(mk('ijaza'));const j=pg[0].jpg;ras=j instanceof Blob?[...new Uint8Array(await j.arrayBuffer())]:[...j]}catch(e){ras='ERR '+e.message}
 return {out,ras,naskh:document.fonts.check('12px "Noto Naskh Arabic"')}},FB);
console.log(R.out.map(x=>x.join(' ')).join('\n'));if(typeof R.ras=='string')console.log(R.ras);else fs.writeFileSync(process.env.O||'o.jpg',Buffer.from(R.ras));console.log('errs',[...new Set(er)].slice(0,5));await b.close()})().catch(e=>{console.error(e);process.exit(1)});
