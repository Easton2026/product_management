(function () {
  var React = window.React;
  var ReactDOM = window.ReactDOM;
  if (!React || !ReactDOM) return;
  var h = React.createElement;
  var useState = React.useState;
  var useEffect = React.useEffect;
  var useMemo = React.useMemo;
  var useRef = React.useRef;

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
    var logs = Array.isArray(item && item.logs) ? item.logs : [];
    var out = [];
    logs.forEach(function (l) {
      if (!l) return;
      var tag = String(l.tag || l.type || l.category || '').trim();
      var text = cleanHtmlText(l.log || l.content || l.text || '');
      if (!text) return;
      if (tag === '卡点' || /阻断|卡点|阻塞/.test(text)) {
        var idx = text.indexOf('【卡点/备注】');
        var cleanBlocker = idx >= 0 ? text.slice(idx + '【卡点/备注】'.length).trim() : text;
        if (cleanBlocker) out.push(cleanBlocker.slice(0, 140));
      }
    });
    return out.slice(0, 2);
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
      var vStatus = String(v.status || vf.status || '').trim();
      var vLaunch = String(v.launch_date || vf.launch_date || vf.actual_launch_date || vf.planned_launch_date || '').slice(0, 10);
      var vAccept = String(v.acceptance_date || vf.acceptance_date || vf.dev_test_time || vf.acceptance_time || '').slice(0, 10);
      var vInfo = { versionNo: vNo, versionStatus: vStatus, launchDate: vLaunch, acceptanceDate: vAccept };

      var rawLinked = v.linked_demand_ids;
      var linkedIds = Array.isArray(rawLinked) ? rawLinked : (rawLinked ? [rawLinked] : []);
      linkedIds.forEach(function (id) {
        var key = String(id);
        if (!demandVersionMap[key]) demandVersionMap[key] = vInfo;
      });
      if (vNo) {
        demandItems.forEach(function (item) {
          var df = item.demand_fields || {};
          var itemVer = String(df.version_no || df.release_version || '').trim();
          if (itemVer && itemVer === vNo && !demandVersionMap[String(item.id)]) {
            demandVersionMap[String(item.id)] = vInfo;
          }
        });
      }
    });

    var launchedOrReady = [];
    var launchedIds = {};

    demandItems.forEach(function (item) {
      var df = item.demand_fields || {};
      var rawStatus = String(df.status || item.status || '').trim();
      if (rawStatus.indexOf('取消') >= 0 || rawStatus.indexOf('暂缓') >= 0) return;

      var vInfo = demandVersionMap[String(item.id)] || null;
      if (vInfo && vInfo.versionStatus.indexOf('取消') >= 0) return;

      var launchDate = (vInfo && vInfo.launchDate) || String(df.actual_launch_date || df.launch_date || '').slice(0, 10);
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

    var otherAffairs = [];
    if (Array.isArray(pzTasks)) {
      var qLabelMap = {
        urgent_important: '紧急重要',
        important_not_urgent: '重要',
        urgent_not_important: '紧急',
        not_urgent_not_important: '常规'
      };
      pzTasks.forEach(function (t) {
        if (!t || (!t.__assigned && t.status === 'done')) return;
        var st = t.__assigned ? ('指派' + (t.leaderName ? ('·' + t.leaderName) : '')) : (qLabelMap[t.quadrant] || '进行中');
        if (!t.__assigned) {
          if (Array.isArray(t.blockedReasons) && t.blockedReasons.length) st = '等待中';
          else if (Number(t.meetingStage) === 1) st = '待约会';
          else if (Number(t.materialsPending) === 1) st = '待收材料';
        }
        var steps = Array.isArray(t.steps) ? t.steps : [];
        var doneSteps = steps.filter(function (s) { return s && (s.done || s.completed); }).length;
        otherAffairs.push({
          key: 'pz_' + t.id,
          kind: 'pz',
          pzId: t.id,
          isAssigned: Boolean(t.__assigned),
          leaderName: String(t.leaderName || '').trim(),
          title: t.title || '未命名任务',
          deadline: t.deadline ? String(t.deadline).slice(0, 10) : '',
          quadrant: t.quadrant || 'not_urgent_not_important',
          quadrantLabel: qLabelMap[t.quadrant] || '常规',
          priorityScore: Number(t.priorityScore) || 0,
          stepsCount: steps.length,
          doneStepsCount: doneSteps,
          status: st,
          relation: t.__assigned ? ('主管指派·' + (t.leaderName || '')) : (t.okrName || (Array.isArray(t.stakeholders) && t.stakeholders.length ? t.stakeholders.join('、') : '')),
          latestProgress: String(t.latestProgress || '').trim(),
          summary: cleanHtmlText(t.description || '')
        });
      });
    } else {
      (dailyAffairs || []).forEach(function (item) {
        var st = String(item.status || '处理中').trim();
        if (/(完|结束|关闭|取消)/.test(st)) return;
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

    return {
      launchedOrReady: launchedOrReady,
      inProgress: inProgress,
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

    return h('div', {
      className: 'rounded-[18px] border border-[#E9EEF5] bg-white px-6 py-5 shadow-[0_2px_14px_rgba(15,23,42,0.025)]'
    },
      h('div', { className: 'flex items-center gap-2.5 mb-4' },
        h('span', {
          style: { background: accentBg, color: accentColor },
          className: 'flex h-6 w-6 items-center justify-center rounded-full text-[12px] font-bold'
        }, index),
        h('h3', { className: 'text-[15px] font-semibold text-[#0F172A]' }, title)
      ),

      versionGroups.length === 0
        ? h('div', { className: 'py-4 text-[13.5px] text-[#94A3B8]' }, emptyText)
        : h('div', { className: 'space-y-3.5' },
            versionGroups.map(function (vg) {
              var stStyle = PROGRESS_STATUS_STYLE[vg.displayState] || { bg: '#F1F5F9', color: '#475569', border: '#CBD5E1' };
              return h('div', {
                key: vg.versionNo,
                className: 'rounded-[16px] border border-[#DCE6F8] bg-[#F8FAFF]/80 overflow-hidden'
              },
                // Version box header: Version No + Status + Business Groups (only if non-empty)
                h('div', { className: 'flex flex-wrap items-center justify-between gap-2 border-b border-[#E5ECF8] bg-[#EEF3FE]/55 px-4 py-2.5' },
                  h('div', { className: 'flex flex-wrap items-center gap-2' },
                    vg.isUnversioned
                      ? h('span', {
                          className: 'inline-flex items-center rounded-full px-3 py-0.5 text-[12px] font-bold tracking-wide bg-[#475569] text-white'
                        }, vg.versionNo)
                      : h('button', {
                          type: 'button',
                          title: '点击查看版本详情',
                          onClick: function () { if (onOpenVersionNo) onOpenVersionNo(vg.versionNo); },
                          className: 'inline-flex items-center gap-1 rounded-full px-3 py-0.5 text-[12px] font-bold tracking-wide bg-[#0022AB] text-white cursor-pointer transition hover:bg-[#00187A] hover:shadow-[0_2px_8px_rgba(0,34,171,0.28)]'
                        }, vg.versionNo),
                    vg.displayState && h('span', {
                      style: { background: stStyle.bg, color: stStyle.color, borderColor: stStyle.border },
                      className: 'inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold'
                    }, vg.displayState)
                  ),
                  vg.businessGroups.length > 0 && h('div', { className: 'flex flex-wrap items-center gap-1.5' },
                    h('span', { className: 'text-[11px] text-[#64748B]' }, '影响业务组'),
                    vg.businessGroups.map(function (g) {
                      return h('span', {
                        key: g,
                        className: 'rounded-full border border-[#D4DFEE] bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#334155]'
                      }, g);
                    })
                  )
                ),

                // Demands inside version box: multi-column compact cards
                h('div', {
                  className: 'grid gap-3 p-3.5 bg-[#FAFBFD] ' + (vg.items.length >= 3 ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3' : 'grid-cols-1 sm:grid-cols-2')
                },
                  vg.items.map(function (item) {
                    var itemSt = showItemStatus && item.status && (vg.isUnversioned || item.status !== vg.displayState)
                      ? (PROGRESS_STATUS_STYLE[item.status] || { bg: '#F1F5F9', color: '#475569', border: '#E2E8F0' })
                      : null;
                    return h('button', {
                      key: item.key,
                      type: 'button',
                      onClick: function () { if (onOpenItemById) onOpenItemById(item.itemId); },
                      className: 'group flex flex-col justify-between rounded-[12px] border border-[#E5ECF8] bg-white px-3.5 py-3 text-left shadow-[0_1px_4px_rgba(15,23,42,0.025)] transition hover:border-[#0022AB]/45 hover:shadow-[0_4px_12px_rgba(0,34,171,0.07)]'
                    },
                      h('div', { className: 'flex items-start justify-between gap-2' },
                        h('div', { className: 'text-[13.5px] font-semibold leading-snug text-[#0F172A] group-hover:text-[#0022AB] transition' }, item.title),
                        itemSt && h('span', {
                          style: { background: itemSt.bg, color: itemSt.color, borderColor: itemSt.border },
                          className: 'shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold leading-none'
                        }, item.status)
                      ),
                      item.summary && h('div', { className: 'mt-1.5 text-[12px] leading-relaxed text-[#64748B] line-clamp-2' }, item.summary)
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
      return { text: '已逾期 ' + d.slice(5), bg: '#FFF1F2', color: '#BE123C', border: '#FECDD3' };
    }
    if (diffDays <= 14) {
      return { text: '截止 ' + d.slice(5), bg: '#EEF3FE', color: '#0022AB', border: '#C7D7FE' };
    }
    return { text: '截止 ' + d.slice(5), bg: '#F8FAFC', color: '#64748B', border: '#E2E8F0' };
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
        title: '主管指派' + (leader ? (' · ' + leader) : ''),
        badgeBg: '#B45309',
        headerBg: '#FFFBEB',
        border: '#FDE68A',
        items: assignedItems
      });
    }
    if (personalItems.length > 0) {
      groups.push({
        key: 'personal',
        title: '个人待办',
        badgeBg: '#0022AB',
        headerBg: '#EEF3FE',
        border: '#DCE6F8',
        items: personalItems
      });
    }

    return h('div', {
      className: 'rounded-[18px] border border-[#E9EEF5] bg-white px-6 py-5 shadow-[0_2px_14px_rgba(15,23,42,0.025)]'
    },
      h('div', { className: 'flex items-center justify-between gap-2.5 mb-4' },
        h('div', { className: 'flex items-center gap-2.5' },
          h('span', {
            style: { background: '#EEF2FF', color: '#0022AB' },
            className: 'flex h-6 w-6 items-center justify-center rounded-full text-[12px] font-bold'
          }, '3'),
          h('h3', { className: 'text-[15px] font-semibold text-[#0F172A]' }, '正在执行的其他事务')
        ),
        affairs.length > 0 && h('span', { className: 'text-[11.5px] text-[#94A3B8]' }, '按截止日期由近到远排序')
      ),

      groups.length === 0
        ? h('div', { className: 'py-4 text-[13.5px] text-[#94A3B8]' }, '本周暂无正在执行的其他事务')
        : h('div', { className: 'space-y-3.5' },
            groups.map(function (g) {
              return h('div', {
                key: g.key,
                style: { borderColor: g.border },
                className: 'rounded-[16px] border bg-[#FAFBFD] overflow-hidden'
              },
                h('div', {
                  style: { background: g.headerBg, borderColor: g.border },
                  className: 'flex items-center justify-between border-b px-4 py-2.5'
                },
                  h('span', {
                    style: { background: g.badgeBg },
                    className: 'inline-flex items-center rounded-full px-3 py-0.5 text-[12px] font-bold text-white'
                  }, g.title),
                  h('span', { className: 'text-[11.5px] font-semibold text-[#64748B]' }, g.items.length + ' 项')
                ),
                h('div', {
                  className: 'grid gap-3 p-3.5 ' + (g.items.length >= 3 ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3' : 'grid-cols-1 sm:grid-cols-2')
                },
                  g.items.map(function (item) {
                    var parsed = splitTopicAndTitle(item.title);
                    var dl = getDeadlineBadge(item.deadline);
                    var qDot = quadrantDotMap[item.quadrant] || '#94A3B8';
                    return h('button', {
                      key: item.key,
                      type: 'button',
                      onClick: function () {
                        if (item.kind === 'pz' && onOpenTasks) onOpenTasks();
                        else if (item.itemId && onOpenItemById) onOpenItemById(item.itemId);
                      },
                      className: 'group flex flex-col justify-between gap-2.5 rounded-[12px] border border-[#E5ECF8] bg-white px-3.5 py-3 text-left shadow-[0_1px_4px_rgba(15,23,42,0.025)] transition hover:border-[#0022AB]/45 hover:shadow-[0_4px_12px_rgba(0,34,171,0.07)]'
                    },
                      h('div', { className: 'space-y-1.5' },
                        h('div', { className: 'flex items-center justify-between gap-2' },
                          parsed.topic
                            ? h('span', { className: 'inline-block max-w-[68%] truncate rounded-md bg-[#EEF3FE] px-2 py-0.5 text-[11px] font-semibold text-[#0022AB]' }, parsed.topic)
                            : h('span', { className: 'inline-flex items-center gap-1.5 text-[11px] font-medium text-[#64748B]' },
                                h('span', { style: { background: qDot }, className: 'h-1.5 w-1.5 rounded-full' }),
                                h('span', null, item.quadrantLabel || '常规')
                              ),
                          dl && h('span', {
                            style: { background: dl.bg, color: dl.color, borderColor: dl.border },
                            className: 'shrink-0 rounded-full border px-2 py-0.5 text-[10.5px] font-semibold leading-none'
                          }, dl.text)
                        ),
                        h('div', { className: 'text-[13.5px] font-semibold leading-snug text-[#0F172A] group-hover:text-[#0022AB] transition' }, parsed.body),
                        item.latestProgress && h('div', { className: 'text-[12px] leading-relaxed text-[#475569] line-clamp-2' }, item.latestProgress)
                      ),
                      h('div', { className: 'flex items-center justify-between gap-2 pt-1 text-[11px] text-[#94A3B8]' },
                        h('span', { className: 'inline-flex items-center gap-1.5' },
                          h('span', { style: { background: qDot }, className: 'h-1.5 w-1.5 rounded-full' }),
                          h('span', null, item.quadrantLabel || item.status || '进行中')
                        ),
                        item.stepsCount > 0 && h('span', { className: 'font-medium text-[#64748B]' }, '步骤 ' + item.doneStepsCount + '/' + item.stepsCount)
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
          h('h3', { className: 'text-[15px] font-semibold text-[#0F172A]' }, title)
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

    var _polishingNotice = useState(false);
    var polishingNotice = _polishingNotice[0], setPolishingNotice = _polishingNotice[1];

    var autoTriggeredRef = useRef({});

    useEffect(function () {
      if (api && (api.localTaskList || api.pzListTasks)) {
        Promise.all([
          api.localTaskList ? api.localTaskList().catch(function () { return { data: [] }; }) : Promise.resolve({ data: [] }),
          api.pzListTasks ? api.pzListTasks('todo').catch(function () { return { data: [] }; }) : Promise.resolve({ data: [] }),
          api.pzListAssigned ? api.pzListAssigned().catch(function () { return { data: [] }; }) : Promise.resolve({ data: [] }),
          api.taskProgressList ? api.taskProgressList().catch(function () { return { progressMap: {} }; }) : Promise.resolve({ progressMap: {} })
        ]).then(function (results) {
          var pMap = (results[3] && results[3].progressMap && typeof results[3].progressMap === 'object') ? results[3].progressMap : {};
          var withProg = function (t) {
            var entries = Array.isArray(pMap[t.id]) ? pMap[t.id] : [];
            if (!entries.length) return t;
            var latest = entries[0];
            var dt = latest.createdAt ? String(latest.createdAt).slice(5, 10) : '';
            return Object.assign({}, t, { latestProgress: (dt ? ('[' + dt + '] ') : '') + latest.text });
          };
          var localOwn = (results[0] && Array.isArray(results[0].data)) ? results[0].data.filter(function (t) { return t && t.status !== 'done'; }).map(withProg) : [];
          var pzOwn = (results[1] && Array.isArray(results[1].data)) ? results[1].data.map(withProg) : [];
          var assigned = (results[2] && Array.isArray(results[2].data)) ? results[2].data.map(function (t) {
            return withProg(Object.assign({}, t, { __assigned: true }));
          }) : [];
          setPzTasks(localOwn.concat(pzOwn, assigned));
        }).catch(function () {});
      }
      if (!api || !api.listWeeklyReviews) {
        setReviewsLoaded(true);
        return;
      }
      api.listWeeklyReviews().then(function (res) {
        if (res && Array.isArray(res.reviews)) {
          setSavedReviews(res.reviews);
        }
        setReviewsLoaded(true);
      }).catch(function () {
        setReviewsLoaded(true);
      });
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

    var activeData = savedSnapshot && savedSnapshot.launchedSummary ? {
      launchedOrReady: savedSnapshot.launchedOrReady || liveData.launchedOrReady,
      inProgress: savedSnapshot.inProgress || liveData.inProgress,
      otherAffairs: isCurrentWeek && Array.isArray(pzTasks) ? liveData.otherAffairs : (savedSnapshot.otherAffairs || liveData.otherAffairs)
    } : liveData;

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

    // Load saved summary or auto-generate once for the selected week
    useEffect(function () {
      if (!reviewsLoaded) return;
      var detectedBlockers = [];
      liveData.launchedOrReady.concat(liveData.inProgress).forEach(function (d) {
        (d.blockers || []).forEach(function (b) {
          if (b && detectedBlockers.indexOf(b) < 0) detectedBlockers.push(b);
        });
      });

      if (savedSnapshot && (savedSnapshot.launchedSummary || savedSnapshot.inProgressSummary || savedSnapshot.affairsSummary || savedSnapshot.ragStatus || savedSnapshot.blockersNote || (Array.isArray(savedSnapshot.notices) && savedSnapshot.notices.length))) {
        setLaunchedSummary(savedSnapshot.launchedSummary || '');
        setInProgressSummary(savedSnapshot.inProgressSummary || '');
        setAffairsSummary(savedSnapshot.affairsSummary || '');
        setRagStatus(savedSnapshot.ragStatus || (detectedBlockers.length ? 'at_risk' : 'on_track'));
        setBlockersNote(savedSnapshot.blockersNote !== undefined ? savedSnapshot.blockersNote : detectedBlockers.join('；'));
        setNotices(Array.isArray(savedSnapshot.notices) ? savedSnapshot.notices : []);
        setGeneratedAt(savedSnapshot.generatedAt || savedSnapshot.updatedAt || '');
        return;
      }
      setRagStatus(detectedBlockers.length ? 'at_risk' : 'on_track');
      setBlockersNote(detectedBlockers.join('；'));
      setNotices([]);
      if (!autoTriggeredRef.current[selectedWeek.weekKey]) {
        autoTriggeredRef.current[selectedWeek.weekKey] = true;
        runAiGenerate(selectedWeek, liveData);
      }
    }, [reviewsLoaded, selectedWeek.weekKey, savedSnapshot && savedSnapshot.updatedAt]);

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

    var handleAddNotice = function (e) {
      if (e && e.preventDefault) e.preventDefault();
      var text = noticeDraft.trim();
      if (!text || polishingNotice) return;
      setPolishingNotice(true);
      var finishNotice = function (noticeObj) {
        var nextList = [noticeObj].concat(notices || []);
        setNotices(nextList);
        setNoticeDraft('');
        setNoticeOpen(false);
        setPolishingNotice(false);
        persistManualEdits(launchedSummary, inProgressSummary, affairsSummary, ragStatus, blockersNote, nextList);
      };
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
      return (versionRecords || []).find(function (v) {
        if (!v) return false;
        var vf = v.fields || {};
        var candidates = [v.version_no, vf.version_no, v.name].map(function (s) { return String(s || '').trim(); }).filter(Boolean);
        return candidates.indexOf(target) >= 0;
      }) || null;
    };

    var handleOpenVersionNo = function (vNo) {
      var matched = findVersionByNo(vNo);
      if (matched) setEditingVersion(matched);
    };

    var openPillTarget = function (p) {
      if (p.kind === 'pz' && onOpenTasks) {
        onOpenTasks();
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

    var totalCount = activeData.launchedOrReady.length + activeData.inProgress.length + activeData.otherAffairs.length;

    return h('div', { className: 'mx-auto w-full max-w-[1440px] px-5 pt-6 pb-28 space-y-7' },
      // Editorial Hero Header
      h('header', { className: 'space-y-1.5' },
        h('div', { className: 'flex flex-wrap items-end justify-between gap-4' },
          h('div', null,
            h('h1', { className: 'text-[28px] font-bold tracking-[-0.03em] text-[#0F172A]' }, selectedWeek.label + '回顾'),
            h('div', { className: 'mt-1.5 flex items-center gap-2 text-[13.5px] text-[#64748B]' },
              h('span', null, selectedWeek.cnRange),
              isCurrentWeek && h('span', { className: 'rounded-full bg-[#EEF2FF] px-2 py-0.5 text-[11px] font-semibold text-[#0022AB]' }, '本周')
            )
          ),

          // Quiet Week & History Switcher + Add Notice
          h('div', { ref: historyRef, className: 'relative flex items-center gap-1.5 text-[13px] text-[#64748B]' },
            h('button', {
              type: 'button',
              onClick: function () { setNoticeOpen(function (v) { return !v; }); },
              className: 'inline-flex h-8 items-center gap-1 rounded-full border border-[#C7D7FE] bg-[#EEF3FE] px-3 text-[12px] font-semibold text-[#0022AB] transition hover:border-[#0022AB] hover:bg-[#E0E9FE]'
            }, '+ 添加通知'),
            h('button', {
              type: 'button',
              title: '上一周',
              onClick: function () { setSelectedWeek(function (w) { return shiftWeekMeta(w, -1); }); },
              className: 'flex h-8 w-8 items-center justify-center rounded-full hover:bg-white hover:text-[#0F172A] transition'
            }, '‹'),
            h('button', {
              type: 'button',
              onClick: function () { setHistoryOpen(function (v) { return !v; }); },
              className: 'inline-flex h-8 items-center gap-1.5 rounded-full border border-[#E2E8F0] bg-white px-3.5 text-[12.5px] font-medium text-[#334155] shadow-[0_2px_8px_rgba(15,23,42,0.03)] transition hover:border-[#0022AB]/40 hover:text-[#0022AB]'
            },
              h('span', null, '历史回顾'),
              h('span', { className: 'text-[10px] opacity-70' }, '▾')
            ),
            h('button', {
              type: 'button',
              title: '下一周',
              onClick: function () { setSelectedWeek(function (w) { return shiftWeekMeta(w, 1); }); },
              className: 'flex h-8 w-8 items-center justify-center rounded-full hover:bg-white hover:text-[#0F172A] transition'
            }, '›'),
            !isCurrentWeek && h('button', {
              type: 'button',
              onClick: function () { setSelectedWeek(currentWeekMeta); },
              className: 'ml-1 text-[12.5px] font-medium text-[#0022AB] hover:underline'
            }, '回到本周'),

            historyOpen && h('div', {
              className: 'absolute right-0 top-[40px] z-50 w-[280px] rounded-[18px] border border-[#E2E8F0] bg-white p-2 shadow-[0_18px_44px_rgba(15,23,42,0.12)]'
            },
              h('div', { className: 'flex items-center justify-between px-2.5 py-1.5 text-[11px] font-semibold text-[#94A3B8]' },
                h('span', null, '按周查看历史'),
                h('span', null, '已沉淀 ' + savedReviews.length + ' 周')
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
                        h('span', null, wm.label),
                        isCur && h('span', { className: 'rounded bg-[#0022AB]/10 px-1.5 py-0.5 text-[10px] text-[#0022AB]' }, '本周')
                      ),
                      h('div', { className: 'text-[11px] text-[#94A3B8]' }, wm.shortRange)
                    ),
                    snap && h('span', { className: 'h-2 w-2 rounded-full bg-[#10B981]', title: '已有周报记录' })
                  );
                })
              )
            )
          )
        )
      ),

      // BLUF Executive Status Lamp + Blockers & Asks Strip
      h('section', { className: 'flex flex-wrap items-center gap-3 rounded-[18px] border border-[#E5ECF8] bg-white px-5 py-3.5 shadow-[0_2px_12px_rgba(15,23,42,0.025)]' },
        h('div', { className: 'inline-flex items-center rounded-full bg-[#F1F5FB] p-0.5 shrink-0' },
          [
            { key: 'on_track', label: 'On Track', dot: '#059669', activeBg: '#ECFDF5', activeColor: '#047857', activeBorder: '#A7F3D0', glow: '0 0 0 3px rgba(5,150,105,0.18)' },
            { key: 'at_risk', label: 'At Risk', dot: '#D97706', activeBg: '#FFFBEB', activeColor: '#B45309', activeBorder: '#FDE68A', glow: '0 0 0 3px rgba(217,119,6,0.18)' },
            { key: 'blocked', label: 'Blocked', dot: '#E11D48', activeBg: '#FFF1F2', activeColor: '#BE123C', activeBorder: '#FECDD3', glow: '0 0 0 3px rgba(225,29,72,0.18)' }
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
              className: 'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[12px] transition ' + (
                active ? 'font-semibold shadow-xs' : 'border-transparent font-medium text-[#94A3B8] hover:text-[#475569]'
              )
            },
              h('span', {
                style: active
                  ? { background: st.dot, boxShadow: st.glow }
                  : { background: '#CBD5E1' },
                className: 'h-2 w-2 rounded-full transition-all'
              }),
              h('span', null, st.label)
            );
          })
        ),
        h('span', { className: 'hidden sm:inline-block h-4 w-px bg-[#E2E8F4]' }),
        h('div', { className: 'flex items-center gap-2 min-w-[240px] flex-1' },
          h('span', { className: 'shrink-0 text-[12px] font-semibold text-[#64748B]' }, 'Blockers & Asks'),
          h('input', {
            type: 'text',
            value: blockersNote,
            onChange: function (e) { setBlockersNote(e.target.value); },
            onBlur: function () {
              persistManualEdits(launchedSummary, inProgressSummary, affairsSummary, ragStatus, blockersNote);
            },
            placeholder: '无阻断（点击可补充卡点或需协调拍板事项）',
            className: 'w-full rounded-[9px] border border-transparent bg-transparent px-2 py-1 text-[13.5px] text-[#0F172A] placeholder:text-[#94A3B8] hover:border-[#E2E8F0] focus:border-[#0022AB] focus:bg-[#F8FAFF] focus:outline-none'
          })
        )
      ),

      // Weekly Announcements / Notices (only visible when adding or has notices)
      (noticeOpen || notices.length > 0) && h('section', { className: 'space-y-3' },
        noticeOpen && h('form', {
          onSubmit: handleAddNotice,
          className: 'flex items-center gap-2.5 rounded-[16px] border border-[#C7D7FE] bg-white px-4 py-2.5 shadow-[0_4px_16px_rgba(0,34,171,0.06)] focus-within:border-[#0022AB]'
        },
          h('span', { className: 'shrink-0 rounded-full bg-[#EEF3FE] px-2.5 py-0.5 text-[11px] font-semibold text-[#0022AB]' }, 'AI 润色'),
          h('input', {
            type: 'text',
            autoFocus: true,
            value: noticeDraft,
            disabled: polishingNotice,
            onChange: function (e) { setNoticeDraft(e.target.value); },
            placeholder: '输入周会要同步的通知要点（如：老版系统12月15日下线，需控制塔与4PL提前切换）回车 AI 自动润色...',
            style: { border: 'none', boxShadow: 'none', outline: 'none', background: 'transparent' },
            className: 'lk-clean-textarea flex-1 text-[12.5px] text-[#0F172A] placeholder:text-[11.5px] placeholder:text-[#94A3B8]'
          }),
          h('button', {
            type: 'submit',
            disabled: polishingNotice || !noticeDraft.trim(),
            className: 'h-[30px] rounded-full bg-[#0022AB] px-3.5 text-[11.5px] font-semibold text-white hover:bg-[#00187A] disabled:opacity-40'
          }, polishingNotice ? '润色中...' : '生成通知'),
          h('button', {
            type: 'button',
            onClick: function () { setNoticeOpen(false); },
            className: 'px-1.5 text-[13px] text-[#94A3B8] hover:text-[#334155]'
          }, '×')
        ),

        notices.length > 0 && h('div', { className: 'space-y-2.5' },
          notices.map(function (nt) {
            var isWarn = /下线|风险|停服|警告/.test(nt.tag || '');
            var stripeColor = isWarn ? '#E11D48' : '#0022AB';
            var tagBg = isWarn ? '#FFF1F2' : '#EEF3FE';
            var tagColor = isWarn ? '#BE123C' : '#0022AB';
            var groups = Array.isArray(nt.businessGroups) ? nt.businessGroups.filter(function (g) { return !isExcludedBusinessGroup(g); }) : [];
            return h('div', {
              key: nt.id,
              style: { borderLeftColor: stripeColor },
              className: 'group relative flex flex-wrap items-start justify-between gap-3 rounded-[16px] border border-[#E5ECF8] border-l-[4px] bg-white px-5 py-3.5 shadow-[0_2px_12px_rgba(15,23,42,0.03)]'
            },
              h('div', { className: 'min-w-0 flex-1 space-y-1' },
                h('div', { className: 'flex flex-wrap items-center gap-2' },
                  h('span', {
                    style: { background: tagBg, color: tagColor },
                    className: 'rounded-full px-2.5 py-0.5 text-[11px] font-bold'
                  }, nt.tag || '周会通知'),
                  h('span', { className: 'text-[14.5px] font-semibold text-[#0F172A]' }, nt.title)
                ),
                nt.content && h('p', { className: 'text-[13px] leading-relaxed text-[#475569]' }, nt.content)
              ),
              h('div', { className: 'flex items-center gap-2 shrink-0' },
                groups.length > 0 && h('div', { className: 'flex flex-wrap items-center gap-1.5' },
                  h('span', { className: 'text-[11px] text-[#94A3B8]' }, '影响'),
                  groups.map(function (g) {
                    return h('span', {
                      key: g,
                      className: 'rounded-full border border-[#DCE4F2] bg-[#F8FAFC] px-2.5 py-0.5 text-[11px] font-medium text-[#334155]'
                    }, g);
                  })
                ),
                h('button', {
                  type: 'button',
                  title: '删除此条通知',
                  onClick: function () { handleRemoveNotice(nt.id); },
                  className: 'opacity-0 group-hover:opacity-100 flex h-6 w-6 items-center justify-center rounded-full text-[13px] text-[#94A3B8] hover:bg-[#FEF2F2] hover:text-[#DC2626] transition'
                }, '×')
              )
            );
          })
        )
      ),

      // 3 Soft KPI Cards (matching reference screenshot)
      h('section', { className: 'grid grid-cols-1 sm:grid-cols-3 gap-4' },
        h('div', { className: 'flex items-center gap-4 rounded-[18px] border border-[#EDF1F7] bg-white px-5 py-4 shadow-[0_2px_12px_rgba(15,23,42,0.025)]' },
          h('span', { className: 'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#ECFDF5] text-[#059669]' },
            h('svg', { className: 'h-5 w-5', fill: 'none', stroke: 'currentColor', strokeWidth: '1.9', viewBox: '0 0 24 24' },
              h('path', { strokeLinecap: 'round', strokeLinejoin: 'round', d: 'M5 13l4 4L19 7' })
            )
          ),
          h('div', null,
            h('div', { className: 'text-[24px] font-bold leading-none text-[#0F172A]' }, activeData.launchedOrReady.length),
            h('div', { className: 'mt-1.5 text-[12px] text-[#64748B]' }, '本周上线 / 可验收')
          )
        ),
        h('div', { className: 'flex items-center gap-4 rounded-[18px] border border-[#EDF1F7] bg-white px-5 py-4 shadow-[0_2px_12px_rgba(15,23,42,0.025)]' },
          h('span', { className: 'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FFF7ED] text-[#EA580C]' },
            h('svg', { className: 'h-5 w-5', fill: 'none', stroke: 'currentColor', strokeWidth: '1.9', viewBox: '0 0 24 24' },
              h('path', { strokeLinecap: 'round', strokeLinejoin: 'round', d: 'M12 6v6l4 2m6-2a10 10 0 11-20 0 10 10 0 0120 0z' })
            )
          ),
          h('div', null,
            h('div', { className: 'text-[24px] font-bold leading-none text-[#0F172A]' }, activeData.inProgress.length),
            h('div', { className: 'mt-1.5 text-[12px] text-[#64748B]' }, '本周进行中需求')
          )
        ),
        h('div', { className: 'flex items-center gap-4 rounded-[18px] border border-[#EDF1F7] bg-white px-5 py-4 shadow-[0_2px_12px_rgba(15,23,42,0.025)]' },
          h('span', { className: 'flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#EEF2FF] text-[#0022AB]' },
            h('svg', { className: 'h-5 w-5', fill: 'none', stroke: 'currentColor', strokeWidth: '1.9', viewBox: '0 0 24 24' },
              h('path', { strokeLinecap: 'round', strokeLinejoin: 'round', d: 'M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2' })
            )
          ),
          h('div', null,
            h('div', { className: 'text-[24px] font-bold leading-none text-[#0F172A]' }, activeData.otherAffairs.length),
            h('div', { className: 'mt-1.5 text-[12px] text-[#64748B]' }, '正在执行的其他事务')
          )
        )
      ),

      // Main Section: AI Weekly Briefing
      h('section', { className: 'space-y-4' },
        h('div', { className: 'flex items-end justify-between px-1' },
          h('div', null,
            h('h2', { className: 'text-[17px] font-bold text-[#0F172A]' }, 'AI 本周汇报'),
            h('p', { className: 'mt-0.5 text-[12px] text-[#94A3B8]' }, '由 AI 按周会口径归拢生成，点击任意段落可直接修改并自动保存')
          ),
          h('div', { className: 'text-right' },
            h('button', {
              type: 'button',
              disabled: generating,
              onClick: function () { runAiGenerate(selectedWeek, liveData); },
              className: 'inline-flex items-center gap-1.5 text-[13px] font-medium text-[#0022AB] hover:text-[#00187A] disabled:opacity-50 transition'
            },
              h('span', { className: generating ? 'inline-block animate-spin' : '' }, '↻'),
              h('span', null, generating ? '生成中...' : '刷新')
            ),
            h('div', { className: 'mt-0.5 text-[11px] text-[#94A3B8]' },
              saveHint || (generatedAt ? (formatTimeHHMM(generatedAt) + ' 生成') : '')
            )
          )
        ),

        h(VersionDemandGroupCard, {
          index: '1',
          title: '本周上线/可验收',
          accentBg: '#ECFDF5',
          accentColor: '#059669',
          emptyText: '本周暂无上线或可验收的版本',
          versionGroups: launchedVersionGroups,
          showItemStatus: false,
          onOpenItemById: function (itemId) { openPillTarget({ itemId: itemId }); },
          onOpenVersionNo: handleOpenVersionNo
        }),

        h(VersionDemandGroupCard, {
          index: '2',
          title: '本周进行中需求',
          accentBg: '#FFF7ED',
          accentColor: '#EA580C',
          emptyText: '本周暂无进行中的需求',
          versionGroups: inProgressVersionGroups,
          showItemStatus: true,
          onOpenItemById: function (itemId) { openPillTarget({ itemId: itemId }); },
          onOpenVersionNo: handleOpenVersionNo
        }),

        h(OngoingAffairsCard, {
          affairs: activeData.otherAffairs,
          onOpenTasks: onOpenTasks,
          onOpenItemById: function (itemId) { openPillTarget({ itemId: itemId }); }
        })
      ),

      // Quiet Centered Footer
      h('footer', { className: 'pt-2 text-center text-[12px] text-[#94A3B8]' },
        '共 ' + totalCount + ' 项事项' + (affectedGroupCount > 0 ? (' · 涉及 ' + affectedGroupCount + ' 个业务组') : '') + ' · 历史各周自动沉淀'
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
      })
    );
  }

  window.WeeklyReviewView = WeeklyReviewView;
})();
