"""v280: سكربت src/v280-ios.js (إلزام الآيفون بتطبيق المتجر) بآخر index.html بالآخر. يتكرر بأمان."""
import re
p='index.html'; s=open(p,encoding='utf-8').read()
js=open('src/v280-ios.js',encoding='utf-8').read()
tag='<script id="v280">\n'+js+'\n</script>'
if '<script id="v280">' in s: s=re.sub(r'<script id="v280">.*?</script>',lambda m:tag,s,flags=re.S)
else:
    i=s.rfind('</body></html>'); s=s[:i]+tag+'\n'+s[i:]
open(p,'w',encoding='utf-8').write(s); print('ok',len(s))
