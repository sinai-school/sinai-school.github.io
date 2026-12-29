"""عمليات صيانة البيانات على خادم Cloudflare (تشتغل داخل GitHub Actions فقط).
- dump: ينسخ بيانات النظام مشفّرة بمفتاح ops/me.pub (ما ينقرأ إلا بالمفتاح الخاص) ويرفعها لفرع ops-out.
- apply: ملفات ops/in/*.json مشفّرة بمفتاح الخادم العام؛ تنفتح هنا وتنرسل للخادم بخطوة put205 (مع نسخة احتياطية من القديم).
لا يطبع أي بيانات أو رموز سرية بالسجل."""
import re, json, os, sys, subprocess, base64, gzip, time, glob, urllib.request
from cryptography.hazmat.primitives import serialization, hashes
from cryptography.hazmat.primitives.asymmetric import padding, rsa
from cryptography.hazmat.primitives.ciphers.aead import AESGCM

URL = sys.argv[1]; OUT = sys.argv[2]
REQ = json.load(open('ops/req.json'))
def q(sql):
    r = subprocess.run(['npx', '-y', 'wrangler@3', 'd1', 'execute', 'sinai', '--remote', '--json', '--command', sql], cwd='cf', capture_output=True, text=True)
    if r.returncode: print('sql-fail', sql[:60], r.stderr[-300:].replace('\n', ' ')); return []
    return json.loads(r.stdout)[0]['results']
def b64u(s): s += '=' * (-len(s) % 4); return base64.urlsafe_b64decode(s)
def int_(s): return int.from_bytes(b64u(s), 'big')
oaep = padding.OAEP(mgf=padding.MGF1(hashes.SHA256()), algorithm=hashes.SHA256(), label=None)
log = {'id': REQ.get('id'), 'at': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime())}

if REQ.get('dump'):
    D = {}
    meta = q("select p,rev,at,by,h from docs where t='docs' and h<>'DEL' and substr(p,1,1)<>'_'")
    D['meta'] = meta
    docs = {}
    ps = [m['p'] for m in meta]
    for i in range(0, len(ps), 12):
        part = ps[i:i+12]
        inn = ','.join("'d_" + p.replace("'", "''") + "'" for p in part)
        for r in q(f"select id,i,d from chunks where id in ({inn}) order by id,i"):
            docs[r['id'][2:]] = docs.get(r['id'][2:], '') + r['d']
    D['docs'] = docs
    D['prof'] = q("select kind,key,name,json,updated,status,length(photo)>0 ph from prof")
    D['acc'] = q("select kind,key,name,created,updated,length(nid)>0 hn,nid,phone from acc")
    D['kv'] = q("select k,v from kv where k in ('REL','EXPUB','NIDFIX','snapat','priv','privx','DREV')")
    sn = q("select d from chunks where id='snap' order by i"); D['snap'] = ''.join(x['d'] for x in sn)
    D['notes'] = q("select seq,id,scope,target,frm,title,date,cat from notes order by seq desc limit 300")
    D['kv'] += q("select k,v from kv where k in ('E233','E233N','SAVER','GA244','GV257','RV277','RVW268','TST206','NIDDOC','PRIVV')")
    try: D['appdev'] = q("select id,os,kind,key,first,last from appdev")
    except Exception as e: D['appdev'] = []
    D['tgr'] = q("select id,tkey,subj,label,skey,val,x,note,date from tgr")
    try: D['latt'] = q("select tkey,date,per,sec,subj,skey,st,at from latt")
    except Exception as e: D['latt'] = str(e)[:100]
    raw = gzip.compress(json.dumps(D, ensure_ascii=False).encode())
    pub = serialization.load_pem_public_key(open('ops/me.pub', 'rb').read())
    k = AESGCM.generate_key(256); iv = os.urandom(12)
    box = {'ek': base64.b64encode(pub.encrypt(k, oaep)).decode(), 'iv': base64.b64encode(iv).decode(), 'ct': base64.b64encode(AESGCM(k).encrypt(iv, raw, None)).decode()}
    os.makedirs(OUT, exist_ok=True); json.dump(box, open(os.path.join(OUT, 'dump.json'), 'w'))
    log['dump'] = {'docs': len(docs), 'prof': len(D['prof']), 'acc': len(D['acc']), 'bytes': len(raw)}

# v310: صور البطاقات (وجه/ظهر) لحسابات محددة — مشفّرة بمفتاح ops/me.pub بملف dump.json، قراءة فقط، ولا شي بالسجل غير العدد
if REQ.get('card310'):
    _c = {}; _bad = 0
    try:
        _sec = q("select v from kv where k='SECRET'")[0]['v']
        for _kk in REQ['card310']:
            for _sd in (REQ.get('sides310') or ('f', 'b')):
                try:
                    _rq = urllib.request.Request(URL, data=json.dumps({'a': 'admin', 'op': 'card277', 'kind': _kk[0], 'key': _kk[2:], 'side': _sd, 'secret': _sec}).encode(), headers={'Content-Type': 'text/plain;charset=utf-8', 'User-Agent': 'sinai-ops'})
                    with urllib.request.urlopen(_rq, timeout=60) as _rr: _j = json.loads(_rr.read().decode())
                    if _j.get('d'): _c[_kk + ':' + _sd] = _j['d']
                    else: _bad += 1
                except Exception: _bad += 1
        _raw = gzip.compress(json.dumps(_c).encode())
        _pub = serialization.load_pem_public_key(open('ops/me.pub', 'rb').read())
        _k = AESGCM.generate_key(256); _iv = os.urandom(12)
        os.makedirs(OUT, exist_ok=True)
        json.dump({'ek': base64.b64encode(_pub.encrypt(_k, oaep)).decode(), 'iv': base64.b64encode(_iv).decode(), 'ct': base64.b64encode(AESGCM(_k).encrypt(_iv, _raw, None)).decode()}, open(os.path.join(OUT, 'dump.json'), 'w'))
        log['card310'] = {'n': len(_c), 'bad': _bad, 'bytes': len(_raw)}
    except Exception as e: log['card310'] = 'ERR ' + type(e).__name__

if REQ.get('photos'):
    """صور طلاب البوابة (مشفّرة بمفتاح ops/me.pub) لمطابقة EMIS — نفس ملف dump.json."""
    P = q("select key,photo,updated from prof where kind='s' and photo<>'' and photo<>'gas'")
    if isinstance(REQ['photos'], list): P = [r for r in P if r['key'] in REQ['photos']]
    ph = {}
    for i in range(0, len(P), 6):
        part = {('ph_' + r['photo']): r['key'] for r in P[i:i+6]}
        inn = ','.join("'" + k.replace("'", "''") + "'" for k in part)
        for r in q(f"select id,i,d from chunks where id in ({inn}) order by id,i"): ph[part[r['id']]] = ph.get(part[r['id']], '') + r['d']
    raw = gzip.compress(json.dumps({'ph': ph, 'up': {r['key']: r['updated'] for r in P}}).encode())
    pub = serialization.load_pem_public_key(open('ops/me.pub', 'rb').read())
    k = AESGCM.generate_key(256); iv = os.urandom(12)
    box = {'ek': base64.b64encode(pub.encrypt(k, oaep)).decode(), 'iv': base64.b64encode(iv).decode(), 'ct': base64.b64encode(AESGCM(k).encrypt(iv, raw, None)).decode()}
    os.makedirs(OUT, exist_ok=True); json.dump(box, open(os.path.join(OUT, 'dump.json'), 'w'))
    log['photos'] = {'n': len(P), 'got': len(ph), 'bytes': len(raw)}

if REQ.get('profset'):
    """تعديل حقل بملف بوابة طالب/مدرس: [[kind,key,field,value],...]"""
    for kind, key, fld, val in REQ['profset']:
        esc = lambda v: str(v).replace("'", "''")
        q(f"update prof set json=json_set(case when json_valid(json) then json else '{{}}' end,'$.{esc(fld)}','{esc(val)}') where kind='{esc(kind)}' and key='{esc(key)}'")
        log.setdefault('profset', []).append(key + '.' + fld)

if REQ.get('imp207'):
    # v223: لازم بصمة الرمز (sha256 بالـhex) بـ imp207th — الرمز نفسه يبقى بالجلسة وما ينكتب هنا
    th = str(REQ.get('imp207th') or '')
    if not re.fullmatch(r'[0-9a-f]{64}', th): raise SystemExit('imp207 needs imp207th (sha256 hex of a secret token)')
    q("insert into kv(k,v) values('IMP207T','%s') on conflict(k) do update set v=excluded.v" % th)
    until = int((time.time() + 60 * float(REQ.get('imp207'))) * 1000)
    q("insert into kv(k,v) values('IMP207','%d') on conflict(k) do update set v=excluded.v" % until)
    log['imp207'] = until

# v226: مفاتيح البوابة — {"flag226":{"SNAPLOCK":"1"}} أو {"flag226":{"SNAP226OFF":"1"}} (بس هذين المفتاحين، القيمة 0 أو 1)
if REQ.get('flag226'):
    for k, v in (REQ.get('flag226') or {}).items():
        if k in ('SNAPLOCK', 'SNAP226OFF') and str(v) in ('0', '1'):
            q("insert into kv(k,v) values('%s','%s') on conflict(k) do update set v=excluded.v" % (k, str(v)))
            log.setdefault('flag226', {})[k] = str(v)
# v246: «تكليف بإدخال الدرجات» — {"ga244":[["st015","إنكليزي","الخامس العلمي ب"]]} (مفتاح المدرس، المادة، الشعبة؛ القائمة كاملة تستبدل السابقة)
if isinstance(REQ.get('ga244'), list):
    _ga = [[str(r[0]), str(r[1]).strip(), str(r[2]).strip()] for r in REQ['ga244'] if isinstance(r, list) and len(r) == 3 and all(str(x).strip() for x in r)]
    _v = json.dumps(_ga, ensure_ascii=False).replace("'", "''")
    q("insert into kv(k,v) values('GA244','%s') on conflict(k) do update set v=excluded.v" % _v)
    q("insert into kv(k,v) values('PRIVV','ga%d') on conflict(k) do update set v=excluded.v" % int(time.time()))
    log['ga244'] = _ga
# v310: تصحيح اسم منتسب بالخاص والحسابات (الملفات نفسها بصندوق put205) — {"ren310":["القديم","الجديد","st008"]}
if isinstance(REQ.get('ren310'), list) and len(REQ['ren310']) == 3 and re.fullmatch(r'st\d{3}', str(REQ['ren310'][2])):
    _o, _n, _k = [str(x_).replace("'", "''") for x_ in REQ['ren310']]
    q(f"update kv set v=replace(v,'{_o}','{_n}') where k='priv'")
    for _t in ('acc', 'prof'): q(f"update {_t} set name='{_n}' where kind='t' and key='{_k}' and name='{_o}'")
    q("insert into kv(k,v) values('PRIVV','rn%d') on conflict(k) do update set v=excluded.v" % int(time.time()))
    log['ren310'] = {'ok': 1, 'left': q(f"select instr(v,'{_o}') i from kv where k='priv'")}
