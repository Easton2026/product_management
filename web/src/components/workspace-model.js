(function (root) {
  const dates = (unit, value) => {
    const d = new Date(value)
    const start = new Date(d.getFullYear(), d.getMonth(), d.getDate())
    if (unit === 'week') start.setDate(start.getDate() - (start.getDay() + 6) % 7)
    else start.setMonth(unit === 'quarter' ? Math.floor(start.getMonth() / 3) * 3 : start.getMonth(), 1)
    const end = new Date(start)
    if (unit === 'week') end.setDate(end.getDate() + 7)
    else end.setMonth(end.getMonth() + (unit === 'quarter' ? 3 : 1))
    return [start, end]
  }
  function linked(row, id) {
    return Boolean(id && (row.id === id || row.remoteId === id))
  }
  function goalFor(task, meta) {
    const ms = meta.milestones.find(m => linked(m, task.milestoneId))
    const key = ms?.goalId || task.okrId
    if (key) return meta.okrs.find(o => linked(o, key))
    const matches = meta.okrs.filter(o => o.name && o.name === task.okrName)
    return matches.length === 1 ? matches[0] : undefined
  }
  function distribution(tasks, meta, start, end) {
    const completed = tasks.filter(t => {
      if (t.status !== 'done' || !t.completedAt) return false
      const at = new Date(/^\d{4}-\d{2}-\d{2}$/.test(t.completedAt) ? t.completedAt + 'T00:00:00' : t.completedAt)
      return at >= start && at < end
    })
    const buckets = new Map(meta.okrs.map(o => [o.id, []]))
    const missing = []
    for (const task of completed) (buckets.get(goalFor(task, meta)?.id) || missing).push(task)
    return { completed, missing, rows: meta.okrs.map(goal => {
      const list = buckets.get(goal.id)
      return { goal, list, weight: Number(goal.weight) || 0, actual: completed.length ? list.length * 100 / completed.length : 0 }
    }) }
  }
  function productKey(system, title) {
    const name = String(title || '').trim()
    return name ? JSON.stringify([String(system || '').trim(), name]) : ''
  }
  const itemKey = it => productKey(it.demand_fields?.system || it.tags, it.special || it.demand_fields?.milestone)
  function related(row, isGoal, data, items) {
    const milestones = isGoal ? data.milestones.filter(m => linked(row, m.goalId)) : [row]
    const tasks = data.tasks.filter(t => isGoal ? goalFor(t, data)?.id === row.id : linked(row, t.milestoneId))
    const keys = new Set(milestones.flatMap(m => [
      ...(Array.isArray(m.productKeys) ? m.productKeys : []),
      m.productKey
    ]).filter(Boolean))
    const ids = new Set([
      ...milestones.flatMap(m => Array.isArray(m.linkedDemandIds) ? m.linkedDemandIds : []),
      ...tasks.flatMap(t => [...(data.links[t.id]?.linkedDemandIds || []), ...(t.linkedDemandIds || [])])
    ].map(String))
    const demands = items.filter(it => ids.has(String(it.id)) || keys.has(itemKey(it)))
    const versions = new Set(tasks.flatMap(t => (data.links[t.id]?.linkedVersions || []).map(v => v.versionNo)))
    demands.forEach(it => {
      const f = it.demand_fields || {}
      versions.add(f.iteration_version || f.version_no || f.planned_version || f.version)
    })
    return { milestones, tasks, demands, versions: [...versions].filter(Boolean) }
  }
  const model = { dates, linked, goalFor, distribution, productKey, itemKey, related }
  if (typeof module !== 'undefined') module.exports = model
  else root.KorinModel = model
})(globalThis)
