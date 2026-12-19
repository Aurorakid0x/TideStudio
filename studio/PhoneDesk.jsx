import React,{useState} from 'react'
import {Plus,Trash2,ArrowRight,Settings2} from 'lucide-react'
import {Handset} from './Handset'
import {channels,settings,schedules,thread,asTime,phoneIssues,subject} from './mobile'
import {choice,label,node,uid} from './model'
import {catalog,byKey,describe,condition,group} from './rules'

function Groups({b,edit,id,select}){
 const g=b.groups.find(a=>a.id===id)||b.groups[0]
 function add(){
   const key=uid()
   edit(d=>d.groups.push({id:key,name:'新群聊 '+(b.groups.length+1),members:b.actors.map(a=>a.id)}))
   select(key)
 }
 return <><div className="flex wrap">{b.groups.map(item=><button className={g===item?'chosen':''} key={item.id} onClick={()=>select(item.id)}>{item.name}</button>)}
 <button onClick={add}><Plus/>新建群聊</button></div>
 {g&&<>
 <h4>群名称</h4><input className="wide" aria-label="群名称" value={g.name} onChange={e=>edit(d=>d.groups.find(a=>a.id===g.id).name=e.target.value)}/>
 <h4>群成员 · 主角已加入</h4>
 {b.actors.map(a=>{
 const used=b.nodes.some(n=>n.kind==='phone'&&n.mobile.group===g.id&&n.mobile.channel==='group'&&n.speaker===a.id)
 return <label key={a.id} className="membership"><input type="checkbox" checked={g.members.includes(a.id)} disabled={used} onChange={e=>edit(d=>{
   const v=d.groups.find(t=>t.id===g.id)
   v.members=e.target.checked?[...v.members,a.id]:v.members.filter(k=>k!==a.id)
 })}/>{a.name} {used&&<small>已安排发言</small>}</label>
 })}
 <button disabled={b.nodes.some(n=>n.mobile?.group===g.id)} onClick={()=>edit(d=>d.groups=d.groups.filter(a=>a.id!==g.id))}><Trash2/>删除未使用的群聊</button>
 </>}</>
}

