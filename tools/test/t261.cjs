const L=require('./lib.cjs');(async()=>{const o=await L.staff(+(process.argv[2]||1366));const p=o.p;
await p.evaluate(()=>{view("l");lNew({to:"",subj:"بيانات",body:"نص"})});await p.waitForTimeout(1500);
const to=p.locator('#lprev [data-k="to"]');await to.click();await p.keyboard.press('Control+A');
await p.keyboard.type('المديرية العامة لتربية بغداد الرصافة الاولى - قسم التخطيط التربوي');await p.keyboard.press('Enter');await p.keyboard.type('شعبة اعداد خطة الاجازات الدراسية');
await p.waitForTimeout(400);
let r=await p.evaluate(()=>({to:LDRAFT.to,to2:LDRAFT.to2,focus:document.activeElement&&document.activeElement.dataset.k}));console.log('after typing',JSON.stringify(r));
await p.evaluate(()=>{document.activeElement.blur();render()});await p.waitForTimeout(300);
r=await p.evaluate(()=>[...document.querySelectorAll('#lprev [data-k="to"],#lprev [data-k="to2"]')].map(e=>e.dataset.k+':'+e.innerText));console.log('rerender',JSON.stringify(r));
// Enter inside to2 for third line
const t2=p.locator('#lprev [data-k="to2"]');await t2.click();await p.keyboard.press('End');await p.keyboard.press('Enter');await p.keyboard.type('سطر ثالث');await p.waitForTimeout(300);
r=await p.evaluate(()=>({to:LDRAFT.to,to2:LDRAFT.to2}));console.log('3 lines',JSON.stringify(r));
await p.evaluate(()=>{LDRAFT.to='المديرية العامة - قسم التخطيط / ⟦n⟧شعبة اعداد⟦/n⟧';render()});await p.waitForTimeout(300);console.log('marks',await p.evaluate(()=>document.querySelector('#lprev [data-k="to"]').innerText+' | nb='+!!document.querySelector('#lprev [data-k="to"] .nb')));
await p.screenshot({path:'/home/claude/scratch/t261.png',clip:await p.locator('#lprev').boundingBox().then(b=>({x:b.x,y:b.y,width:b.width,height:Math.min(b.height,700)}))});
console.log('errs',JSON.stringify(o.errs).slice(0,400));await o.b.close()})();
