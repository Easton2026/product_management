(function () {
  var React = window.React;
  if (!React) return;
  var h = React.createElement;
  var useState = React.useState;
  var useMemo = React.useMemo;
  var useEffect = React.useEffect;
  var useRef = React.useRef;

  function getSystemOptions() {
    var base = [{ id: '', label: 'All', fullName: 'All Systems', dot: '#64748B', bg: '#F1F5F9', color: '#475569', border: '#E2E8F0' }];
    var list = window.KorinSystems
      ? window.KorinSystems.getSystems().map(function (s) { return Object.assign({}, s, { dot: s.color }); })
      : [
          { id: '智链平台', label: 'IChain', fullName: '智链平台', dot: '#0022AB', bg: '#EEF3FE', color: '#0022AB', border: '#D4E1FC' },
          { id: '业务中台', label: 'Biz', fullName: '业务中台', dot: '#0F766E', bg: '#F0FDFA', color: '#0F766E', border: '#CCFBF1' },
          { id: '技术中台', label: 'Tech', fullName: '技术中台', dot: '#475569', bg: '#F1F5F9', color: '#475569', border: '#E2E8F0' }
        ];
    return base.concat(list);
  }

  var STATUS_OPTIONS = ['规划中', '设计中', '研发中', '测试中', '验收中', '已上线', '已取消'];
  var WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  var MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var trStatus = function (s) { return window.KorinLabels ? window.KorinLabels.status(s) : s; };
  function tr(en, zh) {
    return (window.KorinI18n && window.KorinI18n.isZh()) ? zh : en;
  }

  function getSystemMeta(sys) {
    if (window.KorinSystems) {
      var m = window.KorinSystems.getSystemMeta(sys);
      return Object.assign({}, m, { dot: m.color });
    }
    var opts = getSystemOptions();
    return opts.find(function (s) { return s.id === sys; }) || opts[1];
  }

  function normalizeVersionStatus(status) {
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
    var s = normalizeVersionStatus(status);
    if (s === '已上线') return { bg: '#ECFDF5', color: '#047857', border: '#A7F3D0', dot: '#059669', cardBg: '#FFFFFF', cardBorder: '#D5EEDF', shortLabel: 'Live' };
    if (s === '验收中') return { bg: '#F0FDFA', color: '#0F766E', border: '#99F6E4', dot: '#0D9488', cardBg: '#FFFFFF', cardBorder: '#CDEAE5', shortLabel: 'UAT' };
    if (s === '测试中') return { bg: '#FFFBEB', color: '#B45309', border: '#FDE68A', dot: '#D97706', cardBg: '#FFFFFF', cardBorder: '#F3E4BE', shortLabel: 'QA' };
    if (s === '研发中') return { bg: '#FFF7ED', color: '#C2410C', border: '#FED7AA', dot: '#EA580C', cardBg: '#FFFFFF', cardBorder: '#F5DBC4', shortLabel: 'Dev' };
    if (s === '设计中') return { bg: '#FFF1F2', color: '#BE123C', border: '#FECDD3', dot: '#E11D48', cardBg: '#FFFFFF', cardBorder: '#F5D0D8', shortLabel: 'Design' };
    if (s === '已取消') return { bg: '#F1F5F9', color: '#64748B', border: '#E2E8F0', dot: '#94A3B8', cardBg: '#F8FAFC', cardBorder: '#E2E8F0', shortLabel: 'Cancel' };
    return { bg: '#F1F5F9', color: '#475569', border: '#CBD5E1', dot: '#64748B', cardBg: '#FFFFFF', cardBorder: '#E2E8F0', shortLabel: 'Plan' };
  }

  function extractIsoDate(raw) {
    var m = String(raw || '').trim().match(/(\d{4})-(\d{2})-(\d{2})/);
    return m ? (m[1] + '-' + m[2] + '-' + m[3]) : '';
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
    if (/^\d+(?:\.\d+){1,3}$/.test(s)) return 'V' + s;
    s = s.replace(/\bv\s*(\d+(?:\.\d+){1,3})\b/gi, function (_, num) {
      return 'V' + num;
    });
    return s.replace(/\s+/g, ' ').trim();
  }

  function formatVersionDisplayName(sys, verNo) {
    var body = normalizeVersionBody(verNo, sys);
    if (!body) return '';
    var sysName = String(sys || '智链平台').trim();
    if (sysName && body.indexOf(sysName) === 0) return body;
    return sysName ? (sysName + ' ' + body) : body;
  }

  function cleanDemandTitle(title) {
    return String(title || '').trim().replace(/^(管理端|客户端|基础能力|桌面端插件|平台底座)\s*[·•\-—–:]\s*/, '').trim();
  }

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

  function buildInstantFallbackSummary(demands) {
    if (!demands || !demands.length) return '暂未关联需求';
    var titles = demands.map(function (d) { return cleanDemandTitle(d.title); }).filter(Boolean);
    if (!titles.length) return '正在汇总本版本核心能力';
    if (titles.length === 1) return String(demands[0].detail || titles[0]).slice(0, 34);
    return '涵盖' + titles.slice(0, 3).join('、') + '等能力交付';
  }

  function computeDemandSignature(demands) {
    return (demands || [])
      .map(function (d) {
        return String(d.id) + ':' + String(d.title || '').trim() + ':' + String(d.detail || '').slice(0, 50);
      })
      .sort()
      .join('|');
  }

  function formatDateYmd(date) {
    var y = date.getFullYear();
    var m = String(date.getMonth() + 1).padStart(2, '0');
    var d = String(date.getDate()).padStart(2, '0');
    return y + '-' + m + '-' + d;
  }

  function formatCnDate(isoDate) {
    var m = String(isoDate || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return { dateText: '', weekdayText: '' };
    var y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]);
    var dt = new Date(Date.UTC(y, mo - 1, d, 12, 0, 0));
    var days = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
    return { dateText: y + '年' + mo + '月' + d + '日', weekdayText: days[dt.getUTCDay()] || '' };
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

  // 构建整月（按周一~周日排布）的日期矩阵
  function buildMonthDays(year, monthIndex) {
    var firstDay = new Date(year, monthIndex, 1);
    var startOffset = (firstDay.getDay() + 6) % 7; // Monday = 0
    var gridStart = new Date(year, monthIndex, 1 - startOffset);
    var lastDay = new Date(year, monthIndex + 1, 0);
    var endOffset = 6 - ((lastDay.getDay() + 6) % 7);
    var totalDays = startOffset + lastDay.getDate() + endOffset;
    var days = [];
    for (var i = 0; i < totalDays; i += 1) {
      var dt = new Date(gridStart.getFullYear(), gridStart.getMonth(), gridStart.getDate() + i);
      days.push({
        date: dt,
        ymd: formatDateYmd(dt),
        dayNum: dt.getDate(),
        inCurrentMonth: dt.getMonth() === monthIndex
      });
    }
    return days;
  }

  // 构建单周（周一~周日 7 天）
  function buildWeekDays(anchorDate) {
    var offset = (anchorDate.getDay() + 6) % 7;
    var monday = new Date(anchorDate.getFullYear(), anchorDate.getMonth(), anchorDate.getDate() - offset);
    var days = [];
    for (var i = 0; i < 7; i += 1) {
      var dt = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i);
      days.push({
        date: dt,
        ymd: formatDateYmd(dt),
        dayNum: dt.getDate(),
        monthNum: dt.getMonth() + 1,
        inCurrentMonth: true
      });
    }
    return days;
  }

  function ReleasesCalendarView(props) {
    var items = props.items || [];
    var versionRecords = props.versionRecords || [];
    var activeSystem = props.activeSystem || '';
    var onChangeSystem = props.onChangeSystem || function () {};
    var onBackToBacklog = props.onBackToBacklog || function () {};
    var onCreateVersion = props.onCreateVersion || function () {};
    var onOpenDemandDetail = props.onOpenDemandDetail || function () {};
    var onSaveVersion = props.onSaveVersion || function () {};
    var onDeleteVersion = props.onDeleteVersion || function () {};
    var onUpdateVersionStatus = props.onUpdateVersionStatus || function () {};
    var onUpdateVersionDates = props.onUpdateVersionDates || function () {};
    var focusVersion = props.focusVersion || null;

    var todayStr = useMemo(function () { return formatDateYmd(new Date()); }, []);

    var _calMode = useState('month'); // 'month' | 'week'
    var calMode = _calMode[0], setCalMode = _calMode[1];

    var _anchorDate = useState(function () { return new Date(); });
    var anchorDate = _anchorDate[0], setAnchorDate = _anchorDate[1];

    var _selectedKey = useState('');
    var selectedKey = _selectedKey[0], setSelectedKey = _selectedKey[1];

    var _editorOpen = useState(false);
    var editorOpen = _editorOpen[0], setEditorOpen = _editorOpen[1];

    var _editingTarget = useState(null);
    var editingTarget = _editingTarget[0], setEditingTarget = _editingTarget[1];

    var _detailOpen = useState(false);
    var detailOpen = _detailOpen[0], setDetailOpen = _detailOpen[1];

    var _summariesMap = useState({}); // { [versionKey]: { summary, signature, engine } }
    var summariesMap = _summariesMap[0], setSummariesMap = _summariesMap[1];

    var _generatingKeys = useState({});
    var generatingKeys = _generatingKeys[0], setGeneratingKeys = _generatingKeys[1];

    var _exporting = useState(false);
    var exporting = _exporting[0], setExporting = _exporting[1];

    var _releasePackOpen = useState(false);
    var releasePackOpen = _releasePackOpen[0], setReleasePackOpen = _releasePackOpen[1];

    var _wecomNotifyOpen = useState(false);
    var wecomNotifyOpen = _wecomNotifyOpen[0], setWecomNotifyOpen = _wecomNotifyOpen[1];

    var _toast = useState('');
    var toast = _toast[0], setToast = _toast[1];

    var _visibleTypes = useState({ release: true, uat: true, sit: true, dev: true, dispatch: true });
    var visibleTypes = _visibleTypes[0], setVisibleTypes = _visibleTypes[1];
    function toggleEventType(key) {
      setVisibleTypes(function (prev) {
        var next = Object.assign({}, prev);
        next[key] = !prev[key];
        return next;
      });
    }

    var inflightSigRef = useRef({});
    var initializedAnchorRef = useRef(false);

    // 1. 聚合全部版本（合并手动版本记录 + 需求表里标了版本号的自动聚合版本）
    var allVersions = useMemo(function () {
      var demandItems = (items || []).filter(function (it) {
        if (!it) return false;
        if (it.tags === '__demandPlan' || it.special_type === '随手杂记' || it.type === 'quickNote' || it.special_type === '资料记录') return false;
        var df = it.demand_fields || {};
        var t = String(it.tags || df.system || '').trim();
        if (t === '智驱平台' || t.indexOf('智驱') >= 0) t = '智链平台';
        return window.KorinSystems ? window.KorinSystems.isDemandSystem(t) : (['业务中台', '智链平台', '技术中台'].indexOf(t) >= 0);
      });

      function toDemandSummaryObj(it) {
        var f = it.demand_fields || {};
        var detail = String(f.detail_spec || f.detail || f.description || it.current_log || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
        var remark = String(f.wecom_remark || f.blocker || '').trim();
        var businessSides = splitBusinessSides(f.business_side || '');
        var rawSys = String(it.tags || f.system || '业务中台').trim();
        if (rawSys === '智驱平台' || rawSys.indexOf('智驱') >= 0) rawSys = '智链平台';
        return {
          id: String(it.id),
          item: it,
          title: String(it.title || '未命名需求').trim(),
          detail: detail,
          status: String(f.status || it.status || '规划中').trim(),
          priority: String(f.priority || 'P1').trim(),
          system: rawSys,
          moduleText: String(f.system_module || f.module || '').trim(),
          businessSides: businessSides,
          dispatchDate: extractIsoDate(f.dispatch_date),
          devDate: extractIsoDate(f.dev_date),
          sitDate: extractIsoDate(f.sit_date),
          acceptanceDate: extractIsoDate(f.acceptance_date),
          releaseDate: extractIsoDate(f.planned_launch_date || f.expected_launch_date),
          remark: remark,
          hasBlocker: Boolean(remark && remark !== '—')
        };
      }

      var map = {};

      // 先载入手工创建的版本记录
      var claimedDemandIds = {};
      (versionRecords || []).forEach(function (v) {
        if (!v) return;
        var f = v.fields || {};
        var sys = String(v.system || '智链平台').trim();
        var rawVer = v.version_no || f.version_no || '';
        var verNo = normalizeVersionBody(rawVer, sys);
        if (!verNo) return;
        var pureCode = extractPureVersion(rawVer);
        var explicitIds = Array.isArray(v.linked_demand_ids) ? v.linked_demand_ids.map(String) : [];
        var linked = demandItems.filter(function (it) {
          if (explicitIds.indexOf(String(it.id)) >= 0) return true;
          var df = it.demand_fields || {};
          var itSys = String(it.tags || df.system || '').trim();
          if (itSys === '智驱平台' || itSys.indexOf('智驱') >= 0) itSys = '智链平台';
          if (sys && itSys && itSys !== sys) return false;
          var targetUpper = verNo.toUpperCase();
          var rawFields = [df.iteration_version, df.version_no, df.version, df.planned_version].filter(Boolean);
          for (var fi = 0; fi < rawFields.length; fi++) {
            var rawVal = String(rawFields[fi] || '').trim();
            if (!rawVal) continue;
            var directNorm = normalizeVersionBody(rawVal, itSys).toUpperCase();
            if (directNorm && directNorm === targetUpper) return true;
            var parts = rawVal.split(/[/,，、;；]+/);
            for (var pi = 0; pi < parts.length; pi++) {
              var partNorm = normalizeVersionBody(parts[pi], itSys).toUpperCase();
              if (partNorm && partNorm === targetUpper) return true;
            }
          }
          return false;
        }).map(toDemandSummaryObj);
        linked.forEach(function (d) { claimedDemandIds[String(d.id)] = true; });

        var activeLinked = linked.filter(function (d) {
          return d.status.indexOf('取消') < 0 && d.status.indexOf('作废') < 0;
        });
        var dDispatches = activeLinked.map(function (d) { return d.dispatchDate; }).filter(Boolean).sort();
        var dDevs = activeLinked.map(function (d) { return d.devDate; }).filter(Boolean).sort();
        var dSits = activeLinked.map(function (d) { return d.sitDate; }).filter(Boolean).sort();
        var dRels = activeLinked.map(function (d) { return d.releaseDate; }).filter(Boolean).sort();
        var dAccs = activeLinked.map(function (d) { return d.acceptanceDate; }).filter(Boolean).sort();
        var derivedDispatch = dDispatches.length ? dDispatches[dDispatches.length - 1] : '';
        var derivedDev = dDevs.length ? dDevs[dDevs.length - 1] : '';
        var derivedSit = dSits.length ? dSits[dSits.length - 1] : '';
        var derivedLaunch = dRels.length ? dRels[dRels.length - 1] : '';
        var derivedAcceptance = dAccs.length ? dAccs[dAccs.length - 1] : '';
        var fallbackDispatch = extractIsoDate(f.dispatch_date || f.review_time);
        var fallbackDev = extractIsoDate(f.dev_date || f.dev_start_time);
        var fallbackSit = extractIsoDate(f.sit_date || f.sit_test_time);
        var fallbackLaunch = extractIsoDate(f.planned_launch_time || v.planned_launch_time || f.actual_launch_time || v.actual_launch_time || f.target_date || v.target_date);
        var fallbackAcceptance = extractIsoDate(f.acceptance_date || f.dev_test_time || f.acceptance_time);
        var dispatchManual = Boolean(f.dispatch_manual);
        var devManual = Boolean(f.dev_manual);
        var sitManual = Boolean(f.sit_manual);
        var launchManual = Boolean(f.launch_manual);
        var acceptanceManual = Boolean(f.uat_manual);
        var dispatchDate = dispatchManual ? fallbackDispatch : (derivedDispatch || fallbackDispatch);
        var devDate = devManual ? fallbackDev : (derivedDev || fallbackDev);
        var sitDate = sitManual ? fallbackSit : (derivedSit || fallbackSit);
        var launchDate = launchManual ? fallbackLaunch : (derivedLaunch || fallbackLaunch);
        var acceptanceDate = acceptanceManual ? fallbackAcceptance : (derivedAcceptance || fallbackAcceptance);

        var key = sys + '::' + verNo;
        map[key] = {
          versionKey: key,
          versionNo: verNo,
          displayName: formatVersionDisplayName(sys, verNo),
          system: sys,
          status: normalizeVersionStatus(v.status || f.status),
          dispatchDate: dispatchDate,
          devDate: devDate,
          sitDate: sitDate,
          launchDate: launchDate,
          acceptanceDate: acceptanceDate,
          derivedDispatch: derivedDispatch,
          derivedDev: derivedDev,
          derivedSit: derivedSit,
          derivedLaunch: derivedLaunch,
          derivedAcceptance: derivedAcceptance,
          dispatchManual: dispatchManual,
          devManual: devManual,
          sitManual: sitManual,
          launchManual: launchManual,
          acceptanceManual: acceptanceManual,
          launchAuto: !launchManual && Boolean(derivedLaunch),
          acceptanceAuto: !acceptanceManual && Boolean(derivedAcceptance),
          reviewDate: dispatchDate,
          linkedDemands: linked,
          record: v,
          isVirtual: false
        };
      });

      // 再聚合仅在需求表里出现版本号的虚拟版本（跳过已被正式版本认领的需求，避免出现重复 Date TBD 幽灵版本）
      var virtualBuckets = {};
      demandItems.forEach(function (it) {
        if (claimedDemandIds[String(it.id)]) return;
        var df = it.demand_fields || {};
        var sys = String(it.tags || df.system || '业务中台').trim();
        if (sys === '智驱平台' || sys.indexOf('智驱') >= 0) sys = '智链平台';
        var rawDVer = df.iteration_version || df.version_no || df.version || '';
        var verNo = normalizeVersionBody(rawDVer, sys) || extractPureVersion(rawDVer);
        if (!verNo) return;
        var pureDVer = extractPureVersion(rawDVer);
        var exactKey = sys + '::' + verNo;
        if (map[exactKey]) return;
        var anySameVerKey = Object.keys(map).find(function (k) {
          if (map[k].system !== sys) return false;
          if (map[k].versionNo === verNo) return true;
          return pureDVer && extractPureVersion(map[k].versionNo) === pureDVer;
        });
        if (anySameVerKey) return;
        if (!virtualBuckets[exactKey]) {
          virtualBuckets[exactKey] = { verNo: verNo, sys: sys, demands: [] };
        }
        virtualBuckets[exactKey].demands.push(toDemandSummaryObj(it));
      });

      Object.keys(virtualBuckets).forEach(function (key) {
        var b = virtualBuckets[key];
        var activeDemands = b.demands.filter(function (d) {
          return d.status.indexOf('取消') < 0 && d.status.indexOf('作废') < 0;
        });
        var dispatches = activeDemands.map(function (d) { return d.dispatchDate; }).filter(Boolean).sort();
        var devs = activeDemands.map(function (d) { return d.devDate; }).filter(Boolean).sort();
        var sits = activeDemands.map(function (d) { return d.sitDate; }).filter(Boolean).sort();
        var rels = activeDemands.map(function (d) { return d.releaseDate; }).filter(Boolean).sort();
        var accs = activeDemands.map(function (d) { return d.acceptanceDate; }).filter(Boolean).sort();
        var allDone = b.demands.length > 0 && b.demands.every(function (d) { return d.status === '已上线'; });
        var anyUat = b.demands.some(function (d) { return d.status === '验收中'; });
        var anyTesting = b.demands.some(function (d) { return d.status === '测试中'; });
        var anyDev = b.demands.some(function (d) { return d.status === '研发中'; });
        var anyDesign = b.demands.some(function (d) { return d.status === '设计中' || d.status === '需求输出中'; });
        var derivedStatus = allDone ? '已上线' : anyUat ? '验收中' : anyTesting ? '测试中' : anyDev ? '研发中' : anyDesign ? '设计中' : '规划中';

        map[key] = {
          versionKey: key,
          versionNo: b.verNo,
          displayName: formatVersionDisplayName(b.sys, b.verNo),
          system: b.sys,
          status: derivedStatus,
          dispatchDate: dispatches.length ? dispatches[dispatches.length - 1] : '',
          devDate: devs.length ? devs[devs.length - 1] : '',
          sitDate: sits.length ? sits[sits.length - 1] : '',
          launchDate: rels.length ? rels[rels.length - 1] : '',
          acceptanceDate: accs.length ? accs[accs.length - 1] : '',
          launchAuto: Boolean(rels.length),
          acceptanceAuto: Boolean(accs.length),
          reviewDate: dispatches.length ? dispatches[dispatches.length - 1] : '',
          linkedDemands: b.demands,
          record: null,
          isVirtual: true
        };
      });

      return Object.keys(map)
        .map(function (k) {
          var v = map[k];
          var doneCount = v.linkedDemands.filter(function (d) { return d.status === '已上线'; }).length;
          var blockers = v.linkedDemands.filter(function (d) { return d.hasBlocker; });
          var notifySet = {};
          var notifyParties = [];
          v.linkedDemands.forEach(function (d) {
            (d.businessSides || []).forEach(function (s) {
              if (!notifySet[s]) {
                notifySet[s] = true;
                notifyParties.push(s);
              }
            });
          });
          return Object.assign({}, v, {
            doneCount: doneCount,
            totalCount: v.linkedDemands.length,
            pct: v.linkedDemands.length ? Math.round((doneCount / v.linkedDemands.length) * 100) : (v.status === '已上线' ? 100 : 0),
            blockers: blockers,
            notifyParties: notifyParties,
            signature: computeDemandSignature(v.linkedDemands),
            fallbackSummary: buildInstantFallbackSummary(v.linkedDemands)
          });
        })
        .filter(function (v) {
          if (activeSystem && v.system !== activeSystem) return false;
          return true;
        })
        .sort(function (a, b) {
          var da = a.launchDate || '9999-12-31';
          var db = b.launchDate || '9999-12-31';
          return da.localeCompare(db);
        });
    }, [items, versionRecords, activeSystem]);

    // 2. 加载持久化 AI 版本总结缓存
    useEffect(function () {
      var api = window.CoreStudioDesktopApi;
      if (!api || !api.loadReleaseSummaries) return;
      api.loadReleaseSummaries().then(function (res) {
        if (res && res.summaries && typeof res.summaries === 'object') {
          setSummariesMap(res.summaries);
        }
      }).catch(function () {});
    }, []);

    // 3. 监听版本关联需求变化：signature 变化或缺失时自动触发 AI 生成并同步更新
    function triggerSummaryForVersion(v, force) {
      var api = window.CoreStudioDesktopApi;
      if (!api || !api.generateReleaseSummary || !v || !v.linkedDemands.length) return;
      var inflightToken = v.versionKey + '::' + v.signature;
      if (!force && inflightSigRef.current[inflightToken]) return;
      inflightSigRef.current[inflightToken] = true;

      setGeneratingKeys(function (prev) {
        var next = Object.assign({}, prev);
        next[v.versionKey] = true;
        return next;
      });

      api.generateReleaseSummary({
        versionKey: v.versionKey,
        versionNo: v.versionNo,
        system: v.system,
        signature: v.signature,
        force: Boolean(force),
        demands: v.linkedDemands.map(function (d) {
          return { id: d.id, title: d.title, detail: d.detail };
        })
      }).then(function (res) {
        if (res && res.summary) {
          setSummariesMap(function (prev) {
            var next = Object.assign({}, prev);
            next[v.versionKey] = {
              summary: res.summary,
              signature: res.signature || v.signature,
              engine: res.engine || ''
            };
            return next;
          });
        }
      }).catch(function () {
        // 静默兜底使用本地 fallbackSummary
      }).finally(function () {
        setGeneratingKeys(function (prev) {
          var next = Object.assign({}, prev);
          delete next[v.versionKey];
          return next;
        });
      });
    }

    useEffect(function () {
      allVersions.forEach(function (v) {
        if (!v.linkedDemands.length) return;
        var cached = summariesMap[v.versionKey];
        if (cached && cached.summary && cached.engine === 'manual') return;
        if (!cached || cached.signature !== v.signature || !cached.summary) {
          triggerSummaryForVersion(v, false);
        }
      });
    }, [allVersions, summariesMap]);

    // 4. 初次进入智能定位到有版本的月份 + 自动默认选中最近版本
    useEffect(function () {
      if (!allVersions.length) return;
      if (!selectedKey || !allVersions.some(function (v) { return v.versionKey === selectedKey; })) {
        var preferred = allVersions.find(function (v) { return v.status !== '已上线' && v.launchDate; })
          || allVersions.find(function (v) { return v.launchDate; })
          || allVersions[0];
        if (preferred) setSelectedKey(preferred.versionKey);
      }
      if (!initializedAnchorRef.current) {
        initializedAnchorRef.current = true;
        var curYm = todayStr.slice(0, 7);
        var hasInCurMonth = allVersions.some(function (v) { return (v.launchDate || '').slice(0, 7) === curYm; });
        if (!hasInCurMonth) {
          var firstDated = allVersions.find(function (v) { return v.status !== '已上线' && v.launchDate; })
            || allVersions.find(function (v) { return v.launchDate; });
          if (firstDated && firstDated.launchDate) {
            var p = firstDated.launchDate.split('-');
            setAnchorDate(new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2])));
          }
        }
      }
    }, [allVersions, selectedKey, todayStr]);

    // 4b. 外部跳转指定版本（如从周回顾点击版本号进入详情）
    var handledFocusTsRef = useRef(0);
    useEffect(function () {
      if (!focusVersion || !focusVersion.versionNo || !allVersions.length) return;
      if (focusVersion.ts && handledFocusTsRef.current === focusVersion.ts) return;
      var rawTarget = String(focusVersion.versionNo || '').trim();
      var pureTarget = extractPureVersion(rawTarget).toUpperCase();
      var matched = allVersions.find(function (v) {
        return v.displayName === rawTarget || String(v.versionNo || '').toUpperCase() === pureTarget;
      });
      if (matched) {
        handledFocusTsRef.current = focusVersion.ts || Date.now();
        setSelectedKey(matched.versionKey);
        if (matched.launchDate) {
          var p = matched.launchDate.split('-');
          if (p.length === 3) {
            initializedAnchorRef.current = true;
            setAnchorDate(new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2])));
          }
        }
      }
    }, [focusVersion && focusVersion.ts, focusVersion && focusVersion.versionNo, allVersions]);

    // 月份快捷跳转列表（仅含真实存在版本的月份）
    var populatedMonths = useMemo(function () {
      var counts = {};
      allVersions.forEach(function (v) {
        if (!v.launchDate) return;
        var ym = v.launchDate.slice(0, 7);
        counts[ym] = (counts[ym] || 0) + 1;
      });
      return Object.keys(counts).sort().map(function (ym) {
        return { ym: ym, count: counts[ym] };
      });
    }, [allVersions]);

    // 日期索引
    var launchByDate = useMemo(function () {
      var map = {};
      allVersions.forEach(function (v) {
        if (!v.launchDate) return;
        if (!map[v.launchDate]) map[v.launchDate] = [];
        map[v.launchDate].push(v);
      });
      return map;
    }, [allVersions]);

    var acceptByDate = useMemo(function () {
      var map = {};
      allVersions.forEach(function (v) {
        if (!v.acceptanceDate) return;
        if (!map[v.acceptanceDate]) map[v.acceptanceDate] = [];
        map[v.acceptanceDate].push(v);
      });
      return map;
    }, [allVersions]);

    var sitByDate = useMemo(function () {
      var map = {};
      allVersions.forEach(function (v) {
        if (!v.sitDate) return;
        if (!map[v.sitDate]) map[v.sitDate] = [];
        map[v.sitDate].push(v);
      });
      return map;
    }, [allVersions]);

    var devByDate = useMemo(function () {
      var map = {};
      allVersions.forEach(function (v) {
        if (!v.devDate) return;
        if (!map[v.devDate]) map[v.devDate] = [];
        map[v.devDate].push(v);
      });
      return map;
    }, [allVersions]);

    var dispatchByDate = useMemo(function () {
      var map = {};
      allVersions.forEach(function (v) {
        if (!v.dispatchDate) return;
        if (!map[v.dispatchDate]) map[v.dispatchDate] = [];
        map[v.dispatchDate].push(v);
      });
      return map;
    }, [allVersions]);

    var demandEventsByDate = useMemo(function () {
      var dispatchMap = {};
      var devMap = {};
      var sitMap = {};
      var standaloneUatMap = {};
      var versionedDemandIds = {};
      allVersions.forEach(function (v) {
        (v.linkedDemands || []).forEach(function (d) {
          versionedDemandIds[String(d.id)] = true;
        });
      });

      (items || []).forEach(function (it) {
        if (!it) return;
        if (versionedDemandIds[String(it.id)]) return;
        var sys = String(it.tags || '').trim();
        var isDem = window.KorinSystems ? window.KorinSystems.isDemandSystem(sys) : (['业务中台', '智链平台', '技术中台'].indexOf(sys) >= 0);
        if (!isDem) return;
        if (activeSystem && sys !== activeSystem) return;
        var f = it.demand_fields || {};
        var st = String(f.status || it.status || '').trim();
        if (st.indexOf('取消') >= 0 || st.indexOf('作废') >= 0) return;

        var title = cleanDemandTitle(it.title || '未命名需求') || String(it.title || '未命名需求');
        var dispatchDate = extractIsoDate(f.dispatch_date);
        var devDate = extractIsoDate(f.dev_date);
        var sitDate = extractIsoDate(f.sit_date);
        var uatDate = extractIsoDate(f.acceptance_date);

        if (dispatchDate) {
          if (!dispatchMap[dispatchDate]) dispatchMap[dispatchDate] = [];
          dispatchMap[dispatchDate].push({ id: String(it.id), title: title, system: sys, item: it });
        }
        if (devDate) {
          if (!devMap[devDate]) devMap[devDate] = [];
          devMap[devDate].push({ id: String(it.id), title: title, system: sys, item: it });
        }
        if (sitDate) {
          if (!sitMap[sitDate]) sitMap[sitDate] = [];
          sitMap[sitDate].push({ id: String(it.id), title: title, system: sys, item: it });
        }
        if (uatDate) {
          if (!standaloneUatMap[uatDate]) standaloneUatMap[uatDate] = [];
          standaloneUatMap[uatDate].push({ id: String(it.id), title: title, system: sys, item: it });
        }
      });

      return { dispatchMap: dispatchMap, devMap: devMap, sitMap: sitMap, standaloneUatMap: standaloneUatMap };
    }, [items, allVersions, activeSystem]);

    var undatedVersions = useMemo(function () {
      return allVersions.filter(function (v) { return !v.launchDate; });
    }, [allVersions]);

    var calendarDays = useMemo(function () {
      return calMode === 'week'
        ? buildWeekDays(anchorDate)
        : buildMonthDays(anchorDate.getFullYear(), anchorDate.getMonth());
    }, [calMode, anchorDate]);

    var selectedVersion = useMemo(function () {
      return allVersions.find(function (v) { return v.versionKey === selectedKey; }) || allVersions[0] || null;
    }, [allVersions, selectedKey]);

    function showToast(msg) {
      setToast(msg);
      setTimeout(function () {
        setToast(function (cur) { return cur === msg ? '' : cur; });
      }, 4200);
    }

    function shiftCalendar(delta) {
      setAnchorDate(function (prev) {
        if (calMode === 'week') {
          return new Date(prev.getFullYear(), prev.getMonth(), prev.getDate() + delta * 7);
        }
        return new Date(prev.getFullYear(), prev.getMonth() + delta, 1);
      });
    }

    function jumpToYm(ym) {
      var p = ym.split('-');
      setAnchorDate(new Date(Number(p[0]), Number(p[1]) - 1, 1));
      setCalMode('month');
    }

    function getVersionDisplaySummary(v) {
      if (!v) return '';
      var cached = summariesMap[v.versionKey];
      if (cached && cached.summary && cached.signature === v.signature) return cached.summary;
      if (cached && cached.summary) return cached.summary;
      return v.fallbackSummary;
    }

    function handleExportReleaseDocs(v) {
      if (!v) return;
      var api = window.CoreStudioDesktopApi;
      if (!api || !api.createReleaseDocuments) {
        showToast('发版文档接口未就绪');
        return;
      }
      var cn = formatCnDate(v.launchDate || todayStr);
      var updateItems = v.linkedDemands.map(function (d) {
        return d.detail ? (d.title + '：' + d.detail) : d.title;
      });
      if (!updateItems.length) updateItems = ['待补充本次版本更新内容'];
      setExporting(true);
      api.createReleaseDocuments({
        releaseSystemName: v.system || '业务中台',
        releaseVersionNo: v.versionNo,
        releaseDateText: cn.dateText,
        releaseWeekdayText: cn.weekdayText,
        updateItems: updateItems
      }).then(function (res) {
        var previewTitles = v.linkedDemands.map(function (d) { return d.title; }).slice(0, 2).join('、');
        var countHint = v.linkedDemands.length > 0
          ? ('（含 ' + v.linkedDemands.length + ' 项：' + previewTitles + (v.linkedDemands.length > 2 ? ' 等' : '') + '）')
          : '';
        if (res && res.zipFile) {
          downloadBase64File(res.zipFile);
          showToast('Downloaded release pack: ' + res.zipFile.name);
        } else if (res && res.files && res.files.length) {
          res.files.forEach(downloadBase64File);
          showToast('Downloaded ' + res.files.length + ' release doc(s)');
        }
      }).catch(function (err) {
        showToast('Export failed: ' + (err && err.message ? err.message : String(err)));
      }).finally(function () {
        setExporting(false);
      });
    }

    var calTitle = calMode === 'week'
      ? (MONTH_NAMES[calendarDays[0].monthNum - 1] + ' ' + calendarDays[0].dayNum + ' – ' + MONTH_NAMES[calendarDays[6].monthNum - 1] + ' ' + calendarDays[6].dayNum)
      : (MONTH_NAMES[anchorDate.getMonth()] + ' ' + anchorDate.getFullYear());

    var activeYm = anchorDate.getFullYear() + '-' + String(anchorDate.getMonth() + 1).padStart(2, '0');

    return h('div', { className: 'mx-auto w-full max-w-[1440px] px-5 pb-4 space-y-4' },
      // 1. Sticky Header
      h('header', {
        className: 'sticky top-0 z-30 -mx-5 flex flex-wrap items-center justify-between gap-4 border-b border-[#E2E8F4]/70 bg-[#F3F6FB]/92 px-5 py-3.5 backdrop-blur-md'
      },
        h('div', {
          className: 'inline-flex flex-wrap items-center gap-2 rounded-full border border-[#DCE4F2] bg-white p-1 shadow-[0_2px_10px_rgba(15,23,42,0.045)]'
        },
          h('div', { className: 'inline-flex items-center rounded-full bg-[#F1F5FB] p-0.5' },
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
              onClick: onBackToBacklog,
              className: 'rounded-full px-3.5 py-1.5 text-[12.5px] font-semibold tracking-[-0.01em] text-[#64748B] hover:text-[#0F172A] transition-all'
            }, tr('Backlog', '需求列表')),
            h('button', {
              type: 'button',
              className: 'rounded-full bg-[#0F172A] px-3.5 py-1.5 text-[12.5px] font-semibold tracking-[-0.01em] text-white shadow-[0_2px_8px_rgba(15,23,42,0.18)] transition-all'
            }, tr('Releases', '发版日历'))
          )
        ),
        h('div', { className: 'flex items-center gap-2.5 shrink-0' },
          h('button', {
            type: 'button',
            onClick: function () {
              setEditingTarget(null);
              setEditorOpen(true);
            },
            className: 'h-[34px] px-4 rounded-full bg-[#0022AB] hover:bg-[#00187A] text-white text-[12px] font-semibold shadow-[0_4px_12px_rgba(0,34,171,0.22)] transition-all'
          }, tr('+ New Release', '+ 新建版本'))
        )
      ),

      toast && h('div', { className: 'rounded-[12px] border border-[#BBF7D0] bg-[#F0FDF4] px-4 py-2 text-[12px] font-medium text-[#15803D]' }, toast),

      // 2. Main 2-column layout
      h('div', { className: 'grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(310px,1fr)] items-start' },
        // Left 3/4: Calendar
        h('section', { className: 'overflow-hidden rounded-[18px] border border-[#DFE6F3] bg-white shadow-[0_4px_18px_rgba(15,23,42,0.035)]' },
          h('div', { className: 'flex flex-wrap items-center justify-between gap-3 border-b border-[#EEF2F8] px-4 py-3' },
            h('div', { className: 'flex flex-wrap items-center gap-2' },
              h('div', { className: 'inline-flex items-center rounded-full border border-[#E2E8F4] bg-[#F8FAFD] p-0.5' },
                h('button', {
                  type: 'button',
                  onClick: function () { shiftCalendar(-1); },
                  className: 'flex h-7 w-7 items-center justify-center rounded-full text-[13px] text-[#475569] hover:bg-white hover:text-[#0F172A] transition-colors'
                }, '‹'),
                h('span', { className: 'px-2.5 text-[13px] font-bold tracking-[-0.01em] text-[#0F172A] tabular-nums' }, calTitle),
                h('button', {
                  type: 'button',
                  onClick: function () { shiftCalendar(1); },
                  className: 'flex h-7 w-7 items-center justify-center rounded-full text-[13px] text-[#475569] hover:bg-white hover:text-[#0F172A] transition-colors'
                }, '›')
              ),
              h('button', {
                type: 'button',
                onClick: function () { setAnchorDate(new Date()); },
                className: 'h-7 rounded-full border border-[#E2E8F4] bg-white px-3 text-[11.5px] font-medium text-[#475569] hover:border-[#0022AB]/35 hover:text-[#0022AB] transition-colors'
              }, tr('Today', '今天')),
              h('div', { className: 'inline-flex items-center rounded-full bg-[#F1F5FB] p-0.5' },
                h('button', {
                  type: 'button',
                  onClick: function () { setCalMode('month'); },
                  className: 'rounded-full px-2.5 py-1 text-[11.5px] transition-all ' + (calMode === 'month' ? 'bg-white font-semibold text-[#0022AB] shadow-[0_1px_4px_rgba(15,23,42,0.08)]' : 'font-medium text-[#64748B] hover:text-[#0F172A]')
                }, tr('Month', '月')),
                h('button', {
                  type: 'button',
                  onClick: function () { setCalMode('week'); },
                  className: 'rounded-full px-2.5 py-1 text-[11.5px] transition-all ' + (calMode === 'week' ? 'bg-white font-semibold text-[#0022AB] shadow-[0_1px_4px_rgba(15,23,42,0.08)]' : 'font-medium text-[#64748B] hover:text-[#0F172A]')
                }, tr('Week', '周'))
              )
            ),
            h('div', { className: 'flex flex-wrap items-center gap-1.5' },
              [
                { key: 'release', label: tr('Live', '上线'), dot: '#059669', activeBg: '#ECFDF5', activeBorder: '#A7F3D0', activeText: '#047857' },
                { key: 'uat', label: 'UAT', dot: '#0D9488', activeBg: '#F0FDFA', activeBorder: '#99F6E4', activeText: '#0F766E' },
                { key: 'sit', label: 'SIT', dot: '#D97706', activeBg: '#FFFBEB', activeBorder: '#FDE68A', activeText: '#B45309' },
                { key: 'dev', label: 'DEV', dot: '#EA580C', activeBg: '#FFF7ED', activeBorder: '#FED7AA', activeText: '#C2410C' },
                { key: 'dispatch', label: tr('Dispatch', '需求下发'), dot: '#6366F1', activeBg: '#EEF2FF', activeBorder: '#C7D2FE', activeText: '#4338CA' }
              ].map(function (opt) {
                var on = Boolean(visibleTypes[opt.key]);
                return h('button', {
                  key: opt.key,
                  type: 'button',
                  onClick: function () { toggleEventType(opt.key); },
                  style: on
                    ? { backgroundColor: opt.activeBg, borderColor: opt.activeBorder, color: opt.activeText }
                    : undefined,
                  className: 'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-all cursor-pointer ' +
                    (on ? '' : 'border-[#E2E8F4] bg-white text-[#94A3B8] hover:text-[#475569]')
                },
                  h('span', {
                    className: 'h-1.5 w-1.5 rounded-full',
                    style: { backgroundColor: on ? opt.dot : '#CBD5E1' }
                  }),
                  opt.label
                );
              })
            )
          ),

          // Weekday Header
          h('div', { className: 'grid grid-cols-7 border-b border-[#EEF2F8] bg-[#F8FAFD]' },
            WEEKDAYS.map(function (wd, idx) {
              return h('div', {
                key: wd,
                className: 'py-2 text-center text-[11px] font-semibold ' + (idx >= 5 ? 'text-[#94A3B8]' : 'text-[#475569]')
              }, wd);
            })
          ),

          // Calendar Grid
          h('div', { className: 'grid grid-cols-7 divide-x divide-y divide-[#EEF2F8]' },
            calendarDays.map(function (cell) {
              var isToday = cell.ymd === todayStr;
              var dayReleases = visibleTypes.release ? (launchByDate[cell.ymd] || []) : [];
              var dayUatVersions = visibleTypes.uat ? (acceptByDate[cell.ymd] || []) : [];
              var dayUatDemands = visibleTypes.uat ? (demandEventsByDate.standaloneUatMap[cell.ymd] || []) : [];
              var daySitVersions = visibleTypes.sit ? (sitByDate[cell.ymd] || []) : [];
              var daySits = visibleTypes.sit ? (demandEventsByDate.sitMap[cell.ymd] || []) : [];
              var dayDevVersions = visibleTypes.dev ? (devByDate[cell.ymd] || []) : [];
              var dayDevs = visibleTypes.dev ? (demandEventsByDate.devMap[cell.ymd] || []) : [];
              var dayDispatchVersions = visibleTypes.dispatch ? (dispatchByDate[cell.ymd] || []) : [];
              var dayDispatches = visibleTypes.dispatch ? (demandEventsByDate.dispatchMap[cell.ymd] || []) : [];
              var totalDayEvents = dayReleases.length + dayUatVersions.length + dayUatDemands.length + daySitVersions.length + daySits.length + dayDevVersions.length + dayDevs.length + dayDispatchVersions.length + dayDispatches.length;

              return h('div', {
                key: cell.ymd,
                className: 'flex flex-col p-2 transition-colors ' +
                  (calMode === 'week' ? 'min-h-[380px]' : 'min-h-[118px]') + ' ' +
                  (cell.inCurrentMonth ? 'bg-white' : 'bg-[#FAFBFD]')
              },
                h('div', { className: 'mb-1.5 flex items-center justify-between' },
                  h('span', {
                    className: 'inline-flex h-6 min-w-[24px] items-center justify-center rounded-full px-1 text-[11.5px] font-semibold tabular-nums ' +
                      (isToday
                        ? 'bg-[#0022AB] text-white shadow-[0_2px_6px_rgba(0,34,171,0.28)]'
                        : cell.inCurrentMonth ? 'text-[#334155]' : 'text-[#CBD5E1]')
                  }, calMode === 'week' ? (cell.monthNum + '/' + cell.dayNum) : cell.dayNum),
                  totalDayEvents > 0 && h('span', { className: 'text-[10px] font-medium text-[#94A3B8] tabular-nums' },
                    dayReleases.length > 0 && totalDayEvents === dayReleases.length
                      ? (dayReleases.length + ' rel')
                      : (totalDayEvents + ' evt')
                  )
                ),

                (function () {
                  var isCompact = calMode === 'month' && totalDayEvents >= 2;
                  return h('div', { className: 'flex flex-col ' + (isCompact ? 'gap-1' : 'gap-1.5') },
                    dayReleases.map(function (v) {
                      var selected = selectedVersion && selectedVersion.versionKey === v.versionKey;
                      var vSt = getStatusStyle(v.status === '已取消' ? '已取消' : '已上线');
                      var sysMeta = getSystemMeta(v.system);
                      var summaryText = getVersionDisplaySummary(v);
                      var isGen = Boolean(generatingKeys[v.versionKey]);

                      return h('button', {
                        key: 'rel-' + v.versionKey,
                        type: 'button',
                        onClick: function () { setSelectedKey(v.versionKey); },
                        style: {
                          backgroundColor: selected ? vSt.bg : vSt.cardBg,
                          borderColor: selected ? vSt.dot : vSt.cardBorder,
                          borderLeftWidth: '3px',
                          borderLeftColor: vSt.dot,
                          boxShadow: selected ? ('0 4px 12px ' + vSt.dot + '1F') : '0 1px 2px rgba(15,23,42,0.03)'
                        },
                        className: 'w-full rounded-[9px] border text-left transition-all cursor-pointer hover:shadow-sm ' +
                          (isCompact ? 'py-1.5 pl-2 pr-1.5' : 'py-2 pl-2.5 pr-2')
                      },
                        h('div', { className: 'flex items-center justify-between gap-1' },
                          h('div', { className: 'flex min-w-0 items-center gap-1' },
                            h('span', { className: 'h-1.5 w-1.5 shrink-0 rounded-full', style: { backgroundColor: vSt.dot } }),
                            h('span', {
                              title: v.displayName,
                              className: 'truncate font-bold text-[#0F172A] tabular-nums ' + (isCompact ? 'text-[11px]' : 'text-[11.5px]')
                            }, v.displayName)
                          ),
                          h('div', { className: 'flex shrink-0 items-center gap-1' },
                            v.blockers.length > 0 && h('span', {
                              title: v.blockers.length + ' blocker(s)',
                              className: 'h-1.5 w-1.5 rounded-full bg-[#EA580C]'
                            }),
                            h('span', {
                              title: v.status === '已取消' ? 'Canceled' : 'Live / Release',
                              className: 'text-[9.5px] font-semibold',
                              style: { color: v.status === '已取消' ? '#64748B' : '#047857' }
                            }, v.status === '已取消' ? 'Cancel' : 'Live')
                          )
                        ),
                        h('div', {
                          className: (isCompact
                            ? 'mt-0.5 truncate text-[10px] leading-snug text-[#64748B]'
                            : ('mt-1 text-[10.5px] leading-snug text-[#475569] ' + (calMode === 'week' ? 'line-clamp-4' : 'line-clamp-2'))),
                          title: summaryText
                        }, isGen ? 'Summarizing...' : summaryText)
                      );
                    }),

                    // UAT chips (version-level)
                    dayUatVersions.map(function (v) {
                      var selected = selectedVersion && selectedVersion.versionKey === v.versionKey;
                      return h('button', {
                        key: 'uat-v-' + v.versionKey,
                        type: 'button',
                        title: 'UAT · ' + v.displayName,
                        onClick: function () { setSelectedKey(v.versionKey); },
                        className: 'flex w-full items-center gap-1.5 rounded-[7px] border px-2 py-1 text-left text-[10.5px] transition-all cursor-pointer ' +
                          (selected
                            ? 'border-[#0D9488] bg-[#CCFBF1]/80 text-[#0F766E] font-semibold'
                            : 'border-[#99F6E4] bg-[#F0FDFA] text-[#0F766E] hover:border-[#0D9488]')
                      },
                        h('span', { className: 'shrink-0 rounded bg-[#0D9488] px-1 py-0.2 text-[9px] font-bold text-white leading-tight' }, 'UAT'),
                        h('span', { className: 'truncate font-medium tabular-nums' }, v.displayName)
                      );
                    }),

                    // UAT chips (standalone unversioned demands)
                    dayUatDemands.map(function (d) {
                      return h('button', {
                        key: 'uat-d-' + d.id,
                        type: 'button',
                        title: 'UAT · ' + d.title,
                        onClick: function () { onOpenDemand(d.item); },
                        className: 'flex w-full items-center gap-1.5 rounded-[7px] border border-[#99F6E4] bg-[#F0FDFA] px-2 py-1 text-left text-[10.5px] text-[#0F766E] hover:border-[#0D9488] transition-all cursor-pointer'
                      },
                        h('span', { className: 'shrink-0 rounded bg-[#0D9488] px-1 py-0.2 text-[9px] font-bold text-white leading-tight' }, 'UAT'),
                        h('span', { className: 'truncate font-medium' }, d.title)
                      );
                    }),

                    // SIT chips (version-level)
                    daySitVersions.map(function (v) {
                      var selected = selectedVersion && selectedVersion.versionKey === v.versionKey;
                      return h('button', {
                        key: 'sit-v-' + v.versionKey,
                        type: 'button',
                        title: 'SIT · ' + v.displayName,
                        onClick: function () { setSelectedKey(v.versionKey); },
                        className: 'flex w-full items-center gap-1.5 rounded-[7px] border px-2 py-1 text-left text-[10.5px] transition-all cursor-pointer ' +
                          (selected
                            ? 'border-[#D97706] bg-[#FEF3C7] text-[#B45309] font-semibold'
                            : 'border-[#FDE68A] bg-[#FFFBEB] text-[#B45309] hover:border-[#D97706]')
                      },
                        h('span', { className: 'shrink-0 rounded bg-[#D97706] px-1 py-0.2 text-[9px] font-bold text-white leading-tight' }, 'SIT'),
                        h('span', { className: 'truncate font-medium tabular-nums' }, v.displayName)
                      );
                    }),

                    // SIT chips (standalone unversioned demands)
                    daySits.map(function (d) {
                      return h('button', {
                        key: 'sit-' + d.id,
                        type: 'button',
                        title: 'SIT · ' + d.title,
                        onClick: function () { onOpenDemand(d.item); },
                        className: 'flex w-full items-center gap-1.5 rounded-[7px] border border-[#FDE68A] bg-[#FFFBEB] px-2 py-1 text-left text-[10.5px] text-[#B45309] hover:border-[#D97706] transition-all cursor-pointer'
                      },
                        h('span', { className: 'shrink-0 rounded bg-[#D97706] px-1 py-0.2 text-[9px] font-bold text-white leading-tight' }, 'SIT'),
                        h('span', { className: 'truncate font-medium' }, d.title)
                      );
                    }),

                    // DEV chips (version-level)
                    dayDevVersions.map(function (v) {
                      var selected = selectedVersion && selectedVersion.versionKey === v.versionKey;
                      return h('button', {
                        key: 'dev-v-' + v.versionKey,
                        type: 'button',
                        title: 'DEV · ' + v.displayName,
                        onClick: function () { setSelectedKey(v.versionKey); },
                        className: 'flex w-full items-center gap-1.5 rounded-[7px] border px-2 py-1 text-left text-[10.5px] transition-all cursor-pointer ' +
                          (selected
                            ? 'border-[#EA580C] bg-[#FFEDD5] text-[#C2410C] font-semibold'
                            : 'border-[#FED7AA] bg-[#FFF7ED] text-[#C2410C] hover:border-[#EA580C]')
                      },
                        h('span', { className: 'shrink-0 rounded bg-[#EA580C] px-1 py-0.2 text-[9px] font-bold text-white leading-tight' }, 'DEV'),
                        h('span', { className: 'truncate font-medium tabular-nums' }, v.displayName)
                      );
                    }),

                    // DEV chips (standalone unversioned demands)
                    dayDevs.map(function (d) {
                      return h('button', {
                        key: 'dev-' + d.id,
                        type: 'button',
                        title: 'DEV · ' + d.title,
                        onClick: function () { onOpenDemand(d.item); },
                        className: 'flex w-full items-center gap-1.5 rounded-[7px] border border-[#FED7AA] bg-[#FFF7ED] px-2 py-1 text-left text-[10.5px] text-[#C2410C] hover:border-[#EA580C] transition-all cursor-pointer'
                      },
                        h('span', { className: 'shrink-0 rounded bg-[#EA580C] px-1 py-0.2 text-[9px] font-bold text-white leading-tight' }, 'DEV'),
                        h('span', { className: 'truncate font-medium' }, d.title)
                      );
                    }),

                    // Dispatch chips (version-level)
                    dayDispatchVersions.map(function (v) {
                      var selected = selectedVersion && selectedVersion.versionKey === v.versionKey;
                      return h('button', {
                        key: 'disp-v-' + v.versionKey,
                        type: 'button',
                        title: tr('Dispatch', '需求下发') + ' · ' + v.displayName,
                        onClick: function () { setSelectedKey(v.versionKey); },
                        className: 'flex w-full items-center gap-1.5 rounded-[7px] border px-2 py-1 text-left text-[10.5px] transition-all cursor-pointer ' +
                          (selected
                            ? 'border-[#6366F1] bg-[#E0E7FF] text-[#4338CA] font-semibold'
                            : 'border-[#C7D2FE] bg-[#EEF2FF] text-[#4338CA] hover:border-[#6366F1]')
                      },
                        h('span', { className: 'shrink-0 rounded bg-[#6366F1] px-1 py-0.2 text-[9px] font-bold text-white leading-tight' }, tr('PRD', '下发')),
                        h('span', { className: 'truncate font-medium tabular-nums' }, v.displayName)
                      );
                    }),

                    // Dispatch chips (standalone unversioned demands)
                    dayDispatches.map(function (d) {
                      return h('button', {
                        key: 'disp-' + d.id,
                        type: 'button',
                        title: tr('Dispatch', '需求下发') + ' · ' + d.title,
                        onClick: function () { onOpenDemand(d.item); },
                        className: 'flex w-full items-center gap-1.5 rounded-[7px] border border-[#C7D2FE] bg-[#EEF2FF] px-2 py-1 text-left text-[10.5px] text-[#4338CA] hover:border-[#6366F1] transition-all cursor-pointer'
                      },
                        h('span', { className: 'shrink-0 rounded bg-[#6366F1] px-1 py-0.2 text-[9px] font-bold text-white leading-tight' }, tr('PRD', '下发')),
                        h('span', { className: 'truncate font-medium' }, d.title)
                      );
                    })
                  );
                })()
              );
            })
          ),

          // Undated versions strip
          undatedVersions.length > 0 && h('div', {
            className: 'flex flex-wrap items-center gap-2 border-t border-[#EEF2F8] bg-[#F8FAFD] px-4 py-2.5'
          },
            h('span', { className: 'text-[11px] font-semibold text-[#64748B]' }, 'Date TBD:'),
            undatedVersions.map(function (v) {
              var selected = selectedVersion && selectedVersion.versionKey === v.versionKey;
              var vSt = getStatusStyle(v.status);
              return h('button', {
                key: v.versionKey,
                type: 'button',
                onClick: function () { setSelectedKey(v.versionKey); },
                style: {
                  backgroundColor: selected ? vSt.bg : '#FFFFFF',
                  borderColor: selected ? vSt.dot : vSt.cardBorder,
                  boxShadow: selected ? ('0 2px 8px ' + vSt.dot + '20') : undefined
                },
                className: 'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold text-[#0F172A] transition-all'
              },
                h('span', { className: 'h-1.5 w-1.5 rounded-full', style: { backgroundColor: vSt.dot } }),
                h('span', null, v.displayName),
                h('span', { className: 'max-w-[140px] truncate font-normal text-[#64748B]' }, getVersionDisplaySummary(v))
              );
            })
          )
        ),

        // Right 1/4: Inspector
        h('aside', {
          className: 'sticky top-[74px] overflow-hidden rounded-[18px] border border-[#DFE6F3] bg-white shadow-[0_4px_18px_rgba(15,23,42,0.04)]'
        },
          !selectedVersion
            ? h('div', { className: 'px-5 py-14 text-center space-y-2' },
                h('div', { className: 'text-[13px] font-semibold text-[#334155]' }, 'No releases yet'),
                h('p', { className: 'text-[11.5px] text-[#94A3B8]' }, 'Click "+ New Release" or assign a version to specs in Backlog')
              )
            : (function () {
                var v = selectedVersion;
                var sysMeta = getSystemMeta(v.system);
                var stStyle = getStatusStyle(v.status);
                var summaryText = getVersionDisplaySummary(v);
                var isGen = Boolean(generatingKeys[v.versionKey]);

                return h('div', { className: 'flex flex-col' },
                  h('div', { className: 'border-b border-[#EEF2F8] px-4 py-3.5 space-y-2.5' },
                    h('div', { className: 'flex items-start justify-between gap-2' },
                      h('div', { className: 'flex flex-wrap items-center gap-1.5' },
                        h('h2', { className: 'text-[17px] font-bold tracking-[-0.02em] text-[#0F172A] tabular-nums' }, v.displayName)
                      ),
                      h('button', {
                        type: 'button',
                        onClick: function () {
                          setEditingTarget(v);
                          setEditorOpen(true);
                        },
                        className: 'shrink-0 rounded-full border border-[#DCE4F2] bg-white px-2.5 py-0.5 text-[11px] font-semibold text-[#475569] hover:border-[#0022AB]/40 hover:text-[#0022AB] transition-colors'
                      }, 'Edit')
                    ),

                    // Status selector (KorinSelect popover below trigger)
                    h('div', { className: 'flex items-center justify-between gap-2' },
                      h(window.KorinSelect, {
                        value: v.status,
                        options: STATUS_OPTIONS.map(function (opt) {
                          var sMeta = getStatusStyle(opt);
                          return { value: opt, label: trStatus(opt), dot: sMeta.dot || sMeta.color };
                        }),
                        onChange: function (nextSt) {
                          onUpdateVersionStatus(v, nextSt);
                          showToast('Updated ' + v.displayName + (v.totalCount ? (' & ' + v.totalCount + ' specs') : '') + ' to ' + trStatus(nextSt));
                        },
                        menuMinWidth: 140,
                        className: 'h-[25px] rounded-full border px-2.5 text-[11px] font-semibold outline-none cursor-pointer',
                        style: { backgroundColor: stStyle.bg, color: stStyle.color, borderColor: stStyle.border }
                      }),
                      h('span', { className: 'text-[11px] font-semibold text-[#0022AB] tabular-nums' },
                        v.doneCount + ' / ' + v.totalCount + ' Live (' + v.pct + '%)'
                      )
                    ),

                    h('div', { className: 'h-1.5 w-full overflow-hidden rounded-full bg-[#EEF2F8]' },
                      h('div', {
                        className: 'h-full rounded-full transition-all',
                        style: { width: v.pct + '%', backgroundColor: stStyle.dot }
                      })
                    )
                  ),

                  // AI Summary + Dates + Blockers
                  h('div', { className: 'space-y-3 border-b border-[#EEF2F8] px-4 py-3.5' },
                    h('div', { className: 'rounded-[12px] border border-[#DCE6FF] bg-[#F5F8FF] p-3' },
                      h('div', { className: 'mb-1 flex items-center justify-between gap-2' },
                        h('span', { className: 'text-[11px] font-semibold text-[#0022AB]' }, '✨ AI Release Summary'),
                        v.linkedDemands.length > 0 && h('button', {
                          type: 'button',
                          disabled: isGen,
                          onClick: function () { triggerSummaryForVersion(v, true); },
                          className: 'text-[10.5px] font-medium text-[#64748B] hover:text-[#0022AB] disabled:opacity-45'
                        }, isGen ? 'Generating...' : 'Refresh')
                      ),
                      h('p', { className: 'text-[12px] leading-relaxed text-[#1E293B]' },
                        isGen ? 'Summarizing linked specs...' : summaryText
                      )
                    ),

                    h('div', { className: 'space-y-2' },
                      h('div', { className: 'grid grid-cols-2 gap-2' },
                        h('div', { className: 'rounded-[10px] border border-[#EEF2F8] bg-[#F8FAFD] px-2.5 py-2' },
                          h('div', { className: 'text-[10.5px] text-[#94A3B8]' }, tr('Dispatch Date', '需求下发')),
                          h(window.KorinDateInput, {
                            value: v.dispatchDate || '',
                            placeholder: 'TBD',
                            onChange: function (val) {
                              var target = v.record || {
                                isVirtual: true,
                                system: v.system,
                                displayName: v.displayName,
                                versionNo: v.versionNo,
                                status: v.status,
                                dispatchDate: v.dispatchDate,
                                devDate: v.devDate,
                                sitDate: v.sitDate,
                                acceptanceDate: v.acceptanceDate,
                                launchDate: v.launchDate,
                                linkedDemandIds: (v.linkedDemands || []).map(function (d) { return d.id; })
                              };
                              onUpdateVersionDates(target, { dispatchDate: val, dispatchManual: true });
                            },
                            showIcon: true,
                            className: 'mt-1 h-[26px] w-full rounded-[7px] border border-[#E2E8F4] bg-white px-2 text-[11.5px] hover:border-[#93B4F8]',
                            valueClassName: 'font-semibold text-[#334155]'
                          })
                        ),
                        h('div', { className: 'rounded-[10px] border border-[#EEF2F8] bg-[#F8FAFD] px-2.5 py-2' },
                          h('div', { className: 'text-[10.5px] text-[#94A3B8]' }, tr('Release Date', '上线时间')),
                          h(window.KorinDateInput, {
                            value: v.launchDate || '',
                            placeholder: 'TBD',
                            onChange: function (val) {
                              var target = v.record || {
                                isVirtual: true,
                                system: v.system,
                                displayName: v.displayName,
                                versionNo: v.versionNo,
                                status: v.status,
                                dispatchDate: v.dispatchDate,
                                devDate: v.devDate,
                                sitDate: v.sitDate,
                                acceptanceDate: v.acceptanceDate,
                                launchDate: v.launchDate,
                                linkedDemandIds: (v.linkedDemands || []).map(function (d) { return d.id; })
                              };
                              onUpdateVersionDates(target, { launchDate: val, launchManual: true });
                            },
                            showIcon: true,
                            className: 'mt-1 h-[26px] w-full rounded-[7px] border border-[#D4E1FC] bg-white px-2 text-[11.5px] hover:border-[#6B93F5]',
                            valueClassName: 'font-bold text-[#0022AB]'
                          })
                        )
                      ),
                      h('div', { className: 'grid grid-cols-3 gap-1.5' },
                        h('div', { className: 'rounded-[10px] border border-[#EEF2F8] bg-[#F8FAFD] px-2 py-1.5' },
                          h('div', { className: 'text-[10px] text-[#94A3B8]' }, 'DEV'),
                          h(window.KorinDateInput, {
                            value: v.devDate || '',
                            placeholder: 'TBD',
                            onChange: function (val) {
                              var target = v.record || {
                                isVirtual: true,
                                system: v.system,
                                displayName: v.displayName,
                                versionNo: v.versionNo,
                                status: v.status,
                                dispatchDate: v.dispatchDate,
                                devDate: v.devDate,
                                sitDate: v.sitDate,
                                acceptanceDate: v.acceptanceDate,
                                launchDate: v.launchDate,
                                linkedDemandIds: (v.linkedDemands || []).map(function (d) { return d.id; })
                              };
                              onUpdateVersionDates(target, { devDate: val, devManual: true });
                            },
                            showIcon: false,
                            className: 'mt-0.5 h-[24px] w-full rounded-[6px] border border-[#E2E8F4] bg-white px-1.5 text-[11px] hover:border-[#93B4F8]',
                            valueClassName: 'font-semibold text-[#334155]'
                          })
                        ),
                        h('div', { className: 'rounded-[10px] border border-[#EEF2F8] bg-[#F8FAFD] px-2 py-1.5' },
                          h('div', { className: 'text-[10px] text-[#94A3B8]' }, 'SIT'),
                          h(window.KorinDateInput, {
                            value: v.sitDate || '',
                            placeholder: 'TBD',
                            onChange: function (val) {
                              var target = v.record || {
                                isVirtual: true,
                                system: v.system,
                                displayName: v.displayName,
                                versionNo: v.versionNo,
                                status: v.status,
                                dispatchDate: v.dispatchDate,
                                devDate: v.devDate,
                                sitDate: v.sitDate,
                                acceptanceDate: v.acceptanceDate,
                                launchDate: v.launchDate,
                                linkedDemandIds: (v.linkedDemands || []).map(function (d) { return d.id; })
                              };
                              onUpdateVersionDates(target, { sitDate: val, sitManual: true });
                            },
                            showIcon: false,
                            className: 'mt-0.5 h-[24px] w-full rounded-[6px] border border-[#E2E8F4] bg-white px-1.5 text-[11px] hover:border-[#93B4F8]',
                            valueClassName: 'font-semibold text-[#334155]'
                          })
                        ),
                        h('div', { className: 'rounded-[10px] border border-[#EEF2F8] bg-[#F8FAFD] px-2 py-1.5' },
                          h('div', { className: 'text-[10px] text-[#94A3B8]' }, 'UAT'),
                          h(window.KorinDateInput, {
                            value: v.acceptanceDate || '',
                            placeholder: 'TBD',
                            onChange: function (val) {
                              var target = v.record || {
                                isVirtual: true,
                                system: v.system,
                                displayName: v.displayName,
                                versionNo: v.versionNo,
                                status: v.status,
                                dispatchDate: v.dispatchDate,
                                devDate: v.devDate,
                                sitDate: v.sitDate,
                                acceptanceDate: v.acceptanceDate,
                                launchDate: v.launchDate,
                                linkedDemandIds: (v.linkedDemands || []).map(function (d) { return d.id; })
                              };
                              onUpdateVersionDates(target, { acceptanceDate: val, uatManual: true });
                            },
                            showIcon: false,
                            className: 'mt-0.5 h-[24px] w-full rounded-[6px] border border-[#E2E8F4] bg-white px-1.5 text-[11px] hover:border-[#93B4F8]',
                            valueClassName: 'font-semibold text-[#334155]'
                          })
                        )
                      )
                    ),

                    v.notifyParties && v.notifyParties.length > 0 && h('div', { className: 'rounded-[10px] border border-[#DCE6FF] bg-[#F8FAFF] px-3 py-2 space-y-1.5' },
                      h('div', { className: 'text-[10.5px] font-semibold text-[#475569]' }, 'Stakeholders to Notify'),
                      h('div', { className: 'flex flex-wrap gap-1.5' },
                        v.notifyParties.map(function (party) {
                          return h('span', {
                            key: party,
                            className: 'inline-flex items-center rounded-full border border-[#C7D7FE] bg-[#EEF3FE] px-2 py-0.5 text-[10.5px] font-semibold text-[#0022AB]'
                          }, party);
                        })
                      )
                    ),

                    v.blockers.length > 0 && h('div', { className: 'rounded-[10px] border border-[#FED7AA] bg-[#FFF7ED] px-3 py-2 space-y-1' },
                      h('div', { className: 'text-[11px] font-bold text-[#C2410C]' }, '⚠ ' + v.blockers.length + ' Blocker(s)'),
                      v.blockers.map(function (b) {
                        return h('div', { key: b.id, className: 'text-[11px] leading-snug text-[#9A3412]' },
                          h('span', { className: 'font-semibold' }, b.title + ': '),
                          b.remark
                        );
                      })
                    )
                  ),

                  // Linked Specs
                  h('div', { className: 'px-4 py-3' },
                    h('div', { className: 'mb-2 flex items-center justify-between' },
                      h('span', { className: 'text-[11.5px] font-semibold text-[#475569]' }, 'Included Specs (' + v.linkedDemands.length + ')')
                    ),
                    v.linkedDemands.length === 0
                      ? h('div', { className: 'rounded-[10px] border border-dashed border-[#DCE4F2] py-6 text-center text-[11.5px] text-[#94A3B8]' }, 'No linked specs yet')
                      : h('div', { className: 'max-h-[34vh] overflow-y-auto divide-y divide-[#F1F5FB] pr-1' },
                          v.linkedDemands.map(function (d) {
                            var dSt = getStatusStyle(d.status);
                            return h('button', {
                              key: d.id,
                              type: 'button',
                              onClick: function () { onOpenDemandDetail(d.item); },
                              className: 'group flex w-full flex-col gap-1 py-2 text-left transition-colors hover:bg-[#F8FAFD] rounded-[8px] px-1.5 -mx-1.5'
                            },
                              h('div', { className: 'flex items-start justify-between gap-2' },
                                h('span', { className: 'text-[12px] font-semibold text-[#0F172A] group-hover:text-[#0022AB] leading-snug' }, d.title),
                                h('span', {
                                  className: 'shrink-0 rounded-full border px-1.5 py-0.5 text-[9.5px] font-semibold',
                                  style: { backgroundColor: dSt.bg, color: dSt.color, borderColor: dSt.border }
                                }, trStatus(d.status))
                              ),
                              h('div', { className: 'flex flex-wrap items-center gap-1.5 text-[10.5px] text-[#94A3B8]' },
                                h('span', { className: 'font-semibold text-[#64748B]' }, d.priority),
                                d.businessSides && d.businessSides.length > 0 && d.businessSides.map(function (side) {
                                  return h('span', {
                                    key: 'ds-' + side,
                                    className: 'rounded-full bg-[#EEF3FE] px-1.5 py-0.5 text-[9.5px] font-semibold text-[#0022AB]'
                                  }, side);
                                }),
                                d.moduleText && h('span', { className: 'truncate' }, '· ' + d.moduleText.replace(/^中台\s*[-—–]\s*/, '')),
                                d.hasBlocker && h('span', { className: 'shrink-0 font-semibold text-[#EA580C]' }, '· Blocker')
                              )
                            );
                          })
                        )
                  ),

                  // Bottom action buttons
                  h('div', { className: 'border-t border-[#EEF2F8] bg-[#F8FAFD] px-4 py-3 space-y-2' },
                    h('button', {
                      type: 'button',
                      disabled: exporting,
                      onClick: function () { setReleasePackOpen(true); },
                      className: 'w-full rounded-full bg-[#0022AB] hover:bg-[#00187A] py-2 text-[12px] font-semibold text-white shadow-[0_4px_12px_rgba(0,34,171,0.2)] disabled:opacity-50 transition-all'
                    }, 'Release Pack & Docs'),
                    h('button', {
                      type: 'button',
                      onClick: function () { setWecomNotifyOpen(true); },
                      className: 'w-full rounded-full border border-[#C7D7FE] bg-white hover:bg-[#EEF3FE] py-1.5 text-[12px] font-semibold text-[#0022AB] transition-all'
                    }, 'Notify Business')
                  )
                );
              })()
        )
      ),

      // Version Editor Modal
      window.VersionEditorModal && h(window.VersionEditorModal, {
        open: editorOpen,
        editingVersion: editingTarget,
        defaultSystem: activeSystem || '智链平台',
        items: items,
        versionRecords: versionRecords,
        onClose: function () { setEditorOpen(false); },
        onSave: function (payload) {
          onSaveVersion(payload);
          var nextKey = (payload.system || '智链平台') + '::' + extractPureVersion(payload.versionNo);
          setSelectedKey(nextKey);
          if (payload.launchDate) {
            var dp = payload.launchDate.split('-');
            if (dp.length === 3) setAnchorDate(new Date(Number(dp[0]), Number(dp[1]) - 1, Number(dp[2])));
          }
          showToast('Saved release ' + payload.versionNo + ' (' + (payload.linkedDemandIds || []).length + ' specs)');
        },
        onDelete: function (rec) {
          onDeleteVersion(rec);
          setSelectedKey('');
          showToast('Release deleted; linked specs returned to Backlog');
        }
      }),

      // 发版资料弹窗（OA 影响范围/发版内容复制 + 三件套单下/打包下载）
      window.ReleasePackModal && h(window.ReleasePackModal, {
        open: releasePackOpen,
        version: selectedVersion,
        onClose: function () { setReleasePackOpen(false); },
        onToast: showToast
      }),

      // 推送通知至业务端弹窗（企微群 Webhook）
      window.WecomNotifyModal && h(window.WecomNotifyModal, {
        open: wecomNotifyOpen,
        version: selectedVersion,
        onClose: function () { setWecomNotifyOpen(false); },
        onToast: showToast
      })
    );
  }

  window.ReleasesCalendarView = ReleasesCalendarView;
})();
