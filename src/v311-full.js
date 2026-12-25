/* ===== v311 (2026-12-25، صور المستخدم: «وين الأسماء؟» — st001 بدل الاسم، درجات المدرسين فارغة، «جارٍ التحميل…» ما يخلص، والحالة «متصل») =====
   حارس: إذا النظام مفتوح والطلاب/الإعدادات/الملاك مو موجودين بالجهاز ← سحب كامل من الخادم فوراً (بدون انتظار heal302 — ٣ ساعات)،
   مع شريط يوضّح إن البيانات تتحمّل، ويعيد المحاولة لحد ما تكتمل. الفحص الأصلي (okFull311) بغلاف gxCall في v207-core. */
(function () {
  "use strict";
  const W = window, D = document, G = n => { try { return (0, eval)(n); } catch (e) { return undefined; } };
  let busy = 0, next = 0, miss = 0, bar = null;
  const full = g => { try { return !!W.okFull311 && W.okFull311([...g.M].map(([p, e]) => ({ p, d: e && e.d ? 1 : 0 }))); } catch (e) { return true; } };
  const show = t => {
    if (!t) { if (bar) { bar.remove(); bar = null; } return; }
    if (!bar) {
      bar = D.createElement("div"); bar.id = "full311"; bar.setAttribute("role", "status");
      bar.style.cssText = "position:fixed;left:12px;right:12px;bottom:calc(86px + env(safe-area-inset-bottom));margin:auto;max-width:440px;z-index:99980;background:#8a6100;color:#fff;border-radius:12px;padding:9px 14px;font:14px Tahoma,Arial;text-align:center;direction:rtl;box-shadow:0 3px 10px #0003";
      D.body.appendChild(bar);
    }
    if (bar.textContent != t) bar.textContent = t;
  };
  async function tick() {
    const g = G("GX");
    if (!g || !g.on || !g.M || (D.getElementById("app") || {}).hidden) { miss = 0; show(""); return; }
    if (full(g)) { miss = 0; next = 0; show(""); return; }
    if (++miss < 2) return;
    show(navigator.onLine === false ? "بيانات المدرسة غير مكتملة على هذا الجهاز — تُحمَّل فور عودة الإنترنت" : "جارٍ تحميل أسماء الطلاب والمدرسين…");
    if (busy || D.hidden || navigator.onLine === false || Date.now() < next) return;
    busy = 1;
    try {
      const r = await G("gxCall")({ op: "get", since: 0, fresh: 1 });
      if (r && r.ok) { g.rev = 0; await G("gxPoll")(); next = Date.now() + 5000; }
      else next = Date.now() + 15000;
    } catch (e) { next = Date.now() + 15000; } finally { busy = 0; }
  }
  setInterval(tick, 1500);
})();
