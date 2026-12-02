const L=require('./lib.cjs');
(async()=>{const {b,p,errs}=await L.staff(+process.env.WD||1366);await p.context().route(/jszip\.min\.js/,r=>r.fulfill({status:200,contentType:'application/javascript',body:require('fs').readFileSync('/opt/npm-tools/node_modules/jszip/dist/jszip.min.js','utf8')}));
 const out=[];process.on('exit',()=>console.log(out.join('\n')));const ok=(n,v,x)=>out.push((v?'OK  ':'FAIL')+' '+n+(x?' :: '+x:''));
 await p.evaluate(()=>{window.__cap=[];const ex=window.exportSheets;window.__ex=ex;window.exportSheets=async function(f,n,sh){window.__cap.push({f,sh:JSON.parse(JSON.stringify(sh))});return ex.apply(this,arguments)};
  window.saveFile=async(n,b)=>{window.__saved=(window.__saved||[]).concat(n+':'+(b&&b.size))};
  window.__p=window.v202Exp('pdf','اختبار التنسيق',[{title:'ورقة اختبار',hr:1,rows:[['ت','الاسم','الدرجة','ملاحظات'],['١',{v:'أحمد علي',l:1},'٨٠',''],['٢',{v:'حسن كريم',l:1},'٤٥','']],ww:[1,4,2,2]}]).catch(e=>window.__err=String(e))});
 await p.waitForTimeout(1200);
 await p.click('[data-ed]');await p.waitForTimeout(800);
 const cell=(r,c)=>`.edw202 [data-s="0"][data-r="${r}"][data-c="${c}"]`;
 const click=async o=>{await p.waitForTimeout(150);await p.click('#fmt287 [data-o="'+o+'"]');await p.waitForTimeout(200);};
 await p.click(cell(1,1));await p.waitForTimeout(300);
 ok('bar shown (table)',await p.evaluate(()=>!document.getElementById('fmt287').hidden&&document.getElementById('fmt287').dataset.t=='s'));
 await click('w');await click('s+');await click('s+');await click('cr');
 // column scope on col 2
 await p.click(cell(1,2));await p.selectOption('#fmt287 [data-sc]','k');await click('s+');await click('acenter');
 // row scope on row 2 -> right align
 await p.click(cell(2,3));await p.selectOption('#fmt287 [data-sc]','r');await click('aright');
 // type into a cell
 await p.click(cell(2,3));await p.keyboard.type('ممتاز');
 // add row via + then format persists?
 await p.click('[data-ins="0:1"]');await p.waitForTimeout(400);
 const sty=await p.evaluate(()=>document.querySelector('.edw202 [data-s="0"][data-r="1"][data-c="1"]').getAttribute('style'));
 ok('format survives redraw',/700/.test(sty)&&/120%/.test(sty)&&/B00020/.test(sty),sty);
 await p.click('.edw202 [data-ok]');await p.waitForTimeout(1500);
 await p.waitForFunction(()=>window.__cap.length,null,{timeout:30000}).catch(()=>{});
 const cap=await p.evaluate(()=>window.__cap[0]);
 const R=cap&&cap.sh[0].rows;console.log(JSON.stringify(R));
 ok('cell props',R&&R[1][1].b==1&&Math.abs(R[1][1].fz-1.2)<.01&&R[1][1].red==1&&R[1][1].l==1,JSON.stringify(R&&R[1][1]));
 ok('column props',R&&[0,1,3].every(i=>typeof R[i][2]=='object'&&Math.abs(R[i][2].fz-1.1)<.01)&&R[2][2]==='',JSON.stringify(R&&R.map(r=>r[2])));
 ok('row align + text',R&&JSON.stringify(R[3]).includes('ممتاز')&&R[3].every(c=>typeof c=='object'&&c.l==1),JSON.stringify(R&&R[3]));
 ok('untouched stay strings',R&&typeof R[1][0]=='string',JSON.stringify(R&&R[1][0]));
 const ex=await p.evaluate(async()=>{const r=[];for(const f of ['pdf','docx','xlsx','html']){try{await window.__ex(f,'اختبار',window.__cap[0].sh);r.push(f+':ok')}catch(e){r.push(f+':ERR '+e)}}return r.join(' ')+' saved:'+JSON.stringify(window.__saved||[])});
 ok('exports',!/ERR/.test(ex),ex);
 ok('no page errors',!errs.length,JSON.stringify(errs.slice(0,5)));
 await b.close();})().catch(e=>{console.error('FATAL',e);process.exit(1)});
