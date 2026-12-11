(function () {
  var React = window.React;
  var ReactDOM = window.ReactDOM;
  if (!React || !ReactDOM) return;
  var h = React.createElement;
  var useState = React.useState;
  var useMemo = React.useMemo;
  var useRef = React.useRef;
  function tr(en, zh) {
    return (window.KorinI18n && window.KorinI18n.isZh()) ? zh : en;
  }

  var KIND_LIST = [
    { id: 'agenda', label: '待聊', en: 'Agenda', bg: '#EEF3FE', color: '#0022AB', border: '#C7D7FE' },
    { id: 'idea', label: '想法', en: 'Idea', bg: '#F5F0FA', color: '#6B3FA0', border: '#E4D4F4' },
    { id: 'feedback', label: '反馈', en: 'Feedback', bg: '#FFFBEB', color: '#B45309', border: '#FDE68A' }
  ];

  var KIND_MAP = {};
  KIND_LIST.forEach(function (k) { KIND_MAP[k.id] = k; });

  function getTodayStr() {
    var d = new Date();
    var m = d.getMonth() + 1;
    var day = d.getDate();
    return d.getFullYear() + '-' + (m < 10 ? '0' + m : '' + m) + '-' + (day < 10 ? '0' + day : '' + day);
  }

  function isInboxItem(it) {
    if (!it) return false;
    return it.type === 'quickNote' && (it.tags === 'Inbox' || it.special_type === '随手杂记');
  }

  function normalizeInboxRow(it) {
    var f = it.inbox_fields || {};
    var kind = KIND_MAP[f.kind] ? f.kind : 'agenda';
    var person = String(f.person || it.associated_party || '').trim();
    var note = String(f.note || '').trim();
    var resolved = Boolean(f.resolved || it.status === '已处理' || it.status === '已完成' || it.status === '处理完毕');
    var promotedTo = String(f.promoted_to || '').trim();
    return {
      id: String(it.id),
      raw: it,
      title: String(it.title || it.current_log || '').trim(),
      kind: kind,
      person: person,
      note: note,
      resolved: resolved,
      promotedTo: promotedTo,
      createdAt: String(it.created_at || it.updated_at || '').slice(0, 10)
    };
  }

  function InboxView(props) {
    var items = Array.isArray(props.items) ? props.items : [];
    var onCreateInboxItem = props.onCreateInboxItem || function () {};
    var onUpdateInboxItem = props.onUpdateInboxItem || function () {};
    var onDeleteInboxItem = props.onDeleteInboxItem || function () {};
    var onPromoteToSpec = props.onPromoteToSpec || function () {};
    var onOpenTasks = props.onOpenTasks || function () {};

    var api = window.CoreStudioDesktopApi || window.dshApi;
    var todayStr = getTodayStr();

    // Quick capture states
    var _kind = useState('agenda');
    var kind = _kind[0], setKind = _kind[1];
    var _text = useState('');
    var text = _text[0], setText = _text[1];
    var _person = useState('');
    var person = _person[0], setPerson = _person[1];
    var inputRef = useRef(null);

    // Filter states
    var _tab = useState('open'); // 'open' | 'agenda' | 'ideas' | 'done'
    var tab = _tab[0], setTab = _tab[1];
    var _personFilter = useState('__all__');
    var personFilter = _personFilter[0], setPersonFilter = _personFilter[1];
    var _search = useState('');
    var search = _search[0], setSearch = _search[1];

    // Inline editing note / person
    var _editingNoteId = useState(null);
    var editingNoteId = _editingNoteId[0], setEditingNoteId = _editingNoteId[1];
    var _editingNoteVal = useState('');
    var editingNoteVal = _editingNoteVal[0], setEditingNoteVal = _editingNoteVal[1];

    var _editingPersonId = useState(null);
    var editingPersonId = _editingPersonId[0], setEditingPersonId = _editingPersonId[1];
    var _editingPersonVal = useState('');
    var editingPersonVal = _editingPersonVal[0], setEditingPersonVal = _editingPersonVal[1];

    var _promotingId = useState(null);
    var promotingId = _promotingId[0], setPromotingId = _promotingId[1];

    // Toast
    var _toast = useState('');
    var toast = _toast[0], setToast = _toast[1];
    var toastTimerRef = useRef(null);
    var showToast = function (msg) {
      setToast(msg);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      toastTimerRef.current = setTimeout(function () { setToast(''); }, 2400);
    };

    // Normalized rows
    var allRows = useMemo(function () {
      return items
        .filter(isInboxItem)
        .map(normalizeInboxRow)
        .sort(function (a, b) {
          if (a.resolved !== b.resolved) return a.resolved ? 1 : -1;
          return String(b.id).localeCompare(String(a.id));
        });
    }, [items]);

    var openRows = useMemo(function () {
      return allRows.filter(function (r) { return !r.resolved; });
    }, [allRows]);

    var doneRows = useMemo(function () {
      return allRows.filter(function (r) { return r.resolved; });
    }, [allRows]);

    // Frequent people across all inbox items (for quick pick in capture bar)
    var knownPeople = useMemo(function () {
      var counts = {};
      allRows.forEach(function (r) {
        if (!r.person) return;
        counts[r.person] = (counts[r.person] || 0) + 1;
      });
      return Object.keys(counts).sort(function (a, b) {
        return counts[b] - counts[a] || a.localeCompare(b);
      }).slice(0, 12);
    }, [allRows]);

    // People filter counts based on current tab (before person filter)
    var tabScopedRows = useMemo(function () {
      if (tab === 'done') return doneRows;
      if (tab === 'agenda') return openRows.filter(function (r) { return r.kind === 'agenda'; });
      if (tab === 'ideas') return openRows.filter(function (r) { return r.kind === 'idea' || r.kind === 'feedback'; });
      return openRows;
    }, [tab, openRows, doneRows]);

    var peopleFacets = useMemo(function () {
      var map = {};
      var unassigned = 0;
      tabScopedRows.forEach(function (r) {
        if (!r.person) {
          unassigned++;
        } else {
          map[r.person] = (map[r.person] || 0) + 1;
        }
      });
      var list = Object.keys(map).map(function (name) {
        return { name: name, count: map[name] };
      }).sort(function (a, b) {
        return b.count - a.count || a.name.localeCompare(b.name);
      });
      return { list: list, unassigned: unassigned };
    }, [tabScopedRows]);

    var visibleRows = useMemo(function () {
      var q = search.trim().toLowerCase();
      return tabScopedRows.filter(function (r) {
        if (personFilter === '__none__') {
          if (r.person) return false;
        } else if (personFilter !== '__all__') {
          if (r.person !== personFilter) return false;
        }
        if (q) {
          var hay = (r.title + ' ' + r.note + ' ' + r.person).toLowerCase();
          if (hay.indexOf(q) < 0) return false;
        }
        return true;
      });
    }, [tabScopedRows, personFilter, search]);

    var handleAdd = function (e) {
      e.preventDefault();
      var title = text.trim();
      if (!title) return;
      var p = person.trim();
      var now = todayStr;
      var newItem = {
        id: 'inb_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
        type: 'quickNote',
        special_type: '随手杂记',
        tags: 'Inbox',
        title: title,
        pinyin: title.toLowerCase(),
        associated_party: p,
        status: '待处理',
        current_log: title,
        created_at: now,
        updated_at: now,
        logs: [],
        attachments: [],
        inbox_fields: {
          kind: kind,
          person: p,
          note: '',
          resolved: false,
          promoted_to: ''
        }
      };
      onCreateInboxItem(newItem);
      setText('');
      if (tab === 'done') setTab('open');
      showToast(tr('Saved to Inbox', '已记入收集箱'));
      if (inputRef.current) inputRef.current.focus();
    };

    var handleToggleResolved = function (row) {
      var nextResolved = !row.resolved;
      onUpdateInboxItem(row.id, function (it) {
        var prevF = it.inbox_fields || {};
        return Object.assign({}, it, {
          status: nextResolved ? '已处理' : '待处理',
          updated_at: todayStr,
          inbox_fields: Object.assign({}, prevF, { resolved: nextResolved })
        });
      });
      showToast(nextResolved ? '已归档 ✓' : '已重新打开');
    };

    var handleCycleKind = function (row) {
      var idx = KIND_LIST.findIndex(function (k) { return k.id === row.kind; });
      var nextKind = KIND_LIST[(idx + 1) % KIND_LIST.length].id;
      onUpdateInboxItem(row.id, function (it) {
        var prevF = it.inbox_fields || {};
        return Object.assign({}, it, {
          updated_at: todayStr,
          inbox_fields: Object.assign({}, prevF, { kind: nextKind })
        });
      });
    };

    var handleSaveNote = function (rowId) {
      var val = editingNoteVal.trim();
      onUpdateInboxItem(rowId, function (it) {
        var prevF = it.inbox_fields || {};
        return Object.assign({}, it, {
          updated_at: todayStr,
          inbox_fields: Object.assign({}, prevF, { note: val })
        });
      });
      setEditingNoteId(null);
      setEditingNoteVal('');
      showToast('备注已保存');
    };

    var handleSavePerson = function (rowId) {
      var val = editingPersonVal.trim();
      onUpdateInboxItem(rowId, function (it) {
        var prevF = it.inbox_fields || {};
        return Object.assign({}, it, {
          associated_party: val,
          updated_at: todayStr,
          inbox_fields: Object.assign({}, prevF, { person: val })
        });
      });
      setEditingPersonId(null);
      setEditingPersonVal('');
    };

    var handlePromoteToTask = function (row) {
      if (!api || !api.localTaskAdd) {
        showToast('本地任务接口未就绪');
        return;
      }
      setPromotingId(row.id);
      var promptText = row.title + (row.person ? ('（相关人：' + row.person + '）') : '') + (row.note ? (' — ' + row.note) : '');
      api.localTaskAdd(promptText).then(function (res) {
        var created = res && res.data;
        var post = Promise.resolve();
        if (created && created.id && !created.deadline && api.localTaskEdit) {
          post = api.localTaskEdit({ id: created.id, deadline: todayStr }).catch(function () {});
        }
        return post.then(function () {
          onUpdateInboxItem(row.id, function (it) {
            var prevF = it.inbox_fields || {};
            return Object.assign({}, it, {
              status: '已处理',
              updated_at: todayStr,
              inbox_fields: Object.assign({}, prevF, { resolved: true, promoted_to: 'task' })
            });
          });
          setPromotingId(null);
          showToast('已转为今日待办 → Task');
        });
      }).catch(function (err) {
        setPromotingId(null);
        showToast((err && err.message) || '转任务失败');
      });
    };

    var handlePromoteSpecClick = function (row) {
      onUpdateInboxItem(row.id, function (it) {
        var prevF = it.inbox_fields || {};
        return Object.assign({}, it, {
          status: '已处理',
          updated_at: todayStr,
          inbox_fields: Object.assign({}, prevF, { resolved: true, promoted_to: 'spec' })
        });
      });
      onPromoteToSpec(row);
    };

    return h('div', { className: 'mx-auto w-full max-w-[1440px] px-5 pt-6 pb-28 space-y-5 animate-fadeIn' },
      // 1. Header
      h('header', { className: 'flex flex-wrap items-end justify-between gap-4' },
        h('div', null,
          h('div', { className: 'flex items-center gap-2.5' },
            h('h1', { className: 'text-[26px] font-bold tracking-[-0.03em] text-[#0F172A]' }, tr('Inbox', '收集箱')),
            h('span', { className: 'rounded-full bg-[#EEF3FE] px-2.5 py-0.5 text-[11.5px] font-semibold text-[#0022AB] tabular-nums' }, tr(openRows.length + ' open', openRows.length + ' 项待处理')),
            toast && h('span', { className: 'rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-[11px] font-semibold text-[#147A56]' }, toast)
          ),
          h('p', { className: 'mt-1 text-[12.5px] text-[#64748B]' }, tr('Ideas, feedback & 1:1 talking points · capture quickly, promote to Task or Spec anytime', '灵感、反馈与 1:1 议题 · 随手记录，随时转为任务或需求'))
        ),
        h('button', {
          type: 'button',
          onClick: onOpenTasks,
          className: 'text-[12px] font-medium text-[#64748B] hover:text-[#0022AB] transition cursor-pointer'
        }, tr('Go to Task →', '前往任务列表 →'))
      ),

      // 2. Full-width Quick Capture Bar
      h('form', {
        onSubmit: handleAdd,
        className: 'rounded-[18px] border border-[#DCE4F2] bg-white p-3.5 shadow-[0_4px_20px_rgba(0,34,171,0.04)] focus-within:border-[#0022AB]/50 focus-within:shadow-[0_6px_24px_rgba(0,34,171,0.08)] transition-all space-y-2.5'
      },
        h('div', { className: 'flex flex-wrap items-center gap-2' },
          // Kind toggle pills
          h('div', { className: 'flex items-center gap-1 rounded-full bg-[#F4F7FC] p-0.5' },
            KIND_LIST.map(function (k) {
              var active = kind === k.id;
              return h('button', {
                key: k.id,
                type: 'button',
                onClick: function () { setKind(k.id); },
                className: 'rounded-full px-2.5 py-1 text-[11.5px] font-semibold transition cursor-pointer ' + (
                  active ? 'bg-white shadow-sm' : 'text-[#64748B] hover:text-[#0F172A]'
                ),
                style: active ? { color: k.color } : undefined
              }, k.label);
            })
          ),

          // Main text input
          h('input', {
            ref: inputRef,
            type: 'text',
            value: text,
            onChange: function (e) { setText(e.target.value); },
            placeholder: kind === 'agenda'
              ? tr('Add a 1:1 or meeting talking point and press Enter...', '记录下次见面要聊的议题，回车直接入表...')
              : (kind === 'feedback'
                  ? tr('Add stakeholder or user feedback and press Enter...', '记录业务方或用户反馈，回车入表...')
                  : tr('Capture a product idea or rough note and press Enter...', '记录一个产品灵感或半成品想法，回车入表...')),
            className: 'h-9 min-w-[220px] flex-1 bg-transparent px-1.5 text-[13.5px] font-medium text-[#0F172A] placeholder:font-normal placeholder:text-[#94A3B8] outline-none'
          }),

          // Person input
          h('div', { className: 'flex h-8 items-center gap-1 rounded-full border border-[#E2E8F0] bg-[#F8FAFD] px-2.5 focus-within:border-[#0022AB]/40 focus-within:bg-white transition' },
            h('span', { className: 'text-[11.5px] font-semibold text-[#94A3B8]' }, '@'),
            h('input', {
              type: 'text',
              value: person,
              list: 'inbox-known-people',
              onChange: function (e) { setPerson(e.target.value); },
              placeholder: tr('Person (optional)', '关联人 (选填)'),
              className: 'w-[100px] bg-transparent text-[12px] text-[#0F172A] placeholder:text-[#94A3B8] outline-none'
            }),
            h('datalist', { id: 'inbox-known-people' },
              knownPeople.map(function (p) { return h('option', { key: p, value: p }); })
            )
          ),

          // Submit button
          h('button', {
            type: 'submit',
            disabled: !text.trim(),
            className: 'inline-flex h-8 shrink-0 items-center rounded-full px-3.5 text-[12px] font-semibold transition ' + (
              !text.trim()
                ? 'bg-[#F1F5F9] text-[#94A3B8] cursor-not-allowed'
                : 'bg-[#0022AB] text-white hover:bg-[#00187A] cursor-pointer shadow-[0_2px_8px_rgba(0,34,171,0.2)]'
            )
          }, tr('Capture', '记一条'))
        ),

        // Quick-pick known people chips
        knownPeople.length > 0 && h('div', { className: 'flex flex-wrap items-center gap-1.5 border-t border-[#F1F5F9] pt-2 text-[11px]' },
          h('span', { className: 'text-[#94A3B8]' }, tr('Frequent:', '常用对象:')),
          knownPeople.map(function (p) {
            var active = person.trim() === p;
            return h('button', {
              key: 'kp-' + p,
              type: 'button',
              onClick: function () { setPerson(active ? '' : p); },
              className: 'rounded-full px-2 py-0.5 text-[11px] font-medium transition cursor-pointer ' + (
                active
                  ? 'bg-[#EEF3FE] text-[#0022AB] font-semibold'
                  : 'bg-[#F8FAFC] text-[#475569] hover:bg-[#EEF3FE] hover:text-[#0022AB]'
              )
            }, '@' + p);
          })
        )
      ),

      // 3. Filter Bar (Status/Type tabs + Search + People Facet Strip)
      h('div', { className: 'space-y-2.5' },
        h('div', { className: 'flex flex-wrap items-center justify-between gap-3' },
          h('div', { className: 'flex flex-wrap items-center gap-1.5' },
            [
              { id: 'open', label: '待处理', count: openRows.length },
              { id: 'agenda', label: '仅待聊', count: openRows.filter(function (r) { return r.kind === 'agenda'; }).length },
              { id: 'ideas', label: '想法 / 反馈', count: openRows.filter(function (r) { return r.kind !== 'agenda'; }).length },
              { id: 'done', label: '已处理', count: doneRows.length }
            ].map(function (t) {
              var active = tab === t.id;
              return h('button', {
                key: t.id,
                type: 'button',
                onClick: function () { setTab(t.id); setPersonFilter('__all__'); },
                className: 'inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[12px] font-semibold transition cursor-pointer ' + (
                  active
                    ? 'bg-[#0022AB] text-white shadow-[0_2px_8px_rgba(0,34,171,0.18)]'
                    : 'bg-white border border-[#E2E8F0] text-[#475569] hover:border-[#0022AB]/30 hover:text-[#0022AB]'
                )
              },
                h('span', null, t.label),
                h('span', { className: 'text-[10.5px] tabular-nums ' + (active ? 'text-white/80' : 'text-[#94A3B8]') }, t.count)
              );
            })
          ),
          h('input', {
            type: 'text',
            value: search,
            onChange: function (e) { setSearch(e.target.value); },
            placeholder: '搜索内容、备注或人名...',
            className: 'h-8 w-[210px] rounded-full border border-[#DCE4F2] bg-white px-3 text-[12px] text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#0022AB]/50 outline-none'
          })
        ),

        // People Filter Strip (1:1 Agenda quick grouping)
        (peopleFacets.list.length > 0) && h('div', { className: 'flex flex-wrap items-center gap-1.5 rounded-[12px] bg-[#F5F8FE]/80 border border-[#E4EAF5] px-3 py-2' },
          h('span', { className: 'mr-1 text-[11px] font-semibold text-[#64748B]' }, '按人聚会:'),
          h('button', {
            type: 'button',
            onClick: function () { setPersonFilter('__all__'); },
            className: 'rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition cursor-pointer ' + (
              personFilter === '__all__'
                ? 'bg-[#0022AB] text-white'
                : 'bg-white text-[#475569] border border-[#DCE4F2] hover:border-[#0022AB]/40'
            )
          }, '全部 ' + tabScopedRows.length),
          peopleFacets.list.map(function (pf) {
            var active = personFilter === pf.name;
            return h('button', {
              key: 'pf-' + pf.name,
              type: 'button',
              onClick: function () { setPersonFilter(active ? '__all__' : pf.name); },
              className: 'inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition cursor-pointer ' + (
                active
                  ? 'bg-[#0022AB] text-white'
                  : 'bg-white text-[#334155] border border-[#DCE4F2] hover:border-[#0022AB]/40 hover:text-[#0022AB]'
              )
            },
              h('span', null, '@' + pf.name),
              h('span', { className: 'text-[10px] tabular-nums ' + (active ? 'text-white/80' : 'text-[#94A3B8]') }, pf.count)
            );
          }),
          peopleFacets.unassigned > 0 && h('button', {
            type: 'button',
            onClick: function () { setPersonFilter(personFilter === '__none__' ? '__all__' : '__none__'); },
            className: 'rounded-full px-2.5 py-0.5 text-[11px] font-medium transition cursor-pointer ' + (
              personFilter === '__none__'
                ? 'bg-[#334155] text-white'
                : 'bg-white text-[#64748B] border border-[#DCE4F2] hover:text-[#0F172A]'
            )
          }, '未指定人 ' + peopleFacets.unassigned)
        )
      ),

      // 4. Main Table
      visibleRows.length === 0
        ? h('div', { className: 'rounded-[16px] border border-dashed border-[#C7D3E8] bg-white/80 py-14 text-center space-y-1.5' },
            h('div', { className: 'text-[13.5px] font-semibold text-[#334155]' },
              tab === 'done' ? tr('No processed items yet', '暂无已处理记录') : tr('Inbox is empty', '收集箱空空如也')
            ),
            h('p', { className: 'text-[12px] text-[#94A3B8]' },
              '开会前冒出的待聊事项、业务方随口反馈、产品灵感，都可以直接在上方敲一行记下来'
            )
          )
        : h('div', { className: 'overflow-x-auto rounded-[16px] border border-[#DFE6F3] bg-white shadow-[0_3px_14px_rgba(0,34,171,0.04)]' },
            h('table', { className: 'w-full min-w-[780px] border-collapse text-left' },
              h('thead', null,
                h('tr', { className: 'border-b border-[#DFE6F3] bg-[#F6F8FC] text-[11px] font-semibold text-[#475569]' },
                  h('th', { className: 'w-[40px] py-2.5 pl-3.5 pr-1 text-center' }, '✓'),
                  h('th', { className: 'w-[76px] py-2.5 px-2' }, '类型'),
                  h('th', { className: 'min-w-[280px] py-2.5 px-2.5' }, '内容 / 结论备注'),
                  h('th', { className: 'w-[125px] py-2.5 px-2' }, '关联人'),
                  h('th', { className: 'w-[78px] py-2.5 px-2' }, '日期'),
                  h('th', { className: 'w-[168px] py-2.5 pl-2 pr-3.5 text-right' }, '流转')
                )
              ),
              h('tbody', { className: 'divide-y divide-[#EEF2F8] text-[12.5px]' },
                visibleRows.map(function (r) {
                  var kMeta = KIND_MAP[r.kind] || KIND_LIST[0];
                  var isEditingNote = editingNoteId === r.id;
                  var isEditingPerson = editingPersonId === r.id;
                  var isPromoting = promotingId === r.id;

                  return h('tr', {
                    key: r.id,
                    className: 'group transition-colors ' + (r.resolved ? 'bg-[#FAFBFD] text-[#94A3B8]' : 'hover:bg-[#F8FAFE]')
                  },
                    // Checkbox
                    h('td', { className: 'py-3 pl-3.5 pr-1 text-center align-top' },
                      h('button', {
                        type: 'button',
                        title: r.resolved ? '重新打开' : '标记已处理 / 聊完',
                        onClick: function () { handleToggleResolved(r); },
                        className: 'mt-0.5 inline-flex h-[17px] w-[17px] items-center justify-center rounded-full border-[1.5px] transition cursor-pointer ' + (
                          r.resolved
                            ? 'border-[#10B981] bg-[#10B981] text-[10px] font-bold text-white'
                            : 'border-[#CBD5E1] bg-white hover:border-[#0022AB] hover:bg-[#EEF3FE]'
                        )
                      }, r.resolved ? '✓' : '')
                    ),

                    // Type pill (click to cycle)
                    h('td', { className: 'py-3 px-2 align-top' },
                      h('button', {
                        type: 'button',
                        title: '点击切换类型（待聊 / 想法 / 反馈）',
                        onClick: function () { handleCycleKind(r); },
                        className: 'inline-flex rounded-full border px-2 py-0.5 text-[10.5px] font-semibold leading-none transition cursor-pointer',
                        style: { backgroundColor: kMeta.bg, color: kMeta.color, borderColor: kMeta.border }
                      }, kMeta.label)
                    ),

                    // Content & Inline Note
                    h('td', { className: 'py-3 px-2.5 align-top space-y-1' },
                      h('div', { className: 'flex flex-wrap items-center gap-1.5' },
                        h('span', {
                          className: 'font-semibold leading-snug ' + (r.resolved ? 'line-through text-[#94A3B8]' : 'text-[#0F172A]')
                        }, r.title),
                        r.promotedTo === 'task' && h('span', {
                          className: 'rounded-full bg-[#ECFDF5] border border-[#BBF7D0] px-1.5 py-0.5 text-[9.5px] font-semibold text-[#047857]'
                        }, '已转 Task'),
                        r.promotedTo === 'spec' && h('span', {
                          className: 'rounded-full bg-[#EEF3FE] border border-[#C7D7FE] px-1.5 py-0.5 text-[9.5px] font-semibold text-[#0022AB]'
                        }, '已转 Spec')
                      ),
                      isEditingNote
                        ? h('div', { className: 'flex items-center gap-1.5 pt-0.5' },
                            h('input', {
                              type: 'text',
                              autoFocus: true,
                              value: editingNoteVal,
                              onChange: function (e) { setEditingNoteVal(e.target.value); },
                              onKeyDown: function (e) {
                                if (e.key === 'Enter') handleSaveNote(r.id);
                                if (e.key === 'Escape') setEditingNoteId(null);
                              },
                              placeholder: '写一句讨论结论或补充备注，回车保存...',
                              className: 'h-7 flex-1 rounded-[7px] border border-[#0022AB]/40 bg-white px-2 text-[11.5px] text-[#0F172A] outline-none'
                            }),
                            h('button', {
                              type: 'button',
                              onClick: function () { handleSaveNote(r.id); },
                              className: 'rounded-full bg-[#0022AB] px-2.5 py-0.5 text-[10.5px] font-semibold text-white cursor-pointer'
                            }, '保存')
                          )
                        : h('div', null,
                            r.note
                              ? h('button', {
                                  type: 'button',
                                  onClick: function () { setEditingNoteId(r.id); setEditingNoteVal(r.note); },
                                  className: 'text-left text-[11.5px] text-[#64748B] hover:text-[#0022AB] transition cursor-pointer'
                                }, '结论/备注：' + r.note)
                              : h('button', {
                                  type: 'button',
                                  onClick: function () { setEditingNoteId(r.id); setEditingNoteVal(''); },
                                  className: 'text-[11px] text-[#94A3B8] opacity-0 group-hover:opacity-100 hover:text-[#0022AB] transition cursor-pointer'
                                }, '+ 补结论/备注')
                          )
                    ),

                    // Person
                    h('td', { className: 'py-3 px-2 align-top' },
                      isEditingPerson
                        ? h('input', {
                            type: 'text',
                            autoFocus: true,
                            value: editingPersonVal,
                            list: 'inbox-known-people',
                            onChange: function (e) { setEditingPersonVal(e.target.value); },
                            onBlur: function () { handleSavePerson(r.id); },
                            onKeyDown: function (e) {
                              if (e.key === 'Enter') handleSavePerson(r.id);
                              if (e.key === 'Escape') setEditingPersonId(null);
                            },
                            className: 'h-6 w-[100px] rounded-[6px] border border-[#0022AB]/40 bg-white px-2 text-[11.5px] text-[#0F172A] outline-none'
                          })
                        : r.person
                          ? h('button', {
                              type: 'button',
                              title: '点击按此人筛选（双击修改）',
                              onClick: function () { setPersonFilter(personFilter === r.person ? '__all__' : r.person); },
                              onDoubleClick: function (e) { e.stopPropagation(); setEditingPersonId(r.id); setEditingPersonVal(r.person); },
                              className: 'inline-flex items-center rounded-full border border-[#DCE4F2] bg-[#F8FAFD] px-2 py-0.5 text-[11px] font-medium text-[#334155] hover:border-[#0022AB]/40 hover:text-[#0022AB] transition cursor-pointer'
                            }, '@' + r.person)
                          : h('button', {
                              type: 'button',
                              onClick: function () { setEditingPersonId(r.id); setEditingPersonVal(''); },
                              className: 'text-[11px] text-[#CBD5E1] hover:text-[#0022AB] transition cursor-pointer'
                            }, '+ 关联人')
                    ),

                    // Created date
                    h('td', { className: 'py-3 px-2 align-top whitespace-nowrap' },
                      h('span', { className: 'text-[11px] text-[#94A3B8] tabular-nums' }, r.createdAt ? r.createdAt.slice(5) : '—')
                    ),

                    // Flow actions
                    h('td', { className: 'py-3 pl-2 pr-3.5 align-top text-right whitespace-nowrap' },
                      h('div', { className: 'inline-flex items-center gap-1' },
                        !r.resolved && h('button', {
                          type: 'button',
                          disabled: isPromoting,
                          onClick: function () { handlePromoteToTask(r); },
                          title: '转为今日待办写入 Task',
                          className: 'rounded-full border border-[#DCE4F2] bg-white px-2 py-0.5 text-[10.5px] font-semibold text-[#334155] hover:border-[#0022AB] hover:bg-[#EEF3FE] hover:text-[#0022AB] transition cursor-pointer'
                        }, isPromoting ? '...' : '→ Task'),
                        !r.resolved && h('button', {
                          type: 'button',
                          onClick: function () { handlePromoteSpecClick(r); },
                          title: '转正为正式需求（打开新建需求弹窗）',
                          className: 'rounded-full border border-[#DCE4F2] bg-white px-2 py-0.5 text-[10.5px] font-semibold text-[#334155] hover:border-[#0022AB] hover:bg-[#EEF3FE] hover:text-[#0022AB] transition cursor-pointer'
                        }, '→ Spec'),
                        h('button', {
                          type: 'button',
                          title: '删除',
                          onClick: function () { onDeleteInboxItem(r.id); showToast('已删除'); },
                          className: 'rounded-full px-1.5 py-0.5 text-[11px] text-[#94A3B8] opacity-0 group-hover:opacity-100 hover:bg-[#FEF2F2] hover:text-[#DC2626] transition cursor-pointer'
                        }, '×')
                      )
                    )
                  );
                })
              )
            )
          )
    );
  }

  window.InboxView = InboxView;
})();
