/* v273 (26 Nov 2026، طلب المستخدم مع صورة: «رتبلي البوابة — صايره هوسة»، واعتمد التصميم الأول):
   قسم «حسابات وتبليغات البوابة» (V.pp):
   - أول ما ينفتح القسم: مربعات بثلاث مجاميع (الحسابات / التواصل / الدرجات) بدل أزرار التبويب المتلاصقة.
   - الضغط على مربع: يفتح ذاك الجزء بس، وفوقه زر «رجوع لكل الأقسام» وشريط صغير للتنقل.
   - صندوق «تكليف مدرس»، و«بيانات الطلاب لنظام EMIS»، و«تبليغات المدرسين للطلاب» صار كل واحد بمربعه (چانوا يطلعون بكل تبويب).
   التحويل يصير على الصفحة بعد الرسم (غلاف render) — محتوى كل تبويب ودواله ما تغيّرت. */
(function () {
  "use strict";
  if (typeof render !== "function" || typeof view !== "function") return;
  const W = window, D = document;
  W.PPH273 = 1; W.PPX273 = "";
  const TL = {
    a: ["👥", "حسابات الطلاب والمدرسين", "الحسابات"],
    p: ["🖼️", "الصور والمعلومات الجديدة", "الصور والمعلومات"],
    u: ["⏳", "غير المسجلين", "غير المسجلين"],
    emis: ["🗂️", "بيانات الطلاب لـ EMIS", "بيانات EMIS"],
    dev: ["📱", "أجهزة التطبيق", "أجهزة التطبيق"],
    rv: ["🪪", "مراجعة المعلومات والمستمسكات", "مراجعة المعلومات"],
    n: ["📢", "التبليغات", "التبليغات"],
    r: ["💬", "البلاغات", "البلاغات"],
    tg: ["📝", "درجات المدرسين", "درجات المدرسين"],
    rel: ["✅", "اعتماد النتائج", "اعتماد النتائج"],
    ga: ["🤝", "تكليف مدرس بإدخال درجات", "تكليف مدرس"],
    tn: ["📎", "تبليغات المدرسين للطلاب", "تبليغات المدرسين"]
  };
  const GR = [["الحسابات", ["rv", "a", "p", "u", "emis", "dev"]], ["التواصل", ["n", "r"]], ["الدرجات", ["tg", "rel", "ga", "tn"]]];
  const SUB = { rv: "من راجع ومن عدّل", dev: "من ثبّت التطبيق", n: "إرسال ومتابعة", tg: "حسب المدرس", rel: "قبل وصولها للطالب", ga: "لشعبة غير مسندة له", tn: "مع مرفقاتها" };
  const EXTRA = { emis: 1, ga: 1, tn: 1, dev: 1, rv: 1 };
  const AD = n => String(n).replace(/\d/g, d => "٠١٢٣٤٥٦٧٨٩"[d]);
  const E = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const h3 = (el, re) => { const h = el.querySelector("h3"); return h && re.test(h.textContent); };
  const isEmis = el => el.classList && el.classList.contains("box") && h3(el, /بيانات الطلاب لنظام EMIS/);
  const isTn = el => el.classList && el.classList.contains("box") && h3(el, /تبليغات المدرسين للطلاب/);
  const isGa = el => el.classList && el.classList.contains("ga246");

  /* الدخول للقسم من مكان ثاني يفتح المربعات */
  const _view = view;
  W.view = view = function (v) { try { if (v === "pp" && cur !== "pp") { W.PPH273 = 1; W.PPX273 = ""; } } catch (e) { } return _view.apply(this, arguments); };
  W.pp273 = k => {
    W.PPH273 = 0;
    if (EXTRA[k]) { W.PPX273 = k; if (k === "ga" || k === "tn") APIT = "tg"; }
    else { W.PPX273 = ""; APIT = k; }
    try { _rr48(); } catch (e) { render(); }
    const s = D.getElementById("scr"); try { (s || W).scrollTo(0, 0); } catch (e) { }
  };
  W.pp273home = () => { W.PPH273 = 1; W.PPX273 = ""; try { _rr48(); } catch (e) { render(); } const s = D.getElementById("scr"); try { (s || W).scrollTo(0, 0); } catch (e) { } };

  function info(m) {
    /* الأرقام من أزرار التبويب الأصلية: «الحسابات (٤٨٥)»، «الصور والمعلومات (١٠ جديد)»… */
    const o = {};
    m.querySelectorAll(".daytabs button[onclick*='APIT=']").forEach(b => {
      const k = ((b.getAttribute("onclick") || "").match(/APIT='([^']+)'/) || [])[1]; if (!k) return;
      const t = b.textContent, c = (t.match(/\(([^)]*)\)/) || [])[1] || "";
      o[k] = { c, hot: (k === "p" && /جديد/.test(c)) || (k === "r" && !!c) };
    });
    /* v305: الأرقام اللي تعتمد على قائمة الطلاب ما تنعرض قبل ما توصل (چانت تطلع ٠ ثم تتغيّر) */
    if (!stuOk305()) { const L = { c: "جارٍ التحميل…" }; o.u = L; o.emis = L; o.rv = L; wait305(); return o; }
    try { if (typeof STA === "function") o.emis = { c: AD(STA().length) }; } catch (e) { }
    try { const n = typeof W.dev274n === "function" ? W.dev274n() : null; if (n != null) o.dev = { c: AD(n) + " جهاز" }; } catch (e) { }
    try { const x = typeof W.rv277n === "function" ? W.rv277n() : null; if (x) o.rv = x; } catch (e) { }
    try { const g = typeof W.GA246 === "function" ? W.GA246() : null; if (g && g.length) o.ga = { c: AD(g.length) + " تكليف" }; } catch (e) { }
    return o;
  }
  const stuOk305 = () => { try { return typeof STA === "function" && STA().length > 0; } catch (e) { return false; } };
  let T305 = 0;
  /* لما توصل قائمة الطلاب نعيد الرسم مرة وحدة حتى تطلع الأرقام الصحيحة */
  function wait305() {
    if (T305) return;
    T305 = setInterval(() => {
      if (typeof cur === "undefined" || cur !== "pp") { clearInterval(T305); T305 = 0; return; }
      if (!stuOk305()) return;
      clearInterval(T305); T305 = 0;
      try { _rr48(); } catch (e) { try { render(); } catch (e2) { } }
    }, 700);
  }
  function tiles(o) {
    return GR.map(([g, ks]) => `<div class="g273h">${g}</div><div class="g273">` + ks.map(k => {
      const t = TL[k], x = o[k] || {}, c = x.c || SUB[k] || "";
      return `<button class="t273${x.hot ? " hot" : ""}" data-k="${k}" onclick="pp273('${k}')"><span class="ic">${t[0]}</span><b>${t[1]}</b>${c ? `<span class="c${x.hot ? " n" : ""}">${E(c)}</span>` : ""}</button>`;
    }).join("") + `</div>`).join("");
  }
  function bar(o, on) {
    const ks = GR.flatMap(g => g[1]);
    return `<div class="b273"><button class="bk273" onclick="pp273home()">→ رجوع لكل الأقسام</button><div class="pl273">` + ks.map(k => {
      const x = o[k] || {}, n = x.hot ? `<i>${E(String(x.c).replace(/\s*جديد/, ""))}</i>` : "";
      return `<button class="${k === on ? "on" : ""}" onclick="pp273('${k}')">${TL[k][2]}${n}</button>`;
    }).join("") + `</div></div>`;
  }
  const subOf = vh => [...vh.querySelectorAll("*")].find(e => e.tagName !== "H2" && !e.children.length && /مرتبطة تلقائياً/.test(e.textContent));
  function tx() {
    const m = D.getElementById("main"); if (!m) return;
    const dt = [...m.children].find(e => e.classList && e.classList.contains("daytabs") && e.querySelector("button[onclick*='APIT=']"));
    if (!dt) return; /* القسم بحالة ثانية (دليل الربط/الانتظار) — نخليه مثل ما هو */
    const o = info(m), kids = [...m.children], vh = kids.find(e => e.classList && e.classList.contains("vh"));
    if (W.PPH273) {
      kids.forEach(e => { if (e.tagName !== "NAV" && e !== vh) e.remove(); });
      if (vh) { const p = subOf(vh); if (p) p.textContent = "اختر ما تريد — الأرقام تتحدّث وحدها"; }
      const w = D.createElement("div"); w.className = "w273"; w.innerHTML = tiles(o);
      if (vh) vh.after(w); else m.appendChild(w);
      return;
    }
    const on = W.PPX273 || (typeof APIT !== "undefined" ? APIT : "a");
    const b = D.createElement("div"); b.innerHTML = bar(o, on); const bn = b.firstChild; dt.replaceWith(bn); if (vh) vh.after(bn);
    if (vh && TL[on]) { const h = vh.querySelector("h2"); if (h) h.textContent = TL[on][1]; const p = subOf(vh); if (p) p.textContent = "حسابات وتبليغات البوابة"; }
    const after = [...m.children];
    if (W.PPX273) {
      const keep = W.PPX273 === "emis" ? isEmis : W.PPX273 === "ga" ? isGa : W.PPX273 === "tn" ? isTn : () => false;
      let start = false;
      after.forEach(e => { if (e.classList && e.classList.contains("b273")) { start = true; return; } if (e.tagName === "NAV" || e === vh) return; if (keep(e)) { if (!start) { const bb = m.querySelector(".b273"); if (bb) bb.after(e); } return; } e.remove(); });
    } else after.forEach(e => { if (isEmis(e) || isTn(e) || isGa(e)) e.remove(); });
    const s = m.querySelector(".pl273 .on"); if (s) try { s.scrollIntoView({ block: "nearest", inline: "center" }); } catch (e) { }
  }
  const _render = render;
  W.render = render = function () { const r = _render.apply(this, arguments); try { if (cur === "pp") tx(); } catch (e) { console.warn("v273", e); } return r; };
  /* v292: أي رسم للقسم ما يمر بـ render (تحديث البيانات/زر «تحديث») چان يرجّع الشكل القديم بالتبويبات — نراقب #main ونرتّبه */
  let busy292 = 0;
  const mo292 = new MutationObserver(() => {
    if (busy292) return;
    try {
      if (typeof cur === "undefined" || cur !== "pp") return;
      const m = D.getElementById("main"); if (!m || m.querySelector(".w273,.b273")) return;
      if (![...m.children].some(e => e.classList && e.classList.contains("daytabs") && e.querySelector("button[onclick*='APIT=']"))) return;
      busy292 = 1; tx();
    } catch (e) { } finally { busy292 = 0; }
  });
  const hook292 = () => { const m = D.getElementById("main"); if (m) mo292.observe(m, { childList: true }); else setTimeout(hook292, 500); };
  hook292();

  const css = D.createElement("style"); css.id = "css273";
  css.textContent = `
.w273{margin-top:4px}
.g273h{display:flex;align-items:center;gap:8px;margin:18px 2px 8px;font-size:14px;font-weight:700;color:#7a6a3a}
.g273h:after{content:"";flex:1;height:1px;background:#e3dcc6}
.g273{display:grid;grid-template-columns:repeat(auto-fill,minmax(170px,1fr));gap:10px}
@media(max-width:700px){.g273{grid-template-columns:1fr 1fr}}
.t273{font:inherit;cursor:pointer;background:#fff;border:1px solid #e3e0d6;border-radius:16px;padding:14px 10px 12px;text-align:center;min-height:118px;display:flex;flex-direction:column;align-items:center;justify-content:flex-start;gap:6px;color:inherit;width:100%}
.t273:hover{border-color:#1f5f4e;box-shadow:0 2px 10px rgba(31,95,78,.12)}
.t273 .ic{width:42px;height:42px;border-radius:12px;background:#e8f1ee;display:grid;place-items:center;font-size:21px;line-height:1}
.t273 b{display:block;font-size:15px;line-height:1.35}
.t273 .c{display:inline-block;font-size:12px;background:#f1efe8;color:#5f6763;border-radius:20px;padding:2px 10px}
.t273 .c.n{background:#c0392b;color:#fff}
.t273.hot{border-color:#efc9c2}
.b273{margin:2px 0 12px}
.bk273{font:inherit;cursor:pointer;background:#fff;border:1px solid #ddd8c9;border-radius:12px;padding:7px 13px;color:#1f5f4e;font-weight:700;font-size:14px;margin-bottom:10px}
.pl273{display:flex;gap:8px;overflow-x:auto;padding:2px 0 6px;scrollbar-width:thin}
.pl273 button{font:inherit;cursor:pointer;white-space:nowrap;border:1px solid #ddd8c9;border-radius:20px;padding:7px 13px;font-size:14px;background:#fff;color:inherit;flex:none}
.pl273 button.on{background:#1f5f4e;color:#fff;border-color:#1f5f4e}
.pl273 button i{font-style:normal;background:#c0392b;color:#fff;border-radius:9px;padding:0 6px;font-size:11px;margin-inline-start:5px}
`;
  D.head.appendChild(css);
  try { if (cur === "pp") render(); } catch (e) { }
})();
