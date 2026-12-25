function mountDock(){
 const s=S,dock=$('dock'),r=forPair(s),p=s.p,q=s.pairs[s.index]
 const nav=div5('nav5'),body=div5('dcontent')
 for(let [mode,label] of [['changes','本页差异'],['tasks','验收清单'],['issues','问题'],['history','时间线']]){
  nav.append(btn('',label,()=>{s.panel=mode;mountDock()},s.panel===mode?'tab5':''))
 }
 dock.replaceChildren(nav,body)
 const top=(title,n)=>body.append(row(el('strong','',title),tag5(String(n)),gap()))
 const none=t=>body.append(el('p','nodata',t))
 const key=(id)=>s.pairs.findIndex(z=>z.id===id)
 function detailBtn(t,e){
  const b=btn('',t,()=>{
   if(e.base!=null){
    const base=s.bases[e.base],r=base?.pairs.find(v=>v.id===e.id)
    if(!r?.A)return toast('原始位置不可用')
    const face=pageFace({...s,a:base.doc,engine:base.doc.renders?'LibreOffice 实景':'内容预览',focus:e,marked:false},r,'A')
    return dialog(e.place,[face,el('p','',e.detail),el('small','',base.doc.name+(base.doc.renders?' · LibreOffice 实景':' · 内容预览，版式请核实原文件'))],[btn('Download','下载该版本',()=>download(base.doc.file,base.doc.name),'border'),btn('Check','返回验收',closeDlg,'primary')])
   }
   const index=key(e.id);if(index<0)return toast('没有对应位置');jump5(index,e,e.side)},'evidence')
  b.title=t;return b
 }
 if(s.panel==='changes'){
  top('本页改动',q.changes.length)
  for(const change of [...q.changes,...q.warnings]){
   let {type,detail,risk,x,y}=change
   let link=div5('line')
   for(let side of ['A','B'])if(q[side]){
    let v=side==='A'?x:y
    link.append(btn('','查看'+(side==='A'?'原稿':'改稿'),()=>jump5(s.index,{id:q.id,side,box:v&&[v.x,v.y,v.w,v.h]},side),'quiet'))
   }
   body.append(div5('entry5',row(tag5(type,risk?'amber':type==='数字'?'coral':''),...(risk?[el('small','','需核查')]:[])),el('p','',detail),link))
  }
  if(!q.changes.length&&!q.warnings.length)none('本页没有检出结构变化或布局风险。')
  body.append(btn('ClipboardCheck','查看验收清单',()=>{s.panel='tasks';mountDock()},'wide border'))
 }
 if(s.panel==='tasks'){
  const count=s.tasks.filter(t=>t.result.status==='已完成').length
  body.append(row(el('strong','','已完成 '+count+' / '+s.tasks.length),gap(),btn('Plus','添加要求',()=>inputDlg(s),'primary')),btn('FileUp','导入批注或提示词',()=>loadNotes(s),'wide border'))
  if(!s.tasks.length)none('粘贴最初发给 AI 的提示词，或导入批注 JSON、Markdown。确认拆分内容后逐条核查。')
  for(const [i,t] of s.tasks.entries()){
   const out=t.result,c=verdicts.indexOf(out.status),panel=el('details','proof')
   const list=div5('prooflist')
   for(const e of out.evidence){
    const text=(e.side==='A'?'原稿':'改稿')+' · '+e.place+'　'+e.detail
    list.append(e.id?detailBtn(text,e):el('small','',e.detail))
   }
   panel.append(el('summary','','查看依据 · '+out.evidence.length),list)
   body.append(div5('entry5',row(tag5(out.status,['','amber','coral','neutral','blue5'][c]),el('small','',out.manual?'人工结论':criteria[out.rule]),gap(),btn('PencilLine','',()=>taskDlg(s,i),'','编辑第 '+(i+1)+' 项')),
    el('b','',(i+1)+'. '+t.text),el('p','',out.manual?t.reason+'（自动检查为'+out.auto+'）':out.why),panel,btn('','人工确认',()=>taskDlg(s,i,true),'quiet')))
  }
 }
 if(s.panel==='issues'){
  let open=s.issues.filter(i=>i.state==='未解决')
  top('未解决',open.length)
  body.append(el('small','','数字、图表、图片、删页及布局风险供你复核。接受改动不等于验收项已完成。'))
  if(!s.issues.length)none('本次没有自动检出的待核问题。')
  s.issues.forEach(t=>{
   const select=select5('问题状态',[['未解决','未解决'],['已接受','已接受'],['已解决','已解决']],t.state,v=>{
    r.decisions[t.key]=v;commit(s);mountRail();mountDock()
   })
   body.append(div5('entry5',row(tag5(t.type,'amber'),el('small','',t.page),gap(),select),detailBtn(t.detail,{id:t.id})))
  })
 }
 if(s.panel==='history'){
  body.append(row(el('strong','','修改过程'),tag5(p.versions.length+' 版'),gap(),btn('ArrowLeftRight','选两版',()=>pairPick(s),'border')))
  if(s.demo||!s.saved)body.append(btn('Save','将当前项目存到本机',()=>{p.id=uid();p.rev=0;s.saved=true;s.demo=false;commit(s);paintStudio()},'wide primary'))
  for(let i=p.versions.length-1;i>=0;i--){
   const v=p.versions[i],item=div5('event5',row(el('b','',ver(p,i)),gap(),btn('Download','',()=>download(v.file,v.name),'border','下载版本 '+i)),el('small','',v.name+' · '+clock(v.time)))
   let step=p.reports[(i-1)+'-'+i],snap=step?.snapshot
   if(step?.inspection){
    const count=totals6(step.inspection.items)
    item.append(btn('ScanSearch','检查报告 · '+count[5]+' 待核',()=>compareVersions(p,i-1,i,{...s,showReport:true}),'quiet'))
   }
   if(snap){
    let open=snap.issues.filter(z=>z.state==='未解决').length,accepted=snap.issues.filter(z=>z.state==='已接受').length
    const detail=el('details','proof')
    detail.append(el('summary','','查看本轮改动与意见'))
    for(let z of snap.pages.filter(t=>t.changes.length))detail.append(el('p','',z.label+' · '+z.changes.join(' / ')))
    for(let t of snap.tasks)detail.append(el('p','',t.result.status+' · '+t.text))
    for(let z of snap.completed)detail.append(el('p','', '本轮达成 · '+z))
    if(snap.comparedWithPrior){
     for(let z of snap.restored||[])detail.append(el('p','',z))
     for(let z of snap.absent)detail.append(el('p','','未再检出 · '+z))
     for(let z of snap.added)detail.append(el('p','','新增待核 · '+z))
    }
    item.append(el('p','',snap.pages.filter(a=>a.changes.length).length+' 处页面或段落变化，'+snap.tasks.length+' 条要求'),el('p','',accepted+' 已接受 · '+open+' 未解决 · '+(snap.issues.length-accepted-open)+' 已解决'))
    if(snap.restored?.length)item.append(el('b','changed5',snap.restored[0]+(snap.restored.length>1?' 等 '+snap.restored.length+' 项':'')))
    if(snap.comparedWithPrior)item.append(el('p','',snap.completed.length+' 项达成 · '+snap.absent.length+' 未再检出 · '+snap.added.length+' 新增待核'))
    item.append(detail,row(btn('','查看本轮',()=>compareVersions(p,i-1,i,{...s,panel:'changes'}),'quiet'),btn('FileDown','本轮报告',()=>exportReport(s,'md',step),'quiet')))
   }
   body.append(item)
  }
 }
}
function loadNotes(s){
 pickFile('.json,.md,.txt,.markdown',async f=>{
  if(f.size>2000000)throw Error('请导入 2 MB 以内的批注')
  const raw=await f.text()
  try{reviewDraft(s,importText(raw))}
  catch{toast('无法识别批注格式，请使用 BuddyReview 导出的 JSON 或 Markdown')}
 })
}
function inputDlg(s){
 let t=field('原始提示词','','例如：\n1. 删除全部渐变背景。\n2. 不修改原始经营数据。\n3. 第四页增加去年收入对比。');t.rows=7;t.maxLength=20000
 dialog('拆分修改要求',[el('p','','按行、序号和句末标点拆分。页码默认对应原稿。'),t],[btn('FileUp','导入批注',()=>{closeDlg();loadNotes(s)},'border'),btn('','拆分并预览',()=>{if(t.value.trim())reviewDraft(s,splitTasks(t.value))},'primary')],t)
}
function reviewDraft(s,items){
 if(!items.length||items.length>500)return dialog('检查导入内容',[el('p','','未识别到要求或超过 500 项，请调整后重试。')],[btn('','返回',()=>inputDlg(s),'border')])
 const box=div5('drafts')
 function add(t){
  const x=field('编辑检查项',t.text);x.rows=2
  const meta=el('small','',criteria[t.rule==='auto'?inferTask(t.text):t.rule]+(t.anchor?.where?' · '+t.anchor.where:''))
  let wrap=div5('draft',meta,row(x,btn('Trash2','',()=>{items.splice(items.indexOf(t),1);wrap.remove()},'','移除要求')))
  x.oninput=()=>{t.text=x.value;t.rule='auto';meta.textContent=criteria[inferTask(t.text)]}
  box.append(wrap)
 }
 items.forEach(add)
 dialog('确认检查项',[el('p','','可改写、增删。保留已存在的验收项，新增项会立即检查。'),box],[btn('Plus','加一条',()=>{let t={text:'',rule:'auto',source:'手填'};items.push(t);add(t);box.lastElementChild.querySelector('textarea').focus()}),btn('Check','确认并检查',()=>{
  const valid=items.filter(t=>t.text.trim())
  if(!valid.length)return
  forPair(s).items.push(...valid);s.p.final=null;commit(s);s.panel='tasks';closeDlg();paintStudio()
 },'primary')])
}
function taskDlg(s,i,manual=false){
 const r=forPair(s),t=r.items[i],x=field('检查要求',t.text),why=field('判断依据',t.reason||'','写明核实过的页码、数据或依据…')
 const choice=select5('判断方式',Object.entries(criteria).filter(([k])=>!['literal','remove','lock'].includes(k)||k===t.rule),t.rule)
 const status=select5('人工结论',[['','采用自动结果'],...verdicts.map(v=>[v,v])],t.status||'')
 const anchors=s.pairs.flatMap(z=>['A','B'].filter(k=>z[k]).map(k=>[z.id+'|'+k,(k==='A'?'原稿':'改稿')+' · '+wherePage(z,k)]))
 const q=s.pairs[s.index],pos=select5('依据位置',anchors,anchors.some(([id])=>id===t.manualId+'|'+t.side)?t.manualId+'|'+t.side:q.id+'|'+(q.B?'B':'A'))
 const err=el('p','danger')
 x.oninput=()=>{choice.value='auto';status.value='';why.value=''}
 function finish(){s.p.final=null;commit(s);closeDlg();paintStudio()}
 dialog('核对第 '+(i+1)+' 项',[x,choice,el('p','','人工结论及依据位置'),status,pos,why,err],[btn('Trash2','移除',()=>{r.items.splice(i,1);finish()},'error'),gap(),btn('','取消',closeDlg),btn('Check','保存结果',()=>{
  if(!x.value.trim()||status.value&&!why.value.trim()){err.textContent='检查项不能为空，人工结论必须记录依据。';return}
  if(t.text!==x.value){delete t.base;if(choice.value==='auto')delete t.anchor}
  t.text=x.value;t.rule=choice.value;t.status=status.value;t.reason=status.value?why.value.trim():''
  ;[t.manualId,t.side]=pos.value.split('|');finish()
 },'primary')],manual?status:x)
}
async function demo05(){
 try{
  let orig=localFile(samples.pptx),z=await JSZip.loadAsync(await orig.arrayBuffer())
  const path='ppt/slides/slide2.xml'
  const xml=(await z.file(path).async('string')).replace('684 万','648 万').replace('3800" b="1"','4100" b="1"').replace('本季销售收入','第三季度销售收入')
  z.file(path,xml)
  let rev=new File([await z.generateAsync({type:'blob'})],'三季度经营回顾-修改稿.pptx')
  let p=emptyProject('三季度经营回顾','pptx',[orig,rev])
  await compareVersions(p,0,1,{demo:true,showReport:!legacy6,items:splitTasks('删除全部渐变背景。不修改原始经营数据。删除无意义英文。第四页增加去年收入对比。不新增任何经营目标。所有标题统一使用微软雅黑。')})
 }catch(e){toast(e.message)}
}
function fromReview(){
 if(!tab)return
 const notes=tasksFrom(payload())
 newCompare(tab.doc.file,notes,tab.newDoc?.file||null,protectedItems(tab))
}
function initStudio(){
 const actions=div5('line tools05',...(network?[]:[btn('ArrowLeft','首页',home6,'border'),btn('History','',libraryDlg,'border','我的项目')]))
 document.querySelector('header .brand').after(actions)
 if(!network&&location.hash!=='#review'&&location.hash!=='#classic'&&location.hash!=='#legacy'){
  if(location.hash==='#new')newCompare()
  else if(legacy6)demo05()
  else home6()
 }
 document.addEventListener('keydown',e=>{
  if(!$('lab').hidden||studio.hidden||$('modal').open||/INPUT|SELECT|TEXTAREA|BUTTON/.test(e.target.tagName))return
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){
   const n=e.key==='ArrowLeft'?'上一组':'下一组';$('caption').querySelector('[title="'+n+'"]')?.click()
  }
  if(e.key===' '){e.preventDefault();S.view='flip';S.side=S.side==='A'?'B':'A';S.focus=null;mountView()}
 })
}
initStudio()
