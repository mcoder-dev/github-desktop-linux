#!/usr/bin/env node
/**
 * Prepares a checkout of upstream desktop/desktop for Linux packaging.
 *
 * GitHub Desktop's build scripts already contain almost everything needed on
 * Linux (Electron, cross-platform entry points, `desktop` executable name, a
 * Linux branch in script/run.ts and script/dist-info.ts). The only hard gaps:
 *
 *   1. The packager icon path points at `icon-logo` (an ICO / macOS catalog
 *      with no extension). On Linux @electron/packager needs a PNG.
 *   2. There is no Linux icon asset in the upstream tree.
 *
 * This script is idempotent and fails loudly if the anchor text it expects
 * is missing, so a future upstream refactor is caught at build time.
 *
 * Usage: node scripts/prepare-upstream.mjs <path-to-upstream-checkout>
 */
import { readFile, writeFile, copyFile, access } from 'node:fs/promises'
import path from 'node:path'

const root = path.resolve(process.argv[2] ?? 'upstream')
const here = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'))
const iconSource = path.resolve(here, '..', 'assets', 'icon512.png')

const exists = async p => {
  try {
    await access(p)
    return true
  } catch {
    return false
  }
}

const fail = msg => {
  console.error(`\n[prepare-upstream] ERROR: ${msg}`)
  process.exit(1)
}

if (!(await exists(path.join(root, 'package.json')))) {
  fail(`No upstream checkout at ${root}. Clone desktop/desktop there first.`)
}

// 1. Install the Linux PNG icon next to the macOS/Windows crops.
const iconTargets = [
  path.join(root, 'app', 'static', 'logos', 'prod', 'icon-logo.png'),
  path.join(root, 'app', 'static', 'logos', 'dev', 'icon-logo.png'),
]
for (const target of iconTargets) {
  await copyFile(iconSource, target)
  console.log(`copied icon -> ${path.relative(root, target)}`)
}

// 2. Point the packager at the PNG on Linux.
const iconPatch = {
  from: `process.platform === 'darwin' ? 'icon-logo-legacy.icns' : 'icon-logo'`,
  to: `process.platform === 'darwin' ? 'icon-logo-legacy.icns' : process.platform === 'linux' ? 'icon-logo.png' : 'icon-logo'`,
}

// script/build.ts is used by release-4.0.1 (packager path).
// script/forge-assets.ts is used by development / newer releases (Forge path).
for (const rel of ['script/build.ts', 'script/forge-assets.ts']) {
  const file = path.join(root, rel)
  if (!(await exists(file))) {
    console.log(`skip (not present in this upstream version): ${rel}`)
    continue
  }
  const text = await readFile(file, 'utf8')
  if (text.includes(iconPatch.to)) {
    console.log(`already patched: ${rel}`)
    continue
  }
  if (!text.includes(iconPatch.from)) {
    fail(
      `Anchor not found in ${rel}. Upstream changed the packager icon code; update scripts/prepare-upstream.mjs.`
    )
  }
  await writeFile(file, text.replace(iconPatch.from, iconPatch.to))
  console.log(`patched: ${rel} (Linux icon -> icon-logo.png)`)
}

console.log('[prepare-upstream] done')
