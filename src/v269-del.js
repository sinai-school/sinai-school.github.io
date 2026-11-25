/* v269: «حذف حسابي» داخل البوابة (طالب/مدرس) — شرط آبل 5.1.1(v): الحساب اللي ينسوى من التطبيق لازم ينحذف من داخل التطبيق.
   يحذف حساب البوابة (الهاتف والبطاقة اللي سجّل بيهم، الصورة والمعلومات اللي أدخلها، اشتراكات الإشعارات) ويطلّعه.
   سجلات المدرسة الرسمية ما تتأثر. الزر بآخر تبويب «ملفي». */
(function () {
  const W = window, D = document;
  const cred = () => { const n = (typeof nid133K == "function" && typeof lsG == "function") ? (lsG(nid133K(PS.kind, PS.key)) || "") : ""; return { kind: PS.kind, key: PS.key, phone: PS.phone, nid: n }; };
  const st = D.createElement("style");
  st.textContent = `.del269{margin-top:18px;border:1px solid #f1c7c7;background:#fffafa}.del269 h3{margin:0 0 6px;color:#9b1c1c;font-size:16px}.del269 p{margin:0 0 12px;line-height:1.8}.del269 .btn{background:#fff;color:#b42318;border:1px solid #e4a5a5}`;
  D.head.appendChild(st);
  W.del269 = async function () {
    if (typeof PS == "undefined" || !PS.key) return;
    if (!confirm("حذف حسابك في البوابة؟\n\nسيُحذف رقم الهاتف والبطاقة المسجّلان، والصورة والمعلومات التي أدخلتها، ويُسجَّل خروجك من هذا الجهاز. سجلاتك الرسمية في المدرسة لا تتأثر، ويمكنك التسجيل من جديد متى شئت.")) return;
    if (!confirm("تأكيد أخير: هل تريد حذف حسابك نهائياً؟ لا يمكن التراجع عن هذه الخطوة.")) return;
    const b = D.getElementById("del269b"); if (b) { b.disabled = true; b.textContent = "جارٍ حذف الحساب…"; }
    let r = null; try { r = await api(Object.assign({ a: "delme" }, cred())); } catch (e) { r = null; }
    if (r && r.ok) {
      try { localStorage.removeItem("tst205"); } catch (e) { }
      try { toast(r.demo ? "هذا حساب تجريبي، لا يُحذف — تم تسجيل الخروج" : "تم حذف حسابك") } catch (e) { }
      try { psOut(); } catch (e) { }
      return;
    }
    if (b) { b.disabled = false; b.textContent = "حذف حسابي"; }
    try { toast((typeof errTxt == "function" && r) ? errTxt(r) : "تعذّر حذف الحساب، تحقّق من الاتصال بالإنترنت ثم حاول مرة أخرى.", "err"); } catch (e) { }
  };
  const add = () => {
    try {
      if (typeof PS == "undefined" || PS.stage != "in" || PS.tab != "f" || !PS.key) return;
      const m = D.getElementById("pmain"); if (!m || m.querySelector(".del269")) return;
      const c = D.createElement("div"); c.className = "card del269";
      c.innerHTML = `<h3>حذف الحساب</h3><p class="muted">يمكنك حذف حسابك في البوابة: يُحذف رقم الهاتف والبطاقة المسجّلان، والصورة والمعلومات التي أدخلتها، ويُسجَّل خروجك. سجلاتك الرسمية في المدرسة لا تتأثر.</p><button class="btn" id="del269b" type="button" onclick="del269()">حذف حسابي</button>`;
      const last = m.querySelector("p.muted:last-child"); if (last && last.parentNode === m) m.insertBefore(c, last); else m.appendChild(c);
    } catch (e) { }
  };
  const go = () => { const m = D.getElementById("pmain"); if (!m) return setTimeout(go, 500); new MutationObserver(add).observe(m, { childList: true }); add(); };
  if (D.readyState == "loading") D.addEventListener("DOMContentLoaded", go); else go();
})();
