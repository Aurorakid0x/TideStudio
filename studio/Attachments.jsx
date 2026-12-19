import React,{useState} from 'react'
import {ImagePlus,X} from 'lucide-react'

async function encode(file){
 if(!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error()
 const bitmap=await createImageBitmap(file)
 try{
  const canvas=document.createElement('canvas')
  const scale=Math.min(1,1024/Math.max(bitmap.width,bitmap.height))
  canvas.width=Math.max(1,Math.round(bitmap.width*scale))
  canvas.height=Math.max(1,Math.round(bitmap.height*scale))
  canvas.getContext('2d').drawImage(bitmap,0,0,canvas.width,canvas.height)
  return canvas.toDataURL('image/webp',0.82)
 }finally{bitmap.close()}
}
export function Attachments({v,edit}){
 const [busy,B]=useState(false),[error,E]=useState('')
 const images=v.mobile.images||[]
 const add=async e=>{
  const selected=Array.from(e.target.files)
  e.target.value=''
  if(!selected.length)return
  if(images.length+selected.length>9){E('每条动态最多 9 张图片');return}
  B(true);E('')
  try{
   const copies=[]
   for(const file of selected)copies.push(await encode(file))
   edit(d=>{
    const item=d.nodes.find(a=>a.id===v.id)
    if(item?.mobile)item.mobile.images=[...(item.mobile.images||[]),...copies]
   })
  }catch{E('图片读取失败，请换用 JPG、PNG 或 WebP 文件。')}
  finally{B(false)}
 }
 return <div className="attachments">
  <div className="flex wrap">{images.map((src,i)=><div key={i}><img src={src} alt={'已添加 '+(i+1)}/><button aria-label={'移除图片 '+(i+1)} onClick={()=>edit(d=>d.nodes.find(n=>n.id===v.id).mobile.images.splice(i,1))}><X/></button></div>)}
  <label><ImagePlus/>{busy?'正在导入…':'添加图片'}<input type="file" accept="image/jpeg,image/png,image/webp" multiple hidden disabled={busy} onChange={add}/></label></div>
  <small>{error||'最多 9 张，长边缩至 1024 像素以内，随作品备份。'}</small>
 </div>
}
