"""v299: بحث عن طالب في «درجات المدرسين». يتكرر بأمان."""
import re
p='index.html'; s=open(p,encoding='utf-8').read()
js=open('src/v299-stu.js',encoding='utf-8').read()
tag='<script id="v299">\n'+js+'\n</script>'
if '<script id="v299">' in s: s=re.sub(r'<script id="v299">.*?</script>',lambda m:tag,s,flags=re.S)
else:
    i=s.rfind('</body></html>'); s=s[:i]+tag+'\n'+s[i:]
open(p,'w',encoding='utf-8').write(s); print('ok',len(s))
