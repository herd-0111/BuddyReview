'use strict'
const fs=require('fs'),path=require('path'),assert=require('node:assert/strict')
const {chromium}=require('playwright'),Zip=require('./src/jszip.min.js')
const work=fs.mkdtempSync(path.join(require('os').tmpdir(),'br-06-')),shots=process.env.BR_SHOTS||work
fs.mkdirSync(shots,{recursive:true})
const url=require('url').pathToFileURL(path.join(__dirname,'review.html')).href
const fixture=(name,s)=>({name,buffer:Buffer.from(s),mimeType:'application/octet-stream'})
let browser,p,proc,errs=[]
async function tests(){
 browser=await chromium.launch({executablePath:process.env.BRCHROME})
 p=await browser.newPage({viewport:{width:1480,height:920},deviceScaleFactor:1.25})
 p.on('pageerror',e=>{errs.push(e.message);console.log(e.stack)})
 p.setDefaultTimeout(9000)
 const l=s=>p.locator(s),click=(text,sel='#lab')=>l(sel).getByRole('button',{name:text,exact:true}).first().click(),dlg=t=>click(t,'#modal')
 const shot=async n=>{await p.mouse.move(2,1);await l('#toast').waitFor({state:'hidden'});await p.waitForTimeout(200);await p.screenshot({path:path.join(shots,n+'.png')})}
 const pick=async (action,f)=>{const ev=p.waitForEvent('filechooser');await action();await(await ev).setFiles(f)}
 const openPair=async(a,b)=>{await l('#lab [aria-label=上传原稿]').setInputFiles(a);await l('#lab [aria-label=上传改稿]').setInputFiles(b);await click('开始检查');await l('.deskGrid7').waitFor()}
 const results=()=>p.evaluate(()=>inspection6.items)
 const dump=async()=>console.log(JSON.stringify((await results()).map(t=>[t.type,t.before?.slice(0,20),t.after?.slice(0,22),t.delta,t.formula])).slice(0,1550))
 const down=async (title,name)=>{const waiting=p.waitForEvent('download');await dlg(title);const file=await waiting;const save=path.join(shots,name);await file.saveAs(save);return fs.readFileSync(save)}
 await p.goto(url);await l('.home7').waitFor();await shot('01-home');await click('体验内置示例');await l('.deskGrid7').waitFor();await shot('02-report')

 let demo=await results()
 assert(demo.some(x=>x.type==='经营目标变化'&&x.delta==='-10 天'))
 assert(demo.some(x=>x.type==='疑似新增限制条件'))
 assert(demo.some(x=>x.type==='等值表达'))
 await l('.issueOpen7').filter({hasText:'90 天'}).first().click()
 await click('原稿','.inspect7');assert((await l('#body').innerText()).includes('90 天'));await dlg('返回报告')
 await click('改稿','.inspect7');assert((await l('#body').innerText()).includes('80 天'));await dlg('返回报告')
 await click('首页')
 await click('新建评审');await l('#lab [aria-label=上传原稿]').setInputFiles(fixture('本机方案.md','参会人数30人。\n预算金额200万元。'));await click('打开批注台')
 await click('智能保护','#bottom');await dlg('全选');await dlg('应用保护')
 await l('#global').fill('保留项严格执行。')
 assert(await p.evaluate(()=>guide().includes('30人')&&guide().includes('200万元')&&payload().protect.length===2))
 await pick(()=>click('对比改稿','#actions'),fixture('本机修改.md','参会人数32人。\n预算金额200万元。'))
 await l('.deskGrid7').waitFor();assert((await results()).some(t=>t.lockIssue))
 await click('首页')
 const before='项目名称：北港培训计划。\n应收账款周转天数控制在90天以内。\n营业收入12.8亿元。\n合同金额为-8.25万元。\n转化率60.4%。\n客户增幅10%。\n活动时间：2026年12月24日 09:30。\n参会总人数30-40人。\n联系人：王明。\n职务：财务总监。\n公司名称：河岚信息有限公司。\n活动地点：东区三楼。\n乙方应在签署后15天内支付首款。\n原话“保持稳定”。\n## 项目边界\n这是一段不能删除的项目范围说明。\n产品名称：银杉。\n销售额90万元。\n利润12万元。'
 const after='项目名称：北港培训计划。\n应收账款周转天数控制在80天以内。\n逾期30天暂停新签。\n营业收入128000万元。\n合同金额为-10.25万元。\n转化率0.604。\n客户增幅10个百分点。\n活动时间：2026年12月25日 10:20。\n参会总人数35-42人。\n联系人：王刚。\n职务：总经理。\n公司名称：河岚技术有限公司。\n活动地点：西区五楼。\n乙方应在签署后12天内支付首款。\n原话“保持效率”。\n产品名称：银杉。\n利润15万元。\n销售额90万元。\n首次预估成本54万元。\n<img onerror=alert(1)>'
 const first=fixture('外部原稿.md',before),second=fixture('外部改稿.md',after)
 await openPair(first,second);await dump()
 let items=await results()
 for(const [x,y] of [['90天','80天'],['12.8亿元','128000万元'],['60.4%','0.604'],['10%','10个百分点'],['-8.25万元','-10.25万元'],['12万元','15万元'],['09:30','10:20'],['30-40人','35-42人']])assert(items.some(t=>t.before===x&&t.after===y),x+'→'+y)
 assert(items.some(t=>t.before==='60.4%'&&t.tone==='green'))
 assert(items.some(t=>t.before==='10%'&&t.tone==='amber'))
 assert(!items.some(t=>t.type==='可推导数据'))
 assert(items.some(t=>t.before==='王明'&&t.after==='王刚'))
 assert(items.some(t=>t.type.includes('付款条件')))
 assert(items.some(t=>t.type.includes('删除章节')))
 await click('智能保护')
 await dlg('全选');await dlg('取消全选')
 await l('.sixGroups button').filter({hasText:'全部数字'}).click()
 await l('.sixGroups button').filter({hasText:'公司名称'}).click()
 await l('[aria-label=添加保护关键词]').fill('北港培训计划');await dlg('添加关键词')
 await dlg('显示全部');await shot('03-protect')
 await l('.sixLockList input').last().uncheck()
 await dlg('应用保护');await l('#modal').waitFor({state:'hidden'})
 await p.waitForFunction(()=>inspection6.guards.length>0)
 assert((await results()).some(t=>t.lockIssue))
 await click('锁定内容异常');await shot('04-locked');await click('重置')
 await l('input[aria-label=搜索问题]').fill('第 2 段')
 await l('select[aria-label=变化类型]').selectOption('数字')
 await click('需恢复','.inspect7');await click('修改意见')
 await l('#body textarea').fill('将账期恢复为原定天数。');await dlg('保存意见')
 await click('重置');await click('疑似新增规则');await click('需恢复','.inspect7')
 await click('生成修改指令')
 const draft=await l('#body textarea').inputValue()
 for(const keyword of ['外部改稿.md','第 2 段','90天','80天','逾期30天暂停新签','必须保留','北港培训计划'])assert(draft.includes(keyword),keyword)
 await shot('05-redo');await down('导出指令','重改意见.md')
 await click('重置')
 await l('select[aria-label=风险类型]').selectOption('blue')
 await click('接受','.inspect7');await l('[aria-label=仅未处理]').check()
 await click('重置');await l('select[aria-label=风险类型]').selectOption('amber');await click('忽略','.inspect7');await click('重置')
 for(const [type,ext] of [['HTML 可视化报告','html'],['Excel 问题清单','xlsx'],['JSON 检测数据','json'],['Markdown 修改意见','md']]){
  await click('导出报告');let file=await down(type,'report.'+ext)
  if(ext==='xlsx'){let z=await Zip.loadAsync(file,{checkCRC32:true});assert((await z.file('xl/worksheets/sheet1.xml').async('string')).includes('将账期恢复'))}
  else if(ext==='json'){let data=JSON.parse(file);assert(data.items.some(t=>t.sent));assert(data.guards.length);assert(data.items.some(t=>t.state==='已忽略'));assert(data.items.some(t=>t.state==='已接受'))}
  else{assert(file.toString().includes('外部改稿.md'));if(ext==='html')assert(!file.toString().includes('<img onerror'))}
 }
 console.log('typed changes, protections, filters, states, actions and four export formats passed')
 for(const width of [375,768,1024,1440]){
  await p.setViewportSize({width,height:850})
  assert(await p.evaluate(()=>document.querySelector('#lab').scrollWidth<=innerWidth+1),'report width '+width)
 }
 await p.setViewportSize({width:1480,height:920})
 await pick(()=>click('检查下一稿'),fixture('已修正稿.md',before))
 await p.waitForFunction(()=>inspection6.revised==='已修正稿.md')
 assert(await p.evaluate(()=>inspection6.followup.some(t=>t.status==='已恢复原值')))
 await click('版本历史');assert.equal(await l('.version7').count(),3)
 await p.reload();await click('历史记录');await l('.project7').filter({hasText:'外部'}).first().click();await l('.deskGrid7').waitFor()
 assert(await p.evaluate(()=>inspection6.revised==='已修正稿.md'))
 await click('版本历史');await l('.version7').nth(1).getByRole('button',{name:/查看本轮/}).click();await l('.deskGrid7').waitFor()
 assert((await results()).some(t=>t.comment.includes('恢复为原定天数')))
 await click('首页')
 const one=async f=>{await click('智能检查');await l('#lab [aria-label=上传原稿]').setInputFiles(f);await click('开始检查')}
 const solo=fixture('核对稿.txt','参会人数为-26人。\n项目评审会议在第二会议室召开。\n项目评审会议在第二会议室召开。\n通过率为182%。\n会议时间：2026年2月30日。\n预算金额单位待补充。。')
 await one(solo);await l('.deskGrid7').waitFor();await shot('06-single')
 const single=await results();assert(single.every(t=>t.checkOnly&&!t.newRule&&!t.keyNum))
 for(const k of ['重复内容','数字','格式与布局'])assert(single.some(t=>t.cat===k))
 await click('首页')
 const example=n=>path.join(__dirname,'examples',n)
 async function revised(n,parts){
  let z=await Zip.loadAsync(fs.readFileSync(example(n)))
  for(const [part,mutate] of parts){const old=await z.file(part).async('string'),updated=mutate(old);assert(old!==updated);z.file(part,updated)}
  return fixture('新-'+n,await z.generateAsync({type:'nodebuffer'}))
 }
 const xls='线下活动预算.xlsx'
 await one(example(xls));await l('.deskGrid7').waitFor();assert((await results()).some(t=>t.why.includes('漏算')));await click('首页')
 await openPair(example(xls),await revised(xls,[['xl/worksheets/sheet1.xml',s=>s.replace('SUM(E2:E10)','SUM(E2:E11)')]]));assert((await results()).some(t=>t.type==='公式变化'&&t.to.cell==='E12'))
 await click('改稿','.inspect7');assert((await l('#body').innerText()).includes('E12'));await dlg('返回报告');await click('首页')
 const ppt='三季度经营回顾.pptx'
 await openPair(example(ppt),await revised(ppt,[['ppt/slides/slide2.xml',s=>s.replace('684 万','741 万')],['ppt/presentation.xml',s=>s.replace(/<p:sldId id="259"[^>]*\/>/,'')]]))
 assert((await results()).some(t=>t.keyNum&&t.after==='741 万'));assert((await results()).some(t=>t.type==='PPT 页面删除'))
 await click('更多工具');await dlg('打开详细对比台');await l('.viewer.side').waitFor();await click('检查报告','#studio');await click('首页')
 const word='入职陪跑计划.docx'
 await openPair(example(word),await revised(word,[['word/document.xml',s=>s.replace(/<w:tr[ >][\s\S]*?<\/w:tr>/,'')]]))
 assert((await results()).some(t=>t.type.includes('表格行')));await click('首页')
 await openPair(fixture('页面.html','<p id="p">活动报价为400元。</p><img src="a.png">'),fixture('更新.html','<p id="p">活动报价为800元。</p>'))
 assert((await results()).some(t=>t.keyNum&&t.after==='800元'));assert((await results()).some(t=>t.type.includes('图片移除')))
 await click('首页')
 await one(fixture('损坏.docx','not a real document'))
 await l('#modal').waitFor();assert((await l('#body').innerText()).includes('加密'));await dlg('关闭')
 console.log('history restore, single-file checks, real PPTX, DOCX, XLSX, HTML and invalid files passed')



 proc=require('child_process').spawn(process.execPath,[path.join(__dirname,'server.cjs'),work],{env:{...process.env,BR_NO_OPEN:'1'},stdio:['pipe','pipe','inherit']})
 let n=0,pending=new Map
 require('readline').createInterface({input:proc.stdout}).on('line',str=>{const msg=JSON.parse(str);pending.get(msg.id)?.(msg.result);pending.delete(msg.id)})
 const rpc=(name,args)=>new Promise((resolve,reject)=>{
  const id=++n
  pending.set(id,r=>{if(r.isError)return reject(Error(r.content[0].text));resolve(JSON.parse(r.content[0].text))})
  proc.stdin.write(JSON.stringify({id,jsonrpc:'2.0',method:'tools/call',params:{name,arguments:args}})+'\n')
 })
 let text='应收账款周转天数控制在90天以内。\n项目名称：东山研讨会。\n地点：深圳。'
 const start=await rpc('review_open',{text,name:'经营数据.md'})
 const session=start.session
 await p.goto(start.url);await l('#global').waitFor()
 const pending1=rpc('review_wait',{session})
 await click('智能保护','#bottom');await l('.sixGroups button').filter({hasText:'全部数字'}).click()
 await dlg('应用保护');await l('#global').fill('修改地点为广州。')
 await click('提交修改意见','#bottom')
 const reply1=await pending1
 assert.equal(reply1.protect[0].raw,'90天');assert(reply1.global.includes('广州'))
 await rpc('review_return',{session,requestId:reply1.requestId,text:text.replace('深圳','广州').replace('90天','80天'),name:'第一次修改.md'})
 await l('.deskGrid7').waitFor()
 assert((await results()).some(t=>t.lockIssue))
 const pending2=rpc('review_wait',{session})
 await p.waitForFunction(()=>agentStatus==='waiting');await click('关键数字变化');await click('需恢复','.inspect7');await click('发送给 WorkBuddy');await dlg('发送给 WorkBuddy')
 const reply2=await pending2
 assert.equal(reply2.baseVersion,1);assert.equal(reply2.corrections[0].before,'90天');assert.equal(reply2.corrections[0].raw,'80天')
 assert(reply2.global.includes('另存一个新文件'));assert.equal(reply2.protect[0].raw,'90天')
 await rpc('review_return',{session,requestId:reply2.requestId,text:text.replace('深圳','广州'),name:'第二次修改.md'})
 await p.waitForFunction(()=>inspection6?.revised==='第二次修改.md')
 assert((await results()).some(t=>t.guard&&!t.lockIssue));assert(!(await results()).some(t=>t.lockIssue))
 assert(await p.evaluate(()=>inspection6.followup.some(t=>t.status==='已恢复原值')))
 assert((await results()).some(t=>t.type==='已恢复原值'&&t.state==='已核对'))
 await click('版本历史');assert((await l('.timeline7').innerText()).includes('已恢复原值'));await shot('07-mcp')
 const pending3=rpc('review_wait',{session})
 await click('确认验收');await dlg('确认通过')
 assert.equal((await pending3).decision,'approve')
 fs.writeFileSync(path.join(work,'一稿.md'),'预算金额 325 元。')
 fs.writeFileSync(path.join(work,'二稿.md'),'预算金额 375 元。')
 const direct=await rpc('review_open',{file:'一稿.md',revisedFile:'二稿.md'})
 await p.goto(direct.url);await l('.deskGrid7').waitFor()
 assert((await results()).some(t=>t.keyNum&&t.after==='375 元'))
 const accepted=rpc('review_wait',{session:direct.session});await p.waitForFunction(()=>agentStatus==='waiting');await click('需恢复','.inspect7');await click('发送给 WorkBuddy');await dlg('发送给 WorkBuddy')
 const directReply=await accepted;assert.equal(directReply.baseVersion,1)
 await assert.rejects(rpc('review_return',{session:direct.session,requestId:directReply.requestId,file:'一稿.md'}),/另存/)
 assert.equal(fs.readFileSync(path.join(work,'一稿.md'),'utf8'),'预算金额 325 元。')
 console.log('MCP review_open → protect → wait → return → selected corrections → wait → return → approve OK')

assert.deepEqual(errs,[]);console.log('PASS',shots)
}
tests().catch(async e=>{console.error(e.stack);if(p){console.log((await p.locator('body').innerText()).slice(-650));await p.screenshot({path:path.join(shots,'failed.png')})}process.exitCode=1}).finally(async()=>{proc?.kill();await browser?.close()})
