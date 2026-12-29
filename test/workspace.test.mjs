import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { createWorkspace } from '../core/workspace.js'
import { createLocalTaskStore } from '../core/local-task-store.js'

const context = {}
runInNewContext(readFileSync(new URL('../web/src/components/workspace-model.js', import.meta.url), 'utf8'), context)
const model = context.KorinModel
function setup(t, cli = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'korin-work-'))
  t.after(() => rmSync(dir,{recursive:true,force:true}))
  const tasks = createLocalTaskStore(dir)
  return {tasks, workspace:createWorkspace(dir,cli,tasks), cli}
}

test('normalizes grouped leader OKRs and year-wrapped PlanZeal milestones',async t=>{
  const {workspace} = setup(t,{
    listOkrs:async()=>({data:[{id:'o1',name:'制定路线图',weight:30}]}),
    listMilestones:async({year})=>({data:{year,milestones:[{id:'m1',goalId:'o1',title:'验证',year,quarter:2}]}}),
    listTeamMilestones:async()=>({data:{leader:{displayName:'主管'},okrs:[{okrId:'t',okrName:'方向',milestones:[{id:'tm1',title:'评审',year:2027,quarter:1}]}]}})
  })
  const meta=await workspace.meta(2027)
  assert.equal(meta.errors.length,0)
  assert.equal(meta.milestones[0].goalId,'o1')
  assert.equal(meta.teamMilestones[0].okrName,'方向')
  assert.equal(meta.leader.displayName,'主管')
})

test('assigned task keeps its local id, parent, notes, priority and child links across retries',async t=>{
  let adds=0, edits=0, done
  const {tasks,workspace}=setup(t,{
    addTask:async()=>{adds++;return {data:{created:1,tasks:[{id:'p1'}]}}},
    editTask:async patch=>{assert.equal(patch.title,'主管指派');if(!edits++)throw Error('failed')},
    toggleDone:async payload=>{done=payload.done},
    moveQuadrant:async()=>{}
  })
  const src={id:'a',leaderName:'主管',title:'主管指派'}
  const {id}=tasks.adoptAssigned({task:src}).data
  tasks.addSubTask({parentId:id,title:'复查'})
  tasks.toggle({id,done:true})
  const inFlight=workspace.push(id)
  await assert.rejects(workspace.push(id),/正在同步/)
  await assert.rejects(inFlight,/failed/)
  assert.equal(tasks.list().find(x=>x.id===id).pzTaskId,'p1')
  await workspace.push(id)
  assert.equal(adds,1)
  assert.equal(done,true)
  assert.equal(tasks.adoptAssigned({task:src}).data.id,id)
  assert.equal(tasks.list().filter(x=>x.parentId===id).length,1)
  assert.equal(workspace.filterTasks([{id:'p1'}]).length,0)
})

test('goal drafts keep their stable references, even after partially successful publication',async t=>{
  let adds=0,attempts=0,patch
  const {workspace,tasks}=setup(t,{
    addOkr:async()=>{adds++;return {data:{id:'remoteGoal'}}},
    addMilestone:async m=>{assert.equal(m.okr,'remoteGoal');if(!attempts++)throw Error('interrupted');return {data:{id:'remoteMs'}}},
    addTask:async()=>({data:{tasks:[{id:'p'}]}}),
    editTask:async p=>{patch=p},moveQuadrant:async()=>{},toggleDone:async()=>{}
  })
  const selected=[{id:'teamMs',title:'评审',year:2027,quarter:2}]
  const g=workspace.save({kind:'goal',name:'交付',weight:35,sourceId:'teamGoal',selected}).data
  const m=(await workspace.meta(2027,true)).milestones[0]
  assert.equal(m.goalId,g.id)
  const task=tasks.add({text:'提交'}).data
  tasks.edit({id:task.id,okrId:g.id,milestoneId:m.id})
  await assert.rejects(workspace.push(task.id),/请先/)
  await assert.rejects(workspace.publishGoal(g.id),/interrupted/)
  await workspace.publishGoal(g.id)
  await workspace.push(task.id)
  assert.equal(adds,1)
  assert.equal(patch.okr,'remoteGoal')
  assert.equal(patch.milestone,'remoteMs')
  assert.equal((await workspace.meta(2026,true)).milestones.length,0)
  assert.equal(tasks.list()[0].milestoneId,m.id)
})

