import {chromium} from 'playwright'
import {pathToFileURL,fileURLToPath} from 'node:url'
import {join,resolve} from 'node:path'
import {exportMarked} from './signature.mjs'
const output=resolve(process.argv[2]||fileURLToPath(new URL('../dist/anthology',import.meta.url)))
const browser=await chromium.launch(process.env.PANTHEON_CHROMIUM?{}:{channel:'chrome'})
try{
  const save=async (p,name)=>{
    await p.waitForTimeout(150)
    await p.evaluate(()=>Promise.all([...document.images].filter(x=>x.src).map(img=>img.decode())))
    await exportMarked(await p.screenshot({type:'png'}),join(output,name+'.jpg'))
  }
  const page=await browser.newPage({viewport:{width:1440,height:940},reducedMotion:'reduce'})
  await page.goto(pathToFileURL(join(output,'web.html')).href)
  await page.click('#play')
  for(let i=0;i<6;i++){
    const name=await page.locator('h1').innerText()
    await save(page,name)
    await page.click('#flip')
    await save(page,name+'背面')
    await page.click('#later')
  }
  await page.setViewportSize({width:1340,height:1850})
  await page.click('#openShelf')
  await page.locator('#library img').evaluateAll(imgs=>Promise.all(imgs.map(img=>{img.loading='eager';return img.decode()})))
  await page.setViewportSize({width:1340,height:await page.locator('#catalog').evaluate(el=>el.offsetTop+el.offsetHeight)})
  await save(page,'三十张全览')
  const mob=await browser.newPage({viewport:{width:390,height:844},reducedMotion:'reduce',hasTouch:true,isMobile:true})
  await mob.goto(pathToFileURL(join(output,'web.html')).href)
  await save(mob,'手机')
  await mob.click('#openShelf')
  await mob.fill('#search','智谱')
  await mob.click('#library button')
  await mob.click('#enlarged')
  await save(mob,'智谱背面')
}finally{await browser.close()}
