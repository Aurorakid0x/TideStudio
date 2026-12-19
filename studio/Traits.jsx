import React,{useState} from 'react'
import {Trash2} from 'lucide-react'
import {uid} from './model'
import {condition,group,manual} from './rules'

export function Traits({b,edit}){
 const [name,N]=useState(''),[value,V]=useState(0)
 const exists=s=>b.traits.some(t=>t.name.trim()===s.trim())
 function add(text){
   if(!text.trim()||exists(text))return
   edit(d=>d.traits.push({id:uid(),name:text.trim(),initial:value,note:''}))
   N('');V(0)
 }
 return <>
 <p>用数值表示主角特质。只区分有无时，用 0 和 1。想分等级时，可以设置「勇敢 ≥ 60」这样的门槛。</p>
 <form className="flex wrap" onSubmit={e=>{e.preventDefault();add(name)}}>
 <input placeholder="新特质名称，如：临危不乱" className="grow" value={name} onChange={e=>N(e.target.value)}/>
 <label>初始值 <input type="number" value={value} onChange={e=>V(+e.target.value)}/></label>
 <button className="primary" disabled={!name.trim()||exists(name)}>新增特质</button></form>
 <div className="flex wrap suggestions">{['强硬','勇敢','冷静','善良','机敏','说服力'].filter(s=>!exists(s)).map(s=><button key={s} onClick={()=>add(s)}>＋ {s}</button>)}</div>
 {b.traits.map((a,i)=>{
 const used=JSON.stringify(b.nodes).includes(a.id)
 const update=fn=>edit(d=>fn(d.traits[i]))
 return <article key={a.id} className="trait-row"><div className="flex">
 <input className="grow" aria-label="特质名称" value={a.name} onChange={e=>update(t=>t.name=e.target.value)}/>
 <label>初始值 <input type="number" aria-label={a.name+'初始值'} value={a.initial} onChange={e=>update(t=>t.initial=+e.target.value)}/></label>
 <button title={used?'请先移除剧情中的引用':'删除特质'} disabled={used} onClick={()=>edit(d=>d.traits.splice(i,1))}><Trash2/></button></div>
 <input className="wide" placeholder="特质说明（可选）" value={a.note} onChange={e=>update(t=>t.note=e.target.value)}/>
 {(!a.name.trim()||b.traits.some(t=>t!==a&&t.name.trim()===a.name.trim()))&&<small className="danger">请使用非空、不重复的名称</small>}</article>
 })}
 <p>在玩家选项下点「特质门槛」，选择特质并修改要求。用分支结果能让特质随剧情成长。</p>
 </>
}
export function TraitGate({b,n,c,alter,manage}){
 const [id,I]=useState(b.traits[0]?.id||'')
 const [threshold,T]=useState(1)
 if(!manual(n)||!c)return null
 function requireTrait(){
   const leaf={key:id,op:'≥',value:threshold}
   const old=condition(c)
   alter(k=>{
     k.rule=old?.join==='all'?group([...old.items,leaf]):group(old?[old,leaf]:[leaf])
     k.when=''
     k.hidden??=true
   })
 }
 return <div className="trait-gate">
 <div className="flex wrap"><b>主角特质门槛</b><div className="grow"/><button onClick={manage}>管理特质</button></div>
 {b.traits.length?<div className="flex wrap">
 <select aria-label="要求特质" className="grow" value={id} onChange={e=>I(e.target.value)}>{b.traits.map(t=><option value={t.id} key={t.id}>{t.name}</option>)}</select>
 ≥ <input type="number" aria-label="要求数值" value={threshold} onChange={e=>T(+e.target.value)}/>
 <button disabled={!id} onClick={requireTrait}>加入条件</button></div>:<small>先添加勇敢、强硬或自定义特质，再设置选项的出现条件。</small>}
 {condition(c)&&<label>不满足条件时
 <select aria-label="不满足条件时" value={c.hidden?'hide':'disable'} onChange={e=>alter(k=>k.hidden=e.target.value==='hide')}>
 <option value="hide">隐藏选项</option><option value="disable">灰显并提示</option></select></label>}
 </div>
}
