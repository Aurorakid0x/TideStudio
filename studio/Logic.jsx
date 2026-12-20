import React,{useState} from 'react'
import {Plus,X,ArrowUp,ArrowDown,GitBranch,Settings2} from 'lucide-react'
import {catalog,byKey,operators,group,leaf,kinds,tag,decision,condition,describe,manual,linear} from './rules'
import {clockFor} from './time'
import {settings} from './mobile'
import {choice,uid,label} from './model'
import './logic.css'
import {TraitGate} from './Traits'

const help={
 talk:'写台词，再接玩家回应。没有选项时对话结束。',
 player:'玩家选择一项回应。条件不满足时，显示不可选原因。',
 condition:'从上到下判断，走第一条命中的路线。都不满足就走 ELSE。',
 npc:'指定说话人。NPC 自动选第一条命中的反应。启用主动触发后，它也能在别的路线中插入。',
 event:'触发事件并记录游戏时间。后续可判断是否发生、已过多少分钟。',
 change:'在出口的「条件与结果」中设置好感、库存、环境或记忆，随后自动继续。',
 action:'在「演出」添加片段。试玩按时间顺序展示分镜，再进入下一段。',
 random:'只抽取符合条件的分支。每条的概率等于它的权重除以符合条件的权重之和。',
 wait:'可等到指定日期、经过一段时间或满足条件。试玩时点「等到时间」，途中发生的灾害会同步生效。'
}
function NumberBox({v,set,...props}){
 return <input type="number" step="any" value={v} onChange={e=>set(+e.target.value)} {...props}/>
}
export function Value({f,v,set}){
 return f.options?<select aria-label={f.name} value={v} onChange={e=>set(typeof f.initial==='number'?+e.target.value:e.target.value)}>
 {Object.entries(f.options).map(([key,text])=><option value={key} key={key}>{text}</option>)}</select>:<NumberBox aria-label={f.name} v={v} set={set}/>
}
function Fields({fields,id,set}){
 return <select className="grow" aria-label="状态字段" value={id} onChange={e=>set(fields.find(f=>f.id===e.target.value))}>
 {[...new Set(fields.map(f=>f.section))].map(g=><optgroup label={g} key={g}>{fields.filter(f=>f.section===g).map(f=><option key={f.id} value={f.id}>{f.name}</option>)}</optgroup>)}</select>
}
function Rule({r,fields,set,remove,depth=0}){
 const del=remove&&<button title="移除" onClick={remove}><X/></button>
 if(!r.items){
   const f=fields.find(f=>f.id===r.key)
   return <div className="flex atom"><Fields fields={fields} id={r.key} set={f=>set(leaf(f))}/>
   {r.key==='chance'?<small>概率 %</small>:<select aria-label="比较" value={r.op} onChange={e=>set({...r,op:e.target.value})}>{(f.options?['=','≠']:operators).map(op=><option key={op}>{op}</option>)}</select>}
   <Value f={f} v={r.value} set={v=>set({...r,value:r.key==='chance'?Math.min(100,Math.max(0,v)):v})}/>{del}</div>
 }
 const add=x=>set({...r,items:[...r.items,x]})
 return <div className="rulebox">
 <div className="flex wrap"><select aria-label="逻辑组" value={r.join} onChange={e=>{
   const join=e.target.value
   if(join==='not')set(group([r],'not'))
   else set({join,items:r.join==='not'&&r.items[0].items?r.items[0].items:r.items})
 }}><option value="all">AND · 全部满足</option><option value="any">OR · 任一满足</option><option value="not">NOT · 取反</option></select>
 {r.join!=='not'&&<><button onClick={()=>add(leaf(fields[0]))}>＋ 条件</button><button disabled={depth>=12} onClick={()=>add(group([leaf(fields[0])],'any'))}>＋ 条件组</button></>}
 <div className="grow"/>{del}</div>
 {!r.items.length&&<small>空条件组不会命中，请添加条件。</small>}
 {r.items.map((item,i)=><Rule key={i} r={item} depth={depth+1} fields={fields} set={x=>set({...r,items:r.items.map((v,j)=>j===i?x:v)})} remove={r.join==='not'?null:()=>set({...r,items:r.items.filter((_,j)=>j!==i)})}/>)}
 </div>
}
export function RuleEditor({b,n,index,scope,update,done,manage}){
 const fields=catalog(b),map=byKey(fields),writable=fields.filter(f=>!f.readonly)
 const c=n.choices[index],r=c?condition(c):n[scope]
 const forced=!c||decision(n)
 const fallback=c&&decision(n)&&index===n.choices.length-1
 const alter=fn=>update(a=>fn(a.choices[index]))
 const set=x=>c?alter(k=>{k.rule=x;k.when=''}):update(a=>a[scope]=x)
 return <div className="logic-form">
 <small>{label(n)}　/　{c?tag(n,index)+' · '+c.text:scope==='pushRule'?'手机推送条件':scope==='trigger'?'主动触发条件':'等待结束条件'}</small>
 <TraitGate b={b} n={n} c={c} alter={alter} manage={manage}/>
 {fallback?<p>ELSE 在前面所有分支均未命中时执行。</p>:<>
 <h4>执行条件</h4>
 {r?<><Rule r={r} fields={fields} set={set} remove={forced?null:()=>set(null)}/><p>{describe(r,map)}</p></>:<button onClick={()=>set(group([leaf(fields[0])]))}>添加条件</button>}
 {c&&manual(n)&&r&&!c.hidden&&<input className="wide" placeholder="不可选时提示" value={c.why} onChange={e=>alter(k=>k.why=e.target.value)}/>}
 </>}
 {c&&<><h4>执行结果 · 从上到下生效</h4>
 {c.effects.map((e,j)=>{
   const f=map.get(e.key)
   const replace=x=>alter(k=>k.effects[j]=x)
   return <div key={j} className="flex atom">
   <Fields fields={writable} id={e.key} set={v=>replace(v.options?{key:v.id,set:v.initial}:{key:v.id,delta:1})}/>
   <select aria-label="修改方式" value={e.set===undefined?'delta':'set'} onChange={ev=>replace({key:e.key,[ev.target.value]:0})}>
   {!f.options&&<option value="delta">增减</option>}<option value="set">设为</option></select>
   <Value f={f} v={e.set??e.delta} set={v=>replace({...e,[e.set===undefined?'delta':'set']:v})}/>
   <button onClick={()=>alter(k=>k.effects.splice(j,1))}><X/></button></div>
 })}
 <button onClick={()=>alter(k=>k.effects.push({key:'player.hp',delta:1}))}><Plus/>添加结果</button></>}
 <div className="logic-foot"><small>修改自动保存</small><button className="primary" onClick={done}>完成</button></div>
 </div>
}
export function nextBranch(a,c){
 if(decision(a)){
   if(!a.choices.length)a.choices.push(choice('','其他情况'))
   a.choices.splice(a.choices.length-1,0,{...c,rule:group()})
 }else a.choices.push(c)
}
export function switchKind(a,kind,b){
 const was=decision(a)
 a.kind=kind
 if(kind==='phone'){
   a.mobile??=settings()
   if(!a.speaker&&a.mobile.channel!=='news')a.speaker=b.actors[0]?.id||''
 }
 if(kind==='npc'&&!a.speaker)a.speaker=b.actors[0]?.id||''
 if(decision(a)&&!was){
   if(!a.choices.length){
     const f=catalog(b).find(f=>f.id===(a.speaker||b.actors[0]?.id))||catalog(b).find(f=>f.id==='weather')
     a.choices.push({...choice('','满足条件'),rule:group([{...leaf(f),value:f.options?'暴雨':60}])})
   }
   if(a.choices.length===1||condition(a.choices.at(-1)))a.choices.push(choice('','其他情况'))
   for(const c of a.choices.slice(0,-1))if(!condition(c))c.rule=group()
 }
 if(linear(a)&&!a.choices.length)a.choices.push(choice('','继续'))
 if(kind==='random'&&!a.choices.length)a.choices.push(choice('','路线 A'),choice('','路线 B'))
}
export function KindBar({b,v,update,edit,logic,manage}){
 const auto=decision(v)
 const events=b.vars.filter(a=>a.scope==='剧情事件')
 return <div className="kind-bar">
 <div className="flex"><GitBranch/><span className="kind-label">段落类型</span><select aria-label="节点类型" className="grow" value={v.kind||'talk'} onChange={e=>update(a=>switchKind(a,e.target.value,b))}>
 {Object.entries(kinds).map(([key,name])=><option key={key} value={key} disabled={v.choices.length>1&&linear({kind:key})}>{name}</option>)}</select>
 <button onClick={manage}>状态库</button></div>
 {manual(v)&&v.kind!=='phone'&&<div className="talk-flags">
 {v.choices.length===1&&<label><input type="checkbox" checked={!!v.autoContinue} onChange={e=>update(a=>a.autoContinue=e.target.checked)}/>说完自动接下一段</label>}
 {b.start===v.id&&<label><input type="checkbox" checked={!!v.lockScreen} onChange={e=>update(a=>a.lockScreen=e.target.checked)}/>以手机锁屏开场</label>}
 </div>}
 {!manual(v)&&<small>{help[v.kind]}</small>}
 {v.kind==='npc'&&<>
 <label className="flex"><input type="checkbox" checked={!!v.fromChat} onChange={e=>update(a=>a.fromChat=e.target.checked)}/>优先由手机来信人决策</label>
 <label className="flex"><input type="checkbox" checked={!!v.trigger} onChange={e=>update(a=>a.trigger=e.target.checked?group():null)}/>主动触发 · 每次试玩一次</label>
 {v.trigger&&<button onClick={()=>logic('trigger')}>配置主动触发条件</button>}
 </>}
 {v.kind==='wait'&&<div className="flex wrap"><select aria-label="等待方式" value={v.until?'until':v.waitAt?'date':'time'} onChange={e=>update(a=>{
   a.until=e.target.value==='until'?group():null
   if(e.target.value==='date')a.waitAt={day:Math.min(99999,clockFor(b,b.chapters.find(h=>h.id===a.chapter)).day+1),hour:8,minute:0}
   else delete a.waitAt
 })}><option value="time">等待分钟</option><option value="date">等到指定日期</option><option value="until">等待条件</option></select>
 {v.waitAt?['day','hour','minute'].map((k,i)=><label className="clock-entry" key={k}>{i===0?'Day ':''}<input type="number" aria-label={['等到第几天','等到几点','等到几分'][i]} value={v.waitAt[k]} onChange={e=>update(a=>a.waitAt[k]=Math.max(i?0:-99999,Math.min([99999,23,59][i],Math.trunc(+e.target.value))))}/>{[' 天',' 时',' 分'][i]}</label>):v.until?<button onClick={()=>logic('until')}>设置条件</button>:<NumberBox v={v.minutes??10} set={s=>update(a=>a.minutes=Math.max(0,Math.floor(s)))}/>}</div>}
 {v.kind==='event'&&<div className="flex">
 <select className="grow" aria-label="剧情事件" value={v.eventId||''} onChange={e=>update(a=>a.eventId=e.target.value)}><option value="">选择事件</option>{events.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select>
 <button onClick={()=>edit(d=>{const id=uid();d.vars.push({id,name:v.name||'事件 '+(events.length+1),scope:'剧情事件',initial:0});d.nodes.find(a=>a.id===v.id).eventId=id})}>＋ 新事件</button></div>}
 {auto&&v.choices.length>2&&<small>用 ↑ ↓ 调整优先级，ELSE 固定最后。</small>}
 </div>
}
export function RouteTools({n,c,i,update,logic,fields}){
 const last=i===n.choices.length-1,dec=decision(n)
 const move=delta=>update(a=>{const x=a.choices.splice(i,1)[0];a.choices.splice(i+delta,0,x)})
 return <div className="route-tools">
 <div className="flex wrap"><button onClick={logic}><Settings2/>{dec&&last?'配置结果':'条件与结果'}</button>
 {dec&&!last&&<><button disabled={!i} title="上移" onClick={()=>move(-1)}><ArrowUp/></button><button disabled={i>=n.choices.length-2} title="下移" onClick={()=>move(1)}><ArrowDown/></button></>}
 {n.kind==='random'&&<><small>权重</small><NumberBox v={c.weight??1} set={x=>update(a=>a.choices[i].weight=Math.max(0,x))}/></>}</div>
 {condition(c)&&<small>{c.hidden?'隐藏门槛 · ':''}{describe(condition(c),fields)}</small>}
 {c.effects.length>0&&<small>　{c.effects.length} 项变化</small>}
 </div>
}
export function StateGrid({b,values,change,live=false}){
 const fields=catalog(b).filter(f=>f.id!=='chance'&&(live||!f.readonly))
 const [section,choose]=useState('常用'),[text,search]=useState('')
 const shown=fields.filter(f=>text?(f.name+f.section).includes(text):section==='常用'?(b.actors.some(a=>f.id===a.id)||b.vars.some(a=>a.id===f.id)||f.section==='主角特质'||['weather','hour','day','minute','water','power'].includes(f.id)||f.id.endsWith('.受伤')):f.section===section)
 return <div className="state-grid"><div className="flex"><select aria-label="状态分类" value={section} onChange={e=>{choose(e.target.value);search('')}}>{['常用',...new Set(fields.map(f=>f.section))].map(t=><option key={t}>{t}</option>)}</select>
 <input placeholder="搜好感、受伤、天气…" value={text} onChange={e=>search(e.target.value)} className="grow"/></div>
 {shown.map(f=><label key={f.id}><span>{f.name}</span>{f.readonly?<span>{showVal(f,values[f.id])}</span>:<Value f={f} v={values?.[f.id]??f.initial} set={v=>change(f,v)}/>}</label>)}
 {!shown.length&&<p>没有匹配的状态。可在「人物」或「变量」里添加。</p>}
 </div>
}
export function StateLibrary({b,edit,variables}){
 return <><p>设定这部作品的初始状态。剧情中可通过「状态修改」或分支结果改变它们。试玩中的临时改动不会写回作品。</p>
 <button onClick={variables}>自定义变量、事件与记忆</button>
 <StateGrid b={b} change={(f,v)=>edit(d=>{
 const own=[...d.actors,...d.vars,...d.traits].find(a=>a.id===f.id)
 if(own)own.initial=v
 else {d.defaults??={};d.defaults[f.id]=v}
 })}/></>
}
