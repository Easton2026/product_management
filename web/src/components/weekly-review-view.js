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
    if (s.indexOf('取消') >= 0 || s.indexOf('暂缓') >= 0 || s.indexOf('挂起') >= 0 || s.indexOf('规划') >= 0 || s.indexOf('已上线') >= 0 || s.indexOf('已完成') >= 0 || s.indexOf('已发布') >= 0) return '';
    if (s === '验收中' || s.indexOf('验收') >= 0) return '验收中';
    if (s === '测试中' || s.indexOf('测试') >= 0 || s.indexOf('提测') >= 0 || s.indexOf('联调') >= 0) return '测试中';
    // 「待研发就绪」仍是需求侧状态，不应因包含「研发」被归入研发中
    if (s.indexOf('待研发') >= 0) return '设计中';
    if (s === '研发中' || s.indexOf('研发') >= 0 || s.indexOf('开发') >= 0 || s === '进行中') return '研发中';
    if (s === '设计中' || s === '需求输出中' || s === '需求中' || s.indexOf('需求') >= 0 || s.indexOf('评审') >= 0 || s.indexOf('设计') >= 0 || s.indexOf('方案') >= 0) return '设计中';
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
    const df = item.demand_fields || {};
    const explicit = cleanHtmlText(df.wecom_remark || df.blocker || df.remark || '');
    // Imported specs can hold a tagged note followed by dates in the same log.
    const legacy = window.KorinWeeklyBrief.splitNote(cleanHtmlText(item.current_log)).notes;
    return window.KorinWeeklyBrief.notes(explicit ? [explicit] : legacy);
  }

  function extractPureVer(raw) {
    var s = String(raw || '').trim();
    var m = s.match(/V\s*\d+(?:\.\d+){1,3}/i);
    return m ? m[0].replace(/\s+/g, '').toUpperCase() : s.toUpperCase();
  }

  function extractLiveWeeklyData(items, versionRecords, dailyAffairs, dailySpecials, weekMeta, pzTasks, scheduleOnly) {
    var rangeStart = weekMeta.weekStart;
    var rangeEnd = weekMeta.weekEnd;
    var inWeek = function (dateStr) {
      var d = String(dateStr || '').slice(0, 10);
      return /^\d{4}-\d{2}-\d{2}$/.test(d) && d >= rangeStart && d <= rangeEnd;
    };

    var demandItems = (items || []).filter(isDemandItem);
    var demandVersionMap = {};
    var allVersionInfos = [];

    (versionRecords || []).forEach(function (v) {
      if (!v) return;
      var vf = v.fields || {};
      var vNo = String(v.version_no || vf.version_no || v.name || '').trim();
      var vSys = normalizeSystem(v.system || vf.system || '');
      var vPure = extractPureVer(vNo);
      var vStatus = String(v.status || vf.status || '').trim();
      var fallbackLaunch = String(v.launch_date || vf.launch_date || vf.actual_launch_time || v.actual_launch_time || vf.planned_launch_time || v.planned_launch_time || vf.actual_launch_date || vf.planned_launch_date || vf.target_date || v.target_date || '').slice(0, 10);
      var fallbackAccept = String(v.acceptance_date || vf.acceptance_date || vf.dev_test_time || vf.acceptance_time || '').slice(0, 10);
      var fallbackDispatch = String(v.dispatch_date || vf.dispatch_date || vf.review_time || '').slice(0, 10);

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
        fallbackLaunch, fallbackAccept, fallbackDispatch,
        releaseSystem: vSys,
        versionNo: vNo,
        versionStatus: vStatus,
        launchDate: (activeRels.length ? activeRels[activeRels.length - 1] : '') || fallbackLaunch,
        acceptanceDate: (activeAccs.length ? activeAccs[activeAccs.length - 1] : '') || fallbackAccept
      };
      allVersionInfos.push(vInfo);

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
      var dispatchDate = '';

      // For the agenda use this spec's own dates, then the release's explicit dates.
      // A sibling spec's last date is not a commitment for every spec in a version.
      if (scheduleOnly) {
        if (/已上线|已发布|作废/.test(rawStatus)) return;
        launchDate = String(df.planned_launch_date || df.expected_launch_date || df.launch_date || vInfo?.fallbackLaunch || '').slice(0, 10);
        acceptanceDate = String(df.acceptance_date || vInfo?.fallbackAccept || '').slice(0, 10);
        dispatchDate = String(df.dispatch_date || df.review_time || vInfo?.fallbackDispatch || '').slice(0, 10);
      }
      var launchHit = inWeek(launchDate);
      var acceptHit = inWeek(acceptanceDate);
      var dispatchHit = scheduleOnly && inWeek(dispatchDate);

      if (launchHit || acceptHit || dispatchHit) {
        var sys = normalizeSystem(df.system || item.tags || '');
        var groups = splitBusinessGroups(df.business_side || item.associated_party || '');
        launchedIds[String(item.id)] = true;
        launchedOrReady.push({
          key: 'launch_' + item.id,
          itemId: item.id,
          title: item.title || '未命名需求',
          system: sys,
          versionNo: (vInfo && vInfo.versionNo) || String(df.version_no || '').trim(),
          versionStatus: (vInfo && vInfo.versionStatus) || rawStatus,
          status: rawStatus || (vInfo && vInfo.versionStatus) || '',
          launchDate: launchHit ? launchDate : '',
          acceptanceDate: acceptHit ? acceptanceDate : '',
          dispatchDate: dispatchHit ? dispatchDate : '',
          businessGroups: groups,
          releaseSystem: vInfo && vInfo.releaseSystem,
          moduleName: df.system_module || df.module || '',
          summary: extractDemandSummary(item),
          blockers: extractDemandBlockers(item)
        });
      }
    });

    if (scheduleOnly) {
      var coveredVersions = {};
      launchedOrReady.forEach(function (row) {
        if (row.versionNo) coveredVersions[(row.releaseSystem || row.system || '') + '::' + row.versionNo] = true;
      });
      allVersionInfos.forEach(function (vInfo, idx) {
        if (!vInfo || !vInfo.versionNo) return;
        if (/取消|作废|已上线|已发布/.test(vInfo.versionStatus || '')) return;
        var vKey = (vInfo.releaseSystem || '') + '::' + vInfo.versionNo;
        if (coveredVersions[vKey]) return;
        var lHit = inWeek(vInfo.fallbackLaunch);
        var aHit = inWeek(vInfo.fallbackAccept);
        var dHit = inWeek(vInfo.fallbackDispatch);
        if (!lHit && !aHit && !dHit) return;
        coveredVersions[vKey] = true;
        launchedOrReady.push({
          key: 'ver_sched_' + idx + '_' + vInfo.versionNo,
          itemId: 'ver_sched_' + idx + '_' + vInfo.versionNo,
          versionOnly: true,
          title: vInfo.versionNo,
          system: vInfo.releaseSystem || '',
          releaseSystem: vInfo.releaseSystem || '',
          versionNo: vInfo.versionNo,
          versionStatus: vInfo.versionStatus || '',
          status: vInfo.versionStatus || '',
          launchDate: lHit ? vInfo.fallbackLaunch : '',
          acceptanceDate: aHit ? vInfo.fallbackAccept : '',
          dispatchDate: dHit ? vInfo.fallbackDispatch : '',
          businessGroups: [],
          moduleName: '',
          summary: '',
          blockers: []
        });
      });
      return { launchedOrReady };
    }
    launchedOrReady.sort(function (a, b) {
      var da = a.launchDate || a.acceptanceDate || '';
      var db = b.launchDate || b.acceptanceDate || '';
      if (da !== db) return da.localeCompare(db);
      return String(a.system).localeCompare(String(b.system));
    });

    var statusOrder = { '验收中': 1, '测试中': 2, '研发中': 3, '设计中': 4, '需求输出中': 4, '需求中': 4 };
    var inProgress = [];

    demandItems.forEach(function (item) {
      if (launchedIds[String(item.id)]) return;
      var df = item.demand_fields || {};
      var vInfo = demandVersionMap[String(item.id)] || null;
      var rawStatus = String(df.status || item.status || (vInfo && vInfo.versionStatus) || '').trim();
      var normStatus = normalizeInProgressStatus(rawStatus);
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
        releaseSystem: vInfo && vInfo.releaseSystem,
        moduleName: df.system_module || df.module || '',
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
        urgent_important: '紧急且重要',
        important_not_urgent: '重要不紧急',
        urgent_not_important: '紧急不重要',
        not_urgent_not_important: '不紧急不重要'
      };
      var weeklyTaskById = {};
      pzTasks.forEach(function (t) { if (t && t.id) weeklyTaskById[String(t.id)] = t; });
      pzTasks.forEach(function (t) {
        if (!t) return;
        var isDone = t.status === 'done' || Boolean(t.completedAt && t.status !== 'todo' && t.status !== 'in_progress');
        var isAssignedTask = Boolean(t.__assigned || t.sourceAssignedId);
        var leader = String(t.leaderName || t.assignerName || t.originalAssigned?.leaderName || t.originalAssigned?.assignerName || '').trim();
        var steps = Array.isArray(t.steps) ? t.steps : [];
        var doneSteps = steps.filter(function (s) { return s && (s.done || s.completed); }).length;
        var parentTask = t.parentId ? weeklyTaskById[String(t.parentId)] : null;
        var parentTitle = parentTask && parentTask.title ? String(parentTask.title) : '';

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
            parentTitle: parentTitle,
            createdAt: t.createdAt || '',
            deadline: t.deadline ? String(t.deadline).slice(0, 10) : '',
            quadrant: t.quadrant || 'not_urgent_not_important',
            quadrantLabel: qLabelMap[t.quadrant] || '不紧急不重要',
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
        }
        otherAffairs.push({
          key: 'pz_' + t.id,
          kind: 'pz',
          pzId: t.id,
          pzTask: t,
          isAssigned: isAssignedTask,
          leaderName: leader,
          title: t.title || '未命名任务',
          parentTitle: parentTitle,
          createdAt: t.createdAt || '',
          deadline: t.deadline ? String(t.deadline).slice(0, 10) : '',
          quadrant: t.quadrant || 'not_urgent_not_important',
          quadrantLabel: qLabelMap[t.quadrant] || '不紧急不重要',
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
              stakeholders: item.associated_party || [],
              quadrant: item.quadrant,
              assignerName: item.assignerName,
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
          stakeholders: item.associated_party || [],
          quadrant: item.quadrant,
          assignerName: item.assignerName,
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
              const assignedById = new Map(rawAssigned.filter(a => a && a.id).map(a => [String(a.id), a]));
              var adoptedAssignedIds = {};
              var enrichedLocal = localOwn.map(function (t) {
                if (t && t.sourceAssignedId) {
                  adoptedAssignedIds[String(t.sourceAssignedId)] = true;
                  const source = assignedById.get(String(t.sourceAssignedId));
                  const leaderName = t.leaderName || t.assignerName || t.originalAssigned?.leaderName ||
                    source?.leaderName || source?.assignerName || '';
                  return Object.assign({}, t, { __assigned: true, leaderName,
                    __assignedStakeholders: source?.stakeholders });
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

    // A past week must never inherit this week's open work or coordination notes.
    const archived = !isCurrentWeek && !!savedSnapshot;
    const activeData = isCurrentWeek ? liveData : {
      launchedOrReady: archived ? savedSnapshot.launchedOrReady || [] : liveData.launchedOrReady,
      inProgress: archived ? savedSnapshot.inProgress || [] : [],
      completedAffairs: archived ? savedSnapshot.completedAffairs : liveData.completedAffairs,
      otherAffairs: archived ? savedSnapshot.otherAffairs || [] : []
    };
    const nextWeek = useMemo(() => shiftWeekMeta(selectedWeek, 1), [selectedWeek]);
    const nextSpecs = useMemo(() => isCurrentWeek
      ? extractLiveWeeklyData(items, versionRecords, [], [], nextWeek, [], true).launchedOrReady
      : [], [items, versionRecords, nextWeek, isCurrentWeek]);
    const [saving, setSaving] = useState(false);
    const [saveFailed, setSaveFailed] = useState(false);
    const [readingImages, setReadingImages] = useState(false);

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

    // Source blockers are grouped from the selected data. The editor only adds manual context.
    React.useLayoutEffect(function () {
      if (!reviewsLoaded) return;
      const saved = savedSnapshot || {};
      setLaunchedSummary(saved.launchedSummary || '');
      setInProgressSummary(saved.inProgressSummary || '');
      setAffairsSummary(saved.affairsSummary || '');
      setRagStatus(saved.ragStatus || 'on_track');
      setBlockersNote(saved.blockersNote || '');
      setNotices(Array.isArray(saved.notices) ? saved.notices : []);
      setGeneratedAt(saved.generatedAt || saved.updatedAt || '');
      if (isCurrentWeek && !savedSnapshot && !autoTriggeredRef.current[selectedWeek.weekKey]) {
        autoTriggeredRef.current[selectedWeek.weekKey] = true;
        runAiGenerate(selectedWeek, liveData);
      }
    }, [reviewsLoaded, selectedWeek.weekKey, savedSnapshot]);

    useEffect(() => {
      setSaveHint('');
      setSaveFailed(false);
      setNoticeOpen(false);
      setNoticeDraft('');
      setNoticeDraftImages([]);
    }, [selectedWeek.weekKey]);

    var persistManualEdits = function (nextLaunched, nextInProg, nextAffairs, nextRag, nextBlockers, nextNotices) {
      const fail = () => {
        setSaveFailed(true);
        setSaveHint(tr('Save failed. Try again.', '保存失败，请重试'));
      };
      if (!api || !api.saveWeeklyReview) return fail();
      setSaving(true);
      setSaveHint(tr('Saving…', '保存中…'));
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
        if (!res || res.ok === false) return fail();
        setSaveFailed(false);
        setSaveHint(tr('Saved ', '已保存 ') + formatTimeHHMM(new Date().toISOString()));
      }).catch(fail).finally(() => setSaving(false));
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
      setReadingImages(true);
      readImageFiles(fileList).finally(() => setReadingImages(false)).then(function (imgs) {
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
      setReadingImages(true);
      readImageFiles(fileList).finally(() => setReadingImages(false)).then(function (imgs) {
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

    const weeklyGroups = useMemo(() => window.KorinWeeklyBrief.groupReleases(activeData),
      [activeData.launchedOrReady, activeData.inProgress]);
    const locked = saving || generating || polishingNotice || readingImages || !reviewsLoaded;
    const action = (label, click, className, opts) => h('button', {
      type: 'button', disabled: locked, onClick: click, className: className || 'wr-link', ...opts
    }, label);
    const pictures = (images, remove) => images?.length > 0 && h('div', {className: 'wr-pictures'},
      images.filter(im => im?.dataUrl).map(im => h('div', {key: im.id},
        action(h('img', {src: im.dataUrl, alt: im.name || tr('Preview', '查看配图')}), () => setPreviewImage(im), '', {disabled:false}),
        remove && action('×', () => remove(im.id), '', {title: tr('Remove', '移除图片')}))));
    const editor = h('div', {className: 'wr-editor'},
      h('div', {className: 'wr-options'},
        h('strong', null, tr('Overall status', '整体进度')),
        [['on_track', tr('On track', '正常推进')], ['at_risk', tr('At risk', '有风险')], ['blocked', tr('Blocked', '已阻塞')]]
          .map(([value, label]) => action(label, () => {
            setRagStatus(value);
            persistManualEdits(undefined, undefined, undefined, value);
          }, 'wr-status', { key: value, 'aria-pressed': value === ragStatus }))),
      h('textarea', {rows: 2, value: blockersNote, disabled: locked,
        placeholder: tr('Additional points for discussion. Spec notes appear automatically.', '补充需要协调的事项，需求中的卡点会自动显示。'),
        'aria-label': tr('Discussion notes', '补充协调事项'),
        onChange: e => setBlockersNote(e.target.value),
        onBlur: e => {
          // A status/notice action already saves the entire report. Avoid disabling it mid-click.
          if (e.relatedTarget?.closest('.wr-editor, .wr-actions')) return;
          if (blockersNote !== (savedSnapshot?.blockersNote || '')) persistManualEdits();
        }}),
      h('input', { type: 'file', accept: 'image/*', multiple: true, ref: noticeFileInputRef, hidden: true,
        onChange: e => { handleSelectDraftImages(e.target.files); e.target.value = ''; }}),
      h('input', { type: 'file', accept: 'image/*', multiple: true, ref: appendNoticeFileInputRef, hidden: true,
        onChange: e => { handleAppendImagesToNotice(appendTargetNoticeIdRef.current, e.target.files); e.target.value = ''; }}),
      noticeOpen ? h('form', {onSubmit: handleAddNotice},
        h('textarea', { autoFocus: true, rows: 3, value: noticeDraft, disabled: locked,
          onChange: e => setNoticeDraft(e.target.value), onPaste: handleNoticePaste,
          onKeyDown: e => {
            if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
              e.preventDefault(); handleAddNotice();
            }
          },
          placeholder: tr('Paste an image or write a notice. Shift+Enter for a new line.', '输入重点同步内容，支持粘贴图片。Shift + Enter 换行。') }),
        pictures(noticeDraftImages, id => setNoticeDraftImages(list => list.filter(im => im.id !== id))),
        h('div', {className: 'wr-options'},
          action(tr('Attach', '添加图片'), () => noticeFileInputRef.current.click()),
          action(tr('Cancel', '取消'), () => { setNoticeOpen(false); setNoticeDraft(''); setNoticeDraftImages([]); }),
          h('button', { type: 'submit', className: 'wr-primary', disabled: locked || (!noticeDraft.trim() && !noticeDraftImages.length) },
            polishingNotice ? tr('Adding…', '正在添加…') : tr('Polish & add', '润色并添加'))))
        : action(tr('+ Add notice', '＋ 添加重点同步'), () => setNoticeOpen(true)),
      saveFailed && action(tr('Retry', '重试保存'), () => persistManualEdits(), 'wr-primary'));
    const renderNotices = edit => notices.map((nt, index) => {
      const parties = (Array.isArray(nt.businessGroups) ? nt.businessGroups : []).filter(g => !isExcludedBusinessGroup(g));
      return h('div', { className: 'wr-notice', key: nt.id || index },
        h('small', null, nt.tag || tr('Notice', '重点同步')),
        h('div', null, h('strong', null, nt.title),
          nt.content && nt.content !== nt.title && h('p', null, nt.content),
          parties.length > 0 && h('small', null, parties.join('、')),
          pictures(nt.images, edit && (id => handleRemoveImageFromNotice(nt.id, id)))),
        edit && h('div', { className: 'wr-options' },
          action(tr('Add images', '追加配图'), () => {
            appendTargetNoticeIdRef.current = nt.id;
            appendNoticeFileInputRef.current.click();
          }),
          action(tr('Delete', '删除'), () => handleRemoveNotice(nt.id))));
    });

    return h(React.Fragment, null,
      h(window.KorinReport.Report, {
        key: selectedWeek.weekKey, hasDraft: !!(noticeDraft.trim() || noticeDraftImages.length), week: selectedWeek, current: currentWeekMeta, isCurrent: isCurrentWeek,
        archived, items, data: activeData, groups: weeklyGroups, nextWeek, nextSpecs,
        today: isCurrentWeek ? formatDateKey(new Date()) : selectedWeek.weekEnd,
        note: blockersNote, status: ragStatus, editor, renderNotices, saveHint, locked, preview: !!previewImage,
        onFinishEdit: () => {
          if (blockersNote !== (savedSnapshot?.blockersNote || '')) persistManualEdits();
        },
        historyRef, historyOpen, setHistoryOpen, weeks: recentWeeks, saved: savedReviews,
        onWeek: setSelectedWeek, onShift: delta => setSelectedWeek(w => shiftWeekMeta(w, delta)),
        onBack: props.onBack, onOpenTask: openPillTarget, onOpenVersion: handleOpenVersionNo,
        onOpenItem: itemId => openPillTarget({ itemId })
      }),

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
