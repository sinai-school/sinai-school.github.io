/* ===== v281e (30 Nov 2026، طلب المستخدم: «بدون إنترنت يشتغل بالكامل، وأي شي يضيفه المدرس أو الطالب ينضاف تلقائي بعد عودة الإنترنت حتى لو ضعيف جداً») =====
   البوابة: حفظ «معلوماتي» بدون إنترنت ينحفظ بالجهاز (صندوق q202) وينرسل وحده — نفس صندوق الدرجات والبلاغات والتبليغات وغياب الدروس.
   شارة صغيرة بأسفل الشاشة تبين عدد العمليات اللي تنتظر الإرسال، وتختفي أول ما تنرسل. */
(function () {
  "use strict";
  const W = window, D = document;
  const nidOf = (k, key) => { try { return (typeof nid133K == "function" && typeof lsG == "function") ? (lsG(nid133K(k, key)) || "") : ""; } catch (e) { return ""; } };
  W.pfQ281 = function (info) {
    try {
      if (typeof W.v202QAdd != "function" || typeof PS == "undefined" || !PS.key) return false;
      W.v202QAdd({ a: "save", kind: PS.kind, key: PS.key, phone: PS.phone, nid: nidOf(PS.kind, PS.key), info, rv277: 1, cid: Date.now().toString(36) });
      PS.b.profile = Object.assign({}, PS.b.profile || {}, info); PS.b.status = "new"; PS.edit = 0;
      try { psKeep(); } catch (e) { }
      try { lsS(pfDK(), null); } catch (e) { }
      toast("حُفظت معلوماتك على جهازك وستُرسل تلقائياً فور عودة الشبكة");
      try { prender(); } catch (e) { }
      return true;
    } catch (e) { return false; }
  };
  /* شارة «بانتظار الإرسال» بالبوابة */
  let chip = null;
  const tick = () => {
    try {
      const n = typeof W.v202QLen == "function" ? W.v202QLen() : 0;
      const inPortal = typeof PS != "undefined" && PS && PS.key && PS.stage == "in";
      if (!n || !inPortal) { if (chip) chip.style.display = "none"; return; }
      if (!chip) {
        chip = D.createElement("div"); chip.id = "q281";
        chip.style.cssText = "position:fixed;right:12px;bottom:78px;z-index:99990;background:#8a6100;color:#fff;border-radius:12px;padding:6px 12px;font:13px Tahoma,Arial;direction:rtl;box-shadow:0 3px 10px #0003;cursor:pointer;max-width:calc(100vw - 24px)";
        chip.onclick = () => { try { W.v202QRun && W.v202QRun(); } catch (e) { } };
        D.body.appendChild(chip);
      }
      const ar = x => String(x).replace(/\d/g, d => "٠١٢٣٤٥٦٧٨٩"[d]);
      chip.textContent = "⏳ " + ar(n) + (n == 1 ? " عملية" : " عمليات") + " بانتظار الإنترنت — تُرسل تلقائياً";
      chip.style.display = "";
    } catch (e) { }
  };
  setInterval(tick, 2500); setTimeout(tick, 1500);
})();

/* ===== v281e (٢): نظام الإدارة ينفتح بدون إنترنت =====
   قبل: فتح النظام بدون إنترنت يطلع شاشة الدخول «تعذّر الاتصال بخادم المدرسة» حتى لو الجهاز بيه نسخة كاملة،
   فالتعديلات المحفوظة بالجهاز تبقى معلّقة لحد ما يرجع الإنترنت ويدخل من جديد.
   هسه: الدخول المحفوظ (نفس الجهاز ونفس المستخدم) إذا ما وصل الخادم ← النظام ينفتح من النسخة المحفوظة (IndexedDB gx_<user>)،
   والتعديلات تنحفظ بطابور الحفظ (v208) وتنرسل وحدها أول ما يرجع الإنترنت؛ الجلسة تتجدد وحدها (gxRelogin). */
