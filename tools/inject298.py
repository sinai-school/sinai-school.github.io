"""v298: التبليغ لصف كامل + إرسال مدير المدرسة من بوابته. يتكرر بأمان."""
import re
p='index.html'; s=open(p,encoding='utf-8').read()
js=open('src/v298-send.js',encoding='utf-8').read()
tag='<script id="v298">\n'+js+'\n</script>'
if '<script id="v298">' in s: s=re.sub(r'<script id="v298">.*?</script>',lambda m:tag,s,flags=re.S)
else:
    i=s.rfind('</body></html>'); s=s[:i]+tag+'\n'+s[i:]
open(p,'w',encoding='utf-8').write(s); print('ok',len(s))
