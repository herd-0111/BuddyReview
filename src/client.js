let agentStatus='connecting',live8=null,extra8='',unsaved8='',seq8=0,dirty8=false,saving8=false,synching8=false,saveTimer8,retry8=0,clock8=0,reloaded8=false,saveHint8='',paused8=false,ended8=false,pollTimer8
const tt8=ts=>ts?new Date(ts).toLocaleTimeString('zh-CN',{hour12:false,hour:'2-digit',minute:'2-digit',second:'2-digit'}):'—'
const elapsed8=ms=>{const n=Math.max(0,Math.floor(ms/1000));return Math.floor(n/60)+' 分 '+String(n%60).padStart(2,'0')+' 秒'}
function liveLabel8(){
 if(!live8)return '正在连接'
 if(paused8)return '同步已暂停'
 if(agentStatus==='offline')return '连接中断 · 正在重试'
 if(agentStatus==='approved')return '已验收'
 if(agentStatus==='received')return '已读取 · 等待改稿'
 if(agentStatus==='queued')return live8.job?.decision==='approve'?'已提交验收':'已提交 · 待客户端读取'
 if(agentStatus==='idle')return '暂未收到等待请求'
 return (lastVersion?'第 '+lastVersion+' 轮已回传 · ':'')+(agentStatus==='waiting'?'等待批注':'等待连接')
}
function showAgent(){
 const labels={connecting:'评审服务已连接',waiting:'WorkBuddy 等待批注',idle:'暂未检测到等待',received:'WorkBuddy 已读取',returned:'WorkBuddy 已回传',queued:'已提交 · 待读取',approved:'已验收',offline:paused8?'同步已暂停':'正在重连'}
 const link=$('link'),foot=$('bottom')
 link.className=['offline','idle'].includes(agentStatus)?'signal error':'signal'
 link.textContent=labels[agentStatus]||labels.connecting
 if(tab?.sent==='revise'&&!tab.newDoc&&agentStatus==='received'){
  const p=foot.querySelector('.notice:last-of-type')
  if(p)p.textContent='WorkBuddy 已读取批注，等待改稿。'
 }
 if(!network)return
 let b=$('log8')
 if(!b){b=btn('History','联动记录',trace8,'border');b.id='log8';$('help').before(b)}
 let tip=$('agentTip')
 const message=agentStatus==='idle'?'暂未收到新的等待请求。意见仍可暂存，任务结束后需在 WorkBuddy 恢复会话。':agentStatus==='offline'?(paused8?'已暂停同步，恢复后读取最新一轮。':'连接中断，将自动重试。批注暂存在此页。'):saveHint8
 if(message&&!tip){tip=el('div','hint8');tip.id='agentTip';foot.prepend(tip)}
 if(message)tip.textContent=message
 else tip?.remove()
}
async function api(p,opts={}){
 const r=await fetch(p,{...opts,cache:'no-store',signal:AbortSignal.timeout(p.startsWith('revision')||p==='original'?30000:9000)})
 if(!r.ok)throw Error((await r.json().catch(()=>({}))).error||'无法连接本地服务')
 return r
}
const post8=(p,obj)=>api(p,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(obj)})
const storage8=()=> 'br8:'+location.pathname+lastVersion
function draft8(){
 if(!tab||!live8||live8.job||lastVersion!==live8.version)return
 if(!lastVersion)return {notes:tab.notes,guards:tab.guards||[],global:tab.global,edits:[]}
 const w=work7
 if(!w||w.s.right!==lastVersion||w.s.left!==lastVersion-1||w.s.queued7||w.s.approved7)return
 const edits=w.r.items.flatMap((x,i)=>x.comment||w.picks.has(x)||x.state!==states6[0]?[[i,x.state,x.comment||'',w.picks.has(x)]]:[])
 return {notes:[],global:extra8,guards:w.r.guards||[],edits}
}
function submitRound8(feedback){
 // Local decisions are retained separately. No unsent notes are passed to the model.
 const edits=draft8()?.edits||[]
 return post8('submit',{...feedback,localEdits:edits.map(([index,state])=>[index,state])})
}
function restoreDecisions8(w,localEdits){
 if(!w||!Array.isArray(localEdits))return
 for(const [i,state] of localEdits)if(w.r.items[i]&&states6.includes(state))w.r.items[i].state=state
 w.draw()
}
function draftChanged8(){
 if(!network||!live8||ended8)return
 const d=draft8();if(!d)return
 unsaved8=JSON.stringify({version:lastVersion,draft:d})
 dirty8=true;saveHint8='正在保存草稿…'
 try{sessionStorage.setItem(storage8(),unsaved8)}catch{}
 clearTimeout(saveTimer8);saveTimer8=setTimeout(saveDraft8,430)
}
async function saveDraft8(){
 if(!dirty8||saving8||!unsaved8||paused8||ended8||live8?.job)return
 const value=unsaved8,version=lastVersion,key=storage8()
 saving8=true
 try{
  const result=await (await post8('draft',{...JSON.parse(value),seq:seq8})).json()
  if(version===lastVersion&&!live8?.job){
   seq8=result.seq
   if(unsaved8===value){
    dirty8=false;saveHint8='草稿已保存在本机'
    try{sessionStorage.removeItem(key)}catch{}
   }else saveTimer8=setTimeout(saveDraft8,100)
  }
 }catch(e){saveHint8=e.message.includes('另一窗口')?'另一窗口更新了草稿，请先备份当前意见再刷新。':'草稿待同步，请勿关闭此页。'}
 finally{saving8=false;showAgent();work7?.updateStatus()}
}
async function submit(decision){
 if(!editable())return
 if(decision==='revise'&&!tab.notes.length&&!tab.global.trim()&&!tab.guards?.length)return toast('请先添加批注或整体要求。')
 if(paused8)return trace8()
 pending=true;body();side()
 try{
  await post8('submit',{...payload(decision),baseVersion:0})
  tab.sent=decision;clearDraft8();toast(decision==='revise'?'已提交，等待 WorkBuddy 读取':'已提交验收')
 }catch(e){toast('提交未确认：'+e.message)}
 finally{pending=false;side();requestSync8()}
}
function clearDraft8(){
 try{sessionStorage.removeItem(storage8())}catch{}
 clearTimeout(saveTimer8);dirty8=false;unsaved8='';saveHint8='';extra8=''
}
function applyEdits8(w,d){
 if(!w||!d)return
 for(const [i,state,comment,picked] of d.edits||[]){
  const t=w.r.items[i];if(!t)continue
  if(states6.includes(state))t.state=state
  t.comment=String(comment||'');if(picked)w.picks.add(t)
 }
 if(d.guards){w.r.guards=w.s.p.guards=d.guards}
 extra8=d.global||'';w.draw()
}
function restoreDraft8(h){
 let draft=h.draft,local=false
 try{const l=sessionStorage.getItem(storage8());if(l){draft=JSON.parse(l).draft;local=true}}catch{}
 if(!draft)return
 if(!lastVersion){tab.notes=draft.notes;tab.global=draft.global;tab.guards=draft.guards;paint()}
 else applyEdits8(work7,draft)
 if(local)draftChanged8()
 else saveHint8='已恢复本机草稿'
}
function requestSync8(ms=80){
 if(paused8||ended8)return
 clearTimeout(pollTimer8);pollTimer8=setTimeout(sync,ms)
}
async function sync(){
 if(synching8||paused8||ended8)return
 synching8=true
 try{
  const s=await (await api('state')).json()
  if(paused8)return
  const first=!tab,prev=live8,history=first||s.version!==lastVersion?await(await api('history')).json():null
  if(history&&history.version!==s.version)return
  if(first){
   const doc=await parse(new File([await (await api('original')).blob()],s.name))
   tab=makeTab(doc);mode=doc.kind;paint()
   reloaded8=!!(s.resumes||s.version||history?.draft||s.job)
  }
  if(s.feedback&&!tab.sent){tab.sent=s.feedback.decision;tab.global=s.feedback.global;tab.notes=s.feedback.items;tab.guards=s.feedback.protect||[];paint()}
  if(first||s.version>lastVersion)seq8=history.draftSeq
  if(s.version>lastVersion){
   clearDraft8()
   for(let n=lastVersion+1;n<=s.version;n++){
    const rec=history.rounds.find(t=>t.baseVersion===n-1)
    if(rec&&work7?.s?.right===n-1){
     restoreDecisions8(work7,history.decisions?.[n-1])
     for(const item of work7.r.items){
      const x=rec.corrections?.find(q=>q.where===where7(item)&&q.raw===item.after)
      if(x){item.sent=true;if(x.comment||x.action)item.comment=x.comment||x.action}
     }
     if(rec.protect?.length)work7.s.p.guards=rec.protect
    }
    const d=await parse(new File([await(await api('revision?v='+n)).blob()],s.files[n].name))
    if(n>1&&rec){
     // Structured feedback also has a verbose export in global. Do not parse it twice.
     const src='第 '+n+' 轮'
     d.roundItems8=rec.corrections?.length?rec.corrections.map(c=>({
      text:c.where+' · '+(c.action||'人工复核'),source:src,rule:'manual',
      anchor:{kind:'comment',where:c.where,quote:c.raw||c.context||'',to:c.action||''},base:n-1
     })):tasksFrom(rec).map(t=>({...t,source:src,base:n-1}))
    }
    lastVersion=n
    try{await revision(d);if(!legacy6&&tab.project6?.versions.length!==n+1)throw Error('未完成版本对比，请刷新重试')}
    catch(e){lastVersion=n-1;throw e}
    if(tab.project6)tab.project6.versions.forEach((v,i)=>v.time=s.files[i].time)
   }
   if(!first)toast('已收到 WorkBuddy 改稿')
  }
  live8=s;clock8=Date.now();agentStatus=s.agent;mcpTest7=!!s.testClient
  if(s.job){clearDraft8();if(s.job.decision==='approve')tab.sent='approve'}
  if(first&&!s.job)restoreDraft8(history)
  if(history&&s.job&&s.version)restoreDecisions8(work7,history.decisions?.[s.version])
  if(work7&&work7.s.right===s.version){
   const w=work7
   w.s.queued7=s.job?.decision==='revise';w.s.approved7=s.job?.decision==='approve'
   if(w.s.approved7)w.s.p.final=s.version
  }
  if(retry8>0){reloaded8=true;toast('连接已恢复，已同步最新状态')}
  retry8=0;showAgent();work7?.updateStatus()
  if(dirty8&&!saveHint8.includes('另一窗口'))saveDraft8()
  if($('trace8'))renderTrace8()
 }catch(e){
  retry8++;agentStatus='offline';showAgent();work7?.updateStatus()
  if(!tab)$('stage').replaceChildren(el('p','paper','暂时无法载入，正在重试。'+e.message))
  if($('trace8'))renderTrace8()
 }finally{
  synching8=false
  if(agentStatus!=='approved')requestSync8(Math.min(12000,1500*2**Math.min(3,retry8)))
 }
}
function trace8(){
 const box=el('div','trace8');box.id='trace8'
 dialog('WorkBuddy 联动记录',[box],[])
 renderTrace8()
}
function renderTrace8(){
 const box=$('trace8'),s=live8
 if(!box||!$('modal').open)return
 const rows=[]
 if(s){
  const top=mk7('brInfo8',flag7('Link2',liveLabel8(),['idle','offline'].includes(agentStatus)?'warn':'ok'),small7('BuddyReview 0.8'+(s.testClient?' · 测试客户端':'')))
  rows.push(top,el('strong','',s.name))
  const metrics=mk7('brStats8')
  const pairs=[['累计回传',s.rounds.length+' 次'],['服务恢复',s.resumes+' 次'],['当前轮等待请求',s.polls+' 次']]
  for(const [k,v] of pairs)metrics.append(mk7('',small7(k),el('b','',v)))
  rows.push(metrics)
  if(s.resumes)rows.push(el('p','hint8','已于 '+tt8(s.restored)+' 恢复服务会话，已找回 '+s.files.length+' 个版本。'))
  else if(reloaded8)rows.push(el('p','hint8','已从本机恢复会话，当前共 '+s.files.length+' 个版本。'))
  const table=el('table','brRows8')
  for(const values of [['版本','提交时间','读取时间','回传时间','提交前等待'],...s.rounds.map(q=>['第 '+(q.baseVersion+1)+' 稿',tt8(q.at),tt8(q.readAt),tt8(q.returned),elapsed8(q.at-q.waitSince)])]){
   const tr=el('tr');for(const x of values)tr.append(el('td','',x));table.append(tr)
  }
  if(s.rounds.length)rows.push(table)
  if(s.job)rows.push(el('div','brLine8',s.job.decision==='approve'?(s.job.readAt?'验收完成 · '+tt8(s.job.readAt)+' 客户端已读取':'已提交通过，等待读取'):'已于 '+tt8(s.job.at)+' 提交 · '+(s.job.readAt?tt8(s.job.readAt)+' 已读取':'等待读取')))
  else rows.push(el('div','brLine8','本轮已过 '+elapsed8(s.time-s.opened)+' · 最近等待请求 '+tt8(s.lastPoll)))
  rows.push(small7('恢复副本仅保存在本机，超过 24 小时没有新写入或等待请求后过期。'+(saveHint8||'')))
 }
 if(agentStatus==='offline'||agentStatus==='idle')rows.push(el('p','notice','若 WorkBuddy 任务已结束，请在原任务中让它用原 session 调用 review_resume，并继续 review_wait。服务重启后使用新链接。'))
 box.replaceChildren(...rows)
 const actions=[btn('','关闭',closeDlg,'border')]
 if(!ended8&&agentStatus!=='approved'){
  actions.push(btn('RefreshCcw',paused8?'恢复同步':'立即重连',()=>{paused8=false;requestSync8(0);closeDlg()},'primary'))
  if(!paused8)actions.unshift(btn('','暂停同步',()=>{paused8=true;clearTimeout(pollTimer8);agentStatus='offline';showAgent();work7?.updateStatus();renderTrace8()},'border'))
 }
 if(agentStatus==='approved'&&!ended8)actions.unshift(btn('Trash2','删除恢复副本',async()=>{
  if(!confirm('仅删除本次联动在本机的恢复副本、批注和会话记录。已下载的文件和用户原稿不受影响。确认删除？'))return
  try{await post8('forget',{confirm:true});ended8=true;clearDraft8();closeDlg();toast('已清除本次会话恢复副本')}catch(e){toast(e.message)}
 },'border'))
 $('foot').replaceChildren(...actions)
}
function additional8(w){
 const t=field('本轮要求',extra8,'写下这轮想修改的内容，其他内容保持不变。')
 t.rows=5;t.oninput=()=>{extra8=t.value;draftChanged8()}
 const version=lastVersion,msg=el('p','',w.r.revised+' · 第 '+(version+1)+' 轮')
 const send=btn('Send','发送给 WorkBuddy',async()=>{
  if(!t.value.trim())return t.focus()
  if(work7!==w||lastVersion!==version||w.s.right!==version||w.s.queued7||w.s.approved7||paused8)return toast('请回到最新稿并恢复同步。')
  send.disabled=true
  try{
   await submitRound8({decision:'revise',baseVersion:version,global:t.value.trim(),items:[],corrections:[],protect:w.r.guards||[]})
   clearDraft8();w.s.queued7=true;closeDlg();w.draw();toast('修改要求已提交，等待 WorkBuddy 读取。');requestSync8()
  }catch(e){msg.textContent='提交未确认，请稍后核对联动记录。'+e.message;send.disabled=false}
 },'primary')
 dialog('继续修改',[msg,t,small7('本次只提交上面的要求和保护项。未涉及的内容保持不变。')],[btn('','保留草稿',closeDlg,'border'),send],t)
}
if(network){
 window.addEventListener('online',()=>requestSync8())
 window.addEventListener('offline',()=>{agentStatus='offline';showAgent();work7?.updateStatus()})
 window.addEventListener('pagehide',()=>{if(dirty8&&unsaved8&&!saving8&&!paused8)fetch('draft',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...JSON.parse(unsaved8),seq:seq8}),keepalive:true}).catch(()=>{})})
}


