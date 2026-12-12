const $=id=>document.getElementById(id)
const rack=$('rack'),stops=$('stops'),shelf=$('shelf'),library=$('library'),large=$('enlarged')
const small=matchMedia('(max-width:820px)'),reduced=matchMedia('(prefers-reduced-motion: reduce)')
const all=[...chapters.flatMap(g=>g.cards),...archive]
const web=['https:','http:'].includes(location.protocol)
const cardDialog=$('card-dialog')
function ask(c){
  if(!web||cardDialog.open)return
  const origin='https://api.xiamimate.com'
  const frame=document.createElement('iframe')
  frame.title='虾米看 AI 模型卡助手'
  frame.referrerPolicy='no-referrer'
  frame.src=origin+'/api/llm/atlas/panel'
  frame.onload=()=>frame.contentWindow?.postMessage({
    type:'xiamimate:context',project:'atlas',title:c.title,
    material:[c.maker,c.profile,c.example,c.alt,c.src].filter(Boolean).join('\n')
  },origin)
  cardDialog.append(frame)
  cardDialog.showModal()
}
cardDialog.onclose=()=>cardDialog.querySelector('iframe')?.remove()
const pad=n=>String(n).padStart(2,'0')
const loop=(i,n)=>(i+n)%n
const downloadIcon='<svg aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.7" fill="none"><path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/></svg>'
let chapter=0,focusIndex=0,frame=0
let active=[],turned=[]
const buttons=[]
const filterList=['全部','视频','实时','通用','声音','数字人','图像','3D','世界','科学']
let category='全部',results=[],selection=0,reverse=false,scrollYBefore=0

