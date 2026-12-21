(function () {
  var React = window.React;
  if (!React) return;
  var h = React.createElement;
  var useState = React.useState;
  var useEffect = React.useEffect;
  var useRef = React.useRef;

  function tr(en, zh) {
    return window.KorinI18n ? window.KorinI18n.t(en, zh) : en;
  }

  function getFieldLabel(key) {
    var map = {
      system: tr('System', '归属系统'),
      status: tr('Status', '状态'),
      priority: tr('Priority', '优先级'),
      version: tr('Version', '版本'),
      modules: tr('Modules', '模块'),
      milestone: tr('Milestone', '里程碑'),
      quarter: tr('Quarter', '季度'),
      acceptance_date: tr('UAT Date', 'UAT 时间'),
      planned_launch_date: tr('Release Date', '上线时间'),
      business_side: tr('Stakeholders', '业务方'),
      remark: tr('Blocker', '卡点')
    };
    return map[key] || key;
  }

  function getQuickPrompts() {
    return [
      { label: tr('Milestone Breakdown', '里程碑与卡点统计'), text: tr('Summarize specs count and blockers by system and milestone in a table', '用表格统计一下当前各归属系统、各里程碑分别有多少条需求，以及有哪些卡点') },
      { label: tr('Blocker & Risk Review', '风险与到期梳理'), text: tr('Review all current blockers, high-priority todos, and upcoming due tasks', '帮我梳理当前所有卡点需求、高优先级待办和近期即将到期的任务') },
      { label: tr('Quick Create Spec', '快速创建需求'), text: tr('Help me create a new P1 spec and draft a confirmation plan first', '帮我新建一条需求，优先级 P1，先整理成方案给我确认') }
    ];
  }

  function formatFieldVal(key, val) {
    if (val === undefined || val === null || val === '') return tr('Empty', '空');
    if (key === 'system') return window.KorinSystems ? window.KorinSystems.getSystemMeta(val).label : val;
    if (key === 'status' && window.KorinLabels) return window.KorinLabels.status(val);
    if (key === 'modules') {
      var arr = Array.isArray(val) ? val : [val];
      if (!arr.length) return 'Empty';
      return arr.map(function (m) { return String(m).replace(/^中台\s*[-—–]\s*/, ''); }).join(' / ');
    }
    if (key === 'milestone') return String(val).replace(/^中台\s*-\s*/, '');
    if (key === 'business_side') return Array.isArray(val) ? (val.join(', ') || 'Empty') : String(val);
    return String(val);
  }

  // 轻量无依赖 Markdown 渲染器（支持表格、标题、列表、加粗、行内代码、换行）
  function renderInline(text) {
    var str = String(text || '');
    var parts = [];
    var regex = /(\*\*[^*]+\*\*|`[^`]+`)/g;
    var last = 0;
    var m;
    var keyIdx = 0;
    while ((m = regex.exec(str)) !== null) {
      if (m.index > last) parts.push(str.slice(last, m.index));
      var token = m[0];
      if (token.indexOf('**') === 0) {
        parts.push(h('strong', { key: 'b' + (keyIdx++), className: 'font-semibold text-[#0F172A]' }, token.slice(2, -2)));
      } else if (token.indexOf('`') === 0) {
        parts.push(h('code', {
          key: 'c' + (keyIdx++),
          className: 'rounded-[5px] bg-[#F1F5FB] px-1.5 py-0.5 text-[11px] font-medium text-[#0022AB]'
        }, token.slice(1, -1)));
      }
      last = regex.lastIndex;
    }
    if (last < str.length) parts.push(str.slice(last));
    return parts.length ? parts : str;
  }

  function isTableRow(line) {
    var t = String(line || '').trim();
    return t.indexOf('|') >= 0 && t.replace(/[^|]/g, '').length >= 2;
  }

  function isTableSeparator(line) {
    var t = String(line || '').trim();
    return /^\|?[\s:-]+\|[\s|:-]+\|?$/.test(t);
  }

  function parseTableCells(line) {
    var t = String(line || '').trim();
    if (t.indexOf('|') === 0) t = t.slice(1);
    if (t.lastIndexOf('|') === t.length - 1) t = t.slice(0, -1);
    return t.split('|').map(function (c) { return c.trim(); });
  }

  function renderMarkdown(md) {
    var lines = String(md || '').replace(/\r\n/g, '\n').split('\n');
    var blocks = [];
    var i = 0;
    var bKey = 0;

    while (i < lines.length) {
      var line = lines[i];
      var trimmed = line.trim();

      if (!trimmed) {
        i += 1;
        continue;
      }

      if (isTableRow(trimmed) && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
        var headers = parseTableCells(trimmed);
        i += 2;
        var rows = [];
        while (i < lines.length && isTableRow(lines[i])) {
          rows.push(parseTableCells(lines[i]));
          i += 1;
        }
        blocks.push(
          h('div', {
            key: 'tbl-' + (bKey++),
            className: 'my-2 overflow-x-auto rounded-[10px] border border-[#E6ECF5] bg-white'
          },
            h('table', { className: 'w-full border-collapse text-left text-[11.5px]' },
              h('thead', null,
                h('tr', { className: 'border-b border-[#E6ECF5] bg-[#F8FAFD] text-[#475569]' },
                  headers.map(function (cell, ci) {
                    return h('th', { key: ci, className: 'px-2.5 py-1.5 font-semibold whitespace-nowrap' }, renderInline(cell));
                  })
                )
              ),
              h('tbody', { className: 'divide-y divide-[#F1F5FB] text-[#334155]' },
                rows.map(function (row, ri) {
                  return h('tr', { key: ri, className: 'hover:bg-[#FAFBFD]' },
                    headers.map(function (_, ci) {
                      return h('td', { key: ci, className: 'px-2.5 py-1.5 align-top leading-snug' }, renderInline(row[ci] || ''));
                    })
                  );
                })
              )
            )
          )
        );
        continue;
      }

      var headingMatch = trimmed.match(/^(#{1,3})\s+(.+)$/);
      if (headingMatch) {
        blocks.push(h('div', {
          key: 'h-' + (bKey++),
          className: 'pt-1 text-[13px] font-bold text-[#0F172A]'
        }, renderInline(headingMatch[2])));
        i += 1;
        continue;
      }

      if (/^([-*•])\s+/.test(trimmed)) {
        var ulItems = [];
        while (i < lines.length && /^([-*•])\s+/.test(lines[i].trim())) {
          ulItems.push(lines[i].trim().replace(/^([-*•])\s+/, ''));
          i += 1;
        }
        blocks.push(
          h('ul', { key: 'ul-' + (bKey++), className: 'my-1 space-y-1 pl-4 list-disc text-[#334155]' },
            ulItems.map(function (it, idx) {
              return h('li', { key: idx, className: 'leading-relaxed' }, renderInline(it));
            })
          )
        );
        continue;
      }

      if (/^\d+\.\s+/.test(trimmed)) {
        var olItems = [];
        while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
          olItems.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
          i += 1;
        }
        blocks.push(
          h('ol', { key: 'ol-' + (bKey++), className: 'my-1 space-y-1 pl-4 list-decimal text-[#334155]' },
            olItems.map(function (it, idx) {
              return h('li', { key: idx, className: 'leading-relaxed' }, renderInline(it));
            })
          )
        );
        continue;
      }

      var paraLines = [];
      while (
        i < lines.length &&
        lines[i].trim() &&
        !/^(#{1,3})\s+/.test(lines[i].trim()) &&
        !/^([-*•])\s+/.test(lines[i].trim()) &&
        !/^\d+\.\s+/.test(lines[i].trim()) &&
        !(isTableRow(lines[i].trim()) && i + 1 < lines.length && isTableSeparator(lines[i + 1]))
      ) {
        paraLines.push(lines[i].trim());
        i += 1;
      }
      blocks.push(
        h('p', { key: 'p-' + (bKey++), className: 'leading-relaxed text-[#1E293B]' },
          paraLines.map(function (pl, idx) {
            return h(React.Fragment, { key: idx },
              idx > 0 && h('br'),
              renderInline(pl)
            );
          })
        )
      );
    }

    return h('div', { className: 'space-y-1.5 text-[12.5px]' }, blocks);
  }

  function AiCommandBar(props) {
    var open = Boolean(props.open);
    var onClose = props.onClose || function () {};
    var onParse = props.onParse || function () { return Promise.reject(new Error('未接入解析接口')); };
    var onExecute = props.onExecute || function () { return Promise.resolve(); };
    var onOpenManualCreate = props.onOpenManualCreate || function () {};

    var _input = useState('');
    var input = _input[0], setInput = _input[1];

    var _loading = useState(false);
    var loading = _loading[0], setLoading = _loading[1];

    var _executingId = useState('');
    var executingId = _executingId[0], setExecutingId = _executingId[1];

    // Each assistant msg can carry its own inline actions:
    // { id, role: 'user'|'assistant'|'error', text, actions?, actionStatus?: 'pending'|'done'|'discarded'|'superseded', resultMsg?, checkedKeys?, expanded? }
    var _messages = useState([]);
    var messages = _messages[0], setMessages = _messages[1];

    var _engineLabel = useState('');
    var engineLabel = _engineLabel[0], setEngineLabel = _engineLabel[1];

    var inputRef = useRef(null);
    var scrollRef = useRef(null);

    useEffect(function () {
      if (open) {
        setTimeout(function () {
          if (inputRef.current) inputRef.current.focus();
        }, 40);
      }
    }, [open]);

    useEffect(function () {
      if (!open) return;
      function onKeyDown(e) {
        if (e.key === 'Escape') onClose();
      }
      window.addEventListener('keydown', onKeyDown);
      return function () { window.removeEventListener('keydown', onKeyDown); };
    }, [open, onClose]);

    useEffect(function () {
      if (scrollRef.current) {
        scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
      }
    }, [messages, loading]);

    if (!open) return null;

    function findActivePendingMsg() {
      for (var i = messages.length - 1; i >= 0; i -= 1) {
        if (messages[i].role === 'assistant' && messages[i].actionStatus === 'pending' && messages[i].actions && messages[i].actions.length) {
          return messages[i];
        }
      }
      return null;
    }

    function buildHistoryPairs() {
      var pairs = [];
      for (var i = 0; i < messages.length; i += 1) {
        if (messages[i].role === 'user') {
          var next = messages[i + 1];
          var replyStr = next && next.role === 'assistant' ? String(next.text || '') : '';
          if (next && next.role === 'assistant' && next.actionStatus === 'done') {
            replyStr += '\n[系统状态：本轮变更已确认执行并写入数据库；若用户后续要求修改上述需求的优先级/里程碑/模块/版本等字段，必须使用 update_demand 更新已有需求，严禁再次使用 create_demand 重复新建]';
          }
          pairs.push({
            instruction: messages[i].text,
            reply: replyStr
          });
        }
      }
      return pairs.slice(-6);
    }

    function clearChat() {
      setMessages([]);
      setEngineLabel('');
      if (inputRef.current) inputRef.current.focus();
    }

    function handleSend() {
      var text = String(input || '').trim();
      if (!text || loading || executingId) return;

      var historyPayload = buildHistoryPairs();
      var activePending = findActivePendingMsg();
      var activePlanPayload = activePending
        ? {
            actions: activePending.actions.filter(function (a) {
              return !activePending.checkedKeys || activePending.checkedKeys[a.actionKey] !== false;
            })
          }
        : null;

      setMessages(function (prev) {
        return prev.concat([{ id: 'u-' + Date.now(), role: 'user', text: text }]);
      });
      setInput('');
      setLoading(true);

      Promise.resolve(onParse({
        instruction: text,
        currentPlan: activePlanPayload,
        history: historyPayload
      })).then(function (res) {
        var replyText = (res && res.reply) || '已处理完成。';
        var nextActions = (res && Array.isArray(res.actions)) ? res.actions : [];
        var nextChecked = {};
        nextActions.forEach(function (a) { nextChecked[a.actionKey] = true; });

        if (res && res.engine) setEngineLabel(res.engine);
        setMessages(function (prev) {
          var updatedPrev = prev.map(function (m) {
            if (nextActions.length && m.role === 'assistant' && m.actionStatus === 'pending') {
              return Object.assign({}, m, { actionStatus: 'superseded', expanded: false });
            }
            return m;
          });
          return updatedPrev.concat([{
            id: 'a-' + Date.now(),
            role: 'assistant',
            text: replyText,
            actions: nextActions,
            actionStatus: nextActions.length ? 'pending' : 'none',
            checkedKeys: nextChecked,
            expanded: false
          }]);
        });
        if (inputRef.current) inputRef.current.focus();
      }).catch(function (err) {
        setMessages(function (prev) {
          return prev.concat([{
            id: 'e-' + Date.now(),
            role: 'error',
            text: err && err.message ? err.message : String(err)
          }]);
        });
      }).finally(function () {
        setLoading(false);
      });
    }

    function updateMessage(msgId, updater) {
      setMessages(function (prev) {
        return prev.map(function (m) { return m.id === msgId ? updater(m) : m; });
      });
    }

    function handleConfirmExecute(msg) {
      if (!msg || !msg.actions || executingId || loading) return;
      var selected = msg.actions.filter(function (a) {
        return !msg.checkedKeys || msg.checkedKeys[a.actionKey] !== false;
      });
      if (!selected.length) return;
      setExecutingId(msg.id);
      Promise.resolve(onExecute(selected))
        .then(function (resultMsg) {
          updateMessage(msg.id, function (m) {
            return Object.assign({}, m, {
              actionStatus: 'done',
              expanded: false,
              resultMsg: resultMsg || ('已执行 ' + selected.length + ' 项变更')
            });
          });
          if (inputRef.current) inputRef.current.focus();
        })
        .catch(function (err) {
          setMessages(function (prev) {
            return prev.concat([{
              id: 'e-' + Date.now(),
              role: 'error',
              text: err && err.message ? err.message : String(err)
            }]);
          });
        })
        .finally(function () {
          setExecutingId('');
        });
    }

    function handleDiscard(msgId) {
      updateMessage(msgId, function (m) {
        return Object.assign({}, m, { actionStatus: 'discarded', expanded: false });
      });
    }

    function toggleExpand(msgId) {
      updateMessage(msgId, function (m) {
        return Object.assign({}, m, { expanded: !m.expanded });
      });
    }

    function toggleActionCheck(msgId, actionKey) {
      updateMessage(msgId, function (m) {
        var nextKeys = Object.assign({}, m.checkedKeys || {});
        nextKeys[actionKey] = nextKeys[actionKey] === false;
        return Object.assign({}, m, { checkedKeys: nextKeys });
      });
    }

    var activePending = findActivePendingMsg();

    return h('div', {
      style: {
        position: 'fixed',
        bottom: '74px',
        left: '50%',
        transform: 'translateX(-50%)',
        width: 'min(640px, calc(100vw - 32px))',
        height: 'min(480px, 66vh)',
        zIndex: 95
      },
      className: 'flex flex-col overflow-hidden rounded-[22px] border border-[#DCE4F2] bg-white/97 backdrop-blur-2xl shadow-[0_24px_64px_rgba(15,23,42,0.16),0_4px_16px_rgba(0,34,171,0.05)]'
    },
      // 极简顶栏
      h('div', {
        className: 'flex shrink-0 items-center justify-between gap-3 border-b border-[#F1F5FB] px-4 py-2.5'
      },
        h('div', { className: 'flex items-center gap-2 min-w-0' },
          h('span', { className: 'h-2 w-2 rounded-full bg-[#0022AB] shrink-0' }),
          h('span', { className: 'text-[12.5px] font-semibold text-[#0F172A]' }, tr('AI Assistant', 'AI 助手')),
          engineLabel && h('span', {
            className: 'truncate rounded-full bg-[#F4F7FC] px-2 py-0.5 text-[10px] font-medium text-[#64748B]'
          }, engineLabel.replace(/^dsh:/, 'DSH · '))
        ),
        h('div', { className: 'flex items-center gap-2.5 shrink-0' },
          messages.length > 0 && h('button', {
            type: 'button',
            onClick: clearChat,
            className: 'text-[11.5px] font-medium text-[#94A3B8] hover:text-[#0F172A] transition-colors'
          }, tr('Clear', '清空')),
          h('button', {
            type: 'button',
            title: tr('Close', '关闭'),
            onClick: onClose,
            className: 'flex h-6 w-6 items-center justify-center rounded-full text-[15px] text-[#94A3B8] hover:bg-[#F1F5F9] hover:text-[#0F172A] transition-colors'
          }, '×')
        )
      ),

      h('div', {
        ref: scrollRef,
        className: 'flex-1 overflow-y-auto px-5 py-4 space-y-4'
      },
        messages.length === 0 && !loading && h('div', { className: 'space-y-2.5 py-1' },
          h('div', { className: 'flex items-center justify-between gap-2' },
            h('span', { className: 'text-[12px] text-[#64748B]' }, tr('Ask for stats, batch-update specs, or create items via natural language:', '用自然语言提问统计、批量修改需求，或快速新建需求与任务：')),
            h('button', {
              type: 'button',
              onClick: function () {
                onClose();
                onOpenManualCreate();
              },
              className: 'shrink-0 text-[11px] font-medium text-[#94A3B8] hover:text-[#0022AB] transition-colors'
            }, tr('Manual Form →', '手动表单 →'))
          ),
          h('div', { className: 'flex flex-wrap gap-1.5' },
            getQuickPrompts().map(function (qp) {
              return h('button', {
                key: qp.label,
                type: 'button',
                onClick: function () {
                  setInput(qp.text);
                  if (inputRef.current) inputRef.current.focus();
                },
                className: 'rounded-full border border-[#E4EAF5] bg-[#F8FAFD] px-3 py-1 text-[11.5px] font-medium text-[#475569] hover:border-[#0022AB]/35 hover:bg-[#EEF3FE] hover:text-[#0022AB] transition-colors'
              }, qp.label);
            })
          )
        ),

        messages.map(function (msg) {
          if (msg.role === 'user') {
            return h('div', { key: msg.id, className: 'flex justify-end' },
              h('div', {
                className: 'max-w-[82%] rounded-[16px] rounded-br-[5px] bg-[#F2F5FA] px-3.5 py-2 text-[12.5px] leading-relaxed text-[#0F172A] whitespace-pre-wrap'
              }, msg.text)
            );
          }

          if (msg.role === 'error') {
            return h('div', { key: msg.id, className: 'rounded-[12px] border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2 text-[12px] font-medium text-[#B91C1C]' }, msg.text);
          }

          var acts = Array.isArray(msg.actions) ? msg.actions : [];
          var selectedActs = acts.filter(function (a) { return !msg.checkedKeys || msg.checkedKeys[a.actionKey] !== false; });
          var updCount = selectedActs.filter(function (a) { return a.type === 'update_demand'; }).length;
          var newCount = selectedActs.filter(function (a) { return a.type === 'create_demand'; }).length;
          var delCount = selectedActs.filter(function (a) { return a.type === 'delete_demand'; }).length;
          var taskCount = selectedActs.filter(function (a) { return a.type !== 'update_demand' && a.type !== 'create_demand' && a.type !== 'delete_demand'; }).length;
          var summaryParts = [];
          if (updCount) summaryParts.push(tr('Update ' + updCount + ' spec(s)', '更新 ' + updCount + ' 条需求'));
          if (newCount) summaryParts.push(tr('Create ' + newCount + ' spec(s)', '新建 ' + newCount + ' 条需求'));
          if (delCount) summaryParts.push(tr('Delete ' + delCount + ' spec(s)', '删除 ' + delCount + ' 条需求'));
          if (taskCount) summaryParts.push(tr(taskCount + ' task action(s)', taskCount + ' 项任务操作'));
          var summaryLabel = summaryParts.join(' · ');

          return h('div', { key: msg.id, className: 'space-y-2.5' },
            renderMarkdown(msg.text),

            acts.length > 0 && msg.actionStatus === 'pending' && h('div', {
              className: 'rounded-[13px] border border-[#E2E8F4] bg-[#F8FAFD] px-3 py-2 space-y-2'
            },
              h('div', { className: 'flex flex-wrap items-center justify-between gap-2' },
                h('div', { className: 'flex items-center gap-2 text-[11.5px]' },
                  h('span', { className: 'font-semibold text-[#334155]' }, summaryLabel || tr(acts.length + ' pending action(s)', acts.length + ' 项待执行操作')),
                  h('button', {
                    type: 'button',
                    onClick: function () { toggleExpand(msg.id); },
                    className: 'text-[11px] font-medium text-[#64748B] hover:text-[#0022AB] transition-colors'
                  }, msg.expanded ? tr('Hide Details ▴', '收起详情 ▴') : tr('Details ▾', '查看详情 ▾'))
                ),
                h('div', { className: 'flex items-center gap-1.5 shrink-0' },
                  h('button', {
                    type: 'button',
                    onClick: function () { handleDiscard(msg.id); },
                    className: 'rounded-full border border-[#DCE4F2] bg-white px-2.5 py-1 text-[11px] font-medium text-[#64748B] hover:text-[#0F172A] transition-colors'
                  }, tr('Discard', '放弃')),
                  h('button', {
                    type: 'button',
                    disabled: Boolean(executingId) || loading || selectedActs.length === 0,
                    onClick: function () { handleConfirmExecute(msg); },
                    className: 'rounded-full bg-[#0022AB] hover:bg-[#00187A] px-3 py-1 text-[11px] font-semibold text-white shadow-[0_2px_8px_rgba(0,34,171,0.2)] disabled:opacity-45 transition-all'
                  }, executingId === msg.id ? tr('Running...', '执行中...') : tr('Accept & Run (' + selectedActs.length + ')', '接受并执行 (' + selectedActs.length + ')'))
                )
              ),

              msg.expanded && h('div', {
                className: 'max-h-[180px] overflow-y-auto border-t border-[#E6ECF5] pt-2 space-y-1'
              },
                acts.map(function (act) {
                  var checked = !msg.checkedKeys || msg.checkedKeys[act.actionKey] !== false;
                  var isCreate = act.type === 'create_demand';
                  var isDeleteDemand = act.type === 'delete_demand';
                  var isTaskAct = act.type !== 'update_demand' && act.type !== 'create_demand' && !isDeleteDemand;
                  var badgeMap = {
                    create_demand: tr('New', '新建需求'),
                    update_demand: tr('Edit', '修改需求'),
                    delete_demand: tr('Delete', '删除需求'),
                    create_task: tr('New Task', '新建任务'),
                    create_local_task: tr('New Local', '本地任务'),
                    update_local_task: tr('Edit Local', '修改本地任务'),
                    complete_task: act.done === false ? tr('Reopen', '重开') : tr('Done', '完成'),
                    move_task: tr('Move', '移动'),
                    edit_task: tr('Edit Task', '编辑任务'),
                    block_task: tr('Block', '卡点'),
                    meeting_task: tr('Meeting', '待约会'),
                    materials_task: tr('Docs', '待收材料'),
                    step_task: tr('Step', '步骤'),
                    progress_task: tr('Progress', '进度'),
                    assign_task: tr('Assign', '指派'),
                    remove_task: tr('Delete', '删除'),
                    okr_add: tr('New OKR', '新建 OKR'),
                    okr_edit: tr('Edit OKR', '编辑 OKR'),
                    okr_archive: tr('Archive OKR', '归档 OKR'),
                    okr_restore: tr('Restore OKR', '恢复 OKR'),
                    milestone_add: tr('New MS', '新建里程碑'),
                    milestone_edit: tr('Edit MS', '编辑里程碑'),
                    milestone_status: tr('MS Status', '里程碑状态'),
                    digest_snapshot: tr('Snapshot', '摘要快照'),
                    digest_send: tr('Send Digest', '发送摘要')
                  };
                  var badgeText = badgeMap[act.type] || tr('Action', '操作');
                  var isDanger = act.type === 'delete_demand' || act.type === 'remove_task' || act.type === 'okr_archive' || act.type === 'digest_send';
                  var badgeCls = isDanger
                    ? 'bg-[#FFF1F2] text-[#BE123C]'
                    : (isCreate || act.type === 'create_task' || act.type === 'complete_task' || act.type === 'okr_add' || act.type === 'milestone_add')
                      ? 'bg-[#ECFDF5] text-[#059669]'
                      : 'bg-[#EEF3FE] text-[#0022AB]';
                  var itemTitle = isCreate ? act.demand.title : ((act.type === 'create_task' || act.type === 'create_local_task') ? (act.text || act.title) : act.title);
                  var diffSummary = isCreate
                    ? (formatFieldVal('system', act.demand.system) + ' · ' + act.demand.priority + (act.demand.milestone ? ' · ' + formatFieldVal('milestone', act.demand.milestone) : ''))
                    : isDeleteDemand
                      ? (formatFieldVal('system', act.currentSystem) + (act.reason ? ' · ' + act.reason : ''))
                    : isTaskAct
                      ? (
                        act.type === 'create_local_task' && (act.parentId || act.parent_title)
                          ? ('↳ ' + (act.parent_title || act.parentId) + (act.reason ? ' · ' + act.reason : ''))
                          : act.type === 'update_local_task' && act.parentId === ''
                            ? (tr('Detach parent', '解除父任务关联') + (act.reason ? ' · ' + act.reason : ''))
                            : act.type === 'update_local_task' && (act.parentId || act.parent_title)
                              ? ('↳ ' + (act.parent_title || act.parentId) + (act.reason ? ' · ' + act.reason : ''))
                              : (act.reason || (act.quadrant ? ('→ ' + String(act.quadrant).toUpperCase()) : ''))
                      )
                      : Object.keys(act.changes || {}).map(function (k) {
                          return getFieldLabel(k) + ' ' + formatFieldVal(k, act.before && act.before[k]) + '→' + formatFieldVal(k, act.changes[k]);
                        }).join(', ');
                  return h('label', {
                    key: act.actionKey,
                    className: 'flex items-center gap-2 rounded-[7px] px-1.5 py-1 text-[11px] hover:bg-white cursor-pointer ' + (checked ? 'opacity-100' : 'opacity-45')
                  },
                    h('input', {
                      type: 'checkbox',
                      checked: checked,
                      onChange: function () { toggleActionCheck(msg.id, act.actionKey); },
                      className: 'accent-[#0022AB] shrink-0'
                    }),
                    h('span', {
                      className: 'shrink-0 rounded px-1 py-0.5 text-[9.5px] font-semibold ' + badgeCls
                    }, badgeText),
                    h('span', { className: 'font-medium text-[#0F172A] truncate max-w-[190px]' }, itemTitle),
                    h('span', { className: 'text-[#64748B] truncate flex-1' }, diffSummary)
                  );
                })
              )
            ),

            acts.length > 0 && msg.actionStatus === 'done' && h('div', {
              className: 'inline-flex items-center gap-1.5 rounded-[10px] border border-[#BBF7D0] bg-[#F0FDF4] px-3 py-1 text-[11.5px] font-medium text-[#15803D]'
            }, '✓ ' + (msg.resultMsg || tr('Applied changes', '已执行变更'))),

            acts.length > 0 && msg.actionStatus === 'discarded' && h('div', {
              className: 'inline-flex items-center rounded-[10px] bg-[#F4F6FA] px-2.5 py-1 text-[11px] text-[#94A3B8]'
            }, tr('Discarded', '已放弃')),

            acts.length > 0 && msg.actionStatus === 'superseded' && h('div', {
              className: 'inline-flex items-center rounded-[10px] bg-[#F4F6FA] px-2.5 py-1 text-[11px] text-[#94A3B8]'
            }, tr('Superseded by newer reply', '已被新方案替代'))
          );
        }),

        loading && h('div', { className: 'flex items-center gap-2 text-[12px] text-[#94A3B8]' },
          h('span', { className: 'h-1.5 w-1.5 rounded-full bg-[#0022AB] animate-pulse' }),
          tr('Thinking...', '正在思考...')
        )
      ),

      h('div', { className: 'shrink-0 px-3.5 pb-3 pt-1' },
        h('div', {
          className: 'flex items-end gap-2 rounded-[16px] border border-[#DCE4F2] bg-white px-3.5 py-2 shadow-[0_2px_10px_rgba(15,23,42,0.03)] focus-within:border-[#0022AB]/50 transition-colors'
        },
          h('textarea', {
            ref: inputRef,
            value: input,
            disabled: loading || Boolean(executingId),
            rows: input.indexOf('\n') >= 0 ? 2 : 1,
            onChange: function (e) { setInput(e.target.value); },
            onKeyDown: function (e) {
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault();
                handleSend();
              }
            },
            placeholder: activePending
              ? tr('Follow up to refine, or click "Accept & Run" above...', '可继续补充调整，或直接点击上方「接受并执行」...')
              : tr('Ask about specs, releases, or tasks, or give a command...', '询问需求、版本、任务进展，或直接下达操作指令...'),
            className: 'lk-clean-textarea w-full min-h-[28px] max-h-[96px] flex-1 resize-none bg-transparent py-1 text-[12.5px] leading-relaxed text-[#0F172A] placeholder:text-[#94A3B8]'
          }),
          h('button', {
            type: 'button',
            title: tr('Send', '发送'),
            disabled: loading || Boolean(executingId) || !input.trim(),
            onClick: handleSend,
            className: 'flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#0022AB] text-white shadow-[0_2px_8px_rgba(0,34,171,0.25)] hover:bg-[#00187A] disabled:opacity-35 transition-all'
          },
            h('svg', { className: 'h-3.5 w-3.5', fill: 'none', stroke: 'currentColor', strokeWidth: '2.2', viewBox: '0 0 24 24' },
              h('path', { strokeLinecap: 'round', strokeLinejoin: 'round', d: 'M5 12h14M13 6l6 6-6 6' })
            )
          )
        )
      )
    );
  }

  window.AiCommandBar = AiCommandBar;
})();
