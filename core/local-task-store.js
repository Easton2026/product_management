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
    if (!fs.existsSync(filePath)) return []
    try {
      const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'))
      if (!Array.isArray(parsed) || !parsed.every(t => t && typeof t === 'object' && !Array.isArray(t))) {
        throw new Error('invalid task list')
      }
      return parsed
    } catch (cause) {
      throw Object.assign(new Error('任务文件读取失败，已暂停写入以保护原数据', { cause }), {
        exitCode: 1,
        code: 'DATA_READ_FAILED',
      })
    }
  }

  function writeAll(list) {
    ensureDir(dataDir)
    fs.writeFileSync(filePath + '.tmp', JSON.stringify(list, null, 2), 'utf8')
    fs.renameSync(filePath + '.tmp', filePath)
    return list
  }

  function list() {
    return readAll()
  }

  function hasGoal(t) {
    return Boolean(t && (t.okrId || t.okrName || t.milestoneId || t.teamMilestoneId))
  }

  function applyParentDefaults(child, parent, opts = {}) {
    if (!child || !parent || String(child.id) === String(parent.id)) return child
    const next = { ...child }
    let changed = false
    if (opts.priority === true || (!next.quadrant && parent.quadrant)) {
      if (parent.quadrant && next.quadrant !== parent.quadrant) {
        next.quadrant = parent.quadrant
        next.urgency = parent.urgency ?? (parent.quadrant === 'urgent_important' || parent.quadrant === 'urgent_not_important' ? 4 : 3)
        next.importance = parent.importance ?? (parent.quadrant === 'urgent_important' || parent.quadrant === 'important_not_urgent' ? 4 : 3)
        next.quadrantInherited = true
        changed = true
      }
    }
    if (!next.deadline && parent.deadline) {
      next.deadline = parent.deadline
      changed = true
    }
    if ((!Array.isArray(next.stakeholders) || next.stakeholders.length === 0) && Array.isArray(parent.stakeholders) && parent.stakeholders.length > 0) {
      next.stakeholders = parent.stakeholders.slice()
      changed = true
    }
    if (!hasGoal(next) && hasGoal(parent)) {
      next.okrId = String(parent.okrId || '')
      next.okrName = String(parent.okrName || '')
      next.milestoneId = String(parent.milestoneId || '')
      next.teamMilestoneId = String(parent.teamMilestoneId || '')
      changed = true
    }
    return changed ? next : child
  }

  function syncChildrenFromParent(all, parent) {
    if (!parent || !parent.id) return false
    const now = new Date().toISOString()
    let anyChanged = false
    for (let i = 0; i < all.length; i++) {
      const c = all[i]
      if (String(c.parentId || '') !== String(parent.id)) continue
      const updated = applyParentDefaults(c, parent, { priority: !c.quadrant || Boolean(c.quadrantInherited) })
      if (updated !== c) {
        all[i] = { ...updated, updatedAt: now }
        anyChanged = true
      }
    }
    return anyChanged
  }

  function add(payload = {}) {
    const rawText = String(payload.text || payload.title || '').trim()
    if (!rawText) throw Object.assign(new Error('请输入任务内容'), { status: 400 })
    const now = new Date().toISOString()
    const all = readAll()
    const parentId = payload.parentId ? String(payload.parentId).trim() : ''
    const parent = parentId ? all.find(t => String(t.id) === parentId) : null
    const explicitQuadrant = payload.quadrant ? QUADRANT_SHORT_TO_KEY[String(payload.quadrant).toLowerCase()] : ''
    const quadrant = explicitQuadrant || (parent && parent.quadrant) || 'important_not_urgent'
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
      okrId: String(payload.goal?.okrId || ''),
      okrName: String(payload.goal?.okrName || ''),
      milestoneId: String(payload.goal?.milestoneId || ''),
      teamMilestoneId: String(payload.goal?.teamMilestoneId || ''),
      description: String(payload.description || '').trim(),
      status: 'todo',
      meetingStage,
      materialsPending,
      priorityScore: 0,
      urgency: quadrant === 'urgent_important' || quadrant === 'urgent_not_important' ? 4 : 3,
      importance: quadrant === 'urgent_important' || quadrant === 'important_not_urgent' ? 4 : 3,
      quadrant,
      ...(parent && !explicitQuadrant ? { quadrantInherited: true } : {}),
      parentId,
      steps,
      deadline,
      stakeholders: splitList(payload.stakeholders),
      tags: splitList(payload.tags),
      blockedReasons: [],
      completedAt: null,
      createdAt: now,
      updatedAt: now,
    }

    const finalTask = parent ? applyParentDefaults(task, parent) : task
    all.unshift(finalTask)
    writeAll(all)
    return { ok: true, data: finalTask, tasks: all }
  }

  function stageRemote(remote) {
    const list = readAll()
    const task = { ...remote, source: 'local', pzTaskId: remote.id }
    writeAll([task, ...list])
    return task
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
    const cleanId = String(payload.id || '').trim()
    const all = readAll()
    const idx = all.findIndex(t => String(t.id) === cleanId)
    if (idx === -1) throw Object.assign(new Error('找不到指定的本地任务'), { status: 404 })
    const updated = {
      ...all[idx],
      quadrant: q,
      urgency: q === 'urgent_important' || q === 'urgent_not_important' ? 4 : 3,
      importance: q === 'urgent_important' || q === 'important_not_urgent' ? 4 : 3,
      quadrantInherited: false,
      updatedAt: new Date().toISOString(),
    }
    all[idx] = updated
    syncChildrenFromParent(all, updated)
    writeAll(all)
    return { ok: true, data: updated, tasks: all }
  }

  function adoptAssigned(payload = {}) {
    const src = payload && payload.task ? payload.task : payload
    const srcId = String((src && (src.id || src.sourceAssignedId)) || '').trim()
    if (!srcId) throw Object.assign(new Error('缺少原始指派任务 ID'), { status: 400 })
    const all = readAll()
    const existing = all.find(t => String(t.sourceAssignedId || '') === srcId)
    if (existing) {
      return { ok: true, data: existing, tasks: all, alreadyExisted: true }
    }
    const now = new Date().toISOString()
    const quadrant = QUADRANT_SHORT_TO_KEY[String(src.quadrant || '').toLowerCase()] || 'important_not_urgent'
    const rawSteps = Array.isArray(src.steps) ? src.steps : []
    const steps = rawSteps.map((s, idx) => ({
      id: 'st_' + Date.now().toString(36) + '_' + idx + '_' + crypto.randomBytes(2).toString('hex'),
      title: String((s && (s.title || s.text)) || s || '').trim(),
      done: Boolean(s && (s.done || s.completed)),
      completed: Boolean(s && (s.done || s.completed)),
      deadline: s && s.deadline ? String(s.deadline).slice(0, 10) : '',
      sortOrder: idx,
    })).filter(s => s.title)

    const task = {
      id: 'lt_asg_' + Date.now().toString(36) + '_' + crypto.randomBytes(2).toString('hex'),
      source: 'local',
      sourceAssignedId: srcId,
      leaderName: src.leaderName || src.assignerName || '',
      teamMilestoneId: src.teamMilestoneId || src.milestoneId || '',
      originalAssigned: {
        id: srcId,
        title: String(src.title || '').trim(),
        description: String(src.description || '').trim(),
        quadrant: src.quadrant || 'important_not_urgent',
        deadline: src.deadline ? String(src.deadline).slice(0, 10) : null,
        assignedAt: src.assignedAt || src.createdAt || null,
        assignedBy: src.assignedBy || src.assignerName || src.creatorName || '',
        steps: rawSteps.map((s, idx) => ({
          title: String((s && (s.title || s.text)) || s || '').trim(),
          done: Boolean(s && (s.done || s.completed)),
          estimatedHours: Number(s && s.estimatedHours) || 0,
          sortOrder: idx,
        })).filter(s => s.title),
      },
      title: String(src.title || '未命名任务').trim(),
      description: String(src.description || '').trim(),
      status: src.status === 'done' ? 'done' : 'todo',
      meetingStage: [0, 1, 2].includes(Number(src.meetingStage)) ? Number(src.meetingStage) : 0,
      materialsPending: [0, 1].includes(Number(src.materialsPending)) ? Number(src.materialsPending) : 0,
      priorityScore: Number(src.priorityScore) || 0,
      urgency: quadrant === 'urgent_important' || quadrant === 'urgent_not_important' ? 4 : 3,
      importance: quadrant === 'urgent_important' || quadrant === 'important_not_urgent' ? 4 : 3,
      quadrant,
      parentId: payload.parentId ? String(payload.parentId).trim() : '',
      steps,
      deadline: src.deadline ? String(src.deadline).slice(0, 10) : null,
      stakeholders: splitList(src.stakeholders),
      tags: splitList(src.tags),
      blockedReasons: Array.isArray(src.blockedReasons) ? src.blockedReasons.slice() : [],
      linkedVersionId: '',
      linkedVersionNo: '',
      linkedDemandIds: [],
      completedAt: src.status === 'done' ? now : null,
      createdAt: now,
      updatedAt: now,
    }
    all.unshift(task)
    writeAll(all)
    return { ok: true, data: task, tasks: all, alreadyExisted: false }
  }

  function edit(payload = {}) {
    const cleanId = String(payload.id || '').trim()
    const all = readAll()
    const idx = all.findIndex(t => String(t.id) === cleanId)
    if (idx === -1) throw Object.assign(new Error('找不到指定的本地任务'), { status: 404 })
    const t = all[idx]
    let next = { ...t }
    if (payload.title !== undefined && String(payload.title).trim()) next.title = String(payload.title).trim()
    if (payload.description !== undefined) next.description = String(payload.description)
    if (payload.deadline !== undefined) next.deadline = payload.deadline ? String(payload.deadline).slice(0, 10) : null
    if (payload.tags !== undefined) next.tags = splitList(payload.tags)
    if (payload.stakeholders !== undefined) next.stakeholders = splitList(payload.stakeholders)
    if (payload.linkedVersionId !== undefined) next.linkedVersionId = String(payload.linkedVersionId || '').trim()
    if (payload.linkedVersionNo !== undefined) next.linkedVersionNo = String(payload.linkedVersionNo || '').trim()
    if (payload.linkedDemandIds !== undefined) {
      next.linkedDemandIds = Array.isArray(payload.linkedDemandIds)
        ? Array.from(new Set(payload.linkedDemandIds.map(x => String(x || '').trim()).filter(Boolean)))
        : []
    }
    if (payload.okrId !== undefined) next.okrId = String(payload.okrId || '')
    if (payload.milestoneId !== undefined) next.milestoneId = String(payload.milestoneId || '')
    if (payload.okrId !== undefined && next.okrId !== t.okrId && payload.milestoneId === undefined) next.milestoneId = ''
    if (payload.syncTarget !== undefined) {
      next.syncTarget = payload.syncTarget === 'pz' ? 'pz' : 'local'
    }
    if (payload.okr !== undefined || payload.okrName !== undefined) {
      const v = String(payload.okr !== undefined ? payload.okr : payload.okrName || '').trim()
      next.okrName = v === 'none' ? '' : v
    }
    if (payload.teamMilestone !== undefined || payload.teamMilestoneId !== undefined) {
      const v = String(payload.teamMilestone !== undefined ? payload.teamMilestone : payload.teamMilestoneId || '').trim()
      next.teamMilestoneId = v === 'none' ? '' : v
    }
    if (payload.meetingStage !== undefined) {
      next.meetingStage = Number(payload.meetingStage) || 0
    }
    if (payload.materialsPending !== undefined) {
      next.materialsPending = Number(payload.materialsPending) ? 1 : 0
    }
    if (payload.parentId !== undefined) {
      const nextPid = String(payload.parentId || '').trim()
      next.parentId = nextPid === String(t.id) ? '' : nextPid
      if (next.parentId && next.parentId !== String(t.parentId || '')) {
        const parent = all.find(row => String(row.id) === next.parentId)
        if (parent) next = applyParentDefaults(next, parent)
      }
    }
    next.updatedAt = new Date().toISOString()
    all[idx] = next
    syncChildrenFromParent(all, next)
    writeAll(all)
    return { ok: true, data: next, tasks: all }
  }

  function setBlock(payload = {}) {
    const reasons = Array.isArray(payload.reasons)
      ? payload.reasons.map(r => String(r || '').trim()).filter(r => r && r !== 'none')
      : []
    const blockerType = payload.blockerType === 'blocker' ? 'blocker' : 'waiting'
    return mutate(payload.id, (t) => ({
      ...t,
      blockedReasons: reasons,
      blockerType: reasons.length ? blockerType : (payload.blockerType ? blockerType : (t.blockerType || 'waiting')),
    }))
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
        if (!title) throw Object.assign(new Error('请输入子任务内容'), { status: 400 })
        steps.push({
          id: 'st_' + Date.now().toString(36) + '_' + crypto.randomBytes(2).toString('hex'),
          title,
          done: false,
          completed: false,
          deadline: payload.deadline ? String(payload.deadline).slice(0, 10) : '',
          sortOrder: steps.reduce((max, s) => Math.max(max, (Number(s.sortOrder) || 0) + 1), 0),
        })
      } else {
        const idx = Number(payload.n) - 1
        if (idx < 0 || idx >= steps.length) throw Object.assign(new Error('子任务序号无效'), { status: 400 })
        if (action === 'done') { steps[idx].done = true; steps[idx].completed = true }
        else if (action === 'undo') { steps[idx].done = false; steps[idx].completed = false }
        else if (action === 'edit') {
          if (payload.title !== undefined && String(payload.title).trim()) steps[idx].title = String(payload.title).trim()
          if (payload.deadline !== undefined) steps[idx].deadline = payload.deadline ? String(payload.deadline).slice(0, 10) : ''
        }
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

  function addSubTask(payload = {}) {
    const parentId = String(payload.parentId || '').trim()
    const title = String(payload.title || payload.text || '').trim()
    if (!parentId) throw Object.assign(new Error('缺少父任务 ID'), { status: 400 })
    if (!title) throw Object.assign(new Error('请输入子任务标题'), { status: 400 })
    const all = readAll()
    const parent = all.find(t => String(t.id) === parentId)
    const explicitQuadrant = payload.quadrant ? QUADRANT_SHORT_TO_KEY[String(payload.quadrant).toLowerCase()] : ''
    const quadrant = explicitQuadrant || (parent && parent.quadrant) || 'important_not_urgent'
    const now = new Date().toISOString()
    const child = {
      id: 'lt_sub_' + Date.now().toString(36) + '_' + crypto.randomBytes(2).toString('hex'),
      source: 'local',
      parentId,
      title,
      description: String(payload.description || '').trim(),
      status: 'todo',
      meetingStage: 0,
      materialsPending: 0,
      priorityScore: 0,
      urgency: quadrant === 'urgent_important' || quadrant === 'urgent_not_important' ? 4 : 3,
      importance: quadrant === 'urgent_important' || quadrant === 'important_not_urgent' ? 4 : 3,
      quadrant,
      ...(parent && !explicitQuadrant ? { quadrantInherited: true } : {}),
      steps: [],
      deadline: payload.deadline ? String(payload.deadline).slice(0, 10) : null,
      stakeholders: splitList(payload.stakeholders),
      tags: [],
      blockedReasons: [],
      linkedVersionId: '',
      linkedVersionNo: '',
      linkedDemandIds: [],
      completedAt: null,
      createdAt: now,
      updatedAt: now,
    }
    const finalChild = parent ? applyParentDefaults(child, parent) : child
    all.unshift(finalChild)
    writeAll(all)
    return { ok: true, data: finalChild, tasks: all }
  }

  function convertFromPz(pzTask = {}, options = {}) {
    const title = String(pzTask.title || '').trim()
    if (!title) throw Object.assign(new Error('缺少任务标题'), { status: 400 })
    const all = readAll()
    const pzId = String(pzTask.id || '').trim()
    if (pzId) {
      const existing = all.find(
        t => t && (String(t.convertedFromPzId || '') === pzId || String(t.pzTaskId || '') === pzId)
      )
      if (existing) {
        return {
          ok: true,
          data: existing,
          alreadyExisted: !existing.migrationPending,
          migrationPending: Boolean(existing.migrationPending),
          tasks: all,
        }
      }
    }
    const now = new Date().toISOString()
    const quadrant = QUADRANT_SHORT_TO_KEY[String(pzTask.quadrant || '').toLowerCase()] || 'important_not_urgent'
    const item = {
      id: 'lt_' + Date.now().toString(36) + '_' + crypto.randomBytes(3).toString('hex'),
      source: 'local',
      convertedFromPzId: pzId,
      ...(options && options.migrationPending ? { migrationPending: true } : {}),
      title,
      description: String(pzTask.description || '').trim(),
      status: pzTask.status === 'done' ? 'done' : 'todo',
      meetingStage: Number(pzTask.meetingStage) || 0,
      materialsPending: Number(pzTask.materialsPending) || 0,
      priorityScore: Number(pzTask.priorityScore) || 0,
      urgency: Number(pzTask.urgency) || 3,
      importance: Number(pzTask.importance) || 3,
      quadrant,
      steps: Array.isArray(pzTask.steps) ? pzTask.steps : [],
      deadline: pzTask.deadline ? String(pzTask.deadline).slice(0, 10) : null,
      stakeholders: Array.isArray(pzTask.stakeholders) ? pzTask.stakeholders : [],
      tags: Array.isArray(pzTask.tags) ? pzTask.tags : [],
      blockedReasons: Array.isArray(pzTask.blockedReasons) ? pzTask.blockedReasons : [],
      blockerType: pzTask.blockerType === 'blocker' ? 'blocker' : 'waiting',
      okrName: String(pzTask.okrName || '').trim(),
      completedAt: pzTask.status === 'done' ? (pzTask.completedAt || now) : null,
      createdAt: pzTask.createdAt || now,
      updatedAt: now,
    }
    all.unshift(item)
    writeAll(all)
    return { ok: true, data: item, tasks: all }
  }

  return {
    filePath,
    list,
    add,
    stageRemote,
    patch: (id, patch) => mutate(id, task => ({ ...task, ...patch })),
    addSubTask,
    adoptAssigned,
    convertFromPz,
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

  function readMap({ strict = false } = {}) {
    if (!fs.existsSync(filePath)) return {}
    try {
      const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'))
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        if (strict) {
          throw Object.assign(new Error(`任务进展文件格式损坏：${filePath}`), {
            exitCode: 1,
            code: 'DATA_READ_FAILED',
          })
        }
        return {}
      }
      if (strict) {
        for (const [k, v] of Object.entries(parsed)) {
          if (!Array.isArray(v) || !v.every(item => item && typeof item === 'object' && !Array.isArray(item))) {
            throw Object.assign(new Error(`任务进展文件条目格式损坏（key=${k}）：${filePath}`), {
              exitCode: 1,
              code: 'DATA_READ_FAILED',
            })
          }
        }
      }
      return parsed
    } catch (err) {
      if (strict) {
        if (err && err.code === 'DATA_READ_FAILED') throw err
        throw Object.assign(new Error(`读取任务进展失败：${err.message}`), {
          exitCode: 1,
          code: 'DATA_READ_FAILED',
        })
      }
      return {}
    }
  }

  function writeMap(map) {
    ensureDir(dataDir)
    fs.writeFileSync(filePath, JSON.stringify(map, null, 2), 'utf8')
    return map
  }

  function listAll(options = {}) {
    return readMap(options)
  }

  function loadSyncedProgressIds(taskId) {
    try {
      const localTasksFile = path.join(dataDir, 'local-tasks.json')
      if (!fs.existsSync(localTasksFile)) return null
      const tasks = JSON.parse(fs.readFileSync(localTasksFile, 'utf8'))
      if (!Array.isArray(tasks)) return null
      const task = tasks.find(t => t && String(t.id) === String(taskId))
      if (!task) return null
      // Protect unsynced progress entries for BOTH bound and unbound local tasks so first push never loses steps.
      return new Set((Array.isArray(task.pzSyncedProgressIds) ? task.pzSyncedProgressIds : []).map(String))
    } catch {
      return null
    }
  }

  function add(payload = {}) {
    const taskId = String(payload.taskId || '').trim()
    const text = String(payload.text || '').trim()
    if (!taskId) throw Object.assign(new Error('缺少任务 ID'), { status: 400 })
    if (!text) throw Object.assign(new Error('请输入进度内容'), { status: 400 })
    const map = readMap({ strict: true })
    const list = Array.isArray(map[taskId]) ? map[taskId] : []
    const entry = {
      id: 'pg_' + Date.now().toString(36) + '_' + crypto.randomBytes(2).toString('hex'),
      text,
      createdAt: new Date().toISOString(),
    }
    const combined = [entry, ...list]
    const syncedSet = loadSyncedProgressIds(taskId)
    if (syncedSet) {
      // Never drop unsynced entries when trimming history to 50.
      const unsynced = combined.filter(e => e && !syncedSet.has(String(e.id || '')))
      const synced = combined.filter(e => e && syncedSet.has(String(e.id || '')))
      const keepSyncedCount = Math.max(0, 50 - unsynced.length)
      const keptSyncedIds = new Set(synced.slice(0, keepSyncedCount).map(e => String(e.id || '')))
      map[taskId] = combined.filter(e => e && (!syncedSet.has(String(e.id || '')) || keptSyncedIds.has(String(e.id || ''))))
    } else {
      map[taskId] = combined.slice(0, 50)
    }
    writeMap(map)
    return { ok: true, entry, progressMap: map }
  }

  function remove(payload = {}) {
    const taskId = String(payload.taskId || '').trim()
    const entryId = String(payload.entryId || '').trim()
    if (!taskId || !entryId) throw Object.assign(new Error('缺少任务 ID 或进度 ID'), { status: 400 })
    const map = readMap({ strict: true })
    const list = Array.isArray(map[taskId]) ? map[taskId] : []
    map[taskId] = list.filter(e => String(e.id) !== entryId)
    if (!map[taskId].length) delete map[taskId]
    writeMap(map)
    return { ok: true, progressMap: map }
  }

  function migrateTaskId(fromId, toId) {
    const src = String(fromId || '').trim()
    const dst = String(toId || '').trim()
    const map = readMap({ strict: true })
    if (!src || !dst || src === dst) return map
    if (!Array.isArray(map[src]) || !map[src].length) return map
    const existing = Array.isArray(map[dst]) ? map[dst] : []
    map[dst] = [...map[src], ...existing]
    delete map[src]
    writeMap(map)
    return map
  }

  return {
    filePath,
    listAll,
    add,
    remove,
    migrateTaskId,
  }
}

