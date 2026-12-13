/* ===== v299 (2026-12-13، طلب المستخدم): «عند البحث عن طالب بدرجات المدرسين تطلع درجات الطالب الشهرية واليومية لكل مادة — مرتبة»
   خانة بحث أعلى «درجات المدرسين» (الإدارة وبوابة مدير المدرسة) ← اسم الطالب ← بطاقة لكل مادة: جدول الشهري حسب الفصل + الامتحانات اليومية بالتاريخ. */
(function () {
  "use strict";
  const W = window, D = document;
  const on = f => { try { f(); } catch (e) { console.warn("v299", e); } };
  const E = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const A = n => String(n == null ? "" : n).replace(/\d/g, d => "٠١٢٣٤٥٦٧٨٩"[d]);
  const NZ = s => String(s || "").replace(/[ً-ْـ]/g, "").replace(/[أإآ]/g, "ا").replace(/ة/g, "ه").replace(/[ىئ]/g, "ي").replace(/ؤ/g, "و").replace(/(^|\s)عبد\s+/g, "$1عبد").replace(/\s+/g, " ").trim();
  /* حالة كل مكان لوحده: a = الإدارة، g = بوابة المدير */
  const ST299 = { a: { q: "", sk: "", R: {}, L: null }, g: { q: "", sk: "", R: {}, L: null, who: "" } };
  let FOCUS = "";

  const cred = () => { const n = (typeof nid133K == "function" && typeof lsG == "function") ? (lsG(nid133K(PS.kind, PS.key)) || "") : ""; return { kind: PS.kind, key: PS.key, phone: PS.phone, nid: n }; };
  const call = (m, b) => m == "a" ? api(Object.assign({ a: "admin", secret: (APIK || {}).secret, op: b.op == "stu" ? "tgrS" : b.op }, b.skey ? { skey: b.skey } : {}), (APIK || {}).url)
    : (typeof api71 == "function" ? api71 : api)(Object.assign({ a: "tgv257" }, b, cred()), 45e3);

  const students = m => {
    if (m == "a") { let L = []; on(() => { L = (typeof STA == "function" ? STA() : ST || []).filter(x => x && x.n && !x.x).map(x => [x.id, x.n, x.s || ""]); }); return L; }
    return ST299.g.L;
  };
  async function loadList() {
    const S = ST299.g; if (S.L || S.busy) return; S.busy = 1;
    try { const r = await call("g", { op: "studs" }); if (r && r.ok) S.L = r.studs || []; else S.err = 1; } catch (e) { S.err = 1; }
    S.busy = 0; fill("g");
  }
  async function load(m, sk) {
    const S = ST299[m]; S.R[sk] = "…"; fill(m);
    for (let i = 0; i < 2; i++) {
      try { const r = await call(m, { op: "stu", skey: sk }); if (r && r.ok) { S.R[sk] = r; break; } S.R[sk] = "err"; } catch (e) { S.R[sk] = "err"; }
      if (i == 0) await new Promise(r => setTimeout(r, 1200));
    }
    fill(m);
  }

  const ORD = ["إسلامي", "عربي", "إنكليزي", "انكليزي", "كرد", "رياضيات", "فيزياء", "كيمياء", "أحياء", "احياء", "تاريخ", "جغراف", "اقتصاد", "فلسف", "علم النفس", "اجتماع", "حاسوب", "جرائم", "فني", "رياضة"];
  const oIx = sj => { const i = ORD.findIndex(k => String(sj).includes(k)); return i < 0 ? 99 : i; };
  const DAY = /^(?:امتحان يومي|يومي)(?: \/ قصير)? — (\d{4})-(\d{2})-(\d{2})(?: — من (\d+))?(?: — (.*))?$/;
  const MON = /^الشهر (الأول|الثاني|الثالث) — الفصل (الأول|الثاني)$/, AVG = /^معدل الفصل (الأول|الثاني)$/;
  const show = r => { const s = W.gShow246 ? W.gShow246(r.val, r.x, r.label) : { t: A(r.val), red: W.gRed235 && W.gRed235(r.val, r.label) }; return { t: String(s.t == null ? "" : s.t), red: s.red }; };
  const det = r => [r.x && W.gX246 ? W.gX246(r.x) : "", r.note || ""].filter(Boolean).join(" — ");
  const td = r => { if (!r) return '<td class="muted">—</td>'; const s = show(r), d = det(r); return `<td class="${s.red ? "red" : ""}"><b>${E(s.t) || "—"}</b>${d ? `<small>${E(d)}</small>` : ""}</td>`; };

  function subject(sj, rows) {
    const M = {}, days = [], other = [], seen = {};
    rows.forEach(r => { /* الأحدث أولاً من الخادم: أول قيمة لكل نوع هي المعتمدة */
      if (seen[r.label]) return; seen[r.label] = 1;
      let m; if ((m = r.label.match(MON))) M[m[2] + "|" + m[1]] = r; else if ((m = r.label.match(AVG))) M[m[1] + "|م"] = r; else if (/يومي/.test(r.label)) days.push(r); else other.push(r);
    });
    const names = [...new Set(rows.map(r => r.t).filter(Boolean))].join("، ");
    const third = M["الأول|الثالث"] || M["الثاني|الثالث"];
    const cols = ["الأول", "الثاني"].concat(third ? ["الثالث"] : [], ["م"]);
    const sems = ["الأول", "الثاني"].filter(s => cols.some(c => M[s + "|" + c]));
    const mon = sems.length ? `<div class="tw"><table class="t299"><tr><th>الفصل</th>${cols.map(c => `<th>${c == "م" ? "المعدل" : "شهر " + ({ "الأول": "١", "الثاني": "٢", "الثالث": "٣" })[c]}</th>`).join("")}</tr>${sems.map(s => `<tr><th>${s}</th>${cols.map(c => td(M[s + "|" + c])).join("")}</tr>`).join("")}</table></div>` : '<p class="muted none299">لا توجد درجات شهرية بعد.</p>';
    days.sort((a, b) => a.label.localeCompare(b.label));
    const day = days.length ? `<h5>الامتحانات اليومية (${A(days.length)})</h5><div class="tw"><table class="t299 d299"><tr><th>التاريخ</th><th class="l">الموضوع</th><th>الدرجة</th></tr>${days.map(r => {
      const m = r.label.match(DAY), s = show(r), mx = m && m[4];
      const dt = m ? A(+m[3]) + "‏/‏" + A(+m[2]) + "‏/‏" + A(m[1]) : E(r.label);
      const v = s.t && mx && !/من|غ|م/.test(s.t) ? s.t + " من " + A(mx) : s.t;
      return `<tr><td>${dt}</td><td class="l">${E([m && m[5], det(r)].filter(Boolean).join(" — "))}</td><td class="${s.red ? "red" : ""}"><b>${E(v) || "—"}</b></td></tr>`;
    }).join("")}</table></div>` : "";
    const ex = other.length ? `<p class="o299">${other.map(r => { const s = show(r); return `<span class="${s.red ? "red" : ""}">${E(r.label)}: <b>${E(s.t)}</b></span>`; }).join("")}</p>` : "";
    return `<section class="sj299"><h4>${E(sj)}${names ? ` <small>${E(names)}</small>` : ""}</h4>${mon}${day}${ex}</section>`;
  }

  function result(m) {
    const S = ST299[m], R = S.R[S.sk], L = students(m) || [], x = L.find(y => y[0] == S.sk);
    const head = `<div class="h299"><div><b>${E(x ? x[1] : "")}</b><small>${E(x ? x[2] : "")}</small></div><span><button type="button" class="btn ghost sm" data-a="re">تحديث</button> <button type="button" class="btn ghost sm" data-a="x">إغلاق</button></span></div>`;
    if (R == null || R == "…") return head + '<p class="muted">جارٍ التحميل…</p>';
    if (R == "err") return head + '<p class="muted">تعذّر التحميل — تأكد من الإنترنت ثم اضغط «تحديث».</p>';
    const by = {}; (R.rows || []).forEach(r => { (by[r.subj || "—"] = by[r.subj || "—"] || []).push(r); });
    const have = Object.keys(by).sort((a, b) => oIx(a) - oIx(b) || a.localeCompare(b, "ar"));
    const miss = []; (R.subs || []).forEach(([sj, t]) => { if (!by[sj] && !miss.some(z => z[0] == sj)) miss.push([sj, t]); });
    miss.sort((a, b) => oIx(a[0]) - oIx(b[0]));
    return head + (have.length ? `<div class="g299">${have.map(sj => subject(sj, by[sj])).join("")}</div>` : '<p class="muted">لم تُرسل درجات لهذا الطالب بعد.</p>')
      + (miss.length ? `<p class="miss299"><b>مواد لم تُرسل درجاتها بعد:</b> ${miss.map(([sj, t]) => E(sj) + (t ? " (" + E(t.split(/\s+/).slice(0, 2).join(" ")) + ")" : "")).join("، ")}</p>` : "");
  }
  function hits(m) {
    const S = ST299[m]; if (S.sk) return "";
    const t = NZ(S.q).split(" ").filter(Boolean); if (!t.length) return "";
    const L = students(m); if (!L) return `<p class="muted">${S.err ? "تعذّر تحميل الأسماء — تأكد من الإنترنت ثم أعد الكتابة." : "جارٍ تحميل أسماء الطلاب…"}</p>`;
    const q = t.join(" ");
    const F = L.map(x => [x, NZ(x[1])]).filter(([, n]) => t.every(w => n.includes(w))).sort((a, b) => (b[1].startsWith(q) - a[1].startsWith(q)) || a[1].localeCompare(b[1], "ar"));
    if (!F.length) return '<p class="muted">لا يوجد طالب بهذا الاسم.</p>';
    return `<div class="l299">${F.slice(0, 12).map(([x]) => `<button type="button" data-sk="${E(x[0])}"><b>${E(x[1])}</b><small>${E(x[2])}</small></button>`).join("")}</div>${F.length > 12 ? `<p class="muted">وغيرهم ${A(F.length - 12)} — أكمل كتابة الاسم.</p>` : ""}`;
  }
  function fill(m) {
    D.querySelectorAll('.f299[data-m="' + m + '"]').forEach(f => {
      const S = ST299[m], out = f.querySelector(".r299"); if (!out) return;
      out.innerHTML = S.sk ? result(m) : hits(m);
      f.parentElement.classList.toggle("has299", !!S.sk);
    });
  }
  function mount(box, m) {
    const h = box.querySelector(":scope>h3"); if (!h || box.querySelector(":scope>.f299")) return;
    const S = ST299[m];
    if (m == "g") { const who = (typeof PS != "undefined" && PS && PS.key) || ""; if (S.who != who) Object.assign(S, { who, q: "", sk: "", R: {}, L: null, err: 0, busy: 0 }); }
    const f = D.createElement("div"); f.className = "f299"; f.dataset.m = m;
    f.innerHTML = `<input type="search" class="q299" placeholder="ابحث عن طالب بالاسم لعرض درجاته" autocomplete="off" aria-label="ابحث عن طالب"><div class="r299"></div>`;
    h.after(f);
    const i = f.querySelector("input"); i.value = S.q;
    i.addEventListener("input", () => { S.q = i.value; S.sk = ""; S.err = 0; if (m == "g") loadList(); fill(m); });
    i.addEventListener("focus", () => { FOCUS = m; if (m == "g") loadList(); });
    i.addEventListener("blur", () => setTimeout(() => { if (i.isConnected && FOCUS == m) FOCUS = ""; }, 200));
    f.addEventListener("click", e => {
      const b = e.target.closest("button"); if (!b) return;
      if (b.dataset.sk) { S.sk = b.dataset.sk; const x = (students(m) || []).find(y => y[0] == S.sk); if (x) { S.q = x[1]; i.value = x[1]; } load(m, S.sk); }
      else if (b.dataset.a == "x") { S.sk = ""; S.q = ""; i.value = ""; fill(m); }
      else if (b.dataset.a == "re" && S.sk) load(m, S.sk);
    });
    if (FOCUS == m) i.focus({ preventScroll: true });
    fill(m);
  }
  const scan = () => on(() => { D.querySelectorAll(".box.tg247").forEach(b => mount(b, "a")); D.querySelectorAll(".box.gv257").forEach(b => mount(b, "g")); });
  on(() => {
    const st = D.createElement("style");
    st.textContent = `.f299{margin:0 0 10px;min-width:0}.f299 .q299{width:100%;box-sizing:border-box;padding:11px 14px;border:1.5px solid var(--accent,#1e5a46);border-radius:12px;font:inherit;background:#fff;color:inherit}.box.has299>:not(h3):not(.f299){display:none!important}.l299{display:flex;flex-direction:column;gap:4px;margin-top:6px}.l299 button{display:flex;justify-content:space-between;gap:10px;align-items:center;text-align:start;padding:9px 12px;border:1px solid var(--line,#e3e9e5);border-radius:10px;background:#fff;font:inherit;color:inherit;cursor:pointer}.l299 small{color:#6b7a74;white-space:nowrap}.h299{display:flex;flex-wrap:wrap;justify-content:space-between;align-items:center;gap:8px;margin:10px 0}.h299 b{font-size:17px}.h299 small{display:block;color:#6b7a74}.g299{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,420px),1fr));gap:10px;align-items:start}.sj299{border:1px solid var(--line,#e3e9e5);border-radius:14px;padding:10px;background:#f7faf8;min-width:0}.sj299 h4{margin:0 0 8px;font-size:15.5px;color:var(--accent,#1e5a46)}.sj299 h4 small{font-weight:400;color:#6b7a74;font-size:12.5px}.sj299 h5{margin:10px 0 5px;font-size:13.5px}.sj299 .tw{max-width:100%;overflow-x:auto}table.t299{width:100%;border-collapse:collapse;background:#fff}table.t299 th,table.t299 td{padding:6px 5px;border:1px solid var(--line,#e3e9e5);text-align:center;font-size:13.5px}table.t299 td.l{text-align:start}table.t299.t299 th,table.t299.t299 td{min-width:0}@media(max-width:520px){.sj299{padding:8px 6px}table.t299.t299 th,table.t299.t299 td{padding:5px 3px;font-size:12.5px}table.t299 td small{font-size:10px}}table.t299 td small{display:block;color:#6b7a74;font-size:11px}table.t299 td.red b,.o299 .red b{color:#c0262d!important}.o299{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0 0}.o299 span{background:#fff;border:1px solid var(--line,#e3e9e5);border-radius:99px;padding:4px 10px;font-size:13px}.none299{margin:0;font-size:13px}.miss299{margin:10px 0 0;font-size:13.5px;line-height:1.8}`;
    D.head.appendChild(st);
  });
  let T = 0; new MutationObserver(() => { if (T) return; T = 1; Promise.resolve().then(() => { T = 0; scan(); }); }).observe(D.documentElement, { childList: true, subtree: true });
  scan();
})();
