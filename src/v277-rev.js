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
<label class="btn ${id ? "ghost" : ""} sm">${IC("upload")} ${id ? "تغيير الصورة" : "تصوير أو اختيار صورة"}<input type="file" accept="image/*" hidden onchange="card277Pick(this,'${sd}')"></label></div>`;
    }).join("");
    return `<div class="box" id="c277box"><h3>${IC("shield")} صور المستمسكات <b class="red">*</b></h3>
<p class="hint" style="margin:0 0 10px">صوّر البطاقة على سطح غامق أو ملوّن، كاملة وواضحة وبدون انعكاس ضوء. تُقصّ الصورة تلقائياً على حدود البطاقة، ويمكنك تعديل الزوايا قبل الرفع. هذه الصور لا تظهر إلا لإدارة المدرسة.</p>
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
  const CT = { sd: "", bm: null, q: null, rot: 0, auto: "" };
  W.card277Pick = async function (inp, sd) {
    const f = inp.files && inp.files[0]; inp.value = ""; if (!f) return;
    const T = W.IMG238; T0("جارٍ تجهيز الصورة…");
    try {
      let bm;
      if (T) bm = await T.decode(f);
      else { const u = URL.createObjectURL(f); bm = new Image(); bm.src = u; await bm.decode(); }
      CT.sd = sd; CT.bm = bm; CT.rot = 0;
      let q = [[0, 0], [1, 0], [1, 1], [0, 1]], c = "full";
      if (T) { const r = T.detect(bm); q = r.q; c = r.c; if (c == "low" && q.every((p, i) => Math.abs(p[0] - [0, 1, 1, 0][i]) < .02 && Math.abs(p[1] - [0, 0, 1, 1][i]) < .02)) c = "full"; }
      CT.q = q; CT.auto = c;
      /* البطاقة بالعرض: إذا القص طلع طولي ندوّره */
      const [w0, h0] = T ? T.dims(bm) : [bm.naturalWidth, bm.naturalHeight];
      const P = q.map(([x, y]) => [x * w0, y * h0]), dd = (a, b2) => Math.hypot(a[0] - b2[0], a[1] - b2[1]);
      if (Math.max(dd(P[0], P[3]), dd(P[1], P[2])) > 1.15 * Math.max(dd(P[0], P[1]), dd(P[3], P[2]))) CT.rot = 3;
      openEd();
    } catch (e) { console.warn(e); T0("تعذّرت قراءة الصورة — جرّب صورة أخرى", "err"); }
  };
  function openEd() {
    closeEd();
    const w = D.createElement("div"); w.id = "cd277"; w.className = "cd277";
    const l = (SIDES.find(x => x[0] == CT.sd) || [])[1] || "";
    w.innerHTML = `<div class="cb" role="dialog" aria-modal="true"><h3>${E(l)}</h3>
<p class="msg">${CT.auto != "full" ? "قُصّت الصورة تلقائياً على حدود البطاقة. تأكّد أن الدوائر الأربع على زوايا البطاقة تماماً، وإن لم تكن فاسحبها إليها." : "لم تتضح حدود البطاقة تلقائياً — اسحب الدوائر الأربع إلى زوايا البطاقة."}</p>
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
      const r = await api({ a: "card277", side: CT.sd, data: d, kind: ps.kind, key: ps.key, phone: ps.phone });
      if (r && r.ok) {
        const id = String(r.v || "").split("|")[0]; if (id) PREV[id] = d;
        ps.b.profile = ps.b.profile || {}; ps.b.profile["c277" + CT.sd] = r.v; if (r.pu) ps.b.pu = r.pu;
        on(psKeep); closeEd(); T0("حُفظت الصورة ✓");
        on(pfDraft); on(prender);
        setTimeout(() => { const el = D.getElementById("c277box"); if (el && need().length) el.scrollIntoView({ block: "center" }); }, 60);
        return;
      }
      T0(r && r.err == "many" ? "محاولات رفع كثيرة — حاول بعد ساعة" : on(() => errTxt(r)) || "تعذّر الرفع", "err");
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
  W.rv277n = () => { if (RV == null) return null; if (!RV) return { c: "متوقفة" }; const o = stats(); return { c: AD(o.fullN) + " من " + AD(o.n) + " أكملوا", hot: false }; };
  const secOrd = s => { const L = (typeof SN != "undefined" && Array.isArray(SN)) ? SN : []; const i = L.indexOf(s); return i < 0 ? (s == "المدرسون والموظفون" ? 9998 : 999) : i; };
  let FIL = "ed";
  const OPEN = new Set(), SHUT = new Set();
  const DS = { ed: "عدّلوا معلوماتهم: من راجع معلوماته وغيّر فيها شيئاً، ويظهر جنب كل اسم ما غيّره وتاريخه.", nc: "راجعوا بدون تعديل: من راجع معلوماته وضغط «حفظ المعلومات» دون أن يغيّر شيئاً.", nw: "أكملوا معلوماتهم لأول مرة: من لم تكن معلوماته مكتملة سابقاً وأكملها الآن.", miss: "لم يكملوا بعد: من بقي عليه شيء، ويظهر جنب كل اسم ما ينقصه (المراجعة، الصورة، المستمسكات).", full: "أكملوا كل شيء: من راجع معلوماته ورفع صورته الشخصية وصور المستمسكات الثلاث." };
  W.rv277t = el => { const k = el.getAttribute("data-s"); if (el.open) { OPEN.add(k); SHUT.delete(k); } else { OPEN.delete(k); SHUT.add(k); } };
  const keepScroll = f => { const sc = D.getElementById("scr"), t = sc ? sc.scrollTop : (W.scrollY || 0); f(); const back = () => { if (sc) { if (Math.abs(sc.scrollTop - t) > 2) sc.scrollTop = t; } else if (Math.abs((W.scrollY || 0) - t) > 2) W.scrollTo(0, t); }; back(); requestAnimationFrame(back); setTimeout(back, 120); };
  function html() {
    if (RV == null) return `<div class="box">${RVE ? `تعذّر التحميل — <button class="btn ghost" onclick="rv277r()">إعادة المحاولة</button>` : "جارٍ التحميل…"}</div>`;
    const o = stats(), LB = labels();
    const top = Object.entries(o.fld).sort((a, b) => b[1] - a[1]).slice(0, 10);
    const ctl = RV ? `<div class="banner good277">الحملة شغّالة منذ ${fmt(RV)} — الحسابات غير المكتملة مغلقة التبويبات. <button class="btn ghost sm" onclick="rv277on(0)">إيقاف الحملة وفتح التبويبات للجميع</button></div>`
      : `<div class="banner warn">الحملة متوقفة — لا شيء مغلق الآن. <button class="btn sm" onclick="rv277on(1)">تشغيل الحملة الآن</button></div>`;
    const F = { ed: ["عدّلوا معلوماتهم", r => r.rv && !r.nw && r.ch.length], nc: ["راجعوا بدون تعديل", r => r.rv && !r.nw && !r.ch.length], nw: ["أكملوا معلوماتهم لأول مرة", r => r.rv && r.nw], miss: ["لم يكملوا بعد", r => !r.full], full: ["أكملوا كل شيء", r => r.full] };
    const L = o.rows.filter(F[FIL][1]).sort((a, b) => secOrd(a.s) - secOrd(b.s) || String(a.n).localeCompare(String(b.n), "ar"));
    const missTxt = r => [!r.rv ? "المراجعة" : "", !r.ph ? "الصورة الشخصية" : "", ...SIDES.filter(([sd]) => !r.cards.includes(sd)).map(([sd]) => SL[sd])].filter(Boolean).join("، ");
    const groups = {}; L.forEach(r => (groups[r.s] = groups[r.s] || []).push(r));
    return `<div class="d277">${ctl}
<div class="g274">
<div class="c274"><i>👥</i><b>${AD(o.n)}</b><span>حساب مسجّل</span></div>
<div class="c274"><i>✅</i><b>${AD(o.fullN)}</b><span>أكملوا كل شيء</span></div>
<div class="c274"><i>📝</i><b>${AD(o.rvN)}</b><span>راجعوا وحفظوا</span></div>
<div class="c274"><i>✏️</i><b>${AD(o.edN)}</b><span>عدّلوا معلوماتهم</span></div>
<div class="c274"><i>🪪</i><b>${AD(o.cardN)}</b><span>رفعوا المستمسكات الثلاثة</span></div>
<div class="c274"><i>⏳</i><b>${AD(o.n - o.fullN)}</b><span>لم يكملوا بعد</span></div>
</div>
${o.unreg ? `<div class="sub" style="margin:0 2px 10px">طلاب غير مسجّلين بالبوابة أصلاً: ${AD(o.unreg)} (يظهر لهم التنبيه أول ما يسجّلون).</div>` : ""}
${top.length ? `<div class="box"><h3>أكثر الحقول تعديلاً</h3>${top.map(([k, n]) => `<div class="r274"><span class="l">${E(LB[k] || k)}</span><div class="bk274"><span style="width:${Math.round(n / top[0][1] * 100)}%"></span></div><span class="n">${AD(n)}</span></div>`).join("")}</div>` : ""}
<div class="box"><h3 style="margin:0 0 4px">القوائم</h3><p class="hint" style="margin:0 0 8px">اضغط على أحد الأزرار لعرض قائمته في الأسفل مقسّمة حسب الشعبة:</p><div class="daytabs">${Object.entries(F).map(([k, [l, f]]) => `<button class="${FIL == k ? "on" : ""}" onclick="rv277f('${k}')">${l} (${AD(o.rows.filter(f).length)})</button>`).join("")}</div>
<div class="banner" style="margin:10px 0 6px">${E(DS[FIL])}</div>
<div class="tools"><button class="btn ghost sm" onclick="rv277p()">طباعة القائمة</button><button class="btn ghost sm" onclick="rv277r()">تحديث</button></div>
${Object.keys(groups).length ? Object.keys(groups).sort((a, b) => secOrd(a) - secOrd(b)).map(s => `<details class="m274" data-s="${E(s)}" ontoggle="rv277t(this)"${OPEN.has(s) || (Object.keys(groups).length <= 3 && !SHUT.has(s)) ? " open" : ""}><summary>${E(s)} — ${AD(groups[s].length)}</summary><div class="tw"><table><tr><th>ت</th><th class="l">الاسم</th><th class="l">${FIL == "miss" ? "الناقص" : FIL == "ed" ? "ما عدّله" : "التاريخ"}</th><th></th></tr>${groups[s].map((r, i) => `<tr><td>${AD(i + 1)}</td><td class="l">${E(r.n)}</td><td class="l sub">${FIL == "miss" ? E(missTxt(r)) : FIL == "ed" ? E(r.ch.map(k => LB[k] || k).join("، ")) + (r.at ? " — " + fmt(r.at) : "") : r.at ? fmt(r.at) : ""}</td><td>${r.cards.length ? `<button class="btn ghost sm" onclick="rv277v('${r.kind}','${E(r.key)}')">المستمسكات (${AD(r.cards.length)})</button>` : ""}</td></tr>`).join("")}</table></div></details>`).join("") : `<p class="muted">لا يوجد أحد في هذه القائمة.</p>`}
</div></div>`;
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
    const o = stats(), LB = labels();
    const F = { ed: r => r.rv && !r.nw && r.ch.length, nc: r => r.rv && !r.nw && !r.ch.length, nw: r => r.rv && r.nw, miss: r => !r.full, full: r => r.full };
    const TT = { ed: "الذين عدّلوا معلوماتهم", nc: "الذين راجعوا معلوماتهم بدون تعديل", nw: "الذين أكملوا معلوماتهم لأول مرة", miss: "الذين لم يكملوا معلوماتهم ومستمسكاتهم", full: "الذين أكملوا معلوماتهم ومستمسكاتهم" };
    const L = o.rows.filter(F[FIL]).sort((a, b) => secOrd(a.s) - secOrd(b.s) || String(a.n).localeCompare(String(b.n), "ar"));
    if (!L.length) return T0("القائمة فارغة");
    const col = FIL == "miss" ? "الناقص" : FIL == "ed" ? "الحقول المعدّلة" : "التاريخ";
    const rows = L.map((r, i) => [AD(i + 1), r.n, r.s, FIL == "miss" ? [!r.rv ? "المراجعة" : "", !r.ph ? "الصورة" : "", ...SIDES.filter(([sd]) => !r.cards.includes(sd)).map(([sd]) => SL[sd])].filter(Boolean).join("، ") : FIL == "ed" ? r.ch.map(k => LB[k] || k).join("، ") : (r.at ? fmt(r.at) : "")].map(v => ({ v })));
    try { const m = sheet137(TT[FIL], ["ت", "الاسم", "الصف والشعبة", col], rows, [0.5, 2.6, 1.5, 3], [6, 40, 24, 50], 0); if (typeof W.v202Exp == "function") await W.v202Exp("html", "مراجعة المعلومات", [m]); else await exportSheets("pdf", "مراجعة المعلومات", [m]); } catch (e) { console.error(e); T0("تعذّر تجهيز الطباعة", "err"); }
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
.vv277{display:grid;gap:12px}.vv277 figure{margin:0;display:grid;gap:4px}.vv277 figcaption{font-weight:700;font-size:14px}.vv277 img{width:100%;border-radius:8px;border:1px solid #dfe6e2;cursor:zoom-in}.vv277 .ld{padding:20px;text-align:center;color:#5b6b65;background:#f4f7f5;border-radius:8px}
`;
  D.head.appendChild(css);
})();
