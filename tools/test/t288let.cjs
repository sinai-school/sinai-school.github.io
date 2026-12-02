const L=require('./lib.cjs');
(async()=>{const {b,p,errs}=await L.staff(+process.env.WD||1366);
 const out=[];process.on('exit',()=>console.log(out.join('\n')));const ok=(n,v,x)=>{out.push((v?'OK  ':'FAIL')+' '+n+(x?' :: '+x:''));};
 await p.evaluate(()=>{view('lt');});await p.waitForTimeout(800);
 await p.evaluate(()=>{ltUse('istifsar');});await p.waitForTimeout(1200);await p.evaluate(()=>{Object.assign(LDRAFT,{subj:'موضوع تجريبي للتنسيق',to:'مديرية التربية',greet:'تحية طيبة',body:'السطر الأول من الكتاب (أحمد علي) والكلام الطويل.\nالسطر الثاني هنا للتجربة'});render();});
 await p.waitForTimeout(1200);
 const sel=async(k,txt,txt2)=>p.evaluate(([k,txt,txt2])=>{const f=document.querySelector('#lprev [data-k="'+k+'"]');f.focus();const tw=document.createTreeWalker(f,NodeFilter.SHOW_TEXT);let a=null,b=null;while(tw.nextNode()){const t=tw.currentNode;if(!a&&t.nodeValue.includes(txt))a=[t,t.nodeValue.indexOf(txt)];const e=txt2||txt;if(t.nodeValue.includes(e))b=[t,t.nodeValue.indexOf(e)+e.length];}
  const r=document.createRange();r.setStart(a[0],a[1]);r.setEnd(b[0],b[1]);const s=getSelection();s.removeAllRanges();s.addRange(r);return r.toString()},[k,txt,txt2]);
 const click=async o=>{await p.waitForTimeout(150);await p.click('#fmt287 [data-o="'+o+'"]');await p.waitForTimeout(250);};
 console.log('sel',await sel('body','الأول'));
 ok('bar shown',await p.evaluate(()=>!document.getElementById('fmt287').hidden));
 await click('s+');await click('s+');await click('w');await click('cr');
 let st=await p.evaluate(()=>{const s=[...document.querySelectorAll('#lprev [data-k=body] span.fx')].map(e=>e.dataset.x+'|'+e.textContent);return {s,body:LDRAFT.body}});
 ok('body fx span',st.s.some(x=>/Cr/.test(x)&&/الأول/.test(x)&&/S1_3/.test(x)),JSON.stringify(st));
 // across paragraphs
 await sel('body','الطويل','الثاني');await click('u');
 st=await p.evaluate(()=>LDRAFT.body);ok('underline across paras',/⟦x:[^⟧]*U[^⟧]*⟧الطويل/.test(st)&&/⟦x:[^⟧]*U[^⟧]*⟧[^⟦]*الثاني/.test(st),st);
 const lines=st.split('\n');ok('tokens balanced per line',lines.every(l=>(l.match(/⟦x/g)||[]).length==(l.match(/⟦\/x⟧/g)||[]).length),JSON.stringify(lines));
 // parentheses auto-bold -> normal
 await sel('body','أحمد علي');await click('w');
 st=await p.evaluate(()=>{const e=[...document.querySelectorAll('#lprev [data-k=body] span.fx')].find(x=>/أحمد/.test(x.textContent));return e?getComputedStyle(e).fontWeight:'none'});ok('paren unbold',+st<600,st);
 await sel('subj','تجريبي');await click('s+');await click('cl');
 await sel('greet','طيبة');await click('i');
 st=await p.evaluate(()=>({subj:LDRAFT.subj,greet:LDRAFT.greet}));ok('subj/greet saved',/⟦x:/.test(st.subj)&&/⟦x:/.test(st.greet),JSON.stringify(st));
 // re-render and check no raw tokens visible
 await p.evaluate(()=>render());await p.waitForTimeout(800);
 st=await p.evaluate(()=>({raw:document.body.innerText.includes('⟦'),fx:document.querySelectorAll('#lprev span.fx').length,greet:(()=>{const e=document.querySelector('#lprev [data-k=greet] span.fx');return e?getComputedStyle(e).fontStyle:''})()}));
 ok('rerender: no raw tokens, spans kept',!st.raw&&st.fx>=5&&st.greet=='italic',JSON.stringify(st));
 // lx field: bar hidden
 const lx=await p.evaluate(async()=>{const f=document.querySelector('#lprev [data-k=no]');if(!f)return 'nofield';f.focus();await new Promise(r=>setTimeout(r,400));return document.getElementById('fmt287').hidden});ok('bar hidden in number field',lx===true,String(lx));
 // raster
 st=await p.evaluate(async()=>{try{const L=lRead();const pg=await lRaster70(L);return 'pages '+pg.length+' strip:'+lStrip70(L.body).includes('⟦')}catch(e){return 'ERR '+e}});ok('raster',/pages 1 strip:false/.test(st),st);
 // save & list
 st=await p.evaluate(async()=>{try{lSave();await new Promise(r=>setTimeout(r,1500));view('lt');await new Promise(r=>setTimeout(r,1000));const Lx=LET.find(x=>/تجريبي/.test(x.subj||'')&&/⟦x:U⟧/.test(x.body||''));return {raw:document.getElementById('main').innerText.includes('⟦'),n:LET.length,body:(Lx||{}).body}}catch(e){return 'ERR '+e}});ok('saved & list clean',st&&!st.raw&&st.n>=1&&/⟦x:/.test(st.body||''),JSON.stringify(st).slice(0,300));
 // reopen
 st=await p.evaluate(async()=>{view('l');await new Promise(r=>setTimeout(r,500));const L=LET.find(x=>/تجريبي/.test(x.subj||'')&&/⟦x:U⟧/.test(x.body||''));LSEL=L.id;LDRAFT=null;LTPLK=null;render();await new Promise(r=>setTimeout(r,1200));const lp=document.getElementById('lprev');return JSON.stringify({n:document.querySelectorAll('#lprev span.fx').length,lp:!!lp,raw:document.body.innerText.includes('⟦'),ld:!!LDRAFT,sel:LSEL,html:lp?lp.innerHTML.slice(0,0):'',t:document.getElementById('main').innerText.slice(0,200)})});ok('reopen keeps formatting',/"n":[5-9]/.test(st),st);
 // clear formatting whole body
 await p.evaluate(()=>{const f=document.querySelector('#lprev [data-k=body]');f.focus();const r=document.createRange();r.selectNodeContents(f);const s=getSelection();s.removeAllRanges();s.addRange(r);});await click('x');
 st=await p.evaluate(()=>LDRAFT.body);ok('clear',!/⟦x/.test(st),st);
 // word export no exception
 st=await p.evaluate(async()=>{const k=window.saveFile;let got=null;window.saveFile=async(n,b)=>{got=n+':'+(b&&b.size)};try{await lWord();}catch(e){return 'ERR '+e}finally{window.saveFile=k}return 'ok '+got});ok('word',/^ok/.test(st),st);
 ok('no page errors',!errs.length,JSON.stringify(errs.slice(0,5)));
 await b.close();})().catch(e=>{console.error("FATAL",e);process.exit(1)});
