/* ===== v287 (2026-12-02، طلب المستخدم مع ملف Word وصوره): «استمارة المعلومات الخاصة بتنظيم المراكز الامتحانية» 2026-2027
   القالب الجديد طبق الأصل (tpl/f_mrk9.html يبنيه tools/mk287.py) بدل القديم (tpl/f_mrk.html انحذف):
   ١) معلومات المدرسة + ترشيح معاون ومدرس + أعداد طلاب السادس.
   ٢) ملاك المدرسة داخل قوة العمل = المدير والمعاونون والمدرسون فقط (بدون المرشد التربوي وموظفي الخدمة والموظفين: بهاء، عيسى، وسام دهش، علي دهش).
   ٣) خارج قوة العمل = المدرسون المجازون (المرشد ما ينكتب) — إذا ماكو: سطر واحد بالعرض «لا يوجد مدرسين خارج قوى العمل».
   ٤) المنسبون من مدارسكم إلى مدارس أخرى = حالتهم منسب ومو مدرّسين بجدولنا.
   كل نوع: الذكور أولاً ثم الإناث، كل جنس يبدأ بصفحة جديدة وتسلسل جديد، والصفحة تتكرر بنفس القالب حسب العدد.
   العقوبات «لا يوجد»، والحي = اسم المنطقة، والمحلة = رقمها، وحقول اللجنة الفرعية فارغة. */
