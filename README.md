<img width="1344" height="756" alt="Linux_penguin_and_GitHub_icon_deaf4437" src="https://github.com/user-attachments/assets/d231e3b8-2cad-455d-8e67-ee3c35e0d2e7" />


# github-desktop-linux

[![Build & verify](https://img.shields.io/github/actions/workflow/status/mcoder-dev/github-desktop-linux/linux.yml?label=build%20%26%20verify)](../../actions/workflows/linux.yml)
[![Latest release](https://img.shields.io/github/v/release/mcoder-dev/github-desktop-linux?label=latest&color=2ea44f)](../../releases/latest)
[![Downloads](https://img.shields.io/github/downloads/mcoder-dev/github-desktop-linux/total)](../../releases)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Unofficial](https://img.shields.io/badge/status-unofficial-orange)](../../releases/latest)

**Day-one Linux packages for [GitHub Desktop](https://github.com/desktop/desktop) — `.deb`, `.rpm`, **AppImage** and portable `.tar.gz`, for **x64 and arm64**, rebuilt automatically from every upstream release.**

> [!IMPORTANT]
> This is a community project and is **not affiliated with, or endorsed by, GitHub, Inc.**
> GitHub Desktop is MIT-licensed; this repository only adds Linux packaging on top of the unmodified upstream source.

## Install in 10 seconds

Pick your distro. The copy-paste commands always grab the **latest** release for your CPU architecture:

**Debian · Ubuntu · Mint · Pop!_OS** (amd64 / arm64)
```bash
cd /tmp && arch=$(dpkg --print-architecture) && url=$(curl -fsSL https://api.github.com/repos/mcoder-dev/github-desktop-linux/releases/latest | grep -oE "https://[^\"]*_${arch}\.deb" | head -1) && curl -fsSLO "$url" && sudo apt install -y ./github-desktop-linux_*.deb
```

**Fedora · RHEL · openSUSE** (x86_64 / aarch64)
```bash
cd /tmp && arch=$(uname -m) && url=$(curl -fsSL https://api.github.com/repos/mcoder-dev/github-desktop-linux/releases/latest | grep -oE "https://[^\"]*\.${arch}\.rpm" | head -1) && sudo dnf install -y "$url"
```

**Any distro, no root — AppImage** (x86_64 / aarch64)
```bash
cd /tmp && arch=$(uname -m) && url=$(curl -fsSL https://api.github.com/repos/mcoder-dev/github-desktop-linux/releases/latest | grep -oE "https://[^\"]*-${arch}\.AppImage" | head -1) && curl -fsSLO "$url" && chmod +x github-desktop-linux-*.AppImage && ./github-desktop-linux-*.AppImage
```
No `libfuse2`? Run it as `APPIMAGE_EXTRACT_AND_RUN=1 ./github-desktop-linux-*.AppImage`.

**Any distro — portable tarball**
```bash
cd /tmp && arch=$(uname -m); [ "$arch" = "aarch64" ] && arch=arm64; [ "$arch" = "x86_64" ] && arch=x64; url=$(curl -fsSL https://api.github.com/repos/mcoder-dev/github-desktop-linux/releases/latest | grep -oE "https://[^\"]*-${arch}\.tar\.gz" | head -1) && curl -fsSLO "$url" && tar -xzf github-desktop-linux-*-${arch}.tar.gz && ./desktop-linux-${arch}/desktop
```

Prefer manual downloads? Grab the files from the [**Releases page**](../../releases/latest) and verify them with `SHA256SUMS.txt` (`sha256sum -c SHA256SUMS.txt`).

| Distro | File | Manual install |
|---|---|---|
| Debian, Ubuntu, Mint, Pop!_OS | `github-desktop-linux_<version>_amd64.deb` / `_arm64.deb` | `sudo apt install ./github-desktop-linux_<version>_<arch>.deb` |
| Fedora, RHEL, openSUSE | `github-desktop-linux-<version>-1.x86_64.rpm` / `-1.aarch64.rpm` | `sudo dnf install ./…rpm` |
| Any distro (AppImage) | `github-desktop-linux-<version>-x86_64.AppImage` / `-aarch64.AppImage` | `chmod +x …AppImage && ./…AppImage` |
| Any distro (portable) | `github-desktop-linux-<version>-x64.tar.gz` / `-arm64.tar.gz` | `tar -xzf … && ./desktop-linux-<arch>/desktop` |

> **Found this useful?** [⭐ Star the repo](../../stargazers) — it's the only way other Linux users find current builds.

### First-run tips

- **Sign in:** the packages register the OAuth callback schemes (`x-github-client://`, `x-github-desktop-auth://`), so "Sign in with your browser" works. The app stores credentials in your system keyring via `libsecret` (GNOME Keyring / KWallet) — install `gnome-keyring` or `kwallet` if absent. A browser-based flow or Personal Access Token also works as fallback.
- **Git:** Desktop bundles its own Git (dugite), so a system Git is optional.
- **Tray / notifications:** install `libnotify` (usually already there).
- **AppImage:** needs `libfuse2` (or use `APPIMAGE_EXTRACT_AND_RUN=1`), plus the usual desktop libraries any GTK distro has (`libgtk-3-0`, `libglib2.0-0`, `libnss3`, `libsecret-1-0`, `libgbm1`, `libasound2`). AppImages cannot carry a setuid sandbox helper, so `AppRun` checks for unprivileged user namespaces and falls back to `--no-sandbox` only when they are blocked.

## Updating

There's no built-in updater (upstream's is Windows/macOS only), so each release ships `github-desktop-linux-update` — it checks GitHub, verifies the SHA256 against `SHA256SUMS.txt`, and installs with `apt`/`dnf`:

```bash
curl -fsSL https://github.com/mcoder-dev/github-desktop-linux/releases/latest/download/github-desktop-linux-update -o /tmp/gdl-update
bash /tmp/gdl-update --check     # exit 10 means an update is available
bash /tmp/gdl-update --install   # download, verify and install
bash /tmp/gdl-update --download  # download the package only (no install)
```

Want a reminder? `bash /tmp/gdl-update --notify` sends a desktop notification when an update exists — a weekly cron entry like `0 9 * * 1 bash /tmp/gdl-update --notify` is enough.

## Verified on every release

Each release is installed and smoke-tested in clean containers, on **both architectures**, plus the AppImage:

| Distro | Package | x64 | arm64 |
|---|---|---|---|
| Ubuntu 24.04 | `.deb` | ✅ | ✅ |
| Ubuntu 22.04 | `.deb` | ✅ | ✅ |
| Debian 12 (bookworm) | `.deb` | ✅ | ✅ |
| Fedora 43 | `.rpm` | ✅ | ✅ |
| Ubuntu 24.04 | `.AppImage` | ✅ | ✅ |

Every check installs the package, confirms the registered version, resolves **all** shared libraries (`ldd`), then launches the real app under Xvfb and requires it to stay alive for 20 s. Results appear in the Actions job summary on every run; the badge at the top reflects both build and verification.

## Why this exists

GitHub Desktop is Electron-based and already ships most of its Linux plumbing, but GitHub has marked Linux support **not planned** ([desktop/desktop#1525](https://github.com/desktop/desktop/issues/1525), 4,860+ 👍). Official releases contain only Windows and macOS assets.

Existing community builds lag badly behind upstream (the fork the upstream README points to last shipped v3.4 in Feb 2025). This repository packages the **latest upstream release, within minutes of it being published** — for x64 and arm64, in four formats.

## How it works

Everything is built in the open by GitHub Actions (see [`.github/workflows/linux.yml`](.github/workflows/linux.yml)):

1. **Resolve the newest upstream release** — manual dispatch or the daily schedule picks the latest stable `desktop/desktop` tag (or a tag you specify).
2. **Build matrix** — `ubuntu-24.04` (x64) and `ubuntu-24.04-arm` (arm64) build natively in parallel.
3. **Clone upstream at that exact tag** — no fork to keep in sync. `scripts/prepare-upstream.mjs` copies a 512px PNG icon and patches the one line that selects the packager icon (fails loudly if upstream moves it).
4. **`npm ci && npm run build:prod`** — GitHub Desktop's own production build (Electron packager, webpack, native modules, bundled Git and Copilot runtime for the target architecture).
5. **`scripts/make-packages.mjs`** — produces the `.deb` (amd64/arm64) and `.rpm` (x86_64/aarch64) with `electron-installer-debian` / `electron-installer-redhat`, including the OAuth `MimeType` handlers.
6. **`scripts/make-appimage.sh`** — assembles an AppDir (binary + `AppRun` + desktop entry + icon) and builds the AppImage with `appimagetool`.
7. **Publish** — artifacts from both arches are merged into one Release tagged `v<upstream-version>-linux.<revision>`, with a combined `SHA256SUMS.txt`.
8. **Verify** — 10 container jobs (Ubuntu 24.04/22.04, Debian 12, Fedora 43 × x64/arm64, plus AppImage on both arches) install and launch the published assets.

### Reproducing locally (Ubuntu/Debian)

```bash
sudo apt-get install -y build-essential python3 fakeroot rpm curl
git clone https://github.com/desktop/desktop.git upstream --depth 1 --branch release-4.0.1
node scripts/prepare-upstream.mjs upstream
(cd upstream && npm ci && npm run build:prod)
npm install
node scripts/make-packages.mjs upstream/dist/desktop-linux-x64 release 4.0.1 v4.0.1-linux.1 x64
bash scripts/make-appimage.sh upstream/dist/desktop-linux-x64 release 4.0.1 x86_64
```

## What is (and isn't) changed

- **Changed:** a PNG icon is added under `app/static/logos/{prod,dev}/`, and the icon path expression in the packager code is made platform-aware so Linux uses that PNG. On Windows/macOS the behaviour is byte-for-byte unchanged.
- **Fixed at package time (arm64 only):** the `process-proxy` helper that npm ships as `process-proxy-linux-arm64` is actually an x86-64 binary upstream. `scripts/fix-process-proxy.mjs` detects the wrong ELF machine type after the build and recompiles the helper from process-proxy's own `native/main.c`, verifying the result is aarch64.
- **Added:** this repository's workflows, packaging scripts, AppImage builder, updater helper (`github-desktop-linux-update`), icon and README.
- **Not changed:** application source, UI, telemetry, licensing, or update behaviour.

## Known limitations

| Not covered | Why / workaround |
|---|---|
| **musl libc** (Alpine) | Electron itself does not ship musl builds; use the `gcompat` shim or a glibc distro. |
| **32-bit x86 / armhf** | Upstream Electron 44 does not ship these targets. |
| **Auto-update** | No built-in in-app updater (upstream's is Windows/macOS only). Use `github-desktop-linux-update --check` / `--install` from [Updating](#updating), or re-run the install one-liner. |
| **Headless servers** | It is a GUI app; a desktop session is required. |

## ⭐ If you enjoy this

- **[Star the repo](../../stargazers)** — stars make it easier for other Linux users to find a build that's actually current.
- **Share the [latest release](../../releases/latest)** with a colleague still stuck on v3.4 or waiting for an official Linux version.
- **Report your distro** in the [issues](../../issues) if the verified matrix doesn't cover you — real-world reports shape the next release.

## Credits & license

- [GitHub Desktop](https://github.com/desktop/desktop) © GitHub, Inc. — MIT License.
- Packaging scripts, AppImage builder and workflows in this repository — MIT License (see [LICENSE](LICENSE)).
- The unofficial-build approach follows the path paved by community forks such as `shiftkey/desktop`.
