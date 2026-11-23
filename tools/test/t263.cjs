// v262: درجات المدرس المكتوبة وما انرسلت ما تضيع (إعادة رسم/تعديل الفروع/إعادة تحميل)، وتنمسح بعد الإرسال
const { chromium } = require('playwright'); const fs=require('fs');
const D=JSON.parse(fs.readFileSync(process.env.DUMP||'/home/claude/scratch/dump.json'));const TK=process.env.TK||'st014';
const a=D.acc.find(x=>x.kind==='t'&&x.key===TK);
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:+(process.argv[2]||390),height:800}});
await ctx.route(/sinai\.7svyn82yzr\.workers\.dev/,async r=>{const u=new URL(r.request().url());const resp=await fetch('http://127.0.0.1:8787'+u.pathname+u.search,{method:r.request().method(),headers:{'content-type':'text/plain'},body:r.request().postDataBuffer()||undefined});r.fulfill({status:resp.status,headers:Object.fromEntries(resp.headers),body:Buffer.from(await resp.arrayBuffer())})});
await ctx.route(/googleapis|gstatic|cdnjs|jsdelivr|unpkg/,r=>r.abort());
const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,200)));p.on('dialog',d=>d.accept());
await p.goto('http://127.0.0.1:8811/index.html',{waitUntil:'load'});await p.waitForTimeout(2500);
await p.getByText('المدرسون',{exact:false}).first().click();await p.waitForTimeout(1000);
await p.fill('#lgu','Teacher');await p.fill('#lgp','2026@');await p.click('#lgbtn');await p.waitForTimeout(3000);
await p.locator('button,[onclick]').filter({hasText:a.name.split(' ').slice(0,3).join(' ')}).first().click();await p.waitForTimeout(2000);
await p.evaluate(async a=>{const ph=document.getElementById('psp');ph.value=a.phone;const f=ph.closest('form');const n=[...f.querySelectorAll('input')].find(i=>i!==ph&&i.id!=='psp2'&&i.type!=='checkbox');if(n&&!n.value)n.value=a.nid;const bt=[...f.querySelectorAll('button')].find(b=>!b.type||b.type==='submit');bt?bt.click():f.requestSubmit()},a);
await p.waitForTimeout(5000);
const st=await p.evaluate(()=>PS.stage);console.log('stage',st);
for(const dd of [0,1,2,3,4,5,6]){const d=new Date(Date.now()-dd*864e5);if([5,6].includes(d.getDay()))continue;
 const iso=d.toISOString().slice(0,10);
 await p.evaluate(()=>{document.querySelectorAll('.zoom,#nm206,#pop204').forEach(e=>e.remove());PS.tab='la';prender()});await p.waitForTimeout(800);
 await p.evaluate(iso=>LA258.day(iso),iso);await p.waitForTimeout(2500);
 const ks=await p.evaluate(()=>[...document.querySelectorAll('.la258 .ls button')].map(b=>b.getAttribute('onclick')));
 if(!ks.length)continue;
 let found=0;
 for(const k of ks){await p.evaluate(k=>eval(k),k);await p.waitForTimeout(2000);
  const r=await p.evaluate(()=>{const I=[...document.querySelectorAll('.la258 .sr.int258')];return{ints:I.length,intBtns:I.reduce((a,e)=>a+e.querySelectorAll('button').length,0),red:I[0]?getComputedStyle(I[0].querySelector('b')).color:'',lab:I[0]?I[0].innerText:'',sum:(document.querySelector('.la258 .sum')||{}).innerText,regular:document.querySelectorAll('.la258 .sr:not(.int258)').length}});
  if(r.ints){console.log(iso,JSON.stringify(r));found=1;
   // mark all regulars absent via set, and also try forcing intisab id into save payload
   const out=await p.evaluate(async()=>{const first=document.querySelector('.la258 .sr:not(.int258) button.a');first&&first.click();await new Promise(r=>setTimeout(r,300));await LA258.save();await new Promise(r=>setTimeout(r,1500));return (document.querySelector('.la258 .sum')||{}).innerText});
   console.log('after save',out);break;}
 }
 if(found)break;}
console.log('errs',JSON.stringify(errs));await b.close()})();