function setHash(hash){
  const fragment='#'+hash
  if(location.hash!==fragment)history.replaceState(null,'',fragment)
}
function light(c,prefix) {
  if(!c.lamps)return ''
  const name='halo-'+prefix+'-'+c.key
  const beam={
    seedance:'M765 699 L916 764 L913 805Z',
    kling:'M566 764 L842 864 L751 1101Z',
    grok:'M576 488 L791 1161 L912 1158 Z',
    minimax:'M616 213 L1086 66 L1086 331Z',
    veo:'M519 380L1036 465Q1102 487 1043 530L950 604Z'
  }[c.key]
  const ripple=['eleven','suno'].includes(c.key)?'<g transform="translate('+c.lamps[0][0]+' '+c.lamps[0][1]+')"><circle class="ripple" r="90" stroke="#efbd7e" stroke-width="4" fill="none"/></g>':''
  return '<svg viewBox="0 0 1086 1448" class="fx" aria-hidden="true"><defs><radialGradient id="'+name+'"><stop stop-color="#fffde0"/><stop offset=".26" stop-color="#ffcc68" stop-opacity=".78"/><stop offset="1" stop-color="#fa9330" stop-opacity="0"/></radialGradient></defs>'+
    (beam?'<path class="ray" fill="#ffc687" d="'+beam+'"/>':'')+
    '<path fill="none" class="filament" pathLength="1" d="'+c.trace+'" stroke="#ffe9a6" stroke-width="5"/>'+ripple+
    c.lamps.map(([x,y,r],i)=>'<g transform="translate('+x+' '+y+')"><circle r="'+r+'" class="shine" fill="url(#'+name+')" style="animation-delay:'+(-i*.89)+'s"/></g>').join('')+'</svg>'
}
function fillCard(button,c,prefix){
  button.innerHTML='<span class="turner"><span class="plate front"><img alt="" draggable="false">'+light(c,prefix)+'</span><span class="plate back"><img alt="" fetchpriority="low" draggable="false"></span></span>'
  for(const s of ['front','back'])button.querySelector('.'+s+' img').src=files[c.key][s]
  button.dataset.key=c.key
}
function setFace(button,c,back,link){
  const face=c.key+(back?'-back':'-front')
  if(link.dataset.face===face)return
  link.dataset.face=face
  button.classList.toggle('backup',back)
  button.setAttribute('aria-pressed',String(back))
  button.setAttribute('aria-label',c.title+'。'+(back?c.maker+'。'+c.profile+c.example+' 点按翻回':c.alt+' 点按翻面'))
  link.href=files[c.key][back?'back':'front']
  link.download=c.title+'-'+(back?'卡背':'卡面')+'.jpg'
  link.querySelector('span').textContent=back?'保存卡背':'保存卡面'
}
function refresh(){
  const group=chapters[chapter]
  active.forEach((entry,i)=>{
    const c=group.cards[i],b=turned[i]
    entry.classList.toggle('current',small.matches&&focusIndex===i)
    entry.querySelector('.source').hidden=!b
    entry.querySelector('.ask').hidden=!web||!b
    setFace(entry.querySelector('.piece'),c,b,entry.querySelector('.save'))
    const stop=stops.children[i]
    stop.classList.toggle('current',small.matches&&focusIndex===i)
    stop.setAttribute('aria-label',(small.matches?'查看':'翻面')+c.title+' · '+c.label)
    stop.setAttribute('aria-pressed',String(small.matches?focusIndex===i:b))
  })
  $('flip').querySelector('span').textContent=turned.every(Boolean)?'全部翻回':'全部翻面'
  $('hint').textContent=small.matches?'轻点翻面，滑动换牌':'点击卡牌翻面'
}
function turn(i){
  const c=chapters[chapter].cards[i]
  focusIndex=i
  turned[i]=!turned[i]
  refresh()
  setHash(c.key+(turned[i]?'/back':''))
  $('announce').textContent=c.title+(turned[i]?'，'+c.skill:'，原画')
}
function visit(i,instant=false){
  focusIndex=i
  if(small.matches){
    const el=active[i]
    const left=el.getBoundingClientRect().left+rack.scrollLeft-(rack.clientWidth-el.offsetWidth)/2
    rack.scrollTo({left,behavior:instant||reduced.matches?'instant':'smooth'})
  }
  refresh()
}
function showChapter(n,i=0,hash=true){
  cancelAnimationFrame(frame)
  chapter=loop(n,chapters.length)
  const group=chapters[chapter]
  $('title').textContent=group.title
  $('topic').textContent=group.topic
  $('volume').textContent=pad(chapter+1)+' / '+pad(chapters.length)
  $('story').textContent=group.story
  $('info-title').textContent=group.title
  document.title='AI 诸神 · '+group.title
  document.body.style.setProperty('--sheen',group.accent)
  buttons.forEach((btn,j)=>btn.setAttribute('aria-current',String(chapter===j)))
  for(const [id,dir] of [['earlier',-1],['later',1]])$(id).title=chapters[loop(chapter+dir,chapters.length)].title
  rack.replaceChildren()
  stops.replaceChildren()
  turned=group.cards.map(()=>false)
  active=group.cards.map((c,j)=>{
    const entry=document.createElement('article')
    entry.className='entry'
    entry.innerHTML='<button class="piece"></button><div class="actions"><a class="source" target="_blank" rel="noopener noreferrer" hidden>官方资料 ↗</a><button class="ask" hidden>问问这张卡</button><a class="save" download>'+downloadIcon+'<span></span></a></div>'
    const button=entry.querySelector('.piece')
    fillCard(button,c,'rack')
    button.onclick=()=>small.matches&&focusIndex!==j?visit(j):turn(j)
    entry.querySelector('.source').href=c.src
    entry.querySelector('.ask').onclick=()=>ask(c)
    const station=document.createElement('button')
    station.className='station'
    station.innerHTML='<span class="no">'+pad(j+1)+'</span>'
    station.append(c.label)
    station.onclick=()=>small.matches?visit(j):turn(j)
    stops.append(station)
    rack.append(entry)
    return entry
  })
  visit(i,true)
  if(hash)setHash(group.cards[i].key)
}
chapters.forEach((g,i)=>{
  const b=document.createElement('button')
  b.textContent=g.title
  b.onclick=()=>showChapter(i)
  $('chapters').append(b)
  buttons.push(b)
})
$('earlier').onclick=()=>showChapter(chapter-1)
$('later').onclick=()=>showChapter(chapter+1)
$('flip').onclick=()=>{
  turned.fill(!turned.every(Boolean))
  refresh()
  setHash(chapters[chapter].cards[focusIndex].key+(turned[focusIndex]?'/back':''))
}
$('about').onclick=()=>$('info').showModal()
$('total').textContent=all.length
rack.addEventListener('scroll',()=>{
  if(!small.matches)return
  cancelAnimationFrame(frame)
  frame=requestAnimationFrame(()=>{
    const offsets=active.map(x=>Math.abs(x.getBoundingClientRect().left+x.offsetWidth/2-rack.clientWidth/2))
    const i=offsets.indexOf(Math.min(...offsets))
    if(i!==focusIndex){focusIndex=i;refresh()}
  })
},{passive:true})
window.addEventListener('resize',()=>visit(focusIndex,true))
for(const element of document.querySelectorAll('.rightsLink'))element.onclick=()=>$('rights').showModal()
function motion(paused){
  document.body.classList.toggle('paused',paused)
  $('play').title=paused?'播放动效':'暂停动效'
  $('play').setAttribute('aria-label',$('play').title)
}
$('play').onclick=()=>motion(!document.body.classList.contains('paused'))
reduced.addEventListener('change',()=>motion(reduced.matches))
motion(reduced.matches)

