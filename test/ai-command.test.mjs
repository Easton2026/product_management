import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mergeAiTaskContext, sanitizeCommandPlan, buildCommandPrompts } from '../core/ai-command.js'

test('AI task context hides bound planZeal twins and adopted assigned tasks', () => {
  const local = [
    { id: 'lt_1', title: '已同步任务', pzTaskId: 'pz_1' },
    { id: 'lt_2', title: '已采纳的指派任务', sourceAssignedId: 'as_1' },
    { id: 'lt_3', title: '纯本地任务' },
  ]
  const pz = [{ id: 'pz_1', title: '已同步任务' }, { id: 'pz_2', title: '远端任务' }]
  const assigned = [{ id: 'as_1', title: '已采纳的指派任务' }, { id: 'as_2', title: '未采纳的指派任务' }]

  const out = mergeAiTaskContext(local, pz, assigned)

  assert.deepEqual(out.tasks.map((t) => t.id), ['lt_1', 'lt_2', 'lt_3', 'pz_2'])
  assert.deepEqual(out.assignedTasks.map((t) => t.id), ['as_2'])
})

test('AI progress_task is kept with target task and progress text', () => {
  const tasks = [
    { id: 'lt_mxqynoa5_43c077', title: '智链平台用户条款及隐私协议英文版', status: 'todo', blockedReasons: ['confirm'] },
    { id: 'pz_other', title: '另一个任务', status: 'todo' },
  ]
  const parsed = {
    reply: '好的',
    actions: [
      { type: 'progress_task', taskId: 'lt_mxqynoa5_43c077', text: '12/21：宋律师返稿，已发辉雄' },
      { type: 'progress_task', taskId: '不存在的id', text: '不应出现' },
      { type: 'block_task', taskId: 'lt_mxqynoa5_43c077', reasons: ['none'] },
    ],
  }

  const out = sanitizeCommandPlan(parsed, {
    demands: [],
    tasks,
    metaDict: {},
    activeSystem: '',
    instruction: '记录 12/21 的进展',
  })

  const progress = out.actions.filter((a) => a.type === 'progress_task')
  assert.equal(progress.length, 1)
  assert.equal(progress[0].taskId, 'lt_mxqynoa5_43c077')
  assert.equal(progress[0].text, '12/21：宋律师返稿，已发辉雄')
  assert.equal(out.actions.some((a) => a.type === 'block_task'), true)
})

test('AI command prompt documents progress_task', () => {
  const prompts = buildCommandPrompts({
    instruction: '记录 12/21 的进展',
    currentPlan: null,
    history: [],
    demands: [],
    versions: [],
    tasks: [],
    assignedTasks: [],
    pzExtra: {},
    metaDict: {},
    activeSystem: '',
  })
  assert.match(prompts.system, /progress_task/)
})
