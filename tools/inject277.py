"""v277: سكربت src/v277-rev.js (مراجعة المعلومات والمستمسكات) بآخر index.html بعد v274. يتكرر بأمان."""
import re
p='index.html'; s=open(p,encoding='utf-8').read()
js=open('src/v277-rev.js',encoding='utf-8').read()
tag='<script id="v277">\n'+js+'\n</script>'
if '<script id="v277">' in s: s=re.sub(r'<script id="v277">.*?</script>',lambda m:tag,s,flags=re.S)
else:
    i=s.rfind('</body></html>'); s=s[:i]+tag+'\n'+s[i:]
open(p,'w',encoding='utf-8').write(s); print('ok',len(s))
