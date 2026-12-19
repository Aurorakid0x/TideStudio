import React, {useState, useEffect, useRef} from 'react'
import {MapPin, ChevronDown, ChevronRight, Plus, Folder, Search, Trash2, ArrowRight, Pencil, Check} from 'lucide-react'
import {uid, label} from './model'
import {usesPlace} from './rules'
import {makePath} from './placeTree'
import './places.css'

export function Places({b, n, tree, edit, go}) {
  const {byId, paths, ordered, children, ancestors} = tree
  const [selected, setSelected] = useState(n.place || ordered[0]?.id || '')
  const [collapsed, fold] = useState(new Set())
  const [query, search] = useState('')
  const [mode, show] = useState(selected ? '' : 'root')
  const [value, type] = useState('')
  const [parent, setParent] = useState('')
  const [error, fail] = useState('')
  const active = byId.get(selected)
  const refs = b.nodes.filter(v => v.place === selected)
  const inLogic = selected && usesPlace(b,selected)
  const hasChildren = children.has(selected)
  const creating = mode === 'root' || mode === 'child'
  const visible = useRef(null)
  useEffect(() => { visible.current?.scrollIntoView({block:'nearest'}) }, [selected, mode])
  const open = (id, next = '') => {
    setSelected(id)
    type(next === 'edit' ? byId.get(id).name : '')
    setParent(next === 'child' ? id : next === 'edit' ? byId.get(id).parent : '')
    show(next)
    fail('')
  }
  const reveal = id => { search(''); fold(new Set()); open(id) }
  const bind = id => {
    edit(d => { d.nodes.find(v => v.id === n.id).place = id })
    go(n.id, true)
  }
  const save = attach => {
    if (mode === 'edit') {
      const name = value.trim()
      if (!name || name.includes('/')) return fail('请填写单个地点名，不含 /')
      if (ordered.some(p => p.id !== selected && p.parent === parent && p.name === name))
        return fail('该层级已有同名地点')
      edit(d => Object.assign(d.places.find(p => p.id === selected), {name, parent}))
      reveal(selected)
      return
    }
    try {
      const {added, id} = makePath(b.places, parent, value, uid)
      if (added.length || attach) edit(d => {
        d.places.push(...added)
        if (attach) d.nodes.find(v => v.id === n.id).place = id
      })
      if (attach) go(n.id, true)
      else reveal(id)
    } catch (e) { fail(e.message) }
  }
  const filter = query.trim().toLowerCase()
  const results = ordered.filter(p => filter ? paths.get(p.id).toLowerCase().includes(filter)
    : !ancestors(p.parent).some(id => collapsed.has(id)))
  return <div className="places">
    <div className="place-tree">
      <div className="flex"><b>地点目录</b><small>{ordered.length}</small><div className="grow"/>
        <button className="mint" onClick={() => open(selected, 'root')}><Plus/>新建顶级</button></div>
      <label className="find-place"><Search/><input aria-label="搜索地点" placeholder="搜索地点或路径" value={query} onChange={e=>search(e.target.value)}/></label>
      <div className="place-list">
        {!ordered.length ? <div className="tree-demo">
          <small>层级示例 · 可按故事自由划分</small>
          {['滨海市','幸福小区','12 层','1202 室'].map((name,i)=><div key={name} style={{paddingLeft:i*20}}>{i===3?<MapPin/>:<Folder/>}{name}</div>)}
        </div> : !results.length ? <p>没有找到匹配的地点</p> : results.map(p =>
          <div key={p.id} ref={p.id===selected?visible:null} className={'place-row '+(p.id===selected?'chosen':'')} style={{paddingLeft:filter?0:p.depth*17}}>
            {children.has(p.id) && !filter ? <button aria-label={(collapsed.has(p.id)?'展开':'折叠')+p.name} onClick={()=>{
              const set = new Set(collapsed)
              if(set.has(p.id)) set.delete(p.id); else set.add(p.id)
              fold(set)
            }}>{collapsed.has(p.id)?<ChevronRight/>:<ChevronDown/>}</button> : <span/>}
            <button className="place-name" title={paths.get(p.id)} onClick={()=>open(p.id)}>
              {children.has(p.id)?<Folder/>:<MapPin/>}<span>{filter?paths.get(p.id):p.name}</span>{n.place===p.id&&<Check/>}
            </button>
            <button title={'在「'+p.name+'」下添加子地点'} onClick={()=>open(p.id,'child')}><Plus/></button>
          </div>)}
      </div>
    </div>
    <div className="place-detail">
      <small>当前节点　{label(n)}　·　{paths.get(n.place)||'未设置地点'}</small>
      {(creating || mode==='edit') ? <form key={mode+selected} onSubmit={e=>{e.preventDefault();save(false)}}>
        <h3>{mode==='edit'?'改名或移动地点':mode==='child'?'添加子地点':ordered.length?'新建地点':'故事从哪里开始？'}</h3>
        {mode==='edit' ? <><p>上级地点 · 子地点和剧情引用会一起更新</p>
          <select aria-label="上级地点" className="wide" value={parent} onChange={e=>setParent(e.target.value)}>
            <option value="">顶级</option>
            {ordered.filter(p=>!ancestors(p.id).includes(selected)).map(p=><option key={p.id} value={p.id}>{paths.get(p.id)}</option>)}
          </select></> : <p>{parent?'上级地点　'+paths.get(parent):'输入一个地点，或用 / 一次创建多级地点。已有层级会自动复用。'}</p>}
        <label htmlFor="place-input">{creating?'地点名称或路径':'地点名称'}</label>
        <input id="place-input" className="wide" autoFocus value={value} onChange={e=>{type(e.target.value);fail('')}} placeholder={parent?'例如：12 层 / 1202 室':'例如：滨海市 / 幸福小区 / 12 层 / 1202 室'}/>
        {error && <div className="danger" role="alert">{error}</div>}
        <div className="flex wrap">
          {creating&&<button type="button" disabled={!value.trim()} className="primary" onClick={()=>save(true)}>创建并用于当前节点</button>}
          <button type="submit" className={creating?'':'primary'} disabled={!value.trim()}>{creating?'仅创建':'保存修改'}</button>
          {active&&<button type="button" onClick={()=>open(selected)}>取消</button>}
        </div>
        {creating&&<p>仅创建会留在目录中，方便继续添加地点。用于当前节点后，就可以回到剧本写台词。</p>}
      </form> : active && <>
        <div className="place-path">{paths.get(selected)}</div>
        <div className="flex wrap">
          <button className="primary" onClick={()=>n.place===selected?go(n.id,true):bind(selected)}>{n.place===selected?'返回当前节点':'用于当前节点'}<ArrowRight/></button>
          <button onClick={()=>open(selected,'child')}><Plus/>添加子地点</button>
          <button onClick={()=>open(selected,'edit')}><Pencil/>改名 / 移动</button>
        </div>
        <h4>环境与场景备注</h4>
        <textarea rows={3} aria-label="地点备注" value={active.notes} placeholder="写下布局、光线、声音或关键道具，供各场戏共用。" onChange={e=>edit(d=>d.places.find(p=>p.id===selected).notes=e.target.value)}/>
        <h4>使用此地点的节点 · {refs.length}</h4>
        {!refs.length&&<p>尚未关联剧情，点击「用于当前节点」即可关联。</p>}
        {refs.map(v=><button key={v.id} className="option" onClick={()=>go(v.id)}>{b.chapters.find(c=>c.id===v.chapter).name}　/　{label(v)}<ArrowRight/></button>)}
        <div className="flex wrap delete-place">
          {mode==='remove'?<><span>删除「{active.name}」？</span><button className="danger" onClick={()=>{
            edit(d=>d.places=d.places.filter(p=>p.id!==selected))
            const next=active.parent||ordered.find(p=>p.id!==selected)?.id||''
            search('');open(next,next?'':'root')
          }}>确认删除</button><button onClick={()=>open(selected)}>取消</button></>:<>
            <button disabled={hasChildren||!!refs.length||!!inLogic} onClick={()=>show('remove')}><Trash2/>删除地点</button>
            {inLogic&&<small>请先解除条件或状态中的地点引用。</small>}{(hasChildren||!!refs.length)&&<small>先移走子地点并解除节点引用，再删除。</small>}
          </>}
        </div>
      </>}
    </div>
  </div>
}
