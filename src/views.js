function reading(d){
 let st=$('stage'),tools=$('tools'),rail=el('div','rail'),spread=el('div','spread'),reading=el('div','reading'),paper=el('div','paper'+(mode==='docx'?' wordpaper':'')),active=tab.view==='old'
 rail.append(el('h4','','文档大纲'))
 const heads=d.parts.filter(a=>a.type)
 function para(p){
  let a=el('div','para '+p.type),pos=p.start+(mode==='article'?(p.text.match(/^#{1,6} /)?.[0].length||0):0)
  a.id='p'+p.number;a.dataset.start=pos;a.dataset.number=p.number
  if(p.image){let img=el('img');img.src=p.image;img.alt='段落配图';a.append(img)}

  if(active)for(let n of [...tab.notes].sort((x,y)=>x.start-y.start)){
   if(n.end<=pos||n.start>=p.end)continue
   if(n.start>pos)a.append(d.text.slice(pos,n.start))
   let m=el('mark',n.kind,d.text.slice(Math.max(pos,n.start),Math.min(n.end,p.end)))
   let i=tab.notes.indexOf(n);m.dataset.index=i;m.title=n.text||'原文锁定';let badge=el('span','num',i+1);m.append(badge)
   m.onclick=()=>{tab.selected=n;side();$('notes').querySelector('.picked')?.scrollIntoView({block:'nearest'})}
   a.append(m);pos=Math.min(n.end,p.end)
  }
  a.append(d.text.slice(pos,p.end))
  if(!p.text&&!p.image)a.style.minHeight='.3em'
  a.ondblclick=e=>{if(editable()&&e.target===a&&!getSelection().toString())editNote(rangeFor(+a.dataset.start,p.end,p.number))}
  return a
 }
 for(let p of d.layout||d.parts){
  if(p.rows){let t=el('table','wordtable');for(let row of p.rows){let tr=t.insertRow();for(let cs of row){let td=tr.insertCell();for(let c of cs)td.append(para(c))}}paper.append(t)}
  else paper.append(para(p))
 }
 function rangeFor(start,end,n,n2=n){return {start,end,quote:d.text.slice(start,end),where:'第 '+n+(n===n2?'':'–'+n2)+' 段'}}
 let outline=heads.length>1?heads:d.parts.filter(p=>p.text.trim()).filter((_,i)=>i%5===0)
 outline.forEach((p,i)=>{
  let b=btn('',clipped(p.text.replace(/^#+ /,''),26),()=>{$('p'+p.number).scrollIntoView({block:'start'});rail.querySelectorAll('button').forEach(t=>t.classList.toggle('active',t===b))},'railbtn'+(!i?' active':''))
  b.prepend(el('small','',String(i+1).padStart(2,'0')));rail.append(b)
 })
 function capture(){
  let s=getSelection();if(!s.rangeCount||s.isCollapsed)return
  let r=s.getRangeAt(0)
  function point(node,k){
   let e=(node.nodeType===1?node:node.parentElement).closest('.para');if(!e||!paper.contains(e))return
   let q=document.createRange();q.selectNodeContents(e);q.setEnd(node,k)
   let frag=q.cloneContents();frag.querySelectorAll('.num').forEach(b=>b.remove())
   return [+e.dataset.start+frag.textContent.length,+e.dataset.number]
  }
  let a=point(r.startContainer,r.startOffset),b=point(r.endContainer,r.endOffset)
  if(a&&b&&b[0]>a[0])selection=rangeFor(a[0],b[0],a[1],b[1])
 }
 paper.onpointerdown=()=>selection=null;paper.onpointerup=capture;paper.onkeyup=capture
 function paragraphs(){
  let select=el('select');select.setAttribute('aria-label','选择段落')
  for(let p of d.parts)if(p.text.trim()){let o=el('option','',p.number+' · '+clipped(p.text,40));o.value=p.number;select.append(o)}
  dialog('选择整段',[select],[btn('MessageSquarePlus','批注此段',()=>{let p=d.parts[select.value-1];closeDlg();if(p)editNote(rangeFor(+$('p'+p.number).dataset.start,p.end,p.number))},'primary')])
 }
 if(editable()){
  for(let k of ['comment','replace','lock','remove'])tools.append(btn(types[k][1],k==='comment'?'划词批注':k==='lock'?'锁定原文':types[k][0],()=>{capture();editNote(selection,k)},k==='comment'?'active':''))
  tools.append(gap(),btn('Rows3','选段',paragraphs,'border'))
 }else tools.append(icon('BookOpen'),el('b','','只读预览'))
 reading.append(paper);spread.append(rail,reading);st.append(spread)
 hint(mode==='article'?'选中文字后点击上方操作，或从「选段」批注整段。':'按顺序呈现正文与表格，段落编号包含表格中的段落。',d.parts.length+' 段')
}
function regions(parent,items,loc,enabled){
 for(let n of items){let [x,y,w,h]=n.box,a=el('div','box'+(tab.selected===n?' picked':''));Object.assign(a.style,{left:x+'%',top:y+'%',width:w+'%',height:h+'%'})
 let marker=el('span','num',tab.notes.indexOf(n)+1)
 marker.onpointerdown=e=>e.stopPropagation();marker.onclick=()=>locate(n);a.append(marker);parent.append(a)}
 if(!enabled||!editable())return
 parent.classList.add('drawing')
 let down,tmp
 const pt=e=>{let r=parent.getBoundingClientRect(),f=t=>Math.round(Math.max(0,Math.min(100,t))*10)/10;return [f(100*(e.clientX-r.left)/r.width),f(100*(e.clientY-r.top)/r.height)]}
 function move(e){
  let [a,b]=down,[x,y]=pt(e),box=[Math.min(a,x),Math.min(b,y),+Math.abs(a-x).toFixed(1),+Math.abs(b-y).toFixed(1)]
  ;['left','top','width','height'].forEach((k,i)=>tmp.style[k]=box[i]+'%');return box
 }
 parent.onpointerdown=e=>{if(e.button!==0)return;parent.setPointerCapture(e.pointerId);down=pt(e);tmp=el('div','box');parent.append(tmp);move(e)}
 parent.onpointermove=e=>{if(down)move(e)}
 parent.onpointercancel=()=>{tmp?.remove();down=null}
 parent.onpointerup=e=>{if(!down)return;let box=move(e);parent.onpointercancel()
 if(box[2]<1||box[3]<1)return toast('请按住鼠标拖出矩形。')
 let place=loc(box);editNote({...place,box,quote:place.quote||'左 '+box[0]+'% · 上 '+box[1]+'% · 宽 '+box[2]+'% · 高 '+box[3]+'%'},'region')}
}
function deck(d){
 const i=tab.page=Math.min(tab.page,d.pages.length-1),spread=el('div','spread'),rail=el('div','rail'),board=el('div','board'),box=el('div','slidebox'),tools=$('tools')
 const go=n=>{if(n<0||n>=d.pages.length)return;tab.page=n;tab.selected=null;body();side()}
 let back=btn('ChevronLeft','',()=>go(i-1),'','上一页'),next=btn('ChevronRight','',()=>go(i+1),'','下一页')
 back.disabled=!i;next.disabled=i===d.pages.length-1
 if(editable()){
  tools.append(btn('ScanLine','区域圈选',()=>toast('在幻灯片上按下并拖动即可圈选。'),'active'),btn('MessageSquarePlus','整页批注',()=>editNote({page:i+1,where:'第 '+(i+1)+' 页',quote:clipped(d.pages[i].text,160)||'整页'})))
 }
 tools.append(gap(),back,el('b','pgn',(i+1)+'  /  '+d.pages.length),next)
 rail.append(el('h4','','幻灯片  ·  '+d.pages.length))
 d.pages.forEach((p,j)=>{let b=btn('','',()=>go(j),'thumb'+(i===j?' active':''),'第 '+(j+1)+' 页'),l=el('small','',String(j+1).padStart(2,'0'))
 if(tab.notes.some(n=>n.page===j+1))l.append(el('i','dot'));b.append(slideNode(d,j),l);rail.append(b)})
 box.append(slideNode(d,i));regions(box,tab.view==='old'?tab.notes.filter(n=>n.page===i+1&&n.box):[],b=>{
 let hits=d.pages[i].list.filter(v=>v.lines?.length&&v.x<b[0]+b[2]&&v.x+v.w>b[0]&&v.y<b[1]+b[3]&&v.y+v.h>b[1])
 let text=hits.flatMap(v=>v.lines.map(l=>l.runs.map(r=>r.text).join(''))).join(' · ')
 return {page:i+1,where:'第 '+(i+1)+' 页',quote:clipped(text)||'',objects:hits.map(v=>v.label)}},true)
 board.append(box);spread.append(rail,board);$('stage').append(spread)
 rail.querySelector('.active')?.scrollIntoView({block:'nearest'});hint('拖动圈选区域。坐标以整页为基准，母版、图表与动画请对照原件。','第 '+(i+1)+' 页')
}
function safeSite(html){
 let t=document.createElement('template');t.innerHTML=html
 t.content.querySelectorAll('script,base,meta,link,iframe,frame,frameset,object,embed,portal,applet,template,foreignObject,animate,animateMotion,animateTransform,set,discard,audio,video,source,track').forEach(a=>a.remove())
 for(let e of t.content.querySelectorAll('*')){
  for(let a of [...e.attributes]){
   let k=a.name.toLowerCase()
   if(k.startsWith('on')||['is','href','xlink:href','action','formaction','autofocus','srcdoc','download','srcset','ping','background','target','contenteditable','poster','nonce'].includes(k)||(k==='src'&&!/^data:image\/(png|gif|webp|jpeg);base64,/i.test(a.value)))e.removeAttribute(a.name)
  }
  if(e.matches('input,textarea,select'))e.setAttribute('readonly','')
 }
 return '<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'unsafe-inline\'; img-src data:; font-src data:; form-action \'none\'; base-uri \'none\'; script-src \'none\'"><style>body{cursor:default}*{animation:none!important;transition:none!important}</style>'+t.innerHTML
}
function site(d){
 if(tab.live&&editable())return runPrototype(d)
 let tools=$('tools'),board=el('div','board webboard'),box=el('div','site'),bar=el('div','appbar',d.name),viewport=tab.phone?'手机':'桌面',surface=el('div','webview'),f=el('iframe')
 bar.prepend(el('i','','●●●'));box.style.width=tab.phone?'375px':'100%'
 f.setAttribute('sandbox','allow-same-origin');f.title='隔离的静态网页预览'
 if(editable())for(let [id,label,ic] of [['component','组件批注','MousePointer2'],['region','区域圈选','ScanLine'],['browse','滚动浏览','BookOpen']])tools.append(btn(ic,label,()=>{tab.tool=id;body()},tab.tool===id?'active':''))
 if(editable())tools.append(btn('PanelsTopLeft','交互预览',()=>askRun(d),'border'))
 tools.append(gap(),btn('Laptop','',()=>{tab.phone=false;tab.webY=0;body()},tab.phone?'':'active','桌面预览'),btn('Smartphone','',()=>{tab.phone=true;tab.webY=0;body()},tab.phone?'active':'','手机预览'))
 let annotations=tab.view==='old'?tab.notes.filter(n=>n.viewport===viewport&&n.box&&!n.interactive):[]
 function coords(){return {viewport,width:f.clientWidth,height:f.clientHeight,scrollY:f.contentWindow.scrollY,where:viewport+'网页'}}
 f.onload=()=>{
  let doc=f.contentDocument,win=f.contentWindow;if(!doc||!win)return
  const target=tab.selected?.viewport===viewport?tab.selected:null
  win.scrollTo(0,target?.scrollY??tab.webY??0)
  const hovered=doc.createElement('style');hovered.textContent='[data-br-hover]{outline:2px solid #007261!important;outline-offset:-2px!important;cursor:crosshair!important}';doc.head.append(hovered)
  let last
  function pick(e){return e.target.closest('button,a,h1,h2,h3,p,nav,input,select,textarea,svg,li')||e.target}
  function name(e){
   let path=[]
   for(let a=e;a&&a!==doc.body;a=a.parentElement){if(a.id){path.unshift('#'+CSS.escape(a.id));break}
    let k=a.localName,peers=[...a.parentElement.children].filter(b=>b.localName===k);path.unshift(k+(peers.length>1?':nth-of-type('+(peers.indexOf(a)+1)+')':''))}
   return path.join(' > ')||'body'
  }
  function draw(){
   surface.querySelectorAll('.saved').forEach(a=>a.remove())
   for(let n of annotations){
    let [x,y,w,h]=n.box,rect
    if(n.selector)try{rect=doc.querySelector(n.selector)?.getBoundingClientRect()}catch{}
    if(rect){x=rect.x/f.clientWidth*100;y=rect.y/f.clientHeight*100;w=rect.width/f.clientWidth*100;h=rect.height/f.clientHeight*100}
    else y+=((n.scrollY||0)-win.scrollY)/f.clientHeight*100
    let a=el('div','box saved');Object.assign(a.style,{left:x+'%',top:y+'%',width:w+'%',height:h+'%'});let pin=el('span','num',tab.notes.indexOf(n)+1);pin.onpointerdown=e=>e.stopPropagation();pin.onclick=()=>locate(n);a.append(pin);surface.append(a)
   }
  }
  win.addEventListener('scroll',()=>{tab.webY=win.scrollY;draw()});win.addEventListener('resize',draw);draw()
  doc.addEventListener('mouseover',e=>{if(!editable()||tab.tool!=='component')return;last?.removeAttribute('data-br-hover');last=pick(e);last.setAttribute('data-br-hover','')})
  doc.addEventListener('mouseout',()=>last?.removeAttribute('data-br-hover'))
  doc.addEventListener('click',e=>{e.preventDefault();if(!editable()||tab.tool!=='component')return
   let a=pick(e),r=a.getBoundingClientRect(),selector=name(a),box=[r.x/f.clientWidth,r.y/f.clientHeight,r.width/f.clientWidth,r.height/f.clientHeight].map(n=>+(n*100).toFixed(2))
   editNote({...coords(),selector,box,quote:selector+'  ·  '+clipped((a.textContent||a.getAttribute('alt')||a.localName).trim(),100)})
  },true)
 }
 f.srcdoc=safeSite(d.text);surface.append(f);box.append(bar,surface);board.append(box);$('stage').append(board)
 regions(surface,[],coords,tab.tool==='region')
 hint('静态沙箱禁用脚本和外部资源。点击组件或框选当前视口，滚动请切换浏览。',viewport)
}
function selectCell(ref,redraw=true){
 const [col,r]=address(ref);tab.addr=ref;tab.startRow=Math.floor((r-1)/100)*100;tab.startCol=Math.floor((col-1)/30)*30
 if(redraw){body();$('stage').querySelector('.selected')?.scrollIntoView({block:'nearest',inline:'nearest'})}
}
function sheet(d){
 let s=d.sheets[tab.sheet],grid=el('div','gridwrap'),fx=el('div','fx'),view=el('div','gridview'),t=el('table','grid'),bar=el('div','sheetbar'),tools=$('tools'),info=el('div','warnline'),stats=s.stats
 function meta(){let id=tab.addr,c=s.cells[id]||{},v=showCell(c),f=c.f?'='+c.f:''
 return {cell:id,sheet:s.name,where:s.name+' · '+id,quote:f?f+'  →  '+v:String(v||'空白单元格'),formula:f,issue:c.issue||'',original:[c.raw??null,c.f??'']}}
 function annotate(k='comment'){editNote(meta(),k)}
 function inspect(){
  let content=[el('p','',s.name+' · '+stats.n+' 个公式 · '+stats.errors.length+' 项需核对'),el('p','meta','支持基础四则运算、SUM、AVERAGE、COUNT、MIN、MAX，复杂引用请用 Excel 复核。')],list=el('div','options')
  for(let id of stats.errors.slice(0,120)){let c=s.cells[id];let b=btn('CircleAlert',id+'  '+c.issue,()=>{closeDlg();selectCell(id)},'comment');b.style.whiteSpace='normal';list.append(b)}
  if(stats.errors.length>120)content.push(el('p','','仅列出前 120 项，完整结果请导出报告。'))
  dialog('公式核查',[...content,list],[btn('FileDown','导出报告',()=>{closeDlg();exportsDlg()},'primary')])
 }
 if(editable())tools.append(btn('MessageSquarePlus','单元格批注',()=>annotate(),'active'),btn('LockKeyhole','锁定',()=>annotate('lock')))
 tools.append(btn('Sigma','公式核查 · '+stats.errors.length,inspect,stats.errors.length?'comment':'border'),gap(),btn('Search','定位',()=>{
  let input=el('input');input.type='text';input.value=tab.addr;input.setAttribute('aria-label','单元格地址')
  let err=el('p','danger');dialog('跳转到单元格',[input,err],[btn('','定位',()=>{try{let id=input.value.trim().toUpperCase(),[col,r]=address(id);if(r>Math.max(s.height,16)||col>Math.max(s.width,7))throw Error('不在已显示的数据范围内');closeDlg();selectCell(id)}catch(e){err.textContent=e.message}},'primary')],input)
 }))
 function pick(id,cell){
  tab.addr=id;t.querySelector('.selected')?.classList.remove('selected');cell?.classList.add('selected');let c=s.cells[id];fx.replaceChildren(el('b','',id),el('i','','ƒx'),el('span','',c?.f?'='+c.f:showCell(c)))
  info.className=c?.issue?'warnline':'warnline neutral';info.textContent=c?.issue?id+'   ·   '+c.issue:stats.errors.length?'提示 · 本表有 '+stats.errors.length+' 项需复核，点击「公式核查」定位。':'基础检查未发现异常。复杂公式请在 Excel 核实。'
 }
 let top=t.createTHead().insertRow();top.append(el('th'))
 let nc=Math.min(tab.startCol+30,Math.max(7,s.width)),nr=Math.min(tab.startRow+100,Math.max(16,s.height))
 for(let x=tab.startCol+1;x<=nc;x++)top.append(el('th','',letter(x)))
 let tb=t.createTBody()
 for(let y=tab.startRow+1;y<=nr;y++){
  let tr=tb.insertRow();tr.append(el('th','',y))
  for(let x=tab.startCol+1;x<=nc;x++){
   let id=letter(x)+y,c=s.cells[id],td=tr.insertCell();td.textContent=showCell(c);td.dataset.ref=id;td.title=id+' '+(c?.f?'='+c.f:td.textContent)
   if(!c?.f&&typeof c?.raw==='string')td.classList.add('name')
   if(y===1&&typeof c?.raw==='string')td.classList.add('heading')
   if(c?.issue)td.classList.add('warn')
   if((c?.result??c?.raw)<0)td.classList.add('negative')
   if(tab.view==='old'&&tab.notes.some(n=>n.sheet===s.name&&n.cell===id))td.classList.add('noted')
   td.onclick=()=>pick(id,td);td.ondblclick=()=>annotate()
  }
 }
 t.tabIndex=0;t.setAttribute('aria-label','工作表。方向键切换单元格，回车批注')
 t.onkeydown=e=>{
  if(e.key==='Enter')return annotate()
  let [x,y]=address(tab.addr),delta={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key];if(!delta)return;e.preventDefault()
  let id=letter(Math.max(1,Math.min(Math.max(7,s.width),x+delta[0])))+Math.max(1,Math.min(Math.max(s.height,16),y+delta[1]));let cell=t.querySelector('[data-ref="'+id+'"]')
  if(cell){pick(id,cell);cell.scrollIntoView({block:'nearest',inline:'nearest'})}else{selectCell(id);$('stage').querySelector('table').focus()}
 }
 for(let [i,sh] of d.sheets.entries())bar.append(btn('Sheet',sh.name,()=>{tab.sheet=i;selectCell('A1')},i===tab.sheet?'active':''))
 if(s.height>100||s.width>30){
  for(let [t,x,y] of [['上百行',1,tab.startRow-99],['下百行',1,nr+1],['左列',tab.startCol-29,1],['右列',nc+1,1]])if(y>0&&y<=s.height&&x>0&&x<=s.width)bar.append(btn('',t,()=>selectCell(letter(x)+y),'border'))
 }
 pick(tab.addr,t.querySelector('[data-ref="'+tab.addr+'"]'));view.append(t);grid.append(fx,info,view,bar);$('stage').append(grid)
 hint('双击单元格批注。公式为基础重算或缓存值，橙色标记需核查。',stats.n+' 个公式')
}
