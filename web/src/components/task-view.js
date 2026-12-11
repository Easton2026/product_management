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
    { key: 'urgent_important', short: 'q1', label: 'Urgent & Important', dot: '#E11D48', bg: '#FFF1F2', color: '#BE123C', border: '#FECDD3' },
    { key: 'important_not_urgent', short: 'q2', label: 'Important', dot: '#0022AB', bg: '#EEF3FE', color: '#0022AB', border: '#C7D7FE' },
    { key: 'urgent_not_important', short: 'q3', label: 'Urgent', dot: '#D97706', bg: '#FFFBEB', color: '#B45309', border: '#FDE68A' },
    { key: 'not_urgent_not_important', short: 'q4', label: 'General', dot: '#64748B', bg: '#F1F5F9', color: '#475569', border: '#CBD5E1' }
  ];

  var QUADRANT_MAP = {};
  QUADRANTS.forEach(function (q) { QUADRANT_MAP[q.key] = q; });

  function isWaitingTask(t) {
    if (!t || t.status === 'done') return false;
    var hasBlock = Array.isArray(t.blockedReasons) && t.blockedReasons.length > 0;
    return hasBlock || Number(t.meetingStage) === 1 || Number(t.materialsPending) === 1;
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
    if (Number(t.meetingStage) === 1) badges.push('Need Meeting');
    else if (Number(t.meetingStage) === 2) badges.push('Meeting Set');
    if (Number(t.materialsPending) === 1) badges.push('Need Docs');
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

    var submit = function (e) {
      e.preventDefault();
      var text = draft.trim();
      if (!text || submitting || !onAdd) return;
      setSubmitting(true);
      Promise.resolve(onAdd(taskId, text)).then(function () {
        setDraft('');
        setSubmitting(false);
      }).catch(function () {
        setSubmitting(false);
      });
    };

    return h('div', { className: props.cardMode ? 'space-y-3' : 'space-y-2 border-t border-[#F1F5F9] pt-3.5' },
      !props.cardMode && h('div', { className: 'flex items-center justify-between' },
        h('span', { className: 'text-[11.5px] font-semibold text-[#0F172A]' }, 'Latest Progress' + (entries.length ? (' · ' + entries.length) : ''))
      ),
      h('form', { onSubmit: submit, className: 'flex items-center gap-2' },
        h('input', {
          type: 'text',
          value: draft,
          disabled: submitting,
          onChange: function (e) { setDraft(e.target.value); },
          placeholder: 'Add a progress update, decision, or follow-up note, press Enter...',
          className: (props.cardMode ? 'h-9 text-[13px] ' : 'h-8 text-[11.5px] ') + 'flex-1 rounded-[10px] border border-[#DCE4F2] bg-white px-3 text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#0022AB] focus:outline-none'
        }),
        h('button', {
          type: 'submit',
          disabled: submitting || !draft.trim(),
          className: (props.cardMode ? 'h-9 px-4 text-[12px] ' : 'h-8 px-3 text-[11.5px] ') + 'rounded-[10px] bg-[#0022AB] font-semibold text-white hover:bg-[#00187A] disabled:opacity-40 cursor-pointer'
        }, 'Log')
      ),
      entries.length === 0
        ? (props.cardMode ? h('div', { className: 'py-2 text-[12.5px] text-[#94A3B8]' }, 'No progress updates yet.') : null)
        : h('div', { className: props.cardMode ? 'space-y-2 pt-0.5' : 'space-y-1.5 max-h-[180px] overflow-y-auto pt-0.5' },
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
    var taskLinks = props.taskLinks || {};
    var onSetTaskLinks = props.onSetTaskLinks || function () {};
    var onOpenItem = props.onOpenItem || function () {};
    var onOpenVersion = props.onOpenVersion || function () {};
    var allTasks = Array.isArray(props.allTasks) ? props.allTasks : [];
    var progressMap = props.progressMap || {};
    var onSelectTask = props.onSelectTask || function () {};
    var onAddSubTask = props.onAddSubTask || function () {};
    var pzConnected = Boolean(props.pzConnected);
    var pzMeta = props.pzMeta || { okrs: [], milestones: [], teamMilestones: [] };
    var onPromoteToPz = props.onPromoteToPz;
    var onConvertToLocal = props.onConvertToLocal;

    var _convertModal = useState(null); // { mode: 'to_pz' | 'to_local', teamMilestone, meeting, materials, removeFromPz, busy, error }
    var convertModal = _convertModal[0], setConvertModal = _convertModal[1];

    var _editingTitle = useState(false);
    var editingTitle = _editingTitle[0], setEditingTitle = _editingTitle[1];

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

    var isPzTask = task.__source === 'pz';
    var isPendingPz = task.__source === 'local' && task.syncTarget === 'pz';
    var isPzTyped = isPzTask || isPendingPz;
    var canSwitchToPz = pzConnected && task.__source === 'local' && !isPendingPz && !task.sourceAssignedId && !task.parentId;
    var canConvertToLocal = isPzTask;
    var _pushingSingle = useState(false);
    var pushingSingle = _pushingSingle[0], setPushingSingle = _pushingSingle[1];
    var okrOpts = [{ value: '', label: 'None' }].concat(
      (pzMeta.okrs || []).map(function (o) {
        var name = String((o && (o.name || o.title)) || '').trim();
        return name ? { value: name, label: name } : null;
      }).filter(Boolean)
    );
    var teamMsOpts = [{ value: '', label: 'None' }].concat(
      (pzMeta.teamMilestones || []).map(function (m) {
        var title = String((m && (m.title || m.name)) || '').trim();
        var idVal = String((m && m.id) || title).trim();
        return title ? { value: idVal, label: title } : null;
      }).filter(Boolean)
    );

    var convertModalEl = convertModal && (function () {
      var isToPz = convertModal.mode === 'to_pz';
      var overlay = h('div', {
        style: { position: 'fixed', inset: 0, zIndex: 210 },
        className: 'flex items-center justify-center bg-slate-900/25 backdrop-blur-[2px] p-6',
        onClick: function (e) { if (e.target === e.currentTarget && !convertModal.busy) setConvertModal(null); }
      },
        h('form', {
          onSubmit: function (e) {
            e.preventDefault();
            if (convertModal.busy) return;
            setConvertModal(function (p) { return Object.assign({}, p, { busy: true, error: '' }); });
            var req = isToPz
              ? onEdit({
                  id: task.id,
                  syncTarget: 'pz',
                  teamMilestone: convertModal.teamMilestone || '',
                  meetingStage: convertModal.meeting === 'pending' ? 1 : (convertModal.meeting === 'scheduled' ? 2 : 0),
                  materialsPending: convertModal.materials === 'pending' ? 1 : 0
                })
              : onConvertToLocal({
                  pzTask: task,
                  removeFromPz: Boolean(convertModal.removeFromPz)
                });
            Promise.resolve(req).then(function () {
              setConvertModal(null);
            }).catch(function (err) {
              setConvertModal(function (p) { return Object.assign({}, p, { busy: false, error: (err && err.message) || 'Conversion failed' }); });
            });
          },
          className: 'w-full max-w-[460px] overflow-hidden rounded-[20px] border border-[#DCE4F2] bg-white shadow-[0_24px_70px_rgba(15,23,42,0.2)] animate-fadeIn'
        },
          h('div', { className: 'flex items-center justify-between border-b border-[#EEF2F8] px-5 py-4' },
            h('div', null,
              h('h3', { className: 'text-[15px] font-bold text-[#0F172A]' }, isToPz ? 'Switch to planZeal Type' : 'Convert to Local Task'),
              h('p', { className: 'mt-0.5 text-[11.5px] text-[#64748B]' },
                isToPz
                  ? 'Saves locally as a planZeal task (not pushed yet). Sync anytime via Sync planZeal.'
                  : 'Preserves all existing fields, progress logs, deliverables & links as a local task.'
              )
            ),
            h('button', {
              type: 'button',
              onClick: function () { if (!convertModal.busy) setConvertModal(null); },
              className: 'flex h-7 w-7 items-center justify-center rounded-full text-[16px] text-[#94A3B8] hover:bg-[#F1F5F9] hover:text-[#0F172A] cursor-pointer'
            }, '×')
          ),
          h('div', { className: 'p-5 space-y-3.5 text-[12.5px]' },
            h('div', { className: 'rounded-[10px] bg-[#FAFBFD] border border-[#EEF2F8] px-3 py-2 font-medium text-[#0F172A]' }, task.title),
            isToPz
              ? h(React.Fragment, null,
                  teamMsOpts.length > 1 && h('div', { className: 'space-y-1' },
                    h('label', { className: 'text-[11.5px] font-semibold text-[#475569]' }, 'Team Milestone (optional)'),
                    SelectComp && h(SelectComp, {
                      value: convertModal.teamMilestone || '',
                      options: teamMsOpts,
                      placeholder: 'Link to a team milestone...',
                      onChange: function (v) { setConvertModal(function (p) { return Object.assign({}, p, { teamMilestone: v }); }); },
                      className: 'h-9 w-full rounded-[9px] border border-[#D4DFEE] bg-white px-2.5 text-[12px] text-[#0F172A] cursor-pointer'
                    })
                  ),
                  h('div', { className: 'grid grid-cols-2 gap-3' },
                    h('div', { className: 'space-y-1' },
                      h('label', { className: 'text-[11.5px] font-semibold text-[#475569]' }, 'Meeting Flag'),
                      SelectComp && h(SelectComp, {
                        value: convertModal.meeting || '',
                        options: [
                          { value: '', label: 'None' },
                          { value: 'pending', label: 'Need Meeting' },
                          { value: 'scheduled', label: 'Meeting Set' }
                        ],
                        onChange: function (v) { setConvertModal(function (p) { return Object.assign({}, p, { meeting: v }); }); },
                        className: 'h-9 w-full rounded-[9px] border border-[#D4DFEE] bg-white px-2.5 text-[12px] text-[#0F172A] cursor-pointer'
                      })
                    ),
                    h('div', { className: 'space-y-1' },
                      h('label', { className: 'text-[11.5px] font-semibold text-[#475569]' }, 'Materials Flag'),
                      SelectComp && h(SelectComp, {
                        value: convertModal.materials || '',
                        options: [
                          { value: '', label: 'None' },
                          { value: 'pending', label: 'Need Docs' }
                        ],
                        onChange: function (v) { setConvertModal(function (p) { return Object.assign({}, p, { materials: v }); }); },
                        className: 'h-9 w-full rounded-[9px] border border-[#D4DFEE] bg-white px-2.5 text-[12px] text-[#0F172A] cursor-pointer'
                      })
                    )
                  )
                )
              : h('label', { className: 'flex items-center gap-2.5 cursor-pointer text-[12.5px] text-[#334155]' },
                  h('input', {
                    type: 'checkbox',
                    checked: Boolean(convertModal.removeFromPz),
                    onChange: function (e) {
                      var checked = e.target.checked;
                      setConvertModal(function (p) { return Object.assign({}, p, { removeFromPz: checked }); });
                    },
                    className: 'h-4 w-4 rounded accent-[#0022AB] cursor-pointer'
                  }),
                  h('span', null, 'Also remove the original task from planZeal')
                ),
            convertModal.error && h('div', { className: 'rounded-[9px] border border-[#FECDD3] bg-[#FFF1F2] px-3 py-2 text-[12px] text-[#BE123C]' }, convertModal.error)
          ),
          h('div', { className: 'flex items-center justify-end gap-2 border-t border-[#EEF2F8] bg-[#FAFBFD] px-5 py-3' },
            h('button', {
              type: 'button',
              disabled: convertModal.busy,
              onClick: function () { setConvertModal(null); },
              className: 'rounded-full border border-[#D4DFEE] bg-white px-4 py-1.5 text-[12px] font-medium text-[#475569] cursor-pointer'
            }, 'Cancel'),
            h('button', {
              type: 'submit',
              disabled: convertModal.busy,
              className: 'rounded-full bg-[#0022AB] px-5 py-1.5 text-[12px] font-semibold text-white hover:bg-[#00187A] disabled:opacity-50 cursor-pointer'
            }, convertModal.busy ? 'Saving...' : (isToPz ? 'Switch to planZeal' : 'Convert to Local'))
          )
        )
      );
      return (ReactDOM && ReactDOM.createPortal && document.body) ? ReactDOM.createPortal(overlay, document.body) : overlay;
    })();

    return h('div', {
      className: 'mx-auto mt-5 w-full max-w-[1440px] px-5 pb-16 animate-fadeIn space-y-5'
    },
      convertModalEl,
      // 1. Top Header (aligned with Spec Detail)
      h('header', { className: 'space-y-3.5' },
        h('div', { className: 'flex flex-wrap items-center justify-between gap-2' },
          h('div', { className: 'flex flex-wrap items-center gap-2' },
            h('button', {
              type: 'button',
              onClick: onClose,
              className: 'inline-flex h-[28px] items-center gap-1 rounded-full border border-[#DCE4F2] bg-white px-3 text-[12px] font-medium text-[#334155] hover:border-[#0022AB]/40 hover:text-[#0022AB] transition-colors cursor-pointer'
            }, '← Back to Tasks'),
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
            }, showOriginal ? 'Hide Original Assigned ▴' : 'View Original Assigned ▾')
          ),
          h('div', { className: 'flex items-center gap-2.5' },
            !confirmDel
              ? h('button', {
                  type: 'button',
                  onClick: function () { setConfirmDel(true); },
                  className: 'text-[12px] font-medium text-[#94A3B8] hover:text-[#DC2626] transition cursor-pointer'
                }, 'Delete')
              : h('div', { className: 'flex items-center gap-1.5' },
                  h('button', {
                    type: 'button',
                    onClick: function () { onRemove(task.id); },
                    className: 'rounded-full bg-[#DC2626] px-2.5 py-1 text-[11.5px] font-semibold text-white hover:bg-[#B91C1C] cursor-pointer'
                  }, 'Confirm Delete'),
                  h('button', {
                    type: 'button',
                    onClick: function () { setConfirmDel(false); },
                    className: 'rounded-full px-2.5 py-1 text-[11.5px] text-[#64748B] hover:bg-[#E2E8F0] cursor-pointer'
                  }, 'Cancel')
                )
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
            updatedLabel && h('div', { className: 'text-[12px] text-[#94A3B8] tabular-nums' }, 'Updated ' + updatedLabel)
          ),
          h('div', { className: 'flex flex-wrap items-center gap-2 shrink-0 pt-0.5' },
            isPendingPz && pzConnected && h('button', {
              type: 'button',
              disabled: pushingSingle,
              onClick: function () {
                if (pushingSingle || !onPromoteToPz) return;
                setPushingSingle(true);
                Promise.resolve(onPromoteToPz({
                  localTaskId: task.id,
                  title: task.title,
                  description: task.description || '',
                  deadline: deadline || '',
                  stakeholders: stakeList,
                  okr: task.okrName || '',
                  teamMilestone: task.teamMilestoneId || '',
                  meeting: Number(task.meetingStage) === 1 ? 'pending' : (Number(task.meetingStage) === 2 ? 'scheduled' : ''),
                  materials: Number(task.materialsPending) === 1 ? 'pending' : ''
                })).finally(function () { setPushingSingle(false); });
              },
              className: 'inline-flex h-[32px] items-center gap-1 rounded-full bg-[#0022AB] px-3.5 text-[12px] font-semibold text-white hover:bg-[#00187A] disabled:opacity-50 transition cursor-pointer'
            }, pushingSingle ? 'Syncing...' : '↑ Sync to planZeal'),
            isPendingPz && h('button', {
              type: 'button',
              onClick: function () { onEdit({ id: task.id, syncTarget: 'local' }); },
              className: 'inline-flex h-[32px] items-center gap-1 rounded-full border border-[#DCE4F2] bg-white px-3.5 text-[12px] font-medium text-[#475569] hover:border-[#0022AB] hover:text-[#0022AB] transition cursor-pointer'
            }, 'Switch to Local'),
            canSwitchToPz && h('button', {
              type: 'button',
              onClick: function () { setConvertModal({ mode: 'to_pz', teamMilestone: task.teamMilestoneId || '', meeting: '', materials: '', busy: false, error: '' }); },
              className: 'inline-flex h-[32px] items-center gap-1 rounded-full border border-[#C7D7FE] bg-[#EEF3FE] px-3.5 text-[12px] font-semibold text-[#0022AB] hover:bg-[#0022AB] hover:text-white transition cursor-pointer'
            }, 'Switch to planZeal'),
            canConvertToLocal && h('button', {
              type: 'button',
              onClick: function () { setConvertModal({ mode: 'to_local', removeFromPz: false, busy: false, error: '' }); },
              className: 'inline-flex h-[32px] items-center gap-1 rounded-full border border-[#DCE4F2] bg-white px-3.5 text-[12px] font-medium text-[#475569] hover:border-[#0022AB] hover:text-[#0022AB] transition cursor-pointer'
            }, '→ Convert to Local'),
            h('button', {
              type: 'button',
              onClick: function () { onToggleDone(task, !isDone); },
              className: 'inline-flex h-[32px] items-center gap-1.5 rounded-full border px-3.5 text-[12px] font-semibold transition cursor-pointer ' + (
                isDone
                  ? 'border-[#A7F3D0] bg-[#ECFDF5] text-[#059669]'
                  : 'border-[#DCE4F2] bg-white text-[#334155] hover:border-[#0022AB] hover:text-[#0022AB]'
              )
            }, isDone ? '✓ Completed (Reopen)' : '○ Mark Done')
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
              h('span', { className: 'text-[11.5px] font-bold uppercase tracking-wide text-[#B45309]' }, 'Original Assigned Task'),
              task.originalAssigned.assignedAt && h('span', { className: 'text-[11px] text-[#94A3B8] tabular-nums' }, String(task.originalAssigned.assignedAt).slice(0, 16).replace('T', ' '))
            ),
            h('div', { className: 'font-semibold text-[#0F172A]' }, task.originalAssigned.title || '—'),
            task.originalAssigned.description && h('div', { className: 'text-[12.5px] text-[#475569] whitespace-pre-wrap leading-relaxed' }, task.originalAssigned.description),
            task.originalAssigned.deadline && h('div', { className: 'text-[11.5px] text-[#64748B]' }, 'Original Deadline: ' + task.originalAssigned.deadline),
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
                h('h2', { className: 'text-[14px] font-bold text-[#0F172A]' }, 'Context & Notes')
              ),
              editingNotes
                ? h('button', {
                    type: 'button',
                    onClick: function () {
                      if (desc !== (task.description || '')) onEdit({ id: task.id, description: desc });
                      setEditingNotes(false);
                    },
                    className: 'rounded-full bg-[#0022AB] px-3 py-1 text-[11.5px] font-semibold text-white hover:bg-[#00187A] cursor-pointer'
                  }, 'Save')
                : h('button', {
                    type: 'button',
                    onClick: function () { setEditingNotes(true); },
                    className: 'rounded-full border border-[#DCE4F2] bg-white px-2.5 py-0.5 text-[11.5px] font-medium text-[#475569] hover:border-[#0022AB] hover:text-[#0022AB] cursor-pointer'
                  }, 'Edit')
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
                    }, '+ Add task context or notes...'))
          ),

          // Sub-tasks Card (1-level standalone sub-tasks, plus legacy checklist if present)
          (!task.parentId || legacySteps.length > 0) && h('section', { className: 'rounded-[18px] border border-[#E2E8F0] bg-white p-5 shadow-[0_4px_18px_rgba(15,23,42,0.03)] space-y-3.5' },
            !task.parentId && h('div', { className: 'space-y-3' },
              h('div', { className: 'flex items-center justify-between gap-2' },
                h('div', { className: 'flex items-center gap-2' },
                  h('span', { className: 'h-4 w-1 rounded-full bg-[#0022AB]' }),
                  h('h2', { className: 'text-[14px] font-bold text-[#0F172A]' },
                    'Sub-tasks' + (childTasks.length ? (' (' + doneChildCount + '/' + childTasks.length + ')') : '')
                  )
                ),
                childTasks.length > 0 && h('div', { className: 'flex items-center gap-2' },
                  h('div', { className: 'h-1.5 w-20 overflow-hidden rounded-full bg-[#EEF2F8]' },
                    h('div', { style: { width: subPct + '%' }, className: 'h-full rounded-full bg-[#0022AB] transition-all' })
                  ),
                  h('span', { className: 'text-[11px] font-semibold text-[#64748B] tabular-nums' }, subPct + '%')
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
              h('form', {
                onSubmit: function (e) {
                  e.preventDefault();
                  if (!newSubTitle.trim()) return;
                  onAddSubTask(task.id, newSubTitle.trim());
                  setNewSubTitle('');
                },
                className: 'flex items-center gap-2'
              },
                h('input', {
                  type: 'text',
                  value: newSubTitle,
                  onChange: function (e) { setNewSubTitle(e.target.value); },
                  placeholder: '+ Add sub-task, press Enter (each sub-task can be followed up independently)...',
                  className: 'h-9 flex-1 rounded-[10px] border border-[#E2E8F0] bg-white px-3 text-[12.5px] text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#0022AB] focus:outline-none'
                }),
                h('button', {
                  type: 'submit',
                  disabled: !newSubTitle.trim(),
                  className: 'h-9 rounded-[10px] bg-[#EEF3FE] px-3.5 text-[12px] font-semibold text-[#0022AB] hover:bg-[#0022AB] hover:text-white disabled:opacity-40 transition cursor-pointer'
                }, 'Add')
              )
            ),
            legacySteps.length > 0 && h('div', { className: (!task.parentId ? 'border-t border-[#F1F5F9] pt-3.5 ' : '') + 'space-y-2' },
              h('div', { className: 'text-[12px] font-semibold text-[#64748B]' },
                'Checklist (' + legacySteps.filter(function (s) { return s.done || s.completed; }).length + '/' + legacySteps.length + ')'
              ),
              legacySteps.map(function (st, idx) {
                var stepDone = Boolean(st.done || st.completed);
                var stDl = formatDeadline(st.deadline);
                return h('div', { key: st.id || idx, className: 'group flex items-center justify-between gap-2 rounded-[10px] bg-[#F8FAFC] px-3 py-2' },
                  h('label', { className: 'flex items-center gap-2.5 min-w-0 flex-1 cursor-pointer' },
                    h('input', {
                      type: 'checkbox',
                      checked: stepDone,
                      onChange: function () { onStepAction({ id: task.id, action: stepDone ? 'undo' : 'done', n: idx + 1 }); },
                      className: 'h-3.5 w-3.5 shrink-0 rounded accent-[#0022AB] cursor-pointer'
                    }),
                    h('span', { className: 'truncate text-[12.5px] ' + (stepDone ? 'line-through text-[#94A3B8]' : 'text-[#334155]') }, st.title || st.text || '')
                  ),
                  h('div', { className: 'flex items-center gap-1.5 shrink-0' },
                    stDl && h('span', { className: 'text-[11px] text-[#94A3B8] tabular-nums' }, stDl.text),
                    h('button', {
                      type: 'button',
                      onClick: function () { onStepAction({ id: task.id, action: 'rm', n: idx + 1 }); },
                      className: 'opacity-0 group-hover:opacity-100 text-[12px] text-[#94A3B8] hover:text-[#DC2626] px-1 cursor-pointer'
                    }, '×')
                  )
                );
              })
            )
          ),

          // Progress Updates Card
          h('section', { className: 'rounded-[18px] border border-[#E2E8F0] bg-white p-5 shadow-[0_4px_18px_rgba(15,23,42,0.03)] space-y-3' },
            h('div', { className: 'flex items-center gap-2' },
              h('span', { className: 'h-4 w-1 rounded-full bg-[#D97706]' }),
              h('h2', { className: 'text-[14px] font-bold text-[#0F172A]' }, 'Progress Updates'),
              progressEntries.length > 0 && h('span', { className: 'rounded-full bg-[#F1F5F9] px-2 py-0.5 text-[11px] font-semibold text-[#64748B]' }, progressEntries.length)
            ),
            h(LocalProgressSection, {
              cardMode: true,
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
              h('h2', { className: 'text-[14px] font-bold text-[#0F172A]' }, 'Task Details')
            ),

            h('div', { className: 'space-y-3 text-[12.5px]' },
              // Priority (direct inline click-to-switch pill)
              h('div', { className: 'flex items-center justify-between gap-2' },
                h('span', { className: 'text-[#94A3B8] shrink-0' }, 'Priority'),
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
                h('span', { className: 'text-[#94A3B8] shrink-0' }, 'Due Date'),
                editingDue
                  ? h('div', { className: 'flex items-center gap-1.5' },
                      window.KorinDateInput
                        ? h(window.KorinDateInput, {
                            value: deadline,
                            placeholder: 'Not set',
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
                    }, dl ? dl.text : 'Not set')
              ),

              // People (click to edit inline)
              h('div', { className: 'flex items-center justify-between gap-2' },
                h('span', { className: 'text-[#94A3B8] shrink-0' }, 'People'),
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
                    }, stakeList.length > 0 ? stakeList.join(', ') : 'Not set')
              ),

              // Assigned By (when present)
              leaderName && h('div', { className: 'flex items-center justify-between gap-2' },
                h('span', { className: 'text-[#94A3B8] shrink-0' }, 'Assigned By'),
                h('span', { className: 'rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-2.5 py-0.5 text-[11px] font-semibold text-[#B45309]' }, leaderName)
              ),

              // planZeal native fields (shown on planZeal tasks and locally-switched pending planZeal tasks)
              isPzTyped && h(React.Fragment, null,
                h('div', { className: 'flex items-center justify-between gap-2' },
                  h('span', { className: 'text-[#94A3B8] shrink-0' }, 'OKR'),
                  SelectComp && okrOpts.length > 1
                    ? h(SelectComp, {
                        value: task.okrName || '',
                        options: okrOpts,
                        placeholder: 'Not set',
                        onChange: function (v) { onEdit({ id: task.id, okr: v || 'none' }); },
                        className: 'h-7 max-w-[190px] rounded-full border border-[#EEF2F8] bg-[#FAFBFD] px-2.5 text-[11.5px] font-medium text-[#0022AB] cursor-pointer'
                      })
                    : h('span', { className: 'truncate text-[12px] ' + (task.okrName ? 'font-medium text-[#0022AB]' : 'text-[#94A3B8]') }, task.okrName || 'Not set')
                ),
                teamMsOpts.length > 1 && h('div', { className: 'flex items-center justify-between gap-2' },
                  h('span', { className: 'text-[#94A3B8] shrink-0' }, 'Team Milestone'),
                  SelectComp && h(SelectComp, {
                    value: task.teamMilestoneId || '',
                    options: teamMsOpts,
                    placeholder: 'Not set',
                    onChange: function (v) { onEdit({ id: task.id, teamMilestone: v || 'none' }); },
                    className: 'h-7 max-w-[190px] rounded-full border border-[#EEF2F8] bg-[#FAFBFD] px-2.5 text-[11.5px] font-medium text-[#334155] cursor-pointer'
                  })
                ),
                !isDone && h('div', { className: 'flex items-center justify-between gap-2' },
                  h('span', { className: 'text-[#94A3B8] shrink-0' }, 'Meeting'),
                  h('button', {
                    type: 'button',
                    onClick: function () {
                      var nextStage = Number(task.meetingStage) === 1 ? 'scheduled' : (Number(task.meetingStage) === 2 ? 'none' : 'pending');
                      onSetMeeting(task.id, nextStage);
                    },
                    className: 'rounded-full px-2.5 py-0.5 text-[11.5px] font-medium transition cursor-pointer hover:bg-[#F1F5F9] ' + (
                      Number(task.meetingStage) === 1 ? 'text-[#0022AB] font-semibold' : (Number(task.meetingStage) === 2 ? 'text-[#059669] font-semibold' : 'text-[#94A3B8]')
                    )
                  }, Number(task.meetingStage) === 1 ? 'Need Meeting' : (Number(task.meetingStage) === 2 ? 'Meeting Set' : 'Not set'))
                ),
                !isDone && h('div', { className: 'flex items-center justify-between gap-2' },
                  h('span', { className: 'text-[#94A3B8] shrink-0' }, 'Materials'),
                  h('button', {
                    type: 'button',
                    onClick: function () {
                      onSetMaterials(task.id, Number(task.materialsPending) === 1 ? 'received' : 'pending');
                    },
                    className: 'rounded-full px-2.5 py-0.5 text-[11.5px] font-medium transition cursor-pointer hover:bg-[#F1F5F9] ' + (
                      Number(task.materialsPending) === 1 ? 'text-[#C2410C] font-semibold' : 'text-[#94A3B8]'
                    )
                  }, Number(task.materialsPending) === 1 ? 'Need Docs' : 'Not set')
                )
              ),
              !isPzTyped && task.okrName && h('div', { className: 'flex items-center justify-between gap-2' },
                h('span', { className: 'text-[#94A3B8] shrink-0' }, 'OKR'),
                h('span', { className: 'truncate rounded-full bg-[#EEF3FE] px-2.5 py-0.5 text-[11px] font-medium text-[#0022AB]' }, task.okrName)
              ),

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
                      }, 'Waiting'),
                      h('button', {
                        type: 'button',
                        onClick: function () { handleSwitchType('blocker'); },
                        className: 'rounded-full px-2 py-0.5 transition cursor-pointer ' + (
                          blockerType === 'blocker'
                            ? 'bg-white text-[#C2410C] shadow-[0_1px_2px_rgba(15,23,42,0.08)]'
                            : 'text-[#64748B] hover:text-[#0F172A]'
                        )
                      }, 'Blocker')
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
                      }, blockerText.trim() || 'Not set')
                );
              })()
            )
          ),

          // Linked Release & Specs Card (Direct inline actions — no +Link button)
          h('section', { className: 'rounded-[18px] border border-[#E2E8F0] bg-white p-5 shadow-[0_4px_18px_rgba(15,23,42,0.03)] space-y-3' },
            h('div', { className: 'flex items-center gap-2' },
              h('span', { className: 'h-4 w-1 rounded-full bg-[#0022AB]' }),
              h('h2', { className: 'text-[14px] font-bold text-[#0F172A]' }, 'Linked Release & Specs')
            ),
            (linkedVersions.length > 0 || linkedSpecs.length > 0) && h('div', { className: 'space-y-1.5' },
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
                    h('span', { className: 'shrink-0 rounded bg-[#EEF3FE] px-1.5 py-0.5 text-[10px] font-semibold text-[#0022AB]' }, 'Release'),
                    h('span', { className: 'truncate text-[12.5px] font-medium text-[#0F172A] group-hover:text-[#0022AB]' }, lvLabel)
                  ),
                  h('button', {
                    type: 'button',
                    title: 'Unlink release',
                    onClick: function () {
                      var nextVers = linkedVersions.filter(function (x) { return String(x.id || x.versionNo) !== lvKey; });
                      onSetTaskLinks(task.id, { linkedVersions: nextVers, linkedDemandIds: linkedDemandIds });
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
                    h('span', { className: 'shrink-0 rounded bg-[#F1F5F9] px-1.5 py-0.5 text-[10px] font-semibold text-[#475569]' }, 'Spec'),
                    h('span', { className: 'truncate text-[12.5px] font-medium text-[#1E293B] group-hover:text-[#0022AB]' }, sp.title)
                  ),
                  h('button', {
                    type: 'button',
                    title: 'Unlink spec',
                    onClick: function () {
                      var nextIds = linkedDemandIds.filter(function (x) { return String(x) !== String(sp.id); });
                      onSetTaskLinks(task.id, { linkedVersions: linkedVersions, linkedDemandIds: nextIds });
                    },
                    className: 'opacity-0 group-hover:opacity-100 px-1 text-[12px] text-[#94A3B8] hover:text-[#DC2626] transition cursor-pointer'
                  }, '×')
                );
              })
            ),
            h('div', { className: 'space-y-1.5' },
              SelectComp && linkableVersions.length > 0 && h(SelectComp, {
                value: '',
                placeholder: '+ Link a release...',
                options: linkableVersions.map(function (v) {
                  var vName = String(v.version_no || (v.fields && v.fields.version_no) || '').trim();
                  return { value: String(v.id), label: vName || String(v.id) };
                }),
                onChange: function (nextVid) {
                  if (!nextVid) return;
                  var foundVer = versionRecords.find(function (v) { return String(v.id) === String(nextVid); });
                  var vNo = foundVer ? String(foundVer.version_no || (foundVer.fields && foundVer.fields.version_no) || '').trim() : '';
                  var nextVers = linkedVersions.concat([{ id: String(nextVid), versionNo: vNo || String(nextVid) }]);
                  onSetTaskLinks(task.id, { linkedVersions: nextVers, linkedDemandIds: linkedDemandIds });
                },
                className: 'h-8 w-full rounded-[9px] border border-dashed border-[#CBD5E1] bg-white px-2.5 text-[11.5px] font-medium text-[#64748B] hover:border-[#0022AB]/40 hover:text-[#0022AB] cursor-pointer'
              }),
              SelectComp && linkableSpecs.length > 0 && h(SelectComp, {
                value: '',
                placeholder: '+ Link a spec...',
                options: linkableSpecs.map(function (sp) {
                  var sysLabel = window.KorinSystems ? window.KorinSystems.getSystemMeta(sp.tags).label : (sp.tags || '');
                  return { value: String(sp.id), label: (sysLabel ? '[' + sysLabel + '] ' : '') + sp.title };
                }),
                onChange: function (sid) {
                  if (!sid) return;
                  var nextIds = linkedDemandIds.concat([sid]);
                  onSetTaskLinks(task.id, { linkedVersions: linkedVersions, linkedDemandIds: nextIds });
                },
                className: 'h-8 w-full rounded-[9px] border border-dashed border-[#CBD5E1] bg-white px-2.5 text-[11.5px] font-medium text-[#64748B] hover:border-[#0022AB]/40 hover:text-[#0022AB] cursor-pointer'
              })
            )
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

    var api = window.CoreStudioDesktopApi;

    return h('div', { className: props.cardMode ? 'space-y-3' : 'space-y-2 border-t border-[#F1F5F9] pt-3' },
      h('div', { className: 'flex items-center justify-between' },
        props.cardMode
          ? h('div', { className: 'flex items-center gap-2' },
              h('span', { className: 'h-4 w-1 rounded-full bg-[#0022AB]' }),
              h('h2', { className: 'text-[14px] font-bold text-[#0F172A]' }, 'Deliverables (' + attachments.length + ')')
            )
          : h('span', { className: 'text-[11.5px] font-semibold text-[#64748B]' }, 'Deliverables (' + attachments.length + ')'),
        h('button', {
          type: 'button',
          disabled: uploading,
          onClick: function () { if (fileRef.current) fileRef.current.click(); },
          className: 'rounded-full border border-[#C7D7FE] bg-[#EEF3FE] px-2.5 py-0.5 text-[11px] font-semibold text-[#0022AB] hover:bg-[#0022AB] hover:text-white disabled:opacity-45 transition cursor-pointer'
        }, uploading ? 'Uploading...' : '+ Upload')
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
        ? h('div', { className: 'text-[11.5px] text-[#94A3B8]' }, 'Upload HTML roadmaps, PDFs, images, Word/PPT/Excel deliverables')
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
                    title: 'Delete',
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
          h('div', { className: 'text-[10.5px] text-[#94A3B8]' }, 'Priority Quadrant'),
          h('div', { className: 'mt-1 flex items-center gap-1.5 font-semibold text-[#0F172A]' },
            h('span', { style: { background: qInfo.dot }, className: 'h-2 w-2 rounded-full' }),
            h('span', null, qInfo.label)
          )
        ),
        h('div', { className: 'rounded-[11px] border border-[#F1F5F9] bg-[#F8FAFC] px-3 py-2' },
          h('div', { className: 'text-[10.5px] text-[#94A3B8]' }, 'Due Date'),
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
    var api = window.CoreStudioDesktopApi;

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

    var _viewMode = useState('list'); // 'list' | 'matrix'
    var viewMode = _viewMode[0], setViewMode = _viewMode[1];

    var _quickText = useState('');
    var quickText = _quickText[0], setQuickText = _quickText[1];

    var _quickTarget = useState('local'); // 'local' | 'pz'
    var quickTarget = _quickTarget[0], setQuickTarget = _quickTarget[1];

    var _pzConnected = useState(false);
    var pzConnected = _pzConnected[0], setPzConnected = _pzConnected[1];

    var _pzMeta = useState({ okrs: [], milestones: [], teamMilestones: [] });
    var pzMeta = _pzMeta[0], setPzMeta = _pzMeta[1];

    var _listConvert = useState(null); // { mode: 'to_pz' | 'to_local', task, title, deadline, stakeholders, teamMilestone, meeting, materials, removeFromPz, busy, error }
    var listConvert = _listConvert[0], setListConvert = _listConvert[1];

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

    var loadTasks = function (silent) {
      if (!api || (!api.localTaskList && !api.pzListTasks)) {
        setLoading(false);
        setError('请先完全退出并重启 DSH Desktop（Cmd + Q）以启用任务接口。');
        return;
      }
      if (!silent) setLoading(true);
      setError('');
      Promise.all([
        api.localTaskList ? api.localTaskList().catch(function () { return { data: [] }; }) : Promise.resolve({ data: [] }),
        api.pzListTasks ? api.pzListTasks('all').catch(function () { return { data: [] }; }) : Promise.resolve({ data: [] }),
        api.pzListAssigned ? api.pzListAssigned().catch(function () { return { data: [] }; }) : Promise.resolve({ data: [] }),
        api.taskProgressList ? api.taskProgressList().catch(function () { return { progressMap: {} }; }) : Promise.resolve({ progressMap: {} }),
        api.taskAttachmentsList ? api.taskAttachmentsList().catch(function () { return { attachmentsMap: {} }; }) : Promise.resolve({ attachmentsMap: {} }),
        api.taskLinksList ? api.taskLinksList().catch(function () { return { linksMap: {} }; }) : Promise.resolve({ linksMap: {} })
      ]).then(function (results) {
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
        var pMap = (results[3] && results[3].progressMap && typeof results[3].progressMap === 'object') ? results[3].progressMap : {};
        var aMap = (results[4] && results[4].attachmentsMap && typeof results[4].attachmentsMap === 'object') ? results[4].attachmentsMap : {};
        var lMap = (results[5] && results[5].linksMap && typeof results[5].linksMap === 'object') ? results[5].linksMap : {};
        setTasks(localList.concat(pzList));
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
      var pzDisabled = false;
      try { pzDisabled = window.localStorage.getItem('korin_integration_pz_removed') === '1'; } catch (e) {}
      if (!pzDisabled && api && api.pzWhoami) {
        api.pzWhoami().then(function (res) {
          var ok = Boolean(res && res.ok !== false);
          setPzConnected(ok);
          if (ok && api.pzMeta) {
            api.pzMeta().then(function (m) {
              if (m && m.ok) setPzMeta({ okrs: m.okrs || [], milestones: m.milestones || [], teamMilestones: m.teamMilestones || [] });
            }).catch(function () {});
          }
        }).catch(function () { setPzConnected(false); });
      }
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

    var handleQuickAdd = function (e) {
      e.preventDefault();
      var text = quickText.trim();
      if (!text || adding) return;
      if (quickTarget === 'pz' && pzConnected && api && api.pzAddTask) {
        setAdding(true);
        api.pzAddTask(text).then(function () {
          setQuickText('');
          setAdding(false);
          setTab('active');
          showToast('Task synced to planZeal');
          loadTasks(true);
        }).catch(function (err) {
          setAdding(false);
          showToast((err && err.message) || 'Failed to sync to planZeal');
        });
        return;
      }
      if (!api || !api.localTaskAdd) {
        showToast('请先重启 DSH Desktop（Cmd + Q）以启用本地任务创建');
        return;
      }
      setAdding(true);
      api.localTaskAdd(text).then(function (res) {
        setQuickText('');
        setAdding(false);
        setTab('active');
        if (res && res.aiUsed) {
          showToast('Task created via AI');
        } else if (res && res.aiError) {
          showToast('Task created (AI fallback: ' + res.aiError + ')');
        } else {
          showToast('Local task created');
        }
        loadTasks(true);
      }).catch(function (err) {
        setAdding(false);
        showToast((err && err.message) || 'Failed to add task');
      });
    };

    var handlePromoteToPz = function (payload) {
      if (!api || !api.taskPromoteToPz) return Promise.reject(new Error('Please restart DSH Desktop (Cmd + Q)'));
      return api.taskPromoteToPz(payload).then(function (res) {
        showToast('Synced to planZeal');
        loadTasks(true);
        if (res && res.newTaskId) setSelectedId(res.newTaskId);
        return res;
      });
    };

    var handleConvertToLocal = function (payload) {
      if (!api || !api.taskConvertToLocal) return Promise.reject(new Error('Please restart DSH Desktop (Cmd + Q)'));
      return api.taskConvertToLocal(payload).then(function (res) {
        showToast('Converted to Local task');
        loadTasks(true);
        if (res && res.newTaskId) setSelectedId(res.newTaskId);
        return res;
      });
    };

    var handleToggleDone = function (task, nextDone) {
      setTasks(function (prev) {
        return prev.map(function (t) {
          return t.id === task.id ? Object.assign({}, t, { status: nextDone ? 'done' : 'todo' }) : t;
        });
      });
      var fn = isLocalTaskId(task.id) ? api.localTaskToggle : api.pzToggleTask;
      fn(task.id, nextDone).then(function () {
        showToast(nextDone ? 'Task completed' : 'Task reopened');
        loadTasks(true);
      }).catch(function (err) {
        showToast((err && err.message) || 'Failed to update status');
        loadTasks(true);
      });
    };

    var handleMoveQuadrant = function (id, qShort) {
      var fn = isLocalTaskId(id) ? api.localTaskMove : api.pzMoveTask;
      fn(id, qShort).then(function () {
        showToast('Priority updated');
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
      api.localTaskAddSub({ parentId: parentId, title: subTitle }).then(function () {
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
      var fn = isLocalTaskId(id) ? api.localTaskRemove : api.pzRemoveTask;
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
      return map;
    }, [tasks]);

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
      var parentTitle = (!isSub && t.parentId && taskById[t.parentId]) ? taskById[t.parentId].title : '';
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
            title: isDone ? 'Reopen' : 'Mark Done',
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
          }, 'Assigned' + ((t.leaderName || (t.originalAssigned && t.originalAssigned.leaderName)) ? (' · ' + (t.leaderName || t.originalAssigned.leaderName)) : '')),
          !isAssigned && !t.sourceAssignedId && !isSub && t.__source === 'pz' && h('button', {
            type: 'button',
            title: 'Click to convert to Local task',
            onClick: function (e) {
              e.stopPropagation();
              setListConvert({ mode: 'to_local', task: t, removeFromPz: false, busy: false, error: '' });
            },
            className: 'rounded-full border border-[#DCE4F2] bg-[#F8FAFC] px-2 py-0.5 text-[10.5px] font-medium text-[#64748B] hover:border-[#0022AB] hover:text-[#0022AB] transition cursor-pointer'
          }, 'planZeal'),
          !isAssigned && !t.sourceAssignedId && !isSub && t.__source === 'local' && (pzConnected
            ? h('button', {
                type: 'button',
                title: t.syncTarget === 'pz' ? 'Pending sync to planZeal · click to switch type' : 'Click to switch task type to planZeal',
                onClick: function (e) {
                  e.stopPropagation();
                  setListConvert({
                    mode: 'switch_local',
                    targetType: t.syncTarget === 'pz' ? 'local' : 'pz',
                    currentType: t.syncTarget === 'pz' ? 'pz' : 'local',
                    task: t,
                    title: t.title || '',
                    deadline: t.deadline ? String(t.deadline).slice(0, 10) : '',
                    stakeholders: Array.isArray(t.stakeholders) ? t.stakeholders.join(', ') : '',
                    teamMilestone: t.teamMilestoneId || '',
                    meeting: Number(t.meetingStage) === 1 ? 'pending' : (Number(t.meetingStage) === 2 ? 'scheduled' : ''),
                    materials: Number(t.materialsPending) === 1 ? 'pending' : '',
                    busy: false,
                    error: ''
                  });
                },
                className: 'rounded-full border px-2 py-0.5 text-[10.5px] font-semibold transition cursor-pointer ' + (
                  t.syncTarget === 'pz'
                    ? 'border-[#C7D7FE] bg-[#EEF3FE] text-[#0022AB] hover:bg-[#0022AB] hover:text-white'
                    : 'border-[#C7D7FE] bg-[#EEF3FE] text-[#0022AB] hover:bg-[#0022AB] hover:text-white'
                )
              }, t.syncTarget === 'pz' ? 'planZeal · Pending' : 'Local')
            : h('span', {
                className: 'rounded-full border border-[#C7D7FE] bg-[#EEF3FE] px-2 py-0.5 text-[10.5px] font-semibold text-[#0022AB]'
              }, 'Local')),
          badges.map(function (b) {
            return h('span', {
              key: b,
              title: b,
              className: 'max-w-[160px] truncate rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-2 py-0.5 text-[10.5px] font-semibold text-[#B45309]'
            }, b);
          }),
          steps.length > 0 && h('span', { className: 'rounded-full bg-[#F1F5F9] px-2 py-0.5 text-[10.5px] font-medium text-[#475569]' },
            doneSteps + '/' + steps.length
          ),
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
        return assigned.length ? [{ key: 'assigned', label: 'Assigned', dot: '#D97706', items: sortTasksByDeadline(assigned) }] : [];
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
        return doneSorted.length ? [{ key: 'done', label: 'Completed', dot: '#059669', items: doneSorted }] : [];
      }
      if (tab !== 'active') {
        return topVisible.length ? [{ key: tab, label: 'Waiting / Blocked', dot: '#D97706', items: sortTasksByDeadline(topVisible) }] : [];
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
          label: 'Assigned',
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
              pzConnected: pzConnected,
              pzMeta: pzMeta,
              onPromoteToPz: handlePromoteToPz,
              onConvertToLocal: handleConvertToLocal,
              onSelectTask: function (id) { setSelectedId(id); },
              onAddSubTask: handleAddSubTask,
              items: allItems,
              versionRecords: versionRecords,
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

    return h('div', { className: 'mx-auto w-full max-w-[1440px] px-5 pb-24 space-y-5' },
      // Top Header Bar (matching Specs & Roadmap)
      h('header', {
        className: 'sticky top-0 z-30 -mx-5 flex flex-wrap items-center justify-between gap-4 border-b border-[#E2E8F4]/70 bg-[#F3F6FB]/92 px-5 py-3.5 backdrop-blur-md'
      },
        h('div', {
          className: 'inline-flex flex-wrap items-center gap-2 rounded-full border border-[#DCE4F2] bg-white p-1 shadow-[0_2px_10px_rgba(15,23,42,0.045)]'
        },
          h('div', { className: 'inline-flex items-center rounded-full bg-[#F1F5FB] p-0.5' },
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
          ),
          h('span', { className: 'h-4 w-px bg-[#E2E8F4]' }),
          h('div', { className: 'inline-flex items-center gap-0.5' },
            [
              { key: 'list', label: tr('List', '列表') },
              { key: 'matrix', label: tr('Matrix', '四象限') }
            ].map(function (vm) {
              var active = viewMode === vm.key;
              return h('button', {
                key: vm.key,
                type: 'button',
                onClick: function () { setViewMode(vm.key); },
                className: 'rounded-full px-3 py-1.5 text-[12.5px] font-semibold tracking-[-0.01em] transition-all ' + (
                  active
                    ? 'bg-[#0F172A] text-white shadow-[0_2px_8px_rgba(15,23,42,0.18)]'
                    : 'text-[#64748B] hover:text-[#0F172A]'
                )
              }, vm.label);
            })
          )
        ),

        h('div', { className: 'flex items-center gap-2.5' },
          (function () {
            var pendingPz = tasks.filter(function (t) { return t && t.__source === 'local' && t.syncTarget === 'pz'; });
            return h('button', {
              type: 'button',
              onClick: function () {
                if (pendingPz.length > 0 && api && api.taskPromoteToPz) {
                  showToast('Syncing ' + pendingPz.length + ' pending task(s) to planZeal...');
                  pendingPz.reduce(function (p, pt) {
                    return p.then(function () {
                      return api.taskPromoteToPz({
                        localTaskId: pt.id,
                        title: pt.title,
                        description: pt.description || '',
                        deadline: pt.deadline || '',
                        stakeholders: Array.isArray(pt.stakeholders) ? pt.stakeholders : [],
                        okr: pt.okrName || '',
                        teamMilestone: pt.teamMilestoneId || '',
                        meeting: Number(pt.meetingStage) === 1 ? 'pending' : (Number(pt.meetingStage) === 2 ? 'scheduled' : ''),
                        materials: Number(pt.materialsPending) === 1 ? 'pending' : ''
                      }).catch(function () {});
                    });
                  }, Promise.resolve()).then(function () {
                    showToast('Synced ' + pendingPz.length + ' task(s) to planZeal');
                    loadTasks(false);
                  });
                } else {
                  loadTasks(false);
                }
              },
              className: 'inline-flex h-[34px] items-center gap-1.5 rounded-full border px-3.5 text-[12px] font-semibold shadow-[0_2px_6px_rgba(15,23,42,0.03)] transition cursor-pointer ' + (
                pendingPz.length > 0
                  ? 'border-[#0022AB] bg-[#0022AB] text-white hover:bg-[#00187A]'
                  : 'border-[#D4DFEE] bg-white text-[#334155] hover:border-[#0022AB] hover:text-[#0022AB]'
              )
            }, pendingPz.length > 0 ? ('↻ Sync planZeal (' + pendingPz.length + ')') : '↻ Sync planZeal');
          })()
        )
      ),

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
          placeholder: quickTarget === 'pz' && pzConnected
            ? 'Add a task directly to planZeal (AI will align OKR & score, Enter to save)...'
            : 'Quick-add a local task, e.g. Meet Alex tomorrow 3pm on Q3 budget (Enter to save)',
          style: { border: 'none', boxShadow: 'none', outline: 'none', background: 'transparent' },
          className: 'lk-clean-textarea flex-1 bg-transparent text-[13.5px] text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:ring-0'
        }),
        pzConnected && h('div', { className: 'inline-flex shrink-0 items-center rounded-full bg-[#F1F5FB] p-0.5' },
          [
            { key: 'local', label: 'Local' },
            { key: 'pz', label: 'planZeal' }
          ].map(function (opt) {
            var active = quickTarget === opt.key;
            return h('button', {
              key: opt.key,
              type: 'button',
              onClick: function () { setQuickTarget(opt.key); },
              className: 'rounded-full px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ' + (
                active ? 'bg-white text-[#0022AB] shadow-sm' : 'text-[#64748B] hover:text-[#0F172A]'
              )
            }, opt.label);
          })
        ),
        h('button', {
          type: 'submit',
          disabled: adding || !quickText.trim(),
          className: 'h-[32px] rounded-full bg-[#0022AB] px-4 text-[12px] font-semibold text-white transition hover:bg-[#00187A] disabled:opacity-40 cursor-pointer'
        }, adding ? 'Adding...' : 'Add')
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
              // Full-width List or Matrix
              h('div', { className: 'space-y-4 min-w-0' },
                viewMode === 'matrix'
                  ? h('div', { className: 'grid grid-cols-1 md:grid-cols-2 gap-4' },
                      QUADRANTS.map(function (q) {
                        var qItems = sortTasksByDeadline(activeTasks.filter(function (t) { return !t.sourceAssignedId; }).concat(assigned.filter(function (t) { return t.status !== 'done'; })).filter(function (t) { return (t.quadrant || 'not_urgent_not_important') === q.key; }));
                        return h('div', {
                          key: q.key,
                          className: 'rounded-[18px] border border-[#E2E8F0] bg-white overflow-hidden shadow-[0_4px_16px_rgba(15,23,42,0.025)]'
                        },
                          h('div', { className: 'flex items-center justify-between border-b border-[#F1F5F9] px-4 py-3' },
                            h('div', { className: 'flex items-center gap-2' },
                              h('span', { style: { background: q.dot }, className: 'h-2.5 w-2.5 rounded-full' }),
                              h('span', { className: 'text-[13.5px] font-semibold text-[#0F172A]' }, q.label)
                            ),
                            h('span', { className: 'text-[11.5px] font-semibold text-[#94A3B8]' }, qItems.length)
                          ),
                          qItems.length === 0
                            ? h('div', { className: 'px-4 py-8 text-center text-[12px] text-[#94A3B8]' }, 'No tasks')
                            : h('div', { className: 'divide-y divide-[#F1F5F9]' }, qItems.map(renderTaskRow))
                        );
                      })
                    )
                  : groupedList.length === 0
                    ? h('div', { className: 'flex h-[280px] flex-col items-center justify-center rounded-[20px] border border-dashed border-[#CBD5E1] bg-white text-center px-6' },
                        h('div', { className: 'text-[14.5px] font-semibold text-[#0F172A]' },
                          tab === 'waiting' ? 'No blocked or waiting tasks' : (tab === 'done' ? 'No completed tasks yet' : 'No active tasks')
                        ),
                        h('p', { className: 'mt-1.5 text-[12.5px] text-[#94A3B8]' }, 'Type a task above and press Enter to add')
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

      previewModal,

      // Quick List-Level Switch Task Type Modal (saves locally without immediate push)
      listConvert && (function () {
        var isSwitchLocal = listConvert.mode === 'switch_local';
        var isTargetPz = isSwitchLocal && listConvert.targetType === 'pz';
        var SelectComp = window.KorinSelect;
        var teamMsOpts = [{ value: '', label: 'None' }].concat(
          (pzMeta.teamMilestones || []).map(function (m) {
            var title = String((m && (m.title || m.name)) || '').trim();
            var idVal = String((m && m.id) || title).trim();
            return title ? { value: idVal, label: title } : null;
          }).filter(Boolean)
        );
        var overlay = h('div', {
          style: { position: 'fixed', inset: 0, zIndex: 210 },
          className: 'flex items-center justify-center bg-slate-900/25 backdrop-blur-[2px] p-6',
          onClick: function (e) { if (e.target === e.currentTarget && !listConvert.busy) setListConvert(null); }
        },
          h('form', {
            onSubmit: function (e) {
              e.preventDefault();
              if (listConvert.busy) return;
              setListConvert(function (p) { return Object.assign({}, p, { busy: true, error: '' }); });
              var req = isSwitchLocal
                ? (api && api.localTaskEdit
                    ? api.localTaskEdit({
                        id: listConvert.task.id,
                        syncTarget: listConvert.targetType,
                        title: (listConvert.title || listConvert.task.title || '').trim(),
                        deadline: listConvert.deadline || '',
                        stakeholders: String(listConvert.stakeholders || '').replace(/、/g, ','),
                        teamMilestone: isTargetPz ? (listConvert.teamMilestone || '') : '',
                        meetingStage: isTargetPz ? (listConvert.meeting === 'pending' ? 1 : (listConvert.meeting === 'scheduled' ? 2 : 0)) : 0,
                        materialsPending: isTargetPz ? (listConvert.materials === 'pending' ? 1 : 0) : 0
                      }).then(function () {
                        showToast(isTargetPz ? 'Switched to planZeal (pending sync)' : 'Switched to Local');
                        loadTasks(true);
                      })
                    : Promise.reject(new Error('API not ready')))
                : handleConvertToLocal({
                    pzTask: listConvert.task,
                    removeFromPz: Boolean(listConvert.removeFromPz)
                  });
              Promise.resolve(req).then(function () {
                setListConvert(null);
              }).catch(function (err) {
                setListConvert(function (p) { return Object.assign({}, p, { busy: false, error: (err && err.message) || 'Save failed' }); });
              });
            },
            className: 'w-full max-w-[460px] overflow-hidden rounded-[20px] border border-[#DCE4F2] bg-white shadow-[0_24px_70px_rgba(15,23,42,0.2)] animate-fadeIn'
          },
            h('div', { className: 'flex items-center justify-between border-b border-[#EEF2F8] px-5 py-4' },
              h('div', null,
                h('h3', { className: 'text-[15px] font-bold text-[#0F172A]' },
                  isSwitchLocal
                    ? (isTargetPz ? 'Convert Local Task to planZeal' : 'Convert planZeal Task to Local')
                    : 'Convert planZeal Task to Local'
                ),
                h('p', { className: 'mt-0.5 text-[11.5px] text-[#64748B]' },
                  isSwitchLocal
                    ? 'Switch type and fill fields locally. Remote push happens only when you click Sync planZeal.'
                    : 'Keep all existing fields, progress logs, deliverables & links as a standalone local task.'
                )
              ),
              h('button', {
                type: 'button',
                onClick: function () { if (!listConvert.busy) setListConvert(null); },
                className: 'flex h-7 w-7 items-center justify-center rounded-full text-[16px] text-[#94A3B8] hover:bg-[#F1F5F9] hover:text-[#0F172A] cursor-pointer'
              }, '×')
            ),
            h('div', { className: 'p-5 space-y-3.5 text-[12.5px]' },
              isSwitchLocal
                ? (isTargetPz
                    ? h(React.Fragment, null,
                        h('div', { className: 'space-y-1' },
                        h('label', { className: 'text-[11.5px] font-semibold text-[#475569]' }, 'Title'),
                        h('input', {
                          type: 'text',
                          value: listConvert.title,
                          onChange: function (e) { var v = e.target.value; setListConvert(function (p) { return Object.assign({}, p, { title: v }); }); },
                          className: 'h-9 w-full rounded-[9px] border border-[#D4DFEE] bg-[#FAFBFD] px-3 text-[12.5px] text-[#0F172A] outline-none focus:border-[#0022AB] focus:bg-white'
                        })
                      ),
                      h('div', { className: 'grid grid-cols-2 gap-3' },
                        h('div', { className: 'space-y-1' },
                          h('label', { className: 'text-[11.5px] font-semibold text-[#475569]' }, 'Due Date'),
                          window.KorinDateInput
                            ? h(window.KorinDateInput, {
                                value: listConvert.deadline,
                                placeholder: 'No due date',
                                onChange: function (v) { setListConvert(function (p) { return Object.assign({}, p, { deadline: v }); }); }
                              })
                            : h('input', {
                                type: 'date',
                                value: listConvert.deadline,
                                onChange: function (e) { var v = e.target.value; setListConvert(function (p) { return Object.assign({}, p, { deadline: v }); }); },
                                className: 'h-9 w-full rounded-[9px] border border-[#D4DFEE] px-2.5 text-[12px]'
                              })
                        ),
                        h('div', { className: 'space-y-1' },
                          h('label', { className: 'text-[11.5px] font-semibold text-[#475569]' }, 'People'),
                          h('input', {
                            type: 'text',
                            value: listConvert.stakeholders,
                            placeholder: 'e.g. Alex, Chris',
                            onChange: function (e) { var v = e.target.value; setListConvert(function (p) { return Object.assign({}, p, { stakeholders: v }); }); },
                            className: 'h-9 w-full rounded-[9px] border border-[#D4DFEE] bg-[#FAFBFD] px-2.5 text-[12px] outline-none focus:border-[#0022AB] focus:bg-white'
                          })
                        )
                      ),
                      teamMsOpts.length > 1 && h('div', { className: 'space-y-1' },
                        h('label', { className: 'text-[11.5px] font-semibold text-[#475569]' }, 'Team Milestone (optional)'),
                        SelectComp && h(SelectComp, {
                          value: listConvert.teamMilestone || '',
                          options: teamMsOpts,
                          placeholder: 'Link to a team milestone...',
                          onChange: function (v) { setListConvert(function (p) { return Object.assign({}, p, { teamMilestone: v }); }); },
                          className: 'h-9 w-full rounded-[9px] border border-[#D4DFEE] bg-white px-2.5 text-[12px] text-[#0F172A] cursor-pointer'
                        })
                      ),
                      h('div', { className: 'grid grid-cols-2 gap-3' },
                        h('div', { className: 'space-y-1' },
                          h('label', { className: 'text-[11.5px] font-semibold text-[#475569]' }, 'Meeting Flag'),
                          SelectComp && h(SelectComp, {
                            value: listConvert.meeting || '',
                            options: [
                              { value: '', label: 'None' },
                              { value: 'pending', label: 'Need Meeting' },
                              { value: 'scheduled', label: 'Meeting Set' }
                            ],
                            onChange: function (v) { setListConvert(function (p) { return Object.assign({}, p, { meeting: v }); }); },
                            className: 'h-9 w-full rounded-[9px] border border-[#D4DFEE] bg-white px-2.5 text-[12px] text-[#0F172A] cursor-pointer'
                          })
                        ),
                        h('div', { className: 'space-y-1' },
                          h('label', { className: 'text-[11.5px] font-semibold text-[#475569]' }, 'Materials Flag'),
                          SelectComp && h(SelectComp, {
                            value: listConvert.materials || '',
                            options: [
                              { value: '', label: 'None' },
                              { value: 'pending', label: 'Need Docs' }
                            ],
                            onChange: function (v) { setListConvert(function (p) { return Object.assign({}, p, { materials: v }); }); },
                            className: 'h-9 w-full rounded-[9px] border border-[#D4DFEE] bg-white px-2.5 text-[12px] text-[#0F172A] cursor-pointer'
                          })
                        )
                      )
                    )
                    : h('div', { className: 'rounded-[10px] bg-[#FAFBFD] border border-[#EEF2F8] px-3 py-2 font-medium text-[#0F172A]' }, listConvert.task.title))
                : h(React.Fragment, null,
                    h('div', { className: 'rounded-[10px] bg-[#FAFBFD] border border-[#EEF2F8] px-3 py-2 font-medium text-[#0F172A]' }, listConvert.task.title),
                    h('label', { className: 'flex items-center gap-2.5 cursor-pointer text-[12.5px] text-[#334155]' },
                      h('input', {
                        type: 'checkbox',
                        checked: Boolean(listConvert.removeFromPz),
                        onChange: function (e) {
                          var checked = e.target.checked;
                          setListConvert(function (p) { return Object.assign({}, p, { removeFromPz: checked }); });
                        },
                        className: 'h-4 w-4 rounded accent-[#0022AB] cursor-pointer'
                      }),
                      h('span', null, 'Also remove the original task from planZeal')
                    )
                  ),
              listConvert.error && h('div', { className: 'rounded-[9px] border border-[#FECDD3] bg-[#FFF1F2] px-3 py-2 text-[12px] text-[#BE123C]' }, listConvert.error)
            ),
            h('div', { className: 'flex items-center justify-end gap-2 border-t border-[#EEF2F8] bg-[#FAFBFD] px-5 py-3' },
              h('button', {
                type: 'button',
                disabled: listConvert.busy,
                onClick: function () { setListConvert(null); },
                className: 'rounded-full border border-[#D4DFEE] bg-white px-4 py-1.5 text-[12px] font-medium text-[#475569] cursor-pointer'
              }, 'Cancel'),
              h('button', {
                type: 'submit',
                disabled: listConvert.busy,
                className: 'rounded-full bg-[#0022AB] px-5 py-1.5 text-[12px] font-semibold text-white hover:bg-[#00187A] disabled:opacity-50 cursor-pointer'
              }, listConvert.busy ? 'Saving...' : (isSwitchLocal ? 'Save Type' : 'Convert to Local'))
            )
          )
        );
        return (ReactDOM && ReactDOM.createPortal && document.body) ? ReactDOM.createPortal(overlay, document.body) : overlay;
      })()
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
      var pLocal = api.localTaskList ? api.localTaskList().catch(function () { return { data: [] }; }) : Promise.resolve({ data: [] });
      var pPz = api.pzListTasks ? api.pzListTasks('all').catch(function () { return { data: [] }; }) : Promise.resolve({ data: [] });
      var pAssigned = api.pzListAssigned ? api.pzListAssigned().catch(function () { return { data: [] }; }) : Promise.resolve({ data: [] });
      var pProg = api.taskProgressList ? api.taskProgressList().catch(function () { return { progressMap: {} }; }) : Promise.resolve({ progressMap: {} });
      var pLinks = api.taskLinksList ? api.taskLinksList().catch(function () { return { linksMap: {} }; }) : Promise.resolve({ linksMap: {} });
      Promise.all([pLocal, pPz, pAssigned, pProg, pLinks]).then(function (res) {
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
      var isAssignedTask = Boolean(task.__assigned || task.sourceAssignedId);
      var leader = String(task.leaderName || task.assignerName || (task.originalAssigned && task.originalAssigned.leaderName) || '').trim();
      var qInfo = QUADRANT_MAP[task.quadrant] || QUADRANTS[3];
      var dl = formatDeadline(task.deadline);
      var badges = isDone ? [] : getWaitingBadges(task);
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
      var parentTask = task.parentId ? tasks.find(function (t) { return t.id === task.parentId; }) : null;
      var entries = progressMap[task.id] || [];
      var links = linksMap[task.id] || {};
      var linkedDemandIds = Array.isArray(links.linkedDemandIds) ? links.linkedDemandIds : (Array.isArray(task.linkedDemandIds) ? task.linkedDemandIds : []);
      var linkedSpecs = linkedDemandIds.map(function (did) {
        return items.find(function (it) { return it && String(it.id) === String(did); });
      }).filter(Boolean);
      var linkedVersions = Array.isArray(links.linkedVersions) ? links.linkedVersions.filter(function (v) { return v && (v.id || v.versionNo); }) : [];

      var section = function (label, content) {
        return h('div', { className: 'space-y-1.5' },
          h('div', { className: 'text-[11px] font-semibold uppercase tracking-wider text-[#94A3B8]' }, label),
          content
        );
      };

      return h('div', { className: 'space-y-5' },
        h('div', { className: 'flex flex-wrap items-center gap-1.5' },
          isAssignedTask && h('span', {
            className: 'rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-2.5 py-0.5 text-[11px] font-semibold text-[#B45309]'
          }, tr('Assigned', '领导指派') + (leader ? (' · ' + leader) : '')),
          h('span', {
            className: 'rounded-full border px-2.5 py-0.5 text-[11px] font-semibold',
            style: { backgroundColor: qInfo.bg, color: qInfo.color, borderColor: qInfo.border }
          }, tr(qInfo.label, ({ q1: 'Q1 紧急重要', q2: 'Q2 重要', q3: 'Q3 紧急', q4: 'Q4 一般' })[qInfo.short] || qInfo.label)),
          isDone && h('span', { className: 'rounded-full bg-[#ECFDF5] px-2.5 py-0.5 text-[11px] font-semibold text-[#047857]' }, tr('Done', '已完成')),
          dl && h('span', {
            className: 'rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tabular-nums ' + (dl.overdue ? 'border-[#FECDD3] bg-[#FFF1F2] text-[#BE123C]' : 'border-[#E2E8F0] bg-white text-[#475569]')
          }, (dl.overdue ? tr('Overdue ', '逾期 ') : tr('Due ', '截止 ')) + dl.text),
          badges.map(function (b, i) {
            return h('span', { key: 'b' + i, className: 'rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-2.5 py-0.5 text-[11px] font-semibold text-[#B45309]' }, b);
          })
        ),
        h('h2', { className: 'text-[21px] font-bold leading-snug tracking-[-0.02em] text-[#0F172A]' + (isDone ? ' line-through opacity-70' : '') }, task.title || tr('Untitled Task', '未命名任务')),
        parentTask && h('div', { className: 'text-[12px] text-[#64748B]' }, tr('Sub-task of: ', '所属父任务：'), h('button', { type: 'button', onClick: function () { setActiveId(parentTask.id); }, className: 'font-semibold text-[#0022AB] hover:underline cursor-pointer' }, parentTask.title)),

        task.assignerComment && section(tr('Assigner Note', '指派说明'), h('div', { className: 'whitespace-pre-wrap rounded-[12px] border border-[#FDE68A] bg-[#FFFBEB]/60 px-4 py-3 text-[13px] leading-relaxed text-[#92400E]' }, task.assignerComment)),

        task.description && section(tr('Notes', '备注'), h('div', { className: 'whitespace-pre-wrap rounded-[12px] border border-[#E7EDF6] bg-white px-4 py-3 text-[13px] leading-relaxed text-[#1E293B]' }, task.description)),

        blockNote && section(isBlocker ? tr('Blocker', '\u5361\u70b9') : tr('Waiting On', '\u7b49\u5f85\u4ed6\u4eba'),
          h('div', {
            className: 'rounded-[12px] border px-4 py-3 text-[13px] leading-relaxed ' + (isBlocker ? 'border-[#FED7AA] bg-[#FFF7ED] text-[#7C2D12]' : 'border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]')
          }, blockNote)
        ),

        stakeList.length > 0 && section(tr('People', '\u5bf9\u63a5\u4eba'),
          h('div', { className: 'flex flex-wrap gap-1.5' },
            stakeList.map(function (p) { return h('span', { key: p, className: 'rounded-full border border-[#E2E8F0] bg-white px-2.5 py-0.5 text-[11.5px] font-medium text-[#334155]' }, p); })
          )
        ),

        childTasks.length > 0 && section(tr('Sub-tasks', '\u5b50\u4efb\u52a1') + ' (' + childTasks.filter(function (c) { return c.status === 'done'; }).length + '/' + childTasks.length + ')',
          h('div', { className: 'divide-y divide-[#F1F5F9] overflow-hidden rounded-[12px] border border-[#E5ECF8] bg-white' },
            childTasks.map(function (c) {
              return h('button', {
                key: c.id,
                type: 'button',
                onClick: function () { setActiveId(c.id); },
                className: 'flex w-full items-center gap-2 px-3.5 py-2 text-left text-[12.5px] hover:bg-[#F8FAFF] cursor-pointer'
              },
                h('span', { className: c.status === 'done' ? 'text-[#10B981]' : 'text-[#CBD5E1]' }, c.status === 'done' ? '\u2713' : '\u25cb'),
                h('span', { className: 'truncate ' + (c.status === 'done' ? 'text-[#94A3B8] line-through' : 'text-[#0F172A]') }, c.title)
              );
            })
          )
        ),

        (linkedSpecs.length > 0 || linkedVersions.length > 0) && section(tr('Linked', '\u5173\u8054\u9700\u6c42 / \u7248\u672c'),
          h('div', { className: 'flex flex-wrap gap-1.5' },
            linkedVersions.map(function (v, i) {
              var label = v.versionNo || v.id;
              return h('button', { key: 'v' + i, type: 'button', onClick: function () { onOpenVersion(label); }, className: 'rounded-full border border-[#C7D7FE] bg-[#EEF3FE] px-2.5 py-0.5 text-[11.5px] font-semibold text-[#0022AB] hover:bg-[#E0E9FE] cursor-pointer' }, label);
            }),
            linkedSpecs.map(function (sp) {
              return h('button', { key: 's' + sp.id, type: 'button', onClick: function () { onOpenItem(sp); }, className: 'max-w-[320px] truncate rounded-full border border-[#E2E8F0] bg-white px-2.5 py-0.5 text-[11.5px] font-medium text-[#334155] hover:border-[#0022AB]/40 hover:text-[#0022AB] cursor-pointer' }, sp.title || 'Untitled');
            })
          )
        ),

        section(tr('Progress Updates', '\u8fdb\u5c55\u8bb0\u5f55') + (entries.length ? ' \u00b7 ' + entries.length : ''),
          entries.length === 0
            ? h('div', { className: 'text-[12.5px] text-[#94A3B8]' }, tr('No progress updates yet.', '\u6682\u65e0\u8fdb\u5c55\u8bb0\u5f55'))
            : h('div', { className: 'space-y-2' },
                entries.slice(0, 8).map(function (entry, idx) {
                  return h('div', { key: entry.id || idx, className: 'rounded-[12px] border px-3.5 py-2.5 ' + (idx === 0 ? 'border-[#C7D7FE] bg-[#EEF3FE]/55' : 'border-[#EEF2F8] bg-[#FAFBFD]') },
                    h('div', { className: 'whitespace-pre-wrap break-words text-[13px] leading-relaxed text-[#1E293B]' }, entry.text),
                    h('div', { className: 'mt-1 text-[11px] text-[#94A3B8] tabular-nums' }, formatDateTime(entry.createdAt))
                  );
                })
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
        className: 'relative flex max-h-[86vh] w-full max-w-[720px] flex-col overflow-hidden rounded-[22px] border border-[#CBD6EA] bg-[#F5F7FC] shadow-[0_28px_80px_rgba(15,23,42,0.24)]'
      },
        h('div', { className: 'flex items-center justify-between gap-3 border-b border-[#E4EAF5] bg-white px-6 py-3' },
          h('span', { className: 'rounded-full bg-[#EEF3FE] px-2.5 py-0.5 text-[11px] font-semibold text-[#0022AB]' }, tr('Task Preview', '\u4efb\u52a1\u9884\u89c8')),
          h('div', { className: 'flex items-center gap-2' },
            onOpenDetails && task && h('button', {
              type: 'button',
              onClick: function () { onOpenDetails(task); },
              className: 'inline-flex h-[28px] items-center rounded-full bg-[#0022AB] px-3.5 text-[11.5px] font-semibold text-white shadow-[0_3px_10px_rgba(0,34,171,0.2)] hover:bg-[#00187A] cursor-pointer'
            }, tr('Open Details \u2192', '\u8fdb\u5165\u8be6\u60c5 \u2192')),
            h('button', {
              type: 'button',
              onClick: onClose,
              className: 'flex h-7 w-7 items-center justify-center rounded-full text-[16px] text-[#94A3B8] hover:bg-[#F1F5F9] hover:text-[#0F172A] cursor-pointer'
            }, '\u00d7')
          )
        ),
        h('div', { className: 'flex-1 overflow-y-auto px-6 py-5' }, renderBody())
      )
    );

    return (ReactDOM && ReactDOM.createPortal && document.body)
      ? ReactDOM.createPortal(overlay, document.body)
      : overlay;
  }

  window.TaskDetailModal = TaskDetailModal;
  window.TaskView = TaskView;
})();
