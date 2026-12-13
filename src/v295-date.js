/* v295: خانات التاريخ (input type=date) بالمتصفح (Edge/Chrome) تعرض السنة يمين واليوم يسار.
   هنا نخفي نص المتصفح ونرسم التاريخ بنفسنا: اليوم يمين ثم الشهر ثم السنة يسار (أرقام عربية).
   القيمة نفسها ما تتغيّر (YYYY-MM-DD)، ومنتقي التاريخ (الأيقونة) يبقى كما هو. */
(function () {
  var W = window, D = document, UA = navigator.userAgent || "";
  if (!/Chrome\//.test(UA) || /iPhone|iPad|iPod/.test(UA)) return; // سفاري/آيفون وفايرفوكس: عرضهم مختلف
  var st = D.createElement("style");
  st.textContent = "input.d295::-webkit-datetime-edit,input.d295::-webkit-date-and-time-value{opacity:0}"; /* v301: أندرويد يرسم التاريخ بـ date-and-time-value فكان يطلع فوق تاريخنا */
  (D.head || D.documentElement).appendChild(st);
  var AR = "٠١٢٣٤٥٦٧٨٩", ar = function (n) { return String(n).replace(/[0-9]/g, function (d) { return AR[d]; }); };
  var cv = D.createElement("canvas"), cx = cv.getContext("2d"), CACHE = {};
  function txt(v) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || "");
    if (!m) return "";
    return ar(+m[3]) + "‏/‏" + ar(+m[2]) + "‏/‏" + ar(m[1]);
  }
  function img(t, font, color, h) {
    var k = t + "|" + font + "|" + color + "|" + h;
    if (CACHE[k]) return CACHE[k];
    var r = Math.min(3, Math.max(1, W.devicePixelRatio || 1));
    cx.font = font;
    var w = Math.ceil(cx.measureText(t).width) + 2;
    cv.width = Math.ceil(w * r); cv.height = Math.ceil(h * r);
    cx.setTransform(r, 0, 0, r, 0, 0);
    cx.clearRect(0, 0, w, h);
    cx.font = font; cx.fillStyle = color; cx.textBaseline = "middle";
    try { cx.direction = "rtl"; } catch (e) {}
    cx.textAlign = "right";
    cx.fillText(t, w - 1, h / 2);
    var o = { u: cv.toDataURL("image/png"), w: w, h: h };
    var n = 0; for (var x in CACHE) n++;
    if (n > 200) CACHE = {};
    return (CACHE[k] = o);
  }
  function paint(el) {
    var v = el.value, t = txt(v);
    if (el.__d295 === v + "|" + el.offsetHeight + "|" + el.disabled) return;
    el.__d295 = v + "|" + el.offsetHeight + "|" + el.disabled;
    if (!t || !el.offsetHeight) {
      el.classList.remove("d295");
      if (el.__d295bg) { el.style.backgroundImage = ""; el.__d295bg = 0; }
      return;
    }
    var cs = getComputedStyle(el);
    var font = cs.fontStyle + " " + cs.fontWeight + " " + cs.fontSize + " " + cs.fontFamily;
    var h = Math.max(12, Math.round(parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.4));
    var o = img(t, font, cs.color, h);
    var rtl = cs.direction === "rtl";
    var pad = (parseFloat(rtl ? cs.paddingRight : cs.paddingLeft) || 0) + 2;
    el.style.backgroundImage = "url(" + o.u + ")";
    el.style.backgroundRepeat = "no-repeat";
    el.style.backgroundSize = o.w + "px " + o.h + "px";
    el.style.backgroundPosition = (rtl ? "right " : "left ") + pad + "px center";
    el.__d295bg = 1;
    el.classList.add("d295");
  }
  function all() {
    var L = D.querySelectorAll('input[type="date"]');
    for (var i = 0; i < L.length; i++) { try { paint(L[i]); } catch (e) {} }
  }
  D.addEventListener("input", function (e) { var t = e.target; if (t && t.type === "date") { t.__d295 = ""; paint(t); } }, true);
  D.addEventListener("change", function (e) { var t = e.target; if (t && t.type === "date") { t.__d295 = ""; paint(t); } }, true);
  var q = 0;
  try {
    new MutationObserver(function () { if (!q) { q = 1; setTimeout(function () { q = 0; all(); }, 30); } })
      .observe(D.documentElement, { childList: true, subtree: true });
  } catch (e) {}
  setInterval(function () { if (!D.hidden) all(); }, 900); // تغيير القيمة من الكود بدون حدث
  if (D.fonts && D.fonts.ready) D.fonts.ready.then(function () { CACHE = {}; D.querySelectorAll("input.d295").forEach(function (e) { e.__d295 = ""; }); all(); });
  W.d295 = all;
  all();
})();
