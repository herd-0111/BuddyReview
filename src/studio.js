function node5(tag,css,...children){const n=el(tag,css);n.append(...children);return n}
const div5=(css,...kids)=>node5('div',css,...kids),tag5=(t,c='')=>el('span','pill '+c,t)
const action5=(n,t,f,c='',label='')=>btn(n,t,f,c,label)
function select5(name,opts,current,onchange){
 const sel=el('select');sel.setAttribute('aria-label',name);sel.title=name
 for(let [id,label] of opts){const op=el('option','',label);op.value=id;sel.append(op)}
 sel.value=String(current);if(onchange)sel.onchange=()=>onchange(sel.value)
 return sel
}
function pairPick(s){
 const versions=s.p.versions.map((v,i)=>[i,ver(s.p,i)+' · '+v.name])
 const left=select5('选择原稿版本',versions,s.left),right=select5('选择改稿版本',versions,s.right),error=el('p','danger')
 dialog('选择任意两个版本',[el('b','','原稿'),left,el('b','','改稿'),right,error],[btn('ArrowLeftRight','交换',()=>{let a=left.value;left.value=right.value;right.value=a},'border'),btn('','开始对比',()=>{if(left.value===right.value){error.textContent='请选择两个不同的版本';return}closeDlg();compareVersions(s.p,+left.value,+right.value,{...s,showReport:!!work7})},'primary')])
}
function paintStudio(){
 const s=S,p=s.p,r=forPair(s)
 studio.replaceChildren()
 const logo=document.querySelector('header .brand').cloneNode(true)
 const cache=el('small','',s.storage);cache.id='cacheStatus'
 const top=div5('shead line',logo,tag5('0.8'),divider(),...(network?[]:[btn('','首页',home6)]),btn('ArrowLeft','批注台',()=>{leaveLab6();exitStudio()}),btn('History','我的项目',libraryDlg),gap(),cache,btn('ScanSearch','检查报告',()=>showReport6(s),'active'),btn('FilePlus2','新建对比',()=>newCompare(),'border'),btn('Plus','新增一轮',()=>appendVersion(s),'primary'))
 const variants=btn('Layers3',ver(p,s.left)+'   →   '+ver(p,s.right),()=>pairPick(s),'border')
 const project=div5('line project',div5('grow',row(el('h1','',p.name),...(s.demo?[tag5('示例','amber')]:[])),el('small','names',s.a.name+'   /   '+s.b.name)),variants,btn('Download','导出报告',()=>reportDlg(s),'border'),btn('CircleCheck',p.final===s.right?'已定稿':'确认定稿',()=>finalDlg(s),p.final===s.right?'active':'border'))
 const wrap=div5('sgrid')
 for(const name of ['srail','middle','dock']){
  let t=div5(name);t.id=name;wrap.append(t)
 }
 studio.append(top,project,wrap)
 const status=div5('engine line');status.id='engine'
 for(const id of ['viewbar','preview','caption']){const t=div5(id);t.id=id;$('middle').append(t)}
 $('middle').append(status)
 refreshEngine();mountRail();mountView();mountDock()
}
function refreshEngine(){
 if(!$('engine'))return
 const s=S,ppt=s.p.kind==='pptx'
 $('engine').replaceChildren(icon('Info',15),el('b','',ppt?s.engine:'内容对比'),el('span','',ppt?s.note:'比较提取的正文、公式或 HTML 源码。图片与排版请打开原文件核实。'))
 if(ppt&&s.engine==='内容预览'&&!network&&location.protocol!=='file:')$('engine').append(btn('RefreshCcw','重试',()=>getRenders(s,true)))
}
function jump5(index,focus=null,side=''){
 if(!S.pairs[index])return
 S.index=index;S.focus=focus
 if(side){S.side=side;S.view='flip'}
 if(S.only&&!S.pairs[index].changed)S.only=false
 S.zoom=1;mountRail();mountView();mountDock()
}
function marked(q){return q.changes.some(c=>c.type==='数字')}
function hasImg(q){return q.changes.some(c=>c.type.startsWith('图片'))}
function pageFace(s,q,side,small=false){
 const p=q[side],doc=side==='A'?s.a:s.b,index=side==='A'?q.a:q.b
 if(!p)return div5('blank5',icon('Files',24),side==='A'?'此页为新增':'此页已删除')
 if(p.plain)return div5('plain5',el('strong','',p.label),el('pre','',small?clipped(p.words,50):p.words))
 const frame=div5('sface')
 frame.style.aspectRatio=doc.ratio
 if(s.engine==='LibreOffice 实景'&&doc.renders?.[index]){
  const img=el('img');img.src=doc.renders[index];img.alt=wherePage(q,side);img.loading=small?'lazy':'eager';frame.append(img)
 }else frame.append(slideNode(doc,index))
 if(!small&&(s.marked||s.focus)){
  let used=new Set()
  function boxAt(box,danger=false,strong=false,title=''){
   if(!box||!box.every(Number.isFinite)||used.has(box.join()))return
   used.add(box.join())
   const [x,y,w,h]=box,mark=el('i','outline5'+(danger?' flagRisk':'')+(strong?' selected5':''))
   mark.title=title
   Object.assign(mark.style,{left:Math.max(0,x)+'%',top:Math.max(0,y)+'%',width:Math.max(1,w)+'%',height:Math.max(1,h)+'%'})
   frame.append(mark)
  }
  const f=s.focus
  if(f&&(!f.side||f.side===side))boxAt(f.box,false,true)
  if(s.marked)for(const c of [...q.changes,...q.warnings]){
   const z=side==='A'?c.x:c.y
   if(z)boxAt([z.x,z.y,z.w,z.h],c.risk,false,c.type)
   else if(['新增','删除','背景'].includes(c.type))boxAt([.6,.9,98.8,98.2])
  }
 }
 return frame
}
function mountRail(){
 const s=S,list=$('srail'),changed=s.pairs.filter(q=>q.changed).length
 let chk=el('input');chk.type='checkbox';chk.id='onlyChanged';chk.checked=s.only
 chk.onchange=()=>{s.only=chk.checked;let i=s.pairs.findIndex(q=>q.changed);if(s.only&&!s.pairs[s.index].changed&&i>=0)jump5(i);else{mountRail();mountView();mountDock()}}
 const pages=div5('miniList')
 list.replaceChildren(div5('railHead',row(el('b','',s.p.kind==='pptx'?'幻灯片':'位置'),gap(),el('small','',changed+' / '+s.pairs.length)),node5('label','line',chk,'只看有变化')),pages)
 for(const [i,q] of s.pairs.entries()){
  if(s.only&&!q.changed)continue
  const b=btn('','',()=>jump5(i),'mini'+(i===s.index?' now':''),'查看 '+titlePair(q))
  const tags=div5('badges')
  if(marked(q))tags.append(tag5('数字','coral'))
  if(hasImg(q))tags.append(tag5('图片','blue5'))
  if(s.issues.some(t=>t.id===q.id&&t.state==='未解决')||s.tasks.some(t=>t.result.status!==verdicts[0]&&t.result.evidence.some(e=>e.id===q.id)))tags.append(tag5('待核','amber'))
  if(q.moved)tags.append(tag5('调序','blue5'))
  b.append(pageFace(s,q,q.B?'B':'A',true),row(el('b','',titlePair(q)),gap(),el('span',q.changed?'changed5':'',q.changed?'有变化':'未变')),tags);pages.append(b)
 }
 if(!pages.children.length)pages.append(el('p','nodata','未检测到页面改动'))
 let curr=pages.querySelector('.now')
 if(curr)pages.scrollTop=Math.max(0,curr.offsetTop-pages.offsetTop-pages.clientHeight/2+curr.offsetHeight/2)
}
function mountView(){
 const s=S,q=s.pairs[s.index],bar=$('viewbar'),pv=$('preview'),caption=$('caption'),ppt=!q.A?.plain&&!q.B?.plain
 const toggle=(ic,t,mode)=>btn(ic,t,()=>{s.view=mode;s.zoom=1;mountView()},s.view===mode?'active':'')
 const mark=btn('ScanLine','差异高亮',()=>{s.marked=!s.marked;s.focus=null;mountView()},s.marked?'active':'')
 mark.setAttribute('aria-pressed',s.marked)
 bar.replaceChildren(toggle('PanelsTopLeft','并排','side'))
 if(ppt)bar.append(toggle('ArrowLeftRight','滑块','slider'))
 bar.append(toggle('Redo2','切换','flip'))
 if(ppt)bar.append(divider(),mark)
 bar.append(gap(),btn('Minus','',()=>zoom(-.25),'','缩小'),btn('',Math.round(s.zoom*100)+'%',()=>{s.zoom=1;mountView()}),btn('Plus','',()=>zoom(.25),'','放大'))
 function zoom(n){s.zoom=Math.min(3,Math.max(.75,s.zoom+n));mountView()}
 pv.replaceChildren()
 const root=div5('viewer '+s.view+(ppt?'':' textview'))
 root.style.width=(s.zoom*100)+'%';pv.append(root)
 function frame(side){
  const stage=div5('frame5',row(tag5(side==='A'?'原稿':'改稿',side==='A'?'neutral':''),el('small','',q[side]?wherePage(q,side):'—')),pageFace(s,q,side))
  if(!ppt)stage.style.fontSize=15*s.zoom+'px'
  return stage
 }
 if(s.view==='side')root.append(frame('A'),frame('B'))
 else if(s.view==='flip'){
  const go=(t,v)=>btn('',t,()=>{s.side=v;s.focus=null;mountView()},s.side===v?'active':'border')
  root.append(row(go('原稿','A'),go('改稿','B'),btn('Redo2','快速切换',()=>{s.side=s.side==='B'?'A':'B';s.focus=null;mountView()},'border')),frame(s.side))
 }else{
  const slider=el('input');slider.type='range';slider.min=0;slider.max=100;slider.value=s.split;slider.setAttribute('aria-label','拖动比较原稿与改稿')
  const cut=div5('curtain',pageFace(s,q,'A'),pageFace(s,q,'B'),el('i','seam'),slider)
  cut.style.aspectRatio=(q.A||q.B).ratio;slider.oninput=()=>cut.style.setProperty('--cut',(s.split=+slider.value)+'%');slider.oninput()
  root.append(row(tag5('左 · 原稿','neutral'),gap(),el('small','',s.a.ratio!==s.b.ratio?'画幅不同，按原稿比例居中适配':'左右拖动分隔线'),gap(),tag5('右 · 改稿')),cut)
 }
 if(s.only&&!s.pairs.some(q=>q.changed))pv.replaceChildren(el('p','nodata','未检出变化，请取消筛选查看全部。'))
 const go=step=>{for(let i=s.index+step;s.pairs[i];i+=step)if(!s.only||s.pairs[i].changed)return i;return -1}
 const prev=btn('ChevronLeft','',()=>jump5(go(-1)),'border','上一组'),next=btn('ChevronRight','',()=>jump5(go(1)),'border','下一组')
 prev.disabled=go(-1)<0;next.disabled=go(1)<0
 caption.replaceChildren(row(prev,el('b','',titlePair(q)),next,gap(),...(q.ambiguous?[tag5('配对待核','amber')]:[]),btn('Link2','调整配对',()=>mapDlg(s,q),'border')))
}
function mapDlg(s,q){
 let r=forPair(s)
 const sel=select5('原稿位置',s.pagesA.map((p,i)=>[i,(i+1)+' · '+clipped(p.name||'空白',36)]),Math.max(q.a,0))
 const tar=select5('改稿位置',[[-1,'无对应页（原页删除）'],...s.pagesB.map((p,i)=>[i,(i+1)+' · '+clipped(p.name||'空白',36)])],q.b)
 const apply=(reset)=>{
  if((r.inspection?.items?.some(t=>t.comment||t.state!=="已核对"&&t.state!=="待处理")||r.items.some(t=>t.status)||Object.keys(r.decisions).length)&&!confirm('配对更新后需重新验收。保留要求，清除这组的人工结论、智能报告处理状态与问题处理状态。继续吗？'))return
  if(reset)r.overrides={}
  else{
   for(let [k,v] of Object.entries(r.overrides))if(+tar.value>=0&&v===+tar.value)delete r.overrides[k]
   r.overrides[sel.value]=+tar.value
  }
  r.decisions={};for(let t of r.items){delete t.status;delete t.reason}
  s.pairs=pairsFor(s.pagesA,s.pagesB,r.overrides);s.p.final=null
  audit6(s.a,s.b,s,s.p.guards||[]).then(t=>{r.inspection=t;commit(s);closeDlg();if(work7?.s===s)showReport6(s);jump5(Math.max(0,s.pairs.findIndex(z=>z.a===+sel.value)))}).catch(e=>toast(e.message))
 }
 dialog('校正页面配对',[el('small','','参考文字、标题、图片、结构和页标识进行一对一匹配。人工指定后其余页面重新匹配。'),el('p','','原稿'),sel,el('p','','改稿'),tar],[btn('','恢复自动匹配',()=>apply(true),'border'),btn('Check','确认配对',()=>apply(false),'primary')])
}
function reportDlg(s){
 dialog('导出本次验收报告',[el('p','',ver(s.p,s.left)+' → '+ver(s.p,s.right)),el('p','','包含文件差异、每条要求的依据、人工记录、配对结果及问题状态。文件副本请在时间线单独下载。')],[btn('FileDown','Markdown 报告',()=>{exportReport(s);closeDlg()},'primary'),btn('Download','JSON 明细',()=>{exportReport(s,'json');closeDlg()},'border')])
}
function finalDlg(s){
 const p=s.p,undo=p.final===s.right,n=s.tasks.filter(t=>t.result.status!==verdicts[0]).length,m=s.issues.filter(t=>t.state==='未解决').length
 dialog(undo?'取消最终稿标记？':'确认最终稿？',[el('p','',p.versions[s.right].name),el('p','',n+' 项要求尚未完成，'+m+' 个问题未解决。定稿只记录你的决定，保留原有结论与所有版本。')],[btn('','返回',closeDlg),btn('Check',undo?'取消标记':'确认此版本',()=>{p.final=undo?null:s.right;commit(s);closeDlg();paintStudio()},'primary')])
}
