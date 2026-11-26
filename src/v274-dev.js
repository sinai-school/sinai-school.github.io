/* v274 (27 Nov 2026، طلب المستخدم: «شلون أعرف كم واحد محمّل التطبيق» ← وافق على الصورة التوضيحية):
   (١) داخل التطبيق (أندرويد/آيفون): كل جهاز له رقم ثابت (localStorage dev274id) ويبلّغ الخادم مرة باليوم
       أو لما يتغيّر صاحب الحساب (طالب/مدرس بالبوابة، أو موظف بالنظام) — `a:"dev274"`.
   (٢) مدير النظام: مربع «أجهزة التطبيق» بقسم «حسابات وتبليغات البوابة» (مع مربعات v273):
       العدد الكلي، أندرويد/آيفون، طالب/مدرس وموظف، الطلاب حسب الصف، التثبيت الجديد آخر ٧ أيام،
       ومنو بعده ما ثبّت التطبيق (قائمة حسب الشعبة + طباعة). العدّ يبدأ من يوم النشر. */
(function () {
  "use strict";
  const W = window, D = document;
  const LG = k => { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const LS = (k, v) => { try { localStorage.setItem(k, v); } catch (e) { } };
  const AD = n => String(n).replace(/\d/g, d => "٠١٢٣٤٥٦٧٨٩"[d]);
  const E = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const UA = navigator.userAgent || "";

  /* ---------- (١) تبليغ الجهاز ---------- */
  if (/SinaiSchoolApp/.test(UA)) {
    const os = /SinaiIOS/.test(UA) ? "i" : "a";
    let id = LG("dev274id");
    if (!id || !/^[a-z0-9]{12,40}$/.test(id)) { id = ""; const a = new Uint8Array(12); try { crypto.getRandomValues(a); } catch (e) { for (let i = 0; i < 12; i++) a[i] = Math.random() * 256 | 0; } a.forEach(x => id += (x % 36).toString(36)); id = "d" + id + Date.now().toString(36); LS("dev274id", id); }
    let busy = 0;
    const ping = async () => {
      if (busy || typeof api != "function") return;
      let who = "", body = { a: "dev274", d: id, os }, url = "";
      try {
        if (typeof isStaff == "function" && isStaff() && typeof GX != "undefined" && GX.tok) { who = "m:" + (GX.u || ""); body.stf = GX.tok; url = GX.url; }
        else if (typeof PS != "undefined" && PS.b && PS.key && PS.phone) {
          who = PS.kind + ":" + PS.key;
          const c = typeof W.cred205 == "function" ? W.cred205() : { kind: PS.kind, key: PS.key, phone: PS.phone };
          body.kind = c.kind; body.key = c.key; body.phone = c.phone;
          url = typeof apiURL == "function" ? apiURL() : "";
        }
        if (!url) url = typeof apiURL == "function" ? apiURL() : (typeof GX != "undefined" ? GX.url : "");
      } catch (e) { }
      if (!url) return;
      const last = +(LG("dev274t") || 0), sig = who;
      if (LG("dev274w") === sig && Date.now() - last < 20 * 3600e3) return;
      busy = 1;
      try { const r = await api(body, url); if (r && r.ok) { LS("dev274w", sig); LS("dev274t", String(Date.now())); } } catch (e) { }
      busy = 0;
    };
    setTimeout(ping, 6000); setInterval(ping, 60000);
  }

  /* ---------- (٢) مربع مدير النظام ---------- */
  let DV = null; try { DV = JSON.parse(LG("dev274c") || "null"); } catch (e) { }
  let LOADING = 0, ERR = 0, SHOW = 0;
  const call = async () => {
    if (LOADING) return; LOADING = 1; ERR = 0;
    try {
      let r;
      if (typeof APIK != "undefined" && APIK && APIK.secret) r = await api({ a: "admin", secret: APIK.secret, op: "devs274" }, APIK.url);
      else r = await api({ a: "admin", secret: "own:" + GX.tok, op: "devs274" }, GX.url);
      if (r && r.ok) { DV = { rows: r.rows || [], at: Date.now() }; try { localStorage.setItem("dev274c", JSON.stringify(DV)); } catch (e) { } }
      else ERR = 1;
    } catch (e) { ERR = 1; }
    LOADING = 0;
    try { if (typeof cur != "undefined" && cur === "pp") { if (W.PPX273 === "dev") box(); else tileN(); } } catch (e) { }
  };
  const grade = s => String(s || "").split(/\s+/)[0] || "";
  const stu = () => { try { return typeof STA == "function" ? STA() : []; } catch (e) { return []; } };
  function stats() {
    const R = (DV && DV.rows) || [];
    const o = { n: R.length, a: 0, i: 0, s: 0, t: 0, g: {}, d7: [], keys: new Set() };
    const S = stu(), byId = {}; S.forEach(x => byId[x.id] = x);
    R.forEach(r => {
      if (r[0] === "i") o.i++; else o.a++;
      if (r[1] === "s") { o.s++; o.keys.add(r[2]); const x = byId[r[2]]; if (x) { const g = grade(x.s); o.g[g] = (o.g[g] || 0) + 1; } }
      else if (r[1] === "t" || r[1] === "m") o.t++;
    });
    const day = 864e5, t0 = new Date(); t0.setHours(0, 0, 0, 0);
    for (let k = 6; k >= 0; k--) { const a = t0.getTime() - k * day, b = a + day; o.d7.push({ d: new Date(a), n: R.filter(r => r[3] >= a && r[3] < b).length }); }
    o.miss = S.filter(x => !o.keys.has(x.id));
    return o;
  }
  const tileN = () => { const t = D.querySelector("#main .t273[data-k='dev'] .c"); if (t && DV) t.textContent = AD(DV.rows.length) + " جهاز"; };
  W.dev274n = () => DV ? DV.rows.length : null;
  const DN = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
  function html() {
    if (!DV) return `<div class="box">${LOADING ? "جارٍ تحميل أعداد الأجهزة…" : ERR ? "تعذّر تحميل الأعداد — <button class=\"btn ghost\" onclick=\"dev274r()\">إعادة المحاولة</button>" : "جارٍ تحميل أعداد الأجهزة…"}</div>`;
    const o = stats(), G = ["الرابع", "الخامس", "السادس"], mx = Math.max(1, ...G.map(g => o.g[g] || 0)), m7 = Math.max(1, ...o.d7.map(x => x.n));
    const secs = {}; o.miss.forEach(x => (secs[x.s] = secs[x.s] || []).push(x));
    const SL = Object.keys(secs).sort((a, b) => { try { const L = (typeof SN != "undefined" && Array.isArray(SN)) ? SN : null; if (L) return L.indexOf(a) - L.indexOf(b); } catch (e) { } return a.localeCompare(b, "ar"); });
    return `<div class="d274">
<div class="sub" style="margin:0 2px 10px">كل جهاز يُحسب مرة واحدة، والعدّ بدأ من ٢٧‏/‏١١‏/‏٢٠٢٦ — من ثبّت قبل ذلك يُحسب عند أول فتح للتطبيق. ${LOADING ? "(جارٍ التحديث…)" : ""}</div>
<div class="big274"><b>${AD(o.n)}</b><span>جهاز ثبّت التطبيق</span></div>
<div class="g274">
<div class="c274"><i>🤖</i><b>${AD(o.a)}</b><span>أندرويد</span></div>
<div class="c274"><i>🍎</i><b>${AD(o.i)}</b><span>آيفون</span></div>
<div class="c274"><i>🎓</i><b>${AD(o.s)}</b><span>طالب</span></div>
<div class="c274"><i>👨‍🏫</i><b>${AD(o.t)}</b><span>مدرس وموظف</span></div>
</div>
<div class="box"><h3>الطلاب حسب الصف</h3>${G.map(g => `<div class="r274"><span class="l">${g}</span><div class="bk274"><span style="width:${Math.round((o.g[g] || 0) / mx * 100)}%"></span></div><span class="n">${AD(o.g[g] || 0)}</span></div>`).join("")}
<div class="sub" style="margin-top:6px">الأجهزة التي لم يُسجَّل فيها دخول بعد لا تُحسب ضمن الطلاب أو المدرسين: ${AD(Math.max(0, o.n - o.s - o.t))}</div></div>
<div class="box"><h3>تثبيت جديد — آخر ٧ أيام</h3><div class="days274">${o.d7.map(x => `<div><small>${AD(x.n)}</small><i style="height:${Math.max(3, Math.round(x.n / m7 * 70))}px"></i>${DN[x.d.getDay()]}</div>`).join("")}</div></div>
<div class="box"><h3>من لم يثبّت التطبيق بعد؟ (${AD(o.miss.length)} طالباً)</h3>
<div class="tools"><button class="btn" onclick="dev274p()">طباعة القائمة</button><button class="btn ghost" onclick="dev274r()">تحديث الأعداد</button></div>
${SL.map(s => `<details class="m274"><summary>${E(s)} — ${AD(secs[s].length)}</summary><ol>${secs[s].map(x => `<li>${E(x.n)}</li>`).join("")}</ol></details>`).join("") || "<p>✓ كل الطلاب ثبّتوا التطبيق</p>"}
</div></div>`;
  }
  function box() {
    const m = D.getElementById("main"); if (!m) return;
    let el = m.querySelector(".d274w");
    if (!el) { el = D.createElement("div"); el.className = "d274w"; const bb = m.querySelector(".b273"); if (bb) bb.after(el); else m.appendChild(el); }
    el.innerHTML = html();
  }
  W.dev274r = () => { call(); box(); };
  W.dev274p = async () => {
    const o = stats(); if (!o.miss.length) return;
    try {
      const L0 = (typeof SN != "undefined" && Array.isArray(SN)) ? SN : []; const ix = s => { const i = L0.indexOf(s); return i < 0 ? 999 : i; }; const L = o.miss.slice().sort((a, b) => ix(a.s) - ix(b.s) || String(a.s).localeCompare(String(b.s), "ar"));
      const rows = L.map((x, i) => [AD(i + 1), x.n, x.s].map(v => ({ v })));
      const m = sheet137("الطلاب الذين لم يثبّتوا تطبيق المدرسة", ["ت", "اسم الطالب", "الصف والشعبة"], rows, [0.5, 3, 1.6], [6, 50, 26], 0);
      if (typeof W.v202Exp == "function") await W.v202Exp("html", "لم يثبتوا التطبيق", [m]); else await exportSheets("pdf", "لم يثبتوا التطبيق", [m]);
    } catch (e) { console.error(e); try { toast("تعذّر تجهيز الطباعة", "err"); } catch (e2) { } }
  };
  /* يشتغل بعد تحويل v273: إذا المختار «dev» نشيل كل شي غير الشريط ونحط المربع */
  if (typeof render === "function") {
    const _r = render;
    W.render = render = function () {
      const r = _r.apply(this, arguments);
      try {
        if (cur === "pp" && W.GXOWN) {
          const m = D.getElementById("main");
          if (W.PPX273 === "dev" && m && m.querySelector(".b273")) {
            const vh = [...m.children].find(e => e.classList && e.classList.contains("vh"));
            [...m.children].forEach(e => { if (e.tagName !== "NAV" && e !== vh && !e.classList.contains("b273")) e.remove(); });
            box(); if (!SHOW || !DV || Date.now() - DV.at > 60e3) { SHOW = 1; call(); }
          } else if (m && W.PPH273) {
            tileN(); if (!LOADING && (!DV || Date.now() - DV.at > 5 * 60e3)) call();
          }
          if (W.PPX273 !== "dev") SHOW = 0;
        }
      } catch (e) { console.warn("v274", e); }
      return r;
    };
  }
  const css = D.createElement("style"); css.id = "css274";
  css.textContent = `
.big274{background:#1f5f4e;color:#fff;border-radius:16px;padding:16px;text-align:center;margin-bottom:12px}
.big274 b{font-size:40px;display:block;line-height:1.2}.big274 span{font-size:14px;opacity:.9}
.g274{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-bottom:12px}
@media(max-width:700px){.g274{grid-template-columns:1fr 1fr}}
.c274{background:#fff;border:1px solid #e3e0d6;border-radius:14px;padding:12px;text-align:center}
.c274 i{font-style:normal;font-size:24px;display:block}.c274 b{font-size:24px;display:block}.c274 span{font-size:13px;color:#5f6763}
.r274{display:flex;align-items:center;gap:8px;margin:7px 0;font-size:14px}
.r274 .l{width:70px}.r274 .bk274{flex:1;height:12px;min-height:0;padding:0;margin:0;border:0;background:#eef0ec;border-radius:6px;overflow:hidden;display:block}.r274 .bk274 span{display:block;height:100%;background:#1f5f4e;border-radius:6px}
.r274 .n{width:40px;text-align:left;font-weight:700}
.days274{display:flex;align-items:flex-end;gap:6px;min-height:110px}
.days274 div{flex:1;text-align:center;font-size:11px;color:#5f6763;display:flex;flex-direction:column;justify-content:flex-end;align-items:stretch}
.days274 div i{display:block;background:#c9a43a;border-radius:5px 5px 0 0;margin:2px 0 4px}
.days274 small{font-size:11px;color:#1d2b26;font-weight:700}
.m274{border:1px solid #e3e0d6;border-radius:10px;padding:6px 10px;margin:6px 0;background:#fff}
.m274 summary{cursor:pointer;font-weight:700}.m274 ol{margin:6px 0 2px;padding-inline-start:22px}
`;
  D.head.appendChild(css);
})();
