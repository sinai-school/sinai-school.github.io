/* ===== v243 (2026-11-19، طلبات المستخدم) =====
   ١) الكتب: «الصف» = الصف والفرع بدون الشعبة («السادس الأدبي» مو «السادس الأدبي ب») — gr243 (الاستبدال داخل tplFill/lPick/awLetter بـ tools/inject243.py).
   ٢) الكتب: اسم الموقِّع (المدير / وكالةً) ينعدل مباشرة على ورقة الكتاب — sig243 يرسم سطور التوقيع قابلة للتعديل (data-k="sig")، والقيمة تنحفظ بالكتاب (L.sig) وتطلع بالطباعة/PDF/Word.
   ٣) القيد العام: إضافة/تعديل اسم ← ربط فوري بالطالب بقوائم الأسماء (رقم الصفحة s.pg) إذا الاسم مطابق لطالب ما عنده قيد.
   ٤) إحصائية الشهادات: «ابتدائية» و«متوسطة» بدل «أخرى». */
(function () {
  "use strict";
  const W = window;
  const on = fn => { try { return fn(); } catch (e) { console.warn("v243", e); } };
  const E = s => typeof esc == "function" ? esc(s) : String(s == null ? "" : s);

  /* ---------- ٢) التوقيع قابل للتعديل ---------- */
  /* v265: الطباعة/PDF (canvas) — سطر التاريخ (آخر سطر) بوسط أطول سطر من سطور التوقيع (اسم المدير) */
  W.sigDraw265 = function (c, sl, xr, y0, lhs, mw, dt) {
    const di = dt && sl.length && sl[sl.length - 1] === dt ? sl.length - 1 : -1;
    let w = 0;
    if (di >= 0) sl.forEach((t, i) => { if (i != di && t) w = Math.max(w, Math.min(mw, c.measureText(t).width)); });
    sl.forEach((t, i) => {
      const y = y0 + i * lhs + lhs / 2;
      if (i == di && w) { const dw = Math.min(mw, c.measureText(t).width); c.fillText(t, xr - (w - dw) / 2, y, mw); }
      else c.fillText(t, xr, y, mw);
    });
  };
  /* v265: Word — مسافة يمين لسطر التاريخ حتى يصير بوسط اسم المدير (twips تقريباً من قياس الخط) */
  W.sigRi265 = function (sl, i, dt) {
    try {
      if (!dt || i != sl.length - 1 || sl[i] !== dt) return {};
      const c = document.createElement("canvas").getContext("2d"); c.font = "bold 14pt Arial";
      let w = 0; sl.forEach((t, j) => { if (j != i && t) w = Math.max(w, c.measureText(t).width); });
      const d = (w - c.measureText(dt).width) / 2;
      return d > 0 ? { ri: Math.round(d * 15) } : {};
    } catch (e) { return {}; }
  };
  W.sig243 = function (sigL, L) {
    try {
      const lines = typeof stIns == "function" ? stIns(sigL) : sigL;
      const src = (L && L.sig != null ? L.sig : (typeof L_SIG != "undefined" ? L_SIG : ""));
      const n = String(src || "").split("\n").filter(x => x.trim()).length;
      const ins = lines.length > sigL.length ? 1 : 0;
      const k = Math.min(lines.length, n + (n >= 2 ? ins : 0));
      const h = t => t ? E(t) : "&nbsp;";
      const head = lines.slice(0, k).map(h).join("<br>"), tail = lines.slice(k).map(h).join("<br>");
      /* v265 (طلب المستخدم): التاريخ تحت اسم المدير بالوسط — الكتلة inline-block بعرض أطول سطر، والتاريخ بوسطها */
      const dt = L && L.date && typeof fmtD == "function" ? fmtD(L.date) : "";
      const tl = lines.slice(k), di = dt && tl.length && tl[tl.length - 1] === dt ? tl.length - 1 : -1;
      const tailH = tl.map((t, i) => `<div${i == di ? ' style="text-align:center"' : ""}>${h(t)}</div>`).join("");
      return `<span style="display:inline-block;text-align:right;vertical-align:top"><span contenteditable="true" data-k="sig" spellcheck="false" title="اضغط لتعديل اسم الموقِّع (مثلاً: المدير وكالةً)">${head}</span>${tailH}</span>`;
    } catch (e) { return (sigL || []).map(t => t ? E(t) : "&nbsp;").join("<br>"); }
  };
  on(() => {
    if (typeof eIn != "function") return;
    const _e = eIn;
    eIn = function (el) {
      try {
        if (el && el.dataset && el.dataset.k == "sig" && typeof LDRAFT != "undefined" && LDRAFT && !LDRAFT.td) {
          const t = el.innerText.replace(/‏/g, "").replace(/ /g, " ");
          const v = t.split(/\n/).map(x => x.trim()).filter(Boolean).join("\n");
          LDRAFT.sig = v || " ";
          return;
        }
      } catch (e) { }
      return _e.apply(this, arguments);
    };
  });
  /* Enter بسطر التوقيع = سطر جديد (مثل نص الكتاب) */
  document.addEventListener("keydown", e => {
    const el = e.target && e.target.closest ? e.target.closest('#lprev [data-k="sig"]') : null;
    if (el && e.key == "Enter" && !e.shiftKey) { e.preventDefault(); try { document.execCommand("insertLineBreak"); } catch (x) { } try { eIn(el); } catch (x) { } }
  }, true);

  /* v261 (طلب المستخدم): «إلى/» بأكثر من سطر — Enter بخانة الجهة ينزل سطر جديد؛ السطر الأول L.to والباقي L.to2 (كل سطر بمكانه) */
  on(() => {
    if (typeof eIn != "function") return;
    const _e = eIn;
    eIn = function (el) {
      try {
        const k = el && el.dataset && el.dataset.k;
        if ((k == "to" || k == "to2") && typeof LDRAFT != "undefined" && LDRAFT && !LDRAFT.td) {
          const txt = n => typeof ceText70 == "function" ? ceText70(n) : n.innerText;
          const t = txt(el);
          const L2 = String(t).replace(/\u200F/g, "").replace(/\u00A0/g, " ").split("\n").map(x => x.trim()).filter(Boolean);
          if (k == "to") {
            if (L2.length > 1 || /\n/.test(t)) { LDRAFT.to = L2[0] || ""; const e2 = document.querySelector('#lprev [data-k="to2"]'); const old2 = e2 ? String(txt(e2)).replace(/\u200F/g, "").split("\n").map(x => x.trim()).filter(Boolean) : []; LDRAFT.to2 = L2.slice(1).concat(old2).join("\n"); return; }
            if (!L2.length && LDRAFT.to2) { LDRAFT.to = ""; return; }
          } else { LDRAFT.to2 = L2.join("\n"); return; }
        }
      } catch (e) { }
      return _e.apply(this, arguments);
    };
  });
  window.addEventListener("keydown", e => {
    const el = e.target && e.target.closest ? e.target.closest('#lprev [data-k="to"],#lprev [data-k="to2"]') : null;
    if (!el || e.key != "Enter" || typeof LDRAFT == "undefined" || !LDRAFT || LDRAFT.td) return;
    e.preventDefault(); e.stopImmediatePropagation();
    try { document.execCommand("insertLineBreak"); } catch (x) { }
    try { eIn(el); } catch (x) { }
  }, true);
  on(() => { const st = document.createElement("style"); st.id = "css261"; st.textContent = '#lprev [data-k="to"],#lprev [data-k="to2"]{white-space:pre-line}'
    /* v265 (طلب المستخدم): «إلى/» تبقى ثابتة بأول سطر يمين الجهة حتى لو الجهة نزلت سطرين أو أكثر */
    + '#lprev [data-k="toP"],#lprev [data-k="to"]{vertical-align:top}'
    + '#lprev p:has(>[data-k="toP"]){display:flex;flex-direction:row;justify-content:center;align-items:flex-start;gap:.3em}'
    + '#lprev p:has(>[data-k="toP"])>[data-k="toP"]{flex:none;white-space:nowrap}'
    + '#lprev p:has(>[data-k="toP"])>[data-k="to"]{flex:0 1 auto;min-width:8mm}'; document.head.appendChild(st); });

  /* v262 (طلب المستخدم): درجات المدرس اللي كتبها وما أرسلها ما تضيع — تنحفظ بالجهاز لحظة الكتابة وترجع بعد أي إعادة رسم
     (تعديل الفروع، تبديل التبويب، التحديث التلقائي، الخروج والرجوع). تنمسح وحدها لما الخادم يصير بيه نفس القيمة،
     وتنترك إذا الدرجة تغيّرت من مكان ثاني بعد ما بدأ يكتب. */
  on(() => {
    const RE = /^g(c|w|o|v|n)_/;
    const ctx = () => { try { const G = W.G202 || {}; return ["gd262", (typeof PS != "undefined" && PS && PS.key) || "", G.sj || "", G.sec || "", G.lbl || ""].join("|"); } catch (e) { return ""; } };
    const fk = el => { const m = el.id.match(/^gc_(.+)_(\d+)$/); return m ? "gc|" + m[1] + "|" + (el.getAttribute("aria-label") || m[2]) : el.id; };
    const load = k => { try { const o = JSON.parse(localStorage.getItem(k) || "null"); return o && Date.now() - (o.t || 0) < 3 * 864e5 ? o : { t: Date.now(), v: {} }; } catch (e) { return { t: Date.now(), v: {} }; } };
    const save = (k, o) => { try { if (Object.keys(o.v).length) { o.t = Date.now(); localStorage.setItem(k, JSON.stringify(o)); } else localStorage.removeItem(k); } catch (e) { } };
    const find = (P, key) => {
      if (key.startsWith("gc|")) { const [, sk, n] = key.split("|"); return [...P.querySelectorAll("input.gc259")].find(e => e.id.startsWith("gc_" + sk + "_") && (e.getAttribute("aria-label") || "") == n) || null; }
      return P.querySelector("#" + CSS.escape(key));
    };
    let busy = 0;
    document.addEventListener("input", e => {
      const el = e.target; if (busy || !el || el.tagName != "INPUT" || el.readOnly || !RE.test(el.id || "") || !el.closest("#portal, .g202")) return;
      const k = ctx(); if (!k) return; const o = load(k), f = fk(el), ent = o.v[f] || { b: el.defaultValue };
      ent.v = el.value; if (ent.v === ent.b) delete o.v[f]; else o.v[f] = ent; save(k, o);
    }, true);
    const restore = () => {
      const P = document.querySelector(".g202"); if (!P) return;
      const k = ctx(); if (!k) return; const o = load(k); let ch = 0;
      for (const f of Object.keys(o.v)) {
        const ent = o.v[f], el = find(P, f); if (!el) continue;
        const srv = el.defaultValue;
        if (srv === ent.v) { delete o.v[f]; ch = 1; continue; }        /* انرسلت */
        if (srv !== ent.b) { delete o.v[f]; ch = 1; continue; }        /* تغيّرت من مكان ثاني */
        if (el.value !== ent.v && document.activeElement !== el) { busy = 1; el.value = ent.v; try { el.dispatchEvent(new Event("input", { bubbles: true })); } catch (x) { } busy = 0; }
      }
      if (ch) save(k, o);
    };
    let tm = 0;
    new MutationObserver(() => { clearTimeout(tm); tm = setTimeout(restore, 30); }).observe(document.documentElement, { childList: true, subtree: true });
    W.gd262 = { restore, ctx };
  });

  /* ---------- ٣) القيد العام ← قوائم الأسماء فوراً ---------- */
  const NZ = s => String(s || "").replace(/[ًٌٍَُِّْـ]/g, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/ؤ/g, "و").replace(/ئ/g, "ي").replace(/\(.*?\)/g, "").replace(/\s+/g, " ").trim().replace(/(^|\s)(عبد|ابو)\s+/g, "$1$2");
  const pgK = v => String(v == null ? "" : v).replace(/[٠-٩]/g, c => "٠١٢٣٤٥٦٧٨٩".indexOf(c)).replace(/\D/g, "");
  const pName = s => { try { const x = (typeof INF != "undefined" && INF && INF[s.id] && INF[s.id].x) || null; return x ? [x.n1, x.n2, x.n3, x.n4].filter(Boolean).join(" ") : ""; } catch (e) { return ""; } };
  function link243(r) {
    if (!r || !r.pg || typeof ST == "undefined" || typeof QD == "undefined") return 0;
    const k = pgK(r.pg);
    if (ST.some(s => pgK(s.pg) == k)) return 0; /* مربوطة أصلاً */
    const have = new Set(QD.map(x => pgK(x.pg)));
    const free = ST.filter(s => !s.x && s.ss != "مفصول" && !(pgK(s.pg) && have.has(pgK(s.pg)) && pgK(s.pg) != k));
    const ex = free.filter(s => NZ(s.n) == NZ(r.n) || (pName(s) && NZ(pName(s)) == NZ(r.n)));
    if (ex.length == 1) {
      ex[0].pg = String(r.pg);
      try { if (typeof STV != "undefined") STV++; } catch (e) { }
      try { P.st(); } catch (e) { }
      try { toast("رُبط بالطالب «" + ex[0].n + "» — " + ex[0].s + " (رقم الصفحة " + (typeof toAr == "function" ? toAr(r.pg) : r.pg) + ")"); } catch (e) { }
      return 1;
    }
    if (ex.length > 1) { try { toast("يوجد أكثر من طالب بهذا الاسم في القوائم — اربطه يدوياً من «طلاب بدون صفحة قيد»", "err"); } catch (e) { } }
    return 0;
  }
  W.link243 = link243;
  on(() => {
    if (typeof qAdd == "function") {
      const _a = qAdd;
      qAdd = function () {
        const before = typeof QD != "undefined" ? new Set(QD.map(x => x.i)) : null;
        const r0 = _a.apply(this, arguments);
        on(() => { if (!before) return; const nw = QD.filter(x => !before.has(x.i)); nw.forEach(link243); });
        return r0;
      };
    }
    if (typeof qSave == "function") {
      const _s = qSave;
      qSave = function (id) {
        const r0 = _s.apply(this, arguments);
        on(() => { const r = QD.find(x => x.i == id); if (r) link243(r); });
        return r0;
      };
    }
  });
  /* ---------- ٥) الدرجة أقل من النصف حمراء فعلاً (تنسيق الجداول كان يغلب لون .red) ---------- */
  on(() => { const st = document.createElement("style"); st.id = "css243"; st.textContent = "td.red,td.red b,td.red span,.tw td.red,.tw td.red b,input.red235{color:#c62828!important}"; document.head.appendChild(st); });

  /* ---------- ٦) v243c: الاسم ورقم الصفحة بين قوائم الطلاب والقيد العام (طلب المستخدم) ----------
     - تعديل اسم طالب بالقوائم ← اسمه بسجل القيد المربوط (نفس رقم الصفحة، سجل واحد) يتعدل فوراً (قرار «اسم الصف» حتى الخادم ما يرجّعه).
     - تعديل رقم الصفحة للطالب بالقوائم (أ ← ب): إذا ماكو سجل بالصفحة ب، سجله القديم (أ) ينتقل لـ ب بشرط ما مربوط بطالب ثاني.
     - تعديل رقم الصفحة بسجل القيد (أ ← ب): الطالب المربوط بـ أ يصير ب. */
  const SNAP243 = new Map();
  const snap = () => { try { (typeof ST != "undefined" ? ST : []).forEach(x => SNAP243.set(x.id, { n: x.n, pg: pgK(x.pg), raw: x.pg })); } catch (e) { } };
  /* v243d: تنبيه قبل ربط طالب برقم صفحة مربوط بطالب ثاني (أو صفحة قيد باسم شخص ثاني) — يجوز انكتب بالغلط */
  const tok2 = n => NZ(n).split(" ").slice(0, 2).join(" ");
  function pgWarn(x, pg) {
    try {
      const others = (ST || []).filter(y => y.id != x.id && !y.x && pgK(y.pg) == pg);
      const AR = v => typeof toAr == "function" ? toAr(v) : v;
      if (others.length) return "رقم الصفحة " + AR(pg) + " في القيد العام مرتبط بالطالب " + others.map(y => "«" + y.n + "» (" + (y.s || "") + ")").join("، ");
      if (typeof QD != "undefined" && QD.length) {
        const r = QD.filter(r => pgK(r.pg) == pg);
        const bad = r.filter(r => tok2(r.n) != tok2(x.n) && !(pName(x) && tok2(r.n) == tok2(pName(x))));
        if (r.length && bad.length == r.length) return "رقم الصفحة " + AR(pg) + " في القيد العام مرتبط باسم " + bad.map(r => "«" + r.n + "»" + (r.y ? " (" + AR(r.y) + ")" : "")).join("، ");
      }
    } catch (e) { }
    return "";
  }
  const PEND = [];
  const qReady = () => typeof QD != "undefined" && QD.length && (typeof QREADY == "undefined" || QREADY);
  function applyQ() {
    if (!PEND.length) return;
    if (!qReady()) { try { if (typeof qSub == "function") qSub(); } catch (e) { } return setTimeout(applyQ, 1500); }
    const touched = new Set(), log = [];
    while (PEND.length) {
      const c = PEND.shift(); const st = (ST || []).find(x => x.id == c.id); if (!st) continue;
      if (c.n && c.pg) {
        const L = QD.filter(r => pgK(r.pg) == c.pg); if (L.length != 1) continue;
        const r = L[0]; if (r.n == st.n) continue;
        log.push({ i: r.i, pg: r.pg, old: r.n, nw: st.n, sid: st.id, at: new Date().toISOString(), why: "اسم الصف" });
        r.n = st.n; r.lk = "اسم الصف"; r.lkt = Date.now(); delete r._k; touched.add(r.c);
      }
      if (c.from && c.to) {
        if (QD.some(r => pgK(r.pg) == c.to)) continue;
        if ((ST || []).some(x => x.id != st.id && pgK(x.pg) == c.from)) continue;
        const L = QD.filter(r => pgK(r.pg) == c.from); if (L.length != 1) continue;
        L[0].pg = c.to; delete L[0]._k; touched.add(L[0].c);
      }
    }
    if (!touched.size) return;
    try { if (typeof qSort == "function") qSort(); } catch (e) { }
    touched.forEach(c => { try { qSaveChunk(c); } catch (e) { } });
    if (log.length) on(async () => { try { const ref = DB.doc("school/qfix205"); const d = await ref.get(); const L = (d.exists ? (d.data() || {}).list : []) || []; await ref.set({ list: L.concat(log).slice(-2000) }); } catch (e) { } });
    try { toast("تحدّث القيد العام تلقائياً (" + (typeof toAr == "function" ? toAr(touched.size) : touched.size) + ")"); } catch (e) { }
  }
  function wrapSt() {
    if (typeof P == "undefined" || !P || typeof P.st != "function") return false;
    if (P.st._v243) return true;
    const _st = P.st;
    P.st = function () {
      on(() => {
        if (!SNAP243.size) return;
        (ST || []).forEach(x => {
          const o = SNAP243.get(x.id); if (!o) return; const pg = pgK(x.pg);
          if (!pg || pg == o.pg) return;
          const w = pgWarn(x, pg); if (!w) return;
          /* طلب المستخدم: ما يقبل يحفظ أبداً — يرجع الرقم السابق ويبيّن لمن الصفحة */
          if (o.raw) x.pg = o.raw; else delete x.pg;
          const msg = "لا يمكن حفظ رقم الصفحة للطالب «" + x.n + "»: " + w + ".";
          try { toast(msg, "err"); } catch (e) { }
          try { setTimeout(() => alert(msg + "\n\nأُعيد رقم الصفحة السابق، وحُفظت باقي التعديلات."), 50); } catch (e) { }
        });
      });
      on(() => {
        if (!SNAP243.size) return;
        (ST || []).forEach(x => {
          const o = SNAP243.get(x.id); if (!o) return;
          const pg = pgK(x.pg), c = { id: x.id };
          if (o.n != x.n && pg && pg == o.pg) { c.n = 1; c.pg = pg; }
          if (o.pg && pg && o.pg != pg) { c.from = o.pg; c.to = pg; }
          if (c.n || c.from) PEND.push(c);
        });
      });
      const r = _st.apply(this, arguments);
      snap(); if (PEND.length) setTimeout(applyQ, 300);
      return r;
    };
    P.st._v243 = 1; return true;
  }
  setInterval(() => { if (!SNAP243.size && typeof ST != "undefined" && ST.length) snap(); wrapSt(); }, 2000);
  /* البيانات توصل من جهاز ثاني: نحدّث الصورة المحفوظة حتى ما نحسبها تعديل محلي */
  on(() => { if (typeof refresh == "function") { const _r = refresh; refresh = function () { const r = _r.apply(this, arguments); try { if (!PEND.length) snap(); } catch (e) { } return r; }; } });
  on(() => {
    if (typeof qSave != "function") return;
    const _q = qSave;
    qSave = function (id) {
      let old = ""; on(() => { const r = QD.find(x => x.i == id); if (r) old = pgK(r.pg); });
      const r0 = _q.apply(this, arguments);
      on(() => {
        const r = QD.find(x => x.i == id); const nw = r ? pgK(r.pg) : "";
        if (!old || !nw || old == nw) return;
        const L = (ST || []).filter(x => pgK(x.pg) == old); if (!L.length) return;
        L.forEach(x => { x.pg = nw; }); try { if (typeof STV != "undefined") STV++; } catch (e) { }
        snap(); try { P.st(); } catch (e) { }
        try { toast("تحدّث رقم الصفحة بقوائم الطلاب (" + L.map(x => x.n).join("، ") + ")"); } catch (e) { }
      });
      return r0;
    };
  });
})();