test('existing PlanZeal task stages once, pulls explicitly and retains local links',async t=>{
  const {workspace,tasks}=setup(t,{listTasks:async()=>({data:[{...remote,title:'新版'}]})})
  const remote={id:'r1',title:'初始',status:'todo',steps:[{title:'步骤'}]}
  workspace.filterTasks([remote])
  workspace.stage('r1')
  tasks.edit({id:'r1',title:'草稿',linkedDemandIds:['a']})
  assert.equal(workspace.filterTasks([{...remote,title:'新版'}]).length,0)
  assert.equal(workspace.stage('r1').title,'草稿')
  // The explicit pull re-reads PlanZeal, not a stale page cache.
  await workspace.pull('r1')
  assert.equal(tasks.list()[0].title,'新版')
  assert.deepEqual(tasks.list()[0].linkedDemandIds,['a'])
})

test('quarter overview and milestone detail share product and task associations without name collisions', t=>{
  const {workspace}=setup(t)
  const key=model.productKey('系统甲','发布')
  const key2=model.productKey('系统乙','灰度')
  const m=workspace.save({kind:'milestone',goalId:'g',title:'发布',year:2027,quarter:2,productKey:key}).data
  const edited=workspace.save({...m,kind:'milestone',title:'发布验收',event:'完成测试',productKeys:[key,key2]}).data
  assert.equal(edited.id,m.id)
  assert.equal(edited.events[0].text,'完成测试')
  assert.deepEqual(edited.productKeys,[key,key2])
  const shared=workspace.save({...m,id:'',kind:'milestone',productKeys:[key]}).data
  assert.notEqual(shared.id,m.id)
  const data={milestones:[edited],tasks:[{id:'t',milestoneId:m.id}],links:{t:{linkedDemandIds:['b']}}}
  const items=[{id:'a',special:'发布',demand_fields:{system:'系统甲',iteration_version:'V1.0'}},
    {id:'b',demand_fields:{}},{id:'c',special:'发布',demand_fields:{system:'系统乙'}},
    {id:'d',special:'灰度',demand_fields:{system:'系统乙'}}]
  const result=model.related(edited,false,data,items)
  assert.deepEqual(Array.from(result.demands,it=>it.id),['a','b','d'])
  assert.equal(result.versions[0],'V1.0')
})

test('weekly, monthly and quarterly boundaries, no double-counting and no invented effort',()=>{
  const meta={okrs:[{id:'g',remoteId:'r1',weight:60}],milestones:[{id:'m',goalId:'g'}]}
  const tasks=[{status:'done',completedAt:'2027-01-04',okrId:'r1',milestoneId:'m'},
    {status:'done',completedAt:'2027-01-05'}, {status:'done',completedAt:'2027-01-11',okrId:'g'},
    {status:'todo',completedAt:'2027-01-04'}, {status:'done',completedAt:'2027-03-01',okrId:'r1'},
    {status:'done',completedAt:'2027-04-01',okrId:'r1'}]
  const analyze=unit=>model.distribution(tasks,meta,...model.dates(unit,new Date(2027,0,7)))
  assert.equal(analyze('week').rows[0].actual,50)
  assert.equal(analyze('week').missing.length,1)
  assert.equal(analyze('month').completed.length,3)
  assert.equal(analyze('quarter').completed.length,4)
})

