'use strict'
const {chromium}=require('playwright'), assert=require('node:assert/strict'), path=require('node:path')
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.BRCHROME})
 try{
 const page=await b.newPage()
 await page.goto(require('url').pathToFileURL(path.join(__dirname,'review.html')).href)
 const r=await page.evaluate(async()=>{
  const doc=str=>parse(new File([str],'原文.md'))
  const analyze=async (a,b,protect=false)=>{
   const x=await doc(a),y=await doc(b)
   return (await audit6(x,y,null,protect?guardsFor(x):[])).items.map(t=>[t.type,t.before,t.after,t.delta,t.state,t.why])
  }
  const tests=[]
  for(const [a,b] of [['青岛收入12万元。北京收入16万元。','北京收入18万元。青岛收入12万元。'],['北京收入12万元，广州收入23万元。','北京收入23万元，广州收入12万元。'],['本次参与人数1.2万人。','本次参与人数12000人。'],['备注：因故顺延。','调整预算。'],['折扣10%。','折扣0.1。'],['样本10%。','样本0.1。'],['收入50万元。','利润40万元。'],['收入60万。','收入600000元。'],['收入占比：季度平均水平。','收入占比：60.4%。'],['预算余额=40万元+30万元。','预算余额=70万元。'],['会期2026-12-24。','会期2026/12/24。']])tests.push(await analyze(a,b,true))
  const lines=Array.from({length:4100},(_,j)=>'部门'+j+'年度预算共计'+(5000+j)+'元。')
  let a=await doc(lines.join('\n'));lines[3304]='部门3304年度预算共计8000元。'
  let c=await doc(lines.join('\n')),steps=[]
  const report=await audit6(a,c,null,[],async(m,i,n)=>steps.push([i,n]))
  return {tests,steps,count:report.items.length,at:report.items.filter(t=>t.keyNum).map(t=>t.to.where)}
 })
 console.log(r.tests.map(list=>list.map(v=>v[0]).join('/')),r.steps,r.at)
 const has=(i,s)=>r.tests[i].some(t=>t[0].includes(s))
 assert(has(0,'数字变化'));assert.equal(r.tests[1].filter(t=>t[0]==='锁定内容异常').length,2)
 assert(has(2,'等值表达'));assert(has(3,'删除备注'));assert(has(4,'等值表达'))
 assert(!has(5,'等值表达'));assert(!has(6,'数字变化'));assert(has(7,'等值表达'))
 assert(!has(8,'可推导'));assert(has(9,'可推导'));assert(has(10,'等值表达'))
 assert(r.steps.length>5);assert.deepEqual(r.at,['第 3305 段'])
 console.log('PASS edge cases and 4,100-line document')
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack);process.exitCode=1})