# v302: إضافة تكليفات على الموجود (بدون مسح القديم) — {"ga244add":[[مفتاح, مادة, شعبة], …]}
if isinstance(REQ.get('ga244add'), list):
    _cur = q("select v from kv where k='GA244'")
    try: _L = json.loads(_cur[0]['v']) if _cur else []
    except Exception: _L = []
    _have = {tuple(r) for r in _L if isinstance(r, list) and len(r) == 3}
    _add = [[str(r[0]), str(r[1]).strip(), str(r[2]).strip()] for r in REQ['ga244add'] if isinstance(r, list) and len(r) == 3]
    _new = _L + [r for r in _add if tuple(r) not in _have]
    _v = json.dumps(_new, ensure_ascii=False).replace("'", "''")
    q("insert into kv(k,v) values('GA244','%s') on conflict(k) do update set v=excluded.v" % _v)
    q("insert into kv(k,v) values('PRIVV','ga%d') on conflict(k) do update set v=excluded.v" % int(time.time()))
    log['ga244add'] = {'before': len(_L), 'after': len(_new), 'list': _new}
# v259: فحص تبليغات «تعديل درجات بعد نشرها» لمدير المدرسة (بدون أسماء طلاب)
if REQ.get('gvchk259'):
    log['gv_notes'] = q("select target,count(*) n,max(date) d from notes where id like 'gc%' group by target")
    log['gv_titles'] = q("select substr(title,1,80) t,date from notes where id like 'gc%' order by date desc limit 10")
    log['gv_reports'] = q("select count(*) n,max(date) d from reports where kind='g'")
    log['gv_kv'] = q("select v from kv where k='GV257'")
    log['gv_acc'] = q("select kind,key,substr(created,1,10) c from acc where kind='t' and key='st001'")
    try: log['gv_seen'] = q("select count(*) n from seen where kind='t' and key='st001' and id like 'gc%'")
    except Exception as e: log['gv_seen'] = str(e)[:120]
    try: log['gv_push'] = q("select count(*) n from psub where kind='t' and key='st001'")
    except Exception as e: log['gv_push'] = str(e)[:120]
# v247: فحص جدول درجات المدرسين (الأعمدة وعدد الصفوف لكل مدرس) — بدون أسماء طلاب
if REQ.get('tgrchk'):
    log['tgr_cols'] = [r.get('name') for r in q("pragma table_info(tgr)")]
    log['tgr_by_t'] = q("select tkey,count(*) n,max(date) d from tgr group by tkey")
    log['e246'] = q("select v from kv where k='E246'")
    log['tgr_recent'] = q("select tkey,subj,label,skey,val,x,substr(note,1,20) note,date from tgr where date>'2026-11-19T18:00' order by date desc limit 120")
# v247b: درجات أُرسلت قبل خيار «التحريري من» — تتحول إلى «تحريري من X» (الشفهي يبقى فارغاً). {"x247":{"tkey":"st015","subj":"إنكليزي","label":"…","of":70}}
#   يرفض إذا أي درجة أكبر من X، ويحفظ النسخة الأصلية بـ kv X247BK_<tkey>.
if isinstance(REQ.get('x247'), dict):
    _o = REQ['x247']; _t, _sj, _lb, _of = str(_o['tkey']), str(_o['subj']), str(_o['label']), int(_o.get('of', 70))
    _esc = lambda v: str(v).replace("'", "''")
    _R = q("select id,val,x from tgr where tkey='%s' and subj='%s' and label='%s'" % (_esc(_t), _esc(_sj), _esc(_lb)))
    _nums = [float(r['val']) for r in _R if re.match(r'^\d+(\.\d+)?$', str(r['val'] or ''))]
    _x = {'rows': len(_R), 'max': max(_nums) if _nums else None, 'hasx': sum(1 for r in _R if r.get('x'))}
    if _R and _nums and max(_nums) <= _of and not _x['hasx']:
        q("insert into kv(k,v) values('X247BK_%s','%s') on conflict(k) do update set v=excluded.v" % (_esc(_t), _esc(json.dumps(_R, ensure_ascii=False))))
        _n = 0
        for r in _R:
            v = str(r['val'] or '')
            if re.match(r'^\d+(\.\d+)?$', v): q("update tgr set val='', x='%s/%d+/%d' where id='%s'" % (_esc(v), _of, 100 - _of, _esc(r['id']))); _n += 1
            elif v in ('غ', 'م'): q("update tgr set x='%s/%d+/%d' where id='%s'" % (v, _of, 100 - _of, _esc(r['id']))); _n += 1
        _x['done'] = _n
    else: _x['skip'] = 1
    log['x247'] = _x
# v270b: فحص حي — درجات المدرسين لمدير المدرسة (tgv257) بنفس دخول بوابته، بدون طباعة أرقام
if REQ.get('gvchk270'):
    import urllib.request as _u7
    def _api7(b):
        r = _u7.Request('https://sinai.7svyn82yzr.workers.dev/', data=json.dumps(b).encode(), headers={'Content-Type': 'text/plain', 'User-Agent': 'sinai-ops'})
        return json.loads(_u7.urlopen(r, timeout=40).read())
    _o = {}
    try:
        _a = q("select phone,nid from acc where kind='t' and key='st001'")
        _o['acc'] = len(_a)
        _o['gv257'] = q("select v from kv where k='GV257'")
        _o['fails'] = q("select k,n from fails where k like '%st001%'") if True else None
        if _a:
            _p, _n = _a[0]['phone'], _a[0]['nid'] or ''
            for nm, b in [('tgv', {'a': 'tgv257', 'op': 'list'}), ('inbox', {'a': 'inbox'}), ('gvopen', {'a': 'gvopen259'})]:
                try:
                    r = _api7(dict(b, kind='t', key='st001', phone=_p, nid=_n))
                    _o[nm] = {'ok': r.get('ok'), 'err': r.get('err'), 'n': len(r.get('list') or []), 'keys': sorted(list(r.keys()))[:12]}
                except Exception as e: _o[nm] = 'ERR ' + repr(e)[:150]
    except Exception as e: _o['err'] = repr(e)[:200]
    log['gvchk270'] = _o
# v302: فحص «تبليغاتي المرسلة» بالخادم الجديد — لكل مدرس مسجّل: inbox الحي مقابل الحساب القديم (قراءة كاملة) — بدون أسماء بالسجل
if REQ.get('chk302'):
    import urllib.request as _u8
    def _api8(b):
        r = _u8.Request('https://sinai.7svyn82yzr.workers.dev/', data=json.dumps(b).encode(), headers={'Content-Type': 'text/plain', 'User-Agent': 'sinai-ops'})
        return json.loads(_u8.urlopen(r, timeout=40).read())
    _o = {'tch': 0, 'ok': 0, 'same': 0, 'diff': [], 'err': []}
    try:
        _N = q("select id,scope,target,frm,cat from notes order by seq")
        _S = {}
        for r in q("select id,kind,key from seen where key not like 'tst-%'"): _S.setdefault((r['id'], r['kind']), []).append(r['key'])
        _ws = lambda x: re.sub(r'\s+', ' ', str(x or '')).strip()
        def _exp(name):
            name = _ws(name); o = []
            for n in _N:
                fr = _ws(n['frm']); gm = fr in ('مدير المدرسة — ' + name, 'إدارة المدرسة — ' + name)
                if not gm and (fr != name or (n['cat'] or 'adm') != 'tch'): continue
                sc, tg = n['scope'], str(n['target'] or '')
                who = _S.get((str(n['id']), 's'), []) + (_S.get((str(n['id']), 't'), []) if sc in ('all', 'allT') or (sc == 'one' and tg.startswith('t:')) else [])
                o.append([str(n['id']), len(who)])
            return o[::-1][:40]
        for a in q("select key,name,phone,nid from acc where kind='t' and key not like 'tst-%'")[:45]:
            _o['tch'] += 1
            try:
                r = _api8({'a': 'inbox', 'kind': 't', 'key': a['key'], 'phone': a['phone'], 'nid': a['nid'] or ''})
                if not r.get('ok'): _o['err'].append(str(r.get('err'))[:30]); continue
                _o['ok'] += 1
                got = [[str(x.get('id')), x.get('n')] for x in (r.get('sent') or [])]
                ex = _exp(a['name'])
                if got == ex: _o['same'] += 1
                else: _o['diff'].append({'got': len(got), 'exp': len(ex), 'idsame': [g[0] for g in got] == [e[0] for e in ex]})
            except Exception as e: _o['err'].append(repr(e)[:60])
    except Exception as e: _o['fatal'] = repr(e)[:200]
    log['chk302'] = _o
# v226: فحص حي للخادم — النسخة العامة بدون أسماء للصفحة الجديدة (بدون ما يطبع أي اسم)
if REQ.get('chk226'):
    import urllib.request as _u, gzip as _gz, base64 as _b
    def _api(b):
        r = _u.Request('https://sinai.7svyn82yzr.workers.dev/', data=json.dumps(b).encode(), headers={'Content-Type': 'text/plain', 'User-Agent': 'sinai-ops'})
        return json.loads(_u.urlopen(r, timeout=40).read())
    def _cnt(r):
        j = r.get('j') or json.loads(_gz.decompress(_b.b64decode(r['z'])))
        return {'names': sum(1 for L in j.get('stu', []) for n in L if n), 'slots': sum(len(L) for L in j.get('stu', [])), 'tchpriv': sum(1 for t in j.get('tch', []) for f in ('edu', 'type', 'appoint', 'start') if t and t.get(f)), 'tch': len(j.get('tch', []))}
    try:
        o = _api({'a': 'snap'}); n = _api({'a': 'snap', 'cv': 226}); rw = _api({'a': 'snap', 'cv': 226, 'raw': 1})
        log['chk226'] = {'old_client': _cnt(o), 'new_client': dict(_cnt(n), v226=n.get('v226'), w=n.get('w')), 'raw': _cnt(rw),
                         'who_bad': _api({'a': 'who', 'nid': '199900000000'}), 'who_short': _api({'a': 'who', 'nid': '12'}),
                         'nonid': [len((_api({'a': 'nonid', 'i': i}).get('L') or [])) for i in range(len((json.loads(_gz.decompress(_b.b64decode(n['z'])))).get('sn', [])))]}
    except Exception as e:
        log['chk226'] = 'ERR ' + repr(e)[:300]
# v226c: فحص حي — المرفق المدموج ينفتح بالرقم الباقي وبالرقمين القديمين (الحجم بس، بدون محتوى)
if REQ.get('falias226'):
    import urllib.request as _u2
    o = {}
    for fid in REQ['falias226']:
        try:
            r = _u2.urlopen(_u2.Request('https://sinai.7svyn82yzr.workers.dev/f/' + str(fid), headers={'User-Agent': 'sinai-ops'}), timeout=120)
            o[fid] = [r.status, len(r.read())]
        except Exception as e:
            o[fid] = 'ERR ' + repr(e)[:80]
    log['falias226'] = o
if REQ.get('idx234'):
    log['idx234'] = {'idx': q("select name from sqlite_master where type='index' and name like 'rep_%'"), 'kv': q("select k,v from kv where k in ('E233','E233N','E234','NOTESV','SAVER')")}
# v234: أكثر الاستعلامات قراءةً اليوم (نص الاستعلام فقط مقصوص، بدون بيانات) — لمعرفة سبب ارتفاع القراءات
if REQ.get('d1top'):
    try:
        T = os.environ['CLOUDFLARE_API_TOKEN']; A = os.environ['CLOUDFLARE_ACCOUNT_ID']
        day = time.strftime('%Y-%m-%d', time.gmtime(time.time() - 86400 * int(REQ.get('d1day') or 0)))
        gq = '{viewer{accounts(filter:{accountTag:"%s"}){d1QueriesAdaptiveGroups(limit:25,filter:{date:"%s"},orderBy:[sum_rowsRead_DESC]){sum{rowsRead rowsWritten} count dimensions{query databaseId}}}}}' % (A, day)
        r = urllib.request.Request('https://api.cloudflare.com/client/v4/graphql', data=json.dumps({'query': gq}).encode(), headers={'Authorization': 'Bearer ' + T, 'Content-Type': 'application/json'})
        d = json.load(urllib.request.urlopen(r, timeout=60))
        G = (((d.get('data') or {}).get('viewer') or {}).get('accounts') or [{}])[0].get('d1QueriesAdaptiveGroups') or []
        log['d1top'] = {'day': day, 'errors': str(d.get('errors'))[:300] if d.get('errors') else '', 'rows': [[x['sum']['rowsRead'], x['count'], x['dimensions']['databaseId'][:8], re.sub(r"'[^']{12,}'", "'…'", x['dimensions']['query'])[:220]] for x in G]}
    except Exception as e:
        log['d1top'] = 'ERR ' + repr(e)[:300]
