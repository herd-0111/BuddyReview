const {chromium}=require('playwright'),path=require('path'),fs=require('fs'),assert=require('node:assert/strict'),{pathToFileURL}=require('url')
const base=__dirname,url=pathToFileURL(path.join(base,'review.html')).href+'#legacy'
const work=fs.mkdtempSync(path.join(require('os').tmpdir(),'buddyreview-'));fs.mkdirSync(path.join(work,'examples'));for(let name of fs.readdirSync(path.join(base,'examples')))fs.copyFileSync(path.join(base,'examples',name),path.join(work,'examples',name))
const out=path.resolve('BuddyReview-Shots');fs.mkdirSync(out,{recursive:true})
const child=require('child_process').spawn(process.execPath,[path.join(base,'server.cjs'),work],{env:{...process.env,BR_NO_OPEN:'1'},stdio:['pipe','pipe','inherit']})
let seq=0;const pending=new Map()
require('readline').createInterface({input:child.stdout}).on('line',line=>{let r=JSON.parse(line);pending.get(r.id)(r.result)})
function rpc(method,params={}){return new Promise(ok=>{pending.set(++seq,ok);child.stdin.write(JSON.stringify({jsonrpc:'2.0',id:seq,method,params})+'\n')})}
async function call(name,args){const r=await rpc('tools/call',{name,arguments:args});assert(!r.isError,r.content[0].text);return JSON.parse(r.content[0].text)}
let browser
async function test(){
browser=await chromium.launch({args:['--force-device-scale-factor=1.5'],executablePath:process.env.BRCHROME,timeout:20000})
let page=await browser.newPage({viewport:{width:1540,height:952},deviceScaleFactor:1.5}),errors=[]
page.setDefaultTimeout(6000)
page.on('pageerror',e=>{errors.push(e.message);console.log('JS ERROR',e.message)})
page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,180))})
const l=s=>page.locator(s),click=s=>l(s).click(),wait=s=>l(s).first().waitFor(),button=(s,name)=>page.locator(s).getByRole('button',{name,exact:true}).click()
const shot=async n=>{await page.locator('#filebar h1').click();await page.mouse.move(1,1);await l('#toast').waitFor({state:'hidden'});await page.waitForTimeout(230);await page.screenshot({path:path.join(out,n+'.png')});console.log('SHOT',n,await l('#filename').innerText(),await l('#total').innerText())}
async function select(s,from,to){
 const loc=l(s);await loc.scrollIntoViewIfNeeded()
 let pos=await loc.evaluate((n,[a,b])=>{
  let node=n.firstChild,r=document.createRange();if(!node?.length)throw Error('missing text');r.setStart(node,a);r.setEnd(node,b??node.length)
  let rects=[...r.getClientRects()],f=rects[0],t=rects.at(-1);return [f.left+1,f.top+f.height/2,t.right-1,t.top+t.height/2]
 },[from,to])
 await page.mouse.move(pos[0],pos[1]);await page.mouse.down();await page.mouse.move(pos[2],pos[3],{steps:9});await page.mouse.up()
}
async function note(text){await l('#message').fill(text);await button('#foot','加入评审')}
async function marker(s,a,b,tool,text){await select(s,a,b);await button('#tools',tool);if(text)await note(text)}
async function drag(s,x,y,w,h){let b=await l(s).boundingBox();await page.mouse.move(b.x+x*b.width,b.y+y*b.height);await page.mouse.down();await page.mouse.move(b.x+(x+w)*b.width,b.y+(y+h)*b.height,{steps:10});await page.mouse.up()}
await rpc('initialize',{protocolVersion:'2025-06-18'})
assert.equal((await rpc('tools/list')).tools.length,4)
await page.goto(url);await wait('#p2')
await marker('#p2',0,31,'划词批注','直接从改稿的经历写起，保留“整体优化”这个细节。')
let p4=await l('#p4').innerText(),at=p4.indexOf('周五')
await marker('#p4',at,p4.indexOf('」'),'锁定原文')
await marker('#p5',0,(await l('#p5').innerText()).indexOf('咱们'),'替换','幸亏同事在发稿前多问了一句，')
await l('#global').fill('保持第一人称，时间和地点都别改。')
await l('.reading').evaluate(e=>e.scrollTop=0)
assert.equal(await l('.note').count(),3);await shot('01-Article')
await button('nav','PPT');await wait('.thumb');await l('.thumb').nth(1).click();await wait('.slidebox')
await drag('.slidebox',.624,.338,.32,.594);await note('保留 684 万，补上对比基期，让读者知道增长是和哪一季比。')
await drag('.slidebox',.084,.405,.477,.505);await note('把 4–6 月的柱子改为浅灰色，重点突出三季度。')
await l('#global').fill('保持整套配色和字号，原始数据不要改。')
await shot('02-PPT')
await button('#tools','下一页');await button('#tools','上一页');assert.equal(await l('.box').count(),2)
await button('nav','Word');await wait('.wordtable');await marker('#p4',0,null,'锁定原文')
await marker('#p6',0,null,'替换','入职第一天，导师和新同事一起确定本周任务及验收标准。')
await l('#global').fill('把导师和新同事各自要做的事写清楚。')
await l('.reading').evaluate(e=>e.scrollTop=0);await shot('03-Word')
await click('#export')
const worddownload=page.waitForEvent('download');await button('#body','导出指定替换后的 Word')
await (await worddownload).saveAs(path.join(work,'modified.docx'))
console.log('Word replacement OK')
await button('nav','网页');let frame=page.frameLocator('iframe')
await frame.locator('#join').click();await note('按钮改为「预约周六共读」，点击后直接进入报名表。')
await button('#tools','区域圈选');await drag('.webview',.055,.285,.369,.267);await note('保留两行标题，第二行字号稍微缩小，给插画多留一些空间。')
await button('#tools','组件批注');await frame.locator('#join').waitFor();assert.equal(await l('.box').count(),2)
await l('#global').fill('桌面端与手机端都要突出报名入口。');await shot('04-Web')
await button('#tools','交互预览');await button('#foot','打开交互预览')
await page.frameLocator('iframe[title="交互预览"]').getByRole('button',{name:/报名参加/}).click();await frame.getByRole('button',{name:/已预约/}).waitFor();assert((await frame.locator('#join').innerText()).includes('已预约'))
await button('#tools','组件批注');await frame.locator('#join').click();await note('预约完成后把集合时间写进按钮下方')
assert.equal(await l('.note').count(),3)
await button('#tools','退出交互')
await button('#tools','手机预览');await frame.locator('#join').waitFor();assert.equal(await l('.box').count(),0)
await button('nav','Excel');await wait('.grid');await l('[data-ref=D4]').dblclick();await note('确认灯光租赁按 12 台计费，追加的 650 元单独说明。')
await button('#tools','公式核查 · 1');await l('#body button').first().click();await button('#tools','单元格批注');await note('合计遗漏执行人员这一行，范围需要改为 E2:E11。')
await l('#global').fill('请同时核对预算结余，不修改原始单价。');await l('.gridview').evaluate(e=>e.scrollTop=0)
assert.equal(await l('[data-ref=D12]').innerText(),'76,540') 
await shot('05-Excel')
await button('.sheetbar','核对事项');await wait('.grid');await button('.sheetbar','活动预算')
await button('nav','新媒体');assert.equal(await l('.note').count(),3)
for(const [width,height] of [[375,810],[768,1024],[1024,768],[1440,900]]){
 await page.setViewportSize({width,height})
 for(let k of ['新媒体','PPT','Word','网页','Excel']){
 await button('nav',k)
 await page.waitForTimeout(65)
 assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),k+' overflow '+width)
 }
 console.log('Responsive OK',width)
}
await page.setViewportSize({width:1540,height:952})
await button('nav','新媒体')
let article=fs.readFileSync(path.join(base,'examples','文章.md'),'utf8').replace('每次让 AI 改文章，我最怕看到的一句话是「已帮你整体优化」。','一看到「已帮你整体优化」，我就有点慌。').replace('发出去之前，同事随口问了一句，','幸亏同事在发稿前多问了一句，')
let modFile=page.waitForEvent('filechooser');await button('#actions','对比改稿')
await (await modFile).setFiles({name:'文章-修订.md',mimeType:'text/markdown',buffer:Buffer.from(article)})
await wait('.audit.lock');await wait('ins');await shot('06-Compare')
for(let [i,file] of ['文章.md','三季度经营回顾.pptx','入职陪跑计划.docx','山野读书会.html','线下活动预算.xlsx'].entries()){
 let {url:u,session}=await call('review_open',{file:'examples/'+file})
 await page.goto(u+'#legacy');await wait('#global')
 let pending=call('review_wait',{session})
 if(i===0){
 await marker('#p2',0,31,'锁定原文')
 await marker('#p4',0,9,'划词批注','改为“上周写活动通知时，”，其余信息保持不变。')
 }else if(i===1){await l('.thumb').nth(1).click();await drag('.slidebox',.1,.2,.35,.42);await note('核对环比')}
 else if(i===2){await marker('#p6',0,null,'替换','确认本周任务。')}
 else if(i===3){await frame.locator('#join').click();await note('改为预约')}
 else {await l('[data-ref=E12]').dblclick();await note('检查合计')}
 if(!i){
  await page.getByText('WorkBuddy 等待批注',{exact:true}).waitFor()
  await l('.reading').evaluate(e=>e.scrollTop=0)
  await shot('07-MCP-Waiting')
 }
 await button('#bottom','提交修改意见');let f=await pending;let n=f.items[0]
 assert.equal(f.decision,'revise')
 if(!i)await page.getByText('WorkBuddy 已读取',{exact:true}).waitFor()
 assert([n.kind==='lock'&&f.items.length===2,n.page===2&&n.box.length===4,n.kind==='replace',n.selector==='#join',n.cell==='E12'&&n.formula==='=SUM(E2:E10)'][i])
 let data=i===0?{text:fs.readFileSync(path.join(base,'examples',file),'utf8').replace('上周整理活动通知，','上周写活动通知时，')}:i===3?{text:fs.readFileSync(path.join(base,'examples',file),'utf8').replace('报名参加','预约周六共读') }:{file:'examples/'+file}
 if(i===2)data={file:'modified.docx'}
 if(i===1||i===4){
  let zip=await require(path.join(base,'src/jszip.min.js')).loadAsync(fs.readFileSync(path.join(work,'examples',file)))
  let target=i===1?'ppt/slides/slide2.xml':'xl/worksheets/sheet1.xml'
  zip.file(target,(await zip.file(target).async('string')).replace(i===1?'本季销售收入':'SUM(E2:E10)',i===1?'第三季度销售收入':'SUM(E2:E11)'))
  data={file:'changed-'+file};fs.writeFileSync(path.join(work,data.file),await zip.generateAsync({type:'nodebuffer'}))
 }
 let r=await call('review_return',{session,requestId:f.requestId,...data})
 assert.equal(r.status,'sent');await wait('#stage .paper')
 if(!i){await wait('ins');await wait('.audit.lock');await l('#toast').waitFor({state:'hidden'});await page.getByText('WorkBuddy 已回传',{exact:true}).waitFor();await shot('08-MCP-Returned');console.log('MCP text diff passed')}
 await wait('ins')
 await button('#actions','改稿');if(i===4){assert.equal(await l('[data-ref=E12]').innerText(),'72,920');assert.equal(await l('.grid td.warn').count(),0)}await button('#actions','原稿')
 console.log('Roundtrip OK',file,n.where)
}
await page.goto(url);await wait('#global')

await button('#actions','导入文件');const chooser=page.waitForEvent('filechooser');await button('#body','从电脑选择文件');await (await chooser).setFiles(path.join(base,'examples','入职陪跑计划.docx'))
await wait('.wordpaper')
const revised=page.waitForEvent('filechooser');await button('#actions','对比改稿');await (await revised).setFiles(path.join(work,'modified.docx'))
await wait('.changes');assert((await l('ins').allTextContents()).length>0)
console.log('Offline Word import and compare OK')
assert.equal(errors.length,0)
console.log('PASS')
}
test().catch(async e=>{console.log(e.stack);try{let p=browser.contexts()[0].pages()[0];console.log((await p.locator('body').innerText()).slice(-560));await p.screenshot({path:path.join(work,'error.png')})}catch{}process.exitCode=1}).finally(async()=>{child.kill();await browser?.close()})