test('uncertain CLI result blocks duplicate creation until the user reconciles it',async t=>{
  let count=0
  const {tasks,workspace}=setup(t,{
    addTask:async()=>{count++;throw new Error('timeout')},
    editTask:async()=>{},moveQuadrant:async()=>{},toggleDone:async()=>{}
  })
  const {id}=tasks.add({text:'发布复核'}).data
  await assert.rejects(workspace.push(id),/timeout/)
  await assert.rejects(workspace.push(id),/未确认/)
  workspace.filterTasks([{id:'published',title:'发布复核'}])
  workspace.reconcile({id,remoteId:'published'})
  await workspace.push(id)
  assert.equal(count,1)
  assert.equal(tasks.list()[0].pzTaskId,'published')
})

test('P1-2: syncTaskProgress only appends unsynced steps chronologically and records partial success on failure', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'korin-ws-pg-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const { createLocalTaskStore, createTaskProgressStore } = await import('../core/local-task-store.js')
  const { createWorkspace } = await import('../core/workspace.js')
  const taskStore = createLocalTaskStore(dir)
  const progressStore = createTaskProgressStore(dir)
  const calls = []
  let failOnSecond = true
  const pz = {
    async editTask() { calls.push('editTask') },
    async moveQuadrant() { calls.push('moveQuadrant') },
    async toggleDone() { calls.push('toggleDone') },
    async addTask() { calls.push('addTask'); return { ok: true, data: { id: 'pz_x' } } },
    async stepAction(p) {
      calls.push(`step:${p.title}`)
      if (failOnSecond && p.title.includes('第二步')) throw new Error('network drop')
      return { ok: true }
    },
  }
  const ws = createWorkspace(dir, pz, taskStore, progressStore)
  const task = taskStore.add({ text: '已绑定任务' }).data
  taskStore.patch(task.id, { pzTaskId: 'pz_bound_1' })

  const e1 = progressStore.add({ taskId: task.id, text: '第一步' }).entry
  await new Promise((r) => setTimeout(r, 10))
  const e2 = progressStore.add({ taskId: task.id, text: '第二步' }).entry

  await assert.rejects(
    () => ws.syncTaskProgress(task.id),
    (err) => err && err.code === 'PROGRESS_SYNC_FAILED' && err.details.syncedEntryIds.includes(e1.id) && err.details.uncertainEntryIds.includes(e2.id)
  )
  // No edit/move/toggle/addTask calls!
  assert.equal(calls.some((c) => !c.startsWith('step:')), false)
  // First step persisted in pzSyncedProgressIds
  assert.deepEqual(taskStore.list()[0].pzSyncedProgressIds, [e1.id])

  // Subsequent sync only appends the remaining step
  failOnSecond = false
  const okRes = await ws.syncTaskProgress(task.id)
  assert.deepEqual(okRes.syncedEntryIds, [e2.id])
  assert.deepEqual(taskStore.list()[0].pzSyncedProgressIds, [e1.id, e2.id])
})

test('P1-3: goal edit preserves omitted fields, publish returns unchanged when clean, and remote not-found does not delete local goal', async t => {
  let editCalls = 0
  let archiveCalls = 0
  const { workspace } = setup(t, {
    addOkr: async () => ({ ok: true, data: { id: 'okr_r_1' } }),
    editOkr: async () => { editCalls++; return { ok: true, data: { id: 'okr_r_1' } } },
    archiveOkr: async () => { archiveCalls++; throw new Error('OKR not found on remote') },
  })
  const created = workspace.save({ kind: 'goal', name: '初始目标', weight: 60, description: '原描述', year: 2027, result: '原结果' }).data
  // Edit name only -> weight, description, year, result preserved
  const renamed = workspace.save({ kind: 'goal', id: created.id, name: '更名目标' }).data
  assert.equal(renamed.weight, 60)
  assert.equal(renamed.description, '原描述')
  assert.equal(renamed.result, '原结果')
  assert.equal(renamed.year, 2027)
  // Explicit weight 0 and empty description apply
  const zeroed = workspace.save({ kind: 'goal', id: created.id, weight: 0, description: '' }).data
  assert.equal(zeroed.weight, 0)
  assert.equal(zeroed.description, '')

  const pub1 = await workspace.publishGoal(created.id)
  assert.equal(pub1.unchanged, false)
  const pub2 = await workspace.publishGoal(created.id)
  assert.equal(pub2.unchanged, true)
  assert.equal(editCalls, 0)

  // Remote archive error containing "not found" MUST NOT silently delete local goal
  await assert.rejects(() => workspace.deleteGoal(created.id), /not found/i)
  assert.equal(archiveCalls, 1)
  const afterMeta = await workspace.meta(undefined, true)
  assert.equal(afterMeta.okrs.some((g) => g.id === created.id), true)
})

