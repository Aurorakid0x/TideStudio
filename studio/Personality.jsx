import React,{useState} from 'react'
import {uid} from './model'
import {personalityKey} from './mobile'
import {Trash2} from 'lucide-react'

export function Personality({b,actor,edit}){
 const [name,N]=useState('')
 const [rename,R]=useState('')
 const free=text=>text.trim()&&!b.personalities.some(t=>t.id!==rename&&t.name===text.trim())
 const add=e=>{
  e.preventDefault()
  if(!free(name))return
  edit(d=>{
   if(rename)d.personalities.find(t=>t.id===rename).name=name.trim()
   else d.personalities.push({id:uid(),name:name.trim()})
  })
  R('');N('')
 }
 return <div className="personality">
 <h4>性格 · {actor.name}</h4>
 <p>特质名称全员共用，分数按人保存。决策条件选择「当前决策人性格」会跟随人物切换。</p>
 <div className="temper-grid">{b.personalities.map(t=>{
   const k=personalityKey(actor.id,t.id),v=b.defaults?.[k]??0
   const change=e=>edit(d=>{d.defaults??={};d.defaults[k]=+e.target.value})
   const used=JSON.stringify(b.nodes).includes('.personality.'+t.id)||b.actors.some(a=>b.defaults?.[personalityKey(a.id,t.id)])
   return <div key={t.id} className="flex">
    <button title="修改全员特质名称" onClick={()=>{R(t.id);N(t.name)}}>{t.name}</button>
    <input type="range" min="0" max="100" aria-label={t.name+'滑块'} value={v} onChange={change}/>
    <input type="number" aria-label={actor.name+' · '+t.name} value={v} onChange={change}/>
    <button title={used?'已有分数或剧情引用，不能删除':'删除全员未使用特质'} disabled={used} onClick={()=>{
     edit(d=>{d.personalities=d.personalities.filter(p=>p.id!==t.id);for(const a of d.actors)if(d.defaults)delete d.defaults[personalityKey(a.id,t.id)]})
     R('');N('')
    }}><Trash2/></button>
   </div>
 })}</div>
 <form className="flex" onSubmit={add}><input className="grow" placeholder="自定义性格，如：重情义" value={name} onChange={e=>N(e.target.value)}/><button disabled={!free(name)}>{rename?'保存名称':'新增性格'}</button>
 {rename&&<button type="button" onClick={()=>{R('');N('')}}>取消</button>}</form>
 </div>
}
