import {LockScreen} from './LockScreen'
import {clockFor} from './time'
import React,{useState} from 'react'
import {Plus,Trash2,ArrowRight,Settings2} from 'lucide-react'
import {mediaLabel,answerText} from './media'
import {Attachments} from './Attachments'
import {Handset} from './Handset'
import {automatic,isLike,validParent,channels,settings,schedules,thread,asTime,phoneIssues,subject} from './mobile'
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
 const [lockMode,L]=useState(false)
 const first=b.nodes.find(a=>a.id===b.start)
 const [highlight,showMedia]=useState(null)
 const [groups,G]=useState(false),[groupId,choose]=useState(''),[search,Q]=useState('')
 const v=all.find(a=>a.id===active)||all.find(a=>a.mobile.mode==='hook'&&a.mobile.anchor===anchorId)||all[0],m=v?.mobile
 const map=byKey(catalog(b))
 const update=fn=>edit(d=>fn(d.nodes.find(a=>a.id===v.id)))
 const change=patch=>update(a=>Object.assign(a.mobile,patch))
 const groupFor=id=>b.groups.find(g=>g.id===id)
 const speakers=m?.channel==='group'?b.actors.filter(a=>groupFor(m.group)?.members.includes(a.id)):b.actors
 const anchor=b.nodes.find(x=>x.id===anchorId)||b.nodes[0]
 const out=m?.mode==='outbound',after=m?.mode==='after',social=m?.channel==='moments'
 const previous=after&&all.find(t=>t.id===m.anchor)
 const replyOptions=previous&&previous.mobile.mode!=='outbound'?previous.choices.filter(c=>!automatic(c)&&!isLike(previous,c)):[]
 function add(channel,mode='hook',reaction=''){
   L(false)
   const chapter=anchor.chapter
   const y=Math.max(...b.nodes.filter(n=>n.chapter===chapter).map(n=>n.y+n.choices.length*40))+245
   const a=node(chapter,0,y)
   a.name=channels[channel]+' '+(all.length+1)
   a.kind='phone'
   a.mobile={...settings(mode,mode==='after'?v.id:anchor.id),channel}
   if(mode==='outbound'){
     a.mobile.atAnchor=anchor.kind!=='phone'
     a.name=(channel==='dm'?'主动私聊':'主角发圈')+' '+(all.length+1)
     a.choices.push(choice('',channel==='dm'?'发送':'发布'))
   }
   const initial=groupFor(groupId)||b.groups[0]
   if(channel==='group')a.mobile.group=initial?.id||''
   a.speaker=channel==='news'?'':(channel==='group'?initial?.members[0]:b.actors[0]?.id)||''
   if(mode==='outbound'&&channel==='moments')a.speaker=''
   if(mode==='after'){
     a.mobile.group=m.group
     a.chapter=v.chapter
     a.y=Math.max(...b.nodes.filter(n=>n.chapter===a.chapter).map(n=>n.y+n.choices.length*40))+250
     a.mobile.quote=channel==='group'
     a.mobile.reaction=reaction
     a.name=(reaction==='like'?'点赞':reaction==='comment'?'评论':'接话')+' '+(all.length+1)
     const members=groupFor(m.group)?.members||[]
     a.speaker=channel==='group'?members.find(id=>id!==v.speaker)||members[0]||'':channel==='dm'?v.speaker:b.actors.find(t=>t.id!==v.speaker)?.id||v.speaker||''
   }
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
 const preview=post?[post]:[]
 if(v){
  const included=new Set([v.id])
  let parent=v
  while(parent.mobile.mode==='after'){
   parent=all.find(p=>p.id===parent.mobile.anchor)
   if(!parent||included.has(parent.id))break
   included.add(parent.id);preview.unshift({...post,node:parent.id,sender:parent.speaker})
  }
  for(const id of included)for(const p of all){
   if(p.mobile.mode==='after'&&p.mobile.anchor===id&&!included.has(p.id)){
    included.add(p.id);preview.push({...post,node:p.id,sender:p.speaker})
   }
  }
 }
 return <div className="phone-desk">
 <div className="phone-list">
 <small>当前段落 · {label(anchor)}</small><p>在下方新建，或选择已有消息编辑。</p>
 <button className={'wide lock-link '+(lockMode?'chosen':'')} onClick={()=>{G(false);L(!lockMode)}}>{lockMode?'返回消息编辑':'锁屏设置与预览'}</button>
 <b>主角发起</b>
 <div className="channels"><button onClick={()=>add('dm','outbound')}>＋ 主动私聊</button><button onClick={()=>add('moments','outbound')}>＋ 主角发圈</button></div>
 <b>收到的消息</b>
 <div className="channels">{Object.entries(channels).map(([id,name])=><button key={id} onClick={()=>add(id)}><Plus/>{name}</button>)}</div>
 <div className="flex"><button onClick={()=>actor()}>人物与联系人</button><button className={groups?'chosen':''} onClick={()=>{L(false);G(!groups)}}>群管理</button></div>
 <input className="wide" placeholder="搜索消息、群、联系人" value={search} onChange={e=>Q(e.target.value)}/>
 {all.filter(a=>(a.line+a.name+subject(b,a)+a.mobile.title).includes(search)).map(a=>
  <button className={'letter '+(a===v&&!groups&&!lockMode?'chosen':'')} key={a.id} onClick={()=>{L(false);select(a.id);G(false)}}>
   <small>{channels[a.mobile.channel]} · {subject(b,a)}</small><b>{label(a)}</b><small>{a.line||mediaLabel(a.mobile)||'待填写'}</small>
  </button>)}
 </div>
 <div className="compose" key={lockMode?'lock':groups?'groups':v?.id}>
 {lockMode?<><h3>锁屏壁纸与表情</h3>
 <p>在这里更换整部作品共用的锁屏。右侧可点缩略图看原图。试玩时只显示已经送达的通知。</p>
 <Attachments b={b} edit={edit} wallpaper/>
 {(!first.kind||['player','talk'].includes(first.kind))&&<label className="membership"><input type="checkbox" checked={!!first.lockScreen} onChange={e=>edit(d=>d.nodes.find(t=>t.id===d.start).lockScreen=e.target.checked)}/>以手机锁屏开场</label>}
 {first.lockScreen&&<p>开场建议只保留一个「收起手机」选项，供玩家进入主线。其他段落可在试玩时点「查看锁屏」。</p>}
 <h4>哪些消息出现在锁屏上？</h4>
 {all.filter(t=>t.mobile.mode!=='outbound').map(a=><label key={a.id} className="membership lock-entry">
 <input type="checkbox" checked={!!a.mobile.notify} onChange={e=>edit(d=>d.nodes.find(t=>t.id===a.id).mobile.notify=e.target.checked)}/>
 {channels[a.mobile.channel]} · {subject(b,a)}　{label(a)}</label>)}
 </>:groups?<><div className="flex"><h3>微信群聊</h3><div className="grow"/><button onClick={()=>G(false)}>返回消息</button></div>
 <Groups {...{b,edit}} id={groupId} select={choose}/></>:!v?<>
 <h3>谁先发消息？</h3><p>让玩家自己开口，选「主动私聊」或「主角发圈」。等别人发来消息，选下方的私聊、群聊、朋友圈或新闻。</p><p>① 在左侧选一种推送。联系人来自人物档案。</p><p>② 设置发信人、内容和送达时机。</p><p>③ 添加多条回复，连接已有节点。从头试玩验证实际送达与分支。</p></>:<>
 <div className="flex"><input className="grow" aria-label="消息节点名" value={v.name} onChange={e=>update(a=>a.name=e.target.value)}/><button onClick={()=>go(v.id)}>画布定位<ArrowRight/></button></div>
 <h4>{out?social?'主角可发布的动态':'主角发给谁？':after?'谁来接话？':'谁在发消息？'}</h4>
 <div className="flex wrap"><select aria-label="手机频道" disabled={out||after} value={m.channel} onChange={e=>pickChannel(e.target.value)}>{Object.entries(channels).map(([id,name])=><option key={id} value={id}>{name}</option>)}</select>
 {m.channel==='group'&&<select aria-label="目标群聊" value={m.group} onChange={e=>update(a=>{a.mobile.group=e.target.value;a.speaker=groupFor(e.target.value)?.members[0]||''})}>
 <option value="">选择群聊</option>{b.groups.map(g=><option key={g.id} value={g.id}>{g.name}</option>)}</select>}
 {out&&social?<small>发布者 · 主角</small>:m.channel!=='news'?<select aria-label={out?'收信人':'发信人'} className="grow" value={v.speaker} onChange={e=>update(a=>a.speaker=e.target.value)}>
 <option value="">{out?'选择收信人':'选择发信人'}</option>{speakers.map(a=><option key={a.id} value={a.id}>{a.name}</option>)}</select>:<input aria-label="新闻来源" className="grow" value={m.source} placeholder="新闻来源" onChange={e=>change({source:e.target.value})}/>}
 </div>
 {m.channel==='news'&&<input aria-label="新闻标题" className="wide" placeholder="新闻标题" value={m.title} onChange={e=>change({title:e.target.value})}/>}
 {m.fromPlayer&&m.channel==='dm'&&<p>这条消息显示为过往由主角发送。联系人栏选择收信人。</p>}
 {m.reaction!=='like'&&(m.channel==='news'?<textarea rows={3} aria-label="消息内容" placeholder="输入新闻正文…" value={v.line} onChange={e=>update(a=>a.line=e.target.value)}/>:<Attachments {...{b,v,edit}} preview={()=>showMedia({id:v.id})}>
 <textarea rows={3} aria-label="消息内容" onFocus={()=>showMedia({id:v.id})} placeholder="写消息，也可以只发图片或表情包…" value={v.line} onChange={e=>update(a=>a.line=e.target.value)}/>
 </Attachments>)}
 {!out&&!after&&<>
 <div className="flex wrap">
 <input className="grow" aria-label="原始时间" placeholder="原始日期与时间 · 默认用送达时刻" value={m.displayTime||''} onChange={e=>change({displayTime:e.target.value})}/>
 {m.channel==='dm'&&<label className="membership"><input type="checkbox" checked={!!m.fromPlayer} onChange={e=>change({fromPlayer:e.target.checked})}/>我已发出</label>}
 <label className="membership"><input type="checkbox" checked={!!m.notify} onChange={e=>change({notify:e.target.checked})}/>锁屏通知</label>
 </div>
 {['dm','group'].includes(m.channel)?<details className="past-editor" open={!!m.history?.length}>
 <summary>在这条消息前插入聊天记录 · {m.history?.length||0} 条</summary>
 <p>每行可绑定一个已读变量。试玩中，看到该条正文时会把变量设为 1。发言人填「我」显示在右侧。</p>
 {(m.history||[]).map((row,i)=>{
   const set=patch=>update(a=>Object.assign(a.mobile.history[i],patch))
   return <div className="past-line" key={row.id}>
    <div className="flex"><input className="grow" placeholder="日期与时间" value={row.time} onChange={e=>set({time:e.target.value})}/><input className="grow" placeholder="发言人" value={row.who} onChange={e=>set({who:e.target.value})}/><button aria-label="删除旧消息" onClick={()=>update(a=>a.mobile.history.splice(i,1))}><Trash2/></button></div>
    <Attachments {...{b,v,edit,row}} preview={()=>showMedia({id:v.id,row:row.id})}>
    <textarea rows={2} aria-label={'旧消息 '+(i+1)} placeholder="文字、图片或表情包" value={row.text} onFocus={()=>showMedia({id:v.id,row:row.id})} onChange={e=>set({text:e.target.value})}/>
    </Attachments>
    <select aria-label="读到此条后设为 1" className="wide" value={row.readKey||''} onChange={e=>set({readKey:e.target.value})}><option value="">不记录已读</option>{b.vars.map(k=><option value={k.id} key={k.id}>读到后记录 · {k.name}</option>)}</select>
   </div>
 })}
 <button onClick={()=>update(a=>(a.mobile.history??=[]).push({id:uid(),time:'',who:'',text:''}))}>＋ 添加旧消息</button>
 </details>:<textarea rows={2} aria-label="既有互动" value={m.discussion||''} onChange={e=>change({discussion:e.target.value})} placeholder="已有的点赞、评论和回复，每行一条"/>}
 </>}
 {v.stage&&<label>创作备注 · 仅作者可见<textarea rows={2} value={v.stage} onChange={e=>update(a=>a.stage=e.target.value)}/></label>}

 <div className="flex wrap">
 {m.channel==='group'&&<button className="mint" onClick={()=>add('group','after')}>＋ 让群成员接话</button>}
 {m.channel==='dm'&&<button className="mint" onClick={()=>add('dm','after')}>＋ 联系人接话</button>}
 {social&&!after&&<><button onClick={()=>add('moments','after','like')}>＋ NPC 点赞</button><button onClick={()=>add('moments','after','comment')}>＋ NPC 评论</button></>}
 </div>
 {after?<><label className="membership"><input type="checkbox" checked={!!m.notify} onChange={e=>change({notify:e.target.checked})}/>锁屏通知</label><h4>接在哪条消息后面？</h4><select className="wide" aria-label="上一条消息" value={m.anchor} onChange={e=>change({anchor:e.target.value,replyId:''})}>
 <option value="">选择消息</option>{all.filter(t=>validParent(v,t)).map(t=><option key={t.id} value={t.id}>{label(t)} · {t.line.slice(0,16)}</option>)}</select>
 <div className="flex wrap"><select aria-label="接话时机" value={m.afterAction||'sent'} onChange={e=>change({afterAction:e.target.value,replyId:''})}>
 <option value="sent">消息出现后</option><option value="reply">玩家回复后</option>{social&&<option value="liked">玩家点赞后</option>}</select>
 {m.afterAction==='reply'&&<select aria-label="等待哪条回复" value={m.replyId||''} onChange={e=>change({replyId:e.target.value})}><option value="">任意玩家回复</option>{replyOptions.map(c=><option key={c.id} value={c.id}>仅当玩家选「{answerText(c)}」</option>)}</select>}
 <label>延迟 <input type="number" min="0" value={m.delay||0} onChange={e=>change({delay:Math.max(0,Math.trunc(+e.target.value))})}/> 分钟</label>
 {m.channel==='group'&&<label className="membership"><input type="checkbox" checked={!!m.quote} onChange={e=>change({quote:e.target.checked})}/>引用上一条</label>}</div></>:out?<><h4>什么时候允许玩家发送？</h4>
 <select className="wide" aria-label="允许发送的段落" value={m.atAnchor?m.anchor:'*'} onChange={e=>change({atAnchor:e.target.value!=='*',anchor:e.target.value==='*'?'':e.target.value})}>
 <option value="*">全篇可用</option><option disabled value="">请选择段落</option>{options.filter(o=>o.key!==v.id)}</select>
 <p>在试玩的{social?'朋友圈':'联系人会话'}中，玩家点击这条内容才会发出。每轮可发一次，可配置不同文案和去向。</p></>:<><h4>什么时候送达？</h4>
 <div className="flex wrap"><select aria-label="送达方式" value={m.mode} onChange={e=>update(a=>{
   a.mobile.mode=e.target.value
   if(e.target.value==='state'&&!a.pushRule)a.pushRule=group()
 })}>{Object.entries(schedules).filter(([id])=>!['outbound','after'].includes(id)).map(([id,name])=><option key={id} value={id}>{name}</option>)}</select>
 {m.mode==='hook'&&<select aria-label="触发节点" className="grow" value={m.anchor} onChange={e=>change({anchor:e.target.value})}><option value="">选择剧情节点</option>{options.filter(o=>o.key!==v.id)}</select>}
 {m.mode==='time'&&['day','hour','minute'].map((k,i)=><label key={k}><input type="number" aria-label={['第几天','几点','几分'][i]} value={m[k]} onChange={e=>change({[k]:Math.min([99999,23,59][i],Math.max(i?0:-9999,Math.trunc(+e.target.value)))})}/>{['天','时','分'][i]}</label>)}
 </div></>}
 {m.channel==='dm'&&m.mode==='flow'&&<label className="membership"><input type="checkbox" checked={!!m.respond} onChange={e=>change({respond:e.target.checked})}/>由刚才的来信人回复（无来信时用指定联系人）</label>}
 {m.mode==='flow'?<p>连线进入时立即发送，有选项时等待手机回复。无回复选项则结束本段。来自后台推送的支线结束后会返回原剧情。</p>:<>
 <div className="flex wrap"><button onClick={()=>rules(v,-1,'pushRule')}><Settings2/>{v.pushRule?'编辑':'添加'}推送条件</button>
 {m.mode!=='state'&&v.pushRule&&<button onClick={()=>update(a=>delete a.pushRule)}>移除条件</button>}</div>
 {v.pushRule&&<small>{describe(v.pushRule,map)}</small>}
 {!out&&<p>后台送达一次，不打断剧情。{m.mode==='time'?'按游戏时间，到点或超过时检查。':''}若另有剧情连线直接进入此节点，则立即发送并等待回复。</p>}
 </>}
 {phoneIssues(b,v).map(t=><div key={t} className="danger">{t}</div>)}
 <div className="flex wrap"><h4>{out?'发出后发生什么？':social?'玩家互动与分支':'回复与分支'}</h4><div className="grow"/>
 {(after||m.mode==='state')&&<button disabled={v.choices.some(automatic)} onClick={()=>update(a=>a.choices.push({...choice('','自动触发'),action:'auto'}))}>＋ 自动结果</button>}
 {social&&!out&&!after&&<button disabled={v.choices.some(c=>c.action==='like')} onClick={()=>update(a=>a.choices.push({...choice('','点赞'),action:'like'}))}>＋ 点赞</button>}
 {!out&&m.reaction!=='like'&&<button onClick={()=>update(a=>a.choices.push(choice()))}><Plus/>{social?'添加评论':'添加回复'}</button>}</div>
 {v.choices.map((c,i)=><div className="phone-choice" key={c.id}>
 {!out&&<div className="flex">{automatic(c)?<b className="grow">送达后自动执行 · 无需玩家操作</b>:<input aria-label={'回复 '+(i+1)} className="grow" placeholder="玩家的回复内容" value={c.text} onChange={e=>update(a=>a.choices[i].text=e.target.value)}/>}
 <button title="删除回复" onClick={()=>update(a=>a.choices.splice(i,1))}><Trash2/></button></div>}
 {!out&&!automatic(c)&&!isLike(v,c)&&!c.defer&&m.channel!=='news'&&<Attachments {...{b,v,edit}} answer={c} preview={()=>showMedia({id:v.id,answer:c.id})}/>}
 <div className="flex"><select className="grow" aria-label={'回复去向 '+(i+1)} value={c.to} onChange={e=>update(a=>a.choices[i].to=e.target.value)}>
 <option value="">结束本段</option>{options.filter(o=>!all.some(p=>p.id===o.key&&p.mobile.mode==='after'))}</select><button onClick={()=>rules(v,i)}>条件与结果</button></div>
 {!out&&!automatic(c)&&!isLike(v,c)&&!c.defer&&<label className="membership"><input type="checkbox" checked={!!c.followup} onChange={e=>update(a=>a.choices[i].followup=e.target.checked)}/>追问后保留其他回复</label>}
 {!out&&!automatic(c)&&!isLike(v,c)&&m.mode!=='flow'&&!c.to&&!c.effects.length&&!c.followup&&<label className="membership"><input type="checkbox" checked={!!c.defer} onChange={e=>update(a=>a.choices[i].defer=e.target.checked)}/>仅收起手机，不发送</label>}
 {condition(c)&&<small>{describe(condition(c),map)}</small>}
 </div>)}
 </>}
 </div>
 <div className="phone-look">
 <div className="flex"><small>排版预览 · 忽略条件和延迟</small><button className="primary" onClick={()=>play(b.start)}>从头试玩</button></div>
 {lockMode?<LockScreen b={b} time={asTime(clockFor(b,b.chapters.find(h=>h.id===first.chapter)))} headline={first.lockScreen?first.line:''} alerts={all.filter(a=>a.mobile.notify&&a.mobile.mode!=='outbound').reverse().map(node=>({node,sender:node.speaker,at:node.mobile.mode==='time'?asTime(node.mobile):undefined}))}/>:<Handset key={v?.id} highlight={highlight?.id===v?.id?highlight:null} b={b} posts={preview} time={post?.at??1080} focus={v?thread(v,v.speaker):''}/>}
 </div></div>
}
