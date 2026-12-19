/* v306 (طلب المستخدم): «الغياب والهروب الشهري للطلاب» بقسم «الغياب اليومي».
   لكل طالب ولكل شهر: غياب (يوم) من الغياب اليومي AT، غياب دروس وهروب من «غياب دروسي» (latt284)،
   والمجموع النهائي للأشهر المختارة + عمود الإنذار (حسب مجموع أيام الغياب بالعام الدراسي):
   ٧ أوّلي، ١٤ ثانٍ، ٢١ نهائي، ٢٦ إنذار بالفصل (تنبيه فقط — النظام لا يفصل أحداً).
   التعديل اليدوي: forms/abm306 = {v:{sid:{"YYYY-MM":{g,l,h}}}} — الخانة الفارغة ترجع تلقائية.
   كل إنذار جديد يوصل الطالب تبليغاً وإشعاراً مرة واحدة لكل مستوى (الخادم stf op:"warn306"). */
(function () {
  const W = window, D = document, ID = "abm306";
  const E = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const A = n => String(n == null ? "" : n).replace(/\d/g, d => "٠١٢٣٤٥٦٧٨٩"[d]);
  const NUM = s => { const t = String(s == null ? "" : s).replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/[^\d]/g, ""); return t === "" ? null : Math.min(999, +t); };
  const on = f => { try { return f(); } catch (e) { } };
  const MN = ["", "كانون الثاني", "شباط", "آذار", "نيسان", "أيار", "حزيران", "تموز", "آب", "أيلول", "تشرين الأول", "تشرين الثاني", "كانون الأول"];
  const LV = [[26, 4, "إنذار بالفصل"], [21, 3, "إنذار نهائي"], [14, 2, "إنذار ثانٍ"], [7, 1, "إنذار أوّلي"]];
  const lvOf = n => { for (const [t, l, x] of LV) if (n >= t) return { l, x }; return { l: 0, x: "" }; };
  const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  const sy = () => { const t = today(), y = +t.slice(0, 4), m = +t.slice(5, 7); return m >= 9 ? y : y - 1; };
  const months = () => { const L = [], y0 = sy(), end = today().slice(0, 7); for (let i = 0; i < 12; i++) { const y = y0 + (8 + i >= 12 ? 1 : 0), m = (8 + i) % 12 + 1, k = y + "-" + String(m).padStart(2, "0"); if (k > end) break; L.push(k); } return L; };
  /* الأشهر من أول شهر فيه تسجيل (الدوام بدأ ٤ تشرين الأول) لحد الشهر الحالي */
  const monthsUsed = () => { const L = months(); let f = ""; on(() => { const y0 = sy() + "-09"; for (const d in AT) if (/^\d{4}-\d{2}-\d{2}$/.test(d) && d.slice(0, 7) >= y0 && (!f || d.slice(0, 7) < f)) f = d.slice(0, 7); }); ((S.R && S.R.rows) || []).forEach(r => { const m = String(r[1]).slice(0, 7); if (!f || m < f) f = m; }); return f ? L.filter(m => m >= f) : L.slice(-1); };
  const S = { sec: "", off: {}, ed: 0, R: null, at: 0, busy: 0 };
  const SNx = () => { let x = []; on(() => { x = typeof SN != "undefined" ? SN : []; }); return x; };
  const STx = () => { let x = []; on(() => { x = STA(); }); return x; };
  const isI = s => { let r = false; on(() => { r = typeof W.int235 == "function" ? !!W.int235(s) : /انتساب/.test((s.nt || "") + " " + (s.ss || "")); }); return r; };
  const ovDoc = () => { let d = {}; on(() => { d = fxDoc(ID) || {}; }); return d.v || {}; };
  const canEdit = () => { let r = true; on(() => { if (RO) r = false; else if (typeof GXOWN != "undefined" && GXOWN) r = true; else if (typeof DLG != "undefined" && DLG && Array.isArray(DLG.secs)) r = DLG.secs.includes("a"); }); return r; };

  /* أيام «غ» لكل طالب بكل شهر */
  /* (بدون الجمعة والسبت والعطل الرسمية — نفس حساب absN بالنظام). كاش قصير لأن cnt/absN تنادي لكل طالب */
  let DMc = null, DMk = null, DMt = 0;
  function dailyMap() {
    let at = null; on(() => { at = AT; });
    if (DMc && DMk === at && Date.now() - DMt < 1500) return DMc;
    let H = null; on(() => { H = holSet(); });
    const off = d => { let r = false; on(() => { r = isOffDay(d, H); }); return r; };
    const M = {}; on(() => { for (const d in AT) { if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || off(d)) continue; const ym = d.slice(0, 7), m = AT[d] || {}; for (const id in m) if (m[id] == "غ") { const o = M[id] = M[id] || {}; o[ym] = (o[ym] || 0) + 1; } } });
    DMc = M; DMk = at; DMt = Date.now(); return M;
  }
  /* v306c (طلب المستخدم): التعديل اليدوي ينعكس على عدد غيابات الطالب بكل النظام والبوابة والتبليغات والإنذارات:
     الفرق = Σ (اليدوي − التلقائي) للأشهر المعدّلة يدوياً. */
  function delta(id) {
    const o = ovDoc()[id]; if (!o) return 0;
    const Dm = dailyMap(); let d = 0;
    for (const ym in o) { const v = o[ym] && o[ym].g; if (v != null && v !== "") d += (+v) - ((Dm[id] || {})[ym] || 0); }
    return d;
  }
  W.abm306d = id => { let r = 0; on(() => { r = delta(String(id)); }); return r || 0; };
  function lessonMap() {
    const M = {}; ((S.R && S.R.rows) || []).forEach(([sk, d, per, sec, subj, tk, st]) => { const ym = String(d).slice(0, 7), o = (M[sk] = M[sk] || {}), c = (o[ym] = o[ym] || { l: 0, h: 0 }); if (st == "h") c.h++; else c.l++; });
    return M;
  }
  async function loadL(force) {
    if (S.busy || (!force && S.R && Date.now() - S.at < 120000)) return;
    S.busy = 1;
    try { const r = await gxCall({ op: "latt284", f: sy() + "-09-01", t: today() }); if (r && r.ok) { S.R = r; S.at = Date.now(); } else if (!S.R) S.R = r && r.err == "role" ? "role" : "err"; }
    catch (e) { if (!S.R) S.R = "err"; }
    S.busy = 0; box();
  }
  /* القيمة النهائية للخانة: اليدوي ← التلقائي */
  function cell(id, ym, k, Dm, Lm, OV) {
    const o = ((OV[id] || {})[ym] || {}), auto = k == "g" ? ((Dm[id] || {})[ym] || 0) : (((Lm[id] || {})[ym] || {})[k] || 0);
    return o[k] != null && o[k] !== "" ? { v: +o[k], m: 1, a: auto } : { v: auto, m: 0, a: auto };
  }
  /* مجموع أيام الغياب بالعام الدراسي (للإنذار) */
  function yearG(id, Dm, OV, MS) { let n = 0; MS.forEach(ym => { n += cell(id, ym, "g", Dm, {}, OV).v; }); return n; }

  function model() {
    const MS = monthsUsed(), sel = MS.filter(m => !S.off[m]), Dm = dailyMap(), Lm = lessonMap(), OV = ovDoc();
    const secs = SNx(); if (!S.sec || !secs.includes(S.sec)) S.sec = secs[0] || "";
    const L = STx().filter(s => s.s == S.sec && !isI(s));
    const rows = L.map(s => {
      const c = {}; let g = 0, l = 0, h = 0;
      sel.forEach(ym => { const x = c[ym] = { g: cell(s.id, ym, "g", Dm, Lm, OV), l: cell(s.id, ym, "l", Dm, Lm, OV), h: cell(s.id, ym, "h", Dm, Lm, OV) }; g += x.g.v; l += x.l.v; h += x.h.v; });
      const yg = yearG(s.id, Dm, OV, MS);
      return { s, c, g, l, h, yg, w: lvOf(yg) };
    });
    return { MS, sel, rows, nInt: STx().filter(s => s.s == S.sec && isI(s)).length };
  }
  const chip = w => w.l ? `<span class="w306 w306_${w.l}">${w.x}</span>` : `<span class="muted">—</span>`;
  function view() {
    let h = `<div class="box abm306"><h3>📅 الغياب والهروب الشهري للطلاب</h3><p class="sub" style="margin:0 0 8px">يتحدّث تلقائياً من غياب الإدارة وغياب الدروس. الإنذار: ٧ أيام أوّلي، ١٤ ثانٍ، ٢١ نهائي، ٢٦ بالفصل.</p>`;
    if (S.R == null) { setTimeout(() => loadL(), 0); }
    else if (S.R && typeof S.R == "object" && Date.now() - S.at > 120000) setTimeout(() => loadL(), 0);
    const M = model(), secs = SNx();
    h += `<div class="tools"><select onchange="ABM306.sec(this.value)">${secs.map(s => `<option ${S.sec == s ? "selected" : ""}>${E(s)}</option>`).join("")}</select>
${M.MS.map(m => `<button class="btn sm ${S.off[m] ? "ghost" : ""}" onclick="ABM306.mon('${m}')">${S.off[m] ? "" : "✓ "}${MN[+m.slice(5)]}</button>`).join("")}
${canEdit() ? `<button class="btn sm ${S.ed ? "" : "ghost"}" onclick="ABM306.ed()">${S.ed ? "✓ إنهاء التعديل" : "✏️ تعديل يدوي"}</button>` : ""}
<button class="btn ghost sm" onclick="ABM306.print()">🖨️ طباعة</button></div>`;
    if (S.R == "role") h += `<p class="muted">غياب الدروس والهروب غير متاح لهذا الحساب — يظهر الغياب اليومي فقط.</p>`;
    else if (S.R == "err") h += `<p class="muted">تعذّر تحميل غياب الدروس — <button class="btn ghost sm" onclick="ABM306.reload()">إعادة المحاولة</button></p>`;
    else if (S.R == null || S.busy && !S.R) h += `<p class="muted">جارٍ تحميل غياب الدروس…</p>`;
    if (S.ed) h += `<p class="muted" style="margin:4px 0">اكتب العدد بأي خانة ويُحفظ وحده. الخانة المعدّلة يدوياً تظهر بلون أزرق، وإذا مسحتها ترجع للعدد التلقائي.</p>`;
    if (!M.sel.length) return h + `<p class="muted">اختر شهراً واحداً على الأقل.</p></div>`;
    if (!M.rows.length) return h + `<p class="muted">لا يوجد طلاب في هذه الشعبة.</p></div>`;
    const tdv = (sid, ym, k, x) => S.ed
      ? `<td class="${x.m ? "man306" : ""}"><input class="in306" inputmode="numeric" value="${x.m ? A(x.v) : ""}" placeholder="${A(x.a)}" data-s="${E(sid)}" data-m="${ym}" data-k="${k}" onchange="ABM306.set(this)"></td>`
      : `<td class="${x.m ? "man306" : ""}" ${x.m ? `title="معدّل يدوياً — التلقائي: ${A(x.a)}"` : ""}>${A(x.v)}</td>`;
    const T = { g: 0, l: 0, h: 0 }, MT = {};
    h += `<div class="tw"><table class="t306"><tr><th rowspan="2">ت</th><th rowspan="2" class="l">اسم الطالب</th>${M.sel.map(m => `<th colspan="3" class="m306">${MN[+m.slice(5)]}</th>`).join("")}<th colspan="3" class="g306">المجموع النهائي</th><th rowspan="2" class="g306">الإنذار</th></tr>
<tr>${M.sel.map(() => `<th class="m306">غياب<br>(يوم)</th><th class="m306">غياب دروس</th><th class="m306">هروب</th>`).join("")}<th class="g306">الغياب<br>(يوم)</th><th class="g306">غياب دروس</th><th class="g306">الهروب</th></tr>
${M.rows.map((r, i) => { T.g += r.g; T.l += r.l; T.h += r.h; return `<tr><td>${A(i + 1)}</td><td class="l"><b>${E(r.s.n)}</b></td>${M.sel.map(ym => { const x = r.c[ym], mt = MT[ym] = MT[ym] || { g: 0, l: 0, h: 0 }; mt.g += x.g.v; mt.l += x.l.v; mt.h += x.h.v; return tdv(r.s.id, ym, "g", x.g) + tdv(r.s.id, ym, "l", x.l) + tdv(r.s.id, ym, "h", x.h); }).join("")}<td class="tot306">${A(r.g)}</td><td class="tot306">${A(r.l)}</td><td class="tot306">${A(r.h)}</td><td title="مجموع أيام الغياب بالعام الدراسي: ${A(r.yg)}">${chip(r.w)}</td></tr>`; }).join("")}
<tr class="sum306"><td colspan="2">مجموع الشعبة</td>${M.sel.map(ym => `<td>${A(MT[ym].g)}</td><td>${A(MT[ym].l)}</td><td>${A(MT[ym].h)}</td>`).join("")}<td>${A(T.g)}</td><td>${A(T.l)}</td><td>${A(T.h)}</td><td></td></tr></table></div>`;
    if (M.nInt) h += `<p class="muted" style="margin:6px 0 0">طلبة الانتساب في هذه الشعبة (${A(M.nInt)}) لا يُسجَّل غيابهم فلا يظهرون هنا.</p>`;
    return h + `</div>`;
  }
  function box() {
    const el = D.querySelector(".abm306"); if (!el) return;
    if (el.contains(D.activeElement) && D.activeElement.tagName == "INPUT") return;
    const sc = D.getElementById("scr"), y = sc ? sc.scrollTop : 0, wy = W.scrollY;
    const t = D.createElement("div"); t.innerHTML = view(); el.replaceWith(t.firstElementChild);
    if (sc) sc.scrollTop = y; if (wy) W.scrollTo(0, wy);
  }

  /* ===== الإنذارات: تبليغ الطالب مرة واحدة لكل مستوى ===== */
  let wT = 0, wBusy = 0;
  const sentKey = "wn306_" + sy();
  const sentGet = () => { try { return JSON.parse(localStorage.getItem(sentKey) || "{}"); } catch (e) { return {}; } };
  function warnSoon(ms) { clearTimeout(wT); wT = setTimeout(warnRun, ms || 4000); }
  async function warnRun() {
    if (wBusy || !canEdit() || typeof gxCall != "function") return;
    const MS = months(), Dm = dailyMap(), OV = ovDoc(), done = sentGet(), L = [];
    STx().forEach(s => { if (isI(s)) return; const n = yearG(s.id, Dm, OV, MS), w = lvOf(n); if (w.l && !done[s.id + "|" + w.l]) L.push([s.id, w.l, n]); });
    if (!L.length) return;
    wBusy = 1;
    try {
      for (let i = 0; i < L.length; i += 40) {
        const part = L.slice(i, i + 40), r = await gxCall({ op: "warn306", L: part, y: sy() });
        if (!r || !r.ok) break;
        const SK = new Set(r.sk || []), d = sentGet(); part.forEach(([id, l]) => { if (!SK.has(id)) d[id + "|" + l] = 1; }); try { localStorage.setItem(sentKey, JSON.stringify(d)); } catch (e) { }
      }
    } catch (e) { }
    wBusy = 0;
  }

  /* v307: تشخيص (أعداد فقط): غيابات الجهاز مقارنة بالخادم، وطابور الحفظ — يُرسل مرة كل ٣ ساعات لكل حساب */
  async function diag307() {
    try {
      let g = null, at = null, q = [], ro = 0, own = 0, secs = [], fx = null;
      on(() => { g = GX; }); on(() => { at = AT; }); on(() => { q = (typeof GXQ120 != "undefined" ? GXQ120 : []).map(x => x.p + (x.err ? ":" + x.err : "")); }); on(() => { ro = RO ? 1 : 0; }); on(() => { own = typeof GXOWN != "undefined" && GXOWN ? 1 : 0; }); on(() => { secs = (DLG && DLG.secs) || []; }); on(() => { fx = fxDoc(ID); });
      if (!g || !g.tok || !(own || secs.includes("a"))) return;
      const k = "dg307_" + g.u; if (Date.now() - (+localStorage.getItem(k) || 0) < 3 * 36e5) return;
      const dates = {}; let ab = 0; for (const d in at || {}) { const n = Object.values(at[d] || {}).filter(v => v == "غ").length; ab += n; const m = d.slice(0, 7); dates[m] = (dates[m] || 0) + 1; }
      const onSrv = [...(g.M ? g.M.keys() : [])].filter(p => /^attendance\//.test(p)).length;
      const v = (fx && fx.v) || {}; let nv = 0; for (const id in v) nv += Object.keys(v[id] || {}).length;
      const log = JSON.stringify({ d307: 1, v: W.APP_VER, u: g.u, own, ro, secs, atDates: dates, atAbs: ab, gmAtt: onSrv, ovStu: Object.keys(v).length, ovCells: nv, ovAt: fx && fx.at || "", gmFx: g.M && g.M.has("forms/abm306") ? 1 : 0, lsFx: (() => { try { return localStorage.getItem("fx:" + ID) ? 1 : 0; } catch (e) { return -1; } })(), q, pend: Object.keys(g.pend || {}).filter(p => g.pend[p] > 0), sent: Object.keys(sentGet()).length }).slice(0, 6000);
      const r = await gxCall({ op: "clog300", log }); if (r && r.ok) localStorage.setItem(k, Date.now());
    } catch (e) { }
  }
  setTimeout(diag307, 25000);

  let qT = 0;
  W.ABM306 = {
    sec(v) { S.sec = v; box(); },
    mon(m) { S.off[m] = !S.off[m]; box(); },
    ed() { S.ed = !S.ed; box(); },
    reload() { S.R = null; S.at = 0; loadL(1); },
    set(inp) {
      if (!canEdit()) return;
      const sid = inp.dataset.s, ym = inp.dataset.m, k = inp.dataset.k, v = NUM(inp.value);
      const cur = JSON.parse(JSON.stringify(ovDoc())), o = ((cur[sid] = cur[sid] || {})[ym] = cur[sid][ym] || {});
      if (v == null) delete o[k]; else o[k] = v;
      if (!Object.keys(o).length) delete cur[sid][ym]; if (!Object.keys(cur[sid]).length) delete cur[sid];
      on(() => fxSave(ID, { v: cur }));
      clearTimeout(qT); qT = setTimeout(() => { if (!(D.activeElement && D.activeElement.classList && D.activeElement.classList.contains("in306"))) box(); }, 600);
      if (k == "g") { warnSoon(3000); on(() => { if (typeof render == "function") setTimeout(() => { if (!(D.activeElement && D.activeElement.classList && D.activeElement.classList.contains("in306"))) render(); }, 1500); }); on(() => { if (W.pub205) W.pub205(); }); }
    },
    async print() {
      try {
        const M = model(); if (!M.rows.length || !M.sel.length) return (W.toast || alert)("لا يوجد ما يُطبع", "err");
        const n = M.sel.length, hd = { h: 1 };
        const r1 = [{ v: "ت", ...hd, rs: 2 }, { v: "اسم الطالب", ...hd, rs: 2 }, ...M.sel.map(m => ({ v: MN[+m.slice(5)], ...hd, cs: 3 })), { v: "المجموع النهائي", ...hd, cs: 3 }, { v: "الإنذار", ...hd, rs: 2 }];
        const r2 = []; for (let i = 0; i <= n; i++) r2.push({ v: "غياب (يوم)", ...hd, fz: .8 }, { v: "غياب دروس", ...hd, fz: .8 }, { v: "هروب", ...hd, fz: .8 });
        const T = { g: 0, l: 0, h: 0 }, MT = M.sel.map(() => ({ g: 0, l: 0, h: 0 }));
        const rows = [r1, r2, ...M.rows.map((r, i) => { T.g += r.g; T.l += r.l; T.h += r.h; return [A(i + 1), { v: r.s.n, l: 1 }, ...M.sel.flatMap((ym, j) => { const x = r.c[ym]; MT[j].g += x.g.v; MT[j].l += x.l.v; MT[j].h += x.h.v; return [A(x.g.v), A(x.l.v), A(x.h.v)]; }), { v: A(r.g), b: 1 }, { v: A(r.l), b: 1 }, { v: A(r.h), b: 1 }, r.w.l ? { v: r.w.x, b: 1, red: r.w.l >= 3 ? 1 : 0 } : "—"]; }),
        [{ v: "مجموع الشعبة", cs: 2, b: 1 }, ...MT.flatMap(x => [{ v: A(x.g), b: 1 }, { v: A(x.l), b: 1 }, { v: A(x.h), b: 1 }]), { v: A(T.g), b: 1 }, { v: A(T.l), b: 1 }, { v: A(T.h), b: 1 }, ""]];
        const ww = [0.5, 3.2, ...Array(3 * (n + 1)).fill(0.9), 1.6], xw = [4, 36, ...Array(3 * (n + 1)).fill(8), 14];
        const title = "الغياب والهروب الشهري — " + S.sec;
        const sh = { title, sheet: title.slice(0, 31), orient: "landscape", paper: "A4", fs: n > 4 ? 8.5 : 10, hr: 2, drh: 20, rows, ww, xw, foot: ["المعاون", "المدير"], noBig: 1 };
        if (typeof W.v202Exp == "function") await W.v202Exp("html", "الغياب الشهري", [sh]); else await exportSheets("pdf", "الغياب الشهري", [sh]);
      } catch (e) { console.error(e); (W.toast || alert)("تعذّر تجهيز الطباعة", "err"); }
    }
  };
  W.warn306 = warnRun;

  const css = D.createElement("style"); css.id = "css306";
  css.textContent = `.abm306 .t306 th.m306{background:#2c7560;color:#fff}.abm306 .t306 th.g306{background:#b08a2e;color:#fff}.abm306 .t306 td{text-align:center;white-space:nowrap}.abm306 .t306 td.l{text-align:right}
.abm306 td.tot306{background:#fbf5e6;font-weight:700}.abm306 tr.sum306 td{background:#eaf2ee;font-weight:700}.abm306 td.man306{color:#1d4ed8;font-weight:700;background:#eef4ff}
.abm306 .in306{width:3.2em;text-align:center;padding:2px;font:inherit;border:1px solid #c9d6cf;border-radius:6px}
.more306>summary{cursor:pointer;font-weight:700;padding:6px 2px;color:#1f5c4a}.more306[open]>summary{margin-bottom:8px}
.w306{border-radius:8px;padding:2px 8px;font-weight:700;font-size:.85em;white-space:nowrap}.w306_1{background:#fff4cc;color:#7a5b00}.w306_2{background:#ffe0c2;color:#8a3d00}.w306_3{background:#fbd3d0;color:#b3261e}.w306_4{background:#b3261e;color:#fff}`;
  D.head.appendChild(css);

  /* v306d (طلب المستخدم: «شيل الهوسة — بس الجدول»): بقسم «الغياب اليومي» يظهر الجدول الشهري وحده،
     وكل الباقي (تسجيل الغياب اليومي، غياب الدروس لليوم، الإحصائية) داخل زر واحد مطوي. */
  const OK306 = "more306";
  function arrange() {
    const b = D.querySelector("#main .abm306"); if (!b) return;
    const main = b.parentElement; if (!main) return;
    main.insertBefore(b, (main.querySelector(":scope > .vh") || {}).nextSibling || main.firstChild);
    let d = main.querySelector(":scope > details.more306");
    if (!d) { d = D.createElement("details"); d.className = "more306 box"; d.innerHTML = `<summary>📝 تسجيل الغياب اليومي وتفاصيل غياب الدروس</summary><div class="in306b"></div>`; let op = 0; try { op = sessionStorage.getItem(OK306) == "1"; } catch (e) { } d.open = !!op; d.addEventListener("toggle", () => { try { sessionStorage.setItem(OK306, d.open ? "1" : "0"); } catch (e) { } }); b.after(d); }
    const inner = d.querySelector(".in306b");
    [...main.children].forEach(el => { if (el === b || el === d || el.classList.contains("vh") || el.tagName == "SCRIPT" || el.tagName == "STYLE") return; inner.appendChild(el); });
  }
  /* يظهر بقسم «الغياب اليومي» تحت إحصائية الدروس (v284) */
  const hook = () => {
    if (typeof V == "undefined" || typeof V.a != "function" || !V.a._v258) return false; if (V.a._v306) return true;
    const _va = V.a;
    V.a = function () {
      let h = _va.apply(this, arguments);
      try { h = view() + h; Promise.resolve().then(arrange); setTimeout(arrange, 0); warnSoon(6000); } catch (e) { console.warn("v306", e); }
      return h;
    };
    V.a._v258 = 1; if (_va._v284) V.a._v284 = 1; V.a._v306 = 1; return true;
  };
  if (!hook()) { const t = setInterval(() => { if (hook()) clearInterval(t); }, 500); }
  /* بعد تسجيل الغياب اليومي: افحص الإنذارات */
  const hookAtt = () => { if (typeof P == "undefined" || !P.att || P.att._v306) return !!(typeof P != "undefined" && P.att && P.att._v306); const _a = P.att; P.att = function () { const r = _a.apply(this, arguments); warnSoon(5000); return r; }; P.att._v306 = 1; return true; };
  if (!hookAtt()) { const t2 = setInterval(() => { if (hookAtt()) clearInterval(t2); }, 700); }
  /* عدد الغيابات بالنظام (absN: الإنذارات القديمة، الكتب، البوابة، تبليغ الغياب) يشمل التعديل اليدوي */
  const hookN = () => { if (typeof absN != "function") return false; if (absN._v306) return true; const _n = absN; absN = function (id, H) { return Math.max(0, _n(id, H) + W.abm306d(id)); }; absN._v306 = 1; return true; };
  if (!hookN()) { const t3 = setInterval(() => { if (hookN()) clearInterval(t3); }, 700); }
})();
