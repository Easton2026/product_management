import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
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