/* v282 (طلب المستخدم): السبت ليس من أيام جداول الامتحانات الشهرية (m11/m12/m21/m22) — يبقى فقط لنصف السنة ونهاية السنة والدور الثاني.
   «إضافة يوم» يتخطى الجمعة والسبت، وأيام السبت الفارغة تنشال من الجدول (الشاشة/الطباعة/النشر)، ويوم سبت بيه امتحانات يبقى مع تنبيه. */
(function () {
  const W = window;
  const MON = k => /^m\d\d$/.test(String(k || ""));
  const sat = d => !!d && new Date(d + "T12:00").getDay() == 6;
  const empty = r => !(r.c || []).some(v => { v = String(v || "").trim(); return v && v != "بلا امتحان"; });
  let tT = 0;
  W.__exF282 = (o, k) => {
    if (!MON(k) || !o || !o.rows) return o;
    const n = o.rows.length;
    o.rows = o.rows.filter(r => !(sat(r.d) && empty(r)));
    if (o.rows.length < n && !tT) tT = setTimeout(() => { tT = 0; try { toast("السبت ليس من أيام الامتحانات الشهرية — يبقى فقط لنصف السنة ونهاية السنة والدور الثاني"); } catch (e) { } }, 300);
    return o;
  };
  const go = () => {
    if (typeof exGet != "function" || W.__exG282) return !!W.__exG282;
    W.__exG282 = exGet;
    (0, eval)("exGet=k=>__exF282(__exG282(k),k)");
    W.exAdd = function () {
      if (guard()) return; const o = exRead();
      let d = o.rows.length && o.rows[o.rows.length - 1].d ? new Date(o.rows[o.rows.length - 1].d + "T12:00") : null, iso = "";
      if (d) { do { d = new Date(d.getTime() + 864e5); } while (d.getDay() == 5 || (MON(EXK) && d.getDay() == 6)); iso = isoD(d); }
      o.rows.push({ d: iso, c: o.g.map(() => "") }); YD.ex = { ...ydCfg().ex || {} }; YD.ex[EXK] = o; P.cfg(); HOLD = 0; render();
    };
    const V0 = V.ex;
    V.ex = function () {
      let h = V0.apply(this, arguments);
      try {
        if (MON(EXK) && exGet(EXK).rows.some(r => sat(r.d))) h = h.replace('<div class="tools">', '<p class="sub" style="color:#b45309;font-weight:700">⚠ في هذا الجدول يوم سبت فيه امتحانات — السبت ليس من أيام الامتحانات الشهرية، انقل امتحاناته إلى يوم آخر.</p><div class="tools">');
      } catch (e) { }
      return h;
    };
    return true;
  };
  if (!go()) { const t = setInterval(() => { if (go()) clearInterval(t); }, 300); setTimeout(() => clearInterval(t), 30000); }
})();
