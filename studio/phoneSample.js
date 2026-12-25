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

export function socialSample(images=[]){
 const b=phoneSample(),[lin,ma]=b.actors,[g]=b.groups,[start]=b.nodes
 b.nodes=[start]
 b.title='示例 · 一盏灯的接力'
 b.world='暴雨中的河西小区停了电。住户靠邻里群互通消息。'
 const h=b.chapters[0]
 h.name='楼梯间的光'
 h.scene='晚上六点，一楼一片漆黑。把有手电的人和被困的老人联系起来。'
 h.setup={power:0,hour:18,minute:0,weather:'暴雨'}
 b.defaults.power=1
 b.timeline=[
   {id:uid(),day:1,hour:18,minute:0,name:'暴雨停电',note:'应急照明启动。',changes:{power:0,weather:'暴雨',water:0.2,severity:1}},
   {id:uid(),day:2,hour:7,minute:0,name:'积水漫过台阶',note:'一楼不再适合避难。',changes:{water:0.8,supply:0,severity:3}},
   {id:uid(),day:3,hour:12,minute:0,name:'抢修完成',note:'供电恢复。',changes:{power:1,weather:'阴',water:0.1,supply:1,severity:0}}
 ]
 const stair={id:uid(),name:'河西小区',parent:'',notes:''}
 const lobby={id:uid(),name:'一楼门厅',parent:stair.id,notes:'电梯已停，消防通道旁有应急灯。'}
 b.places=[stair,lobby]
 start.place=lobby.id
 start.line='楼上传来拐杖敲击栏杆的声音。去手机联系人里问问小林，再看看邻里群和朋友圈。'
 start.choices=[choice('','收起手机，上楼接人。')]
 const phone=(name,line,actor,channel,mode,x,y,parent=start)=>{
   const a={...node(h.id,x,y),name,line,kind:'phone',speaker:actor?.id||'',mobile:{...settings(mode,parent.id),channel}}
   if(channel==='group')a.mobile.group=g.id
   b.nodes.push(a)
   return a
 }
 const dm=phone('借手电','小林，你有备用手电吗？',lin,'dm','outbound',360,0)
 dm.mobile.atAnchor=true
 dm.pushRule=group([{key:'power',op:'=',value:0}])
 dm.choices=[{...choice('','发送'),effects:[{key:lin.id,delta:5}]}]
 const answer=phone('小林答应了','有！我带到门厅，你帮我照看一下楼上的奶奶。',lin,'dm','after',720,0,dm)
 answer.choices=[choice('','好，我这就上楼。'),choice('','等雨小一点吧。')]
 const chat=phone('群里求助','谁能来一楼帮忙照明？',lin,'group','hook',0,300)
 const next=phone('老马接话','我把应急灯架在门口。',ma,'group','after',360,300,chat)
 const last=phone('小林确认','谢谢马叔！还有人能扶奶奶吗？',lin,'group','after',720,300,next)
 next.mobile.quote=last.mobile.quote=true
 last.choices=[choice('','我来扶她。'),choice('','我留在门口。')]
 const follow=phone('老马回应承诺','那我等你们下来再走。',ma,'group','after',1080,300,last)
 Object.assign(follow.mobile,{afterAction:'reply',replyId:last.choices[0].id})
 const feed=phone('门厅亮了','应急灯已经点亮，走楼梯请靠右。',ma,'moments','hook',0,650)
 feed.mobile.images=images
 feed.choices=[{...choice('','点赞'),action:'like',effects:[{key:ma.id,delta:3}]},choice('','我也来帮忙。')]
 const comment=phone('点赞后的留言','看见你的赞了，来的时候带把伞。',ma,'moments','after',360,650,feed)
 Object.assign(comment.mobile,{reaction:'comment',afterAction:'liked'})
 const mine=phone('我发的平安信','一楼已经有人接应，大家别急。',null,'moments','outbound',0,950)
 mine.choices=[choice('','发布')]
 const like=phone('小林点了赞','',lin,'moments','after',360,950,mine)
 like.mobile.reaction='like'
 like.choices=[{...choice('','自动触发'),action:'auto',effects:[{key:lin.id,delta:2}]}]
 const alert=phone('二次转移','一楼积水已超过半米，请前往二层平台。',null,'news','state',720,950)
 alert.mobile.title='河西小区转移通知'
 alert.pushRule=group([{key:'water',op:'≥',value:0.5}])
 const end={...node(h.id,720,650),name:'雨中的约定',speaker:ma.id,place:lobby.id,line:'你负责扶人，我在这儿给你们照路。'}
 b.nodes.push(end)
 feed.choices[1].to=end.id
 end.choices=[choice('','回到门厅')]
 return b
}
// 用本地绘制的小区夜景示意朋友圈配图，示例不依赖外部资源。
export function nightPhoto(){
 const c=document.createElement('canvas')
 c.width=600;c.height=360
 const ctx=c.getContext('2d')
 const sky=ctx.createLinearGradient(0,0,0,360)
 sky.addColorStop(0,'#122542');sky.addColorStop(0.8,'#408994')
 ctx.fillStyle=sky;ctx.fillRect(0,0,600,360)
 for(let i=0;i<11;i++){
   const y=65+Math.cos(i*7)*48
   ctx.fillStyle='#162939';ctx.fillRect(i*60,y,56,360)
   ctx.fillStyle='#234458'
   for(let j=0;j<3;j++)for(let k=0;k<14;k++)ctx.fillRect(i*60+8+j*16,y+14+k*24,8,12)
 }
 ctx.fillStyle='#101f30';ctx.fillRect(0,292,600,68)
 const glow=ctx.createRadialGradient(326,281,2,326,281,147)
 glow.addColorStop(0,'#ffdc8c');glow.addColorStop(1,'#de8d2b00')
 ctx.fillStyle=glow;ctx.fillRect(0,0,600,360)
 ctx.fillStyle='#fff3c2';ctx.fillRect(309,250,35,42)
 ctx.fillStyle='#ffd89855'
 for(let j=0;j<13;j++)ctx.fillRect(306+Math.sin(j*7)*8,296+j*5,40+j*2,2)
 ctx.strokeStyle='#d4eaf82d'
 for(let i=0;i<160;i++){const x=i*133%600,y=i*71%360;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-6,y+16);ctx.stroke()}
 return c.toDataURL('image/png')
}