# حجم القاعدة الأساسية حسب نوع الملف
if REQ.get('dbsz'):
    try:
        log['dbsz_chunks'] = q("select case when instr(id,'/')>0 then substr(id,1,instr(id,'/')) else substr(id,1,6) end g, count(*) n, sum(length(d)) b from chunks group by g order by b desc limit 30")
        log['dbsz_docs'] = q("select case when instr(p,'/')>0 then substr(p,1,instr(p,'/')) else p end g, count(*) n from docs group by g order by n desc limit 30")
        for t in ('log', 'seen', 'notes', 'pushq', 'psub', 'fails', 'tgr', 'reports', 'bk', 'acc', 'prof'):
            try: log['n_' + t] = q('select count(*) n from ' + t)
            except Exception as e: log['n_' + t] = 'x'
    except Exception as e:
        log['dbsz'] = 'ERR ' + repr(e)[:300]
# v226c: تقرير المرفقات (بدون أسماء ملفات ولا محتوى) — أي مرفق مربوط بتبليغ/بلاغ وأي واحد يتيم
def _frefs226():
    refs = {}
    def add(src, txt):
        for m in re.findall(r'cf[0-9a-zA-Z]{8,40}', txt or ''):
            refs.setdefault(m, set()).add(src)
    for r in q("select id,files,title,body from notes"):
        add('note', r.get('files')); add('notetext', (r.get('title') or '') + ' ' + (r.get('body') or ''))
    for r in q("select id,files,text,reply from reports"):
        add('report', r.get('files')); add('reporttext', (r.get('text') or '') + ' ' + (r.get('reply') or ''))
    try:
        for r in q("select id from ups where exp > %d" % int(time.time() * 1000)): refs.setdefault(r['id'], set()).add('pending')
    except Exception as e: pass
    # أي ملف نظام (كتب، إعدادات…) يذكر رابط مرفق /f/cf…
    try:
        for r in q("select id, d from chunks where id >= 'd_' and id < 'd`' and instr(d, '/f/cf') > 0"):
            add('doc:' + r['id'][:30], r.get('d'))
    except Exception as e: refs.setdefault('__docscan_err', set()).add(repr(e)[:80])
    return refs
if REQ.get('fchk226') or REQ.get('fdel226'):
    try:
        F = q("select id,m,s,at from files")
        C = {r['id'][2:]: r for r in q("select id, count(*) n, sum(length(d)) b from chunks where id >= 'f_cf' and id < 'f_cg' group by id")}
        R = _frefs226()
        rows = []
        for f in F:
            c = C.get(f['id']); rf = sorted(R.get(f['id'], []))
            rows.append({'id': f['id'], 'mb': round((c['b'] if c else 0) * 0.75 / 1048576, 2), 'mime': (f.get('m') or '')[:24], 'at': str(f.get('at') or '')[:10], 'main': bool(c), 'refs': rf})
        known = {f['id'] for f in F}
        blob_only = [{'id': k, 'mb': round(v['b'] * 0.75 / 1048576, 2)} for k, v in C.items() if k not in known]
        orph = [r for r in rows if not r['refs']]
        log['fchk226'] = {'files': len(F), 'in_main_db': sum(1 for r in rows if r['main']), 'main_mb': round(sum(r['mb'] for r in rows if r['main']), 1),
                          'referenced': len(rows) - len(orph), 'orphans': len(orph), 'orphans_mb': round(sum(r['mb'] for r in orph), 1),
                          'blob_without_file_row': blob_only, 'docscan_err': sorted(R.get('__docscan_err', [])),
                          'big': sorted([r for r in rows if r['mb'] >= 1], key=lambda r: -r['mb'])[:40],
                          'orphan_list': sorted(orph, key=lambda r: -r['mb'])}
        if REQ.get('fdel226'):
            # يحذف بس اللي بالقائمة المطلوبة + بعده يتيم هسه + عمره أكثر من يومين. ينحذف صف الملف وقطعه.
            want = set(REQ['fdel226']); lim = time.strftime('%Y-%m-%d', time.gmtime(time.time() - 2 * 86400)); done = []; skip = []
            for r in orph:
                if r['id'] not in want: continue
                if not re.fullmatch(r'cf[0-9a-zA-Z]{8,40}', r['id']) or not r['at'] or r['at'] > lim: skip.append(r['id']); continue
                # فحص أخير: المعرّف ما مذكور بأي مكان ثاني (إعدادات kv، ملفات البوابة)
                x = q("select (select count(*) from kv where instr(v,'%s')>0) + (select count(*) from prof where instr(json,'%s')>0) n" % (r['id'], r['id']))
                if not x or x[0]['n'] != 0: skip.append(r['id'] + ':used-elsewhere'); continue
                q("delete from chunks where id = 'f_%s'" % r['id']); q("delete from files where id = '%s'" % r['id']); done.append({'id': r['id'], 'mb': r['mb']})
            log['fdel226'] = {'deleted': len(done), 'mb': round(sum(d['mb'] for d in done), 1), 'skipped': skip + sorted(want - {r['id'] for r in orph}), 'ids': [d['id'] for d in done]}
    except Exception as e:
        log['fchk226'] = 'ERR ' + repr(e)[:400]
# v226c: نفس الملف مرفوع أكثر من مرة — التبليغات كلها تأشر على نسخة وحدة والنسخ المكررة تنحذف.
# {"fdup226":{"keep":"cf…","dups":["cf…","cf…"]}} — ما يسوي شي إلا إذا القطع متطابقة ١٠٠٪ حرف بحرف.
if REQ.get('fdup226'):
    D = REQ['fdup226']; keep = str(D.get('keep') or ''); out = []
    okid = lambda x: bool(re.fullmatch(r'cf[0-9a-zA-Z]{8,40}', x))
    def one(sql):
        r = q(sql); return r[0] if r else None
    for dup in [str(x) for x in (D.get('dups') or [])]:
        st = {'dup': dup}
        try:
            if not okid(keep) or not okid(dup) or dup == keep: st['err'] = 'id'; out.append(st); continue
            a = one("select count(*) n, sum(length(d)) b from chunks where id='f_%s'" % keep); b = one("select count(*) n, sum(length(d)) b from chunks where id='f_%s'" % dup)
            fk = one("select count(*) n from files where id='%s'" % keep)
            if not a or not b or not fk or not a['n'] or a['n'] != b['n'] or a['b'] != b['b'] or fk['n'] != 1: st['err'] = 'size/count differ or missing'; st['a'] = a; st['b'] = b; out.append(st); continue
            mm = one("select count(*) n from chunks x join chunks y on x.i=y.i where x.id='f_%s' and y.id='f_%s' and x.d = y.d" % (keep, dup))
            if not mm or mm['n'] != a['n']: st['err'] = 'content differs'; st['same_chunks'] = mm; out.append(st); continue
            st['identical_chunks'] = mm['n']
            n0 = one("select (select count(*) from notes where instr(files,'%s')>0) n, (select count(*) from reports where instr(files,'%s')>0) r" % (dup, dup))
            if not n0: st['err'] = 'count refs'; out.append(st); continue
            st['notes'] = n0['n']; st['reports'] = n0['r']
            q("insert into kv(k,v) select 'FDUP226_n_'||id, files from notes where instr(files,'%s')>0 on conflict(k) do nothing" % dup)
            q("insert into kv(k,v) select 'FDUP226_r_'||id, files from reports where instr(files,'%s')>0 on conflict(k) do nothing" % dup)
            bk = one("select count(*) n from kv where k like 'FDUP226_%%' and instr(v,'%s')>0" % dup)
            if not bk or bk['n'] < n0['n'] + n0['r']: st['err'] = 'backup failed'; out.append(st); continue
            q("update notes set files=replace(files,'%s','%s') where instr(files,'%s')>0" % (dup, keep, dup))
            q("update reports set files=replace(files,'%s','%s') where instr(files,'%s')>0" % (dup, keep, dup))
            n1 = one("select (select count(*) from notes where instr(files,'%s')>0) + (select count(*) from reports where instr(files,'%s')>0) lft, (select count(*) from notes where instr(files,'%s')>0 and json_valid(files)) ok" % (dup, dup, keep))
            if not n1 or n1['lft'] != 0 or n1['ok'] < 1: st['err'] = 'verify after update'; st['v'] = n1; out.append(st); continue
            st['now_pointing_to_keep'] = n1['ok']
            q("delete from chunks where id='f_%s'" % dup); q("delete from files where id='%s'" % dup)
            gone = one("select (select count(*) from chunks where id='f_%s') c, (select count(*) from files where id='%s') f, (select count(*) from chunks where id='f_%s') k" % (dup, dup, keep))
            st['deleted'] = bool(gone and gone['c'] == 0 and gone['f'] == 0); st['keep_chunks'] = gone and gone['k']; st['mb'] = round(b['b'] * 0.75 / 1048576, 2)
        except Exception as e:
            st['err'] = repr(e)[:200]
        out.append(st)
    log['fdup226'] = out
if REQ.get('sizes'):
    log['main_big_left'] = q("select count(distinct id) n, sum(length(d)) b from chunks where id like 'd_archpart/%' or id like 'd_qaidimg/%' or id like 'd_mailimg/%' or id like 'd_staffphoto/%'")
    log['arch_n'] = q("select count(*) n from docs where p like 'arch/%' and h<>'DEL'")
    log['main_all'] = q("select count(*) n, sum(length(d)) b from chunks")

if REQ.get('mailchk'):
    have = {r['p'][8:]: r for r in q("select p,h,at from docs where p like 'mailimg/%'")}
    ms = [m['p'] for m in q("select p from docs where t='docs' and h<>'DEL' and p like 'mail/%'")]
    bad = []
    for i in range(0, len(ms), 12):
        inn = ','.join("'d_" + p.replace("'", "''") + "'" for p in ms[i:i+12])
        txt = {}
        for r in q(f"select id,i,d from chunks where id in ({inn}) order by id,i"): txt[r['id']] = txt.get(r['id'], '') + r['d']
        for k, v in txt.items():
            try: m = json.loads(v)
            except Exception: continue
            for im in (m.get('imgs') or []):
                h = have.get(im)
                if not h or h['h'] == 'DEL': bad.append({'mail': k[7:], 'k': m.get('k'), 'no': m.get('no'), 'date': m.get('date'), 'img': im, 'st': 'none' if not h else 'DEL', 'pdf': im in (m.get('pdf215') or [])})
    log['mailchk'] = {'mails': len(ms), 'imgs_known': len(have), 'missing': bad[:80], 'n_missing': len(bad)}

