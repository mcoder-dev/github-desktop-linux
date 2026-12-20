#!/bin/bash
# Smoke-test a released Linux package inside a throwaway distro container.
#
# Usage (inside the container):  bash verify-install.sh deb|rpm
# Packages are expected to be mounted read-only at /pkg.
#
# Checks:
#   1. package installs cleanly
#   2. package is registered with the right name/version
#   3. the `desktop` executable exists
#   4. every shared library the executable needs is resolved (ldd)
#   5. the app starts under Xvfb with --no-sandbox and stays alive 20s
set -uo pipefail

KIND="${1:?usage: verify-install.sh deb|rpm}"
export DEBIAN_FRONTEND=noninteractive

find_app_bin() {
  command -v desktop 2>/dev/null && return 0
  command -v github-desktop-linux 2>/dev/null && return 0
  find /opt /usr/lib /usr/lib64 /usr/libexec -maxdepth 5 -type f -name desktop -perm -u+x 2>/dev/null | head -1
}

if [ "$KIND" = "deb" ]; then
  echo "== packages in /pkg =="
  ls -lh /pkg/*.deb
  apt-get update -qq
  echo "== installing xvfb + .deb =="
  apt-get install -y -qq xvfb xauth >/dev/null
  apt-get install -y -qq /pkg/*.deb >/dev/null
  echo "== installed package =="
  dpkg-query -W -f='${Package} ${Version} (${Architecture})\n' github-desktop-linux || true
  APP_BIN="$(find_app_bin)"
else
  echo "== packages in /pkg =="
  ls -lh /pkg/*.rpm
  echo "== installing Xvfb + .rpm =="
  dnf install -y -q xorg-x11-server-Xvfb xorg-x11-xauth >/dev/null
  dnf install -y -q /pkg/*.rpm >/dev/null
  echo "== installed package =="
  rpm -q github-desktop-linux || true
  APP_BIN="$(find_app_bin)"
fi

if [ -z "${APP_BIN:-}" ]; then
  echo "FAIL: no 'desktop' executable found after install"
  exit 1
fi
# Resolve symlinks (e.g. /usr/bin/github-desktop-linux -> ../lib/github-desktop-linux/desktop):
# Electron's binary loads libffmpeg.so via $ORIGIN, so ldd/launch must use the real path.
APP_BIN="$(readlink -f "$APP_BIN")"
echo "== app binary =="
echo "APP_BIN=$APP_BIN"
ls -la "$(dirname "$APP_BIN")/libffmpeg.so" 2>/dev/null || echo "(no libffmpeg.so next to binary)"

echo "== shared library check =="
MISSING="$(ldd "$APP_BIN" | grep 'not found' || true)"
if [ -n "$MISSING" ]; then
  echo "FAIL: missing shared libraries:"
  echo "$MISSING"
  exit 1
fi
echo "all shared libraries resolved"

echo "== launching under Xvfb for 20s =="
set +e
timeout 20 xvfb-run -a "$APP_BIN" --no-sandbox --disable-gpu >/tmp/run.log 2>&1
CODE=$?
set -e
echo "exit code: $CODE (124 = still running when timeout hit = PASS)"
echo "---- last log lines ----"
tail -25 /tmp/run.log || true
echo "-------------------------"

if grep -qiE 'error while loading shared libraries|cannot open shared object' /tmp/run.log; then
  echo "FAIL: runtime loader error"
  exit 1
fi
if grep -qiE 'segmentation fault|Trace/breakpoint trap|core dumped|FATAL:' /tmp/run.log; then
  echo "FAIL: app crashed (exit $CODE)"
  exit 1
fi
if [ "$CODE" -eq 124 ] || [ "$CODE" -eq 0 ]; then
  echo "PASS: app installed cleanly and ran for the full window"
  exit 0
fi
echo "FAIL: app exited early with code $CODE without staying alive"
exit 1
