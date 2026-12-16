"""v305: سكربت src/v305-nostu.js بآخر index.html (الطالب ما يرسل بلاغات). يتكرر بأمان."""
import re
p='index.html'; s=open(p,encoding='utf-8').read()
js=open('src/v305-nostu.js',encoding='utf-8').read()
tag='<script id="v305">\n'+js+'\n</script>'
if '<script id="v305">' in s: s=re.sub(r'<script id="v305">.*?</script>',lambda m:tag,s,flags=re.S)
else:
    i=s.rfind('</body></html>'); s=s[:i]+tag+'\n'+s[i:]
open(p,'w',encoding='utf-8').write(s); print('ok',len(s))
