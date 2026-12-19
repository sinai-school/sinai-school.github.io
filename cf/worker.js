/* خادم بوابة إعدادية سيناء للبنين على Cloudflare (D1)
 * نفس أوامر خادم Google Apps Script بالضبط، حتى التطبيق والنظام يشتغلون عليه بدون أي تغيير.
 * البيانات بقاعدة D1، والملفات الكبيرة مقسّمة قطع بجدول chunks. */
const J = { 'Content-Type': 'application/json; charset=utf-8', 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': 'GET,POST,OPTIONS', 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'no-referrer', 'Strict-Transport-Security': 'max-age=31536000; includeSubDomains', 'Cache-Control': 'no-store' };
const out = o => new Response(JSON.stringify(o), { headers: J });
const enc = new TextEncoder(), dec = new TextDecoder();
const now = () => new Date().toISOString();
const uid = () => crypto.randomUUID().replace(/-/g, '');
const CH = 400000;
let DB, ENV, ORIGIN, MEMO, HDR_ORIGIN = '';
/* v209: كاش عام قصير (يقلّل قراءات D1 — حد الخطة المجانية ٥ مليون صف/يوم) */
const GC = {}; const gcGet = (k, ttl) => { const e = GC[k]; return e && Date.now() - e.t < ttl ? e.v : null; }; const gcSet = (k, v) => (GC[k] = { t: Date.now(), v }, v); const gcDel = (...k) => k.forEach(x => delete GC[x]);

/* ---------- قاعدة البيانات ---------- */
const all = (q, ...a) => DB.prepare(q).bind(...a).all().then(r => r.results || []);
const one = (q, ...a) => DB.prepare(q).bind(...a).first();
const run = (q, ...a) => DB.prepare(q).bind(...a).run();
async function kvGet(k) { const r = await one('select v from kv where k=?', k); return r ? r.v : null; }
async function kvJ(k, d) { const v = await kvGet(k); if (v == null) return d; try { return JSON.parse(v); } catch (e) { return d; } }
const kvPut = (k, v) => run('insert into kv(k,v) values(?,?) on conflict(k) do update set v=excluded.v', k, typeof v === 'string' ? v : JSON.stringify(v));
/* نص كبير مقسّم قطع */
/* v207g: الصور والملفات الكبيرة (البوردات، صور القيد، صور الكتب والملاك) بقاعدة ثانية FDB — القاعدة الأساسية ما تتعبى */
/* v212: قواعد الملفات بالترتيب — إذا وحدة امتلأت (٥٠٠ م.ب) يكمل بالي بعدها (المجموع ٢ غيغا) */
const FDBS_ = () => [ENV.FDB, ENV.FDB2, ENV.FDB3, ENV.FDB4, ENV.FDB5, ENV.FDB6].filter(Boolean); /* v215: ٦ قواعد ملفات (٣ غيغا) */
/* v226: مرفقات التبليغات والبلاغات (f_cf…) چانت تنخزن بالقاعدة الأساسية — ٤ ملفات كبار (١٧–٢٨ م.ب) كبّروها من ١٠٥ إلى ١٧٤ م.ب خلال ٦ أيام
   (حدها ٥٠٠ م.ب، وإذا امتلأت يوكف حفظ النظام كله مثل 31/10). الجديد يروح لقواعد الملفات؛ القديم يبقى بمكانه وينقرأ منه. */
const BIGID_RE = /^(d_(archpart|qaidimg|mailimg|staffphoto|card277)\/|f_cf)/; /* v277: صور المستمسكات (الموحدة وجه/ظهر، السكن) بقواعد الملفات */
const big_ = id => !!(ENV && ENV.FDB) && BIGID_RE.test(String(id));
async function blobPut(id, s) {
  if (big_(id)) {
    s = String(s);
    /* FDB تمتلي؟ (حد ٥٠٠ م.ب) — يكمل بالقاعدة الثالثة FDB2 */
    for (const F of FDBS_()) {
      try {
        const st = [F.prepare('delete from chunks where id=?').bind(id)];
        for (let i = 0, n = 0; i < s.length || n === 0; i += CH, n++) st.push(F.prepare('insert into chunks(id,i,d) values(?,?,?)').bind(id, n, s.slice(i, i + CH)));
        for (let i = 0; i < st.length; i += 40) await F.batch(st.slice(i, i + 40));
        for (const G of FDBS_().filter(x => x !== F)) { try { await G.prepare('delete from chunks where id=?').bind(id).run(); } catch (e) { } }
        await run('delete from chunks where id=?', id); return;
      } catch (e) { if (!/maximum DB size|SQLITE_FULL/i.test(String(e))) throw e; try { await F.prepare('delete from chunks where id=?').bind(id).run(); } catch (x) { } }
    }
    throw new Error('storage full');
  }
  s = String(s); const st = [DB.prepare('delete from chunks where id=?').bind(id)];
  for (let i = 0, n = 0; i < s.length || n === 0; i += CH, n++) st.push(DB.prepare('insert into chunks(id,i,d) values(?,?,?)').bind(id, n, s.slice(i, i + CH)));
  for (let i = 0; i < st.length; i += 40) await DB.batch(st.slice(i, i + 40));
}
async function blobGet(id) {
  /* المرفقات القديمة بعدها بالقاعدة الأساسية: نسألها أول (استعلام واحد) قبل ما نلف على قواعد الملفات */
  if (/^f_cf/.test(String(id))) { const r0 = await all('select d from chunks where id=? order by i', id); if (r0.length) return r0.map(x => x.d).join(''); }
  if (big_(id)) for (const F of FDBS_()) { try { const r = (await F.prepare('select d from chunks where id=? order by i').bind(id).all()).results || []; if (r.length) return r.map(x => x.d).join(''); } catch (e) { } }
  const r = await all('select d from chunks where id=? order by i', id); return r.length ? r.map(x => x.d).join('') : null;
}
const blobDel = async id => { if (big_(id)) for (const F of FDBS_()) { try { await F.prepare('delete from chunks where id=?').bind(id).run(); } catch (e) { } } return run('delete from chunks where id=?', id); };
/* نقل الصور القديمة للقاعدة الثانية شوية شوية (كل دقيقة) */
async function mvblob_(n, force) {
  if (!ENV || !ENV.FDB) return { ok: 0, err: 'nofdb' };
  /* v209: الفحص القديم كان يقرأ جدول chunks كله كل دقيقة (٢ مليون صف/يوم). هسه بحث بالفهرس + يوكف إذا خلص النقل */
  if (!force) { const d = +(await kvGet('MVDONE') || 0); if (d && Date.now() - d < 6 * 36e5) return { ok: 1, moved: 0, left: 'done' }; }
  try { await ENV.FDB.prepare('create table if not exists chunks(id text, i integer, d text, primary key(id,i))').run(); } catch (e) { }
  const ids = [];
  for (const p of ['d_archpart/', 'd_qaidimg/', 'd_mailimg/', 'd_staffphoto/']) {
    if (ids.length >= (n || 8)) break;
    for (const r of await all("select distinct id from chunks where id >= ? and id < ? and i = 0 limit ?", p, p.slice(0, -1) + '0', (n || 8) - ids.length)) ids.push(r);
  }
  let moved = 0;
  for (const { id } of ids) {
    const rows = await all('select i,d from chunks where id=? order by i', id);
    try { await blobPut(id, rows.map(r => r.d).join('')); moved++; } catch (e) { return { ok: 0, err: String(e).slice(0, 120), moved }; }
  }
  if (!ids.length) await kvPut('MVDONE', String(Date.now()));
  return { ok: 1, moved, left: ids.length == (n || 8) ? 'more' : 'done' };
}

/* v242: حذف التبليغ يحذف مرفقاته — بس إذا ما يستعملها أي شي ثاني (تبليغ/بلاغ/إعدادات/ملف بوابة/ملف نظام)، وإلا تبقى. */
async function fUsed241_(id) {
  const x = await one("select (select count(*) from notes where instr(files,?1)>0 or instr(coalesce(title,'')||' '||coalesce(body,''),?1)>0) + (select count(*) from reports where instr(coalesce(files,''),?1)>0 or instr(coalesce(text,'')||' '||coalesce(reply,''),?1)>0) + (select count(*) from kv where instr(v,?1)>0) + (select count(*) from prof where instr(coalesce(json,''),?1)>0) + (select count(*) from ups where id=?1) n", id);
  if (!x || +x.n) return true;
  const y = await one("select count(*) n from chunks where id >= 'd_' and id < 'd`' and instr(d,?)>0", '/f/' + id);
  return !y || +y.n > 0;
}
async function fGc241_(ids) {
  const AL = new Set([...Object.keys(FALIAS226), ...Object.values(FALIAS226)]); let n = 0;
  for (const id of [...new Set((ids || []).map(String))]) {
    if (!/^cf[0-9a-zA-Z]{8,40}$/.test(id) || AL.has(id)) continue;
    try { if (await fUsed241_(id)) continue; await blobDel('f_' + id); await run('delete from files where id=?', id); n++; } catch (e) { }
  }
  return n;
}
/* v242: نقل المرفقات القديمة (f_cf…) من القاعدة الأساسية لقواعد الملفات بأمان: نسخ قطعة قطعة ← تحقق حرف بحرف ← بعدها بس يُحذف الأصل.
   طول النقل blobGet يقرأ الأصل أول (للـ f_cf)، فما ينقرأ ملف ناقص أبداً. خطوات صغيرة لكل طلب (حد استعلامات Workers). */
async function mvf241_(b) {
  const id = String(b.id || ''); if (!/^f_cf[0-9a-zA-Z]{8,40}$/.test(id)) return { err: 'id' };
  const FS = FDBS_(); if (!FS.length) return { err: 'nofdb' };
  const N = (await one('select count(*) n, coalesce(sum(length(d)),0) b from chunks where id=?', id)) || { n: 0, b: 0 };
  const st = String(b.st || 'copy'), from = Math.max(0, +b.from || 0), K = 6;
  const tk = 'MVF241_' + id;
  if (st === 'info') return { ok: 1, n: +N.n, b: +N.b, t: await kvGet(tk) };
  if (!+N.n) return { ok: 1, gone: 1 };
  if (st === 'copy') {
    let ti = +(await kvGet(tk) || -1);
    if (from === 0 || ti < 0) {
      /* أول قاعدة ملفات بيها مكان: نجرّب نكتب أول قطعة */
      ti = -1;
      for (let k = FS.length - 1; k >= 0; k--) { try { await FS[k].prepare('create table if not exists chunks(id text, i integer, d text, primary key(id,i))').run(); } catch (e) { } }
      for (let k = 0; k < FS.length; k++) { try { await FS[k].prepare('delete from chunks where id=?').bind(id).run(); const r = await one('select d from chunks where id=? and i=0', id); await FS[k].prepare('insert into chunks(id,i,d) values(?,?,?)').bind(id, 0, r.d).run(); ti = k; break; } catch (e) { if (!/maximum DB size|SQLITE_FULL/i.test(String(e))) return { err: String(e).slice(0, 160) }; try { await FS[k].prepare('delete from chunks where id=?').bind(id).run(); } catch (x) { } } }
      if (ti < 0) return { err: 'full' };
      await kvPut(tk, String(ti)); await kvPut('MVF241V_' + id, '0');
      return { ok: 1, next: 1, n: +N.n, t: ti };
    }
    const F = FS[ti]; if (!F) return { err: 'target' };
    const rows = await all('select i,d from chunks where id=? and i>=? and i<? order by i', id, from, from + K);
    try { for (const r of rows) await F.prepare('insert into chunks(id,i,d) values(?,?,?) on conflict(id,i) do update set d=excluded.d').bind(id, r.i, r.d).run(); }
    catch (e) { return { err: /maximum DB size|SQLITE_FULL/i.test(String(e)) ? 'full-mid' : String(e).slice(0, 160) }; }
    await kvPut('MVF241V_' + id, '0'); const nx = from + K; return { ok: 1, next: nx < +N.n ? nx : -1, n: +N.n, t: ti };
  }
  const ti = +(await kvGet(tk) || -1), F = FS[ti]; if (!F) return { err: 'notcopied' };
  if (st === 'verify') {
    const vk = 'MVF241V_' + id, done0 = +(await kvGet(vk) || 0);
    if (from !== 0 && from !== done0) return { ok: 0, why: 'order' };
    const a = await all('select i,d from chunks where id=? and i>=? and i<? order by i', id, from, from + K);
    const c = (await F.prepare('select i,d from chunks where id=? and i>=? and i<? order by i').bind(id, from, from + K).all()).results || [];
    if (a.length !== c.length) return { ok: 0, bad: from, why: 'count' };
    for (let j = 0; j < a.length; j++) if (+a[j].i !== +c[j].i || a[j].d !== c[j].d) return { ok: 0, bad: +a[j].i, why: 'data' };
    const nx = from + K; await kvPut(vk, String(Math.min(nx, +N.n))); return { ok: 1, next: nx < +N.n ? nx : -1, n: +N.n };
  }
  if (st === 'fin') {
    if (+(await kvGet('MVF241V_' + id) || 0) < +N.n) return { ok: 0, why: 'notverified' };
    /* فحص أخير بالعدد والطول قبل الحذف (التحقق حرف بحرف انسوى بخطوة verify) */
    const C = (await F.prepare('select count(*) n, coalesce(sum(length(d)),0) b from chunks where id=?').bind(id).first()) || {};
    if (+C.n !== +N.n || +C.b !== +N.b || !b.verified) return { ok: 0, why: 'mismatch', n: +N.n, b: +N.b, fn: +C.n, fb: +C.b };
    for (const G of FS) if (G !== F) { try { await G.prepare('delete from chunks where id=?').bind(id).run(); } catch (e) { } }
    await run('delete from chunks where id=?', id); await run('delete from kv where k in (?,?)', tk, 'MVF241V_' + id);
    const L = (await F.prepare('select count(*) n from chunks where id=?').bind(id).first()) || {}, M0 = await one('select count(*) n from chunks where id=?', id);
    return { ok: +L.n === +N.n && !+(M0 && M0.n) ? 1 : 0, moved: 1, b: +N.b };
  }
  return { err: 'st' };
}

/* ---------- أدوات ---------- */
const ar2en = x => String(x || '').replace(/[٠-٩]/g, c => c.charCodeAt(0) - 1632);
function phone_(x) { let d = ar2en(x).replace(/\D/g, '').slice(-10); return d.length === 10 && d[0] === '7' ? '0' + d : ''; }
function nid_(x) { const d = ar2en(x).replace(/\D/g, ''); return /^(19|20)\d{10}$/.test(d) ? d : ''; }
const cid_ = b => String(b.cid || '').replace(/[^A-Za-z0-9_-]/g, '').slice(0, 24);
/* المرفقات المرفوعة لهذا الخادم: نضيف رابطها المباشر حتى تنفتح وتنعرض (صور/ملفات) */
const fu_ = L => (L || []).map(f => f && !f.u && /^cf[A-Za-z0-9_-]+$/.test(String(f.id || '')) && ORIGIN ? Object.assign({}, f, { u: ORIGIN + '/f/' + f.id }) : f);
const fl_ = s => { try { return s ? JSON.parse(String(s)) : []; } catch (e) { return []; } };
const b64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 32768) s += String.fromCharCode.apply(null, u8.subarray(i, i + 32768)); return btoa(s); };
const unb64 = s => { const t = atob(String(s || '')); const a = new Uint8Array(t.length); for (let i = 0; i < t.length; i++) a[i] = t.charCodeAt(i); return a; };
const cat = (...a) => { const n = a.reduce((s, x) => s + x.length, 0), o = new Uint8Array(n); let p = 0; for (const x of a) { o.set(x, p); p += x.length; } return o; };
async function hmac(key, msg) { const k = await crypto.subtle.importKey('raw', key, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']); return new Uint8Array(await crypto.subtle.sign('HMAC', k, msg)); }
async function md5_(s) { const d = new Uint8Array(await crypto.subtle.digest('MD5', enc.encode(String(s)))); return [...d].map(b => b.toString(16).padStart(2, '0')).join(''); }
async function gz(u8) { return new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer()); }
async function gunz(u8) { return new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()); }

/* ---------- الإعدادات ---------- */
async function secret_() { if (MEMO.sec === undefined) MEMO.sec = await kvGet('SECRET'); return MEMO.sec; }
let G_PRIV = null, E202 = 0;
async function private_() {
  if (MEMO.priv) return MEMO.priv;
  const pv = (await kvGet('PRIVV')) || '0';
  if (G_PRIV && G_PRIV.v === pv) return MEMO.priv = G_PRIV.P;
  const P0 = await private0_(); G_PRIV = { v: pv, P: P0 }; return P0;
}
async function private0_() {
  const P = await kvJ('priv', null) || { s: {}, t: {} }, X = await kvJ('privx', {});
  for (const k of ['s', 't']) { P[k] = P[k] || {}; for (const id in (X[k] || {})) if (!P[k][id]) P[k][id] = X[k][id]; }
  /* v268: حساب الطالب التجريبي (tst-s) لمراجعة آبل — بيانات تجريبية تنضاف وقت القراءة (ما تنحفظ بـ priv)، وكل العدادات/القوائم تتخطى tst-. يتطفّى بـ kv RVW268=0 */
  try { if ((await kvGet('RVW268')) !== '0') P.s[TST_S] = await tstPS206_(); } catch (e) { }
  try { await ga244Apply_(P); } catch (e) { }
  return MEMO.priv = P;
}
/* v246: «تكليف بإدخال الدرجات» — مدرس يدخل درجات مادة بشعبة مو مسندة إله بالجدول الأسبوعي (الجدول ما يتغيّر).
   kv GA244 = [[مفتاح المدرس, المادة, الشعبة], …] — يندمج وقت القراءة (push217/privLite242_ ما يمسحونه). */
async function ga244_() { const L = await kvJ('GA244', []); return Array.isArray(L) ? L.filter(r => Array.isArray(r) && r[0] && r[1] && r[2]).map(r => [String(r[0]), String(r[1]), String(r[2])]) : []; }
async function ga244Apply_(P) {
  const GA = await ga244_(); if (!GA.length || !P || !P.t || !P.s) return;
  for (const [k, sj, sec] of GA) {
    const o = P.t[k]; if (!o || typeof o !== 'object') continue;
    o.ga = (o.ga || []).filter(x => !(x[0] === sj && x[1] === sec)).concat([[sj, sec]]);
    const secs = Array.isArray(o.secs) ? o.secs.slice() : []; if (!secs.includes(sec)) secs.push(sec); o.secs = secs;
    const have = new Set(o.studs || []), add = [];
    for (const id in P.s) { if (/^tst-/.test(id)) continue; const q = P.s[id]; if (q && q.s === sec && !have.has(id)) add.push([id, q.n || '', sec]); }
    if (add.length) { o.studs = (o.studs || []).concat(add.map(x => x[0])); o.studs2 = (o.studs2 || []).concat(add); }
  }
}
const privBump_ = () => kvPut('PRIVV', uid().slice(0, 10)).then(() => { G_PRIV = null; MEMO.priv = null; });
async function gas_(body) {
  const u = await kvGet('GAS'); if (!u) return null;
  try { const r = await fetch(u, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(body), redirect: 'follow' }); return JSON.parse(await r.text()); } catch (e) { return null; }
}

/* ---------- الحسابات والملفات الشخصية ---------- */
const accGet_ = (kind, key) => one('select * from acc where kind=? and key=?', String(kind), String(key));
/* v204i: حساب انحذف (أو انسجل عليه غير صاحبه): صورته ومعلوماته ورقم بطاقته القديمة تنمسح حتى ما تطلع لصاحب الحساب الحقيقي */
async function wipeProf_(kind, key) {
  const q = await one('select json,photo from prof where kind=? and key=?', kind, key); if (!q) return;
  if (q.photo && q.photo !== 'gas') await blobDel('ph_' + q.photo);
  try { const j = JSON.parse(q.json || '{}'); for (const sd of ['f', 'b', 'r']) { const id = String(j['c277' + sd] || '').split('|')[0]; if (id) await blobDel('d_card277/' + id); } } catch (e) { } /* v277 */
  /* رقم البطاقة اللي كتبه المسجّل القديم ما ينحسب «الصحيح» — المعتمد بس من سجلات المدرسة أو تصحيح الإدارة (NIDFIX) */
  await run("update prof set json='{}',photo='',status='',updated=? where kind=? and key=?", now(), kind, key);
}
async function profGet_(kind, key) { return one('select json,photo,status,updated,name from prof where kind=? and key=?', kind, key); }
async function profPut_(p) {
  await run('insert into prof(kind,key,name,json,photo,updated,status) values(?,?,?,?,?,?,?) on conflict(kind,key) do update set name=excluded.name,json=excluded.json,photo=excluded.photo,updated=excluded.updated,status=excluded.status',
    p.kind, p.key, p.name || '', p.json || '{}', p.photo || '', p.updated || now(), p.status || '');
}
const FK220 = 'f220_';
async function tooMany_(kind, key) { const r = await one('select n,exp from fails where k=?', FK220 + kind + '_' + key); return r && r.exp > Date.now() && r.n >= 8; }
async function fail_(k, ttl) {
  if (RL215IP && !String(k).startsWith('ip_')) { try { await fail_('ip_' + RL215IP, 3600); } catch (e) { } } const r = await one('select n,exp from fails where k=?', k); const n = r && r.exp > Date.now() ? r.n + 1 : 1; await run('insert into fails(k,n,exp) values(?,?,?) on conflict(k) do update set n=excluded.n,exp=excluded.exp', k, n, Date.now() + ttl * 1000); return n; }
/* v220c: كل أرقام البطاقة المعروفة للشخص (تصحيح الإدارة، سجلات المدرسة، الاستمارة) — أي واحد منها يفتح الحساب.
   قبل: رقم واحد بس (الأول)، فإذا سجلات المدرسة بيها رقم قديم والإدارة صححته، صاحب الرقم الصحيح ينرفض. */
async function nidsOf_(kind, key, a) {
  const S = new Set(), add = v => { const n = nid_(v); if (n) S.add(n); };
  add((await kvJ('NIDFIX', {}))[kind + ':' + key]);
  const pv = ((await private_())[kind] || {})[key] || {};
  add(pv.pre && pv.pre.nid); add(pv.nid2); add(pv.nid); add(pv.pre && pv.pre.nid2);
  /* v220g (طلب المستخدم): الرقم اللي سجّل بيه صاحب الحساب أول مرة يبقى مقبول دائماً، وأي تصحيح تسويه الإدارة
     بملف الطالب/المدرس ينقبل بالثواني — لأن rev216_ يكتبه بمعلومات البوابة (prof) أول ما ينحفظ، بدون انتظار نسخة «الخاص». */
  if (!a) a = await accGet_(kind, key);
  if (a && a.nid) add(a.nid);
  const pr = await profGet_(kind, key);
  if (pr) { try { add(JSON.parse(pr.json || '{}').nid); } catch (e) {} }
  try { add(((await kvJ('NIDDOC', {}))[kind + ':' + key])); } catch (e) {}
  return S;
}
async function nidOf_(kind, key, a) {
  const fx = (await kvJ('NIDFIX', {}))[kind + ':' + key]; if (nid_(fx)) return nid_(fx);
  const pv = ((await private_())[kind] || {})[key] || {};
  const s = nid_(pv.pre && pv.pre.nid) || nid_(pv.nid2); if (s) return s;
  if (a && a.nid) return a.nid;
  const pr = await profGet_(kind, key);
  if (pr) { try { const n = nid_(JSON.parse(pr.json || '{}').nid); if (n) return n; } catch (e) {} }
  return '';
}
async function auth_(b) {
  const kind = String(b.kind), key = String(b.key), a = await accGet_(kind, key);
  if (!a) return { err: 'notreg' };
  if (await tooMany_(kind, key)) return { err: 'locked' };
  if (a.phone !== phone_(b.phone)) { await fail_(FK220 + kind + '_' + key, 900); return { err: 'wrong' }; }
  /* حساب منقول من خادم Google وما عنده رقم بطاقة مثبّت هنا: خادم Google يتحقق منه أول مرة */
  if (!a.nid && !((await private_())[kind] || {})[key] && await kvGet('GAS')) {
    const r = await gas_({ a: 'login', kind, key, phone: b.phone, nid: b.nid, pid: 'none' });
    if (r && /^(wrong|wrongnid|locked|neednid)$/.test(r.err || '')) { if (r.err !== 'neednid') await fail_(FK220 + kind + '_' + key, 900); return { err: r.err }; }
    if (r && r.ok) {
      if (r.private && Object.keys(r.private).length) { const X = await kvJ('privx', {}); (X[kind] = X[kind] || {})[key] = r.private; await kvPut('privx', X); await privBump_(); }
      const g0 = nid_(b.nid); if (g0) { await accNid_(kind, key, g0); a.nid = g0; }
    }
  }
  const g = nid_(b.nid); if (!g) return { err: 'neednid' };
  const T = await nidsOf_(kind, key, a);
  if (T.size && !T.has(g)) { await fail_(FK220 + kind + '_' + key, 900); return { err: 'wrongnid' }; }
  return { a, kind, key, bind: a.nid !== g ? g : '' };
}
const accNid_ = (kind, key, nid) => run('update acc set nid=?,updated=? where kind=? and key=?', nid, now(), kind, key);
/* إذا الإدارة بعد ما رفعت بيانات هذا الشخص للخادم الجديد: نجيبها مرة وحدة من خادم Google */
async function privHeal_(x, b) {
  const P = await private_();
  if ((P[x.kind] || {})[x.key]) return;
  const r = await gas_({ a: 'login', kind: x.kind, key: x.key, phone: b.phone, nid: b.nid, pid: 'none' });
  if (r && r.ok && r.private && Object.keys(r.private).length) {
    const X = await kvJ('privx', {}); (X[x.kind] = X[x.kind] || {})[x.key] = r.private; await kvPut('privx', X); await privBump_();
    (P[x.kind] = P[x.kind] || {})[x.key] = r.private;
  }
}

/* ---------- الصور والمرفقات ---------- */
async function photo_(id) { if (!id) return ''; return (await blobGet('ph_' + id)) || ''; }
async function storeFile_(name, mime, d) {
  const id = 'cf' + uid().slice(0, 22), raw = Math.floor(String(d).length * 3 / 4);
  await blobPut('f_' + id, d);
  await run('insert into files(id,n,m,s,at) values(?,?,?,?,?)', id, name, mime, raw, now());
  return { n: name, m: mime, id, s: raw, u: ORIGIN + '/f/' + id };
}
async function files_(arr, R) {
  for (const x of (arr || [])) {
    try {
      const d = String(x.d || ''); if (!d || d.length > 11500000) continue;
      R.out.push(await storeFile_(String(x.n || 'ملف').replace(/[\/\\]/g, '-').slice(0, 120), String(x.m || 'application/octet-stream'), d)); R.n++;
    } catch (e) { R.err.push(String(x && x.n || '') + ': ' + String(e).slice(0, 120)); }
  }
}
async function upList_(L, R) {
  for (const x of (L || []).slice(0, 300)) {
    const id = String(x && x.id || '').replace(/[^A-Za-z0-9_-]/g, '');
    const ok = id && await one('select id from ups where id=? and exp>?', id, Date.now());
    if (!ok) { R.err.push(String(x && x.n || '') + ': upload'); continue; }
    R.out.push({ n: String(x.n || 'ملف').slice(0, 120), m: String(x.m || '').slice(0, 100), id, s: +x.s || 0, u: ORIGIN + '/f/' + id }); R.n++;
  }
}
async function allFiles_(b) { const R = { out: [], n: 0, err: [] }; await files_(b.files, R); await upList_(b.fl, R); return R; }
/* رفع ملف مرفق: ينحفظ بالدرايف مثل قبل (عن طريق خادم Google)، وإذا ما رد ينحفظ هنا */
async function upOne_(b) {
  const d = String(b.d || ''); if (!d) return { err: 'file' };
  if (d.length > 36000000) return { err: 'big' };
  const name = String(b.n || 'ملف').replace(/[\/\\]/g, '-').slice(0, 120), mime = String(b.m || 'application/octet-stream').slice(0, 100);
  const f = await storeFile_(name, mime, d);
  await run('insert or replace into ups(id,exp) values(?,?)', f.id, Date.now() + 6 * 3600e3);
  return { ok: 1, f };
}

/* ---------- التبليغات ---------- */
/* v234: قراءة «seen» و«notes» تدريجياً — كانت تُقرأ كاملة (٦ آلاف صف) مئات المرات يومياً وتأكل ثلث حد القراءات المجاني (٥ مليون/يوم).
   الآن: صف واحد (أكبر رقم) لمعرفة الجديد، ثم الصفوف الجديدة فقط؛ وقراءة كاملة كل ساعة احتياطاً. */
let G_SE234 = null, G_NT234 = null;
/* v303: الخادم يفتح نسخاً جديدة كثيرة (isolates) وكل نسخة جديدة كانت تقرأ جدولي notes وseen كاملين (١٤‏/‏١٢: ٧٤٦ مرة ≈ ٩٢٠ ألف صف).
   الآن: لقطة بذاكرة Cloudflare المؤقتة (Cache API، مجانية) تبدأ منها النسخة الجديدة ثم تقرأ الجديد فقط. */
const snap303Get_ = async k => { try { const r = await caches.default.match('https://sinai.cache/' + k); return r ? await r.json() : null; } catch (e) { return null; } };
const snap303Put_ = (k, v) => { try { const p = caches.default.put('https://sinai.cache/' + k, new Response(JSON.stringify(v), { headers: { 'content-type': 'application/json', 'cache-control': 'max-age=3600' } })); if (CTX303 && CTX303.waitUntil) CTX303.waitUntil(p.catch(() => { })); else p.catch(() => { }); } catch (e) { } };
let CTX303 = null;
async function seenAll_() {
  const c = gcGet('seen', 30000); if (c) return c;
  const m = await one('select max(rowid) m from seen'), mx = +(m && m.m || 0);
  let G = G_SE234;
  if (!G) { const S = await snap303Get_('se303'); if (S && S.mx <= mx && Date.now() - S.full < 3600e3 && Array.isArray(S.L)) G = S; }
  if (!G || mx < G.mx || Date.now() - G.full > 3600e3) { G = { mx, full: Date.now(), L: await all("select id,kind,key from seen where key not like 'tst-%' and rowid<=?", mx) }; snap303Put_('se303', G); }
  else if (mx > G.mx) { G.L = G.L.concat(await all("select id,kind,key from seen where rowid>? and rowid<=? and key not like 'tst-%'", G.mx, mx)); G.mx = mx; }
  G_SE234 = G;
  return gcSet('seen', G.L.slice());
}
const notesDel234_ = async () => { MEMO.notes = null; try { gcDel('notes'); } catch (e) { } G_NT234 = null; try { await kvPut('NOTESV', String(Date.now())); } catch (e) { } };
async function notesAll_() {
  if (MEMO.notes) return MEMO.notes;
  const c = gcGet('notes', 15000); if (c) return MEMO.notes = c;
  const m = await one('select max(seq) m from notes'), mx = +(m && m.m || 0), v = String((await kvGet('NOTESV')) || '0');
  let G = G_NT234;
  if (!G) { const S = await snap303Get_('nt303'); if (S && S.v === v && S.mx <= mx && Date.now() - S.full < 3600e3 && Array.isArray(S.L)) G = S; }
  if (!G || G.v !== v || mx < G.mx || Date.now() - G.full > 3600e3) { G = { v, mx, full: Date.now(), L: await all('select * from notes where seq<=? order by seq', mx) }; snap303Put_('nt303', G); }
  else if (mx > G.mx) { G.L = G.L.concat(await all('select * from notes where seq>? and seq<=? order by seq', G.mx, mx)); G.mx = mx; }
  G_NT234 = G;
  const R = G.L;
  return MEMO.notes = gcSet('notes', R.map(n => ({ id: String(n.id), scope: n.scope, target: n.target, from: n.frm, title: n.title, body: n.body, date: n.date, cat: n.cat || 'adm', files: fu_(fl_(n.files)) })));
}
/* v298: نطاق grd — صف كامل («الرابع العلمي») أو عدة شعب مفصولة بـ + بتبليغ واحد */
const grdHit_ = (t, secs) => String(t || '').split('+').some(g => g && secs.some(x => x === g || String(x).startsWith(g + ' ')));
async function notesFor_(kind, key, secs, pub) {
  const o = [];
  for (const n of await notesAll_()) {
    const t = n.target, sc = n.scope;
    const ok = sc === 'all' || (sc === 'allS' && kind === 's') || (sc === 'allT' && kind === 't') || (sc === 'sec' && kind === 's' && secs.includes(t)) || (sc === 'grd' && kind === 's' && grdHit_(t, secs)) || (!pub && sc === 'one' && t === kind + ':' + key)
      || (sc === 'exg' && kind === 's' && String(t || '').split('|').some(g => g && secs.some(x => x === g || String(x).startsWith(g + ' ')))) || (!pub && sc === 'exs' && kind === 's' && String(t || '').split('|').includes(key));
    if (ok) o.push({ id: n.id, from: n.from, title: n.title, body: n.body, date: n.date, cat: n.cat, files: n.files || [] });
  }
  const sn = new Set, r = [];
  for (const n of o.reverse()) { const k = [n.from, n.title, n.body, (n.files || []).length].join('|'); if (sn.has(k)) continue; sn.add(k); r.push(n); }
  return r.slice(0, 150);
}
const noteAdd_ = async o => { const r = await run('insert into notes(id,scope,target,frm,title,body,date,cat,files) values(?,?,?,?,?,?,?,?,?)', o.id, o.scope, o.target, o.from, o.title, o.body, o.date, o.cat, o.files); MEMO.notes = null; gcDel('notes'); try { await pushNote205_(o); } catch (e) { } return r; };
const noteHas_ = async id => !!id && !!(await one('select id from notes where id=?', id));
const GMFROM298 = 'مدير المدرسة — ';
const GMFROM300 = 'إدارة المدرسة — '; const gmFrom300_ = k => k === 'st001' ? GMFROM298 : GMFROM300; /* v300: غير مدير المدرسة (مثل المعاون) بـ GV257 يظهر «إدارة المدرسة — الاسم» */
async function sentFor_(name) {
  name = String(name || '').replace(/\s+/g, ' ').trim(); if (!name) return [];
  /* v302: كان يقرأ جدولي seen وnotes كاملين لكل مدرس مع كل فحص للبوابة (كل بضع ثوانٍ) — أكبر سبب لنفاد حد القراءات اليومي
     (١٣‏/‏١٢: ٢٫٥ مليون صف من seen وحده). الآن: تبليغات هذا المدرس فقط (فهرس notes_frm) ومشاهداتها فقط (المفتاح الأساسي لـ seen). */
  const ck = 'sent302|' + name, c0 = gcGet(ck, 20000); if (c0) return c0;
  const P = await private_(), M = {}, MT = {};
  /* v303: «or» كان يمنع الفهرس فيقرأ جدول التبليغات كله (١٥‏/‏١٢: ٨٣٠ ألف صف) — ثلاث قراءات بالفهرس (frm,seq) */
  const C303 = 'select id,scope,target,frm,title,date,cat,files,seq from notes where frm=? ';
  const NR = [].concat(await all(C303 + "and cat='tch' order by seq desc limit 40", name), await all(C303 + 'order by seq desc limit 40', GMFROM298 + name), await all(C303 + 'order by seq desc limit 40', GMFROM300 + name))
    .sort((a, b) => b.seq - a.seq).slice(0, 40);
  const ids = NR.map(n => String(n.id));
  for (let i = 0; i < ids.length; i += 40) {
    const part = ids.slice(i, i + 40);
    for (const r of await all('select id,kind,key from seen where id in (' + part.map(() => '?').join(',') + ")", ...part)) { if (/^tst-/.test(r.key)) continue; const X = r.kind === 's' ? M : r.kind === 't' ? MT : null; if (X) (X[r.id] = X[r.id] || []).push(r.key); }
  }
  const cnt = {}; for (const k in (P.s || {})) { if (/^tst-/.test(k)) continue; const v = P.s[k] || {}; for (const s of (v.secs || (v.s ? [v.s] : []))) cnt[s] = (cnt[s] || 0) + 1; }
  const secsOf = k => { const v = (P.s || {})[k] || {}; return v.secs || (v.s ? [v.s] : []); };
  const stuIds = Object.keys(P.s || {}).filter(k => !/^tst-/.test(k)), tchN = Object.keys(P.t || {}).filter(k => !/^tst-/.test(k)).length;
  const o = [];
  for (const r0 of NR.slice().reverse()) {
    const n = { id: String(r0.id), scope: r0.scope, target: r0.target, from: r0.frm, title: r0.title, date: r0.date, cat: r0.cat || 'adm', files: fl_(r0.files) };
    const fr = String(n.from || '').replace(/\s+/g, ' ').trim(), gm = fr === GMFROM298 + name || fr === GMFROM300 + name; /* v298: تبليغات مدير المدرسة */
    if (!gm && (fr !== name || n.cat !== 'tch')) continue;
    const sc = n.scope, tg = String(n.target || '');
    const who = (M[n.id] || []).concat(sc === 'all' || sc === 'allT' || (sc === 'one' && /^t:/.test(tg)) ? (MT[n.id] || []) : []);
    o.push({ id: n.id, title: n.title, date: n.date, scope: n.scope, target: n.target, nf: (n.files || []).length, n: who.length, tot: sc === 'one' ? 1 : sc === 'sec' ? (cnt[tg] || 0) : sc === 'grd' ? stuIds.filter(k => grdHit_(tg, secsOf(k))).length : (sc === 'allS' ? stuIds.length : sc === 'allT' ? tchN : sc === 'all' ? stuIds.length + tchN : 0), who: who.slice(0, 200) });
  }
  return gcSet(ck, o.reverse().slice(0, 40));
}
/* v204j: طالب ما عنده رقم بطاقة بسجلات المدرسة — حسابه «بانتظار تأكيد الإدارة»: يسجّل ويكمّل معلوماته،
   بس درجاته ونتائجه وتبليغاته الخاصة ما توصله لحد ما الإدارة تأكد رقم بطاقته (NIDFIX) */
