(function () {
  var React = window.React;
  var ReactDOM = window.ReactDOM;
  if (!React) return;
  var h = React.createElement;
  var useState = React.useState;
  var useEffect = React.useEffect;

  var PLUGIN_VERSION = 'v1.0.1';
  function tr(en, zh) {
    return (window.KorinI18n && window.KorinI18n.isZh()) ? zh : en;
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

  function flattenBySys(bySys, sysList) {
    var seen = {};
    var out = [];
    (sysList || []).forEach(function (s) {
      (Array.isArray(bySys && bySys[s.id]) ? bySys[s.id] : []).forEach(function (m) {
        var t = String(m || '').trim();
        if (t && !seen[t]) { seen[t] = true; out.push(t); }
      });
    });
    return out;
  }

  function flattenMilestonesBySys(bySys, sysList) {
    var seen = {};
    var out = [];
    (sysList || []).forEach(function (s) {
      normalizeMsList(bySys && bySys[s.id]).forEach(function (m) {
        if (!seen[m.name]) { seen[m.name] = true; out.push(m); }
      });
    });
    return out;
  }

  function SettingsView(props) {
    var dict = (props && props.metaDict) || { systems: [], stakeholders: [], modulesBySystem: {}, moduleDescriptions: {}, milestonesBySystem: {} };
    var onSaveMetaDict = (props && props.onSaveMetaDict) || function () { return Promise.resolve(); };
    var onOpenWecomImport = (props && props.onOpenWecomImport) || function () {};
    var onExportWecom = (props && props.onExportWecom) || function () {};

    var api = window.CoreStudioDesktopApi;

    var _activeMenu = useState('general'); // 'general' | 'systems' | 'stakeholders' | 'integrations' | 'about'
    var activeMenu = _activeMenu[0], setActiveMenu = _activeMenu[1];
    var currentLang = window.KorinI18n ? window.KorinI18n.getLang() : 'en';

    // Workspace config state
    var _systems = useState([]);
    var systems = _systems[0], setSystems = _systems[1];
    var _activeSys = useState('');
    var activeSys = _activeSys[0], setActiveSys = _activeSys[1];
    var _modulesBySys = useState({});
    var modulesBySys = _modulesBySys[0], setModulesBySys = _modulesBySys[1];
    var _modDescs = useState({});
    var modDescs = _modDescs[0], setModDescs = _modDescs[1];
    var _milestonesBySys = useState({});
    var milestonesBySys = _milestonesBySys[0], setMilestonesBySys = _milestonesBySys[1];
    var _stakeholders = useState([]);
    var stakeholders = _stakeholders[0], setStakeholders = _stakeholders[1];

    // Unified Add/Edit Modal state
    var _modal = useState(null); // { kind, mode, originalKey, name, label, description, quarter, targetDate, error }
    var modal = _modal[0], setModal = _modal[1];

    var _toast = useState('');
    var toast = _toast[0], setToast = _toast[1];
    var _exporting = useState(false);
    var exporting = _exporting[0], setExporting = _exporting[1];

    // Integrations & Storage live status
    var _pzStatus = useState({ loading: true, ok: false, data: null, error: '' });
    var pzStatus = _pzStatus[0], setPzStatus = _pzStatus[1];
    var _pzRemoved = useState(function () {
      try { return window.localStorage.getItem('korin_integration_pz_removed') === '1'; } catch (e) { return false; }
    });
    var pzRemoved = _pzRemoved[0], setPzRemoved = _pzRemoved[1];
    var _expandedCap = useState({});
    var expandedCap = _expandedCap[0], setExpandedCap = _expandedCap[1];
    var _storageInfo = useState(null);
    var storageInfo = _storageInfo[0], setStorageInfo = _storageInfo[1];
    var _verInfo = useState({ checking: false, updating: false, currentVersion: '1.0.1', remoteVersion: '', currentCommit: '', remoteCommit: '', hasUpdate: false, isGitRepo: false, checked: false, message: '', error: '', needsRestart: false, changes: [] });
    var verInfo = _verInfo[0], setVerInfo = _verInfo[1];

    function flashToast(msg) {
      setToast(msg);
      window.clearTimeout(window.__korinSettingsToastTimer);
      window.__korinSettingsToastTimer = window.setTimeout(function () { setToast(''); }, 2200);
    }

    // Close modal on Escape
    useEffect(function () {
      if (!modal) return;
      var onKey = function (e) { if (e.key === 'Escape') setModal(null); };
      window.addEventListener('keydown', onKey);
      return function () { window.removeEventListener('keydown', onKey); };
    }, [Boolean(modal)]);

    // Sync from metaDict prop
    useEffect(function () {
      var rawSys = Array.isArray(dict.systems) ? dict.systems : [];
      var initSys = rawSys.map(function (s) {
        var id = typeof s === 'string' ? s.trim() : String((s && (s.id || s.name)) || '').trim();
        var label = typeof s === 'string' ? id : String((s && (s.label || s.short || s.id)) || id).trim();
        var description = typeof s === 'string' ? '' : String((s && (s.description || s.desc || s.hint)) || '').trim();
        return { id: id, label: label || id, fullName: id, description: description };
      }).filter(function (s) { return Boolean(s.id); });
      setSystems(initSys);
      setActiveSys(function (prev) {
        return initSys.some(function (s) { return s.id === prev; }) ? prev : (initSys[0] ? initSys[0].id : '');
      });
      var src = dict.modulesBySystem || {};
      var nextMods = {};
      initSys.forEach(function (s) {
        nextMods[s.id] = Array.isArray(src[s.id]) ? src[s.id].slice() : [];
      });
      setModulesBySys(nextMods);
      setModDescs(Object.assign({}, dict.moduleDescriptions || {}));
      var msSrc = dict.milestonesBySystem || {};
      var nextMs = {};
      initSys.forEach(function (s) {
        nextMs[s.id] = Array.isArray(msSrc[s.id]) ? normalizeMsList(msSrc[s.id]) : [];
      });
      setMilestonesBySys(nextMs);
      setStakeholders(Array.isArray(dict.stakeholders) ? dict.stakeholders.slice() : []);
    }, [dict]);

    function loadIntegrations() {
      if (!api) return;
      if (api.pzWhoami) {
        setPzStatus(function (p) { return Object.assign({}, p, { loading: true }); });
        api.pzWhoami().then(function (res) {
          setPzStatus({ loading: false, ok: Boolean(res && res.ok !== false), data: res && (res.data || res), error: '' });
        }).catch(function (err) {
          setPzStatus({ loading: false, ok: false, data: null, error: (err && err.message) || 'Not connected' });
        });
      } else {
        setPzStatus({ loading: false, ok: false, data: null, error: 'Unavailable' });
      }
      if (api.getStorageInfo) {
        api.getStorageInfo().then(function (info) { setStorageInfo(info || null); }).catch(function () {});
      }
    }

    function checkForUpdates(manual) {
      if (!api || !api.pluginVersionCheck) {
        if (manual) flashToast('Please restart DSH Desktop (Cmd + Q) to enable update check');
        return;
      }
      setVerInfo(function (p) { return Object.assign({}, p, { checking: true, error: '' }); });
      api.pluginVersionCheck().then(function (res) {
        var hasUpd = Boolean(res && res.hasUpdate);
        var checkErr = (res && res.checkError) || '';
        setVerInfo(function (p) {
          return Object.assign({}, p, {
            checking: false,
            checked: true,
            currentVersion: (res && res.currentVersion) || p.currentVersion,
            remoteVersion: (res && res.remoteVersion) || '',
            currentCommit: (res && res.currentCommit) || '',
            remoteCommit: (res && res.remoteCommit) || '',
            isGitRepo: Boolean(res && res.isGitRepo),
            hasUpdate: hasUpd,
            changes: Array.isArray(res && res.changes) ? res.changes : [],
            error: checkErr
          });
        });
        if (manual) {
          if (hasUpd) {
            flashToast('New version available' + (res && res.remoteVersion ? (' (v' + res.remoteVersion + ')') : '') + ' — ready to update');
          } else if (checkErr) {
            flashToast(checkErr);
          } else {
            flashToast('You are on the latest version');
          }
        }
      }).catch(function (err) {
        var msg = (err && err.message) || 'Check failed';
        setVerInfo(function (p) { return Object.assign({}, p, { checking: false, error: msg }); });
        if (manual) flashToast(msg);
      });
    }

    function runManualUpdate() {
      if (!api || !api.pluginUpdate) return;
      setVerInfo(function (p) { return Object.assign({}, p, { updating: true, error: '', message: '' }); });
      api.pluginUpdate().then(function (res) {
        setVerInfo(function (p) {
          return Object.assign({}, p, {
            updating: false,
            hasUpdate: false,
            changes: [],
            currentVersion: (res && res.newVersion) || p.currentVersion,
            needsRestart: Boolean(res && res.needsRestart),
            message: (res && res.output) || 'Updated successfully.'
          });
        });
        flashToast('Updated! Please restart DSH Desktop (Cmd + Q)');
      }).catch(function (err) {
        var msg = (err && err.message) || 'Update failed';
        setVerInfo(function (p) { return Object.assign({}, p, { updating: false, error: msg }); });
        flashToast(msg);
      });
    }

    useEffect(function () {
      loadIntegrations();
      checkForUpdates(false);
    }, []);

    function persistWorkspace(nextSys, nextMods, nextDescs, nextMs, nextStakes, msg) {
      var payload = {
        systems: nextSys.map(function (s) { return { id: s.id, label: s.label, description: s.description || '' }; }),
        systemsConfigured: true,
        stakeholders: nextStakes,
        modulesBySystem: nextMods,
        moduleDescriptions: nextDescs,
        modules: flattenBySys(nextMods, nextSys),
        milestonesBySystem: nextMs,
        milestones: flattenMilestonesBySys(nextMs, nextSys)
      };
      Promise.resolve(onSaveMetaDict(payload)).then(function () {
        flashToast(msg || 'Settings saved');
      });
    }

    function updateModalField(key, val) {
      setModal(function (prev) {
        if (!prev) return prev;
        var next = Object.assign({}, prev, { error: '' });
        next[key] = val;
        return next;
      });
    }

    function handleModalSubmit(e) {
      e.preventDefault();
      if (!modal) return;
      var name = String(modal.name || '').trim();
      if (!name) {
        updateModalField('error', 'Name is required.');
        return;
      }

      if (modal.kind === 'system') {
        var label = String(modal.label || '').trim() || name;
        var desc = String(modal.description || '').trim();
        if (modal.mode === 'add') {
          if (systems.some(function (s) { return s.id === name; })) {
            updateModalField('error', 'System "' + name + '" already exists.');
            return;
          }
          var nextSys = systems.concat([{ id: name, label: label, fullName: name, description: desc }]);
          var nextMods = Object.assign({}, modulesBySys);
          if (!Array.isArray(nextMods[name])) nextMods[name] = [];
          var nextMs = Object.assign({}, milestonesBySys);
          if (!Array.isArray(nextMs[name])) nextMs[name] = [{ name: '常规迭代', targetDate: '', quarter: '', description: '' }];
          setSystems(nextSys);
          setModulesBySys(nextMods);
          setMilestonesBySys(nextMs);
          if (!activeSys) setActiveSys(name);
          setModal(null);
          persistWorkspace(nextSys, nextMods, modDescs, nextMs, stakeholders, 'System added');
          return;
        }
        var oldId = modal.originalKey;
        if (name !== oldId && systems.some(function (s) { return s.id === name; })) {
          updateModalField('error', 'System "' + name + '" already exists.');
          return;
        }
        var editedSys = systems.map(function (s) {
          return s.id === oldId ? { id: name, label: label, fullName: name, description: desc } : s;
        });
        var editedMods = Object.assign({}, modulesBySys);
        var editedMs = Object.assign({}, milestonesBySys);
        if (name !== oldId) {
          editedMods[name] = Array.isArray(editedMods[oldId]) ? editedMods[oldId] : [];
          delete editedMods[oldId];
          editedMs[name] = Array.isArray(editedMs[oldId]) ? editedMs[oldId] : [];
          delete editedMs[oldId];
          if (activeSys === oldId) setActiveSys(name);
        }
        setSystems(editedSys);
        setModulesBySys(editedMods);
        setMilestonesBySys(editedMs);
        setModal(null);
        persistWorkspace(editedSys, editedMods, modDescs, editedMs, stakeholders, 'System updated');
        return;
      }

      if (modal.kind === 'module') {
        if (!activeSys) return;
        var curM = Array.isArray(modulesBySys[activeSys]) ? modulesBySys[activeSys] : [];
        var mDesc = String(modal.description || '').trim();
        var nextModDescs = Object.assign({}, modDescs);
        if (modal.mode === 'add') {
          if (curM.indexOf(name) >= 0) {
            updateModalField('error', 'Module "' + name + '" already exists.');
            return;
          }
          var addedMods = Object.assign({}, modulesBySys);
          addedMods[activeSys] = curM.concat([name]);
          if (mDesc) nextModDescs[name] = mDesc;
          setModulesBySys(addedMods);
          setModDescs(nextModDescs);
          setModal(null);
          persistWorkspace(systems, addedMods, nextModDescs, milestonesBySys, stakeholders, 'Module added');
          return;
        }
        var oldMod = modal.originalKey;
        if (name !== oldMod && curM.indexOf(name) >= 0) {
          updateModalField('error', 'Module "' + name + '" already exists.');
          return;
        }
        var updatedMods = Object.assign({}, modulesBySys);
        updatedMods[activeSys] = curM.map(function (m) { return m === oldMod ? name : m; });
        if (name !== oldMod) delete nextModDescs[oldMod];
        if (mDesc) nextModDescs[name] = mDesc;
        else delete nextModDescs[name];
        setModulesBySys(updatedMods);
        setModDescs(nextModDescs);
        setModal(null);
        persistWorkspace(systems, updatedMods, nextModDescs, milestonesBySys, stakeholders, 'Module updated');
        return;
      }

      if (modal.kind === 'milestone') {
        if (!activeSys) return;
        var curMs = Array.isArray(milestonesBySys[activeSys]) ? milestonesBySys[activeSys] : [];
        var msObj = {
          name: name,
          quarter: String(modal.quarter || '').trim(),
          targetDate: String(modal.targetDate || '').trim(),
          description: String(modal.description || '').trim()
        };
        if (modal.mode === 'add') {
          if (curMs.some(function (m) { return m.name === name; })) {
            updateModalField('error', 'Milestone "' + name + '" already exists.');
            return;
          }
          var addedMs = Object.assign({}, milestonesBySys);
          addedMs[activeSys] = curMs.concat([msObj]);
          setMilestonesBySys(addedMs);
          setModal(null);
          persistWorkspace(systems, modulesBySys, modDescs, addedMs, stakeholders, 'Milestone added');
          return;
        }
        var oldMsName = modal.originalKey;
        if (name !== oldMsName && curMs.some(function (m) { return m.name === name; })) {
          updateModalField('error', 'Milestone "' + name + '" already exists.');
          return;
        }
        var updatedMs = Object.assign({}, milestonesBySys);
        updatedMs[activeSys] = curMs.map(function (m) { return m.name === oldMsName ? msObj : m; });
        setMilestonesBySys(updatedMs);
        setModal(null);
        persistWorkspace(systems, modulesBySys, modDescs, updatedMs, stakeholders, 'Milestone updated');
        return;
      }

      if (modal.kind === 'stakeholder') {
        if (modal.mode === 'add') {
          if (stakeholders.indexOf(name) >= 0) {
            updateModalField('error', 'Stakeholder "' + name + '" already exists.');
            return;
          }
          var addedSt = stakeholders.concat([name]);
          setStakeholders(addedSt);
          setModal(null);
          persistWorkspace(systems, modulesBySys, modDescs, milestonesBySys, addedSt, 'Stakeholder added');
          return;
        }
        var oldSt = modal.originalKey;
        if (name !== oldSt && stakeholders.indexOf(name) >= 0) {
          updateModalField('error', 'Stakeholder "' + name + '" already exists.');
          return;
        }
        var updatedSt = stakeholders.map(function (x) { return x === oldSt ? name : x; });
        setStakeholders(updatedSt);
        setModal(null);
        persistWorkspace(systems, modulesBySys, modDescs, milestonesBySys, updatedSt, 'Stakeholder updated');
      }
    }

    function removeSystem(sysId) {
      var nextSys = systems.filter(function (s) { return s.id !== sysId; });
      setSystems(nextSys);
      if (activeSys === sysId) setActiveSys(nextSys[0] ? nextSys[0].id : '');
      persistWorkspace(nextSys, modulesBySys, modDescs, milestonesBySys, stakeholders, 'System removed');
    }

    function removeModule(name) {
      var cur = Array.isArray(modulesBySys[activeSys]) ? modulesBySys[activeSys] : [];
      var nextMods = Object.assign({}, modulesBySys);
      nextMods[activeSys] = cur.filter(function (m) { return m !== name; });
      setModulesBySys(nextMods);
      persistWorkspace(systems, nextMods, modDescs, milestonesBySys, stakeholders, 'Module removed');
    }

    function removeMilestone(name) {
      var cur = Array.isArray(milestonesBySys[activeSys]) ? milestonesBySys[activeSys] : [];
      var nextMs = Object.assign({}, milestonesBySys);
      nextMs[activeSys] = cur.filter(function (m) { return m.name !== name; });
      setMilestonesBySys(nextMs);
      persistWorkspace(systems, modulesBySys, modDescs, nextMs, stakeholders, 'Milestone removed');
    }

    function removeStakeholder(val) {
      var nextStakes = stakeholders.filter(function (x) { return x !== val; });
      setStakeholders(nextStakes);
      persistWorkspace(systems, modulesBySys, modDescs, milestonesBySys, nextStakes, 'Stakeholder removed');
    }

    var curModules = Array.isArray(modulesBySys[activeSys]) ? modulesBySys[activeSys] : [];
    var curMilestones = Array.isArray(milestonesBySys[activeSys]) ? milestonesBySys[activeSys] : [];
    var totalModules = flattenBySys(modulesBySys, systems).length;
    var totalMilestones = systems.reduce(function (sum, s) {
      return sum + (Array.isArray(milestonesBySys[s.id]) ? milestonesBySys[s.id].length : 0);
    }, 0);

    var navGroups = [
      {
        title: tr('WORKSPACE', '工作台'),
        items: [
          { key: 'general', label: tr('General', '通用与语言') },
          { key: 'systems', label: tr('Systems', '系统与模块'), count: systems.length },
          { key: 'stakeholders', label: tr('Stakeholders', '业务方'), count: stakeholders.length }
        ]
      },
      {
        title: tr('CONNECTIONS', '外部集成'),
        items: [
          { key: 'integrations', label: tr('MCP & CLI', 'MCP 与 CLI'), count: pzRemoved ? 0 : (pzStatus.ok ? 1 : 0) }
        ]
      },
      {
        title: tr('ABOUT', '关于'),
        items: [
          { key: 'about', label: tr('About', '版本与更新') }
        ]
      }
    ];

    var selectedSystem = systems.find(function (s) { return s.id === activeSys; }) || systems[0] || null;

    // Unified Add/Edit Modal
    var modalEl = modal && (function () {
      var titleMap = {
        system: modal.mode === 'add' ? 'Add System' : 'Edit System',
        module: modal.mode === 'add' ? 'Add Module' : 'Edit Module',
        milestone: modal.mode === 'add' ? 'Add Milestone' : 'Edit Milestone',
        stakeholder: modal.mode === 'add' ? 'Add Stakeholder' : 'Edit Stakeholder'
      };
      var overlay = h('div', {
        style: { position: 'fixed', inset: 0, zIndex: 200 },
        className: 'flex items-center justify-center bg-slate-900/25 backdrop-blur-[2px] p-6',
        onClick: function (e) { if (e.target === e.currentTarget) setModal(null); }
      },
        h('form', {
          onSubmit: handleModalSubmit,
          className: 'w-full max-w-[480px] overflow-hidden rounded-[20px] border border-[#DCE4F2] bg-white shadow-[0_24px_70px_rgba(15,23,42,0.2)] animate-fadeIn'
        },
          h('div', { className: 'flex items-center justify-between border-b border-[#EEF2F8] px-5 py-4' },
            h('div', null,
              h('h3', { className: 'text-[15px] font-bold text-[#0F172A]' }, titleMap[modal.kind] || 'Edit'),
              (modal.kind === 'module' || modal.kind === 'milestone') && activeSys && h('p', { className: 'mt-0.5 text-[11.5px] text-[#64748B]' }, 'System: ' + activeSys)
            ),
            h('button', {
              type: 'button',
              onClick: function () { setModal(null); },
              className: 'flex h-7 w-7 items-center justify-center rounded-full text-[16px] text-[#94A3B8] hover:bg-[#F1F5F9] hover:text-[#0F172A] cursor-pointer'
            }, '×')
          ),

          h('div', { className: 'p-5 space-y-3.5' },
            h('div', { className: 'space-y-1' },
              h('label', { className: 'text-[11.5px] font-semibold text-[#475569]' },
                modal.kind === 'system' ? 'System Name' : (modal.kind === 'module' ? 'Module Name' : (modal.kind === 'milestone' ? 'Milestone Name' : 'Stakeholder / Team Name'))
              ),
              h('input', {
                type: 'text',
                autoFocus: true,
                value: modal.name || '',
                onChange: function (e) { updateModalField('name', e.target.value); },
                placeholder: modal.kind === 'system'
                  ? 'e.g. Sky, Control Tower'
                  : (modal.kind === 'module' ? 'e.g. Order Center' : (modal.kind === 'milestone' ? 'e.g. M1 Launch' : 'e.g. Ops, Finance, Sales')),
                className: 'h-9 w-full rounded-[10px] border border-[#D4DFEE] bg-[#FAFBFD] px-3 text-[13px] text-[#0F172A] outline-none focus:border-[#0022AB] focus:bg-white'
              })
            ),

            modal.kind === 'system' && h('div', { className: 'space-y-1' },
              h('label', { className: 'text-[11.5px] font-semibold text-[#475569]' }, 'Short Tag (optional)'),
              h('input', {
                type: 'text',
                value: modal.label || '',
                onChange: function (e) { updateModalField('label', e.target.value); },
                placeholder: 'e.g. Sky, CT (defaults to system name)',
                className: 'h-9 w-full rounded-[10px] border border-[#D4DFEE] bg-[#FAFBFD] px-3 text-[12.5px] text-[#0F172A] outline-none focus:border-[#0022AB] focus:bg-white'
              })
            ),

            modal.kind === 'milestone' && h('div', { className: 'grid grid-cols-2 gap-3' },
              h('div', { className: 'space-y-1' },
                h('label', { className: 'text-[11.5px] font-semibold text-[#475569]' }, 'Quarter (optional)'),
                h('input', {
                  type: 'text',
                  value: modal.quarter || '',
                  onChange: function (e) { updateModalField('quarter', e.target.value); },
                  placeholder: 'e.g. 2027-Q1',
                  className: 'h-9 w-full rounded-[10px] border border-[#D4DFEE] bg-[#FAFBFD] px-3 text-[12.5px] text-[#0F172A] outline-none focus:border-[#0022AB] focus:bg-white'
                })
              ),
              h('div', { className: 'space-y-1' },
                h('label', { className: 'text-[11.5px] font-semibold text-[#475569]' }, 'Target Date (optional)'),
                window.KorinDateInput
                  ? h(window.KorinDateInput, {
                      value: modal.targetDate || '',
                      onChange: function (v) { updateModalField('targetDate', v); },
                      placeholder: 'Select date'
                    })
                  : h('input', {
                      type: 'date',
                      value: modal.targetDate || '',
                      onChange: function (e) { updateModalField('targetDate', e.target.value); },
                      className: 'h-9 w-full rounded-[10px] border border-[#D4DFEE] bg-[#FAFBFD] px-2.5 text-[12px]'
                    })
              )
            ),

            (modal.kind === 'system' || modal.kind === 'module' || modal.kind === 'milestone') && h('div', { className: 'space-y-1' },
              h('label', { className: 'text-[11.5px] font-semibold text-[#475569]' },
                modal.kind === 'system' ? 'Scope / AI Routing Hint (optional)' : 'Scope Description (optional)'
              ),
              h('textarea', {
                rows: 3,
                value: modal.description || '',
                onChange: function (e) { updateModalField('description', e.target.value); },
                placeholder: modal.kind === 'system'
                  ? 'Describe what belongs to this system so AI can route incoming specs automatically...'
                  : 'Helps AI auto-match specs to this item...',
                className: 'w-full resize-none rounded-[10px] border border-[#D4DFEE] bg-[#FAFBFD] px-3 py-2 text-[12.5px] leading-relaxed text-[#334155] outline-none focus:border-[#0022AB] focus:bg-white'
              })
            ),

            modal.error && h('div', { className: 'rounded-[9px] border border-[#FECDD3] bg-[#FFF1F2] px-3 py-2 text-[12px] font-medium text-[#BE123C]' }, modal.error)
          ),

          h('div', { className: 'flex items-center justify-end gap-2 border-t border-[#EEF2F8] bg-[#FAFBFD] px-5 py-3' },
            h('button', {
              type: 'button',
              onClick: function () { setModal(null); },
              className: 'rounded-full border border-[#D4DFEE] bg-white px-4 py-1.5 text-[12px] font-medium text-[#475569] hover:text-[#0F172A] cursor-pointer'
            }, 'Cancel'),
            h('button', {
              type: 'submit',
              className: 'rounded-full bg-[#0022AB] px-5 py-1.5 text-[12px] font-semibold text-white hover:bg-[#00187A] shadow-[0_3px_10px_rgba(0,34,171,0.2)] cursor-pointer'
            }, modal.mode === 'add' ? 'Add' : 'Save')
          )
        )
      );
      return (ReactDOM && ReactDOM.createPortal && document.body) ? ReactDOM.createPortal(overlay, document.body) : overlay;
    })();

    return h('div', { className: 'mx-auto w-full max-w-[1440px] px-5 pt-6 pb-28 space-y-5 animate-fadeIn' },
      toast && h('div', { className: 'fixed top-5 left-1/2 -translate-x-1/2 z-[1400] rounded-full bg-[#0F172A] px-4 py-2 text-[12.5px] font-medium text-white shadow-lg' }, toast),
      modalEl,

      // Top Page Header (matching Inbox & Daily)
      h('header', { className: 'flex flex-wrap items-end justify-between gap-4' },
        h('div', null,
          h('h1', { className: 'text-[26px] font-bold tracking-[-0.025em] text-[#0F172A] leading-tight' }, tr('Settings', '设置')),
          h('p', { className: 'mt-1 text-[12.5px] text-[#64748B]' }, tr('Manage systems, modules, milestones, stakeholders, CLI integrations & local data', '管理产品系统、模块、里程碑、业务方、外部集成与本地数据'))
        )
      ),

      h('div', { className: 'grid grid-cols-1 md:grid-cols-[224px_minmax(0,1fr)] gap-6 items-start' },
        // LEFT SIDEBAR MENU
        h('aside', { className: 'rounded-[18px] border border-[#E2E8F0] bg-white p-3.5 shadow-[0_4px_18px_rgba(15,23,42,0.03)] space-y-4 md:sticky md:top-5' },
          navGroups.map(function (grp) {
            return h('div', { key: grp.title, className: 'space-y-1' },
              h('div', { className: 'px-2.5 text-[10px] font-bold tracking-wider text-[#94A3B8] uppercase' }, grp.title),
              h('div', { className: 'space-y-0.5' },
                grp.items.map(function (it) {
                  var active = activeMenu === it.key;
                  return h('button', {
                    key: it.key,
                    type: 'button',
                    onClick: function () { setActiveMenu(it.key); },
                    className: 'flex w-full items-center justify-between rounded-[10px] px-2.5 py-2 text-left text-[12.5px] transition cursor-pointer ' + (
                      active
                        ? 'bg-[#EEF3FE] font-semibold text-[#0022AB]'
                        : 'font-medium text-[#475569] hover:bg-[#F8FAFC] hover:text-[#0F172A]'
                    )
                  },
                    h('span', null, it.label),
                    it.count !== undefined && h('span', {
                      className: 'rounded-full px-1.5 py-0.5 text-[10.5px] tabular-nums ' + (
                        active ? 'bg-white/80 text-[#0022AB]' : 'text-[#94A3B8]'
                      )
                    }, it.count)
                  );
                })
              )
            );
          })
        ),

        // RIGHT CONTENT PANEL
        h('main', { className: 'min-w-0 space-y-4' },
          // General & Language
          activeMenu === 'general' && h('div', { className: 'space-y-4' },
            h('section', { className: 'rounded-[20px] border border-[#E2E8F0] bg-white p-6 shadow-[0_4px_20px_rgba(15,23,42,0.03)] space-y-5' },
              h('div', { className: 'space-y-1' },
                h('h2', { className: 'text-[16px] font-bold tracking-[-0.015em] text-[#0F172A]' }, tr('Interface Language', '界面语言')),
                h('p', { className: 'text-[12.5px] text-[#64748B]' }, tr('Switch all system UI labels between English and Simplified Chinese. Your own specs and tasks stay unchanged.', '切换工作台系统界面语言（英文 / 简体中文），仅影响系统菜单与提示，不改动已录入的业务数据。'))
              ),
              h('div', { className: 'grid grid-cols-1 sm:grid-cols-2 gap-3' },
                [
                  { id: 'en', title: 'English', subtitle: 'Default · Clean English workspace' },
                  { id: 'zh', title: '简体中文', subtitle: '全量统一中文界面' }
                ].map(function (opt) {
                  var selected = currentLang === opt.id;
                  return h('button', {
                    key: opt.id,
                    type: 'button',
                    onClick: function () {
                      if (window.KorinI18n) window.KorinI18n.setLang(opt.id);
                      flashToast(opt.id === 'zh' ? '已切换为简体中文' : 'Switched to English');
                    },
                    className: 'flex items-center justify-between rounded-[14px] border p-4 text-left transition-all cursor-pointer ' + (
                      selected
                        ? 'border-[#0022AB] bg-[#EEF3FE]/65 shadow-[0_4px_14px_rgba(0,34,171,0.08)]'
                        : 'border-[#E2E8F0] bg-[#FAFBFD] hover:border-[#94A3B8] hover:bg-white'
                    )
                  },
                    h('div', { className: 'space-y-0.5' },
                      h('div', { className: 'text-[14px] font-bold ' + (selected ? 'text-[#0022AB]' : 'text-[#0F172A]') }, opt.title),
                      h('div', { className: 'text-[11.5px] text-[#64748B]' }, opt.subtitle)
                    ),
                    h('span', {
                      className: 'flex h-5 w-5 items-center justify-center rounded-full border text-[11px] font-bold ' + (
                        selected
                          ? 'border-[#0022AB] bg-[#0022AB] text-white'
                          : 'border-[#CBD5E1] bg-white text-transparent'
                      )
                    }, '✓')
                  );
                })
              ),
              h('div', { className: 'rounded-[12px] border border-[#EEF2F8] bg-[#F8FAFD] px-4 py-3 text-[12px] text-[#64748B] flex flex-wrap items-center justify-between gap-2' },
                h('span', null, tr('Display Zoom Shortcuts (saved per device):', '界面缩放快捷键（本机独立记忆）：')),
                h('span', { className: 'font-mono text-[11.5px] text-[#334155]' }, 'Cmd/Ctrl + - / + / 0 · Ctrl + Scroll')
              )
            )
          ),

          // Systems (Unified Single-Canvas: System Switcher + Info + Modules + Milestones)
          activeMenu === 'systems' && h('div', { className: 'space-y-4' },
            // Top bar: System selector pills + Add System
            h('div', { className: 'flex flex-wrap items-center justify-between gap-3' },
              systems.length > 0
                ? h('div', { className: 'inline-flex flex-wrap items-center gap-1 rounded-full border border-[#DCE4F2] bg-white p-1 shadow-[0_2px_10px_rgba(15,23,42,0.035)]' },
                    systems.map(function (s) {
                      var active = selectedSystem && selectedSystem.id === s.id;
                      return h('button', {
                        key: s.id,
                        type: 'button',
                        onClick: function () { setActiveSys(s.id); },
                        className: 'rounded-full px-3.5 py-1.5 text-[12px] transition-all cursor-pointer ' + (
                          active
                            ? 'bg-[#0F172A] font-semibold text-white shadow-[0_2px_8px_rgba(15,23,42,0.16)]'
                            : 'font-medium text-[#64748B] hover:text-[#0F172A]'
                        )
                      }, s.label || s.id);
                    })
                  )
                : h('div', { className: 'text-[13px] font-medium text-[#64748B]' }, tr('No systems yet', '暂无产品系统')),
              h('button', {
                type: 'button',
                onClick: function () { setModal({ kind: 'system', mode: 'add', name: '', label: '', description: '' }); },
                className: 'h-9 shrink-0 rounded-full bg-[#0022AB] px-4 text-[12px] font-semibold text-white hover:bg-[#00187A] shadow-[0_3px_10px_rgba(0,34,171,0.2)] transition cursor-pointer'
              }, tr('+ Add System', '+ 新增系统'))
            ),

            !selectedSystem
              ? h('section', { className: 'rounded-[20px] border border-dashed border-[#CBD5E1] bg-white px-6 py-16 text-center' },
                  h('div', { className: 'text-[14.5px] font-semibold text-[#0F172A]' }, tr('No product systems configured', '尚未配置产品系统')),
                  h('p', { className: 'mt-1.5 text-[12.5px] text-[#94A3B8]' }, tr('Create your first system to organize modules, milestones, and AI routing.', '创建你的第一个产品系统，用于管理模块、里程碑与 AI 智能归类。'))
                )
              : h('section', { className: 'rounded-[20px] border border-[#E2E8F0] bg-white shadow-[0_4px_20px_rgba(15,23,42,0.03)] divide-y divide-[#F1F5F9]' },
                  // 1. System Overview
                  h('div', { className: 'flex items-start justify-between gap-4 px-6 py-5' },
                    h('div', { className: 'min-w-0 flex-1 space-y-1.5' },
                      h('div', { className: 'flex items-center gap-2.5' },
                        h('h2', { className: 'text-[17px] font-bold tracking-[-0.02em] text-[#0F172A]' }, selectedSystem.id),
                        selectedSystem.label !== selectedSystem.id && h('span', {
                          className: 'rounded-full bg-[#EEF3FE] px-2.5 py-0.5 text-[11px] font-semibold text-[#0022AB]'
                        }, selectedSystem.label)
                      ),
                      selectedSystem.description
                        ? h('p', { className: 'text-[12.5px] leading-relaxed text-[#475569]' }, selectedSystem.description)
                        : h('button', {
                            type: 'button',
                            onClick: function () {
                              setModal({
                                kind: 'system',
                                mode: 'edit',
                                originalKey: selectedSystem.id,
                                name: selectedSystem.id,
                                label: selectedSystem.label === selectedSystem.id ? '' : selectedSystem.label,
                                description: ''
                              });
                            },
                            className: 'text-[12px] text-[#94A3B8] hover:text-[#0022AB] transition cursor-pointer'
                          }, tr('+ Add scope / AI routing hint (optional)', '+ 补充系统职责 / AI 归类提示（可选）'))
                    ),
                    h('div', { className: 'flex items-center gap-3 shrink-0 pt-0.5' },
                      h('button', {
                        type: 'button',
                        onClick: function () {
                          setModal({
                            kind: 'system',
                            mode: 'edit',
                            originalKey: selectedSystem.id,
                            name: selectedSystem.id,
                            label: selectedSystem.label === selectedSystem.id ? '' : selectedSystem.label,
                            description: selectedSystem.description || ''
                          });
                        },
                        className: 'text-[12px] font-medium text-[#0022AB] hover:underline cursor-pointer'
                      }, tr('Edit', '编辑')),
                      h('button', {
                        type: 'button',
                        onClick: function () { removeSystem(selectedSystem.id); },
                        className: 'text-[12px] font-medium text-[#94A3B8] hover:text-[#DC2626] transition cursor-pointer'
                      }, tr('Remove', '移除'))
                    )
                  ),

                  // 2. Modules Section (clean hairline-divided rows)
                  h('div', { className: 'px-6 py-5 space-y-3' },
                    h('div', { className: 'flex items-center justify-between gap-3' },
                      h('div', { className: 'flex items-center gap-2' },
                        h('span', { className: 'text-[13px] font-bold text-[#0F172A]' }, tr('Modules', '功能模块')),
                        h('span', { className: 'text-[11.5px] font-medium text-[#94A3B8] tabular-nums' }, curModules.length)
                      ),
                      h('button', {
                        type: 'button',
                        onClick: function () { setModal({ kind: 'module', mode: 'add', name: '', description: '' }); },
                        className: 'text-[12px] font-semibold text-[#0022AB] hover:underline cursor-pointer'
                      }, tr('+ Add Module', '+ 新增模块'))
                    ),
                    curModules.length === 0
                      ? h('div', { className: 'py-4 text-[12px] text-[#94A3B8]' }, tr('No modules yet.', '暂无模块'))
                      : h('div', { className: 'divide-y divide-[#F1F5F9]' },
                          curModules.map(function (mod) {
                            var desc = modDescs[mod] || '';
                            return h('div', { key: mod, className: 'group flex items-start justify-between gap-4 py-3 first:pt-1 last:pb-1' },
                              h('div', { className: 'min-w-0 flex-1' },
                                h('div', { className: 'text-[13px] font-medium text-[#0F172A]' }, mod),
                                desc && h('div', { className: 'mt-0.5 text-[11.5px] leading-relaxed text-[#64748B]' }, desc)
                              ),
                              h('div', { className: 'flex items-center gap-3 shrink-0 opacity-0 group-hover:opacity-100 transition' },
                                h('button', {
                                  type: 'button',
                                  onClick: function () { setModal({ kind: 'module', mode: 'edit', originalKey: mod, name: mod, description: desc }); },
                                  className: 'text-[12px] font-medium text-[#0022AB] hover:underline cursor-pointer'
                                }, tr('Edit', '编辑')),
                                h('button', {
                                  type: 'button',
                                  onClick: function () { removeModule(mod); },
                                  className: 'text-[12px] text-[#94A3B8] hover:text-[#DC2626] cursor-pointer'
                                }, tr('Remove', '移除'))
                              )
                            );
                          })
                        )
                  ),

                  // 3. Milestones Section (clean hairline-divided rows)
                  h('div', { className: 'px-6 py-5 space-y-3' },
                    h('div', { className: 'flex items-center justify-between gap-3' },
                      h('div', { className: 'flex items-center gap-2' },
                        h('span', { className: 'text-[13px] font-bold text-[#0F172A]' }, tr('Milestones', '里程碑')),
                        h('span', { className: 'text-[11.5px] font-medium text-[#94A3B8] tabular-nums' }, curMilestones.length)
                      ),
                      h('button', {
                        type: 'button',
                        onClick: function () { setModal({ kind: 'milestone', mode: 'add', name: '', quarter: '', targetDate: '', description: '' }); },
                        className: 'text-[12px] font-semibold text-[#0022AB] hover:underline cursor-pointer'
                      }, tr('+ Add Milestone', '+ 新增里程碑'))
                    ),
                    curMilestones.length === 0
                      ? h('div', { className: 'py-4 text-[12px] text-[#94A3B8]' }, tr('No milestones yet.', '暂无里程碑'))
                      : h('div', { className: 'divide-y divide-[#F1F5F9]' },
                          curMilestones.map(function (ms) {
                            return h('div', { key: ms.name, className: 'group flex items-start justify-between gap-4 py-3 first:pt-1 last:pb-1' },
                              h('div', { className: 'min-w-0 flex-1' },
                                h('div', { className: 'flex flex-wrap items-center gap-2' },
                                  h('span', { className: 'text-[13px] font-medium text-[#0F172A]' }, ms.name),
                                  ms.quarter && h('span', { className: 'rounded-full bg-[#F1F5F9] px-2 py-0.5 text-[10.5px] font-medium text-[#475569]' }, ms.quarter),
                                  ms.targetDate && h('span', { className: 'text-[11px] text-[#94A3B8] tabular-nums' }, ms.targetDate)
                                ),
                                ms.description && h('div', { className: 'mt-0.5 text-[11.5px] leading-relaxed text-[#64748B]' }, ms.description)
                              ),
                              h('div', { className: 'flex items-center gap-3 shrink-0 opacity-0 group-hover:opacity-100 transition' },
                                h('button', {
                                  type: 'button',
                                  onClick: function () {
                                    setModal({
                                      kind: 'milestone',
                                      mode: 'edit',
                                      originalKey: ms.name,
                                      name: ms.name,
                                      quarter: ms.quarter || '',
                                      targetDate: ms.targetDate || '',
                                      description: ms.description || ''
                                    });
                                  },
                                  className: 'text-[12px] font-medium text-[#0022AB] hover:underline cursor-pointer'
                                }, tr('Edit', '编辑')),
                                h('button', {
                                  type: 'button',
                                  onClick: function () { removeMilestone(ms.name); },
                                  className: 'text-[12px] text-[#94A3B8] hover:text-[#DC2626] cursor-pointer'
                                }, tr('Remove', '移除'))
                              )
                            );
                          })
                        )
                  )
                )
          ),

          // Stakeholders
          activeMenu === 'stakeholders' && h('section', { className: 'rounded-[18px] border border-[#E2E8F0] bg-white p-5 shadow-[0_4px_18px_rgba(15,23,42,0.03)] space-y-4' },
            h('div', { className: 'flex flex-wrap items-center justify-between gap-3' },
              h('div', null,
                h('h2', { className: 'text-[15px] font-bold text-[#0F172A]' }, tr('Stakeholders (Notify on Release)', '业务方（发版通知对象）')),
                h('p', { className: 'mt-0.5 text-[12px] text-[#64748B]' }, tr('Business teams or stakeholders shown as quick-pick tags in Spec creation & Spec details.', '在新建需求、需求详情与发版通知中作为快捷标签供选择。'))
              ),
              h('button', {
                type: 'button',
                onClick: function () { setModal({ kind: 'stakeholder', mode: 'add', name: '' }); },
                className: 'h-9 shrink-0 rounded-full bg-[#0022AB] px-4 text-[12px] font-semibold text-white hover:bg-[#00187A] shadow-[0_3px_10px_rgba(0,34,171,0.2)] cursor-pointer'
              }, tr('+ Add Stakeholder', '+ 新增业务方'))
            ),
            stakeholders.length === 0
              ? h('div', { className: 'py-12 text-center text-[12.5px] text-[#94A3B8]' }, tr('No stakeholders configured yet. Click "+ Add Stakeholder" to add one.', '暂无业务方配置，点击「+ 新增业务方」添加。'))
              : h('div', { className: 'flex flex-wrap gap-2' },
                  stakeholders.map(function (st) {
                    return h('span', {
                      key: st,
                      className: 'inline-flex items-center gap-1.5 rounded-full border border-[#DCE4F2] bg-[#F8FAFF] pl-3 pr-2 py-1.5 text-[12px] font-medium text-[#0F172A]'
                    },
                      h('button', {
                        type: 'button',
                        title: 'Click to rename',
                        onClick: function () { setModal({ kind: 'stakeholder', mode: 'edit', originalKey: st, name: st }); },
                        className: 'hover:text-[#0022AB] cursor-pointer'
                      }, st),
                      h('button', {
                        type: 'button',
                        onClick: function () { removeStakeholder(st); },
                        className: 'flex h-4 w-4 items-center justify-center rounded-full text-[#94A3B8] hover:bg-[#FEE2E2] hover:text-[#DC2626] cursor-pointer'
                      }, '×')
                    );
                  })
                )
          ),

          // MCP & CLI (1 row per connected platform)
          activeMenu === 'integrations' && h('section', { className: 'rounded-[18px] border border-[#E2E8F0] bg-white p-5 shadow-[0_4px_18px_rgba(15,23,42,0.03)] space-y-4' },
            h('div', { className: 'flex flex-wrap items-center justify-between gap-3' },
              h('div', null,
                h('h2', { className: 'text-[15px] font-bold text-[#0F172A]' }, tr('MCP & CLI Connections', 'MCP 与 CLI 集成')),
                h('p', { className: 'mt-0.5 text-[12px] text-[#64748B]' }, tr('Connected external CLI tools and MCP servers integrated with Korin Desk.', '已接入工作台的外部命令行工具与 MCP 服务。'))
              ),
              h('div', { className: 'flex items-center gap-2' },
                pzRemoved && h('button', {
                  type: 'button',
                  onClick: function () {
                    try { window.localStorage.removeItem('korin_integration_pz_removed'); } catch (e) {}
                    setPzRemoved(false);
                    loadIntegrations();
                    flashToast(tr('planZeal CLI reconnected', '已重新连接 planZeal CLI'));
                  },
                  className: 'h-8 rounded-full border border-[#C7D7FE] bg-[#EEF3FE] px-3.5 text-[11.5px] font-semibold text-[#0022AB] hover:bg-[#0022AB] hover:text-white transition cursor-pointer'
                }, tr('+ Reconnect planZeal', '+ 重新连接 planZeal')),
                h('button', {
                  type: 'button',
                  onClick: loadIntegrations,
                  className: 'h-8 rounded-full border border-[#DCE4F2] bg-white px-3.5 text-[11.5px] font-medium text-[#475569] hover:border-[#0022AB] hover:text-[#0022AB] transition cursor-pointer'
                }, tr('↻ Refresh', '↻ 刷新'))
              )
            ),

            pzRemoved
              ? h('div', { className: 'py-12 text-center text-[12.5px] text-[#94A3B8]' }, tr('No MCP or CLI connections enabled.', '暂未启用任何 MCP 或 CLI 连接。'))
              : (function () {
                  var isOpen = Boolean(expandedCap.planzeal);
                  var userLabel = pzStatus.ok && pzStatus.data
                    ? (pzStatus.data.name || pzStatus.data.username || pzStatus.data.email || '')
                    : '';
                  var caps = [
                    { name: 'Tasks (13 commands)', cmd: 'pz task list · add · done · reopen · move · edit · assign · re-enrich · block · meeting · materials · step · rm', desc: 'Full personal task lifecycle, quadrants, blockers, meeting/doc flags & steps' },
                    { name: 'Team & Assigned (2 commands)', cmd: 'pz team assigned · team milestones', desc: 'Pull supervisor-assigned tasks and team milestones' },
                    { name: 'OKR Management (6 commands)', cmd: 'pz okr list · add · edit · archive · restore · advice', desc: 'Manage personal OKRs and fetch AI alignment advice' },
                    { name: 'OKR Milestones (4 commands)', cmd: 'pz okr milestone list · add · edit · status', desc: 'Create, edit, and update quarterly OKR milestone status' },
                    { name: 'Reports & Reviews (4 commands)', cmd: 'pz report focus · plan · recap · progress', desc: 'Daily focus, weekly plan, multi-week recap, and progress summaries' },
                    { name: 'Calendar (2 commands)', cmd: 'pz calendar events · calendar connections', desc: 'Read synced calendar events and connection status' },
                    { name: 'Daily Digest (3 commands)', cmd: 'pz digest status · snapshot · send', desc: 'Check digest status, push snapshot, and trigger WeCom digest' },
                    { name: 'Repos & Plans (3 commands)', cmd: 'pz repo list · repo insight · plan list', desc: 'Inspect linked GitHub repositories, insights, and plan items' },
                    { name: 'Auth Identity (1 command)', cmd: 'pz auth whoami', desc: 'Verify current signed-in planZeal account' }
                  ];
                  var totalCmds = 38;
                  return h('div', { className: 'space-y-3' },
                    h('div', { className: 'rounded-[14px] border border-[#E6ECF5] bg-white p-4 space-y-3 hover:border-[#C7D7FE] transition' },
                      h('div', { className: 'flex flex-wrap items-center justify-between gap-3' },
                        h('div', { className: 'min-w-0 flex-1 space-y-1' },
                          h('div', { className: 'flex flex-wrap items-center gap-2' },
                            h('span', { className: 'text-[14px] font-bold text-[#0F172A]' }, 'planZeal'),
                            h('span', { className: 'rounded-full bg-[#EEF3FE] px-2 py-0.5 text-[10.5px] font-semibold text-[#0022AB]' }, 'CLI · pz'),
                            h('span', {
                              className: 'rounded-full px-2 py-0.5 text-[10.5px] font-semibold ' + (
                                pzStatus.loading
                                  ? 'bg-[#F1F5F9] text-[#64748B]'
                                  : pzStatus.ok
                                    ? 'bg-[#DCFCE7] text-[#147A56]'
                                    : 'bg-[#FEF2F2] text-[#B91C1C]'
                              )
                            }, pzStatus.loading ? 'Checking...' : (pzStatus.ok ? 'Connected' : 'Not Connected'))
                          ),
                          h('div', { className: 'text-[12px] text-[#64748B]' },
                            pzStatus.ok
                              ? ('Connected via local `pz` CLI' + (userLabel ? (' · Account: ' + userLabel) : '') + ' · ' + caps.length + ' modules (' + totalCmds + ' commands)')
                              : ('Local `pz` CLI not detected (' + (pzStatus.error || 'optional') + ')')
                          )
                        ),
                        h('div', { className: 'flex items-center gap-3 shrink-0' },
                          h('button', {
                            type: 'button',
                            onClick: function () {
                              setExpandedCap(function (prev) {
                                var next = Object.assign({}, prev);
                                next.planzeal = !prev.planzeal;
                                return next;
                              });
                            },
                            className: 'rounded-full border border-[#DCE4F2] bg-[#FAFBFD] px-3 py-1 text-[11.5px] font-medium text-[#334155] hover:border-[#0022AB] hover:text-[#0022AB] transition cursor-pointer'
                          }, isOpen ? 'Hide Capabilities ▴' : 'View Capabilities ▾'),
                          h('button', {
                            type: 'button',
                            onClick: function () {
                              try { window.localStorage.setItem('korin_integration_pz_removed', '1'); } catch (e) {}
                              setPzRemoved(true);
                              flashToast('planZeal connection removed');
                            },
                            className: 'text-[12px] font-medium text-[#94A3B8] hover:text-[#DC2626] transition cursor-pointer'
                          }, 'Remove')
                        )
                      ),
                      isOpen && h('div', { className: 'border-t border-[#F1F5F9] pt-3 space-y-2 animate-fadeIn' },
                        h('div', { className: 'text-[11px] font-semibold uppercase tracking-wide text-[#94A3B8]' }, 'Enabled Capabilities (' + caps.length + ' groups · ' + totalCmds + ' CLI commands)'),
                        h('div', { className: 'divide-y divide-[#F1F5F9]' },
                          caps.map(function (c) {
                            return h('div', { key: c.name, className: 'flex items-start justify-between gap-4 py-2.5 first:pt-1 last:pb-1' },
                              h('div', { className: 'min-w-0 flex-1 space-y-0.5' },
                                h('div', { className: 'text-[12.5px] font-semibold text-[#0F172A]' }, c.name),
                                h('div', { className: 'text-[11.5px] text-[#64748B]' }, c.desc),
                                h('div', { className: 'text-[11px] font-mono text-[#94A3B8] break-all' }, c.cmd)
                              ),
                              h('span', { className: 'shrink-0 rounded-full bg-[#DCFCE7] px-2 py-0.5 text-[10px] font-semibold text-[#147A56]' }, 'Active')
                            );
                          })
                        )
                      )
                    )
                  );
                })()
          ),

          // About & Updates (1 card per row)
          activeMenu === 'about' && h('div', { className: 'space-y-4' },
            h('section', { className: 'rounded-[18px] border border-[#E2E8F0] bg-white p-5 shadow-[0_4px_18px_rgba(15,23,42,0.03)] space-y-4' },
              h('div', { className: 'flex items-center gap-2.5' },
                h('span', { className: 'h-4 w-1 rounded-full bg-[#0F172A]' }),
                h('h2', { className: 'text-[15px] font-bold text-[#0F172A]' }, 'Korin Desk'),
                h('span', { className: 'rounded-full bg-[#EEF3FE] px-2.5 py-0.5 text-[11px] font-bold text-[#0022AB] tabular-nums' }, 'v' + verInfo.currentVersion),
                verInfo.currentCommit && h('span', { className: 'rounded-full bg-[#F1F5F9] px-2 py-0.5 text-[10.5px] font-mono text-[#64748B]' }, verInfo.currentCommit)
              ),

                              h('div', { className: 'space-y-2 text-[12px] text-[#475569]' },
                h('div', null,
                  h('span', { className: 'text-[#94A3B8]' }, tr('Local Data Directory: ', '本地数据目录：')),
                  h('code', { className: 'rounded bg-[#F1F5F9] px-1.5 py-0.5 text-[11.5px] text-[#0F172A]' },
                    (storageInfo && (storageInfo.dataDir || storageInfo.dbPath)) || '~/.dsh/korin-desk/'
                  )
                ),
                h('p', { className: 'text-[11.5px] leading-relaxed text-[#64748B]' },
                  tr('All specs, releases, tasks, progress logs, attachments, and settings are stored locally outside the plugin code folder. Updating or reinstalling Korin Desk will never erase your data.', '所有需求、版本、任务、进展记录、附件与配置均保存在插件目录之外的本地路径，更新或重装插件不会丢失数据。')
                )
              ),

              verInfo.needsRestart && h('div', { className: 'rounded-[10px] border border-[#BBF7D0] bg-[#F0FDF4] px-3.5 py-2.5 text-[12px] font-medium text-[#147A56]' },
                tr('✓ Update installed (' + verInfo.message + '). Please quit and restart DSH Desktop (Cmd + Q) to apply.', '✓ 更新已安装（' + verInfo.message + '），请完全退出并重启桌面端（Cmd + Q）以生效。')
              ),

              // Bottom-left single smart action button
              h('div', { className: 'flex items-center gap-3 border-t border-[#F1F5F9] pt-3.5' },
                verInfo.hasUpdate
                  ? h('button', {
                      type: 'button',
                      disabled: verInfo.updating,
                      onClick: runManualUpdate,
                      className: 'inline-flex h-9 items-center gap-2 rounded-full bg-[#0022AB] px-4 text-[12px] font-semibold text-white hover:bg-[#00187A] shadow-[0_3px_10px_rgba(0,34,171,0.22)] disabled:opacity-60 transition cursor-pointer'
                    },
                      verInfo.updating && h('svg', { className: 'h-3.5 w-3.5 animate-spin', viewBox: '0 0 24 24', fill: 'none' },
                        h('circle', { className: 'opacity-25', cx: '12', cy: '12', r: '10', stroke: 'currentColor', strokeWidth: '3' }),
                        h('path', { className: 'opacity-80', fill: 'currentColor', d: 'M4 12a8 8 0 018-8v3a5 5 0 00-5 5H4z' })
                      ),
                      h('span', null, verInfo.updating ? tr('Updating...', '正在更新...') : (tr('Update Now', '立即更新') + (verInfo.remoteVersion ? (' (v' + verInfo.remoteVersion + ')') : '')))
                    )
                  : h('button', {
                      type: 'button',
                      disabled: verInfo.checking,
                      onClick: function () { checkForUpdates(true); },
                      className: 'inline-flex h-9 items-center gap-2 rounded-full border border-[#DCE4F2] bg-white px-4 text-[12px] font-semibold text-[#334155] hover:border-[#0022AB] hover:text-[#0022AB] disabled:opacity-60 transition cursor-pointer'
                    },
                      verInfo.checking && h('svg', { className: 'h-3.5 w-3.5 animate-spin text-[#0022AB]', viewBox: '0 0 24 24', fill: 'none' },
                        h('circle', { className: 'opacity-25', cx: '12', cy: '12', r: '10', stroke: 'currentColor', strokeWidth: '3' }),
                        h('path', { className: 'opacity-80', fill: 'currentColor', d: 'M4 12a8 8 0 018-8v3a5 5 0 00-5 5H4z' })
                      ),
                      h('span', null, verInfo.checking ? tr('Checking for updates...', '正在检查更新...') : tr('Check for Updates', '检查更新'))
                    )
              ),
              verInfo.hasUpdate && verInfo.changes && verInfo.changes.length > 0 && h('div', { className: 'rounded-[12px] border border-[#E2E8F0] bg-[#F8FAFF] px-3.5 py-3' },
                h('div', { className: 'mb-1.5 text-[11.5px] font-semibold text-[#334155]' },
                  tr('What\'s new (' + verInfo.changes.length + ')', '新版本包含 ' + verInfo.changes.length + ' 项更新：')),
                h('ul', { className: 'space-y-1.5 text-[12px] leading-relaxed text-[#475569]' },
                  verInfo.changes.map(function (c) {
                    return h('li', { key: c.sha || c.message, className: 'flex gap-2' },
                      h('span', { className: 'mt-[7px] h-1 w-1 shrink-0 rounded-full bg-[#0022AB]' }),
                      h('span', null,
                        c.message,
                        c.sha && h('span', { className: 'ml-1.5 font-mono text-[10.5px] text-[#94A3B8]' }, c.sha)
                      ));
                  })
                )
              )
            )
          )
        )
      )
    );
  }

  window.SettingsView = SettingsView;
})();
