/* ===== v258 (2026-11-22، طلب المستخدم: «كل المدرسين يحددون غيابات الطلبة بدروسهم — الغياب أو الهروب») =====
   بوابة المدرس: تبويب «غياب دروسي» — يختار اليوم (اليوم ولحد ٣٠ يوماً سابقاً) ثم الحصة من جدوله، ويحدد لكل طالب حاضر/غائب/هارب ويحفظ.
   الخادم: جدول latt (a:"latt258" للمدرس — بس طلاب شعبه)، وصف «*» يعني الدرس تسجّل حتى لو ماكو غائب.
   الإدارة: صندوق «غياب الطلاب في الدروس» فوق صفحة «الغياب اليومي» (gxCall op:"latt258") + طباعة. */
(function () {
  "use strict";
  const W = window, D = document;
  const on = f => { try { f(); } catch (e) { console.warn("v258", e); } };
  const E = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const A = n => String(n == null ? "" : n).replace(/\d/g, d => "٠١٢٣٤٥٦٧٨٩"[d]);
  const I = n => { try { return typeof ic == "function" ? ic(n) : ""; } catch (e) { return ""; } };
  const T0 = (m, k) => { try { toast(m, k); } catch (e) { } };
  const q = s => String(s).replace(/\\/g, "\\\\").replace(/'/g, "\\'");
  const has = () => { try { return typeof PS != "undefined" && PS; } catch (e) { return false; } };
  const iso = dt => { const z = new Date(dt.getTime() - dt.getTimezoneOffset() * 6e4); return z.toISOString().slice(0, 10); };
  const today = () => iso(new Date());
  const minD = () => iso(new Date(Date.now() - 30 * 864e5));
  const FD = d => { const m = String(d || "").match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? A(+m[3]) + "‏/‏" + A(+m[2]) + "‏/‏" + A(m[1]) : ""; };
  const DAYN = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
  const ST = { a: "غائب", h: "هارب" };
  const css = `.la258 .ls{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,230px),1fr));gap:8px;margin:8px 0}.la258 .ls button{display:flex;flex-direction:column;align-items:flex-start;gap:3px;text-align:start;padding:10px 12px;border:1px solid var(--line,#e3e9e5);border-radius:12px;background:#fff;font:inherit;cursor:pointer;color:inherit}.la258 .ls button.on{border-color:var(--accent,#1e5a46);box-shadow:inset 0 0 0 1px var(--accent,#1e5a46)}.la258 .ls small{color:#6b7a74}.la258 .ls .ok{color:#1e7a4a}.la258 .st{display:flex;flex-direction:column;gap:6px;margin-top:8px}.la258 .sr{display:flex;align-items:center;gap:8px;justify-content:space-between;padding:8px 10px;border:1px solid var(--line,#e3e9e5);border-radius:10px;background:#fff}.la258 .sr.a{background:#fff4f2;border-color:#f0c4bd}.la258 .sr.h{background:#fff8e6;border-color:#ecd28c}.la258 .sr b{font-weight:600;min-width:0}.la258 .sg{display:flex;gap:4px;flex:none}.la258 .sg button{border:1px solid var(--line,#e3e9e5);background:#fff;border-radius:99px;padding:5px 10px;font:inherit;font-size:13px;cursor:pointer}.la258 .sg button.p.on{background:#1e5a46;color:#fff;border-color:transparent}.la258 .sg button.a.on{background:#b3261e;color:#fff;border-color:transparent}.la258 .sg button.h.on{background:#b8860b;color:#fff;border-color:transparent}.la258 .sum{margin:8px 0;font-weight:600}.la258 input[type=date]{max-width:220px}.ad258 td.l{text-align:start}.ad258 .red{color:#b3261e}.ad258 .amb{color:#8a6100}`;
  on(() => { const st = D.createElement("style"); st.textContent = css; D.head.appendChild(st); });

  /* ================= بوابة المدرس ================= */
  const S = { k: "", d: "", L: null, ld: "", cur: "", m: {}, busy: 0, dirty: 0 };
  const cred = () => { const n = (typeof nid133K == "function" && typeof lsG == "function") ? (lsG(nid133K(PS.kind, PS.key)) || "") : ""; return { kind: PS.kind, key: PS.key, phone: PS.phone, nid: n }; };
  const post = (b, ms) => typeof api71 == "function" ? api71(b, ms || 6e4) : api(b);
  const live = () => has() && PS.kind == "t" && PS.b && PS.key && PS.phone && PS.stage == "in";
  function lessons(d) {
    try {
      const dt = new Date(d + "T12:00:00"), wd = dt.getDay(); if (wd > 4) return [];
      const ti = SNAP.tch.findIndex(x => x && x.k == PS.key); if (ti < 0) return [];
      const per = SNAP.per || [], off = wd * 7, L = []; /* v281e: خانات الجدول ٧ لكل يوم (d*7+p) — مجموع الحصص كان يزيح الخميس حصة */
      for (let p = 0; p < (+per[wd] || 0); p++) (SNAP.cells || []).forEach((C, s) => { const c = C && C[off + p]; if (c && c[1] == ti) L.push({ per: p + 1, sec: SNAP.sn[s], subj: SNAP.subj[c[0]] || "", tm: ((SNAP.times || [])[wd] || [])[p] || null }); });
      return L;
    } catch (e) { return []; }
  }
  const studsOf = sec => { const pv = PS.b && PS.b.private || {}; return (pv.studs2 || []).filter(x => x[2] == sec).map(x => ({ id: x[0], n: x[1] })); };
  const lk = l => l.per + "|" + l.sec;
  /* v263 (طلب المستخدم): طالب الانتساب ما يُسجَّل له حضور/غياب بالدروس — اسمه بالأحمر وجنبه «طالب انتساب» */
  const isI = x => { try { return !!(W.int235 && W.int235(x.n)); } catch (e) { return false; } };
  try { const st = D.createElement("style"); st.textContent = ".la258 .sr.int258{background:#fdeceb;border-color:#f3c4c0}.la258 .ti258{color:#B00020;font-weight:700;font-size:.85em}"; D.head.appendChild(st); } catch (e) { }
  /* الحفظ اللي ينتظر الإنترنت (صندوق q202) لهذا اليوم — حتى يظهر «✓ مُسجّل» والأسماء مثل ما حفظها المدرس */
  function pendL(d) {
    try {
      const L = JSON.parse(localStorage.getItem("q202") || "null") || [];
      return L.filter(o => o && o.b && o.b.a == "latt258" && o.b.op == "save" && o.b.date == d && o.b.key == PS.key)
        .map(o => ({ per: o.b.per, sec: o.b.sec, rows: [{ per: o.b.per, sec: o.b.sec, skey: "*", st: "ok" }].concat((o.b.L || []).map(x => ({ per: o.b.per, sec: o.b.sec, skey: x[0], st: x[1] }))) }));
    } catch (e) { return []; }
  }
  async function getDay(d) {
    S.ld = d; S.L = null;
    /* v281e: نسخة كل يوم محفوظة بالجهاز — بدون إنترنت يظهر المحفوظ ويكدر يسجّل، والحفظ ينتظر عودة الشبكة */
    const ck = "la281|" + PS.key + "|" + d, cg = () => { try { return JSON.parse(localStorage.getItem(ck) || "null"); } catch (e) { return null; } };
    try { const r = await post(Object.assign({ a: "latt258", op: "get", date: d }, cred()), 45e3); if (S.ld != d) return; S.L = r && r.ok ? r.rows || [] : "err"; if (Array.isArray(S.L)) { const q = pendL(d); S.L = S.L.filter(x => !q.some(y => y.per == x.per && y.sec == x.sec)).concat(...q.map(y => y.rows)); try { localStorage.setItem(ck, JSON.stringify(S.L)); } catch (e) { } } } catch (e) { if (S.ld == d) S.L = "err"; }
    if (S.L == "err") { const c = cg(); S.L = Array.isArray(c) ? c : []; S.off = 1; } else S.off = 0;
    S.m = {}; if (Array.isArray(S.L)) S.L.forEach(r => { if (r.skey != "*") S.m[r.per + "|" + r.sec + "|" + r.skey] = r.st; });
    box();
  }
  function view() {
    if (S.k != PS.key) Object.assign(S, { k: PS.key, d: today(), L: null, ld: "", cur: "", m: {}, dirty: 0 });
    if (S.ld != S.d) setTimeout(() => getDay(S.d), 0);
    const d = S.d, wd = new Date(d + "T12:00:00").getDay(), LL = lessons(d);
    const done = new Set(Array.isArray(S.L) ? S.L.map(r => r.per + "|" + r.sec) : []);
    let h = `<div class="box la258"><h3>${I("check")} غياب الطلاب في دروسي</h3><p class="muted" style="margin:0 0 8px">اختر اليوم ثم الحصة، وحدد الطالب الغائب أو الهارب ثم اضغط «حفظ». يصل إلى إدارة المدرسة، ويصل الطالبَ تبليغ بغيابه أو هروبه. يمكنك التسجيل لليوم ولحد ٣٠ يوماً سابقاً.</p>
      <label>اليوم <input type="date" value="${d}" min="${minD()}" max="${today()}" onchange="LA258.day(this.value)"></label> <span class="muted">${E(DAYN[wd] || "")} ${FD(d)}</span>`;
    if (wd > 4) return h + `<p class="muted">لا دوام في هذا اليوم.</p></div>`;
    if (!LL.length) return h + `<p class="muted">لا توجد لك دروس في هذا اليوم حسب الجدول الأسبوعي.</p></div>`;
    if (S.L == null) h += `<p class="muted">جارٍ التحميل…</p>`;
    else if (S.off) h += `<p class="muted">لا يوجد اتصال بالإنترنت الآن — يمكنك التسجيل، ويُرسل تلقائياً فور عودة الشبكة.</p>`;
    h += `<div class="ls">${LL.map(l => { const k = lk(l), na = Object.keys(S.m).filter(x => x.startsWith(k + "|")).length; return `<button type="button" class="${S.cur == k ? "on" : ""}" onclick="LA258.pick('${q(k)}')"><b>الحصة ${A(l.per)} — ${E(l.sec)}</b><small>${E(l.subj)}${l.tm ? " — " + E(l.tm[0]) : ""}</small><small class="${done.has(k) ? "ok" : ""}">${done.has(k) ? "✓ مُسجّل" + (na ? " — " + A(na) + " غائب/هارب" : " — الكل حاضر") : "لم يُسجّل بعد"}</small></button>`; }).join("")}</div>`;
    const l = LL.find(x => lk(x) == S.cur);
    if (l && Array.isArray(S.L)) {
      const ss = studsOf(l.sec), rg = ss.filter(x => !isI(x)), ni = ss.length - rg.length;
      const cnt = { a: 0, h: 0 }; rg.forEach(x => { const v = S.m[lk(l) + "|" + x.id]; if (v) cnt[v]++; });
      h += `<h4 style="margin:12px 0 4px">الحصة ${A(l.per)} — ${E(l.sec)} — ${E(l.subj)}</h4>
        <div class="sum">الطلاب: ${A(ss.length)}${ni ? ` — <span style="color:#B00020">طلبة الانتساب: ${A(ni)} (لا يُسجَّل حضورهم)</span>` : ""} — الحاضرون: ${A(rg.length - cnt.a - cnt.h)} — الغائبون: <span style="color:#b3261e">${A(cnt.a)}</span> — الهاربون: <span style="color:#8a6100">${A(cnt.h)}</span></div>
        <div class="st">${ss.map((x, i) => { if (isI(x)) return `<div class="sr int258"><b style="color:#B00020">${A(i + 1)}. ${E(x.n)}</b><span class="ti258">طالب انتساب — لا يُسجَّل حضوره وغيابه</span></div>`; const v = S.m[lk(l) + "|" + x.id] || ""; return `<div class="sr ${v}"><b>${A(i + 1)}. ${E(x.n)}</b><span class="sg"><button type="button" class="p ${v ? "" : "on"}" onclick="LA258.set('${q(x.id)}','')">حاضر</button><button type="button" class="a ${v == "a" ? "on" : ""}" onclick="LA258.set('${q(x.id)}','a')">غائب</button><button type="button" class="h ${v == "h" ? "on" : ""}" onclick="LA258.set('${q(x.id)}','h')">هارب</button></span></div>`; }).join("") || '<p class="muted">لا يوجد طلاب في هذه الشعبة.</p>'}</div>
        <div class="tools" style="margin-top:10px"><button class="btn" ${S.busy ? "disabled" : ""} onclick="LA258.save()">${I("ok")} ${S.busy ? "جارٍ الحفظ…" : "حفظ غياب هذه الحصة"}</button>${S.dirty ? '<span class="muted">لم يُحفظ بعد</span>' : ""}</div>`;
    }
    return h + `</div>`;
  }
  const scroller = el => { let sc = el && el.parentElement; while (sc && sc !== D.body && !(/(auto|scroll)/.test(getComputedStyle(sc).overflowY) && sc.scrollHeight > sc.clientHeight)) sc = sc.parentElement; return (!sc || sc === D.body) ? D.scrollingElement : sc; };
  function box() {
    const el = D.querySelector(".la258"); if (!el) return;
    const y0 = el.getBoundingClientRect().top, sc = scroller(el);
    const t = D.createElement("div"); t.innerHTML = view(); const nb = t.firstElementChild; el.replaceWith(nb);
    on(() => { const d = nb.getBoundingClientRect().top - y0; if (Math.abs(d) > 1) sc.scrollTop += d; });
  }
  W.LA258 = {
    day(d) { if (!d || d > today() || d < minD()) { T0("اختر يوماً بين اليوم و٣٠ يوماً سابقاً", "err"); return; } if (S.dirty && !confirm("لم تحفظ غياب الحصة المفتوحة. هل تريد المتابعة بدون حفظ؟")) { box(); return; } S.d = d; S.cur = ""; S.dirty = 0; box(); },
    pick(k) { if (S.dirty && S.cur != k && !confirm("لم تحفظ غياب الحصة المفتوحة. هل تريد المتابعة بدون حفظ؟")) return; S.cur = S.cur == k ? "" : k; S.dirty = 0; if (S.cur) getDay(S.d); else box(); },
    set(id, v) { const k = S.cur + "|" + id; if (v) S.m[k] = v; else delete S.m[k]; S.dirty = 1; box(); },
    async save() {
      const l = lessons(S.d).find(x => lk(x) == S.cur); if (!l || S.busy) return;
      const L = studsOf(l.sec).filter(x => !isI(x)).map(x => [x.id, S.m[lk(l) + "|" + x.id] || ""]).filter(x => x[1]);
      S.busy = 1; box();
      try {
        const r = await post(Object.assign({ a: "latt258", op: "save", date: S.d, per: l.per, sec: l.sec, subj: l.subj, L }, cred()), 45e3);
        if (r && r.ok) { S.L = r.rows || []; S.dirty = 0; T0(r.sent ? "حُفظ غياب الحصة وأُبلغ " + A(r.sent) + " طالب ✓" : "حُفظ غياب الحصة ✓"); }
        else T0(r && r.err == "date" ? "اليوم خارج المدة المسموحة" : r && r.err == "role" ? "هذه الشعبة غير مسندة إليك" : "تعذّر الحفظ — حاول مرة أخرى", "err");
      } catch (e) {
        /* v281e: بدون إنترنت أو إنترنت ضعيف — ينحفظ بالجهاز وينرسل وحده (الحفظ يستبدل الحصة كاملة فما يتكرر) */
        if (typeof W.v202QAdd == "function") {
          const b = Object.assign({ a: "latt258", op: "save", date: S.d, per: l.per, sec: l.sec, subj: l.subj, L }, cred());
          try { const Q = JSON.parse(localStorage.getItem("q202") || "null") || []; localStorage.setItem("q202", JSON.stringify(Q.filter(o => !(o && o.b && o.b.a == "latt258" && o.b.date == S.d && o.b.per == l.per && o.b.sec == l.sec && o.b.key == PS.key)))); } catch (x) { }
          W.v202QAdd(b);
          const rows = [{ per: l.per, sec: l.sec, skey: "*", st: "ok" }].concat(L.map(x => ({ per: l.per, sec: l.sec, skey: x[0], st: x[1] })));
          S.L = (Array.isArray(S.L) ? S.L : []).filter(x => !(x.per == l.per && x.sec == l.sec)).concat(rows); S.dirty = 0;
          try { localStorage.setItem("la281|" + PS.key + "|" + S.d, JSON.stringify(S.L)); } catch (x) { }
          T0("حُفظ غياب الحصة على جهازك وسيُرسل تلقائياً فور عودة الشبكة");
        } else T0("تعذّر الحفظ — تأكد من الإنترنت", "err");
      }
      S.busy = 0; box();
    }
  };
  const hook = () => {
    if (typeof psView != "function") return false; if (psView._v258) return true;
    const _pv = psView;
    psView = function (...a) {
      let h = _pv.apply(this, a);
      try {
        if (!live()) { if (has() && PS.tab == "la") PS.tab = "f"; return h; }
        const btn = `<button class="${PS.tab == "la" ? "on" : ""}" onclick="PS.tab='la';prender()">غياب دروسي</button>`;
        const re = /(<button class="[^"]*"[^>]*onclick="PS\.tab='d';prender\(\)">[^<]*<\/button>)/;
        h = re.test(h) ? h.replace(re, "$1" + btn) : h.replace(/(<div class="daytabs">[\s\S]*?)(<\/div>)/, "$1" + btn + "$2");
        if (PS.tab == "la") { const x = view(); const i = h.lastIndexOf('<div class="tools" style="justify-content:center">'); h = i >= 0 ? h.slice(0, i) + x + h.slice(i) : h + x; }
      } catch (e) { console.warn("v258", e); }
      return h;
    };
    psView._v258 = 1; return true;
  };
  if (!hook()) { const t = setInterval(() => { if (hook()) clearInterval(t); }, 500); }

  /* ================= الإدارة: صفحة «الغياب اليومي» ================= */
  const AD = { d: "", R: null, at: 0 };
  async function adLoad(d) {
    AD.R = "…"; adBox();
    try { const r = await gxCall({ op: "latt258", d }); AD.R = r && r.ok ? r : "err"; } catch (e) { AD.R = "err"; }
    adBox();
  }
  function adView() {
    if (!AD.d) AD.d = today();
    let h = `<div class="box ad258"><h3>${I("check")} غياب الطلاب في الدروس (يسجّله المدرسون)</h3><div class="tools"><label>اليوم <input type="date" value="${AD.d}" max="${today()}" onchange="AD258.day(this.value)"></label><span class="muted">${E(DAYN[new Date(AD.d + "T12:00:00").getDay()] || "")} ${FD(AD.d)}</span><button class="btn ghost sm" onclick="AD258.day(AD258.d())">تحديث</button></div>`;
    if (AD.R == null) { setTimeout(() => adLoad(AD.d), 0); return h + `<p class="muted">جارٍ التحميل…</p></div>`; }
    if (AD.R == "…") return h + `<p class="muted">جارٍ التحميل…</p></div>`;
    if (AD.R == "err") return h + `<p class="muted">تعذّر التحميل.</p></div>`;
    const G = groups();
    if (!G.length) return h + `<p class="muted">لم يسجّل أي مدرس غياب الدروس لهذا اليوم بعد.</p></div>`;
    const na = G.reduce((t, g) => t + g.a.length, 0), nh = G.reduce((t, g) => t + g.h.length, 0);
    const T = toDaily();
    const tb = T.ids.length ? `<div class="tools" style="margin:6px 0"><button class="btn sm" onclick="AD258.toDaily()">${I("check")} إضافة غائبي وهاربي الدروس إلى الغياب اليومي (${A(T.ids.length)})</button></div>` : (T.all ? `<p class="muted" style="margin:6px 0">✓ كل غائبي وهاربي الدروس مسجّلون في الغياب اليومي لهذا اليوم.</p>` : "");
    return h + tb + `<div class="tools" style="margin:6px 0"><button class="btn ghost sm" onclick="AD258.print()">${I("print")} طباعة غياب الدروس</button></div><p class="muted" style="margin:6px 0">الدروس المسجّلة: ${A(G.length)} — الغائبون: ${A(na)} — الهاربون: ${A(nh)}</p><div class="tw"><table><tr><th>الحصة</th><th class="l">الشعبة</th><th class="l">المادة والمدرس</th><th class="l">الغائبون</th><th class="l">الهاربون</th></tr>${G.map(g => `<tr><td>${A(g.per)}</td><td class="l">${E(g.sec)}</td><td class="l">${E(g.subj)}<br><small class="muted">${E(g.t)}</small></td><td class="l red">${g.a.map(E).join("<br>") || '<span class="muted">—</span>'}</td><td class="l amb">${g.h.map(E).join("<br>") || '<span class="muted">—</span>'}</td></tr>`).join("")}</table></div></div>`;
  }
  function groups() {
    const R = AD.R || {}, rows = R.rows || [], st = R.st || {}, tn = R.tn || {}, M = {};
    rows.forEach(r => { const k = r.per + "|" + r.sec + "|" + r.tkey; const g = M[k] = M[k] || { per: +r.per, sec: r.sec, subj: r.subj, t: tn[r.tkey] || "", a: [], h: [] }; if (r.skey != "*") (r.st == "h" ? g.h : g.a).push(st[r.skey] || r.skey); });
    let SNx = []; on(() => { SNx = typeof SN != "undefined" ? SN : []; });
    return Object.values(M).sort((a, b) => a.per - b.per || (SNx.indexOf(a.sec) - SNx.indexOf(b.sec)));
  }
  /* v258b: الطلاب الغائبون/الهاربون بالدروس واللي بعدهم «حاضر» بالغياب اليومي لنفس اليوم */
  function toDaily() {
    const R = AD.R || {}, rows = R.rows || [], all = new Set(); rows.forEach(r => { if (r.skey != "*" && (r.st == "a" || r.st == "h")) all.add(r.skey); });
    let day = {}; on(() => { day = (typeof AT != "undefined" && AT[AD.d]) || {}; });
    const ids = [...all].filter(id => !day[id]);
    return { ids, all: all.size };
  }
  function adBox() { const el = D.querySelector(".ad258"); if (!el) return; const t = D.createElement("div"); t.innerHTML = adView(); el.replaceWith(t.firstElementChild); }
  W.AD258 = {
    d: () => AD.d,
    day(d) { if (!d) return; AD.d = d; adLoad(d); },
    toDaily() {
      try { if (typeof guard == "function" && guard()) return; } catch (e) { }
      const T = toDaily(); if (!T.ids.length) return;
      const st = (AD.R || {}).st || {};
      if (!confirm("سيُسجَّل هؤلاء غائبين في الغياب اليومي ليوم " + FD(AD.d).replace(/\u200f/g, "") + " ويصلهم تبليغ الغياب:\n\n" + T.ids.map(id => "• " + (st[id] || id)).join("\n") + "\n\nيمكنك تعديل أي طالب بعدها من جدول الغياب اليومي.")) return;
      try {
        const o = {}; T.ids.forEach(id => { o[id] = "غ"; (AT[AD.d] = AT[AD.d] || {})[id] = "غ"; });
        P.att(AD.d, o); T0("سُجّل " + A(T.ids.length) + " في الغياب اليومي ✓"); render();
      } catch (e) { console.error(e); T0("تعذّر التسجيل", "err"); }
    },
    async print() {
      if (!AD.R || typeof AD.R != "object") return;
      const G = groups(); if (!G.length) return T0("لا يوجد ما يُطبع", "err");
      try {
        const rows = G.map(g => [A(g.per), g.sec, g.subj + " — " + g.t, g.a.join("، ") || "—", g.h.join("، ") || "—"].map(v => ({ v })));
        const m = sheet137("غياب الطلاب في الدروس — " + (DAYN[new Date(AD.d + "T12:00:00").getDay()] || "") + " " + FD(AD.d), ["الحصة", "الشعبة", "المادة والمدرس", "الغائبون", "الهاربون"], rows, [0.6, 1.6, 2.2, 3, 3], [12, 30, 44, 60, 60], 1);
        m.foot = ["المعاون", "المدير"]; m.noBig = 1;
        if (typeof W.v202Exp == "function") await W.v202Exp("html", "غياب الدروس " + AD.d, [m]); else await exportSheets("pdf", "غياب الدروس " + AD.d, [m]); /* v259: «طباعة» تطبع (مثل باقي الأقسام) بدل تنزيل PDF */
      } catch (e) { console.error(e); T0("تعذّر تجهيز الطباعة", "err"); }
    }
  };
  const hookA = () => {
    if (typeof V == "undefined" || typeof V.a != "function") return false; if (V.a._v258) return true;
    const _va = V.a;
    V.a = function () { let h = _va.apply(this, arguments); try { h = adView() + h; } catch (e) { console.warn("v258", e); } return h; };
    V.a._v258 = 1; return true;
  };
  if (!hookA()) { const t = setInterval(() => { if (hookA()) clearInterval(t); }, 500); }
})();
