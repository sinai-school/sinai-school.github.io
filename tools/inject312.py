"""v312: سكربت src/v312-lfit.js + استدعاؤه بطباعة/PDF الكتب (lRaster70). يتكرر بأمان."""
import re
p='index.html'; s=open(p,encoding='utf-8').read()
js=open('src/v312-lfit.js',encoding='utf-8').read()
tag='<script id="v312">\n'+js+'\n</script>'
if '<script id="v312">' in s: s=re.sub(r'<script id="v312">.*?</script>',lambda m:tag,s,flags=re.S)
else:
    i=s.rfind('</body></html>'); assert i>0; s=s[:i]+tag+'\n'+s[i:]
a='if (p.scrollHeight > p.clientHeight + 4) throw new Error("long"); }'
b='if (window.fit312 && !fit312(p) || p.scrollHeight > p.clientHeight + 4) throw new Error("long"); }'
if b not in s:
    assert s.count(a)==1; s=s.replace(a,b)
open(p,'w',encoding='utf-8').write(s); print('ok',len(s))
