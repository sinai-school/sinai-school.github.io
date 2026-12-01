#!/usr/bin/env python3
"""صفحة التطبيق بالآب ستور عبر App Store Connect API — كلها تلقائية ويتكرر بأمان:
الاسم والوصف والكلمات المفتاحية والروابط، الفئة، التصنيف العمري، مجاني وبكل الدول، معلومات المراجعة والحساب التجريبي،
صور الشاشات (من out/shots/*.png)، ربط آخر نسخة مرفوعة، والإرسال للمراجعة إذا ios/submit.txt = 1.
الشي الوحيد اللي ما يوفّره الـAPI: «App Privacy» (يتعبّى مرة وحدة من موقع App Store Connect)."""
import os, re, sys, json, time, glob, hashlib, jwt, requests

KID, ISS, P8 = os.environ['ASC_KEY_ID'], os.environ['ASC_ISSUER_ID'], os.environ['ASC_KEY_P8']
API = 'https://api.appstoreconnect.apple.com'
BUNDLE = 'iq.sinai.school'
VER = os.environ.get('APP_VERSION') or re.search(r'MARKETING_VERSION:\s*"([\d.]+)"', open('ios/project.yml').read()).group(1)
WHATSNEW = 'تحسينات في الثبات: يفتح التطبيق دائماً على آخر نسخة من النظام ولا يرجع إلى نسخة قديمة.'


def log(m):
    print(m, file=sys.stderr)
    os.makedirs('out', exist_ok=True)
    with open('out/meta.txt', 'a') as f: f.write(m + '\n')


def tok():
    now = int(time.time())
    return jwt.encode({'iss': ISS, 'iat': now, 'exp': now + 1100, 'aud': 'appstoreconnect-v1'}, P8, algorithm='ES256', headers={'kid': KID, 'typ': 'JWT'})


def call(method, path, body=None, soft=False):
    url = path if path.startswith('http') else API + (path if path.startswith('/v') else '/v1' + path)
    r = requests.request(method, url, headers={'Authorization': 'Bearer ' + tok(), 'Content-Type': 'application/json'},
                         data=json.dumps(body) if body is not None else None, timeout=90)
    if r.status_code >= 400:
        msg = f'ASC {method} {url.split("?")[0].replace(API, "")} -> {r.status_code} {r.text[:700]}'
        if soft: log(msg); return None
        raise RuntimeError(msg)
    return r.json() if r.text else {}


def step(name, fn):
    try: fn(); log('✓ ' + name)
    except Exception as e: log('✗ ' + name + ': ' + str(e)[:900])


app = call('GET', f'/apps?filter[bundleId]={BUNDLE}&limit=5')['data'][0]
AID = app['id']
log('app ' + AID)

