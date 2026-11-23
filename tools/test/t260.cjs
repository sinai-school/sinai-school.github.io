const L=require('./lib.cjs');(async()=>{const o=await L.staff(1366);const p=o.p;
await p.evaluate(()=>view("pp"));await p.waitForTimeout(6000);
const r=await p.evaluate(()=>{const b=document.querySelector('.unv204');if(!b)return 'NOBOX';const tr=[...b.querySelectorAll('tr')].find(t=>t.textContent.includes('عباس سعيد'));if(!tr)return 'NOROW '+b.textContent.slice(0,200);const btn=[...tr.querySelectorAll('button')].find(x=>x.textContent.trim()=='تأكيد');return tr.textContent.replace(/\s+/g,' ').slice(0,160)+' | disabled='+(btn&&btn.disabled)});
console.log(r);
// portal reg message
const q=await L.open(390,'');await q.p.evaluate(()=>{});
const m=await q.p.evaluate(()=>typeof ERRS=='object'?ERRS.dupnid:'noERRS');console.log('ERRS.dupnid:',m);
console.log('errs',JSON.stringify(o.errs.concat(q.errs)).slice(0,500));await o.b.close();await q.b.close()})();
