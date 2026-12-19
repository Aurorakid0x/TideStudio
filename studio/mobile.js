export const channels={dm:'微信私聊',group:'微信群聊',moments:'朋友圈',news:'新闻'}
export const schedules={hook:'到达指定节点',state:'满足状态条件',time:'到达游戏时间',flow:'剧情连线进入'}
export const personalities=()=>['自私','胆小','善良','贪婪','勇敢','谨慎'].map((name,i)=>({name,id:'p_'+i}))
export const settings=(mode='flow',anchor='')=>({channel:'dm',mode,anchor,group:'',source:'本地快讯',title:'',day:1,hour:18,minute:0})
export const asTime=v=>v.day*1440+v.hour*60+v.minute
export function stamp(t){
 const day=Math.floor(t/1440),m=t-day*1440
 return '第 '+day+' 天 '+String(Math.floor(m/60)).padStart(2,'0')+':'+String(m%60).padStart(2,'0')
}
export const sender=(b,n,actor=n.speaker)=>n.mobile.channel==='news'?n.mobile.source:b.actors.find(a=>a.id===actor)?.name||(n.mobile.respond&&n.mobile.mode==='flow'?'原来信人':'未指定联系人')
export const subject=(b,n,actor)=>n.mobile.channel==='group'?(b.groups.find(g=>g.id===n.mobile.group)?.name||'未选择群聊'):sender(b,n,actor)
export function info(b,n){
 const m=n.mobile
 if(n.kind!=='phone')return ''
 const anchor=b.nodes.find(v=>v.id===m.anchor)
 return channels[m.channel]+' · '+subject(b,n)+(m.channel==='group'?' / '+sender(b,n):'')+' · '+schedules[m.mode]+
 (m.mode==='time'?' '+stamp(asTime(m)):m.mode==='hook'?' '+(anchor?.name||anchor?.line?.slice(0,15)||'未指定'):'')+(m.channel==='news'?' · '+m.title:'')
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
   if(!m||!Object.hasOwn(channels,m.channel)||!Object.hasOwn(schedules,m.mode)||
      ![m.group,m.anchor,m.source,m.title].every(s=>typeof s==='string')||
      ![m.day,m.hour,m.minute].every(Number.isInteger)||m.hour<0||m.hour>23||m.minute<0||m.minute>59)invalid()
 }
}
export function phoneIssues(b,n){
 const m=n.mobile,w=[]
 if(n.kind!=='phone')return w
 if(!n.line.trim())w.push('请填写内容')
 if(m.channel==='news'){
   if(!m.title.trim()||!m.source.trim())w.push('请填写新闻标题和来源')
 }else if(!n.speaker&&!(m.channel==='dm'&&m.mode==='flow'&&m.respond))w.push('请先选择发信人')
 if(m.channel==='group'&&!b.groups.find(g=>g.id===m.group)?.members.includes(n.speaker))w.push('发信人必须在群聊中')
 if(m.mode==='hook'&&(!b.nodes.some(a=>a.id===m.anchor)||m.anchor===n.id))w.push('请重新指定触发节点')
 if(m.mode==='state'&&!n.pushRule)w.push('请设置推送条件')
 return w
}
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
