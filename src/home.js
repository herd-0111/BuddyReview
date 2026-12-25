// Screen lifecycle: imported files stay in the browser, the home slots only hold File objects.
let work7=null,mcpTest7=false,files7=[null,null],local7=null,homeMode7='首页'
const label7=(t,c='')=>el('span',c,t)
const mk7=(c,...kids)=>div5(c,...kids)
const small7=t=>el('small','',t),title7=t=>el('h2','',t)
const flag7=(i,t,tone='muted')=>node5('span','flag7 '+tone,icon(i,15),label7(t))
const logo7=()=>document.querySelector('header .brand').cloneNode(true)
const file7=(k,n=22)=>mk7('file7 '+k,icon(kinds[k]?.[1]||'FileText',n))
const box7=(text,checked,fn)=>{const c=el('input');c.type='checkbox';c.checked=checked;c.setAttribute('aria-label',text);c.onchange=()=>fn(c.checked);return c}
const opts7=(()=>{try{return JSON.parse(localStorage.getItem('br-ui7'))||{}}catch{return {}}})()
const persist7=()=>{try{localStorage.setItem('br-ui7',JSON.stringify(opts7))}catch{toast('当前环境不允许保存设置，本次仍生效')}}
const safe7=(f)=>async(...a)=>{try{await f(...a)}catch(e){toast(e.message)}}
const freeze7=(b,v)=>{b.disabled=v;b.setAttribute('aria-busy',String(v))}
function clearView7(){
 if(work7)work7.abort.abort()
 work7=null;lab6.className=''
}
function keyHelp7(){
 const pairs=[['J / K','下一项 / 上一项'],['[ / ]','收起或展开左栏 / 右栏'],['+ / − / 0','放大 / 缩小 / 重置缩放'],['F / Esc','全屏预览 / 退出预览'],['Ctrl 或 ⌘ + Z','撤销处理或意见编辑'],['X','选择或取消当前检查项'],['/','搜索检查项'],['?','快捷键帮助']]
 dialog('键盘快捷键',[...pairs.map(([k,v])=>row(el('kbd','',k),gap(),label7(v))),el('p','muted','快捷键在检查报告内生效，输入文字时保留系统快捷键。')],[btn('Check','知道了',closeDlg,'primary')])
}
function connect7(){
 const guide='使用 BuddyReview 的 review_open 打开指定文件。已有两份文件时，把改稿路径放在 revisedFile 中。显示本机链接并调用 review_wait 等我提交。pending 未过期时继续 review_wait，每轮最多等 15 分钟或 36 次。连接恢复后用原 session 调用 review_resume 再等待，不重新创建任务。收到 revise 就按批注、整体要求、corrections 和 protect 修改，另存新文件，用同一 session 和本轮 requestId 调用 review_return，继续等待下一轮。收到 approve 结束。'
 const t=field('WorkBuddy 任务指令',guide);t.readOnly=true
 const steps=network?[el('p','','当前页面由本机 MCP 服务打开。等待状态以客户端实际轮询为准。请只在最新版本上提交返修。')]:[el('p','','1. 解压完整版，安装 Node.js 24 或更高版本。在解压目录的终端中运行以下命令。'),el('code','snippet','node connect.cjs'),el('p','','2. 在 WorkBuddy 的 MCP 服务管理中新增 stdio 服务，按命令输出填写程序和参数，确认信任。把文档副本放到评审目录。'),el('p','','3. 在 WorkBuddy 发起任务并打开它返回的专属链接。此离线页面不直接连接客户端。')]
 dialog('WorkBuddy 联动配置',[flag7(network?'Link2':'Info',network?'本机 MCP 会话':'当前未连接',network?'ok':'warn'),...steps,el('b','','任务指令'),t],[btn('','关闭',closeDlg,'border'),btn('Copy','复制任务指令',async()=>{try{await navigator.clipboard.writeText(t.value);closeDlg();toast('已复制任务指令')}catch{t.select();toast('请复制已选择的文字')}},'primary')])
}
function settings7(){
 const line=(key,title,desc)=>node5('label','pref7',box7(title,!!opts7[key],v=>{opts7[key]=v;persist7()}),mk7('grow',el('b','',title),small7(desc)))
 dialog('偏好设置',[line('temp','默认临时检查','首页的新对比不自动保存项目副本。'),line('hide','默认关闭差异高亮','保留自动定位，随时可在工具栏开启。'),line('single','默认单栏预览','窄屏或文档较密时可在两版之间切换。'),btn('Link2','WorkBuddy 联动配置',connect7,'border'),el('p','muted','设置与项目保存在当前浏览器及本机地址。清理浏览器数据前请备份。')],[btn('RefreshCcw','恢复默认设置',()=>{for(const k in opts7)delete opts7[k];persist7();settings7()},'border'),btn('Check','完成',()=>{closeDlg();if(!work7)home6(homeMode7)},'primary')])
}
const size7=f=>f.size>=1048576?(f.size/1048576).toFixed(1)+' MB':Math.max(1,Math.round(f.size/1024))+' KB'
function issue7(e){return /invalid|zip|undefined|Cannot read/i.test(e.message)?'无法解析文件，请确认格式正确、文件完整且未加密。':e.message}
async function sample7(k='article',panel='issues'){
 if(k==='pptx')return demo05()
 if(k==='xlsx')return oneFile6(localFile(samples.xlsx))
 let a=localFile(samples.base7),b=localFile(samples.edit7)
 if(k==='docx'){
  a=localFile(samples.docx)
  const z=await JSZip.loadAsync(await a.arrayBuffer()),file='word/document.xml'
  const xml=(await z.file(file).async('string')).replace('24 名','32 名').replace('30 天','21 天').replace('每周五','每周三').replace('充分的沟通交流','一次岗位目标沟通').replace('人才发展部汇总试点结果','人才发展部按月汇总试点结果')
  z.file(file,xml);b=new File([await z.generateAsync({type:'blob'})],'入职陪跑计划-修订稿.docx')
 }
 const p=emptyProject(k==='docx'?'入职陪跑计划':'季度经营简报',k,[a,b])
 const items=splitTasks(k==='docx'?'保留原始数据。保留考核目标。检查内容是否便于执行。':'不修改原始经营数据。不新增任何经营目标。精简客户回访的表述。')
 if(await compareVersions(p,0,1,{demo:true,showReport:true,items})&&panel!=='issues')work7.switchPanel(panel)
}
function home6(mode='首页'){
 if(network)return
 if(typeof mode!=='string')mode='首页'
 homeMode7=mode;clearView7();unhide6();lab6.className='ui7 home7'
 const side=mk7('side7'),main=mk7('main7'),nav=mk7('nav7'),content=mk7('homeContent7')
 nav.setAttribute('role','navigation');nav.setAttribute('aria-label','主导航')
 const mobile=btn('Menu','',()=>{side.classList.toggle('opened');mobile.setAttribute('aria-expanded',side.classList.contains('opened'))},'menu7','展开导航')
 const dismiss=btn('X','',()=>side.classList.remove('opened'),'menu7','关闭导航')
 side.append(row(logo7(),gap(),dismiss),nav,gap())
 const route=n=>{
  side.classList.remove('opened')
  if(n==='设置')return settings7()
  if(n==='验收清单'){
   if(S&&!S.removed){showReport6(S);return work7.switchPanel('tasks')}
   return home6(n)
  }
  if(n==='文件对比'&&S&&!S.removed){showReport6(S);return}
  home6(n)
 }
 for(const [name,i] of [['首页','Home7'],['新建评审','FilePlus2'],['文件对比','ArrowLeftRight'],['智能检查','ScanSearch'],['验收清单','ClipboardCheck'],['历史记录','History'],['设置','Settings7']]){
  if(name==='历史记录')nav.append(el('hr'))
  const n=btn(i,name,()=>route(name),mode===name?'active':'')
  if(mode===name)n.setAttribute('aria-current','page')
  nav.append(n)
 }
 side.append(mk7('navFoot7',btn('Link2','WorkBuddy 配置',connect7),btn('CircleHelp','快捷键帮助',keyHelp7),row(small7('BuddyReview  0.8'),gap(),icon('LockKeyhole',14))))
 const head=mk7('bread7',mobile,icon('PanelsTopLeft',17),label7('工作区'),icon('ChevronRight',14),el('b','',mode),gap(),flag7('Shield7','文件在本机处理','ok'),btn('CircleHelp','使用帮助',()=>$('help').click(),'help7'))
 main.append(head,content);lab6.replaceChildren(side,main)
 const article=mode==='新建评审',solo=mode==='智能检查',single=article||solo,history=mode==='历史记录',tasks=mode==='验收清单'
 const heading=history?'历史记录':tasks?'验收清单':article?'新建文件评审':solo?'检查单份文件':mode==='首页'?'检查 AI 改稿':'文件对比'
 const description=history?'打开已保存的项目，查看每轮改动和处理记录。':tasks?'先对比两份文件，再导入批注或粘贴当初交给 AI 的修改要求。':article?'打开一份文稿，圈选要修改的位置，锁定重要内容。':solo?'核对公式、可疑数字、格式和重复段落。单份文件不会推断改动来源。':'上传原稿和修改稿，快速核对数字、业务规则和重要内容的变化。'
 const intro=mk7('intro7',mk7('grow',el('h1','',heading),el('p','',description)))
 if(S&&!S.removed&&!history)intro.append(btn('ArrowLeft','返回当前项目',()=>showReport6(S),'border'))
 if(history)intro.append(btn('Settings7','管理历史记录',libraryDlg,'border'))
 content.append(intro)
 if(!history){
  const files=single?[local7]:files7
  const duo=mk7('upload7'+(single?' one':''))
  const error=el('div','err7');error.setAttribute('role','alert');error.hidden=true
  const useTemp=box7('仅临时查看',!!opts7.temp,()=>{})
  const start=btn(article?'FilePenLine':'ScanSearch',article?'打开批注台':'开始检查',check,'primary launch7')
  function fail(msg,retry=false){
   error.hidden=false;error.replaceChildren(icon('CircleAlert',17),label7(msg,'grow'))
   if(retry)error.append(btn('RefreshCcw','重试',check,'border'))
  }
  function valid(f){
   if(f)try{ext(f.name);if(f.size>25*1024*1024||!f.size)throw Error('请选择非空且不超过 25 MB 的文件。')}catch(e){fail(issue7(e));return false}
   return true
  }
  function set(i,f){
   if(!valid(f))return
   files[i]=f;if(single)local7=f;error.hidden=true;draw()
  }
  function input(i){
   const file=files[i],name=single?'待检查文件':i?'修改后的文件':'原始文件',has=!!file
   const wrapper=mk7('slot7'+(has?' filled':'')),zone=el('button','zone7')
   const f=el('input');f.type='file';f.accept=accepts;f.hidden=true;f.setAttribute('aria-label',i?'上传改稿':'上传原稿')
   f.onchange=()=>{if(f.files[0])set(i,f.files[0])}
   zone.onclick=()=>f.click();zone.setAttribute('aria-label','选择'+name)
   zone.append(file7(has?ext(file.name):i?'edit':'origin',30),el('strong','',has?file.name:single&&article?'需要批注的文件':name),small7(has?size7(file)+'　·　点击重新选择':'拖拽文件到这里，或点击选择'))
   zone.append(has?flag7('CircleCheck','已选择','ok'):node5('span','pick7',icon('Upload',16),'选择文件'))
   if(!single)wrapper.append(el('b','corner7',(i?'02':'01')+'  /  '+(i?'改稿':'原稿')))
   if(file)wrapper.append(btn('X','',()=>set(i,null),'rm7','移除'+name))
   wrapper.append(zone,f)
   wrapper.ondragover=e=>{e.preventDefault();e.stopPropagation();wrapper.classList.add('drag')}
   wrapper.ondragleave=e=>{if(!wrapper.contains(e.relatedTarget))wrapper.classList.remove('drag')}
   wrapper.ondrop=e=>{
    e.preventDefault();e.stopPropagation();wrapper.classList.remove('drag')
    const list=e.dataTransfer.files
    if(!single&&list.length===2){if([...list].every(valid)){files[0]=list[0];set(1,list[1])}}
    else if(list.length===1)set(i,list[0])
    else fail('请将文件分别放入对应位置。')
   }
   return wrapper
  }
  function draw(){
   duo.replaceChildren(input(0))
   if(!single){
    const swap=btn('ArrowLeftRight','',()=>{files.reverse();draw()},'swap7','交换原稿与改稿')
    swap.disabled=!files.some(Boolean)
    duo.append(swap,input(1))
   }
  }
  async function check(){
   if(files.some(v=>!v))return fail(single?'请先选择文件。':!files[0]&&!files[1]?'请先选择原稿和改稿。':!files[0]?'请补充原稿。':'请补充改稿。')
   error.hidden=true;freeze7(start,true);duo.inert=true
   try{
    if(article){await importFile(files[0]);if(tab?.doc.file===files[0]){leaveLab6();if(S)exitStudio()}return}
    if(solo){await oneFile6(files[0]);return}
    const k=ext(files[0].name)
    if(k!==ext(files[1].name))return fail('两份文件的类型不同。请更换为同类型的原稿和改稿。')
    const p=emptyProject(files[0].name.replace(/\.[^.]+$/,'').replace(/[-_（( ]*原稿[)）]?$/,'')||'文件评审',k,files)
    if(!(await compareVersions(p,0,1,{saved:!useTemp.checked,showReport:true})))return fail(lastError6||'检查失败，请重试。',true)
    files7=[null,null];if(tasks)work7.switchPanel('tasks')
   }catch(e){fail(issue7(e),true)}finally{freeze7(start,false);duo.inert=false}
  }
  draw()
  const support=mk7('support7',icon('Info',15),label7('支持 Word、PPT、Excel、Markdown、TXT、HTML　·　每份最大 25 MB'),gap())
  if(!single)support.append(node5('label','line',useTemp,'仅临时查看'))
  const quick=article?btn('TextCursorInput','粘贴文章',()=>{leaveLab6();if(S)exitStudio();openNew()},'border'):btn('BookOpen','体验内置示例',()=>sample7(solo?'xlsx':'article',tasks?'tasks':'issues'),'border')
  content.append(duo,support,error,mk7('launchRow7',start,quick))
 }
 const recents=mk7('recents7')
 content.append(recents)
 const refresh=async()=>{
  let list=[]
  try{await writing;list=(await transact(st=>st.getAll())).sort((x,y)=>y.updated-x.updated)}
  catch{return recents.replaceChildren(el('p','','当前浏览器无法读取本机记录，可以使用临时检查。'),btn('RefreshCcw','重新读取',refresh,'border'))}
  if(!recents.isConnected)return
  recents.replaceChildren()
  if(list.length||history){
   const b=row(title7('评审项目'),small7('共 '+list.length+' 个'),gap())
   if(!history)b.append(btn('History','全部记录',()=>home6('历史记录')))
   recents.append(b)
   if(!list.length)recents.append(el('p','nodata','还没有存档。完成第一次双文件检查后，你可以在这里继续评审。'),btn('FilePlus2','新建对比',()=>home6(),'primary'))
   for(const p of list.slice(0,history?list.length:3)){
    const n=p.versions.length-1,report=p.reports[(n-1)+'-'+n]?.inspection
    const b=btn('','',()=>loadProject(p),'project7','打开 '+p.name)
    b.append(file7(p.kind,20),mk7('grow',el('b','',p.name),small7((n+1)+' 个版本　·　'+clock(p.updated))),flag7(p.final!=null?'CircleCheck':'History',p.final!=null?'已验收':report?totals6(report.items)[5]+' 项待核':'待查看',p.final!=null?'ok':'muted'),icon('ChevronRight',17))
    recents.append(b)
   }
  }
  if(!history){
   const examples=mk7('examples7')
   for(const [type,label,desc] of [['docx','入职陪跑计划','Word 段落对比'],['pptx','三季度经营回顾','PPT 逐页对比'],['xlsx','线下活动预算','Excel 公式核查']]){
    const b=btn('','',()=>sample7(type),'example7',desc)
    b.append(file7(type,22),mk7('grow',el('b','',label),small7(desc)),icon('ArrowUpRight',16))
    examples.append(b)
   }
   recents.append(row(title7('办公示例'),small7('使用模拟文件体验')),examples)
  }
 }
 refresh()
}
Object.assign(icons,{
 Home7:'<path d="M3 10l9-7 9 7v10a1 1 0 0 1-1 1h-5v-8H9v8H4a1 1 0 0 1-1-1Z"/>',
 Settings7:'<circle cx="12" cy="12" r="3"/><path d="m9 3 .7-1h4.6l.7 2 2 1 2-.4 2.3 4-1.4 1.6v3.6l1.4 1.6-2.3 4-2-.4-2 1-.7 2H9.7L9 20l-2-1-2 .4-2.3-4 1.4-1.6v-3.6L2.7 8.6l2.3-4L7 5l2-1Z"/>',
 Shield7:'<path d="M12 2 4 5v7q0 6 8 10 8-4 8-10V5z"/><path d="m8 12 3 3 5-6"/>',
 East7:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M15 4v16"/>',
 Left7:'<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/>',
 Exit7:'<path d="M9 3v6H3m12 12v-6h6M9 9 3 3m12 12 6 6"/>'
})
