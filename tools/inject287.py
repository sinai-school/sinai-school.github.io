"""v287: استمارة المعلومات الخاصة بتنظيم المراكز الامتحانية — القالب الجديد (tpl/f_mrk9.html). يتكرر بأمان. شغّل inject243.py بعده."""
import re
p='index.html'; s=open(p,encoding='utf-8').read()
js=open('src/v287-mrk.js',encoding='utf-8').read()
tag='<script id="v287">\n'+js+'\n</script>'
if '<script id="v287">' in s: s=re.sub(r'<script id="v287">.*?</script>',lambda m:tag,s,flags=re.S)
else:
    i=s.rfind('</body></html>'); s=s[:i]+tag+'\n'+s[i:]
open(p,'w',encoding='utf-8').write(s); print('ok',len(s))
