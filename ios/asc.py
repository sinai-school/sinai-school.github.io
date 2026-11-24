#!/usr/bin/env python3
"""App Store Connect API: يسجّل معرّف التطبيق iq.sinai.school (إذا ناقص) ويطبع رقم الفريق (Team ID).
   المفتاح من الأسرار ASC_KEY_ID / ASC_ISSUER_ID / ASC_KEY_P8 — ما ينكتب بالمستودع."""
import os, sys, time, json, jwt, requests

BUNDLE = "iq.sinai.school"
KID, ISS, P8 = os.environ["ASC_KEY_ID"].strip(), os.environ["ASC_ISSUER_ID"].strip(), os.environ["ASC_KEY_P8"]
API = "https://api.appstoreconnect.apple.com/v1"


def tok():
    now = int(time.time())
    return jwt.encode({"iss": ISS, "iat": now, "exp": now + 1100, "aud": "appstoreconnect-v1"}, P8, algorithm="ES256",
                      headers={"kid": KID, "typ": "JWT"})


def call(method, path, body=None):
    r = requests.request(method, API + path, headers={"Authorization": "Bearer " + tok(), "Content-Type": "application/json"},
                         data=json.dumps(body) if body else None, timeout=60)
    if r.status_code >= 400:
        sys.stderr.write(f"ASC {method} {path} -> {r.status_code} {r.text[:800]}\n")
        r.raise_for_status()
    return r.json() if r.text else {}


def log(m):
    sys.stderr.write(m + "\n")
    os.makedirs("out", exist_ok=True)
    with open("out/release.txt", "a") as f:
        f.write(m + "\n")


cmd = sys.argv[1] if len(sys.argv) > 1 else "ensure"
if cmd == "ensure":
    b = call("GET", f"/bundleIds?filter[identifier]={BUNDLE}&limit=5")["data"]
    b = [x for x in b if x["attributes"]["identifier"] == BUNDLE]
    if not b:
        b = [call("POST", "/bundleIds", {"data": {"type": "bundleIds", "attributes": {
            "identifier": BUNDLE, "name": "Sinai School", "platform": "IOS"}}})["data"]]
        log("bundle id: سُجّل iq.sinai.school")
    else:
        log("bundle id: موجود")
    team = b[0]["attributes"].get("seedId", "")
    apps = call("GET", f"/apps?filter[bundleId]={BUNDLE}&limit=5")["data"]
    log("app record: " + (f"موجود ({apps[0]['id']}) {apps[0]['attributes'].get('name','')}" if apps else "غير موجود — يجب إنشاء التطبيق في App Store Connect"))
    print(team)
