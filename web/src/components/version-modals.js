(function () {
  var React = window.React;
  if (!React) return;
  var h = React.createElement;
  var useState = React.useState;
  var useMemo = React.useMemo;
  var useEffect = React.useEffect;
  var useRef = React.useRef;

  var PAGE_SIZE = 10;

  var SYSTEM_CHOICES = [
    { id: '智链平台', label: 'IChain', fullName: '智链平台', bg: '#EEF3FE', color: '#0022AB', border: '#D4E1FC' },
    { id: '业务中台', label: 'Biz', fullName: '业务中台', bg: '#F0FDFA', color: '#0F766E', border: '#CCFBF1' },
    { id: '技术中台', label: 'Tech', fullName: '技术中台', bg: '#F1F5F9', color: '#475569', border: '#E2E8F0' }
  ];

  var VERSION_STATUS_OPTIONS = ['规划中', '研发中', '测试中', '验收中', '已上线', '已取消'];

  function getSystemMeta(sys) {
    return SYSTEM_CHOICES.find(function (s) { return s.id === sys; }) || SYSTEM_CHOICES[0];
  }

  function normalizeStatus(status) {
    var text = String(status || '规划中').trim();
    if (text.indexOf('取消') >= 0 || text.indexOf('作废') >= 0) return '已取消';
    if (text.indexOf('上线') >= 0 || text.indexOf('完成') >= 0 || text.indexOf('完毕') >= 0) return '已上线';
    if (text.indexOf('验收') >= 0 || text.indexOf('UAT') >= 0) return '验收中';
    if (text.indexOf('测试') >= 0 || text.indexOf('SIT') >= 0 || text.indexOf('提测') >= 0) return '测试中';
    if (text.indexOf('研发') >= 0 || text.indexOf('进行') >= 0 || text.indexOf('处理') >= 0) return '研发中';
    return '规划中';
  }

  function getStatusStyle(status) {
    var s = normalizeStatus(status);
    if (s === '已上线') return { bg: '#ECFDF5', color: '#047857', border: '#A7F3D0' };
    if (s === '验收中') return { bg: '#F0FDFA', color: '#0F766E', border: '#99F6E4' };
    if (s === '测试中') return { bg: '#FFFBEB', color: '#B45309', border: '#FDE68A' };
    if (s === '研发中') return { bg: '#FFF7ED', color: '#C2410C', border: '#FED7AA' };
    if (s === '已取消') return { bg: '#F1F5F9', color: '#64748B', border: '#E2E8F0' };
    return { bg: '#FFF1F2', color: '#BE123C', border: '#FECDD3' };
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

  function buildFullVersionName(sys, rawVer) {
    var pure = extractPureVersion(rawVer);
    if (!pure) return '';
    var sysName = String(sys || '智链平台').trim();
    if (sysName && pure.indexOf(sysName) === 0) return pure;
    return sysName ? (sysName + ' ' + pure) : pure;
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

    var _acceptanceDate = useState('');
    var acceptanceDate = _acceptanceDate[0], setAcceptanceDate = _acceptanceDate[1];

    var _launchDate = useState('');
    var launchDate = _launchDate[0], setLaunchDate = _launchDate[1];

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
        var vNo = extractPureVersion(editingVersion.versionNo || r.version_no || f.version_no || '');
        setSystem(editingVersion.system || r.system || defaultSystem || '智链平台');
        setVersionNo(vNo);
        setStatus(normalizeStatus(editingVersion.status || r.status || f.status || '规划中'));
        setAcceptanceDate(editingVersion.acceptanceDate || extractIsoDate(f.acceptance_date || f.dev_test_time || f.acceptance_time));
        setLaunchDate(editingVersion.launchDate || extractIsoDate(f.planned_launch_time || r.planned_launch_time || f.actual_launch_time || r.actual_launch_time || f.target_date));
        setReviewDate(editingVersion.reviewDate || extractIsoDate(f.review_time));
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
        setAcceptanceDate('');
        setLaunchDate('');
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
        if (!it || DEMAND_CATS.indexOf(String(it.tags || '').trim()) < 0) return;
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

    if (!open) return null;

    function toggleDemand(id) {
      setSelectedIds(function (prev) {
        return prev.indexOf(id) >= 0 ? prev.filter(function (x) { return x !== id; }) : prev.concat([id]);
      });
    }

    function handleSubmit() {
      var pureNo = extractPureVersion(versionNo);
      if (!pureNo) {
        setError('请先填写版本号（如 V1.17.0）');
        return;
      }
      var fullVersionName = buildFullVersionName(system, pureNo);
      onSave({
        existingRecordId: record && record.id ? String(record.id) : '',
        previousVersionNo: editingVersion ? extractPureVersion(editingVersion.versionNo || (record && record.version_no) || '') : '',
        versionNo: fullVersionName,
        pureVersionNo: pureNo,
        system: system,
        status: status,
        acceptanceDate: acceptanceDate,
        launchDate: launchDate,
        reviewDate: reviewDate,
        note: note.trim(),
        linkedDemandIds: selectedIds
      });
      onClose();
    }

    var modalEl = h('div', {
      style: { position: 'fixed', inset: 0, zIndex: 160 },
      className: 'flex items-center justify-center bg-transparent p-6',
      onClick: function (e) { if (e.target === e.currentTarget) onClose(); }
    },
      h('div', {
        className: 'flex max-h-[84vh] w-full max-w-[1100px] flex-col overflow-hidden rounded-[22px] border border-[#CBD6EA] bg-white shadow-[0_28px_80px_rgba(15,23,42,0.18),0_4px_20px_rgba(0,34,171,0.08)]'
      },
        // 极简纯白页头
        h('div', { className: 'flex items-center justify-between border-b border-[#EEF2F8] px-6 py-4' },
          h('div', null,
            h('h2', { className: 'text-[16px] font-bold tracking-[-0.015em] text-[#0F172A]' },
              isEditing ? ('编辑版本 · ' + (buildFullVersionName(system, versionNo) || '未命名')) : '新增版本'
            ),
            h('p', { className: 'mt-0.5 text-[11.5px] text-[#64748B]' }, '左侧维护版本节奏与状态，右侧勾选纳入本版本的需求（状态切换时关联需求将同步更新）')
          ),
          h('button', {
            type: 'button',
            onClick: onClose,
            className: 'flex h-7 w-7 items-center justify-center rounded-full text-[16px] text-[#94A3B8] hover:bg-[#F1F5F9] hover:text-[#0F172A]'
          }, '×')
        ),

        error && h('div', { className: 'mx-6 mt-3 rounded-[10px] border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2 text-[12px] font-medium text-[#B91C1C]' }, error),

        // 双栏主体：左版本信息 + 右选择需求
        h('div', { className: 'grid flex-1 min-h-0 grid-cols-1 divide-y divide-[#EEF2F8] md:grid-cols-[390px_minmax(0,1fr)] md:divide-x md:divide-y-0 overflow-hidden' },
          // 左栏：版本信息
          h('div', { className: 'overflow-y-auto p-5 space-y-4 bg-[#FAFBFD]' },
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

            h('div', { className: 'grid grid-cols-2 gap-3' },
              h('div', null,
                h('label', { className: 'mb-1 block text-[11.5px] font-semibold text-[#475569]' }, '版本号 *'),
                h('input', {
                  type: 'text',
                  value: versionNo,
                  placeholder: '如 V1.17.0',
                  onChange: function (e) { setVersionNo(e.target.value); setError(''); },
                  className: 'h-[34px] w-full rounded-[10px] border border-[#D4DFEE] bg-white px-3 text-[12.5px] font-bold text-[#0F172A] outline-none'
                })
              ),
              h('div', null,
                h('label', { className: 'mb-1 block text-[11.5px] font-semibold text-[#475569]' }, '版本状态'),
                h('select', {
                  value: status,
                  onChange: function (e) { setStatus(e.target.value); },
                  className: 'h-[34px] w-full rounded-[10px] border border-[#D4DFEE] bg-white px-2.5 text-[12px] font-semibold text-[#0F172A] outline-none cursor-pointer'
                },
                  VERSION_STATUS_OPTIONS.map(function (st) { return h('option', { key: st, value: st }, st); })
                )
              )
            ),

            h('div', { className: 'grid grid-cols-2 gap-3' },
              h('div', null,
                h('label', { className: 'mb-1 block text-[11.5px] font-semibold text-[#475569]' }, '验收日'),
                h(window.KorinDateInput, {
                  value: acceptanceDate,
                  onChange: setAcceptanceDate,
                  className: 'h-[34px] w-full rounded-[10px] border border-[#D4DFEE] bg-white px-2.5 text-[12px]',
                  valueClassName: 'font-medium text-[#334155]'
                })
              ),
              h('div', null,
                h('label', { className: 'mb-1 block text-[11.5px] font-semibold text-[#0022AB]' }, '上线日'),
                h(window.KorinDateInput, {
                  value: launchDate,
                  onChange: setLaunchDate,
                  className: 'h-[34px] w-full rounded-[10px] border border-[#C7D7FE] bg-white px-2.5 text-[12px]',
                  valueClassName: 'font-semibold text-[#0022AB]'
                })
              )
            ),

            h('div', null,
              h('label', { className: 'mb-1 block text-[11.5px] font-semibold text-[#475569]' }, '评审日（选填）'),
              h(window.KorinDateInput, {
                value: reviewDate,
                onChange: setReviewDate,
                className: 'h-[34px] w-full rounded-[10px] border border-[#D4DFEE] bg-white px-2.5 text-[12px]',
                valueClassName: 'font-medium text-[#334155]'
              })
            ),

            h('div', null,
              h('label', { className: 'mb-1 block text-[11.5px] font-semibold text-[#475569]' }, '版本备注（选填）'),
              h('textarea', {
                value: note,
                onChange: function (e) { setNote(e.target.value); },
                rows: 3,
                placeholder: '记录发版窗口、灰发策略或注意事项...',
                className: 'w-full resize-none rounded-[10px] border border-[#D4DFEE] bg-white px-3 py-2 text-[12px] leading-relaxed text-[#0F172A] placeholder:text-[#94A3B8] outline-none'
              })
            )
          ),

          // 右栏：选择需求信息（仅未占用需求）
          h('div', { className: 'flex min-h-[340px] flex-col overflow-hidden bg-white' },
            h('div', { className: 'flex flex-wrap items-center justify-between gap-2 border-b border-[#EEF2F8] px-5 py-3' },
              h('div', { className: 'flex items-center gap-2' },
                h('span', { className: 'text-[12.5px] font-bold text-[#0F172A]' }, '选择需求'),
                h('span', { className: 'rounded-full bg-[#EEF3FE] px-2 py-0.5 text-[11px] font-semibold text-[#0022AB] tabular-nums' }, '已选 ' + selectedIds.length + ' 条')
              ),
              h('div', { className: 'flex items-center gap-2' },
                h('label', { className: 'inline-flex items-center gap-1.5 text-[11px] text-[#64748B] cursor-pointer select-none' },
                  h('input', {
                    type: 'checkbox',
                    checked: onlySameSystem,
                    onChange: function (e) { setOnlySameSystem(e.target.checked); },
                    className: 'accent-[#0022AB]'
                  }),
                  '仅看 ' + getSystemMeta(system).label
                ),
                h('input', {
                  type: 'text',
                  value: demandSearch,
                  onChange: function (e) { setDemandSearch(e.target.value); },
                  placeholder: '搜需求、模块...',
                  className: 'h-[30px] w-[165px] rounded-full border border-[#DCE4F2] bg-[#F8FAFD] px-3 text-[11.5px] text-[#0F172A] placeholder:text-[#94A3B8] outline-none'
                })
              )
            ),

            h('div', { ref: listRef, className: 'flex-1 overflow-y-auto divide-y divide-[#F1F5FB] px-4 py-1' },
              visibleDemands.length === 0
                ? h('div', { className: 'py-14 text-center text-[12px] text-[#94A3B8]' }, '暂无可选的未排期需求')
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
                          }, d.status)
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
                '共 ' + visibleDemands.length + ' 条可选' +
                  (demandAvailability.excludedCount > 0
                    ? (' · 已隐藏其他版本占用 ' + demandAvailability.excludedCount + ' 条')
                    : '')
              ),
              totalPages > 1 && h('div', { className: 'flex items-center gap-1' },
                h('button', {
                  type: 'button',
                  disabled: safePage <= 1,
                  onClick: function () { goToPage(safePage - 1); },
                  className: 'h-6 rounded-full border border-[#DCE4F2] bg-white px-2.5 text-[11px] font-medium text-[#475569] hover:border-[#0022AB]/40 hover:text-[#0022AB] disabled:cursor-not-allowed disabled:opacity-40 transition-colors'
                }, '上一页'),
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
                }, '下一页')
              )
            )
          )
        ),

        // 底部按钮栏
        h('div', { className: 'flex items-center justify-between border-t border-[#EEF2F8] bg-[#F8FAFD] px-6 py-3.5' },
          h('div', null,
            record && onDelete && (!confirmDelete
              ? h('button', {
                  type: 'button',
                  onClick: function () { setConfirmDelete(true); },
                  className: 'text-[12px] font-medium text-[#94A3B8] hover:text-[#DC2626] transition-colors'
                }, '删除版本')
              : h('div', { className: 'flex items-center gap-2' },
                  h('span', { className: 'text-[11.5px] text-[#DC2626]' }, '确认删除该版本？需求将退回需求池'),
                  h('button', {
                    type: 'button',
                    onClick: function () { onDelete(record); onClose(); },
                    className: 'rounded-full bg-[#DC2626] px-2.5 py-0.5 text-[11px] font-semibold text-white'
                  }, '确认删除'),
                  h('button', {
                    type: 'button',
                    onClick: function () { setConfirmDelete(false); },
                    className: 'text-[11px] text-[#64748B]'
                  }, '取消')
                )
            )
          ),
          h('div', { className: 'flex items-center gap-2.5' },
            h('button', {
              type: 'button',
              onClick: onClose,
              className: 'rounded-full border border-[#DCE4F2] bg-white px-4 py-1.5 text-[12px] font-medium text-[#64748B] hover:text-[#0F172A]'
            }, '取消'),
            h('button', {
              type: 'button',
              onClick: handleSubmit,
              className: 'rounded-full bg-[#0022AB] hover:bg-[#00187A] px-5 py-1.5 text-[12px] font-semibold text-white shadow-[0_4px_12px_rgba(0,34,171,0.22)] transition-all'
            }, isEditing ? '保存修改' : '创建版本')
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

    var _includeDetail = useState(true);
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
    var verNo = version ? (extractPureVersion(version.versionNo) || version.versionNo || '未命名版本') : '';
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
      { key: 'announcement', name: releaseName + ' 发版公告.docx', desc: '用于 OA 发版公告上传', badge: 'DOCX' },
      { key: 'demandList', name: releaseName + ' 需求清单.docx', desc: '用于 OA 需求清单上传', badge: 'DOCX' },
      { key: 'acceptance', name: releaseName + ' 用户验收报告.xlsx', desc: '用于 OA 验收报告上传', badge: 'XLSX' }
    ];

    var modalEl = h('div', {
      style: { position: 'fixed', inset: 0, zIndex: 160 },
      className: 'flex items-center justify-center bg-transparent p-6',
      onClick: function (e) { if (e.target === e.currentTarget) onClose(); }
    },
      h('div', {
        className: 'flex max-h-[86vh] w-full max-w-[1040px] flex-col overflow-hidden rounded-[22px] border border-[#CBD6EA] bg-white shadow-[0_28px_80px_rgba(15,23,42,0.18),0_4px_20px_rgba(0,34,171,0.08)]'
      },
        // 极简纯白页头
        h('div', { className: 'flex items-center justify-between border-b border-[#EEF2F8] px-6 py-4' },
          h('div', null,
            h('div', { className: 'flex items-center gap-2' },
              h('h2', { className: 'text-[16px] font-bold tracking-[-0.015em] text-[#0F172A]' }, '发版资料 · ' + releaseName),
              h('span', { className: 'rounded-full bg-[#EEF3FE] px-2.5 py-0.5 text-[11px] font-semibold text-[#0022AB] tabular-nums' },
                linkedDemands.length + ' 项需求'
              )
            ),
            h('p', { className: 'mt-0.5 text-[11.5px] text-[#64748B]' }, '按当前版本与关联需求实时生成 OA 可复制文案及发版三件套（支持微调后复制或下载）')
          ),
          h('button', {
            type: 'button',
            onClick: onClose,
            className: 'flex h-7 w-7 items-center justify-center rounded-full text-[16px] text-[#94A3B8] hover:bg-[#F1F5F9] hover:text-[#0F172A]'
          }, '×')
        ),

        error && h('div', { className: 'mx-6 mt-3 rounded-[10px] border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2 text-[12px] font-medium text-[#B91C1C]' }, error),

        // 主体滚动区
        h('div', { className: 'flex-1 overflow-y-auto px-6 py-4 space-y-4' },
          // 顶部 4 项基础信息
          h('div', { className: 'grid grid-cols-2 gap-2.5 sm:grid-cols-4' },
            [
              { label: '版本名称', value: releaseName, copyKey: 'releaseName' },
              { label: '发版日期', value: cn.dateText + '（' + cn.weekdayText + '）' },
              { label: '发版时间', value: '20:00 - 21:00' },
              { label: '影响对象', value: '无。' }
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
                  }, isCopied ? '✓ 已复制' : '复制')
                ),
                h('div', { className: 'mt-0.5 truncate text-[12.5px] font-semibold text-[#0F172A] tabular-nums', title: cell.value }, cell.value)
              );
            })
          ),

          // 需通知业务方提示条（有才显示）
          version.notifyParties && version.notifyParties.length > 0 && h('div', {
            className: 'flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-[#DCE6FF] bg-[#F5F8FF] px-3.5 py-2'
          },
            h('div', { className: 'flex flex-wrap items-center gap-1.5 text-[11.5px]' },
              h('span', { className: 'font-semibold text-[#475569]' }, '需通知关联业务方：'),
              version.notifyParties.map(function (p) {
                return h('span', { key: p, className: 'rounded-full border border-[#C7D7FE] bg-white px-2 py-0.5 text-[11px] font-semibold text-[#0022AB]' }, p);
              })
            )
          ),

          // 双栏可复制文案区：OA 影响范围与操作说明 + 发版内容清单
          h('div', { className: 'grid grid-cols-1 gap-4 lg:grid-cols-2' },
            // 左：影响范围与操作说明
            h('section', { className: 'flex flex-col rounded-[16px] border border-[#E2E8F4] bg-[#FAFBFD] p-4' },
              h('div', { className: 'mb-2.5 flex items-center justify-between gap-2' },
                h('h3', { className: 'text-[13px] font-bold text-[#0F172A]' }, '影响范围与操作说明（OA）'),
                h('button', {
                  type: 'button',
                  onClick: function () { copyText('impact', impactText); },
                  className: 'rounded-full px-3.5 py-1 text-[11.5px] font-semibold transition-all ' +
                    (copiedKey === 'impact'
                      ? 'bg-[#0F766E] text-white'
                      : 'bg-[#0F172A] text-white hover:bg-[#1E293B]')
                }, copiedKey === 'impact' ? '✓ 已复制' : '复制')
              ),
              h('textarea', {
                value: impactText,
                onChange: function (e) { setImpactText(e.target.value); },
                rows: 7,
                className: 'w-full flex-1 resize-none rounded-[12px] border border-[#DCE4F2] bg-white p-3 text-[12.5px] leading-relaxed text-[#0F172A] outline-none'
              })
            ),

            // 右：发版内容清单
            h('section', { className: 'flex flex-col rounded-[16px] border border-[#E2E8F4] bg-[#FAFBFD] p-4' },
              h('div', { className: 'mb-2.5 flex items-center justify-between gap-2' },
                h('div', { className: 'flex items-center gap-2' },
                  h('h3', { className: 'text-[13px] font-bold text-[#0F172A]' }, '发版内容清单'),
                  h('div', { className: 'inline-flex rounded-full border border-[#DCE4F2] bg-white p-0.5 text-[10.5px]' },
                    h('button', {
                      type: 'button',
                      onClick: function () { setIncludeDetail(true); },
                      className: 'rounded-full px-2 py-0.5 font-semibold transition-colors ' +
                        (includeDetail ? 'bg-[#EEF3FE] text-[#0022AB]' : 'text-[#64748B]')
                    }, '含说明'),
                    h('button', {
                      type: 'button',
                      onClick: function () { setIncludeDetail(false); },
                      className: 'rounded-full px-2 py-0.5 font-semibold transition-colors ' +
                        (!includeDetail ? 'bg-[#EEF3FE] text-[#0022AB]' : 'text-[#64748B]')
                    }, '仅标题')
                  )
                ),
                h('button', {
                  type: 'button',
                  onClick: function () { copyText('content', contentText); },
                  className: 'rounded-full px-3.5 py-1 text-[11.5px] font-semibold transition-all ' +
                    (copiedKey === 'content'
                      ? 'bg-[#0F766E] text-white'
                      : 'bg-[#0F172A] text-white hover:bg-[#1E293B]')
                }, copiedKey === 'content' ? '✓ 已复制' : '复制')
              ),
              h('textarea', {
                value: contentText,
                onChange: function (e) { setContentText(e.target.value); },
                rows: 7,
                className: 'w-full flex-1 resize-none rounded-[12px] border border-[#DCE4F2] bg-white p-3 text-[12.5px] leading-relaxed text-[#0F172A] outline-none'
              })
            )
          ),

          // 发版三件套文件区
          h('section', { className: 'rounded-[16px] border border-[#E2E8F4] bg-[#FAFBFD] p-4' },
            h('div', { className: 'mb-3 flex items-center justify-between gap-2' },
              h('h3', { className: 'text-[13px] font-bold text-[#0F172A]' }, '发版三件套文件'),
              h('span', { className: 'text-[11px] text-[#94A3B8]' }, '文件内容将直接采用上方「发版内容清单」生成')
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
                  }, busy ? '生成中...' : '下载')
                );
              })
            )
          )
        ),

        // 底部栏
        h('div', { className: 'flex items-center justify-between border-t border-[#EEF2F8] bg-[#F8FAFD] px-6 py-3.5' },
          h('button', {
            type: 'button',
            onClick: onClose,
            className: 'rounded-full border border-[#DCE4F2] bg-white px-4 py-1.5 text-[12px] font-medium text-[#64748B] hover:text-[#0F172A]'
          }, '关闭'),
          h('button', {
            type: 'button',
            disabled: Boolean(downloadingKey),
            onClick: function () { handleDownload('zip'); },
            className: 'rounded-full bg-[#0022AB] hover:bg-[#00187A] px-5 py-1.5 text-[12px] font-semibold text-white shadow-[0_4px_12px_rgba(0,34,171,0.22)] disabled:opacity-50 transition-all'
          }, downloadingKey === 'zip' ? '正在打包三件套...' : '一键打包下载全部 (.zip)')
        )
      )
    );

    return (window.ReactDOM && window.ReactDOM.createPortal && document.body)
      ? window.ReactDOM.createPortal(modalEl, document.body)
      : modalEl;
  }

  window.VersionEditorModal = VersionEditorModal;
  window.ReleasePackModal = ReleasePackModal;
})();
