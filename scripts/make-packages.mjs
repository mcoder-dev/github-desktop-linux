#!/usr/bin/env node
/**
 * Turns the packaged Linux app directory produced by `npm run build:prod`
 * into installable .deb and .rpm packages.
 *
 * Usage:
 *   node scripts/make-packages.mjs <src-dir> <out-dir> <version> <release-tag>
 *
 * Example:
 *   node scripts/make-packages.mjs upstream/dist/desktop-linux-x64 release 4.0.1 v4.0.1-linux.1
 */
import { mkdir, readdir, stat, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import { createReadStream } from 'node:fs'
import path from 'node:path'

const [srcArg, outArg, versionArg, tagArg] = process.argv.slice(2)
if (!srcArg || !outArg) {
  console.error('usage: node scripts/make-packages.mjs <src-dir> <out-dir> <version> <release-tag>')
  process.exit(1)
}

const here = path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1'))
const root = path.resolve(here, '..')
const srcDir = path.resolve(srcArg)
const outDir = path.resolve(outArg)
const icon = path.join(root, 'assets', 'icon512.png')

const REPO_URL = 'https://github.com/mcoder-dev/github-desktop-linux'
const MAINTAINER = 'mcoder-dev <207921092+mcoder-dev@users.noreply.github.com>'

const { default: debianInstaller } = await import('electron-installer-debian')
const { default: redhatInstaller } = await import('electron-installer-redhat')

const version = versionArg || '0.0.0'
await mkdir(outDir, { recursive: true })

const common = {
  src: srcDir,
  dest: outDir,
  name: 'github-desktop-linux',
  productName: 'GitHub Desktop',
  genericName: 'GitHub Desktop',
  bin: 'desktop',
  icon,
  categories: ['Development', 'RevisionControl'],
  // Registers the OAuth callback schemes so "Sign in with your browser" works on Linux.
  mimeType: [
    'x-scheme-handler/x-github-client',
    'x-scheme-handler/x-github-desktop-auth',
    'x-scheme-handler/github-mac',
  ],
  homepage: REPO_URL,
  maintainer: MAINTAINER,
  license: 'MIT',
  description:
    'Unofficial Linux build of GitHub Desktop — simple collaboration from your desktop (MIT-licensed upstream source).',
}

console.log(`\n=== Building .deb (${version}) ===`)
await debianInstaller({
  ...common,
  arch: 'amd64',
  section: 'vcs',
  depends: ['libsecret-1-0', 'libnotify4'],
})

console.log(`\n=== Building .rpm (${version}) ===`)
await redhatInstaller({
  ...common,
  arch: 'x86_64',
  requires: ['libsecret'],
})

// Write SHA256SUMS for all packages in the release directory.
const files = (await readdir(outDir))
  .filter(f => /\.(deb|rpm|tar\.gz|zip)$/.test(f))
  .sort()

const lines = []
for (const f of files) {
  const full = path.join(outDir, f)
  const st = await stat(full)
  if (!st.isFile()) continue
  const hash = await new Promise((resolve, reject) => {
    const h = createHash('sha256')
    createReadStream(full)
      .on('data', d => h.update(d))
      .on('end', () => resolve(h.digest('hex')))
      .on('error', reject)
  })
  lines.push(`${hash}  ${f}`)
}
await writeFile(path.join(outDir, 'SHA256SUMS.txt'), lines.join('\n') + '\n')
console.log('\n=== Packages ===')
console.log(lines.join('\n'))

if (tagArg) console.log(`\nRelease tag: ${tagArg}`)
