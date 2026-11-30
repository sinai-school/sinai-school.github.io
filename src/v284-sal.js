/* v284 (طلب المستخدم): عند رفع ملف الرواتب تُحدَّد الدرجة الوظيفية والمرحلة تلقائياً من الراتب الاسمي («تثبيت راتب»)
   حسب سلم رواتب موظفي الدولة (قانون ٢٢ لسنة ٢٠٠٨) — لأن المدرس قد يحصل على ترفيع أو علاوة ولا يتغيّر العمود القديم بالملف.
   - كل سطر بالملف: إذا الراتب يطابق السلم بالضبط ← gr/st من السلم (الأصل يبقى بـ gr0/st0 إذا اختلف).
   - ملف المنتسب (STF): «الدرجة الوظيفية» (grade) تتحدّث، وإذا عنده grOv/stOv يدوي تتحدّث هي هم.
   - بعد الحفظ: نافذة بمن تغيّرت درجته أو مرحلته عن الشهر السابق (ترفيع/علاوة) ومن راتبه لا يطابق السلم. */
(function () {
  const W = window;
  const G1 = { 1: 910000, 2: 723000, 3: 600000, 4: 509000, 5: 429000, 6: 362000, 7: 296000, 8: 260000, 9: 210000, 10: 170000 };
  const INC = { 1: 20000, 2: 17000, 3: 10000, 4: 8000, 5: 6000, 6: 6000, 7: 6000, 8: 3000, 9: 3000, 10: 3000 };
  const GRT = ["", "الأولى", "الثانية", "الثالثة", "الرابعة", "الخامسة", "السادسة", "السابعة", "الثامنة", "التاسعة", "العاشرة"];
  const AR = s => String(s == null ? "" : s).replace(/\d/g, d => "٠١٢٣٤٥٦٧٨٩"[d]);
  const dig = v => +String(v == null ? "" : v).replace(/[٠-٩]/g, d => d.charCodeAt(0) - 1632).replace(/[^\d]/g, "") || 0;
  const salN = v => { const n = dig(v); return n ? (n < 10000 ? n * 1000 : n) : 0; };
  /* الدرجة والمرحلة من الراتب الاسمي — مطابقة تامة فقط (أصغر مرحلة إذا طابق أكثر من درجة) */
  const scale = sal => {
    sal = salN(sal); if (!sal) return null; let best = null;
    for (let g = 1; g <= 10; g++) { const d = sal - G1[g]; if (d < 0 || d % INC[g]) continue; const st = d / INC[g] + 1; if (st <= 11 && (!best || st < best.st)) best = { g, st }; }
    return best;
  };
  /* رقم الدرجة من نص مثل «الخامسة» / «خامسة ثانية» / «5» */
  const W2N = { "اول": 1, "الاول": 1, "اولى": 1, "الاولى": 1, "ثاني": 2, "ثانيه": 2, "الثانيه": 2, "ثالث": 3, "ثالثه": 3, "الثالثه": 3, "رابع": 4, "رابعه": 4, "الرابعه": 4, "خامس": 5, "خامسه": 5, "الخامسه": 5, "سادس": 6, "سادسه": 6, "السادسه": 6, "سابع": 7, "سابعه": 7, "السابعه": 7, "ثامن": 8, "ثامنه": 8, "الثامنه": 8, "تاسع": 9, "تاسعه": 9, "التاسعه": 9, "عاشر": 10, "عاشره": 10, "العاشره": 10 };
  const nz = t => String(t).replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي");
  const W2Nn = Object.fromEntries(Object.entries(W2N).map(([k, v]) => [nz(k), v]));
  const grNum = t => {
    const s = String(t == null ? "" : t).replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").trim();
    const d = dig(s.split(/[\/\-]/)[0]); if (d >= 1 && d <= 10) return d;
    const w = s.split(/\s+/)[0]; return W2Nn[w] || W2Nn["ال" + w] || 0;
  };
  W.sal284 = { scale, grNum, GRT };

  /* v284b (طلب المستخدم): الراتب يُحفظ فقط لمن هو في ملاك المدرسة حالياً — المنسَّب إلى جهة أخرى أو المنقول أو غير الموجود بالملاك يُستبعد،
     ومن في الملاك وليس في ملف الراتب يُذكر بالنافذة («لم يُضف إلى الراتب بعد»). */
  const GONE = /منسب|منقول|متقاعد|مستقيل|متوفى|متوفي|مفصول|نقل/;
  /* مطابقة تقريبية للاسم إذا salMatch ما لقاه (رستم/روستم، عبدالله/عبد الله): أول ٣ كلمات، فرق حرف واحد بكل كلمة، ومرشّح واحد فقط */
  const nw = t => String(t || "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/ى/g, "ي").replace(/\b(عبد|ابو)\s+/g, "$1").replace(/\s+/g, " ").trim().split(" ");
  const lev = (a, b) => { if (Math.abs(a.length - b.length) > 1) return 9; const d = Array.from({ length: a.length + 1 }, (_, i) => [i]); for (let j = 1; j <= b.length; j++) d[0][j] = j; for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] == b[j - 1] ? 0 : 1)); return d[a.length][b.length]; };
  function fuzzy(n) {
    const a = nw(n); if (a.length < 3) return null;
    const c = (typeof STF != "undefined" ? STF : []).filter(f => { const b = nw(f.name); return b.length >= 3 && b[0] == a[0] && lev(a[1], b[1]) <= 1 && lev(a[2], b[2]) <= 1; });
    return c.length == 1 ? c[0] : null;
  }
  const FZ = {};
  function keepStaff(I) {
    const out = [], keep = [], seen = new Set();
    I.L.forEach(o => {
      let f = null; try { f = typeof salMatch == "function" ? salMatch(o.n) : null; } catch (e) { }
      if (!f) { f = fuzzy(o.n); if (f) FZ[o.n] = f.id; }
      if (!f || GONE.test(f.status || "")) { out.push({ n: o.n, why: f ? (f.status || "") : "غير موجود في سجل الملاك" }); return; }
      seen.add(f.id); keep.push(o);
    });
    I.L = keep;
    const miss = (typeof STF != "undefined" ? STF : []).filter(f => !seen.has(f.id) && !GONE.test(f.status || "")).map(f => f.name);
    return { out, miss };
  }
  /* يطبّق السلم على سطور الملف قبل الحفظ */
  function applyRows(L) {
    const ch = [], bad = [];
    (L || []).forEach(o => {
      const r = scale(o.base);
      if (!r) { if (salN(o.base)) bad.push({ n: o.n, base: salN(o.base) }); return; }
      const og = grNum(o.gr), os = dig(o.st);
      if (og !== r.g || os !== r.st) { ch.push({ n: o.n, from: (o.gr || "—") + (o.st ? " / " + o.st : ""), g: r.g, st: r.st }); if (o.gr0 == null) { o.gr0 = o.gr || ""; o.st0 = o.st || ""; } }
      o.gr = GRT[r.g]; o.st = r.st;
    });
    return { ch, bad };
  }

  /* ملف المنتسب: «الدرجة الوظيفية» حسب السلم */
  function applyStaff(L) {
    const up = [];
    try {
      (L || []).forEach(o => {
        if (!o.sid) return; const r = scale(o.base); if (!r) return;
        const f = (typeof STF != "undefined" ? STF : []).find(x => x.id == o.sid); if (!f) return;
        let ch = 0;
        if (grNum(f.grade) !== r.g) { f.grade = GRT[r.g]; ch = 1; } /* بس إذا رقم الدرجة تغيّر — ما نغيّر طريقة كتابتها */
        if (f.grOv && dig(f.grOv) !== r.g) { f.grOv = String(r.g); ch = 1; }
        if (f.stOv && dig(f.stOv) !== r.st) { f.stOv = String(r.st); ch = 1; }
        if (ch) { up.push(f); try { P2.stf(f); } catch (e) { console.warn("v284 stf", e); } }
      });
    } catch (e) { console.warn("v284", e); }
    return up;
  }

  /* مقارنة بالشهر السابق: ترفيع (الدرجة) أو علاوة (المرحلة) */
  function diffPrev(m, L) {
    const out = [];
    try {
      const ms = (typeof salMonths == "function" ? salMonths() : []).filter(x => x < m).sort().reverse(), pm = ms[0];
      if (!pm || !SAL[pm]) return { pm: "", out };
      const PL = SAL[pm].L || [];
      L.forEach(o => {
        const p = (o.sid && PL.find(x => x.sid == o.sid)) || PL.find(x => typeof sameName == "function" && sameName(x.n, o.n)); if (!p) return;
        const a = scale(p.base) || { g: grNum(p.gr), st: dig(p.st) }, b = scale(o.base) || { g: grNum(o.gr), st: dig(o.st) };
        if (!a.g || !b.g) return;
        if (a.g !== b.g) out.push({ n: o.n, t: "ترفيع", from: GRT[a.g] + " / " + AR(a.st), to: GRT[b.g] + " / " + AR(b.st), base: salN(o.base) });
        else if (a.st !== b.st) out.push({ n: o.n, t: b.st > a.st ? "علاوة" : "تغيّر المرحلة", from: GRT[a.g] + " / " + AR(a.st), to: GRT[b.g] + " / " + AR(b.st), base: salN(o.base) });
      });
      return { pm, out };
    } catch (e) { return { pm: "", out }; }
  }

  const money = v => AR((+v || 0).toLocaleString("en-US"));
  function report(m, R, D, up) {
    const E = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    const mon = typeof salMon == "function" ? salMon(m) : m, pmon = D.pm && typeof salMon == "function" ? salMon(D.pm) : D.pm;
    let h = `<h3 style="margin:0 0 8px">الدرجة والمرحلة من الراتب الاسمي — ${E(mon)}</h3><p class="sub" style="margin:0 0 10px">حُدّدت الدرجة الوظيفية والمرحلة لكل موظف تلقائياً من الراتب الاسمي حسب سلم رواتب موظفي الدولة، وتحدّثت في ملفاتهم.</p>`;
    if (D.out.length) h += `<p style="margin:8px 0 4px"><b>تغيّر عن ${E(pmon)} (${AR(D.out.length)}):</b></p><div class="tw"><table><tr><th class="l">الاسم</th><th>التغيير</th><th>كانت</th><th>أصبحت</th><th>الراتب الاسمي</th></tr>${D.out.map(x => `<tr><td class="l">${E(x.n)}</td><td><b>${E(x.t)}</b></td><td>${E(x.from)}</td><td><b>${E(x.to)}</b></td><td>${money(x.base)}</td></tr>`).join("")}</table></div>`;
    else if (D.pm) h += `<p style="margin:8px 0">لا يوجد ترفيع أو علاوة جديدة مقارنةً بقائمة ${E(pmon)}.</p>`;
    if (R.ch.length) h += `<p style="margin:10px 0 4px"><b>صُحّحت الدرجة/المرحلة المكتوبة في الملف (${AR(R.ch.length)}):</b></p><div class="tw"><table><tr><th class="l">الاسم</th><th>في الملف</th><th>حسب الراتب</th></tr>${R.ch.map(x => `<tr><td class="l">${E(x.n)}</td><td>${E(AR(x.from))}</td><td><b>${GRT[x.g]} / ${AR(x.st)}</b></td></tr>`).join("")}</table></div>`;
    if (R.bad.length) h += `<p style="margin:10px 0 4px;color:#b45309"><b>راتب لا يطابق سلم الرواتب — بقيت درجته كما هي في الملف (${AR(R.bad.length)}):</b></p><p class="sub" style="margin:0">${R.bad.map(x => E(x.n) + " (" + money(x.base) + ")").join("، ")}</p>`;
    if (R.out && R.out.length) h += `<p style="margin:10px 0 4px"><b>لم يُحفظ راتبهم لأنهم ليسوا في ملاك المدرسة حالياً (${AR(R.out.length)}):</b></p><p class="sub" style="margin:0">${R.out.map(x => E(x.n) + (x.why ? " — " + E(x.why) : "")).join("، ")}</p>`;
    if (R.miss && R.miss.length) h += `<p style="margin:10px 0 4px;color:#b45309"><b>في الملاك وغير موجودين في ملف الراتب بعد (${AR(R.miss.length)}):</b></p><p class="sub" style="margin:0">${R.miss.map(E).join("، ")}</p>`;
    if (up.length) h += `<p class="sub" style="margin:10px 0 0">تحدّث ${AR(up.length)} من ملفات الملاك.</p>`;
    const d = document.createElement("div"); d.id = "sal284";
    d.style.cssText = "position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,.45);display:grid;place-items:center;padding:12px";
    d.innerHTML = `<div style="background:#fff;border-radius:14px;max-width:760px;width:100%;max-height:88vh;overflow:auto;padding:16px;direction:rtl">${h}<div style="text-align:left;margin-top:12px"><button class="btn" onclick="this.closest('#sal284').remove()">تم</button></div></div>`;
    document.body.appendChild(d);
  }

  const hook = () => {
    if (typeof W.salSave != "function" || W.salSave._v284) return !!(W.salSave && W.salSave._v284);
    const _s = W.salSave;
    W.salSave = function () {
      let R = { ch: [], bad: [] }, X = { out: [], miss: [] };
      try { if (typeof SALIMP != "undefined" && SALIMP && SALIMP.L) X = keepStaff(SALIMP); } catch (e) { console.warn("v284 keep", e); }
      try { if (typeof SALIMP != "undefined" && SALIMP && SALIMP.L) R = applyRows(SALIMP.L); } catch (e) { console.warn("v284", e); }
      R.out = X.out; R.miss = X.miss;
      const m0 = (document.getElementById("sal_m") || {}).value || (SALIMP && SALIMP.m);
      const r = _s.apply(this, arguments);
      try {
        const m = m0, D = SAL[m]; if (!D || !D.L) return r;
        let fz = 0; D.L.forEach(o => { if (!o.sid && FZ[o.n]) { o.sid = FZ[o.n]; fz = 1; } }); if (fz && typeof salPut == "function") salPut(m, D);
        const up = applyStaff(D.L), Dp = diffPrev(m, D.L);
        if (R.ch.length || R.bad.length || Dp.out.length || up.length || (R.out && R.out.length) || (R.miss && R.miss.length)) setTimeout(() => report(m, R, Dp, up), 300);
      } catch (e) { console.warn("v284", e); }
      return r;
    };
    W.salSave._v284 = 1; return true;
  };
  if (!hook()) { const t = setInterval(() => { if (hook()) clearInterval(t); }, 500); setTimeout(() => clearInterval(t), 60000); }
})();
