/* ===== v279 (2026-11-27، طلب المستخدم مع صورتين): «استمارة الفاحصين والمدققين للدراسة الإعدادية» للعام ٢٠٢٦-٢٠٢٧
   القالبان الجديدان طبق الأصل (tpl/f_exs7.html العلمي، tpl/f_exa7.html الأدبي — يبنيهما tools/mk279.py) بدل قالبي ٢٠٢٥-٢٠٢٦ (f_exs/f_exa).
   التعبئة من الجدول الأسبوعي وسجل الملاك:
   - المدرسون = كل من له حصص في الخامس أو السادس بالجدول (حتى المنسّب إلى المدرسة) — ملاحظة النموذج: «يتحمل المدير المسؤولية إذا لم يُدرج أي مدرس مسجل ضمن جدول الحصص».
   - الأدبي: كل مدرسي الخامس والسادس (أعمدة الفرعين). العلمي: كل مدرسي مواد الوزاري بالخامس والسادس العلمي، ومنهم الإسلامية والعربية والإنكليزية (v279f، طلب المستخدم).
   - كل ورقة = نسخة كاملة من النموذج بعدد أسطره (العلمي ١٠، الأدبي ١٢)، والأوراق تزيد حسب العدد.
   - «كم مرة شارك» من استمارة السنة الماضية (PREV). الحقول اليدوية (الرغبة، التوقيع، رأي المدير/الاختصاصي، الملاحظات) فارغة — تُكتب باليد أو بالتعديل قبل الطباعة. */