DESC = """التطبيق الرسمي لإعدادية سيناء للبنين — المديرية العامة لتربية بغداد الرصافة الأولى.

يجمع الطلاب والمدرسين وإدارة المدرسة في تطبيق واحد:

للطلاب:
• جدول الدروس الأسبوعي لصفك وشعبتك
• جداول الامتحانات فور نشرها
• درجاتك الشهرية ودرجات الفصلين، والغيابات
• تبليغات المدرسة وإشعارات فورية
• إرسال بلاغ أو سؤال إلى إدارة المدرسة

للمدرسين:
• جدولك الأسبوعي وشعبك وحصصك
• إدخال درجات الطلاب وإرسالها إليهم
• تسجيل غياب الطلاب في الدروس
• إرسال تبليغات ومرفقات إلى طلابك

لإدارة المدرسة:
• نظام إدارة المدرسة الكامل: الطلاب والملاك والكتب الرسمية والسجلات والإحصائيات

مزايا التطبيق:
• قفل الحساب بـ Face ID
• تصوير المستندات بالكاميرا مع القص التلقائي
• مشاركة الملفات وطباعتها مباشرة
• يعمل حتى بدون إنترنت ويتحدّث تلقائياً
• واجهة عربية بالكامل

الدخول للطلاب والمدرسين برقم الهاتف ورقم البطاقة الموحدة المسجّلين لدى المدرسة."""
KEYWORDS = 'إعدادية,سيناء,مدرسة,طلاب,مدرسين,درجات,جدول,امتحانات,تبليغات,بغداد,الرصافة,EMIS,نتائج,غياب'
PROMO = 'جدولك ودرجاتك وتبليغات المدرسة بين يديك — التطبيق الرسمي لإعدادية سيناء للبنين.'
SUPPORT = 'https://sinai-school.github.io/'
PRIVACY = 'https://sinai-school.github.io/privacy.html'
NOTES = ('This is the official app of Sinai Preparatory School for Boys (Baghdad, Iraq). Accounts are issued by the school to its students and teachers.\n'
         'Demo student account: on the first screen tap «الطلاب» (Students), enter user name "test" and password "1234", then tap «دخول». '
         'The demo account shows sample grades and profile data; the timetable, exams and announcements come from the live school system.\n'
         'Account deletion: Profile tab («ملفي») → «حذف الحساب» → «حذف حسابي» (the demo account itself is protected from deletion).\n'
         'Native features: Face ID / passcode app lock (Settings → إعدادية سيناء), document scanner with automatic cropping in every upload field, '
         'native share sheet and printing for school documents, home-screen quick actions (long-press the icon), local notifications for announcements, offline access.')

# ١) معلومات التطبيق
infos = call('GET', f'/apps/{AID}/appInfos')['data']
info = next((i for i in infos if i['attributes'].get('appStoreState') in ('PREPARE_FOR_SUBMISSION', 'DEVELOPER_REJECTED', 'REJECTED', 'METADATA_REJECTED', 'WAITING_FOR_REVIEW', None) or i['attributes'].get('state') in ('PREPARE_FOR_SUBMISSION', 'REJECTED')), infos[0])
IID = info['id']


def s_category():
    call('PATCH', f'/appInfos/{IID}', {'data': {'type': 'appInfos', 'id': IID, 'relationships': {
        'primaryCategory': {'data': {'type': 'appCategories', 'id': 'EDUCATION'}}}}})


def s_info_loc():
    L = call('GET', f'/appInfos/{IID}/appInfoLocalizations')['data']
    for l in L:
        at = {'name': 'إعدادية سيناء للبنين', 'subtitle': 'التطبيق الرسمي للمدرسة', 'privacyPolicyUrl': PRIVACY}
        call('PATCH', f"/appInfoLocalizations/{l['id']}", {'data': {'type': 'appInfoLocalizations', 'id': l['id'], 'attributes': at}})
        log('  locale ' + l['attributes']['locale'])


def s_rights():
    call('PATCH', f'/apps/{AID}', {'data': {'type': 'apps', 'id': AID, 'attributes': {'contentRightsDeclaration': 'DOES_NOT_USE_THIRD_PARTY_CONTENT'}}})


