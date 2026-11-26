// v272: جهاز بنسخة INF قديمة يعدّل طالب ← ما يرجّع تعديل جهاز ثاني على طالب آخر بنفس الملف
const L=require('./lib.cjs');
(async()=>{const A=await L.staff(1366);const B=await L.staff(1366);
 const ids=await A.p.evaluate(async()=>{await infLoad();const g=Object.keys(INF).filter(i=>INF_G[i]=='g6');return [g[0],g[1]]});
 const [X,Y]=ids;
 await A.p.evaluate(async()=>{await infLoad()});
 // B يعدّل X
 await B.p.evaluate(async X=>{await infLoad();INF[X].m='اختبار ب';await infSave(X)},X);
 await B.p.waitForTimeout(3000);
 // A (INF قديم) يعدّل Y فوراً قبل التحديث الدوري
 const stale=await A.p.evaluate(X=>INF[X].m,X);
 await A.p.waitForTimeout(6000);
 await A.p.evaluate(async Y=>{INF[Y].m='اختبار أ';await infSave(Y)},Y);
 await A.p.waitForTimeout(5000);
 const C=await L.staff(1366);
 const r=await C.p.evaluate(async([X,Y])=>{await infLoad();return [INF[X].m,INF[Y].m]},[X,Y]);
 await A.p.evaluate(()=>inf272());await A.p.waitForTimeout(1500);
 const ra=await A.p.evaluate(X=>INF[X].m,X);
 console.log(JSON.stringify({staleBeforeA:stale,server:r,aAfterSync:ra,errs:[A.errs,B.errs,C.errs].map(e=>e.slice(0,3))}));
 await A.b.close();await B.b.close();await C.b.close()})();
