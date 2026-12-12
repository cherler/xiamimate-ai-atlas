import {creator,detect} from './signature.mjs'
import sharp from 'sharp'
import {chromium} from 'playwright'
import {readFile, readdir} from 'node:fs/promises'
import {pathToFileURL,fileURLToPath} from 'node:url'
import {join,resolve} from 'node:path'
import {createHash} from 'node:crypto'
import assert from 'node:assert/strict'

const dest=resolve(process.argv[2]||fileURLToPath(new URL('../dist/anthology',import.meta.url)))
const archive=fileURLToPath(new URL('../public/model-giants/cards',import.meta.url))
const chapters=JSON.parse(await readFile(new URL('./chapters.json',import.meta.url)))
const ids=chapters.flatMap(g=>g.cards.map(c=>c.key))
const jpeg=(k,s)=>join(dest,'cards',k+'-'+s+'.jpg')
const checksum=buffer=>createHash('sha256').update(buffer).digest('hex')
assert.equal(new Set(ids).size,18)
assert.equal(new Set(await Promise.all(ids.map(async id=>checksum(await readFile(jpeg(id,'front')))))).size,18)
for(const file of await readdir(archive)){
  if(!file.endsWith('.jpg'))continue
  const source=await sharp(join(archive,file)).removeAlpha().raw().toBuffer()
  const signed=await sharp(join(dest,'cards',file)).removeAlpha().raw().toBuffer()
  assert.equal(source.length,signed.length)
  let delta=0
  for(let i=0;i<source.length;i++)delta+=Math.abs(source[i]-signed[i])
  assert(delta/source.length<3,file+' differs from original artwork')
  assert.equal((await detect(join(dest,'cards',file))).label,creator)
}
const browser=await chromium.launch(process.env.PANTHEON_CHROMIUM?{}:{channel:'chrome'})
const errors=[]
async function load(width,height,name='index.html',fragment='',motion=false){
  const phone=width<=820
  const p=await browser.newPage({viewport:{width,height},isMobile:phone,hasTouch:phone,reducedMotion:motion?'no-preference':'reduce'})
  p.on('pageerror',e=>errors.push(e.message))
  p.on('requestfailed',r=>errors.push('failed '+r.url().slice(0,80)))
  p.on('request',r=>{if(r.url().startsWith('http')||name==='index.html'&&r.url().startsWith('file:')&&!r.url().includes('index.html'))errors.push(r.url().slice(0,120))})
  p.setDefaultTimeout(8000)
  await p.goto(pathToFileURL(join(dest,name)).href+fragment)
  await p.locator('.piece').first().waitFor()
  return p
}
async function swipe(p,from,to,y){
  const session=await p.context().newCDPSession(p)
  const send=(type,x)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:x==null?[]:[{x,y}]})
  await send('touchStart',from)
  for(let i=1;i<=14;i++){await send('touchMove',from+(to-from)*i/14);await p.waitForTimeout(20)}
  await send('touchEnd')
  await p.waitForTimeout(590)
  await session.detach()
}
async function download(p,locator,path){
  // Space the download clicks so Chrome does not rate-limit a burst.
  await p.waitForTimeout(160)
  const [dl]=await Promise.all([p.waitForEvent('download'),locator.click()]).catch(e=>{throw new Error(path+' '+e.message)})
  assert.equal(checksum(await readFile(await dl.path())),checksum(await readFile(path)))
  await dl.delete()
}
async function exercise(width,height){
  const p=await load(width,height)
  const phone=width<=820
  assert.equal(await p.locator('#play').getAttribute('aria-label'),'播放动效')
  await p.click('#play')
  assert.equal(await p.locator('#play').getAttribute('aria-label'),'暂停动效')
  await p.click('#play')
  for(const [chapter,group] of chapters.entries()){
    assert.equal(await p.locator('#title').innerText(),group.title)
    assert.equal(await p.locator('.piece').count(),3)
    assert(await p.evaluate(()=>document.body.scrollWidth<=innerWidth && document.querySelector('.mast').scrollWidth<=innerWidth))
    await p.click('#flip')
    assert.equal(await p.locator('.piece.backup').count(),3)
    await p.click('#flip')
    for(const [j,c] of group.cards.entries()){
      const holder=p.locator('.entry').nth(j),piece=holder.locator('.piece')
      if(phone){
        await p.locator('.station').nth(j).tap()
        await p.waitForTimeout(70)
        const r=await piece.boundingBox()
        assert(Math.abs(r.x+r.width/2-width/2)<3,'align '+c.key+' '+width)
      }
      assert.equal(await piece.getAttribute('data-key'),c.key)
      assert.equal(await holder.locator('.source').getAttribute('href'),c.src)
      for(const side of ['front','back']){
        assert.equal(await holder.locator('.source').isVisible(),side==='back')
        assert.equal(await piece.getAttribute('aria-pressed'),String(side==='back'))
        assert(await piece.locator('.'+side+' img').evaluate(async img=>{await img.decode();return img.naturalWidth===1080&&img.naturalHeight===1620}))
        if(width===1440||width===390&&chapter===0)await download(p,holder.locator('.save'),jpeg(c.key,side))
        await piece.click()
      }
    }
    if(phone&&chapter===0){
      await swipe(p,35,width-26,Math.floor(height*.43))
      assert.notEqual(await p.locator('.entry.current button').first().getAttribute('data-key'),group.cards[2].key)
    }
    await p.click('#later')
  }
  await p.click('.credits .rightsLink')
  assert.match(await p.locator('#rights').innerText(),/cherler（虾米伙伴）/)
  await p.keyboard.press('Escape')
  await p.click('#about')
  assert(await p.locator('#story').isVisible())
  await p.keyboard.press('Escape')
  await p.click('#openShelf')
  assert.equal(await p.locator('#library button').count(),30)
  assert(await p.locator('#filters').evaluate(el=>el.scrollWidth<=el.clientWidth+1),'filter width '+width)
  const keys=()=>p.locator('#library button').evaluateAll(items=>items.map(i=>i.dataset.key))
  const list=await keys()
  assert.equal(new Set(list).size,30)
  const queries={'字节跳动':['seedance'],'海螺':['h3'],'miniMAX':['h3','minimax'],'智谱':['glm'],'GLM-5.4':['glm'],'实时视频':['lucy','pixverse','odyssey'],'Decart':['lucy'],'odyssey':['odyssey'],'爱诗':['pixverse'],'可灵':['kling'],'你没有这张牌':[]}
  for(const [term,expected] of Object.entries(queries)){
    await p.fill('#search',term)
    assert.deepEqual(await keys(),expected,term)
  }
  await p.click('#clear')
  await p.getByRole('button',{name:'实时',exact:true}).click()
  assert.deepEqual(await keys(),['lucy','pixverse','odyssey','genie'])
  await p.fill('#search','Decart')
  assert.deepEqual(await keys(),['lucy'])
  await p.fill('#search','')
  await p.locator('#filters button').first().click()
  await p.locator('#library button').first().click()
  if(phone){
    await swipe(p,width-34,32,Math.floor(height*.5))
    assert.equal(await p.locator('#enlarged').getAttribute('data-key'),'h3')
    await p.click('#prev')
  }
  for(const k of list){
    const button=p.locator('#enlarged')
    assert.equal(await button.getAttribute('data-key'),k)
    assert.match(await p.locator('#direct').getAttribute('href'),/^https:\/\//)
    for(const side of ['front','back']){
      assert.equal(await button.getAttribute('aria-pressed'),String(side==='back'))
      assert(await button.locator('.'+side+' img').evaluate(async img=>{await img.decode();return img.naturalWidth>0&&img.naturalHeight>0}))
      if(width===1440)await download(p,p.locator('#getFile'),jpeg(k,side))
      if(side==='front')await button.click()
    }
    if(phone)await p.click('#next')
    else await p.keyboard.press('ArrowRight')
  }
  await p.keyboard.press('Escape')
  assert(await p.locator('#library').isVisible())
  await p.fill('#search','智谱')
  await p.click('#library button')
  await p.click('#toStage')
  assert.equal(await p.locator('#title').innerText(),'星图之夜')
  if(phone)assert.equal(await p.locator('.entry.current .piece').getAttribute('data-key'),'glm')
  await p.close()
  console.log(width+' x '+height+' passed')
}
try{
  await Promise.all([[1440,940],[390,844]].map(size=>exercise(...size)))
  await Promise.all([[1280,800],[320,640]].map(size=>exercise(...size)))
  const p=await load(1366,768,'web.html','#lucy',true)
  assert.equal(await p.locator('h1').innerText(),'海市蜃楼')
  assert.equal(await p.locator('#play').getAttribute('aria-label'),'暂停动效')
  await p.locator('.piece').first().click()
  await p.waitForTimeout(740)
  assert.equal(await p.locator('.piece').first().getAttribute('aria-pressed'),'true')
  await p.keyboard.press('PageDown')
  assert.equal(await p.locator('h1').innerText(),'星图之夜')
  await p.click('#chapters button:nth-child(5)')
  assert.equal(await p.locator('h1').innerText(),'风暴归途')
  await p.close()
  assert.deepEqual(errors,[])
  console.log('PASS. 30 cards, six chapters, independent and embedded editions, old artwork, sources, downloads, search, touch and keyboard.')
}finally{await browser.close()}
