/* ===== v300 (2026-12-13، طلب المستخدم): صلاحيات مدير المدرسة بحساب الصلاحيات (مو بحساب المدرس بالبوابة) =====
   (١) قسم «درجات المدرسين» (tg300) لحسابات الصلاحيات: نفس صندوق الإدارة (المدرسون ← المادة والصف ← الشعب ← الدرجات)
       + البحث عن طالب (v299). الطلبات تمر بالخادم stf op:"tg300" بدل أوامر الإدارة بالسر.
   (٢) «التبليغات والبلاغات» (nt296): الإرسال أيضاً لشعبة واحدة أو مدرس واحد أو طالب واحد. */
(function () {
  "use strict";
  const W = window, D = document, K = "tg300";
  const on = fn => { try { return fn(); } catch (e) { console.warn("v300", e); } };
  const G = n => { try { return (0, eval)(n); } catch (e) { return undefined; } };
  const I = n => typeof ic == "function" ? ic(n) : "";
  const gx = () => { const g = G("GX"); return g && g.on && g.tok ? g : null; };
  const staff = () => { const d = G("DLG"); return !W.GXOWN && !!d; };

  async function stf(o) {
    const g = gx(); if (!g) return { err: "net" };
    let r = await RAW(Object.assign({ a: "stf", op: K, tok: g.tok }, o), g.url);
    if (r && r.err == "auth" && typeof gxRelogin == "function" && (await gxRelogin()) == 1) r = await RAW(Object.assign({ a: "stf", op: K, tok: gx().tok }, o), gx().url);
    return r;
  }
  /* أوامر «درجات المدرسين» بالإدارة (tgrT/tgrS/tgrDet) ← حساب الصلاحيات */
  let RAW = null;
  on(() => {
    RAW = G("api"); if (typeof RAW != "function" || RAW.__v300) return;
    const wrap = function (b, url, ...x) {
      if (b && b.a == "admin" && /^tgr(T|S|Det)$/.test(b.op || "") && staff()) return stf({ q: b.op, tkey: b.tkey, skey: b.skey, subj: b.subj, label: b.label });
      return RAW.call(this, b, url, ...x);
    };
    wrap.__v300 = 1; W.__api300 = wrap; (0, eval)("api = window.__api300");
  });

  /* ---------- القسم ---------- */
  const S = { tgc: null, busy: 0, err: "" };
  async function load() {
    if (S.busy) return; S.busy = 1;
    try { const r = await stf({ q: "tgc" }); if (r && r.ok) { S.tgc = r.tgc || []; S.err = ""; W.APID300 = { tgc: S.tgc }; } else S.err = r && r.err == "role" ? "role" : "net"; } catch (e) { S.err = "net"; }
    S.busy = 0; if (G("cur") == K) on(render);
  }
  function view300() {
    if (S.tgc == null && !S.busy) setTimeout(load, 0);
    const hd = `<div class="hubhd"><h2>درجات المدرسين</h2></div>`;
    if (S.tgc == null) return hd + `<div class="box"><p class="muted">${S.err == "role" ? "لا تملك صلاحية هذا القسم." : S.err ? "تعذّر التحميل — تحقق من الإنترنت. <button class='btn sm' onclick='tg300R()'>إعادة المحاولة</button>" : "جارٍ تحميل درجات المدرسين…"}</p></div>`;
    let h = ""; on(() => { h = W.grBox300 ? W.grBox300({ tgc: S.tgc }) : ""; });
    return hd + `<div class="tools"><button class="btn ghost sm" onclick="tg300R()">${I("sync")} تحديث</button></div>` + (h || `<div class="box"><p class="muted">تعذّر عرض القسم.</p></div>`);
  }
  W.tg300R = () => { S.tgc = null; S.err = ""; on(render); };
  function reg() {
    const NAVI = G("NAVI"), TITLE = G("TITLE"), HDESC = G("HDESC"), HUBS = G("HUBS"), V = G("V");
    if (!NAVI || !V || !HUBS || !HUBS.length) return 0;
    if (!NAVI[K]) NAVI[K] = [K, "درجات المدرسين", "pen"];
    if (TITLE) TITLE[K] = "درجات المدرسين";
    if (HDESC) HDESC[K] = "الاطلاع على درجات كل المدرسين والبحث عن طالب لعرض درجاته";
    V[K] = view300;
    if (!HUBS.some(h => (h[4] || []).includes(K))) {
      const h = HUBS.find(x => (x[4] || []).includes("g")) || HUBS[HUBS.length - 1];
      if (h) { const i = h[4].indexOf("g"); h[4].splice(i < 0 ? h[4].length : i + 1, 0, K); }
      on(() => { const NG = G("NAVG0"); if (Array.isArray(NG)) { const home = NG[0]; NG.splice(0, NG.length, home, ...HUBS.map(h => [h[1], h[4].map(k => NAVI[k]).filter(Boolean)])); } });
    }
    return 1;
  }
  if (!reg()) { let n = 0; const t = setInterval(() => { if (reg() || ++n > 40) clearInterval(t); }, 250); }

  /* ---------- (٢) التبليغ لشعبة/مدرس/طالب من «التبليغات والبلاغات» ---------- */
  const opt = (v, t) => { const o = D.createElement("option"); o.value = v; o.textContent = t; return o; };
  const grp = (l, L) => { const g = D.createElement("optgroup"); g.label = l; L.forEach(([v, t]) => g.appendChild(opt(v, t))); return g; };
  const addOne = s => {
    if (!s || s.querySelector("optgroup[data-300]")) return;
    let secs = [], T = [], SS = [];
    on(() => { secs = (G("SN") || []).slice(); });
    on(() => { T = (G("STF") || []).filter(f => f && f.id && f.name && (f.status || "مستمر") == "مستمر").map(f => [f.id, f.name]).sort((a, b) => a[1].localeCompare(b[1], "ar")); });
    on(() => { const STA = G("STA"); SS = (typeof STA == "function" ? STA() : []).filter(x => x && x.id && x.n && !x.x).map(x => [x.id, x.n, x.s || ""]); });
    if (!secs.length && !T.length) return;
    const a = grp("شعبة واحدة", secs.map(x => ["sec|" + x, x])); a.setAttribute("data-300", "1"); s.appendChild(a);
    if (T.length) s.appendChild(grp("مدرس واحد", T.map(x => ["one|t:" + x[0], x[1]])));
    secs.forEach(sc => { const L = SS.filter(x => x[2] == sc).map(x => ["one|s:" + x[0], x[1]]); if (L.length) s.appendChild(grp("طالب من " + sc, L)); });
  };
  let tm = 0;
  const run = () => { tm = 0; on(() => addOne(D.getElementById("nt_to"))); };
  new MutationObserver(() => { if (!tm) tm = setTimeout(run, 40); }).observe(D.documentElement, { childList: true, subtree: true });
})();
