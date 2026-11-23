// v264: (١) الغياب اليومي لطالب الانتساب (٢) التحديث ما يعيد تحميل صفحة ظاهرة + المكان يرجع بعد التحديث
const L=require('./lib.cjs');const fs=require('fs');
(async()=>{const o=await L.staff(+(process.argv[2]||1366));const p=o.p;
// ---- ١) الغياب اليومي
const sec=await p.evaluate(()=>{const s=STA().find(x=>isInt(x));return s&&s.s});
await p.evaluate(sec=>{AS=sec;view('a')},sec);await p.waitForTimeout(1200);
const r1=await p.evaluate(()=>{const ints=STA().filter(s=>s.s==AS&&isInt(s));const rows=[...document.querySelectorAll('#main tr')];const ir=rows.filter(r=>ints.some(s=>r.innerText.includes(s.n)));
 const reg=rows.find(r=>r.querySelector('.att'));
 return {sec:AS,ints:ints.length,rowsInt:ir.length,intBtns:ir.reduce((a,r)=>a+r.querySelectorAll('button').length,0),lab:ir[0]&&ir[0].innerText.replace(/\s+/g,' '),regBtns:reg?reg.querySelectorAll('button').length:0,sub:(document.querySelector('.vh .sub')||{}).innerText,
  sheet:(typeof CURX=='object'&&CURX&&CURX.body)?(CURX.body().match(/طالب انتساب/g)||[]).length:-1}});
console.log('daily',JSON.stringify(r1));
const r1b=await p.evaluate(()=>{const s=STA().find(x=>x.s==AS&&isInt(x));const before=(AT[AD]||{})[s.id];setA(s.id,'غ');return {before:before||'',after:(AT[AD]||{})[s.id]||''}});console.log('setA intisab',JSON.stringify(r1b));
// ---- ٢) تحديث: القسم والتمرير
const vid=await p.evaluate(async()=>{for(const k of Object.keys(V)){try{view(k)}catch(e){continue}await new Promise(r=>setTimeout(r,250));const sc=[document.scrollingElement,...document.querySelectorAll('[id]')].find(x=>x&&x.scrollHeight>x.clientHeight+1500&&x.id!='nav');if(sc){window.__sc=sc.id||'@doc';return k}}return 'h'});const SC=await p.evaluate(()=>window.__sc);console.log('sc',SC);console.log('vid',vid);await p.evaluate(v=>view(v),vid);await p.waitForTimeout(1500);
await p.evaluate(()=>{const e=window.__sc=='@doc'?document.scrollingElement:document.getElementById(window.__sc);e.scrollTop=900;window.__ys=[...document.querySelectorAll('[id]')].filter(x=>x.scrollHeight>x.clientHeight+50).map(x=>x.id)});await p.waitForTimeout(300);
console.log('scrollables',await p.evaluate(()=>JSON.stringify(window.__ys)));const before=await p.evaluate(()=>({cur,y:(window.__sc=='@doc'||!window.__sc?document.scrollingElement:document.getElementById(window.__sc)).scrollTop}));
const html=fs.readFileSync('/home/claude/sinai-school.github.io/index.html','utf8').replace(/window\.APP_VER="[^"]*";/,'window.APP_VER="2k7v999-test";');
let loads=0;p.on('load',()=>loads++);
await o.ctx.route(/version\.json/,r=>r.fulfill({status:200,contentType:'application/json',body:'{"v":"2k7v999-test"}'}));
await o.ctx.route(/index\.html\?t=/,r=>r.fulfill({status:200,contentType:'text/html',body:html}));
console.log('probe',await p.evaluate(async()=>{const r=await fetch('version.json?t='+Date.now(),{cache:'no-store'});const q=await fetch('index.html?t='+Date.now(),{cache:'no-store'});const tx=await q.text();return r.status+' '+(await r.text()).slice(0,60)+' idx='+tx.length+' '+(tx.match(/APP_VER="[^"]*"/)||[''])[0]+' cur='+window.APP_VER+' ready?'+typeof __siteReady+' sw='+!!(navigator.serviceWorker&&navigator.serviceWorker.controller)}));await p.evaluate(()=>window.__siteReady('2k7v999-test'));await p.waitForTimeout(9000);
const mid=await p.evaluate(()=>({bar:!!document.getElementById('upd264'),cur,y:(window.__sc=='@doc'||!window.__sc?document.scrollingElement:document.getElementById(window.__sc)).scrollTop}));
console.log('visible, 9s later: reloads=',loads,JSON.stringify(mid));
await p.unroute(/index\.html\?t=/);await o.ctx.route(/index\.html/,r=>r.fulfill({status:200,contentType:'text/html',body:html}));
await p.evaluate(()=>document.querySelector('#upd264 button').click());
await p.waitForLoadState('load');await p.waitForTimeout(9000);
const after=await p.evaluate(sc=>({ver:window.APP_VER,cur,y:(sc=='@doc'?document.scrollingElement:document.getElementById(sc)).scrollTop}),SC);
console.log('before',JSON.stringify(before),'after',JSON.stringify(after));
console.log('errs',JSON.stringify(o.errs).slice(0,600));await o.b.close()})();
