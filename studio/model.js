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
 return {format:'Tide/1',id:uid(),title,world:'',places:[],actors:[],vars:[],chapters:[chapter],nodes:[first],start:first.id}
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
export const label=n=>n?.name||n?.line.slice(0,14)||'未命名节点'
export const stats=b=>[...b.actors.map(a=>({...a,name:a.name+' · 好感'})),...b.vars]
export const match=(c,s)=>!c.when||({'≥':s[c.when]>=c.limit,'≤':s[c.when]<=c.limit,'=':s[c.when]===c.limit})[c.op]
export const inspect=b=>{
 const errors=[], seen=new Set([b.start]),exits=new Set(),byId=new Map(b.nodes.map(n=>[n.id,n]))
 for(const id of seen)for(const c of byId.get(id)?.choices||[])if(c.to)seen.add(c.to)
 const rev=new Map()
 for(const n of b.nodes){
 if(!n.choices.length||n.choices.some(c=>!c.to))exits.add(n.id)
 for(const c of n.choices){if(!rev.has(c.to))rev.set(c.to,[]);rev.get(c.to).push(n.id)}
 }
 for(const k of exits)for(const id of rev.get(k)||[])exits.add(id)
 for(const n of b.nodes){
 const warn=msg=>errors.push({id:n.id,msg})
 if(!seen.has(n.id))warn('从开场无法到达')
 if(!exits.has(n.id))warn('这条路线没有结束出口')
 if(!n.line.trim()&&!n.stage.trim())warn('还没有台词或动作')
 if(n.choices.length&&n.choices.every(c=>c.when))warn('所有选项都有条件，建议增加保底选项')
 for(const c of n.choices){
 if(!c.text.trim())warn('选项文案为空')
 if(c.to&&!byId.has(c.to))warn('缺少目标节点')
 if(new Set(c.effects.map(e=>e.key)).size<c.effects.length)warn('一个选项多次修改同一数值，试玩时会累加')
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
 if (!array(b.places)) throw Error('地点目录格式无效')
 const ids=new Set()
 for(const a of [...b.places,...b.actors,...b.vars,...b.chapters,...b.nodes,...b.nodes.flatMap(n=>n.choices)]){
 if(!a||!/^t_[a-z0-9_]+$/.test(a.id)||ids.has(a.id))throw Error('作品编号缺失或重复')
 ids.add(a.id)
 }
 const tree=indexPlaces(b.places)
 const keys=new Set(stats(b).map(s=>s.id))
 if(!b.nodes.some(n=>n.id===b.start)||!b.chapters.every(h=>str(h.name,h.scene,h.kind)&&b.nodes.some(v=>v.chapter===h.id))||!b.actors.every(a=>str(a.name,a.bio))||!stats(b).every(s=>str(s.name)&&num(s.initial)))throw Error('作品档案不完整')
 for(const n of b.nodes){
 if(n.place===undefined)n.place=''
 if(n.place!==''&&!tree.byId.has(n.place))throw Error('剧情引用了不存在的地点')
 if(!str(n.name,n.line,n.mood,n.stage,n.speaker)||!num(n.x)||!num(n.y)||!b.chapters.some(h=>h.id===n.chapter)||n.speaker&&!b.actors.some(a=>a.id===n.speaker)||!array(n.cues)||!n.cues.every(c=>str(c.kind,c.name)&&num(c.time)&&num(c.duration))||!array(n.choices))throw Error('节点数据不完整')
 for(const c of n.choices)if(!str(c.text,c.why,c.when,c.to)||!['≥','≤','='].includes(c.op)||!num(c.limit)||c.when&&!keys.has(c.when)||c.to&&!b.nodes.some(t=>t.id===c.to)||!array(c.effects)||!c.effects.every(e=>keys.has(e.key)&&num(e.delta)))throw Error('选项目标或数值无效')
 }
 return b
}
export function script(b){
 const {paths,ordered}=indexPlaces(b.places)
 const name=id=>label(b.nodes.find(n=>n.id===id)),key=id=>stats(b).find(s=>s.id===id)?.name
 return [b.title,b.world,'开场 · '+name(b.start),...b.actors.map(a=>a.name+'（初始好感 '+a.initial+'） '+a.bio),...b.vars.map(v=>v.name+' = '+v.initial),...ordered.filter(p=>p.notes).map(p=>'地点 · '+paths.get(p.id)+'　'+p.notes),...b.chapters.flatMap(h=>['','【'+h.kind+'】'+h.name,h.scene,...b.nodes.filter(n=>n.chapter===h.id).flatMap(n=>['','■ '+label(n),...(n.place?['场景地点 · '+paths.get(n.place)]:[]),n.stage,'【'+(b.actors.find(a=>a.id===n.speaker)?.name||'旁白')+'】'+n.mood+'　'+n.line,...n.cues.map(t=>t.time+'s · '+t.kind+' '+t.name+'（'+t.duration+'s）'),...n.choices.map(c=>' → '+c.text+'　'+(c.when?key(c.when)+c.op+c.limit+'　':'')+c.effects.map(e=>key(e.key)+(e.delta>=0?'+':'')+e.delta).join(' ')+'　进入 '+(c.to?name(c.to):'结束'))])])].join('\r\n')
}
