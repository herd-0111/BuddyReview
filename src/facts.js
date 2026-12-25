// Typed observations. Never search random combinations of numbers to "explain" a result.
const QA=(()=>{
 const tidy=s=>s.normalize('NFKC').replace(/[\s，。,:：；;！!#、（）()。"'“”]/g,'').toLowerCase()
 const kinds=['全部数字','全部金额','全部日期','全部百分比','公司名称','人名和职务','合同条款','经营目标','原文引用','自定义']
 const amount='(?:\\d{1,3}(?:[,，]\\d{3})+|\\d+)(?:\\.\\d+)?'
 const units='(?:个百分点|个点|百分点|%|％|‰|万亿元|万亿|(?:亿|百万|万|千)?(?:美元|人民币|港元|欧元|元|人次|人|件|台|套|份)|亿|万|千|人次|人|项|家|辆|台|名|套|场|次|个工作日|工作日|天|日|个月|月|年|周|小时|分钟|秒|件|份|个|吨|平方米|米|张|岁)'
 const cur='(?:人民币|RMB|CNY|USD|HKD|EUR|[$¥￥€])'
 const scalar='(?:'+cur+'\\s*)?[+\\-−]?'+amount+'(?:\\s*'+units+')?'
 const date='(?:\\d{4}\\s*[年./-]\\s*\\d{1,2}\\s*[月./-]\\s*\\d{1,2}(?:\\s*[日号])?|\\d{1,2}\\s*月\\s*\\d{1,2}\\s*[日号])'
 const clock='(?:[0-2]?\\d[:：]\\d{2}(?:[:：]\\d{2})?|\\d{1,2}点(?:\\d{1,2}分?)?)'
 const period='(?:\\d{4}年(?:\\d{1,2}月)?)'
 const re=new RegExp('('+date+')|('+clock+')|('+period+')|('+scalar+')(?:(?:\\s*(?:至|到|[~～—–-])\\s*)('+scalar+'))?','gi')
 const rate=/率|占比|比率|比例|百分|同比|环比|增幅|涨幅|降幅|份额|折扣|毛利|净利率/
 const cash=/收入|成本|价格|金额|款项|预算|利润|支出|营收|资金|单价|总价|销售额|现金|费用/
 const group=u=>/万亿/.test(u)?1e12:/亿/.test(u)?1e8:/百万/.test(u)?1e6:/万/.test(u)?1e4:/千/.test(u)?1000:1
 function part(raw,ctx,inherit=''){
  let s=raw.replace(/[\s,，]/g,'').replace('−','-'),n=s.match(/[+-]?\d+(?:\.\d+)?/)[0]
  const unit=s.slice(s.indexOf(n)+n.length)||inherit,prec=(n.split('.')[1]||'').length
  let dim=unit||'数值',value=+n,code=([/美元|USD|\$/i, /港元|HKD/i,/欧元|EUR|€/i].findIndex(x=>x.test(s)))
  if(/百分点|个点/.test(unit))dim='百分点'
  else if(/%|％|‰/.test(unit)){value/=unit==='‰'?1000:100;dim='比例'}
  else if(/^(亿|百万|万|千)(人次|人|台|件|份|套)$/.test(unit)){dim=unit.replace(/^(亿|百万|万|千)/,'');value*=group(unit)}
  else if(code>=0||/元|RMB|CNY|人民币|¥|￥/i.test(s)||cash.test(ctx)&&/亿|万|千/.test(unit)){dim=['美元','港元','欧元'][code]||'人民币';value*=group(unit)}
  else if(/万|亿|千/.test(unit)){dim='数值';value*=group(unit)}
  else if(unit==='日')dim='天'
  else if(unit==='名')dim='人'
  else if(unit==='月')dim='个月'
  return {value,dim,unit,prec}
 }
 function numbers(text,ctx=''){
  const result=[]
  const protectedRanges=[...text.matchAll(/(?:\+?86[- ]?)?1[3-9]\d{9}(?!\d)|0\d{2,3}-\d{7,8}|[\w.-]+@[\w.-]+\.[a-zA-Z]+/g)]
  let k=0
  for(const m of text.matchAll(re)){
   const i=m.index,end=i+m[0].length
   while(protectedRanges[k]&&protectedRanges[k].index+protectedRanges[k][0].length<=i)k++
   if(protectedRanges[k]&&protectedRanges[k].index<end)continue
   const before=text.slice(Math.max(0,i-25),i).split(/[。，,；;\n]/).pop()
   const after=text.slice(end,end+18).split(/[。，,；;\n]/)[0]
   const label=tidy(before.replace(/^[\d.、]+/,'')||after||ctx)
   const info={raw:m[0],i,end,label,context:before+' '+after+' '+ctx}
   if(m[1]||m[2]||m[3]){
    const seg=m[0].match(/\d+/g).map(Number)
    if(m[2]&&seg.length===1)seg.push(0)
    const dim=m[1]?'日期':m[2]?'时间':'年月'
    let invalid=m[2]?seg[0]>23||seg[1]>=60||seg[2]>=60:m[1]?(()=>{const [y,mo,d]=seg.length===2?[2000,...seg]:seg;return !mo||mo>12||!d||new Date(Date.UTC(y,mo-1,d)).getUTCDate()!==d})():seg[1]>12||seg[1]===0
    result.push({...info,dim,value:seg.join('-'),invalid,date:true});continue
   }
   const tail=m[5]&&part(m[5],info.context),a=part(m[4],info.context,tail?.unit)
   result.push({...info,...a,tail,amount:/人民币|美元|欧元|港元/.test(a.dim),percent:/比例|百分点/.test(a.dim)})
  }
  return result
 }
 const same=(a,b)=>a===b||typeof a==='number'&&typeof b==='number'&&Number.isFinite(a)&&Number.isFinite(b)&&Math.abs(a-b)<=Number.EPSILON*8*Math.max(1,Math.abs(a),Math.abs(b))
 const fmt=x=>Number.isFinite(x)?Number(x.toPrecision(12)).toLocaleString('zh-CN',{maximumSignificantDigits:13}):'范围外'
 function difference(a,b){
  const uncertain=why=>({type:'含义待核',tone:'amber',delta:'不可直接换算',why})
  const dims=[a.dim,b.dim]
  if(a.invalid||b.invalid)return uncertain('含有无效日期或时间')
  if(dims.includes('百分点')&&dims.includes('比例'))return uncertain('百分比表示比例，百分点表示两个百分数的差值')
  if(!!a.tail!==!!b.tail)return uncertain('单值与区间不能直接比较')
  const percent=dims.includes('比例')&&dims.includes('数值')&&rate.test(a.context+' '+b.context)
  if(a.dim!==b.dim&&!percent)return uncertain('单位或计量口径不同，请核对原始依据')
  if(a.tail&&a.tail.dim!==b.tail.dim)return uncertain('区间端点单位不同')
  const invalid=[a,b,a.tail,b.tail].filter(Boolean).some(t=>!t.date&&(!Number.isFinite(t.value)||Math.abs(t.value)>Number.MAX_SAFE_INTEGER))
  if(invalid)return uncertain('超出可靠计算精度，请逐位复核')
  if(same(a.value,b.value)&&(!a.tail||same(a.tail.value,b.tail.value)))return {type:'等值表达',tone:'green',delta:'0',why:percent?'按比例语境换算，小数 × 100% 等于原百分比':'归一化后的值相等，仅表达方式有别'}
  let delta='时间粒度不同'
  if(a.date){
   const f=t=>t.value.split('-').map(Number),signed=(v,u)=>(v>0?'+':'')+v+' '+u
   const [x,y]=[f(a),f(b)]
   if(a.dim==='时间'){const secs=t=>t[0]*3600+t[1]*60+(t[2]||0);const gap=secs(y)-secs(x);delta=gap%60?signed(gap,'秒'):signed(gap/60,'分钟')}
   if(a.dim==='日期'&&x.length===y.length){const epoch=t=>Date.UTC(t.length===2?2000:t[0],t.at(-2)-1,t.at(-1));delta=signed((epoch(y)-epoch(x))/86400000,'天')}
   if(a.dim==='年月'&&x.length===y.length)delta=signed((y[0]-x[0])*12+(y[1]||1)-(x[1]||1),'个月')
  }else{
   const diff=(v,w)=>{let n=w.value-v.value,p=v.dim==='比例'||percent;return (n>0?'+':'')+fmt(p?n*100:n)+(p?' 个百分点':v.dim==='数值'?'':' '+v.dim)}
   delta=a.tail?'下限 '+diff(a,b)+'，上限 '+diff(a.tail,b.tail):diff(a,b)
  }
  return {type:a.date?a.dim+'变化':a.tail?'区间变化':'数字变化',tone:'red',keyNum:true,delta,why:'相同指标下的取值发生变化，需核对原始数据和授权范围'}
 }
 function entities(text){
  const out=[]
  function add(tag,raw,category='',index=text.indexOf(raw)){
   if(!raw?.trim()||out.some(x=>x.raw===raw.trim()&&(x.tag===tag||x.category&&x.category===category)))return
   out.push({tag,raw:raw.trim(),category,i:index})
  }
  for(const m of text.matchAll(/(?:公司名称|企业名称|公司|主办方|甲方|乙方|合同主体|联系人|负责人|姓名|发言人|职务|职位|岗位|地址|地点|活动地点|活动时间|会议时间|产品名称|项目名称|项目名|产品名|品牌名称)\s*[:：]\s*([^，。；,;\n｜|]{1,90})/g)){
   const k=m[0].split(/[:：]/)[0].trim()
   add(k,m[1],/公司|企业|主办方/.test(k)?'公司名称':/姓名|职务|职[位]|岗位|发言人|负责人|联系人/.test(k)?'人名和职务':'')
  }
  for(const m of text.matchAll(/[\u4e00-\u9fffA-Za-z0-9（）()]{2,42}(?:有限公司|集团公司|有限合伙企业)/g))add('公司名称',m[0].replace(/^.*?(?:委托|主办方为|承办方为|本合同由|签约方为|合作方为|供应商为)/,''),'公司名称')
  for(const m of text.matchAll(/(?:\+?86[- ]?)?1[3-9]\d{9}(?!\d)|0\d{2,3}-\d{7,8}|[\w.+-]+@[\w.-]+\.[a-zA-Z]{2,}/g))add('联系方式',m[0])
  for(const m of text.matchAll(/“[^”\n]{1,500}”|「[^」\n]{1,500}」|"[^"\n]{2,300}"/g))add('引用原话',m[0],'原文引用')
  for(const m of text.matchAll(/(?:^|[，。；、\s])([\u4e00-\u9fff]{2,3})(?=担任|任职于|出任|先生|女士|总经理|董事长|主任|院长)/g))add('姓名候选',m[1],'人名和职务')
  for(const m of text.matchAll(/董事长|总经理|副总裁|总裁|合伙人|院长|人力资源总监|市场总监|销售总监|财务总监|经理|主管|主任|CEO|CFO|HRD/g)){
   add('职务',m[0],'人名和职务')
   const name=text.slice(m.index+m[0].length).match(/^\s*([\u4e00-\u9fff]{2,3})(?=表示|指出|出席|发言|[，。 、]|$)/)?.[1]
   if(name)add('姓名候选',name,'人名和职务')
  }
  return out
 }
 function rule(t){
  if(/交付|交货|截止|完工|到期|工期|验收期限/.test(t))return '交付期限'
  if(/付款|首付|定金|结款|尾款|预付|支付|账期|结算|分期/.test(t))return '付款条件'
  if(/暂停|终止|处罚|罚款|不得|禁止|严禁|限制|逾期|仅限|方可|取消资格/.test(t))return '限制条件'
  if(/考核|绩效|KPI|达标|奖惩|提成|计分|扣分/.test(t))return '考核标准'
  if(/目标|周转天数|控制在|力争|计划达到|增长至|不低于|不超过|上限|下限|至少/.test(t))return '经营目标'
  if(/合同|甲方|乙方|违约|条款|第[零一二三四五六七八九十\d]+条/.test(t))return '合同条款'
  if(/承诺|保证|保障|无条件|确保|免费提供|包退|退款|赔偿/.test(t))return '业务承诺'
  if(/制度|规定|管理办法|流程|须经|必须|应当|一律|审批|需提交|实施细则/.test(t))return '管理制度'
  return ''
 }
 // Accept only one explicit source expression, never inferred combinations of independent observations.
 function derivations(records){
  const out=[]
  for(const rec of records){
   const t=rec.text.replace(/[（]/g,'(').replace(/[）]/g,')').replace(/[×]/g,'*').replace(/[÷]/g,'/').replace(/＋/g,'+')
   const m=t.match(/([^，。；\n:=：=]{1,28})\s*[=:：]\s*([()\d.万元亿千人个台份\s+*/-]{3,140})/)
   if(!m||/日期|时间|截止|年月/.test(m[1])||/\d{4}\/\d{1,2}\/\d{1,2}/.test(m[2])||!/[+*/-]/.test(m[2])||/\d\s*-\s*\d/.test(m[2])&&!/[+*/]/.test(m[2]))continue
   try{
    let pos=0,ops=0
    const s=m[2].replace(/\s/g,'')
    function atom(){
     if(s[pos]==='('){pos++;let x=expr();if(s[pos++]!==')')throw 0;return x}
     let z=s.slice(pos).match(/^\d+(?:\.\d+)?(?:万亿元|万元|亿元|元|万|亿|千|人|个|台|份)?/);if(!z)throw 0
     pos+=z[0].length;return part(z[0],m[1])
    }
    function mult(){let x=atom()
     while(s[pos]==='*'||s[pos]==='/'){
      const o=s[pos++],y=atom();ops++
      if(o==='/'&&(!y.value||x.dim!==y.dim&&y.dim!=='数值')||o==='*'&&x.dim!=='数值'&&y.dim!=='数值')throw 0
      x={value:o==='*'?x.value*y.value:x.value/y.value,dim:o==='/'&&x.dim===y.dim?'数值':x.dim==='数值'?y.dim:x.dim}
     }return x
    }
    function expr(){let x=mult();while(s[pos]==='+'||s[pos]==='-'){const op=s[pos++],y=mult();if(x.dim!==y.dim)throw 0;x.value+=op==='+'?y.value:-y.value;ops++}return x}
    const a=expr()
    if(pos===s.length&&ops&&Number.isFinite(a.value)&&!t.slice(m.index+m[0].length).trim().match(/^[^，。；,;=]/))out.push({label:tidy(m[1]).replace(/(?:计算公式|计算式|公式)$/,''),where:rec.where,formula:m[2].trim(),...a})
   }catch{}
  }
  return out
 }
 function derive(n,record,expressions){
  if(n.date||n.tail||!n.label||n.prec>10)return null
  const key=n.label.replace(/[=＝]$/,'').replace(/(?:计算公式|计算式|公式)$/,'')
  const exact=expressions.filter(x=>x.label.length>=2&&key===x.label)
  if(exact.length!==1)return null
  for(const x of exact){
   if(x.dim!==n.dim&&!(x.dim==='数值'&&n.dim==='比例'&&rate.test(x.label)))continue
   let factor=n.dim==='比例'?n.unit==='‰'?1000:100:1/group(n.unit)
   if(same(Number((x.value*factor).toFixed(n.prec)),Number((n.value*factor).toFixed(n.prec))))return x.where+' · '+x.label+' = '+x.formula+' ≈ '+n.raw+'（按显示精度）'
  }
  return null
 }
 return {numbers,difference,entities,rule,derivations,derive,kinds,tidy,rate}
})()
