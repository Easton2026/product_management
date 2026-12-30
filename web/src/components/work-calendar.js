(function () {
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

  function validDateKey(value) {
    var key = String(value || '').trim().slice(0, 10);
    return /^\d{4}-\d{2}-\d{2}$/.test(key) ? key : '';
  }

  function extractPureVersion(raw) {
    var text = String(raw || '').trim();
    if (!text) return '';
    var m = text.match(/V\d+(?:\.\d+){1,3}/i);
    if (m) return m[0].toUpperCase();
    return text.replace(/^(业务中台|智链平台|技术中台)\s*/, '').replace(/\s*版本$/, '').trim();
  }

  function isDemandItem(item) {
    var tag = String(item && item.tags || '').trim();
    if (window.KorinSystems && typeof window.KorinSystems.isDemandSystem === 'function') {
      return window.KorinSystems.isDemandSystem(tag);
    }
    return ['业务中台', '智链平台', '技术中台'].indexOf(tag) >= 0;
  }

  function isCancelledDemand(item) {
    var fields = item && item.demand_fields || {};
    var raw = String(fields.status || item && item.status || '').trim();
    return raw.indexOf('取消') >= 0 || raw.indexOf('作废') >= 0;
  }

  var NODE_LABELS = {
    dev: ['Dev', '开发'],
    sit: ['Test', '测试'],
    acceptance: ['UAT', '验收'],
    launch: ['Release', '上线']
  };
  var NODE_KEYS = ['dev', 'sit', 'acceptance', 'launch'];
  var NODE_ORDER = { dev: 0, sit: 1, acceptance: 2, launch: 3 };

  function nodeLabel(key) {
    var labels = NODE_LABELS[key] || [key, key];
    return tr(labels[0], labels[1]);
  }

  function buildDemandEvents(items, versionRecords) {
    var verByDemandId = {};
    var verByNo = {};
    (Array.isArray(versionRecords) ? versionRecords : []).forEach(function (version) {
      if (!version) return;
      var fields = version.fields || {};
      var versionNo = extractPureVersion(version.version_no || fields.version_no || '');
      if (versionNo) verByNo[versionNo.toUpperCase()] = version;
      (Array.isArray(version.linked_demand_ids) ? version.linked_demand_ids : []).forEach(function (id) {
        verByDemandId[String(id)] = version;
      });
    });

    var events = [];
    (Array.isArray(items) ? items : []).forEach(function (item) {
      if (!item || !isDemandItem(item) || isCancelledDemand(item)) return;
      var fields = item.demand_fields || {};
      var linkedVersion = verByDemandId[String(item.id)] || null;
      var versionNo = extractPureVersion(
        (linkedVersion && (linkedVersion.version_no || linkedVersion.fields && linkedVersion.fields.version_no)) ||
        fields.iteration_version || fields.version_no || fields.version || ''
      );
      if (!linkedVersion && versionNo) linkedVersion = verByNo[versionNo.toUpperCase()] || null;
      var vf = (linkedVersion && linkedVersion.fields) || {};
      var dev = validDateKey(fields.dev_date);
      var sit = validDateKey(fields.sit_date);
      var acceptance = validDateKey(fields.acceptance_date) ||
        (linkedVersion ? validDateKey(vf.acceptance_date || vf.dev_test_time || vf.acceptance_time) : '');
      var launch = validDateKey(fields.planned_launch_date || fields.expected_launch_date) ||
        (linkedVersion ? validDateKey(
          vf.planned_launch_time || linkedVersion.planned_launch_time ||
          vf.actual_launch_time || linkedVersion.actual_launch_time
        ) : '');
      var dates = { dev: dev, sit: sit, acceptance: acceptance, launch: launch };
      var nodesByDate = {};
      NODE_KEYS.forEach(function (key) {
        var date = dates[key];
        if (!date) return;
        if (!nodesByDate[date]) nodesByDate[date] = [];
        nodesByDate[date].push(key);
      });
      Object.keys(nodesByDate).forEach(function (date) {
        events.push({
          type: 'demand',
          id: 'demand:' + String(item.id) + ':' + date,
          date: date,
          title: String(item.title || '未命名需求').trim(),
          item: item,
          nodes: nodesByDate[date].slice().sort(function (a, b) { return NODE_ORDER[a] - NODE_ORDER[b]; })
        });
      });
    });
    return events;
  }

  function compareCalendarEvents(a, b) {
    if (a.type !== b.type) return a.type === 'task' ? -1 : 1;
    if (a.type === 'task') {
      if (Boolean(a.overdue) !== Boolean(b.overdue)) return a.overdue ? -1 : 1;
      var aPriority = Number(a.task && a.task.priorityScore) || 0;
      var bPriority = Number(b.task && b.task.priorityScore) || 0;
      if (aPriority !== bPriority) return bPriority - aPriority;
    }
    var byTitle = String(a.title || '').localeCompare(String(b.title || ''));
    if (byTitle !== 0) return byTitle;
    return String(a.id || '').localeCompare(String(b.id || ''));
  }

  function filterCalendarEvents(events, type) {
    var list = Array.isArray(events) ? events : [];
    if (!type) return list;
    return list.filter(function (event) { return event && event.type === type; });
  }

  function buildCalendarData(tasks, items, versionRecords, todayStr) {
    var today = validDateKey(todayStr) || formatDateKey(new Date());
    var list = (Array.isArray(tasks) ? tasks : []).filter(Boolean);
    var byId = {};
    var childrenByParent = {};
    list.forEach(function (task) {
      if (task.id) byId[String(task.id)] = task;
    });
    list.forEach(function (task) {
      if (!task.parentId || !byId[String(task.parentId)]) return;
      var parentId = String(task.parentId);
      if (!childrenByParent[parentId]) childrenByParent[parentId] = [];
      childrenByParent[parentId].push(task);
    });

    var taskEvents = [];
    var noDeadlineTasks = [];
    var seen = {};
    function addTaskEvent(task, deadline, fallbackParent) {
      var id = 'task:' + String(task.id || '') + ':' + deadline;
      if (seen[id]) return;
      seen[id] = true;
      var parentTitle = task.parentTitle || (task.parentId && byId[String(task.parentId)] && byId[String(task.parentId)].title) || '';
      taskEvents.push({
        type: 'task',
        id: id,
        date: deadline,
        title: String(task.title || '未命名任务').trim(),
        task: task,
        parentTitle: parentTitle,
        overdue: deadline < today,
        fallbackParent: Boolean(fallbackParent)
      });
    }

    list.forEach(function (task) {
      if (task.status === 'done') return;
      var deadline = validDateKey(task.deadline);
      if (!deadline) {
        noDeadlineTasks.push(task);
        return;
      }
      var children = childrenByParent[String(task.id)] || [];
      if (!children.length) {
        addTaskEvent(task, deadline, false);
        return;
      }
      var childrenHaveDeadline = children.some(function (child) {
        return Boolean(validDateKey(child.deadline));
      });
      if (!childrenHaveDeadline) addTaskEvent(task, deadline, true);
    });

    noDeadlineTasks.sort(function (a, b) {
      return String(a.title || '').localeCompare(String(b.title || ''));
    });

    var demandEvents = buildDemandEvents(items, versionRecords);
    var eventsByDate = {};
    taskEvents.concat(demandEvents).forEach(function (event) {
      if (!eventsByDate[event.date]) eventsByDate[event.date] = [];
      eventsByDate[event.date].push(event);
    });
    Object.keys(eventsByDate).forEach(function (date) {
      eventsByDate[date].sort(compareCalendarEvents);
    });

    return {
      todayStr: today,
      taskEvents: taskEvents,
      demandEvents: demandEvents,
      eventsByDate: eventsByDate,
      noDeadlineTasks: noDeadlineTasks
    };
  }

  function buildMonthCells(year, month) {
    var first = new Date(year, month, 1, 12, 0, 0);
    var offset = (first.getDay() + 6) % 7;
    var cells = [];
    for (var i = 0; i < 42; i++) {
      var date = new Date(year, month, 1 - offset + i, 12, 0, 0);
      cells.push({
        key: formatDateKey(date),
        date: date,
        day: date.getDate(),
        inMonth: date.getMonth() === month && date.getFullYear() === year,
        weekend: date.getDay() === 0 || date.getDay() === 6
      });
    }
    return cells;
  }

  function startOfWeekKey(dateKey) {
    var date = parseDateKey(dateKey) || new Date();
    var mondayOffset = (date.getDay() + 6) % 7;
    return formatDateKey(new Date(date.getFullYear(), date.getMonth(), date.getDate() - mondayOffset, 12, 0, 0));
  }

  function buildRangeCells(startKey, weekCount) {
    var start = parseDateKey(startKey) || new Date();
    var totalDays = Math.max(1, Number(weekCount) || 4) * 7;
    var cells = [];
    for (var i = 0; i < totalDays; i++) {
      var date = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i, 12, 0, 0);
      cells.push({
        key: formatDateKey(date),
        date: date,
        day: date.getDate(),
        weekend: date.getDay() === 0 || date.getDay() === 6
      });
    }
    return cells;
  }

  function isZh() {
    return !window.KorinI18n || window.KorinI18n.isZh();
  }

  function dayTitle(dateKey) {
    var date = parseDateKey(dateKey);
    if (!date) return String(dateKey || '');
    if (isZh()) {
      var weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
      return date.getFullYear() + '年' + (date.getMonth() + 1) + '月' + date.getDate() + '日 ' + weekdays[date.getDay()];
    }
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', weekday: 'short' });
  }

  function rangeTitle(startKey, endKey) {
    var start = parseDateKey(startKey);
    var end = parseDateKey(endKey);
    if (!start || !end) return '';
    if (isZh()) {
      return start.getFullYear() + '年' + (start.getMonth() + 1) + '月' + start.getDate() + '日 – ' +
        end.getFullYear() + '年' + (end.getMonth() + 1) + '月' + end.getDate() + '日';
    }
    var fmt = function (date) { return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }); };
    return fmt(start) + ' – ' + fmt(end);
  }

  function WorkCalendar(props) {
    var React = window.React;
    if (!React) return null;
    var h = React.createElement;
    var useState = React.useState;
    var useMemo = React.useMemo;
    var useEffect = React.useEffect;
    var useRef = React.useRef;
    var todayStr = validDateKey(props.todayStr) || formatDateKey(new Date());
    var tasks = Array.isArray(props.tasks) ? props.tasks : [];
    var items = Array.isArray(props.items) ? props.items : [];
    var versionRecords = Array.isArray(props.versionRecords) ? props.versionRecords : [];
    var _rangeStart = useState(function () { return startOfWeekKey(todayStr); });
    var rangeStart = _rangeStart[0], setRangeStart = _rangeStart[1];
    var _selectedDay = useState('');
    var selectedDay = _selectedDay[0], setSelectedDay = _selectedDay[1];
    var _undatedOpen = useState(false);
    var undatedOpen = _undatedOpen[0], setUndatedOpen = _undatedOpen[1];
    var _legendFilter = useState('');
    var legendFilter = _legendFilter[0], setLegendFilter = _legendFilter[1];
    var _dragOverKey = useState('');
    var dragOverKey = _dragOverKey[0], setDragOverKey = _dragOverKey[1];
    var _draggedId = useState('');
    var draggedId = _draggedId[0], setDraggedId = _draggedId[1];
    var draggedRef = useRef(null);
    var calendarRef = useRef(null);
    var wheelAccumRef = useRef(0);
    var wheelLockRef = useRef(0);
    var data = useMemo(function () {
      return buildCalendarData(tasks, items, versionRecords, todayStr);
    }, [tasks, items, versionRecords, todayStr]);
    var cells = buildRangeCells(rangeStart, 4);
    var selectedEvents = selectedDay ? filterCalendarEvents(data.eventsByDate[selectedDay] || [], legendFilter) : [];
    var weekdays = isZh() ? ['一', '二', '三', '四', '五', '六', '日'] : ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
    var DAY_PREVIEW_LIMIT = 3;

    useEffect(function () {
      if (!selectedDay) return undefined;
      var onKey = function (event) { if (event.key === 'Escape') setSelectedDay(''); };
      window.addEventListener('keydown', onKey);
      return function () { window.removeEventListener('keydown', onKey); };
    }, [selectedDay]);

    useEffect(function () {
      var node = calendarRef.current;
      if (!node || !node.addEventListener) return undefined;
      var onWheel = function (event) {
        if (event.ctrlKey) return;
        var rawDelta = Number(event.deltaY) || 0;
        var delta = rawDelta * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 400 : 1);
        if (!delta) return;
        event.preventDefault();
        wheelAccumRef.current += delta;
        var now = Date.now();
        if (Math.abs(wheelAccumRef.current) < 60 || now - wheelLockRef.current < 140) return;
        var direction = wheelAccumRef.current > 0 ? 1 : -1;
        wheelAccumRef.current = 0;
        wheelLockRef.current = now;
        shiftRange(direction);
      };
      node.addEventListener('wheel', onWheel, { passive: false });
      return function () { node.removeEventListener('wheel', onWheel); };
    }, []);

    function shiftRange(delta) {
      setRangeStart(function (prev) {
        var date = parseDateKey(prev) || new Date();
        return formatDateKey(new Date(date.getFullYear(), date.getMonth(), date.getDate() + delta * 7, 12, 0, 0));
      });
    }

    function goToday() {
      setRangeStart(startOfWeekKey(todayStr));
    }

    function toggleLegendFilter(type) {
      setLegendFilter(function (prev) { return prev === type ? '' : type; });
    }

    function openTaskFromCalendar(task) {
      setSelectedDay('');
      if (props.onOpenTask) props.onOpenTask(task);
    }

    function openItemFromCalendar(item) {
      setSelectedDay('');
      if (props.onOpenItem) props.onOpenItem(item);
    }

    function demandNodeText(event) {
      return (event.nodes || []).map(nodeLabel).join(' + ');
    }

    function handleDragStart(reactEvent, event) {
      draggedRef.current = event;
      setDraggedId(event.id);
      if (reactEvent.dataTransfer) {
        reactEvent.dataTransfer.effectAllowed = 'move';
        try { reactEvent.dataTransfer.setData('text/plain', event.id); } catch (_error) {}
      }
    }

    function handleDragEnd() {
      draggedRef.current = null;
      setDraggedId('');
      setDragOverKey('');
    }

    function handleDrop(dateKey, reactEvent) {
      reactEvent.preventDefault();
      reactEvent.stopPropagation();
      setDragOverKey('');
      var dragged = draggedRef.current;
      draggedRef.current = null;
      setDraggedId('');
      if (!dragged || dragged.date === dateKey) return;
      var promise;
      try {
        if (dragged.type === 'task') {
          promise = props.onMoveTask ? props.onMoveTask(dragged.task, dateKey) : null;
        } else {
          promise = props.onMoveDemandNode ? props.onMoveDemandNode(dragged.item, dragged.nodes, dateKey) : null;
        }
      } catch (error) {
        promise = Promise.reject(error);
      }
      if (promise && typeof promise.catch === 'function') promise.catch(function () {});
    }

    function renderEventChip(event) {
      if (event.type === 'task') {
        var task = event.task || {};
        return h('button', {
          key: event.id,
          type: 'button',
          'data-event-id': event.id,
          'data-event-type': 'task',
          className: 'wcal-event wcal-event-task' + (event.overdue ? ' is-overdue' : '') + (draggedId === event.id ? ' is-dragging' : ''),
          title: (event.parentTitle ? event.parentTitle + ' / ' : '') + String(task.title || '未命名任务'),
          draggable: true,
          onDragStart: function (reactEvent) { handleDragStart(reactEvent, event); },
          onDragEnd: handleDragEnd,
          onClick: function () { openTaskFromCalendar(task); }
        },
          h('span', { className: 'wcal-event-dot' }),
          h('span', { className: 'wcal-event-text' }, String(task.title || '未命名任务'))
        );
      }
      return h('button', {
        key: event.id,
        type: 'button',
        'data-event-id': event.id,
        'data-event-type': 'demand',
        className: 'wcal-event wcal-event-demand' + (draggedId === event.id ? ' is-dragging' : ''),
        title: demandNodeText(event) + ' · ' + String(event.title || ''),
        draggable: true,
        onDragStart: function (reactEvent) { handleDragStart(reactEvent, event); },
        onDragEnd: handleDragEnd,
        onClick: function () { openItemFromCalendar(event.item); }
      },
        h('span', { className: 'wcal-event-dot' }),
        h('span', { className: 'wcal-event-text' }, demandNodeText(event) + ' · ' + String(event.title || ''))
      );
    }

    function renderModalItem(event) {
      if (event.type === 'task') {
        var task = event.task || {};
        var meta = [];
        if (task.parentTitle) meta.push(tr('Subtask of ', '子任务 · ') + task.parentTitle);
        if (event.overdue) meta.push(tr('Overdue', '逾期'));
        return h('button', {
          key: event.id,
          type: 'button',
          className: 'wcal-modal-item is-task' + (event.overdue ? ' is-overdue' : ''),
          onClick: function () { openTaskFromCalendar(task); }
        },
          h('span', { className: 'wcal-modal-tag is-task' }, tr('Task', '任务')),
          h('span', { className: 'wcal-modal-main' },
            h('span', { className: 'wcal-modal-title' }, String(task.title || '未命名任务')),
            meta.length > 0 && h('span', { className: 'wcal-modal-meta' }, meta.join(' · '))
          )
        );
      }
      return h('button', {
        key: event.id,
        type: 'button',
        className: 'wcal-modal-item is-demand',
        onClick: function () { openItemFromCalendar(event.item); }
      },
        h('span', { className: 'wcal-modal-tag is-demand' }, tr('Demand', '需求节点')),
        h('span', { className: 'wcal-modal-main' },
          h('span', { className: 'wcal-modal-title' }, String(event.title || '未命名需求')),
          h('span', { className: 'wcal-modal-meta' }, demandNodeText(event))
        )
      );
    }

    var grid = h('div', { className: 'wcal-grid-wrap' },
      h('div', { className: 'wcal-weekdays' },
        weekdays.map(function (label, index) {
          return h('div', { key: label, className: 'wcal-weekday' + (index >= 5 ? ' is-weekend' : '') }, label);
        })
      ),
      h('div', { className: 'wcal-grid' },
        cells.map(function (cell) {
          var events = filterCalendarEvents(data.eventsByDate[cell.key] || [], legendFilter);
          var visible = events.slice(0, DAY_PREVIEW_LIMIT);
          var more = events.length - visible.length;
          var className = 'wcal-cell' +
            (cell.key === todayStr ? ' is-today' : '') +
            (cell.weekend ? ' is-weekend' : '') +
            (cell.key === dragOverKey ? ' is-dragover' : '');
          return h('div', {
            key: cell.key,
            className: className,
            'data-date': cell.key,
            onDragOver: function (reactEvent) {
              reactEvent.preventDefault();
              if (reactEvent.dataTransfer) reactEvent.dataTransfer.dropEffect = 'move';
              setDragOverKey(function (prev) { return prev === cell.key ? prev : cell.key; });
            },
            onDragLeave: function (reactEvent) {
              if (reactEvent.currentTarget && reactEvent.relatedTarget && reactEvent.currentTarget.contains(reactEvent.relatedTarget)) return;
              setDragOverKey(function (prev) { return prev === cell.key ? '' : prev; });
            },
            onDrop: function (reactEvent) { handleDrop(cell.key, reactEvent); }
          },
            h('div', { className: 'wcal-cell-head' },
              h('button', {
                type: 'button',
                className: 'wcal-daynum',
                title: tr('View day details', '查看当日明细'),
                'aria-label': dayTitle(cell.key) + ' ' + tr('View day details', '查看当日明细'),
                onClick: function () { setSelectedDay(cell.key); }
              }, cell.day),
              events.length > 0 && h('span', { className: 'wcal-daycount' }, events.length)
            ),
            h('div', { className: 'wcal-events' }, visible.map(renderEventChip)),
            more > 0 && h('button', {
              type: 'button',
              className: 'wcal-more',
              onClick: function () { setSelectedDay(cell.key); }
            }, '+' + more + ' ' + tr('more', '更多'))
          );
        })
      )
    );

    var modal = null;
    if (selectedDay) {
      modal = h('div', {
        className: 'wcal-modal-shade',
        onClick: function (event) { if (event.target === event.currentTarget) setSelectedDay(''); }
      },
        h('section', {
          className: 'wcal-modal',
          role: 'dialog',
          'aria-modal': 'true',
          'aria-label': dayTitle(selectedDay)
        },
          h('header', { className: 'wcal-modal-head' },
            h('div', null,
              h('h3', { className: 'wcal-modal-date' }, dayTitle(selectedDay)),
              h('p', { className: 'wcal-modal-count' },
                isZh()
                  ? '共 ' + selectedEvents.length + ' 项'
                  : selectedEvents.length + (selectedEvents.length === 1 ? ' item' : ' items')
              )
            ),
            h('button', {
              type: 'button',
              className: 'wcal-modal-close',
              'aria-label': tr('Close', '关闭'),
              onClick: function () { setSelectedDay(''); }
            }, '×')
          ),
          h('div', { className: 'wcal-modal-list' },
            selectedEvents.length > 0
              ? selectedEvents.map(renderModalItem)
              : h('div', { className: 'wcal-empty' }, legendFilter
                ? tr('No matching items on this day', '当天没有符合筛选的记录')
                : tr('No tasks or demand nodes on this day', '当天没有任务或需求节点'))
          )
        )
      );
      if (window.ReactDOM && window.ReactDOM.createPortal && typeof document !== 'undefined' && document.body) {
        modal = window.ReactDOM.createPortal(modal, document.body);
      }
    }

    var section = h('section', { className: 'wcal', ref: calendarRef },
      h('div', { className: 'wcal-legend' },
        h('button', {
          type: 'button',
          className: 'wcal-legend-filter is-task',
          'aria-pressed': legendFilter === 'task',
          title: tr('Click to show tasks only; click again for all', '点击只看任务，再点一次恢复全部'),
          onClick: function () { toggleLegendFilter('task'); }
        }, h('i', { className: 'wcal-legend-dot is-task' }), tr('Tasks', '任务')),
        h('button', {
          type: 'button',
          className: 'wcal-legend-filter is-demand',
          'aria-pressed': legendFilter === 'demand',
          title: tr('Click to show demand nodes only; click again for all', '点击只看需求节点，再点一次恢复全部'),
          onClick: function () { toggleLegendFilter('demand'); }
        }, h('i', { className: 'wcal-legend-dot is-demand' }), tr('Demand nodes', '需求节点')),
        h('button', {
          type: 'button',
          className: 'wcal-undated-stat',
          'aria-expanded': undatedOpen,
          onClick: function () { setUndatedOpen(!undatedOpen); }
        },
          h('span', { className: 'wcal-undated-title' }, tr('Tasks without a deadline', '未设置截止日期的任务')),
          h('span', { className: 'wcal-undated-count' }, data.noDeadlineTasks.length),
          h('span', { className: 'wcal-caret' }, undatedOpen ? '▾' : '▸')
        ),
        props.loadingTasks && h('span', { className: 'wcal-loading' }, tr('Loading tasks…', '任务读取中…')),
        h('button', { type: 'button', className: 'wcal-todaybtn', onClick: goToday }, tr('Today', '今天'))
      ),
      undatedOpen && h('div', { className: 'wcal-undated-list is-top' },
        data.noDeadlineTasks.length > 0
          ? data.noDeadlineTasks.map(function (task) {
              var label = task.parentTitle
                ? task.parentTitle + ' / ' + task.title
                : String(task.title || '未命名任务');
              return h('button', {
                key: 'undated:' + task.id,
                type: 'button',
                className: 'wcal-undated-item',
                title: label,
                onClick: function () { openTaskFromCalendar(task); }
              },
                h('span', { className: 'wcal-undated-dot' }),
                h('span', { className: 'wcal-undated-name' }, label)
              );
            })
          : h('div', { className: 'wcal-empty' }, tr('All tasks have deadlines', '所有任务都已设置截止日期'))
      ),
      h('div', { className: 'wcal-scroll' }, grid)
    );

    return h(React.Fragment, null, section, modal);
  }

  window.KorinWorkCalendar = {
    WorkCalendar: WorkCalendar,
    buildCalendarData: buildCalendarData,
    buildDemandEvents: buildDemandEvents,
    buildMonthCells: buildMonthCells,
    startOfWeekKey: startOfWeekKey,
    buildRangeCells: buildRangeCells,
    compareCalendarEvents: compareCalendarEvents,
    filterCalendarEvents: filterCalendarEvents,
    validDateKey: validDateKey
  };
})();
