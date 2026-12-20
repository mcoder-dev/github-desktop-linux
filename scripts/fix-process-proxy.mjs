#!/usr/bin/env node
/**
 * Rebuilds the `process-proxy` helper when the binary shipped in the npm
 * package is not for the target architecture.
 *
 * Background: process-proxy@0.6.0 publishes `bin/process-proxy-linux-arm64` as
 * an x86-64 ELF (mislabeled), and its install script skips rebuilding because
 * the file already exists. Upstream's arm64 build therefore ends up with an
 * x64 helper. We recompile it from the package's own native/main.c.
 *
 * Usage: node scripts/fix-process-proxy.mjs <dist-dir> <upstream-dir> <x64|arm64>
 */
import { execFileSync } from 'node:child_process'
import { chmodSync, copyFileSync, existsSync, readFileSync, readdirSync, statSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'

const [distArg, upstreamArg, archArg] = process.argv.slice(2)
if (!distArg || !upstreamArg || !archArg) {
  console.error('usage: node scripts/fix-process-proxy.mjs <dist-dir> <upstream-dir> <x64|arm64>')
  process.exit(1)
}

const EM_AARCH64 = 0xb7
const EM_X86_64 = 0x3e
const expected = archArg === 'arm64' ? EM_AARCH64 : EM_X86_64

/** Reads the ELF e_machine field (little-endian, offset 18), or null if not ELF. */
function elfMachine(file) {
  const buf = readFileSync(file)
  if (buf.length < 20 || buf[0] !== 0x7f || buf[1] !== 0x45 || buf[2] !== 0x4c || buf[3] !== 0x46) {
    return null
  }
  return buf.readUInt16LE(18)
}

function findProcessProxy(dir) {
  const found = []
  for (const entry of readdirSync(dir)) {
    const full = path.join(dir, entry)
    const st = statSync(full)
    if (st.isDirectory()) found.push(...findProcessProxy(full))
    else if (entry === 'process-proxy') found.push(full)
  }
  return found
}

const distDir = path.resolve(distArg)
const upstreamDir = path.resolve(upstreamArg)
const binaries = findProcessProxy(distDir)

if (binaries.length === 0) {
  console.error(`FAIL: no process-proxy binary found under ${distDir}`)
  process.exit(1)
}

for (const bin of binaries) {
  const machine = elfMachine(bin)
  if (machine === expected) {
    console.log(`process-proxy already matches ${archArg}: ${bin}`)
    continue
  }
  console.log(`process-proxy at ${bin} is ${machine === null ? 'not ELF' : '0x' + machine.toString(16)} (want 0x${expected.toString(16)}) — rebuilding from source`)

  const candidates = [
    path.join(upstreamDir, 'node_modules', 'process-proxy', 'native', 'main.c'),
    path.join(upstreamDir, 'app', 'node_modules', 'process-proxy', 'native', 'main.c'),
  ]
  const source = candidates.find(p => existsSync(p))
  if (!source) {
    console.error(`FAIL: process-proxy/native/main.c not found in upstream (looked in: ${candidates.join(', ')})`)
    process.exit(1)
  }
  console.log(`compiling ${source}`)
  const tmpOut = path.join(tmpdir(), `process-proxy-${process.pid}`)
  try {
    execFileSync('cc', ['-O2', '-o', tmpOut, source], { stdio: 'inherit' })
    const built = elfMachine(tmpOut)
    if (built !== expected) {
      console.error(`FAIL: rebuilt process-proxy is 0x${built?.toString(16)} (want 0x${expected.toString(16)})`)
      process.exit(1)
    }
    copyFileSync(tmpOut, bin)
    chmodSync(bin, 0o755)
    console.log(`rebuilt process-proxy for ${archArg}: ${bin}`)
  } finally {
    rmSync(tmpOut, { force: true })
  }
}
