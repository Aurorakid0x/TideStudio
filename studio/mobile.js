export const channels={dm:'微信私聊',group:'微信群聊',moments:'朋友圈',news:'新闻'}
export const schedules={hook:'到达指定节点',state:'满足状态条件',time:'到达游戏时间',flow:'剧情连线进入',outbound:'主角主动发送',after:'跟随上一条消息'}
export const personalities=()=>['自私','胆小','善良','贪婪','勇敢','谨慎'].map((name,i)=>({name,id:'p_'+i}))
export const settings=(mode='flow',anchor='')=>({channel:'dm',mode,anchor,group:'',source:'本地快讯',title:'',day:1,hour:18,minute:0})
export const asTime=v=>v.day*1440+v.hour*60+v.minute
export function stamp(t,dayZero){
 const day=Math.floor(t/1440),m=t-day*1440
 let date='第 '+day+' 天'
 if(dayZero){
   const d=new Date(Date.parse(dayZero+'T00:00:00Z')+day*86400000)
   date=(d.getUTCMonth()+1)+' 月 '+d.getUTCDate()+' 日'
 }
 return date+' '+String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')
}
export const sender=(b,n,actor=n.speaker)=>n.mobile.mode==='outbound'&&n.mobile.channel==='moments'?'我':n.mobile.channel==='news'?n.mobile.source:b.actors.find(a=>a.id===actor)?.name||(n.mobile.respond&&n.mobile.mode==='flow'?'原来信人':'未指定联系人')
export const subject=(b,n,actor)=>n.mobile.channel==='group'?(b.groups.find(g=>g.id===n.mobile.group)?.name||'未选择群聊'):sender(b,n,actor)
export const hasAnchor=m=>m.mode==='hook'||m.mode==='after'||m.mode==='outbound'&&m.atAnchor
export const automatic=c=>c.action==='auto'
export function info(b,n){
 const m=n.mobile
 if(n.kind!=='phone')return ''
 const anchor=b.nodes.find(v=>v.id===m.anchor)
 return channels[m.channel]+' · '+subject(b,n)+(m.channel==='group'?' / '+sender(b,n):'')+' · '+schedules[m.mode]+
 (m.mode==='time'?' '+stamp(asTime(m)):hasAnchor(m)?' '+(anchor?.name||anchor?.line?.slice(0,15)||'未指定'):'')+(m.channel==='news'?' · '+m.title:'')+(m.images?.length?' · '+m.images.length+' 张配图':'')+(m.mode==='after'?' · '+({liked:'玩家点赞后',reply:'玩家回复后',sent:'消息出现后'}[m.afterAction||'sent'])+' +'+(m.delay||0)+' 分钟':'')
}
export function verifyMobile(b){
 const invalid=()=>{throw Error('性格、群聊或手机消息格式无效')}
 b.personalities??=personalities()
 b.groups??=[]
 if(!Array.isArray(b.personalities)||!Array.isArray(b.groups))invalid()
 const ids=new Set()
 for(const x of [...b.personalities,...b.groups]){
   if(!x||typeof x.name!=='string'||typeof x.id!=='string'||!/^[tp]_[a-z0-9_]+$/.test(x.id)||ids.has(x.id))invalid()
   ids.add(x.id)
 }
 for(const g of b.groups)if(!Array.isArray(g.members)||!g.members.every(id=>b.actors.some(a=>a.id===id)))invalid()
 for(const n of b.nodes){
   if(n.kind!=='phone')continue
   const m=n.mobile
   if(m?.fromPlayer!==undefined&&typeof m.fromPlayer!=='boolean')invalid()
   if(m?.history!==undefined&&(!Array.isArray(m.history)||m.history.some(r=>!r||![r.time,r.who,r.text].every(s=>typeof s==='string')||r.readKey&&!b.vars.some(v=>v.id===r.readKey))))invalid()
   if([m?.displayTime,m?.discussion].some(x=>x!==undefined&&typeof x!=='string')||m?.notify!==undefined&&typeof m.notify!=='boolean')invalid()
   if(m?.images!==undefined&&(!Array.isArray(m.images)||m.images.some(img=>typeof img!=='string'||!/^data:image\/(jpeg|png|webp);base64,[a-z0-9+/=]+$/i.test(img))))invalid()
   if(m?.images?.length>9||m?.afterAction!==undefined&&!['sent','reply','liked'].includes(m.afterAction))invalid()
   if(m?.delay!==undefined&&(!Number.isFinite(m.delay)||m.delay<0))invalid()
   if(!m||!Object.hasOwn(channels,m.channel)||!Object.hasOwn(schedules,m.mode)||
      ![m.group,m.anchor,m.source,m.title].every(s=>typeof s==='string')||
      ![m.day,m.hour,m.minute].every(Number.isInteger)||m.hour<0||m.hour>23||m.minute<0||m.minute>59)invalid()
 }
}
export function phoneIssues(b,n){
 const m=n.mobile,w=[]
 if(n.kind!=='phone')return w
 if(!n.line.trim()&&!(m.channel==='moments'&&(m.images?.length||m.reaction==='like')))w.push('请填写内容')
 if(n.choices.some(c=>c.defer&&(m.mode==='flow'||c.to||c.effects.length)))w.push('仅收起手机不能带有结果或去向，且需使用后台消息')
 if(n.choices.filter(automatic).length>1)w.push('仅能设置一个自动结果')
 if(n.choices.some(automatic)&&!['after','state'].includes(m.mode))w.push('自动结果仅支持状态推送和接话')
 if(m.mode==='outbound'&&(!['dm','moments'].includes(m.channel)||n.choices.length!==1))w.push('主动发送需要一个发送结果')
 if(m.mode==='after'){
   const parent=b.nodes.find(a=>a.id===m.anchor)
   if(!validParent(n,parent))w.push('请选择同一会话中的前一条消息')
   else if(m.afterAction==='reply'&&!parent.choices.some(c=>!automatic(c)&&!isLike(parent,c)&&parent.mobile.mode!=='outbound'&&(!m.replyId||c.id===m.replyId)))w.push('请先为上一条配置对应的玩家回复')
   else if(m.afterAction==='liked'&&!parent.choices.some(c=>isLike(parent,c)))w.push('请先为原动态添加玩家点赞')

   let p=parent
   const seen=new Set([n.id])
   while(p?.mobile?.mode==='after'){
     if(seen.has(p.id)){w.push('接话形成循环，请更换上一条消息');break}
     seen.add(p.id);p=b.nodes.find(a=>a.id===p.mobile.anchor)
   }
 }
 if(m.channel==='news'){
   if(!m.title.trim()||!m.source.trim())w.push('请填写新闻标题和来源')
 }else if(!n.speaker&&!(m.mode==='outbound'&&m.channel==='moments')&&!(m.channel==='dm'&&m.mode==='flow'&&m.respond))w.push('请先选择发信人')
 if(m.channel==='group'&&!b.groups.find(g=>g.id===m.group)?.members.includes(n.speaker))w.push('发信人必须在群聊中')
 if(hasAnchor(m)&&m.mode!=='after'&&(!b.nodes.some(a=>a.id===m.anchor)||m.anchor===n.id))w.push('请重新指定触发节点')
 if(m.mode==='state'&&!n.pushRule)w.push('请设置推送条件')
 return w
}
export function validParent(n,p){
 if(p?.kind!=='phone'||n.id===p.id||n.mobile.channel!==p.mobile.channel)return false
 if(n.mobile.channel==='group')return p.mobile.group===n.mobile.group
 if(n.mobile.channel==='moments')return p.mobile.mode!=='after'
 return n.mobile.channel==='dm'&&n.speaker===p.speaker
}
export const isLike=(n,c)=>n.mobile?.channel==='moments'&&c.action==='like'
export const thread=(n,actor)=>n.mobile.channel==='dm'?'dm:'+actor:n.mobile.channel==='group'?'group:'+n.mobile.group:n.mobile.channel
export const personalityKey=(actor,id)=>actor+'.personality.'+id
export function decisionActor(n,s){
 return n.kind==='npc'&&n.fromChat&&s.contact?s.contact:n.speaker
}
export function traitsFor(b,values,actor){
 const out={}
 for(const t of b.personalities)out[personalityKey('self',t.id)]=values[personalityKey(actor,t.id)]??0
 return out
}
