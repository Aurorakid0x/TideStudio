// IDs stay stable when a place or an ancestor is moved or renamed.
export function indexPlaces(places) {
  const byId = new Map(), children = new Map(), paths = new Map(), ordered = []
  const invalid = () => { throw Error('地点目录无效，请检查名称、上级地点和循环引用') }
  for (const p of places) {
    if (!p || typeof p.name !== 'string' || !p.name.trim() || p.name.includes('/') ||
        typeof p.notes !== 'string' || typeof p.parent !== 'string' || byId.has(p.id)) invalid()
    byId.set(p.id, p)
    if (!children.has(p.parent)) children.set(p.parent, [])
    const siblings = children.get(p.parent)
    if (siblings.some(s => s.name === p.name)) invalid()
    siblings.push(p)
  }
  function walk(parent, depth) {
    for (const p of children.get(parent) || []) {
      paths.set(p.id, (parent ? paths.get(parent) + ' / ' : '') + p.name)
      ordered.push({...p, depth})
      walk(p.id, depth + 1)
    }
  }
  walk('', 0)
  if (ordered.length !== places.length) invalid()
  function ancestors(id) {
    const list = []
    while (id && byId.has(id)) {
      list.unshift(id)
      id = byId.get(id).parent
    }
    return list
  }
  return {byId, children, paths, ordered, ancestors}
}

export function makePath(places, parent, input, uid) {
  const names = input.split('/').map(s => s.trim())
  if (names.some(s => !s)) throw Error('每一级都需要名称，请检查分隔符 /')
  const added = []
  for (const name of names) {
    const existing = places.find(p => p.parent === parent && p.name === name)
    if (existing) parent = existing.id
    else {
      const p = {id:uid(), parent, name, notes:''}
      added.push(p)
      parent = p.id
    }
  }
  return {added, id:parent}
}
