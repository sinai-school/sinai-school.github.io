/* v277 (27 Nov 2026، طلب المستخدم): حملة «راجع معلوماتك» + صور المستمسكات
   (١) البوابة (طالب/مدرس): إذا الحملة شغّالة (kv RV277 بالخادم) وصاحب الحساب ما راجع معلوماته وحفظها بعد بدايتها،
       أو ناقصه الصورة الشخصية أو صور المستمسكات (الموحدة وجه/ظهر، بطاقة السكن وجه) ← كل التبويبات تنقفل
       وتظهر صفحة المراجعة فقط: التنبيه + الصور + الاستمارة (معبّأة بمعلوماته الحالية) ← «حفظ المعلومات» يحفظ بملفه
       وينتقل لملف المدرسة تلقائياً (applyAll_). الحساب التجريبي (tst-) مستثنى.
   (٢) صور المستمسكات: قص تلقائي على حدود البطاقة (كشف الحواف + تصحيح المنظور من v238) مع إمكانية سحب الزوايا والتدوير،
       ثم ضغط JPEG حتى ~٣٠٠ ك.ب (١٦٠٠ بكسل) ← a:"card277". تُخزن بقواعد الملفات (مو القاعدة الأساسية).
   (٣) مدير النظام: مربع «مراجعة المعلومات والمستمسكات» بقسم البوابة — من راجع، من عدّل وشنو عدّل، من ناقص، عرض الصور. */
