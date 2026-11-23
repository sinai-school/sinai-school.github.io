"""v264: سكربت src/v264-keep.js بآخر index.html + chk86 بالتطبيق يسلّم التحديث لسياسة v214q (ما يعيد تحميل صفحة ظاهرة). يتكرر بأمان."""
import re
p='index.html'; s=open(p,encoding='utf-8').read()
a='try{toast("جارٍ تحديث التطبيق…")}catch(e){}setTimeout(()=>location.reload(),400)}catch(e){window.__rl=0}};'
b='if(window.__siteReady&&!document.hidden){window.__rl=0;try{localStorage.setItem("rl86v",j.v)}catch(e){}window.__siteReady(j.v);return}try{window.keep264&&keep264()}catch(e){}setTimeout(()=>location.reload(),400)}catch(e){window.__rl=0}};'
if a in s: s=s.replace(a,b)
assert b in s
js=open('src/v264-keep.js',encoding='utf-8').read()
tag='<script id="v264">\n'+js+'\n</script>'
if '<script id="v264">' in s: s=re.sub(r'<script id="v264">.*?</script>',lambda m:tag,s,flags=re.S)
else:
    i=s.rfind('</body></html>'); s=s[:i]+tag+'\n'+s[i:]
open(p,'w',encoding='utf-8').write(s); print('ok',len(s))
