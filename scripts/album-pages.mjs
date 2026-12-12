// Publish only approved, signed prints. CI must not re-typeset them with different fonts.
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile, writeFile, readdir, rm, mkdir } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { BASE_PATH } from '../site.config.mjs'
import { all, renderAlbum, inspector } from '../anthology/book.mjs'
import { creator, detect } from '../anthology/signature.mjs'

const mode = process.argv[2]
assert(['build','check'].includes(mode), 'Expected build or check')
assert.match(BASE_PATH, /^(\/[\w-]+)*$/)
const expected = new Set()
async function publish(path, content) {
  const bytes = Buffer.from(content)
  const output = join('out', path)
  if (mode === 'build') {
    await mkdir(dirname(output), {recursive:true})
    await writeFile(output, bytes)
  }
  assert(bytes.length && bytes.equals(await readFile(output)), 'Mismatched ' + path)
  expected.add(path)
}

if (mode === 'build') await rm('out', {recursive:true, force:true})
const files = {}
const hashes = new Set()
for (const {key} of all) {
  files[key] = {}
  for (const side of ['front', 'back']) {
    const name = key + '-' + side + '.jpg'
    const path = 'model-giants/cards/' + name
    const bytes = await readFile('anthology/prints/' + name)
    const hash = createHash('sha256').update(bytes).digest('hex')
    assert.equal((await detect(bytes)).label, creator, 'Missing attribution on ' + name)
    assert(!hashes.has(hash), 'Repeated card image ' + name)
    hashes.add(hash)
    await publish(path, bytes)
    files[key][side] = path + '?v=' + hash.slice(0,12)
  }
}
assert.equal(hashes.size, 60)
const head = [
  '<link rel="icon" href="./favicon.svg" type="image/svg+xml">',
  '<link rel="icon" href="./assets/brand/favicon-32.png" sizes="32x32">',
  '<link rel="apple-touch-icon" href="./assets/brand/apple-touch-icon.png">',
  '<link rel="preload" as="image" href="' + files.seedance.front + '">'
].join('\n')
const landing = renderAlbum(files).replace('</head>', head + '\n</head>')
assert(landing.includes('纸鹤东飞') && landing.includes('Seedance') && landing.includes(creator))
assert(!/atlas-library|资料 Atlas|data:image\/jpeg|file:\/\/|\/Users\//.test(landing))
await publish('index.html', landing)
await publish('model-giants.html', landing)
await publish('404.html', '<!doctype html><html lang="zh-CN"><meta charset="utf-8"><title>AI 诸神</title>' +
  '<meta http-equiv="refresh" content="0;url=' + BASE_PATH + '/"><a href="' + BASE_PATH + '/">打开 AI 诸神卡册</a></html>')
await publish('verify.html', await inspector())
await publish('card-license.md', await readFile('anthology/卡图授权说明.md'))
for (const path of ['assets/brand/apple-touch-icon.png','assets/brand/favicon-32.png','favicon.svg']) {
  await publish(path, await readFile('public/' + path))
}
for (const path of ['LICENSE','NOTICE','LICENSING.md']) await publish(path, await readFile(path))
for (const entry of await readdir('out', {recursive:true,withFileTypes:true})) {
  if (entry.isDirectory()) continue
  const path = join(entry.parentPath, entry.name).replaceAll('\\','/').replace(/^out\//,'')
  assert(entry.isFile() && (expected.has(path) || path === '.nojekyll'), 'Unexpected file ' + path)
}
console.log('Verified 30 cards, 60 distinct signed prints, permission notice, inspector and legacy entry.')