def s_age():
    """كل الحقول بطلب واحد (آبل ترفض الناقص). النوع يتصحح وحده من رسالة الخطأ (بوليان ↔ NONE)."""
    a = call('GET', f'/appInfos/{IID}/ageRatingDeclaration')['data']
    skip = {'kidsAgeBand', 'koreaAgeRatingOverride', 'developerAgeRatingInfoUrl', 'ageRatingOverrideV2', 'ageRatingOverride', 'gracRatingClassificationNumber'}
    ENUM = {'alcoholTobaccoOrDrugUseOrReferences', 'contests', 'gamblingSimulated', 'gunsOrOtherWeapons', 'horrorOrFearThemes', 'matureOrSuggestiveThemes',
            'medicalOrTreatmentInformation', 'profanityOrCrudeHumor', 'sexualContentGraphicAndNudity', 'sexualContentOrNudity', 'violenceCartoonOrFantasy',
            'violenceRealistic', 'violenceRealisticProlongedGraphicOrSadistic'}
    TRUE = {'messagingAndChat'}  # البلاغات والرسائل بين الطالب وإدارة المدرسة/مدرسيه
    at = {k: ('NONE' if k in ENUM else (k in TRUE)) for k in a['attributes'] if k not in skip}
    for _ in range(40):
        url = API + f"/v1/ageRatingDeclarations/{a['id']}"
        r = requests.patch(url, headers={'Authorization': 'Bearer ' + tok(), 'Content-Type': 'application/json'},
                           data=json.dumps({'data': {'type': 'ageRatingDeclarations', 'id': a['id'], 'attributes': at}}), timeout=90)
        if r.status_code < 400: return
        fixed = False
        for e in r.json().get('errors', []):
            k = ((e.get('source') or {}).get('pointer') or '').split('/')[-1]
            if not k: continue
            if e.get('code') == 'ENTITY_ERROR.ATTRIBUTE.TYPE' or 'not a valid value' in e.get('detail', ''):
                if k in skip: at.pop(k, None)
                else: at[k] = 'NONE' if isinstance(at.get(k), bool) else (k in TRUE)
                fixed = True
            elif e.get('code') == 'ENTITY_ERROR.ATTRIBUTE.REQUIRED' and k not in at:
                at[k] = False; fixed = True
        if not fixed: raise RuntimeError(r.text[:900])
    raise RuntimeError('age: too many tries')


step('category', s_category); step('name/subtitle/privacy', s_info_loc); step('content rights', s_rights); step('age rating', s_age)

# ٢) السعر: مجاني
def s_price():
    pts = call('GET', f'/apps/{AID}/appPricePoints?filter[territory]=USA&limit=200')['data']
    free = next(p for p in pts if float(p['attributes'].get('customerPrice') or 1) == 0)
    call('POST', '/appPriceSchedules', {'data': {'type': 'appPriceSchedules', 'relationships': {
        'app': {'data': {'type': 'apps', 'id': AID}}, 'baseTerritory': {'data': {'type': 'territories', 'id': 'USA'}},
        'manualPrices': {'data': [{'type': 'appPrices', 'id': '${p0}'}]}}},
        'included': [{'type': 'appPrices', 'id': '${p0}', 'attributes': {'startDate': None}, 'relationships': {'appPricePoint': {'data': {'type': 'appPricePoints', 'id': free['id']}}}}]})


# ٣) متوفر بكل الدول
def s_avail():
    T, url = [], '/territories?limit=200'
    while url:
        r = call('GET', url); T += [t['id'] for t in r['data']]; url = (r.get('links') or {}).get('next')
    inc = [{'type': 'territoryAvailabilities', 'id': '${t%d}' % i, 'attributes': {'available': True}, 'relationships': {'territory': {'data': {'type': 'territories', 'id': t}}}} for i, t in enumerate(T)]
    r = call('POST', '/v2/appAvailabilities', {'data': {'type': 'appAvailabilities', 'attributes': {'availableInNewTerritories': True}, 'relationships': {
        'app': {'data': {'type': 'apps', 'id': AID}}, 'territoryAvailabilities': {'data': [{'type': 'territoryAvailabilities', 'id': x['id']} for x in inc]}}}, 'included': inc}, soft=True)
    if r is None: raise RuntimeError('availability (ربما موجودة مسبقاً)')
    log('  territories %d' % len(T))


step('price free', s_price); step('availability', s_avail)