export function PhoneDesk({b,active,anchorId,edit,select,go,rules,play,actor}){
 const all=b.nodes.filter(v=>v.kind==='phone').sort((a,z)=>Number(a.mobile.mode==='flow')-Number(z.mobile.mode==='flow'))
 const [groups,G]=useState(false),[groupId,choose]=useState(''),[search,Q]=useState('')
 const v=all.find(a=>a.id===active)||all.find(a=>a.mobile.mode==='hook'&&a.mobile.anchor===anchorId)||all[0],m=v?.mobile
 const map=byKey(catalog(b))
 const update=fn=>edit(d=>fn(d.nodes.find(a=>a.id===v.id)))
 const change=patch=>update(a=>Object.assign(a.mobile,patch))
 const groupFor=id=>b.groups.find(g=>g.id===id)
 const speakers=m?.channel==='group'?b.actors.filter(a=>groupFor(m.group)?.members.includes(a.id)):b.actors
 const anchor=b.nodes.find(x=>x.id===anchorId)||b.nodes[0]
 function add(channel){
   const chapter=anchor.chapter
   const y=Math.max(...b.nodes.filter(n=>n.chapter===chapter).map(n=>n.y+n.choices.length*40))+245
   const a=node(chapter,0,y)
   a.name=channels[channel]+' '+(all.length+1)
   a.kind='phone'
   a.mobile={...settings('hook',anchor.id),channel}
   const initial=groupFor(groupId)||b.groups[0]
   if(channel==='group')a.mobile.group=initial?.id||''
   a.speaker=channel==='news'?'':(channel==='group'?initial?.members[0]:b.actors[0]?.id)||''
   edit(d=>d.nodes.push(a));select(a.id);Q('');G(false)
 }
 function pickChannel(channel){
   update(a=>{
     const g=groupFor(a.mobile.group)||b.groups[0]
     if(channel==='group'){
       a.mobile.group=g?.id||''
       if(!g?.members.includes(a.speaker))a.speaker=g?.members[0]||''
     }else if(channel==='news')a.speaker=''
     else if(!a.speaker)a.speaker=b.actors[0]?.id||''
     a.mobile.channel=channel
   })
 }
 const options=b.nodes.map(t=><option key={t.id} value={t.id}>{b.chapters.find(c=>c.id===t.chapter)?.name} / {label(t)}</option>)
 const post=v&&{node:v.id,sender:v.speaker,reply:null,at:m.mode==='time'?asTime(m):asTime({day:1,hour:18,minute:0,...b.defaults})}
 return <div className="phone-desk">
 <div className="phone-list">
 <b>新建推送</b>
 <div className="channels">{Object.entries(channels).map(([id,name])=><button key={id} onClick={()=>add(id)}><Plus/>{name}</button>)}</div>
 <div className="flex"><button onClick={()=>actor()}>人物与联系人</button><button className={groups?'chosen':''} onClick={()=>G(!groups)}>群管理</button></div>
 <input className="wide" placeholder="搜索消息、群、联系人" value={search} onChange={e=>Q(e.target.value)}/>
 {all.filter(a=>(a.line+a.name+subject(b,a)+a.mobile.title).includes(search)).map(a=>
  <button className={'letter '+(a===v&&!groups?'chosen':'')} key={a.id} onClick={()=>{select(a.id);G(false)}}>
   <small>{channels[a.mobile.channel]} · {subject(b,a)}</small><b>{label(a)}</b><small>{a.line||'待填写'}</small>
  </button>)}
 </div>
 <div className="compose" key={groups?'groups':v?.id}>
 {groups?<><div className="flex"><h3>微信群聊</h3><div className="grow"/><button onClick={()=>G(false)}>返回消息</button></div>
 <Groups {...{b,edit}} id={groupId} select={choose}/></>:!v?<>
 <h3>给主角发第一条消息</h3><p>① 在左侧选一种推送。联系人来自人物档案。</p><p>② 设置发信人、内容和送达时机。</p><p>③ 添加多条回复，连接已有节点。从头试玩验证实际送达与分支。</p></>:<>
 <div className="flex"><input className="grow" aria-label="消息节点名" value={v.name} onChange={e=>update(a=>a.name=e.target.value)}/><button onClick={()=>go(v.id)}>画布定位<ArrowRight/></button></div>
 <h4>发送内容</h4>
 <div className="flex wrap"><select aria-label="手机频道" value={m.channel} onChange={e=>pickChannel(e.target.value)}>{Object.entries(channels).map(([id,name])=><option key={id} value={id}>{name}</option>)}</select>
 {m.channel==='group'&&<select aria-label="目标群聊" value={m.group} onChange={e=>update(a=>{a.mobile.group=e.target.value;a.speaker=groupFor(e.target.value)?.members[0]||''})}>
 <option value="">选择群聊</option>{b.groups.map(g=><option key={g.id} value={g.id}>{g.name}</option>)}</select>}
 {m.channel!=='news'?<select aria-label="发信人" className="grow" value={v.speaker} onChange={e=>update(a=>a.speaker=e.target.value)}>
 <option value="">选择发信人</option>{speakers.map(a=><option key={a.id} value={a.id}>{a.name}</option>)}</select>:<input aria-label="新闻来源" className="grow" value={m.source} placeholder="新闻来源" onChange={e=>change({source:e.target.value})}/>}
 </div>
 {m.channel==='news'&&<input aria-label="新闻标题" className="wide" placeholder="新闻标题" value={m.title} onChange={e=>change({title:e.target.value})}/>}
 <textarea rows={3} aria-label="消息内容" placeholder="输入消息或正文…" value={v.line} onChange={e=>update(a=>a.line=e.target.value)}/>
 <h4>什么时候送达？</h4>
 <div className="flex wrap"><select aria-label="送达方式" value={m.mode} onChange={e=>update(a=>{
   a.mobile.mode=e.target.value
   if(e.target.value==='state'&&!a.pushRule)a.pushRule=group()
 })}>{Object.entries(schedules).map(([id,name])=><option key={id} value={id}>{name}</option>)}</select>
 {m.mode==='hook'&&<select aria-label="触发节点" className="grow" value={m.anchor} onChange={e=>change({anchor:e.target.value})}><option value="">选择剧情节点</option>{options.filter(o=>o.key!==v.id)}</select>}
 {m.mode==='time'&&['day','hour','minute'].map((k,i)=><label key={k}><input type="number" aria-label={['第几天','几点','几分'][i]} value={m[k]} onChange={e=>change({[k]:Math.min([99999,23,59][i],Math.max(i?0:-9999,Math.trunc(+e.target.value)))})}/>{['天','时','分'][i]}</label>)}
 </div>
 {m.channel==='dm'&&m.mode==='flow'&&<label className="membership"><input type="checkbox" checked={!!m.respond} onChange={e=>change({respond:e.target.checked})}/>由刚才的来信人回复（无来信时用指定联系人）</label>}
 {m.mode==='flow'?<p>连线进入时立即发送，有选项时等待手机回复。无回复选项则结束本段。来自后台推送的支线结束后会返回原剧情。</p>:<>
 <div className="flex wrap"><button onClick={()=>rules(v,-1,'pushRule')}><Settings2/>{v.pushRule?'编辑':'添加'}推送条件</button>
 {m.mode!=='state'&&v.pushRule&&<button onClick={()=>update(a=>delete a.pushRule)}>移除条件</button>}</div>
 {v.pushRule&&<small>{describe(v.pushRule,map)}</small>}
 <p>后台送达一次，不打断剧情。{m.mode==='time'?'按游戏时间，到点或超过时检查。':''}若另有剧情连线直接进入此节点，则立即发送并等待回复。</p>
 </>}
 {phoneIssues(b,v).map(t=><div key={t} className="danger">{t}</div>)}
 <div className="flex"><h4>回复与分支</h4><div className="grow"/><button onClick={()=>update(a=>a.choices.push(choice()))}><Plus/>添加回复</button></div>
 {v.choices.map((c,i)=><div className="phone-choice" key={c.id}>
 <div className="flex"><input aria-label={'回复 '+(i+1)} className="grow" placeholder="玩家的回复内容" value={c.text} onChange={e=>update(a=>a.choices[i].text=e.target.value)}/>
 <button title="删除回复" onClick={()=>update(a=>a.choices.splice(i,1))}><Trash2/></button></div>
 <div className="flex"><select className="grow" aria-label={'回复去向 '+(i+1)} value={c.to} onChange={e=>update(a=>a.choices[i].to=e.target.value)}>
 <option value="">结束本段</option>{options}</select><button onClick={()=>rules(v,i)}>条件与结果</button></div>
 {condition(c)&&<small>{describe(condition(c),map)}</small>}
 </div>)}
 </>}
 </div>
 <div className="phone-look">
 <div className="flex"><small>排版预览 · 含隐藏选项</small><button className="primary" onClick={()=>play(b.start)}>从头试玩</button></div>
 <Handset key={v?.id} b={b} posts={post?[post]:[]} time={post?.at??1080} focus={v?thread(v,v.speaker):''}/>
 </div></div>
}
