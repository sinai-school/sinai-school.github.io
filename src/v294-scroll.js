/* v294 (2026-12-06، فيديو المستخدم: صفحة «مراجعة المعلومات» تنزل وتصعد وحدها):
   التحديث التلقائي للبيانات يعيد رسم القسم (render) فتقصر الصفحة لحظة ويرجع التمرير لأولها.
   بالكمبيوتر اللي يتمرّر هو body (مو #scr)، فالإرجاع القديم (v277b) ما چان يشتغل هناك.
   هسه: أي render بنفس القسم يرجّع مكان التمرير لكل حاوية (#scr، body، الصفحة) — والانتقال لقسم ثاني يبقى من الأول. */
(function () {
  "use strict";
  const W = window, D = document;
  const els = () => [D.getElementById("scr"), D.body, D.scrollingElement].filter((e, i, a) => e && a.indexOf(e) == i);
  const key = () => { try { return String(typeof cur != "undefined" ? cur : "") + "|" + (W.PPX273 || "") + "|" + (W.PPH273 ? 1 : 0) + "|" + (W.APIT || ""); } catch (e) { return ""; } };
  let busy = 0;
  const wrap = () => {
    if (typeof render != "function" || render._v294) return !!(typeof render == "function");
    const prev = render;
    const f = function () {
      if (busy) return prev.apply(this, arguments);
      const k0 = key(), S = els().map(e => [e, e.scrollTop]).filter(x => x[1] > 0);
      busy = 1; let r;
      try { r = prev.apply(this, arguments); } finally { busy = 0; }
      if (S.length && key() === k0) {
        const back = () => S.forEach(([e, t]) => { if (Math.abs(e.scrollTop - t) > 2 && e.scrollHeight - e.clientHeight >= t - 2) e.scrollTop = t; });
        back(); requestAnimationFrame(back); setTimeout(back, 150); setTimeout(back, 450);
      }
      return r;
    };
    f._v294 = 1;
    W.render = render = f;
    return true;
  };
  if (!wrap()) { let n = 0; const t = setInterval(() => { if (wrap() || ++n > 40) clearInterval(t); }, 250); }
  /* إذا سكربت ثاني لفّ render بعدين، نلفّه من جديد */
  setInterval(() => { try { if (typeof render == "function" && !render._v294) wrap(); } catch (e) { } }, 3000);
})();