export function mediaSample(){
 const b=socialSample([nightPhoto()])
 b.title='示例 · 雨夜的消息'
 b.chapters[0].scene='点「试玩」先看锁屏。点右边缩略图放大，点文字进入聊天。要换图，在「手机」里点「锁屏设置与预览」，或打开一条消息，点「添加图片」「表情包」。'
 const entry=b.nodes[0],find=name=>b.nodes.find(a=>a.name===name)
 entry.line='河西小区　·　暴雨第一晚'
 entry.lockScreen=true
 entry.choices=[{...choice('','收起手机'),silent:true}]
 b.dayZero='2027-07-09'
 b.lockMedia={images:[nightPhoto()],sticker:'tide-ok'}
 const chat=find('群里求助'),post=find('门厅亮了')
 chat.mobile.notify=true
 chat.mobile.sticker='tide-shock'
 chat.mobile.history=[
   {id:uid(),time:'17:46',who:'老马',text:'门口刚架好了两盏灯。',images:[nightPhoto()]},
   {id:uid(),time:'17:47',who:'我',text:'',sticker:'tide-ok'}
 ]
 find('老马接话').mobile.sticker='tide-ok'
 post.mobile.notify=true
 post.choices[1].sticker='tide-love'
 find('点赞后的留言').mobile.sticker='tide-love'
 const note={...node(entry.chapter,720,1230),kind:'phone',name:'小林的照片',line:'门口亮起来了，等我一下。',speaker:b.actors[0].id,
   mobile:{...settings('hook',entry.id),notify:true,images:[nightPhoto()],sticker:'tide-love'},
   choices:[{...choice('','收到！'),sticker:'tide-ok'}, {...choice('',''),sticker:'tide-love'}]}
 b.nodes.push(note)
 return b
}
