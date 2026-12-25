function runPrototype(d){
 const wrapper=el('div','board webboard'),box=el('div','site'),surface=el('div','webview'),f=el('iframe'),tools=$('tools')
 let modeNow='play',scrollY=0
 const mobile=tab.phone,viewport=mobile?'手机':'桌面'
 box.style.width=mobile?'375px':'100%'
 const meta=()=>({viewport,width:f.clientWidth,height:f.clientHeight,scrollY,interactive:true,where:viewport+' · 交互态'})
 const draw=()=>{
  surface.querySelectorAll('.box').forEach(a=>a.remove())
  surface.classList.remove('drawing');surface.onpointerdown=surface.onpointermove=surface.onpointerup=surface.onpointercancel=null
  let notes=tab.notes.filter(n=>n.interactive&&n.viewport===viewport&&Math.abs(n.scrollY-scrollY)<3)
  regions(surface,notes,meta,modeNow==='region')
 }
 function toolbar(){
  tools.replaceChildren()
  for(let [key,name,ic] of [['play','操作原型','MousePointer2'],['component','组件批注','Inspect'],['region','区域圈选','ScanLine']]){
   tools.append(btn(ic,name,()=>{modeNow=key;toolbar();draw();f.contentWindow.postMessage({brMode:key},'*')},key===modeNow?'active':''))
  }
  tools.append(gap(),btn('ArrowLeft','退出交互',()=>{tab.live=false;body()},'border'))
 }
 toolbar();draw()
 f.setAttribute('sandbox','allow-scripts');f.title='交互预览'
 function inFrame(){
  let tool='play',last
  addEventListener('message',e=>{if(e.source===parent&&e.data?.brMode)tool=e.data.brMode})
  addEventListener('scroll',()=>parent.postMessage({br:'scroll',y:scrollY},'*'))
  addEventListener('mouseover',e=>{if(tool==='component'){last=e.target;last.style.outline='2px solid teal'}},true)
  addEventListener('mouseout',()=>{if(last)last.style.outline=''},true)
  addEventListener('submit',e=>e.preventDefault(),true)
  addEventListener('click',e=>{
   let a=e.target.closest('button,a,input,select,textarea,svg')||e.target
   if(a.closest('a'))e.preventDefault()
   if(tool!=='component')return
   e.preventDefault();e.stopImmediatePropagation()
   let r=a.getBoundingClientRect(),path=[]
   for(let x=a;x&&x!==document.body;x=x.parentElement){
    if(x.id){path.unshift('#'+CSS.escape(x.id));break}
    let peers=[...x.parentElement.children].filter(z=>z.localName===x.localName)
    path.unshift(x.localName+(peers.length>1?':nth-of-type('+(peers.indexOf(x)+1)+')':''))
   }
   parent.postMessage({br:'pick',selector:path.join(' > ')||'body',text:(a.textContent||a.localName).trim().slice(0,100),box:[r.x/innerWidth,r.y/innerHeight,r.width/innerWidth,r.height/innerHeight].map(v=>+(v*100).toFixed(1))},'*')
  },true)
 }
 const onMsg=e=>{
  if(e.source!==f.contentWindow||!f.isConnected)return
  let a=e.data
  if(a?.br==='scroll'&&Number.isFinite(a.y)){scrollY=a.y;draw();return}
  if(modeNow!=='component'||a?.br!=='pick'||$('modal').open||typeof a.selector!=='string'||typeof a.text!=='string'||!Array.isArray(a.box)||a.box.length!==4||!a.box.every(Number.isFinite))return
  editNote({...meta(),selector:a.selector.slice(0,350),quote:clipped(a.selector+' · '+a.text,180),box:a.box})
 }
 window.addEventListener('message',onMsg)
 cleanup=()=>{window.removeEventListener('message',onMsg);updateLive=null}
 updateLive=draw
 let html=document.createElement('template');html.innerHTML=d.text
 html.content.querySelectorAll('base,meta,iframe,frame,object,embed,link,script[src]').forEach(n=>n.remove())
 f.srcdoc='<!doctype html><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\'; style-src \'unsafe-inline\'; img-src data:; font-src data:; form-action \'none\'; base-uri \'none\'"><script>('+inFrame.toString()+')()<\/script>'+html.innerHTML
 surface.append(f);box.append(surface);wrapper.append(box);$('stage').append(wrapper)
 hint('先操作原型，再切换批注。交互状态只保留到退出本预览，批注请写明操作步骤。',viewport)
}
function askRun(d){
 dialog('运行自带脚本的原型？',[el('p','','仅用于你自己制作或信任的单文件 HTML。内嵌脚本将在隔离框架内运行，禁用外部依赖、表单提交和弹窗。请勿输入真实账号、口令或个人信息。')],[btn('','取消',closeDlg,'border'),btn('MousePointer2','打开交互预览',()=>{closeDlg();tab.live=true;body()},'primary')])
}
