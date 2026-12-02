const L=require('./lib.cjs');
(async()=>{const {b,p,errs}=await L.staff(+process.env.WD||1366);
 const out=[];process.on('exit',()=>console.log(out.join('\n')));const ok=(n,v,x)=>out.push((v?'OK  ':'FAIL')+' '+n+(x?' :: '+x:''));
 const id=process.env.FID||'fx_j_malak';
 await p.evaluate(id=>view(id),id);await p.waitForTimeout(4000);
 await p.waitForFunction(()=>document.querySelector('#fxv .dxpg'),null,{timeout:60000});
 await p.evaluate(()=>fxEdit());await p.waitForTimeout(1500);
 // pick a text cell with >=4 letters
 const k=await p.evaluate(()=>{const e=[...document.querySelectorAll('#fxv .dxpg [data-k][contenteditable]')].find(x=>/[ء-ي]{3,}\s+[ء-ي]{3,}/.test(x.textContent)&&!x.querySelector('[data-k]'));if(!e)return null;e.focus();const tw=document.createTreeWalker(e,NodeFilter.SHOW_TEXT);let t;while(tw.nextNode()){if(/[ء-ي]{3,}/.test(tw.currentNode.nodeValue)){t=tw.currentNode;break}}const m=t.nodeValue.match(/[ء-ي]{3,}/);const r=document.createRange();r.setStart(t,m.index);r.setEnd(t,m.index+m[0].length);getSelection().removeAllRanges();getSelection().addRange(r);return e.dataset.k+'|'+m[0]+'|'+e.textContent.slice(0,40)});
 console.log('cell',k); ok('cell found',!!k);
 const click=async o=>{await p.waitForTimeout(150);await p.click('#fmt287 [data-o="'+o+'"]');await p.waitForTimeout(300);};
 ok('bar shown (forms)',await p.evaluate(()=>!document.getElementById('fmt287').hidden&&document.getElementById('fmt287').dataset.t=='f'));
 await click('s+');await click('w');await click('cg');await click('acenter');
 const key=k.split('|')[0];
 let st=await p.evaluate(key=>{const D=fxDoc(FX.id),m=(D.ov||{})[fxSig(FX.o)]||{};return m[key]||''},key);
 ok('ov saved with span.fx',/class="fx"/.test(st)&&/fxa/.test(st),st.slice(0,200));
 // rebuild from scratch
 st=await p.evaluate(async key=>{FXB=null;FXP=null;const B=await fxBuild(FX.id,FX.o);const e=B.out.querySelector('[data-k="'+key+'"] span.fx');return e?e.getAttribute('style'):'none'},key);
 ok('rebuild keeps style',/1\.15em/.test(st)&&/font-weight/.test(st),st);
 // pdf
 st=await p.evaluate(async()=>{const k=window.saveFile;let got='';window.saveFile=async(n,b)=>{got=n+':'+(b&&b.size)};const sa=window.stAsk120;window.stAsk120=f=>f();try{fxDo('pdf');for(let i=0;i<120&&!got;i++)await new Promise(r=>setTimeout(r,500));}catch(e){return 'ERR '+e}finally{window.saveFile=k;window.stAsk120=sa}return got||'none'});
 ok('pdf',/:\d{4,}/.test(st),st);
 // clear
 await p.evaluate(key=>{const e=document.querySelector('#fxv [data-k="'+key+'"]');e.focus();const r=document.createRange();r.selectNodeContents(e);getSelection().removeAllRanges();getSelection().addRange(r);},key);
 await click('x');
 st=await p.evaluate(key=>{const D=fxDoc(FX.id),m=(D.ov||{})[fxSig(FX.o)]||{};return m[key]||''},key);
 ok('clear',!/class="fx"/.test(st)&&!/fxa/.test(st),st.slice(0,200));
 // leave edit -> bar hidden
 await p.evaluate(()=>fxEdit());await p.waitForTimeout(800);
 ok('bar hidden after edit',await p.evaluate(()=>document.getElementById('fmt287').hidden));
 ok('no page errors',!errs.length,JSON.stringify(errs.slice(0,5)));
 await b.close();})().catch(e=>{console.error('FATAL',e);process.exit(1)});
