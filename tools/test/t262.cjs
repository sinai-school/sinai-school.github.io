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
const setup=async()=>{await p.evaluate(()=>{document.querySelectorAll('.zoom,#nm206,#pop204').forEach(e=>e.remove());PS.tab='d';prender()});await p.waitForTimeout(800);
 const sels=p.locator('.g202 select');const o0=await sels.nth(0).locator('option').allTextContents();const ar=o0.find(x=>/عربي/.test(x));if(ar)await sels.nth(0).selectOption({label:ar});await p.waitForTimeout(600);
 const o1=await p.locator('.g202 select').nth(1).locator('option').evaluateAll(os=>os.map(o=>o.value).filter(Boolean));if(o1.length)await p.locator('.g202 select').nth(1).selectOption(o1[0]);await p.waitForTimeout(600);
 {const ls=p.locator('.g202 select').nth(2);const lo=await ls.locator('option').allTextContents();const L2=lo.find(x=>/^الشهر الثاني/.test(x));if(L2)await ls.selectOption({label:L2});await p.waitForTimeout(800);}};
await setup();
const info=await p.evaluate(()=>({sj:G202.sj,sec:G202.sec,lbl:G202.lbl,gc:document.querySelectorAll('input.gc259').length}));console.log('ctx',JSON.stringify(info));
// اكتب درجات لأول طالبين بفرعين
const ids=await p.evaluate(()=>[...document.querySelectorAll('input.gc259')].slice(0,12).map(e=>e.id));
const pick=[ids.find(i=>/_0$/.test(i)),ids.find(i=>/_1$/.test(i))];
for(const id of pick){await p.locator('#'+id.replace(/([^\w-])/g,'\\$1')).fill('');await p.locator('#'+id.replace(/([^\w-])/g,'\\$1')).type('17');}
const val=()=>p.evaluate(pk=>pk.map(i=>(document.getElementById(i)||{}).value),pick);
console.log('typed',JSON.stringify(await val()));
// تعديل درجة فرع (يعيد الرسم)
await p.evaluate(()=>{const C=document.querySelectorAll('.bm259');BR259.mx(C.length-1,C[C.length-1].value)});await p.waitForTimeout(500);
console.log('after branch edit',JSON.stringify(await val()));
await p.evaluate(()=>{PS.tab='f';prender()});await p.waitForTimeout(400);await p.evaluate(()=>{PS.tab='d';prender()});await p.waitForTimeout(500);
console.log('after tab switch',JSON.stringify(await val()));
await p.reload({waitUntil:'load'});await p.waitForTimeout(5000);await setup();
console.log('after reload',JSON.stringify(await val()), JSON.stringify(await p.evaluate(()=>({sj:G202.sj,sec:G202.sec}))));
// إرسال الطالب الأول ثم التأكد من مسح المسودة
const sk=pick[0].replace(/^gc_/,'').replace(/_\d+$/,'');
await p.evaluate(sk=>v202GSend(sk),sk);await p.waitForTimeout(3500);await p.evaluate(()=>{document.querySelectorAll('.zoom,#snd206').forEach(e=>e.remove());prender()});await p.waitForTimeout(800);
const dr=await p.evaluate(()=>{const k=gd262.ctx();return localStorage.getItem(k)});console.log('draft after send',dr);
console.log('values after send',JSON.stringify(await val()));
console.log('errs',JSON.stringify(errs));await b.close()})();
