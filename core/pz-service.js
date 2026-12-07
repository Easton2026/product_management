const fs = require('node:fs')
const os = require('node:os')
const path = require('node:path')
const { execFile } = require('node:child_process')

function resolvePzBinary() {
  const candidates = [
    process.env.PZ_BIN,
    path.join(os.homedir(), '.local', 'node', 'bin', 'pz'),
    '/opt/homebrew/bin/pz',
    '/usr/local/bin/pz',
  ].filter(Boolean)
  for (const p of candidates) {
    try {
      if (fs.existsSync(p)) return p
    } catch { /* ignore */ }
  }
  return 'pz'
}

function buildExecEnv(pzBin) {
  const extraDirs = [
    path.dirname(pzBin),
    path.join(os.homedir(), '.local', 'node', 'bin'),
    '/opt/homebrew/bin',
    '/usr/local/bin',
    '/usr/bin',
    '/bin',
  ].filter(Boolean)
  const existing = String(process.env.PATH || '').split(':').filter(Boolean)
  const merged = Array.from(new Set([...extraDirs, ...existing])).join(':')
  return { ...process.env, PATH: merged }
}

function runPz(args, timeoutMs = 30_000) {
  const pzBin = resolvePzBinary()
  const finalArgs = [...args, '--json']
  return new Promise((resolve, reject) => {
    execFile(pzBin, finalArgs, { timeout: timeoutMs, env: buildExecEnv(pzBin), maxBuffer: 8 * 1024 * 1024 }, (err, stdout, stderr) => {
      const out = String(stdout || '').trim()
      const errText = String(stderr || '').trim()
      // pz prints JSON even on error exit codes
      const jsonLine = out.split('\n').reverse().find(l => l.trim().startsWith('{')) || out
      if (jsonLine) {
        try {
          const parsed = JSON.parse(jsonLine)
          if (parsed && parsed.ok === true) {
            return resolve(parsed)
          }
          if (parsed && parsed.ok === false) {
            const msg = (parsed.error && parsed.error.message) || errText || 'planZeal 操作失败'
            return reject(Object.assign(new Error(msg), { status: 400, code: parsed.error && parsed.error.code, details: parsed.error }))
          }
        } catch {
          // fall through
        }
      }
      if (err) {
        return reject(Object.assign(new Error(errText || err.message || '调用 pz 失败'), { status: 500 }))
      }
      resolve({ ok: true, data: out })
    })
  })
}

