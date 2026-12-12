import { creator, terms, exportMarked } from './signature.mjs'
import { readFile, writeFile, mkdir, copyFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { resolve, join } from 'node:path'
import { pages, deck, old, all, origin, renderAlbum, inspector } from './book.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'

const dest = resolve(process.argv[2] || fileURLToPath(new URL('../dist/anthology',import.meta.url)))
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const read = f => readFile(f,'utf8')
const embedded = async (f,mime) => 'data:image/'+mime+';base64,'+(await readFile(f)).toString('base64')
const markup = s => s.replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const out=path=>join(dest,path)
await mkdir(out('cards'),{recursive:true})
const printCss=await read('print.css')
const onFace={seedance:'字节跳动',kling:'快手 · 可灵',h3:'海螺 · 视频',glm:'智谱',lucy:'Decart',avatar:'HeyGen',eleven:'ElevenLabs',pixverse:'爱诗科技',grok:'xAI',hunyuan:'腾讯 · 混元',genie:'Google DeepMind',weather:'Google DeepMind'}
const printPaths={}
const jpeg=(key,side)=>'cards/'+key+'-'+side+'.jpg'
async function render(page,card) {
  const {name,key,version,maker,skill,profile,example,paper,ink,crop}=card
  const img=await embedded('art/'+key+'.webp','webp')
  const frontName=name
  const credit=onFace[key]?'<span class="brandline">'+markup(onFace[key])+'</span>':''
  const ver=version===name?maker:version
  const logoSize=({weather:9.6,hunyuan:9.9,odyssey:10.4,seedance:10.65})[key]||11.2
  const foot='<strong>'+markup(frontName)+'</strong><span class="version">'+credit+markup(ver)+'</span>'
  const tpl='<!doctype html><html lang="zh-CN"><meta charset="utf-8"><style>'+printCss+'</style>'+
    '<body class="print"><article class="entry" data-key="'+key+'" style="--paper:'+paper+';--ink:'+ink+';--crop:'+crop+';--logo:'+logoSize+'cqw">'+
    '<div class="plate front"><div class="art"><img src="'+img+'"></div><div class="foot">'+foot+'</div></div>'+
    '<div class="plate back"><div class="maker"><b>'+markup(skill)+'</b><span>'+markup(maker)+'</span></div>'+
    '<img class="slice" src="'+img+'"><div class="head"><strong>'+markup(frontName)+'</strong><span class="version">'+(version===name?'':markup(ver))+'</span></div>'+
    '<div class="copy">'+markup(profile)+'</div><div class="example"><b>用法举例</b><span>'+markup(example)+'</span></div></div></article></body></html>'
  await page.setContent(tpl,{waitUntil:'load'})
  await page.evaluate(async()=>{await document.fonts.ready; await Promise.all([...document.images].map(img=>img.decode()))})
  const issues=await page.evaluate(()=>[...document.querySelectorAll('.plate,.foot,.maker,.head,.copy,.example')].filter(x=>x.scrollHeight>x.clientHeight+1||x.scrollWidth>x.clientWidth+1).map(x=>[x.className,x.scrollHeight,x.clientHeight,x.scrollWidth,x.clientWidth]))
  assert.deepEqual(issues,[],key+': '+issues.join(', '))
  for(const side of ['front','back']){
    const png=await page.locator('.'+side).screenshot({type:'png'})
    await exportMarked(png,out(jpeg(key,side)))
  }
}
if(!process.argv.includes('--reuse')){
  const browser=await chromium.launch(process.env.PANTHEON_CHROMIUM?{}:{channel:'chrome'})
  try{
    const page=await browser.newPage({viewport:{width:360,height:1080},deviceScaleFactor:3})
    for(const card of deck)await render(page,card)
  } finally {await browser.close()}
}
for(const card of old)for(const side of ['front','back']) {
  const path=jpeg(card.key,side)
  if(!process.argv.includes('--reuse'))await exportMarked(origin+path,out(path))
}
const inline={}
for(const {key} of all){
  inline[key]={}
  printPaths[key]={}
  for(const side of ['front','back']){
    const path=jpeg(key,side)
    printPaths[key][side]=path
    inline[key][side]=await embedded(out(path),'jpeg')
  }
}
for(const [name,files] of [['index.html',inline],['web.html',printPaths]]) {
  await writeFile(out(name),renderAlbum(files))
}
const license=await read('卡图授权说明.md')
await writeFile(out('卡图授权说明.md'),license)
for(const name of ['LICENSE','NOTICE','LICENSING.md'])await copyFile('../'+name,out(name))
await writeFile(out('水印检测.html'),await inspector())
const notes=['# AI 诸神 · 纸鹤东飞','[离线卡册](index.html)　·　[轻量网页版](web.html)','','## 作品索引','',terms,'','[水印检测](水印检测.html) · [卡图授权说明](卡图授权说明.md)','','署名　'+creator,'',
  '六组三联画的 18 幅插图由内置 ImageGen 分别绘制。每组沿用同一个小物件或人物，比喻模型的用途。背面的情景是用法示例。研究预览的访问资格以厂商说明为准。以下保留各版的资料入口。前五组为本次新增，《红色列车》更新了两幅。六组三联画按 2026-12-13 能查到的官方主版本编排，速度或价格不同的同代变体不另设卡。原册 12 张保留历史型号。所有导出图带固定署名。','']
for(const group of [...pages,{title:'初代巨像',story:'原册的六个家族与十二个版本，沿用原始印刷图和资料链接。',cards:old}]) {
  notes.push('## '+group.title,'',group.story,'')
  for(const c of group.cards)notes.push('- **'+c.title+'**　'+c.maker+'　[卡面]('+printPaths[c.key].front+') · [卡背]('+printPaths[c.key].back+') · [资料出处]('+c.src+')')
  notes.push('')
}
await writeFile(out('作品索引.md'),notes.join('\n'))
console.log('Built',pages.length,'triptychs and',all.length,'reversible cards in',dest)
