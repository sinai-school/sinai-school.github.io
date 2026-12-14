/* ===== v302 (2026-12-14، طلب المستخدم مع ملف PDF): «استمارة بيان قيام الزوجية وعدد الأطفال» — المديرية العامة لتربية بغداد الرصافة الأولى
   طبق الأصل: صورة الاستمارة نفسها (tpl/zw302.png من ملف المستخدم، ٢٠٠ نقطة/إنج، ورقة Letter 612×792) وفوقها المعلومات.
   صفحة لكل منتسب من الملاك الفعلي الموجود (المستمرون محددون تلقائياً، المجازون يُختارون يدوياً؛ المنسبون والمنقولون لا).
   التعبئة التلقائية من ملف المنتسب وآخر قائمة راتب — عدا أسماء الأولاد (تبقى فارغة كما طلب المستخدم).
   كل خانة تُعدّل يدوياً وتُحفظ (forms/zw302 → ed[معرّف المنتسب][الخانة])، والطباعة/PDF مع اختيار الختم والتوقيع. */
(function () {
  "use strict";
  const W = window, D0 = document, K = "fx_zw302", ID = "zw302", NM = "استمارة بيان قيام الزوجية وعدد الأطفال";
  const on = fn => { try { return fn(); } catch (e) { console.warn("v302", e); } };
  const G = n => { try { return (0, eval)(n); } catch (e) { return undefined; } };
  const I = n => typeof ic == "function" ? ic(n) : "";
  const E = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const AR = v => (typeof toAr == "function" ? toAr(String(v == null ? "" : v)) : String(v == null ? "" : v));
  const T0 = (m, k) => on(() => toast(m, k));
  const FF = '"Readex Pro",Tahoma,Arial,sans-serif';
  const PW = 612, PH = 792, TPL = "tpl/zw302.png";
  const RND = () => on(() => G("render")());

  /* ---------- الخانات: [المفتاح، العنوان، الحافة اليسرى، الحافة اليمنى (جنب العنوان)، منتصف السطر] بالنقطة ---------- */
  const TXT = [
    ["n", "الاسم الكامل", 248, 493, 72.5], ["ed", "التحصيل الدراسي وتاريخه", 28, 120, 72.5],
    ["sc", "اسم المدرسة / القسم", 248, 459, 101], ["sv", "عدد سنوات الخدمة", 28, 152, 101],
    ["t", "العنوان الوظيفي", 248, 474, 129.5], ["sl", "مقدار الراتب المستحق (الراتب الاسمي)", 28, 138, 129.5],
    ["b", "التولد", 248, 515, 158], ["g", "الدرجة الوظيفية", 28, 201, 158],
    ["ap", "تاريخ المباشرة لأول مرة في الوظيفة", 248, 397, 186.5], ["st", "المرحلة الوظيفية", 28, 195, 186.5],
    ["r1", "تاريخ الانقطاع او الاستقالة", 290, 383, 267], ["r2", "تاريخ المباشرة بعد الانقطاع", 28, 133, 267],
    ["r3", "رقم وتاريخ الامر الإداري لاحتساب فترة الانقطاع", 28, 280, 293]
  ];
  const MAR = [["أعزب", 427.3, 470.5], ["متزوج", 353.5, 427.3], ["مطلق", 266.8, 353.5], ["أرمل", 199.8, 266.8]];
  const SPJ = [["كاسب", 153, 170.5], ["موظف", 106.2, 119.5], ["متقاعد", 59.4, 72.5]];
  const KC = [["k", "الجنس", 340.9, 411.1], ["kb", "تاريخ التولد", 270.7, 340.9], ["kj", "المهنة او المرحلة الدراسية", 199.8, 270.7], ["ka", "المبلغ المستحق", 130, 199.8], ["kc", "قطع الاستحقاق", 59.4, 130]];
  const KNAME = [411.1, 532.8], KROWS = [433.1, 457.6, 482, 506.5, 531];

  /* ---------- المنتسبون ---------- */
  const stOf = f => String((f && f.status) || "مستمر");
  const pool = () => { const S = G("sortStf"); const L = typeof S == "function" ? S() : (G("STF") || []); return L.filter(f => f && f.id && f.name && !/منسب|تنسيب|نقل|منقول|متقاعد|مستقيل|متوفى|متوفي|مفصول/.test(stOf(f))); };
  const X = () => W.J2X || {};
  const sal = f => { try { return (X().salNow && X().salNow(f)) || null; } catch (e) { return null; } };
  const dd = v => { try { if (X().dd) return X().dd(v); const t = fmtD(v); return t == "—" ? "" : t; } catch (e) { return ""; } };
  const nrm = s => String(s || "").replace(/[أإآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").trim();
  function marital(f) {
    const m = nrm(f.marital);
    if (/اعزب|عزب/.test(m)) return "أعزب"; if (/متزوج|زوج/.test(m)) return "متزوج"; if (/مطلق/.test(m)) return "مطلق"; if (/ارمل/.test(m)) return "أرمل";
    const o = sal(f); if (o && +o.mar > 0) return "متزوج";
    return "";
  }
  function spJob(f) {
    const j = nrm(f.spouseJob) + " " + nrm(f.spouseWork);
    if (!j.trim()) return "";
    if (/متقاعد/.test(j)) return "متقاعد";
    if (/ربه بيت|ربة بيت|لا تعمل|لا يعمل|بيت/.test(j)) return "";
    if (/كاسب|حر|تاجر|سائق|عامل|اعمال/.test(j)) return "كاسب";
    if (/موظف|مدرس|معلم|طبيب|مهندس|ممرض|منتسب|شرط|ضابط|جندي|عسكري|محاسب|مدير|وزار|دائر|مديري|مستشفى|مدرسه|جامع|استاذ|باحث|مبرمج|صيدل|محامي|قاض/.test(j)) return "موظف";
    return "";
  }
  function svc(f) {
    try { const s = svcOf(f.appoint || f.start); if (!s || s.future) return ""; const y = s.r != null ? s.r : s.y; if (!y) return ""; const t = AR(y) + " " + (y >= 3 && y <= 10 ? "سنوات" : "سنة"); return (W.ar254 || String)(t); } catch (e) { return ""; }
  }
  function auto(f) {
    const o = sal(f) || {}, x = X();
    let g = 0; on(() => { g = x.grOf ? x.grOf(o) : 0; });
    const edu = [f.edu || "", f.gradYear ? AR(String(f.gradYear).match(/\d{4}/) ? String(f.gradYear).match(/\d{4}/)[0] : f.gradYear) : ""].filter(Boolean).join(" / ");
    let t = ""; on(() => { t = x.j2Title ? x.j2Title(f) : (f.jtitle || f.job || ""); });
    const sc = ((G("SCHOOL") || {}).name) || "إعدادية سيناء للبنين";
    /* v302d: بدون اللقب (طلب المستخدم) — الاسم الرباعي، والرابع إذا نسبة «ال…ي» ينشال (نفس الكتب الرسمية) */
    const nl = n => { try { return W.noLaqab213 ? W.noLaqab213(n) : String(n || ""); } catch (e) { return String(n || ""); } }, nm0 = nl(f.name || "");
    const v = {
      n: nm0, ed: edu, sc, sv: svc(f), t, sl: o.base ? (x.money ? x.money(o.base) : AR(o.base)) + " دينار" : "",
      b: dd(f.birth), g: g && x.GRT ? x.GRT[g] : (o.gr || ""), ap: dd(f.appoint), st: o.st ? AR(o.st) : "",
      r1: "", r2: "", r3: "", mar: marital(f), spj: "", sg1: nm0, sg2: nl(G("PRIN") || "فراس حسن كاظم حسين")
    };
    if (v.mar == "متزوج") v.spj = spJob(f);
    for (let r = 0; r < 4; r++) { v["kn" + r] = ""; KC.forEach(c => { v[c[0] + r] = ""; }); }
    return v;
  }

  /* ---------- الحفظ: forms/zw302 = {ed:{id:{k:v}}, sel:[ids]|null} ---------- */
  const doc = () => { try { return (G("fxDoc") || (() => ({})))(ID) || {}; } catch (e) { return {}; } };
  let PEND = {}, PT = 0;
  const edOf = id => Object.assign({}, (doc().ed || {})[id] || {}, PEND[id] || {});
  function flush() {
    clearTimeout(PT); PT = 0; const p = PEND; PEND = {};
    if (!Object.keys(p).length) return;
    const ed = JSON.parse(JSON.stringify(doc().ed || {}));
    Object.entries(p).forEach(([id, o]) => { ed[id] = Object.assign(ed[id] || {}, o); Object.keys(ed[id]).forEach(k => { if (ed[id][k] === null) delete ed[id][k]; }); if (!Object.keys(ed[id]).length) delete ed[id]; });
    on(() => fxSave(ID, { ed }));
  }
  const setEd = (id, k, v) => { (PEND[id] = PEND[id] || {})[k] = v; clearTimeout(PT); PT = setTimeout(flush, 900); };
  const val = (f, k) => { const e = edOf(f.id); return Object.prototype.hasOwnProperty.call(e, k) && e[k] !== null ? e[k] : auto(f)[k]; };
  W.addEventListener("pagehide", flush);

  /* ---------- الاختيار ---------- */
  let SEL = null, CURID = "";
  /* v302c: الاختيار الافتراضي (كل المستمرين) يُحسب كل مرة من الملاك الحالي — كان ينحسب مرة وحدة وقت ما بيانات الملاك
     بعدها تنزل، فيبقى ناقص (٣٨ بدل ٤١). يُحفظ فقط لما المستخدم يغيّر الاختيار بنفسه. */
  const selSet = () => {
    if (SEL) return SEL;
    const s = doc().sel;
    if (Array.isArray(s)) return (SEL = new Set(s));
    return new Set(pool().filter(f => stOf(f) == "مستمر").map(f => f.id));
  };
  const saveSel = () => on(() => fxSave(ID, { sel: [...selSet()] }));
  W.zw302Pick = (id, v) => { const S = (SEL = new Set(selSet())); v ? S.add(id) : S.delete(id); saveSel(); RND(); };
  W.zw302All = m => { const S = (SEL = new Set()); pool().filter(f => m == 2 ? stOf(f) == "مستمر" : m == 1).forEach(f => S.add(f.id)); saveSel(); RND(); };
  W.zw302Cur = id => { flush(); CURID = id; RND(); };
  W.zw302In = (el) => { const f = pool().find(x => x.id == CURID); if (!f) return; const k = el.dataset.k; setEd(f.id, k, el.value); prevSoon(); };
  W.zw302Auto = () => { const f = pool().find(x => x.id == CURID); if (!f) return; if (!confirm("إرجاع كل خانات «" + f.name + "» إلى التعبئة التلقائية؟")) return; const e = edOf(f.id); Object.keys(e).forEach(k => setEd(f.id, k, null)); flush(); RND(); };

  /* ---------- الرسم ---------- */
  let IMG = null;
  const tpl = () => IMG || (IMG = new Promise(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => { IMG = null; ok(null); }; i.src = TPL; }));
  function fitTxt(x, s, maxw, pt, S, min) {
    let p = pt; x.font = `700 ${p * S}px ${FF}`;
    while (p > (min || 6.5) && x.measureText(s).width > maxw * S) { p -= .25; x.font = `700 ${p * S}px ${FF}`; }
    return p;
  }
  function tick(x, cx, cy, u, S) {
    x.save(); x.strokeStyle = "#000"; x.lineWidth = Math.max(1.2, u * .14) * S; x.lineCap = "round"; x.lineJoin = "round";
    const ox = cx - u / 2, oy = cy - u / 2;
    x.beginPath(); x.moveTo((ox + u * .2) * S, (oy + u * .55) * S); x.lineTo((ox + u * .42) * S, (oy + u * .8) * S); x.lineTo((ox + u * .85) * S, (oy + u * .2) * S); x.stroke(); x.restore();
  }
  const fixD = s => { try { return typeof dt207 == "function" ? dt207(String(s)) : String(s); } catch (e) { return String(s); } };
  async function draw(f, stamps) {
    try { if (typeof pFonts == "function") await pFonts(); } catch (e) { }
    const im = await tpl();
    const cw = im ? im.naturalWidth : 1700, S = cw / PW;
    const cv = D0.createElement("canvas"); cv.width = cw; cv.height = Math.round(PH * S);
    const x = cv.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, cv.width, cv.height);
    if (im) x.drawImage(im, 0, 0, cv.width, cv.height);
    x.fillStyle = "#000"; x.textBaseline = "middle"; try { x.direction = "rtl"; } catch (e) { }
    const put = (s, x0, x1, y, pt, al) => {
      s = fixD(AR(s)).replace(/\s+/g, " ").trim(); if (!s) return;
      fitTxt(x, s, x1 - x0 - 4, pt || 12, S);
      x.textAlign = al || "right"; x.fillText(s, (al == "center" ? (x0 + x1) / 2 : x1 - 3) * S, (y + .6) * S);
    };
    TXT.forEach(([k, , x0, x1, y]) => put(val(f, k), x0, x1, y, 12));
    const m = val(f, "mar"), sj = val(f, "spj");
    MAR.forEach(([t, a, b]) => { if (nrm(m) == nrm(t)) tick(x, (a + b) / 2, 367.5, 14, S); });
    SPJ.forEach(([t, a, b]) => { if (sj == t) tick(x, (a + b) / 2, 367, 10, S); });
    for (let r = 0; r < 4; r++) {
      const y = (KROWS[r] + KROWS[r + 1]) / 2;
      put(val(f, "kn" + r), KNAME[0], KNAME[1], y, 11, "center");
      KC.forEach(([k, , a, b]) => put(val(f, k + r), a, b, y, 10.5, "center"));
    }
    put(val(f, "sg1"), 400, 540, 757, 11, "center");
    if (!(stamps && stamps.includes("nm") && (G("STI") || {}).nm)) put(val(f, "sg2"), 225, 385, 757, 11, "center"); /* ختم الاسم بدل الاسم المكتوب */
    /* الختم والتوقيع (اختيار وقت الطباعة) عند «ختم وتوقيع مدير المدرسة» */
    if (stamps && stamps.length) {
      const STI = G("STI") || {}, mm = 72 / 25.4, Wd = { sch: 30, nm: 36, sg: 26 };
      for (const k of ["sch", "sg", "nm"].filter(q => stamps.includes(q) && STI[q])) {
        const im2 = await new Promise(ok => { const q = new Image(); q.onload = () => ok(q); q.onerror = () => ok(null); q.src = STI[k].u; }); if (!im2) continue;
        let w = Wd[k] * mm, h = w * im2.naturalHeight / im2.naturalWidth;
        const mx = k == "sch" ? 88 : 46; if (h > mx) { w *= mx / h; h = mx; }
        let cx = 305, cy = 772;
        if (k == "sg") { cx = 305; cy = 700; }
        if (k == "sch") { cx = 232; cy = 694; }
        cy = Math.min(cy, PH - 4 - h / 2);
        x.save(); x.translate(cx * S, cy * S); if (k == "sch") { x.rotate(-10 * Math.PI / 180); x.globalAlpha = .92; }
        x.drawImage(im2, -w / 2 * S, -h / 2 * S, w * S, h * S); x.restore();
      }
    }
    return cv;
  }

  /* ---------- المعاينة ---------- */
  let PVT = 0, PVN = 0;
  const prevSoon = () => { clearTimeout(PVT); PVT = setTimeout(prev, 300); };
  async function prev() {
    const el = D0.getElementById("zw302pv"); if (!el) return;
    const f = pool().find(x => x.id == CURID); if (!f) { el.innerHTML = ""; return; }
    const n = ++PVN;
    try {
      const cv = await draw(f, []); if (n != PVN || !el.isConnected) return;
      cv.style.cssText = "display:block;width:100%;max-width:720px;height:auto;margin:0 auto;border:1px solid var(--line);border-radius:6px;background:#fff";
      cv.setAttribute("role", "img"); cv.setAttribute("aria-label", "معاينة استمارة " + f.name);
      el.innerHTML = ""; el.appendChild(cv);
    } catch (e) { console.error(e); el.innerHTML = `<p class="muted">تعذّر تجهيز المعاينة.</p>`; }
  }
  W.zw302Zoom = async () => {
    const f = pool().find(x => x.id == CURID); if (!f) return;
    const cv = await draw(f, []); const b = await new Promise(ok => cv.toBlob(ok, "image/jpeg", .92));
    const u = URL.createObjectURL(b);
    if (typeof W.qz214 == "function") W.qz214(u, NM + " — " + f.name); else W.open(u, "_blank");
  };

  /* ---------- الطباعة/PDF ---------- */
  let BUSY = 0;
  const toJpg = cv => new Promise((ok, no) => cv.toBlob(b => b ? ok(b) : no(new Error("blob")), "image/jpeg", .9));
  W.zw302Do = async (what, one) => {
    if (BUSY) return; flush();
    const P = pool(), S = selSet();
    const L = one ? P.filter(f => f.id == CURID) : P.filter(f => S.has(f.id));
    if (!L.length) { T0("حدّد اسماً واحداً على الأقل", "err"); return; }
    const lbl = what == "pdf" ? "تنزيل PDF" : "طباعة";
    const go = async () => {
      BUSY = 1; T0("جارٍ تجهيز " + (L.length > 1 ? AR(L.length) + " استمارات" : "الاستمارة") + "…");
      try {
        const STP = G("STP") || {}, STI = G("STI") || {};
        const sts = ["sch", "nm", "sg"].filter(k => STP[k] && STI[k]);
        const out = []; for (const f of L) out.push(await draw(f, sts));
        const nm = NM + (L.length == 1 ? " — " + L[0].name : "");
        const ios = /iPhone|iPad|iPod|SinaiIOS/.test(navigator.userAgent || "") || (navigator.platform == "MacIntel" && navigator.maxTouchPoints > 1);
        if (what == "print" && !ios && typeof W.printHere221 == "function") {
          const pg = []; for (const cv of out) { const b = await toJpg(cv); pg.push({ w: 215.9, h: 279.4, html: `<div class="pg221 %SZ%"><img src="${URL.createObjectURL(b)}" alt=""></div>` }); }
          await W.printHere221(pg, nm);
        } else {
          const J = []; for (const cv of out) { const b = await toJpg(cv); J.push({ jpg: new Uint8Array(await b.arrayBuffer()), w: cv.width, h: cv.height }); }
          await saveFile(nm + ".pdf", pdfJpegs(J, PW, PH));
          if (what == "print") T0("اختر «طباعة» من النافذة — الصفحة تُطبع كاملة");
        }
      } catch (e) { console.error(e); T0("تعذّر التجهيز، حاول مرة أخرى", "err"); }
      BUSY = 0;
    };
    if (typeof stAsk120 == "function") stAsk120(go, lbl); else go();
  };

  /* ---------- الشاشة ---------- */
  const opt = (L, v) => L.map(o => `<option value="${E(o)}" ${o == v ? "selected" : ""}>${E(o || "—")}</option>`).join("");
  function view() {
    on(() => { G("CURX") !== undefined && (0, eval)("CURX=null"); });
    setTimeout(() => { tpl(); prev(); }, 30);
    const P = pool(), S = selSet();
    const SL = P.filter(f => S.has(f.id));
    if (!SL.some(f => f.id == CURID)) CURID = SL[0] ? SL[0].id : (P[0] ? P[0].id : "");
    const fe = P.find(f => f.id == CURID);
    const hd = `<div class="hubhd"><div><h2>${E(NM)}</h2><p class="muted">نموذج المديرية العامة لتربية بغداد الرصافة الأولى — طبق الأصل، صفحة لكل منتسب</p></div></div>`;
    if (!P.length) return hd + `<div class="box"><p class="muted">جارٍ تحميل بيانات الملاك…</p></div>`;
    const chips = P.map(f => `<label class="chip" style="cursor:pointer;gap:6px;padding:5px 10px"><input type="checkbox" style="width:17px;height:17px" ${S.has(f.id) ? "checked" : ""} onchange="zw302Pick('${f.id}',this.checked)"> ${E(f.name)}${stOf(f) != "مستمر" ? ` <span class="sub">(${E(stOf(f))})</span>` : ""}</label>`).join("");
    let form = "";
    if (fe) {
      const v = k => E(val(fe, k)), e = edOf(fe.id), mk = k => Object.prototype.hasOwnProperty.call(e, k) ? ' style="background:#fff6d6"' : "";
      const inp = (k, l) => `<label>${E(l)}<input data-k="${k}" value="${v(k)}"${mk(k)} oninput="zw302In(this)"></label>`;
      const sel = (k, l, L) => `<label>${E(l)}<select data-k="${k}"${mk(k)} onchange="zw302In(this)">${opt(L, val(fe, k))}</select></label>`;
      const kids = [0, 1, 2, 3].map(r => `<tr><td>${AR(r + 1)}</td><td><input data-k="kn${r}" value="${v("kn" + r)}" oninput="zw302In(this)" placeholder="فارغ"></td>${KC.map(([k]) => `<td><input data-k="${k}${r}" value="${v(k + r)}" oninput="zw302In(this)"></td>`).join("")}</tr>`).join("");
      form = `<div class="box"><h3>معاينة وتعديل الاستمارة</h3>
        <div class="tools"><select onchange="zw302Cur(this.value)" aria-label="المنتسب">${(SL.length ? SL : P).map(f => `<option value="${f.id}" ${f.id == fe.id ? "selected" : ""}>${E(f.name)}</option>`).join("")}</select>
        <button class="btn ghost sm" onclick="zw302Zoom()">${I("search")} معاينة وتكبير</button>
        <button class="btn ghost sm" onclick="zw302Do('print',1)">${I("print")} طباعة هذه فقط</button>
        <button class="btn ghost sm" onclick="zw302Auto()">${I("sync")} إرجاع التعبئة التلقائية</button></div>
        <p class="muted">أي خانة تكتب فيها تظهر في الاستمارة مباشرة وتُحفظ (الخانة المعدّلة يدوياً لونها أصفر). أسماء الأولاد تبقى فارغة.</p>
        <div class="fgrid">${TXT.map(([k, l]) => inp(k, l)).join("")}
        ${sel("mar", "الحالة الاجتماعية", ["", "أعزب", "متزوج", "مطلق", "أرمل"])}${sel("spj", "مهنة الزوج", ["", "كاسب", "موظف", "متقاعد"])}
        ${inp("sg1", "اسم مقدم الطلب (أسفل الاستمارة)")}${inp("sg2", "اسم مدير المدرسة")}</div>
        <h4 style="margin:12px 0 6px">الأولاد</h4>
        <div class="tw"><table><tr><th>ت</th><th>أسماء الأولاد</th>${KC.map(c => `<th>${E(c[1])}</th>`).join("")}</tr>${kids}</table></div></div>
        <div class="j2wrap" style="overflow:auto;background:var(--sunk);border-radius:14px;padding:12px"><div id="zw302pv"><p class="muted" style="text-align:center">جارٍ تجهيز المعاينة…</p></div></div>`;
    }
    return hd + `<div class="banner">${I("doc")} المعلومات من ملف كل منتسب وآخر قائمة راتب. المستمرون محددون تلقائياً، والمجازون يُضافون بالتحديد. المنسبون والمنقولون غير مشمولين.</div>
      <div class="box"><h3>الأسماء (${AR(SL.length)} من ${AR(P.length)})</h3>
      <div class="tools"><button class="btn ghost sm" onclick="zw302All(1)">تحديد الكل</button><button class="btn ghost sm" onclick="zw302All(2)">المستمرون فقط</button><button class="btn ghost sm" onclick="zw302All(0)">إلغاء الكل</button></div>
      <div class="tools" style="gap:6px">${chips}</div></div>
      <div class="tools"><button class="btn" onclick="zw302Do('print')">${I("print")} طباعة المحددين (${AR(SL.length)})</button><button class="btn ghost" onclick="zw302Do('pdf')">${I("download")} PDF للمحددين</button></div>
      ${form}`;
  }

  function reg() {
    const NAVI = G("NAVI"), TITLE = G("TITLE"), HDESC = G("HDESC"), V = G("V");
    if (!NAVI || !V) return 0;
    NAVI[K] = [K, NM, "form"]; if (TITLE) TITLE[K] = NM;
    if (HDESC) HDESC[K] = "نموذج ٢٠٢٦ طبق الأصل — صفحة لكل منتسب من الملاك، تُملأ تلقائياً عدا أسماء الأولاد";
    V[K] = view;
    on(() => W.reorg215 && W.reorg215());
    return 1;
  }
  if (!reg()) { let n = 0; const t = setInterval(() => { if (reg() || ++n > 40) clearInterval(t); }, 250); }
  W.zw302 = { auto, draw, pool, val };
})();

