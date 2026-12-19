import {personalityKey} from './mobile'
import {indexPlaces} from './placeTree'

export const kinds = {
  phone:'手机消息', talk:'对话', player:'玩家选择', condition:'条件判断', npc:'NPC 决策',
  event:'事件触发', change:'状态修改', action:'动作演出', random:'随机分支', wait:'等待'
}
export const decision = n => ['condition','npc'].includes(n.kind)
export const manual = n => !n.kind || ['talk','player','phone'].includes(n.kind)
export const linear = n => !manual(n) && !decision(n) && n.kind!=='random'
export const operators=['≥','>','=','≠','<','≤']
export const group=(items=[],join='all')=>({join,items})
export const condition=c=>c.rule || (c.when?group([{key:c.when,op:c.op,value:c.limit}]):null)
export const tag=(n,i)=>decision(n)?(i===n.choices.length-1?'ELSE':i===0?'IF':'ELSE IF'):n.kind==='random'?(n.choices[i].weight??1)+' 份':linear(n)?'→':String(i+1)

export function catalog(b) {
  const fields=[]
  const add=(id,section,name,initial=0,options=null,readonly=false)=>{
    fields.push({id,section,name,initial:b.defaults?.[id]??initial,options,readonly})
  }
  const places={'':'未指定',...Object.fromEntries(indexPlaces(b.places).paths)}
  const yes={0:'否',1:'是'}
  const list=values=>Object.fromEntries(values.map(s=>[s,s]))
  for(const a of b.actors) add(a.id,'关系',a.name+' · 好感',a.initial)
  for(const t of b.personalities)add(personalityKey('self',t.id),'当前决策人性格','当前决策人 · '+t.name,0,null,true)
  for(const t of b.traits)add(t.id,'主角特质',t.name,t.initial)
  for(const v of b.vars) {
    const owner=b.actors.find(a=>a.id===v.owner)
    add(v.id,v.scope||'自定义',(owner?owner.name+' · ':'')+v.name,v.initial)
    if(v.scope==='剧情事件') add(v.id+'.elapsed','时间',v.name+' · 已过分钟',-1,null,true)
  }
  add('weather','环境','天气','晴',list(['晴','阴','小雨','暴雨','大雾','暴雪','台风','酷暑']))
  add('severity','环境','灾害等级',0)
  add('temp','环境','温度 °C',22)
  add('water','环境','水位（米）')
  add('power','环境','有电',1,yes)
  add('supply','环境','有自来水',1,yes)
  add('day','时间','游戏天数',1)
  add('hour','时间','小时',18)
  add('minute','时间','分钟')
  add('night','时间','夜间',1,yes,true)
  add('scene','地点','当前场景','',places,true)
  add('location','地点','玩家位置','',places)
  add('player.hp','玩家','生命值',100)
  add('player.fame','玩家','声望')
  for(const name of ['持有武器','穿防护服','外观可疑','携带药品'])add('player.'+name,'玩家',name,0,yes)
  for(const a of b.actors){
    const f=(key,cat,title,val,opts,readonly)=>add(a.id+'.'+key,cat,a.name+' · '+title,val,opts,readonly)
    for(const t of b.personalities)add(personalityKey(a.id,t.id),'NPC 性格',a.name+' · '+t.name)
    for(const name of ['信任','敌意','恐惧','依赖'])f(name,'关系',name)
    for(const name of ['饥饿','口渴','健康'])f(name,'NPC 状态',name,name==='健康'?100:0)
    for(const name of ['受伤','生病','死亡','在家','认识玩家'])f(name,'NPC 状态',name,0,yes)
    f('mood','NPC 状态','情绪','平静',list(['平静','开心','愤怒','恐惧','焦虑','悲伤','疲惫','警惕']))
    for(const name of ['食物','饮用水','药品','武器','剩余库存'])f(name,'NPC 物资',name)
    for(const name of ['曾获玩家帮助','曾被玩家拒绝','目睹冲突','知道秘密'])f(name,'NPC 记忆',name,0,yes)
    f('distance','地点','距离（米）')
    f('location','地点','所在地点','',places)
    f('together','地点','与玩家同处一地',0,yes,true)
  }
  add('chance','随机','命中概率 %',0,null,true)
  return fields
}
export const byKey=fs=>new Map(fs.map(f=>[f.id,f]))
export const showVal=(f,v)=>f?.options?.[v]??v
export const leaf=f=>({key:f.id,op:f.options?'=':'≥',value:f.id==='chance'?30:f.options?f.initial:1})
export function describe(r,fields){
  if(!r)return '无条件'
  if(r.items)return ({all:'全部',any:'任一',not:'非'})[r.join]+'（'+r.items.map(i=>describe(i,fields)).join('，')+'）'
  const f=fields.get(r.key)
  return r.key==='chance'?'概率 '+r.value+'%':(f?.name||'未知状态')+' '+r.op+' '+showVal(f,r.value)
}
export const effectLabel=(e,fields)=>{
  const f=fields.get(e.key)
  return (f?.name||'未知')+(e.set!==undefined?' = '+showVal(f,e.set):' '+(e.delta>=0?'+':'')+e.delta)
}
export function evaluate(r,values,fields,trace=[],roll=Math.random) {
  if(!r)return true
  let ok
  if(r.items){
    const tests=r.items.map(i=>evaluate(i,values,fields,trace,roll))
    ok=tests.length>0 && (r.join==='all'?tests.every(Boolean):r.join==='any'?tests.some(Boolean):!tests[0])
    trace.push((ok?'✓ ':'× ')+({all:'AND 全部满足',any:'OR 任一满足',not:'NOT 取反'})[r.join])
    return ok
  }
  const a=r.key==='chance'?roll()*100:values[r.key], z=r.value
  ok=r.key==='chance'?a<z:({'≥':a>=z,'>':a>z,'=':a===z,'≠':a!==z,'<':a<z,'≤':a<=z})[r.op]
  trace.push((ok?'✓ ':'× ')+describe(r,fields)+'　实际 '+(r.key==='chance'?a.toFixed(2):showVal(fields.get(r.key),a)))
  if(!ok&&fields.get(r.key)?.section==='主角特质'&&r.op==='≥'&&a<z)trace.push('特质不足 · '+fields.get(r.key).name+' 还差 '+(z-a))
  return !!ok
}

