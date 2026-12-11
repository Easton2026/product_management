(function () {
  var React = window.React;
  var ReactDOM = window.ReactDOM;
  if (!React || !ReactDOM) return;
  var h = React.createElement;
  var useState = React.useState;
  var useEffect = React.useEffect;
  var useMemo = React.useMemo;
  var useRef = React.useRef;
  function tr(en, zh) {
    return (window.KorinI18n && window.KorinI18n.isZh()) ? zh : en;
  }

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

  function formatCnDateRange(startStr, endStr) {
    var s = parseDateKey(startStr);
    var e = parseDateKey(endStr);
    if (!s || !e) return (startStr || '') + ' – ' + (endStr || '');
    if (s.getFullYear() === e.getFullYear()) {
      return s.getFullYear() + '年' + (s.getMonth() + 1) + '月' + s.getDate() + '日 – ' + (e.getMonth() + 1) + '月' + e.getDate() + '日';
    }
    return s.getFullYear() + '年' + (s.getMonth() + 1) + '月' + s.getDate() + '日 – ' + e.getFullYear() + '年' + (e.getMonth() + 1) + '月' + e.getDate() + '日';
  }

  function formatTimeHHMM(iso) {
    if (!iso) return '';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    return pad2(d.getHours()) + ':' + pad2(d.getMinutes());
  }

  // Monday as start of week (ISO 8601)
  function getWeekMetaForDate(dateObj) {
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

    var weekStart = formatDateKey(monday);
    var weekEnd = formatDateKey(sunday);
    var weekKey = isoYear + '-W' + pad2(weekNo);
    var shortRange = weekStart.slice(5).replace('-', '/') + '–' + weekEnd.slice(5).replace('-', '/');

    return {
      weekKey: weekKey,
      weekStart: weekStart,
      weekEnd: weekEnd,
      year: isoYear,
      weekNo: weekNo,
      label: isoYear + ' 第' + pad2(weekNo) + '周',
      shortRange: shortRange,
      cnRange: formatCnDateRange(weekStart, weekEnd)
    };
  }

  function shiftWeekMeta(meta, deltaWeeks) {
    var start = parseDateKey(meta.weekStart) || new Date();
    start.setDate(start.getDate() + deltaWeeks * 7);
    return getWeekMetaForDate(start);
  }

  function normalizeSystem(raw) {
    var s = String(raw || '').trim();
    if (!s) return '';
    if (s.indexOf('智链') >= 0 || s.indexOf('智驱') >= 0 || /ichain/i.test(s)) return '智链平台';
    if (s.indexOf('业务中台') >= 0 || /biz/i.test(s)) return '业务中台';
    if (s.indexOf('技术中台') >= 0 || /tech/i.test(s)) return '技术中台';
    return s;
  }

  function isDemandItem(item) {
    if (!item) return false;
    var sys = normalizeSystem((item.demand_fields && item.demand_fields.system) || item.tags || '');
    if (window.KorinSystems) return window.KorinSystems.isDemandSystem(sys);
    return sys === '智链平台' || sys === '业务中台' || sys === '技术中台';
  }

  function isExcludedBusinessGroup(name) {
    var s = String(name || '').trim();
    return !s || s === '中台' || s === '中台业务组' || s === '中台组';
  }

  function splitBusinessGroups(raw) {
    if (!raw) return [];
    var list = Array.isArray(raw)
      ? raw.map(function (v) { return String(v || '').trim(); })
      : String(raw).split(/[、,，/]+/).map(function (v) { return v.trim(); });
    return list.filter(function (v) { return !isExcludedBusinessGroup(v); });
  }

  function normalizeInProgressStatus(raw) {
    var s = String(raw || '').trim();
    if (!s) return '';
    if (s.indexOf('取消') >= 0 || s.indexOf('暂缓') >= 0 || s.indexOf('挂起') >= 0 || s.indexOf('已上线') >= 0 || s.indexOf('已完成') >= 0 || s.indexOf('已发布') >= 0) return '';
    if (s === '验收中' || s.indexOf('验收') >= 0) return '验收中';
    if (s === '测试中' || s.indexOf('测试') >= 0 || s.indexOf('提测') >= 0 || s.indexOf('联调') >= 0) return '测试中';
    if (s === '研发中' || s.indexOf('研发') >= 0 || s.indexOf('开发') >= 0 || s === '进行中') return '研发中';
    if (s === '需求中' || s.indexOf('需求') >= 0 || s.indexOf('评审') >= 0 || s.indexOf('设计') >= 0 || s.indexOf('方案') >= 0) return '需求中';
    return '';
  }

  function cleanHtmlText(value) {
    return String(value || '')
      .replace(/<img\b[^>]*>/gi, ' [图片] ')
      .replace(/<br\s*\/?\s*>/gi, ' ')
      .replace(/<\/[^>]+>/g, ' ')
      .replace(/<[^>]+>/g, '')
      .replace(/&nbsp;/gi, ' ')
      .replace(/&amp;/gi, '&')
      .replace(/\s+/g, ' ')
      .trim();
  }

  function extractDemandSummary(item) {
    if (!item) return '';
    var df = item.demand_fields || {};
    var raw = df.detail_spec || df.demand_summary || df.background || item.current_log || '';
    var clean = cleanHtmlText(raw);
    if (!clean || clean === '新建需求') return '';
    return clean;
  }

  function extractDemandBlockers(item) {
    var df = (item && item.demand_fields) || {};
    var explicitRemark = cleanHtmlText(df.wecom_remark || df.blocker || '');
    if (!explicitRemark || explicitRemark === '—') return [];
    return [explicitRemark.slice(0, 140)];
  }

  function extractPureVer(raw) {
    var s = String(raw || '').trim();
    var m = s.match(/V\s*\d+(?:\.\d+){1,3}/i);
    return m ? m[0].replace(/\s+/g, '').toUpperCase() : s.toUpperCase();
  }

  function extractLiveWeeklyData(items, versionRecords, dailyAffairs, dailySpecials, weekMeta, pzTasks) {
    var rangeStart = weekMeta.weekStart;
    var rangeEnd = weekMeta.weekEnd;
    var inWeek = function (dateStr) {
      var d = String(dateStr || '').slice(0, 10);
      return /^\d{4}-\d{2}-\d{2}$/.test(d) && d >= rangeStart && d <= rangeEnd;
    };

    var demandItems = (items || []).filter(isDemandItem);
    var demandVersionMap = {};

    (versionRecords || []).forEach(function (v) {
      if (!v) return;
      var vf = v.fields || {};
      var vNo = String(v.version_no || vf.version_no || v.name || '').trim();
      var vSys = normalizeSystem(v.system || vf.system || '');
      var vPure = extractPureVer(vNo);
      var vStatus = String(v.status || vf.status || '').trim();
      var fallbackLaunch = String(v.launch_date || vf.launch_date || vf.actual_launch_time || v.actual_launch_time || vf.planned_launch_time || v.planned_launch_time || vf.actual_launch_date || vf.planned_launch_date || vf.target_date || v.target_date || '').slice(0, 10);
      var fallbackAccept = String(v.acceptance_date || vf.acceptance_date || vf.dev_test_time || vf.acceptance_time || '').slice(0, 10);

      var rawLinked = v.linked_demand_ids;
      var linkedIds = Array.isArray(rawLinked) ? rawLinked.map(String) : (rawLinked ? [String(rawLinked)] : []);
      var matchedItems = [];
      demandItems.forEach(function (item) {
        var idStr = String(item.id);
        var matched = linkedIds.indexOf(idStr) >= 0;
        if (!matched && vNo) {
          var df = item.demand_fields || {};
          var itemSys = normalizeSystem(df.system || item.tags || '');
          var itemVerText = [df.iteration_version, df.version_no, df.version, df.release_version, df.planned_version].filter(Boolean).join(' ').trim();
          if (itemVerText) {
            if (itemVerText === vNo || itemVerText.toUpperCase().indexOf(vNo.toUpperCase()) >= 0) {
              matched = true;
            } else if (vPure && (!vSys || !itemSys || vSys === itemSys)) {
              var iPure = extractPureVer(itemVerText);
              if (iPure && iPure === vPure) matched = true;
            }
          }
        }
        if (matched) matchedItems.push(item);
      });

      var activeAccs = [];
      var activeRels = [];
      matchedItems.forEach(function (item) {
        var df = item.demand_fields || {};
        var st = String(df.status || item.status || '').trim();
        if (st.indexOf('取消') >= 0 || st.indexOf('暂缓') >= 0 || st.indexOf('作废') >= 0) return;
        var a = String(df.acceptance_date || '').slice(0, 10);
        var r = String(df.planned_launch_date || df.expected_launch_date || df.actual_launch_date || df.launch_date || '').slice(0, 10);
        if (a) activeAccs.push(a);
        if (r) activeRels.push(r);
      });
      activeAccs.sort();
      activeRels.sort();

      var vInfo = {
        versionNo: vNo,
        versionStatus: vStatus,
        launchDate: (activeRels.length ? activeRels[activeRels.length - 1] : '') || fallbackLaunch,
        acceptanceDate: (activeAccs.length ? activeAccs[activeAccs.length - 1] : '') || fallbackAccept
      };

      matchedItems.forEach(function (item) {
        var key = String(item.id);
        if (!demandVersionMap[key]) demandVersionMap[key] = vInfo;
      });
    });

    var launchedOrReady = [];
    var launchedIds = {};

    demandItems.forEach(function (item) {
      var df = item.demand_fields || {};
      var rawStatus = String(df.status || item.status || '').trim();
      if (rawStatus.indexOf('取消') >= 0 || rawStatus.indexOf('暂缓') >= 0) return;

      var vInfo = demandVersionMap[String(item.id)] || null;
      if (vInfo && vInfo.versionStatus.indexOf('取消') >= 0) return;

      var launchDate = (vInfo && vInfo.launchDate) || String(df.planned_launch_date || df.expected_launch_date || df.actual_launch_date || df.launch_date || '').slice(0, 10);
      var acceptanceDate = (vInfo && vInfo.acceptanceDate) || String(df.acceptance_date || '').slice(0, 10);

      var launchHit = inWeek(launchDate);
      var acceptHit = inWeek(acceptanceDate);

      if (launchHit || acceptHit) {
        var sys = normalizeSystem(df.system || item.tags || '');
        var groups = splitBusinessGroups(df.business_side || item.associated_party || '');
        launchedIds[String(item.id)] = true;
        launchedOrReady.push({
          key: 'launch_' + item.id,
          itemId: item.id,
          title: item.title || '未命名需求',
          system: sys,
          versionNo: (vInfo && vInfo.versionNo) || String(df.version_no || '').trim(),
          versionStatus: (vInfo && vInfo.versionStatus) || (launchHit ? '已上线' : '验收中'),
          status: rawStatus || (vInfo && vInfo.versionStatus) || (launchHit ? '已上线' : '验收中'),
          launchDate: launchHit ? launchDate : '',
          acceptanceDate: acceptHit ? acceptanceDate : '',
          businessGroups: groups,
          summary: extractDemandSummary(item),
          blockers: extractDemandBlockers(item)
        });
      }
    });

    launchedOrReady.sort(function (a, b) {
      var da = a.launchDate || a.acceptanceDate || '';
      var db = b.launchDate || b.acceptanceDate || '';
      if (da !== db) return da.localeCompare(db);
      return String(a.system).localeCompare(String(b.system));
    });

    var statusOrder = { '验收中': 1, '测试中': 2, '研发中': 3, '需求中': 4 };
    var inProgress = [];

    demandItems.forEach(function (item) {
      if (launchedIds[String(item.id)]) return;
      var df = item.demand_fields || {};
      var vInfo = demandVersionMap[String(item.id)] || null;
      var normStatus = normalizeInProgressStatus(df.status || item.status || (vInfo && vInfo.versionStatus) || '');
      if (!normStatus) return;

      var sys = normalizeSystem(df.system || item.tags || '');
      var groups = splitBusinessGroups(df.business_side || item.associated_party || '');
      inProgress.push({
        key: 'prog_' + item.id,
        itemId: item.id,
        title: item.title || '未命名需求',
        system: sys,
        versionNo: (vInfo && vInfo.versionNo) || String(df.version_no || '').trim(),
        versionStatus: (vInfo && vInfo.versionStatus) || normStatus,
        status: normStatus,
        businessGroups: groups,
        summary: extractDemandSummary(item),
        blockers: extractDemandBlockers(item)
      });
    });

    inProgress.sort(function (a, b) {
      var oa = statusOrder[a.status] || 9;
      var ob = statusOrder[b.status] || 9;
      if (oa !== ob) return oa - ob;
      return String(a.system).localeCompare(String(b.system));
    });

    var formatLocalYmd = function (raw) {
      if (!raw) return '';
      var s = String(raw).trim();
      if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s;
      var d = new Date(s);
      if (isNaN(d.getTime())) return s.slice(0, 10);
      var y = d.getFullYear();
      var m = String(d.getMonth() + 1).padStart(2, '0');
      var day = String(d.getDate()).padStart(2, '0');
      return y + '-' + m + '-' + day;
    };

    var completedAffairs = [];
    var otherAffairs = [];
    if (Array.isArray(pzTasks)) {
      var qLabelMap = {
        urgent_important: '紧急重要',
        important_not_urgent: '重要',
        urgent_not_important: '紧急',
        not_urgent_not_important: '常规'
      };
      pzTasks.forEach(function (t) {
        if (!t) return;
        var isDone = t.status === 'done' || Boolean(t.completedAt && t.status !== 'todo' && t.status !== 'in_progress');
        var isAssignedTask = Boolean(t.__assigned || t.sourceAssignedId);
        var leader = String(t.leaderName || (t.originalAssigned && t.originalAssigned.leaderName) || '').trim();
        var steps = Array.isArray(t.steps) ? t.steps : [];
        var doneSteps = steps.filter(function (s) { return s && (s.done || s.completed); }).length;

        if (isDone) {
          var doneYmd = formatLocalYmd(t.completedAt || t.updatedAt || t.deadline);
          if (!doneYmd || doneYmd < weekMeta.weekStart || doneYmd > weekMeta.weekEnd) return;
          completedAffairs.push({
            key: 'pz_done_' + t.id,
            kind: 'pz',
            pzId: t.id,
            pzTask: t,
            isDone: true,
            completedDate: doneYmd,
            isAssigned: isAssignedTask,
            leaderName: leader,
            title: t.title || '未命名任务',
            deadline: t.deadline ? String(t.deadline).slice(0, 10) : '',
            quadrant: t.quadrant || 'not_urgent_not_important',
            quadrantLabel: qLabelMap[t.quadrant] || '常规',
            priorityScore: Number(t.priorityScore) || 0,
            stepsCount: steps.length,
            doneStepsCount: doneSteps,
            status: '已完成',
            relation: isAssignedTask ? ('主管指派' + (leader ? ('·' + leader) : '')) : (t.okrName || (Array.isArray(t.stakeholders) && t.stakeholders.length ? t.stakeholders.join('、') : '')),
            latestProgress: String(t.latestProgress || '').trim(),
            summary: cleanHtmlText(t.description || '')
          });
          return;
        }

        var st = isAssignedTask ? ('指派' + (leader ? ('·' + leader) : '')) : (qLabelMap[t.quadrant] || '进行中');
        if (!isAssignedTask) {
          if (Array.isArray(t.blockedReasons) && t.blockedReasons.length) st = '等待中';
          else if (Number(t.meetingStage) === 1) st = '待约会';
          else if (Number(t.materialsPending) === 1) st = '待收材料';
        }
        otherAffairs.push({
          key: 'pz_' + t.id,
          kind: 'pz',
          pzId: t.id,
          pzTask: t,
          isAssigned: isAssignedTask,
          leaderName: leader,
          title: t.title || '未命名任务',
          deadline: t.deadline ? String(t.deadline).slice(0, 10) : '',
          quadrant: t.quadrant || 'not_urgent_not_important',
          quadrantLabel: qLabelMap[t.quadrant] || '常规',
          priorityScore: Number(t.priorityScore) || 0,
          stepsCount: steps.length,
          doneStepsCount: doneSteps,
          status: st,
          relation: isAssignedTask ? ('主管指派' + (leader ? ('·' + leader) : '')) : (t.okrName || (Array.isArray(t.stakeholders) && t.stakeholders.length ? t.stakeholders.join('、') : '')),
          latestProgress: String(t.latestProgress || '').trim(),
          summary: cleanHtmlText(t.description || '')
        });
      });
    } else {
      (dailyAffairs || []).forEach(function (item) {
        var st = String(item.status || '处理中').trim();
        if (/(取消)/.test(st)) return;
        if (/(完|结束|关闭)/.test(st)) {
          var doneYmd = formatLocalYmd(item.updated_at || item.end_date);
          if (doneYmd && doneYmd >= weekMeta.weekStart && doneYmd <= weekMeta.weekEnd) {
            completedAffairs.push({
              key: 'affair_done_' + item.id,
              kind: 'affair',
              itemId: item.id,
              isDone: true,
              completedDate: doneYmd,
              title: item.title || '未命名事务',
              status: '已完成',
              relation: String(item.special || item.associated_party || '').trim(),
              summary: cleanHtmlText(item.current_log || (item.logs && item.logs[0] && item.logs[0].log) || '')
            });
          }
          return;
        }
        otherAffairs.push({
          key: 'affair_' + item.id,
          kind: 'affair',
          itemId: item.id,
          title: item.title || '未命名事务',
          status: st || '处理中',
          relation: String(item.special || item.associated_party || '').trim(),
          summary: cleanHtmlText(item.current_log || (item.logs && item.logs[0] && item.logs[0].log) || '')
        });
      });
    }

    completedAffairs.sort(function (a, b) {
      return String(b.completedDate || '').localeCompare(String(a.completedDate || ''));
    });

    return {
      launchedOrReady: launchedOrReady,
      inProgress: inProgress,
      completedAffairs: completedAffairs,
      otherAffairs: otherAffairs
    };
  }

  function buildClientLocalFallback(data) {
    var launched = data.launchedOrReady || [];
    var inProg = data.inProgress || [];
    var affairs = data.otherAffairs || [];

    var uniq = function (arr) {
      var map = {}, out = [];
      arr.forEach(function (v) {
        var s = String(v || '').trim();
        if (s && !map[s]) { map[s] = true; out.push(s); }
      });
      return out;
    };

    var launchedSummary = '本周暂无上线或可验收需求。';
    if (launched.length) {
      var groups = uniq(launched.reduce(function (acc, d) { return acc.concat(d.businessGroups || []); }, []));
      var blockers = uniq(launched.reduce(function (acc, d) { return acc.concat(d.blockers || []); }, []));
      launchedSummary = (groups.length ? ('影响 ' + groups.join('、')) : '暂未标注跨业务组影响') + (blockers.length ? ('，存在卡点：' + blockers[0] + '。') : '，当前推进正常，暂无阻断。');
    }

    var inProgressSummary = '当前暂无进行中需求。';
    if (inProg.length) {
      var pGroups = uniq(inProg.reduce(function (acc, d) { return acc.concat(d.businessGroups || []); }, []));
      var pBlockers = uniq(inProg.reduce(function (acc, d) { return acc.concat(d.blockers || []); }, []));
      inProgressSummary = (pGroups.length ? ('涉及 ' + pGroups.join('、')) : '暂未标注影响业务组') + (pBlockers.length ? ('，需关注阻断：' + pBlockers[0] + '。') : '，整体按计划推进，暂无阻断。');
    }

    var affairsSummary = '本周暂无其他在办事务。';
    if (affairs.length) {
      affairsSummary = '共 ' + affairs.length + ' 项持续跟进中，暂无阻断。';
    }

    return {
      launchedSummary: launchedSummary,
      inProgressSummary: inProgressSummary,
      affairsSummary: affairsSummary
    };
  }

  function groupLaunchedByVersion(launchedList, liveItems) {
    var map = {};
    var groups = [];
    var liveById = {};
    (liveItems || []).forEach(function (it) {
      if (it && it.id !== undefined) liveById[String(it.id)] = it;
    });
    (launchedList || []).forEach(function (r) {
      var vNo = String(r.versionNo || '').trim() || '未关联版本';
      if (!map[vNo]) {
        var rawSt = String(r.versionStatus || r.status || '').trim();
        var isLaunched = rawSt.indexOf('已上线') >= 0 || rawSt.indexOf('已发布') >= 0 || (!rawSt && Boolean(r.launchDate));
        var displayState = isLaunched ? '已上线' : '验收中';
        map[vNo] = {
          versionNo: vNo,
          displayState: displayState,
          isLaunched: isLaunched,
          businessGroupsMap: {},
          businessGroups: [],
          items: []
        };
        groups.push(map[vNo]);
      }
      var liveItem = liveById[String(r.itemId)] || null;
      var itemGroups = (r.businessGroups && r.businessGroups.length)
        ? r.businessGroups
        : (liveItem ? splitBusinessGroups((liveItem.demand_fields && liveItem.demand_fields.business_side) || liveItem.associated_party || '') : []);
      itemGroups.forEach(function (g) {
        if (!isExcludedBusinessGroup(g) && !map[vNo].businessGroupsMap[g]) {
          map[vNo].businessGroupsMap[g] = true;
          map[vNo].businessGroups.push(g);
        }
      });
      var summary = r.summary || extractDemandSummary(liveItem);
      map[vNo].items.push({
        key: r.key,
        itemId: r.itemId,
        title: r.title,
        summary: summary
      });
    });
    groups.sort(function (a, b) {
      if (a.isLaunched !== b.isLaunched) return a.isLaunched ? -1 : 1;
      return String(a.versionNo).localeCompare(String(b.versionNo));
    });
    return groups;
  }

  var PROGRESS_STATUS_STYLE = {
    '验收中': { bg: '#F0FDFA', color: '#0D9488', border: '#99F6E4' },
    '测试中': { bg: '#FFFBEB', color: '#D97706', border: '#FDE68A' },
    '研发中': { bg: '#FFF7ED', color: '#EA580C', border: '#FED7AA' },
    '需求中': { bg: '#EFF6FF', color: '#1D4ED8', border: '#BFDBFE' },
    '已上线': { bg: '#ECFDF5', color: '#059669', border: '#A7F3D0' }
  };

  function groupInProgressByVersion(list, liveItems) {
    var map = {};
    var groups = [];
    var liveById = {};
    (liveItems || []).forEach(function (it) {
      if (it && it.id !== undefined) liveById[String(it.id)] = it;
    });
    var statusRank = { '验收中': 1, '测试中': 2, '研发中': 3, '需求中': 4 };

    (list || []).forEach(function (r) {
      var vNo = String(r.versionNo || '').trim() || '未关联版本';
      if (!map[vNo]) {
        var displayState = vNo === '未关联版本' ? '' : (normalizeInProgressStatus(r.versionStatus || r.status) || r.status || '进行中');
        map[vNo] = {
          versionNo: vNo,
          isUnversioned: vNo === '未关联版本',
          displayState: displayState,
          businessGroupsMap: {},
          businessGroups: [],
          items: []
        };
        groups.push(map[vNo]);
      }
      var liveItem = liveById[String(r.itemId)] || null;
      var itemGroups = (r.businessGroups && r.businessGroups.length)
        ? r.businessGroups
        : (liveItem ? splitBusinessGroups((liveItem.demand_fields && liveItem.demand_fields.business_side) || liveItem.associated_party || '') : []);
      itemGroups.forEach(function (g) {
        if (!isExcludedBusinessGroup(g) && !map[vNo].businessGroupsMap[g]) {
          map[vNo].businessGroupsMap[g] = true;
          map[vNo].businessGroups.push(g);
        }
      });
      var summary = r.summary || extractDemandSummary(liveItem);
      map[vNo].items.push({
        key: r.key,
        itemId: r.itemId,
        title: r.title,
        status: r.status || '',
        summary: summary
      });
    });

    // Versioned groups first, then 未关联版本
    groups.sort(function (a, b) {
      if (a.isUnversioned !== b.isUnversioned) return a.isUnversioned ? 1 : -1;
      var ra = statusRank[a.displayState] || 9;
      var rb = statusRank[b.displayState] || 9;
      if (ra !== rb) return ra - rb;
      return String(a.versionNo).localeCompare(String(b.versionNo));
    });
    return groups;
  }

  function trStatus(s) {
    return (window.KorinLabels && window.KorinLabels.status) ? window.KorinLabels.status(s) : s;
  }

  function VersionDemandGroupCard(props) {
    var index = props.index;
    var title = props.title;
    var accentBg = props.accentBg;
    var accentColor = props.accentColor;
    var emptyText = props.emptyText;
    var versionGroups = props.versionGroups || [];
    var showItemStatus = Boolean(props.showItemStatus);
    var onOpenItemById = props.onOpenItemById;
    var onOpenVersionNo = props.onOpenVersionNo;

    var totalItems = versionGroups.reduce(function (sum, vg) { return sum + (vg.items ? vg.items.length : 0); }, 0);

    return h('div', { className: 'space-y-2.5' },
      h('div', { className: 'flex items-center justify-between px-0.5' },
        h('div', { className: 'flex items-center gap-2' },
          h('span', {
            style: { background: accentBg, color: accentColor },
            className: 'flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold'
          }, index),
          h('h3', { className: 'text-[16px] font-bold tracking-[-0.015em] text-[#0F172A]' }, title)
        ),
        totalItems > 0 && h('span', { className: 'text-[12px] text-[#94A3B8] tabular-nums' }, totalItems + (totalItems === 1 ? ' item' : ' items'))
      ),

      versionGroups.length === 0
        ? h('div', { className: 'rounded-[14px] border border-[#E9EEF5] bg-white px-5 py-4 text-[13px] text-[#94A3B8]' }, emptyText)
        : h('div', { className: 'overflow-hidden rounded-[14px] border border-[#E5ECF8] bg-white divide-y divide-[#EEF2F8]' },
            versionGroups.map(function (vg) {
              var stStyle = PROGRESS_STATUS_STYLE[vg.displayState] || { color: '#64748B' };
              return h('div', { key: vg.versionNo },
                h('div', { className: 'flex flex-wrap items-center justify-between gap-2 bg-[#F8FAFD] px-4 py-2 border-b border-[#F1F5F9]' },
                  h('div', { className: 'flex items-center gap-2.5' },
                    vg.isUnversioned
                      ? h('span', { className: 'text-[12.5px] font-semibold text-[#64748B]' }, 'Unassigned')
                      : h('button', {
                          type: 'button',
                          title: 'View release details',
                          onClick: function () { if (onOpenVersionNo) onOpenVersionNo(vg.versionNo); },
                          className: 'text-[13px] font-bold text-[#0022AB] hover:underline cursor-pointer'
                        }, vg.versionNo),
                    vg.displayState && h('span', {
                      style: { color: stStyle.color },
                      className: 'text-[11.5px] font-semibold'
                    }, '· ' + trStatus(vg.displayState))
                  ),
                  vg.businessGroups.length > 0 && h('span', { className: 'text-[11.5px] text-[#64748B]' },
                    'Impact: ' + vg.businessGroups.join(', ')
                  )
                ),

                h('div', { className: 'divide-y divide-[#F1F5F9]' },
                  vg.items.map(function (item) {
                    var showRowStatus = showItemStatus && item.status && (vg.isUnversioned || item.status !== vg.displayState);
                    var itemSt = showRowStatus ? (PROGRESS_STATUS_STYLE[item.status] || { color: '#64748B' }) : null;
                    return h('button', {
                      key: item.key,
                      type: 'button',
                      onClick: function () { if (onOpenItemById) onOpenItemById(item.itemId); },
                      className: 'group flex w-full items-start justify-between gap-4 px-4 py-3 text-left transition hover:bg-[#F8FAFF]'
                    },
                      h('div', { className: 'min-w-0 flex-1 space-y-0.5' },
                        h('div', { className: 'text-[13.5px] font-medium text-[#0F172A] group-hover:text-[#0022AB] transition leading-snug' }, item.title),
                        item.summary && h('div', { className: 'text-[12px] text-[#64748B] leading-relaxed line-clamp-1' }, item.summary)
                      ),
                      itemSt && h('span', {
                        style: { color: itemSt.color },
                        className: 'shrink-0 pt-0.5 text-[11.5px] font-semibold'
                      }, trStatus(item.status))
                    );
                  })
                )
              );
            })
          )
    );
  }

  function splitTopicAndTitle(rawTitle) {
    var s = String(rawTitle || '').trim();
    var m = s.match(/^([^：:]{2,24})[：:]\s*(.+)$/);
    if (m) {
      return { topic: m[1].trim(), body: m[2].trim() };
    }
    return { topic: '', body: s };
  }

  function getDeadlineBadge(deadlineStr) {
    var d = String(deadlineStr || '').slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) return null;
    var now = new Date();
    var today = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12, 0, 0);
    var target = parseDateKey(d);
    var diffDays = target ? Math.round((target.getTime() - today.getTime()) / (24 * 3600 * 1000)) : 999;
    if (diffDays < 0) {
      return { text: 'Overdue ' + d.slice(5), bg: '#FFF1F2', color: '#BE123C', border: '#FECDD3' };
    }
    if (diffDays <= 14) {
      return { text: 'Due ' + d.slice(5), bg: '#EEF3FE', color: '#0022AB', border: '#C7D7FE' };
    }
    return { text: 'Due ' + d.slice(5), bg: '#F8FAFC', color: '#64748B', border: '#E2E8F0' };
  }

  function CompletedAffairsCard(props) {
    var affairs = props.affairs || [];
    var onOpenTasks = props.onOpenTasks;
    var onOpenItemById = props.onOpenItemById;

    return h('div', { className: 'space-y-2.5' },
      h('div', { className: 'flex items-center justify-between px-0.5' },
        h('div', { className: 'flex items-center gap-2' },
          h('span', {
            style: { background: '#ECFDF5', color: '#059669' },
            className: 'flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold'
          }, '3'),
          h('h3', { className: 'text-[16px] font-bold tracking-[-0.015em] text-[#0F172A]' }, tr('Completed This Week', '本周已完成任务'))
        ),
        affairs.length > 0 && h('span', { className: 'text-[12px] text-[#059669] tabular-nums' }, tr(affairs.length + (affairs.length === 1 ? ' item' : ' items'), affairs.length + ' 项'))
      ),

      affairs.length === 0
        ? h('div', { className: 'rounded-[14px] border border-[#E9EEF5] bg-white px-5 py-4 text-[13px] text-[#94A3B8]' }, tr('No completed tasks this week', '本周暂无已完成任务'))
        : h('div', { className: 'overflow-hidden rounded-[14px] border border-[#E5ECF8] bg-white divide-y divide-[#F1F5F9]' },
            affairs.map(function (item) {
              var doneShort = item.completedDate ? item.completedDate.slice(5).replace('-', '/') : '';
              var desc = item.latestProgress || item.summary;
              return h('button', {
                key: item.key,
                type: 'button',
                onClick: function () {
                  if (item.kind === 'pz' && onOpenTasks) onOpenTasks(item.pzTask || item.pzId || '');
                  else if (item.itemId && onOpenItemById) onOpenItemById(item.itemId);
                },
                className: 'group flex w-full items-start justify-between gap-4 px-4 py-3 text-left transition hover:bg-[#F7FDF9]'
              },
                h('div', { className: 'flex min-w-0 flex-1 items-start gap-2.5' },
                  h('span', { className: 'mt-0.5 shrink-0 text-[12px] font-bold text-[#059669]' }, '✓'),
                  h('div', { className: 'min-w-0 flex-1 space-y-0.5' },
                    h('div', { className: 'flex flex-wrap items-center gap-1.5' },
                      h('span', { className: 'text-[13.5px] font-medium text-[#0F172A] group-hover:text-[#047857] transition leading-snug' }, item.title),
                      item.isAssigned && h('span', {
                        className: 'inline-flex shrink-0 items-center rounded-full border border-[#FDE68A] bg-[#FFFBEB] px-2 py-0.5 text-[10px] font-semibold text-[#B45309]'
                      }, tr('Assigned', '领导指派') + (item.leaderName ? (' · ' + item.leaderName) : ''))
                    ),
                    desc && h('div', { className: 'text-[12px] text-[#64748B] leading-relaxed line-clamp-1' }, desc)
                  )
                ),
                h('div', { className: 'flex shrink-0 items-center gap-2.5 pt-0.5 text-[11.5px] text-[#94A3B8] tabular-nums' },
                  item.stepsCount > 0 && h('span', null, item.doneStepsCount + '/' + item.stepsCount),
                  doneShort && h('span', { className: 'text-[#059669] font-medium' }, tr('Done ', '完成于 ') + doneShort)
                )
              );
            })
          )
    );
  }

  function OngoingAffairsCard(props) {
    var affairs = props.affairs || [];
    var onOpenTasks = props.onOpenTasks;
    var onOpenItemById = props.onOpenItemById;

    var quadrantDotMap = {
      urgent_important: '#E11D48',
      important_not_urgent: '#0022AB',
      urgent_not_important: '#D97706',
      not_urgent_not_important: '#94A3B8'
    };

    var sortByDeadline = function (list) {
      return list.slice().sort(function (a, b) {
        var da = a.deadline || '9999-12-31';
        var db = b.deadline || '9999-12-31';
        if (da !== db) return da.localeCompare(db);
        return (Number(b.priorityScore) || 0) - (Number(a.priorityScore) || 0);
      });
    };

    var assignedItems = sortByDeadline(affairs.filter(function (a) { return a.isAssigned; }));
    var personalItems = sortByDeadline(affairs.filter(function (a) { return !a.isAssigned; }));

    var groups = [];
    if (assignedItems.length > 0) {
      var leader = assignedItems[0].leaderName;
      groups.push({
        key: 'assigned',
        title: tr('Assigned', '领导指派') + (leader ? (' · ' + leader) : ''),
        items: assignedItems
      });
    }
    if (personalItems.length > 0) {
      groups.push({
        key: 'personal',
        title: tr('My Tasks', '我的任务'),
        items: personalItems
      });
    }

    return h('div', { className: 'space-y-2.5' },
      h('div', { className: 'flex items-center justify-between px-0.5' },
        h('div', { className: 'flex items-center gap-2' },
          h('span', {
            style: { background: '#EEF2FF', color: '#0022AB' },
            className: 'flex h-5 w-5 items-center justify-center rounded-full text-[11px] font-bold'
          }, '4'),
          h('h3', { className: 'text-[16px] font-bold tracking-[-0.015em] text-[#0F172A]' }, tr('Ongoing Tasks', '进行中任务'))
        ),
        affairs.length > 0 && h('span', { className: 'text-[12px] text-[#94A3B8] tabular-nums' }, tr(affairs.length + (affairs.length === 1 ? ' item' : ' items') + ' · by due date', affairs.length + ' 项 · 按截止日期排序'))
      ),

      groups.length === 0
        ? h('div', { className: 'rounded-[14px] border border-[#E9EEF5] bg-white px-5 py-4 text-[13px] text-[#94A3B8]' }, tr('No ongoing tasks this week', '本周暂无进行中任务'))
        : h('div', { className: 'overflow-hidden rounded-[14px] border border-[#E5ECF8] bg-white divide-y divide-[#EEF2F8]' },
            groups.map(function (g) {
              return h('div', { key: g.key },
                groups.length > 1 && h('div', { className: 'flex items-center justify-between bg-[#F8FAFD] px-4 py-2 border-b border-[#F1F5F9]' },
                  h('span', { className: 'text-[12px] font-semibold text-[#475569]' }, g.title),
                  h('span', { className: 'text-[11.5px] text-[#94A3B8] tabular-nums' }, g.items.length)
                ),
                h('div', { className: 'divide-y divide-[#F1F5F9]' },
                  g.items.map(function (item) {
                    var dl = getDeadlineBadge(item.deadline);
                    var qDot = quadrantDotMap[item.quadrant] || '#94A3B8';
                    var desc = item.latestProgress || item.summary;
                    return h('button', {
                      key: item.key,
                      type: 'button',
                      onClick: function () {
                        if (item.kind === 'pz' && onOpenTasks) onOpenTasks(item.pzTask || item.pzId || '');
                        else if (item.itemId && onOpenItemById) onOpenItemById(item.itemId);
                      },
                      className: 'group flex w-full items-start justify-between gap-4 px-4 py-3 text-left transition hover:bg-[#F8FAFF]'
                    },
                      h('div', { className: 'flex min-w-0 flex-1 items-start gap-2.5' },
                        h('span', {
                          style: { background: qDot },
                          title: item.quadrantLabel || '',
                          className: 'mt-[7px] h-1.5 w-1.5 shrink-0 rounded-full'
                        }),
                        h('div', { className: 'min-w-0 flex-1 space-y-0.5' },
                          h('div', { className: 'text-[13.5px] font-medium text-[#0F172A] group-hover:text-[#0022AB] transition leading-snug' }, item.title),
                          desc && h('div', { className: 'text-[12px] text-[#64748B] leading-relaxed line-clamp-1' }, desc)
                        )
                      ),
                      h('div', { className: 'flex shrink-0 items-center gap-2.5 pt-0.5 text-[11.5px] tabular-nums' },
                        item.stepsCount > 0 && h('span', { className: 'text-[#94A3B8]' }, item.doneStepsCount + '/' + item.stepsCount),
                        dl && h('span', { style: { color: dl.color }, className: 'font-medium' }, dl.text)
                      )
                    );
                  })
                )
              );
            })
          )
    );
  }

  function EditableNarrativeCard(props) {
    var index = props.index;
    var title = props.title;
    var accentBg = props.accentBg;
    var accentColor = props.accentColor;
    var value = props.value;
    var generating = props.generating;
    var pills = props.pills || [];
    var versionGroups = props.versionGroups || null;
    var onChange = props.onChange;
    var onBlurSave = props.onBlurSave;
    var onClickPill = props.onClickPill;

    var _editing = useState(false);
    var editing = _editing[0], setEditing = _editing[1];
    var textareaRef = useRef(null);

    useEffect(function () {
      if (editing && textareaRef.current) {
        var el = textareaRef.current;
        el.focus();
        el.style.height = 'auto';
        el.style.height = Math.max(88, el.scrollHeight) + 'px';
      }
    }, [editing]);

    return h('div', {
      className: 'rounded-[18px] border border-[#E9EEF5] bg-white px-6 py-5 shadow-[0_2px_14px_rgba(15,23,42,0.025)] transition hover:border-[#DCE4F2]'
    },
      h('div', { className: 'flex items-center justify-between mb-3.5' },
        h('div', { className: 'flex items-center gap-2.5' },
          h('span', {
            style: { background: accentBg, color: accentColor },
            className: 'flex h-6 w-6 items-center justify-center rounded-full text-[12px] font-bold'
          }, index),
          h('h3', { className: 'text-[17px] font-bold tracking-[-0.015em] text-[#0F172A]' }, title)
        ),
        !editing && !generating && h('button', {
          type: 'button',
          onClick: function () { setEditing(true); },
          className: 'text-[11.5px] text-[#94A3B8] hover:text-[#0022AB] transition'
        }, '编辑')
      ),

      // Version + Demand grouped display (for Section 1)
      versionGroups && versionGroups.length > 0 && h('div', { className: 'mb-4 space-y-2.5' },
        versionGroups.map(function (vg) {
          var stateBg = vg.isLaunched ? '#ECFDF5' : '#F0FDFA';
          var stateColor = vg.isLaunched ? '#059669' : '#0D9488';
          var stateBorder = vg.isLaunched ? '#A7F3D0' : '#99F6E4';
          return h('div', {
            key: vg.versionNo,
            className: 'flex flex-wrap items-center gap-2 rounded-[13px] border border-[#E5ECF8] bg-[#F8FAFF] px-3.5 py-2.5'
          },
            h('span', { className: 'inline-flex items-center rounded-full bg-[#0022AB] px-2.5 py-0.5 text-[11.5px] font-bold tracking-wide text-white shadow-xs' }, vg.versionNo),
            h('span', {
              style: { background: stateBg, color: stateColor, borderColor: stateBorder },
              className: 'inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-semibold'
            }, vg.displayState),
            vg.dateText && h('span', { className: 'text-[11px] text-[#64748B]' }, vg.dateText),
            h('span', { className: 'mx-0.5 h-3.5 w-px bg-[#D4DFEE]' }),
            vg.items.map(function (item) {
              return h('button', {
                key: item.key,
                type: 'button',
                onClick: function () { if (onClickPill) onClickPill({ itemId: item.itemId }); },
                className: 'inline-flex items-center rounded-full border border-[#C7D7FE] bg-white px-3 py-1 text-[12.5px] font-semibold text-[#0022AB] transition hover:border-[#0022AB] hover:bg-[#EEF3FE]'
              }, item.title);
            })
          );
        })
      ),

      // Prominent Luckin Cobalt version & demand chips FIRST (for Section 2 & 3)
      (!versionGroups || versionGroups.length === 0) && pills.length > 0 && h('div', { className: 'mb-3.5 flex flex-wrap items-center gap-2' },
        pills.map(function (p) {
          return h('button', {
            key: p.key,
            type: 'button',
            onClick: function () { if (onClickPill) onClickPill(p); },
            className: 'group inline-flex items-center gap-1.5 rounded-full border border-[#C7D7FE] bg-[#EEF3FE] pl-1.5 pr-3 py-1 text-[12.5px] font-semibold text-[#0022AB] transition hover:border-[#0022AB] hover:bg-[#E0E9FE]'
          },
            p.tag && h('span', { className: 'rounded-full bg-[#0022AB] px-2 py-0.5 text-[10.5px] font-semibold text-white leading-none' }, p.tag),
            h('span', { className: 'max-w-[280px] truncate' }, p.label)
          );
        })
      ),

      // Concise 1-2 sentence AI impact & blocker summary
      generating
        ? h('div', { className: 'space-y-2 py-1 animate-pulse' },
            h('div', { className: 'h-3.5 w-[76%] rounded bg-[#F1F5F9]' })
          )
        : editing
          ? h('textarea', {
              ref: textareaRef,
              value: value,
              onChange: function (e) {
                onChange(e.target.value);
                e.target.style.height = 'auto';
                e.target.style.height = Math.max(64, e.target.scrollHeight) + 'px';
              },
              onBlur: function () {
                setEditing(false);
                if (onBlurSave) onBlurSave();
              },
              className: 'w-full resize-none rounded-[12px] border border-[#0022AB]/30 bg-[#F8FAFF] px-3.5 py-2.5 text-[13.5px] leading-[1.75] text-[#334155] focus:border-[#0022AB] focus:outline-none'
            })
          : h('p', {
              onClick: function () { setEditing(true); },
              title: '点击可直接修改',
              className: 'cursor-text whitespace-pre-wrap text-[13.5px] leading-[1.75] text-[#475569]'
            }, value || '暂无说明，点击右上角「刷新」生成。')
    );
  }

  function WeeklyReviewView(props) {
    var items = props.items || [];
    var versionRecords = props.versionRecords || [];
    var dailyAffairs = props.dailyAffairs || [];
    var dailySpecials = props.dailySpecials || [];
    var onOpenItem = props.onOpenItem;
    var onOpenSpecial = props.onOpenSpecial;
    var onOpenVersion = props.onOpenVersion;
    var onSaveVersion = props.onSaveVersion;
    var onDeleteVersion = props.onDeleteVersion;
    var onOpenTasks = props.onOpenTasks;
    var api = window.CoreStudioDesktopApi;

    var _editingVersion = useState(null);
    var editingVersion = _editingVersion[0], setEditingVersion = _editingVersion[1];

    var _pzTasks = useState(null);
    var pzTasks = _pzTasks[0], setPzTasks = _pzTasks[1];

    var currentWeekMeta = useMemo(function () {
      return getWeekMetaForDate(new Date());
    }, []);

    var _selectedWeek = useState(currentWeekMeta);
    var selectedWeek = _selectedWeek[0], setSelectedWeek = _selectedWeek[1];

    var _savedReviews = useState([]);
    var savedReviews = _savedReviews[0], setSavedReviews = _savedReviews[1];

    var _reviewsLoaded = useState(false);
    var reviewsLoaded = _reviewsLoaded[0], setReviewsLoaded = _reviewsLoaded[1];

    var _historyOpen = useState(false);
    var historyOpen = _historyOpen[0], setHistoryOpen = _historyOpen[1];
    var historyRef = useRef(null);

    var _launchedSummary = useState('');
    var launchedSummary = _launchedSummary[0], setLaunchedSummary = _launchedSummary[1];

    var _inProgressSummary = useState('');
    var inProgressSummary = _inProgressSummary[0], setInProgressSummary = _inProgressSummary[1];

    var _affairsSummary = useState('');
    var affairsSummary = _affairsSummary[0], setAffairsSummary = _affairsSummary[1];

    var _generatedAt = useState('');
    var generatedAt = _generatedAt[0], setGeneratedAt = _generatedAt[1];

    var _generating = useState(false);
    var generating = _generating[0], setGenerating = _generating[1];

    var _saveHint = useState('');
    var saveHint = _saveHint[0], setSaveHint = _saveHint[1];

    var _ragStatus = useState('on_track'); // 'on_track' | 'at_risk' | 'blocked'
    var ragStatus = _ragStatus[0], setRagStatus = _ragStatus[1];

    var _blockersNote = useState('');
    var blockersNote = _blockersNote[0], setBlockersNote = _blockersNote[1];

    var _notices = useState([]);
    var notices = _notices[0], setNotices = _notices[1];

    var _noticeOpen = useState(false);
    var noticeOpen = _noticeOpen[0], setNoticeOpen = _noticeOpen[1];

    var _noticeDraft = useState('');
    var noticeDraft = _noticeDraft[0], setNoticeDraft = _noticeDraft[1];

    var _noticeDraftImages = useState([]);
    var noticeDraftImages = _noticeDraftImages[0], setNoticeDraftImages = _noticeDraftImages[1];

    var _previewImage = useState(null);
    var previewImage = _previewImage[0], setPreviewImage = _previewImage[1];

    var noticeFileInputRef = useRef(null);
    var appendNoticeFileInputRef = useRef(null);
    var appendTargetNoticeIdRef = useRef('');

    var _polishingNotice = useState(false);
    var polishingNotice = _polishingNotice[0], setPolishingNotice = _polishingNotice[1];

    useEffect(function () {
      if (!previewImage) return;
      var onKeyDown = function (e) {
        if (e.key === 'Escape') setPreviewImage(null);
      };
      window.addEventListener('keydown', onKeyDown);
      return function () { window.removeEventListener('keydown', onKeyDown); };
    }, [previewImage]);

    var autoTriggeredRef = useRef({});

    useEffect(function () {
      var cancelled = false;
      if (api && (api.localTaskList || api.pzListTasks)) {
        var progressPromise = api.taskProgressList
          ? api.taskProgressList().catch(function () { return { progressMap: {} }; })
          : Promise.resolve({ progressMap: {} });
        var localPromise = api.localTaskList
          ? api.localTaskList().catch(function () { return { data: [] }; })
          : Promise.resolve({ data: [] });

        var applyProgress = function (list, pMap) {
          return (list || []).filter(Boolean).map(function (t) {
            var entries = Array.isArray(pMap[t.id]) ? pMap[t.id] : [];
            if (!entries.length) return t;
            var latest = entries[0];
            var dt = latest.createdAt ? String(latest.createdAt).slice(5, 10) : '';
            return Object.assign({}, t, { latestProgress: (dt ? ('[' + dt + '] ') : '') + latest.text });
          });
        };

        // 1. 先秒级渲染本地任务，不被远程 pz CLI 阻塞
        Promise.all([localPromise, progressPromise]).then(function (fastRes) {
          if (cancelled) return;
          var pMap = (fastRes[1] && fastRes[1].progressMap && typeof fastRes[1].progressMap === 'object') ? fastRes[1].progressMap : {};
          var localOwn = (fastRes[0] && Array.isArray(fastRes[0].data)) ? applyProgress(fastRes[0].data, pMap) : [];
          setPzTasks(localOwn);

          // 2. 远程 planZeal 任务后台异步拉取并合并
          if (api.pzListTasks || api.pzListAssigned) {
            Promise.all([
              api.pzListTasks ? api.pzListTasks('all').catch(function () { return { data: [] }; }) : Promise.resolve({ data: [] }),
              api.pzListAssigned ? api.pzListAssigned().catch(function () { return { data: [] }; }) : Promise.resolve({ data: [] })
            ]).then(function (remoteRes) {
              if (cancelled) return;
              var rawAssigned = (remoteRes[1] && Array.isArray(remoteRes[1].data)) ? remoteRes[1].data : [];
              var assignedLeaderById = {};
              rawAssigned.forEach(function (a) {
                if (a && a.id) assignedLeaderById[String(a.id)] = a.leaderName || a.assignerName || '';
              });
              var adoptedAssignedIds = {};
              var enrichedLocal = localOwn.map(function (t) {
                if (t && t.sourceAssignedId) {
                  adoptedAssignedIds[String(t.sourceAssignedId)] = true;
                  var ldr = t.leaderName || (t.originalAssigned && t.originalAssigned.leaderName) || assignedLeaderById[String(t.sourceAssignedId)] || '';
                  return Object.assign({}, t, { __assigned: true, leaderName: ldr });
                }
                return t;
              });
              var pzOwn = (remoteRes[0] && Array.isArray(remoteRes[0].data)) ? applyProgress(remoteRes[0].data, pMap) : [];
              var unassignedRemote = rawAssigned.filter(function (t) {
                return t && !adoptedAssignedIds[String(t.id)];
              });
              var assigned = applyProgress(unassignedRemote.map(function (t) { return Object.assign({}, t, { __assigned: true }); }), pMap);
              setPzTasks(enrichedLocal.concat(pzOwn, assigned));
            }).catch(function () {});
          }
        }).catch(function () {});
      }
      if (!api || !api.listWeeklyReviews) {
        setReviewsLoaded(true);
        return function () { cancelled = true; };
      }
      api.listWeeklyReviews().then(function (res) {
        if (cancelled) return;
        if (res && Array.isArray(res.reviews)) {
          setSavedReviews(res.reviews);
        }
        setReviewsLoaded(true);
      }).catch(function () {
        if (!cancelled) setReviewsLoaded(true);
      });
      return function () { cancelled = true; };
    }, []);

    useEffect(function () {
      if (!historyOpen) return;
      var onDown = function (e) {
        if (historyRef.current && !historyRef.current.contains(e.target)) setHistoryOpen(false);
      };
      window.addEventListener('mousedown', onDown);
      return function () { window.removeEventListener('mousedown', onDown); };
    }, [historyOpen]);

    var savedSnapshot = useMemo(function () {
      return savedReviews.find(function (r) { return r.weekKey === selectedWeek.weekKey; }) || null;
    }, [savedReviews, selectedWeek.weekKey]);

    var liveData = useMemo(function () {
      return extractLiveWeeklyData(items, versionRecords, dailyAffairs, dailySpecials, selectedWeek, pzTasks);
    }, [items, versionRecords, dailyAffairs, dailySpecials, selectedWeek.weekKey, pzTasks]);

    var isCurrentWeek = selectedWeek.weekKey === currentWeekMeta.weekKey;

    var activeData = isCurrentWeek
      ? liveData
      : (savedSnapshot && savedSnapshot.launchedSummary ? {
          launchedOrReady: savedSnapshot.launchedOrReady || liveData.launchedOrReady,
          inProgress: savedSnapshot.inProgress || liveData.inProgress,
          completedAffairs: savedSnapshot.completedAffairs || liveData.completedAffairs || [],
          otherAffairs: savedSnapshot.otherAffairs || liveData.otherAffairs
        } : liveData);

    var runAiGenerate = function (targetWeek, sourceData) {
      var wk = targetWeek || selectedWeek;
      var data = sourceData || liveData;
      setGenerating(true);
      setSaveHint('');
      if (api && api.generateWeeklyReview) {
        api.generateWeeklyReview({
          weekKey: wk.weekKey,
          weekStart: wk.weekStart,
          weekEnd: wk.weekEnd,
          label: wk.label,
          weekRange: wk.cnRange,
          launchedOrReady: data.launchedOrReady,
          inProgress: data.inProgress,
          otherAffairs: data.otherAffairs
        }).then(function (res) {
          if (res && Array.isArray(res.reviews)) {
            setSavedReviews(res.reviews);
          }
          var rev = res && res.review;
          if (rev) {
            setLaunchedSummary(rev.launchedSummary || '');
            setInProgressSummary(rev.inProgressSummary || '');
            setAffairsSummary(rev.affairsSummary || '');
            setGeneratedAt(rev.generatedAt || new Date().toISOString());
          }
          setGenerating(false);
        }).catch(function () {
          var fb = buildClientLocalFallback(data);
          setLaunchedSummary(fb.launchedSummary);
          setInProgressSummary(fb.inProgressSummary);
          setAffairsSummary(fb.affairsSummary);
          setGeneratedAt(new Date().toISOString());
          setGenerating(false);
        });
      } else {
        var fb = buildClientLocalFallback(data);
        setLaunchedSummary(fb.launchedSummary);
        setInProgressSummary(fb.inProgressSummary);
        setAffairsSummary(fb.affairsSummary);
        setGeneratedAt(new Date().toISOString());
        setGenerating(false);
      }
    };

    var liveBlockersText = useMemo(function () {
      var detected = [];
      liveData.launchedOrReady.concat(liveData.inProgress).forEach(function (d) {
        (d.blockers || []).forEach(function (b) {
          if (b && detected.indexOf(b) < 0) detected.push(b);
        });
      });
      return detected.join('；');
    }, [liveData.launchedOrReady, liveData.inProgress]);

    // Load saved summary or auto-generate once for the selected week
    useEffect(function () {
      if (!reviewsLoaded) return;

      if (savedSnapshot && (savedSnapshot.launchedSummary || savedSnapshot.inProgressSummary || savedSnapshot.affairsSummary || savedSnapshot.ragStatus || savedSnapshot.blockersNote || (Array.isArray(savedSnapshot.notices) && savedSnapshot.notices.length))) {
        setLaunchedSummary(savedSnapshot.launchedSummary || '');
        setInProgressSummary(savedSnapshot.inProgressSummary || '');
        setAffairsSummary(savedSnapshot.affairsSummary || '');
        if (isCurrentWeek) {
          // 本周实时同步需求阻点：若需求侧阻点已清空则自动归零并恢复 On Track
          setRagStatus(liveBlockersText ? 'at_risk' : 'on_track');
          setBlockersNote(liveBlockersText);
        } else {
          setRagStatus(savedSnapshot.ragStatus || (liveBlockersText ? 'at_risk' : 'on_track'));
          setBlockersNote(savedSnapshot.blockersNote !== undefined ? savedSnapshot.blockersNote : liveBlockersText);
        }
        if (Array.isArray(savedSnapshot.notices)) setNotices(savedSnapshot.notices);
        setGeneratedAt(savedSnapshot.generatedAt || savedSnapshot.updatedAt || '');
        return;
      }
      setRagStatus(liveBlockersText ? 'at_risk' : 'on_track');
      setBlockersNote(liveBlockersText);
      setNotices([]);
      if (!autoTriggeredRef.current[selectedWeek.weekKey]) {
        autoTriggeredRef.current[selectedWeek.weekKey] = true;
        runAiGenerate(selectedWeek, liveData);
      }
    }, [reviewsLoaded, selectedWeek.weekKey, savedSnapshot && savedSnapshot.updatedAt, isCurrentWeek, liveBlockersText]);

    var persistManualEdits = function (nextLaunched, nextInProg, nextAffairs, nextRag, nextBlockers, nextNotices) {
      if (!api || !api.saveWeeklyReview) return;
      api.saveWeeklyReview({
        weekKey: selectedWeek.weekKey,
        weekStart: selectedWeek.weekStart,
        weekEnd: selectedWeek.weekEnd,
        label: selectedWeek.label,
        launchedOrReady: activeData.launchedOrReady,
        inProgress: activeData.inProgress,
        otherAffairs: activeData.otherAffairs,
        launchedSummary: nextLaunched !== undefined ? nextLaunched : launchedSummary,
        inProgressSummary: nextInProg !== undefined ? nextInProg : inProgressSummary,
        affairsSummary: nextAffairs !== undefined ? nextAffairs : affairsSummary,
        ragStatus: nextRag !== undefined ? nextRag : ragStatus,
        blockersNote: nextBlockers !== undefined ? nextBlockers : blockersNote,
        notices: nextNotices !== undefined ? nextNotices : notices,
        generatedAt: generatedAt || new Date().toISOString(),
        engine: 'manual-edit'
      }).then(function (res) {
        if (res && Array.isArray(res.reviews)) {
          setSavedReviews(res.reviews);
        }
        setSaveHint('已自动保存 ' + formatTimeHHMM(new Date().toISOString()));
      }).catch(function () {});
    };

    var compressImageFile = function (file) {
      return new Promise(function (resolve) {
        if (!file || !/^image\//i.test(file.type || '')) return resolve(null);
        var reader = new FileReader();
        reader.onload = function () {
          var rawUrl = String(reader.result || '');
          if (!rawUrl) return resolve(null);
          var img = new Image();
          img.onload = function () {
            try {
              var maxSide = 1600;
              var w = img.naturalWidth || img.width || 0;
              var hgt = img.naturalHeight || img.height || 0;
              var dataUrl = rawUrl;
              if (w > 0 && hgt > 0 && (w > maxSide || hgt > maxSide || rawUrl.length > 420000)) {
                var ratio = Math.min(1, maxSide / Math.max(w, hgt));
                var cw = Math.max(1, Math.round(w * ratio));
                var ch = Math.max(1, Math.round(hgt * ratio));
                var canvas = document.createElement('canvas');
                canvas.width = cw;
                canvas.height = ch;
                var ctx2d = canvas.getContext('2d');
                if (ctx2d) {
                  ctx2d.fillStyle = '#FFFFFF';
                  ctx2d.fillRect(0, 0, cw, ch);
                  ctx2d.drawImage(img, 0, 0, cw, ch);
                  dataUrl = canvas.toDataURL('image/jpeg', 0.86);
                }
              }
              resolve({
                id: 'img_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6),
                name: String(file.name || '通知配图.png'),
                dataUrl: dataUrl
              });
            } catch (err) {
              resolve({
                id: 'img_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6),
                name: String(file.name || '通知配图.png'),
                dataUrl: rawUrl
              });
            }
          };
          img.onerror = function () { resolve(null); };
          img.src = rawUrl;
        };
        reader.onerror = function () { resolve(null); };
        reader.readAsDataURL(file);
      });
    };

    var readImageFiles = function (fileList) {
      var arr = Array.prototype.slice.call(fileList || []).filter(function (f) {
        return f && /^image\//i.test(f.type || '');
      });
      if (!arr.length) return Promise.resolve([]);
      return Promise.all(arr.map(compressImageFile)).then(function (list) {
        return list.filter(Boolean);
      });
    };

    var handleSelectDraftImages = function (fileList) {
      readImageFiles(fileList).then(function (imgs) {
        if (!imgs.length) return;
        setNoticeDraftImages(function (prev) { return (prev || []).concat(imgs).slice(0, 9); });
      });
    };

    var handleNoticePaste = function (e) {
      var cd = e && e.clipboardData;
      if (!cd || !cd.items) return;
      var files = [];
      for (var i = 0; i < cd.items.length; i++) {
        var it = cd.items[i];
        if (it && it.type && it.type.indexOf('image/') === 0) {
          var f = it.getAsFile && it.getAsFile();
          if (f) files.push(f);
        }
      }
      if (files.length) {
        e.preventDefault();
        handleSelectDraftImages(files);
      }
    };

    var handleAppendImagesToNotice = function (noticeId, fileList) {
      if (!noticeId) return;
      readImageFiles(fileList).then(function (imgs) {
        if (!imgs.length) return;
        var nextList = (notices || []).map(function (n) {
          if (n.id !== noticeId) return n;
          var prevImgs = Array.isArray(n.images) ? n.images : [];
          return Object.assign({}, n, { images: prevImgs.concat(imgs).slice(0, 9) });
        });
        setNotices(nextList);
        persistManualEdits(launchedSummary, inProgressSummary, affairsSummary, ragStatus, blockersNote, nextList);
      });
    };

    var handleRemoveImageFromNotice = function (noticeId, imgId) {
      var nextList = (notices || []).map(function (n) {
        if (n.id !== noticeId) return n;
        var prevImgs = Array.isArray(n.images) ? n.images : [];
        return Object.assign({}, n, {
          images: prevImgs.filter(function (im) { return im.id !== imgId; })
        });
      });
      setNotices(nextList);
      persistManualEdits(launchedSummary, inProgressSummary, affairsSummary, ragStatus, blockersNote, nextList);
    };

    var handleAddNotice = function (e) {
      if (e && e.preventDefault) e.preventDefault();
      var text = noticeDraft.trim();
      var stagedImages = (noticeDraftImages || []).slice();
      if ((!text && stagedImages.length === 0) || polishingNotice) return;
      setPolishingNotice(true);
      var finishNotice = function (noticeObj) {
        var withImages = Object.assign({}, noticeObj, {
          images: stagedImages
        });
        var nextList = [withImages].concat(notices || []);
        setNotices(nextList);
        setNoticeDraft('');
        setNoticeDraftImages([]);
        setNoticeOpen(false);
        setPolishingNotice(false);
        persistManualEdits(launchedSummary, inProgressSummary, affairsSummary, ragStatus, blockersNote, nextList);
      };
      if (!text) {
        finishNotice({
          id: 'nt_' + Date.now().toString(36),
          tag: '周会通知',
          title: '周会附图通知',
          content: '',
          businessGroups: [],
          createdAt: new Date().toISOString()
        });
        return;
      }
      if (api && api.polishWeeklyNotice) {
        api.polishWeeklyNotice(text).then(function (res) {
          var nt = (res && res.notice) || {
            id: 'nt_' + Date.now().toString(36),
            tag: '周会通知',
            title: text.slice(0, 28),
            content: text,
            businessGroups: [],
            createdAt: new Date().toISOString()
          };
          finishNotice(nt);
        }).catch(function () {
          finishNotice({
            id: 'nt_' + Date.now().toString(36),
            tag: '周会通知',
            title: text.slice(0, 28),
            content: text,
            businessGroups: [],
            createdAt: new Date().toISOString()
          });
        });
      } else {
        finishNotice({
          id: 'nt_' + Date.now().toString(36),
          tag: '周会通知',
          title: text.slice(0, 28),
          content: text,
          businessGroups: [],
          createdAt: new Date().toISOString()
        });
      }
    };

    var handleRemoveNotice = function (id) {
      var nextList = (notices || []).filter(function (n) { return n.id !== id; });
      setNotices(nextList);
      persistManualEdits(launchedSummary, inProgressSummary, affairsSummary, ragStatus, blockersNote, nextList);
    };

    var recentWeeks = useMemo(function () {
      var map = {};
      var list = [];
      for (var i = 0; i < 8; i++) {
        var wm = shiftWeekMeta(currentWeekMeta, -i);
        map[wm.weekKey] = true;
        list.push(wm);
      }
      savedReviews.forEach(function (r) {
        if (!map[r.weekKey]) {
          var d = parseDateKey(r.weekStart);
          var wm = d ? getWeekMetaForDate(d) : {
            weekKey: r.weekKey,
            weekStart: r.weekStart,
            weekEnd: r.weekEnd,
            label: r.label || r.weekKey,
            shortRange: (r.weekStart || '').slice(5).replace('-', '/') + '–' + (r.weekEnd || '').slice(5).replace('-', '/'),
            cnRange: formatCnDateRange(r.weekStart, r.weekEnd)
          };
          map[wm.weekKey] = true;
          list.push(wm);
        }
      });
      return list.sort(function (a, b) { return b.weekKey.localeCompare(a.weekKey); });
    }, [currentWeekMeta, savedReviews]);

    var affectedGroupCount = useMemo(function () {
      var set = {};
      activeData.launchedOrReady.concat(activeData.inProgress).forEach(function (r) {
        (r.businessGroups || []).forEach(function (g) {
          if (!isExcludedBusinessGroup(g)) set[g] = true;
        });
      });
      return Object.keys(set).length;
    }, [activeData]);

    var findLiveItemById = function (id) {
      return (items || []).find(function (it) { return String(it.id) === String(id); }) || null;
    };

    var findVersionByNo = function (vNo) {
      var target = String(vNo || '').trim();
      if (!target) return null;
      var targetPure = extractPureVer(target);
      return (versionRecords || []).find(function (v) {
        if (!v) return false;
        var vf = v.fields || {};
        var candidates = [v.version_no, vf.version_no, v.name].map(function (s) { return String(s || '').trim(); }).filter(Boolean);
        if (candidates.indexOf(target) >= 0) return true;
        return candidates.some(function (c) { return extractPureVer(c) === targetPure; });
      }) || null;
    };

    var handleOpenVersionNo = function (vNo) {
      if (!vNo) return;
      if (onOpenVersion) {
        onOpenVersion(vNo);
        return;
      }
      var matched = findVersionByNo(vNo);
      if (matched) setEditingVersion(matched);
    };

    var openPillTarget = function (p) {
      if (p.kind === 'pz' && onOpenTasks) {
        onOpenTasks(p.pzTask || p.pzId || '');
        return;
      }
      if (p.kind === 'special' && onOpenSpecial) {
        onOpenSpecial(p.specialName);
        return;
      }
      var live = findLiveItemById(p.itemId);
      if (live && onOpenItem) onOpenItem(live);
    };

    var launchedVersionGroups = useMemo(function () {
      return groupLaunchedByVersion(activeData.launchedOrReady, items);
    }, [activeData.launchedOrReady, items]);

    var inProgressVersionGroups = useMemo(function () {
      return groupInProgressByVersion(activeData.inProgress, items);
    }, [activeData.inProgress, items]);

    var affairPills = activeData.otherAffairs.map(function (a) {
      return {
        key: a.key,
        kind: a.kind,
        itemId: a.itemId,
        specialName: a.specialName,
        tag: a.status,
        label: a.title
      };
    });

    var totalCount = activeData.launchedOrReady.length + activeData.inProgress.length + (activeData.completedAffairs ? activeData.completedAffairs.length : 0) + activeData.otherAffairs.length;

    return h('div', { className: 'mx-auto w-full max-w-[980px] px-5 pt-6 pb-24 space-y-6' },
      // Editorial Hero Header
      h('header', { className: 'space-y-1.5' },
        h('div', { className: 'flex flex-wrap items-end justify-between gap-4' },
          h('div', null,
            h('h1', { className: 'text-[26px] font-bold tracking-[-0.03em] text-[#0F172A]' }, selectedWeek.weekKey + tr(' Weekly Review', ' 本周汇报')),
            h('div', { className: 'mt-1 flex items-center gap-2 text-[13px] text-[#64748B] tabular-nums' },
              h('span', null, selectedWeek.weekStart + ' – ' + selectedWeek.weekEnd),
              isCurrentWeek && h('span', { className: 'rounded-full bg-[#EEF2FF] px-2 py-0.5 text-[11px] font-semibold text-[#0022AB]' }, tr('This Week', '本周'))
            )
          ),

          // Quiet Week & History Switcher + Add Notice
          h('div', { ref: historyRef, className: 'relative flex items-center gap-1.5 text-[13px] text-[#64748B]' },
            h('button', {
              type: 'button',
              onClick: function () { setNoticeOpen(function (v) { return !v; }); },
              className: 'inline-flex h-8 items-center gap-1 rounded-full border border-[#C7D7FE] bg-[#EEF3FE] px-3 text-[12px] font-semibold text-[#0022AB] transition hover:border-[#0022AB] hover:bg-[#E0E9FE]'
            }, tr('+ Notice', '+ 重点同步')),
            h('button', {
              type: 'button',
              title: tr('Previous week', '上一周'),
              onClick: function () { setSelectedWeek(function (w) { return shiftWeekMeta(w, -1); }); },
              className: 'flex h-8 w-8 items-center justify-center rounded-full hover:bg-white hover:text-[#0F172A] transition'
            }, '‹'),
            h('button', {
              type: 'button',
              onClick: function () { setHistoryOpen(function (v) { return !v; }); },
              className: 'inline-flex h-8 items-center gap-1.5 rounded-full border border-[#E2E8F0] bg-white px-3.5 text-[12.5px] font-medium text-[#334155] shadow-[0_2px_8px_rgba(15,23,42,0.03)] transition hover:border-[#0022AB]/40 hover:text-[#0022AB]'
            },
              h('span', null, tr('History', '历史周报')),
              h('span', { className: 'text-[10px] opacity-70' }, '▾')
            ),
            h('button', {
              type: 'button',
              title: tr('Next week', '下一周'),
              onClick: function () { setSelectedWeek(function (w) { return shiftWeekMeta(w, 1); }); },
              className: 'flex h-8 w-8 items-center justify-center rounded-full hover:bg-white hover:text-[#0F172A] transition'
            }, '›'),
            !isCurrentWeek && h('button', {
              type: 'button',
              onClick: function () { setSelectedWeek(currentWeekMeta); },
              className: 'ml-1 text-[12.5px] font-medium text-[#0022AB] hover:underline'
            }, tr('This Week', '回到本周')),

            historyOpen && h('div', {
              className: 'absolute right-0 top-[40px] z-50 w-[280px] rounded-[18px] border border-[#E2E8F0] bg-white p-2 shadow-[0_18px_44px_rgba(15,23,42,0.12)]'
            },
              h('div', { className: 'flex items-center justify-between px-2.5 py-1.5 text-[11px] font-semibold text-[#94A3B8]' },
                h('span', null, 'Weekly Archive'),
                h('span', null, savedReviews.length + ' saved')
              ),
              h('div', { className: 'max-h-[300px] overflow-y-auto space-y-0.5' },
                recentWeeks.map(function (wm) {
                  var snap = savedReviews.find(function (r) { return r.weekKey === wm.weekKey; });
                  var active = wm.weekKey === selectedWeek.weekKey;
                  var isCur = wm.weekKey === currentWeekMeta.weekKey;
                  return h('button', {
                    key: wm.weekKey,
                    type: 'button',
                    onClick: function () {
                      setSelectedWeek(wm);
                      setHistoryOpen(false);
                    },
                    className: 'flex w-full items-center justify-between rounded-[11px] px-3 py-2 text-left transition ' + (
                      active ? 'bg-[#EEF2FF] text-[#0022AB]' : 'text-[#334155] hover:bg-[#F8FAFC]'
                    )
                  },
                    h('div', null,
                      h('div', { className: 'flex items-center gap-1.5 text-[12.5px] font-semibold' },
                        h('span', null, wm.weekKey),
                        isCur && h('span', { className: 'rounded bg-[#0022AB]/10 px-1.5 py-0.5 text-[10px] text-[#0022AB]' }, 'Current')
                      ),
                      h('div', { className: 'text-[11px] text-[#94A3B8]' }, wm.shortRange)
                    ),
                    snap && h('span', { className: 'h-2 w-2 rounded-full bg-[#10B981]', title: 'Saved snapshot' })
                  );
                })
              )
            )
          )
        )
      ),

      // 极简状态条（去外框，仅底部细分割线）
      h('section', { className: 'flex flex-wrap items-center gap-3 border-b border-[#E5ECF8] pb-4' },
        h('div', { className: 'inline-flex items-center rounded-full bg-[#F1F5FB] p-0.5 shrink-0' },
          [
            { key: 'on_track', label: 'On Track', dot: '#059669', activeBg: '#FFFFFF', activeColor: '#047857', activeBorder: '#D1FAE5' },
            { key: 'at_risk', label: 'At Risk', dot: '#D97706', activeBg: '#FFFFFF', activeColor: '#B45309', activeBorder: '#FDE68A' },
            { key: 'blocked', label: 'Blocked', dot: '#E11D48', activeBg: '#FFFFFF', activeColor: '#BE123C', activeBorder: '#FECDD3' }
          ].map(function (st) {
            var active = ragStatus === st.key;
            return h('button', {
              key: st.key,
              type: 'button',
              onClick: function () {
                setRagStatus(st.key);
                persistManualEdits(launchedSummary, inProgressSummary, affairsSummary, st.key, blockersNote);
              },
              style: active ? { background: st.activeBg, color: st.activeColor, borderColor: st.activeBorder } : undefined,
              className: 'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11.5px] transition ' + (
                active ? 'font-semibold shadow-xs' : 'border-transparent font-medium text-[#94A3B8] hover:text-[#475569]'
              )
            },
              h('span', {
                style: { background: active ? st.dot : '#CBD5E1' },
                className: 'h-1.5 w-1.5 rounded-full'
              }),
              h('span', null, st.label)
            );
          })
        ),
        h('div', { className: 'flex items-center gap-2 min-w-[240px] flex-1' },
          h('span', { className: 'shrink-0 text-[11.5px] font-medium text-[#94A3B8]' }, 'Blockers'),
          h('input', {
            type: 'text',
            value: blockersNote,
            onChange: function (e) { setBlockersNote(e.target.value); },
            onBlur: function () {
              persistManualEdits(launchedSummary, inProgressSummary, affairsSummary, ragStatus, blockersNote);
            },
            placeholder: 'No blockers (click to add note)',
            className: 'w-full rounded-[8px] border border-transparent bg-transparent px-2 py-0.5 text-[13px] text-[#0F172A] placeholder:text-[#94A3B8] hover:bg-white/70 focus:border-[#C7D7FE] focus:bg-white focus:outline-none'
          })
        )
      ),

      // Weekly Announcements / Notices (only visible when adding or has notices)
      (noticeOpen || notices.length > 0) && h('section', { className: 'space-y-3' },
        // Hidden file inputs for notice images
        h('input', {
          ref: noticeFileInputRef,
          type: 'file',
          accept: 'image/*',
          multiple: true,
          className: 'hidden',
          onChange: function (e) {
            handleSelectDraftImages(e.target.files);
            e.target.value = '';
          }
        }),
        h('input', {
          ref: appendNoticeFileInputRef,
          type: 'file',
          accept: 'image/*',
          multiple: true,
          className: 'hidden',
          onChange: function (e) {
            handleAppendImagesToNotice(appendTargetNoticeIdRef.current, e.target.files);
            e.target.value = '';
          }
        }),

        noticeOpen && h('form', {
          onSubmit: handleAddNotice,
          className: 'rounded-[16px] border border-[#C7D7FE] bg-white px-4 py-2.5 shadow-[0_4px_16px_rgba(0,34,171,0.06)] focus-within:border-[#0022AB] space-y-2.5'
        },
          h('div', { className: 'flex items-center gap-2.5' },
            h('span', { className: 'shrink-0 rounded-full bg-[#EEF3FE] px-2.5 py-0.5 text-[11px] font-semibold text-[#0022AB]' }, 'AI Polish'),
            h('input', {
              type: 'text',
              autoFocus: true,
              value: noticeDraft,
              disabled: polishingNotice,
              onChange: function (e) { setNoticeDraft(e.target.value); },
              onPaste: handleNoticePaste,
              onKeyDown: function (e) {
                if (e.key === 'Enter' && !(e.nativeEvent && e.nativeEvent.isComposing)) {
                  e.preventDefault();
                  handleAddNotice();
                } else if (e.key === 'Escape') {
                  setNoticeOpen(false);
                }
              },
              placeholder: 'Add weekly notice (Cmd+V to paste image), press Enter to polish...',
              style: { border: 'none', boxShadow: 'none', outline: 'none', background: 'transparent' },
              className: 'lk-clean-textarea flex-1 text-[12.5px] text-[#0F172A] placeholder:text-[11.5px] placeholder:text-[#94A3B8]'
            }),
            h('button', {
              type: 'button',
              disabled: polishingNotice,
              onClick: function () { if (noticeFileInputRef.current) noticeFileInputRef.current.click(); },
              className: 'h-[30px] shrink-0 rounded-full border border-[#DCE4F2] bg-[#F8FAFC] px-3 text-[11.5px] font-medium text-[#475569] hover:border-[#0022AB]/40 hover:text-[#0022AB] transition'
            }, '+ Image'),
            h('button', {
              type: 'submit',
              disabled: polishingNotice || (!noticeDraft.trim() && noticeDraftImages.length === 0),
              className: 'h-[30px] shrink-0 rounded-full bg-[#0022AB] px-3.5 text-[11.5px] font-semibold text-white hover:bg-[#00187A] disabled:opacity-40'
            }, polishingNotice ? 'Polishing...' : 'Publish'),
            h('button', {
              type: 'button',
              onClick: function () { setNoticeOpen(false); setNoticeDraftImages([]); },
              className: 'px-1.5 text-[13px] text-[#94A3B8] hover:text-[#334155]'
            }, '×')
          ),
          noticeDraftImages.length > 0 && h('div', { className: 'flex flex-wrap items-center gap-2 pt-1 border-t border-[#F1F5F9]' },
            noticeDraftImages.map(function (im) {
              return h('div', {
                key: im.id,
                className: 'group/img relative h-[64px] w-[96px] overflow-hidden rounded-[8px] border border-[#E2E8F0] bg-[#F8FAFC]'
              },
                h('img', {
                  src: im.dataUrl,
                  alt: im.name || 'Notice image',
                  onClick: function () { setPreviewImage(im); },
                  className: 'h-full w-full cursor-zoom-in object-cover'
                }),
                h('button', {
                  type: 'button',
                  title: 'Remove image',
                  onClick: function () {
                    setNoticeDraftImages(function (prev) { return prev.filter(function (x) { return x.id !== im.id; }); });
                  },
                  className: 'absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-black/60 text-[10px] text-white hover:bg-[#DC2626]'
                }, '×')
              );
            })
          )
        ),

        notices.length > 0 && h('div', { className: 'space-y-2.5' },
          notices.map(function (nt) {
            var isWarn = /下线|风险|停服|警告|alert|warn|deprecat/i.test(nt.tag || '');
            var stripeColor = isWarn ? '#E11D48' : '#0022AB';
            var tagBg = isWarn ? '#FFF1F2' : '#EEF3FE';
            var tagColor = isWarn ? '#BE123C' : '#0022AB';
            var groups = Array.isArray(nt.businessGroups) ? nt.businessGroups.filter(function (g) { return !isExcludedBusinessGroup(g); }) : [];
            var imgs = Array.isArray(nt.images) ? nt.images.filter(function (im) { return im && im.dataUrl; }) : [];
            return h('div', {
              key: nt.id,
              style: { borderLeftColor: stripeColor },
              className: 'group relative flex flex-wrap items-start justify-between gap-3 rounded-[16px] border border-[#E5ECF8] border-l-[4px] bg-white px-5 py-3.5 shadow-[0_2px_12px_rgba(15,23,42,0.03)]'
            },
              h('div', { className: 'min-w-0 flex-1 space-y-2' },
                h('div', { className: 'space-y-1' },
                  h('div', { className: 'flex flex-wrap items-center gap-2' },
                    h('span', {
                      style: { background: tagBg, color: tagColor },
                      className: 'rounded-full px-2.5 py-0.5 text-[11px] font-bold'
                    }, nt.tag || 'Notice'),
                    h('span', { className: 'text-[14.5px] font-semibold text-[#0F172A]' }, nt.title)
                  ),
                  nt.content && h('p', { className: 'text-[13px] leading-relaxed text-[#475569]' }, nt.content)
                ),
                imgs.length > 0 && h('div', { className: 'flex flex-wrap items-center gap-2.5 pt-0.5' },
                  imgs.map(function (im) {
                    return h('div', {
                      key: im.id,
                      className: 'group/thumb relative overflow-hidden rounded-[10px] border border-[#E2E8F0] bg-[#F8FAFC] shadow-[0_1px_4px_rgba(15,23,42,0.05)]'
                    },
                      h('img', {
                        src: im.dataUrl,
                        alt: im.name || 'Notice image',
                        title: 'Click to zoom',
                        onClick: function () { setPreviewImage(im); },
                        className: 'block h-[116px] max-w-[240px] cursor-zoom-in object-cover transition-transform duration-150 hover:scale-[1.02]'
                      }),
                      h('button', {
                        type: 'button',
                        title: 'Delete image',
                        onClick: function (e) {
                          e.stopPropagation();
                          handleRemoveImageFromNotice(nt.id, im.id);
                        },
                        className: 'opacity-0 group-hover/thumb:opacity-100 absolute right-1.5 top-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-black/60 text-[11px] text-white hover:bg-[#DC2626] transition'
                      }, '×')
                    );
                  })
                )
              ),
              h('div', { className: 'flex items-center gap-2 shrink-0' },
                groups.length > 0 && h('div', { className: 'flex flex-wrap items-center gap-1.5' },
                  h('span', { className: 'text-[11px] text-[#94A3B8]' }, 'Impact'),
                  groups.map(function (g) {
                    return h('span', {
                      key: g,
                      className: 'rounded-full border border-[#DCE4F2] bg-[#F8FAFC] px-2.5 py-0.5 text-[11px] font-medium text-[#334155]'
                    }, g);
                  })
                ),
                h('button', {
                  type: 'button',
                  title: 'Add images',
                  onClick: function () {
                    appendTargetNoticeIdRef.current = nt.id;
                    if (appendNoticeFileInputRef.current) appendNoticeFileInputRef.current.click();
                  },
                  className: 'opacity-0 group-hover:opacity-100 rounded-full border border-[#DCE4F2] bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#64748B] hover:border-[#0022AB]/40 hover:text-[#0022AB] transition'
                }, '+ Image'),
                h('button', {
                  type: 'button',
                  title: 'Delete notice',
                  onClick: function () { handleRemoveNotice(nt.id); },
                  className: 'opacity-0 group-hover:opacity-100 flex h-6 w-6 items-center justify-center rounded-full text-[13px] text-[#94A3B8] hover:bg-[#FEF2F2] hover:text-[#DC2626] transition'
                }, '×')
              )
            );
          })
        )
      ),

      // Main 4 Sections
      h('section', { className: 'space-y-5' },
        h(VersionDemandGroupCard, {
          index: '1',
          title: tr('Released & Ready for UAT', '本周上线与可验收'),
          accentBg: '#ECFDF5',
          accentColor: '#059669',
          emptyText: tr('No released or UAT-ready specs this week', '本周暂无上线或可验收需求'),
          versionGroups: launchedVersionGroups,
          showItemStatus: false,
          onOpenItemById: function (itemId) { openPillTarget({ itemId: itemId }); },
          onOpenVersionNo: handleOpenVersionNo
        }),

        h(VersionDemandGroupCard, {
          index: '2',
          title: tr('In-Progress Specs', '推进中需求'),
          accentBg: '#FFF7ED',
          accentColor: '#EA580C',
          emptyText: tr('No in-progress specs this week', '本周暂无推进中需求'),
          versionGroups: inProgressVersionGroups,
          showItemStatus: true,
          onOpenItemById: function (itemId) { openPillTarget({ itemId: itemId }); },
          onOpenVersionNo: handleOpenVersionNo
        }),

        h(CompletedAffairsCard, {
          affairs: activeData.completedAffairs || [],
          onOpenTasks: onOpenTasks,
          onOpenItemById: function (itemId) { openPillTarget({ itemId: itemId }); }
        }),

        h(OngoingAffairsCard, {
          affairs: activeData.otherAffairs,
          onOpenTasks: onOpenTasks,
          onOpenItemById: function (itemId) { openPillTarget({ itemId: itemId }); }
        })
      ),

      // Quiet Centered Footer
      h('footer', { className: 'pt-2 text-center text-[12px] text-[#94A3B8]' },
        tr(
          totalCount + ' items total' + (affectedGroupCount > 0 ? (' · ' + affectedGroupCount + ' business groups impacted') : '') + ' · Auto-archived weekly',
          '共 ' + totalCount + ' 项' + (affectedGroupCount > 0 ? (' · 涉及 ' + affectedGroupCount + ' 个业务方') : '') + ' · 每周自动归档'
        )
      ),

      // New Version Editor Modal (same as Releases page)
      window.VersionEditorModal && h(window.VersionEditorModal, {
        open: Boolean(editingVersion),
        editingVersion: editingVersion,
        items: items,
        versionRecords: versionRecords,
        onClose: function () { setEditingVersion(null); },
        onSave: function (payload) {
          if (onSaveVersion) onSaveVersion(payload);
          setEditingVersion(null);
        },
        onDelete: onDeleteVersion ? function (ver) {
          onDeleteVersion(ver);
          setEditingVersion(null);
        } : null
      }),

      // Notice Image Lightbox Preview
      previewImage && (function () {
        var overlay = h('div', {
          style: { position: 'fixed', inset: 0, zIndex: 220 },
          className: 'flex items-center justify-center bg-black/75 p-6 backdrop-blur-[2px]',
          onClick: function () { setPreviewImage(null); }
        },
          h('div', {
            className: 'relative flex max-h-[90vh] max-w-[92vw] flex-col items-center gap-2.5',
            onClick: function (e) { e.stopPropagation(); }
          },
            h('button', {
              type: 'button',
              title: '关闭预览 (Esc)',
              onClick: function () { setPreviewImage(null); },
              className: 'absolute -right-3 -top-3 flex h-8 w-8 items-center justify-center rounded-full bg-white text-[15px] font-bold text-[#334155] shadow-lg hover:bg-[#F1F5F9]'
            }, '×'),
            h('img', {
              src: previewImage.dataUrl,
              alt: previewImage.name || '通知配图预览',
              className: 'max-h-[84vh] max-w-[90vw] rounded-[12px] bg-white object-contain shadow-2xl'
            }),
            previewImage.name && h('div', { className: 'rounded-full bg-black/50 px-3 py-1 text-[11.5px] text-white/90' }, previewImage.name)
          )
        );
        return (window.ReactDOM && window.ReactDOM.createPortal && document.body)
          ? window.ReactDOM.createPortal(overlay, document.body)
          : overlay;
      })()
    );
  }

  window.WeeklyReviewView = WeeklyReviewView;
})();
