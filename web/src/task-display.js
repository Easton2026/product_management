// Shared display helpers for task titles.
// A sub-task should always show which parent task it belongs to, in lists and reports.
(function () {
  function indexTasks(tasks) {
    var map = {};
    (Array.isArray(tasks) ? tasks : []).forEach(function (t) {
      if (t && t.id) map[String(t.id)] = t;
    });
    return map;
  }

  // Returns new task objects with a `parentTitle` field for sub-tasks whose parent is in the list.
  function withParentTitles(tasks) {
    var list = Array.isArray(tasks) ? tasks : [];
    var byId = indexTasks(list);
    return list.map(function (t) {
      if (!t || !t.parentId) return t;
      var parent = byId[String(t.parentId)];
      if (!parent || parent.id === t.id) return t;
      var parentTitle = String(parent.title || '').trim();
      return parentTitle ? Object.assign({}, t, { parentTitle: parentTitle }) : t;
    });
  }

  function parentTitleOf(task, tasks) {
    if (!task) return '';
    if (task.parentTitle) return String(task.parentTitle);
    if (!task.parentId) return '';
    var parent = indexTasks(tasks)[String(task.parentId)];
    return parent && parent.title ? String(parent.title) : '';
  }

  // "Parent title / Child title" (or just the title for top-level tasks).
  function label(task, tasks) {
    var title = String((task && task.title) || '');
    var parent = parentTitleOf(task, tasks);
    return parent ? (parent + ' / ' + title) : title;
  }

  window.KorinTaskDisplay = {
    withParentTitles: withParentTitles,
    parentTitleOf: parentTitleOf,
    label: label
  };
})();
