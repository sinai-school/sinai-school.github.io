/* v278: مسودة «تبليغ جديد» (حسابات وتبليغات البوابة) ما تنمسح لما الصفحة تتحدّث وحدها.
   السبب: تحديث البيانات التلقائي يعيد رسم القسم فتنبني الخانات من جديد فارغة.
   الحل: كل كتابة/اختيار ينحفظ (الذاكرة + localStorage)، وبعد أي إعادة رسم يرجع وحده؛ وينمسح بس بعد ما ينرسل التبليغ فعلاً. */
(function () {
  const W = window, D = document, K = "an278", IDS = ["an_to", "an_c", "an_t", "an_b"];
  let DR = {}, FILES = null, busy = 0;
  try { DR = JSON.parse(localStorage.getItem(K) || "{}") || {}; if (DR.at && Date.now() - DR.at > 3 * 864e5) DR = {}; } catch (e) { DR = {}; }
  const save = () => { DR.at = Date.now(); try { localStorage.setItem(K, JSON.stringify(DR)); } catch (e) { } };
  const clear = () => { DR = {}; FILES = null; try { localStorage.removeItem(K); } catch (e) { } };
  W.an278clear = clear;
  const grab = el => {
    if (!el || !el.id) return;
    if (IDS.includes(el.id)) {
      DR[el.id] = el.value;
      if (el.id == "an_to") { const o = el.selectedOptions && el.selectedOptions[0]; DR.toT = o ? o.textContent : ""; }
      save();
    } else if (el.id == "an_f") FILES = el.files && el.files.length ? [...el.files] : null;
  };
  D.addEventListener("input", e => grab(e.target), true);
  D.addEventListener("change", e => grab(e.target), true);
  /* اختيار شخص من البحث يغيّر «إلى» بالكود (بدون حدث) */
  setTimeout(() => {
    if (typeof W.nq130Pick == "function" && !W.nq130Pick.__278) {
      const f = W.nq130Pick; W.nq130Pick = function () { const r = f.apply(this, arguments); try { grab(D.getElementById("an_to")); } catch (e) { } return r; }; W.nq130Pick.__278 = 1;
    }
  }, 1500);
  function restore() {
    if (busy) return;
    const to = D.getElementById("an_to"); if (!to || to.__278) return;
    to.__278 = 1;
    busy = 1;
    try {
      if (DR.an_to != null && to.value != DR.an_to) {
        let o = [...to.options].find(x => x.value == DR.an_to);
        if (!o && DR.an_to) { o = D.createElement("option"); o.value = DR.an_to; o.textContent = DR.toT || DR.an_to; to.insertBefore(o, to.firstChild); }
        if (o) to.value = DR.an_to;
        if (/^one\|/.test(DR.an_to || "")) { const box = D.getElementById("an_qr"); if (box && !box.innerHTML.trim()) box.innerHTML = '<span class="chip good">التبليغ سيصل فقط إلى: ' + String(DR.toT || "").replace(/[<>&]/g, "") + "</span>"; }
      }
      for (const id of ["an_c", "an_t", "an_b"]) { const el = D.getElementById(id); if (el && DR[id] != null && DR[id] !== "" && el.value != DR[id] && (el.tagName == "SELECT" || el.value === "")) el.value = DR[id]; }
      const f = D.getElementById("an_f");
      if (f && FILES && !(f.files && f.files.length)) { try { const dt = new DataTransfer(); FILES.forEach(x => dt.items.add(x)); f.files = dt.files; f.dispatchEvent(new Event("change", { bubbles: true })); } catch (e) { } }
    } catch (e) { }
    busy = 0;
  }
  let q = 0;
  new MutationObserver(() => { if (q) return; q = 1; requestAnimationFrame(() => { q = 0; restore(); }); }).observe(D.documentElement, { childList: true, subtree: true });
  /* المسح بعد الإرسال الناجح فقط */
  setTimeout(() => {
    try {
      const a0 = (0, eval)("api"); /* api معرّفة بـ let — مو على window */
      if (typeof a0 == "function" && !a0.__278) {
        W.__api278 = async function (b) {
          const r = await a0.apply(this, arguments);
          try { if (b && b.a == "admin" && b.op == "note" && r && r.ok) clear(); } catch (e) { }
          return r;
        };
        W.__api278.__278 = 1;
        (0, eval)("api = window.__api278");
      }
    } catch (e) { }
    if (typeof W.toast == "function" && !W.toast.__278) {
      const t0 = W.toast;
      W.toast = function (m, k) { try { if (k != "err" && /^أُرسل التبليغ/.test(String(m || ""))) clear(); } catch (e) { } return t0.apply(this, arguments); };
      W.toast.__278 = 1;
    }
  }, 2000);
})();
