const L=require('./lib.cjs');
(async()=>{const {b,p,errs}=await L.staff(+process.env.WD||1366);
 const out=[];process.on('exit',()=>console.log(out.join('\n')));const ok=(n,v,x)=>out.push((v?'OK  ':'FAIL')+' '+n+(x?' :: '+x:''));
 const st=process.env.ST||'مجاز';
 await p.evaluate(st=>{const f={id:'tst287',name:'مصطفى سهاد تجريبي',status:st,job:'مدرس'};if(!STF.find(x=>x.id=='tst287')){STF.push(f);P2.stf(f);}view('k');KSEL='tst287';render();},st);
 await p.waitForTimeout(2500);
 const info=async()=>p.evaluate(()=>{const b=document.querySelector('.ord202');return b?{h:b.querySelector('h3').textContent.trim(),n:b.querySelectorAll('figure.ord287').length,t:b.innerText.slice(0,120)}:null});
 let i=await info();ok('box shown for '+st,i&&/الأوامر الإدارية/.test(i.h)&&i.n==0,JSON.stringify(i));
 await p.setInputFiles('.ord202 input[type=file]',['/tmp/t287o0.jpg','/tmp/t287o1.jpg']);await p.waitForTimeout(4000);
 i=await info();ok('two uploaded',i&&i.n==2,JSON.stringify(i));
 await p.setInputFiles('.ord202 input[type=file]',['/tmp/t287o2.jpg']);await p.waitForTimeout(3000);
 i=await info();ok('third added',i&&i.n==3,JSON.stringify(i));
 // view second
 await p.click('.ord202 figure.ord287:nth-child(2) img');await p.waitForTimeout(800);
 ok('viewer opens',await p.evaluate(()=>!!document.getElementById('lb206')));
 await p.evaluate(()=>{const w=document.getElementById('lb206');if(w)w.remove();history.back&&0});
 // delete first (promote)
 await p.evaluate(()=>{window.confirm=()=>true});await p.click('.ord202 figure.ord287:nth-child(1) .btn.danger');await p.waitForTimeout(2500);
 i=await info();ok('delete first -> 2 left',i&&i.n==2,JSON.stringify(i));
 // reload persists
 await p.reload();await p.waitForFunction(()=>!document.getElementById('app').hidden,null,{timeout:30000});await p.waitForTimeout(2500);
 await p.evaluate(()=>{view('k');KSEL='tst287';render();});await p.waitForTimeout(4000);
 i=await info();ok('persists after reload',i&&i.n==2,JSON.stringify(i));
 const col=await p.evaluate(()=>[...document.querySelectorAll('.ord202 figure img')].map(im=>{const c=document.createElement('canvas');c.width=20;c.height=20;const g=c.getContext('2d');g.drawImage(im,0,0,20,20);const d=g.getImageData(10,4,1,1).data;return d[0]>d[2]?'red':'blue'}));
 ok('order after deleting first',col.join()=='blue,blue',col.join());
 ok('no page errors',!errs.length,JSON.stringify(errs.slice(0,5)));
 await b.close();})().catch(e=>{console.error('FATAL',e);process.exit(1)});
