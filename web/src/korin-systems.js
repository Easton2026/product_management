(function () {
  var PALETTE = [
    { bg: '#EEF3FE', color: '#0022AB', border: '#D4E1FC' },
    { bg: '#F0FDFA', color: '#0F766E', border: '#CCFBF1' },
    { bg: '#F1F5F9', color: '#475569', border: '#E2E8F0' },
    { bg: '#F5F0FA', color: '#6B3FA0', border: '#E4D4F4' },
    { bg: '#FFFBEB', color: '#B45309', border: '#FDE68A' },
    { bg: '#FFF1F2', color: '#BE123C', border: '#FECDD3' }
  ];

  var LEGACY_IDS = ['智链平台', '业务中台', '技术中台'];

  var activeSystems = [];
  var activeStakeholders = [];

  function decorateList(rawList) {
    var list = Array.isArray(rawList) ? rawList : [];
    var seen = {};
    var out = [];
    list.forEach(function (item) {
      var id = typeof item === 'string'
        ? item.trim()
        : String((item && (item.id || item.name || item.fullName)) || '').trim();
      if (!id || seen[id]) return;
      seen[id] = true;
      var label = typeof item === 'string'
        ? id
        : String((item && (item.label || item.short || item.name || item.id)) || id).trim();
      var description = typeof item === 'string'
        ? ''
        : String((item && (item.description || item.desc || item.hint)) || '').trim();
      var pal = PALETTE[out.length % PALETTE.length];
      out.push({
        id: id,
        label: label || id,
        fullName: id,
        description: description,
        bg: pal.bg,
        color: pal.color,
        border: pal.border
      });
    });
    return out;
  }

  function getSystems() {
    return activeSystems.slice();
  }

  function getSystemIds() {
    return activeSystems.map(function (s) { return s.id; });
  }

  function getDefaultSystem() {
    return activeSystems[0] ? activeSystems[0].id : '';
  }

  function getSystemMeta(sys) {
    var key = String(sys || '').trim();
    var found = activeSystems.find(function (s) { return s.id === key || s.label === key; });
    if (found) return found;
    if (!key) {
      return activeSystems[0] || {
        id: '',
        label: '',
        fullName: '',
        bg: '#F1F5F9',
        color: '#475569',
        border: '#E2E8F0'
      };
    }
    var pal = PALETTE[Math.abs(key.charCodeAt(0) || 0) % PALETTE.length];
    return {
      id: key,
      label: key,
      fullName: key,
      bg: pal.bg,
      color: pal.color,
      border: pal.border
    };
  }

  function isDemandSystem(sys) {
    var key = String(sys || '').trim();
    if (!key) return false;
    if (key === '行政' || key === 'Inbox' || key === '收件箱' || key === '文员') return false;
    if (LEGACY_IDS.indexOf(key) >= 0) return true;
    return activeSystems.some(function (s) { return s.id === key || s.label === key; });
  }

  function setSystems(rawList) {
    if (!Array.isArray(rawList)) return activeSystems;
    activeSystems = decorateList(rawList);
    if (window.KorinLabels) {
      window.KorinLabels.system = function (s) {
        return getSystemMeta(s).label;
      };
    }
    return activeSystems;
  }

  function getStakeholders() {
    return activeStakeholders.slice();
  }

  function setStakeholders(rawList) {
    if (!Array.isArray(rawList)) return activeStakeholders;
    var seen = {};
    var out = [];
    rawList.forEach(function (item) {
      var s = String(item || '').trim();
      if (s && !seen[s]) { seen[s] = true; out.push(s); }
    });
    activeStakeholders = out;
    return activeStakeholders;
  }

  window.KorinSystems = {
    getSystems: getSystems,
    getSystemIds: getSystemIds,
    getDefaultSystem: getDefaultSystem,
    getSystemMeta: getSystemMeta,
    isDemandSystem: isDemandSystem,
    setSystems: setSystems,
    getStakeholders: getStakeholders,
    setStakeholders: setStakeholders
  };
})();
