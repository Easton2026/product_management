(function () {
  var React = window.React;
  if (!React) return;
  var h = React.createElement;
  var useState = React.useState;
  var useMemo = React.useMemo;
  var useEffect = React.useEffect;
  var useRef = React.useRef;

  function tr(en, zh) {
    return (window.KorinI18n && window.KorinI18n.isZh()) ? zh : en;
  }
  function trStatus(s) {
    return (window.KorinLabels && window.KorinLabels.status) ? window.KorinLabels.status(s) : s;
  }
  function trSystem(s) {
    return (window.KorinLabels && window.KorinLabels.system) ? window.KorinLabels.system(s) : s;
  }

  var STATUS_OPTIONS = ['规划中', '设计中', '研发中', '测试中', '验收中', '已上线', '已取消'];
  var PRIORITY_OPTIONS = ['P0', 'P1', 'P2', 'P3'];
  var BUSINESS_SIDE_OPTIONS = ['天眼', '控制塔', 'JusGo', 'Juslink 自营', '4PL', '大数据'];

  function splitBusinessSides(raw) {
    if (!raw) return [];
    var seen = {};
    var out = [];
    String(raw).split(/[,，、;；/]+/).forEach(function (part) {
      var s = part.trim();
      if (!s) return;
      var mapped = '';
      if (s.indexOf('天眼') === 0) mapped = '天眼';
      else if (s.indexOf('控制塔') === 0) mapped = '控制塔';
      else if (s.toLowerCase().indexOf('jusgo') === 0) mapped = 'JusGo';
      else if (s.indexOf('自营') >= 0 || s.toLowerCase().indexOf('juslink') === 0) mapped = 'Juslink 自营';
      else if (s.toUpperCase().indexOf('4PL') === 0) mapped = '4PL';
      else if (s.indexOf('大数据') >= 0) mapped = '大数据';
      if (mapped && !seen[mapped]) {
        seen[mapped] = true;
        out.push(mapped);
      }
    });
    return out;
  }
  function getSystemChoices() {
    if (window.KorinSystems) return window.KorinSystems.getSystems();
    return [
      { id: '智链平台', label: 'IChain', fullName: '智链平台', bg: '#EEF3FE', color: '#0022AB', border: '#D4E1FC' },
      { id: '业务中台', label: 'Biz', fullName: '业务中台', bg: '#F0FDFA', color: '#0F766E', border: '#CCFBF1' },
      { id: '技术中台', label: 'Tech', fullName: '技术中台', bg: '#F1F5F9', color: '#475569', border: '#E2E8F0' }
    ];
  }
  function getSystemOptions() {
    return [{ id: '', label: 'All', fullName: 'All Systems' }].concat(getSystemChoices());
  }

  function getDefaultSystemId() {
    var list = getSystemChoices();
    return list.length ? list[0].id : '';
  }

  function normalizeSystemId(sys) {
    var list = getSystemChoices();
    for (var i = 0; i < list.length; i += 1) {
      if (list[i].id === sys) return sys;
    }
    return list.length ? list[0].id : '';
  }

  function getSystemMeta(sys) {
    if (window.KorinSystems) return window.KorinSystems.getSystemMeta(sys);
    var found = getSystemChoices().find(function (s) { return s.id === sys; });
    return found || { id: sys || '业务中台', label: sys || 'Biz', fullName: sys || '业务中台', bg: '#F1F5F9', color: '#475569', border: '#E2E8F0' };
  }

  function formatCnDate(isoDate) {
    var m = String(isoDate || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return { dateText: '', weekdayText: '' };
    var y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]);
    var dt = new Date(Date.UTC(y, mo - 1, d, 12, 0, 0));
    var days = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
    return { dateText: y + '年' + mo + '月' + d + '日', weekdayText: days[dt.getUTCDay()] || '' };
  }

  function formatMonthDay(isoDate) {
    var m = String(isoDate || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
    return m ? (m[2] + '-' + m[3]) : String(isoDate || '');
  }

  // Product list default order: versioned demands first (newest version record
  // first), then fall back to updated time / id timestamp / title. Unversioned
  // demands remain after all versioned demands.
  function compareDemandRows(a, b) {
    var aHasVer = a && a.version ? 0 : 1;
    var bHasVer = b && b.version ? 0 : 1;
    if (aHasVer !== bHasVer) return aHasVer - bHasVer;
    if (aHasVer === 0) {
      var aVersionTs = Date.parse(String(a.versionCreatedAt || ''));
      var bVersionTs = Date.parse(String(b.versionCreatedAt || ''));
      if (!Number.isFinite(aVersionTs)) aVersionTs = 0;
      if (!Number.isFinite(bVersionTs)) bVersionTs = 0;
      if (aVersionTs !== bVersionTs) return bVersionTs - aVersionTs;
      var aVersionIdTs = Number(a.versionIdTs) || 0;
      var bVersionIdTs = Number(b.versionIdTs) || 0;
      if (aVersionIdTs !== bVersionIdTs) return bVersionIdTs - aVersionIdTs;
    }
    var aUpdatedAt = a && a.updatedAt ? String(a.updatedAt) : '';
    var bUpdatedAt = b && b.updatedAt ? String(b.updatedAt) : '';
    if (aUpdatedAt !== bUpdatedAt) {
      if (!aUpdatedAt) return 1;
      if (!bUpdatedAt) return -1;
      return bUpdatedAt.localeCompare(aUpdatedAt);
    }
    var aIdTs = Number(a && a.idTs) || 0;
    var bIdTs = Number(b && b.idTs) || 0;
    if (aIdTs !== bIdTs) return bIdTs - aIdTs;
    return String(a && a.title || '').localeCompare(String(b && b.title || ''));
  }

  function downloadBase64File(file) {
    var binary = atob(file.base64 || '');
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

  function callReleaseApi(payload) {
    if (window.CoreStudioDesktopApi && window.CoreStudioDesktopApi.createReleaseDocuments) {
      return window.CoreStudioDesktopApi.createReleaseDocuments(payload);
    }
    var prefix = window.__KORIN_API_PREFIX__ || (location.pathname.indexOf('/korin-desk') === 0 ? '/korin-desk/api' : '/api');
    return fetch(prefix + '/release-documents', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload || {})
    }).then(function (r) {
      return r.json().then(function (d) {
        if (!r.ok) throw new Error(d.error || ('请求失败: ' + r.status));
        return d;
      });
    });
  }

  function extractPureVersion(raw) {
    var text = String(raw || '').trim();
    if (!text) return '';
    var m = text.match(/V\d+(?:\.\d+){1,3}/i);
    if (m) return m[0].toUpperCase();
    return text.replace(/^(业务中台|智链平台|技术中台)\s*/, '').replace(/\s*版本$/, '').trim();
  }

  function extractPriorityCode(raw) {
    var m = String(raw || '').toUpperCase().match(/P[0-3]/);
    return m ? m[0] : 'P1';
  }

  function normalizeRowStatus(item) {
    var fields = item && item.demand_fields || {};
    var raw = String(fields.status || item.status || '规划中').trim();
    if (raw.indexOf('取消') >= 0 || raw.indexOf('作废') >= 0) return '已取消';
    if (raw.indexOf('上线') >= 0 || raw.indexOf('生产') >= 0 || raw.indexOf('完成') >= 0) return '已上线';
    if (raw.indexOf('验收') >= 0) return '验收中';
    if (raw.indexOf('UAT') >= 0 || raw.indexOf('SIT') >= 0 || raw.indexOf('测试') >= 0) return '测试中';
    if (raw.indexOf('待研发') >= 0) return '设计中';
    if (raw.indexOf('研发') >= 0 || raw.indexOf('开发') >= 0 || raw.indexOf('处理') >= 0) return '研发中';
    if (raw.indexOf('设计') >= 0 || raw.indexOf('需求输出') >= 0 || raw === '需求中' || raw.indexOf('方案') >= 0 || raw.indexOf('评审') >= 0) return '设计中';
    return '规划中';
  }

  function getStatusStyle(status) {
    if (status === '已上线') return { bg: '#DCFCE7', color: '#147A56', border: '#BBF7D0' };
    if (status === '验收中') return { bg: '#E9EFFD', color: '#0022AB', border: '#C7D7FE' };
    if (status === '测试中') return { bg: '#FEF3C7', color: '#B45309', border: '#FDE68A' };
    if (status === '研发中') return { bg: '#E0F2FE', color: '#0369A1', border: '#BAE6FD' };
    if (status === '设计中') return { bg: '#FFF1F2', color: '#BE123C', border: '#FECDD3' };
    if (status === '已取消') return { bg: '#F1F5F9', color: '#94A3B8', border: '#E2E8F0' };
    return { bg: '#F1F5F9', color: '#475569', border: '#E2E8F0' };
  }

  function getPriorityStyle(code) {
    if (code === 'P0') return { bg: '#FEE2E2', color: '#B91C1C' };
    if (code === 'P1') return { bg: '#F7EFE6', color: '#9A632C' };
    if (code === 'P2') return { bg: '#E9EFFD', color: '#0022AB' };
    return { bg: '#F1F5F9', color: '#64748B' };
  }

  function extractDetailSummary(item) {
    var log = String(item && item.current_log || '').trim();
    if (!log || log === '暂无进展记录') return '';
    var firstLine = log.split(/\r?\n/)[0] || '';
    if (firstLine.indexOf('【卡点/备注】') === 0 || firstLine.indexOf('验收日：') === 0 || firstLine.indexOf('上线日：') === 0) return '';
    return firstLine;
  }

  function extractRemark(item) {
    var fields = item && item.demand_fields || {};
    var remark = String(fields.wecom_remark || fields.blocker || '').trim();
    return remark && remark !== '—' ? remark : '';
  }

  function splitModules(text) {
    return String(text || '')
      .split(/[,，、;；]/)
      .map(function (s) { return s.trim(); })
      .filter(Boolean);
  }

  function shortModuleLabel(mod) {
    return String(mod || '').replace(/^(业务中台|技术中台|智链平台|中台)\s*[-·]\s*/, '').trim() || mod;
  }

  // Inline table cells show only the first module and "+n" for the rest.
  function summarizeModules(modules) {
    var list = (Array.isArray(modules) ? modules : splitModules(modules)).filter(Boolean);
    return { first: list[0] || '', extra: Math.max(0, list.length - 1), title: list.join('、') };
  }

  // Multi-select module picker used inside the demand table. Changes apply
  // immediately through onChange so the row is saved like other inline cells.
  function ModuleMultiSelect(props) {
    var value = Array.isArray(props.value) ? props.value.slice() : [];
    var onChange = props.onChange || function () {};
    var options = (Array.isArray(props.options) ? props.options : []).map(function (opt) {
      if (opt && typeof opt === 'object') return { value: String(opt.value || ''), label: String(opt.label || opt.value || '') };
      return { value: String(opt || ''), label: String(opt || '') };
    }).filter(function (opt) { return Boolean(opt.value); });
    value.forEach(function (mod) {
      if (options.some(function (opt) { return opt.value === mod; })) return;
      options.push({ value: mod, label: mod });
    });

    var _open = useState(false);
    var open = _open[0], setOpen = _open[1];
    var _pos = useState({ top: 0, left: 0, width: 230, flipUp: false, bottom: 0 });
    var pos = _pos[0], setPos = _pos[1];
    var triggerRef = useRef(null);
    var menuRef = useRef(null);
    var summary = summarizeModules(value);

    function computePosition() {
      if (!triggerRef.current) return;
      var rect = triggerRef.current.getBoundingClientRect();
      var vw = window.innerWidth || 1280;
      var vh = window.innerHeight || 800;
      var width = Math.max(230, Math.min(Math.max(rect.width, 230), 360));
      var left = rect.left;
      if (left + width > vw - 12) left = Math.max(12, vw - width - 12);
      if (left < 12) left = 12;
      var spaceBelow = vh - rect.bottom - 12;
      var spaceAbove = rect.top - 12;
      var flipUp = spaceBelow < 240 && spaceAbove > spaceBelow;
      setPos({
        top: Math.round(rect.bottom + 6),
        bottom: Math.round(vh - rect.top + 6),
        left: Math.round(left),
        width: Math.round(width),
        flipUp: flipUp
      });
    }

    function toggleOpen(e) {
      e.stopPropagation();
      if (!open) computePosition();
      setOpen(!open);
    }

    useEffect(function () {
      if (!open) return;
      function onDocMouseDown(e) {
        if (triggerRef.current && triggerRef.current.contains(e.target)) return;
        if (menuRef.current && menuRef.current.contains(e.target)) return;
        setOpen(false);
      }
      function onKeyDown(e) { if (e.key === 'Escape') setOpen(false); }
      function onScrollOrResize(e) {
        if (menuRef.current && e && e.target && menuRef.current.contains(e.target)) return;
        setOpen(false);
      }
      document.addEventListener('mousedown', onDocMouseDown, true);
      document.addEventListener('keydown', onKeyDown);
      window.addEventListener('scroll', onScrollOrResize, true);
      window.addEventListener('resize', onScrollOrResize);
      return function () {
        document.removeEventListener('mousedown', onDocMouseDown, true);
        document.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('scroll', onScrollOrResize, true);
        window.removeEventListener('resize', onScrollOrResize);
      };
    }, [open]);

    var menuStyle = {
      position: 'fixed',
      left: pos.left + 'px',
      minWidth: pos.width + 'px',
      maxWidth: '360px',
      zIndex: 9999
    };
    if (pos.flipUp) menuStyle.bottom = pos.bottom + 'px';
    else menuStyle.top = pos.top + 'px';

    var menuEl = open
      ? h('div', {
          ref: menuRef,
          style: menuStyle,
          onClick: function (e) { e.stopPropagation(); },
          className: 'max-h-[280px] overflow-y-auto rounded-[12px] border border-[#DCE4F2] bg-white p-1.5 shadow-[0_14px_36px_rgba(15,23,42,0.14),0_2px_8px_rgba(0,34,171,0.06)]'
        },
          options.length > 0
            ? options.map(function (opt) {
                var checked = value.indexOf(opt.value) >= 0;
                return h('label', {
                  key: opt.value,
                  className: 'flex cursor-pointer items-start gap-2 rounded-[8px] px-2 py-1.5 text-[12px] font-medium text-[#334155] hover:bg-[#F4F7FC]'
                },
                  h('input', {
                    type: 'checkbox',
                    checked: checked,
                    onChange: function () {
                      var next = checked
                        ? value.filter(function (m) { return m !== opt.value; })
                        : value.concat([opt.value]);
                      onChange(next);
                    },
                    className: 'mt-0.5 accent-[#0022AB] cursor-pointer'
                  }),
                  h('span', { className: 'min-w-0 flex-1 break-words' }, shortModuleLabel(opt.label))
                );
              })
            : h('div', { className: 'px-2.5 py-2 text-[11.5px] text-[#94A3B8]' }, tr('No modules configured', '暂无可选模块'))
        )
      : null;

    return h(React.Fragment, null,
      h('button', {
        ref: triggerRef,
        type: 'button',
        title: summary.title || tr('Select modules', '选择模块'),
        'aria-haspopup': 'listbox',
        'aria-expanded': open,
        onClick: toggleOpen,
        className: 'inline-flex max-w-full items-center justify-between gap-1 rounded-[7px] border border-[#DCE5F5] bg-[#F4F7FC] px-2 py-0.5 text-left text-[10.5px] font-medium text-[#334155] outline-none cursor-pointer hover:border-[#0022AB]/35'
      },
        summary.first
          ? h('span', { className: 'max-w-[66px] truncate' }, shortModuleLabel(summary.first))
          : h('span', { className: 'text-[#94A3B8]' }, '—'),
        summary.extra > 0 && h('span', {
          title: tr(summary.extra + ' more module(s)', '其余 ' + summary.extra + ' 个模块：' + summary.title),
          className: 'shrink-0 rounded-[5px] bg-[#E2E8F0] px-1 py-0.5 text-[10px] font-semibold leading-none text-[#475569] tabular-nums'
        }, '+' + summary.extra),
        h('svg', {
          className: 'h-3 w-3 shrink-0 opacity-60 transition-transform ' + (open ? 'rotate-180' : ''),
          fill: 'none', stroke: 'currentColor', strokeWidth: '2.2', viewBox: '0 0 24 24'
        }, h('path', { strokeLinecap: 'round', strokeLinejoin: 'round', d: 'M19 9l-7 7-7-7' }))
      ),
      menuEl && (window.ReactDOM && window.ReactDOM.createPortal && document.body ? window.ReactDOM.createPortal(menuEl, document.body) : menuEl)
    );
  }

  function deriveQuarterFromDate(dateStr) {
    var m = String(dateStr || '').trim().match(/^(\d{4})-(\d{2})/);
    if (!m) return '';
    var q = Math.ceil(Number(m[2]) / 3);
    return m[1] + '-Q' + q;
  }

  function normalizeQuarterFormat(raw) {
    var s = String(raw || '').trim();
    if (!s) return '';
    var m = s.match(/^(\d{4})\s*[-_/]?\s*Q\s*([1-4])$/i);
    return m ? (m[1] + '-Q' + m[2]) : s;
  }

  function buildMilestoneMetaMap(milestones, milestonesBySystem) {
    var map = {};
    (Array.isArray(milestones) ? milestones : []).forEach(function (m) {
      if (m && m.name) map[String(m.name).trim()] = m;
    });
    if (milestonesBySystem && typeof milestonesBySystem === 'object') {
      Object.keys(milestonesBySystem).forEach(function (sys) {
        var list = Array.isArray(milestonesBySystem[sys]) ? milestonesBySystem[sys] : [];
        list.forEach(function (m) {
          if (m && m.name) map[String(m.name).trim()] = m;
        });
      });
    }
    return map;
  }

  // The group header must use the milestone dictionary's quarter/target date,
  // not the quarter copied onto one of its demand rows.
  function resolveMilestoneGroupMeta(meta, rows) {
    var fallbackQuarter = (Array.isArray(rows) ? rows : []).reduce(function (found, r) {
      return found || (r && r.quarter) || '';
    }, '');
    return {
      targetDate: String(meta && (meta.targetDate || meta.end_date) || '').trim(),
      quarter: normalizeQuarterFormat(meta && meta.quarter) || fallbackQuarter
    };
  }

  function DemandTableView(props) {
    var items = props.items || [];
    var versionRecords = props.versionRecords || [];
    var specials = props.specials || [];
    var milestones = props.milestones || [];
    var milestonesBySystem = props.milestonesBySystem || null;
    var modulesBySystem = props.modulesBySystem || null;
    var onOpenWecomImport = props.onOpenWecomImport || function () {};
    var onOpenMetaDict = props.onOpenMetaDict || function () {};
    var onBatchAiMatch = props.onBatchAiMatch || null;
    var onCreateDemand = props.onCreateDemand || function () {};
    var onOpenDetail = props.onOpenDetail || function () {};
    var onUpdateItem = props.onUpdateItem || function () {};
    var onSwitchLegacyKanban = props.onSwitchLegacyKanban || function () {};
    var onOpenReleases = props.onOpenReleases || function () {};
    var activeSystem = props.activeSystem || '';
    var onChangeSystem = props.onChangeSystem || function () {};

    var _subView = useState('in_progress'); // 'all' | 'in_progress' | 'pool' | 'by_milestone'
    var subView = _subView[0], setSubView = _subView[1];

    var displayType = props.displayType || 'table';

    var _query = useState('');
    var query = _query[0], setQuery = _query[1];

    var _filterVersion = useState('');
    var filterVersion = _filterVersion[0], setFilterVersion = _filterVersion[1];

    var _filterMilestone = useState('');
    var filterMilestone = _filterMilestone[0], setFilterMilestone = _filterMilestone[1];

    var _filterQuarter = useState('');
    var filterQuarter = _filterQuarter[0], setFilterQuarter = _filterQuarter[1];

    var _filterStatus = useState('');
    var filterStatus = _filterStatus[0], setFilterStatus = _filterStatus[1];

    var _filterBusinessSide = useState('');
    var filterBusinessSide = _filterBusinessSide[0], setFilterBusinessSide = _filterBusinessSide[1];

    var _onlyBlockers = useState(false);
    var onlyBlockers = _onlyBlockers[0], setOnlyBlockers = _onlyBlockers[1];

    var _filterOpen = useState(false);
    var filterOpen = _filterOpen[0], setFilterOpen = _filterOpen[1];

    var _selectedIds = useState([]);
    var selectedIds = _selectedIds[0], setSelectedIds = _selectedIds[1];

    var _releaseSystem = useState(function () { return getDefaultSystemId(); });
    var releaseSystem = _releaseSystem[0], setReleaseSystem = _releaseSystem[1];

    var _releaseVerInput = useState('');
    var releaseVerInput = _releaseVerInput[0], setReleaseVerInput = _releaseVerInput[1];

    var _releaseDateInput = useState(new Date().toISOString().slice(0, 10));
    var releaseDateInput = _releaseDateInput[0], setReleaseDateInput = _releaseDateInput[1];

    // 归属系统只能取「元数据字典」里配置的系统；配置晚于组件加载或已变更时，回落到第一个已配置系统。
    useEffect(function () {
      var next = normalizeSystemId(releaseSystem);
      if (next !== releaseSystem) setReleaseSystem(next);
    });

    var _exporting = useState(false);
    var exporting = _exporting[0], setExporting = _exporting[1];

    var _toast = useState('');
    var toast = _toast[0], setToast = _toast[1];

    var _exportingWecom = useState(false);
    var exportingWecom = _exportingWecom[0], setExportingWecom = _exportingWecom[1];

    var _moreMenuOpen = useState(false);
    var moreMenuOpen = _moreMenuOpen[0], setMoreMenuOpen = _moreMenuOpen[1];
    var moreMenuRef = useRef(null);
    var moreMenuTimerRef = useRef(null);

    function openMoreMenuHover() {
      if (moreMenuTimerRef.current) {
        clearTimeout(moreMenuTimerRef.current);
        moreMenuTimerRef.current = null;
      }
      setMoreMenuOpen(true);
    }

    function closeMoreMenuHover() {
      if (moreMenuTimerRef.current) clearTimeout(moreMenuTimerRef.current);
      moreMenuTimerRef.current = setTimeout(function () {
        setMoreMenuOpen(false);
      }, 140);
    }

    useEffect(function () {
      return function () {
        if (moreMenuTimerRef.current) clearTimeout(moreMenuTimerRef.current);
      };
    }, []);

    var _hoveredBlocker = useState(null);
    var hoveredBlocker = _hoveredBlocker[0], setHoveredBlocker = _hoveredBlocker[1];

    // Normalize demand rows from Korin Desk items (scoped by activeSystem)
    var demandRows = useMemo(function () {
      var DEMAND_CATS = ['业务中台', '智链平台', '技术中台'];
      var verByDemandId = {};
      var verByNo = {};
      (versionRecords || []).forEach(function (v) {
        if (!v) return;
        var vf = v.fields || {};
        var vNo = extractPureVersion(v.version_no || vf.version_no || '');
        if (vNo) verByNo[vNo.toUpperCase()] = v;
        (Array.isArray(v.linked_demand_ids) ? v.linked_demand_ids : []).forEach(function (did) {
          verByDemandId[String(did)] = v;
        });
      });

      return (items || [])
        .filter(function (it) {
          if (!it) return false;
          var tag = String(it.tags || '').trim();
          if (window.KorinSystems ? !window.KorinSystems.isDemandSystem(tag) : (DEMAND_CATS.indexOf(tag) < 0)) return false;
          if (activeSystem && tag !== activeSystem) return false;
          return true;
        })
        .map(function (it) {
          var f = it.demand_fields || {};
          var linkedVer = verByDemandId[String(it.id)] || null;
          var version = extractPureVersion(
            (linkedVer && (linkedVer.version_no || (linkedVer.fields && linkedVer.fields.version_no))) ||
            f.iteration_version || f.version_no || f.version || ''
          );
          if (!linkedVer && version) linkedVer = verByNo[version.toUpperCase()] || null;
          var vf = (linkedVer && linkedVer.fields) || {};
          var status = normalizeRowStatus(it);
          var priority = extractPriorityCode(f.priority);
          var moduleText = String(f.system_module || f.module || '').trim();
          var modules = splitModules(moduleText);
          var milestone = String(it.special || '').trim();
          var dispatchDate = String(f.dispatch_date || '').slice(0, 10);
          var devDate = String(f.dev_date || '').slice(0, 10);
          var sitDate = String(f.sit_date || '').slice(0, 10);
          var ownAcc = String(f.acceptance_date || '').slice(0, 10);
          var ownRel = String(f.planned_launch_date || f.expected_launch_date || '').slice(0, 10);
          var acceptanceDate = ownAcc || (linkedVer
            ? String(vf.acceptance_date || vf.dev_test_time || vf.acceptance_time || '').slice(0, 10)
            : '');
          var releaseDate = ownRel || (linkedVer
            ? String(vf.planned_launch_time || linkedVer.planned_launch_time || vf.actual_launch_time || linkedVer.actual_launch_time || '').slice(0, 10)
            : '');
          var derivedFromAcc = acceptanceDate ? deriveQuarterFromDate(acceptanceDate) : '';
          var quarter = derivedFromAcc || normalizeQuarterFormat(f.wecom_quarter) || deriveQuarterFromDate(releaseDate);
          var remark = extractRemark(it);
          var detail = extractDetailSummary(it);
          var rawStatus = String(f.wecom_raw_status || '').trim();
          var businessSides = splitBusinessSides(f.business_side || '');
          return {
            id: String(it.id),
            item: it,
            meta: window.KorinDemandMeta.read(it),
            title: String(it.title || '未命名需求').trim(),
            detail: detail,
            status: status,
            rawStatus: rawStatus,
            priority: priority,
            version: version,
            versionCreatedAt: String(
              (linkedVer && (linkedVer.created_at || linkedVer.createdAt || (linkedVer.fields && (linkedVer.fields.created_at || linkedVer.fields.createdAt)))) || ''
            ).trim(),
            versionIdTs: (function () {
              var m = String(linkedVer && linkedVer.id || '').match(/(\d{10,13})/);
              return m ? Number(m[1]) : 0;
            })(),
            system: String(it.tags || '业务中台'),
            systemShort: getSystemMeta(String(it.tags || '业务中台')).label,
            modules: modules,
            moduleText: moduleText,
            businessSides: businessSides,
            businessSideText: businessSides.join('、'),
            milestone: milestone,
            quarter: quarter,
            dispatchDate: dispatchDate,
            devDate: devDate,
            sitDate: sitDate,
            acceptanceDate: acceptanceDate,
            releaseDate: releaseDate,
            remark: remark,
            hasBlocker: Boolean(remark),
            parentId: String(f.parent_id || '').trim(),
            subOrder: Number(f.sub_order || 0),
            updatedAt: String(it.updated_at || it.created_at || f.updated_at || f.created_at || '').trim(),
            idTs: (function () {
              var m = String(it.id || '').match(/(\d{10,13})/);
              return m ? Number(m[1]) : 0;
            })()
          };
        });
    }, [items, versionRecords, activeSystem]);

    var _expandedParents = useState({});
    var expandedParents = _expandedParents[0], setExpandedParents = _expandedParents[1];
    function toggleExpandParent(parentId) {
      setExpandedParents(function (prev) {
        var next = Object.assign({}, prev);
        next[parentId] = !prev[parentId];
        return next;
      });
    }

    var hierarchyMeta = useMemo(function () {
      var byId = {};
      var childrenMap = {};
      demandRows.forEach(function (r) {
        byId[r.id] = r;
      });
      demandRows.forEach(function (r) {
        if (r.parentId && byId[r.parentId] && r.parentId !== r.id) {
          if (!childrenMap[r.parentId]) childrenMap[r.parentId] = [];
          childrenMap[r.parentId].push(r);
        }
      });
      Object.keys(childrenMap).forEach(function (pid) {
        childrenMap[pid].sort(function (a, b) {
          if (a.subOrder !== b.subOrder) return a.subOrder - b.subOrder;
          return String(a.id).localeCompare(String(b.id));
        });
      });
      return { byId: byId, childrenMap: childrenMap };
    }, [demandRows]);

    // Filter options
    var versionOptions = useMemo(function () {
      return Array.from(new Set(demandRows.map(function (r) { return r.version; }).filter(Boolean))).sort();
    }, [demandRows]);

    // Inline version selector: offer version dictionary entries plus any version
    // strings already used by demands, with an explicit empty option to detach.
    var versionSelectOptions = useMemo(function () {
      var byValue = {};
      (versionRecords || []).forEach(function (v) {
        if (!v) return;
        var vf = v.fields || {};
        var pure = extractPureVersion(v.version_no || vf.version_no || '');
        if (pure) byValue[pure.toUpperCase()] = pure;
      });
      demandRows.forEach(function (r) {
        if (r.version) byValue[r.version.toUpperCase()] = r.version;
      });
      var list = Object.values(byValue).sort(function (a, b) {
        return b.localeCompare(a, undefined, { numeric: true });
      });
      return [{ value: '', label: '—' }].concat(list.map(function (v) {
        return { value: v, label: v };
      }));
    }, [versionRecords, demandRows]);

    var milestoneOptions = useMemo(function () {
      var list = Array.from(new Set(demandRows.map(function (r) { return r.milestone; }).filter(Boolean)));
      return list.sort();
    }, [demandRows]);

    var quarterOptions = useMemo(function () {
      return Array.from(new Set(demandRows.map(function (r) { return r.quarter; }).filter(Boolean))).sort();
    }, [demandRows]);

    var specialMetaMap = useMemo(function () {
      var m = {};
      (specials || []).forEach(function (sp) {
        if (sp && sp.name) m[sp.name] = sp;
      });
      return m;
    }, [specials]);

    var milestoneMetaMap = useMemo(function () {
      return buildMilestoneMetaMap(milestones, milestonesBySystem);
    }, [milestones, milestonesBySystem]);

    // Apply filters
    var filteredRows = useMemo(function () {
      var kw = String(query || '').trim().toLowerCase();
      return demandRows.filter(function (r) {
        if (subView === 'in_progress' && !(r.status === '设计中' || r.status === '研发中' || r.status === '测试中' || r.status === '验收中')) return false;
        if (subView === 'pool' && r.version) return false;
        if (filterVersion === '__none__' && r.version) return false;
        if (filterVersion && filterVersion !== '__none__' && r.version !== filterVersion) return false;
        if (filterMilestone && r.milestone !== filterMilestone) return false;
        if (filterQuarter && r.quarter !== filterQuarter) return false;
        if (filterStatus && r.status !== filterStatus) return false;
        if (filterBusinessSide && r.businessSides.indexOf(filterBusinessSide) < 0) return false;
        if (onlyBlockers && !r.hasBlocker) return false;
        if (kw) {
          var hay = [r.title, r.meta.requester, r.meta.created, r.detail, r.version, r.system, r.systemShort, r.moduleText, r.businessSideText, r.milestone, r.quarter, r.remark, r.status, r.rawStatus].join(' ').toLowerCase();
          if (hay.indexOf(kw) < 0) return false;
        }
        return true;
      }).sort(compareDemandRows);
    }, [demandRows, subView, filterVersion, filterMilestone, filterQuarter, filterStatus, filterBusinessSide, onlyBlockers, query]);

    // KPI counts
    var stats = useMemo(function () {
      var total = demandRows.length;
      var activeCount = demandRows.filter(function (r) { return r.status === '研发中' || r.status === '测试中' || r.status === '验收中'; }).length;
      var designCount = demandRows.filter(function (r) { return r.status === '设计中'; }).length;
      var releasedCount = demandRows.filter(function (r) { return r.status === '已上线'; }).length;
      var blockerCount = demandRows.filter(function (r) { return r.hasBlocker; }).length;
      var poolCount = demandRows.filter(function (r) { return !r.version; }).length;
      return { total: total, activeCount: activeCount, designCount: designCount, releasedCount: releasedCount, blockerCount: blockerCount, poolCount: poolCount };
    }, [demandRows]);

    function showToast(msg) {
      setToast(msg);
      setTimeout(function () {
        setToast(function (cur) { return cur === msg ? '' : cur; });
      }, 4500);
    }

    function toggleSelect(id) {
      setSelectedIds(function (prev) {
        var next = prev.indexOf(id) >= 0 ? prev.filter(function (x) { return x !== id; }) : prev.concat([id]);
        if (next.length > 0 && !releaseVerInput) {
          var firstRow = demandRows.find(function (r) { return next.indexOf(r.id) >= 0 && r.version; });
          if (firstRow) {
            setReleaseVerInput(firstRow.version);
            setReleaseSystem(normalizeSystemId(firstRow.system));
            if (firstRow.releaseDate) setReleaseDateInput(firstRow.releaseDate);
          }
        }
        return next;
      });
    }

    function toggleSelectAll(rowsToToggle) {
      var ids = rowsToToggle.map(function (r) { return r.id; });
      var allSelected = ids.length > 0 && ids.every(function (id) { return selectedIds.indexOf(id) >= 0; });
      if (allSelected) {
        setSelectedIds(function (prev) { return prev.filter(function (id) { return ids.indexOf(id) < 0; }); });
      } else {
        setSelectedIds(function (prev) { return Array.from(new Set(prev.concat(ids))); });
      }
    }

    function exportReleaseForRows(rowsList, overrideVersion, overrideSystem, overrideDate) {
      if (!rowsList || !rowsList.length) {
        showToast('Select at least 1 spec first');
        return;
      }
      var sys = overrideSystem || normalizeSystemId(releaseSystem) || rowsList[0].system || getDefaultSystemId();
      var ver = overrideVersion || releaseVerInput || (rowsList.find(function (r) { return r.version; }) || {}).version || 'V1.0.0';
      var dates = rowsList.map(function (r) { return r.releaseDate; }).filter(Boolean).sort();
      var dateIso = overrideDate || (dates.length ? dates[dates.length - 1] : releaseDateInput) || new Date().toISOString().slice(0, 10);
      var cn = formatCnDate(dateIso);
      var updateItems = rowsList.map(function (r) { return r.detail ? (r.title + '：' + r.detail) : r.title; });

      setExporting(true);
      callReleaseApi({
        releaseSystemName: sys,
        releaseVersionNo: ver,
        releaseDateText: cn.dateText,
        releaseWeekdayText: cn.weekdayText,
        updateItems: updateItems
      })
        .then(function (res) {
          if (res && res.zipFile) {
            downloadBase64File(res.zipFile);
            showToast('Generated & downloaded: ' + res.zipFile.name);
          }
        })
        .catch(function (err) {
          showToast('Export failed: ' + (err && err.message ? err.message : String(err)));
        })
        .finally(function () {
          setExporting(false);
        });
    }

    function copyAnnouncementForRows(rowsList) {
      if (!rowsList || !rowsList.length) return;
      var sys = normalizeSystemId(releaseSystem) || rowsList[0].system || getDefaultSystemId();
      var ver = releaseVerInput || (rowsList.find(function (r) { return r.version; }) || {}).version || 'V1.0.0';
      var cn = formatCnDate(releaseDateInput);
      var listText = rowsList.map(function (r, idx) {
        return (idx + 1) + '、' + (r.detail ? (r.title + '：' + r.detail) : r.title);
      }).join('\n');
      var text = '【发版公告】' + sys + ' ' + ver + '\n日期：' + cn.dateText + '（' + cn.weekdayText + '） 20:00 - 21:00\n\n更新内容：\n' + listText;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () { showToast('Copied WeCom release announcement'); });
      } else {
        window.prompt('Copy release announcement', text);
      }
    }

    function handleExportWecomSheet() {
      if (exportingWecom) return;
      var api = window.CoreStudioDesktopApi;
      if (!api || !api.exportWecomSheet) {
        showToast('Please restart DSH (Cmd + Q) to enable WeCom Sheet export');
        return;
      }
      var targetItems = allDemandRows.map(function (r) { return r.item; }).filter(Boolean);
      if (!targetItems.length) {
        showToast('No specs to export');
        return;
      }
      setExportingWecom(true);
      api.exportWecomSheet({
        demands: targetItems,
        systemLabel: '全部'
      }).then(function (res) {
        if (!res || !res.base64) throw new Error('Empty export payload');
        var binStr = atob(res.base64);
        var bytes = new Uint8Array(binStr.length);
        for (var i = 0; i < binStr.length; i += 1) bytes[i] = binStr.charCodeAt(i);
        var blob = new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
        var url = URL.createObjectURL(blob);
        var a = document.createElement('a');
        a.href = url;
        a.download = res.fileName || '企微迭代计划.xlsx';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
        showToast('Exported all ' + targetItems.length + ' specs (WeCom Smart Sheet .xlsx)');
      }).catch(function (err) {
        showToast((err && err.message) || 'Export failed');
      }).finally(function () {
        setExportingWecom(false);
      });
    }

    function getRowModuleOptions(row) {
      var options = [];
      var seen = {};
      function add(value) {
        var mod = typeof value === 'string' ? value.trim() : String((value && (value.name || value.label || value.value)) || '').trim();
        if (!mod || seen[mod]) return;
        seen[mod] = true;
        options.push(mod);
      }
      var bySys = modulesBySystem && modulesBySystem[row.system];
      if (Array.isArray(bySys)) bySys.forEach(add);
      demandRows.forEach(function (other) {
        if (other.system === row.system) other.modules.forEach(add);
      });
      row.modules.forEach(add);
      return options;
    }

    function renderTableBlock(rows, emptyHint) {
      var allChecked = rows.length > 0 && rows.every(function (r) { return selectedIds.indexOf(r.id) >= 0; });

      if (!rows.length) {
        return h('div', { className: 'rounded-[14px] border border-dashed border-[#C7D3E8] bg-white/80 py-14 text-center' },
          h('div', { className: 'text-[13px] font-semibold text-[#334155]' }, emptyHint || 'No matching specs'),
          h('p', { className: 'mt-1 text-[11.5px] text-[#64748B]' }, 'Click "+ New Spec" to add one, or import from WeCom Sheet in Settings')
        );
      }

      return h('div', { className: 'overflow-x-auto rounded-[14px] border border-[#DFE6F3] bg-white shadow-[0_3px_14px_rgba(0,34,171,0.04)]' },
        h('table', { className: 'w-full min-w-[1280px] border-collapse text-left' },
          h('thead', null,
            h('tr', { className: 'border-b border-[#DFE6F3] bg-[#F6F8FC] text-[11px] font-semibold text-[#475569]' },
              h('th', { className: 'w-[34px] py-2.5 pl-3 pr-1 text-center' },
                h('input', {
                  type: 'checkbox',
                  checked: allChecked,
                  onChange: function () { toggleSelectAll(rows); },
                  className: 'accent-[#0022AB] cursor-pointer'
                })
              ),
              h('th', { className: 'min-w-[230px] py-2.5 px-2.5' }, tr('Spec / Details', '需求 / 详情')),
              h('th', { className: 'w-[92px] py-2.5 px-2' }, tr('Status', '状态')),
              h('th', { className: 'w-[60px] py-2.5 px-2 text-center' }, tr('Priority', '优先级')),
              h('th', { className: 'w-[106px] py-2.5 px-2' }, tr('Version', '版本')),
              h('th', { className: 'w-[86px] py-2.5 px-2 whitespace-nowrap' }, tr('System', '系统')),
              h('th', { className: 'w-[132px] min-w-[132px] py-2.5 px-2' }, tr('Module', '模块')),
              h('th', { className: 'w-[104px] py-2.5 px-2 whitespace-nowrap' }, tr('Dev Date', '开发时间')),
              h('th', { className: 'w-[104px] py-2.5 px-2 whitespace-nowrap' }, tr('Test Date', '测试时间')),
              h('th', { className: 'w-[104px] py-2.5 px-2 whitespace-nowrap' }, tr('UAT Date', '验收时间')),
              h('th', { className: 'w-[104px] py-2.5 pl-2 pr-3 whitespace-nowrap' }, tr('Release Date', '上线时间')),
              h('th', { className: 'w-[108px] py-2.5 px-2 whitespace-nowrap' }, tr('Submitted', '提出时间'))
            )
          ),
          h('tbody', { className: 'divide-y divide-[#EEF2F8] text-[12px]' },
            (function () {
              var visibleIdSet = {};
              rows.forEach(function (r) { visibleIdSet[r.id] = true; });
              var flatRenderEntries = [];
              rows.forEach(function (r) {
                var isChildOfVisible = r.parentId && visibleIdSet[r.parentId];
                if (isChildOfVisible) return;
                var allChildren = hierarchyMeta.childrenMap[r.id] || [];
                var visibleChildren = allChildren.filter(function (c) { return visibleIdSet[c.id]; });
                flatRenderEntries.push({
                  row: r,
                  isSub: false,
                  orphanParent: (r.parentId && hierarchyMeta.byId[r.parentId]) ? hierarchyMeta.byId[r.parentId] : null,
                  children: allChildren,
                  visibleChildren: visibleChildren
                });
                if (allChildren.length > 0 && expandedParents[r.id]) {
                  var listToRender = visibleChildren.length > 0 ? visibleChildren : allChildren;
                  listToRender.forEach(function (child, cIdx) {
                    flatRenderEntries.push({
                      row: child,
                      isSub: true,
                      subIndex: cIdx + 1,
                      children: []
                    });
                  });
                }
              });

              return flatRenderEntries.map(function (entry) {
                var r = entry.row;
                var isSub = entry.isSub;
                var subChildren = entry.children || [];
                var hasChildren = !isSub && subChildren.length > 0;
                var isExpanded = Boolean(expandedParents[r.id]);
                var doneChildCount = hasChildren ? subChildren.filter(function (c) { return c.status === '已上线'; }).length : 0;
                var checked = selectedIds.indexOf(r.id) >= 0;
                var stStyle = getStatusStyle(r.status);
                var pStyle = getPriorityStyle(r.priority);

                return h('tr', {
                  key: (isSub ? 'sub-' : '') + r.id,
                  className: 'group transition-colors ' + (
                    checked
                      ? 'bg-[#F1F5FF]'
                      : isSub
                        ? 'bg-[#FAFBFD] hover:bg-[#F3F6FD]'
                        : 'hover:bg-[#F8FAFE]'
                  )
                },
                  // Checkbox
                  h('td', { className: 'py-2.5 pl-3 pr-1 text-center align-top' },
                    h('input', {
                      type: 'checkbox',
                      checked: checked,
                      onChange: function () { toggleSelect(r.id); },
                      className: 'mt-1 accent-[#0022AB] cursor-pointer'
                    })
                  ),

                  // Demand Title & Detail & Sub-spec controls & Blocker Pill
                  h('td', { className: 'py-2.5 px-2.5 align-top' },
                    h('div', { className: 'flex items-center gap-1.5 flex-wrap ' + (isSub ? 'pl-5' : '') },
                      isSub && h('span', {
                        className: 'inline-flex h-[17px] min-w-[17px] shrink-0 items-center justify-center rounded-full bg-[#E9EFFD] px-1 text-[10px] font-bold text-[#0022AB] tabular-nums'
                      }, entry.subIndex),
                      hasChildren && h('span', {
                        title: 'Parent spec with ' + subChildren.length + ' sub-spec(s)',
                        className: 'inline-flex h-[16px] w-[16px] shrink-0 items-center justify-center text-[#0022AB]'
                      },
                        h('svg', { className: 'h-[14px] w-[14px]', fill: 'none', stroke: 'currentColor', strokeWidth: '2', strokeLinecap: 'round', strokeLinejoin: 'round', viewBox: '0 0 24 24' },
                          h('polygon', { points: '12 2 2 7 12 12 22 7 12 2' }),
                          h('polyline', { points: '2 12 12 17 22 12' }),
                          h('polyline', { points: '2 17 12 22 22 17' })
                        )
                      ),
                      h('button', {
                        type: 'button',
                        onClick: function () { onOpenDetail(r.item); },
                        className: 'text-left transition-colors leading-snug ' + (isSub ? 'font-medium text-[#334155] hover:text-[#0022AB]' : 'font-semibold text-[#0F172A] hover:text-[#0022AB]')
                      }, r.title),
                      hasChildren && h('button', {
                        type: 'button',
                        onClick: function (e) { e.stopPropagation(); toggleExpandParent(r.id); },
                        title: (isExpanded ? 'Collapse' : 'Expand') + ' sub-specs (' + doneChildCount + '/' + subChildren.length + ' released)',
                        className: 'inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold leading-none tabular-nums transition-colors cursor-pointer ' + (
                          doneChildCount === subChildren.length
                            ? 'border-[#BBF7D0] bg-[#ECFDF5] text-[#047857] hover:bg-[#DCFCE7]'
                            : isExpanded
                              ? 'border-[#C7D7FE] bg-[#EEF3FE] text-[#0022AB]'
                              : 'border-[#DCE4F2] bg-[#F8FAFD] text-[#475569] hover:border-[#0022AB]/35 hover:text-[#0022AB]'
                        )
                      },
                        h('span', null, doneChildCount + '/' + subChildren.length),
                        h('span', { className: 'text-[9px] opacity-75' }, isExpanded ? '▾' : '▸')
                      ),
                      entry.orphanParent && h('span', {
                        title: 'Parent: ' + entry.orphanParent.title,
                        className: 'inline-flex max-w-[140px] truncate shrink-0 items-center rounded-full border border-[#E2E8F4] bg-[#F8FAFD] px-1.5 py-0.5 text-[10px] font-medium leading-none text-[#64748B]'
                      }, '↳ ' + entry.orphanParent.title),
                      r.businessSides.length > 0 && r.businessSides.map(function (side) {
                        return h('span', {
                          key: 'bs-' + side,
                          title: 'Stakeholder: ' + side,
                          className: 'inline-flex shrink-0 items-center rounded-full border border-[#D4E1FC] bg-[#EEF3FE] px-1.5 py-0.5 text-[10px] font-semibold leading-none text-[#0022AB]'
                        }, side);
                      }),
                      r.hasBlocker && (function () {
                        var blockerParts = String(r.remark || '').split(/\n+|[；;]+/).map(function (s) { return s.trim(); }).filter(Boolean);
                        var blockerCount = Math.max(1, blockerParts.length);
                        return h('span', {
                          onMouseEnter: function (e) {
                            var rect = e.currentTarget.getBoundingClientRect();
                            setHoveredBlocker({
                              text: r.remark,
                              count: blockerCount,
                              left: Math.min(Math.max(rect.left, 16), window.innerWidth - 336),
                              top: rect.top,
                              bottom: rect.bottom
                            });
                          },
                          onMouseLeave: function () { setHoveredBlocker(null); },
                          className: 'inline-flex shrink-0 items-center gap-1 rounded-full border border-[#FED7AA] bg-[#FFF7ED] px-1.5 py-0.5 text-[10.5px] font-semibold leading-none text-[#C2410C] hover:bg-[#FFEDD5] cursor-pointer transition-colors'
                        },
                          h('svg', { className: 'h-3 w-3 shrink-0 text-[#EA580C]', fill: 'none', stroke: 'currentColor', strokeWidth: '2.2', viewBox: '0 0 24 24' },
                            h('path', { strokeLinecap: 'round', strokeLinejoin: 'round', d: 'M12 9v4m0 4h.01M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z' })
                          ),
                          h('span', { className: 'tabular-nums' }, 'Blocker ' + blockerCount)
                        );
                      })()
                    )
                  ),

                // Inline Status Select
                h('td', { className: 'py-2.5 px-2 align-top' },
                  h(window.KorinSelect, {
                    value: r.status,
                    options: STATUS_OPTIONS.map(function (opt) {
                      var sMeta = getStatusStyle(opt);
                      return { value: opt, label: trStatus(opt), dot: sMeta.color };
                    }),
                    onChange: function (val) { onUpdateItem(r.id, { status: val }); },
                    menuMinWidth: 130,
                    className: 'h-[24px] rounded-full border px-2 text-[11px] font-semibold outline-none cursor-pointer',
                    style: { backgroundColor: stStyle.bg, color: stStyle.color, borderColor: stStyle.border }
                  })
                ),

                // Inline Priority Select
                h('td', { className: 'py-2.5 px-2 text-center align-top' },
                  h(window.KorinSelect, {
                    value: r.priority,
                    options: PRIORITY_OPTIONS.map(function (p) {
                      var pm = getPriorityStyle(p);
                      return { value: p, label: p, dot: pm.color };
                    }),
                    onChange: function (val) { onUpdateItem(r.id, { priority: val }); },
                    menuMinWidth: 88,
                    className: 'h-[22px] rounded-[6px] border-0 px-1.5 text-[11px] font-bold outline-none cursor-pointer',
                    style: { backgroundColor: pStyle.bg, color: pStyle.color }
                  })
                ),

                // Version
                h('td', { className: 'py-2.5 px-2 align-top' },
                  h(window.KorinSelect, {
                    value: r.version,
                    placeholder: '—',
                    options: versionSelectOptions,
                    onChange: function (val) { onUpdateItem(r.id, { version: val || '' }); },
                    menuMinWidth: 132,
                    title: r.version || tr('No version', '未关联版本'),
                    className: 'h-[23px] max-w-full rounded-full border-0 px-2 text-[11px] font-bold outline-none cursor-pointer tabular-nums',
                    style: r.version
                      ? { backgroundColor: '#E9EFFD', color: '#0022AB' }
                      : { backgroundColor: '#F1F5F9', color: '#94A3B8' }
                  })
                ),

                // Inline System Select（归属系统：IChain / Biz / Tech）
                h('td', { className: 'py-2.5 px-2 align-top whitespace-nowrap' },
                  (function () {
                    var sysMeta = getSystemMeta(r.system);
                    return h(window.KorinSelect, {
                      value: r.system,
                      title: sysMeta.fullName,
                      options: getSystemChoices().map(function (opt) {
                        return { value: opt.id, label: opt.label, dot: opt.color };
                      }),
                      onChange: function (val) { onUpdateItem(r.id, { system: val }); },
                      menuMinWidth: 112,
                      className: 'h-[23px] rounded-full border px-2 text-[11px] font-semibold outline-none cursor-pointer',
                      style: { backgroundColor: sysMeta.bg, color: sysMeta.color, borderColor: sysMeta.border }
                    });
                  })()
                ),

                // Product Modules
                h('td', { className: 'py-2.5 px-2 align-top' },
                  h(ModuleMultiSelect, {
                    value: r.modules,
                    options: getRowModuleOptions(r),
                    onChange: function (nextModules) { onUpdateItem(r.id, { modules: nextModules }); }
                  })
                ),

                // Dev Date
                h('td', { className: 'py-2.5 px-2 align-top whitespace-nowrap' },
                  h(window.KorinDateInput, {
                    value: r.devDate,
                    onChange: function (val) { onUpdateItem(r.id, { dev_date: val || '' }); },
                    placeholder: '—',
                    formatValue: formatMonthDay,
                    className: 'h-[24px] w-full rounded-[7px] border border-[#E2E8F0] bg-white px-2 text-[10.5px]',
                    valueClassName: 'font-medium text-[#334155] tabular-nums',
                    placeholderClassName: 'font-normal text-[#94A3B8]'
                  })
                ),

                // Test Date
                h('td', { className: 'py-2.5 px-2 align-top whitespace-nowrap' },
                  h(window.KorinDateInput, {
                    value: r.sitDate,
                    onChange: function (val) { onUpdateItem(r.id, { sit_date: val || '' }); },
                    placeholder: '—',
                    formatValue: formatMonthDay,
                    className: 'h-[24px] w-full rounded-[7px] border border-[#E2E8F0] bg-white px-2 text-[10.5px]',
                    valueClassName: 'font-medium text-[#334155] tabular-nums',
                    placeholderClassName: 'font-normal text-[#94A3B8]'
                  })
                ),

                // UAT Date
                h('td', { className: 'py-2.5 px-2 align-top whitespace-nowrap' },
                  h(window.KorinDateInput, {
                    value: r.acceptanceDate,
                    onChange: function (val) { onUpdateItem(r.id, { acceptance_date: val || '' }); },
                    placeholder: '—',
                    formatValue: formatMonthDay,
                    className: 'h-[24px] w-full rounded-[7px] border border-[#E2E8F0] bg-white px-2 text-[10.5px]',
                    valueClassName: 'font-medium text-[#334155] tabular-nums',
                    placeholderClassName: 'font-normal text-[#94A3B8]'
                  })
                ),

                // Release Date
                h('td', { className: 'py-2.5 pl-2 pr-3 align-top whitespace-nowrap' },
                  h(window.KorinDateInput, {
                    value: r.releaseDate,
                    onChange: function (val) { onUpdateItem(r.id, { planned_launch_date: val || '' }); },
                    placeholder: '—',
                    formatValue: formatMonthDay,
                    className: 'h-[24px] w-full rounded-[7px] border border-[#E2E8F0] bg-white px-2 text-[10.5px]',
                    valueClassName: 'font-medium text-[#0022AB] tabular-nums',
                    placeholderClassName: 'font-normal text-[#94A3B8]'
                  })
                ),

                // Submitted / Created Date (last column)
                h('td', { className: 'py-2.5 px-2 align-top whitespace-nowrap' },
                  r.meta && r.meta.created
                    ? h('span', {
                        title: r.meta.inferred ? tr('Derived from sub-spec ID', '根据子需求编号推算') : r.meta.created,
                        className: 'text-[11px] text-[#64748B] tabular-nums'
                      }, (r.meta.inferred ? '≈ ' : '') + formatMonthDay(r.meta.created))
                    : h('span', { className: 'text-[11px] text-[#94A3B8]' }, '—')
                )
                );
              });
            })()
          )
        )
      );
    }

    // Grouped by Version
    function renderVersionGroupedView() {
      var groups = {};
      filteredRows.forEach(function (r) {
        var key = r.version || 'Unscheduled (Backlog)';
        if (!groups[key]) groups[key] = [];
        groups[key].push(r);
      });
      var keys = Object.keys(groups).sort(function (a, b) {
        if (a.indexOf('Unscheduled') === 0) return 1;
        if (b.indexOf('Unscheduled') === 0) return -1;
        return b.localeCompare(a);
      });

      if (!keys.length) return renderTableBlock([], 'No version groups found');

      return h('div', { className: 'space-y-4' },
        keys.map(function (verKey) {
          var list = groups[verKey];
          var isNamedVersion = verKey.indexOf('Unscheduled') !== 0;
          var doneCount = list.filter(function (r) { return r.status === '已上线'; }).length;
          var pct = list.length ? Math.round((doneCount / list.length) * 100) : 0;
          var activeList = list.filter(function (r) { return r.status !== '已取消'; });
          var accDates = activeList.map(function (r) { return r.acceptanceDate; }).filter(Boolean).sort();
          var relDates = activeList.map(function (r) { return r.releaseDate; }).filter(Boolean).sort();
          var latestAcc = accDates.length ? accDates[accDates.length - 1] : '';
          var latestRel = relDates.length ? relDates[relDates.length - 1] : '';

          return h('section', { key: verKey, className: 'space-y-2' },
            h('div', { className: 'flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-[#D4DFEE] bg-[#E9EEF7] px-3.5 py-2' },
              h('div', { className: 'flex flex-wrap items-center gap-2.5' },
                h('span', { className: 'h-3.5 w-1 rounded-full ' + (isNamedVersion ? 'bg-[#0022AB]' : 'bg-[#64748B]') }),
                h('h3', { className: 'text-[13px] font-bold text-[#0F172A]' }, verKey),
                h('span', { className: 'rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-[#0022AB] tabular-nums' }, doneCount + ' / ' + list.length + ' Released (' + pct + '%)'),
                latestAcc && h('span', { className: 'text-[11px] text-[#475569]' }, 'UAT ' + latestAcc),
                latestRel && h('span', { className: 'text-[11px] font-semibold text-[#0022AB]' }, 'Release ' + latestRel)
              ),
              isNamedVersion && h('button', {
                type: 'button',
                disabled: exporting,
                onClick: function () {
                  var releasedOnly = list.filter(function (r) { return r.status === '已上线'; });
                  exportReleaseForRows(releasedOnly.length ? releasedOnly : list, verKey, list[0].system, latestRel);
                },
                className: 'rounded-full bg-[#0022AB] px-3 py-1 text-[11px] font-semibold text-white hover:bg-[#00187A] disabled:opacity-50 shadow-[0_2px_8px_rgba(0,34,171,0.2)]'
              }, 'Export ' + verKey + ' Release Pack')
            ),
            renderTableBlock(list)
          );
        })
      );
    }

    // Grouped by Milestone
    function renderMilestoneGroupedView() {
      var groups = {};
      filteredRows.forEach(function (r) {
        var key = r.milestone || 'No Milestone';
        if (!groups[key]) groups[key] = [];
        groups[key].push(r);
      });
      var keys = Object.keys(groups).sort(function (a, b) {
        if (a === 'No Milestone') return 1;
        if (b === 'No Milestone') return -1;
        return a.localeCompare(b);
      });

      if (!keys.length) return renderTableBlock([], 'No milestones found');

      return h('div', { className: 'space-y-4' },
        keys.map(function (msKey) {
          var list = groups[msKey];
          var doneCount = list.filter(function (r) { return r.status === '已上线'; }).length;
          var pct = list.length ? Math.round((doneCount / list.length) * 100) : 0;
          var meta = specialMetaMap[msKey];
          var milestoneMeta = milestoneMetaMap[msKey] || meta || null;
          var groupMeta = resolveMilestoneGroupMeta(milestoneMeta, list);
          var targetDate = groupMeta.targetDate;
          var quarter = groupMeta.quarter;

          return h('section', { key: msKey, className: 'space-y-2' },
            h('div', { className: 'flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-[#D4DFEE] bg-[#E9EEF7] px-3.5 py-2' },
              h('div', { className: 'flex flex-wrap items-center gap-2.5' },
                h('span', { className: 'h-3.5 w-1 rounded-full bg-[#0022AB]' }),
                h('h3', { className: 'text-[13px] font-bold text-[#0F172A]' }, msKey),
                quarter && h('span', { className: 'rounded-full bg-white px-2 py-0.5 text-[10.5px] font-semibold text-[#475569]' }, quarter),
                targetDate && h('span', { className: 'text-[11px] text-[#475569]' }, 'Target ' + targetDate)
              ),
              h('div', { className: 'flex items-center gap-2.5' },
                h('div', { className: 'h-1.5 w-24 overflow-hidden rounded-full bg-white' },
                  h('div', { className: 'h-full rounded-full bg-[#0022AB] transition-all', style: { width: pct + '%' } })
                ),
                h('span', { className: 'text-[11px] font-semibold text-[#0022AB] tabular-nums' }, doneCount + '/' + list.length + ' (' + pct + '%)')
              )
            ),
            renderTableBlock(list)
          );
        })
      );
    }

    // Gantt Timeline View
    function renderGanttView() {
      var rows = filteredRows;
      if (!rows.length) return renderTableBlock([], 'No specs to display on timeline');

      var parseIsoMs = function (str) {
        var m = String(str || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
        if (!m) return null;
        return Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
      };

      var allMs = [];
      rows.forEach(function (r) {
        var a = parseIsoMs(r.acceptanceDate);
        var b = parseIsoMs(r.releaseDate);
        if (a) allMs.push(a);
        if (b) allMs.push(b);
      });

      var todayIso = new Date().toISOString().slice(0, 10);
      var todayMs = parseIsoMs(todayIso) || Date.now();
      var minMs = allMs.length ? Math.min.apply(null, allMs) : todayMs;
      var maxMs = allMs.length ? Math.max.apply(null, allMs) : todayMs + 60 * 86400000;

      // Expand to clean month boundaries
      var startDate = new Date(minMs);
      var rangeStart = Date.UTC(startDate.getUTCFullYear(), startDate.getUTCMonth(), 1);
      var endDate = new Date(maxMs);
      var rangeEnd = Date.UTC(endDate.getUTCFullYear(), endDate.getUTCMonth() + 1, 1);
      if (rangeEnd <= rangeStart) rangeEnd = rangeStart + 31 * 86400000;
      var totalSpan = rangeEnd - rangeStart;

      // Build month ticks
      var months = [];
      var curY = new Date(rangeStart).getUTCFullYear();
      var curM = new Date(rangeStart).getUTCMonth();
      while (Date.UTC(curY, curM, 1) < rangeEnd) {
        var mStart = Date.UTC(curY, curM, 1);
        var mNext = Date.UTC(curY, curM + 1, 1);
        months.push({
          key: curY + '-' + (curM + 1),
          label: curY + '年' + (curM + 1) + '月',
          leftPct: ((mStart - rangeStart) / totalSpan) * 100,
          widthPct: ((mNext - mStart) / totalSpan) * 100
        });
        curM += 1;
        if (curM > 11) { curM = 0; curY += 1; }
      }

      var todayPct = ((todayMs - rangeStart) / totalSpan) * 100;
      var showTodayLine = todayPct >= 0 && todayPct <= 100;

      return h('div', { className: 'overflow-x-auto rounded-[16px] border border-[#DFE6F3] bg-white shadow-[0_4px_18px_rgba(0,34,171,0.04)]' },
        h('div', { className: 'min-w-[920px]' },
          // Gantt Header
          h('div', { className: 'grid grid-cols-[280px_minmax(0,1fr)] border-b border-[#DFE6F3] bg-[#F6F8FC] text-[11px] font-semibold text-[#64748B]' },
            h('div', { className: 'px-4 py-2.5 border-r border-[#E6ECF5]' }, '需求名称 / 版本'),
            h('div', { className: 'relative h-[34px]' },
              months.map(function (m) {
                return h('div', {
                  key: m.key,
                  className: 'absolute top-0 bottom-0 flex items-center px-2.5 border-r border-[#E6ECF5]/80 truncate',
                  style: { left: m.leftPct + '%', width: m.widthPct + '%' }
                }, m.label);
              })
            )
          ),

          // Gantt Rows
          h('div', { className: 'divide-y divide-[#EEF2F8]' },
            rows.map(function (r) {
              var aMs = parseIsoMs(r.acceptanceDate);
              var bMs = parseIsoMs(r.releaseDate);
              var st = getStatusStyle(r.status);
              var hasDates = Boolean(aMs || bMs);
              var barStart = aMs && bMs ? Math.min(aMs, bMs) : (aMs || bMs);
              var barEnd = aMs && bMs ? Math.max(aMs, bMs) : barStart;
              var leftPct = hasDates ? Math.max(0, Math.min(96, ((barStart - rangeStart) / totalSpan) * 100)) : 0;
              var rawWidthPct = hasDates ? ((barEnd - barStart) / totalSpan) * 100 : 0;
              var widthPct = hasDates ? Math.max(2.2, Math.min(100 - leftPct, rawWidthPct)) : 0;
              var barColor = r.status === '已上线' ? '#147A56' : r.hasBlocker ? '#C2410C' : '#0022AB';

              return h('div', {
                key: r.id,
                className: 'grid grid-cols-[280px_minmax(0,1fr)] items-center hover:bg-[#F8FAFE] transition-colors'
              },
                h('div', { className: 'px-4 py-2.5 border-r border-[#EEF2F8] min-w-0' },
                  h('button', {
                    type: 'button',
                    onClick: function () { onOpenDetail(r.item); },
                    className: 'block w-full truncate text-left text-[12px] font-semibold text-[#0F172A] hover:text-[#0022AB]'
                  }, r.title),
                  h('div', { className: 'mt-1 flex items-center gap-1.5 text-[10.5px]' },
                    h('span', { className: 'rounded-full px-1.5 py-0.2 font-semibold', style: { backgroundColor: st.bg, color: st.color } }, r.status),
                    r.version && h('span', { className: 'font-semibold text-[#0022AB]' }, r.version),
                    r.quarter && h('span', { className: 'text-[#94A3B8]' }, r.quarter)
                  )
                ),
                h('div', { className: 'relative h-[48px]' },
                  // Month gridlines
                  months.map(function (m) {
                    return h('div', {
                      key: m.key,
                      className: 'absolute top-0 bottom-0 border-r border-[#F1F5F9]',
                      style: { left: m.leftPct + '%', width: m.widthPct + '%' }
                    });
                  }),
                  // Today marker
                  showTodayLine && h('div', {
                    className: 'absolute top-0 bottom-0 w-[1.5px] bg-[#0022AB]/35 pointer-events-none',
                    style: { left: todayPct + '%' }
                  }),
                  // Bar or Unscheduled label
                  hasDates
                    ? h('button', {
                        type: 'button',
                        onClick: function () { onOpenDetail(r.item); },
                        title: r.title + '\n验收日：' + (r.acceptanceDate || '待定') + '\n上线日：' + (r.releaseDate || '待定') + (r.remark ? '\n卡点：' + r.remark : ''),
                        className: 'absolute top-1/2 -translate-y-1/2 h-[22px] rounded-full px-2 flex items-center text-[10px] font-semibold text-white shadow-[0_2px_8px_rgba(0,34,171,0.18)] hover:brightness-110 transition-all overflow-hidden whitespace-nowrap',
                        style: {
                          left: leftPct + '%',
                          width: Math.max(widthPct, 6) + '%',
                          backgroundColor: barColor
                        }
                      }, r.releaseDate || r.acceptanceDate)
                    : h('div', { className: 'flex h-full items-center pl-4 text-[11px] text-[#94A3B8]' }, '未设置验收 / 上线日期')
                )
              );
            })
          )
        )
      );
    }

    var selectedRows = demandRows.filter(function (r) { return selectedIds.indexOf(r.id) >= 0; });
    var activeFilterCount = (filterVersion ? 1 : 0) + (filterMilestone ? 1 : 0) + (filterQuarter ? 1 : 0) + (filterStatus ? 1 : 0) + (filterBusinessSide ? 1 : 0) + (onlyBlockers ? 1 : 0);
    var clearAllFilters = function () {
      setFilterVersion('');
      setFilterMilestone('');
      setFilterQuarter('');
      setFilterStatus('');
      setFilterBusinessSide('');
      setOnlyBlockers(false);
    };

    return h('div', { className: 'mx-auto w-full max-w-[1440px] px-5 pb-4 space-y-5' },
      // 1. 冻结吸顶页头（左上角一体化胶囊：All/IChain/Biz/Tech 作用域切换 + Backlog/Releases 视图切换）
      h('header', {
        className: 'sticky top-0 z-30 -mx-5 flex flex-wrap items-center justify-between gap-4 border-b border-[#E2E8F4]/70 bg-[#F3F6FB]/92 px-5 py-3.5 backdrop-blur-md'
      },
        h('div', {
          className: 'inline-flex flex-wrap items-center gap-2 rounded-full border border-[#DCE4F2] bg-white p-1 shadow-[0_2px_10px_rgba(15,23,42,0.045)]'
        },
          h('div', {
            className: 'inline-flex items-center rounded-full bg-[#F1F5FB] p-0.5'
          },
            getSystemOptions().map(function (sys) {
              var active = activeSystem === sys.id;
              return h('button', {
                key: sys.id || 'all',
                type: 'button',
                title: sys.fullName,
                onClick: function () { onChangeSystem(sys.id); },
                className: 'rounded-full px-3 py-1.5 text-[12.5px] tracking-[-0.01em] transition-all ' +
                  (active
                    ? 'bg-white font-semibold text-[#0022AB] shadow-[0_1px_4px_rgba(15,23,42,0.08)]'
                    : 'font-medium text-[#64748B] hover:text-[#0F172A]')
              }, sys.label);
            })
          ),
          h('span', { className: 'h-4 w-px bg-[#E2E8F4]' }),
          h('div', { className: 'inline-flex items-center gap-0.5' },
            h('button', {
              type: 'button',
              className: 'rounded-full bg-[#0F172A] px-3.5 py-1.5 text-[12.5px] font-semibold tracking-[-0.01em] text-white shadow-[0_2px_8px_rgba(15,23,42,0.18)] transition-all'
            }, tr('Backlog', '需求列表')),
            h('button', {
              type: 'button',
              onClick: onOpenReleases,
              className: 'rounded-full px-3.5 py-1.5 text-[12.5px] font-semibold tracking-[-0.01em] text-[#64748B] hover:text-[#0F172A] transition-all'
            }, tr('Releases', '发版日历'))
          )
        ),
        h('div', { className: 'flex items-center gap-2 shrink-0' },
          h('button', {
            type: 'button',
            onClick: onCreateDemand,
            className: 'h-[34px] px-4 rounded-full bg-[#0022AB] hover:bg-[#00187A] text-white text-[12px] font-semibold shadow-[0_4px_12px_rgba(0,34,171,0.22)] transition-all cursor-pointer'
          }, tr('+ New Spec', '+ 新建需求'))
        )
      ),

      // 2. 4 张舒展呼吸感 KPI 卡（固定单行 4 列平铺）
      h('section', { className: 'grid grid-cols-2 gap-3.5 sm:grid-cols-4' },
        [
          { label: tr('Unscheduled', '未排期'), val: stats.poolCount, note: tr('No version assigned', '未关联版本'), accent: '#0F172A', active: !filterStatus && !onlyBlockers && subView === 'pool', onClick: function () { setFilterStatus(''); setOnlyBlockers(false); setSubView('pool'); } },
          { label: tr('In Design', '设计中'), val: stats.designCount, note: tr('Spec in design', '方案设计中'), accent: '#BE123C', active: filterStatus === '设计中' && !onlyBlockers, onClick: function () { setFilterStatus(filterStatus === '设计中' ? '' : '设计中'); setOnlyBlockers(false); setSubView('all'); } },
          { label: tr('In Dev / UAT', '研发与测试中'), val: stats.activeCount, note: tr('Track UAT dates', '关注验收节点'), accent: '#0022AB', active: filterStatus === '测试中', onClick: function () { setFilterStatus(filterStatus === '测试中' ? '' : '测试中'); setOnlyBlockers(false); } },
          { label: tr('Blockers', '存在卡点'), val: stats.blockerCount, note: tr('Has blocker note', '需重点协调'), accent: '#C2410C', active: onlyBlockers, onClick: function () { setOnlyBlockers(!onlyBlockers); setFilterStatus(''); } }
        ].map(function (kpi) {
          return h('button', {
            key: kpi.label,
            type: 'button',
            onClick: kpi.onClick,
            className: 'group rounded-[16px] border bg-white px-5 py-4 text-left transition-all cursor-pointer ' +
              (kpi.active
                ? 'border-[#0022AB]/35 shadow-[0_6px_20px_rgba(0,34,171,0.08)]'
                : 'border-[#E4EAF5] shadow-[0_2px_10px_rgba(15,23,42,0.025)] hover:border-[#CBD6EA] hover:-translate-y-0.5')
          },
            h('div', { className: 'text-[11.5px] font-medium text-[#64748B]' }, kpi.label),
            h('div', { className: 'mt-3 flex items-baseline justify-between gap-2' },
              h('span', { className: 'text-[27px] font-bold leading-none tracking-[-0.03em] tabular-nums', style: { color: kpi.accent } }, kpi.val),
              h('span', { className: 'text-[11px] text-[#94A3B8]' }, kpi.note)
            )
          );
        })
      ),

      // 3. 页面视角切换 + 搜索 + 筛选浮层
      h('section', { className: 'space-y-2.5 pt-1' },
        h('div', { className: 'flex flex-wrap items-center justify-between gap-3' },
          h('div', { className: 'inline-flex flex-wrap items-center gap-1 rounded-full bg-[#E9EEF7] p-1' },
            [
              { id: 'all', label: tr('All', '全部') },
              { id: 'in_progress', label: tr('In Progress', '进行中') },
              { id: 'pool', label: tr('Unscheduled', '未排期') },
              { id: 'by_milestone', label: tr('By Milestone', '按里程碑') }
            ].map(function (tab) {
              var active = subView === tab.id;
              return h('button', {
                key: tab.id,
                type: 'button',
                onClick: function () { setSubView(tab.id); },
                className: 'rounded-full px-3.5 py-1.5 text-[12px] font-semibold transition-all ' +
                  (active
                    ? 'bg-white text-[#0022AB] shadow-[0_2px_6px_rgba(0,34,171,0.08)]'
                    : 'text-[#64748B] hover:text-[#0F172A]')
              }, tab.label);
            })
          ),

          h('div', { className: 'relative flex items-center gap-2.5' },
            h('input', {
              type: 'text',
              value: query,
              onChange: function (e) { setQuery(e.target.value); },
              placeholder: tr('Search specs, people, dates…', '搜索需求、提出人、创建日期…'),
              className: 'h-[34px] w-[220px] rounded-full border border-[#DFE6F3] bg-white px-4 text-[12px] text-[#0F172A] placeholder:text-[#94A3B8] shadow-[0_1px_4px_rgba(15,23,42,0.02)] outline-none'
            }),
            h('div', { className: 'relative' },
              h('button', {
                type: 'button',
                onClick: function () { setFilterOpen(!filterOpen); },
                className: 'inline-flex h-[34px] items-center gap-1.5 rounded-full border px-3.5 text-[12px] font-semibold transition-all ' +
                  (activeFilterCount > 0 || filterOpen
                    ? 'border-[#0022AB]/40 bg-[#EEF3FE] text-[#0022AB]'
                    : 'border-[#DFE6F3] bg-white text-[#475569] hover:border-[#CBD6EA] hover:text-[#0F172A]')
              },
                h('svg', { className: 'h-3.5 w-3.5', fill: 'none', stroke: 'currentColor', strokeWidth: '2', viewBox: '0 0 24 24' },
                  h('path', { strokeLinecap: 'round', strokeLinejoin: 'round', d: 'M3 5h18M6 12h12M10 19h4' })
                ),
                h('span', null, 'Filter'),
                activeFilterCount > 0 && h('span', { className: 'inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-[#0022AB] px-1 text-[10px] font-bold text-white tabular-nums' }, activeFilterCount)
              ),

              filterOpen && h('div', {
                className: 'absolute right-0 top-full mt-2 z-50 w-[300px] rounded-[16px] border border-[#DFE6F3] bg-white p-4 shadow-[0_18px_42px_rgba(0,34,171,0.14)] space-y-3.5'
              },
                h('div', { className: 'flex items-center justify-between' },
                  h('span', { className: 'text-[12.5px] font-bold text-[#0F172A]' }, 'Filters'),
                  activeFilterCount > 0 && h('button', {
                    type: 'button',
                    onClick: clearAllFilters,
                    className: 'text-[11px] font-medium text-[#0022AB] hover:underline'
                  }, 'Reset all')
                ),
                h('div', { className: 'space-y-2.5' },
                  h('div', null,
                    h('label', { className: 'mb-1 block text-[11px] font-medium text-[#64748B]' }, 'Version'),
                    h(window.KorinSelect, {
                      value: filterVersion,
                      options: [{ value: '', label: 'All versions' }, { value: '__none__', label: 'Unscheduled' }].concat(versionOptions.map(function (v) { return { value: v, label: v }; })),
                      onChange: setFilterVersion,
                      className: 'h-[32px] w-full rounded-[9px] border border-[#D4DFEE] bg-[#F8FAFD] px-2.5 text-[12px] text-[#0F172A] outline-none cursor-pointer'
                    })
                  ),
                  h('div', null,
                    h('label', { className: 'mb-1 block text-[11px] font-medium text-[#64748B]' }, 'Milestone'),
                    h(window.KorinSelect, {
                      value: filterMilestone,
                      options: [{ value: '', label: 'All milestones' }].concat(milestoneOptions.map(function (m) { return { value: m, label: m }; })),
                      onChange: setFilterMilestone,
                      className: 'h-[32px] w-full rounded-[9px] border border-[#D4DFEE] bg-[#F8FAFD] px-2.5 text-[12px] text-[#0F172A] outline-none cursor-pointer'
                    })
                  ),
                  h('div', { className: 'grid grid-cols-2 gap-2' },
                    h('div', null,
                      h('label', { className: 'mb-1 block text-[11px] font-medium text-[#64748B]' }, 'Quarter'),
                      h(window.KorinSelect, {
                        value: filterQuarter,
                        options: [{ value: '', label: 'All quarters' }].concat(quarterOptions.map(function (q) { return { value: q, label: q }; })),
                        onChange: setFilterQuarter,
                        className: 'h-[32px] w-full rounded-[9px] border border-[#D4DFEE] bg-[#F8FAFD] px-2 text-[12px] text-[#0F172A] outline-none cursor-pointer'
                      })
                    ),
                    h('div', null,
                      h('label', { className: 'mb-1 block text-[11px] font-medium text-[#64748B]' }, 'Status'),
                      h(window.KorinSelect, {
                        value: filterStatus,
                        options: [{ value: '', label: 'All statuses' }].concat(STATUS_OPTIONS.map(function (s) { return { value: s, label: trStatus(s), dot: getStatusStyle(s).color }; })),
                        onChange: setFilterStatus,
                        className: 'h-[32px] w-full rounded-[9px] border border-[#D4DFEE] bg-[#F8FAFD] px-2 text-[12px] text-[#0F172A] outline-none cursor-pointer'
                      })
                    )
                  ),
                  h('div', null,
                    h('label', { className: 'mb-1 block text-[11px] font-medium text-[#64748B]' }, 'Stakeholder'),
                    h(window.KorinSelect, {
                      value: filterBusinessSide,
                      options: [{ value: '', label: 'All stakeholders' }].concat(BUSINESS_SIDE_OPTIONS.map(function (b) { return { value: b, label: b }; })),
                      onChange: setFilterBusinessSide,
                      className: 'h-[32px] w-full rounded-[9px] border border-[#D4DFEE] bg-[#F8FAFD] px-2.5 text-[12px] text-[#0F172A] outline-none cursor-pointer'
                    })
                  ),
                  h('label', { className: 'flex items-center justify-between rounded-[9px] border border-[#E5ECF6] bg-[#F8FAFD] px-3 py-2 cursor-pointer' },
                    h('span', { className: 'text-[12px] font-medium text-[#334155]' }, 'Blockers only'),
                    h('input', {
                      type: 'checkbox',
                      checked: onlyBlockers,
                      onChange: function (e) { setOnlyBlockers(e.target.checked); },
                      className: 'accent-[#0022AB]'
                    })
                  )
                ),
                h('div', { className: 'flex justify-end pt-1' },
                  h('button', {
                    type: 'button',
                    onClick: function () { setFilterOpen(false); },
                    className: 'rounded-full bg-[#0022AB] px-4 py-1 text-[11.5px] font-semibold text-white hover:bg-[#00187A]'
                  }, 'Done')
                )
              )
            )
          )
        ),

        activeFilterCount > 0 && h('div', { className: 'flex flex-wrap items-center gap-2 text-[11.5px]' },
          filterVersion && h('span', { className: 'inline-flex items-center gap-1.5 rounded-full bg-[#EEF3FE] px-2.5 py-0.5 font-medium text-[#0022AB]' },
            'Version: ' + (filterVersion === '__none__' ? 'Unscheduled' : filterVersion),
            h('button', { type: 'button', onClick: function () { setFilterVersion(''); }, className: 'font-bold hover:text-[#00187A]' }, '×')
          ),
          filterMilestone && h('span', { className: 'inline-flex items-center gap-1.5 rounded-full bg-[#EEF3FE] px-2.5 py-0.5 font-medium text-[#0022AB]' },
            'Milestone: ' + filterMilestone,
            h('button', { type: 'button', onClick: function () { setFilterMilestone(''); }, className: 'font-bold hover:text-[#00187A]' }, '×')
          ),
          filterQuarter && h('span', { className: 'inline-flex items-center gap-1.5 rounded-full bg-[#EEF3FE] px-2.5 py-0.5 font-medium text-[#0022AB]' },
            'Quarter: ' + filterQuarter,
            h('button', { type: 'button', onClick: function () { setFilterQuarter(''); }, className: 'font-bold hover:text-[#00187A]' }, '×')
          ),
          filterStatus && h('span', { className: 'inline-flex items-center gap-1.5 rounded-full bg-[#EEF3FE] px-2.5 py-0.5 font-medium text-[#0022AB]' },
            'Status: ' + trStatus(filterStatus),
            h('button', { type: 'button', onClick: function () { setFilterStatus(''); }, className: 'font-bold hover:text-[#00187A]' }, '×')
          ),
          filterBusinessSide && h('span', { className: 'inline-flex items-center gap-1.5 rounded-full bg-[#EEF3FE] px-2.5 py-0.5 font-medium text-[#0022AB]' },
            'Stakeholder: ' + filterBusinessSide,
            h('button', { type: 'button', onClick: function () { setFilterBusinessSide(''); }, className: 'font-bold hover:text-[#00187A]' }, '×')
          ),
          onlyBlockers && h('span', { className: 'inline-flex items-center gap-1.5 rounded-full bg-[#FFF7ED] px-2.5 py-0.5 font-medium text-[#C2410C]' },
            'Blockers only',
            h('button', { type: 'button', onClick: function () { setOnlyBlockers(false); }, className: 'font-bold' }, '×')
          ),
          h('button', {
            type: 'button',
            onClick: clearAllFilters,
            className: 'text-[11px] text-[#64748B] hover:text-[#0022AB] hover:underline'
          }, 'Clear all')
        )
      ),

      // Toast
      toast && h('div', { className: 'rounded-[10px] border border-[#BBF7D0] bg-[#F0FDF4] px-3.5 py-2 text-[12px] font-medium text-[#15803D]' }, toast),

      // Selection Action Bar (for one-click release docs from ANY checked demands!)
      selectedRows.length > 0 && h('div', {
        className: 'flex flex-wrap items-center justify-between gap-2.5 rounded-[12px] border border-[#0022AB]/30 bg-[#0022AB] px-4 py-2.5 text-white shadow-[0_8px_24px_rgba(0,34,171,0.22)]'
      },
        h('div', { className: 'flex flex-wrap items-center gap-2 text-[12px]' },
          h('span', { className: 'font-bold' }, selectedRows.length + ' selected'),
          h('select', {
            value: normalizeSystemId(releaseSystem),
            onChange: function (e) { setReleaseSystem(e.target.value); },
            className: 'h-[26px] rounded-[7px] border border-white/25 bg-white/15 px-2 text-[11.5px] font-semibold text-white outline-none'
          },
            getSystemChoices().map(function (s) { return h('option', { key: s.id, value: s.id, className: 'text-[#0F172A]' }, trSystem(s.id)); })
          ),
          h('input', {
            type: 'text',
            value: releaseVerInput,
            onChange: function (e) { setReleaseVerInput(e.target.value); },
            placeholder: 'e.g. V1.16.0',
            className: 'h-[26px] w-[108px] rounded-[7px] border border-white/25 bg-white/15 px-2 text-[11.5px] font-semibold text-white placeholder:text-white/60 outline-none'
          }),
          h(window.KorinDateInput, {
            value: releaseDateInput,
            onChange: setReleaseDateInput,
            dark: true,
            className: 'h-[26px] w-[124px] rounded-[7px] border border-white/25 bg-white/15 px-2 text-[11.5px]',
            valueClassName: 'font-medium text-white'
          })
        ),
        h('div', { className: 'flex flex-wrap items-center gap-2' },
          onBatchAiMatch && h('button', {
            type: 'button',
            disabled: exporting,
            onClick: function () {
              setExporting(true);
              Promise.resolve(onBatchAiMatch(selectedRows.map(function (r) { return r.item; })))
                .then(function (msg) { if (msg) showToast(msg); })
                .catch(function (err) { showToast('AI Match failed: ' + (err && err.message ? err.message : String(err))); })
                .finally(function () { setExporting(false); });
            },
            className: 'rounded-full border border-white/35 bg-white/15 px-3 py-1 text-[11.5px] font-semibold text-white hover:bg-white/25 disabled:opacity-50'
          }, exporting ? 'Matching...' : '✨ AI Match'),
          h('button', {
            type: 'button',
            disabled: exporting,
            onClick: function () { exportReleaseForRows(selectedRows); },
            className: 'rounded-full bg-white px-3.5 py-1 text-[11.5px] font-bold text-[#0022AB] hover:bg-[#EEF3FF] disabled:opacity-50'
          }, exporting ? 'Exporting...' : 'Release Pack (.zip)'),
          h('button', {
            type: 'button',
            onClick: function () { copyAnnouncementForRows(selectedRows); },
            className: 'rounded-full border border-white/30 bg-white/15 px-3 py-1 text-[11.5px] font-medium text-white hover:bg-white/25'
          }, 'Copy Notice'),
          h('button', {
            type: 'button',
            onClick: function () { setSelectedIds([]); },
            className: 'text-[11px] text-white/75 hover:text-white px-1'
          }, 'Clear')
        )
      ),

      // Main Content Area
      subView === 'by_milestone'
        ? renderMilestoneGroupedView()
        : renderTableBlock(filteredRows, subView === 'pool' ? 'No unscheduled specs in backlog pool' : 'No specs found'),

      // Blocker hover tooltip (Portal to document.body)
      hoveredBlocker && (function () {
        var placeAbove = hoveredBlocker.top > 130;
        var tooltipEl = h('div', {
          style: {
            position: 'fixed',
            left: hoveredBlocker.left + 'px',
            top: (placeAbove ? (hoveredBlocker.top - 8) : (hoveredBlocker.bottom + 8)) + 'px',
            transform: placeAbove ? 'translateY(-100%)' : 'none',
            zIndex: 200,
            maxWidth: '320px'
          },
          className: 'pointer-events-none rounded-[12px] border border-[#FED7AA] bg-white/98 px-3.5 py-2.5 shadow-[0_12px_32px_rgba(15,23,42,0.14)] backdrop-blur-md'
        },
          h('div', { className: 'mb-1 flex items-center gap-1.5 text-[11px] font-bold text-[#C2410C]' },
            h('span', { className: 'h-1.5 w-1.5 rounded-full bg-[#EA580C]' }),
            'Blocker Details' + (hoveredBlocker.count > 1 ? (' (' + hoveredBlocker.count + ')') : '')
          ),
          h('div', { className: 'text-[12px] leading-relaxed text-[#334155] whitespace-pre-wrap break-words' }, hoveredBlocker.text)
        );
        return (window.ReactDOM && window.ReactDOM.createPortal && document.body)
          ? window.ReactDOM.createPortal(tooltipEl, document.body)
          : tooltipEl;
      })()
    );
  }

  window.DemandTableView = DemandTableView;
  window.KorinDemandTable = { buildMilestoneMetaMap: buildMilestoneMetaMap, resolveMilestoneGroupMeta: resolveMilestoneGroupMeta, summarizeModules: summarizeModules, formatMonthDay: formatMonthDay, compareDemandRows: compareDemandRows };
})();
