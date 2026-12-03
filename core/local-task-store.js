const fs = require('node:fs')
const path = require('node:path')
const crypto = require('node:crypto')

const QUADRANT_SHORT_TO_KEY = {
  q1: 'urgent_important',
  q2: 'important_not_urgent',
  q3: 'urgent_not_important',
  q4: 'not_urgent_not_important',
  urgent_important: 'urgent_important',
  important_not_urgent: 'important_not_urgent',
  urgent_not_important: 'urgent_not_important',
  not_urgent_not_important: 'not_urgent_not_important',
}

function ensureDir(dirPath) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true })
  }
}

function splitList(raw) {
  if (Array.isArray(raw)) return raw.map(s => String(s || '').trim()).filter(Boolean)
  if (typeof raw === 'string') return raw.split(/[,，、;；]+/).map(s => s.trim()).filter(Boolean)
  return []
}

function inferDeadlineFromText(text) {
  const s = String(text || '')
  const iso = s.match(/(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/)
  if (iso) {
    return `${iso[1]}-${String(iso[2]).padStart(2, '0')}-${String(iso[3]).padStart(2, '0')}`
  }
  const now = new Date()
  const fmt = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  if (/今天|今日/.test(s)) return fmt(now)
  if (/明天|明日/.test(s)) {
    const d = new Date(now.getTime() + 86400_000)
    return fmt(d)
  }
  if (/后天/.test(s)) {
    const d = new Date(now.getTime() + 2 * 86400_000)
    return fmt(d)
  }
  return null
}

function createLocalTaskStore(dataDir) {
  const filePath = path.join(dataDir, 'local-tasks.json')

  function readAll() {
    ensureDir(dataDir)
    if (!fs.existsSync(filePath)) return []
    try {
      const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'))
      return Array.isArray(parsed) ? parsed : []
    } catch {
      return []
    }
  }

  function writeAll(list) {
    ensureDir(dataDir)
    fs.writeFileSync(filePath, JSON.stringify(list, null, 2), 'utf8')
    return list
  }

  function list() {
    return readAll()
  }

  function add(payload = {}) {
    const rawText = String(payload.text || payload.title || '').trim()
    if (!rawText) throw Object.assign(new Error('请输入任务内容'), { status: 400 })
    const now = new Date().toISOString()
    const quadrant = QUADRANT_SHORT_TO_KEY[String(payload.quadrant || '').toLowerCase()] || 'important_not_urgent'
    const deadline = payload.deadline ? String(payload.deadline).slice(0, 10) : inferDeadlineFromText(rawText)

    const steps = Array.isArray(payload.steps)
      ? payload.steps.map((s, idx) => {
          const stTitle = typeof s === 'string' ? s.trim() : String((s && (s.title || s.text)) || '').trim()
          if (!stTitle) return null
          return {
            id: 'st_' + Date.now().toString(36) + '_' + idx + '_' + crypto.randomBytes(2).toString('hex'),
            title: stTitle,
            done: false,
            completed: false,
            sortOrder: idx,
          }
        }).filter(Boolean).slice(0, 6)
      : []

    const meetingStage = [0, 1, 2].includes(Number(payload.meetingStage)) ? Number(payload.meetingStage) : 0
    const materialsPending = [0, 1].includes(Number(payload.materialsPending)) ? Number(payload.materialsPending) : 0

    const task = {
      id: 'lt_' + Date.now().toString(36) + '_' + crypto.randomBytes(3).toString('hex'),
      source: 'local',
      title: String(payload.title || rawText).trim(),
      description: String(payload.description || '').trim(),
      status: 'todo',
      meetingStage,
      materialsPending,
      priorityScore: 0,
      urgency: quadrant === 'urgent_important' || quadrant === 'urgent_not_important' ? 4 : 3,
      importance: quadrant === 'urgent_important' || quadrant === 'important_not_urgent' ? 4 : 3,
      quadrant,
      steps,
      deadline,
      stakeholders: splitList(payload.stakeholders),
      tags: splitList(payload.tags),
      blockedReasons: [],
      completedAt: null,
      createdAt: now,
      updatedAt: now,
    }

    const all = readAll()
    all.unshift(task)
    writeAll(all)
    return { ok: true, data: task, tasks: all }
  }

  function mutate(id, fn) {
    const cleanId = String(id || '').trim()
    const all = readAll()
    const idx = all.findIndex(t => String(t.id) === cleanId)
    if (idx === -1) throw Object.assign(new Error('找不到指定的本地任务'), { status: 404 })
    const updated = fn({ ...all[idx] })
    updated.updatedAt = new Date().toISOString()
    all[idx] = updated
    writeAll(all)
    return { ok: true, data: updated, tasks: all }
  }

  function toggle(payload = {}) {
    const nextDone = Boolean(payload.done)
    return mutate(payload.id, (t) => ({
      ...t,
      status: nextDone ? 'done' : 'todo',
      completedAt: nextDone ? new Date().toISOString() : null,
    }))
  }

  function move(payload = {}) {
    const q = QUADRANT_SHORT_TO_KEY[String(payload.quadrant || '').toLowerCase()]
    if (!q) throw Object.assign(new Error('无效的象限值'), { status: 400 })
    return mutate(payload.id, (t) => ({ ...t, quadrant: q }))
  }

  function edit(payload = {}) {
    return mutate(payload.id, (t) => {
      const next = { ...t }
      if (payload.title !== undefined && String(payload.title).trim()) next.title = String(payload.title).trim()
      if (payload.description !== undefined) next.description = String(payload.description)
      if (payload.deadline !== undefined) next.deadline = payload.deadline ? String(payload.deadline).slice(0, 10) : null
      if (payload.tags !== undefined) next.tags = splitList(payload.tags)
      if (payload.stakeholders !== undefined) next.stakeholders = splitList(payload.stakeholders)
      return next
    })
  }

  function setBlock(payload = {}) {
    const reasons = Array.isArray(payload.reasons)
      ? payload.reasons.filter(r => r && r !== 'none')
      : []
    return mutate(payload.id, (t) => ({ ...t, blockedReasons: reasons }))
  }

  function setMeeting(payload = {}) {
    const stageMap = { none: 0, pending: 1, scheduled: 2 }
    const stage = stageMap[String(payload.stage || 'none').toLowerCase()] ?? 0
    return mutate(payload.id, (t) => ({ ...t, meetingStage: stage }))
  }

  function setMaterials(payload = {}) {
    const pending = String(payload.state || '').toLowerCase() === 'pending' ? 1 : 0
    return mutate(payload.id, (t) => ({ ...t, materialsPending: pending }))
  }

  function stepAction(payload = {}) {
    const action = String(payload.action || '').trim()
    return mutate(payload.id, (t) => {
      const steps = Array.isArray(t.steps) ? t.steps.map(s => ({ ...s })) : []
      if (action === 'add') {
        const title = String(payload.title || '').trim()
        if (!title) throw Object.assign(new Error('请输入步骤内容'), { status: 400 })
        steps.push({
          id: 'st_' + Date.now().toString(36) + '_' + crypto.randomBytes(2).toString('hex'),
          title,
          done: false,
          completed: false,
          sortOrder: steps.length,
        })
      } else {
        const idx = Number(payload.n) - 1
        if (idx < 0 || idx >= steps.length) throw Object.assign(new Error('步骤序号无效'), { status: 400 })
        if (action === 'done') { steps[idx].done = true; steps[idx].completed = true }
        else if (action === 'undo') { steps[idx].done = false; steps[idx].completed = false }
        else if (action === 'rm') { steps.splice(idx, 1) }
      }
      return { ...t, steps }
    })
  }

  function remove(payload = {}) {
    const cleanId = String(payload.id || '').trim()
    const all = readAll()
    const next = all.filter(t => String(t.id) !== cleanId)
    writeAll(next)
    return { ok: true, tasks: next }
  }

  return {
    filePath,
    list,
    add,
    toggle,
    move,
    edit,
    setBlock,
    setMeeting,
    setMaterials,
    stepAction,
    remove,
  }
}

function createTaskProgressStore(dataDir) {
  const filePath = path.join(dataDir, 'task-progress.json')

  function readMap() {
    ensureDir(dataDir)
    if (!fs.existsSync(filePath)) return {}
    try {
      const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'))
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : {}
    } catch {
      return {}
    }
  }

  function writeMap(map) {
    ensureDir(dataDir)
    fs.writeFileSync(filePath, JSON.stringify(map, null, 2), 'utf8')
    return map
  }

  function listAll() {
    return readMap()
  }

  function add(payload = {}) {
    const taskId = String(payload.taskId || '').trim()
    const text = String(payload.text || '').trim()
    if (!taskId) throw Object.assign(new Error('缺少任务 ID'), { status: 400 })
    if (!text) throw Object.assign(new Error('请输入进度内容'), { status: 400 })
    const map = readMap()
    const list = Array.isArray(map[taskId]) ? map[taskId] : []
    const entry = {
      id: 'pg_' + Date.now().toString(36) + '_' + crypto.randomBytes(2).toString('hex'),
      text,
      createdAt: new Date().toISOString(),
    }
    map[taskId] = [entry, ...list].slice(0, 50)
    writeMap(map)
    return { ok: true, entry, progressMap: map }
  }

  function remove(payload = {}) {
    const taskId = String(payload.taskId || '').trim()
    const entryId = String(payload.entryId || '').trim()
    if (!taskId || !entryId) throw Object.assign(new Error('缺少任务 ID 或进度 ID'), { status: 400 })
    const map = readMap()
    const list = Array.isArray(map[taskId]) ? map[taskId] : []
    map[taskId] = list.filter(e => String(e.id) !== entryId)
    if (!map[taskId].length) delete map[taskId]
    writeMap(map)
    return { ok: true, progressMap: map }
  }

  return {
    filePath,
    listAll,
    add,
    remove,
  }
}

module.exports = {
  createLocalTaskStore,
  createTaskProgressStore,
}
