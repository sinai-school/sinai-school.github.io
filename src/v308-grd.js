/* v308 (طلب المستخدم، 2026-12-20):
   (١) «سجل درجات المدرسين» — صفحة المعلومات (الغلاف): الشعار المائي أخف، العنوان بسطر واحد، وجدول المعلومات
       منسّق (عناوين مظللة، خط موحّد، القيم بالوسط وتصغر وحدها إذا طالت، «الشعبة/الشعب» و«المادة/المواد» حسب العدد).
   (٢) الطباعة/PDF بالآيفون (WebKit): شعار المدرسة والشعار المائي كانا يختفيان من الصفحة الأولى لأن WebKit
       لا يرسم صور الشعار داخل foreignObject دائماً — نرسمهما مباشرة على اللوحة بعد التحويل (multiply = خلف الكتابة).
   (٣) Word لسجل درجات المدرسين: الغلاف + ورقة لكل شعبة بنفس الأعمدة.
   (٤) السجل الوسطي: طباعة صف كامل (الرابع/الخامس/السادس) — كل الشعب والفروع، وترقيم «ت» واحد متصل لكل صف. */
(function () {
  const W = window, D = document;
  const on = f => { try { return f(); } catch (e) { console.warn("v308", e); } };
  const E = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const AR = s => String(s == null ? "" : s).replace(/\d/g, d => "٠١٢٣٤٥٦٧٨٩"[d]);
  const FN = "'Noto Naskh Arabic','Simplified Arabic','Traditional Arabic','Times New Roman',serif";
  const WMOP = ".1";
  const UA = navigator.userAgent;
  const WK = /iPad|iPhone|iPod/.test(UA) || (navigator.platform == "MacIntel" && navigator.maxTouchPoints > 1) || (/AppleWebKit/.test(UA) && !/Chrome|Chromium|CriOS|Edg|Android|OPR/.test(UA));

  /* ---------- بيانات المدرس للسجل ---------- */
  const tInfo = o => {
    const ti = +((o || {}).t || 0), sets = grd70Sets(ti, (o || {}).sj);
    const tname = (typeof TOWN != "undefined" && TOWN) ? FSD.n3((FSD.staffOfT(ti) || {}).name || T[ti] || "") : FSD.n3(((SNAP.tch || [])[ti] || {}).n || "");
    const gs = [...new Set(sets.map(x => { const z = nlSec(x[0]); return (z.g + " " + z.b).trim(); }))];
    const secs = gs.map(g => [g, [...new Set(sets.filter(x => { const z = nlSec(x[0]); return (z.g + " " + z.b).trim() == g; }).map(x => nlSec(x[0]).l))]]);
    const nSec = secs.reduce((a, x) => a + x[1].length, 0);
    const secTxt = gs.length <= 1 ? (secs[0] ? secs[0][1].join("، ") : "") : secs.map(([g, L]) => g + ": " + L.join("، ")).join(" — ");
    const sjs = [...new Set(sets.map(x => x[1]))];
    return {
      ti, sets, tname,
      rows: [
        ["الصف:", gs.join("، ")],
        [nSec == 1 ? "الشعبة:" : "الشعب:", secTxt],
        ["مدرس المادة:", tname],
        [sjs.length > 1 ? "المواد:" : "المادة:", sjs.map(s => FSD.sjName(s)).join("، ")],
      ],
    };
  };

  /* ---------- (١) تنسيق الغلاف ---------- */
  function cover(host, o) {
    const sec = host.querySelector("section.dxs"); if (!sec) return;
    const I = tInfo(o);
    /* الشعار المائي أخف */
    sec.querySelectorAll("img[data-logo].p35").forEach(i => { i.style.opacity = WMOP; });
    /* العنوان: سطر واحد، عريض، وتحته خط ذهبي رفيع */
    const tp = [...sec.querySelectorAll(".dxb > .p")].find(p => /^\s*سجل درجات المدرسين\s*$/.test(p.textContent.replace(/\u200b/g, "")));
    if (tp) {
      tp.style.cssText = "text-align:center;line-height:1.25;margin:0 0 6pt;font-size:46pt";
      tp.innerHTML = `<span style="display:inline-block;white-space:nowrap;font-family:${FN};font-size:46pt;font-weight:700;color:#000;padding:0 14pt 8pt;border-bottom:2.4pt solid #A8843A">سجل درجات المدرسين</span>`;
    }
    /* جدول المعلومات */
    const t0 = DXF.tables(host)[0]; if (!t0) return;
    t0.style.cssText = "border-collapse:collapse;table-layout:fixed;width:470pt;margin:0 auto";
    const cols = t0.querySelectorAll("col"); if (cols[0]) cols[0].style.width = "150pt"; if (cols[1]) cols[1].style.width = "320pt";
    [...t0.rows].forEach((tr, r) => {
      const row = I.rows[r]; if (!row || tr.cells.length < 2) return;
      tr.style.height = "46pt";
      const [lab, val] = row, c0 = tr.cells[0], c1 = tr.cells[1];
      c0.style.cssText = "border:1.2pt solid #222;vertical-align:middle;padding:3pt 12pt;background:#EEF2EF";
      c1.style.cssText = "border:1.2pt solid #222;vertical-align:middle;padding:3pt 10pt;background:rgba(255,255,255,.9)";
      c0.innerHTML = `<div class="p" dir="rtl" style="text-align:right;line-height:1.3;font-family:${FN};font-size:19pt;font-weight:700;color:#1b3b2a">${E(lab)}</div>`;
      const n = String(val || "").length, fs = Math.max(12, Math.min(22, Math.floor(560 / Math.max(1, n))));
      c1.innerHTML = `<div class="p" dir="rtl" style="text-align:center;line-height:1.3;font-family:${FN};font-size:${fs}pt;font-weight:700;color:#000">${E(val) || "\u200b"}</div>`;
    });
  }
  on(() => {
    const R = FXR.r_grd; if (!R || R.__v308) return; R.__v308 = 1;
    const _f = R.fill;
    R.fill = function (host, o) { const r = _f.apply(this, arguments); on(() => cover(host, o)); return r; };
    R.docx = o => docx(o);
  });
  /* الشعار المائي بصفحات الشعب (rg90) بنفس الخفة */
  on(() => {
    const _fb = fxBuild;
    fxBuild = async function (id) {
      const B = await _fb.apply(this, arguments);
      if (id == "r_grd") on(() => {
        B.out.querySelectorAll(".rg90 img.wm").forEach(i => { i.style.opacity = WMOP; });
        /* v308c: خط آخر الجدول كان يختفي بالشاشة (Edge مع التصغير) — خط سفلي أوضح لآخر صف وللجدول */
        B.out.querySelectorAll(".rg90 table").forEach(t => {
          t.style.borderBottom = "1.3pt solid #000";
          const tr = t.rows[t.rows.length - 1]; if (tr) [...tr.cells].forEach(c => { c.style.borderBottom = "1.3pt solid #000"; });
        });
      });
      return B;
    };
  });

  /* ---------- (١ب) v308b: الاستمارة المعروضة تنبني من جديد إذا تغيّرت البيانات ----------
     السبب (صورة المستخدم: «سجل درجات المدرسين» بدون طلاب): الاستمارة المعروضة محفوظة بالذاكرة (FXB) بمفتاح
     الاستمارة + اختياراتها فقط — إذا انفتحت قبل ما توصل أسماء الطلاب/الملاك/الجدول للجهاز تبقى فارغة للجلسة كلها. */
  const fp308 = () => {
    let s = "";
    on(() => { s += STA().length + "|" + STA().map(x => x.s).join("").length; });
    on(() => { s += "|" + (typeof STF != "undefined" && STF ? STF.length : 0); });
    on(() => { s += "|" + (typeof TT != "undefined" && TT ? (TT.sig || "") + ":" + ((TT.g || []).length) : ""); });
    on(() => { s += "|" + (typeof SN != "undefined" ? SN.length : 0); });
    return s;
  };
  W.fp308 = fp308;
  on(() => {
    const _s = fxShow;
    fxShow = async function () {
      const fp = fp308();
      if (typeof FXB != "undefined" && FXB && FXB.fp != null && FXB.fp != fp) { FXB = null; FXP = null; }
      const r = await _s.apply(this, arguments);
      if (typeof FXB != "undefined" && FXB && FXB.fp == null) FXB.fp = fp;
      return r;
    };
    /* إذا وصلت البيانات والاستمارة مفتوحة: إعادة رسم مرة وحدة */
    setInterval(() => on(() => {
      if (typeof cur == "undefined" || cur != "fx" || !FXB || FXB.fp == null || D.hidden) return;
      const a = D.activeElement; if (a && (a.isContentEditable || /INPUT|TEXTAREA|SELECT/.test(a.tagName))) return;
      if (FXB.fp != fp308()) fxShow();
    }), 3000);
  });

  /* ---------- (٢) WebKit: الشعارات ترسم مباشرة على اللوحة ---------- */
  const loadImg = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  on(() => {
    const _r = dxRaster;
    dxRaster = async function (pg, css, scale) {
      if (!(WK || W.__lg308)) return _r.apply(this, arguments);
      let ims = [];
      on(() => {
        ims = [...pg.querySelectorAll("img[data-logo], img.wm")].filter(i => {
          if (!i.getAttribute("src") || !i.offsetWidth || !i.offsetHeight) return false;
          const cs = getComputedStyle(i); return cs.visibility != "hidden" && cs.display != "none";
        });
      });
      if (!ims.length) return _r.apply(this, arguments);
      const pr = pg.getBoundingClientRect(), k = (pr.width / pg.offsetWidth) || 1;
      const info = ims.map(i => {
        const r = i.getBoundingClientRect(); let op = 1;
        for (let e = i; e && e !== pg.parentElement; e = e.parentElement) { const v = parseFloat(getComputedStyle(e).opacity); if (!isNaN(v)) op *= v; }
        return { i, x: (r.left - pr.left) / k, y: (r.top - pr.top) / k, w: r.width / k, h: r.height / k, op, v: i.style.visibility };
      });
      info.forEach(o => { o.i.style.visibility = "hidden"; });
      let R;
      try { R = await _r.apply(this, arguments); } finally { info.forEach(o => { o.i.style.visibility = o.v; }); }
      try {
        const u = URL.createObjectURL(new Blob([R.jpg], { type: "image/jpeg" }));
        const bg = await loadImg(u); URL.revokeObjectURL(u);
        const cv = D.createElement("canvas"); cv.width = R.w; cv.height = R.h;
        const x = cv.getContext("2d"), s = R.w / pg.offsetWidth;
        x.drawImage(bg, 0, 0, R.w, R.h);
        x.globalCompositeOperation = "multiply";
        for (const o of info) {
          let im = o.i; if (!im.naturalWidth) { try { im = await loadImg(o.i.getAttribute("src")); } catch (e) { continue; } }
          const nw = im.naturalWidth, nh = im.naturalHeight; if (!nw || !nh || o.op <= 0) continue;
          const sc = Math.min(o.w / nw, o.h / nh), dw = nw * sc, dh = nh * sc;
          x.globalAlpha = Math.min(1, o.op);
          x.drawImage(im, (o.x + (o.w - dw) / 2) * s, (o.y + (o.h - dh) / 2) * s, dw * s, dh * s);
        }
        x.globalAlpha = 1; x.globalCompositeOperation = "source-over";
        const b = await new Promise((ok, no) => cv.toBlob(z => z ? ok(z) : no("taint"), "image/jpeg", .9));
        return { jpg: new Uint8Array(await b.arrayBuffer()), w: R.w, h: R.h };
      } catch (e) { console.warn("v308 logo", e); return R; }
    };
  });

  /* ---------- (٣) Word ---------- */
  const toPng = async (src, max) => {
    if (!src) return "";
    try {
      const i = await loadImg(src), sc = Math.min(1, (max || 360) / Math.max(i.naturalWidth, i.naturalHeight));
      const c = D.createElement("canvas"); c.width = Math.round(i.naturalWidth * sc); c.height = Math.round(i.naturalHeight * sc);
      c.getContext("2d").drawImage(i, 0, 0, c.width, c.height); return c.toDataURL("image/png");
    } catch (e) { return ""; }
  };
  async function docx(o) {
    try { await W.IMG201_READY; } catch (e) { }
    const I = tInfo(o);
    if (!I.sets.length) throw new Error("nosets");
    let emb = "";
    try { const h = dxMount(await dxGet("r_grd")); const im = h.querySelector('img[data-img="i1"]'); emb = im ? await toPng(im.getAttribute("src")) : ""; h.remove(); } catch (e) { }
    const logo = await toPng(LOGO_S);
    const yr = AR(String(typeof prYear == "function" ? prYear() : (typeof YR != "undefined" ? YR : "")).replace(/[\u200e\u200f]/g, "").replace(/\s*[–\-]\s*/, " - "));
    const sheets = [];
    sheets.push({
      title: "سجل درجات المدرسين", sheet: "المعلومات", orient: "portrait", paper: "A4", fs: 20, hr: 0, drh: 38,
      rows: I.rows.map(([l, v]) => [{ v: l, b: 1, bg: "#EEF2EF", l: 1 }, { v: v || "", b: 1 }]),
      ww: [1, 2.15], xw: [20, 44],
      brand: {
        w: .24, keepW: 1,
        right: emb ? { img: emb, h: 27 } : { lines: [] },
        center: { lines: [{ t: "جمهورية العراق", sz: 13, b: 1 }, { t: "وزارة التربية", sz: 13, b: 1 }, { t: "المديرية العامة لتربية بغداد الرصافة الأولى", sz: 11, b: 1 }, { t: "إعدادية سيناء للبنين", sz: 11, b: 1 }] },
        left: logo ? { img: logo, h: 27 } : { lines: [] },
      },
      info: { big: "سجل درجات المدرسين", c: "#000", lines: [] },
      foot: [" "],
    });
    const H = ["معدل النصف الأول", "نصف السنة", "معدل النصف الثاني", "درجة السعي السنوي", "درجة امتحان آخر السنة"];
    I.sets.forEach(set => {
      const [sec, sj, L] = set, z = nlSec(sec);
      const rows = [
        [{ v: "ت", h: 1, rs: 2 }, { v: "اسم الطالب", h: 1, rs: 2 }, ...H.map(v => ({ v, h: 1, rs: 2 })), { v: "الدرجة النهائية", h: 1, cs: 2 }, { v: "الملاحظات", h: 1, rs: 2 }],
        [{ v: "رقماً", h: 1 }, { v: "كتابة", h: 1 }],
      ];
      (L.length ? L : [{ n: "" }]).forEach((s, k) => {
        let v = ["", "", "", "", "", "", ""];
        on(() => { if (s.id && typeof gv == "function") { const g = gv(s.id, sj), x = calc(g); v = [g.a, g.m, g.b, x.y, g.e, x.f].map(y => nv(y) ? y : ""); v.push(nv(x.eff) ? numWords(x.eff) : ""); } });
        const ent = !!(s.ent || (typeof isInt == "function" && s.id && isInt(s)));
        const num = y => y === "" ? "" : { v: AR(y), red: !isNaN(+y) && +y < 50 };
        rows.push([s.n ? AR(k + 1) : "", { v: s.n || "", l: 1, red: ent }, ...v.slice(0, 6).map(num), v[6] || "", ent ? { v: "انتساب", red: 1 } : ""]);
      });
      sheets.push({
        title: "سجل درجات المدرسين في المدارس المتوسطة والثانوية", sheet: (sec + " " + FSD.sjName(sj)).slice(0, 28),
        orient: "portrait", paper: "A4", fs: L.length > 34 ? 10 : 12, hr: 2, drh: Math.max(16, Math.min(28, Math.floor(600 / Math.max(L.length, 1)))),
        rows, ww: [3.4, 14.2, 4.3, 4.3, 4.3, 4.3, 4.3, 3.6, 5, 6.4], xw: [5, 30, 9, 9, 9, 9, 9, 8, 12, 14],
        brand: { w: .04, keepW: 1, right: { lines: [] }, left: { lines: [] }, center: { lines: [{ t: "سجل درجات المدرسين في المدارس المتوسطة والثانوية", sz: 14, b: 1 }, { t: "إعدادية سيناء للبنين     الصف: (" + (z.g + " " + z.b).trim() + ")     الشعبة: ( " + z.l + " )     الموضوع: " + FSD.sjName(sj) + "     العام الدراسي " + yr, sz: 11, b: 1 }] } },
        foot: ["اسم المدرس: " + I.tname, "المدير"],
      });
    });
    return sheets;
  }

  /* ---------- (٤) السجل الوسطي: صف كامل بترقيم واحد ---------- */
  const grOf = n => String(n || "").split(" ")[0];
  const gradeStu = gr => {
    const out = [];
    on(() => { const L = STA(); SN.filter(n => grOf(n) == gr).forEach(sec => L.filter(s => s.s == sec).forEach(s => out.push(s))); });
    return out;
  };
  W.ws308 = (gr, fmt) => {
    const L = gradeStu(gr);
    if (!L.length) return toast("لا يوجد طلاب في هذا الصف");
    if (L.length > 60 && fmt != "docx") toast("جارٍ تجهيز " + AR(L.length) + " صفحة — قد يستغرق ذلك دقيقة…");
    const keep = CURX;
    CURX = { name: "السجل الوسطي — الصف " + gr + " الإعدادي", sheets: () => L.map((s, i) => mWasat(s, i + 1, WS_F)) };
    try { doExp(fmt); } finally { CURX = keep; }
  };
  /* ---------- (٥) v310: فهرست السجل الوسطي — نفس قائمة وترقيم ws308 حرفياً (gradeStu) ---------- */
  const FH310 = 36;
  W.fh310S = gr => {
    const L = gradeStu(gr), n = Math.ceil(L.length / FH310), out = [];
    const yr = AR(String(YR).replace(/\s*-\s*/, " – "));
    for (let p = 0; p < n; p++) {
      const rows = [["التسلسل في السجل", "اسم الطالب", "الصف", "الشعبة"].map(v => ({ v, h: 1 }))];
      L.slice(p * FH310, (p + 1) * FH310).forEach((s, k) => {
        const w = String(s.s || "").trim().split(/\s+/), sh = w.length > 1 ? w.pop() : "";
        const ent = !!(s.ent || (typeof isInt == "function" && isInt(s)));
        rows.push([{ v: AR(p * FH310 + k + 1), b: 1 }, { v: s.n, l: 1, b: 1, red: ent }, w.join(" "), sh]);
      });
      out.push({
        title: "فهرست السجل الوسطي", sheet: "فهرست " + gr + " " + (p + 1), orient: "portrait", paper: "A4",
        fs: 12, hr: 1, drh: 17, rows, ww: [2.6, 9, 3.6, 1.8], xw: [12, 42, 18, 10],
        brand: { w: .2, keepW: 1, right: { img: LOGO_S, h: 18 }, center: { lines: [{ t: "إعدادية سيناء للبنين", sz: 13, b: 1 }, { t: "فهرست السجل الوسطي — الصف " + gr + " الإعدادي", sz: 15, b: 1 }, { t: "العام الدراسي (" + yr + ")", sz: 12, b: 1 }] }, left: { lines: [{ t: "صفحة " + AR(p + 1) + " من " + AR(n), sz: 11, b: 1 }] } },
        foot: [],
      });
    }
    return out;
  };
  W.fh310 = (gr, fmt) => {
    if (!gradeStu(gr).length) return toast("لا يوجد طلاب في هذا الصف");
    const keep = CURX;
    CURX = { name: "فهرست السجل الوسطي — الصف " + gr + " الإعدادي", sheets: () => W.fh310S(gr) };
    try { doExp(fmt); } finally { CURX = keep; }
  };
  on(() => {
    if (typeof V == "undefined" || typeof V.sw != "function" || V.sw.__v308) return;
    const _v = V.sw;
    V.sw = function () {
      let h = _v.apply(this, arguments);
      on(() => {
        const G = [...new Set(SN.map(grOf))].filter(Boolean);
        if (!G.length) return;
        const box = `<div class="box" id="ws308"><h3 style="margin:0 0 4px">${ic("print")} طباعة صف كامل</h3><p class="sub" style="margin:0 0 8px">كل شعب الصف وفروعه بملف واحد، والتسلسل «ت» متصل لكل صف (يبدأ من ١ لكل صف)، بترتيب الشعب ثم ترتيب الطلاب في كل شعبة.</p>${G.map(g => { const n = gradeStu(g).length; return `<div class="tools" style="align-items:center"><b style="min-width:130px">الصف ${E(g)} الإعدادي</b><span class="sub">${AR(n)} ${n >= 3 && n <= 10 ? "طلاب" : "طالباً"}</span>${n ? [["pdf", "PDF", "doc"], ["html", "طباعة", "print"], ["docx", "Word", "doc"]].map(([f, t, i]) => `<button class="btn ghost sm" onclick="ws308('${E(g)}','${f}')">${ic(i)} ${t}</button>`).join("") : ""}</div>`; }).join("")}</div>`;
        const fh = `<div class="box" id="fh310"><h3 style="margin:0 0 4px">${ic("doc")} فهرست السجل الوسطي</h3><p class="sub" style="margin:0 0 8px">التسلسل واسم الطالب وصفه وشعبته، بنفس ترتيب وتسلسل «طباعة صف كامل». اطبعه مع السجل في الوقت نفسه: إضافة طالب أو نقله بعد الطباعة تغيّر التسلسل.</p>${G.map(g => { const n = gradeStu(g).length; return `<div class="tools" style="align-items:center"><b style="min-width:130px">الصف ${E(g)} الإعدادي</b><span class="sub">${AR(n)} ${n >= 3 && n <= 10 ? "طلاب" : "طالباً"}</span>${n ? [["pdf", "PDF", "doc"], ["html", "طباعة", "print"], ["docx", "Word", "doc"]].map(([f, t, i]) => `<button class="btn ghost sm" onclick="fh310('${E(g)}','${f}')">${ic(i)} ${t}</button>`).join("") : ""}</div>`; }).join("")}</div>`;
        const k = h.indexOf('<p class="muted">التصدير أدناه');
        h = k > 0 ? h.slice(0, k) + box + fh + h.slice(k) : h + box + fh;
      });
      return h;
    };
    V.sw.__v308 = 1;
  });
})();
