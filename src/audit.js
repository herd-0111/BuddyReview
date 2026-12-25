// The report is built from observations. Display filters do not change its totals.
const categories6=['数字','新增数据','业务规则','保护异常','重要信息','内容删除','内容调整','公式','格式与布局','重复内容','图片']
const states6=['待处理','需恢复','已接受','已忽略','已核对']
function totals6(items){
 return [items.filter(t=>!t.checkOnly).length,items.filter(t=>t.keyNum).length,items.filter(t=>t.newData).length,items.filter(t=>t.newRule).length,items.filter(t=>t.lockIssue).length,items.filter(t=>states6.indexOf(t.state)<2).length]
}
const level6=t=>t.state==='已接受'||t.state==='已核对'?'green':t.state==='已忽略'?'gray':t.tone
function reportScope(d,single){
 const size=factsOf(d).list.length
 const what={
  article:'纯文本及 Markdown 可提取的段落、标题、语句',
  pptx:'幻灯片正文、表格、演讲者备注、内嵌图片、图表缓存及可定位对象',
  xlsx:'非空单元格、基础公式、备注、行列标签与内嵌图片',
  html:'静态 HTML 正文、图片引用、表格及源码变化',
  docx:'正文段落、正文表格、嵌入图片、脚注尾注及原生批注文本'
 }[d.kind]
 const skip={pptx:'不检查动画或图片内的文字。版式、备注页字段、主题、图表外链和复杂图形需目视核实。',docx:'不覆盖页眉页脚、修订历史、浮动文本框及复杂版式。',xlsx:'不执行宏，不完整重算跨表、共享、数组和复杂函数。表头识别以首行和首列为主。',article:'不读取外部链接中的内容。',html:'不运行脚本、不访问外链、不验证动态页面状态。'}[d.kind]
 return {range:what+'。当前稿提取 '+size+' 个检查位置。'+(single?'仅检查内部异常，不判断改动来源。':'通过位置、指标和上下文匹配。'),limits:skip+' 未做 OCR。实体、语义、数据真实性、业务授权和删除判断需人工复核。'}
}
async function audit6(aDoc,bDoc,s=null,guards=[],tick=async()=>{}){
 const single=!aDoc,kind=bDoc.kind
 const report={version:'0.8',original:aDoc?.name||'',revised:bDoc.name,time:new Date().toISOString(),single,kind,...reportScope(bDoc,single),items:[],guards}
 const {items}=report,old=aDoc?factsOf(aDoc):{list:[],images:[],tables:[]},now=factsOf(bDoc)
 const ref=x=>x?{where:x.where,pos:x.pos,uid:x.uid,cell:x.cell,sheet:x.sheet,box:x.box}:null
 const content=x=>x?x.formula?'='+x.formula+' → '+x.text:x.text??'':''
 const push=(cat,type,tone,x,y,why,more={})=>{
  const rec={id:items.length+1,cat,type,tone,from:ref(x),to:ref(y),before:content(x),after:content(y),why,delta:'',confidence:'高',state:tone==='green'?'已核对':'待处理',comment:'',...more}
  if(!rec.context)rec.context=x?.ctx||y?.ctx||''
  if((rec.keyNum||rec.newData||rec.rule||cat==='数字')&&(x?.text!==rec.before||y?.text!==rec.after)){
   rec.sourceText=clipped(x?.text||'',700)
   rec.currentText=clipped(y?.text||'',700)
  }
  items.push(rec);return rec
 }
 await tick('匹配文件位置',0,old.list.length+now.list.length)
 const matches=alignRecords(old,now,kind,s?.pairs)
 const refs=QA.derivations(old.list)
 const groups=new Map()
 const guardPairs=new Map()
 function checkOne(r){
  const t=r.text
  const warn=(cat,type,reason,confidence='中')=>push(cat,type,'amber',null,r,reason,{checkOnly:true,confidence})
  if(r.issue)warn('公式','公式核查',r.issue,/Excel|人工|超限/.test(r.issue)?'低':'高')
  if(!single)return
  if(t.length>=8&&!r.cell&&!r.chart){
   const g=QA.tidy(t)
   if(g&&groups.has(g)){const first=groups.get(g);warn('重复内容','疑似内容重复','与 '+first.where+' 的可提取文字相同，可能是有意重复')}else if(g)groups.set(g,r)
  }
  if(/(?:[，。；！？：])\1+|\s{3,}|(?:\?\?\?|TODO\b|待填写|待补充|XX年|￥\s*元)|[，,][。；]|^[#]{1,6}[^#\s]/i.test(t))warn('格式与布局','格式待检查','出现重复标点、多余空格、标题格式异常或未替换的占位符')
  if(/(?:\d+\.\d+\.\d+\.\d+|%{2,}|％{2,}|[万亿]元元|NaN|#REF!|#DIV\/0!|#VALUE!)/i.test(t))warn('数字','数字格式异常','发现连续小数点、重复单位或错误值')
  for(const n of r.nums){
   if(n.invalid)warn('数字','日期或时间异常','超出有效日历或时刻范围 · '+n.raw,'高')
   if(n.tail&&n.tail.dim===n.dim&&n.value>n.tail.value)warn('数字','区间顺序待核','起始值大于结束值 · '+n.raw)
   if(n.dim==='比例'&&/占比|份额|出勤率|合格率|通过率/.test(n.context)&&(n.value<0||n.value>1))warn('数字','比例超出常见范围','该比例超出 0% 至 100%，请结合统计口径核实')
   if(n.dim==='人'&&(!Number.isInteger(n.value)||n.value<0)&&!/变化|减少|增长|增减|净增/.test(n.context))warn('数字','人数待核','人数为负或含小数，请核实统计口径')
  }
 }
 function compareRow(x,y,confidence='高'){
  if(x&&y&&x.formula!==y.formula&&(x.formula||y.formula))push('公式','公式变化','red',x,y,'核对引用区域、运算符及计算结果',{confidence})
  if(x&&y&&x.cell&&x.fmt!==y.fmt)push('格式与布局','单元格格式变化','blue',x,y,'格式编号或自定义格式变化，核实日期及数值的展示',{delta:(x.fmt??'常规')+' → '+(y.fmt??'常规')})
  if(x&&y&&x.cell&&x.raw!==y.raw&&x.text===y.text)push('数字','底层值变化','red',x,y,'显示值相同，底层数值或公式缓存有变化',{before:String(x.raw),after:String(y.raw),keyNum:true,delta:typeof x.raw==='number'&&typeof y.raw==='number'?String(y.raw-x.raw):'类型或缓存有别'})
  if(x&&y&&x.text===y.text){
   if((matches.moved.has(x)||x.cell&&x.axis)&&x.where!==y.where)push('内容调整','位置移动','blue',x,y,'内容一致，位置有变化',{confidence})
   return
  }
  const first=items.length
  let newNumbers=0,changedNums=[]
  // Replacing an explicit source expression by its total is not a change to the first operand.
  const total=x?.nums.length>1&&y?.nums.length===1&&QA.derive(y.nums[0],y,refs)
  const simplified=total&&total.startsWith(x.where+' · ')
  if(simplified)push('新增数据','可推导数据','blue',x,y,'原算式已替换为计算结果，请核实是否应保留算式。',{formula:total,newData:true,delta:'原式求值',confidence})
  for(const [u,v] of simplified?[]:linkNumbers(x,y)){
   if(u&&v&&u.raw===v.raw)continue
   const tokens={before:u?.raw||'',after:v?.raw||'',confidence,context:y?.ctx||x?.ctx||''}
   if(u&&v){
    const change=QA.difference(u,v)
    if(change.keyNum&&confidence==='中'&&x.stem!==y.stem){change.tone='amber';change.why='指标上下文也有变化，匹配不确定，请对照上下文核实'}
    changedNums.push(push('数字',change.type,change.tone,x,y,change.why,{...tokens,...change}))
   }else if(u){
    push('数字','数字移除','amber',x,y,'原数字没有匹配值，可能被删去、移位或改写',{...tokens,delta:'移除'})
   }else{
    const evidence=QA.derive(v,y,refs)
    const similar=knownNumbers.has(v.raw),contextual=v.date||v.tail||similar||y.rule||y.cell&&y.formula
    const label=evidence?'可推导数据':contextual?'需要人工确认':'暂未找到计算依据'
    newNumbers++
    push('新增数据',label,evidence?'blue':'amber',x,y,evidence?'原稿有同指标的明确计算式，按显示精度可复现。仍请核实统计口径。':similar?'原稿其他位置出现过相同值，可能移位或复用，请确认指标。':y.formula?'改稿含新公式，需核对数据引用和原始依据。':'该位置出现新数据，未找到可验证的原稿计算过程。',{...tokens,formula:evidence||'',newData:true,delta:'新增',confidence:evidence?'高':similar?'低':confidence})
   }
  }
  const a=x?.entities||[],b=y?.entities||[],picked=new Set
  for(const o of a){
   const n=b.find(e=>!picked.has(e)&&e.tag===o.tag&&(e.raw===o.raw||!b.some(v=>v.tag===o.tag&&v.raw===o.raw)))
   if(n)picked.add(n)
   if(n?.raw===o.raw)continue
   push('重要信息',o.tag+(n?'变化':'缺失'),'amber',x,y,'按标签或文本模式识别，需与权威资料核对',{before:o.raw,after:n?.raw||'',confidence:'中'})
  }
  for(const n of b)if(!picked.has(n))push('重要信息','新增'+n.tag,'amber',x,y,'出现新的信息候选，需确认准确性',{before:'',after:n.raw,confidence:'中'})
  const rule=y?.rule||x?.rule
  const onlyEqual=changedNums.length&&changedNums.every(z=>z.tone==='green')&&x?.stem===y?.stem&&!newNumbers
  if(rule&&!onlyEqual&&!simplified){
   const added=!!y?.rule&&!x?.rule
   const type=added?'疑似新增'+rule:!y?'疑似删除'+rule:rule+'变化'
   if(changedNums.length===1&&x&&y&&x.stem===y.stem&&changedNums[0].tone!=='green'){
    Object.assign(changedNums[0],{rule,type,why:changedNums[0].why+'。涉及'+rule+'，请核对授权'})
   }else push('业务规则',type,'amber',x,y,'命中'+rule+'相关表达，请确认授权、责任范围及生效条件',{newRule:added,rule,confidence:'中'})
  }
  if(!x||!y){
   const z=x||y
   if(!y||items.length===first){
    const type=z.note?'备注':z.heading?'章节标题':z.cell?'单元格':z.obj?'幻灯片文字':'段落或语句'
    push(y?'内容调整':'内容删除',y?'新增'+type:'疑似删除'+type,z.note?'amber':'blue',x,y,y?'新出现的内容，需结合上下文阅读':'未匹配到同段内容，请排除移动、合并或大幅改写',{confidence:z.cell?'高':'中'})
   }
  }else if(!simplified&&(items.length===first||x.stem!==y.stem&&!rule&&!a.length&&!b.length))push('内容调整','文字调整','blue',x,y,'正文表达或格式发生变化',{confidence})
 }
 const knownNumbers=new Set(old.list.flatMap(r=>r.nums.map(n=>n.raw)))
 let done=0
 for(const x of old.list){
  compareRow(x,matches.forward.get(x),matches.levels.get(x))
  if(++done%1200===0)await tick('检查差异',done,old.list.length+now.list.length)
 }
 for(const y of now.list){
  checkOne(y)
  if(!single&&!matches.back.has(y))compareRow(null,y)
  if(++done%1200===0)await tick('核对内容',done,old.list.length+now.list.length)
 }
 if(!single){
  const imgs=new Map()
  for(const i of now.images)imgs.set(i.hash,(imgs.get(i.hash)||0)+1)
  for(const x of old.images)if(imgs.get(x.hash))imgs.set(x.hash,imgs.get(x.hash)-1)
  else push('图片','图片移除或替换','amber',{...x,text:x.where},null,'原图内容或图片引用未再出现，需排除格式转换')
  for(const y of now.images)if(imgs.get(y.hash)){imgs.set(y.hash,imgs.get(y.hash)-1);push('图片','新增图片','blue',null,{...y,text:y.where},'改稿中出现新的图像内容或引用')}
  for(const t of old.tables){
   const m=now.tables.find(n=>n.name===t.name)
   if(!m){push('内容删除',kind==='xlsx'?'工作表删除或改名':'表格删除或移动','amber',{where:t.name,pos:t.pos,text:t.name},null,'未找到原表，请核对表名或所在位置',{confidence:'中'});continue}
   for(const axis of [0,1]){
    const lines=r=>axis?Array.from({length:r.rows.reduce((w,row)=>Math.max(w,row?.length||0),0)},(_,i)=>r.rows.map(row=>row?.[i]||'')):r.rows
    const a=lines(t),b=lines(m),labels=new Set(b.map(row=>row?.[0]).filter(Boolean)),existing=new Set(b.map(row=>row?.join('|')))
    if(a.length<=b.length&&a.filter(r=>r?.some(Boolean)).length<=b.filter(r=>r?.some(Boolean)).length)continue
    a.forEach((row,i)=>{if(!row?.some(Boolean)||existing.has(row.join('|'))||row[0]&&labels.has(row[0]))return
     const where=t.name+' · '+(axis?'列 '+letter(i+1):'第 '+(i+1)+' 行')
     push('内容删除',axis?'疑似删除表格列':'疑似删除表格行','amber',{where,pos:t.pos,text:row.filter(Boolean).join(' ｜ ')},null,'表格有效范围缩小，原标签或整行列未匹配',{confidence:'中'})
    })
   }
  }
  if(kind==='html'&&aDoc.text!==bDoc.text&&items.length===0)push('内容调整','HTML 源码变化','blue',{pos:0,where:'HTML 源码',text:clipped(aDoc.text,250)},{pos:0,where:'HTML 源码',text:clipped(bDoc.text,250)},'可见文字相同，样式、脚本或标签发生变化，请查看源码对比')
 }
 if(kind==='pptx'){
  const tuples=single?bDoc.pages.map((p,i)=>inspectPair({A:p,B:p,a:i,b:i})):s.pairs
  for(const q of tuples){
   const loc=(side,z)=>q[side]?{pos:q[side.toLowerCase()],where:'第 '+(q[side.toLowerCase()]+1)+' 页'+(z?.label?' · '+z.label:''),box:z?.position?[z.x,z.y,z.w,z.h]:null,text:z?.text||z?.label||q[side].name}:null
   for(const c of [...(single?[]:q.changes),...q.warnings]){
    if(['数字','文字'].includes(c.type))continue
    const del=c.type==='删除',pic=c.type.startsWith('图片')
    push(del?'内容删除':pic?'图片':c.risk?'格式与布局':'内容调整',del?'PPT 页面删除':c.type==='新增'?'PPT 页面新增':c.type,c.risk||del?'amber':'blue',single?null:loc('A',c.x),loc('B',c.y),c.detail,{confidence:c.risk||q.ambiguous?'中':'高',checkOnly:!!c.risk})
   }
  }
 }
 if(!single&&guards.length){
  const base=s?.guardDoc||aDoc,orig=factsOf(base)
  const aligned=base===aDoc?matches:alignRecords(orig,now,kind,kind==='pptx'?pairsFor(base.pages,bDoc.pages):[])
  for(const g of guards){
   let x=orig.byID.get(g.uid),y=x&&aligned.forward.get(x)
   let ok=false
   if(g.cell){
    let sheet=bDoc.sheets.find(s=>s.name===g.sheet),c=sheet?.cells[g.cell]
    if(!y||y.cell!==g.cell)y=now.list.find(r=>r.cell===g.cell&&r.sheet===g.sheet)
    ok=!!c&&!!y&&(g.original?JSON.stringify([c.raw??null,c.f||''])===JSON.stringify(g.original):y.text===g.raw&&y.formula===g.formula)
   }else if(x&&y){
    if(g.groups.includes('全部数字')){
     if(!guardPairs.has(x))guardPairs.set(x,new Map(linkNumbers(x,y).filter(([n])=>n).map(([u,v])=>[u.i,v?.raw])))
     ok=guardPairs.get(x).get(g.offset)===g.raw
    }else ok=x.text.split(g.raw).length===y.text.split(g.raw).length&&y.text.includes(g.raw)
   }else if(!x&&g.raw)ok=base.text.includes(g.raw)&&base.text.split(g.raw).length===bDoc.text.split(g.raw).length
   const type=ok?'保护内容一致':'锁定内容异常'
   const item=push(ok?'重要信息':'保护异常',type,ok?'green':'red',x||{where:g.where,pos:g.pos},y,ok?'匹配位置的锁定内容一致':'未找到相同内容或原位置无法匹配，请核查后恢复',{before:g.raw,after:ok?g.raw:content(y),lockIssue:!ok,checkOnly:true,guard:true,confidence:x&&y?'高':'中'})
   if(base!==aDoc)item.from.base=true
  }
 }
 const prior=s?.left>0&&s.right===s.left+1?s.p.reports[(s.left-1)+'-'+s.left]?.inspection:null
 if(prior){
  report.followup=[]
  for(const t of prior.items.filter(t=>t.state==='需恢复'||t.sent)){
   const x=old.byID.get(t.to?.uid),y=matches.forward.get(x)
   const previous=t.before,after=t.after
   const candidates=t.keyNum&&x&&y?linkNumbers(x,y).filter(([u])=>u?.raw===after):[]
   const observed=t.keyNum?(candidates.length===1?candidates[0][1]?.raw:null):y?.text
   const status=previous&&previous!==after&&observed===previous&&matches.levels.get(x)==='高'?'已恢复原值':after&&observed===after?'仍待处理':'需复核'
   if(status==='已恢复原值'&&t.keyNum&&t.state==='需恢复'){
    const actual=items.find(row=>row.from?.uid===x.uid&&row.to?.uid===y.uid&&row.keyNum&&row.before===after&&row.after===previous)
    if(actual){
     actual.state='已核对';actual.tone='green';actual.type='已恢复原值'
     actual.why='本轮数值与上轮要求恢复的数值逐字一致。此结论只核对该项数字。'
    }
   }
   report.followup.push({type:t.type,where:t.to?.where||t.from?.where,before:previous,after,current:observed||'',status,comment:t.comment})
  }
 }
 await tick('汇总检查依据',done,done)
 items.sort((a,b)=>['red','amber','blue','green'].indexOf(a.tone)-['red','amber','blue','green'].indexOf(b.tone))
 items.forEach((r,i)=>r.id=i+1)
 return report
}
