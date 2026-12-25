(function () {
  var React = window.React;
  var ReactDOM = window.ReactDOM;
  if (!React || !ReactDOM) return;
  var h = React.createElement;
  var useState = React.useState;
  var useEffect = React.useEffect;
  var useMemo = React.useMemo;
  var useRef = React.useRef;
  function tr(en, zh) {
    return (window.KorinI18n && window.KorinI18n.isZh()) ? zh : en;
  }

  var QUADRANTS = [
    { key: 'urgent_important', short: 'q1', label: tr('Urgent & Important','紧急重要'), dot: '#E11D48', bg: '#FFF1F2', color: '#BE123C', border: '#FECDD3' },
    { key: 'important_not_urgent', short: 'q2', label: tr('Important','重要'), dot: '#0022AB', bg: '#EEF3FE', color: '#0022AB', border: '#C7D7FE' },
    { key: 'urgent_not_important', short: 'q3', label: tr('Urgent','紧急'), dot: '#D97706', bg: '#FFFBEB', color: '#B45309', border: '#FDE68A' },
    { key: 'not_urgent_not_important', short: 'q4', label: tr('General','一般'), dot: '#64748B', bg: '#F1F5F9', color: '#475569', border: '#CBD5E1' }
  ];

  var QUADRANT_MAP = {};
  QUADRANTS.forEach(function (q) { QUADRANT_MAP[q.key] = q; });

  function isWaitingTask(t) {
    if (!t || t.status === 'done') return false;
    var hasBlock = Array.isArray(t.blockedReasons) && t.blockedReasons.length > 0;
    return hasBlock;
  }

  function getWaitingBadges(t) {
    var badges = [];
    if (Array.isArray(t.blockedReasons)) {
      t.blockedReasons.forEach(function (r) {
        var raw = String(r || '').trim();
        var s = raw.toLowerCase();
        if (s === 'confirm') badges.push('Confirm');
        else if (s === 'approval') badges.push('Approval');
        else if (raw) badges.push(raw);
      });
    }
    return badges;
  }

  function sortTasksByDeadline(list) {
    return (list || []).slice().sort(function (a, b) {
      var da = a && a.deadline ? String(a.deadline).slice(0, 10) : '9999-12-31';
      var db = b && b.deadline ? String(b.deadline).slice(0, 10) : '9999-12-31';
      if (da !== db) return da.localeCompare(db);
      return (Number(b && b.priorityScore) || 0) - (Number(a && a.priorityScore) || 0);
    });
  }

  function formatDeadline(dl) {
    if (!dl) return null;
    var dateStr = String(dl).slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return null;
    var now = new Date();
    var todayStr = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(now.getDate()).padStart(2, '0');
    return {
      text: dateStr.slice(5),
      overdue: dateStr < todayStr,
      today: dateStr === todayStr
    };
  }

  function LocalProgressSection(props) {
    var taskId = props.taskId;
    var entries = Array.isArray(props.entries) ? props.entries : [];
    var onAdd = props.onAdd;
    var onRemove = props.onRemove;

    var _draft = useState('');
    var draft = _draft[0], setDraft = _draft[1];
    var _submitting = useState(false);
    var submitting = _submitting[0], setSubmitting = _submitting[1];
    var _composing = useState(false);
    var composing = _composing[0], setComposing = _composing[1];
    useEffect(function () {
      if (props.openTick > 0) setComposing(true);
    }, [props.openTick]);

    var submit = function (e) {
      if (e && e.preventDefault) e.preventDefault();
      var text = draft.trim();
      if (!text || submitting || !onAdd) return;
      setSubmitting(true);
      Promise.resolve(onAdd(taskId, text)).then(function () {
        setDraft('');
        setSubmitting(false);
        if (props.cardMode) setComposing(false);
      }).catch(function () {
        setSubmitting(false);
      });
    };

    var tr = function (en, zh) { return window.KorinI18n ? window.KorinI18n.t(en, zh) : en; };
    var showForm = !props.cardMode || composing;
    return h('div', { className: props.cardMode ? 'space-y-3' : 'space-y-2 border-t border-[#F1F5F9] pt-3.5' },
      !props.cardMode && h('div', { className: 'flex items-center justify-between' },
        h('span', { className: 'text-[11.5px] font-semibold text-[#0F172A]' }, tr('Latest Progress', '最新进展') + (entries.length ? (' · ' + entries.length) : ''))
      ),
      showForm
        ? h('form', { onSubmit: submit, className: 'space-y-2' },
            h('textarea', {
              rows: props.cardMode ? 3 : 2,
              autoFocus: Boolean(props.cardMode),
              value: draft,
              disabled: submitting,
              onChange: function (e) { setDraft(e.target.value); },
              onKeyDown: function (e) {
                if ((e.metaKey || e.ctrlKey) && e.key === 'Enter' && !e.nativeEvent.isComposing) {
                  e.preventDefault();
                  submit();
                }
                if (props.cardMode && e.key === 'Escape') {
                  setDraft('');
                  setComposing(false);
                }
              },
              placeholder: tr('Add progress updates, decisions, or follow-up notes (Enter for new line, Cmd/Ctrl + Enter to log)...', '记录进展、结论或跟进要点（支持回车换行，Cmd/Ctrl + Enter 快速提交）...'),
              className: (props.cardMode ? 'min-h-[74px] text-[13px] py-2 ' : 'min-h-[56px] text-[11.5px] py-1.5 ') + 'w-full resize-y rounded-[10px] border border-[#DCE4F2] bg-white px-3 leading-relaxed text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#0022AB] focus:outline-none'
            }),
            h('div', { className: 'flex items-center justify-end gap-2' },
              props.cardMode && h('button', {
                type: 'button',
                onClick: function () { setDraft(''); setComposing(false); },
                className: 'h-8 rounded-full px-3 text-[12px] font-medium text-[#64748B] hover:bg-[#F1F5F9] cursor-pointer'
              }, tr('Cancel', '取消')),
              h('button', {
                type: 'submit',
                disabled: submitting || !draft.trim(),
                className: (props.cardMode ? 'h-8 px-4 text-[12px] ' : 'h-8 px-3 text-[11.5px] ') + 'shrink-0 rounded-full bg-[#0022AB] font-semibold text-white hover:bg-[#00187A] disabled:opacity-40 cursor-pointer'
              }, tr('Log', '记录'))
            )
          )
        : (entries.length === 0 && h('button', {
            type: 'button',
            onClick: function () { setComposing(true); },
            className: 'w-full rounded-[12px] border border-dashed border-[#CBD5E1] px-3.5 py-2.5 text-left text-[12.5px] text-[#94A3B8] hover:border-[#0022AB] hover:text-[#0022AB] transition cursor-pointer'
          }, tr('+ Add progress update, decision, or follow-up note', '+ 添加进展记录、结论或跟进要点'))),
      entries.length > 0 && h('div', { className: props.cardMode ? 'space-y-2 pt-0.5' : 'space-y-1.5 max-h-[180px] overflow-y-auto pt-0.5' },
            entries.map(function (entry, idx) {
              var dt = formatDateTime(entry.createdAt);
              return h('div', {
                key: entry.id || idx,
                className: 'group flex items-start justify-between gap-3 rounded-[12px] border px-3.5 py-2.5 ' + (
                  idx === 0 ? 'border-[#C7D7FE] bg-[#EEF3FE]/55' : 'border-[#EEF2F8] bg-[#FAFBFD]'
                )
              },
                h('div', { className: 'min-w-0 flex-1' },
                  h('div', { className: 'text-[13px] leading-relaxed text-[#1E293B] whitespace-pre-wrap break-words' }, entry.text),
                  dt && h('div', { className: 'mt-1 text-[11px] text-[#94A3B8] tabular-nums' }, dt)
                ),
                onRemove && h('button', {
                  type: 'button',
                  title: 'Delete entry',
                  onClick: function () { onRemove(taskId, entry.id); },
                  className: 'opacity-0 group-hover:opacity-100 shrink-0 px-1 text-[12px] text-[#94A3B8] hover:text-[#DC2626] transition cursor-pointer'
                }, '×')
              );
            })
          )
    );
  }

  function TaskInspector(props) {
    var task = props.task;
    var progressEntries = props.progressEntries || [];
    var onAddProgress = props.onAddProgress;
    var onRemoveProgress = props.onRemoveProgress;
    var onClose = props.onClose;
    var onToggleDone = props.onToggleDone;
    var onMoveQuadrant = props.onMoveQuadrant;
    var onEdit = props.onEdit;
    var onSetBlock = props.onSetBlock;
    var onSetMeeting = props.onSetMeeting;
    var onSetMaterials = props.onSetMaterials;
    var onStepAction = props.onStepAction;
    var onRemove = props.onRemove;
    var attachments = props.attachments || [];
    var onUploadAttachment = props.onUploadAttachment;
    var onRemoveAttachment = props.onRemoveAttachment;
    var onPreviewAttachment = props.onPreviewAttachment;
    var allItems = Array.isArray(props.items) ? props.items : [];
    var versionRecords = Array.isArray(props.versionRecords) ? props.versionRecords : [];
    var metaDict = props.metaDict || {};
    var taskLinks = props.taskLinks || {};
    var onSetTaskLinks = props.onSetTaskLinks || function () {};
    var onOpenItem = props.onOpenItem || function () {};
    var onOpenVersion = props.onOpenVersion || function () {};
    var allTasks = Array.isArray(props.allTasks) ? props.allTasks : [];
    var progressMap = props.progressMap || {};
    var onSelectTask = props.onSelectTask || function () {};
    var onAddSubTask = props.onAddSubTask || function () {};
    var pzMeta = props.pzMeta || { okrs: [], milestones: [], teamMilestones: [] };
    var _editingTitle = useState(false);
    var editingTitle = _editingTitle[0], setEditingTitle = _editingTitle[1];
    var _actionMenuOpen = useState(false);
    var actionMenuOpen = _actionMenuOpen[0], setActionMenuOpen = _actionMenuOpen[1];
    var _pushOpenTick = useState(0);
    var pushOpenTick = _pushOpenTick[0], setPushOpenTick = _pushOpenTick[1];
    var _progressOpenTick = useState(0);
    var progressOpenTick = _progressOpenTick[0], setProgressOpenTick = _progressOpenTick[1];
    var _addingSub = useState(false);
    var addingSub = _addingSub[0], setAddingSub = _addingSub[1];
    var _linkModalOpen = useState(false);
    var linkModalOpen = _linkModalOpen[0], setLinkModalOpen = _linkModalOpen[1];
    useEffect(function () {
      if (!actionMenuOpen) return;
      function onDown(e) {
        if (!e.target || !e.target.closest || !e.target.closest('.kw-task-more-wrap')) setActionMenuOpen(false);
      }
      function onKey(e) {
        if (e.key === 'Escape') setActionMenuOpen(false);
      }
      document.addEventListener('mousedown', onDown);
      document.addEventListener('keydown', onKey);
      return function () {
        document.removeEventListener('mousedown', onDown);
        document.removeEventListener('keydown', onKey);
      };
    }, [actionMenuOpen]);

    var _editingNotes = useState(false);
    var editingNotes = _editingNotes[0], setEditingNotes = _editingNotes[1];

    var _editingDue = useState(false);
    var editingDue = _editingDue[0], setEditingDue = _editingDue[1];

    var _editingPeople = useState(false);
    var editingPeople = _editingPeople[0], setEditingPeople = _editingPeople[1];

    var _editingBlocker = useState(false);
    var editingBlocker = _editingBlocker[0], setEditingBlocker = _editingBlocker[1];

    var _title = useState(task.title || '');
    var title = _title[0], setTitle = _title[1];

    var _desc = useState(task.description || '');
    var desc = _desc[0], setDesc = _desc[1];

    var _deadline = useState(task.deadline ? String(task.deadline).slice(0, 10) : '');
    var deadline = _deadline[0], setDeadline = _deadline[1];

    var _stakeholders = useState(Array.isArray(task.stakeholders) ? task.stakeholders.join('、') : '');
    var stakeholders = _stakeholders[0], setStakeholders = _stakeholders[1];

    var _blockerText = useState(Array.isArray(task.blockedReasons) ? task.blockedReasons.join('；') : '');
    var blockerText = _blockerText[0], setBlockerText = _blockerText[1];

    var _blockerType = useState(task.blockerType === 'blocker' ? 'blocker' : 'waiting');
    var blockerType = _blockerType[0], setBlockerType = _blockerType[1];

    var _newSubTitle = useState('');
    var newSubTitle = _newSubTitle[0], setNewSubTitle = _newSubTitle[1];

    var _showOriginal = useState(false);
    var showOriginal = _showOriginal[0], setShowOriginal = _showOriginal[1];

    var _confirmDel = useState(false);
    var confirmDel = _confirmDel[0], setConfirmDel = _confirmDel[1];

    useEffect(function () {
      setTitle(task.title || '');
      setDesc(task.description || '');
      setDeadline(task.deadline ? String(task.deadline).slice(0, 10) : '');
      setStakeholders(Array.isArray(task.stakeholders) ? task.stakeholders.join('、') : '');
      setBlockerText(Array.isArray(task.blockedReasons) ? task.blockedReasons.join('；') : '');
      setBlockerType(task.blockerType === 'blocker' ? 'blocker' : 'waiting');
      setConfirmDel(false);
      setShowOriginal(false);
    }, [task.id, task.updatedAt]);

    useEffect(function () {
      setEditingTitle(false);
      setEditingNotes(false);
      setEditingDue(false);
      setEditingPeople(false);
      setEditingBlocker(false);
      setNewSubTitle('');
    }, [task.id]);

    var flushEdits = function () {
      var patch = { id: task.id };
      var changed = false;
      if (title.trim() && title.trim() !== (task.title || '')) {
        patch.title = title.trim();
        changed = true;
      }
      if (desc !== (task.description || '')) {
        patch.description = desc;
        changed = true;
      }
      var origStake = Array.isArray(task.stakeholders) ? task.stakeholders.join('、') : '';
      if (stakeholders !== origStake) {
        patch.stakeholders = stakeholders.replace(/、/g, ',');
        changed = true;
      }
      if (changed) onEdit(patch);
    };

    var isDone = task.status === 'done';
    var blockedSet = {};
    (task.blockedReasons || []).forEach(function (r) {
      var s = String(r || '').toLowerCase();
      if (s.indexOf('confirm') >= 0 || s.indexOf('确认') >= 0) blockedSet.confirm = true;
      if (s.indexOf('approval') >= 0 || s.indexOf('审批') >= 0) blockedSet.approval = true;
    });

    var toggleBlockReason = function (key) {
      if (isDone) return;
      var next = [];
      var nextConfirm = key === 'confirm' ? !blockedSet.confirm : Boolean(blockedSet.confirm);
      var nextApproval = key === 'approval' ? !blockedSet.approval : Boolean(blockedSet.approval);
      if (nextConfirm) next.push('confirm');
      if (nextApproval) next.push('approval');
      onSetBlock(task.id, next);
    };

    var parentTask = task.parentId
      ? allTasks.find(function (t) { return t.id === task.parentId; }) || null
      : null;
    var childTasks = !task.parentId
      ? allTasks.filter(function (t) { return t.parentId === task.id; })
      : [];
    var doneChildCount = childTasks.filter(function (c) { return c.status === 'done'; }).length;
    var legacySteps = Array.isArray(task.steps) ? task.steps : [];
    var qInfo = QUADRANT_MAP[task.quadrant] || QUADRANTS[3];
    var dl = formatDeadline(task.deadline);
    var waitingBadges = isDone ? [] : getWaitingBadges(task);
    var stakeList = Array.isArray(task.stakeholders) ? task.stakeholders.filter(Boolean) : [];

    var linkedVersions = (function () {
      if (Array.isArray(taskLinks.linkedVersions)) return taskLinks.linkedVersions.filter(function (v) { return v && (v.id || v.versionNo); });
      var legacyId = String(taskLinks.linkedVersionId || task.linkedVersionId || '').trim();
      var legacyNo = String(taskLinks.linkedVersionNo || task.linkedVersionNo || '').trim();
      return (legacyId || legacyNo) ? [{ id: legacyId, versionNo: legacyNo || legacyId }] : [];
    })();
    var linkedVersionIdSet = {};
    linkedVersions.forEach(function (v) {
      if (v.id) linkedVersionIdSet[String(v.id)] = true;
      if (v.versionNo) linkedVersionIdSet[String(v.versionNo)] = true;
    });
    var linkableVersions = versionRecords.filter(function (v) {
      if (!v) return false;
      var vName = String(v.version_no || (v.fields && v.fields.version_no) || '').trim();
      return !linkedVersionIdSet[String(v.id)] && !(vName && linkedVersionIdSet[vName]);
    });
    var linkedDemandIds = Array.isArray(taskLinks.linkedDemandIds)
      ? taskLinks.linkedDemandIds
      : (Array.isArray(task.linkedDemandIds) ? task.linkedDemandIds : []);
    var linkedMilestones = Array.isArray(taskLinks.linkedMilestones) ? taskLinks.linkedMilestones.filter(Boolean) : [];
    var milestoneOptions = useMemo(function () {
      var seen = {};
      var out = [];
      var pushMs = function (system, name, quarter) {
        var n = String(name || '').trim();
        if (!n) return;
        var sys = String(system || '').trim();
        var key = sys ? (sys + ' · ' + n) : n;
        if (seen[key]) return;
        seen[key] = true;
        out.push({ key: key, title: n, system: sys, quarter: String(quarter || '').trim() });
      };
      var bySys = (metaDict && metaDict.milestonesBySystem) || {};
      Object.keys(bySys).forEach(function (sys) {
        var list = Array.isArray(bySys[sys]) ? bySys[sys] : [];
        list.forEach(function (m) {
          if (typeof m === 'string') pushMs(sys, m, '');
          else if (m && m.name) pushMs(sys, m.name, m.quarter || '');
        });
      });
      allItems.forEach(function (it) {
        if (it && it.demand_fields && it.special) {
          pushMs(it.demand_fields.system || it.tags || '', it.special, it.demand_fields.wecom_quarter || '');
        }
      });
      return out;
    }, [metaDict, allItems]);

    var demandItems = allItems.filter(function (it) {
      if (!it || !it.id) return false;
      var t = String(it.tags || '').trim();
      return window.KorinSystems ? window.KorinSystems.isDemandSystem(t) : (['业务中台', '智链平台', '技术中台'].indexOf(t) >= 0);
    });
    var linkedSpecs = linkedDemandIds
      .map(function (did) { return demandItems.find(function (it) { return String(it.id) === String(did); }); })
      .filter(Boolean);
    var linkableSpecs = demandItems.filter(function (it) {
      return linkedDemandIds.indexOf(String(it.id)) < 0;
    }).slice(0, 60);
    var verOpts = [{ value: '', label: 'None' }].concat(
      versionRecords.map(function (v) {
        var vName = String(v.version_no || (v.fields && v.fields.version_no) || '').trim();
        return { value: String(v.id), label: vName || String(v.id) };
      })
    );
    var SelectComp = window.KorinSelect;
    var subPct = childTasks.length ? Math.round((doneChildCount / childTasks.length) * 100) : 0;
    var leaderName = task.leaderName || (task.originalAssigned && task.originalAssigned.leaderName) || '';
    var updatedLabel = task.updatedAt ? String(task.updatedAt).slice(0, 10) : '';

    return h('div', {
      className: 'mx-auto mt-5 w-full max-w-[1440px] px-5 pb-16 animate-fadeIn space-y-5'
    },
      // 1. Top Header (aligned with Spec Detail)
      h('header', { className: 'space-y-3.5' },
        h('div', { className: 'flex flex-wrap items-center justify-between gap-2' },
          h('div', { className: 'flex flex-wrap items-center gap-2' },
            h('button', {
              type: 'button',
              onClick: onClose,
              className: 'inline-flex h-[28px] items-center gap-1 rounded-full border border-[#DCE4F2] bg-white px-3 text-[12px] font-medium text-[#334155] hover:border-[#0022AB]/40 hover:text-[#0022AB] transition-colors cursor-pointer'
            }, tr('← Back to Tasks','← 返回任务列表')),
            parentTask && h('div', { className: 'inline-flex items-center gap-1 rounded-full border border-[#C7D7FE] bg-[#EEF3FE] px-2.5 py-0.5 text-[11.5px]' },
              h('span', { className: 'text-[#64748B]' }, 'Parent:'),
              h('button', {
                type: 'button',
                onClick: function () { onSelectTask(parentTask.id); },
                className: 'max-w-[280px] truncate font-semibold text-[#0022AB] hover:underline cursor-pointer'
              }, parentTask.title || 'Untitled')
            ),
            task.originalAssigned && h('button', {
              type: 'button',
              onClick: function () { setShowOriginal(function (v) { return !v; }); },
              className: 'inline-flex items-center gap-1 rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-2.5 py-1 text-[11.5px] font-semibold text-[#B45309] hover:bg-[#FEF3C7] transition cursor-pointer'
            }, showOriginal ? tr('Hide Original Assigned ▴','收起原始指派 ▴') : tr('View Original Assigned ▾','查看原始指派 ▾'))
          )
        ),
        // Title Row (left: Title + Updated date; right: primary actions)
        h('div', { className: 'flex flex-wrap items-start justify-between gap-4' },
          h('div', { className: 'flex-1 min-w-[260px] space-y-1' },
            editingTitle
              ? h('input', {
                  type: 'text',
                  autoFocus: true,
                  value: title,
                  onChange: function (e) { setTitle(e.target.value); },
                  onBlur: function () {
                    if (title.trim() && title.trim() !== task.title) onEdit({ id: task.id, title: title.trim() });
                    setEditingTitle(false);
                  },
                  onKeyDown: function (e) {
                    if (e.key === 'Enter') {
                      if (title.trim() && title.trim() !== task.title) onEdit({ id: task.id, title: title.trim() });
                      setEditingTitle(false);
                    }
                    if (e.key === 'Escape') {
                      setTitle(task.title || '');
                      setEditingTitle(false);
                    }
                  },
                  className: 'w-full rounded-[10px] border border-[#0022AB] bg-white px-3 py-1.5 text-[22px] font-bold tracking-[-0.02em] text-[#0F172A] focus:outline-none'
                })
              : h('h1', {
                  onClick: function () { setEditingTitle(true); },
                  title: 'Click to edit title',
                  className: 'cursor-text text-[22px] font-bold tracking-[-0.02em] leading-snug ' + (isDone ? 'line-through text-[#94A3B8]' : 'text-[#0F172A] hover:text-[#0022AB] transition-colors')
                }, task.title),
            updatedLabel && h('div', { className: 'text-[12px] text-[#94A3B8] tabular-nums' }, tr('Updated ','更新于 ') + updatedLabel)
          ),
          h('div', { className: 'flex flex-wrap items-center gap-2 shrink-0 pt-0.5' },
            h(window.KorinWork.Push, { task:task, refresh:props.refresh, hideTrigger:true, openTick:pushOpenTick }),
            h('button', {
              type: 'button',
              onClick: function () { onToggleDone(task, !isDone); },
              className: 'inline-flex h-[32px] items-center gap-1.5 rounded-full border px-3.5 text-[12px] font-semibold transition cursor-pointer ' + (
                isDone
                  ? 'border-[#A7F3D0] bg-[#ECFDF5] text-[#059669]'
                  : 'border-[#DCE4F2] bg-white text-[#334155] hover:border-[#0022AB] hover:text-[#0022AB]'
              )
            }, isDone ? tr('✓ Completed (Reopen)','✓ 已完成（重新打开）') : tr('○ Mark Done','○ 标记完成')),
            h('div', { className: 'relative kw-task-more-wrap' },
              h('button', {
                type: 'button',
                title: tr('More actions', '更多操作'),
                'aria-label': tr('More actions', '更多操作'),
                'aria-expanded': actionMenuOpen,
                onClick: function () { setActionMenuOpen(function (v) { return !v; }); },
                className: 'inline-flex h-[32px] w-[32px] items-center justify-center rounded-full border border-[#DCE4F2] bg-white text-[#475569] hover:border-[#0022AB] hover:text-[#0022AB] transition cursor-pointer'
              }, '···'),
              actionMenuOpen && h('div', {
                role: 'menu',
                className: 'absolute right-0 top-[calc(100%+6px)] z-50 min-w-[152px] rounded-[12px] border border-[#DCE4F2] bg-white p-1 shadow-[0_12px_28px_rgba(15,23,42,0.14)]'
              },
                !(task.parentId && task.pzStepId) && h('button', {
                  type: 'button',
                  role: 'menuitem',
                  onClick: function () {
                    setActionMenuOpen(false);
                    setPushOpenTick(function (t) { return t + 1; });
                  },
                  className: 'flex w-full items-center rounded-[8px] px-3 py-2 text-left text-[12.5px] font-medium text-[#1E293B] hover:bg-[#F2F6FF] hover:text-[#0022AB] transition cursor-pointer'
                }, task.pzUncertain ? '核对远端任务' : (task.pzTaskId || task.__source === 'pz') ? tr('Update PlanZeal', '更新到 PlanZeal') : tr('Push to PlanZeal', '推送到 PlanZeal')),
                h('div', { className: 'my-1 h-[1px] bg-[#E8EDF4]' }),
                h('button', {
                  type: 'button',
                  role: 'menuitem',
                  onClick: function () {
                    setActionMenuOpen(false);
                    if (window.confirm(tr('Delete this task?', '确认删除该任务？'))) onRemove(task.id);
                  },
                  className: 'flex w-full items-center rounded-[8px] px-3 py-2 text-left text-[12.5px] font-medium text-[#DC2626] hover:bg-[#FEF2F2] transition cursor-pointer'
                }, tr('Delete', '删除'))
              )
            )
          )
        )
      ),

      // 2. Main 2-Column Workspace (matching Spec Detail)
      h('div', { className: 'grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_360px] gap-5 items-start' },
        // LEFT COLUMN: Main Workspace
        h('div', { className: 'space-y-5 min-w-0' },
          // Collapsible Original Assigned Snapshot
          task.originalAssigned && showOriginal && h('section', {
            className: 'rounded-[18px] border border-[#FDE68A] bg-[#FFFDF5] p-5 space-y-2.5 text-[12.5px] animate-fadeIn'
          },
            h('div', { className: 'flex items-center justify-between gap-2' },
              h('span', { className: 'text-[11.5px] font-bold uppercase tracking-wide text-[#B45309]' }, tr('Original Assigned Task','原始指派任务')),
              task.originalAssigned.assignedAt && h('span', { className: 'text-[11px] text-[#94A3B8] tabular-nums' }, String(task.originalAssigned.assignedAt).slice(0, 16).replace('T', ' '))
            ),
            h('div', { className: 'font-semibold text-[#0F172A]' }, task.originalAssigned.title || '—'),
            task.originalAssigned.description && h('div', { className: 'text-[12.5px] text-[#475569] whitespace-pre-wrap leading-relaxed' }, task.originalAssigned.description),
            task.originalAssigned.deadline && h('div', { className: 'text-[11.5px] text-[#64748B]' }, tr('Original Deadline: ','原截止日期　') + task.originalAssigned.deadline),
            Array.isArray(task.originalAssigned.steps) && task.originalAssigned.steps.length > 0 && h('div', { className: 'pt-2 space-y-1 border-t border-[#FDE68A]/60' },
              h('div', { className: 'text-[11px] font-semibold text-[#92400E]' }, 'Original Steps (' + task.originalAssigned.steps.length + ')'),
              task.originalAssigned.steps.map(function (os, oi) {
                return h('div', { key: oi, className: 'text-[12px] text-[#475569]' }, (oi + 1) + '. ' + os.title);
              })
            )
          ),

          // Context & Notes Card
          h('section', { className: 'rounded-[18px] border border-[#E2E8F0] bg-white p-5 shadow-[0_4px_18px_rgba(15,23,42,0.03)] space-y-3' },
            h('div', { className: 'flex items-center justify-between' },
              h('div', { className: 'flex items-center gap-2' },
                h('span', { className: 'h-4 w-1 rounded-full bg-[#0022AB]' }),
                h('h2', { className: 'text-[14px] font-bold text-[#0F172A]' }, tr('Context & Notes','任务说明'))
              ),
              editingNotes
                ? h('button', {
                    type: 'button',
                    onClick: function () {
                      if (desc !== (task.description || '')) onEdit({ id: task.id, description: desc });
                      setEditingNotes(false);
                    },
                    className: 'rounded-full bg-[#0022AB] px-3 py-1 text-[11.5px] font-semibold text-white hover:bg-[#00187A] cursor-pointer'
                  }, tr('Save','保存'))
                : h('button', {
                    type: 'button',
                    onClick: function () { setEditingNotes(true); },
                    className: 'rounded-full border border-[#DCE4F2] bg-white px-2.5 py-0.5 text-[11.5px] font-medium text-[#475569] hover:border-[#0022AB] hover:text-[#0022AB] cursor-pointer'
                  }, tr('Edit','编辑'))
            ),
            editingNotes
              ? h('textarea', {
                  value: desc,
                  rows: 5,
                  autoFocus: true,
                  placeholder: 'Add background, goals, or follow-up notes...',
                  onChange: function (e) { setDesc(e.target.value); },
                  onBlur: function () {
                    if (desc !== (task.description || '')) onEdit({ id: task.id, description: desc });
                  },
                  className: 'w-full resize-y rounded-[12px] border border-[#DCE4F2] bg-[#FAFBFD] px-3.5 py-2.5 text-[13px] leading-relaxed text-[#1E293B] placeholder:text-[#94A3B8] focus:border-[#0022AB] focus:bg-white focus:outline-none'
                })
              : (task.description && String(task.description).trim()
                  ? h('div', {
                      onClick: function () { setEditingNotes(true); },
                      className: 'cursor-text rounded-[12px] bg-[#FAFBFD] px-3.5 py-3 text-[13px] leading-relaxed text-[#334155] whitespace-pre-wrap break-words hover:bg-[#F5F8FF]/60 transition'
                    }, task.description)
                  : h('button', {
                      type: 'button',
                      onClick: function () { setEditingNotes(true); },
                      className: 'w-full rounded-[12px] border border-dashed border-[#E2E8F0] px-3.5 py-3 text-left text-[12.5px] text-[#94A3B8] hover:border-[#0022AB]/40 hover:text-[#64748B] transition cursor-pointer'
                    }, tr('+ Add task context or notes...','＋ 添加任务背景或备注')))
          ),

          // Sub-tasks Card (1-level standalone sub-tasks)
          !task.parentId && h('section', { className: 'rounded-[18px] border border-[#E2E8F0] bg-white p-5 shadow-[0_4px_18px_rgba(15,23,42,0.03)] space-y-3.5' },
            h('div', { className: 'space-y-3' },
              h('div', { className: 'flex items-center justify-between gap-2' },
                h('div', { className: 'flex items-center gap-2' },
                  h('span', { className: 'h-4 w-1 rounded-full bg-[#0022AB]' }),
                  h('h2', { className: 'text-[14px] font-bold text-[#0F172A]' },
                    tr('Sub-tasks','子任务') + (childTasks.length ? (' (' + doneChildCount + '/' + childTasks.length + ')') : '')
                  )
                ),
                h('div', { className: 'flex items-center gap-2.5' },
                  childTasks.length > 0 && h('div', { className: 'flex items-center gap-2' },
                    h('div', { className: 'h-1.5 w-20 overflow-hidden rounded-full bg-[#EEF2F8]' },
                      h('div', { style: { width: subPct + '%' }, className: 'h-full rounded-full bg-[#0022AB] transition-all' })
                    ),
                    h('span', { className: 'text-[11px] font-semibold text-[#64748B] tabular-nums' }, subPct + '%')
                  ),
                  h('button', {
                    type: 'button',
                    onClick: function () { setAddingSub(true); },
                    className: 'rounded-full border border-[#DCE4F2] bg-white px-2.5 py-0.5 text-[11.5px] font-medium text-[#475569] hover:border-[#0022AB] hover:text-[#0022AB] transition cursor-pointer'
                  }, tr('+ Add', '+ 添加'))
                )
              ),
              childTasks.length > 0 && h('div', { className: 'space-y-1.5' },
                childTasks.map(function (ct) {
                  var ctDone = ct.status === 'done';
                  var ctDl = formatDeadline(ct.deadline);
                  var ctBadges = ctDone ? [] : getWaitingBadges(ct);
                  var ctProg = Array.isArray(progressMap[ct.id]) && progressMap[ct.id][0] ? progressMap[ct.id][0] : null;
                  return h('div', {
                    key: ct.id,
                    className: 'group flex items-center justify-between gap-3 rounded-[12px] border border-[#EEF2F8] bg-[#FAFBFD] px-3.5 py-2.5 hover:border-[#C7D7FE] hover:bg-[#F5F8FF]/60 transition'
                  },
                    h('div', { className: 'flex items-center gap-2.5 min-w-0 flex-1' },
                      h('input', {
                        type: 'checkbox',
                        checked: ctDone,
                        onChange: function () { onToggleDone(ct, !ctDone); },
                        className: 'h-4 w-4 shrink-0 rounded accent-[#0022AB] cursor-pointer'
                      }),
                      h('button', {
                        type: 'button',
                        onClick: function () { onSelectTask(ct.id); },
                        className: 'min-w-0 flex-1 text-left cursor-pointer'
                      },
                        h('div', {
                          className: 'truncate text-[13px] font-medium ' + (ctDone ? 'line-through text-[#94A3B8]' : 'text-[#0F172A] group-hover:text-[#0022AB]')
                        }, ct.title),
                        ctProg && h('div', { className: 'mt-0.5 truncate text-[11.5px] text-[#64748B]' },
                          h('span', { className: 'mr-1.5 font-medium text-[#0022AB]' }, 'Log ' + String(ctProg.createdAt || '').slice(5, 10)),
                          ctProg.text
                        )
                      )
                    ),
                    h('div', { className: 'flex items-center gap-2 shrink-0' },
                      ctBadges.map(function (b) {
                        return h('span', {
                          key: b,
                          className: 'rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-2 py-0.5 text-[10.5px] font-semibold text-[#B45309]'
                        }, b);
                      }),
                      h('span', {
                        className: 'rounded-full px-2 py-0.5 text-[11px] tabular-nums ' + (
                          ctDl && ctDl.overdue && !ctDone
                            ? 'bg-[#FFF1F2] text-[#BE123C] font-semibold'
                            : ctDl && ctDl.today && !ctDone
                              ? 'bg-[#EEF3FE] text-[#0022AB] font-semibold'
                              : 'text-[#94A3B8]'
                        )
                      }, ctDl ? ctDl.text : 'No due date'),
                      h('button', {
                        type: 'button',
                        onClick: function () { onSelectTask(ct.id); },
                        className: 'text-[12px] text-[#94A3B8] group-hover:text-[#0022AB] cursor-pointer',
                        title: 'Open sub-task'
                      }, '→')
                    )
                  );
                })
              ),
              addingSub
                ? h('form', {
                    onSubmit: function (e) {
                      e.preventDefault();
                      if (!newSubTitle.trim()) return;
                      onAddSubTask(task.id, newSubTitle.trim());
                      setNewSubTitle('');
                      setAddingSub(false);
                    },
                    className: 'flex items-center gap-2'
                  },
                    h('input', {
                      type: 'text',
                      autoFocus: true,
                      value: newSubTitle,
                      onChange: function (e) { setNewSubTitle(e.target.value); },
                      onKeyDown: function (e) {
                        if (e.key === 'Escape') {
                          setNewSubTitle('');
                          setAddingSub(false);
                        }
                      },
                      placeholder: tr('+ Add sub-task, press Enter (each sub-task can be followed up independently)...','＋ 输入子任务，按回车添加'),
                      className: 'h-9 flex-1 rounded-[10px] border border-[#0022AB] bg-white px-3 text-[12.5px] text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none'
                    }),
                    h('button', {
                      type: 'button',
                      onClick: function () { setNewSubTitle(''); setAddingSub(false); },
                      className: 'h-9 rounded-full px-3 text-[12px] font-medium text-[#64748B] hover:bg-[#F1F5F9] cursor-pointer'
                    }, tr('Cancel','取消')),
                    h('button', {
                      type: 'submit',
                      disabled: !newSubTitle.trim(),
                      className: 'h-9 rounded-full bg-[#0022AB] px-4 text-[12px] font-semibold text-white hover:bg-[#00187A] disabled:opacity-40 transition cursor-pointer'
                    }, tr('Add','添加'))
                  )
                : (childTasks.length === 0 && h('button', {
                    type: 'button',
                    onClick: function () { setAddingSub(true); },
                    className: 'w-full rounded-[12px] border border-dashed border-[#CBD5E1] px-3.5 py-2.5 text-left text-[12.5px] text-[#94A3B8] hover:border-[#0022AB] hover:text-[#0022AB] transition cursor-pointer'
                  }, tr('+ Add sub-task', '+ 添加子任务')))
            )
          ),

          // Progress Updates Card
          h('section', { className: 'rounded-[18px] border border-[#E2E8F0] bg-white p-5 shadow-[0_4px_18px_rgba(15,23,42,0.03)] space-y-3' },
            h('div', { className: 'flex items-center justify-between gap-2' },
              h('div', { className: 'flex items-center gap-2' },
                h('span', { className: 'h-4 w-1 rounded-full bg-[#D97706]' }),
                h('h2', { className: 'text-[14px] font-bold text-[#0F172A]' }, tr('Progress Updates','进展记录')),
                progressEntries.length > 0 && h('span', { className: 'rounded-full bg-[#F1F5F9] px-2 py-0.5 text-[11px] font-semibold text-[#64748B]' }, progressEntries.length)
              ),
              h('button', {
                type: 'button',
                onClick: function () { setProgressOpenTick(function (t) { return t + 1; }); },
                className: 'rounded-full border border-[#DCE4F2] bg-white px-2.5 py-0.5 text-[11.5px] font-medium text-[#475569] hover:border-[#0022AB] hover:text-[#0022AB] transition cursor-pointer'
              }, tr('+ Add', '+ 添加'))
            ),
            h(LocalProgressSection, {
              cardMode: true,
              openTick: progressOpenTick,
              taskId: task.id,
              entries: progressEntries,
              onAdd: onAddProgress,
              onRemove: onRemoveProgress
            })
          )
        ),

        // RIGHT COLUMN: Metadata Sidebar (aligned with Spec Details)
        h('aside', { className: 'space-y-5 sticky top-4' },
          // Task Details Card (Direct Inline Edit — no Edit button)
          h('section', { className: 'rounded-[18px] border border-[#E2E8F0] bg-white p-5 shadow-[0_4px_18px_rgba(15,23,42,0.03)] space-y-3.5' },
            h('div', { className: 'flex items-center gap-2' },
              h('span', { className: 'h-4 w-1 rounded-full bg-[#0022AB]' }),
              h('h2', { className: 'text-[14px] font-bold text-[#0F172A]' }, tr('Task Details','任务属性'))
            ),

            h('div', { className: 'space-y-3 text-[12.5px]' },
              // Priority (direct inline click-to-switch pill)
              h('div', { className: 'flex items-center justify-between gap-2' },
                h('span', { className: 'text-[#94A3B8] shrink-0' }, tr('Priority','优先级')),
                SelectComp
                  ? h(SelectComp, {
                      value: task.quadrant || 'not_urgent_not_important',
                      options: QUADRANTS.map(function (q) { return { value: q.key, label: '• ' + q.label }; }),
                      onChange: function (nextKey) {
                        var qObj = QUADRANT_MAP[nextKey];
                        if (qObj && nextKey !== task.quadrant) onMoveQuadrant(task.id, qObj.short);
                      },
                      style: { background: qInfo.bg, color: qInfo.color, borderColor: qInfo.border },
                      className: 'h-[26px] rounded-full border px-2.5 text-[11px] font-semibold cursor-pointer hover:opacity-85 transition'
                    })
                  : h('span', {
                      style: { background: qInfo.bg, color: qInfo.color, borderColor: qInfo.border },
                      className: 'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold'
                    }, qInfo.label)
              ),

              // Due Date (click to pick inline)
              h('div', { className: 'flex items-center justify-between gap-2' },
                h('span', { className: 'text-[#94A3B8] shrink-0' }, tr('Due Date','截止日期')),
                editingDue
                  ? h('div', { className: 'flex items-center gap-1.5' },
                      window.KorinDateInput
                        ? h(window.KorinDateInput, {
                            value: deadline,
                            placeholder: tr('Not set','未设置'),
                            onChange: function (val) {
                              setDeadline(val);
                              onEdit({ id: task.id, deadline: val });
                              setEditingDue(false);
                            }
                          })
                        : h('input', {
                            type: 'date',
                            value: deadline,
                            autoFocus: true,
                            onChange: function (e) {
                              setDeadline(e.target.value);
                              onEdit({ id: task.id, deadline: e.target.value });
                              setEditingDue(false);
                            },
                            className: 'rounded-[8px] border border-[#DCE4F2] px-2 py-1 text-[11.5px]'
                          }),
                      deadline && h('button', {
                        type: 'button',
                        title: 'Clear date',
                        onClick: function () {
                          setDeadline('');
                          onEdit({ id: task.id, deadline: '' });
                          setEditingDue(false);
                        },
                        className: 'text-[11px] text-[#94A3B8] hover:text-[#DC2626] cursor-pointer px-1'
                      }, '×'),
                      h('button', {
                        type: 'button',
                        onClick: function () { setEditingDue(false); },
                        className: 'text-[11px] font-medium text-[#0022AB] cursor-pointer'
                      }, 'OK')
                    )
                  : h('button', {
                      type: 'button',
                      onClick: function () { setEditingDue(true); },
                      className: 'rounded-full px-2.5 py-0.5 text-[12px] font-medium tabular-nums transition cursor-pointer hover:bg-[#F1F5F9] ' + (
                        dl && dl.overdue && !isDone
                          ? 'bg-[#FFF1F2] text-[#BE123C] font-semibold'
                          : dl && dl.today && !isDone
                            ? 'bg-[#EEF3FE] text-[#0022AB] font-semibold'
                            : dl
                              ? 'text-[#0F172A]'
                              : 'text-[#94A3B8]'
                      )
                    }, dl ? dl.text : tr('Not set','未设置'))
              ),

              // People (click to edit inline)
              h('div', { className: 'flex items-center justify-between gap-2' },
                h('span', { className: 'text-[#94A3B8] shrink-0' }, tr('People','关联方')),
                editingPeople
                  ? h('input', {
                      type: 'text',
                      autoFocus: true,
                      value: stakeholders,
                      placeholder: 'e.g. Alex, Chris',
                      onChange: function (e) { setStakeholders(e.target.value); },
                      onBlur: function () {
                        var orig = Array.isArray(task.stakeholders) ? task.stakeholders.join('、') : '';
                        if (stakeholders !== orig) onEdit({ id: task.id, stakeholders: stakeholders.replace(/、/g, ',') });
                        setEditingPeople(false);
                      },
                      onKeyDown: function (e) {
                        if (e.key === 'Enter') {
                          var orig = Array.isArray(task.stakeholders) ? task.stakeholders.join('、') : '';
                          if (stakeholders !== orig) onEdit({ id: task.id, stakeholders: stakeholders.replace(/、/g, ',') });
                          setEditingPeople(false);
                        }
                        if (e.key === 'Escape') {
                          setStakeholders(Array.isArray(task.stakeholders) ? task.stakeholders.join('、') : '');
                          setEditingPeople(false);
                        }
                      },
                      className: 'h-7 w-[170px] rounded-[8px] border border-[#0022AB] bg-white px-2 text-right text-[12px] text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none'
                    })
                  : h('button', {
                      type: 'button',
                      onClick: function () { setEditingPeople(true); },
                      className: 'max-w-[180px] truncate rounded-full px-2 py-0.5 text-right text-[12px] transition cursor-pointer hover:bg-[#F1F5F9] ' + (
                        stakeList.length > 0 ? 'font-medium text-[#0F172A]' : 'text-[#94A3B8]'
                      )
                    }, stakeList.length > 0 ? stakeList.join(', ') : tr('Not set','未设置'))
              ),

              // Assigned By (when present)
              leaderName && h('div', { className: 'flex items-center justify-between gap-2' },
                h('span', { className: 'text-[#94A3B8] shrink-0' }, tr('Assigned By','指派人')),
                h('span', { className: 'rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-2.5 py-0.5 text-[11px] font-semibold text-[#B45309]' }, leaderName)
              ),

              h('div',{className:'flex items-center justify-between gap-2'},
                h('span',{className:'text-[#94A3B8] shrink-0'},tr('Goal','关联目标')),
                h(window.KorinWork.GoalPicker,{meta:pzMeta,task:task,align:'right',change:fields=>onEdit({id:task.id,...fields})})),

              // Waiting / Blocker Note (with Waiting vs Blocker type; auto-logs to Progress Updates only on Resolve)
              !isDone && (function () {
                var commitBlocker = function (rawNext, isResolve, nextTypeOverride) {
                  var next = String(rawNext || '').trim();
                  var typeToSave = nextTypeOverride || blockerType || 'waiting';
                  var orig = Array.isArray(task.blockedReasons) ? task.blockedReasons.join('；').trim() : '';
                  var origType = task.blockerType === 'blocker' ? 'blocker' : 'waiting';
                  if (next !== orig || (next && typeToSave !== origType)) {
                    onSetBlock(task.id, next ? [next] : [], typeToSave);
                    if (isResolve && orig && onAddProgress) {
                      var prefix = origType === 'blocker' ? '[已解决卡点] ' : '[已解决等待] ';
                      onAddProgress(task.id, prefix + orig);
                    }
                  }
                  setBlockerText(next);
                  setBlockerType(typeToSave);
                  setEditingBlocker(false);
                };
                var handleSwitchType = function (nextType) {
                  if (nextType === blockerType) return;
                  setBlockerType(nextType);
                  var cur = String(blockerText || '').trim();
                  if (cur) {
                    onSetBlock(task.id, [cur], nextType);
                  }
                };
                return h('div', { className: 'space-y-1.5 border-t border-[#F1F5F9] pt-2.5' },
                  h('div', { className: 'flex items-center justify-between gap-2' },
                    h('div', { className: 'inline-flex items-center rounded-full bg-[#F1F5F9] p-0.5 text-[10.5px] font-semibold' },
                      h('button', {
                        type: 'button',
                        onClick: function () { handleSwitchType('waiting'); },
                        className: 'rounded-full px-2 py-0.5 transition cursor-pointer ' + (
                          blockerType === 'waiting'
                            ? 'bg-white text-[#B45309] shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                            : 'text-[#64748B] hover:text-[#0F172A]'
                        )
                      }, tr('Waiting','等待他人')),
                      h('button', {
                        type: 'button',
                        onClick: function () { handleSwitchType('blocker'); },
                        className: 'rounded-full px-2 py-0.5 transition cursor-pointer ' + (
                          blockerType === 'blocker'
                            ? 'bg-white text-[#C2410C] shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                            : 'text-[#64748B] hover:text-[#0F172A]'
                        )
                      }, tr('Blocker','卡点'))
                    ),
                    blockerText.trim() && !editingBlocker && h('button', {
                      type: 'button',
                      onClick: function () { commitBlocker('', true); },
                      className: 'text-[11px] text-[#94A3B8] hover:text-[#0022AB] cursor-pointer'
                    }, 'Resolve')
                  ),
                  editingBlocker
                    ? h('textarea', {
                        value: blockerText,
                        rows: 2,
                        autoFocus: true,
                        placeholder: blockerType === 'blocker'
                          ? 'Describe the blocker (Enter to save)'
                          : 'Who or what are you waiting on? (Enter to save)',
                        onChange: function (e) { setBlockerText(e.target.value); },
                        onBlur: function () { commitBlocker(blockerText, false); },
                        onKeyDown: function (e) {
                          if (e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault();
                            commitBlocker(blockerText, false);
                          }
                          if (e.key === 'Escape') {
                            setBlockerText(Array.isArray(task.blockedReasons) ? task.blockedReasons.join('；') : '');
                            setEditingBlocker(false);
                          }
                        },
                        className: 'w-full resize-none rounded-[8px] border border-[#0022AB]/50 bg-white px-2.5 py-1.5 text-[12.5px] leading-relaxed text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#0022AB] focus:outline-none'
                      })
                    : h('button', {
                        type: 'button',
                        onClick: function () { setEditingBlocker(true); },
                        className: 'w-full rounded-[8px] px-1.5 py-1 -mx-1.5 text-left text-[12.5px] leading-relaxed transition cursor-pointer hover:bg-[#F8FAFC] ' + (
                          blockerText.trim()
                            ? (blockerType === 'blocker' ? 'text-[#C2410C] whitespace-pre-wrap break-words' : 'text-[#1E293B] whitespace-pre-wrap break-words')
                            : 'text-[#94A3B8]'
                        )
                      }, blockerText.trim() || tr('Not set','未设置'))
                );
              })()
            )
          ),

          // Related Links Card (Collapsed by default; click + 添加 to open 3-tab picker modal)
          h('section', { className: 'rounded-[18px] border border-[#E2E8F0] bg-white p-5 shadow-[0_4px_18px_rgba(15,23,42,0.03)] space-y-3' },
            h('div', { className: 'flex items-center justify-between gap-2' },
              h('div', { className: 'flex items-center gap-2' },
                h('span', { className: 'h-4 w-1 rounded-full bg-[#0022AB]' }),
                h('h2', { className: 'text-[14px] font-bold text-[#0F172A]' }, tr('Related Links','关联其他信息'))
              ),
              h('button', {
                type: 'button',
                onClick: function () { setLinkModalOpen(true); },
                className: 'rounded-full border border-[#DCE4F2] bg-white px-2.5 py-0.5 text-[11.5px] font-medium text-[#475569] hover:border-[#0022AB] hover:text-[#0022AB] transition cursor-pointer'
              }, tr('+ Add', '+ 添加'))
            ),
            (linkedMilestones.length > 0 || linkedVersions.length > 0 || linkedSpecs.length > 0)
              ? h('div', { className: 'space-y-1.5' },
                  linkedMilestones.map(function (msKey) {
                    return h('div', {
                      key: 'ms-' + msKey,
                      className: 'group flex items-center justify-between gap-2 rounded-[10px] border border-[#EEF2F8] bg-[#FAFBFD] px-3 py-2'
                    },
                      h('div', { className: 'flex min-w-0 flex-1 items-center gap-2' },
                        h('span', { className: 'shrink-0 rounded bg-[#F5F0FA] px-1.5 py-0.5 text-[10px] font-semibold text-[#6B3FA0]' }, tr('Milestone', '里程碑')),
                        h('span', { className: 'truncate text-[12.5px] font-medium text-[#1E293B]', title: msKey }, msKey)
                      ),
                      h('button', {
                        type: 'button',
                        title: tr('Unlink milestone', '取消关联'),
                        onClick: function () {
                          var nextMs = linkedMilestones.filter(function (x) { return x !== msKey; });
                          onSetTaskLinks(task.id, { linkedMilestones: nextMs, linkedVersions: linkedVersions, linkedDemandIds: linkedDemandIds });
                        },
                        className: 'opacity-0 group-hover:opacity-100 px-1 text-[12px] text-[#94A3B8] hover:text-[#DC2626] transition cursor-pointer'
                      }, '×')
                    );
                  }),
                  linkedVersions.map(function (lv) {
                    var lvKey = String(lv.id || lv.versionNo);
                    var lvLabel = String(lv.versionNo || lv.id);
                    return h('div', {
                      key: lvKey,
                      className: 'group flex items-center justify-between gap-2 rounded-[10px] border border-[#EEF2F8] bg-[#FAFBFD] px-3 py-2 hover:border-[#C7D7FE] hover:bg-[#F5F8FF]/60 transition'
                    },
                      h('button', {
                        type: 'button',
                        onClick: function () { onOpenVersion(lvLabel); },
                        className: 'flex min-w-0 flex-1 items-center gap-2 text-left cursor-pointer'
                      },
                        h('span', { className: 'shrink-0 rounded bg-[#EEF3FE] px-1.5 py-0.5 text-[10px] font-semibold text-[#0022AB]' }, tr('Release', '版本')),
                        h('span', { className: 'truncate text-[12.5px] font-medium text-[#0F172A] group-hover:text-[#0022AB]' }, lvLabel)
                      ),
                      h('button', {
                        type: 'button',
                        title: tr('Unlink release', '取消关联'),
                        onClick: function () {
                          var nextVers = linkedVersions.filter(function (x) { return String(x.id || x.versionNo) !== lvKey; });
                          onSetTaskLinks(task.id, { linkedMilestones: linkedMilestones, linkedVersions: nextVers, linkedDemandIds: linkedDemandIds });
                        },
                        className: 'opacity-0 group-hover:opacity-100 px-1 text-[12px] text-[#94A3B8] hover:text-[#DC2626] transition cursor-pointer'
                      }, '×')
                    );
                  }),
                  linkedSpecs.map(function (sp) {
                    return h('div', {
                      key: sp.id,
                      className: 'group flex items-center justify-between gap-2 rounded-[10px] border border-[#EEF2F8] bg-[#FAFBFD] px-3 py-2 hover:border-[#C7D7FE] hover:bg-[#F5F8FF]/60 transition'
                    },
                      h('button', {
                        type: 'button',
                        onClick: function () { onOpenItem(sp); },
                        className: 'flex min-w-0 flex-1 items-center gap-2 text-left cursor-pointer'
                      },
                        h('span', { className: 'shrink-0 rounded bg-[#F1F5F9] px-1.5 py-0.5 text-[10px] font-semibold text-[#475569]' }, tr('Spec', '需求')),
                        h('span', { className: 'truncate text-[12.5px] font-medium text-[#1E293B] group-hover:text-[#0022AB]' }, sp.title)
                      ),
                      h('button', {
                        type: 'button',
                        title: tr('Unlink spec', '取消关联'),
                        onClick: function () {
                          var nextIds = linkedDemandIds.filter(function (x) { return String(x) !== String(sp.id); });
                          onSetTaskLinks(task.id, { linkedMilestones: linkedMilestones, linkedVersions: linkedVersions, linkedDemandIds: nextIds });
                        },
                        className: 'opacity-0 group-hover:opacity-100 px-1 text-[12px] text-[#94A3B8] hover:text-[#DC2626] transition cursor-pointer'
                      }, '×')
                    );
                  })
                )
              : h('div', { className: 'text-[12px] text-[#94A3B8]' }, tr('No related links yet.', '暂无关联信息')),
            linkModalOpen && h(RelatedLinksModal, {
              milestoneOptions: milestoneOptions,
              versionRecords: versionRecords,
              allItems: allItems,
              linkedMilestones: linkedMilestones,
              linkedVersions: linkedVersions,
              linkedDemandIds: linkedDemandIds,
              onClose: function () { setLinkModalOpen(false); },
              onSave: function (patch) {
                onSetTaskLinks(task.id, patch);
                setLinkModalOpen(false);
              }
            })
          ),

          // Deliverables Card
          h('section', { className: 'rounded-[18px] border border-[#E2E8F0] bg-white p-5 shadow-[0_4px_18px_rgba(15,23,42,0.03)]' },
            h(TaskAttachmentsSection, {
              cardMode: true,
              taskId: task.id,
              attachments: attachments,
              onUpload: onUploadAttachment,
              onRemove: onRemoveAttachment,
              onPreview: onPreviewAttachment
            })
          )
        )
      )
    );
  }

  function formatDateTime(iso) {
    if (!iso) return '';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso).slice(0, 16);
    var p = function (n) { return n < 10 ? '0' + n : '' + n; };
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
  }

  function formatSmartDateTime(iso) {
    if (!iso) return '';
    var s = String(iso).trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
      var curY = String(new Date().getFullYear());
      return s.slice(0, 4) === curY ? s.slice(5) : s;
    }
    var d = new Date(s);
    if (isNaN(d.getTime())) return s.slice(0, 16);
    var p = function (n) { return n < 10 ? '0' + n : '' + n; };
    var mdhm = p(d.getMonth() + 1) + '-' + p(d.getDate()) + ' ' + p(d.getHours()) + ':' + p(d.getMinutes());
    return d.getFullYear() === new Date().getFullYear() ? mdhm : (d.getFullYear() + '-' + mdhm);
  }

  function formatFileSize(bytes) {
    var b = Number(bytes) || 0;
    if (b < 1024) return b + ' B';
    if (b < 1024 * 1024) return (b / 1024).toFixed(1) + ' KB';
    return (b / (1024 * 1024)).toFixed(1) + ' MB';
  }

  function TaskAttachmentsSection(props) {
    var taskId = props.taskId;
    var attachments = props.attachments || [];
    var onUpload = props.onUpload;
    var onRemove = props.onRemove;
    var onPreview = props.onPreview;
    var fileRef = useRef(null);
    var _uploading = useState(false);
    var uploading = _uploading[0], setUploading = _uploading[1];

    var handleFiles = function (fileList) {
      var files = Array.prototype.slice.call(fileList || []);
      if (!files.length || !onUpload) return;
      setUploading(true);
      Promise.all(files.map(function (file) {
        return new Promise(function (resolve) {
          var reader = new FileReader();
          reader.onload = function () {
            resolve({
              taskId: taskId,
              name: file.name,
              mime: file.type || '',
              dataBase64: String(reader.result || '')
            });
          };
          reader.onerror = function () { resolve(null); };
          reader.readAsDataURL(file);
        });
      })).then(function (payloads) {
        var valid = payloads.filter(Boolean);
        return valid.reduce(function (p, item) {
          return p.then(function () { return onUpload(item); });
        }, Promise.resolve());
      }).finally(function () {
        setUploading(false);
      });
    };

    var api = window.KorinWork.editorApi();

    return h('div', { className: props.cardMode ? 'space-y-3' : 'space-y-2 border-t border-[#F1F5F9] pt-3' },
      h('div', { className: 'flex items-center justify-between' },
        props.cardMode
          ? h('div', { className: 'flex items-center gap-2' },
              h('span', { className: 'h-4 w-1 rounded-full bg-[#0022AB]' }),
              h('h2', { className: 'text-[14px] font-bold text-[#0F172A]' }, tr('Deliverables (','交付物 (') + attachments.length + ')')
            )
          : h('span', { className: 'text-[11.5px] font-semibold text-[#64748B]' }, tr('Deliverables (','交付物 (') + attachments.length + ')'),
        h('button', {
          type: 'button',
          disabled: uploading,
          onClick: function () { if (fileRef.current) fileRef.current.click(); },
          className: 'rounded-full border border-[#C7D7FE] bg-[#EEF3FE] px-2.5 py-0.5 text-[11px] font-semibold text-[#0022AB] hover:bg-[#0022AB] hover:text-white disabled:opacity-45 transition cursor-pointer'
        }, uploading ? 'Uploading...' : tr('+ Upload','＋ 上传'))
      ),
      h('input', {
        ref: fileRef,
        type: 'file',
        multiple: true,
        className: 'hidden',
        onChange: function (e) {
          handleFiles(e.target.files);
          e.target.value = '';
        }
      }),
      attachments.length === 0
        ? h('div', { className: 'text-[11.5px] text-[#94A3B8]' }, tr('Upload HTML roadmaps, PDFs, images, Word/PPT/Excel deliverables','上传 HTML、PDF、图片、Word、PPT 或 Excel 文件'))
        : h('div', { className: 'space-y-1.5' },
            attachments.map(function (att) {
              var ext = String(att.ext || '').toLowerCase();
              var isHtml = ext === '.html' || ext === '.htm';
              var isImg = /\.(png|jpe?g|gif|webp|svg)$/i.test(att.name || '') || /^image\//i.test(att.mime || '');
              var isPdf = ext === '.pdf';
              var tag = isHtml ? 'HTML' : (isImg ? 'IMG' : (isPdf ? 'PDF' : (ext.replace('.', '').toUpperCase() || 'FILE')));
              var tagCls = isHtml
                ? 'bg-[#EEF3FE] text-[#0022AB]'
                : (isImg ? 'bg-[#ECFDF5] text-[#059669]' : 'bg-[#F1F5F9] text-[#475569]');
              var dlUrl = api && api.getTaskAttachmentUrl ? api.getTaskAttachmentUrl(att.id, true) : '';
              return h('div', {
                key: att.id,
                className: 'group flex items-center justify-between gap-2 rounded-[10px] border border-[#E5ECF8] bg-[#FAFBFD] px-2.5 py-2 hover:border-[#0022AB]/40 transition'
              },
                h('button', {
                  type: 'button',
                  onClick: function () {
                    if ((isHtml || isImg || isPdf) && onPreview) {
                      onPreview(att);
                    } else if (dlUrl) {
                      window.open(dlUrl, '_blank');
                    }
                  },
                  className: 'flex min-w-0 flex-1 items-center gap-2 text-left'
                },
                  h('span', { className: 'shrink-0 rounded px-1.5 py-0.5 text-[9.5px] font-bold ' + tagCls }, tag),
                  h('div', { className: 'min-w-0 flex-1' },
                    h('div', { className: 'truncate text-[12px] font-medium text-[#0F172A] group-hover:text-[#0022AB]', title: att.name }, att.name),
                    h('div', { className: 'text-[10px] text-[#94A3B8] tabular-nums' }, formatFileSize(att.size) + (isHtml ? ' · Click to preview' : (isImg ? ' · Click to view' : '')))
                  )
                ),
                h('div', { className: 'flex shrink-0 items-center gap-1' },
                  dlUrl && h('a', {
                    href: dlUrl,
                    download: att.name,
                    title: 'Download',
                    onClick: function (e) { e.stopPropagation(); },
                    className: 'rounded px-1.5 py-0.5 text-[11px] text-[#64748B] hover:bg-white hover:text-[#0022AB]'
                  }, '↓'),
                  h('button', {
                    type: 'button',
                    title: tr('Delete','删除'),
                    onClick: function (e) {
                      e.stopPropagation();
                      if (onRemove) onRemove(taskId, att.id);
                    },
                    className: 'opacity-0 group-hover:opacity-100 rounded px-1 text-[12px] text-[#94A3B8] hover:text-[#DC2626] transition'
                  }, '×')
                )
              );
            })
          )
    );
  }

  function AssignedTaskInspector(props) {
    var task = props.task;
    var progressEntries = props.progressEntries || [];
    var onAddProgress = props.onAddProgress;
    var onRemoveProgress = props.onRemoveProgress;
    var attachments = props.attachments || [];
    var onUploadAttachment = props.onUploadAttachment;
    var onRemoveAttachment = props.onRemoveAttachment;
    var onPreviewAttachment = props.onPreviewAttachment;
    var onClose = props.onClose;
    var qInfo = QUADRANT_MAP[task.quadrant] || QUADRANTS[3];
    var steps = (Array.isArray(task.steps) ? task.steps.slice() : []).sort(function (a, b) {
      return (Number(a.sortOrder) || 0) - (Number(b.sortOrder) || 0);
    });
    var doneSteps = steps.filter(function (s) { return s.done || s.completed; }).length;
    var totalHours = steps.reduce(function (sum, s) { return sum + (Number(s.estimatedHours) || 0); }, 0);
    var dl = formatDeadline(task.deadline);

    return h('aside', {
      className: 'rounded-[20px] border border-[#FDE68A] bg-white p-5 shadow-[0_8px_28px_rgba(15,23,42,0.05)] space-y-4 self-start sticky top-4'
    },
      h('div', { className: 'flex items-center justify-between border-b border-[#FEF3C7] pb-3' },
        h('div', { className: 'flex items-center gap-2' },
          h('span', { className: 'rounded-full bg-[#FFFBEB] border border-[#FDE68A] px-2.5 py-0.5 text-[11.5px] font-semibold text-[#B45309]' },
            'Assigned' + (task.leaderName ? (' · ' + task.leaderName) : '')
          ),
          h('span', { className: 'text-[11px] text-[#94A3B8]' }, 'Read-only')
        ),
        h('button', {
          type: 'button',
          onClick: onClose,
          className: 'flex h-7 w-7 items-center justify-center rounded-full text-[#94A3B8] hover:bg-[#F1F5F9] hover:text-[#0F172A]'
        }, '×')
      ),

      h('div', { className: 'space-y-2' },
        h('h3', { className: 'text-[15.5px] font-semibold leading-snug text-[#0F172A]' }, task.title),
        task.description && h('div', {
          className: 'whitespace-pre-wrap rounded-[12px] border border-[#F1F5F9] bg-[#FAFBFD] px-3.5 py-2.5 text-[12.5px] leading-relaxed text-[#475569]'
        }, task.description)
      ),

      h('div', { className: 'grid grid-cols-2 gap-2.5 text-[12px]' },
        h('div', { className: 'rounded-[11px] border border-[#F1F5F9] bg-[#F8FAFC] px-3 py-2' },
          h('div', { className: 'text-[10.5px] text-[#94A3B8]' }, tr('Priority Quadrant','优先级')),
          h('div', { className: 'mt-1 flex items-center gap-1.5 font-semibold text-[#0F172A]' },
            h('span', { style: { background: qInfo.dot }, className: 'h-2 w-2 rounded-full' }),
            h('span', null, qInfo.label)
          )
        ),
        h('div', { className: 'rounded-[11px] border border-[#F1F5F9] bg-[#F8FAFC] px-3 py-2' },
          h('div', { className: 'text-[10.5px] text-[#94A3B8]' }, tr('Due Date','截止日期')),
          h('div', { className: 'mt-1 font-semibold ' + (dl && dl.overdue ? 'text-[#BE123C]' : 'text-[#0F172A]') },
            task.deadline ? String(task.deadline).slice(0, 10) : 'None'
          )
        ),
        h('div', { className: 'col-span-2 rounded-[11px] border border-[#F1F5F9] bg-[#F8FAFC] px-3 py-2 flex items-center justify-between' },
          h('span', { className: 'text-[10.5px] text-[#94A3B8]' }, 'Assigned At'),
          h('span', { className: 'font-medium text-[#334155]' }, formatDateTime(task.assignedAt) || '-')
        )
      ),

      h('div', { className: 'space-y-2' },
        h('div', { className: 'flex items-center justify-between text-[11.5px] font-semibold text-[#64748B]' },
          h('span', null, 'Steps (' + doneSteps + '/' + steps.length + ')')
        ),
        steps.length === 0
          ? h('div', { className: 'text-[12px] text-[#94A3B8]' }, 'No steps')
          : h('div', { className: 'space-y-1.5' },
              steps.map(function (st, idx) {
                var stepDone = Boolean(st.done || st.completed);
                return h('div', {
                  key: st.id || idx,
                  className: 'flex items-start gap-2 rounded-[10px] border border-[#F1F5F9] bg-[#FAFBFD] px-3 py-2'
                },
                  h('span', {
                    className: 'mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ' + (
                      stepDone ? 'bg-[#059669] text-white' : 'border border-[#CBD5E1] bg-white text-[#94A3B8]'
                    )
                  }, stepDone ? '✓' : String(idx + 1)),
                  h('span', { className: 'text-[12.5px] leading-relaxed ' + (stepDone ? 'line-through text-[#94A3B8]' : 'text-[#334155]') }, st.title || st.text || '')
                );
              })
            )
      ),

      // Local progress timeline (editable even for read-only assigned tasks!)
      h(LocalProgressSection, {
        taskId: task.id,
        entries: progressEntries,
        onAdd: onAddProgress,
        onRemove: onRemoveProgress
      }),

      // Task Deliverable Documents / Attachments
      h(TaskAttachmentsSection, {
        taskId: task.id,
        attachments: attachments,
        onUpload: onUploadAttachment,
        onRemove: onRemoveAttachment,
        onPreview: onPreviewAttachment
      })
    );
  }

  function TaskView(props) {
    var allItems = Array.isArray(props && props.items) ? props.items : [];
    var versionRecords = Array.isArray(props && props.versionRecords) ? props.versionRecords : [];
    var onOpenItem = (props && props.onOpenItem) || function () {};
    var onOpenVersion = (props && props.onOpenVersion) || function () {};
    var api = window.KorinWork.editorApi();

    var _tasks = useState([]);
    var tasks = _tasks[0], setTasks = _tasks[1];

    var _assigned = useState([]);
    var assigned = _assigned[0], setAssigned = _assigned[1];

    var _progressMap = useState({});
    var progressMap = _progressMap[0], setProgressMap = _progressMap[1];

    var _attachmentsMap = useState({});
    var attachmentsMap = _attachmentsMap[0], setAttachmentsMap = _attachmentsMap[1];

    var _linksMap = useState({});
    var linksMap = _linksMap[0], setLinksMap = _linksMap[1];

    var _previewAtt = useState(null);
    var previewAtt = _previewAtt[0], setPreviewAtt = _previewAtt[1];

    useEffect(function () {
      if (!previewAtt) return;
      var onKeyDown = function (e) { if (e.key === 'Escape') setPreviewAtt(null); };
      window.addEventListener('keydown', onKeyDown);
      return function () { window.removeEventListener('keydown', onKeyDown); };
    }, [previewAtt]);

    var _loading = useState(true);
    var loading = _loading[0], setLoading = _loading[1];

    var _error = useState('');
    var error = _error[0], setError = _error[1];

    var _tab = useState('active'); // 'active' | 'waiting' | 'done'
    var tab = _tab[0], setTab = _tab[1];

    var _quickText = useState('');
    var quickText = _quickText[0], setQuickText = _quickText[1];

    const [quickGoal,setQuickGoal] = useState({});
    var _pzMeta = useState({ okrs: [], milestones: [], teamMilestones: [] });
    var pzMeta = _pzMeta[0], setPzMeta = _pzMeta[1];

    var _adding = useState(false);
    var adding = _adding[0], setAdding = _adding[1];

    var _selectedId = useState('');
    var selectedId = _selectedId[0], setSelectedId = _selectedId[1];

    var focusTask = props && props.focusTask;
    var focusKey = focusTask && focusTask.id ? (String(focusTask.id) + ':' + String(focusTask.ts || '')) : '';
    var focusAppliedRef = useRef('');
    useEffect(function () {
      if (!focusKey || focusAppliedRef.current === focusKey) return;
      var target = tasks.find(function (t) { return String(t.id) === String(focusTask.id); })
        || assigned.find(function (t) { return String(t.id) === String(focusTask.id); });
      if (!target) return;
      if (target.__assigned) {
        focusAppliedRef.current=focusKey;
        api.localTaskAdoptAssigned(target).then(res=>{setSelectedId(res.data.id);loadTasks(true)}).catch(e=>showToast(e.message));
        return;
      }
      focusAppliedRef.current = focusKey;
      setTab(target.__assigned ? 'assigned' : (target.status === 'done' ? 'done' : 'active'));
      setSelectedId(target.id);
    }, [focusKey, tasks, assigned]);

    var _expandedParents = useState({});
    var expandedParents = _expandedParents[0], setExpandedParents = _expandedParents[1];

    var _toast = useState('');
    var toast = _toast[0], setToast = _toast[1];

    var showToast = function (msg) {
      setToast(msg);
      window.clearTimeout(window.__korinTaskToastTimer);
      window.__korinTaskToastTimer = window.setTimeout(function () { setToast(''); }, 2400);
    };

    var isLocalTaskId = function (id) {
      return String(id || '').indexOf('lt_') === 0;
    };

    const requestId = useRef(0);
    var loadTasks = function (silent) {
      const seq=++requestId.current;
      if (!api || (!api.localTaskList && !api.pzListTasks)) {
        setLoading(false);
        setError('请先完全退出并重启 DSH Desktop（Cmd + Q）以启用任务接口。');
        return;
      }
      if (!silent) setLoading(true);
      setError('');
      Promise.all([
        api.localTaskList ? api.localTaskList() : Promise.resolve({ data: [] }),
        api.pzListTasks ? api.pzListTasks('all').catch(function () { return { data: [] }; }) : Promise.resolve({ data: [] }),
        api.pzListAssigned ? api.pzListAssigned().catch(function () { return { data: [] }; }) : Promise.resolve({ data: [] }),
        api.taskProgressList ? api.taskProgressList().catch(function () { return { progressMap: {} }; }) : Promise.resolve({ progressMap: {} }),
        api.taskAttachmentsList ? api.taskAttachmentsList().catch(function () { return { attachmentsMap: {} }; }) : Promise.resolve({ attachmentsMap: {} }),
        api.taskLinksList ? api.taskLinksList().catch(function () { return { linksMap: {} }; }) : Promise.resolve({ linksMap: {} })
      ]).then(function (results) {
        if (seq!==requestId.current) return;
        var rawAssigned = (results[2] && Array.isArray(results[2].data)) ? results[2].data : [];
        var assignedLeaderById = {};
        rawAssigned.forEach(function (a) {
          if (a && a.id) assignedLeaderById[String(a.id)] = a.leaderName || a.assignerName || '';
        });
        var localList = (results[0] && Array.isArray(results[0].data)) ? results[0].data.map(function (t) {
          var leader = t.leaderName || (t.originalAssigned && t.originalAssigned.leaderName) || (t.sourceAssignedId ? assignedLeaderById[String(t.sourceAssignedId)] : '') || '';
          return Object.assign({}, t, { __source: 'local', leaderName: leader });
        }) : [];
        var adoptedByAssignedId = {};
        localList.forEach(function (t) {
          if (t && t.sourceAssignedId) adoptedByAssignedId[String(t.sourceAssignedId)] = t;
        });
        var pzList = (results[1] && Array.isArray(results[1].data)) ? results[1].data.map(function (t) {
          return Object.assign({}, t, { __source: 'pz' });
        }) : [];
        var assignedList = rawAssigned.map(function (t) {
          var adopted = adoptedByAssignedId[String(t.id)];
          if (adopted) return Object.assign({}, adopted, { leaderName: adopted.leaderName || t.leaderName || '' });
          return Object.assign({}, t, { __assigned: true, __source: 'assigned' });
        });
        localList.forEach(t => {
          if (t.sourceAssignedId && !assignedList.some(a=>a.id===t.id)) assignedList.push(t);
        });
        var pMap = (results[3] && results[3].progressMap && typeof results[3].progressMap === 'object') ? results[3].progressMap : {};
        var aMap = (results[4] && results[4].attachmentsMap && typeof results[4].attachmentsMap === 'object') ? results[4].attachmentsMap : {};
        var lMap = (results[5] && results[5].linksMap && typeof results[5].linksMap === 'object') ? results[5].linksMap : {};
        var mergedTasks = localList.concat(pzList);
        setTasks(window.KorinTaskDisplay ? window.KorinTaskDisplay.withParentTitles(mergedTasks) : mergedTasks);
        setAssigned(assignedList);
        setProgressMap(pMap);
        setAttachmentsMap(aMap);
        setLinksMap(lMap);
        setLoading(false);
      }).catch(function (err) {
        setLoading(false);
        setError((err && err.message) || '读取任务失败');
      });
    };

    useEffect(function () {
      loadTasks(false);
      api.pzMeta().then(setPzMeta).catch(e=>showToast(e.message));
    }, []);

    // AI 助手/其他入口在后台改了任务数据后，重新拉取本页的任务、步骤、进度等。
    useEffect(function () {
      var onTasksChanged = function () { loadTasks(true); };
      window.addEventListener('korin-desk:tasks-changed', onTasksChanged);
      return function () { window.removeEventListener('korin-desk:tasks-changed', onTasksChanged); };
    }, []);

    var activeTasks = useMemo(function () {
      return tasks.filter(function (t) { return t.status !== 'done'; });
    }, [tasks]);

    var waitingTasks = useMemo(function () {
      return tasks.filter(isWaitingTask);
    }, [tasks]);

    var doneTasks = useMemo(function () {
      return tasks.filter(function (t) { return t.status === 'done'; });
    }, [tasks]);

    var visibleTasks = tab === 'assigned' ? assigned : (tab === 'waiting' ? waitingTasks : (tab === 'done' ? doneTasks : activeTasks));

    var selectedTask = useMemo(function () {
      if (!selectedId) return null;
      return tasks.find(function (t) { return t.id === selectedId; })
        || assigned.find(function (t) { return t.id === selectedId; })
        || null;
    }, [tasks, assigned, selectedId]);

    useEffect(function () {
      if (props.onDetailOpenChange) props.onDetailOpenChange(Boolean(selectedTask));
      return function () {
        if (props.onDetailOpenChange) props.onDetailOpenChange(false);
      };
    }, [Boolean(selectedTask)]);

    var handleQuickAdd = function (e) {
      e.preventDefault();
      var text = quickText.trim();
      if (!text || adding) return;
      if (!api || !api.localTaskAdd) {
        showToast('请先重启 DSH Desktop（Cmd + Q）以启用本地任务创建');
        return;
      }
      setAdding(true);
      api.localTaskAdd(text, quickGoal, { pzSync: true }).then(function (res) {
        setQuickGoal({});
        setQuickText('');
        setAdding(false);
        setTab('active');
        if (res && res.aiUsed) {
          showToast('Task created via AI');
        } else if (res && res.aiError) {
          showToast('Task created (AI fallback: ' + res.aiError + ')');
        } else {
          showToast(tr('Task created','任务已创建'));
        }
        loadTasks(true);
      }).catch(function (err) {
        setAdding(false);
        showToast((err && err.message) || 'Failed to add task');
      });
    };

    function afterSync(message) {showToast(message); loadTasks(true);}
    var handleToggleDone = function (task, nextDone) {
      setTasks(function (prev) {
        return prev.map(function (t) {
          return t.id === task.id ? Object.assign({}, t, { status: nextDone ? 'done' : 'todo' }) : t;
        });
      });
      var fn = isLocalTaskId(task.id) ? api.localTaskToggle : api.pzToggleTask;
      fn(task.id, nextDone).then(function () {
        showToast(nextDone ? tr('Task completed','任务已完成') : tr('Task reopened','任务已重新打开'));
        loadTasks(true);
      }).catch(function (err) {
        showToast((err && err.message) || 'Failed to update status');
        loadTasks(true);
      });
    };

    var handleMoveQuadrant = function (id, qShort) {
      var fn = isLocalTaskId(id) ? api.localTaskMove : api.pzMoveTask;
      fn(id, qShort).then(function () {
        showToast(tr('Priority updated','优先级已更新'));
        loadTasks(true);
      }).catch(function (err) { showToast((err && err.message) || 'Update failed'); });
    };

    var handleEdit = function (payload) {
      var fn = isLocalTaskId(payload && payload.id) ? api.localTaskEdit : api.pzEditTask;
      fn(payload).then(function () {
        loadTasks(true);
      }).catch(function (err) { showToast((err && err.message) || 'Save failed'); });
    };

    var handleSetBlock = function (id, reasons, blockerType) {
      var fn = isLocalTaskId(id) ? api.localTaskBlock : api.pzBlockTask;
      fn(id, reasons, blockerType).then(function () {
        loadTasks(true);
      }).catch(function (err) { showToast((err && err.message) || 'Failed to update blocker'); });
    };

    var handleSetMeeting = function (id, stage) {
      var fn = isLocalTaskId(id) ? api.localTaskMeeting : api.pzMeetingTask;
      fn(id, stage).then(function () {
        loadTasks(true);
      }).catch(function (err) { showToast((err && err.message) || 'Failed to update meeting'); });
    };

    var handleSetMaterials = function (id, state) {
      var fn = isLocalTaskId(id) ? api.localTaskMaterials : api.pzMaterialsTask;
      fn(id, state).then(function () {
        loadTasks(true);
      }).catch(function (err) { showToast((err && err.message) || 'Failed to update docs'); });
    };

    var handleStepAction = function (payload) {
      var fn = isLocalTaskId(payload && payload.id) ? api.localTaskStep : api.pzStepTask;
      fn(payload).then(function () {
        loadTasks(true);
      }).catch(function (err) { showToast((err && err.message) || 'Failed to update step'); });
    };

    var handleAddSubTask = function (parentId, subTitle) {
      if (!api || !api.localTaskAddSub) {
        showToast('Please restart DSH (Cmd + Q) to enable sub-tasks');
        return;
      }
      Promise.resolve(isLocalTaskId(parentId) ? null : api.stageTask(parentId)).then(()=>api.localTaskAddSub({ parentId: parentId, title: subTitle })).then(function () {
        setExpandedParents(function (prev) {
          var next = Object.assign({}, prev);
          next[parentId] = true;
          return next;
        });
        showToast('Sub-task added');
        loadTasks(true);
      }).catch(function (err) { showToast((err && err.message) || 'Failed to add sub-task'); });
    };

    var handleRemove = function (id) {
      var fn = isLocalTaskId(id) || taskById[id]?.pzTaskId ? api.localTaskRemove : api.pzRemoveTask;
      if(taskById[id]?.pzTaskId && !confirm('仅移除本地副本，PlanZeal 原任务将重新显示。确定继续？'))return;
      fn(id).then(function () {
        setSelectedId('');
        showToast('Task deleted');
        loadTasks(true);
      }).catch(function (err) { showToast((err && err.message) || 'Delete failed'); });
    };

    var handleAddProgress = function (taskId, text) {
      if (!api || !api.taskProgressAdd) {
        showToast('Please restart DSH (Cmd + Q) to enable local progress');
        return Promise.resolve();
      }
      return api.taskProgressAdd(taskId, text).then(function (res) {
        if (res && res.progressMap) setProgressMap(res.progressMap);
        showToast('Progress logged');
      }).catch(function (err) {
        showToast((err && err.message) || 'Failed to log progress');
      });
    };

    var handleRemoveProgress = function (taskId, entryId) {
      if (!api || !api.taskProgressRemove) return;
      api.taskProgressRemove(taskId, entryId).then(function (res) {
        if (res && res.progressMap) setProgressMap(res.progressMap);
      }).catch(function (err) {
        showToast((err && err.message) || 'Failed to delete progress');
      });
    };

    var handleUploadAttachment = function (payload) {
      if (!api || !api.taskAttachmentAdd) {
        showToast('Please restart DSH (Cmd + Q) to enable file upload');
        return Promise.resolve();
      }
      return api.taskAttachmentAdd(payload).then(function (res) {
        if (res && res.attachmentsMap) setAttachmentsMap(res.attachmentsMap);
        showToast('Uploaded: ' + (payload.name || ''));
      }).catch(function (err) {
        showToast((err && err.message) || 'Upload failed');
      });
    };

    var handleRemoveAttachment = function (taskId, attachmentId) {
      if (!api || !api.taskAttachmentRemove) return;
      api.taskAttachmentRemove(taskId, attachmentId).then(function (res) {
        if (res && res.attachmentsMap) setAttachmentsMap(res.attachmentsMap);
        showToast('Attachment deleted');
      }).catch(function (err) {
        showToast((err && err.message) || 'Delete failed');
      });
    };

    var taskById = useMemo(function () {
      var map = {};
      tasks.forEach(function (t) { if (t && t.id) map[t.id] = t; });
      assigned.forEach(function (t) { if (t && t.id && !map[t.id]) map[t.id] = t; });
      return map;
    }, [tasks, assigned]);

    var childrenByParent = useMemo(function () {
      var map = {};
      tasks.forEach(function (t) {
        if (t && t.parentId) {
          if (!map[t.parentId]) map[t.parentId] = [];
          map[t.parentId].push(t);
        }
      });
      return map;
    }, [tasks]);

    var renderTaskRow = function (t, opts) {
      opts = opts || {};
      var isSub = Boolean(opts.isSub);
      var isAssigned = Boolean(t.__assigned);
      var isDone = !isAssigned && t.status === 'done';
      var isSelected = selectedId === t.id;
      var dl = formatDeadline(t.deadline);
      var badges = isAssigned ? [] : getWaitingBadges(t);
      var steps = Array.isArray(t.steps) ? t.steps : [];
      var doneSteps = steps.filter(function (s) { return s.done || s.completed; }).length;
      var childList = (!isSub && !isAssigned && childrenByParent[t.id]) ? childrenByParent[t.id] : [];
      var doneChildren = childList.filter(function (c) { return c.status === 'done'; }).length;
      var isExpanded = Boolean(expandedParents[t.id]);
      var parentTitle = t.parentTitle || ((t.parentId && taskById[t.parentId]) ? taskById[t.parentId].title : '');
      var qInfo = QUADRANT_MAP[t.quadrant] || QUADRANTS[3];
      var progEntries = Array.isArray(progressMap[t.id]) ? progressMap[t.id] : [];
      var latestProg = progEntries[0] || null;
      var attCount = Array.isArray(attachmentsMap[t.id]) ? attachmentsMap[t.id].length : 0;

      return h('div', {
        key: t.id,
        onClick: function () {
          if (isSelected) {
            setSelectedId('');
            return;
          }
          if (t.__assigned && api && api.localTaskAdoptAssigned) {
            api.localTaskAdoptAssigned(t).then(function (res) {
              if (res && res.data && res.data.id) {
                loadTasks(true);
                setSelectedId(res.data.id);
              } else {
                setSelectedId(t.id);
              }
            }).catch(function () {
              setSelectedId(t.id);
            });
            return;
          }
          setSelectedId(t.id);
        },
        className: 'group flex items-center justify-between gap-4 cursor-pointer transition ' + (
          isSub ? 'min-h-[50px] pl-11 pr-5 py-2.5 ' : 'min-h-[60px] px-5 py-3.5 '
        ) + (
          isSelected ? 'bg-[#EEF3FE]/80' : (isSub ? 'bg-[#FAFBFD]/75 hover:bg-[#F3F7FF]' : (isAssigned ? 'hover:bg-[#FFFBEB]/60' : 'hover:bg-[#F8FAFF]'))
        )
      },
        h('div', { className: 'flex items-center gap-3 min-w-0 flex-1' },
          isSub && h('span', { className: 'text-[12px] text-[#94A3B8] shrink-0 -ml-1' }, '↳'),
          h('button', {
            type: 'button',
            onClick: function (e) {
              e.stopPropagation();
              if (isAssigned && api && api.localTaskAdoptAssigned) {
                api.localTaskAdoptAssigned(t).then(function (res) {
                  if (res && res.data && res.data.id) {
                    handleToggleDone(res.data, true);
                  }
                }).catch(function () {});
                return;
              }
              handleToggleDone(t, !isDone);
            },
            title: isDone ? tr('Reopen','重新打开') : tr('Mark Done','标记完成'),
            className: 'flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border transition cursor-pointer ' + (
              isDone
                ? 'border-[#0022AB] bg-[#0022AB] text-white text-[10px]'
                : 'border-[#CBD5E1] bg-white hover:border-[#0022AB]'
            )
          }, isDone ? '✓' : ''),
          h('span', {
            style: { background: qInfo.dot },
            className: 'h-1.5 w-1.5 rounded-full shrink-0 opacity-75',
            title: qInfo.label
          }),
          h('div', { className: 'min-w-0 flex-1' },
            parentTitle && h('div', { className: 'truncate text-[10.5px] font-medium text-[#94A3B8]' }, '↳ ' + parentTitle),
            h('div', {
              className: 'truncate ' + (isSub ? 'text-[13px] ' : 'text-[14px] ') + 'font-medium ' + (isDone ? 'line-through text-[#94A3B8]' : 'text-[#0F172A] group-hover:text-[#0022AB]')
            }, t.title),
            latestProg && h('div', { className: 'mt-0.5 truncate text-[12px] text-[#64748B]' },
              h('span', { className: 'mr-1.5 text-[11px] font-medium text-[#0022AB]' },
                'Log ' + (latestProg.createdAt ? String(latestProg.createdAt).slice(5, 10) : '')
              ),
              latestProg.text
            )
          )
        ),
        h('div', { className: 'flex items-center gap-2 shrink-0 text-[11.5px]' },
          childList.length > 0 && h('button', {
            type: 'button',
            title: isExpanded ? 'Collapse sub-tasks' : 'Expand sub-tasks',
            onClick: function (e) {
              e.stopPropagation();
              setExpandedParents(function (prev) {
                var next = Object.assign({}, prev);
                next[t.id] = !prev[t.id];
                return next;
              });
            },
            className: 'inline-flex items-center gap-1 rounded-full border border-[#C7D7FE] bg-[#EEF3FE] px-2 py-0.5 text-[10.5px] font-semibold text-[#0022AB] hover:bg-[#E0E9FE] transition cursor-pointer'
          }, doneChildren + '/' + childList.length + ' ' + (isExpanded ? '▾' : '▸')),
          (isAssigned || t.sourceAssignedId) && h('span', {
            className: 'rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-2 py-0.5 text-[10.5px] font-semibold text-[#B45309]'
          }, tr('Assigned','指派') + ((t.leaderName || (t.originalAssigned && t.originalAssigned.leaderName)) ? (' · ' + (t.leaderName || t.originalAssigned.leaderName)) : '')),
          // A sub-task already mirrored as a pz checklist step is synced via its
          // parent; do not show the standalone "push to PlanZeal" arrow for it.
          !(t.parentId && t.pzStepId) && h(window.KorinWork.Push,{task:t,compact:true,refresh:afterSync}),
          badges.map(function (b) {
            return h('span', {
              key: b,
              title: b,
              className: 'max-w-[160px] truncate rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-2 py-0.5 text-[10.5px] font-semibold text-[#B45309]'
            }, b);
          }),
          attCount > 0 && h('span', {
            title: attCount + ' deliverable(s)',
            className: 'rounded-full border border-[#C7D7FE] bg-[#EEF3FE] px-2 py-0.5 text-[10.5px] font-semibold text-[#0022AB]'
          }, '📎 ' + attCount),
          t.okrName && h('span', { className: 'hidden sm:inline-block max-w-[140px] truncate rounded-full bg-[#EEF3FE] px-2 py-0.5 text-[10.5px] font-medium text-[#0022AB]' }, t.okrName),
          Array.isArray(t.stakeholders) && t.stakeholders.length > 0 && h('span', { className: 'hidden md:inline-block text-[#64748B]' }, t.stakeholders.join(', ')),
          dl && h('span', {
            className: 'rounded-full px-2 py-0.5 text-[10.5px] font-semibold ' + (
              dl.overdue && !isDone
                ? 'bg-[#FFF1F2] text-[#BE123C]'
                : dl.today && !isDone
                  ? 'bg-[#EEF3FE] text-[#0022AB]'
                  : 'bg-[#F8FAFC] text-[#64748B]'
            )
          }, dl.text)
        )
      );
    };

    var renderTaskWithChildren = function (t) {
      var children = (!t.__assigned && expandedParents[t.id] && childrenByParent[t.id]) ? childrenByParent[t.id] : [];
      if (!children.length) return renderTaskRow(t);
      return h(React.Fragment, { key: t.id },
        renderTaskRow(t),
        sortTasksByDeadline(children).map(function (c) {
          return renderTaskRow(c, { isSub: true });
        })
      );
    };

    var groupedList = useMemo(function () {
      if (tab === 'assigned') {
        return assigned.length ? [{ key: 'assigned', label: tr('Assigned','指派给我'), dot: '#D97706', items: sortTasksByDeadline(assigned) }] : [];
      }
      var activeAssigned = assigned.filter(function (t) { return t.status !== 'done'; });
      var visibleIds = {};
      visibleTasks.forEach(function (t) { if (t && t.id) visibleIds[t.id] = true; });
      activeAssigned.forEach(function (t) { if (t && t.id) visibleIds[t.id] = true; });
      var topVisible = visibleTasks.filter(function (t) {
        return !(t.parentId && visibleIds[t.parentId]);
      });
      if (tab === 'done') {
        var doneSorted = topVisible.slice().sort(function (a, b) {
          return String(b.completedAt || b.updatedAt || '').localeCompare(String(a.completedAt || a.updatedAt || ''));
        });
        return doneSorted.length ? [{ key: 'done', label: tr('Completed','已完成'), dot: '#059669', items: doneSorted }] : [];
      }
      if (tab !== 'active') {
        return topVisible.length ? [{ key: tab, label: tr('Waiting / Blocked','等待他人 / 卡点'), dot: '#D97706', items: sortTasksByDeadline(topVisible) }] : [];
      }
      var groups = QUADRANTS.map(function (q) {
        return {
          key: q.key,
          label: q.label,
          dot: q.dot,
          items: sortTasksByDeadline(topVisible.filter(function (t) { return !t.sourceAssignedId && (t.quadrant || 'not_urgent_not_important') === q.key; }))
        };
      }).filter(function (g) { return g.items.length > 0; });
      if (activeAssigned.length > 0) {
        groups.push({
          key: 'assigned_readonly',
          label: tr('Assigned','指派给我'),
          dot: '#D97706',
          items: sortTasksByDeadline(activeAssigned)
        });
      }
      return groups;
    }, [tab, visibleTasks, assigned]);

    // Dedicated Full-Page Task Detail (aligned with Spec Detail)
    var previewModal = previewAtt && (function () {
      var viewUrl = api && api.getTaskAttachmentUrl ? api.getTaskAttachmentUrl(previewAtt.id, false) : '';
      var dlUrl = api && api.getTaskAttachmentUrl ? api.getTaskAttachmentUrl(previewAtt.id, true) : '';
      var isImg = /\.(png|jpe?g|gif|webp|svg)$/i.test(previewAtt.name || '') || /^image\//i.test(previewAtt.mime || '');
      var overlay = h('div', {
        style: { position: 'fixed', inset: 0, zIndex: 230 },
        className: 'flex items-center justify-center bg-black/65 p-5 backdrop-blur-[2px]',
        onClick: function () { setPreviewAtt(null); }
      },
        h('div', {
          className: 'flex h-[90vh] w-[92vw] max-w-[1440px] flex-col overflow-hidden rounded-[18px] border border-[#CBD5E1] bg-white shadow-2xl',
          onClick: function (e) { e.stopPropagation(); }
        },
          h('div', { className: 'flex items-center justify-between border-b border-[#EEF2F8] bg-[#FAFBFD] px-5 py-3' },
            h('div', { className: 'flex items-center gap-2 min-w-0' },
              h('span', { className: 'truncate text-[14px] font-bold text-[#0F172A]' }, previewAtt.name),
              h('span', { className: 'shrink-0 text-[11.5px] text-[#94A3B8] tabular-nums' }, formatFileSize(previewAtt.size))
            ),
            h('div', { className: 'flex items-center gap-2 shrink-0' },
              viewUrl && h('a', {
                href: viewUrl,
                target: '_blank',
                rel: 'noreferrer',
                className: 'rounded-full border border-[#DCE4F2] bg-white px-3 py-1 text-[11.5px] font-medium text-[#475569] hover:border-[#0022AB]/40 hover:text-[#0022AB]'
              }, 'Open in New Tab'),
              dlUrl && h('a', {
                href: dlUrl,
                download: previewAtt.name,
                className: 'rounded-full border border-[#C7D7FE] bg-[#EEF3FE] px-3 py-1 text-[11.5px] font-semibold text-[#0022AB] hover:bg-[#0022AB] hover:text-white transition'
              }, 'Download'),
              h('button', {
                type: 'button',
                onClick: function () { setPreviewAtt(null); },
                className: 'flex h-7 w-7 items-center justify-center rounded-full text-[15px] text-[#64748B] hover:bg-[#E2E8F0] hover:text-[#0F172A]'
              }, '×')
            )
          ),
          isImg
            ? h('div', { className: 'flex flex-1 items-center justify-center overflow-auto bg-[#0F172A]/90 p-6' },
                h('img', { src: viewUrl, alt: previewAtt.name, className: 'max-h-full max-w-full rounded-[8px] object-contain shadow-xl' })
              )
            : h('iframe', {
                src: viewUrl,
                title: previewAtt.name,
                className: 'h-full w-full flex-1 border-0 bg-white'
              })
        )
      );
      return (window.ReactDOM && window.ReactDOM.createPortal && document.body)
        ? window.ReactDOM.createPortal(overlay, document.body)
        : overlay;
    })();

    var toastPortal = toast && (window.ReactDOM && window.ReactDOM.createPortal && document.body)
      ? window.ReactDOM.createPortal(
          h('div', { className: 'fixed top-5 left-1/2 -translate-x-1/2 z-[1400] rounded-full bg-[#0F172A] px-4 py-2 text-[12.5px] font-medium text-white shadow-lg' }, toast),
          document.body
        )
      : null;

    if (selectedTask) {
      return h(React.Fragment, null,
        toastPortal,
        selectedTask.__assigned
          ? h('div', { className: 'mx-auto mt-5 w-full max-w-[960px] px-5 pb-16' },
              h(AssignedTaskInspector, {
                task: selectedTask,
                progressEntries: progressMap[selectedTask.id] || [],
                onAddProgress: handleAddProgress,
                onRemoveProgress: handleRemoveProgress,
                attachments: attachmentsMap[selectedTask.id] || [],
                onUploadAttachment: handleUploadAttachment,
                onRemoveAttachment: handleRemoveAttachment,
                onPreviewAttachment: setPreviewAtt,
                onClose: function () { setSelectedId(''); }
              })
            )
          : h(TaskInspector, {
              task: selectedTask,
              allTasks: tasks,
              progressMap: progressMap,
              refresh: afterSync,
              pzMeta: pzMeta,
              onSelectTask: function (id) { setSelectedId(id); },
              onAddSubTask: handleAddSubTask,
              items: allItems,
              versionRecords: versionRecords,
              metaDict: props.metaDict || {},
              taskLinks: linksMap[selectedTask.id] || {},
              onSetTaskLinks: function (taskId, linkPatch) {
                setLinksMap(function (prev) {
                  var next = Object.assign({}, prev);
                  next[taskId] = linkPatch;
                  return next;
                });
                if (api && api.taskLinksSet) {
                  api.taskLinksSet(Object.assign({ taskId: taskId }, linkPatch)).then(function (res) {
                    if (res && res.linksMap) setLinksMap(res.linksMap);
                    showToast('Links saved');
                  }).catch(function () {});
                }
              },
              onOpenItem: onOpenItem,
              onOpenVersion: onOpenVersion,
              progressEntries: progressMap[selectedTask.id] || [],
              onAddProgress: handleAddProgress,
              onRemoveProgress: handleRemoveProgress,
              attachments: attachmentsMap[selectedTask.id] || [],
              onUploadAttachment: handleUploadAttachment,
              onRemoveAttachment: handleRemoveAttachment,
              onPreviewAttachment: setPreviewAtt,
              onClose: function () { setSelectedId(''); },
              onToggleDone: handleToggleDone,
              onMoveQuadrant: handleMoveQuadrant,
              onEdit: handleEdit,
              onSetBlock: handleSetBlock,
              onSetMeeting: handleSetMeeting,
              onSetMaterials: handleSetMaterials,
              onStepAction: handleStepAction,
              onRemove: handleRemove
            }),
        previewModal
      );
    }

    var filterTabs = h('div', { className: 'inline-flex items-center rounded-full bg-[#F1F5FB] p-0.5' },
      [
        { key: 'active', label: tr('Active', '进行中'), count: activeTasks.filter(function (t) { return !t.sourceAssignedId; }).length + assigned.filter(function (t) { return t.status !== 'done'; }).length },
        { key: 'assigned', label: tr('Assigned', '指派给我'), count: assigned.length },
        { key: 'waiting', label: tr('Waiting', '等待他人'), count: waitingTasks.length },
        { key: 'done', label: tr('Done', '已完成'), count: doneTasks.length }
      ].map(function (item) {
        var active = tab === item.key;
        return h('button', {
          key: item.key,
          type: 'button',
          onClick: function () { setTab(item.key); },
          className: 'inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12.5px] tracking-[-0.01em] transition-all ' + (
            active
              ? 'bg-white font-semibold text-[#0022AB] shadow-[0_1px_4px_rgba(15,23,42,0.08)]'
              : 'font-medium text-[#64748B] hover:text-[#0F172A]'
          )
        },
          h('span', null, item.label),
          item.count > 0 && h('span', { className: 'text-[11px] opacity-70' }, item.count)
        );
      })
    );

    return h(React.Fragment, null,
      window.KorinWork && window.KorinWork.Tabs && h(window.KorinWork.Tabs, {
        tab: 'wenyuan',
        go: props.go,
        right: filterTabs
      }),
      h('div', { className: 'mx-auto w-full max-w-[1440px] px-5 pb-24 space-y-5' },

      // Toast
      toastPortal,

      // Quick Add Natural Language Bar
      h('form', {
        onSubmit: handleQuickAdd,
        className: 'flex items-center gap-2.5 rounded-[16px] border border-[#DCE4F2] bg-white px-4 py-2.5 shadow-[0_4px_18px_rgba(15,23,42,0.03)] focus-within:border-[#0022AB]'
      },
        h('span', { className: 'text-[15px] text-[#0022AB] font-bold' }, '+'),
        h('input', {
          type: 'text',
          value: quickText,
          disabled: adding,
          onChange: function (e) { setQuickText(e.target.value); },
          placeholder:tr('Quick add a task and press Enter','快速添加任务，回车保存'),
          style: { border: 'none', boxShadow: 'none', outline: 'none', background: 'transparent' },
          className: 'lk-clean-textarea flex-1 bg-transparent text-[13.5px] text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:ring-0'
        }),
        h(window.KorinWork.GoalPicker,{compact:true,meta:pzMeta,task:quickGoal,change:setQuickGoal}),
        h('button', {
          type: 'submit',
          disabled: adding || !quickText.trim(),
          className: 'h-[32px] rounded-full bg-[#0022AB] px-4 text-[12px] font-semibold text-white transition hover:bg-[#00187A] disabled:opacity-40 cursor-pointer'
        }, adding ? '…' : tr('Add','添加'))
      ),

      // Main Content + Optional Right Inspector
      loading
        ? h('div', { className: 'flex h-[320px] items-center justify-center rounded-[20px] border border-[#E2E8F0] bg-white text-[13px] text-[#64748B]' }, 'Syncing planZeal tasks...')
        : error
          ? h('div', { className: 'flex h-[280px] flex-col items-center justify-center gap-3 rounded-[20px] border border-[#FECACA] bg-white px-6 text-center' },
              h('div', { className: 'text-[14px] font-medium text-[#B91C1C]' }, error),
              h('button', {
                type: 'button',
                onClick: function () { loadTasks(false); },
                className: 'rounded-full border border-[#E2E8F0] bg-white px-4 py-1.5 text-[12px] font-medium text-[#334155] hover:bg-[#F8FAFC]'
              }, 'Retry')
            )
          : h('div', { className: 'space-y-4' },
              h('div', { className: 'space-y-4 min-w-0' },
                groupedList.length === 0
                    ? h('div', { className: 'flex h-[280px] flex-col items-center justify-center rounded-[20px] border border-dashed border-[#CBD5E1] bg-white text-center px-6' },
                        h('div', { className: 'text-[14.5px] font-semibold text-[#0F172A]' },
                          tab === 'waiting' ? tr('No blocked or waiting tasks','暂无等待或受阻的任务') : (tab === 'done' ? tr('No completed tasks yet','暂无已完成任务') : tr('No active tasks','暂无进行中任务'))
                        ),
                        h('p', { className: 'mt-1.5 text-[12.5px] text-[#94A3B8]' }, tr('Type a task above and press Enter to add','在上方输入任务，按回车添加'))
                      )
                    : groupedList.map(function (group) {
                        return h('section', {
                          key: group.key,
                          className: 'rounded-[18px] border border-[#E2E8F0] bg-white overflow-hidden shadow-[0_4px_16px_rgba(15,23,42,0.025)]'
                        },
                          h('div', { className: 'flex items-center justify-between border-b border-[#F1F5F9] bg-[#FAFBFD] px-4 py-2.5' },
                            h('div', { className: 'flex items-center gap-2' },
                              h('span', { style: { background: group.dot }, className: 'h-2 w-2 rounded-full' }),
                              h('span', { className: 'text-[12.5px] font-semibold text-[#334155]' }, group.label)
                            ),
                            h('span', { className: 'text-[11.5px] font-semibold text-[#94A3B8]' }, group.items.length)
                          ),
                          h('div', { className: 'divide-y divide-[#F1F5F9]' }, group.items.map(renderTaskWithChildren))
                        );
                      })
              )
            ),

      previewModal
    )
    );
  }

  function TaskDetailModal(props) {
    var open = Boolean(props && props.open);
    var propTaskId = (props && props.taskId) || (props && props.task && props.task.id) || '';
    var initialTask = (props && props.task) || null;
    var items = Array.isArray(props && props.items) ? props.items : [];
    var versionRecords = Array.isArray(props && props.versionRecords) ? props.versionRecords : [];
    var onClose = (props && props.onClose) || function () {};
    var onOpenItem = (props && props.onOpenItem) || function () {};
    var onOpenVersion = (props && props.onOpenVersion) || function () {};
    var onOpenDetails = (props && props.onOpenDetails) || null;
    var api = window.CoreStudioDesktopApi || window.dshApi;

    var _activeId = useState(propTaskId);
    var activeId = _activeId[0], setActiveId = _activeId[1];
    var _tasks = useState([]);
    var tasks = _tasks[0], setTasks = _tasks[1];
    var _loaded = useState(false);
    var loaded = _loaded[0], setLoaded = _loaded[1];
    var _progressMap = useState({});
    var progressMap = _progressMap[0], setProgressMap = _progressMap[1];
    var _linksMap = useState({});
    var linksMap = _linksMap[0], setLinksMap = _linksMap[1];
    var _attachmentsMap = useState({});
    var attachmentsMap = _attachmentsMap[0], setAttachmentsMap = _attachmentsMap[1];
    var _pzMeta = useState({ okrs: [], milestones: [], teamMilestones: [] });
    var pzMeta = _pzMeta[0], setPzMeta = _pzMeta[1];

    useEffect(function () {
      if (open && propTaskId) setActiveId(propTaskId);
    }, [open, propTaskId]);

    useEffect(function () {
      if (!open) return;
      if (!api) {
        setLoaded(true);
        return;
      }
      setLoaded(false);
      var pLocal = api.localTaskList ? api.localTaskList() : Promise.resolve({ data: [] });
      var pPz = api.pzListTasks ? api.pzListTasks('all').catch(function () { return { data: [] }; }) : Promise.resolve({ data: [] });
      var pAssigned = api.pzListAssigned ? api.pzListAssigned().catch(function () { return { data: [] }; }) : Promise.resolve({ data: [] });
      var pProg = api.taskProgressList ? api.taskProgressList().catch(function () { return { progressMap: {} }; }) : Promise.resolve({ progressMap: {} });
      var pLinks = api.taskLinksList ? api.taskLinksList().catch(function () { return { linksMap: {} }; }) : Promise.resolve({ linksMap: {} });
      var pAtt = api.taskAttachmentsList ? api.taskAttachmentsList().catch(function () { return { attachmentsMap: {} }; }) : Promise.resolve({ attachmentsMap: {} });
      var pMeta = api.pzMeta ? api.pzMeta().catch(function () { return { okrs: [], milestones: [], teamMilestones: [] }; }) : Promise.resolve({ okrs: [], milestones: [], teamMilestones: [] });
      Promise.all([pLocal, pPz, pAssigned, pProg, pLinks, pAtt, pMeta]).then(function (res) {
        var localList = (res[0] && Array.isArray(res[0].data)) ? res[0].data : [];
        var pzList = (res[1] && Array.isArray(res[1].data)) ? res[1].data : [];
        var rawAssigned = (res[2] && Array.isArray(res[2].data)) ? res[2].data : [];

        var assignedLeaderById = {};
        rawAssigned.forEach(function (a) {
          if (a && a.id) assignedLeaderById[String(a.id)] = a.leaderName || a.assignerName || '';
        });

        var adoptedIds = {};
        var enrichedLocal = localList.map(function (t) {
          if (t && t.sourceAssignedId) {
            adoptedIds[String(t.sourceAssignedId)] = true;
            var ldr = t.leaderName || (t.originalAssigned && t.originalAssigned.leaderName) || assignedLeaderById[String(t.sourceAssignedId)] || '';
            return Object.assign({}, t, { __source: 'local', __assigned: true, leaderName: ldr });
          }
          return Object.assign({}, t, { __source: 'local' });
        });

        var assignedOnly = rawAssigned
          .filter(function (t) { return t && t.id && !adoptedIds[String(t.id)]; })
          .map(function (t) { return Object.assign({}, t, { __assigned: true, __source: 'assigned' }); });

        var merged = [];
        var seen = {};
        enrichedLocal.concat(pzList, assignedOnly).forEach(function (t) {
          if (!t || !t.id || seen[t.id]) return;
          seen[t.id] = true;
          merged.push(t);
        });
        setTasks(merged);
        setProgressMap((res[3] && res[3].progressMap) || {});
        setLinksMap((res[4] && res[4].linksMap) || {});
        setAttachmentsMap((res[5] && res[5].attachmentsMap) || {});
        if (res[6]) setPzMeta(res[6]);
        setLoaded(true);
      }).catch(function () {
        setLoaded(true);
      });
    }, [open]);

    useEffect(function () {
      if (!open) return;
      var onKey = function (e) { if (e.key === 'Escape') onClose(); };
      window.addEventListener('keydown', onKey);
      return function () { window.removeEventListener('keydown', onKey); };
    }, [open]);

    if (!open) return null;

    var task = tasks.find(function (t) { return String(t.id) === String(activeId); })
      || (initialTask && String(initialTask.id) === String(activeId) ? initialTask : null);

    var renderBody = function () {
      if (!task) {
        return h('div', { className: 'py-16 text-center text-[13px] text-[#64748B]' },
          loaded
            ? tr('Task not found or has been removed.', '未找到该任务或已被删除')
            : tr('Loading task details...', '正在加载任务详情...')
        );
      }
      var isDone = task.status === 'done';
      var leader = String(task.leaderName || task.assignerName || (task.originalAssigned && task.originalAssigned.leaderName) || '').trim();
      var qInfo = QUADRANT_MAP[task.quadrant] || QUADRANTS[3];
      var dl = formatDeadline(task.deadline);
      var updatedLabel = formatSmartDateTime(task.updatedAt || task.createdAt || '');
      var stakeList = Array.isArray(task.stakeholders) ? task.stakeholders.filter(Boolean) : [];
      var blockNote = Array.isArray(task.blockedReasons) ? task.blockedReasons.map(function (r) {
        var raw = String(r || '').trim();
        var s = raw.toLowerCase();
        if (s === 'confirm') return tr('Awaiting Confirm', '待确认');
        if (s === 'approval') return tr('Awaiting Approval', '待审批');
        return raw;
      }).filter(Boolean).join(tr('; ', '；')) : '';
      var isBlocker = task.blockerType === 'blocker';
      var childTasks = tasks.filter(function (t) { return t.parentId === task.id; });
      var doneChildCount = childTasks.filter(function (c) { return c.status === 'done'; }).length;
      var legacySteps = Array.isArray(task.steps) ? task.steps : [];
      var doneStepCount = legacySteps.filter(function (s) { return s.done || s.completed; }).length;
      var parentTask = task.parentId ? tasks.find(function (t) { return t.id === task.parentId; }) : null;
      var entries = progressMap[task.id] || [];
      var attachments = attachmentsMap[task.id] || [];
      var links = linksMap[task.id] || {};
      var linkedDemandIds = Array.isArray(links.linkedDemandIds) ? links.linkedDemandIds : (Array.isArray(task.linkedDemandIds) ? task.linkedDemandIds : []);
      var linkedMilestones = Array.isArray(links.linkedMilestones) ? links.linkedMilestones.filter(Boolean) : [];
      var linkedSpecs = linkedDemandIds.map(function (did) {
        return items.find(function (it) { return it && String(it.id) === String(did); });
      }).filter(Boolean);
      var linkedVersions = Array.isArray(links.linkedVersions) ? links.linkedVersions.filter(function (v) { return v && (v.id || v.versionNo); }) : [];

      var goalLabel = '';
      if (window.KorinModel && typeof window.KorinModel.goalFor === 'function') {
        var linkedOkr = window.KorinModel.goalFor(task, pzMeta);
        var linkedMs = (pzMeta.milestones || []).find(function (m) { return window.KorinModel.linked(m, task.milestoneId); });
        if (linkedMs) goalLabel = 'Q' + linkedMs.quarter + ' · ' + linkedMs.title;
        else if (linkedOkr) goalLabel = linkedOkr.name;
      }
      if (!goalLabel && task.okrName) goalLabel = task.okrName;

      var subPct = childTasks.length ? Math.round((doneChildCount / childTasks.length) * 100) : 0;

      return h('div', { className: 'space-y-5' },
        // 1. Header
        h('div', { className: 'space-y-1.5' },
          parentTask && h('div', { className: 'flex items-center gap-1.5 text-[12px] text-[#64748B]' },
            h('span', null, tr('Sub-task of:', '所属父任务：')),
            h('button', {
              type: 'button',
              onClick: function () { setActiveId(parentTask.id); },
              className: 'max-w-[360px] truncate font-semibold text-[#0022AB] hover:underline cursor-pointer'
            }, parentTask.title || 'Untitled')
          ),
          h('div', { className: 'flex flex-wrap items-center justify-between gap-3' },
            h('h2', {
              className: 'min-w-0 flex-1 text-[22px] font-bold leading-snug tracking-[-0.02em] ' + (isDone ? 'line-through text-[#94A3B8]' : 'text-[#0F172A]')
            }, task.title || tr('Untitled Task', '未命名任务')),
            h('div', { className: 'flex shrink-0 items-center gap-2.5' },
              updatedLabel && h('span', { className: 'text-[12px] text-[#94A3B8] tabular-nums whitespace-nowrap' }, tr('Updated ', '更新于 ') + updatedLabel),
              isDone && h('span', { className: 'rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-3 py-1 text-[11.5px] font-semibold text-[#059669]' }, tr('✓ Completed', '✓ 已完成'))
            )
          )
        ),

        // 2. Main 2-Column Read-Only Workspace (matching full Task Detail page)
        h('div', { className: 'grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_320px] gap-4 items-start' },
          // LEFT COLUMN
          h('div', { className: 'space-y-4 min-w-0' },
            // Assigner Note (when present)
            task.assignerComment && h('section', { className: 'rounded-[18px] border border-[#FDE68A] bg-[#FFFBEB]/70 p-5 space-y-2' },
              h('div', { className: 'flex items-center gap-2' },
                h('span', { className: 'h-4 w-1 rounded-full bg-[#D97706]' }),
                h('h3', { className: 'text-[14px] font-bold text-[#92400E]' }, tr('Assigner Note', '指派说明'))
              ),
              h('div', { className: 'whitespace-pre-wrap break-words text-[13px] leading-relaxed text-[#78350F]' }, task.assignerComment)
            ),

            // Context & Notes Card
            h('section', { className: 'rounded-[18px] border border-[#E2E8F0] bg-white p-5 shadow-[0_4px_18px_rgba(15,23,42,0.03)] space-y-3' },
              h('div', { className: 'flex items-center gap-2' },
                h('span', { className: 'h-4 w-1 rounded-full bg-[#0022AB]' }),
                h('h3', { className: 'text-[14px] font-bold text-[#0F172A]' }, tr('Context & Notes', '任务说明'))
              ),
              (task.description && String(task.description).trim())
                ? h('div', { className: 'rounded-[12px] bg-[#FAFBFD] px-3.5 py-3 text-[13px] leading-relaxed text-[#334155] whitespace-pre-wrap break-words' }, task.description)
                : h('div', { className: 'text-[12.5px] text-[#94A3B8]' }, tr('No notes yet.', '暂无说明'))
            ),

            // Sub-tasks Card
            h('section', { className: 'rounded-[18px] border border-[#E2E8F0] bg-white p-5 shadow-[0_4px_18px_rgba(15,23,42,0.03)] space-y-3' },
              h('div', { className: 'flex items-center justify-between gap-2' },
                h('div', { className: 'flex items-center gap-2' },
                  h('span', { className: 'h-4 w-1 rounded-full bg-[#0022AB]' }),
                  h('h3', { className: 'text-[14px] font-bold text-[#0F172A]' },
                    tr('Sub-tasks', '子任务') + (childTasks.length ? (' (' + doneChildCount + '/' + childTasks.length + ')') : '')
                  )
                ),
                childTasks.length > 0 && h('div', { className: 'flex items-center gap-2' },
                  h('div', { className: 'h-1.5 w-16 overflow-hidden rounded-full bg-[#EEF2F8]' },
                    h('div', { style: { width: subPct + '%' }, className: 'h-full rounded-full bg-[#0022AB]' })
                  ),
                  h('span', { className: 'text-[11px] font-semibold text-[#64748B] tabular-nums' }, subPct + '%')
                )
              ),
              childTasks.length > 0 && h('div', { className: 'space-y-1.5' },
                childTasks.map(function (ct) {
                  var ctDone = ct.status === 'done';
                  var ctDl = formatDeadline(ct.deadline);
                  return h('button', {
                    key: ct.id,
                    type: 'button',
                    onClick: function () { setActiveId(ct.id); },
                    className: 'flex w-full items-center justify-between gap-3 rounded-[12px] border border-[#EEF2F8] bg-[#FAFBFD] px-3.5 py-2.5 text-left hover:border-[#C7D7FE] hover:bg-[#F5F8FF]/60 transition cursor-pointer'
                  },
                    h('div', { className: 'flex items-center gap-2.5 min-w-0 flex-1' },
                      h('span', { className: 'inline-flex h-4 w-4 shrink-0 items-center justify-center rounded border text-[10px] ' + (ctDone ? 'border-[#0022AB] bg-[#0022AB] text-white' : 'border-[#CBD5E1] bg-white') }, ctDone ? '✓' : ''),
                      h('span', { className: 'truncate text-[13px] font-medium ' + (ctDone ? 'line-through text-[#94A3B8]' : 'text-[#0F172A]') }, ct.title)
                    ),
                    ctDl && h('span', { className: 'shrink-0 text-[11px] text-[#94A3B8] tabular-nums' }, ctDl.text)
                  );
                })
              ),
              childTasks.length === 0 && h('div', { className: 'text-[12.5px] text-[#94A3B8]' }, tr('No sub-tasks.', '暂无子任务'))
            ),

            // Progress Updates Card
            h('section', { className: 'rounded-[18px] border border-[#E2E8F0] bg-white p-5 shadow-[0_4px_18px_rgba(15,23,42,0.03)] space-y-3' },
              h('div', { className: 'flex items-center gap-2' },
                h('span', { className: 'h-4 w-1 rounded-full bg-[#D97706]' }),
                h('h3', { className: 'text-[14px] font-bold text-[#0F172A]' }, tr('Progress Updates', '进展记录')),
                entries.length > 0 && h('span', { className: 'rounded-full bg-[#F1F5F9] px-2 py-0.5 text-[11px] font-semibold text-[#64748B]' }, entries.length)
              ),
              entries.length === 0
                ? h('div', { className: 'text-[12.5px] text-[#94A3B8]' }, tr('No progress updates yet.', '暂无进展记录'))
                : h('div', { className: 'space-y-2' },
                    entries.map(function (entry, idx) {
                      return h('div', {
                        key: entry.id || idx,
                        className: 'rounded-[12px] border px-3.5 py-2.5 ' + (idx === 0 ? 'border-[#C7D7FE] bg-[#EEF3FE]/55' : 'border-[#EEF2F8] bg-[#FAFBFD]')
                      },
                        h('div', { className: 'whitespace-pre-wrap break-words text-[13px] leading-relaxed text-[#1E293B]' }, entry.text),
                        h('div', { className: 'mt-1 text-[11px] text-[#94A3B8] tabular-nums' }, formatDateTime(entry.createdAt))
                      );
                    })
                  )
            )
          ),

          // RIGHT COLUMN: Metadata Sidebar (read-only)
          h('aside', { className: 'space-y-4' },
            // Task Details Card
            h('section', { className: 'rounded-[18px] border border-[#E2E8F0] bg-white p-5 shadow-[0_4px_18px_rgba(15,23,42,0.03)] space-y-3.5' },
              h('div', { className: 'flex items-center gap-2' },
                h('span', { className: 'h-4 w-1 rounded-full bg-[#0022AB]' }),
                h('h3', { className: 'text-[14px] font-bold text-[#0F172A]' }, tr('Task Details', '任务属性'))
              ),
              h('div', { className: 'space-y-3 text-[12.5px]' },
                h('div', { className: 'flex items-center justify-between gap-2' },
                  h('span', { className: 'text-[#94A3B8] shrink-0' }, tr('Priority', '优先级')),
                  h('span', {
                    className: 'rounded-full border px-2.5 py-0.5 text-[11.5px] font-semibold',
                    style: { backgroundColor: qInfo.bg, color: qInfo.color, borderColor: qInfo.border }
                  }, '· ' + tr(qInfo.short === 'q1' ? 'Urgent' : qInfo.short === 'q2' ? 'Important' : qInfo.short === 'q3' ? 'Quick' : 'Later',
                    qInfo.short === 'q1' ? '紧急重要' : qInfo.short === 'q2' ? '重要' : qInfo.short === 'q3' ? '紧急' : '一般'))
                ),
                h('div', { className: 'flex items-center justify-between gap-2' },
                  h('span', { className: 'text-[#94A3B8] shrink-0' }, tr('Due Date', '截止日期')),
                  dl
                    ? h('span', { className: 'rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold tabular-nums ' + (dl.overdue && !isDone ? 'bg-[#FFF1F2] text-[#BE123C]' : 'text-[#0F172A]') }, dl.text)
                    : h('span', { className: 'text-[#94A3B8]' }, tr('Not set', '未设置'))
                ),
                h('div', { className: 'flex items-center justify-between gap-2' },
                  h('span', { className: 'text-[#94A3B8] shrink-0' }, tr('People', '关联方')),
                  h('span', { className: stakeList.length > 0 ? 'font-medium text-[#0F172A] text-right' : 'text-[#94A3B8]' },
                    stakeList.length > 0 ? stakeList.join(', ') : tr('Not set', '未设置'))
                ),
                leader && h('div', { className: 'flex items-center justify-between gap-2' },
                  h('span', { className: 'text-[#94A3B8] shrink-0' }, tr('Assigned By', '指派人')),
                  h('span', { className: 'rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-2.5 py-0.5 text-[11px] font-semibold text-[#B45309]' }, leader)
                ),
                h('div', { className: 'flex items-center justify-between gap-2' },
                  h('span', { className: 'text-[#94A3B8] shrink-0' }, tr('Goal', '关联目标')),
                  h('span', { className: goalLabel ? 'max-w-[190px] truncate font-medium text-[#0F172A] text-right' : 'text-[#94A3B8]', title: goalLabel },
                    goalLabel || tr('Unlinked', '暂不关联'))
                ),
                blockNote && h('div', { className: 'pt-2 border-t border-[#F1F5F9] space-y-1.5' },
                  h('span', {
                    className: 'inline-block rounded-full border px-2 py-0.5 text-[10.5px] font-semibold ' + (isBlocker ? 'border-[#FED7AA] bg-[#FFF7ED] text-[#C2410C]' : 'border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]')
                  }, isBlocker ? tr('Blocker', '卡点') : tr('Waiting On', '等待他人')),
                  h('div', { className: 'text-[12px] leading-relaxed text-[#334155]' }, blockNote)
                )
              )
            ),

            // Related Links Card
            h('section', { className: 'rounded-[18px] border border-[#E2E8F0] bg-white p-5 shadow-[0_4px_18px_rgba(15,23,42,0.03)] space-y-3' },
              h('div', { className: 'flex items-center gap-2' },
                h('span', { className: 'h-4 w-1 rounded-full bg-[#0022AB]' }),
                h('h3', { className: 'text-[14px] font-bold text-[#0F172A]' }, tr('Related Links', '关联其他信息'))
              ),
              (linkedMilestones.length === 0 && linkedVersions.length === 0 && linkedSpecs.length === 0)
                ? h('div', { className: 'text-[12.5px] text-[#94A3B8]' }, tr('No related links yet.', '暂无关联信息'))
                : h('div', { className: 'flex flex-wrap gap-1.5' },
                    linkedMilestones.map(function (ms, i) {
                      return h('span', { key: 'm' + i, className: 'max-w-full truncate rounded-full border border-[#E2D9F3] bg-[#F5F0FA] px-2.5 py-0.5 text-[11.5px] font-medium text-[#6B3FA0]' }, ms);
                    }),
                    linkedVersions.map(function (v, i) {
                      var label = v.versionNo || v.id;
                      return h('button', { key: 'v' + i, type: 'button', onClick: function () { onOpenVersion(label); }, className: 'rounded-full border border-[#C7D7FE] bg-[#EEF3FE] px-2.5 py-0.5 text-[11.5px] font-semibold text-[#0022AB] hover:bg-[#E0E9FE] cursor-pointer' }, label);
                    }),
                    linkedSpecs.map(function (sp) {
                      return h('button', { key: 's' + sp.id, type: 'button', onClick: function () { onOpenItem(sp); }, className: 'max-w-full truncate rounded-full border border-[#E2E8F0] bg-[#FAFBFD] px-2.5 py-0.5 text-[11.5px] font-medium text-[#334155] hover:border-[#0022AB]/40 hover:text-[#0022AB] cursor-pointer' }, sp.title || 'Untitled');
                    })
                  )
            ),

            // Deliverables Card (read-only)
            h('section', { className: 'rounded-[18px] border border-[#E2E8F0] bg-white p-5 shadow-[0_4px_18px_rgba(15,23,42,0.03)] space-y-3' },
              h('div', { className: 'flex items-center gap-2' },
                h('span', { className: 'h-4 w-1 rounded-full bg-[#0022AB]' }),
                h('h3', { className: 'text-[14px] font-bold text-[#0F172A]' }, tr('Deliverables', '交付物') + ' (' + attachments.length + ')')
              ),
              attachments.length === 0
                ? h('div', { className: 'text-[12.5px] text-[#94A3B8]' }, tr('No deliverables yet.', '暂无交付物'))
                : h('div', { className: 'space-y-1.5' },
                    attachments.map(function (att, idx) {
                      var url = att.url || (api && api.taskAttachmentUrl ? api.taskAttachmentUrl(task.id, att.id || att.storedName) : '');
                      return h('a', {
                        key: att.id || idx,
                        href: url || undefined,
                        target: '_blank',
                        rel: 'noreferrer',
                        className: 'flex items-center justify-between gap-2 rounded-[10px] border border-[#EEF2F8] bg-[#FAFBFD] px-3 py-2 text-[12px] text-[#1E293B] hover:border-[#0022AB]/40 hover:text-[#0022AB] transition'
                      },
                        h('span', { className: 'truncate' }, att.name || att.originalName || 'File'),
                        h('span', { className: 'shrink-0 text-[11px] text-[#94A3B8]' }, '↗')
                      );
                    })
                  )
            )
          )
        )
      );
    };

    var overlay = h('div', {
      style: { position: 'fixed', inset: 0, zIndex: 180 },
      className: 'flex items-center justify-center bg-slate-900/35 backdrop-blur-[3px] p-5 animate-fadeIn',
      onClick: function (e) { if (e.target === e.currentTarget) onClose(); }
    },
      h('div', {
        className: 'relative flex max-h-[88vh] w-full max-w-[1100px] flex-col overflow-hidden rounded-[22px] border border-[#CBD6EA] bg-[#F5F7FC] shadow-[0_28px_80px_rgba(15,23,42,0.24)]'
      },
        h('div', { className: 'flex items-center justify-between gap-3 border-b border-[#E4EAF5] bg-white px-6 py-3' },
          h('span', { className: 'rounded-full bg-[#EEF3FE] px-2.5 py-0.5 text-[11px] font-semibold text-[#0022AB]' }, tr('Task Preview', '任务预览')),
          h('div', { className: 'flex items-center gap-2' },
            onOpenDetails && task && h('button', {
              type: 'button',
              onClick: function () { onOpenDetails(task.id); },
              className: 'inline-flex h-[28px] items-center rounded-full bg-[#0022AB] px-3.5 text-[11.5px] font-semibold text-white shadow-[0_3px_10px_rgba(0,34,171,0.2)] hover:bg-[#00187A] cursor-pointer'
            }, tr('Open Details →', '进入详情 →')),
            h('button', {
              type: 'button',
              onClick: onClose,
              className: 'flex h-7 w-7 items-center justify-center rounded-full text-[16px] text-[#94A3B8] hover:bg-[#F1F5F9] hover:text-[#0F172A] cursor-pointer'
            }, '×')
          )
        ),
        h('div', { className: 'flex-1 overflow-y-auto px-6 py-5' }, renderBody())
      )
    );

    return (ReactDOM && ReactDOM.createPortal && document.body)
      ? ReactDOM.createPortal(overlay, document.body)
      : overlay;
  }

  function RelatedLinksModal(props) {
    var milestoneOptions = Array.isArray(props.milestoneOptions) ? props.milestoneOptions : [];
    var versionRecords = Array.isArray(props.versionRecords) ? props.versionRecords : [];
    var allItems = Array.isArray(props.allItems) ? props.allItems : [];
    var onClose = props.onClose || function () {};
    var onSave = props.onSave || function () {};

    var _tab = useState('milestone'); // 'milestone' | 'version' | 'demand'
    var tab = _tab[0], setTab = _tab[1];
    var _q = useState('');
    var q = _q[0], setQ = _q[1];
    var _sysFilter = useState('all');
    var sysFilter = _sysFilter[0], setSysFilter = _sysFilter[1];
    var _msPicked = useState((props.linkedMilestones || []).slice());
    var msPicked = _msPicked[0], setMsPicked = _msPicked[1];
    var _verPicked = useState((props.linkedVersions || []).map(function (v) { return { id: String(v.id || v.versionNo), versionNo: String(v.versionNo || v.id) }; }));
    var verPicked = _verPicked[0], setVerPicked = _verPicked[1];
    var _specPicked = useState((props.linkedDemandIds || []).map(String));
    var specPicked = _specPicked[0], setSpecPicked = _specPicked[1];

    useEffect(function () {
      var onKey = function (e) { if (e.key === 'Escape') onClose(); };
      window.addEventListener('keydown', onKey);
      return function () { window.removeEventListener('keydown', onKey); };
    }, []);

    var normQ = q.trim().toLowerCase();
    var trLocal = function (en, zh) { return window.KorinI18n ? window.KorinI18n.t(en, zh) : zh; };
    var getVerSys = function (v) { return String((v && v.fields && v.fields.system) || (v && v.system) || '').trim(); };
    var getSpecSys = function (it) { return String((it && it.demand_fields && it.demand_fields.system) || (it && it.tags) || '').trim(); };

    var sysListForTab = useMemo(function () {
      var seen = {};
      var out = [];
      var add = function (s) {
        var clean = String(s || '').trim();
        if (!clean || seen[clean]) return;
        seen[clean] = true;
        out.push(clean);
      };
      if (tab === 'milestone') milestoneOptions.forEach(function (m) { add(m.system); });
      else if (tab === 'version') versionRecords.forEach(function (v) { if (v && v.id) add(getVerSys(v)); });
      else allItems.forEach(function (it) { if (it && it.id && it.demand_fields) add(getSpecSys(it)); });
      return out;
    }, [tab, milestoneOptions, versionRecords, allItems]);

    var effectiveSys = (sysFilter !== 'all' && sysListForTab.indexOf(sysFilter) >= 0) ? sysFilter : 'all';

    var toggleMs = function (key) {
      setMsPicked(function (prev) { return prev.indexOf(key) >= 0 ? prev.filter(function (x) { return x !== key; }) : prev.concat([key]); });
    };
    var toggleVer = function (vid, vNo) {
      setVerPicked(function (prev) {
        var exists = prev.some(function (x) { return String(x.id) === String(vid) || (vNo && String(x.versionNo) === String(vNo)); });
        if (exists) return prev.filter(function (x) { return String(x.id) !== String(vid) && !(vNo && String(x.versionNo) === String(vNo)); });
        return prev.concat([{ id: String(vid), versionNo: String(vNo || vid) }]);
      });
    };
    var toggleSpec = function (sid) {
      var s = String(sid);
      setSpecPicked(function (prev) { return prev.indexOf(s) >= 0 ? prev.filter(function (x) { return x !== s; }) : prev.concat([s]); });
    };

    var filteredMs = milestoneOptions.filter(function (m) {
      if (effectiveSys !== 'all' && m.system !== effectiveSys) return false;
      return !normQ || (m.key + ' ' + m.quarter).toLowerCase().indexOf(normQ) >= 0;
    });
    var filteredVers = versionRecords.filter(function (v) {
      if (!v || !v.id) return false;
      var sys = getVerSys(v);
      if (effectiveSys !== 'all' && sys !== effectiveSys) return false;
      var vNo = String(v.version_no || (v.fields && v.fields.version_no) || '').trim();
      return !normQ || (vNo + ' ' + sys).toLowerCase().indexOf(normQ) >= 0;
    });
    var filteredSpecs = allItems.filter(function (it) {
      if (!it || !it.id || !it.demand_fields) return false;
      var sys = getSpecSys(it);
      if (effectiveSys !== 'all' && sys !== effectiveSys) return false;
      var ver = String(it.demand_fields.iteration_version || it.demand_fields.version_no || '').trim();
      return !normQ || (String(it.title || '') + ' ' + sys + ' ' + ver).toLowerCase().indexOf(normQ) >= 0;
    });

    var tabs = [
      { id: 'milestone', label: trLocal('Milestones', '关联里程碑'), count: msPicked.length },
      { id: 'version', label: trLocal('Releases', '关联版本'), count: verPicked.length },
      { id: 'demand', label: trLocal('Specs', '关联需求'), count: specPicked.length }
    ];

    var overlay = h('div', {
      style: { position: 'fixed', inset: 0, zIndex: 420 },
      className: 'flex items-center justify-center bg-slate-900/35 backdrop-blur-[3px] p-5 animate-fadeIn',
      onMouseDown: function (e) { if (e.target === e.currentTarget) onClose(); }
    },
      h('div', {
        role: 'dialog',
        'aria-modal': true,
        className: 'flex max-h-[82vh] w-full max-w-[760px] flex-col gap-3.5 rounded-[18px] border border-[#DCE4F2] bg-white p-5 shadow-[0_24px_64px_rgba(15,23,42,0.22)]'
      },
        h('div', { className: 'flex items-center justify-between gap-2' },
          h('strong', { className: 'text-[16px] font-bold text-[#0F172A]' }, trLocal('Related Links', '关联其他信息')),
          h('button', { type: 'button', onClick: onClose, className: 'flex h-7 w-7 items-center justify-center rounded-[9px] bg-[#F5F7FC] text-[18px] text-[#475569] hover:text-[#0F172A] cursor-pointer' }, '×')
        ),
        // 3 Tabs
        h('div', { className: 'inline-flex w-fit items-center gap-1 rounded-[12px] bg-[#F1F5FB] p-1' },
          tabs.map(function (tb) {
            var active = tab === tb.id;
            return h('button', {
              key: tb.id,
              type: 'button',
              onClick: function () { setTab(tb.id); setQ(''); },
              className: 'inline-flex items-center gap-1.5 rounded-[9px] px-3 py-1.5 text-[12.5px] transition cursor-pointer ' + (
                active ? 'bg-white font-semibold text-[#0022AB] shadow-[0_1px_4px_rgba(15,23,42,0.08)]' : 'font-medium text-[#64748B] hover:text-[#0F172A]'
              )
            },
              h('span', null, tb.label),
              tb.count > 0 && h('span', { className: 'rounded-full bg-[#EEF3FE] px-1.5 text-[10.5px] font-semibold text-[#0022AB] tabular-nums' }, tb.count)
            );
          })
        ),
        // Search
        h('input', {
          type: 'text',
          autoFocus: true,
          value: q,
          onChange: function (e) { setQ(e.target.value); },
          placeholder: tab === 'milestone'
            ? trLocal('Search milestones...', '搜索里程碑名称或系统...')
            : tab === 'version'
              ? trLocal('Search releases...', '搜索版本号或系统...')
              : trLocal('Search specs...', '搜索需求标题、系统或版本...'),
          className: 'h-[38px] w-full rounded-[11px] border border-[#DCE4F2] bg-[#FAFBFD] px-3 text-[13px] text-[#0F172A] outline-none focus:border-[#0022AB] focus:bg-white'
        }),
        // 2-Column Body: Left System Filter + Right List
        h('div', { className: 'flex min-h-[220px] max-h-[46vh] flex-1 gap-3 overflow-hidden' },
          h('div', { className: 'w-[120px] shrink-0 space-y-1 overflow-y-auto rounded-[12px] border border-[#E8EDF4] bg-[#FAFBFD] p-1.5' },
            ['all'].concat(sysListForTab).map(function (sys) {
              var active = effectiveSys === sys;
              var label = sys === 'all' ? trLocal('All', '全部') : sys;
              return h('button', {
                key: sys,
                type: 'button',
                onClick: function () { setSysFilter(sys); },
                className: 'w-full truncate rounded-[8px] px-2.5 py-1.5 text-left text-[12px] transition cursor-pointer ' + (
                  active
                    ? 'bg-[#EEF3FE] font-semibold text-[#0022AB]'
                    : 'font-medium text-[#475569] hover:bg-white hover:text-[#0F172A]'
                ),
                title: label
              }, label);
            })
          ),
          h('div', { className: 'min-w-0 flex-1 space-y-1.5 overflow-y-auto pr-1' },
          tab === 'milestone' && (filteredMs.length === 0
            ? h('div', { className: 'py-10 text-center text-[12.5px] text-[#94A3B8]' }, trLocal('No milestones found.', '暂无匹配里程碑'))
            : filteredMs.map(function (m) {
                var checked = msPicked.indexOf(m.key) >= 0;
                return h('label', {
                  key: m.key,
                  className: 'flex cursor-pointer items-start gap-2.5 rounded-[11px] border px-3 py-2.5 transition ' + (
                    checked ? 'border-[#0022AB] bg-[#EEF3FE]' : 'border-[#E8EDF4] bg-[#FAFBFD] hover:border-[#B8CAF2] hover:bg-[#F4F8FF]'
                  )
                },
                  h('input', { type: 'checkbox', checked: checked, onChange: function () { toggleMs(m.key); }, className: 'mt-0.5 h-4 w-4 accent-[#0022AB] cursor-pointer' }),
                  h('div', { className: 'min-w-0 flex-1' },
                    h('div', { className: 'text-[13px] font-medium text-[#0F172A]' }, m.title),
                    (m.system || m.quarter) && h('div', { className: 'text-[11.5px] text-[#64748B]' }, [m.system, m.quarter].filter(Boolean).join(' · '))
                  )
                );
              })),
          tab === 'version' && (filteredVers.length === 0
            ? h('div', { className: 'py-10 text-center text-[12.5px] text-[#94A3B8]' }, trLocal('No releases found.', '暂无匹配版本'))
            : filteredVers.map(function (v) {
                var vNo = String(v.version_no || (v.fields && v.fields.version_no) || v.id).trim();
                var sys = String((v.fields && v.fields.system) || v.system || '').trim();
                var st = String(v.status || (v.fields && v.fields.status) || '').trim();
                var checked = verPicked.some(function (x) { return String(x.id) === String(v.id) || (vNo && String(x.versionNo) === vNo); });
                return h('label', {
                  key: v.id,
                  className: 'flex cursor-pointer items-start gap-2.5 rounded-[11px] border px-3 py-2.5 transition ' + (
                    checked ? 'border-[#0022AB] bg-[#EEF3FE]' : 'border-[#E8EDF4] bg-[#FAFBFD] hover:border-[#B8CAF2] hover:bg-[#F4F8FF]'
                  )
                },
                  h('input', { type: 'checkbox', checked: checked, onChange: function () { toggleVer(v.id, vNo); }, className: 'mt-0.5 h-4 w-4 accent-[#0022AB] cursor-pointer' }),
                  h('div', { className: 'min-w-0 flex-1' },
                    h('div', { className: 'text-[13px] font-medium text-[#0F172A]' }, vNo),
                    (sys || st) && h('div', { className: 'text-[11.5px] text-[#64748B]' }, [sys, st].filter(Boolean).join(' · '))
                  )
                );
              })),
          tab === 'demand' && (filteredSpecs.length === 0
            ? h('div', { className: 'py-10 text-center text-[12.5px] text-[#94A3B8]' }, trLocal('No specs found.', '暂无匹配需求'))
            : filteredSpecs.map(function (sp) {
                var sid = String(sp.id);
                var checked = specPicked.indexOf(sid) >= 0;
                var sys = String(sp.demand_fields.system || sp.tags || '').trim();
                var ver = String(sp.demand_fields.iteration_version || sp.demand_fields.version_no || '').trim();
                var st = String(sp.demand_fields.status || sp.status || '').trim();
                return h('label', {
                  key: sid,
                  className: 'flex cursor-pointer items-start gap-2.5 rounded-[11px] border px-3 py-2.5 transition ' + (
                    checked ? 'border-[#0022AB] bg-[#EEF3FE]' : 'border-[#E8EDF4] bg-[#FAFBFD] hover:border-[#B8CAF2] hover:bg-[#F4F8FF]'
                  )
                },
                  h('input', { type: 'checkbox', checked: checked, onChange: function () { toggleSpec(sid); }, className: 'mt-0.5 h-4 w-4 accent-[#0022AB] cursor-pointer' }),
                  h('div', { className: 'min-w-0 flex-1' },
                    h('div', { className: 'text-[13px] font-medium text-[#0F172A]' }, sp.title || 'Untitled'),
                    (sys || ver || st) && h('div', { className: 'text-[11.5px] text-[#64748B]' }, [sys, ver, st].filter(Boolean).join(' · '))
                  )
                );
              }))
        ),
        ),
        // Footer
        h('div', { className: 'flex items-center justify-between gap-2 pt-1' },
          h('span', { className: 'text-[12px] text-[#64748B]' },
            trLocal('Selected: ', '已选：') + msPicked.length + ' 里程碑 · ' + verPicked.length + ' 版本 · ' + specPicked.length + ' 需求'
          ),
          h('div', { className: 'flex items-center gap-2' },
            h('button', { type: 'button', onClick: onClose, className: 'h-8 rounded-[10px] border border-[#DCE4F2] bg-white px-3.5 text-[12px] font-medium text-[#475569] hover:text-[#0F172A] cursor-pointer' }, trLocal('Cancel', '取消')),
            h('button', {
              type: 'button',
              onClick: function () { onSave({ linkedMilestones: msPicked, linkedVersions: verPicked, linkedDemandIds: specPicked }); },
              className: 'h-8 rounded-[10px] bg-[#0022AB] px-4 text-[12px] font-semibold text-white hover:bg-[#00187A] cursor-pointer'
            }, trLocal('Save', '确认保存'))
          )
        )
      )
    );
    return (ReactDOM && ReactDOM.createPortal && document.body) ? ReactDOM.createPortal(overlay, document.body) : overlay;
  }

  window.TaskDetailModal = TaskDetailModal;
  window.TaskView = TaskView;
})();
