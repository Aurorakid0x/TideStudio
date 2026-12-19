import React,{useRef,useEffect,useState} from 'react'
import {Undo2,Play,MapPin} from 'lucide-react'
import {indexPlaces} from './placeTree'
import {StateGrid} from './Logic'
import {catalog,byKey,condition,describe} from './rules'
import {advance,startSession} from './sim'
import {label} from './model'
export function Preview({b,start}){
 const [history,H]=useState(()=>[advance(b,startSession(b,start))])
 const [patch,P]=useState({})
 const [seed,S]=useState({})
 const [debug,D]=useState(true)
 const s=history.at(-1)
 const n=b.nodes.find(x=>x.id===s.id)
 const fields=catalog(b),map=byKey(fields),{paths}=indexPlaces(b.places)
 const end=useRef(null),log=useRef(null)
 useEffect(()=>{end.current?.scrollIntoView({block:'nearest'});if(log.current)log.current.scrollTop=log.current.scrollHeight},[history,debug])
 const step=opts=>{H([...history.slice(-59),advance(b,s,opts)]);P({})}
 const restart=(base=seed)=>{S(base);H([advance(b,startSession(b,start),{patch:base})]);P({})}
 const dirty=Object.keys(patch).length>0
 const remaining=s.due===null?0:Math.max(0,s.due-(s.values.day*1440+s.values.hour*60+s.values.minute))
 const summary=fields.filter(f=>b.actors.some(a=>a.id===f.id)||b.vars.some(a=>a.id===f.id)||f.section==='主角特质')
 return <div className={'sim '+(debug?'debug':'')}>
 <div className="sim-top flex wrap">
 <button disabled={history.length<2} onClick={()=>{H(history.slice(0,-1));P({})}}><Undo2/>上一步</button>
 <button onClick={()=>restart()}>重玩</button><button onClick={()=>D(!debug)} disabled={dirty}>{debug?'隐藏调试':'显示调试'}</button>
 <div className="grow"/><small>第 {s.values.day} 天 · {String(s.values.hour).padStart(2,'0')}:{String(s.values.minute).padStart(2,'0')} · {s.values.weather}</small>
 </div>
 <div className="sim-chat">
 {s.messages.map((m,i)=>{
 if(m.type!=='speech')return <div key={i} className={'msg '+m.type}>{m.text}</div>
 const v=b.nodes.find(a=>a.id===m.node)
 return <div key={i}>{v.place&&<div className="spot"><MapPin/>{paths.get(v.place)}</div>}<small>{b.actors.find(a=>a.id===v.speaker)?.name||'旁白'}　{v.mood}</small>{v.stage&&<p>〔{v.stage}〕</p>}<article>{v.line||'…'}</article></div>
 })}
 {s.error?<p className="danger">{s.error}</p>:n?.kind==='wait'?<div className="msg npc">{n.until?'等待 · '+describe(n.until,map):'还需 '+remaining+' 分钟'}<div className="flex"><button disabled={dirty} onClick={()=>step({minutes:remaining||1})}>{remaining?'等到时间':'推进 1 分钟'}</button><button disabled={dirty} onClick={()=>step({minutes:60})}>推进 1 小时</button></div></div>:<>
 {n?.choices.map((c,i)=>s.locks[i]&&c.hidden?null:<button className="option" key={c.id} disabled={s.locks[i]||dirty} onClick={()=>step({pick:i})}>{c.text||'继续'}{s.locks[i]&&' · '+(c.why||'需要 '+describe(condition(c),map))}</button>)}
 {!n?.choices.length?(s.stack.length?<button onClick={()=>step({resume:true})}>返回原剧情</button>:<p>本次剧情结束</p>):s.locks.every(Boolean)&&<p className="danger">所有选项都被锁定，请回退或修改状态。</p>}</>}
 {dirty&&<p>有临时改动，请先应用或重新演算。</p>}
 <div ref={end}/></div>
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
