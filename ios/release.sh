#!/bin/bash
# بناء نسخة الآب ستور وتوقيعها (توقيع آبل السحابي) ورفعها لـ App Store Connect (TestFlight) — يشتغل بـ ios.yml إذا موجودة أسرار ASC_*
set -euo pipefail
mkdir -p out ~/.appstoreconnect/private_keys
KP=~/.appstoreconnect/private_keys/AuthKey_${ASC_KEY_ID}.p8
printf '%s\n' "$ASC_KEY_P8" > "$KP"
python3 -m pip install --quiet --break-system-packages pyjwt cryptography requests >/dev/null 2>&1 || python3 -m pip install --quiet pyjwt cryptography requests
TEAM=$(python3 ios/asc.py ensure)
[ -n "$TEAM" ] || { echo "no team" >> out/release.txt; exit 1; }
echo "team: ok" >> out/release.txt
AUTH=(-allowProvisioningUpdates -authenticationKeyPath "$KP" -authenticationKeyID "$ASC_KEY_ID" -authenticationKeyIssuerID "$ASC_ISSUER_ID")
cd ios
set +e
xcodebuild -project Sinai.xcodeproj -scheme Sinai -configuration Release -destination generic/platform=iOS \
  -archivePath build/Sinai.xcarchive DEVELOPMENT_TEAM="$TEAM" CURRENT_PROJECT_VERSION="$BUILD_NO" "${AUTH[@]}" archive > /tmp/archive.log 2>&1
rc=$?
set -e
grep -E "error:|BUILD|ARCHIVE" /tmp/archive.log | head -40 >> ../out/release.txt || true
[ $rc -eq 0 ] || { echo "archive: فشل" >> ../out/release.txt; tail -c 6000 /tmp/archive.log > ../out/archive-tail.txt; exit 1; }
cat > build/export.plist <<P
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>method</key><string>app-store-connect</string>
<key>destination</key><string>upload</string>
<key>teamID</key><string>$TEAM</string>
<key>signingStyle</key><string>automatic</string>
<key>uploadSymbols</key><true/>
<key>manageAppVersionAndBuildNumber</key><false/>
</dict></plist>
P
set +e
xcodebuild -exportArchive -archivePath build/Sinai.xcarchive -exportOptionsPlist build/export.plist -exportPath build/export "${AUTH[@]}" > /tmp/export.log 2>&1
rc=$?
set -e
grep -E "error|Upload|EXPORT|succeeded|failed" /tmp/export.log | head -40 >> ../out/release.txt || true
[ $rc -eq 0 ] || { echo "upload: فشل" >> ../out/release.txt; tail -c 6000 /tmp/export.log > ../out/export-tail.txt; exit 1; }
echo "upload: تم رفع النسخة $BUILD_NO إلى App Store Connect" >> ../out/release.txt
rm -f "$KP"
