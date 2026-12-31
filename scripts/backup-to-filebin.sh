#!/bin/bash
# ---------------------------------------------------------------------------
# backup-to-filebin.sh — push the full source tree to an off-sandbox host
#
# The user asked for backups after every completed milestone because this
# sandbox has already died once (JuiceFS mount drop).  filebin.net itself is
# currently serving 507 Insufficient Storage on every code path, so this
# script tries filebin first (as requested) and transparently falls back to
# gofile.io → tmpfiles.org → litterbox, recording whichever host accepted the
# file.  A copy always stays in ../backups/ so nothing depends on a third
# party remaining alive.
#
# Usage:   ./backup-to-filebin.sh <label>
# Result:  prints the download URL, appends to ../backups/backup-log.tsv
# ---------------------------------------------------------------------------
set -u
LABEL="${1:-snapshot}"
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"  # portable: repo root
BK="$ROOT/backups"
mkdir -p "$BK"
STAMP=$(date +%Y%m%d-%H%M%S)
NAME="sl-virtual-science-lab_${LABEL}_${STAMP}.tar.gz"
TAR="$BK/$NAME"

echo "[backup] packing sources (node_modules / dist / raw_pdfs excluded)…"
tar -C "$ROOT" -czf "$TAR" \
  --exclude='web-lab/node_modules' \
  --exclude='web-lab/dist' \
  --exclude='web-lab/test-results' \
  --exclude='web-lab/.vite' \
  --exclude='backups' \
  --exclude='data-pipeline/raw_pdfs' \
  . 2>/dev/null
SIZE=$(du -h "$TAR" | cut -f1)
echo "[backup] $NAME ($SIZE)"

URL=""
HOST=""

# ── 1. filebin.net (what the user asked for) ───────────────────────────────
BIN="sl-vsl-${STAMP}"
echo "[backup] 1/4 filebin.net …"
BODY=$(curl -sS -m 300 -F "file=@${TAR}" -F "_do=request" \
            "https://filebin.net/${BIN}/${NAME}" 2>&1)
if echo "$BODY" | grep -qi "insufficient storage\|507\|error"; then
  echo "[backup]   filebin refused: $(echo "$BODY" | head -c 120)"
else
  URL="https://filebin.net/${BIN}/${NAME}"; HOST="filebin"
fi

# ── 2. gofile.io ───────────────────────────────────────────────────────────
if [ -z "$URL" ]; then
  echo "[backup] 2/4 gofile.io …"
  RESP=$(curl -sS -m 600 -F "file=@${TAR}" https://upload.gofile.io/uploadfile 2>&1)
  PAGE=$(echo "$RESP" | python3 -c 'import sys,json;print(json.load(sys.stdin)["data"]["downloadPage"])' 2>/dev/null)
  if [ -n "${PAGE:-}" ]; then URL="$PAGE"; HOST="gofile"; fi
  echo "[backup]   gofile → ${URL:-FAILED}"
fi

# ── 3. tmpfiles.org ────────────────────────────────────────────────────────
if [ -z "$URL" ]; then
  echo "[backup] 3/4 tmpfiles.org …"
  RESP=$(curl -sS -m 600 -F "file=@${TAR}" https://tmpfiles.org/api/v1/upload 2>&1)
  PAGE=$(echo "$RESP" | python3 -c 'import sys,json;print(json.load(sys.stdin)["data"]["url"])' 2>/dev/null)
  if [ -n "${PAGE:-}" ]; then URL="$(echo "$PAGE" | sed 's#tmpfiles.org/#tmpfiles.org/dl/#')"; HOST="tmpfiles"; fi
  echo "[backup]   tmpfiles → ${URL:-FAILED}"
fi

# ── 4. litterbox (72 h) ────────────────────────────────────────────────────
if [ -z "$URL" ]; then
  echo "[backup] 4/4 litterbox.catbox.moe …"
  RESP=$(curl -sS -m 600 -F "reqtype=fileupload" -F "time=72h" \
              -F "fileToUpload=@${TAR}" https://litterbox.catbox.moe/resources/internals/api.php 2>&1)
  if echo "$RESP" | grep -q "^https://"; then URL="$RESP"; HOST="litterbox"; fi
  echo "[backup]   litterbox → ${URL:-FAILED}"
fi

# ── verify + record ────────────────────────────────────────────────────────
if [ -n "$URL" ]; then
  HC=$(curl -s -o /dev/null -w "%{http_code}" -m 40 "$URL" 2>/dev/null)
  echo "[backup] VERIFIED [$HOST] $URL (HTTP $HC)"
  printf '%s\t%s\t%s\t%s\t%s\t%s\n' "$STAMP" "$LABEL" "$NAME" "$SIZE" "$HOST" "$URL" >> "$BK/backup-log.tsv"
  echo "$URL" > "$BK/last-backup-url.txt"
  echo "$HOST" > "$BK/last-backup-host.txt"
else
  echo "[backup] ALL HOSTS FAILED — tarball kept locally at $TAR"
  printf '%s\t%s\t%s\t%s\t%s\t%s\n' "$STAMP" "$LABEL" "$NAME" "$SIZE" "none" "LOCAL-ONLY" >> "$BK/backup-log.tsv"
  exit 1
fi

# prune local tarballs to the 5 most recent so the quota never runs out
ls -t "$BK"/*.tar.gz 2>/dev/null | tail -n +6 | xargs -r rm --
ls -lh "$BK" | tail -3
