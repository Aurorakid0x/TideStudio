import React,{useEffect} from 'react'
import {Sticker} from './Sticker'

export function Gallery({b,zoom,set:Z}){
 useEffect(()=>{
   if(!zoom)return
   const key=e=>{
     if(e.key==='Escape'){e.stopImmediatePropagation();Z(null)}
     if(zoom.items&&(e.key==='ArrowLeft'||e.key==='ArrowRight')){
       e.preventDefault()
       Z(z=>({...z,index:(z.index+(e.key==='ArrowLeft'?-1:1)+z.items.length)%z.items.length}))
     }
   }
   window.addEventListener('keydown',key,true)
   return ()=>window.removeEventListener('keydown',key,true)
 },[zoom,Z])

 return <>  {zoom&&<div className="photo-zoom">
   <button className="zoom-close" aria-label="关闭大图" onClick={()=>Z(null)}>{zoom.sticker?<Sticker b={b} id={zoom.sticker}/>:<img src={zoom.items[zoom.index]} alt="查看配图"/>}</button>
   {zoom.items?.length>1&&<div><button aria-label="上一张" onClick={()=>Z({...zoom,index:(zoom.index+zoom.items.length-1)%zoom.items.length})}>‹</button>{zoom.index+1} / {zoom.items.length}<button aria-label="下一张" onClick={()=>Z({...zoom,index:(zoom.index+1)%zoom.items.length})}>›</button></div>}
  </div>}
</>
}