(function () {
  "use strict";
  const W = window, LK = "stf281";
  const hasCache = async u => { try { const c = W.IDB207 && await W.IDB207.get("gx_" + u); return !!(c && c.docs && c.rev); } catch (e) { return false; } };
  async function offOpen(body) {
    let s = null; try { s = JSON.parse(localStorage.getItem(LK) || "null"); } catch (x) { }
    let saved = null; try { saved = JSON.parse(localStorage.getItem("stf") || "null"); } catch (x) { }
    /* v302: يكفي نفس المستخدم ونفس كلمة المرور المحفوظة (h) — حتى لو انكتبت باليد بشاشة الدخول */
    const same = saved && saved.u == body.u && saved.h == body.h;
    if (s && s.u == body.u && s.acc && same && await hasCache(s.u)) {
      W.__off281 = 1;
      setTimeout(() => { try { setSync("off", "يعمل من النسخة المحفوظة — التعديلات تُحفظ على جهازك وتُرسل تلقائياً"); } catch (x) { } }, 300);
      return { ok: 1, tok: s.tok, acc: s.acc, off281: 1 };
    }
    return null;
  }
  const hook = () => {
    if (typeof W.api != "function" || W.api.v281) return !!(W.api && W.api.v281);
    const _api = W.api;
    const f = async function (body) {
      const isLogin = body && body.a == "stf" && body.op == "login";
      try {
        const r = await _api.apply(this, arguments);
        if (isLogin && r && r.ok && r.tok) { try { localStorage.setItem(LK, JSON.stringify({ u: body.u, tok: r.tok, acc: r.acc || null, at: Date.now() })); } catch (e) { } W.__off281 = 0; }
        /* v302: الخادم نفسه متوقف مؤقتاً (حد Cloudflare اليومي، err:"server") — نفس حالة «بدون إنترنت»: يفتح من النسخة المحفوظة */
        if (isLogin && r && r.err == "server") { const o = await offOpen(body); if (o) return o; }
        return r;
      } catch (e) {
        if (isLogin && e && (e.code == "net" || e.code == "server" || /server|D1_ERROR|5\d\d/.test(String(e && e.message || "")))) {
          const o = await offOpen(body); if (o) return o;
        }
        throw e;
      }
    };
    f.v281 = 1; api = f; W.api = f;
    return true;
  };
  if (!hook()) { const t = setInterval(() => { if (hook()) clearInterval(t); }, 50); setTimeout(() => clearInterval(t), 8000); }
  /* لما يرجع الإنترنت: يرجّع حالة «متصل» ويرسل الطابور فوراً */
  const back = () => {
    if (!W.__off281) return;
    try { if (typeof gxRelogin == "function" && typeof GX != "undefined" && GX.on) gxRelogin().then(ok => { if (ok == 1) { W.__off281 = 0; try { setSync("ok", "متصل — بيانات المدرسة"); } catch (e) { } try { if (typeof gxFlush120 == "function") gxFlush120(); } catch (e) { } try { gxPoll && gxPoll(); } catch (e) { } } }); } catch (e) { }
  };
  /* الدخول التلقائي يشتغل قبل هذا السكربت (أول تحميل الصفحة) — إذا فشل لأن ماكو إنترنت نعيده وحده بعد ما يتركّب الغلاف */
  const retry = () => {
    try {
      if (typeof GX == "undefined" || GX.on || typeof stfLogin != "function") return;
      const er = document.getElementById("lgerr"); if (!er || !/تعذّر الاتصال|لا يوجد إنترنت|الإنترنت ضعيف/.test(er.textContent || "")) return;
      let sv = null; try { sv = JSON.parse(localStorage.getItem("stf") || "null"); } catch (e) { }
      if (sv && sv.u && sv.h && !W.__rt281) { W.__rt281 = 1; Promise.resolve(stfLogin(sv)).finally(() => { W.__rt281 = 0; }); }
    } catch (e) { }
  };
  setTimeout(retry, 700); setTimeout(retry, 2500); setInterval(retry, 12000);
  W.addEventListener("online", () => setTimeout(retry, 500));
  W.addEventListener("online", () => setTimeout(back, 800));
  setInterval(back, 15000);
})();
