import React,{useState,useEffect,useRef} from 'react'
import {MessageCircle,Contact,Camera,Newspaper,ChevronLeft,Wifi,BatteryFull,Users} from 'lucide-react'
import {subject,sender,stamp,thread} from './mobile'
import {condition,describe,byKey,catalog} from './rules'
import './phone.css'

const tabs=[['chats','微信',MessageCircle],['contacts','联系人',Contact],['moments','朋友圈',Camera],['news','新闻',Newspaper]]
export function Handset({b,posts,time,reply,focus='',disabled=false}){
 const [view,V]=useState(focus||'chats')
 const ref=useRef()
 const mode=view.includes(':')?'chats':view, inChat=view!==mode
 const items=posts.map((p,index)=>{
   const n=b.nodes.find(a=>a.id===p.node)
   return {...p,index,n,key:thread(n,p.sender),who:sender(b,n,p.sender),title:subject(b,n,p.sender)}
 })
 const chats=[...new Map(items.slice().reverse().filter(m=>m.key.includes(':')).map(m=>[m.key,m.title])).keys()]
 const current=items.filter(m=>m.key===view)
 const map=byKey(catalog(b))
 const name=inChat?(current[0]?.title||b.actors.find(a=>'dm:'+a.id===view)?.name||b.groups.find(a=>'group:'+a.id===view)?.name):tabs.find(a=>a[0]===mode)?.[1]
 useEffect(()=>{if(focus)V(focus)},[focus])
 useEffect(()=>{if(ref.current)ref.current.scrollTop=inChat?ref.current.scrollHeight:0},[view,posts.length,posts.filter(m=>m.reply!==null).length])
 const avatar=(text,group=false)=><span className={'face '+(group?'collective':'')}>{group?<Users/>:text?.slice(0,1)}</span>
 const replies=m=>{
   if(m.reply!==null)return <div className="my-answer"><small>我 · {stamp(m.repliedAt)}</small><div>{m.n.choices[m.reply]?.text}</div></div>
   return <div className="reply-list">{m.n.choices.map((c,i)=>{
     const locked=m.locks?.[i]
     if(locked&&c.hidden)return null
     return <button key={c.id} disabled={disabled||locked||!reply} onClick={()=>reply({index:m.index,option:i})}>
     {c.text||'回复'}{locked?' · '+(c.why||describe(condition(c),map)):''}</button>
   })}</div>
 }
 const message=(m)=><div className="post" key={m.index}>
   <small>{stamp(m.at)}</small>
   <div className="message-line">{avatar(m.who)}<div>{m.n.mobile.channel==='group'&&<small>{m.who}</small>}
   <div className="bubble">{m.n.line||'消息内容…'}</div></div></div>
   {replies(m)}</div>
 return <div className="handset">
  <div className="statusline"><b>{stamp(time).split(' ').at(-1)}</b><i/><Wifi/><BatteryFull/></div>
  <div className="screen-head">{inChat&&<button aria-label="返回微信" onClick={()=>V('chats')}><ChevronLeft/></button>}<strong>{name}</strong></div>
  <div ref={ref} className={'phone-body '+mode+(inChat?' conversation':'')}>
   {view==='chats'&&chats.map(key=>{
     const rows=items.filter(a=>a.key===key),m=rows.at(-1)
     const pending=rows.filter(a=>a.reply===null&&a.n.choices.length).length
     return <button className="contact" key={key} onClick={()=>V(key)}>{avatar(m.title,key.startsWith('group:'))}
       <div><b>{m.title}</b><small>{m.reply!==null?'我：'+m.n.choices[m.reply]?.text:(key.startsWith('group:')?m.who+'：':'')+m.n.line}</small></div>
       {pending>0&&<i>{pending}</i>}</button>
   })}
   {view==='contacts'&&<>
    <small>群聊 · {b.groups.length}</small>
    {b.groups.map(g=><button className="contact" key={g.id} onClick={()=>V('group:'+g.id)}>{avatar(g.name,true)}{g.name} ({g.members.length+1})</button>)}
    <small>联系人 · {b.actors.length}</small>
    {b.actors.map(a=><button className="contact" key={a.id} onClick={()=>V('dm:'+a.id)}>{avatar(a.name)}{a.name}</button>)}
   </>}
   {inChat&&current.map(message)}
   {view==='moments'&&current.slice().reverse().map(m=><div className="feed-post" key={m.index}>
    <div className="message-line">{avatar(m.who)}<div><b>{m.who}</b><div>{m.n.line||'分享新动态…'}</div><small>{stamp(m.at)}</small></div></div>{replies(m)}</div>)}
   {view==='news'&&current.slice().reverse().map(m=><div className="feed-post" key={m.index}>
    <b>{m.n.mobile.title||'新闻标题'}</b><small>{m.who}　{stamp(m.at)}</small><div>{m.n.line||'新闻正文…'}</div>{replies(m)}</div>)}
   {(view==='chats'?!chats.length:view!=='contacts'&&!current.length)&&<div className="empty-feed">{inChat?'暂无聊天记录':'暂无更新'}</div>}
  </div>
  <div className="phone-tabs">{tabs.map(([id,t,Icon])=><button key={id} className={mode===id?'here':''} onClick={()=>V(id)}><Icon/>{t}
    {mode!==id&&items.some(p=>(id==='chats'?p.key.includes(':'):p.key===id)&&p.n.choices.length&&p.reply===null)&&<i/>}</button>)}</div>
 </div>
}
