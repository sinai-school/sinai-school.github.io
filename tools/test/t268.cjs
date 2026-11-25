// v268: حساب الطالب التجريبي لمراجعة آبل — دخول «test / 1234» من تبويب الطلاب، كل التبويبات بدون أخطاء
const { chromium } = require('playwright');
(async()=>{const b=await chromium.launch();const W=+(process.argv[2]||390);const ctx=await b.newContext({viewport:{width:W,height:844},isMobile:W<500,hasTouch:W<500});
await ctx.route(/sinai\.7svyn82yzr\.workers\.dev/,async r=>{const u=new URL(r.request().url());const resp=await fetch('http://127.0.0.1:8787'+u.pathname+u.search,{method:r.request().method(),headers:{'content-type':'text/plain'},body:r.request().postDataBuffer()||undefined});r.fulfill({status:resp.status,headers:Object.fromEntries(resp.headers),body:Buffer.from(await resp.arrayBuffer())})});
await ctx.route(/googleapis|gstatic|cdnjs|jsdelivr|unpkg/,r=>r.abort());
const p=await ctx.newPage();const errs=[];p.on('pageerror',e=>errs.push(e.message.slice(0,200)));p.on('dialog',d=>d.dismiss());
await p.goto('http://127.0.0.1:8811/'+(process.env.PAGE||'index.html'),{waitUntil:'load'});await p.waitForTimeout(2500);
await p.evaluate(()=>lgPick('s'));await p.waitForTimeout(800);
await p.fill('#lgu','test');await p.fill('#lgp','1234');await p.click('#lgbtn');await p.waitForTimeout(6000);
const st=await p.evaluate(()=>({key:PS.key,stage:PS.stage,tab:PS.tab,sec:PS.b&&PS.b.private&&PS.b.private.s,g:PS.b&&PS.b.private&&(PS.b.private.g||[]).length,notes:PS.b&&(PS.b.notes||[]).length,tabs:[...document.querySelectorAll('#portal [onclick*="PS.tab"],#portal .ptabs button,#portal nav button')].map(b=>b.innerText.trim()).filter(Boolean)}));
console.log(JSON.stringify(st));
await p.evaluate(()=>document.querySelectorAll('#nm206,.zoom,#pop204,#miss215').forEach(e=>e.remove()));
await p.screenshot({path:'/tmp/t268_0.png'});
const tabs=await p.evaluate(()=>[...new Set([...document.querySelectorAll('#portal [onclick]')].map(b=>(/PS\.tab\s*=\s*['"](\w+)['"]/.exec(b.getAttribute('onclick'))||[])[1]).filter(Boolean))]);
console.log('tabs',tabs.join(','));
let i=1;for(const t of tabs){await p.evaluate(t=>{PS.tab=t;prender()},t);await p.waitForTimeout(1500);await p.evaluate(()=>document.querySelectorAll('#nm206,.zoom,#pop204').forEach(e=>e.remove()));await p.screenshot({path:'/tmp/t268_'+(i++)+'_'+t+'.png'});}
// إعادة الفتح: يرجع للحساب وحده
await p.reload({waitUntil:'load'});await p.waitForTimeout(6000);
console.log('reopen',JSON.stringify(await p.evaluate(()=>({key:PS.key,stage:PS.stage}))));
console.log('errs',JSON.stringify(errs));await b.close();})();
