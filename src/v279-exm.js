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

  /* v281f (طلب المستخدم): «أختار أسماء معيّنة فقط تطلع» — o.sel = معرّفات المدرسين المختارين (فارغ = الكل)، بنفس ترتيب الاستمارة */
  const fid = f => String(f.id || FSD.n3(f.name));
  const pickL = (lit, o) => { const L = list(lit), S = String((o && o.sel) || "").split(",").filter(Boolean); return S.length ? L.filter(f => S.includes(fid(f))) : L; };
  /* v281f: التعديل اليدوي على سطر مدرس (مثل «الاختصاص الدقيق») كان ينحفظ بمكان الخانة (t0.3.2) — فلما تختار أسماء معيّنة
     أو يتغيّر الترتيب يروح لمدرس ثاني («يطلع مخربط»). هسه ينتقل لصاحبه: tv[معرّف المدرس][رقم العمود]، ويطلع وياه بأي اختيار. */
  function mig(lit, o) {
    const id = lit ? "f_exa7" : "f_exs7", D = fxDoc(id), sig = fxSig(o), ov = D.ov || {}, m = ov[sig], tv = { ...(D.tv || {}) };
    if (!m) return tv;
    const per = lit ? 12 : 10, L = pickL(lit, o), m2 = { ...m }; let ch = 0;
    for (const k in m) {
      const r = k.match(/^t(\d+)\.(\d+)\.(\d+)$/); if (!r || +r[2] < 3) continue;
      const f = L[+r[1] * per + (+r[2] - 3)]; if (!f) continue;
      tv[fid(f)] = { ...(tv[fid(f)] || {}), [r[3]]: m[k] }; delete m2[k]; ch = 1;
    }
    if (ch) { const ov2 = { ...ov }; if (Object.keys(m2).length) ov2[sig] = m2; else delete ov2[sig]; try { fxSave(id, { ov: ov2, tv }); } catch (e) { } }
    return tv;
  }
  function fill(host, lit, o) {
    const L = pickL(lit, o), per = lit ? 12 : 10, TV = mig(lit, o);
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
        const tv = TV[fid(f)]; if (tv) for (const C in tv) if (c[+C]) c[+C].innerHTML = tv[C];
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
    /* v281f: سطر المدرس يبقى بارتفاعه الأصلي — النص الطويل (اختصاص/مواد) يصغر خطه بدل ما يكبّر السطر
       (السطر الأطول چان يدفع «اسم وتوقيع مدير المدرسة» لصفحة ثانية فتطلع الاستمارة مخربطة) */
    const TR = [...host.querySelectorAll("table.t tr.d[data-h]")];
    const base = Math.min(...TR.map(tr => tr.getBoundingClientRect().height).filter(h => h > 0));
    if (isFinite(base)) TR.forEach(tr => {
      const want = base + .6; /* ارتفاع السطر العادي (سطر واحد) */
      for (let j = 0; j < 24 && tr.getBoundingClientRect().height > want; j++) {
        const ch = td => [...td.querySelectorAll(".p")].reduce((t, p) => t + p.getBoundingClientRect().height, 0);
        const big = [...tr.cells].filter(td => td.textContent.replace(/[\u200b\s]/g, "")).sort((a, b) => ch(b) - ch(a))[0];
        if (!big) break;
        big.querySelectorAll(".p, .p span").forEach(p => { const f = parseFloat(getComputedStyle(p).fontSize); if (f > 5.5) p.style.fontSize = (f * .92) + "px"; });
      }
    });
  }
  async function fillA(host, lit, o) {
    fill(host, lit, o);
    if (document.fonts) { try { await document.fonts.ready; } catch (e) { } }
    try { fit7(host); } catch (e) { }
  }

  /* ---- اختيار المدرسين ---- */
  const esc7 = t => String(t == null ? "" : t).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const selN = (lit, o) => { const S = String((o && o.sel) || "").split(",").filter(Boolean); return S.length ? pickL(lit, o).length : 0; };
  const pickBtn = lit => o => {
    const all = list(lit).length, n = selN(lit, o);
    return [{ k: "sel", t: "btn", h: `<button class="btn ${n ? "" : "ghost"}" onclick="ex281Pick(${lit ? 1 : 0})">👥 اختيار المدرسين — ${n ? AR(n) + " من " + AR(all) : "الكل (" + AR(all) + ")"}</button>${n ? ` <button class="btn ghost sm" onclick="ex281All()">إظهار الكل</button>` : ""}` }];
  };
  /* «الكل» = بدون مفتاح sel حتى توقيع الاستمارة يبقى نفسه (التعديلات اليدوية ومكان الختم المحفوظة ما تضيع) */
  W.ex281All = () => { if (FX.o) delete FX.o.sel; FXB = null; FXP = null; render(); };
  W.ex281Pick = lit => {
    const L = list(!!lit), S0 = String((FX.o && FX.o.sel) || "").split(",").filter(Boolean), on = f => !S0.length || S0.includes(fid(f));
    const subj = f => { const g = ["الخامس", "السادس"], b = lit ? ["العلمي", "الأدبي"] : ["العلمي"], o = []; g.forEach(x => b.forEach(y => { const t = take(f, x, y); if (t) o.push(t); })); return [...new Set(o.join(" + ").split(" + "))].join("، "); };
    const old = document.getElementById("ex281"); if (old) old.remove();
    const d = document.createElement("div"); d.id = "ex281";
    d.style.cssText = "position:fixed;inset:0;z-index:99995;background:#0007;display:flex;align-items:center;justify-content:center;padding:12px;direction:rtl";
    d.innerHTML = `<div style="background:#fff;border-radius:14px;max-width:560px;width:100%;max-height:88vh;display:flex;flex-direction:column;box-shadow:0 10px 40px #0005">
      <div style="padding:14px 16px;border-bottom:1px solid #e5e7eb"><b style="font-size:16px">اختيار المدرسين في الاستمارة</b><div class="sub" style="margin-top:4px">اختر الأسماء اللي تريدها تظهر — تُكتب بالترتيب وبدون أسطر فارغة بينها.</div>
      <div style="display:flex;gap:6px;margin-top:8px;flex-wrap:wrap"><button class="btn ghost sm" data-a="all">تحديد الكل</button><button class="btn ghost sm" data-a="none">إلغاء الكل</button><span class="sub" data-c style="align-self:center"></span></div></div>
      <div style="overflow:auto;padding:6px 12px;flex:1">${L.map(f => `<label style="display:flex;gap:10px;align-items:center;padding:9px 6px;border-bottom:1px solid #f1f1f1;cursor:pointer"><input type="checkbox" value="${esc7(fid(f))}" ${on(f) ? "checked" : ""} style="width:20px;height:20px;flex:none"><span style="flex:1"><b>${esc7(FSD.n3(f.name))}</b><br><span class="sub">${esc7(subj(f))}</span></span></label>`).join("")}</div>
      <div style="padding:12px 16px;border-top:1px solid #e5e7eb;display:flex;gap:8px;justify-content:flex-start"><button class="btn" data-a="ok">اعتماد</button><button class="btn ghost" data-a="x">إلغاء</button></div></div>`;
    document.body.appendChild(d);
    const boxes = () => [...d.querySelectorAll("input[type=checkbox]")];
    const cnt = () => { const k = boxes().filter(b => b.checked).length; d.querySelector("[data-c]").textContent = "المختار: " + AR(k) + " من " + AR(L.length); };
    cnt(); d.addEventListener("change", cnt);
    d.addEventListener("click", e => {
      const a = e.target.closest("[data-a]"); if (!a) { if (e.target === d) d.remove(); return; }
      const k = a.dataset.a;
      if (k == "all" || k == "none") { boxes().forEach(b => b.checked = k == "all"); cnt(); return; }
      if (k == "x") return d.remove();
      const ids = boxes().filter(b => b.checked).map(b => b.value);
      if (!ids.length) { toast("اختر مدرساً واحداً على الأقل", "err"); return; }
      d.remove(); if (ids.length == L.length) W.ex281All(); else fxOpt("sel", ids.join(","));
    });
  };
  /* ---- Word: نفس الاستمارة (الرأس والجدول والملاحظات والتواقيع) بملف يُعدَّل ---- */
  const txt = el => { const P = [...el.querySelectorAll(".p")]; const t = (P.length ? P.map(p => p.textContent.replace(/\s+/g, " ").trim()).filter(Boolean).join("\n") : el.textContent.replace(/\s+/g, " ").trim()); return t; };
  async function docx(lit, o) {
    const id = lit ? "f_exa7" : "f_exs7", R = FXR[id];
    const host = dxMount(await dxGet(R.src));
    try {
      try { dxYears(host); } catch (e) { }
      fill(host, lit, o);
      try { fxKeys(host); const D = fxDoc(id); fxApplyOv(host, D.ov && D.ov[fxSig(o)]); } catch (e) { }
      try { host.querySelectorAll(".p,span,td").forEach(e => { if (e.childElementCount == 0 && typeof dt207 == "function") e.textContent = dt207(e.textContent); }); } catch (e) { }
      return [...host.querySelectorAll("section.dxs")].map((sec, si) => {
        const bx = [...sec.querySelectorAll(".ex7h > .bx")], md = sec.querySelector(".ex7h > .md");
        const lines = (el, sz, b) => {
          if (!el) return [];
          const o = [];
          el.querySelectorAll(".p").forEach(p => {
            if (/display\s*:\s*flex/.test(p.getAttribute("style") || "")) [...p.children].forEach(c => { const t = c.textContent.replace(/\s+/g, " ").trim(); if (t) o.push(t); });
            else { const t = p.textContent.replace(/\s+/g, " ").trim(); if (t) o.push(t); }
          });
          return o.map(t => ({ t, sz, b }));
        };
        const t = sec.querySelector("table");
        const ww = [...t.querySelectorAll("col")].map(c => parseFloat(c.style.width) || 30);
        const rows = [...t.rows].map((tr, ri) => [...tr.cells].map((td, ci) => {
          const v = txt(td), h = ri < 3;
          return { v, cs: td.colSpan || 1, rs: td.rowSpan || 1, h: h ? 1 : 0, l: !h && ci == 0 && v ? 1 : 0 };
        }));
        /* بعد الجدول: الصف المرن (التواقيع) ← خانات التذييل، والباقي (الملاحظات/النقاط) ← نص الملاحظات */
        const after = []; for (let e = t.nextElementSibling; e; e = e.nextElementSibling) after.push(e);
        const isRow = e => /display\s*:\s*flex/.test(e.getAttribute("style") || "");
        const fr = after.find(isRow), foot = fr ? [...fr.children].map(e => txt(e)) : [];
        const notes = after.filter(e => e !== fr).map(e => txt(e)).filter(Boolean);
        const note = notes.length ? { t: notes.join("\n") } : null;
        return {
          title: "استمارة الفاحصين والمدققين", orient: "landscape",
          brand: { w: .3, right: { lines: lines(bx[0], 10, 1) }, center: { lines: lines(md, 13, 1) }, left: { lines: lines(bx[1], 10, 1) } },
          rows, hr: 3, ww, fs: 8.5, drh: 20, noBig: 1,
          note: note ? note.t : "",
          foot: foot.length ? foot : ["", ""]
        };
      });
    } finally { host.remove(); }
  }
  W.ex281Docx = docx;
  const nm = (lit, o) => { const n = selN(lit, o); return n ? (typeof cnt228 == "function" ? cnt228(n, "مدرس واحد", "مدرسان", "مدرسين", "مدرساً") : AR(n) + " مدرسين") : "جميع المدرسين"; };

  function reg() {
    if (typeof FXR == "undefined" || typeof DXF == "undefined" || typeof FSD == "undefined") return false;
    FXR.f_exs7 = { t: "استمارة الفاحصين والمدققين — الفرع العلمي", src: "f_exs7g", g: "forms", d: "نموذج ٢٠٢٦‏-‏٢٠٢٧ طبق الأصل — مدرسو مواد الوزاري بالخامس والسادس العلمي", fill: (h, o) => fillA(h, 0, o), opts: pickBtn(0), docx: o => docx(0, o), name: o => nm(0, o) };
    FXR.f_exa7 = { t: "استمارة الفاحصين والمدققين — الفرع الأدبي", src: "f_exa7g", g: "forms", d: "نموذج ٢٠٢٦‏-‏٢٠٢٧ طبق الأصل — كل مدرسي الخامس والسادس من الجدول والملاك", fill: (h, o) => fillA(h, 1, o), opts: pickBtn(1), docx: o => docx(1, o), name: o => nm(1, o) };
    delete FXR.f_exs; delete FXR.f_exa;
    return true;
  }
  if (!reg()) { let k = 0; const t = setInterval(() => { if (reg() || ++k > 80) clearInterval(t); }, 250); }
})();