# v306: أعداد الطلاب فقط (بدون أسماء) — {"cnt306":1}
# v307: فحص غيابات الأيام الأخيرة وإنذارات الغياب (أعداد فقط — بدون أسماء) {"abs307":1}
if REQ.get('abs307'):
    import datetime as _dt
    R = {}
    D = {}
    ids = [r['id'] for r in q("select distinct id from chunks where id >= 'd_attendance/' and id < 'd_attendance0'")]
    R['nIds'] = len(ids)
    R['docCols'] = list((q("select * from docs limit 1") or [{}])[0].keys())
    R['docsAtt'] = [[r.get('p'), r.get('at')] for r in q("select p, at from docs where p like 'attendance%' order by at desc limit 15")]
    R['abIds'] = [r['id'][:14] + '|' + str(r['date'])[:16] for r in q("select id, date from notes where id like 'ab%' order by seq desc limit 8")]
    R['laIds'] = [r['id'][:16] + '|' + str(r['date'])[:16] for r in q("select id, date from notes where id like 'la%' order by seq desc limit 5")]
    for k in range(0, len(ids), 8):
        part = ids[k:k + 8]
        for r in q("select id, i, d from chunks where id in (" + ",".join("'" + x.replace("'", "") + "'" for x in part) + ") order by id, i"):
            D[r['id'][2:]] = D.get(r['id'][2:], '') + r['d']
    meta = {}
    for r in q("select * from docs where p >= 'attendance/' and p < 'attendance0' or p='forms/abm306'"):
        meta[r.get('p')] = {k: r.get(k) for k in ('at', 'by', 'rev') if k in r}
    AT = {}
    for p, t in D.items():
        try: o = json.loads(t)
        except Exception: continue
        if isinstance(o, dict) and isinstance(o.get('json'), str):
            try: o = json.loads(o['json'])
            except Exception: pass
        if isinstance(o, dict) and isinstance(o.get('m'), dict): o = o['m']
        AT[p.split('/', 1)[1]] = o if isinstance(o, dict) else {}
    today = _dt.date.today()
    rec = []
    for d in sorted(AT):
        try: dd = _dt.date.fromisoformat(d)
        except Exception: continue
        if (today - dd).days <= 7:
            m = meta.get('attendance/' + d, {})
            rec.append({'d': d, 'absent': sum(1 for v in AT[d].values() if v == 'غ'), 'at': m.get('at'), 'by': m.get('by')})
    R['recent'] = rec
    ab = q("select substr(id,3,10) d, count(*) n from notes where id like 'ab2026-12-%' group by d order by d")
    R['absNotes'] = ab
    stu = {x.get('id') for x in (getd6('school/students').get('list') or []) if not x.get('x')} if 'getd6' in dir() else None
    def gd(p):
        t = ''.join(r['d'] for r in q("select d from chunks where id='d_" + p + "' order by i"))
        try: return json.loads(t) if t else {}
        except Exception: return {}
    L = gd('school/students').get('list') or []
    cur = {x.get('id') for x in L if not x.get('x')}
    fm = gd('forms/abm306'); ov = (fm.get('v') if isinstance(fm, dict) else None) or {}
    R['abm306'] = {'students': len(ov), 'cells': sum(len(m) for m in ov.values()), 'at': meta.get('forms/abm306', {}).get('at'), 'by': meta.get('forms/abm306', {}).get('by')}
    cnt = {}
    for d, m in AT.items():
        try: dd = _dt.date.fromisoformat(d)
        except Exception: continue
        if dd < _dt.date(2026, 9, 1) or dd.weekday() in (4, 5): continue
        for sid, v in m.items():
            if v == 'غ': cnt[sid] = cnt.get(sid, 0) + 1
    auto = {}
    for d, m in AT.items():
        try: dd = _dt.date.fromisoformat(d)
        except Exception: continue
        if dd < _dt.date(2026, 9, 1) or dd.weekday() in (4, 5): continue
        for sid, v in m.items():
            if v == 'غ': auto.setdefault(sid, {}); ym = d[:7]; auto[sid][ym] = auto[sid].get(ym, 0) + 1
    for sid, mm in ov.items():
        for ym, c in (mm or {}).items():
            if isinstance(c, dict) and c.get('g') not in (None, ''):
                cnt[sid] = cnt.get(sid, 0) + int(c['g']) - auto.get(sid, {}).get(ym, 0)
    lv = lambda n: 4 if n >= 26 else 3 if n >= 21 else 2 if n >= 14 else 1 if n >= 7 else 0
    exp = {}
    for sid, n in cnt.items():
        if sid in cur and lv(n): exp[sid] = lv(n)
    sent = {}
    for r in q("select id, date from notes where id like 'wn2026%'"):
        sid = r['id'][7:]; l = int(r['id'][6]); sent[sid] = max(sent.get(sid, 0), l)
    R['warn'] = {'expected': {str(k): sum(1 for v in exp.values() if v == k) for k in (1, 2, 3, 4)},
                 'sentNotes': len(q("select id from notes where id like 'wn2026%'")),
                 'studentsWithNote': len(sent), 'missing': sum(1 for s, l in exp.items() if sent.get(s, 0) < l),
                 'lastSent': (q("select max(date) m from notes where id like 'wn2026%'") or [{}])[0].get('m')}
    R['perDay'] = {d: sum(1 for v in m.values() if v == 'غ') for d, m in sorted(AT.items())}
    R['sentByLvl'] = {r['l']: r['n'] for r in q("select substr(id,7,1) l, count(*) n from notes where id like 'wn2026%' group by l")}
    R['sentRange'] = q("select min(date) a, max(date) b from notes where id like 'wn2026%'")
    R['expDist'] = sorted([n for s2, n in cnt.items() if s2 in cur], reverse=True)[:40]
    R['sentNotExpected'] = sum(1 for s2 in sent if s2 not in exp)
    import re as _re
    nd = {}
    for r in q("select body from notes where id like 'wn2026%'"):
        m = _re.search(r'غيابك[^\d٠-٩]*([\d٠-٩]+)', r['body'] or '')
        if m:
            n = int(m.group(1).translate(str.maketrans('٠١٢٣٤٥٦٧٨٩', '0123456789'))); nd[n] = nd.get(n, 0) + 1
    R['sentDays'] = dict(sorted(nd.items()))
    R['recentDocs'] = [[r.get('p'), r.get('by'), r.get('at')] for r in q("select p, by, at from docs where at > 1797465600000 order by at desc limit 40")]
    log['abs307'] = R

if REQ.get('cnt306'):
    def getd6(p):
        t = ''.join(r['d'] for r in q("select d from chunks where id='d_" + p + "' order by i"))
        return json.loads(t) if t else {}
    L = getd6('school/students').get('list') or []
    att = lambda x: str(x.get('s') or '').startswith('السادس') and 'محاول' in (str(x.get('nt') or '') + ' ' + str(x.get('ss') or ''))
    xs = {}; sec = {}; secA = {}
    for x in L:
        if x.get('x'): xs[str(x.get('x'))] = xs.get(str(x.get('x')), 0) + 1; continue
        k = str(x.get('s') or '')
        if att(x): secA[k] = secA.get(k, 0) + 1
        else: sec[k] = sec.get(k, 0) + 1
    log['cnt306'] = {'all': len(L), 'x': xs, 'sta': sum(sec.values()), 'att': sum(secA.values()), 'sec': sec, 'secAtt': secA}

if REQ.get('misschk'):
    def getd(p):
        t = ''.join(r['d'] for r in q("select d from chunks where id='d_" + p + "' order by i"))
        return json.loads(t) if t else {}
    L = getd('school/students').get('list') or []
    I = {}
    for g in ('g4', 'g5', 'g6'):
        try: I.update(json.loads(getd('stuinfo/' + g).get('json') or '{}'))
        except Exception: pass
    out = []; cur = 0
    for x in L:
        if x.get('ss') == 'مفصول' or x.get('x') == 'out': continue
        cur += 1
        i = I.get(x.get('id')) or {}; X = i.get('x') or {}
        _tr = str.maketrans('٠١٢٣٤٥٦٧٨٩', '0123456789'); nid = str(X.get('nid') or i.get('nid') or '').translate(_tr); mom = (' '.join(v for v in [X.get('m1'), X.get('m2'), X.get('m3')] if v) if X.get('m1') else i.get('m')) or ''
        dob = str(X.get('dob') or i.get('dob') or ''); ad = bool(X.get('mahalla') or X.get('zuqaq') or X.get('dar') or str(i.get('ad') or '').strip())
        ph = str(x.get('p') or X.get('gphone') or '').translate(_tr)
        m = []
        if not re.match(r'^20\d{10}$', nid): m.append('البطاقة')
        if len(mom.split()) < 2: m.append('اسم الأم')
        if not re.search(r'(19|20)\d\d', dob): m.append('التولد')
        if not ad: m.append('العنوان')
        if not re.match(r'^07\d{9}$', ph): m.append('الهاتف')
        if not x.get('pg'): m.append('القيد')
        if m: out.append([x.get('n'), x.get('s'), x.get('pg') or '', '، '.join(m)])
    log['misschk'] = {'cur': len(L), 'current': cur, 'n': len(out), 'rows': out}

# v231: تبليغ هام لكل حساب بوابة (طالب/مدرس/موظف) معلوماته ناقصة — {"nag231":{"tag":"..","dry":true}}
if REQ.get('nag231'):
    cfg = REQ['nag231']; tag = re.sub(r'[^0-9a-z]', '', str(cfg.get('tag') or 'a'))[:10] or 'a'
    def getd3(p):
        t = ''.join(r['d'] for r in q("select d from chunks where id='d_" + p + "' order by i"))
        return json.loads(t) if t else {}
    L = getd3('school/students').get('list') or []
    cur = set(str(x.get('id')) for x in L if not (x.get('ss') == 'مفصول' or x.get('x') == 'out'))
    allS = set(str(x.get('id')) for x in L)
    acc = [a for a in q("select kind,key,phone from acc where kind in ('s','t')") if not str(a['key']).startswith('tst-')]
    st = {'acc_s': sum(1 for a in acc if a['kind'] == 's'), 'acc_t': sum(1 for a in acc if a['kind'] == 't'),
          's_cur': sum(1 for a in acc if a['kind'] == 's' and str(a['key']) in cur), 's_out': sum(1 for a in acc if a['kind'] == 's' and str(a['key']) in allS and str(a['key']) not in cur),
          's_unknown': sum(1 for a in acc if a['kind'] == 's' and str(a['key']) not in allS)}
    acc = [a for a in acc if a['kind'] == 't' or str(a['key']) in cur]
    prof = {r['kind'] + '|' + r['key']: r for r in q("select kind,key,json,(length(photo)>0 and photo<>'') ph from prof")}
    json.dump({'acc': acc, 'prof': prof}, open('/tmp/nag_in.json', 'w'), ensure_ascii=False)
    rr = subprocess.run(['node', 'ops/nag231.mjs', '/tmp/nag_in.json', '/tmp/nag_out.json'], capture_output=True, text=True)
    if rr.returncode: log['nag231'] = {'err': rr.stderr[-400:]}
    else:
        R = json.load(open('/tmp/nag_out.json'))
        st['miss_s'] = sum(1 for x in R if x['kind'] == 's'); st['miss_t'] = sum(1 for x in R if x['kind'] == 't')
        cnt = {}
        for x in R:
            for m in x['M']: cnt[m] = cnt.get(m, 0) + 1
        st['top'] = sorted(cnt.items(), key=lambda kv: -kv[1])[:25]
        if not cfg.get('dry'):
            esc = lambda v: str(v).replace("'", "''")
            at = time.strftime('%Y-%m-%dT%H:%M:%S.000Z', time.gmtime())
            title = 'تبليغ هام وضروري جداً: إكمال معلوماتك في البوابة'
            rows = []
            for x in R:
                who = 'عزيزي الطالب' if x['kind'] == 's' else 'حضرة المدرس / الموظف المحترم'
                items = '\n'.join('• ' + m for m in x['M'][:15]) + ('\n• وحقول أخرى' if len(x['M']) > 15 else '')
                body = (who + '،\nمعلوماتك في بوابة إعدادية سيناء للبنين غير مكتملة حتى الآن. يُرجى الدخول إلى البوابة فوراً والضغط على «إكمال معلوماتي» واستكمال ما يأتي:\n'
                        + items + '\n\nإكمال المعلومات إلزامي وضروري جداً، ويُرجى إنجازه في أقرب وقت ممكن.\nإدارة المدرسة')
                rows.append("('ng%s%s%s','one','%s','إدارة المدرسة','%s','%s','%s','adm','')" % (tag, x['kind'], esc(x['key'])[:40], esc(x['kind'] + ':' + x['key']), esc(title), esc(body), at))
            for i in range(0, len(rows), 15):
                q("insert or ignore into notes(id,scope,target,frm,title,body,date,cat,files) values " + ','.join(rows[i:i+15]))
            keys = ["'" + esc(x['kind'] + '|' + x['key']) + "'" for x in R]
            for i in range(0, len(keys), 60):
                q("insert into pushq(sid,at) select id,'%s' from psub where kind||'|'||key in (%s)" % (at, ','.join(keys[i:i+60])))
            chk = q("select count(*) n from notes where id like 'ng%s%%'" % tag)
            pq = q("select count(*) n from pushq")
            st['sent'] = {'rows': len(rows), 'in_db': chk[0]['n'] if chk else None, 'pushq': pq[0]['n'] if pq else None}
        log['nag231'] = st

