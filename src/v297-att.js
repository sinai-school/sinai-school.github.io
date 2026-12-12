/* ===== v297 (12 Dec 2026) — عارض مرفقات التبليغات =====
   بلاغ المستخدم مع صورتين من الآيفون: (١) فتح المرفق يُظهر صفحة واحدة غير واضحة (PDF داخل iframe — الآيفون يرسم الأولى فقط)،
   (٢) زر «فتح» يعرض كل الصفحات مكان النظام بلا أي رجوع. العارض الجديد (يستبدل v204View):
   كل صفحات الـPDF داخل النظام بدقة الشاشة (pdf.js)، تكبير بإصبعين/ضغطتين/أزرار، زر «رجوع» ثابت (وزر رجوع الهاتف عبر v206)،
   ولا يوجد أي رابط يُخرج المستخدم من الصفحة. */
(function () {
  "use strict";
  const W = window, D = document;
  const AD = x => String(x).replace(/[0-9]/g, k => "٠١٢٣٤٥٦٧٨٩"[k]);
  const E = s => String(s == null ? "" : s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const BASE = () => { try { return String((typeof SNAP != "undefined" && SNAP && SNAP.pc && SNAP.pc.api) || (typeof GX != "undefined" && GX.url) || "https://sinai.7svyn82yzr.workers.dev").replace(/\/$/, ""); } catch (e) { return "https://sinai.7svyn82yzr.workers.dev"; } };
  const urlOf = f => f.u || (/^cf/.test(f.id || "") ? BASE() + "/f/" + f.id : "https://drive.google.com/file/d/" + encodeURIComponent(f.id) + "/view");
  const CDN = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/";
  let PJ = null;
  const pdfjs = () => PJ || (PJ = new Promise((ok, no) => {
    const done = () => { try { if (!W.pdfjsLib.GlobalWorkerOptions.workerSrc) W.pdfjsLib.GlobalWorkerOptions.workerSrc = CDN + "pdf.worker.min.js"; } catch (e) { } ok(W.pdfjsLib); };
    if (W.pdfjsLib) return done();
    const s = D.createElement("script"); s.src = CDN + "pdf.min.js"; s.onload = done; s.onerror = () => { PJ = null; s.remove(); no(new Error("lib")); }; D.head.appendChild(s);
  }));
  const BLOBS = new Map();
  async function getBlob(u) {
    if (BLOBS.has(u)) return BLOBS.get(u);
    let last;
    for (let t = 0; t < 3; t++) {
      const ac = typeof AbortController != "undefined" ? new AbortController() : null, tm = ac && setTimeout(() => ac.abort(), 90000);
      try {
        const r = await fetch(u, ac ? { signal: ac.signal } : {});
        if (r.status == 404) throw Object.assign(new Error("404"), { nf: 1 });
        if (!r.ok) throw new Error("http " + r.status);
        const b = await r.blob(); BLOBS.set(u, b); if (BLOBS.size > 6) BLOBS.delete(BLOBS.keys().next().value); return b;
      } catch (e) { last = e; if (e.nf) break; await new Promise(z => setTimeout(z, 1500 * (t + 1))); }
      finally { if (tm) clearTimeout(tm); }
    }
    throw last;
  }
  async function kindOf(b) {
    const h = new Uint8Array(await new Response(b.slice(0, 1024)).arrayBuffer()), s = String.fromCharCode.apply(null, h);
    if (s.includes("%PDF-")) return "pdf";
    if ((h[0] == 255 && h[1] == 216) || s.startsWith("\x89PNG") || s.startsWith("GIF8") || (s.startsWith("RIFF") && s.substr(8, 4) == "WEBP") || /^ftyp(heic|heix|mif1|avif)/.test(s.substr(4, 8))) return "img";
    return "file";
  }

  const st = D.createElement("style");
  st.textContent = `#av297{position:fixed;inset:0;z-index:2147483002;background:#1b2422;display:flex;flex-direction:column;direction:rtl;color:#fff}
#av297 .hd{display:flex;gap:8px;align-items:center;background:#14493f;padding:calc(8px + env(safe-area-inset-top,0px)) 10px 8px}
#av297 .hd b{flex:1;min-width:0;font-size:13.5px;text-align:center;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
#av297 button{font-family:inherit;font-size:14px;font-weight:700;border:0;border-radius:10px;padding:9px 13px;background:rgba(255,255,255,.16);color:#fff;cursor:pointer;white-space:nowrap;touch-action:manipulation}
#av297 button.bk{background:#e9c46a;color:#1b1b1b}
#av297 .sc{flex:1;overflow:auto;direction:ltr;-webkit-overflow-scrolling:touch;touch-action:pan-x pan-y;overscroll-behavior:contain}
#av297 .in{width:100%;margin:0 auto;padding:8px 0;min-height:100%;box-sizing:border-box}
#av297 .pg{position:relative;width:calc(100% - 12px);margin:0 auto 10px;background:#fff;box-shadow:0 2px 8px #0006}
#av297 .pg canvas{position:absolute;inset:0;width:100%;height:100%;display:block}
#av297 .in>img{display:block;width:calc(100% - 12px);height:auto;margin:0 auto;background:#fff}
#av297 .ms{direction:rtl;text-align:center;padding:60px 20px;font-size:15px;line-height:2}
#av297 .ft{display:flex;gap:8px;align-items:center;justify-content:center;background:#101716;padding:7px 10px calc(7px + env(safe-area-inset-bottom,0px))}
#av297 .ft span{font-size:13px;min-width:96px;text-align:center}
#av297 .ft button{min-width:44px;padding:7px 12px}
#av297 .nv{display:flex;gap:6px;overflow-x:auto;background:#101716;padding:6px 10px 0}
#av297 .nv button{flex:none;font-size:12px;padding:6px 10px}
#av297 .nv button.on{background:#e9c46a;color:#1b1b1b}`;
  D.head.appendChild(st);

  W.v204View = function (files, i) {
    files = (files || []).filter(Boolean); if (!files.length) return;
    i = Math.max(0, Math.min(files.length - 1, i || 0));
    { const o = D.getElementById("av297"); if (o) o.remove(); }
    const z = D.createElement("div"); z.id = "av297";
    z.innerHTML = `<div class="hd"><button type="button" class="bk" data-x>→ رجوع</button><b></b><button type="button" data-s>مشاركة / حفظ</button></div><div class="sc"><div class="in"></div></div>${files.length > 1 ? `<div class="nv">${files.map((f, j) => `<button type="button" data-j="${j}">مرفق ${AD(j + 1)}</button>`).join("")}</div>` : ""}<div class="ft" hidden><button type="button" data-z="-" aria-label="تصغير">−</button><span></span><button type="button" data-z="+" aria-label="تكبير">+</button></div>`;
    D.body.appendChild(z);
    const sc = z.querySelector(".sc"), inn = z.querySelector(".in"), ft = z.querySelector(".ft"), lbl = ft.querySelector("span"), ttl = z.querySelector(".hd b");
    let zoom = 1, seq = 0, doc = null, io = null, obj = "", sharp = 0, pages = 0;
    const alive = k => k == seq && z.isConnected;
    const clean = () => { if (io) { io.disconnect(); io = null; } if (doc) { try { doc.destroy(); } catch (e) { } doc = null; } if (obj) { URL.revokeObjectURL(obj); obj = ""; } };
    const close = () => { seq++; clean(); z.remove(); removeEventListener("keydown", key); };
    const key = e => { if (!z.isConnected) return removeEventListener("keydown", key); if (e.key == "Escape") close(); };
    addEventListener("keydown", key);
    z.querySelector("[data-x]").onclick = close;

    const count = () => {
      if (!pages) return;
      const mid = sc.getBoundingClientRect().top + sc.clientHeight / 2; let n = 1;
      inn.querySelectorAll(".pg").forEach((p, j) => { if (p.getBoundingClientRect().top <= mid) n = j + 1; });
      lbl.textContent = pages > 1 ? "صفحة " + AD(n) + " من " + AD(pages) : "صفحة واحدة";
    };
    sc.addEventListener("scroll", count, { passive: true });

    /* رسم الصفحة بدقة عرضها الحالي على الشاشة (مع سقف حتى لا تمتلئ ذاكرة الهاتف) */
    async function paint(el) {
      if (!doc || el._busy || !el._vis) return;
      const want = Math.round(Math.min(el.clientWidth * Math.min(W.devicePixelRatio || 1, 3), 2400, Math.sqrt(8e6 / el._r)));
      if (el._w && Math.abs(el._w - want) < want * .12) return;
      el._busy = 1; const k = seq;
      try {
        const pg = await doc.getPage(el._n), v0 = pg.getViewport({ scale: 1 }), v = pg.getViewport({ scale: want / v0.width });
        const c = D.createElement("canvas"); c.width = Math.round(v.width); c.height = Math.round(v.height);
        await pg.render({ canvasContext: c.getContext("2d"), viewport: v }).promise;
        if (alive(k) && el._vis) { el.textContent = ""; el.appendChild(c); el._w = want; }
      } catch (e) { if (alive(k)) console.warn("v297 page", e); }
      el._busy = 0;
    }
    const drop = el => { const c = el.firstChild; if (c) { c.width = c.height = 0; c.remove(); } el._w = 0; };
    const resharp = () => { clearTimeout(sharp); sharp = setTimeout(() => inn.querySelectorAll(".pg").forEach(paint), 220); };

    function setZoom(n, cx, cy) {
      n = Math.max(1, Math.min(4, n)); if (n == zoom) return;
      const r = sc.getBoundingClientRect(), x = cx == null ? sc.clientWidth / 2 : cx - r.left, y = cy == null ? sc.clientHeight / 2 : cy - r.top;
      const w0 = inn.offsetWidth, h0 = inn.offsetHeight, px = (sc.scrollLeft + x) / w0, py = (sc.scrollTop + y) / h0;
      zoom = n; inn.style.width = (n * 100) + "%";
      sc.scrollLeft = px * inn.offsetWidth - x; sc.scrollTop = py * inn.offsetHeight - y;
      resharp(); count();
    }
    ft.querySelectorAll("[data-z]").forEach(b => b.onclick = () => setZoom(b.dataset.z == "+" ? zoom * 1.4 : zoom / 1.4));
    let pin = null, tap = 0, tx = 0, ty = 0;
    const gap = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
    sc.addEventListener("touchstart", e => { if (e.touches.length == 2) { pin = { d: gap(e.touches), z: zoom }; tap = 0; } }, { passive: true });
    sc.addEventListener("touchmove", e => { if (pin && e.touches.length == 2) { e.preventDefault(); const t = e.touches; setZoom(pin.z * gap(t) / pin.d, (t[0].clientX + t[1].clientX) / 2, (t[0].clientY + t[1].clientY) / 2); } }, { passive: false });
    sc.addEventListener("touchend", e => {
      if (pin) { if (e.touches.length < 2) pin = null; return; }
      const t = e.changedTouches[0], now = Date.now();
      if (now - tap < 300 && Math.hypot(t.clientX - tx, t.clientY - ty) < 30) { e.preventDefault(); setZoom(zoom > 1.05 ? 1 : 2.2, t.clientX, t.clientY); tap = 0; }
      else { tap = now; tx = t.clientX; ty = t.clientY; }
    });
    sc.addEventListener("dblclick", e => { if (!("ontouchstart" in W)) setZoom(zoom > 1.05 ? 1 : 2.2, e.clientX, e.clientY); });

    const msg = (t, retry) => { inn.innerHTML = `<div class="ms">${t}${retry ? '<br><button type="button">إعادة المحاولة</button>' : ""}</div>`; const b = inn.querySelector("button"); if (b) b.onclick = () => show(i); };

    async function show(j) {
      i = j; const k = ++seq, f = files[i], u = urlOf(f), name = f.n || "مرفق";
      clean(); zoom = 1; pages = 0; inn.style.width = "100%"; sc.scrollTop = sc.scrollLeft = 0; ft.hidden = true; lbl.textContent = "";
      ttl.textContent = name;
      z.querySelectorAll("[data-j]").forEach(b => b.classList.toggle("on", +b.dataset.j == i));
      msg("جارٍ فتح المرفق…");
      try {
        const b = await getBlob(u); if (!alive(k)) return;
        const kind = await kindOf(b); if (!alive(k)) return;
        if (kind == "img") {
          obj = URL.createObjectURL(b); const im = new Image(); im.alt = name;
          im.onload = () => { if (alive(k)) { inn.textContent = ""; inn.appendChild(im); ft.hidden = false; } };
          im.onerror = () => { if (alive(k)) msg("لا يستطيع هذا الهاتف عرض هذه الصورة — اضغط «مشاركة / حفظ» لفتحها."); };
          im.src = obj;
        } else if (kind == "pdf") {
          const lib = await pdfjs(), data = new Uint8Array(await new Response(b).arrayBuffer()); if (!alive(k)) return;
          const d = await lib.getDocument({ data }).promise; if (!alive(k)) { d.destroy(); return; }
          doc = d; pages = d.numPages;
          const v = (await d.getPage(1)).getViewport({ scale: 1 }); if (!alive(k)) return;
          inn.textContent = "";
          io = new IntersectionObserver(es => es.forEach(e => { const el = e.target; el._vis = e.isIntersecting; if (el._vis) paint(el); else drop(el); }), { root: sc, rootMargin: "120% 0px" });
          for (let n = 1; n <= pages; n++) {
            const el = D.createElement("div"); el.className = "pg"; el._n = n; el._r = v.height / v.width; el.style.aspectRatio = v.width + "/" + v.height;
            if (!(W.CSS && CSS.supports && CSS.supports("aspect-ratio", "1"))) el.style.height = (el._r * (sc.clientWidth - 12)) + "px";
            inn.appendChild(el); io.observe(el);
            if (n > 1) d.getPage(n).then(pg => { const q = pg.getViewport({ scale: 1 }); el._r = q.height / q.width; el.style.aspectRatio = q.width + "/" + q.height; }).catch(() => { });
          }
          ft.hidden = false; count();
        } else msg("هذا النوع من الملفات لا يُعرض داخل النظام — اضغط «مشاركة / حفظ» لفتحه.");
      } catch (e) {
        console.warn("v297", e);
        if (!alive(k)) return;
        if (e && e.nf) msg("هذا المرفق لم يعد موجوداً على الخادم — اطلب من المرسل إعادة إرساله.");
        else msg("تعذّر فتح المرفق الآن — تأكد من الإنترنت ثم أعد المحاولة.", true);
      }
    }
    z.querySelectorAll("[data-j]").forEach(b => b.onclick = () => show(+b.dataset.j));
    z.querySelector("[data-s]").onclick = async () => {
      const f = files[i], u = urlOf(f);
      try {
        const b = await getBlob(u), kind = await kindOf(b); let nm = f.n || "مرفق";
        if (kind == "pdf" && !/\.pdf$/i.test(nm)) nm += ".pdf";
        if (kind == "img" && !/\.(jpe?g|png|gif|webp|heic)$/i.test(nm)) nm += ".jpg";
        const fl = new File([b], nm, { type: b.type || f.m || "application/octet-stream" });
        if (navigator.canShare && navigator.canShare({ files: [fl] })) await navigator.share({ files: [fl], title: nm });
        else if (typeof saveFile == "function") await saveFile(nm, b);
        else { const a = D.createElement("a"); a.href = URL.createObjectURL(b); a.download = nm; a.click(); }
      } catch (e) { if (!e || e.name != "AbortError") { try { toast("تعذّرت المشاركة الآن — أعد المحاولة.", "err"); } catch (x) { } } }
    };
    show(i);
    try { history.state && history.state.s206 || history.pushState({ s206: 1 }, ""); } catch (e) { }
    try { W.v204Keep && W.v204Keep(files.map(urlOf)); } catch (e) { }
  };
})();