(function () {
  "use strict";
  const W = window;
  const AR = v => (typeof toAr == "function" ? toAr(String(v == null ? "" : v)) : String(v == null ? "" : v));
  const ROWS = { in: 14, out: 13, mv: 13 };
  const role = f => (f.job || "") + " " + (f.jtitle || "");
  /* المدرسون فقط (مع المدير والمعاونين) — المرشد والخدمة والموظفون ما ينكتبون */
  const isT = f => {
    if (!f || !f.name) return false;
    if (/مرشد/.test(role(f) + " " + (f.titleOv || ""))) return false;
    if (FSD.isSrv(f) || /خدم|حرفي|كاتب|حارس|مساعد\s*مختبر/.test(role(f))) return false;
    if (/^\s*(عيسى|بهاء)\s/.test(f.name) || /^\s*(وسام|علي)\s+دهش/.test(f.name)) return false;
    return FSD.isPrin(f) || FSD.isAsst(f) || /مدرس|مدرّس|محاضر/.test(f.job || "");
  };
  const st = f => String(f.status || "مستمر");
  const gone = f => /منقول|نقل|متقاعد|مستقيل|متوفى|متوفي|مفصول/.test(st(f));
  const isMv = f => /منسب|تنسيب/.test(st(f));
  const isOut = f => !isMv(f) && !gone(f) && /مجاز|إجازة|اجازة/.test(st(f));
  const byOrd = (a, b) => (+a.ord || 999) - (+b.ord || 999);
  const male = f => !/أنثى|انثى/.test(f.gender || "");
  function lists() {
    const L = (typeof STF != "undefined" ? STF : []).filter(isT);
    const inn = L.filter(f => !isMv(f) && !gone(f) && !isOut(f)).sort(byOrd);
    const out = L.filter(isOut).sort(byOrd);
    /* المنسب اللي يدرّس بجدولنا منسب إلينا من مدرسة ثانية — مو من مدرستنا */
    const mv = L.filter(f => isMv(f) && !FSD.units(f).length).sort(byOrd);
    return { in: inn, out, mv };
  }
  W.mrk287 = lists;

  /* الحي والمحلة من العنوان: «بغداد / حي العقاري / محلة 502 / …» أو «بغداد – الرصافة – الأعظمية – م 312 ز 53 …» */
  const SKIP = /^(بغداد|بعداد|العراق)$/;
  const WIDE = /^(الرصافة|الكرخ)$/;
  function addr(f) {
    const a = String(f.address || "");
    const m = a.match(/(?:محلة|محله|م)\s*[:.]?\s*(\d{2,4})/);
    const parts = a.split(/\s*[\/–\-،,]\s*/).map(x => x.trim().replace(/^(قضاء|ناحية)\s+/, "")).filter(Boolean);
    const mi = parts.findIndex(x => /^(محلة|محله)\s*\d|^م\s*\d/.test(x));
    const cand = (mi > 0 ? parts.slice(0, mi) : parts.slice(0, 3)).filter(x => !SKIP.test(x) && /[\u0621-\u064A]/.test(x) && !/^(محلة|محله|م|ز|زقاق|د|دار)\s*\d/.test(x));
    const good = cand.filter(x => !WIDE.test(x));
    let hay = (good.length ? good[good.length - 1] : cand[cand.length - 1]) || "";
    hay = hay.replace(/^(حي|منطقة)\s+/, "").trim();
    return { hay, mah: m ? m[1] : "" };
  }
  const ph = f => FSD.phone(f) || ((String(f.phone || "").match(/0\d{9,10}/) || [""])[0]);
  /* عدد سنوات الخدمة: السنوات الكاملة، وأكثر من ستة أشهر تُحسب سنة (مثل استمارة الفاحصين) */
  const yrs = f => {
    const m = String(f.appoint || "").match(/(\d{4})-(\d{1,2})-(\d{1,2})/); if (!m) return "";
    const a = new Date(+m[1], +m[2] - 1, +m[3]), n = new Date();
    let mo = (n.getFullYear() - a.getFullYear()) * 12 + n.getMonth() - a.getMonth(); if (n.getDate() < a.getDate()) mo--;
    if (mo < 0) return "";
    return String(Math.floor(mo / 12) + (mo % 12 > 6 ? 1 : 0));
  };
  const finalCls = f => FSD.units(f).some(u => u.secs.some(si => /السادس/.test(FSD.gOf(si)))) ? "نعم" : "كلا";
  const note = f => /EMIS/i.test(role(f)) ? "منسق نظام EMIS" : "";
  const SY = n => AR(n) + " " + (n % 100 >= 3 && n % 100 <= 10 ? "سنوات" : "سنة");
  const SCH = () => (typeof SCHOOL != "undefined" && SCHOOL) || {};

  function heads(host) {
    const S = SCH();
    const dbl = String(S.guest || "متوسطة التفاؤل للبنين").replace(/^م\.\s*/, "متوسطة ");
    const prin = FSD.prin && FSD.prin();
    const as = FSD.staff().find(f => /احمد عبد الرزاق احمد جاسم/.test(f.name || "")) || FSD.asst(/شؤون/) || FSD.asst();
    const tch = FSD.staff().find(f => /منتظر ياسين عميد/.test(f.name || ""));
    const V = {
      sch: S.name || "إعدادية سيناء للبنين", hay: S.hay || "", mah: AR(S.mahalla || ""), zq: AR(S.zuqaq || ""), bld: AR(S.bld || ""),
      near: S.near || "", cls: AR(S.classes || ""), big: !S.exam || S.exam == "/" ? "لا يوجد" : AR(S.exam), dbl,
      shift: S.shift || "", gen: S.gender || "بنين",
      addr: [S.hay, S.mahalla ? "م " + AR(S.mahalla) : ""].filter(Boolean).join(" / "),
      /* طلب المستخدم (٢‏/‏١٢): المعاون المرشّح أحمد عبد الرزاق أحمد جاسم، خدمته كمعاون ٤ سنوات، وسبق تكليفه: نعم؛
         المدرس المرشّح منتظر ياسين عميد، خدمته الوظيفية من تاريخ تعيينه، وكُلّف: نعم */
      asn: as ? FSD.n4(as.name) : "احمد عبد الرزاق احمد جاسم", asy: SY(4), asq: "نعم",
      tcn: tch ? FSD.n3(tch.name) : "منتظر ياسين عميد", tcy: tch && yrs(tch) !== "" ? SY(+yrs(tch)) : "", tcq: "نعم",
      mob: AR(FSD.prinPhone() || ""),
    };
    host.querySelectorAll("[data-f]").forEach(e => { const k = e.dataset.f; if (k in V) e.textContent = V[k] ? " " + V[k] + " " : ""; });
    /* أعداد الطلاب: مدرسة بنين — الإناث «/»، والثالث المتوسط ما موجود */
    const cnt = b => FSD.secs("السادس", b).reduce((n, sec) => n + FSD.stu(sec).length, 0) + (typeof ATT136 == "function" ? ATT136().filter(s => nlSec(s.s).b == b).length : 0);
    const put = (k, m, f, t, l) => { [["m", m], ["f", f], ["t", t], ["l", l]].forEach(([x, v]) => { const td = host.querySelector(`td.v-${k}-${x}`); if (td) DXF.put(td, v); }); };
    put("g3", "/", "/", "/", "/");
    const sci = cnt("العلمي"), lit = cnt("الأدبي");
    put("sci", sci ? AR(sci) : "/", "/", sci ? AR(sci) : "/", "/");
    put("lit", lit ? AR(lit) : "/", "/", lit ? AR(lit) : "/", "/");
  }

  function row(c, f, k, kind) {
    const a = addr(f);
    const v = [AR(k + 1), FSD.n4(f.name), "", "", "", "", "", "", AR(FSD.yr(f.birth)), f.specFull || f.spec || "", finalCls(f), AR(yrs(f)), a.hay, AR(a.mah), "لا يوجد", AR(ph(f)), kind == "mv" ? (f.mvSchool || "") : note(f)];
    c.forEach((td, i) => DXF.put(td, v[i] == null ? "" : v[i]));
  }
  function none(t, txt) {
    const tr = t.querySelector("tr.d"); if (!tr) return;
    const c = [...tr.cells];
    c.slice(1).forEach(td => td.remove());
    const td = c[0]; td.colSpan = c.length; td.style.background = ""; td.classList.add("one");
    DXF.put(td, txt);
  }

  function fill(host, o) {
    const secs = [...host.querySelectorAll("section.dxs")];
    const P = {}; secs.forEach(s => P[s.dataset.kind] = s);
    heads(host);
    const L = lists();
    const out = [];
    const add = (kind, list, empty) => {
      const per = ROWS[kind];
      const groups = [list.filter(male), list.filter(f => !male(f))];
      const all = !list.length;
      groups.forEach((g, gi) => {
        if (!g.length && (gi == 1 || !all)) { if (!(kind == "mv" && gi == 1 && list.length)) return; }
        const n = Math.max(1, Math.ceil(g.length / per));
        for (let p = 0; p < n; p++) {
          const s = P[kind].cloneNode(true); s.dataset.g = gi ? "f" : "m";
          const t = s.querySelector("table.t");
          const part = g.slice(p * per, (p + 1) * per);
          if (!part.length) none(t, empty);
          else [...t.querySelectorAll("tr.d")].forEach((tr, i) => { if (part[i]) row([...tr.cells], part[i], p * per + i, kind); });
          out.push(s);
        }
        if (all) groups.length = 1;
      });
    };
    add("in", L.in, "لا يوجد");
    add("out", L.out, "لا يوجد مدرسين خارج قوى العمل");
    add("mv", L.mv, "لا يوجد");
    ["in", "out", "mv"].forEach(k => P[k] && P[k].remove());
    out.forEach(s => host.appendChild(s));
  }

  /* الخط يصغر داخل أي خانة/سطر يطلع نصه برّه (خطوط الأجهزة تختلف) */
  function fit(host) {
    const shrink = el => el.querySelectorAll(".p, .p span").forEach(p => { const f = parseFloat(getComputedStyle(p).fontSize); if (f > 5) p.style.fontSize = (f * .94) + "px"; });
    const over = el => el.scrollWidth > el.clientWidth + 1 || (!el.matches(".l9,.ln2") && el.scrollHeight > el.clientHeight + 1);
    const E = [...host.querySelectorAll(".mk9 .c9, .mk9 .l9, .mk9 .ln2, .m9t tr.d td, .m9i td, .m9n")];
    for (let j = 0; j < 20; j++) { const bad = E.filter(over); if (!bad.length) break; bad.forEach(shrink); }
  }
  async function fillA(host, o) {
    fill(host, o);
    if (document.fonts) { try { await document.fonts.ready; } catch (e) { } }
    try { fit(host); } catch (e) { }
  }

  /* ---- Word: نفس الصفحات المعبّأة (مع تعديلات المستخدم) بملف يُعدَّل ---- */
  const tx = el => { if (!el) return ""; const P = [...el.querySelectorAll(".p")]; return (P.length ? P.map(p => p.textContent.replace(/[\u200b]/g, "").replace(/\s+/g, " ").trim()).filter(Boolean).join("\n") : el.textContent.replace(/\s+/g, " ").trim()); };
  async function docx(o) {
    const R = FXR.f_mrk9, host = dxMount(await dxGet(R.src));
    try {
      try { dxYears(host); } catch (e) { }
      fill(host, o);
      try { fxKeys(host); const D = fxDoc("f_mrk9"); fxApplyOv(host, D.ov && D.ov[fxSig(o)]); } catch (e) { }
      try { host.querySelectorAll(".p,span,td").forEach(e => { if (e.childElementCount == 0 && typeof dt207 == "function") e.textContent = dt207(e.textContent); }); } catch (e) { }
      return [...host.querySelectorAll("section.dxs")].map(sec => {
        const k = sec.dataset.kind, t = sec.querySelector("table.t");
        const abs = [...sec.querySelectorAll(".mk9 > .ab")].map(a => ({ t: tx(a), top: parseFloat(a.style.top) || 0, r: parseFloat(a.style.right) || 0, c: (a.querySelector(".p") || a).style.color || "" }));
        const ww = [...t.querySelectorAll("col")].map(c => parseFloat(c.style.width) || 30), W = ww.length;
        const nb = (v, o2) => Object.assign({ v, cs: W, nb: 1, l: 1 }, o2 || {});
        if (k == "i") {
          const title = abs[0], lines = abs.slice(1).filter(a => a.top < 220), foot = abs.filter(a => a.top > 400);
          const rows = lines.map(a => [nb(a.t, { b: 1, fz: 1.25, red: 0 })]);
          rows.push([nb("", { sep: 0 })]);
          [...t.rows].forEach(tr => rows.push([...tr.cells].map(td => ({ v: tx(td), cs: td.colSpan || 1, l: td.colSpan > 1 || td.cellIndex == 0 ? 1 : 0, b: 1 }))));
          return { title: "استمارة المراكز الامتحانية", orient: "landscape", brand: { w: .05, right: { lines: [] }, center: { lines: [{ t: title.t, sz: 16, b: 1, c: "#FF0000" }] }, left: { lines: [] } }, rows, hr: 0, ww, fs: 11, drh: 26, noBig: 1, foot: [foot.filter(a => a.r < 100).map(a => a.t).join("\n"), foot.filter(a => a.r >= 100).map(a => a.t).join("\n")] };
        }
        const title = abs[0];
        const rows = [...sec.querySelectorAll(".ln2")].map(e => [nb([...e.children].map(x => x.textContent.replace(/[\u200b]/g, "").replace(/\s+/g, " ").trim()).join("        "), { b: 1 })]);
        const G = DXF.grid(t);
        [...t.rows].forEach((tr, ri) => rows.push([...tr.cells].map(td => ({ v: tx(td), cs: td.colSpan || 1, rs: td.rowSpan || 1, h: ri < 2 ? 1 : 0, bg: ri < 2 ? "#D6E3BC" : "", l: ri >= 2 && td.cellIndex == 1 && td.colSpan == 1 ? 1 : 0, b: 1 }))));
        const n = sec.querySelector(".m9n"), NP = n ? [...n.querySelectorAll(":scope > .p")] : [];
        const foot = NP.length ? [...NP[NP.length - 1].children].map(x => x.textContent.trim()) : ["", ""];
        return { title: "ملاك المدرسة", orient: "landscape", brand: { w: .05, right: { lines: [] }, center: { lines: [{ t: title.t, sz: 16, b: 1 }] }, left: { lines: [] } }, rows, hr: 4, ww, fs: 9, drh: 18, noBig: 1, note: NP.slice(0, -1).map(p => p.textContent.replace(/\s+/g, " ").trim()).join("\n"), foot };
      });
    } finally { host.remove(); }
  }

  function reg() {
    if (typeof FXR == "undefined" || typeof DXF == "undefined" || typeof FSD == "undefined") return false;
    delete FXR.f_mrk;
    FXR.f_mrk9 = {
      t: "استمارة المعلومات الخاصة بتنظيم المراكز الامتحانية", src: "f_mrk9", g: "forms",
      d: "نموذج ٢٠٢٦‏-‏٢٠٢٧ طبق الأصل — معلومات المدرسة، الملاك داخل وخارج قوة العمل، والمنسبون (الذكور ثم الإناث)",
      fill: (h, o) => fillA(h, o), docx: o => docx(o),
    };
    return true;
  }
  if (!reg()) { let k = 0; const t = setInterval(() => { if (reg() || ++k > 80) clearInterval(t); }, 250); }
})();