function createTaskAttachmentStore(dataDir) {
  const rootDir = path.join(dataDir, 'task-attachments')
  const filesDir = path.join(rootDir, 'files')
  const indexFile = path.join(rootDir, 'index.json')

  function readMap({ strict = false } = {}) {
    if (!fs.existsSync(indexFile)) return {}
    try {
      const parsed = JSON.parse(fs.readFileSync(indexFile, 'utf8'))
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        if (strict) {
          throw Object.assign(new Error(`任务附件索引格式损坏：${indexFile}`), {
            exitCode: 1,
            code: 'DATA_READ_FAILED',
          })
        }
        return {}
      }
      if (strict) {
        for (const [k, v] of Object.entries(parsed)) {
          if (!Array.isArray(v) || !v.every(item => item && typeof item === 'object' && !Array.isArray(item))) {
            throw Object.assign(new Error(`任务附件索引条目格式损坏（key=${k}）：${indexFile}`), {
              exitCode: 1,
              code: 'DATA_READ_FAILED',
            })
          }
        }
      }
      return parsed
    } catch (err) {
      if (strict) {
        if (err && err.code === 'DATA_READ_FAILED') throw err
        throw Object.assign(new Error(`读取任务附件索引失败：${err.message}`), {
          exitCode: 1,
          code: 'DATA_READ_FAILED',
        })
      }
      return {}
    }
  }

  function writeMap(map) {
    ensureDir(filesDir)
    fs.writeFileSync(indexFile, JSON.stringify(map, null, 2), 'utf8')
    return map
  }

  function listAll(options = {}) {
    return readMap(options)
  }

  function inferMimeFromExt(ext, fallbackMime) {
    const e = String(ext || '').toLowerCase()
    const map = {
      '.html': 'text/html; charset=utf-8',
      '.htm': 'text/html; charset=utf-8',
      '.pdf': 'application/pdf',
      '.png': 'image/png',
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.gif': 'image/gif',
      '.webp': 'image/webp',
      '.svg': 'image/svg+xml',
      '.md': 'text/markdown; charset=utf-8',
      '.txt': 'text/plain; charset=utf-8',
      '.json': 'application/json; charset=utf-8',
      '.csv': 'text/csv; charset=utf-8',
      '.doc': 'application/msword',
      '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      '.xls': 'application/vnd.ms-excel',
      '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
      '.ppt': 'application/vnd.ms-powerpoint',
      '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
      '.zip': 'application/zip',
    }
    return map[e] || fallbackMime || 'application/octet-stream'
  }

  function add(payload = {}) {
    const taskId = String(payload.taskId || '').trim()
    const name = String(payload.name || '').trim()
    const dataBase64 = String(payload.dataBase64 || '').trim()
    if (!taskId) throw Object.assign(new Error('缺少任务 ID'), { status: 400 })
    if (!name) throw Object.assign(new Error('缺少文件名'), { status: 400 })
    if (!dataBase64) throw Object.assign(new Error('文件内容为空'), { status: 400 })

    const cleanB64 = dataBase64.replace(/^data:[^;]+;base64,/, '')
    const buf = Buffer.from(cleanB64, 'base64')
    if (!buf.length) throw Object.assign(new Error('文件解码失败'), { status: 400 })
    if (buf.length > 15 * 1024 * 1024) {
      throw Object.assign(new Error('单个文件不能超过 15 MB'), { status: 400 })
    }

    ensureDir(filesDir)
    const id = 'ta_' + Date.now().toString(36) + '_' + crypto.randomBytes(3).toString('hex')
    const ext = path.extname(name).replace(/[^a-zA-Z0-9.]/g, '').slice(0, 12).toLowerCase()
    const storedName = id + ext
    fs.writeFileSync(path.join(filesDir, storedName), buf)

    const mime = inferMimeFromExt(ext, String(payload.mime || '').trim())
    const entry = {
      id,
      name,
      ext,
      mime,
      size: buf.length,
      storedName,
      createdAt: new Date().toISOString(),
    }

    const map = readMap()
    const list = Array.isArray(map[taskId]) ? map[taskId] : []
    map[taskId] = [entry, ...list]
    writeMap(map)
    return { ok: true, entry, attachmentsMap: map }
  }

  function remove(payload = {}) {
    const taskId = String(payload.taskId || '').trim()
    const attachmentId = String(payload.attachmentId || '').trim()
    if (!taskId || !attachmentId) throw Object.assign(new Error('缺少任务 ID 或附件 ID'), { status: 400 })
    const map = readMap()
    const list = Array.isArray(map[taskId]) ? map[taskId] : []
    const target = list.find(a => String(a.id) === attachmentId)
    if (target && target.storedName) {
      const fp = path.join(filesDir, path.basename(target.storedName))
      try { if (fs.existsSync(fp)) fs.unlinkSync(fp) } catch {}
    }
    map[taskId] = list.filter(a => String(a.id) !== attachmentId)
    if (!map[taskId].length) delete map[taskId]
    writeMap(map)
    return { ok: true, attachmentsMap: map }
  }

  function getFile(attachmentId) {
    const id = String(attachmentId || '').trim()
    if (!id) throw Object.assign(new Error('缺少附件 ID'), { status: 400 })
    const map = readMap()
    for (const key of Object.keys(map)) {
      const list = Array.isArray(map[key]) ? map[key] : []
      const found = list.find(a => String(a.id) === id)
      if (found) {
        const fp = path.join(filesDir, path.basename(found.storedName || ''))
        if (!fs.existsSync(fp)) throw Object.assign(new Error('附件文件不存在'), { status: 404 })
        return { meta: found, buffer: fs.readFileSync(fp) }
      }
    }
    throw Object.assign(new Error('未找到对应附件'), { status: 404 })
  }

  function migrateTaskId(fromId, toId) {
    const src = String(fromId || '').trim()
    const dst = String(toId || '').trim()
    const map = readMap({ strict: true })
    if (!src || !dst || src === dst) return map
    if (!Array.isArray(map[src]) || !map[src].length) return map
    const existing = Array.isArray(map[dst]) ? map[dst] : []
    map[dst] = [...map[src], ...existing]
    delete map[src]
    writeMap(map)
    return map
  }

  return {
    rootDir,
    listAll,
    add,
    remove,
    getFile,
    migrateTaskId,
  }
}

