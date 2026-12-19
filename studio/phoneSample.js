import {book,choice,node,uid} from './model'
import {settings,personalityKey} from './mobile'
import {group} from './rules'

export function phoneSample(){
 const b=book('示例 · 停电后的十分钟')
 const actor=name=>({id:uid(),name,bio:'社区志愿者',initial:30})
 const lin=actor('小林'),ma=actor('老马')
 b.actors=[lin,ma]
 const g={id:uid(),name:'邻里互助群',members:[lin.id,ma.id]}
 b.groups=[g]
 const trait=name=>b.personalities.find(t=>t.name===name).id
 const key=(a,t)=>personalityKey(a.id,trait(t))
 b.defaults={power:0,[key(lin,'善良')]:85,[key(lin,'胆小')]:15,[key(ma,'善良')]:25,[key(ma,'自私')]:80,[key(ma,'贪婪')]:70}
 const start=b.nodes[0]
 start.name='楼道停电'
 start.line='整栋楼突然黑了。手机接连震动。打开手机，分别给小林和老马发送同一句求助，看看他们怎么回答。十分钟后再看新闻。'
 const add=(name,x,y,line,kind='phone')=>{
   const t={...node(start.chapter,x,y),name,kind,line}
   if(kind==='phone')t.mobile=settings('hook',start.id)
   b.nodes.push(t);return t
 }
 const ask=add('是否愿意帮忙',740,200,'','npc')
 ask.fromChat=true;ask.speaker=lin.id
 const yes=add('愿意帮忙',1120,0,'我带两把手电，咱们楼梯口见。','talk')
 const trade=add('索取报酬',1120,240,'先说好，你得拿两瓶水跟我换。','talk')
 const fear=add('犹豫不前',1120,480,'太黑了，我一个人不敢去。','talk')
 const no=add('拒绝外借',1120,720,'我自己也要用，你问问别人吧。','talk')
 const branch=(target,t)=>({...choice(target.id,target.name),rule:group([{key:personalityKey('self',trait(t)),op:'≥',value:60}])})
 ask.choices=[branch(yes,'善良'),branch(fear,'胆小'),branch(trade,'贪婪'),branch(no,'自私'),choice(no.id,'不愿外借')]
 for(const a of [yes,trade,fear,no]){
   a.kind='phone';a.mobile=settings();a.mobile.respond=true;a.speaker=a===yes?lin.id:ma.id
 }
 for(const [i,a] of [lin,ma].entries()){
   const t=add(a.name+'的私信',360,210*i,'你那边也停电了吗？')
   t.speaker=a.id
   t.choices=[choice(ask.id,'可以借我一把手电吗？'),choice('','我这里也黑了，注意安全。')]
   t.choices[1].effects=[{key:a.id,delta:2}]
 }
 const chat=add('互助群通知',0,240,'有没有人能帮忙照亮一楼的台阶？')
 chat.mobile.channel='group';chat.mobile.group=g.id;chat.speaker=lin.id
 chat.choices=[choice('','我去一楼接应。'),choice('','我来联系物业。')]
 const post=add('停电动态',0,490,'电梯已经停了，老人和孩子先别下楼。')
 post.mobile.channel='moments';post.mobile.mode='state';post.speaker=ma.id
 post.pushRule=group([{key:'power',op:'=',value:0}])
 post.choices=[choice('','收到，谢谢提醒。'),choice('','请帮我转到互助群。')]
 const alert=add('供电快讯',360,490,'抢修人员已抵达，预计一小时后恢复供电。请勿乘坐电梯。')
 Object.assign(alert.mobile,{channel:'news',mode:'time',title:'河西片区启动紧急抢修',minute:10})
 alert.choices=[choice('','留言询问抢修进度'),choice('','感谢提醒')]
 start.choices=[choice('','留在家里等通知')]
 return b
}
