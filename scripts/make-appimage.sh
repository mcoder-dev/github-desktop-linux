#!/bin/bash
# Build a portable AppImage from the packaged Electron app directory.
#
# Usage: bash make-appimage.sh <src-dir> <out-dir> <version> <x86_64|aarch64> [icon.png]
#
# The AppImage works on any glibc Linux (no root, no package manager). It runs
# natively without extracting; on systems without libfuse2 users can run it with
# APPIMAGE_EXTRACT_AND_RUN=1 (documented in the README).
set -euo pipefail

SRC="${1:?usage: make-appimage.sh <src-dir> <out-dir> <version> <arch> [icon.png]}"
OUT="${2:?}"
VERSION="${3:?}"
ARCH="${4:?}" # x86_64 or aarch64
ICON="${5:-$(dirname "$0")/../assets/icon512.png}"

NAME=github-desktop-linux
WORK="$(mktemp -d)"
APPDIR="$WORK/AppDir"
mkdir -p "$APPDIR"
# mktemp -d gives 0700, which appimagetool rejects (AppImages are run by other
# users). Make the AppDir world-readable/traversable.
chmod 755 "$WORK" "$APPDIR"

echo "== staging AppDir =="
cp -a "$SRC"/. "$APPDIR"/
# `cp -a src/. dst/` also copies the source dir's own mode onto dst, so fix the
# permissions after copying. appimagetool rejects an AppDir not readable by
# other users (AppImages are run by users other than the one who packaged them).
chmod 755 "$WORK" "$APPDIR"
chmod -R a+rX "$APPDIR"
chmod +x "$APPDIR/desktop"
# AppImages are mounted nosuid, so Electron's setuid chrome-sandbox helper can
# never work from one. Chromium's namespace sandbox needs unprivileged user
# namespaces; where those are blocked (e.g. Ubuntu 24.04 AppArmor restrictions)
# the only way to start is --no-sandbox, so detect that at launch time.
cat >"$APPDIR/AppRun" <<'EOF'
#!/bin/sh
HERE="$(dirname "$(readlink -f "$0")")"
if unshare -Ur true 2>/dev/null; then
  exec "$HERE/desktop" "$@"
fi
exec "$HERE/desktop" --no-sandbox "$@"
EOF
chmod +x "$APPDIR/AppRun"

cat >"$APPDIR/$NAME.desktop" <<EOF
[Desktop Entry]
Type=Application
Name=GitHub Desktop (Unofficial)
Comment=Unofficial Linux build of GitHub Desktop (MIT)
GenericName=GitHub Desktop
Exec=desktop %U
Icon=$NAME
Categories=Development;RevisionControl;
MimeType=x-scheme-handler/x-github-client;x-scheme-handler/x-github-desktop-auth;x-scheme-handler/github-mac;
StartupWMClass=GitHub Desktop
StartupNotify=true
Terminal=false
EOF

cp "$ICON" "$APPDIR/$NAME.png"

echo "== fetching appimagetool ($ARCH) =="
TOOL="$WORK/appimagetool-$ARCH.AppImage"
curl -fsSL -o "$TOOL" \
  "https://github.com/AppImage/appimagetool/releases/download/continuous/appimagetool-$ARCH.AppImage"
chmod +x "$TOOL"

mkdir -p "$OUT"
OUTFILE="$OUT/$NAME-${VERSION}-${ARCH}.AppImage"
echo "== building $OUTFILE =="
# APPIMAGE_EXTRACT_AND_RUN avoids needing FUSE on the build machine.
APPIMAGE_EXTRACT_AND_RUN=1 ARCH="$ARCH" "$TOOL" --no-appstream "$APPDIR" "$OUTFILE"

rm -rf "$WORK"
ls -lh "$OUTFILE"
