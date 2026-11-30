/* v284 (طلب المستخدم): كل غيابات وهروب الطلاب من الدروس (يسجّلها المدرسون من البوابة) تظهر في قسم «الغياب اليومي» الرئيسي
   مع إحصائية لكل طالب: عدد غيابات الدروس، عدد مرات الهروب، أيام الغياب اليومي، ومن أي درس/مادة/مدرس وبأي يوم وحصة.
   الخادم: stf op:"latt284" {f,t} ← [skey,date,per,sec,subj,tkey,st] + الأسماء والشعب والمدرسين. */
(function () {
  const W = window, D = document;
  const E = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  const A = n => String(n == null ? "" : n).replace(/\d/g, d => "٠١٢٣٤٥٦٧٨٩"[d]);
  const RL = "‏";
  const FD = d => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d || ""); return m ? A(+m[3]) + RL + "/" + RL + A(+m[2]) + RL + "/" + RL + A(m[1]) : (d || ""); };
  const DAYN = ["الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة", "السبت"];
  const dayOf = d => DAYN[new Date(d + "T12:00:00").getDay()] || "";
  const today = () => { const t = new Date(Date.now() - new Date().getTimezoneOffset() * 6e4); return t.toISOString().slice(0, 10); };
  const on = f => { try { return f(); } catch (e) { } };
  const S = { f: "", t: "", R: null, key: "", sec: "", q: "", open: {}, sort: "tot", per: "all" };

  function range(k) {
    const t = today(), y = +t.slice(0, 4), m = +t.slice(5, 7);
    if (k == "month") return [t.slice(0, 8) + "01", t];
    if (k == "week") { const d = new Date(t + "T12:00:00"); d.setDate(d.getDate() - ((d.getDay() + 1) % 7)); return [d.toISOString().slice(0, 10), t]; }
    const sy = m >= 9 ? y : y - 1; return [sy + "-09-01", t]; /* العام الدراسي */
  }
  async function load() {
    if (!S.f) { const r = range(S.per); S.f = r[0]; S.t = r[1]; }
    const key = S.f + "|" + S.t; if (S.key == key && S.R && S.R != "err") return;
    S.key = key; S.R = "…"; box();
    try { const r = await gxCall({ op: "latt284", f: S.f, t: S.t }); S.R = r && r.ok ? r : (r && r.err == "role" ? "role" : "err"); } catch (e) { S.R = "err"; }
    box();
  }
  /* أيام الغياب اليومي (غ) للطالب بنفس الفترة */
  function daily(id) {
    let n = 0; on(() => { for (const d in AT) if (d >= S.f && d <= S.t && AT[d] && AT[d][id] == "غ") n++; }); return n;
  }
  function build() {
    const R = S.R || {}, M = {};
    (R.rows || []).forEach(([sk, d, per, sec, subj, tk, st]) => {
      const o = M[sk] = M[sk] || { id: sk, n: (R.st || {})[sk] || sk, s: (R.ss || {})[sk] || sec, a: 0, h: 0, L: [], bySj: {} };
      if (st == "h") o.h++; else o.a++;
      o.L.push({ d, per, sec, subj, t: (R.tn || {})[tk] || "", st });
      const b = o.bySj[subj] = o.bySj[subj] || { a: 0, h: 0 }; if (st == "h") b.h++; else b.a++;
    });
    let L = Object.values(M);
    L.forEach(o => { o.dy = daily(o.id); o.tot = o.a + o.h; });
    let SNx = []; on(() => { SNx = typeof SN != "undefined" ? SN : []; });
    if (S.sec) L = L.filter(o => o.s == S.sec);
    if (S.q) { const q = S.q.replace(/[أإآ]/g, "ا").replace(/ة/g, "ه"); L = L.filter(o => o.n.replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").includes(q)); }
    const si = s => { const i = SNx.indexOf(s); return i < 0 ? 999 : i; };
    if (S.sort == "tot") L.sort((x, y) => y.tot - x.tot || y.h - x.h || si(x.s) - si(y.s) || x.n.localeCompare(y.n, "ar"));
    else if (S.sort == "h") L.sort((x, y) => y.h - x.h || y.tot - x.tot || x.n.localeCompare(y.n, "ar"));
    else L.sort((x, y) => si(x.s) - si(y.s) || x.n.localeCompare(y.n, "ar"));
    return L;
  }
  const sjTxt = o => Object.entries(o.bySj).sort((a, b) => (b[1].a + b[1].h) - (a[1].a + a[1].h)).map(([sj, v]) => E(sj) + " (" + [v.a ? "غياب " + A(v.a) : "", v.h ? "هروب " + A(v.h) : ""].filter(Boolean).join("، ") + ")").join("، ");
  function view() {
    const tb = [["all", "العام الدراسي"], ["month", "هذا الشهر"], ["week", "هذا الأسبوع"]];
    let h = `<div class="box lab284"><h3>📊 إحصائية غياب وهروب الطلاب من الدروس</h3><p class="sub" style="margin:0 0 8px">كل ما سجّله المدرسون من البوابة: عدد مرات الغياب عن الدروس والهروب منها لكل طالب، ومن أي درس ومادة ومدرس، مع أيام الغياب اليومي بنفس الفترة.</p>
<div class="tools">${tb.map(([k, l]) => `<button class="btn sm ${S.per == k ? "" : "ghost"}" onclick="LAB284.per('${k}')">${l}</button>`).join("")}
<label>من <input type="date" value="${S.f}" onchange="LAB284.rng(this.value,null)"></label><label>إلى <input type="date" value="${S.t}" max="${today()}" onchange="LAB284.rng(null,this.value)"></label></div>`;
    if (S.R == null || S.R == "…") { if (S.R == null) setTimeout(load, 0); return h + `<p class="muted">جارٍ التحميل…</p></div>`; }
    if (S.R == "role") return h + `<p class="muted">لا تملك صلاحية عرض هذه الإحصائية.</p></div>`;
    if (S.R == "err") return h + `<p class="muted">تعذّر التحميل — <button class="btn ghost sm" onclick="LAB284.reload()">إعادة المحاولة</button></p></div>`;
    const all = (S.R.rows || []), L = build();
    const na = all.filter(r => r[6] != "h").length, nh = all.length - na, ns = new Set(all.map(r => r[0])).size;
    let SNx = []; on(() => { SNx = typeof SN != "undefined" ? SN : []; });
    const secs = [...new Set(Object.values(S.R.ss || {}))].sort((a, b) => (SNx.indexOf(a) + 1 || 999) - (SNx.indexOf(b) + 1 || 999));
    h += `<p style="margin:8px 0"><b>${A(ns)}</b> طالباً لهم تسجيل — غياب عن الدروس: <b class="red">${A(na)}</b> — هروب: <b class="amb">${A(nh)}</b> — أيام الدوام المسجّلة: ${A(S.R.days || 0)}</p>`;
    if (!all.length) return h + `<p class="muted">لا توجد غيابات أو هروب مسجّلة في هذه الفترة.</p></div>`;
    h += `<div class="tools"><select onchange="LAB284.sec(this.value)"><option value="">كل الشعب</option>${secs.map(s => `<option ${S.sec == s ? "selected" : ""}>${E(s)}</option>`).join("")}</select>
<input type="search" placeholder="بحث باسم الطالب" value="${E(S.q)}" oninput="LAB284.q(this.value)" style="max-width:220px">
<select onchange="LAB284.sort(this.value)"><option value="tot" ${S.sort == "tot" ? "selected" : ""}>الأكثر غياباً وهروباً</option><option value="h" ${S.sort == "h" ? "selected" : ""}>الأكثر هروباً</option><option value="sec" ${S.sort == "sec" ? "selected" : ""}>حسب الشعبة</option></select>
<button class="btn ghost sm" onclick="LAB284.print(0)">🖨️ طباعة الإحصائية</button><button class="btn ghost sm" onclick="LAB284.print(1)">🖨️ طباعة مع التفاصيل</button></div>
<div class="tw"><table><tr><th>ت</th><th class="l">الطالب</th><th class="l">الشعبة</th><th>غياب الدروس</th><th>الهروب</th><th>المجموع</th><th>الغياب اليومي</th><th class="l">المواد</th><th></th></tr>
${L.map((o, i) => `<tr><td>${A(i + 1)}</td><td class="l"><b>${E(o.n)}</b></td><td class="l">${E(o.s)}</td><td class="red"><b>${A(o.a)}</b></td><td class="amb"><b>${A(o.h)}</b></td><td><b>${A(o.tot)}</b></td><td>${A(o.dy)}</td><td class="l"><small>${sjTxt(o)}</small></td><td><button class="btn ghost sm" onclick="LAB284.tg('${E(o.id)}')">${S.open[o.id] ? "إخفاء" : "التفاصيل"}</button></td></tr>${S.open[o.id] ? `<tr><td></td><td colspan="8" class="l"><div class="tw"><table><tr><th>التاريخ</th><th>اليوم</th><th>الحصة</th><th class="l">المادة</th><th class="l">المدرس</th><th>الحالة</th></tr>${o.L.slice().sort((x, y) => y.d.localeCompare(x.d) || x.per - y.per).map(x => `<tr><td>${FD(x.d)}</td><td>${dayOf(x.d)}</td><td>${A(x.per)}</td><td class="l">${E(x.subj)}</td><td class="l">${E(x.t)}</td><td class="${x.st == "h" ? "amb" : "red"}"><b>${x.st == "h" ? "هارب" : "غائب"}</b></td></tr>`).join("")}</table></div></td></tr>` : ""}`).join("")}</table></div></div>`;
    return h;
  }
  function box() {
    const el = D.querySelector(".lab284"); if (!el) return;
    const sc = D.getElementById("scr"), y = sc ? sc.scrollTop : 0;
    const t = D.createElement("div"); t.innerHTML = view(); el.replaceWith(t.firstElementChild);
    if (sc) sc.scrollTop = y;
  }
  let qT = 0;
  W.LAB284 = {
    per(k) { S.per = k; const r = range(k); S.f = r[0]; S.t = r[1]; load(); },
    rng(f, t) { if (f) S.f = f; if (t) S.t = t; S.per = ""; if (S.f > S.t) { const x = S.f; S.f = S.t; S.t = x; } load(); },
    reload() { S.key = ""; load(); },
    sec(v) { S.sec = v; box(); },
    q(v) { S.q = v.trim(); clearTimeout(qT); qT = setTimeout(() => { box(); const i = D.querySelector('.lab284 input[type=search]'); if (i) { i.focus(); i.setSelectionRange(i.value.length, i.value.length); } }, 350); },
    sort(v) { S.sort = v; box(); },
    tg(id) { S.open[id] = !S.open[id]; box(); },
    async print(det) {
      if (!S.R || typeof S.R != "object") return;
      const L = build(); if (!L.length) return (W.toast || alert)("لا يوجد ما يُطبع", "err");
      try {
        const per = "من " + FD(S.f) + " إلى " + FD(S.t);
        const m = sheet137("إحصائية غياب وهروب الطلاب من الدروس — " + per + (S.sec ? " — " + S.sec : ""), ["الطالب", "الشعبة", "غياب الدروس", "الهروب", "المجموع", "الغياب اليومي", "المواد"],
          L.map(o => [o.n, o.s, A(o.a), A(o.h), A(o.tot), A(o.dy), sjTxt(o).replace(/<[^>]+>/g, "")].map(v => ({ v }))), [2.6, 1.4, 0.8, 0.8, 0.8, 0.8, 3.4], [40, 22, 10, 10, 10, 10, 60], 1);
        m.foot = ["المعاون", "المدير"]; m.noBig = 1;
        const sh = [m];
        if (det) {
          const rows = []; L.forEach(o => o.L.slice().sort((x, y) => x.d.localeCompare(y.d) || x.per - y.per).forEach((x, j) => rows.push([j ? "" : o.n, j ? "" : o.s, FD(x.d), dayOf(x.d), A(x.per), x.subj, x.t, x.st == "h" ? "هارب" : "غائب"].map(v => ({ v })))));
          const m2 = sheet137("تفاصيل غياب وهروب الطلاب من الدروس — " + per, ["الطالب", "الشعبة", "التاريخ", "اليوم", "الحصة", "المادة", "المدرس", "الحالة"], rows, [2.4, 1.3, 1.1, 0.9, 0.6, 1.4, 2, 0.8], [40, 22, 14, 10, 6, 20, 34, 8], 1);
          m2.noBig = 1; sh.push(m2);
        }
        if (typeof W.v202Exp == "function") await W.v202Exp("html", "إحصائية غياب الدروس", sh); else await exportSheets("pdf", "إحصائية غياب الدروس", sh);
      } catch (e) { console.error(e); (W.toast || alert)("تعذّر تجهيز الطباعة", "err"); }
    }
  };
  /* يظهر بقسم «الغياب اليومي» تحت صندوق غياب الدروس لليوم (v258) */
  const hook = () => {
    if (typeof V == "undefined" || typeof V.a != "function" || !V.a._v258) return false; if (V.a._v284) return true;
    const _va = V.a;
    V.a = function () {
      let h = _va.apply(this, arguments);
      try { h = view() + h; setTimeout(() => { const a = D.querySelector(".ad258"), b = D.querySelector(".lab284"); if (a && b && a.nextElementSibling !== b) a.after(b); }, 0); } catch (e) { console.warn("v284", e); }
      return h;
    };
    V.a._v258 = 1; V.a._v284 = 1; return true;
  };
  if (!hook()) { const t = setInterval(() => { if (hook()) clearInterval(t); }, 500); setTimeout(() => clearInterval(t), 60000); }
})();