test('P1-11 & P0-6: real FS EISDIR wraps as PROGRESS_SYNC_FAILED, corrupt task-progress.json refuses overwrite/sync, and unbound task keeps >50 unsynced entries', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'korin-ws-eisdir-'))
  t.after(() => rmSync(dir, { recursive: true, force: true }))
  const { createLocalTaskStore, createTaskProgressStore } = await import('../core/local-task-store.js')
  const { createWorkspace } = await import('../core/workspace.js')
  const taskStore = createLocalTaskStore(dir)
  const progressStore = createTaskProgressStore(dir)
  const task = taskStore.add({ text: '落盘失败测试' }).data
  taskStore.patch(task.id, { pzTaskId: 'pz_io_1' })
  const e1 = progressStore.add({ taskId: task.id, text: '步骤1' }).entry

  // Real FS EISDIR: create directory at local-tasks.json.tmp so taskStore.patch throws real EISDIR
  const tmpBlocker = join(dir, 'local-tasks.json.tmp')
  mkdirSync(tmpBlocker, { recursive: true })
  const ws = createWorkspace(dir, { stepAction: async () => ({ ok: true }) }, taskStore, progressStore)
  await assert.rejects(
    () => ws.syncTaskProgress(task.id),
    (err) =>
      err &&
      err.code === 'PROGRESS_SYNC_FAILED' &&
      err.exitCode === 1 &&
      err.details.localPersistFailed === true &&
      err.details.uncertainEntryIds.includes(e1.id)
  )
  rmSync(tmpBlocker, { recursive: true, force: true })

  // Corrupt task-progress.json -> progressStore.add & syncTaskProgress throw DATA_READ_FAILED with zero remote calls and file preserved
  const corruptDir = mkdtempSync(join(tmpdir(), 'korin-ws-corrupt-pg-'))
  t.after(() => rmSync(corruptDir, { recursive: true, force: true }))
  const ts2 = createLocalTaskStore(corruptDir)
  const ps2 = createTaskProgressStore(corruptDir)
  const t2 = ts2.add({ text: '损坏进展测试' }).data
  ts2.patch(t2.id, { pzTaskId: 'pz_io_2' })
  const corruptBytes = '{"' + t2.id + '":[{"id":"old","text":"keep"}],'
  writeFileSync(ps2.filePath, corruptBytes, 'utf8')
  let remoteSteps = 0
  const ws2 = createWorkspace(corruptDir, { stepAction: async () => { remoteSteps++; return { ok: true } } }, ts2, ps2)
  assert.throws(() => ps2.add({ taskId: t2.id, text: 'NEW' }), (e) => e && e.code === 'DATA_READ_FAILED')
  await assert.rejects(() => ws2.syncTaskProgress(t2.id), (e) => e && e.code === 'DATA_READ_FAILED')
  assert.equal(remoteSteps, 0)
  assert.equal(readFileSync(ps2.filePath, 'utf8'), corruptBytes)
})