/* v302e: تصحيح ذاتي لنسخة الجهاز — ملفات الملاك وملفات المدرسة الأساسية.
   إذا نسخة ملف بالجهاز مو نفس نسخة الخادم (ملف ثبت قديم بالذاكرة المحفوظة)، يسحب كل البيانات من جديد مرة وحدة.
   (بلاغ ١٤‏/‏١٢: ٣ مدرسين ناقصين من استمارة الزوجية بجهاز المدير، وعلى الخادم موجودين مستمرين) */
(function () {
  "use strict";
  const W = window, G = n => { try { return (0, eval)(n); } catch (e) { return undefined; } };
  const KEY = "heal302i", EVERY = 3 * 3600e3;
  let done = 0;
  const nz = x => { try { if (x == null || x === "") return ""; return JSON.stringify(typeof x == "string" ? JSON.parse(x) : x); } catch (e) { return String(x); } };
  async function run() {
    if (done) return; const GX = G("GX"), call = G("gxCall");
    if (!GX || !GX.on || !GX.M || typeof call != "function" || !GX.rev) return;
    done = 1;
    try { if (Date.now() - (+localStorage.getItem(KEY + "_" + GX.u) || 0) < EVERY) return; } catch (e) { }
    const P = [...new Set([...GX.M.keys()].filter(p => /^staff\/[^/]+$|^school\/(students|config|timetable)$|^stuinfo\/g[456]$/.test(p)).concat(["school/students", "school/config", "school/timetable", "stuinfo/g4", "stuinfo/g5", "stuinfo/g6"]))];
    let bad = [];
    for (let i = 0; i < P.length; i += 6) {
      const R = await Promise.all(P.slice(i, i + 6).map(p => call({ op: "one", p }).then(r => [p, r]).catch(() => [p, null])));
      for (const [p, r] of R) {
        if (!r || !r.ok) continue; const e = GX.M.get(p) || {};
        if (GX.pend && GX.pend[p]) continue;
        if (r.del ? !!e.d : nz(r.d) !== nz(e.d)) bad.push(p);
      }
    }
    try { localStorage.setItem(KEY + "_" + GX.u, String(Date.now())); } catch (e) { }
    /* ملف ناقص كلياً من الجهاز (مو بس قديم) ما ينكشف بالمقارنة — سحب كامل مرة كل يوم لكل حساب */
    let full = 0; try { const k = KEY + "f_" + GX.u; if (Date.now() - (+localStorage.getItem(k) || 0) > 20 * 3600e3) { full = 1; localStorage.setItem(k, String(Date.now())); } } catch (e) { }
    W.heal302r = { at: Date.now(), n: P.length, bad, full };
    if (bad.length || full) {
      try { console.warn("v302e: نسخة قديمة بالجهاز", bad.length); } catch (e) { }
      /* v302h: سحب حقيقي من الخادم (fresh) يبني النسخة المحفوظة، ثم GX.rev=0 فيطبّقها كلها ويشيل الزايد */
      try { const f = await call({ op: "get", since: 0, fresh: 1 }); W.heal302r.fresh = f && f.ok ? (f.docs || []).length : "err"; } catch (e) { W.heal302r.fresh = "err"; }
      GX.rev = 0; try { G("gxPoll")(); } catch (e) { }
    }
  }
  W.heal302 = () => { done = 0; try { const u = (G("GX") || {}).u; localStorage.removeItem(KEY + "_" + u); localStorage.removeItem(KEY + "f_" + u); } catch (e) { } return run(); };
  setInterval(() => { if (!done && !document.hidden) run(); }, 15000);
})();