if REQ.get('qinfo'):
    NS = set(str(x) for x in REQ['qinfo'])
    def getd2(p):
        t = ''.join(r['d'] for r in q("select d from chunks where id='d_" + p + "' order by i"))
        return json.loads(t) if t else {}
    mask = lambda v: re.sub(r'\d{10,}', '#', json.dumps(v, ensure_ascii=False))
    qs = [m['p'] for m in q("select p from docs where p like 'qaid/%' and h<>'DEL'")]
    hits = []; sample = None
    for p in qs:
        d = getd2(p); L = d.get('list') or []
        if sample is None and L: sample = {'p': p, 'keys': sorted(set(k for x in L[:20] for k in x)), 'top': [k for k in d if k != 'list']}
        for x in L:
            vals = set(str(v) for v in x.values() if isinstance(v, (str, int)))
            if vals & NS: hits.append(p + ' ' + mask(x)[:400])
    st = [mask(x)[:300] for x in (getd2('school/students').get('list') or []) if str(x.get('pg')) in NS]
    log['qinfo'] = {'qdocs': len(qs), 'sample': sample, 'hits': hits, 'st': st}

def patch221(m):
    """v221g: تعديل حقول معيّنة بملفات موجودة (stuinfo + صور القيد) — يقرا النسخة الحالية ويرسلها put205 بـ h0 حتى ما يكتب فوق تعديل أحدث"""
    def cur(p):
        e = q("select h from docs where p='" + p.replace("'", "''") + "'")
        t = ''.join(r['d'] for r in q("select d from chunks where id='d_" + p.replace("'", "''") + "' order by i"))
        return (json.loads(t) if t else None), (e[0]['h'] if e else None)
    out = {}; L = (cur('school/students')[0] or {}).get('list') or []
    byname = lambda nm: [x for x in L if x.get('n', '').startswith(nm)]
    G = {}
    for nm, ch in (m.get('info') or {}).items():
        hit = byname(nm)
        if len(hit) != 1: log.setdefault('patch_skip', []).append(nm + ':' + str(len(hit))); continue
        sid = hit[0]['id']
        for g in ('g4', 'g5', 'g6'):
            if g not in G: d, h = cur('stuinfo/' + g); G[g] = [d or {}, h, json.loads((d or {}).get('json') or '{}'), 0]
            if sid in G[g][2] or g == {'الرابع': 'g4', 'الخامس': 'g5', 'السادس': 'g6'}.get(hit[0].get('s', '').split(' ')[0]):
                i = G[g][2].setdefault(sid, {})
                for k, v in ch.items():
                    if k == 'x':
                        if 'x' in i: i['x'].update(v)
                    else: i[k] = v
                G[g][3] = 1; log.setdefault('patch_ok', []).append(nm); break
    # infoid: نفس info بس بمعرّف الطالب (أدق من بداية الاسم)
    byid = {x['id']: x for x in L}
    for sid, ch in (m.get('infoid') or {}).items():
        st_ = byid.get(sid)
        if not st_: log.setdefault('patch_skip', []).append('id:' + sid); continue
        for g in ('g4', 'g5', 'g6'):
            if g not in G: d, h = cur('stuinfo/' + g); G[g] = [d or {}, h, json.loads((d or {}).get('json') or '{}'), 0]
            if sid in G[g][2] or g == {'الرابع': 'g4', 'الخامس': 'g5', 'السادس': 'g6'}.get(st_.get('s', '').split(' ')[0]):
                i = G[g][2].setdefault(sid, {})
                for k, v in ch.items():
                    if k == 'x':
                        if 'x' in i: i['x'].update(v)
                    else: i[k] = v
                G[g][3] = 1; log.setdefault('patch_ok', []).append(sid); break
    for g, (d, h, J, ch) in G.items():
        if ch: d = dict(d); d['json'] = json.dumps(J, ensure_ascii=False); out['stuinfo/' + g] = {'d': json.dumps(d, ensure_ascii=False), 'h0': h}
    if m.get('names'):
        d, h = cur('school/students'); nn = 0
        for x in (d or {}).get('list') or []:
            if x.get('id') in m['names']: x['n'] = m['names'][x['id']]; nn += 1
        if nn: out['school/students'] = {'d': json.dumps(d, ensure_ascii=False), 'h0': h}; log['patch_names'] = nn
    if m.get('imgs'):
        QC = {}
        for p in [r['p'] for r in q("select p from docs where p like 'qaid/%' and h<>'DEL'")]:
            d, h = cur(p); QC[p] = [d or {}, h, 0]
        for pg, durl in m['imgs'].items():
            iid = 'q221' + base64.b32encode(os.urandom(8)).decode().lower().rstrip('=')[:12]
            n = 0
            for p, v in QC.items():
                for x in (v[0].get('list') or []):
                    if str(x.get('pg')) == str(pg): x['im'] = iid; v[2] = 1; n += 1
            if n: out['qaidimg/' + iid] = {'d': json.dumps({'d': durl, 'at': time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime())})}; log.setdefault('patch_img', []).append(str(pg) + ':' + str(n))
            else: log.setdefault('patch_img_skip', []).append(str(pg))
        for p, (d, h, ch) in QC.items():
            if ch: out[p] = {'d': json.dumps(d, ensure_ascii=False), 'h0': h}
    return {'step': 'put205', 'docs': out} if out else None


def restore205(m):
    """يرجّع آخر نسخة احتياطية (_bk205/<p>/<ts>) لملفات معيّنة إذا انحفظت بعد since — لإلغاء كتابة غلط."""
    out = {}
    for p in m.get('paths') or []:
        bk = q("select p from docs where p like '_bk205/" + p.replace("'", "''") + "/%' and h<>'DEL'")
        ts = sorted([(int(r['p'].rsplit('/', 1)[1]), r['p']) for r in bk if r['p'].rsplit('/', 1)[1].isdigit()])
        ts = [t for t in ts if t[0] >= int(m.get('since', 0))]
        if not ts: log.setdefault('restore_skip', []).append(p); continue
        src = ts[-1][1]
        t = ''.join(r['d'] for r in q("select d from chunks where id='d_" + src.replace("'", "''") + "' order by i"))
        e = q("select h from docs where p='" + p.replace("'", "''") + "'")
        if t: out[p] = {'d': t, 'h0': e[0]['h'] if e else None}; log.setdefault('restore', []).append(src)
    return {'step': 'put205', 'docs': out} if out else None


files = [] if REQ.get('noapply') else sorted(glob.glob('ops/in/*.json'))
# v243: {"fset243":{"staff/st040":{"edu":"ابتدائية"}}} — تعديل حقول معيّنة بملف موجود (يقرا النسخة الحالية، put205 بـ h0 حتى ما يكتب فوق تعديل أحدث)
FSET = []
if REQ.get('fset243'):
    out = {}; lg = []
    for p_, flds in REQ['fset243'].items():
        e_ = q("select h from docs where p='" + p_.replace("'", "''") + "'")
        t_ = ''.join(r['d'] for r in q("select d from chunks where id='d_" + p_.replace("'", "''") + "' order by i"))
        if not t_ or not e_: lg.append({p_: 'missing'}); continue
        d_ = json.loads(t_); J_ = json.loads(d_['json']) if isinstance(d_.get('json'), str) else d_
        old_ = {k_: J_.get(k_) for k_ in flds}; J_.update(flds)
        if isinstance(d_.get('json'), str): d_ = dict(d_); d_['json'] = json.dumps(J_, ensure_ascii=False)
        else: d_ = J_
        out[p_] = {'d': json.dumps(d_, ensure_ascii=False), 'h0': e_[0]['h']}; lg.append({p_: {'old': old_, 'new': flds}})
    log['fset243'] = lg
    if out: FSET.append({'step': 'put205', 'docs': out})
# v243b: {"qset243":{"<معرّف سجل القيد i>":{"y":"2027-2026"}}} — تعديل حقول سجل بالقيد العام (يدوّر عليه بكل قطع qaid)
if REQ.get('qset243'):
    want = dict(REQ['qset243']); out = {}; lg = []
    for r0 in q("select p,h from docs where p like 'qaid/c%' and h<>'DEL'"):
        p_ = r0['p']; t_ = ''.join(r['d'] for r in q("select d from chunks where id='d_" + p_.replace("'", "''") + "' order by i"))
        if not t_: continue
        d_ = json.loads(t_); ch = 0
        for it in (d_.get('list') or []):
            if it.get('i') in want:
                lg.append({'i': it.get('i'), 'pg': it.get('pg'), 'old': {k_: it.get(k_) for k_ in want[it['i']]}, 'new': want[it['i']]}); it.update(want[it['i']]); ch = 1
        if ch: out[p_] = {'d': json.dumps(d_, ensure_ascii=False), 'h0': r0['h']}
    log['qset243'] = lg
    if out: FSET.append({'step': 'put205', 'docs': out})
# v292: {"stset292":{"<معرّف الطالب>":{"en":"…"}}} — تعديل حقول طالب بـ school/students (يقرا الحالي، put205 بـ h0)
if REQ.get('stset292'):
    want = dict(REQ['stset292']); lg = []
    e_ = q("select h from docs where p='school/students'")
    t_ = ''.join(r['d'] for r in q("select d from chunks where id='d_school/students' order by i"))
    d_ = json.loads(t_)
    for it in (d_.get('list') or []):
        if it.get('id') in want:
            lg.append({'id': it['id'], 'old': {k_: it.get(k_) for k_ in want[it['id']]}, 'new': want[it['id']]}); it.update(want[it['id']]); [it.pop(k_, None) for k_, v_ in want[it['id']].items() if v_ is None]
    log['stset292'] = {'ok': lg, 'missing': [k for k in want if k not in [x['id'] for x in lg]]}
    if lg: FSET.append({'step': 'put205', 'docs': {'school/students': {'d': json.dumps(d_, ensure_ascii=False), 'h0': e_[0]['h']}}})
