"""v308: سجل درجات المدرسين (الغلاف + الشعار بالآيفون + Word) + السجل الوسطي لصف كامل. يتكرر بأمان. شغّل inject243.py بعده."""
import re
p='index.html'; s=open(p,encoding='utf-8').read()
js=open('src/v308-grd.js',encoding='utf-8').read()
tag='<script id="v308">\n'+js+'\n</script>'
if '<script id="v308">' in s: s=re.sub(r'<script id="v308">.*?</script>',lambda m:tag,s,flags=re.S)
else:
    i=s.rfind('</body></html>'); s=s[:i]+tag+'\n'+s[i:]
open(p,'w',encoding='utf-8').write(s); print('ok',len(s))