# ٣ب) الصين خارج التوفر (تطلب ترخيص خاص — بدونه آبل ترفض)
def s_nochina():
    av = call('GET', f'/apps/{AID}/appAvailabilityV2')['data']
    url = f"/v2/appAvailabilities/{av['id']}/territoryAvailabilities?include=territory&limit=200"
    while url:
        r = call('GET', url)
        for t in r['data']:
            tid = ((t.get('relationships') or {}).get('territory') or {}).get('data', {}).get('id')
            if tid == 'CHN':
                if t['attributes'].get('available'):
                    call('PATCH', f"/territoryAvailabilities/{t['id']}", {'data': {'type': 'territoryAvailabilities', 'id': t['id'], 'attributes': {'available': False}}})
                    log('  CHN off')
                else: log('  CHN already off')
                return
        url = (r.get('links') or {}).get('next')
    log('  CHN not found')


step('no china', s_nochina)

# ٤) النسخة ووصفها
vs = call('GET', f'/apps/{AID}/appStoreVersions?filter[platform]=IOS&limit=10')['data']
ver = next((v for v in vs if v['attributes']['appStoreState'] in ('PREPARE_FOR_SUBMISSION', 'DEVELOPER_REJECTED', 'REJECTED', 'METADATA_REJECTED')), None)
if not ver:
    ver = call('POST', '/appStoreVersions', {'data': {'type': 'appStoreVersions', 'attributes': {'platform': 'IOS', 'versionString': VER},
               'relationships': {'app': {'data': {'type': 'apps', 'id': AID}}}}})['data']
VID = ver['id']; log('version %s %s' % (ver['attributes']['versionString'], ver['attributes']['appStoreState']))


def s_ver():
    call('PATCH', f'/appStoreVersions/{VID}', {'data': {'type': 'appStoreVersions', 'id': VID, 'attributes': {
        'copyright': '2026 إعدادية سيناء للبنين', 'releaseType': 'AFTER_APPROVAL'}}})


LOCS = []


def s_ver_loc():
    L = call('GET', f'/appStoreVersions/{VID}/appStoreVersionLocalizations')['data']
    for l in L:
        call('PATCH', f"/appStoreVersionLocalizations/{l['id']}", {'data': {'type': 'appStoreVersionLocalizations', 'id': l['id'], 'attributes': {
            'description': DESC, 'keywords': KEYWORDS, 'supportUrl': SUPPORT, 'marketingUrl': SUPPORT, 'promotionalText': PROMO}}})
        LOCS.append(l['id'])
        if VER != '1.0.0':
            call('PATCH', f"/appStoreVersionLocalizations/{l['id']}", {'data': {'type': 'appStoreVersionLocalizations', 'id': l['id'], 'attributes': {
                'whatsNew': WHATSNEW}}}, soft=True)


def s_review():
    at = {'contactFirstName': 'Mohammed', 'contactLastName': 'Abbas', 'contactPhone': '+9647703982020', 'contactEmail': 'senahighschoolforboys@gmail.com',
          'demoAccountName': 'test', 'demoAccountPassword': '1234', 'demoAccountRequired': True, 'notes': NOTES}
    r = call('GET', f'/appStoreVersions/{VID}/appStoreReviewDetail', soft=True)
    if r and r.get('data'):
        call('PATCH', f"/appStoreReviewDetails/{r['data']['id']}", {'data': {'type': 'appStoreReviewDetails', 'id': r['data']['id'], 'attributes': at}})
    else:
        call('POST', '/appStoreReviewDetails', {'data': {'type': 'appStoreReviewDetails', 'attributes': at, 'relationships': {'appStoreVersion': {'data': {'type': 'appStoreVersions', 'id': VID}}}}})


step('version', s_ver); step('description/keywords/urls', s_ver_loc); step('review info + demo account', s_review)


