// Max-weight one-to-one assignment with dummy columns for unmatched pages.
function assign(scores,floor){
 const n=scores.length,m=(scores[0]?.length||0)+n
 const u=new Float64Array(n+1),v=new Float64Array(m+1),p=new Int32Array(m+1),prev=new Int32Array(m+1)
 for(let i=1;i<=n;i++){
  p[0]=i;let j=0
  const used=new Uint8Array(m+1),low=new Float64Array(m+1).fill(Infinity)
  do{
   used[j]=1;let a=p[j],delta=Infinity,b=0
   for(let k=1;k<=m;k++)if(!used[k]){
    let w=1-(scores[a-1][k-1]??floor)-u[a]-v[k]
    if(w<low[k]){low[k]=w;prev[k]=j}
    if(low[k]<delta){delta=low[k];b=k}
   }
   for(let k=0;k<=m;k++)if(used[k]){u[p[k]]+=delta;v[k]-=delta}else low[k]-=delta
   j=b
  }while(p[j])
  do{let k=prev[j];p[j]=p[k];j=k}while(j)
 }
 const result=Array(n).fill(-1)
 for(let j=1;j<=m-n;j++)if(p[j]&&scores[p[j]-1][j-1]>floor)result[p[j]-1]=j-1
 return result
}
function grams(s){const t=slim(s).slice(0,4000);return new Set(t.length<2?(t?[t]:[]):Array.from({length:t.length-1},(_,i)=>t.slice(i,i+2)))}
function dice(a,b){if(!a.size||!b.size)return 0;if(a.size>b.size)return dice(b,a)
 let hits=0;for(const key of a)if(b.has(key))hits++;return 2*hits/(a.size+b.size)}