export function verifyRules(b){
  const fields=byKey(catalog(b))
  const fail=()=>{throw Error('条件、状态或自动节点格式无效')}
  const value=(f,v)=>f && (f.options ? typeof v===typeof f.initial && Object.hasOwn(f.options,v) : Number.isFinite(v))
  function verify(r,depth=0){
    if(!r||depth>50)fail()
    if(r.items){
      if(!Array.isArray(r.items)||!['all','any','not'].includes(r.join)||r.join==='not'&&r.items.length!==1)fail()
      r.items.forEach(i=>verify(i,depth+1))
    }else if(!operators.includes(r.op)||!value(fields.get(r.key),r.value))fail()
  }
  for(const [id,v] of Object.entries(b.defaults||{})){
    const f=fields.get(id)
    if(!f||f.readonly||!value(f,v))fail()
  }
  for(const h of b.chapters){
    for(const [id,v] of Object.entries(h.setup||{})){
      if(!['day','hour','minute','weather','power','location'].includes(id)||!value(fields.get(id),v))fail()
      if(['hour','minute','day'].includes(id)&&(!Number.isInteger(v)||id!=='day'&&(v<0||v>(id==='hour'?23:59))))fail()
    }
  }
  for(const n of b.nodes){
    if(n.kind!==undefined&&!Object.hasOwn(kinds,n.kind))fail()
    if(n.pushRule)verify(n.pushRule)
    if(n.trigger)verify(n.trigger)
    if(n.until)verify(n.until)
    if(n.waitAt&&(![n.waitAt.day,n.waitAt.hour,n.waitAt.minute].every(Number.isSafeInteger)||Math.abs(n.waitAt.day)>99999||n.waitAt.hour<0||n.waitAt.hour>23||n.waitAt.minute<0||n.waitAt.minute>59))fail()
    if(n.minutes!==undefined&&(!Number.isFinite(n.minutes)||n.minutes<0))fail()
    if(n.eventId&&fields.get(n.eventId)?.section!=='剧情事件')fail()
    for(const c of n.choices){
      if(c.rule)verify(c.rule)
      if(c.hidden!==undefined&&typeof c.hidden!=='boolean')fail()
      if(c.weight!==undefined&&(!Number.isFinite(c.weight)||c.weight<0))fail()
      for(const e of c.effects){
        const f=fields.get(e.key)
        if(!f||f.readonly||!(e.set!==undefined?value(f,e.set):!f.options&&Number.isFinite(e.delta)))fail()
      }
    }
  }
}
export function usesPlace(b,id){
  const refs=r=>r?.items?r.items.some(refs):r?.value===id
  return b.chapters.some(h=>h.setup?.location===id)||Object.values(b.defaults||{}).includes(id)||b.nodes.some(n=>refs(n.pushRule)||refs(n.trigger)||refs(n.until)||n.choices.some(c=>refs(c.rule)||c.effects.some(e=>e.set===id)))
}
export function warnings(n,warn){
  const check=r=>{
    if(!r?.items)return
    if(!r.items.length)warn('空条件组不会命中')
    if(r.join==='all'){
      for(const a of r.items.filter(x=>x.key&&x.key!=='chance')){
        const peers=r.items.filter(p=>p.key===a.key)
        if(peers.some(p=>a.op==='='&&(p.op==='='&&a.value!==p.value||p.op==='≠'&&a.value===p.value)
          ||['>','≥'].includes(a.op)&&['<','≤'].includes(p.op)&&(a.value>p.value||a.value===p.value&&(a.op==='>'||p.op==='<')))){
          warn('同组条件互相矛盾');break
        }
      }
    }
    r.items.forEach(check)
  }
  if(n.kind==='npc'&&!n.speaker&&!n.fromChat)warn('未指定决策人物')
  if(n.kind==='event'&&!n.eventId)warn('请绑定一个剧情事件')
  if(n.kind==='random'&&!n.choices.some(c=>(c.weight??1)>0))warn('随机分支需要正权重')
  if(decision(n)&&n.choices.length<2)warn('至少需要 IF 和 ELSE 两条分支')
  if(linear(n)&&n.choices.length!==1)warn('此类节点只应有一个出口')
  check(n.pushRule);check(n.trigger);check(n.until)
  for(const [i,c] of n.choices.entries()){
    const rule=condition(c)
    if(decision(n)&&i<n.choices.length-1&&!rule)warn('IF 未设置条件，不会命中')
    check(rule)
  }
}