# v309b: {"grad309":{"go":0|1,"yr":"…"}} — الناجحون بالدور الثالث 2025-2026 (من brdx/b309…) ← خريجون إذا موجودين بقائمة الطلاب
# المطابقة: الرقم الامتحاني (s.en) ثم الاسم الكامل المطبّع؛ بدون أسماء بالسجل (معرّفات فقط)
if REQ.get('grad309'):
    import re as _re
    cfg = REQ['grad309'] if isinstance(REQ['grad309'], dict) else {}
    NZ9 = lambda t: _re.sub(r'(^| )(عبد|ابو) ', r'\1\2', ' '.join(str(t or '').translate(str.maketrans('أإآةىؤئ', 'اااهيوي')).replace('ـ', '').split()))
    PASS = []
    for bid in ('b309swpb5a5ki2g', 'b3095ibg5afqoq7', 'b309t77hrpc6372'):
        t_ = ''.join(r['d'] for r in q("select d from chunks where id='d_brdx/" + bid + "' order by i"))
        for r_ in (json.loads(t_).get('rows') or []) if t_ else []:
            if r_[4] == 'ناجح': PASS.append(r_)
    e_ = q("select h from docs where p='school/students'")
    d_ = json.loads(''.join(r['d'] for r in q("select d from chunks where id='d_school/students' order by i")))
    L_ = d_.get('list') or []
    yrs = {}
    for it in L_:
        if it.get('x') == 'grad': y_ = (it.get('xo') or {}).get('yr', ''); yrs[y_] = yrs.get(y_, 0) + 1
    res = []; hit = []
    for r_ in PASS:
        en, nm = str(r_[1]), NZ9(r_[2])
        m = [it for it in L_ if str(it.get('en') or '') == en]; how = 'en'
        if not m: m = [it for it in L_ if NZ9(it.get('n')) == nm]; how = 'name'
        if not m: m = [it for it in L_ if ' '.join(NZ9(it.get('n')).split()[:4]) == ' '.join(nm.split()[:4])]; how = 'name4'
        res.append({'en4': en[-4:], 'how': how if m else 'none', 'm': [{'id': it.get('id'), 's': it.get('s'), 'x': it.get('x'), 'ss': it.get('ss'), 'nt': it.get('nt'), 'en': str(it.get('en') or '')[-4:]} for it in m]})
        if len(m) == 1 and not m[0].get('x'): hit.append(m[0])
    log['grad309'] = {'pass': len(PASS), 'grad_yrs': yrs, 'res': res, 'will': len(hit)}
    if cfg.get('go') and hit:
        import datetime as _dt
        for it in hit: it['x'] = 'grad'; it['xo'] = {'yr': cfg.get('yr') or '2025\u200f - \u200f2026', 'date': _dt.date.today().isoformat(), 'sec': it.get('s'), 'r': 'الدور الثالث'}
        FSET.append({'step': 'put205', 'docs': {'school/students': {'d': json.dumps(d_, ensure_ascii=False), 'h0': e_[0]['h']}}})
# v307c: {"abm307":{"dry":1}} — إرجاع مجاميع غياب الطلاب من تبليغات الإنذار (wn…) إلى forms/abm306 بشهر 2026-12
# (التعديل اليدوي لكانون الأول = المجموع − الغياب التلقائي للأشهر السابقة)؛ الطالب اللي عنده تعديل يدوي محفوظ ما ينلمس
if REQ.get('abm307'):
    import re as _re, datetime as _dt
    cfg = REQ['abm307'] if isinstance(REQ['abm307'], dict) else {}
    AR = str.maketrans('٠١٢٣٤٥٦٧٨٩', '0123456789')
    N = {}
    for r in q("select id, target, body from notes where id like 'wn2026%'"):
        t = str(r.get('target') or '')
        if not t.startswith('s:'): continue
        m = _re.search(r'غيابك[^\d٠-٩]*([\d٠-٩]+)', r.get('body') or '')
        if not m: continue
        n = int(m.group(1).translate(AR)); sid = t[2:]
        N[sid] = max(N.get(sid, 0), n)
    def gd(p):
        t = ''.join(r['d'] for r in q("select d from chunks where id='d_" + p.replace("'", "''") + "' order by i"))
        try: return json.loads(t) if t else None
        except Exception: return None
    cur = {x.get('id') for x in ((gd('school/students') or {}).get('list') or []) if not x.get('x')}
    AUTO = {}
    for r in q("select p from docs where p >= 'attendance/2026-09-01' and p < 'attendance/2026-12-01' and h <> 'DEL'"):
        d = r['p'][11:]
        try: wd = _dt.date.fromisoformat(d).weekday()
        except Exception: continue
        if wd in (4, 5): continue
        o = gd(r['p']) or {}
        if isinstance(o.get('json'), str):
            try: o = json.loads(o['json'])
            except Exception: o = {}
        for sid, v in ((o.get('m') or {}) if isinstance(o, dict) else {}).items():
            if v == 'غ': AUTO[sid] = AUTO.get(sid, 0) + 1
    e_ = q("select h from docs where p='forms/abm306' and h<>'DEL'")
    F = gd('forms/abm306') if e_ else None
    wrap = isinstance((F or {}).get('json'), str)
    J = json.loads(F['json']) if wrap else (F or {})
    V = dict(J.get('v') or {})
    done = skipEd = skipOut = 0; neg = 0
    for sid, n in N.items():
        if sid not in cur: skipOut += 1; continue
        if V.get(sid): skipEd += 1; continue
        g = n - AUTO.get(sid, 0)
        if g < 0: g = 0; neg += 1
        V[sid] = {'2026-12': {'g': g}}; done += 1
    log['abm307'] = {'notes': len(N), 'restored': done, 'skipEdited': skipEd, 'skipNotCurrent': skipOut, 'neg': neg, 'existed': bool(e_), 'wrap': wrap}
    if done and not cfg.get('dry'):
        J = dict(J); J['v'] = V; J['at'] = _dt.datetime.utcnow().strftime('%Y-%m-%dT%H:%M:%S.000Z')
        d_ = {'json': json.dumps(J, ensure_ascii=False)} if wrap else J
        FSET.append({'step': 'put205', 'docs': {'forms/abm306': {'d': json.dumps(d_, ensure_ascii=False), 'h0': e_[0]['h'] if e_ else None}}})
if REQ.get('only'): files = [f for f in files if os.path.basename(f) in REQ['only']]
if files or FSET:
    kv = {r['k']: r['v'] for r in q("select k,v from kv where k in ('PK','SECRET')")}
    pk = json.loads(kv['PK']); sec = kv['SECRET']; j = pk['prv']
    prv = rsa.RSAPrivateNumbers(int_(j['p']), int_(j['q']), int_(j['d']), int_(j['dp']), int_(j['dq']), int_(j['qi']), rsa.RSAPublicNumbers(int_(j['e']), int_(j['n']))).private_key()
    pubS = prv.public_key()
    res = []
    for f in files + FSET:
        if isinstance(f, dict): m = f; f = 'fset243'
        else:
            bx = json.load(open(f))
            k = prv.decrypt(base64.b64decode(bx['ek']), oaep)
            m = json.loads(AESGCM(k).decrypt(base64.b64decode(bx['iv']), base64.b64decode(bx['ct']), None))
        if m.get('step') == 'restore205':
            m = restore205(m)
            if not m: res.append({'f': os.path.basename(f), 'r': {'err': 'restore-empty'}}); continue
        if m.get('step') == 'fset284':
            # v284: مثل fset243 بس داخل صندوق مشفّر (القيم ما تنكتب بالمستودع ولا بالسجل) — يقرا النسخة الحالية ويعدّل الحقول بس، put205 بـ h0
            out_ = {}; miss_ = []
            for p_, flds in (m.get('set') or {}).items():
                e_ = q("select h from docs where p='" + p_.replace("'", "''") + "'")
                t_ = ''.join(r['d'] for r in q("select d from chunks where id='d_" + p_.replace("'", "''") + "' order by i"))
                if not t_ or not e_: miss_.append(p_); continue
                d_ = json.loads(t_); J_ = json.loads(d_['json']) if isinstance(d_.get('json'), str) else d_
                J_.update(flds)
                if isinstance(d_.get('json'), str): d_ = dict(d_); d_['json'] = json.dumps(J_, ensure_ascii=False)
                else: d_ = J_
                out_[p_] = {'d': json.dumps(d_, ensure_ascii=False), 'h0': e_[0]['h']}
            log.setdefault('fset284', []).append({'n': len(out_), 'missing': miss_})
            if not out_: res.append({'f': os.path.basename(f), 'r': {'err': 'fset-empty'}}); continue
            m = {'step': 'put205', 'docs': out_}
        if m.get('step') == 'prof310':
            # v310: حقول بملفات البوابة داخل صندوق مشفّر [[kind,key,field,value],…] — القيم ما تنكتب بالمستودع ولا بالسجل
            n_ = 0; now_ = time.strftime('%Y-%m-%dT%H:%M:%S.000Z', time.gmtime()); es_ = lambda v: str(v).replace("'", "''")
            for kd_, ky_, f_, v_ in m.get('set') or []:
                if kd_ in ('s', 't') and re.fullmatch(r'[a-z0-9]+', ky_) and re.fullmatch(r'[A-Za-z0-9]+', f_):
                    q(f"update prof set json=json_set(json,'$.{f_}','{es_(v_)}'), updated='{now_}' where kind='{kd_}' and key='{ky_}' and json_valid(json)"); n_ += 1
            res.append({'f': os.path.basename(f), 'r': {'ok': 1, 'n': n_}}); continue
        if m.get('step') == 'patch221':
            m = patch221(m)
            if not m: res.append({'f': os.path.basename(f), 'r': {'err': 'patch-empty'}}); continue
        m['secret'] = sec; m['until'] = time.strftime('%Y-%m-%dT%H:%M:%SZ', time.gmtime(time.time() + 3600))
        k2 = AESGCM.generate_key(256); iv2 = os.urandom(12)
        body = {'a': 'migrate', 'step': m.get('step', 'put205'), 'ek': base64.b64encode(pubS.encrypt(k2, oaep)).decode(), 'iv': base64.b64encode(iv2).decode(), 'ct': base64.b64encode(AESGCM(k2).encrypt(iv2, json.dumps(m).encode(), None)).decode()}
        r = None
        for t in range(3):
            try:
                req = urllib.request.Request(URL, data=json.dumps(body).encode(), headers={'Content-Type': 'text/plain;charset=utf-8', 'User-Agent': 'sinai-ops'})
                with urllib.request.urlopen(req, timeout=300) as rr: r = json.loads(rr.read().decode()); break
            except Exception as e: r = {'err': str(e)[:200]}; time.sleep(5)
        res.append({'f': os.path.basename(f), 'r': {k_: v for k_, v in (r or {}).items() if k_ in ('ok', 'err', 'log', 'step', 'msg')}})
    log['apply'] = res
