import {asTime,decisionActor,traitsFor,phoneIssues,channels,subject} from './mobile'
import {catalog,byKey,kinds,decision,manual,condition,tag,evaluate,showVal} from './rules'

const time=s=>s.day*1440+s.hour*60+s.minute
const title=n=>n.name||n.line.slice(0,14)||kinds[n.kind]||'对话'
export function startSession(b,id=b.start){
  const values=Object.fromEntries(catalog(b).map(f=>[f.id,f.initial]))
  return {id,values,inbox:[],contact:'',pending:null,due:null,fired:[],stack:[],events:{},messages:[],trace:[],locks:[],error:''}
}
export function advance(b,previous,{patch={},pick,reply,minutes=0,resume=false,roll=Math.random}={}){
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
    if(!from&&n.mobile.channel!=='news')return null
    const post={node:n.id,sender:from,at:time(v),reply:null,locks:[]}
    s.inbox.push(post)
    trace('手机更新 · '+channels[n.mobile.channel]+' / '+subject(b,n,from))
    return s.inbox.length-1
  }
  function updatePhone(){
    for(const post of s.inbox){
      if(post.reply!==null)continue
      const item=nodes.get(post.node)
      post.locks=item.choices.map(c=>{
        const blocked=!check(condition(c),post.sender)
        if(blocked)trace((c.hidden?'隐藏回复':'灰显回复')+' · '+c.text)
        return blocked
      })
    }
  }
  const finish=()=>{updatePhone();return s}
  function pushUpdates(){
    for(const item of b.nodes){
      if(item.kind!=='phone'||item.id===s.id||item.mobile.mode==='flow'||s.inbox.some(p=>p.node===item.id))continue
      const m=item.mobile
      if(m.mode==='hook'&&m.anchor!==s.id)continue
      if(m.mode==='time'&&time(v)<asTime(m))continue
      if(m.mode==='state'&&!item.pushRule)continue
      if(check(item.pushRule,item.speaker))deliver(item)
    }
  }
  const trigger=id=>{
    s.events[id]=time(v)
    trace('触发事件 · '+fields.get(id).name)
    message('事件 · '+fields.get(id).name)
  }
  function refresh(){
    const t=time(v)
    v.day=Math.floor(t/1440);v.hour=Math.floor((t-v.day*1440)/60);v.minute=t-v.day*1440-v.hour*60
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
  if(reply){
    const post=s.inbox[reply.index],c=nodes.get(post?.node)?.choices[reply.option]
    if(!post||post.reply!==null||!c||post.locks[reply.option])throw Error('回复不可用')
    if(s.pending!==reply.index)s.stack.push(frame())
    s.pending=null
    post.reply=reply.option;post.repliedAt=time(v)
    s.contact=post.sender
    trace('手机回复 · '+c.text)
    take(c)
  }
  if(pick!==undefined){
    const c=nodes.get(s.id)?.choices[pick]
    if(!c||s.locks[pick])throw Error('选项不可用')
    message(c.text,'player')
    take(c)
  }
  s.locks=[]
  for(let steps=0;steps<128;steps++){
    refresh()
    if(!s.id&&s.stack.length)Object.assign(s,s.stack.pop())
    const n=nodes.get(s.id)
    v.scene=n?.place||''
    actor=n?decisionActor(n,s):''
    Object.assign(v,traitsFor(b,v,actor))
    pushUpdates()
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
      if(s.pending===null)s.pending=deliver(n)
      if(s.pending===null){s.error='手机消息未配置完整，请检查发信人、群聊与正文';return finish()}
      if(n.choices.length)return finish()
      s.pending=null;s.id=''
      continue
    }
    if(manual(n)){
      if(s.messages.at(-1)?.node!==n.id)message(n.line,'speech',n.id)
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
        s.due??=time(v)+(n.minutes??10)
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
