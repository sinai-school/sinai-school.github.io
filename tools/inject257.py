"""يضيف/يحدّث سكربت v257 (من src/v257*.js) بآخر index.html"""
import re,glob
p='index.html'; s=open(p,encoding='utf-8').read()
js='\n'.join(open(f,encoding='utf-8').read() for f in sorted(glob.glob('src/v257*.js')))
tag='<script id="v257">\n'+js+'\n</script>'
if '<script id="v257">' in s: s=re.sub(r'<script id="v257">.*?</script>',lambda m:tag,s,flags=re.S)
else:
    i=s.rfind('</body></html>'); s=s[:i]+tag+'\n'+s[i:]
open(p,'w',encoding='utf-8').write(s); print('ok',len(s))
