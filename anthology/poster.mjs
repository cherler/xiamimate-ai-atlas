import {exportMarked} from './signature.mjs'
import { chromium } from 'playwright'
import { readFile } from 'node:fs/promises'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { resolve, join } from 'node:path'
const dest=resolve(process.argv[2]||fileURLToPath(new URL('../dist/anthology',import.meta.url)))
const groups=JSON.parse(await readFile(new URL('chapters.json',import.meta.url))).slice(0,5)
const browser=await chromium.launch(process.env.PANTHEON_CHROMIUM?{}:{channel:'chrome'})
try{
  const page=await browser.newPage({viewport:{width:1500,height:1080}})
  await page.goto(pathToFileURL(join(dest,'web.html')).href)
  const mark=await page.locator('.brand img').getAttribute('src')
  await page.evaluate(({groups,mark})=>{
    document.documentElement.innerHTML='<head><meta charset="utf-8"></head><body></body>'
    const style=document.createElement('style')
    style.textContent=`
    *{box-sizing:border-box}body{margin:0;font-family:Georgia,"Songti SC",serif;color:#f7ecda;padding:42px 46px 55px;background:radial-gradient(ellipse at 42% 24%,#365358,#1a323b 54%,#0f202a)}
    header{display:flex;align-items:center;gap:16px;padding:0 0 24px;border-bottom:1px solid #e6c7975e}
    header img{width:47px}strong{font-size:37px;letter-spacing:.08em}
    header span{font-size:19px;color:#b7c9c6;letter-spacing:.28em;border-left:1px solid #9bafac80;padding-left:24px;margin-left:7px}
    em{font-size:19px;letter-spacing:.12em;color:#e8c794;margin-left:auto;font-style:normal}
    main{display:grid;grid-template-columns:repeat(5,1fr);gap:23px}
    h2{text-align:center;letter-spacing:.12em;font-size:25px;margin:25px 0 2px;font-weight:600}
    h2 i{color:#e8be83;margin-right:13px;font-weight:400;font-size:19px}
    section img{display:block;margin-top:22px;width:100%;aspect-ratio:2/3;border-radius:2.1%/1.4%;box-shadow:0 2px 0 #84897a,0 5px 1px #091820bb,0 8px 21px #04121b99}
    `
    document.head.appendChild(style)
    document.body.innerHTML='<header><img src="'+mark+'"><strong>AI 诸神</strong><span>PANTHEON</span><em>纸鹤东飞　·　新作十五幅</em></header><main></main>'
    groups.forEach((g,i)=>{
      const section=document.createElement('section')
      section.innerHTML='<h2><i>0'+(i+1)+'</i>'+g.title+'</h2>'
      for(const c of g.cards){
        const img=new Image()
        img.src='cards/'+c.key+'-front.jpg'
        img.alt=c.title
        section.append(img)
      }
      document.querySelector('main').append(section)
    })
    return Promise.all([...document.images].map(x=>x.decode()))
  },{groups,mark})
  await exportMarked(await page.screenshot({type:'png',fullPage:true}),join(dest,'新作十五幅.jpg'))
}finally{await browser.close()}
