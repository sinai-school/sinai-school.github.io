/* v280: الآيفون خارج تطبيق المتجر (سفاري أو اختصار الشاشة) — شاشة تُلزم بتنزيل التطبيق من App Store.
   يُستثنى: داخل التطبيق، نظام الإدارة (#staff)، iOS أقدم من 15 (التطبيق لا يعمل عليه)، والآيباد. */
(function () {
  var UA = navigator.userAgent || "";
  if (!/iPhone|iPod/.test(UA) || /SinaiIOS|SinaiSchoolApp/.test(UA)) return;
  var m = UA.match(/OS (\d+)_/);
  if (!m || +m[1] < 15) return;
  try { if (/[?&]noapp280\b/.test(location.search)) localStorage.setItem("noapp280", "1"); if (localStorage.getItem("noapp280")) return; } catch (e) {}
  var URL1 = "https://apps.apple.com/app/id6839345837";
  function staff() { return /^#staff/.test(location.hash || ""); }
  function show() {
    var el = document.getElementById("ios280");
    if (staff()) { if (el) el.remove(); document.documentElement.style.overflow = ""; return; }
    if (el) return;
    el = document.createElement("div");
    el.id = "ios280";
    el.setAttribute("dir", "rtl");
    el.innerHTML =
      '<div class="b280">' +
      '<div class="ic280">📱</div>' +
      '<h2>تطبيق المدرسة متوفر الآن على App Store</h2>' +
      '<p>لم يعد استعمال البوابة من المتصفح متاحاً على الآيفون. نزّل التطبيق الرسمي للمدرسة لتصلك التبليغات والإشعارات فوراً.</p>' +
      '<a class="go280" href="' + URL1 + '">تنزيل التطبيق من App Store</a>' +
      '<ol><li>اضغط الزر واختر «تنزيل».</li>' +
      '<li>افتح التطبيق وادخل برقم الهاتف ورقم البطاقة نفسيهما — لا تحتاج إلى تسجيل جديد، وحسابك ومعلوماتك ودرجاتك تظهر كما هي.</li>' +
      '<li>يمكنك بعدها حذف الاختصار القديم من الشاشة.</li></ol>' +
      '</div>';
    var st = document.createElement("style");
    st.textContent = '#ios280{position:fixed;inset:0;z-index:2147483647;background:#0c362f;display:flex;align-items:center;justify-content:center;padding:20px;overflow:auto;font-family:system-ui,-apple-system,Tahoma,sans-serif}' +
      '#ios280 .b280{background:#fff;border-radius:20px;padding:26px 20px;max-width:420px;width:100%;text-align:center;color:#13241f;line-height:1.7}' +
      '#ios280 .ic280{font-size:52px;position:static;display:block;line-height:1.2}#ios280 h2{font-size:21px;margin:8px 0 10px;color:#0c362f}' +
      '#ios280 p{font-size:16px;margin:0 0 18px;color:#33463f}' +
      '#ios280 .go280{display:block;background:#14705b;color:#fff;text-decoration:none;font-weight:700;font-size:19px;padding:16px;border-radius:14px}' +
      '#ios280 ol{list-style:arabic-indic;text-align:right;font-size:15px;color:#4b5d57;margin:18px 0 0;padding-right:20px}';
    el.appendChild(st);
    document.documentElement.appendChild(el);
    document.documentElement.style.overflow = "hidden";
  }
  function go() { show(); }
  if (document.body) go(); else document.addEventListener("DOMContentLoaded", go);
  window.addEventListener("hashchange", show);
  setInterval(function () { var e = document.getElementById("ios280"); if (e && e.parentNode !== document.documentElement) document.documentElement.appendChild(e); if (!e && !staff()) show(); }, 1500);
})();
