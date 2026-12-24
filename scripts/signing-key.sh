#!/usr/bin/env bash
# Creates the key that signs every Beaver APK. Run once, then back the folder up:
# without this key, installed apps can no longer be updated.
set -euo pipefail
dir="${1:-$HOME/beaver-signing}"
if [ -e "$dir" ]; then echo "$dir already exists, nothing changed." >&2; exit 1; fi
umask 077
mkdir -p "$dir"
head -c 24 /dev/urandom | base64 | tr -d '/+=\n' > "$dir/KEYSTORE_PASSWORD.txt"
keytool -genkeypair -keystore "$dir/beaver.jks" -storetype PKCS12 -alias beaver -keyalg RSA -keysize 4096 -validity 10950 \
  -dname "CN=Beaver" -storepass:file "$dir/KEYSTORE_PASSWORD.txt" 2>/dev/null
base64 -w0 "$dir/beaver.jks" > "$dir/KEYSTORE_BASE64.txt"
echo "Key created in $dir. Copy the two .txt files into the GitHub secrets of the same name."