function createPzService() {
  return {
    async whoami() {
      return runPz(['auth', 'whoami'], 15_000)
    },

    async listTasks(options = {}) {
      const status = ['todo', 'done', 'all'].includes(options.status) ? options.status : 'all'
      const args = ['task', 'list', '--status', status, '--limit', String(options.limit || 200)]
      if (options.sort) args.push('--sort', String(options.sort))
      return runPz(args, 20_000)
    },

    async listAssigned() {
      return runPz(['team', 'assigned'], 20_000)
    },

    async addTask(payload = {}) {
      const text = String(payload.text || '').trim()
      if (!text) throw Object.assign(new Error('请输入任务内容'), { status: 400 })
      const args = ['task', 'add', text]
      if (payload.meeting === 'pending' || payload.meeting === 'scheduled') {
        args.push('--meeting', payload.meeting)
      }
      if (payload.materials === 'pending') {
        args.push('--materials', 'pending')
      }
      return runPz(args, 45_000)
    },

    async toggleDone(payload = {}) {
      const id = String(payload.id || '').trim()
      if (!id) throw Object.assign(new Error('缺少任务 ID'), { status: 400 })
      const cmd = payload.done ? 'done' : 'reopen'
      return runPz(['task', cmd, id], 20_000)
    },

    async moveQuadrant(payload = {}) {
      const id = String(payload.id || '').trim()
      const quadrant = String(payload.quadrant || '').trim()
      if (!id || !quadrant) throw Object.assign(new Error('缺少任务 ID 或目标象限'), { status: 400 })
      return runPz(['task', 'move', id, quadrant], 20_000)
    },

    async editTask(payload = {}) {
      const id = String(payload.id || '').trim()
      if (!id) throw Object.assign(new Error('缺少任务 ID'), { status: 400 })
      const args = ['task', 'edit']
      if (payload.title !== undefined) args.push('--title', String(payload.title))
      if (payload.description !== undefined) args.push('--description', String(payload.description))
      if (payload.deadline !== undefined) args.push('--deadline', payload.deadline ? String(payload.deadline) : 'none')
      if (payload.tags !== undefined) args.push('--tags', Array.isArray(payload.tags) ? payload.tags.join(',') : String(payload.tags))
      if (payload.stakeholders !== undefined) args.push('--stakeholders', Array.isArray(payload.stakeholders) ? payload.stakeholders.join(',') : String(payload.stakeholders))
      if (payload.okr !== undefined) args.push('--okr', payload.okr ? String(payload.okr) : 'none')
      if (payload.milestone !== undefined) args.push('--milestone', payload.milestone ? String(payload.milestone) : 'none')
      if (payload.teamMilestone !== undefined) args.push('--team-milestone', payload.teamMilestone ? String(payload.teamMilestone) : 'none')
      args.push(id)
      return runPz(args, 20_000)
    },

    async assignTask(payload = {}) {
      const id = String(payload.id || '').trim()
      if (!id) throw Object.assign(new Error('缺少任务 ID'), { status: 400 })
      const toRaw = Array.isArray(payload.to) ? payload.to.join(',') : String(payload.to || '').trim()
      if (!toRaw) throw Object.assign(new Error('请提供指派对象或 none'), { status: 400 })
      return runPz(['task', 'assign', id, '--to', toRaw], 20_000)
    },

    async reEnrichTask(payload = {}) {
      const id = String(payload.id || '').trim()
      if (!id) throw Object.assign(new Error('缺少任务 ID'), { status: 400 })
      return runPz(['task', 're-enrich', id], 45_000)
    },

    async setBlock(payload = {}) {
      const id = String(payload.id || '').trim()
      if (!id) throw Object.assign(new Error('缺少任务 ID'), { status: 400 })
      const reasons = Array.isArray(payload.reasons) && payload.reasons.length ? payload.reasons : ['none']
      return runPz(['task', 'block', id, ...reasons], 20_000)
    },

    async setMeeting(payload = {}) {
      const id = String(payload.id || '').trim()
      const stage = String(payload.stage || 'none').trim()
      if (!id) throw Object.assign(new Error('缺少任务 ID'), { status: 400 })
      return runPz(['task', 'meeting', id, stage], 20_000)
    },

    async setMaterials(payload = {}) {
      const id = String(payload.id || '').trim()
      const state = String(payload.state || 'received').trim()
      if (!id) throw Object.assign(new Error('缺少任务 ID'), { status: 400 })
      return runPz(['task', 'materials', id, state], 20_000)
    },

    async stepAction(payload = {}) {
      const id = String(payload.id || '').trim()
      const action = String(payload.action || '').trim()
      if (!id || !['add', 'done', 'undo', 'rm'].includes(action)) {
        throw Object.assign(new Error('无效的步骤操作'), { status: 400 })
      }
      if (action === 'add') {
        const title = String(payload.title || '').trim()
        if (!title) throw Object.assign(new Error('请输入步骤内容'), { status: 400 })
        const args = ['task', 'step', 'add', id, title]
        if (payload.hours !== undefined && payload.hours !== null && payload.hours !== '') {
          args.push('--hours', String(payload.hours))
        }
        return runPz(args, 20_000)
      }
      const n = String(payload.n || '').trim()
      if (!n) throw Object.assign(new Error('缺少步骤序号'), { status: 400 })
      return runPz(['task', 'step', action, id, n], 20_000)
    },

    async removeTask(payload = {}) {
      const id = String(payload.id || '').trim()
      if (!id) throw Object.assign(new Error('缺少任务 ID'), { status: 400 })
      return runPz(['task', 'rm', id, '--yes'], 20_000)
    },

    // --- Team ---
    async listTeamMilestones() {
      return runPz(['team', 'milestones'], 20_000)
    },

    // --- OKR & Milestones ---
    async listOkrs(options = {}) {
      const args = ['okr', 'list']
      if (options.archived) args.push('--archived')
      return runPz(args, 20_000)
    },

    async addOkr(payload = {}) {
      const name = String(payload.name || '').trim()
      if (!name) throw Object.assign(new Error('请提供 OKR 名称'), { status: 400 })
      const args = ['okr', 'add', '--name', name]
      if (payload.weight !== undefined && payload.weight !== '') args.push('--weight', String(payload.weight))
      if (payload.description) args.push('--description', String(payload.description))
      if (payload.color) args.push('--color', String(payload.color))
      return runPz(args, 20_000)
    },

    async editOkr(payload = {}) {
      const id = String(payload.id || '').trim()
      if (!id) throw Object.assign(new Error('缺少 OKR ID'), { status: 400 })
      const args = ['okr', 'edit', id]
      if (payload.name !== undefined) args.push('--name', String(payload.name))
      if (payload.weight !== undefined) args.push('--weight', String(payload.weight))
      if (payload.description !== undefined) args.push('--description', String(payload.description))
      if (payload.color !== undefined) args.push('--color', String(payload.color))
      return runPz(args, 20_000)
    },

    async archiveOkr(payload = {}) {
      const id = String(payload.id || '').trim()
      if (!id) throw Object.assign(new Error('缺少 OKR ID'), { status: 400 })
      return runPz(['okr', 'archive', id], 20_000)
    },

    async restoreOkr(payload = {}) {
      const id = String(payload.id || '').trim()
      if (!id) throw Object.assign(new Error('缺少 OKR ID'), { status: 400 })
      return runPz(['okr', 'restore', id], 20_000)
    },

    async okrAdvice() {
      return runPz(['okr', 'advice'], 30_000)
    },

    async listMilestones(options = {}) {
      const args = ['okr', 'milestone', 'list']
      if (options.year) args.push('--year', String(options.year))
      return runPz(args, 20_000)
    },

    async addMilestone(payload = {}) {
      const okr = String(payload.okr || '').trim()
      const quarter = String(payload.quarter || '').trim()
      const title = String(payload.title || '').trim()
      if (!okr || !quarter || !title) throw Object.assign(new Error('新增里程碑需要 okr、quarter、title'), { status: 400 })
      const args = ['okr', 'milestone', 'add', '--okr', okr, '--quarter', quarter, '--title', title]
      if (payload.year) args.push('--year', String(payload.year))
      return runPz(args, 20_000)
    },

    async editMilestone(payload = {}) {
      const id = String(payload.id || '').trim()
      const title = String(payload.title || '').trim()
      if (!id || !title) throw Object.assign(new Error('编辑里程碑需要 id 和 title'), { status: 400 })
      const args = ['okr', 'milestone', 'edit', id, '--title', title]
      if (payload.year) args.push('--year', String(payload.year))
      return runPz(args, 20_000)
    },

    async setMilestoneStatus(payload = {}) {
      const id = String(payload.id || '').trim()
      const status = String(payload.status || '').trim()
      if (!id || !['pending', 'in-progress', 'done'].includes(status)) {
        throw Object.assign(new Error('里程碑状态只能是 pending / in-progress / done'), { status: 400 })
      }
      const args = ['okr', 'milestone', 'status', id, status]
      if (payload.year) args.push('--year', String(payload.year))
      return runPz(args, 20_000)
    },

    // --- Reports ---
    async reportFocus() {
      return runPz(['report', 'focus'], 25_000)
    },

    async reportPlan(options = {}) {
      const args = ['report', 'plan']
      if (options.force) args.push('--force')
      return runPz(args, 25_000)
    },

    async reportRecap(options = {}) {
      const args = ['report', 'recap']
      if (options.weeks) args.push('--weeks', String(options.weeks))
      else if (options.week !== undefined) args.push('--week', String(options.week))
      if (options.brief) args.push('--brief')
      if (options.force) args.push('--force')
      return runPz(args, 25_000)
    },

    async reportProgress(options = {}) {
      const args = ['report', 'progress']
      if (options.weeks) args.push('--weeks', String(options.weeks))
      return runPz(args, 20_000)
    },

    // --- Calendar (Read-only) ---
    async calendarEvents(options = {}) {
      const args = ['calendar', 'events']
      if (options.from && options.to) {
        args.push('--from', String(options.from), '--to', String(options.to))
      }
      return runPz(args, 20_000)
    },

    async calendarConnections() {
      return runPz(['calendar', 'connections'], 15_000)
    },

    // --- Digest ---
    async digestStatus() {
      return runPz(['digest', 'status'], 15_000)
    },

    async digestSnapshot() {
      return runPz(['digest', 'snapshot'], 20_000)
    },

    async digestSend() {
      return runPz(['digest', 'send', '--yes'], 20_000)
    },

    // --- Repos & Plans ---
    async listRepos() {
      return runPz(['repo', 'list'], 20_000)
    },

    async listPlans(options = {}) {
      const args = ['plan', 'list']
      if (options.repo) args.push('--repo', String(options.repo))
      if (options.since) args.push('--since', String(options.since))
      if (options.limit) args.push('--limit', String(options.limit))
      return runPz(args, 20_000)
    },

    async repoInsight(payload = {}) {
      const repo = String(payload.repo || '').trim()
      if (!repo) throw Object.assign(new Error('缺少仓库名 owner/name'), { status: 400 })
      return runPz(['repo', 'insight', repo], 20_000)
    },
  }
}

module.exports = {
  createPzService,
}
