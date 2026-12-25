"""v311: سكربت src/v311-full.js (حارس اكتمال بيانات الجهاز) بآخر index.html. يتكرر بأمان."""
import re
p='index.html'; s=open(p,encoding='utf-8').read()
js=open('src/v311-full.js',encoding='utf-8').read()
tag='<script id="v311">\n'+js+'\n</script>'
if '<script id="v311">' in s: s=re.sub(r'<script id="v311">.*?</script>',lambda m:tag,s,flags=re.S)
else:
    i=s.rfind('</body></html>'); s=s[:i]+tag+'\n'+s[i:]
open(p,'w',encoding='utf-8').write(s); print('ok',len(s))
