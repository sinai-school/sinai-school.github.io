/* v302i (2026-12-14، صورة المستخدم من آيفون قديم (زر الشاشة، Safari أقدم من ١٥ ← legacy.html):
   بقوائم الاختيار (select) بالصفحة العربية نص الاختيار يطلع فوق الخانة مو داخلها، والضغط المطوّل يطلع صورة القائمة مقلوبة الحروف.
   هذا خلل رسم القائمة الأصلية بسفاري القديم مع الاتجاه من اليمين لليسار. الحل لهذه الأجهزة فقط: القائمة بشكلنا (بدون الرسم الأصلي)
   — نفس الحجم والإطار، سهم صغير يسار، والنص داخل الخانة — ومنع السحب/المعاينة المطوّلة. الاختيار نفسه (عجلة آيفون) ما يتغيّر. */
(function () {
  var UA = navigator.userAgent || "";
  var m = /(?:iPhone|iPad|iPod).*? OS (\d+)_/.exec(UA);
  if (!m || +m[1] >= 15) return;
  var st = document.createElement("style");
  st.id = "css302i";
  st.textContent =
    "select{-webkit-appearance:none!important;appearance:none!important;line-height:1.35!important;height:auto!important;min-height:42px;" +
    "padding:9px 12px 9px 30px!important;text-indent:0!important;direction:rtl;text-align:right;" +
    "background-color:var(--surface,#fff)!important;background-image:url(\"data:image/svg+xml;charset=utf-8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' viewBox='0 0 12 8'%3E%3Cpath d='M1 1l5 5 5-5' fill='none' stroke='%23555' stroke-width='2' stroke-linecap='round'/%3E%3C/svg%3E\")!important;" +
    "background-repeat:no-repeat!important;background-position:left 11px center!important;background-size:12px 8px!important;" +
    "-webkit-user-drag:none;-webkit-touch-callout:none;-webkit-tap-highlight-color:transparent}" +
    "select::-ms-expand{display:none}";
  (document.head || document.documentElement).appendChild(st);
})();
