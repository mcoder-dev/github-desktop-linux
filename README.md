# github-desktop-linux

[![Build & verify](https://img.shields.io/github/actions/workflow/status/mcoder-dev/github-desktop-linux/linux.yml?label=build%20%26%20verify)](../../actions/workflows/linux.yml)
[![Latest release](https://img.shields.io/github/v/release/mcoder-dev/github-desktop-linux?label=latest&color=2ea44f)](../../releases/latest)
[![Downloads](https://img.shields.io/github/downloads/mcoder-dev/github-desktop-linux/total)](../../releases)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Unofficial](https://img.shields.io/badge/status-unofficial-orange)](../../releases/latest)

**Day-one Linux packages (`.deb`, `.rpm`, portable `.tar.gz`) for [GitHub Desktop](https://github.com/desktop/desktop) — rebuilt automatically from every upstream release.**

> [!IMPORTANT]
> This is a community project and is **not affiliated with, or endorsed by, GitHub, Inc.**
> GitHub Desktop is MIT-licensed; this repository only adds Linux packaging on top of the unmodified upstream source.

## Install in 10 seconds

Pick your distro. The copy-paste commands always grab the **latest** release:

**Debian · Ubuntu · Mint · Pop!_OS** (x64)
```bash
cd /tmp && url=$(curl -fsSL https://api.github.com/repos/mcoder-dev/github-desktop-linux/releases/latest | grep -oE 'https://[^"]*_amd64\.deb' | head -1) && curl -fsSLO "$url" && sudo apt install -y ./github-desktop-linux_*.deb
```

**Fedora · RHEL · openSUSE** (x86_64)
```bash
cd /tmp && url=$(curl -fsSL https://api.github.com/repos/mcoder-dev/github-desktop-linux/releases/latest | grep -oE 'https://[^"]*\.x86_64\.rpm' | head -1) && sudo dnf install -y "$url"
```

**Any x64 Linux — no install needed**
```bash
cd /tmp && url=$(curl -fsSL https://api.github.com/repos/mcoder-dev/github-desktop-linux/releases/latest | grep -oE 'https://[^"]*x64\.tar\.gz' | head -1) && curl -fsSLO "$url" && tar -xzf github-desktop-linux-*-x64.tar.gz && ./desktop-linux-x64/desktop
```

Prefer manual downloads? Grab the files from the [**Releases page**](../../releases/latest) and verify them with `SHA256SUMS.txt` (`sha256sum -c SHA256SUMS.txt`).

| Distro | File | Manual install |
|---|---|---|
| Debian, Ubuntu, Mint, Pop!_OS | `github-desktop-linux_<version>_amd64.deb` | `sudo apt install ./github-desktop-linux_<version>_amd64.deb` |
| Fedora, RHEL, openSUSE | `github-desktop-linux-<version>-1.x86_64.rpm` | `sudo dnf install ./github-desktop-linux-<version>-1.x86_64.rpm` |
| Any x64 Linux | `github-desktop-linux-<version>-x64.tar.gz` | `tar -xzf … && ./desktop-linux-x64/desktop` |

> **Found this useful?** [⭐ Star the repo](../../stargazers) — it's the only way other Linux users find current builds.

### First-run tips

- **Sign in:** the app uses your system keyring via `libsecret` (GNOME Keyring / KWallet). Install `gnome-keyring` or `kwallet` if not present. Alternatively choose the browser-based OAuth flow, or sign in with a Personal Access Token.
- **Git:** Desktop bundles its own Git (dugite), so a system Git is optional.
- **Tray / notifications:** install `libnotify` (usually already there).

## Verified on every release

Each release is installed and smoke-tested in clean containers of:

| Distro | Package | What is checked |
|---|---|---|
| Ubuntu 24.04 | `.deb` | installs, package version, all shared libraries resolved, app launches under Xvfb |
| Ubuntu 22.04 | `.deb` | same |
| Debian 12 (bookworm) | `.deb` | same |
| Fedora 43 | `.rpm` | same |

The checks run in the [`verify` job](../../actions/workflows/linux.yml) of every build, and the results are recorded in the Actions job summary. Status badge at the top of this page reflects both build and verification.

## Why this exists

GitHub Desktop is Electron-based and already ships most of its Linux plumbing, but GitHub has marked Linux support **not planned** ([desktop/desktop#1525](https://github.com/desktop/desktop/issues/1525), 4,860+ 👍). Official releases contain only Windows and macOS assets.

Existing community builds lag badly behind upstream (the fork the upstream README points to last shipped v3.4 in Feb 2025). This repository packages the **latest upstream release, within minutes of it being published**.

## How it works

Everything is built in the open by GitHub Actions on `ubuntu-24.04` (see [`.github/workflows/linux.yml`](.github/workflows/linux.yml)):

1. **Resolve the newest upstream release** — manual dispatch or the daily schedule picks the latest stable `desktop/desktop` tag (or a tag you specify).
2. **Clone upstream at that exact tag** — no fork to keep in sync.
3. **`scripts/prepare-upstream.mjs`** — copies a 512px PNG icon into the upstream tree and patches the one line in `script/build.ts` / `script/forge-assets.ts` that selects the packager icon, so Linux gets `icon-logo.png` instead of the extension-less icon path. Fails loudly if upstream moves that code.
4. **`npm ci && npm run build:prod`** — GitHub Desktop's own production build (Electron packager, webpack, native modules).
5. **`scripts/make-packages.mjs`** — wraps the packaged folder with `electron-installer-debian` and `electron-installer-redhat` to produce the `.deb` and `.rpm`, plus `SHA256SUMS.txt`; the same folder is tarred as a portable `.tar.gz`.
6. **Publish** — artifacts are uploaded to Actions and attached to a GitHub Release tagged `v<upstream-version>-linux.<revision>`.
7. **`verify` job** — downloads the published packages and runs [`scripts/verify-install.sh`](scripts/verify-install.sh) inside Ubuntu 24.04, Ubuntu 22.04, Debian 12 and Fedora 43 containers.

### Reproducing locally (Ubuntu/Debian)

```bash
sudo apt-get install -y build-essential python3 fakeroot rpm
git clone https://github.com/desktop/desktop.git upstream --depth 1 --branch release-4.0.1
node scripts/prepare-upstream.mjs upstream
(cd upstream && npm ci && npm run build:prod)
npm install
node scripts/make-packages.mjs upstream/dist/desktop-linux-x64 release 4.0.1
```

## What is (and isn't) changed

- **Changed:** a PNG icon is added under `app/static/logos/{prod,dev}/`, and the icon path expression in the packager code is made platform-aware so Linux uses that PNG. On Windows/macOS the behaviour is byte-for-byte unchanged.
- **Added:** this repository's workflow, packaging scripts, icon and README.
- **Not changed:** application source, UI, update behaviour (updates are not wired to this repo; re-download releases), telemetry, or licensing.

## Roadmap / not included (yet)

- **AppImage / Flatpak**: not produced currently. `electron-installer-debian`/`redhat` cover the two largest package formats; an AppImage target could be added with `appimagetool` if there is demand.
- **arm64**: only `x64` is built for now because upstream's bundled native binaries for Linux arm64 are not verified in CI.
- **Auto-update feed**: GitHub Desktop's own updater is Windows/macOS only; this project relies on GitHub Releases.

## ⭐ If you enjoy this

- **[Star the repo](../../stargazers)** — stars make it easier for other Linux users to find a build that's actually current.
- **Share the [latest release](../../releases/latest)** with a colleague still stuck on v3.4 or waiting for an official Linux version.
- **Report your distro** in the [issues](../../issues) if the verified matrix doesn't cover you — real-world reports are what make the next release better.

## Credits & license

- [GitHub Desktop](https://github.com/desktop/desktop) © GitHub, Inc. — MIT License.
- Packaging scripts and workflow in this repository — MIT License (see [LICENSE](LICENSE)).
- The unofficial-build approach follows the path paved by community forks such as `shiftkey/desktop`.
