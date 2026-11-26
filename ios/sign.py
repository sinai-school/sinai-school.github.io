#!/usr/bin/env python3
"""شهادة التوزيع (Apple Distribution) وملف التوزيع للآب ستور — تنخلق مرة وحدة عبر App Store Connect API،
والشهادة مع مفتاحها الخاص تنحفظ بقاعدة Cloudflare (kv ASCCERT) مو بالمستودع. يكتب الملفات بالمجلد المعطى."""
import os, sys, json, time, base64, secrets, subprocess, jwt, requests
from cryptography import x509
from cryptography.x509.oid import NameOID
from cryptography.hazmat.primitives import hashes, serialization
from cryptography.hazmat.primitives.asymmetric import rsa
from cryptography.hazmat.primitives.serialization import pkcs12

OUT = sys.argv[1]; os.makedirs(OUT, exist_ok=True)
BUNDLE, PNAME = 'iq.sinai.school', 'Sinai AppStore'
KID, ISS, P8 = os.environ['ASC_KEY_ID'], os.environ['ASC_ISSUER_ID'], os.environ['ASC_KEY_P8']
API = 'https://api.appstoreconnect.apple.com/v1'


def log(m):
    print(m, file=sys.stderr)
    with open('out/release.txt', 'a') as f: f.write(m + '\n')


def call(method, path, body=None, ok404=False):
    now = int(time.time())
    t = jwt.encode({'iss': ISS, 'iat': now, 'exp': now + 1100, 'aud': 'appstoreconnect-v1'}, P8, algorithm='ES256', headers={'kid': KID, 'typ': 'JWT'})
    r = requests.request(method, API + path, headers={'Authorization': 'Bearer ' + t, 'Content-Type': 'application/json'}, data=json.dumps(body) if body else None, timeout=60)
    if ok404 and r.status_code == 404: return None
    if r.status_code >= 400:
        log(f'ASC {method} {path.split("?")[0]} -> {r.status_code} {r.text[:600]}'); r.raise_for_status()
    return r.json() if r.text else {}


def d1(sql):
    r = subprocess.run(['npx', '-y', 'wrangler@3', 'd1', 'execute', 'sinai', '--remote', '--json', '--command', sql], cwd='cf', capture_output=True, text=True)
    if r.returncode: sys.exit('d1 failed: ' + r.stderr[-300:].replace('\n', ' '))
    return json.loads(r.stdout)[0]['results']


def kvget(k):
    r = d1("select v from kv where k='%s'" % k)
    if not r: return None
    v = json.loads(r[0]['v'])
    return json.loads(v) if isinstance(v, str) else v


# ١) الشهادة
C = kvget('ASCCERT')
if C and not call('GET', '/certificates/' + C['id'], ok404=True):
    log('cert: المحفوظة انحذفت من Apple — شهادة جديدة'); C = None
if not C:
    key = rsa.generate_private_key(public_exponent=65537, key_size=2048)
    csr = x509.CertificateSigningRequestBuilder().subject_name(x509.Name([
        x509.NameAttribute(NameOID.COMMON_NAME, 'Sinai School Distribution'), x509.NameAttribute(NameOID.COUNTRY_NAME, 'IQ')])).sign(key, hashes.SHA256())
    pem = csr.public_bytes(serialization.Encoding.PEM).decode()
    body = ''.join(l for l in pem.splitlines() if 'CERTIFICATE REQUEST' not in l)
    r = call('POST', '/certificates', {'data': {'type': 'certificates', 'attributes': {'certificateType': 'DISTRIBUTION', 'csrContent': body}}})
    cid = r['data']['id']; der = base64.b64decode(r['data']['attributes']['certificateContent'])
    pw = secrets.token_urlsafe(18)
    cert = x509.load_der_x509_certificate(der)
    enc = serialization.PrivateFormat.PKCS12.encryption_builder().kdf_rounds(50000).key_cert_algorithm(pkcs12.PBES.PBESv1SHA1And3KeyTripleDESCBC).hmac_hash(hashes.SHA1()).build(pw.encode())
    p12 = pkcs12.serialize_key_and_certificates(b'Sinai Distribution', key, cert, None, enc)
    C = {'id': cid, 'p12': base64.b64encode(p12).decode(), 'pass': pw}
    v = json.dumps(json.dumps(C)).replace("'", "''")
    d1("insert into kv(k,v) values('ASCCERT','%s') on conflict(k) do update set v=excluded.v" % v)
    if (kvget('ASCCERT') or {}).get('id') != cid: sys.exit('could not store cert')
    log('cert: شهادة توزيع جديدة انحفظت')
else:
    log('cert: محفوظة')
print('::add-mask::' + C['pass'])
open(os.path.join(OUT, 'dist.p12'), 'wb').write(base64.b64decode(C['p12']))
open(os.path.join(OUT, 'dist.pass'), 'w').write(C['pass'])

# ٢) ملف التوزيع (يتجدد إذا ناقص أو مو بنفس الشهادة)
bid = [x for x in call('GET', f'/bundleIds?filter[identifier]={BUNDLE}&limit=5')['data'] if x['attributes']['identifier'] == BUNDLE][0]['id']
# v270: الإشعارات الفورية — قدرة Push Notifications على المعرّف، والملف لازم يحملها (aps-environment)
caps = [c['attributes'].get('capabilityType') for c in call('GET', f'/bundleIds/{bid}/bundleIdCapabilities?limit=50')['data']]
if 'PUSH_NOTIFICATIONS' not in caps:
    call('POST', '/bundleIdCapabilities', {'data': {'type': 'bundleIdCapabilities', 'attributes': {'capabilityType': 'PUSH_NOTIFICATIONS'},
         'relationships': {'bundleId': {'data': {'type': 'bundleIds', 'id': bid}}}}})
    log('push capability: انضافت')
prof = None
for p in call('GET', '/profiles?filter[name]=' + requests.utils.quote(PNAME) + '&limit=20')['data']:
    certs = [c['id'] for c in call('GET', f"/profiles/{p['id']}/certificates")['data']]
    aps = b'aps-environment' in base64.b64decode(p['attributes'].get('profileContent') or '')
    if p['attributes'].get('profileState') == 'ACTIVE' and C['id'] in certs and aps and prof is None: prof = p
    else: call('DELETE', '/profiles/' + p['id'])
if not prof:
    prof = call('POST', '/profiles', {'data': {'type': 'profiles', 'attributes': {'name': PNAME, 'profileType': 'IOS_APP_STORE'},
        'relationships': {'bundleId': {'data': {'type': 'bundleIds', 'id': bid}}, 'certificates': {'data': [{'type': 'certificates', 'id': C['id']}]}}}})['data']
    log('profile: انخلق')
else:
    log('profile: موجود')
open(os.path.join(OUT, 'app.mobileprovision'), 'wb').write(base64.b64decode(prof['attributes']['profileContent']))
with open(os.environ['GITHUB_ENV'] if os.environ.get('GITHUB_ENV') else os.path.join(OUT, 'env'), 'a') as f:
    f.write('PROFILE_UUID=%s\nPROFILE_NAME=%s\n' % (prof['attributes']['uuid'], PNAME))
open(os.path.join(OUT, 'uuid'), 'w').write(prof['attributes']['uuid'])
