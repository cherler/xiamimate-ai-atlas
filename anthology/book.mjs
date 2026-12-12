// The print, offline and Pages editions share one catalogue and one HTML template.
import { readFile } from 'node:fs/promises'
import { runInNewContext } from 'node:vm'
import assert from 'node:assert/strict'
import { codec } from './signature.mjs'

const read = path => readFile(new URL(path,import.meta.url),'utf8')
const pages=JSON.parse(await read('chapters.json'))
const origin = '../public/model-giants/'
const families=runInNewContext((await read(origin+'catalog.js'))+'\ngiantFamilies')
const companies={gpt:'OpenAI',deepseek:'深度求索',gemini:'Google DeepMind 谷歌',claude:'Anthropic',kimi:'月之暗面 Moonshot',qwen:'通义千问 阿里 Alibaba'}
const old=families.flatMap(f=>f.releases.map(x=>({
  key:x.id,slug:x.slug || x.id,name:f.model,maker:f.maker,category:'通用',keywords:companies[f.id]+' 语言模型 文本 原册',
  title:x.title,alt:x.alt,profile:x.profile,example:x.example,src:x.source
})))
const deck=pages.flatMap((group,chapter)=>{
  assert.equal(group.cards.length,3)
  return group.cards.map(c=>{
    c.title = c.version===c.name?c.name:c.name+(['glm','odyssey'].includes(c.key)?'-':' ')+c.version
    c.chapter=chapter
    return c
  })
})
const all=[...deck,...old]
assert.equal(pages.length,6)
assert.equal(old.length,12)
assert.equal(new Set(all.map(c=>c.key)).size,all.length)
for(const c of all) {
  assert.match(c.key,/^[a-z0-9-]+$/)
  assert(c.name&&c.maker&&c.profile&&c.example&&c.alt&&c.category)
  assert.equal(new URL(c.src).protocol,'https:')
}

const css=await read('album.css'),js=await read('album.js')
const payload=x=>JSON.stringify(x).replaceAll('<','\\u003c')
const mark='data:image/svg+xml;base64,'+(await readFile(new URL('../public/assets/brand/mark-on-dark.svg',import.meta.url))).toString('base64')
const template=(await read('album.html')).replace('@@MARK@@',()=>mark).replace('@@CSS@@',()=>css)
  .replace('@@JS@@',()=>js).replace('@@CHAPTERS@@',()=>payload(pages)).replace('@@ARCHIVE@@',()=>payload(old))

export {pages,deck,old,all,origin}
export function renderAlbum(files){
  const html=template.replace('@@FILES@@',()=>payload(files))
  assert(!/@@[A-Z]+@@/.test(html))
  return html
}
export async function inspector(){
  return (await read('inspector.html')).replace('@@CODEC@@',()=>codec.toString())
}