const schoolNid_ = (F, P, kind, key) => { const fx = nid_(F[kind + ':' + key]); if (fx) return fx; const pv = (P[kind] || {})[key] || {}; return nid_(pv.pre && pv.pre.nid) || nid_(pv.nid2) || ''; };
async function unv_(kind, key) { if (kind !== 's') return false; return !schoolNid_(await kvJ('NIDFIX', {}), await private_(), kind, key); }
/* v301: نسخة الصفحة لكل حساب بوابة (تشخيص من ما تطلعله صفحة رفع المستمسكات) — كتابة بالأكثر كل ٣٠ دقيقة لكل حساب */
const PV301 = new Map();
async function pver301_(y, b) {
  const v = String((b && b.pv) || 'old').slice(0, 40), k = y.kind + '|' + y.key, t = Date.now(), o = PV301.get(k);
  if (o && o.v === v && t - o.t < 1800000) return; PV301.set(k, { v, t });
  await run('create table if not exists pver (kind text, key text, v text, ua text, at integer, primary key(kind,key))');
  await run('insert into pver(kind,key,v,ua,at) values(?,?,?,?,?) on conflict(kind,key) do update set v=excluded.v,ua=excluded.ua,at=excluded.at', y.kind, y.key, v, String((b && b.ua) || '').slice(0, 40), t);
}
async function rv301_() {
  const rv = await rv277_(); const A = await all("select kind,key from acc where kind in ('s','t') and key not like 'tst-%'");
  let PV = []; try { PV = await all('select kind,key,v,ua,at from pver'); } catch (e) { }
  const pm = new Map(PV.map(r => [r.kind + '|' + r.key, r]));
  const P = await private_(); const out = { rv, acc: A.length, done: 0, need: 0, needBy: {}, needVer: {}, doneVer: {}, needSeen7: 0 };
  for (const a of A) {
    if (a.kind === 's' && P.s && P.s[a.key] && P.s[a.key].x) continue;
    const pr = await profGet_(a.kind, a.key); let j = {}; try { j = JSON.parse((pr && pr.json) || '{}'); } catch (e) { }
    const miss = []; if (!(pr && pr.photo)) miss.push('ph'); for (const sd of ['f', 'b', 'r']) if (!String(j['c277' + sd] || '').split('|')[0]) miss.push('c' + sd);
    if (!(rv && j.rv277at && String(j.rv277at) >= rv && j.v3 === '1')) miss.push('rv');
    const r = pm.get(a.kind + '|' + a.key), ver = r ? (r.v === 'old' ? 'old' : r.v.replace(/-.*/, '')) + '|' + (r.ua || '') : 'none';
    if (miss.length) { out.need++; for (const m of miss) out.needBy[m] = (out.needBy[m] || 0) + 1; out.needVer[ver] = (out.needVer[ver] || 0) + 1; if (r && Date.now() - r.at < 7 * 864e5) out.needSeen7++; }
    else { out.done++; out.doneVer[ver] = (out.doneVer[ver] || 0) + 1; }
  }
  return out;
}
async function gate_(o, x) {
  if (!(await unv_(x.kind, x.key))) return o;
  const pv = o.private || {};
  o.unv = 1; o.private = { n: pv.n, s: pv.s, secs: pv.secs };
  o.notes = await notesFor_(x.kind, x.key, pv.secs || (pv.s ? [pv.s] : []), 1);
  o.tg = []; if (Array.isArray(o.ex)) o.ex = o.ex.filter(t => !t.mine);
  return o;
}
/* ---------- v277 (2026-11-27): مراجعة المعلومات + صور المستمسكات ----------
   kv RV277 = وقت بدء الحملة (فارغ = متوقفة). الحساب يُعدّ «راجع» إذا حفظ معلوماته بعد هذا الوقت (rv277at من الخادم).
   الصور: c277f (الموحدة — الوجه)، c277b (الموحدة — الظهر)، c277r (بطاقة السكن — الوجه) — «id|وقت» بملف البوابة،
   والصورة نفسها بقواعد الملفات (d_card277/<id>) — ما تثقّل القاعدة الأساسية. تُقرأ لصاحبها ولمدير النظام فقط. */
const C277 = { f: 1, b: 1, r: 1 };
async function rv277_() { const v = gcGet('rv277', 30000); if (v != null) return v; return gcSet('rv277', String((await kvGet('RV277')) || '')); }
function rv277Mark_(cur, before, info, rv) {
  const skip = /^(at|v3|mother|dob|area|c277[fbr]|rv277.*)$/;
  const fresh = !(String(before.rv277at || '') >= rv);
  const ch = new Set(fresh ? [] : String(before.rv277k || '').split(',').filter(Boolean));
  if (before.v3 !== '1') cur.rv277new = '1'; else if (fresh) delete cur.rv277new;
  for (const k of Object.keys(info)) { if (skip.test(k)) continue; if (String(before[k] == null ? '' : before[k]).trim() !== String(cur[k] == null ? '' : cur[k]).trim()) ch.add(k); }
  cur.rv277at = now(); cur.rv277k = [...ch].slice(0, 60).join(',');
}
/* v277d: تنبيه شخصي (scope one + إشعار) لكل حساب ما أكمل المراجعة/الصور — بدفعات (off/lim)، dry يرجع العدد بس */
async function rvNag277_(b) {
  const rv = await rv277_(); if (!rv) return { err: 'off' };
  const P = await private_(), tag = String(b.tag || 'x').replace(/[^\w]/g, '').slice(0, 12);
  const A = await all('select kind,key from acc where kind in (\'s\',\'t\') order by kind,key');
  const F = {}; for (const r of await all('select kind,key,json,photo from prof where kind in (\'s\',\'t\')')) F[r.kind + ':' + r.key] = r;
  const L = [];
  for (const a of A) {
    if (/^tst-/.test(a.key)) continue; if (a.kind === 's' && !(P.s || {})[a.key]) continue;
    const r = F[a.kind + ':' + a.key] || {}; let j = {}; try { j = JSON.parse(r.json || '{}'); } catch (e) { }
    const M = [];
    if (!r.photo) M.push('الصورة الشخصية');
    if (!String(j.c277f || '').split('|')[0]) M.push('صورة البطاقة الموحدة (الوجه)');
    if (!String(j.c277b || '').split('|')[0]) M.push('صورة البطاقة الموحدة (الظهر)');
    if (!String(j.c277r || '').split('|')[0]) M.push('صورة بطاقة السكن (الوجه)');
    if (!(j.rv277at && String(j.rv277at) >= rv && j.v3 === '1')) M.push('مراجعة معلوماتك ثم الضغط على «حفظ المعلومات»');
    if (M.length) L.push({ a, M });
  }
  if (b.dry) return { ok: 1, n: L.length, s: L.filter(x => x.a.kind === 's').length, t: L.filter(x => x.a.kind === 't').length };
  const off = +b.off || 0, lim = Math.min(120, +b.lim || 80); let sent = 0;
  for (const { a, M } of L.slice(off, off + lim)) {
    const nid = 'rn' + tag + a.kind + a.key; if (await one('select id from notes where id=?', nid)) continue;
    await noteAdd_({ id: nid, scope: 'one', target: a.kind + ':' + a.key, from: 'إدارة المدرسة', title: 'تنبيه مهم جداً: أكمل معلوماتك وصورك الآن', body: 'صفحتك في البوابة مغلقة (الدرجات والجداول والتبليغات وغيرها) لأنه بقي عليك:\n' + M.map(x => '• ' + x).join('\n') + '\n\nافتح البوابة الآن وأكمل كل ما سبق، ثم اضغط «حفظ المعلومات». تُفتح صفحتك تلقائياً فور الإكمال. إكمال المعلومات والصور إلزامي للجميع.', date: now(), cat: 'adm', files: '' });
    sent++;
  }
  return { ok: 1, n: L.length, sent, next: off + lim < L.length ? off + lim : 0 };
}
/* v277e: صور المستمسكات المرفوعة قبل القص التلقائي على البطاقة (بدون علامة |d) تنشال (تنحفظ c277x_old) ويُطلب رفعها من جديد */
async function rvReup277_(b) {
  const R = await all("select kind,key,json from prof where kind in ('s','t') and json like '%c277%'"), out = [];
  for (const r of R) {
    let j = {}; try { j = JSON.parse(r.json || '{}'); } catch (e) { continue; }
    const bad = ['f', 'b', 'r'].filter(sd => { const v = String(j['c277' + sd] || ''); return v.split('|')[0] && v.split('|')[2] !== 'd'; });
    if (!bad.length) continue;
    out.push(r.kind + ':' + r.key);
    if (b.dry) continue;
    for (const sd of bad) { j['c277' + sd + '_old'] = j['c277' + sd]; delete j['c277' + sd]; }
    await run('update prof set json=?,updated=? where kind=? and key=?', JSON.stringify(j), now(), r.kind, r.key);
    const nid = 'rr' + String(b.tag || 'x').replace(/[^\w]/g, '').slice(0, 12) + r.kind + r.key;
    if (!(await one('select id from notes where id=?', nid))) await noteAdd_({ id: nid, scope: 'one', target: r.kind + ':' + r.key, from: 'إدارة المدرسة', title: 'أعد رفع صور بطاقاتك — مهم', body: 'الصور التي رفعتها للبطاقة الموحدة/بطاقة السكن لم تكن مقصوصة على حدود البطاقة.\nافتح البوابة الآن وارفعها من جديد: ضع البطاقة على سطح غامق وصوّرها كاملة وواضحة دون أن تغطيها أصابعك — تُقصّ الصورة تلقائياً على البطاقة.\nتبقى صفحتك مغلقة حتى ترفعها.', date: now(), cat: 'adm', files: '' });
  }
  return { ok: 1, n: out.length, dry: b.dry ? 1 : 0 };
}
async function card277_(y, b) {
  const sd = String(b.side || ''); if (!C277[sd]) return { err: 'side' };
  const k = 'c277' + sd;
  const p = await one('select * from prof where kind=? and key=?', y.kind, y.key);
  const cur = p && p.json ? JSON.parse(p.json) : {};
  if (b.get) { const id = String(cur[k] || '').split('|')[0]; if (!id) return { err: 'nofile' }; const d = await blobGet('d_card277/' + id); return d ? { ok: 1, d } : { err: 'nofile' }; }
  if ((+b.cv || 0) < 2774) return { err: 'old' }; /* v277e: الرفع بس من الصفحة الجديدة (القص التلقائي على البطاقة) */
  const qk = 'c277q_' + y.kind + '_' + y.key, q0 = await one('select n,exp from fails where k=?', qk);
  if (q0 && q0.exp > Date.now() && q0.n >= 40) return { err: 'many' };
  const m = String(b.data || '').match(/^data:image\/(jpeg|webp);base64,([A-Za-z0-9+/=]+)$/);
  if (!m || m[2].length > 440000 || m[2].length < 1500) return { err: 'photo' };
  let hd = ''; try { hd = atob(m[2].slice(0, 16)); } catch (e) { return { err: 'photo' }; }
  const okH = m[1] === 'jpeg' ? hd.charCodeAt(0) === 0xFF && hd.charCodeAt(1) === 0xD8 : hd.slice(0, 4) === 'RIFF' && hd.slice(8, 12) === 'WEBP';
  if (!okH) return { err: 'photo' };
  const id = 'c' + uid().slice(0, 22);
  await blobPut('d_card277/' + id, String(b.data));
  const old = String(cur[k] || '').split('|')[0];
  cur[k] = id + '|' + now() + '|d';
  const t = now();
  if (p) await run('update prof set json=?,updated=? where kind=? and key=?', JSON.stringify(cur), t, y.kind, y.key);
  else await profPut_({ kind: y.kind, key: y.key, name: y.a.name || '', json: JSON.stringify(cur), photo: '', updated: t, status: '' });
  if (old) { try { await blobDel('d_card277/' + old); } catch (e) { } }
  const n = q0 && q0.exp > Date.now() ? q0.n + 1 : 1; await run('insert into fails(k,n,exp) values(?,?,?) on conflict(k) do update set n=excluded.n,exp=excluded.exp', qk, n, q0 && q0.exp > Date.now() ? q0.exp : Date.now() + 3600e3);
  return { ok: 1, v: cur[k], pu: t };
}

async function bundle_(x, b) {
  const P = await private_(), pv = (P[x.kind] || {})[x.key] || {}, pr = await profGet_(x.kind, x.key);
  const secs = pv.secs || (pv.s ? [pv.s] : []), pid = pr ? pr.photo : '', same = !!(pid && b && b.pid && String(b.pid) === pid);
  const o = { ok: 1, phone: x.a.phone, private: pv, profile: pr ? JSON.parse(pr.json || '{}') : {}, status: pr ? pr.status : '', pu: pr ? String(pr.updated || '') : '', photo: same ? '' : (pr ? await photo_(pid) : ''), pid, notes: await notesFor_(x.kind, x.key, secs), at: now() };
  if (same) o.ph1 = 1;
  try { o.rv277 = await rv277_(); } catch (e) { }
  if (x.kind === 't') { try { o.sent = await sentFor_(x.a.name || pv.n || ''); } catch (e) { o.sent = []; } }
  try { await extra202_(o, x); } catch (e) { }
  try { await extra204_(o, x); } catch (e) { }
  return gate_(o, x);
}
/* v226c: ملف واحد چان مرفوع ٣ مرات (١٢٫٥ م.ب × ٣) — النسختين المكررة انحذفت والتبليغات تأشر على نسخة وحدة.
   الأجهزة اللي حافظة التبليغ برقم النسخة القديمة تبقى تفتح المرفق عادي: الرقم القديم يتحول للنسخة الباقية. */
const FALIAS226 = { cfeae65340e8e542c69bd8d5: 'cfd54284d7544641c6be9f41', cfdf19277d931243f9964656: 'cfd54284d7544641c6be9f41' };
async function fget_(b) {
  if (b && b.id && FALIAS226[String(b.id)]) b = Object.assign({}, b, { id: FALIAS226[String(b.id)] });
  if (b.rid) { const x0 = await auth_(b); if (x0.err) return x0; const r = await one('select * from reports where id=?', String(b.rid)); if (!r || !((r.kind === x0.kind && r.key === x0.key) || r.tgt === 't:' + x0.key)) return { err: 'nofile' }; const f = fl_(r.files).find(z => String(z.id) === String(b.id)); if (!f) return { err: 'nofile' }; const d = await blobGet('f_' + f.id); return d ? { ok: 1, n: f.n, m: f.m, d } : { err: 'nofile' }; }
  const x = await auth_(b); if (x.err) return x;
  const P = await private_(), pv = (P[x.kind] || {})[x.key] || {}, secs = pv.secs || (pv.s ? [pv.s] : []), id = String(b.id || '');
  let f = null; for (const n of await notesFor_(x.kind, x.key, secs, await unv_(x.kind, x.key))) for (const z of (n.files || [])) if (String(z.id) === id) f = z;
  if (!f) return { err: 'nofile' };
  const d = await blobGet('f_' + id); if (d) return { ok: 1, n: f.n, m: f.m, d };
  try { const r = await fetch('https://drive.google.com/uc?export=download&id=' + encodeURIComponent(id)); if (r.ok) return { ok: 1, n: f.n, m: f.m || r.headers.get('content-type'), d: b64(new Uint8Array(await r.arrayBuffer())) }; } catch (e) {}
  return { err: 'nofile' };
}


/* ---------- v202: بلاغات للإدارة أو لمدرس معيّن، رد سريع، درجات المدرسين، اعتماد النتائج، تصحيح الهاتف والبطاقة ---------- */
async function ens202_() {
  if (E202) return; E202 = 1;
  if ((await kvGet('E202')) === '3') return;
  for (const q of ['alter table reports add column tgt text', 'alter table reports add column files text', 'alter table reports add column reply text', 'alter table reports add column rdate text', 'alter table reports add column cid text',
    'create table if not exists tgr(id text primary key, tkey text, tname text, subj text, label text, skey text, val text, note text, date text)',
    'create index if not exists tgr_s on tgr(skey)', 'create index if not exists tgr_t on tgr(tkey)']) { try { await run(q); } catch (e) { } }
  await kvPut('E202', '3');
}
async function noteDup_(scope, target, title, body) {
  const t = new Date(Date.now() - 30 * 60e3).toISOString();
  return !!(await one('select id from notes where scope=? and target=? and title=? and body=? and date>? limit 1', String(scope), String(target || ''), String(title || '').slice(0, 120), String(body || ''), t));
}
async function report202_(y, b) {
  const ci = cid_(b); if (ci && await one('select id from reports where cid=?', ci)) return { ok: 1, dup: 1 };
  const text = String(b.text || '').trim().slice(0, 4000); if (text.length < 2) return { err: 'text' };
  let tgt = String(b.to || 'adm');
  if (tgt !== 'adm') {
    const k = tgt.replace(/^t:/, ''), P = await private_(), t = (P.t || {})[k];
    if (!t || (y.kind === 's' && !(t.studs || []).includes(y.key))) return { err: 'to' };
    tgt = 't:' + k;
  }
  const since = new Date(Date.now() - 10 * 60e3).toISOString();
  if (await one('select id from reports where kind=? and key=? and text=? and date>? limit 1', y.kind, y.key, text, since)) return { ok: 1, dup: 1 };
  const F = await allFiles_(b);
  await run('insert into reports(id,kind,key,name,text,date,status,tgt,files,cid) values(?,?,?,?,?,?,?,?,?,?)', uid().slice(0, 10), y.kind, y.key, y.a.name, text, now(), 'new', tgt, F.out.length ? JSON.stringify(F.out) : '', ci || null);
  try { const NT = tgt === 'adm' ? await nt296Ids_() : null;
    await pushTo205_(tgt === 'adm' ? (x => x.kind === 'o' || (x.kind === 'm' && NT.has(x.key))) : (x => x.kind === 't' && 't:' + x.key === tgt), { t: 'بلاغ جديد من ' + (y.a.name || ''), b: text.replace(/\s+/g, ' ').slice(0, 200) }); } catch (e) { }
  return { ok: 1, nf: F.n, ferr: F.err };
}
/* الرد على البلاغ بخطوة وحدة: يوصل للطالب كتبليغ + يبين تحت بلاغه + يتعلّم «تم» */
async function repReply202_(b, y) {
  const r = await one('select * from reports where id=?', String(b.id || '')); if (!r) return { err: 'nofile' };
  if (y && r.tgt !== 't:' + y.key) return { err: 'role' };
  const body = String(b.body || '').trim().slice(0, 8000); if (!body) return { err: 'text' };
  const from = y ? (y.a.name || 'المدرس') : String(b.from || 'إدارة المدرسة');
  const ci = cid_(b) || uid().slice(0, 10);
  if (!(await noteHas_(ci))) {
    const F = await allFiles_(b);
    await noteAdd_({ id: ci, scope: 'one', target: r.kind + ':' + r.key, from, title: String(b.title || 'رد على بلاغك').slice(0, 120), body, date: now(), cat: y ? 'tch' : 'adm', files: F.out.length ? JSON.stringify(F.out) : '' });
  }
  await run('update reports set reply=?,rdate=?,status=? where id=?', body, now(), b.keep ? r.status : 'done', r.id);
  return { ok: 1 };
}
/* v233: مادة الدرجة يجب أن تكون مادة المدرس في شعبة الطالب حسب الجدول.
   السبب: قائمة «المادة» في بوابة المدرس كانت تعرض كل مواده لكل الشعب، فأُرسلت درجات الخامس الأدبي باسم «اجتماع» (مادة الرابع). */
async function tgId233_(tkey, label, subj, sk) { return [...new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(tkey + '|' + label + '|' + subj + '|' + sk)))].slice(0, 12).map(x => x.toString(16).padStart(2, '0')).join(''); }
/* v299: كل درجات طالب واحد (بحث «درجات المدرسين») — صفوفه فقط بفهرس tgr_s، مع مواد شعبته ومدرسيها */
async function stuGr299_(sk) {
  sk = String(sk || ''); if (!sk) return { err: 'sk' };
  const rows = await all('select tkey,tname,subj,label,val,note,date,x from tgr where skey=? order by date desc limit 1000', sk);
  const PT = ((await private_()) || {}).t || {}, subs = [];
  try { const M = await tsj233_(); if (M) for (const [k, L] of M) { const i = k.indexOf('|'); if (k.slice(i + 1) !== sk) continue; const t = k.slice(0, i); for (const sj of L) subs.push([sj, (PT[t] || {}).n || '']); } } catch (e) { }
  return { ok: 1, rows: rows.map(r => ({ subj: r.subj, label: r.label, val: r.val, note: r.note, date: r.date, x: r.x, t: (PT[r.tkey] || {}).n || r.tname || '' })), subs };
}
async function tsj233_() {
  let S = null; try { S = await snObj226_(); } catch (e) { S = null; }
  if (!S || !Array.isArray(S.J.cells) || !Array.isArray(S.J.sid) || !Array.isArray(S.J.subj)) return null;
  if (S.sj233) return S.sj233;
  const J = S.J, M = new Map();
  J.cells.forEach((a, s) => {
    const by = {}; (a || []).forEach(c => { if (!Array.isArray(c)) return; const t = J.tch[c[1]], sj = String(J.subj[c[0]] || ''); if (!t || !t.k || !sj) return; (by[t.k] = by[t.k] || new Set()).add(sj); });
    for (const tk in by) for (const sk of (J.sid[s] || [])) if (sk) M.set(tk + '|' + sk, [...by[tk]]);
  });
  try { const GA = await ga244_(), sn = J.sn || []; for (const [k, sj, sec] of GA) { const si = sn.indexOf(sec); if (si < 0) continue; for (const sk of (J.sid[si] || [])) if (sk) { const L = M.get(k + '|' + sk) || []; if (!L.includes(sj)) M.set(k + '|' + sk, L.concat([sj])); } } } catch (e) { }
  return S.sj233 = M;
}
const fixSj233_ = (M, tkey, sk, subj) => { const L = M && M.get(tkey + '|' + sk); return L && L.length === 1 && L[0] !== subj ? L[0] : subj; };
/* v259: مكوّنات الدرجة للمقارنة — العادي {'':قيمة}، التحريري/الشفهي، فروع العربي */
const gcomp259_ = (v, x) => { const o = {}; x = String(x || '');
  if (/^b\|/.test(x)) { x.slice(2).split('|').forEach(p => { const m = /^(.+):([^\/]*)\/(\d+)$/.exec(p); if (m && m[2] !== '') o[m[1]] = m[2] + '/' + m[3]; }); return o; }
  const m = /^([^\/+]*)\/(\d+)\+([^\/+]*)\/(\d+)$/.exec(x); if (m) { if (m[1] !== '') o['التحريري'] = m[1] + '/' + m[2]; if (m[3] !== '') o['الشفهي'] = m[3] + '/' + m[4]; return o; }
  if (String(v == null ? '' : v) !== '') o[''] = String(v); return o; };
const gfmt259_ = z => z == null || z === '' ? 'حُذفت' : String(z).replace(/^(.*)\/(\d+)$/, '$1 من $2');
function gch259_(ov, ox, nv, nx) { const A = gcomp259_(ov, ox), B = gcomp259_(nv, nx), d = [];
  if (A[''] != null && B[''] == null && String(nv || '') !== '') B[''] = String(nv);
  for (const k in A) if (B[k] !== A[k]) d.push([k, A[k], B[k]]); return d; }
async function gchNotify259_(y, me, label, CH, P) {
  const tn = y.a.name || me.n || '', S = (P && P.s) || {}, nm = sk => (S[sk] && S[sk].n) || sk, sc = sk => (S[sk] && S[sk].s) || '';
  const lbl = String(label).replace(/^امتحان يومي — (\d{4})-(\d{2})-(\d{2})/, (q, a, b, c) => 'امتحان يومي — ' + (+c) + '‏/‏' + (+b) + '‏/‏' + a);
  const subj = [...new Set(CH.map(c => c[1]))].join('، ');
  const L = CH.slice(0, 40).map(([sk, sj, d]) => '• ' + nm(sk) + (sc(sk) ? ' (' + sc(sk) + ')' : '') + ': ' + d.map(([k, a, b]) => (k ? k + ' ' : '') + gfmt259_(a) + ' ← ' + gfmt259_(b)).join('، '));
  if (CH.length > 40) L.push('… و' + (CH.length - 40) + ' تعديلاً آخر');
  const head = 'عدّل المدرس ' + tn + ' درجات بعد نشرها — المادة: ' + subj + ' — ' + lbl + ' — عدد الطلاب: ' + CH.length;
  const text = (head + '\n' + L.join('\n')).slice(0, 3900);
  await run('insert into reports(id,kind,key,name,text,date,status,tgt,files,cid) values(?,?,?,?,?,?,?,?,?,?)', uid().slice(0, 10), 'g', y.key, 'تعديل درجات — ' + tn, text, now(), 'new', 'adm', '', null);
  try { await pushTo205_(x => x.kind === 'o'); } catch (e) { }
  let GV = ['st001']; try { GV = await kvJ('GV257', ['st001']); } catch (e) { }
  for (const k of GV) { if (!k || k === y.key) continue;
    await noteAdd_({ id: 'gc' + uid().slice(0, 10), scope: 'one', target: 't:' + k, from: 'النظام — تعديل الدرجات', title: ('تعديل درجات بعد نشرها — ' + tn).slice(0, 120), body: text, date: now(), cat: 'adm', files: '' }); }
}
async function tgrade202_(b, y) {
  if (y.kind !== 't') return { err: 'role' };
  const P = await private_(), me = (P.t || {})[y.key] || {}, studs = new Set(me.studs || []);
  const label = String(b.label || '').trim().slice(0, 60), subj0 = String(b.subj || '').trim().slice(0, 60);
  if (!label) return { err: 'text' };
  /* v244: نصف السنة وآخر السنة والدرجة النهائية والدور الثاني للإدارة حصراً */
  if (/^(امتحان نصف السنة|السعي السنوي|امتحان آخر السنة|الدرجة النهائية|امتحان الإكمال)/.test(label)) return { err: 'lbl244' };
  const M = await tsj233_();
  const st = [], t = now(), CH = [];
  /* v259 (طلب المستخدم): تعديل درجة بعد نشرها يصل إشعاراً لمدير النظام (البلاغات) ولمدير المدرسة (GV257) — مهما كان التعديل */
  const OLD = new Map(); try { for (const o of await all('select id,val,x from tgr where tkey=? and label=?', y.key, label)) OLD.set(o.id, o); } catch (e) { }
  for (const r of (b.rows || []).slice(0, 600)) {
    const sk = String(r[0] || ''), v = String(r[1] == null ? '' : r[1]).trim().slice(0, 20), nt = String(r[2] || '').slice(0, 200);
    /* v246: تفصيل الشهري (تحريري/شفهي) «تحريري/من+شفهي/من» مثل «30/70+22/30» */
    const x0 = String(r[3] || ''), xx = x0.length <= 240 && (/^[0-9.غم]{0,6}\/\d{1,3}\+[0-9.غم]{0,6}\/\d{1,3}$/.test(x0) || /^b(\|[^|:\/]{1,20}:[0-9.غم]{0,6}\/\d{1,3}){1,10}$/.test(x0)) ? x0 : '';
    if (!studs.has(sk)) continue;
    const subj = fixSj233_(M, y.key, sk, subj0);
    const id = await tgId233_(y.key, label, subj, sk);
    { const o = OLD.get(id); if (o) { const d = gch259_(o.val, o.x || '', v, xx); if (d.length) CH.push([sk, subj, d]); } }
    if (v === '' && !nt && !xx) st.push(DB.prepare('delete from tgr where id=?').bind(id));
    else st.push(DB.prepare('insert into tgr(id,tkey,tname,subj,label,skey,val,note,date,x) values(?,?,?,?,?,?,?,?,?,?) on conflict(id) do update set val=excluded.val,note=excluded.note,date=excluded.date,tname=excluded.tname,x=excluded.x').bind(id, y.key, y.a.name || me.n || '', subj, label, sk, v, nt, t, xx));
  }
  for (let i = 0; i < st.length; i += 80) await DB.batch(st.slice(i, i + 80));
  try { gcDel('tgc217'); } catch (e) { }
  if (CH.length) try { await gchNotify259_(y, me, label, CH, P); } catch (e) { }
  return { ok: 1, n: st.length };
}
/* تصحيح لمرة واحدة للدرجات المرسلة سابقاً باسم مادة لا يدرّسها المدرس في شعبة الطالب (وله فيها مادة واحدة فقط).
   الدرجة نفسها لا تتغيّر — اسم المادة فقط. الأصل محفوظ في kv TGR233BK. */
let E233 = 0, E234 = 0;
let E246 = 0;
let E258 = 0;
/* v258: غيابات الدروس — كل مدرس يحدد الغائبين والهاربين من درسه */
/* v274: عدّاد أجهزة التطبيق — كل جهاز (أندرويد/آيفون) يُحسب مرة واحدة */
let E274 = 0;
async function ens274_() {
  if (E274) return; E274 = 1;
  if ((await kvGet('E274')) === '1') return;
  await run('create table if not exists appdev (id text primary key, os text, kind text, key text, first integer, last integer)');
  await kvPut('E274', '1');
}
async function dev274_(b) {
  const id = String(b.d || ''); if (!/^[a-z0-9]{12,40}$/.test(id)) return { err: 'id' };
  const os = b.os === 'i' ? 'i' : 'a';
  await ens274_();
  let kind = '', key = '';
  try {
    if (b.stf) { const ac = await stfAcc_(String(b.stf)); if (ac) { kind = 'm'; key = String(ac.id || ac.u || '').slice(0, 40); } }
    else if (b.kind && b.key && b.phone && /^[st]$/.test(String(b.kind)) && !/^tst-/.test(String(b.key))) { const a = await accGet_(String(b.kind), String(b.key)); if (a && a.phone === phone_(b.phone)) { kind = String(b.kind); key = String(b.key); } }
  } catch (e) { }
  const t = Date.now();
  await run("insert into appdev(id,os,kind,key,first,last) values(?,?,?,?,?,?) on conflict(id) do update set os=excluded.os,last=excluded.last,kind=case when excluded.kind<>'' then excluded.kind else appdev.kind end,key=case when excluded.kind<>'' then excluded.key else appdev.key end", id, os, kind, key, t, t);
  return { ok: 1 };
}
async function ens258_() {
  if (E258) return; E258 = 1;
  if ((await kvGet('E258')) === '1') return;
  await run('create table if not exists latt (id text primary key, tkey text, date text, per integer, sec text, subj text, skey text, st text, at text)');
  try { await run('create index if not exists latt_d on latt(date)'); } catch (e) { }
  try { await run('create index if not exists latt_t on latt(tkey,date)'); } catch (e) { }
  await kvPut('E258', '1');
}
const today258_ = () => new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 10);
const okDate258_ = d => { if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return false; const t = today258_(), lo = new Date(Date.parse(t) - 30 * 864e5).toISOString().slice(0, 10); return d <= t && d >= lo; };
async function lattRows258_(d, tkey) {
  return tkey ? all('select tkey,date,per,sec,subj,skey,st,at from latt where date=? and tkey=? order by per,sec', d, tkey)
    : all('select tkey,date,per,sec,subj,skey,st,at from latt where date=? order by per,sec', d);
}
async function ens246_() {
  if (E246) return; E246 = 1;
  if ((await kvGet('E246')) === '1') return;
  try { await run('alter table tgr add column x text'); } catch (e) { }
  await kvPut('E246', '1');
}
let E302 = 0;
async function ens302_() {
  if (E302) return; E302 = 1;
  if ((await kvGet('E302')) === '1') return;
  for (const q of ['create index if not exists notes_fs on notes(frm,seq)']) { try { await run(q); } catch (e) { } }
  await kvPut('E302', '1');
}
let E303 = 0;
async function ens303_() {
  if (E303) return; E303 = 1;
  if ((await kvGet('E303')) === '1') return;
  for (const q of ['create index if not exists notes_fs on notes(frm,seq)', 'drop index if exists notes_frm']) { try { await run(q); } catch (e) { } }
  await kvPut('E303', '1');
}
async function ens234_() {
  if (E234) return; E234 = 1;
  if ((await kvGet('E234')) === '1') return;
  for (const q of ['create index if not exists rep_kk on reports(kind,key)', 'create index if not exists rep_tgt on reports(tgt)']) { try { await run(q); } catch (e) { } }
  await kvPut('E234', '1');
}
async function ens233_() {
  if (E233) return; E233 = 1;
  if ((await kvGet('E233')) === '1') return;
  const M = await tsj233_(); if (!M) { E233 = 0; return; }
  const R = await all('select id,tkey,subj,label,skey,date from tgr'), bk = [], st = [];
  const have = new Map(R.map(r => [r.id, r]));
  for (const r of R) {
    const sj = fixSj233_(M, r.tkey, r.skey, r.subj); if (sj === r.subj) continue;
    const id = await tgId233_(r.tkey, r.label, sj, r.skey), o = have.get(id);
    bk.push([r.id, r.subj, sj]);
    if (o && String(o.date) >= String(r.date)) { st.push(DB.prepare('delete from tgr where id=?').bind(r.id)); continue; }
    if (o) st.push(DB.prepare('delete from tgr where id=?').bind(id));
    st.push(DB.prepare('update tgr set id=?,subj=? where id=?').bind(id, sj, r.id));
  }
  if (bk.length) { const full = await all('select * from tgr'), ids = new Set(bk.map(x => x[0])); await kvPut('TGR233BK', JSON.stringify({ at: now(), rows: full.filter(x => ids.has(x.id)) })); }
  for (let i = 0; i < st.length; i += 80) await DB.batch(st.slice(i, i + 80));
  await kvPut('E233', '1'); await kvPut('E233N', String(bk.length));
  try { gcDel('tgc217', 'pull217'); } catch (e) { }
}
async function extra202_(o, x) {
  const R = x.kind === 's'
    ? await all("select id,text,date,status,tgt,files,reply,rdate from reports where kind=? and key=? order by date desc limit 60", x.kind, x.key)
    : await all("select id,kind,key,name,text,date,status,tgt,files,reply,rdate from reports where (kind=? and key=?) or tgt=? order by date desc limit 150", x.kind, x.key, 't:' + x.key);
  const mine = R.filter(r => !r.kind || (r.kind === x.kind && r.key === x.key)).map(r => ({ id: r.id, text: r.text, date: r.date, status: r.status, to: r.tgt || 'adm', files: fu_(fl_(r.files)), reply: r.reply || '', rdate: r.rdate || '' }));
  o.myreps = mine;
  if (x.kind === 't') o.reps = R.filter(r => r.tgt === 't:' + x.key).map(r => ({ id: r.id, kind: r.kind, key: r.key, name: r.name, text: r.text, date: r.date, status: r.status, files: fl_(r.files), reply: r.reply || '', rdate: r.rdate || '' }));
  if (x.kind === 's') {
    o.tg = await all('select tname,subj,label,val,note,date,x from tgr where skey=? order by date desc limit 300', x.key);
    const rel = (await kvJ('REL', { c: [] })).c || [], pv = o.private;
    if (pv && Array.isArray(pv.g) && !/^tst-/.test(x.key)) { o.private = { ...pv, g: pv.g.map(r => r.map((v, i) => i === 0 || rel.includes(i) ? v : '')), rel }; }
  }
}
async function editAcc202_(b) {
  const kind = String(b.kind), key = String(b.key), a0 = await accGet_(kind, key);
  if (!a0) return { err: 'notreg' };
  let ph = a0.phone; if (b.phone != null && String(b.phone).trim() !== '') { ph = phone_(b.phone); if (!ph) return { err: 'phone' }; }
  let nd = a0.nid || '';
  if (b.nid != null && String(b.nid).trim() !== '') {
    nd = nid_(b.nid); if (!nd) return { err: 'nid' };
    const F = await kvJ('NIDFIX', {}); F[kind + ':' + key] = nd; await kvPut('NIDFIX', F);
    const p = await one('select json from prof where kind=? and key=?', kind, key);
    if (p) { try { const o = JSON.parse(p.json || '{}'); o.nid = nd; await run('update prof set json=? where kind=? and key=?', JSON.stringify(o), kind, key); } catch (e) { } }
  }
  await run('update acc set phone=?,nid=?,updated=? where kind=? and key=?', ph, nd, now(), kind, key);
  await run('delete from fails where k in (?,?)', 'f_' + kind + '_' + key, FK220 + kind + '_' + key);
  return { ok: 1, phone: ph, nid: nd };
}