// Full collection, including the original twelve prints.
const normalize=x=>x.normalize('NFKC').toLowerCase().replace(/[\s.·\-_/]+/g,'')
const queries=all.map(c=>normalize([c.key,c.title,c.name,c.maker,c.keywords,c.skill,c.category,c.profile,chapters[c.chapter]?.title].join(' ')))
function filter(){
  const words=$('search').value.trim().split(/\s+/).map(normalize)
  results=all.filter((c,i)=>
    (category==='全部'||c.category===category||category==='世界'&&['pixverse','odyssey'].includes(c.key)||category==='实时'&&c.key==='genie')&&
    words.every(w=>queries[i].includes(w)))
  library.replaceChildren()
  $('shelf-title').textContent='整套卡牌 · '+results.length
  $('empty').hidden=!!results.length
  for(const button of $('filters').children)button.setAttribute('aria-pressed',String(button.textContent===category))
  results.forEach((c,i)=>{
    const b=document.createElement('button'),img=new Image()
    b.dataset.key=c.key
    b.title=c.maker+' · '+c.title
    b.setAttribute('aria-label',b.title)
    img.alt=c.title
    img.loading='lazy'
    img.src=files[c.key].front
    b.append(img)
    b.onclick=()=>inspect(i)
    library.append(b)
  })
  shelf.scrollTop=0
}
for(const title of filterList){
  const button=document.createElement('button')
  button.textContent=title
  button.onclick=()=>{
    category=title
    filter()
    button.scrollIntoView({block:'nearest',inline:'nearest'})
  }
  $('filters').append(button)
}
$('search').addEventListener('input',filter)
$('clear').onclick=()=>{
  category='全部'
  $('search').value=''
  filter()
  $('filters').scrollLeft=0
  $('search').focus()
}
function grid(returning=true){
  setHash('collection')
  $('catalog').hidden=false
  $('inspect').hidden=true
  $('gridBack').hidden=true
  $('shelf-title').textContent='整套卡牌 · '+results.length
  large.replaceChildren()
  if(returning && results.length){
    shelf.scrollTop=scrollYBefore
    library.children[selection].focus({preventScroll:true})
    library.children[selection].scrollIntoView({block:'nearest'})
  }
}
function showShelf(){
  if(!shelf.open)shelf.showModal()
  $('search').value=''
  category='全部'
  grid(false)
  filter()
  $('filters').scrollLeft=0
  $('shelfClose').focus({preventScroll:true})
}
function printFace(){
  const c=results[selection]
  setFace(large,c,reverse,$('getFile'))
  $('askLarge').hidden=!web||!reverse
  setHash((c.slug||'collection/'+c.key)+(reverse?'/back':''))
  $('position').textContent=pad(selection+1)+' / '+pad(results.length)+'　·　'+(reverse?'点按翻回':'点按翻面')
}
function inspect(i,back=false){
  if(!$('catalog').hidden)scrollYBefore=shelf.scrollTop
  selection=loop(i,results.length)
  const c=results[selection]
  reverse=back
  $('catalog').hidden=true
  $('inspect').hidden=false
  $('gridBack').hidden=false
  $('shelf-title').textContent=c.title+(c.chapter===undefined?' · 原册':'')
  $('direct').href=c.src
  $('toStage').hidden=c.chapter===undefined
  $('prev').disabled=$('next').disabled=results.length<2
  large.classList.remove('backup')
  fillCard(large,c,'focus')
  printFace()
  large.focus({preventScroll:true})
  shelf.scrollTop=0
}
$('getFile').innerHTML='<span></span> ↓'
$('askLarge').onclick=()=>ask(results[selection])
$('openShelf').onclick=showShelf
$('gridBack').onclick=()=>grid()
$('shelfClose').onclick=()=>shelf.close()
$('prev').onclick=()=>inspect(selection-1)
$('next').onclick=()=>inspect(selection+1)
$('toStage').onclick=()=>{
  const c=results[selection]
  shelf.close()
  showChapter(c.chapter,chapters[c.chapter].cards.indexOf(c))
  active[focusIndex].querySelector('.piece').focus({preventScroll:true})
}
shelf.addEventListener('cancel',e=>{
  if(!$('inspect').hidden){e.preventDefault();grid()}
})
shelf.addEventListener('close',()=>{
  library.replaceChildren()
  large.replaceChildren()
  setHash(chapters[chapter].cards[focusIndex].key+(turned[focusIndex]?'/back':''))
})
let touch=null,ignoreClickUntil=0
large.addEventListener('touchstart',e=>{
  touch=e.touches.length===1?e.touches[0]:null
  ignoreClickUntil=0
},{passive:true})
large.addEventListener('touchend',e=>{
  if(!touch||e.touches.length||results.length<2)return
  const dx=e.changedTouches[0].clientX-touch.clientX,dy=e.changedTouches[0].clientY-touch.clientY
  if(Math.abs(dx)<45||Math.abs(dx)<1.35*Math.abs(dy))return
  ignoreClickUntil=performance.now()+260
  inspect(selection+(dx<0?1:-1))
},{passive:true})
large.onclick=()=>{if(performance.now()>ignoreClickUntil){reverse=!reverse;printFace()}}
document.addEventListener('keydown',e=>{
  if(cardDialog.open||$('info').open||$('rights').open||e.altKey||e.ctrlKey||e.metaKey)return
  if(!['ArrowRight','ArrowLeft','PageDown','PageUp'].includes(e.key))return
  const step=['ArrowRight','PageDown'].includes(e.key)?1:-1
  if(shelf.open){
    if(!$('inspect').hidden&&results.length>1){e.preventDefault();inspect(selection+step)}
    return
  }
  e.preventDefault()
  if(e.key.startsWith('Page'))return showChapter(chapter+step)
  const focused=active.indexOf(document.activeElement.closest('.entry'))
  const index=(focused<0?focusIndex:focused)+step
  if(index<0||index>=active.length)showChapter(chapter+step,step>0?0:2)
  else visit(index)
  active[focusIndex].querySelector('.piece').focus({preventScroll:true})
})
function openBookmark(){
  const parts=location.hash.slice(1).split('/')
  const fromShelf=['collection','gallery'].includes(parts[0])
  const [key,side]=fromShelf?parts.slice(1):parts
  const start=key&&all.find(x=>x.key===key||x.slug===key)
  const onStage=start?.chapter!==undefined
  if(cardDialog.open)cardDialog.close()
  if(shelf.open&&!fromShelf&&(!start||onStage))shelf.close()
  showChapter(start?.chapter??0,onStage?chapters[start.chapter].cards.indexOf(start):0,false)
  if(fromShelf||start&&!onStage){
    showShelf()
    if(start)inspect(results.indexOf(start),side==='back')
  }else if(onStage&&side==='back'){
    turned[focusIndex]=true
    refresh()
  }
}
window.addEventListener('hashchange',openBookmark)
openBookmark()
