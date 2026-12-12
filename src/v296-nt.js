/* ===== v296 (6 Dec 2026) — صلاحية «التبليغات والبلاغات» لحسابات الصلاحيات + إصلاح الرجوع للرئيسية =====
   (١) صفحة كل مجموعة (شؤون الطلبة، الجداول…) چانت تعرض كل الأقسام حتى اللي ما مسموحة للحساب، والضغط عليها يرجّعه للرئيسية.
       هسه تنعرض بس الأقسام المسموحة (الإصلاح بـ hubKids و v215 — tools/inject296.py).
   (٢) قسم جديد «التبليغات والبلاغات» (nt296): إرسال تبليغ لكل المدرسين/كل الطلاب/الجميع، متابعة بلاغات الطلاب والمدرسين للإدارة
       والرد عليها، وإشعار بكل بلاغ جديد (إشعارات المتصفح، وتطبيق الأندرويد/الآيفون بالفحص الدوري). الخادم: stf op:nt296 و a:nt296i.
   (٣) حفظ الحسابات يرسل أسماء الأقسام (secn) حتى الخادم يكتب تبليغ «تم إعطاؤك صلاحيات إضافية…» لصاحب الحساب ببوابته. */
(function () {
  "use strict";
  const W = window, D = document, K = "nt296";
  const on = fn => { try { return fn(); } catch (e) { console.warn("v296", e); } };
  const G = n => { try { return (0, eval)(n); } catch (e) { return undefined; } };
  const E = s => typeof esc == "function" ? esc(s) : String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const I = n => typeof ic == "function" ? ic(n) : "";
  const AD = x => String(x).replace(/[0-9]/g, k => "٠١٢٣٤٥٦٧٨٩"[k]);
  const T = (m, k) => on(() => toast(m, k));
  const DT = d => { const x = new Date(d); if (isNaN(x)) return ""; const p = n => AD(n); return p(x.getDate()) + "‏/‏" + p(x.getMonth() + 1) + "‏/‏" + p(x.getFullYear()) + " — " + p(String(x.getHours()).padStart(2, "0")) + ":" + p(String(x.getMinutes()).padStart(2, "0")); };
  const gx = () => { const g = G("GX"); return g && g.on && g.tok ? g : null; };
  const dlg = () => G("DLG");
  const mine = () => { const d = dlg(); if (W.GXOWN) return true; return !!(d && !d.ro && (d.secs || []).includes(K)); };

  /* ---------- القسم بالقائمة (مجموعة «البوابة والإعدادات») ---------- */
  function reg() {
    const NAVI = G("NAVI"), TITLE = G("TITLE"), HDESC = G("HDESC"), HUBS = G("HUBS"), V = G("V");
    if (!NAVI || !V || !HUBS) return 0;
    if (!NAVI[K]) NAVI[K] = [K, "التبليغات والبلاغات", "mail"];
    if (TITLE) TITLE[K] = "التبليغات والبلاغات";
    if (HDESC) HDESC[K] = "تبليغ لكل المدرسين أو الطلاب أو الجميع، وبلاغات الطلاب والمدرسين والرد عليها";
    V[K] = view296;
    if (!HUBS.some(h => (h[4] || []).includes(K))) {
      if (typeof W.reorg215 == "function") on(W.reorg215);
      if (!HUBS.some(h => (h[4] || []).includes(K))) { const h = HUBS.find(x => x[0] == "gy") || HUBS[HUBS.length - 1]; if (h) { const i = h[4].indexOf("pp"); h[4].splice(i < 0 ? h[4].length : i + 1, 0, K); } }
      on(() => { const NG = G("NAVG0"); if (Array.isArray(NG)) { const home = NG[0]; NG.splice(0, NG.length, home, ...HUBS.map(h => [h[1], h[4].map(k => NAVI[k]).filter(Boolean)])); } });
    }
    return 1;
  }
  if (!reg()) { let n = 0; const t = setInterval(() => { if (reg() || ++n > 40) clearInterval(t); }, 250); }

  /* ---------- حفظ الحسابات: أسماء الأقسام للتبليغ ---------- */
  on(() => {
    (0, eval)(`(()=>{if(typeof prSave!="function"||prSave.__v296)return;const nm=L=>{const o={};(L||[]).forEach(k=>{o[k]=TITLE[k]||k});return o};const all=()=>{try{(ROLES&&ROLES.list||[]).forEach(a=>{if(a&&!a.own)a.secn=nm(a.secs)})}catch(e){}};const _s=prSave;prSave=function(){all();try{if(PRED)PRED.secn=nm([...document.querySelectorAll("input[name=prs]:checked")].map(e=>e.value))}catch(e){}return _s.apply(this,arguments)};prSave.__v296=1;const _t=prToggle;prToggle=function(){all();return _t.apply(this,arguments)}})()`);
  });

  /* ---------- الاتصال ---------- */
  async function call(o) {
    const g = gx(); if (!g) throw "net";
    const r = await api(Object.assign({ a: "stf", op: K, tok: g.tok }, o), g.url);
    if (r && r.err == "auth" && typeof gxRelogin == "function" && (await gxRelogin()) == 1) return api(Object.assign({ a: "stf", op: K, tok: gx().tok }, o), gx().url);
    return r;
  }
  const S = { rep: null, sent: [], f: "new", busy: 0, at: 0, err: "", files: [], seen: null };
  const LS = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { } };
  async function load(q) {
    if (S.busy) return; S.busy = 1;
    try {
      const r = await call({ q: "list" });
      if (r && r.ok) { const old = S.rep; S.rep = r.rep || []; S.sent = r.sent || []; S.err = ""; S.at = Date.now(); if (old) fresh(old); }
      else if (!S.rep) S.err = r && r.err == "role" ? "role" : "net";
    } catch (e) { if (!S.rep) S.err = "net"; }
    S.busy = 0;
    if (!q && G("cur") == K && !typing()) on(render);
  }
  const typing = () => { const a = D.activeElement; return !!(a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && a.closest && a.closest(".nt296")); };
  /* بلاغ جديد والصفحة مفتوحة: تنبيه */
  function fresh(old) {
    const had = new Set(old.map(r => r.id)), nw = S.rep.filter(r => !had.has(r.id) && r.st == "new");
    if (!nw.length) return;
    T("بلاغ جديد من " + (nw[0].n || "") + (nw.length > 1 ? " و" + AD(nw.length - 1) + " غيره" : ""));
    on(() => { if ("Notification" in W && Notification.permission == "granted" && D.hidden) new Notification("بلاغ جديد من " + (nw[0].n || ""), { body: String(nw[0].t || "").slice(0, 160), icon: "icon-192.png", tag: "rp" + nw[0].id }); });
  }
  const newN = () => (S.rep || []).filter(r => r.st == "new").length;

  /* ---------- الصفحة ---------- */
  function view296() {
    on(() => { W.CURX = null; });
    if (!mine()) return typeof emptyState == "function" ? emptyState("هذا القسم غير متاح لحسابك", "") : "";
    if (!S.rep && !S.busy) setTimeout(() => load(), 0);
    const ro = !!(dlg() && dlg().ro);
    const L = (S.rep || []).filter(r => S.f == "all" || r.st == "new");
    const nn = newN();
    const send = `<div class="box nt296"><h3>${I("mail")} إرسال تبليغ</h3>
      <div class="grid2" style="display:grid;gap:10px;grid-template-columns:repeat(auto-fit,minmax(220px,1fr))">
      <label>إلى<select id="nt_to"><option value="allT">كل المدرسين</option><option value="allS">كل الطلاب</option><option value="all">الجميع (المدرسون والطلاب)</option></select></label>
      <label>العنوان<input id="nt_t" maxlength="120" placeholder="عنوان التبليغ"></label></div>
      <label>نص التبليغ<textarea id="nt_b" style="min-height:110px" placeholder="اكتب التبليغ هنا"></textarea></label>
      <label>مرفقات (اختياري — صور أو PDF، حتى ٥ ملفات)<input id="nt_f" type="file" multiple accept="image/*,application/pdf" onchange="nt296Files(this)"></label>
      <div class="sub" id="nt_fl">${S.files.length ? "الملفات: " + S.files.map(f => E(f.n)).join("، ") : ""}</div>
      <div class="tools"><button class="btn" id="nt_go" onclick="nt296Send()">${I("ok")} إرسال التبليغ</button></div></div>`;
    const card = r => `<div class="box nt296r" style="border-inline-start:4px solid ${r.st == "new" ? "#c0392b" : "#2e8b57"}">
      <div style="display:flex;justify-content:space-between;gap:8px;flex-wrap:wrap"><b>${E(r.n || "—")} <span class="sub">(${r.k == "t" ? "مدرس" : "طالب"})</span></b><span class="sub">${DT(r.d)} ${r.st == "new" ? '<span class="chip bad">جديد</span>' : '<span class="chip good">تم</span>'}</span></div>
      <p style="white-space:pre-wrap;margin:8px 0">${E(r.t)}</p>
      ${r.f && r.f.length ? `<div class="sub">المرفقات: ${r.f.map(f => `<a href="${E(f.u)}" target="_blank" rel="noopener">${E(f.n || "ملف")}</a>`).join("، ")}</div>` : ""}
      ${r.r ? `<div class="box" style="background:#f3faf6;margin:8px 0 0"><b>الرد${r.rd ? " — " + DT(r.rd) : ""}:</b><p style="white-space:pre-wrap;margin:4px 0 0">${E(r.r)}</p></div>` : ""}
      ${ro ? "" : `<div class="nt296" style="margin-top:8px"><textarea id="nr_${r.id}" style="min-height:60px" placeholder="${r.r ? "رد آخر…" : "اكتب الرد…"}"></textarea>
      <div class="tools"><button class="btn sm" onclick="nt296Reply('${r.id}',this)">${I("ok")} إرسال الرد</button>${r.st == "new" ? `<button class="btn ghost sm" onclick="nt296St('${r.id}','done')">تم — بدون رد</button>` : `<button class="btn ghost sm" onclick="nt296St('${r.id}','new')">إعادة فتح</button>`}</div></div>`}</div>`;
    const reps = `<div class="box"><h3>${I("mail")} البلاغات من الطلاب والمدرسين ${nn ? `<span class="chip bad">${AD(nn)} جديد</span>` : ""}</h3>
      <div class="tools"><button class="btn ${S.f == "new" ? "" : "ghost"} sm" onclick="nt296F('new')">الجديدة (${AD(nn)})</button><button class="btn ${S.f == "all" ? "" : "ghost"} sm" onclick="nt296F('all')">كل البلاغات (${AD((S.rep || []).length)})</button><button class="btn ghost sm" onclick="nt296Load()">تحديث</button></div>
      ${S.err == "role" ? '<p class="muted">لا تملك صلاحية هذا القسم.</p>' : S.err == "net" && !S.rep ? '<p class="muted">تعذّر الاتصال — حاول مرة أخرى.</p>' : !S.rep ? '<p class="muted">جارٍ التحميل…</p>' : L.length ? L.map(card).join("") : `<p class="muted">${S.f == "new" ? "لا توجد بلاغات جديدة." : "لا توجد بلاغات."}</p>`}</div>`;
    const sent = S.sent.length ? `<details class="box"><summary><b>تبليغاتي المرسلة (${AD(S.sent.length)})</b></summary><div class="tw"><table><tr><th class="l">العنوان</th><th>إلى</th><th>التاريخ</th></tr>${S.sent.map(n => `<tr><td class="l">${E(n.title)}</td><td>${{ all: "الجميع", allS: "كل الطلاب", allT: "كل المدرسين" }[n.scope] || (n.scope == "grd" && W.grd298 ? E(W.grd298(n.target)) : "")}</td><td>${DT(n.date)}</td></tr>`).join("")}</table></div></details>` : "";
    return `<div class="vh"><h2>التبليغات والبلاغات</h2><span class="sub">إرسال تبليغ ومتابعة بلاغات الطلاب والمدرسين والرد عليها</span></div>${notifBan()}${ro ? "" : send}${reps}${sent}`;
  }

  /* ---------- الإجراءات ---------- */
  W.nt296Load = () => load();
  W.nt296F = f => { S.f = f; render(); };
  W.nt296Files = async inp => {
    const L = [...(inp.files || [])].slice(0, 5), out = [];
    for (const f of L) {
      if (f.size > 8e6) { T("الملف «" + f.name + "» أكبر من ٨ ميغابايت", "err"); continue; }
      const d = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result).split(",")[1] || ""); r.onerror = no; r.readAsDataURL(f); });
      out.push({ n: f.name, m: f.type || "application/octet-stream", d });
    }
    S.files = out; const x = D.getElementById("nt_fl"); if (x) x.textContent = out.length ? "الملفات: " + out.map(f => f.n).join("، ") : "";
  };
  W.nt296Send = async () => {
    const to = D.getElementById("nt_to").value, t = D.getElementById("nt_t").value.trim(), b = D.getElementById("nt_b").value.trim();
    if (!t && !b) return T("اكتب عنوان التبليغ أو نصه", "err");
    const [scope, target] = to.split("|"), who = { allT: "كل المدرسين", allS: "كل الطلاب", all: "الجميع (المدرسين والطلاب)" }[scope] || D.getElementById("nt_to").selectedOptions[0].textContent;
    if (!confirm("سيُرسل التبليغ إلى " + who + ". هل تريد المتابعة؟")) return;
    const btn = D.getElementById("nt_go"); if (btn) { btn.disabled = true; btn.textContent = "⏳ جارٍ الإرسال…"; }
    try {
      const r = await call({ q: "send", scope, target: target || "", title: t, body: b, files: S.files, cid: "n" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6) });
      if (r && r.ok) { T(r.dup ? "أُرسل هذا التبليغ سابقاً" : "أُرسل التبليغ إلى " + who); S.files = []; D.getElementById("nt_t").value = ""; D.getElementById("nt_b").value = ""; await load(1); render(); return; }
      T(r && r.err == "role" ? "لا تملك صلاحية الإرسال" : "لم يُرسل التبليغ — حاول مرة أخرى", "err");
    } catch (e) { T("لم يُرسل التبليغ — تحقق من الإنترنت", "err"); }
    if (btn) { btn.disabled = false; btn.innerHTML = I("ok") + " إرسال التبليغ"; }
  };
  W.nt296Reply = async (id, btn) => {
    const ta = D.getElementById("nr_" + id), body = ta ? ta.value.trim() : ""; if (!body) return T("اكتب الرد أولاً", "err");
    btn.disabled = true; const t0 = btn.innerHTML; btn.textContent = "⏳ جارٍ الإرسال…";
    try {
      const r = await call({ q: "reply", id, body, cid: "rr" + Date.now().toString(36) });
      if (r && r.ok) { T("أُرسل الرد إلى صاحب البلاغ"); await load(1); render(); return; }
      T("لم يُرسل الرد — حاول مرة أخرى", "err");
    } catch (e) { T("لم يُرسل الرد — تحقق من الإنترنت", "err"); }
    btn.disabled = false; btn.innerHTML = t0;
  };
  W.nt296St = async (id, st) => { try { const r = await call({ q: "status", id, st }); if (r && r.ok) { await load(1); render(); } else T("تعذّر الحفظ", "err"); } catch (e) { T("تعذّر الحفظ", "err"); } };

  /* ---------- الإشعارات ---------- */
  const canPush = () => "serviceWorker" in navigator && "PushManager" in W && "Notification" in W && !/SinaiSchoolApp|SinaiIOS/.test(navigator.userAgent);
  function notifBan() {
    if (!canPush() || Notification.permission != "default") return "";
    return `<div class="banner" id="nb296">${I("bell")} <span><b>فعّل الإشعارات</b> ليصلك إشعار عند وصول بلاغ جديد من الطلاب أو المدرسين.</span> <button class="btn sm" onclick="nt296Push(1).then(ok=>{const b=document.getElementById('nb296');if(b)b.remove();toast(ok?'تفعّلت الإشعارات ✓':'لم تُفعَّل — فعّلها من إعدادات المتصفح',ok?'':'err')})">تفعيل</button></div>`;
  }
  const ub = s => { const p = "=".repeat((4 - s.length % 4) % 4), b = atob((s + p).replace(/-/g, "+").replace(/_/g, "/")); return Uint8Array.from(b, c => c.charCodeAt(0)); };
  async function push(ask) {
    const g = gx(); if (!g || !mine() || W.GXOWN) return 0;
    const pbody = { a: "nt296i", u: g.u, h: g.h };
    /* تطبيق الأندرويد/الآيفون: فحص دوري بالخلفية */
    on(() => { const A = W.SinaiApp; if (A && typeof A.setPoll == "function") { const k = g.url + "|" + g.u; if (LS("nt296app") != k) { try { A.enableNotify && A.enableNotify(); } catch (e) { } A.setPoll(g.url, JSON.stringify(pbody)); LS("nt296app", k); } } });
    if (!canPush()) return 0;
    try {
      if (Notification.permission == "denied") return 0;
      if (Notification.permission != "granted") { if (!ask) return 0; if ((await Notification.requestPermission()) != "granted") return 0; }
      const reg = await navigator.serviceWorker.ready;
      const vk = await api({ a: "vapid" }, g.url); if (!vk || !vk.k) return 0;
      let s = await reg.pushManager.getSubscription();
      if (s && LS("nt296k") && LS("nt296k") != vk.k) { try { await s.unsubscribe(); } catch (e) { } s = null; }
      if (!s) s = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: ub(vk.k) });
      LS("nt296k", vk.k);
      const sig = g.u + "|" + s.endpoint;
      if (LS("nt296p") != sig) { const r = await call({ q: "psub", sub: JSON.stringify(s) }); if (r && r.ok) LS("nt296p", sig); }
      /* الإشعار يعرض اسم صاحب البلاغ (sw يسأل nt296i) — إذا الجهاز مو مسجّل بالبوابة */
      try { const c = await caches.open("sinai-push"), m = await c.match("ctx"); let x = null; try { x = m ? await m.json() : null; } catch (e) { } if (!x || (x.body && x.body.a == "nt296i")) await c.put("ctx", new Response(JSON.stringify({ url: g.url, body: pbody }), { headers: { "Content-Type": "application/json" } })); } catch (e) { }
      return 1;
    } catch (e) { console.warn("push296", e); return 0; }
  }
  W.nt296Push = push;

  /* فحص دوري: البلاغات الجديدة (كل دقيقة؛ كل ٢٠ ثانية والقسم مفتوح) + رقم على القسم */
  let last = 0;
  setInterval(() => on(() => {
    if (!gx() || !mine() || D.hidden) return;
    const open = G("cur") == K, gap = open ? 2e4 : 6e4;
    if (Date.now() - last < gap) return; last = Date.now(); load(!open);
  }), 5e3);
  setInterval(() => on(() => { if (gx() && mine()) push(0); }), 6e4);
  setTimeout(() => on(() => { if (gx() && mine()) push(0); }), 6e3);
  /* بطاقة القسم وزر القائمة: عدد البلاغات الجديدة */
  new MutationObserver(() => on(() => {
    const n = newN(); D.querySelectorAll(`[onclick="view('${K}')"]`).forEach(b => {
      let x = b.querySelector(".nb296"); if (!n) { if (x) x.remove(); return; }
      if (!x) { x = D.createElement("span"); x.className = "nb296"; x.style.cssText = "background:#c0392b;color:#fff;border-radius:10px;padding:0 7px;font-size:12px;margin-inline-start:6px"; b.appendChild(x); }
      if (x.textContent != AD(n)) x.textContent = AD(n);
    });
  })).observe(D.documentElement, { childList: true, subtree: true });
})();
