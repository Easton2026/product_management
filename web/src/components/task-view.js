(function () {
  var React = window.React;
  var ReactDOM = window.ReactDOM;
  if (!React || !ReactDOM) return;
  var h = React.createElement;
  var useState = React.useState;
  var useEffect = React.useEffect;
  var useMemo = React.useMemo;

  var QUADRANTS = [
    { key: 'urgent_important', short: 'q1', label: '紧急且重要', dot: '#E11D48', bg: '#FFF1F2', color: '#BE123C', border: '#FECDD3' },
    { key: 'important_not_urgent', short: 'q2', label: '重要不紧急', dot: '#0022AB', bg: '#EEF3FE', color: '#0022AB', border: '#C7D7FE' },
    { key: 'urgent_not_important', short: 'q3', label: '紧急不重要', dot: '#D97706', bg: '#FFFBEB', color: '#B45309', border: '#FDE68A' },
    { key: 'not_urgent_not_important', short: 'q4', label: '常规事项', dot: '#64748B', bg: '#F1F5F9', color: '#475569', border: '#CBD5E1' }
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
        var s = String(r || '').toLowerCase();
        if (s.indexOf('confirm') >= 0 || s.indexOf('确认') >= 0) badges.push('等确认');
        else if (s.indexOf('approval') >= 0 || s.indexOf('审批') >= 0) badges.push('等审批');
        else if (r) badges.push(String(r));
      });
    }
    if (Number(t.meetingStage) === 1) badges.push('待约会');
    else if (Number(t.meetingStage) === 2) badges.push('已约会');
    if (Number(t.materialsPending) === 1) badges.push('待收材料');
    return badges;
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

    return h('div', { className: 'space-y-2 border-t border-[#F1F5F9] pt-3.5' },
      h('div', { className: 'flex items-center justify-between' },
        h('span', { className: 'text-[11.5px] font-semibold text-[#0F172A]' }, '最新进度（本地）' + (entries.length ? (' · ' + entries.length) : '')),
        h('span', { className: 'text-[10.5px] text-[#94A3B8]' }, '仅存本地，同步至周报')
      ),
      h('form', { onSubmit: submit, className: 'flex items-center gap-1.5' },
        h('input', {
          type: 'text',
          value: draft,
          disabled: submitting,
          onChange: function (e) { setDraft(e.target.value); },
          placeholder: '补充最新进度，回车保存...',
          className: 'h-8 flex-1 rounded-[9px] border border-[#DCE4F2] bg-white px-2.5 text-[12px] text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#0022AB] focus:outline-none'
        }),
        h('button', {
          type: 'submit',
          disabled: submitting || !draft.trim(),
          className: 'h-8 rounded-[9px] bg-[#0022AB] px-3 text-[11.5px] font-semibold text-white hover:bg-[#00187A] disabled:opacity-40'
        }, '记录')
      ),
      entries.length > 0 && h('div', { className: 'space-y-1.5 max-h-[180px] overflow-y-auto pt-0.5' },
        entries.map(function (entry, idx) {
          var dt = formatDateTime(entry.createdAt);
          return h('div', {
            key: entry.id || idx,
            className: 'group flex items-start justify-between gap-2 rounded-[10px] border px-3 py-2 ' + (
              idx === 0 ? 'border-[#C7D7FE] bg-[#EEF3FE]/55' : 'border-[#F1F5F9] bg-[#FAFBFD]'
            )
          },
            h('div', { className: 'min-w-0 flex-1' },
              h('div', { className: 'text-[12.5px] leading-relaxed text-[#1E293B] whitespace-pre-wrap break-words' }, entry.text),
              dt && h('div', { className: 'mt-0.5 text-[10.5px] text-[#94A3B8]' }, dt)
            ),
            onRemove && h('button', {
              type: 'button',
              title: '删除此条进度',
              onClick: function () { onRemove(taskId, entry.id); },
              className: 'opacity-0 group-hover:opacity-100 shrink-0 px-1 text-[12px] text-[#94A3B8] hover:text-[#DC2626] transition'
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

    var _title = useState(task.title || '');
    var title = _title[0], setTitle = _title[1];

    var _desc = useState(task.description || '');
    var desc = _desc[0], setDesc = _desc[1];

    var _deadline = useState(task.deadline ? String(task.deadline).slice(0, 10) : '');
    var deadline = _deadline[0], setDeadline = _deadline[1];

    var _stakeholders = useState(Array.isArray(task.stakeholders) ? task.stakeholders.join('、') : '');
    var stakeholders = _stakeholders[0], setStakeholders = _stakeholders[1];

    var _newStep = useState('');
    var newStep = _newStep[0], setNewStep = _newStep[1];

    var _confirmDel = useState(false);
    var confirmDel = _confirmDel[0], setConfirmDel = _confirmDel[1];

    useEffect(function () {
      setTitle(task.title || '');
      setDesc(task.description || '');
      setDeadline(task.deadline ? String(task.deadline).slice(0, 10) : '');
      setStakeholders(Array.isArray(task.stakeholders) ? task.stakeholders.join('、') : '');
      setConfirmDel(false);
    }, [task.id, task.updatedAt]);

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

    var steps = Array.isArray(task.steps) ? task.steps : [];

    return h('aside', {
      className: 'rounded-[20px] border border-[#E2E8F0] bg-white p-5 shadow-[0_8px_28px_rgba(15,23,42,0.05)] space-y-5 self-start sticky top-4'
    },
      // Inspector Header
      h('div', { className: 'flex items-center justify-between border-b border-[#F1F5F9] pb-3' },
        h('button', {
          type: 'button',
          onClick: function () { onToggleDone(task, !isDone); },
          className: 'inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[12px] font-semibold transition ' + (
            isDone
              ? 'border-[#A7F3D0] bg-[#ECFDF5] text-[#059669]'
              : 'border-[#DCE4F2] bg-[#F8FAFC] text-[#334155] hover:border-[#0022AB] hover:text-[#0022AB]'
          )
        }, isDone ? '✓ 已完成（点击重开）' : '○ 标记完成'),
        h('button', {
          type: 'button',
          onClick: onClose,
          className: 'flex h-7 w-7 items-center justify-center rounded-full text-[#94A3B8] hover:bg-[#F1F5F9] hover:text-[#0F172A]'
        }, '×')
      ),

      // Title & Description
      h('div', { className: 'space-y-2.5' },
        h('input', {
          type: 'text',
          value: title,
          onChange: function (e) { setTitle(e.target.value); },
          onBlur: function () {
            if (title.trim() && title.trim() !== task.title) {
              onEdit({ id: task.id, title: title.trim() });
            }
          },
          className: 'w-full rounded-[10px] border border-transparent bg-transparent px-1 py-0.5 text-[15.5px] font-semibold text-[#0F172A] hover:border-[#E2E8F0] focus:border-[#0022AB] focus:bg-white focus:outline-none'
        }),
        h('textarea', {
          value: desc,
          rows: 3,
          placeholder: '添加任务说明或上下文...',
          onChange: function (e) { setDesc(e.target.value); },
          onBlur: function () {
            if (desc !== (task.description || '')) {
              onEdit({ id: task.id, description: desc });
            }
          },
          className: 'w-full resize-none rounded-[10px] border border-[#E2E8F0] bg-[#F8FAFC] px-3 py-2 text-[12.5px] leading-relaxed text-[#334155] placeholder:text-[#94A3B8] focus:border-[#0022AB] focus:bg-white focus:outline-none'
        })
      ),

      // Quadrant selector
      h('div', { className: 'space-y-1.5' },
        h('div', { className: 'text-[11.5px] font-semibold text-[#64748B]' }, '优先级象限'),
        h('div', { className: 'grid grid-cols-2 gap-1.5' },
          QUADRANTS.map(function (q) {
            var active = task.quadrant === q.key;
            return h('button', {
              key: q.key,
              type: 'button',
              onClick: function () { if (!active) onMoveQuadrant(task.id, q.short); },
              style: active ? { background: q.bg, color: q.color, borderColor: q.border } : undefined,
              className: 'flex items-center gap-1.5 rounded-[10px] border px-2.5 py-1.5 text-[12px] font-medium transition ' + (
                active ? 'font-semibold' : 'border-[#E2E8F0] bg-white text-[#475569] hover:bg-[#F8FAFC]'
              )
            },
              h('span', { style: { background: q.dot }, className: 'h-2 w-2 rounded-full shrink-0' }),
              h('span', null, q.label)
            );
          })
        )
      ),

      // Deadline & Stakeholders
      h('div', { className: 'grid grid-cols-2 gap-3' },
        h('div', { className: 'space-y-1' },
          h('div', { className: 'text-[11.5px] font-semibold text-[#64748B]' }, '截止日期'),
          window.KorinDateInput
            ? h(window.KorinDateInput, {
                value: deadline,
                placeholder: '请选择',
                onChange: function (val) {
                  setDeadline(val);
                  onEdit({ id: task.id, deadline: val });
                }
              })
            : h('input', {
                type: 'date',
                value: deadline,
                onChange: function (e) {
                  setDeadline(e.target.value);
                  onEdit({ id: task.id, deadline: e.target.value });
                },
                className: 'w-full rounded-[9px] border border-[#E2E8F0] px-2.5 py-1.5 text-[12px]'
              })
        ),
        h('div', { className: 'space-y-1' },
          h('div', { className: 'text-[11.5px] font-semibold text-[#64748B]' }, '相关人'),
          h('input', {
            type: 'text',
            value: stakeholders,
            placeholder: '如：王总、张三',
            onChange: function (e) { setStakeholders(e.target.value); },
            onBlur: function () {
              var orig = Array.isArray(task.stakeholders) ? task.stakeholders.join('、') : '';
              if (stakeholders !== orig) {
                onEdit({ id: task.id, stakeholders: stakeholders.replace(/、/g, ',') });
              }
            },
            className: 'h-[34px] w-full rounded-[9px] border border-[#E2E8F0] bg-white px-2.5 text-[12px] text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#0022AB] focus:outline-none'
          })
        )
      ),

      // Waiting / Blocking states
      !isDone && h('div', { className: 'space-y-1.5' },
        h('div', { className: 'text-[11.5px] font-semibold text-[#64748B]' }, '等待与阻塞'),
        h('div', { className: 'flex flex-wrap gap-1.5' },
          h('button', {
            type: 'button',
            onClick: function () { toggleBlockReason('confirm'); },
            className: 'rounded-full border px-2.5 py-1 text-[11.5px] font-medium transition ' + (
              blockedSet.confirm ? 'border-[#FDE68A] bg-[#FFFBEB] text-[#B45309]' : 'border-[#E2E8F0] bg-white text-[#64748B] hover:border-[#CBD5E1]'
            )
          }, '等对方确认'),
          h('button', {
            type: 'button',
            onClick: function () { toggleBlockReason('approval'); },
            className: 'rounded-full border px-2.5 py-1 text-[11.5px] font-medium transition ' + (
              blockedSet.approval ? 'border-[#FECDD3] bg-[#FFF1F2] text-[#BE123C]' : 'border-[#E2E8F0] bg-white text-[#64748B] hover:border-[#CBD5E1]'
            )
          }, '等审批签核'),
          h('button', {
            type: 'button',
            onClick: function () {
              var nextStage = Number(task.meetingStage) === 1 ? 'scheduled' : (Number(task.meetingStage) === 2 ? 'none' : 'pending');
              onSetMeeting(task.id, nextStage);
            },
            className: 'rounded-full border px-2.5 py-1 text-[11.5px] font-medium transition ' + (
              Number(task.meetingStage) === 1
                ? 'border-[#C7D7FE] bg-[#EEF3FE] text-[#0022AB]'
                : Number(task.meetingStage) === 2
                  ? 'border-[#A7F3D0] bg-[#ECFDF5] text-[#059669]'
                  : 'border-[#E2E8F0] bg-white text-[#64748B] hover:border-[#CBD5E1]'
            )
          }, Number(task.meetingStage) === 1 ? '待约会议' : (Number(task.meetingStage) === 2 ? '已约会议' : '约会议')),
          h('button', {
            type: 'button',
            onClick: function () {
              var nextState = Number(task.materialsPending) === 1 ? 'received' : 'pending';
              onSetMaterials(task.id, nextState);
            },
            className: 'rounded-full border px-2.5 py-1 text-[11.5px] font-medium transition ' + (
              Number(task.materialsPending) === 1 ? 'border-[#FED7AA] bg-[#FFF7ED] text-[#C2410C]' : 'border-[#E2E8F0] bg-white text-[#64748B] hover:border-[#CBD5E1]'
            )
          }, Number(task.materialsPending) === 1 ? '待收材料' : '收材料')
        )
      ),

      // Sub-steps checklist
      h('div', { className: 'space-y-2' },
        h('div', { className: 'flex items-center justify-between' },
          h('span', { className: 'text-[11.5px] font-semibold text-[#64748B]' }, '执行步骤' + (steps.length ? (' (' + steps.filter(function (s) { return s.done || s.completed; }).length + '/' + steps.length + ')') : ''))
        ),
        steps.length > 0 && h('div', { className: 'space-y-1.5' },
          steps.map(function (st, idx) {
            var stepDone = Boolean(st.done || st.completed);
            return h('div', { key: st.id || idx, className: 'group flex items-center justify-between gap-2 rounded-[9px] bg-[#F8FAFC] px-2.5 py-1.5' },
              h('label', { className: 'flex items-center gap-2 min-w-0 flex-1 cursor-pointer' },
                h('input', {
                  type: 'checkbox',
                  checked: stepDone,
                  onChange: function () { onStepAction({ id: task.id, action: stepDone ? 'undo' : 'done', n: idx + 1 }); },
                  className: 'h-3.5 w-3.5 rounded accent-[#0022AB]'
                }),
                h('span', { className: 'truncate text-[12.5px] ' + (stepDone ? 'line-through text-[#94A3B8]' : 'text-[#334155]') }, st.title || st.text || '')
              ),
              h('button', {
                type: 'button',
                onClick: function () { onStepAction({ id: task.id, action: 'rm', n: idx + 1 }); },
                className: 'opacity-0 group-hover:opacity-100 text-[12px] text-[#94A3B8] hover:text-[#DC2626] px-1'
              }, '×')
            );
          })
        ),
        h('form', {
          onSubmit: function (e) {
            e.preventDefault();
            if (!newStep.trim()) return;
            onStepAction({ id: task.id, action: 'add', title: newStep.trim() });
            setNewStep('');
          },
          className: 'flex items-center gap-1.5'
        },
          h('input', {
            type: 'text',
            value: newStep,
            onChange: function (e) { setNewStep(e.target.value); },
            placeholder: '+ 添加子步骤，回车保存',
            className: 'h-8 flex-1 rounded-[9px] border border-[#E2E8F0] bg-white px-2.5 text-[12px] text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#0022AB] focus:outline-none'
          })
        )
      ),

      // Local progress timeline
      h(LocalProgressSection, {
        taskId: task.id,
        entries: progressEntries,
        onAdd: onAddProgress,
        onRemove: onRemoveProgress
      }),

      // OKR tag & Delete footer
      h('div', { className: 'flex items-center justify-between border-t border-[#F1F5F9] pt-3' },
        task.okrName
          ? h('span', { className: 'rounded-full bg-[#EEF3FE] px-2.5 py-0.5 text-[11px] font-medium text-[#0022AB] truncate max-w-[180px]' }, 'OKR · ' + task.okrName)
          : h('span', { className: 'text-[11px] text-[#94A3B8]' }, task.__source === 'local' ? '本地自建任务' : 'planZeal 同步'),
        !confirmDel
          ? h('button', {
              type: 'button',
              onClick: function () { setConfirmDel(true); },
              className: 'text-[12px] text-[#94A3B8] hover:text-[#DC2626] transition'
            }, '删除任务')
          : h('div', { className: 'flex items-center gap-1.5' },
              h('button', {
                type: 'button',
                onClick: function () { onRemove(task.id); },
                className: 'rounded-md bg-[#DC2626] px-2.5 py-1 text-[11.5px] font-semibold text-white hover:bg-[#B91C1C]'
              }, '确认删除'),
              h('button', {
                type: 'button',
                onClick: function () { setConfirmDel(false); },
                className: 'rounded-md px-2 py-1 text-[11.5px] text-[#64748B] hover:bg-[#F1F5F9]'
              }, '取消')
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

  function AssignedTaskInspector(props) {
    var task = props.task;
    var progressEntries = props.progressEntries || [];
    var onAddProgress = props.onAddProgress;
    var onRemoveProgress = props.onRemoveProgress;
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
      // Header
      h('div', { className: 'flex items-center justify-between border-b border-[#FEF3C7] pb-3' },
        h('div', { className: 'flex items-center gap-2' },
          h('span', { className: 'rounded-full bg-[#FFFBEB] border border-[#FDE68A] px-2.5 py-0.5 text-[11.5px] font-semibold text-[#B45309]' },
            '主管指派' + (task.leaderName ? (' · ' + task.leaderName) : '')
          ),
          h('span', { className: 'text-[11px] text-[#94A3B8]' }, '只读')
        ),
        h('button', {
          type: 'button',
          onClick: onClose,
          className: 'flex h-7 w-7 items-center justify-center rounded-full text-[#94A3B8] hover:bg-[#F1F5F9] hover:text-[#0F172A]'
        }, '×')
      ),

      // Title & full description
      h('div', { className: 'space-y-2' },
        h('h3', { className: 'text-[15.5px] font-semibold leading-snug text-[#0F172A]' }, task.title),
        task.description && h('div', {
          className: 'whitespace-pre-wrap rounded-[12px] border border-[#F1F5F9] bg-[#FAFBFD] px-3.5 py-2.5 text-[12.5px] leading-relaxed text-[#475569]'
        }, task.description)
      ),

      // Full metadata grid
      h('div', { className: 'grid grid-cols-2 gap-2.5 text-[12px]' },
        h('div', { className: 'rounded-[11px] border border-[#F1F5F9] bg-[#F8FAFC] px-3 py-2' },
          h('div', { className: 'text-[10.5px] text-[#94A3B8]' }, '优先级象限'),
          h('div', { className: 'mt-1 flex items-center gap-1.5 font-semibold text-[#0F172A]' },
            h('span', { style: { background: qInfo.dot }, className: 'h-2 w-2 rounded-full' }),
            h('span', null, qInfo.label)
          )
        ),
        h('div', { className: 'rounded-[11px] border border-[#F1F5F9] bg-[#F8FAFC] px-3 py-2' },
          h('div', { className: 'text-[10.5px] text-[#94A3B8]' }, '截止日期'),
          h('div', { className: 'mt-1 font-semibold ' + (dl && dl.overdue ? 'text-[#BE123C]' : 'text-[#0F172A]') },
            task.deadline ? String(task.deadline).slice(0, 10) : '未设置'
          )
        ),
        h('div', { className: 'rounded-[11px] border border-[#F1F5F9] bg-[#F8FAFC] px-3 py-2' },
          h('div', { className: 'text-[10.5px] text-[#94A3B8]' }, '评分 / 紧急 / 重要'),
          h('div', { className: 'mt-1 font-semibold text-[#0F172A]' },
            (task.priorityScore != null ? task.priorityScore + '分' : '-') +
            ' · 紧' + (task.urgency != null ? task.urgency : '-') +
            ' · 重' + (task.importance != null ? task.importance : '-')
          )
        ),
        h('div', { className: 'rounded-[11px] border border-[#F1F5F9] bg-[#F8FAFC] px-3 py-2' },
          h('div', { className: 'text-[10.5px] text-[#94A3B8]' }, '指派时间'),
          h('div', { className: 'mt-1 font-medium text-[#334155]' }, formatDateTime(task.assignedAt) || '-')
        )
      ),

      // Full Steps list with estimated hours
      h('div', { className: 'space-y-2' },
        h('div', { className: 'flex items-center justify-between text-[11.5px] font-semibold text-[#64748B]' },
          h('span', null, '执行步骤 (' + doneSteps + '/' + steps.length + ')'),
          totalHours > 0 && h('span', { className: 'font-medium text-[#94A3B8]' }, '预计共 ' + totalHours + 'h')
        ),
        steps.length === 0
          ? h('div', { className: 'text-[12px] text-[#94A3B8]' }, '暂无拆分步骤')
          : h('div', { className: 'space-y-1.5' },
              steps.map(function (st, idx) {
                var stepDone = Boolean(st.done || st.completed);
                return h('div', {
                  key: st.id || idx,
                  className: 'flex items-start justify-between gap-2 rounded-[10px] border border-[#F1F5F9] bg-[#FAFBFD] px-3 py-2'
                },
                  h('div', { className: 'flex items-start gap-2 min-w-0 flex-1' },
                    h('span', {
                      className: 'mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[10px] font-bold ' + (
                        stepDone ? 'bg-[#059669] text-white' : 'border border-[#CBD5E1] bg-white text-[#94A3B8]'
                      )
                    }, stepDone ? '✓' : String(idx + 1)),
                    h('span', { className: 'text-[12.5px] leading-relaxed ' + (stepDone ? 'line-through text-[#94A3B8]' : 'text-[#334155]') }, st.title || st.text || '')
                  ),
                  st.estimatedHours != null && h('span', { className: 'shrink-0 rounded-full bg-[#EEF3FE] px-2 py-0.5 text-[10.5px] font-semibold text-[#0022AB]' }, st.estimatedHours + 'h')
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

      h('div', { className: 'border-t border-[#F1F5F9] pt-2.5 text-[11px] text-[#94A3B8]' },
        '任务主体由主管（' + (task.leaderName || '团队主管') + '）在 planZeal 中维护；上方「最新进度」保存在本地'
      )
    );
  }

  function TaskView() {
    var api = window.CoreStudioDesktopApi;

    var _tasks = useState([]);
    var tasks = _tasks[0], setTasks = _tasks[1];

    var _assigned = useState([]);
    var assigned = _assigned[0], setAssigned = _assigned[1];

    var _progressMap = useState({});
    var progressMap = _progressMap[0], setProgressMap = _progressMap[1];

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

    var _adding = useState(false);
    var adding = _adding[0], setAdding = _adding[1];

    var _selectedId = useState('');
    var selectedId = _selectedId[0], setSelectedId = _selectedId[1];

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
        api.taskProgressList ? api.taskProgressList().catch(function () { return { progressMap: {} }; }) : Promise.resolve({ progressMap: {} })
      ]).then(function (results) {
        var localList = (results[0] && Array.isArray(results[0].data)) ? results[0].data.map(function (t) {
          return Object.assign({}, t, { __source: 'local' });
        }) : [];
        var pzList = (results[1] && Array.isArray(results[1].data)) ? results[1].data.map(function (t) {
          return Object.assign({}, t, { __source: 'pz' });
        }) : [];
        var assignedList = (results[2] && Array.isArray(results[2].data)) ? results[2].data.map(function (t) {
          return Object.assign({}, t, { __assigned: true, __source: 'assigned' });
        }) : [];
        var pMap = (results[3] && results[3].progressMap && typeof results[3].progressMap === 'object') ? results[3].progressMap : {};
        setTasks(localList.concat(pzList));
        setAssigned(assignedList);
        setProgressMap(pMap);
        setLoading(false);
      }).catch(function (err) {
        setLoading(false);
        setError((err && err.message) || '读取任务失败');
      });
    };

    useEffect(function () {
      loadTasks(false);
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
          showToast('已由 AI 解析并创建任务');
        } else if (res && res.aiError) {
          showToast('已创建任务（AI 未生效：' + res.aiError + '）');
        } else {
          showToast('已创建本地任务（请 Cmd + Q 重启 DSH 激活 AI 解析）');
        }
        loadTasks(true);
      }).catch(function (err) {
        setAdding(false);
        showToast((err && err.message) || '添加失败');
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
        showToast(nextDone ? '已完成任务' : '已重新打开任务');
        loadTasks(true);
      }).catch(function (err) {
        showToast((err && err.message) || '状态更新失败');
        loadTasks(true);
      });
    };

    var handleMoveQuadrant = function (id, qShort) {
      var fn = isLocalTaskId(id) ? api.localTaskMove : api.pzMoveTask;
      fn(id, qShort).then(function () {
        showToast('已调整优先级象限');
        loadTasks(true);
      }).catch(function (err) { showToast((err && err.message) || '调整失败'); });
    };

    var handleEdit = function (payload) {
      var fn = isLocalTaskId(payload && payload.id) ? api.localTaskEdit : api.pzEditTask;
      fn(payload).then(function () {
        loadTasks(true);
      }).catch(function (err) { showToast((err && err.message) || '保存失败'); });
    };

    var handleSetBlock = function (id, reasons) {
      var fn = isLocalTaskId(id) ? api.localTaskBlock : api.pzBlockTask;
      fn(id, reasons).then(function () {
        loadTasks(true);
      }).catch(function (err) { showToast((err && err.message) || '更新阻塞失败'); });
    };

    var handleSetMeeting = function (id, stage) {
      var fn = isLocalTaskId(id) ? api.localTaskMeeting : api.pzMeetingTask;
      fn(id, stage).then(function () {
        loadTasks(true);
      }).catch(function (err) { showToast((err && err.message) || '更新会议状态失败'); });
    };

    var handleSetMaterials = function (id, state) {
      var fn = isLocalTaskId(id) ? api.localTaskMaterials : api.pzMaterialsTask;
      fn(id, state).then(function () {
        loadTasks(true);
      }).catch(function (err) { showToast((err && err.message) || '更新材料状态失败'); });
    };

    var handleStepAction = function (payload) {
      var fn = isLocalTaskId(payload && payload.id) ? api.localTaskStep : api.pzStepTask;
      fn(payload).then(function () {
        loadTasks(true);
      }).catch(function (err) { showToast((err && err.message) || '步骤更新失败'); });
    };

    var handleRemove = function (id) {
      var fn = isLocalTaskId(id) ? api.localTaskRemove : api.pzRemoveTask;
      fn(id).then(function () {
        setSelectedId('');
        showToast('已删除任务');
        loadTasks(true);
      }).catch(function (err) { showToast((err && err.message) || '删除失败'); });
    };

    var handleAddProgress = function (taskId, text) {
      if (!api || !api.taskProgressAdd) {
        showToast('请先重启 DSH（Cmd + Q）以启用本地进度接口');
        return Promise.resolve();
      }
      return api.taskProgressAdd(taskId, text).then(function (res) {
        if (res && res.progressMap) setProgressMap(res.progressMap);
        showToast('已记录最新进度');
      }).catch(function (err) {
        showToast((err && err.message) || '记录进度失败');
      });
    };

    var handleRemoveProgress = function (taskId, entryId) {
      if (!api || !api.taskProgressRemove) return;
      api.taskProgressRemove(taskId, entryId).then(function (res) {
        if (res && res.progressMap) setProgressMap(res.progressMap);
      }).catch(function (err) {
        showToast((err && err.message) || '删除进度失败');
      });
    };

    var renderTaskRow = function (t) {
      var isAssigned = Boolean(t.__assigned);
      var isDone = !isAssigned && t.status === 'done';
      var isSelected = selectedId === t.id;
      var dl = formatDeadline(t.deadline);
      var badges = isAssigned ? [] : getWaitingBadges(t);
      var steps = Array.isArray(t.steps) ? t.steps : [];
      var doneSteps = steps.filter(function (s) { return s.done || s.completed; }).length;
      var totalHours = steps.reduce(function (sum, s) { return sum + (Number(s.estimatedHours) || 0); }, 0);
      var qInfo = QUADRANT_MAP[t.quadrant] || QUADRANTS[3];
      var progEntries = Array.isArray(progressMap[t.id]) ? progressMap[t.id] : [];
      var latestProg = progEntries[0] || null;

      return h('div', {
        key: t.id,
        onClick: function () { setSelectedId(isSelected ? '' : t.id); },
        className: 'group flex min-h-[64px] items-center justify-between gap-4 px-5 py-4 cursor-pointer transition ' + (
          isSelected ? 'bg-[#EEF3FE]/80' : (isAssigned ? 'hover:bg-[#FFFBEB]/60' : 'hover:bg-[#F8FAFF]')
        )
      },
        h('div', { className: 'flex items-center gap-3 min-w-0 flex-1' },
          isAssigned
            ? h('span', {
                title: '主管指派（只读）',
                className: 'flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border border-[#FDE68A] bg-[#FFFBEB] text-[10px] font-bold text-[#B45309]'
              }, '指')
            : h('button', {
                type: 'button',
                onClick: function (e) {
                  e.stopPropagation();
                  handleToggleDone(t, !isDone);
                },
                title: isDone ? '重新打开' : '标记完成',
                className: 'flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border transition ' + (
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
            h('div', {
              className: 'truncate text-[14px] font-medium ' + (isDone ? 'line-through text-[#94A3B8]' : 'text-[#0F172A] group-hover:text-[#0022AB]')
            }, t.title),
            latestProg && h('div', { className: 'mt-0.5 truncate text-[12px] text-[#64748B]' },
              h('span', { className: 'mr-1.5 text-[11px] font-medium text-[#0022AB]' },
                '进度 ' + (latestProg.createdAt ? String(latestProg.createdAt).slice(5, 10) : '')
              ),
              latestProg.text
            )
          )
        ),
        h('div', { className: 'flex items-center gap-2 shrink-0 text-[11.5px]' },
          isAssigned && h('span', {
            className: 'rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-2 py-0.5 text-[10.5px] font-semibold text-[#B45309]'
          }, '主管指派' + (t.leaderName ? (' · ' + t.leaderName) : '')),
          !isAssigned && t.__source === 'pz' && h('span', {
            className: 'rounded-full border border-[#DCE4F2] bg-[#F8FAFC] px-2 py-0.5 text-[10.5px] font-medium text-[#64748B]'
          }, 'planZeal'),
          !isAssigned && t.__source === 'local' && h('span', {
            className: 'rounded-full border border-[#C7D7FE] bg-[#EEF3FE] px-2 py-0.5 text-[10.5px] font-semibold text-[#0022AB]'
          }, '本地'),
          badges.map(function (b) {
            return h('span', {
              key: b,
              className: 'rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-2 py-0.5 text-[10.5px] font-semibold text-[#B45309]'
            }, b);
          }),
          steps.length > 0 && h('span', { className: 'rounded-full bg-[#F1F5F9] px-2 py-0.5 text-[10.5px] font-medium text-[#475569]' },
            doneSteps + '/' + steps.length + (totalHours > 0 ? (' · ' + totalHours + 'h') : '')
          ),
          t.priorityScore > 0 && isAssigned && h('span', { className: 'hidden sm:inline-block rounded-full bg-[#EEF3FE] px-2 py-0.5 text-[10.5px] font-semibold text-[#0022AB]' }, t.priorityScore + '分'),
          t.okrName && h('span', { className: 'hidden sm:inline-block max-w-[140px] truncate rounded-full bg-[#EEF3FE] px-2 py-0.5 text-[10.5px] font-medium text-[#0022AB]' }, t.okrName),
          Array.isArray(t.stakeholders) && t.stakeholders.length > 0 && h('span', { className: 'hidden md:inline-block text-[#64748B]' }, t.stakeholders.join('、')),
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

    var groupedList = useMemo(function () {
      if (tab === 'assigned') {
        return assigned.length ? [{ key: 'assigned', label: '主管指派（只读）', dot: '#D97706', items: assigned }] : [];
      }
      if (tab !== 'active') {
        return visibleTasks.length ? [{ key: tab, label: tab === 'waiting' ? '等待他人 / 阻塞中' : '已完成', dot: tab === 'waiting' ? '#D97706' : '#059669', items: visibleTasks }] : [];
      }
      var groups = QUADRANTS.map(function (q) {
        return {
          key: q.key,
          label: q.label,
          dot: q.dot,
          items: visibleTasks.filter(function (t) { return (t.quadrant || 'not_urgent_not_important') === q.key; })
        };
      }).filter(function (g) { return g.items.length > 0; });
      if (assigned.length > 0) {
        groups.push({
          key: 'assigned_readonly',
          label: '主管指派（只读）',
          dot: '#D97706',
          items: assigned
        });
      }
      return groups;
    }, [tab, visibleTasks, assigned]);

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
              { key: 'active', label: 'Active', count: activeTasks.length + assigned.length },
              { key: 'assigned', label: 'Assigned', count: assigned.length },
              { key: 'waiting', label: 'Waiting', count: waitingTasks.length },
              { key: 'done', label: 'Done', count: doneTasks.length }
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
              { key: 'list', label: 'List' },
              { key: 'matrix', label: 'Matrix' }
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
          h('button', {
            type: 'button',
            onClick: function () { loadTasks(false); },
            className: 'inline-flex h-[34px] items-center gap-1.5 rounded-full border border-[#D4DFEE] bg-white px-3.5 text-[12px] font-semibold text-[#334155] shadow-[0_2px_6px_rgba(15,23,42,0.03)] transition hover:border-[#0022AB] hover:text-[#0022AB]'
          }, '↻ 同步 planZeal')
        )
      ),

      // Toast
      toast && ReactDOM.createPortal(
        h('div', { className: 'fixed top-5 left-1/2 -translate-x-1/2 z-[1400] rounded-full bg-[#0F172A] px-4 py-2 text-[12.5px] font-medium text-white shadow-lg' }, toast),
        document.body
      ),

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
          placeholder: '输入一句话快速创建本地任务，如：明天下午3点和王总开会讨论预算（回车即刻保存）',
          style: { border: 'none', boxShadow: 'none', outline: 'none', background: 'transparent' },
          className: 'lk-clean-textarea flex-1 bg-transparent text-[13.5px] text-[#0F172A] placeholder:text-[#94A3B8] focus:outline-none focus:ring-0'
        }),
        h('button', {
          type: 'submit',
          disabled: adding || !quickText.trim(),
          className: 'h-[32px] rounded-full bg-[#0022AB] px-4 text-[12px] font-semibold text-white transition hover:bg-[#00187A] disabled:opacity-40'
        }, adding ? '解析中...' : '添加')
      ),

      // Main Content + Optional Right Inspector
      loading
        ? h('div', { className: 'flex h-[320px] items-center justify-center rounded-[20px] border border-[#E2E8F0] bg-white text-[13px] text-[#64748B]' }, '正在同步 planZeal 任务...')
        : error
          ? h('div', { className: 'flex h-[280px] flex-col items-center justify-center gap-3 rounded-[20px] border border-[#FECACA] bg-white px-6 text-center' },
              h('div', { className: 'text-[14px] font-medium text-[#B91C1C]' }, error),
              h('button', {
                type: 'button',
                onClick: function () { loadTasks(false); },
                className: 'rounded-full border border-[#E2E8F0] bg-white px-4 py-1.5 text-[12px] font-medium text-[#334155] hover:bg-[#F8FAFC]'
              }, '重试')
            )
          : h('div', {
              className: selectedTask ? 'grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_380px] gap-5 items-start' : 'space-y-4'
            },
              // Left: List or Matrix
              h('div', { className: 'space-y-4 min-w-0' },
                viewMode === 'matrix'
                  ? h('div', { className: 'grid grid-cols-1 md:grid-cols-2 gap-4' },
                      QUADRANTS.map(function (q) {
                        var qItems = activeTasks.concat(assigned).filter(function (t) { return (t.quadrant || 'not_urgent_not_important') === q.key; });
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
                            ? h('div', { className: 'px-4 py-8 text-center text-[12px] text-[#94A3B8]' }, '暂无任务')
                            : h('div', { className: 'divide-y divide-[#F1F5F9]' }, qItems.map(renderTaskRow))
                        );
                      })
                    )
                  : groupedList.length === 0
                    ? h('div', { className: 'flex h-[280px] flex-col items-center justify-center rounded-[20px] border border-dashed border-[#CBD5E1] bg-white text-center px-6' },
                        h('div', { className: 'text-[14.5px] font-semibold text-[#0F172A]' },
                          tab === 'waiting' ? '当前没有阻塞或等待他人的任务' : (tab === 'done' ? '暂无已完成任务' : '当前没有待办任务')
                        ),
                        h('p', { className: 'mt-1.5 text-[12.5px] text-[#94A3B8]' }, '在上方输入一句话即可快速录入并同步到 planZeal')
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
                          h('div', { className: 'divide-y divide-[#F1F5F9]' }, group.items.map(renderTaskRow))
                        );
                      })
              ),

              // Right: Slide-in Inspector
              selectedTask && (selectedTask.__assigned
                ? h(AssignedTaskInspector, {
                    task: selectedTask,
                    progressEntries: progressMap[selectedTask.id] || [],
                    onAddProgress: handleAddProgress,
                    onRemoveProgress: handleRemoveProgress,
                    onClose: function () { setSelectedId(''); }
                  })
                : h(TaskInspector, {
                    task: selectedTask,
                    progressEntries: progressMap[selectedTask.id] || [],
                    onAddProgress: handleAddProgress,
                    onRemoveProgress: handleRemoveProgress,
                    onClose: function () { setSelectedId(''); },
                    onToggleDone: handleToggleDone,
                    onMoveQuadrant: handleMoveQuadrant,
                    onEdit: handleEdit,
                    onSetBlock: handleSetBlock,
                    onSetMeeting: handleSetMeeting,
                    onSetMaterials: handleSetMaterials,
                    onStepAction: handleStepAction,
                    onRemove: handleRemove
                  }))
            )
    );
  }

  window.TaskView = TaskView;
})();
