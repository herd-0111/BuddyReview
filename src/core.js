const $=id=>document.getElementById(id)
const el=(tag,cls='',text='')=>{let a=document.createElement(tag);a.className=cls;a.textContent=text;return a}
function icon(name,size=18){
 const v=document.createElementNS('http://www.w3.org/2000/svg','svg')
 for(let [k,val] of Object.entries({width:size,height:size,viewBox:'0 0 24 24',fill:'none',stroke:'currentColor','stroke-width':'1.85','stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':true}))v.setAttribute(k,val)
 v.innerHTML=icons[name]||'';return v
}
const row=(...kids)=>{let a=el('div','line');a.append(...kids);return a},gap=()=>el('div','grow'),divider=()=>el('span','divider')
function btn(name,t,f,c='',hint=''){
 let b=el('button',c+(t?'':' only'));if(name)b.append(icon(name))
 if(t)b.append(t);if(hint){b.title=hint;b.setAttribute('aria-label',hint)}
 b.onclick=f;return b
}
function field(label,v='',h=''){let x=el('textarea');x.value=v;x.placeholder=h;x.setAttribute('aria-label',label);x.rows=3;return x}
function label(t,i){let l=el('label','',t);l.htmlFor=i;return l}
function bind(id,name,t,fn){let b=$(id);b.replaceChildren(icon(name),t);b.onclick=fn;if(!t)b.className='only'}
let tid
function toast(t){$('toast').textContent=t;$('toast').hidden=false;clearTimeout(tid);tid=setTimeout(()=>$('toast').hidden=true,4300)}
function dialog(title,body,foot=[],focus){
 $('modal').classList.remove('wide7','export7');$('dialogtitle').textContent=title;$('body').replaceChildren(...body);$('foot').replaceChildren(...foot)
 $('modal').showModal();$('modal').scrollTop=0;focus?.focus()
}
function closeDlg(){$('modal').close()}
const kinds={article:['新媒体','BookOpen','文章.md','.md,.markdown,.txt'],pptx:['PPT','Presentation','三季度经营回顾.pptx','.pptx'],docx:['Word','FileText','入职陪跑计划.docx','.docx'],html:['网页','Globe2','山野读书会.html','.html,.htm'],xlsx:['Excel','Sheet','线下活动预算.xlsx','.xlsx']}
const types={comment:['批注','MessageSquare'],replace:['替换','Replace'],lock:['锁定','LockKeyhole'],remove:['删除','Trash2'],region:['区域','ScanLine']}
const ext=n=>{let k=Object.keys(kinds).find(k=>kinds[k][3].split(',').includes('.'+n.toLowerCase().split('.').pop()));if(!k)throw Error('支持 TXT、Markdown、PPTX、DOCX、HTML 和 XLSX。');return k}
const network=/^https?:$/.test(location.protocol)&&/^\/[0-9a-f]{48}\/$/.test(location.pathname)
let cleanup=null,updateLive=null,tabs={},tab,mode='article',selection=null,loading=0,lastVersion=0,getting=false,pending=false
const val=()=>tab.view==='new'?tab.newDoc:tab.doc
const editable=()=>!tab.sent&&tab.view==='old'&&!pending
function download(data,name){let a=el('a');a.href=URL.createObjectURL(data instanceof Blob?data:new Blob([data],{type:'text/plain;charset=utf-8'}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)}
function localFile(v){return new File([Uint8Array.from(atob(v.data),c=>c.charCodeAt(0))],v.name)}
function makeTab(doc,demo=false){return {doc,demo,notes:[],global:'',page:0,view:'old',tool:doc.kind==='html'?'component':'region',sheet:0,addr:'A1',startRow:0,startCol:0,phone:false,selected:null,scale:100}}
async function switchTo(k){
 if(network||pending)return
 let num=++loading
 try{let next=tabs[k]||makeTab(await parse(localFile(samples[k])),true)
 if(num!==loading)return
 tabs[k]=next;mode=k;tab=next;paint()
 }catch(e){toast(e.message)}
}
function choose(rev=false){
 let input=$('file');input.value='';input.accept=rev?kinds[mode][3]:Object.values(kinds).map(k=>k[3]).join(',')
 input.onchange=()=>{if(input.files[0])importFile(input.files[0],rev)};input.click()
}
async function importFile(file,rev=false){
 if(network||pending)return
 let turn=++loading
 try{
  const d=await read6(file);if(turn!==loading)return
  if(rev){if(d.kind!==mode)throw Error('请选用同类型的改稿。');return revision(d)}
  if(tabs[d.kind]&&(tabs[d.kind].notes.length||tabs[d.kind].guards?.length||tabs[d.kind].global||tabs[d.kind].newDoc)&&!confirm('替换该类型的当前文档？未导出的批注和对比记录将清空。'))return
  tab=tabs[mode=d.kind]=makeTab(d);paint();toast('已在本机打开 '+d.name)
 }catch(e){toast(/zip|central directory/i.test(e.message)?'无法解压，请确认文件未加密且格式正确。':e.message)}
}
async function revision(d){
 if(d.kind!==mode)throw Error('改稿格式不匹配')
 tab.newDoc=d;tab.view='diff';tab.selected=null;paint()
 if(!legacy6)await returned6(d)
}
function openNew(){
 let text=field('粘贴文章','','在这里粘贴文章、推文或小红书文案…');text.rows=5;text.id='paste'
 dialog('导入文稿',[btn('Upload','从电脑选择文件',()=>{closeDlg();choose()},'border'),el('p','muted','支持 TXT、MD、PPTX、DOCX、单文件 HTML 和 XLSX，单个文件不超过 25 MB。'),label('也可以直接粘贴文章','paste'),text],[btn('BookOpen','打开文章',()=>{if(!text.value.trim()){text.focus();return}closeDlg();importFile(new File([text.value],'新媒体稿件.txt'))},'primary')],text)
}
function noSelection(){toast('请在正文中选中一句话。要批注整段，也可以使用上方「选段」。')}
function describe(d){return ({article:d.text.length+' 字符',docx:d.parts?.length+' 段 · 内容预览',pptx:d.pages?.length+' 页 · 简化预览',xlsx:d.sheets?.length+' 张工作表',html:'本地静态预览'})[mode]}
function paint(){
 selection=null
 let d=val(),k=kinds[mode];$('modes').replaceChildren()
 for(const [id,[t,ic]] of Object.entries(kinds)){
  let b=btn(ic,t,()=>switchTo(id),id===mode?'current':'');b.setAttribute('aria-pressed',id===mode);b.disabled=network&&id!==mode;b.title=network?'此会话绑定 '+tab.doc.name:'切换至'+t+'评审';$('modes').append(b)
 }
 if(!network)$('link').textContent='本地工作台'
 $('badge').className=mode;$('badge').replaceChildren(icon(k[1],24))
 $('filename').textContent=tab.demo&&mode==='article'?'改一篇稿子，为什么比写还累？':d.name
 $('filename').title=d.name
 $('meta').replaceChildren(el('em','',network?'在线评审':tab.demo?'示例文稿':'本地文件'),document.createTextNode(describe(d)),el('i'),document.createTextNode(tab.view==='new'?'修改版':tab.view==='diff'?'版本对比':'原稿'))
 let a=$('actions');a.replaceChildren()
 if(tab.newDoc){
  for(let [v,t] of [['old','原稿'],['new','改稿'],['diff','对比']])a.append(btn('',t,()=>{tab.view=v;tab.page=tab.sheet=tab.startRow=tab.startCol=0;tab.addr='A1';paint()},tab.view===v?'active':'border'))
 }else if(!network)a.append(btn('ArrowLeftRight','对比改稿',()=>choose(true),'border'))
 if(!network)a.append(btn('FolderOpen','导入文件',openNew,'primary'))
 if(network&&!tab.newDoc)a.append(btn('Download','下载原稿',()=>download(tab.doc.file,tab.doc.name),'border'))
 if(tab.newDoc)a.append(btn('Download','',()=>download(tab.newDoc.file,tab.newDoc.name),'border','下载改稿'))
 if(tab.newDoc||!network)a.append(btn('ClipboardCheck',tab.newDoc?'检查报告':'项目验收',()=>tab.newDoc?returned6(tab.newDoc):fromReview(),'border'))
 body();side()
}
function body(){
 if(cleanup){cleanup();cleanup=null}
 let d=val(),tools=$('tools'),st=$('stage');tools.replaceChildren();st.replaceChildren();st.dataset.mode=mode;st.scrollTop=0;selection=null
 if(tab.view==='diff')return diffView()
 if(mode==='article'||mode==='docx')reading(d)
 if(mode==='pptx')deck(d)
 if(mode==='html')site(d)
 if(mode==='xlsx')sheet(d)
}
function hint(t,b=''){$('hint').replaceChildren(icon('Info'),el('span','',t),el('b','',b))}
function clipped(t,n=92){return t.length>n?t.slice(0,n)+'…':t}
function updateNote(item,prior){
 if(!editable())return
 if(item.start!=null&&tab.notes.some(x=>x!==prior&&x.start!=null&&x.start<item.end&&item.start<x.end)){toast('选区与已有标记重叠，请调整选区。');return}
 let index=tab.notes.indexOf(prior);if(index<0)tab.notes.push(item);else tab.notes[index]=item
 tab.selected=item;redraw()
}
function redraw(){
 if(tab.live&&updateLive){side();updateLive();return}
 let positions=[...$('stage').querySelectorAll('.reading,.rail,.gridview,.board')].map(e=>[e.scrollTop,e.scrollLeft])
 let sideScroll=$('notes').scrollTop,st=$('stage').scrollTop
 body();side();$('stage').scrollTop=st;$('notes').scrollTop=sideScroll
 if(tab.selected)$('notes').querySelector('.picked')?.scrollIntoView({block:'nearest'})
 $('stage').querySelectorAll('.reading,.rail,.gridview,.board').forEach((e,i)=>{if(positions[i])e.scrollTo(positions[i][1],positions[i][0])})
}
function editNote(loc,kind='comment',prior=null){
 if(!editable())return
 if(!loc)return noSelection()
 if(kind==='lock'&&!prior)return updateNote({...loc,kind,text:''})
 let t=field('评审意见',prior?.text||'',''),q=el('div','snippet',clipped(loc.quote,540)),opts=el('div','options'),l=label('修改意见','message'),err=el('div','danger');t.id='message'
 let choices=loc.start!=null?['comment','replace','remove','lock']:loc.cell?['comment','replace','lock']:[kind]
 function chooseType(k){kind=k;opts.replaceChildren()
  if(choices.length>1)for(let v of choices)opts.append(btn(types[v][1],types[v][0],()=>chooseType(v),kind===v?'active':'border'))
  t.hidden=l.hidden=k==='lock';l.textContent=k==='replace'?'替换为（精确文本）':k==='remove'?'删除理由（选填）':'修改意见'
  t.placeholder=k==='replace'?'输入完整的替换内容':'说说这里要怎么改…';err.textContent=''
 }
 chooseType(kind)
 function save(){
  if(!['lock','remove'].includes(kind)&&!t.value.trim()){err.textContent='请先填写修改意见。';t.focus();return}
  closeDlg();updateNote({...loc,kind,text:kind==='lock'?'':kind==='remove'?(t.value.trim()||'删除选中内容'):t.value},prior)
 }
 t.onkeydown=e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey))save()}
 dialog(loc.where,[q,opts,l,t,err],[btn('','取消',closeDlg,'border'),btn('Check',prior?'保存修改':'加入评审',save,'primary')],t)
}
function side(){
 $('total').textContent=tab.notes.length
 let list=$('notes');list.replaceChildren()
 if(!tab.notes.length){
  let blank=el('div','empty'),ico=el('div','emptyicon');ico.append(icon('MessageSquarePlus',22))
  blank.append(ico,el('b','','还没有批注'),el('p','',({article:'选中文字，添加第一条意见。',docx:'选中句子，或从段落列表中选择。',pptx:'在幻灯片上拖出一个批注框。',html:'点击预览中的组件，给它添加意见。',xlsx:'选择单元格，标记要核对的内容。'})[mode]));list.append(blank)
 }
 tab.notes.forEach((n,i)=>{
  let card=el('div','note'+(n===tab.selected?' picked':'')),[title,ic]=types[n.kind],flag=el('span','flag '+n.kind);flag.append(icon(ic),title)
  let top=row(el('span','num',i+1),flag,el('small','grow',n.where));top.className='notehead'
  if(editable())top.append(btn('PencilLine','',()=>editNote(n,n.kind,n),'','编辑第 '+(i+1)+' 条意见'),btn('Trash2','',()=>{tab.notes.splice(i,1);tab.selected=null;redraw()},'','移除第 '+(i+1)+' 条意见'))
  card.append(top,btn('',clipped(n.quote||n.where,100),()=>locate(n),'loc'),el('p','',n.kind==='lock'?'保留原文，交稿时逐字核对。':n.kind==='replace'?'改为「'+n.text+'」':n.text))
  list.append(card)
 })
 let foot=$('bottom');foot.replaceChildren()
 if(editable()){
  let g=field('整体要求',tab.global,'如：保留所有数字和专有名词');g.id='global';g.oninput=()=>{tab.global=g.value;draftChanged8()}
  let buttons=row();buttons.className='row'
  if(network)buttons.append(btn('Check','通过',()=>{if(confirm('确认通过原稿？本轮意见将不执行。'))submit('approve')},'border'),btn('Send','提交修改意见',()=>submit('revise'),'primary'))
  else buttons.append(btn('Copy','复制指令',copyGuide,'border'),btn('FileDown','导出意见',exportsDlg,'primary'))
  foot.append(btn('LockKeyhole','智能保护'+(tab.guards?.length?' · '+tab.guards.length:''),()=>protect6(tab.doc,tab.guards||[],items=>{tab.guards=items;side()}),'border'),label('整体要求','global'),g,buttons)
 }else{
  if(tab.global)foot.append(el('p','notice',tab.global))
  foot.append(el('p','notice',tab.newDoc?'改稿已载入，可随时切换查看原稿和改稿。':tab.sent==='approve'?'已通过原稿。':pending?'正在提交…':'已提交，等待 WorkBuddy 读取批注。'))
  if(tab.newDoc&&!network)foot.append(btn('RefreshCcw','更新改稿',()=>choose(true),'border'))
 }
 if(network){showAgent();if(editable()&&live8&&!tab.newDoc&&!live8.job)draftChanged8()}
}
function locate(n){
 if(tab.live&&updateLive&&n.interactive){tab.selected=n;side();updateLive();return}
 tab.live=false;tab.view='old';tab.selected=n
 if(n.page)tab.page=n.page-1
 if(n.cell){tab.sheet=tab.doc.sheets.findIndex(s=>s.name===n.sheet);selectCell(n.cell,false)}
 if(n.viewport)tab.phone=n.viewport==='手机'
 paint()
 if(n.start!=null)$('stage').querySelector('mark[data-index="'+tab.notes.indexOf(n)+'"]')?.scrollIntoView({block:'center'})
 if(n.cell)$('stage').querySelector('.selected')?.scrollIntoView({block:'center',inline:'center'})
 if(n.page||n.viewport)$('workspace').scrollIntoView({block:'nearest'})
}
function payload(decision='revise'){
 return {name:tab.doc.name,format:mode,decision,global:tab.global,protect:tab.guards||[],items:tab.notes.map(n=>({...n,action:types[n.kind][0]}))}
}
function guide(){
 let x=payload()
 return ['# '+x.name+' · 评审意见','请依据下列意见修改指定文件，保留未涉及的内容，锁定项优先。另存改稿，不覆盖原文件。','整体要求：'+(x.global||'无'),...(x.protect.length?['以下内容须在指定位置原样保留。',...x.protect.map(g=>g.where+' · '+g.raw+(g.formula?' · 公式 ='+g.formula:''))]:[]),...x.items.map((n,i)=>[(i+1)+'. '+n.action+' / '+n.where,n.selector?'组件 '+n.selector:'',n.box?'区域百分比（左、上、宽、高） '+n.box.join(', '):'','原文或位置：'+n.quote,n.text?'要求：'+n.text:'请原样保留。'].filter(Boolean).join('\n'))].join('\n\n')
}
async function copyGuide(){
 let s=guide()
 try{await navigator.clipboard.writeText(s);toast('已复制评审指令。')}
 catch{let t=field('评审指令',s);t.readOnly=true;dialog('复制评审指令',[t],[btn('','关闭',closeDlg)]);t.select()}
}
function exportsDlg(){
 let exportAs=(s,e)=>{download(s,tab.doc.name+'-评审.'+e);closeDlg()}
 let opts=el('div','options')
 opts.append(btn('FileText','评审清单 .md',()=>exportAs(guide(),'md'),'border'),btn('Code2','结构化意见 .json',()=>exportAs(JSON.stringify(payload(),null,2),'json'),'border'))
 if(mode==='docx'&&tab.notes.some(x=>['replace','remove'].includes(x.kind)))opts.append(btn('FileCheck2','导出指定替换后的 Word',wordCopy,'border'))
 if(mode==='article'&&tab.notes.some(x=>['replace','remove'].includes(x.kind)))opts.append(btn('FileCheck2','导出指定替换后的文章',()=>{
  let s=tab.doc.text;for(let n of [...tab.notes].sort((a,b)=>b.start-a.start))if(['replace','remove'].includes(n.kind))s=s.slice(0,n.start)+(n.kind==='replace'?n.text:'')+s.slice(n.end)
  exportAs(s,'md')},'border'))
 if(mode==='xlsx')opts.append(btn('Sigma','公式核查报告',()=>exportAs(tab.doc.sheets.map(s=>'## '+s.name+'\n'+Object.entries(s.cells).filter(([,c])=>c.f||c.issue).map(([id,c])=>[id,c.f?'='+c.f:'',showCell(c),c.issue||'基础检查无异常'].join(' ｜ ')).join('\n')).join('\n\n'),'md'),'border'))
 dialog('导出评审记录',[el('p','','保留文件名、批注位置与修改要求。原始文件保持不变。'),opts],[btn('Copy','复制指令',()=>{closeDlg();copyGuide()},'primary')])
}
function diffView(){
 let box=el('div','paper'),a=tab.doc,b=tab.newDoc,locks=tab.notes.filter(n=>n.kind==='lock')
 $('tools').append(icon('ArrowLeftRight'),el('strong','','版本对比'),gap(),el('del','','原文删除'),el('ins','','改稿新增'))
 for(let n of locks){
  let ok=a.text.split(n.quote).length===b.text.split(n.quote).length
  if(n.cell){let c=b.sheets.find(s=>s.name===n.sheet)?.cells[n.cell];ok=!!c&&JSON.stringify([c.raw,c.f])===JSON.stringify(n.original)}
  box.append(el('div','audit '+(ok?'lock':'error'),(ok?'锁定核查通过':'锁定内容有变化')+' · '+n.where+' '+clipped(n.quote)))
 }
 let aText=a.text,bText=b.text
 if(aText===bText)box.append(el('p','','可提取的文本相同。请切换原稿与改稿检查版式。'))
 else{
 let text=el('div','changes'),last='',s=''
 function flush(){if(s)text.append(last?el(last,'',s):document.createTextNode(s));s=''}
 let split=t=>aText.length*bText.length>6000000||aText.length+bText.length>80000?t.split(/(?<=\n|。|！|？)/):Array.from(t)
 compare(split(aText),split(bText),(k,v)=>{if(k!==last)flush();s+=v;last=k});flush()
 if(mode==='article'){
  const nodes=[...text.childNodes];let p=el('p','para')
  const block=()=>{if(p.childNodes.length){let node=p.firstChild
   if(node.nodeType===3&&/^#{1,6} /.test(node.data)){p.classList.add(node.data.startsWith('# ')?'title':'head');node.data=node.data.replace(/^#+ /,'')}
   box.append(p)}p=el('p','para')}
  for(let node of nodes){let lines=node.textContent.split('\n');lines.forEach((s,i)=>{if(i)block();if(s)p.append(node.nodeType===3?document.createTextNode(s):el(node.localName,'',s))})}
  block()
 }else box.append(text)
 }
 $('stage').append(box);hint('对比提取的文字、公式或 HTML 源码。图片、位置和样式请切换版本查看。')
}
