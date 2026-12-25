import {phoneText,answerText} from './media'
import React,{useState as state,useRef,useEffect} from 'react'
import {createRoot} from 'react-dom/client'
import '@xyflow/react/dist/style.css'
import '../style.css'
import './desk.css'
import {RuleEditor, StateLibrary, KindBar, RouteTools, nextBranch} from './Logic'
import {PhoneDesk} from './PhoneDesk'
import {Personality} from './Personality'
import {phoneSample,socialSample,nightPhoto,mediaSample} from './phoneSample'
import {Timeline} from './Timeline'
import {chapterClock,scheduleText} from './time'
import {CalendarDays} from 'lucide-react'
import {channels,settings} from './mobile'
import {Smartphone} from 'lucide-react'
import {Traits} from './Traits'
import {Preview} from './Preview'
import {catalog,byKey,manual,linear,decision,tag,condition} from './rules'
import {Places} from './Places'
import {indexPlaces} from './placeTree'
import {MapPin,Waves,Play,Save,Plus,X,FolderOpen,Undo2,Redo2,BookOpen,Users,Map as MapIcon,Workflow,Clapperboard,CheckCheck,Flag,GitFork,Settings2,Trash2,ArrowRight,Library,ShieldCheck,Sparkles,Zap,ChevronDown,Clipboard,Download,MessageCircle,CornerDownRight} from 'lucide-react'
import {uid,book,node,choice,label,stats,inspect,sample,doorSample,script,validate} from './model'
import {City} from './City'
import {Board,Num,speaker,colors} from './views'
import {DialogueGrid,StartGuide} from './DialogueGrid'
import {ModeBar,Directory,World,Context} from './Workspace'
const host=window.chrome?.webview,lib=new Map(),root=createRoot(document.getElementById('root'))
let rev=0,bad=0,smoke=false
const send=msg=>host.postMessage(msg)
function handle(e){
 const raw=e.data,i=raw.indexOf('|'),type=i<0?raw:raw.slice(0,i),data=raw.slice(i+1)
 if(type==='book'){try{const b=validate(JSON.parse(data));lib.set(b.id,b)}catch{bad++}}
 else if(type==='ready'||type==='smoke'){
 smoke=type==='smoke'
 const b=smoke?(lib.get(data)||book('原生存档验证')):lib.get(data)||[...lib.values()].sort((a,b)=>b.updated-a.updated)[0]||book()
 root.render(<Desk initial={b}/>)
 }else window.dispatchEvent(new CustomEvent('native',{detail:{type,data}}))
}
if(host){host.addEventListener('message',handle);send('load')}
else {
 window.addEventListener('mock',e=>handle(e.detail))
 const old=localStorage.tideStudio
 if(old)handle({data:'book|'+old})
 handle({data:'ready|'})
}
// 作品是纯 JSON。复制可变容器，撤销历史可复用不可变的图片和表情字符串。
function snapshot(value){
 if(!value||typeof value!=='object')return value
 if(Array.isArray(value))return value.map(snapshot)
 return Object.fromEntries(Object.entries(value).map(([k,v])=>[k,snapshot(v)]))
}
const encode=b=>JSON.stringify(b,null,2)
function Desk({initial}){
 const [b,B]=state(initial),[id,F]=state(b.nodes.some(a=>a.id===b.resume)?b.resume:b.start),[mode,V]=state('剧本'),[modal,M]=state(''),[status,S]=state('正在保存'),[err,E]=state(bad?'有作品文件损坏，已保留原件。可从 History 导入较早版本。':''),[center,C]=state(0),[which,W]=state(0),[search,Q]=state(''),[newName,N]=state(''),[origin,O]=state(b.start),[showTimeline,L]=state(false),[reset,A]=state(0)
 const n=b.nodes.find(a=>a.id===id)||b.nodes.find(a=>a.id===b.start), h=b.chapters.find(a=>a.id===n.chapter), chapter=b.nodes.filter(a=>a.chapter===h.id)
 const back=useRef([]),next=useRef([]),last=useRef({}),current=useRef(b),file=useRef(),closing=useRef(false),timer=useRef(),lastSave=useRef(0)
 const errors=React.useMemo(()=>inspect(b),[b])
 const tree=React.useMemo(()=>indexPlaces(b.places),[b])
 const fields=stats(b)
 const map=byKey(catalog(b))
 const [phoneId,showPost]=state(''),[anchor,setAnchor]=state(''),[backPhone,returnPhone]=state(false)
 function makeNews(t){
   const a=node(h.id,0,Math.max(...chapter.map(v=>v.y+v.choices.length*40))+260)
   a.kind='phone';a.name=t.name+' · 快讯';a.line=t.note
   a.mobile={...settings('time'),channel:'news',title:t.name,day:t.day,hour:t.hour,minute:t.minute}
   edit(d=>d.nodes.push(a));openPhone(a)
 }
 function openPhone(v){
   setAnchor(v.id);showPost(v.kind==='phone'?v.id:'');M('手机')
 }
 const [ruleIndex,setIndex]=state(-1),[scope,setScope]=state('')
 function configure(v,i=-1,field=''){
   returnPhone(modal==='手机');F(v.id);setIndex(i);setScope(field);M('条件与结果')
 }
 const focusRequest=useRef(false)
 React.useLayoutEffect(()=>{
   const input=document.getElementById('line_'+n.id)
   if(focusRequest.current)input?.focus({preventScroll:true})
   focusRequest.current=false
   const el=input?.closest('.passage')
   if(el)el.parentElement.scrollTop=Math.max(0,el.offsetTop-12)
   document.querySelector('.dir-scroll .chosen')?.scrollIntoView({block:'nearest'})
 },[mode,center,b.id])
 function goToNode(x, writeLine=false){
   M('');Q('');select(x)
   if(mode==='节点'&&writeLine)V('双栏')
   focusRequest.current=writeLine
 }
 const select=(x,move=true)=>{F(x);if(move)C(v=>v+1)}
 const commit=d=>{current.current=d;B(d);S('正在保存');clearTimeout(timer.current);timer.current=setTimeout(flush,320)}
 const activeId=useRef(n.id);activeId.current=n.id
 const flush=()=>{
 clearTimeout(timer.current)
 const d={...current.current,resume:activeId.current}
 try{
 const msg=JSON.stringify(d)
 lib.set(d.id,d)
 lastSave.current=++rev
 if(host)send('save|'+d.id+'|'+rev+'|'+msg)
 else {localStorage.tideStudio=msg;S('已保存')}
 }catch(e){E('保存失败，请另存备份。'+e.message);S('保存失败')}
 }
 const edit=fn=>{
 const old=current.current,d=snapshot(old)
 fn(d);d.updated=Date.now()
 const active=document.activeElement
 if(!(active===last.current.el&&Date.now()-last.current.time<850&&['INPUT','TEXTAREA'].includes(active.tagName))){
 back.current.push(old);if(back.current.length>90)back.current.shift()
 }
 last.current={el:active,time:Date.now()};next.current=[];commit(d)
 }
 const undo=(undoing=true)=>{
 const [a,z]=undoing?[back,next]:[next,back]
 if(!a.current.length)return
 last.current={};z.current.push(current.current);const d=a.current.pop();if(!d.nodes.some(v=>v.id===id))select(d.start)
 commit(d);A(v=>v+1)
 }
 useEffect(()=>{
 const on=({detail:{type,data}})=>{
 if(type==='saved'&&+data===lastSave.current){
 S('已保存');if(closing.current)send('closed');else if(smoke)send('passed')
 }
 if(type==='closing'){closing.current=true;flush()}
 if(type==='failed'){closing.current=false;S('保存失败');E(data);send('blocked')}
 if(type==='exported')M('')
 }
 window.addEventListener('native',on);flush()
 return()=>window.removeEventListener('native',on)
 },[])
 useEffect(()=>{
 const k=e=>{
 if(e.isComposing)return
 if(e.key==='Escape'){M('');E('')}
 if(!e.ctrlKey)return
 const key=e.key.toLowerCase()
 if(key==='s'){e.preventDefault();flush()}
 if(key==='n'){e.preventDefault();N('');M('新建作品')}
 if(key==='o'){e.preventDefault();M('作品库')}
 if(['z','y'].includes(key)&&!modal){e.preventDefault();undo(key==='z'&&!e.shiftKey)}
 if(key==='enter'&&!modal){e.preventDefault();branch(n.id)}
 }
 window.addEventListener('keydown',k);return()=>window.removeEventListener('keydown',k)
 })
 function open(d){
 flush();back.current=[];next.current=[];last.current={}
 commit(d);activeId.current=d.nodes.some(a=>a.id===d.resume)?d.resume:d.start;F(activeId.current);A(v=>v+1);W(0);Q('');M('');V('剧本')
 }
 const mod=(fn,x=n.id)=>edit(d=>fn(d.nodes.find(a=>a.id===x)))
 const setChapter=(key,value)=>edit(d=>d.chapters.find(a=>a.id===h.id)[key]=value)
 const showActor=v=>{W(Math.max(0,b.actors.findIndex(a=>a.id===v.speaker)));M('人物')}
 const changeView=t=>{V(t);Q('')}
 function branch(from,ci,loose=false){
 if(!loose&&ci==null&&b.nodes.find(a=>a.id===from)?.kind==='phone'){openPhone(b.nodes.find(a=>a.id===from));return}
 const source=b.nodes.find(a=>a.id===from)
 if(!loose&&ci==null&&linear(source)){
   if(source.choices[0]?.to){goToNode(source.choices[0].to);return}
   if(source.choices.length)ci=0
 }
 let target=node(source.chapter,loose?source.x:source.x+365,source.y+(loose?290:0))
 target.speaker=source.speaker
 if(!loose)target.place=source.place
 while(b.nodes.some(a=>a.chapter===target.chapter&&Math.abs(a.x-target.x)<300&&Math.abs(a.y-target.y)<210+a.choices.length*38))target.y+=245
 edit(d=>{
 const item=d.nodes.find(a=>a.id===from)
 if(!loose){
 if(ci==null)nextBranch(item,choice(target.id,decision(item)?'新判断':item.choices.length?'新选项':'继续'))
 else item.choices[ci].to=target.id
 }
 d.nodes.push(target)
 })
 select(target.id);M('')
 focusRequest.current=true
 }
 function actor(){
 const a={id:uid(),name:'新人物',bio:'',initial:0}
 edit(d=>d.actors.push(a));W(b.actors.length);M('人物')
 }
 function run(x){O(x);M('试玩')}
 function output(txt){
 const data=txt?script(b):encode(b), name=b.title.replace(/[|\\/:*?"<>]/g,'_').slice(0,80)||'故事'
 if(host)send('export|'+name+'|'+(txt?'txt':'json')+'|'+data)
 else {const a=document.createElement('a');a.download=name+(txt?'.txt':'.tide.json');a.href=URL.createObjectURL(new Blob([data]));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)}
 }
 const who=b.actors[which]||b.actors[0]
 const changeActor=fn=>edit(d=>fn(d.actors.find(a=>a.id===who.id)))
 const nav=[['作品库',Library],['剧情',Workflow],['手机',Smartphone],['时间线',CalendarDays],['地点',MapPin],['世界',MapIcon],['人物',Users],['主角特质',Sparkles],['章节',BookOpen],['状态库',Settings2],['变量',Zap],['演出',Clapperboard],['写作助手',Sparkles]]
 const tracks=n.cues, duration=Math.max(8,...tracks.map(t=>t.time+t.duration))
 const [grid,viewGrid]=state({})
 function write(v){
 const canGrid=mode==='剧本'&&manual(v)&&v.kind!=='phone'&&v.choices.length>0
 const compact=canGrid&&(grid[v.id]??v.choices.some(c=>c.response))
 const update=fn=>mod(fn,v.id)
 return <div key={v.id} className={'passage '+(compact?'compact-round ':'')+(n.id===v.id?'selected':'')} onFocus={()=>F(v.id)} onMouseDown={()=>F(v.id)}>
 {v.id===b.start&&mode==='剧本'&&<StartGuide {...{b,run,openPhone}} go={goToNode}/>}
 <div className="flex"><input className="nodename" aria-label="段落标题" placeholder="段落标题，例如 雨夜来电" value={v.name} onChange={e=>update(a=>a.name=e.target.value)}/><button title="设为全篇开场" disabled={v.kind==='phone'&&v.mobile.mode==='after'} className={b.start===v.id?'mint':''} onClick={()=>edit(d=>d.start=v.id)}><Flag/></button><button title="删除节点" disabled={chapter.length===1} onClick={()=>{F(v.id);M('删除节点')}}><Trash2/></button></div>
 {compact?<div className="round-meta"><span>{speaker(b,v)}　{tree.paths.get(v.place)||''}</span><button onClick={()=>viewGrid({...grid,[v.id]:false})}>修改人物、地点与动作</button></div>:<KindBar b={b} v={v} edit={edit} update={update} logic={field=>configure(v,-1,field)} manage={()=>M('状态库')}/>}
 {v.kind==='phone'?<div className="phone-summary" tabIndex={-1} id={'line_'+v.id}>
 <strong>{channels[v.mobile.channel]} · {v.mobile.mode==='outbound'?'主角':speaker(b,v)}</strong>
 <p>{phoneText(v)||'尚未填写正文'}</p>
 {v.choices.map(c=><small key={c.id}>{answerText(c)} → {c.to?label(b.nodes.find(a=>a.id===c.to)):'返回剧情'}</small>)}
 <button onClick={()=>openPhone(v)}><Smartphone/>编辑手机内容与分支</button></div>:<>
 {!compact&&<><div className="place-picker">
 <MapPin/><span>场景地点</span>
 {tree.ordered.length>0&&<select aria-label="场景地点" title={tree.paths.get(v.place)} value={v.place} onChange={e=>update(a=>a.place=e.target.value)}>
 <option value="">未设置</option>{tree.ordered.map(p=><option key={p.id} value={p.id}>{tree.paths.get(p.id)}</option>)}</select>}
 <button onClick={()=>{F(v.id);M('地点')}}>{tree.ordered.length?'管理地点':'＋ 创建地点'}</button>

 </div>
 {v.kind!=='phone'&&<div className="speaker"><span className="speaker-label">说话人</span><select aria-label="说话人" value={v.speaker} onChange={e=>update(a=>a.speaker=e.target.value)}><option value="">旁白</option>{b.actors.map(a=><option key={a.id} value={a.id}>{a.name}</option>)}</select><button title="添加人物" onClick={actor}><Plus/></button><input aria-label="表情或语气" value={v.mood} placeholder="表情 / 语气" onChange={e=>update(a=>a.mood=e.target.value)}/></div>}</>}
 <div className="field-caption">{manual(v)?'台词或旁白':'执行说明 · 可选'}<div className="grow"/><button onClick={()=>openPhone(v)}><Smartphone/>安排手机剧情</button></div>
 <textarea className="speech" id={'line_'+v.id} placeholder={v.kind==='phone'?'编辑消息正文…':manual(v)?'从这里开始写台词或旁白…':'执行时展示的说明（可留空）'} value={v.line} rows={Math.min(16,Math.max(compact?2:3,v.line.split('\n').length+Math.ceil(v.line.length/(mode==='剧本'?52:19))))} onChange={e=>update(a=>a.line=e.target.value)}/>
 {(!compact||v.stage)&&<><div className="field-caption">动作与走位 · 可选</div>
 <textarea className="stage" rows={1} placeholder="例如：她收起手机，退到门后。" value={v.stage} onChange={e=>update(a=>a.stage=e.target.value)}/></>}
 <div className="heading"><GitFork/>{v.kind==='phone'?'手机回复':manual(v)?'玩家选项':decision(v)?'依次判断':linear(v)?'执行后':'抽取分支'} <small>{v.choices.length||'无 · 到此结束'}</small><div className="grow"/>{canGrid&&<button onClick={()=>viewGrid({...grid,[v.id]:!compact})}>{compact?'详细编辑':'表格编辑'}</button>}{!linear(v)&&<button onClick={()=>update(a=>nextBranch(a,choice('',decision(a)?'新判断':'')))}><Plus/>{decision(v)?'ELSE IF':'选项'}</button>}</div>
 {compact?<DialogueGrid {...{v,b,map,update,configure}}/>:v.choices.map((c,i)=>{
 const alter=fn=>update(a=>fn(a.choices[i]))
 return <div key={c.id} className="choice" style={{'--accent':colors[i%5]}}>
 <div className="flex"><b>{tag(v,i)}</b><textarea rows={Math.max(1,Math.ceil(c.text.length/14))} aria-label="选项文本" placeholder={manual(v)?'玩家会怎么回答？':'填写分支名称'} value={c.text} onChange={e=>alter(k=>k.text=e.target.value)}/><button disabled={linear(v)||decision(v)&&(i===v.choices.length-1||v.choices.length===2)} title="移除选项" onClick={()=>update(a=>a.choices.splice(i,1))}><X/></button></div>
 {manual(v)&&<><div className="response-edit"><small>{v.speaker?speaker(b,v):'本段'}回应</small><textarea rows={1} aria-label="选择后回应" value={c.response||''} placeholder="可选 · 选中后先说这句话，再进入下一段" onChange={e=>alter(k=>k.response=e.target.value)}/></div>
 <label className="quiet-pick"><input type="checkbox" checked={!!c.silent} onChange={e=>alter(k=>k.silent=e.target.checked)}/>操作按钮，不显示成主角台词</label></>}
 <div className="flex"><CornerDownRight/><select aria-label="选项去向" className="grow" value={c.to} onChange={e=>alter(k=>k.to=e.target.value)}><option value="">结束剧情</option>{b.chapters.map(g=><optgroup key={g.id} label={g.name}>{b.nodes.filter(a=>a.chapter===g.id&&!(a.kind==='phone'&&a.mobile.mode==='after')).map((a,j)=><option key={a.id} value={a.id}>{j+1} · {label(a)}</option>)}</optgroup>)}</select>{c.to?<button title="跳转目标" onClick={()=>{select(c.to);document.getElementById('line_'+c.to)?.scrollIntoView({block:'center'})}}><ArrowRight/></button>:<button onClick={()=>branch(v.id,i)}>接新节点</button>}</div>
 {manual(v)&&<button className="trait-link" onClick={()=>configure(v,i)}>特质门槛{condition(c)&&c.hidden?' · 不满足时隐藏':''}</button>}
 {!manual(v)||c.rule||c.effects.some(e=>e.set!==undefined||!fields.some(f=>f.id===e.key))?
 <RouteTools n={v} c={c} i={i} update={update} logic={()=>configure(v,i)} fields={map}/>:
 <details><summary><Settings2/>条件与结果 {c.when?'· 有门槛 ':''}{c.effects.map((a,j)=><em key={j}>{fields.find(m=>m.id===a.key)?.name} {a.delta>0?'+':''}{a.delta}</em>)}</summary>
 <button className="mint" onClick={()=>configure(v,i)}>高级条件与结果 · AND / OR / NOT</button>
 {!fields.length?<button onClick={()=>M('变量')}>创建数值变量</button>:<>
 <div className="flex"><select className="grow" value={c.when} onChange={e=>alter(k=>k.when=e.target.value)}><option value="">无条件</option>{fields.map(f=><option key={f.id} value={f.id}>{f.name}</option>)}</select>
 {c.when&&<><select value={c.op} onChange={e=>alter(k=>k.op=e.target.value)}>{['≥','≤','='].map(o=><option key={o}>{o}</option>)}</select><Num value={c.limit} onChange={s=>alter(k=>k.limit=s)}/></>}</div>
 {c.when&&<input className="wide" placeholder="不可选时提示" value={c.why} onChange={e=>alter(k=>k.why=e.target.value)}/>}
 {c.effects.map((a,j)=><div key={j} className="flex"><select className="grow" value={a.key} onChange={e=>alter(k=>k.effects[j].key=e.target.value)}>{fields.map(f=><option key={f.id} value={f.id}>{f.name}</option>)}</select>增减<Num value={a.delta} onChange={s=>alter(k=>k.effects[j].delta=s)}/><button onClick={()=>alter(k=>k.effects.splice(j,1))}><X/></button></div>)}
 <button onClick={()=>alter(k=>k.effects.push({key:fields[0].id,delta:1}))}><Plus/>数值变化</button></>}
 </details>}</div>})}
 <button className="wide add" onClick={()=>branch(v.id)}><Plus/>{decision(v)?'新增判断并续写':linear(v)?v.choices[0]?.to?'前往下一段':'连接下一段':v.choices.length?'另写一条分支':'续写下一段'} <small>Ctrl ↵</small></button></>}
 </div>
 }
 const writer=<div className="script"><div className="tabs"><MessageCircle/><span className="chapter-tab">{mode==='剧本'?h.name:'编辑当前段落'}</span>{mode==='剧本'&&<button title="查看本章开场日期与灾害时间线" onClick={()=>M('时间线')}><CalendarDays/>{chapterClock(b,h,true)}</button>}<div className="grow"/><button onClick={()=>M('世界')}><BookOpen/>本章背景</button><button onClick={()=>run(n.id)}><Play/>从此试玩</button></div><div className="scroll" key={mode==='剧本'?h.id:n.id}>{mode==='剧本'?chapter.map(write):write(n)}</div></div>
 return <><header inert={!!(modal||err)} aria-hidden={!!(modal||err)}><div className="brand"><Waves/>潮汐 <small>本地剧情工作台</small></div><input aria-label="作品名" className="booktitle" value={b.title} onChange={e=>edit(d=>d.title=e.target.value)} placeholder="作品名"/><button onClick={()=>M('作品库')}><Library/>作品库</button><button onClick={()=>{N('');M('新建作品')}}><Plus/>新建</button><div className="grow"/><small className="autosave"><CheckCheck/>{status}</small>
 <button title="撤销 Ctrl Z" disabled={!back.current.length} onClick={()=>undo()}><Undo2/></button><button title="重做 Ctrl Y" disabled={!next.current.length} onClick={()=>undo(false)}><Redo2/></button>
 <button onClick={()=>M('检查')}><ShieldCheck/>检查 {errors.length||''}</button><button onClick={()=>M('保存与导出')}><Save/>保存</button><button className="primary" onClick={()=>run(b.start)}><Play fill="currentColor"/>试玩</button></header>
 <main inert={!!(modal||err)} aria-hidden={!!(modal||err)} className="studio-work"><Directory key={b.id} {...{b,h,n,tree,search,Q,edit,modal,openPhone,showActor}} go={goToNode} menu={M} tools={nav.slice(2)}/>
 <section className="work-main"><ModeBar mode={mode} change={changeView} add={()=>branch(n.id,null,true)}/>
 {mode==='剧本'?writer:<><div className="canvas"><Board key={h.id+mode+reset} {...{b,h,select,edit,branch,center,tree}} focus={n.id}/><div className="guide">{n.choices.length?'拖动选项右侧圆点，连接到目标左侧':mode==='节点'?'选择卡片后，点右侧「编辑这段剧情」。':!n.place&&!n.line?'点「地点」选场景，或直接在右侧写第一句。':!n.line?'在右侧选择说话人，填写台词或旁白。':'点「续写下一段」继续，或在这里结束。'}</div></div>
 <div className="timeline"><div className="flex"><button onClick={()=>L(!showTimeline)}><Clapperboard/>演出时间轴</button><small>{tracks.length} 段　{duration}s</small><div className="grow"/><button onClick={()=>M('演出')}><Settings2/>编辑</button></div>
 {showTimeline&&(tracks.length?tracks.map((t,i)=><div key={i} className="track"><span>{t.kind}</span><div><button onClick={()=>M('演出')} style={{marginLeft:t.time/duration*100+'%',width:t.duration/duration*100+'%',color:colors[i%5]}}>{t.name}</button></div></div>):<button className="wide empty" onClick={()=>M('演出')}><Plus/>为此节点添加镜头、动作或声音</button>)}</div></>}
 </section>{mode==='双栏'?writer:<Context {...{b,h,n,tree,openPhone,showActor,mode,run}} menu={M} go={goToNode} change={changeView}/>}</main>
 <input type="file" hidden ref={file} accept=".json" onChange={async e=>{
 const f=e.target.files[0];e.target.value='';if(!f)return
 try{const d=validate(JSON.parse(await f.text()));d.id=uid();d.title+=' · 恢复副本';d.updated=Date.now();open(d)}catch(ex){E('无法打开文件。'+ex.message)}
 }}/>
 {(modal||err)&&<div className="mask" onMouseDown={e=>{if(e.target===e.currentTarget){M('');E('')}}}><div className={'modal '+(modal==='时间线'?'time-modal':modal==='手机'?'mobile-modal':modal==='地点'?'locations':modal==='试玩'?'simulation':modal==='条件与结果'?'logic-wide':'')} role="dialog"><div className="flex"><h2>{err?'提示':modal==='地点'?'场景地点':modal==='世界'?'故事背景与开场状态':modal==='时间线'?'灾害时间线':modal}</h2><div className="grow"/><button aria-label="关闭" onClick={()=>{M('');E('')}}><X/></button></div>
 {err?<p>{err}</p>:<>
 {modal==='新建作品'&&<form onSubmit={e=>{e.preventDefault();open(book(newName.trim()||'未命名故事'))}}><input autoFocus className="wide" placeholder="作品名称" value={newName} onChange={e=>N(e.target.value)}/><p>从一章、一段开场开始。原作品保存在作品库中。</p><button className="primary">开始写作</button></form>}
 {modal==='作品库'&&<><div className="flex wrap"><button className="primary" onClick={()=>{N('');M('新建作品')}}>新建作品</button><button onClick={()=>file.current.click()}>导入备份</button><button onClick={()=>open(mediaSample())}>图文与锁屏示例</button><button onClick={()=>open(socialSample([nightPhoto()]))}>手机互动示例</button><button onClick={()=>open(phoneSample())}>手机与性格示例</button><button onClick={()=>open(doorSample())}>NPC 决策示例</button><button onClick={()=>open(sample())}>打开借水示例</button>{host&&<button onClick={()=>send('folder')}><FolderOpen/>目录</button>}</div>
 <p>每部作品独立保存。导入时创建副本，不会覆盖原件。</p>
 {[...lib.values()].sort((a,z)=>(z.updated||0)-(a.updated||0)).map(v=><button className="option" key={v.id} onClick={()=>v.id===b.id?M(''):open(v)}>{v.title||'未命名'}{v.id===b.id?' · 当前':''}<small>{v.nodes.length} 节点　{v.updated?new Date(v.updated).toLocaleString():''}</small></button>)}</>}
 {modal==='保存与导出'&&<><h3>{b.title} · {status}</h3><p>自动保存到「文档 / TideStudio」，每小时首次覆盖时保留上一版到 History。可从作品库导入备份。导出的作品文件含分支、人物和演出，纯文本用于阅读。</p><div className="flex wrap"><button onClick={()=>{flush();M('')}}>立即保存</button><button className="primary" onClick={()=>output(false)}>另存完整备份</button><button onClick={()=>output(true)}>导出剧本 TXT</button>{host&&<button onClick={()=>send('folder')}>作品目录</button>}</div></>}
 {modal==='手机'&&<PhoneDesk b={b} active={phoneId} anchorId={anchor} select={showPost} go={x=>{V('双栏');goToNode(x)}} rules={configure} edit={edit} play={run} actor={()=>M('人物')}/>}
 {modal==='主角特质'&&<Traits b={b} edit={edit}/>}
 {modal==='状态库'&&<StateLibrary b={b} edit={edit} variables={()=>M('变量')}/>}
 {modal==='条件与结果'&&<RuleEditor b={b} n={n} index={ruleIndex} scope={scope} manage={()=>M('主角特质')} update={mod} done={()=>M(backPhone?'手机':'')}/>}
 {modal==='试玩'&&<Preview b={b} start={origin} locate={goToNode}/>}
 {modal==='删除节点'&&<><p>删除「{label(n)}」后，指向它的选项会改为结束，关联推送需重新指定触发节点。若它是开场，本章另一节点将接替开场。可撤销。</p><button onClick={()=>{const other=chapter.find(a=>a.id!==n.id);edit(d=>{d.nodes=d.nodes.filter(a=>a.id!==n.id);for(const v of d.nodes){if(v.mobile?.anchor===n.id)v.mobile.anchor='';for(const c of v.choices)if(c.to===n.id)c.to=''};if(d.start===n.id)d.start=other.id});select(other.id);M('')}}>确认删除</button></>}
 {modal==='检查'&&<><p>检查结构、空条件、冲突门槛和重复赋值。复杂分支请结合试玩确认。</p>{!errors.length&&<em>基础检查通过</em>}{errors.map(({id,msg,time},i)=><button className="option" key={i} onClick={()=>{if(time){M('时间线');return}select(id);V('双栏');M('')}}>{label(b.nodes.find(v=>v.id===id))} · {msg}<ArrowRight/></button>)}</>}
 {modal==='地点'&&<Places b={b} n={n} tree={tree} edit={edit} go={goToNode}/>}
 {modal==='时间线'&&<Timeline {...{b,h,edit,openPhone,makeNews}} menu={M}/>}
 {modal==='世界'&&<World {...{b,h,edit,setChapter,tree}} menu={M}/>}
 {modal==='章节'&&<><div className="flex wrap">{b.chapters.map(v=><button key={v.id} className={v.id===h.id?'chosen':''} onClick={()=>select(b.nodes.find(a=>a.chapter===v.id).id)}>{v.name||'无标题'}</button>)}</div>
 <h4>章名与类型</h4><div className="flex"><input className="grow" value={h.name} onChange={e=>setChapter('name',e.target.value)}/><select value={h.kind} onChange={e=>setChapter('kind',e.target.value)}><option>主线</option><option>支线</option></select></div>
 <p>新章节独立创建。回到前一章，在选项去向中选中跨章目标即可连接。</p>
 <button onClick={()=>{const g={id:uid(),name:'第 '+(b.chapters.length+1)+' 章',scene:'',kind:'主线'},a=node(g.id);a.name='开场';edit(d=>{d.chapters.push(g);d.nodes.push(a)});select(a.id)}}><Plus/>新建章节</button></>}
 {modal==='人物'&&<><div className="flex wrap">{b.actors.map((a,i)=><button key={a.id} className={a.id===who.id?'chosen':''} onClick={()=>W(i)}>{a.name||'未命名'}</button>)}<button onClick={actor}><Plus/>新建人物</button></div>
 {who&&<><h4>姓名和初始关系</h4><div className="flex"><input className="grow" value={who.name} onChange={e=>changeActor(a=>a.name=e.target.value)}/>玩家 → 好感 <Num value={who.initial} onChange={s=>changeActor(a=>a.initial=s)}/></div>
 <Personality key={who.id} b={b} actor={who} edit={edit}/><h4>人物小传、关系与说话习惯</h4><textarea rows={5} value={who.bio} onChange={e=>changeActor(a=>a.bio=e.target.value)}/><button className="primary" onClick={()=>{mod(a=>a.speaker=who.id);M('')}}>设为当前说话人</button></>}</>}
 {modal==='变量'&&<><p>可按类别添加物品、任务或记忆。0 表示没有，1 表示已有。事件发生后可判断已过分钟，未发生时为 -1。</p>
 {b.vars.map((a,i)=><div key={a.id} className="flex field wrap"><select aria-label="变量类别" value={a.scope||'自定义'} disabled={b.nodes.some(t=>t.eventId===a.id)||JSON.stringify(b.nodes).includes(a.id+'.elapsed')} onChange={e=>edit(d=>d.vars[i].scope=e.target.value)}>{['自定义','NPC 记忆','NPC 物资','玩家物品','剧情事件','任务'].map(t=><option key={t}>{t}</option>)}</select>
 <select aria-label="变量所属人物" value={a.owner||''} onChange={e=>edit(d=>d.vars[i].owner=e.target.value)}><option value="">全局</option>{b.actors.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select>
 <input className="grow" value={a.name} onChange={e=>edit(d=>d.vars[i].name=e.target.value)}/>初始值 <Num value={a.initial} onChange={s=>edit(d=>d.vars[i].initial=s)}/></div>)}
 <button onClick={()=>edit(d=>d.vars.push({id:uid(),name:'变量 '+(d.vars.length+1),initial:0}))}><Plus/>新建变量</button></>}
 {modal==='演出'&&<><p>「{label(n)}」的分镜草稿。每段独立设置开始秒数和持续秒数。</p>
 {tracks.map((a,i)=><div key={i} className="flex field"><select value={a.kind} onChange={e=>mod(v=>v.cues[i].kind=e.target.value)}>{['镜头','动作','声音','表情','走位'].map(o=><option key={o}>{o}</option>)}</select><input className="grow" value={a.name} onChange={e=>mod(v=>v.cues[i].name=e.target.value)}/>起 <Num key={'a'+i} value={a.time} onChange={s=>mod(v=>v.cues[i].time=Math.max(0,s))}/>长 <Num key={'b'+i} value={a.duration} onChange={s=>mod(v=>v.cues[i].duration=Math.max(1,s))}/><button onClick={()=>mod(v=>v.cues.splice(i,1))}><X/></button></div>)}
 <button onClick={()=>mod(a=>a.cues.push({kind:'镜头',name:'新片段',time:0,duration:3}))}><Plus/>添加片段</button></>}
 {modal==='写作助手'&&<><p>选中复制给 AI 进行润色。软件不上传剧情，也不在本地调用模型。</p><textarea rows={12} readOnly onFocus={e=>e.target.select()} value={['请按角色口吻扩写本段，提供两种台词并检查每个选项的动机、前提与后果，保留已有事实和数值。',b.world,h.scene,...scheduleText(b,map),tree.paths.get(n.place),tree.byId.get(n.place)?.notes,speaker(b,n),b.actors.find(a=>a.id===n.speaker)?.bio,n.stage,n.line,JSON.stringify(n.choices),JSON.stringify(fields.map(({id,name,initial})=>({id,name,initial})))].join('\n')}/></>}
 </>}
 </div></div>}</>
}
