/* v305 (16 Dec 2026، طلب المستخدم: «ممنوع أي طالب يدز تبليغ — بس المدرسين والإدارة؛ الطالب يشوف التبليغات بس»):
   الطالب ما عنده تبويب «البلاغات» ولا صندوق «تبليغ الإدارة عن خطأ بمعلوماتي». الخادم يرفض a:"report" من حساب طالب. */
(function () {
  "use strict";
  const W = window;
  const strip = () => { try { if (typeof PTABS != "undefined" && PTABS.s) { for (let i = PTABS.s.length - 1; i >= 0; i--) if (PTABS.s[i][0] == "b") PTABS.s.splice(i, 1); } } catch (e) { } };
  strip();
  if (typeof psView == "function") {
    const _pv = psView;
    W.psView = psView = function () {
      try { if (typeof PS != "undefined" && PS.kind == "s") { strip(); if (PS.tab == "b") PS.tab = "n"; } } catch (e) { }
      let h = _pv.apply(this, arguments);
      try {
        if (typeof PS != "undefined" && PS.kind == "s" && typeof h == "string" && h.indexOf("psReport()") > -1)
          h = h.replace(/<div class="box"><h3>[^<]*(?:<[^>]*>[^<]*)*?تبليغ الإدارة عن خطأ بمعلوماتي<\/h3><textarea id="psrep"[^>]*><\/textarea><div class="tools"><button class="btn ghost" onclick="psReport\(\)">إرسال البلاغ<\/button><\/div><\/div>/, "");
      } catch (e) { }
      return h;
    };
  }
  if (typeof W.v202Rep == "function") { const _r = W.v202Rep; W.v202Rep = function () { try { if (PS.kind == "s") return; } catch (e) { } return _r.apply(this, arguments); }; }
  if (typeof psReport == "function") { const _p = psReport; W.psReport = psReport = function () { try { if (PS.kind == "s") return; } catch (e) { } return _p.apply(this, arguments); }; }
})();
