import React,{useState,useEffect} from 'react'
import {Play,MapPin,Users,Smartphone,Clapperboard,FileText,ChevronRight,ChevronDown,Flag,Plus,MoreHorizontal,GitBranch,Search,PenLine,Columns2,Check,BookOpen,ArrowRight,MessageSquare,Settings2,Lightbulb,Eye} from 'lucide-react'
import {label,uid} from './model'
import {kinds,catalog,manual,condition,describe,byKey} from './rules'
import {chapterClock,phaseAt} from './time'
import {CalendarDays} from 'lucide-react'
import {channels,hasAnchor} from './mobile'
import {City} from './City'
import './workspace.css'

const modes=[
 ['剧本','连续写作',PenLine,'按章节顺序写台词和动作。点「续写下一段」会自动连好前后两段。'],
 ['双栏','边写边看',Columns2,'左边点选一段，右边修改台词和选项。两边共用同一份剧情。'],
 ['节点','梳理分支',GitBranch,'拖动卡片整理位置。把选项右侧的圆点拖到目标左侧即可改走向。']
]
export function ModeBar({mode,change,add}){
 return <div className="mode-bar">
 <div className="flex wrap"><div className="mode-list">{modes.map(([v,t,I,help])=>
 <button key={v} aria-pressed={mode===v} title={help} onClick={()=>change(v)}><I/>{t}</button>)}</div>
 <div className="grow"/><button onClick={add} title="新建一段独立剧情，稍后再连接"><Plus/>独立段落</button></div>
 <small>{modes.find(m=>m[0]===mode)[3]}</small></div>
}
export function Directory({b,h,n,tree,search,Q,go,menu,edit,modal,tools,openPhone,showActor}){
 const [folded,fold]=useState([])
 const [query,ask]=useState(null)
 const [renaming,rename]=useState(null)
 const [text,T]=useState('')
 const lower=search.toLowerCase().trim()
 const dismiss=()=>ask(null)
 useEffect(()=>{
   if(!query)return
   const onKey=e=>{if(e.key==='Escape')dismiss()}
   window.addEventListener('keydown',onKey)
   return()=>window.removeEventListener('keydown',onKey)
 },[query])
 useEffect(()=>{if(modal)ask(null)},[modal])
 const open=(e,g,v)=>{
  e.preventDefault()
  const r=e.currentTarget.getBoundingClientRect()
  ask({x:Math.min(innerWidth-230,e.type==='contextmenu'?e.clientX:r.right),y:Math.max(10,Math.min(innerHeight-345,e.type==='contextmenu'?e.clientY:r.top)),g,v})
 }
 const menuAction=fn=>()=>{dismiss();fn()}
 const arrange=(g,v,offset)=>edit(d=>{
  const arr=v?d.nodes:d.chapters
  const list=arr.filter(x=>!v||x.chapter===g.id)
  const a=list.findIndex(x=>x.id===(v||g).id),target=list[a+offset]
  if(!target)return
  const i=arr.indexOf(list[a]),j=arr.indexOf(target)
  ;[arr[i],arr[j]]=[arr[j],arr[i]]
 })
 const renameField=(g,v)=><form className="rename-field" onSubmit={e=>{
   e.preventDefault()
   if(!text.trim())return
   edit(d=>(v?d.nodes:d.chapters).find(a=>a.id===(v||g).id).name=text.trim())
   rename(null)
 }}><input autoFocus onFocus={e=>e.target.select()} aria-label={v?'段落新名称':'章节新名称'} value={text} onChange={e=>T(e.target.value)} onKeyDown={e=>{if(e.key==='Escape')rename(null)}}/><button title="保存名称" disabled={!text.trim()}><Check/></button></form>
 const renameItem=x=>{T(x.name);rename(x.id)}
 const {v,g}=query||{}
 return <aside className="directory">
 <div className="work-cover" onClick={()=>menu('世界')}><City/><div><b>{b.title||'未命名故事'}</b><small>{b.chapters.length} 章　{b.nodes.length} 段　{b.nodes.reduce((x,a)=>x+a.line.length,0)} 字</small></div></div>
 <div className="flex dir-head"><strong>剧情大纲</strong><div className="grow"/><button onClick={()=>menu('章节')} title="管理与新建章节"><Plus/>章节</button></div>
 <label className="dir-search"><Search/><input placeholder="搜台词、选项、聊天或地点" value={search} onChange={e=>Q(e.target.value)}/></label>
 <div className="dir-scroll">
 {b.chapters.map(ch=>{
   const rows=b.nodes.filter(a=>a.chapter===ch.id&&(ch.name+label(a)+a.line+a.choices.map(c=>c.text+(c.response||'')).join(' ')+(a.mobile?.history||[]).map(r=>r.text).join(' ')+(b.actors.find(p=>p.id===a.speaker)?.name||'')+(tree.paths.get(a.place)||'')).toLowerCase().includes(lower))
   if(lower&&!rows.length)return null
   const closed=!lower&&folded.includes(ch.id)
   return <div key={ch.id} className="dir-chapter">
    {renaming===ch.id?renameField(ch):<div className={'chapter-row '+(ch===h?'current':'')} onContextMenu={e=>open(e,ch)}>
     <button aria-label={closed?'展开章节':'折叠章节'} onClick={()=>fold(closed?folded.filter(k=>k!==ch.id):[...folded,ch.id])}>{closed?<ChevronRight/>:<ChevronDown/>}</button>
     <button className="chapter-name" title={ch.name+' · 右键重命名'} onClick={()=>{fold(folded.filter(k=>k!==ch.id));if(rows[0])go(rows[0].id)}} onDoubleClick={()=>renameItem(ch)}>{ch.name||'未命名章节'}</button>
     <small>{ch.kind}</small><button title="章节菜单" onClick={e=>open(e,ch)}><MoreHorizontal/></button>
    </div>}
    {!closed&&rows.map(a=>renaming===a.id?<div key={a.id}>{renameField(ch,a)}</div>:<button className={'item sub '+(a===n?'chosen':'')} key={a.id} title={label(a)} onContextMenu={e=>open(e,ch,a)} onClick={()=>go(a.id)}>
     {a.id===b.start?<Flag/>:a.kind==='phone'?<Smartphone/>:a.choices.length>1?<GitBranch/>:<MessageSquare/>}<span>{label(a)}</span>
     {a.choices.length>1&&<small>{a.choices.length}</small>}
    </button>)}
   </div>
 })}
 {lower&&<button onClick={()=>Q('')}>清空搜索</button>}
 </div>
 <div className="resources"><small>创作工具</small><div>{tools.map(([t,I])=><button key={t} onClick={()=>t==='手机'?openPhone(n):t==='人物'?showActor(n):menu(t)}><I/>{t}</button>)}</div></div>
 {query&&<div className="menu-back" onClick={dismiss} onContextMenu={e=>{e.preventDefault();dismiss()}}>
  <div className="context-list" style={{top:query.y,left:query.x}} onClick={e=>e.stopPropagation()}>
   <small>{v?label(v):g.name}</small>
   <button onClick={menuAction(()=>renameItem(v||g))}>{v?'重命名段落':'重命名章节'}</button>
   <button onClick={menuAction(()=>arrange(g,v,-1))}>上移</button>
   <button onClick={menuAction(()=>arrange(g,v,1))}>下移</button>
   {v?<><button disabled={v.kind==='phone'&&v.mobile.mode==='after'} onClick={menuAction(()=>edit(d=>d.start=v.id))}>设为全篇开场</button>
   <button onClick={menuAction(()=>{
    const copy=structuredClone(v);copy.id=uid();copy.name=label(v)+' · 副本';copy.y=Math.max(...b.nodes.filter(a=>a.chapter===g.id).map(a=>a.y+a.choices.length*40))+260;copy.choices.forEach(c=>c.id=uid())
    edit(d=>d.nodes.splice(d.nodes.findIndex(a=>a.id===v.id)+1,0,copy));go(copy.id)
   })}>复制段落</button>
   <button disabled={b.nodes.filter(a=>a.chapter===g.id).length===1} onClick={menuAction(()=>{go(v.id);menu('删除节点')})}>删除段落</button></>:<>
   <button onClick={menuAction(()=>{go(b.nodes.find(a=>a.chapter===g.id).id);menu('世界')})}>编辑本章背景</button>
   <button onClick={menuAction(()=>{go(b.nodes.find(a=>a.chapter===g.id).id);menu('章节')})}>管理章节</button></>}
  </div></div>}
 </aside>
}

