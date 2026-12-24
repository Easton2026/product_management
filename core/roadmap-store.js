const fs = require('node:fs')
const path = require('node:path')
const crypto = require('node:crypto')

const ALLOWED_SYSTEMS = ['智链平台', '业务中台', '技术中台', '通用']

function ensureDir(dirPath) {
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true })
  }
}

function sanitizeId(raw) {
  const s = String(raw || '').trim().replace(/[^a-zA-Z0-9_-]/g, '')
  return s || ('rm_' + crypto.randomBytes(6).toString('hex'))
}

function normalizeSystem(sys) {
  const s = String(sys || '').trim()
  if (ALLOWED_SYSTEMS.includes(s)) return s
  if (/智链|ichain/i.test(s)) return '智链平台'
  if (/业务|biz/i.test(s)) return '业务中台'
  if (/技术|tech/i.test(s)) return '技术中台'
  return '智链平台'
}

function normalizeTags(tags) {
  if (Array.isArray(tags)) {
    return tags.map(t => String(t || '').trim()).filter(Boolean).slice(0, 8)
  }
  if (typeof tags === 'string') {
    return tags.split(/[,，、\s]+/).map(t => t.trim()).filter(Boolean).slice(0, 8)
  }
  return []
}

function extractTitleFromHtml(html) {
  const s = String(html || '')
  const m1 = s.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i)
  if (m1) {
    const clean = m1[1].replace(/<[^>]+>/g, '').trim()
    if (clean) return clean
  }
  const m2 = s.match(/<title[^>]*>([\s\S]*?)<\/title>/i)
  if (m2) {
    const clean = m2[1].replace(/<[^>]+>/g, '').trim()
    if (clean) return clean
  }
  return ''
}

function readHtmlSourceFile(sourcePath) {
  const p = String(sourcePath || '').trim()
  if (!p) throw Object.assign(new Error('请提供本地 HTML 文件路径'), { status: 400 })
  const resolved = path.resolve(p)
  const ext = path.extname(resolved).toLowerCase()
  if (ext !== '.html' && ext !== '.htm') {
    throw Object.assign(new Error('仅支持 .html 或 .htm 规划文件'), { status: 400 })
  }
  if (!fs.existsSync(resolved)) {
    throw Object.assign(new Error('找不到指定的本地文件：' + resolved), { status: 404 })
  }
  const stat = fs.statSync(resolved)
  if (!stat.isFile()) {
    throw Object.assign(new Error('指定路径不是文件：' + resolved), { status: 400 })
  }
  return {
    resolvedPath: resolved,
    html: fs.readFileSync(resolved, 'utf8'),
    mtimeIso: stat.mtime.toISOString(),
  }
}

function safeExists(filePath) {
  if (!filePath) return false
  try {
    return fs.existsSync(filePath)
  } catch {
    return false
  }
}

