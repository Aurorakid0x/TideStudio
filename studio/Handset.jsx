import {Gallery} from './Gallery'
import {Sticker} from './Sticker'
import {hasMedia,phoneText,answerText,mediaLabel,stickerName} from './media'
import React,{useState,useEffect,useRef} from 'react'
import {MessageCircle,Contact,Camera,Newspaper,ChevronLeft,Wifi,BatteryFull,Users} from 'lucide-react'
import {automatic,isLike,subject,sender,stamp,thread} from './mobile'
import {condition,describe,byKey,catalog} from './rules'
import './phone.css'

const tabs=[['chats','微信',MessageCircle],['contacts','联系人',Contact],['moments','朋友圈',Camera],['news','新闻',Newspaper]]
export function Handset({b,posts,time,reply,focus='',disabled=false,available=[],send,read,values,dismiss,highlight}){
 const [view,V]=useState(focus||'chats')
 const ref=useRef()
 const mode=view.includes(':')?'chats':view, inChat=view!==mode
 const items=posts.map((p,index)=>{
   const n=b.nodes.find(a=>a.id===p.node)
   return {...p,index,n,key:thread(n,p.sender),who:sender(b,n,p.sender),title:subject(b,n,p.sender)}
 })
 const chats=[...new Map(items.slice().reverse().filter(m=>m.key.includes(':')).map(m=>[m.key,m.title])).keys()]
 const current=items.filter(m=>m.key===view)
 const prompts=available.map(a=>({...a,n:b.nodes.find(v=>v.id===a.id)})).filter(a=>thread(a.n,a.n.speaker)===view)
 const [zoom,Z]=useState(null)
 const media=m=>hasMedia(m)?<section className="media-content">
 {m.images?.length>0&&<div className="pics">{m.images.map((src,i)=><button key={i} onClick={()=>Z({items:m.images,index:i})}><img alt={'配图 '+(i+1)} src={src}/></button>)}</div>}
 {m.sticker&&<button className="sent-sticker" aria-label={'查看表情包 '+stickerName(b,m.sticker)} onClick={()=>Z({sticker:m.sticker})}><Sticker b={b} id={m.sticker}/></button>}
 </section>:null
 const mine=(text,m,time)=><div className="my-answer">{time&&<small>我 · {time}</small>}{text&&<div>{text}</div>}{media(m)}</div>
 const received=(text,m)=><>{(text||!hasMedia(m))&&<div className="bubble">{text||'消息内容…'}</div>}{media(m)}</>
 const actions=prompts.length>0&&<div className="send-list">
 <b>{view==='moments'?'发布我的动态':'主动发消息'}</b>
 {prompts.map(({id,n,blocked})=><div key={id}>{media(n.mobile)}
 <button disabled={disabled||blocked} onClick={()=>send(id)}>{n.line||(view==='moments'?'发布':'发送')+(n.mobile.images?.length?'图片':'表情包')}{blocked?' · '+(n.choices[0].why||'条件不足'):' →'}</button></div>)}</div>
 const map=byKey(catalog(b))
 const name=inChat?(current[0]?.title||b.actors.find(a=>'dm:'+a.id===view)?.name||b.groups.find(a=>'group:'+a.id===view)?.name):tabs.find(a=>a[0]===mode)?.[1]
 useEffect(()=>{if(focus)V(focus)},[focus])
 useEffect(()=>{if(ref.current)ref.current.scrollTop=inChat?ref.current.scrollHeight:0},[view,posts.length,posts.filter(m=>m.reply!==null).length])
 useEffect(()=>{
   if(!highlight||!ref.current)return
   const id=highlight.answer||highlight.row||highlight.id
   const el=Array.from(ref.current.querySelectorAll('[data-media]')).find(x=>x.dataset.media===id)
   if(el){
     const box=ref.current.getBoundingClientRect(),rect=el.getBoundingClientRect()
     ref.current.scrollTop+=rect.top-box.top+(rect.height-box.height)/2
   }
 },[highlight])
 const receipts=useRef(null)
 receipts.current=read
 useEffect(()=>{
   if(!inChat||!read||disabled||zoom)return
   const observer=new IntersectionObserver(entries=>{
     const seen=entries.filter(e=>e.isIntersecting&&(e.intersectionRatio>=0.65||e.intersectionRect.height>=(e.rootBounds?.height??Infinity)*0.85))
     if(!seen.length)return
     seen.forEach(e=>observer.unobserve(e.target))
     receipts.current?.(seen.map(e=>({node:e.target.dataset.source,row:+e.target.dataset.row})))
   },{root:ref.current,threshold:[0,.25,.5,.65,.8,1]})
   ref.current.querySelectorAll('[data-source]').forEach(el=>observer.observe(el))
   return ()=>observer.disconnect()
 },[view,posts.length,disabled,!!read,!!zoom])
 const avatar=(text,group=false)=><span className={'face '+(group?'collective':'')}>{group?<Users/>:text?.slice(0,1)}</span>
 const replies=m=>{
   if(m.n.mobile.mode==='outbound')return null
   const answer=m.n.choices[m.reply]
   const answered=answer&&mine(answer.text,answer,stamp(m.repliedAt,b.dayZero))
   return <div className="reply-list">{m.followups?.map((r,i)=><React.Fragment key={i}>{mine(r.text,m.n.choices[r.option],stamp(r.at,b.dayZero))}</React.Fragment>)}{answered}{m.n.choices.map((c,i)=>{
     if(automatic(c))return null
     const like=isLike(m.n,c)
     if(like?m.liked:m.reply!==null)return null
     const locked=m.locks?.[i]
     if(locked&&c.hidden)return null
     if(c.defer)return <button key={c.id} disabled={disabled||locked||!dismiss} onClick={dismiss}>{c.text}</button>
     return <div key={c.id} className="reply-action" data-media={c.id}>{media(c)}<button disabled={disabled||locked||!reply} onClick={()=>reply({index:m.index,option:i})}>
     {like?'♡ ':m.n.mobile.channel==='moments'?'评论 · ':''}{c.text||mediaLabel(c)||'回复'}{locked?' · '+(c.why||describe(condition(c),map)):''}</button></div>
   })}</div>
 }
 const quote=m=>{
   const parent=items.find(a=>a.node===m.n.mobile.anchor)
   if(!parent)return null
   if(m.n.mobile.afterAction==='reply'&&parent.reply!==null)return '我：'+answerText(parent.n.choices[parent.reply])
   return parent.who+'：'+phoneText(parent.n)
 }
 const date=m=>m.n.mobile.displayTime||stamp(m.at,b.dayZero)
 const history=m=>(m.n.mobile.history||[]).map((r,i)=><div key={m.index+'_'+i} className="post" data-media={r.id}>
   {r.time&&<small>{r.time}</small>}
   <div data-source={r.readKey&&!values?.[r.readKey]?m.node:undefined} data-row={i}>
    {r.who==='我'?mine(r.text,r):<div className="message-line">{avatar(r.who||m.who)}<div>{r.who&&r.who!==m.who&&<small>{r.who}</small>}{received(r.text,r)}</div></div>}
   </div>
 </div>)
 const message=m=>m.n.mobile.mode==='outbound'||m.n.mobile.fromPlayer&&m.n.mobile.channel==='dm'?<div data-media={m.node}>{mine(m.n.line,m.n.mobile,date(m))}{m.n.mobile.fromPlayer&&replies(m)}</div>:<div className="post" key={m.index} data-media={m.node}>
   <small>{date(m)}</small>
   <div className="message-line">{avatar(m.who)}<div>{m.n.mobile.channel==='group'&&<small>{m.who}</small>}
   {m.n.mobile.mode==='after'&&m.n.mobile.quote&&<div className="quoted">{quote(m)}</div>}
   {received(m.n.line,m.n.mobile)}</div></div>
   {replies(m)}</div>
 return <div className="handset">
  <Gallery b={b} zoom={zoom} set={Z}/>
  <div className="statusline"><b>{stamp(time).split(' ').at(-1)}</b><i/><Wifi/><BatteryFull/></div>
  <div className="screen-head">{inChat&&<button aria-label="返回微信" onClick={()=>V('chats')}><ChevronLeft/></button>}<strong>{name}</strong></div>
  <div ref={ref} className={'phone-body '+mode+(inChat?' conversation':'')}>
   {view==='chats'&&chats.map(key=>{
     const rows=items.filter(a=>a.key===key),m=rows.at(-1)
     const pending=rows.filter(a=>a.n.mobile.mode!=='outbound'&&a.reply===null&&a.n.choices.some(c=>!automatic(c))).length
     return <button className="contact" key={key} onClick={()=>V(key)}>{avatar(m.title,key.startsWith('group:'))}
       <div><b>{m.title}</b><small>{m.reply!==null?'我：'+answerText(m.n.choices[m.reply]):(m.n.mobile.fromPlayer||m.n.mobile.mode==='outbound'?'我：':key.startsWith('group:')?m.who+'：':'')+phoneText(m.n)}</small></div>
       {pending>0&&<i>{pending}</i>}</button>
   })}
   {view==='contacts'&&<>
    <small>群聊 · {b.groups.length}</small>
    {b.groups.map(g=><button className="contact" key={g.id} onClick={()=>V('group:'+g.id)}>{avatar(g.name,true)}{g.name} ({g.members.length+1})</button>)}
    <small>联系人 · {b.actors.length}</small>
    {b.actors.map(a=><button className="contact" key={a.id} onClick={()=>V('dm:'+a.id)}>{avatar(a.name)}{a.name}{available.some(x=>b.nodes.find(t=>t.id===x.id)?.speaker===a.id)&&<small>可发消息</small>}</button>)}
   </>}
   {inChat&&current.map(m=><React.Fragment key={m.index}>{history(m)}{message(m)}</React.Fragment>)}
   {view==='moments'&&current.filter(a=>a.n.mobile.mode!=='after').slice().reverse().map(m=>{
    const responses=current.filter(x=>x.n.mobile.mode==='after'&&x.n.mobile.anchor===m.node)
    const likes=responses.filter(x=>x.n.mobile.reaction==='like').map(x=>x.who)
    if(m.liked)likes.push('我')
    return <div className="feed-post" key={m.index} data-media={m.node}>
    <div className="message-line">{avatar(m.who)}<div><b>{m.who}</b><div>{m.n.line}</div>{media(m.n.mobile)}<small>{date(m)}</small></div></div>
    {m.n.mobile.discussion&&<div className="social-text">{m.n.mobile.discussion}</div>}
    {!!likes.length&&<div className="social-text">♥ {likes.join('、')}</div>}
    {responses.filter(x=>x.n.mobile.reaction!=='like').map(x=><div className="social-text" key={x.index} data-media={x.node}><b>{x.who}</b>：{x.n.line}{media(x.n.mobile)}{replies(x)}</div>)}
    {replies(m)}</div>})}
   {actions}
   {view==='news'&&current.slice().reverse().map(m=><div className="feed-post" key={m.index}>
    <b>{m.n.mobile.title||'新闻标题'}</b><small>{m.who}　{date(m)}</small>
    {m.n.mobile.displayTime?<details className="news-detail"><summary>阅读全文</summary><div>{m.n.line}</div>{m.n.mobile.discussion&&<div className="social-text">{m.n.mobile.discussion}</div>}</details>:<div>{m.n.line||'新闻正文…'}</div>}{replies(m)}</div>)}
   {(view==='chats'?!chats.length:view!=='contacts'&&!current.length)&&!prompts.length&&<div className="empty-feed">{inChat?'暂无聊天记录':'暂无更新'}</div>}
  </div>
  <div className="phone-tabs">{tabs.map(([id,t,Icon])=><button key={id} className={mode===id?'here':''} onClick={()=>V(id)}><Icon/>{t}
    {mode!==id&&items.some(p=>(id==='chats'?p.key.includes(':'):p.key===id)&&p.n.mobile.mode!=='outbound'&&p.n.choices.some(c=>!automatic(c)&&(!isLike(p.n,c)||!p.liked))&&p.reply===null)&&<i/>}</button>)}</div>
 </div>
}