/* ---------- v204: جداول الامتحانات المنشورة للطلاب (تتحدّث وحدها مع كل تعديل بعد النشر) ---------- */
const exHash_ = o => syH_(canon_(o || null));
async function exPub204_(b) {
  const k = String(b.k || '').replace(/[^\w]/g, '').slice(0, 20); if (!k) return { err: 'k' };
  const P = await kvJ('EXPUB', {}), old = P[k] || null;
  if (b.data == null) { delete P[k]; await kvPut('EXPUB', P); return { ok: 1, off: 1 }; }
  const d = b.data || {};
  const t = { k, t: String(d.t || '').slice(0, 200), g: (d.g || []).map(String).slice(0, 20), rows: (d.rows || []).slice(0, 60).map(r => ({ d: String(r.d || '').slice(0, 10), c: (r.c || []).map(x => String(x || '').slice(0, 80)) })), notes: String(d.notes || '').slice(0, 4000), f2: d.f2 && typeof d.f2 === 'object' ? d.f2 : null };
  const h = exHash_([t.t, t.g, t.rows, t.notes, t.f2]);
  if (old && old.h === h) return { ok: 1, same: 1, at: old.at };
  t.h = h; t.at = now(); P[k] = t; await kvPut('EXPUB', P);
  /* تبليغ للطلاب المعنيين (أول نشر، وبعدها كل تحديث — مرة كل ٣٠ دقيقة بالأكثر) */
  const last = old && old.nt ? Date.parse(old.nt) : 0;
  if (!old || Date.now() - last > 30 * 60e3) {
    t.nt = now(); P[k] = t; await kvPut('EXPUB', P);
    const title = (old ? 'تعديل ' : 'نشر ') + (t.t || 'جدول الامتحانات');
    const body = (old ? 'طرأ تعديل على ' : 'نُشر ') + (t.t || 'جدول الامتحانات') + ' — افتح تبويب «الامتحانات» لعرض الجدول.';
    const sc = t.f2 ? 'exs' : 'exg', tg = t.f2 ? Object.keys(t.f2).join('|') : t.g.join('|');
    if (tg) await noteAdd_({ id: 'ex' + uid().slice(0, 10), scope: sc, target: tg, from: 'إدارة المدرسة', title: title.slice(0, 120), body, date: now(), cat: 'adm', files: '' });
  }
  return { ok: 1, at: t.at, h };
}
function exDone249_(rows) {
  let last = ''; for (const r of rows || []) if (r.d && r.d > last && (r.c || []).some(c => c && String(c).trim() && c !== 'بلا امتحان')) last = r.d;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(last)) return false;
  const bg = new Date(Date.now() + 3 * 3600e3).toISOString().slice(0, 16);
  return bg >= last + 'T18:00';
}
function exDoneMsg249_(t) {
  let s = String(t || '').trim().replace(/^جدول\s+/, '').replace(/\s*لل?عام\s+الدراسي.*$/, '').trim();
  if (!s) s = 'الامتحانات'; else if (!/^امتحان/.test(s)) s = 'امتحانات ' + s;
  return 'انتهت ' + s;
}
async function extra204_(o, x) {
  const P = await kvJ('EXPUB', {}), L = [];
  for (const k in P) {
    let t = P[k]; if (!t) continue;
    /* v282: السبت ليس من أيام الامتحانات الشهرية — أيام السبت الفارغة تنشال */
    if (/^m\d\d$/.test(k) && Array.isArray(t.rows)) t = { ...t, rows: t.rows.filter(r => !(r && r.d && new Date(r.d + 'T12:00:00Z').getUTCDay() === 6 && !(r.c || []).some(v => { v = String(v || '').trim(); return v && v !== 'بلا امتحان'; }))) };
    if (x.kind === 's') {
      const pv = o.private || (((await private_()).s || {})[x.key]) || {}, sec = String(pv.s || (pv.secs || [])[0] || ''), g = sec.split(' ').slice(0, -1).join(' ') || sec;
      const gi = t.g.indexOf(g);
      if (t.f2) { if (!t.f2[x.key]) continue; }
      if (gi < 0) continue;
      const rw = t.rows.map(r => ({ d: r.d, c: [String(r.c[gi] || '').trim()] })).filter(r => r.c[0] && r.c[0] !== 'بلا امتحان');
      /* v249: بعد آخر امتحان للطالب (الساعة ٦ مساءً بتوقيت بغداد) الجدول ينشال من بوابته ويظهر «انتهت امتحانات …» */
      if (exDone249_(rw)) { L.push({ k, t: exDoneMsg249_(t.t), at: t.at, g: [g], rows: [], notes: '', done: 1 }); continue; }
      L.push({ k, t: t.t, at: t.at, g: [g], rows: rw, notes: t.notes, mine: t.f2 ? t.f2[x.key] : null });
    } else { /* v259: المدرسون أيضاً — بعد آخر امتحان «انتهت امتحانات …» بدل الجدول */
      if (exDone249_(t.rows)) { L.push({ k, t: exDoneMsg249_(t.t), at: t.at, g: t.g, rows: [], notes: '', done: 1 }); continue; }
      L.push({ k, t: t.t, at: t.at, g: t.g, rows: t.rows, notes: t.notes, n2: t.f2 ? Object.keys(t.f2).length : 0 }); }
  }
  o.ex = L; o.exh = exHash_(['v217', L.map(t => [t.k, t.at, t.rows.length, t.done ? 1 : 0])]);
  if (x.kind === 't' && !o.sent) { try { const pv = ((await private_()).t || {})[x.key] || {}; o.sent = await sentFor_(x.a.name || pv.n || ''); } catch (e) { } }
}

/* ---------- الأوامر ---------- */
async function handle(b) {
  const a = String(b.a || '');
  /* v215: حماية — حد للطلبات من نفس الجهاز (يحمي الخادم من الإغراق) */
  if (RL215_(b)) return { err: 'many' };
  /* v222: محاولات دخول غلط كثيرة من نفس العنوان (لأي حساب) — قفل ساعة. يحمي من تجربة أرقام/كلمات مرور على حسابات كثيرة */
  const lg222 = /^(login|reg)$/.test(a) || (a === 'stf' && b.op === 'login') || (a === 'admin' && !String(b.secret || '').startsWith('own:'));
  if (lg222 && RL215IP) { const f = await one('select n,exp from fails where k=?', 'ip_' + RL215IP); if (f && f.exp > Date.now() && f.n >= 120) return { err: 'many' }; }
  await ens202_(); await ens205_(); try { await ens206_(); } catch (e) { } try { await ens215_(); } catch (e) { } try { await ens233_(); } catch (e) { E233 = 0; } try { await ens234_(); } catch (e) { E234 = 0; } try { await ens302_(); } catch (e) { E302 = 0; } try { await ens303_(); } catch (e) { E303 = 0; } try { await ens246_(); } catch (e) { E246 = 0; } try { await ens258_(); } catch (e) { E258 = 0; } try { await ens268_(); } catch (e) { E268 = 0; }
  if (a === 'status') return { ok: 1, reg: !!(await accGet_(b.kind, b.key)) };
  if (a === 'login') {
    const x = await auth_(b); if (x.err) return x;
    if (x.bind) await accNid_(x.kind, x.key, x.bind);
    return bundle_(x, b);
  }
  if (a === 'stf') return stf_(b);
  if (a === 'nt296i') return nt296i_(b);
  if (a === 'export') return export_();
  if (a === 'fget') return fget_(b);
  if (a === 'snap') return snapGet_(b);
  if (a === 'who') return who226_(b);
  if (a === 'nonid') return nonid226_(b);
  if (a === 'up') {
    const y = await auth_(b); if (y.err) return y;
    /* v222: حد للرفع لكل حساب (٣٠ ملف بالساعة) — حتى حساب واحد ما يملي قاعدة البيانات ويوكف النظام */
    const qk = 'upq_' + y.kind + '_' + y.key, q0 = await one('select n,exp from fails where k=?', qk);
    if (q0 && q0.exp > Date.now() && q0.n >= 30) return { err: 'many' };
    if (!/^[A-Za-z0-9+/=\s]*$/.test(String(b.d || '').slice(0, 2000))) return { err: 'file' };
    const r = await upOne_(b); if (r && r.ok) { const n = q0 && q0.exp > Date.now() ? q0.n + 1 : 1; await run('insert into fails(k,n,exp) values(?,?,?) on conflict(k) do update set n=excluded.n,exp=excluded.exp', qk, n, q0 && q0.exp > Date.now() ? q0.exp : Date.now() + 3600e3); }
    return r;
  }
  if (a === 'relay') return relay_(b);
  if (a === 'exack') return exack_(b);
  if (a === 'imp207') return imp207_(b);
  if (a === 'admin') {
    if (String(b.secret || '').startsWith('own:')) {
      const ac = await stfAcc_(String(b.secret).slice(4));
      if (!ac || !ac.own || ac.ro) return { err: 'auth' };
      if (b.op === 'init') return { err: 'op' };
      b.secret = await secret_();
    }
    if (b.op === 'mvblob') { if (String(b.secret || '') !== String(await secret_())) return { err: 'auth' }; return mvblob_(+b.n || 8, 1); }
    if (b.op === 'imp207open') { if (String(b.secret || '') !== String(await secret_())) return { err: 'auth' }; const until = Date.now() + 30 * 60e3; if (!/^[0-9a-f]{64}$/.test(String(b.th || ''))) return { err: 'th' }; await kvPut('IMP207T', String(b.th)); await kvPut('IMP207', String(until)); return { ok: 1, until }; }
    return admin_(b);
  }
  if (a === 'boot') return boot_(b);
  if (a === 'migrate') return migrate_(b);
  if (a === 'vapid') return { ok: 1, k: (await vapid205_()).pub };
  if (a === 'psub') { await ens205_(); const y = await auth_(b); if (y.err) return y; return psubPut205_(y.kind, y.key, b.sub); }
  if (a === 'dev274') return dev274_(b);
  if (a === 'apns') { await ens205_(); const y = await auth_(b); if (y.err) return y; return apnsPut270_(y.kind, y.key, b.tok, b.del); }
  if (a === 'reg') {
    const kind = String(b.kind), key = String(b.key), ph = phone_(b.phone);
    if (!ph) return { err: 'phone' };
    if (await accGet_(kind, key)) return { err: 'taken' };
    const gn = nid_(b.nid); if (!gn) return { err: 'neednid' };
    if (await tooMany_(kind, key)) return { err: 'locked' };
    const TN = await nidsOf_(kind, key, null);
    if (TN.size && !TN.has(gn)) { await fail_(FK220 + kind + '_' + key, 900); return { err: 'wrongnid' }; }
    if (kind === 's') { const d = await dupNid260_(key, gn); if (d) { await fail_(FK220 + kind + '_' + key, 900); return { err: 'dupnid' }; } }
    const t = now(), acc = { kind, key, name: String(b.name || ''), phone: ph, created: t, updated: t, nid: gn };
    await wipeProf_(kind, key);
    await run('insert into acc(kind,key,name,phone,created,updated,nid) values(?,?,?,?,?,?,?)', kind, key, acc.name, ph, t, t, gn);
    return bundle_({ a: acc, kind, key }, b);
  }
  if (a === 'tstSet') return { err: 'op' };
  if (a === 'tstSet_old') { const y = await auth_(b); if (y.err) return y; if (!/^tst-/.test(y.key)) return { err: 'role' }; return tstSelf206_(y, b); }
  if (['save', 'photo', 'report', 'notify', 'seen', 'inbox', 'repReply', 'tgrade', 'tgrades', 'tgv257', 'latt258', 'gvopen259', 'delme', 'card277'].includes(a)) {
    const y = await auth_(b); if (y.err) return y;
    if (y.bind) await accNid_(y.kind, y.key, y.bind);
    if (a === 'save') {
      const p = await one('select * from prof where kind=? and key=?', y.kind, y.key) || { kind: y.kind, key: y.key, name: y.a.name };
      const cur = p.json ? JSON.parse(p.json) : {}, before = Object.assign({}, cur);
      for (const k of Object.keys(b.info || {})) { if (/^(c277[fbr]|rv277)/.test(k)) continue; cur[k] = String(b.info[k] || '').slice(0, 300); }
      /* v277: حملة مراجعة المعلومات — وقت المراجعة (من الخادم) + الحقول اللي غيّرها صاحب الحساب (للإحصائية) */
      const rv = b.rv277 ? await rv277_() : ''; if (rv) rv277Mark_(cur, before, b.info || {}, rv);
      p.json = JSON.stringify(cur); p.updated = now(); p.status = 'new'; await profPut_(p); let ap = null; try { ap = await applyOne_(y.kind, y.key); } catch (e) { ap = { err: String(e).slice(0, 120) }; } return { ok: 1, ap, rvat: cur.rv277at || '', rvk: cur.rv277k || '' };
    }
    if (a === 'photo') {
      const m = String(b.data || '').match(/^data:(image\/(jpeg|png|webp));base64,(.+)$/);
      if (!m || m[3].length > 400000) return { err: 'photo' };
      const q = await one('select * from prof where kind=? and key=?', y.kind, y.key) || { kind: y.kind, key: y.key, name: y.a.name, json: '{}' };
      if (q.photo) await blobDel('ph_' + q.photo);
      q.photo = 'p' + uid().slice(0, 20); q.updated = now(); q.status = 'new';
      await blobPut('ph_' + q.photo, String(b.data)); await profPut_(q);
      try { await applyOne_(y.kind, y.key); } catch (e) { }
      return { ok: 1, pid: q.photo };
    }
    /* v305 (طلب المستخدم): الطالب ما يرسل بلاغات/تبليغات — يشوف التبليغات بس */
    if (a === 'report') { if (y.kind === 's') return { err: 'role' }; return report202_(y, b); }
    if (a === 'card277') return card277_(y, b);
    /* v269: حذف الحساب من داخل التطبيق (شرط آبل 5.1.1(v)) — حساب البوابة (الهاتف والبطاقة المسجّلان)، الصورة والمعلومات، اشتراكات الإشعارات.
       سجلات المدرسة الرسمية (القوائم، الدرجات، القيد، تأكيد البطاقة NIDFIX) تبقى. الحساب التجريبي ما ينحذف. يُسجَّل بـ kv DEL269 للإدارة. */
    if (a === 'delme') {
      if (/^tst-/.test(y.key)) return { ok: 1, demo: 1 };
      await run('delete from acc where kind=? and key=?', y.kind, y.key); await wipeProf_(y.kind, y.key);
      try { await run('delete from psub where kind=? and key=?', y.kind, y.key); } catch (e) { }
      await run('delete from fails where k in (?,?)', 'f_' + y.kind + '_' + y.key, FK220 + y.kind + '_' + y.key);
      try { const L = await kvJ('DEL269', []); L.push({ kind: y.kind, key: y.key, name: (y.a && y.a.name) || '', at: now() }); await kvPut('DEL269', L.slice(-500)); } catch (e) { }
      return { ok: 1 };
    }
    if (a === 'notify') {
      if (y.kind !== 't') return { err: 'role' };
      const P = await private_(), me = (P.t || {})[y.key] || {}, secs = me.secs || [], studs = me.studs || [];
      /* v298 (طلب المستخدم): مدير المدرسة (GV257) يرسل من بوابته لمدرس/كل المدرسين/طالب/صف/كل الطلاب/الجميع */
      const gm = (await kvJ('GV257', ['st001'])).includes(y.key);
      if (b.op === 'list298') {
        if (!gm) return { err: 'role' };
        const L = k => Object.keys(P[k] || {}).filter(x => !/^tst-/.test(x));
        return { ok: 1, gm: 1, t: L('t').map(k => [k, P.t[k].n || '']), s: L('s').map(k => [k, P.s[k].n || '', P.s[k].s || '']) };
      }
      const sc = String(b.scope), tg = String(b.target || ''), parts = tg.split('+').filter(Boolean);
      if (gm) {
        const okOne = /^s:/.test(tg) ? !!(P.s || {})[tg.slice(2)] : /^t:/.test(tg) && !!(P.t || {})[tg.slice(2)];
        if (!(['all', 'allS', 'allT'].includes(sc) || ((sc === 'sec' || sc === 'grd') && parts.length) || (sc === 'one' && okOne))) return { err: 'scope' };
      } else {
        if (sc === 'sec' && !secs.includes(tg)) return { err: 'scope' };
        if (sc === 'grd' && (!parts.length || !parts.every(x => secs.includes(x)))) return { err: 'scope' };
        if (sc === 'one' && !studs.includes(tg.replace(/^s:/, ''))) return { err: 'scope' };
        if (sc !== 'sec' && sc !== 'one' && sc !== 'grd') return { err: 'scope' };
      }
      const ci = cid_(b); if (await noteHas_(ci)) return { ok: 1, dup: 1, nf: -1 };
      if (await noteDup_(sc, tg, b.title, b.body)) return { ok: 1, dup: 1, nf: -1 };
      const F = await allFiles_(b);
      await noteAdd_({ id: ci || uid().slice(0, 8), scope: sc, target: tg, from: gm ? gmFrom300_(y.key) + y.a.name : y.a.name, title: String(b.title || '').slice(0, 120), body: String(b.body || '').slice(0, 8000), date: now(), cat: gm ? 'adm' : 'tch', files: F.out.length ? JSON.stringify(F.out) : '' });
      return { ok: 1, nf: F.n, ferr: F.err };
    }
    if (a === 'inbox' || a === 'bundle') { try { await pver301_(y, b); } catch (e) { } }
    if (a === 'inbox') { const P = await private_(), pv = (P[y.kind] || {})[y.key] || {}, secs = pv.secs || (pv.s ? [pv.s] : []); const o = { ok: 1, notes: await notesFor_(y.kind, y.key, secs), at: now(), sa: (await kvGet('snapat')) || '' }; try { o.rv277 = await rv277_(); } catch (e) { } try { const pr = await profGet_(y.kind, y.key); if (pr) { o.pu = String(pr.updated || ''); if (String(b.pu || '') !== o.pu) o.profile = JSON.parse(pr.json || '{}'); } } catch (e) { } /* v217: المعلومات الخاصة (شعب المدرس وطلابه، معلومات الطالب) توصل بالفحص الخفيف إذا تغيّرت */ if ('pvh' in b) { try { const rl = y.kind === 's' ? ((gcGet('rel217', 15000) || gcSet('rel217', await kvJ('REL', { c: [] }))).c || []) : 0, uv = y.kind === 's' && !schoolNid_(gcGet('nf217', 15000) || gcSet('nf217', await kvJ('NIDFIX', {})), P, y.kind, y.key); o.pvh = h217_(JSON.stringify([pv, rl, uv ? 1 : 0])).toString(36); if (String(b.pvh || '') !== o.pvh) { o.private = pv; o.pvch = 1; } } catch (e) { } } await extra202_(o, y); try { await extra204_(o, y); } catch (e) { } /* v271: مدير المدرسة (GV257) — الجهاز يعرف إن عنده «درجات المدرسين» و«نظام المدرسة» حتى لو تأخر الطلب الثاني */ if (y.kind === 't') { try { const GV = gcGet('gv271', 60000) || gcSet('gv271', await kvJ('GV257', ['st001'])); if ((GV || []).includes(y.key)) o.gv = 1; } catch (e) { } } return gate_(o, y); }
    if (a === 'repReply') return repReply202_(b, y);
    if (a === 'tgrade') return tgrade202_(b, y);
    /* v258: غيابات الدروس — المدرس يسجّل الغائب (a) والهارب (h) من طلاب شعبه، لليوم ولحد ٣٠ يوماً سابقاً */
    if (a === 'latt258') {
      if (y.kind !== 't') return { err: 'role' };
      const d = String(b.date || '');
      if (!okDate258_(d)) return { err: 'date' };
      if (b.op === 'get') return { ok: 1, rows: await lattRows258_(d, y.key) };
      if (b.op !== 'save') return { err: 'op' };
      const P = await private_(), me = (P.t || {})[y.key] || {}, PSS = P.s || {};
      const sec = String(b.sec || ''), per = +b.per | 0, subj = String(b.subj || '').slice(0, 60);
      if (!(me.secs || []).includes(sec)) return { err: 'role' };
      if (per < 1 || per > 9) return { err: 'data' };
      const L = (Array.isArray(b.L) ? b.L : []).slice(0, 80).filter(x => Array.isArray(x) && (x[1] === 'a' || x[1] === 'h') && PSS[x[0]] && PSS[x[0]].s === sec && !PSS[x[0]].ent);
      const prev258 = (await all('select skey,st from latt where tkey=? and date=? and per=? and sec=?', y.key, d, per, sec)).filter(r => r.skey !== '*');
      await run('delete from latt where tkey=? and date=? and per=? and sec=?', y.key, d, per, sec);
      const t = now();
      for (const [sk, st] of L) await run('insert or replace into latt(id,tkey,date,per,sec,subj,skey,st,at) values(?,?,?,?,?,?,?,?,?)', d + '|' + per + '|' + sec + '|' + sk, y.key, d, per, sec, subj, String(sk), st, t);
      await run('insert or replace into latt(id,tkey,date,per,sec,subj,skey,st,at) values(?,?,?,?,?,?,?,?,?)', d + '|' + per + '|' + sec + '|*', y.key, d, per, sec, subj, '*', 'ok', t);
      /* v258b: تبليغ الطالب بغيابه/هروبه من الدرس (cat abs)؛ إذا المدرس رجّعه حاضر ينحذف التبليغ */
      let sent = 0;
      try {
        const [yy, mm, d2] = d.split('-'), ar = n => String(n).replace(/[0-9]/g, k => '٠١٢٣٤٥٦٧٨٩'[k]), dt = ar([+d2, +mm, +yy].join('\u200f/\u200f'));
        const cur = {}; L.forEach(([sk, st]) => { cur[sk] = st; });
        const nidOf = sk => ('la' + d.replace(/-/g, '') + 'p' + per + String(sk)).slice(0, 80);
        let dels = 0;
        for (const r of prev258) if (cur[r.skey] !== r.st) { try { await run('delete from notes where id=?', nidOf(r.skey)); dels++; } catch (e) { } }
        for (const [sk, st] of L) {
          const p = prev258.find(r => r.skey === sk); if (p && p.st === st && await noteHas_(nidOf(sk))) continue;
          if (await noteHas_(nidOf(sk))) { try { await run('delete from notes where id=?', nidOf(sk)); dels++; } catch (e) { } }
          const ps = PSS[sk] || {}, h = st === 'h';
          await noteAdd_({ id: nidOf(sk), scope: 'one', target: 's:' + sk, from: 'المدرس: ' + (me.n || '') , title: (h ? 'هروب من الدرس' : 'غياب عن الدرس') + ' — ' + subj, body: 'الطالب: ' + (ps.n || '') + ' — ' + sec + '\n' + (h ? 'سُجّل هروبك' : 'سُجّل غيابك') + ' من درس ' + subj + ' (الحصة ' + ar(per) + ') يوم ' + dt + '.\nإن كان لديك عذر فراجع إدارة المدرسة.', date: now(), cat: 'abs', files: '' });
          sent++;
        }
        if (dels) await notesDel234_();
      } catch (e) { }

      return { ok: 1, n: L.length, sent, rows: await lattRows258_(d, y.key) };
    }
    /* v257: مدير المدرسة (حساب مدرس، kv GV257 — الافتراضي st001) يشوف درجات كل المدرسين للاطلاع فقط */
    if (a === 'gvopen259') {
      if (y.kind !== 't') return { err: 'role' };
      const g = await gvAcc259_('gv_' + y.key); if (!g) return { err: 'role' };
      return { ok: 1, u: g.u, h: g.h, name: g.name };
    }
    if (a === 'tgv257') {
      if (y.kind !== 't' || !(await kvJ('GV257', ['st001'])).includes(y.key)) return { err: 'role' };
      const P = await private_(), PT = P.t || {}, PSS = P.s || {};
      if (b.op === 'list') {
        const R = await all('select tkey,count(*) n,max(date) d from tgr group by tkey');
        /* v259: بس الملاك الحالي اللي يدرّس (عنده شعب بالجدول أو تكليف) */ const cur = k => !/^tst-/.test(k) && PT[k] && ((PT[k].secs || []).length > 0); return { ok: 1, list: R.filter(r => cur(r.tkey)).map(r => ({ k: r.tkey, n: r.n, d: r.d, nm: (PT[r.tkey] || {}).n || '' })), t: Object.keys(PT).filter(cur).map(k => [k, (PT[k] || {}).n || k]) };
      }
      if (b.op === 'stu') return stuGr299_(b.skey);
      if (b.op === 'studs') { const M = new Map(); for (const k in PT) for (const x of (PT[k].studs2 || [])) if (x && x[0] && !/^tst-/.test(x[0])) M.set(x[0], [x[0], x[1] || '', x[2] || '']); return { ok: 1, studs: [...M.values()] }; }
      if (b.op === 'rows') {
        const rows = await all('select subj,label,skey,val,note,date,x from tgr where tkey=? order by date desc limit 6000', String(b.tkey || ''));
        const st = {}; rows.forEach(r => { const s = PSS[r.skey]; if (s && !st[r.skey]) st[r.skey] = [s.n || '', s.s || '']; });
        return { ok: 1, rows, st };
      }
      return { err: 'op' };
    }
    if (a === 'tgrades') { if (y.kind !== 't') return { err: 'role' }; return { ok: 1, rows: await all('select subj,label,skey,val,note,date,x from tgr where tkey=? order by date desc limit 3000', y.key) }; }
    if (a === 'seen') {
      const st = []; for (const id of (b.ids || []).slice(0, 200)) st.push(DB.prepare('insert or ignore into seen(id,kind,key,at) values(?,?,?,?)').bind(String(id), y.kind, y.key, now())); gcDel('seen');
      let n = 0; if (st.length) { const r = await DB.batch(st); n = r.reduce((s, x) => s + (x.meta && x.meta.changes || 0), 0); }
      return { ok: 1, n };
    }
  }
  return { err: 'action' };
}

/* ---------- أوامر الإدارة (بالرمز السري) ---------- */
async function pullFull_() {
  const c0 = gcGet('pull217', 8000); if (c0) return c0;
    const seen = {}; for (const r of await seenAll_()) (seen[r.id] = seen[r.id] || []).push(r.kind + ':' + r.key);
    return gcSet('pull217', { ok: 1, sheet: '',
      acc: (await all("select * from acc where key not like 'tst-%' order by kind,key")).map(r => ({ kind: r.kind, key: r.key, name: r.name, phone: r.phone, created: r.created, updated: r.updated })),
      prof: (await all("select kind,key,name,json,photo,updated,status from prof where key not like 'tst-%' order by kind,key")).map(r => ({ kind: r.kind, key: r.key, name: r.name, json: r.json, photo: r.photo ? 1 : 0, updated: r.updated, status: r.status })),
      notes: (await notesAll_()).map(n => ({ id: n.id, scope: n.scope, target: n.target, from: n.from, title: n.title, body: n.body, date: n.date, cat: n.cat, files: n.files })),
      seen, reports: (await all('select id,kind,key,name,text,date,status,tgt,files,reply,rdate from reports order by date')).map(r => ({ ...r, files: fl_(r.files) })),
      unv: await (async () => { const F = await kvJ('NIDFIX', {}), P = await private_(); const U = (await all("select key,nid from acc where kind='s' and key not like 'tst-%'")).filter(r => !schoolNid_(F, P, 's', r.key)).map(r => ({ key: r.key, nid: r.nid || '' })); for (const u of U) { const d = u.nid && await dupNid260_(u.key, nid_(u.nid)); if (d) u.dup = d.n; } return U; })(),
      nids: Object.fromEntries((await all("select kind,key,nid from acc where nid<>''")).map(r => [r.kind + ':' + r.key, r.nid])),
      rel: await kvJ('REL', { c: [] }), tgc: gcGet('tgc217', 300000) || gcSet('tgc217', await all('select tkey,label,subj,tname,count(*) n,max(date) d from tgr group by tkey,label,subj order by d desc limit 300')) });
}