# v272: صور صفحات القيد من بوابة الأرشفة (sinai_arch + قواعد الملفات) مشفّرة بـ ops/me.pub بملف dump.json — {"arimg272":{"pgs":["13481",…]}}
if REQ.get('arimg272'):
    try:
        T = os.environ['CLOUDFLARE_API_TOKEN']; A = os.environ['CLOUDFLARE_ACCOUNT_ID']
        d = json.load(urllib.request.urlopen(urllib.request.Request('https://api.cloudflare.com/client/v4/accounts/%s/d1/database?per_page=50' % A, headers={'Authorization': 'Bearer ' + T}), timeout=60))
        DBM = {x['name']: x['uuid'] for x in d['result']}
        def hq(db, sql, params):
            rq = urllib.request.Request('https://api.cloudflare.com/client/v4/accounts/%s/d1/database/%s/query' % (A, DBM[db]), data=json.dumps({'sql': sql, 'params': params}).encode(), headers={'Authorization': 'Bearer ' + T, 'Content-Type': 'application/json'})
            for t in range(4):
                try:
                    j = json.load(urllib.request.urlopen(rq, timeout=120))
                    if j.get('success'): return j['result'][0]['results']
                except Exception as e: last = e
                time.sleep(3)
            return None
        FD = ['sinai_files', 'sinai_files2', 'sinai_files3', 'sinai_files4', 'sinai_files5', 'sinai_files6']
        FD = [x for x in FD if x in DBM]
        out = {}; st = {}
        for pg in REQ['arimg272'].get('pgs', []):
            r = hq('sinai_arch', "select p.v, v.st, v.mime from arpg p join arvr v on v.id=p.v where p.bk='q' and p.pg=?", [str(pg)])
            if not r: st[pg] = 'none'; continue
            s_ = str(r[0]['st']); m = re.match(r'^d1:(\d+)$', s_)
            if not m: st[pg] = 'st:' + s_[:10]; continue
            rows = hq(FD[int(m.group(1))], "select hex(d) h from arb where id=? order by i", ['v/' + r[0]['v']])
            if not rows: st[pg] = 'noblob'; continue
            out[pg] = {'mime': r[0]['mime'], 'b64': base64.b64encode(bytes.fromhex(''.join(x['h'] for x in rows))).decode()}; st[pg] = len(out[pg]['b64'])
        raw = gzip.compress(json.dumps(out).encode())
        pub = serialization.load_pem_public_key(open('ops/me.pub', 'rb').read())
        k = AESGCM.generate_key(256); iv = os.urandom(12)
        os.makedirs(OUT, exist_ok=True); json.dump({'ek': base64.b64encode(pub.encrypt(k, oaep)).decode(), 'iv': base64.b64encode(iv).decode(), 'ct': base64.b64encode(AESGCM(k).encrypt(iv, raw, None)).decode()}, open(os.path.join(OUT, 'dump.json'), 'w'))
        log['arimg272'] = st
    except Exception as e:
        log['arimg272'] = 'ERR ' + repr(e)[:300]
# v285b: كل نسخ صفحة قيد (الفهرس + الصور) مشفّرة بـ ops/me.pub — {"arv285":{"pgs":["6626"]}}
if REQ.get('arv285'):
    try:
        T = os.environ['CLOUDFLARE_API_TOKEN']; A = os.environ['CLOUDFLARE_ACCOUNT_ID']
        d = json.load(urllib.request.urlopen(urllib.request.Request('https://api.cloudflare.com/client/v4/accounts/%s/d1/database?per_page=50' % A, headers={'Authorization': 'Bearer ' + T}), timeout=60))
        DBM = {x['name']: x['uuid'] for x in d['result']}
        def hq(db, sql, params):
            rq = urllib.request.Request('https://api.cloudflare.com/client/v4/accounts/%s/d1/database/%s/query' % (A, DBM[db]), data=json.dumps({'sql': sql, 'params': params}).encode(), headers={'Authorization': 'Bearer ' + T, 'Content-Type': 'application/json'})
            for t in range(4):
                try:
                    j = json.load(urllib.request.urlopen(rq, timeout=120))
                    if j.get('success'): return j['result'][0]['results']
                except Exception as e: pass
                time.sleep(3)
            return None
        FD = [x for x in ['sinai_files', 'sinai_files2', 'sinai_files3', 'sinai_files4', 'sinai_files5', 'sinai_files6'] if x in DBM]
        out = {}; meta = {}
        for pg in REQ['arv285'].get('pgs', []):
            cur = hq('sinai_arch', "select * from arpg where pg=?", [str(pg)]) or []
            vs = hq('sinai_arch', "select id,bk,pg,at,sz,w,h,nt,st,mime from arvr where pg=? order by at", [str(pg)]) or []
            lg = hq('sinai_arch', "select at,op,bk,pg,substr(x,1,200) x from arlog where pg=? order by seq", [str(pg)]) or []
            meta[pg] = {'cur': cur, 'vers': vs, 'log': lg}
            for v in vs:
                m = re.match(r'^d1:(\d+)$', str(v['st']))
                if not m: continue
                rows = hq(FD[int(m.group(1))], "select hex(d) h from arb where id=? order by i", ['v/' + v['id']])
                if rows: out[v['id']] = {'mime': v['mime'], 'b64': base64.b64encode(bytes.fromhex(''.join(x['h'] for x in rows))).decode()}
        raw = gzip.compress(json.dumps({'meta': meta, 'img': out}).encode())
        pub = serialization.load_pem_public_key(open('ops/me.pub', 'rb').read())
        k = AESGCM.generate_key(256); iv = os.urandom(12)
        os.makedirs(OUT, exist_ok=True); json.dump({'ek': base64.b64encode(pub.encrypt(k, oaep)).decode(), 'iv': base64.b64encode(iv).decode(), 'ct': base64.b64encode(AESGCM(k).encrypt(iv, raw, None)).decode()}, open(os.path.join(OUT, 'dump.json'), 'w'))
        log['arv285'] = {pg: {'cur': [(c.get('bk'), c.get('v'), c.get('nv')) for c in meta[pg]['cur']], 'n': len(meta[pg]['vers'])} for pg in meta}
    except Exception as e:
        log['arv285'] = 'ERR ' + repr(e)[:300]
# v238: فحص التخزين لبوابة الأرشفة — R2 مفعّل؟ أحجام قواعد D1، وعدد ملفات الأرشيف حسب القسم (بدون أسماء)
if REQ.get('r2chk'):
    def _w(*a):
        r = subprocess.run(['npx', '-y', 'wrangler@3'] + list(a), cwd='cf', capture_output=True, text=True)
        return (r.returncode, (r.stdout + r.stderr)[-600:])
    log['r2_list'] = _w('r2', 'bucket', 'list')
    if REQ.get('r2create'): log['r2_create'] = _w('r2', 'bucket', 'create', 'sinai-arch')
    try:
        T = os.environ['CLOUDFLARE_API_TOKEN']; A = os.environ['CLOUDFLARE_ACCOUNT_ID']
        d = json.load(urllib.request.urlopen(urllib.request.Request('https://api.cloudflare.com/client/v4/accounts/%s/d1/database?per_page=50' % A, headers={'Authorization': 'Bearer ' + T}), timeout=60))
        log['d1'] = [[x.get('name'), x.get('file_size')] for x in (d.get('result') or [])]
        d = json.load(urllib.request.urlopen(urllib.request.Request('https://api.cloudflare.com/client/v4/accounts/%s/r2/buckets' % A, headers={'Authorization': 'Bearer ' + T}), timeout=60))
        log['r2_api'] = {'ok': d.get('success'), 'err': str(d.get('errors'))[:300], 'n': len(((d.get('result') or {}).get('buckets')) or [])}
    except Exception as e:
        log['d1'] = 'ERR ' + repr(e)[:300]
    try:
        M = q("select p from docs where p like 'arch/%' and h<>'DEL'")
        cnt = {}; sz = {}
        ps = [m['p'] for m in M]
        for i in range(0, len(ps), 20):
            inn = ','.join("'d_" + p.replace("'", "''") + "'" for p in ps[i:i+20]); acc = {}
            for r in q(f"select id,i,d from chunks where id in ({inn}) order by id,i"): acc[r['id']] = acc.get(r['id'], '') + r['d']
            for v in acc.values():
                try: o = json.loads(v)
                except Exception: continue
                if isinstance(o, dict) and 'json' in o and isinstance(o['json'], str):
                    try: o = json.loads(o['json'])
                    except Exception: pass
                k = str(o.get('sec')) + ':' + str(o.get('src') or 'file') + ':' + str(o.get('type') or '')[:12]
                cnt[k] = cnt.get(k, 0) + 1; sz[k] = sz.get(k, 0) + int(o.get('size') or 0)
        log['arch'] = {'n': len(ps), 'by': cnt, 'bytes': sz}
    except Exception as e:
        log['arch'] = 'ERR ' + repr(e)[:300]
# v242: {"mvf241":1} نقل المرفقات القديمة f_cf… من القاعدة الأساسية لقواعد الملفات (نسخ ← تحقق حرف بحرف ← حذف الأصل). {"mvf241":{"dry":1}} يطلع القائمة بس.
# {"admop":[{"op":"setPhone","kind":"s","key":"…","phone":""}]} عمليات إدارة البوابة بالسر (مثل لوحة «حسابات وتبليغات البوابة»)
if REQ.get('admop'):
    try:
        sec = q("select v from kv where k='SECRET'")[0]['v']; R = []
        for b in REQ['admop']:
            rq = urllib.request.Request(URL, data=json.dumps(dict(b, a='admin', secret=sec)).encode(), headers={'Content-Type': 'text/plain;charset=utf-8', 'User-Agent': 'sinai-ops'})
            with urllib.request.urlopen(rq, timeout=60) as rr: R.append(json.loads(rr.read().decode()))
        log['admop'] = R
    except Exception as e:
        log['admop'] = 'ERR ' + repr(e)[:300]
if REQ.get('mvf241'):
    try:
        sys.path.insert(0, 'ops'); from mvf241 import move_all
        M = REQ['mvf241'] if isinstance(REQ['mvf241'], dict) else {}
        ids = [(r['id'], int(r['n']), int(r['b'])) for r in q("select id, count(*) n, sum(length(d)) b from chunks where id >= 'f_cf' and id < 'f_cg' group by id order by b")]
        log['mvf241_before'] = {'files': len(ids), 'mb': round(sum(x[2] for x in ids) * 0.75 / 1048576, 1)}
        if not M.get('dry') and ids:
            sec = q("select v from kv where k='SECRET'")[0]['v']
            def _call(b):
                b = dict(b, a='admin', secret=sec); last = None
                for t in range(4):
                    try:
                        rq = urllib.request.Request(URL, data=json.dumps(b).encode(), headers={'Content-Type': 'text/plain;charset=utf-8', 'User-Agent': 'sinai-ops'})
                        with urllib.request.urlopen(rq, timeout=120) as rr: return json.loads(rr.read().decode())
                    except Exception as e: last = e; time.sleep(3 + 3 * t)
                raise last
            log['mvf241'] = move_all(_call, ids, budget=int(M.get('budget') or 1400))
            left = q("select count(distinct id) n, coalesce(sum(length(d)),0) b from chunks where id >= 'f_cf' and id < 'f_cg'")
            log['mvf241_after'] = {'files': left[0]['n'] if left else None, 'mb': round(left[0]['b'] * 0.75 / 1048576, 1) if left else None}
    except Exception as e:
        log['mvf241_err'] = repr(e)[:300]
# v242: {"fget242":1} يفتح كل مرفق من الرابط الحي /f/<id> ويقارن الحجم بالمسجّل (بدون أسماء)
if REQ.get('fget242'):
    res = {'ok': 0, 'bad': []}
    for f in q("select id,s,m from files"):
        try:
            with urllib.request.urlopen(urllib.request.Request(URL.rstrip('/') + '/f/' + f['id'], headers={'User-Agent': 'sinai-ops'}), timeout=180) as rr: n = len(rr.read())
            if abs(n - int(f['s'] or 0)) <= 3: res['ok'] += 1
            else: res['bad'].append({'id': f['id'][:8], 'got': n, 'want': f['s']})
        except Exception as e: res['bad'].append({'id': f['id'][:8], 'err': repr(e)[:80]})
    log['fget242'] = res
    log['main_f_left'] = q("select count(distinct id) n from chunks where id >= 'f_cf' and id < 'f_cg'")
