"""v306: الغياب والهروب الشهري للطلاب + الإنذارات. يتكرر بأمان. شغّل inject243.py بعده."""
import re
p='index.html'; s=open(p,encoding='utf-8').read()
js=open('src/v306-abm.js',encoding='utf-8').read()
tag='<script id="v306">\n'+js+'\n</script>'
if '<script id="v306">' in s: s=re.sub(r'<script id="v306">.*?</script>',lambda m:tag,s,flags=re.S)
else:
    i=s.rfind('</body></html>'); s=s[:i]+tag+'\n'+s[i:]
open(p,'w',encoding='utf-8').write(s); print('ok',len(s))