(function () {
  "use strict";
  const W = window, D = document;
  const on = f => { try { return f(); } catch (e) { console.error("v277", e); } };
  const AD = n => String(n == null ? "" : n).replace(/\d/g, d => "٠١٢٣٤٥٦٧٨٩"[d]);
  const E = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const T0 = (m, k) => on(() => toast(m, k));
  const IC = n => on(() => ic(n)) || "";
  const SIDES = [["f", "البطاقة الموحدة — الوجه"], ["b", "البطاقة الموحدة — الظهر"], ["r", "بطاقة السكن — الوجه"]];
  const SL = { f: "الموحدة (الوجه)", b: "الموحدة (الظهر)", r: "بطاقة السكن" };
  const fmt = t => { const d = new Date(t); if (isNaN(d)) return ""; return AD(d.getDate()) + "‏/‏" + AD(d.getMonth() + 1) + "‏/‏" + AD(d.getFullYear()); };

  /* ======================= (١) البوابة ======================= */
  const P0 = () => (typeof PS != "undefined" && PS && PS.b) ? PS : null;
  const rvOn = () => { const ps = P0(); return !!(ps && ps.b.rv277 && ps.key && !/^tst-/.test(ps.key) && ps.stage == "in"); };
  const prof = () => (P0() && P0().b.profile) || {};
  const hasCard = sd => !!String(prof()["c277" + sd] || "").split("|")[0];
  const reviewed = () => { const p = prof(), rv = P0().b.rv277; return !!(p.rv277at && String(p.rv277at) >= String(rv) && p.v3 == "1"); };
  function need() {
    if (!rvOn()) return [];
    const L = [];
    if (!P0().b.photo) L.push(["ph", "الصورة الشخصية"]);
    SIDES.forEach(([sd, l]) => { if (!hasCard(sd)) L.push(["c" + sd, "صورة " + l]); });
    if (!reviewed()) L.push(["rv", "مراجعة المعلومات والضغط على «حفظ المعلومات»"]);
    return L;
  }
  W.rv277need = need;
  const NOTE = k => `راجع معلوماتك الآن وتحقّق منها بكل دقّة، وإذا وُجد أي خطأ فعدّله فوراً ثم اضغط «حفظ المعلومات». يتحمّل ${k == "t" ? "صاحب الحساب" : "الطالب"} المسؤولية الكاملة عن كتابة أي معلومات وهمية أو غير صحيحة، لذا وجب التنبيه.`;
  const PREV = {}; /* id → objectURL */
  const LOADP = {};
  function cardsBox() {
    const cells = SIDES.map(([sd, l]) => {
      const v = String(prof()["c277" + sd] || ""), id = v.split("|")[0], at = v.split("|")[1];
      const src = id && PREV[id];
      if (id && !src && !LOADP[id]) loadOwn(sd, id);
      return `<div class="c277${id ? " ok" : ""}" data-sd="${sd}">
<div class="th">${src ? `<img src="${src}" alt="">` : id ? `<span class="ld">✓</span>` : `<span class="ph">${IC("upload")}</span>`}</div>
<b>${E(l)} <span class="red">*</span></b>
<span class="st">${id ? "✓ مرفوعة" + (at ? " — " + fmt(at) : "") : "لم تُرفع بعد"}</span>
<div class="c277b">${id ? `<span class="c277bl">تغيير الصورة:</span>` : ""}<label class="btn ${id ? "ghost" : ""} sm" onclick="return window.cam283?cam283(event,this):true">📷 تصوير مباشر<input type="file" accept="image/*" capture="environment" hidden onchange="card277Pick(this,'${sd}')"></label><label class="btn ghost sm">🖼️ من الصور<input type="file" accept="image/*" hidden onchange="card277Pick(this,'${sd}')"></label><label class="btn ghost sm">📄 رفع ملف<input type="file" accept="image/*,application/pdf,.pdf,.jpg,.jpeg,.png,.webp,.heic,.heif" hidden onchange="card277Pick(this,'${sd}')"></label></div></div>`;
    }).join("");
    return `<div class="box" id="c277box"><h3>${IC("shield")} صور المستمسكات <b class="red">*</b></h3>
<p class="hint" style="margin:0 0 10px">ضع البطاقة على سطح غامق (طاولة أو قماش)، وصوّرها كاملة وواضحة بدون انعكاس ضوء، ولا تغطِّ أي جزء منها بأصابعك. تُقصّ الصورة تلقائياً على حدود البطاقة، ويمكنك تعديل الزوايا قبل الرفع. هذه الصور لا تظهر إلا لإدارة المدرسة.</p>
<div class="g277">${cells}</div></div>`;
  }
  async function loadOwn(sd, id) {
    LOADP[id] = 1;
    try {
      const ps = P0(); const r = await api({ a: "card277", side: sd, get: 1, kind: ps.kind, key: ps.key, phone: ps.phone });
      if (r && r.ok && r.d) { PREV[id] = r.d; const el = D.querySelector(`.c277[data-sd="${sd}"] .th`); if (el) el.innerHTML = `<img src="${r.d}" alt="">`; }
    } catch (e) { }
  }
  function gate() {
    const ps = P0(), b = ps.b, L = need();
    const done = k => !L.some(x => x[0] == k);
    const items = [["ph", "الصورة الشخصية"], ["cf", "الموحدة — الوجه"], ["cb", "الموحدة — الظهر"], ["cr", "بطاقة السكن — الوجه"], ["rv", "مراجعة المعلومات وحفظها"]];
    let h = `<div class="box rv277h"><div class="prof"><div class="av psav">${b.photo ? `<img src="${b.photo}" alt="">` : E((ps.name || "؟")[0])}</div><div><h2 style="margin:0;font:700 20px/1.35 var(--f-display)">${E(ps.name)}</h2><span class="sub">مراجعة المعلومات وإكمال المستمسكات — إلزامية</span></div></div>
<div class="banner warn">${IC("alert")} <span>${NOTE(ps.kind)}</span></div>
<div class="banner bad277">${IC("shield")} <span><b>ملاحظة:</b> تبويباتك (${ps.kind == "t" ? "الجدول والطلاب والدرجات والتبليغات وغيرها" : "الدرجات والجدول والتبليغات وغيرها"}) مغلقة الآن، وتُفتح تلقائياً فور إكمال كل ما يلي:</span></div>
<ul class="l277">${items.map(([k, l]) => `<li class="${done(k) ? "d" : ""}">${done(k) ? "✓" : "○"} ${E(l)}</li>`).join("")}</ul>
${ps.off ? '<div class="banner warn">الإنترنت ضعيف — أكمل الكتابة، فهي تُحفظ على جهازك حتى يعود الاتصال.</div>' : ""}</div>`;
    on(() => { h += pfPhotoBox(); });
    h += cardsBox();
    on(() => { h += `<div class="box"><h3>${IC("edit")} معلوماتك — راجعها حقلاً حقلاً</h3><p class="hint" style="margin:0">المعلومات أدناه هي المسجّلة لك الآن. صحّح أي خطأ، ثم اضغط «حفظ المعلومات» في الأسفل — حتى لو لم تغيّر شيئاً.</p></div>` + pfFormHTML(); });
    h += `<div class="tools" style="justify-content:center"><button class="btn ghost sm" onclick="psOut()">خروج من ملفي</button></div>`;
    return h;
  }
  let GATED = 0;
  on(() => {
    if (typeof psView != "function") return;
    const _pv = psView;
    psView = function () {
      try {
        if (rvOn() && need().length) {
          GATED = 1; PS.tab = "f"; PS.edit = 1;
          setTimeout(() => { const m = D.getElementById("miss215"); if (m) m.remove(); }, 1000);
          return gate();
        }
        if (GATED) { GATED = 0; PS.edit = 0; PS.tab = "t"; on(() => lsS(pfDK(), null)); }
      } catch (e) { console.warn("v277", e); }
      return _pv.apply(this, arguments);
    };
  });
  /* الحفظ: لازم الصور أولاً، ووقت المراجعة يرجع من الخادم (بس الحفظ من زر «حفظ المعلومات» يُحسب مراجعة) */
  let SUB = 0;
  on(() => {
    if (typeof pfSubmit != "function") return;
    const _s = pfSubmit;
    pfSubmit = async function () {
      if (rvOn()) {
        const miss = SIDES.filter(([sd]) => !hasCard(sd));
        if (miss.length) { T0("أضف صور المستمسكات أولاً: " + miss.map(x => SL[x[0]]).join("، "), "err"); const el = D.getElementById("c277box"); if (el) el.scrollIntoView({ block: "center", behavior: "smooth" }); return; }
      }
      SUB = 1; try { return await _s.apply(this, arguments); } finally { SUB = 0; }
    };
  });
  on(() => {
    const _a = api;
    api = async function (b) {
      if (SUB && b && b.a == "save") { b = Object.assign({}, b, { rv277: 1 }); arguments[0] = b; }
      const r = await _a.apply(this, arguments);
      try {
        if (b && b.a == "save" && r && r.ok && r.rvat && P0()) { const p = P0().b.profile = P0().b.profile || {}; p.rv277at = r.rvat; p.rv277k = r.rvk || ""; }
        if (b && (b.a == "inbox") && r && r.ok && "rv277" in r && P0() && P0().b.rv277 != r.rv277) { P0().b.rv277 = r.rv277; on(psKeep); if (!(D.activeElement && /^(INPUT|TEXTAREA|SELECT)$/.test(D.activeElement.tagName))) on(prender); }
      } catch (e) { }
      return r;
    };
  });

  /* ---------- صورة المستمسك: قص تلقائي + تعديل الزوايا + رفع ---------- */
  /* كشف البطاقة (ID-1) بالصورة: منطقة فاتحة قليلة التشبّع، شكلها مستطيل بنسبة ~١٫٥٨ */
  window.cardDetect277 = function (bm, w0, h0) {
    const S = Math.min(1, 480 / Math.max(w0, h0)), w = Math.max(8, Math.round(w0 * S)), h = Math.max(8, Math.round(h0 * S));
    const c = document.createElement("canvas"); c.width = w; c.height = h;
    const x = c.getContext("2d", { willReadFrequently: true }); x.drawImage(bm, 0, 0, w, h);
    const D = x.getImageData(0, 0, w, h).data, N = w * h;
    const V = new Uint8Array(N), Sat = new Float32Array(N), BR = new Int16Array(N);
    for (let i = 0, j = 0; i < N; i++, j += 4) { const r = D[j], g = D[j + 1], b = D[j + 2], mx = Math.max(r, g, b), mn = Math.min(r, g, b); V[i] = mx; Sat[i] = mx ? (mx - mn) / mx : 0; BR[i] = b - r; }
    const hist = new Uint32Array(256); for (let i = 0; i < N; i++) hist[V[i]]++;
    const pct = p => { let a = 0; for (let v = 0; v < 256; v++) { a += hist[v]; if (a >= N * p) return v; } return 255; };
    const lab = new Int32Array(N), stk = new Int32Array(N);
    let best = null;
    const hullOf = P => { P.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); const lo = [], up = []; for (const p of P) { while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop(); lo.push(p); } for (let i = P.length - 1; i >= 0; i--) { const p = P[i]; while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop(); up.push(p); } up.pop(); lo.pop(); return lo.concat(up); };
    const polyA = H => { let a = 0; for (let i = 0; i < H.length; i++) { const p = H[i], q = H[(i + 1) % H.length]; a += p[0] * q[1] - q[0] * p[1]; } return Math.abs(a) / 2; };
    const minRect = H => { let bst = null; for (let i = 0; i < H.length; i++) { const p = H[i], q = H[(i + 1) % H.length]; let ex = q[0] - p[0], ey = q[1] - p[1]; const L = Math.hypot(ex, ey); if (L < 1e-6) continue; ex /= L; ey /= L; let a0 = 1e9, a1 = -1e9, b0 = 1e9, b1 = -1e9; for (const r of H) { const u = r[0] * ex + r[1] * ey, v = -r[0] * ey + r[1] * ex; if (u < a0) a0 = u; if (u > a1) a1 = u; if (v < b0) b0 = v; if (v > b1) b1 = v; } const ar = (a1 - a0) * (b1 - b0); if (!bst || ar < bst.ar) bst = { ar, ex, ey, a0, a1, b0, b1 }; } if (!bst) return null; const { ex, ey, a0, a1, b0, b1 } = bst; const pt = (u, v) => [u * ex - v * ey, u * ey + v * ex]; return { ar: bst.ar, w: a1 - a0, h: b1 - b0, q: [pt(a0, b0), pt(a1, b0), pt(a1, b1), pt(a0, b1)] }; };
    const M = new Uint8Array(N), T = new Uint8Array(N);
    const close = r => { /* إغلاق: تمدد ثم تآكل بمربع نصف قطره r */
      const pass = (src, dst, dil, horiz) => { for (let y = 0; y < h; y++) for (let x0 = 0; x0 < w; x0++) { let v = dil ? 0 : 1; for (let d = -r; d <= r; d++) { const xx = horiz ? x0 + d : x0, yy = horiz ? y : y + d; if (xx < 0 || yy < 0 || xx >= w || yy >= h) continue; const m = src[yy * w + xx]; if (dil ? m : !m) { v = dil ? 1 : 0; break; } } dst[y * w + x0] = v; } };
      pass(M, T, 1, 1); pass(T, M, 1, 0); pass(M, T, 0, 1); pass(T, M, 0, 0); };
    const vts = [...new Set([.3, .4, .5, .6, .7].map(p => Math.max(110, pct(p))))];
    const tests = [];
    for (const vt of vts) { for (const st of [.16, .22, .28, .36, .45]) tests.push([vt, i => Sat[i] <= st, "s" + st]); for (const bt of [-12, -28]) tests.push([vt, i => BR[i] >= bt && Sat[i] <= .45, "b" + bt]); }
    for (const [vt, f, nm] of tests) for (const cr of [0, 2]) {
      for (let i = 0; i < N; i++) M[i] = V[i] >= vt && f(i) ? 1 : 0;
      if (cr) close(cr);
      lab.fill(0); let L = 0;
      for (let s0 = 0; s0 < N; s0++) {
        if (lab[s0] || !M[s0]) continue;
        L++; let sp = 0, area = 0; stk[sp++] = s0; lab[s0] = L; const B = []; let touch = 0; const sd = [0, 0, 0, 0];
        while (sp) { const i = stk[--sp]; area++; const px = i % w, py = (i / w) | 0; let edge = false;
          const nb = [px > 0 ? i - 1 : -1, px < w - 1 ? i + 1 : -1, py > 0 ? i - w : -1, py < h - 1 ? i + w : -1];
          for (const k of nb) { if (k < 0 || !M[k]) { edge = true; continue; } if (!lab[k]) { lab[k] = L; stk[sp++] = k; } }
          if (edge) { B.push([px, py]); if (px == 0 || py == 0 || px == w - 1 || py == h - 1) touch++; if (px == 0) sd[0]++; if (px == w - 1) sd[1]++; if (py == 0) sd[2]++; if (py == h - 1) sd[3]++; } }
        if (area < N * .06 || B.length < 20) continue;
        const H = hullOf(B); if (H.length < 4) continue;
        const ha = polyA(H), R = minRect(H); if (!R || R.ar < 1) continue;
        const rectness = ha / R.ar, fill = area / ha, asp = Math.max(R.w, R.h) / Math.max(1, Math.min(R.w, R.h));
        if (rectness < .8 || fill < .45 || R.ar > N * .985) continue;
        const aspP = Math.exp(-Math.pow((asp - 1.585) / .25, 2));
        const nS = (sd[0] > h * .15) + (sd[1] > h * .15) + (sd[2] > w * .15) + (sd[3] > w * .15);
        const tP = (1 - Math.min(.6, touch / Math.max(1, B.length) * 3)) * (nS >= 3 ? .15 : nS == 2 ? .7 : 1);
        const sc = (R.ar / N) * Math.pow(rectness, 8) * aspP * tP * Math.min(1, fill / .7);
        if (!best || sc > best.sc) best = { sc, R, rectness, asp, fill, vt, st: nm + "/" + cr };
      }
    }
    const ia = Math.max(w, h) / Math.min(w, h);
    if (ia >= 1.45 && ia <= 1.72 && (!best || best.R.ar > N * .6)) return { q: [[0, 0], [1, 0], [1, 1], [0, 1]], c: "ok", info: { sc: 1, rectness: 1, asp: ia, fill: 1, vt: 0, st: "full" } };
    if (!best || best.sc < .02) return null;
    /* ترتيب الزوايا: أعلى-يسار، أعلى-يمين، أسفل-يمين، أسفل-يسار */
    let q = best.R.q.map(p => [Math.min(1, Math.max(0, p[0] / w)), Math.min(1, Math.max(0, p[1] / h))]);
    const cx = q.reduce((a, p) => a + p[0], 0) / 4, cy = q.reduce((a, p) => a + p[1], 0) / 4;
    q.sort((a, b) => Math.atan2(a[1] - cy, a[0] - cx) - Math.atan2(b[1] - cy, b[0] - cx));
    let k0 = 0, m = 9; q.forEach((p, i) => { const s = p[0] + p[1]; if (s < m) { m = s; k0 = i; } });
    q = q.slice(k0).concat(q.slice(0, k0));
    return { q, c: "ok", info: best };
  };
  const CT = { sd: "", bm: null, q: null, rot: 0, auto: "" };
  /* v281: أول صفحة من PDF ← صورة JPEG (لرفع المستمسك كملف) */
  let PJ281 = null;
  const pdfLib281 = () => PJ281 || (PJ281 = new Promise((ok, no) => { if (W.pdfjsLib) return ok(W.pdfjsLib); const sc = D.createElement("script"); sc.src = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js"; sc.onload = () => { try { W.pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js"; } catch (e) { } ok(W.pdfjsLib); }; sc.onerror = e => { PJ281 = null; no(e); }; D.head.appendChild(sc); }));
  async function pdf281(f) {
    const L = await pdfLib281(), doc = await L.getDocument({ data: new Uint8Array(await f.arrayBuffer()) }).promise, pg = await doc.getPage(1);
    const v0 = pg.getViewport({ scale: 1 }), sc = Math.min(4, 2400 / Math.max(v0.width, v0.height)), vp = pg.getViewport({ scale: sc });
    const c = D.createElement("canvas"); c.width = Math.round(vp.width); c.height = Math.round(vp.height); const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height);
    await pg.render({ canvasContext: x, viewport: vp }).promise;
    return await new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no("pdf"), "image/jpeg", .92));
  }
  /* v281: صور HEIC/HEIF (كاميرات سامسونج وغيرها) ما يفكّها متصفح أندرويد ← نحوّلها JPEG بـ heic2any */
  let HA281 = null;
  const heicLib281 = () => HA281 || (HA281 = new Promise((ok, no) => { if (W.heic2any) return ok(W.heic2any); const sc = D.createElement("script"); sc.src = "https://cdnjs.cloudflare.com/ajax/libs/heic2any/0.0.4/heic2any.min.js"; sc.onload = () => W.heic2any ? ok(W.heic2any) : no("heic"); sc.onerror = e => { HA281 = null; no(e); }; D.head.appendChild(sc); }));
  async function isHeic281(b) { try { const h = new Uint8Array(await b.slice(0, 16).arrayBuffer()), t = String.fromCharCode(...h.slice(4, 12)); return /^ftyp(hei|hev|mif1|msf1|avif)/.test(t) || /hei[cf]/i.test(b.type || "") || /\.hei[cf]$/i.test(b.name || ""); } catch (e) { return false; } }
  async function dec281(src, T) {
    try { return await T.decode(src); } catch (e) { }
    if (await isHeic281(src)) { T0("جارٍ تحويل صيغة الصورة…"); const lib = await heicLib281(); let j = await lib({ blob: src, toType: "image/jpeg", quality: .92 }); if (Array.isArray(j)) j = j[0]; return await T.decode(j); }
    throw new Error("decode");
  }
  /* v283: تطبيق أندرويد قديم (قبل النسخة ٢٠) يفتح الاستوديو بدل الكاميرا — نطلب تحديث التطبيق */
  W.cam283 = function (ev, lab) {
    try {
      const A = W.SinaiApp;
      if (!/SinaiSchoolApp/.test(navigator.userAgent) || /SinaiIOS/.test(navigator.userAgent) || !A || typeof A.ver == "function") return true;
      if (ev.target && ev.target.tagName == "INPUT") return true;
      ev.preventDefault(); ev.stopPropagation();
      if (confirm("لفتح الكاميرا مباشرة يجب تحديث التطبيق أولاً (لا حاجة لحذفه، وتبقى بياناتك كما هي).\n\nاضغط «موافق» لتنزيل التحديث الآن، أو «إلغاء» لاختيار الصورة من الاستوديو.")) {
        location.href = "https://sinai.7svyn82yzr.workers.dev/sinai-school.apk?v=" + Date.now();
      } else { const g = lab.nextElementSibling && lab.nextElementSibling.querySelector("input[type=file]"); if (g) g.click(); }
      return false;
    } catch (e) { return true; }
  };
  W.card277Pick = async function (inp, sd) {
    const f = inp.files && inp.files[0]; inp.value = ""; if (!f) return;
    const T = W.IMG238; T0("جارٍ تجهيز الصورة…");
    try {
      let bm, src = f;
      /* v281: ملف PDF ← أول صفحة كصورة (pdf.js) */
      if (/pdf/i.test(f.type) || /\.pdf$/i.test(f.name || "")) src = await pdf281(f);
      if (!src || !src.size) { T0("الملف فارغ أو لم يُقرأ — جرّب «تصوير مباشر» أو «رفع ملف»", "err"); return; }
      if (T) bm = await dec281(src, T);
      else { const u = URL.createObjectURL(src); bm = new Image(); bm.src = u; await bm.decode(); }
      CT.sd = sd; CT.bm = bm; CT.rot = 0;
      const [w0, h0] = T ? T.dims(bm) : [bm.naturalWidth, bm.naturalHeight];
      /* v277d: كشف البطاقة نفسها (منطقة فاتحة مستطيلة بنسبة البطاقة) ← وإلا كشف الورقة (v238) ← وإلا إطار بحجم البطاقة بالوسط يسحبه الطالب */
      let q = null, c = "full";
      try { const r = W.cardDetect277(bm, w0, h0); if (r) { const cx = r.q.reduce((t, p) => t + p[0], 0) / 4, cy = r.q.reduce((t, p) => t + p[1], 0) / 4; q = r.q.map(([x, y]) => [Math.min(1, Math.max(0, cx + (x - cx) * 1.03)), Math.min(1, Math.max(0, cy + (y - cy) * 1.03))]); c = "ok"; } } catch (e) { console.warn(e); }
      if (!q && T) { try { const r = T.detect(bm); if (r && r.c == "ok") { q = r.q; c = "ok"; } } catch (e) { } }
      if (!q) { const L = Math.max(w0, h0), Sh = Math.min(w0, h0); let cw = .86 * L, ch = cw / 1.585; if (ch > .86 * Sh) { ch = .86 * Sh; cw = ch * 1.585; } const W2 = w0 >= h0 ? cw : ch, H2 = w0 >= h0 ? ch : cw, x0 = (w0 - W2) / 2 / w0, y0 = (h0 - H2) / 2 / h0, x1 = 1 - x0, y1 = 1 - y0; q = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; }
      CT.q = q; CT.auto = c;
      /* البطاقة بالعرض: إذا القص طلع طولي ندوّره */
      const P = q.map(([x, y]) => [x * w0, y * h0]), dd = (a, b2) => Math.hypot(a[0] - b2[0], a[1] - b2[1]);
      if (Math.max(dd(P[0], P[3]), dd(P[1], P[2])) > 1.15 * Math.max(dd(P[0], P[1]), dd(P[3], P[2]))) CT.rot = 3;
      openEd();
    } catch (e) { console.warn(e); T0("تعذّرت قراءة الملف — جرّب «تصوير مباشر» أو صورة أخرى", "err"); }
  };
  function openEd() {
    closeEd();
    const w = D.createElement("div"); w.id = "cd277"; w.className = "cd277";
    const l = (SIDES.find(x => x[0] == CT.sd) || [])[1] || "";
    w.innerHTML = `<div class="cb" role="dialog" aria-modal="true"><h3>${E(l)}</h3>
<p class="msg">${CT.auto != "full" ? "قُصّت الصورة تلقائياً على حدود البطاقة. تأكّد أن الدوائر الأربع على زوايا البطاقة تماماً، وإن لم تكن فاسحبها إليها." : "لم تتضح حدود البطاقة تلقائياً — اسحب الدوائر الأربع إلى زوايا البطاقة الأربع بالضبط، أو أعد التصوير على سطح غامق."}</p>
<div class="cw"><canvas class="cv"></canvas></div>
<div class="pvw"><span>النتيجة:</span><canvas class="pv"></canvas></div>
<div class="tools"><button class="btn" data-ok>${IC("ok")} اعتماد ورفع</button><button class="btn ghost" data-rot>↻ تدوير</button><button class="btn ghost" data-full>الصورة كاملة</button><button class="btn ghost" data-x>إلغاء</button></div></div>`;
    D.body.appendChild(w);
    const cv = w.querySelector(".cv"), T = W.IMG238;
    const [w0, h0] = T ? T.dims(CT.bm) : [CT.bm.naturalWidth, CT.bm.naturalHeight];
    const box = w.querySelector(".cw");
    const fit = () => { const mw = Math.min(box.clientWidth || 320, 640), mh = Math.max(200, Math.min(innerHeight * .46, 520)); const s = Math.min(mw / w0, mh / h0); cv.style.width = Math.round(w0 * s) + "px"; cv.style.height = Math.round(h0 * s) + "px"; const dpr = Math.min(2, devicePixelRatio || 1); cv.width = Math.round(w0 * s * dpr); cv.height = Math.round(h0 * s * dpr); draw(); };
    const draw = () => {
      const x = cv.getContext("2d"), W2 = cv.width, H2 = cv.height; x.clearRect(0, 0, W2, H2); x.drawImage(CT.bm, 0, 0, W2, H2);
      const P = CT.q.map(([a, b]) => [a * W2, b * H2]);
      x.save(); x.fillStyle = "rgba(0,0,0,.45)"; x.beginPath(); x.rect(0, 0, W2, H2); x.moveTo(P[0][0], P[0][1]); for (let i = 3; i >= 0; i--) x.lineTo(P[i][0], P[i][1]); x.closePath(); x.fill("evenodd"); x.restore();
      x.strokeStyle = "#2ecc71"; x.lineWidth = Math.max(2, W2 / 260); x.beginPath(); P.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.closePath(); x.stroke();
      const r = Math.max(9, W2 / 34); P.forEach(p => { x.beginPath(); x.arc(p[0], p[1], r, 0, 7); x.fillStyle = "rgba(46,204,113,.35)"; x.fill(); x.lineWidth = Math.max(2, W2 / 300); x.strokeStyle = "#fff"; x.stroke(); });
    };
    let drag = -1;
    const pt = e => { const r = cv.getBoundingClientRect(); return [Math.min(1, Math.max(0, (e.clientX - r.left) / r.width)), Math.min(1, Math.max(0, (e.clientY - r.top) / r.height))]; };
    cv.addEventListener("pointerdown", e => { const [px, py] = pt(e), r = cv.getBoundingClientRect(); let bi = -1, bd = 1e9; CT.q.forEach(([a, b], i) => { const d = Math.hypot((a - px) * r.width, (b - py) * r.height); if (d < bd) { bd = d; bi = i; } }); if (bd < 48) { drag = bi; try { cv.setPointerCapture(e.pointerId); } catch (x) { } e.preventDefault(); } });
    cv.addEventListener("pointermove", e => { if (drag < 0) return; CT.q[drag] = pt(e); draw(); e.preventDefault(); });
    const up = () => { if (drag >= 0) { drag = -1; prev(); } };
    cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);
    cv.style.touchAction = "none";
    w.querySelector("[data-x]").onclick = closeEd;
    w.querySelector("[data-rot]").onclick = () => { CT.rot = (CT.rot + 1) % 4; prev(); };
    w.querySelector("[data-full]").onclick = () => { CT.q = [[0, 0], [1, 0], [1, 1], [0, 1]]; draw(); prev(); };
    w.querySelector("[data-ok]").onclick = e => send(e.currentTarget);
    addEventListener("resize", fit, { once: true });
    requestAnimationFrame(() => { fit(); prev(); });
  }
  function closeEd() { const el = D.getElementById("cd277"); if (el) el.remove(); }
  async function crop(maxL) {
    const T = W.IMG238;
    if (T) return T.render238(CT.bm, CT.q, CT.rot, maxL);
    const c = D.createElement("canvas"), s = Math.min(1, maxL / Math.max(CT.bm.naturalWidth, CT.bm.naturalHeight)); c.width = Math.round(CT.bm.naturalWidth * s); c.height = Math.round(CT.bm.naturalHeight * s); c.getContext("2d").drawImage(CT.bm, 0, 0, c.width, c.height); return c;
  }
  let PT = 0;
  async function prev() {
    const my = ++PT; const el = D.querySelector("#cd277 .pv"); if (!el) return;
    try { const c = await crop(560); if (my != PT) return; el.width = c.width; el.height = c.height; el.getContext("2d").drawImage(c, 0, 0); } catch (e) { }
  }
  async function send(btn) {
    const ps = P0(); if (!ps) return;
    btn.disabled = true; const t0 = btn.innerHTML; btn.textContent = "جارٍ الرفع…";
    try {
      const big = await crop(1600); let d = "";
      for (const [L, q] of [[1600, .86], [1600, .78], [1400, .78], [1200, .74], [1000, .7], [900, .62]]) {
        const s = Math.min(1, L / Math.max(big.width, big.height)); let c = big;
        if (s < 1) { c = D.createElement("canvas"); c.width = Math.round(big.width * s); c.height = Math.round(big.height * s); const x = c.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(big, 0, 0, c.width, c.height); }
        const x2 = D.createElement("canvas"); x2.width = c.width; x2.height = c.height; const g = x2.getContext("2d"); g.fillStyle = "#fff"; g.fillRect(0, 0, c.width, c.height); g.drawImage(c, 0, 0);
        d = x2.toDataURL("image/jpeg", q); if (d.length <= 420000) break;
      }
      const r = await api({ a: "card277", side: CT.sd, data: d, cv: 2774, kind: ps.kind, key: ps.key, phone: ps.phone });
      if (r && r.ok) {
        const id = String(r.v || "").split("|")[0]; if (id) PREV[id] = d;
        ps.b.profile = ps.b.profile || {}; ps.b.profile["c277" + CT.sd] = r.v; if (r.pu) ps.b.pu = r.pu;
        on(psKeep); closeEd(); T0("حُفظت الصورة ✓");
        on(pfDraft); on(prender);
        setTimeout(() => { const el = D.getElementById("c277box"); if (el && need().length) el.scrollIntoView({ block: "center" }); }, 60);
        return;
      }
      T0(r && r.err == "old" ? "يوجد تحديث للبوابة — أغلق التطبيق وافتحه من جديد ثم ارفع الصورة" : r && r.err == "many" ? "محاولات رفع كثيرة — حاول بعد ساعة" : on(() => errTxt(r)) || "تعذّر الرفع", "err");
    } catch (e) { T0(on(() => errTxt(e)) || "تعذّر الرفع — تأكد من الإنترنت", "err"); }
    btn.disabled = false; btn.innerHTML = t0;
  }

  /* ======================= (٣) مدير النظام ======================= */
  let RV = null, RVL = 0, RVE = 0;
  const adm = async b => (typeof APIK != "undefined" && APIK && APIK.secret) ? api(Object.assign({ a: "admin", secret: APIK.secret }, b), APIK.url) : api(Object.assign({ a: "admin", secret: "own:" + GX.tok }, b), GX.url);
  const loadRv = async () => { if (RVL) return; RVL = 1; RVE = 0; try { const r = await adm({ op: "rv277", get: 1 }); if (r && r.ok) RV = r.rv || ""; else RVE = 1; } catch (e) { RVE = 1; } RVL = 0; if (W.PPX273 == "rv") on(box); };
  const labels = () => { const M = {}; on(() => [...(typeof PF3S != "undefined" ? PF3S : []), ...(typeof PF3T != "undefined" ? PF3T : [])].forEach(f => { if (f.k && !M[f.k]) M[f.k] = String(f.l).replace(/ \(.*\)$/, ""); })); return M; };
  const KN = (k, key, nm) => on(() => typeof kname == "function" ? kname(k, key) : "") || nm || key;
  function stats() {
    const A = (typeof APID != "undefined" && APID) || { acc: [], prof: [] }, PF = {};
    (A.prof || []).forEach(p => { let j = {}; try { j = JSON.parse(p.json || "{}"); } catch (e) { } PF[p.kind + ":" + p.key] = { j, ph: !!p.photo }; });
    const S = on(() => STA()) || [], byId = {}; S.forEach(x => byId[x.id] = x);
    const o = { rows: [], fld: {} };
    (A.acc || []).forEach(a => {
      if (/^tst-/.test(a.key) || (a.kind != "s" && a.kind != "t")) return;
      if (a.kind == "s" && !byId[a.key]) return; /* طالب منقول/محذوف */
      const p = PF[a.kind + ":" + a.key] || { j: {}, ph: false }, j = p.j;
      const rv = !!(RV && j.rv277at && String(j.rv277at) >= RV && j.v3 == "1");
      const cards = SIDES.filter(([sd]) => String(j["c277" + sd] || "").split("|")[0]).map(x => x[0]);
      const ch = rv ? String(j.rv277k || "").split(",").filter(Boolean) : [];
      if (rv && !j.rv277new) ch.forEach(k => o.fld[k] = (o.fld[k] || 0) + 1);
      o.rows.push({ kind: a.kind, key: a.key, n: KN(a.kind, a.key, a.name), s: a.kind == "s" ? (byId[a.key] || {}).s || "" : "المدرسون والموظفون", rv, at: j.rv277at || "", ch, nw: !!j.rv277new, ph: p.ph, cards, full: rv && p.ph && cards.length == 3 });
    });
    o.n = o.rows.length; o.rvN = o.rows.filter(r => r.rv).length; o.edN = o.rows.filter(r => r.rv && !r.nw && r.ch.length).length; o.nwN = o.rows.filter(r => r.rv && r.nw).length;
    o.fullN = o.rows.filter(r => r.full).length; o.cardN = o.rows.filter(r => r.cards.length == 3).length;
    o.unreg = S.filter(x => !(A.acc || []).some(a => a.kind == "s" && a.key == x.id)).length;
    return o;
  }
  /* v305: قبل ما توصل قائمة الطلاب للجهاز كان يحسب المدرسين بس («٣٩ من ٤١») ثم يتغيّر — ننتظرها */
  const stuOk = () => (on(() => STA()) || []).length > 0;
  W.rv277n = () => { if (RV == null) return null; if (!RV) return { c: "متوقفة" }; if (!stuOk()) return { c: "جارٍ التحميل…" }; const o = stats(); return { c: AD(o.fullN) + " من " + AD(o.n) + " أكملوا", hot: false }; };
  const secOrd = s => { const L = (typeof SN != "undefined" && Array.isArray(SN)) ? SN : []; const i = L.indexOf(s); return i < 0 ? (s == "المدرسون والموظفون" ? 9998 : 999) : i; };
  let FIL = "part";
  const OPEN = new Set(), SHUT = new Set();
  const DS0 = { ed: "عدّلوا معلوماتهم: من راجع معلوماته وغيّر فيها شيئاً، ويظهر جنب كل اسم ما غيّره وتاريخه.", nc: "راجعوا بدون تعديل: من راجع معلوماته وضغط «حفظ المعلومات» دون أن يغيّر شيئاً.", nw: "أكملوا معلوماتهم لأول مرة: من لم تكن معلوماته مكتملة سابقاً وأكملها الآن.", miss: "لم يكملوا بعد: من بقي عليه شيء، ويظهر جنب كل اسم ما ينقصه (المراجعة، الصورة، المستمسكات).", full: "أكملوا كل شيء: من راجع معلوماته ورفع صورته الشخصية وصور المستمسكات الثلاث." };
  W.rv277t = el => { const k = el.getAttribute("data-s"); if (el.open) { OPEN.add(k); SHUT.delete(k); } else { OPEN.delete(k); SHUT.add(k); } };
  const keepScroll = f => { const sc = D.getElementById("scr"), t = sc ? sc.scrollTop : (W.scrollY || 0); f(); const back = () => { if (sc) { if (Math.abs(sc.scrollTop - t) > 2) sc.scrollTop = t; } else if (Math.abs((W.scrollY || 0) - t) > 2) W.scrollTo(0, t); }; back(); requestAnimationFrame(back); setTimeout(back, 120); };
  /* v277c: تبسيط (طلب المستخدم: «هوسة ما جاي افهم») — ثلاث مجاميع بس: أكملوا / بدأوا وما أكملوا / ما بدأوا */
  const GRP = {
    full: ["✅", "أكملوا — صفحتهم مفتوحة", r => r.full, "راجعوا معلوماتهم وحفظوها ورفعوا الصور. التبويبات مفتوحة لهم."],
    part: ["⏳", "بدأوا وما أكملوا", r => !r.full && (r.rv || r.cards.length), "رفعوا قسماً من الصور أو لم يضغطوا «حفظ المعلومات» بعد. يظهر جنب كل اسم ما ينقصه."],
    none: ["⛔", "ما بدأوا بعد", r => !r.full && !r.rv && !r.cards.length, "لم يرفعوا أي صورة ولم يراجعوا معلوماتهم. صفحتهم مغلقة."],
    ed: ["✏️", "من غيّر معلوماته", r => r.rv && !r.nw && r.ch.length, "من أكمل وغيّر شيئاً في معلوماته، ويظهر جنب كل اسم ما غيّره."]
  };
  const missTxt = r => [!r.ph ? "الصورة الشخصية" : "", ...SIDES.filter(([sd]) => !r.cards.includes(sd)).map(([sd]) => "صورة " + SL[sd]), !r.rv ? "الضغط على «حفظ المعلومات»" : ""].filter(Boolean).join("، ");
  function html() {
    if (RV != null && RV && !stuOk()) return `<div class="box">جارٍ تحميل قائمة الطلاب…</div>`;
    if (RV == null) return `<div class="box">${RVE ? `تعذّر التحميل — <button class="btn ghost" onclick="rv277r()">إعادة المحاولة</button>` : "جارٍ التحميل…"}</div>`;
    const o = stats(), LB = labels();
    if (!GRP[FIL]) FIL = "part";
    const ctl = RV ? `<div class="sub" style="margin:0 2px 8px">بدأت المراجعة ${fmt(RV)}. <a href="#" onclick="rv277on(0);return false">إيقافها وفتح الصفحات للجميع</a></div>`
      : `<div class="banner warn">المراجعة متوقفة — لا شيء مغلق الآن. <button class="btn sm" onclick="rv277on(1)">تشغيل المراجعة الآن</button></div>`;
    const cnt = k => o.rows.filter(GRP[k][2]).length;
    const pc = o.n ? Math.round(o.fullN / o.n * 100) : 0;
    const L = o.rows.filter(GRP[FIL][2]).sort((a, b) => secOrd(a.s) - secOrd(b.s) || String(a.n).localeCompare(String(b.n), "ar"));
    const groups = {}; L.forEach(r => (groups[r.s] = groups[r.s] || []).push(r));
    const info = r => FIL == "part" ? "ينقصه: " + missTxt(r) : FIL == "ed" ? "غيّر: " + r.ch.map(k => LB[k] || k).join("، ") : FIL == "full" && r.at ? "أكمل " + fmt(r.at) : "";
    return `<div class="d277">${ctl}
<div class="box s277"><div class="big277"><b>${AD(o.fullN)}</b> أكملوا من أصل <b>${AD(o.n)}</b> حساباً</div><div class="pb277"><span style="width:${pc}%"></span></div></div>
<div class="tools" style="margin:0 0 10px"><button class="btn" onclick="rv277pAll()">🖨 طباعة كل من لم يكمل معلوماته (ورقة لكل شعبة)</button></div>
<div class="k277">${["full", "part", "none"].map(k => `<button class="${FIL == k ? "on" : ""}" onclick="rv277f('${k}')"><i>${GRP[k][0]}</i><b>${AD(cnt(k))}</b><span>${GRP[k][1]}</span></button>`).join("")}</div>
<div class="box"><div class="h277"><h3>${GRP[FIL][0]} ${GRP[FIL][1]} (${AD(L.length)})</h3><button class="btn ghost sm" onclick="rv277p()">طباعة</button></div>
<p class="hint" style="margin:0 0 8px">${GRP[FIL][3]}</p>
${Object.keys(groups).length ? Object.keys(groups).sort((a, b) => secOrd(a) - secOrd(b)).map(sc => `<details class="m274" data-s="${E(sc)}" ontoggle="rv277t(this)"${OPEN.has(sc) || (Object.keys(groups).length <= 3 && !SHUT.has(sc)) ? " open" : ""}><summary>${E(sc)} — ${AD(groups[sc].length)}</summary><div class="tw"><table><tr><th>ت</th><th class="l">الاسم</th></tr>${groups[sc].map((r, i) => `<tr><td>${AD(i + 1)}</td><td class="l">${E(r.n)}${info(r) ? `<div class="sub i277">${E(info(r))}</div>` : ""}${r.cards.length ? `<button class="btn ghost sm" style="margin-top:4px" onclick="rv277v('${r.kind}','${E(r.key)}')">عرض الصور</button>` : ""}</td></tr>`).join("")}</table></div></details>`).join("") : `<p class="muted">لا يوجد أحد في هذه القائمة.</p>`}
<div class="tools" style="margin-top:10px"><button class="btn ghost sm" onclick="rv277f('ed')">${GRP.ed[0]} ${GRP.ed[1]} (${AD(cnt("ed"))})</button></div>
</div>
${o.unreg ? `<div class="sub" style="margin:0 2px">${AD(o.unreg)} طلاب غير مسجّلين بالبوابة أصلاً — تظهر لهم المراجعة أول ما يسجّلون.</div>` : ""}
</div>`;
  }
  function box() { keepScroll(box0); }
  function box0() {
    const m = D.getElementById("main"); if (!m) return;
    let el = m.querySelector(".d277w");
    if (!el) { el = D.createElement("div"); el.className = "d277w"; const bb = m.querySelector(".b273"); if (bb) bb.after(el); else m.appendChild(el); }
    el.innerHTML = html();
  }
  W.rv277r = () => { RV = null; loadRv(); on(() => { if (typeof apiPull == "function") apiPull(); }); box(); };
  W.rv277f = k => { FIL = k; box(); };
  W.rv277on = async v => {
    if (!confirm(v ? "تشغيل الحملة الآن؟ كل حساب لم يراجع معلوماته ويرفع صوره تُغلق تبويباته حتى يُكمل." : "إيقاف الحملة؟ تُفتح التبويبات للجميع.")) return;
    try { const r = await adm({ op: "rv277", on: v ? 1 : 0 }); if (r && r.ok) { RV = r.rv || ""; T0(v ? "شُغّلت الحملة ✓" : "أُوقفت الحملة"); box(); } else T0("تعذّر", "err"); } catch (e) { T0("تعذّر", "err"); }
  };
  W.rv277v = async (kind, key) => {
    const w = D.createElement("div"); w.className = "cd277"; w.id = "cv277";
    w.innerHTML = `<div class="cb"><h3>${E(KN(kind, key))} — المستمسكات</h3><div class="vv277">${SIDES.map(([sd, l]) => `<figure data-sd="${sd}"><figcaption>${E(l)}</figcaption><div class="ld">جارٍ التحميل…</div></figure>`).join("")}</div><div class="tools"><button class="btn ghost" onclick="this.closest('.cd277').remove()">إغلاق</button></div></div>`;
    w.onclick = e => { if (e.target === w) w.remove(); };
    D.body.appendChild(w);
    for (const [sd] of SIDES) {
      const fg = w.querySelector(`figure[data-sd="${sd}"] .ld`);
      try { const r = await adm({ op: "card277", kind, key, side: sd }); fg.outerHTML = r && r.ok && r.d ? `<img src="${r.d}" alt="" onclick="window.open().document.write('<img src=&quot;'+this.src+'&quot; style=&quot;max-width:100%&quot;>')">` : `<div class="ld">لم تُرفع</div>`; } catch (e) { fg.textContent = "تعذّر التحميل"; }
    }
  };
  W.rv277p = async () => {
    const o = stats(), LB = labels(), G = GRP[FIL] || GRP.part;
    const L = o.rows.filter(G[2]).sort((a, b) => secOrd(a.s) - secOrd(b.s) || String(a.n).localeCompare(String(b.n), "ar"));
    if (!L.length) return T0("القائمة فارغة");
    const col = FIL == "part" ? "الناقص" : FIL == "ed" ? "ما غيّره" : FIL == "full" ? "تاريخ الإكمال" : "";
    const rows = L.map((r, i) => [AD(i + 1), r.n, r.s].concat(col ? [FIL == "part" ? missTxt(r) : FIL == "ed" ? r.ch.map(k => LB[k] || k).join("، ") : (r.at ? fmt(r.at) : "")] : []).map(v => ({ v })));
    const hd = ["ت", "الاسم", "الصف والشعبة"].concat(col ? [col] : []);
    try { const m = sheet137("مراجعة المعلومات — " + G[1], hd, rows, col ? [0.5, 2.6, 1.5, 3] : [0.5, 3, 1.6], col ? [6, 40, 24, 50] : [6, 45, 26], 0); if (typeof W.v202Exp == "function") await W.v202Exp("html", "مراجعة المعلومات", [m]); else await exportSheets("pdf", "مراجعة المعلومات", [m]); } catch (e) { console.error(e); T0("تعذّر تجهيز الطباعة", "err"); }
  };

  /* v294: طباعة كل من لم يكمل (بدأ وما أكمل + ما بدأ + غير المسجّل بالبوابة) — ورقة لكل شعبة حتى تنوزّع على الشعب */
  W.rv277pAll = async () => {
    const o = stats(), A = (typeof APID != "undefined" && APID) || { acc: [] };
    const L = o.rows.filter(r => !r.full).map(r => ({ n: r.n, s: r.s, m: r.rv || r.cards.length ? missTxt(r) : "لم يبدأ بعد (المعلومات والصور كلها)" }));
    (on(() => STA()) || []).forEach(x => { if (!(A.acc || []).some(a => a.kind == "s" && a.key == x.id)) L.push({ n: x.n, s: x.s || "", m: "لم يسجّل في البوابة بعد" }); });
    if (!L.length) return T0("الجميع أكملوا معلوماتهم ✓");
    const G = {}; L.forEach(r => (G[r.s] = G[r.s] || []).push(r));
    const ks = Object.keys(G).sort((a, b) => secOrd(a) - secOrd(b));
    try {
      const sh = ks.map(k => { const R = G[k].sort((a, b) => String(a.n).localeCompare(String(b.n), "ar")); const m = sheet137("لم يكملوا معلوماتهم في البوابة — " + k + " (" + AD(R.length) + ")", ["ت", "الاسم", "الناقص"], R.map((r, i) => [AD(i + 1), r.n, r.m].map(v => ({ v }))), [0.5, 2.6, 3.6], [6, 42, 55], 0); m.sheet = String(k).slice(0, 28); return m; });
      if (typeof W.v202Exp == "function") await W.v202Exp("html", "لم يكملوا معلوماتهم", sh); else await exportSheets("pdf", "لم يكملوا معلوماتهم", sh);
    } catch (e) { console.error(e); T0("تعذّر تجهيز الطباعة", "err"); }
  };

  on(() => {
    if (typeof render !== "function") return;
    const _r = render;
    let LK = "";
    W.render = render = function () {
      const sc = D.getElementById("scr"), st = sc ? sc.scrollTop : 0, k0 = cur + "|" + (W.PPX273 || "") + "|" + (W.PPH273 ? 1 : 0);
      const r = _r.apply(this, arguments);
      /* v277b: إعادة الرسم التلقائية (تحديث البيانات كل كم ثانية) ما ترجّع الصفحة للبداية — نفس القسم يبقى بمكانه */
      try { const k1 = cur + "|" + (W.PPX273 || "") + "|" + (W.PPH273 ? 1 : 0); if (sc && cur === "pp" && k0 === k1 && k0 === LK && st > 0) { const back = () => { if (Math.abs(sc.scrollTop - st) > 2) sc.scrollTop = st; }; back(); requestAnimationFrame(back); setTimeout(back, 150); } LK = k1; } catch (e) { }
      try {
        if (cur === "pp" && W.GXOWN) {
          const m = D.getElementById("main");
          if (W.PPX273 === "rv" && m && m.querySelector(".b273")) {
            const vh = [...m.children].find(e => e.classList && e.classList.contains("vh"));
            [...m.children].forEach(e => { if (e.tagName !== "NAV" && e !== vh && !e.classList.contains("b273")) e.remove(); });
            box0(); if (RV == null) loadRv();
          } else if (m && W.PPH273) {
            if (RV == null) loadRv();
            const t = m.querySelector(".t273[data-k='rv'] .c"), x = W.rv277n(); if (t && x) t.textContent = x.c;
          }
        }
      } catch (e) { console.warn("v277", e); }
      return r;
    };
  });

  const css = D.createElement("style"); css.id = "css277";
  css.textContent = `
.g277{display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:10px}
.c277{border:1.5px dashed #d9a441;border-radius:14px;padding:10px;display:grid;gap:6px;justify-items:center;text-align:center;background:#fffaf0}
.c277.ok{border:1.5px solid #2e8b57;background:#f2fbf5}
.c277 .th{width:100%;aspect-ratio:1.586;max-height:130px;border-radius:10px;background:#eef2f0;display:grid;place-items:center;overflow:hidden}
.c277 .th img{width:100%;height:100%;object-fit:contain;background:#fff}
.c277 .th .ph .ic{width:34px;height:34px;color:#b7791f}.c277 .th .ld{font-size:28px;color:#2e8b57}
.c277b{display:flex;flex-wrap:wrap;gap:6px;justify-content:center;width:100%}.c277b .btn{flex:1 1 auto;min-width:0;white-space:nowrap;padding:7px 9px;font-size:12.5px}.c277bl{width:100%;font-size:12px;color:#5b6b65}
.c277 b{font-size:14px}.c277 .st{font-size:12.5px;color:#5b6b65}.c277.ok .st{color:#2e8b57;font-weight:700}
.l277{list-style:none;margin:10px 0 0;padding:0;display:flex;flex-wrap:wrap;gap:6px}
.l277 li{background:#fdf3e1;color:#7a4b0c;border-radius:99px;padding:5px 11px;font-size:13px;font-weight:600}
.l277 li.d{background:#e7f6ec;color:#1e6b43}
.banner.bad277{background:#fdecec;color:#8a1f1f;border-color:#f3c4c4}
.banner.good277{background:#e7f6ec;color:#1e6b43}
.cd277{position:fixed;inset:0;z-index:99995;background:rgba(10,30,24,.6);display:grid;place-items:center;padding:12px;overflow:auto}
.cd277 .cb{background:#fff;border-radius:18px;padding:14px;width:min(680px,100%);max-height:96vh;overflow:auto;display:grid;gap:10px}
.cd277 h3{margin:0;font:700 17px/1.4 var(--f-display)}.cd277 .msg{margin:0;font-size:13.5px;color:#4a5a54}
.cd277 .cw{display:grid;place-items:center;width:100%}.cd277 .cv{display:block;border-radius:8px;background:#222}
.cd277 .pvw{display:flex;align-items:center;gap:8px;justify-content:center;font-size:13px;color:#5b6b65}.cd277 .pv{max-width:56%;max-height:120px;border:1px solid #dfe6e2;border-radius:6px;background:#fff}
.cd277 .tools{justify-content:center}
.d277w,.d277{min-width:0;max-width:100%}.d277 .box{min-width:0;max-width:100%;grid-template-columns:minmax(0,1fr)}.d277 .tw{max-width:100%;overflow-x:auto}.d277 .i277{white-space:normal;font-size:12.5px;margin-top:2px}
.s277 .big277{font-size:17px;margin-bottom:8px}.s277 .big277 b{font-size:22px;color:#1e6b43}
.pb277{height:12px;border-radius:99px;background:#e8efeb;overflow:hidden}.pb277 span{display:block;height:100%;background:#2e8b57;border-radius:99px}
.k277{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;margin:10px 0}
.k277 button{border:1.5px solid #dfe6e2;background:#fff;border-radius:14px;padding:10px 6px;display:grid;justify-items:center;gap:2px;cursor:pointer;font:inherit;color:inherit}
.k277 button i{font-style:normal;font-size:20px}.k277 button b{font-size:22px}.k277 button span{font-size:12.5px;line-height:1.35;color:#4a5a54;text-align:center}
.k277 button.on{border-color:#1e6b43;background:#eef7f1;box-shadow:0 0 0 2px #1e6b4333}
.h277{display:flex;align-items:center;justify-content:space-between;gap:8px}.h277 h3{margin:0}
.vv277{display:grid;gap:12px}.vv277 figure{margin:0;display:grid;gap:4px}.vv277 figcaption{font-weight:700;font-size:14px}.vv277 img{width:100%;border-radius:8px;border:1px solid #dfe6e2;cursor:zoom-in}.vv277 .ld{padding:20px;text-align:center;color:#5b6b65;background:#f4f7f5;border-radius:8px}
`;
  D.head.appendChild(css);
})();
