(function () {
  var React = window.React;
  if (!React) return;
  var h = React.createElement;
  var useState = React.useState;
  var useEffect = React.useEffect;
  var useMemo = React.useMemo;
  var useRef = React.useRef;

  var SYSTEM_CHOICES = [
    { id: '智链平台', label: 'IChain', fullName: '智链平台' },
    { id: '业务中台', label: 'Biz', fullName: '业务中台' },
    { id: '技术中台', label: 'Tech', fullName: '技术中台' }
  ];

  var PRIORITY_OPTIONS = [
    { id: 'P0', activeBg: '#FFF1F2', activeColor: '#BE123C', activeBorder: '#FECDD3' },
    { id: 'P1', activeBg: '#FFF7ED', activeColor: '#C2410C', activeBorder: '#FED7AA' },
    { id: 'P2', activeBg: '#EEF3FE', activeColor: '#0022AB', activeBorder: '#C7D7FE' },
    { id: 'P3', activeBg: '#F1F5F9', activeColor: '#475569', activeBorder: '#CBD5E1' }
  ];

  var STATUS_OPTIONS = ['规划中', '研发中', '测试中', '验收中', '已上线', '已取消'];
  var BUSINESS_SIDE_OPTIONS = ['天眼', '控制塔', 'JusGo', 'Juslink 自营', '4PL', '大数据'];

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
    var found = SYSTEM_CHOICES.find(function (s) { return s.id === sys; });
    return found ? found.label : 'IChain';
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

    var _businessSides = useState([]);
    var businessSides = _businessSides[0], setBusinessSides = _businessSides[1];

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
      setAiMatching(false);
      setAiHint('');
      setError('');
    }

    useEffect(function () {
      if (!open) return;
      resetForm(false);
      setToast('');
      setTimeout(function () {
        if (titleInputRef.current) titleInputRef.current.focus();
      }, 40);
    }, [open, defaultSystem]);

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
      var rawList = (bySys && Array.isArray(bySys[system]) && bySys[system].length)
        ? bySys[system]
        : (metaDict && Array.isArray(metaDict.milestones) ? metaDict.milestones : []);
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
        var vNo = extractPureVersion(v.version_no || f.version_no || '');
        if (!vNo) return null;
        return {
          id: String(v.id || vNo),
          versionNo: vNo,
          system: String(v.system || '智链平台'),
          status: String(v.status || f.status || '规划中'),
          acceptanceDate: String(f.acceptance_date || f.dev_test_time || '').slice(0, 10),
          launchDate: String(f.planned_launch_time || v.planned_launch_time || f.actual_launch_time || '').slice(0, 10)
        };
      }).filter(Boolean).sort(function (a, b) {
        return String(b.launchDate || '0000').localeCompare(String(a.launchDate || '0000')) || a.versionNo.localeCompare(b.versionNo);
      });
    }, [versionRecords]);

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
        setError('请先填写需求标题或说明，再使用 AI 匹配');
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
          setAiHint('未匹配到合适标签');
          return;
        }
        var applied = [];
        if (Array.isArray(res.modules) && res.modules.length) {
          setSelectedModules(res.modules);
          applied.push('模块');
        }
        if (res.milestone) {
          setMilestone(res.milestone);
          applied.push('里程碑');
        }
        if (res.quarter) setQuarter(res.quarter);
        setAiHint(applied.length ? ('已自动填充' + applied.join('与')) : '未匹配到明确标签');
      }).catch(function () {
        setAiMatching(false);
        setAiHint('AI 匹配暂不可用');
      });
    }

    function submit(keepOpen) {
      var cleanTitle = String(title || '').trim();
      if (!cleanTitle) {
        setError('请先填写需求标题');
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
        businessSides: businessSides
      });
      if (keepOpen) {
        resetForm(true);
        setToast('已创建「' + cleanTitle + '」，可继续录入');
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
            h('h2', { className: 'text-[16px] font-bold tracking-[-0.015em] text-[#0F172A]' }, '新增需求'),
            h('p', { className: 'mt-0.5 text-[11.5px] text-[#64748B]' }, '左侧描述需求内容与堵点，右侧配置归属、优先级与排期属性')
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
              h('label', { className: 'mb-1.5 block text-[11.5px] font-semibold text-[#475569]' }, '需求标题 *'),
              h('input', {
                ref: titleInputRef,
                type: 'text',
                value: title,
                placeholder: '用一句话说清这个需求要解决什么问题...',
                onChange: function (e) { setTitle(e.target.value); if (error) setError(''); },
                className: 'h-[38px] w-full rounded-[11px] border border-[#D4DFEE] bg-white px-3.5 text-[13.5px] font-semibold text-[#0F172A] placeholder:font-normal placeholder:text-[#94A3B8] outline-none focus:border-[#0022AB]'
              })
            ),

            h('div', { className: 'flex flex-1 flex-col' },
              h('div', { className: 'mb-1.5 flex items-center justify-between' },
                h('label', { className: 'text-[11.5px] font-semibold text-[#475569]' }, '详细说明 / 验收要点（选填）'),
                !detail.trim() && h('button', {
                  type: 'button',
                  onClick: function () { setDetail(SPEC_TEMPLATE); },
                  className: 'text-[11px] font-medium text-[#0022AB] hover:underline'
                }, '填入结构模板')
              ),
              h('textarea', {
                value: detail,
                onChange: function (e) { setDetail(e.target.value); },
                rows: 8,
                placeholder: '补充背景、核心规则、边界约束或上线验收标准...',
                className: 'min-h-[168px] flex-1 w-full resize-none rounded-[12px] border border-[#D4DFEE] bg-white px-3.5 py-2.5 text-[12.5px] leading-relaxed text-[#0F172A] placeholder:text-[#94A3B8] outline-none focus:border-[#0022AB]'
              })
            ),

            h('div', null,
              h('label', { className: 'mb-1.5 flex items-center gap-1.5 text-[11.5px] font-semibold text-[#475569]' },
                h('span', null, '卡点 / 堵点备注（选填）'),
                remark.trim() && h('span', { className: 'rounded-full border border-[#FED7AA] bg-[#FFF7ED] px-1.5 py-0.5 text-[10px] font-semibold text-[#C2410C]' }, '将标为堵点')
              ),
              h('textarea', {
                value: remark,
                onChange: function (e) { setRemark(e.target.value); },
                rows: 2,
                placeholder: '如有阻塞、外部依赖或待确认风险，记在这里...',
                className: 'w-full resize-none rounded-[11px] border border-[#E2E8F4] bg-[#FAFBFD] px-3.5 py-2 text-[12px] leading-relaxed text-[#0F172A] placeholder:text-[#94A3B8] outline-none focus:border-[#F59E0B] focus:bg-white'
              })
            )
          ),

          // 右栏：结构化属性
          h('div', { className: 'overflow-y-auto bg-[#FAFBFD] p-5 space-y-4' },
            // 归属系统
            h('div', null,
              h('label', { className: 'mb-1.5 block text-[11.5px] font-semibold text-[#475569]' }, '归属系统'),
              h('div', { className: 'inline-flex w-full rounded-full border border-[#DCE4F2] bg-white p-1' },
                SYSTEM_CHOICES.map(function (s) {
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
                h('label', { className: 'mb-1 block text-[11.5px] font-semibold text-[#475569]' }, '优先级'),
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
                h('label', { className: 'mb-1 block text-[11.5px] font-semibold text-[#475569]' }, '状态'),
                h('select', {
                  value: status,
                  onChange: function (e) { setStatus(e.target.value); },
                  className: 'h-[36px] w-full rounded-[10px] border border-[#D4DFEE] bg-white px-2.5 text-[12px] font-semibold text-[#0F172A] outline-none cursor-pointer'
                },
                  STATUS_OPTIONS.map(function (st) { return h('option', { key: st, value: st }, st); })
                )
              )
            ),

            // 产品模块（支持多选 + AI 匹配）
            h('div', null,
              h('div', { className: 'mb-1.5 flex items-center justify-between gap-2' },
                h('label', { className: 'text-[11.5px] font-semibold text-[#475569]' }, '产品模块'),
                onAiMatchMeta && h('button', {
                  type: 'button',
                  disabled: aiMatching,
                  onClick: handleAiMatch,
                  className: 'inline-flex items-center gap-1 rounded-full border border-[#D4E1FC] bg-[#EEF3FE] px-2.5 py-0.5 text-[10.5px] font-semibold text-[#0022AB] hover:bg-[#E1EAFF] disabled:opacity-50 transition-colors'
                }, aiMatching ? 'AI 匹配中...' : '✨ AI 匹配模块/里程碑')
              ),
              h('div', { className: 'flex flex-wrap gap-1.5' },
                moduleList.map(function (mod) {
                  var active = selectedModules.indexOf(mod) >= 0;
                  var tip = moduleDescMap[mod] ? (mod + '：' + moduleDescMap[mod]) : mod;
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
                h('label', { className: 'mb-1 block text-[11.5px] font-semibold text-[#475569]' }, '目标里程碑（选填）'),
                h('select', {
                  value: milestone,
                  onChange: function (e) { handleSelectMilestone(e.target.value); },
                  className: 'h-[34px] w-full rounded-[10px] border border-[#D4DFEE] bg-white px-2.5 text-[12px] text-[#0F172A] outline-none cursor-pointer'
                },
                  h('option', { value: '' }, '暂不指定里程碑'),
                  milestoneList.map(function (m) {
                    return h('option', { key: m.name, value: m.name },
                      cleanMilestoneLabel(m.name) + (m.quarter ? (' · ' + m.quarter) : '')
                    );
                  })
                )
              ),

              h('div', null,
                h('label', { className: 'mb-1 block text-[11.5px] font-semibold text-[#475569]' }, '纳入版本（选填）'),
                h('select', {
                  value: versionId,
                  onChange: function (e) { handleSelectVersion(e.target.value); },
                  className: 'h-[34px] w-full rounded-[10px] border border-[#D4DFEE] bg-white px-2.5 text-[12px] text-[#0F172A] outline-none cursor-pointer'
                },
                  h('option', { value: '' }, '待排期（进入需求池）'),
                  versionOptions.map(function (v) {
                    return h('option', { key: v.id, value: v.id },
                      v.versionNo + ' · ' + getSystemShort(v.system) + ' · ' + v.status
                    );
                  })
                )
              )
            ),

            // 关联业务方（选填，不含中台）
            h('div', null,
              h('label', { className: 'mb-1.5 block text-[11.5px] font-semibold text-[#475569]' }, '关联业务方（选填，上线需通知）'),
              h('div', { className: 'flex flex-wrap gap-1.5' },
                BUSINESS_SIDE_OPTIONS.map(function (side) {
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
          h('span', { className: 'text-[11px] text-[#94A3B8]' }, '⌘ + Enter 快速创建'),
          h('div', { className: 'flex items-center gap-2' },
            h('button', {
              type: 'button',
              onClick: onClose,
              className: 'rounded-full border border-[#DCE4F2] bg-white px-4 py-1.5 text-[12px] font-medium text-[#64748B] hover:text-[#0F172A]'
            }, '取消'),
            h('button', {
              type: 'button',
              onClick: function () { submit(true); },
              className: 'rounded-full border border-[#C7D7FE] bg-[#EEF3FE] px-4 py-1.5 text-[12px] font-semibold text-[#0022AB] hover:bg-[#E1EAFF] transition-colors'
            }, '创建并继续'),
            h('button', {
              type: 'button',
              onClick: function () { submit(false); },
              className: 'rounded-full bg-[#0022AB] hover:bg-[#00187A] px-5 py-1.5 text-[12px] font-semibold text-white shadow-[0_4px_12px_rgba(0,34,171,0.22)] transition-all'
            }, '创建需求')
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
