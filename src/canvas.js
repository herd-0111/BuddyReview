// The preview follows source objects, not screenshot coordinates.
function buildAtlas7(s,r){
 const a=s.a?factsOf(s.a):{list:[],byID:new Map()},b=factsOf(s.b)
 const isPpt=r.kind==='pptx',isSheet=r.kind==='xlsx'
 const index=new Map(),key=(k,ref)=>k+'|'+(isPpt||isSheet?ref?.pos:ref?.uid)
 let rows=[]
 if(isPpt||isSheet){
  if(r.single)rows=(isPpt?s.b.pages:s.b.sheets).map((B,i)=>({b:i,a:-1,B,changes:[],warnings:[]}))
  else if(isPpt)rows=s.pairs
  else{
   const all=[...s.a.sheets,...s.b.sheets.filter(y=>!s.a.sheets.some(x=>x.name===y.name))]
   rows=all.map(z=>{const i=s.a.sheets.findIndex(x=>x.name===z.name),j=s.b.sheets.findIndex(y=>y.name===z.name);return {a:i,b:j,A:s.a.sheets[i],B:s.b.sheets[j]}})
  }
  rows=rows.map(q=>({q,title:isPpt?'第 '+((q.b>=0?q.b:q.a)+1)+' 页':(q.B||q.A).name,section:true}))
  rows.forEach(({q},i)=>{if(q.a>=0)index.set('A|'+q.a,i);if(q.b>=0)index.set('B|'+q.b,i)})
 }else{
  const match=alignRecords(a,b,r.kind),inverse=new Map()
  for(const [x,y] of match.forward)inverse.set(y,x)
  let queued=[],before=new Map
  for(const x of a.list){
   const y=match.forward.get(x)
   if(!y)queued.push(x)
   else if(queued.length){before.set(y,queued);queued=[]}
  }
  for(const y of b.list){if(before.has(y))for(const x of before.get(y))rows.push({x});rows.push({x:inverse.get(y),y})}
  for(const x of queued)rows.push({x})
  rows.forEach((p,i)=>{
   if(p.x)index.set('A|'+p.x.uid,i)
   if(p.y)index.set('B|'+p.y.uid,i)
   const rec=p.y||p.x
   p.title=rec.text.replace(/^#+\s*/,'')
   p.section=rec.heading||/^[一二三四五六七八九十]+[、.]/.test(p.title)
  })
 }
 if(!rows.length)rows.push({section:true,title:'文件内容'})
 const link=(ref,k)=>ref?index.get(key(k,ref)):undefined
 const positions=new Map()
 for(const t of r.items){
  let i=link(t.to,'B')??link(t.from,'A')
  if(i==null)i=rows.findIndex(p=>(t.to&&p.y?.pos===t.to.pos)||(t.from&&p.x?.pos===t.from.pos))
  if(i<0)i=0
  positions.set(t,i);(rows[i].items??=[]).push(t)
 }
 const sections=rows.map((v,i)=>v.section?i:-1).filter(i=>i>=0)
 if(!sections.length||sections[0]!==0)sections.unshift(0)
 if(!isPpt&&!isSheet&&sections.length<2&&rows.length>1){
  const jump=rows.length>30?Math.ceil(rows.length/24):1
  for(let i=jump;i<rows.length;i+=jump)sections.push(i)
 }
 for(let j=0;j<sections.length;j++){
  let i=sections[j],line=rows[i]
  line.children=[]
  for(let k=i;k<(sections[j+1]??rows.length);k++){rows[k].parent=i;line.children.push(...(rows[k].items||[]))}
 }
 return {a,b,rows,positions,sections,isPpt,isSheet}
}
function renderRail7(w){
 const {atlas:z,rail,idx,r}=w,nav=mk7('outline7'),name=z.isPpt?'幻灯片':z.isSheet?'工作表':'文档目录'
 const old=rail.querySelector('.outline7')?.scrollTop||0
 rail.replaceChildren(mk7('sideTitle7',icon(z.isPpt?'Presentation':z.isSheet?'Sheet':'Rows3',17),el('strong','',name),small7(String(z.sections.length)),gap(),btn('ChevronsLeft','',()=>w.toggle('L'),'','收起左栏')),nav)
 if(z.isPpt&&!r.single)nav.before(node5('label','line onlyChanged7',box7('仅看有变化的页面',!!w.changed,v=>{w.changed=v;renderRail7(w)}),'仅看有变化的页面'))
 const now=z.rows[idx]?.parent
 let current
 for(const i of z.sections){
  const p=z.rows[i],count=p.children.length
  if(w.changed&&z.isPpt&&!p.q.changed&&!p.children.some(t=>!t.checkOnly&&t.tone!=='green'))continue
  const b=btn('','',()=>w.locate(i),'chapter7'+(i===now?' now':''),'定位到 '+p.title)
  b.setAttribute('aria-current',String(i===now))
  if(z.isPpt){
   const q=p.q
   b.classList.add('thumbnail7')
   const title=q.a>=0&&q.b>=0&&q.a!==q.b?'原 '+(q.a+1)+' → 改 '+(q.b+1):p.title
   b.append(pageFace(w.preview,q,q.B?'B':'A',true),row(el('b','',title),gap(),small7(q.a===-1&&!r.single?'新增':q.b===-1?'删除':count?count+' 项':q.changed?'有变化':r.single?'无提示':'无变化')))
   const labels=row()
   if(q.moved)labels.append(flag7('ArrowLeftRight','调序','info'))
   if(p.children.some(x=>x.keyNum))labels.append(flag7('Sigma','数字','bad'))
   if(p.children.some(x=>x.cat==='图片'))labels.append(flag7('SquareDashedMousePointer','图片','info'))
   if(p.children.some(x=>x.state==='待处理'||x.state==='需恢复'))labels.append(flag7('CircleAlert','待核','warn'))
   if(labels.childNodes.length)b.append(labels)
  }else{
   const t=z.isSheet||p.section?p.title:(p.y||p.x)?.where||p.title
   b.append(icon(z.isSheet?'Sheet':i===0?'FileText':'TextQuote',16),label7(t,'grow'))
   if(count)b.append(el('small','count7',count))
  }
  if(i===now)current=b
  nav.append(b)
 }
 if(!nav.children.length)nav.append(el('p','nodata','当前没有匹配的页面。'))
 nav.scrollTop=old
 if(current){
  const box=current.getBoundingClientRect(),rect=nav.getBoundingClientRect()
  if(box.top<rect.top||box.bottom>rect.bottom)nav.scrollTop+=box.top-rect.top-12
 }
 if(!r.single)rail.append(mk7('railFoot7',btn('LockKeyhole','智能保护'+(r.guards.length?' · '+r.guards.length:''),w.protect,'border'),btn('History','版本时间线',()=>w.switchPanel('history'))))
}
function fileLabel7(w,k){
 const isA=k==='A',d=isA?w.s.a:w.s.b
 return mk7('fileLabel7',flag7('FileText',w.r.single?'检查文件':isA?'原稿':'改稿',w.r.single?'info':isA?'muted':'ok'),label7(d.name,'grow'))
}
function paintText7(w,slot){
 const {atlas:z,idx,r,selected:t,zoom,marked,side}=w,keys=r.single?['B']:w.view==='side'?['A','B']:[side]
 const labels=mk7('spreadNames7',...keys.map(k=>fileLabel7(w,k))),sheet=mk7('paper7')
 sheet.style.setProperty('--pages',keys.length);labels.style.setProperty('--pages',keys.length)
 sheet.style.setProperty('--size',zoom)
 const first=Math.max(0,idx-85),last=Math.min(z.rows.length,first+180)
 const addMore=(where,target)=>btn('Rows3',where,()=>w.locate(target),'more7')
 if(first)sheet.append(addMore('载入前面的内容',first-1))
 let target
 for(let i=first;i<last;i++){
  const p=z.rows[i]
  const pair=mk7('pair7'+(p.section?' heading7':'')+(i===idx?' focus7':''))
  if(i===idx)target=pair
  const X=p.x?.text||'',Y=p.y?.text||''
  for(const k of keys){
   const from=k==='A',rec=from?p.x:p.y,val=rec?.text||''
   const line=mk7('textLine7 '+(from?'source7':'edited7'))
   if(!rec){
    line.classList.add('absent7');line.append(small7(from?'此处为新增内容':'此处内容未匹配'))
   }else{
    const num=rec.para||rec.idx+1,txt=el('div','flow7')
    line.append(el('span','lineno7',String(num).padStart(2,'0')),txt)
    const fact=i===idx&&t?t:p.items?.find(v=>v.keyNum||v.type==='等值表达')
    const token=fact&&(from?fact.before:fact.after)
    const put=(s,change)=>{if(!s)return;const value=s.replace(/^#+\s*/,'')
     if(change&&marked)txt.append(el(from?'del':'ins','',value));else txt.append(value)}
    if(token&&val.includes(token)&&marked){
     const start=val.indexOf(token);put(val.slice(0,start),false);put(token,true);put(val.slice(start+token.length),false)
    }else if(!r.single&&marked&&X!==Y){
     if(!X||!Y)put(val,true)
     else compare(Array.from(X),Array.from(Y),(mode,s)=>{if(!mode||mode===(from?'del':'ins'))put(s,!!mode)})
    }else put(val,false)
    if(r.single&&i===idx&&marked)txt.classList.add('singleMark7')
    if(p.items?.length){line.classList.add('hot7');line.title='查看此处的检查结果';line.onclick=()=>{if(!window.getSelection()?.toString())w.openItem(p.items[0])}}
   }
   pair.append(line)
  }
  sheet.append(pair)
 }
 if(last<z.rows.length)sheet.append(addMore('载入后面的内容',last))
 const view=mk7('scrollText7',sheet)
 slot.append(labels,view)
 if(target){
  const top=target.getBoundingClientRect().top-view.getBoundingClientRect().top
  if(top+target.offsetHeight>view.clientHeight-26||top>view.clientHeight*.67)view.scrollTop=top-view.clientHeight*.34
 }
}
function paintExcel7(w,slot){
 const {r,idx,atlas:z,selected:t,zoom,marked}=w,q=z.rows[idx].q
 const keys=r.single?['B']:w.view==='side'?['A','B']:[w.side]
 const grid=mk7('sheets7')
 for(const k of keys){
  const sheet=q[k],at=(k==='A'?t?.from:t?.to)?.cell||t?.to?.cell||t?.from?.cell||w.addr||'A1'
  const section=mk7('sheet7',fileLabel7(w,k))
  grid.append(section)
  if(!sheet){section.append(el('p','nodata','此版本中没有对应工作表。'));continue}
  const [x,y]=address(at),cell=sheet.cells[at],first=Math.max(1,y-90),last=Math.min(sheet.height,first+175)
  const left=Math.max(1,x-14),right=Math.min(sheet.width,left+27)
  const table=el('table','table7'),head=table.createTHead().insertRow(),body=table.createTBody()
  table.style.fontSize=13*zoom+'px'
  head.append(el('th','',''))
  for(let c=left;c<=right;c++)head.append(el('th',c===x?'coordinate7':'',letter(c)))
  let focus
  const lookup=new Map()
  for(const t of z.rows[idx].items||[]){let loc=k==='A'?t.from:t.to;if(loc?.cell&&!lookup.has(loc.cell))lookup.set(loc.cell,t)}
  for(const y0 of first>1?[1,...Array.from({length:Math.max(0,last-first+1)},(_,i)=>first+i)]:Array.from({length:last},(_,i)=>i+1)){
   const tr=body.insertRow();tr.append(el('th',y0===y?'coordinate7':'',y0))
   for(let c=left;c<=right;c++){
    const id=letter(c)+y0,v=sheet.cells[id],td=tr.insertCell(),link=lookup.get(id)
    td.textContent=showCell(v)
    if(typeof v?.raw==='number'||v?.f)td.classList.add('num7')
    if(v?.f)td.title='='+v.f
    if(link){td.onclick=()=>w.openItem(link);td.classList.add('hot7');if(marked)td.classList.add('changedCell7')}
    if(id===at){focus=td;td.classList.add('focusCell7')}
   }
  }
  const scroll=mk7('sheetScroll7',table)
  section.append(mk7('fx7',el('b','',at),icon('Sigma',16),el('code','',cell?.f?'='+cell.f:showCell(cell)||'空白单元格')),scroll)
  if(first>1||last<sheet.height||left>1||right<sheet.width){
   const jump=btn('Search','跳转单元格',()=>{const input=el('input');input.type='text';input.placeholder='例如 E12';input.setAttribute('aria-label','单元格地址')
    const err=el('p','danger')
    dialog('定位单元格',[input,err],[btn('','取消',closeDlg,'border'),btn('','跳转',()=>{try{const id=input.value.trim().toUpperCase(),[cx,cy]=address(id);if(cx>sheet.width||cy>sheet.height)throw Error();closeDlg();if(lookup.has(id))w.openItem(lookup.get(id));else{w.selected=null;w.addr=id;w.draw()}}catch{err.textContent='请输入当前工作表范围内的地址'}} ,'primary')],input)
   })
   section.append(row(small7('分段预览 · '+letter(left)+first+' 至 '+letter(right)+last),gap(),jump))
  }
  section.afterFocus=()=>{
   if(!focus)return
   const v=scroll.getBoundingClientRect(),q=focus.getBoundingClientRect()
   if(q.bottom>v.bottom||q.top<v.top+30)scroll.scrollTop+=q.top-v.top-v.height*.55
   if(q.right>v.right||q.left<v.left+30)scroll.scrollLeft+=q.left-v.left-v.width*.56
  }
 }
 slot.append(grid)
 for(const e of grid.children)e.afterFocus?.()
}
function paintSlides7(w,slot){
 const {r,selected:t,idx,atlas:z}=w,q=z.rows[idx].q
 const keys=r.single?['B']:w.view==='flip'?[w.side]:['A','B']
 const render=k=>{
  const f=w.anchor?.side===k?w.anchor:k==='A'?t?.from:t?.to
  const face=pageFace({...w.preview,marked:w.marked,focus:w.marked&&f?.box?{side:k,box:f.box}:null},q,k)
  face.classList.add(k==='A'?'slideBefore7':'slideAfter7')
  return face
 }
 const root=mk7('slideStrip7'),view=mk7('slideView7',root)
 root.style.width=w.zoom*100+'%'
 if(w.view==='slider'&&!r.single){
  const input=el('input');input.type='range';input.min=0;input.max=100;input.value=w.split;input.setAttribute('aria-label','拖动对比两份幻灯片')
  const cut=mk7('curtain',render('A'),render('B'),el('i','seam'),input)
  cut.style.aspectRatio=(q.A?w.s.a:w.s.b).ratio
  input.oninput=()=>cut.style.setProperty('--cut',(w.split=Number(input.value))+'%');input.oninput()
  root.append(mk7('frame7',row(flag7('FileText','左侧原稿'),gap(),small7('左右拖动分隔线'),gap(),flag7('FileText','右侧改稿','ok')),cut))
 }else for(const key of keys)root.append(mk7('frame7',fileLabel7(w,key),render(key)))
 slot.append(view)
 if(w.zoom>1){const a=view.querySelector('.slideAfter7 .selected5')||view.querySelector('.selected5'),b=view.getBoundingClientRect(),f=a?.getBoundingClientRect()
  view.scrollLeft=f?f.left+f.width/2-b.left-b.width/2:(view.scrollWidth-view.clientWidth)/2;view.scrollTop=f?f.top+f.height/2-b.top-b.height/2:(view.scrollHeight-view.clientHeight)/2}
 const engine=mk7('engine7',icon('Info',15),el('strong','',w.preview.engine||'内容预览'),label7(w.preview.note||'按文件结构预览，版式需核实。','grow'))
 if(!r.single){
  if(w.s.engine==='内容预览'&&location.protocol!=='file:'&&!network)engine.append(btn('RefreshCcw','重试',()=>getRenders(w.s,true)))
  engine.append(btn('Link2','调整配对',()=>mapDlg(w.s,q),'border'))
 }
 slot.append(engine)
}
function renderPages7(w){
 w.preview=w.r.single?{a:null,b:w.s.b,engine:'内容预览',marked:false}:w.s
 const {idx,atlas:z,center,r}=w
 renderRail7(w)
 const bar=mk7('toolbar7'),body=mk7('canvas7'),loc=z.rows[idx]
 const part=w.side==='A'?'原稿':'改稿'
 if(!r.single){
  const tabs=mk7('segments7')
  for(const [id,title] of [['side','并排'],['flip','切换'],...(z.isPpt?[['slider','滑块']]:[])]){
   const b=btn('',title,()=>{if(id==='flip'&&w.view==='flip')w.side=w.side==='A'?'B':'A';w.view=id;w.renderDocs()},w.view===id?'on7':'')
   b.setAttribute('aria-pressed',w.view===id);tabs.append(b)
  }
  bar.append(tabs)
  if(w.view==='flip')bar.append(btn('ArrowLeftRight',part,()=>{w.side=w.side==='A'?'B':'A';w.renderDocs()},'border','切换原稿与改稿'))
 }
 const mark=btn('Highlighter','差异高亮',()=>{w.marked=!w.marked;w.renderDocs()},w.marked?'active':'')
 mark.setAttribute('aria-pressed',w.marked)
 const minus=btn('Minus','',()=>w.scale(-.15),'','缩小'),plus=btn('Plus','',()=>w.scale(.15),'','放大')
 minus.disabled=w.zoom<=.7;plus.disabled=w.zoom>=2.5
 bar.append(mark,gap(),mk7('zoom7',minus,btn('',Math.round(w.zoom*100)+'%',()=>w.scale(0),'','重置缩放'),plus),btn(w.full?'Exit7':'Maximize2','',w.fullscreen,'',w.full?'退出全屏预览':'全屏预览'))
 if(w.full)bar.prepend(btn('ArrowLeft','返回检查',w.fullscreen,'border'))
 center.replaceChildren(bar,body)
 if(!w.full)center.append(w.inspect())
 if(z.isPpt)paintSlides7(w,body)
 else if(z.isSheet)paintExcel7(w,body)
 else paintText7(w,body)
}