export function Context({b,h,n,tree,go,menu,openPhone,showActor,change,mode,run}){
 const links=b.nodes.filter(x=>x.kind==='phone'&&hasAnchor(x.mobile)&&x.mobile.anchor===n.id)
 const parent=n.kind==='phone'&&hasAnchor(n.mobile)&&b.nodes.find(a=>a.id===n.mobile.anchor)
 const incoming=b.nodes.filter(x=>x.choices.some(c=>c.to===n.id))
 const actor=b.actors.find(a=>a.id===n.speaker)
 const fields=byKey(catalog(b))
 const first=b.nodes.length===1
 return <div className="context-pane">
 <div className="context-head"><small>{h.name}　/　{kinds[n.kind]||'对话'}</small><h3>{label(n)}</h3>
 {mode==='节点'&&<button className="primary wide" onClick={()=>change('双栏')}><PenLine/>编辑这段剧情</button>}</div>
 {first&&<div className="next-step"><b>{!n.line?'从一句话开始':!n.choices.length?'接下来发生什么？':'试试玩家的选择'}</b>
 <p>{!n.line?'可以先写一句旁白。地点和人物随时都能补。':!n.choices.length?'用「续写下一段」接着写，或添加玩家选项，给每个选项指定下一段。':'点击试玩，看看哪些选项会出现。'}</p>
 <button onClick={()=>!n.line?go(n.id,true):run(n.id)}>{!n.line?'写第一句':'从这里试玩'}<ArrowRight/></button></div>}
 <h4>这段戏的资料</h4>
 <button onClick={()=>menu('世界')}><BookOpen/>本章背景<ChevronRight/></button>
 <p>{h.scene||b.world||'本章何时发生？角色眼下要解决什么？'}</p>
 {h.scene&&b.world&&<p>全篇 · {b.world}</p>}
 <p>{Object.entries(h.setup||{}).filter(([k])=>!['hour','day','minute'].includes(k)).map(([k,v])=>fields.get(k).name+' '+(fields.get(k).options?.[v]??v)).join(' / ')}</p>
 <button onClick={()=>menu('时间线')}><CalendarDays/>{chapterClock(b,h)}<ChevronRight/></button>
 <p>{h.setup?.day===undefined&&b.nodes.find(a=>a.id===b.start)?.chapter!==h.id?'按剧情到达时间计算灾情':'本章开场 · '+(phaseAt(b,h)?.name||'安排灾害时间线')}</p>
 <button onClick={()=>menu('地点')}><MapPin/>{n.place?tree.paths.get(n.place):'设置发生地点'}<ChevronRight/></button>
 {n.place&&<p>{tree.byId.get(n.place)?.notes}</p>}
 <button onClick={()=>showActor(n)}><Users/>{actor?.name||'选择出场人物'}<ChevronRight/></button>
 {actor&&<p>{actor.bio||'打开人物档案补充说话习惯和性格。'}</p>}
 <button onClick={()=>menu('演出')}><Clapperboard/>演出片段 · {n.cues.length}<ChevronRight/></button>
 <h4>关联的手机剧情</h4>
 {parent&&<button className="link-row" onClick={()=>go(parent.id)}>触发来源 · {label(parent)}</button>}
 {links.map(l=><button className="link-row" key={l.id} onClick={()=>openPhone(l)}>{channels[l.mobile.channel]} · {label(l)}</button>)}
 <button onClick={()=>openPhone(n)}><Smartphone/>{n.kind==='phone'?'预览与编辑手机内容':'在这里安排消息'}<ChevronRight/></button>
 <h4>剧情走向</h4>
 {incoming.map(a=><button className="link-row" key={a.id} onClick={()=>go(a.id)}>来自 · {label(a)}</button>)}
 {n.choices.map(c=><div key={c.id}><button className="link-row" onClick={()=>go(c.to||n.id)}>{c.text||'未填写选项'} → {c.to?label(b.nodes.find(a=>a.id===c.to)):'结束'}</button>{condition(c)&&<p>{describe(condition(c),fields)}</p>}</div>)}
 {!n.choices.length&&<p>{n.kind==='phone'?'尚未设置后续分支。':'当前是结尾。添加选项或续写会改变走向。'}</p>}
 <button onClick={()=>change('节点')}>查看本章路线<ArrowRight/></button>
 </div>
}

