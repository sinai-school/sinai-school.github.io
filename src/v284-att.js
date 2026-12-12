/* v284 (بلاغ: مرفق تبليغ ست ياسمين «ما يشتغل» عند الطلاب، ويفتح عند الإدارة):
   الملف سليم على الخادم (يُفتح بالرابط) — المشكلة بفتحه داخل التطبيق: رابط المرفق كان يفتح بنافذة جديدة (target=_blank)
   فالتطبيق ينقله للمتصفح الخارجي (أندرويد) أو يفتحه مكان البوابة بدون رجوع (آيفون)، وصورة المرفق ما كانت تنفتح بالعارض
   لأن رابطها /f/cf… بلا امتداد.
   هسه: الصورة تنفتح بعارض داخل البوابة (تكبير + «حفظ الصورة»)، وPDF/الملفات الأخرى تنزل داخل الصفحة وتنفتح بنافذة الحفظ/المشاركة
   (من التطبيق تنفتح ببرنامج الملفات أو تنحفظ). عند ضعف الإنترنت رسالة واضحة + إعادة المحاولة. */
(function () {
  const W = window, D = document;
  const msg = (t, k) => { try { (W.toast || W.T0 || alert)(t, k); } catch (e) { } };
  const isFile = h => /\/f\/cf[A-Za-z0-9_-]+(\?|$)/.test(h || "") || /drive\.google\.com\/file\/d\/cf/.test(h || "");
  const norm = h => { const m = /\/f\/(cf[A-Za-z0-9_-]+)|\/file\/d\/(cf[A-Za-z0-9_-]+)/.exec(h || ""); if (!m) return h; let base = "https://sinai.7svyn82yzr.workers.dev"; try { base = (W.apiBase && W.apiBase()) || base; } catch (e) { } return (/^https?:\/\/[^/]+\/f\//.test(h) ? h.split("?")[0] : base + "/f/" + (m[1] || m[2])); };
  const IMGX = /\.(jpe?g|png|webp|gif|bmp|heic|heif)$/i;
  let busy = 0;
  async function getBlob(u) {
    let last;
    for (let t = 0; t < 3; t++) {
      try {
        const ac = typeof AbortController != "undefined" ? new AbortController() : null; const tm = ac && setTimeout(() => ac.abort(), 60000);
        const r = await fetch(u, ac ? { signal: ac.signal } : {}); if (tm) clearTimeout(tm);
        if (r.status == 404) throw Object.assign(new Error("404"), { nf: 1 });
        if (!r.ok) throw new Error("http " + r.status);
        return await r.blob();
      } catch (e) { last = e; if (e.nf) break; await new Promise(z => setTimeout(z, 1500 * (t + 1))); }
    }
    throw last;
  }
  async function saveIt(u, name) {
    if (busy) return; busy = 1; msg("جارٍ تحميل المرفق…");
    try {
      const b = await getBlob(u);
      if (typeof W.saveFile == "function") await W.saveFile(name || "مرفق", b);
      else { const o = URL.createObjectURL(b); W.open(o, "_blank"); setTimeout(() => URL.revokeObjectURL(o), 60000); }
    } catch (e) { msg(e && e.nf ? "هذا المرفق لم يعد موجوداً على الخادم — اطلب من المرسل إعادة إرساله." : "تعذّر تحميل المرفق الآن — تأكد من الإنترنت ثم اضغط عليه مرة أخرى.", "err"); }
    finally { busy = 0; }
  }
  function showImg(u, name) {
    if (typeof W.qz214 == "function") {
      W.qz214(u, name || "صورة المرفق");
      setTimeout(() => {
        const w = D.getElementById("lb206"); if (!w || w.querySelector(".sv284")) return;
        const x = w.querySelector('.qzb [data-z="x"]'), bt = D.createElement("button");
        bt.type = "button"; bt.className = "sv284"; bt.textContent = "حفظ الصورة";
        bt.onclick = ev => { ev.stopPropagation(); saveIt(u, name || "صورة.jpg"); };
        if (x) x.parentNode.insertBefore(bt, x); else w.querySelector(".qzb").appendChild(bt);
        const img = w.querySelector(".qzs img"), m = w.querySelector(".qzm");
        if (img) img.addEventListener("error", () => { if (m) { m.style.display = ""; m.innerHTML = "تعذّر فتح الصورة — تأكد من الإنترنت. <button type=\"button\" class=\"btn sm\">إعادة المحاولة</button>"; const r = m.querySelector("button"); if (r) r.onclick = ev => { ev.stopPropagation(); m.textContent = "جارٍ الفتح…"; img.src = u + (u.includes("?") ? "&" : "?") + "r=" + Date.now(); }; } }, { once: false });
      }, 30);
    } else if (typeof W.lb206 == "function") W.lb206(u, name || "");
    else W.open(u, "_blank");
  }
  W.att284 = { showImg, saveIt };
  W.addEventListener("click", e => {
    const a = e.target && e.target.closest && e.target.closest("a[href]"); if (!a) return;
    const h = a.getAttribute("href") || ""; if (!isFile(h)) return;
    if (!(a.closest("#portal") || a.closest("#main") || a.closest(".note1") || a.closest(".pf70") || a.closest("#pop204") || a.closest(".modal"))) return;
    const u = norm(h), im = a.querySelector("img"), txt = (a.textContent || "").trim();
    const name = (im && im.getAttribute("alt")) || txt || a.getAttribute("download") || "مرفق";
    e.preventDefault(); e.stopPropagation();
    if (im || a.classList.contains("pf70i") || IMGX.test(name)) return showImg(u, name);
    if (typeof W.v204View != "function") return saveIt(u, name);
    const box = a.closest(".pf70, .fls, .fl, .note1, .rc") || a.parentElement;
    const L = [...box.querySelectorAll("a[href]")].filter(x => isFile(x.getAttribute("href")));
    const F = L.map((x, j) => ({ u: norm(x.getAttribute("href")), n: x === a ? name : (x.textContent || "").trim() || "مرفق " + (j + 1) }));
    W.v204View(F, Math.max(0, L.indexOf(a)));
  }, true);
})();
