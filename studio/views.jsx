import React,{useState as state,useEffect,useRef} from 'react'
import {ReactFlow,Background,Handle,Position,applyNodeChanges,Controls,MarkerType} from '@xyflow/react'
import {indexPlaces} from './placeTree'
import {MapPin,Flag,MessageCircle,Plus,ArrowRight,Undo2,Play,Heart} from 'lucide-react'
import {stats,label,match} from './model'
export const speaker=(b,n)=>b.actors.find(a=>a.id===n.speaker)?.name||'旁白'
export const colors=['#66ddbc','#e9b66c','#f28d97','#a998fa','#83b7ff']
function Card({data:{b,n,active,branch,path}}){
 return <div className={'card '+(active?'sel':'')} style={{'--accent':'#6ae0bf'}}>
 <Handle type="target" position={Position.Left}/>
 <div className="ct"><span>{n.id===b.start?<Flag/>:<MessageCircle/>}<b>{label(n)}</b></span><small>{speaker(b,n)}</small></div>
 {path&&<div className="spot" title={path}><MapPin/>{path.split(' / ').at(-1)}</div>}
 <p>{n.line||n.stage||'在剧本中输入台词…'}</p>
 {n.choices.map((c,i)=><div key={c.id} className="row" style={{color:colors[i%5]}}><b>{i+1}</b><span>{c.text||'空白选项'}</span><small>{c.when?'条件 ':''}{!c.to?'结束':b.nodes.find(v=>v.id===c.to)?.chapter!==n.chapter?'跨章':''}</small><Handle type="source" id={c.id} position={Position.Right} style={{background:colors[i%5]}}/></div>)}
 <button className="nodrag append" onClick={e=>{e.stopPropagation();branch(n.id)}}><Plus/>续写分支</button>
 </div>
}
const nodeTypes={story:Card}
export function Board({b,h,focus,select,branch,edit,center,tree}){
 const list=b.nodes.filter(n=>n.chapter===h.id)
 const [tmp,set]=state([])
 const api=useRef(null)
 const ids=new Set(list.map(n=>n.id))
 const nodes=list.map(n=>{let old=tmp.find(a=>a.id===n.id);return {...old,id:n.id,type:'story',position:old?.dragging?old.position:{x:n.x,y:n.y},data:{b,n,active:n.id===focus,branch,path:tree.paths.get(n.place)}}})
 const edges=list.flatMap(n=>n.choices.flatMap((c,i)=>ids.has(c.to)?[{id:c.id,source:n.id,target:c.to,sourceHandle:c.id,style:{stroke:colors[i%5],strokeWidth:2},markerEnd:{type:MarkerType.ArrowClosed,color:colors[i%5]}}]:[]))
 useEffect(()=>{if(!center)return;const handle=setTimeout(()=>{const a=list.find(n=>n.id===focus);if(a)api.current?.setCenter(a.x+133,a.y+100,{zoom:Math.min(api.current.getZoom()||1,1.07),duration:180})},60);return()=>clearTimeout(handle)},[center])
 return <ReactFlow nodes={nodes} edges={edges} nodeTypes={nodeTypes} onInit={r=>api.current=r} fitView fitViewOptions={{padding:.2,maxZoom:1.05}} minZoom={.08} maxZoom={2}
 onNodeClick={(_,n)=>select(n.id,false)} onNodesChange={cs=>set(applyNodeChanges(cs,nodes))}
 onNodeDragStop={(_,v)=>edit(d=>Object.assign(d.nodes.find(n=>n.id===v.id),v.position))}
 onConnect={link=>edit(d=>d.nodes.find(n=>n.id===link.source).choices.find(c=>c.id===link.sourceHandle).to=link.target)}
 deleteKeyCode={null} elementsSelectable={false} nodesConnectable>
 <Background gap={20} size={1} color="#414953"/><Controls showInteractive={false}/></ReactFlow>
}
export function Num({value,onChange,...props}){
 const [v,set]=state(String(value))
 useEffect(()=>{if(Number(v)!==value&&!(v==='-'&&value===0))set(String(value))},[value])
 return <input type="text" inputMode="numeric" className="num" value={v} onChange={e=>{const s=e.target.value;if(/^-?\d*$/.test(s)&&Number.isSafeInteger(Number(s)||0)){set(s);onChange(Number(s)||0)}}} onBlur={()=>set(String(value))} {...props}/>
}
export function Test({b,start}){
 const [trail,update]=state([]),[base,S]=state(Object.fromEntries(stats(b).map(a=>[a.id,a.initial])))
 const s={...base}
 for(const {c} of trail)for(const e of c.effects)s[e.key]+=e.delta
 const n=b.nodes.find(n=>n.id===(trail.length?trail.at(-1).c.to:start))
 const end=useRef()
 useEffect(()=>{end.current?.scrollIntoView({block:'nearest'})},[trail])
 const {paths}=indexPlaces(b.places)
 const speech=v=><>{v.place&&<div className="spot"><MapPin/>{paths.get(v.place)}</div>}<small>{speaker(b,v)}　{v.mood}</small>{v.stage&&<p>〔{v.stage}〕</p>}<article>{v.line||'…'}</article></>
 return <><div className="sticky"><div className="flex wrap">{stats(b).map(a=><label key={a.id}>{a.name} {trail.length?<em>{s[a.id]}</em>:<Num value={base[a.id]} onChange={v=>S({...base,[a.id]:v})}/>}</label>)}<div className="grow"/><button disabled={!trail.length} onClick={()=>update(trail.slice(0,-1))}><Undo2/>上一步</button><button onClick={()=>update([])}>重玩</button></div></div>
 {trail.map(({n,c},i)=><div key={i}>{speech(n)}<article className="me">{c.text}</article></div>)}
 {n&&speech(n)}
 {n?.choices.map(c=><button className="option" disabled={!match(c,s)} key={c.id} onClick={()=>update([...trail,{n,c}])}>{c.text||'继续'}{!match(c,s)&&' · '+(c.why||'需要 '+stats(b).find(a=>a.id===c.when)?.name+c.op+c.limit)}</button>)}
 {!n?.choices.length?<p>本次剧情结束</p>:!n.choices.some(c=>match(c,s))&&<p className="danger">所有选项都被锁定，请回退或修改条件。</p>}<div ref={end}/></>
}
