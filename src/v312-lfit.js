/* v312 (2026-12-29، صورة المستخدم: كتاب «طلب إجازة» — التاريخ تحت اسم المدير نازل فوق سطر العنوان والإيميل):
   كتاب محتواه أطول من المساحة بين الترويسة والتذييل بشوية چان ينطبع فوق التذييل (الفحص القديم يقارن بحافة الورقة
   ٢٩٧ ملم مو بخط التذييل). هسه fit312 يقلّل الفراغات بين السطور أول (الخط يبقى نفسه)، وإذا ما كفى يصغّر الخط شوية،
   لحد ما ينتهي المحتوى قبل خط التذييل. الترويسة والتذييل ما يتغيّرون. يرجع false إذا ما يكفي (يتقسم صفحات). */
(function () {
  const W = window, D = document;
  const STEPS = [[1, 1], [.95, 1], [.9, 1], [.85, 1], [.8, 1], [.76, 1], [.76, .96], [.74, .92], [.72, .88], [.7, .84], [.7, .8], [.7, .76]];
  const LEN = /^(-?[\d.]+)(mm|pt|px)$/, PR = ["marginTop", "marginBottom", "fontSize"];
  const innerOf = pg => [...pg.children].find(x => x.tagName == "DIV" && x.style.position == "relative");
  function parts(inner) {
    const K = [...inner.children], h = K.findIndex(e => e.tagName == "DIV" && e.style.height == "1.6px");
    const out = [];
    K.slice(h + 1).forEach(e => [e, ...e.querySelectorAll("[style]")].forEach(x => {
      if (x.closest("span.fx,.fxa") || x.tagName == "IMG" || x.style.position == "absolute") return;
      /* خانة التوقيع إذا عليها ختم: مكان الختم محسوب على ارتفاع السطر الأصلي، فما تنلمس */
      const td = x.closest("td"); if (td && td.querySelector(":scope>img")) return;
      let o = x._o312;
      if (!o) { o = x._o312 = { lh: x.style.lineHeight, h: x.tagName == "DIV" && !x.childNodes.length ? x.style.height : "" }; PR.forEach(p => { o[p] = x.style[p]; }); }
      out.push([x, o]);
    }));
    return out;
  }
  const mul = (v, k) => { const m = LEN.exec(v || ""); return m ? +(m[1] * k).toFixed(3) + m[2] : v; };
  function apply(P, s, f) {
    P.forEach(([x, o]) => {
      if (o.lh) x.style.lineHeight = /^[\d.]+$/.test(o.lh) ? String(+(o.lh * (o.lh > 1.3 ? s : 1)).toFixed(3)) : o.lh;
      if (o.h) x.style.height = mul(o.h, s);
      if (o.marginTop) x.style.marginTop = mul(o.marginTop, s < 1 ? s * s : 1);
      if (o.marginBottom) x.style.marginBottom = mul(o.marginBottom, s);
      if (o.fontSize) x.style.fontSize = mul(o.fontSize, f);
    });
  }
  function fits(pg, inner) {
    const q = pg.getBoundingClientRect(), mm = q.height / 297;
    const ft = [...pg.children].find(x => x.style.position == "absolute" && x.style.bottom == "10mm" && x.tagName == "DIV");
    const lim = ft ? ft.getBoundingClientRect().top - 1.5 * mm : q.bottom - 29.5 * mm;
    return inner.getBoundingClientRect().bottom <= lim;
  }
  W.fit312 = pg => {
    const inner = innerOf(pg); if (!inner) return true;
    const P = parts(inner);
    for (const [s, f] of STEPS) { apply(P, s, f); if (fits(pg, inner)) return true; }
    apply(P, 1, 1); return false;
  };
  /* المعاينة نفس المطبوع */
  let t = 0;
  const soon = ms => { clearTimeout(t); t = setTimeout(() => { try { D.querySelectorAll("#lprev .lpage").forEach(W.fit312); } catch (e) { console.warn("v312", e); } }, ms); };
  D.addEventListener("input", e => { if (e.target && e.target.closest && e.target.closest("#lprev")) soon(300); }, true);
  const go = () => new MutationObserver(M => {
    for (const m of M) if (m.target.id == "lprev" || [...m.addedNodes].some(n => n.nodeType == 1 && (n.id == "lprev" || n.querySelector && n.querySelector("#lprev")))) { soon(40); return; }
  }).observe(D.body, { childList: true, subtree: true });
  D.body ? go() : D.addEventListener("DOMContentLoaded", go);
})();
