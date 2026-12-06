/* v293 (2026-12-06، صورة المستخدم: «استمارة السادس العلمي» — ٣ صفحات، الثالثة بس رأس الجدول وسطرين من الملاحظات والتواقيع،
   والعنوان مكسور بأسطر قصيرة «الدراسي» و«(» لوحدها):
   1) رأس الورقة: إذا جانبي الرأس فارغين، الوسط ياخذ عرض الصفحة تقريباً (كان ٦٠٪ بس فالعنوان يلتف).
   2) سطور الملاحظات بآخر الجدول (خانات nb) ما تنقسم بين صفحتين وما يتكرر قبلها رأس الجدول — تبقى ويا التواقيع.
   3) إذا الجدول أكثر من صفحة والملاحظات/التواقيع راح تعبر لصفحة زايدة لوحدها، الجدول يتصغّر شوية (لحد ١٥٪)
      حتى تدخل بآخر صفحة. القياس على ورقة وهمية صغيرة (ما ترسم شي). الجدول اللي يدخل بصفحة وحدة ما يتغيّر. */
(function () {
  "use strict";
  if (typeof pSheet != "function" || typeof PDoc != "function" || typeof pTable != "function") return;
  const _ps = pSheet;
  const isNote = r => Array.isArray(r) && r.length > 0 && r.every(c => c && typeof c == "object" && c.nb);
  const lite = D => {
    const t = Object.create(PDoc.prototype);
    Object.assign(t, { wmm: D.wmm, hmm: D.hmm, M: D.M, osc: D.osc, pages: [] });
    t.newPage = function () {
      const c = document.createElement("canvas"); c.width = c.height = 4;
      const x = c.getContext("2d"); x.textBaseline = "middle"; try { x.direction = "rtl"; } catch (e) { }
      this.pages.push(c); this.c = c; this.x = x; this.y = this.M * PXM; this.fresh = 1;
    };
    t.newPage(); return t;
  };
  const sc = (m, k, kd) => { kd = kd || k; return k == 1 && kd == 1 ? m : { ...m, fs: (m.fs || 9) * k, drh: m.drh ? m.drh * kd : m.drh, rh: m.rh ? m.rh * kd : m.rh, pad: Math.min(m.pad ?? 1, .55) * kd }; };
  const wideBrand = m => {
    try {
      const b = m.brand; if (!b || b.keepW) return m;
      const empty = s => !s || (!s.img && !((s.lines || []).some(l => l && String(l.t || "").trim())));
      if (empty(b.right) && empty(b.left) && b.center && (b.w == null || b.w > .05)) return { ...m, brand: { ...b, w: .03, keepW: 1 } };
    } catch (e) { }
    return m;
  };
  const footH = m => { try { const F = footOf(m).filter(t => t != null); if (!F.length) return 0; const n = Math.max(...F.map(t => String(t).split("\n").length)); return 5 * PXM + n * 12 * PTM * PXM * 1.7 + (m.note ? 8 * PXM : 0); } catch (e) { return 0; } };
  /* الجدول: سطور الملاحظات (من __n293) كتلة وحدة بدون تكرار الرأس، وإذا ما تدخل ويا التواقيع تنزل كلها للصفحة الجاية */
  const _pt = pTable;
  pTable = function (D, m, dry) {
    const t = m && m.__n293;
    if (dry || !t || !Array.isArray(m.rows) || t >= m.rows.length) return _pt.call(this, D, m, dry);
    const r = _pt.call(this, D, { ...m, rows: m.rows.slice(0, t) });
    const nm = { ...m, rows: m.rows.slice(t), hr: 0, __n293: 0 };
    if (!D.room(_pt.call(this, D, nm, 1) + (m.__f293 || 0)) && !D.fresh) D.newPage();
    _pt.call(this, D, nm);
    return r;
  };
  pSheet = async function (D, m) {
    try {
      if (!m || typeof m != "object" || !Array.isArray(m.rows) || m.no293) return _ps.call(this, D, m);
      m = wideBrand(m);
      let t = m.rows.length; while (t > (m.hr || 1) && isNote(m.rows[t - 1])) t--;
      const hasN = t < m.rows.length && t > (m.hr || 1);
      if (hasN) m = { ...m, __n293: t, __f293: footH(m) };
      const count = async mm => { const L = lite(D); await _ps(L, mm); return L.pages.length; };
      const full = await count(m);
      if (full <= 1 || full > 8) return _ps.call(this, D, m);
      /* أكثر من صفحة: إذا آخر صفحة بيها شوية سطور أو بس الملاحظات/التواقيع، نحاول نقلّل صفحة */
      let best = m;
      /* أول شي الفراغ داخل السطور، وبعدين الخط شوية (لحد ٨٥٪ — وحد v220 الأدنى للخط يبقى) */
      for (const [k2, kd] of [[1, .85], [1, .7], [1, .55], [1, .42], [.97, .34], [.94, .26], [.91, .2], [.88, .15], [.85, .12]]) { const mm = sc(m, k2, kd); if (await count(mm) < full) { best = mm; break; } }
      return _ps.call(this, D, best);
    } catch (e) { console.warn("v293", e); return _ps.call(this, D, m); }
  };
})();