/* v302f: تشخيص استمارة الزوجية — عند فتحها بجهاز مدير النظام: تصحيح ذاتي فوري + تقرير للخادم (معرّفات وحالات فقط، بدون أسماء) */
(function () {
  "use strict";
  const W = window, G = n => { try { return (0, eval)(n); } catch (e) { return undefined; } };
  let sent = 0, healed = 0;
  async function diag() {
    if (sent) return; const g = G("GX"); if (!g || !g.tok || !g.M) return;
    if (G("cur") != "fx_zw302") return;
    if (!healed) { healed = 1; try { if (W.heal302) await W.heal302(); } catch (e) { } await new Promise(r => setTimeout(r, 6000)); }
    sent = 1;
    const STF = G("STF") || [], P = (W.zw302 && W.zw302.pool()) || [], inP = new Set(P.map(f => f.id));
    const st = {}; STF.forEach(f => { st[f.id] = String(f.status || "") + (inP.has(f.id) ? "" : "!X") + (f.name ? "" : "!N"); });
    const gm = {}; [...g.M.keys()].filter(p => /^staff\/[^/]+$/.test(p)).forEach(p => { const e = g.M.get(p) || {}; let d = e.d; try { d = typeof d == "string" ? JSON.parse(d) : d; } catch (x) { } gm[p.slice(6)] = [e.rev || 0, d ? String(d.status || "") : "null"]; });
    const sid = {}; STF.forEach(f => { sid[f.id] = String(f.status || ""); });
    const st2 = {}, gm2 = {}; Object.keys(st).forEach(k => { if (st[k] != "مستمر") st2[k] = st[k]; });
    Object.keys(gm).forEach(k => { if (sid[k] === undefined || gm[k][1] != sid[k]) gm2[k] = gm[k]; });
    const miss = Object.keys(gm).filter(k => sid[k] === undefined);
    const log = JSON.stringify({ zw: 1, v: W.APP_VER, u: g.u, stf: STF.length, pool: P.length, gmn: Object.keys(gm).length, st: st2, gm: gm2, miss, heal: W.heal302r || null, rev: g.rev }).slice(0, 6000);
    try { await G("api")({ a: "stf", op: "clog300", tok: g.tok, log }, g.url); } catch (e) { }
  }
  setInterval(() => { try { diag(); } catch (e) { } }, 4000);
})();
