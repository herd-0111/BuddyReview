const lab6=$('lab'),legacy6=['#legacy','#demo05'].includes(location.hash)
const labels6=['检测到的变化','关键数字变化','新增数据','疑似新增规则','锁定内容异常','待人工确认']
let lastError6='',progressID6=0,inspection6=null
const sixEl=(k,...children)=>div5('six'+k,...children)
const sixLogo=()=>row(document.querySelector('header .brand').cloneNode(true),tag5('0.8'))
const unhide6=()=>{lab6.hidden=false;document.body.classList.add('has6');lab6.scrollTop=0}
function leaveLab6(){clearView7();lab6.hidden=true;lab6.replaceChildren();document.body.classList.remove('has6')}
function progress6(){
 const id=++progressID6,n=$('progress6')
 async function step(message,completed,total){
  if(id!==progressID6)return
  if($('modal').open)$('body').append(n);else document.body.append(n)
  n.hidden=false
  const progress=el('progress')
  if(total){progress.max=total;progress.value=completed}
  n.replaceChildren(el('strong','',message),progress,el('small','',total?completed+' / '+total:'本机处理中，请稍候'))
  await new Promise(resolve=>setTimeout(resolve,16))
 }
 step.end=()=>{if(id===progressID6){n.hidden=true;document.body.append(n)}}
 return step
}
async function read6(f){
 const tick=progress6()
 try{await tick('正在读取 '+f.name);return await parse(f,tick)}finally{tick.end()}
}
async function oneFile6(f){
 const tick=progress6()
 try{
  await tick('读取 '+f.name)
  const b=await parse(f,tick)
  const report=await audit6(null,b,null,[],tick)
  showReport6({a:null,b,solo:report})
 }catch(e){dialog('无法检查文件',[el('p','danger',issue7(e))],[btn('','关闭',closeDlg,'border'),btn('RefreshCcw','重试',()=>{closeDlg();oneFile6(f)},'primary')])}
 finally{tick.end()}
}
async function returned6(doc){
 const t=tab
 if(t.project6&&!t.project6.removed&&t.project6.versions.at(-1).file===doc.file){
  if(S?.p===t.project6)return showReport6(S)
  return loadProject(t.project6)
 }
 const p=t.project6?{...t.project6,versions:[...t.project6.versions,{file:doc.file,name:doc.name,time:Date.now()}],final:null}:emptyProject(t.doc.name,t.doc.kind,[t.doc.file,doc.file])
 if(!t.project6){
  p.guards=protectedItems(t);p.bridge=network?location.pathname:''
 }
 const n=p.versions.length-1
 const ok=await compareVersions(p,n-1,n,{items:n===1?tasksFrom(payload()):undefined,roundItems8:doc.roundItems8,docs:{[n]:doc,0:t.doc},showReport:true,saved:!network})
 if(ok)t.project6=p
}
function protect6(doc,prior,onSave){
 const keywords=[...new Set(prior.filter(t=>t.groups?.includes('自定义')).map(g=>g.raw))]
 let allItems=guardsFor(doc,keywords),chosen=new Set(prior.map(g=>g.id)),page=0,filter=''
 const fixed=prior.filter(t=>t.groups.includes('手动锁定'))
 const box=sixEl('Locks'),buttons=sixEl('Groups'),list=sixEl('LockList')
 const custom=el('input');custom.type='text';custom.maxLength=200;custom.placeholder='输入原文关键词，例如项目名';custom.setAttribute('aria-label','添加保护关键词')
 const status=el('small',''),warn=el('p','danger')
 const save=btn('Check','应用保护',()=>{
  const values=[...fixed,...allItems.filter(g=>chosen.has(g.id))]
  if(network&&values.length>5000){warn.textContent='联动提交最多 5000 项，请分批处理。';return}
  closeDlg();onSave(values)
 },'primary')
 function draw(){
  buttons.replaceChildren();list.replaceChildren()
  for(const g of QA.kinds){
   const vals=allItems.filter(t=>t.groups.includes(g)),n=vals.filter(t=>chosen.has(t.id)).length
   const b=btn('',g+' '+n+'/'+vals.length,()=>{let yes=n<vals.length;for(const t of vals)if(yes)chosen.add(t.id);else chosen.delete(t.id);filter=g;page=0;draw()},n>0?'active':'border')
   b.disabled=!vals.length;buttons.append(b)
  }
  const filtered=filter?allItems.filter(t=>t.groups.includes(filter)):allItems
  status.textContent='已选 '+chosen.size+' 项'+(fixed.length?'（含 '+fixed.length+' 项手动锁定）':'')+' · '+(filter||'全部候选')
  for(const v of filtered.slice(page*60,page*60+60)){
   const c=el('input');c.type='checkbox';c.checked=chosen.has(v.id)
   c.onchange=()=>{if(c.checked)chosen.add(v.id);else chosen.delete(v.id);let scroll=list.scrollTop;draw();list.scrollTop=scroll}
   list.append(node5('label','line',c,div5('grow',el('b','',v.raw),el('small','',v.where+'　'+v.ctx))))
  }
  if(!filtered.length)list.append(el('p','muted','未识别到候选内容，可按原文关键词补充。'))
  const prev=btn('ChevronLeft','',()=>{page--;draw()},'border','上一页候选'),next=btn('ChevronRight','',()=>{page++;draw()},'border','下一页候选')
  prev.disabled=!page;next.disabled=page*60+60>=filtered.length
  if(filtered.length>60)list.append(row(prev,el('small','',page+1+' / '+Math.ceil(filtered.length/60)),next))
  list.scrollTop=0
 }
 const add=()=>{
  const v=custom.value.trim();if(!v)return
  const found=guardsFor(doc,[v]).filter(t=>t.groups.includes('自定义'))
  if(!found.length){warn.textContent='原稿中未找到该文字，请粘贴原文片段。';return}
  if(!keywords.includes(v))keywords.push(v)
  allItems=guardsFor(doc,keywords);found.forEach(t=>chosen.add(t.id))
  filter='自定义';page=0;custom.value='';warn.textContent='';draw()
 }
 custom.onkeydown=e=>{if(e.key==='Enter')add()}
 box.append(el('p','','点击分类批量勾选或取消，再逐项调整。锁定会写入修改指令并在回稿后核查，无法保证外部 AI 一定遵守。'),buttons,row(custom,btn('Plus','添加关键词',add,'border')),warn,row(status,gap(),btn('','显示全部',()=>{filter='';page=0;draw()}),btn('','全选',()=>{allItems.forEach(t=>chosen.add(t.id));draw()}),btn('','取消全选',()=>{chosen=new Set(fixed.map(t=>t.id));draw()})),list)
 draw();dialog('智能保护',[box],[btn('','取消',closeDlg,'border'),save]);$('modal').classList.add('wide7')
}
function inspectLoc6(s,t,side){
 const l=t[side],d=side==='from'?l?.base?s.guardDoc:s.a:s.b
 if(!d||!l)return
 const {list,byID}=factsOf(d),r=byID.get(l.uid),name=side==='from'?'原稿':'当前稿',info=[]
 const target=side==='from'?t.before:t.after
 info.push(el('small','',d.name+'　/　'+l.where))
 if(d.kind==='pptx'&&d.pages[l.pos]){
  const q={A:d.pages[l.pos],a:l.pos}
  info.push(pageFace({a:d,engine:d.renders?'LibreOffice 实景':'内容预览',focus:{side:'A',box:l.box},marked:false},q,'A'),el('small','',d.renders?'LibreOffice 实景':'内容预览，版式请核原稿'))
 }
 if(l.cell){
  const sheet=d.sheets.find(z=>z.name===l.sheet),[x,y]=address(l.cell),grid=sixEl('Cell')
  for(let i=Math.max(1,y-1);i<=y+1;i++)for(let j=Math.max(1,x-1);j<=x+1;j++){
   const id=letter(j)+i,c=sheet?.cells[id]
   grid.append(div5(id===l.cell?'active':'',el('small','',id),el('b','',showCell(c)),el('small','',c?.f?'='+c.f:'')))
  }info.push(grid)
 }
 if(r){
  for(const row of list.slice(Math.max(0,r.idx-1),r.idx+2)){
   const para=el('p',row===r?'sixFocus':'muted'),idx=row===r&&target?row.text.indexOf(target):-1
   if(idx>=0)para.append(row.text.slice(0,idx),el('mark','',target),row.text.slice(idx+target.length))
   else para.textContent=row.text
   info.push(para)
  }
 }else info.push(el('p','snippet',target||t.why))
 const actions=[btn('','返回报告',closeDlg,'primary')]
 if(!s.solo&&!l.base&&l.pos>=0){
  const idx=s.pairs.findIndex(q=>q[side==='from'?'a':'b']===l.pos)
  if(idx>=0)actions.unshift(btn('ArrowUpRight','在对比台查看',()=>{closeDlg();leaveLab6();jump5(idx,{box:l.box,side:side==='from'?'A':'B'},side==='from'?'A':'B')},'border'))
 }
 dialog(name+'定位',info,actions)
}
function note6(t,refresh){
 const field6=field('修改意见',t.comment,'写明需要如何调整，保存后会自动勾选这一项。')
 dialog('添加修改意见',[el('p','',t.type+' · '+(t.to||t.from).where),field6],[btn('','取消',closeDlg,'border'),btn('Check','保存意见',()=>{t.comment=field6.value.trim();closeDlg();refresh()},'primary')],field6)
}
function redo6(s,r,chosen,save,sendMode=false){
 if(!chosen.length)return toast('请先勾选要处理的问题。')
 const version8=lastVersion,{text,corrections}=request6(r,chosen),preview=field('返修指令',text);preview.rows=sendMode?24:10;preview.style.maxHeight='min(62dvh, max(120px, 100dvh - 315px))';preview.readOnly=true
 const record=()=>{chosen.forEach(t=>t.sent=true);save()}
 const actions=[btn('Copy','复制指令',async()=>{try{await navigator.clipboard.writeText(text);record();toast('已复制返修指令')}catch{preview.select();toast('请按 Ctrl+C 或 ⌘C 复制选中的指令')}} ,'border'),btn('FileDown','导出指令',()=>{download(text,r.revised+'-返修.md');record();closeDlg()},'primary')]
 const connected=network&&s.p?.bridge===location.pathname&&s.p?.versions.at(-1).file===tab.newDoc?.file&&s.right===s.p.versions.length-1
 const msg=el('p','',connected?'提交前请确认 WorkBuddy 正在等待。只有点击发送才会提交所列内容。':'可将指令交给 AI，返回后用「检查下一稿」继续。')
 if(connected&&sendMode){
  const send=btn('Send','发送给 WorkBuddy',async()=>{
   send.disabled=true
   try{
    await submitRound8({decision:'revise',baseVersion:version8,global:text,items:[],corrections,protect:r.guards})
    s.queued7=true;clearDraft8();requestSync8();record();closeDlg();work7?.draw();toast('返修要求已提交，等待 WorkBuddy 读取。')
   }catch(e){msg.textContent=e.message;msg.className='danger';send.disabled=false}
  },'primary')
  actions.push(send)
 }
 dialog(sendMode?'发送给 WorkBuddy':'生成修改指令',[...(connected?[flag7('Link2',mcpTest7?'本机 MCP 联调 · 测试客户端':'当前 WorkBuddy 会话','ok')]:[]),msg,preview],actions);$('modal').classList.add('wide7')
}
async function openProtection6(s,r,fn){
 const old=s.p.versions[0].file
 if(s.guardDoc?.file!==old)s.guardDoc=await read6(old)
 protect6(s.guardDoc,r.guards,fn)
}
