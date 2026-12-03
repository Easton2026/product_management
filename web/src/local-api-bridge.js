(function () {
  var API_PREFIX = location.pathname.indexOf('/korin-desk') === 0 ? '/korin-desk/api' : '/api';
  window.__KORIN_API_PREFIX__ = API_PREFIX;

  if (window.CoreStudioDesktopApi) return;

  async function request(path, options) {
    var response = await fetch(API_PREFIX + path, options || {});
    var data = await response.json().catch(function () { return {}; });
    if (!response.ok) throw new Error(data.error || ('Request failed: ' + response.status));
    return data;
  }

  function post(path, payload) {
    return request(path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload || {})
    });
  }

  var saveState = window.__coreStudioSaveState || { activePromise: null, pendingPayload: null };
  window.__coreStudioSaveState = saveState;

  function safeSaveAll(payload) {
    if (saveState.activePromise) {
      saveState.pendingPayload = payload;
      return saveState.activePromise;
    }
    saveState.activePromise = post('/save-all', payload).finally(function () {
      saveState.activePromise = null;
      if (saveState.pendingPayload) {
        var next = saveState.pendingPayload;
        saveState.pendingPayload = null;
        return safeSaveAll(next);
      }
    });
    return saveState.activePromise;
  }

  window.CoreStudioDesktopApi = {
    loadAll: function () { return request('/load-all'); },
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
    loadMetaDict: function () { return request('/meta-dict'); },
    saveMetaDict: function (payload) { return post('/meta-dict', payload || {}); },
    matchDemandMeta: function (payload) { return post('/ai/match-meta', payload || {}); },
    parseAiCommand: function (payload) { return post('/ai/command', payload || {}); },
    loadReleaseSummaries: function () { return request('/release-summaries'); },
    generateReleaseSummary: function (payload) { return post('/ai/release-summary', payload || {}); },
    generateWeeklyMeeting: function (payload) { return post('/weekly-meeting', payload || {}); }
  };
})();
