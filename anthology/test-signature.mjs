import {chromium} from 'playwright'
import {join,resolve,relative,basename} from 'node:path'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {readFile,readdir,writeFile} from 'node:fs/promises'
import {createHash} from 'node:crypto'
import {creator,detect} from './signature.mjs'
import assert from 'node:assert/strict'
import sharp from 'sharp'
const dir=resolve(process.argv[2]||fileURLToPath(new URL('../dist/anthology',import.meta.url)))
const list=async path=>(await readdir(path)).filter(name=>/\.(jpe?g|webp|png)$/i.test(name)).map(name=>join(path,name))
const paths=await readdir(dir)
const cards=await list(join(dir,'cards'))
const originals=paths.includes('originals')?await list(join(dir,'originals')):[]
const plates=await list(fileURLToPath(new URL('art',import.meta.url)))
const controls=await list(fileURLToPath(new URL('../public/model-giants/cards',import.meta.url)))
const assets=[...cards,...originals,...await list(dir)]
assert.equal(cards.length,60)
assert.equal(plates.length,18)
const manifest=[],recompressed=[]
for(const file of [...assets,...plates]){
  const bytes=await readFile(file)
  const sig=await detect(bytes)
  assert.equal(sig.label,creator,file)
  const {xmp,width,height}=await sharp(bytes).metadata()
  assert(xmp?.toString().includes(creator),file)
  if(cards.includes(file)){
    const prior=controls.find(c=>basename(c)===basename(file))
    const before=prior?await sharp(prior).metadata():{width:1080,height:1620}
    assert.deepEqual([width,height],[before.width,before.height])
  }
  if(originals.includes(file)||plates.includes(file))assert.deepEqual([width,height],[1086,1448])
  if(plates.includes(file))continue
  const hash=createHash('sha256').update(bytes).digest('hex')
  manifest.push(hash+'  '+relative(dir,file))
  const stripped=await sharp(bytes).jpeg({quality:80}).toBuffer()
  assert(!(await sharp(stripped).metadata()).xmp)
  const check=await detect(stripped)
  if(check.label===creator)recompressed.push(file)
  else console.warn('After re-encoding',file)
}
for(const file of controls)assert.equal((await detect(file)).label,null)
console.log('Decoded',assets.length,'exports and',plates.length,'WebP originals. Q80, metadata removed:',recompressed.length,'/',assets.length,'Negative controls:',controls.length)
await writeFile(join(dir,'SHA256SUMS.txt'),manifest.join('\n')+'\n')
const browser=await chromium.launch(process.env.PANTHEON_CHROMIUM?{}:{channel:'chrome'})
try{
  const p=await browser.newPage()
  const errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('request',r=>{if(r.url().startsWith('http'))errors.push('Network access')})
  await p.goto(pathToFileURL(join(dir,'水印检测.html')).href)
  await p.setInputFiles('#files',[...assets,...controls])
  await p.waitForFunction(n=>document.querySelectorAll('li').length===n,assets.length+controls.length,{timeout:60000})
  assert.deepEqual(errors,[])
  const labels=await p.locator('li b').allTextContents()
  assert(labels.slice(0,assets.length).every(s=>s===creator))
  assert(labels.slice(assets.length).every(s=>s==='未检出有效标记'))
  console.log('Offline inspector:',await p.locator('#out').innerText())
}finally{await browser.close()}
