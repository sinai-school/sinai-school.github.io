/* ===== v214q (6 Nov 2026) — التحديث الفوري: النظام والبوابة والتطبيق يتحدثون وحدهم خلال ثواني بدون ما تطلع وترجع =====
   قبل: فحص التحديث (chk86) چان يشتغل بس بالنسخة المحفوظة (OFFLINE_COPY)، فالموقع والتطبيق ما يتحدثون إلا بعد فتحتين،
   وGitHub Pages يخلي index.html القديم بذاكرته لحد ١٠ دقايق فالفحص القديم يعلّم النسخة «مجرّبة» ويوكف.
   هسه: كل ٢٠ ثانية (وأول ما ترجع للصفحة) نفحص version.json، ننزّل الصفحة الجديدة (?t= حتى ما تجي القديمة)،
   نحطها بذاكرة sw، ونعيد التحميل أول ما تكون مو دتكتب (المكان يرجع وحده من sessionStorage). بالتطبيق: SinaiApp.siteUpdate. */
(function () {
  "use strict";
  const W = window, D = document;
  if (!/^https?:/.test(location.protocol)) return;
  const CUR = W.APP_VER || "";
  if (!CUR) return;
  const same = (a, b) => !!a && !!b && (a == b || a.indexOf(b + "-") == 0 || b.indexOf(a + "-") == 0);
  /* v285: «البوابة ترجع للتحديث القديم» — GitHub Pages يخدم من أكثر من خادم (CDN) وبعضها يبقى على النسخة القديمة دقائق بعد النشر،
     فچان أي رد قديم (version.json أو index.html) يُعتبر «تحديث» لأنه مختلف عن الحالي، وينكتب فوق الجديد بالجهاز ويعيد التحميل للقديم.
     هسه نقبل بس نسخة أحدث فعلاً: الرقم بعد v ثم الحرف ثم الوقت بالنهاية (2k7v284b-12010012). */
  const vk = s => { const m = /v(\d+)([a-z]*)(?:-(\d+))?/.exec(String(s || "")); return m ? [+m[1], m[2] || "", +(m[3] || 0)] : null; };
  const newer = (a, b) => { if (!a) return false; if (!b) return true; if (same(a, b)) return false; const x = vk(a), y = vk(b); if (!x || !y) return a != b; if (x[0] != y[0]) return x[0] > y[0]; if (x[1] != y[1]) return x[1] > y[1]; const mx = Math.floor(x[2] / 1e6), my = Math.floor(y[2] / 1e6); if (mx - my > 6) return false; if (my - mx > 6) return true; return x[2] > y[2]; };
  W.__newer285 = newer;
  const app = () => { try { return !!(W.SinaiApp && W.SinaiApp.isApp && W.SinaiApp.isApp()); } catch (e) { return false; } };
  let busy = 0, ready = "", asked = "", lastAct = Date.now(), waitT = 0;
  ["pointerdown", "keydown", "input", "wheel", "touchstart"].forEach(t => D.addEventListener(t, () => { lastAct = Date.now(); }, { passive: true, capture: true }));

  const typing = () => {
    const a = D.activeElement;
    if (a && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable)) {
      if (a.isContentEditable || a.tagName == "SELECT" || String(a.value || "").length) return true;
    }
    return false;
  };
  const busyUI = () => {
    if (typing()) return true;
    try { if (W.__holdRL && W.__holdRL()) return true; } catch (e) { }
    if (D.querySelector("#av297, #lb206, .av207, #snd206, .prfb")) return true;          /* عارض صور / إرسال */
    if (D.querySelector('input[type=file]:focus')) return true;
    return false;
  };
  const reloadNow = () => {
    if (W.__rl214) return; W.__rl214 = 1;
    try { if (W.keep264) W.keep264(); } catch (e) { }                 /* v264: يحفظ مكان المستخدم (القسم، التبويب، الاختيارات، التمرير) */
    /* v289: قبل إعادة التحميل — الخانة المفتوحة تنحفظ (الكراس الإحصائي، الاستمارات، الكتب) وننتظر الحفظ يدخل طابور الإرسال */
    let w = 120;
    try { const a = D.activeElement; if (a && (a.isContentEditable || /^(INPUT|TEXTAREA)$/.test(a.tagName))) { a.blur(); w = 1500; } } catch (e) { }
    try { if (W.kr289Flush) { W.kr289Flush(); w = Math.max(w, 1500); } } catch (e) { }
    setTimeout(() => location.reload(), w);
  };
  /* v264 (بلاغ المستخدم: «الصفحة كل شوية تحمل وترجع للبداية»): ما نعيد تحميل صفحة ظاهرة تحت إيد المستخدم.
     الصفحة مخفية (طلع منها/سدّ التطبيق) ← التحديث فوراً؛ ظاهرة ← شريط صغير «تحديث جديد جاهز» بزر «تحديث الآن»،
     ويتطبّق وحده بس إذا ما أحد لمس الصفحة ١٠ دقائق. وبعد أي تحديث المكان يرجع كما هو (keep264). */
  let bar = null;
  const showBar = () => {
    if (bar || !D.body) return;
    bar = D.createElement("div"); bar.id = "upd264";
    bar.style.cssText = "position:fixed;left:12px;bottom:12px;z-index:99998;background:#14493f;color:#fff;border-radius:12px;padding:8px 12px;font:13px Tahoma,Arial;direction:rtl;box-shadow:0 4px 14px #0004;display:flex;gap:8px;align-items:center;max-width:calc(100vw - 24px)";
    bar.innerHTML = '<span>يتوفر تحديث جديد للنظام</span><button type="button" style="background:#c9a44c;color:#000;border:0;border-radius:8px;padding:5px 10px;font:inherit;font-weight:700;cursor:pointer">تحديث الآن</button><button type="button" aria-label="لاحقاً" style="background:transparent;color:#fff;border:0;font:inherit;cursor:pointer">لاحقاً</button>';
    const [b1, b2] = bar.querySelectorAll("button");
    b1.onclick = () => reloadNow(); b2.onclick = () => { bar.style.display = "none"; };
    D.body.appendChild(bar);
  };
  /* v281 (طلب المستخدم: «حتى لو عنده نسخة قديمة محفوظة، التحديث إجباري بدون ما يتدخل»):
     (١) أول ٤٥ ثانية من فتح الصفحة (فتح النسخة المحفوظة القديمة) ← التحديث فوراً ما دام ما يكتب؛
     (٢) version.json بيه force:1 ← التحديث أول ما يوقف عن اللمس ٥ ثوانٍ؛ (٣) غير ذلك دقيقتان بدون لمس.
     المكان والمكتوب يرجعون وحدهم بعد التحديث (keep264 + مسودات v262/v278). */
  const T0 = Date.now(); let FORCE = 0;
  /* v281e: إذا أعدنا التحميل لنفس النسخة مرتين خلال ١٠ دقائق وبعدها القديمة تنفتح (ذاكرة CDN)، ما نعيد بعد — يبقى الشريط فقط (منع حلقة إعادة تحميل) */
  const tries = () => { try { const [v, n, t] = (sessionStorage.getItem("rl281") || "").split("|"); return v == ready && Date.now() - (+t || 0) < 600000 ? +n || 0 : 0; } catch (e) { return 0; } };
  const reloadFor = () => { try { sessionStorage.setItem("rl281", ready + "|" + (tries() + 1) + "|" + Date.now()); } catch (e) { } reloadNow(); };
  const tryReload = () => {
    clearTimeout(waitT);
    if (!ready) return;
    if (tries() >= 2) { showBar(); return; }
    if (D.hidden) return reloadFor();
    /* v289 (بلاغ المستخدم: «جنت أعدّل بالكراس الإحصائي واتحدثت الصفحة وراح التعديل»): أقسام التعديل الطويل
       (الكراس الإحصائي، الاستمارات، الكتب، القيد العام، الدرجات) ما تنعاد وهي ظاهرة أبداً — الشريط بس، والتحديث لما يطلع منها أو يضغط «تحديث الآن». */
    const edv = typeof cur != "undefined" && /^(i|fx_|l|lt|lw|q|g|ar238|td|pedit)/.test(String(cur || ""));
    if (!busyUI() && !edv && (Date.now() - T0 < 45000 || (FORCE && Date.now() - lastAct > 5000) || Date.now() - lastAct > 120000)) return reloadFor();
    showBar();
    waitT = setTimeout(tryReload, FORCE ? 3000 : 15000);
  };

  async function chk(nat) {
    if (busy || W.__rl214 || navigator.onLine === false) return;
    busy = 1;
    try {
      const r = await fetch("version.json?t=" + Date.now(), { cache: "no-store" });
      if (!r.ok) return;
      const j = await r.json();
      if (!j || !j.v || !newer(j.v, CUR)) return;
      if (j.force) FORCE = 1;
      if (app()) {
        /* التطبيق الجديد: هو ينزّل الصفحة ويخزنها داخله، وبعدين ينادي __siteReady */
        try { if (W.SinaiApp.siteUpdate) { if (asked != j.v) { asked = j.v; W.SinaiApp.siteUpdate(); } return; } } catch (e) { }
        /* التطبيق القديم: الصفحة الجديدة تنحفظ داخله لما يرجع للواجهة وينادي __chkUpd — بس وقتها نعيد التحميل */
        if (!nat) return;
        let k = ""; try { k = sessionStorage.getItem("rl214") || ""; } catch (e) { }
        const [kv, kt] = k.split("|");
        if (kv == j.v && Date.now() - (+kt || 0) < 5000) return;
        try { sessionStorage.setItem("rl214", j.v + "|" + Date.now()); } catch (e) { }
        ready = j.v; tryReload(); return;
      }
      const pr = await fetch("index.html?t=" + Date.now(), { cache: "no-store" });
      if (!pr.ok) return;
      const t = await pr.text(), m = t.match(/window\.APP_VER="([^"]*)"/), nv = m ? m[1] : "";
      if (t.length < 2e5 || !nv || !newer(nv, CUR) || t.indexOf("</html>") < 0) return;   /* بعدها القديمة بالـCDN — نرجع نفحص بعد شوية */
      try {
        if (W.caches) {
          const c = await caches.open("sinai-app-v8"), mv = await c.match("__ver"), cv = mv ? await mv.text() : "";
          if (cv && !newer(nv, cv)) throw 0; /* الذاكرة بيها نفس النسخة أو أحدث */
          await c.put("index.html", new Response(t, { headers: { "Content-Type": "text/html; charset=utf-8" } }));
          await c.put("./", new Response(t, { headers: { "Content-Type": "text/html; charset=utf-8" } }));
          await c.put("__ver", new Response(nv));
        }
      } catch (e) { }
      try { const g = navigator.serviceWorker && await navigator.serviceWorker.getRegistration(); if (g) g.update(); } catch (e) { }
      ready = nv; tryReload();
    } catch (e) {
    } finally { busy = 0; }
  }
  /* التطبيق القديم (onResume) والـsw (upd204) ينادون هذا */
  W.__chkUpd = () => { if (ready) tryReload(); else chk(1); };
  W.__siteReady = v => { if (v && newer(v, CUR)) { ready = v; tryReload(); } };

  setTimeout(chk, 3000);
  /* v224: الفحص كل ٦ ثواني بدل ٢٠ (ملف version.json ٤٦ بايت من GitHub، ما ينحسب على حد Cloudflare) */
  setInterval(() => { if (!D.hidden) chk(); }, 6000);
  D.addEventListener("visibilitychange", () => { if (!D.hidden) { if (ready) tryReload(); else chk(); } else if (ready && tries() < 2) reloadFor(); });
  W.addEventListener("online", chk);
  W.addEventListener("focus", () => { if (!ready) chk(); });
})();
