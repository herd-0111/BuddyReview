'use strict'
// Optional loopback-only renderer. The browser owns project history. The renderer
// gets the user's PPTX bytes, never a local path. No Office session is attached.
const fs=require('node:fs'),f=fs.promises,path=require('node:path'),os=require('node:os')
const http=require('node:http'),{execFile,spawn}=require('node:child_process')
const {pathToFileURL}=require('node:url'),run=require('node:util').promisify(execFile)
const Zip=require('./src/jszip.min.js'),win=process.platform==='win32'
const find=(names)=>names.find(x=>x&&fs.existsSync(x))
const onpath=(n)=>(process.env.PATH||'').split(path.delimiter).filter(Boolean).map(p=>path.join(p,n))
const office=find([process.env.BR_SOFFICE,...['ProgramFiles','ProgramFiles(x86)'].map(k=>process.env[k]&&path.join(process.env[k],'LibreOffice','program','soffice.com')),'/Applications/LibreOffice.app/Contents/MacOS/soffice',...onpath(win?'soffice.com':'soffice')])
const home=path.join(os.homedir(),'.cache','codex-runtimes','codex-primary-runtime','dependencies','native','poppler','Library','bin')
const poppler=find([process.env.BR_PDFTOPPM,...onpath(win?'pdftoppm.exe':'pdftoppm'),path.join(home,'pdftoppm.exe')])
const port=Number(process.env.BR_PORT||31870)
const origin='http://127.0.0.1:'+port
const active=new Set()
const max=25*1024*1024
async function render(data,n){
 if(!office||!poppler)throw Error('未检测到 LibreOffice 与 pdftoppm 的完整组合')
 if(!(n>=1&&n<=180&&Number.isInteger(n)))throw Error('无效页数')
 let z=await Zip.loadAsync(data)
 const files=Object.values(z.files)
 if(!z.file('ppt/presentation.xml')||files.length>5000||files.reduce((sum,x)=>sum+(x._data?.uncompressedSize||0),0)>104857600)throw Error('PPTX 结构异常或超限')
 for(const item of files){
  if(/vbaProject|activeX|\.bin$|externalLinks/i.test(item.name)&&!/^ppt\/printerSettings\/printerSettings\d+\.bin$/i.test(item.name))throw Error('含嵌入程序或外部数据，仅显示结构预览')
  if(item.name.endsWith('.rels')){
   const xml=await item.async('string')
   if(/<!DOCTYPE|<!ENTITY|TargetMode\s*=\s*["']External|Target\s*=\s*["'](?:[A-Za-z]+:|\/\/|\\\\)/i.test(xml))throw Error('含外部引用，未发送给 Office')
  }
 }
 const parent=await f.realpath(os.tmpdir()),dir=await f.mkdtemp(path.join(parent,'br05-'))
 active.add(dir)
 try{
  const input=path.join(dir,'input.pptx')
  await f.writeFile(input,data,{flag:'wx'})
  const profile=pathToFileURL(path.join(dir,'lo')).href
  const opts={cwd:dir,windowsHide:true,timeout:155000,maxBuffer:1048576}
  await run(office,['-env:UserInstallation='+profile,'--headless','--norestore','--nologo','--nodefault','--convert-to','pdf:impress_pdf_Export:{"ExportHiddenSlides":{"type":"boolean","value":"true"}}','--outdir',dir,input],opts)
  await run(poppler,['-scale-to','1550','-jpeg','-jpegopt','quality=88',path.join(dir,'input.pdf'),path.join(dir,'slide')],opts)
  const pages=(await f.readdir(dir)).filter(p=>/^slide-\d+\.jpg$/.test(p)).sort((a,b)=>a.localeCompare(b,'en',{numeric:true}))
  if(pages.length!==n)throw Error('实际渲染页数不一致，已停用渲染图')
  const result=[];let size=0
  for(const name of pages){
   const b=await f.readFile(path.join(dir,name));size+=b.length
   if(size>85*1024*1024)throw Error('渲染结果超限')
   result.push('data:image/jpeg;base64,'+b.toString('base64'))
  }
  return result
 }finally{
  // Remove only the exact private directory made by this request.
  if(active.delete(dir)&&path.dirname(dir)===parent&&/^br05-[A-Za-z0-9]{6}$/.test(path.basename(dir))&&await f.realpath(dir)===dir){
   await f.rm(dir,{recursive:true,force:true,maxRetries:4,retryDelay:350}).catch(()=>console.warn('临时目录被占用，可稍后清理',dir))
  }
 }
}
let busy=0
const server=http.createServer(async(req,res)=>{
 const reply=(status,body,type='application/json;charset=utf-8')=>{
  res.writeHead(status,{'Content-Type':type,'Cache-Control':'no-store','Cross-Origin-Resource-Policy':'same-origin','X-Content-Type-Options':'nosniff','Content-Security-Policy':"frame-ancestors 'none'; object-src 'none'; base-uri 'none'; connect-src 'self'",'Referrer-Policy':'no-referrer'})
  res.end(Buffer.isBuffer(body)?body:JSON.stringify(body))
 }
 if(req.headers.host!==origin.slice(7))return reply(403,{})
 const u=new URL(req.url,origin)
 if(req.method==='GET'&&u.pathname==='/')return reply(200,fs.readFileSync(path.join(__dirname,'review.html')),'text/html;charset=utf-8')
 if(req.method==='GET'&&u.pathname==='/office')return reply(200,{ready:!!(office&&poppler),engine:'LibreOffice',missing:[!office&&'LibreOffice',!poppler&&'pdftoppm'].filter(Boolean)})
 if(req.method!=='POST'||u.pathname!=='/render'||req.headers.origin!==origin||req.headers['content-type']!=='application/octet-stream'||req.headers['x-br']!=='0.8')return reply(403,{})
 if(busy>=2)return reply(429,{error:'本机正在渲染其他稿件，请稍后重试'})
 busy++
 try{
  let data=[],bytes=0
  for await(const part of req){bytes+=part.length;if(bytes>max)throw Error('超过 25 MB');data.push(part)}
  reply(200,{images:await render(Buffer.concat(data),Number(u.searchParams.get('n')))})
 }catch(err){reply(422,{error:/^[\u4e00-\u9fa5]/.test(err.message)?err.message.split('\n')[0]:'Office 渲染失败或超时'})}
 finally{busy--}
})
server.on('error',e=>{console.error(e.code==='EADDRINUSE'?'端口被占用。若已启动，请使用原窗口。':e.message);process.exitCode=1})
module.exports=server
server.listen(port,'127.0.0.1',()=>{
 console.log('BuddyReview 0.8',origin,office&&poppler?'LibreOffice 可用':'内容预览模式','\n保持窗口开启，按 Ctrl+C 结束。')
 if(!process.env.BR_NO_OPEN){
  const [cmd,...args]=win?['rundll32.exe','url.dll,FileProtocolHandler',origin+'/']: [process.platform==='darwin'?'open':'xdg-open',origin+'/']
  spawn(cmd,args,{stdio:'ignore',windowsHide:true}).on('error',()=>{}).unref()
 }
})
