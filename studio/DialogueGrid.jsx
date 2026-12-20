import React from 'react'
import {condition,describe,effectLabel} from './rules'
import {label} from './model'
import {speaker} from './views'

export function DialogueGrid({v,b,map,update,configure}){
 const edit=(index,field,value)=>update(a=>a.choices[index][field]=value)
 return <div className="dialogue-grid">
 <div className="grid-titles"><span>玩家回答</span><span>{v.speaker?speaker(b,v):'本段'}回应</span><span>后台记录与去向</span></div>
 {v.choices.map((c,i)=>{
   const rule=condition(c)
   return <div key={c.id} className="grid-answer">
    <textarea aria-label={'玩家回答 '+(i+1)} rows={3} placeholder={c.silent?'操作按钮':'填写玩家回答'} value={c.text} onChange={e=>edit(i,'text',e.target.value)}/>
    <textarea aria-label={'选择后回应 '+(i+1)} rows={3} placeholder="留空则直接进入下一段" value={c.response||''} onChange={e=>edit(i,'response',e.target.value)}/>
    <div>
    <button onClick={()=>configure(v,i)} title="修改条件与结果">{rule&&<small>{c.hidden?'显示条件 · ':''}{describe(rule,map)}</small>}
    {c.effects.length?c.effects.map(e=>effectLabel(e,map)).join('，'):'设置条件与结果'}</button>
    <select aria-label={'去向 '+(i+1)} value={c.to} onChange={e=>edit(i,'to',e.target.value)}><option value="">结束剧情</option>
     {b.chapters.map(ch=><optgroup key={ch.id} label={ch.name}>{b.nodes.filter(t=>t.chapter===ch.id&&!(t.kind==='phone'&&t.mobile.mode==='after')).map(t=><option key={t.id} value={t.id}>{label(t)}</option>)}</optgroup>)}
    </select>
    </div>
   </div>
 })}
 </div>
}

export function StartGuide({b,run,go,openPhone}){
 const example=b.nodes.find(a=>a.choices.some(c=>c.response))
 const evidence=b.nodes.find(a=>a.kind==='phone'&&a.mobile.history?.some(r=>r.readKey))
 if(!example&&!evidence)return null
 return <div className="start-guide"><strong>从这里开始</strong>
 <div className="flex wrap">
 <button onClick={()=>run(b.start)}>① 从头试玩<small>在选择处点「回到这段编辑」</small></button>
 {example&&<button onClick={()=>go(example.id)}>② 改一行对话<small>{label(example)} · 点表格直接改</small></button>}
 {evidence&&<button onClick={()=>openPhone(evidence)}>③ 看已读条件<small>{label(evidence)} · 旧聊天记录</small></button>}
 </div></div>
}
