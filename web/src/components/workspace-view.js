(function () {
  const { createElement: h, useEffect, useState } = React
  const api = window.CoreStudioDesktopApi
  const M = window.KorinModel
  const tr = (en, zh) => window.KorinI18n?.isZh() ? zh : en
  const disabled = () => localStorage.getItem('korin_integration_pz_removed') === '1'
  const button = (text, fn, cls = '', extras = {}) => h('button', { type:'button', className:cls, onClick:fn, ...extras }, text)
  const row = (...children) => h('div', {className:'kw-row'}, ...children)
  const between = (...children) => h('div', {className:'kw-row kw-between'}, ...children)
  const muted = text => h('small', null, text)
  const label = (name, node) => h('label', {className:'kw-field'}, name, node)
  function parseKrs(text, structured) {
    if (Array.isArray(structured) && structured.length) {
      return structured.map(k => ({
        text: String(k?.text || '').trim(),
        deadline: String(k?.deadline || '').trim(),
        metric: String(k?.metric || '').trim()
      }))
    }
    const lines = String(text || '').split(/\r?\n/).map(s => s.trim()).filter(Boolean)
    if (!lines.length) return [{ text: '', deadline: '', metric: '' }]
    return lines.map(line => {
      let rest = line.replace(/^KR\s*\d+\s*[:：.、]?\s*/i, '').trim()
      let deadline = ''
      const dm = rest.match(/^\[([^\]]+)\]\s*(.*)$/)
      if (dm) { deadline = dm[1].trim(); rest = dm[2].trim() }
      const mm = rest.match(/^(.*?)\s*[｜|]\s*量化指标\s*[:：]\s*(.+)$/)
      return mm
        ? { text: mm[1].trim(), deadline, metric: mm[2].trim() }
        : { text: rest, deadline, metric: '' }
    })
  }
  function formatKrs(list) {
    const items = (Array.isArray(list) ? list : [])
      .map(k => ({
        text: String(k?.text || '').trim(),
        deadline: String(k?.deadline || '').trim(),
        metric: String(k?.metric || '').trim()
      }))
      .filter(k => k.text || k.deadline || k.metric)
    return items.map((k, i) =>
      'KR' + (i + 1) + '：' + (k.deadline ? '[' + k.deadline + '] ' : '') + k.text + (k.metric ? '｜量化指标：' + k.metric : '')
    ).join('\n')
  }
  function inferQuarterFromKr(k, fallbackQuarter) {
    const src = String(k?.deadline || '') + ' ' + String(k?.text || '')
    const m = src.match(/Q([1-4])/i)
    return m ? Number(m[1]) : fallbackQuarter
  }
  function AutoArea({value, onChange, className = '', ...rest}) {
    const ref = React.useRef(null)
    const syncHeight = () => {
      const el = ref.current
      if (!el) return
      el.style.height = 'auto'
      el.style.height = el.scrollHeight + 'px'
    }
    useEffect(syncHeight, [value])
    useEffect(() => {
      const el = ref.current
      if (!el || typeof ResizeObserver === 'undefined') return
      const ro = new ResizeObserver(syncHeight)
      ro.observe(el)
      return () => ro.disconnect()
    }, [])
    return h('textarea', {
      ref,
      rows: 1,
      value: value ?? '',
      className: ('kw-auto-area ' + className).trim(),
      onChange: e => {
        e.target.style.height = 'auto'
        e.target.style.height = e.target.scrollHeight + 'px'
        onChange(e)
      },
      ...rest
    })
  }
  function segment(options, value, change, cls = '') {
    return h('div', {className:'kw-seg ' + cls}, options.map(([id,name]) =>
      button(name, () => change(id), '', {key:id, 'aria-pressed':id === value})))
  }
  function select(title, value, choices, onChange) {
    if (window.KorinSelect) {
      return h(window.KorinSelect, {
        title,
        value: value !== undefined && value !== null ? String(value) : '',
        options: choices.map(([id, name]) => ({ value: String(id), label: String(name) })),
        onChange: v => onChange(v),
        className: 'kw-select-trigger'
      })
    }
    return h('select', {value, 'aria-label':title, onChange:e => onChange(e.target.value)},
      choices.map(([id,name]) => h('option', {key:id, value:id}, name)))
  }
  function Modal({title, close, body, busy}) {
    const readWidth = () => {
      const saved = Number(localStorage.getItem('korin_kw_panel_width'))
      const maxW = Math.max(400, window.innerWidth - 36)
      return Number.isFinite(saved) && saved >= 360 ? Math.min(saved, maxW) : Math.min(480, maxW)
    }
    const [width, setWidth] = useState(readWidth)
    const [dragging, setDragging] = useState(false)
    const startResize = e => {
      e.preventDefault()
      e.stopPropagation()
      const startX = e.clientX
      const startW = width
      setDragging(true)
      let latestW = startW
      const onMove = ev => {
        const maxW = Math.max(400, window.innerWidth - 36)
        latestW = Math.max(360, Math.min(maxW, Math.round(startW + (startX - ev.clientX))))
        setWidth(latestW)
      }
      const onUp = () => {
        setDragging(false)
        try { localStorage.setItem('korin_kw_panel_width', String(latestW)) } catch {}
        document.removeEventListener('mousemove', onMove)
        document.removeEventListener('mouseup', onUp)
        document.body.style.cursor = ''
        document.body.style.userSelect = ''
      }
      document.body.style.cursor = 'col-resize'
      document.body.style.userSelect = 'none'
      document.addEventListener('mousemove', onMove)
      document.addEventListener('mouseup', onUp)
    }
    const resetWidth = () => {
      const def = Math.min(480, Math.max(400, window.innerWidth - 36))
      setWidth(def)
      try { localStorage.setItem('korin_kw_panel_width', String(def)) } catch {}
    }
    return ReactDOM.createPortal(h('div', {className:'kw kw-shade', onMouseDown:e => {
      if (!busy && e.target === e.currentTarget) close()
    }, onKeyDown:e => { if (e.key === 'Escape' && !busy) close() }},
      h('section', {role:'dialog', 'aria-modal':true, 'aria-label':title, className:'kw-panel' + (dragging ? ' is-resizing' : ''), style:{width:width+'px'}},
        h('div', {className:'kw-panel-resize', title:'左右拖动调整宽度（双击重置）', onMouseDown:startResize, onDoubleClick:resetWidth}),
        between(h('strong',null,title),button('×',close,'kw-close',{'aria-label':'关闭',autoFocus:true,disabled:busy})), body)), document.body)
  }
  function modal(title, close, body, busy) {
    return h(Modal, {title, close, body, busy})
  }
  function Tabs({tab, go, center, right}) {
    const sections = [
      [['weekly',tr('Today','工作台')],['inbox',tr('Inbox','收集箱')],['calendar',tr('Work calendar','工作日历')]],
      [['wenyuan',tr('My tasks','我的任务')],['goals',tr('My goals','我的目标')],['align',tr('Align up','向上对齐')]],
      [['review',tr('Weekly report','工作周报')],['analysis',tr('Effort','投入分析')]]
    ]
    const group = sections.find(g => g.some(([id]) => id === tab))
    if (!group) return null
    const rightNode = right || (tab === 'weekly' && muted(new Date().toLocaleDateString(undefined,{month:'long',day:'numeric',weekday:'short'})))
    if (center) {
      return h('nav',{className:'kw kw-tabs kw-tabs-centered','aria-label':'二级导航'},
        h('div',{className:'kw-tabs-left'}, segment(group,tab,go,'kw-glass')),
        h('div',{className:'kw-tabs-center'}, center),
        h('div',{className:'kw-tabs-right'}, rightNode))
    }
    return h('nav',{className:'kw kw-tabs','aria-label':'二级导航'}, segment(group,tab,go,'kw-glass'), rightNode)
  }
  function GoalPickerModal({meta, currentValue, onClose, onPick}) {
    const [q, setQ] = useState('')
    const [yearFilter, setYearFilter] = useState('all')
    const years = Array.from(new Set([
      ...meta.okrs.map(o => Number(o.year)),
      ...meta.milestones.map(m => Number(m.year))
    ].filter(Boolean))).sort((a, b) => b - a)
    const normQ = q.trim().toLowerCase()
    const groups = meta.okrs.map(o => {
      const oYear = o.year ? String(o.year) : ''
      const msList = meta.milestones
        .filter(m => M.linked(o, m.goalId))
        .filter(m => yearFilter === 'all' || String(m.year) === yearFilter)
        .filter(m => !normQ || (m.title + ' Q' + m.quarter + ' ' + o.name).toLowerCase().includes(normQ))
        .sort((a, b) => (Number(a.year) - Number(b.year)) || (Number(a.quarter) - Number(b.quarter)))
      const matchOkr = !normQ || String(o.name || '').toLowerCase().includes(normQ)
      const matchYear = yearFilter === 'all' || !oYear || oYear === yearFilter || msList.length > 0
      if (!matchYear || (!matchOkr && !msList.length)) return null
      return { okr: o, msList }
    }).filter(Boolean)
    return ReactDOM.createPortal(
      h('div', {className:'kw kw-picker-shade', onMouseDown: e => { if (e.target === e.currentTarget) onClose() },
        onKeyDown: e => { if (e.key === 'Escape') onClose() }},
        h('div', {role:'dialog', 'aria-modal':true, 'aria-label':'选择关联目标或季度目标', className:'kw-picker-dialog'},
          between(
            h('strong', {className:'kw-picker-title'}, '关联目标 / 季度目标'),
            button('×', onClose, 'kw-close', {'aria-label':'关闭'})),
          h('div', {className:'kw-picker-controls'},
            h('input', {
              type:'text',
              autoFocus:true,
              value:q,
              onChange:e=>setQ(e.target.value),
              placeholder:'搜索 OKR 或季度目标（里程碑）…',
              className:'kw-picker-search'
            }),
            years.length > 1 && h('div', {className:'kw-picker-tabs'},
              [['all','全部年度'], ...years.map(y => [String(y), y + ' 年'])].map(([val, lbl]) =>
                button(lbl, () => setYearFilter(val), 'kw-picker-tab' + (yearFilter === val ? ' is-active' : ''), {key:val})))),
          h('div', {className:'kw-picker-list'},
            groups.length === 0
              ? h('div', {className:'kw-empty'}, '暂无匹配的目标或季度目标')
              : groups.map(({okr, msList}) =>
                  h('div', {key:okr.id, className:'kw-gp-group'},
                    button(h(React.Fragment, null,
                      h('span', {className:'kw-gp-badge'}, okr.year ? String(okr.year) : 'OKR'),
                      h('span', {className:'kw-gp-okr-title'}, okr.name),
                      currentValue === 'g' + okr.id && h('span', {className:'kw-gp-check'}, '✓')),
                      () => onPick('g' + okr.id),
                      'kw-gp-okr' + (currentValue === 'g' + okr.id ? ' is-selected' : '')),
                    msList.length > 0 && h('div', {className:'kw-gp-ms-list'},
                      msList.map(m =>
                        button(h(React.Fragment, null,
                          h('span', {className:'kw-q-badge'}, (years.length > 1 && m.year ? m.year + ' ' : '') + 'Q' + m.quarter),
                          h('span', {className:'kw-gp-ms-title'}, m.title),
                          currentValue === 'm' + m.id && h('span', {className:'kw-gp-check'}, '✓')),
                          () => onPick('m' + m.id),
                          'kw-gp-ms' + (currentValue === 'm' + m.id ? ' is-selected' : ''), {key:m.id})))))),
          between(
            currentValue
              ? button('取消关联', () => onPick(''), 'kw-link-danger')
              : muted('可直接选 OKR，或选其下的季度目标（里程碑）'),
            button('关闭', onClose, 'kw-quiet')))),
      document.body)
  }
  function GoalPicker({meta, task, change, compact, align}) {
    const [open, setOpen] = useState(false)
    const goal = M.goalFor(task, meta)
    const ms = meta.milestones.find(m => M.linked(m, task.milestoneId))
    const unknown = (task.milestoneId && !ms) || (!goal && (task.okrId || task.okrName))
    const current = unknown ? '?' : ms ? 'm' + ms.id : goal ? 'g' + goal.id : ''
    const displayLabel = unknown
      ? ((task.okrName || '已关联') + ' · 范围外')
      : ms
        ? ('Q' + ms.quarter + ' · ' + ms.title)
        : goal
          ? goal.name
          : (compact ? tr('Link goal','关联目标') : tr('Unlinked','暂不关联'))
    const handlePick = v => {
      const m = v[0] === 'm' && meta.milestones.find(m => m.id === v.slice(1))
      const o = meta.okrs.find(o => M.linked(o, m ? m.goalId : v.slice(1)))
      change({okrId: o?.id || '', okrName: o?.name || '', milestoneId: m?.id || '', teamMilestoneId: m?.sourceId || task.teamMilestoneId || ''})
      setOpen(false)
    }
    return h(React.Fragment, null,
      h('button', {
        type: 'button',
        title: displayLabel,
        onClick: e => { e.stopPropagation(); setOpen(true) },
        className: 'kw-gp-trigger' + (compact ? ' compact' : '') + (align === 'right' ? ' is-right' : '') + (!current ? ' is-empty' : '')
      },
        h('span', {className:'kw-gp-trigger-text'}, displayLabel),
        h('span', {className:'kw-gp-trigger-caret', 'aria-hidden':true}, '⌄')),
      open && h(GoalPickerModal, {meta, currentValue: current, onClose: () => setOpen(false), onPick: handlePick}))
  }
  function Summary({task, close, open}) {
    if (!task) return null
    return modal(tr('Task summary','任务摘要'),close,h(React.Fragment,null,
      h('h2',null,task.parentTitle ? (task.parentTitle + ' / ' + task.title) : task.title),muted([task.status==='done'?'已完成':'进行中', task.deadline && '截止 '+task.deadline, task.leaderName && task.leaderName+'指派'].filter(Boolean).join(' · ')),
      task.description && h('p',{className:'kw-brief'},task.description),
      task.okrName && h('p',null,'◎ '+task.okrName),
      task.stakeholders?.length>0 && muted('关联方　'+[].concat(task.stakeholders).join('、')),
      button(tr('View details →','查看详情 →'),()=>open(task.id),'kw-primary')))
  }
  // Existing task editors can use the same field handlers for imported and new tasks.
  // An edit stages a copy. Only Push sends changes to PlanZeal.
  function editorApi() {
    const copy = Object.create(api)
    for (const [op,local] of Object.entries({ToggleTask:'Toggle',MoveTask:'Move',EditTask:'Edit',BlockTask:'Block',
      MeetingTask:'Meeting',MaterialsTask:'Materials',StepTask:'Step'})) {
      copy['pz'+op] = async (...args) => {
        const id = args[0]?.id || args[0]
        await api.stageTask(id)
        return api['localTask'+local](...args)
      }
    }
    copy.pzRemoveTask = async id => {
      if (!confirm('确认从 PlanZeal 删除此任务？这会直接影响远端。')) throw Error('已取消')
      return api.pzRemoveTask(id)
    }
    return copy
  }
  function Push({task,refresh,compact,hideTrigger,openTick}) {
    const [busy,setBusy]=useState(false)
    const [show,setShow]=useState(false)
    const [error,setError]=useState('')
    const [matches,setMatches]=useState([])
    const [match,setMatch]=useState('')
    const update = task.pzTaskId || task.__source==='pz'
    const title = task.pzUncertain ? '核对远端任务' : update ? tr('Update PlanZeal','更新到 PlanZeal') : tr('Push to PlanZeal','推送到 PlanZeal')
    const icon = compact ? (update ? '⟳' : '↥') : title
    const iconClass = compact ? (update ? 'kw-update' : 'kw-upload') : 'kw-link'
    const openModal = () => {
      setShow(true);setError('')
      if(task.pzUncertain)api.pzListTasks('all').then(res=>setMatches(res.data)).catch(e=>setError(e.message))
    }
    useEffect(()=>{ if(openTick>0) openModal() },[openTick])
    const run = async pull => {
      if (busy) return
      setBusy(true);setError('')
      try {
        const id = task.__assigned ? (await api.localTaskAdoptAssigned(task)).data.id : task.id
        if(task.pzUncertain){
          if(!confirm(match?'确认关联所选任务？后续推送会更新此记录。':'请确认远端没有创建对应任务。确认后才可再次推送。'))return
          await api.reconcileTask(id,match)
        } else if (pull) await api.pullTask(id)
        else await api.taskPromoteToPz({localTaskId:id})
        setShow(false)
        refresh(task.pzUncertain?'已核对关联':pull ? '已拉取任务' : '已同步至 PlanZeal')
      } catch(e) { setError(e.message);refresh('任务保留，未完成同步') }
      finally {setBusy(false)}
    }
    return h('span',{className:'kw kw-sync',onClick:e=>e.stopPropagation()},
      !hideTrigger && button(icon,openModal,iconClass,{title,'aria-label':title}),
      show && ReactDOM.createPortal(
        h('div', {className:'kw kw-picker-shade', onMouseDown:e => { if (!busy && e.target === e.currentTarget) setShow(false) },
          onKeyDown:e => { if (e.key === 'Escape' && !busy) setShow(false) }},
          h('section', {role:'dialog', 'aria-modal':true, 'aria-label':title, className:'kw-confirm-dialog'},
            between(h('strong', {className:'kw-picker-title'}, title), button('×', () => setShow(false), 'kw-close', {'aria-label':'关闭', disabled:busy})),
            h('div', {className:'kw-confirm-meta'},
              h('div', {className:'kw-confirm-task'}, task.parentTitle ? (task.parentTitle + ' / ' + task.title) : task.title),
              muted([task.deadline, task.okrName, task.status==='done'?'已完成':'进行中'].filter(Boolean).join(' · '))),
            task.pzUncertain
              ? label('上次创建结果不明确，请先核对 PlanZeal', select('核对远端任务', match,
                  [['','已核对，远端没有此任务'], ...matches.map(t => [t.id, t.title + ' · ' + t.id.slice(0,8)])], setMatch))
              : h('p', {className:'kw-confirm-desc'}, update ? '推送会用当前任务更新 PlanZeal 中的对应记录。' : '确认后，将在 PlanZeal 中新建个人任务。'),
            muted('同步标题、说明、截止日期、标签、关联方、优先级、完成状态和目标关联。步骤、进展、附件和需求关联保留在 Korin Desk。'),
            disabled() && h('p', {role:'alert'}, '请先在设置中启用 PlanZeal。'),
            error && h('p', {role:'alert'}, error),
            between(
              task.pzTaskId
                ? button('拉取远端版本', () => { if (confirm('将重新读取 PlanZeal 并覆盖对应本地字段，确认拉取？')) run(true) }, 'kw-link', {disabled:busy||disabled()})
                : h('span'),
              row(
                button('取消', () => setShow(false), 'kw-quiet', {disabled:busy}),
                button(busy ? '处理中…' : title, () => run(false), 'kw-primary', {disabled:busy||disabled()}))))),
        document.body))
  }
  const empty = {okrs:[],milestones:[],teamMilestones:[],tasks:[],links:{}}
  function readGoalsNav() {
    try {
      const raw = JSON.parse(localStorage.getItem('korin_desk_goals_nav') || '{}')
      return {
        year: Number.isInteger(raw.year) && raw.year >= 2000 && raw.year <= 2200 ? raw.year : new Date().getFullYear(),
        detailId: typeof raw.detailId === 'string' ? raw.detailId : null,
        activeMsId: typeof raw.activeMsId === 'string' ? raw.activeMsId : null
      }
    } catch {
      return { year: new Date().getFullYear(), detailId: null, activeMsId: null }
    }
  }
  function Workspace(props) {
    const [year,setYear]=useState(()=>props.page==='goals'?readGoalsNav().year:new Date().getFullYear())
    const [data,setData]=useState(empty)
    const [loading,setLoading]=useState(true)
    const [error,setError]=useState('')
    const [revision,revise]=useState(0)
    const [summary,setSummary]=useState(null)
    const [busy,setBusy]=useState(false)
    const [fullDetail,setFullDetail]=useState(false)
    const [newGoalTick,setNewGoalTick]=useState(0)
    const reload=()=>revise(v=>v+1)
    // AI 助手/其他入口在后台改了任务后，重新拉取本页的任务数据
    useEffect(()=>{
      const onTasksChanged=()=>revise(v=>v+1)
      window.addEventListener('korin-desk:tasks-changed', onTasksChanged)
      return ()=>window.removeEventListener('korin-desk:tasks-changed', onTasksChanged)
    },[])
    useEffect(()=>{
      let live=true
      setLoading(true);setError('')
      const warnings=[]
      Promise.all([api.pzMeta(props.page==='analysis'?0:year),api.localTaskList(),api.pzListTasks('all').catch(e=>{
        warnings.push('PlanZeal 任务：'+e.message);return {data:[]}
      }),api.taskLinksList()]).then(([meta,local,remote,links])=>{
        if (!live) return
        const mergedTasks=[...local.data,...remote.data]
        setData({...empty,...meta,tasks:window.KorinTaskDisplay ? window.KorinTaskDisplay.withParentTitles(mergedTasks) : mergedTasks,links:links.linksMap || {}})
        setError([...warnings,...(meta.errors || [])].join(' · '))
      }).catch(e=>{if(live)setError(e.message)}).finally(()=>{if(live)setLoading(false)})
      return ()=>{live=false}
    },[year,revision])
    const run=async (fn,success)=>{
      if(busy)return
      setBusy(true)
      try {await fn();success?.();reload()}
      catch(e){alert('未完成操作：'+e.message);reload()}
      finally{setBusy(false)}
    }
    const topCenter = props.page === 'goals' && !fullDetail
      ? h('div',{className:'kw-year-pill kw-glass','aria-label':tr('Switch year','切换年度')},
          button('‹',()=>setYear(y=>Math.max(2000,y-1)),'kw-year-btn',{'aria-label':tr('Previous year','上一年'),disabled:year<=2000}),
          h('span',{className:'kw-year-label'},year+(window.KorinI18n?.isZh()?' 年':'')),
          button('›',()=>setYear(y=>Math.min(2200,y+1)),'kw-year-btn',{'aria-label':tr('Next year','下一年'),disabled:year>=2200}))
      : null
    const topRight = props.page === 'goals' && !fullDetail
      ? button(tr('+ Goal','＋ 目标'), () => setNewGoalTick(t => t + 1), 'kw-primary')
      : null
    return h(React.Fragment,null,
      !fullDetail && h(Tabs,{tab:props.page,go:props.go,center:topCenter,right:topRight}),
      h('div',{className:'kw kw-content'},
        error && between(h('span',{role:'alert'},error),button('重新读取',reload,'kw-link')),
        loading && muted('正在读取…'),
        h(props.page==='analysis'?Analysis:Goals,{...props,data,year,setYear,busy,run,reload,loading,onTask:setSummary,onFullChange:setFullDetail,newGoalTick}),
        summary && (window.TaskDetailModal
          ? h(window.TaskDetailModal, {
              open: true,
              taskId: summary.id,
              task: summary,
              items: props.items,
              versionRecords: [],
              onClose: () => setSummary(null),
              onOpenDetails: id => { setSummary(null); props.openTask(id) },
              onOpenItem: it => { setSummary(null); props.openItem(it) },
              onOpenVersion: vNo => { setSummary(null); props.openVersion(vNo) }
            })
          : h(Summary,{task:summary,close:()=>setSummary(null),open:props.openTask}))))
  }
  function LinkPickerModal({kind, title, options, busy, onClose, onConfirm}) {
    const [q, setQ] = useState('')
    const [filter, setFilter] = useState(kind === 'task' ? 'active' : 'all')
    const [picked, setPicked] = useState([])
    const normQ = q.trim().toLowerCase()
    const visible = options.filter(opt => {
      if (kind === 'task' && filter === 'active' && opt.done) return false
      if (kind === 'task' && filter === 'done' && !opt.done) return false
      if (kind === 'demand' && filter !== 'all' && opt.group !== filter) return false
      if (normQ) {
        const hay = (opt.title + ' ' + (opt.meta || '')).toLowerCase()
        if (!hay.includes(normQ)) return false
      }
      return true
    })
    const groups = kind === 'demand'
      ? Array.from(new Set(options.map(o => o.group).filter(Boolean)))
      : []
    const toggle = id => setPicked(prev => prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id])
    return ReactDOM.createPortal(
      h('div', {className:'kw kw-picker-shade', onMouseDown: e => { if (!busy && e.target === e.currentTarget) onClose() },
        onKeyDown: e => { if (e.key === 'Escape' && !busy) onClose() }},
        h('div', {role:'dialog', 'aria-modal':true, 'aria-label':title, className:'kw-picker-dialog'},
          between(
            h('strong', {className:'kw-picker-title'}, title),
            button('×', onClose, 'kw-close', {'aria-label':'关闭', disabled:busy})),
          h('div', {className:'kw-picker-controls'},
            h('input', {
              type:'text',
              autoFocus:true,
              value:q,
              onChange:e=>setQ(e.target.value),
              placeholder:kind==='task' ? '搜索任务标题…' : '搜索需求标题、系统或版本…',
              className:'kw-picker-search'
            }),
            h('div', {className:'kw-picker-tabs'},
              (kind === 'task'
                ? [['active','进行中'],['done','已完成'],['all','全部']]
                : [['all','全部'], ...groups.map(g => [g, g])]
              ).map(([val, labelText]) =>
                button(labelText, () => setFilter(val), 'kw-picker-tab' + (filter === val ? ' is-active' : ''), {key:val})))),
          h('div', {className:'kw-picker-list'},
            visible.length === 0
              ? h('div', {className:'kw-empty'}, '没有匹配的可选项')
              : visible.map(opt => {
                  const checked = picked.includes(opt.id)
                  return h('label', {key:opt.id, className:'kw-picker-item' + (checked ? ' is-checked' : '')},
                    h('input', {type:'checkbox', checked, onChange:() => toggle(opt.id)}),
                    h('div', {className:'kw-picker-item-body'},
                      h('div', {className:'kw-picker-item-title' + (opt.done ? ' is-done' : '')}, opt.title),
                      opt.meta && h('div', {className:'kw-picker-item-meta'}, opt.meta)))
                })),
          between(
            muted(picked.length ? '已选择 ' + picked.length + ' 项' : '可勾选多项后批量关联'),
            row(
              button('取消', onClose, 'kw-quiet', {disabled:busy}),
              button(busy ? '关联中…' : '确认关联' + (picked.length ? ' (' + picked.length + ')' : ''), () => onConfirm(picked), 'kw-primary', {disabled:busy || !picked.length}))))),
      document.body)
  }
  function Goals({data,items,dict,year,setYear,busy,run,reload,loading,page,openItem,openVersion,onTask,onFullChange,newGoalTick}) {
    const now = new Date()
    const currentYear = now.getFullYear()
    const currentQuarter = Math.ceil((now.getMonth()+1)/3)
    const initNav = page === 'goals' ? readGoalsNav() : { detailId: null, activeMsId: null }
    const [detailId,setDetailId]=useState(initNav.detailId)
    const [activeMsId,setActiveMsId]=useState(initNav.activeMsId)
    const [newProgress,setNewProgress]=useState('')
    const [sliderVal,setSliderVal]=useState(null)
    const [pickerKind,setPickerKind]=useState(null) // 'task' | 'demand' | null
    const [moreOpen,setMoreOpen]=useState(false)
    const [edit,setEdit]=useState(null)
    const [choosing,setChoosing]=useState(null)
    const [kept,setKept]=useState([])
    const [message,setMessage]=useState('')
    const [syncText,setSyncText]=useState('')
    useEffect(()=>{
      if(page!=='goals')return
      try { localStorage.setItem('korin_desk_goals_nav', JSON.stringify({ year, detailId: detailId || '', activeMsId: activeMsId || '' })) } catch {}
    },[page,year,detailId,activeMsId])
    useEffect(()=>{
      if(!message)return
      const timer=setTimeout(()=>setMessage(''),3000)
      return ()=>clearTimeout(timer)
    },[message])
    const [teamYear,setTeamYear]=useState(0)
    const activeGoal = detailId ? data.okrs.find(o => M.linked(o, detailId)) || null : null
    const activeMs = activeMsId ? data.milestones.find(m => M.linked(m, activeMsId)) || null : null
    const full = Boolean(activeGoal || activeMs)
    const products=new Map()
    const definitions=new Map()
    const register=(system,name)=>{
      const key=M.productKey(system,name)
      if(key)products.set(key,[system,name].filter(Boolean).join(' · '))
    }
    Object.entries(dict.milestonesBySystem || {}).forEach(([sys,entries])=>{
      entries.forEach(m=>{
        const name=typeof m==='string'?m:m.name
        register(sys,name)
        if(typeof m==='object')definitions.set(M.productKey(sys,name),m)
      })
    })
    items.filter(it=>it.demand_fields).forEach(it=>register(it.demand_fields.system || it.tags,it.special || it.demand_fields.milestone))
    const openGoal=g=>{setDetailId(g.id);setActiveMsId(null);setSliderVal(null);setMoreOpen(false)}
    const openMs=m=>{setActiveMsId(m.id);setNewProgress('');setSliderVal(null);setMoreOpen(false)}
    const close=()=>{setDetailId(null);setActiveMsId(null);setSliderVal(null);setMoreOpen(false)}
    const productKeysOf = m => Array.from(new Set([...(Array.isArray(m?.productKeys) ? m.productKeys : []), m?.productKey].filter(Boolean)))
    const start=(item,kind)=>{
      setEdit({
        ...item,
        kind,
        ...(kind==='goal' ? {year: item.year ? Number(item.year) : year, krs:parseKrs(item.result, item.krs)} : {productKeys:productKeysOf(item)})
      })
    }
    useEffect(()=>{onFullChange?.(full);return ()=>onFullChange?.(false)},[full])
    useEffect(()=>{if(newGoalTick>0)start({weight:0,year},'goal')},[newGoalTick])
    useEffect(()=>{
      if(!moreOpen)return
      const onDown=e=>{if(!e.target.closest?.('.kw-more-wrap'))setMoreOpen(false)}
      const onKey=e=>{if(e.key==='Escape')setMoreOpen(false)}
      document.addEventListener('mousedown',onDown)
      document.addEventListener('keydown',onKey)
      return ()=>{document.removeEventListener('mousedown',onDown);document.removeEventListener('keydown',onKey)}
    },[moreOpen])
    const goalName=id=>data.okrs.find(o=>M.linked(o,id))?.name || ''
    const status=m=>({pending:'未开始',in_progress:'进行中',done:'已完成'}[m.status]||'未开始')
    const goalMs=g=>data.milestones.filter(m=>M.linked(g,m.goalId)).sort((a,b)=>(Number(a.year)-Number(b.year))||(Number(a.quarter)-Number(b.quarter)))
    const events=(m,limit)=>m.events?.length ? h('div',{className:'kw-events-inline'},
      m.events.slice(0,limit).map((ev,i)=>h('div',{key:i,className:'kw-event-line'},muted(new Date(ev.at).toLocaleDateString()),h('span',null,ev.text)))) : null
    function goalCard(g) {
      const list=goalMs(g)
      const krList = parseKrs(g.result, g.krs).filter(k => k.text || k.deadline || k.metric)
      return h('section',{key:g.id,className:'kw-card kw-goal-card',onClick:()=>openGoal(g)},
        between(
          h('div',{className:'kw-goal-head'},
            button(g.name,e=>{e.stopPropagation();openGoal(g)},'kw-name'),
            g.description && h('p',{className:'kw-goal-desc'},g.description)),
          h('div',{className:'kw-weight-box'},muted('权重'),h('strong',{className:'kw-weight'},(g.weight || 0)+'%'))),
        krList.length > 0 && h('div',{className:'kw-card-krs'}, krList.map((k,i)=>
          h('div',{key:i,className:'kw-card-kr-row'},
            h('span',{className:'kw-kr-badge'},'KR'+(i+1)),
            k.deadline && h('span',{className:'kw-kr-deadline-pill'},k.deadline),
            h('span',{className:'kw-card-kr-text'},k.text || k.metric)))),
        between(
          h('span',{className:'kw-ms-stat'},'包含 ',h('b',null,list.length),' 个季度目标'),
          button('查看详情 →',e=>{e.stopPropagation();openGoal(g)},'kw-link')))
    }
    function editor() {
      if(!edit)return null
      const goal=edit.kind==='goal'
      const krs = goal ? (Array.isArray(edit.krs) ? edit.krs : parseKrs(edit.result, edit.krs)) : []
      const parentGoal = !goal ? data.okrs.find(o => M.linked(o, edit.goalId)) : null
      const parentKrs = parentGoal ? parseKrs(parentGoal.result, parentGoal.krs).filter(k => k.text || k.deadline || k.metric) : []
      const krChoices = [['', '暂不关联'], ...parentKrs.map((k, idx) => {
        const preview = (k.text || k.metric || '').slice(0, 26) + ((k.text || k.metric || '').length > 26 ? '…' : '')
        return [String(idx + 1), 'KR' + (idx + 1) + (preview ? ' · ' + preview : '')]
      })]
      const selectedKeys = goal ? [] : (Array.isArray(edit.productKeys) ? edit.productKeys : productKeysOf(edit))
      const toggleProductKey = key => {
        const exists = selectedKeys.includes(key)
        const nextKeys = exists ? selectedKeys.filter(k => k !== key) : [...selectedKeys, key]
        setEdit({
          ...edit,
          productKeys: nextKeys,
          productKey: nextKeys[0] || ''
        })
      }
      function field(name,title,type='text',required=false){
        return label(title,h(type==='area'?'textarea':'input',{type,required,min:0,max:100,step:'any',value:edit[name]??'',
          maxLength:type==='area'?2000:180,onChange:e=>setEdit({...edit,[name]:e.target.value})}))
      }
      const goalYears = Array.from(new Set([year - 1, year, year + 1, currentYear, currentYear + 1, Number(edit.year) || year]))
        .filter(y => y >= 2000 && y <= 2200).sort((a, b) => a - b)
      return modal((edit.id?'编辑':'新增')+(goal?'目标':'季度目标'),()=>setEdit(null),
        h('form',{className:'kw-form',onSubmit:e=>{
          e.preventDefault()
          const payload = goal
            ? {...edit, year: Number(edit.year) || year, krs, result: formatKrs(krs)}
            : {...edit, productKeys: selectedKeys, productKey: selectedKeys[0] || ''}
          run(()=>api.goalSave(payload),()=>{
            setEdit(null);setChoosing(null)
            if (goal && payload.year && payload.year !== year) setYear(payload.year)
            setMessage('已保存到 Korin Desk')
          })
        }},
          goal
            ? label('目标标题', h(AutoArea, {
                required: true,
                maxLength: 180,
                placeholder: '输入目标标题，支持自动换行…',
                value: edit.name ?? '',
                onChange: e => setEdit({...edit, name: e.target.value})
              }))
            : label('季度目标标题', h(AutoArea, {
                required: true,
                maxLength: 180,
                placeholder: '输入季度目标标题，支持自动换行…',
                value: edit.title ?? '',
                onChange: e => setEdit({...edit, title: e.target.value})
              })),
          goal ? h(React.Fragment,null,
            h('div',{className:'kw-form-row2'},
              label('所属年度',select('所属年度',Number(edit.year) || year,goalYears.map(y=>[y,y+' 年']),v=>setEdit({...edit,year:+v}))),
              field('weight','权重（%）','number',true)),
            h('div',{className:'kw-field'},
              between(h('span',null,'关键结果 KR'),
                button('＋ 新增 KR',()=>setEdit({...edit,krs:[...krs,{text:'',deadline:'',metric:''}]}),'kw-link')),
              h('datalist',{id:'kw-kr-deadline-opts'},
                ['Q1','Q2','Q3','Q4','Q1–Q2','Q2–Q3','Q3–Q4','全年'].map(v=>h('option',{key:v,value:v}))),
              h('div',{className:'kw-kr-list'}, krs.map((item,i)=>
                h('div',{key:i,className:'kw-kr-item'},
                  h('div',{className:'kw-kr-row'},
                    h('span',{className:'kw-kr-badge'},'KR'+(i+1)),
                    h(AutoArea,{
                      maxLength: 500,
                      placeholder: '输入 KR'+(i+1)+' 关键结果内容…',
                      value: item.text ?? '',
                      onChange: e => setEdit({...edit, krs: krs.map((x,j)=>j===i?{...x,text:e.target.value}:x)})
                    }),
                    krs.length > 1 && button('×',()=>setEdit({...edit,krs:krs.filter((_,j)=>j!==i)}),'kw-kr-del',{'aria-label':'删除 KR'+(i+1)})),
                  h('div',{className:'kw-kr-sub-grid'},
                    h('div',{className:'kw-kr-sub-cell'},
                      h('span',{className:'kw-kr-metric-label'},'完成时限'),
                      h('input',{
                        type: 'text',
                        list: 'kw-kr-deadline-opts',
                        maxLength: 40,
                        className: 'kw-kr-deadline-input',
                        placeholder: 'Q1 / 全年 / 日期',
                        value: item.deadline ?? '',
                        onChange: e => setEdit({...edit, krs: krs.map((x,j)=>j===i?{...x,deadline:e.target.value}:x)})
                      })),
                    h('div',{className:'kw-kr-sub-cell kw-kr-sub-grow'},
                      h('span',{className:'kw-kr-metric-label'},'量化指标'),
                      h(AutoArea,{
                        maxLength: 240,
                        className: 'kw-kr-metric-input',
                        placeholder: '如：覆盖 ≥ 5 个场景 / 交付率 100%',
                        value: item.metric ?? '',
                        onChange: e => setEdit({...edit, krs: krs.map((x,j)=>j===i?{...x,metric:e.target.value}:x)})
                      })))))))) :
            h(React.Fragment,null,
              label('季度',select('季度',edit.quarter,[1,2,3,4].map(n=>[n,'Q'+n]),v=>setEdit({...edit,quarter:+v}))),
              parentKrs.length > 0 && label('关联 KR',select('关联 KR',edit.krIndex ? String(edit.krIndex) : '',krChoices,v=>setEdit({...edit,krIndex:v ? +v : ''}))),
              h('div',{className:'kw-field'},
                between(h('span',null,'关联产品里程碑（可多选）'),
                  selectedKeys.length > 0 && muted('已选 '+selectedKeys.length+' 个')),
                products.size
                  ? h('div',{className:'kw-prod-list'}, [...products.entries()].map(([key,text])=>
                      h('label',{key,className:'kw-prod-opt'+(selectedKeys.includes(key)?' is-selected':'')},
                        h('input',{type:'checkbox',checked:selectedKeys.includes(key),onChange:()=>toggleProductKey(key)}),
                        h('span',null,text))))
                  : muted('暂无可选产品里程碑')),
              label('状态',select('状态',edit.status || 'pending',[['pending','未开始'],['in_progress','进行中'],['done','已完成']],
                status=>setEdit({...edit,status,statusChanged:true})))),
          field('description','简要介绍','area'),
          edit.selected && edit.selected.map((m,i)=>h('label',{className:'kw-field',key:m.id},m.year+' Q'+m.quarter,h('input',{
            required:true,value:m.title,onChange:e=>setEdit({...edit,selected:edit.selected.map((entry,j)=>j===i?{...entry,title:e.target.value}:entry)})}))),
          h('button',{className:'kw-primary',disabled:busy},'保存到我的目标')),busy)
    }
    function demandMeta(it) {
      const f = it.demand_fields || {}
      const sys = f.system || it.tags || ''
      const ver = f.iteration_version || f.version_no || f.planned_version || f.version || ''
      const st = f.status || it.status || ''
      return [sys, ver, st].filter(Boolean).join(' · ')
    }
    function renderQGoalRow(m) {
      return button(h(React.Fragment, null,
        h('span', {className:'kw-q-badge'}, (m.year && Number(m.year) !== year ? m.year + ' ' : '') + 'Q' + m.quarter),
        h('span', {className:'kw-qgoal-title'}, m.title),
        h('span', {className:'kw-status-pill ' + (m.status==='done'?'is-done':m.status==='in_progress'?'is-doing':'')}, status(m)),
        h('span', {className:'kw-demand-arrow'}, '→')),
        () => openMs(m), 'kw-qgoal-row', {key: m.id})
    }
    function milestoneDetails() {
      if (!activeMs) return null
      const m = activeMs
      const g = activeGoal || data.okrs.find(o => M.linked(o, m.goalId))
      const rel = M.related(m, false, data, items)
      const boundKeys = productKeysOf(m)
      const firstDef = boundKeys.length ? definitions.get(boundKeys[0]) : null
      const desc = m.description || firstDef?.description || ''
      const parentKrs = g ? parseKrs(g.result, g.krs).filter(k => k.text || k.deadline || k.metric) : []
      const linkedKr = m.krIndex && parentKrs[Number(m.krIndex) - 1] ? parentKrs[Number(m.krIndex) - 1] : null
      const evList = Array.isArray(m.events) ? m.events : []
      const savedPct = m.progress !== undefined && m.progress !== null && Number.isFinite(Number(m.progress))
        ? Math.max(0, Math.min(100, Math.round(Number(m.progress))))
        : (m.status === 'done' ? 100 : 0)
      const pct = sliderVal !== null ? sliderVal : savedPct
      const commitProgress = nextPct => {
        const clamped = Math.max(0, Math.min(100, Math.round(Number(nextPct) || 0)))
        setSliderVal(null)
        if (clamped === savedPct || busy) return
        const nextStatus = clamped >= 100 ? 'done' : clamped > 0 ? 'in_progress' : 'pending'
        run(() => api.goalSave({
          ...m,
          kind: 'milestone',
          progress: clamped,
          status: nextStatus,
          statusChanged: nextStatus !== m.status
        }), () => {
          setMessage('进度已更新为 ' + clamped + '%')
        })
      }
      const addProgress = () => {
        const text = newProgress.trim()
        if (!text || busy) return
        run(() => api.goalSave({ ...m, kind: 'milestone', event: text }), () => {
          setNewProgress('')
          setMessage('已记录进展')
        })
      }
      const removeProgress = idx => {
        if (!confirm('确认删除这条进展记录？')) return
        const nextEvents = evList.filter((_, j) => j !== idx)
        run(() => api.goalSave({ ...m, kind: 'milestone', events: nextEvents }), () => {
          setMessage('已删除进展记录')
        })
      }
      const removeMs = () => {
        const isMsRemote = Boolean(m.remoteId || (m.id && !String(m.id).startsWith('km_')))
        const tip = isMsRemote
          ? '确认删除该季度目标？这会同时删除 PlanZeal 中的对应里程碑（已关联任务和需求会保留）。'
          : '确认删除该季度目标？（已关联任务和需求会保留）'
        if (confirm(tip)) {
          run(() => api.milestoneDelete({ id: m.id, title: m.title, year: m.year }), () => {
            setActiveMsId(null)
            setMessage('已删除季度目标')
          })
        }
      }
      const editIcon = h('svg', {width:15, height:15, viewBox:'0 0 24 24', fill:'none', stroke:'currentColor', strokeWidth:1.9, strokeLinecap:'round', strokeLinejoin:'round', 'aria-hidden':true},
        h('path', {d:'M12 20h9'}),
        h('path', {d:'M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z'}))
      const trashIcon = h('svg', {width:15, height:15, viewBox:'0 0 24 24', fill:'none', stroke:'currentColor', strokeWidth:1.9, strokeLinecap:'round', strokeLinejoin:'round', 'aria-hidden':true},
        h('path', {d:'M3 6h18'}),
        h('path', {d:'M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2'}),
        h('path', {d:'M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6'}),
        h('path', {d:'M10 11v6'}),
        h('path', {d:'M14 11v6'}))
      return h('div', {className:'kw-detail-wrap'},
        between(
          button(g ? '← 返回 OKR 详情' : '← 返回我的目标', () => setActiveMsId(null), 'kw-link'),
          row(
            button(editIcon, () => start(m, 'milestone'), 'kw-icon-btn', {title:'编辑', 'aria-label':'编辑', disabled: busy}),
            button(trashIcon, removeMs, 'kw-icon-btn is-danger', {title:'删除', 'aria-label':'删除', disabled: busy}))),
        h('section', {className:'kw-card'},
          between(
            row(
              h('span', {className:'kw-q-badge'}, (m.year || year) + ' · Q' + m.quarter),
              h('h2', null, m.title)),
            h('span', {className:'kw-status-pill ' + (m.status==='done'?'is-done':m.status==='in_progress'?'is-doing':'')}, status(m))),
          linkedKr && h('div', {className:'kw-ms-kr-ref'},
            h('span', {className:'kw-kr-badge'}, 'KR' + m.krIndex),
            h('span', null, linkedKr.text || linkedKr.metric)),
          desc && h('div', {className:'kw-info-block'}, muted('简要介绍'), h('p', null, desc)),
          boundKeys.length > 0 && h('div', {className:'kw-bound-tags kw-info-block'},
            muted('关联产品里程碑：'),
            boundKeys.map(k => h('span', {key:k, className:'kw-bound-pill'}, products.get(k) || '原产品里程碑有变更，请核对')))),
        h('section', {className:'kw-card'},
          between(
            h('div', null, h('div', {className:'kw-section-tag'}, '进度记录'), h('h3', null, '共 ' + evList.length + ' 条')),
            null),
          h('div', {className:'kw-progress-form'},
            h(AutoArea, {
              maxLength: 2000,
              placeholder: '输入最新进展、关键结论或阻塞项（Cmd/Ctrl + Enter 提交）…',
              value: newProgress,
              onChange: e => setNewProgress(e.target.value),
              onKeyDown: e => { if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') { e.preventDefault(); addProgress() } }
            }),
            button('记录', addProgress, 'kw-primary', {disabled: busy || !newProgress.trim()})),
          evList.length > 0
            ? h('div', {className:'kw-progress-list'}, evList.map((ev, idx) =>
                h('div', {key: idx, className:'kw-progress-item'},
                  h('span', {className:'kw-progress-date'}, new Date(ev.at).toLocaleDateString()),
                  h('div', {className:'kw-progress-text'}, ev.text),
                  button('×', () => removeProgress(idx), 'kw-progress-del', {'aria-label':'删除进展', title:'删除', disabled: busy}))))
            : muted('暂无进度记录')),
        h('section', {className:'kw-card'},
          between(
            h('div', null, h('div', {className:'kw-section-tag'}, '关联任务'), h('h3', null, '共 ' + rel.tasks.length + ' 条')),
            button('+ 关联任务', () => setPickerKind('task'), 'kw-link-task-trigger', {disabled:busy})),
          rel.tasks.length > 0
            ? h('div', {className:'kw-demand-rows'}, rel.tasks.map(t => {
                const done = t.status === 'done'
                const unlinkTask = e => {
                  e.stopPropagation()
                  if (!confirm('确认取消该任务与当前季度目标的关联？任务本身会保留。')) return
                  const patch = { id: t.id, milestoneId: '' }
                  const isLocal = String(t.id).startsWith('lt_') || t.__source === 'local'
                  run(() => isLocal ? api.localTaskEdit(patch) : editorApi().pzEditTask(patch), () => {
                    setMessage('已取消关联')
                  })
                }
                return h('div', {key: t.id, className:'kw-demand-row kw-task-link-row', onClick: () => onTask(t)},
                  h('span', {className:'kw-task-dot' + (done ? ' is-done' : '')}, done ? '✓' : ''),
                  h('span', {className:'kw-demand-title' + (done ? ' is-done' : '')}, (t.parentTitle ? t.parentTitle + ' / ' : '') + (t.title || '未命名任务')),
                  t.deadline && h('span', {className:'kw-demand-meta'}, String(t.deadline).slice(5)),
                  button('×', unlinkTask, 'kw-progress-del', {title:'取消关联', 'aria-label':'取消关联', disabled: busy}))
              }))
            : muted('暂无关联任务')),
        h('section', {className:'kw-card'},
          between(
            h('div', null, h('div', {className:'kw-section-tag'}, '关联需求'), h('h3', null, '共 ' + rel.demands.length + ' 条')),
            button('+ 关联需求', () => setPickerKind('demand'), 'kw-link-task-trigger', {disabled:busy})),
          rel.demands.length > 0
            ? h('div', {className:'kw-demand-rows'}, rel.demands.map(it => {
                const directIds = Array.isArray(m.linkedDemandIds) ? m.linkedDemandIds.map(String) : []
                const isDirect = directIds.includes(String(it.id))
                const unlinkDemand = e => {
                  e.stopPropagation()
                  if (!confirm('确认取消该需求与当前季度目标的关联？原需求会保留。')) return
                  const nextIds = directIds.filter(id => id !== String(it.id))
                  run(() => api.goalSave({ ...m, kind: 'milestone', linkedDemandIds: nextIds }), () => {
                    setMessage('已取消关联需求')
                  })
                }
                return h('div', {key: it.id, className:'kw-demand-row kw-task-link-row', onClick: () => openItem(it)},
                  h('span', {className:'kw-demand-title'}, it.title),
                  h('span', {className:'kw-demand-meta'}, demandMeta(it)),
                  isDirect
                    ? button('×', unlinkDemand, 'kw-progress-del', {title:'取消关联', 'aria-label':'取消关联', disabled: busy})
                    : h('span', {className:'kw-demand-arrow'}, '→'))
              }))
            : muted('暂无关联需求')))
    }
    function details() {
      if (!activeGoal) return null
      const g = activeGoal
      const list = goalMs(g)
      const krList = parseKrs(g.result, g.krs).filter(k => k.text || k.deadline || k.metric)
      const isRemote = Boolean(g.remoteId || (g.id && !String(g.id).startsWith('kg_')))
      const ungrouped = list.filter(m => !m.krIndex || Number(m.krIndex) < 1 || Number(m.krIndex) > krList.length)
      const plusCircle = h('svg', {width:15, height:15, viewBox:'0 0 24 24', fill:'none', stroke:'currentColor', strokeWidth:2.1, strokeLinecap:'round', strokeLinejoin:'round', 'aria-hidden':true},
        h('path', {d:'M12 5v14'}),
        h('path', {d:'M5 12h14'}))
      return h('div',{className:'kw-detail-wrap'},
        between(
          button('← 返回我的目标',close,'kw-link'),
          row(
            syncText && h('span',{className:'kw-syncing-pill',role:'status'},h('span',{className:'kw-spinner','aria-hidden':true}),syncText),
            h('div',{className:'kw-more-wrap'},
              button(tr('More ▾','更多 ▾'),()=>setMoreOpen(v=>!v),'kw-quiet kw-more-btn',{'aria-expanded':moreOpen,'aria-haspopup':'menu',disabled:busy}),
              moreOpen && h('div',{className:'kw-dropdown',role:'menu'},
                button(tr('Edit','编辑'),()=>{setMoreOpen(false);start(g,'goal')},'kw-dropdown-item',{role:'menuitem',disabled:busy}),
                button(tr('Push to PlanZeal','推送到 PlanZeal'),()=>{
                  setMoreOpen(false)
                  if(confirm('推送该目标和所有年度中待同步的季度目标？关键结果补充、进展记录和产品里程碑关联保存在本地。')) {
                    setSyncText('同步到 PlanZeal 中…')
                    run(async ()=>{
                      try { return await api.goalPublish(g.id) }
                      finally { setSyncText('') }
                    },()=>{setMessage('✓ 已同步到 PlanZeal')})
                  }
                },'kw-dropdown-item',{role:'menuitem',disabled:busy||disabled()}),
                h('div',{className:'kw-dropdown-sep'}),
                button(tr('Delete','删除'),()=>{
                  setMoreOpen(false)
                  const tip = isRemote
                    ? '确认删除该 OKR？这会同时归档 PlanZeal 中的对应目标，并移除本地关联的季度目标记录（已关联任务和需求会保留）。'
                    : '确认删除该 OKR 及其本地季度目标？已关联任务和需求会保留。'
                  if(confirm(tip)) run(()=>api.goalDelete(g.id),()=>{close();setMessage('已删除目标')})
                },'kw-dropdown-item is-danger',{role:'menuitem',disabled:busy}))))),
        h('section',{className:'kw-card'},
          between(
            h('div',{className:'kw-goal-head'},
              h('div',{className:'kw-section-tag'},'OKR 基础信息'),
              h('h2',null,g.name)),
            h('div',{className:'kw-weight-box'},muted('权重'),h('strong',{className:'kw-weight'},(g.weight || 0)+'%'))),
          g.description && h('div',{className:'kw-info-block'},muted('简要描述'),h('p',null,g.description)),
          row(muted('共 ' + krList.length + ' 条 KR · ' + list.length + ' 个季度目标'))),
        krList.map((k, i) => {
          const groupMs = list.filter(m => Number(m.krIndex) === i + 1)
          return h('section',{key:'kr-'+i,className:'kw-card kw-kr-group'},
            between(
              h('div',{className:'kw-kr-group-head'},
                h('span',{className:'kw-kr-badge'},'KR'+(i+1)),
                h('div',{className:'kw-kr-view-body'},
                  h('div',{className:'kw-kr-view-main'},
                    k.deadline && h('span',{className:'kw-kr-deadline-pill'},k.deadline),
                    k.text && h('strong',{className:'kw-kr-group-title'},k.text)),
                  k.metric && h('div',{className:'kw-kr-view-metric'},h('span',null,'量化指标'),k.metric))),
              button(plusCircle,()=>start({
                goalId: g.id,
                year,
                quarter: inferQuarterFromKr(k, currentQuarter),
                krIndex: i + 1,
                title: '',
                description: ''
              },'milestone'),'kw-add-circle',{title:'新增季度目标','aria-label':'新增季度目标',disabled:busy})),
            groupMs.length > 0
              ? h('div',{className:'kw-qgoal-list'}, groupMs.map(renderQGoalRow))
              : muted('暂无拆解的季度目标'))
        }),
        (ungrouped.length > 0 || !krList.length) && h('section',{className:'kw-card kw-kr-group'},
          between(
            h('div',null,
              h('div',{className:'kw-section-tag'}, krList.length ? '未归属 KR' : '季度目标'),
              h('h3',null,'共 ' + ungrouped.length + ' 个季度目标')),
            button(plusCircle,()=>start({goalId:g.id,year,quarter:currentQuarter},'milestone'),'kw-add-circle',{title:'新增季度目标','aria-label':'新增季度目标',disabled:busy})),
          ungrouped.length > 0
            ? h('div',{className:'kw-qgoal-list'}, ungrouped.map(renderQGoalRow))
            : muted('暂无季度目标')))
    }
    function team(){
      const all=data.teamMilestones
      const years=[...new Set(all.map(m=>m.year))].sort()
      const filtered=all.filter(m=>!teamYear || m.year===teamYear)
      const ids=[...new Set(filtered.map(m=>m.okrId))]
      return h(React.Fragment,null,
        between(h('strong',null,[data.leader?.displayName || '主管目标',data.leader?.teamName].filter(Boolean).join(' · ')),
          row(muted(choosing?'选择承接范围':'只读预览'),!choosing && select('年度',teamYear,[[0,'全部年度'],...years.map(y=>[y,y+' 年'])],v=>setTeamYear(+v)))),
        !loading && !ids.length && h('div',{className:'kw-empty'},'暂无可承接的主管里程碑'),
        ids.filter(id=>!choosing || choosing===id).map(id=>{
          const list=filtered.filter(m=>m.okrId===id)
          const name=list[0].okrName, editing=choosing===id
          const own=data.okrs.find(o=>o.sourceId===id)
          const remaining=list.filter(m=>!data.milestones.some(x=>x.sourceId===m.id))
          return h('section',{className:'kw-card',key:id},
            between(h('h3',null,name),editing?
              button('取消',()=>setChoosing(null),'kw-link'):
              button(own?'补充承接':'选择承接范围',()=>{
                if(confirm('开始选择承接范围？只修改个人草稿，不影响主管目标或已有任务。')){
                  setKept(remaining.map(m=>m.id));setChoosing(id)
                }
              },'kw-link')),
            list.map(m=>h('label',{key:m.id,className:'kw-list'},
              editing && h('input',{type:'checkbox',checked:kept.includes(m.id),disabled:!remaining.includes(m),
                onChange:e=>setKept(e.target.checked?[...kept,m.id]:kept.filter(i=>i!==m.id))}),
              muted(m.year+' Q'+m.quarter),m.title,muted(status(m)))),
            editing && button('生成个人草稿 · '+kept.length,()=>start({...own,name:own?.name || name,sourceId:id,weight:own?.weight ?? 0,
              selected:remaining.filter(m=>kept.includes(m.id))},'goal'),'kw-primary',{disabled:!kept.length}))
        }))
    }
    return h(React.Fragment,null,
      (syncText || message) && ReactDOM.createPortal(
        h('div',{className:'kw-toast' + (syncText ? ' is-syncing' : ''),role:'status'},
          syncText ? h(React.Fragment,null,h('span',{className:'kw-spinner is-light','aria-hidden':true}),syncText) : message),
        document.body),
      activeMs ? milestoneDetails() : activeGoal ? details() : (page==='align' ? team() : h(React.Fragment,null,
        !loading && !data.okrs.length && h('div',{className:'kw-empty'},'暂无个人目标。可自行新增，或从「向上对齐」生成个人草稿。'),
        !loading && data.okrs.map(goalCard))),
      editor(),
      pickerKind && activeMs && (function () {
        const m = activeMs
        const g = activeGoal || data.okrs.find(o => M.linked(o, m.goalId))
        const rel = M.related(m, false, data, items)
        if (pickerKind === 'task') {
          const linkedIds = new Set(rel.tasks.map(t => t.id))
          const options = data.tasks
            .filter(t => t && t.id && !linkedIds.has(t.id) && !t.parentId)
            .map(t => ({
              id: t.id,
              title: t.title || '未命名任务',
              done: t.status === 'done',
              meta: [t.status === 'done' ? '已完成' : '进行中', t.deadline && '截止 ' + String(t.deadline).slice(5)].filter(Boolean).join(' · ')
            }))
          return h(LinkPickerModal, {
            kind: 'task',
            title: '关联任务',
            options,
            busy,
            onClose: () => setPickerKind(null),
            onConfirm: ids => {
              run(async () => {
                for (const id of ids) {
                  const target = data.tasks.find(t => t.id === id)
                  if (!target) continue
                  const patch = { id: target.id, okrId: m.goalId, okrName: g?.name || '', milestoneId: m.id }
                  const isLocal = String(target.id).startsWith('lt_') || target.__source === 'local'
                  await (isLocal ? api.localTaskEdit(patch) : editorApi().pzEditTask(patch))
                }
              }, () => { setPickerKind(null); setMessage('已关联 ' + ids.length + ' 项任务') })
            }
          })
        }
        const linkedDemandSet = new Set(rel.demands.map(it => String(it.id)))
        const options = items
          .filter(it => it && it.id && it.demand_fields && !linkedDemandSet.has(String(it.id)))
          .map(it => ({
            id: String(it.id),
            title: it.title || '未命名需求',
            group: String(it.demand_fields?.system || it.tags || '').trim(),
            meta: demandMeta(it)
          }))
        return h(LinkPickerModal, {
          kind: 'demand',
          title: '关联需求',
          options,
          busy,
          onClose: () => setPickerKind(null),
          onConfirm: ids => {
            const existing = Array.isArray(m.linkedDemandIds) ? m.linkedDemandIds.map(String) : []
            const nextIds = Array.from(new Set([...existing, ...ids]))
            run(() => api.goalSave({ ...m, kind: 'milestone', linkedDemandIds: nextIds }),
              () => { setPickerKind(null); setMessage('已关联 ' + ids.length + ' 条需求') })
          }
        })
      })())
  }
  function Radar({rows,hasTasks}) {
    if (rows.length<3) return h('div',{className:'kw-empty'},'至少 3 个目标才能绘制雷达图')
    const max=Math.max(40,Math.ceil(Math.max(...rows.flatMap(r=>[r.weight,r.actual]))/10)*10)
    const point=(i,r)=>[180+Math.sin(2*Math.PI*i/rows.length)*r,155-Math.cos(2*Math.PI*i/rows.length)*r]
    const poly=(get,props)=>h('polygon',{points:rows.map((r,i)=>point(i,115*get(r)/max).join(',')).join(' '),...props})
    return h('div',{className:'kw-plot'},
      h('svg',{viewBox:'0 0 360 310',role:'img','aria-label':'目标权重与实际任务占比'},
        [1,2,3,4].map(n=>poly(()=>max*n/4,{key:n,fill:'none',stroke:'#dce4f2'})),
        rows.map(({goal},i)=>{
          const [x,y]=point(i,115), [tx,ty]=point(i,136)
          return h('g',{key:goal.id},h('line',{x1:180,y1:155,x2:x,y2:y,stroke:'#dce4f2'}),
            h('text',{x:tx,y:ty+4,textAnchor:'middle',fontSize:13,fill:'#344054'},'O'+(i+1),h('title',null,goal.name)))
        }),
        hasTasks && poly(r=>r.actual,{fill:'#0022ab',fillOpacity:.16,stroke:'#0022ab',strokeWidth:2.3}),
        poly(r=>r.weight,{fill:'none',stroke:'#5b687c',strokeWidth:1.8,strokeDasharray:'5 4'}),
        hasTasks && rows.map((r,i)=>{
          const [cx,cy]=point(i,r.actual*115/max)
          return h('circle',{key:i,cx,cy,r:3.6,fill:'#0022ab',stroke:'white'},h('title',null,r.goal.name+' '+ +r.actual.toFixed(1)+'%'))
        })),row(muted('┄┄ 目标权重'),h('span',{className:'kw-blue'},'■ 实际分布'),muted('外圈 '+max+'%')))
  }
  function Analysis({data,onTask,setYear,loading}) {
    const [unit,setUnit]=useState('month')
    const [date,setDate]=useState(new Date())
    const [selected,setSelected]=useState(null)
    const [goalYearChoice,setGoalYearChoice]=useState('')
    const [start,end]=M.dates(unit,date)
    const move=direction=>{
      const d=direction===0?new Date():new Date(start)
      if(direction && unit==='week')d.setDate(d.getDate()+direction*7)
      else if(direction)d.setMonth(d.getMonth()+direction*(unit==='quarter'?3:1))
      setDate(d);setYear(d.getFullYear());setSelected(null)
    }
    const year=start.getFullYear(),month=start.getMonth()+1
    const availableGoalYears = Array.from(new Set(data.okrs.map(o => Number(o.year)).filter(Boolean))).sort((a,b) => b - a)
    const defaultGoalYear = availableGoalYears.includes(year) ? String(year) : (availableGoalYears[0] ? String(availableGoalYears[0]) : 'all')
    const activeGoalYear = goalYearChoice || defaultGoalYear
    const scopedOkrs = activeGoalYear === 'all'
      ? data.okrs
      : data.okrs.filter(o => !o.year || Number(o.year) === Number(activeGoalYear))
    const scopedGoalIds = new Set(scopedOkrs.map(o => o.id))
    const scopedMeta = {
      ...data,
      okrs: scopedOkrs,
      milestones: data.milestones.filter(m => scopedGoalIds.has(m.goalId))
    }
    const title=unit==='quarter'?year+' 年 Q'+Math.ceil(month/3):unit==='month'?year+' 年 '+month+' 月':
      start.toLocaleDateString()+' – '+new Date(+end-1).toLocaleDateString()
    const {completed,missing,rows}=M.distribution(data.tasks,scopedMeta,start,end)
    const group=rows.find(r=>r.goal.id===selected)
    const tasks=selected==='missing'?missing:group?.list || []
    const n=completed.length
    const goalYearOpts = [
      ...availableGoalYears.map(y => [String(y), y + ' 年目标']),
      ...(availableGoalYears.length > 1 ? [['all', '全部目标']] : [])
    ]
    return h(React.Fragment,null,between(segment([['week','周'],['month','月'],['quarter','季度']],unit,v=>{setUnit(v);setSelected(null)}),
      row(
        goalYearOpts.length > 0 && h('div',{className:'kw-goal-year-select'},
          select('对比目标年度', activeGoalYear, goalYearOpts, v => { setGoalYearChoice(v); setSelected(null) })),
        button('‹',()=>move(-1),'kw-quiet',{'aria-label':'前一期'}),
        button(title,()=>move(0),'kw-link',{title:'回到本期'}),
        button('›',()=>move(1),'kw-quiet',{'aria-label':'后一期'}))),
      !loading && h('section',{className:'kw-card'},
        row(h('strong',{className:'kw-kpi'},n),h('div',null,h('h3',null,'已完成任务'),muted((n-missing.length)+' 项关联目标，'+missing.length+' 项未关联'))),
        h('div',{className:'kw-analysis'},
          h(Radar,{rows,hasTasks:n>0}),
          h('div',null,h('div',{className:'kw-stat'},muted('目标'),muted('权重'),muted('实际'),muted('差值¹')),
            rows.map(({goal,weight,actual},i)=>{
              const diff=+(actual-weight).toFixed(1)
              return button(h(React.Fragment,null,h('span',null,'O'+(i+1)+'　'+goal.name),h('span',null,weight+'%'),
                h('b',{className:'kw-blue'},n?+actual.toFixed(1)+'%':'—'),h('span',{className:diff<0?'kw-orange':''},n?(diff>0?'+':'')+diff:'—')),
                ()=>setSelected(selected===goal.id?null:goal.id),'kw-stat',{key:goal.id,'aria-pressed':selected===goal.id})
            }),muted('¹ 实际占比与权重相差的百分点'))),
        between(muted('按本期全部已完成任务数计算，含未关联任务'),button('未关联目标　'+missing.length+' 项 ›',()=>setSelected(selected==='missing'?null:'missing'),'kw-orange')),
        selected && h('div',null,h('h3',null,(group?.goal.name || '未关联目标')+' · '+tasks.length+' 项'),
          tasks.map(t=>button(t.parentTitle ? (t.parentTitle + ' / ' + t.title) : t.title,()=>onTask(t),'kw-list',{key:t.id})))))
  }
  window.KorinWork={Tabs,Workspace,GoalPicker,Summary,Push,editorApi}
})()