(function () {
  "use strict";
  const W = window;
  const AR = v => (typeof toAr == "function" ? toAr(String(v == null ? "" : v)) : String(v == null ? "" : v));
  const ORD = [/اسلام|إسلام|قرآن/, /عربي|العربية/, /انكليز|إنكليز|انجليز|إنجليز/, /رياض(?!ة)|رياضيات/, /فيزي/, /كيمي/, /احياء|أحياء|حياة/, /تاريخ/, /جغراف/, /اقتصاد/, /فلسف|اجتماع|نفس/, /حاسوب|حاسبات|حاسب/, /فني/, /رياضة|بدني/];
  const rk = sj => { const s = String(sj || ""); const i = ORD.findIndex(r => r.test(s)); return i < 0 ? 50 : i; };
  const SHARED = /اسلام|إسلام|قرآن|عربي|العربية|انكليز|إنكليز|انجليز|إنجليز/;
  const g56 = si => /الخامس|السادس/.test(FSD.gOf(si));
  /* v279d (طلب المستخدم): مواد الوزاري فقط — العلمي: إسلامية، عربي، إنكليزي، رياضيات، فيزياء، كيمياء، أحياء؛
     الأدبي: إسلامية، عربي، إنكليزي، رياضيات، تاريخ، جغرافية، اقتصاد. الفنية والرياضة والكردية والفلسفة وعلم النفس والحاسوب… ما تنذكر،
     والمدرس اللي ما عنده مادة وزارية بالخامس/السادس ما ينكتب. */
  const MSCI = /اسلام|إسلام|قرآن|عربي|العربية|انكليز|إنكليز|انجليز|إنجليز|رياضيات|فيزي|كيمي|احياء|أحياء/;
  const MLIT = /اسلام|إسلام|قرآن|عربي|العربية|انكليز|إنكليز|انجليز|إنجليز|رياضيات|تاريخ|جغراف|اقتصاد/;
  const sjT = sj => String(sj) + " " + FSD.sjName(sj);
  const isMin = (sj, b) => !/كردي|كوردي|فني|رياضة|رياضية|بدني|حاسوب|حاسب|فلسف|علم النفس|اجتماع|وطنية|سلوك/.test(sjT(sj)) && (/علمي/.test(b) ? MSCI : MLIT).test(sjT(sj));
  const minU = u => u.secs.some(si => g56(si) && isMin(u.sj, FSD.bOf(si)));

  function list(lit) {
    const out = [];
    (typeof T != "undefined" ? T : []).forEach((n, ti) => {
      if (!n) return;
      const us = U.filter(u => u.t == ti && minU(u));
      if (!us.length) return;
      /* v279c (طلب المستخدم): بس المدرسون الموجودون حالياً بسجل الملاك — المنقول/المتقاعد/المستقيل/المتوفى/المفصول وغير الموجود بالملاك ما ينكتب */
      const live = STF.filter(x => x && x.name && sameName(x.name, n));
      const f = live.find(x => !/منقول|نقل|متقاعد|مستقيل|متوفى|مفصول/.test(x.status || ""));
      if (!f) return;
      if (out.some(o => o.f === f || sameName(o.f.name, f.name))) return;
      const sjAll = [...new Set(us.map(u => u.sj))];
      if (!lit) {
        const sci = [...new Set(us.filter(u => u.secs.some(si => g56(si) && /علمي/.test(FSD.bOf(si)) && isMin(u.sj, FSD.bOf(si)))).map(u => u.sj))];
        if (!sci.length) return;
      }
      const ord = Math.min(...sjAll.map(sj => rk(String(sj) + " " + FSD.sjName(sj))));
      out.push({ f, ord, o2: +f.ord || 999 });
    });
    return out.sort((a, b) => a.ord - b.ord || a.o2 - b.o2).map(o => o.f);
  }
  W.ex279List = list;

  const take = (f, g, b) => FSD.subjIn(f, g, b).filter(sj => isMin(sj, b)).map(FSD.sjName).join(" + ");
  const area = f => { const a = String(f.address || "").split(/[–\-،,\/]/).map(x => x.trim()).filter(Boolean); return a[2] || a[1] || a[0] || ""; };
  const isC = f => /عقد/.test(f.type || "");
  const known = f => !!(f.appoint || f.type || f.birth);
  /* عدد سنوات الخدمة (يُكتب العدد): السنوات الكاملة، وأكثر من ستة أشهر تُحسب سنة — مثل الجرد */
  const yrs = f => { const m = String(f.appoint || "").match(/(\d{4})-(\d{1,2})-(\d{1,2})/); if (!m) return ""; const a = new Date(+m[1], +m[2] - 1, +m[3]), n = new Date(); let mo = (n.getFullYear() - a.getFullYear()) * 12 + n.getMonth() - a.getMonth(); if (n.getDate() < a.getDate()) mo--; if (mo < 0) return ""; return AR(Math.floor(mo / 12) + (mo % 12 > 6 ? 1 : 0)); };
  /* «كم مرة شارك بالفحص»: من استمارة ٢٠٢٥‏-‏٢٠٢٦ (طلب المستخدم ٢٧‏/‏١١) — غير الموجود فيها يبقى فارغاً */
  const PREV = { "مخلد ستار عبد الحسين": 0, "سرور مظفر محمد": 0, "سيف احمد صالح": 0, "هديل هادي كاظم": 0, "افين موسى إبراهيم": 0, "سيف محمد إبراهيم": 1,
    "صلاح حميد فرحان": 2, "منتظر ياسين عميد": 0, "احمد عبد الرزاق حسين": 0, "علي صباح جاسم": 1, "نشوان سلام إسماعيل": 0, "مهدي ناجي عباس": 15,
    "محمد محسن مشحوت": 2, "سمير روستم شفيع": 0, "رعد كريم حسن": 0, "سارة عبد الجبار محمد": 0, "زينب احمد جواد": 0, "لمى منعم جاسم": 0,
    "صبا كاظم حسن": 0, "علي غيلان محيسن": 0, "ياسر فهد علوان": 0 };
  const nz = x => String(x || "").replace(/[إأآ]/g, "ا").replace(/ى/g, "ي").replace(/ة/g, "ه").replace(/\s+/g, " ").trim();
  const prev = f => { const n = nz(FSD.n3(f.name)); for (const k in PREV) if (nz(k) == n) return AR(PREV[k]); return ""; };
  const today = () => { const d = new Date(); return AR(d.getDate()) + "‏/‏" + AR(d.getMonth() + 1) + "‏/‏" + AR(d.getFullYear()); };

  function head(host) {
    const dir = "الرصافة الأولى", sch = "إعدادية سيناء للبنين", code = AR("1017"), loc = "النهضة – قرب مركز شرطة باب الشيخ", mob = AR(FSD.prinPhone() || "");
    const V = { dir, sch, code, loc, mob, date: today() };
    host.querySelectorAll("[data-f]").forEach(e => { const k = e.dataset.f; if (k in V) e.textContent = k == "dir" && /محافظة\s*:\s*$/.test(e.parentElement.textContent.replace(e.textContent, "")) ? "بغداد / " + V[k] : V[k]; });
  }

  function fill(host, lit) {
    const L = list(lit), per = lit ? 12 : 10;
    const sec0 = host.querySelector("section.dxs");
    const n = Math.max(1, Math.ceil(L.length / per));
    for (let i = 1; i < n; i++) host.appendChild(sec0.cloneNode(true));
    head(host);
    DXF.tables(host).forEach((t, ti) => {
      const part = L.slice(ti * per, (ti + 1) * per);
      DXF.rows(t, 3, part, (c, f) => {
        const k = known(f);
        DXF.put(c[0], FSD.n3(f.name));
        if (lit) {
          DXF.put(c[1], f.specFull || f.spec || ""); DXF.put(c[2], AR(FSD.yr(f.birth))); DXF.put(c[3], yrs(f));
          DXF.put(c[4], area(f));
          DXF.put(c[5], take(f, "الخامس", "العلمي")); DXF.put(c[6], take(f, "الخامس", "الأدبي")); DXF.put(c[7], take(f, "السادس", "العلمي")); DXF.put(c[8], take(f, "السادس", "الأدبي"));
          DXF.put(c[9], prev(f));
          DXF.put(c[13], k ? (isC(f) ? "عقد" : "دائم") : "");
        } else {
          DXF.put(c[1], f.gender || ""); DXF.put(c[2], f.specFull || f.spec || ""); DXF.put(c[3], AR(FSD.yr(f.birth))); DXF.put(c[4], yrs(f));
          if (k) { DXF.put(c[5], isC(f) ? "" : "✓"); DXF.put(c[6], isC(f) ? "✓" : ""); }
          DXF.put(c[7], area(f));
          DXF.put(c[8], take(f, "الخامس", "العلمي")); DXF.put(c[9], take(f, "السادس", "العلمي"));
          DXF.put(c[10], prev(f));
        }
      }, { exact: false, min: per });
    });
  }

  /* v279g: كل خانة رأس/صندوق بارتفاع وعرض محددين (data-fit): يصغر خطها لحد ما يدخل النص كله — مهما كان خط الجهاز */
  function over(el) {
    const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
    if (!r.width || !r.height) return false;
    const L = r.left + parseFloat(cs.paddingLeft) - .8, Rr = r.right - parseFloat(cs.paddingRight) + .8,
      T = r.top + parseFloat(cs.paddingTop) - .8, Bb = r.bottom - parseFloat(cs.paddingBottom) + .8;
    for (const e of el.querySelectorAll("span,.vtu")) {
      if (!e.textContent.trim()) continue;
      for (const q of e.getClientRects()) if (q.width && (q.left < L || q.right > Rr || q.top < T || q.bottom > Bb)) return true;
    }
    return false;
  }
  function fit7(host) {
    host.querySelectorAll("[data-fit]").forEach(el => {
      for (let j = 0; j < 22 && over(el); j++)
        el.querySelectorAll(".p").forEach(p => { const f = parseFloat(getComputedStyle(p).fontSize); p.style.fontSize = (f * .95) + "px"; });
    });
  }
  async function fillA(host, lit) {
    fill(host, lit);
    if (document.fonts) { try { await document.fonts.ready; } catch (e) { } }
    try { fit7(host); } catch (e) { }
  }

  function reg() {
    if (typeof FXR == "undefined" || typeof DXF == "undefined" || typeof FSD == "undefined") return false;
    FXR.f_exs7 = { t: "استمارة الفاحصين والمدققين — الفرع العلمي", src: "f_exs7g", g: "forms", d: "نموذج ٢٠٢٦‏-‏٢٠٢٧ طبق الأصل — مدرسو مواد الوزاري بالخامس والسادس العلمي", fill: h => fillA(h, 0) };
    FXR.f_exa7 = { t: "استمارة الفاحصين والمدققين — الفرع الأدبي", src: "f_exa7g", g: "forms", d: "نموذج ٢٠٢٦‏-‏٢٠٢٧ طبق الأصل — كل مدرسي الخامس والسادس من الجدول والملاك", fill: h => fillA(h, 1) };
    delete FXR.f_exs; delete FXR.f_exa;
    return true;
  }
  if (!reg()) { let k = 0; const t = setInterval(() => { if (reg() || ++k > 80) clearInterval(t); }, 250); }
})();
