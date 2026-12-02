"""v288: شريط تنسيق النص (الكتب الرسمية، الاستمارات، تعديل الجدول قبل الطباعة). يتكرر بأمان."""
import re
p='index.html'; s=open(p,encoding='utf-8').read()
# ١) إزالة علامات التنسيق الجديدة من الأسماء/الصادر/البحث
R=[('const lStrip70 = s => String(s ?? "").replace(/⟦\\/?[bn]⟧/g, "");',
    'const lStrip70 = s => String(s ?? "").replace(/⟦\\/?(?:[bn]|x(?::[A-Za-z0-9٠-٩_.]*)?)⟧/g, "");'),
# ٢) نافذة تعديل الجدول: الخانة تعرض تنسيقها وتحفظه
   ('contenteditable="true" data-s="${si}" data-r="${ri}" data-c="${ci}">',
    'contenteditable="true"${window.fmt287c ? window.fmt287c(o) : ""} data-s="${si}" data-r="${ri}" data-c="${ci}">'),
   ('const c = r[ci]; r[ci] = c && typeof c == "object" ? { ...c, v } : v; });',
    'const c = r[ci]; r[ci] = window.fmt287s ? window.fmt287s(c, v, td) : (c && typeof c == "object" ? { ...c, v } : v); });')]
for a,b in R:
    if b in s: continue
    assert s.count(a)==1, a[:60]
    s=s.replace(a,b)
js=open('src/v288-fmt.js',encoding='utf-8').read()
tag='<script id="v288">\n'+js+'\n</script>'
if '<script id="v288">' in s: s=re.sub(r'<script id="v288">.*?</script>',lambda m:tag,s,flags=re.S)
else:
    i=s.rfind('</body></html>'); s=s[:i]+tag+'\n'+s[i:]
open(p,'w',encoding='utf-8').write(s); print('ok',len(s))
