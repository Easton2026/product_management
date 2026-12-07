(function () {
  var React = window.React;
  if (!React) return;
  var h = React.createElement;
  var useState = React.useState;
  var useEffect = React.useEffect;

  var SYSTEM_TABS = [
    { id: '智链平台', label: 'IChain', fullName: '智链平台' },
    { id: '业务中台', label: 'Biz', fullName: '业务中台' },
    { id: '技术中台', label: 'Tech', fullName: '技术中台' }
  ];

  function flattenBySys(bySys) {
    var seen = {};
    var out = [];
    SYSTEM_TABS.forEach(function (s) {
      (Array.isArray(bySys && bySys[s.id]) ? bySys[s.id] : []).forEach(function (m) {
        var t = String(m || '').trim();
        if (t && !seen[t]) { seen[t] = true; out.push(t); }
      });
    });
    return out;
  }

  function normalizeMsList(list) {
    return (Array.isArray(list) ? list : []).map(function (m) {
      return typeof m === 'string'
        ? { name: m.trim(), targetDate: '', quarter: '', description: '' }
        : {
            name: String(m && m.name || '').trim(),
            targetDate: String(m && (m.targetDate || m.end_date) || '').trim(),
            quarter: String(m && m.quarter || '').trim(),
            description: String(m && m.description || '').trim()
          };
    }).filter(function (m) { return Boolean(m.name); });
  }

  function flattenMilestonesBySys(bySys) {
    var seen = {};
    var out = [];
    SYSTEM_TABS.forEach(function (s) {
      normalizeMsList(bySys && bySys[s.id]).forEach(function (m) {
        if (!seen[m.name]) { seen[m.name] = true; out.push(m); }
      });
    });
    return out;
  }

  function MetaDictModal(props) {
    var open = Boolean(props && props.open);
    var dict = props.metaDict || { modules: [], modulesBySystem: {}, moduleDescriptions: {}, milestones: [], milestonesBySystem: {} };
    var onClose = props.onClose || function () {};
    var onSave = props.onSave || function () {};

    var _tab = useState('modules'); // 'modules' | 'milestones'
    var tab = _tab[0], setTab = _tab[1];

    var _activeSys = useState('业务中台');
    var activeSys = _activeSys[0], setActiveSys = _activeSys[1];

    var _modulesBySys = useState({ '智链平台': [], '业务中台': [], '技术中台': [] });
    var modulesBySys = _modulesBySys[0], setModulesBySys = _modulesBySys[1];

    var _modDescs = useState({});
    var modDescs = _modDescs[0], setModDescs = _modDescs[1];

    var _milestonesBySys = useState({ '智链平台': [], '业务中台': [], '技术中台': [] });
    var milestonesBySys = _milestonesBySys[0], setMilestonesBySys = _milestonesBySys[1];

    var _newMod = useState('');
    var newMod = _newMod[0], setNewMod = _newMod[1];

    var _newModDesc = useState('');
    var newModDesc = _newModDesc[0], setNewModDesc = _newModDesc[1];

    var _msName = useState('');
    var msName = _msName[0], setMsName = _msName[1];

    var _msQuarter = useState('');
    var msQuarter = _msQuarter[0], setMsQuarter = _msQuarter[1];

    var _msDate = useState('');
    var msDate = _msDate[0], setMsDate = _msDate[1];

    var _msDesc = useState('');
    var msDesc = _msDesc[0], setMsDesc = _msDesc[1];

    var _saving = useState(false);
    var saving = _saving[0], setSaving = _saving[1];

    useEffect(function () {
      if (!open) return;
      var src = dict.modulesBySystem || {};
      setModulesBySys({
        '智链平台': Array.isArray(src['智链平台']) ? src['智链平台'].slice() : (Array.isArray(dict.modules) ? dict.modules.slice() : []),
        '业务中台': Array.isArray(src['业务中台']) ? src['业务中台'].slice() : [],
        '技术中台': Array.isArray(src['技术中台']) ? src['技术中台'].slice() : []
      });
      setModDescs(Object.assign({}, dict.moduleDescriptions || {}));

      var msSrc = dict.milestonesBySystem || {};
      setMilestonesBySys({
        '智链平台': Array.isArray(msSrc['智链平台']) ? normalizeMsList(msSrc['智链平台']) : normalizeMsList(dict.milestones),
        '业务中台': Array.isArray(msSrc['业务中台']) ? normalizeMsList(msSrc['业务中台']) : [],
        '技术中台': Array.isArray(msSrc['技术中台']) ? normalizeMsList(msSrc['技术中台']) : []
      });

      setNewMod('');
      setNewModDesc('');
      setMsName(''); setMsQuarter(''); setMsDate(''); setMsDesc('');
    }, [open, dict]);

    useEffect(function () {
      if (!open) return;
      var onKey = function (e) { if (e.key === 'Escape') onClose(); };
      window.addEventListener('keydown', onKey);
      return function () { window.removeEventListener('keydown', onKey); };
    }, [open, onClose]);

    if (!open) return null;

    var curModules = Array.isArray(modulesBySys[activeSys]) ? modulesBySys[activeSys] : [];
    var curMilestones = Array.isArray(milestonesBySys[activeSys]) ? milestonesBySys[activeSys] : [];
    var totalModulesCount = flattenBySys(modulesBySys).length;
    var totalMilestonesCount = SYSTEM_TABS.reduce(function (sum, s) {
      return sum + (Array.isArray(milestonesBySys[s.id]) ? milestonesBySys[s.id].length : 0);
    }, 0);

    function addModule(e) {
      if (e && e.preventDefault) e.preventDefault();
      var val = newMod.trim();
      if (!val) return;
      setModulesBySys(function (prev) {
        var list = Array.isArray(prev[activeSys]) ? prev[activeSys] : [];
        if (list.indexOf(val) >= 0) return prev;
        var next = Object.assign({}, prev);
        next[activeSys] = list.concat([val]);
        return next;
      });
      var desc = newModDesc.trim();
      if (desc) {
        setModDescs(function (prev) {
          var next = Object.assign({}, prev);
          next[val] = desc;
          return next;
        });
      }
      setNewMod('');
      setNewModDesc('');
    }

    function removeModule(name) {
      setModulesBySys(function (prev) {
        var list = Array.isArray(prev[activeSys]) ? prev[activeSys] : [];
        var next = Object.assign({}, prev);
        next[activeSys] = list.filter(function (m) { return m !== name; });
        return next;
      });
    }

    function addMilestone(e) {
      if (e && e.preventDefault) e.preventDefault();
      var name = msName.trim();
      if (!name) return;
      setMilestonesBySys(function (prev) {
        var list = Array.isArray(prev[activeSys]) ? prev[activeSys] : [];
        if (list.some(function (m) { return m.name === name; })) return prev;
        var next = Object.assign({}, prev);
        next[activeSys] = list.concat([{
          name: name,
          quarter: msQuarter.trim(),
          targetDate: msDate.trim(),
          description: msDesc.trim()
        }]);
        return next;
      });
      setMsName(''); setMsQuarter(''); setMsDate(''); setMsDesc('');
    }

    function removeMilestone(name) {
      setMilestonesBySys(function (prev) {
        var list = Array.isArray(prev[activeSys]) ? prev[activeSys] : [];
        var next = Object.assign({}, prev);
        next[activeSys] = list.filter(function (m) { return m.name !== name; });
        return next;
      });
    }

    function handleSave() {
      setSaving(true);
      Promise.resolve(onSave({
        modulesBySystem: modulesBySys,
        moduleDescriptions: modDescs,
        modules: flattenBySys(modulesBySys),
        milestonesBySystem: milestonesBySys,
        milestones: flattenMilestonesBySys(milestonesBySys)
      }))
        .finally(function () {
          setSaving(false);
          onClose();
        });
    }

    var modalEl = h('div', {
      style: { position: 'fixed', inset: 0, zIndex: 160 },
      className: 'flex items-center justify-center bg-transparent p-6',
      onClick: function (e) { if (e.target === e.currentTarget) onClose(); }
    },
      h('div', {
        className: 'flex max-h-[84vh] w-full max-w-[780px] flex-col overflow-hidden rounded-[22px] border border-[#CBD6EA] bg-white shadow-[0_28px_80px_rgba(15,23,42,0.18),0_4px_20px_rgba(0,34,171,0.08)]'
      },
        h('div', { className: 'flex items-center justify-between border-b border-[#EEF2F8] px-6 py-4' },
          h('div', null,
            h('h2', { className: 'text-[16px] font-bold tracking-[-0.015em] text-[#0F172A]' }, 'Modules & Milestones'),
            h('p', { className: 'mt-0.5 text-[11.5px] text-[#64748B]' }, 'Managed per system; used by spec forms and AI auto-matching')
          ),
          h('button', {
            type: 'button',
            onClick: onClose,
            className: 'flex h-7 w-7 items-center justify-center rounded-full text-[16px] text-[#94A3B8] hover:bg-[#F1F5F9] hover:text-[#0F172A]'
          }, '×')
        ),

        h('div', { className: 'flex flex-wrap items-center justify-between gap-2 border-b border-[#EEF2F8] bg-[#F8FAFD] px-6 py-2.5' },
          h('div', { className: 'flex items-center gap-2' },
            h('button', {
              type: 'button',
              onClick: function () { setTab('modules'); },
              className: 'rounded-full px-3.5 py-1 text-[12px] font-semibold transition-all ' +
                (tab === 'modules' ? 'bg-[#0022AB] text-white shadow-[0_2px_8px_rgba(0,34,171,0.2)]' : 'text-[#64748B] hover:text-[#0F172A]')
            }, 'Modules (' + totalModulesCount + ')'),
            h('button', {
              type: 'button',
              onClick: function () { setTab('milestones'); },
              className: 'rounded-full px-3.5 py-1 text-[12px] font-semibold transition-all ' +
                (tab === 'milestones' ? 'bg-[#0022AB] text-white shadow-[0_2px_8px_rgba(0,34,171,0.2)]' : 'text-[#64748B] hover:text-[#0F172A]')
            }, 'Milestones (' + totalMilestonesCount + ')')
          ),
          h('div', { className: 'inline-flex rounded-full border border-[#DCE4F2] bg-white p-0.5' },
            SYSTEM_TABS.map(function (s) {
              var active = activeSys === s.id;
              var cnt = tab === 'modules'
                ? (Array.isArray(modulesBySys[s.id]) ? modulesBySys[s.id].length : 0)
                : (Array.isArray(milestonesBySys[s.id]) ? milestonesBySys[s.id].length : 0);
              return h('button', {
                key: s.id,
                type: 'button',
                title: s.fullName,
                onClick: function () { setActiveSys(s.id); },
                className: 'rounded-full px-3 py-1 text-[11.5px] font-semibold transition-all ' +
                  (active ? 'bg-[#0F172A] text-white shadow-sm' : 'text-[#64748B] hover:text-[#0F172A]')
              }, s.label + ' (' + cnt + ')');
            })
          )
        ),

        h('div', { className: 'flex-1 overflow-y-auto p-6 space-y-4' },
          tab === 'modules'
            ? h(React.Fragment, null,
                h('form', { onSubmit: addModule, className: 'rounded-[12px] border border-[#E2E8F4] bg-[#FAFBFD] p-3 space-y-2' },
                  h('div', { className: 'flex gap-2' },
                    h('input', {
                      type: 'text',
                      value: newMod,
                      onChange: function (e) { setNewMod(e.target.value); },
                      placeholder: 'New module name...',
                      className: 'h-[34px] flex-1 rounded-[9px] border border-[#D4DFEE] bg-white px-3 text-[12.5px] outline-none'
                    }),
                    h('button', {
                      type: 'submit',
                      className: 'h-[34px] shrink-0 rounded-full bg-[#0022AB] px-4 text-[12px] font-semibold text-white hover:bg-[#00187A]'
                    }, '+ Add Module')
                  ),
                  h('input', {
                    type: 'text',
                    value: newModDesc,
                    onChange: function (e) { setNewModDesc(e.target.value); },
                    placeholder: 'Scope description (optional, helps AI auto-matching)',
                    className: 'h-[30px] w-full rounded-[8px] border border-[#E2E8F4] bg-white px-3 text-[11.5px] text-[#475569] outline-none'
                  })
                ),
                curModules.length === 0
                  ? h('div', { className: 'py-10 text-center text-[12px] text-[#94A3B8]' }, 'No modules configured for this system')
                  : h('div', { className: 'space-y-2' },
                      curModules.map(function (mod) {
                        var desc = modDescs[mod] || '';
                        return h('div', {
                          key: mod,
                          className: 'flex items-start justify-between gap-3 rounded-[12px] border border-[#E6ECF5] bg-white px-3.5 py-2.5'
                        },
                          h('div', { className: 'min-w-0 flex-1' },
                            h('div', { className: 'text-[12.5px] font-semibold text-[#0F172A]' }, mod),
                            desc && h('div', { className: 'mt-0.5 text-[11px] leading-relaxed text-[#64748B]' }, desc)
                          ),
                          h('button', {
                            type: 'button',
                            onClick: function () { removeModule(mod); },
                            className: 'shrink-0 text-[11.5px] text-[#94A3B8] hover:text-[#DC2626]'
                          }, 'Remove')
                        );
                      })
                    )
              )
            : h(React.Fragment, null,
                h('form', { onSubmit: addMilestone, className: 'rounded-[12px] border border-[#E2E8F4] bg-[#FAFBFD] p-3.5 space-y-2.5' },
                  h('div', { className: 'grid grid-cols-1 gap-2 sm:grid-cols-3' },
                    h('input', {
                      type: 'text',
                      value: msName,
                      onChange: function (e) { setMsName(e.target.value); },
                      placeholder: 'New milestone name...',
                      className: 'h-[32px] sm:col-span-2 rounded-[8px] border border-[#D4DFEE] bg-white px-2.5 text-[12px] outline-none'
                    }),
                    h('input', {
                      type: 'text',
                      value: msQuarter,
                      onChange: function (e) { setMsQuarter(e.target.value); },
                      placeholder: 'Quarter (e.g. 2027-Q1)',
                      className: 'h-[32px] rounded-[8px] border border-[#D4DFEE] bg-white px-2.5 text-[12px] outline-none'
                    })
                  ),
                  h('div', { className: 'grid grid-cols-1 gap-2 sm:grid-cols-3' },
                    h('input', {
                      type: 'text',
                      value: msDesc,
                      onChange: function (e) { setMsDesc(e.target.value); },
                      placeholder: 'Scope description (helps AI match this milestone)',
                      className: 'h-[32px] sm:col-span-2 rounded-[8px] border border-[#D4DFEE] bg-white px-2.5 text-[12px] outline-none'
                    }),
                    h(window.KorinDateInput, {
                      value: msDate,
                      onChange: setMsDate,
                      placeholder: 'Target date',
                      className: 'h-[32px] w-full rounded-[8px] border border-[#D4DFEE] bg-white px-2.5 text-[12px]',
                      valueClassName: 'font-medium text-[#334155]'
                    })
                  ),
                  h('div', { className: 'flex justify-end' },
                    h('button', {
                      type: 'submit',
                      className: 'rounded-full bg-[#0022AB] px-3.5 py-1 text-[11.5px] font-semibold text-white hover:bg-[#00187A]'
                    }, '+ Add Milestone')
                  )
                ),
                curMilestones.length === 0
                  ? h('div', { className: 'py-10 text-center text-[12px] text-[#94A3B8]' }, 'No milestones configured for this system')
                  : h('div', { className: 'space-y-2' },
                      curMilestones.map(function (ms) {
                        return h('div', { key: ms.name, className: 'flex items-start justify-between gap-3 rounded-[12px] border border-[#E7EDF6] bg-white px-3.5 py-2.5' },
                          h('div', { className: 'min-w-0 flex-1' },
                            h('div', { className: 'flex flex-wrap items-center gap-2' },
                              h('span', { className: 'text-[12.5px] font-semibold text-[#0F172A]' }, ms.name),
                              ms.quarter && h('span', { className: 'rounded-full bg-[#EEF3FE] px-2 py-0.5 text-[10.5px] font-semibold text-[#0022AB]' }, ms.quarter),
                              ms.targetDate && h('span', { className: 'text-[11px] text-[#64748B] tabular-nums' }, ms.targetDate)
                            ),
                            ms.description && h('div', { className: 'mt-0.5 text-[11.5px] text-[#64748B]' }, ms.description)
                          ),
                          h('button', {
                            type: 'button',
                            onClick: function () { removeMilestone(ms.name); },
                            className: 'text-[11.5px] text-[#94A3B8] hover:text-[#DC2626]'
                          }, 'Remove')
                        );
                      })
                    )
              )
        ),

        h('div', { className: 'flex items-center justify-end gap-2.5 border-t border-[#EEF2F8] bg-[#F8FAFD] px-6 py-3.5' },
          h('button', {
            type: 'button',
            onClick: onClose,
            className: 'rounded-full border border-[#D4DFEE] bg-white px-4 py-1.5 text-[12px] font-medium text-[#475569] hover:text-[#0F172A]'
          }, 'Cancel'),
          h('button', {
            type: 'button',
            disabled: saving,
            onClick: handleSave,
            className: 'rounded-full bg-[#0022AB] px-5 py-1.5 text-[12px] font-semibold text-white hover:bg-[#00187A] disabled:opacity-50 shadow-[0_3px_10px_rgba(0,34,171,0.2)]'
          }, saving ? 'Saving...' : 'Save')
        )
      )
    );

    return (window.ReactDOM && window.ReactDOM.createPortal && document.body)
      ? window.ReactDOM.createPortal(modalEl, document.body)
      : modalEl;
  }

  window.MetaDictModal = MetaDictModal;
})();
