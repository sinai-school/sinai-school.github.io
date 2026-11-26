/* ===== v257 (2026-11-22، طلبات المستخدم مع صورة) =====
   (١) طالب «رقم هاتفك المسجّل في المدرسة تغيّر…»: رقم الهاتف المحفوظ بجهازه يختلف عن الرقم المسجّل بالخادم (تغيّر من الإدارة).
       كل فحص للبوابة (كل ٧ ثواني) چان يرجع «wrong» ويحسب محاولة غلط ← الحساب ينقفل، والصورة والتبليغات والإشعارات كلها توكف،
       وزر «تأكيد» يرسل الهاتف بدون رقم البطاقة فيرفضه الخادم. هسه: أول ما يطلع هذا الخطأ تنفتح شاشة الدخول (الهاتف + البطاقة)
       ويوكف الفحص، والمعلومات المحفوظة بالجهاز تنرسل بعد الدخول.
   (٢) مدير المدرسة (حساب مدرس بالبوابة، kv GV257 — الافتراضي st001) يشوف درجات كل المدرسين «للاطلاع فقط» — تبويب «درجات المدرسين». */
(function () {
  "use strict";
  const W = window, D = document;
  const on = f => { try { f(); } catch (e) { console.warn("v257", e); } };
  const E = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const A = n => String(n == null ? "" : n).replace(/\d/g, d => "٠١٢٣٤٥٦٧٨٩"[d]);
  const I = n => { try { return typeof ic == "function" ? ic(n) : ""; } catch (e) { return ""; } };
  const has = () => { try { return typeof PS != "undefined" && PS; } catch (e) { return false; } };

  /* ---------- (١) تغيّر رقم الهاتف ---------- */
  const MSG = "رقم هاتفك المسجّل في المدرسة تغيّر. اكتب رقم هاتفك الحالي ورقم بطاقتك الموحدة ليُفتح حسابك — معلوماتك المحفوظة في جهازك لن تضيع وتُرسل بعد الدخول.";
  setInterval(() => on(() => {
    if (!has() || PS.conf != 1 || !PS.key || typeof ps133Lock != "function") return;
    PS.conf = 0; ps133Lock(PS.kind, PS.key, MSG);
  }), 800);

  /* أي طلب للبوابة (الفحص الدوري، الصورة، الحفظ…) يرجع «wrong» = نفس الحالة */
  on(() => {
    if (typeof api71 != "function" || api71._v257) return;
    const _a = api71;
    api71 = async function (b) {
      const r = await _a.apply(this, arguments);
      try { if (r && r.err == "wrong" && b && has() && PS.key && b.key == PS.key && b.kind == PS.kind && PS.stage == "in") PS.conf = 1; } catch (e) { }
      return r;
    };
    api71._v257 = 1;
  });

  /* ---------- (٢) درجات المدرسين للاطلاع ---------- */
  const S = { k: "", ok: null, at: 0, L: null, t: "", R: {}, g: "", s: "" };
  const cred = () => { const n = (typeof nid133K == "function" && typeof lsG == "function") ? (lsG(nid133K(PS.kind, PS.key)) || "") : ""; return { kind: PS.kind, key: PS.key, phone: PS.phone, nid: n }; };
  const post = (b, ms) => typeof api71 == "function" ? api71(b, ms || 6e4) : api(b);
  const live = () => has() && PS.kind == "t" && PS.b && PS.key && PS.phone && PS.stage == "in";
  /* v271: المدير معروف من الخادم (inbox يرجع gv:1) أو من آخر مرة نجح — التبويب يظهر فوراً */
  const gvK = () => { try { return !!(PS && PS.key && ((PS.b && PS.b.gv271) || localStorage.getItem("gv271_" + PS.key) == "1")); } catch (e) { return false; } };
  on(() => { if (typeof api71 != "function" || api71._v271) return; const _a = api71; api71 = async function (b) { const r = await _a.apply(this, arguments); try { if (r && r.ok && b && b.a == "inbox" && typeof PS != "undefined" && PS.b && b.key == PS.key) { const v = r.gv ? 1 : 0; if (!!PS.b.gv271 != !!v) { PS.b.gv271 = v; if (v) localStorage.setItem("gv271_" + PS.key, "1"); else if ("gv" in r || r.notes) localStorage.removeItem("gv271_" + PS.key); if (typeof prender == "function") prender(); } } } catch (e) { } return r; }; api71._v271 = 1; });
  async function chk() {
    if (!live()) return;
    if (S.k != PS.key) Object.assign(S, { k: PS.key, ok: null, at: 0, L: null, t: "", R: {}, g: "", s: "" });
    if (S.ok === -1 && Date.now() - (S.bad || 0) > 3e5) S.ok = null; /* v271: الرفض مو دائمي — يعيد الفحص كل ٥ دقائق */
    if (S.ok === 1 || S.ok === -1 || Date.now() - S.at < (gvK() ? 15e3 : 6e4)) return;
    S.at = Date.now();
    try {
      const r = await post(Object.assign({ a: "tgv257", op: "list" }, cred()), 45e3);
      if (r && r.ok) { S.ok = 1; S.L = r; try { localStorage.setItem("gv271_" + PS.key, "1"); } catch (e) { } if (typeof prender == "function") prender(); }
      else if (r && (r.err == "role" || r.err == "op")) { S.ok = -1; S.bad = Date.now(); try { localStorage.removeItem("gv271_" + PS.key); } catch (e) { } }
    } catch (e) { }
  }
  setInterval(() => on(chk), 4000);
  const LORD = ["الشهر الأول — الفصل الأول", "الشهر الثاني — الفصل الأول", "الشهر الثالث — الفصل الأول", "معدل الفصل الأول", "امتحان نصف السنة", "الشهر الأول — الفصل الثاني", "الشهر الثاني — الفصل الثاني", "الشهر الثالث — الفصل الثاني", "معدل الفصل الثاني", "السعي السنوي", "امتحان آخر السنة", "الدرجة النهائية", "امتحان الإكمال (الدور الثاني)"];
  const dOf = l => (String(l).match(/\d{4}-\d{2}-\d{2}/) || [""])[0];
  const cmpL = (a, b) => { const ia = LORD.indexOf(a), ib = LORD.indexOf(b), da = dOf(a), db = dOf(b), ka = ia >= 0 ? 0 : da ? 1 : 2, kb = ib >= 0 ? 0 : db ? 1 : 2; return ka - kb || (ka == 0 ? ia - ib : 0) || da.localeCompare(db) || a.localeCompare(b, "ar"); };
  const shortL = l => { const d = String(l).match(/^امتحان يومي — (\d{4})-(\d{2})-(\d{2})/); if (d) return "يومي " + A(+d[3]) + "‏/‏" + A(+d[2]) + (W.gMax235 ? " (من " + A(W.gMax235(l)) + ")" : ""); return String(l).replace(/ — الفصل الأول/, " (ف١)").replace(/ — الفصل الثاني/, " (ف٢)"); };
  const GR = ["الرابع", "الخامس", "السادس"];
  const grade = s => String(s || "").replace(/\s+\S$/, "");
  const secL = s => (String(s || "").match(/\s(\S)$/) || ["", ""])[1];
  const cmpS = (a, b) => { const ga = GR.findIndex(g => String(a).startsWith(g)), gb = GR.findIndex(g => String(b).startsWith(g)); return (ga < 0 ? 9 : ga) - (gb < 0 ? 9 : gb) || String(a).localeCompare(String(b), "ar"); };
  const FD = d => { const m = String(d || "").match(/^(\d{4})-(\d{2})-(\d{2})/); return m ? A(+m[3]) + "‏/‏" + A(+m[2]) + "‏/‏" + A(m[1]) : ""; };
  const q = s => String(s).replace(/\\/g, "\\\\").replace(/'/g, "\\'");

  function view() {
    if (!S.L) { S.at = 0; setTimeout(() => on(chk), 0); return `<div class="box gv257"><p class="muted" style="margin:0">جارٍ تحميل درجات المدرسين…</p></div>`; }
    const L = S.L || {}, nm = {}; (L.t || []).forEach(([k, n]) => { nm[k] = n; });
    const by = {}; (L.list || []).forEach(r => { by[r.k] = r; if (r.nm && !nm[r.k]) nm[r.k] = r.nm; });
    const ks = Object.keys(nm).filter(k => !/^tst-/.test(k));
    ks.sort((a, b) => ((by[b] ? 1 : 0) - (by[a] ? 1 : 0)) || String((by[b] || {}).d || "").localeCompare(String((by[a] || {}).d || "")) || String(nm[a]).localeCompare(String(nm[b]), "ar"));
    const card = k => { const o = by[k], on1 = S.t == k; return `<button type="button" data-t="${E(k)}" class="c257${o ? "" : " z257"}${on1 ? " on" : ""}" onclick="gv257('${on1 ? "" : q(k)}')"><b>${E(nm[k])}</b><small>${o ? A(o.n) + " درجة مرسلة — آخر إرسال " + FD(o.d) : "لم يُرسل درجات بعد"}</small></button>` + (on1 ? `<div class="d257">${detail(k)}</div>` : ""); };
    return `<div class="box gv257"><h3>${I("pen")} درجات المدرسين <span class="chip">للاطلاع فقط</span></h3><p class="muted" style="margin:0 0 8px">أول القائمة آخر مدرس أرسل درجات. اضغط على اسم المدرس لتظهر المواد والشعب تحته مباشرة، واضغط عليه مرة أخرى للإغلاق. لا يمكن التعديل من هنا.</p><div class="g257">${ks.map(card).join("") || '<p class="muted">لا توجد بيانات.</p>'}</div></div>`;
  }
  function detail(k) {
    const R0 = S.R[k];
    if (R0 == null || R0 == "…") return '<p class="muted">جارٍ التحميل…</p>';
    if (R0 == "err") return `<p class="muted">تعذّر التحميل — تأكد من الإنترنت.</p><div class="tools"><button class="btn ghost sm" onclick="gv257('${q(k)}',null,null,1)">إعادة المحاولة</button></div>`;
    const rows = R0.rows || [], st = R0.st || {};
    const G = {}; rows.forEach(r => { const sec = (st[r.skey] || [])[1] || "طلاب خارج القوائم", gk = r.subj + "|" + grade(sec); const g = G[gk] = G[gk] || { k: gk, sj: r.subj, gr: grade(sec), secs: {} }; (g.secs[sec] = g.secs[sec] || []).push(r); });
    const GL = Object.values(G).sort((a, b) => cmpS(a.gr, b.gr) || a.sj.localeCompare(b.sj, "ar"));
    if (!GL.length) return '<p class="muted">لم يُرسل هذا المدرس درجات بعد.</p>';
    if (!S.g || !G[S.g]) return `<div class="g257 i257">${GL.map(g => { const ss = Object.keys(g.secs).sort(cmpS), n = ss.reduce((t, s) => t + g.secs[s].length, 0); return `<button type="button" class="c257" onclick="gv257('${q(k)}','${q(g.k)}')"><b>${E(g.sj)} — ${E(g.gr)}</b><small>الشعب: ${ss.map(s => E(secL(s) || s)).join("، ")} — ${A(n)} درجة</small></button>`; }).join("")}</div>`;
    const g = G[S.g], ss = Object.keys(g.secs).sort(cmpS), sec = ss.includes(S.s) ? S.s : ss[0], R = g.secs[sec];
    const labs = [...new Set(R.map(r => r.label))].sort(cmpL);
    const stu = [...new Set(R.map(r => r.skey))].map(sk => ({ id: sk, n: (st[sk] || [])[0] || "—" })).sort((a, b) => a.n.localeCompare(b.n, "ar"));
    const M = {}; R.forEach(r => { M[r.skey + "|" + r.label] = r; });
    const cell = (sk, l) => { const r = M[sk + "|" + l]; if (!r) return "<td></td>"; const sh = W.gShow246 ? W.gShow246(r.val, r.x, l) : { t: A(r.val), red: W.gRed235 && W.gRed235(r.val, l) }; const sub = [r.x && W.gX246 ? W.gX246(r.x) : "", r.note || ""].filter(Boolean).join(" — "); return `<td class="${sh.red ? "red" : ""}"><b>${E(sh.t)}</b>${sub ? `<br><small class="muted">${E(sub)}</small>` : ""}</td>`; };
    const tabs = ss.length > 1 ? `<div class="s257">${ss.map(s => `<button type="button" class="${s == sec ? "on" : ""}" onclick="gv257('${q(k)}','${q(g.k)}','${q(s)}')">شعبة ${E(secL(s) || s)} <small>${A(g.secs[s].length)}</small></button>`).join("")}</div>` : "";
    return `<div class="tools"><button class="btn ghost sm" onclick="gv257('${q(k)}')">→ مواد المدرس</button></div><h4 class="h257">${E(g.sj)} — ${E(sec)}</h4>${tabs}<div class="tw"><table class="t257"><tr><th>ت</th><th class="l">اسم الطالب</th>${labs.map(l => `<th>${E(shortL(l))}</th>`).join("")}</tr>${stu.map((x, i) => `<tr><td>${A(i + 1)}</td><td class="l">${E(x.n)}</td>${labs.map(l => cell(x.id, l)).join("")}</tr>`).join("")}</table></div>`;
  }
  const scroller = el => { let sc = el && el.parentElement; while (sc && sc !== D.body && !(/(auto|scroll)/.test(getComputedStyle(sc).overflowY) && sc.scrollHeight > sc.clientHeight)) sc = sc.parentElement; return (!sc || sc === D.body) ? D.scrollingElement : sc; };
  const cardOf = (root, t) => t ? [...root.querySelectorAll(".c257[data-t]")].find(b => b.getAttribute("data-t") == t) : null;
  let PREV = "";
  function box() {
    const el = D.querySelector(".gv257"); if (!el) { if (typeof prender == "function") prender(); return; }
    const at = S.t || PREV; PREV = S.t;
    const a0 = cardOf(el, at), sc = scroller(el), y0 = a0 ? a0.getBoundingClientRect().top : el.getBoundingClientRect().top;
    const t = D.createElement("div"); t.innerHTML = view(); const nb = t.firstElementChild; el.replaceWith(nb);
    on(() => { const a1 = cardOf(nb, at) || nb; const d = a1.getBoundingClientRect().top - y0; if (Math.abs(d) > 1) sc.scrollTop += d; });
  }
  async function load(k) {
    S.R[k] = "…"; box();
    for (let i = 0; i < 2; i++) {
      try { const r = await post(Object.assign({ a: "tgv257", op: "rows", tkey: k }, cred()), 45e3); if (r && r.ok) { S.R[k] = r; break; } S.R[k] = "err"; } catch (e) { S.R[k] = "err"; }
      if (i == 0) await new Promise(r => setTimeout(r, 1200));
    }
    box();
  }
  W.gv257 = (t, g, s, force) => { S.t = t || ""; S.g = g || ""; S.s = s || ""; if (S.t && (force || S.R[S.t] == null || S.R[S.t] == "err")) load(S.t); else box(); };

  on(() => {
    const st = D.createElement("style");
    st.textContent = `.g257{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,260px),1fr));gap:10px}.c257{display:flex;flex-direction:column;align-items:flex-start;gap:4px;text-align:start;padding:12px 14px;border:1px solid var(--line,#e3e9e5);border-radius:14px;background:#fff;cursor:pointer;font:inherit;color:inherit;min-width:0}.c257 b{font-size:15px}.c257 small{color:#6b7a74}.c257.z257{opacity:.7}.c257:hover,.c257.on{border-color:var(--accent,#1e5a46)}.c257.on{box-shadow:inset 0 0 0 1px var(--accent,#1e5a46)}.d257{grid-column:1/-1;border:1px solid var(--line,#e3e9e5);border-radius:12px;padding:10px;background:#f7faf8;min-width:0}.d257 .tw{max-width:100%;overflow-x:auto}.i257{margin-top:6px}.s257{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0}.s257 button{border:1px solid var(--line,#e3e9e5);background:#fff;border-radius:99px;padding:5px 12px;font:inherit;cursor:pointer}.s257 button.on{background:var(--accent,#1e5a46);color:#fff;border-color:transparent}.h257{margin:8px 0 4px}.t257 td.red,.t257 td.red b{color:#b3261e!important}.gv257 .chip{font-size:12px;margin-inline-start:6px}`;
    D.head.appendChild(st);
  });
  /* تبويب البوابة */
  const hook = () => {
    if (typeof psView != "function" || psView._v257) return !!(typeof psView == "function");
    const _pv = psView;
    psView = function (...a) {
      let h = _pv.apply(this, a);
      try {
        if (!live() || !(S.ok === 1 || (gvK() && S.ok !== -1))) { if (has() && PS.tab == "gv") PS.tab = "f"; return h; }
        const btn = `<button class="${PS.tab == "gv" ? "on" : ""}" onclick="PS.tab='gv';prender()">درجات المدرسين</button>`;
        const re = /(<button class="[^"]*"[^>]*onclick="PS\.tab='d';prender\(\)">[^<]*<\/button>)/;
        h = re.test(h) ? h.replace(re, "$1" + btn) : h.replace(/(<div class="daytabs">[\s\S]*?)(<\/div>)/, "$1" + btn + "$2");
        if (PS.tab == "gv") {
          const x = view();
          const i = h.lastIndexOf('<div class="tools" style="justify-content:center">');
          h = i >= 0 ? h.slice(0, i) + x + h.slice(i) : h + x;
        }
      } catch (e) { console.warn("v257", e); }
      return h;
    };
    psView._v257 = 1; return true;
  };
  if (!hook()) { const t = setInterval(() => { if (hook()) clearInterval(t); }, 500); }

  /* (٣) v259 (طلب المستخدم): مدير المدرسة (kv GV257) يفتح نظام المدرسة «مشاهدة فقط» من بوابته — بدون حساب صلاحيات.
     الخادم (gvopen259) يعطي جهازه دخولاً افتراضياً gv-<key> (عرض فقط، كل الأقسام عدا الرواتب والبوابة والأرشفة)، ويُبطَل إذا تغيّر هاتفه.
     يُحفظ مثل الدخول المحفوظ للموظفين (localStorage stf) ويفتح #staff؛ وزر «رجوع إلى البوابة» داخل النظام. */
  W.gvOpen259 = async function () {
    try {
      if (typeof T0 == "function") T0("جارٍ فتح النظام…");
      const r = await post(Object.assign({ a: "gvopen259" }, cred()), 3e4);
      if (!r || !r.ok || !r.u || !r.h) { if (typeof T0 == "function") T0(r && r.err == "role" ? "هذه الخدمة لمدير المدرسة فقط" : "تعذّر فتح النظام — تأكد من الإنترنت", "err"); return; }
      try { localStorage.setItem("gvrole259", localStorage.getItem("role") || "t"); localStorage.setItem("stf", JSON.stringify({ u: r.u, h: r.h })); } catch (e) { }
      try { history.replaceState(null, "", location.pathname + location.search + "#staff"); } catch (e) { }
      location.reload();
    } catch (e) { console.warn("v259", e); }
  };
  const gvHook = () => {
    if (typeof psView != "function") return false; if (psView._v259) return true;
    const _pv = psView;
    psView = function (...a) { let h = _pv.apply(this, a);
      try { if (live() && (S.ok === 1 || (gvK() && S.ok !== -1))) { const b2 = `<button onclick="gvOpen259()">نظام المدرسة (مشاهدة)</button>`; const re = /(onclick="PS\.tab='gv';prender\(\)">[^<]*<\/button>)/; if (re.test(h)) h = h.replace(re, "$1" + b2); } } catch (e) { }
      return h; };
    psView._v259 = 1; return true;
  };
  if (!gvHook()) { const t3 = setInterval(() => { if (gvHook()) clearInterval(t3); }, 600); }
  /* داخل النظام: شريط «مشاهدة فقط» + رجوع إلى البوابة */
  setInterval(() => { try {
    const gv = typeof DLG != "undefined" && DLG && /^gv-/.test(DLG.u || ""), ap = D.getElementById("app"), b = D.getElementById("gvb259");
    if (gv && ap && !ap.hidden) { if (!b) { const x = D.createElement("button"); x.id = "gvb259"; x.type = "button"; x.textContent = "مشاهدة فقط — رجوع إلى البوابة"; x.style.cssText = "position:fixed;z-index:90;left:10px;bottom:84px;padding:8px 12px;border-radius:999px;border:1px solid #c9a44c;background:#fbf7ea;color:#1d3b33;font:600 13px/1.3 inherit;box-shadow:0 2px 8px rgba(0,0,0,.15)"; x.onclick = () => { try { localStorage.setItem("role", localStorage.getItem("gvrole259") || "t"); history.replaceState(null, "", location.pathname + location.search); } catch (e) { } location.reload(); }; D.body.appendChild(x); } }
    else if (b) b.remove();
  } catch (e) { } }, 1500);
  /* القيد العام: إذا اكتمل التحميل والصفحة بعدها تعرض «جارٍ تحميل سجل القيد…» (إعادة الرسم تأجّلت لأن خانة البحث كانت مركّزة) — نعيد الرسم */
  setInterval(() => { try {
    if (typeof cur == "undefined" || cur != "q" || typeof QREADY == "undefined" || !QREADY) return;
    const m = D.getElementById("main"); if (!m || !/جارٍ تحميل سجل القيد/.test(m.textContent)) return;
    const ae = D.activeElement; if (ae && m.contains(ae) && ae.value) return;
    render();
  } catch (e) { } }, 1200);
})();
