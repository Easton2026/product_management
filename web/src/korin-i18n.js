(function () {
  var STORAGE_KEY = 'korin_desk_lang';
  var listeners = [];

  function normalizeLang(raw) {
    var s = String(raw || '').trim().toLowerCase();
    return (s === 'zh' || s === 'zh-cn' || s === 'cn') ? 'zh' : 'en';
  }

  function readStoredLang() {
    try {
      var saved = window.localStorage.getItem(STORAGE_KEY);
      return saved ? normalizeLang(saved) : 'en';
    } catch (e) {
      return 'en';
    }
  }

  var currentLang = readStoredLang();

  function syncHtmlLang(lang) {
    try {
      if (document && document.documentElement) {
        document.documentElement.lang = lang === 'zh' ? 'zh-CN' : 'en';
      }
    } catch (e) {}
  }

  syncHtmlLang(currentLang);

  function getLang() {
    return currentLang;
  }

  function isZh() {
    return currentLang === 'zh';
  }

  function setLang(next) {
    var normalized = normalizeLang(next);
    if (normalized === currentLang) return currentLang;
    currentLang = normalized;
    try {
      window.localStorage.setItem(STORAGE_KEY, currentLang);
    } catch (e) {}
    syncHtmlLang(currentLang);
    listeners.slice().forEach(function (fn) {
      try { fn(currentLang); } catch (e) {}
    });
    return currentLang;
  }

  function subscribe(fn) {
    if (typeof fn !== 'function') return function () {};
    listeners.push(fn);
    return function () {
      listeners = listeners.filter(function (item) { return item !== fn; });
    };
  }

  function t(enText, zhText) {
    if (currentLang === 'zh') {
      return zhText !== undefined ? zhText : enText;
    }
    return enText !== undefined ? enText : zhText;
  }

  window.KorinI18n = {
    getLang: getLang,
    isZh: isZh,
    setLang: setLang,
    subscribe: subscribe,
    t: t
  };
})();
