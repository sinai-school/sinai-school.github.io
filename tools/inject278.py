"""v278: سكربت src/v278-draft.js (مسودة التبليغ) بآخر index.html بعد v277. يتكرر بأمان."""
import re
p='index.html'; s=open(p,encoding='utf-8').read()
js=open('src/v278-draft.js',encoding='utf-8').read()
tag='<script id="v278">\n'+js+'\n</script>'
if '<script id="v278">' in s: s=re.sub(r'<script id="v278">.*?</script>',lambda m:tag,s,flags=re.S)
else:
    i=s.rfind('</body></html>'); s=s[:i]+tag+'\n'+s[i:]
open(p,'w',encoding='utf-8').write(s); print('ok',len(s))