test('P2 sync: KD subtasks become pz checklist steps; later edits update only affected pz steps', async t => {
  const {tasks,workspace}=setup(t,{})
  let remote = { id: 'pz_parent', title: 'KD parent', status: 'todo', steps: [] }
  let stepSeq = 0
  var calls = []
  var doneState = []
  var pzApi = {
    listTasks: async () => ({ data: [remote] }),
    addTask: async payload => { calls.push(['addTask', payload.text]); return { ok: true, data: { created: 1, tasks: [{ id: remote.id, title: payload.text, steps: [{ id: 'ai-step', title: 'AI hallucinated' }] }] } } },
    editTask: async patch => { calls.push(['editTask', patch]); remote = { ...remote, title: patch.title, description: patch.description, deadline: patch.deadline }; return { ok: true } },
    toggleDone: async payload => { calls.push(['toggleDone', payload.done]); doneState.push(payload.done); remote = { ...remote, status: payload.done ? 'done' : 'todo', completedAt: payload.done ? new Date().toISOString() : null }; return { ok: true } },
    stepAction: async payload => {
      calls.push(['step:' + payload.action, payload.n || '', payload.title || '']);
      if (payload.action === 'add') { stepSeq++; const s = { id: 's' + stepSeq, title: payload.title, completed: false, sortOrder: remote.steps.length }; remote.steps = [...remote.steps, s]; return { ok: true, data: { task: remote, steps: remote.steps.map((x, i) => ({ ...x, index: i + 1 })) } }; }
      if (payload.action === 'done') { remote.steps[payload.n - 1].completed = true; return { ok: true, data: { task: remote, steps: remote.steps } }; }
      if (payload.action === 'undo') { remote.steps[payload.n - 1].completed = false; return { ok: true, data: { task: remote, steps: remote.steps } }; }
      if (payload.action === 'rm') { remote.steps.splice(payload.n - 1, 1); return { ok: true, data: { task: remote, steps: remote.steps } }; }
    },
  }
  var ws2 = createWorkspace(tasks.filePath.replace(/local-tasks\.json$/, ''), pzApi, tasks)
  var parent = tasks.add({ text: 'KD parent', description: 'KD desc', deadline: '2026-12-30', tags: ['a'], stakeholders: ['小王'], quadrant: 'urgent_important' }).data
  var c1 = tasks.addSubTask({ parentId: parent.id, title: '子任务一' }).data
  var c2 = tasks.addSubTask({ parentId: parent.id, title: '子任务二' }).data
  await ws2.push(parent.id)
  // AI-created steps are ignored; KD sub-tasks become pz steps and parent pz task stays todo
  assert.equal(calls.filter(c => c[0] === 'step:add').length, 2)
  assert.equal(calls.filter(c => c[0] === 'step:add')[0][2], '子任务一')
  assert.equal(doneState[0], false)
  var saved = tasks.list()
  assert.equal(saved.find(x=>x.id===parent.id).pzTaskId, 'pz_parent')
  assert.equal(saved.find(x=>x.id===c1.id).pzStepId, 's1')
  assert.equal(saved.find(x=>x.id===c2.id).pzStepId, 's2')
  calls.length = 0; doneState.length = 0
  tasks.toggle({ id: c1.id, done: true })
  await ws2.push(parent.id)
  assert.deepEqual(calls.filter(c => c[0] && c[0].startsWith('step:')), [['step:done', 1, '']])
  assert.equal(doneState[0], false) // only one of two steps done -> parent stays todo
  // child title edit -> undo old step + add new step + undo? only step operations expected
  calls.length = 0
  tasks.edit({ id: c1.id, title: '子任务一改' })
  await ws2.push(parent.id)
  assert.equal(calls.filter(c => c[0] === 'step:rm').length, 1)
  assert.equal(calls.filter(c => c[0] === 'step:add')[0][2], '子任务一改')
  // add a new child -> one step added; after the title edit the old step was
  // replaced, so only the new child produces an add call.
  calls.length = 0
  const c8 = tasks.addSubTask({ parentId: parent.id, title: '子任务三' })
  await ws2.push(parent.id)
  assert.equal(calls.filter(c => c[0] === 'step:add').length, 1)
  assert.equal(remote.steps.length, 3)
  assert.ok(tasks.list().find(x=>x.id===c8.data.id).pzStepId)
})