# v270: {"apns270":1} مفتاح إشعارات آبل الفورية — يفك ios/apns.enc.json بمفتاح الخادم الخاص ويكتبه بـ kv APNS، ثم يجرّب الإرسال (رمز وهمي ← المتوقع 400 BadDeviceToken = المفتاح سليم)
if REQ.get('apns270'):
    try:
        _r = q("select v from kv where k='PK'"); _k = json.loads(_r[0]['v'])
        if isinstance(_k, str): _k = json.loads(_k)
        _j = _k['prv']
        _prv = rsa.RSAPrivateNumbers(int_(_j['p']), int_(_j['q']), int_(_j['d']), int_(_j['dp']), int_(_j['dq']), int_(_j['qi']), rsa.RSAPublicNumbers(int_(_j['e']), int_(_j['n']))).private_key()
        _bx = json.load(open('ios/apns.enc.json'))
        _ak = _prv.decrypt(base64.b64decode(_bx['ek']), oaep)
        _m = json.loads(AESGCM(_ak).decrypt(base64.b64decode(_bx['iv']), base64.b64decode(_bx['ct']), None))
        _v = json.dumps({'kid': _m['kid'], 'team': _m['team'], 'topic': _m.get('topic', 'iq.sinai.school'), 'p8': _m['p8']}).replace("'", "''")
        q("insert into kv(k,v) values('APNS','%s') on conflict(k) do update set v=excluded.v" % _v)
        q("delete from kv where k in ('APNSJWT','APNSERR')")
        log['apns_kv'] = 'ok' if q("select length(v) n from kv where k='APNS'") else 'missing'
        sec = q("select v from kv where k='SECRET'")[0]['v']
        rq = urllib.request.Request(URL, data=json.dumps({'a': 'admin', 'op': 'apnsTest', 'secret': sec}).encode(), headers={'Content-Type': 'text/plain;charset=utf-8', 'User-Agent': 'sinai-ops'})
        log['apns_test'] = json.loads(urllib.request.urlopen(rq, timeout=60).read().decode())
        log['apns_subs'] = q("select kind,count(*) n from psub where sub like '%apns%' group by kind")
    except Exception as e:
        log['apns_err'] = repr(e)[:300]
# v278: {"hist278":1} نسخ سابقة من قائمة الطلاب (_bk205 و_imp202 والنسخ الاحتياطية bk) مشفّرة بـ ops/me.pub بملف dump.json — لمعرفة من انضاف بتاريخ معيّن
if REQ.get('hist278'):
    H = {'docs': {}, 'bk': [], 'bkd': {}}
    ps = q("select p,at from docs where (p like '_bk205/school/students/%' or p like '_imp202/school/students%') and h<>'DEL'")
    H['meta'] = ps
    for m in ps:
        H['docs'][m['p']] = ''.join(r['d'] for r in q("select d from chunks where id='d_" + m['p'].replace("'", "''") + "' order by i"))
    H['bk'] = q("select id,name,at,size from bk order by at")
    for b in H['bk']:
        H['bkd'][b['id']] = ''.join(r['d'] for r in q("select d from chunks where id='bk_" + b['id'].replace("'", "''") + "' order by i"))
    raw = gzip.compress(json.dumps(H, ensure_ascii=False).encode())
    pub = serialization.load_pem_public_key(open('ops/me.pub', 'rb').read())
    k = AESGCM.generate_key(256); iv = os.urandom(12)
    box = {'ek': base64.b64encode(pub.encrypt(k, oaep)).decode(), 'iv': base64.b64encode(iv).decode(), 'ct': base64.b64encode(AESGCM(k).encrypt(iv, raw, None)).decode()}
    os.makedirs(OUT, exist_ok=True); json.dump(box, open(os.path.join(OUT, 'dump.json'), 'w'))
    log['hist278'] = {'docs': len(H['docs']), 'bk': len(H['bk']), 'bytes': len(raw)}
# v289: {"kr289":1} الكراس الإحصائي: النسخة الحالية forms/kr239 + بياناتها (at/rev/ds) + آخر النسخ الاحتياطية bk إذا بيها forms/kr239 — مشفّر بـ me.pub
if REQ.get('kr289'):
    H = {}
    H['meta'] = q("select * from docs where p='forms/kr239'")
    H['cur'] = ''.join(r['d'] for r in q("select d from chunks where id='d_forms/kr239' order by i"))
    H['ds'] = q("select k,v from kv where k like 'ds_forms/kr239%'")
    H['bkp'] = {m['p']: ''.join(r['d'] for r in q("select d from chunks where id='d_" + m['p'].replace("'", "''") + "' order by i")) for m in q("select p from docs where p like '%kr239%' and p<>'forms/kr239'")}
    H['bk'] = q("select id,name,at,size from bk order by at desc limit 6")
    H['bkd'] = {}
    for b in H['bk']:
        d = ''.join(r['d'] for r in q("select d from chunks where id='bk_" + b['id'].replace("'", "''") + "' order by i"))
        i = d.find('kr239')
        H['bkd'][b['id']] = {'len': len(d), 'pos': i, 'raw': d if i >= 0 and len(d) < 30_000_000 else ''}
    raw = gzip.compress(json.dumps(H, ensure_ascii=False).encode())
    pub = serialization.load_pem_public_key(open('ops/me.pub', 'rb').read())
    k = AESGCM.generate_key(256); iv = os.urandom(12)
    os.makedirs(OUT, exist_ok=True); json.dump({'ek': base64.b64encode(pub.encrypt(k, oaep)).decode(), 'iv': base64.b64encode(iv).decode(), 'ct': base64.b64encode(AESGCM(k).encrypt(iv, raw, None)).decode()}, open(os.path.join(OUT, 'dump.json'), 'w'))
    log['kr289'] = {'meta': H['meta'], 'curlen': len(H['cur']), 'ds': H['ds'], 'bkp': list(H['bkp']), 'bk': [(b['id'], b['at'], b['size'], H['bkd'][b['id']]['pos']) for b in H['bk']]}
# v281e: {"latt281":"2026-11-26"} — غياب الدروس يوم الخميس انحفظ برقم حصة زائد واحد (خلل v258: مجموع الحصص بدل ٧ لكل يوم).
# يصحّح رقم الحصة ومعرّفات السجلات وتبليغات الطلاب لذلك اليوم فقط، بالترتيب من الأصغر حتى ما يتعارض.
if REQ.get('latt281'):
    d = REQ['latt281']; dd = d.replace('-', ''); AR = '٠١٢٣٤٥٦٧٨٩'; ar = lambda n: ''.join(AR[int(c)] for c in str(n))
    assert re.fullmatch(r'\d{4}-\d{2}-\d{2}', d)
    before = q(f"select per,count(*) n from latt where date='{d}' group by per order by per")
    log['latt281_before'] = before
    if before and min(r['per'] for r in before) >= 2:
        for p in range(2, 10):
            q(f"update latt set per={p-1}, id=date||'|{p-1}|'||sec||'|'||skey where date='{d}' and per={p}")
            q(f"update notes set id='la{dd}p{p-1}'||substr(id,{len('la'+dd+'p'+str(p))+1}), body=replace(body,'(الحصة {ar(p)})','(الحصة {ar(p-1)})') where id like 'la{dd}p{p}%'")
        q("insert into kv(k,v) values('NOTESV','%d') on conflict(k) do update set v=excluded.v" % int(time.time()*1000))
        log['latt281_after'] = q(f"select per,count(*) n from latt where date='{d}' group by per order by per")
    else:
        log['latt281_skip'] = 'per1 exists or no rows'
print(json.dumps(log, ensure_ascii=False)[:3000])
# v284: {"att284":1} مرفقات التبليغات الأخيرة (آخر ٣ أيام) — نوع الملف وحجمه ونتيجة فتحه من الرابط الحي (بدون أسماء)
if REQ.get('att284'):
    res = []
    try:
        for n in q("select seq,id,scope,target,frm,cat,date,files from notes where files is not null and files<>'' and files<>'[]' order by seq desc limit 25"):
            try: fl = json.loads(n['files'] or '[]')
            except Exception: fl = n['files']
            one = {'seq': n['seq'], 'scope': n['scope'], 'tgt': (n['target'] or '')[:12], 'cat': n['cat'], 'date': n['date'], 'yas': 'ياسمين' in (n['frm'] or ''), 'files': []}
            for f in (fl if isinstance(fl, list) else []):
                fid = f.get('id') if isinstance(f, dict) else str(f)
                meta = q("select m,s,n from files where id='%s'" % str(fid).replace("'", "''")) if fid else []
                ent = {'keys': sorted(f.keys()) if isinstance(f, dict) else 'str', 'id': str(fid)[:10], 'u': (f.get('u') or f.get('url') or '')[:60] if isinstance(f, dict) else '',
                       'm': meta[0]['m'] if meta else None, 's': meta[0]['s'] if meta else None, 'ext': (meta[0]['n'] or '').rsplit('.', 1)[-1][:6] if meta else None}
                if fid:
                    try:
                        with urllib.request.urlopen(urllib.request.Request(URL.rstrip('/') + '/f/' + fid, headers={'User-Agent': 'Mozilla/5.0 (Linux; Android 13) SinaiSchoolApp/2'}), timeout=120) as rr:
                            b = rr.read(); ent['get'] = [rr.status, rr.headers.get('content-type'), rr.headers.get('content-disposition', '')[:40], len(b)]
                    except Exception as e: ent['get'] = repr(e)[:120]
                one['files'].append(ent)
            res.append(one)
    except Exception as e: res.append('ERR ' + repr(e)[:200])
    log['att284'] = res
# v309: {"brd309":1} بيانات البوردات (بدون أسماء): كل brdx (العام/الفرع/الدور/الأعمدة/عدد الصفوف/شكل الصف) وملفات الأرشيف sec=brd — استعلامان بس
if REQ.get('brd309'):
    def grp9(pref):
        live = {r['p'] for r in q("select p from docs where p like '" + pref + "%' and h<>'DEL'")}
        D9 = {}
        for r in q("select id,i,d from chunks where id like 'd_" + pref + "%' order by id,i"): D9[r['id'][2:]] = D9.get(r['id'][2:], '') + r['d']
        out = {}
        for k, t in D9.items():
            if k not in live: continue
            try: out[k] = json.loads(t)
            except Exception: out[k] = 'bad'
        return out
    bx = []
    for k, d in sorted(grp9('brdx/').items()):
        if not isinstance(d, dict): bx.append({'p': k, 'bad': 1}); continue
        rows = d.get('rows') or []
        r0 = rows[0] if rows else None
        shape = [type(v).__name__ + (':' + json.dumps(v, ensure_ascii=False)[:24] if i != 2 else '') for i, v in enumerate(r0)] if isinstance(r0, list) else None
        bx.append({'p': k[5:], 'k': sorted(d.keys()), 'yr': d.get('yr'), 'br': d.get('br'), 'round': d.get('round'), 'cols': d.get('cols'), 'n': len(rows), 'r0': shape, 'x': {kk: d[kk] for kk in d if kk not in ('rows', 'yr', 'br', 'round', 'cols')}})
    log['brdx'] = bx
    log['arch'] = [{kk: d.get(kk) for kk in ('id', 'yr', 'cls', 'title', 'name', 'type', 'size', 'parts', 'notes', 'src', 'n', 'pg', 'at')} for k, d in sorted(grp9('arch/').items()) if isinstance(d, dict) and d.get('sec') == 'brd']
os.makedirs(OUT, exist_ok=True); json.dump(log, open(os.path.join(OUT, 'log.json'), 'w'), ensure_ascii=False)
