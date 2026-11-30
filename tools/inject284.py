"""v284: مرفقات التبليغات داخل التطبيق + إحصائية غياب/هروب الدروس + الدرجة والمرحلة من الراتب الاسمي. يتكرر بأمان."""
import re
p='index.html'; s=open(p,encoding='utf-8').read()
js='\n'.join(open('src/'+f,encoding='utf-8').read() for f in ['v284-att.js','v284-labs.js','v284-sal.js'])
tag='<script id="v284">\n'+js+'\n</script>'
if '<script id="v284">' in s: s=re.sub(r'<script id="v284">.*?</script>',lambda m:tag,s,flags=re.S)
else:
    i=s.rfind('</body></html>'); s=s[:i]+tag+'\n'+s[i:]
open(p,'w',encoding='utf-8').write(s); print('ok',len(s))
