/* v288 (طلب المستخدم): تنسيق النص في الاستمارات والجداول والكتب الرسمية — تكبير/تصغير الخط، عريض، مائل، تسطير، لون، محاذاة.
   شريط واحد يظهر أسفل الشاشة عند الكتابة في:
   ١) الكتب الرسمية (#lprev [data-k] — الحقول اللي تنحفظ بعلامات: الموضوع، إلى، النص…): التنسيق ينحفظ بالنص كعلامات ⟦x:رمز⟧…⟦/x⟧
      (مثل ⟦b⟧ القديمة) ويطلع بالشاشة والطباعة وPDF. ملف Word ينطبع بدون التنسيق (مثل العريض القديم).
   ٢) الاستمارات (#fxv بوضع «تعديل يدوي»): span.fx بتنسيق مباشر يُحفظ ضمن التعديل اليدوي (ov) ويطلع بالطباعة وPDF.
   ٣) نافذة «تعديل الجدول قبل الطباعة»: خصائص الخانة نفسها (b عريض، fz حجم، red أحمر، l محاذاة يمين) — كل صيغ التصدير تفهمها أصلاً.
   القاعدة: التنسيق يلف كل جزء نص لوحده (ما يعبر فقرة أو سطر)، وينفصل عن أي تنسيق سابق، فالبنية تبقى مسطّحة وما تتخربط. */
