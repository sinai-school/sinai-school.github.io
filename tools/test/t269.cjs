// v269: «حذف حسابي» — الحساب التجريبي (واجهة: الزر يظهر بملفي، الحذف يطلّعه والحساب يبقى) + طالب حقيقي (API: ينحذف والدخول بعده notreg)
const { chromium } = require('playwright'); const fs = require('fs');
const D = JSON.parse(fs.readFileSync(process.env.DUMP || '/home/claude/scratch/dump.json'));
const api = b => fetch('http://127.0.0.1:8787/', { method: 'POST', headers: { 'content-type': 'text/plain' }, body: JSON.stringify(b) }).then(r => r.json());
(async () => {
  const b = await chromium.launch(); const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await ctx.route(/sinai\.7svyn82yzr\.workers\.dev/, async r => { const u = new URL(r.request().url()); const resp = await fetch('http://127.0.0.1:8787' + u.pathname + u.search, { method: r.request().method(), headers: { 'content-type': 'text/plain' }, body: r.request().postDataBuffer() || undefined }); r.fulfill({ status: resp.status, headers: Object.fromEntries(resp.headers), body: Buffer.from(await resp.arrayBuffer()) }) });
  await ctx.route(/googleapis|gstatic|cdnjs|jsdelivr|unpkg/, r => r.abort());
  const p = await ctx.newPage(); const errs = []; p.on('pageerror', e => errs.push(e.message.slice(0, 200))); p.on('dialog', d => d.accept());
  await p.goto('http://127.0.0.1:8811/index.html', { waitUntil: 'load' }); await p.waitForTimeout(2500);
  await p.evaluate(() => lgPick('s')); await p.waitForTimeout(800);
  await p.fill('#lgu', 'test'); await p.fill('#lgp', '1234'); await p.click('#lgbtn'); await p.waitForTimeout(6000);
  await p.evaluate(() => { document.querySelectorAll('#nm206,.zoom,#pop204').forEach(e => e.remove()); PS.tab = 'f'; prender() }); await p.waitForTimeout(1200);
  const card = await p.evaluate(() => { const c = document.querySelector('#pmain .del269'); return c ? c.innerText.slice(0, 60) : null });
  console.log('card', card); await p.screenshot({ path: '/tmp/t269.png' });
  await p.evaluate(() => document.getElementById('del269b').click()); await p.waitForTimeout(3000);
  console.log('after demo delete', JSON.stringify(await p.evaluate(() => ({ stage: PS.stage, key: PS.key }))));
  const st = await api({ a: 'status', kind: 's', key: 'tst-s' }); console.log('demo acc kept', st.reg);
  // طالب حقيقي
  const a = D.acc.find(x => x.kind === 's' && x.nid && !/^tst-/.test(x.key));
  const l1 = await api({ a: 'login', kind: 's', key: a.key, phone: a.phone, nid: a.nid }); console.log('real login before', !!l1.ok || l1.err);
  const d = await api({ a: 'delme', kind: 's', key: a.key, phone: a.phone, nid: a.nid }); console.log('delme', JSON.stringify(d));
  const s2 = await api({ a: 'status', kind: 's', key: a.key }); console.log('real acc after', s2.reg);
  const l2 = await api({ a: 'login', kind: 's', key: a.key, phone: a.phone, nid: a.nid }); console.log('login after', l2.ok ? 'OK?!' : l2.err);
  const bad = await api({ a: 'delme', kind: 's', key: D.acc.find(x => x.kind === 's' && x.nid && x.key !== a.key && !/^tst-/.test(x.key)).key, phone: '07000000000', nid: '200000000000' }); console.log('delme wrong creds', JSON.stringify(bad));
  console.log('errs', JSON.stringify(errs)); await b.close();
})();