# ٥) صور الشاشات (6.9 إنج — APP_IPHONE_67)
def s_shots():
    files = sorted(glob.glob('out/shots/*.jpg'))
    if not files: raise RuntimeError('ماكو صور')
    for lid in LOCS:
        sets = call('GET', f'/appStoreVersionLocalizations/{lid}/appScreenshotSets')['data']
        S = next((x for x in sets if x['attributes']['screenshotDisplayType'] == 'APP_IPHONE_67'), None)
        if not S:
            S = call('POST', '/appScreenshotSets', {'data': {'type': 'appScreenshotSets', 'attributes': {'screenshotDisplayType': 'APP_IPHONE_67'},
                     'relationships': {'appStoreVersionLocalization': {'data': {'type': 'appStoreVersionLocalizations', 'id': lid}}}}})['data']
        for old in call('GET', f"/appScreenshotSets/{S['id']}/appScreenshots")['data']: call('DELETE', f"/appScreenshots/{old['id']}", soft=True)
        for f in files:
            b = open(f, 'rb').read()
            sh = call('POST', '/appScreenshots', {'data': {'type': 'appScreenshots', 'attributes': {'fileName': os.path.basename(f), 'fileSize': len(b)},
                      'relationships': {'appScreenshotSet': {'data': {'type': 'appScreenshotSets', 'id': S['id']}}}}})['data']
            for op in sh['attributes']['uploadOperations']:
                part = b[op['offset']:op['offset'] + op['length']]
                requests.request(op['method'], op['url'], headers={h['name']: h['value'] for h in op['requestHeaders']}, data=part, timeout=120).raise_for_status()
            call('PATCH', f"/appScreenshots/{sh['id']}", {'data': {'type': 'appScreenshots', 'id': sh['id'], 'attributes': {'uploaded': True, 'sourceFileChecksum': hashlib.md5(b).hexdigest()}}})
        log('  %d screenshots' % len(files))


step('screenshots', s_shots)


# ٦) ربط آخر نسخة مرفوعة (تنتظر المعالجة لحد ٢٥ دقيقة)
def s_build():
    want = os.environ.get('BUILD_NO', '')
    for _ in range(50):
        B = call('GET', f'/builds?filter[app]={AID}&sort=-uploadedDate&limit=5')['data']
        b = next((x for x in B if not want or x['attributes']['version'] == want), None)
        if b and b['attributes']['processingState'] == 'VALID':
            call('PATCH', f'/appStoreVersions/{VID}', {'data': {'type': 'appStoreVersions', 'id': VID, 'relationships': {'build': {'data': {'type': 'builds', 'id': b['id']}}}}})
            log('  build %s' % b['attributes']['version']); return
        if b and b['attributes']['processingState'] in ('FAILED', 'INVALID'): raise RuntimeError('build ' + b['attributes']['processingState'])
        time.sleep(30)
    raise RuntimeError('build still processing')


step('attach build', s_build)


# ٧) الإرسال للمراجعة (بس إذا ios/submit.txt = 1)
def s_submit():
    if open('ios/submit.txt').read().strip() != '1': log('  submit: off (ios/submit.txt)'); return
    subs = call('GET', f'/reviewSubmissions?filter[app]={AID}&filter[platform]=IOS&limit=10')['data']
    if any(s['attributes'].get('state') in ('WAITING_FOR_REVIEW', 'IN_REVIEW') for s in subs): log('  submit: already in review'); return
    rs = next((s for s in subs if s['attributes'].get('state') == 'READY_FOR_REVIEW'), None) or call('POST', '/reviewSubmissions', {'data': {'type': 'reviewSubmissions', 'attributes': {'platform': 'IOS'}, 'relationships': {'app': {'data': {'type': 'apps', 'id': AID}}}}})['data']
    call('POST', '/reviewSubmissionItems', {'data': {'type': 'reviewSubmissionItems', 'relationships': {'reviewSubmission': {'data': {'type': 'reviewSubmissions', 'id': rs['id']}},
         'appStoreVersion': {'data': {'type': 'appStoreVersions', 'id': VID}}}}}, soft=True)
    call('PATCH', f"/reviewSubmissions/{rs['id']}", {'data': {'type': 'reviewSubmissions', 'id': rs['id'], 'attributes': {'submitted': True}}})
    log('  submit: انرسل للمراجعة')


step('submit for review', s_submit)
