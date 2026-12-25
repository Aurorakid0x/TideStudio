import {phoneText,answerText} from './media'
import React,{useState as state,useEffect,useRef} from 'react'
import {ReactFlow,Background,Handle,Position,applyNodeChanges,Controls,MarkerType} from '@xyflow/react'
import {kinds,tag,linear,manual,condition,decision} from './rules'
import {MapPin,Flag,MessageCircle,Plus,GitBranch} from 'lucide-react'
import {label} from './model'
import {hasAnchor,channels,schedules,subject} from './mobile'
export const speaker=(b,n)=>b.actors.find(a=>a.id===n.speaker)?.name||'旁白'
export const colors=['#66ddbc','#e9b66c','#f28d97','#a998fa','#83b7ff']
function Card({data:{b,n,active,branch,path}}){
 return <div className={'card '+(active?'sel ':'')+(n.kind||'talk')} style={{'--accent':'#6ae0bf'}}>
 {b.nodes.some(a=>a.kind==='phone'&&hasAnchor(a.mobile)&&a.mobile.anchor===n.id)&&<Handle type="source" position={Position.Bottom} id="notify" isConnectable={false} style={{background:'#80acd9'}}/>}
 <Handle type="target" isConnectable={!(n.kind==='phone'&&n.mobile.mode==='after')} position={Position.Left}/>
 <div className="ct"><span>{n.id===b.start?<Flag/>:manual(n)?<MessageCircle/>:<GitBranch/>}<b>{label(n)}</b></span><small>{n.kind==='phone'?channels[n.mobile.channel]:manual(n)&&n.kind!=='player'?speaker(b,n):kinds[n.kind]}</small></div>
 {n.kind==='phone'&&<div className="spot">{subject(b,n)} · {schedules[n.mobile.mode]}</div>}
 {path&&<div className="spot" title={path}><MapPin/>{path.split(' / ').at(-1)}</div>}
 {(manual(n)||n.line||n.stage)&&<p>{phoneText(n)||n.stage||'在剧本中输入台词…'}</p>}
 {n.trigger&&n.kind==='npc'&&<div className="spot">主动触发</div>}
 {n.choices.map((c,i)=><div key={c.id} className="row" style={{color:colors[i%5]}}><b>{tag(n,i)}</b><span>{answerText(c)||'空白选项'}</span><small>{condition(c)?'条件 ':''}{!c.to?'结束':b.nodes.find(v=>v.id===c.to)?.chapter!==n.chapter?'跨章':''}</small><Handle type="source" id={c.id} position={Position.Right} style={{background:colors[i%5]}}/></div>)}
 {!linear(n)&&<button className="nodrag append" onClick={e=>{e.stopPropagation();branch(n.id)}}><Plus/>{n.kind==='phone'?'编辑手机剧情':decision(n)?'增加判断':'续写分支'}</button>}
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
 for(const item of list){
   const m=item.mobile
   if(item.kind==='phone'&&hasAnchor(m)&&ids.has(m.anchor)&&m.anchor!==item.id)
     edges.push({id:'link_'+item.id,source:m.anchor,sourceHandle:'notify',target:item.id,style:{stroke:'#80acd9',strokeDasharray:'6 5',strokeWidth:1.8},label:m.mode==='after'?'接话':m.mode==='outbound'?'可发送':'推送',labelBgStyle:{fill:'#18232f'},labelStyle:{fill:'#acceea'},markerEnd:{type:MarkerType.ArrowClosed,color:'#80acd9'}})
 }
 useEffect(()=>{if(!center&&list.length<=6)return;const handle=setTimeout(()=>{const a=list.find(n=>n.id===focus);if(a)api.current?.setCenter(a.x+(list.length>6&&a.choices.length?230:133),a.y+100,{zoom:Math.max(.86,Math.min(api.current.getZoom()||1,1.07)),duration:center?180:0})},60);return()=>clearTimeout(handle)},[center])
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
