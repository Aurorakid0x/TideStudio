import React,{useState} from 'react'
import {CalendarDays,Plus,Trash2,Smartphone,ArrowRight} from 'lucide-react'
import {uid,label} from './model'
import {Value} from './Logic'
import {catalog,byKey} from './rules'
import {asTime,stamp} from './mobile'
import {environment,ordered,clockFor,chapterClock,summary} from './time'

export function Timeline({b,h,edit,menu,openPhone,makeNews}){
 const fields=byKey(catalog(b)),list=ordered(b)
 const [active,pick]=useState('')
 const t=list.find(a=>a.id===active)||list[0]
 const start=clockFor(b,h)
 const change=fn=>edit(d=>fn(d.timeline.find(a=>a.id===t.id)))
 const add=(copy=false)=>{
   const id=uid(),day=Math.min(99999,list.length?list.at(-1).day+1:start.day)
   const item={id,day,hour:copy?t.hour:8,minute:copy?t.minute:0,name:copy?t.name+' · 后续':'新阶段',note:copy?t.note:'',changes:copy?{...t.changes}:{}}
   edit(d=>{d.timeline??=[];d.timeline.push(item)});pick(id)
 }
 const news=b.nodes.filter(a=>a.kind==='phone'&&a.mobile.mode==='time')
 const effective=t&&Object.assign({},Object.fromEntries(environment.map(id=>[id,fields.get(id).initial])),...list.slice(0,list.indexOf(t)+1).map(x=>x.changes))
 const {day,hour,minute}=t||{}
 return <div className="day-panel">
 <div className="flex wrap"><label>Day 0 对应日期　<input type="date" aria-label="Day 0 对应日期" value={b.dayZero||''} onChange={e=>edit(d=>d.dayZero=e.target.value)}/></label><small>可选 · 方便在手机和试玩中显示日历日期</small></div>
 <p>以游戏天数安排灾情。同一天可以有多个阶段，到点只修改勾选的状态，其余沿用。玩家选项、NPC 和手机推送共用这些状态。</p>
 <div className="day-layout">
 <div className="days">
 <button className="primary wide" onClick={()=>add()}><Plus/>新增阶段</button>
 {list.map(a=><button key={a.id} className={a===t?'current':''} onClick={()=>pick(a.id)}><small>{stamp(asTime(a),b.dayZero)}</small><b>{a.name||'未命名阶段'}</b><small>{summary(a,fields)||'仅记录剧情'}</small></button>)}
 </div>
 {!t?<div className="day-detail"><h3>第一天，灾害从什么时候开始？</h3><p>例如第 1 天早上开始下雨，第 2 天水位升到 0.8 米，第 3 天停电。新建阶段后，勾选每次变化的项目并填写数值。</p><button onClick={()=>add()}>设置第一天</button></div>:<div className="day-detail" key={t.id}>
 <div className="flex wrap"><input className="grow" aria-label="阶段名称" value={t.name} onChange={e=>change(a=>a.name=e.target.value)}/><button onClick={()=>add(true)}>复制到下一天</button><button title="删除阶段，可撤销" onClick={()=>edit(d=>d.timeline=d.timeline.filter(a=>a.id!==t.id))}><Trash2/></button></div>
 <div className="flex day-date">{['day','hour','minute'].map((k,i)=><label key={k}>{i===0?'Day ':''}<input type="number" aria-label={['阶段天数','阶段小时','阶段分钟'][i]} value={t[k]} onChange={e=>change(a=>a[k]=Math.max(i?0:-99999,Math.min([99999,23,59][i],Math.trunc(+e.target.value))))}/>{[' 天',' 时',' 分'][i]}</label>)}</div>
 <h4>此时发生什么变化？</h4>
 <div className="day-states">{environment.map(id=>{
 const f=fields.get(id),enabled=Object.hasOwn(t.changes,id)
 return <div key={id}><label><input type="checkbox" checked={enabled} onChange={e=>change(a=>{if(e.target.checked)a.changes[id]=effective[id];else delete a.changes[id]})}/>{f.name}</label>
 {enabled?<Value f={f} v={t.changes[id]} set={v=>change(a=>a.changes[id]=v)}/>:<small>沿用 · {f.options?.[effective[id]]??effective[id]}</small>}</div>
 })}</div>
 <p>沿用值按时间线推算。试玩时以剧情实际状态为准。灾害等级可自定数值，例如 0 正常、3 需要撤离。</p>
 <textarea aria-label="阶段备注" rows={2} placeholder="写作备注，例如：地下车库封闭，居民改走楼梯。" value={t.note} onChange={e=>change(a=>a.note=e.target.value)}/>
 <div className="flex wrap"><button onClick={()=>{edit(d=>{const ch=d.chapters.find(a=>a.id===h.id);ch.setup={...ch.setup,day,hour,minute}});menu('世界')}}>将本章开场设为此时</button><button onClick={()=>makeNews(t)}><Smartphone/>创建同刻新闻</button></div>
 {news.filter(a=>asTime(a.mobile)===asTime(t)).map(a=><button key={a.id} onClick={()=>openPhone(a)}>{label(a)}<ArrowRight/></button>)}
 <p>以上操作复制当前日期和时间。需要随水位变化发消息时，请在手机里选「满足状态条件」。</p>
 </div>}
 </div>
 <div className="flex wrap"><button onClick={()=>menu('世界')}><CalendarDays/>{h.name} · {chapterClock(b,h)}</button><div className="grow"/><button onClick={()=>menu('')}>回到写作</button></div>
 </div>
}
export function SkipTime({values,dirty,step,b}){
 const [target,T]=useState('')
 const next=ordered(b).find(a=>asTime(a)>asTime(values))
 return <div className="flex wrap skip-time">
 <button disabled={dirty} onClick={()=>step({minutes:10})}>＋10 分钟</button>
 <button disabled={dirty} onClick={()=>step({minutes:1440})}>下一天</button>
 <label>Day <input aria-label="跳至第几天" type="number" min={values.day+1} placeholder={String(values.day+1)} value={target} onChange={e=>T(e.target.value)}/></label>
 <button disabled={dirty||!Number.isInteger(+target)||!target||+target<=values.day||+target>99999} onClick={()=>step({minutes:(+target-values.day)*1440})}>跳转</button>
 {next&&<button disabled={dirty} onClick={()=>step({minutes:asTime(next)-asTime(values)})}>到下一阶段 · {next.name}</button>}
 <small>水位 {values.water} m　{values.power?'有电':'停电'}　{values.supply?'供水':'停水'}　等级 {values.severity}</small>
 </div>
}