function createTaskLinksStore(dataDir) {
  const filePath = path.join(dataDir, 'task-links.json')

  function readMap({ strict = false } = {}) {
    if (!fs.existsSync(filePath)) return {}
    try {
      const parsed = JSON.parse(fs.readFileSync(filePath, 'utf8'))
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        if (strict) {
          throw Object.assign(new Error(`任务关联文件格式损坏：${filePath}`), {
            exitCode: 1,
            code: 'DATA_READ_FAILED',
          })
        }
        return {}
      }
      if (strict) {
        for (const [k, v] of Object.entries(parsed)) {
          if (!v || typeof v !== 'object' || Array.isArray(v)) {
            throw Object.assign(new Error(`任务关联条目格式损坏（key=${k}）：${filePath}`), {
              exitCode: 1,
              code: 'DATA_READ_FAILED',
            })
          }
          const arrayKeys = ['linkedVersions', 'linkedDemandIds', 'linkedMilestones', 'blockerReasons']
          for (const ak of arrayKeys) {
            if (v[ak] !== undefined) {
              if (!Array.isArray(v[ak])) {
                throw Object.assign(new Error(`任务关联字段 ${ak} 格式损坏（key=${k}）：${filePath}`), {
                  exitCode: 1,
                  code: 'DATA_READ_FAILED',
                })
              }
              const badElem = ak === 'linkedVersions'
                ? v[ak].some(el => !el || (typeof el !== 'string' && (typeof el !== 'object' || Array.isArray(el))))
                : v[ak].some(el => typeof el !== 'string')
              if (badElem) {
                throw Object.assign(new Error(`任务关联字段 ${ak} 含无效元素（key=${k}）：${filePath}`), {
                  exitCode: 1,
                  code: 'DATA_READ_FAILED',
                })
              }
            }
          }
        }
      }
      return parsed
    } catch (err) {
      if (strict) {
        if (err && err.code === 'DATA_READ_FAILED') throw err
        throw Object.assign(new Error(`读取任务关联失败：${err.message}`), {
          exitCode: 1,
          code: 'DATA_READ_FAILED',
        })
      }
      return {}
    }
  }

  function writeMap(map) {
    ensureDir(dataDir)
    fs.writeFileSync(filePath, JSON.stringify(map, null, 2), 'utf8')
    return map
  }

  function listAll(options = {}) {
    return readMap(options)
  }

  function normalizeVersions(list, fallbackId, fallbackNo) {
    const out = []
    const seen = new Set()
    const pushOne = (id, versionNo) => {
      const cid = String(id || '').trim()
      const cno = String(versionNo || '').trim()
      const key = cid || cno
      if (!key || seen.has(key)) return
      seen.add(key)
      out.push({ id: cid, versionNo: cno || cid })
    }
    if (Array.isArray(list)) {
      list.forEach((v) => {
        if (!v) return
        if (typeof v === 'string') pushOne(v, v)
        else pushOne(v.id, v.versionNo || v.version_no)
      })
    } else if (fallbackId || fallbackNo) {
      pushOne(fallbackId, fallbackNo)
    }
    return out
  }

  function setLinks(payload = {}) {
    const taskId = String(payload.taskId || '').trim()
    if (!taskId) throw Object.assign(new Error('缺少任务 ID'), { status: 400 })
    const map = readMap()
    const prev = map[taskId] || {}
    const linkedVersions = payload.linkedVersions !== undefined
      ? normalizeVersions(payload.linkedVersions)
      : (payload.linkedVersionId !== undefined || payload.linkedVersionNo !== undefined
          ? normalizeVersions(null, payload.linkedVersionId, payload.linkedVersionNo)
          : normalizeVersions(prev.linkedVersions, prev.linkedVersionId, prev.linkedVersionNo))
    const firstVer = linkedVersions[0] || { id: '', versionNo: '' }
    const next = {
      linkedVersions,
      linkedVersionId: firstVer.id,
      linkedVersionNo: firstVer.versionNo,
      linkedDemandIds: payload.linkedDemandIds !== undefined
        ? (Array.isArray(payload.linkedDemandIds) ? Array.from(new Set(payload.linkedDemandIds.map(x => String(x || '').trim()).filter(Boolean))) : [])
        : (Array.isArray(prev.linkedDemandIds) ? prev.linkedDemandIds : []),
      linkedMilestones: payload.linkedMilestones !== undefined
        ? (Array.isArray(payload.linkedMilestones) ? Array.from(new Set(payload.linkedMilestones.map(x => String(x || '').trim()).filter(Boolean))) : [])
        : (Array.isArray(prev.linkedMilestones) ? prev.linkedMilestones : []),
      blockerReasons: Array.isArray(prev.blockerReasons) ? prev.blockerReasons : [],
      blockerType: prev.blockerType === 'blocker' ? 'blocker' : 'waiting',
      updatedAt: new Date().toISOString(),
    }
    if (!next.linkedVersions.length && !next.linkedDemandIds.length && !next.linkedMilestones.length && !next.blockerReasons.length) {
      delete map[taskId]
    } else {
      map[taskId] = next
    }
    writeMap(map)
    return { ok: true, links: next, linksMap: map }
  }

  function setBlocker(payload = {}) {
    const taskId = String(payload.taskId || payload.id || '').trim()
    if (!taskId) throw Object.assign(new Error('缺少任务 ID'), { status: 400 })
    const map = readMap()
    const prev = map[taskId] || {}
    const reasons = Array.isArray(payload.reasons)
      ? payload.reasons.map(r => String(r || '').trim()).filter(r => r && r !== 'none')
      : []
    const blockerType = payload.blockerType === 'blocker' ? 'blocker' : 'waiting'
    const linkedVersions = normalizeVersions(prev.linkedVersions, prev.linkedVersionId, prev.linkedVersionNo)
    const firstVer = linkedVersions[0] || { id: '', versionNo: '' }
    const linkedDemandIds = Array.isArray(prev.linkedDemandIds) ? prev.linkedDemandIds : []
    const linkedMilestones = Array.isArray(prev.linkedMilestones) ? prev.linkedMilestones : []
    const next = {
      linkedVersions,
      linkedVersionId: firstVer.id,
      linkedVersionNo: firstVer.versionNo,
      linkedDemandIds,
      linkedMilestones,
      blockerReasons: reasons,
      blockerType: reasons.length ? blockerType : 'waiting',
      updatedAt: new Date().toISOString(),
    }
    if (!next.linkedVersions.length && !next.linkedDemandIds.length && !next.linkedMilestones.length && !next.blockerReasons.length) {
      delete map[taskId]
    } else {
      map[taskId] = next
    }
    writeMap(map)
    return { ok: true, id: taskId, blockedReasons: reasons, blockerType: next.blockerType }
  }

  function migrateTaskId(fromId, toId) {
    const src = String(fromId || '').trim()
    const dst = String(toId || '').trim()
    const map = readMap({ strict: true })
    if (!src || !dst || src === dst) return map
    if (!map[src]) return map
    map[dst] = map[src]
    delete map[src]
    writeMap(map)
    return map
  }

  return { filePath, listAll, setLinks, setBlocker, migrateTaskId }
}

module.exports = {
  QUADRANT_SHORT_TO_KEY,
  createLocalTaskStore,
  createTaskProgressStore,
  createTaskAttachmentStore,
  createTaskLinksStore,
}
