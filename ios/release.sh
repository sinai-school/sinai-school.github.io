#!/bin/bash
# بناء نسخة الآب ستور، توقيعها بشهادة التوزيع (ios/sign.py) ورفعها لـ App Store Connect
set -euo pipefail
mkdir -p out ~/.appstoreconnect/private_keys
KP=~/.appstoreconnect/private_keys/AuthKey_${ASC_KEY_ID}.p8
printf '%s\n' "$ASC_KEY_P8" > "$KP"
TEAM=$(python3 ios/asc.py ensure)
[ -n "$TEAM" ] || { echo "no team" >> out/release.txt; exit 1; }
echo "team: ok" >> out/release.txt
# الشهادة والملف (Cloudflare D1 لحفظ الشهادة)
CLOUDFLARE_API_TOKEN=$(printf %s "$CLOUDFLARE_API_TOKEN" | python3 cf/tok.py)
CLOUDFLARE_ACCOUNT_ID=$(printf %s "$CLOUDFLARE_ACCOUNT_ID" | tr -d '[:space:]"')
export CLOUDFLARE_API_TOKEN CLOUDFLARE_ACCOUNT_ID
S=/tmp/sign; python3 ios/sign.py $S
UUID=$(cat $S/uuid); PW=$(cat $S/dist.pass)
KC=/tmp/sinai.keychain-db; KCP=$(openssl rand -hex 16)
security create-keychain -p "$KCP" $KC
security set-keychain-settings -lut 3600 $KC
security unlock-keychain -p "$KCP" $KC
security import $S/dist.p12 -k $KC -P "$PW" -T /usr/bin/codesign -T /usr/bin/security
security set-key-partition-list -S apple-tool:,apple:,codesign: -s -k "$KCP" $KC >/dev/null
security list-keychains -d user -s $KC $(security list-keychains -d user | tr -d '"')
for D in ~/Library/MobileDevice/Provisioning\ Profiles ~/Library/Developer/Xcode/UserData/Provisioning\ Profiles; do mkdir -p "$D"; cp $S/app.mobileprovision "$D/$UUID.mobileprovision"; done
cd ios
set +e
xcodebuild -project Sinai.xcodeproj -scheme Sinai -configuration Release -destination generic/platform=iOS \
  -archivePath build/Sinai.xcarchive DEVELOPMENT_TEAM="$TEAM" CURRENT_PROJECT_VERSION="$BUILD_NO" \
  CODE_SIGN_STYLE=Manual CODE_SIGN_IDENTITY="Apple Distribution" PROVISIONING_PROFILE_SPECIFIER="Sinai AppStore" OTHER_CODE_SIGN_FLAGS="--keychain $KC" archive > /tmp/archive.log 2>&1
rc=$?
set -e
grep -E "error:|ARCHIVE" /tmp/archive.log | head -30 >> ../out/release.txt || true
[ $rc -eq 0 ] || { echo "archive: فشل" >> ../out/release.txt; tail -c 6000 /tmp/archive.log > ../out/archive-tail.txt; exit 1; }
cat > build/export.plist <<P
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>method</key><string>app-store-connect</string>
<key>destination</key><string>upload</string>
<key>teamID</key><string>$TEAM</string>
<key>signingStyle</key><string>manual</string>
<key>signingCertificate</key><string>Apple Distribution</string>
<key>provisioningProfiles</key><dict><key>iq.sinai.school</key><string>$UUID</string></dict>
<key>uploadSymbols</key><true/>
<key>manageAppVersionAndBuildNumber</key><false/>
</dict></plist>
P
set +e
xcodebuild -exportArchive -archivePath build/Sinai.xcarchive -exportOptionsPlist build/export.plist -exportPath build/export \
  -authenticationKeyPath "$KP" -authenticationKeyID "$ASC_KEY_ID" -authenticationKeyIssuerID "$ASC_ISSUER_ID" > /tmp/export.log 2>&1
rc=$?
set -e
grep -E "error|Upload|EXPORT|succeeded|failed" /tmp/export.log | head -30 >> ../out/release.txt || true
security delete-keychain $KC || true
rm -f "$KP"
[ $rc -eq 0 ] || { echo "upload: فشل" >> ../out/release.txt; tail -c 6000 /tmp/export.log > ../out/export-tail.txt; exit 1; }
echo "upload: تم رفع النسخة $BUILD_NO إلى App Store Connect" >> ../out/release.txt