function createRoadmapStore(dataDir) {
  const rootDir = path.join(dataDir, 'roadmaps')
  const indexFile = path.join(rootDir, 'index.json')

  function readIndex({ strict = false } = {}) {
    if (!fs.existsSync(indexFile)) {
      return []
    }
    try {
      const parsed = JSON.parse(fs.readFileSync(indexFile, 'utf8'))
      if (!Array.isArray(parsed)) {
        if (strict) {
          throw Object.assign(new Error(`规划文档索引格式损坏：${indexFile}`), {
            exitCode: 1,
            code: 'DATA_READ_FAILED',
          })
        }
        return []
      }
      return parsed
    } catch (err) {
      if (strict) {
        if (err && err.code === 'DATA_READ_FAILED') throw err
        throw Object.assign(new Error(`读取规划文档索引失败：${err.message}`), {
          exitCode: 1,
          code: 'DATA_READ_FAILED',
        })
      }
      return []
    }
  }

  function writeIndex(list) {
    ensureDir(rootDir)
    fs.writeFileSync(indexFile, JSON.stringify(list, null, 2), 'utf8')
  }

  function list(options = {}) {
    const items = readIndex(options)
    return items.map(item => ({
      ...item,
      hasSourceFile: safeExists(item.sourcePath),
    }))
  }

  function getHtml(id) {
    const items = readIndex()
    const cleanId = sanitizeId(id)
    const found = items.find(it => it.id === cleanId)
    if (!found) {
      throw Object.assign(new Error('规划文档不存在'), { status: 404 })
    }
    const filePath = path.join(rootDir, found.fileName || (cleanId + '.html'))
    if (!fs.existsSync(filePath)) {
      if (found.sourcePath && safeExists(found.sourcePath)) {
        const html = fs.readFileSync(found.sourcePath, 'utf8')
        ensureDir(rootDir)
        fs.writeFileSync(filePath, html, 'utf8')
        return { item: found, html }
      }
      throw Object.assign(new Error('规划 HTML 内容已丢失，请重新导入'), { status: 404 })
    }
    return { item: found, html: fs.readFileSync(filePath, 'utf8') }
  }

  function create(payload = {}) {
    const items = readIndex()
    let html = typeof payload.html === 'string' ? payload.html : ''
    let sourcePath = String(payload.sourcePath || '').trim()

    if (!html && sourcePath) {
      const readRes = readHtmlSourceFile(sourcePath)
      html = readRes.html
      sourcePath = readRes.resolvedPath
    }
    if (!html || !html.trim()) {
      throw Object.assign(new Error('请上传 HTML 规划文件或填写有效的本地文件路径'), { status: 400 })
    }

    const id = 'rm_' + Date.now().toString(36) + '_' + crypto.randomBytes(3).toString('hex')
    const fileName = id + '.html'
    ensureDir(rootDir)
    fs.writeFileSync(path.join(rootDir, fileName), html, 'utf8')

    const inferredTitle = extractTitleFromHtml(html)
      || (sourcePath ? path.basename(sourcePath, path.extname(sourcePath)) : '')
      || '未命名规划'
    const title = String(payload.title || '').trim() || inferredTitle
    const yearMatch = (String(payload.year || '') || title).match(/20\d{2}/)
    const year = String(payload.year || '').trim() || (yearMatch ? yearMatch[0] : String(new Date().getFullYear()))
    const now = new Date().toISOString()

    const record = {
      id,
      title,
      system: normalizeSystem(payload.system),
      year,
      summary: String(payload.summary || '').trim(),
      tags: normalizeTags(payload.tags),
      sourcePath,
      fileName,
      sizeBytes: Buffer.byteLength(html, 'utf8'),
      createdAt: now,
      updatedAt: now,
    }

    items.unshift(record)
    writeIndex(items)
    return {
      roadmap: {
        ...record,
        hasSourceFile: safeExists(record.sourcePath),
      },
      roadmaps: list(),
    }
  }

  function update(payload = {}) {
    const items = readIndex()
    const id = sanitizeId(payload.id)
    const idx = items.findIndex(it => it.id === id)
    if (idx === -1) {
      throw Object.assign(new Error('找不到指定的规划文档'), { status: 404 })
    }
    const prev = items[idx]
    let sizeBytes = prev.sizeBytes || 0
    const fileName = prev.fileName || (id + '.html')

    if (typeof payload.html === 'string' && payload.html.trim()) {
      ensureDir(rootDir)
      fs.writeFileSync(path.join(rootDir, fileName), payload.html, 'utf8')
      sizeBytes = Buffer.byteLength(payload.html, 'utf8')
    }

    const next = {
      ...prev,
      title: payload.title !== undefined ? (String(payload.title).trim() || prev.title) : prev.title,
      system: payload.system !== undefined ? normalizeSystem(payload.system) : prev.system,
      year: payload.year !== undefined ? String(payload.year).trim() : prev.year,
      summary: payload.summary !== undefined ? String(payload.summary).trim() : prev.summary,
      tags: payload.tags !== undefined ? normalizeTags(payload.tags) : prev.tags,
      sourcePath: payload.sourcePath !== undefined ? String(payload.sourcePath).trim() : prev.sourcePath,
      fileName,
      sizeBytes,
      updatedAt: new Date().toISOString(),
    }

    items[idx] = next
    writeIndex(items)
    return {
      roadmap: {
        ...next,
        hasSourceFile: safeExists(next.sourcePath),
      },
      roadmaps: list(),
    }
  }

  function syncFromSource(payload = {}) {
    const items = readIndex()
    const id = sanitizeId(payload.id)
    const idx = items.findIndex(it => it.id === id)
    if (idx === -1) {
      throw Object.assign(new Error('找不到指定的规划文档'), { status: 404 })
    }
    const prev = items[idx]
    const targetPath = String(payload.sourcePath || prev.sourcePath || '').trim()
    const readRes = readHtmlSourceFile(targetPath)
    const fileName = prev.fileName || (id + '.html')
    ensureDir(rootDir)
    fs.writeFileSync(path.join(rootDir, fileName), readRes.html, 'utf8')

    const next = {
      ...prev,
      sourcePath: readRes.resolvedPath,
      sizeBytes: Buffer.byteLength(readRes.html, 'utf8'),
      updatedAt: new Date().toISOString(),
    }
    items[idx] = next
    writeIndex(items)
    return {
      roadmap: {
        ...next,
        hasSourceFile: true,
      },
      roadmaps: list(),
    }
  }

  function remove(payload = {}) {
    const items = readIndex()
    const id = sanitizeId(payload.id)
    const idx = items.findIndex(it => it.id === id)
    if (idx === -1) {
      throw Object.assign(new Error('找不到指定的规划文档'), { status: 404 })
    }
    const [removed] = items.splice(idx, 1)
    writeIndex(items)
    const filePath = path.join(rootDir, removed.fileName || (id + '.html'))
    if (fs.existsSync(filePath)) {
      try { fs.unlinkSync(filePath) } catch { /* ignore */ }
    }
    return { ok: true, roadmaps: list() }
  }

  return {
    rootDir,
    indexFile,
    list,
    getHtml,
    create,
    update,
    syncFromSource,
    remove,
  }
}

module.exports = {
  createRoadmapStore,
}
