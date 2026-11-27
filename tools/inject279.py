"""v279: سكربت src/v279-exm.js (استمارة الفاحصين والمدققين ٢٠٢٦-٢٠٢٧) بآخر index.html. يتكرر بأمان. شغّل inject243.py بعده."""
import re
p='index.html'; s=open(p,encoding='utf-8').read()
js=open('src/v279-exm.js',encoding='utf-8').read()
tag='<script id="v279">\n'+js+'\n</script>'
if '<script id="v279">' in s: s=re.sub(r'<script id="v279">.*?</script>',lambda m:tag,s,flags=re.S)
else:
    i=s.rfind('</body></html>'); s=s[:i]+tag+'\n'+s[i:]
open(p,'w',encoding='utf-8').write(s); print('ok',len(s))
