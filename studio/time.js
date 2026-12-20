import {asTime,stamp} from './mobile'

export const environment=['weather','severity','water','temp','power','supply']
export const ordered=b=>[...(b.timeline||[])].sort((a,z)=>asTime(a)-asTime(z))
export const clockFor=(b,h)=>({day:1,hour:18,minute:0,...b.defaults,...h?.setup})
export function summary(t,fields){
 return Object.entries(t.changes).map(([id,v])=>{
  const f=fields.get(id)
  return f.name+' '+(f.options?.[v]??v)
 }).join(' · ')
}
export function scheduleText(b,fields){
 return ordered(b).map(t=>stamp(asTime(t))+'　'+t.name+'　'+summary(t,fields)+(t.note?'　'+t.note:''))
}
export function chapterClock(b,h,compact=false){
 const first=b.nodes.find(n=>n.id===b.start)?.chapter===h.id
 const v=clockFor(b,h)
 if(first)return compact?'Day '+v.day:stamp(asTime(v),b.dayZero)
 const day=h.setup?.day===undefined?'沿用天数':'Day '+h.setup.day
 if(compact)return day
 return day+(h.setup?.hour===undefined?' · 沿用时间':' · '+String(v.hour).padStart(2,'0')+':'+(h.setup.minute===undefined?'—':String(v.minute).padStart(2,'0')))
}
export function phaseAt(b,h){
 const time=asTime(clockFor(b,h))
 return ordered(b).filter(t=>asTime(t)<=time).at(-1)
}
export function verifyTimeline(b,fields){
 if(b.dayZero&&(!(typeof b.dayZero==='string'&&/^\d{4}-\d\d-\d\d$/.test(b.dayZero))||!Number.isFinite(Date.parse(b.dayZero))||new Date(b.dayZero).toISOString().slice(0,10)!==b.dayZero))throw Error('Day 0 日期无效')
 if(b.timeline===undefined)return
 if(!Array.isArray(b.timeline))throw Error('灾害时间线格式无效')
 for(const t of b.timeline){
  if(!t||typeof t.name!=='string'||typeof t.note!=='string'||![t.day,t.hour,t.minute].every(Number.isSafeInteger)||Math.abs(t.day)>99999||t.hour<0||t.hour>23||t.minute<0||t.minute>59||!t.changes||Array.isArray(t.changes)||typeof t.changes!=='object')throw Error('请检查灾害阶段和日期')
  for(const [id,v] of Object.entries(t.changes)){
    const f=fields.get(id)
    if(!environment.includes(id)||!(f.options?typeof v===typeof f.initial&&Object.hasOwn(f.options,v):Number.isFinite(v)))throw Error('灾害状态无效')
  }
 }
}
