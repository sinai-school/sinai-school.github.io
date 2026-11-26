// v272b: صفحة قديمة (بدون w:272) تكتب stuinfo كامل من نسخة قديمة ← الخادم ما يخليها تكتب فوق الأحدث
const L=require('./lib.cjs');
(async()=>{const A=await L.staff(1366);const B=await L.staff(1366);
 const X=await A.p.evaluate(async()=>{await infLoad();return Object.keys(INF).filter(i=>INF_G[i]=='g6')[0]});
 const stale=await A.p.evaluate(async()=>{const s=await DB.doc("stuinfo/g6").get();return s.data().json});
 await B.p.evaluate(async X=>{await infLoad();INF[X].m='اختبار ب';await infSave(X)},X);await B.p.waitForTimeout(4000);
 const r=await A.p.evaluate(async([X,st])=>{const o=JSON.parse(st);o['zzznew1']={m:'جديد'};try{await DB.doc("stuinfo/g6").set({json:JSON.stringify(o)})}catch(e){return 'ERR '+e.message}return 'ok'},[X,stale]);
 await A.p.waitForTimeout(4000);
 const C=await L.staff(1366);
 const v=await C.p.evaluate(async X=>{const s=await DB.doc("stuinfo/g6").get();const o=JSON.parse(s.data().json);return [o[X]&&o[X].m,o.zzznew1&&o.zzznew1.m]},X);
 console.log(JSON.stringify({oldWrite:r,server:v,errs:[A.errs,B.errs,C.errs].map(e=>e.slice(0,3))}));
 await A.b.close();await B.b.close();await C.b.close()})();
