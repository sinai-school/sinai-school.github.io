"""v296: قسم «التبليغات والبلاغات» + صفحات المجموعات تعرض بس الأقسام المسموحة للحساب. يتكرر بأمان."""
import re
p='index.html'; s=open(p,encoding='utf-8').read()
R=[
 ('const hubKids=h=>h[4].map(k2=>NAVI[k2]).filter(x=>x&&(!x[3]||TOWN))',
  'const hubKids=h=>h[4].map(k2=>NAVI[k2]).filter(x=>x&&(!x[3]||TOWN)&&(typeof DLG=="undefined"||!DLG||DLG.own||(DLG.secs||[]).includes(x[0])))'),
 ('const card = k => { const x = NAVI[k]; if (!x) return "";',
  'const okK = k => typeof DLG == "undefined" || !DLG || DLG.own || (DLG.secs || []).includes(k);\n        const card = k => { const x = NAVI[k]; if (!x || !okK(k)) return "";'),
 ('return `<div class="hubhd"><span class="hubi">${I(h[2])}</span><div><h2>${h[1]}</h2><p class="muted">${h[3]}</p></div></div>`\n          + G.map(([t, L]) =>',
  'return `<div class="hubhd"><span class="hubi">${I(h[2])}</span><div><h2>${h[1]}</h2><p class="muted">${h[3]}</p></div></div>`\n          + G.map(([t, L0]) => [t, L0.filter(okK)]).filter(g => g[1].length).map(([t, L]) =>'),
 ('[["", ["c", "w", "pp", "app", "pr", "b"]]]]','[["", ["c", "w", "pp", "nt296", "app", "pr", "b"]]]]'),
]
for f in ('index.html','src/v215-core.js'):
    t=open(f,encoding='utf-8').read()
    for a,b in R:
        if b in t: continue
        if a in t: t=t.replace(a,b,1)
        elif f=='index.html' or 'hubKids' not in a: print('NOT FOUND',f,a[:60])
    if f=='index.html': s=t
    else: open(f,'w',encoding='utf-8').write(t)
js=open('src/v296-nt.js',encoding='utf-8').read()
tag='<script id="v296">\n'+js+'\n</script>'
if '<script id="v296">' in s: s=re.sub(r'<script id="v296">.*?</script>',lambda m:tag,s,flags=re.S)
else:
    i=s.rfind('</body></html>'); s=s[:i]+tag+'\n'+s[i:]
open(p,'w',encoding='utf-8').write(s); print('ok',len(s))