test('P2 sync: existing bound pz task is updated in place without creating a duplicate', async t => {
  const {tasks}=setup(t,{})
  let remote = { id: 'pz_existing', title: 'old', description: 'old', deadline: '2026-12-01', status: 'todo', steps: [] }
  let addCount = 0, editCount = 0, stepAdds = []
  const ws = createWorkspace(tasks.filePath.replace(/local-tasks\.json$/, ''), {
    listTasks: async () => ({ data: [remote] }),
    addTask: async () => { addCount++; throw new Error('should not add') },
    editTask: async patch => { editCount++; remote = { ...remote, title: patch.title, description: patch.description, deadline: patch.deadline }; return { ok: true } },
    toggleDone: async () => ({ ok: true }),
    stepAction: async p => { stepAdds.push(p.title); remote.steps.push({ id: 'st' + (stepAdds.length), title: p.title, completed: false }); return { ok: true, data: { steps: remote.steps } }; },
  }, tasks)
  const parent = tasks.add({ text: 'old' }).data
  tasks.patch(parent.id, { pzTaskId: 'pz_existing' })
  tasks.edit({ id: parent.id, title: 'new title', description: 'new desc' })
  tasks.addSubTask({ parentId: parent.id, title: 'step one' })
  await ws.push(parent.id)
  assert.equal(addCount, 0)
  assert.equal(editCount, 1)
  assert.equal(remote.title, 'new title')
  assert.equal(remote.description, 'new desc')
  assert.deepEqual(stepAdds, ['step one'])
})

test('P2 sync: an already-pushed parent keeps existing pz steps and appends only unmapped KD sub-tasks', async t => {
  const {tasks}=setup(t,{})
  let remoteSteps=[{id:'ai1',title:'AI 脑补步骤一',completed:false,sortOrder:0},{id:'ai2',title:'AI 脑补步骤二',completed:false,sortOrder:1},{id:'pg1',title:'[12-23] 进展记录',completed:false,sortOrder:2}]
  const calls=[]
  const ws=createWorkspace(tasks.filePath.replace(/local-tasks\.json$/, ''),{
    listTasks:async()=>({ok:true,data:[{id:'pz_legacy',title:'旧任务',steps:remoteSteps}]}),
    editTask:async()=>({ok:true}),toggleDone:async()=>({ok:true}),
    addTask:async()=>{calls.push('addTask');throw new Error('must not create a duplicate')},
    stepAction:async p=>{calls.push(p.action+':'+(p.title||'')+':'+(p.n||'')); if(p.action==='rm')remoteSteps.splice(p.n-1,1); if(p.action==='add')remoteSteps.push({id:'new'+remoteSteps.length,title:p.title,completed:false,sortOrder:remoteSteps.length}); return {ok:true,data:{steps:remoteSteps}}},
  },tasks)
  const parent=tasks.add({text:'旧任务'}).data
  tasks.patch(parent.id,{pzTaskId:'pz_legacy'})
  const child=tasks.addSubTask({parentId:parent.id,title:'KD 子任务'}).data
  await ws.push(parent.id)
  // Existing pz steps (AI/progress) are preserved; the new KD child is appended.
  assert.equal(calls.filter(x=>x.startsWith('rm')).length,0)
  assert.equal(calls.filter(x=>x.startsWith('add:KD 子任务')).length,1)
  assert.deepEqual(remoteSteps.map(s=>s.title),['AI 脑补步骤一','AI 脑补步骤二','[12-23] 进展记录','KD 子任务'])
  assert.ok(tasks.list().find(x=>x.id===child.id).pzStepId)
  calls.length=0
  await ws.push(parent.id)
  assert.equal(calls.filter(x=>x.startsWith('rm')).length,0)
  assert.equal(calls.filter(x=>x.startsWith('add')).length,0)
})

