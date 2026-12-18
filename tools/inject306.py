"""v306: الغياب والهروب الشهري للطلاب + الإنذارات. يتكرر بأمان. شغّل inject243.py بعده."""
import re
p='index.html'; s=open(p,encoding='utf-8').read()
js=open('src/v306-abm.js',encoding='utf-8').read()
tag='<script id="v306">\n'+js+'\n</script>'
if '<script id="v306">' in s: s=re.sub(r'<script id="v306">.*?</script>',lambda m:tag,s,flags=re.S)
else:
    i=s.rfind('</body></html>'); s=s[:i]+tag+'\n'+s[i:]
a='if(v2=="غ")a++;else if(v2=="ج")e++}return[a,e]}'
b='if(v2=="غ")a++;else if(v2=="ج")e++}return[Math.max(0,a+(window.abm306d?window.abm306d(id):0)),e]}'
if a in s: s=s.replace(a,b,1)
assert b in s
open(p,'w',encoding='utf-8').write(s); print('ok',len(s))
