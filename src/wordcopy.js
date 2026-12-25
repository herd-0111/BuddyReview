// Apply only explicit same-paragraph replacements to a new DOCX.
// Offsets refer to the original concatenated w:t text, processed in reverse order.
async function wordCopy(){
 try{
  const d=tab.doc,{z,xml}=await unpack(await d.file.arrayBuffer()),path='word/document.xml',dom=await xml(path)
  const patches=tab.notes.filter(n=>n.kind==='replace'||n.kind==='remove').sort((a,b)=>b.start-a.start)
  if(!patches.length)throw Error('还没有指定替换或删除项。')
  if(one(dom,'ins')||one(dom,'del')||one(dom,'moveFrom')||one(dom,'moveTo'))throw Error('存在未接受的修订，暂不支持直接替换。')
  let pars=all(one(dom,'body'),'p')
  if(pars.length!==d.parts.length)throw Error('文档含复杂文本容器，请导出评审清单。')
  for(let n of patches){
   let part=d.parts.find(p=>p.start<=n.start&&p.end>=n.end)
   if(!part||/[\r\n]/.test(n.text)&&n.kind==='replace')throw Error('只支持段内纯文字替换，跨段修改请导出评审清单。')
   let p=pars[part.number-1],a=n.start-part.start,b=n.end-part.start
   if(['fldChar','instrText','br','tab','drawing','hyperlink','sdt'].some(k=>one(p,k))||txt(p).slice(a,b)!==n.quote)throw Error('选区包含特殊格式或域，请导出评审清单。')
   let pos=0,used=false
   for(let t of all(p,'t')){
    let v=t.textContent,end=pos+v.length
    if(end>a&&pos<b){
     t.textContent=v.slice(0,Math.max(0,a-pos))+(!used&&n.kind==='replace'?n.text:'')+v.slice(Math.max(0,b-pos))
     t.setAttributeNS('http://www.w3.org/XML/1998/namespace','xml:space','preserve');used=true
    }
    pos=end
   }
  }
  z.file(path,new XMLSerializer().serializeToString(dom))
  const blob=await z.generateAsync({type:'blob',compression:'DEFLATE',mimeType:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'})
  const file=new File([blob],d.name.replace(/\.docx$/i,'-指定替换.docx')),test=await parse(file)
  let expected=d.text
  for(let n of patches)expected=expected.slice(0,n.start)+(n.kind==='replace'?n.text:'')+expected.slice(n.end)
  if(test.text!==expected)throw Error('导出验证未通过，没有改动原文件。')
  closeDlg();download(file,file.name);toast('已按指定替换生成新文件，批注不会自动改写。')
 }catch(e){let error=el('p','danger',e.message);$('body').append(error)}
}
