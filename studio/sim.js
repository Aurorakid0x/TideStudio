import {phoneText,answerText} from './media'
import {ordered,summary} from './time'
import {automatic,isLike,asTime,decisionActor,traitsFor,phoneIssues,channels,subject} from './mobile'
import {catalog,byKey,kinds,decision,manual,condition,tag,evaluate,showVal} from './rules'

const time=s=>s.day*1440+s.hour*60+s.minute
const title=n=>n.name||n.line.slice(0,14)||kinds[n.kind]||'对话'
export function startSession(b,id=b.start){
  const values=Object.fromEntries(catalog(b).map(f=>[f.id,f.initial]))
  return {id,values,applied:[],entered:[],inbox:[],available:[],contact:'',pending:null,due:null,fired:[],stack:[],events:{},messages:[],trace:[],locks:[],error:''}
}
// 时间跳转经过每个日界线、灾害阶段和定时消息，避免跳过短暂的触发条件。
export function advance(b,previous,options={}){
 if(!(options.minutes>0))return advanceOne(b,previous,options)
 let s=previous
 const target=time(s.values)+options.minutes
 const cutoffs=[...ordered(b).map(asTime),...b.nodes.filter(n=>n.kind==='phone'&&n.mobile.mode==='time').map(n=>asTime(n.mobile))]
 for(let i=0;i<512;i++){
   const now=time(s.values)
   let next=Math.min(target,(Math.floor(now/1440)+1)*1440)
   for(const t of [...cutoffs,s.due])if(t!=null&&t>now&&t<next)next=t
   for(const n of b.nodes){
     const m=n.mobile
     if(n.kind!=='phone'||m.mode!=='after'||!m.delay)continue
     const parent=s.inbox.find(p=>p.node===m.anchor)
     const at=m.afterAction==='liked'?parent?.likedAt:m.afterAction==='reply'?parent?.repliedAt:parent?.at
     if(at!=null&&at+m.delay>now&&at+m.delay<next)next=at+m.delay
   }
   const before=s
   s=advanceOne(b,s,{...(i?{roll:options.roll}:options),minutes:next-now})
   if(next>=target||s.error||s.id!==before.id||s.pending!==before.pending||time(s.values)!==next)return s
 }
 s.error='一次最多经过 512 个时间点，可继续推进'
 return s
}
function advanceOne(b,previous,{patch={},pick,reply,send,read=[],minutes=0,resume=false,roll=Math.random}={}){
  const s=structuredClone(previous), v=s.values,fields=byKey(catalog(b))
  const nodes=new Map(b.nodes.map(n=>[n.id,n]))
  const trace=t=>s.trace.push(t)
  const message=(text,type='cue',node='')=>s.messages.push({text,type,node})
  let actor=''
  const check=(r,who=actor)=>evaluate(r,{...v,...traitsFor(b,v,who)},fields,s.trace,roll)
  const frame=()=>({id:s.id,due:s.due,pending:s.pending,contact:s.contact})
  function deliver(n){
    const problems=phoneIssues(b,n)
    if(problems.length){trace('手机未发送 · '+problems.join('，'));return null}
    const from=n.mobile.channel==='dm'&&n.mobile.mode==='flow'&&n.mobile.respond?s.contact||n.speaker:n.speaker
    if(!from&&n.mobile.channel!=='news'&&n.mobile.mode!=='outbound')return null
    const post={node:n.id,sender:from,at:time(v),reply:null,liked:false,locks:[]}
    s.inbox.push(post)
    trace('手机更新 · '+channels[n.mobile.channel]+' / '+subject(b,n,from))
    return s.inbox.length-1
  }
  function updatePhone(){
    s.available=[]
    for(const item of b.nodes){
      if(item.kind!=='phone'||item.mobile.mode!=='outbound'||s.inbox.some(p=>p.node===item.id)||phoneIssues(b,item).length)continue
      const c=item.choices[0]
      if(item.mobile.atAnchor&&s.id!==item.id&&s.id!==item.mobile.anchor)continue
      if(!check(item.pushRule,item.speaker))continue
      const blocked=!check(condition(c),item.speaker)
      if(!blocked||!c.hidden)s.available.push({id:item.id,blocked})
    }
    for(const post of s.inbox){
      const item=nodes.get(post.node)
      if(item.mobile.mode==='outbound')continue
      post.locks=item.choices.map(c=>{
        if(automatic(c))return true
        if(isLike(item,c)?post.liked:post.reply!==null)return true
        const blocked=!check(condition(c),post.sender)
        if(blocked)trace((c.hidden?'隐藏回复':'灰显回复')+' · '+c.text)
        return blocked
      })
    }
  }
  const finish=()=>{updatePhone();return s}
  function pushUpdates(){
    const tried=new Set()
    let before
    do {
    before=s.inbox.length
    for(const item of b.nodes){
      if(item.kind!=='phone'||item.id===s.id||['flow','outbound'].includes(item.mobile.mode)||tried.has(item.id)||s.inbox.some(p=>p.node===item.id))continue
      const m=item.mobile
      if(m.mode==='hook'&&m.anchor!==s.id)continue
      if(m.mode==='time'&&time(v)<asTime(m))continue
      if(m.mode==='state'&&!item.pushRule)continue
      if(m.mode==='after'){
        const parent=s.inbox.find(p=>p.node===m.anchor)
        if(!parent)continue
        if(m.afterAction==='reply'&&m.replyId&&nodes.get(parent.node).choices[parent.reply]?.id!==m.replyId)continue
        const at=m.afterAction==='liked'?parent.likedAt:m.afterAction==='reply'?parent.repliedAt:parent.at
        if(at===undefined||time(v)<at+(m.delay||0))continue
      }
      tried.add(item.id)
      if(check(item.pushRule,item.speaker))deliver(item)
    }
    }while(before!==s.inbox.length)
  }
  const trigger=id=>{
    s.events[id]=time(v)
    trace('触发事件 · '+fields.get(id).name)
    message('事件 · '+fields.get(id).name)
  }
  function refresh(){
    const t=time(v)
    v.day=Math.floor(t/1440);v.hour=Math.floor((t-v.day*1440)/60);v.minute=t-v.day*1440-v.hour*60
    for(const phase of ordered(b)){
      if(asTime(phase)>t||s.applied.includes(phase.id))continue
      s.applied.push(phase.id)
      Object.assign(v,phase.changes)
      const info='第 '+phase.day+' 天 · '+phase.name+'　'+summary(phase,fields)
      message(info,'disaster');trace(info)
    }
    v.night=+(v.hour>=18||v.hour<6)
    for(const a of b.actors)v[a.id+'.together']=+(!!v.location&&v.location===v[a.id+'.location'])
    for(const a of b.vars.filter(x=>x.scope==='剧情事件')){
      if(v[a.id]>0 && s.events[a.id]===undefined)s.events[a.id]=t
      if(v[a.id]<=0)delete s.events[a.id]
      v[a.id+'.elapsed']=s.events[a.id]===undefined?-1:Math.max(0,t-s.events[a.id])
    }
  }
  function take(c){
    for(const e of c.effects){
      const f=fields.get(e.key),old=v[e.key]
      v[e.key]=e.set!==undefined?e.set:old+e.delta
      trace(f.name+'　'+showVal(f,old)+' → '+showVal(f,v[e.key]))
      if(f.section==='剧情事件'&&v[e.key]>0)trigger(e.key)
    }
    s.id=c.to;s.due=null
    trace('→ '+(nodes.has(s.id)?title(nodes.get(s.id)):'结束'))
  }
  if(resume){s.id='';s.pending=null}
  s.error=''
  Object.assign(v,patch)
  v.minute+=minutes
  for(const {node,row} of read){
    const m=nodes.get(node)?.mobile
    if(!m||!s.inbox.some(a=>a.node===node))continue
    const key=m.history?.[row]?.readKey
    if(key&&b.vars.some(a=>a.id===key)&&!v[key]){
      v[key]=1
      trace('已读 · '+fields.get(key).name)
    }
  }
  if(send){
    const item=nodes.get(send)
    if(!s.available.some(a=>a.id===send&&!a.blocked))throw Error('主动消息不可用')
    if(s.id!==send)s.stack.push(frame())
    s.pending=null;s.contact=item.speaker
    deliver(item)
    trace('主角发送 · '+phoneText(item))
    take(item.choices[0])
  }
  if(reply){
    const post=s.inbox[reply.index],c=nodes.get(post?.node)?.choices[reply.option]
    const item=nodes.get(post?.node)
    if(!post||!c||c.defer||item.mobile.mode==='outbound'||(isLike(item,c)?post.liked:post.reply!==null)||post.locks[reply.option])throw Error('回复不可用')
    if(s.pending!==reply.index)s.stack.push(frame())
    s.pending=null
    if(isLike(item,c)){post.liked=true;post.likedAt=time(v)}
    else if(!c.followup){post.reply=reply.option;post.repliedAt=time(v)}
    else (post.followups??=[]).push({text:c.text,option:reply.option,at:time(v)})
    s.contact=post.sender
    trace('手机回复 · '+answerText(c))
    take(c)
  }
  if(pick!==undefined){
    const current=nodes.get(s.id),c=current?.choices[pick]
    if(!c||s.locks[pick])throw Error('选项不可用')
    if(!c.silent)message(c.text,'player')
    if(c.response)message(c.response,'response',current.id)
    take(c)
  }
  s.locks=[]
  for(let steps=0;steps<128;steps++){
    if(!s.id&&s.stack.length)Object.assign(s,s.stack.pop())
    const n=nodes.get(s.id)
    if(n&&!s.entered.includes(n.chapter)){
      s.entered.push(n.chapter)
      const h=b.chapters.find(ch=>ch.id===n.chapter)
      if(h?.setup&&Object.keys(h.setup).length){
        Object.assign(v,h.setup)
        trace('本章开场状态 · '+h.name)
      }
    }
    refresh()
    v.scene=n?.place||''
    actor=n?decisionActor(n,s):''
    Object.assign(v,traitsFor(b,v,actor))
    pushUpdates()
    const reaction=s.inbox.find(post=>{
      const item=nodes.get(post.node)
      return !post.resolved&&['state','after'].includes(item.mobile.mode)&&item.choices.some(automatic)
    })
    if(reaction){
      reaction.resolved=true
      const next=nodes.get(reaction.node).choices.find(automatic)
      if(next&&check(condition(next),reaction.sender)){
        s.stack.push(frame());s.pending=null;s.contact=reaction.sender
        trace('手机互动结果 · '+title(nodes.get(reaction.node)))
        take(next)
      }
      continue
    }
    if(n?.trigger&&!s.fired.includes(n.id))s.fired.push(n.id)
    const interrupt=b.nodes.find(a=>a.kind==='npc'&&a.trigger&&!s.fired.includes(a.id)&&a.id!==s.id&&check(a.trigger,decisionActor(a,s)))
    if(interrupt){
      s.stack.push(frame());s.pending=null
      s.id=interrupt.id;s.due=null;s.fired.push(s.id)
      trace('主动触发 · '+title(interrupt))
      continue
    }
    if(!n)return finish()
    trace('▸ '+(kinds[n.kind]||'对话')+' / '+title(n))
    if(n.kind==='phone'){
      if(n.mobile.mode==='outbound'){
        updatePhone()
        if(!s.available.some(a=>a.id===n.id&&!a.blocked))s.error='主动消息当前不可发送，请检查条件或重复连线'
        return s
      }
      if(n.mobile.mode==='after'){
        s.error='接话由上一条消息触发，请在原消息上设置去向，或选择其他目标'
        return finish()
      }
      if(s.pending===null)s.pending=deliver(n)
      if(s.pending===null){s.error='手机消息未配置完整，请检查发信人、群聊与正文';return finish()}
      if(n.choices.length)return finish()
      s.pending=null;s.id=''
      continue
    }
    if(manual(n)){
      if(s.messages.findLast(a=>a.type!=='disaster')?.node!==n.id)message(n.line,'speech',n.id)
      if(n.autoContinue&&n.choices.length===1&&check(condition(n.choices[0]))){
        take(n.choices[0])
        continue
      }
      s.locks=n.choices.map(c=>{
        const rule=condition(c)
        if(rule)trace('检查选项 · '+c.text)
        const blocked=!check(rule)
        if(blocked)trace((c.hidden?'隐藏':'灰显')+' · '+c.text)
        return blocked
      })
      return finish()
    }
    if(n.kind==='wait'){
      if(n.until){
        if(!check(n.until)){trace('等待条件满足');return finish()}
      }else{
        s.due??=n.waitAt?asTime(n.waitAt):time(v)+(n.minutes??10)
        if(time(v)<s.due){trace('还需等待 '+(s.due-time(v))+' 分钟');return finish()}
      }
    }
    if(n.kind==='event'){
      if(!n.eventId){s.error='未绑定剧情事件';return s}
      v[n.eventId]=1;trigger(n.eventId)
    }
    if(n.stage||n.line)message([n.stage,n.line].filter(Boolean).join(' · '))
    if(n.kind==='action'){
      for(const c of [...n.cues].sort((a,b)=>a.time-b.time))message(c.time+'s · '+c.kind+' / '+c.name+'（'+c.duration+'s）')
    }
    let i=0
    if(decision(n)){
      if(n.kind==='npc')trace('决策人 · '+(b.actors.find(a=>a.id===actor)?.name||'未指定'))
      i=n.choices.findIndex((c,j)=>{
        trace(tag(n,j)+' · '+c.text)
        const rule=condition(c)
        return j===n.choices.length-1||rule&&check(rule)
      })
    }
    if(n.kind==='random'){
      const eligible=n.choices.map(c=>check(condition(c))?c.weight??1:0)
      const total=eligible.reduce((sum,w)=>sum+w,0)
      let draw=roll()*total
      trace('随机抽取 '+draw.toFixed(2)+' / '+total)
      i=eligible.findIndex(w=>(draw-=w)<0)
    }
    const c=n.choices[i]
    if(!c){s.error='没有可执行的出口，请检查分支条件和权重';return s}
    if(!decision(n)&&n.kind!=='random'&&!check(condition(c))){s.error='下一步条件不满足';return s}
    trace('命中 '+tag(n,i)+' · '+c.text)
    if(n.kind==='npc')message((b.actors.find(a=>a.id===actor)?.name||'NPC')+' · '+c.text,'npc')
    take(c)
  }
  s.error='连续执行了 128 步，已暂停。请检查自动节点循环。'
  return s
}
