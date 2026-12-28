// Presentation layer for WeeklyReviewView. All counts refer to the selected week.
(function () {
  const { createElement: h, useState, useRef, useEffect } = window.React;
  const tr = (en, zh) => window.KorinI18n?.isZh() ? zh : en;
  const shortDate = date => date.slice(5, 10).replace('-', '/');
  const paths = {
    people: 'M15 20v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M12 7a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0ZM16 4a3.5 3.5 0 0 1 0 6.5M18 14a4 4 0 0 1 4 4v2',
    completed: 'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0ZM8 12l2.8 2.8L16 9.5',
    ongoing: 'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0ZM12 6.8V12l3.6 2.1',
    back: 'M19 12H5m6-6-6 6 6 6', prev: 'm14 6-6 6 6 6', next: 'm10 6 6 6-6 6',
    down: 'm6 9 6 6 6-6', play: 'M3 4h18v13H3zM12 17v4m-4 0h8M10 8l4 2.5-4 2.5z',
    edit: 'M4 16 16 4a2.83 2.83 0 0 1 4 4L8 20l-5 1zM14 6l4 4', close: 'm6 6 12 12M6 18 18 6'
  };
  const icon = name => h('svg', { width: 16, height: 16, viewBox: '0 0 24 24', strokeWidth: 1.75,
    fill: 'none', stroke: 'currentColor', strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true },
    h('path', { d: paths[name] }));
  const btn = (label, action, cls = '', options = {}) =>
    h('button', { type: 'button', className: cls, onClick: action, ...options }, label);
  const arrow = (name, title, action, disabled) => btn(icon(name), action, 'wr-arrow', { title, 'aria-label': title, disabled });

  // Parent task title for a task row (live rows carry parentTitle; archived rows may only have pzTask.parentId).
  function taskParentTitle(row, allRows) {
    if (!row) return '';
    if (row.parentTitle) return String(row.parentTitle);
    const task = row.pzTask || row;
    if (!task.parentId) return '';
    for (const other of (allRows || [])) {
      const otherTask = other && (other.pzTask || other);
      if (otherTask && String(otherTask.id) === String(task.parentId)) {
        return String(otherTask.title || other.title || '');
      }
    }
    return '';
  }

  function taskDisplayTitle(row, allRows) {
    const parent = taskParentTitle(row, allRows);
    return parent ? (parent + ' / ' + row.title) : row.title;
  }

  const URGENCY_RANK = {
    urgent_important: 1, q1: 1, '紧急且重要': 1, '紧急重要': 1,
    important_not_urgent: 2, q2: 2, '重要不紧急': 2, '重要': 2,
    urgent_not_important: 3, q3: 3, '紧急不重要': 3, '紧急': 3,
    not_urgent_not_important: 4, q4: 4, '不紧急不重要': 4, '一般': 4, '常规': 4
  };

  function taskUrgencyRank(row) {
    if (!row) return 5;
    const task = row.pzTask || row;
    const q = String(task.quadrant || task.originalAssigned?.quadrant || row.quadrant || '').trim().toLowerCase();
    if (URGENCY_RANK[q]) return URGENCY_RANK[q];
    const lbl = String(row.quadrantLabel || '').trim();
    if (URGENCY_RANK[lbl]) return URGENCY_RANK[lbl];
    return 5;
  }

  function sortTasksByParentAndUrgency(list, allRows) {
    const items = Array.isArray(list) ? list.slice() : [];
    if (items.length <= 1) return items;
    const pool = Array.isArray(allRows) && allRows.length ? allRows : items;
    const parentIdsInList = new Set();
    const parentTitlesInList = new Set();
    items.forEach(row => {
      const task = row && (row.pzTask || row);
      if (task && task.parentId) parentIdsInList.add(String(task.parentId));
      const pt = taskParentTitle(row, pool);
      if (pt) parentTitlesInList.add(pt);
    });

    const groups = new Map();
    items.forEach((row, idx) => {
      const task = row && (row.pzTask || row);
      const id = task && task.id != null ? String(task.id) : '';
      const pid = task && task.parentId ? String(task.parentId) : '';
      const pt = taskParentTitle(row, pool);
      const isChild = Boolean(pid || pt);
      const isParent = Boolean((id && parentIdsInList.has(id)) || (row && row.title && parentTitlesInList.has(String(row.title))));
      let groupKey;
      if (pid) groupKey = 'id:' + pid;
      else if (pt) groupKey = 'title:' + pt;
      else if (isParent && id) groupKey = 'id:' + id;
      else if (isParent && row && row.title) groupKey = 'title:' + String(row.title);
      else groupKey = 'solo:' + (id || row?.key || idx);

      const rank = taskUrgencyRank(row);
      const score = Number(row?.priorityScore || task?.priorityScore || 0);
      if (!groups.has(groupKey)) {
        groups.set(groupKey, {
          key: groupKey,
          hasHierarchy: isChild || isParent,
          groupLabel: pt || String(row?.title || ''),
          bestRank: rank,
          bestScore: score,
          entries: []
        });
      }
      const g = groups.get(groupKey);
      if (isChild || isParent) g.hasHierarchy = true;
      if (!isChild && row && row.title) g.groupLabel = String(row.title);
      if (rank < g.bestRank) g.bestRank = rank;
      if (score > g.bestScore) g.bestScore = score;
      g.entries.push({ row, isChild, rank, score, idx });
    });

    const orderedGroups = [...groups.values()].sort((a, b) =>
      Number(b.hasHierarchy) - Number(a.hasHierarchy) ||
      a.bestRank - b.bestRank ||
      b.bestScore - a.bestScore ||
      a.groupLabel.localeCompare(b.groupLabel, 'zh-CN')
    );

    const result = [];
    for (const g of orderedGroups) {
      g.entries.sort((a, b) =>
        Number(a.isChild) - Number(b.isChild) ||
        a.rank - b.rank ||
        b.score - a.score ||
        a.idx - b.idx
      );
      for (const e of g.entries) result.push(e.row);
    }
    return result;
  }

  function isSubTaskRow(row) {
    if (!row) return false;
    const task = row.pzTask || row;
    return Boolean(task.parentId || row.parentTitle);
  }

  function taskIdOf(row) {
    if (!row) return '';
    const task = row.pzTask || row;
    if (task && task.id != null && String(task.id).trim()) return String(task.id);
    if (row.pzId != null && String(row.pzId).trim()) return String(row.pzId);
    if (row.itemId != null && String(row.itemId).trim()) return String(row.itemId);
    return '';
  }

  function taskParentIdOf(row) {
    if (!row) return '';
    const task = row.pzTask || row;
    if (task && task.parentId != null && String(task.parentId).trim()) return String(task.parentId);
    if (row.parentId != null && String(row.parentId).trim()) return String(row.parentId);
    return '';
  }

  function compareByUrgencyDesc(a, b) {
    const ra = taskUrgencyRank(a);
    const rb = taskUrgencyRank(b);
    if (ra !== rb) return ra - rb;
    const sa = Number(a?.priorityScore || a?.pzTask?.priorityScore || 0);
    const sb = Number(b?.priorityScore || b?.pzTask?.priorityScore || 0);
    if (sa !== sb) return sb - sa;
    return String(a?.title || '').localeCompare(String(b?.title || ''), 'zh-CN');
  }

  function compareSubtasksByDeadlineDesc(a, b) {
    const da = String(a?.deadline || a?.pzTask?.deadline || '').slice(0, 10);
    const db = String(b?.deadline || b?.pzTask?.deadline || '').slice(0, 10);
    if (da !== db) {
      if (!da) return 1;
      if (!db) return -1;
      return db.localeCompare(da);
    }
    return compareByUrgencyDesc(a, b);
  }

  // Ongoing parents show sub-tasks without a deadline first (newest created
  // first), followed by dated sub-tasks in descending deadline order.
  function compareOngoingSubtasks(a, b) {
    const da = String(a?.deadline || a?.pzTask?.deadline || '').slice(0, 10);
    const db = String(b?.deadline || b?.pzTask?.deadline || '').slice(0, 10);
    if (!da !== !db) return da ? 1 : -1;
    if (da && db && da !== db) return db.localeCompare(da);
    if (!da && !db) {
      const ta = Date.parse(String(a?.createdAt || a?.pzTask?.createdAt || '')) || 0;
      const tb = Date.parse(String(b?.createdAt || b?.pzTask?.createdAt || '')) || 0;
      if (ta !== tb) return tb - ta;
    }
    return compareByUrgencyDesc(a, b);
  }

  function buildTaskGroups(data) {
    const rawCompleted = Array.isArray(data?.completedAffairs) ? data.completedAffairs : [];
    const rawOngoing = Array.isArray(data?.otherAffairs) ? data.otherAffairs : [];
    const allRows = [...rawCompleted, ...rawOngoing];

    const doneParents = rawCompleted.filter(r => r && !isSubTaskRow(r)).sort(compareByUrgencyDesc);
    const ongoingParents = rawOngoing.filter(r => r && !isSubTaskRow(r)).sort(compareByUrgencyDesc);

    const childrenByParentId = new Map();
    const childrenByParentTitle = new Map();
    const pushChild = (row, completedThisWeek) => {
      if (!row || !isSubTaskRow(row)) return;
      const entry = { row, completedThisWeek };
      const pid = taskParentIdOf(row);
      const pt = taskParentTitle(row, allRows);
      if (pid) {
        if (!childrenByParentId.has(pid)) childrenByParentId.set(pid, []);
        childrenByParentId.get(pid).push(entry);
      } else if (pt) {
        if (!childrenByParentTitle.has(pt)) childrenByParentTitle.set(pt, []);
        childrenByParentTitle.get(pt).push(entry);
      }
    };

    rawCompleted.forEach(r => pushChild(r, true));
    rawOngoing.forEach(r => pushChild(r, false));

    const attachSubtasks = (parent, compareSubtasks = compareSubtasksByDeadlineDesc) => {
      const pid = taskIdOf(parent);
      const title = String(parent?.title || '').trim();
      const matched = [];
      const seen = new Set();
      const collect = list => {
        for (const item of (list || [])) {
          const cid = taskIdOf(item.row) || item.row.key || item.row.title;
          if (seen.has(cid)) continue;
          seen.add(cid);
          matched.push(item);
        }
      };
      if (pid) collect(childrenByParentId.get(pid));
      if (title) collect(childrenByParentTitle.get(title));
      matched.sort((a, b) => compareSubtasks(a.row, b.row));
      return { parent, subtasks: matched };
    };

    return {
      done: doneParents.map(parent => attachSubtasks(parent)),
      ongoing: ongoingParents.map(parent => attachSubtasks(parent, compareOngoingSubtasks))
    };
  }

  function overview(groups, data, manual, status) {
    const rows = groups.flatMap(g => g.rows);
    const versions = groups.filter(g => g.version).length;
    const issues = new Map();
    for (const group of groups) {
      for (const [note, sources] of group.issues) {
        issues.set(note, (issues.get(note) || []).concat(sources));
      }
    }
    const extra = (manual || '').trim();
    if (extra && extra !== [...issues.keys()].join('；')) issues.set(extra, issues.get(extra) || []);
    const n = rows.length;
    const done = (data.completedAffairs || []).filter(r => !isSubTaskRow(r)).length;
    const open = (data.otherAffairs || []).filter(r => !isSubTaskRow(r)).length;
    const states = new Set(rows.map(r => r.status));
    const state = states.size === 1 ? rows[0].status : '';
    const label = state && (window.KorinLabels?.status?.(state) || state);
    let title = n ? tr(n + (n === 1 ? ' spec' : ' specs') + (state ? ' · ' + label : ''), state ? n + ' 条需求' + label : '本周跟进 ' + n + ' 条需求')
      : done ? tr(done + ' tasks completed', '本周完成 ' + done + ' 项任务')
      : open ? tr(open + ' open tasks', '本周跟进 ' + open + ' 项任务') : '';
    const attention = status === 'blocked' ? tr('Blocked', '进度受阻')
      : issues.size ? tr(issues.size + ' to discuss', issues.size + ' 项需协调')
      : status === 'at_risk' ? tr('At risk', '进度有风险') : '';
    title = [title, attention].filter(Boolean).join(tr(' · ', '，'));
    const info = [
      versions && tr(versions + (versions === 1 ? ' release' : ' releases'), '涉及 ' + versions + ' 个版本'),
      n && done && tr(done + ' completed tasks', '本周完成 ' + done + ' 项任务'),
      (n || done) && open && tr(open + ' open tasks', open + ' 项任务跟进中')
    ].filter(Boolean);
    return { title: title || tr('Weekly review', '本周工作回顾'), info, issues, versions, n };
  }

  function agenda(week, specs, tasks, allRows) {
    const releaseRows = [];
    const taskRows = [];
    const pool = allRows || tasks;
    for (const group of window.KorinWeeklyBrief.groupReleases({ launchedOrReady: specs })) {
      for (const field of ['launchDate', 'acceptanceDate', 'dispatchDate']) {
        const days = new Set(group.rows.map(r => r[field]).filter(Boolean));
        for (const date of days) {
          if (date < week.weekStart || date > week.weekEnd) continue;
          const matches = group.rows.filter(r => r[field] === date);
          const type = field === 'launchDate' ? tr('Release', '计划上线')
            : field === 'acceptanceDate' ? tr('UAT', '计划验收')
            : tr('Dispatch', '需求下发');
          const stageOrder = field === 'launchDate' ? 1 : field === 'acceptanceDate' ? 2 : 3;
          const realCount = matches.filter(r => !r.versionOnly).length;
          if (group.version) releaseRows.push({ date, type, stageOrder, version: group.version, title: group.version, count: realCount });
          else matches.forEach(spec => releaseRows.push({ date, type, stageOrder, spec, title: spec.title }));
        }
      }
    }
    releaseRows.sort((a, b) =>
      a.stageOrder - b.stageOrder ||
      Number(!a.version) - Number(!b.version) ||
      String(a.title || '').localeCompare(String(b.title || ''), 'zh-CN'));

    const parentById = new Map();
    const parentByTitle = new Map();
    for (const row of (pool || [])) {
      if (!row || isSubTaskRow(row)) continue;
      const pid = taskIdOf(row);
      if (pid && !parentById.has(pid)) parentById.set(pid, row);
      const title = String(row.title || '').trim();
      if (title && !parentByTitle.has(title)) parentByTitle.set(title, row);
    }

    const parentEntries = new Map();
    const ensureParentEntry = (parentRow, fallbackKey) => {
      const pid = taskIdOf(parentRow);
      const key = pid ? ('id:' + pid) : ('title:' + String(parentRow?.title || fallbackKey || ''));
      if (!parentEntries.has(key)) {
        parentEntries.set(key, { parent: parentRow, selfDueInWeek: false, subtasks: [], seenSub: new Set() });
      }
      return parentEntries.get(key);
    };

    const datedTasks = (tasks || []).filter(t => t && t.deadline && t.deadline >= week.weekStart && t.deadline <= week.weekEnd);
    for (const task of datedTasks) {
      if (!isSubTaskRow(task)) {
        const entry = ensureParentEntry(task, task.key || task.title);
        entry.selfDueInWeek = true;
      } else {
        const pid = taskParentIdOf(task);
        const pt = taskParentTitle(task, pool);
        const parentRow = (pid && parentById.get(pid)) || (pt && parentByTitle.get(pt)) || {
          key: 'parent_' + (pid || pt || task.key || task.title),
          title: pt || task.title,
          quadrant: task.quadrant,
          quadrantLabel: task.quadrantLabel,
          priorityScore: task.priorityScore,
          pzTask: task.pzTask ? { id: pid || undefined, title: pt || task.title, quadrant: task.pzTask.quadrant, priorityScore: task.pzTask.priorityScore } : undefined
        };
        const entry = ensureParentEntry(parentRow, pid || pt || task.title);
        const subKey = taskIdOf(task) || task.key || (task.title + '::' + task.deadline);
        if (!entry.seenSub.has(subKey)) {
          entry.seenSub.add(subKey);
          entry.subtasks.push(task);
        }
      }
    }

    const orderedParents = [...parentEntries.values()].sort((a, b) => compareByUrgencyDesc(a.parent, b.parent));
    for (const entry of orderedParents) {
      entry.subtasks.sort(compareSubtasksByDeadlineDesc);
      const parentDeadline = String(entry.parent?.deadline || entry.parent?.pzTask?.deadline || '').slice(0, 10);
      const displayDate = entry.selfDueInWeek ? parentDeadline : (entry.subtasks[0]?.deadline || parentDeadline || '');
      taskRows.push({
        date: displayDate,
        parentDueInWeek: entry.selfDueInWeek,
        parentDeadline,
        type: tr('Due', '任务截止'),
        task: entry.parent,
        title: entry.parent.title,
        subtasks: entry.subtasks
      });
    }
    // The whole next-week agenda runs by date ascending. Array#sort is stable,
    // so rows sharing a date keep the existing release-stage / task order.
    return [...releaseRows, ...taskRows].sort((a, b) =>
      String(a.date || '').localeCompare(String(b.date || '')));
  }

  function Toolbar(p) {
    const { week, current, busy, edit, setEdit } = p;
    const change = w => { p.setHistoryOpen(false); p.onWeek(w); };
    return h('div', { className: 'wr-bar' },
      p.onBack && btn(h(React.Fragment, null, icon('back'), tr('Today', '今日')), p.onBack, 'wr-back', {disabled: busy}),
      h('div', { className: 'wr-week', ref: p.historyRef },
        arrow('prev', tr('Previous week', '上一周'), () => p.onShift(-1), busy),
        btn(h(React.Fragment, null, tr('Week ' + week.weekKey.slice(-2), '第 ' + week.weekKey.slice(-2) + ' 周'),
          h('span', null, week.shortRange), icon('down')), () => p.setHistoryOpen(!p.historyOpen), 'wr-date',
          { title: tr('Archive', '历史周报'), 'aria-expanded': p.historyOpen, disabled: busy }),
        arrow('next', tr('Next week', '下一周'), () => p.onShift(1), busy || p.isCurrent),
        !p.isCurrent && btn(tr('Today', '本周'), () => change(current), 'wr-link', { disabled: busy }),
        p.historyOpen && h('div', {className: 'wr-menu'},
          h('strong', null, tr('Weekly archive', '历史周报')),
          p.weeks.map(w => btn(h(React.Fragment, null, tr(w.weekKey, w.label), h('span', null, w.shortRange),
            h('small', null, w.weekKey === current.weekKey ? tr('Now', '本周') : p.saved.some(s => s.weekKey === w.weekKey) ? tr('Saved', '已归档') : '')),
            () => change(w), '', { key: w.weekKey, 'aria-current': week.weekKey === w.weekKey })))
      ),
      h('div', { className: 'wr-actions' },
        h('span', { role: 'status' }, p.saveHint),
        btn(h(React.Fragment, null, icon(edit ? 'close' : 'edit'), edit ? tr('Close', '收起编辑') : tr('Edit', '编辑周报')),
          () => { if (edit) p.onFinishEdit(); setEdit(!edit); }, '', { disabled: p.locked || (edit && p.hasDraft), title: edit && p.hasDraft ? tr('Add or cancel the draft first', '请先添加或取消重点同步草稿') : undefined, 'aria-expanded': edit }),
        btn(h(React.Fragment, null, icon('play'), tr('Present', '汇报模式')), p.present, 'wr-primary', {disabled: busy}))
    );
  }

  function Chapter({ index, title, caption, control, children }) {
    return h('section', { className: 'wr-section', id: 'wr-' + index },
      h('header', null, h('span', null, '0' + index), h('h2', null, title), caption && h('p', null, caption), control),
      h('div', { className: 'wr-body' }, children));
  }

  function Masthead({ week, isCurrent, archived, summary, items, onOpenItem, notices, status }) {
    const ids = new Set(items.map(item => String(item.id)));
    return h('header', {className: 'wr-cover', id: 'wr-0'},
      h('div', {className: 'wr-intro'},
        h('svg', { className: 'wr-waves', 'aria-hidden': true, viewBox: '0 0 460 172', preserveAspectRatio: 'none', fill: 'none' },
          Array.from({length: 33}, (_, i) => h('path', { key: i,
            d: 'M0 ' + (125-i*1.8) + ' C155 ' + (162-i*4.6) + ' 195 ' + (-62+i*7.4) + ' 306 ' + (63+i*2.1) + ' S420 ' + (127-i*3.7) + ' 485 ' + (40-i*1.7) }))),
        h('div', {className: 'wr-eyebrow'}, tr('Weekly report', '工作周报'), h('i'),
          week.weekKey, !isCurrent && (archived ? tr(' · Archive', ' · 已归档') : tr(' · No archive', ' · 未归档'))),
        h('h1', null, summary.title),
        summary.info.length > 0 && h('p', null, summary.info.map(text => h('span', {key:text}, text)))),
      summary.issues.size > 0 && h('section', {className: 'wr-alert' + (status === 'blocked' ? ' wr-blocked' : '')},
        h('h2', null, status === 'blocked' ? tr('Blocked', '当前阻塞') : tr('Discuss', '需要协调')),
        h('div', null, [...summary.issues].map(([note, sources]) =>
          h('div', { key: note }, sources.map(r => ids.has(String(r.itemId))
            ? btn(r.title, () => onOpenItem(r.itemId), '', { key: r.key || r.itemId })
            : h('strong', { key: r.key || r.itemId }, r.title)), h('p', null, note))))),
      notices);
  }

  function ShortList({ list, render, limit = 3 }) {
    const [more, expand] = useState(false);
    return h(React.Fragment, null, list.slice(0, more ? list.length : limit).map(render),
      list.length > limit && btn(more ? tr('Show less', '收起') : tr('Show ' + (list.length-limit) + ' more', '展开其余 ' + (list.length-limit) + ' 项'),
        () => expand(!more), 'wr-link wr-more', { 'aria-expanded': more }));
  }

  // Read the original task as well as older weekly snapshots, where relation
  // could hold an OKR, a party list or an assignment instead of separate fields.
  function taskBadges(row) {
    const task = row.pzTask || row;
    const original = task.originalAssigned || {};
    const name = [task.assignerName, task.leaderName, row.assignerName, row.leaderName,
      original.assignerName, original.leaderName, task.assignedBy, original.assignedBy]
      .find(v => typeof v === 'string' && v.trim())?.trim();
    const assigned = !!(row.isAssigned || task.__assigned || task.sourceAssignedId || name);
    const fallback = !assigned && !task.okrName && row.stakeholders === undefined ? row.relation : '';
    const raw = task.stakeholders?.length ? task.stakeholders : task.__assignedStakeholders || row.stakeholders || fallback;
    const parties = [...new Set((Array.isArray(raw) ? raw : String(raw || '').split(/[,，、;；]+/))
      .filter(v => typeof v === 'string').map(v => v.trim()).filter(Boolean))];
    const priorities = {
      urgent_important: ['critical', tr('Urgent & important', '紧急且重要')],
      important_not_urgent: ['important', tr('Important, not urgent', '重要不紧急')],
      urgent_not_important: ['urgent', tr('Urgent, not important', '紧急不重要')],
      not_urgent_not_important: ['normal', tr('Not urgent or important', '不紧急不重要')]
    };
    const quadrant = task.quadrant || original.quadrant;
    const key = ({q1:'urgent_important',q2:'important_not_urgent',q3:'urgent_not_important',q4:'not_urgent_not_important'})[quadrant] || quadrant;
    // Older weekly snapshots stored short labels ("重要"/"紧急"/"常规");
    // normalize them to the current wording and colour family.
    const legacyLabelKeys = {
      '紧急且重要': 'urgent_important', '紧急重要': 'urgent_important', 'urgent & important': 'urgent_important',
      '重要不紧急': 'important_not_urgent', '重要': 'important_not_urgent', 'important': 'important_not_urgent',
      '紧急不重要': 'urgent_not_important', '紧急': 'urgent_not_important', 'urgent': 'urgent_not_important',
      '不紧急不重要': 'not_urgent_not_important', '一般': 'not_urgent_not_important', '常规': 'not_urgent_not_important',
      'general': 'not_urgent_not_important', 'normal': 'not_urgent_not_important'
    };
    const legacyKey = legacyLabelKeys[String(row.quadrantLabel || '').trim().toLowerCase()];
    const priority = priorities[key] || (!row.pzTask && legacyKey && priorities[legacyKey]) ||
      (!row.pzTask && row.quadrantLabel && ['normal', row.quadrantLabel]);
    const badges = [];
    if (parties.length) badges.push({ kind:'party', text:parties.join(tr(', ', '、')), label:tr('Stakeholders', '关联方') });
    if (priority) badges.push({ kind:priority[0], text:priority[1], label:tr('Priority', '重要紧急程度') });
    if (assigned) badges.push({ kind:'assigned', label:tr('Assignment', '指派信息'),
      text:name ? tr('By ' + name, name + '指派') : tr('Assigned', '已指派') });
    return badges;
  }

  function Tasks({ data, today, onOpenTask, archived }) {
    const { done, ongoing } = buildTaskGroups(data);
    const waiting = t => t.status === '等待中' || t.pzTask?.blockedReasons?.length > 0;
    const renderSubtasks = (subtasks, parentFinished) => subtasks.length > 0 && h('div', { className: 'wr-subtasks' },
      subtasks.map(({ row: sub, completedThisWeek }) => {
        const subLate = !completedThisWeek && sub.deadline && sub.deadline < today;
        const subDate = completedThisWeek ? (sub.completedDate || sub.deadline) : sub.deadline;
        return h('div', { className: 'wr-subtask' + (completedThisWeek ? ' is-done' : ''), key: sub.key || taskIdOf(sub) || sub.title },
          h('span', { className: 'wr-sub-mark', 'aria-hidden': true }, completedThisWeek ? '✓' : '○'),
          btn(sub.title, () => onOpenTask(sub), 'wr-sub-title'),
          completedThisWeek && h('span', { className: 'wr-sub-done-badge' }, tr('Done this week', '本周完成')),
          !completedThisWeek && !parentFinished && waiting(sub) && h('small', { className: 'wr-sub-note' }, tr('Waiting', '等待中')),
          !parentFinished && subDate && h('time', { className: subLate ? 'wr-late' : '', dateTime: subDate },
            completedThisWeek ? '' : subLate ? tr('Overdue ', '逾期 ') : tr('Due ', '截止 '), shortDate(subDate)));
      }));
    const group = (list, finished) => list.length > 0 && h('div', {className: 'wr-tasks'},
      h('h3', { className: finished ? 'wr-completed' : 'wr-ongoing' },
        icon(finished ? 'completed' : 'ongoing'),
        finished ? tr('Completed', '已完成') : tr('In progress', '进行中'), h('small', null, list.length)),
      h(ShortList, { list, render: ({ parent: row, subtasks }) => {
        const date = finished ? row.completedDate : row.deadline;
        const late = !finished && date && date < today;
        const progress = row.latestProgress || row.summary;
        const context = [
          !finished && waiting(row) && tr('Waiting', '等待中'),
          row.pzTask?.okrName,
          row.kind === 'affair' && row.stakeholders && !row.stakeholders.length && row.relation
        ].filter(Boolean);
        return h('div', { className: 'wr-row', key: row.key || taskIdOf(row) || row.title },
          h('div', {className: 'wr-task-body'},
            h('div', {className: 'wr-task-line'},
              btn(row.title, () => onOpenTask(row), 'wr-title'),
              taskBadges(row).map(({kind, text, label}) => h('span', {
                key: kind, className: 'wr-pill wr-pill-' + kind, title: label + ' · ' + text
              }, kind === 'party' && icon('people'), h('span', null, text))),
              context.length > 0 && h('small', null, context.join(' · '))),
            progress && progress !== row.title && h('p', null, progress),
            renderSubtasks(subtasks, finished)),
          date && h('time', {className: late ? 'wr-late' : '', dateTime: date},
            finished ? '' : late ? tr('Overdue ', '逾期 ') : tr('Due ', '截止 '), shortDate(date)));
      }}));
    return h(React.Fragment, null, group(done, true), group(ongoing, false),
      archived && !data.completedAffairs && h('p', {className: 'wr-empty'}, tr('Completed tasks were not archived.', '该周未归档已完成任务明细。')),
      !done.length && !ongoing.length && (!archived || data.completedAffairs) && h('p', {className: 'wr-empty'}, tr('No tasks this week.', '本周暂无任务记录。')));
  }

  function Report(p) {
    const [edit, setEdit] = useState(false);
    const [focus, setFocus] = useState(false);
    const [step, setStep] = useState(0);
    const root = useRef(null);
    const { data, groups, week, nextWeek, onOpenItem, onOpenVersion, onOpenTask } = p;
    const summary = overview(groups, data, p.note, p.status);
    const plan = agenda(nextWeek, p.nextSpecs, data.otherAffairs, [...(data.completedAffairs || []), ...data.otherAffairs]);
    const labels = [tr('Overview', '本周概览'), tr('Releases', '版本进展'), tr('Tasks', '任务进展'), tr('Next week', '下周安排')];
    useEffect(() => {
      if (!focus) return;
      const prev = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      const keys = e => {
        if (p.preview || e.defaultPrevented || e.altKey || e.metaKey || e.ctrlKey ||
            (e.target !== document.body && !root.current?.contains(e.target))) return;
        if (e.key === 'Escape') setFocus(false);
        if (e.key === 'ArrowLeft') setStep(n => Math.max(0, n - 1));
        if (e.key === 'ArrowRight') setStep(n => Math.min(3, n + 1));
      };
      window.addEventListener('keydown', keys);
      return () => { document.body.style.overflow = prev; window.removeEventListener('keydown', keys); };
    }, [focus, p.preview]);
    useEffect(() => {
      if (focus) { root.current.scrollTop = 0; root.current.focus({ preventScroll: true }); }
    }, [focus, step]);
    const visible = i => !focus || step === i;
    const report = h('div', {className: 'wr-report' + (focus ? ' wr-focus' : ''), ref: root, tabIndex: -1 },
      focus ? h('nav', {className: 'wr-nav'},
        arrow('prev', tr('Previous', '上一节'), () => setStep(step-1), !step),
        labels.map((label, i) => btn(label, () => setStep(i), '', { key: i, 'aria-current': step === i })),
        arrow('next', tr('Next', '下一节'), () => setStep(step+1), step === 3),
        btn(h(React.Fragment, null, icon('close'), tr('Exit', '退出')), () => setFocus(false)))
        : h(Toolbar, { ...p, edit, setEdit, busy: edit || p.locked, present: () => { setStep(0); setFocus(true); } }),
      h('article', { className: 'wr-paper' },
        edit && p.editor,
        visible(0) && h(Masthead, { ...p, summary, notices: p.renderNotices(edit) }),
        visible(1) && h(Chapter, { index: 1, title: labels[1],
          caption: [summary.versions && tr(summary.versions + ' releases', summary.versions + ' 个版本'),
            tr(summary.n + ' specs', summary.n + ' 条需求')].filter(Boolean).join(' · ') },
          h(window.KorinWeeklyBrief.WeeklyReleaseBrief, {groups, items: p.items, onOpenItem, onOpenVersion, bySpec: true, embedded: true})),
        visible(2) && h(Chapter, {index: 2, title: labels[2]}, h(Tasks, { data, today: p.today, onOpenTask, archived: p.archived })),
        visible(3) && h(Chapter, { index: 3, title: labels[3], caption: nextWeek.shortRange },
          plan.length ? h(ShortList, { list: plan, limit: 5, render: (r, i) => {
            if (r.task) {
              const hasSubs = Array.isArray(r.subtasks) && r.subtasks.length > 0;
              return h('div', { className: 'wr-event wr-event-task', key: r.task.key || taskIdOf(r.task) || i },
                h('div', { className: 'wr-event-main' },
                  h('time', { dateTime: r.date || undefined }, r.date ? shortDate(r.date) : '—'),
                  h('span', null, r.type),
                  h('div', { className: 'wr-task-body' },
                    h('div', { className: 'wr-task-line' },
                      btn(r.title, () => onOpenTask(r.task), 'wr-title'),
                      taskBadges(r.task).map(({ kind, text, label }) => h('span', {
                        key: kind, className: 'wr-pill wr-pill-' + kind, title: label + ' · ' + text
                      }, kind === 'party' && icon('people'), h('span', null, text)))),
                    hasSubs && h('div', { className: 'wr-subtasks' },
                      r.subtasks.map(sub => h('div', { className: 'wr-subtask', key: sub.key || taskIdOf(sub) || sub.title },
                        h('span', { className: 'wr-sub-mark', 'aria-hidden': true }, '○'),
                        btn(sub.title, () => onOpenTask(sub), 'wr-sub-title'),
                        sub.deadline && h('time', { dateTime: sub.deadline }, tr('Due ', '截止 '), shortDate(sub.deadline)))))),
                  hasSubs && h('small', null, tr(r.subtasks.length + ' sub-tasks', r.subtasks.length + ' 项子任务'))));
            }
            return h('div', { className: 'wr-event', key: i }, h('time', { dateTime: r.date }, shortDate(r.date)),
              h('span', null, r.type), btn(r.title, () => r.version ? onOpenVersion(r.version) : onOpenItem(r.spec.itemId), 'wr-title'),
              r.count > 0 && h('small', null, tr(r.count + ' specs', r.count + ' 条需求')));
          } })
            : h('p', { className: 'wr-empty' }, tr('No dated plans yet.', '暂无已排期事项。')),
          !p.isCurrent && h('p', {className:'wr-empty'}, tr('Only archived task deadlines are shown.', '仅列出该期归档任务的截止日期。')))));
    return focus ? window.ReactDOM.createPortal(report, document.body) : report;
  }

  window.KorinReport = { Report, overview, agenda, buildTaskGroups, taskBadges, taskParentTitle, taskDisplayTitle, sortTasksByParentAndUrgency };
})();
