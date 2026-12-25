// Semantic evidence is taken from the package. Raster output is display only.
const uniq=a=>[...new Set(a.filter(x=>x!==''&&x!=null))]
const numeric=s=>String(s||'').match(/[-+−]?(?:\d{1,3}(?:[,，]\d{3})+|\d+)(?:\.\d+)?(?:%|％|‰|万亿|百万|万元|亿元|元|万|亿|天|人|台|个|次)?/g)||[]
const slim=s=>String(s||'').normalize('NFKC').toLowerCase().replace(/\s+/g,'')
async function digest(data){
 return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),x=>x.toString(16).padStart(2,'0')).join('')
}
function canon(n){
 if(!n)return ''
 return [n.localName,[...n.attributes].filter(a=>!a.name.startsWith('xmlns')).map(a=>a.localName+'='+a.value).sort().join(','),...Array.from(n.children,canon)].join('|')
}
async function bytesKey(u,path){
 if(!path||!u.z.file(path))return ''
 const m=u.mediaCache??=new Map()
 if(!m.has(path))m.set(path,await digest(await u.z.file(path).async('uint8array')))
 return m.get(path)
}
async function inspectPage(d,u,x,path,rel,layout,id){
 const cache=d.themes
 async function read(p){if(!p)return {}
 if(!cache.has(p))cache.set(p,{doc:await u.xml(p),rel:await u.rels(p)})
 return cache.get(p)}
 const link=(r,part)=>Object.values(r||{}).find(s=>s.includes('/'+part+'/'))
 let l=await read(layout),master=link(l.rel,'slideMasters'),m=await read(master),theme=await read(link(m.rel,'theme')||'ppt/theme/theme1.xml')
 const src=[{doc:x,rel},l,m].find(o=>one(o.doc,'bg')),bg=one(src?.doc,'bg')
 const ref=one(bg,'bgRef'),idx=+attr(ref,'idx')
 const fill=ref&&idx>=1001?one(theme.doc,'bgFillStyleLst')?.children[idx-1001]:null
 const fillImage=one(bg,'blip')||one(fill,'blip'),key=await bytesKey(u,(one(bg,'blip')?src:theme)?.rel?.[attr(fillImage,'embed')])
 const cid=attr(all(one(x,'cSld'),'creationId').find(n=>n.parentElement?.parentElement?.parentElement?.localName==='cSld'),'val')
 return {id,cid,path,inherit:{l:l.doc,m:m.doc,theme:theme.doc},titleMissing:false,
  background:canon(bg)+canon(fill)+key,backImg:key,gradient:!!(one(bg,'gradFill')||fill?.localName==='gradFill'),bgUnknown:!!(ref&&idx>0&&!fill)||!!(layout&&!l.doc)||!!(fillImage&&!key)||!!(!bg&&(!layout||!m.doc)),
  bgFrom:src===l?'版式':src===m?'母版':'幻灯片',ratio:d.ratio,canvas:d.canvas}
}
function typeface(nodes,cjk,theme){
 let name=''
 for(const n of nodes){let raw=attr(child(n,cjk?'ea':'latin'),'typeface')||attr(child(n,'latin'),'typeface');if(raw){name=raw;break}}
 if(/^\+m[jn]-/.test(name)){
  const def=one(theme,name.startsWith('+mj')?'majorFont':'minorFont')
  name=(cjk?attr(all(def,'font').find(t=>attr(t,'script')==='Hans'),'typeface')||attr(child(def,'ea'),'typeface'):'')||attr(child(def,'latin'),'typeface')
 }
 return name
}
async function inspectShape(v,k,item,pr,pos,p,rel,u,d){
 if(++d.total>45000||p.list.length>1800)throw Error('页面元素过多，请拆分演示文稿')
 const ph=one(item,'ph'),i=attr(ph,'idx')||'0',{l,m,theme}=p.inherit
 const inherited=node=>ph&&all(node,'sp').find(z=>one(z,'ph')&&(attr(one(z,'ph'),'idx')||'0')===i)
 const layout=inherited(l),type=attr(ph,'type')||attr(one(layout,'ph'),'type')
 const master=ph&&all(m,'sp').find(z=>type&&attr(one(z,'ph'),'type')===type)
 const title=/^(?:title|ctrTitle)$/i.test(type),tx=one(item,'txBody'),img=one(pr,'blip')||one(item,'blip')
 const props=one(item,'bodyPr'),meta=one(item,'cNvPr'),isChart=!!one(item,'chart')
 const kind=k==='pic'||(img&&!txt(item))?'image':isChart?'chart':one(item,'tbl')?'table':tx?'text':'shape'
 Object.assign(v,{kind,id:attr(meta,'id'),cid:attr(one(item,'creationId'),'id'),title,ph:type,position:!!pos,
   digest:await bytesKey(u,rel[attr(img,'embed')]),external:!!attr(img,'link'),sizes:[],fonts:[],fontGap:false,formats:[],
   style:canon(child(pr,'solidFill'))+canon(child(pr,'gradFill'))+canon(child(pr,'ln'))+canon(child(item,'style'))+canon(one(item,'srcRect'))+canon(child(pr,'prstGeom')),
   fit:!!(one(props,'normAutofit')||one(props,'spAutoFit')),nowrap:attr(props,'wrap')==='none',
   inset:['lIns','rIns','tIns','bIns'].map((k,i)=>+(attr(props,k)||(i<2?91440:45720))/12700)})
 if(kind==='image'&&!v.digest)v.unknownImage=true
 if(kind!=='text'&&kind!=='table')return
 for(const para of all(item,'p')){
  const pp=child(para,'pPr'),level='lvl'+(1+Number(attr(pp,'lvl')||0))+'pPr'
  const defs=[pp,...[item,layout,master].map(q=>child(one(q,'lstStyle'),level)),child(one(m,title?'titleStyle':ph?'bodyStyle':'otherStyle'),level)].map(q=>child(q,'defRPr'))
  for(const t of all(para,'t')){
   if(!t.textContent.trim())continue
   const nodes=[child(t.parentElement,'rPr'),...defs],sz=nodes.map(q=>+attr(q,'sz')/100).find(Boolean),name=typeface(nodes,/[\u3400-\u9fff]/.test(t.textContent),theme)
   if(sz)v.sizes.push(sz)
   if(/[\u3400-\u9fff]/.test(t.textContent)&&/[a-zA-Z0-9]/.test(t.textContent)){
    const latin=typeface(nodes,false,theme)
    if(latin)v.fonts.push(latin)
    else v.fontGap=true
   }
   if(name)v.fonts.push(name)
   else v.fontGap=true
   const fmt=[name,sz||'',attr(nodes[0],'b'),attr(nodes[0],'i'),canon(one(nodes[0],'solidFill'))].join('/')
   if(fmt!==v.formats.at(-1))v.formats.push(fmt)
  }
 }
 v.fonts=uniq(v.fonts);v.sizes=uniq(v.sizes)
}
async function inspectChart(v,xml,path,u){
 v.kind='chart';const vals=[]
 for(const s of all(xml,'ser')){
  let keys=[]
  for(const k of ['tx','cat','val','xVal','yVal','bubbleSize']){
   const x=child(s,k)
   if(x)keys.push(k+' '+all(x,'v').map(t=>t.textContent).join(' / ')+' '+all(x,'f').map(t=>t.textContent).join(','))
  }
  vals.push(keys.join(' · '))
 }
 v.chartData=vals.join('\n')
 v.hasCache=all(xml,'pt').length>0
 if(path){const sheet=Object.values(await u.rels(path)).find(a=>a.includes('embeddings/'));v.book=await bytesKey(u,sheet)}
}
function finishPage(p){
 delete p.inherit
 p.titles=p.list.filter(v=>v.title&&v.text.trim())
 p.name=(p.titles[0]||p.list.filter(v=>v.text&&v.kind==='text').sort((a,b)=>Math.max(0,...b.sizes)-Math.max(0,...a.sizes))[0])?.text||''
 p.words=p.list.map(v=>v.kind==='chart'?v.chartData:v.text).filter(Boolean).join('\n')
 p.nums=p.list.flatMap(v=>numeric(v.kind==='chart'?v.chartData.replace(/\b(?:tx|cat|val|xVal|yVal|bubbleSize)\s/g,''):v.text))
 p.imgs=p.list.filter(v=>v.digest).map(v=>v.digest);if(p.backImg)p.imgs.push(p.backImg)
 p.fingerprint=JSON.stringify([p.canvas,p.background,p.list.map(v=>[v.kind,v.text,v.x,v.y,v.w,v.h,v.rot,v.style,v.formats,v.digest,v.chartData,v.book])])
}
function asPages(d){
 if(d.kind==='pptx')return d.pages
 let records=d.kind==='xlsx'?d.sheets.map(s=>['工作表 '+s.name,Object.entries(s.cells).map(([id,c])=>id+' '+(c.f?'='+c.f+' → ':'')+(c.result??c.raw)).join('\n')]):d.kind==='html'?[['HTML 源码',d.text]]:d.parts.filter(q=>q.text.trim()).map(q=>['第 '+q.number+' 段',q.text])
 if(!records.length)records=[['文件',d.text]]
 if(records.length>220){
  const size=Math.ceil(records.length/160),groups=[]
  for(let n=0;n<records.length;n+=size)groups.push([records[n][0]+' 起',records.slice(n,n+size).map(r=>r[1]).join('\n')])
  records=groups
 }
 return records.map(([label,text])=>({name:d.kind==='xlsx'?label:text.slice(0,36),label,text,words:text,nums:numeric(text),imgs:[],list:[],fingerprint:text,plain:true}))
}