/* ---------- v217: سحب لوحة البوابة بالفرق فقط (الجهاز يرسل بصمات اللي عنده، والخادم يرجع بس اللي تغيّر) ---------- */
const h217_ = str => { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
const B217 = 16;
async function pull217_(hs, full) {
  const F = await full(); if (!F || !F.ok) return F;
  const o = { ok: 1, sheet: '', v217: 1, h: {}, bk: {} };
  for (const k of ['acc', 'prof', 'notes']) {
    const B = Array.from({ length: B217 }, () => []);
    for (const r of F[k] || []) B[h217_(k === 'notes' ? String(r.id) : r.kind + ':' + r.key) % B217].push(r);
    const H = B.map(x => h217_(JSON.stringify(x)).toString(36)), mine = Array.isArray(hs[k]) ? hs[k] : [];
    o.h[k] = H; o.bk[k] = {}; H.forEach((x, i) => { if (mine[i] !== x) o.bk[k][i] = B[i]; });
  }
  { const B = Array.from({ length: B217 }, () => ({})); for (const id in F.seen || {}) B[h217_(String(id)) % B217][id] = F.seen[id];
    const H = B.map(x => h217_(JSON.stringify(x)).toString(36)), mine = Array.isArray(hs.seen) ? hs.seen : [];
    o.h.seen = H; o.bk.seen = {}; H.forEach((x, i) => { if (mine[i] !== x) o.bk.seen[i] = B[i]; }); }
  for (const k of ['reports', 'unv', 'nids', 'rel', 'tgc']) { const x = h217_(JSON.stringify(F[k] ?? null)).toString(36); o.h[k] = x; if (hs[k] !== x) o[k] = F[k]; }
  return o;
}

async function admin_(b) {
  const sec = await secret_();
  if (b.op === 'init') { if (sec && sec !== b.secret) return { err: 'claimed' }; if (!sec) { await kvPut('SECRET', String(b.secret)); MEMO.sec = String(b.secret); } return { ok: 1, sheet: '' }; }
  if (!sec || b.secret !== sec) { try { await fail_('adm_bad', 3600); } catch (e) { } return { err: 'auth' }; }
  if (b.op === 'push') {
    /* v204j: جهاز بيانات قديمة ما يمسح أرقام البطاقات المعتمدة اللي وصلت من قبل */
    try { const old = await kvJ('priv', null), nw = b.data || {}; if (old && old.s && nw.s) for (const k in nw.s) { const o = old.s[k], n = nw.s[k]; if (!o || !n) continue; if (!nid_(n.nid2) && !nid_(n.pre && n.pre.nid)) { const keep = nid_(o.nid2) || nid_(o.pre && o.pre.nid); if (keep) n.nid2 = keep; } } } catch (e) { }
    await kvPut('priv', b.data || {}); await kvPut('privx', {}); await privBump_(); return { ok: 1 }; }
  if (b.op !== 'pull') gcDel('pull217', 'tgc217', 'rel217', 'nf217');
  if (b.op === 'pull' && b.hs && typeof b.hs === 'object') return pull217_(b.hs, async () => { const r = await pullFull_(); return r; });
  if (b.op === 'pull') return pullFull_();

  if (b.op === 'photo') { const q = await profGet_(String(b.kind), String(b.key)); return { ok: 1, photo: q ? await photo_(q.photo) : '' }; }
  /* v303b (طلب المستخدم): حذف حسابات بوابة الطلاب المنقولين (x:"out") والمفصولين (x:"abs") — الحساب بس (acc)؛
     ملف البوابة (الصورة والمعلومات) وسجلات المدرسة تبقى، ونسخة الحساب بـ kv OLD303 للإرجاع ({restore:key}). */
  if (b.op === 'old303') {
    const BK = await kvJ('OLD303', {});
    if (b.restore) { const r = BK[String(b.restore)]; if (!r) return { err: 'none' }; await run('insert or ignore into acc(kind,key,name,phone,created,updated,nid) values(?,?,?,?,?,?,?)', r.kind, r.key, r.name || '', r.phone || '', r.created || now(), now(), r.nid || ''); delete BK[String(b.restore)]; await kvPut('OLD303', BK); return { ok: 1 }; }
    const stuDoc = await docJ_('school/students'), ST = stuDoc && Array.isArray(stuDoc.list) ? stuDoc.list : null; if (!ST) return { err: 'nost' };
    const X = {}; for (const z of ST) if (z && z.id && (z.x === 'out' || z.x === 'abs')) X[z.id] = z.x;
    const A = (await all("select * from acc where kind='s'")).filter(r => X[r.key] && !/^tst-/.test(r.key));
    const out = A.map(r => ({ key: r.key, x: X[r.key] }));
    if (b.dry) return { ok: 1, dry: 1, n: out.length, L: out };
    for (const r of A) {
      BK[r.key] = Object.assign({}, r, { x: X[r.key], at: now() });
      await run("delete from acc where kind='s' and key=?", r.key);
      try { await run("delete from psub where kind='s' and key=?", r.key); } catch (e) { }
      await run('delete from fails where k in (?,?)', 'f_s_' + r.key, FK220 + 's_' + r.key);
    }
    await kvPut('OLD303', BK); try { G_NI226 = null; } catch (e) { }
    return { ok: 1, n: out.length, L: out };
  }
  if (b.op === 'setPhone') {
    const kind = String(b.kind), key = String(b.key), ph = phone_(b.phone);
    if (!b.phone) {
      await run('delete from acc where kind=? and key=?', kind, key); await wipeProf_(kind, key);
      /* v260: إذا الحساب انأكد برقم طالب ثاني، التأكيد الغلط (NIDFIX) ينشال حتى صاحب الاسم يسجّل برقمه */
      if (kind === 's') { try { const F = await kvJ('NIDFIX', {}), v = nid_(F['s:' + key]); if (v) { G_DN260 = null; const d = await dupNid260_(key, v); if (d) { delete F['s:' + key]; await kvPut('NIDFIX', F); G_DN260 = null; G_NI226 = null; } } } catch (e) { } }
      await run('delete from fails where k in (?,?)', 'f_' + kind + '_' + key, FK220 + kind + '_' + key);
      return { ok: 1 };
    }
    if (!ph) return { err: 'phone' };
    const ex = await accGet_(kind, key), t = now();
    if (ex) await run("update acc set phone=?,nid='',updated=? where kind=? and key=?", ph, t, kind, key);
    else await run("insert into acc(kind,key,name,phone,created,updated,nid) values(?,?,?,?,?,?,'')", kind, key, String(b.name || ''), ph, t, t);
    await run('delete from fails where k in (?,?)', 'f_' + kind + '_' + key, FK220 + kind + '_' + key); return { ok: 1 };
  }
  if (b.op === 'nidOk') {
    const kind = String(b.kind || 's'), key = String(b.key), a0 = await accGet_(kind, key); if (!a0) return { err: 'notreg' };
    const nd = nid_(b.nid || a0.nid); if (!nd) return { err: 'nid' };
    if (kind === 's') { const d = await dupNid260_(key, nd); if (d) return { err: 'dupnid', who: d.n }; }
    const F = await kvJ('NIDFIX', {}); F[kind + ':' + key] = nd; await kvPut('NIDFIX', F);
    if (nd !== a0.nid) await run('update acc set nid=?,updated=? where kind=? and key=?', nd, now(), kind, key);
    return { ok: 1, nid: nd };
  }
  if (b.op === 'card277') { const q = await profGet_(String(b.kind), String(b.key)); const j = q ? JSON.parse(q.json || '{}') : {}; const id = String(j['c277' + String(b.side || '')] || '').split('|')[0]; if (!id) return { err: 'nofile' }; const d = await blobGet('d_card277/' + id); return d ? { ok: 1, d } : { err: 'nofile' }; }
  if (b.op === 'rvnag277') return rvNag277_(b);
  if (b.op === 'rvreup277') return rvReup277_(b);
  if (b.op === 'rv277') { if (b.get) return { ok: 1, rv: await rv277_() }; if (b.on) { const t = String(b.at || now()); await kvPut('RV277', t); gcDel('rv277'); return { ok: 1, rv: t }; } await kvPut('RV277', ''); gcDel('rv277'); return { ok: 1, rv: '' }; }
  if (b.op === 'wipeProf') { await wipeProf_(String(b.kind), String(b.key)); return { ok: 1 }; }
  if (b.op === 'profStatus') { await run('update prof set status=? where kind=? and key=?', String(b.status), String(b.kind), String(b.key)); return { ok: 1 }; }
  if (b.op === 'note') {
    const ci = cid_(b); if (await noteHas_(ci)) return { ok: 1, dup: 1, nf: -1 };
    if (await noteDup_(String(b.scope), String(b.target || ''), b.title, b.body)) return { ok: 1, dup: 1, nf: -1 };
    const F = await allFiles_(b);
    await noteAdd_({ id: ci || uid().slice(0, 8), scope: String(b.scope), target: String(b.target || ''), from: String(b.from || 'إدارة المدرسة'), title: String(b.title || ''), body: String(b.body || ''), date: now(), cat: String(b.cat || 'adm'), files: F.out.length ? JSON.stringify(F.out) : '' });
    return { ok: 1, nf: F.n, ferr: F.err };
  }
  if (b.op === 'psub') { await ens205_(); return psubPut205_('o', String(b.key || 'own'), b.sub); }
  if (b.op === 'apnsTest') { const st = await apnsOne270_('none', String(b.tok || '0'.repeat(64)), JSON.stringify({ t: 'اختبار', b: 'اختبار' })); return { ok: 1, st, err: await kvJ('APNSERR', null), okAt: await kvGet('APNSOK') }; }
  if (b.op === 'pushTest') { await ens205_(); return pushTo205_(x => x.kind === String(b.kind || 'o')); }
  if (b.op === 'delNote') { const n0 = await one('select files from notes where id=?', String(b.id)); await run('delete from notes where id=?', String(b.id)); await notesDel234_(); let fg = 0; try { fg = await fGc241_(fl_(n0 && n0.files).map(z => z && z.id)); } catch (e) { } return { ok: 1, fg }; }
  if (b.op === 'mvf241') { if (String(b.secret || '') !== String(await secret_())) return { err: 'auth' }; return mvf241_(b); }
  if (b.op === 'osync') return osync_(b);
  if (b.op === 'snapPut') return snapPut_(b);
  if (b.op === 'snapAdd295') return { ok: 1, n: await snapAdd295_() };
  if (b.op === 'gv300') return gv300_(b);
  if (b.op === 'clog300') return { ok: 1, log: await kvJ('CLOG300', []) };
  if (b.op === 'rv301') return rv301_();
  if (b.op === 'tgrStest') { const r0 = await one('select skey from tgr where skey like ? order by date desc limit 1', '%'); const t0 = Date.now(); let r; try { r = await stuGr299_(r0 && r0.skey); } catch (e) { return { ok: 0, err: String(e && e.message || e).slice(0, 300) }; } return { ok: 1, ms: Date.now() - t0, res: r && r.ok, err: r && r.err, rows: r && r.rows ? r.rows.length : -1 }; }
  if (b.op === 'gv300chk') { /* v300b: فحص صلاحيات حساب (بدون معلومات شخصية): مفاتيح المدرسين المطابقة، GV257، حسابات الصلاحيات المطابقة وأقسامها */
    const nm = nz300_(b.name), P = await private_(), T = P.t || {}, ks = Object.keys(T).filter(k => (nz300_(T[k].n) + ' ').startsWith(nm + ' '));
    const R = (await droles_()).filter(x => x && !x.own && (ks.includes(x.sid) || (nz300_(x.name) + ' ').startsWith(nm + ' '))).map(x => ({ id: x.id, u: x.u, sid: x.sid || '', ro: x.ro ? 1 : 0, on: x.on === 0 ? 0 : 1, secs: x.secs || [] }));
    const A = {}; for (const k of ks) { const ac = await accGet_('t', k); A[k] = { n: (T[k].n || '').split(' ').length, portal: ac && ac.phone ? 1 : 0 }; }
    let GV = []; try { GV = await kvJ('GV257', ['st001']); } catch (e) { }
    let tk = 0; try { tk = (await one("select count(*) n from toks where v like ?", '%' + (R[0] ? R[0].id : 'zz') + '%')).n; } catch (e) { }
    return { ok: 1, ks: A, gv: GV, roles: R, toks: tk };
  }
  if (b.op === 'bkput') return bkput_(b);
  if (b.op === 'bklist') return { ok: 1, list: await bklist_() };
  if (b.op === 'bkget') return bkget_(b);
  if (b.op === 'applyAll') return applyAll_();
  if (b.op === 'gap251') { const r = await applyAll_(); const n = await gap251_(true); return { ok: 1, r, n }; }
  if (b.op === 'editAcc') return editAcc202_(b);
  if (b.op === 'repReply') return repReply202_(b, null);
  if (b.op === 'up') return upOne_(b);
  if (b.op === 'rel') { const c = (b.c || []).map(Number).filter(n => n >= 1 && n <= 6); await kvPut('REL', { c, at: now() }); return { ok: 1, c }; }
  if (b.op === 'report') { await run('update reports set status=? where id=?', String(b.status || 'done'), String(b.id)); return { ok: 1 }; }
  if (b.op === 'exPub') return exPub204_(b);
  /* v215b: تفاصيل الدرجات اللي أرسلها المدرس (لكل طالب) */
  if (b.op === 'ga244') { if ('ga' in b) { const P0 = await kvJ('priv', { t: {} }), L = (Array.isArray(b.ga) ? b.ga : []).filter(r => Array.isArray(r) && P0.t && P0.t[String(r[0])] && String(r[1] || '').trim() && String(r[2] || '').trim()).slice(0, 200).map(r => [String(r[0]), String(r[1]).trim().slice(0, 60), String(r[2]).trim().slice(0, 60)]); await kvPut('GA244', L); await privBump_(); if (G_SN226) G_SN226.sj233 = null; return { ok: 1, ga: L }; } return { ok: 1, ga: await ga244_() }; }
  /* v247: كل درجات مدرس واحد (لعرض «درجات المدرسين» حسب المدرس ← المادة والشعبة) */
  if (b.op === 'tgrS') return stuGr299_(b.skey);
  if (b.op === 'tgrT') return { ok: 1, rows: await all('select subj,label,skey,val,note,date,x from tgr where tkey=? order by date desc limit 6000', String(b.tkey || '')) };
  if (b.op === 'devs274') { await ens274_(); return { ok: 1, rows: (await all('select os,kind,key,first,last from appdev')).map(r => [r.os, r.kind || '', r.key || '', +r.first || 0, +r.last || 0]) }; }
  if (b.op === 'tgrDet') return { ok: 1, rows: await all('select skey,val,note,date,x from tgr where tkey=? and subj=? and label=? order by date desc limit 400', String(b.tkey || ''), String(b.subj || ''), String(b.label || '')) };
  if (b.op === 'exGet') return { ok: 1, pub: await kvJ('EXPUB', {}) };
  if (b.op === 'tstGet') return { ok: 1, x: await kvJ('TST206', {}), ps: await tstPS206_(), pt: await tstPT206_() };
  if (b.op === 'tstSet') return { err: 'op' };
  return { err: 'op' };
}

/* ---------- نسخة البوابة (الأسماء والشعب والجدول) ---------- */
async function snapPut_(b) {
  const at = String(b.at || ''), z = String(b.z || '');
  if (!at || !z || z.length > 4000000) return { err: 'bad' };
  let old = null; try { old = JSON.parse(await blobGet('snap') || 'null'); } catch (e) { }
  await blobPut('snap', JSON.stringify({ at, z })); await kvPut('snapat', at); MEMO.snapJ = null;
  try { await ttNote206_(old && old.z, z); } catch (e) { }
  return { ok: 1, at };
}
/* ===== v226: أسماء الطلاب ومعلومات المدرسين الخاصة ما تطلع للي ما داخل =====
   نسخة البوابة العامة (a:"snap") چانت ترجع أسماء كل الطلاب حسب الشعبة + تحصيل/تعيين/مباشرة كل مدرس لأي واحد بدون دخول.
   هسه الصفحة الجديدة ترسل cv:226 فترجعلها نسخة بدون أسماء الطلاب (خانات فارغة بنفس الترتيب) وبدون تفاصيل المدرسين؛
   والداخل (هاتف + بطاقة صحيحة) ياخذ: الطالب اسمه هو بس (me.s)، المدرس كل الأسماء (شغله يحتاجها) + تفاصيله هو (me.t).
   الطلب بدون cv (صفحة قديمة ما تحدثت بعد) يبقى ياخذ النسخة القديمة الكاملة — لحد ما ينكتب kv SNAPLOCK=1 (المرحلة ب).
   مفتاح الطوارئ: kv SNAP226OFF=1 يرجّع كل شي للقديم فوراً بدون نشر. */
let G_SN226 = null, G_NI226 = null;
const TPRIV226 = ['edu', 'type', 'appoint', 'start'];
async function snObj226_() {
  const at = await kvGet('snapat'); if (!at) return null;
  if (G_SN226 && G_SN226.at === at) return G_SN226;
  const o = JSON.parse(await blobGet('snap') || '{}'); if (!o.z) return null;
  const J = JSON.parse(dec.decode(await gunz(Uint8Array.from(atob(o.z), c => c.charCodeAt(0)))));
  if (!J || !Array.isArray(J.stu) || !Array.isArray(J.tch)) return null;
  return G_SN226 = { at: String(o.at || at), z: o.z, J, pubz: '', tchz: '' };
}
async function snVar226_(S, full) {
  const k = full ? 'tchz' : 'pubz'; if (S[k]) return S[k];
  const J = Object.assign({}, S.J);
  J.tch = S.J.tch.map(t => { if (!t || typeof t !== 'object') return t; const o = Object.assign({}, t); for (const f of TPRIV226) if (f in o) o[f] = ''; return o; });
  if (!full) J.stu = S.J.stu.map(L => (L || []).map(() => ''));
  return S[k] = b64(await gz(enc.encode(JSON.stringify(J))));
}
async function snapGet_(b) {
  const at = await kvGet('snapat'); if (!at) return { ok: 1, none: 1 };
  const lock = (+b.cv >= 226 || (await kvGet('SNAPLOCK')) === '1') && (await kvGet('SNAP226OFF')) !== '1';
  if (!lock) {
    if (b.at && String(b.at) >= at) return { ok: 1, same: 1, at };
    const o = JSON.parse(await blobGet('snap') || '{}'); return { ok: 1, at: o.at, z: o.z };
  }
  let S = null; try { S = await snObj226_(); } catch (e) { S = null; }
  if (!S) return { ok: 1, none: 1 };
  /* منو يطلب؟ نفس فحص الدخول (auth_) — الغلط ينحسب مثل أي محاولة دخول، والنتيجة «مو داخل» */
  let x = null;
  if (b.kind && b.key && b.phone && b.nid && /^[st]$/.test(String(b.kind))) { try { const r = await auth_(b); if (r && !r.err) x = r; } catch (e) { x = null; } }
  const w = x ? x.kind + ':' + x.key : '';
  if (b.at && String(b.at) >= at && String(b.w == null ? w : b.w) === w) return { ok: 1, same: 1, at, w, v226: 1 };
  const o = { ok: 1, at: S.at, v226: 1, w };
  /* raw: للهواتف القديمة اللي متصفحها ما يفك الضغط (ما بيها DecompressionStream) — النسخة نص عادي */
  if (b.raw) { const full = !!(x && x.kind === 't'), J = Object.assign({}, S.J); J.tch = S.J.tch.map(t => { if (!t || typeof t !== 'object') return t; const q = Object.assign({}, t); for (const f of TPRIV226) if (f in q) q[f] = ''; return q; }); if (!full) J.stu = S.J.stu.map(L => (L || []).map(() => '')); o.j = J; }
  else o.z = await snVar226_(S, !!(x && x.kind === 't'));
  if (x && x.kind === 's') { const sid = S.J.sid || []; for (let i = 0; i < sid.length; i++) { const j = (sid[i] || []).indexOf(x.key); if (j >= 0) { o.me = { s: [i, j, String((S.J.stu[i] || [])[j] || '')] }; break; } } }
  if (x && x.kind === 't') { const i = S.J.tch.findIndex(t => t && t.k === x.key); if (i >= 0) { const d = {}; for (const f of TPRIV226) d[f] = S.J.tch[i][f] || ''; o.me = { t: [i, d] }; } }
  return o;
}
/* فهرس: رقم البطاقة ← أصحابه (كل الأرقام المعروفة للشخص، نفس مصادر nidsOf_) */
async function nidIdx226_() {
  const pv = (await kvGet('PRIVV')) || '0';
  if (G_NI226 && G_NI226.pv === pv && Date.now() - G_NI226.t < 90000) return G_NI226;
  const M = new Map(), has = new Set();
  const add = (kind, key, v) => { const n = nid_(v); if (!n || !key) return; const id = kind + ':' + key; has.add(id); let L = M.get(n); if (!L) M.set(n, L = []); if (!L.includes(id)) L.push(id); };
  const split = (id, v) => { const i = String(id).indexOf(':'); if (i > 0) add(id.slice(0, i), id.slice(i + 1), v); };
  const F = await kvJ('NIDFIX', {}); for (const id in F) split(id, F[id]);
  const P = await private_();
  for (const k of ['s', 't']) for (const key in (P[k] || {})) { const v = P[k][key] || {}; add(k, key, v.pre && v.pre.nid); add(k, key, v.nid2); add(k, key, v.nid); add(k, key, v.pre && v.pre.nid2); }
  for (const r of await all('select kind,key,nid from acc')) add(r.kind, r.key, r.nid);
  try { for (const r of await all("select kind,key,json_extract(json,'$.nid') as nid from prof")) add(r.kind, r.key, r.nid); } catch (e) { }
  try { const N = await kvJ('NIDDOC', {}); for (const id in N) split(id, N[id]); } catch (e) { }
  return G_NI226 = { pv, t: Date.now(), M, has };
}
/* v260: رقم بطاقة مثبّت بسجلات المدرسة لطالب ثاني (NIDFIX، الخاص، NIDDOC — مو حساب بوابته) — يمنع تسجيل حساب أو تأكيده برقم غيره */
let G_DN260 = null;
async function dupNid260_(key, gn) {
  try {
    const pv = (await kvGet('PRIVV')) || '0';
    if (!G_DN260 || G_DN260.pv !== pv || Date.now() - G_DN260.t > 90000) {
      const M = new Map(), add = (k, v) => { const n = nid_(v); if (!n || !k) return; let L = M.get(n); if (!L) M.set(n, L = []); if (!L.includes(k)) L.push(k); };
      const P = await private_(); for (const k in (P.s || {})) { const v = P.s[k] || {}; add(k, v.pre && v.pre.nid); add(k, v.nid2); add(k, v.nid); add(k, v.pre && v.pre.nid2); }
      const F = await kvJ('NIDFIX', {}); for (const id in F) if (id.startsWith('s:')) add(id.slice(2), F[id]);
      try { const N = await kvJ('NIDDOC', {}); for (const id in N) if (id.startsWith('s:')) add(id.slice(2), N[id]); } catch (e) { }
      G_DN260 = { pv, t: Date.now(), M, P };
    }
    const L = (G_DN260.M.get(gn) || []).filter(k => k !== key);
    if (!L.length) return null;
    const k = L[0], a = await accGet_('s', k);
    return { k, n: ((G_DN260.P.s || {})[k] || {}).n || (a && a.name) || '' };
  } catch (e) { return null; }
}
const ipLocked226_ = async () => { if (!RL215IP) return false; const f = await one('select n,exp from fails where k=?', 'ip_' + RL215IP); return !!(f && f.exp > Date.now() && f.n >= 120); };
/* الطالب يكتب رقم بطاقته ← يرجعله اسمه هو بس (وشعبته) حتى يكمل الدخول/التسجيل */
async function who226_(b) {
  if (await ipLocked226_()) return { err: 'many' };
  const n = nid_(b.nid); if (!n) return { err: 'neednid' };
  const S = await snObj226_(); if (!S) return { err: 'nosnap' };
  const I = await nidIdx226_(), sid = S.J.sid || [], L = [];
  for (const id of (I.M.get(n) || [])) {
    if (id[0] !== 's') continue; const key = id.slice(2);
    for (let i = 0; i < sid.length; i++) { const j = (sid[i] || []).indexOf(key); if (j >= 0) { L.push({ key, i, j, n: String((S.J.stu[i] || [])[j] || ''), sec: String((S.J.sn || [])[i] || '') }); break; } }
  }
  if (!L.length) { try { await fail_('who226_' + (RL215IP || 'x'), 3600); } catch (e) { } }
  return { ok: 1, L: L.slice(0, 4) };
}
/* طلاب الشعبة اللي ما عدهم أي رقم بطاقة بسجلات المدرسة — يختارون اسمهم من القائمة مثل قبل */
async function nonid226_(b) {
  if (await ipLocked226_()) return { err: 'many' };
  const S = await snObj226_(); if (!S) return { err: 'nosnap' };
  const i = +b.i, sid = (S.J.sid || [])[i], stu = (S.J.stu || [])[i];
  if (!Number.isInteger(i) || !sid || !stu) return { err: 'sec' };
  const I = await nidIdx226_(), L = [];
  for (let j = 0; j < sid.length; j++) if (sid[j] && !I.has.has('s:' + sid[j])) L.push({ key: sid[j], j, n: String(stu[j] || '') });
  return { ok: 1, i, L };
}

/* ---------- النسخ الاحتياطية ---------- */
async function bkput_(b) {
  const id = String(b.id || '').replace(/[^\w-]/g, ''), i = +b.i || 0, n = +b.n || 1;
  const name = String(b.name || ('نسخة-سيناء-' + id + '.json')).replace(/[\/\\]/g, '-').slice(0, 120);
  if (!id) return { err: 'id' };
  const save = async (data) => {
    const fid = 'bk' + uid().slice(0, 20);
    if (b.keep) for (const o of await all('select id from bk where name=?', name)) { await blobDel('bk_' + o.id); await run('delete from bk where id=?', o.id); }
    await blobPut('bk_' + fid, data); await run('insert into bk(id,name,at,size) values(?,?,?,?)', fid, name, now(), data.length);
    const old = await all('select id from bk order by at desc limit -1 offset 30');
    for (const o of old) { await blobDel('bk_' + o.id); await run('delete from bk where id=?', o.id); }
    return { ok: 1, done: 1, url: await bkUrl_(fid), name, folder: '' };
  };
  if (n === 1 && b.keep) return save(String(b.data || ''));
  await blobPut('bkp_' + id + '_' + i, String(b.data || ''));
  if (i < n - 1) return { ok: 1 };
  const parts = [];
  for (let k = 0; k < n; k++) { const s = await blobGet('bkp_' + id + '_' + k); if (s == null) return { err: 'part', i: k }; parts.push(s); }
  for (let k = 0; k < n; k++) await blobDel('bkp_' + id + '_' + k);
  return save(parts.join(''));
}
async function bkUrl_(id) { const k = await exK_('mac'); return ORIGIN + '/bk/' + id + '?k=' + encodeURIComponent((await hm_(k, 'bk|' + id)).slice(0, 22)); }
async function bklist_() { const L = await all('select * from bk order by at desc'); const o = []; for (const x of L) o.push({ id: x.id, name: x.name, at: x.at, size: x.size, url: await bkUrl_(x.id) }); return o; }
async function bkget_(b) {
  const s = await blobGet('bk_' + String(b.id)); if (s == null) return { err: 'auth' };
  const C = 3000000, i = +b.i || 0; return { ok: 1, n: Math.ceil(s.length / C) || 1, data: s.slice(i * C, (i + 1) * C) };
}

/* ---------- حسابات الموظفين + مزامنة بيانات النظام ---------- */
/* v227: حسابات الصلاحيات چانت ما توصل لملفات تستعملها أقسامها: تعديلات الاستمارات (forms/)، التعديل المحفوظ قبل الطباعة (pedit207/)،
   عدّاد الكتب (school/lcnt)، سجل تصحيح القيد (school/qfix205)، school/m70، وبيانات البوردات (brdx/ — قراءة بس).
   فتعديل الموظف چان يضيع بصمت (err:path) والجهاز يعيد سحب كل البيانات. الصلاحية لكل نوع بـ W222/R222. */
const DOC_RE = /^(school\/(config|timetable|students|custom|lcnt|m70|qfix205)|priv\/official|stuinfo\/(g4|g5|g6)|(letters|arch|archpart|grades|attendance|staff|staffphoto|mail|mailimg|qaid|qaidimg|forms|pedit207|brdx)\/[A-Za-z0-9_\-.~:@+]{1,200})$/;
const BLOB_RE = /^(archpart|mailimg|qaidimg|staffphoto)\//;
/* حساب المالك على رابط المدرسة: نفس الملفات + الأختام والتوقيع */
/* مدير النظام: كل ملفات النظام بدون استثناء (عدا الملفات الداخلية للخادم) */
const OWN_RE = /^(?!_)[A-Za-z0-9_\-]{1,40}\/[A-Za-z0-9_\-.~:@+]{1,200}$/;
const reOf = a => a && a.own ? OWN_RE : DOC_RE;
async function drev_() { await run("insert into kv(k,v) values('DREV','1') on conflict(k) do update set v=cast(v as integer)+1"); return +(await kvGet('DREV')); }
const dmeta_ = p => one('select p,rev,at,by,h,oh,n from docs where p=?', p);
async function dget_(e) { if (!e || !e.n || e.h === 'DEL') return ''; return (await blobGet('d_' + e.p)) || ''; }
async function dput_(p, d, h, by, oh, rev) {
  const e = await dmeta_(p);
  rev = rev || await drev_();
  const hh = d == null ? 'DEL' : String(h || ''), o2 = oh == null ? (e ? e.oh : '') : String(oh);
  if (d == null) await blobDel('d_' + p); else await blobPut('d_' + p, d);
  await run('insert into docs(p,rev,at,by,h,oh,n,t) values(?,?,?,?,?,?,?,?) on conflict(p) do update set rev=excluded.rev,at=excluded.at,by=excluded.by,h=excluded.h,oh=excluded.oh,n=excluded.n',
    p, rev, Date.now(), by, hh, o2, d == null ? 0 : 1, BLOB_RE.test(p) ? 'blobs' : 'docs');
  if (p === '__roles') MEMO.roles = null;
  /* v222: أي كتابة (من أي جهة: جهاز، خادم، صيانة) تسجّل آخر كاتب ونسخته — الجهاز القديم ما يكتب فوقها */
  if (!BLOB_RE.test(p) && p[0] !== '_') { try { await kvPut('ds_' + p, 'w|' + rev); } catch (x) { } }
  return { p, rev, h: hh, oh: o2 };
}
const doh_ = (p, h) => run('update docs set oh=? where p=?', h, p);
async function droles_() {
  if (MEMO.roles) return MEMO.roles;
  const e = await dmeta_('__roles'); let L = [];
  try { L = JSON.parse((await dget_(e)) || '{"list":[]}').list || []; } catch (x) { L = []; }
  return MEMO.roles = L;
}
const spub_ = a => ({ id: a.id, u: a.u, name: a.name, sid: a.sid || '', secs: a.secs || [], ro: a.ro ? 1 : 0, own: a.own ? 1 : 0 });
/* v259: مدير المدرسة (kv GV257) يفتح النظام «مشاهدة فقط» من بوابته بدون حساب صلاحيات — حساب افتراضي لا يُحفظ في school/roles.
   اسم المستخدم gv-<key>، والبصمة h مشتقة من السر + رقم هاتف حسابه بالبوابة (تغيّر الهاتف يُبطلها). */
const GVS259 = ["4s", "4l", "seq", "h", "t", "x", "yd", "p", "a", "g", "r", "n", "s6", "sw", "m", "c", "f", "i", "k", "q", "y", "z", "o", "l", "lt", "w", "b", "ex", "g4", "mt", "mh", "th137", "pm137", "gr137", "int70", "fx_j_qw", "fx_r_info", "fx_r_ctl", "fx_r_ord", "fx_r_hr", "fx_r_grd", "fx_r_att", "fx_f_reg", "fx_f_info", "fx_f_med", "fx_f_muh", "fx_f_mrk", "fx_f_books", "fx_f_pr12", "fx_f_prf", "fx_f_prm", "fx_f_exa", "fx_f_exs"];
const GVX259 = ['sal', 'pr', 'app', 'pp', 'pdf', 'html', 'docx', 'xlsx', 'render', 'fname', 'on', 'lgav', 'sfav', 'ar238', 'gar'];
async function gvAcc259_(id) {
  const k = String(id || '').replace(/^gv[_-]/, ''); if (!/^gv[_-]st\d{2,4}$/.test(String(id || ''))) return null;
  let GV = ['st001']; try { GV = await kvJ('GV257', ['st001']); } catch (e) { }
  if (!GV.includes(k)) return null;
  const ac = await accGet_('t', k); if (!ac || !ac.phone) return null;
  const own = (await droles_()).find(x => x.own) || {};
  const secs = [...new Set(GVS259.concat(own.secs || []))].filter(x => !GVX259.includes(x));
  const P = await private_(), n = ((P.t || {})[k] || {}).n || ac.name || k;
  const d = new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode('gv259|' + k + '|' + ac.phone + '|' + ((await secret_()) || 'x'))));
  return { id: 'gv_' + k, u: 'gv-' + k, name: n, sid: k, ro: 1, on: 1, secs, h: b64(d.slice(0, 24)) };
}
async function roleById259_(id) { for (const x of await droles_()) if (x.id === id) return x; return /^gv_/.test(String(id || '')) ? await gvAcc259_(id) : null; }
async function sfake_(u) { const d = new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode('sinai-fs|' + u + '|' + ((await secret_()) || 'x')))); return b64(d.slice(0, 16)); }
async function stfAcc_(tok) {
  const tr = tok ? await one('select v,exp from toks where k=?', String(tok)) : null;
  if (!tr || tr.exp < Date.now()) return null;
  const tv = JSON.parse(tr.v);
  const x = await roleById259_(tv.id); if (x && x.on !== 0 && x.h === tv.h) return x;
  return null;
}
/* حسابات الموظفين تنحفظ بملف school/roles (يشوفه ويعدّله المالك فقط) ونسخة منه __roles للدخول */
async function rolesDoc_() {
  const e = await dmeta_('school/roles'); if (e && e.h !== 'DEL') return;
  const L = await droles_(); const t = canon_({ json: JSON.stringify({ list: L }) });
  await dput_('school/roles', t, syH_(t), 'o', syH_(t));
}
async function rolesFromDoc_(d) {
  let L = null; try { L = JSON.parse(JSON.parse(d).json).list; } catch (x) { L = null; }
  if (!Array.isArray(L)) return 0;
  if (!L.some(x => x && x.own && x.on !== 0)) return -1; // ما نسمح المالك يقفل على نفسه
  let O = []; try { O = await droles_(); } catch (e) { }
  await dput_('__roles', JSON.stringify({ list: L }), '', 'o', ''); MEMO.roles = null;
  try { await grant296_(O, L); } catch (e) { }
  return 1;
}
/* ---------- v222: الصلاحيات تنفرض بالخادم (قبل: بس بالصفحة — أي حساب صلاحيات چان يكدر يقرا ويعدّل كل الملفات) ----------
   كل نوع ملف يحتاج قسم واحد على الأقل من أقسام الحساب. المالك (own) كل شي. */