(() => {
  const W = window, D = document;
  const COL = { k: "#000000", r: "#B00020", l: "#1D4ED8", g: "#047857" };
  const ARD = s => String(s).replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/٫/g, ".");
  const clampS = v => Math.max(0.5, Math.min(3, Math.round(v * 100) / 100));
  /* الرمز: أجزاء مفصولة بنقطة — B عريض، N عادي، I مائل، R غير مائل، U تسطير، S<رقم> حجم نسبي، C<حرف> لون */
  function parse(code) {
    const o = {};
    String(code || "").split(/[|]/).join(".").split(".").forEach(p => {
      if (!p) return;
      if (p == "B") o.w = "B"; else if (p == "N") o.w = "N";
      else if (p == "I") o.i = 1; else if (p == "R") o.i = 0;
      else if (p == "U") o.u = 1;
      else if (p[0] == "S") { const v = parseFloat(ARD(p.slice(1)).replace(/_/g, ".")); if (v > 0 && v < 10) o.s = clampS(v); }
      else if (p[0] == "C" && COL[p[1]]) o.c = p[1];
    });
    return o;
  }
  /* الحجم يُكتب S1_15 (بدون نقطة لأن النقطة فاصل) */
  function code(o) {
    const a = [];
    if (o.w) a.push(o.w);
    if (o.i === 1) a.push("I"); else if (o.i === 0) a.push("R");
    if (o.u) a.push("U");
    if (o.s && Math.abs(o.s - 1) > 0.001) a.push("S" + String(clampS(o.s)).replace(".", "_"));
    if (o.c) a.push("C" + o.c);
    return a.join(".");
  }
  function css(o) {
    let s = "";
    if (o.w == "B") s += "font-weight:700;"; else if (o.w == "N") s += "font-weight:400;";
    if (o.i === 1) s += "font-style:italic;"; else if (o.i === 0) s += "font-style:normal;";
    if (o.u) s += "text-decoration:underline;";
    if (o.s && Math.abs(o.s - 1) > 0.001) s += "font-size:" + clampS(o.s) + "em;";
    if (o.c) s += "color:" + COL[o.c] + ";";
    return s;
  }
  W.fmt287 = { parse, code, css };
  const safeCode = c => code(parse(c));

  /* ---------- علامات الكتب ← HTML (بالنص فقط، مو داخل الوسوم) ---------- */
  const TOK = /⟦(\/?)(b|n|x)(?::([A-Za-z0-9٠-٩_.]*))?⟧/g;
  function tokHTML(t) {
    return String(t).replace(TOK, (m, cl, k, c) => {
      if (cl) return k == "b" ? "</b>" : "</span>";
      if (k == "b") return '<b class="ub">';
      if (k == "n") return '<span class="nb" style="font-weight:400">';
      const cc = safeCode(c); return '<span class="fx" data-x="' + cc + '" style="' + css(parse(cc)) + '">';
    });
  }
  function htmlTok(h) {
    if (!h || String(h).indexOf("⟦") < 0) return h;
    let raw = "";
    return String(h).split(/(<[^>]*>)/).map((seg, i) => {
      if (i % 2) { const m = seg.match(/^<(\/?)(textarea|script|style|title)\b/i); if (m) raw = m[1] ? "" : m[2].toLowerCase(); return raw && !m ? seg : seg.replace(TOK, ""); }
      return raw ? seg : tokHTML(seg);
    }).join("");
  }
  W.htmlTok287 = htmlTok;
  const wrapLH = () => {
    if (typeof letterHTML != "function" || letterHTML._v287) return !!(typeof letterHTML == "function");
    const _l = letterHTML;
    letterHTML = function (...a) { return htmlTok(_l.apply(this, a)); };
    letterHTML._v287 = 1;
    return true;
  };
  /* النص من الصفحة مع كل علامات التنسيق (يحل محل ceText70) */
  const FMTSEL = "span.fx,b.ub,strong.ub,span.nb";
  function ser(el) {
    const c = el.cloneNode(true);
    [...c.querySelectorAll(FMTSEL)].reverse().forEach(e => {
      let o, cl;
      if (e.matches("span.fx")) { const cc = safeCode(e.dataset.x); if (!cc) { e.replaceWith(...e.childNodes); return; } o = "⟦x:" + cc + "⟧"; cl = "⟦/x⟧"; }
      else if (e.matches("span.nb")) { o = "⟦n⟧"; cl = "⟦/n⟧"; }
      else { o = "⟦b⟧"; cl = "⟦/b⟧"; }
      const f = D.createDocumentFragment(); f.append(o, ...e.childNodes, cl); e.replaceWith(f);
    });
    c.style.cssText = "position:fixed;left:-9999px;top:0;white-space:pre-wrap;width:" + el.offsetWidth + "px";
    D.body.appendChild(c); const t = c.innerText; c.remove();
    return t;
  }
  /* معاينة الكتاب (#lprev) تنرسم أحياناً من نسخة داخلية لـ letterHTML — نحوّل العلامات بعد الرسم */
  let lpQ = 0;
  const lpFix = () => {
    lpQ = 0;
    const lp = D.getElementById("lprev"); if (!lp || lp.textContent.indexOf("⟦") < 0) return;
    const a = D.activeElement; if (a && lp.contains(a) && a.isContentEditable) { const k = a.closest("[data-k]"); if (k && k.textContent.indexOf("⟦") < 0) return; }
    try { lp.innerHTML = htmlTok(lp.innerHTML); } catch (e) { }
  };
  new MutationObserver(() => { if (!lpQ) { lpQ = 1; requestAnimationFrame(lpFix); } }).observe(D.documentElement, { childList: true, subtree: true });
  /* سجل الكتب: الموضوع يطلع بتنسيقه بدل العلامات */
  const wrapV = () => {
    if (typeof V == "undefined" || !V.l) return false;
    ["l", "lt"].forEach(k => { const f = V[k]; if (typeof f == "function" && !f._v287) { const g = function (...a) { return htmlTok(f.apply(this, a)); }; g._v287 = 1; V[k] = g; } });
    return true;
  };
  const wrapCe = () => { if (typeof ceText70 != "function") return false; if (!ceText70._v287) { ceText70 = ser; ceText70._v287 = 1; } return true; };

  /* ---------- السياق الحالي ---------- */
  const LETK = ["body", "after", "subj", "to", "to2", "greet", "close", "note", "att"];
  function ctxOf(n) {
    const e = n && (n.nodeType == 1 ? n : n.parentElement); if (!e || !e.closest) return null;
    let f = e.closest("#lprev [data-k]");
    if (f) {
      if (typeof LDRAFT == "undefined" || !LDRAFT || LDRAFT.td) return null;
      return LETK.includes(f.dataset.k) ? { t: "l", f } : { t: "lx", f };
    }
    f = e.closest("#fxv .dxpg [data-k][contenteditable]");
    if (f && typeof FX != "undefined" && FX.ed) return { t: "f", f };
    f = e.closest(".edw202 [data-s][contenteditable]");
    if (f) return { t: "s", f };
    return null;
  }

  /* ---------- التنسيق على جزء نص ---------- */
  const isFmt = e => e && e.nodeType == 1 && e.matches(FMTSEL);
  const INL = /^(SPAN|B|STRONG|I|EM|U|FONT|SMALL|BIG|SUB|SUP|A|MARK)$/;
  function stateOf(t, f) {
    const chain = []; let p = t.parentNode;
    while (p && p !== f && p.nodeType == 1) { if (isFmt(p)) chain.unshift(p); p = p.parentNode; }
    const o = {};
    chain.forEach(e => {
      if (e.matches("b.ub,strong.ub")) o.w = "B"; else if (e.matches("span.nb")) o.w = "N";
      else { const x = parse(e.dataset.x); ["w", "i", "u", "c"].forEach(k => { if (x[k] != null) o[k] = x[k]; }); if (x.s) o.s = (o.s || 1) * x.s; }
    });
    return o;
  }
  /* يفصل النص عن كل تنسيق فوقه لحد الفقرة/الخانة (بدون ما يقسم الفقرة نفسها) */
  function isolate(t, f) {
    let n = t;
    while (n.parentNode && n.parentNode !== f && n.parentNode.nodeType == 1 && INL.test(n.parentNode.tagName) && !/absolute/.test(n.parentNode.getAttribute("style") || "")) {
      const p = n.parentNode, g = p.parentNode;
      if (n.previousSibling) { const a = p.cloneNode(false); while (p.firstChild !== n) a.appendChild(p.firstChild); g.insertBefore(a, p); }
      if (n.nextSibling) { const b = p.cloneNode(false); while (n.nextSibling) b.appendChild(n.nextSibling); g.insertBefore(b, p.nextSibling); }
      n = p;
    }
    /* الآن السلسلة من t للأعلى كل عنصر بيه ابن واحد: نشيل عناصر التنسيق منها */
    let p = t.parentNode;
    while (p && p !== f && p.nodeType == 1 && INL.test(p.tagName)) {
      const up = p.parentNode;
      if (isFmt(p)) p.replaceWith(...p.childNodes);
      p = up;
    }
  }
  function textNodes(r, f) {
    if (r.startContainer.nodeType == 3 && r.startOffset > 0 && r.startOffset < r.startContainer.length) {
      const sc = r.startContainer, so = r.startOffset, ec = r.endContainer, eo = r.endOffset;
      const nn = sc.splitText(so);
      if (ec === sc) r.setEnd(nn, eo - so); r.setStart(nn, 0);
    }
    if (r.endContainer.nodeType == 3 && r.endOffset > 0 && r.endOffset < r.endContainer.length) { r.endContainer.splitText(r.endOffset); }
    const L = [], tw = D.createTreeWalker(f, NodeFilter.SHOW_TEXT);
    while (tw.nextNode()) {
      const t = tw.currentNode;
      if (!t.nodeValue || !r.intersectsNode(t)) continue;
      if (t === r.endContainer && r.endOffset == 0) continue;
      if (t === r.startContainer && r.startOffset >= t.length) continue;
      const pe = t.parentElement, ab = pe && pe.closest("[style*='absolute']"); if (ab && ab !== f && f.contains(ab)) continue;
      L.push(t);
    }
    return L;
  }
  function tidy(f) {
    f.querySelectorAll("span.fx").forEach(s => { if (!s.firstChild) s.remove(); });
    let ch = 1, k = 0;
    while (ch && k++ < 20) {
      ch = 0;
      f.querySelectorAll("span.fx").forEach(s => {
        const nx = s.nextSibling;
        if (nx && nx.nodeType == 1 && nx.matches("span.fx") && nx.dataset.x == s.dataset.x) { while (nx.firstChild) s.appendChild(nx.firstChild); nx.remove(); ch = 1; }
      });
    }
    f.normalize();
  }
  /* op: {w:"t"} عريض، {i:"t"} مائل، {u:"t"} تسطير، {s:+1|-1} حجم، {c:"r"} لون، {clear:1} */
  function applyText(ctx, op) {
    const f = ctx.f, sel = D.getSelection();
    let r = sel && sel.rangeCount ? sel.getRangeAt(0).cloneRange() : null;
    let whole = 0;
    if (!r || r.collapsed || !f.contains(r.commonAncestorContainer)) { r = D.createRange(); r.selectNodeContents(f); whole = 1; }
    const L = textNodes(r, f).filter(t => t.nodeValue.replace(/[\s‏‎]/g, ""));
    if (!L.length) { T("اكتب في الخانة أولاً ثم حدّد الكلام", "err"); return 0; }
    const st0 = stateOf(L[0], f), cs0 = getComputedStyle(L[0].parentElement);
    const want = {};
    if (op.w) want.w = (+cs0.fontWeight >= 700) ? "N" : "B";
    if (op.i) want.i = cs0.fontStyle == "italic" ? 0 : 1;
    if (op.u) want.u = st0.u ? 0 : 1;
    const out = [];
    L.forEach(t => {
      const st = stateOf(t, f);
      isolate(t, f);
      const ns = op.clear ? {} : { ...st };
      if (op.w) ns.w = want.w;
      if (op.i) ns.i = want.i;
      if (op.u) { if (want.u) ns.u = 1; else delete ns.u; }
      if (op.s) ns.s = clampS((st.s || 1) * (op.s > 0 ? 1.15 : 1 / 1.15));
      if (op.c) { if (op.c == "k") delete ns.c; else ns.c = op.c; }
      const cc = code(ns);
      if (cc) { const sp = D.createElement("span"); sp.className = "fx"; sp.dataset.x = cc; sp.setAttribute("style", css(ns)); t.replaceWith(sp); sp.appendChild(t); out.push(sp); }
      else out.push(t);
    });
    tidy(f);
    /* التحديد يبقى على نفس الكلام حتى تكرر الضغط */
    try {
      const a = out.filter(x => x.isConnected);
      if (a.length && !whole) { const nr = D.createRange(); nr.setStartBefore(a[0]); nr.setEndAfter(a[a.length - 1]); sel.removeAllRanges(); sel.addRange(nr); }
    } catch (e) { }
    return 1;
  }
  /* محاذاة الخانة كلها بالاستمارات */
  function alignF(f, al) {
    let w = f.children.length == 1 && f.firstElementChild.matches("span.fxa") && ![...f.childNodes].some(n => n.nodeType == 3 && n.nodeValue.trim()) ? f.firstElementChild : null;
    if (!w) { w = D.createElement("span"); w.className = "fxa"; while (f.firstChild) w.appendChild(f.firstChild); f.appendChild(w); }
    w.setAttribute("style", "display:block;text-align:" + al);
    if (al == "inherit") { w.replaceWith(...w.childNodes); }
  }
  /* الحفظ */
  function saveL(f) { try { if (typeof eIn == "function") eIn(f); } catch (e) { console.warn("v287", e); } }
  function saveF(f) {
    try {
      const w = D.getElementById("fxv"); if (!w || typeof fxDoc != "function") return;
      const Dd = fxDoc(FX.id), sig = fxSig(FX.o), ov = { ...(Dd.ov || {}) }, m = { ...(ov[sig] || {}) };
      const html = f.innerHTML;
      w.querySelectorAll('[data-k="' + f.dataset.k + '"]').forEach(x => { if (x !== f) x.innerHTML = html; });
      m[f.dataset.k] = html; ov[sig] = m; fxSave(FX.id, { ov });
    } catch (e) { console.warn("v287", e); }
  }

  /* ---------- الجداول (نافذة التعديل قبل الطباعة) ---------- */
  const FK = ["b", "fz", "red", "l"];
  function cellF(o) {
    const f = {}; if (o && typeof o == "object") FK.forEach(k => { if (o[k]) f[k] = o[k]; }); return f;
  }
  function cellCss(f) {
    let s = "";
    if (f.b) s += "font-weight:700;";
    if (f.fz) s += "font-size:" + (Math.round(f.fz * 100)) + "%;";
    if (f.red) s += "color:#B00020;";
    if (f.l) s += "text-align:right;"; else s += "text-align:center;";
    return s;
  }
  W.fmt287c = o => { const f = cellF(o); return Object.keys(f).length ? ` data-f='${JSON.stringify(f)}' style="${cellCss(f)}"` : ""; };
  W.fmt287s = (c, v, td) => {
    const base = c && typeof c == "object" ? { ...c, v } : null;
    let f = null; try { f = td && td.dataset.f ? JSON.parse(td.dataset.f) : null; } catch (e) { f = null; }
    if (!f) return base || v;
    const o = base || { v };
    FK.forEach(k => { if (f[k]) o[k] = f[k]; else delete o[k]; });
    if (!base && Object.keys(o).length == 1) return v;
    return o;
  };
  let SCOPE = "c", LASTS = null;
  function sCells(td) {
    const z = td.closest(".edw202"); if (!z) return [td];
    const s = td.dataset.s, r = td.dataset.r, c = td.dataset.c;
    if (SCOPE == "r") return [...z.querySelectorAll(`[data-s="${s}"][data-r="${r}"][data-c]`)];
    if (SCOPE == "k") return [...z.querySelectorAll(`[data-s="${s}"][data-c="${c}"]`)].filter(x => (x.colSpan || 1) == 1 || x === td);
    return [td];
  }
  function applyS(td, op) {
    const L = sCells(td);
    const f0 = (() => { try { return JSON.parse(td.dataset.f || "{}"); } catch (e) { return {}; } })();
    const isTh = td.tagName == "TH";
    L.forEach(x => {
      let f = {}; try { f = JSON.parse(x.dataset.f || "{}"); } catch (e) { f = {}; }
      if (op.clear) f = {};
      if (op.w) { if (f0.b) delete f.b; else f.b = 1; }
      if (op.s) { const v = Math.round(((f.fz || 1) + (op.s > 0 ? .1 : -.1)) * 100) / 100; if (Math.abs(v - 1) < .001) delete f.fz; else f.fz = Math.max(.6, Math.min(2.2, v)); }
      if (op.c) { if (op.c == "r") f.red = 1; else delete f.red; }
      if (op.al) { if (op.al == "right") f.l = 1; else delete f.l; }
      x.dataset.f = JSON.stringify(f);
      x.setAttribute("style", cellCss(f));
    });
    if (op.w && isTh) T("خانات رأس الجدول تُطبع عريضة دائماً");
    return 1;
  }

  /* ---------- الشريط ---------- */
  let bar = null, CUR = null;
  const T = (m, k) => { try { (W.toast || (() => { }))(m, k); } catch (e) { } };
  const BTN = (k, h, t) => `<button type="button" data-o="${k}" title="${t}" aria-label="${t}">${h}</button>`;
  function mk() {
    bar = D.createElement("div"); bar.id = "fmt287"; bar.hidden = true; bar.setAttribute("dir", "rtl");
    bar.innerHTML = `<div class="g">${BTN("w", "<b>B</b>", "عريض")}${BTN("i", "<i>I</i>", "مائل")}${BTN("u", "<u>U</u>", "تسطير")}</div>
<div class="g">${BTN("s+", "A<sup>+</sup>", "تكبير الخط")}${BTN("s-", "A<sub>−</sub>", "تصغير الخط")}</div>
<div class="g">${BTN("ck", '<i class="d" style="background:#000"></i>', "أسود")}${BTN("cr", '<i class="d" style="background:#B00020"></i>', "أحمر")}${BTN("cl", '<i class="d" style="background:#1D4ED8"></i>', "أزرق")}${BTN("cg", '<i class="d" style="background:#047857"></i>', "أخضر")}</div>
<div class="g al">${BTN("aright", "⇥", "محاذاة لليمين")}${BTN("acenter", "≡", "توسيط")}${BTN("aleft", "⇤", "محاذاة لليسار")}</div>
<div class="g sc"><select data-sc aria-label="نطاق التنسيق"><option value="c">الخانة</option><option value="r">الصف كله</option><option value="k">العمود كله</option></select></div>
<div class="g">${BTN("x", "مسح التنسيق", "مسح التنسيق")}</div>`;
    bar.addEventListener("mousedown", e => { if (!e.target.closest("select")) e.preventDefault(); });
    bar.addEventListener("touchstart", e => { if (!e.target.closest("select")) { const b = e.target.closest("button"); if (b) { e.preventDefault(); act(b.dataset.o); } } }, { passive: false });
    bar.addEventListener("click", e => { const b = e.target.closest("button"); if (b) act(b.dataset.o); });
    bar.querySelector("[data-sc]").addEventListener("change", e => { SCOPE = e.target.value; if (LASTS && LASTS.isConnected) { try { LASTS.focus(); } catch (x) { } } });
    D.documentElement.appendChild(bar);
  }
  function show(ctx) {
    if (!bar) mk();
    CUR = ctx; if (ctx.t == "s") LASTS = ctx.f;
    bar.dataset.t = ctx.t;
    bar.hidden = false;
    D.documentElement.classList.add("fmt287on");
  }
  function hide() { if (bar) bar.hidden = true; CUR = null; D.documentElement.classList.remove("fmt287on"); }
  function act(o) {
    let ctx = CUR;
    const sel = D.getSelection();
    if (sel && sel.rangeCount) { const c2 = ctxOf(sel.anchorNode); if (c2) ctx = c2; }
    if (!ctx || !ctx.f.isConnected) { if (LASTS && LASTS.isConnected && bar && bar.dataset.t == "s") ctx = { t: "s", f: LASTS }; else return; }
    if (ctx.t == "lx") return T("التنسيق غير متاح في هذه الخانة — جرّب الموضوع أو نص الكتاب", "err");
    const op = o == "w" ? { w: 1 } : o == "i" ? { i: 1 } : o == "u" ? { u: 1 } : o == "s+" ? { s: 1 } : o == "s-" ? { s: -1 } : o[0] == "c" ? { c: o[1] } : o[0] == "a" ? { al: o.slice(1) } : o == "x" ? { clear: 1 } : null;
    if (!op) return;
    try {
      if (ctx.t == "s") { if ((op.i || op.u)) return T("الجداول تدعم: العريض، الحجم، الأحمر، المحاذاة", "err"); if (op.c && !/[rk]/.test(op.c)) return T("لون الخانات في الجداول: أحمر أو أسود", "err"); if (op.al == "left") op.al = "center"; applyS(ctx.f, op); return; }
      if (op.al) { if (ctx.t != "f") return; alignF(ctx.f, op.al); saveF(ctx.f); return; }
      if (op.clear && ctx.t == "f") { /* مع مسح التنسيق ترجع المحاذاة */ const a = ctx.f.querySelector(":scope > span.fxa"); if (a && ctx.f.children.length == 1) a.replaceWith(...a.childNodes); }
      if (!applyText(ctx, op)) return;
      if (ctx.t == "l") saveL(ctx.f); else saveF(ctx.f);
    } catch (e) { console.error("v287", e); T("تعذّر تطبيق التنسيق", "err"); }
  }
  let hT = 0;
  const chk = () => {
    clearTimeout(hT);
    const a = D.activeElement, sel = D.getSelection();
    let ctx = a ? ctxOf(a) : null;
    if (!ctx && sel && sel.rangeCount) ctx = ctxOf(sel.anchorNode);
    if (ctx && ctx.t != "lx") return show(ctx);
    if (a && bar && bar.contains(a)) return;
    hT = setTimeout(() => { const a2 = D.activeElement; if (bar && a2 && bar.contains(a2)) return; const c3 = a2 ? ctxOf(a2) : null; if (!c3 || c3.t == "lx") hide(); }, 250);
  };
  D.addEventListener("focusin", chk);
  D.addEventListener("focusout", () => setTimeout(chk, 0));
  D.addEventListener("selectionchange", () => { const s = D.getSelection(); if (s && s.rangeCount && ctxOf(s.anchorNode)) chk(); });
  D.addEventListener("click", e => { if (bar && !bar.hidden && !bar.contains(e.target) && !ctxOf(e.target)) setTimeout(chk, 0); }, true);

  const st = D.createElement("style"); st.id = "css287";
  st.textContent = `#fmt287{position:fixed;left:50%;transform:translateX(-50%);bottom:calc(10px + env(safe-area-inset-bottom,0px));z-index:2147483600;display:flex;flex-wrap:wrap;justify-content:center;gap:6px;max-width:calc(100vw - 16px);box-sizing:border-box;background:#0c362f;color:#fff;padding:6px 8px;border-radius:14px;box-shadow:0 8px 24px rgba(0,0,0,.35);font:14px/1.2 inherit}
#fmt287[hidden]{display:none}
#fmt287 .g{display:flex;gap:3px;align-items:center;padding-left:6px;border-left:1px solid rgba(255,255,255,.2)}
#fmt287 .g:last-child{border-left:0;padding-left:0}
#fmt287 button{min-width:36px;height:36px;border:0;border-radius:9px;background:rgba(255,255,255,.1);color:#fff;font:inherit;font-size:15px;cursor:pointer;padding:0 8px;display:inline-flex;align-items:center;justify-content:center}
#fmt287 button:hover,#fmt287 button:focus-visible{background:rgba(255,255,255,.24);outline:0}
#fmt287 button:active{background:#c9a646;color:#0c362f}
#fmt287 .d{display:inline-block;width:16px;height:16px;border-radius:50%;border:2px solid #fff}
#fmt287 select{height:36px;border-radius:9px;border:0;padding:0 6px;font:inherit;background:#fff;color:#0c362f}
#fmt287:not([data-t="f"]):not([data-t="s"]) .al{display:none}
#fmt287:not([data-t="s"]) .sc{display:none}
#fmt287[data-t="s"] [data-o="i"],#fmt287[data-t="s"] [data-o="u"],#fmt287[data-t="s"] [data-o="cl"],#fmt287[data-t="s"] [data-o="cg"],#fmt287[data-t="s"] [data-o="aleft"]{display:none}
@media (max-width:700px){#fmt287{flex-wrap:nowrap;overflow-x:auto;justify-content:flex-start;bottom:calc(74px + env(safe-area-inset-bottom,0px));width:calc(100vw - 16px);-webkit-overflow-scrolling:touch;scrollbar-width:none}#fmt287::-webkit-scrollbar{display:none}#fmt287 .g{flex:0 0 auto}}
.bb70{display:none!important}
@media print{#fmt287{display:none!important}}`;
  (D.head || D.documentElement).appendChild(st);

  let n = 0; const hook = () => { const a = wrapLH(), b = wrapCe(), c = wrapV(); return a && b && c; };
  if (!hook()) { const t = setInterval(() => { if (hook() || ++n > 120) clearInterval(t); }, 500); }
})();
