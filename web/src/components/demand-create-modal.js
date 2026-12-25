(function () {
  var React = window.React;
  if (!React) return;
  var h = React.createElement;
  var useState = React.useState;
  var useEffect = React.useEffect;
  var useMemo = React.useMemo;
  var useRef = React.useRef;

  function tr(en, zh) {
    return window.KorinI18n && window.KorinI18n.isZh() ? zh : en;
  }

  function getSystemChoices() {
    if (window.KorinSystems) return window.KorinSystems.getSystems();
    return [
      { id: '智链平台', label: 'IChain', fullName: '智链平台' },
      { id: '业务中台', label: 'Biz', fullName: '业务中台' },
      { id: '技术中台', label: 'Tech', fullName: '技术中台' }
    ];
  }

  var PRIORITY_OPTIONS = [
    { id: 'P0', activeBg: '#FFF1F2', activeColor: '#BE123C', activeBorder: '#FECDD3' },
    { id: 'P1', activeBg: '#FFF7ED', activeColor: '#C2410C', activeBorder: '#FED7AA' },
    { id: 'P2', activeBg: '#EEF3FE', activeColor: '#0022AB', activeBorder: '#C7D7FE' },
    { id: 'P3', activeBg: '#F1F5F9', activeColor: '#475569', activeBorder: '#CBD5E1' }
  ];

  var STATUS_OPTIONS = ['规划中', '设计中', '研发中', '测试中', '验收中', '已上线', '已取消'];
  function getBusinessSideOptions() {
    if (window.KorinSystems && typeof window.KorinSystems.getStakeholders === 'function') {
      return window.KorinSystems.getStakeholders();
    }
    return [];
  }

  var SPEC_TEMPLATE = [
    '【核心目标】',
    '- ',
    '',
    '【关键规则与边界】',
    '- ',
    '',
    '【验收要点】',
    '- '
  ].join('\n');

  function extractPureVersion(raw) {
    var s = String(raw || '').trim();
    if (!s || s === '—' || s === '-') return '';
    var m = s.match(/V\d+(?:\.\d+){1,3}/i);
    return m ? m[0].toUpperCase() : s;
  }

  function deriveQuarterFromDate(dateStr) {
    var m = String(dateStr || '').trim().match(/^(\d{4})-(\d{2})/);
    if (!m) return '';
    var q = Math.ceil(Number(m[2]) / 3);
    return m[1] + '-Q' + q;
  }

  function getSystemShort(sys) {
    if (window.KorinSystems) return window.KorinSystems.getSystemMeta(sys).label;
    var found = getSystemChoices().find(function (s) { return s.id === sys; });
    return found ? found.label : (sys || 'IChain');
  }

  function cleanModuleLabel(name) {
    return String(name || '').replace(/^中台\s*[-—–]\s*/, '').trim() || String(name || '');
  }

  function cleanMilestoneLabel(name) {
    return String(name || '').replace(/^中台\s*[-—–]\s*/, '').trim() || String(name || '');
  }

  function DemandCreateModal(props) {
    var open = Boolean(props.open);
    var defaultSystem = props.defaultSystem || '智链平台';
    var metaDict = props.metaDict || { modules: [], milestones: [] };
    var versionRecords = props.versionRecords || [];
    var onAiMatchMeta = props.onAiMatchMeta || null;
    var onClose = props.onClose || function () {};
    var onCreate = props.onCreate || function () {};

    var _title = useState('');
    var title = _title[0], setTitle = _title[1];

    var _detail = useState('');
    var detail = _detail[0], setDetail = _detail[1];

    var _remark = useState('');
    var remark = _remark[0], setRemark = _remark[1];

    var _system = useState(defaultSystem);
    var system = _system[0], setSystem = _system[1];

    var _priority = useState('P1');
    var priority = _priority[0], setPriority = _priority[1];

    var _status = useState('规划中');
    var status = _status[0], setStatus = _status[1];

    var _selectedModules = useState([]);
    var selectedModules = _selectedModules[0], setSelectedModules = _selectedModules[1];

    var _milestone = useState('');
    var milestone = _milestone[0], setMilestone = _milestone[1];

    var _quarter = useState('');
    var quarter = _quarter[0], setQuarter = _quarter[1];

    var _versionId = useState('');
    var versionId = _versionId[0], setVersionId = _versionId[1];

    const [requester, setRequester] = useState('');
    var _businessSides = useState([]);
    var businessSides = _businessSides[0], setBusinessSides = _businessSides[1];

    var _dispatchDate = useState('');
    var dispatchDate = _dispatchDate[0], setDispatchDate = _dispatchDate[1];

    var _devDate = useState('');
    var devDate = _devDate[0], setDevDate = _devDate[1];

    var _sitDate = useState('');
    var sitDate = _sitDate[0], setSitDate = _sitDate[1];

    var _aiMatching = useState(false);
    var aiMatching = _aiMatching[0], setAiMatching = _aiMatching[1];

    var _aiHint = useState('');
    var aiHint = _aiHint[0], setAiHint = _aiHint[1];

    var _error = useState('');
    var error = _error[0], setError = _error[1];

    var _toast = useState('');
    var toast = _toast[0], setToast = _toast[1];

    var titleInputRef = useRef(null);

    function resetForm(keepSystem) {
      setTitle('');
      setDetail('');
      setRemark('');
      if (!keepSystem) setSystem(defaultSystem || '智链平台');
      setPriority('P1');
      setStatus('规划中');
      setSelectedModules([]);
      setMilestone('');
      setQuarter('');
      setVersionId('');
      setBusinessSides([]);
      setRequester('');
      setDispatchDate('');
      setDevDate('');
      setSitDate('');
      setAiMatching(false);
      setAiHint('');
      setError('');
    }

    useEffect(function () {
      if (!open) return;
      resetForm(false);
      if (props.initialDraft) {
        if (props.initialDraft.title) setTitle(String(props.initialDraft.title));
        if (props.initialDraft.detail) setDetail(String(props.initialDraft.detail));
      }
      setToast('');
      setTimeout(function () {
        if (titleInputRef.current) titleInputRef.current.focus();
      }, 40);
    }, [open, defaultSystem, props.initialDraft]);

    var moduleList = useMemo(function () {
      var bySys = metaDict && metaDict.modulesBySystem;
      if (bySys && Array.isArray(bySys[system]) && bySys[system].length) {
        return bySys[system].filter(Boolean);
      }
      return (metaDict && Array.isArray(metaDict.modules) ? metaDict.modules : []).filter(Boolean);
    }, [metaDict, system]);

    var moduleDescMap = (metaDict && metaDict.moduleDescriptions) || {};

    useEffect(function () {
      setSelectedModules(function (prev) {
        return prev.filter(function (m) { return moduleList.indexOf(m) >= 0; });
      });
      setAiHint('');
    }, [system, moduleList]);

    var milestoneList = useMemo(function () {
      var bySys = metaDict && metaDict.milestonesBySystem;
      var rawList = (bySys && Object.prototype.hasOwnProperty.call(bySys, system) && Array.isArray(bySys[system]))
        ? bySys[system]
        : (bySys && Array.isArray(bySys[system]) ? bySys[system] : []);
      return rawList.map(function (m) {
        if (typeof m === 'string') return { name: m, quarter: '' };
        return { name: String(m && m.name || '').trim(), quarter: String(m && m.quarter || '').trim() };
      }).filter(function (m) { return Boolean(m.name); });
    }, [metaDict, system]);

    useEffect(function () {
      if (!milestone) return;
      var valid = milestoneList.some(function (m) { return m.name === milestone; });
      if (!valid) {
        setMilestone('');
        setQuarter('');
      }
    }, [system, milestoneList]);

    var versionOptions = useMemo(function () {
      return (versionRecords || []).map(function (v) {
        if (!v) return null;
        var f = v.fields || {};
        var vSys = String(v.system || f.system || '智链平台').trim();
        if (system && vSys !== system) return null;
        var rawVer = String(v.version_no || f.version_no || '').trim();
        var vNo = rawVer.indexOf(vSys) === 0
          ? rawVer.slice(vSys.length).replace(/^[\s\-—–·:：]+/, '').trim()
          : rawVer;
        if (!vNo) vNo = extractPureVersion(rawVer);
        if (!vNo) return null;
        return {
          id: String(v.id || vNo),
          versionNo: vNo,
          system: vSys,
          status: String(v.status || f.status || '规划中'),
          acceptanceDate: String(f.acceptance_date || f.dev_test_time || '').slice(0, 10),
          launchDate: String(f.planned_launch_time || v.planned_launch_time || f.actual_launch_time || '').slice(0, 10)
        };
      }).filter(Boolean).sort(function (a, b) {
        return String(b.launchDate || '0000').localeCompare(String(a.launchDate || '0000')) || a.versionNo.localeCompare(b.versionNo);
      });
    }, [versionRecords, system]);

    useEffect(function () {
      if (!versionId) return;
      var valid = versionOptions.some(function (v) { return v.id === versionId; });
      if (!valid) {
        setVersionId('');
      }
    }, [system, versionOptions]);

    function toggleModule(mod) {
      setSelectedModules(function (prev) {
        return prev.indexOf(mod) >= 0 ? prev.filter(function (x) { return x !== mod; }) : prev.concat([mod]);
      });
    }

    function toggleBusinessSide(side) {
      setBusinessSides(function (prev) {
        return prev.indexOf(side) >= 0 ? prev.filter(function (x) { return x !== side; }) : prev.concat([side]);
      });
    }

    function handleSelectVersion(nextVid) {
      setVersionId(nextVid);
      if (!nextVid) return;
      var found = versionOptions.find(function (v) { return v.id === nextVid; });
      if (found && found.acceptanceDate) {
        var derivedQ = deriveQuarterFromDate(found.acceptanceDate);
        if (derivedQ) setQuarter(derivedQ);
      }
    }

    function handleSelectMilestone(msName) {
      setMilestone(msName);
      var found = milestoneList.find(function (m) { return m.name === msName; });
      if (found && found.quarter) setQuarter(found.quarter);
    }

    function handleAiMatch() {
      if (!onAiMatchMeta) return;
      if (!String(title || '').trim() && !String(detail || '').trim()) {
        setError('Please enter a title or description before using AI Match');
        return;
      }
      setError('');
      setAiMatching(true);
      setAiHint('');
      Promise.resolve(onAiMatchMeta({
        system: system,
        title: title.trim(),
        detail: detail.trim(),
        remark: remark.trim()
      })).then(function (res) {
        setAiMatching(false);
        if (!res || !res.ok) {
          setAiHint('No matching tags found');
          return;
        }
        var applied = [];
        if (Array.isArray(res.modules) && res.modules.length) {
          setSelectedModules(res.modules);
          applied.push('modules');
        }
        if (res.milestone) {
          setMilestone(res.milestone);
          applied.push('milestone');
        }
        if (res.quarter) setQuarter(res.quarter);
        setAiHint(applied.length ? ('Auto-filled ' + applied.join(' & ')) : 'No clear match found');
      }).catch(function () {
        setAiMatching(false);
        setAiHint('AI Match temporarily unavailable');
      });
    }

    function submit(keepOpen) {
      var cleanTitle = String(title || '').trim();
      if (!cleanTitle) {
        setError('Please enter a spec title');
        if (titleInputRef.current) titleInputRef.current.focus();
        return;
      }
      var chosenVer = versionOptions.find(function (v) { return v.id === versionId; }) || null;
      onCreate({
        title: cleanTitle,
        detail: detail.trim(),
        remark: remark.trim(),
        system: system,
        priority: priority,
        status: status,
        modules: selectedModules,
        milestone: milestone,
        quarter: quarter,
        versionId: chosenVer ? chosenVer.id : '',
        versionNo: chosenVer ? chosenVer.versionNo : '',
        businessSides: businessSides,
        requester: requester.trim(),
        dispatch_date: dispatchDate,
        dev_date: devDate,
        sit_date: sitDate
      });
      if (keepOpen) {
        resetForm(true);
        setToast('Created "' + cleanTitle + '" — ready for next');
        setTimeout(function () {
          setToast(function (cur) { return cur.indexOf(cleanTitle) >= 0 ? '' : cur; });
        }, 2600);
        setTimeout(function () {
          if (titleInputRef.current) titleInputRef.current.focus();
        }, 30);
      } else {
        onClose();
      }
    }

    useEffect(function () {
      if (!open) return;
      function onKeyDown(e) {
        if (e.key === 'Escape') {
          onClose();
        } else if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
          e.preventDefault();
          submit(false);
        }
      }
      window.addEventListener('keydown', onKeyDown);
      return function () { window.removeEventListener('keydown', onKeyDown); };
    });

    if (!open) return null;

    var modalEl = h('div', {
      style: { position: 'fixed', inset: 0, zIndex: 160 },
      className: 'flex items-center justify-center bg-transparent p-6',
      onClick: function (e) { if (e.target === e.currentTarget) onClose(); }
    },
      h('div', {
        className: 'flex max-h-[84vh] w-full max-w-[980px] flex-col overflow-hidden rounded-[22px] border border-[#CBD6EA] bg-white shadow-[0_28px_80px_rgba(15,23,42,0.18),0_4px_20px_rgba(0,34,171,0.08)]'
      },
        // 极简纯白页头
        h('div', { className: 'flex items-center justify-between border-b border-[#EEF2F8] px-6 py-4' },
          h('div', null,
            h('h2', { className: 'text-[16px] font-bold tracking-[-0.015em] text-[#0F172A]' }, 'New Spec'),
            h('p', { className: 'mt-0.5 text-[11.5px] text-[#64748B]' }, 'Describe the spec & blockers on the left, configure system, priority & schedule on the right')
          ),
          h('button', {
            type: 'button',
            onClick: onClose,
            className: 'flex h-7 w-7 items-center justify-center rounded-full text-[16px] text-[#94A3B8] hover:bg-[#F1F5F9] hover:text-[#0F172A]'
          }, '×')
        ),

        error && h('div', { className: 'mx-6 mt-3 rounded-[10px] border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2 text-[12px] font-medium text-[#B91C1C]' }, error),
        toast && !error && h('div', { className: 'mx-6 mt-3 rounded-[10px] border border-[#BBF7D0] bg-[#F0FDF4] px-3.5 py-2 text-[12px] font-medium text-[#15803D]' }, toast),

        // 双栏主体：左内容描述 + 右结构化属性
        h('div', { className: 'grid flex-1 min-h-0 grid-cols-1 divide-y divide-[#EEF2F8] md:grid-cols-[minmax(0,1fr)_370px] md:divide-x md:divide-y-0 overflow-hidden' },
          // 左栏：核心内容
          h('div', { className: 'flex flex-col gap-4 overflow-y-auto bg-white p-6' },
            h('div', null,
              h('label', { className: 'mb-1.5 block text-[11.5px] font-semibold text-[#475569]' }, 'Title *'),
              h('input', {
                ref: titleInputRef,
                type: 'text',
                value: title,
                placeholder: 'Summarize the problem or feature in one line...',
                onChange: function (e) { setTitle(e.target.value); if (error) setError(''); },
                className: 'h-[38px] w-full rounded-[11px] border border-[#D4DFEE] bg-white px-3.5 text-[13.5px] font-semibold text-[#0F172A] placeholder:font-normal placeholder:text-[#94A3B8] outline-none focus:border-[#0022AB]'
              })
            ),

            h('div', { className: 'grid grid-cols-1 gap-3 sm:grid-cols-2' },
              h('label', null,
                h('span', { className: 'mb-1.5 block text-[11.5px] font-semibold text-[#475569]' }, tr('Requester', '提出人')),
                h('input', {
                  type: 'text', list: 'korin-requesters', value: requester,
                  placeholder: tr('Name (optional)', '姓名（选填）'),
                  onChange: e => setRequester(e.target.value),
                  className: 'h-9 w-full rounded-[10px] border border-[#D4DFEE] px-3 text-[13px] outline-none focus:border-[#0022AB]'
                })
              ),
              h('div', null,
                h('span', { className: 'mb-1.5 block text-[11.5px] font-semibold text-[#475569]' }, tr('Created', '创建时间')),
                h('div', { className: 'flex h-9 items-center text-[12px] text-[#64748B]' }, tr('Recorded when saved', '保存时自动记录'))
              )
            ),

            h('div', { className: 'flex flex-1 flex-col' },
              h('div', { className: 'mb-1.5 flex items-center justify-between' },
                h('label', { className: 'text-[11.5px] font-semibold text-[#475569]' }, 'Description / Acceptance Criteria (Optional)'),
                !detail.trim() && h('button', {
                  type: 'button',
                  onClick: function () { setDetail(SPEC_TEMPLATE); },
                  className: 'text-[11px] font-medium text-[#0022AB] hover:underline'
                }, 'Insert template')
              ),
              h('textarea', {
                value: detail,
                onChange: function (e) { setDetail(e.target.value); },
                rows: 8,
                placeholder: 'Background, key rules, edge cases, or acceptance criteria...',
                className: 'min-h-[168px] flex-1 w-full resize-none rounded-[12px] border border-[#D4DFEE] bg-white px-3.5 py-2.5 text-[12.5px] leading-relaxed text-[#0F172A] placeholder:text-[#94A3B8] outline-none focus:border-[#0022AB]'
              })
            ),

            h('div', null,
              h('label', { className: 'mb-1.5 flex items-center gap-1.5 text-[11.5px] font-semibold text-[#475569]' },
                h('span', null, 'Blocker / Risk Note (Optional)'),
                remark.trim() && h('span', { className: 'rounded-full border border-[#FED7AA] bg-[#FFF7ED] px-1.5 py-0.5 text-[10px] font-semibold text-[#C2410C]' }, 'Marked as blocker')
              ),
              h('textarea', {
                value: remark,
                onChange: function (e) { setRemark(e.target.value); },
                rows: 2,
                placeholder: 'External dependencies, risks, or open questions...',
                className: 'w-full resize-none rounded-[11px] border border-[#E2E8F4] bg-[#FAFBFD] px-3.5 py-2 text-[12px] leading-relaxed text-[#0F172A] placeholder:text-[#94A3B8] outline-none focus:border-[#F59E0B] focus:bg-white'
              })
            )
          ),

          // 右栏：结构化属性
          h('div', { className: 'overflow-y-auto bg-[#FAFBFD] p-5 space-y-4' },
            // 归属系统
            h('div', null,
              h('label', { className: 'mb-1.5 block text-[11.5px] font-semibold text-[#475569]' }, 'System'),
              h('div', { className: 'inline-flex w-full rounded-full border border-[#DCE4F2] bg-white p-1' },
                getSystemChoices().map(function (s) {
                  var active = system === s.id;
                  return h('button', {
                    key: s.id,
                    type: 'button',
                    title: s.fullName,
                    onClick: function () { setSystem(s.id); },
                    className: 'flex-1 rounded-full py-1.5 text-[12px] font-semibold transition-all ' +
                      (active ? 'bg-[#0F172A] text-white shadow-sm' : 'text-[#64748B] hover:text-[#0F172A]')
                  }, s.label);
                })
              )
            ),

            // 优先级 + 状态
            h('div', { className: 'grid grid-cols-[minmax(0,1fr)_116px] gap-2.5' },
              h('div', null,
                h('label', { className: 'mb-1 block text-[11.5px] font-semibold text-[#475569]' }, 'Priority'),
                h('div', { className: 'grid grid-cols-4 gap-1 rounded-[10px] border border-[#DCE4F2] bg-white p-1' },
                  PRIORITY_OPTIONS.map(function (p) {
                    var active = priority === p.id;
                    return h('button', {
                      key: p.id,
                      type: 'button',
                      onClick: function () { setPriority(p.id); },
                      style: active ? { backgroundColor: p.activeBg, color: p.activeColor, borderColor: p.activeBorder } : undefined,
                      className: 'h-[26px] rounded-[7px] border text-[11.5px] font-bold transition-all ' +
                        (active ? '' : 'border-transparent text-[#64748B] hover:bg-[#F8FAFC] hover:text-[#0F172A]')
                    }, p.id);
                  })
                )
              ),
              h('div', null,
                h('label', { className: 'mb-1 block text-[11.5px] font-semibold text-[#475569]' }, 'Status'),
                h(window.KorinSelect, {
                  value: status,
                  options: STATUS_OPTIONS.map(function (st) {
                    return { value: st, label: (window.KorinLabels ? window.KorinLabels.status(st) : st) };
                  }),
                  onChange: setStatus,
                  className: 'h-[36px] w-full rounded-[10px] border border-[#D4DFEE] bg-white px-2.5 text-[12px] font-semibold text-[#0F172A] outline-none cursor-pointer'
                })
              )
            ),

            // 产品模块（支持多选 + AI 匹配）
            h('div', null,
              h('div', { className: 'mb-1.5 flex items-center justify-between gap-2' },
                h('label', { className: 'text-[11.5px] font-semibold text-[#475569]' }, 'Modules'),
                onAiMatchMeta && h('button', {
                  type: 'button',
                  disabled: aiMatching,
                  onClick: handleAiMatch,
                  className: 'inline-flex items-center gap-1 rounded-full border border-[#D4E1FC] bg-[#EEF3FE] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#0022AB] hover:bg-[#E1EAFF] disabled:opacity-50 transition-colors'
                }, aiMatching ? 'Matching...' : '✨ AI Match')
              ),
              h('div', { className: 'flex flex-wrap gap-1.5' },
                moduleList.map(function (mod) {
                  var active = selectedModules.indexOf(mod) >= 0;
                  var tip = moduleDescMap[mod] ? (mod + ': ' + moduleDescMap[mod]) : mod;
                  return h('button', {
                    key: mod,
                    type: 'button',
                    title: tip,
                    onClick: function () { toggleModule(mod); },
                    className: 'rounded-full border px-2.5 py-1 text-[11px] font-medium transition-all ' +
                      (active
                        ? 'border-[#0022AB] bg-[#0022AB] text-white shadow-sm'
                        : 'border-[#DCE4F2] bg-white text-[#475569] hover:border-[#94A3B8] hover:text-[#0F172A]')
                  }, cleanModuleLabel(mod));
                })
              ),
              aiHint && h('div', { className: 'mt-1.5 text-[10.5px] font-medium text-[#0022AB]' }, aiHint)
            ),

            // 目标里程碑 + 关联版本
            h('div', { className: 'space-y-3' },
              h('div', null,
                h('label', { className: 'mb-1 block text-[11.5px] font-semibold text-[#475569]' }, 'Milestone (Optional)'),
                h(window.KorinSelect, {
                  value: milestone,
                  options: [{ value: '', label: 'None' }].concat(milestoneList.map(function (m) {
                    return { value: m.name, label: cleanMilestoneLabel(m.name) + (m.quarter ? (' · ' + m.quarter) : '') };
                  })),
                  onChange: handleSelectMilestone,
                  className: 'h-[34px] w-full rounded-[10px] border border-[#D4DFEE] bg-white px-2.5 text-[12px] text-[#0F172A] outline-none cursor-pointer'
                })
              ),

              h('div', null,
                h('label', { className: 'mb-1 block text-[11.5px] font-semibold text-[#475569]' }, 'Version (Optional)'),
                h(window.KorinSelect, {
                  value: versionId,
                  options: [{ value: '', label: 'Unscheduled (Backlog Pool)' }].concat(versionOptions.map(function (v) {
                    return {
                      value: v.id,
                      label: v.versionNo + ' · ' + getSystemShort(v.system) + ' · ' + (window.KorinLabels ? window.KorinLabels.status(v.status) : v.status)
                    };
                  })),
                  onChange: handleSelectVersion,
                  className: 'h-[34px] w-full rounded-[10px] border border-[#D4DFEE] bg-white px-2.5 text-[12px] text-[#0F172A] outline-none cursor-pointer'
                })
              )
            ),

            // 阶段时间节点（可选：需求下发 / DEV / SIT）
            h('div', null,
              h('label', { className: 'mb-1.5 block text-[11.5px] font-semibold text-[#475569]' }, 'Milestones Dates (Optional)'),
              h('div', { className: 'grid grid-cols-3 gap-2' },
                h('div', null,
                  h('div', { className: 'mb-1 text-[10.5px] font-medium text-[#64748B]' }, 'Dispatch'),
                  h(window.KorinDateInput, {
                    value: dispatchDate,
                    onChange: setDispatchDate,
                    placeholder: 'TBD',
                    className: 'h-[32px] w-full rounded-[9px] border border-[#D4DFEE] bg-white px-2 text-[11.5px]'
                  })
                ),
                h('div', null,
                  h('div', { className: 'mb-1 text-[10.5px] font-medium text-[#64748B]' }, 'DEV'),
                  h(window.KorinDateInput, {
                    value: devDate,
                    onChange: setDevDate,
                    placeholder: 'TBD',
                    className: 'h-[32px] w-full rounded-[9px] border border-[#D4DFEE] bg-white px-2 text-[11.5px]'
                  })
                ),
                h('div', null,
                  h('div', { className: 'mb-1 text-[10.5px] font-medium text-[#64748B]' }, 'SIT'),
                  h(window.KorinDateInput, {
                    value: sitDate,
                    onChange: setSitDate,
                    placeholder: 'TBD',
                    className: 'h-[32px] w-full rounded-[9px] border border-[#D4DFEE] bg-white px-2 text-[11.5px]'
                  })
                )
              )
            ),

            // 关联业务方
            h('div', null,
              h('label', { className: 'mb-1.5 block text-[11.5px] font-semibold text-[#475569]' }, 'Stakeholders (Optional)'),
              h('div', { className: 'flex flex-wrap gap-1.5' },
                getBusinessSideOptions().map(function (side) {
                  var active = businessSides.indexOf(side) >= 0;
                  return h('button', {
                    key: side,
                    type: 'button',
                    onClick: function () { toggleBusinessSide(side); },
                    className: 'rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-all ' +
                      (active
                        ? 'border-[#0022AB] bg-[#EEF3FE] text-[#0022AB]'
                        : 'border-[#DCE4F2] bg-white text-[#64748B] hover:border-[#94A3B8] hover:text-[#0F172A]')
                  }, side);
                })
              )
            )
          )
        ),

        // 底部按钮栏
        h('div', { className: 'flex items-center justify-between border-t border-[#EEF2F8] bg-[#F8FAFD] px-6 py-3.5' },
          h('span', { className: 'text-[11px] text-[#94A3B8]' }, '⌘ + Enter to create'),
          h('div', { className: 'flex items-center gap-2' },
            h('button', {
              type: 'button',
              onClick: onClose,
              className: 'rounded-full border border-[#DCE4F2] bg-white px-4 py-1.5 text-[12px] font-medium text-[#64748B] hover:text-[#0F172A]'
            }, 'Cancel'),
            h('button', {
              type: 'button',
              onClick: function () { submit(true); },
              className: 'rounded-full border border-[#C7D7FE] bg-[#EEF3FE] px-4 py-1.5 text-[12px] font-semibold text-[#0022AB] hover:bg-[#E1EAFF] transition-colors'
            }, 'Create & Continue'),
            h('button', {
              type: 'button',
              onClick: function () { submit(false); },
              className: 'rounded-full bg-[#0022AB] hover:bg-[#00187A] px-5 py-1.5 text-[12px] font-semibold text-white shadow-[0_4px_12px_rgba(0,34,171,0.22)] transition-all'
            }, 'Create Spec')
          )
        )
      )
    );

    return (window.ReactDOM && window.ReactDOM.createPortal && document.body)
      ? window.ReactDOM.createPortal(modalEl, document.body)
      : modalEl;
  }

  window.DemandCreateModal = DemandCreateModal;
})();
