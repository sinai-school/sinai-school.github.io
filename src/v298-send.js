/* ===== v298 (طلب المستخدم) =====
   (١) «الرابع العلمي كله» بتبليغ واحد (نطاق grd) بنموذج الإدارة وحساب الصلاحيات وبوابة المدرس — بدل شعبة شعبة.
   (٢) مدير المدرسة (GV257) يرسل من بوابته لمدرس/كل المدرسين/طالب/شعبة/صف/كل الطلاب/الجميع. */
(function () {
  "use strict";
  const W = window, D = document;
  const on = f => { try { f(); } catch (e) { console.warn("v298", e); } };
  const has = () => { try { return typeof PS != "undefined" && PS && PS.kind == "t" && PS.key && PS.b; } catch (e) { return false; } };
  const grade = s => String(s || "").replace(/\s+\S$/, "");
  const GR = ["الرابع", "الخامس", "السادس"];
  const ord = s => { const i = GR.findIndex(g => String(s).startsWith(g)); return i < 0 ? 9 : i; };
  const cmpS = (a, b) => ord(a) - ord(b) || String(a).localeCompare(String(b), "ar");

  W.grd298 = t => String(t || "").split("+").map(g => / /.test(g) && /\s\S$/.test(g) ? g : GR.includes(g) ? "الصف " + g + " كله" : g + " — كل الشعب").join("، ");

  /* [القيمة، الاسم] لكل صف له أكثر من شعبة */
  const groups = secs => {
    const S = [...new Set(secs)].sort(cmpS), out = [];
    GR.forEach(y => {
      const L = S.filter(s => s.startsWith(y + " ")); const B = [...new Set(L.map(grade))];
      if (B.length > 1) out.push(["grd|" + y, "الصف " + y + " كله (كل الفروع)"]);
      B.forEach(b => { if (L.filter(s => grade(s) == b).length > 1) out.push(["grd|" + b, b + " — كل الشعب"]); });
    });
    return out;
  };
  const opt = (v, t) => { const o = D.createElement("option"); o.value = v; o.textContent = t; return o; };
  const grp = (label, L) => { const g = D.createElement("optgroup"); g.label = label; L.forEach(x => g.appendChild(opt(x[0], x[1]))); return g; };
  const allSecs = () => { try { return SN.slice(); } catch (e) { return []; } };

  /* ---------- نموذج الإدارة وحساب الصلاحيات ---------- */
  const addAdmin = s => {
    if (!s || s.querySelector("optgroup[data-298]")) return;
    let secs = allSecs(); if (!secs.length) secs = [...s.querySelectorAll('option[value^="sec|"]')].map(o => o.value.slice(4));
    const L = groups(secs); if (!L.length) return;
    const g = grp("صف كامل", L); g.setAttribute("data-298", "1");
    s.insertBefore(g, s.querySelector("optgroup"));
  };

  /* ---------- بوابة المدرس ---------- */
  const isGM = () => { try { return !!(PS.b.gv271 || localStorage.getItem("gv271_" + PS.key) == "1"); } catch (e) { return false; } };
  const R = { k: "", L: null, at: 0, sel: "" };
  const load = async () => {
    if (Date.now() - R.at < 3e4) return; R.at = Date.now();
    const k = PS.key;
    try {
      const r = await api71({ a: "notify", op: "list298", kind: "t", key: k, phone: PS.phone, nid: (typeof nid133K == "function" ? lsG(nid133K("t", k)) : "") || "" }, 45e3);
      if (r && r.ok && r.gm) { Object.assign(R, { k, L: r }); paint(); }
    } catch (e) { }
  };
  const full = s => {
    const T = R.L.t.filter(x => x[0] != PS.key).sort((a, b) => a[1].localeCompare(b[1], "ar"));
    const ST = R.L.s.slice().sort((a, b) => a[1].localeCompare(b[1], "ar"));
    const secs = [...new Set(ST.map(x => x[2]).filter(Boolean))].sort(cmpS);
    s.textContent = "";
    s.appendChild(opt("", "اختر…"));
    s.appendChild(grp("للجميع", [["all|", "الجميع (المدرسون والطلاب)"], ["allT|", "كل المدرسين"], ["allS|", "كل الطلاب"]]));
    s.appendChild(grp("صف كامل", groups(secs)));
    s.appendChild(grp("شعبة واحدة", secs.map(x => ["sec|" + x, x])));
    s.appendChild(grp("مدرس واحد", T.map(x => ["one|t:" + x[0], x[1]])));
    secs.forEach(sc => s.appendChild(grp("طالب من " + sc, ST.filter(x => x[2] == sc).map(x => ["one|s:" + x[0], x[1]]))));
  };
  const paint = () => {
    const s = D.getElementById("pn_to"); if (!s || !has()) return;
    const gm = isGM();
    if (gm && (R.k != PS.key || !R.L)) load();
    const mode = gm && R.L && R.k == PS.key ? "gm" : "t";
    if (s.getAttribute("data-298") == mode) return;
    const keep = s.value || R.sel;
    if (mode == "gm") {
      full(s);
      const box = s.closest(".box"), h = box && box.querySelector("h3");
      if (h) { const last = h.lastChild; if (last && last.nodeType == 3) last.textContent = " إرسال تبليغ (مدير المدرسة)"; }
    } else {
      const mine = [...s.querySelectorAll('option[value^="sec|"]')].map(o => o.value.slice(4));
      const B = [...new Set(mine.map(grade))].map(b => [b, mine.filter(x => grade(x) == b)]).filter(x => x[1].length > 1);
      if (B.length) s.insertBefore(grp("صف كامل", B.map(x => ["grd|" + x[1].join("+"), x[0] + " — كل شعبي"])), s.querySelector("optgroup"));
    }
    s.setAttribute("data-298", mode);
    if (keep && [...s.options].some(o => o.value == keep)) s.value = keep;
    s.addEventListener("change", () => { R.sel = s.value; });
  };

  /* «تبليغاتي المرسلة» للمدير: الأسماء للجميع/المدرسين/الصف */
  W.aud298 = n => {
    if (!has() || !R.L || R.k != PS.key) return null;
    const sc = n.scope, t = String(n.target || "");
    const S = R.L.s, T = R.L.t.filter(x => x[0] != PS.key);
    const hit = (x, g) => x[2] == g || String(x[2]).startsWith(g + " ");
    let a = [], to = "";
    if (sc == "all") { a = S.concat(T); to = "الجميع"; }
    else if (sc == "allS") { a = S; to = "كل الطلاب"; }
    else if (sc == "allT") { a = T; to = "كل المدرسين"; }
    else if (sc == "grd") { a = S.filter(x => t.split("+").some(g => hit(x, g))); to = W.grd298(t); }
    else if (sc == "sec") { a = S.filter(x => x[2] == t); to = t; }
    else if (sc == "one") { a = (/^t:/.test(t) ? T : S).filter(x => x[0] == t.slice(2)); to = a[0] ? a[0][1] : ""; }
    return { aud: a, to };
  };

  let tm = 0;
  const run = () => { tm = 0; on(() => { addAdmin(D.getElementById("an_to")); addAdmin(D.getElementById("nt_to")); paint(); }); };
  new MutationObserver(() => { if (!tm) tm = setTimeout(run, 30); }).observe(D.documentElement, { childList: true, subtree: true });
  run();
})();
