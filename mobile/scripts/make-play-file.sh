#!/usr/bin/env bash
# Signs the Play Store file on your own PC (Git Bash).
#   bash make-play-file.sh <folder that holds ReadMyReport-play-unsigned.aab or .zip>
# First run: makes the upload key in ~/rmr-release-keys. Later runs reuse that key.
# Passwords are never shown, and never leave that folder. Do not run with `bash -x`.
set -euo pipefail
umask 077
SRC="${1:-$HOME/Downloads}"; DIR="${RMR_KEY_DIR:-$HOME/rmr-release-keys}"
KEY="$DIR/readmyreport-upload.jks"; INFO="$DIR/KEYSTORE_INFO.txt"; ALIAS=readmyreport
say() { printf '\n%s\n' "$*"; }
stop() { printf '\nSTOPPED: %s\n' "$*" >&2; exit 1; }
win() { if command -v cygpath >/dev/null 2>&1; then cygpath -m "$1"; else printf '%s' "$1"; fi; }

# Java tools: on the PATH, or inside Android Studio / an installed JDK.
JBIN=""
for d in "$(dirname "$(command -v jarsigner 2>/dev/null || echo /none/x)")" "${JAVA_HOME:-/none}/bin" \
  "/c/Program Files/Android/Android Studio/jbr/bin" "$HOME"/.jdks/*/bin "/c/Program Files/Java"/*/bin \
  "/c/Program Files/Eclipse Adoptium"/*/bin "/c/Program Files/Microsoft"/jdk*/bin; do
  if { [ -x "$d/jarsigner" ] || [ -x "$d/jarsigner.exe" ]; } && { [ -x "$d/keytool" ] || [ -x "$d/keytool.exe" ]; }; then JBIN="$d"; break; fi
done
[ -n "$JBIN" ] || stop "Java tools not found on this PC. Tell Claude."
command -v openssl >/dev/null || stop "openssl not found. Tell Claude."

TMP="$(mktemp -d)"; trap 'rm -rf "$TMP"' EXIT
NEW="$(ls -t "$SRC"/ReadMyReport-play-unsigned*.zip "$SRC"/ReadMyReport-play-unsigned*.aab 2>/dev/null | head -n1 || true)"
[ -n "$NEW" ] || stop "ReadMyReport-play-unsigned was not found in $SRC"
case "$NEW" in *.zip) unzip -qo "$NEW" -d "$TMP"; AAB="$(ls "$TMP"/*.aab | head -n1)";; *) cp "$NEW" "$TMP/in.aab"; AAB="$TMP/in.aab";; esac

if [ ! -e "$KEY" ]; then
  [ ! -e "$INFO" ] || stop "$INFO exists but the key does not. Restore your backup."
  mkdir -p "$DIR"
  PW=""; while [ "${#PW}" -lt 32 ]; do PW="$PW$(openssl rand 512 | LC_ALL=C tr -dc 'A-Za-z0-9')"; done
  export RMR_PW="${PW:0:32}"
  "$JBIN/keytool" -genkeypair -storetype PKCS12 -keystore "$(win "$KEY")" -alias "$ALIAS" -keyalg RSA -keysize 4096 \
    -validity 10000 -dname "CN=USD Vision AI LLP, O=USD Vision AI LLP, L=Hyderabad, C=IN" \
    -storepass:env RMR_PW -keypass:env RMR_PW >/dev/null 2>&1 || { rm -f "$KEY"; stop "the key could not be made"; }
  { echo "ReadMyReport Android UPLOAD key. KEEP PRIVATE. Back up this whole folder in two places."
    echo "alias=$ALIAS"; echo "store_password=$RMR_PW"; } > "$INFO"
  say "New upload key made in: $(win "$DIR")"
else
  RMR_PW="$(sed -n 's/^store_password=//p' "$INFO" | tr -d '\r')"; export RMR_PW
  [ -n "$RMR_PW" ] || stop "the password is missing from $INFO"
fi

"$JBIN/jarsigner" -sigalg SHA256withRSA -digestalg SHA-256 -keystore "$(win "$KEY")" -storepass:env RMR_PW \
  -signedjar "$(win "$TMP/out.aab")" "$(win "$AAB")" "$ALIAS" >/dev/null 2>&1 || stop "signing failed"
"$JBIN/jarsigner" -verify "$(win "$TMP/out.aab")" 2>/dev/null | grep -q "jar verified" || stop "the signature check failed"
mkdir -p "$DIR/upload"; OUT="$DIR/upload/ReadMyReport-play-signed.aab"; mv -f "$TMP/out.aab" "$OUT"
unset RMR_PW
say "DONE. File for Google Play: $(win "$OUT")"
say "BACK UP the folder $(win "$DIR") in TWO places outside this PC today."