const FX222 = k => /^fx_/.test(k);
const W222 = [
  [/^school\/timetable$/, ['t', 'x', 'yd', 'o', 'c', 'ex', 'm']],
  [/^school\/(students)$|^stuinfo\//, ['p', 'q', 'z', 's6', 'sw', 'n', 'int70', 'mh', 'pm137', 'gr137', 'th137', 'g', 'r', 'a'], 1],
  [/^grades\//, ['g', 'r', 'n', 's6', 'z', 'sw', 'gr137', 'pm137', 'th137', 'mh']],
  [/^attendance\//, ['a']],
  [/^(staff|staffphoto)\//, ['m', 'f', 'i', 'k', 'sal'], 1],
  [/^(letters|mail|mailimg)\//, ['l', 'lt', 'y'], 1],
  [/^(arch|archpart)\//, ['z', 'b', 'q', 'y']],
  [/^(qaid|qaidimg)\//, ['q', 'p', 'z', 'sw']],
  [/^school\/lcnt$/, ['l', 'lt', 'y'], 1],                                   // عدّاد أرقام الكتب
  [/^school\/qfix205$/, ['q', 'p', 'z', 'sw']],                             // سجل تصحيح أسماء القيد
  [/^school\/m70$/, ['int70', 'p', 'mh']],
  [/^forms\/abm306$/, ['a']],                                            // v306: الغياب الشهري (تعديل يدوي) — قسم الغياب
  [/^forms\//, ['s6', 'sw', 'i', 'fx', 'gfm', 'grc', 'att207', 'seat207'], 1],  // تعديلات الاستمارات والسجلات: أي قسم استمارة/سجل
  [/^pedit207\//, null],                                                    // «تعديل قبل الطباعة» المحفوظ: أي حساب مو «عرض فقط»
  [/^brdx\//, []],                                                          // بيانات البوردات المقروءة: المالك بس يكتبها
  [/^school\/config$/, null],          // الإعدادات العامة: أي حساب مو «عرض فقط»
  [/^priv\/official$/, []],            // المعلومات الرسمية والأختام: المالك بس يعدّلها
  [/^school\/custom$/, []]
];
function canW222_(a, p) {
  if (!a) return false; if (a.own) return true; if (a.ro) return false;
  const S = a.secs || [];
  for (const [re, keys, fx] of W222) if (re.test(p)) return keys === null ? true : (keys.some(k => S.includes(k)) || (!!fx && S.some(FX222)));
  return false;
}
/* القراءة أوسع (أغلب الشاشات تحتاج الأسماء والإعدادات)، بس الكتب والقيود والأرشيف والدرجات والغياب لأقسامها */
const R222 = [
  [/^grades\//, ['g', 'r', 'n', 's6', 'z', 'sw', 'gr137', 'pm137', 'th137', 'mh', 'p'], 1],
  [/^attendance\//, ['a', 'r', 'p', 'n', 'sw'], 1],
  [/^(letters|mail|mailimg)\//, ['l', 'lt', 'y'], 1],
  [/^(arch|archpart)\//, ['z', 'b', 'q', 'y', 'l']],
  [/^(qaid|qaidimg)\//, ['q', 'p', 'z', 'sw', 's6'], 1],
  [/^staffphoto\//, ['m', 'f', 'i', 'k', 'sal'], 1],
  [/^brdx\//, ['z', 'b', 'q', 'y', 'l', 'lt', 'r', 'g', 'n', 'gr137', 's6']]   // نتائج البوردات: الأرشيف/الكتب (تأييد الدرجات)/الدرجات
];
function canR222_(a, p) {
  if (!a) return false; if (a.own) return true;
  const S = a.secs || [];
  for (const [re, keys, fx] of R222) if (re.test(p)) return keys.some(k => S.includes(k)) || (!!fx && S.some(FX222));
  return true;
}
async function stf_(b) {
  const op = String(b.op || '');
  if (op === 'salt') {
    const u = String(b.u || '').trim().toLowerCase(); let a0 = null;
    for (const x of await droles_()) if (x.u === u && x.on !== 0) a0 = x;
    return { ok: 1, salt: a0 ? a0.salt : await sfake_(u) };
  }
  if (op === 'login') {
    const u = String(b.u || '').trim().toLowerCase(), fk = 'sf_' + u, f = await one('select n,exp from fails where k=?', fk);
    if (f && f.exp > Date.now() && f.n >= 8) return { err: 'many' };
    let a1 = null; for (const x of await droles_()) if (x.u === u && x.on !== 0) a1 = x;
    if (!a1 && /^gv-st\d{2,4}$/.test(u)) a1 = await gvAcc259_('gv_' + u.slice(3));
    if (!a1 || !b.h || String(b.h) !== String(a1.h)) { await fail_(fk, 900); return { err: 'bad' }; }
    await run('delete from fails where k=?', fk);
    const tok = uid() + uid();
    await run('insert into toks(k,v,exp) values(?,?,?)', tok, JSON.stringify({ id: a1.id, h: a1.h }), Date.now() + 6 * 3600e3);
    return { ok: 1, tok, acc: spub_(a1) };
  }
  const tr = b.tok ? await one('select v,exp from toks where k=?', String(b.tok)) : null;
  if (!tr || tr.exp < Date.now()) return { err: 'auth' };
  const tv = JSON.parse(tr.v); const a = await roleById259_(tv.id);
  if (!a || a.on === 0 || a.h !== tv.h) { await run('delete from toks where k=?', String(b.tok)); return { err: 'auth' }; }
  if (tr.exp - Date.now() < 5 * 3600e3) await run('update toks set exp=? where k=?', Date.now() + 6 * 3600e3, String(b.tok));
  const rv = +(await kvGet('DREV')) || 0;
  if (op === 'ar238') return ar238_(b, a);
  if (op === 'nt296') return nt296_(b, a);
  if (op === 'clog300') { /* v300c: تشخيص الرجوع للرئيسية (بدون معلومات شخصية) */
    let L = []; try { L = await kvJ('CLOG300', []); } catch (e) { }
    L.push({ at: now(), u: a.u, d: String(b.log || '').slice(0, 6000) }); await kvPut('CLOG300', JSON.stringify(L.slice(-25))); return { ok: 1 };
  }
  /* v300: «درجات المدرسين» لحسابات الصلاحيات (قسم tg300) — للاطلاع فقط */
  if (op === 'tg300') {
    if (!(a.own || (a.secs || []).includes('tg300'))) return { err: 'role' };
    const q = String(b.q || '');
    if (q === 'tgc') return { ok: 1, tgc: gcGet('tgc217', 300000) || gcSet('tgc217', await all('select tkey,label,subj,tname,count(*) n,max(date) d from tgr group by tkey,label,subj order by d desc limit 300')) };
    if (q === 'tgrS') return stuGr299_(b.skey);
    if (q === 'tgrT') return { ok: 1, rows: await all('select subj,label,skey,val,note,date,x from tgr where tkey=? order by date desc limit 6000', String(b.tkey || '')) };
    if (q === 'tgrDet') return { ok: 1, rows: await all('select skey,val,note,date,x from tgr where tkey=? and subj=? and label=? order by date desc limit 400', String(b.tkey || ''), String(b.subj || ''), String(b.label || '')) };
    return { err: 'op' };
  }
  if (op === 'get') {
    if (a.own) await rolesDoc_();
    const since = +b.since || 0;
    if (since >= rv) return { ok: 1, rev: rv, docs: [], acc: spub_(a) };
    const o = [];
    const RE = reOf(a);
    /* كل البيانات بطلب واحد لقاعدة البيانات بدل طلب لكل ملف */
    const C = {};
    for (const r of await all("select c.id,c.d from chunks c join docs d on c.id='d_'||d.p where d.rev>? and d.t='docs' and d.h<>'DEL' and substr(d.p,1,1)<>'_' order by c.id,c.i", since)) C[r.id] = (C[r.id] || '') + r.d;
    for (const e of await all("select p,rev,h,n,t from docs where rev>? and substr(p,1,1)<>'_'", since)) {
      if (!RE.test(e.p) || !canR222_(a, e.p)) continue;
      const del = e.h === 'DEL' ? 1 : 0, lazy = e.t === 'blobs' ? 1 : 0;
      o.push({ p: e.p, rev: e.rev, del, lazy, d: del || lazy ? '' : (C['d_' + e.p] || '') });
    }
    return { ok: 1, rev: rv, docs: o, acc: spub_(a) };
  }
  if (op === 'rev') return { ok: 1, rev: rv };
  if (op === 'snap') { if (!a.own && !(await snapOk205_(b, a))) return { err: 'role' }; return snapPut_(b); }
  if (op === 'one') {
    if (!reOf(a).test(String(b.p || '')) || !canR222_(a, String(b.p || ''))) return { err: 'path' };
    const e = await dmeta_(String(b.p || ''));
    if (!e || e.h === 'DEL') return { ok: 1, rev: e ? e.rev : 0, del: 1 };
    return { ok: 1, rev: e.rev, d: await dget_(e) };
  }
  if (op === 'latt258') {
    const d = String(b.d || '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return { err: 'data' };
    if (!a.own && !(reOf(a).test('attendance/' + d) && canR222_(a, 'attendance/' + d))) return { err: 'role' };
    const P = await private_(), PT = P.t || {}, PSS = P.s || {};
    const rows = await lattRows258_(d);
    const st = {}, tn = {}; rows.forEach(r => { if (r.skey !== '*' && PSS[r.skey] && !st[r.skey]) st[r.skey] = PSS[r.skey].n || ''; if (!tn[r.tkey]) tn[r.tkey] = (PT[r.tkey] || {}).n || r.tkey; });
    return { ok: 1, rows, st, tn };
  }
  /* v284: إحصائية غياب وهروب الطلاب من الدروس لفترة (من…إلى) — كل سجلات المدرسين (غائب/هارب) مع الأسماء والشعب والمدرسين */
  if (op === 'latt284') {
    const f = String(b.f || '2000-01-01'), t = String(b.t || '2999-12-31');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(f) || !/^\d{4}-\d{2}-\d{2}$/.test(t)) return { err: 'data' };
    if (!a.own && !(reOf(a).test('attendance/' + t) && canR222_(a, 'attendance/' + t))) return { err: 'role' };
    const P = await private_(), PT = P.t || {}, PSS = P.s || {};
    const rows = await all("select tkey,date,per,sec,subj,skey,st from latt where date>=? and date<=? and skey<>'*' and st in ('a','h') order by date,per", f, t);
    const st = {}, ss = {}, tn = {};
    rows.forEach(r => { const s = PSS[r.skey]; if (s && !st[r.skey]) { st[r.skey] = s.n || ''; ss[r.skey] = s.s || ''; } if (!tn[r.tkey]) tn[r.tkey] = (PT[r.tkey] || {}).n || r.tkey; });
    const days = await one("select count(distinct date) n from latt where date>=? and date<=?", f, t);
    return { ok: 1, rows: rows.map(r => [r.skey, r.date, r.per, r.sec, r.subj, r.tkey, r.st]), st, ss, tn, days: days ? days.n : 0 };
  }
  if (op === 'absN215') return absN215_(b, a);
  if (op === 'warn306') return warn306_(b, a);
  if (op === 'put') {
    if (a.ro) return { err: 'ro' };
    const p = String(b.p || ''); if (!reOf(a).test(p)) return { err: 'path' };
    if (!canW222_(a, p)) return { err: 'role' };
    if (b.del) { const e = await dmeta_(p); if (e && e.h !== 'DEL') return { ok: 1, rev: (await dput_(p, null, '', 's:' + a.u, null)).rev }; return { ok: 1, rev: e ? e.rev : rv }; }
    const d = String(b.d || '');
    try { if (typeof JSON.parse(d) !== 'object') return { err: 'data' }; } catch (x) { return { err: 'data' }; }
    if (d.length > 4e6) return { err: 'big' };
    if (p === 'school/roles') { const k = await rolesFromDoc_(d); if (k < 1) return { err: 'data' }; }
    if (p === 'school/custom' && !a.own) return { err: 'role' };
    /* v272: صفحة قديمة (بدون w:272) تكتب ملف معلومات الطلاب كامل من نسخة قديمة بذاكرتها — ما نخليها تكتب فوق الأحدث:
       ناخذ نسخة الخادم ونضيف بس الطلاب اللي ما موجودين بيها. الصفحة الجديدة تحفظ الطالب المعدّل بس (src/v272-inf.js). */
    let d272 = d;
    if (/^stuinfo\/g[456]$/.test(p)) { try { const nw = JSON.parse(d); if (!(+nw.w >= 272)) { const cur = await docJ_(p); if (cur && typeof cur.json === 'string') { const S = JSON.parse(cur.json), N = JSON.parse(nw.json || '{}'); let add = 0; for (const k in N) if (!(k in S)) { S[k] = N[k]; add++; } d272 = JSON.stringify({ ...cur, json: JSON.stringify(S) }); try { await kvPut('OLD272', String(Date.now()) + '|' + a.u + '|' + p + '|' + add); } catch (e) { } if (!add) { const e0 = await dmeta_(p); return { ok: 1, rev: e0 ? e0.rev : 0, mod: 1 }; } } } } catch (e) { } }
    /* v208: ما ينكتب فوق ملف أحدث من نسخة الجهاز (جهاز بنسخة قديمة چان يرجّع الجدول والقيد للقديم) */
    const g8 = d272 !== d ? { d: d272, h: syH_(d272) } : await guard208_(p, b, d);
    if (g8.err) return g8;
    const old216 = REV216_RE.test(p) ? await docJ_(p) : null;
    const rr = await dput_(p, g8.d, g8.d === d ? String(b.h || '') : (g8.h || ''), 's:' + a.u, null);
    if (!BLOB_RE.test(p) && b.sid) await kvPut('ds_' + p, String(b.sid) + '|' + rr.rev);
    if (/^(school\/students|stuinfo\/|staff\/)/.test(p)) MEMO.applyDirty = 1;
    if (old216) { try { await rev216_(p, old216, JSON.parse(g8.d)); } catch (e) { } }
    if (/^school\/(students|timetable|config)$/.test(p)) { try { await privLite242_(); } catch (e) { } }
    if (p === 'school/students') { try { await snapAdd295_(); } catch (e) { } }
    return g8.d === d ? { ok: 1, rev: rr.rev } : { ok: 1, rev: rr.rev, mod: 1 };
  }
  return { err: 'op' };
}

/* v295b: طالب جديد ينضاف للقوائم ← يدخل نسخة البوابة فوراً بالخادم (حتى لو جهاز الإدارة ما نشر البوابة).
   قبل: «بحث عن اسمي» يرجع «لم نجد هذا الرقم» للطالب الجديد لحد ما جهاز مدير النظام ينشر نسخة جديدة. يضيف الناقص بس، ما يحذف. */
async function snapAdd295_() {
  const S = await snObj226_(); if (!S) return 0;
  const st = await docJ_('school/students'); const o = st && typeof st.json === 'string' ? JSON.parse(st.json) : st;
  const L0 = o && Array.isArray(o.list) ? o.list : null; if (!L0) return 0;
  const J = JSON.parse(JSON.stringify(S.J)); if (!Array.isArray(J.sid) || !Array.isArray(J.sn)) return 0;
  const have = new Set(); J.sid.forEach(L => (L || []).forEach(k => have.add(k)));
  let n = 0;
  for (const x of L0) {
    if (!x || x.x || !x.id || have.has(x.id)) continue;
    const i = J.sn.indexOf(x.s); if (i < 0) continue;
    (J.sid[i] = J.sid[i] || []).push(x.id); (J.stu[i] = J.stu[i] || []).push(String(x.n || '')); have.add(x.id); n++;
  }
  if (!n) return 0;
  const at = new Date().toISOString(); J.at = at;
  await snapPut_({ at, z: b64(await gz(enc.encode(JSON.stringify(J)))) });
  return n;
}

/* ---------- v242: قوائم طلاب كل مدرس تتحدّث بالخادم نفسه ----------
   قبل: شعب المدرس وطلابه (priv.t[k].secs/studs/studs2) ما تتحدّث إلا من جهاز مدير النظام وهو مفتوح (push217).
   هسه أي حفظ لـ school/students أو الجدول أو الإعدادات (من أي جهاز) يعيد حسابها هنا بنفس قاعدة الصفحة (staSorted/STA،
   متحقق على نسخة 19/11: ٣٤ مدرساً مطابقين ١٠٠٪ بالترتيب)، ويحدّث اسم الطالب وشعبته بملفه الخاص. باقي الحقول ما تتغيّر. */
const AKEY242 = n => String(n || '').replace(/[ً-ٰٟـ]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/\s+/g, ' ').trim();
async function privLite242_() {
  const P = await kvJ('priv', null); if (!P || !P.t || !P.s) return 0;
  const J = x => { try { return x && typeof x.json === 'string' ? JSON.parse(x.json) : x; } catch (e) { return null; } };
  const A = x => { if (typeof x === 'string') { try { return JSON.parse(x); } catch (e) { return null; } } return x; };
  const st = J(await docJ_('school/students')), c = J(await docJ_('school/config')), tt = J(await docJ_('school/timetable'));
  const L0 = st && Array.isArray(st.list) ? st.list : null, N = c && Array.isArray(c.N) ? c.N : null;
  if (!L0 || !L0.length || !N || !N.length) return 0;
  const ix = {}; N.forEach((n, i) => { if (!(n in ix)) ix[n] = i; });
  const isAtt = x => /^السادس/.test(String(x.s || '')) && /محاول/.test((x.nt || '') + ' ' + (x.ss || ''));
  let L = L0.filter(x => x && !x.x).map(x => [x, ix[x.s] ?? 999, AKEY242(x.n)]);
  L.sort((a, b) => a[1] - b[1] || (a[2] < b[2] ? -1 : a[2] > b[2] ? 1 : 0) || String(a[0].id).localeCompare(String(b[0].id)));
  L = L.map(x => x[0]); if (L.some(isAtt)) L = L.filter(x => !isAtt(x));
  const before = JSON.stringify([P.t, P.s]);
  /* شعب كل مدرس من الجدول: g[شعبة][يوم][حصة] = وحدة، وuk[وحدة] = «اسم المدرس|المادة|…» */
  const g = A(tt && tt.g), uk = A(tt && tt.uk), SB = {};
  if (Array.isArray(g) && Array.isArray(uk) && g.length === N.length) {
    g.forEach((S, si) => (S || []).forEach(dd => (dd || []).forEach(u => { if (u != null && u >= 0 && u < uk.length) { const t = String(uk[u] || '').split('|')[0].trim(); if (t) (SB[t] = SB[t] || new Set()).add(si); } })));
  }
  const tn = Object.keys(SB).map(t => [t, AKEY242(t)]);
  for (const k in P.t) {
    const o = P.t[k]; if (!o || typeof o !== 'object') continue;
    const nm = AKEY242(o.n); let secs = Array.isArray(o.secs) ? o.secs : null;
    if (nm && tn.length) {
      const m = tn.filter(([t, a]) => a && (nm === a || nm.startsWith(a + ' '))).sort((x, y) => y[1].length - x[1].length);
      if (m.length && (m.length === 1 || m[0][1].length > m[1][1].length)) secs = [...SB[m[0][0]]].sort((a, b) => a - b).map(i => N[i]);
    }
    if (!secs) continue;
    const S = new Set(secs), my = L.filter(x => S.has(x.s));
    o.secs = secs; o.studs = my.map(x => x.id); o.studs2 = my.map(x => [x.id, x.n, x.s]);
  }
  for (const x of L0) { const q = x && P.s[x.id]; if (!q || x.x) continue; if (x.n) q.n = x.n; if (x.s) q.s = x.s; if ('ss' in x) q.st = x.ss || ''; }
  if (JSON.stringify([P.t, P.s]) === before) return 0;
  await kvPut('priv', P); await privBump_(); return 1;
}

/* ---------- v216: تعديل النظام ← البوابة ----------
   أي تعديل بملف الطالب (school/students، stuinfo/g4..g6) أو ملف الموظف (staff/<id>) من النظام ينكتب بمعلومات البوابة (prof)
   للحقول اللي تغيّرت فعلاً بس (مقارنة النسخة القديمة بالجديدة) — حتى الطالب/المدرس يشوف التصحيح بملفه بالبوابة،
   وإذا رجع حفظ ملفه بالبوابة ما يرجّع المعلومة الغلط. (البوابة ← النظام موجود: applyAll_) */
const REV216_RE = /^(school\/students|stuinfo\/g[456]|staff\/[A-Za-z0-9_\-.~:@+]{1,200})$/;
function nmSplit216_(v) {
  const T = String(v || '').replace(/\s+/g, ' ').trim().split(' ').filter(Boolean), R = [];
  for (let i = 0; i < T.length; i++) { if ((T[i] === 'عبد' || T[i] === 'ابو' || T[i] === 'أبو') && T[i + 1]) { R.push(T[i] + ' ' + T[i + 1]); i++; } else R.push(T[i]); }
  return R;
}
function date216_(v) {
  const t = dig_(v).trim(); let m = /^(\d{4})\D(\d{1,2})\D(\d{1,2})$/.exec(t), y, mo, d;
  if (m) { y = m[1]; mo = m[2]; d = m[3]; } else { m = /^(\d{1,2})\D(\d{1,2})\D(\d{4})$/.exec(t); if (!m) return ''; d = m[1]; mo = m[2]; y = m[3]; }
  const r = y + '-' + String(mo).padStart(2, '0') + '-' + String(d).padStart(2, '0'); return dOk_(r) ? r : '';
}
function adr216_(v) {
  const o = {}, pre = [], post = []; let seen = 0;
  for (const x0 of String(v || '').split(/\s*[\/—]\s*/)) {
    const x = x0.trim(); if (!x) continue;
    let m;
    if ((m = /^محلة\s*(.*)$/.exec(x))) { o.mahalla = dig_(m[1]).trim(); seen = 1; }
    else if ((m = /^زقاق\s*(.*)$/.exec(x))) { o.zuqaq = dig_(m[1]).trim(); seen = 1; }
    else if ((m = /^دار\s*(.*)$/.exec(x))) { o.dar = dig_(m[1]).trim(); seen = 1; }
    else (seen ? post : pre).push(x);
  }
  if (pre[0]) o.city = pre[0]; if (pre[1]) o.hay = pre.slice(1).join(' - '); if (post.length) o.near = post.join(' - ');
  return o;
}
function names216_(c, v, k3) {
  const P = nmSplit216_(v); if (!P.length) return;
  if (k3) { for (let i = 0; i < 3 && i < P.length; i++) c['m' + (i + 1)] = i === 2 ? P.slice(2).join(' ') : P[i]; return; }
  for (let i = 0; i < 4 && i < P.length; i++) c['n' + (i + 1)] = P[i];
  if (P.length > 4) c.laqab = P.slice(4).join(' ');
}
async function profMerge216_(kind, key, ch) {
  if (!Object.keys(ch).length) return 0;
  const p = await one('select * from prof where kind=? and key=?', kind, key); if (!p) return 0;
  let cur = {}; try { cur = JSON.parse(p.json || '{}'); } catch (e) { cur = {}; }
  let n = 0; for (const k in ch) { const v = String(ch[k] == null ? '' : ch[k]).trim(); if (!v || cur[k] === v) continue; cur[k] = v; n++; }
  if (!n) return 0;
  await run('update prof set json=?,updated=? where kind=? and key=?', JSON.stringify(cur), now(), kind, key);
  return n;
}
async function rev216_(p, o, nw) {
  const j = x => { try { return x && typeof x.json === 'string' ? JSON.parse(x.json) : {}; } catch (e) { return {}; } };
  if (p === 'school/students') {
    const A = new Map((Array.isArray(o.list) ? o.list : []).map(x => [x.id, x]));
    for (const s of (Array.isArray(nw.list) ? nw.list : [])) {
      const a = A.get(s.id); if (!a) continue; const ch = {};
      if (String(a.n || '') !== String(s.n || '')) names216_(ch, s.n);
      if (String(a.p || '') !== String(s.p || '')) { const q = phN_(s.p); if (q) ch.gphone = '0' + q; }
      await profMerge216_('s', s.id, ch);
    }
    return;
  }
  if (/^stuinfo\//.test(p)) {
    const A = j(o), B = j(nw);
    for (const id in B) {
      const a = A[id] || {}, b = B[id] || {}; if (JSON.stringify(a) === JSON.stringify(b)) continue; const ch = {};
      if (a.m !== b.m && b.m) names216_(ch, b.m, 1);
      if (a.dob !== b.dob && b.dob) { const d = date216_(b.dob); if (d) ch.dob = d; }
      if (a.nid !== b.nid && b.nid) { const q = dig_(b.nid).replace(/\D/g, ''); if (q.length === 12) ch.nid = q; }
      { const q2 = dig_((b.x && b.x.nid) || b.nid || '').replace(/\D/g, ''); if (q2.length === 12 && q2 !== dig_((a.x && a.x.nid) || a.nid || '').replace(/\D/g, '')) { const M = await kvJ('NIDDOC', {}); M['s:' + id] = q2; await kvPut('NIDDOC', JSON.stringify(M)); } }
      if (a.ad !== b.ad && b.ad) Object.assign(ch, adr216_(b.ad));
      if (a.ar !== b.ar && b.ar) { const P = String(b.ar).split(/\s*—\s*/).filter(Boolean); if (P[0]) ch.city = P[0]; if (P.length >= 3) { ch.hay = P[1]; ch.near = P.slice(2).join(' - '); } else if (P[1]) ch.near = P[1]; }
      const ax = a.x || {}, bx = b.x || {};
      for (const k of ['n1', 'n2', 'n3', 'n4', 'laqab', 'm1', 'm2', 'm3', 'nid', 'gphone', 'gr', 'city', 'hay', 'mahalla', 'zuqaq', 'dar', 'near', 'email']) if (bx[k] != null && String(ax[k] ?? '') !== String(bx[k])) ch[k] = bx[k];
      if (bx.dob && ax.dob !== bx.dob) { const d = date216_(bx.dob); if (d) ch.dob = d; }
      await profMerge216_('s', id, ch);
    }
    return;
  }
  if (/^staff\//.test(p)) {
    const key = p.slice(6), a = o || {}, b = nw || {}, ch = {};
    if (a.fname !== b.fname && b.fname) names216_(ch, b.fname); else if (a.name !== b.name && b.name) names216_(ch, b.name);
    if (a.mother !== b.mother && b.mother) names216_(ch, b.mother, 1);
    for (const k of TMAP_) if (b[k] != null && b[k] !== '' && String(a[k] ?? '') !== String(b[k])) {
      const f = FDEFS.t.find(x => x.k === k); let v = String(b[k]);
      if (f && f.t === 'date') { v = date216_(v); if (!v) continue; } else if (f && f.t === 'digits') v = dig_(v).replace(/\D/g, '');
      ch[k] = v;
    }
    if (a.address !== b.address && b.address) Object.assign(ch, adr216_(b.address));
    if (a.phone !== b.phone && b.phone) {
      const acc = await accGet_('t', key), mine = acc ? phN_(acc.phone) : '';
      const other = String(b.phone).split(/[\s,،/]+/).map(phN_).find(q => q && q !== mine); if (other) ch.phone2 = '0' + other;
    }
    await profMerge216_('t', key, ch);
  }
}
/* ---------- v208: حماية الجدول والقيد العام من النسخ القديمة ----------
   (١) ملفات PROT208: الجهاز يرسل base (رقم نسخة الملف اللي عنده) و sid (جلسته). إذا الملف بالخادم انحفظ بعدها من جلسة ثانية → يرفض (stale)
       والجهاز يسحب الأحدث. النسخة القديمة من التطبيق (بدون base) ما تكدر تكتب هالملفات.
   (٢) سجل تصحيحات القيد school/qfix205 ما يتصغّر أبداً (يندمج).
   (٣) قرارات القيد العام (QLK): كل اسم انصحح أو انختار يبقى بالخادم، وأي حفظ لملف qaid يرجّعه للقرار — ما يرجع أبداً. */
const PROT208_RE = /^(school\/(config|timetable|students)|qaid\/c\d+)$/;
async function qlk208_() {
  let Q = await kvJ('QLK208', null);
  if (Q) return Q;
  Q = {};
  try {
    /* أول مرة: من سجل التصحيحات — بس القرار اللي بعده اسم الطالب بالنظام نفسه (إذا انختار بعدين اسم القيد، القرار القديم ما ينفرض) */
    const S = {}; try { const es = await dmeta_('school/students'); let so = JSON.parse((await dget_(es)) || '{}'); if (so.json) so = JSON.parse(so.json); for (const x of (so.list || [])) S[x.id] = x.n; } catch (e) { }
    const e = await dmeta_('school/qfix205'); const o = JSON.parse((await dget_(e)) || '{}');
    for (const x of (o.list || [])) if (x.why !== 'تلقائي' && S[x.sid] === x.nw) qlkAdd208_(Q, x.i, x.nw, x.why === 'البطاقة' ? 'البطاقة' : 'اسم الصف', Date.parse(x.at) || 0);
  } catch (e) { }
  await kvPut('QLK208', Q); return Q;
}
function qlkAdd208_(Q, i, n, lk, t) { if (!i || !n) return 0; const o = Q[i]; if (o && o.t >= t) return 0; Q[i] = { n: String(n), lk: String(lk || 'يدوي'), t: +t || 0 }; return 1; }
/* v222: الجهاز يكدر يكتب بدون دمج بس إذا هو نفسه (نفس الجلسة) كاتب آخر نسخة بالضبط — إذا أي أحد ثاني كتب بعده (جهاز، خادم، صيانة) ياخذ stale ويدمج */
async function sameW222_(p, b, e) {
  if (!b.sid) return false;
  return (await kvGet('ds_' + p)) === String(b.sid) + '|' + e.rev;
}
async function guard208_(p, b, d) {
  if (p === 'school/qfix205') {
    let inc = []; try { inc = JSON.parse(d).list || []; } catch (e) { }
    let old = []; try { const e = await dmeta_(p); old = JSON.parse((await dget_(e)) || '{}').list || []; } catch (e) { }
    const by0 = {}; for (const x of old) if (x && x.i) by0[x.i + '|' + x.at] = 1;
    const by = {}; for (const x of old.concat(inc)) if (x && x.i) by[x.i + '|' + x.at] = x;
    const L = Object.values(by).sort((a, c) => String(a.at).localeCompare(String(c.at))).slice(-3000);
    const Q = await qlk208_(); let ch = 0;
    for (const x of inc) if (x && x.why !== 'تلقائي' && !by0[x.i + '|' + x.at]) ch += qlkAdd208_(Q, x.i, x.nw, x.why === 'البطاقة' ? 'البطاقة' : 'اسم الصف', Date.parse(x.at) || 0);
    if (ch) await kvPut('QLK208', Q);
    const t = canon_({ list: L }); return { d: t, h: syH_(t) };
  }
  if (!PROT208_RE.test(p)) {
    /* v212: كل الملفات (مو بس الجدول والقيد): جهاز رجع بعد ما كان بدون إنترنت ما يكتب فوق تعديل أحدث من جلسة ثانية —
       الجهاز يستلم stale فيدمج تعديله ويه الأحدث ويعيد الحفظ (ما يضيع تعديل أحد) */
    if (!BLOB_RE.test(p)) {
      /* v222: جهاز ما يرسل نسخته (تطبيق قديم) يعتبر نسخته صفر — إذا الملف موجود ياخذ stale ويدمج، ما يكتب فوقه */
      const e0 = await dmeta_(p); if (b.base === undefined || b.base === null) b.base = 0;
      if (e0 && e0.h !== 'DEL' && +b.base < e0.rev && !(await sameW222_(p, b, e0))) return { err: 'stale', rev: e0.rev };
    }
    return { d };
  }
  const e = await dmeta_(p);
  if (b.base === undefined || b.base === null) { if (e && e.h !== 'DEL') return { err: 'upd' }; }
  else if (e && e.h !== 'DEL' && +b.base < e.rev && !(await sameW222_(p, b, e))) return { err: 'stale', rev: e.rev };
  if (!/^qaid\//.test(p)) return { d };
  let o; try { o = JSON.parse(d); } catch (x) { return { d }; }
  const Q = await qlk208_(); let ch = 0, mod = 0;
  for (const r of (o.list || [])) {
    if (r && r.lk && r.lkt) ch += qlkAdd208_(Q, r.i, r.n, r.lk, +r.lkt);
    const k = r && Q[r.i];
    if (k && (r.n !== k.n || r.lk !== k.lk || +r.lkt !== k.t)) { r.n = k.n; r.lk = k.lk; r.lkt = k.t; mod = 1; }
  }
  if (ch) await kvPut('QLK208', Q);
  if (!mod) return { d };
  const t = canon_(o); return { d: t, h: syH_(t) };
}
async function osync_(b) {
  if (b.roles) await dput_('__roles', JSON.stringify({ list: b.roles }), String(b.rh || ''), 'o', '');
  for (const x of (b.ack || [])) { const e = await dmeta_(String(x.p)); if (e && e.h === String(x.h) && e.oh !== e.h) await doh_(e.p, e.h); }
  for (const x of (b.push || [])) {
    const p = String(x.p || ''); if (!OWN_RE.test(p)) continue;
    const e = await dmeta_(p);
    if (x.del) { if (e && e.h !== 'DEL') await dput_(p, null, '', 'o', 'DEL'); else if (e && e.oh !== 'DEL') await doh_(p, 'DEL'); continue; }
    if (e && e.h === String(x.h)) { if (e.oh !== e.h) await doh_(p, e.h); continue; }
    if (x.oh != null && e && e.h !== 'DEL' && e.h !== String(x.oh)) continue;
    await dput_(p, String(x.d), String(x.h), 'o', String(x.h));
  }
  const want = new Set((b.want || []).map(String)), idx = {}, data = {};
  for (const e of await all("select p,rev,at,by,h,oh,n from docs where substr(p,1,1)<>'_'")) {
    idx[e.p] = [e.rev, e.h, e.oh, e.by, e.at];
    if (want.has(e.p)) data[e.p] = e.h === 'DEL' ? null : await dget_(e);
  }
  const r = await dmeta_('__roles');
  return { ok: 1, rev: +(await kvGet('DREV')) || 0, idx, data, rh: r ? r.h : '' };
}

/* ---------- التشفير (نفس صيغة خادم Google بالضبط) ---------- */
async function exK_(t) { const s = await secret_(); if (!s) return null; return hmac(enc.encode(s), enc.encode('sinai-bridge|' + t)); }
async function hm_(k, s) { return b64(await hmac(k, enc.encode(String(s)))); }
const be32 = n => new Uint8Array([(n >>> 24) & 255, (n >>> 16) & 255, (n >>> 8) & 255, n & 255]);
async function xor_(iv, data, ke) {
  const o = new Uint8Array(data.length), key = await crypto.subtle.importKey('raw', ke, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const jobs = [];
  for (let i = 0, n = 0; i < data.length; i += 32, n++) jobs.push([i, crypto.subtle.sign('HMAC', key, cat(iv, be32(n)))]);
  for (const [i, p] of jobs) { const ks = new Uint8Array(await p); for (let j = 0; j < 32 && i + j < data.length; j++) o[i + j] = data[i + j] ^ ks[j]; }
  return o;
}
async function exSeal_(obj) {
  const ke = await exK_('enc'), km = await exK_('mac');
  const p = await gz(enc.encode(JSON.stringify(obj))), iv = enc.encode(uid()).slice(0, 16);
  const ct = await xor_(iv, p, ke), mac = await hmac(km, cat(iv, ct));
  return { iv: b64(iv), ct: b64(ct), mac: b64(mac) };
}
async function exOpen_(box) {
  const ke = await exK_('enc'), km = await exK_('mac'); if (!ke || !box) return null;
  const iv = unb64(box.iv), ct = unb64(box.ct);
  if (b64(await hmac(km, cat(iv, ct))) !== String(box.mac || '')) return null;
  return JSON.parse(dec.decode(await gunz(await xor_(iv, ct, ke))));
}
async function relay_(b) {
  const sec = await secret_(); if (!sec) return { err: 'nosecret' };
  let m = null; try { m = await exOpen_(b.box); } catch (e) { return { err: 'box', msg: String(e) }; }
  if (!m || !m.id) return { err: 'auth' };
  if (Math.abs(Date.now() - Date.parse(m.at || 0)) > 2 * 864e5) return { err: 'old' };
  const seen = await kvJ('RELAY_IDS', []);
  if (seen.includes(String(m.id))) return { ok: 1, dup: 1 };
  const res = [];
  for (const o of (m.ops || [])) {
    try { const q = Object.assign({}, o, { secret: sec }); res.push({ op: String(o.op || ''), qid: String(o.qid || ''), r: q.op === 'osync' ? await osync_(q) : await admin_(q) }); }
    catch (e) { res.push({ op: String(o.op || ''), qid: String(o.qid || ''), r: { err: 'server', msg: String(e) } }); }
  }
  seen.push(String(m.id)); await kvPut('RELAY_IDS', seen.slice(-200));
  return { ok: 1, id: m.id, box: await exSeal_({ v: 1, id: m.id, at: now(), res }) };
}
async function export_() {
  const km = await exK_('mac'); if (!km) return { err: 'nosecret' };
  const R = await all("select kind,key,name,json,photo from prof where status='new'"), prof = [], ph = {}; let budget = 1200000;
  for (const r of R) {
    const json = String(r.json || '{}'), pid = String(r.photo || '');
    if (r.kind === 't' && pid) { const d = await photo_(pid); if (d) { if (d.length > budget) continue; budget -= d.length; ph[r.key] = d; } }
    prof.push({ kind: r.kind, key: r.key, name: String(r.name || ''), json, h: await md5_(json), ph: pid ? 1 : 0 });
  }
  const sig = await hm_(km, JSON.stringify(prof.map(p => [p.kind, p.key, p.h, ph[p.key] ? 1 : 0])));
  return { ok: 1, n: prof.length, sig, box: await exSeal_({ v: 1, at: now(), prof, ph }) };
}
async function exack_(b) {
  const km = await exK_('mac'), ls = String(b.ls || ''); if (!km) return { err: 'nosecret' };
  if (!ls || await hm_(km, ls) !== String(b.sig || '')) return { err: 'auth' };
  const L = JSON.parse(ls); let n = 0;
  for (const x of (L.list || [])) {
    const r = await one('select json,status from prof where kind=? and key=?', String(x[0]), String(x[1]));
    if (r && r.status === 'new' && await md5_(String(r.json || '{}')) === String(x[2])) { await run('update prof set status=? where kind=? and key=?', String(x[3] || 'ok'), String(x[0]), String(x[1])); n++; }
  }
  return { ok: 1, n, id: L.id || '' };
}

/* ---------- التشغيل الأول: الرمز السري يوصل مشفّر بمفتاح الخادم، وبعدها تنتقل البيانات من خادم Google ---------- */
async function pk_() {
  let k = await kvJ('PK', null);
  if (!k) {
    const kp = await crypto.subtle.generateKey({ name: 'RSA-OAEP', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' }, true, ['encrypt', 'decrypt']);
    k = { pub: await crypto.subtle.exportKey('jwk', kp.publicKey), prv: await crypto.subtle.exportKey('jwk', kp.privateKey) };
    if (!(await kvGet('PK'))) await kvPut('PK', k); else k = await kvJ('PK', null);
  }
  return k;
}
async function bootOpen_(b) {
  const k = await pk_(), prv = await crypto.subtle.importKey('jwk', k.prv, { name: 'RSA-OAEP', hash: 'SHA-256' }, false, ['decrypt']);
  const raw = new Uint8Array(await crypto.subtle.decrypt({ name: 'RSA-OAEP' }, prv, unb64(b.ek)));
  const ak = await crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['decrypt']);
  const m = JSON.parse(dec.decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(b.iv) }, ak, unb64(b.ct))));
  if (!m.secret || !(Date.parse(m.until) > Date.now())) return null;
  const sec = await secret_(); if (sec && sec !== m.secret) return null;
  return m;
}
async function boot_(b) {
  const m = await bootOpen_(b); if (!m) return { err: 'auth' };
  if (!(await secret_())) { await kvPut('SECRET', m.secret); MEMO.sec = m.secret; }
  if (m.gas) await kvPut('GAS', m.gas);
  if (m.roles) { const e = await dmeta_('__roles'); if (!e) await dput_('__roles', JSON.stringify({ list: m.roles }), String(m.rh || ''), 'o', '', 1); }
  return { ok: 1 };
}
async function migrate_(b) {
  const m = await bootOpen_(b); if (!m) return { err: 'auth' };
  const S = m.secret, step = String(b.step || 'core'), log = {};
  if (step === 'core') {
    const r = await gas_({ a: 'admin', op: 'pull', secret: S }); if (!r || !r.ok) return { err: 'gas', r };
    const st = [], iso = v => v ? new Date(v).toISOString() : '';
    for (const x of r.acc || []) st.push(DB.prepare('insert into acc(kind,key,name,phone,created,updated,nid) values(?,?,?,?,?,?,?) on conflict(kind,key) do update set name=excluded.name,phone=excluded.phone,updated=excluded.updated where excluded.updated>=acc.updated').bind(String(x.kind), String(x.key), String(x.name || ''), phone_(x.phone), iso(x.created), iso(x.updated), ''));
    for (const x of r.prof || []) st.push(DB.prepare("insert into prof(kind,key,name,json,photo,updated,status) values(?,?,?,?,?,?,?) on conflict(kind,key) do update set name=excluded.name,json=excluded.json,status=excluded.status,updated=excluded.updated where excluded.updated>=prof.updated").bind(String(x.kind), String(x.key), String(x.name || ''), String(x.json || '{}'), x.photo ? 'gas' : '', iso(x.updated), String(x.status || '')));
    for (const x of r.notes || []) st.push(DB.prepare('insert or ignore into notes(id,scope,target,frm,title,body,date,cat,files) values(?,?,?,?,?,?,?,?,?)').bind(String(x.id), String(x.scope), String(x.target), String(x.from || ''), String(x.title || ''), String(x.body || ''), iso(x.date), String(x.cat || 'adm'), (x.files || []).length ? JSON.stringify(x.files) : ''));
    for (const x of r.reports || []) st.push(DB.prepare('insert into reports(id,kind,key,name,text,date,status) values(?,?,?,?,?,?,?) on conflict(id) do update set status=excluded.status').bind(String(x.id), String(x.kind), String(x.key), String(x.name || ''), String(x.text || ''), iso(x.date), String(x.status || '')));
    for (const id in (r.seen || {})) for (const w of r.seen[id]) { const i = w.indexOf(':'); st.push(DB.prepare('insert or ignore into seen(id,kind,key,at) values(?,?,?,?)').bind(String(id), w.slice(0, i), w.slice(i + 1), now())); }
    for (let i = 0; i < st.length; i += 80) await DB.batch(st.slice(i, i + 80));
    log.acc = (r.acc || []).length; log.prof = (r.prof || []).length; log.notes = (r.notes || []).length; log.reports = (r.reports || []).length;
    const sn = await gas_({ a: 'snap' }); if (sn && sn.ok && sn.z && !(await kvGet('snapat'))) { await snapPut_({ at: sn.at, z: sn.z }); log.snap = sn.at; }
    return { ok: 1, step, log, next: 'photos' };
  }
  if (step === 'photos') {
    const L = await all("select kind,key from prof where photo='gas' limit 12");
    for (const x of L) {
      const r = await gas_({ a: 'admin', op: 'photo', secret: S, kind: x.kind, key: x.key });
      const d = r && r.ok ? String(r.photo || '') : '';
      if (d) { const pid = 'p' + uid().slice(0, 20); await blobPut('ph_' + pid, d); await run('update prof set photo=? where kind=? and key=?', pid, x.kind, x.key); }
      else await run("update prof set photo='' where kind=? and key=?", x.kind, x.key);
    }
    const left = (await one("select count(*) c from prof where photo='gas'")).c;
    return { ok: 1, step, done: L.length, left, next: left ? 'photos' : 'docs' };
  }
  if (step === 'docs') {
    const r = await gas_({ a: 'admin', op: 'osync', secret: S, want: [] }); if (!r || !r.ok) return { err: 'gas' };
    const have = {}; for (const e of await all('select p,h from docs')) have[e.p] = e.h;
    const need = Object.keys(r.idx || {}).filter(p => have[p] !== r.idx[p][1]);
    const want = need.slice(0, +b.n || 25);
    if (want.length) {
      const q = await gas_({ a: 'admin', op: 'osync', secret: S, want }); if (!q || !q.ok) return { err: 'gas2' };
      for (const p of want) { const e = r.idx[p], d = q.data[p]; await dput_(p, d == null ? null : String(d), e[1] === 'DEL' ? '' : e[1], e[3] || 'o', e[2], e[0]); await run('update docs set at=? where p=?', +e[4] || Date.now(), p); }
    }
    const cur = +(await kvGet('DREV')) || 0; if ((+r.rev || 0) > cur) await kvPut('DREV', String(r.rev));
    return { ok: 1, step, done: want.length, left: need.length - want.length, rev: r.rev, next: need.length - want.length > 0 ? 'docs' : '' };
  }
  if (step === 'cmp') {
    /* مقارنة نسخة Claude بنسخة الخادم (أرقام تعريف وأسماء حقول فقط، بدون بيانات) */
    const R = {};
    const unj = v => { if (v && typeof v.json === 'string') { try { return JSON.parse(v.json); } catch (x) {} } return v; };
    const asMap = v => { v = unj(v); if (v && Array.isArray(v.list)) { const o = {}; for (const x of v.list) if (x && x.id) o[x.id] = x; return o; } return v && typeof v === 'object' ? v : {}; };
    for (const p in (m.docs || {})) {
      if (!(m.only || []).includes(p)) continue;
      const e = await dmeta_(p); let sv = {}; try { sv = JSON.parse(await dget_(e)); } catch (x) {}
      let cv = {}; try { cv = JSON.parse(m.docs[p]); } catch (x) {}
      const A = asMap(cv), B = asMap(sv), oc = [], os = [], ch = {};
      for (const k in A) if (!(k in B)) oc.push(k);
      for (const k in B) if (!(k in A)) os.push(k);
      for (const k in A) if (k in B && canon_(A[k]) !== canon_(B[k])) { const a = A[k] || {}, b = B[k] || {}; const f = typeof a === 'object' ? [...new Set([...Object.keys(a), ...Object.keys(b)])].filter(x => canon_(a[x]) !== canon_(b[x])) : ['v']; ch[k] = f; }
      R[p] = { claude: Object.keys(A).length, server: Object.keys(B).length, onlyClaude: oc, onlyServer: os, changed: ch, at: e && e.at, by: e && e.by };
    }
    return { ok: 1, step, R, next: '' };
  }
  if (step === 'imp') {
    /* نقل نظام Claude كامل: ملف ناقص ينضاف، ملف ما تغيّر على الخادم من آخر مزامنة يتحدّث، وملف عدّله موظف على الخادم يبقى مثل ما هو */
    const L = { add: 0, upd: 0, same: 0, kept: [] };
    for (const p in (m.docs || {})) {
      if (!OWN_RE.test(p) || p === 'school/roles') continue;
      let o; try { o = JSON.parse(m.docs[p]); } catch (x) { continue; }
      const t = canon_(o), h = syH_(t), e = await dmeta_(p);
      if (e && e.h === h) { if (e.oh !== h) await doh_(p, h); L.same++; continue; }
      if (e && e.h !== 'DEL' && e.oh && e.h !== e.oh) { L.kept.push(p); continue; }
      await dput_(p, t, h, 'o', h); e ? L.upd++ : L.add++;
    }
    return { ok: 1, step, log: L, next: '' };
  }
  if (step === 'imp2') {
    /* تعديلات صارت داخل Claude بعد النقل: تنضاف أو تحدّث بس الملفات اللي ما انلمست على الخادم من آخر نقل (والقديم ينحفظ نسخة) */
    const L = { add: 0, upd: 0, same: 0, kept: [] };
    for (const p in (m.docs || {})) {
      if (!OWN_RE.test(p) || p === 'school/roles') continue;
      let o; try { o = JSON.parse(m.docs[p]); } catch (x) { continue; }
      const t = canon_(o), h = syH_(t), e = await dmeta_(p);
      if (e && e.h === h) { L.same++; continue; }
      if (!e) { await dput_(p, t, h, 'o', h); L.add++; continue; }
      if (e.h !== 'DEL' && e.by === 'o' && e.oh && e.h === e.oh) {
        const old = await dget_(e); await dput_('_imp202/' + p, old, e.h, 'imp', e.h);
        await dput_(p, t, h, 'o', h); L.upd++; continue;
      }
      L.kept.push(p + ' (' + (e.by || '') + ')');
    }
    return { ok: 1, step, log: L, next: '' };
  }
  if (step === 'put205') {
    /* v205: تصحيح ملفات معيّنة (الجدول، الأسماء…): القديم ينحفظ نسخة، وإذا الملف تغيّر بعد ما انقرأ (h0) ما ينكتب فوقه */
    const L = { put: 0, same: 0, conflict: [] };
    /* v304: m.all = الكل أو ولا واحد — إذا أي ملف تغيّر بعد ما انقرأ (h0) ما ينكتب ولا ملف (الشعب والجدول والطلاب لازم سوية) */
    if (m.all) {
      for (const p in (m.docs || {})) { const x = m.docs[p]; if (x.h0 === undefined) continue; const e = await dmeta_(p); if ((e && e.h !== 'DEL' ? e.h : null) !== x.h0) L.conflict.push(p); }
      if (L.conflict.length) return { ok: 0, step, log: L, err: 'conflict', next: '' };
    }
    for (const p in (m.docs || {})) {
      if (!OWN_RE.test(p) || p === 'school/roles') continue;
      const x = m.docs[p]; let o; try { o = JSON.parse(x.d); } catch (e) { continue; }
      const t = canon_(o), h = syH_(t), e = await dmeta_(p);
      if (e && e.h === h) { L.same++; continue; }
      if (x.h0 !== undefined && (e && e.h !== 'DEL' ? e.h : null) !== x.h0) { L.conflict.push(p); continue; }
      if (e && e.h !== 'DEL') { const old = await dget_(e); await dput_('_bk205/' + p + '/' + Date.now(), old, e.h, 'imp', e.h); }
      await dput_(p, t, h, 'o', h); L.put++;
    }
    if (m.snap && m.snap.z && m.snap.at) { await snapPut_(m.snap); L.snap = m.snap.at; }
    /* v304: قوائم طلاب كل مدرس (الخاص) تتحدّث فوراً إذا تغيّرت الشعب/الجدول/الطلاب من الصيانة — مثل الحفظ العادي */
    if (L.put && Object.keys(m.docs || {}).some(p => /^school\/(students|timetable|config)$/.test(p))) { try { L.priv = await privLite242_(); } catch (e) { L.priv = 'err'; } }
    return { ok: 1, step, log: L, next: '' };
  }
  if (step === 'roles') {
    if (m.roles) await dput_('__roles', JSON.stringify({ list: m.roles }), String(m.rh || ''), 'o', '');
    for (const p in (m.docs || {})) if (OWN_RE.test(p)) { const e = await dmeta_(p); if (!e || e.h !== m.docs[p].h) await dput_(p, m.docs[p].d, m.docs[p].h, 'o', m.docs[p].h); }
    return { ok: 1, step, roles: (m.roles || []).length, docs: Object.keys(m.docs || {}).length, next: '' };
  }
  return { err: 'step' };
}


/* ---------- استمارات البوابة توصل لملفات النظام فوراً (بدل Claude والجسر) ---------- */
function canon_(v) { if (Array.isArray(v)) return '[' + v.map(canon_).join(',') + ']'; if (v && typeof v === 'object') return '{' + Object.keys(v).sort().map(k => JSON.stringify(k) + ':' + canon_(v[k])).join(',') + '}'; return JSON.stringify(v === undefined ? null : v); }
function syH_(s) { let h1 = 0xdeadbeef, h2 = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); h1 = Math.imul(h1 ^ c, 2654435761); h2 = Math.imul(h2 ^ c, 1597334677); } h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909); h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909); return (h2 >>> 0).toString(16).padStart(8, '0') + (h1 >>> 0).toString(16).padStart(8, '0'); }
const FDEFS = {"s":[{"sec":"اسم الطالب الكامل","n":"اكتب كل اسم بخانته، بالحروف العربية فقط ومطابق للبطاقة الموحدة."},{"k":"n1","l":"اسم الطالب","t":"name","req":1},{"k":"n2","l":"اسم الأب","t":"name","req":1},{"k":"n3","l":"اسم الجد","t":"name","req":1},{"k":"n4","l":"اسم والد الجد","t":"name","req":1},{"k":"laqab","l":"اللقب (إن وجد)","t":"name","max":3},{"sec":"اسم الأم"},{"k":"m1","l":"اسم الأم","t":"name","req":1},{"k":"m2","l":"اسم والد الأم","t":"name","req":1},{"k":"m3","l":"اسم جد الأم","t":"name","req":1},{"sec":"المعلومات الشخصية"},{"k":"dob","l":"المواليد (يوم - شهر - سنة)","t":"date","req":1,"yr":[2001,2014],"w":1},{"k":"nid","l":"رقم البطاقة الموحدة (١٢ رقماً)","t":"digits","len":12,"req":1},{"k":"gphone","l":"رقم هاتف ولي الأمر","t":"phone","req":1},{"k":"gr","l":"مشمول بمنحة الرعاية الاجتماعية","t":"sel","o":["نعم","لا"],"req":1},{"sec":"عنوان السكن"},{"k":"city","l":"المدينة","t":"text","req":1},{"k":"hay","l":"الحي","t":"text","req":1},{"k":"mahalla","l":"المحلة (رقم)","t":"digits","min":1,"max":4,"req":1},{"k":"zuqaq","l":"الزقاق (رقم)","t":"digits","min":1,"max":4,"req":1},{"k":"dar","l":"الدار","t":"house","req":1},{"k":"near","l":"أقرب نقطة دالة","t":"text","min":3,"req":1},{"sec":"التواصل"},{"k":"email","l":"البريد الإلكتروني (إن وجد)","t":"email","w":1}],"t":[{"sec":"الاسم","n":"اكتب كل اسم بخانته، بالحروف العربية فقط ومطابق للبطاقة الموحدة."},{"k":"n1","l":"الاسم","t":"name","req":1},{"k":"n2","l":"اسم الأب","t":"name","req":1},{"k":"n3","l":"اسم الجد","t":"name","req":1},{"k":"n4","l":"اسم والد الجد","t":"name","req":1},{"k":"laqab","l":"اللقب (إن وجد)","t":"name","max":3},{"k":"m1","l":"اسم الأم","t":"name","req":1},{"k":"m2","l":"اسم والد الأم","t":"name","req":1},{"k":"m3","l":"اسم جد الأم","t":"name","req":1},{"sec":"المعلومات الشخصية"},{"k":"gender","l":"الجنس","t":"sel","o":["ذكر","أنثى"],"req":1},{"k":"birth","l":"التولد (يوم - شهر - سنة)","t":"date","req":1,"yr":[1956,2006],"w":1},{"k":"birthPlace","l":"محل الولادة","t":"text","req":1},{"k":"blood","l":"فصيلة الدم","t":"sel","o":["A+","A-","B+","B-","AB+","AB-","O+","O-"],"req":1},{"k":"marital","l":"الحالة الاجتماعية","t":"sel","o":["أعزب","متزوج","مطلق","أرمل"],"req":1},{"k":"spouse","l":"اسم الزوج / الزوجة","t":"text","reqIf":"married"},{"k":"marriageDate","l":"تاريخ الزواج","t":"date","yr":[1965,2026],"reqIf":"married","w":1},{"k":"spouseBirth","l":"تولد الزوج / الزوجة","t":"date","yr":[1946,2010],"w":1},{"k":"spouseJob","l":"وظيفة الزوج / الزوجة","t":"text"},{"k":"spouseWork","l":"مكان عمل الزوج / الزوجة","t":"text"},{"k":"children","l":"عدد الأولاد","t":"num","min":0,"max":20,"req":1},{"sec":"المستمسكات"},{"k":"nid","l":"رقم البطاقة الموحدة (١٢ رقماً)","t":"digits","len":12,"req":1},{"k":"nidDate","l":"تاريخ إصدار البطاقة الموحدة","t":"date","yr":[2010,2026],"req":1,"w":1},{"k":"resCard","l":"رقم بطاقة السكن","t":"digits","min":3,"max":15},{"k":"resOffice","l":"مكتب المعلومات","t":"text"},{"k":"passport","l":"رقم جواز السفر (إن وجد)","t":"alnum"},{"k":"card","l":"رقم حساب الماستر / كي كارد (إن وجد)","t":"digits","min":8,"max":20},{"sec":"الشهادة والاختصاص"},{"k":"edu","l":"التحصيل الدراسي / الشهادة","t":"sel","o":["دبلوم","بكالوريوس","دبلوم عالي","ماجستير","دكتوراه"],"req":1},{"k":"spec","l":"الاختصاص","t":"text","req":1},{"k":"specFull","l":"التخصص الدقيق","t":"text"},{"k":"college","l":"الكلية","t":"text","req":1},{"k":"dept","l":"القسم","t":"text","req":1},{"k":"univ","l":"الجامعة","t":"text","req":1},{"k":"gradYear","l":"سنة التخرج","t":"year","yr":[1965,2026],"req":1},{"k":"studyCountry","l":"بلد الدراسة","t":"text","req":1,"def":"العراق"},{"sec":"المعلومات الوظيفية"},{"k":"empNo","l":"الرقم الوظيفي","t":"digits","min":1,"max":12},{"k":"type","l":"دائمي / عقد","t":"sel","o":["دائمي","عقد"],"req":1},{"k":"grade","l":"الدرجة الوظيفية","t":"sel","o":["الأولى","الثانية","الثالثة","الرابعة","الخامسة","السادسة","السابعة","الثامنة","التاسعة","العاشرة"]},{"k":"appoint","l":"تاريخ أول تعيين","t":"date","yr":[1975,2026],"req":1,"w":1},{"k":"start","l":"تاريخ المباشرة في المدرسة","t":"date","yr":[1975,2026],"req":1,"w":1},{"k":"subjects","l":"المواد التي يدرسها","t":"text"},{"k":"prevSchool","l":"آخر مدرسة نُقل منها","t":"text"},{"k":"thanks","l":"كتب الشكر (العدد أو التفاصيل)","t":"text","w":1},{"k":"martyr","l":"من ذوي الشهداء","t":"sel","o":["نعم","لا"],"req":1},{"k":"polDism","l":"من المفصولين السياسيين","t":"sel","o":["نعم","لا"],"req":1},{"sec":"عنوان السكن"},{"k":"city","l":"المدينة","t":"text","req":1},{"k":"hay","l":"الحي","t":"text","req":1},{"k":"mahalla","l":"المحلة (رقم)","t":"digits","min":1,"max":4,"req":1},{"k":"zuqaq","l":"الزقاق (رقم)","t":"digits","min":1,"max":4,"req":1},{"k":"dar","l":"الدار","t":"house","req":1},{"k":"near","l":"أقرب نقطة دالة","t":"text","min":3,"req":1},{"sec":"التواصل"},{"k":"phone2","l":"رقم هاتف ثاني (إن وجد)","t":"phone"},{"k":"email","l":"البريد الإلكتروني (إن وجد)","t":"email","w":1}]};
const ARN = /^[ء-غف-يڤگچپ ]+$/;
function dOk_(v) { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v); if (!m) return null; const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3])); if (d.getUTCFullYear() !== +m[1] || d.getUTCMonth() !== +m[2] - 1 || d.getUTCDate() !== +m[3]) return null; return d; }
function fcheck_(kind, o) {
  const E = [], today = new Date(Date.now() + 3 * 3600e3), married = o.marital === 'متزوج';
  for (const f of FDEFS[kind === 's' ? 's' : 't']) {
    const k = f.k; if (!k) continue;
    const v = String(o[k] == null ? '' : o[k]).trim();
    const req = f.req || (f.reqIf === 'married' && married), lab = f.l.replace(/ \(.*\)$/, '');
    if (!v) { if (req) E.push(lab + ' ناقص'); continue; }
    const t = f.t;
    if (t === 'name' && !ARN.test(v)) E.push(lab + ': يحتوي على حروف غير عربية');
    else if (t === 'digits' && (!/^\d+$/.test(v) || (f.len && v.length !== f.len))) E.push(lab + ': رقم غير صحيح');
    else if (t === 'phone' && !/^07\d{9}$/.test(v)) E.push(lab + ': رقم هاتف غير صحيح');
    else if (t === 'date') { const d = dOk_(v); if (!d || d > today) E.push(lab + ': تاريخ غير صحيح'); }
    else if (t === 'sel' && f.o && !f.o.includes(v)) E.push(lab + ': اختيار غير صحيح');
    else if (t === 'email' && !/^[^\s@]+@[^\s@]+\.[A-Za-z]{2,}$/.test(v)) E.push(lab + ': بريد غير صحيح');
  }
  const by = String(o.dob || o.birth || '').slice(0, 4), nid = String(o.nid || '');
  if (/^\d{12}$/.test(nid) && /^\d{4}$/.test(by) && nid.slice(0, 4) !== by) E.push('رقم البطاقة الموحدة لا يطابق سنة المواليد');
  return E;
}
const dig_ = x => String(x || '').replace(/[٠-٩]/g, c => c.charCodeAt(0) - 1632).replace(/[۰-۹]/g, c => c.charCodeAt(0) - 1776);
const phN_ = x => { const t = dig_(x).replace(/\D/g, '').slice(-10); return t.length === 10 && t[0] === '7' ? t : ''; };
const jn_ = (...a) => a.map(x => x == null ? '' : String(x)).join(' ');
const TMAP_ = ["gender","birth","birthPlace","blood","marital","spouse","marriageDate","spouseBirth","spouseJob","spouseWork","children","nid","nidDate","resCard","resOffice","passport","card","edu","spec","specFull","college","dept","univ","gradYear","studyCountry","empNo","type","grade","appoint","start","subjects","prevSchool","thanks","martyr","polDism","email"];
async function docJ_(p) { const e = await dmeta_(p); if (!e || e.h === 'DEL') return null; try { return JSON.parse(await dget_(e)); } catch (x) { return null; } }
async function docW_(p, obj, by) { const t = canon_(obj); const e = await dmeta_(p); const h = syH_(t); if (e && e.h === h) return 0; await dput_(p, t, h, by || 'portal', null); return 1; }
async function applyOne_(kind, key) { return applyAll_(); }
/* v251b: المزامنة البوابة ← ملف الطالب كانت تصير مرة وحدة (status new→ok)؛ إذا المعلومة ضاعت بعدها من ملف المدرسة ما ترجع.
   هسه كل نص ساعة: أي خانة **فارغة أو غير صالحة** بملف الطالب تنملي من ملفه بالبوابة (إذا ملف البوابة صحيح). ما يكتب فوق معلومة صحيحة موجودة. */
const AR251 = s => String(s == null ? '' : s).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).trim();
async function gap251_(force) {
  const last = +(await kvGet('GAP251') || 0);
  if (!force && Date.now() - last < 30 * 60e3) return 0;
  await kvPut('GAP251', String(Date.now()));
  const stuDoc = await docJ_('school/students'); const ST = stuDoc && Array.isArray(stuDoc.list) ? stuDoc.list : null; if (!ST) return 0;
  const byId = {}; for (const s of ST) if (s && s.id) byId[s.id] = s;
  const R = await all("select key,json from prof where kind='s' and status='ok'");
  const INF = {}, INFG = {}, chG = new Set(); let chST = false, n = 0;
  for (const g of ['g4', 'g5', 'g6']) { const d = await docJ_('stuinfo/' + g); let o = {}; try { o = d && d.json ? JSON.parse(d.json) : {}; } catch (x) { o = {}; } INF[g] = o; for (const i in o) INFG[i] = g; }
  const gk = s => { const g = String(s.s || '').split(' ')[0]; return g === 'الرابع' ? 'g4' : g === 'الخامس' ? 'g5' : 'g6'; };
  for (const p of R) {
    const s = byId[p.key]; if (!s || s.x) continue;
    let o; try { o = JSON.parse(p.json || '{}'); } catch (e) { continue; }
    if (o.v3 !== '1' || fcheck_('s', o).length) continue;
    const g = INFG[p.key] || gk(s), i = INF[g][p.key] = INF[g][p.key] || {}, X = i.x = i.x || {};
    let ch = false;
    const momS = X.m1 ? [X.m1, X.m2, X.m3].filter(Boolean).join(' ') : String(i.m || '');
    if (momS.split(/\s+/).filter(Boolean).length < 2 && o.m1) { i.m = jn_(o.m1, o.m2, o.m3); X.m1 = o.m1; X.m2 = o.m2; X.m3 = o.m3; ch = true; }
    if (!/(19|20)\d\d/.test(AR251(X.dob || i.dob)) && o.dob) { i.dob = o.dob; X.dob = o.dob; ch = true; }
    const okN = v => /^20\d{10}$/.test(AR251(v));
    if (!AR251(X.nid || i.nid) && okN(o.nid)) { i.nid = AR251(o.nid); X.nid = AR251(o.nid); ch = true; }
    if (!(X.mahalla || X.zuqaq || X.dar || String(i.ad || '').trim()) && (o.mahalla || o.zuqaq || o.dar)) {
      i.ad = ['محلة ' + String(o.mahalla ?? ''), 'زقاق ' + String(o.zuqaq ?? ''), 'دار ' + String(o.dar ?? '')].join(' / ');
      if (!i.ar) i.ar = [o.city, o.hay, o.near].filter(Boolean).join(' — ');
      for (const k of ['city', 'hay', 'mahalla', 'zuqaq', 'dar', 'near']) if (!X[k] && o[k]) X[k] = o[k];
      ch = true;
    }
    if (!X.gphone && o.gphone) { X.gphone = o.gphone; ch = true; }
    const gp = phN_(o.gphone); if (!/^07\d{9}$/.test(AR251(s.p)) && gp) { s.p = '0' + gp; chST = true; ch = true; }
    if (ch) { chG.add(g); n++; }
  }
  for (const g of chG) await docW_('stuinfo/' + g, { json: JSON.stringify(INF[g]) });
  if (chST) await docW_('school/students', Object.assign({}, stuDoc, { list: ST }));
  if (n) { try { await kvPut('GAP251N', JSON.stringify({ at: now(), n })); } catch (e) { } }
  return n;
}
async function applyAll_() {
  /* قفل حتى ما تتداخل كتابتين على نفس الملف */
  const t0 = Date.now();
  await run("insert or ignore into kv(k,v) values('APLOCK','0')");
  const lk = await run("update kv set v=? where k='APLOCK' and cast(v as integer) < ?", String(t0 + 60000), t0);
  if (!(lk.meta && lk.meta.changes)) return { ok: 1, busy: 1 };
  try {
    const R = await all("select kind,key,name,json,photo from prof where status='new' order by updated desc limit 300");
    if (!R.length) { let gf = 0; try { gf = await gap251_(); } catch (e) { } return { ok: 1, applied: 0, gap: gf }; }
    const stuDoc = await docJ_('school/students'); const ST = stuDoc && Array.isArray(stuDoc.list) ? stuDoc.list : null;
    const INF = {}, INFG = {}, chG = new Set(); let chST = false;
    for (const g of ['g4', 'g5', 'g6']) { const d = await docJ_('stuinfo/' + g); let o = {}; try { o = d && d.json ? JSON.parse(d.json) : {}; } catch (x) { o = {}; } INF[g] = o; for (const i in o) INFG[i] = g; }
    const gk = s => { const g = String(s.s || '').split(' ')[0]; return g === 'الرابع' ? 'g4' : g === 'الخامس' ? 'g5' : 'g6'; };
    let applied = 0; const invalid = [];
    for (const p of R) {
      let o; try { o = JSON.parse(p.json || '{}'); } catch (x) { continue; }
      if (/^tst-/.test(p.key)) { await run("update prof set status='ok' where kind=? and key=?", p.kind, p.key); continue; }
      if (o.v3 !== '1') { invalid.push([p.kind, p.key]); continue; }
      const E = fcheck_(p.kind, o); if (E.length) { invalid.push([p.kind, p.key]); continue; }
      const key = p.key;
      if (p.kind === 's') {
        if (!ST) continue;
        const s = ST.find(x => x.id === key); if (!s) continue;
        const g = INFG[key] || gk(s); INFG[key] = g;
        const i = INF[g][key] = INF[g][key] || {};
        i.m = jn_(o.m1, o.m2, o.m3); i.dob = o.dob; i.nid = o.nid;
        i.ar = [o.city, o.hay, o.near].filter(Boolean).join(' — ');
        i.ad = ['محلة ' + String(o.mahalla ?? ''), 'زقاق ' + String(o.zuqaq ?? ''), 'دار ' + String(o.dar ?? '')].join(' / ');
        i.gr = o.gr;
        i.x = { n1: o.n1, n2: o.n2, n3: o.n3, n4: o.n4, laqab: o.laqab || '', m1: o.m1, m2: o.m2, m3: o.m3, dob: o.dob, nid: o.nid, gphone: o.gphone, gr: o.gr, city: o.city, hay: o.hay, mahalla: o.mahalla, zuqaq: o.zuqaq, dar: o.dar, near: o.near, email: o.email || '', at: o.at || '' };
        chG.add(g);
        const gp = phN_(o.gphone); if (gp && s.p !== '0' + gp) { s.p = '0' + gp; chST = true; }
      } else {
        const nm = [o.n1, o.n2, o.n3, o.n4].filter(Boolean).join(' ');
        let f = await docJ_('staff/' + key);
        if (!f) {
          let mx = 0; for (const r of await all("select c.d from chunks c join docs d on c.id='d_'||d.p where d.p like 'staff/%' and d.h<>'DEL' and c.i=0")) { const m = /"ord":"?(-?\d+)/.exec(r.d); if (m) mx = Math.max(mx, +m[1]); }
          f = { id: key, name: nm, job: 'مدرس', status: 'مستمر', ord: String(mx + 1) };
        }
        const nf = Object.assign({}, f, { id: key });
        if (!nf.name) nf.name = nm;
        nf.fname = nm + (o.laqab ? ' ' + o.laqab : '');
        nf.mother = jn_(o.m1, o.m2, o.m3);
        for (const k of TMAP_) if (o[k]) nf[k] = o[k];
        nf.address = [o.city, o.hay, 'محلة ' + String(o.mahalla ?? ''), 'زقاق ' + String(o.zuqaq ?? ''), 'دار ' + String(o.dar ?? ''), o.near].filter(Boolean).join(' / ');
        const ph = [];
        for (const x of String(nf.phone || '').split(/[\s,،/]+/)) { const q = phN_(x); if (q && !ph.includes('0' + q)) ph.push('0' + q); }
        const q2 = phN_(o.phone2); if (q2 && !ph.includes('0' + q2)) ph.push('0' + q2);
        if (ph.length) nf.phone = ph.join(' ، ');
        await docW_('staff/' + key, nf);
        if (p.photo) { const d = await photo_(p.photo); if (d) await docW_('staffphoto/' + key, { d }); }
      }
      await run("update prof set status='ok' where kind=? and key=? and status='new'", p.kind, key);
      applied++;
    }
    for (const g of chG) await docW_('stuinfo/' + g, { json: JSON.stringify(INF[g]) });
    if (chST) await docW_('school/students', Object.assign({}, stuDoc, { list: ST }));
    let gf = 0; try { gf = await gap251_(); } catch (e) { }
    return { ok: 1, applied, invalid: invalid.length, gap: gf };
  } finally { await run("update kv set v='0' where k='APLOCK'"); }
}



/* v205: موظف عنده صلاحية الجدول ينشر البوابة فوراً — بس إذا نسخته كاملة (نفس الشعب وعدد الطلاب) حتى ما تنقص بيانات */
async function snapOk205_(b, a) {
  try {
    if (a.ro || !(a.secs || []).some(x => x === 't' || x === 'p')) return false;
    const n = JSON.parse(dec.decode(await gunz(unb64(String(b.z || '')))));
    const o0 = JSON.parse(await blobGet('snap') || '{}'); if (!o0.z) return false;
    const o = JSON.parse(dec.decode(await gunz(unb64(o0.z))));
    if (JSON.stringify(n.sn) !== JSON.stringify(o.sn) || !Array.isArray(n.cells) || n.cells.length !== o.cells.length) return false;
    const cnt = x => (x.stu || []).reduce((t, l) => t + (l || []).length, 0);
    if (cnt(n) < cnt(o) * 0.97 || (n.tch || []).length < (o.tch || []).length * 0.9) return false;
    /* v208: موظف ما يغيّر الجدول بالبوابة إلا إذا ملف الجدول أو بيانات المدرسين انحفظت بعد آخر نشر (نسخة جهازه مو قديمة) */
    if (JSON.stringify(n.cells) !== JSON.stringify(o.cells)) {
      const at = Date.parse(o0.at || o.at || '') || 0;
      const t1 = await dmeta_('school/timetable'), t2 = await dmeta_('school/config');
      if (!((t1 && +t1.at > at) || (t2 && +t2.at > at))) return false;
    }
    return true;
  } catch (e) { return false; }
}
/* ---------- v205: إشعارات حقيقية (Web Push) توصل حتى لو التطبيق مسدود ---------- */
const TST_S = 'tst-s', TST_T = 'tst-t', TST_SEC = 'شعبة تجريبية';
const TST_PS = { n: 'طالب تجريبي', s: 'الرابع العلمي أ', secs: [TST_SEC], st: 'جديد', test: 1, pre: { nid: '200900000001' }, days: [], g: [], res: 'حساب تجريبي' };
const TST_PT = { n: 'مدرس تجريبي', job: 'مدرس', test: 1, secs: [TST_SEC], studs: [TST_S], pre: { nid: '199000000002' } };
const TST_PH = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAFoAAABwCAIAAAAR/fAFAAABtElEQVR42u3bwVXDMBCEYWde+qAOWqAJLjSRCmiCfmiLE0d4sbQ78uj9vubFWn8ZW7K9ub28vx1sv5sggAMOOOCAAw444IADDjjgSNnuC8f+/vz666PXx8eSkm7+G/x/FJa7WDlOQSxB0fUtJr97RY754/GIKMLCJqIUC4+IgiwMIsqy6N6z4ipu3T+L9H4Oz6TYMQrpgMPJYVtQd4xFOuCAAw444IADjlwO57Pv8rFIBxxmDs/50jEK6bBwdAekaf+Kq7h1z4r7DVtzp6wLXvc5qKApwDBhKWX56Jm8FbGgti386f5ZzUFvGLdwcMABx0HX8Yrpdsnk4p5ZBl4yO11MHCWv2g0u7RzlPQfBN/hxjZRd6TA0vcQ8OqZVjmao1RYdIyraonxcpVvUjq4NLApr0B4WVZVoG4uSerSTxXxVPO8o4rhmNCZr034WMxVyskxzXD8aw3WSjjmOlGiMVUs64KjiyDpTBmomHaMcidE4WznpgAOOYo7cC8ep+kkHHHDA0caRfh19/ihIBxxwwAEHHHDAAQcccMABBxwbc6z6V+thb+knHXDAAUcnR/rV9Mn6fwDRvqXrlakP2gAAAABJRU5ErkJggg==';
const TST_PJS = {"n1": "طالب", "n2": "تجريبي", "n3": "للتجربة", "n4": "فقط", "laqab": "", "m1": "امنة", "m2": "علي", "m3": "حسن", "dob": "2009-01-01", "nid": "200900000001", "gphone": "07000000003", "gr": "لا", "city": "بغداد", "hay": "النهضة", "mahalla": "101", "zuqaq": "1", "dar": "1", "near": "قرب المدرسة", "email": "", "mother": "امنة علي حسن", "area": "بغداد — النهضة", "v3": "1", "at": "2026-10-29T00:00:00.000Z"};
const TST_PJT = {"n1": "مدرس", "n2": "تجريبي", "n3": "للتجربة", "n4": "فقط", "laqab": "", "m1": "امنة", "m2": "علي", "m3": "حسن", "gender": "ذكر", "birth": "1990-01-01", "birthPlace": "بغداد", "blood": "O+", "marital": "أعزب", "spouse": "", "marriageDate": "", "spouseBirth": "", "spouseJob": "", "spouseWork": "", "children": "0", "nid": "199000000002", "nidDate": "2020-01-01", "resCard": "", "resOffice": "", "passport": "", "card": "", "edu": "بكالوريوس", "spec": "تجريبي", "specFull": "", "college": "التربية", "dept": "تجريبي", "univ": "بغداد", "gradYear": "2012", "studyCountry": "العراق", "empNo": "", "type": "دائمي", "grade": "", "appoint": "2015-01-01", "start": "2020-01-01", "subjects": "", "prevSchool": "", "thanks": "0", "martyr": "لا", "polDism": "لا", "city": "بغداد", "hay": "النهضة", "mahalla": "101", "zuqaq": "1", "dar": "1", "near": "قرب المدرسة", "phone": "07000000002", "phone2": "", "email": "", "mother": "امنة علي حسن", "area": "بغداد — النهضة", "v3": "1", "at": "2026-10-29T00:00:00.000Z"};
let E205 = 0;
async function ens205_() {
  if (E205) return; E205 = 1;
  if ((await kvGet('E205')) === '3') return;
  for (const q of ['create table if not exists psub(id text primary key, kind text, key text, sub text, at text)',
    'create index if not exists psub_k on psub(kind,key)',
    'create table if not exists pushq(id integer primary key autoincrement, sid text, at text)']) { try { await run(q); } catch (e) { } }
  const t = now();
  for (const [k, key, n, ph, nid] of [])
    try { await run('insert or ignore into acc(kind,key,name,phone,created,updated,nid) values(?,?,?,?,?,?,?)', k, key, n, ph, t, t, nid); } catch (e) { }
  try {
    await blobPut('ph_tstph', TST_PH);
    for (const [k, key, n, j] of [])
      await run("insert or ignore into prof(kind,key,name,json,photo,updated,status) values(?,?,?,?,?,?,?)", k, key, n, JSON.stringify(j), 'tstph', t, 'ok');
  } catch (e) { }
  await kvPut('E205', '3');
}
const b64u = u8 => b64(u8).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
async function vapid205_() {
  if (MEMO.vapid) return MEMO.vapid;
  let v = await kvJ('VAPID', null);
  if (!v || !v.prv || !v.pub) {
    const kp = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
    const prv = await crypto.subtle.exportKey('jwk', kp.privateKey), raw = new Uint8Array(await crypto.subtle.exportKey('raw', kp.publicKey));
    v = { prv, pub: b64u(raw) }; await kvPut('VAPID', v);
  }
  return MEMO.vapid = v;
}
async function vapidAuth205_(ep) {
  const v = await vapid205_(), u = new URL(ep), aud = u.protocol + '//' + u.host;
  MEMO.vj = MEMO.vj || {}; if (MEMO.vj[aud]) return MEMO.vj[aud];
  const h = b64u(enc.encode(JSON.stringify({ typ: 'JWT', alg: 'ES256' }))), c = b64u(enc.encode(JSON.stringify({ aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: 'https://sinai-school.github.io' })));
  const key = await crypto.subtle.importKey('jwk', v.prv, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const sig = new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, enc.encode(h + '.' + c)));
  return MEMO.vj[aud] = 'vapid t=' + h + '.' + c + '.' + b64u(sig) + ', k=' + v.pub;
}
async function psubPut205_(kind, key, sub) {
  let o = sub; try { if (typeof o === 'string') o = JSON.parse(o); } catch (e) { return { err: 'sub' }; }
  const ep = o && String(o.endpoint || ''); if (!/^https:\/\//.test(ep) || ep.length > 900) return { err: 'sub' };
  const id = [...new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(ep)))].slice(0, 12).map(b => b.toString(16).padStart(2, '0')).join('');
  await run('insert into psub(id,kind,key,sub,at) values(?,?,?,?,?) on conflict(id) do update set kind=excluded.kind,key=excluded.key,sub=excluded.sub,at=excluded.at', id, kind, key, JSON.stringify({ endpoint: ep }), now());
  return { ok: 1, id, k: (await vapid205_()).pub };
}
/* إرسال تنبيه فارغ (بدون محتوى): التطبيق يجيب آخر تبليغ بنفسه ويعرضه بصوت */
async function pushOne205_(sid, ep) {
  try {
    const r = await fetch(ep, { method: 'POST', headers: { TTL: '172800', Urgency: 'high', Authorization: await vapidAuth205_(ep), 'Content-Length': '0' } });
    if (r.status === 404 || r.status === 410) await run('delete from psub where id=?', sid);
    return r.status;
  } catch (e) { return 0; }
}
async function pushSend205_(lim) {
  await ens205_();
  await ens270_();
  const L = await all('select q.id qid, q.sid, q.m, p.sub from pushq q left join psub p on p.id=q.sid order by q.id limit ?', lim || 40);
  if (!L.length) return 0;
  await run('delete from pushq where id<=?', L[L.length - 1].qid);
  let n = 0; const seen = new Set;
  for (const x of L) {
    if (!x.sub || seen.has(x.sid)) continue; seen.add(x.sid); let o = {}; try { o = JSON.parse(x.sub); } catch (e) { }
    if (o.apns) { await apnsOne270_(x.sid, o.apns, x.m); n++; continue; }
    if (o.endpoint) { await pushOne205_(x.sid, o.endpoint); n++; }
  }
  return n;
}
async function pushTo205_(pred, msg) {
  await ens205_(); await ens270_();
  const S = (await all('select id,kind,key from psub')).filter(pred); if (!S.length) return { ok: 1, n: 0 };
  const m = msg ? JSON.stringify(msg).slice(0, 1500) : null;
  const st = S.map(x => DB.prepare('insert into pushq(sid,at,m) values(?,?,?)').bind(x.id, now(), m));
  for (let i = 0; i < st.length; i += 40) await DB.batch(st.slice(i, i + 40));
  const n = await pushSend205_(35);
  return { ok: 1, n: S.length, sent: n };
}
async function pushNote205_(o) {
  const P = await private_(), sc = String(o.scope || ''), t = String(o.target || '');
  const secsOf = (kind, key) => { const v = (P[kind] || {})[key] || {}; return v.secs || (v.s ? [v.s] : []); };
  const msg = { t: (o.from ? String(o.from) + ': ' : '') + String(o.title || 'تبليغ جديد'), b: String(o.body || '').replace(/\s+/g, ' ').slice(0, 220), id: String(o.id || '') };
  return pushTo205_(x => {
    if (x.kind === 'o') return false;
    if (sc === 'all') return true;
    if (sc === 'allS') return x.kind === 's';
    if (sc === 'allT') return x.kind === 't';
    if (sc === 'one') return t === x.kind + ':' + x.key;
    if (sc === 'sec') return x.kind === 's' && secsOf('s', x.key).includes(t);
    if (sc === 'grd') return x.kind === 's' && grdHit_(t, secsOf('s', x.key));
    if (sc === 'exg') return x.kind === 's' && t.split('|').some(g => g && secsOf('s', x.key).some(s => s === g || String(s).startsWith(g + ' ')));
    if (sc === 'exs') return x.kind === 's' && t.split('|').includes(x.key);
    return false;
  }, msg);
}

/* v270: إشعارات آبل الفورية (APNs) لتطبيق الآيفون — الجهاز يسجّل رمزه (a:"apns") بنفس جدول psub ({apns:<رمز>})،
   والإرسال بمفتاح kv APNS ({kid,team,topic,p8}) — JWT ES256 يتجدد كل ٤٠ دقيقة. بدون المفتاح: ولا شي يتغيّر */
let E270 = 0;
async function ens270_() {
  if (E270) return; E270 = 1;
  if ((await kvGet('E270')) === '1') return;
  try { await run('alter table pushq add column m text'); } catch (e) { }
  await kvPut('E270', '1');
}
async function apnsPut270_(kind, key, tok, del) {
  tok = String(tok || '').toLowerCase().replace(/[^0-9a-f]/g, '');
  if (tok.length < 32 || tok.length > 200) return { err: 'tok' };
  const id = 'ap' + [...new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(tok)))].slice(0, 11).map(b => b.toString(16).padStart(2, '0')).join('');
  if (del) { await run('delete from psub where id=?', id); return { ok: 1 }; }
  await run('insert into psub(id,kind,key,sub,at) values(?,?,?,?,?) on conflict(id) do update set kind=excluded.kind,key=excluded.key,sub=excluded.sub,at=excluded.at', id, kind, key, JSON.stringify({ apns: tok }), now());
  const K = await kvJ('APNS', null), E = await kvJ('APNSERR', null), O = await kvGet('APNSOK');
  /* live = الخادم يرسل فعلاً (المفتاح موجود وآخر خطأ ما أحدث من آخر نجاح) — الجهاز يوقف الإشعار المحلي المكرر */
  const bad = E && E.s !== 400 && E.s !== 410 && (!O || String(E.at) > String(O));
  return { ok: 1, id, live: K && K.p8 && !bad ? 1 : 0 };
}
async function apnsJwt270_() {
  const K = MEMO.apnsK || (MEMO.apnsK = await kvJ('APNS', null));
  if (!K || !K.p8 || !K.kid || !K.team) return null;
  let J = MEMO.apnsJ; if (!J) { J = await kvJ('APNSJWT', null); MEMO.apnsJ = J; }
  const t = Math.floor(Date.now() / 1000);
  if (J && J.k === K.kid && t - J.iat < 40 * 60) return { K, jwt: J.jwt };
  const der = Uint8Array.from(atob(String(K.p8).replace(/-----[^-]+-----/g, '').replace(/\s+/g, '')), c => c.charCodeAt(0));
  const key = await crypto.subtle.importKey('pkcs8', der, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const h = b64u(enc.encode(JSON.stringify({ alg: 'ES256', kid: K.kid }))), c = b64u(enc.encode(JSON.stringify({ iss: K.team, iat: t })));
  const sig = new Uint8Array(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, enc.encode(h + '.' + c)));
  J = { k: K.kid, iat: t, jwt: h + '.' + c + '.' + b64u(sig) }; MEMO.apnsJ = J;
  try { await kvPut('APNSJWT', J); } catch (e) { }
  return { K, jwt: J.jwt };
}
async function apnsOne270_(sid, tok, m) {
  try {
    const A = await apnsJwt270_(); if (!A) return 0;
    let o = {}; try { o = m ? JSON.parse(m) : {}; } catch (e) { }
    const title = String(o.t || 'إعدادية سيناء للبنين'), body = String(o.b || 'لديك تبليغ جديد — اضغط لعرضه');
    const p = { aps: { alert: { title, body }, sound: 'default', 'thread-id': 'notes', 'interruption-level': 'time-sensitive' }, id: String(o.id || '') };
    const H = { authorization: 'bearer ' + A.jwt, 'apns-topic': A.K.topic || 'iq.sinai.school', 'apns-push-type': 'alert', 'apns-priority': '10', 'apns-expiration': String(Math.floor(Date.now() / 1000) + 2 * 86400), 'content-type': 'application/json' };
    if (o.id) H['apns-collapse-id'] = String(o.id).slice(0, 60);
    const r = await fetch('https://' + (A.K.host || 'api.push.apple.com') + '/3/device/' + tok, { method: 'POST', headers: H, body: JSON.stringify(p) });
    if (r.status === 410 || r.status === 400) {
      let why = ''; try { why = (await r.json()).reason || ''; } catch (e) { }
      if (r.status === 410 || /BadDeviceToken|DeviceTokenNotForTopic/.test(why)) await run('delete from psub where id=?', sid);
      try { await kvPut('APNSERR', { at: now(), s: r.status, why }); } catch (e) { }
    } else if (r.status === 403) { MEMO.apnsJ = null; try { await run("delete from kv where k='APNSJWT'"); await kvPut('APNSERR', { at: now(), s: 403, why: (await r.text()).slice(0, 200) }); } catch (e) { } }
    else if (r.status === 200) { try { if (!MEMO.apnsOk) { MEMO.apnsOk = 1; await kvPut('APNSOK', now()); } } catch (e) { } }
    return r.status;
  } catch (e) { try { await kvPut('APNSERR', { at: now(), s: 0, why: String(e && e.message || e).slice(0, 200) }); } catch (x) { } return 0; }
}

/* ---------- الدخول ---------- */
export default {
  async scheduled(ev, env, ctx) { DB = env.DB; ENV = env; MEMO = {}; ORIGIN = ''; try { const sv = +(await kvGet('SAVER') || 0), m = new Date(ev.scheduledTime || Date.now()).getUTCMinutes(); if ((sv >= 2 && m % 10) || (sv >= 1 && m % 3)) return; } catch (e) { } try { await mvblob_(6); } catch (e) { } try { if (env.ARC) await arMv238_(4); } catch (e) { } try { await pushSend205_(40); } catch (e) { } try { await applyAll_(); } catch (e) { } },
  async fetch(req, env, ctx) {
    CTX303 = ctx || null;
    DB = env.DB; ENV = env; MEMO = {}; const u = new URL(req.url); ORIGIN = u.origin; HDR_ORIGIN = req.headers.get('Origin') || ''; RL215IP = req.headers.get('CF-Connecting-IP') || '';
    if (req.method === 'OPTIONS') return new Response(null, { headers: J });
    try {
      if (req.method === 'GET') {
        if (u.pathname === '/pk') return out({ ok: 1, pub: (await pk_()).pub });
        /* v211: تنزيل تطبيق أندرويد من خادم المدرسة (بعض شبكات الإنترنت تحجب ملفات GitHub فالتطبيق ما ينزل) */
        if (u.pathname === '/apk' || u.pathname === '/sinai-school.apk') {
          const cache = caches.default, ck = new Request(ORIGIN + '/apk-cache?v=' + encodeURIComponent(u.searchParams.get('v') || Math.floor(Date.now() / 6e5)));
          let r = await cache.match(ck);
          if (!r) {
            const g = await fetch('https://github.com/sinai-school/sinai-school.github.io/releases/latest/download/sinai-school.apk', { redirect: 'follow', headers: { 'User-Agent': 'sinai-school' } });
            if (!g.ok) return new Response('تعذّر تنزيل التطبيق، حاول بعد قليل', { status: 502, headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
            const b = await g.arrayBuffer();
            r = new Response(b, { headers: { 'Content-Type': 'application/vnd.android.package-archive', 'Content-Disposition': 'attachment; filename="sinai-school.apk"', 'Cache-Control': 'public, max-age=1800', 'Access-Control-Allow-Origin': '*' } });
            try { await cache.put(ck, r.clone()); } catch (x) { }
          }
          return r;
        }
        let m = u.pathname.match(/^\/f\/([A-Za-z0-9_-]+)$/);
        if (m) { if (FALIAS226[m[1]]) m[1] = FALIAS226[m[1]]; const f = await one('select * from files where id=?', m[1]), d = f && await blobGet('f_' + m[1]); if (!d) return new Response('not found', { status: 404 }); /* v222: الملفات الخطرة (صفحات/سكربتات) تنزل تنزيل بس وما تنفتح كصفحة — منع سكربت مدسوس بمرفق */ const safe = /^(image\/(jpeg|png|webp|gif)|application\/pdf|audio\/|video\/)/i.test(f.m || ''); return new Response(unb64(d), { headers: { 'Content-Type': safe ? f.m : 'application/octet-stream', 'Content-Disposition': (safe ? 'inline' : 'attachment') + '; filename*=UTF-8\'\'' + encodeURIComponent(f.n), 'Cache-Control': 'public, max-age=31536000, immutable', 'Access-Control-Allow-Origin': '*', 'X-Content-Type-Options': 'nosniff', ...(/pdf/i.test(f.m || '') && safe ? {} : { 'Content-Security-Policy': "default-src 'none'; img-src 'self' data:; media-src 'self'; style-src 'unsafe-inline'; sandbox" }) } }); }
        m = u.pathname.match(/^\/bk\/([A-Za-z0-9_-]+)$/);
        if (m) { const k = await exK_('mac'); if (!k || u.searchParams.get('k') !== (await hm_(k, 'bk|' + m[1])).slice(0, 22)) return new Response('no', { status: 403 }); const s = await blobGet('bk_' + m[1]); const f = await one('select name from bk where id=?', m[1]); return new Response(s || '', { headers: { 'Content-Type': 'application/json; charset=utf-8', 'Content-Disposition': 'attachment; filename*=UTF-8\'\'' + encodeURIComponent(f ? f.name : 'backup.json') } }); }
        return out({ ok: 1, service: 'sinai-portal', host: 'cloudflare', v: 5, nid: 1, bk: 1, stf: 1, fast: 1, bridge: 1, files: 1, seen: 1, relay: 1, v6: 1, fget: 1, snap: 1, v7: 1, sent: 1, v8: 1, up: 1, v202: 1, v204: 1, ar238: 1, r2: ENV.ARC ? 1 : 0, ready: (await secret_()) ? 1 : 0 });
      }
      if (u.pathname === '/ar238' || u.pathname === '/ar238u') { if (RL215_({ a: 'ar238' })) return out({ err: 'many' }); return await arHttp238_(req, u); }
      let b; try { b = JSON.parse(await req.text() || '{}'); } catch (x) { return out({ err: 'action' }); }
      return out(await handle(b));
    } catch (err) { return out({ err: 'server', msg: String(err && err.stack || err).slice(0, 400) }); }
  }
};

/* ---------- v206: الحسابات التجريبية الكاملة، تبليغ تفعيل الإشعارات، تبليغ تحديث الجدول ---------- */
async function snapJ206_(z) {
  if (!z) { if (MEMO.snapJ) return MEMO.snapJ; const o = JSON.parse(await blobGet('snap') || '{}'); z = o.z; if (!z) return null; return MEMO.snapJ = JSON.parse(dec.decode(await gunz(unb64(z)))); }
  return JSON.parse(dec.decode(await gunz(unb64(z))));
}
const TT206 = j => j ? JSON.stringify([j.sn, j.days, j.per, j.times, j.cells]) : '';
async function ttNote206_(oz, nz) {
  if (!oz) return;
  const a = await snapJ206_(oz), b = await snapJ206_(nz);
  if (!a || !b || TT206(a) === TT206(b)) return;
  /* v208: التبليغ بس إذا ملف الجدول نفسه انحفظ قبل شوية (تعديل حقيقي) — مو لأن جهاز بنسخة قديمة نشر البوابة */
  const te = await dmeta_('school/timetable');
  if (!te || Date.now() - (+te.at || 0) > 30 * 60e3) return;
  const last = Date.parse((await kvGet('TTN206')) || '') || 0;
  if (last >= (+te.at || 0)) return;
  if (Date.now() - last < 20 * 60e3) return;
  await kvPut('TTN206', now());
  await noteAdd_({ id: 'tt' + uid().slice(0, 10), scope: 'all', target: '', from: 'إدارة المدرسة', title: 'تم تحديث جدول الدروس الأسبوعي', body: 'طرأ تعديل على جدول الدروس الأسبوعي — افتح «جدولي» لعرض الجدول الجديد.', date: now(), cat: 'adm', files: '' });
}
let E206 = 0;
async function ens206_() {
  if (E206) return; E206 = 1;
  if ((await kvGet('E206')) === '1') return;
  await kvPut('E206', '1');
  if (await noteHas_('n206push')) return;
  await noteAdd_({ id: 'n206push', scope: 'all', target: '', from: 'إدارة المدرسة', title: 'مهم: فعّل الإشعارات', body: 'لتصلك التبليغات والدرجات وتحديثات جدول الدروس فوراً وبصوت: افتح البوابة أو التطبيق واضغط «تفعيل الإشعارات» ثم «سماح». على الآيفون: أضف البوابة للشاشة الرئيسية من Safari (مشاركة ← إضافة إلى الشاشة الرئيسية) وافتحها من الأيقونة ثم فعّل الإشعارات.', date: now(), cat: 'adm', files: '' });
}
const TST_SECS206 = ['الرابع العلمي', 'الرابع الأدبي', 'الخامس العلمي', 'الخامس الأدبي', 'السادس العلمي', 'السادس الأدبي'];
async function tstDemoG206_(sec) {
  const j = await snapJ206_(); if (!j || !Array.isArray(j.sn)) return [];
  const i = j.sn.indexOf(sec); if (i < 0) return [];
  const seen = []; for (const c of (j.cells[i] || [])) if (Array.isArray(c) && j.subj[c[0]] && !seen.includes(j.subj[c[0]])) seen.push(j.subj[c[0]]);
  return seen.map((n, k) => { const v = d => String(Math.min(100, 62 + ((k * 7 + d * 5) % 34))); const a = v(1), m = v(2), bb = v(3), y = String(Math.round((+a + +m + +bb) / 3)), e = v(4), f = String(Math.round((+y + +e) / 2)); return [n, a, m, bb, y, e, f]; });
}
const cl206 = (v, n) => String(v == null ? '' : v).slice(0, n || 80);
async function tstPS206_() {
  const X = await kvJ('TST206', {}), s = X.s || {}, sec = cl206(s.sec || 'الرابع العلمي أ');
  const g = Array.isArray(s.g) && s.g.length ? s.g : await tstDemoG206_(sec);
  const days = Array.isArray(s.days) ? s.days : [];
  const abs = days.length, aw = abs >= 21 ? 'إنذار بالفصل' : abs >= 14 ? 'إنذار نهائي' : abs >= 7 ? 'إنذار أولي' : '';
  return { ...TST_PS, s: sec, secs: [sec, TST_SEC], g, days, abs, aw, res: s.res != null ? cl206(s.res, 200) : 'ناجح', test: 1, demo: !(Array.isArray(s.g) && s.g.length) ? 1 : 0 };
}
async function tstPT206_() {
  const X = await kvJ('TST206', {}), t = X.t || {}, P = TST_PT;
  return { ...P, as: cl206(t.as || ''), studs2: [[TST_S, 'طالب تجريبي', TST_SEC]] };
}
async function tstSave206_(X) { await kvPut('TST206', X); await privBump_(); }
async function tstSelf206_(y, b) {
  const X = await kvJ('TST206', {});
  if (y.kind === 's' && b.sec != null) { const sec = cl206(b.sec); const j = await snapJ206_(); if (j && Array.isArray(j.sn) && !j.sn.includes(sec)) return { err: 'sec' }; X.s = { ...(X.s || {}), sec }; if (!(X.s.gm)) delete X.s.g; }
  if (y.kind === 't' && b.as != null) X.t = { ...(X.t || {}), as: cl206(b.as) };
  await tstSave206_(X); return { ok: 1 };
}
async function tstAdm206_(b) {
  const X = await kvJ('TST206', {}), s = b.s, t = b.t;
  if (s && typeof s === 'object') {
    const o = { ...(X.s || {}) };
    if (s.sec != null) o.sec = cl206(s.sec);
    if (s.g !== undefined) { if (Array.isArray(s.g) && s.g.length) { o.g = s.g.slice(0, 40).map(r => (Array.isArray(r) ? r : []).slice(0, 7).map((v, i) => cl206(v, i ? 10 : 80))); o.gm = 1; } else { delete o.g; delete o.gm; } }
    if (s.days !== undefined) o.days = (Array.isArray(s.days) ? s.days : []).map(String).filter(d => /^\d{4}-\d{2}-\d{2}$/.test(d)).slice(0, 60);
    if (s.res !== undefined) o.res = cl206(s.res, 200);
    X.s = o;
  }
  if (t && typeof t === 'object') X.t = { ...(X.t || {}), as: cl206(t.as || '') };
  if (b.reset) { delete X.s; delete X.t; }
  await tstSave206_(X);
  return { ok: 1, x: X, ps: await tstPS206_(), pt: await tstPT206_() };
}

/* ---------- v207: استيراد بوردات السادس من OneDrive للأرشيف ----------
   مدير النظام يفتح نافذة استيراد (٣٠ دقيقة، عملية imp207open)، وصفحة OneDrive (بحساب المدرسة) ترفع الصور قطعة قطعة.
   يقبل بس من onedrive.live.com وبس داخل النافذة، وبس ملفات الأرشيف (arch/ و archpart/). */
async function imp207_(b) {
  const until = +(await kvGet('IMP207')) || 0;
  if (Date.now() > until) return { err: 'closed' };
  if (!/^https:\/\/onedrive\.live\.com$/.test(HDR_ORIGIN)) return { err: 'origin' };
  /* v223: «من وين جاي الطلب» (Origin) ينزوّر من برة المتصفح — لازم رمز سري. المحفوظ بالخادم بصمته بس (IMP207T = sha256)، والرمز نفسه ما ينكتب بالمستودع */
  const th = await kvGet('IMP207T'); if (!th) return { err: 'closed' };
  const hx = [...new Uint8Array(await crypto.subtle.digest('SHA-256', enc.encode(String(b.t || ''))))].map(x => x.toString(16).padStart(2, '0')).join('');
  if (!b.t || hx !== th) { try { await fail_('imp207_bad', 3600); } catch (e) { } return { err: 'auth' }; }
  const id = String(b.id || '');
  if (!/^[a-z0-9]{8,40}$/.test(id)) return { err: 'id' };
  if (b.part != null) {
    const i = +b.part, d = String(b.d || '');
    if (!(i >= 0 && i < 2000) || !d || d.length > 300000 || !/^[A-Za-z0-9+/=]+$/.test(d)) return { err: 'data' };
    const t = canon_({ d }); const r = await dput_('archpart/' + id + '_' + i, t, syH_(t), 'o:imp207', null);
    return { ok: 1, rev: r.rev };
  }
  const m = b.meta || {};
  const o = { at: String(m.at || now()), at2: Date.now() + '_' + id.slice(0, 8), cls: String(m.cls || '').slice(0, 80), idx: String(m.idx || '').slice(0, 200000), name: String(m.name || '').slice(0, 200), notes: String(m.notes || '').slice(0, 300), parts: +m.parts || 1, sec: m.sec === 'rec' ? 'rec' : 'brd', size: +m.size || 0, src: 'db', title: String(m.title || '').slice(0, 200), type: /^(image\/(jpeg|png)|application\/pdf)$/.test(m.type) ? m.type : 'image/jpeg', yr: String(m.yr || '').slice(0, 20) };
  const t = canon_(o); const r = await dput_('arch/' + id, t, syH_(t), 'o:imp207', null);
  return { ok: 1, rev: r.rev };
}

/* ---------- v215 ---------- */
/* حد الطلبات: لكل جهاز (IP) بالذاكرة — ٢٤٠ طلب بالدقيقة، والدخول ٢٠ محاولة بالدقيقة (فوق حد المحاولات الخاطئة الموجود) */
const RL215 = new Map(); let RL215IP = '';
function RL215_(b) {
  try {
    const ip = RL215IP || ''; if (!ip) return false;
    const t = Math.floor(Date.now() / 60e3), lg = /^(login|reg)$/.test(String(b && b.a || '')) || (b && b.a === 'stf' && b.op === 'login');
    const k = ip + '|' + t + (lg ? '|l' : ''), n = (RL215.get(k) || 0) + 1; RL215.set(k, n);
    if (RL215.size > 5000) { for (const x of RL215.keys()) { if (!x.includes('|' + t)) RL215.delete(x); } }
    /* v224: ٢٤٠ طلب/دقيقة چان قليل — شبكة المدرسة وشبكات الموبايل تطلّع عشرات الأجهزة بنفس العنوان، فيطلع «many» لناس عاديين (فحص التبليغات كل ٢٠ ثانية + تحميل الأرشيف) */
    return lg ? n > 40 : n > 1500;
  } catch (e) { return false; }
}
/* v268 (25/11، موافقة المستخدم): حساب الطالب التجريبي يرجع لمراجعة آبل — دخول البوابة «test / 1234» (الطلاب فقط) */
let E268 = 0;
async function ens268_() {
  if (E268) return; E268 = 1;
  if ((await kvGet('E268')) === '1') return;
  const t = now();
  await run('insert or ignore into acc(kind,key,name,phone,created,updated,nid) values(?,?,?,?,?,?,?)', 's', TST_S, 'طالب تجريبي', '07000000001', t, t, '200900000001');
  try { await blobPut('ph_tstph', TST_PH); } catch (e) { }
  await run("insert or ignore into prof(kind,key,name,json,photo,updated,status) values(?,?,?,?,?,?,?)", 's', TST_S, 'طالب تجريبي', JSON.stringify(TST_PJS), 'tstph', t, 'ok');
  await privBump_();
  await kvPut('E268', '1');
}
/* حذف الحسابات التجريبية من الخادم (مرة وحدة) */
let E215 = 0;
async function ens215_() {
  if (E215) return; E215 = 1;
  if ((await kvGet('E215')) === '1') return;
  for (const q of ["delete from acc where key in ('tst-s','tst-t')", "delete from prof where key in ('tst-s','tst-t')", "delete from notes where target in ('s:tst-s','t:tst-t')", "delete from kv where k='TST206'"]) { try { await run(q); } catch (e) { } }
  try { await run("delete from psub where key in ('tst-s','tst-t')"); } catch (e) { }
  try { await run("delete from seen where key in ('tst-s','tst-t')"); } catch (e) { }
  MEMO.priv = null; MEMO.notes = null; try { gcDel('notes'); } catch (e) { }
  await kvPut('E215', '1');
}
/* تبليغ الطالب فوراً بغيابه: الجهاز اللي يسجل الغياب يرسل [معرّف الطالب، مجموع غياباته، 1 غائب / 0 انشال الغياب] */
async function absN215_(b, a) {
  const d = String(b.d || '');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return { err: 'data' };
  if (a.ro || !reOf(a).test('attendance/' + d) || !canW222_(a, 'attendance/' + d)) return { err: 'role' };
  const L = Array.isArray(b.L) ? b.L.slice(0, 300) : [];
  const [y, m, dd] = d.split('-'), dt = [+dd, +m, +y].join('\u200f/\u200f').replace(/[0-9]/g, k => '٠١٢٣٤٥٦٧٨٩'[k]);
  const ar = n => String(n).replace(/[0-9]/g, k => '٠١٢٣٤٥٦٧٨٩'[k]);
  let sent = 0, del = 0;
  /* v243c: التبليغ بيه اسم الطالب وشعبته (طلب المستخدم) */
  let PV = null; try { PV = await kvJ('priv', null); } catch (e) { }
  for (const x of L) {
    if (!Array.isArray(x)) continue;
    const id = String(x[0] || '').slice(0, 60); if (!/^[A-Za-z0-9_\-]+$/.test(id)) continue;
    const nid = ('ab' + d.replace(/-/g, '') + id).slice(0, 80);
    const ps = PV && PV.s && PV.s[id], who = ps && ps.n ? 'الطالب: ' + ps.n + (ps.s ? ' — ' + ps.s : '') + '\n' : '';
    if (+x[2] === 1) {
      if (await noteHas_(nid)) continue;
      const n = Math.max(0, +x[1] || 0);
      await noteAdd_({ id: nid, scope: 'one', target: 's:' + id, from: 'إدارة المدرسة', title: 'تم تسجيل غيابك — ' + dt, body: who + 'تم تسجيل غيابك يوم ' + dt + '.\nمجموع أيام غيابك حتى الآن: ' + ar(n) + ' يوم.\nإن كان لديك عذر فراجع إدارة المدرسة.', date: now(), cat: 'abs', files: '' });
      sent++;
    } else { try { await run('delete from notes where id=?', nid); del++; } catch (e) { } }
  }
  if (del) await notesDel234_();
  return { ok: 1, sent, del };
}

/* v306: إنذارات الغياب — تبليغ + إشعار للطالب مرة واحدة لكل مستوى بالعام الدراسي (٧/١٤/٢١/٢٦ يوماً).
   «إنذار بالفصل» تنبيه فقط؛ الفصل بأمر إداري من المدرسة. */
async function warn306_(b, a) {
  if (a.ro || !canW222_(a, 'attendance/2000-01-01')) return { err: 'role' };
  const y = String(+b.y || 0); if (!/^20\d\d$/.test(y)) return { err: 'data' };
  const L = Array.isArray(b.L) ? b.L.slice(0, 60) : [];
  const ar = n => String(n).replace(/[0-9]/g, k => '٠١٢٣٤٥٦٧٨٩'[k]);
  const days = n => n % 100 >= 3 && n % 100 <= 10 ? ar(n) + ' أيام' : ar(n) + ' يوماً';
  const T = { 1: 'إنذار أوّلي بالغياب', 2: 'إنذار ثانٍ بالغياب', 3: 'إنذار نهائي بالغياب', 4: 'إنذار بالفصل بسبب الغياب' };
  let PV = null; try { PV = await kvJ('priv', null); } catch (e) { }
  /* v307: الإنذار يتأكد من بيانات الخادم نفسه (الغياب اليومي المحفوظ + التعديل اليدوي المحفوظ) — مو من رقم الجهاز */
  const SD = await srvDays307_(y);
  const lvOf = d => d >= 26 ? 4 : d >= 21 ? 3 : d >= 14 ? 2 : d >= 7 ? 1 : 0;
  let sent = 0, skip = 0; const sk = [];
  for (const x of L) {
    if (!Array.isArray(x)) continue;
    const id = String(x[0] || '').slice(0, 60), lv = +x[1];
    if (!/^[A-Za-z0-9_\-]+$/.test(id) || !T[lv]) continue;
    const n = SD[id] || 0; if (lvOf(n) < lv) { skip++; sk.push(id); continue; }
    const nid = ('wn' + y + lv + id).slice(0, 80);
    if (await noteHas_(nid)) continue;
    const ps = PV && PV.s && PV.s[id], who = ps && ps.n ? 'الطالب: ' + ps.n + (ps.s ? ' — ' + ps.s : '') + '\n' : '';
    const tail = lv === 4 ? 'وقد بلغت الحد الموجب للفصل حسب التعليمات. يجب مراجعة إدارة المدرسة مع ولي أمرك فوراً.' : lv === 3 ? 'هذا هو الإنذار النهائي، وأي غياب آخر قد يعرّضك للفصل. راجع إدارة المدرسة مع ولي أمرك.' : 'يُرجى الالتزام بالدوام، وإن كان لديك عذر فراجع إدارة المدرسة.';
    await noteAdd_({ id: nid, scope: 'one', target: 's:' + id, from: 'إدارة المدرسة', title: T[lv], body: who + 'بلغ مجموع أيام غيابك في هذا العام الدراسي ' + days(n) + '.\n' + tail, date: now(), cat: 'abs', files: '' });
    sent++;
  }
  return { ok: 1, sent, skip, sk };
}
let SD307 = null, SD307t = 0, SD307y = '';
async function srvDays307_(y) {
  if (SD307 && SD307y === y && Date.now() - SD307t < 60000) return SD307;
  const y0 = +y, M = {};
  const R = await all("select p from docs where p >= ? and p < ? and h <> 'DEL'", 'attendance/' + y0 + '-09-01', 'attendance/' + (y0 + 1) + '-09-01');
  for (const r of R) {
    const d = String(r.p).slice(11); if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) continue;
    const wd = new Date(d + 'T12:00:00Z').getUTCDay(); if (wd === 5 || wd === 6) continue;
    let o = await docJ_(r.p); if (o && typeof o.json === 'string') { try { o = JSON.parse(o.json); } catch (e) { } }
    const m = (o && o.m) || {}; const ym = d.slice(0, 7);
    for (const id in m) if (m[id] === 'غ') { const t = (M[id] = M[id] || {}); t[ym] = (t[ym] || 0) + 1; }
  }
  let F = await docJ_('forms/abm306'); if (F && typeof F.json === 'string') { try { F = JSON.parse(F.json); } catch (e) { } }
  const V = (F && F.v) || {};
  for (const id in V) for (const ym in V[id]) { const g = V[id][ym] && V[id][ym].g; if (g != null && g !== '' && isFinite(+g)) { const t = (M[id] = M[id] || {}); t[ym] = +g; } }
  const D = {}; for (const id in M) D[id] = Object.keys(M[id]).filter(ym => ym >= y0 + '-09' && ym < (y0 + 1) + '-09').reduce((a, ym) => a + (M[id][ym] || 0), 0);
  SD307 = D; SD307t = Date.now(); SD307y = y; return D;
}

/* =====================================================================
   v238: بوابة الأرشفة الإلكترونية (لمدير النظام فقط)
   - سجلات القيد العام (القيود ١–٥٩ وما يُضاف كل عام) + أرشيف السجلات الوسطية.
   - الفهرس بقاعدة مستقلة sinai_arch (ADB) — جداول صغيرة مفهرسة، لا تمسّ قاعدة النظام.
   - الصور: R2 (ARC) إذا كان مفعّلاً، وإلا قواعد الملفات (جدول arb، ثنائي) — والنقل إلى R2 تلقائي لاحقاً.
   - كل استبدال نسخة جديدة؛ القديمة محفوظة وتُسترجع، وسجل عمليات arlog.
   ===================================================================== */
const ADB_ = () => (ENV && ENV.ADB) || DB;
const aAll_ = (q, ...a) => ADB_().prepare(q).bind(...a).all().then(r => r.results || []);
const aOne_ = (q, ...a) => ADB_().prepare(q).bind(...a).first();
const aRun_ = (q, ...a) => ADB_().prepare(q).bind(...a).run();
let EAR238 = 0;
async function ensAr238_() {
  if (EAR238) return; const D = ADB_();
  await D.batch([
    'create table if not exists arbk(id text primary key, kind text, n integer, p0 text, p1 text, yr text, title text, note text, ord integer, rv integer, del integer default 0, at integer, cls text, rd integer)',
    'create table if not exists arpg(bk text, pg text, v text, rv integer, at integer, w integer, h integer, sz integer, nv integer, nt text, primary key(bk,pg))',
    'create index if not exists arpg_rv on arpg(rv)',
    'create index if not exists arbk_rv on arbk(rv)',
    'create table if not exists arvr(id text primary key, bk text, pg text, at integer, by text, sz integer, w integer, h integer, nt text, st text, mime text, th text)',
    'create index if not exists arvr_bp on arvr(bk,pg)',
    'create index if not exists arvr_st on arvr(st)',
    'create table if not exists arlog(seq integer primary key autoincrement, at integer, by text, op text, bk text, pg text, x text)',
    'create table if not exists arkv(k text primary key, v text)'
  ].map(q => D.prepare(q)));
  EAR238 = 1;
}
async function arRv_() {
  const r = await aOne_("insert into arkv(k,v) values('rv','1') on conflict(k) do update set v=cast(cast(v as integer)+1 as text) returning v");
  return +(r && r.v) || 1;
}
const arLog_ = (by, op, bk, pg, x) => aRun_('insert into arlog(at,by,op,bk,pg,x) values(?,?,?,?,?,?)', Date.now(), String(by || ''), op, String(bk || ''), String(pg || ''), String(x || '').slice(0, 400));
/* رقم الصفحة: أرقام لاتينية + حرف عربي اختياري (مثل 2183أ) */
const arPg_ = v => { const t = ar2en(v).replace(/\s+/g, '').trim(); return /^\d{1,6}[ء-ي]?$/.test(t) ? String(+t.match(/^\d+/)[0]) + t.replace(/^\d+/, '') : ''; };
const arBk_ = v => { const t = String(v || ''); return /^(q|[wb][a-z0-9]{6,32})$/.test(t) ? t : ''; };
const AR_CLS = { m3: 'الثالث المتوسط', s6i: 'السادس العلمي', s6a: 'السادس الأدبي' };
const arTxt_ = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, n || 300);

/* ---------- تخزين الصور ---------- */
const AR_FD = () => { const L = FDBS_(); return L.length > 1 ? L.slice(1).reverse() : L; }; /* sinai_files ممتلئة — نبدأ من الأفرغ */
const AR_ROW = 1800000;
async function arBlobPut_(key, bytes, mime) {
  if (ENV.ARC) { await ENV.ARC.put(key, bytes, { httpMetadata: { contentType: mime || 'application/octet-stream' } }); return 'r2'; }
  const u8 = new Uint8Array(bytes), all = FDBS_();
  for (const F of AR_FD()) {
    try {
      await F.prepare('create table if not exists arb(id text, i integer, d blob, primary key(id,i))').run();
      const st = [F.prepare('delete from arb where id=?').bind(key)];
      for (let i = 0, n = 0; i < u8.length || n === 0; i += AR_ROW, n++) st.push(F.prepare('insert into arb(id,i,d) values(?,?,?)').bind(key, n, u8.slice(i, i + AR_ROW).buffer));
      await F.batch(st);
      return 'd1:' + all.indexOf(F);
    } catch (e) { if (!/maximum DB size|SQLITE_FULL|too big|TOOBIG/i.test(String(e))) throw e; try { await F.prepare('delete from arb where id=?').bind(key).run(); } catch (x) { } }
  }
  throw new Error('storage full');
}
async function arBlobGet_(st, key) {
  st = String(st || '');
  if (st === 'r2') { if (!ENV.ARC) return null; const o = await ENV.ARC.get(key); return o ? { b: await o.arrayBuffer() } : null; }
  let m = /^d1:(\d+)$/.exec(st);
  if (m) {
    const F = FDBS_()[+m[1]]; if (!F) return null;
    const R = (await F.prepare('select d from arb where id=? order by i').bind(key).all()).results || [];
    if (!R.length) return null;
    const parts = R.map(r => r.d instanceof ArrayBuffer ? new Uint8Array(r.d) : ArrayBuffer.isView(r.d) ? new Uint8Array(r.d.buffer, r.d.byteOffset, r.d.byteLength) : Array.isArray(r.d) ? Uint8Array.from(r.d) : new Uint8Array(0));
    if (parts.length === 1) return { b: parts[0] };
    const n = parts.reduce((s, p) => s + p.length, 0), o = new Uint8Array(n); let k = 0; for (const p of parts) { o.set(p, k); k += p.length; } return { b: o };
  }
  /* صور القيد القديمة (قبل البوابة) — تُرسل base64 كما هي والجهاز يفكّها (أقل جهد على الخادم) */
  m = /^arch:([A-Za-z0-9_-]+)$/.exec(st);
  if (m) {
    const a = await docJ_('arch/' + m[1]); if (!a) return null; const n = +a.parts || 1, P = [];
    for (let j = 0; j < n; j++) { const d = await docJ_('archpart/' + m[1] + '_' + j); if (!d || !d.d) return null; P.push(String(d.d)); }
    return { t: P.join('').replace(/^data:[^,]*,/, ''), mime: a.type || 'image/jpeg' };
  }
  m = /^qimg:([A-Za-z0-9_-]+)$/.exec(st);
  if (m) { const d = await docJ_('qaidimg/' + m[1]); if (!d || !d.d) return null; const s = String(d.d), mm = /^data:([^;,]+)/.exec(s); return { t: s.replace(/^data:[^,]*,/, ''), mime: mm ? mm[1] : 'image/jpeg' }; }
  return null;
}
async function arBlobDel_(st, key) {
  st = String(st || '');
  try { if (st === 'r2' && ENV.ARC) await ENV.ARC.delete(key); const m = /^d1:(\d+)$/.exec(st); if (m && FDBS_()[+m[1]]) await FDBS_()[+m[1]].prepare('delete from arb where id=?').bind(key).run(); } catch (e) { }
}
/* نقل الصور من قواعد الملفات إلى R2 بعد تفعيله (كل دقيقة دفعة صغيرة، يتحقق من الحجم قبل الحذف) */
async function arMv238_(n) {
  if (!ENV.ARC) return { ok: 0, err: 'nor2' };
  await ensAr238_();
  const d = +(await kvGet('ARMV238') || 0); if (d && Date.now() - d < 6 * 36e5) return { ok: 1, left: 'done' };
  const L = await aAll_("select id,st,mime,th from arvr where st like 'd1:%' limit ?", n || 4);
  let moved = 0;
  for (const v of L) {
    for (const [k, st] of [['v/' + v.id, v.st], ['t/' + v.id, v.th]]) {
      if (!/^d1:/.test(String(st || ''))) continue;
      const g = await arBlobGet_(st, k); if (!g || !g.b) continue;
      await ENV.ARC.put(k, g.b, { httpMetadata: { contentType: k[0] === 't' ? 'image/webp' : (v.mime || 'image/webp') } });
      const h = await ENV.ARC.head(k); if (!h || h.size !== g.b.byteLength) throw new Error('verify');
    }
    await aRun_("update arvr set st='r2', th=case when th like 'd1:%' then 'r2' else th end where id=?", v.id);
    await arBlobDel_(v.st, 'v/' + v.id); if (/^d1:/.test(String(v.th || ''))) await arBlobDel_(v.th, 't/' + v.id);
    moved++;
  }
  if (!L.length) await kvPut('ARMV238', String(Date.now()));
  return { ok: 1, moved };
}

/* ---------- الدخول (حساب مدير النظام فقط) ---------- */
async function arAuth238_(tok) {
  const tr = tok ? await one('select v,exp from toks where k=?', String(tok)) : null;
  if (!tr || tr.exp < Date.now()) return { err: 'auth' };
  const tv = JSON.parse(tr.v); let a = null;
  for (const x of await droles_()) if (x.id === tv.id) a = x;
  if (!a || a.on === 0 || a.h !== tv.h) return { err: 'auth' };
  if (!a.own) return { err: 'role' };
  return { a };
}

/* ---------- العمليات (JSON عبر stf) ---------- */
async function ar238_(b, a) {
  if (!a.own) return { err: 'role' };
  await ensAr238_();
  const f = String(b.f || ''), by = 's:' + a.u;
  if (f === 'idx') {
    const since = +b.since || 0, rv = +((await aOne_("select v from arkv where k='rv'")) || {}).v || 0;
    const books = await aAll_('select id,kind,n,p0,p1,yr,title,note,ord,rv,del,at,cls,rd from arbk where rv>?', since);
    const pages = (await aAll_('select bk,pg,v,rv,at,w,h,sz,nv,nt from arpg where rv>?', since)).map(r => [r.bk, r.pg, r.v || '', r.rv, r.at, r.w || 0, r.h || 0, r.sz || 0, r.nv || 0, r.nt || '']);
    return { ok: 1, rv, books, pages, store: ENV.ARC ? 'r2' : 'd1', full: since ? 0 : 1 };
  }
  if (f === 'books') {
    /* حفظ تقسيم القيود: [{n,p0,p1,note}] أو كتاب سجل وسطي {id?,yr,title,note} */
    const L = Array.isArray(b.L) ? b.L.slice(0, 300) : [];
    const out = [];
    for (const x of L) {
      const kind = x.kind === 'w' || x.kind === 'b' ? x.kind : 'q';
      if (kind === 'q') {
        const n = Math.floor(+ar2en(x.n)); if (!(n >= 1 && n <= 999)) return { err: 'data', msg: 'رقم القيد غير صحيح' };
        const p0 = arPg_(x.p0), p1 = arPg_(x.p1); if (!p0 || !p1 || parseInt(p1) < parseInt(p0)) return { err: 'data', msg: 'صفحات القيد ' + n + ' غير صحيحة' };
        out.push({ id: 'q' + n, kind, n, p0, p1, yr: arTxt_(x.yr, 40), title: arTxt_(x.title, 120), note: arTxt_(x.note, 300), ord: n, del: x.del ? 1 : 0 });
      } else {
        const id = new RegExp('^' + kind + '[a-z0-9]{6,32}$').test(String(x.id || '')) ? String(x.id) : kind + uid().slice(0, 14);
        const yr = arTxt_(x.yr, 20); if (!/^\d{4}-\d{4}$/.test(ar2en(yr))) return { err: 'data', msg: 'العام الدراسي غير صحيح' };
        let cls = '', rd = 0;
        if (kind === 'b') { cls = String(x.cls || ''); rd = Math.floor(+x.rd || 0); if (!AR_CLS[cls] || !(rd === 1 || rd === 2)) return { err: 'data', msg: 'اختر الصف والدور' }; }
        out.push({ id, kind, n: 0, p0: '', p1: '', yr: ar2en(yr), title: arTxt_(x.title, 120), note: arTxt_(x.note, 300), ord: Math.floor(+x.ord || 0), del: x.del ? 1 : 0, cls, rd });
      }
    }
    /* تداخل صفحات القيود */
    const Q = (await aAll_("select id,n,p0,p1 from arbk where kind='q' and del=0")).filter(r => !out.some(o => o.id === r.id));
    out.filter(o => o.kind === 'q' && !o.del).forEach(o => Q.push(o));
    Q.sort((x, y) => parseInt(x.p0) - parseInt(y.p0));
    for (let i = 1; i < Q.length; i++) if (parseInt(Q[i].p0) <= parseInt(Q[i - 1].p1)) return { err: 'data', msg: 'صفحات القيد ' + Q[i].n + ' تتداخل مع القيد ' + Q[i - 1].n };
    for (const o of out) {
      if (o.kind !== 'q' && o.del) { const c = await aOne_("select count(*) n from arpg where bk=? and v<>''", o.id); if (c && c.n && !b.force) return { err: 'notempty', n: c.n }; }
      const rv = await arRv_();
      await aRun_('insert into arbk(id,kind,n,p0,p1,yr,title,note,ord,rv,del,at,cls,rd) values(?,?,?,?,?,?,?,?,?,?,?,?,?,?) on conflict(id) do update set n=excluded.n,p0=excluded.p0,p1=excluded.p1,yr=excluded.yr,title=excluded.title,note=excluded.note,ord=excluded.ord,rv=excluded.rv,del=excluded.del,at=excluded.at,cls=excluded.cls,rd=excluded.rd',
        o.id, o.kind, o.n, o.p0, o.p1, o.yr, o.title, o.note, o.ord, rv, o.del, Date.now(), o.cls || '', o.rd || 0);
      if (o.kind !== 'q' && o.del) { const rv2 = await arRv_(); await aRun_("update arpg set v='',rv=? where bk=?", rv2, o.id); }
    }
    if (out.length) await arLog_(by, 'books', out.length === 1 ? out[0].id : '', '', out.map(o => o.id + (o.del ? '-' : '')).join(',').slice(0, 380));
    return { ok: 1, ids: out.map(o => o.id) };
  }
  if (f === 'vers') {
    const bk = arBk_(b.bk), pg = arPg_(b.pg); if (!bk || !pg) return { err: 'data' };
    return { ok: 1, L: await aAll_('select id,at,by,sz,w,h,nt,mime from arvr where bk=? and pg=? order by at desc limit 200', bk, pg) };
  }
  if (f === 'set') {
    /* استرجاع نسخة سابقة / تعديل الملاحظة / حذف الصفحة (النسخ تبقى) */
    const bk = arBk_(b.bk), pg = arPg_(b.pg); if (!bk || !pg) return { err: 'data' };
    const cur = await aOne_('select * from arpg where bk=? and pg=?', bk, pg);
    if (b.del) { if (!cur) return { ok: 1 }; const rv = await arRv_(); await aRun_("update arpg set v='',rv=?,at=? where bk=? and pg=?", rv, Date.now(), bk, pg); await arLog_(by, 'del', bk, pg, cur.v); return { ok: 1, rv }; }
    if (b.v) {
      const v = await aOne_('select * from arvr where id=? and bk=? and pg=?', String(b.v), bk, pg); if (!v) return { err: 'data' };
      const rv = await arRv_(), nv = +((await aOne_('select count(*) n from arvr where bk=? and pg=?', bk, pg)) || {}).n || 1;
      await aRun_('insert into arpg(bk,pg,v,rv,at,w,h,sz,nv,nt) values(?,?,?,?,?,?,?,?,?,?) on conflict(bk,pg) do update set v=excluded.v,rv=excluded.rv,at=excluded.at,w=excluded.w,h=excluded.h,sz=excluded.sz,nv=excluded.nv,nt=excluded.nt', bk, pg, v.id, rv, Date.now(), v.w, v.h, v.sz, nv, v.nt || '');
      await arLog_(by, 'restore', bk, pg, v.id); return { ok: 1, rv };
    }
    if ('nt' in b) {
      if (!cur || !cur.v) return { err: 'data' };
      const nt = arTxt_(b.nt, 300), rv = await arRv_();
      await aRun_('update arvr set nt=? where id=?', nt, cur.v); await aRun_('update arpg set nt=?,rv=? where bk=? and pg=?', nt, rv, bk, pg);
      await arLog_(by, 'note', bk, pg, nt); return { ok: 1, rv };
    }
    return { err: 'op' };
  }
  if (f === 'swap') {
    /* السجل الوسطي: تبديل ترتيب صفحتين (أو نقل صفحة إلى رقم فارغ) */
    const bk = arBk_(b.bk), p1 = arPg_(b.p1), p2 = arPg_(b.p2); if (!bk || bk === 'q' || !p1 || !p2 || p1 === p2) return { err: 'data' };
    const A = await aOne_('select * from arpg where bk=? and pg=?', bk, p1), B = await aOne_('select * from arpg where bk=? and pg=?', bk, p2);
    const rv = await arRv_(), put = (pg, r) => r && r.v ? aRun_('insert into arpg(bk,pg,v,rv,at,w,h,sz,nv,nt) values(?,?,?,?,?,?,?,?,?,?) on conflict(bk,pg) do update set v=excluded.v,rv=excluded.rv,at=excluded.at,w=excluded.w,h=excluded.h,sz=excluded.sz,nv=excluded.nv,nt=excluded.nt', bk, pg, r.v, rv, r.at, r.w, r.h, r.sz, r.nv, r.nt || '') : aRun_("insert into arpg(bk,pg,v,rv,at) values(?,?,'',?,?) on conflict(bk,pg) do update set v='',rv=excluded.rv,at=excluded.at", bk, pg, rv, Date.now());
    await put(p1, B); await put(p2, A);
    await aRun_('update arvr set pg=(case when pg=? then ? else ? end) where bk=? and pg in (?,?)', p1, p2, p1, bk, p1, p2);
    await arLog_(by, 'swap', bk, p1, p2); return { ok: 1, rv };
  }
  if (f === 'log') return { ok: 1, L: await aAll_('select at,by,op,bk,pg,x from arlog order by seq desc limit 300') };
  if (f === 'st') {
    const c = await aOne_("select count(*) n, sum(sz) b from arpg where v<>''"), v = await aOne_('select count(*) n, sum(sz) b from arvr');
    const s = await aAll_('select st, count(*) n, sum(sz) b from arvr group by st');
    return { ok: 1, pages: c && c.n || 0, bytes: c && c.b || 0, vers: v && v.n || 0, vbytes: v && v.b || 0, by: s, r2: ENV.ARC ? 1 : 0, adb: ENV.ADB ? 1 : 0 };
  }
  if (f === 'mv' && b.go) return arMv238_(+b.n || 4);
  return { err: 'op' };
}

/* ---------- الصور: رفع وتنزيل (ثنائي، بدون base64) ----------
   POST /ar238  — جسم JSON {tok,id,t} ← الصورة نفسها
   POST /ar238u — [٤ بايت طول الوصف][الوصف JSON][٤ بايت طول المصغّرة][المصغّرة][الصورة] */
const AR_IMG_RE = /^(image\/(webp|jpeg|png))$/;
async function arHttp238_(req, u) {
  const H = { 'Access-Control-Allow-Origin': '*', 'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff' };
  const jout = o => new Response(JSON.stringify(o), { headers: J });
  if (u.pathname === '/ar238') {
    let b; try { b = JSON.parse(await req.text() || '{}'); } catch (e) { return jout({ err: 'data' }); }
    const y = await arAuth238_(b.tok); if (y.err) return jout(y);
    await ensAr238_();
    const id = String(b.id || ''); if (!/^[A-Za-z0-9]{8,40}$/.test(id)) return jout({ err: 'data' });
    const v = await aOne_('select id,st,mime,th from arvr where id=?', id); if (!v) return jout({ err: 'none' });
    const thumb = !!b.t && v.th;
    const g = await arBlobGet_(thumb ? v.th : v.st, (thumb ? 't/' : 'v/') + id); if (!g) return jout({ err: 'none' });
    if (g.t) return new Response(g.t, { headers: { ...H, 'Content-Type': 'text/plain; charset=utf-8', 'X-B64': g.mime || 'image/jpeg' } });
    return new Response(g.b, { headers: { ...H, 'Content-Type': thumb ? 'image/webp' : (v.mime || 'image/webp') } });
  }
  /* رفع */
  const buf = new Uint8Array(await req.arrayBuffer());
  if (buf.length < 12 || buf.length > 40e6) return jout({ err: 'big' });
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength), ml = dv.getUint32(0); if (ml > 8000 || 4 + ml + 4 > buf.length) return jout({ err: 'data' });
  let m; try { m = JSON.parse(dec.decode(buf.subarray(4, 4 + ml))); } catch (e) { return jout({ err: 'data' }); }
  const tl = dv.getUint32(4 + ml); if (4 + ml + 4 + tl > buf.length) return jout({ err: 'data' });
  const th = buf.slice(8 + ml, 8 + ml + tl), im = buf.slice(8 + ml + tl);
  const y = await arAuth238_(m.tok); if (y.err) return jout(y);
  await ensAr238_();
  const bk = arBk_(m.bk), pg = arPg_(m.pg), mime = String(m.mime || ''); if (!bk || !pg || !AR_IMG_RE.test(mime) || im.length < 200) return jout({ err: 'data' });
  /* فحص بسيط لنوع الملف من أول البايتات */
  const sig = im[0] === 0xFF && im[1] === 0xD8 ? 'image/jpeg' : im[0] === 0x89 && im[1] === 0x50 ? 'image/png' : (im[8] === 0x57 && im[9] === 0x45 && im[10] === 0x42 && im[11] === 0x50) ? 'image/webp' : '';
  if (sig !== mime) return jout({ err: 'data', msg: 'type' });
  if (bk !== 'q') { const B = await aOne_('select id from arbk where id=? and del=0', bk); if (!B) return jout({ err: 'nobook' }); }
  const cur = await aOne_('select v from arpg where bk=? and pg=?', bk, pg);
  /* صفحة لها صورة: الاستبدال يحتاج تأكيداً صريحاً (rep) — حتى لا تُستبدل صفحة بالخطأ */
  if (cur && cur.v && !m.rep) return jout({ err: 'exists', v: cur.v });
  if (m.cid) { const dup = await aOne_('select id from arvr where id=?', String(m.cid).replace(/[^A-Za-z0-9]/g, '').slice(0, 40)); if (dup) return jout({ ok: 1, dup: 1, id: dup.id }); }
  const id = (String(m.cid || '').replace(/[^A-Za-z0-9]/g, '').slice(0, 40)) || uid();
  const st = await arBlobPut_('v/' + id, im, mime);
  const tst = th.length > 100 ? await arBlobPut_('t/' + id, th, 'image/webp') : '';
  const w = Math.floor(+m.w || 0), h = Math.floor(+m.h || 0), nt = arTxt_(m.nt, 300), at = Date.now();
  await aRun_('insert into arvr(id,bk,pg,at,by,sz,w,h,nt,st,mime,th) values(?,?,?,?,?,?,?,?,?,?,?,?)', id, bk, pg, at, 's:' + y.a.u, im.length, w, h, nt, st, mime, tst);
  const nv = +((await aOne_('select count(*) n from arvr where bk=? and pg=?', bk, pg)) || {}).n || 1, rv = await arRv_();
  await aRun_('insert into arpg(bk,pg,v,rv,at,w,h,sz,nv,nt) values(?,?,?,?,?,?,?,?,?,?) on conflict(bk,pg) do update set v=excluded.v,rv=excluded.rv,at=excluded.at,w=excluded.w,h=excluded.h,sz=excluded.sz,nv=excluded.nv,nt=excluded.nt', bk, pg, id, rv, at, w, h, im.length, nv, nt);
  await arLog_('s:' + y.a.u, cur && cur.v ? 'replace' : 'add', bk, pg, id + (nt ? ' — ' + nt : ''));
  return jout({ ok: 1, id, rv, nv, st });
}


/* ===== v296: صلاحية «التبليغات والبلاغات» (قسم nt296) لحسابات الصلاحيات =====
   الحساب اللي عنده القسم: يرسل تبليغ لكل المدرسين/كل الطلاب/الجميع، ويشوف بلاغات الطلاب والمدرسين للإدارة ويرد عليها،
   ويوصله إشعار بكل بلاغ جديد (Web Push: psub kind 'm' key = معرّف الحساب، وتطبيق الأندرويد/الآيفون بالفحص الدوري nt296i).
   وأي صلاحية تنضاف لحساب مربوط بمدرس/موظف (sid) يوصله تبليغ بالبوابة يشرحها (grant296_). */
const NT296 = 'nt296';
const nt296ok_ = a => !!a && (a.own || (!a.ro && (a.secs || []).includes(NT296)));
async function nt296Ids_() { const S = new Set(); try { for (const x of await droles_()) if (x.on !== 0 && !x.own && (x.secs || []).includes(NT296)) S.add(x.id); } catch (e) { } return S; }
const NTX296 = {
  nt296: 'التبليغات والبلاغات: يمكنك إرسال تبليغ إلى كل المدرسين أو كل الطلاب أو الجميع، ومتابعة البلاغات التي يرسلها الطلاب والمدرسون إلى الإدارة والرد عليها، ويصلك إشعار عند وصول بلاغ جديد. تجده في النظام: البوابة والإعدادات ← التبليغات والبلاغات.',
  tg300: 'درجات المدرسين: الاطلاع على درجات كل المدرسين، والبحث باسم أي طالب لعرض درجاته الشهرية واليومية لكل مادة، مع الطباعة. تجده في النظام: الدرجات والنتائج ← درجات المدرسين.',
};
/* v300 (طلب المستخدم 13/12): إعطاء موظف (مثل المعاون) صلاحيات مدير المدرسة بالبوابة (kv GV257: درجات المدرسين، البحث عن طالب،
   نظام المدرسة للاطلاع، إرسال التبليغات) + إضافة أقسام لحساب صلاحياته (مثلاً «a» الغياب اليومي). بالسر فقط (ops admop):
   {op:"gv300", name:"<الاسم الثلاثي أو أكثر>", secs:["a"], secn:{a:"…"}} — الاسم لازم يطابق مدرساً واحداً بالضبط. ما يرجّع معلومات شخصية. */
const nz300_ = s => String(s || '').replace(/[إأآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[ً-ْـ]/g, '').replace(/\s+/g, ' ').trim();
async function gv300_(b) {
  const nm = nz300_(b.name); if (nm.split(' ').length < 3) return { err: 'name' };
  const P = await private_(), T = P.t || {};
  const ks = Object.keys(T).filter(k => !/^tst-/.test(k) && (nz300_(T[k].n) + ' ').startsWith(nm + ' '));
  if (ks.length !== 1) return { err: 'match', n: ks.length };
  const k = ks[0], out = { ok: 1, key: k };
  const ac = await accGet_('t', k); out.portal = ac && ac.phone ? 1 : 0;
  let GV = ['st001']; try { GV = await kvJ('GV257', ['st001']); } catch (e) { }
  if (b.ungv) { if (k !== 'st001' && GV.includes(k)) { GV = GV.filter(x => x !== k); await kvPut('GV257', JSON.stringify(GV)); out.gvRemoved = 1; } try { if (await noteHas_('gv300' + k)) { await run('delete from notes where id=?', 'gv300' + k); await notesDel234_(); out.noteDel = 1; } } catch (e) { } }
  else if (!b.nogv && !GV.includes(k)) { GV = GV.concat(k); await kvPut('GV257', JSON.stringify(GV)); out.gvAdded = 1; } out.gv = GV;
  try { delete GC.gv271; } catch (e) { }
  const add = (Array.isArray(b.secs) ? b.secs : []).map(String).filter(x => /^[a-z0-9_]{1,14}$/.test(x));
  const O = await droles_(), L = JSON.parse(JSON.stringify(O));
  const R = L.filter(x => x && !x.own && x.on !== 0 && (x.sid === k || (nz300_(x.name) + ' ').startsWith(nm + ' ')));
  out.roles = R.length;
  if (add.length && R.length === 1) {
    const r = R[0], had = new Set(r.secs || []), nw = add.filter(x => !had.has(x));
    out.ro = r.ro ? 1 : 0; out.had = (r.secs || []).length; out.added = nw;
    if (b.rw && r.ro) { r.ro = 0; out.roOff = 1; }
    if (nw.length || out.roOff) {
      r.secs = [...(r.secs || []), ...nw]; if (!r.sid) r.sid = k;
      if (b.secn && typeof b.secn === 'object') { const T2 = r.secn && typeof r.secn === 'object' ? r.secn : {}; for (const x in b.secn) T2[x] = String(b.secn[x]).slice(0, 300); r.secn = T2; }
      await dput_('__roles', JSON.stringify({ list: L }), '', 'o', ''); MEMO.roles = null;
      const e = await dmeta_('school/roles'); let doc = {}; try { doc = JSON.parse((await dget_(e)) || '{}') || {}; } catch (x) { doc = {}; }
      let inner = {}; try { inner = JSON.parse(doc.json || '{}') || {}; } catch (x) { inner = {}; }
      inner.list = L; doc.json = JSON.stringify(inner);
      const t = canon_(doc); await dput_('school/roles', t, syH_(t), 'o', syH_(t));
      try { await grant296_(O, L); } catch (x) { }
    }
  }
  if (out.gvAdded && b.note !== 0 && !(await noteHas_('gv300' + k))) {
    const body = 'أُعطيت صلاحيات مدير المدرسة في بوابة المدرسة، وهي كالآتي:\n• «درجات المدرسين»: الاطلاع على درجات كل المدرسين، والبحث باسم أي طالب لعرض درجاته الشهرية واليومية لكل مادة.\n• «نظام المدرسة (مشاهدة)»: الاطلاع على أقسام نظام المدرسة من دون تعديل.\n• إرسال تبليغ إلى مدرس أو كل المدرسين أو طالب أو شعبة أو صف أو كل الطلاب أو الجميع.\n• يصلك إشعار عند تعديل أي درجة بعد نشرها.\nتجدها في البوابة بحسابك نفسه (أغلق التطبيق وافتحه إذا لم تظهر).';
    await noteAdd_({ id: 'gv300' + k, scope: 'one', target: 't:' + k, from: 'إدارة المدرسة', title: 'تم إعطاؤك صلاحيات مدير المدرسة في البوابة', body, date: now(), cat: 'adm', files: '' });
  }
  return out;
}
async function grant296_(O, L) {
  const M = new Map((O || []).map(x => [x.id, x]));
  for (const r of L || []) {
    if (!r || r.own || r.on === 0 || !r.sid) continue;
    const o = M.get(r.id), had = new Set(o && o.on !== 0 ? (o.secs || []) : []);
    const add = (r.secs || []).filter(k => !had.has(k)); if (!add.length) continue;
    const T = r.secn && typeof r.secn === 'object' ? r.secn : {};
    const L2 = add.map(k => '• ' + (NTX296[k] || (T[k] || k)));
    const first = !o;
    const body = (first ? 'أُنشئ لك حساب في نظام إدارة المدرسة (الرابط: sinai-school.github.io ← «الإدارة والموظفون») باسم المستخدم: ' + r.u + '\nوأُعطيت الصلاحيات الآتية:\n' : 'تم إعطاؤك صلاحيات إضافية في نظام إدارة المدرسة، وهي كالآتي:\n') + L2.join('\n') + (r.ro ? '\n(الحساب للاطلاع فقط من دون تعديل)' : '') + '\nتدخل بحسابك نفسه في نظام المدرسة.';
    await noteAdd_({ id: 'gr' + uid().slice(0, 10), scope: 'one', target: 't:' + r.sid, from: 'إدارة المدرسة', title: first ? 'حساب جديد في نظام المدرسة' : 'تم إعطاؤك صلاحيات إضافية', body: body.slice(0, 3900), date: now(), cat: 'adm', files: '' });
  }
}
async function nt296_(b, a) {
  if (!nt296ok_(a)) return { err: 'role' };
  const q = String(b.q || ''), from = a.own ? 'إدارة المدرسة' : 'إدارة المدرسة — ' + (a.name || '');
  if (q === 'list') {
    const R = await all("select id,kind,key,name,text,date,status,files,reply,rdate from reports where tgt='adm' and kind in ('s','t') order by date desc limit 400");
    const N = await all("select id,scope,target,title,date from notes where frm=? order by seq desc limit 60", from); /* v303: بالفهرس (frm,seq) */
    return { ok: 1, rep: R.map(r => ({ id: r.id, k: r.kind, n: r.name || '', t: r.text || '', d: r.date, st: r.status || 'new', f: fl_(r.files).map(z => ({ n: z.n, u: z.u || (z.id ? ORIGIN + '/f/' + z.id : '') })), r: r.reply || '', rd: r.rdate || '' })), sent: N };
  }
  if (q === 'send') {
    const sc = String(b.scope || ''); let tg = ['grd', 'sec', 'one'].includes(sc) ? String(b.target || '').slice(0, 120) : '';
    /* v300: شعبة واحدة أو مدرس/طالب واحد */
    if (sc === 'one') { const P = await private_(), m = tg.match(/^([st]):(.+)$/); if (!m || !(P[m[1]] || {})[m[2]]) return { err: 'scope' }; }
    if (!['all', 'allS', 'allT'].includes(sc) && !tg) return { err: 'scope' };
    const title = String(b.title || '').trim().slice(0, 120), body = String(b.body || '').trim().slice(0, 8000);
    if (!title && !body) return { err: 'text' };
    const ci = cid_(b); if (ci && await noteHas_(ci)) return { ok: 1, dup: 1 };
    if (await noteDup_(sc, tg, title, body)) return { ok: 1, dup: 1 };
    const F = await allFiles_({ files: (Array.isArray(b.files) ? b.files : []).slice(0, 5) });
    await noteAdd_({ id: ci || uid().slice(0, 8), scope: sc, target: tg, from, title: title || 'تبليغ', body, date: now(), cat: 'adm', files: F.out.length ? JSON.stringify(F.out) : '' });
    return { ok: 1, nf: F.n, ferr: F.err };
  }
  if (q === 'reply' || q === 'status') {
    const r = await one('select id,kind,tgt from reports where id=?', String(b.id || ''));
    if (!r || r.tgt !== 'adm' || !/^[st]$/.test(r.kind)) return { err: 'nofile' };
    if (q === 'status') { await run('update reports set status=? where id=?', b.st === 'new' ? 'new' : 'done', r.id); return { ok: 1 }; }
    return repReply202_({ id: r.id, body: b.body, from, cid: b.cid, keep: 0 }, null);
  }
  if (q === 'psub') { await ens205_(); return psubPut205_('m', a.id, b.sub); }
  return { err: 'op' };
}
/* الفحص الدوري بالتطبيق (PollWorker/iOS): {u,h} = نفس دخول النظام المحفوظ بالجهاز؛ يرجع البلاغات الجديدة كتبليغات */
async function nt296i_(b) {
  const u = String(b.u || '').trim().toLowerCase(); let a = null;
  for (const x of await droles_()) if (x.u === u && x.on !== 0) a = x;
  if (!a || !b.h || String(b.h) !== String(a.h)) return { err: 'auth' };
  if (!nt296ok_(a)) return { err: 'role' };
  const R = await all("select id,name,text,date from reports where tgt='adm' and kind in ('s','t') and status='new' order by date desc limit 20");
  return { ok: 1, notes: R.map(r => ({ id: 'rp' + r.id, from: 'بلاغ جديد', title: r.name || 'بلاغ', body: String(r.text || '').replace(/\s+/g, ' ').slice(0, 200), date: r.date })) };
}
