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
      return runPz(['task', 'add', text], 45_000)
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
      args.push(id)
      return runPz(args, 20_000)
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
        return runPz(['task', 'step', 'add', id, title], 20_000)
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
  }
}

module.exports = {
  createPzService,
}
