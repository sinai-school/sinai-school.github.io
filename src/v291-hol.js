/* ===== v291 (2026-12-05، طلب المستخدم: «بجدول مراقبة الساحة احدد يوم معين بيه عطلة رسمية واكتبها، مثلاً عطلة يوم النصر») =====
   YD.hol = {"YYYY-MM-DD": "اسم العطلة"} — اسمها يُكتب بيوم العطلة والجدول يزحف يوماً (طلب المستخدم). */
(function () {
  const HOL = c => { const h = c && c.hol; if (Array.isArray(h)) { const o = {}; h.forEach(x => { if (x && x.d) o[x.d] = x.t || "عطلة رسمية"; }); return o; } return h && typeof h == "object" ? h : {}; }; /* v300f: القديم (v18) چان قائمة */
  const isoOf = (c, w, d) => isoD(new Date(ydStart(c).getTime() + (w * 7 + d) * dayMs));
  const holOf = (c, w, d) => HOL(c)[isoOf(c, w, d)] || "";
  window.ydHol291 = holOf;
  const dmy = iso => { const [y, m, d] = String(iso).split("-"); return toAr(+d + "‏/‏" + +m + "‏/‏" + y); };
  const DN = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];

  /* التوزيع: الجدول الأساسي (v50) يزحف — يوم العطلة فارغ، ومراقبوه ياخذون اليوم الذي يليه، وكل ما بعده يزحف يوماً
     (مراقبو الخميس ← الأحد من الأسبوع الذي يليه). التعديل اليدوي (ov) على اليوم الظاهر نفسه. */
  const _gen = ydGen;
  ydGen = function (pool, present, upto, c) {
    const H = HOL(c);
    if (!Object.keys(H).length) return _gen(pool, present, upto, c);
    const per = c.per || 2, ov = c.ov || {};
    const B = _gen(pool, present, upto, { ...c, ov: {} }), out = [];
    let h = 0;
    for (let w = 0; w <= upto; w++) {
      const W = [];
      for (let d = 0; d < 5; d++) {
        if (holOf(c, w, d)) { h++; W.push(Array(per).fill('')); continue }
        const k = w * 5 + d - h, src = (B[Math.floor(k / 5)] || [])[k % 5] || [];
        const day = [];
        for (let j = 0; j < per; j++) { const f = ((ov[w] || {})[d] || {})[j]; day.push(f && pool.includes(f) ? f : (src[j] || '')) }
        W.push(day)
      }
      out.push(W)
    }
    return out
  };
  /* الأسابيع المنتهية تنحفظ بالجدول الأساسي (قبل الزحف) حتى الزحف ما ينحسب مرتين */
  ydKeep50 = function () {
    try {
      if (!OWN || !DB || !READY.cfg || !READY.tt || !g.length || typeof RO != 'undefined' && RO) return;
      const c = ydCfg(), now = ydWeekNow(c), Hs = { ...(c.hist || {}) }; let ch = 0;
      const all = _gen(ydPool(), ydPresent, Math.max(0, now - 1), { ...c, ov: {} });
      for (let w = 0; w < now; w++) if (!Hs[w]) { Hs[w] = all[w].map(d => d.slice()); ch = 1 }
      if (ch) { YD.hist = Hs; P.cfg() }
    } catch (e) { }
  };

  /* الطباعة: سطر العطلة بدل المراقبين */
  const _mY = mYard;
  mYard = function (w) {
    const M = _mY(w);
    try {
      const c = ydCfg(), per = c.per || 2;
      for (let d = 0; d < 5; d++) {
        const h = holOf(c, w, d); if (!h || !M.rows[d + 1]) continue;
        const r = M.rows[d + 1]; M.rows[d + 1] = [r[0], r[1], { v: "عطلة رسمية — " + h, cs: per * 2, b: 1, red: 1, bg: "#FCE4E4" }];
      }
    } catch (e) { }
    return M
  };

  /* البوابة تاخذ العطل */
  const _bs = buildSnap;
  buildSnap = function (...a) {
    const S = _bs(...a);
    try { if (S && S.yd) { const H = HOL(YD); S.yd.hol = H; if (Object.keys(H).length) S.ver = hash(S.ver + "|hol|" + JSON.stringify(H)) } } catch (e) { }
    return S
  };

  /* الإضافة والحذف */
  window.ydHolAdd = function () {
    if (guard()) return;
    const f = ($("hol_f") || {}).value, t = ($("hol_t") || {}).value || f, n = (($("hol_n") || {}).value || "").trim().replace(/\s+/g, " ");
    if (!f) return toast("اختر تاريخ العطلة", "err");
    if (!n) return toast("اكتب اسم العطلة، مثلاً: عطلة يوم النصر", "err");
    const a = new Date(f + "T12:00"), b = new Date(t + "T12:00");
    if (b < a) return toast("تاريخ «إلى» قبل تاريخ «من»", "err");
    if ((b - a) / dayMs > 120) return toast("المدة طويلة جداً (أكثر من ٤ أشهر)", "err");
    const H = { ...HOL(YD) }; let k = 0;
    for (let d = new Date(a); d <= b; d = new Date(d.getTime() + dayMs)) if (d.getDay() <= 4) { H[isoD(d)] = n; k++ }
    if (!k) return toast("اليوم المختار جمعة أو سبت — لا توجد مراقبة فيه", "err");
    YD.hol = H; ydSave(); toast("أُضيفت العطلة: " + n + (k > 1 ? " (" + toAr(k) + " أيام دوام)" : ""));
  };
  window.ydHolDel = function (iso) { if (guard()) return; const H = { ...HOL(YD) }; delete H[iso]; YD.hol = H; ydSave() };
  window.ydHolPick = function (iso) {
    const f = $("hol_f"), t = $("hol_t"), n = $("hol_n"); if (!f) return;
    f.value = iso; if (t) t.value = ""; f.closest(".box").scrollIntoView({ behavior: "smooth", block: "center" }); setTimeout(() => n && n.focus(), 350);
  };

  /* شاشة الإدارة */
  const _V = V.yd;
  V.yd = function (...x) {
    let h = _V(...x);
    try {
      const c = ydCfg(), w = YW, W = ydWeek(w), D = ydDates(w), per = c.per || 2, pool = ydPool(), q = s => esc(s).replace(/'/g, "\\'");
      const ov = (d, k) => (((c.ov || {})[w] || {})[d] || {})[k];
      const rows = DAYS.map((dn, d) => {
        const iso = isoD(D[d]), hn = holOf(c, w, d);
        if (hn) return `<tr class="hol291"><td><b>${dn}</b></td><td>${dm(D[d])}</td><td class="l" colspan="${per}"><b>🏖️ عطلة رسمية — ${esc(hn)}</b> <button class="btn ghost sm" onclick="ydHolDel('${iso}')">إلغاء العطلة</button></td></tr>`;
        return `<tr><td><b>${dn}</b><div><button class="btn ghost sm hb291" title="تعيين هذا اليوم عطلة رسمية" onclick="ydHolPick('${iso}')">عطلة؟</button></div></td><td>${dm(D[d])}</td>${W[d].map((n, k) => `<td class="l"><select onchange="ydOv(${w},${d},${k},this.value)" aria-label="المراقب">${ov(d, k) ? "" : `<option value="" selected>${esc(n)} (تلقائي)</option>`}${pool.map(p => `<option value="${esc(p)}" ${ov(d, k) == p ? "selected" : ""}>${esc(p)}</option>`).join("")}${ov(d, k) ? '<option value="">↺ رجوع للتلقائي</option>' : ""}</select>${!n || ydPresent(n, d) ? "" : ' <span class="chip">ليس لديه دروس هذا اليوم</span>'}</td>`).join("")}</tr>`;
      }).join("");
      const tbl = `<div class="tw"><table><tr><th>اليوم</th><th>التاريخ</th>${Array(per).fill(0).map((_, k) => `<th class="l">المراقب ${["الأول", "الثاني", "الثالث", "الرابع"][k]}</th>`).join("")}</tr>${rows}</table></div>`;
      const H = HOL(c), L = Object.keys(H).sort(), td = isoD(new Date(TD + "T12:00"));
      const up = L.filter(k => k >= td), past = L.filter(k => k < td);
      const li = k => `<tr><td>${DN[new Date(k + "T12:00").getDay()]}</td><td>${dmy(k)}</td><td class="l"><b>${esc(H[k])}</b></td><td><button class="btn ghost sm" onclick="ydHolDel('${k}')">حذف</button></td></tr>`;
      const box = `<div class="box" id="hol291"><h3>🏖️ العطل الرسمية</h3><p class="muted" style="margin:0 0 8px">حدّد يوم العطلة واكتب اسمها؛ يُكتب اسمها في الجدول والطباعة وبوابة المدرسين، ويزحف جدول المراقبة إلى اليوم الذي يليه (مراقبو الخميس ينتقلون إلى الأحد من الأسبوع التالي).</p>
   <div class="tools"><label class="sub">التاريخ <input type="date" id="hol_f"></label><label class="sub">إلى (لعطلة أكثر من يوم) <input type="date" id="hol_t"></label><input id="hol_n" list="hol_dl" placeholder="اسم العطلة، مثلاً: عطلة يوم النصر" style="min-width:220px"><datalist id="hol_dl">${[...new Set(Object.values(H))].map(n => `<option value="${esc(n)}">`).join("")}</datalist><button class="btn sm" onclick="ydHolAdd()">${ic("plus")} إضافة العطلة</button></div>
   ${up.length ? `<div class="tw"><table><tr><th>اليوم</th><th>التاريخ</th><th class="l">العطلة</th><th></th></tr>${up.map(li).join("")}</table></div>` : '<p class="muted" style="margin:6px 0 0">لا توجد عطل قادمة مسجّلة.</p>'}
   ${past.length ? `<details style="margin-top:6px"><summary class="sub">العطل السابقة (${toAr(past.length)})</summary><div class="tw"><table>${past.map(li).join("")}</table></div></details>` : ""}</div>`;
      const i = h.indexOf('<div class="tw"><table><tr><th>اليوم</th>');
      const j = i >= 0 ? h.indexOf('</table></div>', i) : -1;
      if (i >= 0 && j > i) h = h.slice(0, i) + tbl + box + h.slice(j + 14);
      else h += box;
      if (!document.getElementById("hol291css")) { const s = document.createElement("style"); s.id = "hol291css"; s.textContent = "tr.hol291 td{background:#FCE4E4;color:#9b1c1c}.hb291{font-size:11px;padding:1px 6px;margin-top:3px;opacity:.75}"; document.head.appendChild(s) }
    } catch (e) { console.warn("v291", e) }
    return h
  };

  /* بوابة المدرس */
  ydPortal = function (t) {
    if (!SNAP || !SNAP.yd || !SNAP.yd.names) return "";
    const c = { ...YD0, ...SNAP.yd }, N = SNAP.yd.names, name = N[t]; if (!name) return "";
    const pool = SNAP.yd.pool || N.filter(n => !(c.excl || []).includes(n)); if (!pool.includes(name)) return "";
    const present = (n, d) => { const ti = N.indexOf(n); if (ti < 0) return true; return SNAP.cells.some(a => [0, 1, 2, 3, 4, 5, 6].some(p => { const x = a[d * 7 + p]; return x && x[1] == ti })) };
    const w0 = ydWeekNow(c), G = ydGen(pool, present, w0 + 1, c), s = ydStart(c), per = c.per || 2, days = SNAP.days || DAYS;
    const wk = w => {
      const W = G[w]; if (!W || !W.flat().includes(name)) return "";
      const D = [0, 1, 2, 3, 4].map(d => new Date(s.getTime() + (w * 7 + d) * dayMs)), mine = W.map((x, d) => x.includes(name) ? days[d] + " " + dm(D[d]) : "").filter(Boolean);
      return `<div class="box ydp"><h3>${ic("users")} مراقبة الساحة — ${w == w0 ? "هذا الأسبوع" : "الأسبوع القادم"}</h3><p style="margin:0 0 8px">مراقبتك يوم: <b>${mine.join("، ")}</b></p>
     <div class="tw"><table><tr><th>اليوم</th><th>التاريخ</th>${Array(per).fill(0).map((_, k) => `<th>المراقب ${["الأول", "الثاني", "الثالث", "الرابع"][k]}</th>`).join("")}</tr>${W.map((x, d) => { const hn = holOf(c, w, d); return hn ? `<tr><td><b>${days[d]}</b></td><td>${dm(D[d])}</td><td class="l" colspan="${per}" style="background:#FCE4E4;color:#9b1c1c"><b>عطلة رسمية — ${esc(hn)}</b></td></tr>` : `<tr class="${x.includes(name) ? "me" : ""}"><td><b>${days[d]}</b></td><td>${dm(D[d])}</td>${x.map(n => `<td class="l">${n == name ? "<b>" + esc(n) + "</b>" : esc(n)}</td>`).join("")}</tr>` }).join("")}</table></div>
     ${(c.tasks || []).length ? `<details><summary class="sub">مهام مراقب الساحة</summary><ol style="margin:6px 0 0;padding-inline-start:20px">${c.tasks.map(x => `<li>${esc(x)}</li>`).join("")}</ol>${c.note ? `<p class="sub" style="color:#b42318">ملاحظة: ${esc(c.note)}</p>` : ""}</details>` : ""}</div>`
    };
    return wk(w0) + wk(w0 + 1)
  };
})();
