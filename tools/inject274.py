"""v274: سكربت src/v274-dev.js (عدّاد أجهزة التطبيق) بآخر index.html بعد v273. يتكرر بأمان."""
import re
p='index.html'; s=open(p,encoding='utf-8').read()
js=open('src/v274-dev.js',encoding='utf-8').read()
tag='<script id="v274">\n'+js+'\n</script>'
if '<script id="v274">' in s: s=re.sub(r'<script id="v274">.*?</script>',lambda m:tag,s,flags=re.S)
else:
    i=s.rfind('</body></html>'); s=s[:i]+tag+'\n'+s[i:]
open(p,'w',encoding='utf-8').write(s); print('ok',len(s))