function features(p){
 p.tokens=grams(p.words);p.head=grams(p.name)
 p.media=new Set(p.imgs);p.layout=new Set(p.list.map(x=>[x.kind,...[x.x,x.y,x.w,x.h].map(k=>Math.round(k/4))].join('-')))
}
function affinity(a,b){
 const body=dice(a.tokens,b.tokens),head=dice(a.head,b.head),img=dice(a.media,b.media),geo=dice(a.layout,b.layout)
 const sameId=a.id&&a.id===b.id,creation=a.cid&&a.cid===b.cid
 let s=Math.max(.77*body+.17*head,.67*head+.20*body,.74*img+.15*body)+.115*geo+(sameId?.045:0)
 if(a.fingerprint===b.fingerprint)return 1.2+(sameId?.02:0)+(creation?.06:0)
 if(!a.words&&!b.words&&geo>.66&&sameId)s=Math.max(s,.47)
 return creation?Math.max(s,.97):Math.min(1,s)
}
function pairsFor(A,B,overrides={}){
 A.forEach(features);B.forEach(features)
 const scores=A.map(a=>B.map(b=>affinity(a,b)))
 let manual=new Set(Object.values(overrides).filter(i=>i>=0))
 let chosen=assign(scores.map((line,i)=>line.map((s,j)=>i in overrides||manual.has(j)?-1:s)),.37)
 let rows=A.map((a,i)=>{
  const j=overrides[i]??chosen[i],b=B[j],score=scores[i][j]||0
  const ambiguous=b&&!(i in overrides)&&(score<.58||scores[i].some((q,k)=>k!==j&&q>score-.04)||scores.some((line,k)=>k!==i&&line[j]>score-.04))
  return {a:i,b:j,A:a,B:b,ambiguous,manual:i in overrides,score,id:i+':'+j}
 })
 const used=new Set(rows.map(r=>r.b))
 B.forEach((b,j)=>{if(!used.has(j))rows.push({a:-1,b:j,B:b,id:'-1:'+j})})
 for(let r of rows)r.moved=r.a>=0&&r.b>=0&&r.a!==r.b&&rows.some(q=>q.a>=0&&q.b>=0&&(q.a-r.a)*(q.b-r.b)<0)
 // Place deleted pages before their former successor, keeping new order for the rest.
 const ordered=rows.filter(r=>r.B).sort((x,y)=>x.b-y.b)
 for(const r of rows)if(!r.B){let k=ordered.findIndex(z=>z.a>r.a);if(k<0)ordered.push(r);else ordered.splice(k,0,r)}
 return ordered.map(inspectPair)
}
function shapePairs(a,b){
 function score(x,y){
  if(x.kind!==y.kind)return -1
  const same=x.id&&x.id===y.id,near=Math.max(0,1-(Math.abs(x.x-y.x)+Math.abs(x.y-y.y)+Math.abs(x.w-y.w)+Math.abs(x.h-y.h))/45)
  if(x.cid&&x.cid===y.cid)return 2
  const semantic=(x.digest&&x.digest===y.digest)||(x.text&&x.text===y.text)||(x.chartData&&x.chartData===y.chartData)
  return (semantic?1.05:.48*dice(x.tok,y.tok))+(same?.38:0)+(x.label&&x.label===y.label?.09:0)+.35*near
 }
 for(let q of [...a,...b])q.tok??=grams(q.text)
 let idx
 if(Math.max(a.length,b.length)<135)idx=assign(a.map(x=>b.map(y=>score(x,y))),.32)
 else{
  let used=new Set();idx=a.map(x=>{let best=.32,k=-1;b.forEach((y,j)=>{if(!used.has(j)){let w=score(x,y);if(w>best){best=w;k=j}}});if(k>=0)used.add(k);return k})
 }
 const used=new Set(idx)
 return [...a.map((x,i)=>[x,b[idx[i]]]),...b.filter((y,j)=>!used.has(j)).map(y=>[null,y])]
}
const labelKind={text:'文本框',image:'图片',chart:'图表',shape:'图形',table:'表格'}
const boxText=x=>[x.x,x.y,x.w,x.h].map(n=>Number(n.toFixed(2))+'%').join(' / ')
const txtShape=v=>v?(v.text||v.chartData||v.label||labelKind[v.kind]):'无'
function deltaText(a,b){
 let i=0,j=0;while(i<a.length&&a[i]===b[i])i++
 while(j<Math.min(a.length,b.length)-i&&a[a.length-j-1]===b[b.length-j-1])j++
 return [a,b].map(s=>s.slice(Math.max(0,i-16),Math.min(s.length,s.length-j+16))||'空').join(' → ')
}
function outside(x){return x.x<-.01||x.y<-.01||x.x+x.w>100.01||x.y+x.h>100.01}
const measureContext=document.createElement('canvas').getContext('2d')
function overflow(v,p){
 if(v.kind!=='text'||!v.text||v.fit||v.rot||!v.position||!v.sizes.length||!v.w||!v.h)return ''
 const [left,right,top,bottom]=v.inset,width=p.canvas[0]/12700*v.w/100-left-right,height=p.canvas[1]/12700*v.h/100-top-bottom
 if(width<=0||height<=0)return '内边距占满文本框'
 const c=measureContext;let need=0,long=false
 for(const line of v.lines||[]){
  let x=0,h=0
  for(let run of line.runs){
   let size=run.sz*p.canvas[0]/12700/100
   c.font=(run.bold?'bold ':'')+size+'px "'+(v.fonts[0]||'Microsoft YaHei').replace(/["\\]/g,'')+'",sans-serif'
   for(const ch of run.text.slice(0,5000)){
    let w=c.measureText(ch).width
    if(x+w>width*1.015&&x){if(v.nowrap)long=true;else{need+=h;x=0;h=0}}
    x+=w;h=Math.max(h,size*1.12)
   }
  }
  need+=h
 }
 return long?'单行宽度可能超过文本框':need>height*1.12+1?'估算需 '+Math.ceil(need)+' pt，可用 '+Math.round(height)+' pt':''
}
function inspectPair(r){
 const {A:a,B:b}=r,changes=r.changes=[],warnings=r.warnings=[]
 const add=(type,detail,x,y)=>changes.push({type,detail,x,y})
 const warn=(type,detail,x,y)=>warnings.push({type,detail,x,y,risk:true})
 if(!a||!b)add(!a?'新增':'删除',(a||b).name||'整页')
 if(r.moved)add('调序','原稿 '+(r.a+1)+' → 改稿 '+(r.b+1))
 if(r.ambiguous)warn('配对待核','页面内容相近或改动较大，请核对配对')
 if(a&&b){
  if(a.plain){if(a.words!==b.words)add('文字',deltaText(a.words,b.words))}
  else{
   if(String(a.canvas)!==String(b.canvas))add('画布','幻灯片尺寸发生改变')
   if(a.background!==b.background)add(a.backImg!==b.backImg?'图片':'背景',(a.gradient?'渐变':'原背景')+' → '+(b.gradient?'渐变':'新背景'))
   for(let [x,y] of shapePairs(a.list,b.list)){
    let z=x||y,k=labelKind[z.kind],label=z.label||k
    if(!x||!y){
     add(z.kind==='image'?'图片':z.kind==='chart'?'图表':z.text?'文字':'元素',(x?'删除':'新增')+k+' · '+clipped(txtShape(z),120),x,y)
     if(numeric(z.text||z.chartData).length)add('数字',(x?'移除 ':'新增 ')+numeric(z.text||z.chartData).join('、'),x,y)
     continue
    }
    if(x.text!==y.text)add('文字',deltaText(x.text,y.text),x,y)
    if(x.digest!==y.digest)add('图片',label+' · '+(x.digest&&y.digest?'图片已替换':x.digest?'删除图片':'新增图片'),x,y)
    if(x.chartData!==y.chartData)add('图表',label+' · '+deltaText(x.chartData||'',y.chartData||''),x,y)
    if(x.book!==y.book)warn('图表数据源',label+' · 嵌入工作簿文件有变，需核实实际数据',x,y)
    const xn=numeric(x.text||x.chartData),yn=numeric(y.text||y.chartData)
    if(xn.join('|')!==yn.join('|'))add('数字',label+' · '+(xn.join('、')||'无')+' → '+(yn.join('、')||'无'),x,y)
    if(x.position&&y.position&&['x','y','w','h','rot'].some(t=>Math.abs(x[t]-y[t])>.00001))add(z.kind==='image'?'图片位置':'位置',k+' · '+label+' '+boxText(x)+' → '+boxText(y)+(x.rot!==y.rot?'，旋转 '+x.rot+'° → '+y.rot+'°':''),x,y)
    if(String(x.fonts)!==String(y.fonts))add('字体',label+' · '+(x.fonts.join('、')||'未解析')+' → '+(y.fonts.join('、')||'未解析'),x,y)
    if(String(x.sizes)!==String(y.sizes))add('字号',label+' · '+(x.sizes.join('/')||'继承')+' → '+(y.sizes.join('/')||'继承')+' pt',x,y)
    if(x.style!==y.style||String(x.formats)!==String(y.formats)&&String(x.fonts)===String(y.fonts)&&String(x.sizes)===String(y.sizes))add('样式',label+' · 样式属性发生变化',x,y)
   }
  }
 }
 if(a?.plain||b?.plain||!a||!b){
  if(String(a?.nums||[])!==String(b?.nums||[]))add('数字',(a?.nums?.join('、')||'无')+' → '+(b?.nums?.join('、')||'无'))
  if((a?.imgs.length||b?.imgs.length)&&(!a||!b))add('图片',(!a?'新增 ':'删除 ')+(a||b).imgs.length+' 张')
 }
 if(b&&!b.plain){
  let solids=[]
  for(let v of b.list){
   if(v.kind==='chart'&&!v.hasCache)warn('图表待核','没有可读的图表缓存',null,v)
   if(v.unknownImage)warn('图片待核','未取得嵌入图片数据',null,v)
   if(!v.position)continue
   const label=v.label||labelKind[v.kind]
   if(outside(v))warn('越界',label+' · '+boxText(v),null,v)
   const excess=overflow(v,b)
   if(excess)warn('文字溢出',label+' · '+excess+'，请目视核实',null,v)
   if(!['text','table','image','chart'].includes(v.kind)||!v.w||!v.h||v.rot||v.w*v.h>8200)continue
   for(let t of solids){
    const area=Math.max(0,Math.min(v.x+v.w,t.x+t.w)-Math.max(v.x,t.x))*Math.max(0,Math.min(v.y+v.h,t.y+t.h)-Math.max(v.y,t.y))
    if(area>.10*Math.min(t.w*t.h,v.w*v.h)&&warnings.length<100)warn('元素重叠',label+' 与 '+(t.label||labelKind[t.kind])+' · 覆盖较小元素的 '+Math.round(area/Math.min(t.w*t.h,v.w*v.h)*100)+'%，请确认是否有意叠放',null,v)
   }
   solids.push(v)
  }
 }
 r.changed=!!changes.length
 return r
}
