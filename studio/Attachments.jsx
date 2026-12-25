import React,{useState,useRef} from 'react'
import {ImagePlus,X,Smile,ChevronLeft,ChevronRight,Trash2} from 'lucide-react'
import {uid} from './model'
import {allMedia,encodeMedia,stickers,stickerName} from './media'
import {Sticker} from './Sticker'
import './media.css'

export function Attachments({b,v,edit,row,answer,children,preview,wallpaper=false}){
 const [busy,B]=useState(false),[error,E]=useState(''),[open,O]=useState(false),[drag,D]=useState(false)
 const loading=useRef(false)
 const media=wallpaper?b.lockMedia||{}:row||answer||v.mobile
 const images=media.images||[]
 const change=fn=>edit(d=>{
   if(d.id!==b.id)return
   if(wallpaper){d.lockMedia??={};fn(d.lockMedia,d);return}
   const item=d.nodes.find(a=>a.id===v.id)
   if(!item?.mobile||item.kind!=='phone')return
   const dest=row?item.mobile.history?.find(r=>r.id===row.id):answer?item.choices.find(c=>c.id===answer.id):item.mobile
   if(dest)fn(dest,d)
 })
 const add=async(files,asSticker=false)=>{
   const selected=Array.from(files)
   if(!selected.length||loading.current)return
   if(wallpaper&&!asSticker&&selected.length>1){E('请选择一张锁屏壁纸。');return}
   if(!asSticker&&!wallpaper&&images.length+selected.length>9){E('每条最多 9 张图片，请减少选择。');return}
   B(true);loading.current=true;E('')
   try{
     const copies=[]
     for(const file of selected)copies.push({id:uid(),name:file.name.replace(/\.[^.]+$/,'')||'自定义表情',src:await encodeMedia(file,asSticker)})
     change((a,d)=>{
       if(!asSticker){
         if(wallpaper){a.images=[copies[0].src];return}
         if((a.images?.length||0)+copies.length<=9)a.images=[...(a.images||[]),...copies.map(x=>x.src)]
         return
       }
       d.stickers??=[]
       for(const copy of copies){
         const saved=d.stickers.find(s=>s.src===copy.src)
         if(!saved)d.stickers.push(copy)
         if(copy===copies[0])a.sticker=(saved||copy).id
       }
     })
     if(asSticker)O(selected.length>1)
     preview?.()
   }catch(e){E(e.name==='Error'?e.message:'图片无法读取，请检查文件是否完整。')}
   finally{B(false);loading.current=false}
 }
 const choose=id=>{change(a=>a.sticker=id);O(false);E('');preview?.()}
 const move=(i,j)=>change(a=>{a.images.splice(j,0,a.images.splice(i,1)[0])})
 const files=(asSticker=false)=><input type="file" aria-label={asSticker?'导入自定义表情包':'添加图片'} accept="image/jpeg,image/png,image/webp,image/gif" multiple hidden disabled={busy} onChange={e=>{add(e.target.files,asSticker);e.target.value=''}}/>
 const used=id=>b.lockMedia?.sticker===id||b.nodes.some(n=>allMedia(n).some(m=>m.sticker===id))
 const tile=id=><button type="button" key={id} aria-label={'使用表情包 '+stickerName(b,id)} title={stickerName(b,id)} aria-pressed={id===media.sticker} onClick={()=>choose(id)}><Sticker b={b} id={id}/></button>
 return <div className={'media-field'+(drag?' dragging':'')} tabIndex={0} onPaste={e=>{
  if(e.clipboardData.files.length){e.preventDefault();add(e.clipboardData.files)}
 }} onDragOver={e=>{if(e.dataTransfer.types.includes('Files')){e.preventDefault();D(true)}}} onDragLeave={e=>{if(!e.currentTarget.contains(e.relatedTarget))D(false)}} onDrop={e=>{D(false);if(e.dataTransfer.files.length){e.preventDefault();add(e.dataTransfer.files)}}}>
 {children}
 <div className="attachments">
 <div className="media-actions">
 <label><ImagePlus/>{busy?'导入中…':wallpaper?'选择壁纸':'添加图片'}{files()}</label>
 <button type="button" aria-expanded={open} onClick={()=>O(!open)}><Smile/>表情包</button>
 <small>{wallpaper?'一张壁纸和一个表情':images.length?images.length+' / 9':'可粘贴或拖入图片'}</small>
 </div>
 {error&&<small role="alert">{error}</small>}
 {(!!images.length||media.sticker)&&<div className="media-strip">
 {images.map((src,i)=><div key={i}>
  <img src={src} alt={'已添加 '+(i+1)}/>
  <button aria-label={'移除图片 '+(i+1)} onClick={()=>{change(a=>a.images.splice(i,1));E('')}}><X/></button>
  {images.length>1&&<span><button disabled={i===0} aria-label={'前移图片 '+(i+1)} onClick={()=>move(i,i-1)}><ChevronLeft/></button><button disabled={i===images.length-1} aria-label={'后移图片 '+(i+1)} onClick={()=>move(i,i+1)}><ChevronRight/></button></span>}
 </div>)}
 {media.sticker&&<div><Sticker b={b} id={media.sticker}/><button aria-label="移除表情包" onClick={()=>change(a=>delete a.sticker)}><X/></button></div>}
 </div>}
 {open&&<div className="sticker-drawer">
 <div className="media-actions"><b>潮汐小海豹</b><div className="grow"/><label>＋ 导入表情包{files(true)}</label></div>
 <div className="sticker-grid">{Object.keys(stickers).map(tile)}</div>
 {!!b.stickers?.length&&<><small>我的表情 · 本作品共用</small>
 <div className="sticker-grid">{b.stickers.map(s=><div key={s.id}>{tile(s.id)}<button title={used(s.id)?'仍有消息使用，先移除引用':'从作品移除'} disabled={used(s.id)} aria-label={'删除表情包 '+s.name} onClick={()=>edit(d=>d.stickers=d.stickers.filter(t=>t.id!==s.id))}><Trash2/></button></div>)}</div></>}
 <small>支持 JPG、PNG、WebP、GIF，动图限 5 MB。批量导入后自动选用第一张。</small>
 </div>}
 </div>
 </div>
}