export function World({b,h,edit,setChapter,menu,tree}){
 const fields=catalog(b)
 const settings=h.setup||{}
 const set=(id,value)=>{const next={...settings,[id]:value};if(value===undefined)delete next[id];setChapter('setup',next)}
 return <div className="world">
 <div className="story-field"><small>01　所有章节共用 · 写作参考</small><h3>这个故事发生在一个怎样的世界？</h3>
 <p>写下时代、社会规则和主要矛盾，供你和写作助手核对设定。这里的文字不会改变试玩数值。</p>
 <textarea rows={3} aria-label="全篇故事设定" placeholder="例如：滨海市连续暴雨，住户只能用物资交换食物。每栋楼由一位志愿者分配饮用水。" value={b.world} onChange={e=>edit(d=>d.world=e.target.value)}/></div>
 <div className="story-field"><small>02　仅用于「{h.name}」· 本章提要</small><h3>这一章从哪一刻开始，人物想做什么？</h3>
 <p>写清时间、环境和人物目标。提要会显示在写作页的资料栏，也会随剧本导出。</p>
 <textarea rows={3} aria-label="本章背景" placeholder="例如：停电后的第一个晚上，主角在楼梯间听到求救声，想找邻居借手电。" value={h.scene} onChange={e=>setChapter('scene',e.target.value)}/></div>
 <div className="story-field"><small>03　可选 · 影响试玩与条件</small><h3>进入本章时，哪些状态要改变？</h3>
 <p>每轮试玩首次进入本章时应用。留空沿用原状态，消息推送和 NPC 判断会读取这些值。</p>
 <div className="setup-grid">{fields.filter(f=>['day','hour','minute','weather','power','location'].includes(f.id)).map(f=><label key={f.id}>{f.name}
 {f.options?<select value={settings[f.id]??'inherit'} onChange={e=>set(f.id,e.target.value==='inherit'?undefined:typeof f.initial==='number'?+e.target.value:e.target.value)}><option value="inherit">沿用原状态</option>{Object.entries(f.options).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select>:<input type="number" placeholder="沿用" value={settings[f.id]??''} onChange={e=>set(f.id,e.target.value===''?undefined:Math.max(f.id==='day'?-999:0,Math.min(f.id==='hour'?23:f.id==='minute'?59:9999,Math.trunc(+e.target.value))))}/>}</label>)}</div></div>
 <div className="flex wrap"><button onClick={()=>menu('时间线')}>灾害时间线</button><button onClick={()=>menu('地点')}>管理地点</button><button onClick={()=>menu('状态库')}>全篇初始状态</button><div className="grow"/><button className="primary" onClick={()=>menu('')}>回到写作</button></div>
 </div>
}
