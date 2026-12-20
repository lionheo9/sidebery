/* eslint no-console: off */

// Builds this fork for self-signing: node build/fork.js [revision]
//
// It changes only the build output (./addon), never the sources, so rebasing
// on a new Sidebery release has nothing to conflict with.
// The id keeps the first group of the original one (3c078156), so userChrome
// rules matching [sidebarcommand^="_3c078156"] apply to both.

import fs from 'fs/promises'
import path from 'path'
import { execSync } from 'child_process'

const ORIGINAL_ID = '3c078156-979c-498b-8990-85f7987dd929'
const FORK_ID = '3c078156-a23c-4bf3-b6a0-b0d8875736fd'
const FORK_NAME = 'Sidebery (patched)'
const ADDON = './addon'

const run = cmd => execSync(cmd, { encoding: 'utf-8', stdio: 'inherit' })

async function main() {
  const revision = process.argv[2] ?? '1'
  if (!/^[1-9]\d{0,2}$/.test(revision)) throw new Error(`Wrong revision: ${revision}`)

  await fs.rm(ADDON, { force: true, recursive: true })
  run('node ./build/all.vite.js')

  // Id, everywhere it's used
  let replaced = 0
  for (const file of await fs.readdir(ADDON, { recursive: true })) {
    if (!/\.(js|json|html)$/.test(file)) continue
    const filePath = path.join(ADDON, file)
    const content = await fs.readFile(filePath, { encoding: 'utf-8' })
    if (!content.includes(ORIGINAL_ID)) continue
    await fs.writeFile(filePath, content.replaceAll(ORIGINAL_ID, FORK_ID), { encoding: 'utf-8' })
    replaced++
  }
  if (!replaced) throw new Error('Original id is not found')

  // Version: <original version>.<revision>
  const manifestPath = path.join(ADDON, 'manifest.json')
  const manifest = JSON.parse(await fs.readFile(manifestPath, { encoding: 'utf-8' }))
  if (manifest.browser_specific_settings.gecko.id !== `{${FORK_ID}}`) throw new Error('Wrong id')
  if (!/^\d+\.\d+\.\d+$/.test(manifest.version)) {
    throw new Error(`Not a stable release: ${manifest.version}`)
  }
  manifest.version += `.${revision}`
  delete manifest.browser_specific_settings.gecko.update_url
  await fs.writeFile(manifestPath, JSON.stringify(manifest, undefined, '  ') + '\n')

  // Name
  const localesPath = path.join(ADDON, '_locales')
  for (const entry of await fs.readdir(localesPath, { withFileTypes: true })) {
    if (!entry.isDirectory()) continue
    const messagesPath = path.join(localesPath, entry.name, 'messages.json')
    const messages = JSON.parse(await fs.readFile(messagesPath, { encoding: 'utf-8' }))
    if (!messages.ExtName) continue
    messages.ExtName.message = FORK_NAME
    await fs.writeFile(messagesPath, JSON.stringify(messages))
  }

  run(
    'npx web-ext lint --self-hosted --output=json --source-dir ./addon > ./dist-lint.json || true'
  )
  const { summary } = JSON.parse(await fs.readFile('./dist-lint.json', { encoding: 'utf-8' }))
  await fs.rm('./dist-lint.json')
  if (summary.errors) throw new Error(`Linter errors: ${summary.errors}`)

  await fs.rm('./dist', { force: true, recursive: true })
  run('npx web-ext build --source-dir ./addon -a dist/ -i __tests__ --filename sidebery-fork.zip')
  // Mozilla asks for the sources of bundled code
  run('git archive --format=zip --output=dist/sources.zip HEAD')

  console.log(`\n${FORK_NAME} ${manifest.version} is ready in ./addon`)
}

main().catch(err => {
  console.error(`\n${err.message}`)
  process.exitCode = 1
})
