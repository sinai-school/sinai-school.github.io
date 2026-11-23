/* ===== v264 (2026-11-23، بلاغ المستخدم: «الصفحة كل شوية تحمل وترجع للبداية» + «طالب الانتساب بالغياب اليومي») =====
   ١) keep264: قبل أي إعادة تحميل (تحديث، التطبيق، sw) ينحفظ مكان المستخدم: القسم، تبويب البوابة، اختيارات «درجات طلابي»
      (المادة/الشعبة/نوع الدرجة)، ومكان التمرير — وبعد التحميل يرجع كما هو. (سياسة التحديث نفسها بـ src/v214q-upd.js)
   ٢) الغياب اليومي (V.a): طالب الانتساب ما يُسجَّل له حاضر/غائب/مجاز — مكتوب «طالب انتساب» بالأحمر، وينحسب بعدد الطلاب. */
(function () {
  const W = window, D = document, K = "st264";
  const on = f => { try { return f(); } catch (e) { } };

  /* ---------- ١) حفظ المكان ---------- */
  const scrollers = () => {
    const out = [], se = D.scrollingElement;
    if (se && se.scrollTop > 0) out.push(["@doc", se.scrollTop]);
    D.querySelectorAll("[id]").forEach(e => { if (e.scrollTop > 0 && e.scrollHeight > e.clientHeight + 4) out.push(["#" + e.id, e.scrollTop]); });
    return out.slice(0, 12);
  };
  W.keep264 = () => on(() => {
    const o = { t: Date.now(), sc: scrollers() };
    on(() => { if (typeof cur != "undefined") o.cv = cur; });
    on(() => { if (typeof PS != "undefined" && PS && PS.stage == "in") o.ps = { k: PS.key, tab: PS.tab }; });
    on(() => { const G = W.G202; if (G) o.g = { sj: G.sj || "", sec: G.sec || "", lbl: G.lbl || "", dx: G.dx || null }; });
    sessionStorage.setItem(K, JSON.stringify(o));
  });
  W.addEventListener("pagehide", () => W.keep264());

  let S = null; on(() => { S = JSON.parse(sessionStorage.getItem(K) || "null"); sessionStorage.removeItem(K); });
  if (S && Date.now() - (S.t || 0) < 10 * 60e3) {
    const t0 = Date.now(); let doneV = 0, doneP = 0;
    const scrollBack = () => setTimeout(() => (S.sc || []).forEach(([s, y]) => on(() => { const e = s == "@doc" ? D.scrollingElement : D.querySelector(s); if (e) e.scrollTop = y; })), 450);
    const iv = setInterval(() => {
      if (Date.now() - t0 > 25000 || (doneV && doneP)) return clearInterval(iv);
      on(() => {   /* الإدارة: القسم يرجع من v41 (cv)؛ هنا يرجع مكان التمرير */
        if (doneV) return;
        if (!S.cv) { doneV = 1; return; }
        const app = D.getElementById("app");
        if (typeof cur != "undefined" && cur == S.cv && app && !app.hidden) { doneV = 1; scrollBack(); }
      });
      on(() => {   /* البوابة: التبويب واختيارات الدرجات */
        if (doneP) return;
        if (!S.ps) { doneP = 1; return; }
        if (typeof PS == "undefined" || !PS || PS.stage != "in") return;
        doneP = 1; if (PS.key != S.ps.k) return;
        if (S.ps.tab) PS.tab = S.ps.tab;
        if (S.g && W.G202) Object.assign(W.G202, { sj: S.g.sj, sec: S.g.sec, lbl: S.g.lbl }, S.g.dx ? { dx: S.g.dx } : {});
        if (typeof prender == "function") prender();
        scrollBack();
      });
    }, 300);
  }

  /* ---------- ٢) الغياب اليومي: طالب الانتساب ---------- */
  const isI = s => on(() => typeof isInt == "function" && isInt(s)) || false;
  const esc2 = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const tag = '<span class="int264">طالب انتساب — لا يُسجَّل حضوره وغيابه</span>';
  on(() => { const st = D.createElement("style"); st.textContent = ".int264{color:#B00020;font-weight:700;font-size:.9em;white-space:nowrap}"; D.head.appendChild(st); });
  const hookA = () => {
    if (typeof V != "object" || !V || typeof V.a != "function" || V.a._v264) return !!(V && V.a && V.a._v264);
    const _a = V.a;
    V.a = function () {
      let h = _a.apply(this, arguments);
      on(() => {
        if (typeof STA != "function" || typeof AS == "undefined") return;
        const L = STA().filter(s => s.s == AS && isI(s));
        for (const s of L) {
          const id = String(s.id).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
          h = h.replace(new RegExp('<span class="att">(?:(?!</span>).)*?setA\\(\'' + id + '\'[\\s\\S]*?</span>', ""), tag);
        }
        if (L.length && typeof CURX == "object" && CURX && typeof CURX.body == "function" && !CURX.body._v264) {
          const _b = CURX.body, names = L.map(s => esc2(s.n));
          CURX.body = function () {
            let b = _b.apply(this, arguments);
            names.forEach(n => { b = b.split('<td class="l">' + n + '</td><td class="">حاضر</td>').join('<td class="l red">' + n + '</td><td class="red">طالب انتساب</td>'); });
            return b;
          };
          CURX.body._v264 = 1;
        }
      });
      return h;
    };
    V.a._v264 = 1;
    return true;
  };
  const hookSet = () => {
    if (typeof setA != "function" || setA._v264) return typeof setA == "function";
    const _s = setA;
    setA = function (id, v) {
      const s = on(() => (typeof ST != "undefined" ? ST : []).find(x => x.id == id));
      if (s && isI(s) && v) { on(() => toast("طالب انتساب — لا يُسجَّل حضوره وغيابه", "err")); return; }
      return _s.apply(this, arguments);
    };
    setA._v264 = 1; return true;
  };
  let n = 0; const iv2 = setInterval(() => { const a = hookA(), b = hookSet(); if ((a && b) || ++n > 120) clearInterval(iv2); }, 500);
})();
