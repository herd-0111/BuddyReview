const fs=require('node:fs'),path=require('node:path')
process.chdir(__dirname)
const read=n=>fs.readFileSync(n,'utf8')
const samples={},names={base7:'季度经营简报-原稿.md',edit7:'季度经营简报-修改稿.md',article:'文章.md',docx:'入职陪跑计划.docx',pptx:'三季度经营回顾.pptx',html:'山野读书会.html',xlsx:'线下活动预算.xlsx'}
for(const [kind,name] of Object.entries(names))samples[kind]={name,data:fs.readFileSync('examples/'+name).toString('base64')}
const html=read('src/layout.html').replace('/*icons*/',()=>read('src/icons.json')).replace('/*css*/',()=>read('src/style.css')+'\n'+read('src/studio.css')+'\n'+read('src/report.css')+'\n'+read('src/ui.css')).replace('/*samples*/',()=>JSON.stringify(samples)).replace('/*zip*/',()=>read('src/jszip.min.js')).replace('/*modules*/',()=>['diff','office','core','views','wordcopy','interactive','inspect','match','accept','projects','studio','facts','records','audit','output','report','home','canvas','desk','client','dock'].map(k=>read('src/'+k+'.js')).join('\n'))
for(const m of html.matchAll(/<script>([\s\S]*?)<\/script>/g))new Function(m[1])
const licenses=['jszip.LICENSE.md','lucide.LICENSE.txt'].map(n=>read('src/'+n)).join('\n').replace(/--/g,'- -')
fs.writeFileSync('review.html',html+'\n<!--\n'+licenses+'\n-->')
console.log('Built offline client',Buffer.byteLength(html))
