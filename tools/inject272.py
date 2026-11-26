"""v272: سكربت src/v272-inf.js (حفظ معلومات الطلاب بدون الكتابة فوق الأحدث) بآخر index.html. يتكرر بأمان."""
import re
p='index.html'; s=open(p,encoding='utf-8').read()
js=open('src/v272-inf.js',encoding='utf-8').read()
tag='<script id="v272">\n'+js+'\n</script>'
if '<script id="v272">' in s: s=re.sub(r'<script id="v272">.*?</script>',lambda m:tag,s,flags=re.S)
else:
    i=s.rfind('</body></html>'); s=s[:i]+tag+'\n'+s[i:]
open(p,'w',encoding='utf-8').write(s); print('ok',len(s))