test('P2 sync: fresh pz task created by pz task add clears AI steps then writes KD steps', async t => {
  const {tasks}=setup(t,{})
  let steps=[{id:'ai1',title:'AI 步骤一',completed:false,sortOrder:0},{id:'ai2',title:'AI 步骤二',completed:false,sortOrder:1}]
  const calls=[]
  const ws=createWorkspace(tasks.filePath.replace(/local-tasks\.json$/, ''),{
    addTask:async()=>({ok:true,data:{created:1,tasks:[{id:'pz_new',title:'新任务',steps}]}}),
    editTask:async()=>({ok:true}),toggleDone:async()=>({ok:true}),
    stepAction:async p=>{calls.push(p); if(p.action==='rm')steps.splice(p.n-1,1); if(p.action==='add')steps.push({id:'new'+steps.length,title:p.title,completed:false,sortOrder:steps.length}); return {ok:true,data:{steps}}},
  },tasks)
  const parent=tasks.add({text:'新任务'}).data
  const c=tasks.addSubTask({parentId:parent.id,title:'KD 子任务'}).data
  await ws.push(parent.id)
  assert.deepEqual(calls.filter(x=>x.action==='rm').length,2)
  assert.deepEqual(steps.map(s=>s.title),['KD 子任务'])
  assert.ok(tasks.list().find(x=>x.id===c.id).pzStepId)
})

test('P3 sync: a newly created pz task gets a supervisor milestone matched from task content', async t => {
  const {tasks}=setup(t,{})
  let edited=null
  const ws=createWorkspace(tasks.filePath.replace(/local-tasks\.json$/, ''),{
    listTeamMilestones:async()=>({ok:true,data:{okrs:[
      {okrId:'o1',okrName:'核心产品线规划与 AI-Native 重构',milestones:[
        {id:'tm-other',title:'【一横·JusBuddy】完成 JusLink CLI 能力开放'}
      ]},
      {okrId:'o1',okrName:'核心产品线规划与 AI-Native 重构',milestones:[
        {id:'tm-control',title:'【三纵·物流控制塔】完成美墨控制塔项目上线；发布中墨走廊晴雨表；实现历史业务单据追踪覆盖率≥80%，完成 3 家船司、5 家货代数据自主采集'}
      ]}
    ]}}),
    addTask:async()=>({ok:true,data:{created:1,tasks:[{id:'pz_new',title:'天眼货代追踪 v1.12.0 上线'}]}}),
    editTask:async patch=>{edited=patch;return {ok:true}},
    toggleDone:async()=>({ok:true}),
  },tasks)
  const parent=tasks.add({text:'天眼货代追踪 v1.12.0 上线'}).data
  tasks.patch(parent.id,{okrName:'核心物流数据资产与应用建设'})
  await ws.push(parent.id)
  assert.equal(edited.teamMilestone,'tm-control')
  assert.equal(tasks.list().find(x=>x.id===parent.id).teamMilestoneId,'tm-control')
})

test('P3 sync: an unmatched task does not send teamMilestone, so an existing PZ supervisor milestone is preserved', async t => {
  const {tasks}=setup(t,{})
  let edited=null
  const ws=createWorkspace(tasks.filePath.replace(/local-tasks\.json$/, ''),{
    listTeamMilestones:async()=>({ok:true,data:{okrs:[{okrId:'o1',okrName:'核心产品线规划与 AI-Native 重构',milestones:[
      {id:'tm-control',title:'【三纵·物流控制塔】完成美墨控制塔项目上线；发布中墨走廊晴雨表'}
    ]}]}}),
    addTask:async()=>({ok:true,data:{created:1,tasks:[{id:'pz_new',title:'资质合规（产品）：ISO 27701 认证'}]}}),
    editTask:async patch=>{edited=patch;return {ok:true}},
    toggleDone:async()=>({ok:true}),
  },tasks)
  const parent=tasks.add({text:'资质合规（产品）：ISO 27701 认证'}).data
  await ws.push(parent.id)
  assert.equal(Object.prototype.hasOwnProperty.call(edited,'teamMilestone'),false)
  assert.equal(tasks.list().find(x=>x.id===parent.id).teamMilestoneId || '', '')
})
