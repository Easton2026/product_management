(function () {
  var React = window.React;
  var ReactDOM = window.ReactDOM;
  if (!React || !ReactDOM) return;
  var h = React.createElement;
  var useState = React.useState;
  var useEffect = React.useEffect;
  var useMemo = React.useMemo;
  var useRef = React.useRef;

  var WEEKDAYS_EN = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  var WEEKDAYS_ZH = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
  var MONTHS_EN = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var MONTHS_FULL_EN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  function tr(en, zh) {
    return (window.KorinI18n && window.KorinI18n.isZh()) ? zh : en;
  }

  var QUADRANT_SHORT_META = {
    urgent_important: { short: 'Q1', label: 'Urgent & Important', bg: '#FFF1F2', color: '#BE123C', border: '#FECDD3' },
    important_not_urgent: { short: 'Q2', label: 'Important', bg: '#EEF3FE', color: '#0022AB', border: '#C7D7FE' },
    urgent_not_important: { short: 'Q3', label: 'Urgent', bg: '#FFFBEB', color: '#B45309', border: '#FDE68A' },
    not_urgent_not_important: { short: 'Q4', label: 'General', bg: '#F1F5F9', color: '#475569', border: '#CBD5E1' }
  };

  function pad2(n) {
    return n < 10 ? '0' + n : '' + n;
  }

  function formatDateKey(d) {
    return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
  }

  function parseDateKey(str) {
    var m = String(str || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (!m) return null;
    return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]), 12, 0, 0);
  }

  function diffDays(dateStrA, dateStrB) {
    var a = parseDateKey(dateStrA);
    var b = parseDateKey(dateStrB);
    if (!a || !b) return 999;
    return Math.round((a.getTime() - b.getTime()) / (24 * 3600 * 1000));
  }

  function getIsoWeekInfo(dateObj) {
    var d = new Date(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate(), 12, 0, 0);
    var day = (d.getDay() + 6) % 7;
    var monday = new Date(d.getTime());
    monday.setDate(d.getDate() - day);
    var sunday = new Date(monday.getTime());
    sunday.setDate(monday.getDate() + 6);

    var thursday = new Date(monday.getTime());
    thursday.setDate(monday.getDate() + 3);
    var isoYear = thursday.getFullYear();
    var jan4 = new Date(isoYear, 0, 4, 12, 0, 0);
    var jan4Day = (jan4.getDay() + 6) % 7;
    var week1Mon = new Date(jan4.getTime());
    week1Mon.setDate(jan4.getDate() - jan4Day);
    var weekNo = 1 + Math.round((monday.getTime() - week1Mon.getTime()) / (7 * 24 * 3600 * 1000));

    return {
      weekKey: isoYear + '-W' + pad2(weekNo),
      weekNo: weekNo,
      weekStart: formatDateKey(monday),
      weekEnd: formatDateKey(sunday)
    };
  }

  function normalizeSystem(raw) {
    var s = String(raw || '').trim();
    if (!s) return '';
    if (s.indexOf('智链') >= 0 || s.indexOf('智驱') >= 0 || /ichain/i.test(s)) return '智链平台';
    if (s.indexOf('业务中台') >= 0 || /biz/i.test(s)) return '业务中台';
    if (s.indexOf('技术中台') >= 0 || /tech/i.test(s)) return '技术中台';
    return s;
  }

  function shortSystemLabel(sys) {
    if (window.KorinSystems) return window.KorinSystems.getSystemMeta(sys).label;
    if (sys === '智链平台') return 'IChain';
    if (sys === '业务中台') return 'Biz';
    if (sys === '技术中台') return 'Tech';
    return sys || '';
  }

  function isDemandItem(item) {
    if (!item) return false;
    var sys = normalizeSystem((item.demand_fields && item.demand_fields.system) || item.tags || '');
    if (window.KorinSystems) return window.KorinSystems.isDemandSystem(sys);
    return sys === '智链平台' || sys === '业务中台' || sys === '技术中台';
  }

  function isClosedDemand(item) {
    var df = (item && item.demand_fields) || {};
    var st = String(df.status || (item && item.status) || '').trim();
    return st === '已上线' || st === '已取消' || st === '已完成' || st === '已发布';
  }

  function cleanText(val) {
    return String(val || '')
      .replace(/<[^>]+>/g, ' ')
      .replace(/&nbsp;/gi, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function extractBlockerText(item) {
    if (!item) return '';
    var df = item.demand_fields || {};
    var remark = cleanText(df.wecom_remark || df.blocker || '');
    return remark && remark !== '—' ? remark : '';
  }

  function isLocalTaskId(id) {
    return String(id || '').indexOf('lt_') === 0;
  }

  function getTaskBlockNote(t) {
    if (!t || !Array.isArray(t.blockedReasons)) return '';
    return t.blockedReasons.map(function (r) {
      var raw = String(r || '').trim();
      var s = raw.toLowerCase();
      if (s === 'confirm') return tr('Awaiting Confirm', '待确认');
      if (s === 'approval') return tr('Awaiting Approval', '待审批');
      return raw;
    }).filter(Boolean).join(tr('; ', '；'));
  }

  function isWaitingTask(t) {
    if (!t || t.status === 'done') return false;
    var hasWaitingNote = t.blockerType !== 'blocker' && Boolean(getTaskBlockNote(t));
    return hasWaitingNote;
  }

  function getWaitingBadges(t) {
    var badges = [];
    if (Array.isArray(t.blockedReasons)) {
      t.blockedReasons.forEach(function (r) {
        var raw = String(r || '').trim();
        var s = raw.toLowerCase();
        if (s === 'confirm') badges.push(tr('Awaiting Confirm', '待确认'));
        else if (s === 'approval') badges.push(tr('Awaiting Approval', '待审批'));
        else if (raw) badges.push(raw);
      });
    }
    return badges;
  }

  function formatRelativeDayLabel(dateStr, todayStr) {
    var delta = diffDays(dateStr, todayStr);
    if (delta === 0) return tr('Today', '今天');
    if (delta === 1) return tr('Tomorrow', '明天');
    if (delta === -1) return tr('Yesterday', '昨天');
    if (delta < -1) return tr(Math.abs(delta) + 'd overdue', '逾期 ' + Math.abs(delta) + ' 天');
    return dateStr.slice(5);
  }

  function DailyView(props) {
    var items = Array.isArray(props.items) ? props.items : [];
    var versionRecords = Array.isArray(props.versionRecords) ? props.versionRecords : [];
    var dailyAffairs = Array.isArray(props.dailyAffairs) ? props.dailyAffairs : [];
    var dailySpecials = Array.isArray(props.dailySpecials) ? props.dailySpecials : [];
    var onOpenItem = props.onOpenItem || function () {};
    var onOpenSpecial = props.onOpenSpecial || function () {};
    var onOpenVersion = props.onOpenVersion || function () {};
    var onSaveVersion = props.onSaveVersion || function () {};
    var onDeleteVersion = props.onDeleteVersion || function () {};
    var onOpenTasks = props.onOpenTasks || function () {};
    var onSaveItem = props.onSaveItem || null;
    var onDeleteItem = props.onDeleteItem || null;
    var onCreateSubSpec = props.onCreateSubSpec || null;
    var onReorderSubSpecs = props.onReorderSubSpecs || null;
    var versionSuggestions = props.versionSuggestions || [];
    var milestoneSuggestions = props.milestoneSuggestions || [];
    var moduleOptions = props.moduleOptions || [];
    var onAiMatchMeta = props.onAiMatchMeta || null;
    var onOpenMetaDict = props.onOpenMetaDict || null;

    var api = window.CoreStudioDesktopApi || window.dshApi;
    var now = useMemo(function () { return new Date(); }, []);
    var todayStr = useMemo(function () { return formatDateKey(now); }, [now]);
    var isFriday = now.getDay() === 5;
    var weekInfo = useMemo(function () { return getIsoWeekInfo(now); }, [now]);

    // Sub-view mode: 'daily' | 'weekly'
    var _mode = useState('daily');
    var mode = _mode[0], setMode = _mode[1];

    // In-place detail modal states (stay on Daily / Weekly without switching tabs)
    var _modalTask = useState(null); // { id, task }
    var modalTask = _modalTask[0], setModalTask = _modalTask[1];
    var _modalSpecId = useState('');
    var modalSpecId = _modalSpecId[0], setModalSpecId = _modalSpecId[1];
    var _modalVersionNo = useState('');
    var modalVersionNo = _modalVersionNo[0], setModalVersionNo = _modalVersionNo[1];
    var _editingVersionModal = useState(null);
    var editingVersionModal = _editingVersionModal[0], setEditingVersionModal = _editingVersionModal[1];

    // Friday banner dismiss state (per day)
    var _fridayDismissed = useState(false);
    var fridayDismissed = _fridayDismissed[0], setFridayDismissed = _fridayDismissed[1];

    // Tasks state
    var _tasks = useState([]);
    var tasks = _tasks[0], setTasks = _tasks[1];
    var _assignedTasks = useState([]);
    var assignedTasks = _assignedTasks[0], setAssignedTasks = _assignedTasks[1];
    var _loadingTasks = useState(true);
    var loadingTasks = _loadingTasks[0], setLoadingTasks = _loadingTasks[1];

    // Quick add state
    var _quickText = useState('');
    var quickText = _quickText[0], setQuickText = _quickText[1];
    var _quickQuadrant = useState('auto'); // 'auto' | 'q1' | 'q2'
    var quickQuadrant = _quickQuadrant[0], setQuickQuadrant = _quickQuadrant[1];
    var _adding = useState(false);
    var adding = _adding[0], setAdding = _adding[1];
    var inputRef = useRef(null);

    // Completed section collapse
    var _showCompleted = useState(false);
    var showCompleted = _showCompleted[0], setShowCompleted = _showCompleted[1];

    // Radar cards expand/collapse (default show 5 items per card)
    var RADAR_PREVIEW_LIMIT = 5;
    var _expandedRadars = useState({ shipping: false, blockers: false, waiting: false });
    var expandedRadars = _expandedRadars[0], setExpandedRadars = _expandedRadars[1];
    function toggleRadarExpand(key) {
      setExpandedRadars(function (prev) {
        var next = Object.assign({}, prev);
        next[key] = !prev[key];
        return next;
      });
    }

    // Subtle toast
    var _toast = useState('');
    var toast = _toast[0], setToast = _toast[1];
    var toastTimerRef = useRef(null);
    var showToast = function (msg) {
      setToast(msg);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      toastTimerRef.current = setTimeout(function () { setToast(''); }, 2600);
    };

    var loadTasks = function (silent) {
      if (!api || (!api.localTaskList && !api.pzListTasks)) {
        setLoadingTasks(false);
        return;
      }
      if (!silent) setLoadingTasks(true);
      Promise.all([
        api.localTaskList ? api.localTaskList().catch(function () { return { data: [] }; }) : Promise.resolve({ data: [] }),
        api.pzListTasks ? api.pzListTasks('all').catch(function () { return { data: [] }; }) : Promise.resolve({ data: [] }),
        api.pzListAssigned ? api.pzListAssigned().catch(function () { return { data: [] }; }) : Promise.resolve({ data: [] })
      ]).then(function (results) {
        var rawAssigned = (results[2] && Array.isArray(results[2].data)) ? results[2].data : [];
        var assignedLeaderById = {};
        rawAssigned.forEach(function (a) {
          if (a && a.id) assignedLeaderById[String(a.id)] = a.leaderName || a.assignerName || '';
        });
        var localList = (results[0] && Array.isArray(results[0].data))
          ? results[0].data.map(function (t) {
              var ldr = t.leaderName || (t.originalAssigned && t.originalAssigned.leaderName) || (t.sourceAssignedId ? assignedLeaderById[String(t.sourceAssignedId)] : '') || '';
              return Object.assign({}, t, { __source: 'local', __assigned: Boolean(t.sourceAssignedId), leaderName: ldr });
            })
          : [];
        var pzList = (results[1] && Array.isArray(results[1].data))
          ? results[1].data.map(function (t) { return Object.assign({}, t, { __source: 'pz' }); })
          : [];
        var assignedList = rawAssigned.map(function (t) {
          return Object.assign({}, t, { __assigned: true, __source: 'assigned' });
        });
        setTasks(localList.concat(pzList));
        setAssignedTasks(assignedList);
        setLoadingTasks(false);
      }).catch(function () {
        setLoadingTasks(false);
      });
    };

    useEffect(function () {
      loadTasks(false);
    }, []);

    // Quick add today's todo
    var handleQuickAddToday = function (e) {
      e.preventDefault();
      var text = quickText.trim();
      if (!text || adding) return;
      if (!api || !api.localTaskAdd) {
        showToast('请先重启 DSH Desktop 以启用本地任务创建');
        return;
      }
      setAdding(true);
      api.localTaskAdd(text).then(function (res) {
        var created = res && res.data;
        var postOps = [];
        if (created && created.id) {
          // Ensure today's deadline if user didn't specify a different date
          if (!created.deadline && api.localTaskEdit) {
            postOps.push(api.localTaskEdit({ id: created.id, deadline: todayStr }).catch(function () {}));
          }
          // Apply manual quadrant override if chosen
          if (quickQuadrant !== 'auto' && api.localTaskMove) {
            postOps.push(api.localTaskMove(created.id, quickQuadrant).catch(function () {}));
          }
        }
        return Promise.all(postOps).then(function () {
          setQuickText('');
          setAdding(false);
          showToast('已生成今日待办');
          loadTasks(true);
          if (inputRef.current) inputRef.current.focus();
        });
      }).catch(function (err) {
        setAdding(false);
        showToast((err && err.message) || '创建失败');
      });
    };

    var handleToggleTask = function (task, nextDone) {
      if (!task || !task.id || !api) return;
      var nowIso = new Date().toISOString();
      setTasks(function (prev) {
        return prev.map(function (t) {
          if (t.id !== task.id) return t;
          return Object.assign({}, t, {
            status: nextDone ? 'done' : 'todo',
            completedAt: nextDone ? nowIso : null,
            updatedAt: nowIso
          });
        });
      });
      var fn = isLocalTaskId(task.id) ? api.localTaskToggle : api.pzToggleTask;
      if (!fn) return;
      fn(task.id, nextDone).then(function () {
        showToast(nextDone ? '已完成 ✓' : '已重新打开');
        loadTasks(true);
      }).catch(function () {
        loadTasks(true);
      });
    };

    // Derived: Today's Focus tasks (overdue + due today + Q1 urgent_important)
    var todayFocusTasks = useMemo(function () {
      var list = tasks.filter(function (t) {
        if (!t || t.status === 'done') return false;
        var dl = t.deadline ? String(t.deadline).slice(0, 10) : '';
        if (dl && dl <= todayStr) return true;
        if (t.quadrant === 'urgent_important') return true;
        return false;
      });
      return list.sort(function (a, b) {
        var da = a.deadline ? String(a.deadline).slice(0, 10) : '9999-12-31';
        var db = b.deadline ? String(b.deadline).slice(0, 10) : '9999-12-31';
        var aOver = da < todayStr ? 0 : (da === todayStr ? 1 : 2);
        var bOver = db < todayStr ? 0 : (db === todayStr ? 1 : 2);
        if (aOver !== bOver) return aOver - bOver;
        if (da !== db) return da.localeCompare(db);
        var aQ1 = a.quadrant === 'urgent_important' ? 0 : 1;
        var bQ1 = b.quadrant === 'urgent_important' ? 0 : 1;
        if (aQ1 !== bQ1) return aQ1 - bQ1;
        return String(b.createdAt || '').localeCompare(String(a.createdAt || ''));
      });
    }, [tasks, todayStr]);

    // Derived: Other active tasks count (for subtle hint)
    var otherActiveCount = useMemo(function () {
      var focusSet = {};
      todayFocusTasks.forEach(function (t) { focusSet[t.id] = true; });
      return tasks.filter(function (t) { return t && t.status !== 'done' && !focusSet[t.id]; }).length;
    }, [tasks, todayFocusTasks]);

    // Derived: Completed Today
    var completedTodayTasks = useMemo(function () {
      return tasks.filter(function (t) {
        if (!t || t.status !== 'done') return false;
        var stamp = String(t.completedAt || t.updatedAt || '').slice(0, 10);
        return stamp === todayStr;
      });
    }, [tasks, todayStr]);

    // Derived: Waiting On (ball in someone else's court)
    var waitingTasks = useMemo(function () {
      return tasks.filter(isWaitingTask).slice(0, 8);
    }, [tasks]);

    // Derived: Shipping & UAT Radar (today .. +3 days, or overdue within 2 days if not released)
    var shippingRadar = useMemo(function () {
      var events = [];
      var seenKey = {};

      // 1. Version-level UAT / Release events (auto-derived from latest active linked specs, fallback to version dates)
      versionRecords.forEach(function (v) {
        if (!v) return;
        var vf = v.fields || {};
        var st = String(v.status || vf.status || '').trim();
        if (st === '已上线' || st === '已发布' || st === '已取消') return;
        var vNo = String(v.version_no || vf.version_no || '').trim();
        var sys = normalizeSystem(v.system || vf.system || '');
        var explicitIds = Array.isArray(v.linked_demand_ids) ? v.linked_demand_ids.map(String) : [];
        var activeAccs = [];
        var activeRels = [];
        items.forEach(function (it) {
          if (!isDemandItem(it)) return;
          var df = it.demand_fields || {};
          var dst = String(df.status || it.status || '').trim();
          if (dst.indexOf('取消') >= 0 || dst.indexOf('作废') >= 0) return;
          var matched = explicitIds.indexOf(String(it.id)) >= 0;
          if (!matched && vNo) {
            var vText = [df.iteration_version, df.version_no, df.version, df.planned_version].filter(Boolean).join(' ').toUpperCase();
            if (vText.indexOf(vNo.toUpperCase()) >= 0) matched = true;
          }
          if (!matched) return;
          var da = String(df.acceptance_date || '').slice(0, 10);
          var dr = String(df.planned_launch_date || df.expected_launch_date || '').slice(0, 10);
          if (da) activeAccs.push(da);
          if (dr) activeRels.push(dr);
        });
        activeAccs.sort();
        activeRels.sort();
        var uatDate = (activeAccs.length ? activeAccs[activeAccs.length - 1] : '') || String(vf.acceptance_date || vf.dev_test_time || vf.acceptance_time || '').slice(0, 10);
        var relDate = (activeRels.length ? activeRels[activeRels.length - 1] : '') || String(vf.planned_launch_time || v.planned_launch_time || vf.actual_launch_time || v.actual_launch_time || '').slice(0, 10);

        if (uatDate) {
          var du = diffDays(uatDate, todayStr);
          if (du >= -1 && du <= 3) {
            var k1 = 'ver_uat_' + vNo + '_' + uatDate;
            if (!seenKey[k1]) {
              seenKey[k1] = true;
              events.push({
                key: k1,
                kind: 'version',
                eventType: 'UAT',
                date: uatDate,
                delta: du,
                title: (shortSystemLabel(sys) ? shortSystemLabel(sys) + ' · ' : '') + vNo,
                subtitle: tr('Version UAT · ', '版本验收 · ') + ((window.KorinLabels && window.KorinLabels.status) ? window.KorinLabels.status(st || '推进中') : (st || '推进中')),
                versionNo: vNo
              });
            }
          }
        }
        if (relDate) {
          var dr = diffDays(relDate, todayStr);
          if (dr >= -1 && dr <= 3) {
            var k2 = 'ver_rel_' + vNo + '_' + relDate;
            if (!seenKey[k2]) {
              seenKey[k2] = true;
              events.push({
                key: k2,
                kind: 'version',
                eventType: 'Release',
                date: relDate,
                delta: dr,
                title: (shortSystemLabel(sys) ? shortSystemLabel(sys) + ' · ' : '') + vNo,
                subtitle: tr('Planned Release · ', '计划发版 · ') + ((window.KorinLabels && window.KorinLabels.status) ? window.KorinLabels.status(st || '推进中') : (st || '推进中')),
                versionNo: vNo
              });
            }
          }
        }
      });

      // 2. Standalone demand-level dates (only if not already represented by a version or no version)
      items.forEach(function (it) {
        if (!isDemandItem(it) || isClosedDemand(it)) return;
        var df = it.demand_fields || {};
        var ver = String(df.iteration_version || df.version_no || '').trim();
        if (ver) return; // covered by version radar
        var sys = normalizeSystem(df.system || it.tags || '');
        var uatDate = String(df.acceptance_date || '').slice(0, 10);
        var relDate = String(df.planned_launch_date || df.expected_launch_date || '').slice(0, 10);
        if (uatDate) {
          var du = diffDays(uatDate, todayStr);
          if (du >= -1 && du <= 3) {
            events.push({
              key: 'item_uat_' + it.id,
              kind: 'item',
              eventType: 'UAT',
              date: uatDate,
              delta: du,
              title: it.title || tr('Untitled Spec', '未命名需求'),
              subtitle: shortSystemLabel(sys) + tr(' · Spec UAT', ' · 需求验收'),
              item: it
            });
          }
        }
        if (relDate) {
          var dr = diffDays(relDate, todayStr);
          if (dr >= -1 && dr <= 3) {
            events.push({
              key: 'item_rel_' + it.id,
              kind: 'item',
              eventType: 'Release',
              date: relDate,
              delta: dr,
              title: it.title || tr('Untitled Spec', '未命名需求'),
              subtitle: shortSystemLabel(sys) + tr(' · Spec Release', ' · 需求上线'),
              item: it
            });
          }
        }
      });

      return events.sort(function (a, b) {
        if (a.delta !== b.delta) return a.delta - b.delta;
        if (a.eventType !== b.eventType) return a.eventType === 'Release' ? -1 : 1;
        return a.title.localeCompare(b.title);
      });
    }, [items, versionRecords, todayStr]);

    // Derived: Active Blockers (Specs with blocker + Tasks marked as Blocker)
    var activeBlockers = useMemo(function () {
      var list = [];
      items.forEach(function (it) {
        if (!isDemandItem(it) || isClosedDemand(it)) return;
        var blocker = extractBlockerText(it);
        if (!blocker) return;
        var df = it.demand_fields || {};
        var sys = normalizeSystem(df.system || it.tags || '');
        list.push({
          id: 'spec_' + it.id,
          kind: 'spec',
          item: it,
          title: it.title || tr('Untitled Spec', '未命名需求'),
          systemShort: shortSystemLabel(sys),
          blocker: blocker
        });
      });
      tasks.forEach(function (t) {
        if (!t || t.status === 'done') return;
        if (t.blockerType !== 'blocker') return;
        var note = getTaskBlockNote(t);
        if (!note) return;
        list.push({
          id: 'task_' + t.id,
          kind: 'task',
          task: t,
          title: t.title || '未命名任务',
          systemShort: 'Task',
          blocker: note
        });
      });
      return list;
    }, [items, tasks]);

    // Derived: Weekly preview stats (used for Friday ritual banner)
    var weeklyPreviewStats = useMemo(function () {
      var ws = weekInfo.weekStart;
      var we = weekInfo.weekEnd;
      var readyCount = 0;
      var inProgCount = 0;
      items.forEach(function (it) {
        if (!isDemandItem(it)) return;
        var df = it.demand_fields || {};
        var st = String(df.status || it.status || '').trim();
        if (st === '已取消') return;
        var launch = String(df.planned_launch_date || df.expected_launch_date || '').slice(0, 10);
        var uat = String(df.acceptance_date || '').slice(0, 10);
        if (st === '已上线' || st === '验收中' || (launch >= ws && launch <= we) || (uat >= ws && uat <= we)) {
          readyCount++;
        } else if (st === '研发中' || st === '测试中') {
          inProgCount++;
        }
      });
      var doneThisWeek = tasks.filter(function (t) {
        if (!t || t.status !== 'done') return false;
        var stamp = String(t.completedAt || t.updatedAt || '').slice(0, 10);
        return stamp >= ws && stamp <= we;
      }).length;
      return { readyCount: readyCount, inProgCount: inProgCount, doneThisWeek: doneThisWeek };
    }, [items, tasks, weekInfo]);

    // ====================================================
    // In-place Modal Helpers & Renderers (Task / Spec / Version)
    // ====================================================
    var openTaskModal = function (taskOrId) {
      if (!taskOrId) {
        onOpenTasks();
        return;
      }
      if (typeof taskOrId === 'string') {
        var found = tasks.find(function (t) { return String(t.id) === String(taskOrId); })
          || assignedTasks.find(function (t) { return String(t.id) === String(taskOrId); })
          || null;
        setModalSpecId('');
        setModalVersionNo('');
        setModalTask({ id: taskOrId, task: found });
      } else if (taskOrId && taskOrId.id) {
        setModalSpecId('');
        setModalVersionNo('');
        setModalTask({ id: String(taskOrId.id), task: taskOrId });
      }
    };

    var openSpecModal = function (itemOrId) {
      var id = typeof itemOrId === 'string' ? itemOrId : (itemOrId && itemOrId.id ? String(itemOrId.id) : '');
      if (!id) return;
      setModalTask(null);
      setModalVersionNo('');
      setModalSpecId(id);
    };

    var openVersionModal = function (vNo) {
      var clean = String(vNo || '').trim();
      if (!clean) return;
      setModalTask(null);
      setModalSpecId('');
      setModalVersionNo(clean);
    };

    useEffect(function () {
      if (!modalSpecId && !modalVersionNo) return;
      var onKey = function (e) {
        if (e.key === 'Escape') {
          if (editingVersionModal) setEditingVersionModal(null);
          else if (modalSpecId) setModalSpecId('');
          else if (modalVersionNo) setModalVersionNo('');
        }
      };
      window.addEventListener('keydown', onKey);
      return function () { window.removeEventListener('keydown', onKey); };
    }, [modalSpecId, modalVersionNo, Boolean(editingVersionModal)]);

    var liveModalSpec = useMemo(function () {
      if (!modalSpecId) return null;
      return items.find(function (it) { return it && String(it.id) === String(modalSpecId); }) || null;
    }, [items, modalSpecId]);

    var liveModalVersion = useMemo(function () {
      if (!modalVersionNo) return null;
      var target = String(modalVersionNo).trim();
      var targetPureM = target.match(/V\s*\d+(?:\.\d+){1,3}/i);
      var targetPure = targetPureM ? targetPureM[0].replace(/\s+/g, '').toUpperCase() : target.toUpperCase();
      var matchedRec = (versionRecords || []).find(function (v) {
        if (!v) return false;
        var vf = v.fields || {};
        var cands = [v.version_no, vf.version_no, v.name].map(function (s) { return String(s || '').trim(); }).filter(Boolean);
        if (cands.some(function (c) { return c.toUpperCase() === target.toUpperCase(); })) return true;
        return cands.some(function (c) {
          var pm = c.match(/V\s*\d+(?:\.\d+){1,3}/i);
          return pm && pm[0].replace(/\s+/g, '').toUpperCase() === targetPure;
        });
      }) || null;

      var explicitIds = matchedRec && Array.isArray(matchedRec.linked_demand_ids) ? matchedRec.linked_demand_ids.map(String) : [];
      var linkedDemands = items.filter(function (it) {
        if (!isDemandItem(it)) return false;
        if (explicitIds.indexOf(String(it.id)) >= 0) return true;
        var df = it.demand_fields || {};
        var vText = [df.iteration_version, df.version_no, df.version, df.planned_version].filter(Boolean).join(' ').toUpperCase();
        return Boolean(vText && (vText.indexOf(target.toUpperCase()) >= 0 || (targetPure && vText.indexOf(targetPure) >= 0)));
      });

      var activeDemands = linkedDemands.filter(function (it) {
        var df = it.demand_fields || {};
        var st = String(df.status || it.status || '').trim();
        return st.indexOf('取消') < 0 && st.indexOf('作废') < 0;
      });
      var accs = activeDemands.map(function (it) { return String((it.demand_fields || {}).acceptance_date || '').slice(0, 10); }).filter(Boolean).sort();
      var rels = activeDemands.map(function (it) {
        var df = it.demand_fields || {};
        return String(df.planned_launch_date || df.expected_launch_date || '').slice(0, 10);
      }).filter(Boolean).sort();
      var vf = (matchedRec && matchedRec.fields) || {};
      var fallbackAcc = String(vf.acceptance_date || vf.dev_test_time || vf.acceptance_time || '').slice(0, 10);
      var fallbackRel = String(vf.planned_launch_time || (matchedRec && matchedRec.planned_launch_time) || vf.actual_launch_time || (matchedRec && matchedRec.actual_launch_time) || '').slice(0, 10);
      var doneCount = linkedDemands.filter(function (it) {
        var st = String((it.demand_fields || {}).status || it.status || '').trim();
        return st === '已上线' || st === '已发布' || st === '已完成';
      }).length;
      var sys = (matchedRec && (matchedRec.system || vf.system)) || (linkedDemands[0] && linkedDemands[0].tags) || '';
      var displayName = (matchedRec && (matchedRec.version_no || vf.version_no)) || target;

      return {
        versionNo: displayName,
        system: sys,
        status: (matchedRec && (matchedRec.status || vf.status)) || (linkedDemands.length && doneCount === linkedDemands.length ? '已上线' : '推进中'),
        acceptanceDate: (accs.length ? accs[accs.length - 1] : '') || fallbackAcc,
        launchDate: (rels.length ? rels[rels.length - 1] : '') || fallbackRel,
        acceptanceAuto: accs.length > 0,
        launchAuto: rels.length > 0,
        linkedDemands: linkedDemands,
        doneCount: doneCount,
        totalCount: linkedDemands.length,
        pct: linkedDemands.length ? Math.round((doneCount / linkedDemands.length) * 100) : 0,
        record: matchedRec
      };
    }, [modalVersionNo, versionRecords, items]);

    var renderInPlaceModals = function () {
      var portals = [];

      // 1. Task Detail Modal
      if (modalTask && window.TaskDetailModal) {
        portals.push(h(window.TaskDetailModal, {
          key: 'daily-task-modal',
          open: true,
          taskId: modalTask.id,
          task: modalTask.task,
          items: items,
          versionRecords: versionRecords,
          onClose: function () { setModalTask(null); },
          onOpenDetails: function (t) {
            var tid = t && t.id ? t.id : modalTask.id;
            setModalTask(null);
            onOpenTasks(tid);
          },
          onOpenItem: function (it) { openSpecModal(it); },
          onOpenVersion: function (vNo) { openVersionModal(vNo); }
        }));
      }

      // 2. Spec Detail Modal
      if (liveModalSpec && window.DemandDetailView) {
        var specOverlay = h('div', {
          key: 'daily-spec-modal',
          style: { position: 'fixed', inset: 0, zIndex: 180 },
          className: 'flex items-center justify-center bg-slate-900/35 backdrop-blur-[3px] p-5 animate-fadeIn',
          onClick: function (e) { if (e.target === e.currentTarget) setModalSpecId(''); }
        },
          h('div', {
            className: 'relative flex max-h-[90vh] w-full max-w-[1200px] flex-col overflow-hidden rounded-[22px] border border-[#CBD6EA] bg-[#F5F7FC] shadow-[0_28px_80px_rgba(15,23,42,0.24)]'
          },
            h('div', { className: 'flex-1 overflow-y-auto px-4 pb-6 pt-2' },
              h(window.DemandDetailView, {
                item: liveModalSpec,
                allItems: items,
                versionRecords: versionRecords,
                readOnly: true,
                onOpenDetails: function () {
                  var target = liveModalSpec;
                  setModalSpecId('');
                  onOpenItem(target);
                },
                onClosePreview: function () { setModalSpecId(''); },
                onBack: function () { setModalSpecId(''); },
                onOpenItem: function (target) { if (target && target.id) setModalSpecId(String(target.id)); }
              })
            )
          )
        );
        portals.push((ReactDOM && ReactDOM.createPortal && document.body) ? ReactDOM.createPortal(specOverlay, document.body) : specOverlay);
      }

      // 3. Version Quick Detail Modal
      if (liveModalVersion) {
        var v = liveModalVersion;
        var verOverlay = h('div', {
          key: 'daily-ver-modal',
          style: { position: 'fixed', inset: 0, zIndex: 180 },
          className: 'flex items-center justify-center bg-slate-900/35 backdrop-blur-[3px] p-5 animate-fadeIn',
          onClick: function (e) { if (e.target === e.currentTarget) setModalVersionNo(''); }
        },
          h('div', {
            className: 'flex max-h-[85vh] w-full max-w-[760px] flex-col overflow-hidden rounded-[22px] border border-[#CBD6EA] bg-white shadow-[0_28px_80px_rgba(15,23,42,0.24)]'
          },
            h('div', { className: 'flex items-start justify-between gap-3 border-b border-[#EEF2F8] px-6 py-4' },
              h('div', { className: 'min-w-0 space-y-1' },
                h('div', { className: 'flex flex-wrap items-center gap-2' },
                  v.system && h('span', { className: 'rounded-full bg-[#EEF3FE] px-2.5 py-0.5 text-[11px] font-semibold text-[#0022AB]' }, shortSystemLabel(v.system)),
                  h('span', { className: 'rounded-full border border-[#E2E8F4] bg-[#F8FAFD] px-2.5 py-0.5 text-[11px] font-semibold text-[#475569]' }, (window.KorinLabels ? window.KorinLabels.status(v.status) : v.status))
                ),
                h('h3', { className: 'text-[17px] font-bold tracking-[-0.015em] text-[#0F172A]' }, v.versionNo)
              ),
              h('div', { className: 'flex items-center gap-2 shrink-0' },
                h('button', {
                  type: 'button',
                  onClick: function () {
                    var vNo = v.versionNo;
                    setModalVersionNo('');
                    onOpenVersion(vNo);
                  },
                  className: 'inline-flex h-[28px] items-center rounded-full bg-[#0022AB] px-3.5 text-[11.5px] font-semibold text-white shadow-[0_3px_10px_rgba(0,34,171,0.2)] hover:bg-[#00187A] cursor-pointer'
                }, tr('Open Details →', '进入详情 →')),
                h('button', {
                  type: 'button',
                  onClick: function () { setModalVersionNo(''); },
                  className: 'flex h-7 w-7 items-center justify-center rounded-full text-[16px] text-[#94A3B8] hover:bg-[#F1F5F9] hover:text-[#0F172A] cursor-pointer'
                }, '×')
              )
            ),

            h('div', { className: 'flex-1 overflow-y-auto px-6 py-4 space-y-4' },
              // Dates + Progress
              h('div', { className: 'grid grid-cols-3 gap-3' },
                h('div', { className: 'rounded-[12px] border border-[#EEF2F8] bg-[#FAFBFD] px-3.5 py-2.5' },
                  h('div', { className: 'flex items-center justify-between text-[10.5px] text-[#64748B]' },
                    h('span', null, tr('UAT Date', '验收时间')),
                    v.acceptanceAuto && h('span', { className: 'rounded-full bg-[#EEF3FE] px-1.5 py-0.2 text-[9.5px] font-semibold text-[#0022AB]' }, 'Auto')
                  ),
                  h('div', { className: 'mt-1 text-[13.5px] font-bold text-[#0F172A] tabular-nums' }, v.acceptanceDate || 'TBD')
                ),
                h('div', { className: 'rounded-[12px] border border-[#D4E1FC] bg-[#F5F8FF] px-3.5 py-2.5' },
                  h('div', { className: 'flex items-center justify-between text-[10.5px] text-[#0022AB]/80' },
                    h('span', null, tr('Release Date', '上线时间')),
                    v.launchAuto && h('span', { className: 'rounded-full bg-white px-1.5 py-0.2 text-[9.5px] font-semibold text-[#0022AB]' }, 'Auto')
                  ),
                  h('div', { className: 'mt-1 text-[13.5px] font-bold text-[#0022AB] tabular-nums' }, v.launchDate || 'TBD')
                ),
                h('div', { className: 'rounded-[12px] border border-[#EEF2F8] bg-[#FAFBFD] px-3.5 py-2.5' },
                  h('div', { className: 'text-[10.5px] text-[#64748B]' }, tr('Progress', '上线进度')),
                  h('div', { className: 'mt-1 text-[13.5px] font-bold text-[#0F172A] tabular-nums' }, v.doneCount + ' / ' + v.totalCount + ' (' + v.pct + '%)')
                )
              ),

              // Linked Specs
              h('div', { className: 'space-y-2' },
                h('div', { className: 'text-[11.5px] font-semibold text-[#475569]' }, tr('Included Specs (', '包含需求（') + v.linkedDemands.length + tr(')', '）')),
                v.linkedDemands.length === 0
                  ? h('div', { className: 'rounded-[12px] border border-dashed border-[#DFE6F3] bg-[#FAFBFD] py-6 text-center text-[12px] text-[#94A3B8]' }, tr('No linked specs', '暂无关联需求'))
                  : h('div', { className: 'divide-y divide-[#F1F5F9] overflow-hidden rounded-[12px] border border-[#E5ECF8] bg-white' },
                      v.linkedDemands.map(function (it) {
                        var df = it.demand_fields || {};
                        var dst = (window.KorinLabels ? window.KorinLabels.status(String(df.status || it.status || '规划中').trim()) : String(df.status || it.status || '规划中').trim());
                        var pri = String(df.priority || 'P1').trim();
                        return h('button', {
                          key: it.id,
                          type: 'button',
                          onClick: function () { openSpecModal(it); },
                          className: 'flex w-full items-center justify-between gap-3 px-3.5 py-2.5 text-left hover:bg-[#F8FAFF] transition cursor-pointer'
                        },
                          h('div', { className: 'min-w-0 flex-1' },
                            h('div', { className: 'truncate text-[13px] font-semibold text-[#0F172A] hover:text-[#0022AB]' }, it.title || tr('Untitled Spec', '未命名需求'))
                          ),
                          h('div', { className: 'flex shrink-0 items-center gap-2' },
                            h('span', { className: 'rounded bg-[#F1F5F9] px-1.5 py-0.5 text-[10px] font-bold text-[#475569]' }, pri),
                            h('span', { className: 'rounded-full border border-[#E2E8F4] bg-[#FAFBFD] px-2 py-0.5 text-[10.5px] font-semibold text-[#334155]' }, dst)
                          )
                        );
                      })
                    )
              )
            )
          )
        );
        portals.push((ReactDOM && ReactDOM.createPortal && document.body) ? ReactDOM.createPortal(verOverlay, document.body) : verOverlay);
      }

      return portals;
    };

    // ====================================================
    // Mode 2: Embedded Weekly Report View (100% reuse)
    // ====================================================
    if (mode === 'weekly' && window.WeeklyReviewView) {
      return h('div', { className: 'w-full' },
        h('div', { className: 'mx-auto w-full max-w-[1440px] px-5 pt-5' },
          h('div', { className: 'flex items-center justify-between gap-2' },
            h('button', {
              type: 'button',
              onClick: function () { setMode('daily'); },
              className: 'inline-flex h-8 items-center gap-1.5 rounded-full border border-[#DCE4F2] bg-white px-3 text-[12px] font-medium text-[#334155] shadow-[0_2px_8px_rgba(15,23,42,0.03)] hover:border-[#0022AB]/40 hover:text-[#0022AB] transition'
            }, tr('← Back to Daily', '← 返回今日')),
            h('span', { className: 'text-[11.5px] text-[#94A3B8]' },
              isFriday
                ? tr('Friday Weekly Review · Live Data', '周五周会汇报模式 · 数据实时聚合')
                : tr('Weekly Report (auto-prompted every Friday)', '周报模块（每周五自动在今日页提醒）')
            )
          )
        ),
        h(window.WeeklyReviewView, {
          items: items,
          versionRecords: versionRecords,
          dailyAffairs: dailyAffairs,
          dailySpecials: dailySpecials,
          onOpenItem: openSpecModal,
          onOpenSpecial: onOpenSpecial,
          onOpenVersion: openVersionModal,
          onSaveVersion: onSaveVersion,
          onDeleteVersion: onDeleteVersion,
          onOpenTasks: function (taskOrId) {
            if (taskOrId) openTaskModal(taskOrId);
            else onOpenTasks();
          }
        }),
        renderInPlaceModals()
      );
    }

    // ====================================================
    // Mode 1: Daily Focus Workspace
    // ====================================================
    var isZh = Boolean(window.KorinI18n && window.KorinI18n.isZh());
    var dateHeading = isZh
      ? ((now.getMonth() + 1) + '月' + now.getDate() + '日 ' + WEEKDAYS_ZH[now.getDay()])
      : (WEEKDAYS_EN[now.getDay()] + ', ' + MONTHS_EN[now.getMonth()] + ' ' + now.getDate());
    var dateSub = isZh
      ? (now.getFullYear() + '年' + (now.getMonth() + 1) + '月' + now.getDate() + '日 · ' + weekInfo.weekKey)
      : (MONTHS_FULL_EN[now.getMonth()] + ' ' + now.getDate() + ', ' + now.getFullYear() + ' · ' + weekInfo.weekKey);

    return h('div', { className: 'mx-auto w-full max-w-[1440px] px-5 pt-6 pb-28 space-y-6 animate-fadeIn' },
      // 1. Editorial Header
      h('header', { className: 'flex flex-wrap items-end justify-between gap-4' },
        h('div', null,
          h('div', { className: 'flex items-center gap-2.5' },
            h('h1', { className: 'text-[26px] font-bold tracking-[-0.03em] text-[#0F172A]' }, dateHeading),
            toast && h('span', { className: 'rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-[11px] font-semibold text-[#147A56]' }, toast)
          ),
          h('div', { className: 'mt-1 flex flex-wrap items-center gap-2 text-[12.5px] text-[#64748B] tabular-nums' },
            h('span', null, dateSub),
            h('span', { className: 'text-[#CBD5E1]' }, '·'),
            h('span', null, tr(todayFocusTasks.length + ' focus', todayFocusTasks.length + ' 项今日聚焦')),
            shippingRadar.length > 0 && h('span', { className: 'text-[#0022AB] font-medium' }, tr('· ' + shippingRadar.length + ' shipping soon', '· ' + shippingRadar.length + ' 项近期发版/验收')),
            activeBlockers.length > 0 && h('span', { className: 'text-[#C2410C] font-medium' }, tr('· ' + activeBlockers.length + ' blocker' + (activeBlockers.length > 1 ? 's' : ''), '· ' + activeBlockers.length + ' 项卡点'))
          )
        ),

        // Right-top Weekly Report trigger
        h('div', { className: 'flex items-center gap-2' },
          h('button', {
            type: 'button',
            onClick: function () { setMode('weekly'); },
            className: 'inline-flex h-8 items-center gap-1.5 rounded-full border px-3.5 text-[12px] font-semibold transition cursor-pointer ' + (
              isFriday
                ? 'border-[#0022AB] bg-[#0022AB] text-white shadow-[0_4px_14px_rgba(0,34,171,0.25)] hover:bg-[#00187A]'
                : 'border-[#DCE4F2] bg-white text-[#334155] shadow-[0_2px_8px_rgba(15,23,42,0.03)] hover:border-[#0022AB]/40 hover:text-[#0022AB]'
            )
          },
            h('svg', { className: 'h-3.5 w-3.5 shrink-0', fill: 'none', stroke: 'currentColor', strokeWidth: '2', strokeLinecap: 'round', strokeLinejoin: 'round', viewBox: '0 0 24 24' },
              h('path', { d: 'M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z' }),
              h('polyline', { points: '14 2 14 8 20 8' }),
              h('line', { x1: '16', y1: '13', x2: '8', y2: '13' }),
              h('line', { x1: '16', y1: '17', x2: '8', y2: '17' })
            ),
            h('span', null, isFriday ? tr('Weekly Report · Friday', '本周周报 · 周五汇报') : tr('Weekly Report', '周报视图'))
          )
        )
      ),

      // 2. Friday Ritual Banner (auto-appears every Friday)
      isFriday && !fridayDismissed && h('section', {
        className: 'relative overflow-hidden rounded-[18px] border border-[#C7D7FE] bg-gradient-to-r from-[#EEF3FE] via-[#F5F8FF] to-white px-5 py-4 shadow-[0_6px_22px_rgba(0,34,171,0.06)]'
      },
        h('div', { className: 'flex flex-wrap items-center justify-between gap-4' },
          h('div', { className: 'space-y-1' },
            h('div', { className: 'flex items-center gap-2' },
              h('span', { className: 'rounded-full bg-[#0022AB] px-2 py-0.5 text-[10px] font-bold tracking-wide text-white uppercase' }, tr('Friday Weekly Review', '周五周会汇报')),
              h('span', { className: 'text-[11.5px] font-medium text-[#475569] tabular-nums' }, weekInfo.weekKey + ' · ' + weekInfo.weekStart + ' – ' + weekInfo.weekEnd)
            ),
            h('div', { className: 'text-[15px] font-bold text-[#0F172A]' }, tr('Your weekly review report is ready', '本周周会汇报已就绪')),
            h('div', { className: 'text-[12px] text-[#475569] tabular-nums' },
              tr(
                weeklyPreviewStats.readyCount + ' shipping/UAT · ' + weeklyPreviewStats.inProgCount + ' in progress · ' + weeklyPreviewStats.doneThisWeek + ' tasks done this week',
                '上线/可验收 ' + weeklyPreviewStats.readyCount + ' 项 · 进行中需求 ' + weeklyPreviewStats.inProgCount + ' 项 · 本周已完成待办 ' + weeklyPreviewStats.doneThisWeek + ' 项'
              )
            )
          ),
          h('div', { className: 'flex items-center gap-2' },
            h('button', {
              type: 'button',
              onClick: function () { setMode('weekly'); },
              className: 'inline-flex h-9 items-center gap-1.5 rounded-full bg-[#0022AB] px-4 text-[12.5px] font-semibold text-white shadow-[0_4px_12px_rgba(0,34,171,0.22)] hover:bg-[#00187A] transition cursor-pointer'
            }, tr('Open Weekly Report →', '打开本周汇报 →')),
            h('button', {
              type: 'button',
              onClick: function () { setFridayDismissed(true); },
              className: 'rounded-full px-2.5 py-1.5 text-[11.5px] font-medium text-[#64748B] hover:bg-white/80 hover:text-[#334155] transition cursor-pointer'
            }, tr('Dismiss', '收起'))
          )
        )
      ),

      // 3. Full-width Quick Add Today Input Card
      h('form', {
        onSubmit: handleQuickAddToday,
        className: 'rounded-[18px] border border-[#DCE4F2] bg-white p-3.5 shadow-[0_4px_20px_rgba(0,34,171,0.04)] focus-within:border-[#0022AB]/50 focus-within:shadow-[0_6px_24px_rgba(0,34,171,0.08)] transition-all'
      },
        h('div', { className: 'flex items-center gap-2.5' },
          h('span', {
            className: 'flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#EEF3FE] text-[16px] font-semibold text-[#0022AB]'
          }, adding ? '·' : '+'),
          h('input', {
            ref: inputRef,
            type: 'text',
            value: quickText,
            disabled: adding,
            onChange: function (e) { setQuickText(e.target.value); },
            placeholder: tr('Add a task for today and press Enter (e.g. Align CLI integration plan with engineering)...', '输入今日待办，回车直接生成（如：下午找研发对完 CLI 接入方案）...'),
            className: 'h-9 flex-1 bg-transparent text-[13.5px] font-medium text-[#0F172A] placeholder:font-normal placeholder:text-[#94A3B8] outline-none'
          }),
          h('button', {
            type: 'submit',
            disabled: adding || !quickText.trim(),
            className: 'inline-flex h-8 shrink-0 items-center rounded-full px-3.5 text-[12px] font-semibold transition ' + (
              adding || !quickText.trim()
                ? 'bg-[#F1F5F9] text-[#94A3B8] cursor-not-allowed'
                : 'bg-[#0022AB] text-white hover:bg-[#00187A] cursor-pointer shadow-[0_2px_8px_rgba(0,34,171,0.2)]'
            )
          }, adding ? tr('Adding...', '生成中...') : tr('Add Today', '添加今日'))
        ),
        h('div', { className: 'mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-[#F1F5F9] pt-2 pl-9' },
          h('div', { className: 'flex items-center gap-1.5 text-[11px]' },
            h('span', { className: 'text-[#94A3B8]' }, tr('Priority:', '象限:')),
            [
              { id: 'auto', label: tr('AI Auto', 'AI 自动') },
              { id: 'q1', label: tr('Q1 Urgent & Important', 'Q1 紧急重要') },
              { id: 'q2', label: tr('Q2 Important', 'Q2 重要') }
            ].map(function (opt) {
              var active = quickQuadrant === opt.id;
              return h('button', {
                key: opt.id,
                type: 'button',
                onClick: function () { setQuickQuadrant(opt.id); },
                className: 'rounded-full px-2 py-0.5 text-[10.5px] font-medium transition cursor-pointer ' + (
                  active
                    ? 'bg-[#EEF3FE] text-[#0022AB] font-semibold'
                    : 'text-[#64748B] hover:bg-[#F8FAFC] hover:text-[#334155]'
                )
              }, opt.label);
            })
          ),
          h('span', { className: 'text-[10.5px] text-[#94A3B8] tabular-nums' }, tr('Default due: Today (' + todayStr.slice(5) + ')', '默认截止：今天 (' + todayStr.slice(5) + ')'))
        )
      ),

      // 4. Bento Workspace (Top: Full-width Action Zone, Bottom: 3-Column PM Radar Grid)
      h('div', { className: 'space-y-5' },

        // ================= TOP: ACTION ZONE =================
        h('div', { className: 'space-y-4 min-w-0' },

          // Today's Focus List
          h('section', { className: 'rounded-[18px] border border-[#E4EAF5] bg-white p-5 shadow-[0_4px_20px_rgba(0,34,171,0.03)] space-y-3.5' },
            h('div', { className: 'flex items-center justify-between gap-2' },
              h('div', { className: 'flex items-center gap-2' },
                h('span', { className: 'h-4 w-1 rounded-full bg-[#0022AB]' }),
                h('h2', { className: 'text-[15px] font-bold tracking-[-0.01em] text-[#0F172A]' }, tr("Today's Focus", '今日聚焦')),
                h('span', { className: 'rounded-full bg-[#EEF3FE] px-2 py-0.5 text-[11px] font-semibold text-[#0022AB] tabular-nums' }, todayFocusTasks.length)
              )
            ),

            loadingTasks
              ? h('div', { className: 'py-8 text-center text-[12px] text-[#94A3B8]' }, tr('Loading tasks...', '正在加载任务...'))
              : todayFocusTasks.length === 0
                ? h('div', { className: 'rounded-[12px] border border-dashed border-[#DFE6F3] bg-[#F8FAFD] py-9 text-center space-y-1' },
                    h('div', { className: 'text-[13px] font-semibold text-[#334155]' }, tr('All clear for today', '今日待办已清空')),
                    h('p', { className: 'text-[11.5px] text-[#94A3B8]' }, tr('Use the input above to add what you plan to tackle today', '可以在上方输入框直接记录今天要推进的事项'))
                  )
                : h('div', { className: 'divide-y divide-[#F1F5F9]' },
                    todayFocusTasks.map(function (t) {
                      var dl = t.deadline ? String(t.deadline).slice(0, 10) : '';
                      var isOverdue = Boolean(dl && dl < todayStr);
                      var isToday = Boolean(dl && dl === todayStr);
                      var qMeta = QUADRANT_SHORT_META[t.quadrant] || QUADRANT_SHORT_META.important_not_urgent;
                      var wBadges = getWaitingBadges(t);
                      return h('div', {
                        key: t.id,
                        className: 'group flex items-start gap-3 py-3 first:pt-1 last:pb-1'
                      },
                        h('button', {
                          type: 'button',
                          title: tr('Mark as done', '标记完成'),
                          onClick: function () { handleToggleTask(t, true); },
                          className: 'mt-0.5 flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border-[1.5px] border-[#CBD5E1] bg-white hover:border-[#0022AB] hover:bg-[#EEF3FE] transition cursor-pointer'
                        }),
                        h('div', { className: 'min-w-0 flex-1 space-y-1' },
                          h('div', { className: 'flex flex-wrap items-center gap-1.5' },
                            h('button', {
                              type: 'button',
                              onClick: function () { openTaskModal(t); },
                              className: 'text-left text-[13.5px] font-semibold text-[#0F172A] hover:text-[#0022AB] transition leading-snug cursor-pointer'
                            }, t.title || tr('Untitled Task', '未命名任务')),
                            isOverdue && h('span', {
                              className: 'rounded-full border border-[#FECDD3] bg-[#FFF1F2] px-1.5 py-0.5 text-[10px] font-semibold text-[#BE123C] tabular-nums'
                            }, tr('Overdue ' + dl.slice(5), '逾期 ' + dl.slice(5))),
                            isToday && h('span', {
                              className: 'rounded-full border border-[#C7D7FE] bg-[#EEF3FE] px-1.5 py-0.5 text-[10px] font-semibold text-[#0022AB]'
                            }, tr('Today', '今天')),
                            t.quadrant === 'urgent_important' && h('span', {
                              className: 'rounded-full border px-1.5 py-0.5 text-[10px] font-semibold',
                              style: { backgroundColor: qMeta.bg, color: qMeta.color, borderColor: qMeta.border }
                            }, 'Q1'),
                            (t.__assigned || t.sourceAssignedId) && h('span', {
                              className: 'rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-1.5 py-0.5 text-[10px] font-semibold text-[#B45309]'
                            }, tr('Assigned', '领导指派') + ((t.leaderName || (t.originalAssigned && t.originalAssigned.leaderName)) ? (' · ' + (t.leaderName || t.originalAssigned.leaderName)) : '')),
                            wBadges.map(function (b, idx) {
                              return h('span', {
                                key: 'wb-' + idx,
                                className: 'rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-1.5 py-0.5 text-[10px] font-medium text-[#B45309]'
                              }, b);
                            })
                          ),
                          t.description && h('div', {
                            className: 'text-[11.5px] text-[#64748B] line-clamp-1'
                          }, t.description)
                        )
                      );
                    })
                  )
          ),

          // Completed Today (collapsible)
          completedTodayTasks.length > 0 && h('section', {
            className: 'rounded-[16px] border border-[#E6ECF5] bg-white/80 px-4 py-3'
          },
            h('button', {
              type: 'button',
              onClick: function () { setShowCompleted(function (v) { return !v; }); },
              className: 'flex w-full items-center justify-between text-left cursor-pointer'
            },
              h('div', { className: 'flex items-center gap-2' },
                h('span', { className: 'text-[11px] text-[#94A3B8]' }, showCompleted ? '▾' : '▸'),
                h('span', { className: 'text-[12.5px] font-semibold text-[#475569]' }, tr('Completed Today', '今日已完成')),
                h('span', { className: 'rounded-full bg-[#ECFDF5] px-2 py-0.5 text-[10.5px] font-semibold text-[#047857] tabular-nums' }, completedTodayTasks.length)
              ),
              h('span', { className: 'text-[11px] text-[#94A3B8]' }, showCompleted ? tr('Hide', '收起') : tr('Show', '展开'))
            ),
            showCompleted && h('div', { className: 'mt-2.5 divide-y divide-[#F1F5F9] border-t border-[#F1F5F9] pt-2' },
              completedTodayTasks.map(function (t) {
                return h('div', { key: t.id, className: 'flex items-center gap-2.5 py-2' },
                  h('button', {
                    type: 'button',
                    title: tr('Reopen task', '取消完成'),
                    onClick: function () { handleToggleTask(t, false); },
                    className: 'flex h-[16px] w-[16px] shrink-0 items-center justify-center rounded-full bg-[#10B981] text-[10px] font-bold text-white cursor-pointer'
                  }, '✓'),
                  h('button', {
                    type: 'button',
                    onClick: function () { openTaskModal(t); },
                    className: 'text-left text-[12.5px] text-[#94A3B8] line-through truncate hover:text-[#0022AB] transition cursor-pointer'
                  }, t.title),
                  (t.__assigned || t.sourceAssignedId) && h('span', {
                    className: 'shrink-0 rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-1.5 py-0.5 text-[9.5px] font-semibold text-[#B45309]'
                  }, tr('Assigned', '领导指派') + ((t.leaderName || (t.originalAssigned && t.originalAssigned.leaderName)) ? (' · ' + (t.leaderName || t.originalAssigned.leaderName)) : ''))
                );
              })
            )
          )
        ),

        // ================= BOTTOM: 3-COLUMN PM RADAR ZONE =================
        h('div', { className: 'grid grid-cols-1 gap-4 lg:grid-cols-3 items-start min-w-0' },

          // Radar 1: Shipping & UAT (Today + next 3 days)
          h('section', { className: 'rounded-[18px] border border-[#E4EAF5] bg-white p-4 shadow-[0_4px_20px_rgba(0,34,171,0.03)] space-y-3 min-w-0' },
            h('div', { className: 'flex items-center justify-between gap-2' },
              h('div', { className: 'flex items-center gap-2' },
                h('span', { className: 'h-3.5 w-1 rounded-full bg-[#0022AB]' }),
                h('h3', { className: 'text-[13.5px] font-bold text-[#0F172A]' }, tr('Shipping & UAT', '发版与 UAT')),
                shippingRadar.length > 0 && h('span', { className: 'rounded-full bg-[#EEF3FE] px-2 py-0.5 text-[10.5px] font-semibold text-[#0022AB] tabular-nums' }, shippingRadar.length)
              ),
              h('span', { className: 'text-[10.5px] font-medium text-[#94A3B8]' }, tr('Next 3 days', '近 3 天'))
            ),
            shippingRadar.length === 0
              ? h('div', { className: 'rounded-[11px] bg-[#F8FAFD] px-3 py-3.5 text-[11.5px] text-[#64748B]' }, tr('All clear — no releases or UAT in the next 3 days', '未来 3 天无待 UAT 或发版事项'))
              : h('div', { className: 'space-y-2' },
                  (expandedRadars.shipping ? shippingRadar : shippingRadar.slice(0, RADAR_PREVIEW_LIMIT)).map(function (ev) {
                    var isRel = ev.eventType === 'Release';
                    var relLabel = formatRelativeDayLabel(ev.date, todayStr);
                    return h('button', {
                      key: ev.key,
                      type: 'button',
                      onClick: function () {
                        if (ev.kind === 'version' && ev.versionNo) openVersionModal(ev.versionNo);
                        else if (ev.item) openSpecModal(ev.item);
                      },
                      className: 'flex w-full items-start justify-between gap-2.5 rounded-[12px] border border-[#EEF2F8] bg-[#FAFBFD] px-3 py-2.5 text-left hover:border-[#0022AB]/30 hover:bg-[#F5F8FF] transition cursor-pointer'
                    },
                      h('div', { className: 'min-w-0 flex-1 space-y-0.5' },
                        h('div', { className: 'flex items-center gap-1.5' },
                          h('span', {
                            className: 'rounded-full px-1.5 py-0.5 text-[9.5px] font-bold leading-none ' + (
                              isRel ? 'bg-[#EEF3FE] text-[#0022AB]' : 'bg-[#FEF3C7] text-[#B45309]'
                            )
                          }, isRel ? tr('Release', '发版') : 'UAT'),
                          h('span', { className: 'truncate text-[12.5px] font-semibold text-[#0F172A]' }, ev.title)
                        ),
                        h('div', { className: 'text-[11px] text-[#64748B] truncate' }, ev.subtitle)
                      ),
                      h('span', {
                        className: 'shrink-0 rounded-full px-2 py-0.5 text-[10.5px] font-semibold tabular-nums ' + (
                          ev.delta <= 0 ? 'bg-[#FFF1F2] text-[#BE123C]' : 'bg-white text-[#475569] border border-[#E2E8F0]'
                        )
                      }, relLabel)
                    );
                  }),
                  shippingRadar.length > RADAR_PREVIEW_LIMIT && h('button', {
                    type: 'button',
                    onClick: function () { toggleRadarExpand('shipping'); },
                    className: 'w-full rounded-[10px] border border-[#E6ECF5] bg-[#F8FAFD] py-1.5 text-center text-[11px] font-semibold text-[#475569] hover:border-[#0022AB]/30 hover:text-[#0022AB] transition cursor-pointer'
                  }, expandedRadars.shipping
                    ? tr('Show less', '收起')
                    : tr('Show all (+' + (shippingRadar.length - RADAR_PREVIEW_LIMIT) + ')', '展开全部 (+' + (shippingRadar.length - RADAR_PREVIEW_LIMIT) + ')'))
                )
          ),

          // Radar 2: Active Blockers
          h('section', { className: 'rounded-[18px] border border-[#E4EAF5] bg-white p-4 shadow-[0_4px_20px_rgba(0,34,171,0.03)] space-y-3 min-w-0' },
            h('div', { className: 'flex items-center justify-between gap-2' },
              h('div', { className: 'flex items-center gap-2' },
                h('span', { className: 'h-3.5 w-1 rounded-full bg-[#EA580C]' }),
                h('h3', { className: 'text-[13.5px] font-bold text-[#0F172A]' }, tr('Active Blockers', '当前卡点'))
              ),
              activeBlockers.length > 0 && h('span', { className: 'rounded-full bg-[#FFF7ED] px-2 py-0.5 text-[10.5px] font-semibold text-[#C2410C] tabular-nums' }, activeBlockers.length)
            ),
            activeBlockers.length === 0
              ? h('div', { className: 'rounded-[11px] bg-[#F8FAFD] px-3 py-3 text-[11.5px] text-[#64748B]' }, tr('No active blockers', '当前无阻塞卡点'))
              : h('div', { className: 'space-y-2' },
                  (expandedRadars.blockers ? activeBlockers : activeBlockers.slice(0, RADAR_PREVIEW_LIMIT)).map(function (b) {
                    return h('button', {
                      key: b.id,
                      type: 'button',
                      onClick: function () {
                        if (b.kind === 'task') openTaskModal(b.task || String(b.id || '').replace(/^task_/, ''));
                        else if (b.item) openSpecModal(b.item);
                      },
                      className: 'w-full rounded-[12px] border border-[#FED7AA]/70 bg-[#FFFBF7] px-3 py-2.5 text-left hover:border-[#EA580C]/50 hover:bg-[#FFF7ED] transition cursor-pointer space-y-1'
                    },
                      h('div', { className: 'flex items-center gap-1.5' },
                        b.systemShort && h('span', { className: 'shrink-0 rounded bg-white px-1.5 py-0.5 text-[9.5px] font-semibold text-[#475569] border border-[#E2E8F0]' }, b.systemShort === 'Task' ? tr('Task', '任务') : b.systemShort),
                        h('span', { className: 'truncate text-[12px] font-semibold text-[#0F172A]' }, b.title)
                      ),
                      h('div', { className: 'text-[11px] text-[#C2410C] line-clamp-2 leading-relaxed' }, b.blocker)
                    );
                  }),
                  activeBlockers.length > RADAR_PREVIEW_LIMIT && h('button', {
                    type: 'button',
                    onClick: function () { toggleRadarExpand('blockers'); },
                    className: 'w-full rounded-[10px] border border-[#FED7AA]/70 bg-[#FFFBF7] py-1.5 text-center text-[11px] font-semibold text-[#C2410C] hover:border-[#EA580C]/50 hover:bg-[#FFF7ED] transition cursor-pointer'
                  }, expandedRadars.blockers
                    ? tr('Show less', '收起')
                    : tr('Show all (+' + (activeBlockers.length - RADAR_PREVIEW_LIMIT) + ')', '展开全部 (+' + (activeBlockers.length - RADAR_PREVIEW_LIMIT) + ')'))
                )
          ),

          // Radar 3: Waiting On (ball in someone else's court)
          h('section', { className: 'rounded-[18px] border border-[#E4EAF5] bg-white p-4 shadow-[0_4px_20px_rgba(0,34,171,0.03)] space-y-3 min-w-0' },
            h('div', { className: 'flex items-center justify-between gap-2' },
              h('div', { className: 'flex items-center gap-2' },
                h('span', { className: 'h-3.5 w-1 rounded-full bg-[#B88655]' }),
                h('h3', { className: 'text-[13.5px] font-bold text-[#0F172A]' }, tr('Waiting On', '等待他人'))
              ),
              waitingTasks.length > 0 && h('span', { className: 'rounded-full bg-[#FFFBEB] px-2 py-0.5 text-[10.5px] font-semibold text-[#B45309] tabular-nums' }, waitingTasks.length)
            ),
            waitingTasks.length === 0
              ? h('div', { className: 'rounded-[11px] bg-[#F8FAFD] px-3 py-3 text-[11.5px] text-[#64748B]' }, tr('No items waiting on others', '暂无等待他人反馈的事项'))
              : h('div', { className: 'space-y-2' },
                  (expandedRadars.waiting ? waitingTasks : waitingTasks.slice(0, RADAR_PREVIEW_LIMIT)).map(function (t) {
                    var waitingNote = t.blockerType !== 'blocker' ? getTaskBlockNote(t) : '';
                    var people = Array.isArray(t.stakeholders) && t.stakeholders.length ? t.stakeholders.join(' / ') : '';
                    return h('button', {
                      key: t.id,
                      type: 'button',
                      onClick: function () { openTaskModal(t); },
                      className: 'w-full rounded-[12px] border border-[#EEF2F8] bg-[#FAFBFD] px-3 py-2 text-left hover:border-[#B88655]/40 hover:bg-[#FFFDF9] transition cursor-pointer space-y-1'
                    },
                      h('div', { className: 'text-[12px] font-semibold text-[#0F172A] line-clamp-1' }, t.title),
                      waitingNote && h('div', { className: 'text-[11px] text-[#92400E] line-clamp-2 leading-relaxed' }, waitingNote),
                      people && h('div', { className: 'text-[10.5px] text-[#64748B] truncate' }, people)
                    );
                  }),
                  waitingTasks.length > RADAR_PREVIEW_LIMIT && h('button', {
                    type: 'button',
                    onClick: function () { toggleRadarExpand('waiting'); },
                    className: 'w-full rounded-[10px] border border-[#FDE68A] bg-[#FFFDF9] py-1.5 text-center text-[11px] font-semibold text-[#B45309] hover:border-[#B88655]/50 hover:bg-[#FFFBEB] transition cursor-pointer'
                  }, expandedRadars.waiting
                    ? tr('Show less', '收起')
                    : tr('Show all (+' + (waitingTasks.length - RADAR_PREVIEW_LIMIT) + ')', '展开全部 (+' + (waitingTasks.length - RADAR_PREVIEW_LIMIT) + ')'))
                )
          )
        )
      ),
      renderInPlaceModals()
    );
  }

  window.DailyView = DailyView;
})();