/* v293b: رقم الصفحة بتذييل الاستمارات (سجل السيطرة، سجل معلومات المدرسة…) چان رقم ثابت «2» من ملف Word
   بكل الصفحات — هسه رقم الصفحة الحقيقي. */
(function () {
  "use strict";
  const AR = n => String(n).replace(/[0-9]/g, d => "٠١٢٣٤٥٦٧٨٩"[d]);
  const fix = B => {
    (B && B.pages || []).forEach((pg, i) => {
      /* العلامة المائية (شعار كبير خلف الصفحة) تتكرر أحياناً بأسفل أول صفحة وتنقطع — تبقى وحدة بس */
      try {
        const bh = [...pg.querySelectorAll(":scope > .da.bh")];
        if (bh.length > 1) { const H = parseFloat(pg.style.height) || 842; bh.filter(e => parseFloat(e.style.top) + parseFloat(e.style.height) > H + 2).forEach(e => { if (pg.querySelectorAll(":scope > .da.bh").length > 1) e.remove(); }); }
      } catch (e) { }
      pg.querySelectorAll(":scope > .dxft").forEach(ft => {
        const t = (ft.textContent || "").replace(/[\s\u200b-\u200f]/g, "");
        if (!/^[0-9٠-٩]{1,3}$/.test(t)) return;
        const w = document.createTreeWalker(ft, NodeFilter.SHOW_TEXT); let n;
        while ((n = w.nextNode())) if (/[0-9٠-٩]/.test(n.nodeValue)) { n.nodeValue = n.nodeValue.replace(/[0-9٠-٩]+/, /[٠-٩]/.test(n.nodeValue) ? AR(i + 1) : String(i + 1)); break; }
      });
    });
  };
  const hook = () => {
    if (typeof fxBuild != "function") return false;
    if (fxBuild._v293) return true;
    const prev = fxBuild;
    fxBuild = async function () { const B = await prev.apply(this, arguments); try { fix(B); } catch (e) { console.warn("v293b", e); } return B; };
    fxBuild._v293 = 1; fxBuild._v240 = prev._v240; return true;
  };
  if (!hook()) { let k = 0; const t = setInterval(() => { if (hook() || ++k > 40) clearInterval(t); }, 500); }
})();

/* v293c: جداول الطباعة من HTML (سجل الغياب وغيره، pHtml): إذا الجدول يعبر بكم سطر لصفحة ثانية (لحد ٣٠٪ زيادة)
   يتصغّر شوية حتى يدخل بنفس الصفحة ويا سطر التوقيع — بدل صفحة ثانية بيها ٣ أسطر. */
(function () {
  "use strict";
  if (typeof pHtml != "function" || typeof pTable != "function") return;
  let IN = 0;
  const _ph = pHtml;
  pHtml = async function () { IN++; try { return await _ph.apply(this, arguments); } finally { IN--; } };
  const _pt = pTable;
  pTable = function (D, m, dry) {
    try {
      if (IN && !dry && m && !m.__v220 && !m.__n293 && Array.isArray(m.rows)) {
        const avail = D.B - D.y - 9 * PXM, need = _pt.call(this, D, m, 1);
        if (need > avail && need <= avail * 1.3) {
          for (const k of [.96, .92, .88, .84, .8, .77]) {
            const mm = { ...m, fs: (m.fs || 9) * k, pad: (m.pad ?? 1) * k * k };
            if (_pt.call(this, D, mm, 1) <= avail) return _pt.call(this, D, mm);
          }
        }
      }
    } catch (e) { console.warn("v293c", e); }
    return _pt.call(this, D, m, dry);
  };
})();
