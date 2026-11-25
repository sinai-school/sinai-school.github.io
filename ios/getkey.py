#!/usr/bin/env python3
"""يفك مفتاح App Store Connect (ios/asc.enc.json) بمفتاح الخادم الخاص (kv PK بقاعدة sinai) ويكتبه لمتغيرات المهمة.
ما يطبع أي سر — كل الأسطر مخفية بـ add-mask."""
import json, base64, os, subprocess, sys
from cryptography.hazmat.primitives import hashes
from cryptography.hazmat.primitives.asymmetric import padding, rsa
from cryptography.hazmat.primitives.ciphers.aead import AESGCM
r = subprocess.run(['npx', '-y', 'wrangler@3', 'd1', 'execute', 'sinai', '--remote', '--json', '--command', "select v from kv where k='PK'"],
                   cwd='cf', capture_output=True, text=True)
if r.returncode: sys.exit('d1 failed: ' + r.stderr[-300:].replace('\n', ' '))
v = json.loads(r.stdout)[0]['results'][0]['v']
k = json.loads(v)
if isinstance(k, str): k = json.loads(k)
j = k['prv']
b = lambda s: int.from_bytes(base64.urlsafe_b64decode(s + '=' * (-len(s) % 4)), 'big')
prv = rsa.RSAPrivateNumbers(b(j['p']), b(j['q']), b(j['d']), b(j['dp']), b(j['dq']), b(j['qi']), rsa.RSAPublicNumbers(b(j['e']), b(j['n']))).private_key()
box = json.load(open('ios/asc.enc.json'))
ak = prv.decrypt(base64.b64decode(box['ek']), padding.OAEP(mgf=padding.MGF1(hashes.SHA256()), algorithm=hashes.SHA256(), label=None))
m = json.loads(AESGCM(ak).decrypt(base64.b64decode(box['iv']), base64.b64decode(box['ct']), None))
for line in m['p8'].splitlines():
    if line.strip() and 'PRIVATE KEY' not in line: print('::add-mask::' + line.strip())
with open(os.environ['GITHUB_ENV'], 'a') as f:
    f.write('ASC_KEY_ID=%s\nASC_ISSUER_ID=%s\n' % (m['kid'], m['iss']))
    f.write('ASC_KEY_P8<<P8EOF\n%sP8EOF\n' % m['p8'])
print('asc key: ok', m['kid'])
