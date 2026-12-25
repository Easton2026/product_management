(function () {
  var React = window.React;
  if (!React) return;
  var h = React.createElement;
  var useState = React.useState;
  var useMemo = React.useMemo;
  var useEffect = React.useEffect;
  var useRef = React.useRef;

  var PAGE_SIZE = 10;

  function getSystemChoices() {
    if (window.KorinSystems) return window.KorinSystems.getSystems();
    return [
      { id: '智链平台', label: 'IChain', fullName: '智链平台', bg: '#EEF3FE', color: '#0022AB', border: '#D4E1FC' },
      { id: '业务中台', label: 'Biz', fullName: '业务中台', bg: '#F0FDFA', color: '#0F766E', border: '#CCFBF1' },
      { id: '技术中台', label: 'Tech', fullName: '技术中台', bg: '#F1F5F9', color: '#475569', border: '#E2E8F0' }
    ];
  }

  var VERSION_STATUS_OPTIONS = ['规划中', '设计中', '研发中', '测试中', '验收中', '已上线', '已取消'];

  function getSystemMeta(sys) {
    if (window.KorinSystems) return window.KorinSystems.getSystemMeta(sys);
    var list = getSystemChoices();
    return list.find(function (s) { return s.id === sys; }) || list[0];
  }

  function normalizeStatus(status) {
    var text = String(status || '规划中').trim();
    if (text.indexOf('取消') >= 0 || text.indexOf('作废') >= 0) return '已取消';
    if (text.indexOf('上线') >= 0 || text.indexOf('完成') >= 0 || text.indexOf('完毕') >= 0) return '已上线';
    if (text.indexOf('验收') >= 0 || text.indexOf('UAT') >= 0) return '验收中';
    if (text.indexOf('测试') >= 0 || text.indexOf('SIT') >= 0 || text.indexOf('提测') >= 0) return '测试中';
    if (text.indexOf('待研发') >= 0) return '设计中';
    if (text.indexOf('研发') >= 0 || text.indexOf('开发') >= 0 || text.indexOf('进行') >= 0 || text.indexOf('处理') >= 0) return '研发中';
    if (text.indexOf('设计') >= 0 || text.indexOf('需求输出') >= 0 || text === '需求中' || text.indexOf('方案') >= 0 || text.indexOf('评审') >= 0) return '设计中';
    return '规划中';
  }

  function getStatusStyle(status) {
    var s = normalizeStatus(status);
    if (s === '已上线') return { bg: '#ECFDF5', color: '#047857', border: '#A7F3D0' };
    if (s === '验收中') return { bg: '#F0FDFA', color: '#0F766E', border: '#99F6E4' };
    if (s === '测试中') return { bg: '#FFFBEB', color: '#B45309', border: '#FDE68A' };
    if (s === '研发中') return { bg: '#FFF7ED', color: '#C2410C', border: '#FED7AA' };
    if (s === '设计中') return { bg: '#FFF1F2', color: '#BE123C', border: '#FECDD3' };
    if (s === '已取消') return { bg: '#F1F5F9', color: '#64748B', border: '#E2E8F0' };
    return { bg: '#F1F5F9', color: '#475569', border: '#CBD5E1' };
  }

  function extractPureVersion(raw) {
    var s = String(raw || '').trim();
    if (!s || s === '—' || s === '-') return '';
    var m = s.match(/V\s*\d+(?:\.\d+){1,3}/i);
    if (m) return m[0].replace(/\s+/g, '').toUpperCase();
    var numOnly = s.match(/^\d+(?:\.\d+){1,3}$/);
    if (numOnly) return 'V' + numOnly[0];
    return s;
  }

  function normalizeVersionBody(raw, sys) {
    var s = String(raw || '').trim();
    if (!s || s === '—' || s === '-') return '';
    // 仅剥离最前面重复的所属系统前缀（保留用户输入的自定义英文/中文前缀，如 openai、文档中心等）
    var sysList = ['智链平台', '业务中台', '技术中台'];
    var curSys = String(sys || '').trim();
    if (curSys && sysList.indexOf(curSys) < 0) sysList.unshift(curSys);
    for (var i = 0; i < sysList.length; i++) {
      var prefix = sysList[i];
      if (prefix && s.indexOf(prefix) === 0) {
        s = s.slice(prefix.length).replace(/^[\s\-—–·:：]+/, '').trim();
        break;
      }
    }
    if (!s) return '';
    // 纯数字版本号（如 2.11.0）自动补 V
    if (/^\d+(?:\.\d+){1,3}$/.test(s)) return 'V' + s;
    // 将文本中的 v2.11.0 / v 2.11.0 规范为 V2.11.0，保留前后自定义文字
    s = s.replace(/\bv\s*(\d+(?:\.\d+){1,3})\b/gi, function (_, num) {
      return 'V' + num;
    });
    return s.replace(/\s+/g, ' ').trim();
  }

  function buildFullVersionName(sys, rawVer) {
    var body = normalizeVersionBody(rawVer, sys);
    if (!body) return '';
    var sysName = String(sys || '智链平台').trim();
    if (sysName && body.indexOf(sysName) === 0) return body;
    return sysName ? (sysName + ' ' + body) : body;
  }

  function extractIdTimestamp(id) {
    var m = String(id || '').match(/(\d{10,})/);
    return m ? Number(m[1]) : 0;
  }

  function extractIsoDate(raw) {
    var m = String(raw || '').trim().match(/(\d{4})-(\d{2})-(\d{2})/);
    return m ? (m[1] + '-' + m[2] + '-' + m[3]) : '';
  }

  // =========================================================================
  // 1. 新增 / 编辑版本双栏弹窗（左：版本信息，右：仅展示未被其他版本占用的需求）
  // =========================================================================
  function VersionEditorModal(props) {
    var open = Boolean(props.open);
    var editingVersion = props.editingVersion || null; // normalized version object from ReleasesCalendarView OR raw versionRecord
    var defaultSystem = props.defaultSystem || '智链平台';
    var items = props.items || [];
    var versionRecords = props.versionRecords || [];
    var onClose = props.onClose || function () {};
    var onSave = props.onSave || function () {};
    var onDelete = props.onDelete || null;

    var record = editingVersion && editingVersion.record ? editingVersion.record : (editingVersion && editingVersion.id ? editingVersion : null);
    var isEditing = Boolean(editingVersion);

    var _system = useState(defaultSystem);
    var system = _system[0], setSystem = _system[1];

    var _versionNo = useState('');
    var versionNo = _versionNo[0], setVersionNo = _versionNo[1];

    var _status = useState('规划中');
    var status = _status[0], setStatus = _status[1];

    var _dispatchDate = useState('');
    var dispatchDate = _dispatchDate[0], setDispatchDate = _dispatchDate[1];

    var _devDate = useState('');
    var devDate = _devDate[0], setDevDate = _devDate[1];

    var _sitDate = useState('');
    var sitDate = _sitDate[0], setSitDate = _sitDate[1];

    var _acceptanceDate = useState('');
    var acceptanceDate = _acceptanceDate[0], setAcceptanceDate = _acceptanceDate[1];

    var _launchDate = useState('');
    var launchDate = _launchDate[0], setLaunchDate = _launchDate[1];

    var _dispatchManual = useState(false);
    var dispatchManual = _dispatchManual[0], setDispatchManual = _dispatchManual[1];

    var _devManual = useState(false);
    var devManual = _devManual[0], setDevManual = _devManual[1];

    var _sitManual = useState(false);
    var sitManual = _sitManual[0], setSitManual = _sitManual[1];

    var _uatManual = useState(false);
    var uatManual = _uatManual[0], setUatManual = _uatManual[1];

    var _launchManual = useState(false);
    var launchManual = _launchManual[0], setLaunchManual = _launchManual[1];

    var _reviewDate = useState('');
    var reviewDate = _reviewDate[0], setReviewDate = _reviewDate[1];

    var _note = useState('');
    var note = _note[0], setNote = _note[1];

    var _selectedIds = useState([]);
    var selectedIds = _selectedIds[0], setSelectedIds = _selectedIds[1];

    var _initialSelectedIds = useState([]);
    var initialSelectedIds = _initialSelectedIds[0], setInitialSelectedIds = _initialSelectedIds[1];

    var _demandSearch = useState('');
    var demandSearch = _demandSearch[0], setDemandSearch = _demandSearch[1];

    var _onlySameSystem = useState(false);
    var onlySameSystem = _onlySameSystem[0], setOnlySameSystem = _onlySameSystem[1];

    var _page = useState(1);
    var page = _page[0], setPage = _page[1];

    var listRef = useRef(null);

    var _error = useState('');
    var error = _error[0], setError = _error[1];

    var _confirmDelete = useState(false);
    var confirmDelete = _confirmDelete[0], setConfirmDelete = _confirmDelete[1];

    useEffect(function () {
      if (!open) return;
      setError('');
      setConfirmDelete(false);
      setDemandSearch('');
      setOnlySameSystem(false);
      setPage(1);

      if (editingVersion) {
        var r = editingVersion.record || editingVersion;
        var f = r.fields || {};
        var editSys = editingVersion.system || r.system || defaultSystem || '智链平台';
        var vNo = normalizeVersionBody(editingVersion.versionNo || r.version_no || f.version_no || '', editSys);
        setSystem(editSys);
        setVersionNo(vNo);
        setStatus(normalizeStatus(editingVersion.status || r.status || f.status || '规划中'));
        setDispatchDate(editingVersion.dispatchDate || extractIsoDate(f.dispatch_date || f.review_time));
        setDevDate(editingVersion.devDate || extractIsoDate(f.dev_date || f.dev_start_time));
        setSitDate(editingVersion.sitDate || extractIsoDate(f.sit_date || f.sit_test_time));
        setAcceptanceDate(editingVersion.acceptanceDate || extractIsoDate(f.acceptance_date || f.dev_test_time || f.acceptance_time));
        setLaunchDate(editingVersion.launchDate || extractIsoDate(f.planned_launch_time || r.planned_launch_time || f.actual_launch_time || r.actual_launch_time || f.target_date));
        setDispatchManual(Boolean(f.dispatch_manual));
        setDevManual(Boolean(f.dev_manual));
        setSitManual(Boolean(f.sit_manual));
        setUatManual(Boolean(f.uat_manual));
        setLaunchManual(Boolean(f.launch_manual));
        setReviewDate(editingVersion.dispatchDate || editingVersion.reviewDate || extractIsoDate(f.dispatch_date || f.review_time));
        setNote(String(f.summary || f.description || f.remark || r.description || '').trim());

        var initialIds = [];
        if (Array.isArray(editingVersion.linkedDemands)) {
          initialIds = editingVersion.linkedDemands.map(function (d) { return String(d.id); });
        } else if (Array.isArray(r.linked_demand_ids)) {
          initialIds = r.linked_demand_ids.map(String);
        }
        var uniqInit = Array.from(new Set(initialIds));
        setSelectedIds(uniqInit);
        setInitialSelectedIds(uniqInit);
      } else {
        setSystem(defaultSystem || '智链平台');
        setVersionNo('');
        setStatus('规划中');
        setDispatchDate('');
        setDevDate('');
        setSitDate('');
        setAcceptanceDate('');
        setLaunchDate('');
        setDispatchManual(false);
        setDevManual(false);
        setSitManual(false);
        setUatManual(false);
        setLaunchManual(false);
        setReviewDate('');
        setNote('');
        setSelectedIds([]);
        setInitialSelectedIds([]);
      }
    }, [open, editingVersion, defaultSystem]);

    useEffect(function () {
      setPage(1);
    }, [demandSearch, onlySameSystem]);

    useEffect(function () {
      if (onlySameSystem) setPage(1);
    }, [system, onlySameSystem]);

    useEffect(function () {
      if (!open) return;
      function onKeyDown(e) {
        if (e.key === 'Escape') onClose();
      }
      window.addEventListener('keydown', onKeyDown);
      return function () { window.removeEventListener('keydown', onKeyDown); };
    }, [open, onClose]);

    // 严格筛选可选需求：排除已被「其他版本」占用的需求
    var demandAvailability = useMemo(function () {
      var DEMAND_CATS = ['业务中台', '智链平台', '技术中台'];
      var currentRecordId = record && record.id ? String(record.id) : '';
      var currentVerNoUpper = extractPureVersion(
        editingVersion ? (editingVersion.versionNo || (record && record.version_no) || '') : ''
      ).toUpperCase();

      var occupiedByOtherMap = {};
      (versionRecords || []).forEach(function (v) {
        if (!v) return;
        var vid = String(v.id || '');
        var vNo = extractPureVersion(v.version_no || (v.fields && v.fields.version_no) || '').toUpperCase();
        if (currentRecordId && vid === currentRecordId) return;
        if (currentVerNoUpper && vNo && vNo === currentVerNoUpper) return;
        (Array.isArray(v.linked_demand_ids) ? v.linked_demand_ids : []).forEach(function (did) {
          occupiedByOtherMap[String(did)] = vNo || '其他版本';
        });
      });

      var available = [];
      var excludedCount = 0;

      (items || []).forEach(function (it) {
        var tagStr = it ? String(it.tags || '').trim() : '';
        if (!it || (window.KorinSystems ? !window.KorinSystems.isDemandSystem(tagStr) : (DEMAND_CATS.indexOf(tagStr) < 0))) return;
        var did = String(it.id);
        var f = it.demand_fields || {};
        var normStatus = normalizeStatus(it.status || f.status);
        var isInitiallyLinked = initialSelectedIds.indexOf(did) >= 0;

        // 已取消的需求不展示在可选列表中（仅保留编辑态原本已关联的，方便取消勾选）
        if (normStatus === '已取消' && !isInitiallyLinked) {
          return;
        }

        var itemVer = extractPureVersion(f.iteration_version || f.version_no || f.version || '').toUpperCase();

        var occupiedByRecord = Boolean(occupiedByOtherMap[did]);
        var occupiedByField = Boolean(itemVer && (!currentVerNoUpper || itemVer !== currentVerNoUpper));

        if (occupiedByRecord || occupiedByField) {
          excludedCount += 1;
          return;
        }

        available.push({
          id: did,
          title: String(it.title || '未命名需求').trim(),
          system: String(it.tags || '业务中台').trim(),
          status: normStatus,
          priority: String(f.priority || 'P1').trim(),
          moduleText: String(f.system_module || f.module || '').replace(/^中台\s*[-—–]\s*/, '').trim(),
          milestone: String(it.special || '').replace(/^中台\s*-\s*/, '').trim(),
          createdAt: String(it.created_at || f.created_at || '').trim(),
          createdTs: extractIdTimestamp(did)
        });
      });

      // 初始已关联的需求排在最前面；其余按创建时间倒序（created_at 倒序 -> 同日按 id 时间戳倒序）
      available.sort(function (a, b) {
        var aSel = initialSelectedIds.indexOf(a.id) >= 0 ? 0 : 1;
        var bSel = initialSelectedIds.indexOf(b.id) >= 0 ? 0 : 1;
        if (aSel !== bSel) return aSel - bSel;
        if (a.createdAt !== b.createdAt) {
          if (!a.createdAt) return 1;
          if (!b.createdAt) return -1;
          return b.createdAt.localeCompare(a.createdAt);
        }
        if (a.createdTs !== b.createdTs) return b.createdTs - a.createdTs;
        return a.title.localeCompare(b.title);
      });

      return { available: available, excludedCount: excludedCount };
    }, [items, versionRecords, editingVersion, record, initialSelectedIds]);

    var visibleDemands = useMemo(function () {
      var kw = String(demandSearch || '').trim().toLowerCase();
      return demandAvailability.available.filter(function (d) {
        if (onlySameSystem && d.system !== system) return false;
        if (kw) {
          var hay = [d.title, d.moduleText, d.milestone, d.priority, d.status, getSystemMeta(d.system).label].join(' ').toLowerCase();
          if (hay.indexOf(kw) < 0) return false;
        }
        return true;
      });
    }, [demandAvailability.available, demandSearch, onlySameSystem, system]);

    var totalPages = Math.max(1, Math.ceil(visibleDemands.length / PAGE_SIZE));
    var safePage = Math.min(Math.max(1, page), totalPages);
    var pagedDemands = useMemo(function () {
      var start = (safePage - 1) * PAGE_SIZE;
      return visibleDemands.slice(start, start + PAGE_SIZE);
    }, [visibleDemands, safePage]);

    function goToPage(nextPage) {
      var clamped = Math.min(Math.max(1, nextPage), totalPages);
      setPage(clamped);
      if (listRef.current) listRef.current.scrollTop = 0;
    }

    function buildPageNumbers(current, total) {
      if (total <= 5) {
        var arr = [];
        for (var i = 1; i <= total; i++) arr.push(i);
        return arr;
      }
      var pages = [1];
      var left = Math.max(2, current - 1);
      var right = Math.min(total - 1, current + 1);
      if (left > 2) pages.push('...');
      for (var j = left; j <= right; j++) pages.push(j);
      if (right < total - 1) pages.push('...');
      pages.push(total);
      return pages;
    }

    var derivedDates = useMemo(function () {
      var idMap = {};
      (selectedIds || []).forEach(function (id) { idMap[String(id)] = true; });
      var dispatches = [];
      var devs = [];
      var sits = [];
      var accs = [];
      var rels = [];
      (items || []).forEach(function (it) {
        if (!it || !idMap[String(it.id)]) return;
        var df = it.demand_fields || {};
        var st = String(df.status || it.status || '').trim();
        if (st.indexOf('取消') >= 0 || st.indexOf('作废') >= 0) return;
        var disp = extractIsoDate(df.dispatch_date);
        var dv = extractIsoDate(df.dev_date);
        var si = extractIsoDate(df.sit_date);
        var a = extractIsoDate(df.acceptance_date);
        var r = extractIsoDate(df.planned_launch_date || df.expected_launch_date);
        if (disp) dispatches.push(disp);
        if (dv) devs.push(dv);
        if (si) sits.push(si);
        if (a) accs.push(a);
        if (r) rels.push(r);
      });
      dispatches.sort();
      devs.sort();
      sits.sort();
      accs.sort();
      rels.sort();
      return {
        dispatchDate: dispatches.length ? dispatches[dispatches.length - 1] : '',
        devDate: devs.length ? devs[devs.length - 1] : '',
        sitDate: sits.length ? sits[sits.length - 1] : '',
        acceptanceDate: accs.length ? accs[accs.length - 1] : '',
        launchDate: rels.length ? rels[rels.length - 1] : ''
      };
    }, [selectedIds, items]);

    var effectiveDispatchDate = dispatchManual ? dispatchDate : (derivedDates.dispatchDate || dispatchDate);
    var effectiveDevDate = devManual ? devDate : (derivedDates.devDate || devDate);
    var effectiveSitDate = sitManual ? sitDate : (derivedDates.sitDate || sitDate);
    var effectiveAcceptanceDate = uatManual ? acceptanceDate : (derivedDates.acceptanceDate || acceptanceDate);
    var effectiveLaunchDate = launchManual ? launchDate : (derivedDates.launchDate || launchDate);

    if (!open) return null;

    function toggleDemand(id) {
      setSelectedIds(function (prev) {
        return prev.indexOf(id) >= 0 ? prev.filter(function (x) { return x !== id; }) : prev.concat([id]);
      });
    }

    function handleSubmit() {
      var cleanBody = normalizeVersionBody(versionNo, system);
      if (!cleanBody) {
        setError('Please enter a version number (e.g. V1.17.0)');
        return;
      }
      var fullVersionName = buildFullVersionName(system, cleanBody);
      var prevRaw = editingVersion ? (editingVersion.versionNo || (record && record.version_no) || '') : '';
      onSave({
        existingRecordId: record && record.id ? String(record.id) : '',
        previousVersionNo: prevRaw ? normalizeVersionBody(prevRaw, system) : '',
        versionNo: fullVersionName,
        pureVersionNo: cleanBody,
        system: system,
        status: status,
        dispatchDate: effectiveDispatchDate,
        devDate: effectiveDevDate,
        sitDate: effectiveSitDate,
        acceptanceDate: effectiveAcceptanceDate,
        launchDate: effectiveLaunchDate,
        dispatchManual: dispatchManual,
        devManual: devManual,
        sitManual: sitManual,
        uatManual: uatManual,
        launchManual: launchManual,
        reviewDate: effectiveDispatchDate || reviewDate,
        note: note.trim(),
        linkedDemandIds: selectedIds
      });
      onClose();
    }

    var trStatus = function (s) { return window.KorinLabels ? window.KorinLabels.status(s) : s; };

    var modalEl = h('div', {
      style: { position: 'fixed', inset: 0, zIndex: 160 },
      className: 'flex items-center justify-center bg-transparent p-6',
      onClick: function (e) { if (e.target === e.currentTarget) onClose(); }
    },
      h('div', {
        className: 'flex max-h-[84vh] w-full max-w-[1100px] flex-col overflow-hidden rounded-[22px] border border-[#CBD6EA] bg-white shadow-[0_28px_80px_rgba(15,23,42,0.18),0_4px_20px_rgba(0,34,171,0.08)]'
      },
        h('div', { className: 'flex items-center justify-between border-b border-[#EEF2F8] px-6 py-4' },
          h('div', null,
            h('h2', { className: 'text-[16px] font-bold tracking-[-0.015em] text-[#0F172A]' },
              isEditing ? ('Edit Release · ' + (buildFullVersionName(system, versionNo) || 'Untitled')) : 'New Release'
            ),
            h('p', { className: 'mt-0.5 text-[11.5px] text-[#64748B]' }, 'Configure schedule & status on the left, select specs to include on the right')
          ),
          h('button', {
            type: 'button',
            onClick: onClose,
            className: 'flex h-7 w-7 items-center justify-center rounded-full text-[16px] text-[#94A3B8] hover:bg-[#F1F5F9] hover:text-[#0F172A]'
          }, '×')
        ),

        error && h('div', { className: 'mx-6 mt-3 rounded-[10px] border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2 text-[12px] font-medium text-[#B91C1C]' }, error),

        h('div', { className: 'grid flex-1 min-h-0 grid-cols-1 divide-y divide-[#EEF2F8] md:grid-cols-[390px_minmax(0,1fr)] md:divide-x md:divide-y-0 overflow-hidden' },
          h('div', { className: 'overflow-y-auto p-5 space-y-4 bg-[#FAFBFD]' },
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

            h('div', { className: 'grid grid-cols-2 gap-3' },
              h('div', null,
                h('label', { className: 'mb-1 block text-[11.5px] font-semibold text-[#475569]' }, 'Version *'),
                h('input', {
                  type: 'text',
                  value: versionNo,
                  placeholder: 'e.g. V1.17.0',
                  onChange: function (e) { setVersionNo(e.target.value); setError(''); },
                  className: 'h-[34px] w-full rounded-[10px] border border-[#D4DFEE] bg-white px-3 text-[12.5px] font-bold text-[#0F172A] outline-none'
                })
              ),
              h('div', null,
                h('label', { className: 'mb-1 block text-[11.5px] font-semibold text-[#475569]' }, 'Status'),
                h(window.KorinSelect, {
                  value: status,
                  options: VERSION_STATUS_OPTIONS.map(function (st) {
                    return { value: st, label: trStatus(st), dot: getStatusStyle(st).color };
                  }),
                  onChange: setStatus,
                  className: 'h-[34px] w-full rounded-[10px] border border-[#D4DFEE] bg-white px-2.5 text-[12px] font-semibold text-[#0F172A] outline-none cursor-pointer'
                })
              )
            ),

            h('div', { className: 'grid grid-cols-2 gap-3' },
              h('div', null,
                h('label', { className: 'mb-1 block text-[11.5px] font-semibold text-[#475569]' }, 'Dispatch Date'),
                h(window.KorinDateInput, {
                  value: effectiveDispatchDate,
                  onChange: function (val) { setDispatchDate(val); setReviewDate(val); setDispatchManual(true); },
                  className: 'h-[34px] w-full rounded-[10px] border border-[#D4DFEE] bg-white px-2.5 text-[12px]',
                  valueClassName: 'font-medium text-[#334155]'
                })
              ),
              h('div', null,
                h('label', { className: 'mb-1 block text-[11.5px] font-semibold text-[#0022AB]' }, 'Release Date'),
                h(window.KorinDateInput, {
                  value: effectiveLaunchDate,
                  onChange: function (val) { setLaunchDate(val); setLaunchManual(true); },
                  className: 'h-[34px] w-full rounded-[10px] border border-[#C7D7FE] bg-white px-2.5 text-[12px]',
                  valueClassName: 'font-semibold text-[#0022AB]'
                })
              )
            ),

            h('div', { className: 'grid grid-cols-3 gap-2' },
              h('div', null,
                h('label', { className: 'mb-1 block text-[11px] font-semibold text-[#475569]' }, 'DEV'),
                h(window.KorinDateInput, {
                  value: effectiveDevDate,
                  onChange: function (val) { setDevDate(val); setDevManual(true); },
                  className: 'h-[32px] w-full rounded-[9px] border border-[#D4DFEE] bg-white px-2 text-[11.5px]',
                  valueClassName: 'font-medium text-[#334155]'
                })
              ),
              h('div', null,
                h('label', { className: 'mb-1 block text-[11px] font-semibold text-[#475569]' }, 'SIT'),
                h(window.KorinDateInput, {
                  value: effectiveSitDate,
                  onChange: function (val) { setSitDate(val); setSitManual(true); },
                  className: 'h-[32px] w-full rounded-[9px] border border-[#D4DFEE] bg-white px-2 text-[11.5px]',
                  valueClassName: 'font-medium text-[#334155]'
                })
              ),
              h('div', null,
                h('label', { className: 'mb-1 block text-[11px] font-semibold text-[#475569]' }, 'UAT'),
                h(window.KorinDateInput, {
                  value: effectiveAcceptanceDate,
                  onChange: function (val) { setAcceptanceDate(val); setUatManual(true); },
                  className: 'h-[32px] w-full rounded-[9px] border border-[#D4DFEE] bg-white px-2 text-[11.5px]',
                  valueClassName: 'font-medium text-[#334155]'
                })
              )
            ),

            h('div', null,
              h('label', { className: 'mb-1 block text-[11.5px] font-semibold text-[#475569]' }, 'Release Notes (Optional)'),
              h('textarea', {
                value: note,
                onChange: function (e) { setNote(e.target.value); },
                rows: 3,
                placeholder: 'Deployment window, rollout notes, or special instructions...',
                className: 'w-full resize-none rounded-[10px] border border-[#D4DFEE] bg-white px-3 py-2 text-[12px] leading-relaxed text-[#0F172A] placeholder:text-[#94A3B8] outline-none'
              })
            )
          ),

          h('div', { className: 'flex min-h-[340px] flex-col overflow-hidden bg-white' },
            h('div', { className: 'flex flex-wrap items-center justify-between gap-2 border-b border-[#EEF2F8] px-5 py-3' },
              h('div', { className: 'flex items-center gap-2' },
                h('span', { className: 'text-[12.5px] font-bold text-[#0F172A]' }, 'Select Specs'),
                h('span', { className: 'rounded-full bg-[#EEF3FE] px-2 py-0.5 text-[11px] font-semibold text-[#0022AB] tabular-nums' }, selectedIds.length + ' selected')
              ),
              h('div', { className: 'flex items-center gap-2' },
                h('label', { className: 'inline-flex items-center gap-1.5 text-[11px] text-[#64748B] cursor-pointer select-none' },
                  h('input', {
                    type: 'checkbox',
                    checked: onlySameSystem,
                    onChange: function (e) { setOnlySameSystem(e.target.checked); },
                    className: 'accent-[#0022AB]'
                  }),
                  getSystemMeta(system).label + ' only'
                ),
                h('input', {
                  type: 'text',
                  value: demandSearch,
                  onChange: function (e) { setDemandSearch(e.target.value); },
                  placeholder: 'Search specs, modules...',
                  className: 'h-[30px] w-[165px] rounded-full border border-[#DCE4F2] bg-[#F8FAFD] px-3 text-[11.5px] text-[#0F172A] placeholder:text-[#94A3B8] outline-none'
                })
              )
            ),

            h('div', { ref: listRef, className: 'flex-1 overflow-y-auto divide-y divide-[#F1F5FB] px-4 py-1' },
              visibleDemands.length === 0
                ? h('div', { className: 'py-14 text-center text-[12px] text-[#94A3B8]' }, 'No unscheduled specs available')
                : pagedDemands.map(function (d) {
                    var checked = selectedIds.indexOf(d.id) >= 0;
                    var sysMeta = getSystemMeta(d.system);
                    var stStyle = getStatusStyle(d.status);
                    return h('label', {
                      key: d.id,
                      className: 'flex items-start gap-2.5 rounded-[10px] px-2.5 py-2 cursor-pointer transition-colors ' +
                        (checked ? 'bg-[#F2F6FF]' : 'hover:bg-[#FAFBFD]')
                    },
                      h('input', {
                        type: 'checkbox',
                        checked: checked,
                        onChange: function () { toggleDemand(d.id); },
                        className: 'mt-0.5 accent-[#0022AB] shrink-0 cursor-pointer'
                      }),
                      h('div', { className: 'min-w-0 flex-1' },
                        h('div', { className: 'flex items-center justify-between gap-2' },
                          h('span', { className: 'text-[12.5px] font-semibold text-[#0F172A] leading-snug' }, d.title),
                          h('span', {
                            className: 'shrink-0 rounded-full border px-1.5 py-0.5 text-[10px] font-semibold',
                            style: { backgroundColor: stStyle.bg, color: stStyle.color, borderColor: stStyle.border }
                          }, trStatus(d.status))
                        ),
                        h('div', { className: 'mt-0.5 flex flex-wrap items-center gap-1.5 text-[10.5px] text-[#64748B]' },
                          h('span', {
                            className: 'rounded-full border px-1.5 py-0.5 text-[9.5px] font-semibold',
                            style: { backgroundColor: sysMeta.bg, color: sysMeta.color, borderColor: sysMeta.border }
                          }, sysMeta.label),
                          h('span', { className: 'font-semibold text-[#475569]' }, d.priority),
                          d.moduleText && h('span', { className: 'truncate max-w-[160px]' }, '· ' + d.moduleText),
                          d.milestone && h('span', { className: 'truncate max-w-[140px] text-[#6B3FA0]' }, '· ' + d.milestone)
                        )
                      )
                    );
                  })
            ),

            h('div', { className: 'flex flex-wrap items-center justify-between gap-2 border-t border-[#EEF2F8] bg-[#FAFBFD] px-5 py-2 text-[11px] text-[#94A3B8]' },
              h('span', { className: 'tabular-nums' },
                visibleDemands.length + ' available' +
                  (demandAvailability.excludedCount > 0
                    ? (' · ' + demandAvailability.excludedCount + ' in other releases hidden')
                    : '')
              ),
              totalPages > 1 && h('div', { className: 'flex items-center gap-1' },
                h('button', {
                  type: 'button',
                  disabled: safePage <= 1,
                  onClick: function () { goToPage(safePage - 1); },
                  className: 'h-6 rounded-full border border-[#DCE4F2] bg-white px-2.5 text-[11px] font-medium text-[#475569] hover:border-[#0022AB]/40 hover:text-[#0022AB] disabled:cursor-not-allowed disabled:opacity-40 transition-colors'
                }, 'Prev'),
                buildPageNumbers(safePage, totalPages).map(function (p, idx) {
                  if (p === '...') {
                    return h('span', { key: 'e-' + idx, className: 'px-1 text-[11px] text-[#94A3B8]' }, '…');
                  }
                  var active = p === safePage;
                  return h('button', {
                    key: 'p-' + p,
                    type: 'button',
                    onClick: function () { goToPage(p); },
                    className: 'flex h-6 min-w-[24px] items-center justify-center rounded-full px-1.5 text-[11px] font-semibold tabular-nums transition-colors ' +
                      (active
                        ? 'bg-[#0F172A] text-white'
                        : 'border border-transparent text-[#64748B] hover:border-[#DCE4F2] hover:bg-white hover:text-[#0F172A]')
                  }, String(p));
                }),
                h('button', {
                  type: 'button',
                  disabled: safePage >= totalPages,
                  onClick: function () { goToPage(safePage + 1); },
                  className: 'h-6 rounded-full border border-[#DCE4F2] bg-white px-2.5 text-[11px] font-medium text-[#475569] hover:border-[#0022AB]/40 hover:text-[#0022AB] disabled:cursor-not-allowed disabled:opacity-40 transition-colors'
                }, 'Next')
              )
            )
          )
        ),

        h('div', { className: 'flex items-center justify-between border-t border-[#EEF2F8] bg-[#F8FAFD] px-6 py-3.5' },
          h('div', null,
            record && onDelete && (!confirmDelete
              ? h('button', {
                  type: 'button',
                  onClick: function () { setConfirmDelete(true); },
                  className: 'text-[12px] font-medium text-[#94A3B8] hover:text-[#DC2626] transition-colors'
                }, 'Delete Release')
              : h('div', { className: 'flex items-center gap-2' },
                  h('span', { className: 'text-[11.5px] text-[#DC2626]' }, 'Delete this release? Linked specs return to Backlog'),
                  h('button', {
                    type: 'button',
                    onClick: function () { onDelete(record); onClose(); },
                    className: 'rounded-full bg-[#DC2626] px-2.5 py-0.5 text-[11px] font-semibold text-white'
                  }, 'Confirm'),
                  h('button', {
                    type: 'button',
                    onClick: function () { setConfirmDelete(false); },
                    className: 'text-[11px] text-[#64748B]'
                  }, 'Cancel')
                )
            )
          ),
          h('div', { className: 'flex items-center gap-2.5' },
            h('button', {
              type: 'button',
              onClick: onClose,
              className: 'rounded-full border border-[#DCE4F2] bg-white px-4 py-1.5 text-[12px] font-medium text-[#64748B] hover:text-[#0F172A]'
            }, 'Cancel'),
            h('button', {
              type: 'button',
              onClick: handleSubmit,
              className: 'rounded-full bg-[#0022AB] hover:bg-[#00187A] px-5 py-1.5 text-[12px] font-semibold text-white shadow-[0_4px_12px_rgba(0,34,171,0.22)] transition-all'
            }, isEditing ? 'Save Changes' : 'Create Release')
          )
        )
      )
    );
    return (window.ReactDOM && window.ReactDOM.createPortal && document.body)
      ? window.ReactDOM.createPortal(modalEl, document.body)
      : modalEl;
  }

  // =========================================================================
  // 2. 发版资料弹窗（OA 影响范围 / 发版内容一键复制 + 三件套单下/打包下载）
  // =========================================================================
  function formatCnReleaseDate(isoStr) {
    var d = isoStr ? new Date(String(isoStr).slice(0, 10) + 'T00:00:00') : new Date();
    if (isNaN(d.getTime())) d = new Date();
    var weekdays = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
    var shortWeeks = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
    return {
      dateText: d.getFullYear() + '年' + (d.getMonth() + 1) + '月' + d.getDate() + '日',
      weekdayText: shortWeeks[d.getDay()],
      fullWeekdayText: weekdays[d.getDay()]
    };
  }

  function downloadBase64Blob(file) {
    if (!file || !file.base64) return;
    var binary = atob(file.base64);
    var bytes = new Uint8Array(binary.length);
    for (var i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    var blob = new Blob([bytes], { type: file.mime || 'application/octet-stream' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = file.name || 'release-file';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      URL.revokeObjectURL(url);
      if (a.parentNode) a.parentNode.removeChild(a);
    }, 1500);
  }

  function ReleasePackModal(props) {
    var open = Boolean(props.open);
    var version = props.version || null;
    var onClose = props.onClose || function () {};
    var onToast = props.onToast || function () {};

    var _includeDetail = useState(false);
    var includeDetail = _includeDetail[0], setIncludeDetail = _includeDetail[1];

    var _impactText = useState('');
    var impactText = _impactText[0], setImpactText = _impactText[1];

    var _contentText = useState('');
    var contentText = _contentText[0], setContentText = _contentText[1];

    var _copiedKey = useState('');
    var copiedKey = _copiedKey[0], setCopiedKey = _copiedKey[1];

    var _downloadingKey = useState('');
    var downloadingKey = _downloadingKey[0], setDownloadingKey = _downloadingKey[1];

    var _error = useState('');
    var error = _error[0], setError = _error[1];

    var sysName = version ? (version.system || '智链平台') : '智链平台';
    var verNo = version ? (normalizeVersionBody(version.versionNo, sysName) || version.versionNo || '未命名版本') : '';
    var releaseName = (sysName + verNo).replace(/\s+/g, '');
    var cn = formatCnReleaseDate(version && version.launchDate ? version.launchDate : '');
    var linkedDemands = (version && Array.isArray(version.linkedDemands)) ? version.linkedDemands : [];
    var demandSig = linkedDemands.map(function (d) { return d.id + ':' + d.title + ':' + (d.detail || ''); }).join('|');

    function buildDefaultImpactText() {
      var oaImpactLine = '此次是' + sysName + ' ' + verNo + '版本发布，内部系统，滚动发版，发版对客户无影响';
      return [
        '此次发版不影响任何用户使用',
        '本次发版需要以下团队执行操作：',
        '1）数据库：无',
        '2）B2B：无',
        '3）成都运维：发行版本',
        '',
        oaImpactLine
      ].join('\n');
    }

    function buildDefaultContentText(withDetail) {
      if (!linkedDemands.length) return '1、待补充本次版本更新内容';
      return linkedDemands.map(function (d, idx) {
        var cleanTitle = String(d.title || '未命名需求').replace(/^\d+[、.)\]]\s*/, '').trim();
        var cleanDetail = String(d.detail || '').replace(/^\d+[、.)\]]\s*/, '').trim();
        var line = (withDetail && cleanDetail && cleanDetail !== '新建需求' && cleanDetail !== '暂无进展记录')
          ? (cleanTitle + '：' + cleanDetail)
          : cleanTitle;
        return (idx + 1) + '、' + line;
      }).join('\n');
    }

    useEffect(function () {
      if (!open || !version) return;
      setError('');
      setCopiedKey('');
      setDownloadingKey('');
      setImpactText(buildDefaultImpactText());
      setContentText(buildDefaultContentText(includeDetail));
    }, [open, version && version.versionKey, version && version.launchDate, demandSig]);

    useEffect(function () {
      if (!open || !version) return;
      setContentText(buildDefaultContentText(includeDetail));
    }, [includeDetail]);

    useEffect(function () {
      if (!open) return;
      function onKeyDown(e) {
        if (e.key === 'Escape') onClose();
      }
      window.addEventListener('keydown', onKeyDown);
      return function () { window.removeEventListener('keydown', onKeyDown); };
    }, [open, onClose]);

    if (!open || !version) return null;

    function copyText(key, text) {
      function markCopied() {
        setCopiedKey(key);
        setTimeout(function () {
          setCopiedKey(function (cur) { return cur === key ? '' : cur; });
        }, 1800);
      }
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(markCopied).catch(function () {
          fallbackCopy(text, markCopied);
        });
      } else {
        fallbackCopy(text, markCopied);
      }
    }

    function fallbackCopy(text, onDone) {
      try {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        if (onDone) onDone();
      } catch (_) {}
    }

    function parseCurrentUpdateItems() {
      var lines = String(contentText || '')
        .split(/\r?\n/)
        .map(function (line) { return line.replace(/^\d+\s*[、.)）]\s*/, '').trim(); })
        .filter(Boolean);
      return lines.length ? lines : ['待补充本次版本更新内容'];
    }

    function handleDownload(targetKey) {
      var api = window.CoreStudioDesktopApi;
      if (!api || !api.createReleaseDocuments) {
        setError('发版文档接口未就绪');
        return;
      }
      setError('');
      setDownloadingKey(targetKey);
      var updateItems = parseCurrentUpdateItems();
      api.createReleaseDocuments({
        releaseSystemName: sysName,
        releaseVersionNo: verNo,
        releaseDateText: cn.dateText,
        releaseWeekdayText: cn.weekdayText,
        updateItems: updateItems
      }).then(function (res) {
        var files = (res && res.files) || [];
        if (targetKey === 'zip' && res && res.zipFile) {
          downloadBase64Blob(res.zipFile);
          onToast('已下载 ' + res.zipFile.name + '（含 ' + updateItems.length + ' 项需求）');
          return;
        }
        var targetFile = null;
        if (targetKey === 'announcement') {
          targetFile = files.find(function (f) { return f.name.indexOf('发版公告') >= 0; }) || files[0];
        } else if (targetKey === 'demandList') {
          targetFile = files.find(function (f) { return f.name.indexOf('需求清单') >= 0; }) || files[1];
        } else if (targetKey === 'acceptance') {
          targetFile = files.find(function (f) { return f.name.indexOf('用户验收报告') >= 0 || f.name.indexOf('.xlsx') >= 0; }) || files[2];
        }
        if (targetFile) {
          downloadBase64Blob(targetFile);
          onToast('已下载 ' + targetFile.name);
        }
      }).catch(function (err) {
        setError('生成失败：' + (err && err.message ? err.message : String(err)));
      }).finally(function () {
        setDownloadingKey('');
      });
    }

    var docCards = [
      { key: 'announcement', name: releaseName + ' 发版公告.docx', desc: 'OA Release Announcement', badge: 'DOCX' },
      { key: 'demandList', name: releaseName + ' 需求清单.docx', desc: 'OA Spec List', badge: 'DOCX' },
      { key: 'acceptance', name: releaseName + ' 用户验收报告.xlsx', desc: 'OA UAT Report', badge: 'XLSX' }
    ];

    var modalEl = h('div', {
      style: { position: 'fixed', inset: 0, zIndex: 160 },
      className: 'flex items-center justify-center bg-transparent p-6',
      onClick: function (e) { if (e.target === e.currentTarget) onClose(); }
    },
      h('div', {
        className: 'flex max-h-[86vh] w-full max-w-[1040px] flex-col overflow-hidden rounded-[22px] border border-[#CBD6EA] bg-white shadow-[0_28px_80px_rgba(15,23,42,0.18),0_4px_20px_rgba(0,34,171,0.08)]'
      },
        h('div', { className: 'flex items-center justify-between border-b border-[#EEF2F8] px-6 py-4' },
          h('div', null,
            h('div', { className: 'flex items-center gap-2' },
              h('h2', { className: 'text-[16px] font-bold tracking-[-0.015em] text-[#0F172A]' }, 'Release Pack · ' + releaseName),
              h('span', { className: 'rounded-full bg-[#EEF3FE] px-2.5 py-0.5 text-[11px] font-semibold text-[#0022AB] tabular-nums' },
                linkedDemands.length + ' specs'
              )
            ),
            h('p', { className: 'mt-0.5 text-[11.5px] text-[#64748B]' }, 'Copy OA text snippets or download generated release documents')
          ),
          h('button', {
            type: 'button',
            onClick: onClose,
            className: 'flex h-7 w-7 items-center justify-center rounded-full text-[16px] text-[#94A3B8] hover:bg-[#F1F5F9] hover:text-[#0F172A]'
          }, '×')
        ),

        error && h('div', { className: 'mx-6 mt-3 rounded-[10px] border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2 text-[12px] font-medium text-[#B91C1C]' }, error),

        h('div', { className: 'flex-1 overflow-y-auto px-6 py-4 space-y-4' },
          h('div', { className: 'grid grid-cols-2 gap-2.5 sm:grid-cols-4' },
            [
              { label: 'Release Name', value: releaseName, copyKey: 'releaseName' },
              { label: 'Release Date', value: cn.dateText + '（' + cn.weekdayText + '）' },
              { label: 'Window', value: '20:00 - 21:00' },
              { label: 'Impact', value: '无。' }
            ].map(function (cell) {
              var isCopied = cell.copyKey && copiedKey === cell.copyKey;
              return h('div', {
                key: cell.label,
                className: 'rounded-[12px] border border-[#E6ECF5] bg-[#FAFBFD] px-3.5 py-2.5'
              },
                h('div', { className: 'flex items-center justify-between gap-2' },
                  h('span', { className: 'text-[10.5px] font-medium text-[#94A3B8]' }, cell.label),
                  cell.copyKey && h('button', {
                    type: 'button',
                    onClick: function () { copyText(cell.copyKey, cell.value); },
                    className: 'rounded-full px-2 py-0.5 text-[10px] font-semibold transition-colors ' +
                      (isCopied
                        ? 'bg-[#0F766E] text-white'
                        : 'border border-[#DCE4F2] bg-white text-[#475569] hover:border-[#0022AB]/40 hover:text-[#0022AB]')
                  }, isCopied ? '✓ Copied' : 'Copy')
                ),
                h('div', { className: 'mt-0.5 truncate text-[12.5px] font-semibold text-[#0F172A] tabular-nums', title: cell.value }, cell.value)
              );
            })
          ),

          version.notifyParties && version.notifyParties.length > 0 && h('div', {
            className: 'flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-[#DCE6FF] bg-[#F5F8FF] px-3.5 py-2'
          },
            h('div', { className: 'flex flex-wrap items-center gap-1.5 text-[11.5px]' },
              h('span', { className: 'font-semibold text-[#475569]' }, 'Stakeholders to Notify:'),
              version.notifyParties.map(function (p) {
                return h('span', { key: p, className: 'rounded-full border border-[#C7D7FE] bg-white px-2 py-0.5 text-[11px] font-semibold text-[#0022AB]' }, p);
              })
            )
          ),

          h('div', { className: 'grid grid-cols-1 gap-4 lg:grid-cols-2' },
            h('section', { className: 'flex flex-col rounded-[16px] border border-[#E2E8F4] bg-[#FAFBFD] p-4' },
              h('div', { className: 'mb-2.5 flex items-center justify-between gap-2' },
                h('h3', { className: 'text-[13px] font-bold text-[#0F172A]' }, 'Impact & Instructions (OA)'),
                h('button', {
                  type: 'button',
                  onClick: function () { copyText('impact', impactText); },
                  className: 'rounded-full px-3.5 py-1 text-[11.5px] font-semibold transition-all ' +
                    (copiedKey === 'impact'
                      ? 'bg-[#0F766E] text-white'
                      : 'bg-[#0F172A] text-white hover:bg-[#1E293B]')
                }, copiedKey === 'impact' ? '✓ Copied' : 'Copy')
              ),
              h('textarea', {
                value: impactText,
                onChange: function (e) { setImpactText(e.target.value); },
                rows: 7,
                className: 'w-full flex-1 resize-none rounded-[12px] border border-[#DCE4F2] bg-white p-3 text-[12.5px] leading-relaxed text-[#0F172A] outline-none'
              })
            ),

            h('section', { className: 'flex flex-col rounded-[16px] border border-[#E2E8F4] bg-[#FAFBFD] p-4' },
              h('div', { className: 'mb-2.5 flex items-center justify-between gap-2' },
                h('div', { className: 'flex items-center gap-2' },
                  h('h3', { className: 'text-[13px] font-bold text-[#0F172A]' }, 'Release Content List'),
                  h('div', { className: 'inline-flex rounded-full border border-[#DCE4F2] bg-white p-0.5 text-[10.5px]' },
                    h('button', {
                      type: 'button',
                      onClick: function () { setIncludeDetail(false); },
                      className: 'rounded-full px-2 py-0.5 font-semibold transition-colors ' +
                        (!includeDetail ? 'bg-[#EEF3FE] text-[#0022AB]' : 'text-[#64748B]')
                    }, 'Titles Only'),
                    h('button', {
                      type: 'button',
                      onClick: function () { setIncludeDetail(true); },
                      className: 'rounded-full px-2 py-0.5 font-semibold transition-colors ' +
                        (includeDetail ? 'bg-[#EEF3FE] text-[#0022AB]' : 'text-[#64748B]')
                    }, 'With Details')
                  )
                ),
                h('button', {
                  type: 'button',
                  onClick: function () { copyText('content', contentText); },
                  className: 'rounded-full px-3.5 py-1 text-[11.5px] font-semibold transition-all ' +
                    (copiedKey === 'content'
                      ? 'bg-[#0F766E] text-white'
                      : 'bg-[#0F172A] text-white hover:bg-[#1E293B]')
                }, copiedKey === 'content' ? '✓ Copied' : 'Copy')
              ),
              h('textarea', {
                value: contentText,
                onChange: function (e) { setContentText(e.target.value); },
                rows: 7,
                className: 'w-full flex-1 resize-none rounded-[12px] border border-[#DCE4F2] bg-white p-3 text-[12.5px] leading-relaxed text-[#0F172A] outline-none'
              })
            )
          ),

          h('section', { className: 'rounded-[16px] border border-[#E2E8F4] bg-[#FAFBFD] p-4' },
            h('div', { className: 'mb-3 flex items-center justify-between gap-2' },
              h('h3', { className: 'text-[13px] font-bold text-[#0F172A]' }, 'Release Pack Files'),
              h('span', { className: 'text-[11px] text-[#94A3B8]' }, 'Generated directly from the Release Content List above')
            ),
            h('div', { className: 'grid grid-cols-1 gap-2.5 md:grid-cols-3' },
              docCards.map(function (doc) {
                var busy = downloadingKey === doc.key;
                return h('div', {
                  key: doc.key,
                  className: 'flex items-center justify-between gap-2.5 rounded-[12px] border border-[#DCE4F2] bg-white px-3.5 py-2.5 hover:border-[#0022AB]/35 transition-colors'
                },
                  h('div', { className: 'min-w-0 flex-1' },
                    h('div', { className: 'truncate text-[12px] font-semibold text-[#0F172A]', title: doc.name }, doc.name),
                    h('div', { className: 'mt-0.5 text-[10.5px] text-[#94A3B8]' }, doc.desc)
                  ),
                  h('button', {
                    type: 'button',
                    disabled: Boolean(downloadingKey),
                    onClick: function () { handleDownload(doc.key); },
                    className: 'shrink-0 rounded-full border border-[#C7D7FE] bg-[#EEF3FE] px-3 py-1 text-[11px] font-semibold text-[#0022AB] hover:bg-[#0022AB] hover:text-white disabled:opacity-45 transition-colors'
                  }, busy ? 'Generating...' : 'Download')
                );
              })
            )
          )
        ),

        h('div', { className: 'flex items-center justify-between border-t border-[#EEF2F8] bg-[#F8FAFD] px-6 py-3.5' },
          h('button', {
            type: 'button',
            onClick: onClose,
            className: 'rounded-full border border-[#DCE4F2] bg-white px-4 py-1.5 text-[12px] font-medium text-[#64748B] hover:text-[#0F172A]'
          }, 'Close'),
          h('button', {
            type: 'button',
            disabled: Boolean(downloadingKey),
            onClick: function () { handleDownload('zip'); },
            className: 'rounded-full bg-[#0022AB] hover:bg-[#00187A] px-5 py-1.5 text-[12px] font-semibold text-white shadow-[0_4px_12px_rgba(0,34,171,0.22)] disabled:opacity-50 transition-all'
          }, downloadingKey === 'zip' ? 'Packaging...' : 'Download All (.zip)')
        )
      )
    );

    return (window.ReactDOM && window.ReactDOM.createPortal && document.body)
      ? window.ReactDOM.createPortal(modalEl, document.body)
      : modalEl;
  }

  // =========================================================================
  // 3. 推送发版通知至业务端（企业微信群 Webhook + 本地业务方对接人配置）
  // =========================================================================
  function normalizeBizKey(raw) {
    var s = String(raw || '').trim().toLowerCase();
    if (!s) return '';
    if (s.indexOf('4pl') >= 0) return '4pl';
    if (s.indexOf('自营') >= 0 || s.indexOf('juslink') >= 0) return 'juslink自营';
    if (s.indexOf('控制塔') >= 0) return '控制塔';
    if (s.indexOf('天眼') >= 0) return '天眼';
    if (s.indexOf('jusgo') >= 0) return 'jusgo';
    if (s.indexOf('大数据') >= 0) return '大数据';
    return s;
  }

  function matchNotifyContacts(version, contacts) {
    var parties = version && Array.isArray(version.notifyParties) ? version.notifyParties : [];
    var matched = [];
    var seenNames = {};
    parties.forEach(function (party) {
      var pKey = normalizeBizKey(party);
      var found = (contacts || []).find(function (c) {
        return c && normalizeBizKey(c.businessSide) === pKey && c.name;
      });
      if (found && !seenNames[found.name]) {
        seenNames[found.name] = true;
        matched.push(found);
      }
    });
    return matched;
  }

  function buildWecomNotifyText(version, contacts) {
    if (!version) return '';
    var displayName = version.displayName || buildFullVersionName(version.system || '智链平台', version.versionNo || '');
    var demands = Array.isArray(version.linkedDemands) ? version.linkedDemands : [];
    var parties = Array.isArray(version.notifyParties) ? version.notifyParties : [];
    var matchedContacts = matchNotifyContacts(version, contacts);

    var lines = [];
    if (matchedContacts.length > 0) {
      lines.push(matchedContacts.map(function (c) { return '@' + c.name; }).join(' '));
    }

    if (parties.length > 0) {
      lines.push('同步一下，' + displayName + ' 今晚发版，涉及相关业务线的需求如下：');
    } else {
      lines.push('同步一下，' + displayName + ' 今晚发版，本次主要更新如下：');
    }

    if (demands.length > 0) {
      demands.forEach(function (d, idx) {
        var title = String(d.title || '未命名需求').trim();
        var sides = Array.isArray(d.businessSides) && d.businessSides.length > 0
          ? d.businessSides.join('、')
          : '';
        lines.push((idx + 1) + '. ' + title + (sides ? (' - ' + sides) : ''));
      });
    } else {
      lines.push('1. （暂无关联需求，请手动补充）');
    }

    return lines.join('\n');
  }

  function WecomNotifyModal(props) {
    var open = Boolean(props.open);
    var version = props.version || null;
    var onClose = props.onClose || function () {};
    var onToast = props.onToast || function () {};

    var _tab = useState('send'); // 'send' | 'config'
    var tab = _tab[0], setTab = _tab[1];

    var _loading = useState(false);
    var loading = _loading[0], setLoading = _loading[1];

    var _webhooks = useState([]);
    var webhooks = _webhooks[0], setWebhooks = _webhooks[1];

    var _contacts = useState([]);
    var contacts = _contacts[0], setContacts = _contacts[1];

    var _selectedWebhookIds = useState([]);
    var selectedWebhookIds = _selectedWebhookIds[0], setSelectedWebhookIds = _selectedWebhookIds[1];

    var _content = useState('');
    var content = _content[0], setContent = _content[1];

    var _sending = useState(false);
    var sending = _sending[0], setSending = _sending[1];

    var _savingConfig = useState(false);
    var savingConfig = _savingConfig[0], setSavingConfig = _savingConfig[1];

    var _error = useState('');
    var error = _error[0], setError = _error[1];

    var _draftWebhooks = useState([]);
    var draftWebhooks = _draftWebhooks[0], setDraftWebhooks = _draftWebhooks[1];

    var _draftContacts = useState([]);
    var draftContacts = _draftContacts[0], setDraftContacts = _draftContacts[1];

    function pickInitialWebhookIds(list) {
      if (!Array.isArray(list) || !list.length) return [];
      var defaults = list.filter(function (w) { return w.isDefault && w.url; }).map(function (w) { return w.id; });
      if (defaults.length) return defaults;
      if (list.length === 1 && list[0].url) return [list[0].id];
      return [];
    }

    useEffect(function () {
      if (!open || !version) return;
      setTab('send');
      setError('');
      setSending(false);
      setSavingConfig(false);

      var api = window.CoreStudioDesktopApi;
      if (!api || !api.loadWecomWebhookConfig) {
        setContent(buildWecomNotifyText(version, []));
        return;
      }

      setLoading(true);
      api.loadWecomWebhookConfig()
        .then(function (cfg) {
          var wh = Array.isArray(cfg && cfg.webhooks) ? cfg.webhooks : [];
          var ct = Array.isArray(cfg && cfg.contacts) ? cfg.contacts : [];
          setWebhooks(wh);
          setContacts(ct);
          setDraftWebhooks(wh.map(function (x) { return Object.assign({}, x); }));
          setDraftContacts(ct.map(function (x) { return Object.assign({}, x); }));
          setSelectedWebhookIds(pickInitialWebhookIds(wh));
          setContent(buildWecomNotifyText(version, ct));
        })
        .catch(function (err) {
          setError((err && err.message) || '加载企微配置失败');
          setContent(buildWecomNotifyText(version, []));
        })
        .finally(function () { setLoading(false); });
    }, [open, version && version.versionKey]);

    useEffect(function () {
      if (!open) return;
      function onKeyDown(e) { if (e.key === 'Escape') onClose(); }
      window.addEventListener('keydown', onKeyDown);
      return function () { window.removeEventListener('keydown', onKeyDown); };
    }, [open, onClose]);

    if (!open || !version) return null;

    var displayName = version.displayName || buildFullVersionName(version.system || '智链平台', version.versionNo || '');
    var matchedContacts = matchNotifyContacts(version, contacts);
    var mentionIds = matchedContacts.map(function (c) { return c.mentionId; }).filter(Boolean);

    function toggleWebhook(id) {
      setSelectedWebhookIds(function (prev) {
        return prev.indexOf(id) >= 0 ? prev.filter(function (x) { return x !== id; }) : prev.concat([id]);
      });
    }

    function handleCopyContent() {
      var text = String(content || '').trim();
      if (!text) return;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () {
          onToast('已复制通知文案');
        }).catch(function () {});
      }
    }

    function handleSend() {
      setError('');
      var text = String(content || '').trim();
      if (!text) {
        setError('通知内容不能为空');
        return;
      }
      if (!selectedWebhookIds.length) {
        setError('请先勾选至少一个企微群 Webhook');
        return;
      }
      var api = window.CoreStudioDesktopApi;
      if (!api || !api.sendWecomWebhook) {
        setError('当前环境未启用本地企微推送接口');
        return;
      }
      setSending(true);
      api.sendWecomWebhook({
        webhookIds: selectedWebhookIds,
        content: text,
        mentionIds: mentionIds
      }).then(function (res) {
        if (res && res.ok) {
          onToast('已成功推送通知至 ' + (res.sentCount || selectedWebhookIds.length) + ' 个企微群');
          onClose();
        } else {
          var failedMsgs = (res && Array.isArray(res.results) ? res.results : [])
            .filter(function (r) { return !r.ok; })
            .map(function (r) { return (r.name || r.id) + '：' + (r.error || '发送失败'); });
          setError(failedMsgs.length ? failedMsgs.join('；') : '推送失败，请检查 Webhook 地址');
        }
      }).catch(function (err) {
        setError((err && err.message) || '推送失败');
      }).finally(function () {
        setSending(false);
      });
    }

    function handleSaveConfig() {
      setError('');
      var api = window.CoreStudioDesktopApi;
      if (!api || !api.saveWecomWebhookConfig) {
        setError('当前环境未启用本地配置保存接口');
        return;
      }
      setSavingConfig(true);
      api.saveWecomWebhookConfig({
        webhooks: draftWebhooks,
        contacts: draftContacts
      }).then(function (res) {
        var saved = (res && res.config) || { webhooks: draftWebhooks, contacts: draftContacts };
        setWebhooks(saved.webhooks || []);
        setContacts(saved.contacts || []);
        setDraftWebhooks((saved.webhooks || []).map(function (x) { return Object.assign({}, x); }));
        setDraftContacts((saved.contacts || []).map(function (x) { return Object.assign({}, x); }));
        setSelectedWebhookIds(pickInitialWebhookIds(saved.webhooks || []));
        setContent(buildWecomNotifyText(version, saved.contacts || []));
        onToast('本地企微配置已保存');
        setTab('send');
      }).catch(function (err) {
        setError((err && err.message) || '保存配置失败');
      }).finally(function () {
        setSavingConfig(false);
      });
    }

    var modalEl = h('div', {
      style: { position: 'fixed', inset: 0, zIndex: 170 },
      className: 'flex items-center justify-center bg-black/20 p-6',
      onClick: function (e) { if (e.target === e.currentTarget) onClose(); }
    },
      h('div', {
        className: 'flex max-h-[86vh] w-full max-w-[740px] flex-col overflow-hidden rounded-[22px] border border-[#CBD6EA] bg-white shadow-[0_28px_80px_rgba(15,23,42,0.18),0_4px_20px_rgba(0,34,171,0.08)]'
      },
        h('div', { className: 'flex items-center justify-between border-b border-[#EEF2F8] px-6 py-4' },
          h('div', null,
            h('h2', { className: 'text-[16px] font-bold tracking-[-0.015em] text-[#0F172A]' }, 'Notify Business · ' + displayName),
            h('p', { className: 'mt-0.5 text-[11.5px] text-[#64748B]' }, 'Send via WeCom group bot webhook; edit message before sending')
          ),
          h('button', {
            type: 'button',
            onClick: onClose,
            className: 'flex h-7 w-7 items-center justify-center rounded-full text-[#94A3B8] hover:bg-[#F1F5F9] hover:text-[#334155]'
          }, '✕')
        ),

        h('div', { className: 'flex items-center justify-between border-b border-[#EEF2F8] bg-[#FAFBFD] px-6 py-2' },
          h('div', { className: 'inline-flex rounded-full border border-[#DCE4F2] bg-white p-0.5' },
            h('button', {
              type: 'button',
              onClick: function () { setError(''); setTab('send'); },
              className: 'rounded-full px-3.5 py-1 text-[11.5px] font-semibold transition-colors ' +
                (tab === 'send' ? 'bg-[#0022AB] text-white' : 'text-[#64748B] hover:text-[#0F172A]')
            }, 'Send Notice'),
            h('button', {
              type: 'button',
              onClick: function () { setError(''); setTab('config'); },
              className: 'rounded-full px-3.5 py-1 text-[11.5px] font-semibold transition-colors ' +
                (tab === 'config' ? 'bg-[#0022AB] text-white' : 'text-[#64748B] hover:text-[#0F172A]')
            }, 'Webhooks & Contacts')
          ),
          h('span', { className: 'text-[11px] text-[#94A3B8]' }, 'Stored locally only, never synced to GitHub')
        ),

        h('div', { className: 'flex-1 overflow-y-auto px-6 py-4 space-y-4' },
          error && h('div', { className: 'rounded-[10px] border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2 text-[12px] text-[#B91C1C]' }, error),

          tab === 'send'
            ? h('div', { className: 'space-y-4' },
                h('div', { className: 'rounded-[14px] border border-[#E2E8F4] bg-[#FAFBFD] p-3.5 space-y-2' },
                  h('div', { className: 'flex items-center justify-between' },
                    h('span', { className: 'text-[12px] font-semibold text-[#334155]' }, 'Target WeCom Groups'),
                    h('button', {
                      type: 'button',
                      onClick: function () { setTab('config'); },
                      className: 'text-[11px] font-semibold text-[#0022AB] hover:underline'
                    }, '+ Manage Webhooks')
                  ),
                  loading
                    ? h('div', { className: 'py-2 text-[11.5px] text-[#94A3B8]' }, 'Loading config...')
                    : webhooks.length === 0
                      ? h('div', { className: 'flex items-center justify-between rounded-[10px] border border-dashed border-[#CBD5E1] bg-white px-3.5 py-2.5' },
                          h('span', { className: 'text-[12px] text-[#64748B]' }, 'No WeCom group webhooks configured yet'),
                          h('button', {
                            type: 'button',
                            onClick: function () { setTab('config'); },
                            className: 'rounded-full bg-[#EEF3FE] px-3 py-1 text-[11.5px] font-semibold text-[#0022AB] hover:bg-[#0022AB] hover:text-white transition-colors'
                          }, 'Configure →')
                        )
                      : h('div', { className: 'flex flex-wrap gap-2' },
                          webhooks.map(function (w) {
                            var checked = selectedWebhookIds.indexOf(w.id) >= 0;
                            return h('button', {
                              key: w.id,
                              type: 'button',
                              onClick: function () { toggleWebhook(w.id); },
                              className: 'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[12px] font-medium transition-all ' +
                                (checked
                                  ? 'border-[#0022AB] bg-[#EEF3FE] text-[#0022AB]'
                                  : 'border-[#DCE4F2] bg-white text-[#475569] hover:border-[#94A3B8]')
                            },
                              h('span', { className: 'text-[11px]' }, checked ? '✓' : '○'),
                              h('span', null, w.name || 'Unnamed Group')
                            );
                          })
                        )
                ),

                h('div', { className: 'space-y-2' },
                  h('div', { className: 'flex items-center justify-between' },
                    h('label', { className: 'text-[12px] font-semibold text-[#334155]' }, 'Message Preview (Editable)'),
                    h('div', { className: 'flex items-center gap-2' },
                      h('button', {
                        type: 'button',
                        onClick: function () { setContent(buildWecomNotifyText(version, contacts)); },
                        className: 'text-[11px] font-medium text-[#64748B] hover:text-[#0F172A]'
                      }, 'Reset'),
                      h('button', {
                        type: 'button',
                        onClick: handleCopyContent,
                        className: 'rounded-full border border-[#DCE4F2] bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#475569] hover:border-[#0022AB]/40 hover:text-[#0022AB]'
                      }, 'Copy')
                    )
                  ),
                  h('textarea', {
                    value: content,
                    onChange: function (e) { setContent(e.target.value); },
                    rows: 8,
                    className: 'w-full rounded-[12px] border border-[#CBD5E7] bg-white px-3.5 py-2.5 text-[12.5px] leading-relaxed text-[#0F172A] outline-none focus:border-[#0022AB] focus:ring-2 focus:ring-[#0022AB]/10'
                  }),
                  matchedContacts.length > 0 && h('div', { className: 'flex flex-wrap items-center gap-1.5 text-[11px] text-[#64748B]' },
                    h('span', null, 'Matched contacts:'),
                    matchedContacts.map(function (c) {
                      return h('span', {
                        key: c.businessSide + '-' + c.name,
                        className: 'inline-flex items-center gap-1 rounded-full border border-[#DCE6FF] bg-[#F8FAFF] px-2 py-0.5 text-[11px] text-[#334155]'
                      },
                        h('span', { className: 'font-semibold text-[#0022AB]' }, '@' + c.name),
                        h('span', { className: 'text-[#94A3B8]' }, '(' + c.businessSide + ')'),
                        c.mentionId && h('span', { title: 'WeCom userid/phone configured for real @mention', className: 'h-1.5 w-1.5 rounded-full bg-[#10B981]' })
                      );
                    }),
                    mentionIds.length < matchedContacts.length && h('span', { className: 'text-[#94A3B8]' }, '· Add userid/phone in config to enable real @mentions')
                  )
                )
              )
            : h('div', { className: 'space-y-5' },
                h('section', { className: 'space-y-2.5' },
                  h('div', { className: 'flex items-center justify-between' },
                    h('h3', { className: 'text-[13px] font-bold text-[#0F172A]' }, '1. WeCom Group Webhooks'),
                    h('button', {
                      type: 'button',
                      onClick: function () {
                        setDraftWebhooks(function (prev) {
                          return prev.concat([{
                            id: 'wh_' + Date.now().toString(36) + '_' + prev.length,
                            name: '',
                            url: '',
                            businessSides: [],
                            isDefault: prev.length === 0
                          }]);
                        });
                      },
                      className: 'rounded-full border border-[#C7D7FE] bg-[#EEF3FE] px-3 py-1 text-[11px] font-semibold text-[#0022AB] hover:bg-[#0022AB] hover:text-white transition-colors'
                    }, '+ Add Webhook')
                  ),
                  draftWebhooks.length === 0
                    ? h('div', { className: 'rounded-[10px] border border-dashed border-[#DCE4F2] py-4 text-center text-[11.5px] text-[#94A3B8]' }, 'Click "+ Add Webhook" to register a WeCom group bot URL')
                    : h('div', { className: 'space-y-2' },
                        draftWebhooks.map(function (w, idx) {
                          return h('div', {
                            key: w.id || idx,
                            className: 'rounded-[12px] border border-[#E2E8F4] bg-[#FAFBFD] p-3 space-y-2'
                          },
                            h('div', { className: 'flex items-center gap-2' },
                              h('input', {
                                type: 'text',
                                value: w.name || '',
                                placeholder: 'Group name (e.g. Release Sync Group)',
                                onChange: function (e) {
                                  var val = e.target.value;
                                  setDraftWebhooks(function (prev) {
                                    return prev.map(function (item, i) { return i === idx ? Object.assign({}, item, { name: val }) : item; });
                                  });
                                },
                                className: 'h-[32px] flex-1 rounded-[8px] border border-[#D4DFEE] bg-white px-2.5 text-[12px] text-[#0F172A] outline-none focus:border-[#0022AB]'
                              }),
                              h('label', { className: 'inline-flex shrink-0 items-center gap-1 text-[11.5px] text-[#475569] cursor-pointer select-none' },
                                h('input', {
                                  type: 'checkbox',
                                  checked: Boolean(w.isDefault),
                                  onChange: function (e) {
                                    var chk = e.target.checked;
                                    setDraftWebhooks(function (prev) {
                                      return prev.map(function (item, i) { return i === idx ? Object.assign({}, item, { isDefault: chk }) : item; });
                                    });
                                  }
                                }),
                                'Default'
                              ),
                              h('button', {
                                type: 'button',
                                onClick: function () {
                                  setDraftWebhooks(function (prev) { return prev.filter(function (_, i) { return i !== idx; }); });
                                },
                                className: 'shrink-0 rounded-full px-2 py-1 text-[11px] text-[#94A3B8] hover:bg-[#FEE2E2] hover:text-[#DC2626]'
                              }, 'Delete')
                            ),
                            h('input', {
                              type: 'text',
                              value: w.url || '',
                              placeholder: 'https://qyapi.weixin.qq.com/cgi-bin/webhook/send?key=...',
                              onChange: function (e) {
                                var val = e.target.value;
                                setDraftWebhooks(function (prev) {
                                  return prev.map(function (item, i) { return i === idx ? Object.assign({}, item, { url: val }) : item; });
                                });
                              },
                              className: 'h-[32px] w-full rounded-[8px] border border-[#D4DFEE] bg-white px-2.5 text-[11.5px] font-mono text-[#334155] outline-none focus:border-[#0022AB]'
                            })
                          );
                        })
                      )
                ),

                h('section', { className: 'space-y-2.5' },
                  h('div', { className: 'flex items-center justify-between' },
                    h('h3', { className: 'text-[13px] font-bold text-[#0F172A]' }, '2. Stakeholder ↔ Contact Mapping'),
                    h('button', {
                      type: 'button',
                      onClick: function () {
                        setDraftContacts(function (prev) {
                          return prev.concat([{ businessSide: '', name: '', mentionId: '' }]);
                        });
                      },
                      className: 'rounded-full border border-[#DCE4F2] bg-white px-3 py-1 text-[11px] font-semibold text-[#475569] hover:border-[#0022AB]/40 hover:text-[#0022AB]'
                    }, '+ Add Mapping')
                  ),
                  h('div', { className: 'space-y-1.5' },
                    draftContacts.map(function (c, idx) {
                      return h('div', { key: idx, className: 'grid grid-cols-12 items-center gap-2' },
                        h('input', {
                          type: 'text',
                          value: c.businessSide || '',
                          placeholder: 'Stakeholder (e.g. 4PL)',
                          onChange: function (e) {
                            var val = e.target.value;
                            setDraftContacts(function (prev) {
                              return prev.map(function (item, i) { return i === idx ? Object.assign({}, item, { businessSide: val }) : item; });
                            });
                          },
                          className: 'col-span-3 h-[30px] rounded-[8px] border border-[#D4DFEE] bg-white px-2.5 text-[12px] text-[#0F172A] outline-none focus:border-[#0022AB]'
                        }),
                        h('input', {
                          type: 'text',
                          value: c.name || '',
                          placeholder: 'Contact name',
                          onChange: function (e) {
                            var val = e.target.value;
                            setDraftContacts(function (prev) {
                              return prev.map(function (item, i) { return i === idx ? Object.assign({}, item, { name: val }) : item; });
                            });
                          },
                          className: 'col-span-3 h-[30px] rounded-[8px] border border-[#D4DFEE] bg-white px-2.5 text-[12px] text-[#0F172A] outline-none focus:border-[#0022AB]'
                        }),
                        h('input', {
                          type: 'text',
                          value: c.mentionId || '',
                          placeholder: 'WeCom userid or phone (optional)',
                          onChange: function (e) {
                            var val = e.target.value;
                            setDraftContacts(function (prev) {
                              return prev.map(function (item, i) { return i === idx ? Object.assign({}, item, { mentionId: val }) : item; });
                            });
                          },
                          className: 'col-span-5 h-[30px] rounded-[8px] border border-[#D4DFEE] bg-white px-2.5 text-[11.5px] text-[#334155] outline-none focus:border-[#0022AB]'
                        }),
                        h('button', {
                          type: 'button',
                          onClick: function () {
                            setDraftContacts(function (prev) { return prev.filter(function (_, i) { return i !== idx; }); });
                          },
                          className: 'col-span-1 text-center text-[11px] text-[#94A3B8] hover:text-[#DC2626]'
                        }, '✕')
                      );
                    })
                  )
                )
              )
        ),

        h('div', { className: 'flex items-center justify-between border-t border-[#EEF2F8] bg-[#F8FAFD] px-6 py-3.5' },
          h('button', {
            type: 'button',
            onClick: function () {
              if (tab === 'config') { setError(''); setTab('send'); }
              else onClose();
            },
            className: 'rounded-full border border-[#DCE4F2] bg-white px-4 py-1.5 text-[12px] font-medium text-[#64748B] hover:text-[#0F172A]'
          }, tab === 'config' ? 'Back' : 'Cancel'),
          tab === 'send'
            ? h('button', {
                type: 'button',
                disabled: sending || !selectedWebhookIds.length,
                onClick: handleSend,
                className: 'rounded-full bg-[#0022AB] hover:bg-[#00187A] px-5 py-1.5 text-[12px] font-semibold text-white shadow-[0_4px_12px_rgba(0,34,171,0.22)] disabled:opacity-45 transition-all'
              }, sending ? 'Sending...' : 'Send to WeCom')
            : h('button', {
                type: 'button',
                disabled: savingConfig,
                onClick: handleSaveConfig,
                className: 'rounded-full bg-[#0022AB] hover:bg-[#00187A] px-5 py-1.5 text-[12px] font-semibold text-white shadow-[0_4px_12px_rgba(0,34,171,0.22)] disabled:opacity-45 transition-all'
              }, savingConfig ? 'Saving...' : 'Save Local Config')
        )
      )
    );

    return (window.ReactDOM && window.ReactDOM.createPortal && document.body)
      ? window.ReactDOM.createPortal(modalEl, document.body)
      : modalEl;
  }

  window.VersionEditorModal = VersionEditorModal;
  window.ReleasePackModal = ReleasePackModal;
  window.WecomNotifyModal = WecomNotifyModal;
})();
