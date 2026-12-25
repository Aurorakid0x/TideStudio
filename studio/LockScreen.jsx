import React,{useState} from 'react'
import {LockKeyhole,MessageCircle,Camera,Newspaper} from 'lucide-react'
import {Gallery} from './Gallery'
import {Sticker} from './Sticker'
import {stamp,subject,sender} from './mobile'
import {phoneText} from './media'

export function LockScreen({b,time,headline,alerts,open}){
 const [zoom,Z]=useState(null)
 const skin=b.lockMedia||{}
 const date=stamp(time,b.dayZero)
 return <div className="lock-notices">
 {skin.images?.[0]&&<img src={skin.images[0]} alt="锁屏壁纸" className="wallpaper"/>}
 <div className="lock-face">
 <LockKeyhole/>
 <strong>{date.split(' ').at(-1)}</strong>
 <small>{headline||date.split(' ').slice(0,-1).join(' ')}</small>
 {skin.sticker&&<button className="lock-art" aria-label="查看锁屏表情包" onClick={()=>Z({sticker:skin.sticker})}><Sticker b={b} id={skin.sticker}/></button>}
 </div>
 {alerts.map(({node:a,sender:who,at},i)=>{
   const m=a.mobile,Icon=m.channel==='news'?Newspaper:m.channel==='moments'?Camera:MessageCircle
   return <div className="notice-card" key={a.id+'_'+i}>
     <button className="notice-main" disabled={!open} onClick={()=>open(a,who)}>
     <span><Icon/>{m.channel==='moments'?'朋友圈 · ':''}{subject(b,a,who)}{m.channel==='group'?' · '+sender(b,a,who):''}</span>
     <b>{m.channel==='news'?m.title:phoneText(a)}</b>
     <small>{m.displayTime||stamp(at??time,b.dayZero)}</small>
     </button>
     {m.images?.length>0&&<button className="lock-thumb" aria-label="查看通知图片" onClick={()=>Z({items:m.images,index:0})}><img src={m.images[0]} alt="通知配图"/>{m.images.length>1&&<em>+{m.images.length-1}</em>}</button>}
     {m.sticker&&<button className="lock-thumb" aria-label="查看通知表情包" onClick={()=>Z({sticker:m.sticker})}><Sticker b={b} id={m.sticker}/></button>}
   </div>
 })}
 {!alerts.length&&!open&&<p>为消息勾选「锁屏通知」即可在此预览。</p>}
 {open&&<button className="unlock" onClick={()=>open()}>打开手机 · 查看聊天记录</button>}
 <Gallery b={b} zoom={zoom} set={Z}/>
 </div>
}
