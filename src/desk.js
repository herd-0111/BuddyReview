// Top-level inspection workspace. Filters never rewrite the underlying report.
const pending7=t=>states6.indexOf(t.state)<2
const shade7={red:'bad',amber:'warn',green:'ok',blue:'info',gray:'muted'}
const symbol7={red:'CircleAlert',amber:'TriangleAlert',green:'CircleCheck',blue:'Info',gray:'Check'}
const risk7={red:'异常',amber:'需核查',blue:'一般变化',green:'已通过',gray:'已忽略'}
const where7=t=>(t.to||t.from)?.where||'全文'
function showReport6(s){
 const r=s.solo||forPair(s).inspection
 clearView7();unhide6();inspection6=r
 lab6.className='ui7 desk7'
 const single=r.single,atlas=buildAtlas7(s,r)
 const w=work7={s,r,atlas,abort:new AbortController(),panel:'issues',rail:mk7('rail7'),center:mk7('center7'),right:mk7('results7'),idx:0,selected:r.items[0],picks:new Set(),undo:[],metric:-1,view:single||opts7.single||innerWidth<740?'flip':'side',zoom:1,marked:!opts7.hide,side:'B',split:50,full:false,task:0,page:0}
 const {signal}=w.abort
 const status=small7(''),link=btn('Link2','配置',network?trace8:connect7,'connect7'),approve=btn('CheckCheck','确认验收',confirmReview,'primary')
 const head=mk7('head7',logo7(),divider())
 if(!network)head.append(btn('Home7','首页',()=>home6()),icon('ChevronRight',15))
 head.append(el('strong','projectName7',single?'单份文件检查':s.p.name),status,gap())
 const tabs=mk7('tabs7')
 for(const [id,name,i] of [['issues','检查报告','ScanSearch'],['tasks','验收清单','ClipboardCheck'],['history','版本历史','History']]){
  if(single&&id!=='issues')continue
  const b=btn(i,name,()=>w.switchPanel(id));b.dataset.id=id;tabs.append(b)
 }
 head.append(tabs,gap())
 if(!single){
  head.append(btn('Layers3','对比版本',()=>pairPick(s),'border'))
  if(!network)head.append(btn('FilePlus2','检查下一稿',()=>appendVersion(s),'border'))
 }
 if(single&&!network)head.append(btn('FilePenLine','打开批注台',async()=>{await importFile(s.b.file);if(tab?.doc.file===s.b.file){leaveLab6();if(S)exitStudio()}},'border'),btn('ArrowLeftRight','对比改稿',()=>newCompare(s.b.file),'border'))
 const extras=()=>dialog('工作区工具',[btn('CircleHelp','键盘快捷键',keyHelp7,'border'),btn('Info','查看检测范围',scope,'border'),btn('Link2','WorkBuddy 联动配置',connect7,'border'),...(!single?[btn('PanelsTopLeft','打开详细对比台',()=>{closeDlg();leaveLab6();paintStudio()},'border')]:[])],[btn('','关闭',closeDlg)])
 head.append(btn('Ellipsis','',extras,'','更多工具'))
 const body=mk7('workspace7'),stats=mk7('metrics7'),controls=mk7('filters7'),grid=mk7('deskGrid7'),area=mk7('reports7',stats,controls,grid)
 const bottom=mk7('actions7',link,gap(),btn('FileDown','导出报告',()=>export6(r),'border'),btn('NotebookPen','生成修改指令',()=>send(false),'border'),btn('Send','发送给 WorkBuddy',()=>send(true),'border'),approve)
 let more8
 if(network)bottom.insertBefore(more8=btn('PencilLine','继续修改',()=>{if(paused8)return trace8();if(!latest()||s.approved7||s.queued7)return toast('请从当前会话最新的未提交版本发起返修。');additional8(w)},'border'),bottom.lastChild)
 lab6.replaceChildren(head,body,bottom)
 const latest=()=>network&&s.p?.bridge===location.pathname&&s.p.versions.at(-1).file===tab.newDoc?.file&&s.right===s.p.versions.length-1
 function scope(){dialog('检测范围',[el('b','','本轮已检查'),el('p','',r.range),el('b','','仍需人工核对'),el('p','',r.limits),small7(new Date(r.time).toLocaleString('zh-CN'))],[btn('Check','知道了',closeDlg,'primary')])}
 w.updateStatus=()=>{
  status.textContent=single?'临时检查':s.storage||''
  status.className=s.failed?'danger':''
  const state=agentStatus==='offline'?'连接异常':s.approved7?'已验收':s.queued7?(agentStatus==='received'?'已读取':'已提交'):({waiting:'等待接收',received:'已读取',returned:'已回传',idle:'未在等待'})[agentStatus]||'本机会话'
  const tag=network?(mcpTest7?'MCP 测试客户端':'WorkBuddy')+' · '+state:'WorkBuddy 未连接'
  link.replaceChildren(flag7('Link2',network?(mcpTest7?'MCP 测试客户端':'WorkBuddy')+' · '+liveLabel8():tag,network&&!['offline','idle'].includes(agentStatus)?'ok':'muted'),label7(network?'联动记录':'配置'))
  const loading=network&&(!live8||live8.version!==lastVersion||s.right>live8.version)
  approve.disabled=!!(loading||s.approved7||s.queued7)
  if(more8)more8.disabled=approve.disabled||!latest()
  const done=single?s.confirmed:s.p.final===s.right
  approve.replaceChildren(icon('CheckCheck'),done?'已确认验收':'确认验收')
 }
 function persist(){draftChanged8();if(!single){if(s.p.final===s.right)s.p.final=null;commit(s)}else s.confirmed=false;w.updateStatus()}
 function send(actual){
  if(actual&&!network)return connect7()
  if(actual&&network&&live8?.version!==lastVersion)return toast('正在同步历史版本，请稍后再试。')
  if(actual&&(!latest()||s.approved7||s.queued7))return toast('请从当前会话最新的未提交版本发起返修。')
  if(actual&&paused8)return trace8()
  if(actual&&!w.picks.size)return additional8(w)
  if(!w.picks.size){w.switchPanel('issues');if(w.hideR)w.toggle('R');return toast('请先勾选问题，或按 X 选中当前项。')}
  redo6(s,r,[...w.picks],()=>{persist();w.draw()},actual)
 }
 function confirmReview(){
  const todo=r.items.filter(pending7).length,err=el('p','danger')
  const incomplete=s.tasks?.filter(t=>t.result.status!=='已完成').length||0
  const connected=latest()
  if(network&&paused8)return trace8()
  if(network&&(!connected||s.queued7||s.approved7))return toast('请先返回当前会话最新的未提交版本。')
  const confirm=btn('Check','确认通过',async()=>{
   confirm.disabled=true
   try{
    if(connected){
     await submitRound8({decision:'approve',baseVersion:lastVersion,global:'',items:[]})
     tab.sent='approve';s.approved7=true;clearDraft8();requestSync8()
    }
    if(single)s.confirmed=true
    else{s.p.final=s.right;await commit(s)}
    closeDlg();w.draw();toast(s.failed?'本机保存失败，请先导出。':'已确认验收，保留原有处理记录。')
   }catch(e){err.textContent=e.message;confirm.disabled=false}
  },'primary')
  dialog('确认验收',[el('strong','',r.revised),flag7(todo?'TriangleAlert':'CircleCheck',todo?'仍有 '+todo+' 项未处理或需恢复':'没有待处理的检查项',todo?'warn':'ok'),el('p','',connected?'会向当前 MCP 会话提交通过，结束本轮任务。':single||!s.saved||s.demo?'仅标记本次验收，关闭前请导出。':'将所选改稿标为项目最终确认稿，保留所有版本。'),...(incomplete?[el('p','danger','验收清单另有 '+incomplete+' 项尚未标为已完成。')]:[]),el('p','','验收不会改变单项结论，也不会覆盖文件。'),err],[btn('','返回',closeDlg,'border'),confirm])
 }
 w.protect=safe7(()=>openProtection6(s,r,safe7(async guards=>{
  const tick=progress6()
  try{
   const next=await audit6(s.a,s.b,s,guards,tick)
   const key=t=>JSON.stringify([t.type,t.from?.uid,t.to?.uid,t.before,t.after])
   const old=new Map(r.items.map(t=>[key(t),t]))
   for(const t of next.items){const v=old.get(key(t));if(v){t.state=v.state;t.comment=v.comment;t.sent=v.sent}}
   s.p.guards=guards;forPair(s).inspection=next;persist();showReport6(s)
  }finally{tick.end()}
 })))
 const search=el('input');search.type='search';search.placeholder='搜索位置、内容';search.setAttribute('aria-label','搜索问题')
 const sel=(name,placeholder,values)=>select5(name,[['',placeholder],...values],'',()=>filter())
 const risk=sel('风险类型','全部风险',Object.entries(risk7)),cat=sel('变化类型','全部类型',categories6.map(c=>[c,c])),state=sel('处理状态','全部状态',states6.map(c=>[c,c]))
 const just=box7('仅未处理',false,()=>filter())
 const undo=btn('Undo2','撤销',revert,'','撤销上次操作')
 const leftBtn=btn('Left7','',()=>w.toggle('L'),'','切换左栏'),rightBtn=btn('East7','问题列表',()=>w.toggle('R'),'','切换右栏')
 controls.append(leftBtn,mk7('search7',icon('Search',16),search),risk,cat,state,node5('label','line',just,'仅未处理'),btn('RefreshCcw','重置',()=>filter(-1)),gap(),undo,btn('Info','范围',scope),rightBtn)
 search.oninput=()=>filter()
 function filter(metric){
  if(metric!=null){w.metric=metric;search.value=cat.value=state.value=risk.value='';just.checked=false}
  w.page=0;w.selected=null;w.draw()
 }
 const tests=single?[()=>true,...['公式','数字','重复内容','格式与布局'].map(k=>t=>t.cat===k),pending7]:[t=>!t.checkOnly,t=>t.keyNum,t=>t.newData,t=>t.newRule,t=>t.lockIssue,pending7]
 function compute(){
  const term=search.value.trim().toLowerCase()
  w.visible=r.items.filter(t=>(w.metric<0||tests[w.metric](t))&&(!cat.value||t.cat===cat.value||(cat.value==='业务规则'&&t.rule))&&(!state.value||t.state===state.value)&&(!risk.value||level6(t)===risk.value)&&(!just.checked||pending7(t))&&(!term||[t.type,t.from?.where,t.to?.where,t.before,t.after,t.context,t.why,t.comment].join(' ').toLowerCase().includes(term)))
  if(!w.visible.includes(w.selected))w.selected=w.visible[0]||null
  if(w.selected){w.idx=atlas.positions.get(w.selected)??0
   if(w.view==='flip'&&(!w.selected.from||!w.selected.to))w.side=w.selected.to?'B':'A'
  }
  const names=single?['检查提示','公式','数字','重复内容','格式与布局','待人工确认']:labels6
  stats.replaceChildren(...names.map((name,i)=>{
   const n=r.items.filter(tests[i]).length
   const b=btn('','',()=>filter(w.metric===i?-1:i),'metric7 '+['brandTone','bad','info','warn','bad','warn'][i]+(i===w.metric?' picked7':''),name)
   b.append(icon((single?['ScanSearch','Sigma','ChartNoAxesCombined','Copy','Rows3','CircleAlert']:['Diff','Sigma','FilePlus2','TriangleAlert','LockKeyhole','CircleDot'])[i],18),label7(name),el('b','',n))
   b.setAttribute('aria-pressed',i===w.metric);return b
  }))
 }
 const savePoint=(list)=>({list:[...list].map(t=>[t,t.state,t.comment]),picked:new Set(w.picks),final:s.p?.final,confirmed:s.confirmed})
 function remember(point){w.undo.push(point);if(w.undo.length>50)w.undo.shift();persist();w.draw()}
 function revert(){
  const point=w.undo.pop();if(!point)return toast('暂无可撤销的操作。')
  for(const [t,status,note] of point.list){t.state=status;t.comment=note}
  w.picks=point.picked
  if(single)s.confirmed=point.confirmed
  else{s.p.final=point.final;commit(s)}
  w.selected=point.list[0][0];w.draw();toast('已撤销上次操作。')
 }
 function mark(list,status){
  const save=savePoint(list)
  for(const t of list){t.state=status;if(status==='需恢复')w.picks.add(t);else w.picks.delete(t)}
  remember(save)
 }
 function note(t){const save=savePoint([t]);note6(t,()=>{if(t.comment)w.picks.add(t);remember(save)})}
 const dot=t=>flag7(symbol7[level6(t)],risk7[level6(t)],shade7[level6(t)])
 const itemLoc=t=>btn('','',()=>w.openItem(t),'issueOpen7','定位 '+t.type+' '+where7(t))
 function evidence(t){
  const elms=[]
  if(t.checkOnly&&t.cat==='格式与布局')return mk7('values7',small7(t.why))
  if(t.before)elms.push(label7(t.before,t.before===t.after?'':'before7'))
  if(t.before&&t.after&&t.before!==t.after)elms.push(icon('ArrowRight',15))
  if(t.after&&t.before!==t.after)elms.push(label7(t.after,t.before?'after7':'added7'))
  return mk7('values7',...elms)
 }
 w.inspect=()=>{
  const t=w.selected
  if(!t)return mk7('inspect7',flag7('Info','当前内容没有选中的问题'),el('p','',r.range))
  const line=row(dot(t),el('strong','',t.type),small7(where7(t)),gap(),small7('匹配置信度 · '+t.confidence))
  const box=mk7('inspect7',line)
  if((t.before||t.after)&&!(t.checkOnly&&t.cat==='格式与布局')){const detail=evidence(t);if(t.delta)detail.append(flag7('ArrowLeftRight',t.delta,'info'));box.append(detail)}
  box.append(el('p','',t.why))
  if(t.formula)box.append(el('code','snippet',t.formula))
  if(t.comment)box.append(flag7('MessageSquare',t.comment,'info'))
  const ops=mk7('itemActions7')
  for(const [k,v] of [['from','原稿'],['to',single?'原文':'改稿']])if(t[k])ops.append(btn('ArrowUpRight',v,()=>inspectLoc6(s,t,k)))
  ops.append(gap(),btn('MessageSquarePlus','修改意见',()=>note(t),'border'),btn('','忽略',()=>mark([t],'已忽略')),btn('RefreshCcw',single?'需修改':'需恢复',()=>mark([t],'需恢复'),'border'),btn('Check','接受',()=>mark([t],'已接受'),'border goodBtn7'))
  box.append(ops);return box
 }
 function pick(t,yes){if(yes)w.picks.add(t);else w.picks.delete(t);draftChanged8();listIssues()}
 function listIssues(){
  const items=w.visible,checked=w.picks
  const master=box7('选择全部筛选结果',!!items.length&&items.every(t=>checked.has(t)),yes=>{for(const t of items)if(yes)checked.add(t);else checked.delete(t);draftChanged8();listIssues()})
  master.indeterminate=!master.checked&&items.some(t=>checked.has(t));master.disabled=!items.length
  const toolbar=mk7('sideTitle7',master,el('strong','','检查结果'),small7(items.length+' 项'),gap(),btn('East7','',()=>w.toggle('R'),'','收起右栏'))
  const result=mk7('items7'),old=w.right.querySelector('.items7')?.scrollTop||0
  w.right.replaceChildren(toolbar)
  if(checked.size){
   w.right.append(mk7('batch7',el('b','','已选 '+checked.size),gap(),btn('','接受',()=>mark(checked,'已接受')),btn('',single?'需修改':'需恢复',()=>mark(checked,'需恢复')),btn('','忽略',()=>mark(checked,'已忽略')),btn('X','',()=>{checked.clear();listIssues()},'','清空选择')))
  }
  w.right.append(result)
  if(!items.length){
   result.append(mk7('empty7',icon('ScanSearch',30),el('strong','',r.items.length?'没有符合条件的检查项':'当前范围未发现异常'),small7(r.items.length?'试试调整筛选条件。':r.limits),r.items.length?btn('RefreshCcw','清除筛选',()=>filter(-1),'border'):btn('Info','查看范围',scope,'border')))
   return
  }
  const per=40
  w.page=Math.min(w.page,Math.floor((items.length-1)/per))
  let active
  for(const t of items.slice(w.page*per,w.page*per+per)){
   const selected=t===w.selected,b=itemLoc(t),tone=level6(t)
   const line=mk7('item7'+(selected?' chosen7':''),box7('选择问题 '+t.id,checked.has(t),v=>pick(t,v)),b)
   b.setAttribute('aria-current',selected)
   b.append(mk7('issueTitle7',node5('span',shade7[tone],icon(symbol7[tone],16)),el('b','',t.type)),evidence(t))
   const foot=row(small7(where7(t)),gap(),small7(single&&t.state==='需恢复'?'需修改':t.state))
   if(t.comment)foot.append(icon('MessageSquare',14))
   if(t.sent)foot.append(icon('Send',14))
   b.append(foot);result.append(line);if(selected)active=line
  }
  if(items.length>per){
   const flip=(n)=>{w.page+=n;w.openItem(items[w.page*per])}
   const prev=btn('ChevronLeft','',()=>flip(-1),'','上一页问题'),next=btn('ChevronRight','',()=>flip(1),'','下一页问题')
   prev.disabled=!w.page;next.disabled=(w.page+1)*per>=items.length
   w.right.append(mk7('pager7',prev,small7((w.page+1)+' / '+Math.ceil(items.length/per)),next))
  }
  result.scrollTop=old
  if(active){const a=active.getBoundingClientRect(),b=result.getBoundingClientRect();if(a.top<b.top||a.bottom>b.bottom)result.scrollTop+=a.top-b.top-5}
 }
 w.renderDocs=()=>{if(w.panel==='issues')renderPages7(w)}
 w.draw=()=>{
  w.updateStatus();undo.disabled=!w.undo.length
  for(const b of tabs.children)b.setAttribute('aria-current',String(b.dataset.id===w.panel))
  if(w.panel==='tasks')return checklist7(w,body)
  if(w.panel==='history')return timeline7(w,body)
  if(!area.isConnected)body.replaceChildren(area)
  compute()
  if(w.selected)w.page=Math.floor(w.visible.indexOf(w.selected)/40)
  w.renderDocs();listIssues()
 }
 w.switchPanel=panel=>{w.panel=panel;w.draw()}
 w.openItem=t=>{
  if(!w.visible.includes(t)){w.panel='issues';filter(-1)}
  w.selected=t;w.idx=atlas.positions.get(t)??0
  if(!single&&w.view==='flip'&&(!t.from||!t.to))w.side=t.to?'B':'A'
  if(innerWidth<760)w.hideR=true
  fit();w.switchPanel('issues')
 }
 w.locate=i=>{
  const p=atlas.rows[i];if(!p)return
  w.addr=null;w.idx=i
  if(innerWidth<980)w.hideL=true
  const t=(p.children||p.items||[]).find(x=>w.visible.includes(x))
  if(t)return w.openItem(t)
  w.selected=null;fit();w.renderDocs();listIssues()
 }
 w.scale=d=>{w.zoom=d?Math.max(.7,Math.min(2.5,+(w.zoom+d).toFixed(2))):1;w.renderDocs()}
 function fullscreen(v){w.full=v;lab6.classList.toggle('full7',v);w.renderDocs()}
 w.fullscreen=()=>{
  fullscreen(!w.full)
  if(w.full)lab6.requestFullscreen?.().then(()=>{if(!w.full&&document.fullscreenElement===lab6)return document.exitFullscreen()}).catch(()=>{})
  else if(document.fullscreenElement===lab6)document.exitFullscreen().catch(()=>{})
 }
 document.addEventListener('fullscreenchange',()=>{if(!document.fullscreenElement&&w.full)fullscreen(false)},{signal})
 const small=()=>innerWidth<760?2:innerWidth<980?1:0
 let size=small();w.hideL=size>0;w.hideR=size===2
 w.lw=Number(opts7.lw)||18;w.rw=Number(opts7.rw)||22
 function fit(){
  grid.classList.toggle('noLeft7',w.hideL);grid.classList.toggle('noRight7',w.hideR)
  leftBtn.setAttribute('aria-expanded',!w.hideL);rightBtn.setAttribute('aria-expanded',!w.hideR)
  for(const side of ['L','R']){
   const width=side==='L'?w.lw:w.rw
   grid.style.setProperty('--'+side,width+'%')
   grid.querySelector('.grip'+side)?.setAttribute('aria-valuenow',Math.round(width))
  }
 }
 w.toggle=k=>{
  w['hide'+k]=!w['hide'+k]
  if(size===2&&!w['hide'+k])w['hide'+(k==='R'?'L':'R')]=true
  fit()
 }
 function grip(side){
  const g=mk7('grip7 grip'+side),left=side==='L',k=left?'lw':'rw'
  g.tabIndex=0;g.setAttribute('role','separator');g.setAttribute('aria-label',left?'调整左栏宽度':'调整右栏宽度');g.setAttribute('aria-orientation','vertical')
  g.setAttribute('aria-valuemin',left?13:18);g.setAttribute('aria-valuemax',left?29:36)
  const resize=v=>{w[k]=Math.min(left?29:36,Math.max(left?13:18,v));opts7[k]=w[k];fit()}
  g.onpointerdown=e=>{g.setPointerCapture(e.pointerId);grid.classList.add('sizing7')}
  g.onpointermove=e=>{if(!g.hasPointerCapture(e.pointerId))return;const b=grid.getBoundingClientRect();resize(100*(left?e.clientX-b.left:b.right-e.clientX)/b.width)}
  g.onlostpointercapture=()=>{grid.classList.remove('sizing7');persist7()}
  g.ondblclick=()=>{resize(left?18:22);persist7()}
  g.onkeydown=e=>{if(e.key==='Home')g.ondblclick();else if(['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();resize(w[k]+((e.key==='ArrowRight')===left?2:-2));persist7()}}
  return g
 }
 grid.append(w.rail,grip('L'),w.center,grip('R'),w.right)
 window.addEventListener('resize',()=>{if(size!==small()){size=small();w.hideL=size>0;w.hideR=size===2;fit()}},{signal})
 document.addEventListener('keydown',e=>{
  if($('modal').open||w.panel!=='issues'||e.altKey||e.isComposing)return
  if(e.target===search&&e.key==='Escape'){search.blur();return}
  if(/SELECT|TEXTAREA/.test(e.target.tagName)||e.target.tagName==='INPUT'&&e.target.type!=='checkbox')return
  const k=e.key.toLowerCase()
  if(e.ctrlKey||e.metaKey){if(k==='z'&&!e.shiftKey){e.preventDefault();revert()}return}
  if(k==='f'||k==='escape'&&w.full){e.preventDefault();return w.fullscreen()}
  if(k==='?'&&!w.full)return keyHelp7()
  if(k==='/'&&!w.full){e.preventDefault();search.focus();return}
  if(['=','+','-','0'].includes(k)){e.preventDefault();w.scale(k==='0'?0:k==='-'?-.15:.15)}
  if(!w.full&&['[',']'].includes(k))w.toggle(k==='['?'L':'R')
  if(k==='x'&&w.selected)pick(w.selected,!w.picks.has(w.selected))
  if((k==='j'||k==='k')&&w.visible.length){const i=w.visible.indexOf(w.selected);w.openItem(w.visible[(i+(k==='j'?1:-1)+w.visible.length)%w.visible.length])}
 },{signal})
 fit();w.draw()
}


function checklist7(w,body){
 const {s}=w,items=s.tasks
 w.task=Math.max(0,Math.min(items.length-1,w.task))
 const back=btn('ArrowLeft','返回报告',()=>w.switchPanel('issues'))
 const root=mk7('sub7'),content=mk7('subContent7')
 const controls=row(back,gap(),btn('FileUp','导入批注',()=>loadNotes(s),'border'),btn('Plus','添加要求',()=>inputDlg(s),'primary'))
 const head=mk7('sectionHead7',el('h1','','修改验收清单'),small7(ver(s.p,s.left)+'  →  '+ver(s.p,s.right)),gap(),btn('FileDown','导出验收记录',()=>exportReport(s),'border'))
 content.append(controls,head);root.append(content);body.replaceChildren(root)
 if(!items.length){
  content.append(mk7('empty7',icon('ClipboardCheck',32),title7('本轮还没有验收要求'),el('p','','导入之前的批注，或粘贴交给 AI 的提示词，拆分后逐项核对。'),btn('Plus','添加验收要求',()=>inputDlg(s),'primary')))
  return
 }
 const hues=['ok','warn','bad','muted','info'],syms=['CircleCheck','CircleDot','CircleAlert','CircleHelp','History']
 const badge=status=>{const n=verdicts.indexOf(status);return flag7(syms[n],status,hues[n])}
 const summary=mk7('taskSummary7',el('strong','','共 '+items.length+' 项'))
 verdicts.forEach((v,i)=>{const n=items.filter(t=>t.result.status===v).length;if(n)summary.append(flag7(syms[i],v+'  '+n,hues[i]))})
 const list=mk7('tasks7'),detail=mk7('detail7'),split=mk7('checkGrid7',list,detail)
 content.append(summary,split)
 items.forEach((t,i)=>{
  const b=btn('','',()=>{const pos=root.scrollTop;w.task=i;w.draw();body.firstChild.scrollTop=pos;if(innerWidth<800)body.querySelector('.detail7').scrollIntoView({block:'nearest'})},'task7'+(i===w.task?' current7':''),'核对 '+t.text)
  b.append(small7(String(i+1).padStart(2,'0')),el('b','grow',network&&s.right>1?'第 '+((t.base??s.left)+1)+' 轮 · '+t.text:t.text),badge(t.result.status),icon('ChevronRight',16))
  list.append(b)
 })
 const t=items[w.task],out=t.result
 detail.append(row(badge(out.status),gap(),small7(out.manual?'人工结论':'规则检查')),title7(t.text),el('b','','判断依据'),el('p','',out.why))
 const seen=new Set()
 for(const e of out.evidence){
  const k=JSON.stringify([e.id,e.detail,e.side,e.box,e.base]);if(seen.has(k))continue;seen.add(k)
  const q=(e.base==null?s:s.bases[e.base])?.pairs.find(v=>v.id===e.id)
  const b=btn('','',()=>{
   if(!q)return toast('暂无匹配的文件位置。')
   const doc=e.side==='A'?(e.base!=null?s.bases[e.base].doc:s.a):s.b
   if(e.base!=null){
    const preview=pageFace({...s,a:doc,engine:doc.renders?'LibreOffice 实景':'内容预览',focus:e,marked:false},q,'A')
    return dialog(e.place,[preview,el('p','',e.detail),small7(doc.name)],[btn('Download','下载该版本',()=>download(doc.file,doc.name),'border'),btn('Check','返回验收',closeDlg,'primary')])
   }
   const i=w.atlas.rows.findIndex(p=>p.q===q||(e.side==='A'?p.x?.pos===q.a:p.y?.pos===q.b)||(p.q&&p.q[e.side]===q[e.side]))
   if(i<0)return dialog('依据位置',[el('p','',e.place),el('p','',e.detail),small7(doc.name)],[btn('Download','下载对应文件',()=>download(doc.file,doc.name),'border'),btn('Check','返回',closeDlg,'primary')])
   w.switchPanel('issues');w.side=e.side;w.locate(i)
   if(w.atlas.isPpt&&e.box){
    w.marked=true;w.view='flip';w.side=e.side
    w.selected=w.atlas.rows[i].items?.find(t=>t[e.side==='A'?'from':'to']?.box?.every((v,j)=>Math.abs(v-e.box[j])<.02))||null
    w.anchor={side:e.side,box:e.box};w.renderDocs();w.anchor=null
   }
  },'evidence7')
  b.append(mk7('grow',el('b','',(e.side==='A'?'原稿':'改稿')+' · '+(e.place||'文件依据')),small7(e.detail||'')))
  if(q)b.append(icon('ArrowUpRight',16));else b.disabled=true
  detail.append(b)
 }
 detail.append(row(btn('PencilLine','编辑要求',()=>taskDlg(s,w.task),'border'),btn('Check','人工核对',()=>taskDlg(s,w.task,true),'primary')))
}
function timeline7(w,body){
 const {s}=w,p=s.p,content=mk7('subContent7'),root=mk7('sub7',content)
 body.replaceChildren(root)
 const controls=row(btn('ArrowLeft','返回报告',()=>w.switchPanel('issues')),gap(),btn('ArrowLeftRight','任选两版对比',()=>pairPick(s),'border'))
 if(!network)controls.append(btn('Plus','添加新版本',()=>appendVersion(s),'primary'))
 const n=p.versions.length
 content.append(controls,mk7('sectionHead7',el('h1','','版本时间线'),small7(n+' 个版本　·　'+s.storage)),el('p','muted','选择任意一轮查看当时的检测报告、修改意见和未处理问题。'))
 const list=mk7('timeline7');content.append(list)
 p.versions.forEach((v,i)=>{
  const prev=p.reports[(i-1)+'-'+i],r=prev?.inspection,cur=s.right===i
  const box=mk7('version7'+(cur?' viewing7':''))
  const h=row(file7(p.kind),el('strong','',ver(p,i)),small7(clock(v.time)))
  if(cur)h.append(flag7('CircleDot','当前查看','ok'))
  const ops=row(btn('Download','下载文件',()=>download(v.file,v.name)))
  const main=mk7('grow',h,el('p','',v.name))
  if(r){
   const t=totals6(r.items),accepted=r.items.filter(x=>x.state==='已接受').length
   const summary=row(flag7('Diff',t[0]+' 处变化','info'),flag7('Sigma',t[1]+' 处数字变化',t[1]?'bad':'muted'),flag7('CircleCheck',accepted+' 项接受','ok'),flag7('CircleAlert',t[5]+' 项待核',t[5]?'warn':'muted'))
   main.append(summary)
   for(const f of r.followup||[])main.append(row(flag7(f.status==='已恢复原值'?'CircleCheck':'History',f.status,f.status==='已恢复原值'?'ok':'warn'),small7('上轮返修 · '+f.where+' · '+f.type+'　'+f.after+' → '+(f.current||'待核对'))))
   const lines=[...(prev.snapshot?.restored||[]),...(prev.snapshot?.completed||[])]
   if(lines.length)main.append(el('p','',lines.join('、')))
   const notes=[...prev.items.map(t=>t.text),...r.items.filter(t=>t.comment||t.state==='需恢复').map(t=>where7(t)+' · '+(t.comment||t.state))]
   if(notes.length)main.append(node5('details','',el('summary','',notes.length+' 条修改要求与意见'),...notes.map(t=>el('p','',t))))
   ops.append(btn('ScanSearch','查看本轮',()=>compareVersions(p,i-1,i,{saved:s.saved,demo:s.demo,showReport:true}),'border'))
  }else main.append(small7(i?'暂无相邻版本的报告':'后续各轮可以回到这份文件核对。'))
  box.append(el('span','node7'),main,ops);list.append(box)
 })
}

