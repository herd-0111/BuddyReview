const verdicts=['已完成','部分完成','未完成','无法自动判断','等待人工确认']
const criteria={auto:'识别要求',gradient:'移除渐变背景',digits:'数字保持一致',font:'标题字体统一',english:'英文筛查',comparison:'新增同比对照',target:'新增目标核查',manual:'人工判断',literal:'指定替换',remove:'指定删除',lock:'锁定内容'}
function inferTask(text){
 const t=text.replace(/\s/g,'')
 if(/美化|美观|好看|视觉效果|更有质感|更专业|更简洁|逻辑|审美|匹配风格|易读|更清晰|文字质量|有意义|并且|同时|而且|以及|并(?:调整|增加|更换|优化|统一|改为|保持|删除)/.test(t))return 'manual'
 if(/渐变/.test(t)&&/背景|底色/.test(t)&&/删除|去掉|去除|移除|清除|不要|取消|消除|去渐变/.test(t)&&!/不要删除|保留|不删除/.test(t))return 'gradient'
 if(/标题/.test(t)&&!/字号|颜色|加粗|行距|居中|对齐|排版/.test(t)&&/字[体型]|雅黑|宋体|黑体|等线|楷体|Arial|苹方/i.test(t)&&!/不要|不改|不能|不使用/.test(t))return 'font'
 if(/英文|英语/.test(t))return 'english'
 if(/目标|指标|承诺|考核|政策/.test(t)&&/不|原|保留|禁止|杜绝/.test(t))return 'target'
 if(/去年|上年|同比/.test(t)&&/收入|营收|销售/.test(t))return 'comparison'
 if(/数字|数据|金额|数值|经营数|单价|总价/.test(t)&&!/颜色|格式|显示|对齐|顺序|公式|字号|字体/.test(t)&&/不|锁定|保留|原样|一致|维持|保持|勿|禁止/.test(t))return 'digits'
 return 'manual'
}
function chineseNum(t){
 if(/^\d+$/.test(t))return Number(t)
 const val=s=>[...s].reduce((a,k)=>10*a+'零一二三四五六七八九'.indexOf(k),0)
 if(!t.includes('十'))return val(t)
 const [a,b]=t.split('十');return (a?val(a):1)*10+val(b)
}
function splitTasks(s){
 // Protect sentence delimiters inside quoted text, including full stops in suggested replacements.
 const quotes=[]
 let token='__BRQUOTED__'
 while(s.includes(token))token+='_'
 const quoted=s.replace(/「[^」]*」|“[^”]*”|『[^』]*』/g,q=>token+(quotes.push(q)-1)+token)
 const matcher=new RegExp(token+'([0-9]+)'+token,'g')
 return quoted.replace(/\r/g,'').replace(/(?:^|\s)(?:\d{1,3}|[一二三四五六七八九十]+)[.、．)）](?!\d)/g,'\n').split(/\n+|[；;。！？]|[，,](?=(?:请|删除|统一|新增|不|移除|去掉|保留|锁定|所有|第[一二三四五六七八九十\d]+页))/).map(t=>t.replace(/^\s*(?:[-*•]+|\[[ xX]\]|[（(]\d+[）)])/,'').trim()).filter(Boolean).map(text=>({text:text.replace(matcher,(_,i)=>quotes[Number(i)]),rule:'auto',source:'提示词'}))
}
function tasksFrom(input){
 let obj=typeof input==='string'?JSON.parse(input.replace(/^\ufeff/,'')):input
 const items=Array.isArray(obj)?obj:obj.items||obj.notes||obj.annotations
 if(!Array.isArray(items))throw Error('未识别到批注列表，请选用导出的 JSON 或粘贴要求。')
 let out=[]
 for(const item of items){
  if(typeof item==='string'){out.push(...splitTasks(item));continue}
  if(!item||typeof item!=='object')continue
  const {kind,quote,where,box,page,cell,sheet,original,selector}=item
  const text=String(item.text||item.comment||item.content||'')
  const anchor={kind,quote:String(quote||''),where:String(where||''),page:Number(page)||undefined,box:Array.isArray(box)&&box.length===4&&box.every(Number.isFinite)?box:undefined,cell,sheet,original,selector,to:text}
  const rule={replace:'literal',remove:'remove',lock:'lock'}[kind]||'auto'
  if(rule==='auto')out.push(...splitTasks(text).map(t=>({...t,source:'批注',anchor})))
  else out.push({text:({lock:'锁定「'+anchor.quote+'」',remove:'删除「'+anchor.quote+'」',literal:'将「'+anchor.quote+'」替换成「'+text+'」'})[rule],rule,anchor,source:'批注'})
 }
 if(obj.global)out.push(...splitTasks(String(obj.global)).map(t=>({...t,source:'整体要求'})))
 return out
}
function importText(s){
 if(/^\s*[\[{]/.test(s)&&!/^\s*\[[ xX]\]/.test(s))return tasksFrom(s)
 if(!/原文或位置：/.test(s))return splitTasks(s)
 const global=s.match(/整体要求：([\s\S]*?)(?=\n\d+\. |$)/)?.[1].trim()
 const items=s.split(/\n(?=\d+\. )/).slice(1).map(s=>{
  let m=s.match(/^(\d+)\. (.*?) \/ ([^\n]+)/),quote=s.match(/原文或位置：([\s\S]*?)(?=\n要求：|\n请原样保留|$)/)?.[1].trim()
  const where=m?.[3]||'',page=where.match(/第\s*(\d+)\s*页/)?.[1],box=s.match(/区域百分比[^\n]*?([\d.]+,\s*[\d.]+,\s*[\d.]+,\s*[\d.]+)/)?.[1].split(',').map(Number)
  return {kind:({'锁定':'lock','删除':'remove','替换':'replace'})[m?.[2]]||'comment',where,page,box,quote,text:s.match(/要求：([\s\S]*)/)?.[1]?.trim()||''}
 })
 return tasksFrom({items,global:global==='无'?'':global})
}
const wherePage=(r,side)=>r?.[side]?.label||(r?.[side]?'第 '+(r[side.toLowerCase()]+1)+' 页':'无对应页')
function evaluateTask(t,rows,manualRows=rows){
 const rule=t.rule==='auto'?inferTask(t.text):t.rule,a=t.anchor||{}
 const ref=t.text.match(/第\s*([零一二三四五六七八九十\d]+)\s*页/),page=a.page||ref&&chineseNum(ref[1])
 const tests=page?rows.filter(q=>q.a===page-1):a.sheet?rows.filter(q=>q.A?.label==='工作表 '+a.sheet):rows
 const evidence=[]
 function ev(q,detail,side=q?.B?'B':'A',v){
  evidence.push({id:q?.id,side,place:wherePage(q,side),detail,box:v?[v.x,v.y,v.w,v.h]:a.box})
 }
 function done(i,why){
  if(i===0&&!evidence.length){i=3;why='缺少可验证依据，请人工核实'}
  if(!evidence.length)ev(tests[0],why)
  if(i===0&&tests.some(q=>q.ambiguous)){i=4;why='存在待核配对，请先确认页面对应关系'}
  const human=verdicts.includes(t.status)&&t.reason?.trim()
  if(human)evidence.unshift({manual:true,id:t.manualId,side:t.side,place:wherePage(manualRows.find(r=>r.id===t.manualId),t.side),detail:'人工记录 · '+t.reason})
  return {rule,status:human?t.status:verdicts[i],auto:verdicts[i],why,manual:!!human,evidence}
 }
 if(!tests.length)return done(3,'找不到原稿中的指定位置，请检查页码或配对')
 if(page&&/第\s*[\d零一二三四五六七八九十]+\s*页.+第\s*[\d零一二三四五六七八九十]+\s*页|[至到~\-、]\s*第?[\d零一二三四五六七八九十]+页/.test(t.text))return done(3,'涉及多页范围，请按页拆成独立检查项')
 const present=tests.filter(r=>r.B),ppt=!tests.some(q=>q.A?.plain||q.B?.plain)
 if(['literal','remove','lock'].includes(rule)){
  if(!a.quote||a.selector||a.cell||!['replace','remove','lock'].includes(a.kind))return done(4,'需结合组件、单元格或上下文确认')
  const hits=tests.filter(q=>q.A?.words.includes(a.quote))
  if(hits.length!==1||hits[0].A.words.split(a.quote).length!==2)return done(3,'原文未能唯一定位，请检查批注对应的版本')
  const q=hits[0];ev(q,'原选区 · '+a.quote,'A')
  if(!q.B)return done(4,'原选区所在页面或段落已移除，请核实')
  const expected=rule==='lock'?a.quote:rule==='remove'?'':a.to
  const exact=q.A.words.replace(a.quote,()=>expected)===q.B.words
  ev(q,exact?'已逐字比对选区及其余文字':clipped(q.B.words,200),'B')
  if(exact)return done(0,'所在页面或段落与预期文本完全一致')
  if(rule==='lock'&&!q.B.words.includes(a.quote)||rule!=='lock'&&q.B.words===q.A.words)return done(2,'未满足指定的文字要求')
  return done(4,'同一位置还有其他修改，需核实上下文')
 }
 if(!present.length)return done(4,'改稿没有对应页面，无法直接核实')
 if(rule==='gradient'&&ppt){
  let bad=0,unknown=0
  for(const q of present){
   const p=q.B,uncertain=p.bgUnknown||p.backImg||p.list.some(v=>v.w*v.h>8300&&(v.digest||v.style.includes('gradFill')))
   if(p.gradient)bad++;else if(uncertain)unknown++
   ev(q,p.gradient?p.bgFrom+'存在渐变填充':uncertain?'有整页图像或未能解析的背景，需目视确认':'幻灯片、版式或母版的有效背景未发现渐变填充')
  }
  return done(bad?(bad===present.length?2:1):unknown?4:0,'共检查 '+present.length+' 页，'+bad+' 页仍有结构化渐变，'+unknown+' 页需复核。图片内的颜色不参与识别')
 }
 if(rule==='digits'){
  let changed=0,kept=0,gaps=0,any=0
  for(let q of tests){
   const old=q.A?.nums||[],now=q.B?.nums||[]
   if([q.A,q.B].some(p=>p?.list?.some(v=>v.unknownImage||v.kind==='chart'&&!v.hasCache))||q.A?.imgs?.length||q.B?.imgs?.length||q.warnings.some(w=>w.type==='图表数据源'))gaps++
   if(!old.length&&!now.length)continue
   any++
   const diff=q.changes.filter(c=>c.type==='数字')
   if(diff.length||String(old)!==String(now)){
    changed++
    for(let m of diff.length?diff:[{detail:old.join('、')+' → '+now.join('、')}]){
     if(q.A)ev(q,m.detail,'A',m.x)
     if(q.B)ev(q,m.detail,'B',m.y)
    }
   }else{kept++;ev(q,'两版提取的数字相同 · '+old.slice(0,18).join('、')+(old.length>18?' 等':''))}
  }
  if(!any)return done(3,'没有可核对的数字，无法确认数据保持不变')
  const business=/经营|业务|销售|原始数据|业绩|金额|收入|单价/.test(t.text)
  if(changed&&business)return done(4,'有 '+changed+' 处页面或段落涉及数字变化，需区分原始经营数据、页码和新增对照值')
  return done(changed?(kept?1:2):gaps?4:0,'对照 '+any+' 个含数字的位置，'+changed+' 处有变化。只校验可提取的数字序列，不覆盖图片或业务含义')
 }
 if(rule==='font'&&ppt){
  let requested=t.text.match(/微软雅黑|Microsoft YaHei|思源黑体|黑体|宋体|楷体|苹方|等线|Arial|Calibri|Aptos|SimSun|SimHei/i)?.[0]
  if(!requested)return done(3,'请指定可识别的字体名称')
  const norm=x=>slim(x).replace('microsoftyahei','微软雅黑').replace('simsun','宋体').replace('simhei','黑体')
  let ok=0,bad=0,unknown=0
  for(const q of present){
   if(!q.B.titles.length){unknown++;ev(q,'无明确标题占位符，不能用最大字号推断标题');continue}
   for(const v of q.B.titles){
    if(v.fonts.some(n=>norm(n)!==norm(requested)))bad++
    else if(v.fonts.length&&!v.fontGap)ok++
    else unknown++
    ev(q,clipped(v.text,50)+' · '+(v.fonts.join('、')||'字体未解析')+(v.fontGap?'，存在未解析文字':''),'B',v)
   }
  }
  return done(bad?(ok?1:2):unknown?4:ok?0:3,'目标 '+requested+'，匹配 '+ok+'，不符 '+bad+'，待核 '+unknown)
 }
 if(rule==='english'){
  for(const q of present){const words=uniq(q.B.words.match(/[a-zA-Z]{2,}(?:[ -][a-zA-Z]+)*/g)||[]);if(words.length)ev(q,'英文候选 · '+words.slice(0,15).join('、'))}
  return done(4,evidence.length?'请判断专名、缩写或装饰英文是否需要保留':'提取文字未发现连续英文，图片和语义仍需确认')
 }
 if(rule==='target'){
  for(const q of present)for(const line of q.B.words.split(/[。\n；]/))if(/目标|争取|计划达到|不低于|不超过|控制在|力争|考核|确保|承诺|必须|至少|上限|力求/.test(line)&&!q.A?.words.includes(line))ev(q,'新增或变化的目标候选 · '+clipped(line,130))
  return done(4,evidence.length?'请确认候选句是否构成新增经营目标':'关键词未检出新增目标，仍需人工核对语义')
 }
 if(rule==='comparison'){
  for(const q of present){
   let hit=q.B.words.split(/\n/).filter(s=>/上年|去年|同比|收入|营收/.test(s))
   ev(q,hit.length?clipped(hit.join(' · '),230):'未检出去年或收入关键词')
  }
  if(present.every(q=>q.A?.fingerprint===q.B.fingerprint&&!q.B.imgs?.length&&q.B.words&&!q.B.list.some(x=>x.kind==='chart'))&&present.every(q=>!/去年|上年|同比/.test(q.B.words)))return done(2,'配对页面没有检测到修改，也未发现上年对比文本')
  return done(4,'需核实新增收入对比是否包含正确年度、金额和口径')
 }
 let q=tests.find(q=>a.quote&&q.A?.words.includes(a.quote))||tests.find(q=>q.changed)||tests[0]
 ev(q,a.where?[a.where,a.quote,a.selector].filter(Boolean).join(' · '):'需按要求阅读原稿与改稿，当前定位为核查起点',q.A?'A':'B')
 return done(3,'缺少可验证的结构规则，需要人工确认')
}
