// Use only a new local sandbox, never the live WorkBuddy session.
'use strict'
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{spawn}=require('node:child_process')
const root=fs.mkdtempSync(path.join(require('node:os').tmpdir(),'br08-'))
const source=process.env.BR_TEST_ENTRY||path.resolve(__dirname,'server.cjs')
function client(){
 const env={...process.env,BR_NO_OPEN:'1',BR_QA_CLIENT:'1',BR_STATE_DIR:path.join(root,'cache')}
 const proc=spawn(process.execPath,[source,root],{env,windowsHide:true,stdio:['pipe','pipe','inherit']})
 let i=0
 const tasks=new Map()
 require('node:readline').createInterface({input:proc.stdout}).on('line',s=>{
  const {id,result}=JSON.parse(s);tasks.get(id)?.(result);tasks.delete(id)
 })
 const call=(name,args={})=>new Promise((yes,no)=>{
  const id=++i;tasks.set(id,r=>{if(r.isError)no(Error(r.content[0].text));else yes(JSON.parse(r.content[0].text))})
  proc.stdin.write(JSON.stringify({id,jsonrpc:'2.0',method:'tools/call',params:{name,arguments:args}})+'\n')
 })
 return {proc,call,stop:async()=>{if(proc.exitCode===null&&!proc.signalCode)await new Promise(ok=>{proc.once('exit',ok);proc.kill()})}}
}
let c,b
async function main(){
 fs.writeFileSync(path.join(root,'简报.md'),'# 销售简报\n收入 325 万元\n回款目标 90 天\n备注：初稿')
 c=client()
 const first=await c.call('review_open',{file:'简报.md'}),session=first.session
 const post=async (url,x)=>fetch(url+'submit',{method:'POST',headers:{origin:new URL(url).origin,'content-type':'application/json'},body:JSON.stringify(x)})
 const state=url=>fetch(url+'state').then(r=>r.json())
 assert.equal((await state(first.url)).server,'0.8.0')
 if(process.argv.includes('--rpc')){
  const task={baseVersion:0,global:'只改标题',decision:'revise',items:[]}
  assert.equal((await post(first.url,task)).status,200)
  assert((await (await post(first.url,task)).json()).duplicate)
  await c.stop();c=client()
  const r=await c.call('review_resume',{session}),f=await c.call('review_wait',{session})
  assert.equal(f.global,task.global)
  await assert.rejects(c.call('review_return',{session,requestId:'bad',text:'误传'}),/编号/)
  const x={session,requestId:f.requestId,text:'修改稿'}
  assert.equal((await c.call('review_return',x)).version,1)
  assert((await c.call('review_return',x)).duplicate)
  assert.equal((await post(r.url,{...task,global:'旧页面'})).status,400)
  assert.equal((await state(r.url)).resumes,1)
  return console.log('PASS durable queue, replay after restart, duplicate and stale request rejection')
 }
 b=await require('playwright').chromium.launch({executablePath:process.env.BRCHROME})
 const p=await b.newPage({viewport:{width:1280,height:720}}),errors=[]
 p.on('pageerror',e=>{errors.push(e.message);console.warn(e.message)});p.setDefaultTimeout(9500)
 const shot=n=>p.screenshot({path:path.join(root,n+'.png')})
 const click=(name,scope='body')=>p.locator(scope).getByRole('button',{name,exact:true}).click()
 const waitFor=n=>p.waitForFunction(n=>lastVersion===n&&!!work7?.s&&live8?.version===n,n)
 const initial=c.call('review_wait',{session})
 await p.goto(first.url);await p.locator('#global').fill('改标题为季度简报')
 await p.waitForFunction(()=>saveHint8.includes('已保存在'))
 await p.reload();await p.locator('#global').waitFor();assert.equal(await p.locator('#global').inputValue(),'改标题为季度简报')
 await click('提交修改意见');const f=await initial;assert.equal(f.global,'改标题为季度简报')
 const text=fs.readFileSync(path.join(root,'简报.md'),'utf8').replace('销售','季度')
 const x={session,requestId:f.requestId,text,name:'第一轮.md'}
 await c.call('review_return',x);await waitFor(1)
 await p.getByRole('checkbox',{name:'选择全部筛选结果'}).check()
 assert(await p.evaluate(()=>work7.picks.size>0))
 await click('继续修改','#lab');await p.getByLabel('本轮要求').fill('更改备注');await click('保留草稿','#modal')
 await p.waitForFunction(()=>!dirty8&&!saving8)
 await c.stop()
 await p.waitForFunction(()=>agentStatus==='offline')
 c=client()
 const r=await c.call('review_resume',{session})
 await p.goto(r.url);await waitFor(1);await click('继续修改','#lab')
 assert.equal(await p.getByLabel('本轮要求').inputValue(),'更改备注')
 assert(await p.evaluate(()=>work7.picks.size>0))
 await click('发送给 WorkBuddy','#modal')
 const f2=await c.call('review_wait',{session})
 assert.equal(f2.global,'更改备注');assert.equal(f2.baseVersion,1)
 assert((await c.call('review_return',x)).duplicate)
 await c.stop();c=client()
 const r2=await c.call('review_resume',{session}),again=await c.call('review_wait',{session})
 assert.equal(again.requestId,f2.requestId)
 await c.call('review_return',{session,requestId:f2.requestId,text:text.replace('初稿','复核稿'),name:'第二轮.md'})
 await p.goto(r2.url);await waitFor(2)
 const next=c.call('review_wait',{session})
 await click('继续修改','#lab');await p.getByLabel('本轮要求').fill('改为终稿');await click('发送给 WorkBuddy','#modal')
 const f3=await next
 await c.call('review_return',{session,requestId:f3.requestId,text:text.replace('初稿','终稿'),name:'第三轮.md'})
 await waitFor(3)
 assert.equal(await p.evaluate(()=>tab.project6.versions.length),4)
 const allTasks=async()=>assert.deepEqual(await p.evaluate(()=>work7.s.tasks.map(t=>[t.text,t.base??work7.s.left])),[['改标题为季度简报',0],['更改备注',1],['改为终稿',2]])
 await allTasks()
 assert.deepEqual(await p.evaluate(()=>splitTasks('把「跟进回款。」改为「周五前确认。」保留财务数据。').map(t=>t.text)),['把「跟进回款。」改为「周五前确认。」保留财务数据'])
 await p.getByRole('checkbox',{name:'选择全部筛选结果'}).check()
 await click('接受','.batch7')
 const pass=c.call('review_wait',{session})
 await click('确认验收','#lab');await click('确认通过','#modal')
 const approval=await pass
 assert.equal(approval.decision,'approve')
 assert(!('localEdits' in approval))
 await p.waitForFunction(()=>agentStatus==='approved')
 await p.locator('.actions7 .connect7').click();await shot('records')
 assert.equal(await p.locator('.brRows8 tr').count(),4)
 assert.equal((await state(r2.url)).resumes,2)
 await p.reload();await waitFor(3);await p.waitForFunction(()=>agentStatus==='approved')
 assert.equal(await p.evaluate(()=>tab.project6.versions.length),4)
 await allTasks()
 assert(await p.locator('#lab').getByRole('button',{name:'继续修改',exact:true}).isDisabled())
 assert(await p.evaluate(()=>work7.r.items.length>0&&work7.r.items.every(t=>t.state==='已接受')))
 assert.deepEqual(errors,[])
 console.log('PASS 3 rounds, approved, draft reload, 2 process terminations and full history',root)
}
main().catch(async e=>{console.error(e.stack,root);if(b){let p=b.contexts()[0].pages()[0];console.log((await p.locator('body').innerText()).slice(-450));await p.screenshot({path:path.join(root,'error.png')})}process.exitCode=1}).finally(async()=>{await b?.close();await c?.stop()})

