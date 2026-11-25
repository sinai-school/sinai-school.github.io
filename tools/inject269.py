"""v269: سكربت src/v269-del.js («حذف حسابي» بالبوابة) بآخر index.html. يتكرر بأمان."""
import re
p='index.html'; s=open(p,encoding='utf-8').read()
js=open('src/v269-del.js',encoding='utf-8').read()
tag='<script id="v269">\n'+js+'\n</script>'
if '<script id="v269">' in s: s=re.sub(r'<script id="v269">.*?</script>',lambda m:tag,s,flags=re.S)
else:
    i=s.rfind('</body></html>'); s=s[:i]+tag+'\n'+s[i:]
open(p,'w',encoding='utf-8').write(s); print('ok',len(s))
