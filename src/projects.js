const studio=$('studio')
let S=null,dbHandle,writing=Promise.resolve(),loadTicket=0,renderJobs=0
function database(){
 return dbHandle??=new Promise((yes,no)=>{
 const op=indexedDB.open('BuddyReview.local.07',1)
 op.onupgradeneeded=()=>op.result.createObjectStore('projects',{keyPath:'id'})
 op.onsuccess=()=>yes(op.result);op.onerror=()=>no(op.error)})
}
async function transact(fn,write=false){
 const db=await database()
 return new Promise((yes,no)=>{
 const tx=db.transaction('projects',write?'readwrite':'readonly'),store=tx.objectStore('projects')
 let result
 tx.oncomplete=()=>yes(result?.result)
 tx.onabort=()=>no(tx.error||Error('另一窗口更新了该项目，请重新载入'))
 tx.onerror=()=>no(tx.error||Error('本机存储不可用'))
 result=fn(store,tx)
 })
}
const uid=()=>crypto.randomUUID()
const clock=s=>new Date(s).toLocaleString('zh-CN',{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hour12:false})
const ver=(p,i)=>(i===0?'原始版本':'第 '+i+' 轮修改稿')+(p.final===i?' · 最终确认稿':'')
const forPair=(s)=>s.p.reports[s.left+'-'+s.right]
const titlePair=r=>(r.A?.label||r.B?.label)||(r.a<0?'新增 '+(r.b+1):r.b<0?'删除 '+(r.a+1):String(r.a+1).padStart(2,'0')+' → '+String(r.b+1).padStart(2,'0'))
function questionList(s,prior=[]){
 const list=[]
 for(const q of s.pairs){
  for(const w of [...q.warnings,...q.changes.filter(v=>['数字','删除','图片','图表'].includes(v.type))]){
   const focus=w.y||w.x,base=q.B||q.A
   const loc=focus?.id||focus?.label||''
   const topic=[base.cid||base.id||base.name,w.type,loc,focus?.kind||'',w.detail.split(' · ')[0]].join('·')
   const key=JSON.stringify([q.id,w.type,w.detail])
   const issue={id:q.id,page:titlePair(q),type:w.type,detail:w.detail,key,topic,state:forPair(s).decisions[key]||'未解决'}
   if(w.type==='数字'&&w.x?.id&&w.y?.id&&!q.ambiguous){
    const old=prior.find(p=>p.numeric&&p.numeric.pos===q.a&&p.numeric.obj===w.x.id&&p.state==='未解决')
    const before=numeric(w.x.text||w.x.chartData).join('、'),after=numeric(w.y.text||w.y.chartData).join('、')
    if(before&&after){
     const initial=(old?.numeric.now===before?old.numeric.initial:before)
     issue.numeric={initial,now:after,pos:q.b,obj:w.y.id}
     if(initial===after&&before!==after){
      issue.reverted=true
      issue.detail='恢复原值 · '+w.detail
      issue.state=forPair(s).decisions[key]||'已解决'
     }
    }
   }
   list.push(issue)
  }
  // A silent round is not evidence that a previous numeric edit has been corrected.
  for(const t of prior){
   const n=t.numeric
   if(!n||t.state!=='未解决'||n.pos!==q.a||q.ambiguous||!q.B)continue
   const match=q.B.list.filter(z=>z.id===n.obj)
   if(match.length!==1||numeric(match[0].text||match[0].chartData).join('、')!==n.now)continue
   if(list.some(i=>i.numeric?.pos===q.b&&i.numeric.obj===n.obj))continue
   const key=JSON.stringify([q.id,'上轮待核',t.topic,n.initial,n.now])
   list.push({...t,id:q.id,page:titlePair(q),key,numeric:{...n,pos:q.b},state:forPair(s).decisions[key]||'未解决',
    detail:'沿用上轮待核 · '+n.initial+' → '+n.now+'（本轮未改动）'})
  }
 }
 return list
}
// Inherited requirements stay tied to the version the reviewer actually annotated.
function resultFor(s,t){
 const baseline=s.bases[t.base]
 if(!baseline)return evaluateTask(t,s.pairs)
 const out=evaluateTask(t,baseline.pairs,s.pairs)
 out.reference=ver(s.p,t.base)
 out.why='对照'+out.reference+'。'+out.why
 for(const e of out.evidence){
  if(e.manual||!e.id)continue
  if(e.side==='A'){e.base=t.base;e.place=out.reference+' · '+e.place}
  else{
   const row=baseline.pairs.find(r=>r.id===e.id)
   e.id=s.pairs.find(r=>r.b===row?.b)?.id
  }
 }
 return out
}
function refreshReport(s){
 const prev=s.right>1&&s.left===s.right-1?s.p.reports[(s.left-1)+'-'+s.left]?.snapshot:null
 const prior=prev?.issues||[],report=forPair(s),tasks=report.items.map(t=>({...t,result:resultFor(s,t)})),issues=questionList(s,prior)
 s.tasks=tasks;s.issues=issues
 const gone=prior.filter(t=>!issues.some(n=>n.topic===t.topic)),added=issues.filter(t=>!t.reverted&&!prior.some(n=>n.topic===t.topic))
 const restored=issues.filter(t=>t.reverted).map(t=>t.page+' · '+t.detail)
 const completed=tasks.filter(t=>t.result.status===verdicts[0]&&prev?.tasks.some(a=>a.text===t.text&&a.result.status!==verdicts[0])).map(t=>t.text)
 report.snapshot={from:ver(s.p,s.left),to:ver(s.p,s.right),original:s.p.versions[s.left].name,revised:s.p.versions[s.right].name,
  coverage:s.p.kind==='pptx'?'按 PPTX 结构检查。重叠及文字溢出为风险估算，图片、主题、母版和复杂图表需目视确认。':'按已提取的文本、公式或源码比对。',tasks,issues,
  pages:s.pairs.map(q=>({id:q.id,from:q.a+1||null,to:q.b+1||null,label:titlePair(q),match:q.manual?'人工配对':q.ambiguous?'待核':'自动',changes:q.changes.map(c=>c.type+' · '+c.detail),warnings:q.warnings.map(c=>c.type+' · '+c.detail)})),
  completed,restored,absent:gone.map(i=>i.page+' '+i.detail),added:added.map(i=>i.page+' '+i.detail),comparedWithPrior:!!prev}
 return report
}
function setStorage(s,t){s.storage=t;if(work7?.s===s)work7.updateStatus();if(s===S&&$('cacheStatus'))$('cacheStatus').textContent=t;if(s===S&&document.querySelector('.sixBar small')&&!inspection6?.single)document.querySelector('.sixBar small').textContent=t}
function commit(s=S){
 if(!s||s.removed)return Promise.resolve()
 let r=refreshReport(s);if(work7?.s===s&&work7.panel==='tasks')queueMicrotask(()=>{if(work7?.s===s)work7.draw()});r.time=s.p.updated=Date.now()
 if(s.demo){setStorage(s,'演示 · 未存档');return Promise.resolve()}
 if(!s.saved){setStorage(s,'本轮未存档');return Promise.resolve()}
 const prev=s.p.rev||0;s.p.rev=prev+1
 const snap=structuredClone(s.p)
 setStorage(s,'保存中…')
 writing=writing.then(async()=>{
  if(s.removed||s.failed)return
  try{
   await transact((store,tx)=>{
    const op=store.get(snap.id)
    op.onsuccess=()=>{
     if((op.result?.rev||0)!==prev){tx.abort();return}
     store.put(snap)
    }
   },true)
   if(s.p.rev===snap.rev)setStorage(s,'本机已保存')
  }catch(e){s.failed=true;setStorage(s,'未保存 · 请导出');toast('未保存，请导出报告。'+(e.message||'检查浏览器可用空间'))}
 })
 return writing
}
function emptyProject(name,kind,files){
 return {id:uid(),rev:0,name,kind,updated:Date.now(),final:null,versions:files.map(f=>({name:f.name,file:f,time:Date.now()})),reports:{}}
}
async function compareVersions(p,left,right,opts={}){
 const ticket=++loadTicket
 if(left===right||!p.versions[left]||!p.versions[right])return toast('请选择两个不同的版本')
 let old=S
 const tick=progress6(ticket)
 const get=async i=>{let f=p.versions[i].file
  if(opts.docs?.[i])return opts.docs[i]
  if(old?.p===p){if(i===old.left)return old.a;if(i===old.right)return old.b}
  return parse(f instanceof File?f:new File([f],p.versions[i].name),tick)}
 try{
  await tick('读取两份文件')
  const [a,b]=await Promise.all([get(left),get(right)])
  await tick('匹配页面、段落和工作表')
  if(ticket!==loadTicket)return
  if(a.kind!==b.kind||a.kind!==p.kind)throw Error('原稿和改稿须为同一类型')
  const k=left+'-'+right,prev=p.reports[(left-1)+'-'+left]
  let r=p.reports[k]
  if(!r){
   const inherited=right===left+1&&prev?prev.items.map(t=>({text:t.text,base:t.base??left-1,anchor:t.anchor,source:'沿用上轮',rule:t.rule})):[]
   r=p.reports[k]={items:[...(opts.items||inherited),...(opts.roundItems8||[])],overrides:{},decisions:{}}
  }
  const pagesA=asPages(a),pagesB=asPages(b)
  const pairs=pairsFor(pagesA,pagesB,r.overrides)
  if(!pairs.length)throw Error('无可对比内容')
  const bases={}
  for(const i of new Set(r.items.map(t=>t.base).filter(i=>Number.isInteger(i)&&i>=0&&i!==left))){
   const doc=await get(i)
   if(ticket!==loadTicket)return
   bases[i]={doc,pairs:pairsFor(asPages(doc),pagesB,p.reports[i+'-'+right]?.overrides)}
  }
  const state={p,a,b,bases,left,right,pagesA,pagesB,pairs,index:Math.max(0,pairs.findIndex(z=>z.changed)),only:false,view:opts.view||'side',side:'B',split:50,marked:true,zoom:1,panel:opts.panel||'changes',demo:!!opts.demo,saved:opts.saved!==false,storage:'',engine:'内容预览',note:'结构差异与渲染图分开计算',focus:null}
  state.guardDoc=p.guards?.length&&left!==0?await get(0):a
  const fresh=!r.inspection
  if(fresh)r.inspection=await audit6(a,b,state,p.guards||[],tick)
  if(ticket!==loadTicket)return false
  S=state
  document.body.classList.add('reviewing');studio.hidden=false
  if(fresh||!r.snapshot)commit(state);else{refreshReport(state);setStorage(state,opts.demo?'演示 · 未存档':state.saved?'本机已保存':'本轮未存档')}
  paintStudio()
  if(opts.showReport){showReport6(state);if($('modal').open)closeDlg()}
  else leaveLab6()
  if(p.kind==='pptx')getRenders(state)
 }catch(e){lastError6=e.message;toast('无法对比 · '+e.message);return false}finally{tick.end()}
 return true
}
async function getRenders(s,retry=false){
 const update=(engine,msg)=>{
  s.engine=engine;s.note=msg
  if(S===s&&!studio.hidden){refreshEngine();mountRail();mountView();if(work7?.s===s)work7.renderDocs()}
 }
 if(s.a.renders&&s.b.renders)return update('LibreOffice 实景','预览可能受本机字体影响，改动只取文件结构')
 if(network||location.protocol==='file:')return update('内容预览','未使用本机渲染服务。字号、折行及重叠仅供核查，建议用桌面启动器打开')
 try{
  let r=await fetch('/office');if(!r.ok||!r.headers.get('Content-Type')?.includes('json'))throw Error('未连接本机渲染服务')
  let cfg=await r.json();if(!cfg.ready)throw Error('本机未找到 '+cfg.missing.join('、'))
  update('渲染中','先显示结构预览，Office 页面就绪后自动切换')
  async function one(d){
   if(d.renders)return
   if(!d.renderJob||retry)d.renderJob=(async()=>{
    let r
    for(let n=0;n<50;n++){
     if(s!==S&&n>0)throw Error('已切换版本')
     r=await fetch('/render?n='+d.pages.length,{method:'POST',headers:{'Content-Type':'application/octet-stream','X-BR':'0.8'},body:d.file})
     if(r.status!==429)break
     await new Promise(resolve=>setTimeout(resolve,1400))
    }
    let data=await r.json();if(!r.ok||data.images?.length!==d.pages.length)throw Error(data.error||'页数不一致')
    d.renders=data.images
   })().catch(e=>{delete d.renderJob;throw e})
   return d.renderJob
  }
  await Promise.all([one(s.a),one(s.b)])
  update('LibreOffice 实景','Office 图片仅作预览，文件结构用于判断改动。字体替代或复杂图表请复核')
 }catch(e){update('内容预览',e.message+'，已降级。版式、折行及区域框仅供核查')}
}
async function loadProject(p){
 const i=p.versions.length-1
 await compareVersions(p,i-1,i,{showReport:!legacy6})
}
function pickFile(accept,fn){
 const input=document.createElement('input');input.type='file';input.accept=accept
 input.onchange=async()=>{const f=input.files[0];if(f)try{await fn(f)}catch(e){toast(e.message)}}
 input.click()
}
const accepts=Object.values(kinds).map(t=>t[3]).join(',')
function newCompare(first=null,initial=[],second=null,guards=[]){
 let docs=[first,second],name=el('input');name.type='text';name.maxLength=90;name.placeholder='项目名称（默认取原稿文件名）'
 const wrap=el('div','doublePick')
 for(let i=0;i<2;i++){
  const col=el('div','pick'),f=el('input');f.type='file';f.accept=accepts;f.setAttribute('aria-label',i?'上传改稿':'上传原稿')
  const label=el('strong','',docs[i]?.name||'选择文件或拖入此处')
  const update=file=>{if(!file)return;docs[i]=file;label.textContent=file.name}
  col.ondragover=e=>{e.preventDefault();e.stopPropagation()}
  col.ondrop=e=>{e.preventDefault();e.stopPropagation();update(e.dataTransfer.files[0])}
  f.onchange=()=>update(f.files[0])
  col.append(icon(i?'FileCheck2':'FileText',24),el('b','',i?'02   改稿':'01   原稿'),label,f);wrap.append(col)
 }
 const temp=el('input');temp.type='checkbox'
 const t=el('label','line');t.append(temp,'仅临时查看，不存入本机历史')
 const err=el('p','danger')
 const start=btn('ArrowLeftRight','开始对比',async()=>{
  if(!docs.every(Boolean))return err.textContent='请先选择两份同类型文件'
  start.disabled=true
  try{
   const k=ext(docs[0].name)
   if(k!==ext(docs[1].name))throw Error('两份文件格式须一致')
   let p=emptyProject(name.value.trim()||docs[0].name.replace(/\.[^.]+$/,''),k,docs)
   if(docs[0]===first)p.guards=guards
   else initial=[]
   if(await compareVersions(p,0,1,{items:initial,saved:!temp.checked,showReport:!legacy6})){closeDlg()}
   else err.textContent=lastError6||'请确认文件可正常打开且未加密'
  }catch(e){err.textContent=e.message}finally{start.disabled=false}
 },'primary')
 dialog('新建对比项目',[name,wrap,el('small','','PPTX 支持逐页对照，其他稿件比对提取的文字或公式。默认在本浏览器保存版本副本、评审意见与验收报告。'),t,err],[btn('','取消',closeDlg,'border'),start])
}
function appendVersion(s){
 pickFile(kinds[s.p.kind][3],async f=>{
  if(S!==s)return
  if(s.p.final!=null&&!confirm('新增一轮会取消当前最终稿标记，仍保留所有版本。继续吗？'))return
  const d=await read6(f)
  if(d.kind!==s.p.kind)throw Error('请使用同类型文件')
  const n=s.p.versions.length,p={...s.p,final:null,versions:[...s.p.versions,{name:f.name,file:f,time:Date.now()}]}
  await compareVersions(p,n-1,n,{docs:{[n]:d},saved:s.saved,demo:s.demo,showReport:!legacy6})
 })
}
function exportReport(s,format='md',r=forPair(s)){
 const snap=r.snapshot
 let md=['# '+s.p.name+' · '+snap.from+' → '+snap.to,snap.original+' → '+snap.revised,new Date(r.time).toLocaleString('zh-CN'),snap.coverage,'## 验收意见']
 for(const t of snap.tasks){
  md.push('### '+t.result.status+' · '+t.text,(t.result.manual?'人工确认 · ':'规则检查 · ')+t.result.why,...t.result.evidence.map(e=>'- '+(e.side==='A'?'原稿':'改稿')+' '+e.place+' '+e.detail))
 }
 md.push('## 文件差异',...snap.pages.flatMap(p=>['### '+p.label+' · '+p.match,...p.changes.map(c=>'- '+c),...p.warnings.map(c=>'- 待核 · '+c)]),'## 问题状态',...snap.issues.map(x=>'- '+x.page+' · '+x.state+' · '+x.detail),'## 上轮后已解决或本轮未再检出',...snap.completed,...(snap.restored||[]),...snap.absent,'## 本轮新增或首次发现',...snap.added)
 download(format==='json'?JSON.stringify(snap,null,2):md.join('\n\n'),s.p.name+'-'+snap.from+'-'+snap.to+'-验收.'+format)
}
function exitStudio(){loadTicket++;studio.hidden=true;document.body.classList.remove('reviewing');studio.replaceChildren();S=null}
async function libraryDlg(){
 await writing;let list
 try{list=await transact(st=>st.getAll())}catch{return toast('浏览器未开放本机历史存储，仍可临时对比')}
 const box=el('div','prList')
 function deletion(p){
  const yes=btn('Trash2',p?'确认删除项目副本':'确认清空全部历史',async()=>{
   yes.disabled=true
   try{
    await writing
    await transact(st=>p?st.delete(p.id):st.clear(),true)
    for(const t of [...Object.values(tabs),tab])if(t?.project6?.id&&(!p||t.project6.id===p.id))delete t.project6
    if(S&&S.saved&&!S.demo&&(!p||S.p.id===p.id)){S.removed=true;exitStudio();if(!network)home6()}
    if(lab6.classList.contains('home7'))home6(homeMode7)
    closeDlg();toast('本浏览器中的历史已删除，用户原文件未改动');libraryDlg()
   }catch(e){toast(e.message);yes.disabled=false}
  },'error')
  dialog(p?'删除「'+p.name+'」？':'清空全部本机历史？',[el('p','','仅永久删除本浏览器当前地址内'+(p?'该项目的 '+p.versions.length+' 份':'所有项目的')+'缓存副本、批注、核查状态和报告。不会删除电脑中的原文件，也不会删除你另行下载的版本。此操作无法撤销。')],[btn('','取消',libraryDlg,'border'),yes])
 }
 for(let p of list.sort((a,b)=>b.updated-a.updated)){
  let info=el('div','grow');info.append(el('b','',p.name),el('small','',kinds[p.kind][0]+' · '+p.versions.length+' 个版本 · '+clock(p.updated)+(p.final!=null?' · 已定稿':'')))
  box.append(row(info,btn('','打开',async()=>{await loadProject(p);closeDlg()},'active'),btn('Trash2','',()=>deletion(p),'border','删除 '+p.name)))
 }
 if(!list.length)box.append(el('p','muted','暂无已保存的项目。'))
 const clear=btn('Trash2','清空历史',()=>deletion(null),'error');clear.disabled=!list.length
 dialog('我的项目',[el('small','','仅保存在本机当前浏览器及此地址。清理浏览器数据会丢失副本，请及时下载重要版本。'),box],[clear,gap(),btn('Plus','新建对比',()=>newCompare(),'primary')])
}
