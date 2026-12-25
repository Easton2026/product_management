(function () {
  var API_PREFIX = location.pathname.indexOf('/korin-desk') === 0 ? '/korin-desk/api' : '/api';
  window.__KORIN_API_PREFIX__ = API_PREFIX;

  window.KorinLabels = {
    status: function (s) {
      var isZh = Boolean(window.KorinI18n && window.KorinI18n.isZh());
      var enMap = {
        '规划中': 'Planned',
        '设计中': 'Design',
        '需求输出中': 'Design',
        '需求中': 'Design',
        '研发中': 'In Dev',
        '测试中': 'Testing',
        '验收中': 'UAT',
        '已上线': 'Released',
        '已发生产': 'Released',
        '已取消': 'Canceled',
        '推进中': 'In Progress',
        '进行中': 'In Progress',
        '处理中': 'In Progress',
        '已完成': 'Done'
      };
      var zhMap = {
        'Planned': '规划中',
        'Design': '设计中',
        'In Dev': '研发中',
        'Testing': '测试中',
        'UAT': '验收中',
        'Released': '已上线',
        'Live': '已上线',
        'Canceled': '已取消',
        'In Progress': '推进中',
        'Done': '已完成',
        '需求输出中': '设计中',
        '需求中': '设计中',
        '已发生产': '已上线',
        '处理中': '进行中'
      };
      var key = String(s || '').trim();
      if (isZh) return zhMap[key] || key;
      return enMap[key] || key;
    },
    system: function (s) {
      var isZh = Boolean(window.KorinI18n && window.KorinI18n.isZh());
      var enMap = {
        '智链平台': 'IChain',
        '业务中台': 'Biz',
        '技术中台': 'Tech',
        '全部系统': 'All'
      };
      var key = String(s || '').trim();
      if (isZh) return key === 'All' ? '全部系统' : key;
      return enMap[key] || key;
    }
  };

  if (window.CoreStudioDesktopApi) return;

  async function request(path, options) {
    var response = await fetch(API_PREFIX + path, options || {});
    var data = await response.json().catch(function () { return {}; });
    if (!response.ok) {
      var err = new Error(data.error || ('Request failed: ' + response.status));
      err.status = response.status;
      if (data.code) err.code = data.code;
      if (data.details !== undefined) err.details = data.details;
      throw err;
    }
    return data;
  }

  function post(path, payload) {
    return request(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload || {})
    });
  }

  function pzDisabled() { return localStorage.getItem('korin_integration_pz_removed') === '1'; }

  var saveState = window.__coreStudioSaveState || { activePromise: null, pendingPayload: null, frozen: false };
  window.__coreStudioSaveState = saveState;

  function safeSaveAll(payload) {
    if (saveState.frozen) {
      var frozenErr = new Error('快照已冲突，保存队列已暂停，请先复制未保存内容后重新加载');
      frozenErr.status = 409;
      frozenErr.code = 'SNAPSHOT_CONFLICT';
      return Promise.reject(frozenErr);
    }
    return post('/save-all', payload).catch(function (err) {
      if (err && err.status === 409) {
        saveState.frozen = true;
        saveState.pendingPayload = null;
      }
      throw err;
    });
  }

  window.CoreStudioDesktopApi = {
    loadAll: function () {
      return request('/load-all').then(function (data) {
        saveState.frozen = false;
        saveState.pendingPayload = null;
        return data;
      });
    },
    saveAll: function (payload) { return safeSaveAll(payload); },
    getStorageInfo: function () { return request('/storage-info'); },
    loadAiConfig: function () { return request('/ai/config'); },
    saveAiConfig: function (payload) { return post('/ai/config', payload); },
    testAiConnection: function () { return post('/ai/test', {}); },
    createAiDraft: function (text) { return post('/ai/draft', { text: text }); },
    createWorkSummary: function (payload) { return post('/ai/work-summary', payload || {}); },
    createDemandValueDraft: function (payload) { return post('/ai/demand-value', payload || {}); },
    createReleaseDocuments: function (payload) { return post('/release-documents', payload || {}); },
    parseWecomSheet: function (payload) { return post('/wecom-import/parse', payload || {}); },
    exportWecomSheet: function (payload) { return post('/wecom-export', payload || {}); },
    loadMetaDict: function () { return request('/meta-dict'); },
    saveMetaDict: function (payload) { return post('/meta-dict', payload || {}); },
    matchDemandMeta: function (payload) { return post('/ai/match-meta', payload || {}); },
    parseAiCommand: function (payload) { return post('/ai/command', payload || {}); },
    loadReleaseSummaries: function () { return request('/release-summaries'); },
    generateReleaseSummary: function (payload) { return post('/ai/release-summary', payload || {}); },
    generateWeeklyMeeting: function (payload) { return post('/weekly-meeting', payload || {}); },
    listRoadmaps: function () { return request('/roadmaps'); },
    createRoadmap: function (payload) { return post('/roadmaps', payload || {}); },
    updateRoadmap: function (payload) { return post('/roadmaps/update', payload || {}); },
    syncRoadmap: function (payload) { return post('/roadmaps/sync', payload || {}); },
    deleteRoadmap: function (payload) { return post('/roadmaps/delete', payload || {}); },
    getRoadmapViewUrl: function (id, rev) {
      return API_PREFIX + '/roadmaps/' + encodeURIComponent(id) + '/view' + (rev ? ('?v=' + encodeURIComponent(rev)) : '');
    },
    listWeeklyReviews: function () { return request('/weekly-reviews'); },
    saveWeeklyReview: function (payload) { return post('/weekly-reviews/save', payload || {}); },
    deleteWeeklyReview: function (payload) { return post('/weekly-reviews/delete', payload || {}); },
    generateWeeklyReview: function (payload) { return post('/ai/weekly-review', payload || {}); },
    polishWeeklyNotice: function (text) { return post('/ai/weekly-notice', { text: text }); },
    pzWhoami: function () { return request('/pz/whoami'); },
    pzListTasks: function (status) { return pzDisabled() ? Promise.resolve({data:[]}) : request('/pz/tasks?status=' + encodeURIComponent(status || 'all')); },
    pzListAssigned: function () { return pzDisabled() ? Promise.resolve({data:[]}) : request('/pz/assigned'); },
    pzAddTask: function (text) { return post('/pz/tasks/add', { text: text }); },
    pzToggleTask: function (id, done) { return post('/pz/tasks/toggle', { id: id, done: Boolean(done) }); },
    pzMoveTask: function (id, quadrant) { return post('/pz/tasks/move', { id: id, quadrant: quadrant }); },
    pzEditTask: function (payload) { return post('/pz/tasks/edit', payload || {}); },
    pzBlockTask: function (id, reasons, blockerType) { return post('/pz/tasks/block', { id: id, reasons: reasons, blockerType: blockerType }); },
    pzMeetingTask: function (id, stage) { return post('/pz/tasks/meeting', { id: id, stage: stage }); },
    pzMaterialsTask: function (id, state) { return post('/pz/tasks/materials', { id: id, state: state }); },
    pzStepTask: function (payload) { return post('/pz/tasks/step', payload || {}); },
    pzRemoveTask: function (id) { return post('/pz/tasks/rm', { id: id }); },
    pzExecuteAction: function (payload) { return post('/pz/execute-action', payload || {}); },
    pzMeta: function (year) { return request('/pz/meta?year=' + (Number(year) || '') + (pzDisabled() ? '&offline=1' : '')); },
    goalSave: function (data) { return post('/goals/save', data); },
    goalPublish: function (id) { return post('/goals/publish', { id }); },
    goalDelete: function (id) { return post('/goals/delete', { id }); },
    milestoneDelete: function (payload) { return post('/goals/milestone/delete', payload || {}); },
    stageTask: function (id) { return post('/tasks/stage', { id }); },
    reconcileTask: function (id, remoteId) { return post('/tasks/reconcile', { id, remoteId }); },
    pullTask: function (id) { return post('/tasks/pull', { id }); },
    taskPromoteToPz: function (payload) { return post('/tasks/promote-to-pz', payload || {}); },
    taskConvertToLocal: function (payload) { return post('/tasks/convert-to-local', payload || {}); },
    localTaskList: function () { return request('/local-tasks'); },
    localTaskAdd: function (text, goal, extra) {
      var body = Object.assign({}, extra && typeof extra === 'object' ? extra : {}, { text: text, goal: goal });
      return post('/local-tasks/add', body);
    },
    localTaskAddSub: function (payload) { return post('/local-tasks/add-sub', payload || {}); },
    localTaskAdoptAssigned: function (task) { return post('/local-tasks/adopt-assigned', { task: task }); },
    localTaskToggle: function (id, done) { return post('/local-tasks/toggle', { id: id, done: Boolean(done) }); },
    localTaskMove: function (id, quadrant) { return post('/local-tasks/move', { id: id, quadrant: quadrant }); },
    localTaskEdit: function (payload) { return post('/local-tasks/edit', payload || {}); },
    localTaskBlock: function (id, reasons, blockerType) { return post('/local-tasks/block', { id: id, reasons: reasons, blockerType: blockerType }); },
    localTaskMeeting: function (id, stage) { return post('/local-tasks/meeting', { id: id, stage: stage }); },
    localTaskMaterials: function (id, state) { return post('/local-tasks/materials', { id: id, state: state }); },
    localTaskStep: function (payload) { return post('/local-tasks/step', payload || {}); },
    localTaskRemove: function (id) { return post('/local-tasks/rm', { id: id }); },
    taskProgressList: function () { return request('/task-progress'); },
    taskLinksList: function () { return request('/task-links'); },
    taskLinksSet: function (payload) { return post('/task-links/set', payload || {}); },
    taskProgressAdd: function (taskId, text) { return post('/task-progress/add', { taskId: taskId, text: text }); },
    taskProgressRemove: function (taskId, entryId) { return post('/task-progress/rm', { taskId: taskId, entryId: entryId }); },
    taskAttachmentsList: function () { return request('/task-attachments'); },
    taskAttachmentAdd: function (payload) { return post('/task-attachments/add', payload || {}); },
    taskAttachmentRemove: function (taskId, attachmentId) { return post('/task-attachments/rm', { taskId: taskId, attachmentId: attachmentId }); },
    getTaskAttachmentUrl: function (attachmentId, download) {
      return API_PREFIX + '/task-attachments/' + encodeURIComponent(attachmentId) + '/view' + (download ? '?download=1' : '');
    },
    loadWecomWebhookConfig: function () { return request('/wecom-webhooks/config'); },
    saveWecomWebhookConfig: function (payload) { return post('/wecom-webhooks/config', payload || {}); },
    sendWecomWebhook: function (payload) { return post('/wecom-webhooks/send', payload || {}); },
    pluginVersionCheck: function () { return request('/plugin/version-check'); },
    pluginUpdate: function () { return post('/plugin/update', {}); }
  };
})();
