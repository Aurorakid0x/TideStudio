import {hasMedia,mediaLabel,answerText} from './media'
import {verifyTimeline,scheduleText} from './time'
import {stamp,asTime,personalities,verifyMobile,info,phoneIssues} from './mobile'
import {catalog,byKey,kinds,manual,tag,condition,describe,effectLabel,verifyRules,warnings} from './rules'
import {indexPlaces,makePath} from './placeTree'
const example={nodes:[
 {text:'借一桶水行吗？排练厅漏了雨，孩子们演出前得把地板擦干净。',choices:[
  {buttonText:'借她一桶水',disabledReason:'需要一桶水'},
  {buttonText:'分给她两瓶水',disabledReason:'需要两瓶水'},
  {buttonText:'实在抱歉，我这里也不够用'}
 ]},
 {text:'太好了！等开场的时候，你来第一排，给你留个座。'},
 {text:'够了，先把台口那一小块擦干净，别让人滑倒。'},
 {text:'没关系，我再去问问隔壁的花店。'}
]}
export const uid=()=> 't_'+Date.now().toString(36)+'_'+Math.random().toString(36).slice(2,10)
export const node=(chapter,x=0,y=0)=>({id:uid(),chapter,x,y,place:'',name:'',speaker:'',line:'',mood:'',stage:'',choices:[],cues:[]})
export const choice=(to='',text='')=>({id:uid(),to,text,when:'',op:'≥',limit:1,why:'',effects:[]})
export const book=(title='未命名故事')=>{
 const chapter={id:uid(),name:'第一章',scene:'',kind:'主线'}
 const first=node(chapter.id)
 first.name='开场'
 return {format:'Tide/1',id:uid(),title,world:'',places:[],personalities:personalities(),groups:[],traits:[],actors:[],vars:[],chapters:[chapter],nodes:[first],start:first.id}
}
export const sample=()=>{
 const b=book('示例 · 雨夜借水')
 b.world='河畔剧场，首演前半小时。暴雨打断了最后一次彩排。'
 b.chapters[0].name='开场之前';b.chapters[0].scene='剧场后门'
 b.actors=[{id:uid(),name:'夏遥',bio:'少年剧团的舞台监督。',initial:12}]
 b.vars=[{id:uid(),name:'桶装水',initial:1},{id:uid(),name:'瓶装水',initial:2}]
 b.nodes=example.nodes.slice(0,4).map((v,i)=>({...node(b.chapters[0].id,i?370:0,i?(i-1)*202:145),speaker:b.actors[0].id,line:v.text,mood:i===0||i===3?'焦虑':'平静',name:['敲门借水','借出桶装水','分出两瓶水','婉言拒绝'][i]}))
 const spot=makePath([], '', '河畔剧场 / 一楼 / 剧场后门', uid)
 b.places=spot.added
 b.nodes.forEach(v=>v.place=spot.id)
 const n=b.nodes[0];b.start=n.id;n.stage='夏遥站在门外，压低声音。'
 n.choices=example.nodes[0].choices.map((c,i)=>({...choice(b.nodes[i+1].id,c.buttonText),when:b.vars[i]?.id||'',limit:i+1,why:c.disabledReason||'',effects:[{key:b.actors[0].id,delta:[28,12,-12][i]},...(i<2?[{key:b.vars[i].id,delta:-i-1}]:[])]}))
 n.cues=[{kind:'镜头',name:'门口中景',time:0,duration:5},{kind:'动作',name:'夏遥敲门',time:1,duration:2},{kind:'声音',name:'楼道雨声',time:0,duration:8}]
 return b
}
export function doorSample(){
 const b=book('示例 · 谁在敲门')
 const a={id:uid(),name:'阿岚',bio:'守着临时安置点的邻居，腿上有伤。',initial:65}
 b.actors.push(a)
 const brave=uid()
 b.traits.push({id:brave,name:'勇敢',initial:40,note:'敢于靠近危险'},{id:uid(),name:'强硬',initial:10,note:''})
 const memory=uid(),ev=uid()
 b.vars.push({id:memory,scope:'NPC 记忆',owner:a.id,name:'送过药',initial:0},{id:ev,scope:'剧情事件',name:'邻居开门',initial:0})
 b.defaults={weather:'暴雨',[a.id+'.受伤']:1,[a.id+'.信任']:45}
 const add=(name,kind,x,y,line='')=>{
   const t={...node(b.chapters[0].id,x,y),name,kind,line,speaker:a.id}
   b.nodes.push(t);return t
 }
 b.nodes=[]
 const d=add('是否开门','npc',0,200), door=add('开门','event',370,0), health=add('能否走动','condition',740,0)
 const ask=add('需要帮助','player',1110,0,'我扭了脚，你能帮我找点药吗？')
 const safe=add('招呼进屋','talk',1110,310,'快进来，外头风大。')
 const wary=add('门内询问','talk',370,280,'谁啊？报个名字。'), silence=add('不回应','talk',370,550,'门后的脚步声渐渐远了。')
 silence.speaker=''
 const search=add('冒雨出门','talk',1470,290,'你拿好手电。我在门口等你。')
 const help=add('记住援手','change',1470,0)
 const cue=add('收下药品','action',1830,0,'她收下了药。')
 cue.cues=[{kind:'动作',name:'点头致意',time:0,duration:2}]
 b.start=d.id
 const link=(to,text,rule,effects=[])=>({...choice(to.id,text),rule,effects})
 const leaf=(key,value,op='=')=>({key,value,op})
 const all=(...items)=>({join:'all',items})
 d.choices=[
  link(door,'开门迎接',all(leaf(a.id,60,'≥'),leaf(a.id+'.信任',40,'≥'),{join:'any',items:[leaf('weather','暴雨'),leaf('water',3,'≥')]})),
  link(wary,'隔门询问',all(leaf(a.id,20,'≥'))),link(silence,'保持沉默')]
 door.eventId=ev;door.choices=[link(health,'继续')]
 health.choices=[link(ask,'受伤',all(leaf(a.id+'.受伤',1))),link(safe,'行动自如')]
 ask.choices=[link(help,'把药递给她'),{...link(search,'冒雨去找药',all(leaf(brave,60,'≥'))),hidden:true},link(silence,'我得先走了')]
 help.choices=[link(cue,'记录赠药',null,[{key:memory,set:1},{key:a.id,delta:10}])]
 cue.choices=[link(safe,'继续')]
 return b
}
export const label=n=>n?.name||n?.line.slice(0,14)||'未命名节点'
export const stats=b=>[...b.actors.map(a=>({...a,name:a.name+' · 好感'})),...b.vars]
export const inspect=b=>{
 const errors=[], seen=new Set([b.start,...b.nodes.filter(n=>n.kind==='npc'&&n.trigger||n.kind==='phone'&&n.mobile.mode!=='flow').map(n=>n.id)]),exits=new Set(),byId=new Map(b.nodes.map(n=>[n.id,n]))
 for(const id of seen)for(const c of byId.get(id)?.choices||[])if(c.to)seen.add(c.to)
 const rev=new Map()
 for(const n of b.nodes){
 if(!n.choices.length||n.choices.some(c=>!c.to))exits.add(n.id)
 for(const c of n.choices){if(!rev.has(c.to))rev.set(c.to,[]);rev.get(c.to).push(n.id)}
 }
 for(const k of exits)for(const id of rev.get(k)||[])exits.add(id)
 const moments=new Set()
 for(const t of b.timeline||[]){
   if(!t.name.trim())errors.push({id:b.start,time:true,msg:'灾害阶段未命名'})
   for(const k of Object.keys(t.changes)){
     const key=[t.day,t.hour,t.minute,k].join('/')
     if(moments.has(key))errors.push({id:b.start,time:true,msg:t.name+' · 同一时刻重复设置环境，后者生效'})
     moments.add(key)
   }
 }
 for(const n of b.nodes){
 const warn=msg=>errors.push({id:n.id,msg})
 if(n.kind==='phone'&&n.mobile.mode==='after'&&(rev.has(n.id)||n.id===b.start))warn('接话只由前一条触发，请移除普通连线或更换开场')
 if(!seen.has(n.id))warn('从开场无法到达')
 if(!exits.has(n.id))warn('这条路线没有结束出口')
 warnings(n,warn)
 phoneIssues(b,n).forEach(warn)
 if(manual(n)&&n.kind!=='phone'&&!n.line.trim()&&!n.stage.trim())warn('还没有台词或动作')
 if(manual(n)&&n.kind!=='phone'&&n.choices.length&&n.choices.every(condition))warn('所有选项都有条件，建议增加保底选项')
 for(const c of n.choices){
 if(!c.text.trim()&&!(n.kind==='phone'&&n.mobile.channel!=='news'&&hasMedia(c)&&!c.defer))warn('选项文案为空')
 if(c.to&&!byId.has(c.to))warn('缺少目标节点')
 if(new Set(c.effects.map(e=>e.key)).size<c.effects.length)warn('一个选项多次修改同一数值，按列表顺序执行')
 }
 }
 return errors
}
export function validate(b){
 const str=(...a)=>a.every(x=>typeof x==='string')
 const array=a=>Array.isArray(a)&&a.every(v=>v&&typeof v==='object')
 const num=Number.isFinite
 if(b?.format!=='Tide/1'||!str(b.title,b.world,b.id)||!/^t_[a-z0-9_]+$/.test(b.id)||![b.actors,b.vars,b.nodes,b.chapters].every(array))throw Error('请选择潮汐桌面版导出的 .tide.json 文件')
 // Keep legacy chapter text verbatim. It can contain more than a place name.
 if (b.places === undefined) b.places=[]
 if(b.traits===undefined)b.traits=[]
 if(!array(b.traits)||!b.traits.every(t=>str(t.name,t.note)&&num(t.initial)))throw Error('主角特质无效')
 if (!array(b.places)) throw Error('地点目录格式无效')
 const ids=new Set()
 if(b.timeline!==undefined&&!array(b.timeline))throw Error("灾害时间线格式无效")
 for(const a of [...(b.timeline||[]),...b.traits,...b.places,...b.actors,...b.vars,...b.chapters,...b.nodes,...b.nodes.flatMap(n=>n.choices)]){
 if(!a||!/^t_[a-z0-9_]+$/.test(a.id)||ids.has(a.id))throw Error('作品编号缺失或重复')
 ids.add(a.id)
 }
 const tree=indexPlaces(b.places)
 verifyMobile(b)
 for(const n of b.nodes)if(n.kind==='phone'){
   const rows=new Set()
   for(const r of n.mobile.history||[]){
     if(typeof r.id!=='string'||!r.id||rows.has(r.id))r.id=uid()
     rows.add(r.id)
   }
 }
 const keys=new Set(catalog(b).map(s=>s.id))
 if(!b.nodes.some(n=>n.id===b.start)||!b.chapters.every(h=>str(h.name,h.scene,h.kind)&&b.nodes.some(v=>v.chapter===h.id))||!b.actors.every(a=>str(a.name,a.bio))||!stats(b).every(s=>str(s.name)&&num(s.initial)))throw Error('作品档案不完整')
 for(const n of b.nodes){
 if(n.place===undefined)n.place=''
 if(n.place!==''&&!tree.byId.has(n.place))throw Error('剧情引用了不存在的地点')
 if(!str(n.name,n.line,n.mood,n.stage,n.speaker)||!num(n.x)||!num(n.y)||!b.chapters.some(h=>h.id===n.chapter)||n.speaker&&!b.actors.some(a=>a.id===n.speaker)||!array(n.cues)||!n.cues.every(c=>str(c.kind,c.name)&&num(c.time)&&num(c.duration))||!array(n.choices))throw Error('节点数据不完整')
 if([n.autoContinue,n.lockScreen].some(x=>x!==undefined&&typeof x!=='boolean'))throw Error('段落设置无效')
 for(const c of n.choices)if(!str(c.response??'')||[c.silent,c.followup,c.defer].some(x=>x!==undefined&&typeof x!=='boolean')||!str(c.text,c.why,c.when,c.to)||!['≥','≤','='].includes(c.op)||!num(c.limit)||c.when&&!keys.has(c.when)||c.to&&!b.nodes.some(t=>t.id===c.to)||!array(c.effects))throw Error('选项目标或数值无效')
 }
 verifyRules(b)
 verifyTimeline(b,byKey(catalog(b)))
 return b
}
export function script(b){
 const {paths,ordered}=indexPlaces(b.places)
 const name=id=>label(b.nodes.find(n=>n.id===id)),fields=byKey(catalog(b))
 return [b.title,b.world,...scheduleText(b,fields),'开场 · '+name(b.start),...b.actors.map(a=>a.name+'（初始好感 '+a.initial+'） '+a.bio),...b.actors.map(a=>a.name+' · '+b.personalities.map(t=>t.name+' '+(b.defaults?.[a.id+'.personality.'+t.id]??0)).join(' / ')),...b.traits.map(v=>'主角特质 · '+v.name+' = '+v.initial+' '+v.note),...b.vars.map(v=>v.name+' = '+v.initial),...ordered.filter(p=>p.notes).map(p=>'地点 · '+paths.get(p.id)+'　'+p.notes),...b.chapters.flatMap(h=>['','【'+h.kind+'】'+h.name,h.scene,...Object.entries(h.setup||{}).map(([id,v])=>'开场 · '+fields.get(id).name+' = '+(fields.get(id).options?.[v]??v)),...b.nodes.filter(n=>n.chapter===h.id).flatMap(n=>['','■ '+label(n)+' · '+(kinds[n.kind]||'对话'),...(n.kind==='phone'?[info(b,n),...(n.mobile.history||[]).map(a=>[a.time,a.who,a.text+mediaLabel(a)].join('　')),...(n.mobile.discussion?[n.mobile.discussion]:[]),...(n.pushRule?['推送条件 '+describe(n.pushRule,fields)]:[])]:[]),...(n.fromChat&&n.kind==='npc'?['优先由来信人决策']:[]),...(n.trigger?['主动触发 '+describe(n.trigger,fields)]:[]),...(n.kind==='wait'?['等待 '+(n.until?describe(n.until,fields):n.waitAt?stamp(asTime(n.waitAt)):(n.minutes??10)+' 分钟')]:[]),...(n.kind==='event'?['触发 '+(fields.get(n.eventId)?.name||'未设置')]:[]),...(n.place?['场景地点 · '+paths.get(n.place)]:[]),n.stage,'【'+(b.actors.find(a=>a.id===n.speaker)?.name||'旁白')+'】'+n.mood+'　'+n.line,...n.cues.map(t=>t.time+'s · '+t.kind+' '+t.name+'（'+t.duration+'s）'),...n.choices.map((c,i)=>' → '+tag(n,i)+' '+c.text+mediaLabel(c)+(c.response?'　回应：'+c.response:'')+'　'+(condition(c)?describe(condition(c),fields)+(c.hidden?'〔不满足时隐藏〕':'')+'　':'')+c.effects.map(e=>effectLabel(e,fields)).join(' ')+'　进入 '+(c.to?name(c.to):'结束'))])])].join('\r\n')
}