bind('close','X','',closeDlg)
bind('export','Download','导出',exportsDlg)
bind('help','CircleHelp','',()=>dialog('使用 BuddyReview',[
 el('h3','','本地评审'),el('p','','双击离线工作台，选择文件或粘贴文章。每个分类保留一份当前文档，刷新或关闭前请导出评审意见。可载入同类型改稿进行对比。'),
 el('h3','','WorkBuddy 联动'),el('p','','在 WorkBuddy 中使用 buddyreview 发起评审。提交意见后，保持会话运行。客户端在等待中时可自动改稿并回传。同一链接可在客户端持续等待时继续提交修订要求。'),
 el('h3','','预览范围'),el('p','','Office 采用内容预览。网页默认禁用脚本。只对可信原型打开交互预览。公式只做基础核查，示例数据仅供演示。原文件不会被覆盖。')
],[btn('Check','知道了',closeDlg,'primary')]))
if(!network){
 document.ondragover=e=>e.preventDefault()
 document.ondrop=e=>{e.preventDefault();if(!$('lab').hidden)return toast('请把文件拖入对应的上传区。');if(!$('modal').open&&e.dataTransfer.files.length===1)importFile(e.dataTransfer.files[0]);else toast('请一次拖入一份文件。')}
 switchTo('article')
}else{ $('stage').append(el('p','paper','正在读取 WorkBuddy 稿件…'));sync() }
