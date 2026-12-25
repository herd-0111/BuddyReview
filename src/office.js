// OOXML preview. No Office installation or macro execution.
const all=(e,k)=>e?Array.from(e.getElementsByTagNameNS('*',k)):[],one=(e,k)=>e?.getElementsByTagNameNS('*',k)[0],child=(e,k)=>Array.from(e?.children||[]).find(a=>a.localName===k),attr=(e,k)=>e?.getAttribute(k)??e?.getAttribute('w:'+k)??e?.getAttribute('r:'+k)??'',value=(e,k='val')=>attr(e,k),txt=(e,k='t')=>all(e,k).map(t=>t.textContent).join('')
function pathFor(root,rel){let a=rel.startsWith('/')?[]:root.split('/').slice(0,-1);for(let p of rel.split('/'))if(p==='..')a.pop();else if(p&&p!=='.')a.push(p);return a.join('/')}
async function unpack(data){
 if(new Uint8Array(data)[0]!==80||new Uint8Array(data)[1]!==75)throw Error('文件可能已加密或格式不正确，请解密并另存为对应的 Office 文件。')
 let z=await JSZip.loadAsync(data).catch(()=>{throw Error('Office 压缩包损坏或受密码保护，请先解密并重新另存。')}),files=Object.values(z.files)
 if(files.length>5000||files.reduce((a,b)=>a+(b._data?.uncompressedSize||0),0)>100*1024*1024)throw Error('解压后超过 100 MB 或文件过多，请先拆分。')
 async function xml(p){if(!z.file(p))return null
 let str=await z.file(p).async('string')
 if(/<!DOCTYPE|<!ENTITY/i.test(str))throw Error('不支持含外部声明的文档')
 let d=new DOMParser().parseFromString(str,'application/xml')
 if(one(d,'parsererror'))throw Error('无法解析 '+p)
 return d}
 async function rels(p){let a=p.split('/'),f=a.pop();return Object.fromEntries(all(await xml([...a,'_rels',f+'.rels'].join('/')),'Relationship').filter(t=>attr(t,'TargetMode')!=='External').map(t=>[attr(t,'Id'),pathFor(p,attr(t,'Target'))]))}
 const cache={}
 async function picture(p){if(!p||!z.file(p)||!/\.(jpe?g|png|gif|webp)$/i.test(p))return ''
 return cache[p]??='data:image/'+p.split('.').pop().replace(/^jpg$/i,'jpeg')+';base64,'+await z.file(p).async('base64')}
 return {z,xml,rels,picture}
}
function setParts(d,list){
 d.parts=list;let i=0
 for(let p of list){p.start=i;p.end=i+p.text.length;i=p.end+1}
 d.text=list.map(x=>x.text).join('\n')
 if(!d.text.trim()&&!list.some(p=>p.image))throw Error('未读取到可评审的正文。')
 return d
}
async function word(d,u){
 let path='word/document.xml',x=await u.xml(path),r=await u.rels(path),parts=[],layout=[],counter=0
 if(!one(x,'body'))throw Error('缺少 Word 正文，文件可能损坏或扩展名有误。')
 d.tables=[];d.images=[];d.notes=[]
 for(const part of ['footnotes','endnotes','comments']){
  const extra=await u.xml('word/'+part+'.xml')
  for(const n of all(extra,part.slice(0,-1)))if(txt(n).trim())d.notes.push({where:({footnotes:'脚注',endnotes:'尾注',comments:'批注'})[part]+' '+attr(n,'id'),text:txt(n)})
 }
 async function paragraph(p,inCell=false){
  let style=value(one(p,'pStyle')),s=all(p,'t').map(t=>t.textContent).join(''),img=await u.picture(r[attr(one(p,'blip'),'embed')])
  let type=/^(Title|标题|Heading0)$/i.test(style)?'title':/heading|标题|^[1-6]$/i.test(style)?'head':''
  let q={type,text:s,image:img,number:++counter,cell:inCell}
  for(const b of all(p,'blip')){
   const h=await bytesKey(u,r[attr(b,'embed')])
   if(h)d.images.push({hash:h,where:'第 '+counter+' 段',pos:counter-1})
  }
  parts.push(q);return q
 }
 for(let block of one(x,'body')?.children||[]){
  if(block.localName==='p')layout.push(await paragraph(block))
  if(block.localName==='tbl'){let rows=[]
   for(let tr of block.children)if(tr.localName==='tr'){let row=[]
    for(let tc of tr.children)if(tc.localName==='tc'){let cell=[]
     for(let p of all(tc,'p'))cell.push(await paragraph(p,true));row.push(cell)}
    rows.push(row)}
   d.tables.push(rows)
   rows.forEach((row,i)=>row.forEach((cell,j)=>cell.forEach(p=>{p.at='表 '+d.tables.length+' · '+(i+1)+' 行 '+(j+1)+' 列'})))
   layout.push({rows})}
 }
 d.layout=layout;return setParts(d,parts)
}
async function slides(d,u){
 let main='ppt/presentation.xml',p=await u.xml(main),r=await u.rels(main),size=one(p,'sldSz'),W=+attr(size,'cx')||12192000,H=+attr(size,'cy')||6858000
 d.ratio=W/H;d.canvas=[W,H];d.pages=[];d.total=0;d.themes=new Map()
 let paths=all(p,'sldId').map(e=>r[attr(e,'r:id')]).filter(Boolean)
 if(!paths.length)paths=Object.keys(u.z.files).filter(s=>/^ppt\/slides\/slide\d+\.xml$/.test(s)).sort((a,b)=>a.localeCompare(b,'en',{numeric:true}))
 if(!paths.length||paths.length>180)throw Error('请使用包含 1–180 页的 PPTX。')
 let theme=one(await u.xml('ppt/theme/theme1.xml'),'clrScheme'),pal={tx1:'162630',bg1:'FFFFFF',tx2:'344D65',bg2:'E6EBEF'}
 for(let c of theme?.children||[])pal[c.localName]=attr(c.firstElementChild,'lastClr')||value(c.firstElementChild)
 function color(fill,def='transparent'){
  let v=value(child(fill,'srgbClr'))||pal[value(child(fill,'schemeClr'))];return /^[a-f0-9]{6}$/i.test(v)?'#'+v:def}
 const slideIds=all(p,"sldId").map(node=>attr(node,"id"))
 for(const path of paths){
  let x=await u.xml(path),rr=await u.rels(path),list=[],strings=[],layout=Object.values(rr).find(s=>s.includes('/slideLayouts/')),ph=all(layout&&await u.xml(layout),'sp')
  if(!one(x,'spTree'))throw Error('无法读取幻灯片 '+(d.pages.length+1)+' 的页面结构。')
  const page=await inspectPage(d,u,x,path,rr,layout,slideIds[d.pages.length]);page.list=list
  let notes=Object.values(rr).find(t=>t.includes('/notesSlides/'))
  page.speaker=notes?all(await u.xml(notes),'sp').filter(t=>!['sldImg','sldNum','hdr','ftr','dt'].includes(attr(one(t,'ph'),'type'))).map(t=>txt(t)).filter(Boolean).join('\n'):''
  async function render(root,X=0,Y=0,sx=1,sy=1){
   for(let item of root?.children||[]){
    let k=item.localName;if(!['pic','sp','graphicFrame','cxnSp','grpSp'].includes(k))continue
    let pr=child(item,'spPr')||child(item,'grpSpPr'),tag=one(item,'ph'),pos=child(pr,'xfrm')||child(item,'xfrm')
    if(!pos&&tag)pos=one(ph.find(t=>attr(one(t,'ph'),'idx')===attr(tag,'idx')),'xfrm')
    let off=child(pos,'off'),dim=child(pos,'ext'),left=X+sx*+attr(off,'x'),top=Y+sy*+attr(off,'y'),w=sx*+attr(dim,'cx'),h=sy*+attr(dim,'cy')
    if(k==='grpSp'){let co=child(pos,'chOff'),ce=child(pos,'chExt'),ax=w/+attr(ce,'cx')||1,ay=h/+attr(ce,'cy')||1;await render(item,left-ax*+attr(co,'x'),top-ay*+attr(co,'y'),ax,ay);continue}
    let isTitle=/title/i.test(attr(tag,'type'))
    if(!pos){left=W*.06;w=W*.88;top=H*(isTitle?.06:.25);h=H*(isTitle?.16:.63)}
    let v={x:left/W*100,y:top/H*100,w:w/W*100,h:h/H*100,fill:color(child(pr,'solidFill')),rot:+attr(pos,'rot')/60000,geom:attr(one(pr,'prstGeom'),'prst'),stroke:color(child(child(pr,'ln'),'solidFill')),label:attr(one(item,'cNvPr'),'name')}
    await inspectShape(v,k,item,pr,pos,page,rr,u,d)
    if(k==='pic')v.src=await u.picture(rr[attr(one(item,'blip'),'embed')])
    const table=one(item,'tbl')
    if(table){v.table=all(table,'tr').map(row=>all(row,'tc').map(c=>txt(c)));strings.push(v.table.map(a=>a.join(' | ')).join('\n'))}
    else if(one(item,'chart')){let chart=await u.xml(rr[attr(one(item,'chart'),'id')]);await inspectChart(v,chart,rr[attr(one(item,'chart'),'id')],u);v.chart=all(chart,'ser').map(s=>all(one(s,'val'),'v').map(t=>Number(t.textContent))).filter(a=>a.length);strings.push('图表 '+JSON.stringify(v.chart))}
    else{
     let a=one(item,'bodyPr');v.center=attr(a,'anchor')==='ctr';v.lines=[]
     for(let para of all(item,'p')){
      let pp=child(para,'pPr'),def=one(pp,'defRPr'),al=attr(pp,'algn'),runs=[]
      for(let t of all(para,'t')){
       let rp=child(t.parentElement,'rPr'),sz=attr(rp,'sz')||attr(def,'sz')||(isTitle?3000:1600)
       runs.push({text:t.textContent,sz:sz*12700/W,bold:(attr(rp,'b')||attr(def,'b'))==='1',color:color(child(rp,'solidFill')||child(def,'solidFill'),'#182c35')})
      }
      if(runs.length){strings.push(runs.map(a=>a.text).join(''));v.lines.push({runs,align:al==='ctr'?'center':al==='r'?'right':'left'})}
     }
    }
    v.text=v.table?v.table.map(r=>r.join(' | ')).join('\n'):v.lines?.map(l=>l.runs.map(r=>r.text).join('')).join('\n')||''
    if(v.kind==='text'&&!v.text.trim())v.kind='shape'
    list.push(v)
   }
  }
  await render(one(x,'spTree'));page.bg=color(one(one(x,'bg'),'solidFill'),'#fff');page.text=strings.join('\n');finishPage(page);d.pages.push(page)
  if(d.pages.length%5===0||d.pages.length===paths.length)await d.tick?.('解析幻灯片',d.pages.length,paths.length)
 }
 delete d.themes;d.text=d.pages.map((p,i)=>'第 '+(i+1)+' 页\n'+p.text).join('\n');return d
}
function slideNode(d,i){
 let s=d.pages[i],box=el('div','slide');box.style.aspectRatio=d.ratio;box.style.background=s.bg
 for(let v of s.list){
  let a=el('div');Object.assign(a.style,{left:v.x+'%',top:v.y+'%',width:Math.max(.065,v.w)+'%',height:Math.max(.065,v.h)+'%',transform:'rotate('+v.rot+'deg)',background:v.fill,borderRadius:v.geom==='ellipse'?'50%':v.geom==='roundRect'?'1cqw':'0',outline:v.stroke==='transparent'?'':'1px solid '+v.stroke})
  if(v.src){let img=el('img');img.src=v.src;img.alt=v.label;img.style.cssText='width:100%;height:100%';a.append(img)}
  else if(v.table){let t=el('table');for(let row of v.table){let tr=t.insertRow();for(let c of row)tr.insertCell().textContent=c}a.append(t)}
  else if(v.chart){let data=v.chart.flat().filter(Number.isFinite),max=Math.max(1,...data.slice(0,200));a.style.cssText+=';display:flex;gap:1%;align-items:end;border-bottom:1px solid #999';for(let n of data.slice(0,100)){let bar=el('div','',n);bar.style.cssText='background:#76cfbe;flex:1;font-size:1.1cqw;height:'+Math.max(n/max*94,3)+'%';a.append(bar)}}
  else if(v.lines?.length){
   a.style.cssText+=';display:flex;flex-direction:column;justify-content:'+(v.center?'center':'start')+';overflow:visible;font-size:0'
   for(let line of v.lines){let p=el('div');p.style.textAlign=line.align;for(let r of line.runs){let span=el('span','',r.text);span.style.cssText='font-size:'+r.sz+'cqw;font-weight:'+(r.bold?700:400)+';color:'+r.color;p.append(span)}a.append(p)}
  }
  box.append(a)
 }
 return box
}
const letter=n=>n>0?letter(Math.floor((n-1)/26))+String.fromCharCode(65+(n-1)%26):'',num=s=>[...s].reduce((n,k)=>n*26+k.charCodeAt(0)-64,0)
function address(s){let m=/^([A-Z]{1,3})([1-9]\d*)$/.exec(s);if(!m)throw Error('单元格引用无效');return [num(m[1]),+m[2]]}
function compute(sheet){
 let cells=sheet.cells,active=new Set,stats={errors:[],unknown:0,n:0},limit=200000
 function calc(ref){
  const c=cells[ref];if(!c)return 0
  if(c.err)throw Error(c.err)
  if(!c.f)return typeof c.raw==='number'?c.raw:0
  if(c.done)return c.result
  if(active.has(ref))throw Error('循环引用')
  if(active.size>100)throw Error('引用过深')
  active.add(ref)
  try{
   const f=c.f.replace(/\$/g,'').toUpperCase()
   if(/#REF!|#DIV\/0!|#N\/A|#VALUE!/.test(f))throw Error('引用或数值错误')
   const ts=f.match(/[A-Z]+\d*|\d+(?:\.\d+)?|[^\s]/g)||[];let i=0
   function expect(t){if(ts[i++]!==t)throw Error('需在 Excel 核查')}
   function primary(){
    if(--limit<0)throw Error('计算量超限')
    const t=ts[i++];if(t==='-')return -primary();if(t==='+')return primary()
    if(t==='('){let n=expr();expect(')');return n}
    if(/^\d/.test(t))return Number(t)
    if(/^[A-Z]{1,3}\d+$/.test(t))return calc(t)
    if(['SUM','AVERAGE','MIN','MAX','COUNT'].includes(t)){
     expect('(');let ns=[]
     do{
      if(ts[i+1]===':'){
       let [x,y]=address(ts[i++]);i++;let [a,b]=address(ts[i++])
       if(x>a||y>b||(a-x+1)*(b-y+1)>20000)throw Error('范围需人工核查')
       for(let row=y;row<=b;row++)for(let col=x;col<=a;col++){
        if(--limit<0)throw Error('计算量超限')
        let id=letter(col)+row;if(cells[id]&&(cells[id].f||cells[id].err||typeof cells[id].raw==='number'))ns.push(calc(id))
       }
      }else ns.push(expr())
     }while(ts[i]===','&&i++)
     expect(')');let sum=ns.reduce((a,b)=>a+b,0)
     return t==='COUNT'?ns.length:t==='SUM'?sum:t==='AVERAGE'?sum/ns.length:ns.length?(t==='MAX'?Math.max(...ns):Math.min(...ns)):0
    }
    throw Error('需在 Excel 核查')
   }
   function term(){let n=primary();while(['*','/'].includes(ts[i])){let op=ts[i++],b=primary();if(op==='/'&&b===0)throw Error('除数为零');n=op==='*'?n*b:n/b}return n}
   function expr(){let n=term();while(['+','-'].includes(ts[i])){let op=ts[i++],b=term();n+=op==='+'?b:-b}return n}
   let v=expr();if(i!==ts.length||!isFinite(v))throw Error('需在 Excel 核查')
   c.done=true;return c.result=v
  }finally{active.delete(ref)}
 }
 for(let [id,c] of Object.entries(cells)){
  if(c.f){
   stats.n++
   try{const v=calc(id)
    if(typeof c.raw==='number'&&Math.abs(v-c.raw)>1e-7*Math.max(1,Math.abs(c.raw)))c.issue='缓存值与重算结果不一致'
    let m=/^SUM\(([A-Z]+)(\d+):\1(\d+)\)$/i.exec(c.f.replace(/\$/g,'')),[x,y]=address(id)
    if(m&&num(m[1].toUpperCase())===x&&+m[3]<y-1&&cells[letter(x)+(y-1)]&&y-parseInt(m[3])<100)c.issue='可能漏算 '+letter(x)+(+m[3]+1)+(y-1>+m[3]+1?' 至 '+letter(x)+(y-1):'')+'，请确认合计范围'
   }catch(e){c.issue=e.message;if(/人工|Excel|超限|过深/.test(c.issue))stats.unknown++}
  }
  if(c.err)c.issue=c.err
  if(c.issue)stats.errors.push(id)
 }
 sheet.stats=stats
}
async function excel(d,u){
 let book='xl/workbook.xml',refs=await u.rels(book),wb=await u.xml(book),shared=all(await u.xml('xl/sharedStrings.xml'),'si').map(c=>txt(c)),styles=await u.xml('xl/styles.xml'),formats=all(one(styles,'cellXfs'),'xf').map(v=>+attr(v,'numFmtId'))
 d.sheets=[];let total=0
 const custom=Object.fromEntries(all(one(styles,'numFmts'),'numFmt').map(n=>[attr(n,'numFmtId'),attr(n,'formatCode')]))
 const epoch1904=['1','true'].includes(attr(one(wb,'workbookPr'),'date1904'))
 for(let sh of all(wb,'sheet')){
  let path=refs[attr(sh,'id')];if(!path?.includes('worksheets/'))continue
  let x=await u.xml(path),s={name:attr(sh,'name'),cells:{},width:1,height:1,notes:[],images:[]}
  if(!one(x,'sheetData'))throw Error('无法读取工作表 '+s.name)
  const rel=await u.rels(path)
  for(const file of Object.values(rel)){
   if(file.includes('comments'))for(const c of all(await u.xml(file),'comment'))s.notes.push({where:s.name+' · '+attr(c,'ref')+' 备注',text:txt(c)})
   if(file.includes('/drawings/')&&file.endsWith('.xml')){
    const drawing=await u.xml(file),r=await u.rels(file)
    for(const b of all(drawing,'blip')){
     const hash=await bytesKey(u,r[attr(b,'embed')]);if(hash)s.images.push({hash,where:s.name+' · 图片 '+(s.images.length+1),pos:d.sheets.length})
    }
   }
  }
  for(let c of all(x,'c')){
   let id=attr(c,'r'),t=attr(c,'t'),v=one(c,'v')?.textContent??'',f=one(c,'f'),fmt=formats[+attr(c,'s')],raw=t==='s'?shared[+v]:t==='inlineStr'?txt(c):t==='b'?(v==='1'?'TRUE':'FALSE'):t==='str'||t==='e'?v:v!==''&&isFinite(+v)?+v:v
   if(!f&&raw==='')continue
   let [col,row]=address(id);s.width=Math.max(s.width,col);s.height=Math.max(s.height,row)
   if(++total>70000||col>250||row>10000)throw Error('表格较大，请拆分至 7 万个有值单元格、250 列、1 万行以内。')
   if(total%4000===0)await d.tick?.('已读取 '+total+' 个单元格')
   s.cells[id]={raw,epoch1904,pattern:custom[fmt]||'',f:f?(f.textContent||'[共享公式]'):'',err:t==='e'?v:'',fmt}
  }
  compute(s);d.sheets.push(s)
 }
 if(!d.sheets.length)throw Error('没有可显示的工作表。')
 d.text=d.sheets.map(s=>'【'+s.name+'】\n'+Object.entries(s.cells).map(([id,c])=>id+'  '+(c.f?'='+c.f+' → ':'')+(c.result??c.raw)).join('\n')).join('\n');return d
}
function showCell(c){
 if(!c)return ''
 let v=c.result??c.raw
 if(typeof v!=='number')return v||(c.f?'='+c.f:'')
 if(c.pattern?.includes('%'))return Number((v*100).toPrecision(12))+'%'
 if([9,10].includes(c.fmt))return (v*100).toFixed(c.fmt===9?0:2)+'%'
 if((c.fmt>=14&&c.fmt<=22||/[ydh]/i.test(c.pattern?.replace(/"[^"]*"/g,'')||''))&&v>=0&&v<2957000){
  const date=new Date(Math.round((v-(c.epoch1904?24107:25569))*86400000)).toISOString()
  return c.fmt>=18&&c.fmt<=21||(!/[yd]/i.test(c.pattern)&&/h/i.test(c.pattern))?date.slice(11,19):date.slice(0,10)+(v%1?' '+date.slice(11,19):'')
 }
 return v.toLocaleString('zh-CN',{maximumFractionDigits:6})
}
async function parse(file,tick=null){
 let kind=ext(file.name),d={kind,name:file.name,file,tick}
 if(!file.size)throw Error('文件内容为空，请换一份有效文件。')
 if(file.size>25*1024*1024)throw Error('请导入 25 MB 以内的文件。')
 if(kind==='article'||kind==='html'){
  let source
  try{source=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer())}catch{throw Error('文本解码失败，请另存为 UTF-8 再导入。')}
  if(source.includes('\0'))throw Error('文件含二进制内容，请检查文件类型。')
  let text=source.replace(/\r\n?/g,'\n')
  if(!text.trim()||text.length>500000)throw Error('请输入非空内容，最多 50 万字符。')
  if(kind==='html'){d.text=text;return d}
  return setParts(d,text.split('\n').map((text,i)=>({number:i+1,text,type:/^# /.test(text)?'title':/^#{2,6} /.test(text)?'head':''})))
 }
 await tick?.('读取 '+file.name)
 let u=await unpack(await file.arrayBuffer())
 await tick?.('解析 '+kinds[kind][0]+' 结构')
 return ({pptx:slides,docx:word,xlsx:excel})[kind](d,u)
}
