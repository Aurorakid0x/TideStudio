import {LockScreen} from './LockScreen'
import {phoneText} from './media'
import {SkipTime} from './Timeline'
import React,{useRef,useEffect,useState} from 'react'
import {Undo2,Play,MapPin} from 'lucide-react'
import {indexPlaces} from './placeTree'
import {StateGrid} from './Logic'
import {catalog,byKey,condition,describe} from './rules'
import {advance,startSession} from './sim'
import {Handset} from './Handset'
import {asTime,stamp,thread} from './mobile'
import {label} from './model'
export function Preview({b,start,locate}){
 const [history,H]=useState(()=>[advance(b,startSession(b,start))])
 const [patch,P]=useState({})
 const [seed,S]=useState({})
 const [phone,showPhone]=useState(false)
 const [requiredView,resetView]=useState(0)
 const [target,T]=useState('')
 const [showLock,lock]=useState(false)
 const [opened,openAt]=useState(null)
 const [debug,D]=useState(!b.nodes.find(x=>x.id===start)?.lockScreen)
 const s=history.at(-1)
 const n=b.nodes.find(x=>x.id===s.id)
 const compose=n?.kind==='phone'&&n.mobile.mode==='outbound'&&!s.error
 const required=s.pending!=null||compose
 const focusPost=s.pending!=null?s.inbox[s.pending]:s.inbox.at(-1)
 const lockOpening=!!b.nodes.find(a=>a.id===b.start)?.lockScreen
 const locked=lockOpening&&n?.id===b.start
 const openNotice=(a,who)=>{
   T(a?thread(a,who):'chats')
   openAt(a?{id:a.id}:null)
   showPhone(true);lock(false)
 }
 const focus=!required&&target?target:compose?thread(n,n.speaker):focusPost?thread(b.nodes.find(t=>t.id===focusPost.node),focusPost.sender):''
 const alerts=s.inbox.map(p=>({...p,node:b.nodes.find(a=>a.id===p.node)})).filter(p=>p.node.mobile.notify&&p.node.mobile.mode!=='outbound').reverse()
 const hasPhone=b.nodes.some(a=>a.kind==='phone')
 const fields=catalog(b),map=byKey(fields),{paths}=indexPlaces(b.places)
 const end=useRef(null),log=useRef(null)
 useEffect(()=>{if(!locked)end.current?.scrollIntoView({block:'nearest'});if(log.current)log.current.scrollTop=log.current.scrollHeight},[history,debug])
 const step=opts=>{
   const result=advance(b,s,opts)
   T(opts.reply||opts.send?target:'');openAt(null);lock(false)
   if(opts.reply||opts.send){
     const automatic=result.inbox.slice(s.inbox.length).some(post=>b.nodes.find(a=>a.id===post.node)?.mobile.mode==='flow')
     showPhone(automatic||!!opts.send&&!result.error&&result.messages.length===s.messages.length||(!required&&result.messages.length===s.messages.length))
   }
   H([...history.slice(-59),result]);P({})
 }
 const restart=(base=seed)=>{openAt(null);lock(false);T('');showPhone(false);S(base);H([advance(b,startSession(b,start),{patch:base})]);P({})}
 const markRead=read=>{
   H(prev=>{
     const s=prev.at(-1)
     const result=advance(b,s,{read})
     return [...prev.slice(0,-1),result]
   })
 }
 const dirty=Object.keys(patch).length>0
 const remaining=s.due===null?0:Math.max(0,s.due-(s.values.day*1440+s.values.hour*60+s.values.minute))
 let previousPlace=''
 const summary=fields.filter(f=>b.actors.some(a=>a.id===f.id)||b.vars.some(a=>a.id===f.id)||f.section==='主角特质')
 return <div className={'sim '+(debug?'debug':'')}>
 <div className="sim-top flex wrap">
 <button disabled={history.length<2} onClick={()=>{lock(false);openAt(null);H(history.slice(0,-1));P({})}}><Undo2/>上一步</button>
 <button onClick={()=>restart()}>重玩</button><button onClick={()=>D(!debug)} disabled={dirty}>{debug?'隐藏调试':'显示调试'}</button>
 {hasPhone&&<><button disabled={required} className={required||phone?'chosen':''} onClick={()=>{openAt(null);lock(false);T(locked?'chats':'');showPhone(!phone)}}>{required?'等待回复':phone?'返回剧情':'手机'} · {s.inbox.length}</button>
 </>}
 {!locked&&!required&&(hasPhone||b.lockMedia)&&<button onClick={()=>{showPhone(false);lock(!showLock)}}>{showLock?'返回剧情':'查看锁屏'}</button>}
 {n&&locate&&<button onClick={()=>locate(n.id)}>回到这段编辑</button>}
 <div className="grow"/><small>{b.dayZero?stamp(asTime(s.values),b.dayZero).split(' ').slice(0,-1).join(' '):'第 '+s.values.day+' 天'} · {String(s.values.hour).padStart(2,'0')}:{String(s.values.minute).padStart(2,'0')} · {s.values.weather}</small>
 {debug&&<SkipTime values={s.values} {...{b,step,dirty}}/>}
 </div>
 {phone||required?<div className="sim-phone">
 {required&&<button onClick={()=>resetView(x=>x+1)}>定位待回复 · {n?.name}</button>}
 {s.pending!=null&&s.inbox[s.pending].locks.every(Boolean)&&<small className="danger">没有可用的回复，请调整状态或回退。</small>}
 {locked&&n.choices.length===1&&<button className="primary" disabled={dirty||s.locks[0]} onClick={()=>{showPhone(false);step({pick:0})}}>{n.choices[0].text}</button>}
 <Handset highlight={opened} dismiss={required?null:()=>showPhone(false)} values={s.values} read={markRead} key={requiredView} b={b} posts={s.inbox} time={asTime(s.values)} focus={focus} disabled={dirty} available={s.available} send={send=>step({send})} reply={reply=>step({reply})}/>
 {required&&<button onClick={()=>showPhone(!phone)}>{phone?'收起记录':'查看剧情记录'}</button>}
 {required&&phone&&<div>{s.messages.slice(-5).map((x,i)=><p key={i}>{x.text}</p>)}</div>}
 </div>:showLock?<div className="sim-chat"><LockScreen b={b} alerts={alerts} time={asTime(s.values)} open={openNotice}/></div>:<div className="sim-chat">
 {!locked&&hasPhone&&s.available.length>0&&<button className="mobile-banner" onClick={()=>showPhone(true)}>打开手机 · 联系人或朋友圈有 {s.available.length} 条可选内容</button>}
 {locked&&<LockScreen b={b} alerts={alerts} time={asTime(s.values)} headline={n.line} open={openNotice}/>}
 {s.messages.map((m,i)=>{
 if(locked||m.node===b.start&&lockOpening)return null
 if(m.type!=='speech'&&m.type!=='response')return <div key={i} className={'msg '+m.type}>{m.text}</div>
 const v=b.nodes.find(a=>a.id===m.node)
 const newPlace=v.place&&previousPlace!==v.place
 if(v.place)previousPlace=v.place
 return <div key={i}>{newPlace&&<div className="spot"><MapPin/>{paths.get(v.place)}</div>}{v.speaker&&<small>{b.actors.find(a=>a.id===v.speaker)?.name}　{v.mood}</small>}{v.stage&&m.type==='speech'&&<p>〔{v.stage}〕</p>}<article className={v.speaker?'':'title-card'}>{m.text||'…'}</article></div>
 })}
 {!locked&&hasPhone&&s.inbox.length>0&&(!lockOpening||s.inbox.at(-1).at!==s.inbox[0].at)&&<button className="mobile-banner" onClick={()=>showPhone(true)}>手机 · 最新消息　{phoneText(b.nodes.find(t=>t.id===s.inbox.at(-1).node)).slice(0,30)}</button>}
 {s.error?<p className="danger">{s.error}</p>:n?.kind==='wait'?<div className="msg npc">{n.until?'等待 · '+describe(n.until,map):n.waitAt?'等到 '+stamp(asTime(n.waitAt),b.dayZero):'还需 '+remaining+' 分钟'}<div className="flex"><button disabled={dirty} onClick={()=>step({minutes:remaining||1})}>{remaining?'等到时间':'推进 1 分钟'}</button><button disabled={dirty} onClick={()=>step({minutes:60})}>推进 1 小时</button></div></div>:<>
 {n?.choices.map((c,i)=>s.locks[i]&&c.hidden?null:<button className="option" key={c.id} disabled={s.locks[i]||dirty} onClick={()=>step({pick:i})}>{c.text||'继续'}{s.locks[i]&&' · '+(c.why||'需要 '+describe(condition(c),map))}</button>)}
 {!n?.choices.length?(s.stack.length?<button onClick={()=>step({resume:true})}>返回原剧情</button>:<p>本次剧情结束</p>):s.locks.every(Boolean)&&<p className="danger">所有选项都被锁定，请回退或修改状态。</p>}</>}
 {dirty&&<p>有临时改动，请先应用或重新演算。</p>}
 <div ref={end}/></div>}
 {debug&&<div className="sim-side">
 <b>实时状态</b><small>　只影响本次试玩</small>
 <div className="sim-stats">{summary.map(f=><span key={f.id}>{f.name} <em>{s.values[f.id]}</em></span>)}</div>
 <StateGrid live b={b} values={{...s.values,...patch}} change={(f,v)=>P({...patch,[f.id]:v})}/>
 <div className="flex wrap"><button className="primary" disabled={!dirty} onClick={()=>step({patch})}>应用到当前</button>
 <button onClick={()=>restart({...seed,...patch})}><Play/>按改动从头演算</button>
 {dirty&&<button onClick={()=>P({})}>取消</button>}</div>
 <small>从头演算用新值替换起始值，重新判断已走过的分支。</small>
 <b>执行记录　{n&&label(n)}</b>
 <div className="sim-log" ref={log}>{s.trace.map((t,i)=><div key={i} className={t.startsWith('×')?'miss':/^(✓|命中|主动|触发)/.test(t)?'hit':''}>{t}</div>)}</div>
 </div>}
 </div>
}
