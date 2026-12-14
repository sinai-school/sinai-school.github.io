"""v302: «استمارة بيان قيام الزوجية وعدد الأطفال» (src/v302-zw.js + tpl/zw302.png) + تصدير دوال جرد الملاك (window.J2X). يتكرر بأمان. شغّل inject243.py بعده."""
import re
p='index.html'; s=open(p,encoding='utf-8').read()
a='/* ---------- شاشة الجرد ---------- */'
x='window.J2X={salNow,grOf,GRT,money,j2Title,dd};'
if x not in s:
    assert s.count(a)==1; s=s.replace(a,x+a)
js=open('src/v302-zw.js',encoding='utf-8').read()
tag='<script id="v302">\n'+js+'\n</script>'
if '<script id="v302">' in s: s=re.sub(r'<script id="v302">.*?</script>',lambda m:tag,s,flags=re.S)
else:
    i=s.rfind('</body></html>'); s=s[:i]+tag+'\n'+s[i:]
open(p,'w',encoding='utf-8').write(s); print('ok',len(s))

js2=open('src/v302-ios.js',encoding='utf-8').read()
s=open(p,encoding='utf-8').read()
tag2='<script id="v302i">\n'+js2+'\n</script>'
if '<script id="v302i">' in s: s=re.sub(r'<script id="v302i">.*?</script>',lambda m:tag2,s,flags=re.S)
else:
    i=s.rfind('</body></html>'); s=s[:i]+tag2+'\n'+s[i:]
open(p,'w',encoding='utf-8').write(s); print('ok2',len(s))
