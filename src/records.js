// Every observation has a locator in its source file. Office coordinates are never guessed from pixels.
function factsOf(d){
 if(d.auditData)return d.auditData
 const list=[],images=[],tables=[],byID=new Map()
 function add(text,where,pos,more={}){
  const lines=more.cell||more.whole?[String(text)]:String(text).split(/(?<=[。！？；\n])|\n/).flatMap(line=>line.length>3500?line.match(/[\s\S]{1,3500}/g):[line])
  lines.forEach((str,i)=>{
   if(!str?.trim()&&!more.formula)return
   let r={idx:list.length,where:where+(lines.length>1?' · 句 '+(i+1):''),pos,text:str.trim(),...more}
   r.uid=(r.cell?r.sheet+'!'+r.cell:r.where)+'|'+r.idx
   if(/^(?:重要)?(?:备注|说明事项|特别提醒|注意事项|附注)[：:]/.test(r.text))r.note=true
   r.nums=QA.numbers(r.text,r.ctx||'')
   r.entities=QA.entities(r.text)
   r.rule=QA.rule(r.text)
   let sk='',off=0
   for(let n of r.nums){sk+=r.text.slice(off,n.i)+'#';off=n.end}
   r.stem=QA.tidy(sk+r.text.slice(off))
   list.push(r);byID.set(r.uid,r)
  })
 }
 function matrix(name,rows,pos){tables.push({name,pos,rows:rows.map(r=>r.map(x=>String(x??'').trim()))})}
 if(d.parts){
  const paragraphs=d.parts.filter(p=>p.text.trim()),chunk=paragraphs.length>220?Math.ceil(paragraphs.length/160):1
  for(const [i,p] of paragraphs.entries())add(p.text,(p.at?p.at+' · ':'')+'第 '+p.number+' 段',Math.floor(i/chunk),{heading:!!p.type,para:p.number,at:p.at})
  for(const n of d.notes||[])add(n.text,n.where,-1,{note:true})
  images.push(...(d.images||[]))
  d.tables?.forEach((t,i)=>matrix('表 '+(i+1),t.map(r=>r.map(cell=>cell.map(p=>p.text).join(' '))),t[0]?.[0]?.[0]?.number-1))
 }else if(d.kind==='html'){
  const tpl=document.createElement('template');tpl.innerHTML=d.text
  let root=tpl.content
  root.querySelectorAll('script,style,noscript,template,iframe,object,svg').forEach(x=>x.remove())
  let n=0,walk=document.createTreeWalker(root,NodeFilter.SHOW_TEXT)
  while(walk.nextNode()){
   const x=walk.currentNode,t=x.textContent.trim(),e=x.parentElement
   if(!t)continue
   const p=e?.closest('[id]'),loc=p?'#'+p.id:e?.localName||'正文'
   add(t,loc+' · 文本 '+(++n),0,{selector:p?.id,heading:/^h[1-6]$/.test(e?.localName||'')})
  }
  root.querySelectorAll('img').forEach((e,i)=>images.push({hash:e.getAttribute('src')||e.getAttribute('alt')||'图片',where:'图片 '+(i+1),pos:0}))
  root.querySelectorAll('table').forEach((t,i)=>matrix('表 '+(i+1),[...t.rows].map(r=>[...r.cells].map(c=>c.textContent)),0))
 }else if(d.kind==='pptx'){
  d.pages.forEach((p,i)=>{
   const label='第 '+(i+1)+' 页'
   for(const [k,v] of p.list.entries()){
    const ctx=v.label||'元素 '+(k+1),where=label+' · '+ctx
    const meta={box:v.position?[v.x,v.y,v.w,v.h]:null,obj:v.id||String(k),heading:v.title}
    if(v.table){
     matrix(label+' · 表 '+k,v.table,i)
     v.table.forEach((row,y)=>row.forEach((text,x)=>add(text,where+' · '+(y+1)+' 行 '+(x+1)+' 列',i,{...meta,ctx:row[0]+' '+v.table[0][x],obj:meta.obj+'-'+y+'-'+x})))
    }else if(v.kind==='chart'){
     const vals=v.chartData?.split('\n')||[]
     vals.forEach((line,q)=>add(line.replace(/(?:'[^']+'|[^\s]+)!\$?[A-Z]+\$?\d+(?::\$?[A-Z]+\$?\d+)?/g,''),where+' · 系列 '+(q+1),i,{...meta,chart:true,obj:meta.obj+'-'+q}))
    }else if(v.text)add(v.text,where,i,meta)
   }
   if(p.speaker)add(p.speaker,label+' · 演讲者备注',i,{note:true})
  })
 }else if(d.kind==='xlsx'){
  d.sheets.forEach((s,i)=>{
   const get=id=>s.cells[id]?.raw??'',rows=[]
   for(const [cell,c] of Object.entries(s.cells)){
    const [x,y]=address(cell),col=letter(x),rowLabel=x>1?String(get('A'+y)):'',columnLabel=y>1?String(get(col+'1')):''
    const ctx=[rowLabel,columnLabel].filter(a=>a&&!Number.isFinite(+a)).join(' · ')
    const val=c.result??c.raw
    let text=typeof val==='number'?([9,10].includes(c.fmt)||c.pattern?.includes('%')?Number((val*100).toPrecision(14))+'%':(c.fmt>=14&&c.fmt<=22||/[yhd]/i.test(c.pattern||''))?showCell(c):String(val)):String(val??'')
    const where=s.name+' · '+cell
    add(text,where,i,{cell,sheet:s.name,ctx,axis:ctx&&[(x===1?'@':rowLabel),(y===1?'@':columnLabel)].join('|'),formula:c.f,issue:c.issue,fmt:c.pattern||c.fmt,raw:c.raw})
    ;(rows[y-1]??=[])[x-1]=text
   }
   for(const n of s.notes||[])add(n.text,n.where,i,{note:true})
   images.push(...(s.images||[]));matrix(s.name,rows,i)
  })
 }
 return d.auditData={list,images,tables,byID}
}
function guardsFor(d,keywords=[]){
 const {list}=factsOf(d),found=new Map()
 function put(r,value,group,offset=0){
  const id=r.uid+'|'+offset+'|'+value
  if(!value)return
  if(!found.has(id))found.set(id,{id,raw:value,uid:r.uid,where:r.where,ctx:clipped(r.ctx||r.text,100),groups:[],cell:r.cell,sheet:r.sheet,pos:r.pos,formula:r.formula||'',offset})
  const gr=found.get(id).groups;if(!gr.includes(group))gr.push(group)
 }
 for(const r of list){
  for(const x of r.nums){
   put(r,x.raw,'全部数字',x.i)
   if(x.date)put(r,x.raw,'全部日期',x.i)
   if(x.percent)put(r,x.raw,'全部百分比',x.i)
   if(x.amount||/金额|预算|单价|元[）)]?$/.test(r.ctx||''))put(r,x.raw,'全部金额',x.i)
  }
  for(const x of r.entities)if(x.category)put(r,x.raw,x.category,x.i)
  if(/合同条款|交付期限|付款条件/.test(r.rule)||/甲方|乙方|本合同|第.+条/.test(r.text))put(r,r.text,'合同条款')
  if(/经营目标|考核标准/.test(r.rule))put(r,r.text,'经营目标')
  for(const v of keywords){if(r.text.includes(v))put(r,v,'自定义',r.text.indexOf(v))}
 }
 return [...found.values()]
}
function protectedItems(t){
 const out=[...(t.guards||[])],list=factsOf(t.doc).list
 for(const n of t.notes.filter(x=>x.kind==='lock')){
  const r=list.find(z=>n.cell?z.sheet===n.sheet&&z.cell===n.cell:n.page?z.pos===n.page-1&&z.text.includes(n.quote):z.text.includes(n.quote)&&(!z.para||n.where.startsWith('第 '+z.para+' ')))
  out.push({id:'mark-'+out.length,where:n.where,raw:n.cell?r?.text||n.quote:n.quote,uid:r?.uid,groups:['手动锁定'],cell:n.cell,sheet:n.sheet,formula:r?.formula||'',pos:r?.pos,original:n.original})
 }
 return out
}
// Exact matches first, then one-to-one matching on stable labels, followed by bounded context search.
function alignRecords(a,b,kind,pairs=[]){
 const A=a.list,B=b.list,forward=new Map,back=new Set(),levels=new Map
 const pages=new Map(pairs.filter(p=>p.a>=0).map(q=>[q.a,q.b]))
 const scope=(r,left)=>kind==='pptx'?(left?pages.get(r.pos):r.pos):r.sheet||''
 const group=(r,left)=>JSON.stringify([scope(r,left),!!r.note,!!r.cell,!!r.chart])
 const match=(x,y,c='高')=>{forward.set(x,y);back.add(y);levels.set(x,c)}
 function pass(fn,unique=false,confidence='高'){
  let map=new Map,counts=new Map
  function key(r,l){const k=fn(r,l);return k?group(r,l)+k:''}
  if(unique)for(const x of A)if(!forward.has(x)){let k=key(x,true);counts.set(k,(counts.get(k)||0)+1)}
  for(const y of B)if(!back.has(y)){
   let k=key(y,false);if(!k)continue
   if(!map.has(k))map.set(k,[])
   map.get(k).push(y)
  }
  for(const x of A)if(!forward.has(x)){
   let k=key(x,true),arr=map.get(k);if(!arr?.length||unique&&(arr.length!==1||counts.get(k)!==1))continue
   const j=arr.length<100?arr.findIndex(y=>y.where===x.where||x.obj&&y.obj===x.obj):-1
   match(x,j>=0?arr.splice(j,1)[0]:arr.pop(),confidence)
  }
 }
 pass(r=>r.cell&&r.axis,true)
 pass(r=>r.cell&&r.cell)
 pass(r=>!r.cell&&r.text&&JSON.stringify([r.text,r.where]))
 pass(r=>!r.cell&&r.text)
 pass(r=>r.stem&&r.stem.length>=2?r.stem:'',true)
 pass(r=>r.selector,true)
 pass(r=>r.obj&&(!r.stem||r.stem.length<2)?r.obj:'',true,'中')
 pass(r=>r.entities.length===1&&r.text.replace(r.entities[0].raw,'').length<=12?r.entities[0].tag:'',true,'中')
 const pools=new Map
 for(const y of B)if(!back.has(y)&&!y.cell){
  const g=group(y,false);if(!pools.has(g))pools.set(g,[])
  pools.get(g).push(y)
 }
 for(const x of A)if(!forward.has(x)&&!x.cell){
  const pool=pools.get(group(x,true))||[]
  const target=x.stem||QA.tidy(x.text)
  const tok=grams(target),cand=pool.length<=180?pool:pool.slice(Math.max(0,x.idx-12),x.idx+13)
  let best=.43,chosen
  for(const y of cand){
   if(back.has(y))continue
   y.gram??=grams(y.stem||QA.tidy(y.text))
   let score=dice(tok,y.gram)
   if(x.obj&&x.obj===y.obj)score+=.11
   if(x.idx===y.idx)score+=.045
   if(!x.stem&&!y.stem&&x.where===y.where)score=.52
   if(score>best){best=score;chosen=y}
  }
  if(chosen)match(x,chosen,best>.8?'高':'中')
 }
 const moved=new Set
 if(kind==='article'||kind==='docx'||kind==='html'){
  let max=-1,min=Infinity
  for(const x of A){const i=forward.get(x)?.idx;if(i==null)continue;if(i<max)moved.add(x);max=Math.max(max,i)}
  for(let j=A.length-1;j>=0;j--){const x=A[j],i=forward.get(x)?.idx;if(i==null)continue;if(i>min)moved.add(x);min=Math.min(min,i)}
 }
 return {forward,back,levels,moved}
}
function linkNumbers(x,y){
 let old=x?.nums||[],now=y?.nums||[],map=new Map,used=new Set()
 const ids=new Map
 for(const v of now)if(v.label){let pool=ids.get(v.label);if(!pool)ids.set(v.label,pool=[]);pool.push(v)}
 for(const u of old){
  let pool=ids.get(u.label)
  if(pool?.length){const v=pool.shift();map.set(u,v);used.add(v)}
 }
 for(const [i,u] of old.entries())if(!map.has(u)){
  let v=now[i]
  if(!v||used.has(v))continue
  if(u.label&&v.label&&u.label!==v.label&&x.stem!==y.stem&&!x.cell&&!u.label.includes(v.label)&&!v.label.includes(u.label)&&dice(grams(u.label),grams(v.label))<.26)continue
  map.set(u,v);used.add(v)
 }
 return [...old.map(n=>[n,map.get(n)]),...now.filter(n=>!used.has(n)).map(n=>[null,n])]
}
