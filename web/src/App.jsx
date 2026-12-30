"use strict";

function _typeof(o) { "@babel/helpers - typeof"; return _typeof = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function (o) { return typeof o; } : function (o) { return o && "function" == typeof Symbol && o.constructor === Symbol && o !== Symbol.prototype ? "symbol" : typeof o; }, _typeof(o); }
function _toConsumableArray(arr) { return _arrayWithoutHoles(arr) || _iterableToArray(arr) || _unsupportedIterableToArray(arr) || _nonIterableSpread(); }
function _nonIterableSpread() { throw new TypeError("Invalid attempt to spread non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method."); }
function _iterableToArray(iter) { if (typeof Symbol !== "undefined" && iter[Symbol.iterator] != null || iter["@@iterator"] != null) return Array.from(iter); }
function _arrayWithoutHoles(arr) { if (Array.isArray(arr)) return _arrayLikeToArray(arr); }
function ownKeys(e, r) { var t = Object.keys(e); if (Object.getOwnPropertySymbols) { var o = Object.getOwnPropertySymbols(e); r && (o = o.filter(function (r) { return Object.getOwnPropertyDescriptor(e, r).enumerable; })), t.push.apply(t, o); } return t; }
function _objectSpread(e) { for (var r = 1; r < arguments.length; r++) { var t = null != arguments[r] ? arguments[r] : {}; r % 2 ? ownKeys(Object(t), !0).forEach(function (r) { _defineProperty(e, r, t[r]); }) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(t)) : ownKeys(Object(t)).forEach(function (r) { Object.defineProperty(e, r, Object.getOwnPropertyDescriptor(t, r)); }); } return e; }
function _defineProperty(obj, key, value) { key = _toPropertyKey(key); if (key in obj) { Object.defineProperty(obj, key, { value: value, enumerable: true, configurable: true, writable: true }); } else { obj[key] = value; } return obj; }
function _toPropertyKey(arg) { var key = _toPrimitive(arg, "string"); return _typeof(key) === "symbol" ? key : String(key); }
function _toPrimitive(input, hint) { if (_typeof(input) !== "object" || input === null) return input; var prim = input[Symbol.toPrimitive]; if (prim !== undefined) { var res = prim.call(input, hint || "default"); if (_typeof(res) !== "object") return res; throw new TypeError("@@toPrimitive must return a primitive value."); } return (hint === "string" ? String : Number)(input); }
function _slicedToArray(arr, i) { return _arrayWithHoles(arr) || _iterableToArrayLimit(arr, i) || _unsupportedIterableToArray(arr, i) || _nonIterableRest(); }
function _nonIterableRest() { throw new TypeError("Invalid attempt to destructure non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method."); }
function _unsupportedIterableToArray(o, minLen) { if (!o) return; if (typeof o === "string") return _arrayLikeToArray(o, minLen); var n = Object.prototype.toString.call(o).slice(8, -1); if (n === "Object" && o.constructor) n = o.constructor.name; if (n === "Map" || n === "Set") return Array.from(o); if (n === "Arguments" || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(n)) return _arrayLikeToArray(o, minLen); }
function _arrayLikeToArray(arr, len) { if (len == null || len > arr.length) len = arr.length; for (var i = 0, arr2 = new Array(len); i < len; i++) arr2[i] = arr[i]; return arr2; }
function _iterableToArrayLimit(r, l) { var t = null == r ? null : "undefined" != typeof Symbol && r[Symbol.iterator] || r["@@iterator"]; if (null != t) { var e, n, i, u, a = [], f = !0, o = !1; try { if (i = (t = t.call(r)).next, 0 === l) { if (Object(t) !== t) return; f = !1; } else for (; !(f = (e = i.call(t)).done) && (a.push(e.value), a.length !== l); f = !0); } catch (r) { o = !0, n = r; } finally { try { if (!f && null != t["return"] && (u = t["return"](), Object(u) !== u)) return; } finally { if (o) throw n; } } return a; } }
function _arrayWithHoles(arr) { if (Array.isArray(arr)) return arr; }
// CoreStudio 主应用
var _React = React,
  useState = _React.useState,
  useMemo = _React.useMemo,
  useEffect = _React.useEffect;
var INITIAL_DATA = window.CoreStudioInitialData || [];
var _window$CoreStudioUti = window.CoreStudioUtils,
  charToPinyinInitials = _window$CoreStudioUti.charToPinyinInitials,
  formatBytes = _window$CoreStudioUti.formatBytes,
  highlightText = _window$CoreStudioUti.highlightText;
var _window$CoreStudioCom = window.CoreStudioComponents,
  FloatingInput = _window$CoreStudioCom.FloatingInput,
  FloatingTextarea = _window$CoreStudioCom.FloatingTextarea,
  FloatingTagInput = _window$CoreStudioCom.FloatingTagInput;
var KORIN_ZOOM_STORAGE_KEY = 'korin_desk_display_zoom';
var KORIN_ZOOM_MIN = 70;
var KORIN_ZOOM_MAX = 125;
var KORIN_ZOOM_STEP = 5;
function clampKorinZoom(val) {
  var num = Number(val);
  if (!isFinite(num)) return 100;
  var snapped = Math.round(num / KORIN_ZOOM_STEP) * KORIN_ZOOM_STEP;
  return Math.max(KORIN_ZOOM_MIN, Math.min(KORIN_ZOOM_MAX, snapped));
}
function readStoredKorinZoom() {
  try {
    var raw = window.localStorage.getItem(KORIN_ZOOM_STORAGE_KEY);
    return raw ? clampKorinZoom(raw) : 100;
  } catch (e) {
    return 100;
  }
}
function applyKorinViewportZoom(pct) {
  var safePct = clampKorinZoom(pct);
  var scale = safePct / 100;
  var appliedToFrame = false;
  try {
    var frame = window.frameElement;
    if (frame && frame.tagName === 'IFRAME') {
      if (safePct === 100) {
        frame.style.flex = '1';
        frame.style.width = '100%';
        frame.style.height = '100%';
        frame.style.transform = '';
        frame.style.transformOrigin = '';
      } else {
        var inv = (100 / scale).toFixed(4) + '%';
        frame.style.flex = 'none';
        frame.style.width = inv;
        frame.style.height = inv;
        frame.style.transform = 'scale(' + scale + ')';
        frame.style.transformOrigin = '0 0';
      }
      document.documentElement.style.zoom = '';
      document.documentElement.style.minHeight = '';
      appliedToFrame = true;
    }
  } catch (e) {
    appliedToFrame = false;
  }
  if (!appliedToFrame) {
    if (safePct === 100) {
      document.documentElement.style.zoom = '';
      document.documentElement.style.minHeight = '';
    } else {
      document.documentElement.style.zoom = String(scale);
      document.documentElement.style.minHeight = (100 / scale).toFixed(4) + 'vh';
    }
  }
  if (typeof window.requestAnimationFrame === 'function') {
    window.requestAnimationFrame(function () {
      try { window.dispatchEvent(new Event('resize')); } catch (e) {}
    });
  }
}
function AppleWorkstation() {
  var _useStateLang = useState(function () {
      return window.KorinI18n ? window.KorinI18n.getLang() : 'en';
    }),
    _useStateLang2 = _slicedToArray(_useStateLang, 2),
    uiLang = _useStateLang2[0],
    setUiLang = _useStateLang2[1];
  useEffect(function () {
    if (!window.KorinI18n || !window.KorinI18n.subscribe) return undefined;
    return window.KorinI18n.subscribe(function (nextLang) {
      setUiLang(nextLang);
    });
  }, []);
  var tr = function tr(en, zh) {
    return uiLang === 'zh' ? zh : en;
  };
  var _useStateZoom = useState(readStoredKorinZoom),
    _useStateZoom2 = _slicedToArray(_useStateZoom, 2),
    displayZoom = _useStateZoom2[0],
    setDisplayZoom = _useStateZoom2[1];
  var _useStateZoomHud = useState(false),
    _useStateZoomHud2 = _slicedToArray(_useStateZoomHud, 2),
    zoomHudVisible = _useStateZoomHud2[0],
    setZoomHudVisible = _useStateZoomHud2[1];
  var zoomHudTimerRef = React.useRef(null);
  var zoomWheelAccRef = React.useRef(0);
  var zoomWheelLastTsRef = React.useRef(0);
  var triggerZoomHud = React.useCallback(function () {
    setZoomHudVisible(true);
    if (zoomHudTimerRef.current) window.clearTimeout(zoomHudTimerRef.current);
    zoomHudTimerRef.current = window.setTimeout(function () {
      setZoomHudVisible(false);
    }, 1200);
  }, []);
  var stepDisplayZoom = React.useCallback(function (delta) {
    setDisplayZoom(function (prev) {
      return clampKorinZoom(prev + delta);
    });
    triggerZoomHud();
  }, [triggerZoomHud]);
  var resetDisplayZoom = React.useCallback(function () {
    setDisplayZoom(100);
    triggerZoomHud();
  }, [triggerZoomHud]);
  useEffect(function () {
    applyKorinViewportZoom(displayZoom);
    try {
      if (displayZoom === 100) window.localStorage.removeItem(KORIN_ZOOM_STORAGE_KEY);
      else window.localStorage.setItem(KORIN_ZOOM_STORAGE_KEY, String(displayZoom));
    } catch (e) {}
  }, [displayZoom]);
  useEffect(function () {
    var onKeyDown = function onKeyDown(e) {
      if (!(e.metaKey || e.ctrlKey) || e.altKey) return;
      var k = e.key;
      var c = e.code;
      if (k === '-' || k === '_' || c === 'Minus' || c === 'NumpadSubtract') {
        e.preventDefault();
        e.stopPropagation();
        stepDisplayZoom(-KORIN_ZOOM_STEP);
      } else if (k === '=' || k === '+' || c === 'Equal' || c === 'NumpadAdd') {
        e.preventDefault();
        e.stopPropagation();
        stepDisplayZoom(KORIN_ZOOM_STEP);
      } else if (k === '0' || c === 'Digit0' || c === 'Numpad0') {
        e.preventDefault();
        e.stopPropagation();
        resetDisplayZoom();
      }
    };
    var onWheel = function onWheel(e) {
      if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
      e.preventDefault();
      e.stopPropagation();
      var nowTs = Date.now();
      if (nowTs - zoomWheelLastTsRef.current > 280) {
        zoomWheelAccRef.current = 0;
      }
      zoomWheelLastTsRef.current = nowTs;
      zoomWheelAccRef.current += e.deltaY;
      if (Math.abs(zoomWheelAccRef.current) >= 24) {
        var dir = zoomWheelAccRef.current > 0 ? -KORIN_ZOOM_STEP : KORIN_ZOOM_STEP;
        zoomWheelAccRef.current = 0;
        stepDisplayZoom(dir);
      }
    };
    var onMessage = function onMessage(e) {
      if (!e || !e.data || e.data.type !== 'korin-desk:zoom') return;
      if (e.origin && window.location && window.location.origin && e.origin !== window.location.origin) return;
      if (e.data.action === 'in') stepDisplayZoom(KORIN_ZOOM_STEP);
      else if (e.data.action === 'out') stepDisplayZoom(-KORIN_ZOOM_STEP);
      else if (e.data.action === 'reset') resetDisplayZoom();
    };
    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('wheel', onWheel, { passive: false, capture: true });
    window.addEventListener('message', onMessage);
    return function () {
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('wheel', onWheel, { passive: false, capture: true });
      window.removeEventListener('message', onMessage);
      if (zoomHudTimerRef.current) window.clearTimeout(zoomHudTimerRef.current);
    };
  }, [stepDisplayZoom, resetDisplayZoom]);
  var _useState = useState(function () {
      try {
        var saved = localStorage.getItem('korin_desk_last_tab');
        if (saved && ['weekly', 'inbox', 'calendar', 'wenyuan', 'goals', 'align', 'demand', 'review', 'analysis', 'settings'].includes(saved)) return saved;
      } catch (_e) {}
      return 'weekly';
    }),
    _useState2 = _slicedToArray(_useState, 2),
    currentTab = _useState2[0],
    setCurrentTab = _useState2[1];
  useEffect(function () {
    try {
      if (['weekly', 'inbox', 'calendar', 'wenyuan', 'goals', 'align', 'demand', 'review', 'analysis', 'settings'].includes(currentTab)) {
        localStorage.setItem('korin_desk_last_tab', currentTab);
      }
    } catch (_e) {}
  }, [currentTab]);
  var _useStateDashboardCalendarMonth = useState(function () { return new Date().toISOString().slice(0, 7); }),
    _useStateDashboardCalendarMonth2 = _slicedToArray(_useStateDashboardCalendarMonth, 2),
    dashboardCalendarMonth = _useStateDashboardCalendarMonth2[0],
    setDashboardCalendarMonth = _useStateDashboardCalendarMonth2[1];
  var _useStateDashboardSelectedDay = useState(''),
    _useStateDashboardSelectedDay2 = _slicedToArray(_useStateDashboardSelectedDay, 2),
    dashboardSelectedDay = _useStateDashboardSelectedDay2[0],
    setDashboardSelectedDay = _useStateDashboardSelectedDay2[1];
  var _useStateMeetingCalendarOpen = useState(false),
    _useStateMeetingCalendarOpen2 = _slicedToArray(_useStateMeetingCalendarOpen, 2),
    isMeetingCalendarOpen = _useStateMeetingCalendarOpen2[0],
    setIsMeetingCalendarOpen = _useStateMeetingCalendarOpen2[1];
  var _useStateMeetingQuickDraft = useState(null),
    _useStateMeetingQuickDraft2 = _slicedToArray(_useStateMeetingQuickDraft, 2),
    meetingQuickDraft = _useStateMeetingQuickDraft2[0],
    setMeetingQuickDraft = _useStateMeetingQuickDraft2[1];
  var _useStateMeetingDetailTagQuery = useState(''),
    _useStateMeetingDetailTagQuery2 = _slicedToArray(_useStateMeetingDetailTagQuery, 2),
    meetingDetailTagQuery = _useStateMeetingDetailTagQuery2[0],
    setMeetingDetailTagQuery = _useStateMeetingDetailTagQuery2[1];
  var _useStateMeetingFilterOpen = useState(false),
    _useStateMeetingFilterOpen2 = _slicedToArray(_useStateMeetingFilterOpen, 2),
    isMeetingFilterOpen = _useStateMeetingFilterOpen2[0],
    setIsMeetingFilterOpen = _useStateMeetingFilterOpen2[1];
  var _useStateMeetingTagFilter = useState(''),
    _useStateMeetingTagFilter2 = _slicedToArray(_useStateMeetingTagFilter, 2),
    meetingTagFilter = _useStateMeetingTagFilter2[0],
    setMeetingTagFilter = _useStateMeetingTagFilter2[1];
  var _useStateMeetingTagDropdownOpen = useState(false),
    _useStateMeetingTagDropdownOpen2 = _slicedToArray(_useStateMeetingTagDropdownOpen, 2),
    isMeetingTagDropdownOpen = _useStateMeetingTagDropdownOpen2[0],
    setIsMeetingTagDropdownOpen = _useStateMeetingTagDropdownOpen2[1];
  var _useStateMeetingTagQuery = useState(''),
    _useStateMeetingTagQuery2 = _slicedToArray(_useStateMeetingTagQuery, 2),
    meetingTagQuery = _useStateMeetingTagQuery2[0],
    setMeetingTagQuery = _useStateMeetingTagQuery2[1];
  var _useStateMeetingFilterField = useState('Tag'),
    _useStateMeetingFilterField2 = _slicedToArray(_useStateMeetingFilterField, 2),
    meetingFilterField = _useStateMeetingFilterField2[0],
    setMeetingFilterField = _useStateMeetingFilterField2[1];
  var _useStateMeetingFilterText = useState(''),
    _useStateMeetingFilterText2 = _slicedToArray(_useStateMeetingFilterText, 2),
    meetingFilterText = _useStateMeetingFilterText2[0],
    setMeetingFilterText = _useStateMeetingFilterText2[1];
  var _useStateMeetingSearchOpen = useState(false),
    _useStateMeetingSearchOpen2 = _slicedToArray(_useStateMeetingSearchOpen, 2),
    isMeetingSearchOpen = _useStateMeetingSearchOpen2[0],
    setIsMeetingSearchOpen = _useStateMeetingSearchOpen2[1];
  var _useStateMeetingSearchQuery = useState(''),
    _useStateMeetingSearchQuery2 = _slicedToArray(_useStateMeetingSearchQuery, 2),
    meetingSearchQuery = _useStateMeetingSearchQuery2[0],
    setMeetingSearchQuery = _useStateMeetingSearchQuery2[1];
  var _useStateDailySearchQuery = useState(''),
    _useStateDailySearchQuery2 = _slicedToArray(_useStateDailySearchQuery, 2),
    dailySearchQuery = _useStateDailySearchQuery2[0],
    setDailySearchQuery = _useStateDailySearchQuery2[1];
  var _useStateDailySearchOpen = useState(false),
    _useStateDailySearchOpen2 = _slicedToArray(_useStateDailySearchOpen, 2),
    isDailySearchOpen = _useStateDailySearchOpen2[0],
    setIsDailySearchOpen = _useStateDailySearchOpen2[1];
  var _useStateDailyTypeFilter = useState('all'),
    _useStateDailyTypeFilter2 = _slicedToArray(_useStateDailyTypeFilter, 2),
    dailyTypeFilter = _useStateDailyTypeFilter2[0],
    setDailyTypeFilter = _useStateDailyTypeFilter2[1];
  var _useStateDailyFilterOpen = useState(false),
    _useStateDailyFilterOpen2 = _slicedToArray(_useStateDailyFilterOpen, 2),
    isDailyFilterOpen = _useStateDailyFilterOpen2[0],
    setIsDailyFilterOpen = _useStateDailyFilterOpen2[1];
  var _useStateDailyDateStart = useState(''),
    _useStateDailyDateStart2 = _slicedToArray(_useStateDailyDateStart, 2),
    dailyDateStart = _useStateDailyDateStart2[0],
    setDailyDateStart = _useStateDailyDateStart2[1];
  var _useStateDailyDateEnd = useState(''),
    _useStateDailyDateEnd2 = _slicedToArray(_useStateDailyDateEnd, 2),
    dailyDateEnd = _useStateDailyDateEnd2[0],
    setDailyDateEnd = _useStateDailyDateEnd2[1];
  var _useStateDailyStatusFilter = useState(''),
    _useStateDailyStatusFilter2 = _slicedToArray(_useStateDailyStatusFilter, 2),
    dailyStatusFilter = _useStateDailyStatusFilter2[0],
    setDailyStatusFilter = _useStateDailyStatusFilter2[1];
  var _useStateDailySortMode = useState('latest'),
    _useStateDailySortMode2 = _slicedToArray(_useStateDailySortMode, 2),
    dailySortMode = _useStateDailySortMode2[0],
    setDailySortMode = _useStateDailySortMode2[1];
  var _useState3 = useState(false),
    _useState4 = _slicedToArray(_useState3, 2),
    isSearchOpen = _useState4[0],
    setIsSearchOpen = _useState4[1];
  var _useState5 = useState(null),
    _useState6 = _slicedToArray(_useState5, 2),
    selectedInputCategory = _useState6[0],
    setSelectedInputCategory = _useState6[1];
  var _useStateInputOrigin = useState(null),
    _useStateInputOrigin2 = _slicedToArray(_useStateInputOrigin, 2),
    inputOrigin = _useStateInputOrigin2[0],
    setInputOrigin = _useStateInputOrigin2[1];
  var _useState7 = useState(INITIAL_DATA),
    _useState8 = _slicedToArray(_useState7, 2),
    items = _useState8[0],
    setItems = _useState8[1];
  var _useState9 = useState(''),
    _useState10 = _slicedToArray(_useState9, 2),
    searchQuery = _useState10[0],
    setSearchQuery = _useState10[1];
  var _useState11 = useState(null),
    _useState12 = _slicedToArray(_useState11, 2),
    previewItem = _useState12[0],
    setPreviewItem = _useState12[1];
  var _useState13 = useState(null),
    _useState14 = _slicedToArray(_useState13, 2),
    detailItem = _useState14[0],
    setDetailItem = _useState14[1];
  var _useState15 = useState(''),
    _useState16 = _slicedToArray(_useState15, 2),
    inputTitle = _useState16[0],
    setInputTitle = _useState16[1];
  var _useState17 = useState(null),
    _useState18 = _slicedToArray(_useState17, 2),
    matchedItemId = _useState18[0],
    setMatchedItemId = _useState18[1];
  var _useState19 = useState(''),
    _useState20 = _slicedToArray(_useState19, 2),
    inputLog = _useState20[0],
    setInputLog = _useState20[1];
  var _useState21 = useState([]),
    _useState22 = _slicedToArray(_useState21, 2),
    inputParty = _useState22[0],
    setInputParty = _useState22[1];
  var _useState23 = useState(''),
    _useState24 = _slicedToArray(_useState23, 2),
    inputPartyQuery = _useState24[0],
    setInputPartyQuery = _useState24[1];
  var _useState25 = useState([]),
    _useState26 = _slicedToArray(_useState25, 2),
    inputSpecial = _useState26[0],
    setInputSpecial = _useState26[1];
  var _useState27 = useState(''),
    _useState28 = _slicedToArray(_useState27, 2),
    inputSpecialQuery = _useState28[0],
    setInputSpecialQuery = _useState28[1];
  var _useState29 = useState(new Date().toISOString().split('T')[0]),
    _useState30 = _slicedToArray(_useState29, 2),
    inputDate = _useState30[0],
    setInputDate = _useState30[1];
  var createEmptyDemandFields = function createEmptyDemandFields() {
    return {
      demand_type: '',
      status: '\u89C4\u5212\u4E2D',
      priority: '',
      demand_value: '',
      system_module: '',
      module: '',
      iteration_version: '',
      business_side: '',
      received_date: '',
      expected_launch_date: '',
      planned_launch_date: '',
      planning_start_month: '',
      owner: '',
      remaining_days: '',
      other_system_time: ''
    };
  };
  var DEMAND_STATUS_OPTIONS = ['规划中', '需求设计中', '待研发就绪', '研发中', '测试中', '已上线', '已取消'];
  var VERSION_STATUS_OPTIONS = DEMAND_STATUS_OPTIONS;
  var DEMAND_PRIORITY_OPTIONS = ['P0 / 非常重要', 'P1 / 重要', 'P2 / 一般', 'P3 / 低'];
  var BUG_PRIORITY_OPTIONS = ['P0 / 阻断性', 'P1 / 严重', 'P2 / 一般', 'P3 / 轻微'];
  var DEMAND_BUSINESS_SIDE_OPTIONS = ['天眼', '控制塔', 'JusGo', 'Juslink 自营', '4PL', '大数据'];
  var _useStateDemandFields = useState(createEmptyDemandFields()),
    _useStateDemandFields2 = _slicedToArray(_useStateDemandFields, 2),
    demandFields = _useStateDemandFields2[0],
    setDemandFields = _useStateDemandFields2[1];
  var _useStateWecomImportOpen = useState(false),
    _useStateWecomImportOpen2 = _slicedToArray(_useStateWecomImportOpen, 2),
    wecomImportOpen = _useStateWecomImportOpen2[0],
    setWecomImportOpen = _useStateWecomImportOpen2[1];
  var _useStateDemandBoardMode = useState('table'),
    _useStateDemandBoardMode2 = _slicedToArray(_useStateDemandBoardMode, 2),
    demandBoardMode = _useStateDemandBoardMode2[0],
    setDemandBoardMode = _useStateDemandBoardMode2[1];
  var _useStateDemandDisplayType = useState('table'),
    _useStateDemandDisplayType2 = _slicedToArray(_useStateDemandDisplayType, 2),
    demandDisplayType = _useStateDemandDisplayType2[0],
    setDemandDisplayType = _useStateDemandDisplayType2[1];
  var _useStateMetaDictOpen = useState(false),
    _useStateMetaDictOpen2 = _slicedToArray(_useStateMetaDictOpen, 2),
    metaDictOpen = _useStateMetaDictOpen2[0],
    setMetaDictOpen = _useStateMetaDictOpen2[1];
  var _useStateOnboardingOpen = useState(false),
    _useStateOnboardingOpen2 = _slicedToArray(_useStateOnboardingOpen, 2),
    onboardingOpen = _useStateOnboardingOpen2[0],
    setOnboardingOpen = _useStateOnboardingOpen2[1];
  var _useStateMetaDictLoaded = useState(false),
    _useStateMetaDictLoaded2 = _slicedToArray(_useStateMetaDictLoaded, 2),
    metaDictLoaded = _useStateMetaDictLoaded2[0],
    setMetaDictLoaded = _useStateMetaDictLoaded2[1];
  var _useStateAiCommandOpen = useState(false),
    _useStateAiCommandOpen2 = _slicedToArray(_useStateAiCommandOpen, 2),
    aiCommandOpen = _useStateAiCommandOpen2[0],
    setAiCommandOpen = _useStateAiCommandOpen2[1];
  var _useStateDemandCreateOpen = useState(false),
    _useStateDemandCreateOpen2 = _slicedToArray(_useStateDemandCreateOpen, 2),
    demandCreateOpen = _useStateDemandCreateOpen2[0],
    setDemandCreateOpen = _useStateDemandCreateOpen2[1];
  var _useStateDemandCreateDraft = useState(null),
    _useStateDemandCreateDraft2 = _slicedToArray(_useStateDemandCreateDraft, 2),
    demandCreateDraft = _useStateDemandCreateDraft2[0],
    setDemandCreateDraft = _useStateDemandCreateDraft2[1];
  var DEFAULT_MODULES_BY_SYSTEM = {
    '智链平台': [
      '中台-Tool 及CLI 中心',
      '中台-Token 计费与成本中心',
      '中台-平台底座与公共服务',
      '中台-JusBuddy 桌面插件',
      '中台-场景专家及Skill',
      '中台-JusBuddy 网页端'
    ],
    '业务中台': [
      '账号租户与权限',
      '主数据与基础数据',
      '运营与推广',
      '门户与工作台',
      '消息与协同通知',
      '配置与流程引擎',
      '开放集成与文件'
    ],
    '技术中台': [
      '智能文档转换中心'
    ]
  };
  var DEFAULT_MODULE_DESCRIPTIONS = {
    '中台-Tool 及CLI 中心': 'API Key、Tool 管理、CLI 工具、MCP 协议与应用授权',
    '中台-Token 计费与成本中心': 'Token 计量计费、额度校验、授信额度、价格配置、账单与用量明细',
    '中台-平台底座与公共服务': 'Higress 通道、多租户授权、沙箱隔离、埋点与公共服务底座',
    '中台-JusBuddy 桌面插件': 'DSH 桌面插件、客户端体验与桌面端集成',
    '中台-场景专家及Skill': '官方/自建场景专家、Skill 管理与编排、知识库管理',
    '中台-JusBuddy 网页端': 'JusBuddy Web 端会话、页面功能与交互',
    '账号租户与权限': '统一登录、统一认证、租户中心、租户体系、租户配置、业务公司中心、外部账号绑定、权限服务、数据权限、数据授权',
    '主数据与基础数据': '租户主数据、JusLink基础数据、基础数据服务、地址服务、数据映射、节点服务、字典服务、标签服务',
    '运营与推广': '营销活动、福利任务、Banner 与分平台推广、渠道推荐、运营报表、公告中心、帮助中心',
    '门户与工作台': '官网（中英文/Cloud）、Hub/智链门户、Widget管理、产品协同、用户反馈',
    '消息与协同通知': '消息中心、消息服务、用户通知、IM、即时通讯、关注服务',
    '配置与流程引擎': '应用元数据、表单自定义、流程中心、规则引擎、业务配置、配置服务、任务中心、异常处理',
    '开放集成与文件': 'OpenAPI、系统回调、业务事件、编排中心、数据转换、文件服务、文件生成、日志服务',
    '智能文档转换中心': 'AI 文档解析与数据提取、ZIP 压缩包提取、审核中心、工作空间与文档类型配置'
  };
  var DEFAULT_MILESTONES_BY_SYSTEM = {
    '智链平台': [
      { name: 'M0 基建准入', targetDate: '2026-12-31', quarter: '2026-Q4', description: 'API Key、授权、MCP 协议、Higress 通道等基建能力' },
      { name: 'M1 桌面插件 POC 跑通', targetDate: '2026-12-31', quarter: '2026-Q4', description: 'DSH 桌面端插件基础搭建与 POC 验证' },
      { name: 'M2 桌面端正式上线', targetDate: '2027-01-31', quarter: '2027-Q1', description: '桌面端 Skill/专家自建、知识库管理、Tool 管理中心、通知与埋点' },
      { name: 'M3 Web 端正式上线', targetDate: '2027-04-15', quarter: '2027-Q2', description: 'JusBuddy 网页端、沙箱隔离、Token 计量计费与额度校验' },
      { name: 'M4 商业化结算闭环', targetDate: '2027-06-30', quarter: '2027-Q2', description: '客户账单、授信额度、价格配置与用量统计明细' },
      { name: '常规迭代', targetDate: '', quarter: '', description: '日常功能优化与常规迭代事项' }
    ],
    '业务中台': [
      { name: '中台 - 常规迭代', targetDate: '', quarter: '', description: '日常功能优化、运营推广与各业务方常规协作需求' }
    ],
    '技术中台': [
      { name: '常规迭代', targetDate: '', quarter: '', description: '日常功能优化与技术中台迭代事项' }
    ]
  };
  var _useStateMetaDict = useState({
    modulesBySystem: DEFAULT_MODULES_BY_SYSTEM,
    moduleDescriptions: DEFAULT_MODULE_DESCRIPTIONS,
    modules: DEFAULT_MODULES_BY_SYSTEM['智链平台'].concat(DEFAULT_MODULES_BY_SYSTEM['业务中台'], DEFAULT_MODULES_BY_SYSTEM['技术中台']),
    milestonesBySystem: DEFAULT_MILESTONES_BY_SYSTEM,
    milestones: DEFAULT_MILESTONES_BY_SYSTEM['智链平台']
  }),
    _useStateMetaDict2 = _slicedToArray(_useStateMetaDict, 2),
    metaDict = _useStateMetaDict2[0],
    setMetaDict = _useStateMetaDict2[1];
  var getModulesForSystem = function getModulesForSystem(sys) {
    var bySys = metaDict && metaDict.modulesBySystem;
    if (sys && bySys && Array.isArray(bySys[sys]) && bySys[sys].length) return bySys[sys];
    return metaDict && Array.isArray(metaDict.modules) ? metaDict.modules : [];
  };
  var getMilestonesForSystem = function getMilestonesForSystem(sys) {
    var bySys = metaDict && metaDict.milestonesBySystem;
    if (sys && bySys && Array.isArray(bySys[sys]) && bySys[sys].length) return bySys[sys];
    return metaDict && Array.isArray(metaDict.milestones) ? metaDict.milestones : [];
  };
  useEffect(function () {
    var api = window.CoreStudioDesktopApi;
    if (api && api.loadMetaDict) {
      api.loadMetaDict().then(function (data) {
        if (data && Array.isArray(data.systems) && window.KorinSystems) {
          window.KorinSystems.setSystems(data.systems);
        }
        if (data && Array.isArray(data.stakeholders) && window.KorinSystems && window.KorinSystems.setStakeholders) {
          window.KorinSystems.setStakeholders(data.stakeholders);
        }
        if (data && Array.isArray(data.modules)) {
          setMetaDict(function (prev) {
            var nextBySys = (data.modulesBySystem && typeof data.modulesBySystem === 'object')
              ? data.modulesBySystem
              : prev.modulesBySystem;
            var nextDesc = _objectSpread(_objectSpread({}, prev.moduleDescriptions || {}), data.moduleDescriptions || {});
            var flatMods = (data.modulesBySystem && Array.isArray(data.modules))
              ? data.modules
              : Array.from(new Set([].concat(nextBySys['智链平台'] || [], nextBySys['业务中台'] || [], nextBySys['技术中台'] || [])));
            var nextMsBySys = (data.milestonesBySystem && typeof data.milestonesBySystem === 'object')
              ? data.milestonesBySystem
              : prev.milestonesBySystem;
            return _objectSpread(_objectSpread({}, prev), data, {
              modulesBySystem: nextBySys,
              moduleDescriptions: nextDesc,
              modules: flatMods,
              milestonesBySystem: nextMsBySys
            });
          });
        }
        setMetaDictLoaded(true);
      }).catch(function () { setMetaDictLoaded(true); });
    }
  }, []);
  var handleSaveMetaDict = function handleSaveMetaDict(nextDict) {
    if (nextDict && Array.isArray(nextDict.systems) && window.KorinSystems) {
      window.KorinSystems.setSystems(nextDict.systems);
    }
    if (nextDict && Array.isArray(nextDict.stakeholders) && window.KorinSystems && window.KorinSystems.setStakeholders) {
      window.KorinSystems.setStakeholders(nextDict.stakeholders);
    }
    setMetaDict(nextDict);
    var api = window.CoreStudioDesktopApi;
    if (api && api.saveMetaDict) {
      return api.saveMetaDict(nextDict).then(function (saved) {
        if (saved && Array.isArray(saved.systems) && window.KorinSystems) {
          window.KorinSystems.setSystems(saved.systems);
        }
        if (saved && Array.isArray(saved.stakeholders) && window.KorinSystems && window.KorinSystems.setStakeholders) {
          window.KorinSystems.setStakeholders(saved.stakeholders);
        }
        if (saved && Array.isArray(saved.modules)) {
          setMetaDict(function (prev) {
            return _objectSpread(_objectSpread({}, prev), saved, {
              modulesBySystem: (saved.modulesBySystem && typeof saved.modulesBySystem === 'object') ? saved.modulesBySystem : nextDict.modulesBySystem,
              moduleDescriptions: _objectSpread(_objectSpread({}, prev.moduleDescriptions || {}), saved.moduleDescriptions || nextDict.moduleDescriptions || {}),
              milestonesBySystem: (saved.milestonesBySystem && typeof saved.milestonesBySystem === 'object') ? saved.milestonesBySystem : nextDict.milestonesBySystem
            });
          });
        }
        return saved;
      });
    }
    return Promise.resolve(nextDict);
  };
  var buildAiMatchExamples = function buildAiMatchExamples(excludeId, targetSys) {
    var sysModSet = new Set(getModulesForSystem(targetSys));
    return (items || []).filter(function (it) {
      if (!it || String(it.id) === String(excludeId)) return false;
      if (targetSys && String(it.tags || '').trim() !== targetSys) return false;
      var f = it.demand_fields || {};
      var modStr = String(f.system_module || f.module || '').trim();
      if (!modStr) return false;
      var mods = modStr.split(/[,，、;；]/).map(function (s) { return s.trim(); }).filter(Boolean);
      return mods.some(function (m) { return sysModSet.has(m); });
    }).slice(0, 12).map(function (it) {
      var f = it.demand_fields || {};
      return {
        title: it.title || '',
        detail: String(f.detail_spec || it.current_log || '').slice(0, 120),
        modules: String(f.system_module || f.module || '').split(/[,，、;；]/).map(function (s) { return s.trim(); }).filter(Boolean),
        milestone: it.special || ''
      };
    });
  };
  var handleAiMatchMeta = function handleAiMatchMeta(payload, excludeId) {
    var api = window.CoreStudioDesktopApi;
    var targetSys = String(payload && payload.system || '').trim();
    var scopedModules = getModulesForSystem(targetSys);
    var scopedMilestones = getMilestonesForSystem(targetSys);
    var reqBody = {
      system: targetSys,
      title: payload && payload.title || '',
      detail: payload && payload.detail || '',
      remark: payload && payload.remark || '',
      modules: scopedModules,
      moduleDescriptions: metaDict.moduleDescriptions || {},
      milestones: scopedMilestones,
      examples: buildAiMatchExamples(excludeId, targetSys)
    };
    if (api && api.matchDemandMeta) return api.matchDemandMeta(reqBody);
    var prefix = window.__KORIN_API_PREFIX__ || (location.pathname.indexOf('/korin-desk') === 0 ? '/korin-desk/api' : '/api');
    return fetch(prefix + '/ai/match-meta', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(reqBody)
    }).then(function (r) { return r.json(); });
  };
  var handleBatchAiMatch = function handleBatchAiMatch(selectedItems) {
    var list = Array.isArray(selectedItems) ? selectedItems : [];
    if (!list.length) return Promise.resolve('');
    var today = new Date().toISOString().split('T')[0];
    var patchMap = {};
    var chain = Promise.resolve();
    list.forEach(function (it) {
      chain = chain.then(function () {
        var f = it && it.demand_fields || {};
        return handleAiMatchMeta({
          system: String(it.tags || f.system || '').trim(),
          title: it.title || '',
          detail: f.detail_spec || it.current_log || '',
          remark: f.wecom_remark || ''
        }, it.id).then(function (res) {
          if (res && res.ok) patchMap[String(it.id)] = res;
        }).catch(function () {});
      });
    });
    return chain.then(function () {
      var matchedCount = Object.keys(patchMap).length;
      if (!matchedCount) return '未获得有效 AI 匹配结果';
      var nextItems = (items || []).map(function (it) {
        var res = patchMap[String(it && it.id)];
        if (!res) return it;
        var f = it.demand_fields || {};
        var nextModStr = Array.isArray(res.modules) && res.modules.length ? res.modules.join(', ') : (f.system_module || f.module || '');
        var nextMs = res.milestone || it.special || '';
        var nextQ = res.quarter || f.wecom_quarter || '';
        return _objectSpread(_objectSpread({}, it), {}, {
          special: nextMs,
          demand_fields: _objectSpread(_objectSpread({}, f), {}, {
            system_module: nextModStr,
            module: nextModStr,
            wecom_quarter: nextQ
          }),
          updated_at: today
        });
      });
      setItems(nextItems);
      saveAllImmediate(nextItems, adminSpecialShells, versionRecords);
      return '已完成 ' + matchedCount + ' 条需求的 AI 模块与里程碑匹配';
    });
  };
  var deriveQuarterFromDate = function deriveQuarterFromDate(dateStr) {
    var m = String(dateStr || '').trim().match(/^(\d{4})-(\d{2})/);
    if (!m) return '';
    var q = Math.ceil(Number(m[2]) / 3);
    return m[1] + '-Q' + q;
  };
  var normalizeVerBodyForMatch = function normalizeVerBodyForMatch(raw, sys) {
    var s = String(raw || '').trim();
    if (!s || s === '—' || s === '-') return '';
    var sysList = ['智链平台', '业务中台', '技术中台'];
    var curSys = normalizeDemandCategory(sys || '');
    if (curSys && sysList.indexOf(curSys) < 0) sysList.unshift(curSys);
    for (var i = 0; i < sysList.length; i++) {
      var prefix = sysList[i];
      if (prefix && s.indexOf(prefix) === 0) {
        s = s.slice(prefix.length).replace(/^[\s\-—–·:：]+/, '').trim();
        break;
      }
    }
    if (!s) return '';
    if (/^\d+(?:\.\d+){1,3}$/.test(s)) return 'V' + s;
    s = s.replace(/\bv\s*(\d+(?:\.\d+){1,3})\b/gi, function (_, num) { return 'V' + num; });
    return s.replace(/\s+/g, ' ').trim();
  };
  var demandHasVersionToken = function demandHasVersionToken(df, itemSys, targetUpper) {
    if (!targetUpper || !df) return false;
    var fields = [df.iteration_version, df.version_no, df.version, df.planned_version];
    for (var i = 0; i < fields.length; i++) {
      var raw = String(fields[i] || '').trim();
      if (!raw) continue;
      if (normalizeVerBodyForMatch(raw, itemSys).toUpperCase() === targetUpper) return true;
      var parts = raw.split(/[/,，、;；]+/);
      for (var j = 0; j < parts.length; j++) {
        if (normalizeVerBodyForMatch(parts[j], itemSys).toUpperCase() === targetUpper) return true;
      }
    }
    return false;
  };
  var getItemSystemForVersion = function getItemSystemForVersion(it) {
    var df = (it && it.demand_fields) || {};
    return normalizeDemandCategory((it && it.tags) || df.system || '');
  };
  var isDemandRecordItem = function isDemandRecordItem(it) {
    if (!it || isQuickNoteItem(it) || isMaterialRecord(it) || it.tags === '__demandPlan') return false;
    return isDemandCategory(getItemSystemForVersion(it));
  };
  var replaceVersionTokenInFields = function replaceVersionTokenInFields(df, itemSys, matchUpperSet, replacementValue) {
    var nextDf = _objectSpread({}, df || {});
    var keys = ['iteration_version', 'version_no', 'version', 'planned_version'];
    var changed = false;
    for (var i = 0; i < keys.length; i++) {
      var k = keys[i];
      var raw = String(nextDf[k] || '').trim();
      if (!raw) continue;
      var directUpper = normalizeVerBodyForMatch(raw, itemSys).toUpperCase();
      if (directUpper && matchUpperSet.has(directUpper)) {
        if (nextDf[k] !== replacementValue) {
          nextDf[k] = replacementValue;
          changed = true;
        }
        continue;
      }
      if (/[/,，、;；]/.test(raw)) {
        var parts = raw.split(/[/,，、;；]+/).map(function (p) { return p.trim(); }).filter(Boolean);
        var nextParts = [];
        var hit = false;
        for (var j = 0; j < parts.length; j++) {
          var partUpper = normalizeVerBodyForMatch(parts[j], itemSys).toUpperCase();
          if (partUpper && matchUpperSet.has(partUpper)) {
            hit = true;
            if (replacementValue && nextParts.indexOf(replacementValue) < 0) nextParts.push(replacementValue);
          } else if (nextParts.indexOf(parts[j]) < 0) {
            nextParts.push(parts[j]);
          }
        }
        if (hit) {
          nextDf[k] = nextParts.join(' / ');
          changed = true;
        }
      }
    }
    return { nextDf: nextDf, changed: changed };
  };
  var removeVersionTokenFromFields = function removeVersionTokenFromFields(df, itemSys, matchUpperSet) {
    return replaceVersionTokenInFields(df, itemSys, matchUpperSet, '');
  };
  var syncVersionDatesFromDemands = function syncVersionDatesFromDemands(sourceItems, sourceVersions) {
    if (!Array.isArray(sourceVersions) || !sourceVersions.length) return sourceVersions;
    var extractIso = function (val) {
      var m = String(val || '').trim().match(/\d{4}-\d{2}-\d{2}/);
      return m ? m[0] : '';
    };
    var demandList = (sourceItems || []).filter(function (it) {
      return isDemandRecordItem(it);
    });
    var today = new Date().toISOString().split('T')[0];
    var anyChanged = false;

    var nextVersions = sourceVersions.map(function (v) {
      if (!v) return v;
      var vf = v.fields || {};
      var dispatchManual = Boolean(vf.dispatch_manual);
      var devManual = Boolean(vf.dev_manual);
      var sitManual = Boolean(vf.sit_manual);
      var uatManual = Boolean(vf.uat_manual);
      var launchManual = Boolean(vf.launch_manual);
      if (dispatchManual && devManual && sitManual && uatManual && launchManual) return v;

      var sys = normalizeDemandCategory(v.system || '');
      var rawVer = String(v.version_no || vf.version_no || '').trim();
      var verUpper = normalizeVerBodyForMatch(rawVer, sys).toUpperCase();
      var explicitIds = Array.isArray(v.linked_demand_ids) ? v.linked_demand_ids.map(String) : [];

      var linked = demandList.filter(function (it) {
        if (explicitIds.indexOf(String(it.id)) >= 0) return true;
        if (!verUpper) return false;
        var df = it.demand_fields || {};
        var itSys = normalizeDemandCategory(it.tags || df.system || '');
        if (sys && itSys && itSys !== sys) return false;
        return demandHasVersionToken(df, itSys, verUpper);
      });

      var activeLinked = linked.filter(function (it) {
        var df = it.demand_fields || {};
        var st = String(df.status || it.status || '').trim();
        return st.indexOf('取消') < 0 && st.indexOf('作废') < 0;
      });
      if (!activeLinked.length) return v;

      var dispatches = activeLinked.map(function (it) {
        return extractIso((it.demand_fields || {}).dispatch_date);
      }).filter(Boolean).sort();
      var devs = activeLinked.map(function (it) {
        return extractIso((it.demand_fields || {}).dev_date);
      }).filter(Boolean).sort();
      var sits = activeLinked.map(function (it) {
        return extractIso((it.demand_fields || {}).sit_date);
      }).filter(Boolean).sort();
      var accs = activeLinked.map(function (it) {
        return extractIso((it.demand_fields || {}).acceptance_date);
      }).filter(Boolean).sort();
      var rels = activeLinked.map(function (it) {
        var df = it.demand_fields || {};
        return extractIso(df.planned_launch_date || df.expected_launch_date);
      }).filter(Boolean).sort();

      var derivedDispatch = dispatches.length ? dispatches[dispatches.length - 1] : '';
      var derivedDev = devs.length ? devs[devs.length - 1] : '';
      var derivedSit = sits.length ? sits[sits.length - 1] : '';
      var derivedAcc = accs.length ? accs[accs.length - 1] : '';
      var derivedLaunch = rels.length ? rels[rels.length - 1] : '';

      var curDispatch = extractIso(vf.dispatch_date || vf.review_time);
      var curDev = extractIso(vf.dev_date || vf.dev_start_time);
      var curSit = extractIso(vf.sit_date || vf.sit_test_time);
      var curAcc = extractIso(vf.acceptance_date || vf.dev_test_time || vf.acceptance_time);
      var curLaunch = extractIso(vf.planned_launch_time || v.planned_launch_time || vf.actual_launch_time || v.actual_launch_time);

      // Preserve version's own stored date when active linked demands carry no date for that milestone.
      var needDispatchUpdate = !dispatchManual && Boolean(derivedDispatch) && derivedDispatch !== curDispatch;
      var needDevUpdate = !devManual && Boolean(derivedDev) && derivedDev !== curDev;
      var needSitUpdate = !sitManual && Boolean(derivedSit) && derivedSit !== curSit;
      var needAccUpdate = !uatManual && Boolean(derivedAcc) && derivedAcc !== curAcc;
      var needLaunchUpdate = !launchManual && Boolean(derivedLaunch) && derivedLaunch !== curLaunch;
      if (!needDispatchUpdate && !needDevUpdate && !needSitUpdate && !needAccUpdate && !needLaunchUpdate) return v;

      anyChanged = true;
      var nextFields = _objectSpread({}, vf);
      if (needDispatchUpdate) {
        nextFields.dispatch_date = derivedDispatch;
        nextFields.review_time = derivedDispatch;
      }
      if (needDevUpdate) {
        nextFields.dev_date = derivedDev;
        nextFields.dev_start_time = derivedDev;
      }
      if (needSitUpdate) {
        nextFields.sit_date = derivedSit;
        nextFields.sit_test_time = derivedSit;
      }
      if (needAccUpdate) {
        nextFields.acceptance_date = derivedAcc;
        nextFields.dev_test_time = derivedAcc;
      }
      if (needLaunchUpdate) {
        nextFields.planned_launch_time = derivedLaunch;
        nextFields.actual_launch_time = derivedLaunch;
      }
      return _objectSpread(_objectSpread({}, v), {}, {
        planned_launch_time: needLaunchUpdate ? derivedLaunch : v.planned_launch_time,
        actual_launch_time: needLaunchUpdate ? derivedLaunch : v.actual_launch_time,
        updated_at: today,
        fields: nextFields
      });
    });

    return anyChanged ? nextVersions : sourceVersions;
  };
  var syncDemandDatesFromVersion = function syncDemandDatesFromVersion(sourceItems, targetVersion, datePatch, todayStr) {
    if (!Array.isArray(sourceItems) || !targetVersion || !datePatch) return sourceItems;
    var hasPatch = datePatch.dispatchDate !== undefined ||
      datePatch.devDate !== undefined ||
      datePatch.sitDate !== undefined ||
      datePatch.acceptanceDate !== undefined ||
      datePatch.launchDate !== undefined;
    if (!hasPatch) return sourceItems;

    var linkedSet = new Set();
    if (Array.isArray(targetVersion.linked_demand_ids)) {
      targetVersion.linked_demand_ids.forEach(function (id) { linkedSet.add(String(id)); });
    }
    if (Array.isArray(targetVersion.linkedDemandIds)) {
      targetVersion.linkedDemandIds.forEach(function (id) { linkedSet.add(String(id)); });
    }
    if (Array.isArray(targetVersion.linkedDemands)) {
      targetVersion.linkedDemands.forEach(function (d) { if (d && d.id) linkedSet.add(String(d.id)); });
    }
    var targetSys = normalizeDemandCategory(targetVersion.system || '');
    var rawVer = String(targetVersion.version_no || targetVersion.versionNo || (targetVersion.fields && targetVersion.fields.version_no) || '').trim();
    var verUpper = normalizeVerBodyForMatch(rawVer, targetSys).toUpperCase();
    var nextQuarter = datePatch.acceptanceDate !== undefined ? deriveQuarterFromDate(datePatch.acceptanceDate) : '';
    var anyChanged = false;

    var nextItems = sourceItems.map(function (it) {
      if (!isDemandRecordItem(it)) return it;
      var df = it.demand_fields || {};
      var itSys = getItemSystemForVersion(it);
      var sameSys = !targetSys || !itSys || itSys === targetSys;
      var isLinked = linkedSet.has(String(it.id)) || (sameSys && Boolean(verUpper) && demandHasVersionToken(df, itSys, verUpper));
      if (!isLinked) return it;
      var nextDf = _objectSpread({}, df);
      var itemChanged = false;
      if (datePatch.dispatchDate !== undefined && String(nextDf.dispatch_date || '') !== String(datePatch.dispatchDate || '')) {
        nextDf.dispatch_date = datePatch.dispatchDate;
        itemChanged = true;
      }
      if (datePatch.devDate !== undefined && String(nextDf.dev_date || '') !== String(datePatch.devDate || '')) {
        nextDf.dev_date = datePatch.devDate;
        itemChanged = true;
      }
      if (datePatch.sitDate !== undefined && String(nextDf.sit_date || '') !== String(datePatch.sitDate || '')) {
        nextDf.sit_date = datePatch.sitDate;
        itemChanged = true;
      }
      if (datePatch.acceptanceDate !== undefined) {
        if (String(nextDf.acceptance_date || '') !== String(datePatch.acceptanceDate || '')) {
          nextDf.acceptance_date = datePatch.acceptanceDate;
          itemChanged = true;
        }
        if (nextQuarter && String(nextDf.wecom_quarter || '') !== nextQuarter) {
          nextDf.wecom_quarter = nextQuarter;
          itemChanged = true;
        }
      }
      if (datePatch.launchDate !== undefined) {
        if (String(nextDf.planned_launch_date || '') !== String(datePatch.launchDate || '') ||
            String(nextDf.expected_launch_date || '') !== String(datePatch.launchDate || '')) {
          nextDf.planned_launch_date = datePatch.launchDate;
          nextDf.expected_launch_date = datePatch.launchDate;
          itemChanged = true;
        }
      }
      if (!itemChanged) return it;
      anyChanged = true;
      return _objectSpread(_objectSpread({}, it), {}, {
        updated_at: todayStr || new Date().toISOString().slice(0, 10),
        demand_fields: nextDf
      });
    });
    return anyChanged ? nextItems : sourceItems;
  };
  var handleInlineUpdateDemand = function handleInlineUpdateDemand(itemId, patch) {
    if (!itemId || !patch) return;
    var today = new Date().toISOString().split('T')[0];
    var sourceItem = (items || []).find(function (it) { return it && String(it.id) === String(itemId); });
    if (!sourceItem) return;
    if (patch.version !== undefined) {
      var nextVersion = String(patch.version || '').trim();
      var oldSys = getItemSystemForVersion(sourceItem);
      var oldMatchUpperSet = new Set();
      var detachedVersions = (versionRecords || []).map(function (v) {
        if (!v) return v;
        var linked = Array.isArray(v.linked_demand_ids) ? v.linked_demand_ids.map(function (id) { return String(id); }) : [];
        var vf = v.fields || {};
        var rawNo = String(v.version_no || vf.version_no || '');
        var vUpper = normalizeVerBodyForMatch(rawNo, v.system || oldSys).toUpperCase();
        var hadExplicit = linked.indexOf(String(itemId)) >= 0;
        var sameSys = !v.system || !oldSys || String(v.system).trim() === String(oldSys).trim();
        if (hadExplicit || (sameSys && vUpper && demandHasVersionToken(sourceItem.demand_fields || {}, oldSys, vUpper))) {
          if (vUpper) oldMatchUpperSet.add(vUpper);
        }
        if (!hadExplicit) return v;
        return _objectSpread(_objectSpread({}, v), {}, {
          linked_demand_ids: linked.filter(function (id) { return id !== String(itemId); }),
          updated_at: today
        });
      });
      if (nextVersion) {
        var nextUpper = nextVersion.toUpperCase();
        var targetCandidates = (versionRecords || []).filter(function (v) {
          if (!v) return false;
          var vf = v.fields || {};
          var raw = String(v.version_no || vf.version_no || '');
          var m = raw.match(/V\d+(?:\.\d+){1,3}/i);
          var pure = m ? m[0].toUpperCase() : raw.trim().toUpperCase();
          return pure === nextUpper;
        });
        var targetVersion = targetCandidates.find(function (v) {
          return String(v.system || '').trim() === String(sourceItem.tags || '').trim();
        }) || targetCandidates[0];
        if (targetVersion) {
          var targetRaw = String(targetVersion.version_no || (targetVersion.fields && targetVersion.fields.version_no) || '').trim();
          var targetLinked = Array.isArray(targetVersion.linked_demand_ids) ? targetVersion.linked_demand_ids.map(function (id) { return String(id); }) : [];
          var attachedTarget = _objectSpread(_objectSpread({}, targetVersion), {}, {
            linked_demand_ids: targetLinked.indexOf(String(itemId)) >= 0 ? targetLinked : targetLinked.concat([String(itemId)]),
            updated_at: today
          });
          var attachedVersions = detachedVersions.map(function (v) {
            return v && String(v.id) === String(targetVersion.id) ? attachedTarget : v;
          });
          var targetFields = _objectSpread({}, sourceItem.demand_fields || {});
          var hadOnlyPlanned = !String(targetFields.iteration_version || '').trim() && !String(targetFields.version_no || '').trim() && Boolean(String(targetFields.planned_version || '').trim());
          if (oldMatchUpperSet.size) {
            targetFields = replaceVersionTokenInFields(targetFields, oldSys, oldMatchUpperSet, targetRaw).nextDf;
          }
          targetFields.iteration_version = targetRaw;
          targetFields.version_no = targetRaw;
          if (hadOnlyPlanned) targetFields.planned_version = targetRaw;
          var targetVf = targetVersion.fields || {};
          var targetAcc = String(targetVf.acceptance_date || targetVf.dev_test_time || targetVf.acceptance_time || '').slice(0, 10);
          var targetQuarter = deriveQuarterFromDate(targetAcc);
          if (targetQuarter) targetFields.wecom_quarter = targetQuarter;
          var assignedItems = (items || []).map(function (it) {
            return it && String(it.id) === String(itemId) ? _objectSpread(_objectSpread({}, it), {}, {
              demand_fields: targetFields,
              updated_at: today
            }) : it;
          });
          var assignedVersions = syncVersionDatesFromDemands(assignedItems, attachedVersions);
          setItems(assignedItems);
          if (assignedVersions !== versionRecords) setVersionRecords(assignedVersions);
          saveAllImmediate(assignedItems, adminSpecialShells, assignedVersions);
          return;
        }
      }
      var nextFields = _objectSpread({}, sourceItem.demand_fields || {});
      if (oldMatchUpperSet.size) {
        nextFields = removeVersionTokenFromFields(nextFields, oldSys, oldMatchUpperSet).nextDf;
      }
      if (nextVersion) {
        nextFields.iteration_version = nextVersion;
        nextFields.version_no = nextVersion;
      } else {
        nextFields.iteration_version = '';
        nextFields.version_no = '';
        nextFields.version = '';
        nextFields.planned_version = '';
      }
      var versionChangedItems = (items || []).map(function (it) {
        return it && String(it.id) === String(itemId) ? _objectSpread(_objectSpread({}, it), {}, {
          demand_fields: nextFields,
          updated_at: today
        }) : it;
      });
      var syncedVersions = syncVersionDatesFromDemands(versionChangedItems, detachedVersions);
      setItems(versionChangedItems);
      if (syncedVersions !== versionRecords) setVersionRecords(syncedVersions);
      saveAllImmediate(versionChangedItems, adminSpecialShells, syncedVersions);
      return;
    }
    var nextItems = (items || []).map(function (it) {
      if (!it || String(it.id) !== String(itemId)) return it;
      var nextFields = _objectSpread({}, it.demand_fields || {});
      if (patch.status !== undefined) nextFields.status = patch.status;
      if (patch.priority !== undefined) nextFields.priority = patch.priority;
      if (patch.system !== undefined) nextFields.system = patch.system;
      if (patch.modules !== undefined) {
        var nextModStr = Array.isArray(patch.modules) ? patch.modules.filter(Boolean).join(', ') : String(patch.modules || '');
        nextFields.system_module = nextModStr;
        nextFields.module = nextModStr;
      }
      if (patch.dispatch_date !== undefined) nextFields.dispatch_date = patch.dispatch_date;
      if (patch.dev_date !== undefined) nextFields.dev_date = patch.dev_date;
      if (patch.sit_date !== undefined) nextFields.sit_date = patch.sit_date;
      if (patch.acceptance_date !== undefined) {
        nextFields.acceptance_date = patch.acceptance_date;
        var nextQuarter = deriveQuarterFromDate(patch.acceptance_date);
        if (nextQuarter) nextFields.wecom_quarter = nextQuarter;
      }
      if (patch.planned_launch_date !== undefined) {
        nextFields.planned_launch_date = patch.planned_launch_date;
        nextFields.expected_launch_date = patch.planned_launch_date;
      }
      return _objectSpread(_objectSpread({}, it), {}, {
        tags: patch.system !== undefined ? patch.system : it.tags,
        status: patch.status !== undefined ? patch.status : it.status,
        demand_fields: nextFields,
        updated_at: today
      });
    });
    var nextVersions = syncVersionDatesFromDemands(nextItems, versionRecords);
    setItems(nextItems);
    if (nextVersions !== versionRecords) setVersionRecords(nextVersions);
    saveAllImmediate(nextItems, adminSpecialShells, nextVersions);
  };
  var handleCreateDemandFromModal = function handleCreateDemandFromModal(payload) {
    if (!payload || !payload.title) return;
    const creation = window.KorinDemandMeta.localStamp();
    var today = creation.created_at;
    var newId = String(Date.now() + Math.floor(Math.random() * 1000));
    var sys = payload.system || '智链平台';
    var st = payload.status || '规划中';
    var modStr = Array.isArray(payload.modules) ? payload.modules.filter(Boolean).join(', ') : '';
    var bsStr = Array.isArray(payload.businessSides) ? payload.businessSides.filter(Boolean).join('、') : '';
    var detailStr = String(payload.detail || '').trim();
    var remarkStr = String(payload.remark || '').trim();
    var verNo = String(payload.versionNo || '').trim();
    var verId = String(payload.versionId || '').trim();
    var logSummary = (detailStr.split(/\r?\n/)[0] || '').trim() || '新建需求';

    var matchedVersion = null;
    if (verId || verNo) {
      var targetVerUpper = verNo.toUpperCase();
      matchedVersion = (versionRecords || []).find(function (v) {
        if (!v) return false;
        var matchId = verId && String(v.id) === verId;
        var vNoRaw = String(v.version_no || (v.fields && v.fields.version_no) || '').trim().toUpperCase();
        var matchNo = targetVerUpper && vNoRaw === targetVerUpper;
        return matchId || matchNo;
      }) || null;
    }
    var matchedVf = (matchedVersion && matchedVersion.fields) || {};
    var verAccDate = String(matchedVf.acceptance_date || matchedVf.dev_test_time || matchedVf.acceptance_time || '').slice(0, 10);
    var derivedQuarter = deriveQuarterFromDate(verAccDate);

    var newItem = {
      id: newId,
      title: String(payload.title || '').trim(),
      pinyin: typeof charToPinyinInitials === 'function' ? charToPinyinInitials(payload.title) : '',
      current_log: logSummary,
      logs: [],
      associated_party: '',
      special: String(payload.milestone || '').trim(),
      tags: sys,
      status: st,
      ...creation,
      updated_at: today,
      attachments: [],
      links: [],
      demand_fields: _objectSpread(_objectSpread({}, createEmptyDemandFields()), {}, {
        record_type: '需求',
        demand_type: '需求',
        system: sys,
        status: st,
        priority: payload.priority || 'P1',
        iteration_version: verNo,
        version_no: verNo,
        system_module: modStr,
        module: modStr,
        business_side: bsStr,
        requester: String(payload.requester || '').trim(),
        wecom_quarter: derivedQuarter || String(payload.quarter || '').trim(),
        dispatch_date: String(payload.dispatch_date || '').trim(),
        dev_date: String(payload.dev_date || '').trim(),
        sit_date: String(payload.sit_date || '').trim(),
        wecom_remark: remarkStr,
        remark: remarkStr,
        detail_spec: detailStr,
        detail: detailStr
      })
    };

    var nextItems = [newItem].concat(items || []);
    var nextVersions = versionRecords || [];
    if (verId || verNo) {
      var targetVerUpper = verNo.toUpperCase();
      nextVersions = (versionRecords || []).map(function (v) {
        if (!v) return v;
        var matchId = verId && String(v.id) === verId;
        var vNoRaw = String(v.version_no || (v.fields && v.fields.version_no) || '').trim().toUpperCase();
        var matchNo = targetVerUpper && vNoRaw === targetVerUpper;
        if (!matchId && !matchNo) return v;
        var prevLinked = Array.isArray(v.linked_demand_ids) ? v.linked_demand_ids.map(String) : [];
        if (prevLinked.indexOf(newId) < 0) prevLinked = prevLinked.concat([newId]);
        return _objectSpread(_objectSpread({}, v), {}, {
          linked_demand_ids: prevLinked,
          updated_at: today
        });
      });
      setVersionRecords(nextVersions);
    }
    var syncedVersions = syncVersionDatesFromDemands(nextItems, nextVersions);
    if (syncedVersions !== nextVersions) {
      nextVersions = syncedVersions;
      setVersionRecords(nextVersions);
    }

    setItems(nextItems);
    saveAllImmediate(nextItems, adminSpecialShells, nextVersions);
  };
  var buildAiCommandDemandSnapshot = function buildAiCommandDemandSnapshot() {
    var DEMAND_CATS = ['业务中台', '智链平台', '技术中台'];
    var verByDemandId = {};
    var verByNo = {};
    (versionRecords || []).forEach(function (v) {
      if (!v) return;
      var vf = v.fields || {};
      var vNoRaw = String(v.version_no || vf.version_no || '').trim();
      var m = vNoRaw.match(/V\d+(?:\.\d+){1,3}/i);
      var pureNo = (m ? m[0] : vNoRaw).toUpperCase();
      if (pureNo) verByNo[pureNo] = v;
      (Array.isArray(v.linked_demand_ids) ? v.linked_demand_ids : []).forEach(function (did) {
        verByDemandId[String(did)] = v;
      });
    });
    return (items || []).filter(function (it) {
      return it && isDemandCategory(it.tags);
    }).map(function (it) {
      var f = it.demand_fields || {};
      var modText = String(f.system_module || f.module || '').trim();
      var mods = modText ? modText.split(/[,，/、;；]/).map(function (s) { return s.trim(); }).filter(Boolean) : [];
      var detailText = String(f.detail || f.description || it.current_log || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
      var linkedVer = verByDemandId[String(it.id)] || null;
      var rawVerStr = String(f.iteration_version || f.version_no || f.version || '').trim();
      var vmMatch = rawVerStr.match(/V\d+(?:\.\d+){1,3}/i);
      var pureVer = vmMatch ? vmMatch[0].toUpperCase() : rawVerStr;
      if (!linkedVer && pureVer) linkedVer = verByNo[pureVer.toUpperCase()] || null;
      var lvf = (linkedVer && linkedVer.fields) || {};
      var accDate = linkedVer
        ? String(lvf.acceptance_date || lvf.dev_test_time || lvf.acceptance_time || '').slice(0, 10)
        : String(f.acceptance_date || '').slice(0, 10);
      var relDate = linkedVer
        ? String(lvf.planned_launch_time || linkedVer.planned_launch_time || lvf.actual_launch_time || linkedVer.actual_launch_time || '').slice(0, 10)
        : String(f.planned_launch_date || f.expected_launch_date || '').slice(0, 10);
      var derivedQ = accDate ? deriveQuarterFromDate(accDate) : '';
      return {
        id: String(it.id),
        title: String(it.title || '').trim(),
        detail: detailText.slice(0, 140),
        system: String(it.tags || '业务中台').trim(),
        status: String(it.status || f.status || '规划中').trim(),
        priority: String(f.priority || 'P1').trim(),
        version: (linkedVer && String(linkedVer.version_no || lvf.version_no || '').trim()) || rawVerStr,
        modules: mods,
        moduleText: modText,
        businessSide: String(f.business_side || '').trim(),
        milestone: String(it.special || '').trim(),
        quarter: derivedQ || String(f.wecom_quarter || '').trim(),
        acceptanceDate: accDate,
        releaseDate: relDate,
        remark: String(f.wecom_remark || f.remark || '').trim()
      };
    });
  };
  var handleParseAiCommand = function handleParseAiCommand(payload) {
    var api = window.CoreStudioDesktopApi;
    if (!api || !api.parseAiCommand) {
      return Promise.reject(new Error('AI 指令接口未就绪，请先重启 DSH 桌面端'));
    }
    return api.parseAiCommand({
      instruction: payload && payload.instruction || '',
      currentPlan: payload && payload.currentPlan || null,
      history: payload && payload.history || [],
      demands: buildAiCommandDemandSnapshot(),
      versions: (versionRecords || []).map(function (v) {
        var vf = v && v.fields || {};
        return {
          versionNo: v && (v.version_no || vf.version_no || v.name) || '',
          system: v && (v.system || vf.system) || '',
          status: v && (v.status || vf.status) || '',
          acceptanceDate: String((vf.acceptance_date || vf.dev_test_time || '')).slice(0, 10),
          launchDate: String((v && (v.actual_launch_time || v.planned_launch_time) || vf.actual_launch_time || vf.planned_launch_time || '')).slice(0, 10)
        };
      }),
      metaDict: metaDict,
      activeSystem: versionPlatformFilter || ''
    });
  };
  var handleExecuteAiCommandActions = function handleExecuteAiCommandActions(actions) {
    var list = Array.isArray(actions) ? actions : [];
    if (!list.length) return Promise.resolve('未执行任何变更');
    const creation = window.KorinDemandMeta.localStamp();
    var today = creation.created_at;
    var updateMap = {};
    var toCreate = [];
    var deleteIds = {};
    var taskActions = [];
    var mergedDupCount = 0;
    var normTitleKey = function (t) { return String(t || '').trim().replace(/\s+/g, ' ').toLowerCase(); };
    var existingByTitle = {};
    (items || []).forEach(function (it) {
      if (!it || !it.title) return;
      var st = String((it.demand_fields && it.demand_fields.status) || it.status || '').trim();
      if (st === '已取消') return;
      var key = normTitleKey(it.title);
      if (!key) return;
      if (!existingByTitle[key]) existingByTitle[key] = [];
      existingByTitle[key].push(it);
    });
    var seenCreateTitles = {};
    list.forEach(function (act) {
      if (!act) return;
      if (act.type === 'update_demand' && act.demandId && act.changes) {
        updateMap[String(act.demandId)] = _objectSpread({}, updateMap[String(act.demandId)] || {}, act.changes);
      } else if (act.type === 'create_demand' && act.demand && act.demand.title) {
        var tKey = normTitleKey(act.demand.title);
        var candidates = existingByTitle[tKey] || [];
        var targetSys = String(act.demand.system || '').trim();
        var matchedExisting = candidates.find(function (c) { return targetSys && String(c.tags || (c.demand_fields && c.demand_fields.system) || '').trim() === targetSys; }) || candidates[0];
        if (matchedExisting) {
          // 防重兜底：库里已存在同名未取消需求时，自动转为更新该需求，不再重复新建
          var d = act.demand;
          var patch = {};
          if (d.system) patch.system = d.system;
          if (d.status) patch.status = d.status;
          if (d.priority) patch.priority = d.priority;
          if (d.version) patch.version = d.version;
          if (Array.isArray(d.modules) && d.modules.length) patch.modules = d.modules;
          if (d.milestone) patch.milestone = d.milestone;
          if (d.quarter) patch.quarter = d.quarter;
          if (d.acceptance_date) patch.acceptance_date = d.acceptance_date;
          if (d.planned_launch_date) patch.planned_launch_date = d.planned_launch_date;
          if (d.remark) patch.remark = d.remark;
          if (d.parent_id) patch.parent_id = d.parent_id;
          if (d.parent_title) patch.parent_title = d.parent_title;
          if (Array.isArray(d.business_side) && d.business_side.length) patch.business_side = d.business_side;
          updateMap[String(matchedExisting.id)] = _objectSpread({}, updateMap[String(matchedExisting.id)] || {}, patch);
          mergedDupCount += 1;
        } else if (!seenCreateTitles[tKey]) {
          seenCreateTitles[tKey] = true;
          toCreate.push(act.demand);
        }
      } else if (act.type === 'delete_demand' && act.demandId) {
        deleteIds[String(act.demandId)] = true;
      } else if (act.type && act.type !== 'update_demand' && act.type !== 'create_demand' && act.type !== 'delete_demand') {
        taskActions.push(act);
      }
    });
    var updatedCount = 0;
    var nextItems = (items || []).map(function (it) {
      var patch = it && updateMap[String(it.id)];
      if (!patch) return it;
      updatedCount += 1;
      var nextFields = _objectSpread({}, it.demand_fields || {});
      if (patch.system !== undefined) nextFields.system = patch.system;
      if (patch.status !== undefined) nextFields.status = patch.status;
      if (patch.priority !== undefined) nextFields.priority = patch.priority;
      if (patch.version !== undefined) nextFields.iteration_version = patch.version;
      if (patch.modules !== undefined) {
        var modStr = Array.isArray(patch.modules) ? patch.modules.join(' / ') : String(patch.modules || '');
        nextFields.system_module = modStr;
        nextFields.module = modStr;
      }
      if (patch.quarter !== undefined) nextFields.wecom_quarter = patch.quarter;
      if (patch.dispatch_date !== undefined) nextFields.dispatch_date = patch.dispatch_date;
      if (patch.dev_date !== undefined) nextFields.dev_date = patch.dev_date;
      if (patch.sit_date !== undefined) nextFields.sit_date = patch.sit_date;
      if (patch.acceptance_date !== undefined) nextFields.acceptance_date = patch.acceptance_date;
      if (patch.planned_launch_date !== undefined) {
        nextFields.planned_launch_date = patch.planned_launch_date;
        nextFields.expected_launch_date = patch.planned_launch_date;
      }
      if (patch.remark !== undefined) {
        nextFields.wecom_remark = patch.remark;
        nextFields.remark = patch.remark;
      }
      if (patch.business_side !== undefined) {
        var bsStr = Array.isArray(patch.business_side) ? patch.business_side.join('、') : String(patch.business_side || '');
        nextFields.business_side = bsStr;
      }
      if (patch.parent_id !== undefined) {
        nextFields.parent_id = String(patch.parent_id || '').trim();
      }
      return _objectSpread(_objectSpread({}, it), {}, {
        tags: patch.system !== undefined ? patch.system : it.tags,
        status: patch.status !== undefined ? patch.status : it.status,
        special: patch.milestone !== undefined ? patch.milestone : it.special,
        associated_party: patch.business_side !== undefined ? (Array.isArray(patch.business_side) ? patch.business_side.join('、') : String(patch.business_side || '')) : it.associated_party,
        demand_fields: nextFields,
        updated_at: today
      });
    });
    var createdItems = toCreate.map(function (d, idx) {
      var modStr = Array.isArray(d.modules) ? d.modules.join(' / ') : '';
      var bsStr = Array.isArray(d.business_side) ? d.business_side.join('、') : String(d.business_side || '');
      var sys = d.system || '业务中台';
      var st = d.status || '规划中';
      var detail = String(d.detail || '').trim();
      var firstLineSummary = (detail.split(/\r?\n/)[0] || '').trim() || 'AI 指令创建需求';
      return {
        id: String(Date.now() + idx + Math.floor(Math.random() * 1000)),
        title: d.title,
        pinyin: typeof charToPinyinInitials === 'function' ? charToPinyinInitials(d.title) : '',
        current_log: firstLineSummary,
        logs: [],
        associated_party: bsStr,
        special: d.milestone || '',
        tags: sys,
        status: st,
        ...creation,
        updated_at: today,
        attachments: [],
        demand_fields: {
          record_type: '需求',
          demand_type: '需求',
          system: sys,
          status: st,
          priority: d.priority || 'P1',
          iteration_version: d.version || '',
          system_module: modStr,
          module: modStr,
          business_side: bsStr,
          wecom_quarter: d.quarter || '',
          acceptance_date: d.acceptance_date || '',
          planned_launch_date: d.planned_launch_date || '',
          expected_launch_date: d.planned_launch_date || '',
          wecom_remark: d.remark || '',
          remark: d.remark || '',
          detail_spec: detail,
          detail: detail,
          parent_id: String(d.parent_id || '').trim(),
          _pending_parent_title: String(d.parent_title || '').trim()
        }
      };
    });
    var deletedCount = Object.keys(deleteIds).length;
    if (updatedCount || createdItems.length || deletedCount) {
      var titleToIdMap = {};
      createdItems.concat(nextItems).forEach(function (it) {
        if (it && it.title && it.id && !deleteIds[String(it.id)]) {
          var k = normTitleKey(it.title);
          if (k && !titleToIdMap[k]) titleToIdMap[k] = String(it.id);
        }
      });
      createdItems.forEach(function (it) {
        var pending = it.demand_fields && it.demand_fields._pending_parent_title;
        if (pending && !it.demand_fields.parent_id) {
          var resolvedPid = titleToIdMap[normTitleKey(pending)] || '';
          if (resolvedPid && resolvedPid !== String(it.id)) it.demand_fields.parent_id = resolvedPid;
        }
        if (it.demand_fields) delete it.demand_fields._pending_parent_title;
      });
      nextItems = nextItems.map(function (it) {
        var patch = it && updateMap[String(it.id)];
        if (patch && patch.parent_title && !(it.demand_fields && it.demand_fields.parent_id)) {
          var resolvedPid = titleToIdMap[normTitleKey(patch.parent_title)] || '';
          if (resolvedPid && resolvedPid !== String(it.id)) {
            return _objectSpread(_objectSpread({}, it), {}, {
              demand_fields: _objectSpread(_objectSpread({}, it.demand_fields || {}), {}, { parent_id: resolvedPid })
            });
          }
        }
        return it;
      });
      var finalItems = createdItems.concat(nextItems);
      if (deletedCount) {
        finalItems = finalItems
          .filter(function (it) { return it && !deleteIds[String(it.id)]; })
          .map(function (it) {
            var pid = it && it.demand_fields && String(it.demand_fields.parent_id || '').trim();
            if (pid && deleteIds[pid]) {
              return _objectSpread(_objectSpread({}, it), {}, {
                demand_fields: _objectSpread(_objectSpread({}, it.demand_fields || {}), {}, { parent_id: '' })
              });
            }
            return it;
          });
      }
      setItems(finalItems);
      if (activeItemPage && deleteIds[String(activeItemPage.id)]) {
        setActiveItemPage(null);
      } else if (activeItemPage && updateMap[String(activeItemPage.id)]) {
        var refreshed = finalItems.find(function (x) { return String(x.id) === String(activeItemPage.id); });
        if (refreshed) setActiveItemPage(refreshed);
      }
      saveAllImmediate(finalItems, adminSpecialShells, versionRecords);
    }
    var parts = [];
    if (updatedCount) parts.push('更新 ' + updatedCount + ' 条需求' + (mergedDupCount ? '（已自动合并同名防重）' : ''));
    if (createdItems.length) parts.push('新建 ' + createdItems.length + ' 条需求');
    if (deletedCount) parts.push('删除 ' + deletedCount + ' 条需求');

    if (!taskActions.length) {
      return Promise.resolve(parts.length ? ('已' + parts.join('、')) : '未执行任何变更');
    }

    var api = window.CoreStudioDesktopApi;
    var createdLocalTaskIdByTitle = {};
    var localTaskParentActions = taskActions.filter(function (a) {
      return a.type === 'create_local_task' && !a.parent_title && !a.parentId;
    });
    var localTaskChildActions = taskActions.filter(function (a) {
      return a.type === 'create_local_task' && (a.parent_title || a.parentId);
    });
    var localTaskUpdateActions = taskActions.filter(function (a) {
      return a.type === 'update_local_task';
    });
    var otherTaskActions = taskActions.filter(function (a) {
      return a.type !== 'create_local_task' && a.type !== 'update_local_task';
    });

    var runLocalCreate = function (act) {
      if (!api || !api.localTaskAdd) return Promise.resolve();
      var resolvedPid = act.parentId || '';
      if (!resolvedPid && act.parent_title) {
        resolvedPid = createdLocalTaskIdByTitle[String(act.parent_title).trim().toLowerCase()] || '';
      }
      // Only newly added standalone tasks are auto-pushed; sub-tasks ride on
      // their parent's pz checklist via the parent sync.
      var extra = resolvedPid ? { parentId: resolvedPid } : { pzSync: true };
      var label = act.text || act.title;
      return api.localTaskAdd(label, undefined, extra).then(function (res) {
        var newId = res && res.data && res.data.id;
        if (newId) {
          var key1 = String(label || '').trim().toLowerCase();
          var key2 = String(res.data.title || '').trim().toLowerCase();
          if (key1) createdLocalTaskIdByTitle[key1] = newId;
          if (key2) createdLocalTaskIdByTitle[key2] = newId;
        }
        return res;
      });
    };

    var runLocalUpdate = function (act) {
      if (!api || !api.localTaskEdit) return Promise.resolve();
      var payload = { id: act.taskId };
      if (act.newTitle !== undefined) payload.title = act.newTitle;
      if (act.description !== undefined) payload.description = act.description;
      if (act.deadline !== undefined) payload.deadline = act.deadline;
      if (act.parentId !== undefined) {
        payload.parentId = act.parentId;
      } else if (act.parent_title) {
        var pidFromBatch = createdLocalTaskIdByTitle[String(act.parent_title).trim().toLowerCase()];
        if (pidFromBatch) payload.parentId = pidFromBatch;
      }
      var editPromise = (act.newTitle !== undefined || act.description !== undefined || act.deadline !== undefined || act.parentId !== undefined || act.parent_title !== undefined)
        ? api.localTaskEdit(payload)
        : Promise.resolve();
      if (act.quadrant && api.localTaskMove) {
        return editPromise.then(function () { return api.localTaskMove(act.taskId, act.quadrant); });
      }
      return editPromise;
    };

    var runOtherTask = function (act) {
      if (api && api.pzExecuteAction) {
        var payload = Object.assign({}, act);
        if (act.type === 'step_task' && act.stepTitle) payload.title = act.stepTitle;
        return api.pzExecuteAction(payload);
      }
      var isLocal = String(act.taskId || '').indexOf('lt_') === 0;
      if (act.type === 'create_task' && api && api.localTaskAdd) {
        return api.localTaskAdd(act.text || act.title, undefined, { pzSync: true });
      }
      if (act.type === 'complete_task' && api) {
        var toggleFn = isLocal ? api.localTaskToggle : api.pzToggleTask;
        if (toggleFn) return toggleFn(act.taskId, act.done !== false);
      }
      if (act.type === 'move_task' && api) {
        var moveFn = isLocal ? api.localTaskMove : api.pzMoveTask;
        if (moveFn) return moveFn(act.taskId, act.quadrant);
      }
      return Promise.resolve();
    };

    return Promise.all(localTaskParentActions.map(runLocalCreate))
      .then(function (r1) {
        return Promise.all(localTaskChildActions.map(runLocalCreate)).then(function (r2) {
          return Promise.all(localTaskUpdateActions.map(runLocalUpdate)).then(function (r3) {
            return Promise.all(otherTaskActions.map(runOtherTask)).then(function (r4) {
              return [].concat(r1, r2, r3, r4);
            });
          });
        });
      })
      .then(function (taskResults) {
        var localOnlyCount = (Array.isArray(taskResults) ? taskResults : []).filter(function (r) {
          return r && r.fallback === 'local';
        }).length;
        parts.push('执行 ' + taskActions.length + ' 项任务操作');
        if (localOnlyCount) parts.push(localOnlyCount + ' 项因 planZeal 不可用已自动存为本地任务');
        if (taskActions.length) {
          // 任务页 / 每日页 / 目标页各自缓存任务数据；AI 写库成功后通知它们立即重新拉取，
          // 否则界面停留在执行前的旧数据，看起来像「已执行但没生效」。
          try { window.dispatchEvent(new Event('korin-desk:tasks-changed')); } catch (e) {}
        }
        return '已' + parts.join('、');
      });
  };
  var handleSyncWecomSheet = function handleSyncWecomSheet(parsed, options) {
    var opts = options || {};
    const creation = window.KorinDemandMeta.localStamp();
    var today = creation.created_at;
    var sourceDemands = opts.dedupe !== false ? (parsed.dedupedDemands || []) : (parsed.demands || []);
    var systemName = opts.targetSystem || '业务中台';

    var nextItems = _toConsumableArray(items || []);
    var nextVersions = _toConsumableArray(versionRecords || []);
    var nextSpecials = _toConsumableArray(adminSpecialShells || []);

    var addedDemands = 0;
    var updatedDemands = 0;
    var versionLinkedIdsMap = {};
    var nowBase = Date.now();

    sourceDemands.forEach(function (d, idx) {
      var formattedVersion = d.versionNo ? formatVersionRecordName(d.versionNo, systemName) : '';
      var normKey = String(d.title || '').trim().toLowerCase();
      var existIdx = nextItems.findIndex(function (it) {
        return it && String(it.title || '').trim().toLowerCase() === normKey;
      });
      var noteParts = [];
      if (d.detail) noteParts.push(d.detail);
      if (d.remark) noteParts.push('【卡点/备注】' + d.remark);
      if (d.acceptanceDate) noteParts.push('验收日：' + d.acceptanceDate);
      if (d.releaseDate) noteParts.push('上线日：' + d.releaseDate);
      var logText = noteParts.join('\n') || '来自企业微信智能表格同步';

      var nextDemandFields = _objectSpread(_objectSpread({}, createEmptyDemandFields()), {}, {
        system: systemName,
        record_type: '需求',
        demand_type: d.roadmapTrack || '功能需求',
        status: d.status || '规划中',
        priority: d.priority || 'P1',
        system_module: d.moduleText || '',
        module: d.moduleText || '',
        iteration_version: formattedVersion,
        version_no: formattedVersion,
        planned_launch_date: d.releaseDate || d.milestoneDate || '',
        expected_launch_date: d.releaseDate || d.acceptanceDate || d.milestoneDate || '',
        acceptance_date: d.acceptanceDate || '',
        wecom_raw_status: d.rawStatus || '',
        wecom_progress: d.progress || 0,
        wecom_quarter: d.quarter || '',
        wecom_remark: d.remark || ''
      });

      var itemId;
      if (existIdx >= 0) {
        var existing = nextItems[existIdx];
        itemId = existing.id;
        nextItems[existIdx] = _objectSpread(_objectSpread({}, existing), {}, {
          tags: systemName,
          status: d.status || existing.status || '规划中',
          special: d.milestone || existing.special || '',
          current_log: logText,
          demand_fields: _objectSpread(_objectSpread({}, existing.demand_fields || {}), nextDemandFields),
          updated_at: today
        });
        updatedDemands += 1;
      } else {
        itemId = 'wecom-' + (nowBase + idx);
        nextItems.unshift({
          id: itemId,
          title: d.title,
          pinyin: charToPinyinInitials(d.title),
          current_log: logText,
          logs: [{ log: logText, date: today, attachments: [] }],
          associated_party: d.productGroup || '',
          special: d.milestone || '',
          tags: systemName,
          demand_fields: nextDemandFields,
          ...creation,
          updated_at: today,
          attachments: [],
          status: d.status || '规划中'
        });
        addedDemands += 1;
      }

      if (d.versionNo) {
        if (!versionLinkedIdsMap[d.versionNo]) versionLinkedIdsMap[d.versionNo] = [];
        versionLinkedIdsMap[d.versionNo].push(String(itemId));
      }
    });

    var addedVersions = 0;
    var updatedVersions = 0;
    (parsed.versionGroups || []).forEach(function (vg, idx) {
      var formattedVName = formatVersionRecordName(vg.versionNo, systemName);
      var linkedIds = versionLinkedIdsMap[vg.versionNo] || [];
      var existVIdx = nextVersions.findIndex(function (v) {
        var existingNo = String(v && (v.version_no || v.fields && v.fields.version_no) || '');
        return existingNo === formattedVName || existingNo.indexOf(vg.versionNo) >= 0;
      });
      var contentSummary = (vg.demands || []).map(function (d, i) { return (i + 1) + '、' + d.title; }).join('\n');
      if (existVIdx >= 0) {
        var prevV = nextVersions[existVIdx];
        var mergedIds = Array.from(new Set((prevV.linked_demand_ids || []).map(String).concat(linkedIds)));
        nextVersions[existVIdx] = _objectSpread(_objectSpread({}, prevV), {}, {
          system: systemName,
          version_no: formattedVName,
          status: vg.derivedStatus || prevV.status || '规划中',
          iteration_content: contentSummary || prevV.iteration_content || '',
          linked_demand_ids: mergedIds,
          fields: _objectSpread(_objectSpread({}, prevV.fields || {}), {}, {
            version_no: formattedVName,
            status: vg.derivedStatus || '规划中',
            iteration_content: contentSummary,
            uat_test_time: vg.acceptanceDate || vg.uatDate || (prevV.fields && prevV.fields.uat_test_time) || '',
            planned_launch_time: vg.releaseDate || (prevV.fields && prevV.fields.planned_launch_time) || '',
            actual_launch_time: vg.derivedStatus === '已上线' ? (vg.releaseDate || '') : (prevV.fields && prevV.fields.actual_launch_time) || ''
          }),
          updated_at: today
        });
        updatedVersions += 1;
      } else {
        nextVersions.unshift({
          id: 'wecom-ver-' + (nowBase + idx),
          system: systemName,
          version_no: formattedVName,
          iteration_content: contentSummary,
          linked_demand_ids: linkedIds,
          fields: {
            version_no: formattedVName,
            status: vg.derivedStatus || '规划中',
            iteration_content: contentSummary,
            uat_test_time: vg.acceptanceDate || vg.uatDate || '',
            planned_launch_time: vg.releaseDate || '',
            actual_launch_time: vg.derivedStatus === '已上线' ? (vg.releaseDate || '') : ''
          },
          attachments: [],
          created_at: today,
          updated_at: today,
          status: vg.derivedStatus || '规划中'
        });
        addedVersions += 1;
      }
    });

    if (opts.syncMilestones !== false && Array.isArray(parsed.milestones)) {
      parsed.milestones.forEach(function (ms) {
        if (!ms || !ms.name) return;
        var exists = nextSpecials.some(function (sp) { return sp && sp.name === ms.name; });
        if (!exists) {
          nextSpecials.push({
            name: ms.name,
            description: [ms.quarter, ms.targetDate ? ('目标时间：' + ms.targetDate) : '', ms.acceptanceCriteria].filter(Boolean).join(' · '),
            associated_party: ms.productGroup || systemName,
            status: '处理中',
            start_date: today,
            end_date: ms.targetDate || '',
            attachments: [],
            created_at: today,
            updated_at: today
          });
        }
      });
    }

    setItems(nextItems);
    setVersionRecords(nextVersions);
    setAdminSpecialShells(nextSpecials);
    saveAllImmediate(nextItems, nextSpecials, nextVersions);

    return {
      ok: true,
      message: '同步完成：新增需求 ' + addedDemands + ' 条、更新 ' + updatedDemands + ' 条；新增版本 ' + addedVersions + ' 个、更新 ' + updatedVersions + ' 个。'
    };
  };
  var _useStateDemandBusinessSideQuery = useState(''),
    _useStateDemandBusinessSideQuery2 = _slicedToArray(_useStateDemandBusinessSideQuery, 2),
    demandBusinessSideQuery = _useStateDemandBusinessSideQuery2[0],
    setDemandBusinessSideQuery = _useStateDemandBusinessSideQuery2[1];
  var _useStateDemandBusinessSideFocus = useState(false),
    _useStateDemandBusinessSideFocus2 = _slicedToArray(_useStateDemandBusinessSideFocus, 2),
    demandBusinessSideFocus = _useStateDemandBusinessSideFocus2[0],
    setDemandBusinessSideFocus = _useStateDemandBusinessSideFocus2[1];
  var _useStateDemandWizardSystem = useState(''),
    _useStateDemandWizardSystem2 = _slicedToArray(_useStateDemandWizardSystem, 2),
    demandWizardSystem = _useStateDemandWizardSystem2[0],
    setDemandWizardSystem = _useStateDemandWizardSystem2[1];
  var _useStateDemandWizardType = useState(''),
    _useStateDemandWizardType2 = _slicedToArray(_useStateDemandWizardType, 2),
    demandWizardType = _useStateDemandWizardType2[0],
    setDemandWizardType = _useStateDemandWizardType2[1];
  var _useStateDemandWizardPriority = useState(''),
    _useStateDemandWizardPriority2 = _slicedToArray(_useStateDemandWizardPriority, 2),
    demandWizardPriority = _useStateDemandWizardPriority2[0],
    setDemandWizardPriority = _useStateDemandWizardPriority2[1];
  var _useStateDemandWizardLoading = useState(false),
    _useStateDemandWizardLoading2 = _slicedToArray(_useStateDemandWizardLoading, 2),
    demandWizardLoading = _useStateDemandWizardLoading2[0],
    setDemandWizardLoading = _useStateDemandWizardLoading2[1];
  var _useStateDemandWizardFormReady = useState(false),
    _useStateDemandWizardFormReady2 = _slicedToArray(_useStateDemandWizardFormReady, 2),
    demandWizardFormReady = _useStateDemandWizardFormReady2[0],
    setDemandWizardFormReady = _useStateDemandWizardFormReady2[1];
  var createEmptyVersionFields = function createEmptyVersionFields() {
    return {
      version_no: '',
      status: '\u89C4\u5212\u4E2D',
      iteration_content: '',
      planned_launch_time: '',
      review_time: '',
      dev_start_time: '',
      dev_test_time: '',
      sit_test_time: '',
      uat_test_time: '',
      actual_launch_time: ''
    };
  };
  var _useStateVersionSpecialWizardType = useState(''),
    _useStateVersionSpecialWizardType2 = _slicedToArray(_useStateVersionSpecialWizardType, 2),
    versionSpecialWizardType = _useStateVersionSpecialWizardType2[0],
    setVersionSpecialWizardType = _useStateVersionSpecialWizardType2[1];
  var _useStateVersionSpecialWizardSystem = useState(''),
    _useStateVersionSpecialWizardSystem2 = _slicedToArray(_useStateVersionSpecialWizardSystem, 2),
    versionSpecialWizardSystem = _useStateVersionSpecialWizardSystem2[0],
    setVersionSpecialWizardSystem = _useStateVersionSpecialWizardSystem2[1];
  var _useStateVersionSpecialWizardSpecialType = useState(''),
    _useStateVersionSpecialWizardSpecialType2 = _slicedToArray(_useStateVersionSpecialWizardSpecialType, 2),
    versionSpecialWizardSpecialType = _useStateVersionSpecialWizardSpecialType2[0],
    setVersionSpecialWizardSpecialType = _useStateVersionSpecialWizardSpecialType2[1];
  var _useStateVersionSpecialWizardLoading = useState(false),
    _useStateVersionSpecialWizardLoading2 = _slicedToArray(_useStateVersionSpecialWizardLoading, 2),
    versionSpecialWizardLoading = _useStateVersionSpecialWizardLoading2[0],
    setVersionSpecialWizardLoading = _useStateVersionSpecialWizardLoading2[1];
  var _useStateVersionSpecialWizardFormReady = useState(false),
    _useStateVersionSpecialWizardFormReady2 = _slicedToArray(_useStateVersionSpecialWizardFormReady, 2),
    versionSpecialWizardFormReady = _useStateVersionSpecialWizardFormReady2[0],
    setVersionSpecialWizardFormReady = _useStateVersionSpecialWizardFormReady2[1];
  var _useStateVersionFields = useState(createEmptyVersionFields()),
    _useStateVersionFields2 = _slicedToArray(_useStateVersionFields, 2),
    versionFields = _useStateVersionFields2[0],
    setVersionFields = _useStateVersionFields2[1];
  var _useStateVersionAttachments = useState([]),
    _useStateVersionAttachments2 = _slicedToArray(_useStateVersionAttachments, 2),
    versionAttachments = _useStateVersionAttachments2[0],
    setVersionAttachments = _useStateVersionAttachments2[1];
  var _useStateEditingVersionId = useState(null),
    _useStateEditingVersionId2 = _slicedToArray(_useStateEditingVersionId, 2),
    editingVersionId = _useStateEditingVersionId2[0],
    setEditingVersionId = _useStateEditingVersionId2[1];
  var _useStateVersionRecords = useState([]),
    _useStateVersionRecords2 = _slicedToArray(_useStateVersionRecords, 2),
    versionRecords = _useStateVersionRecords2[0],
    setVersionRecords = _useStateVersionRecords2[1];
  var _useStateActiveVersionPage = useState(null),
    _useStateActiveVersionPage2 = _slicedToArray(_useStateActiveVersionPage, 2),
    activeVersionPage = _useStateActiveVersionPage2[0],
    setActiveVersionPage = _useStateActiveVersionPage2[1];
  var _useStateActiveVersionManageSystem = useState(null),
    _useStateActiveVersionManageSystem2 = _slicedToArray(_useStateActiveVersionManageSystem, 2),
    activeVersionManageSystem = _useStateActiveVersionManageSystem2[0],
    setActiveVersionManageSystem = _useStateActiveVersionManageSystem2[1];
  var _useStateVersionTimelineSearchQuery = useState(''),
    _useStateVersionTimelineSearchQuery2 = _slicedToArray(_useStateVersionTimelineSearchQuery, 2),
    versionTimelineSearchQuery = _useStateVersionTimelineSearchQuery2[0],
    setVersionTimelineSearchQuery = _useStateVersionTimelineSearchQuery2[1];
  var _useStateVersionTimelineSearchOpen = useState(false),
    _useStateVersionTimelineSearchOpen2 = _slicedToArray(_useStateVersionTimelineSearchOpen, 2),
    versionTimelineSearchOpen = _useStateVersionTimelineSearchOpen2[0],
    setVersionTimelineSearchOpen = _useStateVersionTimelineSearchOpen2[1];
  var _useStateVersionTableFilterOpen = useState(false),
    _useStateVersionTableFilterOpen2 = _slicedToArray(_useStateVersionTableFilterOpen, 2),
    versionTableFilterOpen = _useStateVersionTableFilterOpen2[0],
    setVersionTableFilterOpen = _useStateVersionTableFilterOpen2[1];
  var _useStateVersionPlatformFilter = useState(''),
    _useStateVersionPlatformFilter2 = _slicedToArray(_useStateVersionPlatformFilter, 2),
    versionPlatformFilter = _useStateVersionPlatformFilter2[0],
    setVersionPlatformFilter = _useStateVersionPlatformFilter2[1];
  var _useStateVersionStatusFilter = useState(''),
    _useStateVersionStatusFilter2 = _slicedToArray(_useStateVersionStatusFilter, 2),
    versionStatusFilter = _useStateVersionStatusFilter2[0],
    setVersionStatusFilter = _useStateVersionStatusFilter2[1];
  var _useStateVersionTablePage = useState(1),
    _useStateVersionTablePage2 = _slicedToArray(_useStateVersionTablePage, 2),
    versionTablePage = _useStateVersionTablePage2[0],
    setVersionTablePage = _useStateVersionTablePage2[1];
  var _useStateVersionTimelineYear = useState(function () { return new Date().getFullYear(); }),
    _useStateVersionTimelineYear2 = _slicedToArray(_useStateVersionTimelineYear, 2),
    versionTimelineYear = _useStateVersionTimelineYear2[0],
    setVersionTimelineYear = _useStateVersionTimelineYear2[1];
  var _useStateVersionTimelineMonth = useState(function () { return new Date().getMonth() + 1; }),
    _useStateVersionTimelineMonth2 = _slicedToArray(_useStateVersionTimelineMonth, 2),
    versionTimelineMonth = _useStateVersionTimelineMonth2[0],
    setVersionTimelineMonth = _useStateVersionTimelineMonth2[1];
  var _useStateVersionTimelineViewMode = useState('timeline'),
    _useStateVersionTimelineViewMode2 = _slicedToArray(_useStateVersionTimelineViewMode, 2),
    versionTimelineViewMode = _useStateVersionTimelineViewMode2[0],
    setVersionTimelineViewMode = _useStateVersionTimelineViewMode2[1];
  var _useStateFocusReleaseVersion = useState(null),
    _useStateFocusReleaseVersion2 = _slicedToArray(_useStateFocusReleaseVersion, 2),
    focusReleaseVersion = _useStateFocusReleaseVersion2[0],
    setFocusReleaseVersion = _useStateFocusReleaseVersion2[1];
  var _useStateFocusTask = useState(null),
    _useStateFocusTask2 = _slicedToArray(_useStateFocusTask, 2),
    focusTask = _useStateFocusTask2[0],
    setFocusTask = _useStateFocusTask2[1];
  var _useStateTaskDetailOpen = useState(false),
    _useStateTaskDetailOpen2 = _slicedToArray(_useStateTaskDetailOpen, 2),
    taskDetailOpen = _useStateTaskDetailOpen2[0],
    setTaskDetailOpen = _useStateTaskDetailOpen2[1];
  var _useStateVersionActionMenuId = useState(null),
    _useStateVersionActionMenuId2 = _slicedToArray(_useStateVersionActionMenuId, 2),
    versionActionMenuId = _useStateVersionActionMenuId2[0],
    setVersionActionMenuId = _useStateVersionActionMenuId2[1];
  var _useStateVersionDraggingId = useState(null),
    _useStateVersionDraggingId2 = _slicedToArray(_useStateVersionDraggingId, 2),
    versionDraggingId = _useStateVersionDraggingId2[0],
    setVersionDraggingId = _useStateVersionDraggingId2[1];
  var _useStateVersionDragTargetCol = useState(null),
    _useStateVersionDragTargetCol2 = _slicedToArray(_useStateVersionDragTargetCol, 2),
    versionDragTargetCol = _useStateVersionDragTargetCol2[0],
    setVersionDragTargetCol = _useStateVersionDragTargetCol2[1];
  var _useStateDemandDraggingId = useState(null),
    _useStateDemandDraggingId2 = _slicedToArray(_useStateDemandDraggingId, 2),
    demandDraggingId = _useStateDemandDraggingId2[0],
    setDemandDraggingId = _useStateDemandDraggingId2[1];
  var _useStateDemandDropTargetVersionId = useState(null),
    _useStateDemandDropTargetVersionId2 = _slicedToArray(_useStateDemandDropTargetVersionId, 2),
    demandDropTargetVersionId = _useStateDemandDropTargetVersionId2[0],
    setDemandDropTargetVersionId = _useStateDemandDropTargetVersionId2[1];
  var _useStateExpandedVersionDemands = useState({}),
    _useStateExpandedVersionDemands2 = _slicedToArray(_useStateExpandedVersionDemands, 2),
    expandedVersionDemands = _useStateExpandedVersionDemands2[0],
    setExpandedVersionDemands = _useStateExpandedVersionDemands2[1];
  var _useStateKanbanCreateDropdownOpen = useState(false),
    _useStateKanbanCreateDropdownOpen2 = _slicedToArray(_useStateKanbanCreateDropdownOpen, 2),
    kanbanCreateDropdownOpen = _useStateKanbanCreateDropdownOpen2[0],
    setKanbanCreateDropdownOpen = _useStateKanbanCreateDropdownOpen2[1];
  var _useStateKanbanViewDropdownOpen = useState(false),
    _useStateKanbanViewDropdownOpen2 = _slicedToArray(_useStateKanbanViewDropdownOpen, 2),
    kanbanViewDropdownOpen = _useStateKanbanViewDropdownOpen2[0],
    setKanbanViewDropdownOpen = _useStateKanbanViewDropdownOpen2[1];
  var _useStateActiveMaterialArchiveSystem = useState(null),
    _useStateActiveMaterialArchiveSystem2 = _slicedToArray(_useStateActiveMaterialArchiveSystem, 2),
    activeMaterialArchiveSystem = _useStateActiveMaterialArchiveSystem2[0],
    setActiveMaterialArchiveSystem = _useStateActiveMaterialArchiveSystem2[1];
  var _useStateMaterialWizardSystem = useState(''),
    _useStateMaterialWizardSystem2 = _slicedToArray(_useStateMaterialWizardSystem, 2),
    materialWizardSystem = _useStateMaterialWizardSystem2[0],
    setMaterialWizardSystem = _useStateMaterialWizardSystem2[1];
  var _useStateMaterialWizardType = useState(''),
    _useStateMaterialWizardType2 = _slicedToArray(_useStateMaterialWizardType, 2),
    materialWizardType = _useStateMaterialWizardType2[0],
    setMaterialWizardType = _useStateMaterialWizardType2[1];
  var _useStateMaterialFields = useState({}),
    _useStateMaterialFields2 = _slicedToArray(_useStateMaterialFields, 2),
    materialFields = _useStateMaterialFields2[0],
    setMaterialFields = _useStateMaterialFields2[1];
  var _useStateMaterialTagsInput = useState(''),
    _useStateMaterialTagsInput2 = _slicedToArray(_useStateMaterialTagsInput, 2),
    materialTagsInput = _useStateMaterialTagsInput2[0],
    setMaterialTagsInput = _useStateMaterialTagsInput2[1];
  var _useStateMaterialWizardFormReady = useState(false),
    _useStateMaterialWizardFormReady2 = _slicedToArray(_useStateMaterialWizardFormReady, 2),
    materialWizardFormReady = _useStateMaterialWizardFormReady2[0],
    setMaterialWizardFormReady = _useStateMaterialWizardFormReady2[1];
  var _useStateMaterialTypeFilter = useState('all'),
    _useStateMaterialTypeFilter2 = _slicedToArray(_useStateMaterialTypeFilter, 2),
    materialTypeFilter = _useStateMaterialTypeFilter2[0],
    setMaterialTypeFilter = _useStateMaterialTypeFilter2[1];
  var _useStateMaterialSystemFilter = useState(''),
    _useStateMaterialSystemFilter2 = _slicedToArray(_useStateMaterialSystemFilter, 2),
    materialSystemFilter = _useStateMaterialSystemFilter2[0],
    setMaterialSystemFilter = _useStateMaterialSystemFilter2[1];
  var _useStateMaterialTagFilter = useState(''),
    _useStateMaterialTagFilter2 = _slicedToArray(_useStateMaterialTagFilter, 2),
    materialTagFilter = _useStateMaterialTagFilter2[0],
    setMaterialTagFilter = _useStateMaterialTagFilter2[1];
  var _useStateMaterialDateStart = useState(''),
    _useStateMaterialDateStart2 = _slicedToArray(_useStateMaterialDateStart, 2),
    materialDateStart = _useStateMaterialDateStart2[0],
    setMaterialDateStart = _useStateMaterialDateStart2[1];
  var _useStateMaterialDateEnd = useState(''),
    _useStateMaterialDateEnd2 = _slicedToArray(_useStateMaterialDateEnd, 2),
    materialDateEnd = _useStateMaterialDateEnd2[0],
    setMaterialDateEnd = _useStateMaterialDateEnd2[1];
  var _useStateMaterialSearchQuery = useState(''),
    _useStateMaterialSearchQuery2 = _slicedToArray(_useStateMaterialSearchQuery, 2),
    materialSearchQuery = _useStateMaterialSearchQuery2[0],
    setMaterialSearchQuery = _useStateMaterialSearchQuery2[1];
  var _useStateMaterialSearchOpen = useState(false),
    _useStateMaterialSearchOpen2 = _slicedToArray(_useStateMaterialSearchOpen, 2),
    materialSearchOpen = _useStateMaterialSearchOpen2[0],
    setMaterialSearchOpen = _useStateMaterialSearchOpen2[1];
  var _useStateMaterialFilterOpen = useState(false),
    _useStateMaterialFilterOpen2 = _slicedToArray(_useStateMaterialFilterOpen, 2),
    materialFilterOpen = _useStateMaterialFilterOpen2[0],
    setMaterialFilterOpen = _useStateMaterialFilterOpen2[1];
  var _useStateExpandedVersionStatusGroups = useState({}),
    _useStateExpandedVersionStatusGroups2 = _slicedToArray(_useStateExpandedVersionStatusGroups, 2),
    expandedVersionStatusGroups = _useStateExpandedVersionStatusGroups2[0],
    setExpandedVersionStatusGroups = _useStateExpandedVersionStatusGroups2[1];
  var _useStateActiveSpecialManage = useState(false),
    _useStateActiveSpecialManage2 = _slicedToArray(_useStateActiveSpecialManage, 2),
    activeSpecialManage = _useStateActiveSpecialManage2[0],
    setActiveSpecialManage = _useStateActiveSpecialManage2[1];
  var _useStateExpandedSpecialStatusGroups = useState({}),
    _useStateExpandedSpecialStatusGroups2 = _slicedToArray(_useStateExpandedSpecialStatusGroups, 2),
    expandedSpecialStatusGroups = _useStateExpandedSpecialStatusGroups2[0],
    setExpandedSpecialStatusGroups = _useStateExpandedSpecialStatusGroups2[1];
  var _useStateVersionDemandPickerOpen = useState(false),
    _useStateVersionDemandPickerOpen2 = _slicedToArray(_useStateVersionDemandPickerOpen, 2),
    versionDemandPickerOpen = _useStateVersionDemandPickerOpen2[0],
    setVersionDemandPickerOpen = _useStateVersionDemandPickerOpen2[1];
  var _useStateVersionDemandPickerIds = useState([]),
    _useStateVersionDemandPickerIds2 = _slicedToArray(_useStateVersionDemandPickerIds, 2),
    selectedVersionDemandIds = _useStateVersionDemandPickerIds2[0],
    setSelectedVersionDemandIds = _useStateVersionDemandPickerIds2[1];
  var _useStateVersionDemandSearchQuery = useState(''),
    _useStateVersionDemandSearchQuery2 = _slicedToArray(_useStateVersionDemandSearchQuery, 2),
    versionDemandSearchQuery = _useStateVersionDemandSearchQuery2[0],
    setVersionDemandSearchQuery = _useStateVersionDemandSearchQuery2[1];
  var _useStateVersionDemandRemoveTarget = useState(null),
    _useStateVersionDemandRemoveTarget2 = _slicedToArray(_useStateVersionDemandRemoveTarget, 2),
    versionDemandRemoveTarget = _useStateVersionDemandRemoveTarget2[0],
    setVersionDemandRemoveTarget = _useStateVersionDemandRemoveTarget2[1];
  var _useStateVersionReleasePrepareOpen = useState(false),
    _useStateVersionReleasePrepareOpen2 = _slicedToArray(_useStateVersionReleasePrepareOpen, 2),
    versionReleasePrepareOpen = _useStateVersionReleasePrepareOpen2[0],
    setVersionReleasePrepareOpen = _useStateVersionReleasePrepareOpen2[1];
  var desktopApi = window.CoreStudioDesktopApi || null;
  if (!desktopApi && (location.hostname === '127.0.0.1' || location.hostname === 'localhost')) {
    if (!window.__coreStudioSaveState) {
      window.__coreStudioSaveState = { activePromise: null, pendingPayload: null };
    }
    var localRequest = function localRequest(path, options, retryCount) {
      retryCount = retryCount || 0;
      var fetchOptions = Object.assign({ keepalive: true }, options || {});
      return fetch(path, fetchOptions).then(function (response) {
        return response.json().catch(function () { return {}; }).then(function (data) {
          if (!response.ok) {
            var err = new Error(data.error || ('Request failed: ' + response.status));
            err.status = response.status;
            if (data.code) err.code = data.code;
            if (data.details !== undefined) err.details = data.details;
            throw err;
          }
          return data;
        });
      }).catch(function (error) {
        if (retryCount < 2 && (!error || error.name === 'TypeError' || String(error).indexOf('Failed to fetch') !== -1)) {
          return new Promise(function (resolve) {
            setTimeout(resolve, 150 * (retryCount + 1));
          }).then(function () {
            return localRequest(path, options, retryCount + 1);
          });
        }
        throw error;
      });
    };
    var localPost = function localPost(path, payload) {
      return localRequest(path, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload || {})
      });
    };
    var apiPrefix = window.__KORIN_API_PREFIX__ || (location.pathname.indexOf('/korin-desk') === 0 ? '/korin-desk/api' : '/api');
    var safeSaveAll = function safeSaveAll(payload) {
      var state = window.__coreStudioSaveState;
      if (state && state.frozen) {
        var frozenErr = new Error('快照已冲突，保存队列已暂停，请先复制未保存内容后再重新加载');
        frozenErr.status = 409;
        frozenErr.code = 'SNAPSHOT_CONFLICT';
        return Promise.reject(frozenErr);
      }
      return localPost(apiPrefix + '/save-all', payload).catch(function (err) {
        if (state && err && err.status === 409) {
          state.frozen = true;
          state.pendingPayload = null;
        }
        throw err;
      });
    };
    desktopApi = {
      loadAll: function loadAll() {
        return localRequest(apiPrefix + '/load-all').then(function (data) {
          if (window.__coreStudioSaveState) {
            window.__coreStudioSaveState.frozen = false;
            window.__coreStudioSaveState.pendingPayload = null;
          }
          return data;
        });
      },
      saveAll: function saveAll(payload) { return safeSaveAll(payload); },
      getStorageInfo: function getStorageInfo() { return localRequest(apiPrefix + '/storage-info'); },
      loadAiConfig: function loadAiConfig() { return localRequest(apiPrefix + '/ai/config'); },
      saveAiConfig: function saveAiConfig(payload) { return localPost(apiPrefix + '/ai/config', payload); },
      testAiConnection: function testAiConnection() { return localPost(apiPrefix + '/ai/test', {}); },
      createAiDraft: function createAiDraft(text) { return localPost(apiPrefix + '/ai/draft', { text: text }); },
      createWorkSummary: function createWorkSummary(payload) { return localPost(apiPrefix + '/ai/work-summary', payload || {}); },
      createDemandValueDraft: function createDemandValueDraft(payload) { return localPost(apiPrefix + '/ai/demand-value', payload || {}); },
      createReleaseDocuments: function createReleaseDocuments(payload) { return localPost(apiPrefix + '/release-documents', payload || {}); }
    };
  }
  var _useStateDesktopDataReady = useState(!desktopApi),
    _useStateDesktopDataReady2 = _slicedToArray(_useStateDesktopDataReady, 2),
    desktopDataReady = _useStateDesktopDataReady2[0],
    setDesktopDataReady = _useStateDesktopDataReady2[1];
  const [loadFailed, setLoadFailed] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const [saveConflict, setSaveConflict] = useState(null);
  const loadedSnapshot = React.useRef(null);
  const snapshotRevisionRef = React.useRef('');
  const saveQueueRef = React.useRef({ inFlight: false, frozen: false, pending: null });
  const pendingDeletes = React.useRef({ records: new Set(), specials: new Set(), versions: new Set() });
  useEffect(function () {
    if (!metaDictLoaded || !desktopDataReady) return;
    if (metaDict && metaDict.systemsConfigured === false) {
      var legacyLabelMap = { '智链平台': 'IChain', '业务中台': 'Biz', '技术中台': 'Tech' };
      var inferredMap = {};
      var inferred = [];
      (items || []).forEach(function (it) {
        if (!it || isQuickNoteItem(it)) return;
        var sys = String((it.demand_fields && it.demand_fields.system) || it.tags || '').trim();
        if (!sys || sys === '行政' || sys === 'Inbox' || sys === '收件箱' || sys === '文员' || inferredMap[sys]) return;
        inferredMap[sys] = true;
        inferred.push({ id: sys, label: legacyLabelMap[sys] || sys });
      });
      (versionRecords || []).forEach(function (v) {
        var sys = String((v && (v.system || (v.fields && v.fields.system))) || '').trim();
        if (!sys || inferredMap[sys]) return;
        inferredMap[sys] = true;
        inferred.push({ id: sys, label: legacyLabelMap[sys] || sys });
      });
      if (inferred.length > 0) {
        if (window.KorinSystems) window.KorinSystems.setSystems(inferred);
      } else {
        setOnboardingOpen(true);
      }
    }
  }, [desktopDataReady, metaDictLoaded, metaDict && metaDict.systemsConfigured, (items || []).length, (versionRecords || []).length]);
  var _useStateAiConfig = useState({ enabled: false, baseUrl: '', model: '', apiKey: '', hasApiKey: false, apiKeyMasked: '' }),
    _useStateAiConfig2 = _slicedToArray(_useStateAiConfig, 2),
    aiConfig = _useStateAiConfig2[0],
    setAiConfig = _useStateAiConfig2[1];
  var _useStateAiPrompt = useState(''),
    _useStateAiPrompt2 = _slicedToArray(_useStateAiPrompt, 2),
    aiPrompt = _useStateAiPrompt2[0],
    setAiPrompt = _useStateAiPrompt2[1];
  var _useStateAiDraft = useState(null),
    _useStateAiDraft2 = _slicedToArray(_useStateAiDraft, 2),
    aiDraft = _useStateAiDraft2[0],
    setAiDraft = _useStateAiDraft2[1];
  var _useStateAiBusy = useState(false),
    _useStateAiBusy2 = _slicedToArray(_useStateAiBusy, 2),
    aiBusy = _useStateAiBusy2[0],
    setAiBusy = _useStateAiBusy2[1];
  var _useStateAiMessage = useState(''),
    _useStateAiMessage2 = _slicedToArray(_useStateAiMessage, 2),
    aiMessage = _useStateAiMessage2[0],
    setAiMessage = _useStateAiMessage2[1];
  var _useStateAiChatOpen = useState(false),
    _useStateAiChatOpen2 = _slicedToArray(_useStateAiChatOpen, 2),
    aiChatOpen = _useStateAiChatOpen2[0],
    setAiChatOpen = _useStateAiChatOpen2[1];
  var _useStateAiChatInput = useState(''),
    _useStateAiChatInput2 = _slicedToArray(_useStateAiChatInput, 2),
    aiChatInput = _useStateAiChatInput2[0],
    setAiChatInput = _useStateAiChatInput2[1];
  var _useStateAiChatBusy = useState(false),
    _useStateAiChatBusy2 = _slicedToArray(_useStateAiChatBusy, 2),
    aiChatBusy = _useStateAiChatBusy2[0],
    setAiChatBusy = _useStateAiChatBusy2[1];
  var _useStateAiChatMessages = useState([{
    id: 'welcome',
    role: 'assistant',
    kind: 'text',
    text: '你好，我是 Easton AI。你可以让我录入需求/会议/版本，也可以查询事项、总结工作，或按时间段统计某个业务端/关联人的相关记录。'
  }]),
    _useStateAiChatMessages2 = _slicedToArray(_useStateAiChatMessages, 2),
    aiChatMessages = _useStateAiChatMessages2[0],
    setAiChatMessages = _useStateAiChatMessages2[1];
  var resetVersionFields = function resetVersionFields() {
    setVersionFields(createEmptyVersionFields());
  };
  var setVersionField = function setVersionField(key, value) {
    setVersionFields(function (prev) {
      return _objectSpread(_objectSpread({}, prev), {}, _defineProperty({}, key, value));
    });
  };
  var formatVersionRecordName = function formatVersionRecordName(rawVersionNo, systemName) {
    var raw = String(rawVersionNo || '').trim();
    var system = String(systemName || '').trim();
    if (!raw) return '';
    if (!system) return raw;
    var pure = raw.replace(system, '').replace(/版本/g, '').trim();
    pure = pure.replace(/^v/i, 'V');
    if (/^\d+(?:\.\d+){1,3}$/.test(pure)) pure = 'V' + pure;
    if (/^V\d+(?:\.\d+){1,3}$/.test(pure)) return ''.concat(system, ' ').concat(pure, ' 版本');
    if (raw.indexOf(system) >= 0 && /版本/.test(raw)) return raw;
    return ''.concat(system, ' ').concat(pure || raw, ' 版本');
  };
  var handleCreateVersionRecord = function handleCreateVersionRecord(e) {
    e.preventDefault();
    var rawVersionNo = (versionFields.version_no || "").trim();
    if (!rawVersionNo) return;
    var today = new Date().toISOString().split("T")[0];
    if (editingVersionId) {
      var existingVersion = (versionRecords || []).find(function (record) {
        return record.id === editingVersionId;
      });
      if (existingVersion) {
        var updatedVersion = _objectSpread(_objectSpread({}, existingVersion), {}, {
          system: versionSpecialWizardSystem || existingVersion.system,
          version_no: formatVersionRecordName(rawVersionNo, versionSpecialWizardSystem || existingVersion.system),
          iteration_content: versionFields.iteration_content || "",
          fields: _objectSpread(_objectSpread({}, versionFields), {}, { version_no: formatVersionRecordName(rawVersionNo, versionSpecialWizardSystem || existingVersion.system) }),
          attachments: versionAttachments,
          updated_at: today,
          status: versionFields.status || existingVersion.status || "\u89C4\u5212\u4E2D"
        });
        setVersionRecords(function (prev) {
          return (prev || []).map(function (record) {
            return record.id === editingVersionId ? updatedVersion : record;
          });
        });
        setEditingVersionId(null);
        resetVersionFields();
        setVersionAttachments([]);
        setVersionSpecialWizardType('');
        setVersionSpecialWizardSystem('');
        setVersionSpecialWizardFormReady(false);
        openSavedVersionDetail(updatedVersion);
        return;
      }
    }
    var newVersion = {
      id: Date.now().toString(),
      system: versionSpecialWizardSystem,
      version_no: formatVersionRecordName(rawVersionNo, versionSpecialWizardSystem),
      iteration_content: versionFields.iteration_content || "",
      fields: _objectSpread(_objectSpread({}, versionFields), {}, { version_no: formatVersionRecordName(rawVersionNo, versionSpecialWizardSystem) }),
      attachments: versionAttachments,
      created_at: today,
      updated_at: today,
      status: versionFields.status || "\u89C4\u5212\u4E2D"
    };
    setVersionRecords(function (prev) {
      return [newVersion].concat(_toConsumableArray(prev));
    });
    setEditingVersionId(null);
    resetVersionFields();
    openSavedVersionDetail(newVersion);
  };
  var resetDemandFields = function resetDemandFields() {
    setDemandFields(createEmptyDemandFields());
    setDemandBusinessSideQuery('');
    setDemandBusinessSideFocus(false);
  };
  var setDemandField = function setDemandField(key, value) {
    setDemandFields(function (prev) {
      return _objectSpread(_objectSpread({}, prev), {}, _defineProperty({}, key, value));
    });
  };
  var splitDemandBusinessSides = function splitDemandBusinessSides(value) {
    return String(value || '').split(/[,，、;；/]/).map(function (item) {
      return item.trim();
    }).filter(Boolean);
  };
  var setDemandBusinessSides = function setDemandBusinessSides(values) {
    var cleanValues = Array.from(new Set((values || []).map(function (item) {
      return String(item || '').trim();
    }).filter(Boolean)));
    setDemandField('business_side', cleanValues.join('、'));
    setDemandField('owner', '');
  };
  var addDemandBusinessSide = function addDemandBusinessSide(value) {
    var val = String(value || '').trim();
    if (!val) return;
    var currentValues = splitDemandBusinessSides(demandFields.business_side);
    if (!currentValues.includes(val)) currentValues.push(val);
    setDemandBusinessSides(currentValues);
    setDemandBusinessSideQuery('');
    setDemandBusinessSideFocus(true);
  };
  var removeDemandBusinessSide = function removeDemandBusinessSide(value) {
    setDemandBusinessSides(splitDemandBusinessSides(demandFields.business_side).filter(function (item) {
      return item !== value;
    }));
  };
  var _useStateAdminAffairStartDate = useState(new Date().toISOString().split('T')[0]),
    _useStateAdminAffairStartDate2 = _slicedToArray(_useStateAdminAffairStartDate, 2),
    adminAffairStartDateInput = _useStateAdminAffairStartDate2[0],
    setAdminAffairStartDateInput = _useStateAdminAffairStartDate2[1];
  var _useStateAdminAffairEndDate = useState(''),
    _useStateAdminAffairEndDate2 = _slicedToArray(_useStateAdminAffairEndDate, 2),
    adminAffairEndDateInput = _useStateAdminAffairEndDate2[0],
    setAdminAffairEndDateInput = _useStateAdminAffairEndDate2[1];
  var _useStateAdminAffairStartTime = useState(''),
    _useStateAdminAffairStartTime2 = _slicedToArray(_useStateAdminAffairStartTime, 2),
    adminAffairStartTimeInput = _useStateAdminAffairStartTime2[0],
    setAdminAffairStartTimeInput = _useStateAdminAffairStartTime2[1];
  var _useState31 = useState([]),
    _useState32 = _slicedToArray(_useState31, 2),
    inputAttachments = _useState32[0],
    setInputAttachments = _useState32[1];
  var _useState33 = useState(null),
    _useState34 = _slicedToArray(_useState33, 2),
    previewingFile = _useState34[0],
    setPreviewingFile = _useState34[1];
  var _useStateEditReturnItem = useState(null),
    _useStateEditReturnItem2 = _slicedToArray(_useStateEditReturnItem, 2),
    editReturnItem = _useStateEditReturnItem2[0],
    setEditReturnItem = _useStateEditReturnItem2[1];
  var _useStateEditReturnSpecial = useState(null),
    _useStateEditReturnSpecial2 = _slicedToArray(_useStateEditReturnSpecial, 2),
    editReturnSpecialName = _useStateEditReturnSpecial2[0],
    setEditReturnSpecialName = _useStateEditReturnSpecial2[1];
  var _useState35 = useState(false),
    _useState36 = _slicedToArray(_useState35, 2),
    showTitleSuggestions = _useState36[0],
    setShowTitleSuggestions = _useState36[1];
  var _useState37 = useState(false),
    _useState38 = _slicedToArray(_useState37, 2),
    showPartySuggestions = _useState38[0],
    setShowPartySuggestions = _useState38[1];
  var _useState39 = useState(false),
    _useState40 = _slicedToArray(_useState39, 2),
    showSpecialSuggestions = _useState40[0],
    setShowSpecialSuggestions = _useState40[1];
  var _useState41 = useState(null),
    _useState42 = _slicedToArray(_useState41, 2),
    selectedSpecialFilter = _useState42[0],
    setSelectedSpecialFilter = _useState42[1];
  var _useState43 = useState(null),
    _useState44 = _slicedToArray(_useState43, 2),
    activeSpecialPage = _useState44[0],
    setActiveSpecialPage = _useState44[1];
  var _useState45 = useState(null),
    _useState46 = _slicedToArray(_useState45, 2),
    activeItemPage = _useState46[0],
    setActiveItemPage = _useState46[1];
  var _useState47 = useState(false),
    _useState48 = _slicedToArray(_useState47, 2),
    isStatusDropdownOpen = _useState48[0],
    setIsStatusDropdownOpen = _useState48[1];
  var _useState49 = useState(false),
    _useState50 = _slicedToArray(_useState49, 2),
    isAdminFilterOpen = _useState50[0],
    setIsAdminFilterOpen = _useState50[1];
  useEffect(function () {
    if (!isAdminFilterOpen || currentTab !== 'demand') return undefined;
    var closeDemandFilterOnOutsideClick = function closeDemandFilterOnOutsideClick(event) {
      var target = event && event.target;
      if (target && target.closest && target.closest('[data-demand-filter-area="true"]')) return;
      setIsAdminFilterOpen(false);
    };
    document.addEventListener('pointerdown', closeDemandFilterOnOutsideClick, true);
    return function () { return document.removeEventListener('pointerdown', closeDemandFilterOnOutsideClick, true); };
  }, [isAdminFilterOpen, currentTab]);
  useEffect(function () {
    if (!kanbanCreateDropdownOpen && !kanbanViewDropdownOpen) return;
    var handleOutsideClick = function handleOutsideClick(e) {
      var target = e && e.target;
      if (target && target.closest && target.closest('[data-kanban-dropdown]')) return;
      setKanbanCreateDropdownOpen(false);
      setKanbanViewDropdownOpen(false);
    };
    document.addEventListener('pointerdown', handleOutsideClick, true);
    return function () {
      document.removeEventListener('pointerdown', handleOutsideClick, true);
    };
  }, [kanbanCreateDropdownOpen, kanbanViewDropdownOpen]);
  var _useStateDemandSearchOpen = useState(false),
    _useStateDemandSearchOpen2 = _slicedToArray(_useStateDemandSearchOpen, 2),
    isDemandSearchOpen = _useStateDemandSearchOpen2[0],
    setIsDemandSearchOpen = _useStateDemandSearchOpen2[1];
  var _useStateDemandTableEditor = useState(null),
    _useStateDemandTableEditor2 = _slicedToArray(_useStateDemandTableEditor, 2),
    demandTableEditor = _useStateDemandTableEditor2[0],
    setDemandTableEditor = _useStateDemandTableEditor2[1];
  var _useStateDemandTablePage = useState(1),
    _useStateDemandTablePage2 = _slicedToArray(_useStateDemandTablePage, 2),
    demandTablePage = _useStateDemandTablePage2[0],
    setDemandTablePage = _useStateDemandTablePage2[1];
  var _useStateDemandOverviewMode = useState('versions'),
    _useStateDemandOverviewMode2 = _slicedToArray(_useStateDemandOverviewMode, 2),
    demandOverviewMode = _useStateDemandOverviewMode2[0],
    setDemandOverviewMode = _useStateDemandOverviewMode2[1];
  var _useStateDemandPlanMonth = useState(function () {
    var d = new Date();
    return "".concat(d.getFullYear(), "-").concat(String(d.getMonth() + 1).padStart(2, "0"));
  }),
    _useStateDemandPlanMonth2 = _slicedToArray(_useStateDemandPlanMonth, 2),
    demandPlanMonth = _useStateDemandPlanMonth2[0],
    setDemandPlanMonth = _useStateDemandPlanMonth2[1];
  var _useStateDemandPlanDraft = useState(null),
    _useStateDemandPlanDraft2 = _slicedToArray(_useStateDemandPlanDraft, 2),
    demandPlanDraft = _useStateDemandPlanDraft2[0],
    setDemandPlanDraft = _useStateDemandPlanDraft2[1];
  var _useStateDemandPlanViewMode = useState('manage'),
    _useStateDemandPlanViewMode2 = _slicedToArray(_useStateDemandPlanViewMode, 2),
    demandPlanViewMode = _useStateDemandPlanViewMode2[0],
    setDemandPlanViewMode = _useStateDemandPlanViewMode2[1];
  var _useStateDemandPlanActionMenu = useState(null),
    _useStateDemandPlanActionMenu2 = _slicedToArray(_useStateDemandPlanActionMenu, 2),
    demandPlanActionMenuId = _useStateDemandPlanActionMenu2[0],
    setDemandPlanActionMenuId = _useStateDemandPlanActionMenu2[1];
  var _useStateDemandPlanDragging = useState(null),
    _useStateDemandPlanDragging2 = _slicedToArray(_useStateDemandPlanDragging, 2),
    demandPlanDraggingId = _useStateDemandPlanDragging2[0],
    setDemandPlanDraggingId = _useStateDemandPlanDragging2[1];
  var _useStateDemandPlanDragTarget = useState(null),
    _useStateDemandPlanDragTarget2 = _slicedToArray(_useStateDemandPlanDragTarget, 2),
    demandPlanDragTarget = _useStateDemandPlanDragTarget2[0],
    setDemandPlanDragTarget = _useStateDemandPlanDragTarget2[1];
  var _useStateDemandPlanLinkPicker = useState(null),
    _useStateDemandPlanLinkPicker2 = _slicedToArray(_useStateDemandPlanLinkPicker, 2),
    demandPlanLinkPicker = _useStateDemandPlanLinkPicker2[0],
    setDemandPlanLinkPicker = _useStateDemandPlanLinkPicker2[1];
  var _useStateDemandPlanLinkQuery = useState(''),
    _useStateDemandPlanLinkQuery2 = _slicedToArray(_useStateDemandPlanLinkQuery, 2),
    demandPlanLinkQuery = _useStateDemandPlanLinkQuery2[0],
    setDemandPlanLinkQuery = _useStateDemandPlanLinkQuery2[1];
  var _useStateDemandPlanVersionQuery = useState(''),
    _useStateDemandPlanVersionQuery2 = _slicedToArray(_useStateDemandPlanVersionQuery, 2),
    demandPlanVersionQuery = _useStateDemandPlanVersionQuery2[0],
    setDemandPlanVersionQuery = _useStateDemandPlanVersionQuery2[1];
  var _useStateDemandPlanVersionSearchOpen = useState(false),
    _useStateDemandPlanVersionSearchOpen2 = _slicedToArray(_useStateDemandPlanVersionSearchOpen, 2),
    demandPlanVersionSearchOpen = _useStateDemandPlanVersionSearchOpen2[0],
    setDemandPlanVersionSearchOpen = _useStateDemandPlanVersionSearchOpen2[1];
  var _useStateDemandSummaryExpanded = useState({}),
    _useStateDemandSummaryExpanded2 = _slicedToArray(_useStateDemandSummaryExpanded, 2),
    demandSummaryExpandedSystems = _useStateDemandSummaryExpanded2[0],
    setDemandSummaryExpandedSystems = _useStateDemandSummaryExpanded2[1];
  var _useStateDemandFilterRows = useState([{ id: 'demand-filter-1', key: 'system' }]),
    _useStateDemandFilterRows2 = _slicedToArray(_useStateDemandFilterRows, 2),
    demandFilterRows = _useStateDemandFilterRows2[0],
    setDemandFilterRows = _useStateDemandFilterRows2[1];
  var _useState51 = useState(null),
    _useState52 = _slicedToArray(_useState51, 2),
    expandedAdminFilter = _useState52[0],
    setExpandedAdminFilter = _useState52[1];
  var _useStateFilterVisibleCounts = useState({}),
    _useStateFilterVisibleCounts2 = _slicedToArray(_useStateFilterVisibleCounts, 2),
    filterVisibleCounts = _useStateFilterVisibleCounts2[0],
    setFilterVisibleCounts = _useStateFilterVisibleCounts2[1];
  var _useState53 = useState([]),
    _useState54 = _slicedToArray(_useState53, 2),
    selectedAdminSpecials = _useState54[0],
    setSelectedAdminSpecials = _useState54[1];
  var _useStateDemandThemeFilterQuery = useState(''),
    _useStateDemandThemeFilterQuery2 = _slicedToArray(_useStateDemandThemeFilterQuery, 2),
    demandThemeFilterQuery = _useStateDemandThemeFilterQuery2[0],
    setDemandThemeFilterQuery = _useStateDemandThemeFilterQuery2[1];
  var _useState55 = useState([]),
    _useState56 = _slicedToArray(_useState55, 2),
    selectedAdminParties = _useState56[0],
    setSelectedAdminParties = _useState56[1];
  var _useStateAdminTypes = useState([]),
    _useStateAdminTypes2 = _slicedToArray(_useStateAdminTypes, 2),
    selectedAdminTypes = _useStateAdminTypes2[0],
    setSelectedAdminTypes = _useStateAdminTypes2[1];
  var _useStateDemandVersions = useState([]),
    _useStateDemandVersions2 = _slicedToArray(_useStateDemandVersions, 2),
    selectedDemandVersions = _useStateDemandVersions2[0],
    setSelectedDemandVersions = _useStateDemandVersions2[1];
  var _useStateDemandProgresses = useState([]),
    _useStateDemandProgresses2 = _slicedToArray(_useStateDemandProgresses, 2),
    selectedDemandProgresses = _useStateDemandProgresses2[0],
    setSelectedDemandProgresses = _useStateDemandProgresses2[1];
  var _useStateDemandSystems = useState([]),
    _useStateDemandSystems2 = _slicedToArray(_useStateDemandSystems, 2),
    selectedDemandSystems = _useStateDemandSystems2[0],
    setSelectedDemandSystems = _useStateDemandSystems2[1];
  useEffect(function () {
    setDemandTablePage(1);
  }, [currentTab, demandOverviewMode, demandThemeFilterQuery, selectedAdminParties, selectedDemandVersions, selectedDemandProgresses, selectedDemandSystems]);
  var _useState57 = useState(false),
    _useState58 = _slicedToArray(_useState57, 2),
    isAdminSortOpen = _useState58[0],
    setIsAdminSortOpen = _useState58[1];
  var _useState59 = useState('latest'),
    _useState60 = _slicedToArray(_useState59, 2),
    adminSortMode = _useState60[0],
    setAdminSortMode = _useState60[1];
  var _useState61 = useState(null),
    _useState62 = _slicedToArray(_useState61, 2),
    adminCreateMode = _useState62[0],
    setAdminCreateMode = _useState62[1];
  var ADMIN_AFFAIR_DRAFT_KEY = 'easton_admin_affair_drafts_v1';
  var _useStateAdminAffairDrafts = useState(function () {
    try {
      var saved = localStorage.getItem(ADMIN_AFFAIR_DRAFT_KEY);
      var parsed = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (err) {
      return [];
    }
  }),
    _useStateAdminAffairDrafts2 = _slicedToArray(_useStateAdminAffairDrafts, 2),
    adminAffairDrafts = _useStateAdminAffairDrafts2[0],
    setAdminAffairDrafts = _useStateAdminAffairDrafts2[1];
  var _useStateActiveAdminAffairDraftId = useState(null),
    _useStateActiveAdminAffairDraftId2 = _slicedToArray(_useStateActiveAdminAffairDraftId, 2),
    activeAdminAffairDraftId = _useStateActiveAdminAffairDraftId2[0],
    setActiveAdminAffairDraftId = _useStateActiveAdminAffairDraftId2[1];
  var _useStateAdminDraftBoxOpen = useState(false),
    _useStateAdminDraftBoxOpen2 = _slicedToArray(_useStateAdminDraftBoxOpen, 2),
    isAdminDraftBoxOpen = _useStateAdminDraftBoxOpen2[0],
    setIsAdminDraftBoxOpen = _useStateAdminDraftBoxOpen2[1];
  var _useStateEditingAdminSpecial = useState(null),
    _useStateEditingAdminSpecial2 = _slicedToArray(_useStateEditingAdminSpecial, 2),
    editingAdminSpecialName = _useStateEditingAdminSpecial2[0],
    setEditingAdminSpecialName = _useStateEditingAdminSpecial2[1];
  var _useStateMeetingMinutesEditMode = useState(false),
    _useStateMeetingMinutesEditMode2 = _slicedToArray(_useStateMeetingMinutesEditMode, 2),
    meetingMinutesEditMode = _useStateMeetingMinutesEditMode2[0],
    setMeetingMinutesEditMode = _useStateMeetingMinutesEditMode2[1];
  var _useState63 = useState({
    special: false,
    affair: false
  }),
    _useState64 = _slicedToArray(_useState63, 2),
    expandedAdminCreateLists = _useState64[0],
    setExpandedAdminCreateLists = _useState64[1];
  var _useState65 = useState([]),
    _useState66 = _slicedToArray(_useState65, 2),
    adminSpecialShells = _useState66[0],
    setAdminSpecialShells = _useState66[1];
  var _useState67 = useState(''),
    _useState68 = _slicedToArray(_useState67, 2),
    specialNameInput = _useState68[0],
    setSpecialNameInput = _useState68[1];
  var _useState69 = useState(''),
    _useState70 = _slicedToArray(_useState69, 2),
    specialDescInput = _useState70[0],
    setSpecialDescInput = _useState70[1];
  var _useState71 = useState([]),
    _useState72 = _slicedToArray(_useState71, 2),
    specialPartyInput = _useState72[0],
    setSpecialPartyInput = _useState72[1];
  var _useState73 = useState(''),
    _useState74 = _slicedToArray(_useState73, 2),
    specialPartyQuery = _useState74[0],
    setSpecialPartyQuery = _useState74[1];
  var _useState75 = useState('处理中'),
    _useState76 = _slicedToArray(_useState75, 2),
    specialStatusInput = _useState76[0],
    setSpecialStatusInput = _useState76[1];
  var _useState77 = useState(new Date().toISOString().split('T')[0]),
    _useState78 = _slicedToArray(_useState77, 2),
    specialStartDateInput = _useState78[0],
    setSpecialStartDateInput = _useState78[1];
  var _useState79 = useState(''),
    _useState80 = _slicedToArray(_useState79, 2),
    specialEndDateInput = _useState80[0],
    setSpecialEndDateInput = _useState80[1];
  var _useStateMeetingStartTime = useState(''),
    _useStateMeetingStartTime2 = _slicedToArray(_useStateMeetingStartTime, 2),
    meetingStartTimeInput = _useStateMeetingStartTime2[0],
    setMeetingStartTimeInput = _useStateMeetingStartTime2[1];
  var _useStateMeetingEndTime = useState(''),
    _useStateMeetingEndTime2 = _slicedToArray(_useStateMeetingEndTime, 2),
    meetingEndTimeInput = _useStateMeetingEndTime2[0],
    setMeetingEndTimeInput = _useStateMeetingEndTime2[1];
  var _useState81 = useState([]),
    _useState82 = _slicedToArray(_useState81, 2),
    specialAttachmentsInput = _useState82[0],
    setSpecialAttachmentsInput = _useState82[1];
  var _useStateSpecialDetailFields = useState({}),
    _useStateSpecialDetailFields2 = _slicedToArray(_useStateSpecialDetailFields, 2),
    specialDetailFields = _useStateSpecialDetailFields2[0],
    setSpecialDetailFields = _useStateSpecialDetailFields2[1];
  var _useStateCertificateDemandQueries = useState({}),
    _useStateCertificateDemandQueries2 = _slicedToArray(_useStateCertificateDemandQueries, 2),
    certificateDemandQueries = _useStateCertificateDemandQueries2[0],
    setCertificateDemandQueries = _useStateCertificateDemandQueries2[1];
  var setSpecialDetailField = function setSpecialDetailField(key, value) {
    setSpecialDetailFields(function (prev) {
      return _objectSpread(_objectSpread({}, prev), {}, _defineProperty({}, key, value));
    });
  };
  var _useState83 = useState([]),
    _useState84 = _slicedToArray(_useState83, 2),
    selectedSpecialAffairIds = _useState84[0],
    setSelectedSpecialAffairIds = _useState84[1];
  var _useState85 = useState(false),
    _useState86 = _slicedToArray(_useState85, 2),
    showSpecialPartySuggestions = _useState86[0],
    setShowSpecialPartySuggestions = _useState86[1];
  var navigationHistoryRef = React.useRef([]);
  var lastPageSnapshotRef = React.useRef(null);
  var restoringPageRef = React.useRef(false);
  var linkedDemandReturnRef = React.useRef(null);
  var versionDetailReturnRef = React.useRef(null);
  var previousInputSourceTabRef = React.useRef(currentTab);
  var richTextComposingRef = React.useRef({});
  var richTextFocusedRef = React.useRef({});
  var richTextDraftRef = React.useRef({});
  React.useLayoutEffect(function () {
    var previousTab = previousInputSourceTabRef.current;
    previousInputSourceTabRef.current = currentTab;
    if (currentTab !== 'input' || previousTab === 'input' || inputOrigin || editReturnItem || editingAdminSpecialName || editingVersionId) return;
    var originByTab = {
      demand: { label: demandOverviewMode === 'versions' ? '\u7248\u672C\u7BA1\u7406' : '\u9700\u6C42\u6C60', returnTab: 'demand', demandOverviewMode: demandOverviewMode === 'versions' ? 'versions' : 'all' },
      wenyuan: { label: '\u65E5\u5E38\u4E8B\u52A1', returnTab: 'wenyuan' },
      meeting: { label: '\u4F1A\u8BAE\u7EAA\u8981', returnTab: 'meeting' },
      library: { label: '\u8D44\u6599\u5E93', returnTab: 'library' },
      admin: { label: '\u5176\u4ED6\u4E8B\u52A1', returnTab: 'admin' },
      business: { label: '\u4E1A\u52A1\u4E2D\u53F0', returnTab: 'business' },
      intelligent: { label: '\u667A\u94FE\u5E73\u53F0', returnTab: 'intelligent' },
      tech: { label: '\u6280\u672F\u4E2D\u53F0', returnTab: 'tech' }
    };
    if (originByTab[previousTab]) setInputOrigin(originByTab[previousTab]);
  }, [currentTab, inputOrigin, editReturnItem, editingAdminSpecialName, editingVersionId, demandOverviewMode]);
  var getAttachmentUrl = function getAttachmentUrl(file) {
    if (!file) return '';
    if (typeof file === 'string') return file;
    if (file.url || file.src || file.dataUrl || file.data_url || file.base64) return file.url || file.src || file.dataUrl || file.data_url || file.base64;
    if (typeof Blob !== 'undefined' && file instanceof Blob) {
      try {
        if (!file.__previewUrl) file.__previewUrl = URL.createObjectURL(file);
        return file.__previewUrl;
      } catch (err) {
        return '';
      }
    }
    return '';
  };
  var isImageAttachment = function isImageAttachment(file) {
    var url = getAttachmentUrl(file);
    var type = String(file && file.type || '').toLowerCase();
    var name = String(file && file.name || url || '').toLowerCase();
    return type.indexOf('image/') === 0 || /^data:image\//.test(url) || /\.(png|jpe?g|gif|webp|bmp|svg)(\?|#|$)/i.test(name) || /\.(png|jpe?g|gif|webp|bmp|svg)(\?|#|$)/i.test(url);
  };
  var openRichTextImagePreview = function openRichTextImagePreview(e) {
    var target = e && e.target;
    if (!target || String(target.tagName || '').toUpperCase() !== 'IMG' || !target.src) return;
    e.preventDefault();
    e.stopPropagation();
    setPreviewingFile({ name: target.alt || '\u56FE\u7247\u9884\u89C8', type: 'image/png', url: target.src, size: '' });
  };
  var makePageSnapshot = function makePageSnapshot() {
    return {
      currentTab: currentTab,
      selectedInputCategory: selectedInputCategory,
      adminCreateMode: adminCreateMode,
      activeSpecialPage: activeSpecialPage,
      activeItemPageId: activeItemPage && activeItemPage.id || null,
      activeVersionPageId: activeVersionPage && activeVersionPage.id || null,
      activeVersionManageSystem: activeVersionManageSystem,
      activeSpecialManage: activeSpecialManage
    };
  };
  var getPageSnapshotKey = function getPageSnapshotKey(snapshot) {
    return JSON.stringify(snapshot || {});
  };
  var restorePageSnapshot = function restorePageSnapshot(snapshot) {
    if (!snapshot) return;
    restoringPageRef.current = true;
    setCurrentTab(snapshot.currentTab || 'demand');
    setSelectedInputCategory(snapshot.selectedInputCategory ? normalizeDemandCategory(snapshot.selectedInputCategory) : null);
    setAdminCreateMode(snapshot.adminCreateMode || null);
    setActiveSpecialManage(!!snapshot.activeSpecialManage);
    setActiveVersionManageSystem(snapshot.activeVersionManageSystem || null);
    setActiveItemPage(null);
    setActiveSpecialPage(null);
    setActiveVersionPage(null);
    window.setTimeout(function () {
      if (snapshot.activeItemPageId) {
        var targetItem = (items || []).find(function (item) { return item && item.id === snapshot.activeItemPageId; });
        if (targetItem) setActiveItemPage(targetItem);
      }
      if (snapshot.activeSpecialPage) setActiveSpecialPage(snapshot.activeSpecialPage);
      if (snapshot.activeVersionPageId) {
        var targetVersion = (versionRecords || []).find(function (record) { return record && record.id === snapshot.activeVersionPageId; });
        if (targetVersion) setActiveVersionPage(targetVersion);
      }
    }, 0);
  };
  var goBackToPreviousPage = function goBackToPreviousPage(fallback) {
    var stack = navigationHistoryRef.current || [];
    var previous = stack.pop();
    navigationHistoryRef.current = stack;
    if (previous) {
      restorePageSnapshot(previous);
      return;
    }
    if (typeof fallback === 'function') fallback();
  };
  var returnFromDemandDetail = function returnFromDemandDetail() {
    var returnContext = linkedDemandReturnRef.current;
    if (returnContext && activeItemPage && activeItemPage.id === returnContext.demandId) {
      var latestVersion = (versionRecords || []).find(function (record) {
        return record && record.id === returnContext.versionId;
      }) || returnContext.version;
      linkedDemandReturnRef.current = null;
      navigationHistoryRef.current = (navigationHistoryRef.current || []).slice(0, returnContext.historyLength);
      restoringPageRef.current = true;
      var targetTab = returnContext.currentTab || getTabByCategory(latestVersion && latestVersion.system);
      var restoreVersionDetail = function restoreVersionDetail() {
        restoringPageRef.current = true;
        setActiveVersionManageSystem(latestVersion && latestVersion.system || returnContext.versionSystem || null);
        setActiveVersionPage(latestVersion || null);
      };
      setCurrentTab(targetTab);
      setSelectedInputCategory(null);
      setAdminCreateMode(null);
      setActiveItemPage(null);
      setActiveSpecialPage(null);
      if (targetTab === currentTab) {
        restoreVersionDetail();
      } else {
        setActiveVersionManageSystem(null);
        setActiveVersionPage(null);
        window.setTimeout(restoreVersionDetail, 0);
      }
      return;
    }
    linkedDemandReturnRef.current = null;
    goBackToPreviousPage(function () { return setActiveItemPage(null); });
  };
  var sanitizeBrokenLoadedText = function sanitizeBrokenLoadedText(value) {
    if (typeof value !== 'string') return value;
    return value.replace(/\uFFFD+/g, '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '');
  };
  var sanitizeBrokenLoadedData = function sanitizeBrokenLoadedData(value) {
    if (Array.isArray(value)) return value.map(sanitizeBrokenLoadedData);
    if (value && typeof value === 'object') {
      if (value.logs && !Array.isArray(value.logs) && typeof value.logs === 'object') {
        var normalizedLog = value.logs;
        value = _objectSpread(_objectSpread({}, value), {}, {
          logs: [{
            log: sanitizeBrokenLoadedText(normalizedLog.log || normalizedLog.content || value.current_log || ''),
            date: sanitizeBrokenLoadedText(normalizedLog.date || normalizedLog.update_time || value.updated_at || ''),
            attachments: Array.isArray(normalizedLog.attachments) ? normalizedLog.attachments : []
          }]
        });
      }
      return Object.keys(value).reduce(function (next, key) {
        next[key] = sanitizeBrokenLoadedData(value[key]);
        return next;
      }, {});
    }
    return sanitizeBrokenLoadedText(value);
  };
  useEffect(function () {
    var nextSnapshot = makePageSnapshot();
    var prevSnapshot = lastPageSnapshotRef.current;
    if (!prevSnapshot) {
      lastPageSnapshotRef.current = nextSnapshot;
      return;
    }
    if (getPageSnapshotKey(prevSnapshot) === getPageSnapshotKey(nextSnapshot)) return;
    if (restoringPageRef.current) {
      restoringPageRef.current = false;
      lastPageSnapshotRef.current = nextSnapshot;
      return;
    }
    navigationHistoryRef.current = navigationHistoryRef.current.concat([prevSnapshot]).slice(-40);
    lastPageSnapshotRef.current = nextSnapshot;
  }, [currentTab, selectedInputCategory, adminCreateMode, activeSpecialPage, activeItemPage && activeItemPage.id, activeVersionPage && activeVersionPage.id, activeVersionManageSystem, activeSpecialManage]);
  useEffect(function () {
    if (!desktopApi) return;
    var cancelled = false;
    Promise.resolve().then(function () { return desktopApi.loadAll(); }).then(function (data) {
      if (cancelled) return;
      function readTable(rows, key) {
        if (!Array.isArray(rows)) throw new Error('Incomplete local data');
        const clean = sanitizeBrokenLoadedData(rows);
        const seen = new Set();
        for (const row of clean) {
          const id = row?.[key];
          if ((typeof id !== 'string' && typeof id !== 'number') || !String(id).trim() || seen.has(String(id))) {
            throw new Error('Invalid local record key');
          }
          seen.add(String(id));
        }
        return clean;
      }
      // Validate the full response before exposing any editable data.
      const snapshot = {
        records: readTable(data.records, 'id'),
        specials: readTable(data.specials, 'name'),
        versions: readTable(data.versions, 'id')
      };
      loadedSnapshot.current = snapshot;
      snapshotRevisionRef.current = String(data.revision || '');
      saveQueueRef.current = { inFlight: false, frozen: false, pending: null };
      setSaveConflict(null);
      setSaveFailed(false);
      setItems(snapshot.records);
      setAdminSpecialShells(snapshot.specials);
      setVersionRecords(snapshot.versions);
      setDesktopDataReady(true);
    }).catch(function (err) {
      if (cancelled) return;
      console.error('CoreStudio local database load failed', err);
      setLoadFailed(true);
    });
    return function () {
      cancelled = true;
    };
  }, []);
  function flushSaveQueue() {
    var queue = saveQueueRef.current;
    if (!desktopDataReady || !desktopApi || !desktopApi.saveAll) return;
    if (queue.frozen || queue.inFlight || !queue.pending) return;
    var nextSnap = queue.pending;
    queue.pending = null;
    queue.inFlight = true;
    var deletedKeys = {};
    for (var [table, keys] of Object.entries(pendingDeletes.current)) {
      if (keys.size) deletedKeys[table] = Array.from(keys);
    }
    var baseRevision = snapshotRevisionRef.current;
    desktopApi.saveAll({
      records: nextSnap.records,
      specials: nextSnap.specials,
      versions: nextSnap.versions,
      deletedKeys: deletedKeys,
      baseRevision: baseRevision
    }).then(function (res) {
      if (!res || typeof res.revision !== 'string' || !res.revision.trim()) {
        throw new Error('保存响应缺少有效 revision，已保留待删键');
      }
      snapshotRevisionRef.current = res.revision.trim();
      for (var [tName, tKeys] of Object.entries(deletedKeys)) {
        tKeys.forEach(function (key) { pendingDeletes.current[tName].delete(key); });
      }
      setSaveFailed(false);
      setSaveConflict(null);
      queue.inFlight = false;
      if (!queue.frozen && queue.pending) {
        flushSaveQueue();
      }
    }).catch(function (err) {
      console.error('CoreStudio local database save failed', err);
      queue.inFlight = false;
      if (err && err.status === 409) {
        queue.frozen = true;
        queue.pending = null;
        setSaveConflict(err.message || tr(
          'Data was modified elsewhere. Saving is paused to avoid overwriting. Copy your unsaved changes before reloading.',
          '数据已在其他窗口或命令行修改，已暂停保存以防覆盖。请先复制未保存内容，再重新加载页面。'
        ));
        setSaveFailed(true);
        return;
      }
      setSaveFailed(true);
    });
  }
  function saveSnapshot(records, specials, versions) {
    if (!desktopDataReady || !desktopApi || !desktopApi.saveAll) return;
    var queue = saveQueueRef.current;
    if (queue.frozen) return;
    queue.pending = { records: records, specials: specials, versions: versions };
    flushSaveQueue();
  }
  useEffect(function () {
    if (!desktopApi || !desktopDataReady) return;
    // Opening the workbench is a read, including when the database is empty.
    const initial = loadedSnapshot.current;
    if (initial && initial.records === items && initial.specials === adminSpecialShells && initial.versions === versionRecords) return;
    loadedSnapshot.current = null;
    var saveTimer = setTimeout(function () {
      saveSnapshot(items, adminSpecialShells, versionRecords);
    }, 500);
    return function () {
      clearTimeout(saveTimer);
    };
  }, [items, adminSpecialShells, versionRecords, desktopDataReady]);
  var saveAllImmediate = function saveAllImmediate(nextItems, nextSpecials, nextVersions) {
    saveSnapshot(nextItems || items, nextSpecials || adminSpecialShells, nextVersions || versionRecords);
  };
  useEffect(function () {
    try {
      localStorage.setItem(ADMIN_AFFAIR_DRAFT_KEY, JSON.stringify(adminAffairDrafts || []));
    } catch (err) {
      console.error('Admin affair draft save failed', err);
    }
  }, [adminAffairDrafts]);
  useEffect(function () {
    if (!desktopApi || !desktopApi.loadAiConfig) return;
    desktopApi.loadAiConfig().then(function (config) {
      setAiConfig(_objectSpread(_objectSpread({}, config || {}), {}, { apiKey: '' }));
    }).catch(function (err) {
      console.error('CoreStudio AI config load failed', err);
    });
  }, []);
  useEffect(function () {
    setSelectedSpecialFilter(null);
    setActiveSpecialPage(null);
    setActiveItemPage(null);
    setActiveVersionPage(null);
    setActiveVersionManageSystem(null);
    setActiveMaterialArchiveSystem(null);
    setActiveSpecialManage(false);
  }, [currentTab]);
  useEffect(function () {
    setIsStatusDropdownOpen(false);
  }, [activeItemPage]);
  useEffect(function () {
    if (!isMeetingFilterOpen || typeof document === 'undefined') return;
    var handleMeetingFilterOutsideClick = function handleMeetingFilterOutsideClick(event) {
      var target = event && event.target;
      if (target && target.closest && target.closest('[data-meeting-filter-area="true"]')) return;
      setIsMeetingFilterOpen(false);
    };
    document.addEventListener('mousedown', handleMeetingFilterOutsideClick);
    return function () {
      document.removeEventListener('mousedown', handleMeetingFilterOutsideClick);
    };
  }, [isMeetingFilterOpen]);
  var DEMAND_CATEGORIES = ['业务中台', '智链平台', '技术中台'];
  var normalizeDemandCategory = function normalizeDemandCategory(category) {
    var value = String(category || '').trim();
    if (value === '智驱平台' || value.indexOf('智驱') >= 0) return '智链平台';
    return value;
  };
  var isDemandCategory = function isDemandCategory(category) {
    var norm = normalizeDemandCategory(category);
    if (window.KorinSystems) return window.KorinSystems.isDemandSystem(norm);
    return DEMAND_CATEGORIES.includes(norm);
  };
  var isQuickNoteItem = function isQuickNoteItem(item) {
    return !!(item && (item.special_type === '\u968F\u624B\u6742\u8BB0' || item.type === 'quickNote'));
  };
  var isMaterialRecord = function isMaterialRecord(item) {
    return !!(item && item.special_type === '\u8D44\u6599\u8BB0\u5F55');
  };
  var MATERIAL_TYPES = ['\u4E1A\u52A1\u77E5\u8BC6', '\u64CD\u4F5C\u624B\u518C', '\u64CD\u4F5C\u8DEF\u5F84', '\u5176\u4ED6\u8D44\u6599'];
  var getMaterialType = function getMaterialType(item) {
    var type = item && (item.material_type || item.material_fields && item.material_fields.material_type) || '';
    return MATERIAL_TYPES.includes(type) ? type : '\u5176\u4ED6\u8D44\u6599';
  };
  var getMaterialTags = function getMaterialTags(item) {
    var tags = item && (item.material_tags || item.material_fields && item.material_fields.tags) || [];
    if (typeof tags === 'string') tags = tags.split(/[,\uFF0C\u3001/]/);
    return Array.isArray(tags) ? Array.from(new Set(tags.map(function (tag) { return String(tag || '').trim(); }).filter(Boolean))) : [];
  };
  var isMeetingRecordType = function isMeetingRecordType(type) {
    return type === '\u4F1A\u8BAE\u7EAA\u8981' || type === '\u4F1A\u8BAE\u6C9F\u901A';
  };
  var MEETING_TYPE_OPTIONS = ['\u4EA7\u54C1\u5468\u4F1A', 'PDLC \u5468\u4F1A', '\u9700\u6C42\u6C9F\u901A', '\u4E8B\u52A1\u6C9F\u901A'];
  var getMeetingType = function getMeetingType(sp) {
    var fields = sp && sp.detail_fields || {};
    var type = fields.meeting_type || sp && sp.meeting_type || '';
    return MEETING_TYPE_OPTIONS.includes(type) ? type : '\u4E8B\u52A1\u6C9F\u901A';
  };
  var getLocalDateKey = function getLocalDateKey(date) {
    var d = date || new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  };
  var parseMeetingReportDate = function parseMeetingReportDate(value) {
    if (value instanceof Date && !isNaN(value.getTime())) return new Date(value.getTime());
    var text = String(value || '').slice(0, 10);
    var date = /^\d{4}-\d{2}-\d{2}$/.test(text) ? new Date(text + 'T12:00:00') : new Date();
    return isNaN(date.getTime()) ? new Date() : date;
  };
  var getMeetingIsoWeekNumber = function getMeetingIsoWeekNumber(value) {
    var date = parseMeetingReportDate(value);
    var target = new Date(date.getTime());
    var dayNumber = (target.getDay() + 6) % 7;
    target.setDate(target.getDate() - dayNumber + 3);
    var firstThursday = new Date(target.getFullYear(), 0, 4, 12, 0, 0);
    var firstDayNumber = (firstThursday.getDay() + 6) % 7;
    firstThursday.setDate(firstThursday.getDate() - firstDayNumber + 3);
    return 1 + Math.round((target - firstThursday) / (7 * 24 * 60 * 60 * 1000));
  };
  var getProductWeeklyMeetingTitle = function getProductWeeklyMeetingTitle(value) {
    var date = parseMeetingReportDate(value);
    var monthText = getLocalDateKey(date).slice(0, 7);
    return '\u7B2C' + String(getMeetingIsoWeekNumber(date)).padStart(2, '0') + '\u5468\uFF08' + monthText + '\uFF09\u4EA7\u54C1\u5468\u4F1A';
  };
  var escapeMeetingReportHtml = function escapeMeetingReportHtml(value) {
    return String(value || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  };
  var meetingReportTextToHtml = function meetingReportTextToHtml(value) {
    return String(value || '').split('\n').map(function (line) {
      var text = escapeMeetingReportHtml(line);
      if (!text) return '<p><br></p>';
      if (/^(\u4EA7\u54C1\u5468\u4F1A AI \u6C47\u62A5\u8349\u7A3F|[\u4E00\u4E8C\u4E09\u56DB\u4E94\u516D\u4E03\u516B\u4E5D\u5341]+\u3001)/.test(line)) return '<p><strong>' + text + '</strong></p>';
      return '<p>' + text + '</p>';
    }).join('');
  };
  var buildProductWeeklyMeetingDraft = function buildProductWeeklyMeetingDraft(value) {
    var end = parseMeetingReportDate(value);
    var start = new Date(end.getTime());
    start.setDate(start.getDate() - 6);
    var rangeStart = getLocalDateKey(start);
    var rangeEnd = getLocalDateKey(end);
    var isInRange = function isInRange(dateValue) {
      var dateText = String(dateValue || '').slice(0, 10);
      return /^\d{4}-\d{2}-\d{2}$/.test(dateText) && dateText >= rangeStart && dateText <= rangeEnd;
    };
    var getDemandBusinessSide = function getDemandBusinessSide(item) {
      var fields = item && item.demand_fields || {};
      return String(fields.business_side || fields.owner || '').trim();
    };
    var getVersionRelatedDemands = function getVersionRelatedDemands(version) {
      var fields = version && version.fields || {};
      var versionNo = version && (version.version_no || fields.version_no) || '';
      var rawLinkedIds = version && version.linked_demand_ids;
      var linkedIds = Array.isArray(rawLinkedIds) ? rawLinkedIds : rawLinkedIds === null || rawLinkedIds === undefined || rawLinkedIds === '' ? [] : [rawLinkedIds];
      linkedIds = linkedIds.map(function (id) { return String(id); });
      return (items || []).filter(function (item) {
        if (!item || !isDemandCategory(item.tags)) return false;
        if (linkedIds.includes(String(item.id))) return true;
        if (!versionNo) return false;
        var itemFields = item.demand_fields || {};
        var itemVersionText = [itemFields.iteration_version, itemFields.version, itemFields.version_no, itemFields.planned_version].filter(Boolean).join(' / ');
        return itemVersionText.indexOf(versionNo) >= 0;
      });
    };
    var toDemandRow = function toDemandRow(item, version, dateText, phase) {
      var fields = item && item.demand_fields || {};
      var versionFields = version && version.fields || {};
      return {
        id: String(item && item.id || item && item.title || Math.random()),
        title: item && item.title || '\u672A\u547D\u540D\u9700\u6C42',
        system: fields.system || item && item.tags || version && version.system || '\u672A\u6807\u7CFB\u7EDF',
        businessSide: getDemandBusinessSide(item),
        status: item && (item.status || fields.status) || '\u89C4\u5212\u4E2D',
        versionNo: version && (version.version_no || versionFields.version_no) || fields.iteration_version || fields.version_no || '',
        date: String(dateText || '').slice(0, 10),
        phase: phase
      };
    };
    var launchedMap = new Map();
    var startedMap = new Map();
    (versionRecords || []).forEach(function (version) {
      if (!version) return;
      var fields = version.fields || {};
      var versionStatus = version.status || fields.status || '';
      var launchDate = fields.actual_launch_time || (versionStatus === '\u5DF2\u4E0A\u7EBF' ? fields.planned_launch_time : '');
      var devStartDate = fields.dev_start_time || '';
      var relatedDemands = getVersionRelatedDemands(version).filter(function (item) { return !!getDemandBusinessSide(item); });
      if (isInRange(launchDate)) {
        relatedDemands.forEach(function (item) {
          var row = toDemandRow(item, version, launchDate, '\u5DF2\u4E0A\u7EBF');
          launchedMap.set(row.id, row);
        });
      }
      if (isInRange(devStartDate)) {
        relatedDemands.forEach(function (item) {
          var row = toDemandRow(item, version, devStartDate, '\u542F\u52A8\u7814\u53D1');
          if (!launchedMap.has(row.id)) startedMap.set(row.id, row);
        });
      }
    });
    (items || []).forEach(function (item) {
      if (!item || !isDemandCategory(item.tags) || !getDemandBusinessSide(item)) return;
      var fields = item.demand_fields || {};
      var status = item.status || fields.status || '\u89C4\u5212\u4E2D';
      if (status === '\u5DF2\u53D6\u6D88') return;
      var startDate = fields.received_date || item.created_at || fields.planning_start_month || '';
      if (!isInRange(startDate) && ['\u9700\u6C42\u8BBE\u8BA1\u4E2D', '\u5F85\u7814\u53D1\u5C31\u7EEA', '\u7814\u53D1\u4E2D', '\u6D4B\u8BD5\u4E2D'].includes(status) && isInRange(item.updated_at)) startDate = item.updated_at;
      if (!isInRange(startDate)) return;
      var row = toDemandRow(item, null, startDate, ['\u7814\u53D1\u4E2D', '\u6D4B\u8BD5\u4E2D'].includes(status) ? '\u5F00\u53D1\u4E2D' : '\u9700\u6C42\u542F\u52A8');
      if (!launchedMap.has(row.id) && !startedMap.has(row.id)) startedMap.set(row.id, row);
    });
    var sortRows = function sortRows(rows) {
      return rows.sort(function (a, b) { return String(b.date || '').localeCompare(String(a.date || '')) || String(a.businessSide || '').localeCompare(String(b.businessSide || '')); });
    };
    var launchedRows = sortRows(Array.from(launchedMap.values()));
    var startedRows = sortRows(Array.from(startedMap.values()).filter(function (row) { return !launchedMap.has(row.id); }));
    var formatRow = function formatRow(row, index) {
      var meta = ['\u4E1A\u52A1\u7AEF\uFF1A' + row.businessSide, row.date ? row.phase + '\uFF1A' + row.date : ''].filter(Boolean).join('\uFF1B');
      return String(index + 1) + '. ' + row.title + '\uFF08' + meta + '\uFF09';
    };
    var launchedText = launchedRows.length > 0 ? launchedRows.map(formatRow).join('\n') : '- \u8FC7\u53BB 7 \u5929\u6682\u65E0\u5305\u542B\u5176\u4ED6\u4E1A\u52A1\u7AEF\u9700\u6C42\u7684\u5DF2\u4E0A\u7EBF\u7248\u672C';
    var startedText = startedRows.length > 0 ? startedRows.map(formatRow).join('\n') : '- \u8FC7\u53BB 7 \u5929\u6682\u65E0\u65B0\u542F\u52A8\u6216\u8FDB\u5165\u5F00\u53D1\u7684\u5176\u4ED6\u4E1A\u52A1\u7AEF\u9700\u6C42';
    var reportText = '\u4EA7\u54C1\u5468\u4F1A AI \u6C47\u62A5\u8349\u7A3F\n\u7EDF\u8BA1\u8303\u56F4\uFF1A' + rangeStart + ' \u81F3 ' + rangeEnd + '\n\n\u4E00\u3001\u8FC7\u53BB\u4E00\u5468\u5DF2\u4E0A\u7EBF\u7684\u8DE8\u4E1A\u52A1\u7AEF\u9700\u6C42\uFF08' + launchedRows.length + ' \u9879\uFF09\n' + launchedText + '\n\n\u4E8C\u3001\u8FC7\u53BB\u4E00\u5468\u542F\u52A8\u6216\u8FDB\u5165\u5F00\u53D1\u7684\u8DE8\u4E1A\u52A1\u7AEF\u9700\u6C42\uFF08' + startedRows.length + ' \u9879\uFF09\n' + startedText;
    return {
      title: getProductWeeklyMeetingTitle(rangeEnd),
      reportText: reportText,
      reportHtml: meetingReportTextToHtml(reportText),
      rangeStart: rangeStart,
      rangeEnd: rangeEnd,
      launchedCount: launchedRows.length,
      startedCount: startedRows.length
    };
  };
  var normalizeMeetingClockTime = function normalizeMeetingClockTime(value, fallback) {
    var text = String(value || '').trim();
    var matched = text.match(/(\d{1,2}:\d{2})/);
    return matched ? matched[1].padStart(5, '0') : fallback || '00:00';
  };
  var getAutoMeetingDateTimeInfo = function getAutoMeetingDateTimeInfo(sp) {
    var fields = sp && sp.detail_fields || {};
    var dateText = String(sp && (sp.start_date || fields.meeting_time || sp.created_at) || '').slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateText)) dateText = getLocalDateKey(new Date());
    var startText = normalizeMeetingClockTime(fields.meeting_start_time || sp && sp.start_time || fields.meeting_time, '00:00');
    var endText = normalizeMeetingClockTime(fields.meeting_end_time || sp && sp.end_time, '');
    var startAt = new Date(dateText + 'T' + startText + ':00');
    if (isNaN(startAt.getTime())) startAt = new Date(dateText + 'T00:00:00');
    var endAt = endText ? new Date(dateText + 'T' + endText + ':00') : new Date(startAt.getTime() + 60 * 60 * 1000);
    if (isNaN(endAt.getTime()) || endAt < startAt) endAt = new Date(startAt.getTime() + 60 * 60 * 1000);
    return { dateText: dateText, startText: startText, endText: endText || normalizeMeetingClockTime('', '23:59'), startAt: startAt, endAt: endAt };
  };
  var getAutoMeetingStatus = function getAutoMeetingStatus(sp) {
    var info = getAutoMeetingDateTimeInfo(sp || {});
    var now = new Date();
    if (info.endAt < now) return '处理完毕';
    if (info.startAt <= now && info.endAt >= now) return '处理中';
    return '等待处理';
  }; var getWenyuanTypeByItem = function getWenyuanTypeByItem(item) {
    if (!item) return '';
    if (isMaterialRecord(item)) return '\u8D44\u6599\u8BB0\u5F55';
    if (isQuickNoteItem(item)) return '\u968F\u624B\u6742\u8BB0';
    if (isMeetingRecordType(item.special_type)) return '\u4F1A\u8BAE\u6C9F\u901A';
    return '';
  };
  var isWenyuanItem = function isWenyuanItem(item) {
    if (!item || isMaterialRecord(item) || isMeetingRecordType(item.special_type)) return false;
    if (isQuickNoteItem(item)) return true;
    var tags = String(item.tags || '');
    return tags.includes('\u884C\u653F') || tags.includes('\u6CD5\u52A1') || tags.includes('\u8D22\u52A1');
  };
  var isWenyuanSpecialShell = function isWenyuanSpecialShell(sp) {
    if (!sp || !sp.name) return false;
    var specialType = sp.special_type || '';
    return !isMeetingRecordType(specialType) && specialType !== '\u8D44\u6599\u8BB0\u5F55';
  };
  var getTabByCategory = function getTabByCategory(category) {
    var normalizedCategory = normalizeDemandCategory(category);
    if (normalizedCategory === '\u884C\u653F') return 'admin';
    if (DEMAND_CATEGORIES.includes(normalizedCategory)) return 'demand';
    return 'demand';
  };
  var returnToEditSource = function returnToEditSource() {
    var sourceId = editReturnItem && editReturnItem.id || matchedItemId;
    var latestItem = (items || []).find(function (item) { return item && item.id === sourceId; }) || editReturnItem;
    var targetTab = latestItem ? getTabByCategory(latestItem.tags) : 'demand';
    setInputTitle('');
    setInputLog('');
    setInputAttachments([]);
    setMatchedItemId(null);
    setAdminCreateMode(null);
    setSelectedInputCategory(null);
    setInputOrigin(null);
    setEditReturnItem(null);
    setCurrentTab(targetTab);
    setDemandOverviewMode('all');
    window.setTimeout(function () { return setActiveItemPage(latestItem || null); }, 0);
  };
  var openSavedItemDetail = function openSavedItemDetail(item) {
    if (!item) return;
    var targetTab = getTabByCategory(item.tags);
    setCurrentTab(targetTab);
    setSelectedInputCategory(null);
    setAdminCreateMode(null);
    setActiveSpecialPage(null);
    setActiveVersionPage(null);
    setActiveVersionManageSystem(null);
    window.setTimeout(function () { return setActiveItemPage(item); }, 0);
  };
  var openSavedSpecialDetail = function openSavedSpecialDetail(name) {
    if (!name) return;
    setCurrentTab('admin');
    setSelectedInputCategory(null);
    setAdminCreateMode(null);
    setActiveItemPage(null);
    setActiveVersionPage(null);
    setActiveVersionManageSystem(null);
    window.setTimeout(function () { return setActiveSpecialPage(name); }, 0);
  };
  var openSavedVersionDetail = function openSavedVersionDetail(version) {
    if (!version) return;
    var targetTab = getTabByCategory(version.system);
    setCurrentTab(targetTab);
    setSelectedInputCategory(null);
    setAdminCreateMode(null);
    setActiveItemPage(null);
    setActiveSpecialPage(null);
    window.setTimeout(function () {
      setActiveVersionManageSystem(version.system || null);
      setActiveVersionPage(version);
    }, 0);
  };
  var isDemandTab = currentTab === 'demand' || ['business', 'intelligent', 'tech'].includes(currentTab);
  var isWenyuanTab = currentTab === 'wenyuan';
  var isMeetingCollabTab = currentTab === 'meeting';
  var isAffairCatalogTab = currentTab === 'admin' || isWenyuanTab || isMeetingCollabTab;
  var getItemTypeName = function getItemTypeName(categoryOrTags) {
    return isDemandCategory(categoryOrTags) ? '需求' : '事务';
  };
  var currentPageItemTypeName = isDemandTab ? '需求' : '事务';
  var inputItemTypeName = getItemTypeName(selectedInputCategory);
  var getRecordTypeByItem = function getRecordTypeByItem(item) {
    return getItemTypeName(item === null || item === void 0 ? void 0 : item.tags);
  };
  var matchedItems = useMemo(function () {
    var query = searchQuery.toLowerCase().trim();
    if (!query) return [];
    var matchText = function matchText() {
      for (var _len = arguments.length, values = new Array(_len), _key = 0; _key < _len; _key++) {
        values[_key] = arguments[_key];
      }
      return values.some(function (value) {
        return String(value || '').toLowerCase().includes(query);
      });
    };
    var itemMatches = (items || []).filter(function (item) {
      return matchText(item.title, item.pinyin, item.current_log, item.associated_party, item.special, item.tags, JSON.stringify(item.demand_fields || {}));
    });
    var specialMatches = (adminSpecialShells || []).filter(function (sp) {
      return sp && matchText(sp.name, sp.description, sp.associated_party, sp.special_type, JSON.stringify(sp.detail_fields || {}));
    }).map(function (sp) {
      return {
        id: 'special-'.concat(sp.name),
        title: sp.name,
        current_log: sp.description || sp.special_type || '',
        tags: '行政',
        updated_at: sp.updated_at || sp.created_at || '',
        searchType: 'special',
        specialName: sp.name,
        special_type: sp.special_type
      };
    });
    var versionMatches = (versionRecords || []).filter(function (version) {
      var fields = version.fields || {};
      return version && matchText(version.version_no, version.iteration_content, version.system, version.status, fields.version_no, fields.iteration_content, fields.planned_launch_time, fields.review_time, fields.actual_launch_time, JSON.stringify(fields));
    }).map(function (version) {
      var fields = version.fields || {};
      return {
        id: 'version-'.concat(version.id || version.version_no || fields.version_no),
        title: version.version_no || fields.version_no || '\u672A\u547D\u540D\u7248\u672C',
        current_log: version.iteration_content || fields.iteration_content || version.status || '',
        tags: version.system || '',
        updated_at: version.updated_at || version.created_at || '',
        searchType: 'version',
        versionRecord: version
      };
    });
    return [].concat(_toConsumableArray(versionMatches), _toConsumableArray(specialMatches), _toConsumableArray(itemMatches));
  }, [items, adminSpecialShells, versionRecords, searchQuery]);
  var specialTimelineEvents = useMemo(function () {
    if (!activeSpecialPage) return [];
    var events = [];
    items.forEach(function (item) {
      if (!item.special) return;
      var specials = item.special.split(/[,\/]/).map(function (s) {
        return s.trim().toLowerCase();
      });
      if (specials.includes(activeSpecialPage.toLowerCase())) {
        var logs = item.logs || [{
          log: item.current_log,
          date: item.updated_at
        }];
        logs.forEach(function (log) {
          events.push({
            date: log.date || item.updated_at,
            log: log.log,
            attachments: log.attachments || [],
            itemTitle: item.title,
            itemId: item.id,
            itemTags: item.tags,
            itemStatus: item.status
          });
        });
      }
    });
    return events.sort(function (a, b) {
      return b.date.localeCompare(a.date);
    });
  }, [items, activeSpecialPage]);
  var specialItems = useMemo(function () {
    if (!activeSpecialPage) return [];
    return items.filter(function (item) {
      if (!item.special) return false;
      var specials = item.special.split(/[,\/]/).map(function (s) {
        return s.trim().toLowerCase();
      });
      return specials.includes(activeSpecialPage.toLowerCase());
    });
  }, [items, activeSpecialPage]);
  var isSpecialFinished = useMemo(function () {
    if (specialItems.length === 0) return false;
    return specialItems.every(function (item) {
      return ['处理完毕', '取消'].includes(item.status);
    });
  }, [specialItems]);
  var filteredItems = useMemo(function () {
    if (currentTab === 'archive') return items;
    if (currentTab === 'demand') {
      return items.filter(function (item) {
        return isDemandCategory(item.tags) && !isMaterialRecord(item);
      });
    }
    if (currentTab === 'business') {
      return items.filter(function (item) {
        return item.tags.includes('\u4E1A\u52A1') && !isMaterialRecord(item);
      });
    }
    if (currentTab === 'intelligent') {
      return items.filter(function (item) {
        return (item.tags.includes('\u667A\u94FE') || item.tags.includes('\u667A\u9A71') || item.tags.includes('\u667A\u80FD')) && !isMaterialRecord(item);
      });
    }
    if (currentTab === 'tech') {
      return items.filter(function (item) {
        return (item.tags.includes('\u6280\u672F') || item.tags.includes('\u67B6\u6784')) && !isMaterialRecord(item);
      });
    }
    if (currentTab === 'admin') {
      return items.filter(function (item) {
        return item.tags.includes('\u884C\u653F') || item.tags.includes('\u6CD5\u52A1') || item.tags.includes('\u8D22\u52A1');
      });
    }
    if (currentTab === 'wenyuan') {
      return items.filter(function (item) {
        return isWenyuanItem(item);
      });
    }
    if (currentTab === 'meeting') {
      return items.filter(function (item) {
        return getWenyuanTypeByItem(item) === '\u4F1A\u8BAE\u6C9F\u901A';
      });
    }
    return items;
  }, [items, currentTab]);
  var getDemandOverviewStatus = function getDemandOverviewStatus(item) {
    var fields = item && item.demand_fields || {};
    var text = String(item && item.status || fields.status || '规划中');
    if (text.indexOf('取消') >= 0 || text.indexOf('作废') >= 0) return 'canceled';
    if (text.indexOf('上线') >= 0 || text.indexOf('完成') >= 0 || text.indexOf('完毕') >= 0) return 'done';
    if (text.indexOf('规划') >= 0 || text.indexOf('未开始') >= 0 || text.indexOf('待开始') >= 0 || text.indexOf('等待') >= 0) return 'unhandled';
    return 'doing';
  };
  var demandIterationItems = (items || []).filter(function (item) {
    return item && isDemandCategory(item.tags) && !isMaterialRecord(item);
  });
  var demandIterationStats = {
    unhandled: demandIterationItems.filter(function (item) { return getDemandOverviewStatus(item) === 'unhandled'; }).length,
    doing: demandIterationItems.filter(function (item) { return getDemandOverviewStatus(item) === 'doing'; }).length,
    completed: demandIterationItems.filter(function (item) { return ['done', 'canceled'].includes(getDemandOverviewStatus(item)); }).length,
    versions: (versionRecords || []).length
  };
  var tabSpecials = useMemo(function () {
    if (!['demand', 'business', 'intelligent', 'tech', 'admin', 'wenyuan', 'meeting', 'library'].includes(currentTab)) return [];
    var specialsMap = {};
    filteredItems.forEach(function (item) {
      if (item.special) {
        var sName = item.special.trim();
        if (sName) {
          var _specialItems = filteredItems.filter(function (x) {
            return x.special && x.special.trim() === sName;
          });
          var isUnfinished = _specialItems.some(function (x) {
            return x.status !== '处理完毕' && x.status !== '已完结' && x.status !== '取消';
          });
          if (isUnfinished) {
            if (!specialsMap[sName] || new Date(item.updated_at) > new Date(specialsMap[sName].updated_at)) {
              specialsMap[sName] = {
                name: sName,
                updated_at: item.updated_at,
                status: '进行中'
              };
            }
          }
        }
      }
    });
    return Object.values(specialsMap).sort(function (a, b) {
      return new Date(b.updated_at) - new Date(a.updated_at);
    });
  }, [filteredItems, currentTab]);
  var displayedItems = useMemo(function () {
    if (!selectedSpecialFilter) return filteredItems;
    return filteredItems.filter(function (item) {
      return item.special === selectedSpecialFilter;
    });
  }, [filteredItems, selectedSpecialFilter]);
  var titleSuggestions = useMemo(function () {
    var query = inputTitle.toLowerCase().trim();
    if (!query) return [];
    return items.filter(function (item) {
      if (normalizeDemandCategory(item.tags) !== normalizeDemandCategory(selectedInputCategory)) return false;
      var itemPinyin = item.pinyin || charToPinyinInitials(item.title);
      return item.title.toLowerCase().includes(query) || itemPinyin.toLowerCase().includes(query);
    });
  }, [items, inputTitle, selectedInputCategory]);
  var allParties = useMemo(function () {
    var list = [];
    items.forEach(function (item) {
      if (item.associated_party) {
        var parts = item.associated_party.split(/[,\/]/);
        parts.forEach(function (p) {
          var trimmed = p.trim();
          if (trimmed && !list.includes(trimmed)) {
            list.push(trimmed);
          }
        });
      }
    });
    return list;
  }, [items]);
  var partySuggestions = useMemo(function () {
    var query = inputPartyQuery.toLowerCase().trim();
    if (!query) return [];
    return allParties.filter(function (party) {
      return party.toLowerCase().includes(query) || charToPinyinInitials(party).toLowerCase().includes(query);
    });
  }, [allParties, inputPartyQuery]);
  var specialPartySuggestions = useMemo(function () {
    var query = (specialPartyQuery || '').toLowerCase().trim();
    var candidates = allParties.filter(function (party) {
      return !specialPartyInput.includes(party);
    });
    if (!query) return candidates.slice(0, 8);
    return candidates.filter(function (party) {
      return party.toLowerCase().includes(query) || charToPinyinInitials(party).toLowerCase().includes(query);
    }).slice(0, 12);
  }, [allParties, specialPartyQuery, specialPartyInput]);
  var allSpecials = useMemo(function () {
    var list = [];
    (adminSpecialShells || []).forEach(function (sp) {
      var name = sp && sp.name ? sp.name.trim() : '';
      if (name && !list.includes(name)) list.push(name);
    });
    items.forEach(function (item) {
      if (item.special) {
        var parts = item.special.split(/[,\/]/);
        parts.forEach(function (p) {
          var trimmed = p.trim();
          if (trimmed && !list.includes(trimmed)) {
            list.push(trimmed);
          }
        });
      }
    });
    return list;
  }, [items, adminSpecialShells]);
  var specialSuggestions = useMemo(function () {
    var query = inputSpecialQuery.toLowerCase().trim();
    if (!query) return [];
    return allSpecials.filter(function (sp) {
      return sp.toLowerCase().includes(query) || charToPinyinInitials(sp).toLowerCase().includes(query);
    });
  }, [allSpecials, inputSpecialQuery]);
  var getAdminSpecialParties = function getAdminSpecialParties(specialName) {
    var name = (specialName || '').trim();
    if (!name) return [];
    var shell = (adminSpecialShells || []).find(function (sp) {
      return sp && sp.name === name;
    });
    var fromShell = shell && shell.associated_party ? shell.associated_party.split(/[,\/]/).map(function (p) {
      return p.trim();
    }).filter(Boolean) : [];
    var fromItems = [];
    items.forEach(function (item) {
      var itemSpecials = item.special ? item.special.split(/[,\/]/).map(function (p) {
        return p.trim();
      }).filter(Boolean) : [];
      if (itemSpecials.includes(name) && item.associated_party) {
        item.associated_party.split(/[,\/]/).map(function (p) {
          return p.trim();
        }).filter(Boolean).forEach(function (party) {
          if (!fromItems.includes(party)) fromItems.push(party);
        });
      }
    });
    var merged = [].concat(_toConsumableArray(fromShell));
    fromItems.forEach(function (party) {
      if (!merged.includes(party)) merged.push(party);
    });
    return merged;
  };
  useEffect(function () {
    if (selectedInputCategory !== '行政' || adminCreateMode !== 'affair') return;
    var selectedSpecial = inputSpecial && inputSpecial.length > 0 ? inputSpecial[0] : '';
    if (selectedSpecial && allSpecials.includes(selectedSpecial)) {
      setInputParty(getAdminSpecialParties(selectedSpecial));
      setInputPartyQuery('');
      setShowPartySuggestions(false);
    }
  }, [selectedInputCategory, adminCreateMode, inputSpecial, items, adminSpecialShells, allSpecials]);
  var handleUpdateItemStatus = function handleUpdateItemStatus(itemId, newStatus) {
    setItems(function (prevItems) {
      return prevItems.map(function (item) {
        if (item.id !== itemId) return item;
        var nextDemandFields = isDemandCategory(item.tags) ? _objectSpread(_objectSpread({}, item.demand_fields || {}), {}, { status: newStatus }) : item.demand_fields;
        return _objectSpread(_objectSpread({}, item), {}, {
          status: newStatus,
          demand_fields: nextDemandFields,
          updated_at: new Date().toISOString().split('T')[0]
        });
      });
    });
    setActiveItemPage(function (prev) {
      if (prev && prev.id === itemId) {
        var nextDemandFields = isDemandCategory(prev.tags) ? _objectSpread(_objectSpread({}, prev.demand_fields || {}), {}, { status: newStatus }) : prev.demand_fields;
        return _objectSpread(_objectSpread({}, prev), {}, {
          status: newStatus,
          demand_fields: nextDemandFields,
          updated_at: new Date().toISOString().split('T')[0]
        });
      }
      return prev;
    });
  };
  var handleEditCurrentItem = function handleEditCurrentItem(item) {
    setEditReturnItem(item || null);
    setActiveAdminAffairDraftId(null);
    if (isQuickNoteItem(item)) {
      setCurrentTab('input');
      setSelectedInputCategory('__quickNote');
      setAdminCreateMode(null);
      setMatchedItemId(item.id);
      setInputTitle(item.title || '');
      setInputLog(item.note_html || item.current_log || '');
      setInputAttachments(item.attachments || []);
      setActiveItemPage(null);
      return;
    }
    setAdminCreateMode('affair');
    setMatchedItemId(item.id);
    setInputTitle(item.title);
    var isAdminAffairEdit = item.tags === '\u884C\u653F';
    setInputLog(isAdminAffairEdit ? '' : item.current_log || (item.logs && item.logs[0] && item.logs[0].log) || '');
    var prefilledParty = item.associated_party ? item.associated_party.split(/[,\/]/).map(function (p) {
      return p.trim();
    }).filter(Boolean) : [];
    setInputParty(prefilledParty);
    setInputPartyQuery('');
    var prefilledSpecial = item.special ? item.special.split(/[,\/]/).map(function (p) {
      return p.trim();
    }).filter(Boolean) : [];
    setInputSpecial(prefilledSpecial);
    setInputSpecialQuery('');
    setInputDate(isAdminAffairEdit ? getLocalDateKey(new Date()) : item.updated_at || getLocalDateKey(new Date()));
    setAdminAffairStartDateInput(item.start_date || new Date().toISOString().split('T')[0]);
    setAdminAffairStartTimeInput(item.start_time || '');
    setAdminAffairEndDateInput(item.end_date || '');
    setInputAttachments([]);
    if (isDemandCategory(item.tags)) {
      var fields = item.demand_fields || {};
      setDemandFields(_objectSpread(_objectSpread({}, fields), {}, { status: fields.status || item.status || '\u89C4\u5212\u4E2D', business_side: fields.business_side || fields.owner || '' }));
      setDemandWizardSystem(fields.system || item.tags);
      setDemandWizardType(fields.record_type || fields.demand_type || '\u9700\u6C42');
      setDemandWizardPriority(fields.priority || '');
      setDemandWizardLoading(false);
      setDemandWizardFormReady(false);
    }
    setSelectedInputCategory(item.tags);
    setActiveItemPage(null);
    setCurrentTab('input');
  };
  var handleDeleteCurrentItem = function handleDeleteCurrentItem(item) {
    if (!item || !item.id) return;
    var recordName = getRecordTypeByItem(item);
    if (!window.confirm('Delete this item? This action cannot be undone.')) return;
    var deletingId = item.id;
    pendingDeletes.current.records.add(String(deletingId));
    var nextItems = (items || []).filter(function (row) {
      return row.id !== deletingId;
    });
    setItems(nextItems);
    if (isDemandCategory(item.tags)) {
      var nextVersions = (versionRecords || []).map(function (record) {
        var linkedIds = record.linked_demand_ids || [];
        if (!linkedIds.includes(deletingId)) return record;
        return _objectSpread(_objectSpread({}, record), {}, {
          linked_demand_ids: linkedIds.filter(function (id) { return id !== deletingId; }),
          updated_at: new Date().toISOString().split('T')[0]
        });
      });
      nextVersions = syncVersionDatesFromDemands(nextItems, nextVersions);
      setVersionRecords(nextVersions);
      saveAllImmediate(nextItems, adminSpecialShells, nextVersions);
    }
    setActiveItemPage(null);
    setDetailItem(null);
    setPreviewItem(null);
    setIsStatusDropdownOpen(false);
  };
  var handleSelectCategory = function handleSelectCategory(category) {
    persistOtherAffairWorkBeforeLeave();
    setSelectedInputCategory(category ? normalizeDemandCategory(category) : category);
    setAdminCreateMode(null);
    setExpandedAdminCreateLists({
      special: false,
      affair: false
    });
    setActiveAdminAffairDraftId(null);
    setInputTitle('');
    setMatchedItemId(null);
    setEditReturnItem(null);
    setEditReturnSpecialName(null);
    setMeetingMinutesEditMode(false);
    setInputLog('');
    setInputParty([]);
    setInputPartyQuery('');
    setInputSpecial([]);
    setInputSpecialQuery('');
    setInputDate(new Date().toISOString().split('T')[0]);
    resetDemandFields();
    setDemandWizardSystem('');
    setDemandWizardType('');
    setDemandWizardPriority('');
    setDemandWizardLoading(false);
    setDemandWizardFormReady(false);
    setVersionSpecialWizardType('');
    setVersionSpecialWizardSystem('');
    setVersionSpecialWizardSpecialType('');
    setVersionSpecialWizardLoading(false);
    setVersionSpecialWizardFormReady(false);
    setEditingVersionId(null);
    resetVersionFields();
    setVersionAttachments([]);
    setMaterialWizardType('');
    setMaterialWizardSystem('');
    setMaterialFields({});
    setMaterialTagsInput('');
    setMaterialWizardFormReady(false);
    setAdminAffairStartDateInput(new Date().toISOString().split('T')[0]);
    setAdminAffairEndDateInput('');
    setAdminAffairStartTimeInput('');
    setInputAttachments([]);
    setShowTitleSuggestions(false);
    setShowPartySuggestions(false);
    setShowSpecialSuggestions(false);
  };
  var getInputOriginTitle = function getInputOriginTitle(fallback) {
    return inputOrigin && inputOrigin.label || fallback;
  };
  var returnToInputOrigin = function returnToInputOrigin(fallback) {
    var origin = inputOrigin;
    if (!origin) {
      if (typeof fallback === 'function') fallback();
      else handleSelectCategory(null);
      return;
    }
    handleSelectCategory(null);
    setInputOrigin(null);
    setActiveItemPage(null);
    setActiveSpecialPage(null);
    setActiveVersionPage(null);
    setActiveVersionManageSystem(null);
    setActiveSpecialManage(false);
    if (origin.returnTab === 'demand') {
      setDemandOverviewMode(origin.demandOverviewMode || 'all');
    }
    setCurrentTab(origin.returnTab || 'input');
  };
  var handleTitleChange = function handleTitleChange(val) {
    setInputTitle(val);
    // 显式点击“更新/编辑”进入时，必须保留当前记录绑定；否则改标题会被当成新建，产生重复数据。
    if (matchedItemId && !editReturnItem) {
      var originalItem = items.find(function (item) {
        return item.id === matchedItemId;
      });
      if (originalItem && originalItem.title !== val) {
        setMatchedItemId(null);
      }
    }
    setShowTitleSuggestions(true);
  };
  var appendInputAttachmentFiles = function appendInputAttachmentFiles(files) {
    var list = Array.from(files || []);
    if (list.length === 0) return;
    setInputAttachments(function (prev) {
      return [].concat(_toConsumableArray(prev || []), _toConsumableArray(list));
    });
  };
  var formatUpdatedAt = function formatUpdatedAt(value) {
    var text = String(value || '').trim();
    if (!text) return '更新于 -';
    if (text.indexOf('T') >= 0) text = text.replace('T', ' ').slice(0, 16);
    if (/^\d{4}-\d{2}-\d{2}$/.test(text)) return '更新于 ' + text + ' 12:30';
    return '更新于 ' + text.slice(0, 16);
  };
  var formatShortUpdatedAt = function formatShortUpdatedAt(value) {
    var text = String(value || '').trim();
    if (!text) return '更新于 -';
    if (text.indexOf('T') >= 0) text = text.replace('T', ' ').slice(0, 16);
    if (/^\d{4}-\d{2}-\d{2}$/.test(text)) {
      var parts = text.split('-');
      return '更新于 ' + parts[1] + '-' + parts[2] + ' 12:30';
    }
    if (/^\d{4}-\d{2}-\d{2}/.test(text)) return '更新于 ' + text.slice(5, 16);
    return '更新于 ' + text;
  };
  var normalizeRecordCollection = function normalizeRecordCollection(value) {
    if (Array.isArray(value)) return value;
    if (value === null || value === undefined || value === '') return [];
    if (typeof value !== 'object') return [value];
    var keys = Object.keys(value);
    if (keys.length === 0) return [];
    if (keys.every(function (key) { return /^\d+$/.test(key); })) return Object.values(value);
    return [value];
  };
  var handleInsertSubmit = function handleInsertSubmit(e) {
    e.preventDefault();
    if (!inputTitle.trim()) return;
    var partyStr = inputParty.join('/');
    var specialStr = inputSpecial.join('/');
    var normalizedDemandFields = demandFields;
    if (isDemandCategory(selectedInputCategory) && String(demandBusinessSideQuery || '').trim()) {
      var pendingBusinessSide = String(demandBusinessSideQuery || '').trim();
      var nextBusinessSides = splitDemandBusinessSides(demandFields.business_side);
      if (!nextBusinessSides.includes(pendingBusinessSide)) nextBusinessSides.push(pendingBusinessSide);
      normalizedDemandFields = _objectSpread(_objectSpread({}, demandFields), {}, { business_side: nextBusinessSides.join('、'), owner: '' });
    }
    var savedItem = null;
    var nextItemsForSave = null;
    if (matchedItemId) {
      // Update existing item
      var updatedItems = items.map(function (item) {
        if (item.id === matchedItemId) {
          var newLogText = inputLog.trim();
          var existingLogs = normalizeRecordCollection(item.logs).map(function (log) {
            return typeof log === 'string' ? { log: log, date: item.updated_at } : log;
          }).filter(Boolean);
          if (existingLogs.length === 0) existingLogs = [{ log: item.current_log || '', date: item.updated_at }];
          var isDemandUpdate = isDemandCategory(selectedInputCategory) || isDemandCategory(item.tags);
          var isAdminAffairUpdate = selectedInputCategory === '\u884C\u653F' || item.tags === '\u884C\u653F';
          var isNewLog = newLogText && newLogText !== item.current_log;
          var updatedLogs = _toConsumableArray(existingLogs);
          var updatedAttachments = _toConsumableArray(normalizeRecordCollection(item.attachments));
          inputAttachments.forEach(function (file) {
            var exists = updatedAttachments.some(function (oldFile) { return oldFile && file && oldFile.name === file.name && oldFile.size === file.size; });
            if (!exists) updatedAttachments.push(file);
          });
          if (isDemandUpdate) {
            var overwriteLogText = newLogText || item.current_log || '';
            updatedLogs = [{
              log: overwriteLogText,
              date: inputDate,
              attachments: updatedAttachments
            }];
          } else if (isNewLog) {
            updatedLogs = [{
              log: newLogText,
              date: inputDate,
              attachments: inputAttachments
            }].concat(_toConsumableArray(existingLogs));
          } else if (inputAttachments.length > 0) {
            updatedLogs[0] = _objectSpread(_objectSpread({}, updatedLogs[0]), {}, {
              attachments: [].concat(_toConsumableArray(normalizeRecordCollection(updatedLogs[0] && updatedLogs[0].attachments)), _toConsumableArray(inputAttachments))
            });
          }
          return _objectSpread(_objectSpread({}, item), {}, {
            title: inputTitle,
            current_log: isDemandUpdate ? newLogText || item.current_log : newLogText || item.current_log,
            logs: updatedLogs,
            associated_party: partyStr,
            special: specialStr,
            updated_at: isDemandUpdate || isAdminAffairUpdate || isNewLog ? inputDate : item.updated_at,
            status: isDemandCategory(selectedInputCategory) ? (normalizedDemandFields.status || item.status || '\u89C4\u5212\u4E2D') : selectedInputCategory === '\u884C\u653F' ? (document.getElementById('admin-affair-status-input') && document.getElementById('admin-affair-status-input').value || item.status || '\u5904\u7406\u4E2D') : item.status,
            demand_fields: isDemandCategory(selectedInputCategory) ? _objectSpread(_objectSpread(_objectSpread({}, item.demand_fields || {}), normalizedDemandFields), {}, { status: normalizedDemandFields.status || item.status || '\u89C4\u5212\u4E2D' }) : item.demand_fields,
            attachments: updatedAttachments
          });
        }
        return item;
      });
      var matchedItem = updatedItems.find(function (item) {
        return item.id === matchedItemId;
      });
      var remainingItems = updatedItems.filter(function (item) {
        return item.id !== matchedItemId;
      });
      savedItem = matchedItem;
      nextItemsForSave = [matchedItem].concat(_toConsumableArray(remainingItems));
      setItems(nextItemsForSave);
    } else {
      // Add new item
      var logContent = inputLog.trim() || '暂无进展记录';
      var newItem = {
        id: Date.now().toString(),
        title: inputTitle,
        pinyin: charToPinyinInitials(inputTitle),
        current_log: logContent,
        logs: [{
          log: logContent,
          date: inputDate,
          attachments: inputAttachments
        }],
        associated_party: partyStr,
        special: specialStr,
        tags: selectedInputCategory || '业务中台',
        ...(isDemandCategory(selectedInputCategory) ? window.KorinDemandMeta.localStamp() : {}),
        demand_fields: isDemandCategory(selectedInputCategory) ? _objectSpread(_objectSpread({}, normalizedDemandFields), {}, {
          system: selectedInputCategory,
          record_type: demandWizardType,
          priority: normalizedDemandFields.priority || demandWizardPriority,
          status: normalizedDemandFields.status || '\u89C4\u5212\u4E2D'
        }) : {},
        updated_at: inputDate,
        start_date: selectedInputCategory === '行政' ? adminAffairStartDateInput : '',
        start_time: selectedInputCategory === '行政' ? adminAffairStartTimeInput : '',
        end_date: selectedInputCategory === '行政' ? adminAffairEndDateInput : '',
        attachments: inputAttachments,
        status: isDemandCategory(selectedInputCategory) ? (normalizedDemandFields.status || '\u89C4\u5212\u4E2D') : selectedInputCategory === '\u884C\u653F' ? (document.getElementById('admin-affair-status-input') && document.getElementById('admin-affair-status-input').value || '\u5904\u7406\u4E2D') : '\u5904\u7406\u4E2D'
      };
      savedItem = newItem;
      nextItemsForSave = [newItem].concat(_toConsumableArray(items));
      setItems(nextItemsForSave);
    }
    if (nextItemsForSave) saveAllImmediate(nextItemsForSave, adminSpecialShells, versionRecords);
    if (activeAdminAffairDraftId) {
      deleteAdminAffairDraft(activeAdminAffairDraftId);
    }
    setActiveAdminAffairDraftId(null);
    setInputTitle('');
    setMatchedItemId(null);
    setEditReturnItem(null);
    setInputLog('');
    setInputParty([]);
    setInputPartyQuery('');
    setInputSpecial([]);
    setInputSpecialQuery('');
    setInputDate(new Date().toISOString().split('T')[0]);
    resetDemandFields();
    setAdminAffairStartDateInput(new Date().toISOString().split('T')[0]);
    setAdminAffairEndDateInput('');
    setAdminAffairStartTimeInput('');
    setInputAttachments([]);
    setSelectedInputCategory(null);
    setAdminCreateMode(null);
    setSearchQuery('');
    openSavedItemDetail(savedItem);
  };
  var resetQuickNoteForm = function resetQuickNoteForm() {
    setInputTitle('');
    setInputLog('');
    setInputAttachments([]);
    setMatchedItemId(null);
    setEditReturnItem(null);
    setActiveAdminAffairDraftId(null);
  };
  var handleQuickNoteSubmit = function handleQuickNoteSubmit(e) {
    e.preventDefault();
    if (!String(inputTitle || '').trim()) return;
    var today = new Date().toISOString().split('T')[0];
    var html = inputLog || '';
    var nextItem = editReturnItem ? _objectSpread(_objectSpread({}, editReturnItem), {}, {
      title: inputTitle,
      current_log: html,
      logs: [{ log: html, date: today, attachments: inputAttachments }],
      updated_at: today,
      attachments: inputAttachments,
      special_type: '\u968F\u624B\u6742\u8BB0'
    }) : {
      id: Date.now().toString(),
      title: inputTitle,
      pinyin: charToPinyinInitials(inputTitle),
      current_log: html,
      logs: [{ log: html, date: today, attachments: inputAttachments }],
      associated_party: '',
      special: '',
      tags: '\u884C\u653F',
      updated_at: today,
      created_at: today,
      attachments: inputAttachments,
      status: '\u5904\u7406\u4E2D',
      special_type: '\u968F\u624B\u6742\u8BB0'
    };
    setItems(function (prev) {
      var rest = (prev || []).filter(function (item) { return item.id !== nextItem.id; });
      return [nextItem].concat(_toConsumableArray(rest));
    });
    if (activeAdminAffairDraftId) deleteAdminAffairDraft(activeAdminAffairDraftId);
    resetQuickNoteForm();
    openSavedItemDetail(nextItem);
  };
  var appendSpecialAttachmentFiles = function appendSpecialAttachmentFiles(files) {
    var list = Array.from(files || []);
    if (list.length === 0) return;
    setSpecialAttachmentsInput(function (prev) { return [].concat(_toConsumableArray(prev || []), _toConsumableArray(list)); });
  };
  var handleCreateAdminSpecial = function handleCreateAdminSpecial(e) {
    e.preventDefault();
    var name = String(specialNameInput || '').trim();
    if (!name) return;
    var today = new Date().toISOString().split('T')[0];
    var readRichTextEditorHtml = function readRichTextEditorHtml(key, fallback) {
      var editorId = 'meeting-rich-editor-' + key;
      var el = document.getElementById(editorId);
      if (!el) return richTextDraftRef.current[editorId] || fallback || '';
      normalizeRichTextImages(el);
      var html = el.innerHTML || '';
      richTextDraftRef.current[editorId] = html;
      return html || richTextDraftRef.current[editorId] || fallback || '';
    };
    var liveSpecialDesc = readRichTextEditorHtml('__description', specialDescInput || '');
    var liveSpecialDetailFields = _objectSpread({}, specialDetailFields || {});
    ['meeting_minutes', 'meeting_conclusion', 'follow_up_todos'].forEach(function (key) {
      liveSpecialDetailFields[key] = readRichTextEditorHtml(key, liveSpecialDetailFields[key] || '');
    });
    var existingSpecialName = editingAdminSpecialName || name;
    var existingSpecialShell = (adminSpecialShells || []).find(function (sp) { return sp && (sp.name === existingSpecialName || sp.name === name); }) || null;
    var saveSpecialType = isMeetingRecordType(versionSpecialWizardSpecialType) ? '会议沟通' : versionSpecialWizardSpecialType || '专项';
    var saveMeetingType = MEETING_TYPE_OPTIONS.includes(liveSpecialDetailFields.meeting_type) ? liveSpecialDetailFields.meeting_type : '事务沟通';
    var autoMeetingStatus = getAutoMeetingStatus({ start_date: specialStartDateInput || today, start_time: meetingStartTimeInput || '', end_time: meetingEndTimeInput || '', detail_fields: { meeting_start_time: meetingStartTimeInput || '', meeting_end_time: meetingEndTimeInput || '' } });
    var shell = {
      name: name,
      description: liveSpecialDesc || '',
      associated_party: (specialPartyInput || []).join('/'),
      status: isMeetingRecordType(saveSpecialType) ? autoMeetingStatus : specialStatusInput || '处理中',
      start_date: specialStartDateInput || today,
      start_time: meetingStartTimeInput || '',
      end_date: specialEndDateInput || '',
      end_time: meetingEndTimeInput || '',
      attachments: specialAttachmentsInput || [],
      special_type: saveSpecialType,
      detail_fields: _objectSpread(_objectSpread({}, liveSpecialDetailFields || {}), {}, {
        meeting_type: isMeetingRecordType(saveSpecialType) ? saveMeetingType : liveSpecialDetailFields.meeting_type,
        meeting_start_time: meetingStartTimeInput || '',
        meeting_end_time: meetingEndTimeInput || ''
      }),
      created_at: existingSpecialShell && existingSpecialShell.created_at || today,
      updated_at: today
    };
    setAdminSpecialShells(function (prev) {
      var rest = (prev || []).filter(function (sp) { return sp && sp.name !== name && sp.name !== existingSpecialName; });
      return [shell].concat(_toConsumableArray(rest));
    });
    if (activeAdminAffairDraftId) deleteAdminAffairDraft(activeAdminAffairDraftId);
    var shouldOpenMeetingDetail = isMeetingRecordType(saveSpecialType);
    resetSpecialCreateForm();
    setSelectedInputCategory(null);
    setAdminCreateMode(null);
    if (shouldOpenMeetingDetail) {
      setCurrentTab('meeting');
      setActiveItemPage(null);
      setActiveVersionPage(null);
      setActiveVersionManageSystem(null);
      window.setTimeout(function () { return setActiveSpecialPage(name); }, 0);
    } else {
      openSavedSpecialDetail(name);
    }
  };
  var toggleSelectedValue = function toggleSelectedValue(value, selectedValues, setSelectedValues) {
    setSelectedValues(function (prev) {
      var next = Array.isArray(prev) ? prev : selectedValues || [];
      return next.includes(value) ? next.filter(function (item) {
        return item !== value;
      }) : [].concat(_toConsumableArray(next), [value]);
    });
  }; var saveAdminAffairAndReturn = function saveAdminAffairAndReturn() {
    handleInsertSubmit({ preventDefault: function preventDefault() { } });
  };
  var getAdminAffairFormStatus = function getAdminAffairFormStatus(fallback) {
    var statusEl = document.getElementById('admin-affair-status-input');
    return statusEl && statusEl.value || fallback || '处理中';
  };
  var hasAdminAffairDraftContent = function hasAdminAffairDraftContent() {
    return !!(String(inputTitle || '').trim() || String(inputLog || '').trim() || inputParty.length > 0 || inputSpecial.length > 0 || inputAttachments.length > 0);
  };
  var buildAdminAffairDraft = function buildAdminAffairDraft() {
    if (selectedInputCategory !== '行政' || adminCreateMode !== 'affair') return null;
    if (!hasAdminAffairDraftContent()) return null;
    var nowText = new Date().toISOString().slice(0, 16).replace('T', ' ');
    var existingDraft = (adminAffairDrafts || []).find(function (draft) { return draft.id === activeAdminAffairDraftId; }) || null;
    var draftId = activeAdminAffairDraftId || 'draft-' + Date.now();
    return {
      id: draftId,
      type: 'affair',
      title: inputTitle.trim() || '未命名草稿',
      inputTitle: inputTitle,
      inputLog: inputLog,
      inputParty: inputParty,
      inputSpecial: inputSpecial,
      inputDate: inputDate,
      startDate: adminAffairStartDateInput,
      startTime: adminAffairStartTimeInput,
      endDate: adminAffairEndDateInput,
      status: getAdminAffairFormStatus(existingDraft && existingDraft.status),
      attachments: inputAttachments,
      matchedItemId: matchedItemId || existingDraft && existingDraft.matchedItemId || null,
      created_at: existingDraft && existingDraft.created_at || nowText,
      updated_at: nowText
    };
  };
  var saveAdminAffairDraft = function saveAdminAffairDraft(manual) {
    var draft = buildAdminAffairDraft();
    if (!draft) return null;
    setAdminAffairDrafts(function (prev) {
      var rest = (prev || []).filter(function (item) { return item.id !== draft.id; });
      return [draft].concat(_toConsumableArray(rest));
    });
    setActiveAdminAffairDraftId(draft.id);
    return draft;
  };
  var deleteAdminAffairDraft = function deleteAdminAffairDraft(draftId) {
    setAdminAffairDrafts(function (prev) { return (prev || []).filter(function (draft) { return draft.id !== draftId; }); });
    if (activeAdminAffairDraftId === draftId) setActiveAdminAffairDraftId(null);
  };
  var saveDraftImmediate = function saveDraftImmediate(draft) {
    if (!draft) return null;
    setAdminAffairDrafts(function (prev) {
      var rest = (prev || []).filter(function (item) { return item.id !== draft.id; });
      return [draft].concat(_toConsumableArray(rest));
    });
    setActiveAdminAffairDraftId(draft.id);
    return draft;
  };
  var loadAdminAffairDraft = function loadAdminAffairDraft(draft) {
    if (!draft) return;
    var draftId = draft.id || null;
    setIsAdminDraftBoxOpen(false);
    setCurrentTab('input');
    setActiveItemPage(null);
    setActiveSpecialPage(null);
    setActiveVersionPage(null);
    setActiveVersionManageSystem(null);
    setActiveSpecialManage(false);
    setEditReturnItem(null);
    setEditReturnSpecialName(null);
    setMeetingMinutesEditMode(false);
    setMatchedItemId(draft.matchedItemId || null);
    setActiveAdminAffairDraftId(draftId);
    if (draft.type === 'quickNote') {
      setSelectedInputCategory('__quickNote');
      setAdminCreateMode(null);
      setInputTitle(draft.inputTitle || draft.title || '');
      setInputLog(draft.inputLog || '');
      setInputAttachments(draft.attachments || []);
      return;
    }
    if (draft.type === 'meeting') {
      resetSpecialCreateForm();
      setActiveAdminAffairDraftId(draftId);
      setSelectedInputCategory('\u884C\u653F');
      setAdminCreateMode('special');
      setVersionSpecialWizardSpecialType('\u4F1A\u8BAE\u6C9F\u901A');
      setVersionSpecialWizardLoading(false);
      setVersionSpecialWizardFormReady(false);
      setSpecialNameInput(draft.specialNameInput || draft.title || '');
      setSpecialDescInput(draft.specialDescInput || '');
      setSpecialPartyInput(Array.isArray(draft.specialPartyInput) ? draft.specialPartyInput : []);
      setSpecialPartyQuery(draft.specialPartyQuery || '');
      setSpecialDetailFields(draft.specialDetailFields || {});
      setSpecialStartDateInput(draft.specialStartDateInput || new Date().toISOString().split('T')[0]);
      setMeetingStartTimeInput(draft.meetingStartTimeInput || '');
      setMeetingEndTimeInput(draft.meetingEndTimeInput || '');
      setSpecialAttachmentsInput(draft.attachments || []);
      return;
    }
    setSelectedInputCategory('\u884C\u653F');
    setAdminCreateMode('affair');
    setInputTitle(draft.inputTitle || draft.title || '');
    setInputLog(draft.inputLog || '');
    setInputParty(Array.isArray(draft.inputParty) ? draft.inputParty : []);
    setInputPartyQuery('');
    setInputSpecial(Array.isArray(draft.inputSpecial) ? draft.inputSpecial : []);
    setInputSpecialQuery('');
    setInputDate(draft.inputDate || new Date().toISOString().split('T')[0]);
    setAdminAffairStartDateInput(draft.startDate || new Date().toISOString().split('T')[0]);
    setAdminAffairStartTimeInput(draft.startTime || '');
    setAdminAffairEndDateInput(draft.endDate || '');
    setInputAttachments(draft.attachments || []);
    window.setTimeout(function () {
      var statusEl = document.getElementById('admin-affair-status-input');
      if (statusEl && draft.status) statusEl.value = draft.status;
    }, 0);
  };
  var buildQuickNoteDraft = function buildQuickNoteDraft() {
    if (selectedInputCategory !== '__quickNote') return null;
    if (!String(inputTitle || '').trim() && !String(inputLog || '').trim() && inputAttachments.length === 0) return null;
    var nowText = new Date().toISOString().slice(0, 16).replace('T', ' ');
    var existingDraft = (adminAffairDrafts || []).find(function (draft) { return draft.id === activeAdminAffairDraftId; }) || null;
    var draftId = activeAdminAffairDraftId || 'draft-' + Date.now();
    return {
      id: draftId,
      type: 'quickNote',
      title: inputTitle.trim() || '\u672A\u547D\u540D\u6742\u8BB0\u8349\u7A3F',
      inputTitle: inputTitle,
      inputLog: inputLog,
      attachments: inputAttachments,
      created_at: existingDraft && existingDraft.created_at || nowText,
      updated_at: nowText
    };
  };
  var buildMeetingDraft = function buildMeetingDraft() {
    if (adminCreateMode !== 'special' || !isMeetingRecordType(versionSpecialWizardSpecialType)) return null;
    var getLiveMeetingRichText = function getLiveMeetingRichText(key, fallback) {
      var editorId = 'meeting-rich-editor-' + key;
      var el = typeof document !== 'undefined' ? document.getElementById(editorId) : null;
      if (el) {
        richTextDraftRef.current[editorId] = el.innerHTML || '';
        return el.innerHTML || fallback || '';
      }
      return richTextDraftRef.current[editorId] || fallback || '';
    };
    var liveMeetingFields = _objectSpread({}, specialDetailFields || {});
    ['meeting_minutes', 'meeting_conclusion', 'follow_up_todos'].forEach(function (key) {
      liveMeetingFields[key] = getLiveMeetingRichText(key, liveMeetingFields[key] || '');
    });
    var liveSpecialDesc = getLiveMeetingRichText('__description', specialDescInput || '');
    if (!String(specialNameInput || '').trim() && !String(liveSpecialDesc || '').trim() && !String(liveMeetingFields.meeting_minutes || '').trim() && !String(liveMeetingFields.meeting_conclusion || '').trim() && !String(liveMeetingFields.follow_up_todos || '').trim() && (specialPartyInput || []).length === 0 && !String(specialPartyQuery || '').trim() && specialAttachmentsInput.length === 0) return null;
    var nowText = new Date().toISOString().slice(0, 16).replace('T', ' ');
    var existingDraft = (adminAffairDrafts || []).find(function (draft) { return draft.id === activeAdminAffairDraftId; }) || null;
    var draftId = activeAdminAffairDraftId || 'draft-' + Date.now();
    return {
      id: draftId,
      type: 'meeting',
      title: specialNameInput.trim() || '\u672A\u547D\u540D\u4F1A\u8BAE\u7EAA\u8981\u8349\u7A3F',
      specialNameInput: specialNameInput,
      specialDescInput: liveSpecialDesc,
      specialPartyInput: specialPartyInput,
      specialPartyQuery: specialPartyQuery,
      specialDetailFields: liveMeetingFields,
      specialStartDateInput: specialStartDateInput,
      meetingStartTimeInput: meetingStartTimeInput,
      meetingEndTimeInput: meetingEndTimeInput,
      attachments: specialAttachmentsInput,
      created_at: existingDraft && existingDraft.created_at || nowText,
      updated_at: nowText
    };
  };
  var persistQuickNoteBeforeLeave = function persistQuickNoteBeforeLeave() {
    saveDraftImmediate(buildQuickNoteDraft());
  };
  var persistMeetingBeforeLeave = function persistMeetingBeforeLeave() {
    saveDraftImmediate(buildMeetingDraft());
  };
  var persistOtherAffairWorkBeforeLeave = function persistOtherAffairWorkBeforeLeave() {
    persistAdminAffairBeforeLeave();
    persistQuickNoteBeforeLeave();
    persistMeetingBeforeLeave();
  };
  var updateMatchedAdminAffairBody = function updateMatchedAdminAffairBody() {
    if (!matchedItemId || selectedInputCategory !== '行政' || adminCreateMode !== 'affair' || !String(inputTitle || '').trim()) return;
    var sourceItem = (items || []).find(function (item) { return item && item.id === matchedItemId; });
    if (!sourceItem) return;
    var statusValue = getAdminAffairFormStatus(sourceItem.status);
    var logText = String(inputLog || '').trim() || sourceItem.current_log || '';
    var updatedAttachments = _toConsumableArray(sourceItem.attachments || []);
    inputAttachments.forEach(function (file) {
      var exists = updatedAttachments.some(function (oldFile) { return oldFile && file && oldFile.name === file.name && oldFile.size === file.size; });
      if (!exists) updatedAttachments.push(file);
    });
    var nextItem = _objectSpread(_objectSpread({}, sourceItem), {}, {
      title: inputTitle,
      current_log: logText,
      logs: [{ log: logText, date: inputDate, attachments: updatedAttachments }].concat(_toConsumableArray((sourceItem.logs || []).slice(1))),
      associated_party: inputParty.join('/'),
      special: inputSpecial.join('/'),
      updated_at: inputDate,
      start_date: adminAffairStartDateInput,
      start_time: adminAffairStartTimeInput,
      end_date: adminAffairEndDateInput,
      status: statusValue,
      attachments: updatedAttachments
    });
    setItems(function (prevItems) {
      return (prevItems || []).map(function (item) {
        return item.id === matchedItemId ? nextItem : item;
      });
    });
    setActiveItemPage(function (prev) {
      return prev && prev.id === matchedItemId ? nextItem : prev;
    });
    setEditReturnItem(function (prev) {
      return prev && prev.id === matchedItemId ? nextItem : prev;
    });
  };
  var getCurrentAdminAffairNextItem = function getCurrentAdminAffairNextItem() {
    if (!matchedItemId || selectedInputCategory !== '行政' || adminCreateMode !== 'affair' || !String(inputTitle || '').trim()) return null;
    var sourceItem = (items || []).find(function (item) { return item && item.id === matchedItemId; }) || editReturnItem;
    if (!sourceItem) return null;
    var statusValue = getAdminAffairFormStatus(sourceItem.status);
    var logText = String(inputLog || '').trim() || sourceItem.current_log || '';
    var updatedAttachments = _toConsumableArray(sourceItem.attachments || []);
    inputAttachments.forEach(function (file) {
      var exists = updatedAttachments.some(function (oldFile) { return oldFile && file && oldFile.name === file.name && oldFile.size === file.size; });
      if (!exists) updatedAttachments.push(file);
    });
    return _objectSpread(_objectSpread({}, sourceItem), {}, {
      title: inputTitle,
      current_log: logText,
      logs: [{ log: logText, date: inputDate, attachments: updatedAttachments }].concat(_toConsumableArray((sourceItem.logs || []).slice(1))),
      associated_party: inputParty.join('/'),
      special: inputSpecial.join('/'),
      updated_at: inputDate,
      start_date: adminAffairStartDateInput,
      start_time: adminAffairStartTimeInput,
      end_date: adminAffairEndDateInput,
      status: statusValue,
      attachments: updatedAttachments
    });
  };
  var persistAdminAffairBeforeLeave = function persistAdminAffairBeforeLeave() {
    if (selectedInputCategory !== '行政' || adminCreateMode !== 'affair') return;
    if (matchedItemId && !activeAdminAffairDraftId) {
      var nextItem = getCurrentAdminAffairNextItem();
      if (!nextItem) return;
      var nextItems = (items || []).map(function (item) { return item.id === matchedItemId ? nextItem : item; });
      setItems(nextItems);
      saveAllImmediate(nextItems, adminSpecialShells, versionRecords);
      return;
    }
    saveAdminAffairDraft(false);
  };
  var insertQuickNoteImageFile = function insertQuickNoteImageFile(file) {
    if (!file || !file.type || !file.type.startsWith('image/')) return;
    var reader = new FileReader();
    reader.onload = function () {
      var editor = document.getElementById('quick-note-editor');
      if (!editor) return;
      editor.focus();
      document.execCommand('insertHTML', false, '<img src="' + reader.result + '" style="max-width:100%;border-radius:14px;margin:10px 0;" />');
      setInputLog(editor.innerHTML);
    };
    reader.readAsDataURL(file);
  };
  var applyQuickNoteCommand = function applyQuickNoteCommand(command, value) {
    var editor = document.getElementById('quick-note-editor');
    if (editor) editor.focus();
    document.execCommand(command, false, value || null);
    if (editor) setInputLog(editor.innerHTML);
  };
  var handleQuickNoteImage = function handleQuickNoteImage(e) {
    Array.from(e.target.files || []).forEach(insertQuickNoteImageFile);
    e.target.value = '';
  };
  var renderQuickNoteForm = function renderQuickNoteForm() {
    var submitQuickNote = function submitQuickNote(e) {
      e.preventDefault();
      if (!String(inputTitle || '').trim()) return;
      var today = new Date().toISOString().split('T')[0];
      var nextItem = {
        id: Date.now().toString(),
        title: inputTitle,
        pinyin: charToPinyinInitials(inputTitle),
        current_log: inputLog || '',
        logs: [{ log: inputLog || '', date: today, attachments: inputAttachments || [] }],
        associated_party: '',
        special: '',
        tags: '\u884C\u653F',
        updated_at: today,
        created_at: today,
        attachments: inputAttachments || [],
        status: '\u5904\u7406\u4E2D',
        special_type: '\u968F\u624B\u6742\u8BB0'
      };
      setItems(function (prev) { return [nextItem].concat(_toConsumableArray(prev || [])); });
      setInputTitle('');
      setInputLog('');
      setInputAttachments([]);
      setSelectedInputCategory(null);
      setMaterialWizardFormReady(false);
      setAdminCreateMode(null);
      openSavedItemDetail(nextItem);
    };
    return /*#__PURE__*/React.createElement("div", {
      className: "w-full max-w-[1224px] mx-auto px-2 -mt-10 pb-16 animate-scaleUp"
    }, /*#__PURE__*/React.createElement("header", {
      className: "min-h-[72px] pt-2 flex items-center justify-between border-b border-[#D2D2D7] px-2",
      style: { backgroundColor: "rgba(245, 245, 247, 0.4)", boxShadow: "0 0 0 100vmax rgba(245, 245, 247, 0.4)", clipPath: "inset(0 -100vmax)" }
    }, /*#__PURE__*/React.createElement("h1", {
      className: "text-[18px] font-extrabold leading-6 tracking-[-0.015em] text-[#1D1D1F]"
    }, getInputOriginTitle("\u968F\u624B\u6742\u8BB0")), /*#__PURE__*/React.createElement("button", {
      type: "button",
      onClick: function onClick() { return returnToInputOrigin(function () { return handleSelectCategory('__dailyAffairWizard'); }); },
      className: "rounded-full bg-[#0071E3] px-4 py-1 text-[12px] font-normal text-white hover:bg-[#0066CC] transition-colors"
    }, "\u8FD4\u56DE")), /*#__PURE__*/React.createElement("form", {
      onSubmit: submitQuickNote,
      className: "pt-8 w-full max-w-4xl mx-auto space-y-5"
    }, /*#__PURE__*/React.createElement(FloatingInput, {
      label: "\u6742\u8BB0\u6807\u9898",
      value: inputTitle,
      onChange: function onChange(e) { return setInputTitle(e.target.value); },
      required: true
    }), /*#__PURE__*/React.createElement(FloatingTextarea, {
      label: "\u6742\u8BB0\u5185\u5BB9",
      value: inputLog,
      onChange: function onChange(e) { return setInputLog(e.target.value); },
      rows: 10
    }), /*#__PURE__*/React.createElement("div", {
      className: "pt-2 flex flex-col items-center gap-3"
    }, /*#__PURE__*/React.createElement("button", {
      type: "submit",
      className: "w-full h-12 rounded-xl bg-[#0071E3] text-white text-sm font-semibold hover:bg-[#0066CC] transition-colors"
    }, "\u786E\u8BA4\u5F55\u5165\u6742\u8BB0"), /*#__PURE__*/React.createElement("button", {
      type: "button",
      onClick: function onClick() { return saveDraftImmediate(buildQuickNoteDraft()); },
      className: "text-[13px] font-normal text-[#86868B] hover:text-[#0071E3] transition-colors"
    }, activeAdminAffairDraftId ? "\u66F4\u65B0\u8349\u7A3F" : "\u6682\u5B58\u8349\u7A3F"))));
  };
  var resetSpecialCreateForm = function resetSpecialCreateForm() {
    setEditingAdminSpecialName(null);
    setEditReturnSpecialName(null);
    setMeetingMinutesEditMode(false);
    setSpecialNameInput('');
    setSpecialDescInput('');
    setSpecialPartyInput([]);
    setSpecialPartyQuery('');
    setSpecialStatusInput('\u5904\u7406\u4E2D');
    setSpecialStartDateInput(new Date().toISOString().split('T')[0]);
    setSpecialEndDateInput('');
    setSpecialAttachmentsInput([]);
    setSelectedSpecialAffairIds([]);
    setShowSpecialPartySuggestions(false);
    setSpecialDetailFields({});
    setMeetingStartTimeInput('');
    setMeetingEndTimeInput('');
    richTextDraftRef.current = {};
  };
  var renderWizardShell = function renderWizardShell(title, subtitle, children, onBack) {
    return /*#__PURE__*/React.createElement("div", {
      className: "w-full max-w-[1224px] mx-auto px-2 -mt-10 pb-16 animate-scaleUp"
    }, /*#__PURE__*/React.createElement("header", {
      className: "min-h-[72px] pt-2 flex items-center justify-between border-b border-[#D2D2D7] px-2",
      style: { backgroundColor: "rgba(245, 245, 247, 0.4)", boxShadow: "0 0 0 100vmax rgba(245, 245, 247, 0.4)", clipPath: "inset(0 -100vmax)" }
    }, /*#__PURE__*/React.createElement("h1", {
      className: "text-[18px] font-extrabold leading-6 tracking-[-0.015em] text-[#1D1D1F]"
    }, title), /*#__PURE__*/React.createElement("button", {
      type: "button",
      onClick: onBack || function () { return handleSelectCategory(null); },
      className: "rounded-full bg-[#0071E3] px-4 py-1 text-[12px] font-normal text-white hover:bg-[#0066CC] transition-colors"
    }, "\u8FD4\u56DE")), /*#__PURE__*/React.createElement("div", {
      className: "pt-10"
    }, subtitle && /*#__PURE__*/React.createElement("h2", {
      className: "mb-5 text-[18px] font-semibold tracking-[-0.02em] text-[#1D1D1F]"
    }, subtitle), children));
  };
  var renderWizardOptions = function renderWizardOptions(options, value, onSelect) {
    return /*#__PURE__*/React.createElement("div", {
      className: "grid grid-cols-1 md:grid-cols-2 gap-4"
    }, options.map(function (option) {
      var selected = option === value;
      return /*#__PURE__*/React.createElement("button", {
        key: option,
        type: "button",
        onClick: function onClick() { return onSelect(option); },
        className: "h-[68px] rounded-[12px] border px-5 text-left text-[16px] font-normal transition-all " + (selected ? "border-[#F28B00] bg-[#FFF8E7] shadow-[0_10px_28px_rgba(242,139,0,0.12)] ring-2 ring-[#FFB000]/25" : "border-[#D2D2D7] bg-white hover:bg-[#F5F5F7]/70")
      }, option);
    }));
  };
  var cleanAiText = function cleanAiText(value) {
    return String(value || '').trim();
  };
  var aiIncludesAny = function aiIncludesAny(text, words) {
    var source = String(text || '');
    return (words || []).some(function (word) { return source.indexOf(word) >= 0; });
  };
  var normalizeAiList = function normalizeAiList(value) {
    if (Array.isArray(value)) return value.map(function (item) { return cleanAiText(item); }).filter(Boolean);
    return cleanAiText(value).split(/[\u3001,\uFF0C;\uFF1B\/\n]/).map(function (item) { return item.trim(); }).filter(Boolean);
  };
  var normalizeAiDate = function normalizeAiDate(value) {
    var text = cleanAiText(value);
    var match = text.match(/(20\d{2})[-/.\u5E74](\d{1,2})[-/.\u6708](\d{1,2})/);
    if (match) return match[1] + '-' + String(match[2]).padStart(2, '0') + '-' + String(match[3]).padStart(2, '0');
    match = text.match(/(?:^|[^\d])(\d{1,2})\s*\u6708\s*(\d{1,2})\s*(?:\u65E5|\u53F7)?/);
    if (match) return String(new Date().getFullYear()) + '-' + String(match[1]).padStart(2, '0') + '-' + String(match[2]).padStart(2, '0');
    match = text.match(/(?:^|[^\d])(\d{1,2})[/.](\d{1,2})(?:$|[^\d])/);
    if (match) return String(new Date().getFullYear()) + '-' + String(match[1]).padStart(2, '0') + '-' + String(match[2]).padStart(2, '0');
    return '';
  };
  var normalizeAiTime = function normalizeAiTime(value) {
    var match = cleanAiText(value).match(/(\d{1,2})[:\uFF1A](\d{2})/);
    return match ? String(match[1]).padStart(2, '0') + ':' + match[2] : '';
  };
  var pickAiField = function pickAiField() {
    for (var _len2 = arguments.length, values = new Array(_len2), _key2 = 0; _key2 < _len2; _key2++) values[_key2] = arguments[_key2];
    for (var i = 0; i < values.length; i += 1) {
      var value = values[i];
      if (Array.isArray(value) && value.length > 0) return value.join('\u3001');
      var text = cleanAiText(value);
      if (text) return text;
    }
    return '';
  };
  var extractAiLineValue = function extractAiLineValue(text, labels) {
    var lines = String(text || '').split(/\r?\n/);
    for (var i = 0; i < lines.length; i += 1) {
      var line = lines[i].trim();
      for (var j = 0; j < labels.length; j += 1) {
        var label = labels[j];
        var re = new RegExp('^\\s*' + label + '\\s*[:\\uFF1A-]\\s*(.+)$', 'i');
        var match = line.match(re);
        if (match && match[1]) return match[1].trim();
      }
    }
    return '';
  };
  var guessAiTitle = function guessAiTitle(text, fallback) {
    var direct = extractAiLineValue(text, ['\u4F1A\u8BAE\u4E3B\u9898', '\u9700\u6C42\u6807\u9898', 'Bug\u6807\u9898', 'bug\u6807\u9898', '\u7248\u672C\u53F7', '\u4E13\u9879\u540D', '\u4E8B\u52A1\u6807\u9898', '\u6807\u9898']);
    if (direct) return direct;
    var lines = String(text || '').split(/\r?\n/).map(function (line) { return line.trim(); }).filter(Boolean);
    var first = lines.find(function (line) { return !/^[-*\u2022\[]/.test(line) && line.length > 2; }) || lines[0] || fallback || '';
    first = first.replace(/^[\u4E00\u4E8C\u4E09\u56DB\u4E94\u516D\u4E03\u516B\u4E5D\u5341\d]+[\u3001.\uFF0E]\s*/, '').trim();
    return first.length > 42 ? first.slice(0, 42) + '...' : first;
  };
  var extractAiDateAroundLabels = function extractAiDateAroundLabels(text, labels) {
    var lines = String(text || '').split(/\r?\n/);
    for (var i = 0; i < lines.length; i += 1) {
      var line = lines[i].trim();
      if (!line) continue;
      for (var j = 0; j < labels.length; j += 1) {
        if (line.indexOf(labels[j]) >= 0) {
          var date = normalizeAiDate(line);
          if (date) return date;
        }
      }
    }
    return '';
  };
  var guessAiAffairStatus = function guessAiAffairStatus(text, fallback) {
    var source = cleanAiText(text);
    if (/取消|已取消/.test(source)) return '取消';
    if (/处理完毕|已完成|完成|结束/.test(source)) return '处理完毕';
    if (/待开始|等待|未开始/.test(source)) return '等待处理';
    if (/进行中|处理中|推进中|目前进行中/.test(source)) return '处理中';
    return fallback || '处理中';
  };
  var isExplicitDailyAffairRequest = function isExplicitDailyAffairRequest(text) {
    var source = cleanAiText(text);
    return /(日常事务|具体事务|普通事务|事务记录)/.test(source) && /(录入|记录|创建|新增|新建|增加|添加|加一个|加一条|保存|需要|我要|帮我)/.test(source);
  };
  var guessAiAffairTitle = function guessAiAffairTitle(text, fallback) {
    var direct = extractAiLineValue(text, ['事务标题', '标题']);
    if (direct) return direct;
    var source = String(text || '');
    var about = source.match(/(?:是关于|关于)\s*([^\n，,。；;]+)/);
    if (about && about[1]) return about[1].trim().slice(0, 42);
    var lines = source.split(/\r?\n/).map(function (line) { return line.trim(); }).filter(Boolean);
    var first = lines.find(function (line) {
      var compact = line.replace(/\s+/g, '');
      if (/^(不是啊?|不对|我是需要|我需要|需要|请|帮我|麻烦).*(日常事务|具体事务|事务)/.test(compact)) return false;
      if (/^(申请背景|申请内容|背景|内容)[:：]?$/.test(compact)) return false;
      if (/^(开始时间|开始日期|截止时间|结束时间|当前状态|状态)/.test(compact)) return false;
      return !/^[-*•\[]/.test(line) && line.length > 2;
    }) || fallback || '';
    first = first.replace(/^是关于\s*/, '').replace(/^[\u4E00\u4E8C\u4E09\u56DB\u4E94\u516D\u4E03\u516B\u4E5D\u5341\d]+[、.．]\s*/, '').trim();
    return first.length > 42 ? first.slice(0, 42) + '...' : first;
  };
  var cleanAiAffairContent = function cleanAiAffairContent(text) {
    var lines = String(text || '').split(/\r?\n/);
    var cleaned = [];
    lines.forEach(function (line) {
      var raw = String(line || '').trim();
      var compact = raw.replace(/\s+/g, '');
      if (!raw) {
        if (cleaned.length > 0 && cleaned[cleaned.length - 1] !== '') cleaned.push('');
        return;
      }
      if (/^(不是啊?|不是|不对)$/.test(compact)) return;
      if (/^(我是需要|我需要|需要|请|帮我|麻烦).*(增加|新增|创建|添加|录入).*(日常事务|具体事务|事务)/.test(compact)) return;
      if (/^(增加|新增|创建|添加|录入)(一个|一条)?(日常事务|具体事务|事务)/.test(compact)) return;
      if (/^是关于/.test(raw)) return;
      if (/(开始时间|开始日期|起始时间|截止时间|结束时间|当前状态|状态|目前).*(20\d{2}|\d{1,2}\s*月\s*\d{1,2}|\d{1,2}[/.]\d{1,2}|进行中|处理中|待开始|已完成|完成|取消)/.test(raw)) return;
      cleaned.push(line);
    });
    return cleaned.join('\n').replace(/\n{3,}/g, '\n\n').trim();
  };
  var buildLocalAffairDraft = function buildLocalAffairDraft(text) {
    var source = String(text || '');
    var startDate = extractAiDateAroundLabels(source, ['开始时间', '开始日期', '起始时间']) || normalizeAiDate(extractAiLineValue(source, ['开始时间', '开始日期', '起始时间']));
    var endDate = extractAiDateAroundLabels(source, ['截止时间', '截止日期', '结束时间', '结束日期', '完成时间']);
    var content = cleanAiAffairContent(source);
    return { force_category: 'affair', category: '日常事务', record_type: '事务', type: '日常事务', title: guessAiAffairTitle(source, '未命名事务'), summary: content || source, raw_text: source, original_source: source, start_date: startDate, received_date: startDate, expected_launch_date: endDate, end_date: endDate, status: guessAiAffairStatus(source, '处理中') };
  };
  var guessAiSystem = function guessAiSystem(draft, text) {
    var source = [draft && draft.system, text].join(' ');
    if (aiIncludesAny(source, ['\u667A\u94FE', '\u667A\u80FD'])) return '\u667A\u94FE\u5E73\u53F0';
    if (aiIncludesAny(source, ['\u6280\u672F', '\u67B6\u6784', '\u5F00\u53D1', '\u7814\u53D1'])) return '\u6280\u672F\u4E2D\u53F0';
    return '\u4E1A\u52A1\u4E2D\u53F0';
  };
  var guessAiPriority = function guessAiPriority(value, text) {
    var match = [value, text].join(' ').match(/P[0-3]/i);
    return match ? match[0].toUpperCase() : 'P1';
  };
  var guessAiRecordType = function guessAiRecordType(draft, text) {
    var source = [draft && draft.record_type, draft && draft.category, text].join(' ');
    if (/bug|Bug/.test(source) || aiIncludesAny(source, ['\u7F3A\u9677', '\u62A5\u9519', '\u5F02\u5E38'])) return 'Bug';
    if (aiIncludesAny(source, ['\u4F18\u5316', '\u6539\u9020'])) return '\u4F18\u5316\u6539\u9020';
    if (aiIncludesAny(source, ['\u4E1A\u52A1\u5BF9\u63A5'])) return '\u4E1A\u52A1\u5BF9\u63A5';
    return '\u9700\u6C42';
  };
  var buildLocalAiDraft = function buildLocalAiDraft(text) {
    var source = String(text || '');
    if (isExplicitDailyAffairRequest(source)) return buildLocalAffairDraft(source);
    var attendees = extractAiLineValue(source, ['\u53C2\u4F1A\u4EBA', '\u53C2\u4F1A\u4EBA\u5458', '\u53C2\u4E0E\u4EBA']);
    if (aiIncludesAny(source, ['\u4F1A\u8BAE', '\u7EAA\u8981', '\u53C2\u4F1A\u4EBA', '\u4F1A\u8BAE\u7ED3\u8BBA', '\u540E\u7EED\u5F85\u529E'])) {
      return { category: '\u4E13\u9879', record_type: '会议沟通', title: guessAiTitle(source, '未命名会议'), meeting_topic: guessAiTitle(source, '未命名会议'), attendees: attendees, meeting_background: extractAiLineValue(source, ['\u4F1A\u8BAE\u80CC\u666F', '\u80CC\u666F']), meeting_minutes: source, meeting_conclusion: extractAiLineValue(source, ['\u4F1A\u8BAE\u7ED3\u8BBA', '\u7ED3\u8BBA']), follow_up_todos: extractAiLineValue(source, ['\u540E\u7EED\u5F85\u529E\u4E8B\u9879', '\u540E\u7EED\u5F85\u529E', '\u5F85\u529E']), raw_text: source };
    }
    if (aiIncludesAny(source, ['\u7248\u672C', '\u53D1\u7248', '\u4E0A\u7EBF', '\u8FED\u4EE3'])) {
      return { category: '\u7248\u672C', record_type: '\u9700\u6C42\u7248\u672C', system: guessAiSystem({}, source), version_no: extractAiLineValue(source, ['\u7248\u672C\u53F7', '\u7248\u672C']) || (source.match(/V\s*\d+(?:\.\d+)*/i) || [''])[0], summary: source, expected_launch_date: normalizeAiDate(source), raw_text: source };
    }
    if (aiIncludesAny(source, ['\u4E13\u9879', '\u5206\u6B65', '\u529E\u7406'])) {
      return { category: '\u4E13\u9879', record_type: aiIncludesAny(source, ['\u6C9F\u901A']) ? '\u4E8B\u52A1\u6C9F\u901A' : '\u5206\u6B65\u4E8B\u52A1\u529E\u7406', title: guessAiTitle(source, '\u672A\u547D\u540D\u4E13\u9879'), summary: source, raw_text: source };
    }
    if (/bug|Bug/.test(source) || aiIncludesAny(source, ['\u9700\u6C42', '\u7F3A\u9677', '\u4F18\u5316', '\u6539\u9020'])) {
      return { category: '\u9700\u6C42/Bug', record_type: guessAiRecordType({}, source), system: guessAiSystem({}, source), priority: guessAiPriority('', source), title: guessAiTitle(source, '\u672A\u547D\u540D\u9700\u6C42'), summary: source, raw_text: source };
    }
    return buildLocalAffairDraft(source);
  };
  var getAiDraftPayload = function getAiDraftPayload(result, text) {
    var draft = result && result.draft ? result.draft : result || {};
    if (!draft || typeof draft !== 'object' || draft.raw && Object.keys(draft).length <= 1) return buildLocalAiDraft(text);
    if (isExplicitDailyAffairRequest(text)) return _objectSpread(_objectSpread({}, draft), buildLocalAffairDraft(text));
    return draft;
  };
  var getLastAiDraftContext = function getLastAiDraftContext() {
    var messages = aiChatMessages || [];
    for (var i = messages.length - 1; i >= 0; i -= 1) {
      var message = messages[i];
      if (message && message.kind === 'draft' && message.draft) return message;
    }
    return null;
  };
  var getAiCorrectionTargetText = function getAiCorrectionTargetText(text) {
    var raw = String(text || '').trim();
    var match = raw.match(/(?:应该是|应该为|应为|改成|改为|换成|就是)\s*([^，,。；;]+)$/);
    if (match && match[1]) return match[1].trim();
    match = raw.match(/不是[^，,。；;]*[，,。；;]\s*([^，,。；;]+)$/);
    if (match && match[1]) return match[1].trim();
    match = raw.match(/不是[\s\S]+?(?:而是|才是|是)\s*([^，,。；;\s]+)$/);
    if (match && match[1]) return match[1].trim();
    return raw;
  };
  var parseAiCorrectionCategory = function parseAiCorrectionCategory(text) {
    var target = getAiCorrectionTargetText(text);
    if (/会议|纪要|沟通/.test(target)) return { force: 'meeting', category: '专项', record_type: '会议沟通', label: '会议沟通' };
    if (/日常事务|具体事务|普通事务|事务记录/.test(target)) return { force: 'affair', category: '日常事务', record_type: '事务', label: '日常事务' };
    if (/需求版本|版本/.test(target)) return { force: 'version', category: '版本', record_type: '需求版本', label: '需求版本' };
    if (/bug|Bug|缺陷/.test(target)) return { force: 'demand', category: '需求/Bug', record_type: 'Bug', label: 'Bug' };
    if (/需求|优化|改造|业务对接/.test(target)) return { force: 'demand', category: '需求/Bug', record_type: guessAiRecordType({}, target), label: guessAiRecordType({}, target) };
    if (/专项|分步|分布|办理/.test(target)) return { force: 'special', category: '专项', record_type: /沟通/.test(target) ? '事务沟通' : '分步事务办理', label: /沟通/.test(target) ? '事务沟通' : '分步事务办理' };
    if (/事务/.test(target)) return { force: 'affair', category: '日常事务', record_type: '事务', label: '日常事务' };
    return null;
  };
  var shouldTreatAsAiDraftCorrection = function shouldTreatAsAiDraftCorrection(text) {
    return !!(getLastAiDraftContext() && /(不是|不对|错了|识别错|应该是|应该为|应为|改成|改为|换成|就是)/.test(text || '') && parseAiCorrectionCategory(text));
  };
  var buildCorrectedAiDraft = function buildCorrectedAiDraft(context, correctionText) {
    var target = parseAiCorrectionCategory(correctionText);
    if (!context || !context.draft || !target) return null;
    var previousDraft = context.draft || {};
    var source = context.source || previousDraft.original_source || previousDraft.raw_text || previousDraft.summary || previousDraft.notes || '';
    var corrected = _objectSpread(_objectSpread({}, previousDraft), {}, {
      force_category: target.force,
      category: target.category,
      record_type: target.record_type,
      type: target.record_type,
      original_source: source,
      raw_text: source,
      summary: source || previousDraft.summary || previousDraft.notes,
      title: previousDraft.title || previousDraft.meeting_topic || previousDraft.version_no || guessAiTitle(source, '未命名记录')
    });
    if (target.force === 'affair') {
      corrected.record_type = '事务';
      corrected.type = '日常事务';
      corrected.category = '日常事务';
    }
    if (target.force === 'meeting') {
      corrected.meeting_topic = corrected.title;
      corrected.meeting_minutes = previousDraft.meeting_minutes || previousDraft.summary || source;
    }
    if (target.force === 'version') {
      corrected.version_no = previousDraft.version_no || extractAiLineValue(source, ['版本号', '版本']) || corrected.title;
    }
    if (target.force === 'demand') {
      corrected.system = previousDraft.system || guessAiSystem(previousDraft, source);
      corrected.priority = previousDraft.priority || guessAiPriority('', source);
      corrected.demand_type = target.record_type;
    }
    return { draft: corrected, source: source, label: target.label };
  };
  var applyAiDraftToForm = function applyAiDraftToForm(draft, sourceText, usedFallback) {
    draft = draft || buildLocalAiDraft(sourceText);
    var source = String(sourceText || draft.raw_text || draft.notes || draft.summary || '');
    var categoryText = [draft.category, draft.record_type, draft.type].join(' ');
    var forceCategory = draft.force_category || '';
    var title = pickAiField(draft.title, draft.meeting_topic, draft.version_no, guessAiTitle(source, '\u672A\u547D\u540D\u8BB0\u5F55'));
    var summary = pickAiField(draft.summary, draft.notes, draft.raw_text, source);
    setCurrentTab('input');
    setActiveItemPage(null);
    setActiveSpecialPage(null);
    setActiveVersionPage(null);
    setActiveVersionManageSystem(null);
    setActiveSpecialManage(false);
    setPreviewItem(null);
    setDetailItem(null);
    setMatchedItemId(null);
    setEditReturnItem(null);
    setEditReturnSpecialName(null);
    setMeetingMinutesEditMode(false);
    setInputAttachments([]);
    setAiDraft(draft);
    if (forceCategory === 'meeting' || !forceCategory && aiIncludesAny(categoryText + ' ' + source, ['\u4F1A\u8BAE', '\u7EAA\u8981'])) {
      resetSpecialCreateForm();
      var attendees = normalizeAiList(pickAiField(draft.attendees, draft.associated_party, draft.owner, draft.business_side));
      var meetingDate = normalizeAiDate(pickAiField(draft.meeting_time, draft.received_date, source));
      var timeText = pickAiField(draft.meeting_start_time, draft.meeting_time, source);
      var timeMatches = String(pickAiField(draft.meeting_time, source)).match(/\d{1,2}[:?]\d{2}/g) || [];
      setVersionSpecialWizardSpecialType('\u4F1A\u8BAE\u6C9F\u901A');
      setSpecialNameInput(pickAiField(draft.meeting_topic, draft.title, title, '未命名会议'));
      setSpecialDescInput(pickAiField(draft.meeting_background, draft.background, draft.description));
      setSpecialPartyInput(attendees);
      setSpecialStatusInput(draft.status || '\u5904\u7406\u4E2D');
      if (meetingDate) setSpecialStartDateInput(meetingDate);
      setMeetingStartTimeInput(normalizeAiTime(timeText) || (timeMatches[0] ? normalizeAiTime(timeMatches[0]) : ''));
      setMeetingEndTimeInput(draft.meeting_end_time ? normalizeAiTime(draft.meeting_end_time) : timeMatches[1] ? normalizeAiTime(timeMatches[1]) : '');
      setSpecialDetailFields({ meeting_minutes: pickAiField(draft.meeting_minutes, draft.content, summary, source), meeting_conclusion: pickAiField(draft.meeting_conclusion, draft.conclusion), follow_up_todos: pickAiField(draft.follow_up_todos, draft.todos, draft.todo) });
      setSelectedInputCategory('\u884C\u653F');
      setAdminCreateMode('special');
      setAiPrompt('');
      setAiMessage(usedFallback ? 'AI 接口暂不可用，已先用本地规则打开会议录入页。' : '已解析完成，已打开会议录入页。');
      return;
    }
    if (forceCategory === 'version' || !forceCategory && aiIncludesAny(categoryText, ['\u7248\u672C', '\u9700\u6C42\u7248\u672C'])) {
      var versionSystem = guessAiSystem(draft, source);
      resetVersionFields();
      setVersionSpecialWizardType('\u9700\u6C42\u7248\u672C');
      setVersionSpecialWizardSystem(versionSystem);
      setVersionSpecialWizardSpecialType('');
      setVersionSpecialWizardLoading(false);
      setVersionSpecialWizardFormReady(true);
      setVersionFields(_objectSpread(_objectSpread({}, createEmptyVersionFields()), {}, { version_no: pickAiField(draft.version_no, title), status: draft.status || '\u89C4\u5212\u4E2D', iteration_content: summary || source, planned_launch_time: normalizeAiDate(pickAiField(draft.planned_launch_time, draft.expected_launch_date, source)), review_time: normalizeAiDate(draft.review_time), dev_start_time: normalizeAiDate(draft.dev_start_time), dev_test_time: normalizeAiDate(draft.dev_test_time), sit_test_time: normalizeAiDate(draft.sit_test_time), uat_test_time: normalizeAiDate(draft.uat_test_time), actual_launch_time: normalizeAiDate(draft.actual_launch_time) }));
      setSelectedInputCategory('__versionSpecialWizard');
      setAdminCreateMode(null);
      setAiPrompt('');
      setAiMessage(usedFallback ? '\u0041\u0049 \u63A5\u53E3\u6682\u4E0D\u53EF\u7528\uFF0C\u5DF2\u5148\u7528\u672C\u5730\u89C4\u5219\u6253\u5F00\u7248\u672C\u5F55\u5165\u9875\u3002' : '\u5DF2\u89E3\u6790\u5B8C\u6210\uFF0C\u5DF2\u6253\u5F00\u7248\u672C\u5F55\u5165\u9875\u3002');
      return;
    }
    if (forceCategory === 'demand' || !forceCategory && (aiIncludesAny(categoryText + ' ' + source, ['\u9700\u6C42', '\u4F18\u5316', '\u6539\u9020', '\u4E1A\u52A1\u5BF9\u63A5']) || /bug|Bug/.test(categoryText + ' ' + source))) {
      var system = guessAiSystem(draft, source);
      var recordType = guessAiRecordType(draft, source);
      var priority = guessAiPriority(draft.priority, source);
      resetDemandFields();
      setDemandWizardSystem(system);
      setDemandWizardType(recordType);
      setDemandWizardPriority(priority);
      setDemandFields(_objectSpread(_objectSpread({}, createEmptyDemandFields()), {}, { system: system, record_type: recordType, demand_type: recordType, priority: priority, status: draft.status || '\u89C4\u5212\u4E2D', business_side: pickAiField(draft.business_side, draft.owner, draft.associated_party), owner: '', received_date: normalizeAiDate(draft.received_date), expected_launch_date: normalizeAiDate(pickAiField(draft.expected_launch_date, draft.planned_launch_time, source)) }));
      setInputTitle(title || '\u672A\u547D\u540D\u9700\u6C42');
      setInputLog(summary || source);
      setInputParty([]);
      setInputSpecial([]);
      setInputDate(new Date().toISOString().split('T')[0]);
      setSelectedInputCategory(system);
      setDemandWizardLoading(false);
      setDemandWizardFormReady(false);
      setAdminCreateMode(null);
      setAiPrompt('');
      setAiMessage(usedFallback ? '\u0041\u0049 \u63A5\u53E3\u6682\u4E0D\u53EF\u7528\uFF0C\u5DF2\u5148\u7528\u672C\u5730\u89C4\u5219\u6253\u5F00\u9700\u6C42/Bug\u5F55\u5165\u9875\u3002' : '\u5DF2\u89E3\u6790\u5B8C\u6210\uFF0C\u5DF2\u6253\u5F00\u9700\u6C42/Bug\u5F55\u5165\u9875\u3002');
      return;
    }
    if (forceCategory === 'special' || !forceCategory && aiIncludesAny(categoryText + ' ' + source, ['\u4E13\u9879', '\u5206\u6B65', '\u529E\u7406', '\u4E8B\u52A1\u6C9F\u901A'])) {
      resetSpecialCreateForm();
      var specialKind = aiIncludesAny(categoryText + ' ' + source, ['\u6C9F\u901A']) ? '\u4E8B\u52A1\u6C9F\u901A' : '\u5206\u6B65\u4E8B\u52A1\u529E\u7406';
      setVersionSpecialWizardSpecialType(specialKind);
      setSpecialNameInput(title || '\u672A\u547D\u540D\u4E13\u9879');
      setSpecialDescInput(summary || source);
      setSpecialPartyInput(normalizeAiList(pickAiField(draft.associated_party, draft.business_side, draft.owner)));
      setSpecialStatusInput(draft.status || '\u5904\u7406\u4E2D');
      setSpecialDetailFields(specialKind === '\u5206\u6B65\u4E8B\u52A1\u529E\u7406' ? { step_special_class: '\u4E8B\u52A1\u7C7B\u4E13\u9879', certificate_items: [] } : {});
      setSelectedInputCategory('\u884C\u653F');
      setAdminCreateMode('special');
      setAiPrompt('');
      setAiMessage(usedFallback ? '\u0041\u0049 \u63A5\u53E3\u6682\u4E0D\u53EF\u7528\uFF0C\u5DF2\u5148\u7528\u672C\u5730\u89C4\u5219\u6253\u5F00\u4E13\u9879\u5F55\u5165\u9875\u3002' : '\u5DF2\u89E3\u6790\u5B8C\u6210\uFF0C\u5DF2\u6253\u5F00\u4E13\u9879\u5F55\u5165\u9875\u3002');
      return;
    }
    var affairLocalDraft = buildLocalAffairDraft(source);
    var affairTitle = affairLocalDraft.title || title || '\u672A\u547D\u540D\u4E8B\u52A1';
    var affairContent = cleanAiAffairContent(summary || source) || affairLocalDraft.summary || summary || source;
    var affairStartDate = normalizeAiDate(pickAiField(draft.start_date, draft.received_date, affairLocalDraft.start_date)) || extractAiDateAroundLabels(source, ['开始时间', '开始日期', '起始时间']) || new Date().toISOString().split('T')[0];
    var affairEndDate = normalizeAiDate(pickAiField(draft.end_date, draft.expected_launch_date, affairLocalDraft.end_date)) || extractAiDateAroundLabels(source, ['截止时间', '截止日期', '结束时间', '结束日期', '完成时间']);
    var affairStatus = guessAiAffairStatus(pickAiField(draft.status, affairLocalDraft.status, source), '处理中');
    setSelectedInputCategory('\u884C\u653F');
    setAdminCreateMode('affair');
    setInputTitle(affairTitle);
    setInputLog(affairContent);
    setInputParty(normalizeAiList(pickAiField(draft.associated_party, draft.business_side, draft.owner)));
    setInputSpecial(normalizeAiList(draft.special));
    setInputDate(new Date().toISOString().split('T')[0]);
    setAdminAffairStartDateInput(affairStartDate);
    setAdminAffairStartTimeInput(normalizeAiTime(pickAiField(draft.start_time, source)));
    setAdminAffairEndDateInput(affairEndDate);
    window.setTimeout(function () {
      var statusEl = document.getElementById('admin-affair-status-input');
      if (statusEl) statusEl.value = affairStatus;
    }, 0);
    setAiPrompt('');
    setAiMessage(usedFallback ? '\u0041\u0049 \u63A5\u53E3\u6682\u4E0D\u53EF\u7528\uFF0C\u5DF2\u5148\u7528\u672C\u5730\u89C4\u5219\u6253\u5F00\u65E5\u5E38\u4E8B\u52A1\u5F55\u5165\u9875\u3002' : '\u5DF2\u89E3\u6790\u5B8C\u6210\uFF0C\u5DF2\u6253\u5F00\u65E5\u5E38\u4E8B\u52A1\u5F55\u5165\u9875\u3002');
  };
  var createAndApplyAiDraft = function createAndApplyAiDraft() {
    var text = cleanAiText(aiPrompt);
    if (!text) {
      setAiMessage('\u8BF7\u5148\u7C98\u8D34\u9700\u8981\u89E3\u6790\u7684\u5185\u5BB9\u3002');
      return;
    }
    setAiBusy(true);
    setAiMessage('');
    var request = desktopApi && desktopApi.createAiDraft ? desktopApi.createAiDraft(text) : Promise.reject(new Error('AI local service unavailable'));
    request.then(function (result) {
      applyAiDraftToForm(getAiDraftPayload(result, text), text, false);
    }).catch(function (err) {
      console.error('AI draft create failed', err);
      applyAiDraftToForm(buildLocalAiDraft(text), text, true);
    }).finally(function () {
      setAiBusy(false);
    });
  };
  var getAiMessageId = function getAiMessageId(prefix) {
    return (prefix || 'ai') + '-' + Date.now() + '-' + Math.random().toString(16).slice(2);
  };
  var pushAiChatMessage = function pushAiChatMessage(message) {
    setAiChatMessages(function (prev) {
      return [].concat(_toConsumableArray(prev || []), [_objectSpread({ id: getAiMessageId(message && message.role || 'assistant') }, message || {})]);
    });
  };
  var isFinalWorkStatus = function isFinalWorkStatus(status) {
    return ['处理完毕', '已完成', '取消', '已取消', '已上线', '关闭'].includes(status || '');
  };
  var getAiDateValue = function getAiDateValue(value) {
    var text = String(value || '').trim();
    if (!text) return null;
    var normalized = text.indexOf('T') >= 0 ? text.slice(0, 10) : text.slice(0, 10);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(normalized)) return null;
    var date = new Date(normalized + 'T00:00:00');
    return isNaN(date.getTime()) ? null : date;
  };
  var formatAiDate = function formatAiDate(date) {
    if (!date) return '';
    return date.toISOString().slice(0, 10);
  };
  var getWeekRange = function getWeekRange(offset) {
    var today = new Date();
    today.setHours(0, 0, 0, 0);
    var day = today.getDay() || 7;
    var start = new Date(today);
    start.setDate(today.getDate() - day + 1 + (offset || 0) * 7);
    var end = new Date(start);
    end.setDate(start.getDate() + 6);
    end.setHours(23, 59, 59, 999);
    return { start: start, end: end };
  };
  var isDateInRange = function isDateInRange(value, range) {
    var date = getAiDateValue(value);
    return !!(date && range && date >= range.start && date <= range.end);
  };
  var parseAiNumberText = function parseAiNumberText(text) {
    var value = String(text || '').trim();
    if (/^\d+$/.test(value)) return Number(value);
    var map = { 一: 1, 二: 2, 两: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 十: 10 };
    return map[value] || 1;
  };
  var parseAiFlexibleDate = function parseAiFlexibleDate(text) {
    var raw = String(text || '').trim();
    var full = raw.match(/(\d{4})[年\-\/\.](\d{1,2})[月\-\/\.](\d{1,2})/);
    if (full) {
      var fullDate = new Date(Number(full[1]), Number(full[2]) - 1, Number(full[3]));
      return isNaN(fullDate.getTime()) ? null : fullDate;
    }
    var short = raw.match(/(\d{1,2})月(\d{1,2})日?/);
    if (short) {
      var currentYear = new Date().getFullYear();
      var shortDate = new Date(currentYear, Number(short[1]) - 1, Number(short[2]));
      return isNaN(shortDate.getTime()) ? null : shortDate;
    }
    return null;
  };
  var normalizeAiSummaryRange = function normalizeAiSummaryRange(start, end, label) {
    if (!start || isNaN(start.getTime())) start = new Date();
    if (!end || isNaN(end.getTime())) end = new Date();
    start = new Date(start.getFullYear(), start.getMonth(), start.getDate(), 0, 0, 0, 0);
    end = new Date(end.getFullYear(), end.getMonth(), end.getDate(), 23, 59, 59, 999);
    if (start > end) {
      var tmp = start;
      start = end;
      end = tmp;
      end.setHours(23, 59, 59, 999);
    }
    return { start: start, end: end, label: label || formatAiDate(start) + ' ~ ' + formatAiDate(end) };
  };
  var parseAiCompletedWorkRange = function parseAiCompletedWorkRange(text) {
    var raw = String(text || '');
    var today = new Date();
    today.setHours(0, 0, 0, 0);
    var dateMatches = raw.match(/\d{4}[年\-\/\.]\d{1,2}[月\-\/\.]\d{1,2}|\d{1,2}月\d{1,2}日?/g);
    if (dateMatches && dateMatches.length >= 2) {
      return normalizeAiSummaryRange(parseAiFlexibleDate(dateMatches[0]), parseAiFlexibleDate(dateMatches[1]), '指定时间区间');
    }
    if (/本周/.test(raw)) return _objectSpread(_objectSpread({}, getWeekRange(0)), {}, { label: '本周' });
    if (/本月/.test(raw)) return normalizeAiSummaryRange(new Date(today.getFullYear(), today.getMonth(), 1), today, '本月');
    var monthMatch = raw.match(/(?:过去|最近|近)\s*(\d+|一|二|两|三|四|五|六|七|八|九|十)?\s*个?月/);
    if (monthMatch) {
      var months = Math.max(1, parseAiNumberText(monthMatch[1] || '1'));
      var monthStart = new Date(today);
      monthStart.setMonth(today.getMonth() - months);
      return normalizeAiSummaryRange(monthStart, today, '过去' + months + '个月');
    }
    var dayMatch = raw.match(/(?:过去|最近|近)\s*(\d+|一|二|两|三|四|五|六|七|八|九|十)?\s*(?:天|日|周|星期)/);
    if (dayMatch) {
      var unitText = dayMatch[0];
      var count = Math.max(1, parseAiNumberText(dayMatch[1] || '1'));
      var days = /周|星期/.test(unitText) ? count * 7 : count;
      var dayStart = new Date(today);
      dayStart.setDate(today.getDate() - days + 1);
      return normalizeAiSummaryRange(dayStart, today, '过去' + days + '天');
    }
    return _objectSpread(_objectSpread({}, getWeekRange(0)), {}, { label: '本周' });
  };
  var getAiWorkSystem = function getAiWorkSystem(record) {
    if (!record) return '其他事务';
    if (record.system) return normalizeDemandCategory(record.system);
    if (record.tags && isDemandCategory(record.tags)) return normalizeDemandCategory(record.tags);
    if (record.tags === '行政' || record.special_type) return '其他事务';
    return normalizeDemandCategory(record.tags || '其他事务');
  };
  var getAiCompletionDate = function getAiCompletionDate(record) {
    if (!record) return '';
    var fields = record.fields || record.demand_fields || {};
    return fields.actual_launch_time || record.end_date || record.updated_at || record.created_at || fields.expected_launch_date || fields.planned_launch_time || '';
  };
  var isAiCompletedRecord = function isAiCompletedRecord(record, type) {
    var status = record && (record.status || record.fields && record.fields.status || record.demand_fields && record.demand_fields.status) || '';
    if (type === 'meeting') return true;
    if (type === 'version') return status === '已上线' || !!(record && record.fields && record.fields.actual_launch_time);
    return ['处理完毕', '已完成', '已上线', '关闭'].includes(status || '');
  };
  var getAiValuePoint = function getAiValuePoint(title, type) {
    var text = String(title || '');
    if (/权限|认证|实名|登录|登陆|账号|账户|注册|邀请/.test(text)) return '提升账号、权限与合规能力，降低用户使用和运营处理成本';
    if (/首页|页面|优化|体验|小程序|PC|展示|昵称/.test(text)) return '优化用户体验与前端交互，提升系统易用性';
    if (/计费|消耗|流水|服务包|开通|订阅|租户/.test(text)) return '完善商业化和租户服务能力，提升业务自动化水平';
    if (/公共组件|组件|复用|平台|能力/.test(text)) return '沉淀平台公共能力，提升后续需求交付效率';
    if (type === 'version') return '推进版本交付闭环，保障业务能力按计划上线';
    if (type === 'meeting') return '完成关键沟通对齐，推动问题闭环和后续执行';
    if (type === 'affair') return '完成日常事务推进，保障跨团队协作顺畅';
    return '支撑业务流程优化，提升系统能力和协作效率';
  };
  var createLocalDemandValueDraft = function createLocalDemandValueDraft(payload) {
    var title = String(payload && payload.title || "").trim();
    var summary = String(payload && payload.summary || "").trim();
    var system = String(payload && payload.system || "").trim();
    var businessSide = String(payload && payload.business_side || "").trim();
    var text = title + " " + summary;
    var subject = title ? "《" + title + "》" : "该需求";
    var prefix = "通过推进" + subject + (system ? "在" + system + "的落地" : "的落地") + "，";
    var suffix = businessSide ? "，并更好支撑" + businessSide + "等相关业务协作。" : "。";
    if (/是否允许|可配置|配置|开关|策略|规则|编辑|订阅/.test(text)) return prefix + "将业务规则从人工判断沉淀为可配置、可维护的系统能力，提升策略调整效率，减少研发介入和配置遗漏风险" + suffix;
    if (/海运|航司|订舱|船司|物流|运价|舱位/.test(text)) return prefix + "完善海运业务链路中的关键操作和规则管理能力，提升订舱及航司协同场景的处理效率，降低人工确认和跨团队沟通成本" + suffix;
    if (/权限|认证|实名|登录|登陆|账号|账户|注册|邀请/.test(text)) return prefix + "完善账号、认证与权限相关能力，提升用户使用合规性和自助处理效率，降低人工介入和运营处理成本" + suffix;
    if (/首页|页面|优化|体验|小程序|PC|展示|昵称/.test(text)) return prefix + "优化前端交互与用户体验，提升系统易用性和操作效率，减少因流程不清晰带来的沟通和操作成本" + suffix;
    if (/计费|消耗|流水|服务包|开通|订阅|租户/.test(text)) return prefix + "完善租户服务、计费与订阅链路，提升业务自动化水平，减少人工配置和遗漏风险，支撑后续商业化能力稳定扩展" + suffix;
    if (/公共组件|组件|复用|平台能力|平台/.test(text)) return prefix + "沉淀可复用的平台公共能力，降低多场景重复建设成本，提升后续需求交付效率和系统能力一致性" + suffix;
    if (/报表|数据|统计|指标|看板|分析/.test(text)) return prefix + "完善数据统计与信息展示能力，提升业务过程可视化水平，帮助相关团队更快掌握关键情况并支撑管理决策" + suffix;
    return prefix + "支撑业务流程优化和系统能力完善，提升相关场景的处理效率、协作体验与后续扩展能力" + suffix;
  };
  var extractDemandValueKeywords = function extractDemandValueKeywords(text) {
    var raw = String(text || "");
    var candidates = raw.split(/[\s,，、;；\/\\|：:（）()【】\[\]《》「」“”\'"。.!！？?\-]+/).map(function (item) { return item.trim(); }).filter(Boolean);
    var matched = [];
    ["海运", "航司", "订舱", "船司", "订阅", "编辑", "配置", "认证", "实名", "权限", "账号", "账户", "注册", "邀请", "昵称", "计费", "流水", "服务包", "租户", "首页", "小程序", "PC", "报表", "数据", "统计"].forEach(function (word) {
      if (raw.indexOf(word) >= 0) matched.push(word);
    });
    candidates.forEach(function (word) {
      if (word.length >= 2 && word.length <= 12 && !matched.includes(word)) matched.push(word);
    });
    return matched.slice(0, 8);
  };
  var isWeakDemandValueDraft = function isWeakDemandValueDraft(text, keywords) {
    var value = String(text || "").trim();
    if (!value) return true;
    var hits = (keywords || []).filter(function (word) { return word && value.indexOf(word) >= 0; }).length;
    if ((keywords || []).length >= 2 && hits === 0) return true;
    return /通过完成该需求，可?进一步?(完善系统能力|支撑业务流程优化|提升需求处理效率)/.test(value);
  };
  var buildDemandValueDraftPayload = function buildDemandValueDraftPayload() {
    return {
      title: inputTitle || '',
      summary: inputLog || '',
      system: demandFields.system || demandWizardSystem || selectedInputCategory || '',
      record_type: demandFields.record_type || demandFields.demand_type || demandWizardType || '',
      priority: demandFields.priority || demandWizardPriority || '',
      business_side: demandFields.business_side || '',
      required_keywords: extractDemandValueKeywords((inputTitle || '') + ' ' + (inputLog || '')),
      instruction: '必须围绕标题和简述中的具体对象、动作、业务场景写需求价值；必须尽量包含 required_keywords 中的关键词；禁止输出泛化空话。'
    };
  };
  var handleGenerateDemandValueDraft = function handleGenerateDemandValueDraft() {
    var payload = buildDemandValueDraftPayload();
    if (!String(payload.title || payload.summary || '').trim()) {
      window.alert('Please enter a title or description first.');
      return;
    }
    if (demandFields.demand_value && !window.confirm('Overwrite existing value statement with AI draft?')) return;
    setAiBusy(true);
    var request = desktopApi && desktopApi.createDemandValueDraft ? desktopApi.createDemandValueDraft(payload) : Promise.reject(new Error("AI demand value unavailable"));
    request.then(function (result) {
      var text = result && result.text ? String(result.text || "").trim() : "";
      if (!text) throw new Error("AI 没有返回有效的需求价值");
      if (isWeakDemandValueDraft(text, payload.required_keywords || [])) throw new Error("AI 返回内容过于泛化，未命中需求标题关键词");
      setDemandField("demand_value", text);
    }).catch(function (err) {
      console.error("AI demand value draft failed", err);
      window.alert('AI draft failed: ' + (err && err.message ? err.message : 'Please check AI settings and retry.'));
    }).finally(function () {
      setAiBusy(false);
    });
  };

  var shouldTreatAsAiCompletedWorkSummary = function shouldTreatAsAiCompletedWorkSummary(text) {
    return /(完成工作|工作汇报|工作总结|向领导|价值点|过去|最近|近\d|近一|近三|一个月|3个月|三个月|指定时间|时间区间)/.test(text || '') && /(总结|汇报|整理|完成)/.test(text || '');
  };
  var buildCompletedWorkReport = function buildCompletedWorkReport(text) {
    var range = parseAiCompletedWorkRange(text);
    var rows = [];
    (items || []).forEach(function (item) {
      if (!item || isQuickNoteItem(item)) return;
      var type = isDemandCategory(item.tags) ? getAiItemType(item) : '事务';
      if (!isAiCompletedRecord(item, type)) return;
      var date = getAiCompletionDate(item);
      if (!isDateInRange(date, range)) return;
      var fields = item.demand_fields || {};
      rows.push({ system: getAiWorkSystem(item), type: type, title: item.title || '未命名记录', date: date, value: fields.demand_value || getAiValuePoint(item.title, type) });
    });
    (adminSpecialShells || []).forEach(function (sp) {
      if (!sp) return;
      var isMeeting = sp.special_type === '会议纪要' || sp.special_type === '会议沟通';
      var type = isMeeting ? '会议沟通' : sp.special_type || '专项';
      if (!isMeeting && !isAiCompletedRecord(sp, type)) return;
      var date = sp.end_date || sp.updated_at || sp.start_date || sp.created_at;
      if (!isDateInRange(date, range)) return;
      rows.push({ system: '其他事务', type: type, title: sp.name || '未命名记录', date: date, value: getAiValuePoint(sp.name, isMeeting ? 'meeting' : 'affair') });
    });
    var grouped = {};
    rows.forEach(function (row) {
      var key = row.system || '其他事务';
      if (!grouped[key]) grouped[key] = [];
      grouped[key].push(row);
    });
    var systemOrder = ['业务中台', '智链平台', '技术中台', '其他事务'];
    var sections = systemOrder.concat(Object.keys(grouped).filter(function (key) { return !systemOrder.includes(key); })).filter(function (key, idx, arr) {
      return grouped[key] && arr.indexOf(key) === idx;
    }).map(function (system) {
      var list = grouped[system].sort(function (a, b) { return String(a.date || '').localeCompare(String(b.date || '')); });
      var valueGroups = {};
      list.forEach(function (row) {
        var valueKey = row.value || '支撑业务流程优化，提升系统能力和协作效率';
        if (!valueGroups[valueKey]) valueGroups[valueKey] = [];
        valueGroups[valueKey].push(row);
      });
      var valueSections = Object.keys(valueGroups).slice(0, 6).map(function (value, idx) {
        var works = valueGroups[value].map(function (row) {
          return '- ' + row.title + '（' + row.type + ' / 完成时间：' + (formatAiDate(getAiDateValue(row.date)) || row.date || '待补充') + '）';
        }).join('\n');
        return '价值点' + (idx + 1) + '：\n- ' + value + '，为了这个价值点完成了以下工作：\n' + works;
      }).join('\n');
      return '【' + system + '】\n' + valueSections;
    });
    if (sections.length === 0) {
      return '完成工作汇报（' + formatAiDate(range.start) + ' ~ ' + formatAiDate(range.end) + '）\n\n当前时间范围内暂未找到状态为“已完成/已上线/处理完毕”的记录。你可以确认事项状态是否已维护，或换一个时间范围。';
    }
    return '完成工作汇报（' + formatAiDate(range.start) + ' ~ ' + formatAiDate(range.end) + '）\n\n汇报口径：按系统分组，聚焦价值点和已完成交付。\n\n' + sections.join('\n\n') + '\n\n整体总结：本阶段围绕需求交付、版本上线、会议沟通和日常事务推进完成多项工作，整体支撑了业务能力完善、系统体验优化及跨团队协作闭环。';
  };
  var buildCompletedWorkSummaryPayload = function buildCompletedWorkSummaryPayload(text) {
    var range = parseAiCompletedWorkRange(text);
    var records = [];
    (items || []).forEach(function (item) {
      if (!item || isQuickNoteItem(item)) return;
      var type = isDemandCategory(item.tags) ? getAiItemType(item) : '事务';
      if (!isAiCompletedRecord(item, type)) return;
      var date = getAiCompletionDate(item);
      if (!isDateInRange(date, range)) return;
      var fields = item.demand_fields || {};
      records.push({ system: getAiWorkSystem(item), type: type, title: item.title || '未命名记录', description: item.current_log || fields.demand_summary || fields.summary || '', value: fields.demand_value || '', status: item.status || fields.status || '', date: formatAiDate(getAiDateValue(date)) || date || '', business_side: fields.business_side || item.associated_party || '', priority: fields.priority || '' });
    });
    (adminSpecialShells || []).forEach(function (sp) {
      if (!sp) return;
      var isMeeting = sp.special_type === '会议纪要' || sp.special_type === '会议沟通';
      var type = isMeeting ? '会议沟通' : sp.special_type || '专项';
      if (!isMeeting && !isAiCompletedRecord(sp, type)) return;
      var date = sp.end_date || sp.updated_at || sp.start_date || sp.created_at;
      if (!isDateInRange(date, range)) return;
      records.push({ system: '其他事务', type: type, title: sp.name || '未命名记录', description: sp.description || '', status: sp.status || '', date: formatAiDate(getAiDateValue(date)) || date || '', business_side: sp.associated_party || '' });
    });
    return { range: { start: formatAiDate(range.start), end: formatAiDate(range.end), label: range.label }, instruction: '请按系统 group by，把相似需求/事项合并概括，不要逐条照抄需求标题，不要输出版本号。', records: records };
  };
  var requestCompletedWorkReport = function requestCompletedWorkReport(cleanText) {
    var payload = buildCompletedWorkSummaryPayload(cleanText);
    if (!payload.records || payload.records.length === 0) return Promise.resolve(buildCompletedWorkReport(cleanText));
    var request = desktopApi && desktopApi.createWorkSummary ? desktopApi.createWorkSummary(payload) : Promise.reject(new Error('AI summary unavailable'));
    return request.then(function (result) {
      return result && result.text ? result.text : buildCompletedWorkReport(cleanText);
    }).catch(function (err) {
      console.error('AI work summary failed', err);
      return buildCompletedWorkReport(cleanText);
    });
  }; var getAiItemType = function getAiItemType(item) {
    if (!item) return '记录';
    if (isDemandCategory(item.tags)) return item.demand_fields && (item.demand_fields.record_type || item.demand_fields.demand_type) || '需求';
    if (isQuickNoteItem(item)) return '杂记';
    return item.special_type || '事务';
  };
  var buildWeeklyWorkSummary = function buildWeeklyWorkSummary() {
    var thisWeek = getWeekRange(0);
    var nextWeek = getWeekRange(1);
    var weekItems = (items || []).filter(function (item) {
      return isDateInRange(item.updated_at || item.created_at, thisWeek);
    });
    var demandItems = weekItems.filter(function (item) { return isDemandCategory(item.tags); });
    var affairItems = weekItems.filter(function (item) { return item.tags === '行政' && !isQuickNoteItem(item); });
    var meetingShells = (adminSpecialShells || []).filter(function (sp) {
      return sp && (sp.special_type === '会议纪要' || sp.special_type === '会议沟通') && isDateInRange(sp.updated_at || sp.start_date || sp.created_at, thisWeek);
    });
    var versionItems = (versionRecords || []).filter(function (version) {
      var fields = version.fields || {};
      return isDateInRange(version.updated_at || version.created_at, thisWeek) || isDateInRange(fields.review_time, thisWeek) || isDateInRange(fields.dev_test_time, thisWeek) || isDateInRange(fields.sit_test_time, thisWeek) || isDateInRange(fields.uat_test_time, thisWeek) || isDateInRange(fields.actual_launch_time || fields.planned_launch_time, thisWeek);
    });
    var nextDemandItems = (items || []).filter(function (item) {
      if (!item || !isDemandCategory(item.tags) || isFinalWorkStatus(item.status)) return false;
      var fields = item.demand_fields || {};
      return isDateInRange(fields.expected_launch_date || fields.planned_launch_date || item.end_date, nextWeek);
    });
    var nextVersions = (versionRecords || []).filter(function (version) {
      var fields = version.fields || {};
      return !isFinalWorkStatus(version.status) && (isDateInRange(fields.review_time, nextWeek) || isDateInRange(fields.dev_test_time, nextWeek) || isDateInRange(fields.sit_test_time, nextWeek) || isDateInRange(fields.uat_test_time, nextWeek) || isDateInRange(fields.actual_launch_time || fields.planned_launch_time, nextWeek));
    });
    var activeItems = (items || []).filter(function (item) {
      return item && !isDemandCategory(item.tags) && !isFinalWorkStatus(item.status) && !isQuickNoteItem(item);
    }).slice(0, 6);
    var line = function line(list, formatter, emptyText) {
      if (!list || list.length === 0) return '- ' + emptyText;
      return list.slice(0, 6).map(function (row) { return '- ' + formatter(row); }).join('\n');
    };
    var versionLine = line(versionItems, function (version) {
      return (version.version_no || '未命名版本') + '（' + (version.system || '未标记系统') + ' / ' + (version.status || '规划中') + '）';
    }, '本周暂无版本节点更新');
    var demandLine = line(demandItems, function (item) {
      var fields = item.demand_fields || {};
      return item.title + '（' + (fields.priority || '未标优先级') + ' / ' + (item.status || fields.status || '规划中') + '）';
    }, '本周暂无需求或 Bug 更新');
    var meetingLine = line(meetingShells, function (sp) {
      return sp.name + '（' + (sp.start_date || sp.updated_at || '-') + '）';
    }, '本周暂无会议纪要更新');
    var affairLine = line(affairItems, function (item) {
      return item.title + '（' + (item.status || '进行中') + '）';
    }, '本周暂无日常事务更新');
    var nextDemandLine = line(nextDemandItems, function (item) {
      var fields = item.demand_fields || {};
      return item.title + '（期望上线：' + (fields.expected_launch_date || '待补充') + ' / ' + (fields.business_side || item.associated_party || '未标关联方') + '）';
    }, '下周暂无明确期望上线的需求');
    var nextVersionLine = line(nextVersions, function (version) {
      var fields = version.fields || {};
      return (version.version_no || '未命名版本') + '（计划节点：' + (fields.actual_launch_time || fields.planned_launch_time || fields.uat_test_time || fields.sit_test_time || fields.dev_test_time || fields.review_time || '待补充') + '）';
    }, '下周暂无明确版本节点');
    var activeLine = line(activeItems, function (item) {
      return item.title + '（' + getAiItemType(item) + ' / ' + (item.status || '进行中') + '）';
    }, '暂无待跟进事务');
    return '本周工作总结（' + formatAiDate(thisWeek.start) + ' ~ ' + formatAiDate(thisWeek.end) + '）\n\n一、需求与 Bug\n' + demandLine + '\n\n二、版本推进\n' + versionLine + '\n\n三、会议与沟通\n' + meetingLine + '\n\n四、日常事务\n' + affairLine + '\n\n下周计划（' + formatAiDate(nextWeek.start) + ' ~ ' + formatAiDate(nextWeek.end) + '）\n\n一、重点推进\n' + nextDemandLine + '\n\n二、版本节点\n' + nextVersionLine + '\n\n三、需要持续跟进\n' + activeLine;
  };
  var getAiLocalDateKey = function getAiLocalDateKey(date) {
    var d = date || new Date();
    if (!(d instanceof Date) || isNaN(d.getTime())) d = new Date();
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  };
  var getAiDateKeyFromValue = function getAiDateKeyFromValue(value) {
    if (!value) return '';
    if (value instanceof Date) return getAiLocalDateKey(value);
    var text = String(value).trim();
    var matched = text.match(/\d{4}-\d{1,2}-\d{1,2}/);
    if (!matched) return '';
    var parts = matched[0].split('-');
    return parts[0] + '-' + parts[1].padStart(2, '0') + '-' + parts[2].padStart(2, '0');
  };
  var getAiTimeText = function getAiTimeText() {
    for (var _lenAiTime = arguments.length, values = new Array(_lenAiTime), _keyAiTime = 0; _keyAiTime < _lenAiTime; _keyAiTime++) values[_keyAiTime] = arguments[_keyAiTime];
    for (var i = 0; i < values.length; i += 1) {
      var value = values[i];
      if (!value) continue;
      var matched = String(value).match(/(\d{1,2}:\d{2})/);
      if (matched) return matched[1].padStart(5, '0');
    }
    return '';
  };
  var getAiScheduleTarget = function getAiScheduleTarget(text) {
    var date = new Date();
    date.setHours(0, 0, 0, 0);
    var label = '今天';
    if (/明天/.test(text || '')) {
      date.setDate(date.getDate() + 1);
      label = '明天';
    } else if (/后天/.test(text || '')) {
      date.setDate(date.getDate() + 2);
      label = '后天';
    } else if (/昨天/.test(text || '')) {
      date.setDate(date.getDate() - 1);
      label = '昨天';
    }
    return { key: getAiLocalDateKey(date), label: label };
  };
  var buildDailyScheduleAnswer = function buildDailyScheduleAnswer(text) {
    var target = getAiScheduleTarget(text);
    var attendRows = [];
    var actionRows = [];
    var pushScheduleRow = function pushScheduleRow(bucket, time, title, meta) {
      if (!title) return;
      bucket.push({ time: time || '', title: title, meta: meta || '' });
    };
    var isSameTargetDate = function isSameTargetDate(value) {
      return getAiDateKeyFromValue(value) === target.key;
    };
    (adminSpecialShells || []).forEach(function (sp) {
      if (!sp || isFinalWorkStatus(sp.status)) return;
      var fields = sp.detail_fields || {};
      var isMeeting = sp.special_type === '会议纪要' || sp.special_type === '会议沟通';
      if (isMeeting && isSameTargetDate(sp.start_date || fields.meeting_time || sp.created_at)) {
        var start = getAiTimeText(fields.meeting_start_time, sp.start_time, fields.meeting_time, sp.start_date);
        var end = getAiTimeText(fields.meeting_end_time, sp.end_time, sp.end_date);
        var range = start && end ? start + ' - ' + end : start || '--:--';
        pushScheduleRow(attendRows, start, range + ' 会议：' + (sp.name || '未命名会议'), sp.associated_party ? '参会/关联：' + sp.associated_party : '');
        return;
      }
      if (!isMeeting && isSameTargetDate(sp.start_date)) pushScheduleRow(actionRows, '', '专项开始：' + (sp.name || '未命名专项'), sp.special_type || '专项');
      if (!isMeeting && isSameTargetDate(sp.end_date)) pushScheduleRow(actionRows, '', '专项截止：' + (sp.name || '未命名专项'), sp.special_type || '专项');
      var certItems = fields && Array.isArray(fields.certificate_items) ? fields.certificate_items : [];
      certItems.forEach(function (cert) {
        if (!cert) return;
        if (isSameTargetDate(cert.deadline_time)) pushScheduleRow(actionRows, '', '事项截止：' + (cert.name || '未命名事项'), (sp.name || '专项') + (cert.contact ? ' · 对接人：' + cert.contact : ''));
        if (isSameTargetDate(cert.finish_time)) pushScheduleRow(actionRows, '', '事项完成节点：' + (cert.name || '未命名事项'), sp.name || '专项');
      });
    });
    (items || []).forEach(function (item) {
      if (!item || isFinalWorkStatus(item.status)) return;
      if (isDemandCategory(item.tags)) {
        var fields = item.demand_fields || {};
        if (isSameTargetDate(fields.review_time)) pushScheduleRow(attendRows, '', '需求评审：' + (item.title || '未命名需求'), (fields.priority || '') + (fields.business_side ? ' · ' + fields.business_side : ''));
        if (isSameTargetDate(fields.expected_launch_date || fields.planned_launch_date)) pushScheduleRow(actionRows, '', '期望上线：' + (item.title || '未命名需求'), (fields.priority || '') + (fields.business_side ? ' · ' + fields.business_side : ''));
        if (isSameTargetDate(fields.other_system_time)) pushScheduleRow(actionRows, '', '外部对接时间：' + (item.title || '未命名需求'), fields.business_side || item.associated_party || '');
        return;
      }
      if (item.tags === '行政' && !isQuickNoteItem(item) && item.special_type !== '会议纪要') {
        if (isSameTargetDate(item.start_date)) pushScheduleRow(actionRows, getAiTimeText(item.start_time, item.start_date), (getAiTimeText(item.start_time, item.start_date) || '--:--') + ' 事务：' + (item.title || '未命名事务'), item.special || item.associated_party || '');
        if (isSameTargetDate(item.end_date)) pushScheduleRow(actionRows, '', '事务截止：' + (item.title || '未命名事务'), item.special || item.associated_party || '');
      }
    });
    (versionRecords || []).forEach(function (version) {
      if (!version) return;
      var fields = version.fields || {};
      var versionName = version.version_no || '未命名版本';
      if (isSameTargetDate(fields.review_time)) pushScheduleRow(attendRows, '', '需求评审：' + versionName, version.system || '版本');
      if (isSameTargetDate(fields.planned_launch_time)) pushScheduleRow(actionRows, '', '计划上线：' + versionName, version.system || '版本');
      if (isSameTargetDate(fields.actual_launch_time)) pushScheduleRow(actionRows, '', '实际上线：' + versionName, version.system || '版本');
    });
    var sorter = function sorter(a, b) { return String(a.time || '99:99').localeCompare(String(b.time || '99:99')); };
    attendRows.sort(sorter);
    actionRows.sort(sorter);
    var renderRows = function renderRows(rows, emptyText) {
      if (!rows.length) return '- ' + emptyText;
      return rows.slice(0, 12).map(function (row) { return '- ' + row.title + (row.meta ? '（' + row.meta + '）' : ''); }).join('\n');
    };
    return target.label + '安排（' + target.key + '）\n\n一、需要参加\n' + renderRows(attendRows, '暂无会议或评审安排') + '\n\n二、需要完成/关注\n' + renderRows(actionRows, '暂无明确截止或上线节点') + '\n\n注：已排除需求/Bug 的研发开始、Dev/SIT/UAT 提测等研发过程节点。';
  };
  var shouldTreatAsAiDailySchedule = function shouldTreatAsAiDailySchedule(text) {
    return /(今天|今日|明天|后天|昨天).*(安排|待办|要做|需要完成|需要参加|有什么|会议|评审)|有什么.*(今天|今日|明天|后天).*(完成|参加|安排|待办)/.test(text || '');
  };
  var getAiStatsDayRange = function getAiStatsDayRange(date, label) {
    var start = new Date(date || new Date());
    start.setHours(0, 0, 0, 0);
    var end = new Date(start);
    end.setHours(23, 59, 59, 999);
    return { start: start, end: end, label: label || getAiLocalDateKey(start) };
  };
  var getAiStatsMonthRange = function getAiStatsMonthRange(year, month, label) {
    var start = new Date(year, month - 1, 1);
    start.setHours(0, 0, 0, 0);
    var end = new Date(year, month, 0);
    end.setHours(23, 59, 59, 999);
    return { start: start, end: end, label: label || year + '年' + month + '月' };
  };
  var normalizeAiStatsRange = function normalizeAiStatsRange(start, end, label) {
    if (!start || !end) return null;
    var safeStart = new Date(start);
    var safeEnd = new Date(end);
    safeStart.setHours(0, 0, 0, 0);
    safeEnd.setHours(23, 59, 59, 999);
    if (safeStart > safeEnd) {
      var temp = safeStart;
      safeStart = safeEnd;
      safeEnd = temp;
    }
    return { start: safeStart, end: safeEnd, label: label || '自定义时间段' };
  };
  var parseAiStatsFullDate = function parseAiStatsFullDate(value) {
    var matched = String(value || '').match(/(\d{4})(?:年|-|\/|\.)(\d{1,2})(?:月|-|\/|\.)(\d{1,2})/);
    if (!matched) return null;
    var date = new Date(Number(matched[1]), Number(matched[2]) - 1, Number(matched[3]));
    date.setHours(0, 0, 0, 0);
    return isNaN(date.getTime()) ? null : date;
  };
  var getAiStatsRange = function getAiStatsRange(text) {
    var raw = String(text || '');
    var today = new Date();
    today.setHours(0, 0, 0, 0);
    var recentMatch = raw.match(/最近\s*(\d{1,3})\s*天/);
    if (recentMatch) {
      var recentDays = Math.max(1, Number(recentMatch[1] || 1));
      var recentStart = new Date(today);
      recentStart.setDate(today.getDate() - recentDays + 1);
      return normalizeAiStatsRange(recentStart, today, '最近' + recentDays + '天');
    }
    var fullDates = raw.match(/\d{4}(?:年|-|\/|\.)\d{1,2}(?:月|-|\/|\.)\d{1,2}/g);
    if (fullDates && fullDates.length >= 2) {
      return normalizeAiStatsRange(parseAiStatsFullDate(fullDates[0]), parseAiStatsFullDate(fullDates[1]), '自定义时间段');
    }
    if (fullDates && fullDates.length === 1 && !/(到|至|~|—)/.test(raw) && /(日|号|\d{4}[-\/.]\d{1,2}[-\/.]\d{1,2})/.test(raw)) {
      return getAiStatsDayRange(parseAiStatsFullDate(fullDates[0]), '指定日期');
    }
    var cnRange = raw.match(/(?:(\d{4})\s*年\s*)?(\d{1,2})\s*月\s*(\d{1,2})\s*日?\s*(?:到|至|~|—|-)\s*(?:(\d{4})\s*年\s*)?(\d{1,2})\s*月\s*(\d{1,2})\s*日?/);
    if (cnRange) {
      var startYear = Number(cnRange[1] || today.getFullYear());
      var endYear = Number(cnRange[4] || startYear);
      return normalizeAiStatsRange(new Date(startYear, Number(cnRange[2]) - 1, Number(cnRange[3])), new Date(endYear, Number(cnRange[5]) - 1, Number(cnRange[6])), '自定义时间段');
    }
    var simpleRange = raw.match(/(\d{1,2})[-\/.](\d{1,2})\s*(?:到|至|~|—|-)\s*(\d{1,2})[-\/.](\d{1,2})/);
    if (simpleRange) {
      return normalizeAiStatsRange(new Date(today.getFullYear(), Number(simpleRange[1]) - 1, Number(simpleRange[2])), new Date(today.getFullYear(), Number(simpleRange[3]) - 1, Number(simpleRange[4])), '自定义时间段');
    }
    if (/昨天/.test(raw)) {
      var yesterday = new Date(today);
      yesterday.setDate(today.getDate() - 1);
      return getAiStatsDayRange(yesterday, '昨天');
    }
    if (/今天|今日/.test(raw)) return getAiStatsDayRange(today, '今天');
    if (/上周/.test(raw)) {
      var lastWeek = getWeekRange(-1);
      lastWeek.label = '上周';
      return lastWeek;
    }
    if (/下周/.test(raw)) {
      var nextWeek = getWeekRange(1);
      nextWeek.label = '下周';
      return nextWeek;
    }
    if (/本周|这周|本星期|这个星期/.test(raw)) {
      var thisWeek = getWeekRange(0);
      thisWeek.label = '本周';
      return thisWeek;
    }
    if (/上月|上个月/.test(raw)) {
      var lastMonthDate = new Date(today.getFullYear(), today.getMonth() - 1, 1);
      return getAiStatsMonthRange(lastMonthDate.getFullYear(), lastMonthDate.getMonth() + 1, '上月');
    }
    if (/下月|下个月/.test(raw)) {
      var nextMonthDate = new Date(today.getFullYear(), today.getMonth() + 1, 1);
      return getAiStatsMonthRange(nextMonthDate.getFullYear(), nextMonthDate.getMonth() + 1, '下月');
    }
    if (/本月|这个月|当月/.test(raw)) return getAiStatsMonthRange(today.getFullYear(), today.getMonth() + 1, '本月');
    var fullMonth = raw.match(/(\d{4})\s*年\s*(\d{1,2})\s*月/) || raw.match(/(\d{4})[-\/.](\d{1,2})(?![-\/.]\d)/);
    if (fullMonth) return getAiStatsMonthRange(Number(fullMonth[1]), Number(fullMonth[2]), fullMonth[1] + '年' + Number(fullMonth[2]) + '月');
    var cnMonth = raw.match(/(?:^|[^\d])(\d{1,2})\s*月(?!\s*\d{1,2}\s*日)/);
    if (cnMonth) return getAiStatsMonthRange(today.getFullYear(), Number(cnMonth[1]), today.getFullYear() + '年' + Number(cnMonth[1]) + '月');
    var defaultStart = new Date(today);
    defaultStart.setDate(today.getDate() - 29);
    return normalizeAiStatsRange(defaultStart, today, '最近30天');
  };
  var normalizeAiStatsText = function normalizeAiStatsText(value) {
    return String(value || '').toLowerCase().replace(/[，。；：、,.;:()（）【】\[\]{}]/g, ' ').replace(/\s+/g, ' ').trim();
  };
  var getAiStatsRelationTarget = function getAiStatsRelationTarget(text) {
    var raw = String(text || '').trim();
    var quoteMatch = raw.match(/[“"《](.*?)[”"》]/);
    if (quoteMatch && quoteMatch[1]) return quoteMatch[1].trim();
    var knownTargets = ['天眼 - 李欣艺', '4PL - 李曼', '自营 - 许志超', '控制塔 - 胡健', '订舱 - 王晨红', '天眼', '4PL', '自营', '控制塔', '订舱', '李欣艺', '李曼', '许志超', '胡健', '王晨红', 'Benny', 'Ideas', 'Moda'];
    var lowerRaw = raw.toLowerCase();
    for (var i = 0; i < knownTargets.length; i += 1) {
      if (lowerRaw.indexOf(String(knownTargets[i]).toLowerCase()) >= 0) return knownTargets[i];
    }
    var relationMatch = raw.match(/(?:和|与|跟|关于|对接|关联|关联人|关联方|业务端|负责人|客户)\s*([A-Za-z0-9\u4e00-\u9fa5_\-\s]{2,28})\s*(?:相关|有关|有关系|的|事项|需求|版本|事务|会议|统计|汇总|$)/);
    if (relationMatch && relationMatch[1]) {
      var candidate = relationMatch[1].replace(/^(的|是|为|：|:)/, '').replace(/(相关|有关|有关系|事项|需求|版本|事务|会议|统计|汇总|有哪些|多少).*$/, '').trim();
      if (candidate && !/(其他业务端|其他系统|其他人|其他系统或者人|别的系统|别的人|关联人|关联方|业务端|负责人|客户|全部|所有|各个)/.test(candidate)) return candidate;
    }
    return '';
  };
  var aiStatsMatchesTarget = function aiStatsMatchesTarget(target, targetParts, relationParts) {
    var relationText = (relationParts || []).filter(Boolean).join(' ');
    if (!target) return !!relationText.trim();
    var haystack = normalizeAiStatsText([].concat(targetParts || [], relationParts || []).filter(Boolean).join(' '));
    return haystack.indexOf(normalizeAiStatsText(target)) >= 0;
  };
  var aiStatsHasDateInRange = function aiStatsHasDateInRange(values, range) {
    return (values || []).some(function (value) { return isDateInRange(value, range); });
  };
  var getAiStatsFirstDateText = function getAiStatsFirstDateText(values, range) {
    var dates = (values || []).map(function (value) { return getAiDateValue(value); }).filter(function (date) { return date && (!range || date >= range.start && date <= range.end); }).sort(function (a, b) { return b - a; });
    return dates[0] ? getAiLocalDateKey(dates[0]) : '';
  };
  var getAiStatsDemandRelationText = function getAiStatsDemandRelationText(item) {
    var fields = item && item.demand_fields || {};
    return [fields.business_side, fields.owner, item && item.associated_party, item && item.special].filter(Boolean).join(' / ');
  };
  var getAiStatsDemandDateValues = function getAiStatsDemandDateValues(item) {
    var fields = item && item.demand_fields || {};
    return [item && item.updated_at, item && item.created_at, item && item.start_date, item && item.end_date, fields.received_date, fields.expected_launch_date, fields.planned_launch_date, fields.review_time, fields.other_system_time];
  };
  var getAiStatsVersionRelatedDemands = function getAiStatsVersionRelatedDemands(version) {
    var fields = version && version.fields || {};
    var versionNo = version && (version.version_no || fields.version_no) || '';
    var linkedIds = (version && version.linked_demand_ids || []).map(function (id) { return String(id); });
    return (items || []).filter(function (item) {
      if (!item || !isDemandCategory(item.tags)) return false;
      var itemFields = item.demand_fields || {};
      var itemVersionText = [itemFields.iteration_version, itemFields.version, itemFields.version_no, itemFields.planned_version].filter(Boolean).join(' / ');
      return linkedIds.indexOf(String(item.id)) >= 0 || versionNo && itemVersionText.indexOf(versionNo) >= 0;
    });
  };
  var getAiStatsDemandsByIds = function getAiStatsDemandsByIds(ids) {
    var idSet = new Set((ids || []).map(function (id) { return String(id); }));
    if (idSet.size === 0) return [];
    return (items || []).filter(function (item) { return item && isDemandCategory(item.tags) && idSet.has(String(item.id)); });
  };
  var buildAiRelationStatsAnswer = function buildAiRelationStatsAnswer(text) {
    var range = getAiStatsRange(text);
    var target = getAiStatsRelationTarget(text);
    var targetLabel = target || '全部已维护关联对象';
    var buckets = { demands: [], affairs: [], meetings: [], specials: [], versions: [] };
    var addRow = function addRow(bucket, title, meta, dateText) {
      if (!title) return;
      bucket.push({ title: title, meta: meta || '', date: dateText || '' });
    };
    (items || []).forEach(function (item) {
      if (!item) return;
      var fields = item.demand_fields || {};
      if (isDemandCategory(item.tags)) {
        var demandDates = getAiStatsDemandDateValues(item);
        var demandRelation = getAiStatsDemandRelationText(item);
        var demandTargetParts = [item.title, item.current_log, item.tags, fields.record_type, fields.demand_type, fields.priority, fields.status, JSON.stringify(fields || {})];
        if (aiStatsHasDateInRange(demandDates, range) && aiStatsMatchesTarget(target, demandTargetParts, [demandRelation])) {
          addRow(buckets.demands, item.title || '未命名需求', [fields.record_type || fields.demand_type || '需求/Bug', fields.priority || '未标优先级', item.status || fields.status || '规划中', demandRelation || '未标关联方'].filter(Boolean).join(' / '), getAiStatsFirstDateText(demandDates, range));
        }
        return;
      }
      if (item.tags === '行政' && !isQuickNoteItem(item)) {
        var affairDates = [item.updated_at, item.created_at, item.start_date, item.end_date, fields.received_date, fields.expected_launch_date];
        var affairRelation = [item.associated_party, item.special, fields.business_side, fields.owner].filter(Boolean).join(' / ');
        var affairTargetParts = [item.title, item.current_log, item.tags, item.special_type, JSON.stringify(fields || {})];
        if (aiStatsHasDateInRange(affairDates, range) && aiStatsMatchesTarget(target, affairTargetParts, [affairRelation])) {
          addRow(buckets.affairs, item.title || '未命名事务', [item.special_type || '日常事务', item.status || '处理中', affairRelation || '未标关联方'].filter(Boolean).join(' / '), getAiStatsFirstDateText(affairDates, range));
        }
      }
    });
    (adminSpecialShells || []).forEach(function (sp) {
      if (!sp) return;
      var fields = sp.detail_fields || {};
      var certItems = Array.isArray(fields.certificate_items) ? fields.certificate_items : [];
      var linkedDemandIds = [].concat(fields.linked_demand_ids || []);
      certItems.forEach(function (cert) {
        (cert && cert.linked_demand_ids || []).forEach(function (id) { linkedDemandIds.push(id); });
      });
      var linkedDemands = getAiStatsDemandsByIds(linkedDemandIds);
      var linkedDemandRelation = linkedDemands.map(getAiStatsDemandRelationText).filter(Boolean).join(' / ');
      var certRelation = certItems.map(function (cert) { return cert && cert.contact; }).filter(Boolean).join(' / ');
      var specialRelation = [sp.associated_party, fields.business_side, fields.owner, certRelation, linkedDemandRelation].filter(Boolean).join(' / ');
      var specialDates = [sp.updated_at, sp.created_at, sp.start_date, sp.end_date, fields.meeting_time, fields.meeting_start_time, fields.meeting_end_time].concat(certItems.reduce(function (next, cert) { return next.concat([cert && cert.update_time, cert && cert.deadline_time, cert && cert.finish_time]); }, [])).concat(linkedDemands.reduce(function (next, demand) { return next.concat(getAiStatsDemandDateValues(demand)); }, []));
      var specialTargetParts = [sp.name, sp.description, sp.special_type, sp.status, JSON.stringify(fields || {})].concat(linkedDemands.map(function (demand) { return [demand.title, demand.current_log, JSON.stringify(demand.demand_fields || {})].join(' '); }));
      if (aiStatsHasDateInRange(specialDates, range) && aiStatsMatchesTarget(target, specialTargetParts, [specialRelation])) {
        var isMeeting = sp.special_type === '会议纪要' || sp.special_type === '会议沟通';
        addRow(isMeeting ? buckets.meetings : buckets.specials, sp.name || '未命名记录', [sp.special_type || (isMeeting ? '会议沟通' : '专项'), isMeeting ? '已完成' : sp.status || '处理中', specialRelation || '未标关联方'].filter(Boolean).join(' / '), getAiStatsFirstDateText(specialDates, range));
      }
    });
    (versionRecords || []).forEach(function (version) {
      if (!version) return;
      var fields = version.fields || {};
      var relatedDemands = getAiStatsVersionRelatedDemands(version);
      var versionRelation = [version.people, fields.related, fields.business_side].filter(Boolean).join(' / ');
      var relatedDemandRelation = relatedDemands.map(getAiStatsDemandRelationText).filter(Boolean).join(' / ');
      var versionDates = [version.updated_at, version.created_at, fields.review_time, fields.dev_start_time, fields.dev_test_time, fields.sit_test_time, fields.uat_test_time, fields.planned_launch_time, fields.actual_launch_time].concat(relatedDemands.reduce(function (next, demand) { return next.concat(getAiStatsDemandDateValues(demand)); }, []));
      var versionTargetParts = [version.version_no, version.system, version.status, version.iteration_content, JSON.stringify(fields || {})].concat(relatedDemands.map(function (demand) { return [demand.title, demand.current_log, JSON.stringify(demand.demand_fields || {})].join(' '); }));
      if (aiStatsHasDateInRange(versionDates, range) && aiStatsMatchesTarget(target, versionTargetParts, [versionRelation, relatedDemandRelation])) {
        addRow(buckets.versions, version.version_no || fields.version_no || '未命名版本', [version.system || '未标系统', version.status || fields.status || '规划中', versionRelation || relatedDemandRelation || '来自关联需求'].filter(Boolean).join(' / '), getAiStatsFirstDateText(versionDates, range));
      }
    });
    Object.keys(buckets).forEach(function (key) {
      buckets[key].sort(function (a, b) { return String(b.date || '').localeCompare(String(a.date || '')); });
    });
    var total = buckets.demands.length + buckets.affairs.length + buckets.meetings.length + buckets.specials.length + buckets.versions.length;
    var renderRows = function renderRows(title, rows, emptyText) {
      if (!rows.length) return '\n\n' + title + '\n- ' + (emptyText || '暂无匹配记录');
      var lines = rows.slice(0, 8).map(function (row) { return '- ' + row.title + '（' + row.meta + (row.date ? ' / ' + row.date : '') + '）'; });
      if (rows.length > 8) lines.push('- 还有 ' + (rows.length - 8) + ' 条未展开');
      return '\n\n' + title + '\n' + lines.join('\n');
    };
    var rangeText = (range.label || '时间段') + '（' + getAiLocalDateKey(range.start) + ' ~ ' + getAiLocalDateKey(range.end) + '）';
    if (total === 0) return '关联事项统计\n\n时间范围：' + rangeText + '\n关联对象：' + targetLabel + '\n\n暂时没有匹配到记录。你可以换一个时间段，或直接输入业务端/关联人名称，例如“统计本月天眼相关事项”。';
    return '关联事项统计\n\n时间范围：' + rangeText + '\n关联对象：' + targetLabel + '\n\n总览：共 ' + total + ' 条，其中需求/Bug ' + buckets.demands.length + ' 条，日常事务 ' + buckets.affairs.length + ' 条，会议沟通 ' + buckets.meetings.length + ' 条，专项 ' + buckets.specials.length + ' 条，版本 ' + buckets.versions.length + ' 条。' + renderRows('一、需求 / Bug', buckets.demands) + renderRows('二、日常事务', buckets.affairs) + renderRows('三、会议沟通', buckets.meetings) + renderRows('四、专项', buckets.specials) + renderRows('五、版本', buckets.versions) + '\n\n统计口径：按创建/更新，以及评审、开始、截止、上线等关键时间字段命中该时间段；关联对象来自对接业务端、负责人、关联方、专项对接人和版本关联需求。';
  };
  var shouldTreatAsAiRelationStats = function shouldTreatAsAiRelationStats(text) {
    var raw = String(text || '');
    var hasStatsIntent = /(统计|汇总|盘点|梳理|多少|有哪些|列出|总结)/.test(raw);
    var hasRelation = /(业务端|关联人|关联方|对接|负责人|客户|相关|有关|有关系|关系|天眼|4PL|4pl|自营|控制塔|订舱|李欣艺|李曼|许志超|胡健|王晨红|Ideas|Moda|Benny)/.test(raw);
    var hasRecordScope = /(事项|事务|需求|Bug|bug|版本|专项|会议|记录|工作)/.test(raw) || !!getAiStatsRelationTarget(raw);
    return hasStatsIntent && hasRelation && hasRecordScope;
  };
  var buildAiSearchResults = function buildAiSearchResults(text) {
    var raw = String(text || '').trim();
    var query = raw.replace(/^(帮我|请|查一下|查|查询|搜索|找一下|找|看看|查看)/, '').replace(/(有哪些|有哪些？|相关的|相关|列表|一下)/g, '').trim().toLowerCase();
    var results = [];
    var pushResult = function pushResult(type, title, subtitle, rawItem) {
      if (!title) return;
      results.push({ type: type, title: title, subtitle: subtitle || '', raw: rawItem });
    };
    if (/版本/.test(raw)) {
      (versionRecords || []).forEach(function (version) {
        var searchable = [version.version_no, version.system, version.status, version.iteration_content, JSON.stringify(version.fields || {})].join(' ').toLowerCase();
        var versionStatusQuery = /进行中|当前|推进|未完成/.test(raw);
        if (versionStatusQuery && isFinalWorkStatus(version.status)) return;
        if (versionStatusQuery || !query || searchable.indexOf(query) >= 0 || raw.indexOf(version.version_no || '') >= 0) {
          pushResult('version', version.version_no || '未命名版本', (version.system || '-') + ' · ' + (version.status || '规划中'), version);
        }
      });
    } else if (/待跟进|进行中|事务|会议/.test(raw)) {
      (items || []).forEach(function (item) {
        if (!item || isFinalWorkStatus(item.status)) return;
        var searchable = [item.title, item.current_log, item.associated_party, item.special, item.tags, JSON.stringify(item.demand_fields || {})].join(' ').toLowerCase();
        if (!query || searchable.indexOf(query) >= 0 || /待跟进|进行中/.test(raw)) {
          pushResult('item', item.title, getAiItemType(item) + ' · ' + (item.status || '进行中'), item);
        }
      });
      (adminSpecialShells || []).forEach(function (sp) {
        if (!sp || isFinalWorkStatus(sp.status)) return;
        pushResult('special', sp.name, (sp.special_type || '专项') + ' · ' + (sp.status || '进行中'), sp);
      });
    } else {
      (items || []).forEach(function (item) {
        var searchable = [item.title, item.pinyin, item.current_log, item.associated_party, item.special, item.tags, JSON.stringify(item.demand_fields || {})].join(' ').toLowerCase();
        if (!query || searchable.indexOf(query) >= 0) pushResult('item', item.title, getAiItemType(item) + ' · ' + (item.status || item.tags || '-'), item);
      });
      (adminSpecialShells || []).forEach(function (sp) {
        var searchable = [sp.name, sp.description, sp.associated_party, sp.special_type, JSON.stringify(sp.detail_fields || {})].join(' ').toLowerCase();
        if (!query || searchable.indexOf(query) >= 0) pushResult('special', sp.name, (sp.special_type || '专项') + ' · ' + (sp.status || '-'), sp);
      });
      (versionRecords || []).forEach(function (version) {
        var searchable = [version.version_no, version.system, version.status, version.iteration_content, JSON.stringify(version.fields || {})].join(' ').toLowerCase();
        if (!query || searchable.indexOf(query) >= 0) pushResult('version', version.version_no || '未命名版本', (version.system || '-') + ' · ' + (version.status || '规划中'), version);
      });
    }
    return results.slice(0, 10);
  };
  var buildAiDemandImproveResults = function buildAiDemandImproveResults(text) {
    var raw = String(text || '').trim();
    var query = raw.replace(/^(帮我|请|我要|我想|给我)/, '').replace(/(完善|更新|补充|修改|调整|维护|一下|这个|这条|某个|一个|需求|Bug|bug|记录|事项|：|:)/g, ' ').trim().toLowerCase();
    var keywords = query.split(/\s+/).map(function (word) { return word.trim(); }).filter(function (word) { return word.length > 0; });
    var candidates = (items || []).filter(function (item) {
      if (!item || !isDemandCategory(item.tags)) return false;
      var fields = item.demand_fields || {};
      var searchable = [item.title, item.pinyin, item.current_log, item.associated_party, item.special, item.tags, fields.business_side, fields.owner, fields.record_type, fields.demand_type, fields.priority, fields.status].join(' ').toLowerCase();
      if (keywords.length === 0) return !isFinalWorkStatus(item.status);
      return keywords.some(function (word) { return searchable.indexOf(word) >= 0; }) || searchable.indexOf(query) >= 0;
    }).sort(function (a, b) {
      return new Date(b.updated_at || b.created_at || 0) - new Date(a.updated_at || a.created_at || 0);
    }).slice(0, 8);
    return candidates.map(function (item) {
      var fields = item.demand_fields || {};
      return {
        type: 'item',
        title: item.title,
        subtitle: (fields.record_type || fields.demand_type || '需求') + ' · ' + (fields.priority || '未标优先级') + ' · ' + (item.status || fields.status || '规划中'),
        raw: item,
        source: raw
      };
    });
  };
  var shouldTreatAsAiSearch = function shouldTreatAsAiSearch(text) {
    return /^(查|查询|搜索|找|找一下|帮我查|帮我找|看看|查看)|有哪些|列表|进行中|待跟进|多少/.test(text || '');
  };
  var shouldTreatAsExplicitAiCreate = function shouldTreatAsExplicitAiCreate(text) {
    return /录入|记录|创建|新增|新建|增加|添加|加一个|加一条|保存|我要录入|我要创建|我要新增|我要增加|需要录入|需要创建|需要新增|需要增加|帮我记录|帮我新增|帮我增加|帮我添加/.test(text || '');
  };
  var shouldTreatAsAiImproveDemand = function shouldTreatAsAiImproveDemand(text) {
    return /完善|更新|补充|修改|调整|维护/.test(text || '') && /需求|Bug|bug|记录|事项/.test(text || '');
  };
  var shouldTreatAsAiSummary = function shouldTreatAsAiSummary(text) {
    return /总结|周报|本周|下周|计划|复盘/.test(text || '');
  };
  var shouldTreatAsAiDraft = function shouldTreatAsAiDraft(text) {
    return /录入|记录|创建|新增|新建|增加|添加|需求|Bug|bug|会议|纪要|版本|专项|事务/.test(text || '');
  };
  var parseAiBulkVersionDemandCommand = function parseAiBulkVersionDemandCommand(text) {
    var raw = String(text || '').trim();
    if (!/\u7248\u672c|\u7248\u672c\u53f7/.test(raw) || !/\u6302|\u5173\u8054|\u7eb3\u5165|\u540c\u6b65|\u521b\u5efa/.test(raw) || !/\u9700\u6c42|Bug|bug/.test(raw)) return null;
    var system = /\u667a\u94fe|\u667a\u94fe\u5e73\u53f0|\u667a\u9a71|\u667a\u9a71\u5e73\u53f0/.test(raw) ? '\u667a\u94fe\u5e73\u53f0' : /\u6280\u672f/.test(raw) ? '\u6280\u672f\u4e2d\u53f0' : /\u4e1a\u52a1/.test(raw) ? '\u4e1a\u52a1\u4e2d\u53f0' : '';
    if (!system) return null;
    var versionMatch = raw.match(/[vV]?\d+(?:\.\d+){1,3}/);
    if (!versionMatch) return null;
    var pureVersion = versionMatch[0].replace(/^v/i, '');
    var versionNoText = 'V' + pureVersion;
    var normalizeBulkDemandTitle = function normalizeBulkDemandTitle(value) {
      return String(value || '').replace(/^\s*\u5c31\u662f\s*/, '').replace(/[\uff1b;\u3002]+\s*$/, '').trim();
    };
    var titles = [];
    raw.split(/\n+/).forEach(function (line) {
      var matched = String(line || '').match(/^\s*\d+[\u3001.\)\uff09]\s*(.+?)\s*[\uff1b;]?\s*$/);
      if (matched && matched[1]) {
        var normalizedTitle = normalizeBulkDemandTitle(matched[1]);
        if (normalizedTitle) titles.push(normalizedTitle);
      }
    });
    if (titles.length === 0) return null;
    return { system: system, versionNo: versionNoText, versionTitle: system + versionNoText, titles: titles };
  };
  var handleAiBulkVersionDemandCommand = function handleAiBulkVersionDemandCommand(text) {
    var parsed = parseAiBulkVersionDemandCommand(text);
    if (!parsed) return false;
    const creation = window.KorinDemandMeta.localStamp();
    var today = creation.created_at;
    var existingItems = items || [];
    var createdOrUpdatedItems = [];
    var nextItems = existingItems.slice();
    parsed.titles.forEach(function (title, idx) {
      var existingIndex = nextItems.findIndex(function (item) {
        return item && isDemandCategory(item.tags) && item.tags === parsed.system && String(item.title || '').trim() === title;
      });
      var baseId = existingIndex >= 0 ? nextItems[existingIndex].id : 'ai-demand-' + Date.now() + '-' + idx + '-' + Math.random().toString(16).slice(2);
      var baseItem = existingIndex >= 0 ? nextItems[existingIndex] : null;
      var nextDemandFields = _objectSpread(_objectSpread(_objectSpread({}, createEmptyDemandFields()), baseItem && baseItem.demand_fields || {}), {}, {
        system: parsed.system,
        record_type: '\u9700\u6c42',
        demand_type: '\u9700\u6c42',
        status: baseItem && baseItem.status || '\u89c4\u5212\u4e2d',
        iteration_version: parsed.versionTitle,
        version_no: parsed.versionTitle,
        planned_version: parsed.versionTitle
      });
      var nextItem = _objectSpread(_objectSpread({
        id: baseId,
        title: title,
        pinyin: title,
        current_log: title,
        logs: [{ log: title, date: today, attachments: [] }],
        associated_party: '',
        special: '',
        tags: parsed.system,
        attachments: [],
        ...(baseItem ? {} : creation),
        start_date: '',
        start_time: '',
        end_date: ''
      }, baseItem || {}), {}, {
        title: title,
        current_log: baseItem && baseItem.current_log || title,
        tags: parsed.system,
        demand_fields: nextDemandFields,
        updated_at: today,
        status: nextDemandFields.status || '\u89c4\u5212\u4e2d'
      });
      if (existingIndex >= 0) nextItems[existingIndex] = nextItem; else nextItems.unshift(nextItem);
      createdOrUpdatedItems.push(nextItem);
    });
    var linkedIds = createdOrUpdatedItems.map(function (item) { return item.id; });
    var existingVersion = (versionRecords || []).find(function (version) {
      var versionText = [version && version.version_no, version && version.fields && version.fields.version_no].join(' ');
      return version && version.system === parsed.system && (versionText.indexOf(parsed.versionNo) >= 0 || versionText.indexOf(parsed.versionTitle) >= 0);
    });
    var versionFieldsNext = _objectSpread(_objectSpread({}, createEmptyVersionFields()), existingVersion && existingVersion.fields || {}, {
      version_no: parsed.versionTitle,
      status: existingVersion && existingVersion.status || '\u89c4\u5212\u4e2d',
      iteration_content: parsed.titles.join('\n')
    });
    var nextVersion = _objectSpread(_objectSpread({
      id: existingVersion && existingVersion.id || 'ai-version-' + Date.now() + '-' + Math.random().toString(16).slice(2),
      system: parsed.system,
      version_no: parsed.versionTitle,
      iteration_content: parsed.titles.join('\n'),
      attachments: [],
      created_at: today
    }, existingVersion || {}), {}, {
      system: parsed.system,
      version_no: parsed.versionTitle,
      iteration_content: parsed.titles.join('\n'),
      fields: versionFieldsNext,
      linked_demand_ids: Array.from(new Set([].concat(_toConsumableArray(existingVersion && existingVersion.linked_demand_ids || []), _toConsumableArray(linkedIds)))),
      updated_at: today,
      status: versionFieldsNext.status || '\u89c4\u5212\u4e2d'
    });
    setItems(nextItems);
    setVersionRecords(function (prev) {
      var list = prev || [];
      if (existingVersion) return list.map(function (version) { return version.id === existingVersion.id ? nextVersion : version; });
      return [nextVersion].concat(_toConsumableArray(list));
    });
    openSavedVersionDetail(nextVersion);
    pushAiChatMessage({ role: 'assistant', kind: 'text', text: '\u5df2\u521b\u5efa/\u66f4\u65b0 ' + parsed.versionTitle + '\uff0c\u5e76\u5173\u8054 ' + createdOrUpdatedItems.length + ' \u6761\u9700\u6c42\u3002' });
    return true;
  };
  var handleOpenAiSearchResult = function handleOpenAiSearchResult(result) {
    if (!result) return;
    setAiChatOpen(false);
    if (result.type === 'version') {
      openSavedVersionDetail(result.raw);
    } else if (result.type === 'special') {
      openSavedSpecialDetail(result.raw && result.raw.name || result.title);
    } else {
      openSavedItemDetail(result.raw);
    }
  };
  var handleOpenAiImproveDemand = function handleOpenAiImproveDemand(result) {
    if (!result || !result.raw) return;
    setAiChatOpen(false);
    handleEditCurrentItem(result.raw);
  };
  var handleAiDraftEnterCreate = function handleAiDraftEnterCreate(message) {
    if (!message || !message.draft) return;
    applyAiDraftToForm(message.draft, message.source || '', !!message.usedFallback);
    setAiChatOpen(false);
  };
  var handleAiChatText = function handleAiChatText(text) {
    var cleanText = cleanAiText(text);
    if (!cleanText || aiChatBusy) return;
    pushAiChatMessage({ role: 'user', kind: 'text', text: cleanText });
    setAiChatInput('');
    if (!shouldTreatAsExplicitAiCreate(cleanText) && shouldTreatAsAiDraftCorrection(cleanText)) {
      var correctionContext = getLastAiDraftContext();
      var correctedDraftInfo = buildCorrectedAiDraft(correctionContext, cleanText);
      if (correctedDraftInfo) {
        pushAiChatMessage({ role: 'assistant', kind: 'draft', text: '好的，我沿用上一段内容，改按“' + correctedDraftInfo.label + '”来处理。请确认后进入创建页。', draft: correctedDraftInfo.draft, source: correctedDraftInfo.source, usedFallback: false });
        return;
      }
    }
    if (handleAiBulkVersionDemandCommand(cleanText)) {
      return;
    }
    if (shouldTreatAsAiDailySchedule(cleanText)) {
      pushAiChatMessage({ role: 'assistant', kind: 'summary', text: buildDailyScheduleAnswer(cleanText) });
      return;
    }
    if (shouldTreatAsAiRelationStats(cleanText)) {
      pushAiChatMessage({ role: 'assistant', kind: 'summary', text: buildAiRelationStatsAnswer(cleanText) });
      return;
    }
    if (shouldTreatAsAiCompletedWorkSummary(cleanText)) {
      setAiChatBusy(true);
      requestCompletedWorkReport(cleanText).then(function (reportText) {
        pushAiChatMessage({ role: 'assistant', kind: 'summary', text: reportText });
      }).finally(function () {
        setAiChatBusy(false);
      });
      return;
    }
    if (shouldTreatAsAiImproveDemand(cleanText)) {
      var improveResults = buildAiDemandImproveResults(cleanText);
      pushAiChatMessage({ role: 'assistant', kind: 'improve', text: improveResults.length > 0 ? '我找到这些可能需要完善的需求，选择一条进入更新页即可回显原内容。' : '没有匹配到要完善的需求。你可以换成更明确的需求标题或关键词。', results: improveResults });
      return;
    }
    if (shouldTreatAsAiSummary(cleanText)) {
      pushAiChatMessage({ role: 'assistant', kind: 'summary', text: buildWeeklyWorkSummary() });
      return;
    }
    if (shouldTreatAsAiSearch(cleanText) && !shouldTreatAsExplicitAiCreate(cleanText)) {
      var found = buildAiSearchResults(cleanText);
      pushAiChatMessage({ role: 'assistant', kind: 'results', text: found.length > 0 ? '我找到了这些相关记录：' : '暂时没有找到匹配的记录。你可以换一个关键词，比如 Ideas、版本号或关联方。', results: found });
      return;
    }
    if (!shouldTreatAsAiDraft(cleanText)) {
      var fallbackResults = buildAiSearchResults(cleanText);
      if (fallbackResults.length > 0) {
        pushAiChatMessage({ role: 'assistant', kind: 'results', text: '我按关键词帮你查到这些：', results: fallbackResults });
      } else {
        pushAiChatMessage({ role: 'assistant', kind: 'text', text: '我现在支持录入内容、查询记录、查看今天安排、总结本周工作和下周计划。你可以直接说“今天有什么安排”或“总结本周工作”。' });
      }
      return;
    }
    setAiChatBusy(true);
    var request = desktopApi && desktopApi.createAiDraft ? desktopApi.createAiDraft(cleanText) : Promise.reject(new Error('AI local service unavailable'));
    request.then(function (result) {
      var draft = getAiDraftPayload(result, cleanText);
      pushAiChatMessage({ role: 'assistant', kind: 'draft', text: '我识别到你要创建一条记录，请确认后进入创建页完善。', draft: draft, source: cleanText, usedFallback: false });
    }).catch(function (err) {
      console.error('AI chat draft failed', err);
      var localDraft = buildLocalAiDraft(cleanText);
      pushAiChatMessage({ role: 'assistant', kind: 'draft', text: 'AI 接口暂时不可用，我先用本地规则解析出一个草稿。', draft: localDraft, source: cleanText, usedFallback: true });
    }).finally(function () {
      setAiChatBusy(false);
    });
  };
  var handleAiChatSubmit = function handleAiChatSubmit(e) {
    e.preventDefault();
    handleAiChatText(aiChatInput);
  };
  var renderAiDraftSummary = function renderAiDraftSummary(draft) {
    draft = draft || {};
    var rows = [
      { label: '类型', value: draft.record_type || draft.category || draft.type || '待判断' },
      { label: '系统', value: draft.system || '' },
      { label: '优先级', value: draft.priority || '' },
      { label: '标题', value: draft.title || draft.meeting_topic || draft.version_no || '未命名记录' }
    ].filter(function (row) { return row.value; });
    return React.createElement('div', { className: 'space-y-2' }, rows.map(function (row) {
      return React.createElement('div', { key: row.label, className: 'flex gap-2 text-[12px] leading-relaxed' }, React.createElement('span', { className: 'w-14 shrink-0 text-[#86868B]' }, row.label), React.createElement('span', { className: 'flex-1 text-[#1D1D1F] font-medium' }, row.value));
    }));
  };
  var renderAiFloatingAssistant = function renderAiFloatingAssistant() {
    return null;
  };
  var renderAiAssistant = function renderAiAssistant() {
    var updateConfig = function updateConfig(key, value) {
      setAiConfig(function (prev) { return _objectSpread(_objectSpread({}, prev || {}), {}, _defineProperty({}, key, value)); });
    };
    var saveConfig = function saveConfig() {
      if (!desktopApi || !desktopApi.saveAiConfig) {
        setAiMessage('\u672C\u5730\u670D\u52A1\u672A\u8FDE\u63A5\uFF0C\u6682\u65F6\u65E0\u6CD5\u4FDD\u5B58 AI \u8BBE\u7F6E\u3002');
        return;
      }
      setAiBusy(true);
      setAiMessage('');
      desktopApi.saveAiConfig(aiConfig || {}).then(function (config) {
        setAiConfig(_objectSpread(_objectSpread({}, config || {}), {}, { apiKey: '' }));
        setAiMessage('AI \u8BBE\u7F6E\u5DF2\u4FDD\u5B58\u3002');
      }).catch(function (err) {
        setAiMessage(err && err.message ? err.message : 'AI \u8BBE\u7F6E\u4FDD\u5B58\u5931\u8D25\u3002');
      }).finally(function () { setAiBusy(false); });
    };
    var testConfig = function testConfig() {
      if (!desktopApi || !desktopApi.testAiConnection) {
        setAiMessage('\u672C\u5730\u670D\u52A1\u672A\u8FDE\u63A5\u3002');
        return;
      }
      setAiBusy(true);
      setAiMessage('');
      desktopApi.testAiConnection().then(function (result) {
        setAiMessage((result && result.message ? result.message : 'OK') + '');
      }).catch(function (err) {
        setAiMessage(err && err.message ? err.message : 'AI \u8FDE\u63A5\u6D4B\u8BD5\u5931\u8D25\u3002');
      }).finally(function () { setAiBusy(false); });
    };
    return renderWizardShell('AI \u8BBE\u7F6E', '\u914D\u7F6E\u516C\u53F8\u7EDF\u4E00 AI \u7F51\u5173\u540E\uFF0C\u4FE1\u606F\u5F55\u5165\u9996\u9875\u53EF\u4F7F\u7528\u667A\u80FD\u5F55\u5165\u3002', /*#__PURE__*/React.createElement('div', { className: 'w-full max-w-3xl mx-auto space-y-5' }, /*#__PURE__*/React.createElement('label', { className: 'flex items-center gap-3 text-[14px] text-[#1D1D1F]' }, /*#__PURE__*/React.createElement('input', { type: 'checkbox', checked: !!(aiConfig && aiConfig.enabled), onChange: function onChange(e) { return updateConfig('enabled', e.target.checked); } }), '\u542F\u7528 AI'), /*#__PURE__*/React.createElement(FloatingInput, { label: 'Base URL', value: aiConfig.baseUrl || '', onChange: function onChange(e) { return updateConfig('baseUrl', e.target.value); } }), /*#__PURE__*/React.createElement(FloatingInput, { label: 'Model', value: aiConfig.model || '', onChange: function onChange(e) { return updateConfig('model', e.target.value); } }), /*#__PURE__*/React.createElement(FloatingInput, { label: aiConfig.hasApiKey && aiConfig.apiKeyMasked ? 'API Key (' + aiConfig.apiKeyMasked + ')' : 'API Key', type: 'password', value: aiConfig.apiKey || '', onChange: function onChange(e) { return updateConfig('apiKey', e.target.value); } }), /*#__PURE__*/React.createElement('div', { className: 'flex items-center gap-3 pt-2' }, /*#__PURE__*/React.createElement('button', { type: 'button', onClick: saveConfig, disabled: aiBusy, className: 'rounded-full bg-[#0071E3] px-5 py-2 text-[13px] font-semibold text-white disabled:bg-[#C7C7CC]' }, '\u4FDD\u5B58\u8BBE\u7F6E'), /*#__PURE__*/React.createElement('button', { type: 'button', onClick: testConfig, disabled: aiBusy, className: 'rounded-full border border-[#D2D2D7] bg-white px-5 py-2 text-[13px] font-semibold text-[#1D1D1F] disabled:text-[#C7C7CC]' }, '\u6D4B\u8BD5\u8FDE\u63A5')), aiMessage && /*#__PURE__*/React.createElement('div', { className: 'rounded-2xl bg-[#F5F5F7] px-4 py-3 text-[13px] text-[#6E6E73]' }, aiMessage)));
  };
  var renderDemandBugWizard = function renderDemandBugWizard() { return null; };
  var renderAffairMeetingWizard = function renderAffairMeetingWizard() { return null; };
  var renderDailyAffairWizard = function renderDailyAffairWizard() { return null; };
  var renderMaterialRecordWizard = function renderMaterialRecordWizard() { return null; };
  var renderVersionSpecialWizard = function renderVersionSpecialWizard() { return null; };
  var renderDemandDetailFields = function renderDemandDetailFields(item) {
    if (!item || !isDemandCategory(item.tags)) return null;
    var fields = item.demand_fields || {};
    var rows = [{ label: "所属系统", value: fields.system || item.tags }, { label: "记录类型", value: fields.record_type || fields.demand_type }, { label: "优先级", value: fields.priority }, { label: "规划状态", value: fields.status || item.status }, { label: "需求接收时间", value: fields.received_date }, { label: "期望上线时间", value: fields.expected_launch_date || "\u5F85\u8865\u5145", keep: true }, { label: "对接业务端", value: fields.business_side || fields.owner }, { label: "需求价值", value: fields.demand_value, wide: true }].filter(function (row) { return row.keep || row.value; });
    if (rows.length === 0) return null;
    return /*#__PURE__*/React.createElement("div", {
      className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-5 rounded-2xl border border-[#E8E8ED] bg-[#F5F5F7]/50 p-5"
    }, rows.map(function (row) {
      return /*#__PURE__*/React.createElement("div", {
        key: row.label,
        className: row.wide ? "min-w-0 sm:col-span-2 lg:col-span-3" : "min-w-0"
      }, /*#__PURE__*/React.createElement("div", {
        className: "text-[11px] font-semibold tracking-wider uppercase text-[#86868B]"
      }, row.label), /*#__PURE__*/React.createElement("div", {
        className: row.wide ? "mt-2 text-sm leading-relaxed text-[#1D1D1F] whitespace-pre-wrap" : "mt-1 truncate text-sm font-medium text-[#1D1D1F]"
      }, row.value));
    }));
  };
  function createSubSpec(parentIt, subTitle, subOrder, requester) {
    if (!parentIt || !subTitle) return;
    var pf = parentIt.demand_fields || {};
    const creation = window.KorinDemandMeta.localStamp();
    var sys = String(parentIt.tags || pf.system || '智链平台');
    var newSub = {
      id: String(Date.now()) + '_' + Math.random().toString(36).slice(2, 6),
      title: String(subTitle).trim(),
      pinyin: String(subTitle).trim().toLowerCase(),
      tags: sys,
      status: '规划中',
      special: parentIt.special || '',
      current_log: '暂无进展记录',
      ...creation,
      updated_at: creation.created_at,
      logs: [],
      attachments: [],
      links: [],
      demand_fields: {
        system: sys,
        status: '规划中',
        priority: pf.priority || 'P1',
        system_module: pf.system_module || pf.module || '',
        module: pf.system_module || pf.module || '',
        wecom_quarter: pf.wecom_quarter || '',
        requester: String(requester || '').trim(),
        parent_id: String(parentIt.id),
        sub_order: Number(subOrder || 1)
      }
    };
    var nextItems = [newSub].concat(items || []);
    setItems(nextItems);
    saveAllImmediate(nextItems, adminSpecialShells, versionRecords);
  }

  var renderDemandItemDetail = function renderDemandItemDetail(item) {
    if (!item) return null;
    if (window.DemandDetailView) {
      var versionSuggestions = Array.from(new Set(
        (versionRecords || []).map(function (v) {
          var raw = String(v && (v.version_no || v.fields && v.fields.version_no) || '');
          var m = raw.match(/V\d+(?:\.\d+){1,3}/i);
          return m ? m[0].toUpperCase() : raw.trim();
        }).concat((items || []).map(function (it) {
          var f = it && it.demand_fields || {};
          var raw = String(f.iteration_version || f.version_no || '');
          var m = raw.match(/V\d+(?:\.\d+){1,3}/i);
          return m ? m[0].toUpperCase() : '';
        })).filter(Boolean)
      )).sort();
      var itemSys = String((item && (item.tags || (item.demand_fields && item.demand_fields.system))) || '').trim();
      var milestoneSuggestions = Array.from(new Set(
        getMilestonesForSystem(itemSys).map(function (m) { return typeof m === 'string' ? m : (m && m.name || ''); })
          .concat((items || []).filter(function (it) {
            return it && (!itemSys || String(it.tags || '').trim() === itemSys);
          }).map(function (it) { return it && it.special ? String(it.special).trim() : ''; }))
          .filter(Boolean)
      ));
      var moduleOptions = Array.from(new Set(
        getModulesForSystem(itemSys).filter(Boolean)
      ));

      return React.createElement(window.DemandDetailView, {
        item: item,
        allItems: items,
        versionRecords: versionRecords,
        versionSuggestions: versionSuggestions,
        milestoneSuggestions: milestoneSuggestions,
        moduleOptions: moduleOptions,
        onAiMatchMeta: function onAiMatchMeta(payload) { return handleAiMatchMeta(payload, item && item.id); },
        onOpenMetaDict: function onOpenMetaDict() { setMetaDictOpen(true); },
        onBack: function onBack() { setActiveItemPage(null); },
        onOpenItem: function onOpenItem(target) { if (target) setActiveItemPage(target); },
        onCreateSubSpec: createSubSpec,
        onLinkSubSpec: function onLinkSubSpec(childId, nextParentId, nextOrder) {
          if (!childId) return;
          var nextItems = (items || []).map(function (it) {
            if (!it || String(it.id) !== String(childId)) return it;
            var nextFields = Object.assign({}, it.demand_fields || {}, {
              parent_id: nextParentId ? String(nextParentId) : '',
              sub_order: nextParentId ? Number(nextOrder || 1) : 0
            });
            return Object.assign({}, it, { demand_fields: nextFields });
          });
          setItems(nextItems);
          if (activeItemPage && String(activeItemPage.id) === String(childId)) {
            var refreshedChild = nextItems.find(function (x) { return x && String(x.id) === String(childId); });
            if (refreshedChild) setActiveItemPage(refreshedChild);
          }
          saveAllImmediate(nextItems, adminSpecialShells, versionRecords);
        },
        onReorderSubSpecs: function onReorderSubSpecs(orderedChildIds) {
          if (!Array.isArray(orderedChildIds) || !orderedChildIds.length) return;
          var orderMap = {};
          orderedChildIds.forEach(function (cid, idx) { orderMap[String(cid)] = idx + 1; });
          var nextItems = (items || []).map(function (it) {
            if (!it || !orderMap[String(it.id)]) return it;
            var nextFields = Object.assign({}, it.demand_fields || {}, {
              sub_order: orderMap[String(it.id)]
            });
            return Object.assign({}, it, { demand_fields: nextFields });
          });
          setItems(nextItems);
          saveAllImmediate(nextItems, adminSpecialShells, versionRecords);
        },
        onSaveItem: function onSaveItem(updatedItem) {
          if (!updatedItem) return;
          var nextItems = (items || []).map(function (it) {
            return it && String(it.id) === String(updatedItem.id) ? updatedItem : it;
          });
          var nextVersions = syncVersionDatesFromDemands(nextItems, versionRecords);
          setItems(nextItems);
          if (nextVersions !== versionRecords) setVersionRecords(nextVersions);
          setActiveItemPage(updatedItem);
          saveAllImmediate(nextItems, adminSpecialShells, nextVersions);
        },
        onDeleteItem: function onDeleteItem(target) { handleDeleteCurrentItem(target); },
        onPreviewFile: function onPreviewFile(file) { setPreviewingFile(file); }
      });
    }
    return null;
  };
  var renderVersionRecordDetail = function renderVersionRecordDetail() { return null; };

  var handleSaveVersionFromModal = function handleSaveVersionFromModal(payload) {
    if (!payload || !payload.versionNo) return;
    var today = new Date().toISOString().slice(0, 10);
    var cleanNo = String(payload.versionNo || '').trim();
    var targetSys = normalizeDemandCategory(payload.system || '智链平台');
    var curVerUpper = normalizeVerBodyForMatch(cleanNo, targetSys).toUpperCase();
    var existingId = payload.existingRecordId || '';
    var existingRec = existingId ? (versionRecords || []).find(function (r) { return String(r.id) === String(existingId); }) : null;
    var prevSys = normalizeDemandCategory((existingRec && existingRec.system) || targetSys);
    var prevRawNo = String(payload.previousVersionNo || (existingRec && (existingRec.version_no || (existingRec.fields && existingRec.fields.version_no))) || '').trim();
    var prevVerUpper = normalizeVerBodyForMatch(prevRawNo, prevSys).toUpperCase();
    var selectedSet = new Set((payload.linkedDemandIds || []).map(String));
    var prevLinkedSet = new Set(existingRec && Array.isArray(existingRec.linked_demand_ids) ? existingRec.linked_demand_ids.map(String) : []);
    var clearMatchSet = new Set([prevVerUpper, curVerUpper].filter(Boolean));

    var nextRecord = {
      id: existingRec ? existingRec.id : ('ver-' + Date.now()),
      version_no: cleanNo,
      system: targetSys || '智链平台',
      status: payload.status || '规划中',
      planned_launch_time: payload.launchDate || '',
      actual_launch_time: payload.launchDate || '',
      linked_demand_ids: Array.from(selectedSet),
      created_at: existingRec && existingRec.created_at || today,
      updated_at: today,
      attachments: existingRec && existingRec.attachments || [],
      fields: _objectSpread(_objectSpread({}, existingRec && existingRec.fields || {}), {}, {
        version_no: cleanNo,
        status: payload.status || '规划中',
        planned_launch_time: payload.launchDate || '',
        actual_launch_time: payload.launchDate || '',
        acceptance_date: payload.acceptanceDate || '',
        dev_test_time: payload.acceptanceDate || '',
        dispatch_date: payload.dispatchDate || payload.reviewDate || '',
        review_time: payload.dispatchDate || payload.reviewDate || '',
        dev_date: payload.devDate || '',
        dev_start_time: payload.devDate || '',
        sit_date: payload.sitDate || '',
        sit_test_time: payload.sitDate || '',
        dispatch_manual: Boolean(payload.dispatchManual),
        dev_manual: Boolean(payload.devManual),
        sit_manual: Boolean(payload.sitManual),
        uat_manual: Boolean(payload.uatManual),
        launch_manual: Boolean(payload.launchManual),
        summary: payload.note || ''
      })
    };

    var baseVersions = existingRec
      ? (versionRecords || []).map(function (r) { return String(r.id) === String(existingRec.id) ? nextRecord : r; })
      : [nextRecord].concat(versionRecords || []);
    // Remove explicitly selected demands from other versions' linked_demand_ids
    var nextVersions = baseVersions.map(function (r) {
      if (!r || String(r.id) === String(nextRecord.id) || !Array.isArray(r.linked_demand_ids)) return r;
      var filtered = r.linked_demand_ids.filter(function (id) { return !selectedSet.has(String(id)); });
      return filtered.length === r.linked_demand_ids.length ? r : _objectSpread(_objectSpread({}, r), {}, { linked_demand_ids: filtered });
    });

    var verDerivedQuarter = deriveQuarterFromDate(payload.acceptanceDate || '');

    var nextItems = (items || []).map(function (it) {
      if (!isDemandRecordItem(it)) return it;
      var did = String(it.id);
      var df = it.demand_fields || {};
      var itSys = getItemSystemForVersion(it);
      var samePrevSys = !prevSys || !itSys || itSys === prevSys;
      var wasInThisVersion = prevLinkedSet.has(did) ||
        (samePrevSys && prevVerUpper && demandHasVersionToken(df, itSys, prevVerUpper)) ||
        (existingRec && samePrevSys && curVerUpper && demandHasVersionToken(df, itSys, curVerUpper));

      if (selectedSet.has(did)) {
        var nextDf = _objectSpread(_objectSpread({}, df), {}, {
          status: payload.status || df.status || it.status,
          iteration_version: cleanNo,
          version_no: cleanNo
        });
        if (nextDf.version && prevVerUpper && normalizeVerBodyForMatch(nextDf.version, itSys).toUpperCase() === prevVerUpper) {
          nextDf.version = cleanNo;
        }
        if (nextDf.planned_version && prevVerUpper && normalizeVerBodyForMatch(nextDf.planned_version, itSys).toUpperCase() === prevVerUpper) {
          nextDf.planned_version = cleanNo;
        }
        if (verDerivedQuarter) nextDf.wecom_quarter = verDerivedQuarter;
        return _objectSpread(_objectSpread({}, it), {}, {
          status: payload.status || it.status,
          updated_at: today,
          demand_fields: nextDf
        });
      }
      if (wasInThisVersion && samePrevSys) {
        var cleared = removeVersionTokenFromFields(df, itSys, clearMatchSet);
        if (!cleared.changed) return it;
        return _objectSpread(_objectSpread({}, it), {}, {
          updated_at: today,
          demand_fields: cleared.nextDf
        });
      }
      return it;
    });

    var existingFields = (existingRec && existingRec.fields) || {};
    var prevDispatch = String(existingFields.dispatch_date || existingFields.review_time || '').slice(0, 10);
    var prevDev = String(existingFields.dev_date || existingFields.dev_start_time || '').slice(0, 10);
    var prevSit = String(existingFields.sit_date || existingFields.sit_test_time || '').slice(0, 10);
    var prevAcc = String(existingFields.acceptance_date || existingFields.dev_test_time || existingFields.acceptance_time || '').slice(0, 10);
    var prevLaunch = String(existingFields.planned_launch_time || (existingRec && existingRec.planned_launch_time) || existingFields.actual_launch_time || (existingRec && existingRec.actual_launch_time) || '').slice(0, 10);

    var nextDispatchVal = String(payload.dispatchDate || payload.reviewDate || '').slice(0, 10);
    var nextDevVal = String(payload.devDate || '').slice(0, 10);
    var nextSitVal = String(payload.sitDate || '').slice(0, 10);
    var nextAccVal = String(payload.acceptanceDate || '').slice(0, 10);
    var nextLaunchVal = String(payload.launchDate || '').slice(0, 10);

    var reverseDatePatch = {};
    if (existingRec ? nextDispatchVal !== prevDispatch : Boolean(nextDispatchVal)) reverseDatePatch.dispatchDate = nextDispatchVal;
    if (existingRec ? nextDevVal !== prevDev : Boolean(nextDevVal)) reverseDatePatch.devDate = nextDevVal;
    if (existingRec ? nextSitVal !== prevSit : Boolean(nextSitVal)) reverseDatePatch.sitDate = nextSitVal;
    if (existingRec ? nextAccVal !== prevAcc : Boolean(nextAccVal)) reverseDatePatch.acceptanceDate = nextAccVal;
    if (existingRec ? nextLaunchVal !== prevLaunch : Boolean(nextLaunchVal)) reverseDatePatch.launchDate = nextLaunchVal;

    nextItems = syncDemandDatesFromVersion(nextItems, nextRecord, reverseDatePatch, today);
    nextVersions = syncVersionDatesFromDemands(nextItems, nextVersions);

    setVersionRecords(nextVersions);
    setItems(nextItems);
    saveAllImmediate(nextItems, adminSpecialShells, nextVersions);
  };

  var handleDeleteVersionRecord = function handleDeleteVersionRecord(record) {
    if (!record || !record.id) return;
    pendingDeletes.current.versions.add(String(record.id));
    var today = new Date().toISOString().slice(0, 10);
    var delSys = normalizeDemandCategory(record.system || '');
    var delRawNo = String(record.version_no || (record.fields && record.fields.version_no) || '').trim();
    var delVerUpper = normalizeVerBodyForMatch(delRawNo, delSys).toUpperCase();
    var delLinkedSet = new Set(Array.isArray(record.linked_demand_ids) ? record.linked_demand_ids.map(String) : []);
    var delMatchSet = new Set([delVerUpper].filter(Boolean));
    var nextVersions = (versionRecords || []).filter(function (r) { return String(r.id) !== String(record.id); });
    var nextItems = (items || []).map(function (it) {
      if (!isDemandRecordItem(it)) return it;
      var df = it.demand_fields || {};
      var itSys = getItemSystemForVersion(it);
      if (delSys && itSys && itSys !== delSys) return it;
      var isMatched = delLinkedSet.has(String(it.id)) || (delVerUpper && demandHasVersionToken(df, itSys, delVerUpper));
      if (!isMatched) return it;
      var cleared = removeVersionTokenFromFields(df, itSys, delMatchSet);
      if (!cleared.changed) return it;
      return _objectSpread(_objectSpread({}, it), {}, {
        updated_at: today,
        demand_fields: cleared.nextDf
      });
    });
    setVersionRecords(nextVersions);
    setItems(nextItems);
    saveAllImmediate(nextItems, adminSpecialShells, nextVersions);
  };

  var renderVersionManagementPage = function renderVersionManagementPage(embedMode, renderLeadingContent) {
    var h = React.createElement;
    var now = new Date();
    var today = now.toISOString().slice(0, 10);
    var currentYear = now.getFullYear();
    var systemName = activeVersionManageSystem === '__all__' ? '' : activeVersionManageSystem || (currentTab === 'business' ? '\u4E1A\u52A1\u4E2D\u53F0' : currentTab === 'intelligent' ? '\u667A\u94FE\u5E73\u53F0' : currentTab === 'tech' ? '\u6280\u672F\u4E2D\u53F0' : '');
    var currentPlatformFilter = versionPlatformFilter || systemName || '';

    var normalizeVersionStatus = function normalizeVersionStatus(status) {
      var text = String(status || '\u89C4\u5212\u4E2D').trim();
      if (text.indexOf('\u53D6\u6D88') >= 0 || text.indexOf('\u4F5C\u5E9F') >= 0) return '\u5DF2\u53D6\u6D88';
      if (text.indexOf('\u4E0A\u7EBF') >= 0 || text.indexOf('\u5B8C\u6210') >= 0 || text.indexOf('\u5B8C\u6BD5') >= 0) return '\u5DF2\u4E0A\u7EBF';
      if (text.indexOf('\u6D4B\u8BD5') >= 0 || text.indexOf('SIT') >= 0 || text.indexOf('UAT') >= 0 || text.indexOf('\u63D0\u6D4B') >= 0) return '\u6D4B\u8BD5\u4E2D';
      if (text.indexOf('\u5F85\u7814\u53D1') >= 0 || text.indexOf('\u5C31\u7EEA') >= 0) return '\u5F85\u7814\u53D1\u5C31\u7EEA';
      if (text.indexOf('\u9700\u6C42\u8BBE\u8BA1') >= 0) return '\u9700\u6C42\u8BBE\u8BA1\u4E2D';
      if (text.indexOf('\u7814\u53D1') >= 0 || text.indexOf('\u8FDB\u884C') >= 0 || text.indexOf('\u5904\u7406') >= 0) return '\u7814\u53D1\u4E2D';
      return '\u89C4\u5212\u4E2D';
    };

    var getVersionLaunchDate = function getVersionLaunchDate(version) {
      var fields = version && version.fields || {};
      var raw = fields.actual_launch_time || version.actual_launch_time || fields.planned_launch_time || version.planned_launch_time || fields.launch_time || '';
      var text = String(raw || '').trim();
      var matched = text.match(/\d{4}-\d{2}-\d{2}/);
      return matched ? matched[0] : '';
    };

    var cleanVersionText = function cleanVersionText(value) {
      return String(value || '').replace(/<img\b[^>]*>/gi, ' [\u56FE\u7247] ').replace(/<br\s*\/?\s*>/gi, '\n').replace(/<\/(p|div|li|h[1-6])>/gi, '\n').replace(/<[^>]+>/g, '').replace(/&nbsp;/gi, ' ').replace(/&amp;/gi, '&').replace(/[ \t]+/g, ' ').replace(/\n\s*\n+/g, '\n').trim();
    };

    var getVersionLinkedDemands = function getVersionLinkedDemands(version) {
      var fields = version && version.fields || {};
      var explicitIds = Array.isArray(version && version.linked_demand_ids) ? version.linked_demand_ids.map(function (id) { return String(id); }) : [];
      var versionNo = String(version && (version.version_no || fields.version_no) || '').trim();
      return (items || []).filter(function (item) {
        if (!item || !isDemandCategory(item.tags)) return false;
        if (explicitIds.includes(String(item.id))) return true;
        var itemFields = item.demand_fields || {};
        var itemVersionText = [itemFields.iteration_version, itemFields.version, itemFields.version_no, itemFields.planned_version].filter(Boolean).join(' / ');
        return versionNo && itemVersionText.indexOf(versionNo) >= 0;
      });
    };

    // 所有平台过滤后的版本
    var filteredVersions = (versionRecords || []).filter(function (v) {
      if (!v) return false;
      if (currentPlatformFilter && v.system !== currentPlatformFilter) return false;
      return true;
    }).sort(function (a, b) {
      var dateA = getVersionLaunchDate(a) || '9999-12-31';
      var dateB = getVersionLaunchDate(b) || '9999-12-31';
      return String(dateA).localeCompare(String(dateB));
    });

    // 收集所有已绑定的需求ID和版本号
    var assignedDemandIdSet = new Set();
    var allExistingVersionNos = new Set();
    (versionRecords || []).forEach(function (v) {
      var vNo = String(v && (v.version_no || v.fields && v.fields.version_no) || '').trim();
      if (vNo) allExistingVersionNos.add(vNo);
      var ids = Array.isArray(v && v.linked_demand_ids) ? v.linked_demand_ids : [];
      ids.forEach(function (id) { assignedDemandIdSet.add(String(id)); });
    });

    // 第一列：待规划需求（没有挂任何版本的有效需求）
    var unassignedDemands = (items || []).filter(function (item) {
      if (!item || !isDemandCategory(item.tags)) return false;
      if (isFinalWorkStatus(item.status)) return false;
      if (assignedDemandIdSet.has(String(item.id))) return false;
      var fields = item.demand_fields || {};
      var itemVersion = String(fields.iteration_version || fields.version || fields.version_no || fields.planned_version || '').trim();
      if (itemVersion && allExistingVersionNos.has(itemVersion)) return false;
      if (currentPlatformFilter && item.tags !== currentPlatformFilter) return false;
      return true;
    }).sort(function (a, b) {
      return new Date(b.created_at || b.updated_at || 0) - new Date(a.created_at || a.updated_at || 0);
    });

    // 看板各阶段版本划分
    var planningVersions = filteredVersions.filter(function (v) {
      var s = normalizeVersionStatus(v.status || v.fields && v.fields.status);
      return s === '\u89C4\u5212\u4E2D' || s === '\u5F85\u7814\u53D1\u5C31\u7EEA' || s === '\u9700\u6C42\u8BBE\u8BA1\u4E2D';
    });

    var devVersions = filteredVersions.filter(function (v) {
      var s = normalizeVersionStatus(v.status || v.fields && v.fields.status);
      return s === '\u7814\u53D1\u4E2D';
    });

    var testVersions = filteredVersions.filter(function (v) {
      var s = normalizeVersionStatus(v.status || v.fields && v.fields.status);
      return s === '\u6D4B\u8BD5\u4E2D';
    });

    // 全部已发布版本（按上线日期降序）
    var releasedVersions = filteredVersions.filter(function (v) {
      var s = normalizeVersionStatus(v.status || v.fields && v.fields.status);
      return s === '\u5DF2\u4E0A\u7EBF';
    }).sort(function (a, b) {
      var dateA = getVersionLaunchDate(a) || '0000-00-00';
      var dateB = getVersionLaunchDate(b) || '0000-00-00';
      return String(dateB).localeCompare(String(dateA));
    });

    // 统计指标
    var totalCoveredDemandCount = new Set(filteredVersions.reduce(function (ids, v) {
      var linked = getVersionLinkedDemands(v);
      return ids.concat(linked.map(function (d) { return d.id; }));
    }, [])).size;

    var openDemandCreateWizard = function openDemandCreateWizard() {
      setDemandCreateOpen(true);
    };

    var openVersionCreateWizard = function openVersionCreateWizard() {
      setInputOrigin({ label: '\u8FED\u4EE3\u7248\u672C\u770B\u677F', returnTab: 'demand', demandOverviewMode: 'versions' });
      versionDetailReturnRef.current = { currentTab: 'demand', demandOverviewMode: 'versions', historyLength: (navigationHistoryRef.current || []).length };
      setEditingVersionId(null);
      setVersionSpecialWizardType('\u9700\u6C42\u7248\u672C');
      setVersionSpecialWizardSystem(currentPlatformFilter || '\u667A\u94FE\u5E73\u53F0');
      setVersionSpecialWizardSpecialType('');
      setVersionSpecialWizardLoading(false);
      setVersionSpecialWizardFormReady(false);
      setVersionFields(createEmptyVersionFields());
      setVersionAttachments([]);
      setActiveVersionPage(null);
      setCurrentTab('input');
      return setSelectedInputCategory('__versionSpecialWizard');
    };

    var handleEditVersionItem = function handleEditVersionItem(version) {
      if (!version) return;
      var fields = version.fields || {};
      versionDetailReturnRef.current = { currentTab: 'demand', demandOverviewMode: 'versions', historyLength: (navigationHistoryRef.current || []).length };
      setEditingVersionId(version.id || null);
      setVersionSpecialWizardType('\u9700\u6C42\u7248\u672C');
      setVersionSpecialWizardSystem(version.system || currentPlatformFilter || '');
      setVersionSpecialWizardSpecialType('');
      setVersionSpecialWizardLoading(false);
      setVersionSpecialWizardFormReady(true);
      setVersionFields(_objectSpread(_objectSpread({}, createEmptyVersionFields()), fields, {
        version_no: version.version_no || fields.version_no || '',
        status: normalizeVersionStatus(version.status || fields.status),
        iteration_content: version.iteration_content || fields.iteration_content || ''
      }));
      setVersionAttachments(version.attachments || []);
      setActiveVersionPage(null);
      setCurrentTab('input');
      return setSelectedInputCategory('__versionSpecialWizard');
    };

    var handleDeleteVersionItem = function handleDeleteVersionItem(version) {
      if (!version || !version.id) return;
      if (!window.confirm('Delete this release? It will be removed from Releases.')) return;
      handleDeleteVersionRecord(version);
      setVersionActionMenuId(null);
    };

    // 拖拽推进版本状态的核心方法
    var moveVersionToColumn = function moveVersionToColumn(versionId, targetColType) {
      var colStatusMap = {
        'plan': '\u89C4\u5212\u4E2D',
        'dev': '\u7814\u53D1\u4E2D',
        'test': '\u6D4B\u8BD5\u4E2D',
        'released': '\u5DF2\u4E0A\u7EBF'
      };
      var nextStatus = colStatusMap[targetColType];
      if (!nextStatus) return;

      setVersionRecords(function (prev) {
        var nextVersions = (prev || []).map(function (record) {
          if (record.id !== versionId) return record;
          var nextFields = _objectSpread(_objectSpread({}, record.fields || {}), {}, { status: nextStatus });
          return _objectSpread(_objectSpread({}, record), {}, { status: nextStatus, updated_at: today, fields: nextFields });
        });
        saveAllImmediate(items, adminSpecialShells, nextVersions);
        return nextVersions;
      });
    };

    var handleAdvanceVersionStatus = function handleAdvanceVersionStatus(versionOrView, nextStatus) {
      if (!versionOrView || !nextStatus) return;
      var rawRec = versionOrView.record ? versionOrView.record : (versionOrView.id ? versionOrView : null);
      var targetSys = normalizeDemandCategory(versionOrView.system || (rawRec && rawRec.system) || '');
      var rawVerNo = String(versionOrView.versionNo || (rawRec && (rawRec.version_no || (rawRec.fields && rawRec.fields.version_no))) || '').trim();
      var targetVerUpper = normalizeVerBodyForMatch(rawVerNo, targetSys).toUpperCase();
      var linkedIdSet = new Set();
      if (Array.isArray(versionOrView.linkedDemands)) {
        versionOrView.linkedDemands.forEach(function (d) { if (d && d.id) linkedIdSet.add(String(d.id)); });
      }
      if (rawRec && Array.isArray(rawRec.linked_demand_ids)) {
        rawRec.linked_demand_ids.forEach(function (id) { linkedIdSet.add(String(id)); });
      }

      var foundReal = false;
      var nextVersions = (versionRecords || []).map(function (record) {
        if (!rawRec || record.id !== rawRec.id) return record;
        foundReal = true;
        var nextFields = _objectSpread(_objectSpread({}, record.fields || {}), {}, { status: nextStatus });
        return _objectSpread(_objectSpread({}, record), {}, { status: nextStatus, updated_at: today, fields: nextFields });
      });
      if (!foundReal && targetVerUpper) {
        var vSys = targetSys || '智链平台';
        var fullName = String(versionOrView.displayName || rawVerNo).trim();
        var newVerRec = {
          id: 'ver-' + Date.now(),
          version_no: fullName,
          system: vSys,
          status: nextStatus,
          planned_launch_time: versionOrView.launchDate || '',
          actual_launch_time: versionOrView.launchDate || '',
          linked_demand_ids: Array.from(linkedIdSet),
          updated_at: today,
          fields: {
            version_no: fullName,
            system: vSys,
            status: nextStatus,
            acceptance_date: versionOrView.acceptanceDate || '',
            dev_test_time: versionOrView.acceptanceDate || '',
            planned_launch_time: versionOrView.launchDate || '',
            actual_launch_time: versionOrView.launchDate || ''
          }
        };
        nextVersions = [newVerRec].concat(nextVersions);
      }

      // 版本状态切换时，按同系统 + 规范化精确版本号同步更新关联需求状态（绝不误改其他系统或 V2.10 等前缀版本）
      var nextItems = (items || []).map(function (it) {
        if (!isDemandRecordItem(it)) return it;
        var df = it.demand_fields || {};
        var itSys = getItemSystemForVersion(it);
        var sameSys = !targetSys || !itSys || itSys === targetSys;
        var isLinked = linkedIdSet.has(String(it.id)) || (sameSys && Boolean(targetVerUpper) && demandHasVersionToken(df, itSys, targetVerUpper));
        if (!isLinked) return it;
        return _objectSpread(_objectSpread({}, it), {}, {
          status: nextStatus,
          updated_at: today,
          demand_fields: _objectSpread(_objectSpread({}, df), {}, { status: nextStatus })
        });
      });

      setVersionRecords(nextVersions);
      setItems(nextItems);
      saveAllImmediate(nextItems, adminSpecialShells, nextVersions);
    };

    var handleUpdateVersionDates = function handleUpdateVersionDates(version, patch) {
      if (!version || !patch) return;
      var nextVersions;
      if (version.id) {
        nextVersions = (versionRecords || []).map(function (record) {
          if (record.id !== version.id) return record;
          var nextFields = _objectSpread({}, record.fields || {});
          if (patch.dispatchDate !== undefined) {
            nextFields.dispatch_date = patch.dispatchDate;
            nextFields.review_time = patch.dispatchDate;
            nextFields.dispatch_manual = patch.dispatchManual !== undefined ? Boolean(patch.dispatchManual) : true;
          }
          if (patch.devDate !== undefined) {
            nextFields.dev_date = patch.devDate;
            nextFields.dev_start_time = patch.devDate;
            nextFields.dev_manual = patch.devManual !== undefined ? Boolean(patch.devManual) : true;
          }
          if (patch.sitDate !== undefined) {
            nextFields.sit_date = patch.sitDate;
            nextFields.sit_test_time = patch.sitDate;
            nextFields.sit_manual = patch.sitManual !== undefined ? Boolean(patch.sitManual) : true;
          }
          if (patch.launchDate !== undefined) {
            nextFields.planned_launch_time = patch.launchDate;
            nextFields.actual_launch_time = patch.launchDate;
            nextFields.launch_manual = patch.launchManual !== undefined ? Boolean(patch.launchManual) : true;
          }
          if (patch.acceptanceDate !== undefined) {
            nextFields.dev_test_time = patch.acceptanceDate;
            nextFields.acceptance_date = patch.acceptanceDate;
            nextFields.uat_manual = patch.uatManual !== undefined ? Boolean(patch.uatManual) : true;
          }
          return _objectSpread(_objectSpread({}, record), {}, {
            planned_launch_time: patch.launchDate !== undefined ? patch.launchDate : record.planned_launch_time,
            actual_launch_time: patch.launchDate !== undefined ? patch.launchDate : record.actual_launch_time,
            updated_at: today,
            fields: nextFields
          });
        });
      } else {
        var verTitle = version.displayName || version.versionNo || '';
        if (!verTitle) return;
        var initDispatch = patch.dispatchDate !== undefined ? patch.dispatchDate : (version.dispatchDate || '');
        var initDev = patch.devDate !== undefined ? patch.devDate : (version.devDate || '');
        var initSit = patch.sitDate !== undefined ? patch.sitDate : (version.sitDate || '');
        var initAcc = patch.acceptanceDate !== undefined ? patch.acceptanceDate : (version.acceptanceDate || '');
        var initLaunch = patch.launchDate !== undefined ? patch.launchDate : (version.launchDate || '');
        var newVerRecord = {
          id: 'ver-' + Date.now(),
          version_no: verTitle,
          system: version.system || '智链平台',
          status: version.status || '规划中',
          planned_launch_time: initLaunch,
          actual_launch_time: initLaunch,
          linked_demand_ids: Array.isArray(version.linkedDemandIds) ? version.linkedDemandIds.map(String) : [],
          created_at: today,
          updated_at: today,
          attachments: [],
          fields: {
            version_no: verTitle,
            status: version.status || '规划中',
            planned_launch_time: initLaunch,
            actual_launch_time: initLaunch,
            dispatch_date: initDispatch,
            review_time: initDispatch,
            dev_date: initDev,
            dev_start_time: initDev,
            sit_date: initSit,
            sit_test_time: initSit,
            acceptance_date: initAcc,
            dev_test_time: initAcc,
            dispatch_manual: patch.dispatchDate !== undefined ? (patch.dispatchManual !== undefined ? Boolean(patch.dispatchManual) : true) : false,
            dev_manual: patch.devDate !== undefined ? (patch.devManual !== undefined ? Boolean(patch.devManual) : true) : false,
            sit_manual: patch.sitDate !== undefined ? (patch.sitManual !== undefined ? Boolean(patch.sitManual) : true) : false,
            uat_manual: patch.acceptanceDate !== undefined ? (patch.uatManual !== undefined ? Boolean(patch.uatManual) : true) : false,
            launch_manual: patch.launchDate !== undefined ? (patch.launchManual !== undefined ? Boolean(patch.launchManual) : true) : false
          }
        };
        nextVersions = [newVerRecord].concat(versionRecords || []);
      }

      var reverseDatePatch = {};
      if (patch.dispatchDate !== undefined) reverseDatePatch.dispatchDate = patch.dispatchDate;
      if (patch.devDate !== undefined) reverseDatePatch.devDate = patch.devDate;
      if (patch.sitDate !== undefined) reverseDatePatch.sitDate = patch.sitDate;
      if (patch.acceptanceDate !== undefined) reverseDatePatch.acceptanceDate = patch.acceptanceDate;
      if (patch.launchDate !== undefined) reverseDatePatch.launchDate = patch.launchDate;

      var nextItems = syncDemandDatesFromVersion(items, version, reverseDatePatch, today);
      if (nextItems !== items) {
        setItems(nextItems);
      }

      setVersionRecords(nextVersions);
      saveAllImmediate(nextItems, adminSpecialShells, nextVersions);
    };

    var handleAssignDemandToVersion = function handleAssignDemandToVersion(demand, targetVersion) {
      if (!demand || !targetVersion) return;
      var demandId = String(demand.id);
      var demandSys = getItemSystemForVersion(demand);
      var demandDf = demand.demand_fields || {};
      var oldMatchUpperSet = new Set();

      // Collect old versions that previously claimed this demand (explicitly or by same-system version token) and detach from them.
      var nextVersions = (versionRecords || []).map(function (v) {
        if (!v) return v;
        var vLinked = Array.isArray(v.linked_demand_ids) ? v.linked_demand_ids.map(function (id) { return String(id); }) : [];
        if (String(v.id) === String(targetVersion.id)) {
          var added = vLinked.indexOf(demandId) >= 0 ? vLinked : vLinked.concat([demandId]);
          return _objectSpread(_objectSpread({}, v), {}, { linked_demand_ids: added, updated_at: today });
        }
        var vSys = normalizeDemandCategory(v.system || '');
        var vRawNo = String(v.version_no || (v.fields && v.fields.version_no) || '').trim();
        var vUpper = normalizeVerBodyForMatch(vRawNo, vSys || demandSys).toUpperCase();
        var hadExplicit = vLinked.indexOf(demandId) >= 0;
        var sameSys = !vSys || !demandSys || vSys === demandSys;
        var hadToken = sameSys && Boolean(vUpper) && demandHasVersionToken(demandDf, demandSys, vUpper);
        if ((hadExplicit || hadToken) && vUpper) {
          oldMatchUpperSet.add(vUpper);
        }
        if (hadExplicit) {
          return _objectSpread(_objectSpread({}, v), {}, {
            linked_demand_ids: vLinked.filter(function (id) { return id !== demandId; }),
            updated_at: today
          });
        }
        return v;
      });

      var vNo = String(targetVersion.version_no || (targetVersion.fields && targetVersion.fields.version_no) || '').trim();
      var tvf = targetVersion.fields || {};
      var verAcc = String(tvf.acceptance_date || tvf.dev_test_time || tvf.acceptance_time || '').slice(0, 10);
      var derivedQ = deriveQuarterFromDate(verAcc);
      var nextItems = items;
      if (vNo) {
        nextItems = (items || []).map(function (it) {
          if (String(it.id) !== demandId) return it;
          var df = _objectSpread({}, it.demand_fields || {});
          var itSys = getItemSystemForVersion(it);
          var hadOnlyPlanned = !String(df.iteration_version || '').trim() && !String(df.version_no || '').trim() && Boolean(String(df.planned_version || '').trim());
          if (oldMatchUpperSet.size > 0) {
            var replaced = replaceVersionTokenInFields(df, itSys, oldMatchUpperSet, vNo);
            df = replaced.nextDf;
          }
          df.iteration_version = vNo;
          df.version_no = vNo;
          if (hadOnlyPlanned) {
            df.planned_version = vNo;
          }
          if (derivedQ) df.wecom_quarter = derivedQ;
          return _objectSpread(_objectSpread({}, it), {}, { demand_fields: df, updated_at: today });
        });
        setItems(nextItems);
      }
      nextVersions = syncVersionDatesFromDemands(nextItems, nextVersions);
      setVersionRecords(nextVersions);
      saveAllImmediate(nextItems, adminSpecialShells, nextVersions);
      setVersionActionMenuId(null);
    };

    var renderMetric = function renderMetric(label, value, note, color) {
      var accent = color || '#0022AB';
      return h('article', { key: label, className: 'lk-metric-card' },
        h('div', { className: 'flex items-center justify-between gap-2' },
          h('span', { className: 'text-[11px] font-medium text-[#64748B]' }, label),
          h('span', { className: 'h-1.5 w-1.5 rounded-full shrink-0', style: { backgroundColor: accent } })
        ),
        h('div', { className: 'mt-2 flex items-end justify-between gap-1.5' },
          h('span', { className: 'lk-metric-value text-[22px] font-bold leading-none text-[#0F172A]' }, value),
          note && h('span', {
            className: 'rounded-full px-2 py-0.5 text-[10.5px] font-medium whitespace-nowrap',
            style: { color: accent, backgroundColor: accent + '14' }
          }, note)
        )
      );
    };

    // 渲染单条未挂版本的待规划需求卡片（支持拖拽直接投喂给任意版本！）
    var renderUnassignedDemandCard = function renderUnassignedDemandCard(demand) {
      var fields = demand.demand_fields || {};
      var priority = fields.priority || 'P1';
      var isMenuOpen = versionActionMenuId === 'demand-assign-' + demand.id;
      var isDraggingThisDemand = demandDraggingId === demand.id;
      var activeCandidateVersions = filteredVersions.filter(function (v) {
        return normalizeVersionStatus(v.status || v.fields && v.fields.status) !== '\u5DF2\u4E0A\u7EBF';
      });

      return h('div', {
        key: demand.id,
        draggable: true,
        onDragStart: function onDragStart(e) {
          setDemandDraggingId(demand.id);
          setVersionDraggingId(null);
          if (e.dataTransfer) {
            e.dataTransfer.effectAllowed = 'copy';
            e.dataTransfer.setData('text/plain', JSON.stringify({ type: 'demand', id: demand.id }));
          }
        },
        onDragEnd: function onDragEnd() {
          setDemandDraggingId(null);
          setDemandDropTargetVersionId(null);
        },
        className: 'group relative cursor-grab active:cursor-grabbing select-none rounded-[16px] border border-[#E5E5EA] bg-white p-3.5 shadow-[0_2px_10px_rgba(0,0,0,0.02)] transition-all hover:border-[#BFC8D4] hover:shadow-[0_8px_20px_rgba(0,0,0,0.04)] ' + (isDraggingThisDemand ? 'opacity-35 scale-[0.98]' : '')
      },
        h('div', { className: 'flex items-start justify-between gap-2' },
          h('button', {
            type: 'button',
            onClick: function onClick() { setActiveItemPage(demand); },
            className: 'text-left text-[14px] font-bold leading-snug text-[#1D1D1F] hover:text-[#0066CC] hover:underline'
          }, demand.title || '\u672A\u547D\u540D\u9700\u6C42'),
          h('span', {
            className: 'shrink-0 rounded-md px-1.5 py-0.5 text-[10px] font-bold ' +
              (priority === 'P0' ? 'bg-[#FFF2F4] text-[#D70015] border border-[#FFD5DA]' :
                priority === 'P1' ? 'bg-[#FFF7EC] text-[#B66400] border border-[#FDE3B8]' :
                  'bg-[#F5F5F7] text-[#6E6E73] border border-[#E5E5EA]')
          }, priority)
        ),
        h('div', { className: 'mt-2 flex flex-wrap items-center gap-1.5 text-[11px] text-[#86868B]' },
          demand.tags && h('span', { className: 'rounded bg-[#F5F5F7] px-1.5 py-0.5 text-[10px] font-medium text-[#515154]' }, demand.tags),
          fields.business_side && h('span', null, fields.business_side),
          h('span', { className: 'text-[#C7C7CC]' }, '·'),
          h('span', null, demand.created_at ? demand.created_at.slice(5) : '\u672A\u8BB0\u5F55')
        ),
        h('div', { className: 'mt-3 flex items-center justify-between border-t border-[#F2F2F5] pt-2.5' },
          h('div', { className: 'relative' },
            h('button', {
              type: 'button',
              onClick: function onClick(e) {
                e.stopPropagation();
                setVersionActionMenuId(isMenuOpen ? null : 'demand-assign-' + demand.id);
              },
              className: 'inline-flex items-center gap-1 rounded-full border border-[#DFE8F4] bg-[#F3F7FC] px-2.5 py-1 text-[11px] font-semibold text-[#1769C2] hover:bg-[#E4EEFB] transition-colors'
            }, '+ \u5212入版本'),
            isMenuOpen && h('div', { className: 'absolute left-0 top-[32px] z-30 min-w-[200px] rounded-xl border border-[#DFE8F4] bg-white p-1.5 shadow-[0_12px_32px_rgba(0,0,0,0.12)] animate-scaleUp' },
              h('div', { className: 'px-2.5 py-1 text-[10px] font-bold text-[#86868B]' }, '\u9009\u62E9\u76EE\u6807\u7248\u672C (\u6216\u76F4\u63A5\u62D6\u62FD)'),
              activeCandidateVersions.length > 0 ? activeCandidateVersions.map(function (cv) {
                var cvTitle = cv.version_no || cv.fields && cv.fields.version_no || '\u672A\u547D\u540D';
                return h('button', {
                  key: cv.id,
                  type: 'button',
                  onClick: function onClick() { handleAssignDemandToVersion(demand, cv); },
                  className: 'flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-[12px] font-medium text-[#1D1D1F] hover:bg-[#F3F7FC] hover:text-[#1769C2]'
                },
                  h('span', { className: 'truncate' }, cvTitle),
                  h('span', { className: 'ml-2 shrink-0 text-[10px] text-[#86868B]' }, cv.system || '')
                );
              }) : h('div', { className: 'px-2.5 py-2 text-[11px] text-[#86868B]' }, '\u6682\u65E0\u5728\u7814\u7248\u672C\uFF0C\u8BF7\u5148\u65B0\u589E')
            )
          ),
          h('button', {
            type: 'button',
            onClick: function onClick() { setActiveItemPage(demand); },
            className: 'text-[11px] text-[#86868B] hover:text-[#0066CC] hover:underline'
          }, '\u8BE6\u60C5 →')
        )
      );
    };

    // 渲染版本大卡片（全面支持拖拽流转生命周期 + 接收待规划需求拖入！）
    var renderVersionCardWithDemands = function renderVersionCardWithDemands(version, colType) {
      var fields = version.fields || {};
      var status = normalizeVersionStatus(version.status || fields.status);
      var launchDate = getVersionLaunchDate(version);
      var linkedDemands = getVersionLinkedDemands(version);
      var versionTitle = version.version_no || fields.version_no || '\u672A\u547D\u540D\u7248\u672C';

      var isDraggingThisVersion = versionDraggingId === version.id;
      var isDemandHoveringThisVersion = demandDropTargetVersionId === version.id;

      var isExpanded = Boolean(expandedVersionDemands[version.id]);
      var maxVisible = 4;
      var hasOverflow = linkedDemands.length > maxVisible;
      var displayedDemands = (hasOverflow && !isExpanded) ? linkedDemands.slice(0, maxVisible) : linkedDemands;

      var statusConfig = {
        '\u89C4\u5212\u4E2D': { accent: 'bg-[#6558D3]', pill: 'border-[#E3DDF9] bg-[#F3F0FF] text-[#6558D3]' },
        '\u7814\u53D1\u4E2D': { accent: 'bg-[#E79632]', pill: 'border-[#F3DEC0] bg-[#FFF4E3] text-[#B66400]' },
        '\u6D4B\u8BD5\u4E2D': { accent: 'bg-[#2F80ED]', pill: 'border-[#D7E5F7] bg-[#EAF3FF] text-[#1769C2]' },
        '\u5DF2\u4E0A\u7EBF': { accent: 'bg-[#38A173]', pill: 'border-[#CFE9DB] bg-[#EAF8F1] text-[#177650]' }
      };
      var styleCfg = statusConfig[status] || { accent: 'bg-[#8E8E93]', pill: 'border-[#E5E5EA] bg-[#F5F5F7] text-[#6E6E73]' };

      return h('div', {
        key: version.id || versionTitle,
        draggable: true,
        onDragStart: function onDragStart(e) {
          setVersionDraggingId(version.id);
          setDemandDraggingId(null);
          if (e.dataTransfer) {
            e.dataTransfer.effectAllowed = 'move';
            e.dataTransfer.setData('text/plain', JSON.stringify({ type: 'version', id: version.id }));
          }
        },
        onDragEnd: function onDragEnd() {
          setVersionDraggingId(null);
          setVersionDragTargetCol(null);
          setDemandDropTargetVersionId(null);
        },
        onDragOver: function onDragOver(e) {
          if (demandDraggingId) {
            e.preventDefault();
            e.stopPropagation();
            if (demandDropTargetVersionId !== version.id) {
              setDemandDropTargetVersionId(version.id);
            }
          }
        },
        onDragLeave: function onDragLeave(e) {
          if (e.currentTarget.contains(e.relatedTarget)) return;
          if (demandDropTargetVersionId === version.id) {
            setDemandDropTargetVersionId(null);
          }
        },
        onDrop: function onDrop(e) {
          if (demandDraggingId) {
            e.preventDefault();
            e.stopPropagation();
            var dm = (items || []).find(function (it) { return String(it.id) === String(demandDraggingId); });
            if (dm) handleAssignDemandToVersion(dm, version);
            setDemandDraggingId(null);
            setDemandDropTargetVersionId(null);
          }
        },
        className: 'group relative cursor-grab active:cursor-grabbing select-none rounded-[18px] border bg-white p-4 shadow-[0_4px_16px_rgba(0,0,0,0.025)] transition-all ' +
          (isDraggingThisVersion ? 'opacity-35 scale-[0.98] border-dashed border-[#1677FF] ' :
            isDemandHoveringThisVersion ? 'border-[#38A173] ring-2 ring-[#38A173]/30 bg-[#F4FBF7] shadow-[0_12px_32px_rgba(56,161,115,0.12)] ' :
              'border-[#E5E5EA] hover:shadow-[0_10px_28px_rgba(0,0,0,0.05)]')
      },
        // 头部：状态竖条 + 版本号 + 拖拽提示 + 系统标签 + 状态胶囊
        h('div', { className: 'flex items-start gap-3' },
          h('div', { className: 'mt-1 h-8 w-[4px] shrink-0 rounded-full ' + styleCfg.accent }),
          h('div', { className: 'min-w-0 flex-1' },
            h('div', { className: 'flex flex-wrap items-center gap-2' },
              h('button', {
                type: 'button',
                onClick: function onClick() { setActiveVersionPage(version); },
                className: 'truncate text-left text-[17px] font-extrabold tracking-tight text-[#1D1D1F] hover:text-[#0066CC] hover:underline'
              }, versionTitle),
              version.system && h('span', { className: 'rounded-md border border-[#E5E5EA] bg-[#F5F5F7] px-1.5 py-0.5 text-[10px] font-semibold text-[#515154]' }, version.system),
              h('span', { className: 'rounded-full border px-2 py-0.5 text-[10px] font-bold ' + styleCfg.pill }, status)
            ),
            h('div', { className: 'mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-[#71717A]' },
              launchDate && h('span', null, (status === '\u5DF2\u4E0A\u7EBF' ? '\u4E0A\u7EBF日: ' : '\u8BA1\u5212\u4E0A\u7EBF: ') + launchDate),
              fields.review_time && h('span', null, '\u8BC4\u5BA1: ' + fields.review_time),
              fields.dev_test_time && h('span', null, '\u63D0\u6D4B: ' + fields.dev_test_time)
            )
          )
        ),

        // 核心区域：平铺展示该版本挂载的所有需求清单（默认最多展示4个高度，超出收起后续并支持展开/收起）
        h('div', { className: 'mt-3.5 rounded-[13px] border border-[#DFE8F4] bg-[#F8FAFC] p-3 ' + (isDemandHoveringThisVersion ? 'border-[#38A173] bg-[#EBF7F0]' : '') },
          h('div', { className: 'flex items-center justify-between text-[11px] font-bold tracking-tight text-[#475569]' },
            h('span', null, isDemandHoveringThisVersion ? '✨ 释放鼠标即可加入该版本' : '📌 关联需求清单'),
            h('span', { className: 'rounded-full bg-[#E2E8F0] px-2 py-0.2 text-[10px] font-semibold text-[#334155]' }, linkedDemands.length, ' \u6761')
          ),
          linkedDemands.length > 0 ? h('div', { className: 'mt-2 space-y-1.5' },
            displayedDemands.map(function (dm, idx) {
              var dmFields = dm.demand_fields || {};
              var pri = dmFields.priority || 'P1';
              return h('div', {
                key: dm.id,
                className: 'flex items-center justify-between gap-2 rounded-lg border border-[#E2E8F0] bg-white px-2.5 py-1.5 shadow-[0_1px_4px_rgba(0,0,0,0.015)] hover:border-[#93C5FD] transition-colors'
              },
                h('div', { className: 'min-w-0 flex-1 flex items-center gap-1.5' },
                  h('span', { className: 'text-[10px] font-bold text-[#94A3B8]' }, String(idx + 1).padStart(2, '0')),
                  h('button', {
                    type: 'button',
                    onClick: function onClick(e) { e.stopPropagation(); setActiveItemPage(dm); },
                    className: 'truncate text-left text-[12px] font-medium text-[#1E293B] hover:text-[#0066CC] hover:underline'
                  }, dm.title || '\u672A\u547D\u540D\u9700\u6C42')
                ),
                h('span', {
                  className: 'shrink-0 rounded px-1 py-0.2 text-[9px] font-bold ' +
                    (pri === 'P0' ? 'bg-[#FFF2F4] text-[#D70015]' :
                      pri === 'P1' ? 'bg-[#FFF7EC] text-[#B66400]' :
                        'bg-[#F1F5F9] text-[#64748B]')
                }, pri)
              );
            }),
            hasOverflow && h('button', {
              type: 'button',
              onClick: function onClick(e) {
                e.stopPropagation();
                setExpandedVersionDemands(function (prev) {
                  var nextState = Object.assign({}, prev);
                  nextState[version.id] = !isExpanded;
                  return nextState;
                });
              },
              className: 'mt-1.5 flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-[#CBD5E1] bg-white/90 py-1.5 text-[11px] font-semibold text-[#475569] hover:border-[#0066CC] hover:bg-white hover:text-[#0066CC] transition-all shadow-[0_1px_2px_rgba(0,0,0,0.02)]'
            },
              isExpanded
                ? '收起需求 ▴'
                : '展开剩余 ' + (linkedDemands.length - maxVisible) + ' 条需求 ▾'
            )
          ) : h('div', { className: 'mt-2 py-2 text-center text-[11px] text-[#94A3B8]' }, '暂未挂载需求（可从左侧直接拖入需求）')
        ),

        // 底部快捷操作栏（支持推进状态、编辑、详情、删除）
        h('div', { className: 'mt-3 flex items-center justify-between border-t border-[#F1F1F4] pt-2.5 text-[11px]' },
          h('div', { className: 'flex gap-1.5' },
            colType === 'plan' && h('button', {
              type: 'button',
              onClick: function onClick(e) { e.stopPropagation(); handleAdvanceVersionStatus(version, '\u7814\u53D1\u4E2D'); },
              className: 'rounded-md bg-[#FFF4E3] border border-[#F3DEC0] px-2 py-0.5 font-bold text-[#B66400] hover:bg-[#FFEACB]'
            }, '→ \u8FDB\u5165\u7814\u53D1'),
            colType === 'dev' && h('button', {
              type: 'button',
              onClick: function onClick(e) { e.stopPropagation(); handleAdvanceVersionStatus(version, '\u6D4B\u8BD5\u4E2D'); },
              className: 'rounded-md bg-[#EAF3FF] border border-[#D7E5F7] px-2 py-0.5 font-bold text-[#1769C2] hover:bg-[#DCEBFF]'
            }, '→ \u63D0\u6D4B\u9A8C\u6536'),
            colType === 'test' && h('button', {
              type: 'button',
              onClick: function onClick(e) { e.stopPropagation(); handleAdvanceVersionStatus(version, '\u5DF2\u4E0A\u7EBF'); },
              className: 'rounded-md bg-[#EAF8F1] border border-[#CFE9DB] px-2 py-0.5 font-bold text-[#1769C2] hover:bg-[#DCF3E7]'
            }, '✓ \u786E\u8BA4\u4E0A\u7EBF')
          ),
          h('div', { className: 'flex items-center gap-2' },
            h('button', {
              type: 'button',
              onClick: function onClick(e) { e.stopPropagation(); handleEditVersionItem(version); },
              className: 'text-[#515154] hover:text-[#1D1D1F] hover:underline'
            }, '\u7F16\u8F91'),
            h('button', {
              type: 'button',
              onClick: function onClick(e) { e.stopPropagation(); setActiveVersionPage(version); },
              className: 'font-semibold text-[#0066CC] hover:underline'
            }, '\u8BE6\u60C5')
          )
        )
      );
    };

    // 看板列容器（自然高度完整展示，不再限制固定高度与滚动条！）
    var renderKanbanColumn = function renderKanbanColumn(title, count, tagColor, colType, children) {
      var isColTargeted = versionDraggingId && versionDragTargetCol === colType;

      return h('div', {
        key: colType || title,
        onDragOver: function onDragOver(e) {
          if (versionDraggingId && colType !== 'unassigned') {
            e.preventDefault();
            if (versionDragTargetCol !== colType) {
              setVersionDragTargetCol(colType);
            }
            if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
          }
        },
        onDragLeave: function onDragLeave(e) {
          if (e.currentTarget.contains(e.relatedTarget)) return;
          if (versionDragTargetCol === colType) {
            setVersionDragTargetCol(null);
          }
        },
        onDrop: function onDrop(e) {
          if (versionDraggingId && colType && colType !== 'unassigned') {
            e.preventDefault();
            e.stopPropagation();
            moveVersionToColumn(versionDraggingId, colType);
            setVersionDraggingId(null);
            setVersionDragTargetCol(null);
          }
        },
        className: 'lk-kanban-col flex min-w-0 flex-col ' + (isColTargeted ? 'is-targeted' : '')
      },
        h('header', { className: 'mb-2.5 flex items-center justify-between border-b border-[#D7E0F0] pb-2' },
          h('div', { className: 'flex items-center gap-2' },
            h('span', { className: 'h-3 w-1 rounded-full ' + tagColor }),
            h('h3', { className: 'text-[12.5px] font-bold tracking-[-0.01em] text-[#0F172A]' }, title)
          ),
          h('span', { className: 'rounded-full border border-[#DCDCE2] bg-white px-2 py-0.5 text-[11px] font-bold text-[#515154]' }, count)
        ),
        // 自然展开内部卡片，不设最大高度，不出现滚动条
        h('div', { className: 'flex flex-1 flex-col gap-3' },
          children
        )
      );
    };

    // ==========================================
    // 优先展示已打开的需求详情页（避免被 activeVersionManageSystem 挡住）
    // ==========================================
    if (activeItemPage && isDemandCategory(activeItemPage.tags)) {
      return renderDemandItemDetail(activeItemPage);
    }

    // ==========================================
    // 新页面视图：Releases 周历发版视图（左 3/4 周历 + 右 1/4 版本实时详情 + AI 版本总结）
    // ==========================================
    if (versionTimelineViewMode === 'released_list' && window.ReleasesCalendarView) {
      return h(window.ReleasesCalendarView, {
        items: items,
        versionRecords: versionRecords,
        activeSystem: currentPlatformFilter,
        onChangeSystem: function onChangeSystem(sys) {
          setVersionPlatformFilter(sys);
          setActiveVersionManageSystem(sys || '__all__');
        },
        onBackToBacklog: function onBackToBacklog() {
          setVersionTimelineViewMode('timeline');
          setDemandBoardMode('table');
        },
        onOpenDemandDetail: function onOpenDemandDetail(item) { setActiveItemPage(item); },
        onSaveVersion: handleSaveVersionFromModal,
        onDeleteVersion: handleDeleteVersionRecord,
        onUpdateVersionStatus: handleAdvanceVersionStatus,
        onUpdateVersionDates: handleUpdateVersionDates,
        focusVersion: focusReleaseVersion
      });
    }

    if (window.DemandTableView) {
      return h(window.DemandTableView, {
        items: items,
        versionRecords: versionRecords,
        specials: adminSpecialShells,
        milestones: metaDict && metaDict.milestones,
        milestonesBySystem: metaDict && metaDict.milestonesBySystem,
        modulesBySystem: metaDict && metaDict.modulesBySystem,
        displayType: demandDisplayType,
        onChangeDisplayType: setDemandDisplayType,
        onOpenWecomImport: function onOpenWecomImport() { setWecomImportOpen(true); },
        onOpenMetaDict: function onOpenMetaDict() { setMetaDictOpen(true); },
        onBatchAiMatch: handleBatchAiMatch,
        onCreateDemand: openDemandCreateWizard,
        onOpenDetail: function onOpenDetail(item) { setActiveItemPage(item); },
        onUpdateItem: handleInlineUpdateDemand,
        onSwitchLegacyKanban: function onSwitchLegacyKanban() { setDemandBoardMode('table'); },
        onOpenReleases: function onOpenReleases() { setVersionTimelineViewMode('released_list'); },
        activeSystem: currentPlatformFilter,
        onChangeSystem: function onChangeSystem(sys) {
          setVersionPlatformFilter(sys);
          setActiveVersionManageSystem(sys || '__all__');
        }
      });
    }

    return null;
  };
  var renderMaterialArchivePage = function renderMaterialArchivePage() { return null; };
  var renderMaterialRecordDetail = function renderMaterialRecordDetail() { return null; };
  var renderSpecialManagementPage = function renderSpecialManagementPage() {
    var adminItems = (items || []).filter(function (item) { return item.tags === '\u884C\u653F'; });
    var splitSpecialNames = function splitSpecialNames(value) {
      return String(value || '').split(/[,\/]/).map(function (name) { return name.trim(); }).filter(Boolean);
    };
    var specialNames = Array.from(new Set([].concat(_toConsumableArray((adminSpecialShells || []).map(function (sp) { return sp && sp.name; }).filter(Boolean)), _toConsumableArray(adminItems.flatMap(function (item) { return splitSpecialNames(item.special); })))));
    var specialRecords = specialNames.map(function (name) {
      var shell = (adminSpecialShells || []).find(function (sp) { return sp && sp.name === name; }) || null;
      var shellItems = adminItems.filter(function (item) { return splitSpecialNames(item.special).includes(name); });
      var latestItem = shellItems.reduce(function (latest, item) { return !latest || new Date(item.updated_at || item.created_at || 0) > new Date(latest.updated_at || latest.created_at || 0) ? item : latest; }, null);
      var unfinishedCount = shellItems.filter(function (item) { return !['\u5904\u7406\u5B8C\u6BD5', '\u53D6\u6D88', '\u5DF2\u5B8C\u6210', '\u5DF2\u53D6\u6D88'].includes(item.status); }).length;
      var status = shell && shell.status || (unfinishedCount > 0 ? '\u5904\u7406\u4E2D' : '\u5904\u7406\u5B8C\u6BD5');
      return { name: name, special_type: shell && shell.special_type || '\u884C\u653F\u4E13\u9879', description: shell && shell.description || latestItem && latestItem.current_log || '\u6682\u65E0\u4E13\u9879\u7B80\u4ECB', associated_party: shell && shell.associated_party || shellItems.map(function (item) { return item.associated_party; }).filter(Boolean).join(' / ') || '', status: status, count: shellItems.length, updated_at: shell && shell.updated_at || latestItem && latestItem.updated_at || shell && shell.created_at || '-', created_at: shell && shell.created_at || latestItem && (latestItem.created_at || latestItem.updated_at) || '-' };
    }).sort(function (a, b) { return new Date(b.updated_at || b.created_at || 0) - new Date(a.updated_at || a.created_at || 0); });
    var normalizeSpecialStatus = function normalizeSpecialStatus(status) {
      var text = status || '\u5904\u7406\u4E2D';
      if (text.indexOf('\u53D6\u6D88') >= 0) return '\u53D6\u6D88';
      if (text.indexOf('\u5B8C') >= 0 || text.indexOf('\u7ED3') >= 0) return '\u5904\u7406\u5B8C\u6BD5';
      if (text.indexOf('\u7B49') >= 0 || text.indexOf('\u5F85') >= 0) return '\u7B49\u5F85\u5904\u7406';
      return '\u5904\u7406\u4E2D';
    };
    var statusOrder = ['\u7B49\u5F85\u5904\u7406', '\u5904\u7406\u4E2D', '\u5904\u7406\u5B8C\u6BD5', '\u53D6\u6D88'];
    var groupedMap = {};
    specialRecords.forEach(function (special) { var status = normalizeSpecialStatus(special.status); if (!groupedMap[status]) groupedMap[status] = []; groupedMap[status].push(special); });
    var statusGroups = statusOrder.map(function (status) { return { status: status, items: groupedMap[status] || [] }; }).filter(function (group) { return group.items.length > 0; });
    var toggleSpecialStatusGroup = function toggleSpecialStatusGroup(status) { setExpandedSpecialStatusGroups(function (prev) { return _objectSpread(_objectSpread({}, prev), {}, _defineProperty({}, status, !prev[status])); }); };
    var renderSpecialCard = function renderSpecialCard(special) {
      return /*#__PURE__*/React.createElement("button", { key: special.name, type: "button", onClick: function onClick() { setActiveSpecialPage(special.name); }, className: "group h-[104px] rounded-[14px] border border-[#8E8E93] bg-white px-6 text-left flex items-center gap-5 transition-all hover:border-[#1D1D1F] hover:bg-[#F5F5F7]/45 active:scale-[0.995]" }, /*#__PURE__*/React.createElement("span", { className: "shrink-0 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[#F5F5F7] text-[#1D1D1F] border border-[#E8E8ED]" }, /*#__PURE__*/React.createElement("svg", { className: "h-6 w-6", fill: "none", stroke: "currentColor", strokeWidth: "1.8", viewBox: "0 0 24 24" }, /*#__PURE__*/React.createElement("path", { strokeLinecap: "round", strokeLinejoin: "round", d: "M3 7.5A2.5 2.5 0 015.5 5H9l2 2h7.5A2.5 2.5 0 0121 9.5v7A2.5 2.5 0 0118.5 19h-13A2.5 2.5 0 013 16.5v-9z" }))), /*#__PURE__*/React.createElement("div", { className: "min-w-0 flex-1" }, /*#__PURE__*/React.createElement("div", { className: "truncate text-[19px] font-semibold tracking-tight text-[#1D1D1F] group-hover:text-[#0066CC] transition-colors" }, special.name), /*#__PURE__*/React.createElement("div", { className: "mt-1 truncate text-[13px] text-[#86868B]" }, special.special_type, " " + String.fromCharCode(183) + " ", special.count, " \u6761\u4E8B\u52A1 " + String.fromCharCode(183) + " \u66F4\u65B0\u4E8E ", special.updated_at || "-")));
    };
    var renderExpandButton = function renderExpandButton(status, total, expanded) {
      if (total <= 6) return null;
      return /*#__PURE__*/React.createElement("button", { type: "button", onClick: function onClick() { return toggleSpecialStatusGroup(status); }, className: "mt-5 inline-flex items-center gap-1 text-[17px] font-normal text-[#0066CC] hover:text-[#004C99] transition-colors" }, expanded ? "\u6298\u53E0" : "\u5C55\u5F00", /*#__PURE__*/React.createElement("svg", { className: "h-4 w-4 transition-transform " + (expanded ? 'rotate-180' : ''), fill: "none", stroke: "currentColor", strokeWidth: "2", viewBox: "0 0 24 24" }, /*#__PURE__*/React.createElement("path", { strokeLinecap: "round", strokeLinejoin: "round", d: "M19 9l-7 7-7-7" })));
    };
    return /*#__PURE__*/React.createElement("div", { className: embedMode ? "w-full px-0 pb-16 animate-scaleUp" : "w-full max-w-[1224px] mx-auto px-2 -mt-10 pb-16 animate-scaleUp" }, !embedMode && /*#__PURE__*/React.createElement("header", { className: "min-h-[72px] pt-2 flex items-center justify-between border-b border-[#D2D2D7] px-2", style: { backgroundColor: "rgba(245, 245, 247, 0.4)", boxShadow: "0 0 0 100vmax rgba(245, 245, 247, 0.4)", clipPath: "inset(0 -100vmax)" } }, /*#__PURE__*/React.createElement("h1", { className: "text-[18px] font-extrabold leading-6 tracking-[-0.015em] text-[#1D1D1F]" }, "\u4E13\u9879\u7BA1\u7406"), /*#__PURE__*/React.createElement("button", { type: "button", onClick: function onClick() { setActiveSpecialManage(false); }, className: "rounded-full bg-[#0071E3] px-4 py-1 text-[12px] font-normal text-white hover:bg-[#0066CC] transition-colors" }, "\u8FD4\u56DE")), /*#__PURE__*/React.createElement("section", { className: "pt-10 space-y-16" }, statusGroups.length > 0 ? statusGroups.map(function (group) { var expanded = !!expandedSpecialStatusGroups[group.status]; var visibleItems = expanded ? group.items : group.items.slice(0, 6); return /*#__PURE__*/React.createElement("section", { key: group.status, className: "special-status-group" }, /*#__PURE__*/React.createElement("div", { className: "mb-5 flex items-baseline gap-3" }, /*#__PURE__*/React.createElement("h2", { className: "text-[28px] font-semibold tracking-[-0.03em] text-[#1D1D1F]" }, getStatusText(group.status)), /*#__PURE__*/React.createElement("span", { className: "text-sm text-[#86868B]" }, group.items.length, " \u4E2A\u4E13\u9879")), /*#__PURE__*/React.createElement("div", { className: "grid grid-cols-1 md:grid-cols-2 gap-x-5 gap-y-4" }, visibleItems.map(renderSpecialCard)), renderExpandButton(group.status, group.items.length, expanded)); }) : /*#__PURE__*/React.createElement("div", { className: "py-16 text-center text-sm text-[#86868B]" }, "\u6682\u65E0\u4E13\u9879\u8BB0\u5F55")));
  };
  var renderAdminAffairDetailFields = function renderAdminAffairDetailFields(item) {
    if (!item || item.tags !== '\u884C\u653F') return null;
    var rows = [{ label: "\u5F52\u5C5E\u4E13\u9879", value: item.special || "\u975E\u4E13\u9879\u4E8B\u52A1" }, { label: "\u5173\u8054\u65B9/\u7CFB\u7EDF", value: item.associated_party }, { label: "\u5F00\u59CB\u65F6\u95F4", value: [item.start_date, item.start_time].filter(Boolean).join(" ") }, { label: "\u622A\u6B62\u65F6\u95F4", value: item.end_date }, { label: "\u5F53\u524D\u72B6\u6001", value: getStatusText(item.status) }].filter(function (row) {
      return row.value;
    });
    if (rows.length === 0) return null;
    return /*#__PURE__*/React.createElement("div", {
      className: "mb-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 rounded-2xl border border-[#E8E8ED] bg-[#F5F5F7]/50 p-4"
    }, rows.map(function (row) {
      return /*#__PURE__*/React.createElement("div", {
        key: row.label,
        className: "min-w-0"
      }, /*#__PURE__*/React.createElement("div", {
        className: "text-[11px] font-semibold tracking-wider uppercase text-[#86868B]"
      }, row.label), /*#__PURE__*/React.createElement("div", {
        className: "mt-1 truncate text-sm font-medium text-[#1D1D1F]"
      }, row.value));
    }));
  };
  var renderAdminItemDetail = function renderAdminItemDetail() {
    var logs = activeItemPage.logs && activeItemPage.logs.length > 0 ? activeItemPage.logs : activeItemPage.current_log || activeItemPage.attachments && activeItemPage.attachments.length > 0 ? [{
      log: activeItemPage.current_log,
      date: activeItemPage.updated_at,
      attachments: activeItemPage.attachments || []
    }] : [];
    var handleDeleteAdminItem = function handleDeleteAdminItem() {
      var deleteLabel = isQuickNoteItem(activeItemPage) ? '\u968F\u624B\u6742\u8BB0' : '\u5177\u4F53\u4E8B\u52A1';
      if (!window.confirm('Delete this item? This action cannot be undone.')) return;
      var deletingId = activeItemPage.id;
      pendingDeletes.current.records.add(String(deletingId));
      setItems(function (prevItems) {
        return (prevItems || []).filter(function (item) {
          return item.id !== deletingId;
        });
      });
      setActiveItemPage(null);
    };
    var handleDeleteAdminItemLog = function handleDeleteAdminItemLog(logIndex) {
      if (!window.confirm('Delete this update note?')) return;
      var targetId = activeItemPage.id;
      setItems(function (prevItems) {
        return (prevItems || []).map(function (item) {
          if (item.id !== targetId) return item;
          var existingLogs = item.logs && item.logs.length > 0 ? item.logs : item.current_log || item.attachments && item.attachments.length > 0 ? [{ log: item.current_log, date: item.updated_at, attachments: item.attachments || [] }] : [];
          var nextLogs = existingLogs.filter(function (_log, idx) { return idx !== logIndex; });
          var nextLatest = nextLogs[0] || null;
          var nextItem = _objectSpread(_objectSpread({}, item), {}, {
            logs: nextLogs,
            current_log: nextLatest && nextLatest.log || '',
            updated_at: nextLatest && nextLatest.date || item.updated_at,
            attachments: nextLatest && nextLatest.attachments || item.attachments || []
          });
          setActiveItemPage(function (prev) { return prev && prev.id === targetId ? nextItem : prev; });
          return nextItem;
        });
      });
    };
    if (isQuickNoteItem(activeItemPage)) {
      var noteHtml = activeItemPage.note_html || (activeItemPage.current_log || '').replace(/\n/g, '<br/>');
      return /*#__PURE__*/React.createElement("div", {
        className: "w-full max-w-[1224px] mx-auto px-2 -mt-12 pb-28 animate-scaleUp"
      }, /*#__PURE__*/React.createElement("header", {
        className: "min-h-[72px] pt-2 flex items-center justify-between border-b border-[#D2D2D7] px-2",
        style: { backgroundColor: "rgba(245, 245, 247, 0.4)", boxShadow: "0 0 0 100vmax rgba(245, 245, 247, 0.4)", clipPath: "inset(0 -100vmax)" }
      }, /*#__PURE__*/React.createElement("h1", {
        className: "text-[18px] font-extrabold leading-6 tracking-[-0.015em] text-[#1D1D1F]"
      }, "\u6742\u8BB0\u8BE6\u60C5"), /*#__PURE__*/React.createElement("button", {
        type: "button",
        onClick: function onClick() { return goBackToPreviousPage(function () { return setActiveItemPage(null); }); },
        className: "rounded-full bg-[#0071E3] px-4 py-1 text-[12px] font-normal text-white hover:bg-[#0066CC] transition-colors"
      }, "\u8FD4\u56DE")), /*#__PURE__*/React.createElement("section", {
        className: "mt-8 mb-10 rounded-[24px] border border-[#E8E8ED] bg-white px-8 py-8 shadow-[0_18px_55px_rgba(0,0,0,0.035)]"
      }, /*#__PURE__*/React.createElement("div", {
        className: "flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between"
      }, /*#__PURE__*/React.createElement("div", {
        className: "min-w-0"
      }, /*#__PURE__*/React.createElement("h1", {
        className: "text-[36px] leading-tight font-semibold tracking-tight text-[#1D1D1F]"
      }, activeItemPage.title), /*#__PURE__*/React.createElement("div", {
        className: "mt-3 text-[14px] text-[#86868B]"
      }, formatUpdatedAt(activeItemPage.updated_at))), /*#__PURE__*/React.createElement("div", {
        className: "flex shrink-0 items-center gap-2 pt-1"
      }, /*#__PURE__*/React.createElement("button", {
        type: "button",
        onClick: function onClick() { return handleEditCurrentItem(activeItemPage); },
        className: "rounded-full bg-[#0071E3] px-5 py-2 text-[13px] font-semibold text-white shadow-[0_1px_2px_rgba(0,113,227,0.18)] hover:bg-[#0066CC] active:scale-[0.98] transition-all"
      }, "\u66F4\u65B0\u6742\u8BB0"), /*#__PURE__*/React.createElement("button", {
        type: "button",
        onClick: handleDeleteAdminItem,
        className: "rounded-full border border-[#E8E8ED] bg-[#F5F5F7] px-4 py-2 text-[13px] font-medium text-[#86868B] hover:border-[#FFD1D1] hover:bg-[#FFF5F5] hover:text-[#D70015] active:scale-[0.98] transition-all"
      }, "\u5220\u9664"))), /*#__PURE__*/React.createElement("div", {
        className: "mt-8 border-t border-[#F0F0F2] pt-7"
      }, /*#__PURE__*/React.createElement("div", {
        className: "quick-note-content text-[16px] leading-[1.75] text-[#1D1D1F]",
        dangerouslySetInnerHTML: { __html: noteHtml || '<p>\u6682\u65E0\u6742\u8BB0\u5185\u5BB9</p>' }
      }))));
    }
    return /*#__PURE__*/React.createElement("div", {
      className: "w-full max-w-[1224px] mx-auto px-2 -mt-12 pb-28 animate-scaleUp"
    }, /*#__PURE__*/React.createElement("header", {
      className: "min-h-[72px] pt-2 flex items-center justify-between border-b border-[#D2D2D7] px-2",
      style: { backgroundColor: "rgba(245, 245, 247, 0.4)", boxShadow: "0 0 0 100vmax rgba(245, 245, 247, 0.4)", clipPath: "inset(0 -100vmax)" }
    }, /*#__PURE__*/React.createElement("h1", {
      className: "text-[18px] font-extrabold leading-6 tracking-[-0.015em] text-[#1D1D1F]"
    }, activeItemPage.special_type === "\u4F1A\u8BAE\u7EAA\u8981" ? "\u4F1A\u8BAE\u8BE6\u60C5" : "\u4E8B\u52A1\u8BE6\u60C5"), /*#__PURE__*/React.createElement("button", {
      type: "button",
      onClick: function onClick() { return goBackToPreviousPage(function () { return setActiveItemPage(null); }); },
      className: "rounded-full bg-[#0071E3] px-4 py-1 text-[12px] font-normal text-white hover:bg-[#0066CC] transition-colors"
    }, "\u8FD4\u56DE")), /*#__PURE__*/React.createElement("section", {
      className: "mb-10 pt-8"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between"
    }, /*#__PURE__*/React.createElement("div", {
      className: "min-w-0"
    }, /*#__PURE__*/React.createElement("h1", {
      className: "text-[40px] leading-tight font-semibold tracking-tight text-[#1D1D1F]"
    }, activeItemPage.title), /*#__PURE__*/React.createElement("div", {
      className: "mt-3 flex flex-wrap items-center gap-2 text-[15px] text-[#86868B]"
    }, /*#__PURE__*/React.createElement("span", null, formatUpdatedAt(activeItemPage.updated_at)), /*#__PURE__*/React.createElement("span", {
      className: "text-xs font-semibold px-2.5 py-1 rounded-full border ".concat(getStatusPillClass(activeItemPage.status))
    }, getStatusText(activeItemPage.status)))), /*#__PURE__*/React.createElement("div", {
      className: "flex shrink-0 items-center gap-2 pt-1"
    }, /*#__PURE__*/React.createElement("button", {
      type: "button",
      onClick: function onClick() { return handleEditCurrentItem(activeItemPage); },
      className: "rounded-full bg-[#0071E3] px-5 py-2 text-[13px] font-semibold text-white shadow-[0_1px_2px_rgba(0,113,227,0.18)] hover:bg-[#0066CC] active:scale-[0.98] transition-all"
    }, "更新事务"), /*#__PURE__*/React.createElement("button", {
      type: "button",
      onClick: handleDeleteAdminItem,
      className: "rounded-full border border-[#E8E8ED] bg-[#F5F5F7] px-4 py-2 text-[13px] font-medium text-[#86868B] hover:border-[#FFD1D1] hover:bg-[#FFF5F5] hover:text-[#D70015] active:scale-[0.98] transition-all"
    }, "删除")))), renderAdminAffairDetailFields(activeItemPage), /*#__PURE__*/React.createElement("div", {
      className: "space-y-0"
    }, logs.length > 0 ? logs.map(function (log, idx) {
      return /*#__PURE__*/React.createElement("section", {
        key: idx,
        className: "group relative grid grid-cols-[180px_1fr] gap-14 py-9 ".concat(idx > 0 ? 'border-t border-[#D2D2D7]' : '')
      }, /*#__PURE__*/React.createElement("button", {
        type: "button",
        onClick: function onClick(e) {
          e.stopPropagation();
          handleDeleteAdminItemLog(idx);
        },
        className: "absolute right-0 top-8 rounded-full border border-[#FFD1D1] bg-white/95 px-3 py-1.5 text-[12px] font-medium text-[#D70015] opacity-0 shadow-[0_8px_20px_rgba(215,0,21,0.08)] transition-all hover:bg-[#FFF2F2] group-hover:opacity-100"
      }, "删除"), /*#__PURE__*/React.createElement("aside", null, idx === 0 && /*#__PURE__*/React.createElement("h2", {
        className: "text-[24px] font-semibold tracking-tight text-[#1D1D1F] mb-4"
      }, "\u6700\u65B0\u66F4\u65B0"), /*#__PURE__*/React.createElement("div", {
        className: "text-sm leading-relaxed text-[#1D1D1F]"
      }, formatShortUpdatedAt(log.date || activeItemPage.updated_at))), /*#__PURE__*/React.createElement("div", {
        className: "pr-20 ".concat(idx === 0 ? 'pt-[44px]' : '')
      }, /*#__PURE__*/React.createElement("p", {
        className: "text-[17px] leading-[1.55] text-[#1D1D1F] whitespace-pre-wrap"
      }, log.log || activeItemPage.current_log), log.attachments && log.attachments.length > 0 && /*#__PURE__*/React.createElement("div", {
        className: "mt-5 grid grid-cols-1 gap-2 max-w-xl"
      }, log.attachments.map(function (file, fIdx) {
        return /*#__PURE__*/React.createElement("div", {
          key: fIdx,
          onClick: function onClick() {
            return setPreviewingFile(file);
          },
          className: "flex items-center gap-2.5 p-3 bg-[#F5F5F7] hover:bg-[#E8E8ED]/50 transition-colors border border-[#E8E8ED]/40 rounded-xl cursor-pointer"
        }, /*#__PURE__*/React.createElement("span", {
          className: "text-[#86868B]"
        }, "\uD83D\uDCCE"), /*#__PURE__*/React.createElement("div", {
          className: "flex flex-col min-w-0"
        }, /*#__PURE__*/React.createElement("span", {
          className: "text-xs font-medium text-[#1D1D1F] truncate"
        }, file.name), /*#__PURE__*/React.createElement("span", {
          className: "text-[10px] text-[#86868B]"
        }, file.size)));
      }))));
    }) : /*#__PURE__*/React.createElement("div", {
      className: "py-10 text-sm text-[#86868B] border-t border-[#E8E8ED]"
    }, "暂无更新消息")));
  };
  var getStatusText = function getStatusText(status) {
    if (status === '\u7B49\u5F85\u5904\u7406') return '\u5F85\u5F00\u59CB';
    if (status === '\u5904\u7406\u4E2D') return '\u8FDB\u884C\u4E2D';
    if (status === '\u5904\u7406\u5B8C\u6BD5') return '\u5DF2\u5B8C\u6210';
    if (status === '\u53D6\u6D88') return '\u5DF2\u53D6\u6D88';
    return status || '\u8FDB\u884C\u4E2D';
  };
  var getStatusPillClass = function getStatusPillClass(status) {
    var text = getStatusText(status);
    if (['\u7B49\u5F85\u5904\u7406', '\u5F85\u5F00\u59CB', '\u672A\u5F00\u59CB'].includes(status) || ['\u5F85\u5F00\u59CB', '\u672A\u5F00\u59CB'].includes(text)) return 'bg-[#F5F5F7]/85 text-[#6E6E73] border-[#D2D2D7]';
    if (['\u5904\u7406\u4E2D', '\u8FDB\u884C\u4E2D'].includes(status) || text === '\u8FDB\u884C\u4E2D') return 'bg-[#FFF7EC] text-[#B26A00] border-[#FFE0A3]';
    if (['\u5904\u7406\u5B8C\u6BD5', '\u5DF2\u5B8C\u6210', '\u5DF2\u5B8C\u7ED3'].includes(status) || ['\u5DF2\u5B8C\u6210', '\u5DF2\u5B8C\u7ED3'].includes(text)) return 'bg-[#F0FFF4] text-[#248A3D] border-[#BFE8C8]';
    if (['\u53D6\u6D88', '\u5DF2\u53D6\u6D88'].includes(status) || text === '\u5DF2\u53D6\u6D88') return 'bg-[#F5F5F7]/75 text-[#86868B] border-[#D2D2D7]';
    return 'bg-[#FFF7EC] text-[#B26A00] border-[#FFE0A3]';
  };
  var getSpecialTypeDisplayName = function getSpecialTypeDisplayName(type) {
    return type || '\u4E13\u9879';
  };
  var formatDateTime = function formatDateTime(value) {
    if (!value) return '';
    var text = String(value);
    if (text.indexOf('T') >= 0) text = text.replace('T', ' ').slice(0, 16);
    if (/^\d{4}-\d{2}-\d{2}$/.test(text)) return text;
    return text.slice(0, 16);
  };
  var renderAdminSpecialDetail = function renderAdminSpecialDetail() {
    var isDemandSpecialPage = isDemandTab;
    var shell = (adminSpecialShells || []).find(function (sp) {
      return sp && sp.name === activeSpecialPage;
    }) || null;
    var getCreatedDate = function getCreatedDate(item) {
      var logs = item.logs || [];
      if (item.created_at) return item.created_at;
      if (logs.length > 0) return logs[logs.length - 1].date || item.updated_at;
      return item.updated_at;
    };
    var sortedSpecialItems = _toConsumableArray(specialItems).sort(function (a, b) {
      return new Date(getCreatedDate(b)) - new Date(getCreatedDate(a));
    });
    var latestUpdated = shell && shell.updated_at || sortedSpecialItems.reduce(function (latest, item) {
      return !latest || new Date(item.updated_at) > new Date(latest) ? item.updated_at : latest;
    }, null);
    var createdAt = shell && shell.created_at || sortedSpecialItems.reduce(function (earliest, item) {
      return !earliest || new Date(getCreatedDate(item)) < new Date(earliest) ? getCreatedDate(item) : earliest;
    }, null);
    var relatedParties = shell && shell.associated_party ? shell.associated_party.split(/[,\/]/).map(function (p) {
      return p.trim();
    }).filter(Boolean) : Array.from(new Set(sortedSpecialItems.flatMap(function (item) {
      return (item.associated_party || '').split(/[,\/]/).map(function (p) {
        return p.trim();
      }).filter(Boolean);
    })));
    var statusValue = shell && shell.status || (sortedSpecialItems.length > 0 && sortedSpecialItems.every(function (item) {
      return ['处理完毕', '取消'].includes(item.status);
    }) ? '处理完毕' : '处理中');
    var description = shell && shell.description || (isDemandSpecialPage ? '\u8FD9\u662F\u8BE5\u9700\u6C42\u4E3B\u9898\u7684\u7B80\u4ECB\u5360\u4F4D\u3002\u540E\u7EED\u53EF\u8865\u5145\u9700\u6C42\u80CC\u666F\u3001\u76EE\u6807\u8303\u56F4\u3001\u4F18\u5148\u7EA7\u4E0E\u63A8\u8FDB\u7B56\u7565\u3002' : '\u8FD9\u662F\u8BE5\u884C\u653F\u4E13\u9879\u7684\u7B80\u4ECB\u5360\u4F4D\u3002\u540E\u7EED\u521B\u5EFA\u4E13\u9879\u65F6\uFF0C\u53EF\u5728\u8FD9\u91CC\u8865\u5145\u4E13\u9879\u80CC\u666F\u3001\u529E\u7406\u76EE\u6807\u3001\u6D89\u53CA\u8303\u56F4\u4EE5\u53CA\u5F53\u524D\u63A8\u8FDB\u7B56\u7565\u3002');
    var startDate = shell && shell.start_date || createdAt;
    var endDate = shell && shell.end_date || '';
    var specialAttachments = shell && shell.attachments || [];
    var specialTypeLabel = shell && shell.special_type || (isDemandSpecialPage ? "需求主题" : "行政专项");
    var isMeetingMinutesSpecial = isMeetingRecordType(specialTypeLabel);
    if (isMeetingMinutesSpecial) statusValue = getAutoMeetingStatus(shell || {});
    var specialDetailFields = shell && shell.detail_fields || {};
    var isCertificateSpecial = isStepSpecialType(specialTypeLabel);
    var certificateDetailItems = Array.isArray(specialDetailFields.certificate_items) ? specialDetailFields.certificate_items : [];
    var stepSpecialClassDetail = specialDetailFields.step_special_class || (certificateDetailItems.some(function (item) { return Array.isArray(item.linked_demand_ids) && item.linked_demand_ids.length > 0; }) ? '\u9700\u6C42\u7C7B\u4E13\u9879' : '\u4E8B\u52A1\u7C7B\u4E13\u9879');
    var isDemandStepSpecialDetail = isCertificateSpecial && stepSpecialClassDetail === '\u9700\u6C42\u7C7B\u4E13\u9879';
    var stepLinkedDemandIds = Array.isArray(specialDetailFields.linked_demand_ids) ? specialDetailFields.linked_demand_ids : Array.from(new Set(certificateDetailItems.flatMap(function (item) { return Array.isArray(item.linked_demand_ids) ? item.linked_demand_ids : []; })));
    var stepLinkedDemandItems = stepLinkedDemandIds.map(function (id) { return (items || []).find(function (demand) { return demand && demand.id === id; }); }).filter(Boolean);
    var getDemandExpectedLaunchDate = function getDemandExpectedLaunchDate(demand) {
      var fields = demand && demand.demand_fields || {};
      return fields.expected_launch_date || fields.planned_launch_date || fields.expected_launch_time || fields.launch_date || '';
    };
    var formatDemandExpectedLaunchGroup = function formatDemandExpectedLaunchGroup(dateText) {
      if (!dateText) return '\u671F\u671B\u4E0A\u7EBF\u65F6\u95F4\u5F85\u8865\u5145\uFF1A';
      var parts = String(dateText).split('-');
      if (parts.length >= 3) return '\u671F\u671B ' + Number(parts[0]) + '\u5E74' + Number(parts[1]) + '\u6708' + Number(parts[2]) + '\u65E5\u4E0A\u7EBF\uFF1A';
      return '\u671F\u671B ' + dateText + ' \u4E0A\u7EBF\uFF1A';
    };
    var groupedStepLinkedDemands = _toConsumableArray(stepLinkedDemandItems).sort(function (a, b) {
      var ad = getDemandExpectedLaunchDate(a);
      var bd = getDemandExpectedLaunchDate(b);
      if (!ad && !bd) return 0;
      if (!ad) return 1;
      if (!bd) return -1;
      return new Date(ad).getTime() - new Date(bd).getTime();
    }).reduce(function (groups, demand) {
      var key = getDemandExpectedLaunchDate(demand) || '';
      var existing = groups.find(function (group) { return group.date === key; });
      if (existing) existing.items.push(demand); else groups.push({ date: key, items: [demand] });
      return groups;
    }, []);
    var getStepItemDateValue = function getStepItemDateValue(item) { return item.finish_time || item.deadline_time || item.update_time || ''; };
    var getStepItemDateLabel = function getStepItemDateLabel(item) { return item.finish_time ? '\u5B8C\u6210\u4E8E' : item.deadline_time ? '\u622A\u6B62\u4E8E' : '\u66F4\u65B0\u4E8E'; };
    var sortedCertificateDetailItems = _toConsumableArray(certificateDetailItems).sort(function (a, b) {
      var ad = getStepItemDateValue(a);
      var bd = getStepItemDateValue(b);
      if (!ad && !bd) return 0;
      if (!ad) return 1;
      if (!bd) return -1;
      return Math.abs(new Date(ad) - new Date()) - Math.abs(new Date(bd) - new Date());
    });
    var groupedCertificateDetailItems = sortedCertificateDetailItems.reduce(function (groups, item) {
      var key = getStepItemDateValue(item) || '\u672A\u8BBE\u7F6E\u65F6\u95F4';
      var existing = groups.find(function (group) { return group.date === key; });
      if (existing) existing.items.push(item); else groups.push({ date: key, items: [item] });
      return groups;
    }, []);
    var specialDetailRows = specialTypeLabel === "\u4E8B\u52A1\u6C9F\u901A" ? [{ label: "\u5F53\u524D\u7ED3\u8BBA", value: specialDetailFields.current_conclusion }, { label: "\u5F85\u786E\u8BA4\u4E8B\u9879", value: specialDetailFields.pending_confirm }] : specialTypeLabel === "\u4F1A\u8BAE\u7EAA\u8981" ? [{ label: "\u4F1A\u8BAE\u5185\u5BB9 / \u7EAA\u8981", value: specialDetailFields.meeting_minutes }, { label: "\u4F1A\u8BAE\u7ED3\u8BBA", value: specialDetailFields.meeting_conclusion }, { label: "\u540E\u7EED\u5F85\u529E\u4E8B\u9879", value: specialDetailFields.follow_up_todos }] : [];
    specialDetailRows = specialDetailRows.filter(function (row) { return row.value; });
    var handleUpdateCertificateDetailItem = function handleUpdateCertificateDetailItem(idx) {
      var item = certificateDetailItems[idx] || {};
      var content = window.prompt("\u8BF7\u8F93\u5165\u672C\u6B21\u66F4\u65B0\u5185\u5BB9", item.update_content || "");
      if (!content) return;
      var today = new Date().toISOString().split("T")[0];
      var nextItems = certificateDetailItems.map(function (row, rowIdx) {
        if (rowIdx !== idx) return row;
        var logs = Array.isArray(row.logs) ? row.logs.slice() : [];
        logs.unshift({ date: today, content: content });
        return _objectSpread(_objectSpread({}, row), {}, { update_time: today, update_content: content, logs: logs });
      });
      setAdminSpecialShells(function (prev) {
        return (prev || []).map(function (sp) {
          if (!sp || sp.name !== activeSpecialPage) return sp;
          return _objectSpread(_objectSpread({}, sp), {}, { updated_at: today, detail_fields: _objectSpread(_objectSpread({}, sp.detail_fields || {}), {}, { certificate_items: nextItems }) });
        });
      });
    };
    var topicGridClass = sortedSpecialItems.length > 7 ? 'grid grid-cols-2 gap-x-5 gap-y-2' : 'space-y-2';
    var scrollToAffair = function scrollToAffair(itemId) {
      var target = document.getElementById('admin-special-affair-'.concat(itemId));
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    };
    var MetaPill = function MetaPill(_ref) {
      var label = _ref.label,
        value = _ref.value,
        tone = _ref.tone;
      if (!value) return null;
      return /*#__PURE__*/React.createElement('span', {
        className: 'inline-flex items-center px-3 py-1.5 rounded-full border text-xs font-medium '.concat(tone === 'status' ? getStatusPillClass(value) : 'bg-[#F5F5F7] border-[#E8E8ED] text-[#515154]')
      }, label, '：', value);
    };
    var MeetingDetailField = function MeetingDetailField(_ref2) {
      var label = _ref2.label,
        value = _ref2.value,
        wide = _ref2.wide;
      var htmlValue = String(value || '');
      var hasRichHtml = /<img\b|<p\b|<div\b|<br\b|<ul\b|<ol\b|<li\b|<span\b|<strong\b|<b\b/i.test(htmlValue);
      return /*#__PURE__*/React.createElement('div', {
        className: ''.concat(wide ? 'sm:col-span-2 ' : '', 'rounded-2xl border border-[#E8E8ED] bg-[#F5F5F7]/60 p-4 min-h-[88px]')
      }, /*#__PURE__*/React.createElement('div', {
        className: 'text-[12px] font-semibold text-[#86868B] mb-2'
      }, label), hasRichHtml ? /*#__PURE__*/React.createElement('div', {
        className: 'quick-note-content rich-preview-content text-[15px] leading-relaxed text-[#1D1D1F]',
        onClick: openRichTextImagePreview,
        dangerouslySetInnerHTML: { __html: htmlValue || '-' }
      }) : /*#__PURE__*/React.createElement('div', {
        className: 'text-[15px] leading-relaxed text-[#1D1D1F] whitespace-pre-wrap'
      }, value || '-'));
    };
    var handleEditSpecial = function handleEditSpecial() {
      var editingShell = shell || {};
      setEditReturnSpecialName(editingShell.name || activeSpecialPage || '');
      setMeetingMinutesEditMode(false);
      setActiveSpecialPage(null);
      setCurrentTab('input');
      setSelectedInputCategory('\u884C\u653F');
      setEditingAdminSpecialName(editingShell.name || activeSpecialPage || '');
      setSpecialNameInput(editingShell.name || activeSpecialPage || '');
      setSpecialDescInput(editingShell.description || '');
      setSpecialPartyInput((editingShell.associated_party || '').split(/[,\/]/).map(function (p) {
        return p.trim();
      }).filter(Boolean));
      setSpecialPartyQuery('');
      setSpecialStatusInput(editingShell.status || (specialTypeLabel === '\u4F1A\u8BAE\u7EAA\u8981' ? '\u5904\u7406\u5B8C\u6BD5' : '\u5904\u7406\u4E2D'));
      setSpecialStartDateInput(editingShell.start_date || new Date().toISOString().split('T')[0]);
      setSpecialEndDateInput(editingShell.end_date || '');
      setMeetingStartTimeInput((editingShell.detail_fields && editingShell.detail_fields.meeting_start_time) || editingShell.start_time || '');
      setMeetingEndTimeInput((editingShell.detail_fields && editingShell.detail_fields.meeting_end_time) || editingShell.end_time || '');
      setSpecialAttachmentsInput(editingShell.attachments || []);
      setVersionSpecialWizardSpecialType(editingShell.special_type || (isMeetingMinutesSpecial ? '\u4F1A\u8BAE\u7EAA\u8981' : ''));
      setSpecialDetailFields(editingShell.detail_fields || {});
      setSelectedSpecialAffairIds(sortedSpecialItems.map(function (item) {
        return item.id;
      }));
      setAdminCreateMode('special');
    };
    var handleDeleteSpecial = function handleDeleteSpecial() {
      if (!window.confirm('Delete this milestone? Linked items will be unlinked.')) return;
      var deletingName = shell && shell.name || activeSpecialPage;
      pendingDeletes.current.specials.add(String(deletingName));
      setAdminSpecialShells(function (prev) {
        return (prev || []).filter(function (sp) {
          return sp && sp.name !== deletingName;
        });
      });
      setItems(function (prevItems) {
        return (prevItems || []).map(function (item) {
          var itemSpecials = (item.special || '').split(/[,\/]/).map(function (sp) {
            return sp.trim();
          }).filter(Boolean);
          if (!itemSpecials.includes(deletingName)) return item;
          var nextSpecial = itemSpecials.filter(function (sp) {
            return sp !== deletingName;
          }).join('/');
          return _objectSpread(_objectSpread({}, item), {}, {
            special: nextSpecial,
            updated_at: new Date().toISOString().split('T')[0]
          });
        });
      });
      setActiveSpecialPage(null);
    };
    var handleEditMeetingInfo = function handleEditMeetingInfo() {
      var editingShell = shell || {};
      var fields = editingShell.detail_fields || {};
      var rawMeetingTags = editingShell.meeting_tags || fields.meeting_tags || [];
      if (typeof rawMeetingTags === 'string') rawMeetingTags = rawMeetingTags.split(/[\uFF0C,\u3001/]/);
      if (!Array.isArray(rawMeetingTags)) rawMeetingTags = [];
      var editingMeetingTags = Array.from(new Set(rawMeetingTags.map(function (tag) { return String(tag || '').trim(); }).filter(Boolean)));
      setMeetingQuickDraft({
        detailEdit: true,
        editName: editingShell.name || activeSpecialPage || '',
        meetingType: getMeetingType(editingShell),
        date: editingShell.start_date || new Date().toISOString().split('T')[0],
        title: editingShell.name || activeSpecialPage || '',
        start: fields.meeting_start_time || editingShell.start_time || '09:00',
        end: fields.meeting_end_time || editingShell.end_time || '10:00',
        participants: editingShell.associated_party || '',
        description: editingShell.description || '',
        tags: editingMeetingTags,
        tagQuery: ''
      });
    };
    var handleEditMeetingMinutes = function handleEditMeetingMinutes() {
      handleEditSpecial();
      setInputOrigin({ label: '\u4F1A\u8BAE\u7EAA\u8981', returnTab: 'meeting' });
      setMeetingMinutesEditMode(true);
    };
    var handleDeleteMeetingMinutes = handleDeleteSpecial;
    if (isCertificateSpecial) {
      var stepMetaRows = [{ label: '\u7C7B\u578B', value: getSpecialTypeDisplayName(specialTypeLabel) }, { label: '\u4E13\u9879\u5206\u7C7B', value: stepSpecialClassDetail }, { label: '\u5F53\u524D\u72B6\u6001', value: getStatusText(statusValue) }, { label: '\u66F4\u65B0\u4E8E', value: latestUpdated ? formatDateTime(latestUpdated) : '-' }, { label: isDemandStepSpecialDetail ? '\u5173\u8054\u9700\u6C42\u6570' : '\u5177\u4F53\u4E8B\u9879\u6570', value: String(isDemandStepSpecialDetail ? stepLinkedDemandItems.length : certificateDetailItems.length) + ' \u6761' }];
      return /*#__PURE__*/React.createElement('div', { className: 'w-full max-w-[1224px] mx-auto px-2 -mt-12 pb-20 animate-scaleUp' }, /*#__PURE__*/React.createElement('header', { className: 'h-[58px] flex items-center justify-between border-b border-[#D2D2D7] px-2', style: { backgroundColor: 'rgba(245, 245, 247, 0.4)', boxShadow: '0 0 0 100vmax rgba(245, 245, 247, 0.4)', clipPath: 'inset(0 -100vmax)' } }, /*#__PURE__*/React.createElement('h1', { className: 'text-[18px] font-extrabold leading-6 tracking-[-0.015em] text-[#1D1D1F]' }, '\u4E13\u9879\u8BE6\u60C5'), /*#__PURE__*/React.createElement('button', { type: 'button', onClick: function onClick() { return goBackToPreviousPage(function () { return setActiveSpecialPage(null); }); }, className: 'rounded-full bg-[#0071E3] px-4 py-1 text-[12px] font-normal text-white hover:bg-[#0066CC] transition-colors' }, '\u8FD4\u56DE')), /*#__PURE__*/React.createElement('section', { className: 'rounded-[28px] border border-[#E8E8ED] bg-white p-8 shadow-[0_12px_36px_rgba(0,0,0,0.035)]' }, /*#__PURE__*/React.createElement('div', { className: 'flex items-start justify-between gap-6' }, /*#__PURE__*/React.createElement('div', { className: 'min-w-0 flex-1' }, /*#__PURE__*/React.createElement('span', { className: 'inline-flex rounded-full border border-[#E8E8ED] bg-[#F5F5F7] px-3 py-1 text-xs font-semibold text-[#515154]' }, '\u5206\u6B65\u4E8B\u52A1\u529E\u7406'), /*#__PURE__*/React.createElement('h1', { className: 'mt-5 text-[40px] leading-tight font-semibold tracking-tight text-[#1D1D1F]' }, activeSpecialPage), /*#__PURE__*/React.createElement('p', { className: 'mt-4 text-[17px] leading-relaxed text-[#515154] whitespace-pre-wrap max-w-3xl' }, description || '\u6682\u65E0\u4E13\u9879\u63CF\u8FF0')), /*#__PURE__*/React.createElement('div', { className: 'shrink-0 flex items-center gap-3' }, /*#__PURE__*/React.createElement('button', { type: 'button', onClick: handleEditSpecial, className: 'rounded-full bg-[#0071E3] px-5 py-2 text-[13px] font-semibold text-white hover:bg-[#0066CC] transition-colors' }, '\u7F16\u8F91\u4E13\u9879'), /*#__PURE__*/React.createElement('button', { type: 'button', onClick: handleDeleteSpecial, className: 'rounded-full border border-[#FF3B30]/30 bg-white px-5 py-2 text-[13px] font-semibold text-[#FF3B30] hover:bg-[#FFF2F2] transition-colors' }, '\u5220\u9664'))), /*#__PURE__*/React.createElement('div', { className: 'mt-8 grid grid-cols-1 sm:grid-cols-5 gap-3' }, stepMetaRows.map(function (row) { return /*#__PURE__*/React.createElement('div', { key: row.label, className: 'rounded-2xl border border-[#E8E8ED] bg-[#F5F5F7]/60 px-4 py-3 min-h-[56px]' }, /*#__PURE__*/React.createElement('div', { className: 'text-[11px] font-semibold tracking-wider uppercase text-[#86868B]' }, row.label), /*#__PURE__*/React.createElement('div', { className: 'mt-1 text-sm font-medium text-[#1D1D1F]' }, row.value || '-')); })), isDemandStepSpecialDetail ? /*#__PURE__*/React.createElement('section', { className: 'mt-8 border-t border-[#E8E8ED] pt-7' }, /*#__PURE__*/React.createElement('div', { className: 'mb-4 flex items-baseline gap-3' }, /*#__PURE__*/React.createElement('h2', { className: 'text-[24px] font-semibold tracking-tight text-[#1D1D1F]' }, '\u5173\u8054\u9700\u6C42'), /*#__PURE__*/React.createElement('span', { className: 'text-sm text-[#86868B]' }, stepLinkedDemandItems.length, ' \u6761')), groupedStepLinkedDemands.length > 0 ? /*#__PURE__*/React.createElement('div', { className: 'space-y-8' }, groupedStepLinkedDemands.map(function (group) { return /*#__PURE__*/React.createElement('div', { key: group.date || 'pending' }, /*#__PURE__*/React.createElement('h3', { className: 'mb-4 text-[17px] font-semibold tracking-tight text-[#1D1D1F]' }, formatDemandExpectedLaunchGroup(group.date)), /*#__PURE__*/React.createElement('div', { className: 'grid grid-cols-1 md:grid-cols-2 gap-x-5 gap-y-4' }, group.items.map(function (demand) { var fields = demand.demand_fields || {}; return /*#__PURE__*/React.createElement('button', { key: demand.id, type: 'button', onClick: function onClick() { setActiveSpecialPage(null); setCurrentTab(getTabByCategory(demand.tags)); window.setTimeout(function () { return setActiveItemPage(demand); }, 0); }, className: 'min-h-[118px] rounded-[14px] border border-[#D2D2D7] bg-white px-5 py-4 text-left transition-all hover:border-[#1D1D1F] hover:bg-[#F5F5F7]/60 active:scale-[0.995]' }, /*#__PURE__*/React.createElement('div', { className: 'truncate text-[17px] font-semibold text-[#1D1D1F]' }, demand.title || '\u672A\u547D\u540D\u9700\u6C42'), /*#__PURE__*/React.createElement('p', { className: 'mt-2 line-clamp-2 text-[13px] leading-relaxed text-[#515154]' }, demand.current_log || '\u6682\u65E0\u4EFB\u4F55\u8BE6\u7EC6\u63CF\u8FF0'), /*#__PURE__*/React.createElement('div', { className: 'mt-3 flex flex-wrap gap-2' }, /*#__PURE__*/React.createElement('span', { className: 'rounded-full border border-[#E8E8ED] bg-[#F5F5F7] px-2.5 py-1 text-[11px] text-[#515154]' }, fields.priority || '\u4F18\u5148\u7EA7\u5F85\u8865\u5145'), /*#__PURE__*/React.createElement('span', { className: 'rounded-full border border-[#E8E8ED] bg-[#F5F5F7] px-2.5 py-1 text-[11px] text-[#515154]' }, getStatusText(demand.status || fields.status || '\u89C4\u5212\u4E2D')))); }))); })) : /*#__PURE__*/React.createElement('div', { className: 'rounded-2xl border border-dashed border-[#D2D2D7] bg-[#F5F5F7]/45 px-4 py-8 text-center text-sm text-[#86868B]' }, '\u6682\u65E0\u5173\u8054\u9700\u6C42')) : /*#__PURE__*/React.createElement('section', { className: 'mt-8 border-t border-[#E8E8ED] pt-7' }, /*#__PURE__*/React.createElement('div', { className: 'mb-4 flex items-baseline gap-3' }, /*#__PURE__*/React.createElement('h2', { className: 'text-[24px] font-semibold tracking-tight text-[#1D1D1F]' }, '\u5177\u4F53\u4E8B\u9879'), /*#__PURE__*/React.createElement('span', { className: 'text-sm text-[#86868B]' }, certificateDetailItems.length, ' \u9879')), groupedCertificateDetailItems.length > 0 ? /*#__PURE__*/React.createElement('div', { className: 'space-y-7' }, groupedCertificateDetailItems.map(function (group) { return /*#__PURE__*/React.createElement('div', { key: group.date }, /*#__PURE__*/React.createElement('div', { className: 'mb-3 text-[13px] font-semibold text-[#86868B]' }, group.date), /*#__PURE__*/React.createElement('div', { className: 'grid grid-cols-1 md:grid-cols-2 gap-4' }, group.items.map(function (item, idx) { var itemLogs = Array.isArray(item.logs) && item.logs.length > 0 ? item.logs : item.update_content ? [{ date: item.update_time, content: item.update_content }] : []; return /*#__PURE__*/React.createElement('div', { key: item.id || idx, className: 'rounded-2xl border border-[#E8E8ED] bg-white p-5 shadow-[0_8px_24px_rgba(0,0,0,0.025)]' }, /*#__PURE__*/React.createElement('div', { className: 'flex items-start justify-between gap-4' }, /*#__PURE__*/React.createElement('div', { className: 'min-w-0' }, /*#__PURE__*/React.createElement('h3', { className: 'text-[18px] font-semibold tracking-tight text-[#1D1D1F]' }, item.name || '\u672A\u547D\u540D\u4E8B\u9879'), /*#__PURE__*/React.createElement('div', { className: 'mt-1 flex flex-wrap gap-2 text-[12px] text-[#86868B]' }, /*#__PURE__*/React.createElement('span', null, '\u5BF9\u63A5\u4EBA\uFF1A', item.contact || '-'), /*#__PURE__*/React.createElement('span', null, getStepItemDateLabel(item), ' ', getStepItemDateValue(item) || '-'))), /*#__PURE__*/React.createElement('button', { type: 'button', onClick: function onClick() { return handleUpdateCertificateDetailItem(certificateDetailItems.indexOf(item)); }, className: 'shrink-0 rounded-full bg-[#0071E3] px-4 py-2 text-[12px] font-semibold text-white hover:bg-[#0066CC] transition-colors' }, '\u66F4\u65B0')), itemLogs.length > 0 && /*#__PURE__*/React.createElement('div', { className: 'mt-4 space-y-3 border-t border-[#F5F5F7] pt-4' }, itemLogs.map(function (log, logIdx) { return /*#__PURE__*/React.createElement('div', { key: logIdx, className: 'grid grid-cols-[96px_1fr] gap-3 text-sm' }, /*#__PURE__*/React.createElement('div', { className: 'text-[12px] font-medium text-[#86868B]' }, logIdx === 0 ? '\u6700\u65B0\u66F4\u65B0' : '\u66F4\u65B0\u4E8E ' + (log.date || '-')), /*#__PURE__*/React.createElement('div', { className: 'leading-relaxed text-[#1D1D1F] whitespace-pre-wrap' }, log.content || '-')); }))); }))); })) : /*#__PURE__*/React.createElement('div', { className: 'rounded-2xl border border-dashed border-[#D2D2D7] bg-[#F5F5F7]/45 px-4 py-8 text-center text-sm text-[#86868B]' }, '\u6682\u65E0\u5177\u4F53\u4E8B\u9879'))));
    }
    if (isMeetingMinutesSpecial) {
      var defaultMeetingDescriptionText = '\u8FD9\u662F\u8BE5\u884C\u653F\u4E13\u9879\u7684\u7B80\u4ECB\u5360\u4F4D\u3002\u540E\u7EED\u521B\u5EFA\u4E13\u9879\u65F6\uFF0C\u53EF\u5728\u8FD9\u91CC\u8865\u5145\u4E13\u9879\u80CC\u666F\u3001\u529E\u7406\u76EE\u6807\u3001\u6D89\u53CA\u8303\u56F4\u4EE5\u53CA\u5F53\u524D\u63A8\u8FDB\u7B56\u7565\u3002';
      var cleanMeetingFieldValue = function cleanMeetingFieldValue(value) {
        var text = String(value || '').trim();
        if (!text || text === '-' || text === defaultMeetingDescriptionText) return '';
        var hasImage = /<img\b/i.test(text);
        var plainText = text.replace(/<br\s*\/?\>/gi, '').replace(/<[^>]+>/g, '').replace(/&nbsp;/gi, ' ').trim();
        if (!hasImage && !plainText) return '';
        return text;
      };
      var meetingDateText = startDate ? formatDateTime(startDate) : '';
      var meetingTimeRange = [specialDetailFields.meeting_start_time, specialDetailFields.meeting_end_time].filter(Boolean).join(' - ');
      var hasMeetingMinutes = !!(cleanMeetingFieldValue(specialDetailFields.meeting_minutes) || cleanMeetingFieldValue(specialDetailFields.meeting_conclusion) || cleanMeetingFieldValue(specialDetailFields.follow_up_todos));
      var meetingDetailRows = [{ label: '\u4F1A\u8BAE\u7C7B\u578B', value: getMeetingType(shell || {}) }, { label: '\u4F1A\u8BAE\u65F6\u95F4', value: [meetingDateText, meetingTimeRange].filter(Boolean).join(' ') || '\u5F85\u8865\u5145' }, { label: '\u4F1A\u8BAE\u72B6\u6001', value: getStatusText(statusValue) || '\u5F85\u8865\u5145' }, { label: '\u53C2\u4F1A\u4EBA', value: relatedParties.length > 0 ? relatedParties.join(' / ') : '\u672A\u5F55\u5165\u53C2\u4F1A\u4EBA\u5458' }, { label: '\u4F1A\u8BAE\u80CC\u666F', value: cleanMeetingFieldValue(description) || '\u5F85\u8865\u5145', wide: true }];
      var parseMeetingDetailTags = function parseMeetingDetailTags(sourceShell) {
        var fields = sourceShell && sourceShell.detail_fields || {};
        var rawTags = sourceShell && sourceShell.meeting_tags || fields.meeting_tags || [];
        if (typeof rawTags === 'string') rawTags = rawTags.split(/[\uFF0C,\u3001/]/);
        if (!Array.isArray(rawTags)) rawTags = [];
        return Array.from(new Set(rawTags.map(function (tag) { return String(tag || '').trim(); }).filter(Boolean)));
      };
      var meetingDetailTags = parseMeetingDetailTags(shell || {});
      var saveMeetingDetailTags = function saveMeetingDetailTags(nextTags) {
        var normalizedTags = Array.from(new Set((nextTags || []).map(function (tag) { return String(tag || '').trim(); }).filter(Boolean)));
        var todayTextForTags = new Date().toISOString().split('T')[0];
        var nextShells = (adminSpecialShells || []).map(function (sp) {
          if (!sp || sp.name !== activeSpecialPage) return sp;
          return _objectSpread(_objectSpread({}, sp), {}, {
            meeting_tags: normalizedTags,
            detail_fields: _objectSpread(_objectSpread({}, sp.detail_fields || {}), {}, { meeting_tags: normalizedTags }),
            updated_at: todayTextForTags
          });
        });
        setAdminSpecialShells(nextShells);
        saveAllImmediate(items, nextShells, versionRecords);
      };
      var handleMeetingDetailTagKeyDown = function handleMeetingDetailTagKeyDown(e) {
        if (e.nativeEvent && e.nativeEvent.isComposing) return;
        if (e.key !== 'Enter') return;
        e.preventDefault();
        var value = String(meetingDetailTagQuery || '').trim();
        if (!value) return;
        saveMeetingDetailTags(Array.from(new Set([].concat(_toConsumableArray(meetingDetailTags), [value]))));
        setMeetingDetailTagQuery('');
      };
      var removeMeetingDetailTag = function removeMeetingDetailTag(tag) {
        saveMeetingDetailTags(meetingDetailTags.filter(function (item) { return item !== tag; }));
      };
      var renderMeetingDetailTagsInput = function renderMeetingDetailTagsInput() {
        return /*#__PURE__*/React.createElement('div', { className: 'mt-3 flex items-center gap-2 text-[12px] leading-5 text-[#86868B]' }, /*#__PURE__*/React.createElement('span', { className: 'shrink-0' }, 'Tags:'), meetingDetailTags.length > 0 ? /*#__PURE__*/React.createElement('div', { className: 'flex flex-wrap items-center gap-1.5' }, meetingDetailTags.map(function (tag) { return /*#__PURE__*/React.createElement('span', { key: tag, className: 'inline-flex items-center rounded-full border border-[#E8E8ED] bg-white px-2.5 py-0.5 text-[12px] font-medium text-[#1D1D1F]' }, tag); })) : /*#__PURE__*/React.createElement('span', { className: 'text-[#C7C7CC]' }, '\u65E0'));
      };
      if (hasMeetingMinutes) meetingDetailRows = meetingDetailRows.concat([{ label: '\u4F1A\u8BAE\u5185\u5BB9 / \u7EAA\u8981', value: cleanMeetingFieldValue(specialDetailFields.meeting_minutes), wide: true }, { label: '\u4F1A\u8BAE\u7ED3\u8BBA', value: cleanMeetingFieldValue(specialDetailFields.meeting_conclusion), wide: true }, { label: '\u540E\u7EED\u5F85\u529E\u4E8B\u9879', value: cleanMeetingFieldValue(specialDetailFields.follow_up_todos), wide: true }].filter(function (row) { return cleanMeetingFieldValue(row.value); })); var updateMeetingDetailQuickDraft = function updateMeetingDetailQuickDraft(key, value) {
        setMeetingQuickDraft(function (prev) {
          var next = _objectSpread(_objectSpread({}, prev || {}), {}, _defineProperty({}, key, value));
          if (key === 'meetingType' && value !== '\u4EA7\u54C1\u5468\u4F1A') next.productWeeklyReportText = '';
          if (key === 'meetingType' && value === '\u4EA7\u54C1\u5468\u4F1A' || key === 'date' && next.meetingType === '\u4EA7\u54C1\u5468\u4F1A') {
            var generated = buildProductWeeklyMeetingDraft(next.date || new Date().toISOString().split('T')[0]);
            next.title = generated.title;
            next.description = generated.reportText;
            next.productWeeklyReportText = generated.reportText;
            next.productWeeklyRangeStart = generated.rangeStart;
            next.productWeeklyRangeEnd = generated.rangeEnd;
          }
          return next;
        });
      };
      var meetingDetailQuickTimeOptions = [];
      for (var detailTimeHour = 0; detailTimeHour < 24; detailTimeHour += 1) {
        for (var detailTimeMinute = 0; detailTimeMinute < 60; detailTimeMinute += 15) {
          meetingDetailQuickTimeOptions.push(String(detailTimeHour).padStart(2, '0') + ':' + String(detailTimeMinute).padStart(2, '0'));
        }
      }
      var renderMeetingDetailQuickTimeSelect = function renderMeetingDetailQuickTimeSelect(key) {
        var currentValue = meetingQuickDraft && meetingQuickDraft[key] || '';
        var options = currentValue && !meetingDetailQuickTimeOptions.includes(currentValue) ? [currentValue].concat(_toConsumableArray(meetingDetailQuickTimeOptions)) : meetingDetailQuickTimeOptions;
        return /*#__PURE__*/React.createElement('select', { value: currentValue, onChange: function onChange(e) { return updateMeetingDetailQuickDraft(key, e.target.value); }, className: 'h-10 w-full cursor-pointer rounded-xl border border-[#E8E8ED] bg-[#F5F5F7] px-3 text-[13px] outline-none focus:border-[#FF9F0A]' }, options.map(function (time) { return /*#__PURE__*/React.createElement('option', { key: key + '-' + time, value: time }, time); }));
      };
      var saveMeetingDetailQuickDraft = function saveMeetingDetailQuickDraft() {
        var draft = meetingQuickDraft || {};
        if (!draft.detailEdit) return;
        var oldName = draft.editName || activeSpecialPage || '';
        var nextName = String(draft.title || '').trim() || oldName || '未命名会议';
        var todayText = new Date().toISOString().split('T')[0];
        var nextMeetingTags = Array.isArray(draft.tags) ? Array.from(new Set((draft.tags || []).map(function (tag) { return String(tag || '').trim(); }).filter(Boolean))) : [];
        var nextShells = (adminSpecialShells || []).map(function (sp) {
          if (!sp || sp.name !== oldName) return sp;
          var nextMeetingType = MEETING_TYPE_OPTIONS.includes(draft.meetingType) ? draft.meetingType : getMeetingType(sp);
          var nextDetailFields = _objectSpread(_objectSpread({}, sp.detail_fields || {}), {}, { meeting_type: nextMeetingType, meeting_start_time: draft.start || '', meeting_end_time: draft.end || '', meeting_tags: nextMeetingTags });
          if (nextMeetingType === '\u4EA7\u54C1\u5468\u4F1A' && draft.productWeeklyReportText) {
            nextDetailFields.meeting_minutes = meetingReportTextToHtml(draft.productWeeklyReportText);
            nextDetailFields.product_weekly_range_start = draft.productWeeklyRangeStart || '';
            nextDetailFields.product_weekly_range_end = draft.productWeeklyRangeEnd || '';
          }
          var nextShell = _objectSpread(_objectSpread({}, sp), {}, {
            name: nextName,
            description: draft.description || '',
            associated_party: draft.participants || '',
            start_date: draft.date || todayText,
            start_time: draft.start || '',
            end_date: draft.date || todayText,
            end_time: draft.end || '',
            status: getAutoMeetingStatus({ start_date: draft.date || todayText, start_time: draft.start || '', end_time: draft.end || '', detail_fields: nextDetailFields }),
            special_type: '会议沟通',
            meeting_type: nextMeetingType,
            meeting_tags: nextMeetingTags,
            detail_fields: nextDetailFields,
            updated_at: todayText
          });
          return nextShell;
        });
        setAdminSpecialShells(nextShells);
        saveAllImmediate(items, nextShells, versionRecords);
        setMeetingQuickDraft(null);
        setActiveSpecialPage(nextName);
      };
      var renderMeetingDetailQuickEditModal = function renderMeetingDetailQuickEditModal() {
        if (!meetingQuickDraft || !meetingQuickDraft.detailEdit) return null;
        return /*#__PURE__*/React.createElement('div', { className: 'fixed inset-0 z-50 flex items-start justify-center bg-black/10 px-4 pt-[86px] animate-fadeIn', onClick: function onClick() { return setMeetingQuickDraft(null); } }, /*#__PURE__*/React.createElement('div', { className: 'w-[500px] rounded-[18px] border border-[#D2D2D7] bg-white p-5 text-[#1D1D1F] shadow-[0_24px_70px_rgba(0,0,0,0.18)]', onClick: function onClick(e) { return e.stopPropagation(); } }, /*#__PURE__*/React.createElement('div', { className: 'mb-3 flex items-center justify-between' }, /*#__PURE__*/React.createElement('div', { className: 'flex items-center gap-2' }, /*#__PURE__*/React.createElement('span', { className: 'rounded-lg bg-[#1D1D1F] px-2 py-1 text-[12px] font-semibold text-white' }, '会议'), /*#__PURE__*/React.createElement('span', { className: 'text-[12px] text-[#86868B]' }, meetingQuickDraft.date || new Date().toISOString().split('T')[0])), /*#__PURE__*/React.createElement('button', { type: 'button', onClick: function onClick() { return setMeetingQuickDraft(null); }, className: 'inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#F5F5F7] text-[#86868B] hover:text-[#1D1D1F]' }, '×')), /*#__PURE__*/React.createElement('input', { autoFocus: true, value: meetingQuickDraft.title || '', onChange: function onChange(e) { return updateMeetingDetailQuickDraft('title', e.target.value); }, placeholder: '添加会议主题', className: 'h-10 w-full rounded-xl border border-[#8E8E93] bg-white px-3 text-[14px] outline-none focus:border-[#FF9F0A]' }), /*#__PURE__*/React.createElement('div', { className: 'mt-3 grid grid-cols-[1fr_120px_120px] gap-2' }, /*#__PURE__*/React.createElement('input', { type: 'date', value: meetingQuickDraft.date || '', onChange: function onChange(e) { return updateMeetingDetailQuickDraft('date', e.target.value); }, className: 'h-10 rounded-xl border border-[#E8E8ED] bg-[#F5F5F7] px-3 text-[13px] outline-none focus:border-[#FF9F0A]' }), renderMeetingDetailQuickTimeSelect('start'), renderMeetingDetailQuickTimeSelect('end')), /*#__PURE__*/React.createElement('input', { value: meetingQuickDraft.participants || '', onChange: function onChange(e) { return updateMeetingDetailQuickDraft('participants', e.target.value); }, placeholder: '参会人，多人用斜杠或逗号分隔', className: 'mt-3 h-10 w-full rounded-xl border border-[#E8E8ED] bg-[#F5F5F7] px-3 text-[13px] outline-none focus:border-[#FF9F0A]' }), /*#__PURE__*/React.createElement('div', { className: 'mt-3' }, /*#__PURE__*/React.createElement(FloatingTagInput, { label: 'Tags', tags: meetingQuickDraft.tags || [], setTags: function setTags(nextTags) { return updateMeetingDetailQuickDraft('tags', nextTags); }, inputValue: meetingQuickDraft.tagQuery || '', setInputValue: function setInputValue(value) { return updateMeetingDetailQuickDraft('tagQuery', value); }, onKeyDown: function onKeyDown(e) { if (e.nativeEvent && e.nativeEvent.isComposing) return; if (e.key !== 'Enter') return; e.preventDefault(); var value = String(meetingQuickDraft.tagQuery || '').trim(); if (!value) return; var tags = Array.from(new Set([].concat(_toConsumableArray(meetingQuickDraft.tags || []), [value]))); updateMeetingDetailQuickDraft('tags', tags); updateMeetingDetailQuickDraft('tagQuery', ''); } })), /*#__PURE__*/React.createElement('textarea', { value: meetingQuickDraft.description || '', onChange: function onChange(e) { return updateMeetingDetailQuickDraft('description', e.target.value); }, placeholder: '会议背景 / 简要说明', rows: 3, className: 'mt-3 w-full resize-none rounded-xl border border-[#E8E8ED] bg-[#F5F5F7] px-3 py-2 text-[13px] outline-none focus:border-[#FF9F0A]' }), /*#__PURE__*/React.createElement('div', { className: 'mt-5 flex items-center justify-end gap-2' }, /*#__PURE__*/React.createElement('button', { type: 'button', onClick: function onClick() { return setMeetingQuickDraft(null); }, className: 'rounded-full border border-[#E8E8ED] bg-white px-4 py-2 text-[13px] text-[#515154] hover:bg-[#F5F5F7]' }, '取消'), /*#__PURE__*/React.createElement('button', { type: 'button', onClick: saveMeetingDetailQuickDraft, className: 'rounded-full bg-[#FF9F0A] px-4 py-2 text-[13px] font-semibold text-white hover:bg-[#F28C00]' }, '保存会议'))));
      };
      return /*#__PURE__*/React.createElement('div', {
        className: 'w-full max-w-[1224px] mx-auto px-2 -mt-10 pb-16 animate-scaleUp'
      }, /*#__PURE__*/React.createElement('header', {
        className: 'min-h-[72px] pt-2 flex items-center justify-between border-b border-[#D2D2D7] px-2',
        style: { backgroundColor: 'rgba(245, 245, 247, 0.4)', boxShadow: '0 0 0 100vmax rgba(245, 245, 247, 0.4)', clipPath: 'inset(0 -100vmax)' }
      }, /*#__PURE__*/React.createElement('h1', {
        className: 'text-[18px] font-extrabold leading-6 tracking-[-0.015em] text-[#1D1D1F]'
      }, '\u4F1A\u8BAE\u8BE6\u60C5'), /*#__PURE__*/React.createElement('button', {
        type: 'button',
        onClick: function onClick() { return goBackToPreviousPage(function () { return setActiveSpecialPage(null); }); },
        className: 'rounded-full bg-[#0071E3] px-4 py-1 text-[12px] font-normal text-white hover:bg-[#0066CC] transition-colors'
      }, '\u8FD4\u56DE')), /*#__PURE__*/React.createElement('section', {
        className: 'pt-8'
      }, /*#__PURE__*/React.createElement('div', {
        className: 'flex items-start justify-between gap-6'
      }, /*#__PURE__*/React.createElement('div', {
        className: 'min-w-0'
      }, /*#__PURE__*/React.createElement('h1', {
        className: 'text-[44px] leading-tight font-semibold tracking-tight text-[#1D1D1F]'
      }, activeSpecialPage), /*#__PURE__*/React.createElement('div', {
        className: 'mt-3 text-[15px] leading-relaxed text-[#86868B]'
      }, '\u66F4\u65B0\u4E8E ', latestUpdated ? formatDateTime(latestUpdated) : '-')), /*#__PURE__*/React.createElement('div', {
        className: 'flex shrink-0 items-center gap-2 pt-1'
      }, /*#__PURE__*/React.createElement('button', {
        type: 'button',
        onClick: handleEditMeetingInfo,
        className: 'rounded-full bg-[#0071E3] px-5 py-2 text-[13px] font-semibold text-white shadow-[0_1px_2px_rgba(0,113,227,0.18)] hover:bg-[#0066CC] active:scale-[0.98] transition-all'
      }, '\u7F16\u8F91\u4F1A\u8BAE'), /*#__PURE__*/React.createElement('button', {
        type: 'button',
        onClick: handleDeleteMeetingMinutes,
        className: 'rounded-full border border-[#E8E8ED] bg-[#F5F5F7] px-4 py-2 text-[13px] font-medium text-[#86868B] hover:border-[#FFD1D1] hover:bg-[#FFF5F5] hover:text-[#D70015] active:scale-[0.98] transition-all'
      }, '\u5220\u9664'))), /*#__PURE__*/React.createElement('div', {
        className: 'mt-10 grid grid-cols-1 sm:grid-cols-2 gap-4'
      }, meetingDetailRows.map(function (row) {
        return /*#__PURE__*/React.createElement(MeetingDetailField, {
          key: row.label,
          label: row.label,
          value: row.value,
          wide: row.wide
        });
      })), !hasMeetingMinutes && /*#__PURE__*/React.createElement('div', {
        className: 'mt-8 rounded-2xl border border-dashed border-[#D2D2D7] bg-[#F5F5F7]/45 px-5 py-8 text-center'
      }, /*#__PURE__*/React.createElement('div', {
        className: 'text-[15px] font-semibold text-[#1D1D1F]'
      }, '\u8FD8\u6CA1\u6709\u6DFB\u52A0\u4F1A\u8BAE\u7EAA\u8981'), /*#__PURE__*/React.createElement('p', {
        className: 'mt-2 text-[13px] text-[#86868B]'
      }, '\u4F1A\u8BAE\u7ED3\u675F\u540E\u53EF\u4EE5\u5728\u8FD9\u91CC\u8865\u5145\u7EAA\u8981\u3001\u7ED3\u8BBA\u548C\u5F85\u529E\u3002'), /*#__PURE__*/React.createElement('button', {
        type: 'button',
        onClick: handleEditMeetingMinutes,
        className: 'mt-4 rounded-full bg-[#FF9F0A] px-5 py-2 text-[13px] font-semibold text-white hover:bg-[#F28C00] transition-colors'
      }, '\u65B0\u589E\u4F1A\u8BAE\u7EAA\u8981')), renderMeetingDetailTagsInput(), specialAttachments.length > 0 && /*#__PURE__*/React.createElement('div', {
        className: 'mt-8'
      }, /*#__PURE__*/React.createElement('h3', {
        className: 'text-[13px] font-semibold text-[#86868B] tracking-wider uppercase mb-3'
      }, '\u9644\u4EF6'), /*#__PURE__*/React.createElement('div', {
        className: 'grid grid-cols-1 sm:grid-cols-2 gap-3'
      }, specialAttachments.map(function (file, idx) {
        return /*#__PURE__*/React.createElement('button', {
          key: idx,
          type: 'button',
          onClick: function onClick() { return setPreviewingFile(file); },
          className: 'flex items-center gap-2.5 p-3 bg-[#F5F5F7] hover:bg-[#E8E8ED]/50 transition-colors border border-[#E8E8ED]/40 rounded-xl text-left'
        }, /*#__PURE__*/React.createElement('span', {
          className: 'text-[#86868B]'
        }, '\ud83d\udcce'), /*#__PURE__*/React.createElement('span', {
          className: 'min-w-0 flex flex-col'
        }, /*#__PURE__*/React.createElement('span', {
          className: 'text-xs font-medium text-[#1D1D1F] truncate'
        }, file.name), /*#__PURE__*/React.createElement('span', {
          className: 'text-[10px] text-[#86868B]'
        }, file.size)));
      })))), renderMeetingDetailQuickEditModal());
    }
    return /*#__PURE__*/React.createElement('div', {
      className: 'w-full max-w-[1224px] mx-auto px-2 -mt-12 pb-16 animate-scaleUp'
    }, /*#__PURE__*/React.createElement('header', {
      className: 'h-[58px] flex items-center justify-between border-b border-[#D2D2D7] px-2',
      style: { backgroundColor: 'rgba(245, 245, 247, 0.4)', boxShadow: '0 0 0 100vmax rgba(245, 245, 247, 0.4)', clipPath: 'inset(0 -100vmax)' }
    }, /*#__PURE__*/React.createElement('h1', {
      className: 'text-[18px] font-extrabold leading-6 tracking-[-0.015em] text-[#1D1D1F]'
    }, '\u4E13\u9879\u8BE6\u60C5'), /*#__PURE__*/React.createElement('button', {
      type: 'button',
      onClick: function onClick() { return goBackToPreviousPage(function () { return setActiveSpecialPage(null); }); },
      className: 'rounded-full bg-[#0071E3] px-4 py-1 text-[12px] font-normal text-white hover:bg-[#0066CC] transition-colors'
    }, '\u8FD4\u56DE')), /*#__PURE__*/React.createElement('section', {
      className: 'pt-8 grid grid-cols-[minmax(0,1fr)_380px] gap-28 pb-16 border-b border-[#D2D2D7]'
    }, /*#__PURE__*/React.createElement('div', null, /*#__PURE__*/React.createElement('h1', {
      className: 'text-[44px] leading-tight font-semibold tracking-tight text-[#1D1D1F]'
    }, activeSpecialPage), /*#__PURE__*/React.createElement('p', {
      className: 'mt-6 text-[19px] leading-[1.65] text-[#1D1D1F] max-w-3xl whitespace-pre-wrap'
    }, description), !isDemandSpecialPage && /*#__PURE__*/React.createElement('div', {
      className: 'mt-6 flex flex-wrap items-center gap-2'
    }, /*#__PURE__*/React.createElement('button', {
      type: 'button',
      onClick: handleEditSpecial,
      className: 'rounded-full bg-[#0071E3] px-5 py-2 text-[13px] font-semibold text-white shadow-[0_1px_2px_rgba(0,113,227,0.18)] hover:bg-[#0066CC] active:scale-[0.98] transition-all'
    }, '\u7F16\u8F91\u4E13\u9879'), /*#__PURE__*/React.createElement('button', {
      type: 'button',
      onClick: handleDeleteSpecial,
      className: 'rounded-full border border-[#E8E8ED] bg-[#F5F5F7] px-4 py-2 text-[13px] font-medium text-[#86868B] hover:border-[#FFD1D1] hover:bg-[#FFF5F5] hover:text-[#D70015] active:scale-[0.98] transition-all'
    }, '\u5220\u9664')), /*#__PURE__*/React.createElement('div', {
      className: 'mt-7 flex flex-wrap gap-2'
    }, /*#__PURE__*/React.createElement(MetaPill, {
      label: "类型",
      value: getSpecialTypeDisplayName(specialTypeLabel)
    }), !isCertificateSpecial && /*#__PURE__*/React.createElement(MetaPill, {
      label: isDemandSpecialPage ? '\u5BF9\u63A5\u4E1A\u52A1/\u8D1F\u8D23\u4EBA' : '\u5173\u8054\u65B9/\u7CFB\u7EDF',
      value: relatedParties.length > 0 ? relatedParties.join(' / ') : '未设置'
    }), /*#__PURE__*/React.createElement(MetaPill, {
      label: '当前状态',
      value: getStatusText(statusValue),
      tone: 'status'
    }), /*#__PURE__*/React.createElement(MetaPill, {
      label: '开始时间',
      value: startDate ? formatDateTime(startDate) : ''
    }), /*#__PURE__*/React.createElement(MetaPill, {
      label: '结束时间',
      value: endDate ? formatDateTime(endDate) : '未设置'
    }), /*#__PURE__*/React.createElement(MetaPill, {
      label: '创建时间',
      value: createdAt ? formatDateTime(createdAt) : ''
    }), /*#__PURE__*/React.createElement(MetaPill, {
      label: '更新于',
      value: latestUpdated ? formatDateTime(latestUpdated) : ''
    })), specialDetailRows.length > 0 && /*#__PURE__*/React.createElement('div', {
      className: 'mt-8 grid grid-cols-1 sm:grid-cols-2 gap-3 max-w-3xl'
    }, specialDetailRows.map(function (row) {
      return /*#__PURE__*/React.createElement('div', {
        key: row.label,
        className: 'rounded-2xl border border-[#E8E8ED] bg-[#F5F5F7]/60 p-4'
      }, /*#__PURE__*/React.createElement('div', {
        className: 'text-[11px] font-semibold tracking-wider uppercase text-[#86868B]'
      }, row.label), /*#__PURE__*/React.createElement('div', {
        className: 'mt-2 text-sm leading-relaxed text-[#1D1D1F] whitespace-pre-wrap'
      }, row.value));
    })), isCertificateSpecial && /*#__PURE__*/React.createElement('section', {
      className: 'mt-9 max-w-4xl border-t border-[#E8E8ED] pt-7'
    }, /*#__PURE__*/React.createElement('div', {
      className: 'mb-4 flex items-baseline gap-3'
    }, /*#__PURE__*/React.createElement('h2', {
      className: 'text-[24px] font-semibold tracking-tight text-[#1D1D1F]'
    }, '\u5177\u4F53\u4E8B\u9879\u62C6\u5206'), /*#__PURE__*/React.createElement('span', {
      className: 'text-sm text-[#86868B]'
    }, certificateDetailItems.length, ' \u9879')), certificateDetailItems.length > 0 ? /*#__PURE__*/React.createElement('div', {
      className: 'space-y-4'
    }, certificateDetailItems.map(function (item, idx) {
      var itemLogs = Array.isArray(item.logs) && item.logs.length > 0 ? item.logs : item.update_content ? [{ date: item.update_time, content: item.update_content }] : [];
      var linkedDemandItems = (Array.isArray(item.linked_demand_ids) ? item.linked_demand_ids : []).map(function (id) {
        return (items || []).find(function (demand) { return demand && demand.id === id; });
      }).filter(Boolean);
      return /*#__PURE__*/React.createElement('div', {
        key: item.id || idx,
        className: 'rounded-2xl border border-[#E8E8ED] bg-white p-5 shadow-[0_8px_24px_rgba(0,0,0,0.025)]'
      }, /*#__PURE__*/React.createElement('div', {
        className: 'flex items-start justify-between gap-4'
      }, /*#__PURE__*/React.createElement('div', {
        className: 'min-w-0'
      }, /*#__PURE__*/React.createElement('h3', {
        className: 'text-[18px] font-semibold tracking-tight text-[#1D1D1F]'
      }, item.name || '\u672A\u547D\u540D\u4E8B\u9879'), /*#__PURE__*/React.createElement('div', {
        className: 'mt-1 flex flex-wrap items-center gap-2 text-[12px] text-[#86868B]'
      }, /*#__PURE__*/React.createElement('span', null, '\u5BF9\u63A5\u4EBA\uFF1A', item.contact || '-'), /*#__PURE__*/React.createElement('span', null, '\u66F4\u65B0\u4E8E ', item.update_time || '-'))), /*#__PURE__*/React.createElement('button', {
        type: 'button',
        onClick: function onClick() { return handleUpdateCertificateDetailItem(idx); },
        className: 'shrink-0 rounded-full bg-[#0071E3] px-4 py-2 text-[12px] font-semibold text-white hover:bg-[#0066CC] transition-colors'
      }, '\u66F4\u65B0\u4E8B\u9879')), linkedDemandItems.length > 0 && /*#__PURE__*/React.createElement('div', {
        className: 'mt-4 flex flex-wrap gap-2 border-t border-[#F5F5F7] pt-4'
      }, linkedDemandItems.map(function (demand) {
        var fields = demand.demand_fields || {};
        var typeLabel = fields.record_type || fields.demand_type || '需求';
        return /*#__PURE__*/React.createElement('button', {
          key: demand.id,
          type: 'button',
          onClick: function onClick() {
            setActiveSpecialPage(null);
            setCurrentTab(getTabByCategory(demand.tags));
            window.setTimeout(function () { return setActiveItemPage(demand); }, 0);
          },
          className: 'inline-flex max-w-full items-center gap-2 rounded-full border border-[#D2D2D7] bg-[#F5F5F7]/70 px-3 py-1.5 text-[12px] text-[#1D1D1F] hover:border-[#0071E3] hover:text-[#0071E3] transition-colors'
        }, /*#__PURE__*/React.createElement('span', {
          className: 'shrink-0 rounded-full bg-white px-1.5 py-0.5 text-[10px] text-[#86868B]'
        }, typeLabel), /*#__PURE__*/React.createElement('span', {
          className: 'truncate'
        }, demand.title || '未命名需求'));
      })), itemLogs.length > 0 && /*#__PURE__*/React.createElement('div', {
        className: 'mt-4 space-y-3 border-t border-[#F5F5F7] pt-4'
      }, itemLogs.map(function (log, logIdx) {
        return /*#__PURE__*/React.createElement('div', {
          key: logIdx,
          className: 'grid grid-cols-[120px_1fr] gap-4 text-sm'
        }, /*#__PURE__*/React.createElement('div', {
          className: 'text-[12px] font-medium text-[#86868B]'
        }, logIdx === 0 ? '\u6700\u65B0\u66F4\u65B0' : '\u66F4\u65B0\u4E8E ' + (log.date || '-')), /*#__PURE__*/React.createElement('div', {
          className: 'leading-relaxed text-[#1D1D1F] whitespace-pre-wrap'
        }, log.content || '-'));
      })));
    })) : /*#__PURE__*/React.createElement('div', {
      className: 'rounded-2xl border border-dashed border-[#D2D2D7] bg-[#F5F5F7]/45 px-4 py-8 text-center text-sm text-[#86868B]'
    }, '\u6682\u65E0\u5177\u4F53\u4E8B\u9879')), specialAttachments.length > 0 && /*#__PURE__*/React.createElement('div', {
      className: 'mt-8 max-w-2xl'
    }, /*#__PURE__*/React.createElement('h3', {
      className: 'text-[13px] font-semibold text-[#86868B] tracking-wider uppercase mb-3'
    }, '附件'), /*#__PURE__*/React.createElement('div', {
      className: 'grid grid-cols-1 sm:grid-cols-2 gap-3'
    }, specialAttachments.map(function (file, idx) {
      return /*#__PURE__*/React.createElement('button', {
        key: idx,
        type: 'button',
        onClick: function onClick() {
          return setPreviewingFile(file);
        },
        className: 'flex items-center gap-2.5 p-3 bg-[#F5F5F7] hover:bg-[#E8E8ED]/50 transition-colors border border-[#E8E8ED]/40 rounded-xl text-left'
      }, /*#__PURE__*/React.createElement('span', {
        className: 'text-[#86868B]'
      }, '📎'), /*#__PURE__*/React.createElement('span', {
        className: 'min-w-0 flex flex-col'
      }, /*#__PURE__*/React.createElement('span', {
        className: 'text-xs font-medium text-[#1D1D1F] truncate'
      }, file.name), /*#__PURE__*/React.createElement('span', {
        className: 'text-[10px] text-[#86868B]'
      }, file.size)));
    })))), !isMeetingMinutesSpecial && !isCertificateSpecial && /*#__PURE__*/React.createElement('aside', {
      className: 'pt-3'
    }, /*#__PURE__*/React.createElement('h2', {
      className: 'text-[24px] font-semibold tracking-tight text-[#1D1D1F] mb-6'
    }, isDemandSpecialPage ? '\u9009\u62E9\u9700\u6C42\uFF1A' : '\u9009\u62E9\u5177\u4F53\u4E8B\u52A1\uFF1A'), sortedSpecialItems.length > 0 ? /*#__PURE__*/React.createElement('div', {
      className: topicGridClass
    }, sortedSpecialItems.map(function (item) {
      return /*#__PURE__*/React.createElement('button', {
        key: item.id,
        onClick: function onClick() {
          return scrollToAffair(item.id);
        },
        className: 'block text-left text-[16px] leading-relaxed font-medium text-[#1D1D1F] hover:text-[#0066CC] transition-colors'
      }, item.title, /*#__PURE__*/React.createElement('span', {
        className: 'ml-1 text-[#1D1D1F]'
      }, '›'));
    })) : /*#__PURE__*/React.createElement('p', {
      className: 'text-sm text-[#86868B] leading-relaxed'
    }, isDemandSpecialPage ? '\u5F53\u524D\u9700\u6C42\u4E3B\u9898\u4E0B\u8FD8\u6CA1\u6709\u9700\u6C42\u3002' : '\u5F53\u524D\u4E13\u9879\u4E0B\u8FD8\u6CA1\u6709\u5177\u4F53\u4E8B\u52A1\u3002'))), !isMeetingMinutesSpecial && /*#__PURE__*/React.createElement('div', {
      className: 'space-y-0'
    }, sortedSpecialItems.length > 0 ? sortedSpecialItems.map(function (item, idx) {
      var latestLog = item.logs && item.logs.length > 0 ? item.logs[0] : {
        log: item.current_log,
        date: item.updated_at,
        attachments: item.attachments || []
      };
      return /*#__PURE__*/React.createElement('section', {
        key: item.id,
        id: 'admin-special-affair-'.concat(item.id),
        className: 'scroll-mt-24 grid grid-cols-[300px_1fr] gap-20 py-10 '.concat(idx > 0 ? 'border-t border-[#D2D2D7]' : '')
      }, /*#__PURE__*/React.createElement('aside', null, /*#__PURE__*/React.createElement('h2', {
        className: 'text-[24px] font-semibold tracking-tight text-[#1D1D1F] leading-snug'
      }, item.title), /*#__PURE__*/React.createElement('div', {
        className: 'mt-3 text-sm text-[#6E6E73]'
      }, formatUpdatedAt(item.updated_at))), /*#__PURE__*/React.createElement('div', null, /*#__PURE__*/React.createElement('p', {
        className: 'text-[17px] leading-[1.6] text-[#1D1D1F] whitespace-pre-wrap'
      }, latestLog.log || item.current_log), latestLog.attachments && latestLog.attachments.length > 0 && /*#__PURE__*/React.createElement('div', {
        className: 'mt-5 grid grid-cols-1 gap-2 max-w-xl'
      }, latestLog.attachments.map(function (file, fIdx) {
        return /*#__PURE__*/React.createElement('button', {
          key: fIdx,
          type: 'button',
          onClick: function onClick() {
            return setPreviewingFile(file);
          },
          className: 'flex items-center gap-2.5 p-3 bg-[#F5F5F7] hover:bg-[#E8E8ED]/50 transition-colors border border-[#E8E8ED]/40 rounded-xl cursor-pointer text-left'
        }, /*#__PURE__*/React.createElement('span', {
          className: 'text-[#86868B]'
        }, '📎'), /*#__PURE__*/React.createElement('span', {
          className: 'flex flex-col min-w-0'
        }, /*#__PURE__*/React.createElement('span', {
          className: 'text-xs font-medium text-[#1D1D1F] truncate'
        }, file.name), /*#__PURE__*/React.createElement('span', {
          className: 'text-[10px] text-[#86868B]'
        }, file.size)));
      }))));
    }) : /*#__PURE__*/React.createElement('div', {
      className: 'py-14 text-sm text-[#86868B] border-t border-[#D2D2D7]'
    }, isDemandSpecialPage ? '\u6682\u65E0\u9700\u6C42\u660E\u7EC6\u3002' : '\u6682\u65E0\u5177\u4F53\u4E8B\u52A1\u660E\u7EC6\u3002')));
  };
  var renderMeetingCollabPage = function renderMeetingCollabPage() { return null; };
  var renderDailyAffairPage = function renderDailyAffairPage() { return null; };

  var renderAdminSearchList = function renderAdminSearchList() {
    var adminItems = filteredItems;
    var isAdminList = currentTab === 'admin';
    var isWenyuanList = currentTab === 'wenyuan';
    var isMeetingCollabList = currentTab === 'meeting';
    var isAffairCatalogList = isAdminList || isWenyuanList || isMeetingCollabList;
    var currentListName = currentTab === 'demand' ? '\u9700\u6C42\u8FED\u4EE3' : currentTab === 'business' ? '\u4E1A\u52A1\u4E2D\u53F0' : currentTab === 'intelligent' ? '\u667A\u94FE\u5E73\u53F0' : currentTab === 'tech' ? '\u6280\u672F\u4E2D\u53F0' : isMeetingCollabList ? '\u4F1A\u8BAE\u534F\u4F5C' : isWenyuanList ? '\u65E5\u5E38\u4E8B\u52A1' : '\u5176\u4ED6\u4E8B\u52A1';
    var currentListItemName = isAffairCatalogList ? '\u8BB0\u5F55' : '\u9700\u6C42';
    var currentGroupName = isAffairCatalogList ? '\u4E13\u9879' : '\u9700\u6C42\u6807\u9898';
    var currentUnassignedGroup = isAffairCatalogList ? '\u672A\u5F52\u5C5E\u4E13\u9879' : '\u672A\u5F52\u5C5E\u9700\u6C42\u4E3B\u9898';
    var currentUngroupedText = isAffairCatalogList ? '\u975E\u4E13\u9879\u8BB0\u5F55' : '\u72EC\u7ACB\u9700\u6C42';
    var currentStatusPrefix = isAffairCatalogList ? '\u4E8B\u52A1\u72B6\u6001\uFF1A' : '\u9700\u6C42\u72B6\u6001\uFF1A';
    var statusDisplayMap = {
      '等待处理': '规划中',
      '待开始': '规划中',
      '未开始': '规划中',
      '处理中': '研发中',
      '进行中': '研发中',
      '处理完毕': '已上线',
      '已完成': '已上线',
      '取消': '已取消'
    };
    var formatAdminUpdatedAt = function formatAdminUpdatedAt(date) {
      return "\u66F4\u65B0\u4E8E ".concat(date || '-', " 12:30");
    };
    var getDemandVersion = function getDemandVersion(item) {
      var fields = (item === null || item === void 0 ? void 0 : item.demand_fields) || {};
      var explicitVersion = fields.version_no || fields.version || fields.iteration_version || fields.planned_version || '';
      if (explicitVersion) return explicitVersion;
      return '';
    };
    var getDemandProgress = function getDemandProgress(status) {
      return statusDisplayMap[status || '\u5904\u7406\u4E2D'] || status || '\u8FDB\u884C\u4E2D';
    };
    var getDemandListStatusPillClass = function getDemandListStatusPillClass(status) {
      var text = getDemandProgress(status || '');
      if (text.indexOf('\u53D6\u6D88') >= 0) return 'border-[#D2D2D7] bg-[#F5F5F7]/75 text-[#86868B]';
      if (text.indexOf('\u5F85') >= 0 || text.indexOf('\u672A') >= 0) return 'border-[#FFE3B5] bg-[#FFF7EC]/70 text-[#B26A00]';
      if (text.indexOf('\u8BBE\u8BA1') >= 0) return 'border-[#D9CCFF] bg-[#F4F0FF]/70 text-[#6E4DCC]';
      if (text.indexOf('\u8FDB\u884C') >= 0 || text.indexOf('\u7814\u53D1') >= 0 || text.indexOf('\u5904\u7406') >= 0) return 'border-[#BBDFFF] bg-[#EEF6FF]/70 text-[#0071E3]';
      if (text.indexOf('\u6D4B\u8BD5') >= 0) return 'border-[#CDE7FF] bg-[#F0FAFF]/70 text-[#087EA4]';
      if (text.indexOf('\u5B8C\u6210') >= 0 || text.indexOf('\u4E0A\u7EBF') >= 0) return 'border-[#C9EFD2] bg-[#F0FFF4]/70 text-[#248A3D]';
      return 'border-[#E8E8ED] bg-[#F5F5F7]/70 text-[#6E6E73]';
    };
    var getDemandTypePillClass = function getDemandTypePillClass(type) {
      if (type === 'Bug') return 'border-[#FFD6E7] bg-[#FFF2F7]/80 text-[#C02B6B]';
      if (type === '\u4F18\u5316\u6539\u9020') return 'border-[#D9CCFF] bg-[#F4F0FF]/80 text-[#6E4DCC]';
      if (type === '\u6570\u636E/\u62A5\u8868') return 'border-[#BFE7FF] bg-[#F0FAFF]/80 text-[#087EA4]';
      return 'border-[#CFE5FF] bg-[#F3F9FF]/80 text-[#0066CC]';
    };
    var cleanDemandListDescription = function cleanDemandListDescription(text) {
      if (!text) return '';
      var cleaned = String(text)
        .replace(/<img\b[^>]*>/gi, ' [图片] ')
        .replace(/<br\s*\/?\s*>/gi, '\n')
        .replace(/<\/(p|div|li|h[1-6])>/gi, '\n')
        .replace(/<[^>]+>/g, '')
        .replace(/&nbsp;/gi, ' ')
        .replace(/&amp;/gi, '&')
        .replace(/&lt;/gi, '<')
        .replace(/&gt;/gi, '>')
        .replace(/\s*\[图片\]\s*/g, ' [图片] ')
        .replace(/[ \t]+/g, ' ')
        .replace(/\n\s*\n+/g, '\n')
        .trim();
      if (!isAffairCatalogList) cleaned = cleaned.replace(/[；;，,、\s]*\u7248\u672C\u53F7?[:：][^；;\n。]*/g, '').trim();
      return cleaned || '\u6682\u65E0\u8FDB\u5C55\u8BB0\u5F55';
    };
    var baseSortOptions = [{
      key: 'latest',
      label: '最新'
    }, {
      key: 'updatedAsc',
      label: '更新时间：升序'
    }, {
      key: 'updatedDesc',
      label: '更新时间：倒序'
    }];
    var statusSortOptions = [{
      key: 'statusWaiting',
      label: currentStatusPrefix + '\u5F85\u5F00\u59CB',
      status: '等待处理'
    }, {
      key: 'statusDoing',
      label: currentStatusPrefix + '\u8FDB\u884C\u4E2D',
      status: '处理中'
    }, {
      key: 'statusDone',
      label: currentStatusPrefix + '\u5DF2\u5B8C\u6210',
      status: '处理完毕'
    }, {
      key: 'statusCanceled',
      label: currentStatusPrefix + '\u5DF2\u53D6\u6D88',
      status: '取消'
    }];
    var sortOptions = baseSortOptions.concat(isAffairCatalogList ? statusSortOptions : []);
    var currentSortOption = sortOptions.find(function (option) {
      return option.key === adminSortMode;
    }) || sortOptions[0];
    var getItemCreatedDate = function getItemCreatedDate(item) {
      var logs = item.logs || [];
      if (item.created_at) return item.created_at;
      if (logs.length > 0) return logs[logs.length - 1].date || item.updated_at;
      return item.updated_at;
    };
    var adminSpecialNames = Array.from(new Set([].concat(_toConsumableArray(adminItems.map(function (item) {
      var _item$special;
      return (_item$special = item.special) === null || _item$special === void 0 ? void 0 : _item$special.trim();
    }).filter(Boolean)), _toConsumableArray(isAffairCatalogList ? (adminSpecialShells || []).filter(function (sp) { return isAdminList || isWenyuanList && isWenyuanSpecialShell(sp) || isMeetingCollabList && isMeetingRecordType(sp && sp.special_type); }).map(function (sp) {
      return sp && sp.name;
    }).filter(Boolean) : []))));
    var splitPartyText = function splitPartyText(text) {
      return String(text || '').split(/[,，、\/]/).map(function (p) {
        return p.trim();
      }).filter(Boolean);
    };
    var adminPartyNames = Array.from(new Set(adminItems.flatMap(function (item) {
      var fields = item.demand_fields || {};
      return [].concat(_toConsumableArray(splitPartyText(item.associated_party)), _toConsumableArray(splitPartyText(fields.business_side)), _toConsumableArray(splitPartyText(fields.owner)));
    }))); var specialShells = adminSpecialNames.map(function (name) {
      var shell = (adminSpecialShells || []).find(function (sp) { return sp && sp.name === name; }) || null;
      var shellItems = adminItems.filter(function (item) {
        return item.special === name;
      });
      var latest = shellItems.reduce(function (latestItem, item) {
        return !latestItem || new Date(item.updated_at) > new Date(latestItem.updated_at) ? item : latestItem;
      }, null);
      var newestCreated = shellItems.reduce(function (latestDate, item) {
        var createdDate = getItemCreatedDate(item);
        return !latestDate || new Date(createdDate) > new Date(latestDate) ? createdDate : latestDate;
      }, null);
      var unfinishedCount = shellItems.filter(function (item) {
        return !['处理完毕', '取消'].includes(item.status);
      }).length;
      var shellSpecialType = shell && shell.special_type || (isAffairCatalogList ? "\u4E13\u9879" : "\u9700\u6C42\u4E3B\u9898");
      var isMeetingShell = shellSpecialType === "\u4F1A\u8BAE\u7EAA\u8981" || shellSpecialType === "\u4F1A\u8BAE\u6C9F\u901A";
      var shellStatusRaw = isMeetingShell ? getAutoMeetingStatus(shell || {}) : shell && shell.status || (unfinishedCount > 0 ? '处理中' : '处理完毕');
      var shellPartyText = Array.from(new Set([].concat(_toConsumableArray(splitPartyText(shell && shell.associated_party)), _toConsumableArray(shellItems.flatMap(function (item) {
        var fields = item.demand_fields || {};
        return [].concat(_toConsumableArray(splitPartyText(item.associated_party)), _toConsumableArray(splitPartyText(fields.business_side)), _toConsumableArray(splitPartyText(fields.owner)));
      }))))).join(' / ') || '未关联';
      return {
        id: "special-".concat(name),
        type: 'special',
        title: name,
        subtitle: "".concat(shellItems.length, isAffairCatalogList ? " \u4E2A\u5177\u4F53\u4E8B\u52A1" : " \u4E2A\u9700\u6C42"),
        description: cleanDemandListDescription(shell && shell.description || (latest === null || latest === void 0 ? void 0 : latest.current_log) || '暂无进展记录'),
        party: shellPartyText,
        date: (latest === null || latest === void 0 ? void 0 : latest.updated_at) || shell && shell.updated_at || '-',
        createdDate: newestCreated || shell && shell.created_at || (latest === null || latest === void 0 ? void 0 : latest.updated_at) || '-',
        statusRaw: shellStatusRaw,
        childStatuses: shellItems.map(function (item) {
          return item.status || '处理中';
        }).concat(isMeetingShell ? [shellStatusRaw] : []),
        childVersions: Array.from(new Set(shellItems.map(function (item) {
          return getDemandVersion(item);
        }).filter(Boolean))),
        childSystems: Array.from(new Set(shellItems.map(function (item) {
          return normalizeDemandCategory(item.tags);
        }).filter(function (system) { return isDemandCategory(system); }))),
        childProgresses: Array.from(new Set(shellItems.map(function (item) {
          return getDemandProgress(item.status || '处理中');
        }).filter(Boolean))),
        status: isMeetingShell ? '\u5DF2\u5B8C\u6210' : unfinishedCount > 0 ? "".concat(unfinishedCount, " \u4E2A\u5F85\u63A8\u8FDB") : '已完结',
        specialType: shellSpecialType,
        adminType: isMeetingShell ? '\u4F1A\u8BAE\u6C9F\u901A' : shellSpecialType || '\u4E13\u9879',
        metaPills: [{ label: "\u7C7B\u578B", value: isMeetingShell ? '\u4F1A\u8BAE\u6C9F\u901A' : shellSpecialType }, { label: isAffairCatalogList ? "\u4E8B\u52A1" : "\u9700\u6C42", value: shellItems.length ? "".concat(shellItems.length, " \u6761") : "" }, { label: "\u72B6\u6001", value: getStatusText(shellStatusRaw) }].filter(function (row) { return row.value; }),
        raw: name
      };
    });
    var affairRows = adminItems.map(function (item) {
      var fields = item.demand_fields || {};
      var partyText = Array.from(new Set([].concat(_toConsumableArray(splitPartyText(item.associated_party)), _toConsumableArray(splitPartyText(fields.business_side)), _toConsumableArray(splitPartyText(fields.owner))))).join(' / ') || '未关联';
      var demandMetaPills = isAffairCatalogList ? [] : [{ label: "\u7C7B\u578B", value: fields.record_type || fields.demand_type }, { label: "\u4F18\u5148\u7EA7", value: fields.priority }, { label: "\u671F\u671B\u4E0A\u7EBF", value: fields.expected_launch_date }, { label: "对接业务端", value: fields.business_side || fields.owner }].filter(function (row) {
        return row.value;
      });
      return {
        id: "item-".concat(item.id),
        type: 'item',
        title: item.title,
        subtitle: partyText,
        description: cleanDemandListDescription(item.current_log),
        party: partyText,
        special: item.special || currentUnassignedGroup,
        date: item.updated_at,
        createdDate: getItemCreatedDate(item),
        statusRaw: item.status || '处理中',
        status: item.status || '处理中',
        adminType: isMaterialRecord(item) ? '\u8D44\u6599\u8BB0\u5F55' : isQuickNoteItem(item) ? '\u968F\u624B\u6742\u8BB0' : item.special_type === '\u4F1A\u8BAE\u7EAA\u8981' || item.special_type === '\u4F1A\u8BAE\u6C9F\u901A' ? '\u4F1A\u8BAE\u6C9F\u901A' : '\u65E5\u5E38\u4E8B\u52A1',
        demandType: fields.record_type || fields.demand_type || '\u9700\u6C42',
        version: getDemandVersion(item) || '',
        system: normalizeDemandCategory(item.tags),
        progress: getDemandProgress(item.status || '处理中'),
        metaPills: demandMetaPills,
        raw: item
      };
    });
    var versionRows = (currentTab === 'demand' ? versionRecords || [] : (versionRecords || []).filter(function (version) {
      return !currentListName || version.system === currentListName;
    })).map(function (version) {
      var fields = version.fields || {};
      return {
        id: "version-".concat(version.id || version.version_no || fields.version_no),
        type: 'version',
        title: version.version_no || fields.version_no || '未命名版本',
        subtitle: version.system || '未选择系统',
        description: cleanDemandListDescription(version.iteration_content || fields.iteration_content || '暂无版本迭代内容'),
        party: version.people || fields.related || fields.business_side || '未关联',
        special: '',
        date: version.updated_at || version.created_at || fields.planned_launch_time || '-',
        createdDate: version.created_at || version.updated_at || fields.planned_launch_time || '-',
        statusRaw: version.status || fields.status || '规划中',
        status: version.status || fields.status || '规划中',
        demandType: '版本',
        version: version.version_no || fields.version_no || '',
        system: normalizeDemandCategory(version.system),
        progress: version.status || fields.status || '规划中',
        metaPills: [{ label: '系统', value: version.system }, { label: '上线时间', value: fields.actual_launch_time || fields.planned_launch_time }].filter(function (row) { return row.value; }),
        raw: version
      };
    });
    var adminTypeOptions = isMeetingCollabList ? ['\u4F1A\u8BAE\u6C9F\u901A'] : isWenyuanList ? ['\u65E5\u5E38\u4E8B\u52A1', '\u968F\u624B\u6742\u8BB0', '\u4E13\u9879'] : isAdminList ? ['\u65E5\u5E38\u4E8B\u52A1', '\u4F1A\u8BAE\u6C9F\u901A', '\u968F\u624B\u6742\u8BB0', '\u4E13\u9879'] : [];
    var demandVersionOptions = Array.from(new Set([].concat(_toConsumableArray(specialShells.flatMap(function (row) {
      return row.childVersions || [];
    })), _toConsumableArray(affairRows.map(function (row) {
      return row.version;
    })), _toConsumableArray(versionRows.map(function (row) {
      return row.version;
    }))).filter(Boolean)));
    var demandProgressOptions = DEMAND_STATUS_OPTIONS;
    var demandSystemOptions = window.KorinSystems ? window.KorinSystems.getSystemIds() : DEMAND_CATEGORIES;
    var selectedStatus = currentSortOption.status;
    var demandTitleKeyword = !isAffairCatalogList ? String(demandThemeFilterQuery || '').trim().toLowerCase() : '';
    var catalogRowsBeforeFilter = currentTab === 'demand' && demandOverviewMode === 'versions' ? versionRows : [].concat(_toConsumableArray(currentTab === 'demand' && demandOverviewMode !== 'all' ? [] : specialShells), _toConsumableArray(affairRows.filter(function (row) {
      if (currentTab !== 'demand') return true;
      var overviewStatus = getDemandOverviewStatus(row.raw);
      if (demandOverviewMode === 'unhandled') return overviewStatus === 'unhandled';
      if (demandOverviewMode === 'doing') return overviewStatus === 'doing';
      if (demandOverviewMode === 'completed') return ['done', 'canceled'].includes(overviewStatus);
      return true;
    })));
    var allRows = catalogRowsBeforeFilter.filter(function (row) {
      var _row$childStatuses, _row$childVersions, _row$childProgresses;
      var specialMatched = isAffairCatalogList ? selectedAdminSpecials.length === 0 || (row.type === 'special' ? selectedAdminSpecials.includes(row.title) : selectedAdminSpecials.includes(row.special)) : true;
      var typeMatched = !isAffairCatalogList || selectedAdminTypes.length === 0 || selectedAdminTypes.some(function (type) {
        if (type === '\u4E13\u9879') return row.type === 'special';
        return row.adminType === type;
      });
      var partyMatched = selectedAdminParties.length === 0 || selectedAdminParties.some(function (party) {
        return (row.party || '').includes(party);
      });
      var statusMatched = !selectedStatus || (row.type === 'special' ? (_row$childStatuses = row.childStatuses) === null || _row$childStatuses === void 0 ? void 0 : _row$childStatuses.includes(selectedStatus) : row.statusRaw === selectedStatus);
      var versionMatched = isAffairCatalogList || selectedDemandVersions.length === 0 || (row.type === 'special' ? (_row$childVersions = row.childVersions) === null || _row$childVersions === void 0 ? void 0 : _row$childVersions.some(function (version) {
        return selectedDemandVersions.includes(version);
      }) : selectedDemandVersions.includes(row.version));
      var progressMatched = isAffairCatalogList || selectedDemandProgresses.length === 0 || (row.type === 'special' ? (_row$childProgresses = row.childProgresses) === null || _row$childProgresses === void 0 ? void 0 : _row$childProgresses.some(function (progress) {
        return selectedDemandProgresses.includes(progress);
      }) : selectedDemandProgresses.includes(row.progress));
      var systemMatched = isAffairCatalogList || selectedDemandSystems.length === 0 || (row.type === 'special' ? (row.childSystems || []).some(function (system) { return selectedDemandSystems.includes(system); }) : selectedDemandSystems.includes(row.system));
      var demandTitleMatched = isAffairCatalogList || !demandTitleKeyword || String(row.title || '').toLowerCase().indexOf(demandTitleKeyword) >= 0 || charToPinyinInitials(row.title || '').toLowerCase().indexOf(demandTitleKeyword) >= 0;
      return specialMatched && typeMatched && partyMatched && statusMatched && versionMatched && progressMatched && systemMatched && demandTitleMatched;
    }).sort(function (a, b) {
      if (adminSortMode === 'updatedAsc') return new Date(a.date) - new Date(b.date);
      if (adminSortMode === 'updatedDesc') return new Date(b.date) - new Date(a.date);
      return new Date(b.createdDate) - new Date(a.createdDate);
    });
    var catalogStatStyles = [{ card: 'border-[#D6E9FF] bg-[#F3F9FF]/80', value: 'text-[#0071E3]' }, { card: 'border-[#DED9FF] bg-[#F6F3FF]/80', value: 'text-[#5E5CE6]' }, { card: 'border-[#FFE4BF] bg-[#FFF8EF]/80', value: 'text-[#BF6A02]' }, { card: 'border-[#FFD8E8] bg-[#FFF5FA]/80', value: 'text-[#D92D72]' }];
    var catalogStats = isAffairCatalogList ? adminTypeOptions.map(function (type, idx) {
      var count = catalogRowsBeforeFilter.filter(function (row) {
        if (type === '\u4E13\u9879') return row.type === 'special';
        if (type === '\u4F1A\u8BAE\u6C9F\u901A') return isMeetingRecordType(row.adminType);
        return row.adminType === type;
      }).length;
      var style = catalogStatStyles[idx % catalogStatStyles.length];
      return { label: type, count: count, cardClass: style.card, valueClass: style.value };
    }) : [];
    var selectedCount = (isAffairCatalogList ? selectedAdminSpecials.length + selectedAdminTypes.length : demandTitleKeyword ? 1 : 0) + selectedAdminParties.length + (isAffairCatalogList ? 0 : selectedDemandSystems.length + selectedDemandVersions.length + selectedDemandProgresses.length);
    var filterGroups = isAffairCatalogList ? [{
      key: 'special',
      title: currentGroupName,
      options: adminSpecialNames,
      selected: selectedAdminSpecials,
      setSelected: setSelectedAdminSpecials
    }, {
      key: 'type',
      title: '\u7C7B\u578B',
      options: adminTypeOptions,
      selected: selectedAdminTypes,
      setSelected: setSelectedAdminTypes
    }, {
      key: 'party',
      title: '\u5173\u8054\u4EBA/\u7CFB\u7EDF',
      options: adminPartyNames,
      selected: selectedAdminParties,
      setSelected: setSelectedAdminParties
    }] : [{
      key: 'system',
      title: '\u7CFB\u7EDF/\u5E73\u53F0',
      options: demandSystemOptions,
      selected: selectedDemandSystems,
      setSelected: setSelectedDemandSystems
    }, {
      key: 'progress',
      title: '\u9700\u6C42\u8FDB\u5EA6',
      options: demandProgressOptions,
      selected: selectedDemandProgresses,
      setSelected: setSelectedDemandProgresses
    }, {
      key: 'version',
      title: '\u7248\u672C\u53F7',
      options: demandVersionOptions,
      selected: selectedDemandVersions,
      setSelected: setSelectedDemandVersions
    }, {
      key: 'party',
      title: '\u5BF9\u63A5\u4E1A\u52A1/\u8D1F\u8D23\u4EBA',
      options: adminPartyNames,
      selected: selectedAdminParties,
      setSelected: setSelectedAdminParties
    }, {
      key: 'special',
      title: '需求标题',
      options: adminSpecialNames,
      selected: demandThemeFilterQuery.trim() ? [demandThemeFilterQuery.trim()] : [],
      setSelected: setDemandThemeFilterQuery
    }];
    var FILTER_OPTION_STEP = 10;
    var getFilterOptionList = function getFilterOptionList(group) {
      if (!group) return [];
      if (group.key !== 'special' || isAffairCatalogList) return group.options || [];
      var keyword = String(demandThemeFilterQuery || '').trim().toLowerCase();
      if (!keyword) return group.options || [];
      return (group.options || []).filter(function (option) {
        return String(option || '').toLowerCase().indexOf(keyword) >= 0;
      });
    };
    var getVisibleFilterOptions = function getVisibleFilterOptions(group) {
      var options = getFilterOptionList(group);
      var limit = filterVisibleCounts && filterVisibleCounts[group && group.key] || FILTER_OPTION_STEP;
      return options.slice(0, limit);
    };
    var hasMoreFilterOptions = function hasMoreFilterOptions(group) {
      return getFilterOptionList(group).length > getVisibleFilterOptions(group).length;
    };
    var loadMoreFilterOptions = function loadMoreFilterOptions(group) {
      if (!group) return;
      setFilterVisibleCounts(function (prev) {
        var current = prev && prev[group.key] || FILTER_OPTION_STEP;
        return _objectSpread(_objectSpread({}, prev || {}), {}, _defineProperty({}, group.key, current + FILTER_OPTION_STEP));
      });
    };
    var clearAllFilters = function clearAllFilters() {
      setSelectedAdminSpecials([]);
      setSelectedAdminParties([]);
      setSelectedAdminTypes([]);
      setSelectedDemandVersions([]);
      setSelectedDemandProgresses([]);
      setSelectedDemandSystems([]);
      setDemandThemeFilterQuery('');
      setDemandFilterRows([{ id: 'demand-filter-1', key: 'system' }]);
      setExpandedAdminFilter(null);
    };
    var demandAppliedFilters = [].concat(_toConsumableArray(demandThemeFilterQuery.trim() ? [{ type: 'title', value: demandThemeFilterQuery.trim() }] : []), _toConsumableArray(selectedDemandSystems.map(function (value) { return { type: 'system', value: value }; })), _toConsumableArray(selectedDemandVersions.map(function (value) { return { type: 'version', value: value }; })), _toConsumableArray(selectedDemandProgresses.map(function (value) { return { type: 'progress', value: value }; })), _toConsumableArray(selectedAdminParties.map(function (value) { return { type: 'party', value: value }; })));
    var removeDemandAppliedFilter = function removeDemandAppliedFilter(filter) {
      if (!filter) return;
      if (filter.type === 'title') return setDemandThemeFilterQuery('');
      if (filter.type === 'system') return setSelectedDemandSystems(function (prev) { return prev.filter(function (value) { return value !== filter.value; }); });
      if (filter.type === 'version') return setSelectedDemandVersions(function (prev) { return prev.filter(function (value) { return value !== filter.value; }); });
      if (filter.type === 'progress') return setSelectedDemandProgresses(function (prev) { return prev.filter(function (value) { return value !== filter.value; }); });
      return setSelectedAdminParties(function (prev) { return prev.filter(function (value) { return value !== filter.value; }); });
    };
    var renderDemandAppliedFilterChips = function renderDemandAppliedFilterChips() {
      return /*#__PURE__*/React.createElement("div", { className: "ml-1 flex min-w-0 flex-wrap items-center gap-2" }, demandAppliedFilters.map(function (filter) {
        return /*#__PURE__*/React.createElement("button", { key: "".concat(filter.type, "-").concat(filter.value), type: "button", onClick: function onClick() { return removeDemandAppliedFilter(filter); }, className: "inline-flex h-8 max-w-[220px] items-center gap-2 rounded-full border border-[#D2D2D7] bg-[#F7F7F9] px-3 text-[12px] text-[#3F3F44] hover:border-[#A8A8AD] hover:bg-white" }, /*#__PURE__*/React.createElement("span", { className: "truncate" }, filter.value), /*#__PURE__*/React.createElement("span", { className: "inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-[#8E8E93] text-[10px] leading-none text-white" }, "\xD7"));
      }));
    };
    var renderDemandFilterGroup = function renderDemandFilterGroup(group) {
      if (!group) return null;
      if (group.key === 'special') {
        return /*#__PURE__*/React.createElement("div", {
          key: group.key,
          className: "space-y-2"
        }, /*#__PURE__*/React.createElement("div", {
          className: "text-[12px] font-semibold text-[#6E6E73]"
        }, "需求标题"), /*#__PURE__*/React.createElement("input", {
          value: demandThemeFilterQuery,
          onChange: function onChange(e) { return setDemandThemeFilterQuery(e.target.value); },
          placeholder: "输入需求标题关键词",
          className: "h-10 w-full rounded-xl border border-[#D2D2D7] bg-white px-3 text-[13px] text-[#1D1D1F] outline-none transition-colors placeholder:text-[#C7C7CC] focus:border-[#FF9F0A] focus:shadow-[0_0_0_3px_rgba(255,159,10,0.14)]"
        }));
      }
      var visibleOptions = getVisibleFilterOptions(group);
      return /*#__PURE__*/React.createElement("div", {
        key: group.key,
        className: "space-y-2"
      }, /*#__PURE__*/React.createElement("div", {
        className: "flex items-center justify-between"
      }, /*#__PURE__*/React.createElement("div", {
        className: "text-[12px] font-semibold text-[#6E6E73]"
      }, group.title), group.selected.length > 0 && /*#__PURE__*/React.createElement("button", {
        type: "button",
        onClick: function onClick() { return group.setSelected([]); },
        className: "text-[11px] text-[#86868B] hover:text-[#D70015]"
      }, "清空")), /*#__PURE__*/React.createElement("div", {
        className: "flex max-h-[96px] flex-wrap gap-2 overflow-y-auto pr-1"
      }, visibleOptions.length > 0 ? visibleOptions.map(function (option) {
        var active = group.selected.includes(option);
        return /*#__PURE__*/React.createElement("button", {
          key: option,
          type: "button",
          onClick: function onClick() { return toggleSelectedValue(option, group.selected, group.setSelected); },
          className: "rounded-full border px-3 py-1 text-[12px] transition-colors " + (active ? "border-[#FF9F0A] bg-[#FFF4E5] text-[#B25A00]" : "border-[#D2D2D7] bg-white text-[#515154] hover:border-[#8E8E93]")
        }, option);
      }) : /*#__PURE__*/React.createElement("div", {
        className: "rounded-xl bg-[#F5F5F7]/70 px-3 py-2 text-[12px] text-[#86868B]"
      }, "暂无可选项")), hasMoreFilterOptions(group) && /*#__PURE__*/React.createElement("button", {
        type: "button",
        onClick: function onClick(e) { e.stopPropagation(); loadMoreFilterOptions(group); },
        className: "text-[12px] text-[#0066CC] hover:underline"
      }, "更多"));
    };
    var demandFilterRowsForRender = demandFilterRows && demandFilterRows.length ? demandFilterRows : [{ id: 'demand-filter-1', key: 'system' }];
    var getDemandFilterGroupByKey = function getDemandFilterGroupByKey(key) {
      return filterGroups.find(function (group) { return group.key === key; }) || filterGroups[0];
    };
    var clearDemandFilterByKey = function clearDemandFilterByKey(key) {
      var group = getDemandFilterGroupByKey(key);
      if (!group) return;
      if (group.key === 'special') return setDemandThemeFilterQuery('');
      group.setSelected([]);
    };
    var getDemandFilterRowValue = function getDemandFilterRowValue(row) {
      var group = getDemandFilterGroupByKey(row && row.key);
      if (!group) return '';
      if (group.key === 'special') return demandThemeFilterQuery;
      return group.selected && group.selected[0] || '';
    };
    var setDemandFilterRowValue = function setDemandFilterRowValue(row, value) {
      var group = getDemandFilterGroupByKey(row && row.key);
      if (!group) return;
      if (group.key === 'special') return setDemandThemeFilterQuery(value);
      group.setSelected(value ? [value] : []);
    };
    var changeDemandFilterRowKey = function changeDemandFilterRowKey(rowId, nextKey) {
      setDemandFilterRows(function (prev) {
        return (prev && prev.length ? prev : demandFilterRowsForRender).map(function (row) {
          if (row.id !== rowId) return row;
          if (row.key !== nextKey) clearDemandFilterByKey(row.key);
          return _objectSpread(_objectSpread({}, row), {}, { key: nextKey });
        });
      });
      setExpandedAdminFilter(nextKey);
    };
    var addDemandFilterRow = function addDemandFilterRow() {
      var usedKeys = demandFilterRowsForRender.map(function (row) { return row.key; });
      var nextGroup = filterGroups.find(function (group) { return usedKeys.indexOf(group.key) < 0; }) || filterGroups[0];
      setDemandFilterRows(function (prev) {
        return [].concat(_toConsumableArray(prev && prev.length ? prev : demandFilterRowsForRender), [{ id: 'demand-filter-' + Date.now(), key: nextGroup.key }]);
      });
    };
    var removeDemandFilterRow = function removeDemandFilterRow(targetRow) {
      if (!targetRow) return;
      clearDemandFilterByKey(targetRow.key);
      setDemandFilterRows(function (prev) {
        var rows = (prev && prev.length ? prev : demandFilterRowsForRender).filter(function (row) { return row.id !== targetRow.id; });
        return rows.length ? rows : [{ id: 'demand-filter-1', key: 'system' }];
      });
    };
    var getDemandPlanDate = function getDemandPlanDate(item) {
      var fields = item && item.demand_fields || {};
      var raw = fields.expected_launch_date || fields.planned_launch_time || fields.actual_launch_time || fields.review_time || item && item.updated_at || '';
      var matched = String(raw || '').match(/\d{4}-\d{2}-\d{2}/);
      return matched ? matched[0] : '';
    };
    var formatPlanMonthTitle = function formatPlanMonthTitle(key) {
      if (key === '__pending__') return '未维护计划时间';
      var parts = String(key || '').split('-');
      return parts.length >= 2 ? ''.concat(parts[0], '年', Number(parts[1]), '月') : key;
    };
    var formatPlanQuarterTitle = function formatPlanQuarterTitle(year, quarter) {
      return ''.concat(year, '年第', quarter, '季度');
    };
    var renderMiniDemandLine = function renderMiniDemandLine(item) {
      var fields = item && item.demand_fields || {};
      return /*#__PURE__*/React.createElement('button', {
        key: item.id,
        type: 'button',
        onClick: function onClick() { return setActiveItemPage(item); },
        className: 'group flex w-full items-center gap-4 rounded-2xl border border-[#E8E8ED] bg-white px-4 py-3 text-left transition-all hover:border-[#1D1D1F] hover:bg-[#F5F5F7]/45 active:scale-[0.995]'
      }, /*#__PURE__*/React.createElement('div', { className: 'min-w-0 flex-1' }, /*#__PURE__*/React.createElement('div', { className: 'truncate text-[15px] font-semibold text-[#1D1D1F] group-hover:text-[#0066CC]' }, item.title || '未命名需求'), /*#__PURE__*/React.createElement('div', { className: 'mt-1 flex flex-wrap gap-1.5 text-[11px]' }, /*#__PURE__*/React.createElement('span', { className: 'rounded-full border border-[#E8E8ED] bg-[#F5F5F7] px-2 py-0.5 text-[#515154]' }, fields.record_type || fields.demand_type || '需求'), /*#__PURE__*/React.createElement('span', { className: 'rounded-full border border-[#E8E8ED] bg-[#F5F5F7] px-2 py-0.5 text-[#515154]' }, normalizeDemandCategory(item.tags) || '未标系统'), fields.business_side && /*#__PURE__*/React.createElement('span', { className: 'rounded-full border border-[#E8E8ED] bg-[#F5F5F7] px-2 py-0.5 text-[#515154]' }, fields.business_side))), /*#__PURE__*/React.createElement('span', { className: 'shrink-0 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ' + getDemandListStatusPillClass(item.status || fields.status) }, getDemandProgress(item.status || fields.status)));
    };
    var renderDemandPlanView = function renderDemandPlanView() {
      var planItems = (items || []).filter(function (item) { return item && item.tags === '__demandPlan'; });
      var demandRows = demandIterationItems || [];
      var today = new Date().toISOString().split('T')[0];
      var now = new Date();
      var currentYear = now.getFullYear();
      var currentMonth = demandPlanMonth || ''.concat(currentYear, '-').concat(String(now.getMonth() + 1).padStart(2, '0'));
      var currentQuarter = Math.floor(now.getMonth() / 3) + 1;
      var getPlanDate = function getPlanDate(plan) {
        var fields = plan && plan.plan_fields || {};
        var raw = fields.target_date || fields.finish_date || plan && plan.updated_at || '';
        var matched = String(raw || '').match(/\d{4}-\d{2}-\d{2}/);
        return matched ? matched[0] : '';
      };
      var getLinkedDemands = function getLinkedDemands(plan) {
        var ids = plan && plan.plan_fields && Array.isArray(plan.plan_fields.linked_demand_ids) ? plan.plan_fields.linked_demand_ids : [];
        return ids.map(function (id) { return demandRows.find(function (demand) { return demand && demand.id === id; }); }).filter(Boolean);
      };
      var isPlanDone = function isPlanDone(plan) {
        if (!plan) return false;
        if (['\u5904\u7406\u5B8C\u6BD5', '\u5DF2\u5B8C\u6210', '\u5DF2\u4E0A\u7EBF'].includes(plan.status)) return true;
        var linked = getLinkedDemands(plan);
        return linked.length > 0 && linked.every(function (demand) { return getDemandOverviewStatus(demand) === 'done'; });
      };
      var openPlanItemModal = function openPlanItemModal() {
        var parts = String(currentMonth || '').split('-');
        setDemandPlanDraft({
          year: parts[0] || String(currentYear),
          month: parts[1] || String(now.getMonth() + 1).padStart(2, '0'),
          title: '',
          priority: 'P1',
          party: '',
          notes: ''
        });
      };
      var updatePlanDraft = function updatePlanDraft(key, value) {
        setDemandPlanDraft(function (prev) { return _objectSpread(_objectSpread({}, prev || {}), {}, _defineProperty({}, key, value)); });
      };
      var savePlanDraft = function savePlanDraft() {
        var draft = demandPlanDraft || {};
        var title = String(draft.title || '').trim();
        if (!title) { window.alert('Please enter a title first.'); return; }
        var year = draft.year || String(currentYear);
        var month = String(draft.month || '01').padStart(2, '0');
        var targetDate = ''.concat(year, '-').concat(month, '-01');
        var desc = String(draft.notes || '').trim();
        var newPlan = {
          id: 'plan-' + Date.now(),
          title: title,
          tags: '__demandPlan',
          special_type: '\u8BA1\u5212\u4E8B\u9879',
          status: '\u5904\u7406\u4E2D',
          associated_party: draft.party || '',
          current_log: desc,
          updated_at: today,
          created_at: today,
          logs: [{ log: desc || '\u521B\u5EFA\u8BA1\u5212\u4E8B\u9879', date: today, attachments: [] }],
          plan_fields: { target_date: targetDate, year: year, month: month, priority: draft.priority || 'P1', party: draft.party || '', linked_demand_ids: [], notes: desc }
        };
        setItems(function (prev) { return [newPlan].concat(_toConsumableArray(prev || [])); });
        setDemandPlanMonth(''.concat(year, '-').concat(month));
        setDemandPlanDraft(null);
      };
      var renderPlanDraftModal = function renderPlanDraftModal() {
        if (!demandPlanDraft) return null;
        var yearOptions = [currentYear - 1, currentYear, currentYear + 1, currentYear + 2];
        var monthOptions = Array.from({ length: 12 }, function (_, idx) { return String(idx + 1).padStart(2, '0'); });
        return /*#__PURE__*/React.createElement('div', {
          className: 'fixed inset-0 z-50 flex items-center justify-center bg-black/20 px-4 animate-fadeIn',
          onClick: function onClick() { return setDemandPlanDraft(null); }
        }, /*#__PURE__*/React.createElement('div', {
          className: 'w-full max-w-[560px] rounded-[24px] border border-[#E8E8ED] bg-white p-6 shadow-[0_28px_80px_rgba(0,0,0,0.18)]',
          onClick: function onClick(e) { return e.stopPropagation(); }
        }, /*#__PURE__*/React.createElement('div', { className: 'mb-5 flex items-center justify-between' }, /*#__PURE__*/React.createElement('div', null, /*#__PURE__*/React.createElement('h2', { className: 'text-[22px] font-semibold tracking-[-0.03em] text-[#1D1D1F]' }, '\u65B0\u589E\u8BA1\u5212\u4E8B\u9879'), /*#__PURE__*/React.createElement('p', { className: 'mt-1 text-[13px] text-[#86868B]' }, '\u7528\u4E8E\u7EF4\u62A4\u6708\u5EA6 / \u5B63\u5EA6 / \u5E74\u5EA6\u5F85\u529E\u548C\u89C4\u5212')), /*#__PURE__*/React.createElement('button', { type: 'button', onClick: function onClick() { return setDemandPlanDraft(null); }, className: 'inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#F5F5F7] text-[#86868B] hover:text-[#1D1D1F]' }, '\u00D7')), /*#__PURE__*/React.createElement('div', { className: 'grid grid-cols-2 gap-3' }, /*#__PURE__*/React.createElement('label', { className: 'text-[12px] font-medium text-[#6E6E73]' }, '\u5E74\u4EFD', /*#__PURE__*/React.createElement('select', { value: demandPlanDraft.year || String(currentYear), onChange: function onChange(e) { return updatePlanDraft('year', e.target.value); }, className: 'mt-1 h-10 w-full rounded-xl border border-[#D2D2D7] bg-white px-3 text-[13px] text-[#1D1D1F] outline-none focus:border-[#FF9F0A]' }, yearOptions.map(function (year) { return /*#__PURE__*/React.createElement('option', { key: year, value: String(year) }, year, '\u5E74'); }))), /*#__PURE__*/React.createElement('label', { className: 'text-[12px] font-medium text-[#6E6E73]' }, '\u6708\u4EFD', /*#__PURE__*/React.createElement('select', { value: demandPlanDraft.month || '01', onChange: function onChange(e) { return updatePlanDraft('month', e.target.value); }, className: 'mt-1 h-10 w-full rounded-xl border border-[#D2D2D7] bg-white px-3 text-[13px] text-[#1D1D1F] outline-none focus:border-[#FF9F0A]' }, monthOptions.map(function (month) { return /*#__PURE__*/React.createElement('option', { key: month, value: month }, Number(month), '\u6708'); })))), /*#__PURE__*/React.createElement('label', { className: 'mt-4 block text-[12px] font-medium text-[#6E6E73]' }, '\u4E8B\u9879\u540D\u79F0', /*#__PURE__*/React.createElement('input', { autoFocus: true, value: demandPlanDraft.title || '', onChange: function onChange(e) { return updatePlanDraft('title', e.target.value); }, placeholder: '\u4F8B\u5982\uFF1A\u5B8C\u6210\u53F0\u6E7E\u8FD0\u8425\u5546\u5B9E\u540D\u8BA4\u8BC1\u4E8B\u9879', className: 'mt-1 h-11 w-full rounded-xl border border-[#D2D2D7] bg-white px-3 text-[14px] text-[#1D1D1F] outline-none focus:border-[#FF9F0A]' })), /*#__PURE__*/React.createElement('div', { className: 'mt-4 grid grid-cols-2 gap-3' }, /*#__PURE__*/React.createElement('label', { className: 'text-[12px] font-medium text-[#6E6E73]' }, '\u4F18\u5148\u7EA7', /*#__PURE__*/React.createElement('select', { value: demandPlanDraft.priority || 'P1', onChange: function onChange(e) { return updatePlanDraft('priority', e.target.value); }, className: 'mt-1 h-10 w-full rounded-xl border border-[#D2D2D7] bg-white px-3 text-[13px] text-[#1D1D1F] outline-none focus:border-[#FF9F0A]' }, ['P0', 'P1', 'P2', 'P3'].map(function (value) { return /*#__PURE__*/React.createElement('option', { key: value, value: value }, value); }))), /*#__PURE__*/React.createElement('label', { className: 'text-[12px] font-medium text-[#6E6E73]' }, '\u76F8\u5173\u65B9', /*#__PURE__*/React.createElement('input', { value: demandPlanDraft.party || '', onChange: function onChange(e) { return updatePlanDraft('party', e.target.value); }, placeholder: '\u4F8B\u5982\uFF1A\u5929\u773C / \u81EA\u8425 / \u674E\u67D0', className: 'mt-1 h-10 w-full rounded-xl border border-[#D2D2D7] bg-white px-3 text-[13px] text-[#1D1D1F] outline-none focus:border-[#FF9F0A]' }))), /*#__PURE__*/React.createElement('label', { className: 'mt-4 block text-[12px] font-medium text-[#6E6E73]' }, '\u8BA1\u5212\u8BF4\u660E', /*#__PURE__*/React.createElement('textarea', { value: demandPlanDraft.notes || '', onChange: function onChange(e) { return updatePlanDraft('notes', e.target.value); }, rows: 3, placeholder: '\u53EF\u5148\u5199\u60F3\u6CD5\u6216\u76EE\u6807\uFF0C\u540E\u7EED\u518D\u8FFD\u52A0\u5185\u5BB9', className: 'mt-1 w-full resize-none rounded-xl border border-[#D2D2D7] bg-white px-3 py-2 text-[13px] text-[#1D1D1F] outline-none focus:border-[#FF9F0A]' })), /*#__PURE__*/React.createElement('div', { className: 'mt-6 flex items-center justify-end gap-2' }, /*#__PURE__*/React.createElement('button', { type: 'button', onClick: function onClick() { return setDemandPlanDraft(null); }, className: 'rounded-full border border-[#D2D2D7] bg-white px-5 py-2 text-[13px] text-[#515154] hover:bg-[#F5F5F7]' }, '\u53D6\u6D88'), /*#__PURE__*/React.createElement('button', { type: 'button', onClick: savePlanDraft, className: 'rounded-full bg-[#FF9F0A] px-5 py-2 text-[13px] font-semibold text-white hover:bg-[#F28C00]' }, '\u786E\u8BA4\u65B0\u589E'))));
      };
      var appendPlanLog = function appendPlanLog(plan) {
        var content = window.prompt('\u8FFD\u52A0\u8BA1\u5212\u8FDB\u5C55 / \u60F3\u6CD5', '');
        if (!content || !content.trim()) return;
        setItems(function (prev) {
          return (prev || []).map(function (item) {
            if (item.id !== plan.id) return item;
            var nextLogs = [{ log: content.trim(), date: today, attachments: [] }].concat(_toConsumableArray(Array.isArray(item.logs) ? item.logs : []));
            return _objectSpread(_objectSpread({}, item), {}, { current_log: content.trim(), updated_at: today, logs: nextLogs });
          });
        });
      };
      var togglePlanDone = function togglePlanDone(plan) {
        setItems(function (prev) {
          return (prev || []).map(function (item) {
            if (item.id !== plan.id) return item;
            var done = isPlanDone(item);
            return _objectSpread(_objectSpread({}, item), {}, { status: done ? '\u5904\u7406\u4E2D' : '\u5904\u7406\u5B8C\u6BD5', updated_at: today });
          });
        });
      };
      var linkDemandToPlan = function linkDemandToPlan(plan) {
        var keyword = window.prompt('\u8F93\u5165\u9700\u6C42\u6807\u9898\u5173\u952E\u8BCD\uFF0C\u9009\u62E9\u5339\u914D\u5230\u7684\u7B2C\u4E00\u4E2A\u9700\u6C42\u8FDB\u884C\u5173\u8054', '');
        if (!keyword || !keyword.trim()) return;
        var key = keyword.trim().toLowerCase();
        var existedIds = plan && plan.plan_fields && Array.isArray(plan.plan_fields.linked_demand_ids) ? plan.plan_fields.linked_demand_ids : [];
        var matched = demandRows.find(function (demand) {
          if (!demand || existedIds.includes(demand.id)) return false;
          return String(demand.title || '').toLowerCase().indexOf(key) >= 0 || charToPinyinInitials(demand.title || '').toLowerCase().indexOf(key) >= 0;
        });
        if (!matched) { window.alert('No matching spec found to link.'); return; }
        setItems(function (prev) {
          return (prev || []).map(function (item) {
            if (item.id !== plan.id) return item;
            var fields = item.plan_fields || {};
            var ids = Array.isArray(fields.linked_demand_ids) ? fields.linked_demand_ids : [];
            return _objectSpread(_objectSpread({}, item), {}, { updated_at: today, plan_fields: _objectSpread(_objectSpread({}, fields), {}, { linked_demand_ids: ids.concat([matched.id]) }) });
          });
        });
      };
      var renderPlanStat = function renderPlanStat(title, rows) {
        var done = rows.filter(isPlanDone).length;
        return /*#__PURE__*/React.createElement('div', { key: title, className: 'rounded-[22px] border border-[#E8E8ED] bg-white p-5 shadow-[0_12px_34px_rgba(0,0,0,0.025)]' }, /*#__PURE__*/React.createElement('div', { className: 'text-[13px] text-[#86868B]' }, title), /*#__PURE__*/React.createElement('div', { className: 'mt-3 text-[30px] font-semibold tracking-[-0.04em] text-[#1D1D1F]' }, done, '/', rows.length), /*#__PURE__*/React.createElement('div', { className: 'mt-1 text-[12px] text-[#86868B]' }, '\u5DF2\u5B8C\u6210 / \u8BA1\u5212\u603B\u6570'));
      };
      var monthPlans = planItems.filter(function (plan) { return getPlanDate(plan).slice(0, 7) === currentMonth; });
      var shiftPlanMonth = function shiftPlanMonth(offset) {
        var parts = String(currentMonth || '').split('-');
        var d = new Date(Number(parts[0]) || currentYear, (Number(parts[1]) || now.getMonth() + 1) - 1 + offset, 1);
        setDemandPlanMonth(''.concat(d.getFullYear(), '-').concat(String(d.getMonth() + 1).padStart(2, '0')));
      };
      var quarterPlans = planItems.filter(function (plan) { var date = getPlanDate(plan); if (!date) return false; var d = new Date(date); return d.getFullYear() === currentYear && Math.floor(d.getMonth() / 3) + 1 === currentQuarter; });
      var yearPlans = planItems.filter(function (plan) { return getPlanDate(plan).slice(0, 4) === String(currentYear); });
      var groups = [];
      planItems.slice().sort(function (a, b) { return new Date(getPlanDate(a) || '9999-12-31') - new Date(getPlanDate(b) || '9999-12-31'); }).forEach(function (plan) {
        var date = getPlanDate(plan);
        var key = date ? date.slice(0, 7) : '__pending__';
        var group = groups.find(function (row) { return row.key === key; });
        if (!group) { group = { key: key, items: [] }; groups.push(group); }
        group.items.push(plan);
      });
      var renderPlanItem = function renderPlanItem(plan) {
        var linked = getLinkedDemands(plan);
        var done = isPlanDone(plan);
        return /*#__PURE__*/React.createElement('div', { key: plan.id, className: 'rounded-2xl border border-[#E8E8ED] bg-white px-5 py-4 shadow-[0_8px_24px_rgba(0,0,0,0.02)]' }, /*#__PURE__*/React.createElement('div', { className: 'flex items-start justify-between gap-4' }, /*#__PURE__*/React.createElement('div', { className: 'min-w-0' }, /*#__PURE__*/React.createElement('div', { className: 'flex items-center gap-2' }, /*#__PURE__*/React.createElement('h3', { className: 'truncate text-[17px] font-semibold tracking-[-0.02em] text-[#1D1D1F]' }, plan.title || '\u672A\u547D\u540D\u8BA1\u5212\u4E8B\u9879'), /*#__PURE__*/React.createElement('span', { className: 'shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-medium ' + (done ? 'border-[#C9EFD2] bg-[#F0FFF4] text-[#248A3D]' : 'border-[#FFE3B5] bg-[#FFF7EC] text-[#B26A00]') }, done ? '\u5DF2\u5B8C\u6210' : '\u63A8\u8FDB\u4E2D')), /*#__PURE__*/React.createElement('p', { className: 'mt-1 line-clamp-2 text-[13px] leading-relaxed text-[#6E6E73]' }, plan.current_log || '\u6682\u65E0\u8BA1\u5212\u8BF4\u660E')), /*#__PURE__*/React.createElement('div', { className: 'flex shrink-0 items-center gap-2' }, /*#__PURE__*/React.createElement('button', { type: 'button', onClick: function onClick() { return linkDemandToPlan(plan); }, className: 'rounded-full border border-[#D2D2D7] px-3 py-1.5 text-[12px] text-[#515154] hover:border-[#1D1D1F]' }, '\u5173\u8054\u9700\u6C42'), /*#__PURE__*/React.createElement('button', { type: 'button', onClick: function onClick() { return appendPlanLog(plan); }, className: 'rounded-full border border-[#D2D2D7] px-3 py-1.5 text-[12px] text-[#515154] hover:border-[#1D1D1F]' }, '\u8FFD\u52A0\u5185\u5BB9'), /*#__PURE__*/React.createElement('button', { type: 'button', onClick: function onClick() { return togglePlanDone(plan); }, className: 'rounded-full border border-[#D2D2D7] px-3 py-1.5 text-[12px] text-[#515154] hover:border-[#1D1D1F]' }, done ? '\u7EE7\u7EED\u63A8\u8FDB' : '\u6807\u8BB0\u5B8C\u6210'))), linked.length > 0 && /*#__PURE__*/React.createElement('div', { className: 'mt-3 space-y-2 border-t border-[#F5F5F7] pt-3' }, linked.map(renderMiniDemandLine)));
      };
      return /*#__PURE__*/React.createElement('div', { className: 'mt-6 animate-fadeIn' }, /*#__PURE__*/React.createElement('div', { className: 'mb-5 flex items-center justify-between gap-4' }, /*#__PURE__*/React.createElement('p', { className: 'text-[13px] text-[#86868B]' }, '\u8FD9\u91CC\u5C55\u793A\u4F60\u624B\u52A8\u7EF4\u62A4\u7684\u6708\u5EA6 / \u5B63\u5EA6 / \u5E74\u5EA6\u8BA1\u5212\u4E8B\u9879\uFF0C\u53EF\u5173\u8054\u591A\u4E2A\u9700\u6C42\u3002'), /*#__PURE__*/React.createElement('div', { className: 'flex shrink-0 items-center gap-2' }, /*#__PURE__*/React.createElement('button', { type: 'button', onClick: function onClick() { return shiftPlanMonth(-1); }, className: 'inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#D2D2D7] text-[14px] text-[#515154] hover:border-[#1D1D1F]' }, '<'), /*#__PURE__*/React.createElement('button', { type: 'button', onClick: function onClick() { return shiftPlanMonth(1); }, className: 'inline-flex h-9 w-9 items-center justify-center rounded-full border border-[#D2D2D7] text-[14px] text-[#515154] hover:border-[#1D1D1F]' }, '>'), /*#__PURE__*/React.createElement('button', { type: 'button', onClick: openPlanItemModal, className: 'inline-flex h-9 items-center rounded-full border border-[#6E6E73] bg-transparent px-3 text-[13px] text-[#515154] hover:border-[#1D1D1F] hover:text-[#1D1D1F]' }, '+ \u65B0\u589E\u8BA1\u5212\u4E8B\u9879'))), /*#__PURE__*/React.createElement('div', { className: 'grid grid-cols-1 gap-4 md:grid-cols-3' }, renderPlanStat(formatPlanMonthTitle(currentMonth), monthPlans), renderPlanStat(formatPlanQuarterTitle(currentYear, currentQuarter), quarterPlans), renderPlanStat(String(currentYear) + '\u5E74\u5EA6', yearPlans)), /*#__PURE__*/React.createElement('div', { className: 'mt-8 space-y-8' }, groups.length > 0 ? groups.map(function (group) { return /*#__PURE__*/React.createElement('section', { key: group.key, className: 'rounded-[26px] border border-[#E8E8ED] bg-white p-5 shadow-[0_14px_42px_rgba(0,0,0,0.025)]' }, /*#__PURE__*/React.createElement('div', { className: 'mb-4 flex items-baseline justify-between gap-3' }, /*#__PURE__*/React.createElement('h2', { className: 'text-[22px] font-semibold tracking-[-0.03em] text-[#1D1D1F]' }, formatPlanMonthTitle(group.key)), /*#__PURE__*/React.createElement('span', { className: 'text-[13px] text-[#86868B]' }, group.items.length, ' \u9879')), /*#__PURE__*/React.createElement('div', { className: 'space-y-3' }, group.items.map(renderPlanItem))); }) : /*#__PURE__*/React.createElement('div', { className: 'rounded-[26px] border border-dashed border-[#D2D2D7] bg-white px-6 py-14 text-center text-[13px] text-[#86868B]' }, '\u6682\u65E0\u8BA1\u5212\u4E8B\u9879\uFF0C\u70B9\u51FB\u53F3\u4E0A\u89D2\u65B0\u589E\u4E00\u4E2A\u6708\u5EA6 / \u5B63\u5EA6 / \u5E74\u5EA6\u5F85\u529E\u3002')), renderPlanDraftModal());
    };
    var renderDemandAnnualPlanView = function renderDemandAnnualPlanView() { return null; };
    var renderDemandSummaryView = function renderDemandSummaryView() {
      var summarySystems = window.KorinSystems ? window.KorinSystems.getSystemIds() : DEMAND_CATEGORIES;
      var groups = summarySystems.map(function (system) {
        var rows = demandIterationItems.filter(function (item) { return normalizeDemandCategory(item.tags) === system; });
        var doneRows = rows.filter(function (item) { return getDemandOverviewStatus(item) === 'done'; });
        var canceled = rows.filter(function (item) { return getDemandOverviewStatus(item) === 'canceled'; }).length;
        var doing = rows.filter(function (item) { return getDemandOverviewStatus(item) === 'doing'; }).length;
        var unhandled = rows.filter(function (item) { return getDemandOverviewStatus(item) === 'unhandled'; }).length;
        return { system: system, rows: rows, doneRows: doneRows, done: doneRows.length, canceled: canceled, doing: doing, unhandled: unhandled };
      });
      var toggleSummarySystemExpanded = function toggleSummarySystemExpanded(system) {
        setDemandSummaryExpandedSystems(function (prev) {
          return _objectSpread(_objectSpread({}, prev || {}), {}, _defineProperty({}, system, !(prev && prev[system])));
        });
      };
      return /*#__PURE__*/React.createElement('div', { className: 'mt-6 grid grid-cols-1 gap-5 lg:grid-cols-3 animate-fadeIn' }, groups.map(function (group) {
        var expanded = !!(demandSummaryExpandedSystems && demandSummaryExpandedSystems[group.system]);
        var visibleDoneRows = expanded ? group.doneRows : group.doneRows.slice(0, 5);
        var hasMoreDoneRows = group.doneRows.length > 5;
        return /*#__PURE__*/React.createElement('section', { key: group.system, className: 'rounded-[26px] border border-[#E8E8ED] bg-white p-5 shadow-[0_14px_42px_rgba(0,0,0,0.025)]' }, /*#__PURE__*/React.createElement('h2', { className: 'text-[22px] font-semibold tracking-[-0.03em] text-[#1D1D1F]' }, group.system), /*#__PURE__*/React.createElement('div', { className: 'mt-4 grid grid-cols-2 gap-3' }, [{ label: '已上线', value: group.done, cls: 'text-[#248A3D]' }, { label: '进行中', value: group.doing, cls: 'text-[#0071E3]' }, { label: '未开始', value: group.unhandled, cls: 'text-[#B26A00]' }, { label: '已取消', value: group.canceled, cls: 'text-[#86868B]' }].map(function (row) { return /*#__PURE__*/React.createElement('div', { key: row.label, className: 'rounded-2xl bg-[#F5F5F7]/70 px-4 py-3' }, /*#__PURE__*/React.createElement('div', { className: 'text-[12px] text-[#86868B]' }, row.label), /*#__PURE__*/React.createElement('div', { className: 'mt-1 text-[26px] font-semibold ' + row.cls }, row.value)); })), /*#__PURE__*/React.createElement('div', { className: 'mt-5 space-y-2' }, visibleDoneRows.map(renderMiniDemandLine), group.doneRows.length === 0 && /*#__PURE__*/React.createElement('div', { className: 'rounded-2xl bg-[#F5F5F7]/60 p-4 text-[13px] text-[#86868B]' }, '暂无已上线需求'), hasMoreDoneRows && /*#__PURE__*/React.createElement('button', { type: 'button', onClick: function onClick() { return toggleSummarySystemExpanded(group.system); }, className: 'mt-2 w-full rounded-2xl border border-[#E8E8ED] bg-[#F5F5F7]/55 px-4 py-3 text-center text-[13px] font-medium text-[#515154] transition-colors hover:border-[#FF9F0A]/45 hover:bg-[#FFF7EC] hover:text-[#8A5A12]' }, expanded ? '收起' : '查看全部 ' + group.doneRows.length + ' 条已上线需求')));
      }));
    };
    var renderDemandPoolTable = function renderDemandPoolTable() {
      var tableRows = allRows.filter(function (row) { return row && row.type === 'item'; });
      var demandTablePageSize = 10;
      var demandTablePageCount = Math.max(1, Math.ceil(tableRows.length / demandTablePageSize));
      var safeDemandTablePage = Math.min(Math.max(Number(demandTablePage) || 1, 1), demandTablePageCount);
      var pagedDemandTableRows = tableRows.slice((safeDemandTablePage - 1) * demandTablePageSize, safeDemandTablePage * demandTablePageSize);
      var getDemandTableFields = function getDemandTableFields(row) {
        return row && row.raw && row.raw.demand_fields || {};
      };
      var getDemandTableDueDate = function getDemandTableDueDate(row) {
        var fields = getDemandTableFields(row);
        return fields.expected_launch_date || fields.planned_launch_time || fields.actual_launch_time || row && row.raw && row.raw.end_date || '-';
      };
      var getDemandTablePriority = function getDemandTablePriority(row) {
        var fields = getDemandTableFields(row);
        return String(fields.priority || '').split('/')[0].trim() || '-';
      };
      var getPriorityTableClass = function getPriorityTableClass(priority) {
        if (priority === 'P0') return 'text-[#D70015]';
        if (priority === 'P1') return 'text-[#E8751A]';
        if (priority === 'P2') return 'text-[#B26A00]';
        if (priority === 'P3') return 'text-[#86868B]';
        return 'text-[#A0A0A6]';
      };
      var getDemandTableAssignee = function getDemandTableAssignee(row) {
        var fields = getDemandTableFields(row);
        return fields.owner || fields.business_side || row.party || row.subtitle || '-';
      };
      var getDemandTableInitial = function getDemandTableInitial(value) {
        var text = String(value || '').trim();
        if (!text || text === '-') return '-';
        var parts = text.split(/[\s\-_/]+/).filter(Boolean);
        return String(parts[parts.length - 1] || text).slice(0, 1).toUpperCase();
      };
      var openDemandTableRow = function openDemandTableRow(row) {
        return row.type === 'special' ? setActiveSpecialPage(row.raw) : row.type === 'version' ? setActiveVersionPage(row.raw) : setActiveItemPage(row.raw);
      };
      var updateDemandTableField = function updateDemandTableField(itemId, field, value) {
        var today = new Date().toISOString().split('T')[0];
        var nextItems = (items || []).map(function (item) {
          if (!item || item.id !== itemId) return item;
          var nextDemandFields = _objectSpread({}, item.demand_fields || {});
          var nextItem = _objectSpread({}, item);
          if (field === 'date') nextDemandFields.expected_launch_date = value || '';
          if (field === 'priority') nextDemandFields.priority = value || '';
          if (field === 'status') {
            nextDemandFields.status = value || '规划中';
            nextItem.status = value || '规划中';
          }
          nextItem.demand_fields = nextDemandFields;
          nextItem.updated_at = today;
          return nextItem;
        });
        var updatedItem = nextItems.find(function (item) { return item && item.id === itemId; });
        setItems(nextItems);
        setActiveItemPage(function (prev) { return prev && prev.id === itemId ? updatedItem : prev; });
        saveAllImmediate(nextItems, adminSpecialShells, versionRecords);
        setDemandTableEditor(null);
      };
      var openDemandTableEditor = function openDemandTableEditor(e, row, field) {
        e.preventDefault();
        e.stopPropagation();
        var itemId = row && row.raw && row.raw.id;
        if (itemId === undefined || itemId === null) return;
        if (demandTableEditor && demandTableEditor.itemId === itemId && demandTableEditor.field === field) {
          setDemandTableEditor(null);
          return;
        }
        var rect = e.currentTarget.getBoundingClientRect();
        var popupWidth = field === 'date' ? 284 : field === 'status' ? 236 : 220;
        var popupHeight = field === 'date' ? 356 : field === 'status' ? 314 : 246;
        var left = Math.max(16, Math.min(rect.left, window.innerWidth - popupWidth - 16));
        var top = rect.bottom + 6;
        if (top + popupHeight > window.innerHeight - 16) top = Math.max(16, rect.top - popupHeight - 6);
        var rowFields = getDemandTableFields(row);
        var rowDate = rowFields.expected_launch_date || rowFields.planned_launch_time || rowFields.actual_launch_time || row && row.raw && row.raw.end_date || '';
        var calendarMonth = /^\d{4}-\d{2}/.test(String(rowDate)) ? String(rowDate).slice(0, 7) : new Date().toISOString().slice(0, 7);
        setDemandTableEditor({ itemId: itemId, field: field, left: left, top: top, width: popupWidth, month: calendarMonth });
      };
      var renderPriorityFlag = function renderPriorityFlag(priority, className) {
        return priority && priority !== '-' ? /*#__PURE__*/React.createElement('svg', { className: className || 'h-3.5 w-3.5', fill: 'currentColor', viewBox: '0 0 24 24' }, /*#__PURE__*/React.createElement('path', { d: 'M5 3.5a1 1 0 012 0v1h9.8c.82 0 1.28.94.78 1.58L15.2 9l2.38 2.92c.5.64.04 1.58-.78 1.58H7v7a1 1 0 11-2 0v-17z' })) : null;
      };
      var renderDemandTableEditor = function renderDemandTableEditor() {
        if (!demandTableEditor) return null;
        var item = (items || []).find(function (candidate) { return candidate && candidate.id === demandTableEditor.itemId; });
        if (!item) return null;
        var fields = item.demand_fields || {};
        var rowType = fields.record_type || fields.demand_type || '需求';
        var currentDate = fields.expected_launch_date || fields.planned_launch_time || fields.actual_launch_time || item.end_date || '';
        var currentPriority = String(fields.priority || '').split('/')[0].trim();
        var currentStatus = item.status || fields.status || '规划中';
        var priorityLabels = rowType === 'Bug' ? { P0: '阻断性', P1: '严重', P2: '一般', P3: '轻微' } : { P0: '非常重要', P1: '重要', P2: '一般', P3: '低' };
        var popupContent = null;
        if (demandTableEditor.field === 'date') {
          var calendarMonthText = demandTableEditor.month || new Date().toISOString().slice(0, 7);
          var calendarMonthDate = new Date(calendarMonthText + '-01T00:00:00');
          if (isNaN(calendarMonthDate.getTime())) calendarMonthDate = new Date(new Date().toISOString().slice(0, 7) + '-01T00:00:00');
          var calendarYear = calendarMonthDate.getFullYear();
          var calendarMonthIndex = calendarMonthDate.getMonth();
          var calendarStart = new Date(calendarYear, calendarMonthIndex, 1 - calendarMonthDate.getDay());
          var calendarToday = new Date().toISOString().split('T')[0];
          var calendarSelected = currentDate ? String(currentDate).slice(0, 10) : '';
          var formatCalendarDate = function formatCalendarDate(date) {
            return date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0') + '-' + String(date.getDate()).padStart(2, '0');
          };
          var shiftCalendarMonth = function shiftCalendarMonth(offset) {
            var nextDate = new Date(calendarYear, calendarMonthIndex + offset, 1);
            setDemandTableEditor(function (prev) { return prev ? _objectSpread(_objectSpread({}, prev), {}, { month: nextDate.getFullYear() + '-' + String(nextDate.getMonth() + 1).padStart(2, '0') }) : prev; });
          };
          var calendarCells = Array.from({ length: 42 }).map(function (_, index) {
            var date = new Date(calendarStart.getFullYear(), calendarStart.getMonth(), calendarStart.getDate() + index);
            return { key: formatCalendarDate(date), date: date, currentMonth: date.getMonth() === calendarMonthIndex };
          });
          popupContent = /*#__PURE__*/React.createElement('div', { className: 'p-4' },
            /*#__PURE__*/React.createElement('div', { className: 'flex items-center justify-between' },
              /*#__PURE__*/React.createElement('div', { className: 'text-[13px] font-semibold text-[#1D1D1F]' }, calendarYear, '年 ', String(calendarMonthIndex + 1).padStart(2, '0'), '月'),
              /*#__PURE__*/React.createElement('div', { className: 'flex items-center gap-1' },
                /*#__PURE__*/React.createElement('button', { type: 'button', onClick: function onClick() { return shiftCalendarMonth(-1); }, className: 'inline-flex h-7 w-7 items-center justify-center rounded-md text-[16px] text-[#515154] hover:bg-[#F5F5F7]' }, '‹'),
                /*#__PURE__*/React.createElement('button', { type: 'button', onClick: function onClick() { return shiftCalendarMonth(1); }, className: 'inline-flex h-7 w-7 items-center justify-center rounded-md text-[16px] text-[#515154] hover:bg-[#F5F5F7]' }, '›'))),
            /*#__PURE__*/React.createElement('div', { className: 'mt-3 grid grid-cols-7 text-center text-[10px] font-medium text-[#86868B]' }, ['日', '一', '二', '三', '四', '五', '六'].map(function (label) { return /*#__PURE__*/React.createElement('div', { key: label, className: 'py-1' }, label); })),
            /*#__PURE__*/React.createElement('div', { className: 'mt-1 grid grid-cols-7 gap-y-1' }, calendarCells.map(function (cell) {
            var selected = cell.key === calendarSelected;
            var today = cell.key === calendarToday;
            return /*#__PURE__*/React.createElement('button', { key: cell.key, type: 'button', onClick: function onClick() { return updateDemandTableField(item.id, 'date', cell.key); }, className: 'mx-auto inline-flex h-8 w-8 items-center justify-center rounded-lg text-[11px] transition-colors ' + (selected ? 'bg-[#1D1D1F] font-semibold text-white' : cell.currentMonth ? 'text-[#1D1D1F] hover:bg-[#F5F5F7]' : 'text-[#C7C7CC] hover:bg-[#F5F5F7]') + (today && !selected ? ' ring-1 ring-inset ring-[#0071E3] text-[#0071E3]' : '') }, cell.date.getDate());
          })),
            /*#__PURE__*/React.createElement('div', { className: 'mt-3 flex items-center justify-between border-t border-[#E8E8ED] pt-3' },
              /*#__PURE__*/React.createElement('button', { type: 'button', onClick: function onClick() { return updateDemandTableField(item.id, 'date', new Date().toISOString().split('T')[0]); }, className: 'text-[12px] font-medium text-[#0071E3] hover:text-[#0066CC]' }, '今天'),
              /*#__PURE__*/React.createElement('button', { type: 'button', onClick: function onClick() { return updateDemandTableField(item.id, 'date', ''); }, className: 'text-[12px] text-[#86868B] hover:text-[#D70015]' }, '清除日期')));
        }
        if (demandTableEditor.field === 'priority') {
          popupContent = /*#__PURE__*/React.createElement('div', { className: 'p-2' },
            /*#__PURE__*/React.createElement('div', { className: 'px-2 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#86868B]' }, '优先级'),
            ['P0', 'P1', 'P2', 'P3'].map(function (value) {
              return /*#__PURE__*/React.createElement('button', { key: value, type: 'button', onClick: function onClick() { return updateDemandTableField(item.id, 'priority', value); }, className: 'flex h-9 w-full items-center gap-2 rounded-lg px-2 text-left text-[13px] hover:bg-[#F5F5F7] ' + getPriorityTableClass(value) },
                renderPriorityFlag(value, 'h-4 w-4'),
                /*#__PURE__*/React.createElement('span', { className: 'flex-1 text-[#1D1D1F]' }, value, ' · ', priorityLabels[value]),
                currentPriority === value && /*#__PURE__*/React.createElement('span', { className: 'text-[15px] font-semibold text-[#1D1D1F]' }, '✓'));
            }),
            /*#__PURE__*/React.createElement('button', { type: 'button', onClick: function onClick() { return updateDemandTableField(item.id, 'priority', ''); }, className: 'mt-1 flex h-9 w-full items-center gap-2 border-t border-[#E8E8ED] px-2 pt-1 text-left text-[13px] text-[#86868B] hover:text-[#D70015]' }, /*#__PURE__*/React.createElement('span', { className: 'text-[16px]' }, '⊘'), '清除'));
        }
        if (demandTableEditor.field === 'status') {
          popupContent = /*#__PURE__*/React.createElement('div', { className: 'p-2' },
            /*#__PURE__*/React.createElement('div', { className: 'px-2 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#86868B]' }, '状态'),
            DEMAND_STATUS_OPTIONS.map(function (value) {
              return /*#__PURE__*/React.createElement('button', { key: value, type: 'button', onClick: function onClick() { return updateDemandTableField(item.id, 'status', value); }, className: 'flex h-9 w-full items-center gap-2 rounded-lg px-2 text-left text-[13px] text-[#1D1D1F] hover:bg-[#F5F5F7]' },
                /*#__PURE__*/React.createElement('span', { className: 'inline-flex h-5 min-w-[68px] items-center justify-center rounded-md border px-1.5 text-[10px] font-medium ' + getDemandListStatusPillClass(value) }, value),
                /*#__PURE__*/React.createElement('span', { className: 'flex-1' }),
                currentStatus === value && /*#__PURE__*/React.createElement('span', { className: 'text-[15px] font-semibold' }, '✓'));
            }));
        }
        var editorLayer = /*#__PURE__*/React.createElement(React.Fragment, null,
          /*#__PURE__*/React.createElement('div', { className: 'fixed inset-0 z-[90] bg-transparent', onClick: function onClick() { return setDemandTableEditor(null); } }),
          /*#__PURE__*/React.createElement('div', { className: 'fixed z-[100] overflow-hidden rounded-xl border border-[#D2D2D7] bg-white shadow-[0_18px_55px_rgba(0,0,0,0.16)] animate-fadeIn', style: { left: demandTableEditor.left + 'px', top: demandTableEditor.top + 'px', width: demandTableEditor.width + 'px' }, onClick: function onClick(e) { return e.stopPropagation(); } }, popupContent));
        return typeof document !== 'undefined' && document.body && ReactDOM.createPortal ? ReactDOM.createPortal(editorLayer, document.body) : editorLayer;
      };
      return /*#__PURE__*/React.createElement(React.Fragment, null,
        /*#__PURE__*/React.createElement('div', { className: 'overflow-x-auto rounded-2xl border border-[#E5E5EA] bg-white shadow-[0_4px_24px_rgba(0,0,0,0.025)]', onClick: function onClick() { return setDemandTableEditor(null); } },
        /*#__PURE__*/React.createElement('div', { className: 'min-w-[1380px]' },
          /*#__PURE__*/React.createElement('div', { className: 'grid h-10 grid-cols-[minmax(380px,1.4fr)_105px_125px_minmax(190px,0.8fr)_135px_110px_150px] items-center gap-4 border-b border-[#E5E5EA] bg-[#FAFAFC] px-5 text-[12px] font-semibold text-[#86868B]' },
            /*#__PURE__*/React.createElement('div', null, '\u540D\u79F0'),
            /*#__PURE__*/React.createElement('div', null, '\u9700\u6C42 / Bug'),
            /*#__PURE__*/React.createElement('div', null, '\u6240\u5C5E\u5E73\u53F0'),
            /*#__PURE__*/React.createElement('div', null, '\u8D1F\u8D23\u4EBA / \u4E1A\u52A1\u7AEF'),
            /*#__PURE__*/React.createElement('div', null, '\u622A\u6B62\u65E5\u671F'),
            /*#__PURE__*/React.createElement('div', null, '\u4F18\u5148\u7EA7'),
            /*#__PURE__*/React.createElement('div', null, '\u72B6\u6001')),
        pagedDemandTableRows.map(function (row) {
          var fields = getDemandTableFields(row);
          var assignee = getDemandTableAssignee(row);
          var priority = getDemandTablePriority(row);
          var dueDate = getDemandTableDueDate(row);
          var rowType = row.demandType || fields.record_type || fields.demand_type || (row.type === 'special' ? '\u4E13\u9879' : '\u9700\u6C42');
          var platform = fields.system || row.system || normalizeDemandCategory(row.raw && row.raw.tags) || '\u672A\u6807\u5E73\u53F0';
          var rowStatus = row.statusRaw || row.status || fields.status || '\u89C4\u5212\u4E2D';
          return /*#__PURE__*/React.createElement('div', {
            key: row.id,
            onClick: function onClick() { return openDemandTableRow(row); },
            className: 'group grid min-h-[50px] w-full cursor-pointer grid-cols-[minmax(380px,1.4fr)_105px_125px_minmax(190px,0.8fr)_135px_110px_150px] items-center gap-4 border-b border-[#E8E8ED] px-5 text-left last:border-b-0 hover:bg-[#F7F7F9]'
          },
              /*#__PURE__*/React.createElement('div', { className: 'flex min-w-0 items-center' },
                /*#__PURE__*/React.createElement('span', { className: 'min-w-0 flex-1 truncate text-[14px] font-semibold text-[#1D1D1F] group-hover:text-[#0066CC]' }, row.title || '\u672A\u547D\u540D\u9700\u6C42')),
              /*#__PURE__*/React.createElement('div', null, /*#__PURE__*/React.createElement('span', { className: 'inline-flex rounded-md border px-2 py-1 text-[11px] font-medium ' + getDemandTypePillClass(rowType) }, rowType)),
              /*#__PURE__*/React.createElement('div', { className: 'truncate text-[12px] text-[#515154]' }, platform),
              /*#__PURE__*/React.createElement('div', { className: 'flex min-w-0 items-center gap-2' },
                /*#__PURE__*/React.createElement('span', { className: 'inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#1D1D1F] text-[11px] font-semibold text-white' }, getDemandTableInitial(assignee)),
                /*#__PURE__*/React.createElement('span', { className: 'truncate text-[12px] text-[#515154]' }, assignee)),
              /*#__PURE__*/React.createElement('button', { type: 'button', onClick: function onClick(e) { return openDemandTableEditor(e, row, 'date'); }, className: 'inline-flex h-8 max-w-full items-center gap-1.5 rounded-md px-2 text-[12px] hover:bg-[#EDEDF1] ' + (dueDate !== '-' && String(dueDate).slice(0, 10) < new Date().toISOString().slice(0, 10) && getDemandOverviewStatus(row.raw) !== 'done' ? 'text-[#D70015]' : 'text-[#515154]') },
                /*#__PURE__*/React.createElement('svg', { className: 'h-3.5 w-3.5 shrink-0 text-[#86868B]', fill: 'none', stroke: 'currentColor', strokeWidth: '1.8', viewBox: '0 0 24 24' }, /*#__PURE__*/React.createElement('path', { strokeLinecap: 'round', strokeLinejoin: 'round', d: 'M7 3v3m10-3v3M4 9h16M6 5h12a2 2 0 012 2v11a2 2 0 01-2 2H6a2 2 0 01-2-2V7a2 2 0 012-2z' })),
                /*#__PURE__*/React.createElement('span', { className: 'truncate' }, dueDate)),
              /*#__PURE__*/React.createElement('button', { type: 'button', onClick: function onClick(e) { return openDemandTableEditor(e, row, 'priority'); }, className: 'inline-flex h-8 items-center gap-1.5 rounded-md px-2 text-[12px] font-medium hover:bg-[#EDEDF1] ' + getPriorityTableClass(priority) },
            renderPriorityFlag(priority),
                /*#__PURE__*/React.createElement('span', null, priority),
                /*#__PURE__*/React.createElement('span', { className: 'ml-auto text-[9px] text-[#A0A0A6]' }, '⌄')),
              /*#__PURE__*/React.createElement('button', { type: 'button', onClick: function onClick(e) { return openDemandTableEditor(e, row, 'status'); }, className: 'inline-flex h-8 max-w-[154px] items-center gap-1.5 rounded-md px-1.5 hover:bg-[#EDEDF1]' },
                /*#__PURE__*/React.createElement('span', { className: 'inline-flex h-6 min-w-0 items-center truncate rounded-md border px-2 text-[11px] font-medium ' + getDemandListStatusPillClass(rowStatus) }, getDemandProgress(rowStatus)),
                /*#__PURE__*/React.createElement('span', { className: 'shrink-0 text-[9px] text-[#A0A0A6]' }, '⌄')));
        }),
        tableRows.length === 0 && /*#__PURE__*/React.createElement('div', { className: 'py-14 text-center text-[13px] text-[#86868B]' }, '\u6682\u65E0\u7B26\u5408\u6761\u4EF6\u7684\u9700\u6C42')),
        tableRows.length > 0 && /*#__PURE__*/React.createElement('div', { className: 'flex min-h-[50px] items-center justify-between border-t border-[#E8E8ED] bg-[#FAFAFC]/80 px-5 text-[12px]' },
          /*#__PURE__*/React.createElement('div', { className: 'text-[12px] text-[#86868B]' }, '\u5171 ', tableRows.length, ' \u6761\u9700\u6C42\uFF0C\u6BCF\u9875 ', demandTablePageSize, ' \u6761'),
          /*#__PURE__*/React.createElement('div', { className: 'flex items-center gap-2' },
            /*#__PURE__*/React.createElement('button', { type: 'button', disabled: safeDemandTablePage <= 1, onClick: function onClick() { setDemandTableEditor(null); return setDemandTablePage(Math.max(1, safeDemandTablePage - 1)); }, className: 'inline-flex h-8 items-center rounded-lg border border-[#D2D2D7] bg-white px-3 text-[12px] text-[#515154] hover:border-[#1D1D1F] disabled:cursor-not-allowed disabled:border-[#E8E8ED] disabled:text-[#C7C7CC]' }, '\u4E0A\u4E00\u9875'),
            /*#__PURE__*/React.createElement('span', { className: 'min-w-[76px] text-center text-[12px] text-[#515154]' }, '\u7B2C ', safeDemandTablePage, ' / ', demandTablePageCount, ' \u9875'),
            /*#__PURE__*/React.createElement('button', { type: 'button', disabled: safeDemandTablePage >= demandTablePageCount, onClick: function onClick() { setDemandTableEditor(null); return setDemandTablePage(Math.min(demandTablePageCount, safeDemandTablePage + 1)); }, className: 'inline-flex h-8 items-center rounded-lg border border-[#D2D2D7] bg-white px-3 text-[12px] text-[#515154] hover:border-[#1D1D1F] disabled:cursor-not-allowed disabled:border-[#E8E8ED] disabled:text-[#C7C7CC]' }, '\u4E0B\u4E00\u9875')))),
        renderDemandTableEditor());
    };
    var renderDemandContentSwitch = function renderDemandContentSwitch() {
      return /*#__PURE__*/React.createElement('div', { className: 'inline-flex h-9 items-center rounded-[10px] bg-[#EDEDF1] p-1' },
        /*#__PURE__*/React.createElement('button', { type: 'button', onClick: function onClick() { versionDetailReturnRef.current = null; setDemandTablePage(1); setDemandOverviewMode('all'); setIsAdminFilterOpen(false); setDemandTableEditor(null); setActiveVersionPage(null); setActiveVersionManageSystem(null); }, className: 'h-7 rounded-[7px] px-4 text-[12px] transition-all ' + (demandOverviewMode !== 'versions' ? 'bg-white font-semibold text-[#1D1D1F] shadow-[0_2px_7px_rgba(0,0,0,0.08)]' : 'text-[#6E6E73] hover:text-[#1D1D1F]') }, '\u9700\u6C42'),
        /*#__PURE__*/React.createElement('button', { type: 'button', onClick: function onClick() { versionDetailReturnRef.current = null; setVersionTablePage(1); setDemandOverviewMode('versions'); setIsAdminFilterOpen(false); setDemandTableEditor(null); setActiveVersionPage(null); setActiveVersionManageSystem(null); }, className: 'h-7 rounded-[7px] px-4 text-[12px] transition-all ' + (demandOverviewMode === 'versions' ? 'bg-white font-semibold text-[#1D1D1F] shadow-[0_2px_7px_rgba(0,0,0,0.08)]' : 'text-[#6E6E73] hover:text-[#1D1D1F]') }, '\u7248\u672C'));
    };
    if (currentTab === 'demand' && demandOverviewMode === 'versions') return /*#__PURE__*/React.createElement("div", { className: "w-full max-w-[1440px] mx-auto mt-0 animate-fadeIn" }, renderVersionManagementPage(true, renderDemandContentSwitch));
    if (currentTab === 'demand' && demandOverviewMode === 'plan') {
      return /*#__PURE__*/React.createElement("div", { className: "w-full max-w-[1440px] mx-auto px-5 mt-0 animate-fadeIn" },
        window.RoadmapView
          ? React.createElement(window.RoadmapView, null)
          : renderDemandAnnualPlanView()
      );
    }
    return /*#__PURE__*/React.createElement("div", {
      className: (currentTab === 'demand' ? "relative left-1/2 mt-2 w-[calc(100vw-96px)] max-w-[1380px] -translate-x-1/2 animate-fadeIn " : "relative mt-2 animate-fadeIn ") + (isAffairCatalogList ? "border-t border-[#D2D2D7]/70" : "")
    }, isAffairCatalogList && /*#__PURE__*/React.createElement("div", {
      className: "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-6 mb-6"
    }, catalogStats.map(function (stat) {
      var active = selectedAdminTypes.length === 1 && selectedAdminTypes[0] === stat.label;
      return /*#__PURE__*/React.createElement("button", {
        key: stat.label,
        type: "button",
        onClick: function onClick() { return setSelectedAdminTypes(active ? [] : [stat.label]); },
        className: "text-left rounded-[22px] border px-5 py-4 min-h-[96px] shadow-[0_8px_26px_rgba(0,0,0,0.025)] transition-all hover:-translate-y-0.5 hover:shadow-[0_12px_32px_rgba(0,0,0,0.05)] " + stat.cardClass + (active ? " ring-2 ring-[#FF8A00]/35" : "")
      }, /*#__PURE__*/React.createElement("div", {
        className: "text-[13px] text-[#86868B]"
      }, stat.label), /*#__PURE__*/React.createElement("div", {
        className: "mt-3 text-[30px] leading-none font-semibold tracking-[-0.03em] " + stat.valueClass
      }, stat.count));
    })), /*#__PURE__*/React.createElement("div", {
      className: "min-h-[48px] flex items-center justify-between py-2 " + (isAffairCatalogList ? "border-b border-[#D2D2D7]/70" : "")
    }, !isAffairCatalogList ? /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", {
      className: "flex min-w-0 flex-1 flex-wrap items-center gap-2"
    }, currentTab === 'demand' && /*#__PURE__*/React.createElement("button", {
      type: "button",
      onClick: function onClick() { setDemandOverviewMode('versions'); },
      className: "inline-flex items-center gap-1.5 rounded-full border border-[#D2D2D7] bg-white px-3.5 py-1.5 text-[13px] font-semibold text-[#515154] hover:border-[#1D1D1F] hover:text-[#1D1D1F] shadow-sm transition-all"
    }, "← 返回交付看板"), /*#__PURE__*/React.createElement("button", {
      type: "button",
      "data-demand-filter-area": "true",
      onClick: function onClick() { return setIsAdminFilterOpen(!isAdminFilterOpen); },
      className: "inline-flex items-center gap-1.5 rounded-full border border-[#6E6E73] bg-transparent px-3 py-1.5 text-[13px] text-[#515154] hover:border-[#1D1D1F] hover:text-[#1D1D1F]"
    }, /*#__PURE__*/React.createElement("svg", {
      className: "h-3.5 w-3.5",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: "1.8",
      viewBox: "0 0 24 24"
    }, /*#__PURE__*/React.createElement("path", {
      strokeLinecap: "round",
      strokeLinejoin: "round",
      d: "M4 6h16M7 12h10M10 18h4"
    })), "Filters", selectedCount > 0 && /*#__PURE__*/React.createElement("span", {
      className: "ml-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#FF9F0A] px-1 text-[10px] text-white"
    }, selectedCount)), selectedCount > 0 && /*#__PURE__*/React.createElement("button", {
      type: "button",
      onClick: clearAllFilters,
      className: "text-[12px] text-[#86868B] hover:text-[#D70015]"
    }, "清空"), currentTab === 'demand' && selectedCount > 0 && renderDemandAppliedFilterChips()), /*#__PURE__*/React.createElement("div", {
      className: "flex shrink-0 items-center justify-end gap-2 " + (!isAffairCatalogList && currentTab !== 'demand' ? "pr-28" : "")
    }, isDemandSearchOpen || demandThemeFilterQuery.trim() ? /*#__PURE__*/React.createElement("div", {
      className: "relative"
    }, /*#__PURE__*/React.createElement("svg", {
      className: "pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#86868B]",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: "1.8",
      viewBox: "0 0 24 24"
    }, /*#__PURE__*/React.createElement("path", {
      strokeLinecap: "round",
      strokeLinejoin: "round",
      d: "M21 21l-4.35-4.35m1.1-5.15a6.25 6.25 0 11-12.5 0 6.25 6.25 0 0112.5 0z"
    })), /*#__PURE__*/React.createElement("input", {
      autoFocus: true,
      value: demandThemeFilterQuery,
      onChange: function onChange(e) { return setDemandThemeFilterQuery(e.target.value); },
      onBlur: function onBlur() { window.setTimeout(function () { return setIsDemandSearchOpen(false); }, 80); },
      placeholder: "Search by title...",
      className: "h-9 w-[260px] rounded-lg border border-[#1D1D1F] bg-white pl-9 pr-9 text-[13px] text-[#1D1D1F] outline-none shadow-[0_0_0_2px_rgba(0,0,0,0.08)] placeholder:text-[#86868B]"
    }), demandThemeFilterQuery.trim() && /*#__PURE__*/React.createElement("button", {
      type: "button",
      onMouseDown: function onMouseDown(e) { return e.preventDefault(); },
      onClick: function onClick() { setDemandThemeFilterQuery(''); return setIsDemandSearchOpen(false); },
      className: "absolute right-2 top-1/2 inline-flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded-full bg-[#D2D2D7] text-[12px] leading-none text-white hover:bg-[#8E8E93]"
    }, "x")) : /*#__PURE__*/React.createElement("button", {
      type: "button",
      onClick: function onClick() { return setIsDemandSearchOpen(true); },
      className: "inline-flex items-center gap-2 text-[15px] text-[#1D1D1F] hover:text-[#0066CC]"
    }, /*#__PURE__*/React.createElement("svg", { className: "h-4 w-4", fill: "none", stroke: "currentColor", strokeWidth: "1.8", viewBox: "0 0 24 24" }, /*#__PURE__*/React.createElement("path", { strokeLinecap: "round", strokeLinejoin: "round", d: "M21 21l-4.35-4.35m1.1-5.15a6.25 6.25 0 11-12.5 0 6.25 6.25 0 0112.5 0z" })), "Search"), currentTab === 'demand' && demandOverviewMode === 'all' && /*#__PURE__*/React.createElement("button", {
      type: "button",
      onClick: function onClick() { setInputOrigin({ label: '\u9700\u6C42\u6C60', returnTab: 'demand', demandOverviewMode: 'all' }); setCurrentTab('input'); return setSelectedInputCategory("__demandBugWizard"); },
      className: "inline-flex h-9 items-center gap-1.5 rounded-full border border-[#6E6E73] bg-transparent px-3 text-[13px] text-[#515154] hover:border-[#1D1D1F] hover:text-[#1D1D1F] active:scale-[0.98] transition-all"
    }, "+ 新增内容"))) : /*#__PURE__*/React.createElement("button", {
      onClick: function onClick() {
        return setIsAdminFilterOpen(!isAdminFilterOpen);
      },
      className: "flex items-center gap-2 text-xs text-[#0066CC] hover:text-[#004C99] transition-colors select-none"
    }, /*#__PURE__*/React.createElement("svg", {
      className: "w-3.5 h-3.5",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: "2",
      viewBox: "0 0 24 24"
    }, /*#__PURE__*/React.createElement("path", {
      strokeLinecap: "round",
      strokeLinejoin: "round",
      d: "M4 6h16M4 12h10M4 18h7"
    })), /*#__PURE__*/React.createElement("span", null, "筛选条件"), selectedCount > 0 && /*#__PURE__*/React.createElement("span", {
      className: "text-[#86868B]"
    }, "|"), selectedCount > 0 && /*#__PURE__*/React.createElement("span", {
      onClick: function onClick(e) {
        e.stopPropagation();
        clearAllFilters();
      }
    }, "全部清除"))), !isAffairCatalogList && isAdminFilterOpen && /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", {
      className: "fixed inset-0 z-30 bg-transparent",
      onClick: function onClick() { return setIsAdminFilterOpen(false); }
    }), /*#__PURE__*/React.createElement("div", {
      "data-demand-filter-area": "true",
      onClick: function onClick(e) { return e.stopPropagation(); },
      className: "absolute left-0 right-0 top-[54px] z-40 rounded-[18px] border border-[#E8E8ED] bg-white p-4 shadow-[0_16px_50px_rgba(0,0,0,0.08)]"
    }, /*#__PURE__*/React.createElement("div", {
      className: "mb-3 text-[14px] font-semibold text-[#1D1D1F]"
    }, "Filters"), /*#__PURE__*/React.createElement("div", {
      className: "space-y-2"
    }, demandFilterRowsForRender.map(function (row, idx) {
      var rowGroup = getDemandFilterGroupByKey(row.key);
      var rowOptions = rowGroup ? getFilterOptionList(rowGroup) : [];
      return /*#__PURE__*/React.createElement("div", {
        key: row.id,
        className: "flex flex-wrap items-center gap-2 rounded-xl bg-[#F5F5F7] p-2"
      }, /*#__PURE__*/React.createElement("select", {
        value: rowGroup && rowGroup.key || 'system',
        onChange: function onChange(e) { return changeDemandFilterRowKey(row.id, e.target.value); },
        className: "h-9 rounded-lg border border-[#D2D2D7] bg-white px-3 text-[13px] text-[#1D1D1F] outline-none"
      }, filterGroups.map(function (group) {
        return /*#__PURE__*/React.createElement("option", {
          key: group.key,
          value: group.key
        }, group.title);
      })), /*#__PURE__*/React.createElement("select", {
        className: "h-9 rounded-lg border border-[#D2D2D7] bg-white px-3 text-[13px] text-[#1D1D1F] outline-none"
      }, /*#__PURE__*/React.createElement("option", null, "Contains")), rowGroup && rowGroup.key === 'special' ? /*#__PURE__*/React.createElement("input", {
        value: getDemandFilterRowValue(row),
        onChange: function onChange(e) { return setDemandFilterRowValue(row, e.target.value); },
        placeholder: "输入需求标题关键词",
        className: "h-9 min-w-[260px] flex-1 rounded-lg border border-[#D2D2D7] bg-white px-3 text-[13px] text-[#1D1D1F] outline-none placeholder:text-[#C7C7CC]"
      }) : /*#__PURE__*/React.createElement("select", {
        value: getDemandFilterRowValue(row),
        onChange: function onChange(e) { return setDemandFilterRowValue(row, e.target.value); },
        className: "h-9 min-w-[260px] flex-1 rounded-lg border border-[#D2D2D7] bg-white px-3 text-[13px] text-[#1D1D1F] outline-none"
      }, /*#__PURE__*/React.createElement("option", {
        value: ""
      }, rowGroup ? "选择" + rowGroup.title : "请选择"), rowOptions.map(function (option) {
        return /*#__PURE__*/React.createElement("option", {
          key: option,
          value: option
        }, option);
      })), /*#__PURE__*/React.createElement("div", {
        className: "flex items-center gap-2"
      }, demandFilterRowsForRender.length > 1 && /*#__PURE__*/React.createElement("button", {
        type: "button",
        onClick: function onClick() { return removeDemandFilterRow(row); },
        className: "inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#D2D2D7] bg-white text-[18px] leading-none text-[#86868B] hover:border-[#FF3B30]/35 hover:bg-[#FFF2F2] hover:text-[#D70015]"
      }, "-"), idx === demandFilterRowsForRender.length - 1 && /*#__PURE__*/React.createElement("button", {
        type: "button",
        onClick: addDemandFilterRow,
        className: "inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E0B15F] bg-white text-[18px] leading-none text-[#8A5A12] hover:bg-[#FFF7EC]"
      }, "+")));
    })), selectedCount > 0 && /*#__PURE__*/React.createElement("div", {
      className: "mt-3 text-[12px] text-[#86868B]"
    }, "已筛选：", selectedCount, " 个条件 · ", allRows.length, " 条"))), isAdminList && /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("button", {
      type: "button",
      title: "草稿箱",
      "aria-label": "草稿箱",
      onClick: function onClick() { return setIsAdminDraftBoxOpen(!isAdminDraftBoxOpen); },
      className: "absolute right-16 top-[6px] z-20 inline-flex h-7 w-10 items-center justify-center rounded-lg border border-[#D2D2D7] bg-white/80 text-[#0071E3] shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-all hover:border-[#0071E3] hover:text-[#0071E3] hover:bg-[#F5FAFF] active:scale-[0.98]"
    }, /*#__PURE__*/React.createElement("svg", {
      className: "h-4 w-4",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: "1.8",
      viewBox: "0 0 24 24"
    }, /*#__PURE__*/React.createElement("path", {
      strokeLinecap: "round",
      strokeLinejoin: "round",
      d: "M8 3.75h6.25L19 8.5v11.75H8A2.25 2.25 0 015.75 18V6A2.25 2.25 0 018 3.75zM14.25 3.75V8.5H19M9.25 12h6.5M9.25 15h6.5M9.25 18h3.5"
    })), adminAffairDrafts.length > 0 && /*#__PURE__*/React.createElement("span", {
      className: "absolute -right-1 -top-1 h-4 min-w-4 rounded-full bg-[#FF3B30] px-1 text-[10px] leading-4 text-white"
    }, adminAffairDrafts.length)), isAdminDraftBoxOpen && /*#__PURE__*/React.createElement("div", {
      className: "fixed inset-0 z-40",
      onClick: function onClick() { return setIsAdminDraftBoxOpen(false); }
    }), isAdminDraftBoxOpen && /*#__PURE__*/React.createElement("div", {
      onClick: function onClick(e) { return e.stopPropagation(); },
      className: "absolute right-16 top-10 z-50 w-[340px] rounded-2xl border border-[#D2D2D7] bg-white p-3 shadow-[0_18px_50px_rgba(0,0,0,0.10)]"
    }, /*#__PURE__*/React.createElement("div", {
      className: "mb-2 flex items-center justify-between px-1"
    }, /*#__PURE__*/React.createElement("div", {
      className: "text-[13px] font-semibold text-[#1D1D1F]"
    }, "草稿箱"), /*#__PURE__*/React.createElement("button", {
      type: "button",
      onClick: function onClick() { return setIsAdminDraftBoxOpen(false); },
      className: "text-[12px] text-[#86868B] hover:text-[#1D1D1F]"
    }, "关闭")), adminAffairDrafts.length === 0 ? /*#__PURE__*/React.createElement("div", {
      className: "rounded-xl bg-[#F5F5F7]/70 px-4 py-6 text-center text-[13px] text-[#86868B]"
    }, "暂无草稿") : /*#__PURE__*/React.createElement("div", {
      className: "max-h-[360px] space-y-2 overflow-y-auto"
    }, adminAffairDrafts.map(function (draft) {
      return /*#__PURE__*/React.createElement("div", {
        key: draft.id,
        className: "group rounded-xl border border-[#E8E8ED] bg-[#F5F5F7]/45 p-3 hover:bg-[#F5FAFF] transition-colors"
      }, /*#__PURE__*/React.createElement("button", {
        type: "button",
        onClick: function onClick() { return loadAdminAffairDraft(draft); },
        className: "block w-full text-left"
      }, /*#__PURE__*/React.createElement("div", {
        className: "truncate text-[14px] font-semibold text-[#1D1D1F]"
      }, draft.title || "未命名草稿"), /*#__PURE__*/React.createElement("div", {
        className: "mt-1 truncate text-[12px] text-[#86868B]"
      }, draft.inputLog || draft.specialDescInput || draft.specialDetailFields && (draft.specialDetailFields.meeting_minutes || draft.specialDetailFields.meeting_conclusion || draft.specialDetailFields.follow_up_todos) || "暂无内容"), /*#__PURE__*/React.createElement("div", {
        className: "mt-2 text-[11px] text-[#86868B]"
      }, "更新于 ", draft.updated_at || "-")), /*#__PURE__*/React.createElement("button", {
        type: "button",
        onClick: function onClick(e) { e.stopPropagation(); deleteAdminAffairDraft(draft.id); },
        className: "mt-2 text-[12px] text-[#86868B] hover:text-[#D70015]"
      }, "删除草稿"));
    })))), !isAffairCatalogList && currentTab !== 'demand' && /*#__PURE__*/React.createElement("button", {
      type: "button",
      title: "\u8D44\u6599\u5B58\u6863",
      "aria-label": "\u8D44\u6599\u5B58\u6863",
      onClick: function onClick() {
        setActiveMaterialArchiveSystem(currentTab === 'demand' ? null : currentListName);
        setActiveVersionManageSystem(null);
        setActiveVersionPage(null);
        setActiveSpecialPage(null);
        setActiveItemPage(null);
      },
      className: "absolute right-16 top-[6px] z-10 inline-flex h-7 w-10 items-center justify-center rounded-lg border border-[#D2D2D7] bg-white/80 text-[#1D1D1F] shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-all hover:border-[#0071E3] hover:text-[#0071E3] hover:bg-[#F5FAFF] active:scale-[0.98]"
    }, /*#__PURE__*/React.createElement("svg", { className: "h-4 w-4", fill: "none", stroke: "currentColor", strokeWidth: "1.8", viewBox: "0 0 24 24" }, /*#__PURE__*/React.createElement("path", { strokeLinecap: "round", strokeLinejoin: "round", d: "M5 4.75A2.25 2.25 0 017.25 2.5h6.5L19 7.75v11.5a2.25 2.25 0 01-2.25 2.25h-9.5A2.25 2.25 0 015 19.25V4.75zM13.75 2.5v5.25H19M8.5 12h7M8.5 15h7M8.5 18h4" }))), (isAffairCatalogList || currentTab !== 'demand') && /*#__PURE__*/React.createElement("button", {
      type: "button",
      title: isAffairCatalogList ? "\u4E13\u9879\u7BA1\u7406" : "\u7248\u672C\u7BA1\u7406",
      "aria-label": isAffairCatalogList ? "\u4E13\u9879\u7BA1\u7406" : "\u7248\u672C\u7BA1\u7406",
      onClick: function onClick() {
        if (isAffairCatalogList) {
          setActiveSpecialManage(true);
          setActiveSpecialPage(null);
          setActiveItemPage(null);
        } else {
          setActiveMaterialArchiveSystem(null);
          setActiveVersionManageSystem(currentTab === 'demand' ? '__all__' : currentListName);
        }
      },
      className: "absolute right-3 top-[6px] z-10 inline-flex h-7 w-10 items-center justify-center rounded-lg border border-[#D2D2D7] bg-white/80 text-[#1D1D1F] shadow-[0_1px_2px_rgba(0,0,0,0.04)] transition-all hover:border-[#0071E3] hover:text-[#0071E3] hover:bg-[#F5FAFF] active:scale-[0.98]"
    }, isAffairCatalogList ? /*#__PURE__*/React.createElement("svg", {
      className: "h-4 w-4",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: "1.8",
      viewBox: "0 0 24 24"
    }, /*#__PURE__*/React.createElement("path", {
      strokeLinecap: "round",
      strokeLinejoin: "round",
      d: "M3 7.5A2.5 2.5 0 015.5 5H9l2 2h7.5A2.5 2.5 0 0121 9.5v7A2.5 2.5 0 0118.5 19h-13A2.5 2.5 0 013 16.5v-9z"
    })) : /*#__PURE__*/React.createElement("svg", {
      className: "h-4 w-4",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: "1.8",
      viewBox: "0 0 24 24"
    }, /*#__PURE__*/React.createElement("path", {
      strokeLinecap: "round",
      strokeLinejoin: "round",
      d: "M7 7h10M7 12h10M7 17h6M5 3h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2z"
    }))), /*#__PURE__*/React.createElement("div", {
      className: "grid ".concat(isAdminFilterOpen && isAffairCatalogList ? 'grid-cols-[260px_1fr]' : 'grid-cols-1', " transition-all")
    }, isAdminFilterOpen && isAffairCatalogList && /*#__PURE__*/React.createElement("aside", {
      className: "pr-5 pt-8 border-r border-[#D2D2D7]/70 min-h-[520px]"
    }, /*#__PURE__*/React.createElement("h2", {
      className: "text-[22px] font-bold tracking-tight text-[#1D1D1F] mb-6"
    }, "\u7CBE\u786E\u641C\u7D22"), /*#__PURE__*/React.createElement("div", {
      className: "space-y-0"
    }, filterGroups.map(function (group) {
      return /*#__PURE__*/React.createElement("div", {
        key: group.key,
        className: "border-b border-[#D2D2D7]/80"
      }, /*#__PURE__*/React.createElement("button", {
        onClick: function onClick() {
          return setExpandedAdminFilter(expandedAdminFilter === group.key ? null : group.key);
        },
        className: "w-full py-4 flex items-center justify-between text-left"
      }, /*#__PURE__*/React.createElement("span", {
        className: "text-sm font-semibold text-[#1D1D1F]"
      }, group.title), /*#__PURE__*/React.createElement("span", {
        className: "flex items-center gap-2"
      }, group.selected.length > 0 && /*#__PURE__*/React.createElement("span", {
        className: "w-5 h-5 rounded-full border border-[#0071E3] text-[#0071E3] text-xs flex items-center justify-center"
      }, group.selected.length), /*#__PURE__*/React.createElement("span", {
        className: "text-2xl font-light text-[#86868B] leading-none"
      }, expandedAdminFilter === group.key ? '×' : '+'))), expandedAdminFilter === group.key && /*#__PURE__*/React.createElement("div", {
        className: "pb-4 space-y-3"
      }, !isAffairCatalogList && group.key === 'special' && /*#__PURE__*/React.createElement("input", {
        value: demandThemeFilterQuery,
        onChange: function onChange(e) { return setDemandThemeFilterQuery(e.target.value); },
        placeholder: "输入需求标题关键词",
        className: "mb-1 h-9 w-full rounded-xl border border-[#D2D2D7] bg-white px-3 text-[13px] text-[#1D1D1F] outline-none transition-colors placeholder:text-[#C7C7CC] focus:border-[#0071E3]"
      }), (isAffairCatalogList || group.key !== 'special') && getVisibleFilterOptions(group).map(function (option) {
        return /*#__PURE__*/React.createElement("label", {
          key: option,
          className: "flex items-center gap-3 text-sm text-[#1D1D1F] cursor-pointer select-none"
        }, /*#__PURE__*/React.createElement("input", {
          type: "checkbox",
          checked: group.selected.includes(option),
          onChange: function onChange() {
            return toggleSelectedValue(option, group.selected, group.setSelected);
          },
          className: "w-4 h-4 accent-[#0071E3]"
        }), /*#__PURE__*/React.createElement("span", null, option));
      }), (isAffairCatalogList || group.key !== 'special') && getVisibleFilterOptions(group).length === 0 && /*#__PURE__*/React.createElement("div", {
        className: "rounded-xl bg-[#F5F5F7]/70 px-3 py-2 text-[12px] text-[#86868B]"
      }, "暂无匹配的需求标题"), (isAffairCatalogList || group.key !== 'special') && hasMoreFilterOptions(group) && /*#__PURE__*/React.createElement("button", {
        type: "button",
        onClick: function onClick(e) { e.stopPropagation(); loadMoreFilterOptions(group); },
        className: "text-xs text-[#0066CC] hover:underline"
      }, "\u66F4\u591A")));
    }))), /*#__PURE__*/React.createElement("section", {
      className: "".concat(isAdminFilterOpen && isAffairCatalogList ? 'pl-5' : '', isAffairCatalogList ? " pt-8" : " pt-4")
    }, selectedCount > 0 && currentTab !== 'demand' && /*#__PURE__*/React.createElement("div", {
      className: "mb-8 pb-6 border-b border-[#D2D2D7]/70"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex items-center justify-between"
    }, /*#__PURE__*/React.createElement("div", {
      className: "text-xs text-[#86868B]"
    }, selectedCount, " \u4E2A\u7B5B\u9009\u6761\u4EF6\u5DF2\u5E94\u7528")), /*#__PURE__*/React.createElement("div", {
      className: "mt-6 flex flex-wrap gap-3"
    }, [].concat(_toConsumableArray(isAffairCatalogList ? selectedAdminSpecials.map(function (v) {
      return {
        type: 'special',
        value: v
      };
    }) : demandThemeFilterQuery.trim() ? [{ type: 'title', value: demandThemeFilterQuery.trim() }] : []), _toConsumableArray((isAffairCatalogList ? selectedAdminTypes : []).map(function (v) {
      return {
        type: 'adminType',
        value: v
      };
    })), _toConsumableArray(selectedAdminParties.map(function (v) {
      return {
        type: 'party',
        value: v
      };
    })), _toConsumableArray((isAffairCatalogList ? [] : selectedDemandSystems).map(function (v) {
      return {
        type: 'system',
        value: v
      };
    })), _toConsumableArray((isAffairCatalogList ? [] : selectedDemandVersions).map(function (v) {
      return {
        type: 'version',
        value: v
      };
    })), _toConsumableArray((isAffairCatalogList ? [] : selectedDemandProgresses).map(function (v) {
      return {
        type: 'progress',
        value: v
      };
    }))).map(function (filter) {
      return /*#__PURE__*/React.createElement("button", {
        key: "".concat(filter.type, "-").concat(filter.value),
        onClick: function onClick() {
          if (filter.type === 'title') return setDemandThemeFilterQuery('');
          if (filter.type === 'special') return setSelectedAdminSpecials(function (prev) {
            return prev.filter(function (v) {
              return v !== filter.value;
            });
          });
          if (filter.type === 'system') return setSelectedDemandSystems(function (prev) {
            return prev.filter(function (v) {
              return v !== filter.value;
            });
          });
          if (filter.type === 'version') return setSelectedDemandVersions(function (prev) {
            return prev.filter(function (v) {
              return v !== filter.value;
            });
          });
          if (filter.type === 'adminType') return setSelectedAdminTypes(function (prev) {
            return prev.filter(function (v) {
              return v !== filter.value;
            });
          });
          if (filter.type === 'progress') return setSelectedDemandProgresses(function (prev) {
            return prev.filter(function (v) {
              return v !== filter.value;
            });
          });
          return setSelectedAdminParties(function (prev) {
            return prev.filter(function (v) {
              return v !== filter.value;
            });
          });
        },
        className: "text-sm text-[#1D1D1F] flex items-center gap-2"
      }, /*#__PURE__*/React.createElement("span", null, filter.value), /*#__PURE__*/React.createElement("span", {
        className: "w-4 h-4 rounded-full bg-[#86868B] text-white text-[10px] flex items-center justify-center"
      }, "\xD7"));
    }))), isAffairCatalogList && /*#__PURE__*/React.createElement("div", {
      className: "flex items-center justify-between mb-7"
    }, /*#__PURE__*/React.createElement("h2", {
      className: "text-[22px] font-bold tracking-tight text-[#1D1D1F]"
    }, allRows.length, " \u6761\u7ED3\u679C"), /*#__PURE__*/React.createElement("div", {
      className: "relative"
    }, /*#__PURE__*/React.createElement("button", {
      onClick: function onClick() {
        return setIsAdminSortOpen(!isAdminSortOpen);
      },
      className: "text-sm text-[#6E6E73] hover:text-[#1D1D1F] transition-colors flex items-center gap-1"
    }, /*#__PURE__*/React.createElement("span", null, "\u6392\u5E8F\u65B9\u5F0F\uFF1A", currentSortOption.label.replace(currentStatusPrefix, '')), /*#__PURE__*/React.createElement("span", {
      className: "text-xs transition-transform ".concat(isAdminSortOpen ? 'rotate-180' : '')
    }, "\u2303")), isAdminSortOpen && /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", {
      className: "fixed inset-0 z-40 bg-transparent",
      onClick: function onClick() {
        return setIsAdminSortOpen(false);
      }
    }), /*#__PURE__*/React.createElement("div", {
      className: "absolute right-0 top-8 z-50 w-[296px] bg-white border border-[#D2D2D7] shadow-[0_18px_50px_rgba(0,0,0,0.08)]"
    }, /*#__PURE__*/React.createElement("div", {
      className: "absolute -top-2 right-8 w-4 h-4 bg-white border-l border-t border-[#D2D2D7] rotate-45"
    }), /*#__PURE__*/React.createElement("div", {
      className: "relative bg-white px-5 py-4"
    }, sortOptions.map(function (option, idx) {
      return /*#__PURE__*/React.createElement("button", {
        key: option.key,
        onClick: function onClick() {
          setAdminSortMode(option.key);
          setIsAdminSortOpen(false);
        },
        className: "w-full text-left py-3 text-sm border-b border-[#D2D2D7] last:border-b-0 transition-colors ".concat(adminSortMode === option.key ? 'text-[#86868B]' : 'text-[#1D1D1F] hover:text-[#0066CC]')
      }, option.label);
    })))))), currentTab === 'demand' && !isAffairCatalogList ? renderDemandPoolTable() : /*#__PURE__*/React.createElement("div", {
      className: !isAffairCatalogList ? "space-y-3" : "divide-y divide-[#E8E8ED]"
    }, allRows.map(function (row) {
      var isDemandRow = !isAffairCatalogList && row.type === 'item';
      var demandPills = isDemandRow ? [{ value: row.demandType || '\u9700\u6C42', className: getDemandTypePillClass(row.demandType || '\u9700\u6C42') }] : [];
      return /*#__PURE__*/React.createElement("div", {
        key: row.id,
        onClick: function onClick() { return row.type === 'special' ? setActiveSpecialPage(row.raw) : row.type === 'version' ? setActiveVersionPage(row.raw) : setActiveItemPage(row.raw); },
        className: isDemandRow ? "group min-h-[64px] rounded-[14px] border border-[#8E8E93] bg-white px-5 py-2 text-left transition-all hover:border-[#1D1D1F] hover:bg-[#F5F5F7]/45 active:scale-[0.995]" : "py-4 cursor-pointer group"
      }, isDemandRow ? /*#__PURE__*/React.createElement("div", {
        className: "grid min-h-[48px] grid-cols-[minmax(260px,1.15fr)_minmax(260px,1fr)_150px_100px] items-center gap-4"
      }, /*#__PURE__*/React.createElement("div", {
        className: "min-w-0 flex items-center gap-2"
      }, /*#__PURE__*/React.createElement("div", {
        className: "shrink-0 flex items-center gap-1.5"
      }, demandPills.map(function (pill, idx) {
        return /*#__PURE__*/React.createElement("span", {
          key: idx,
          className: "inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium " + pill.className
        }, pill.value);
      })), /*#__PURE__*/React.createElement("div", {
        className: "min-w-0 truncate text-[17px] leading-snug font-semibold tracking-tight text-[#1D1D1F] group-hover:text-[#0066CC] transition-colors"
      }, row.title)), /*#__PURE__*/React.createElement("div", {
        className: "min-w-0 truncate text-[13px] leading-none text-[#6E6E73]"
      }, row.description && row.description !== '\u6682\u65E0\u8FDB\u5C55\u8BB0\u5F55' ? row.description : "\u6682\u65E0\u4EFB\u4F55\u8BE6\u7EC6\u63CF\u8FF0"), /*#__PURE__*/React.createElement("div", {
        className: "text-[12px] leading-none text-[#86868B] whitespace-nowrap"
      }, formatAdminUpdatedAt(row.date)), /*#__PURE__*/React.createElement("div", {
        className: "flex items-center justify-end"
      }, row.status && /*#__PURE__*/React.createElement("span", {
        className: "inline-flex h-6 items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium " + getDemandListStatusPillClass(row.statusRaw || row.status)
      }, getDemandProgress(row.statusRaw || row.status)))) : /*#__PURE__*/React.createElement("div", {
        className: "grid grid-cols-[1fr_auto] gap-8"
      }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("div", {
        className: "truncate text-[19px] leading-snug font-semibold tracking-tight text-[#1D1D1F] group-hover:text-[#0066CC] transition-colors"
      }, row.title, /*#__PURE__*/React.createElement("span", {
        className: "ml-1 text-[#1D1D1F] group-hover:text-[#0066CC] font-medium transition-colors"
      }, "\u203A")), /*#__PURE__*/React.createElement("div", {
        className: "mt-1"
      }, row.type === 'special' ? isAffairCatalogList ? /*#__PURE__*/React.createElement("span", {
        className: "inline-flex items-center px-2 py-0.5 rounded-md bg-[#F5F5F7] border border-[#E8E8ED] text-[12px] font-medium text-[#515154]"
      }, row.specialType || "\u884C\u653F\u4E13\u9879") : /*#__PURE__*/React.createElement("span", {
        className: "text-[13px] font-normal text-[#86868B]"
      }, row.subtitle || '') : row.special && row.special !== currentUnassignedGroup ? /*#__PURE__*/React.createElement("span", {
        className: "inline-flex items-center px-2 py-0.5 rounded-md bg-[#F5F5F7] border border-[#E8E8ED] text-[12px] font-medium text-[#515154]"
      }, row.special) : /*#__PURE__*/React.createElement("span", {
        className: "text-[13px] font-normal text-[#86868B]"
      }, currentUngroupedText)), /*#__PURE__*/React.createElement("div", {
        className: "mt-2 text-[14px] text-[#6E6E73] leading-relaxed line-clamp-2"
      }, row.description)), /*#__PURE__*/React.createElement("div", {
        className: "text-right min-w-[180px] flex flex-col items-end justify-start pt-1"
      }, /*#__PURE__*/React.createElement("div", {
        className: "text-[13px] text-[#86868B] whitespace-nowrap"
      }, formatAdminUpdatedAt(row.date)), row.status && /*#__PURE__*/React.createElement("span", {
        className: "mt-2 inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-medium " + getStatusPillClass(row.statusRaw || row.status)
      }, getStatusText(row.statusRaw || row.status)))));
    }), allRows.length === 0 && /*#__PURE__*/React.createElement("div", {
      className: "py-12 text-center text-sm text-[#86868B]"
    }, "\u6682\u65E0\u7B26\u5408\u6761\u4EF6\u7684".concat(currentListName).concat(currentListItemName))))));
  };
  var normalizeRichTextImages = function normalizeRichTextImages(editor) {
    if (!editor || !editor.querySelectorAll) return;
    editor.querySelectorAll('img').forEach(function (img) {
      img.style.maxWidth = '100%';
      img.style.borderRadius = '14px';
      img.style.margin = '10px 0';
    });
  };
  var handleRichTextPaste = function handleRichTextPaste(e) {
    var items = e && e.clipboardData && e.clipboardData.items ? Array.from(e.clipboardData.items) : [];
    var imageItems = items.filter(function (item) { return item.type && item.type.startsWith('image/'); });
    if (imageItems.length === 0) return;
    e.preventDefault();
    imageItems.forEach(function (item) {
      var file = item.getAsFile && item.getAsFile();
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function () {
        document.execCommand('insertHTML', false, '<img src="' + reader.result + '" style="max-width:100%;border-radius:14px;margin:10px 0;" />');
      };
      reader.readAsDataURL(file);
    });
  };
  var isStepSpecialType = function isStepSpecialType(type) {
    return ['\u5206\u6B65\u4E8B\u52A1\u529E\u7406', '\u9700\u6C42\u7C7B\u4E13\u9879', '\u4E8B\u52A1\u7C7B\u4E13\u9879'].includes(type);
  };
  var renderAdminCreateLanding = function renderAdminCreateLanding() {
    var collapsedCreateListLimit = 6;
    var activeAdminItems = items.filter(function (item) {
      return item.tags === '行政' && ['等待处理', '处理中'].includes(item.status || '处理中');
    });
    var activeSpecialMap = {};
    adminSpecialShells.filter(function (sp) {
      return ['等待处理', '处理中'].includes(sp.status || '处理中');
    }).forEach(function (sp) {
      activeSpecialMap[sp.name] = {
        name: sp.name,
        latestDate: sp.updated_at || sp.start_date || '-',
        count: 0,
        status: sp.status || '处理中',
        description: sp.description || '',
        associated_party: sp.associated_party || ''
      };
    });
    activeAdminItems.forEach(function (item) {
      var _item$special2;
      var specialName = (_item$special2 = item.special) === null || _item$special2 === void 0 ? void 0 : _item$special2.trim();
      if (!specialName) return;
      if (!activeSpecialMap[specialName]) {
        activeSpecialMap[specialName] = {
          name: specialName,
          latestDate: item.updated_at,
          count: 0,
          status: item.status || '处理中'
        };
      }
      activeSpecialMap[specialName].count += 1;
      if ((item.status || '处理中') === '处理中') {
        activeSpecialMap[specialName].status = '处理中';
      }
      if (new Date(item.updated_at) > new Date(activeSpecialMap[specialName].latestDate)) {
        activeSpecialMap[specialName].latestDate = item.updated_at;
      }
    });
    var activeSpecials = Object.values(activeSpecialMap).sort(function (a, b) {
      return new Date(b.latestDate) - new Date(a.latestDate);
    });
    var activeAffairs = activeAdminItems.sort(function (a, b) {
      return new Date(b.updated_at) - new Date(a.updated_at);
    });
    var visibleSpecials = expandedAdminCreateLists.special ? activeSpecials : activeSpecials.slice(0, collapsedCreateListLimit);
    var visibleAffairs = expandedAdminCreateLists.affair ? activeAffairs : activeAffairs.slice(0, collapsedCreateListLimit);
    var getAdminCreateStatusDotClass = function getAdminCreateStatusDotClass(status) {
      if (status === '等待处理') return 'bg-[#D29A00]';
      if (status === '处理中') return 'bg-[#0071E3]';
      if (status === '处理完毕') return 'bg-[#34C759]';
      if (status === '取消') return 'bg-[#8E8E93]';
      return 'bg-[#86868B]';
    };
    var AdminCreateCard = function AdminCreateCard(_ref) {
      var icon = _ref.icon,
        title = _ref.title,
        subtitle = _ref.subtitle,
        status = _ref.status,
        onClick = _ref.onClick;
      return /*#__PURE__*/React.createElement("button", {
        type: "button",
        onClick: onClick,
        className: "w-full min-h-[82px] rounded-xl border border-[#86868B]/60 bg-white hover:bg-[#F5F5F7]/45 px-6 py-4 flex items-center gap-5 text-left transition-all active:scale-[0.995]"
      }, /*#__PURE__*/React.createElement("span", {
        className: "w-11 h-11 rounded-xl bg-[#F5F5F7] text-[#1D1D1F] flex items-center justify-center text-xl flex-shrink-0"
      }, icon), /*#__PURE__*/React.createElement("span", {
        className: "min-w-0 flex-1"
      }, /*#__PURE__*/React.createElement("span", {
        className: "block text-[17px] font-semibold text-[#1D1D1F]"
      }, title), subtitle && /*#__PURE__*/React.createElement("span", {
        className: "block mt-1 text-xs text-[#86868B] truncate"
      }, subtitle)), status && /*#__PURE__*/React.createElement("span", {
        className: "ml-3 inline-flex items-center gap-1.5 rounded-full border border-[#E8E8ED] bg-[#F5F5F7]/70 px-2.5 py-1 text-[11px] font-medium text-[#6E6E73] flex-shrink-0"
      }, /*#__PURE__*/React.createElement("span", {
        className: "h-1.5 w-1.5 rounded-full ".concat(getAdminCreateStatusDotClass(status))
      }), /*#__PURE__*/React.createElement("span", null, getStatusText(status))));
    };
    var AdminCreateActionButton = function AdminCreateActionButton(_ref2) {
      var children = _ref2.children,
        onClick = _ref2.onClick;
      return /*#__PURE__*/React.createElement("button", {
        type: "button",
        onClick: onClick,
        className: "inline-flex h-8 items-center justify-center rounded-full bg-[#0071E3] px-4 text-[12px] font-semibold text-white shadow-[0_1px_2px_rgba(0,113,227,0.18)] hover:bg-[#0066CC] active:scale-[0.98] transition-all"
      }, /*#__PURE__*/React.createElement("span", null, children));
    };
    var AdminCreateExpandButton = function AdminCreateExpandButton(_ref3) {
      var type = _ref3.type,
        expanded = _ref3.expanded,
        total = _ref3.total;
      return /*#__PURE__*/React.createElement("div", {
        className: "mt-5 flex justify-center"
      }, /*#__PURE__*/React.createElement("button", {
        type: "button",
        onClick: function onClick() {
          return setExpandedAdminCreateLists(function (prev) {
            return _objectSpread(_objectSpread({}, prev), {}, _defineProperty({}, type, !prev[type]));
          });
        },
        className: "inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-[13px] font-medium text-[#0066CC] hover:bg-[#F5F5F7] active:scale-[0.98] transition-all"
      }, /*#__PURE__*/React.createElement("span", null, expanded ? '折叠' : "\u5C55\u5F00\u5168\u90E8 ".concat(total, " \u9879")), /*#__PURE__*/React.createElement("svg", {
        className: "w-3.5 h-3.5 transition-transform ".concat(expanded ? 'rotate-180' : ''),
        fill: "none",
        stroke: "currentColor",
        strokeWidth: "2.2",
        viewBox: "0 0 24 24"
      }, /*#__PURE__*/React.createElement("path", {
        strokeLinecap: "round",
        strokeLinejoin: "round",
        d: "M19 9l-7 7-7-7"
      }))));
    };
    var specialCreateType = versionSpecialWizardSpecialType || "专项";
    var isMeetingCreateType = isMeetingRecordType(specialCreateType);
    var isStepSpecialCreateType = isStepSpecialType(specialCreateType);
    var stepSpecialClass = specialDetailFields.step_special_class || '\u4E8B\u52A1\u7C7B\u4E13\u9879';
    var isDemandStepSpecialCreate = isStepSpecialCreateType && stepSpecialClass === '\u9700\u6C42\u7C7B\u4E13\u9879';
    var specialFormMeta = isMeetingCreateType ? {
      nameLabel: "会议主题 *",
      descLabel: "会议背景",
      partyLabel: "参会人",
      statusLabel: "会议状态",
      startLabel: "会议时间",
      endLabel: "后续截止时间"
    } : specialCreateType === "事务沟通" ? {
      nameLabel: "沟通专项名 *",
      descLabel: "沟通背景",
      partyLabel: "沟通对象/关联方",
      statusLabel: "当前状态",
      startLabel: "开始时间",
      endLabel: "截止时间"
    } : isStepSpecialCreateType ? {
      nameLabel: "分步事务名称 *",
      descLabel: "分步事务相关描述",
      partyLabel: "",
      statusLabel: "当前状态",
      startLabel: "开始时间",
      endLabel: "截止时间"
    } : {
      nameLabel: "专项名 *",
      descLabel: "专项描述",
      partyLabel: "关联方/系统",
      statusLabel: "当前状态",
      startLabel: "开始时间",
      endLabel: "结束时间"
    };
    var specialExtraInput = function specialExtraInput(label, key, type) {
      return /*#__PURE__*/React.createElement(FloatingInput, {
        key: key,
        type: type || "text",
        label: label,
        value: specialDetailFields[key] || "",
        onChange: function onChange(e) {
          return setSpecialDetailField(key, e.target.value);
        }
      });
    };
    var specialRichTextEditor = function specialRichTextEditor(label, key, minHeight) {
      var value = key === '__description' ? specialDescInput : specialDetailFields[key] || '';
      var setValue = function setValue(nextValue) {
        if (key === '__description') setSpecialDescInput(nextValue); else setSpecialDetailField(key, nextValue);
      };
      var editorId = 'meeting-rich-editor-' + key;
      var editorProps = {
        id: editorId,
        contentEditable: true,
        suppressContentEditableWarning: true,
        onPaste: handleRichTextPaste,
        onFocus: function onFocus(e) { richTextFocusedRef.current[editorId] = true; richTextDraftRef.current[editorId] = e.currentTarget.innerHTML || value || ''; },
        onCompositionStart: function onCompositionStart() { richTextComposingRef.current[editorId] = true; },
        onCompositionEnd: function onCompositionEnd(e) { richTextComposingRef.current[editorId] = false; richTextDraftRef.current[editorId] = e.currentTarget.innerHTML || ''; normalizeRichTextImages(e.currentTarget); richTextDraftRef.current[editorId] = e.currentTarget.innerHTML || ''; },
        onInput: function onInput(e) { richTextDraftRef.current[editorId] = e.currentTarget.innerHTML || ''; if (richTextComposingRef.current[editorId] || e.nativeEvent && e.nativeEvent.isComposing) return; normalizeRichTextImages(e.currentTarget); richTextDraftRef.current[editorId] = e.currentTarget.innerHTML || ''; },
        onBlur: function onBlur(e) { richTextFocusedRef.current[editorId] = false; richTextComposingRef.current[editorId] = false; normalizeRichTextImages(e.currentTarget); richTextDraftRef.current[editorId] = e.currentTarget.innerHTML || ''; setValue(e.currentTarget.innerHTML); },
        className: "meeting-rich-editor px-4 py-3 text-[14px] leading-[1.7] text-[#1D1D1F] outline-none",
        style: { minHeight: minHeight || 150 }
      };
      if (!richTextFocusedRef.current[editorId]) { richTextDraftRef.current[editorId] = value || richTextDraftRef.current[editorId] || ''; editorProps.dangerouslySetInnerHTML = { __html: value || '' }; }
      return /*#__PURE__*/React.createElement("div", {
        key: key,
        className: "rounded-2xl border border-[#D2D2D7] bg-white overflow-hidden focus-within:border-[#0071E3] transition-colors"
      }, /*#__PURE__*/React.createElement("div", {
        className: "flex items-center justify-between border-b border-[#E8E8ED] bg-[#F5F5F7]/70 px-4 py-2"
      }, /*#__PURE__*/React.createElement("span", {
        className: "text-[11px] font-semibold tracking-wider uppercase text-[#86868B]"
      }, label), /*#__PURE__*/React.createElement("span", {
        className: "text-[11px] text-[#86868B]"
      }, "\u652F\u6301\u622A\u56FE")), /*#__PURE__*/React.createElement("div", editorProps));
    }; var specialExtraTextarea = function specialExtraTextarea(label, key, rows) {
      return /*#__PURE__*/React.createElement(FloatingTextarea, {
        key: key,
        label: label,
        value: specialDetailFields[key] || "",
        onChange: function onChange(e) {
          return setSpecialDetailField(key, e.target.value);
        },
        rows: rows || 3
      });
    };
    var certificateItems = Array.isArray(specialDetailFields.certificate_items) ? specialDetailFields.certificate_items : [];
    var updateCertificateItem = function updateCertificateItem(idx, key, value) {
      setSpecialDetailFields(function (prev) {
        var items = Array.isArray(prev.certificate_items) ? prev.certificate_items.slice() : [];
        items[idx] = _objectSpread(_objectSpread({}, items[idx] || {}), {}, _defineProperty({}, key, value));
        return _objectSpread(_objectSpread({}, prev), {}, { certificate_items: items });
      });
    };
    var addCertificateItem = function addCertificateItem() {
      setSpecialDetailFields(function (prev) {
        var items = Array.isArray(prev.certificate_items) ? prev.certificate_items.slice() : [];
        items.push({ id: String(Date.now()), name: '', contact: '', deadline_time: '', finish_time: '', update_time: new Date().toISOString().split('T')[0], update_content: '', logs: [] });
        return _objectSpread(_objectSpread({}, prev), {}, { certificate_items: items });
      });
    };
    var removeCertificateItem = function removeCertificateItem(idx) {
      setSpecialDetailFields(function (prev) {
        var items = Array.isArray(prev.certificate_items) ? prev.certificate_items.slice() : [];
        items.splice(idx, 1);
        return _objectSpread(_objectSpread({}, prev), {}, { certificate_items: items });
      });
    };
    var demandBugLinkOptions = (items || []).filter(function (row) {
      return row && isDemandCategory(row.tags);
    }).sort(function (a, b) {
      return new Date(b.updated_at || b.created_at || 0) - new Date(a.updated_at || a.created_at || 0);
    });
    var getDemandBugLabel = function getDemandBugLabel(item) {
      var fields = item && item.demand_fields || {};
      return fields.record_type || fields.demand_type || (item && item.tags) || '需求';
    };
    var toggleStepSpecialLinkedDemand = function toggleStepSpecialLinkedDemand(demandId) {
      setSpecialDetailFields(function (prev) {
        var linkedIds = Array.isArray(prev.linked_demand_ids) ? prev.linked_demand_ids.slice() : [];
        var nextLinkedIds = linkedIds.includes(demandId) ? linkedIds.filter(function (id) { return id !== demandId; }) : [].concat(_toConsumableArray(linkedIds), [demandId]);
        return _objectSpread(_objectSpread({}, prev), {}, { step_special_class: '\u9700\u6C42\u7C7B\u4E13\u9879', linked_demand_ids: nextLinkedIds });
      });
    };
    var renderStepSpecialDemandSelector = function renderStepSpecialDemandSelector() {
      var linkedIds = Array.isArray(specialDetailFields.linked_demand_ids) ? specialDetailFields.linked_demand_ids : [];
      return /*#__PURE__*/React.createElement("section", { className: "rounded-2xl border border-[#E8E8ED] bg-[#F5F5F7]/35 p-5 space-y-4" }, /*#__PURE__*/React.createElement("div", { className: "flex items-center justify-between gap-3" }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("h3", { className: "text-[18px] font-bold tracking-tight text-[#1D1D1F]" }, "\u9009\u62E9\u5DF2\u521B\u5EFA\u9700\u6C42"), /*#__PURE__*/React.createElement("p", { className: "mt-1 text-xs text-[#86868B]" }, "\u52FE\u9009\u540E\uFF0C\u8FD9\u4E9B\u9700\u6C42/Bug\u4F1A\u5F52\u5165\u5F53\u524D\u9700\u6C42\u7C7B\u4E13\u9879\u3002")), /*#__PURE__*/React.createElement("span", { className: "rounded-full bg-white border border-[#E8E8ED] px-2.5 py-1 text-[11px] text-[#86868B] flex-shrink-0" }, "\u5DF2\u9009 ", linkedIds.length)), demandBugLinkOptions.length > 0 ? /*#__PURE__*/React.createElement("div", { className: "grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[520px] overflow-y-auto pr-1" }, demandBugLinkOptions.map(function (demand) {
        var selected = linkedIds.includes(demand.id);
        var fields = demand.demand_fields || {};
        return /*#__PURE__*/React.createElement("button", { key: demand.id, type: "button", onClick: function onClick() { return toggleStepSpecialLinkedDemand(demand.id); }, className: "min-h-[72px] rounded-xl border px-4 py-3 flex items-center gap-3 text-left transition-all ".concat(selected ? "bg-white border-[#0071E3]/55 shadow-[0_6px_20px_rgba(0,113,227,0.08)]" : "bg-white/70 border-[#E8E8ED] hover:bg-white hover:border-[#0071E3]/45") }, /*#__PURE__*/React.createElement("span", { className: "w-5 h-5 rounded-full border flex items-center justify-center text-[11px] flex-shrink-0 ".concat(selected ? "bg-[#0071E3] border-[#0071E3] text-white" : "border-[#D2D2D7] text-transparent") }, "\u2713"), /*#__PURE__*/React.createElement("span", { className: "min-w-0 flex-1" }, /*#__PURE__*/React.createElement("span", { className: "block text-sm font-semibold text-[#1D1D1F] truncate" }, demand.title || "\u672A\u547D\u540D\u9700\u6C42"), /*#__PURE__*/React.createElement("span", { className: "block mt-1 text-[11px] text-[#86868B] truncate" }, getDemandBugLabel(demand), " \u00B7 ", fields.priority || "-", " \u00B7 ", getStatusText(demand.status || fields.status))), /*#__PURE__*/React.createElement("span", { className: "text-[11px] text-[#86868B] flex-shrink-0" }, demand.tags || fields.system || ""));
      })) : /*#__PURE__*/React.createElement("div", { className: "rounded-2xl border border-dashed border-[#D2D2D7] bg-white/70 px-4 py-10 text-center text-sm text-[#86868B]" }, "\u6682\u65E0\u53EF\u9009\u9700\u6C42/Bug"));
    };
    var toggleCertificateLinkedDemand = function toggleCertificateLinkedDemand(idx, demandId) {
      setSpecialDetailFields(function (prev) {
        var certItems = Array.isArray(prev.certificate_items) ? prev.certificate_items.slice() : [];
        var current = _objectSpread({}, certItems[idx] || {});
        var linkedIds = Array.isArray(current.linked_demand_ids) ? current.linked_demand_ids.slice() : [];
        current.linked_demand_ids = linkedIds.includes(demandId) ? linkedIds.filter(function (id) { return id !== demandId; }) : [].concat(_toConsumableArray(linkedIds), [demandId]);
        certItems[idx] = current;
        return _objectSpread(_objectSpread({}, prev), {}, { certificate_items: certItems });
      });
    };
    var renderCertificateDemandLinksEditor = function renderCertificateDemandLinksEditor(item, idx) {
      var linkedIds = Array.isArray(item.linked_demand_ids) ? item.linked_demand_ids : [];
      var queryKey = item.id || String(idx);
      var query = certificateDemandQueries[queryKey] || '';
      var keyword = String(query || '').trim().toLowerCase();
      var selectedDemandItems = linkedIds.map(function (id) {
        return demandBugLinkOptions.find(function (demand) { return demand.id === id; });
      }).filter(Boolean);
      var matchedOptions = keyword ? demandBugLinkOptions.filter(function (demand) {
        if (linkedIds.includes(demand.id)) return false;
        var fields = demand.demand_fields || {};
        var haystack = [demand.title, demand.current_log, getDemandBugLabel(demand), fields.priority, fields.status, fields.business_side, demand.tags].filter(Boolean).join(' ').toLowerCase();
        return haystack.indexOf(keyword) >= 0;
      }).slice(0, 8) : [];
      var setLinkQuery = function setLinkQuery(value) {
        setCertificateDemandQueries(function (prev) {
          return _objectSpread(_objectSpread({}, prev), {}, _defineProperty({}, queryKey, value));
        });
      };
      var selectDemand = function selectDemand(demandId) {
        toggleCertificateLinkedDemand(idx, demandId);
        setLinkQuery('');
      };
      return /*#__PURE__*/React.createElement("section", {
        className: "rounded-2xl border border-[#E8E8ED] bg-[#F5F5F7]/45 p-4 space-y-3"
      }, /*#__PURE__*/React.createElement("div", {
        className: "flex items-center justify-between gap-3"
      }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("h4", {
        className: "text-[13px] font-semibold text-[#1D1D1F]"
      }, "关联需求/Bug"), /*#__PURE__*/React.createElement("p", {
        className: "mt-1 text-[11px] text-[#86868B]"
      }, "输入关键词模糊匹配，点击后添加到当前事项。")), linkedIds.length > 0 && /*#__PURE__*/React.createElement("span", {
        className: "rounded-full border border-[#D2D2D7] bg-white px-2.5 py-1 text-[11px] text-[#86868B]"
      }, "已选 ", linkedIds.length)), /*#__PURE__*/React.createElement("div", {
        className: "relative"
      }, /*#__PURE__*/React.createElement("input", {
        value: query,
        onChange: function onChange(e) { return setLinkQuery(e.target.value); },
        onKeyDown: function onKeyDown(e) {
          if (e.key === 'Enter' && matchedOptions.length > 0) {
            e.preventDefault();
            selectDemand(matchedOptions[0].id);
          }
        },
        placeholder: "输入需求/Bug标题、描述或关联方进行搜索",
        className: "h-10 w-full rounded-xl border border-[#D2D2D7] bg-white px-3 text-[13px] text-[#1D1D1F] outline-none transition-colors placeholder:text-[#C7C7CC] focus:border-[#0071E3]"
      }), keyword && /*#__PURE__*/React.createElement("div", {
        className: "absolute left-0 right-0 top-[46px] z-40 max-h-[240px] overflow-y-auto rounded-xl border border-[#D2D2D7] bg-white p-2 shadow-[0_14px_36px_rgba(0,0,0,0.10)]"
      }, matchedOptions.length > 0 ? matchedOptions.map(function (demand) {
        return /*#__PURE__*/React.createElement("button", {
          key: demand.id,
          type: "button",
          onMouseDown: function onMouseDown(e) {
            e.preventDefault();
            selectDemand(demand.id);
          },
          className: "w-full rounded-lg px-3 py-2.5 text-left hover:bg-[#F5F5F7] transition-colors"
        }, /*#__PURE__*/React.createElement("div", {
          className: "flex items-center gap-2"
        }, /*#__PURE__*/React.createElement("span", {
          className: "shrink-0 rounded-full border border-[#E8E8ED] bg-[#F5F5F7] px-2 py-0.5 text-[10px] text-[#6E6E73]"
        }, getDemandBugLabel(demand)), /*#__PURE__*/React.createElement("span", {
          className: "min-w-0 flex-1 truncate text-[13px] font-medium text-[#1D1D1F]"
        }, demand.title || "未命名需求")), /*#__PURE__*/React.createElement("div", {
          className: "mt-1 truncate text-[11px] text-[#86868B]"
        }, demand.current_log || "暂无描述"));
      }) : /*#__PURE__*/React.createElement("div", {
        className: "px-3 py-4 text-center text-[12px] text-[#86868B]"
      }, "没有匹配到需求/Bug"))), selectedDemandItems.length > 0 && /*#__PURE__*/React.createElement("div", {
        className: "flex flex-wrap gap-2 pt-1"
      }, selectedDemandItems.map(function (demand) {
        return /*#__PURE__*/React.createElement("span", {
          key: demand.id,
          className: "inline-flex max-w-full items-center gap-2 rounded-full border border-[#D2D2D7] bg-white px-3 py-1.5 text-[12px] text-[#1D1D1F]"
        }, /*#__PURE__*/React.createElement("span", {
          className: "shrink-0 rounded-full bg-[#F5F5F7] px-1.5 py-0.5 text-[10px] text-[#86868B]"
        }, getDemandBugLabel(demand)), /*#__PURE__*/React.createElement("span", {
          className: "max-w-[280px] truncate"
        }, demand.title || "未命名需求"), /*#__PURE__*/React.createElement("button", {
          type: "button",
          onClick: function onClick() { return toggleCertificateLinkedDemand(idx, demand.id); },
          className: "text-[#86868B] hover:text-[#D70015]"
        }, "×"));
      })));
    };
    var renderCertificateItemsEditor = function renderCertificateItemsEditor() {
      var visibleItems = certificateItems.length > 0 ? certificateItems : [{ id: 'draft-0', name: '', contact: '', update_time: new Date().toISOString().split('T')[0], update_content: '', logs: [], linked_demand_ids: [] }];
      return /*#__PURE__*/React.createElement("section", { className: "rounded-2xl border border-[#E8E8ED] bg-[#F5F5F7]/35 p-5 space-y-4" }, /*#__PURE__*/React.createElement("div", { className: "flex items-center justify-between gap-3" }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("h3", { className: "text-[18px] font-bold tracking-tight text-[#1D1D1F]" }, "\u5177\u4F53\u4E8B\u9879\u62C6\u5206"), /*#__PURE__*/React.createElement("p", { className: "mt-1 text-xs text-[#86868B]" }, "\u6BCF\u4E2A\u4E8B\u9879\u5305\u542B\u4E8B\u9879\u540D\u79F0\u3001\u5BF9\u63A5\u4EBA\u3001\u622A\u6B62\u65F6\u95F4\u3001\u5B8C\u6210\u65F6\u95F4\u4E0E\u66F4\u65B0\u5185\u5BB9\u3002")), /*#__PURE__*/React.createElement("button", { type: "button", onClick: addCertificateItem, className: "shrink-0 rounded-full bg-[#0071E3] px-4 py-2 text-[12px] font-semibold text-white hover:bg-[#0066CC] transition-colors" }, "\u65B0\u589E\u4E8B\u9879")), visibleItems.map(function (item, idx) {
        if (certificateItems.length === 0 && idx === 0 && item.id === 'draft-0') {
          setTimeout(function () { if ((specialDetailFields.certificate_items || []).length === 0) addCertificateItem(); }, 0);
        }
        return /*#__PURE__*/React.createElement("div", { key: item.id || idx, className: "rounded-2xl border border-[#E8E8ED] bg-white p-4 space-y-4" }, /*#__PURE__*/React.createElement("div", { className: "flex items-center justify-between" }, /*#__PURE__*/React.createElement("div", { className: "text-[13px] font-semibold text-[#1D1D1F]" }, "\u4E8B\u9879 ", idx + 1), certificateItems.length > 1 && /*#__PURE__*/React.createElement("button", { type: "button", onClick: function onClick() { return removeCertificateItem(idx); }, className: "text-[12px] text-[#86868B] hover:text-[#D70015]" }, "\u5220\u9664")), /*#__PURE__*/React.createElement("div", { className: "grid grid-cols-1 sm:grid-cols-2 gap-4" }, /*#__PURE__*/React.createElement(FloatingInput, { label: "\u4E8B\u9879\u540D\u79F0", value: item.name || '', onChange: function onChange(e) { return updateCertificateItem(idx, 'name', e.target.value); } }), /*#__PURE__*/React.createElement(FloatingInput, { label: "\u5BF9\u63A5\u4EBA", value: item.contact || '', onChange: function onChange(e) { return updateCertificateItem(idx, 'contact', e.target.value); } }), /*#__PURE__*/React.createElement(FloatingInput, { type: "date", label: "\u622A\u6B62\u65F6\u95F4", value: item.deadline_time || '', onChange: function onChange(e) { return updateCertificateItem(idx, 'deadline_time', e.target.value); } }), /*#__PURE__*/React.createElement(FloatingInput, { type: "date", label: "\u5B8C\u6210\u65F6\u95F4", value: item.finish_time || '', onChange: function onChange(e) { return updateCertificateItem(idx, 'finish_time', e.target.value); } }), /*#__PURE__*/React.createElement(FloatingInput, { type: "date", label: "\u66F4\u65B0\u65F6\u95F4", value: item.update_time || new Date().toISOString().split('T')[0], onChange: function onChange(e) { return updateCertificateItem(idx, 'update_time', e.target.value); } })), /*#__PURE__*/React.createElement(FloatingTextarea, { label: "\u66F4\u65B0\u5185\u5BB9", value: item.update_content || '', onChange: function onChange(e) { return updateCertificateItem(idx, 'update_content', e.target.value); }, rows: 3 }), isDemandStepSpecialCreate ? renderCertificateDemandLinksEditor(item, idx) : null);
      }));
    };
    var currentMeetingType = MEETING_TYPE_OPTIONS.includes(specialDetailFields.meeting_type) ? specialDetailFields.meeting_type : '\u4E8B\u52A1\u6C9F\u901A';
    var applyProductWeeklyMeetingToSpecialForm = function applyProductWeeklyMeetingToSpecialForm(dateValue) {
      var generated = buildProductWeeklyMeetingDraft(dateValue || specialStartDateInput || new Date().toISOString().split('T')[0]);
      setSpecialNameInput(generated.title);
      setSpecialDescInput('\u5DF2\u6839\u636E\u8FC7\u53BB 7 \u5929\u7684\u7248\u672C\u4E0E\u9700\u6C42\u6570\u636E\u81EA\u52A8\u751F\u6210\u4EA7\u54C1\u5468\u4F1A\u6C47\u62A5\u8349\u7A3F\u3002');
      richTextDraftRef.current['meeting-rich-editor-meeting_minutes'] = generated.reportHtml;
      setSpecialDetailFields(function (prev) {
        return _objectSpread(_objectSpread({}, prev || {}), {}, {
          meeting_type: '\u4EA7\u54C1\u5468\u4F1A',
          meeting_minutes: generated.reportHtml,
          product_weekly_generated: true,
          product_weekly_auto_title: generated.title,
          product_weekly_range_start: generated.rangeStart,
          product_weekly_range_end: generated.rangeEnd,
          product_weekly_launched_count: generated.launchedCount,
          product_weekly_started_count: generated.startedCount
        });
      });
    };
    var handleMeetingTypeChange = function handleMeetingTypeChange(nextType) {
      if (nextType === '\u4EA7\u54C1\u5468\u4F1A') {
        applyProductWeeklyMeetingToSpecialForm(specialStartDateInput);
        return;
      }
      if (specialDetailFields.product_weekly_generated) {
        if (specialNameInput === specialDetailFields.product_weekly_auto_title) setSpecialNameInput('');
        setSpecialDescInput('');
        richTextDraftRef.current['meeting-rich-editor-meeting_minutes'] = '';
      }
      setSpecialDetailFields(function (prev) {
        var next = _objectSpread(_objectSpread({}, prev || {}), {}, { meeting_type: nextType });
        if (next.product_weekly_generated) {
          next.meeting_minutes = '';
          delete next.product_weekly_generated;
          delete next.product_weekly_auto_title;
          delete next.product_weekly_range_start;
          delete next.product_weekly_range_end;
          delete next.product_weekly_launched_count;
          delete next.product_weekly_started_count;
        }
        return next;
      });
    };
    var handleMeetingStartDateChange = function handleMeetingStartDateChange(nextDate) {
      setSpecialStartDateInput(nextDate);
      if (currentMeetingType === '\u4EA7\u54C1\u5468\u4F1A') applyProductWeeklyMeetingToSpecialForm(nextDate);
    };
    var renderSpecialTypedFields = function renderSpecialTypedFields() {
      if (isStepSpecialCreateType) {
        return isDemandStepSpecialCreate ? renderStepSpecialDemandSelector() : renderCertificateItemsEditor();
      }
      if (specialCreateType === "事务沟通") {
        return /*#__PURE__*/React.createElement(React.Fragment, null, specialExtraTextarea("当前结论", "current_conclusion", 3), specialExtraTextarea("待确认事项", "pending_confirm", 3));
      }
      if (isMeetingCreateType) {
        return /*#__PURE__*/React.createElement(React.Fragment, null, specialRichTextEditor("会议内容 / 纪要", "meeting_minutes", 220), specialRichTextEditor("会议结论", "meeting_conclusion", 150), specialRichTextEditor("后续待办事项", "follow_up_todos", 150));
      }
      return null;
    };
    var specialSubmitLabel = isMeetingCreateType ? editingAdminSpecialName ? meetingMinutesEditMode ? "确认保存会议纪要" : "确认保存会议信息" : "确认创建会议" : editingAdminSpecialName ? "确认保存专项" : "确认创建专项";
    if (adminCreateMode === 'special') {
      var specialFormChildren = [];
      if (!editingAdminSpecialName) {
        specialFormChildren.push( /*#__PURE__*/React.createElement("div", {
          key: "summary",
          className: "mt-5 rounded-[14px] border border-[#D2D2D7] bg-[#F5F5F7] px-8 py-5 flex items-center justify-between gap-6"
        }, /*#__PURE__*/React.createElement("div", {
          className: "text-[17px] leading-relaxed text-[#1D1D1F]"
        }, "正在创建 ", /*#__PURE__*/React.createElement("span", {
          className: "font-semibold"
        }, isMeetingCreateType ? currentMeetingType : versionSpecialWizardSpecialType || specialCreateType || "专项"), " ", isMeetingCreateType ? "会议" : "专项"), /*#__PURE__*/React.createElement("button", {
          type: "button",
          onClick: function onClick() {
            persistMeetingBeforeLeave();
            resetSpecialCreateForm();
            setAdminCreateMode(null);
            setSelectedInputCategory(isMeetingCreateType ? "__affairMeetingWizard" : "__versionSpecialWizard");
            setVersionSpecialWizardLoading(false);
            setVersionSpecialWizardFormReady(false);
          },
          className: "shrink-0 rounded-full bg-[#0071E3] px-6 py-2.5 text-[14px] font-semibold text-white hover:bg-[#0066CC] transition-colors"
        }, "返回修改")));
      }
      specialFormChildren.push( /*#__PURE__*/React.createElement("section", {
        key: "fields",
        className: "rounded-2xl border border-[#E8E8ED] bg-white p-6 space-y-6"
      }, isMeetingCreateType && !meetingMinutesEditMode && /*#__PURE__*/React.createElement("div", {
        className: "floating-select-field"
      }, /*#__PURE__*/React.createElement("span", {
        className: "floating-select-label"
      }, "\u4F1A\u8BAE\u7C7B\u578B"), /*#__PURE__*/React.createElement("select", {
        value: currentMeetingType,
        onChange: function onChange(e) { return handleMeetingTypeChange(e.target.value); },
        className: "floating-select-control"
      }, MEETING_TYPE_OPTIONS.map(function (type) { return /*#__PURE__*/React.createElement("option", { key: type, value: type }, type); }))), !meetingMinutesEditMode && /*#__PURE__*/React.createElement(FloatingInput, {
        label: specialFormMeta.nameLabel,
        value: specialNameInput,
        onChange: function onChange(e) { return setSpecialNameInput(e.target.value); },
        required: true
      }), isMeetingCreateType && currentMeetingType === '\u4EA7\u54C1\u5468\u4F1A' && !meetingMinutesEditMode && /*#__PURE__*/React.createElement("div", {
        className: "flex items-center justify-between gap-4 rounded-2xl border border-[#BBDFFF] bg-[#EEF6FF] px-4 py-3 text-[12px] text-[#0066CC]"
      }, /*#__PURE__*/React.createElement("span", null, "AI \u5DF2\u67E5\u8BE2 ", specialDetailFields.product_weekly_range_start || "-", " \u81F3 ", specialDetailFields.product_weekly_range_end || "-", "\uFF1A", specialDetailFields.product_weekly_launched_count || 0, " \u9879\u4E0A\u7EBF\uFF0C", specialDetailFields.product_weekly_started_count || 0, " \u9879\u542F\u52A8/\u5F00\u53D1"), /*#__PURE__*/React.createElement("button", {
        type: "button",
        onClick: function onClick() { return applyProductWeeklyMeetingToSpecialForm(specialStartDateInput); },
        className: "shrink-0 font-semibold hover:underline"
      }, "\u91CD\u65B0\u67E5\u8BE2")), isMeetingCreateType && !meetingMinutesEditMode && /*#__PURE__*/React.createElement(FloatingTagInput, {
        label: specialFormMeta.partyLabel || "参会人",
        tags: specialPartyInput,
        setTags: setSpecialPartyInput,
        inputValue: specialPartyQuery,
        setInputValue: setSpecialPartyQuery,
        onKeyDown: function onKeyDown(e) {
          if (e.nativeEvent && e.nativeEvent.isComposing) return;
          if (e.key !== 'Enter') return;
          e.preventDefault();
          var value = String(specialPartyQuery || '').trim();
          if (!value) return;
          setSpecialPartyInput(function (prev) {
            return Array.from(new Set([].concat(_toConsumableArray(prev || []), [value])));
          });
          setSpecialPartyQuery('');
        }
      }), isMeetingCreateType ? !meetingMinutesEditMode && specialRichTextEditor(specialFormMeta.descLabel, "__description", 150) : /*#__PURE__*/React.createElement(FloatingTextarea, {
        label: specialFormMeta.descLabel,
        value: specialDescInput,
        onChange: function onChange(e) { return setSpecialDescInput(e.target.value); },
        rows: 4
      }), renderSpecialTypedFields(), !isStepSpecialCreateType && !isMeetingCreateType && /*#__PURE__*/React.createElement(FloatingTagInput, {
        label: specialFormMeta.partyLabel,
        tags: specialPartyInput,
        setTags: setSpecialPartyInput,
        inputValue: specialPartyQuery,
        setInputValue: setSpecialPartyQuery
      }), !meetingMinutesEditMode && /*#__PURE__*/React.createElement("div", {
        className: "special-schedule-row grid grid-cols-1 sm:grid-cols-3 gap-5"
      }, !isMeetingCreateType && /*#__PURE__*/React.createElement("div", {
        className: "floating-select-field"
      }, /*#__PURE__*/React.createElement("span", {
        className: "floating-select-label"
      }, specialFormMeta.statusLabel), /*#__PURE__*/React.createElement("select", {
        value: specialStatusInput,
        onChange: function onChange(e) { return setSpecialStatusInput(e.target.value); },
        className: "floating-select-control"
      }, /*#__PURE__*/React.createElement("option", { value: "等待处理" }, "待开始"), /*#__PURE__*/React.createElement("option", { value: "处理中" }, "进行中"), /*#__PURE__*/React.createElement("option", { value: "处理完毕" }, "已完成"), /*#__PURE__*/React.createElement("option", { value: "取消" }, "已取消"))), /*#__PURE__*/React.createElement(FloatingInput, {
        type: "date",
        label: isMeetingCreateType ? "会议日期" : specialFormMeta.startLabel,
        value: specialStartDateInput,
        onChange: function onChange(e) { return isMeetingCreateType ? handleMeetingStartDateChange(e.target.value) : setSpecialStartDateInput(e.target.value); }
      }), isMeetingCreateType ? /*#__PURE__*/React.createElement(FloatingInput, {
        type: "time",
        label: "开始时间",
        value: meetingStartTimeInput,
        onChange: function onChange(e) { return setMeetingStartTimeInput(e.target.value); }
      }) : /*#__PURE__*/React.createElement(FloatingInput, {
        type: "date",
        label: specialFormMeta.endLabel,
        value: specialEndDateInput,
        onChange: function onChange(e) { return setSpecialEndDateInput(e.target.value); }
      }), isMeetingCreateType && /*#__PURE__*/React.createElement(FloatingInput, {
        type: "time",
        label: "结束时间",
        value: meetingEndTimeInput,
        onChange: function onChange(e) { return setMeetingEndTimeInput(e.target.value); }
      }))));
      specialFormChildren.push( /*#__PURE__*/React.createElement("section", {
        key: "attachments",
        className: "rounded-2xl border border-[#E8E8ED] bg-white p-6 space-y-4"
      }, /*#__PURE__*/React.createElement("div", {
        onClick: function onClick() { return document.getElementById('special-file-upload-input').click(); },
        onDragOver: function onDragOver(e) { e.preventDefault(); e.stopPropagation(); },
        onDrop: function onDrop(e) { e.preventDefault(); e.stopPropagation(); appendSpecialAttachmentFiles(e.dataTransfer.files || []); },
        className: "floating-upload-field " + (specialAttachmentsInput.length > 0 ? "has-value " : "") + "cursor-pointer"
      }, /*#__PURE__*/React.createElement("span", { className: "floating-upload-label" }, "附件"), /*#__PURE__*/React.createElement("div", { className: "upload-dropzone-inner p-6 flex flex-col items-center justify-center gap-2" }, /*#__PURE__*/React.createElement("input", {
        id: "special-file-upload-input",
        type: "file",
        multiple: true,
        className: "hidden",
        onChange: function onChange(e) { appendSpecialAttachmentFiles(e.target.files || []); e.target.value = ''; }
      }), /*#__PURE__*/React.createElement("span", {
        className: "text-xs text-[#1D1D1F] font-medium"
      }, "点击或拖拽文件至此上传"))), specialAttachmentsInput.length > 0 && /*#__PURE__*/React.createElement("div", {
        className: "grid grid-cols-1 sm:grid-cols-2 gap-3"
      }, specialAttachmentsInput.map(function (file, idx) {
        return /*#__PURE__*/React.createElement("div", {
          key: idx,
          className: "flex items-center justify-between p-3 bg-[#F5F5F7]/80 border border-[#E8E8ED]/60 rounded-xl"
        }, /*#__PURE__*/React.createElement("button", {
          type: "button",
          onClick: function onClick() { return setPreviewingFile(file); },
          className: "text-xs font-medium text-[#1D1D1F] truncate text-left"
        }, file.name), /*#__PURE__*/React.createElement("button", {
          type: "button",
          onClick: function onClick() { return setSpecialAttachmentsInput(specialAttachmentsInput.filter(function (_, i) { return i !== idx; })); },
          className: "ml-2 text-[#86868B] hover:text-[#1D1D1F]"
        }, "?"));
      }))));
      if (!isMeetingCreateType && !isStepSpecialCreateType) {
        specialFormChildren.push( /*#__PURE__*/React.createElement("section", {
          key: "affairs",
          className: "rounded-2xl border border-[#E8E8ED] bg-[#F5F5F7]/35 p-6"
        }, /*#__PURE__*/React.createElement("div", {
          className: "flex items-start justify-between gap-4 mb-5"
        }, /*#__PURE__*/React.createElement("h3", {
          className: "text-[18px] font-bold tracking-tight text-[#1D1D1F]"
        }, "选择具体事务"), /*#__PURE__*/React.createElement("span", {
          className: "rounded-full bg-white border border-[#E8E8ED] px-2.5 py-1 text-[11px] text-[#86868B] flex-shrink-0"
        }, "\u5df2\u9009 ", selectedSpecialAffairIds.length)), /*#__PURE__*/React.createElement("div", {
          className: "space-y-2 max-h-[520px] overflow-y-auto pr-1"
        }, activeAdminItems.length > 0 ? activeAdminItems.map(function (item) {
          var selected = selectedSpecialAffairIds.includes(item.id);
          return /*#__PURE__*/React.createElement("button", {
            key: item.id,
            type: "button",
            onClick: function onClick() { return toggleSelectedValue(item.id, selectedSpecialAffairIds, setSelectedSpecialAffairIds); },
            className: "w-full rounded-xl border px-4 py-3 flex items-center gap-3 text-left transition-all ".concat(selected ? 'bg-white border-[#0071E3]/45 shadow-[0_6px_20px_rgba(0,113,227,0.08)]' : 'bg-white/65 border-[#E8E8ED] hover:bg-white')
          }, /*#__PURE__*/React.createElement("span", {
            className: "min-w-0 flex-1"
          }, /*#__PURE__*/React.createElement("span", {
            className: "block text-sm font-semibold text-[#1D1D1F] truncate"
          }, item.title), /*#__PURE__*/React.createElement("span", {
            className: "block mt-1 text-[11px] text-[#86868B] truncate"
          }, item.special || '非专项事务', " · 更新于 ", item.updated_at)), /*#__PURE__*/React.createElement("span", {
            className: "text-[11px] text-[#86868B] flex-shrink-0"
          }, getStatusText(item.status)));
        }) : /*#__PURE__*/React.createElement("div", {
          className: "py-10 text-center text-sm text-[#86868B]"
        }, "暂无可选择事务"))));
      }
      specialFormChildren.push( /*#__PURE__*/React.createElement("div", {
        key: "actions",
        className: "pt-2 flex flex-col items-center justify-center gap-2"
      }, /*#__PURE__*/React.createElement("button", {
        type: "submit",
        className: "apple-form-submit"
      }, specialSubmitLabel), isMeetingCreateType && /*#__PURE__*/React.createElement("button", {
        type: "button",
        onClick: function onClick() { return saveDraftImmediate(buildMeetingDraft()); },
        className: "text-[13px] font-normal text-[#86868B] hover:text-[#0071E3] transition-colors"
      }, activeAdminAffairDraftId ? "更新草稿" : "暂存草稿")));
      return /*#__PURE__*/React.createElement("div", {
        className: "w-full max-w-[1224px] mx-auto px-2 -mt-10 pb-16 animate-scaleUp"
      }, /*#__PURE__*/React.createElement("div", {
        className: "min-h-[72px] pt-2 flex items-center justify-between border-b border-[#D2D2D7] px-2",
        style: { backgroundColor: "rgba(245, 245, 247, 0.4)", boxShadow: "0 0 0 100vmax rgba(245, 245, 247, 0.4)", clipPath: "inset(0 -100vmax)" }
      }, /*#__PURE__*/React.createElement("h1", {
        className: "text-[18px] font-extrabold leading-6 tracking-[-0.015em] text-[#1D1D1F]"
      }, editingAdminSpecialName ? isMeetingCreateType ? meetingMinutesEditMode ? getInputOriginTitle("添加会议纪要") : "编辑会议" : "编辑专项" : getInputOriginTitle(isMeetingCreateType ? "会议" : "版本/专项")), /*#__PURE__*/React.createElement("button", {
        type: "button",
        onClick: function onClick() {
          persistMeetingBeforeLeave();
          if (inputOrigin && meetingMinutesEditMode) {
            resetSpecialCreateForm();
            returnToInputOrigin();
            return;
          }
          if (editReturnSpecialName) {
            var sourceSpecialName = specialNameInput.trim() || editReturnSpecialName;
            var shouldReturnMeeting = meetingMinutesEditMode || isMeetingCreateType;
            resetSpecialCreateForm();
            setSelectedInputCategory(null);
            setAdminCreateMode(null);
            setInputOrigin(null);
            setCurrentTab(shouldReturnMeeting ? 'meeting' : 'admin');
            window.setTimeout(function () { return setActiveSpecialPage(sourceSpecialName); }, 0);
            return;
          }
          resetSpecialCreateForm();
          returnToInputOrigin(function () { return handleSelectCategory(null); });
        },
        className: "rounded-full bg-[#0071E3] px-4 py-1 text-[12px] font-normal text-white hover:bg-[#0066CC] transition-colors"
      }, "\u8fd4\u56de")), /*#__PURE__*/React.createElement("form", {
        onSubmit: handleCreateAdminSpecial,
        className: (editingAdminSpecialName ? "pt-8" : "pt-5") + " pb-10 space-y-8"
      }, specialFormChildren));
    }
    return /*#__PURE__*/React.createElement("div", {
      className: "w-full animate-scaleUp"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex items-center justify-between border-b border-[#D2D2D7] pb-3"
    }, /*#__PURE__*/React.createElement("h1", {
      className: "text-[22px] font-bold tracking-tight text-[#1D1D1F]"
    }, "\u521B\u5EFA\u884C\u653F\u4E8B\u52A1")), /*#__PURE__*/React.createElement("div", {
      className: "pt-14 pb-8"
    }, /*#__PURE__*/React.createElement("h2", {
      className: "text-[36px] font-bold tracking-tight text-[#1D1D1F]"
    }, "\u4F60\u9700\u8981\u521B\u5EFA\u54EA\u79CD\u7C7B\u578B\u7684\u4E8B\u52A1\uFF1F")), /*#__PURE__*/React.createElement("section", {
      className: "mb-16"
    }, /*#__PURE__*/React.createElement("div", {
      className: "mb-5 flex items-center justify-between gap-4"
    }, /*#__PURE__*/React.createElement("h3", {
      className: "text-[24px] font-bold tracking-tight text-[#1D1D1F]"
    }, "\u4E13\u9879"), /*#__PURE__*/React.createElement(AdminCreateActionButton, {
      onClick: function onClick() {
        resetSpecialCreateForm();
        setVersionSpecialWizardType('');
        setVersionSpecialWizardSystem('');
        setVersionSpecialWizardSpecialType('');
        setAdminCreateMode('special');
      }
    }, "\u521B\u5EFA\u65B0\u7684\u4E13\u9879")), /*#__PURE__*/React.createElement("div", {
      className: "grid grid-cols-1 md:grid-cols-2 gap-4"
    }, visibleSpecials.map(function (special) {
      return /*#__PURE__*/React.createElement(AdminCreateCard, {
        key: special.name,
        icon: "\uD83C\uDFAF",
        title: special.name,
        subtitle: "".concat(special.count, " \u4E2A\u672A\u5B8C\u6210\u4E8B\u52A1 \xB7 \u66F4\u65B0\u4E8E ").concat(special.latestDate),
        status: special.status,
        onClick: function onClick() {
          var shell = (adminSpecialShells || []).find(function (sp) {
            return sp && sp.name === special.name;
          }) || {};
          var relatedItems = items.filter(function (item) {
            return item.tags === '\u884C\u653F' && (item.special || '').split(/[,\/]/).map(function (sp) {
              return sp.trim();
            }).includes(special.name);
          });
          setEditingAdminSpecialName(special.name);
          setSpecialNameInput(special.name);
          setSpecialDescInput(shell.description || special.description || '');
          setSpecialPartyInput((shell.associated_party || special.associated_party || getAdminSpecialParties(special.name).join('/')).split(/[,\/]/).map(function (p) {
            return p.trim();
          }).filter(Boolean));
          setSpecialPartyQuery('');
          setSpecialStatusInput(shell.status || special.status || '\u5904\u7406\u4E2D');
          setSpecialStartDateInput(shell.start_date || new Date().toISOString().split('T')[0]);
          setSpecialEndDateInput(shell.end_date || '');
          setMeetingStartTimeInput((shell.detail_fields && shell.detail_fields.meeting_start_time) || shell.start_time || '');
          setMeetingEndTimeInput((shell.detail_fields && shell.detail_fields.meeting_end_time) || shell.end_time || '');
          setSpecialAttachmentsInput(shell.attachments || []);
          setVersionSpecialWizardSpecialType(shell.special_type || special.special_type || '');
          setSpecialDetailFields(shell.detail_fields || {});
          setSelectedSpecialAffairIds(relatedItems.map(function (item) {
            return item.id;
          }));
          setShowSpecialPartySuggestions(false);
          setAdminCreateMode('special');
        }
      });
    })), activeSpecials.length > collapsedCreateListLimit && /*#__PURE__*/React.createElement(AdminCreateExpandButton, {
      type: "special",
      expanded: expandedAdminCreateLists.special,
      total: activeSpecials.length
    })), /*#__PURE__*/React.createElement("section", null, /*#__PURE__*/React.createElement("div", {
      className: "mb-5 flex items-center justify-between gap-4"
    }, /*#__PURE__*/React.createElement("h3", {
      className: "text-[24px] font-bold tracking-tight text-[#1D1D1F]"
    }, "\u5177\u4F53\u4E8B\u52A1"), /*#__PURE__*/React.createElement(AdminCreateActionButton, {
      onClick: function onClick() {
        setInputTitle('');
        setMatchedItemId(null);
        setInputLog('');
        setInputParty([]);
        setInputPartyQuery('');
        setInputSpecial([]);
        setInputSpecialQuery('');
        setInputDate(new Date().toISOString().split('T')[0]);
        resetDemandFields();
        setAdminAffairStartDateInput(new Date().toISOString().split('T')[0]);
        setAdminAffairEndDateInput('');
        setAdminAffairStartTimeInput('');
        setInputAttachments([]);
        setAdminCreateMode('affair');
      }
    }, "\u521B\u5EFA\u65B0\u7684\u4E8B\u52A1")), /*#__PURE__*/React.createElement("div", {
      className: "grid grid-cols-1 md:grid-cols-2 gap-4"
    }, visibleAffairs.map(function (item) {
      return /*#__PURE__*/React.createElement(AdminCreateCard, {
        key: item.id,
        icon: "\uD83D\uDCDD",
        title: item.title,
        subtitle: "".concat(item.special || '非专项事务', " \xB7 \u66F4\u65B0\u4E8E ").concat(item.updated_at),
        status: item.status || '处理中',
        onClick: function onClick() {
          return handleEditCurrentItem(item);
        }
      });
    })), activeAffairs.length > collapsedCreateListLimit && /*#__PURE__*/React.createElement(AdminCreateExpandButton, {
      type: "affair",
      expanded: expandedAdminCreateLists.affair,
      total: activeAffairs.length
    })));
  };

  var renderDashboardHome = function renderDashboardHome() {
    var h = React.createElement;
    var T_BUSINESS = '\u4E1A\u52A1\u4E2D\u53F0';
    var T_INTELLIGENT = '\u667A\u94FE\u5E73\u53F0';
    var T_TECH = '\u6280\u672F\u4E2D\u53F0';
    var T_ADMIN = '\u884C\u653F';
    var todayTime = new Date(new Date().toISOString().split('T')[0]).getTime();
    var systemToTab = function systemToTab(system) {
      if (system === T_BUSINESS || system === T_INTELLIGENT || system === T_TECH) return 'demand';
      return 'demand';
    };
    var formatShortDate = function formatShortDate(value) {
      if (!value) return '-';
      var date = new Date(value);
      if (isNaN(date.getTime())) return value;
      return ''.concat(String(date.getMonth() + 1).padStart(2, '0'), '-').concat(String(date.getDate()).padStart(2, '0'));
    };
    var daysUntil = function daysUntil(value) {
      if (!value) return null;
      var date = new Date(value);
      if (isNaN(date.getTime())) return null;
      return Math.ceil((new Date(date.toISOString().split('T')[0]).getTime() - todayTime) / 86400000);
    };
    var splitPeople = function splitPeople(value) {
      return (value || '').split(/[,/\u3001\uFF0C]/).map(function (name) { return name.trim(); }).filter(Boolean);
    };
    var getVersionDemands = function getVersionDemands(version) {
      var fields = version.fields || {};
      var versionNo = version.version_no || fields.version_no || '';
      var linkedIds = version.linked_demand_ids || [];
      return (items || []).filter(function (item) {
        if (!item || !isDemandCategory(item.tags)) return false;
        var itemFields = item.demand_fields || {};
        var itemVersionText = [itemFields.iteration_version, itemFields.version, itemFields.version_no, itemFields.planned_version].filter(Boolean).join(' / ');
        return linkedIds.includes(item.id) || versionNo && itemVersionText.indexOf(versionNo) >= 0;
      }).sort(function (a, b) { return new Date(b.updated_at || b.created_at || 0) - new Date(a.updated_at || a.created_at || 0); });
    };
    var getVersionPeople = function getVersionPeople(demands) {
      var people = [];
      (demands || []).forEach(function (item) {
        var fields = item.demand_fields || {};
        people = people.concat(splitPeople(item.associated_party)).concat(splitPeople(fields.business_side)).concat(splitPeople(fields.owner));
      });
      return Array.from(new Set(people)).slice(0, 6);
    };
    var openVersion = function openVersion(version) {
      setCurrentTab(systemToTab(version.system));
      window.setTimeout(function () {
        setActiveVersionManageSystem(version.system || null);
        setActiveVersionPage(version);
      }, 0);
    };
    var openDashboardItem = function openDashboardItem(item) {
      setCurrentTab(item.tags === T_ADMIN ? 'admin' : systemToTab(item.tags));
      window.setTimeout(function () { return setActiveItemPage(item); }, 0);
    };
    var openDashboardSpecial = function openDashboardSpecial(special) {
      setCurrentTab(special && isMeetingRecordType(special.special_type) ? 'meeting' : 'admin');
      window.setTimeout(function () { return setActiveSpecialPage(special.name); }, 0);
    };
    var doneStatuses = ['\u5DF2\u4E0A\u7EBF', '\u5DF2\u53D6\u6D88', '\u53D6\u6D88', '\u5904\u7406\u5B8C\u6BD5', '\u5DF2\u5B8C\u6210'];
    var normalizeHomeVersionStatus = function normalizeHomeVersionStatus(status) {
      var text = status || '\u89C4\u5212\u4E2D';
      if (text.indexOf('\u53D6\u6D88') >= 0 || text.indexOf('\u4F5C\u5E9F') >= 0) return '\u5DF2\u53D6\u6D88';
      if (text.indexOf('\u4E0A\u7EBF') >= 0 || text.indexOf('\u5B8C\u6210') >= 0) return '\u5DF2\u4E0A\u7EBF';
      if (text.indexOf('\u6D4B\u8BD5') >= 0 || text.indexOf('SIT') >= 0 || text.indexOf('UAT') >= 0 || text.indexOf('\u63D0\u6D4B') >= 0) return '\u6D4B\u8BD5\u4E2D';
      if (text.indexOf('\u5F85\u7814\u53D1') >= 0 || text.indexOf('\u5C31\u7EEA') >= 0) return '\u5F85\u7814\u53D1\u5C31\u7EEA';
      if (text.indexOf('\u9700\u6C42\u8BBE\u8BA1') >= 0) return '\u9700\u6C42\u8BBE\u8BA1\u4E2D';
      if (text.indexOf('\u7814\u53D1') >= 0 || text.indexOf('\u8FDB\u884C') >= 0 || text.indexOf('\u5904\u7406') >= 0) return '\u7814\u53D1\u4E2D';
      return '\u89C4\u5212\u4E2D';
    };
    var activeVersionStatuses = ['\u9700\u6C42\u8BBE\u8BA1\u4E2D', '\u5F85\u7814\u53D1\u5C31\u7EEA', '\u7814\u53D1\u4E2D', '\u6D4B\u8BD5\u4E2D'];
    var activeVersions = (versionRecords || []).filter(function (version) {
      var fields = version.fields || {};
      return activeVersionStatuses.includes(normalizeHomeVersionStatus(version.status || fields.status));
    }).sort(function (a, b) {
      var getLaunchTime = function getLaunchTime(version) {
        var fields = version.fields || {};
        var launchDate = fields.planned_launch_time || fields.actual_launch_time || '';
        var time = launchDate ? new Date(launchDate).getTime() : NaN;
        return isNaN(time) ? -Infinity : time;
      };
      return getLaunchTime(b) - getLaunchTime(a);
    });
    var versionCards = activeVersions.slice(0, 4).map(function (version) {
      var demands = getVersionDemands(version);
      var fields = version.fields || {};
      var deadline = fields.planned_launch_time || fields.actual_launch_time || '';
      return _objectSpread(_objectSpread({}, version), {}, { status: normalizeHomeVersionStatus(version.status || fields.status), demands: demands, people: getVersionPeople(demands), deadline: deadline, days: daysUntil(deadline) });
    });
    var activeAdminItems = (items || []).filter(function (item) { return item && item.tags === T_ADMIN && !doneStatuses.includes(item.status || '\u5904\u7406\u4E2D'); }).sort(function (a, b) { return new Date(b.updated_at || 0) - new Date(a.updated_at || 0); });
    var activeSpecials = (adminSpecialShells || []).filter(function (sp) { return sp && sp.special_type !== '\u4F1A\u8BAE\u7EAA\u8981' && sp.special_type !== '\u4F1A\u8BAE\u6C9F\u901A' && !doneStatuses.includes(sp.status || '\u5904\u7406\u4E2D'); }).sort(function (a, b) { return new Date(b.updated_at || b.created_at || 0) - new Date(a.updated_at || a.created_at || 0); });
    var attentionItems = [];
    versionCards.forEach(function (version) {
      if (version.days !== null && version.days >= 0 && version.days <= 7) attentionItems.push({ type: 'version', title: ''.concat(version.version_no || '\u672A\u547D\u540D\u7248\u672C', ' \u4E34\u8FD1\u4E0A\u7EBF'), meta: ''.concat(version.system || '\u7248\u672C', ' - ').concat(formatShortDate(version.deadline)), note: version.people.length > 0 ? '\u9700\u901A\u77E5\uFF1A'.concat(version.people.slice(0, 3).join('\u3001')) : '\u9700\u786E\u8BA4\u901A\u77E5\u5BF9\u8C61', raw: version });
    });
    attentionItems = attentionItems.slice(0, 5);
    var statCards = [{ label: '\u8FDB\u884C\u4E2D\u7248\u672C', value: activeVersions.length, tone: 'text-[#0071E3]', bg: 'from-[#EEF6FF]' }, { label: '\u5173\u8054\u9700\u6C42', value: versionCards.reduce(function (sum, version) { return sum + version.demands.length; }, 0), tone: 'text-[#5E5CE6]', bg: 'from-[#F2F0FF]' }, { label: '\u8FDB\u884C\u4E2D\u4E8B\u52A1', value: activeAdminItems.length, tone: 'text-[#BF6A02]', bg: 'from-[#FFF7EC]' }, { label: '\u4ECA\u65E5\u5173\u6CE8', value: attentionItems.length, tone: 'text-[#D92D6B]', bg: 'from-[#FFF0F6]' }];
    var getDateKey = function getDateKey(value) {
      if (!value) return '';
      var text = String(value).slice(0, 10);
      return /^\d{4}-\d{2}-\d{2}$/.test(text) ? text : '';
    };
    var calendarMonthDate = new Date((dashboardCalendarMonth || new Date().toISOString().slice(0, 7)) + '-01T00:00:00');
    if (isNaN(calendarMonthDate.getTime())) calendarMonthDate = new Date(new Date().toISOString().slice(0, 7) + '-01T00:00:00');
    var calendarYear = calendarMonthDate.getFullYear();
    var calendarMonth = calendarMonthDate.getMonth();
    var calendarMonthLabel = ''.concat(calendarYear, '年 ', String(calendarMonth + 1).padStart(2, '0'), '月');
    var setCalendarMonthOffset = function setCalendarMonthOffset(offset) {
      var next = new Date(calendarYear, calendarMonth + offset, 1);
      setDashboardCalendarMonth(''.concat(next.getFullYear(), '-').concat(String(next.getMonth() + 1).padStart(2, '0')));
    };
    var getTimeText = function getTimeText() {
      for (var _len2 = arguments.length, values = new Array(_len2), _key2 = 0; _key2 < _len2; _key2++) values[_key2] = arguments[_key2];
      for (var i = 0; i < values.length; i += 1) {
        var value = values[i];
        if (!value) continue;
        var text = String(value);
        var matched = text.match(/(\d{1,2}:\d{2})/);
        if (matched) return matched[1].padStart(5, '0');
      }
      return '';
    };
    var getCalendarEventDisplay = function getCalendarEventDisplay(event) {
      if (!event) return '';
      if (event.type === 'meeting') {
        var start = event.startTime || '--:--';
        var end = event.endTime || '--:--';
        return ''.concat(start, ' - ', end, ' ', event.title || '会议沟通');
      }
      if (event.type === 'affair') return ''.concat(event.startTime ? event.startTime + ' ' : '', event.title || '日常事务');
      if (event.type === 'versionReview') return '版本评审 ' + (event.title || '未命名版本');
      if (event.type === 'versionLaunch') return '版本上线 ' + (event.title || '未命名版本');
      if (event.type === 'demandReview') return '需求评审 ' + (event.title || '未命名需求');
      if (event.type === 'special') return '专项 ' + (event.title || '未命名专项');
      return ''.concat(event.startTime ? event.startTime + ' ' : '', event.title || '日程');
    };
    var dashboardCalendarEvents = [];
    var pushDashboardCalendarEvent = function pushDashboardCalendarEvent(event) {
      if (!event || !event.date) return;
      var rawKey = event.raw && (event.raw.id || event.raw.version_no || event.raw.name) || '';
      var key = [event.date, event.type, event.title, rawKey].join('|');
      if (dashboardCalendarEvents.some(function (row) {
        var rowRawKey = row.raw && (row.raw.id || row.raw.version_no || row.raw.name) || '';
        return [row.date, row.type, row.title, rowRawKey].join('|') === key;
      })) return;
      dashboardCalendarEvents.push(event);
    };
    (items || []).forEach(function (item) {
      if (!item || item.tags !== T_ADMIN || isQuickNoteItem(item)) return;
      if (item.special_type === '\u4F1A\u8BAE\u7EAA\u8981' || item.special_type === '\u4F1A\u8BAE\u6C9F\u901A') return;
      var itemStatusText = String(item.status || '\u5904\u7406\u4E2D');
      if (itemStatusText.indexOf('\u53D6\u6D88') >= 0 || itemStatusText.indexOf('\u4F5C\u5E9F') >= 0) return;
      var isDoneAffair = doneStatuses.includes(itemStatusText) || itemStatusText.indexOf('\u5B8C\u6210') >= 0 || itemStatusText.indexOf('\u5B8C\u6BD5') >= 0;
      var dateKey = getDateKey(isDoneAffair ? item.end_date || item.updated_at || item.created_at : item.end_date || item.start_date);
      if (!dateKey) return;
      pushDashboardCalendarEvent({ date: dateKey, type: 'affair', startTime: dateKey === getDateKey(item.start_date) ? getTimeText(item.start_time, item.start_date) : '', title: item.title || '\u672A\u547D\u540D\u4E8B\u52A1', raw: item });
    });
    (adminSpecialShells || []).forEach(function (sp) {
      var isMeetingCalendarShell = sp && (sp.special_type === '\u4F1A\u8BAE\u7EAA\u8981' || sp.special_type === '\u4F1A\u8BAE\u6C9F\u901A');
      if (!isMeetingCalendarShell) return;
      var meetingStatusText = String(sp.status || '');
      if (meetingStatusText.indexOf('\u53D6\u6D88') >= 0 || meetingStatusText.indexOf('\u4F5C\u5E9F') >= 0) return;
      var fields = sp.detail_fields || {};
      var dateKey = getDateKey(sp.start_date || fields.meeting_time || sp.created_at);
      if (!dateKey) return;
      pushDashboardCalendarEvent({ date: dateKey, type: 'meeting', startTime: getTimeText(fields.meeting_start_time, sp.start_time, fields.meeting_time, sp.start_date), endTime: getTimeText(fields.meeting_end_time, sp.end_time, sp.end_date), title: sp.name || '\u4F1A\u8BAE\u6C9F\u901A', raw: sp });
    });
    (versionRecords || []).forEach(function (version) {
      if (!version) return;
      var fields = version.fields || {};
      var statusText = String(version.status || fields.status || '');
      if (statusText.indexOf('\u53D6\u6D88') >= 0 || statusText.indexOf('\u4F5C\u5E9F') >= 0) return;
      var reviewDate = getDateKey(fields.review_time);
      if (reviewDate) pushDashboardCalendarEvent({ date: reviewDate, type: 'versionReview', target: 'version', title: version.version_no || '\u672A\u547D\u540D\u7248\u672C', raw: version });
      var launchDate = getDateKey(fields.actual_launch_time || fields.planned_launch_time);
      if (launchDate) pushDashboardCalendarEvent({ date: launchDate, type: 'versionLaunch', target: 'version', title: version.version_no || '\u672A\u547D\u540D\u7248\u672C', raw: version });
    });
    (items || []).forEach(function (item) {
      if (!item || !isDemandCategory(item.tags)) return;
      var fields = item.demand_fields || {};
      var statusText = String(item.status || fields.status || '');
      if (statusText.indexOf('\u53D6\u6D88') >= 0 || statusText.indexOf('\u4F5C\u5E9F') >= 0) return;
      var reviewDate = getDateKey(fields.review_time || fields.demand_review_time);
      if (reviewDate) pushDashboardCalendarEvent({ date: reviewDate, type: 'demandReview', target: 'item', title: item.title || '\u672A\u547D\u540D\u9700\u6C42', raw: item });

    });
    (adminSpecialShells || []).forEach(function (sp) {
      if (!sp || sp.special_type === '\u4F1A\u8BAE\u7EAA\u8981' || sp.special_type === '\u4F1A\u8BAE\u6C9F\u901A') return;
      if (doneStatuses.includes(sp.status || '\u5904\u7406\u4E2D')) return;
      var dateKey = getDateKey(sp.end_date || sp.start_date);
      if (!dateKey) return;
      pushDashboardCalendarEvent({ date: dateKey, type: 'special', target: 'special', title: sp.name || '\u672A\u547D\u540D\u4E13\u9879', raw: sp });
    });
    dashboardCalendarEvents.sort(function (a, b) {
      return String(a.startTime || '99:99').localeCompare(String(b.startTime || '99:99'));
    });
    var calendarEventsByDate = dashboardCalendarEvents.reduce(function (map, event) {
      if (!map[event.date]) map[event.date] = [];
      map[event.date].push(event);
      return map;
    }, {});
    var getCalendarEventClass = function getCalendarEventClass(type) {
      if (type === 'meeting') return 'bg-[#EEF6FF] text-[#0071E3] border-[#BBDFFF]';
      if (type === 'versionReview' || type === 'versionLaunch') return 'bg-[#F2F0FF] text-[#5E5CE6] border-[#D8D2FF]';
      if (type === 'demandReview') return 'bg-[#ECFDF3] text-[#067647] border-[#ABEFC6]';
      if (type === 'special') return 'bg-[#FFF7EC] text-[#A05A00] border-[#FFE0A3]';
      return 'bg-[#FFF7EC] text-[#A05A00] border-[#FFE0A3]';
    };
    var openCalendarEvent = function openCalendarEvent(event) {
      if (!event) return;
      if (event.target === 'version') return openVersion(event.raw);
      if (event.target === 'special' || event.type === 'meeting') return openDashboardSpecial(event.raw);
      return openDashboardItem(event.raw);
    };
    var renderDashboardCalendar = function renderDashboardCalendar() {
      var firstDay = new Date(calendarYear, calendarMonth, 1);
      var daysInMonth = new Date(calendarYear, calendarMonth + 1, 0).getDate();
      var startOffset = firstDay.getDay();
      var todayKey = getDateKey(new Date().toISOString());
      var cells = [];
      for (var i = 0; i < startOffset; i += 1) cells.push({ empty: true, key: 'empty-' + i });
      for (var day = 1; day <= daysInMonth; day += 1) {
        var dateKey = ''.concat(calendarYear, '-').concat(String(calendarMonth + 1).padStart(2, '0'), '-').concat(String(day).padStart(2, '0'));
        cells.push({ key: dateKey, day: day, date: dateKey, events: calendarEventsByDate[dateKey] || [] });
      }
      while (cells.length % 7 !== 0) cells.push({ empty: true, key: 'tail-' + cells.length });
      var weekDays = ['日', '一', '二', '三', '四', '五', '六'];
      return h('section', { className: 'mt-7 rounded-[30px] border border-[#E8E8ED] bg-white p-6 shadow-[0_18px_55px_rgba(0,0,0,0.035)]' },
        h('div', { className: 'flex flex-col gap-4 md:flex-row md:items-center md:justify-between' },
          h('div', null, h('h2', { className: 'text-[24px] font-semibold tracking-[-0.03em] text-[#1D1D1F]' }, '工作日历'), h('p', { className: 'mt-1 text-[13px] text-[#86868B]' }, '按月查看会议沟通、日常事务、需求评审和版本节点')),
          h('div', { className: 'flex items-center gap-2' },
            h('button', { type: 'button', onClick: function onClick() { return setCalendarMonthOffset(-1); }, className: 'h-9 rounded-full border border-[#E8E8ED] bg-[#F5F5F7] px-3 text-[13px] text-[#1D1D1F] hover:bg-[#E8E8ED]' }, '上月'),
            h('div', { className: 'min-w-[110px] text-center text-[15px] font-semibold text-[#1D1D1F]' }, calendarMonthLabel),
            h('button', { type: 'button', onClick: function onClick() { return setCalendarMonthOffset(1); }, className: 'h-9 rounded-full border border-[#E8E8ED] bg-[#F5F5F7] px-3 text-[13px] text-[#1D1D1F] hover:bg-[#E8E8ED]' }, '下月'),
            h('button', { type: 'button', onClick: function onClick() { return setDashboardCalendarMonth(new Date().toISOString().slice(0, 7)); }, className: 'h-9 rounded-full bg-[#1D1D1F] px-3 text-[13px] font-medium text-white hover:bg-black' }, '今天'))),
        h('div', { className: 'mt-5 grid grid-cols-7 gap-0 overflow-hidden rounded-[22px] border border-[#DADAE0] bg-white' },
          weekDays.map(function (day) { return h('div', { key: day, className: 'border-r border-b border-[#DADAE0] bg-[#F5F5F7] px-3 py-2 text-center text-[12px] font-medium text-[#86868B]' }, day); }),
          cells.map(function (cell) {
            if (cell.empty) return h('div', { key: cell.key, className: 'min-h-[148px] border-r border-b border-[#E1E1E6] bg-[#FAFAFB]' });
            var visibleEvents = (cell.events || []).slice(0, 3);
            var moreCount = Math.max(0, (cell.events || []).length - visibleEvents.length);
            return h('div', { key: cell.key, className: 'min-h-[148px] bg-white px-3 py-3 '.concat(cell.date === todayKey ? 'ring-2 ring-inset ring-[#0071E3]' : '') },
              h('div', { className: 'mb-2 flex items-center justify-between' }, h('span', { className: 'inline-flex h-6 min-w-6 items-center justify-center rounded-full px-1.5 text-[12px] font-semibold '.concat(cell.date === todayKey ? 'bg-[#0071E3] text-white' : 'text-[#1D1D1F]') }, cell.day), (cell.events || []).length > 0 && h('span', { className: 'text-[10px] text-[#86868B]' }, cell.events.length, '项')),
              h('div', { className: 'space-y-1.5' }, visibleEvents.map(function (event, idx) { return h('button', { key: event.type + event.title + idx, type: 'button', onClick: function onClick() { return openCalendarEvent(event); }, className: 'relative flex w-full items-center overflow-hidden rounded-md border py-1.5 pl-2.5 pr-2 text-left text-[11px] leading-tight transition-transform hover:scale-[1.01] '.concat(getCalendarEventClass(event.type)) }, h('span', { className: 'absolute left-0 top-1 bottom-1 w-[3px] rounded-full bg-current opacity-80' }), h('span', { className: 'truncate' }, getCalendarEventDisplay(event))); }), moreCount > 0 && h('div', { className: 'px-2 pt-0.5 text-[11px] text-[#86868B]' }, '+', moreCount, ' 更多')));
          })));
    };
    var renderVersionCard = function renderVersionCard(version) {
      return h('button', { key: version.id || version.version_no, type: 'button', onClick: function onClick() { return openVersion(version); }, className: 'group w-full rounded-[26px] border border-[#E8E8ED] bg-white p-6 text-left shadow-[0_16px_50px_rgba(0,0,0,0.035)] transition-all hover:-translate-y-0.5 hover:shadow-[0_22px_65px_rgba(0,0,0,0.06)]' },
        h('div', { className: 'flex items-start justify-between gap-5' },
          h('div', { className: 'min-w-0' },
            h('div', { className: 'flex flex-wrap items-center gap-2' }, h('span', { className: 'rounded-full bg-[#F5F5F7] px-3 py-1 text-[12px] font-medium text-[#515154]' }, version.system || '\u672A\u9009\u62E9\u7CFB\u7EDF'), h('span', { className: 'rounded-full bg-[#EEF6FF] px-3 py-1 text-[12px] font-medium text-[#0071E3]' }, version.status || '\u89C4\u5212\u4E2D')),
            h('h3', { className: 'mt-4 text-[25px] font-semibold tracking-[-0.035em] text-[#1D1D1F] group-hover:text-[#0066CC] transition-colors' }, version.version_no || '\u672A\u547D\u540D\u7248\u672C'),
            h('p', { className: 'mt-2 line-clamp-2 text-[14px] leading-relaxed text-[#6E6E73]' }, version.iteration_content || (version.fields || {}).iteration_content || '\u6682\u65E0\u7248\u672C\u8FED\u4EE3\u5185\u5BB9')),
          h('div', { className: 'shrink-0 text-right' }, h('div', { className: 'text-[12px] text-[#86868B]' }, '\u671F\u671B\u4E0A\u7EBF'), h('div', { className: 'mt-1 text-[18px] font-semibold text-[#1D1D1F]' }, formatShortDate(version.deadline)), version.days !== null && h('div', { className: 'mt-2 text-[12px] text-[#86868B]' }, version.days >= 0 ? ''.concat(version.days, ' \u5929\u540E') : '\u5DF2\u8D85\u671F'))),
        h('div', { className: 'mt-5 grid grid-cols-1 md:grid-cols-2 gap-4' },
          h('div', { className: 'rounded-2xl border border-[#F1D7A8]/55 bg-white/42 p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.72)]' }, h('div', { className: 'text-[12px] font-semibold text-[#86868B]' }, '\u5173\u8054\u9700\u6C42 - '.concat(version.demands.length, ' \u6761')), h('div', { className: 'mt-2 space-y-1.5' }, version.demands.length > 0 ? version.demands.slice(0, 3).map(function (demand) { return h('div', { key: demand.id, className: 'truncate text-[14px] text-[#1D1D1F]' }, '- ', demand.title); }) : h('div', { className: 'text-[14px] text-[#86868B]' }, '\u6682\u65E0\u5173\u8054\u9700\u6C42'))),
          h('div', { className: 'rounded-2xl border border-[#F1D7A8]/55 bg-white/42 p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.72)]' }, h('div', { className: 'text-[12px] font-semibold text-[#86868B]' }, '\u9700\u8981\u901A\u77E5'), h('div', { className: 'mt-2 flex flex-wrap gap-2' }, version.people.length > 0 ? version.people.map(function (person) { return h('span', { key: person, className: 'rounded-full border border-[#F1D7A8]/70 bg-white/70 px-2.5 py-1 text-[12px] text-[#515154]' }, person); }) : h('span', { className: 'text-[14px] text-[#86868B]' }, '\u6682\u65E0\u5173\u8054\u65B9')))));
    };
    var dashboardTodayKey = getLocalDateKey(new Date());
    var dashboardToday = new Date(dashboardTodayKey + 'T12:00:00');
    var dashboardDateLabel = ''.concat(dashboardToday.getMonth() + 1, '\u6708').concat(dashboardToday.getDate(), '\u65E5');
    var dashboardWeekLabel = '\u661F\u671F' + ['\u65E5', '\u4E00', '\u4E8C', '\u4E09', '\u56DB', '\u4E94', '\u516D'][dashboardToday.getDay()];
    var todayEvents = calendarEventsByDate[dashboardTodayKey] || [];
    var todayAffairs = todayEvents.filter(function (event) { return event.type === 'affair'; });
    var todayMeetings = todayEvents.filter(function (event) { return event.type === 'meeting'; });
    var todayMilestones = todayEvents.filter(function (event) { return event.type !== 'affair' && event.type !== 'meeting'; });
    var getUpdatedDaysAgo = function getUpdatedDaysAgo(value) {
      var dateKey = getDateKey(value);
      if (!dateKey) return null;
      return Math.floor((new Date(dashboardTodayKey + 'T12:00:00').getTime() - new Date(dateKey + 'T12:00:00').getTime()) / 86400000);
    };
    var actionItems = [];
    versionCards.forEach(function (version) {
      if (version.days !== null && version.days < 0) actionItems.push({ priority: 0, type: 'version', title: version.version_no || '\u672A\u547D\u540D\u7248\u672C', meta: version.system || '\u7248\u672C', note: '\u8BA1\u5212\u4E0A\u7EBF\u65E5\u5DF2\u8D85\u8FC7 ' + Math.abs(version.days) + ' \u5929', raw: version });
      else if (version.days !== null && version.days <= 7) actionItems.push({ priority: 1, type: 'version', title: version.version_no || '\u672A\u547D\u540D\u7248\u672C', meta: version.system || '\u7248\u672C', note: version.days === 0 ? '\u4ECA\u5929\u8BA1\u5212\u4E0A\u7EBF' : version.days + ' \u5929\u540E\u8BA1\u5212\u4E0A\u7EBF', raw: version });
    });
    activeAdminItems.forEach(function (item) {
      var endKey = getDateKey(item.end_date);
      var staleDays = getUpdatedDaysAgo(item.updated_at || item.created_at);
      if (endKey && endKey < dashboardTodayKey) actionItems.push({ priority: 0, type: 'item', title: item.title || '\u672A\u547D\u540D\u4E8B\u52A1', meta: item.special || '\u65E5\u5E38\u4E8B\u52A1', note: '\u5DF2\u8D85\u8FC7\u622A\u6B62\u65E5\u671F', raw: item });
      else if (staleDays !== null && staleDays >= 7) actionItems.push({ priority: 2, type: 'item', title: item.title || '\u672A\u547D\u540D\u4E8B\u52A1', meta: item.special || '\u65E5\u5E38\u4E8B\u52A1', note: staleDays + ' \u5929\u672A\u66F4\u65B0\u8FDB\u5C55', raw: item });
    });
    activeSpecials.forEach(function (special) {
      var endKey = getDateKey(special.end_date);
      var staleDays = getUpdatedDaysAgo(special.updated_at || special.created_at);
      if (endKey && endKey < dashboardTodayKey) actionItems.push({ priority: 0, type: 'special', title: special.name || '\u672A\u547D\u540D\u4E13\u9879', meta: special.special_type || '\u4E13\u9879', note: '\u5DF2\u8D85\u8FC7\u622A\u6B62\u65E5\u671F', raw: special });
      else if (staleDays !== null && staleDays >= 7) actionItems.push({ priority: 2, type: 'special', title: special.name || '\u672A\u547D\u540D\u4E13\u9879', meta: special.special_type || '\u4E13\u9879', note: staleDays + ' \u5929\u672A\u66F4\u65B0\u8FDB\u5C55', raw: special });
    });
    actionItems.sort(function (a, b) { return a.priority - b.priority; });
    actionItems = actionItems.slice(0, 8);
    var weekStartDate = new Date(dashboardTodayKey + 'T12:00:00');
    weekStartDate.setDate(weekStartDate.getDate() - (weekStartDate.getDay() + 6) % 7);
    var weekOverview = Array.from({ length: 7 }).map(function (_, index) {
      var date = new Date(weekStartDate.getTime());
      date.setDate(date.getDate() + index);
      var dateKey = getLocalDateKey(date);
      return { date: date, dateKey: dateKey, events: calendarEventsByDate[dateKey] || [] };
    });
    var dashboardCalendarDate = dashboardTodayKey;
    var dashboardCalendarView = 'day';
    var dashboardCalendarFocusDate = new Date((dashboardCalendarDate || dashboardTodayKey) + 'T12:00:00');
    if (isNaN(dashboardCalendarFocusDate.getTime())) dashboardCalendarFocusDate = new Date(dashboardTodayKey + 'T12:00:00');
    var dashboardCalendarWeekStart = new Date(dashboardCalendarFocusDate.getTime());
    dashboardCalendarWeekStart.setDate(dashboardCalendarWeekStart.getDate() - (dashboardCalendarWeekStart.getDay() + 6) % 7);
    var dashboardCalendarWeekDays = Array.from({ length: 7 }).map(function (_, index) {
      var date = new Date(dashboardCalendarWeekStart.getTime());
      date.setDate(date.getDate() + index);
      var dateKey = getLocalDateKey(date);
      return { date: date, dateKey: dateKey, events: calendarEventsByDate[dateKey] || [] };
    });
    var dashboardCalendarMonthStart = new Date(dashboardCalendarFocusDate.getFullYear(), dashboardCalendarFocusDate.getMonth(), 1, 12, 0, 0);
    var dashboardCalendarMonthOffset = (dashboardCalendarMonthStart.getDay() + 6) % 7;
    var dashboardCalendarMonthGridStart = new Date(dashboardCalendarMonthStart.getTime());
    dashboardCalendarMonthGridStart.setDate(dashboardCalendarMonthGridStart.getDate() - dashboardCalendarMonthOffset);
    var dashboardCalendarMonthDays = Array.from({ length: 42 }).map(function (_, index) {
      var date = new Date(dashboardCalendarMonthGridStart.getTime());
      date.setDate(date.getDate() + index);
      var dateKey = getLocalDateKey(date);
      return { date: date, dateKey: dateKey, events: calendarEventsByDate[dateKey] || [], currentMonth: date.getMonth() === dashboardCalendarFocusDate.getMonth() };
    });
    var shiftDashboardCalendarDate = function shiftDashboardCalendarDate(offset) {
      var next = new Date(dashboardCalendarFocusDate.getTime());
      if (dashboardCalendarView === 'month') next.setMonth(next.getMonth() + offset);
      else next.setDate(next.getDate() + offset * (dashboardCalendarView === 'week' ? 7 : 1));
      setDashboardCalendarDate(getLocalDateKey(next));
    };
    var getDashboardCalendarTitle = function getDashboardCalendarTitle() {
      if (dashboardCalendarView === 'month') return ''.concat(dashboardCalendarFocusDate.getFullYear(), '\u5E74').concat(dashboardCalendarFocusDate.getMonth() + 1, '\u6708');
      if (dashboardCalendarView === 'week') {
        var end = dashboardCalendarWeekDays[6].date;
        return ''.concat(dashboardCalendarWeekStart.getMonth() + 1, '\u6708').concat(dashboardCalendarWeekStart.getDate(), '\u65E5 - ').concat(end.getMonth() + 1, '\u6708').concat(end.getDate(), '\u65E5');
      }
      return ''.concat(dashboardCalendarFocusDate.getMonth() + 1, '\u6708').concat(dashboardCalendarFocusDate.getDate(), '\u65E5 \u661F\u671F').concat(['\u65E5', '\u4E00', '\u4E8C', '\u4E09', '\u56DB', '\u4E94', '\u516D'][dashboardCalendarFocusDate.getDay()]);
    };
    var DASHBOARD_DAY_START_MINUTE = 0;
    var DASHBOARD_DAY_END_MINUTE = 24 * 60;
    var DASHBOARD_HOUR_HEIGHT = 64;
    var dashboardCalendarHours = Array.from({ length: (DASHBOARD_DAY_END_MINUTE - DASHBOARD_DAY_START_MINUTE) / 60 + 1 }).map(function (_, index) { return index; });
    var getDashboardEventMinute = function getDashboardEventMinute(value) {
      var matched = String(value || '').match(/(\d{1,2}):(\d{2})/);
      if (!matched) return null;
      return Number(matched[1]) * 60 + Number(matched[2]);
    };
    var getDashboardEventPlacement = function getDashboardEventPlacement(event) {
      var start = getDashboardEventMinute(event && event.startTime);
      if (start === null) return null;
      var end = getDashboardEventMinute(event && event.endTime);
      if (end === null || end <= start) end = start + 50;
      var visibleStart = Math.max(DASHBOARD_DAY_START_MINUTE, Math.min(start, DASHBOARD_DAY_END_MINUTE - 15));
      var visibleEnd = Math.max(visibleStart + 24, Math.min(end, DASHBOARD_DAY_END_MINUTE));
      return { top: (visibleStart - DASHBOARD_DAY_START_MINUTE) / 60 * DASHBOARD_HOUR_HEIGHT, height: Math.max(30, (visibleEnd - visibleStart) / 60 * DASHBOARD_HOUR_HEIGHT) };
    };
    var renderDashboardCalendarEvent = function renderDashboardCalendarEvent(event, compact, style) {
      return h('button', { key: [event.date, event.type, event.title, event.startTime || 'all'].join('|'), type: 'button', onClick: function onClick() { return openCalendarEvent(event); }, style: style || undefined, className: (style ? 'absolute ' : '') + 'overflow-hidden rounded-lg border text-left transition-all hover:z-20 hover:shadow-md ' + getCalendarEventClass(event.type) + (compact ? ' block w-full px-1.5 py-1 text-[10px] leading-tight' : ' px-3 py-2 text-[12px] leading-tight') },
        h('div', { className: 'truncate font-semibold' }, event.title || '\u672A\u547D\u540D'),
        !compact && h('div', { className: 'mt-1 truncate opacity-75' }, event.startTime ? ''.concat(event.startTime, event.endTime ? ' - ' + event.endTime : '') : getCalendarEventDisplay(event)));
    };
    var renderDashboardDayView = function renderDashboardDayView() {
      var events = calendarEventsByDate[getLocalDateKey(dashboardCalendarFocusDate)] || [];
      var timedEvents = events.filter(function (event) { return getDashboardEventMinute(event.startTime) !== null; });
      var allDayEvents = events.filter(function (event) { return getDashboardEventMinute(event.startTime) === null; });
      var now = new Date();
      var nowMinute = now.getHours() * 60 + now.getMinutes();
      var showNow = getLocalDateKey(now) === getLocalDateKey(dashboardCalendarFocusDate) && nowMinute >= DASHBOARD_DAY_START_MINUTE && nowMinute <= DASHBOARD_DAY_END_MINUTE;
      return h('div', null,
        h('div', { className: 'grid grid-cols-[76px_minmax(0,1fr)] border-b border-[#E8E8ED] bg-[#FAFAFB]' },
          h('div', { className: 'px-3 py-3 text-right text-[11px] font-medium text-[#86868B]' }, '\u5168\u5929'),
          h('div', { className: 'flex min-h-[48px] flex-wrap gap-2 border-l border-[#E8E8ED] px-3 py-2' }, allDayEvents.length > 0 ? allDayEvents.map(function (event) { return renderDashboardCalendarEvent(event, true); }) : h('span', { className: 'self-center text-[12px] text-[#A1A1A6]' }, '\u6682\u65E0\u5168\u5929\u8282\u70B9'))),
        h('div', { ref: dashboardCalendarScrollRef, className: 'max-h-[620px] overflow-y-auto' },
          h('div', { className: 'relative', style: { height: ((DASHBOARD_DAY_END_MINUTE - DASHBOARD_DAY_START_MINUTE) / 60 * DASHBOARD_HOUR_HEIGHT) + 'px' } },
            dashboardCalendarHours.map(function (hour) { return h('div', { key: hour, className: 'absolute left-0 right-0 grid grid-cols-[76px_minmax(0,1fr)]', style: { top: ((hour * 60 - DASHBOARD_DAY_START_MINUTE) / 60 * DASHBOARD_HOUR_HEIGHT) + 'px' } }, h('span', { className: '-translate-y-2 pr-3 text-right text-[11px] text-[#86868B]' }, String(hour).padStart(2, '0') + ':00'), h('span', { className: 'border-t border-[#E8E8ED]' })); }),
            h('div', { className: 'pointer-events-none absolute bottom-0 left-[76px] right-0 top-0 border-l border-[#E8E8ED]' }),
            timedEvents.map(function (event) { var placement = getDashboardEventPlacement(event); return placement && renderDashboardCalendarEvent(event, false, { left: '88px', right: '14px', top: placement.top + 'px', height: placement.height + 'px' }); }),
            showNow && h('div', { className: 'pointer-events-none absolute left-[70px] right-0 z-30 flex items-center', style: { top: ((nowMinute - DASHBOARD_DAY_START_MINUTE) / 60 * DASHBOARD_HOUR_HEIGHT) + 'px' } }, h('span', { className: 'h-2.5 w-2.5 rounded-full bg-[#D70015]' }), h('span', { className: 'h-[2px] flex-1 bg-[#D70015]' })))));
    };
    var renderDashboardWeekView = function renderDashboardWeekView() {
      return h('div', null,
        h('div', { className: 'grid grid-cols-[64px_repeat(7,minmax(0,1fr))] border-b border-[#E8E8ED] bg-[#FAFAFB]' }, h('div', null), dashboardCalendarWeekDays.map(function (day) { var isToday = day.dateKey === dashboardTodayKey; return h('button', { key: day.dateKey, type: 'button', onClick: function onClick() { setDashboardCalendarDate(day.dateKey); setDashboardCalendarView('day'); }, className: 'border-l border-[#E8E8ED] px-2 py-3 text-center hover:bg-[#F5F5F7]' }, h('div', { className: 'text-[11px] font-medium ' + (isToday ? 'text-[#0071E3]' : 'text-[#86868B]') }, '\u5468' + ['\u65E5', '\u4E00', '\u4E8C', '\u4E09', '\u56DB', '\u4E94', '\u516D'][day.date.getDay()]), h('div', { className: 'mx-auto mt-1 inline-flex h-8 min-w-8 items-center justify-center rounded-full px-1 text-[15px] font-semibold ' + (isToday ? 'bg-[#0071E3] text-white' : 'text-[#1D1D1F]') }, day.date.getDate())); })),
        h('div', { className: 'grid grid-cols-[64px_repeat(7,minmax(0,1fr))] border-b border-[#E8E8ED]' }, h('div', { className: 'px-2 py-2 text-right text-[10px] text-[#86868B]' }, '\u5168\u5929'), dashboardCalendarWeekDays.map(function (day) { var allDay = day.events.filter(function (event) { return getDashboardEventMinute(event.startTime) === null; }); return h('div', { key: day.dateKey, className: 'min-h-[52px] space-y-1 border-l border-[#E8E8ED] p-1.5' }, allDay.slice(0, 2).map(function (event) { return renderDashboardCalendarEvent(event, true); }), allDay.length > 2 && h('div', { className: 'px-1 text-[10px] text-[#86868B]' }, '+', allDay.length - 2)); })),
        h('div', { ref: dashboardCalendarScrollRef, className: 'max-h-[620px] overflow-y-auto' },
          h('div', { className: 'relative', style: { height: ((DASHBOARD_DAY_END_MINUTE - DASHBOARD_DAY_START_MINUTE) / 60 * DASHBOARD_HOUR_HEIGHT) + 'px' } },
            dashboardCalendarHours.map(function (hour) { return h('div', { key: hour, className: 'absolute left-0 right-0 grid grid-cols-[64px_minmax(0,1fr)]', style: { top: ((hour * 60 - DASHBOARD_DAY_START_MINUTE) / 60 * DASHBOARD_HOUR_HEIGHT) + 'px' } }, h('span', { className: '-translate-y-2 pr-2 text-right text-[10px] text-[#86868B]' }, String(hour).padStart(2, '0') + ':00'), h('span', { className: 'border-t border-[#E8E8ED]' })); }),
            h('div', { className: 'pointer-events-none absolute bottom-0 left-[64px] right-0 top-0 grid grid-cols-7' }, dashboardCalendarWeekDays.map(function (day) { return h('span', { key: day.dateKey, className: 'border-l border-[#E8E8ED]' }); })),
            h('div', { className: 'absolute bottom-0 left-[64px] right-0 top-0' }, dashboardCalendarWeekDays.reduce(function (nodes, day, dayIndex) { day.events.filter(function (event) { return getDashboardEventMinute(event.startTime) !== null; }).forEach(function (event) { var placement = getDashboardEventPlacement(event); if (placement) nodes.push(renderDashboardCalendarEvent(event, true, { left: 'calc(' + dayIndex * 100 / 7 + '% + 3px)', width: 'calc(' + 100 / 7 + '% - 6px)', top: placement.top + 'px', height: placement.height + 'px' })); }); return nodes; }, [])))));
    };
    var renderDashboardMonthView = function renderDashboardMonthView() {
      return h('div', null,
        h('div', { className: 'grid grid-cols-7 border-b border-[#E8E8ED] bg-[#FAFAFB]' }, ['\u4E00', '\u4E8C', '\u4E09', '\u56DB', '\u4E94', '\u516D', '\u65E5'].map(function (day) { return h('div', { key: day, className: 'border-l border-[#E8E8ED] px-2 py-2 text-center text-[11px] font-medium text-[#86868B] first:border-l-0' }, '\u5468' + day); })),
        h('div', { className: 'grid grid-cols-7' }, dashboardCalendarMonthDays.map(function (day) {
          var isToday = day.dateKey === dashboardTodayKey; return h('div', { key: day.dateKey, className: 'min-h-[126px] border-b border-l border-[#E8E8ED] p-2 first:border-l-0 ' + (day.currentMonth ? 'bg-white' : 'bg-[#FAFAFB]') },
            h('button', { type: 'button', onClick: function onClick() { setDashboardCalendarDate(day.dateKey); setDashboardCalendarView('day'); }, className: 'mb-1.5 inline-flex h-7 min-w-7 items-center justify-center rounded-full px-1 text-[12px] font-semibold ' + (isToday ? 'bg-[#0071E3] text-white' : day.currentMonth ? 'text-[#1D1D1F] hover:bg-[#F5F5F7]' : 'text-[#A1A1A6]') }, day.date.getDate()),
            h('div', { className: 'space-y-1' }, day.events.slice(0, 3).map(function (event) { return renderDashboardCalendarEvent(event, true); }), day.events.length > 3 && h('div', { className: 'px-1 text-[10px] text-[#86868B]' }, '+', day.events.length - 3, ' \u66F4\u591A')));
        })));
    };
    var renderDashboardDayModal = function renderDashboardDayModal() {
      if (!dashboardSelectedDay) return null;
      var selectedDate = new Date(dashboardSelectedDay + 'T12:00:00');
      var selectedEvents = calendarEventsByDate[dashboardSelectedDay] || [];
      var selectedDateLabel = ''.concat(selectedDate.getMonth() + 1, '\u6708').concat(selectedDate.getDate(), '\u65E5 \u661F\u671F').concat(['\u65E5', '\u4E00', '\u4E8C', '\u4E09', '\u56DB', '\u4E94', '\u516D'][selectedDate.getDay()]);
      return h('div', { className: 'fixed inset-0 z-[80] flex items-center justify-center bg-black/18 px-5 py-8 backdrop-blur-sm animate-fadeIn', onClick: function onClick() { return setDashboardSelectedDay(''); } },
        h('section', { className: 'w-full max-w-[560px] rounded-[26px] border border-[#E8E8ED] bg-white p-6 shadow-[0_28px_90px_rgba(0,0,0,0.18)]', onClick: function onClick(e) { return e.stopPropagation(); } },
          h('div', { className: 'flex items-start justify-between gap-4' },
            h('div', null, h('p', { className: 'text-[12px] font-semibold tracking-[0.08em] text-[#86868B]' }, '\u5F53\u65E5\u5B89\u6392'), h('h2', { className: 'mt-1 text-[25px] font-semibold tracking-[-0.03em] text-[#1D1D1F]' }, selectedDateLabel)),
            h('button', { type: 'button', onClick: function onClick() { return setDashboardSelectedDay(''); }, className: 'inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#F5F5F7] text-[18px] text-[#86868B] hover:text-[#1D1D1F]' }, '\u00D7')),
          h('div', { className: 'mt-5 space-y-2.5' }, selectedEvents.length > 0 ? selectedEvents.map(function (event, index) {
            return h('button', { key: event.type + event.title + index, type: 'button', onClick: function onClick() { setDashboardSelectedDay(''); return openCalendarEvent(event); }, className: 'flex w-full items-center gap-3 rounded-2xl border border-[#EFEFF2] bg-[#FAFAFB] px-4 py-3.5 text-left transition-colors hover:border-[#D2D2D7] hover:bg-white' },
              h('span', { className: 'h-2.5 w-2.5 shrink-0 rounded-full ' + (event.type === 'meeting' ? 'bg-[#0071E3]' : event.type === 'demandReview' ? 'bg-[#248A3D]' : event.type === 'versionReview' || event.type === 'versionLaunch' ? 'bg-[#5E5CE6]' : 'bg-[#FF9F0A]') }),
              h('div', { className: 'min-w-0 flex-1' }, h('div', { className: 'truncate text-[14px] font-semibold text-[#1D1D1F]' }, event.title || '\u672A\u547D\u540D'), h('div', { className: 'mt-1 truncate text-[12px] text-[#86868B]' }, getCalendarEventDisplay(event))),
              h('span', { className: 'shrink-0 text-[15px] text-[#86868B]' }, '\u203A'));
          }) : h('div', { className: 'flex min-h-[150px] items-center justify-center rounded-2xl border border-dashed border-[#DADAE0] bg-[#FAFAFB] px-6 text-center text-[13px] text-[#86868B]' }, '\u5F53\u5929\u6682\u65E0\u4E8B\u52A1\u3001\u4F1A\u8BAE\u6216\u8282\u70B9\u5B89\u6392\u3002')),
          selectedEvents.length > 0 && h('p', { className: 'mt-4 text-center text-[11px] text-[#86868B]' }, '\u70B9\u51FB\u5177\u4F53\u5B89\u6392\u53EF\u8FDB\u5165\u8BE6\u60C5')));
    };
    var weeklyMeetingTitle = getProductWeeklyMeetingTitle(dashboardTodayKey);
    var weeklyMeeting = (adminSpecialShells || []).find(function (special) {
      var fields = special && special.detail_fields || {};
      return special && getMeetingType(special) === '\u4EA7\u54C1\u5468\u4F1A' && (special.name === weeklyMeetingTitle || fields.product_weekly_range_end && String(fields.product_weekly_range_end).slice(0, 4) === dashboardTodayKey.slice(0, 4) && getMeetingIsoWeekNumber(fields.product_weekly_range_end) === getMeetingIsoWeekNumber(dashboardTodayKey));
    }) || null;
    var openQuickCreate = function openQuickCreate(type) {
      setCurrentTab('input');
      setAdminCreateMode(null);
      if (type === 'demand') {
        setInputOrigin({ label: '\u9700\u6C42\u6C60', returnTab: 'demand', demandOverviewMode: 'all' });
        return setSelectedInputCategory('__demandBugWizard');
      }
      if (type === 'affair') return setSelectedInputCategory('__dailyAffairWizard');
      if (type === 'meeting') return setSelectedInputCategory('__affairMeetingWizard');
      if (type === 'material') return setSelectedInputCategory('__materialRecordWizard');
      return setSelectedInputCategory(null);
    };
    var renderTodayColumn = function renderTodayColumn(title, count, toneClass, events, emptyText) {
      return h('section', { className: 'min-h-[300px] rounded-[24px] border border-[#E8E8ED] bg-white p-5 shadow-[0_12px_36px_rgba(0,0,0,0.028)]' },
        h('div', { className: 'flex items-center justify-between' }, h('div', { className: 'flex items-center gap-2.5' }, h('span', { className: 'h-2.5 w-2.5 rounded-full ' + toneClass }), h('h2', { className: 'text-[18px] font-semibold tracking-[-0.025em] text-[#1D1D1F]' }, title)), h('span', { className: 'rounded-full bg-[#F5F5F7] px-2.5 py-1 text-[12px] font-medium text-[#6E6E73]' }, count)),
        h('div', { className: 'mt-4 space-y-2.5' }, events.length > 0 ? events.slice(0, 5).map(function (event, index) { return h('button', { key: event.type + event.title + index, type: 'button', onClick: function onClick() { return openCalendarEvent(event); }, className: 'w-full rounded-2xl border border-[#EFEFF2] bg-[#FAFAFB] px-4 py-3 text-left transition-colors hover:border-[#D2D2D7] hover:bg-[#F5F5F7]' }, h('div', { className: 'flex items-start justify-between gap-3' }, h('span', { className: 'min-w-0 truncate text-[14px] font-semibold text-[#1D1D1F]' }, event.title || '\u672A\u547D\u540D'), event.startTime && h('span', { className: 'shrink-0 text-[12px] font-medium text-[#0071E3]' }, event.startTime)), h('div', { className: 'mt-1 truncate text-[12px] text-[#86868B]' }, getCalendarEventDisplay(event))); }) : h('div', { className: 'flex min-h-[210px] items-center justify-center rounded-2xl border border-dashed border-[#DADAE0] bg-[#FAFAFB] px-6 text-center text-[13px] leading-relaxed text-[#86868B]' }, emptyText)));
    };
    var quickCreateOptions = [{ key: 'demand', label: '\u9700\u6C42 / Bug', hint: '\u8FDB\u5165\u9700\u6C42\u6C60\u65B0\u5EFA', color: 'bg-[#EEF6FF] text-[#0071E3]' }, { key: 'affair', label: '\u65E5\u5E38\u4E8B\u52A1', hint: '\u8BB0\u5F55\u4ECA\u5929\u9700\u8981\u63A8\u8FDB\u7684\u4E8B', color: 'bg-[#FFF7EC] text-[#B26A00]' }, { key: 'meeting', label: '\u4F1A\u8BAE', hint: '\u9009\u62E9\u4F1A\u8BAE\u7C7B\u578B\u540E\u521B\u5EFA', color: 'bg-[#F2F0FF] text-[#5E5CE6]' }, { key: 'material', label: '\u8D44\u6599', hint: '\u6C89\u6DC0\u4E1A\u52A1\u77E5\u8BC6\u4E0E\u64CD\u4F5C\u8DEF\u5F84', color: 'bg-[#ECFDF3] text-[#067647]' }];
    var dashboardHeader = h('header', { className: 'flex flex-col gap-4 border-b border-[#E8E8ED] pb-6 md:flex-row md:items-end md:justify-between' },
      h('div', null,
        h('p', { className: 'text-[13px] font-semibold tracking-[0.08em] text-[#86868B]' }, '\u6BCF\u65E5\u5DE5\u4F5C\u53F0'),
        h('div', { className: 'mt-2 flex items-baseline gap-3' }, h('h1', { className: 'text-[34px] font-semibold tracking-[-0.04em] text-[#1D1D1F]' }, dashboardDateLabel), h('span', { className: 'text-[16px] text-[#86868B]' }, dashboardWeekLabel)),
        h('p', { className: 'mt-2 text-[14px] text-[#6E6E73]' }, '\u5148\u770B\u4ECA\u5929\uFF0C\u518D\u5904\u7406\u9700\u8981\u6301\u7EED\u63A8\u8FDB\u7684\u4E8B\u3002')),
      h('div', { className: 'flex flex-wrap gap-2' }, statCards.map(function (card) {
        return h('div', { key: card.label, className: 'rounded-full border border-[#E8E8ED] bg-white px-3.5 py-2 text-[12px] text-[#6E6E73]' }, card.label, h('span', { className: 'ml-2 font-semibold ' + card.tone }, card.value));
      })));
    var todayPanel = h('section', { className: 'mt-6 grid grid-cols-1 gap-4 lg:grid-cols-3' },
      renderTodayColumn('\u4ECA\u65E5\u4E8B\u52A1', todayAffairs.length, 'bg-[#FF9F0A]', todayAffairs, '\u4ECA\u5929\u6CA1\u6709\u5B89\u6392\u65E5\u5E38\u4E8B\u52A1\uFF0C\u53EF\u4EE5\u4ECE\u5FEB\u901F\u65B0\u5EFA\u5F00\u59CB\u8BB0\u5F55\u3002'),
      renderTodayColumn('\u4ECA\u65E5\u4F1A\u8BAE', todayMeetings.length, 'bg-[#0071E3]', todayMeetings, '\u4ECA\u5929\u6682\u65E0\u4F1A\u8BAE\u5B89\u6392\u3002'),
      renderTodayColumn('\u4ECA\u65E5\u8282\u70B9', todayMilestones.length, 'bg-[#5E5CE6]', todayMilestones, '\u4ECA\u5929\u6CA1\u6709\u9700\u6C42\u8BC4\u5BA1\u3001\u7248\u672C\u8BC4\u5BA1\u6216\u4E0A\u7EBF\u8282\u70B9\u3002'));
    var calendarPanel = null && h('section', { className: 'overflow-hidden rounded-[28px] border border-[#E0E0E5] bg-white shadow-[0_18px_60px_rgba(0,0,0,0.04)]' },
      h('header', { className: 'flex flex-col gap-4 border-b border-[#E8E8ED] px-5 py-4 xl:flex-row xl:items-center xl:justify-between' },
        h('div', { className: 'flex min-w-0 items-center gap-3' },
          h('button', { type: 'button', onClick: function onClick() { return shiftDashboardCalendarDate(-1); }, className: 'inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#E8E8ED] bg-white text-[20px] text-[#515154] hover:bg-[#F5F5F7]' }, '\u2039'),
          h('button', { type: 'button', onClick: function onClick() { return shiftDashboardCalendarDate(1); }, className: 'inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#E8E8ED] bg-white text-[20px] text-[#515154] hover:bg-[#F5F5F7]' }, '\u203A'),
          h('button', { type: 'button', onClick: function onClick() { return setDashboardCalendarDate(dashboardTodayKey); }, className: 'h-9 shrink-0 rounded-full border border-[#D2D2D7] bg-white px-4 text-[13px] font-medium text-[#1D1D1F] hover:bg-[#F5F5F7]' }, '\u4ECA\u5929'),
          h('div', { className: 'ml-1 min-w-0' }, h('h1', { className: 'truncate text-[24px] font-semibold tracking-[-0.035em] text-[#1D1D1F]' }, getDashboardCalendarTitle()), h('p', { className: 'mt-0.5 text-[11px] text-[#86868B]' }, '\u4F1A\u8BAE\u3001\u4E8B\u52A1\u548C\u7248\u672C\u8282\u70B9\u7EDF\u4E00\u6392\u7A0B'))),
        h('div', { className: 'flex flex-wrap items-center justify-between gap-3 xl:justify-end' },
          h('div', { className: 'flex items-center gap-3 text-[11px] text-[#6E6E73]' },
            h('span', { className: 'inline-flex items-center gap-1.5' }, h('span', { className: 'h-2 w-2 rounded-full bg-[#0071E3]' }), '\u4F1A\u8BAE'),
            h('span', { className: 'inline-flex items-center gap-1.5' }, h('span', { className: 'h-2 w-2 rounded-full bg-[#FF9F0A]' }), '\u4E8B\u52A1'),
            h('span', { className: 'inline-flex items-center gap-1.5' }, h('span', { className: 'h-2 w-2 rounded-full bg-[#5E5CE6]' }), '\u7248\u672C\u8282\u70B9')),
          h('div', { className: 'inline-flex rounded-xl bg-[#F5F5F7] p-1' }, [{ key: 'day', label: '\u5929' }, { key: 'week', label: '\u5468' }, { key: 'month', label: '\u6708' }].map(function (view) { var active = dashboardCalendarView === view.key; return h('button', { key: view.key, type: 'button', onClick: function onClick() { return setDashboardCalendarView(view.key); }, className: 'min-w-[54px] rounded-lg px-3 py-1.5 text-[12px] font-medium transition-all ' + (active ? 'bg-white text-[#1D1D1F] shadow-sm' : 'text-[#6E6E73] hover:text-[#1D1D1F]') }, view.label); })))),
      h('div', { className: 'bg-white' }, dashboardCalendarView === 'month' ? renderDashboardMonthView() : dashboardCalendarView === 'week' ? renderDashboardWeekView() : renderDashboardDayView()));
    var actionPanel = h('div', { className: 'rounded-[26px] border border-[#E8E8ED] bg-white p-6 shadow-[0_14px_42px_rgba(0,0,0,0.03)]' },
      h('div', { className: 'flex items-center justify-between' },
        h('div', null, h('h2', { className: 'text-[21px] font-semibold tracking-[-0.03em] text-[#1D1D1F]' }, '\u9700\u8981\u6211\u5904\u7406'), h('p', { className: 'mt-1 text-[12px] text-[#86868B]' }, '\u8D85\u671F\u3001\u5373\u5C06\u5230\u671F\u548C 7 \u5929\u672A\u66F4\u65B0\u7684\u5185\u5BB9')),
        h('span', { className: 'text-[13px] text-[#86868B]' }, actionItems.length, ' \u9879')),
      h('div', { className: 'mt-4 divide-y divide-[#EFEFF2]' }, actionItems.length > 0 ? actionItems.map(function (item, index) {
        return h('button', { key: item.type + item.title + index, type: 'button', onClick: function onClick() { return item.type === 'version' ? openVersion(item.raw) : item.type === 'special' ? openDashboardSpecial(item.raw) : openDashboardItem(item.raw); }, className: 'flex w-full items-center gap-4 py-3.5 text-left first:pt-1 last:pb-1' },
          h('span', { className: 'h-2.5 w-2.5 shrink-0 rounded-full ' + (item.priority === 0 ? 'bg-[#D70015]' : item.priority === 1 ? 'bg-[#FF9F0A]' : 'bg-[#86868B]') }),
          h('div', { className: 'min-w-0 flex-1' }, h('div', { className: 'truncate text-[14px] font-semibold text-[#1D1D1F]' }, item.title), h('div', { className: 'mt-0.5 truncate text-[12px] text-[#86868B]' }, item.meta)),
          h('span', { className: 'shrink-0 text-[12px] ' + (item.priority === 0 ? 'text-[#D70015]' : 'text-[#6E6E73]') }, item.note));
      }) : h('div', { className: 'rounded-2xl bg-[#F5F5F7]/65 px-5 py-8 text-center text-[13px] text-[#86868B]' }, '\u76EE\u524D\u6CA1\u6709\u8D85\u671F\u6216\u957F\u65F6\u95F4\u672A\u66F4\u65B0\u7684\u5185\u5BB9')));
    var quickCreatePanel = h('aside', { className: 'space-y-5' },
      h('section', { className: 'rounded-[26px] border border-[#E8E8ED] bg-white p-5 shadow-[0_14px_42px_rgba(0,0,0,0.03)]' },
        h('h2', { className: 'text-[18px] font-semibold text-[#1D1D1F]' }, '\u5FEB\u901F\u65B0\u5EFA'),
        h('div', { className: 'mt-4 grid grid-cols-2 gap-2.5' }, quickCreateOptions.map(function (option) {
          return h('button', { key: option.key, type: 'button', onClick: function onClick() { return openQuickCreate(option.key); }, className: 'rounded-2xl border border-[#EFEFF2] bg-[#FAFAFB] p-3 text-left hover:border-[#D2D2D7] hover:bg-white transition-colors' }, h('span', { className: 'inline-flex rounded-full px-2 py-1 text-[11px] font-semibold ' + option.color }, option.label), h('p', { className: 'mt-2 text-[11px] leading-relaxed text-[#86868B]' }, option.hint));
        }))),
      h('button', { type: 'button', onClick: function onClick() { return weeklyMeeting ? openDashboardSpecial(weeklyMeeting) : openQuickCreate('meeting'); }, className: 'w-full rounded-[26px] border border-[#D8D2FF] bg-gradient-to-br from-[#F7F5FF] to-white p-5 text-left shadow-[0_14px_42px_rgba(94,92,230,0.07)]' },
        h('div', { className: 'flex items-center justify-between gap-3' }, h('span', { className: 'rounded-full bg-[#E8E5FF] px-2.5 py-1 text-[11px] font-semibold text-[#5E5CE6]' }, '\u4EA7\u54C1\u5468\u4F1A'), h('span', { className: 'text-[11px] font-medium ' + (weeklyMeeting ? 'text-[#248A3D]' : 'text-[#86868B]') }, weeklyMeeting ? '\u672C\u5468\u5DF2\u751F\u6210' : '\u672C\u5468\u5F85\u751F\u6210')),
        h('h3', { className: 'mt-3 text-[16px] font-semibold text-[#1D1D1F]' }, weeklyMeeting ? weeklyMeeting.name : weeklyMeetingTitle),
        h('p', { className: 'mt-2 text-[12px] leading-relaxed text-[#6E6E73]' }, '\u6BCF\u5468\u4E94 13:00 \u81EA\u52A8\u6C47\u603B\u8FC7\u53BB 7 \u5929\u7684\u8DE8\u4E1A\u52A1\u7AEF\u9700\u6C42\u8FDB\u5C55\u3002')));
    var focusPanel = h('section', { className: 'mt-6 grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1.25fr)_minmax(360px,0.75fr)]' }, actionPanel, quickCreatePanel);
    var weekPanel = h('section', { className: 'mt-6 rounded-[26px] border border-[#E8E8ED] bg-white p-6 shadow-[0_14px_42px_rgba(0,0,0,0.025)]' },
      h('div', null, h('h2', { className: 'text-[21px] font-semibold tracking-[-0.03em] text-[#1D1D1F]' }, '\u672C\u5468\u8282\u594F'), h('p', { className: 'mt-1 text-[12px] text-[#86868B]' }, '\u4EC5\u5C55\u793A\u672C\u5468\uFF0C\u4E0D\u518D\u8BA9\u6574\u6708\u65E5\u5386\u5360\u636E\u9996\u9875\u4E3B\u4F53')),
      h('div', { className: 'mt-5 grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7' }, weekOverview.map(function (day) {
        var isToday = day.dateKey === dashboardTodayKey;
        return h('button', { key: day.dateKey, type: 'button', onClick: function onClick() { return setDashboardSelectedDay(day.dateKey); }, className: 'min-h-[118px] rounded-2xl border p-3 text-left transition-all hover:-translate-y-0.5 hover:border-[#A8A8AD] hover:shadow-[0_10px_24px_rgba(0,0,0,0.06)] ' + (isToday ? 'border-[#0071E3] bg-[#EEF6FF]' : 'border-[#EFEFF2] bg-[#FAFAFB]') },
          h('div', { className: 'flex items-center justify-between' }, h('span', { className: 'text-[12px] font-semibold ' + (isToday ? 'text-[#0071E3]' : 'text-[#515154]') }, '\u5468' + ['\u65E5', '\u4E00', '\u4E8C', '\u4E09', '\u56DB', '\u4E94', '\u516D'][day.date.getDay()]), h('span', { className: 'text-[12px] text-[#86868B]' }, day.date.getDate())),
          h('div', { className: 'mt-3 text-[24px] font-semibold tracking-[-0.04em] text-[#1D1D1F]' }, day.events.length),
          h('div', { className: 'mt-1 text-[11px] text-[#86868B]' }, day.events.length > 0 ? '\u9879\u65E5\u7A0B / \u8282\u70B9' : '\u6682\u65E0\u5B89\u6392'));
      })));
    var versionPanel = h('div', { className: 'rounded-[26px] border border-[#E8E8ED] bg-white p-6' },
      h('div', { className: 'flex items-center justify-between' }, h('h2', { className: 'text-[20px] font-semibold tracking-[-0.03em] text-[#1D1D1F]' }, '\u8FDB\u884C\u4E2D\u7248\u672C'), h('span', { className: 'text-[12px] text-[#86868B]' }, activeVersions.length, ' \u4E2A')),
      h('div', { className: 'mt-4 space-y-2.5' }, versionCards.length > 0 ? versionCards.slice(0, 4).map(function (version) {
        return h('button', { key: version.id || version.version_no, type: 'button', onClick: function onClick() { return openVersion(version); }, className: 'flex w-full items-center gap-4 rounded-2xl border border-[#EFEFF2] px-4 py-3 text-left hover:bg-[#FAFAFB]' },
          h('div', { className: 'min-w-0 flex-1' }, h('div', { className: 'truncate text-[14px] font-semibold text-[#1D1D1F]' }, version.version_no || '\u672A\u547D\u540D\u7248\u672C'), h('div', { className: 'mt-0.5 text-[12px] text-[#86868B]' }, version.system || '\u672A\u9009\u62E9\u7CFB\u7EDF', ' \u00B7 ', version.demands.length, ' \u6761\u9700\u6C42')),
          h('span', { className: 'shrink-0 rounded-full bg-[#EEF6FF] px-2.5 py-1 text-[11px] font-medium text-[#0071E3]' }, version.status || '\u89C4\u5212\u4E2D'));
      }) : h('div', { className: 'rounded-2xl bg-[#F5F5F7]/65 p-6 text-center text-[13px] text-[#86868B]' }, '\u5F53\u524D\u6682\u65E0\u8FDB\u884C\u4E2D\u7248\u672C')));
    var ongoingPanel = h('div', { className: 'rounded-[26px] border border-[#E8E8ED] bg-white p-6' },
      h('div', { className: 'flex items-center justify-between' }, h('h2', { className: 'text-[20px] font-semibold tracking-[-0.03em] text-[#1D1D1F]' }, '\u6301\u7EED\u63A8\u8FDB'), h('span', { className: 'text-[12px] text-[#86868B]' }, activeSpecials.length + activeAdminItems.length, ' \u9879')),
      h('div', { className: 'mt-4 space-y-2.5' },
        activeSpecials.slice(0, 2).map(function (special) {
          return h('button', { key: special.name, type: 'button', onClick: function onClick() { return openDashboardSpecial(special); }, className: 'flex w-full items-center justify-between gap-4 rounded-2xl border border-[#EFEFF2] px-4 py-3 text-left hover:bg-[#FAFAFB]' }, h('div', { className: 'min-w-0' }, h('div', { className: 'truncate text-[14px] font-semibold text-[#1D1D1F]' }, special.name), h('div', { className: 'mt-0.5 text-[12px] text-[#86868B]' }, special.special_type || '\u4E13\u9879')), h('span', { className: 'shrink-0 text-[11px] text-[#86868B]' }, formatShortDate(special.updated_at || special.created_at)));
        }),
        activeAdminItems.slice(0, 3).map(function (item) {
          return h('button', { key: item.id, type: 'button', onClick: function onClick() { return openDashboardItem(item); }, className: 'flex w-full items-center justify-between gap-4 rounded-2xl border border-[#EFEFF2] px-4 py-3 text-left hover:bg-[#FAFAFB]' }, h('div', { className: 'min-w-0' }, h('div', { className: 'truncate text-[14px] font-semibold text-[#1D1D1F]' }, item.title), h('div', { className: 'mt-0.5 text-[12px] text-[#86868B]' }, item.special || '\u65E5\u5E38\u4E8B\u52A1')), h('span', { className: 'shrink-0 text-[11px] text-[#86868B]' }, formatShortDate(item.updated_at || item.created_at)));
        }),
        activeSpecials.length + activeAdminItems.length === 0 && h('div', { className: 'rounded-2xl bg-[#F5F5F7]/65 p-6 text-center text-[13px] text-[#86868B]' }, '\u6682\u65E0\u8FDB\u884C\u4E2D\u7684\u4E13\u9879\u6216\u4E8B\u52A1')));
    var lowerPanel = h('section', { className: 'mt-6 grid grid-cols-1 gap-5 lg:grid-cols-2' }, versionPanel, ongoingPanel);
    return h('div', { className: 'w-full max-w-[1500px] mx-auto animate-scaleUp pb-16' }, dashboardHeader, todayPanel, focusPanel, weekPanel, lowerPanel, renderDashboardDayModal());
  };
  var renderDemandInputFields = function renderDemandInputFields() {
    var selectedBusinessSides = splitDemandBusinessSides(demandFields.business_side);
    var businessQuery = String(demandBusinessSideQuery || '').trim().toLowerCase();
    var businessOptions = DEMAND_BUSINESS_SIDE_OPTIONS.filter(function (option) {
      if (selectedBusinessSides.includes(option)) return false;
      if (!businessQuery) return true;
      return option.toLowerCase().includes(businessQuery) || charToPinyinInitials(option).toLowerCase().includes(businessQuery);
    }).slice(0, 8);
    var addPendingBusinessSide = function addPendingBusinessSide() {
      var value = String(demandBusinessSideQuery || '').trim();
      if (value) addDemandBusinessSide(value);
    };
    var priorityOptions = ['P0', 'P1', 'P2', 'P3'];
    var renderDemandFloatingSelect = function renderDemandFloatingSelect(label, value, onChange, options) {
      return /*#__PURE__*/React.createElement("div", {
        className: "floating-select-field"
      }, /*#__PURE__*/React.createElement("span", {
        className: "floating-select-label"
      }, label), /*#__PURE__*/React.createElement("select", {
        value: value,
        onChange: onChange,
        className: "floating-select-control"
      }, options.map(function (option) { return /*#__PURE__*/React.createElement("option", { key: option, value: option }, option); })));
    };
    return /*#__PURE__*/React.createElement(React.Fragment, null,
      /*#__PURE__*/React.createElement('section', { className: 'space-y-4' },
        /*#__PURE__*/React.createElement('div', { className: 'grid grid-cols-1 sm:grid-cols-2 gap-6' },
      React.createElement(FloatingInput, { type: 'text', label: tr('Requester', '提出人'), value: demandFields.requester || '', onChange: e => setDemandField('requester', e.target.value) }),
      renderDemandFloatingSelect('优先级', demandFields.priority || demandWizardPriority || 'P1', function (e) { return setDemandField('priority', e.target.value); }, priorityOptions),
      renderDemandFloatingSelect('规划状态', demandFields.status || '规划中', function (e) { return setDemandField('status', e.target.value); }, DEMAND_STATUS_OPTIONS)
    )
    ),
      /*#__PURE__*/React.createElement('section', { className: 'space-y-4' },
        /*#__PURE__*/React.createElement('div', { className: 'grid grid-cols-1 sm:grid-cols-2 gap-6' },
          /*#__PURE__*/React.createElement(FloatingInput, { type: 'date', label: '\u9700\u6C42\u63A5\u6536\u65F6\u95F4', value: demandFields.received_date || '', onChange: function onChange(e) { return setDemandField('received_date', e.target.value); } }),
          /*#__PURE__*/React.createElement(FloatingInput, { type: 'date', label: '\u671F\u671B\u4E0A\u7EBF\u65F6\u95F4', value: demandFields.expected_launch_date || '', onChange: function onChange(e) { return setDemandField('expected_launch_date', e.target.value); } })
    )
    ),
      /*#__PURE__*/React.createElement('section', { className: 'space-y-4' },
        /*#__PURE__*/React.createElement('div', {
      className: 'floating-combo-field ' + (selectedBusinessSides.length > 0 || demandBusinessSideQuery.trim() ? 'has-value ' : '') + 'relative min-h-[56px] rounded-[16px] border border-[#D2D2D7] bg-white px-3.5 py-2.5 transition-all flex flex-wrap items-center gap-2 cursor-text',
      onClick: function onClick(e) {
        var inputEl = e.currentTarget.querySelector('input');
        if (inputEl && document.activeElement !== inputEl) inputEl.focus();
      }
    },
          /*#__PURE__*/React.createElement('span', { className: 'floating-combo-label pointer-events-none' }, '关联业务方（选填）'),
      selectedBusinessSides.map(function (item) {
        return /*#__PURE__*/React.createElement('span', {
          key: item,
          className: 'inline-flex items-center gap-1.5 rounded-full bg-[#F5F5F7] border border-[#E8E8ED] px-2.5 py-1 text-[12px] font-medium text-[#1D1D1F] select-none hover:bg-[#E8E8ED] transition-colors'
        },
          item,
              /*#__PURE__*/React.createElement('button', {
            type: 'button',
            onClick: function onClick(e) {
              e.stopPropagation();
              removeDemandBusinessSide(item);
            },
            className: 'text-[#86868B] hover:text-[#D70015] font-bold text-[13px] leading-none'
          }, '\u00D7')
        );
      }),
          /*#__PURE__*/React.createElement('input', {
        value: demandBusinessSideQuery,
        onChange: function onChange(e) { setDemandBusinessSideQuery(e.target.value); setDemandBusinessSideFocus(true); },
        onFocus: function onFocus() { return setDemandBusinessSideFocus(true); },
        onBlur: function onBlur() { return setTimeout(function () { return setDemandBusinessSideFocus(false); }, 180); },
        onKeyDown: function onKeyDown(e) {
          if (e.key === 'Enter') {
            e.preventDefault();
            addPendingBusinessSide();
          } else if (e.key === 'Backspace' && !demandBusinessSideQuery && selectedBusinessSides.length > 0) {
            removeDemandBusinessSide(selectedBusinessSides[selectedBusinessSides.length - 1]);
          }
        },
        placeholder: selectedBusinessSides.length === 0 ? '\u8F93\u5165\u5173\u952E\u8BCD\u5339\u914D\uFF0C\u652F\u6301\u591A\u9009' : '',
        className: 'min-w-[120px] flex-1 border-0 bg-transparent p-0 text-[13px] text-[#1D1D1F] outline-none placeholder:text-[#C7C7CC] h-7'
      }),
      demandBusinessSideFocus && (businessOptions.length > 0 || demandBusinessSideQuery.trim()) && /*#__PURE__*/React.createElement('div', {
        className: 'absolute left-0 right-0 top-full z-50 mt-2 rounded-2xl border border-[#E8E8ED] bg-white p-2 shadow-[0_18px_45px_rgba(0,0,0,0.10)]'
      },
        businessOptions.map(function (option) {
          return /*#__PURE__*/React.createElement('button', {
            key: option,
            type: 'button',
            onMouseDown: function onMouseDown(e) { e.preventDefault(); addDemandBusinessSide(option); },
            className: 'block w-full rounded-xl px-3 py-2 text-left text-[13px] text-[#1D1D1F] hover:bg-[#F5F5F7]'
          }, option);
        }),
        demandBusinessSideQuery.trim() && !businessOptions.includes(demandBusinessSideQuery.trim()) && /*#__PURE__*/React.createElement('button', {
          type: 'button',
          onMouseDown: function onMouseDown(e) { e.preventDefault(); addPendingBusinessSide(); },
          className: 'mt-1 block w-full rounded-xl px-3 py-2 text-left text-[13px] text-[#0071E3] hover:bg-[#F5F5F7]'
        }, '\u6DFB\u52A0\uFF1A', demandBusinessSideQuery.trim())
      )
    )
    ),
      /*#__PURE__*/React.createElement('section', { className: 'space-y-4' },
        /*#__PURE__*/React.createElement('div', { className: 'demand-brief-field' }, /*#__PURE__*/React.createElement(FloatingTextarea, {
      label: '\u9700\u6C42\u7B80\u8FF0',
      value: inputLog,
      onChange: function onChange(e) { return setInputLog(e.target.value); },
      rows: 4
    }))
    )
    );
  };
  var isMeetingMinutesEditingInInput = currentTab === 'input' && meetingMinutesEditMode && isMeetingRecordType(versionSpecialWizardSpecialType);
  var openTopMenuHome = function openTopMenuHome(tab, inputCategory) {
    persistOtherAffairWorkBeforeLeave();
    linkedDemandReturnRef.current = null;
    setInputOrigin(null);
    setCurrentTab(tab);
    setFocusTask(tab === "wenyuan" ? {ts:Date.now()} : null);
    window.scrollTo(0, 0);
    setSelectedInputCategory(inputCategory || null);
    setAdminCreateMode(null);
    setActiveItemPage(null);
    setActiveSpecialPage(null);
    setActiveVersionPage(null);
    setActiveVersionManageSystem(null);
    setActiveSpecialManage(false);
    setDetailItem(null);
    setPreviewItem(null);
    setIsSearchOpen(false);
    setSearchQuery('');
    setSelectedAdminSpecials([]);
    setSelectedAdminParties([]);
    setSelectedAdminTypes([]);
    setSelectedDemandVersions([]);
    setSelectedDemandProgresses([]);
    setSelectedDemandSystems([]);
    setDemandThemeFilterQuery('');
    setExpandedAdminFilter(null);
  };
  if (!desktopDataReady) {
    return React.createElement('main', { className: 'min-h-screen grid place-items-center bg-[#F3F6FB] p-6 text-center' },
      loadFailed ? React.createElement('div', { role: 'alert' },
        React.createElement('h2', { className: 'font-semibold text-lg' }, tr('Could not load local data', '本地数据读取失败')),
        React.createElement('p', { className: 'my-3 text-sm text-slate-600' }, tr('Editing and saving are paused to protect your data.', '为保护已有数据，已暂停编辑和保存。')),
        React.createElement('button', {
          type: 'button', className: 'rounded-lg bg-[#0022AB] text-white px-4 py-2',
          onClick: function () { window.location.reload(); }
        }, tr('Retry', '重新加载'))
      ) : React.createElement('p', { role: 'status' }, tr('Loading local data…', '正在读取本地数据…'))
    );
  }
  return React.createElement(React.Fragment, null,
    React.createElement('datalist', { id: 'korin-requesters' },
      Array.from(new Set(items.map(it => String(it.demand_fields?.requester || '').trim()).filter(Boolean)))
        .map(name => React.createElement('option', { key: name, value: name }))),
    saveConflict && React.createElement('div', {
      role: 'alert', className: 'fixed top-2 left-1/2 -translate-x-1/2 z-[99999] bg-amber-50 border border-amber-300 text-amber-900 shadow px-4 py-2 rounded-lg max-w-2xl text-sm'
    }, saveConflict,
      React.createElement('button', {
        type: 'button', className: 'ml-3 underline font-medium',
        onClick: function () { window.location.reload(); }
      }, tr('Reload page', '重新加载'))),
    !saveConflict && saveFailed && React.createElement('div', {
      role: 'alert', className: 'fixed top-2 left-1/2 -translate-x-1/2 z-[99999] bg-red-50 text-red-800 shadow px-4 py-2 rounded-lg'
    }, tr('Changes not saved. Keep this page open.', '更改未保存，请先保留当前页面。'),
      React.createElement('button', {
        type: 'button', className: 'ml-3 underline',
        onClick: function () { saveSnapshot(items, adminSpecialShells, versionRecords); }
      }, tr('Retry save', '重新保存'))),
    /*#__PURE__*/React.createElement("div", {
    className: "min-h-screen w-full flex flex-col items-center " + (currentTab === 'demand' && demandOverviewMode === 'plan' ? "pb-0" : "pb-16") + " bg-[#F3F6FB]"
  }, /*#__PURE__*/React.createElement("main", {
    className: "w-full ".concat(currentTab === 'archive' ? 'max-w-[1500px]' : ['weekly', 'inbox', 'calendar', 'review', 'analysis', 'goals', 'align', 'demand', 'business', 'intelligent', 'tech', 'admin', 'wenyuan', 'settings', 'meeting', 'library'].includes(currentTab) || currentTab === 'input' && (!selectedInputCategory || selectedInputCategory === '__demandBugWizard' || selectedInputCategory === '__affairMeetingWizard' || selectedInputCategory === '__dailyAffairWizard' || selectedInputCategory === '__quickNote' || selectedInputCategory === '__materialRecordWizard' || selectedInputCategory === '__versionSpecialWizard' || selectedInputCategory === '__aiAssistant' || isDemandCategory(selectedInputCategory) || selectedInputCategory === '\u884C\u653F' && adminCreateMode !== 'affair') ? 'max-w-[1440px]' : 'max-w-3xl', " px-4 mt-2 flex-1 ").concat(isSearchOpen ? 'pointer-events-none' : '')
  }, currentTab === 'input' && !selectedInputCategory && /*#__PURE__*/React.createElement("div", {
    className: "w-full min-h-[520px] flex flex-col items-center pt-14 pb-16 animate-scaleUp"
  }, /*#__PURE__*/React.createElement("h1", {
    className: "text-[28px] font-semibold tracking-[-0.03em] text-[#1D1D1F] text-center"
  }, "\u4FE1\u606F\u5F55\u5165"), /*#__PURE__*/React.createElement("p", {
    className: "mt-4 text-[16px] leading-relaxed text-[#6E6E73] text-center"
  }, "\u9009\u62E9\u9700\u8981\u5F55\u5165\u7684\u9700\u6C42\u6216\u65E5\u5E38\u4E8B\u52A1\u7C7B\u578B"), false && /*#__PURE__*/React.createElement("form", {
    onSubmit: function onSubmit(e) {
      e.preventDefault();
      createAndApplyAiDraft();
    },
    className: "mt-8 w-full max-w-5xl"
  }, /*#__PURE__*/React.createElement("div", {
    className: "rounded-[26px] border border-[#E8E8ED] bg-white/95 p-3 shadow-[0_18px_55px_rgba(0,0,0,0.045)]"
  }, /*#__PURE__*/React.createElement("textarea", {
    value: aiPrompt,
    onChange: function onChange(e) { return setAiPrompt(e.target.value); },
    rows: 3,
    placeholder: "\u7C98\u8D34\u4E00\u6BB5\u8981\u5F55\u5165\u7684\u9700\u6C42\u3001Bug\u3001\u65E5\u5E38\u4E8B\u52A1\u3001\u4F1A\u8BAE\u6C9F\u901A\u3001\u7248\u672C\u6216\u4E13\u9879\u63CF\u8FF0\uFF0CAI \u4F1A\u81EA\u52A8\u8FDB\u5165\u5BF9\u5E94\u521B\u5EFA\u9875\u3002",
    className: "block w-full resize-none rounded-[20px] border-0 bg-[#F5F5F7]/70 px-5 py-4 text-[15px] leading-relaxed text-[#1D1D1F] outline-none placeholder:text-[#86868B] focus:bg-[#F5F5F7]"
  }), /*#__PURE__*/React.createElement("div", {
    className: "mt-3 flex items-center justify-between gap-3 px-2 pb-1"
  }, /*#__PURE__*/React.createElement("span", {
    className: "text-[13px] text-[#86868B]"
  }, aiBusy ? "AI \u6B63\u5728\u89E3\u6790..." : "AI \u89E3\u6790\u540E\u5C06\u76F4\u63A5\u6253\u5F00\u5BF9\u5E94\u521B\u5EFA\u9875"), /*#__PURE__*/React.createElement("button", {
    type: "submit",
    disabled: aiBusy || !aiPrompt.trim(),
    className: "shrink-0 rounded-full bg-[#1D1D1F] px-5 py-2 text-[14px] font-semibold text-white transition-colors hover:bg-black disabled:cursor-not-allowed disabled:bg-[#C7C7CC]"
  }, aiBusy ? "\u89E3\u6790\u4E2D" : "AI \u667A\u80FD\u5F55\u5165")))), /*#__PURE__*/React.createElement("div", {
    className: "mt-10 grid grid-cols-1 md:grid-cols-3 gap-8 w-full max-w-6xl"
  }, [{
    title: "\u9700\u6C42/Bug", desc: "\u8BB0\u5F55\u9700\u6C42\u3001Bug\u3001\u4F18\u5316\u6539\u9020\u4E0E\u4E1A\u52A1\u5BF9\u63A5\u3002", color: "#5E5CE6", type: "demandBug"
  }, {
    title: "\u4E8B\u52A1/\u4F1A\u8BAE", desc: "\u5F55\u5165\u65E5\u5E38\u4E8B\u52A1\u3001\u4F1A\u8BAE\u6C9F\u901A\u4E0E\u7EAA\u8981\u5F85\u529E\u3002", color: "#FF9F0A", type: "affairMeeting"
  }, {
    title: "\u7248\u672C/\u4E13\u9879", desc: "\u7BA1\u7406\u7248\u672C\u89C4\u5212\u6216\u521B\u5EFA\u4E13\u9879\uFF0C\u7EDF\u4E00\u6536\u7EB3\u5173\u8054\u4E8B\u9879\u3002", color: "#FF3B7A", type: "versionSpecial"
  }].map(function (card) {
    return /*#__PURE__*/React.createElement("button", {
      key: card.type,
      type: "button",
      onClick: function onClick() {
        if (card.type === 'affairMeeting') {
          return handleSelectCategory('__affairMeetingWizard');
        }
        if (card.type === 'versionSpecial') {
          return handleSelectCategory('__versionSpecialWizard');
        }
        if (card.type === 'demandBug') return handleSelectCategory('__demandBugWizard');
        return handleSelectCategory(card.title);
      },
      className: "group relative overflow-hidden min-h-[188px] rounded-[14px] bg-white/92 border border-white/70 shadow-[0_18px_60px_rgba(0,0,0,0.045)] px-9 py-8 text-left transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_24px_70px_rgba(0,0,0,0.075)] active:scale-[0.99]"
    }, /*#__PURE__*/React.createElement("div", {
      className: "absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300",
      style: { backgroundColor: card.color }
    }), /*#__PURE__*/React.createElement("div", {
      className: "relative z-10 w-12 h-12 rounded-full flex items-center justify-center mb-6 transition-all duration-300 group-hover:scale-105 group-hover:bg-transparent group-hover:ring-2 group-hover:ring-white",
      style: { backgroundColor: card.color }
    }, /*#__PURE__*/React.createElement("svg", {
      className: "w-6 h-6 text-white", fill: "none", stroke: "currentColor", strokeWidth: "2.3", viewBox: "0 0 24 24"
    }, card.type === 'business' ? /*#__PURE__*/React.createElement("path", { strokeLinecap: "round", strokeLinejoin: "round", d: "M12 4l7 14H5L12 4zm0 6v5" }) : card.type === 'intelligent' ? /*#__PURE__*/React.createElement("path", { strokeLinecap: "round", strokeLinejoin: "round", d: "M12 5l7 12H5L12 5zm-2 8a2 2 0 104 0 2 2 0 00-4 0z" }) : card.type === 'tech' ? /*#__PURE__*/React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("rect", { x: "5", y: "5", width: "6", height: "6", rx: "1.5", fill: "currentColor", stroke: "none" }), /*#__PURE__*/React.createElement("rect", { x: "13", y: "13", width: "6", height: "6", rx: "1.5", fill: "currentColor", stroke: "none" }), /*#__PURE__*/React.createElement("path", { strokeLinecap: "round", d: "M15 5h3v3M9 19H6v-3" })) : /*#__PURE__*/React.createElement("path", { strokeLinecap: "round", strokeLinejoin: "round", d: "M8 7h8M8 12h8M8 17h5M6 3h12a2 2 0 012 2v14a2 2 0 01-2 2H6a2 2 0 01-2-2V5a2 2 0 012-2z" }))), /*#__PURE__*/React.createElement("div", {
      className: "relative z-10 text-[21px] leading-tight font-semibold tracking-[-0.02em] text-[#1D1D1F] transition-colors duration-300 group-hover:text-white"
    }, card.title), /*#__PURE__*/React.createElement("p", {
      className: "relative z-10 mt-2 text-[15px] leading-[1.45] text-[#86868B] transition-colors duration-300 group-hover:text-white/90"
    }, card.desc));
  }))), currentTab === 'input' && (selectedInputCategory === '__demandBugWizard' || demandWizardFormReady && isDemandCategory(selectedInputCategory)) && renderDemandBugWizard(), currentTab === 'input' && selectedInputCategory === '__affairMeetingWizard' && renderAffairMeetingWizard(), currentTab === 'input' && selectedInputCategory === '__dailyAffairWizard' && renderDailyAffairWizard(), currentTab === 'input' && selectedInputCategory === '__quickNote' && renderQuickNoteForm(), currentTab === 'input' && selectedInputCategory === '__materialRecordWizard' && renderMaterialRecordWizard(), currentTab === 'input' && selectedInputCategory === '__versionSpecialWizard' && renderVersionSpecialWizard(), currentTab === 'input' && selectedInputCategory === '__aiAssistant' && renderAiAssistant(), currentTab === 'input' && selectedInputCategory === '行政' && adminCreateMode !== 'affair' && renderAdminCreateLanding(), currentTab === 'input' && selectedInputCategory && selectedInputCategory !== '__demandBugWizard' && selectedInputCategory !== '__affairMeetingWizard' && selectedInputCategory !== '__dailyAffairWizard' && selectedInputCategory !== '__quickNote' && selectedInputCategory !== '__materialRecordWizard' && selectedInputCategory !== '__versionSpecialWizard' && selectedInputCategory !== '__aiAssistant' && !(demandWizardFormReady && isDemandCategory(selectedInputCategory)) && (selectedInputCategory !== '行政' || adminCreateMode === 'affair') && /*#__PURE__*/React.createElement("div", {
    className: selectedInputCategory === '行政' && adminCreateMode === 'affair' || isDemandCategory(selectedInputCategory) ? "w-full max-w-[1224px] mx-auto px-2 -mt-10 pb-16 animate-scaleUp" : "w-full flex flex-col items-center py-8 animate-scaleUp"
  }, selectedInputCategory === '行政' && adminCreateMode === 'affair' && /*#__PURE__*/React.createElement("div", {
    className: "min-h-[72px] pt-2 flex items-center justify-between border-b border-[#D2D2D7] px-2",
    style: { backgroundColor: "rgba(245, 245, 247, 0.4)", boxShadow: "0 0 0 100vmax rgba(245, 245, 247, 0.4)", clipPath: "inset(0 -100vmax)" }
  }, /*#__PURE__*/React.createElement("h1", {
    className: "text-[18px] font-extrabold leading-6 tracking-[-0.015em] text-[#1D1D1F]"
  }, matchedItemId || editReturnItem ? "事务详情" : getInputOriginTitle("创建其他事务")), /*#__PURE__*/React.createElement("button", {
    type: "button",
    onClick: function onClick() {
      if (editReturnItem) return saveAdminAffairAndReturn();
      returnToInputOrigin(function () { return handleSelectCategory(null); });
    },
    className: "rounded-full bg-[#0071E3] px-4 py-1 text-[12px] font-normal text-white hover:bg-[#0066CC] transition-colors"
  }, "返回")), selectedInputCategory === '\u884C\u653F' && adminCreateMode === 'affair' && !editReturnItem && !matchedItemId && /*#__PURE__*/React.createElement("div", {
    className: "mt-5 rounded-[14px] border border-[#D2D2D7] bg-[#F5F5F7] px-8 py-5 flex items-center justify-between gap-6"
  }, /*#__PURE__*/React.createElement("div", {
    className: "text-[17px] leading-relaxed text-[#1D1D1F]"
  }, "\u6B63\u5728\u521B\u5EFA ", /*#__PURE__*/React.createElement("span", {
    className: "font-semibold"
  }, "\u65E5\u5E38\u4E8B\u52A1"), " \u4E8B\u52A1"), /*#__PURE__*/React.createElement("button", {
    type: "button",
    onClick: function onClick() { return handleSelectCategory('__dailyAffairWizard'); },
    className: "shrink-0 rounded-full bg-[#F5B400] px-6 py-2.5 text-[14px] font-semibold text-[#1D1D1F] shadow-[inset_0_-2px_0_rgba(0,0,0,0.18),0_8px_18px_rgba(245,180,0,0.18)] ring-1 ring-[#8A5A00]/70 hover:bg-[#FFC233] transition-colors"
  }, "\u8FD4\u56DE\u4FEE\u6539")), isDemandCategory(selectedInputCategory) && /*#__PURE__*/React.createElement("div", {
    className: "min-h-[72px] pt-2 flex items-center justify-between border-b border-[#D2D2D7] px-2",
    style: { backgroundColor: "rgba(245, 245, 247, 0.4)", boxShadow: "0 0 0 100vmax rgba(245, 245, 247, 0.4)", clipPath: "inset(0 -100vmax)" }
  }, /*#__PURE__*/React.createElement("h1", {
    className: "text-[18px] font-extrabold leading-6 tracking-[-0.015em] text-[#1D1D1F]"
  }, getInputOriginTitle("需求/Bug")), /*#__PURE__*/React.createElement("button", {
    type: "button",
    onClick: returnToEditSource,
    className: "rounded-full bg-[#0071E3] px-4 py-1 text-[12px] font-normal text-white hover:bg-[#0066CC] transition-colors"
  }, "返回")), isDemandCategory(selectedInputCategory) && !matchedItemId && /*#__PURE__*/React.createElement("div", {
    className: "mt-5 rounded-[14px] border border-[#D2D2D7] bg-[#F5F5F7] px-8 py-5 flex items-center justify-between gap-6"
  }, /*#__PURE__*/React.createElement("div", {
    className: "text-[17px] leading-relaxed text-[#1D1D1F]"
  }, editReturnItem ? "正在更新 " : "正在创建 ", /*#__PURE__*/React.createElement("span", {
    className: "font-semibold"
  }, demandWizardSystem || selectedInputCategory), " 的 ", /*#__PURE__*/React.createElement("span", {
    className: "font-semibold"
  }, (demandFields.priority || demandWizardPriority || "P1") + "级 " + (editReturnItem ? "" : "新") + (demandWizardType || demandFields.record_type || demandFields.demand_type || "需求"))), /*#__PURE__*/React.createElement("button", {
    type: "button",
    onClick: function onClick() {
      setSelectedInputCategory("__demandBugWizard");
      setAdminCreateMode(null);
      setDemandWizardLoading(false);
      setDemandWizardFormReady(false);
    },
    className: "shrink-0 rounded-full bg-[#0071E3] px-6 py-2.5 text-[14px] font-semibold text-white hover:bg-[#0066CC] transition-colors"
  }, "返回修改")), /*#__PURE__*/React.createElement("h1", {
    style: selectedInputCategory === '行政' && adminCreateMode === 'affair' || isDemandCategory(selectedInputCategory) ? {
      fontSize: isDemandCategory(selectedInputCategory) ? '28px' : '34px',
      fontWeight: '700',
      letterSpacing: '-0.02em',
      color: '#1D1D1F',
      fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif',
      textAlign: 'left',
      margin: isDemandCategory(selectedInputCategory) ? '2.5rem auto 1.5rem auto' : '2.5rem auto 0.75rem auto',
      maxWidth: '768px',
      width: '100%',
      padding: '0 1.5rem'
    } : {
      fontSize: 'clamp(1.6rem, 3.6vw, 2.25rem)',
      fontWeight: '700',
      letterSpacing: '-0.02em',
      color: '#1D1D1F',
      fontFamily: '-apple-system, BlinkMacSystemFont, "SF Pro Display", sans-serif',
      textAlign: 'center',
      marginBottom: '0.85rem'
    }
  }, selectedInputCategory === '行政' && adminCreateMode === 'affair' ? matchedItemId || editReturnItem ? '更新事务信息' : '创建新的事务' : isDemandCategory(selectedInputCategory) ? '详细信息录入' : /*#__PURE__*/React.createElement(React.Fragment, null, "\u6B63\u5728\u5F55\u5165 ", selectedInputCategory, " \u7684", inputItemTypeName, "\u4FE1\u606F")), !isDemandCategory(selectedInputCategory) && /*#__PURE__*/React.createElement("p", {
    style: selectedInputCategory === '行政' && adminCreateMode === 'affair' ? {
      fontSize: '14px',
      color: '#86868B',
      textAlign: 'left',
      margin: '0 auto 2.5rem auto',
      maxWidth: '768px',
      width: '100%',
      padding: '0 1.5rem',
      lineHeight: '1.7'
    } : {
      fontSize: 'clamp(0.95rem, 1.8vw, 1.05rem)',
      color: '#86868B',
      textAlign: 'center',
      marginBottom: '3.5rem',
      maxWidth: '600px',
      lineHeight: '1.5'
    }
  }, selectedInputCategory === '行政' && adminCreateMode === 'affair' ? matchedItemId || editReturnItem ? '更新事务状态、关联信息，并补充本次最新进展。' : '新建一个具体事务，可以归属到已有专项，也可以作为非专项事务单独记录。' : isDemandCategory(selectedInputCategory) ? '\u8BF7\u8BB0\u5F55\u9700\u6C42\u5185\u5BB9\u3001\u4E1A\u52A1\u5BF9\u63A5\u3001\u8BA1\u5212\u8282\u594F\u4E0E\u98CE\u9669\u5907\u6CE8\u3002' : '\u8BF7\u8BB0\u5F55\u884C\u653F\u4E8B\u52A1\u3001\u529E\u7406\u8FDB\u5C55\u3001\u5173\u8054\u65B9\u4E0E\u5FC5\u8981\u9644\u4EF6\u3002'), /*#__PURE__*/React.createElement("form", {
    onSubmit: handleInsertSubmit,
    className: selectedInputCategory === '行政' && adminCreateMode === 'affair' || isDemandCategory(selectedInputCategory) ? "w-full max-w-3xl px-6 mx-auto space-y-6" : "w-full max-w-xl px-6 space-y-6"
  }, /*#__PURE__*/React.createElement("div", {
    className: "relative w-full"
  }, /*#__PURE__*/React.createElement(FloatingInput, {
    label: isDemandCategory(selectedInputCategory) ? "\u9700\u6C42\u5185\u5BB9 *" : selectedInputCategory === '\u884C\u653F' ? "\u4E8B\u52A1\u6807\u9898 *" : "\u65E5\u5E38\u4E8B\u52A1 *",
    value: inputTitle,
    onChange: function onChange(e) {
      return handleTitleChange(e.target.value);
    },
    onFocus: function onFocus() {
      return setShowTitleSuggestions(true);
    },
    onBlur: function onBlur() {
      return setTimeout(function () {
        return setShowTitleSuggestions(false);
      }, 200);
    },
    required: true
  }), showTitleSuggestions && titleSuggestions.length > 0 && /*#__PURE__*/React.createElement("div", {
    className: "absolute left-0 right-0 mt-1 bg-white border border-[#E8E8ED]/85 rounded-xl shadow-[0_12px_36px_rgba(0,0,0,0.08)] z-50 max-h-60 overflow-y-auto p-2"
  }, titleSuggestions.map(function (item) {
    return /*#__PURE__*/React.createElement("div", {
      key: item.id,
      onMouseDown: function onMouseDown() {
        setMatchedItemId(item.id);
        setInputTitle(item.title);
        setInputLog('');
        var prefilledParty = item.associated_party ? item.associated_party.split(/[,\/]/).map(function (p) {
          return p.trim();
        }).filter(Boolean) : [];
        setInputParty(prefilledParty);
        setInputPartyQuery('');
        var prefilledSpecial = item.special ? item.special.split(/[,\/]/).map(function (p) {
          return p.trim();
        }).filter(Boolean) : [];
        setInputSpecial(prefilledSpecial);
        setInputSpecialQuery('');
        setInputDate(getLocalDateKey(new Date()));
        setDemandFields(_objectSpread(_objectSpread({}, item.demand_fields || createEmptyDemandFields()), {}, { business_side: item.demand_fields && (item.demand_fields.business_side || item.demand_fields.owner) || '' }));
        setInputAttachments([]);
        setShowTitleSuggestions(false);
      },
      className: "flex items-center gap-3 p-2.5 rounded-lg hover:bg-[#F5F5F7] cursor-pointer text-sm text-[#1D1D1F] transition-colors"
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-[#86868B]"
    }, /*#__PURE__*/React.createElement("svg", {
      className: "w-4 h-4",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: "2",
      viewBox: "0 0 24 24"
    }, /*#__PURE__*/React.createElement("path", {
      strokeLinecap: "round",
      strokeLinejoin: "round",
      d: "M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
    }))), /*#__PURE__*/React.createElement("span", {
      className: "truncate"
    }, highlightText(item.title, inputTitle)), /*#__PURE__*/React.createElement("span", {
      className: "text-[10px] text-[#86868B] ml-auto bg-[#F5F5F7] px-2 py-0.5 rounded-md border border-[#E8E8ED]/30 flex-shrink-0"
    }, item.tags));
  }))), isDemandCategory(selectedInputCategory) && renderDemandInputFields(), !isDemandCategory(selectedInputCategory) && /*#__PURE__*/React.createElement("div", {
    className: "grid grid-cols-1 sm:grid-cols-2 gap-6"
  }, /*#__PURE__*/React.createElement("div", {
    className: "relative"
  }, /*#__PURE__*/React.createElement(FloatingTagInput, {
    label: selectedInputCategory === '行政' ? "归属专项" : "\u4E13\u9879",
    tags: inputSpecial,
    setTags: setInputSpecial,
    inputValue: inputSpecialQuery,
    setInputValue: setInputSpecialQuery,
    onKeyDown: function onKeyDown(e) {
      if (e.key === 'Enter') {
        e.preventDefault();
        var val = inputSpecialQuery.trim();
        if (val && !inputSpecial.includes(val)) {
          setInputSpecial(selectedInputCategory === '行政' && adminCreateMode === 'affair' ? [val] : [].concat(_toConsumableArray(inputSpecial), [val]));
          setInputSpecialQuery('');
          setShowSpecialSuggestions(false);
        }
      } else if (e.key === 'Backspace' && !inputSpecialQuery && inputSpecial.length > 0) {
        setInputSpecial(inputSpecial.slice(0, -1));
      }
    },
    onFocus: function onFocus() {
      return setShowSpecialSuggestions(true);
    },
    onBlur: function onBlur() {
      return setTimeout(function () {
        return setShowSpecialSuggestions(false);
      }, 200);
    }
  }), showSpecialSuggestions && specialSuggestions.length > 0 && /*#__PURE__*/React.createElement("div", {
    className: "absolute left-0 right-0 mt-1 bg-white border border-[#E8E8ED]/85 rounded-xl shadow-[0_12px_36px_rgba(0,0,0,0.08)] z-50 max-h-48 overflow-y-auto p-2"
  }, specialSuggestions.map(function (sp, idx) {
    return /*#__PURE__*/React.createElement("div", {
      key: idx,
      onMouseDown: function onMouseDown() {
        if (!inputSpecial.includes(sp)) {
          setInputSpecial(selectedInputCategory === '行政' && adminCreateMode === 'affair' ? [sp] : [].concat(_toConsumableArray(inputSpecial), [sp]));
        }
        setInputSpecialQuery('');
        setShowSpecialSuggestions(false);
      },
      className: "flex items-center gap-3 p-2.5 rounded-lg hover:bg-[#F5F5F7] cursor-pointer text-sm text-[#1D1D1F] transition-colors"
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-[#86868B]"
    }, /*#__PURE__*/React.createElement("svg", {
      className: "w-3.5 h-3.5",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: "2",
      viewBox: "0 0 24 24"
    }, /*#__PURE__*/React.createElement("path", {
      strokeLinecap: "round",
      strokeLinejoin: "round",
      d: "M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
    }))), /*#__PURE__*/React.createElement("span", {
      className: "truncate"
    }, highlightText(sp, inputSpecialQuery)));
  }))), selectedInputCategory === '行政' && /*#__PURE__*/React.createElement("div", {
    className: "admin-affair-status-field relative h-[56px] rounded-xl border border-[#D2D2D7] bg-white px-4 pt-[21px] transition-colors focus-within:border-[#0071E3]"
  }, /*#__PURE__*/React.createElement("label", {
    className: "absolute left-4 top-[6px] text-[11px] font-medium text-[#86868B]"
  }, "当前状态"), /*#__PURE__*/React.createElement("select", {
    id: "admin-affair-status-input",
    defaultValue: matchedItemId ? (items.find(function (item) { return item.id === matchedItemId; }) || {}).status || '处理中' : '处理中',
    className: "admin-affair-status-select w-full h-6 border-0 bg-transparent p-0 pr-8 text-[13px] font-normal text-[#1D1D1F] outline-none appearance-none"
  }, /*#__PURE__*/React.createElement("option", {
    value: "等待处理"
  }, "待开始"), /*#__PURE__*/React.createElement("option", {
    value: "处理中"
  }, "进行中"), /*#__PURE__*/React.createElement("option", {
    value: "处理完毕"
  }, "已完成"), /*#__PURE__*/React.createElement("option", {
    value: "取消"
  }, "已取消")), /*#__PURE__*/React.createElement("svg", {
    className: "pointer-events-none absolute right-4 top-[29px] h-3.5 w-3.5 text-[#1D1D1F]",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: "2",
    viewBox: "0 0 24 24"
  }, /*#__PURE__*/React.createElement("path", {
    strokeLinecap: "round",
    strokeLinejoin: "round",
    d: "M19 9l-7 7-7-7"
  }))), !(selectedInputCategory === '行政' && adminCreateMode === 'affair' && !matchedItemId) && /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement(FloatingInput, {
    type: "date",
    label: selectedInputCategory === '行政' ? "更新时间" : matchedItemId ? "更新时间" : "创建时间",
    value: inputDate,
    onChange: function onChange(e) {
      return setInputDate(e.target.value);
    }
  }))), selectedInputCategory === '行政' && adminCreateMode === 'affair' && !matchedItemId && /*#__PURE__*/React.createElement("div", {
    className: "grid grid-cols-1 sm:grid-cols-3 gap-6"
  }, /*#__PURE__*/React.createElement(FloatingInput, {
    type: "date",
    label: "开始日期",
    value: adminAffairStartDateInput,
    onChange: function onChange(e) {
      return setAdminAffairStartDateInput(e.target.value);
    },
    id: "admin-affair-start-date-input"
  }), /*#__PURE__*/React.createElement(FloatingInput, {
    type: "time",
    label: "开始时间",
    value: adminAffairStartTimeInput,
    onChange: function onChange(e) {
      return setAdminAffairStartTimeInput(e.target.value);
    },
    id: "admin-affair-start-time-input"
  }), /*#__PURE__*/React.createElement(FloatingInput, {
    type: "date",
    label: "截止时间",
    value: adminAffairEndDateInput,
    onChange: function onChange(e) {
      return setAdminAffairEndDateInput(e.target.value);
    },
    id: "admin-affair-end-date-input"
  })), !isDemandCategory(selectedInputCategory) && !(selectedInputCategory === '行政' && adminCreateMode === 'affair' && inputSpecial.length > 0 && allSpecials.includes(inputSpecial[0])) && /*#__PURE__*/React.createElement("div", {
    className: "relative w-full"
  }, /*#__PURE__*/React.createElement(FloatingTagInput, {
    label: "\u5173\u8054\u65B9/\u7CFB\u7EDF",
    tags: inputParty,
    setTags: setInputParty,
    inputValue: inputPartyQuery,
    setInputValue: setInputPartyQuery,
    onKeyDown: function onKeyDown(e) {
      if (e.key === 'Enter') {
        e.preventDefault();
        var val = inputPartyQuery.trim();
        if (val && !inputParty.includes(val)) {
          setInputParty([].concat(_toConsumableArray(inputParty), [val]));
          setInputPartyQuery('');
          setShowPartySuggestions(false);
        }
      } else if (e.key === 'Backspace' && !inputPartyQuery && inputParty.length > 0) {
        setInputParty(inputParty.slice(0, -1));
      }
    },
    onFocus: function onFocus() {
      return setShowPartySuggestions(true);
    },
    onBlur: function onBlur() {
      return setTimeout(function () {
        return setShowPartySuggestions(false);
      }, 200);
    }
  }), showPartySuggestions && partySuggestions.length > 0 && /*#__PURE__*/React.createElement("div", {
    className: "absolute left-0 right-0 mt-1 bg-white border border-[#E8E8ED]/85 rounded-xl shadow-[0_12px_36px_rgba(0,0,0,0.08)] z-50 max-h-48 overflow-y-auto p-2"
  }, partySuggestions.map(function (party, idx) {
    return /*#__PURE__*/React.createElement("div", {
      key: idx,
      onMouseDown: function onMouseDown() {
        if (!inputParty.includes(party)) {
          setInputParty([].concat(_toConsumableArray(inputParty), [party]));
        }
        setInputPartyQuery('');
        setShowPartySuggestions(false);
      },
      className: "flex items-center gap-3 p-2.5 rounded-lg hover:bg-[#F5F5F7] cursor-pointer text-sm text-[#1D1D1F] transition-colors"
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-[#86868B]"
    }, /*#__PURE__*/React.createElement("svg", {
      className: "w-3.5 h-3.5",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: "2",
      viewBox: "0 0 24 24"
    }, /*#__PURE__*/React.createElement("path", {
      strokeLinecap: "round",
      strokeLinejoin: "round",
      d: "M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
    }))), /*#__PURE__*/React.createElement("span", {
      className: "truncate"
    }, highlightText(party, inputPartyQuery)));
  }))), !isDemandCategory(selectedInputCategory) && /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement(FloatingTextarea, {
    label: matchedItemId ? selectedInputCategory === '\u884C\u653F' ? "\u5F53\u524D\u4E8B\u52A1\u6700\u65B0\u8FDB\u5C55" : "\u5F53\u524D\u6700\u65B0".concat(inputItemTypeName, "\u8FDB\u5C55") : "\u8BF7\u8F93\u5165".concat(inputItemTypeName, "\u80CC\u666F\u6216\u8BE6\u7EC6\u4FE1\u606F..."),
    value: inputLog,
    onChange: function onChange(e) {
      return setInputLog(e.target.value);
    },
    rows: 4
  })), /*#__PURE__*/React.createElement("div", {
    className: "space-y-3"
  }, /*#__PURE__*/React.createElement("div", {
    onClick: function onClick() {
      return document.getElementById('file-upload-input').click();
    },
    onDragOver: function onDragOver(e) {
      e.preventDefault();
      e.stopPropagation();
    },
    onDrop: function onDrop(e) {
      e.preventDefault();
      e.stopPropagation();
      appendInputAttachmentFiles(e.dataTransfer.files || []);
    },
    className: "floating-upload-field " + (inputAttachments.length > 0 ? "has-value " : "") + "cursor-pointer group"
  }, /*#__PURE__*/React.createElement("span", { className: "floating-upload-label" }, isDemandCategory(selectedInputCategory) ? "相关附件" : "附件上传"), /*#__PURE__*/React.createElement("div", { className: "upload-dropzone-inner p-6 flex flex-col items-center justify-center gap-2" }, /*#__PURE__*/React.createElement("input", {
    id: "file-upload-input",
    type: "file",
    multiple: true,
    className: "hidden",
    onChange: function onChange(e) {
      appendInputAttachmentFiles(e.target.files || []);
      e.target.value = ''; // Reset input
    }
  }), /*#__PURE__*/React.createElement("span", {
    className: "text-[#86868B] group-hover:text-[#0071E3] transition-colors"
  }, /*#__PURE__*/React.createElement("svg", {
    className: "w-6 h-6 stroke-[1.5]",
    fill: "none",
    stroke: "currentColor",
    viewBox: "0 0 24 24"
  }, /*#__PURE__*/React.createElement("path", {
    strokeLinecap: "round",
    strokeLinejoin: "round",
    d: "M12 16.5V9.75m0 0l3 3m-3-3l-3 3M6.75 19.5a4.5 4.5 0 01-1.41-8.775 5.25 5.25 0 0110.233-2.33 3 3 0 013.758 3.848A3.752 3.752 0 0118 19.5H6.75z"
  }))), /*#__PURE__*/React.createElement("span", {
    className: "text-xs text-[#1D1D1F] font-medium"
  }, isDemandCategory(selectedInputCategory) ? "\u70B9\u51FB\u6216\u62D6\u62FD\u622A\u56FE\u81F3\u6B64\u4E0A\u4F20" : "\u70B9\u51FB\u6216\u62D6\u62FD\u6587\u4EF6\u81F3\u6B64\u4E0A\u4F20"), /*#__PURE__*/React.createElement("span", {
    className: "text-[10px] text-[#86868B]"
  }, isDemandCategory(selectedInputCategory) ? "\u652F\u6301\u622A\u56FE\u3001\u56FE\u7247\u3001PDF \u7B49\u6587\u4EF6\u7C7B\u578B" : isDemandCategory(selectedInputCategory) ? "\u652F\u6301\u622A\u56FE\u3001\u56FE\u7247\u3001PDF \u7B49\u6587\u4EF6\u7C7B\u578B" : "\u652F\u6301\u56FE\u7247\u3001PDF \u7B49\u6587\u4EF6\u7C7B\u578B"))), inputAttachments.length > 0 && /*#__PURE__*/React.createElement("div", {
    className: "grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1"
  }, inputAttachments.map(function (file, idx) {
    return /*#__PURE__*/React.createElement("div", {
      key: idx,
      className: "flex items-center justify-between p-3 bg-[#F5F5F7]/80 border border-[#E8E8ED]/60 rounded-xl hover:bg-[#E8E8ED]/40 transition-colors group/item"
    }, /*#__PURE__*/React.createElement("div", {
      onClick: function onClick() {
        return setPreviewingFile(file);
      },
      className: "flex items-center gap-2.5 cursor-pointer flex-1 min-w-0"
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-[#86868B] flex-shrink-0"
    }, file.type.includes('image') ? /*#__PURE__*/React.createElement("svg", {
      className: "w-5 h-5",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: "1.8",
      viewBox: "0 0 24 24"
    }, /*#__PURE__*/React.createElement("path", {
      strokeLinecap: "round",
      strokeLinejoin: "round",
      d: "M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375 0 11-.75 0 .375 0 01.75 0z"
    })) : file.type.includes('pdf') ? /*#__PURE__*/React.createElement("svg", {
      className: "w-5 h-5",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: "1.8",
      viewBox: "0 0 24 24"
    }, /*#__PURE__*/React.createElement("path", {
      strokeLinecap: "round",
      strokeLinejoin: "round",
      d: "M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z"
    })) : /*#__PURE__*/React.createElement("svg", {
      className: "w-5 h-5",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: "1.8",
      viewBox: "0 0 24 24"
    }, /*#__PURE__*/React.createElement("path", {
      strokeLinecap: "round",
      strokeLinejoin: "round",
      d: "M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636"
    }))), /*#__PURE__*/React.createElement("div", {
      className: "flex flex-col min-w-0"
    }, /*#__PURE__*/React.createElement("span", {
      className: "text-xs font-medium text-[#1D1D1F] truncate group-hover/item:text-[#0071E3] transition-colors"
    }, file.name), /*#__PURE__*/React.createElement("span", {
      className: "text-[10px] text-[#86868B]"
    }, file.size))), /*#__PURE__*/React.createElement("button", {
      type: "button",
      onClick: function onClick() {
        return setInputAttachments(inputAttachments.filter(function (_, i) {
          return i !== idx;
        }));
      },
      className: "w-5 h-5 rounded-full flex items-center justify-center hover:bg-gray-200/80 text-gray-400 hover:text-gray-600 transition-colors text-xs font-semibold ml-2 flex-shrink-0"
    }, "\xD7"));
  }))), /*#__PURE__*/React.createElement("div", {
    className: "pt-4 flex flex-col items-center gap-2"
  }, /*#__PURE__*/React.createElement("button", {
    type: "submit",
    className: "apple-form-submit"
  }, matchedItemId ? "确认更新进展" : "\u786E\u8BA4\u5F55\u5165".concat(inputItemTypeName)), selectedInputCategory === '行政' && adminCreateMode === 'affair' && /*#__PURE__*/React.createElement("button", {
    type: "button",
    onClick: function onClick() { return saveAdminAffairDraft(true); },
    className: "text-[13px] font-normal text-[#86868B] hover:text-[#0071E3] transition-colors"
  }, activeAdminAffairDraftId ? "更新草稿" : "暂存草稿")))), currentTab === 'archive' && renderDashboardHome(), ['weekly', 'inbox', 'calendar', 'review', 'analysis', 'goals', 'align', 'demand', 'business', 'intelligent', 'tech', 'admin', 'wenyuan', 'settings', 'meeting', 'library'].includes(currentTab) && /*#__PURE__*/React.createElement("div", {
    className: "space-y-6"
  }, !activeItemPage && !activeSpecialPage && !activeVersionPage && !activeSpecialManage &&
    !['goals','align','analysis','wenyuan'].includes(currentTab) &&
    React.createElement(window.KorinWork.Tabs, {tab:currentTab, go:openTopMenuHome}),
    ['goals','align','analysis'].includes(currentTab) ? React.createElement(window.KorinWork.Workspace,{
      key:currentTab,page:currentTab,go:openTopMenuHome,items:items,dict:metaDict,
      openItem:function(it){openTopMenuHome('demand');setActiveItemPage(it);},
      openVersion:function(no){openTopMenuHome('demand');setDemandOverviewMode('versions');setVersionTimelineViewMode('released_list');setFocusReleaseVersion({versionNo:no,ts:Date.now()});},
      openTask:function(id){openTopMenuHome('wenyuan');setFocusTask({id:id,ts:Date.now()});}
    }) : activeVersionPage ? renderVersionRecordDetail() : activeSpecialPage ? isAffairCatalogTab ? renderAdminSpecialDetail() :
    /*#__PURE__*/
    /* 专项二级页面 */
    React.createElement("div", {
      className: "w-full max-w-[1224px] mx-auto px-2 -mt-10 pb-16 animate-scaleUp"
    }, /*#__PURE__*/React.createElement("header", {
      className: "min-h-[72px] pt-2 flex items-center justify-between border-b border-[#D2D2D7] px-2",
      style: { backgroundColor: "rgba(245, 245, 247, 0.4)", boxShadow: "0 0 0 100vmax rgba(245, 245, 247, 0.4)", clipPath: "inset(0 -100vmax)" }
    }, /*#__PURE__*/React.createElement("h1", {
      className: "text-[18px] font-extrabold leading-6 tracking-[-0.015em] text-[#1D1D1F]"
    }, "\u4E13\u9879\u8BE6\u60C5"), /*#__PURE__*/React.createElement("button", {
      type: "button",
      onClick: function onClick() { return goBackToPreviousPage(function () { return setActiveSpecialPage(null); }); },
      className: "rounded-full bg-[#0071E3] px-4 py-1 text-[12px] font-normal text-white hover:bg-[#0066CC] transition-colors"
    }, "\u8FD4\u56DE")), /*#__PURE__*/React.createElement("div", {
      className: "pt-8 pb-6 border-b border-[#E8E8ED]/60"
    }, /*#__PURE__*/React.createElement("div", {
      className: "flex justify-between items-start gap-4"
    }, /*#__PURE__*/React.createElement("h1", {
      className: "text-2xl font-bold tracking-tight text-black"
    }, activeSpecialPage), /*#__PURE__*/React.createElement("span", {
      className: "text-xs font-semibold px-2 py-0.5 rounded-md border ".concat(isSpecialFinished ? 'bg-green-50 text-[#34C759] border-green-100' : 'bg-blue-50 text-[#0071E3] border-blue-100')
    }, isSpecialFinished ? '已完结' : '进行中')), /*#__PURE__*/React.createElement("p", {
      className: "text-xs text-[#86868B] mt-2 leading-relaxed"
    }, isDemandTab ? '\u672C\u9700\u6C42\u4E3B\u9898\u5173\u8054\u7684\u9700\u6C42\u53CA\u5176\u6240\u6709\u52A8\u6001\u8FDB\u5C55\u65F6\u95F4\u7EBF\u6C47\u603B\u3002' : '\u672C\u4E13\u9879\u5173\u8054\u7684\u65E5\u5E38\u4E8B\u52A1\u53CA\u5176\u6240\u6709\u52A8\u6001\u8FDB\u5C55\u65F6\u95F4\u7EBF\u6C47\u603B\u3002')), specialTimelineEvents.length > 0 ? /*#__PURE__*/React.createElement("div", {
      className: "space-y-4 pt-2"
    }, /*#__PURE__*/React.createElement("h3", {
      className: "text-xs font-bold uppercase tracking-wider text-[#86868B]"
    }, isDemandTab ? '\u9700\u6C42\u4E3B\u9898\u52A8\u6001\u65F6\u95F4\u8F74' : '\u4E8B\u52A1\u4E13\u9879\u52A8\u6001\u65F6\u95F4\u8F74'), /*#__PURE__*/React.createElement("div", {
      className: "relative pl-6 space-y-6 ml-2 select-none"
    }, /*#__PURE__*/React.createElement("div", {
      className: "absolute left-[5px] top-2 bottom-2 border-l border-dashed border-[#D1D1D6]"
    }), specialTimelineEvents.map(function (event, idx) {
      return /*#__PURE__*/React.createElement("div", {
        key: idx,
        className: "relative group"
      }, /*#__PURE__*/React.createElement("div", {
        className: "absolute top-1.5 w-2.5 h-2.5 rounded-full border-2 bg-white transition-all duration-200 ".concat(idx === 0 ? 'border-[#0071E3] scale-110 shadow-[0_0_8px_rgba(0,113,227,0.3)]' : 'border-[#C8C8CC] group-hover:border-[#86868B]'),
        style: {
          left: '-24px'
        }
      }), /*#__PURE__*/React.createElement("div", {
        className: "flex flex-wrap items-center gap-1.5 text-[11px] font-semibold text-[#86868B]"
      }, /*#__PURE__*/React.createElement("span", null, event.date), idx === 0 && /*#__PURE__*/React.createElement("span", {
        className: "text-[9px] bg-blue-50 text-[#0071E3] px-1.5 py-0.5 rounded font-normal"
      }, "\u6700\u65B0"), /*#__PURE__*/React.createElement("span", {
        className: "text-[10px] bg-[#F5F5F7] text-[#1D1D1F] px-1.5 py-0.5 rounded-md border border-[#E8E8ED]/40 font-normal"
      }, getItemTypeName(event.itemTags), ": ", event.itemTitle), /*#__PURE__*/React.createElement("span", {
        className: "text-[9px] bg-[#F5F5F7] text-[#86868B] px-1.5 py-0.5 rounded-md border border-[#E8E8ED]/30 font-normal"
      }, event.itemTags)), /*#__PURE__*/React.createElement("div", {
        className: "mt-1 text-xs text-[#1D1D1F] leading-relaxed whitespace-pre-wrap select-text"
      }, event.log), event.attachments && event.attachments.length > 0 && /*#__PURE__*/React.createElement("div", {
        className: "mt-2.5 grid grid-cols-1 gap-2 max-w-xl"
      }, event.attachments.map(function (file, fIdx) {
        return /*#__PURE__*/React.createElement("div", {
          key: fIdx,
          onClick: function onClick() {
            return setPreviewingFile(file);
          },
          className: "flex items-center gap-2 p-2 bg-[#F5F5F7] hover:bg-[#E8E8ED]/50 transition-colors border border-[#E8E8ED]/30 rounded-xl cursor-pointer"
        }, /*#__PURE__*/React.createElement("span", {
          className: "text-[#86868B] text-xs"
        }, "\uD83D\uDCCE"), /*#__PURE__*/React.createElement("div", {
          className: "flex flex-col"
        }, /*#__PURE__*/React.createElement("span", {
          className: "text-[11px] font-medium text-[#1D1D1F] truncate"
        }, file.name), /*#__PURE__*/React.createElement("span", {
          className: "text-[9px] text-[#86868B]"
        }, file.size)));
      })));
    }))) : /*#__PURE__*/React.createElement("div", {
      className: "py-12 text-center text-xs text-[#86868B] bg-white rounded-2xl border border-[#E8E8ED]/60 shadow-[0_4px_24px_rgba(0,0,0,0.01)]"
    }, "\u8BE5\u4E13\u9879\u6682\u65E0\u76F8\u5173", currentPageItemTypeName, "\u66F4\u65B0\u8BB0\u5F55")) : ['weekly','review','calendar'].includes(currentTab) && !activeItemPage && !activeSpecialManage && (window.DailyView || window.WeeklyReviewView) ? /*#__PURE__*/React.createElement(window.DailyView || window.WeeklyReviewView, {
      key: currentTab, weekly: currentTab === 'review', calendarOnly: currentTab === 'calendar',
      openReport: function () { openTopMenuHome('review'); },
      items: items,
      versionRecords: versionRecords,
      metaDict: metaDict,
      dailyAffairs: (items || []).filter(function (it) { return isWenyuanItem(it) && !isQuickNoteItem(it); }),
      dailySpecials: (adminSpecialShells || []).filter(function (sp) { return isWenyuanSpecialShell(sp); }),
      onOpenItem: function (it) {
        if (!it) return;
        openTopMenuHome('demand');
        setActiveItemPage(it);
      },
      onOpenSpecial: function (name) { setActiveSpecialPage(name); },
      onOpenVersion: function (vNo) {
        openTopMenuHome('demand');
        setDemandOverviewMode('versions');
        setVersionPlatformFilter('');
        setActiveVersionManageSystem('__all__');
        setVersionTimelineViewMode('released_list');
        setFocusReleaseVersion({ versionNo: vNo, ts: Date.now() });
      },
      onSaveVersion: handleSaveVersionFromModal,
      onDeleteVersion: handleDeleteVersionRecord,
      onOpenTasks: function (taskId) {
        openTopMenuHome('wenyuan');
        if (taskId) setFocusTask({ id: taskId, ts: Date.now() });
      },
      versionSuggestions: Array.from(new Set(
        (versionRecords || []).map(function (v) {
          var raw = String(v && (v.version_no || v.fields && v.fields.version_no) || '');
          var m = raw.match(/V\d+(?:\.\d+){1,3}/i);
          return m ? m[0].toUpperCase() : raw.trim();
        }).filter(Boolean)
      )).sort(),
      milestoneSuggestions: Array.from(new Set(
        (getMilestonesForSystem('') || []).map(function (m) { return typeof m === 'string' ? m : (m && m.name || ''); })
          .concat((items || []).map(function (it) { return it && it.special ? String(it.special).trim() : ''; }))
          .filter(Boolean)
      )),
      moduleOptions: Array.from(new Set((getModulesForSystem('') || []).filter(Boolean))),
      onAiMatchMeta: function (payload, itemId) { return handleAiMatchMeta(payload, itemId); },
      onOpenMetaDict: function () { setMetaDictOpen(true); },
      onSaveItem: function (updatedItem) {
        if (!updatedItem || !updatedItem.id) return;
        var nextItems = (items || []).map(function (it) {
          return it && String(it.id) === String(updatedItem.id) ? updatedItem : it;
        });
        setItems(nextItems);
        saveAllImmediate(nextItems, adminSpecialShells, versionRecords);
      },
      onUpdateDemand: handleInlineUpdateDemand,
      onDeleteItem: function (id) {
        if (!id) return;
        pendingDeletes.current.records.add(String(id));
        var nextItems = (items || []).filter(function (it) {
          return !(it && String(it.id) === String(id));
        });
        setItems(nextItems);
        saveAllImmediate(nextItems, adminSpecialShells, versionRecords);
      },
      onCreateSubSpec: createSubSpec,
      onReorderSubSpecs: function (orderedChildIds) {
        if (!Array.isArray(orderedChildIds) || !orderedChildIds.length) return;
        var orderMap = {};
        orderedChildIds.forEach(function (cid, idx) { orderMap[String(cid)] = idx + 1; });
        var nextItems = (items || []).map(function (it) {
          if (!it || !orderMap[String(it.id)]) return it;
          var nextFields = Object.assign({}, it.demand_fields || {}, { sub_order: orderMap[String(it.id)] });
          return Object.assign({}, it, { demand_fields: nextFields });
        });
        setItems(nextItems);
        saveAllImmediate(nextItems, adminSpecialShells, versionRecords);
      }
    }) : currentTab === 'inbox' && !activeItemPage && !activeSpecialManage && window.InboxView ? /*#__PURE__*/React.createElement(window.InboxView, {
      items: items,
      onCreateInboxItem: function (newItem) {
        var nextItems = [newItem].concat(items || []);
        setItems(nextItems);
        saveAllImmediate(nextItems, adminSpecialShells, versionRecords);
      },
      onUpdateInboxItem: function (id, updater) {
        var nextItems = (items || []).map(function (it) {
          return it && String(it.id) === String(id) ? updater(it) : it;
        });
        setItems(nextItems);
        saveAllImmediate(nextItems, adminSpecialShells, versionRecords);
      },
      onDeleteInboxItem: function (id) {
        pendingDeletes.current.records.add(String(id));
        var nextItems = (items || []).filter(function (it) {
          return !(it && String(it.id) === String(id));
        });
        setItems(nextItems);
        saveAllImmediate(nextItems, adminSpecialShells, versionRecords);
      },
      onPromoteToSpec: function (row) {
        setDemandCreateDraft({
          title: row && row.title ? row.title : '',
          detail: row && row.note ? row.note : (row && row.person ? ('来源/关联人：' + row.person) : '')
        });
        setDemandCreateOpen(true);
      },
      onOpenTasks: function () { openTopMenuHome('wenyuan'); }
    }) : currentTab === 'settings' && window.SettingsView ? /*#__PURE__*/React.createElement(window.SettingsView, {
      metaDict: metaDict,
      onSaveMetaDict: handleSaveMetaDict,
      onOpenWecomImport: function () { setWecomImportOpen(true); },
      onExportWecom: function () {
        var api = window.CoreStudioDesktopApi;
        if (!api || !api.exportWecomSheet) return Promise.resolve();
        var demandList = (items || []).filter(function (it) { return it && !isQuickNoteItem(it) && isDemandCategory(it.tags); });
        if (!demandList.length) return Promise.resolve();
        return api.exportWecomSheet({ demands: demandList, systemLabel: '全部' }).then(function (res) {
          if (!res || !res.base64) return;
          var binStr = atob(res.base64);
          var bytes = new Uint8Array(binStr.length);
          for (var i = 0; i < binStr.length; i += 1) bytes[i] = binStr.charCodeAt(i);
          var blob = new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
          var url = URL.createObjectURL(blob);
          var a = document.createElement('a');
          a.href = url;
          a.download = res.fileName || '企微迭代计划.xlsx';
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          setTimeout(function () { URL.revokeObjectURL(url); }, 1000);
        });
      }
    }) : currentTab === 'meeting' ? renderMeetingCollabPage() : currentTab === 'wenyuan' ? (window.TaskView ? /*#__PURE__*/React.createElement(window.TaskView, {
      items: items,
      versionRecords: versionRecords,
      metaDict: metaDict,
      key: focusTask?.ts || 'tasks', focusTask: focusTask,
      go: openTopMenuHome,
      onDetailOpenChange: setTaskDetailOpen,
      onOpenItem: function (it) {
        if (!it) return;
        openTopMenuHome('demand');
        setActiveItemPage(it);
      },
      onOpenVersion: function (vNo) {
        openTopMenuHome('demand');
        setDemandOverviewMode('versions');
        setVersionPlatformFilter('');
        setActiveVersionManageSystem('__all__');
        setVersionTimelineViewMode('released_list');
        setFocusReleaseVersion({ versionNo: vNo, ts: Date.now() });
      }
    }) : renderDailyAffairPage()) : activeSpecialManage ? renderSpecialManagementPage() : activeMaterialArchiveSystem || currentTab === 'library' ? renderMaterialArchivePage() : activeVersionManageSystem ? renderVersionManagementPage() : activeItemPage ? isMaterialRecord(activeItemPage) ? renderMaterialRecordDetail() : isAffairCatalogTab ? renderAdminItemDetail() : isDemandCategory(activeItemPage.tags) ? renderDemandItemDetail(activeItemPage) :
      /*#__PURE__*/
      /* 事项二级页面 */
      React.createElement("div", {
        className: "w-full max-w-[1224px] mx-auto px-2 -mt-12 pb-28 animate-scaleUp"
      }, /*#__PURE__*/React.createElement("header", {
        className: "min-h-[72px] pt-2 flex items-center justify-between border-b border-[#D2D2D7] px-2",
        style: { backgroundColor: "rgba(245, 245, 247, 0.4)", boxShadow: "0 0 0 100vmax rgba(245, 245, 247, 0.4)", clipPath: "inset(0 -100vmax)" }
      }, /*#__PURE__*/React.createElement("h1", {
        className: "text-[18px] font-extrabold leading-6 tracking-[-0.015em] text-[#1D1D1F]"
      }, (activeItemPage.demand_fields && (activeItemPage.demand_fields.record_type || activeItemPage.demand_fields.demand_type) || currentPageItemTypeName) + "\u8BE6\u60C5"), /*#__PURE__*/React.createElement("button", {
        type: "button",
        onClick: returnFromDemandDetail,
        className: "rounded-full bg-[#0071E3] px-4 py-1 text-[12px] font-normal text-white hover:bg-[#0066CC] transition-colors"
      }, "\u8FD4\u56DE")), /*#__PURE__*/React.createElement("section", {
        className: "mb-10 pt-8"
      }, /*#__PURE__*/React.createElement("div", {
        className: "flex items-start justify-between gap-6"
      }, /*#__PURE__*/React.createElement("div", {
        className: "min-w-0"
      }, /*#__PURE__*/React.createElement("h1", {
        className: "text-[40px] font-bold tracking-[-0.04em] leading-[1.06] text-[#1D1D1F]"
      }, activeItemPage.title), /*#__PURE__*/React.createElement("div", {
        className: "mt-3 flex flex-wrap items-center gap-2 text-[15px] text-[#86868B]"
      }, /*#__PURE__*/React.createElement("span", null, formatUpdatedAt(activeItemPage.updated_at)), /*#__PURE__*/React.createElement("span", {
        className: "text-xs font-semibold px-2.5 py-1 rounded-full border ".concat(getStatusPillClass(activeItemPage.status))
      }, getStatusText(activeItemPage.status)), activeItemPage.associated_party && /*#__PURE__*/React.createElement("span", {
        className: "text-xs text-[#86868B]"
      }, "\u5173\u8054\u65B9\uFF1A", activeItemPage.associated_party))), /*#__PURE__*/React.createElement("div", {
        className: "flex shrink-0 items-center gap-2 pt-1"
      }, /*#__PURE__*/React.createElement("button", {
        type: "button",
        onClick: function onClick() { return handleEditCurrentItem(activeItemPage); },
        className: "rounded-full bg-[#0071E3] px-5 py-2 text-[13px] font-semibold text-white shadow-[0_1px_2px_rgba(0,113,227,0.18)] hover:bg-[#0066CC] active:scale-[0.98] transition-all"
      }, "\u66F4\u65B0\u9700\u6C42"), /*#__PURE__*/React.createElement("button", {
        type: "button",
        onClick: function onClick() { return handleDeleteCurrentItem(activeItemPage); },
        className: "rounded-full border border-[#E8E8ED] bg-[#F5F5F7] px-4 py-2 text-[13px] font-medium text-[#86868B] hover:border-[#FFD1D1] hover:bg-[#FFF5F5] hover:text-[#D70015] active:scale-[0.98] transition-all"
      }, "\u5220\u9664")))), renderDemandDetailFields(activeItemPage), !Array.isArray(activeItemPage.logs) || activeItemPage.logs.length <= 1 ? /*#__PURE__*/React.createElement("div", {
        className: "pt-2 space-y-4"
      }, /*#__PURE__*/React.createElement("p", {
        className: "text-sm text-[#1D1D1F] leading-relaxed whitespace-pre-wrap select-text"
      }, Array.isArray(activeItemPage.logs) && activeItemPage.logs[0] ? activeItemPage.logs[0].log : activeItemPage.current_log), Array.isArray(activeItemPage.logs) && activeItemPage.logs[0] && Array.isArray(activeItemPage.logs[0].attachments) && activeItemPage.logs[0].attachments.length > 0 && /*#__PURE__*/React.createElement("div", {
        className: "grid grid-cols-1 gap-2 pt-2"
      }, activeItemPage.logs[0].attachments.map(function (file, idx) {
        return /*#__PURE__*/React.createElement("div", {
          key: idx,
          onClick: function onClick() {
            return setPreviewingFile(file);
          },
          className: "flex items-center gap-2.5 p-3 bg-[#F5F5F7] hover:bg-[#E8E8ED]/50 transition-colors border border-[#E8E8ED]/40 rounded-xl cursor-pointer"
        }, /*#__PURE__*/React.createElement("span", {
          className: "text-[#86868B]"
        }, "\uD83D\uDCCE"), /*#__PURE__*/React.createElement("div", {
          className: "flex flex-col"
        }, /*#__PURE__*/React.createElement("span", {
          className: "text-xs font-medium text-[#1D1D1F]"
        }, file.name), /*#__PURE__*/React.createElement("span", {
          className: "text-[10px] text-[#86868B]"
        }, file.size)));
      }))) : /*#__PURE__*/React.createElement("div", {
        className: "space-y-6"
      }, /*#__PURE__*/React.createElement("div", {
        className: "space-y-2"
      }, /*#__PURE__*/React.createElement("h3", {
        className: "text-xs font-bold uppercase tracking-wider text-[#86868B]"
      }, "\u6700\u65B0", currentPageItemTypeName, "\u8FDB\u5C55"), /*#__PURE__*/React.createElement("div", {
        className: "bg-white rounded-2xl p-6 border border-[#E8E8ED] shadow-sm space-y-4"
      }, /*#__PURE__*/React.createElement("p", {
        className: "text-sm text-[#1D1D1F] leading-relaxed whitespace-pre-wrap select-text"
      }, activeItemPage.logs[0].log), activeItemPage.logs[0].attachments && activeItemPage.logs[0].attachments.length > 0 && /*#__PURE__*/React.createElement("div", {
        className: "grid grid-cols-1 gap-2 pt-2 border-t border-[#E8E8ED]/40"
      }, activeItemPage.logs[0].attachments.map(function (file, idx) {
        return /*#__PURE__*/React.createElement("div", {
          key: idx,
          onClick: function onClick() {
            return setPreviewingFile(file);
          },
          className: "flex items-center gap-2.5 p-2.5 bg-[#F5F5F7] hover:bg-[#E8E8ED]/50 transition-colors border border-[#E8E8ED]/40 rounded-xl cursor-pointer"
        }, /*#__PURE__*/React.createElement("span", {
          className: "text-[#86868B]"
        }, "\uD83D\uDCCE"), /*#__PURE__*/React.createElement("div", {
          className: "flex flex-col"
        }, /*#__PURE__*/React.createElement("span", {
          className: "text-xs font-medium text-[#1D1D1F]"
        }, file.name), /*#__PURE__*/React.createElement("span", {
          className: "text-[10px] text-[#86868B]"
        }, file.size)));
      })))), /*#__PURE__*/React.createElement("div", {
        className: "space-y-4 pt-2"
      }, /*#__PURE__*/React.createElement("h3", {
        className: "text-xs font-bold uppercase tracking-wider text-[#86868B]"
      }, "\u5386\u53F2\u8FDB\u5C55"), /*#__PURE__*/React.createElement("div", {
        className: "relative pl-6 space-y-6 ml-2 select-none"
      }, /*#__PURE__*/React.createElement("div", {
        className: "absolute left-[5px] top-2 bottom-2 border-l border-dashed border-[#D1D1D6]"
      }), activeItemPage.logs.map(function (log, idx) {
        return /*#__PURE__*/React.createElement("div", {
          key: idx,
          className: "relative group"
        }, /*#__PURE__*/React.createElement("div", {
          className: "absolute top-1.5 w-2.5 h-2.5 rounded-full border-2 bg-white transition-all duration-200 ".concat(idx === 0 ? 'border-[#0071E3] scale-110 shadow-[0_0_8px_rgba(0,113,227,0.3)]' : 'border-[#C8C8CC] group-hover:border-[#86868B]'),
          style: {
            left: '-24px'
          }
        }), /*#__PURE__*/React.createElement("div", {
          className: "text-[11px] font-semibold text-[#86868B]"
        }, log.date, " ", idx === 0 && /*#__PURE__*/React.createElement("span", {
          className: "text-[9px] bg-blue-50 text-[#0071E3] px-1.5 py-0.5 rounded ml-1.5 font-normal"
        }, "\u6700\u65B0")), /*#__PURE__*/React.createElement("div", {
          className: "mt-1 text-xs text-[#1D1D1F] leading-relaxed whitespace-pre-wrap select-text"
        }, log.log), log.attachments && log.attachments.length > 0 && /*#__PURE__*/React.createElement("div", {
          className: "mt-2.5 grid grid-cols-1 gap-2 max-w-xl"
        }, log.attachments.map(function (file, fIdx) {
          return /*#__PURE__*/React.createElement("div", {
            key: fIdx,
            onClick: function onClick() {
              return setPreviewingFile(file);
            },
            className: "flex items-center gap-2 p-2 bg-[#F5F5F7] hover:bg-[#E8E8ED]/50 transition-colors border border-[#E8E8ED]/30 rounded-xl cursor-pointer"
          }, /*#__PURE__*/React.createElement("span", {
            className: "text-[#86868B] text-xs"
          }, "\uD83D\uDCCE"), /*#__PURE__*/React.createElement("div", {
            className: "flex flex-col"
          }, /*#__PURE__*/React.createElement("span", {
            className: "text-[11px] font-medium text-[#1D1D1F] truncate"
          }, file.name), /*#__PURE__*/React.createElement("span", {
            className: "text-[9px] text-[#86868B]"
          }, file.size)));
        })));
      }))))) :
      /*#__PURE__*/
      /* 原列表视图 */
      React.createElement(React.Fragment, null, /*#__PURE__*/React.createElement("div", {
        className: "select-none animate-fadeIn " + (currentTab === 'demand' ? "hidden" : "text-center py-10")
      }, currentTab !== 'demand' && /*#__PURE__*/React.createElement("h1", {
        className: "text-[36px] font-bold tracking-tight text-[#1D1D1F]"
      }, currentTab === 'demand' && '\u9700\u6C42\u8FED\u4EE3', currentTab === 'business' && '业务中台', currentTab === 'intelligent' && '智链平台', currentTab === 'tech' && '技术中台', currentTab === 'wenyuan' && '日常事务', currentTab === 'admin' && '其他事务'), currentTab !== 'demand' && (isAffairCatalogTab ? /*#__PURE__*/React.createElement("p", {
        className: "text-sm text-[#86868B] mt-2.5 max-w-md mx-auto leading-relaxed"
      }, currentTab === 'wenyuan' ? "随手记录与专项沉淀" : "日常事务、会议沟通、专项和琐事记录") : /*#__PURE__*/React.createElement("p", {
        className: "text-sm text-[#86868B] mt-2.5 max-w-md mx-auto leading-relaxed"
      }, "\u9700\u6C42\u8BB0\u5F55\u3001\u6C9F\u901A\u4F1A\u8BAE\u8BB0\u5F55\u4E0E\u8FC7\u7A0B\u8FDB\u5C55\u7BA1\u7406"))), true ? renderAdminSearchList() : /*#__PURE__*/React.createElement(React.Fragment, null, tabSpecials.length > 0 && /*#__PURE__*/React.createElement("div", {
        className: "mb-8 animate-fadeIn"
      }, /*#__PURE__*/React.createElement("h3", {
        className: "text-xs font-bold text-[#86868B] tracking-wider uppercase mb-3.5"
      }, "\u5F53\u524D\u672A\u5B8C\u7ED3\u4E13\u9879"), /*#__PURE__*/React.createElement("div", {
        className: "grid grid-cols-1 sm:grid-cols-3 gap-5"
      }, tabSpecials.map(function (special) {
        return /*#__PURE__*/React.createElement("div", {
          key: special.name,
          onClick: function onClick() {
            return setActiveSpecialPage(special.name);
          },
          className: "cursor-pointer select-none rounded-xl p-3.5 border border-[#E8E8ED]/70 bg-[#F5F5F7] hover:bg-[#E8E8ED]/90 hover:shadow-[0_4px_10px_rgba(0,0,0,0.015)] transition-all flex flex-col justify-center min-h-[68px] active:scale-[0.985]"
        }, /*#__PURE__*/React.createElement("span", {
          className: "text-[14px] font-bold text-[#1D1D1F] line-clamp-1 leading-tight"
        }, special.name), /*#__PURE__*/React.createElement("div", {
          className: "text-[10px] text-[#86868B] mt-1.5 leading-none"
        }, "\u66F4\u65B0\u4E8E ", special.updated_at));
      }))), /*#__PURE__*/React.createElement("div", {
        className: "space-y-4"
      }, /*#__PURE__*/React.createElement("div", {
        className: "flex justify-between items-center mb-2"
      }, /*#__PURE__*/React.createElement("h2", {
        className: "text-xs font-semibold tracking-wider text-[#86868B] uppercase"
      }, "\u5168\u90E8", currentPageItemTypeName, /*#__PURE__*/React.createElement("span", {
        className: "text-[11px] font-normal text-[#86868B] ml-2 lowercase"
      }, "(", filteredItems.length, " \u4E2A", currentPageItemTypeName, ")"))), filteredItems.length > 0 ? /*#__PURE__*/React.createElement("div", {
        className: "space-y-3"
      }, filteredItems.map(function (item) {
        return /*#__PURE__*/React.createElement("div", {
          key: item.id,
          onClick: function onClick() {
            return setActiveItemPage(item);
          },
          className: "bg-white rounded-2xl p-5 border border-[#E8E8ED]/60 hover:border-[#0071E3]/25 hover:bg-[#F5F5F7]/25 hover:shadow-[0_8px_24px_rgba(0,113,227,0.02)] transition-all duration-200 cursor-pointer flex flex-col gap-2.5 group active:scale-[0.995]"
        }, /*#__PURE__*/React.createElement("div", {
          className: "flex justify-between items-start gap-4"
        }, /*#__PURE__*/React.createElement("h3", {
          className: "font-bold text-[15px] text-[#1D1D1F] group-hover:text-[#0071E3] transition-colors leading-snug"
        }, item.title), /*#__PURE__*/React.createElement("span", {
          className: "text-[11px] text-[#86868B] flex-shrink-0 font-medium self-start mt-0.5"
        }, "\u66F4\u65B0\u4E8E ", item.updated_at)), /*#__PURE__*/React.createElement("p", {
          className: "text-xs text-[#86868B] leading-relaxed line-clamp-1"
        }, item.current_log), item.attachments && item.attachments.length > 0 && /*#__PURE__*/React.createElement("div", {
          className: "flex justify-between items-center text-[10px] text-[#86868B] mt-0.5 border-t border-[#F5F5F7] pt-2"
        }, /*#__PURE__*/React.createElement("span", {
          className: "flex items-center gap-1.5"
        }, /*#__PURE__*/React.createElement("span", null, "\uD83D\uDCCE"), /*#__PURE__*/React.createElement("span", null, "\u9644\u4EF6 (", item.attachments.length, ")"))));
      })) : /*#__PURE__*/React.createElement("div", {
        className: "py-12 text-center text-xs text-[#86868B] bg-white rounded-2xl border border-[#E8E8ED]/60 shadow-[0_4px_24px_rgba(0,0,0,0.01)]"
      }, "\u6682\u65E0\u76F8\u5173", currentPageItemTypeName, "\u8BB0\u5F55")))))), false && activeItemPage && currentTab !== 'admin' && !['\u5904\u7406\u5B8C\u6BD5', '\u53D6\u6D88', '\u5DF2\u4E0A\u7EBF', '\u5DF2\u53D6\u6D88'].includes(activeItemPage.status) && /*#__PURE__*/React.createElement("div", {
        className: "fixed bottom-8 left-1/2 -translate-x-1/2 w-full max-w-3xl px-6 z-30 select-none animate-fadeIn flex justify-center"
      }, /*#__PURE__*/React.createElement("button", {
        onClick: function onClick() {
          return handleEditCurrentItem(activeItemPage);
        },
        className: "w-1/3 py-3.5 bg-[#0071E3] hover:bg-[#0077ED] active:scale-[0.99] text-white rounded-xl text-xs font-semibold shadow-[0_8px_24px_rgba(0,113,227,0.35)] transition-all select-none text-center flex items-center justify-center gap-1.5"
      }, /*#__PURE__*/React.createElement("svg", {
        className: "w-3.5 h-3.5",
        fill: "none",
        stroke: "currentColor",
        strokeWidth: "2.5",
        viewBox: "0 0 24 24"
      }, /*#__PURE__*/React.createElement("path", {
        strokeLinecap: "round",
        strokeLinejoin: "round",
        d: "M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10"
      })), /*#__PURE__*/React.createElement("span", null, "\u66F4\u65B0\u5F53\u524D", getRecordTypeByItem(activeItemPage)))), previewItem && /*#__PURE__*/React.createElement("div", {
        className: "fixed inset-0 bg-black/10 backdrop-blur-apple flex items-center justify-center z-40"
      }, /*#__PURE__*/React.createElement("div", {
        className: "bg-white/95 backdrop-blur-md rounded-2xl p-5 w-72 shadow-[0_12px_36px_rgba(0,0,0,0.08)] border border-[#E8E8ED] space-y-4 text-center animate-scaleUp"
      }, /*#__PURE__*/React.createElement("h3", {
        className: "text-xs font-semibold tracking-tight text-[#86868B]"
      }, "\u786E\u8BA4\u8C03\u53D6\u8BE5", getRecordTypeByItem(previewItem), "\uFF1F"), /*#__PURE__*/React.createElement("div", {
        className: "py-3 px-4 bg-[#F5F5F7]/90 rounded-xl"
      }, /*#__PURE__*/React.createElement("span", {
        className: "text-sm font-semibold text-black"
      }, previewItem.title), /*#__PURE__*/React.createElement("p", {
        className: "text-[11px] text-[#86868B] mt-0.5"
      }, "\u6807\u7B7E: ", previewItem.tags)), /*#__PURE__*/React.createElement("div", {
        className: "flex gap-2.5 pt-1"
      }, /*#__PURE__*/React.createElement("button", {
        onClick: function onClick() {
          return setPreviewItem(null);
        },
        className: "flex-1 py-2 border border-[#E8E8ED] rounded-xl text-xs font-medium bg-white hover:bg-[#F5F5F7] active:scale-95 transition-all"
      }, "\u8FD4\u56DE"), /*#__PURE__*/React.createElement("button", {
        onClick: function onClick() {
          setDetailItem(previewItem);
          setPreviewItem(null);
        },
        className: "flex-1 py-2 bg-black text-white rounded-xl text-xs font-medium hover:opacity-90 active:scale-95 transition-all"
      }, "\u662F\u7684\uFF0C\u770B\u8BE6\u60C5")))), detailItem && /*#__PURE__*/React.createElement("div", {
        className: "fixed inset-0 bg-black/15 backdrop-blur-apple flex items-center justify-center z-50"
      }, /*#__PURE__*/React.createElement("div", {
        className: "bg-white rounded-2xl p-8 w-full max-w-md shadow-[0_20px_50px_rgba(0,0,0,0.1)] border border-[#E8E8ED] space-y-6 animate-scaleUp"
      }, /*#__PURE__*/React.createElement("div", {
        className: "flex justify-between items-start"
      }, /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("h2", {
        className: "text-sm font-bold tracking-tight text-black"
      }, detailItem.title), /*#__PURE__*/React.createElement("p", {
        className: "text-[11px] text-[#86868B] mt-1"
      }, "\u6807\u7B7E\uFF1A", detailItem.tags, " | \u7D22\u5F15: ", detailItem.pinyin)), /*#__PURE__*/React.createElement("span", {
        className: "text-[10px] text-[#86868B] bg-[#F5F5F7] px-2 py-1 rounded-md"
      }, detailItem.updated_at)), detailItem.associated_party && /*#__PURE__*/React.createElement("div", {
        className: "space-y-2"
      }, /*#__PURE__*/React.createElement("label", {
        className: "text-[11px] font-semibold text-[#86868B] tracking-wider uppercase block"
      }, "\u5173\u8054\u65B9/\u7CFB\u7EDF"), /*#__PURE__*/React.createElement("div", {
        className: "p-3 bg-[#F5F5F7] rounded-xl text-xs font-medium text-[#1D1D1F] border border-[#E8E8ED]/40 flex items-center gap-2"
      }, /*#__PURE__*/React.createElement("span", {
        className: "text-[#86868B]"
      }, "\uD83D\uDD17"), /*#__PURE__*/React.createElement("span", null, detailItem.associated_party))), detailItem.special && /*#__PURE__*/React.createElement("div", {
        className: "space-y-2"
      }, /*#__PURE__*/React.createElement("label", {
        className: "text-[11px] font-semibold text-[#86868B] tracking-wider uppercase block"
      }, "\u4E13\u9879"), /*#__PURE__*/React.createElement("div", {
        className: "p-3 bg-[#F5F5F7] rounded-xl text-xs font-medium text-[#1D1D1F] border border-[#E8E8ED]/40 flex items-center gap-2"
      }, /*#__PURE__*/React.createElement("span", {
        className: "text-[#86868B]"
      }, "\uD83C\uDFAF"), /*#__PURE__*/React.createElement("span", null, detailItem.special))), detailItem.attachments && detailItem.attachments.length > 0 && /*#__PURE__*/React.createElement("div", {
        className: "space-y-2"
      }, /*#__PURE__*/React.createElement("label", {
        className: "text-[11px] font-semibold text-[#86868B] tracking-wider uppercase block"
      }, "\u9644\u4EF6"), /*#__PURE__*/React.createElement("div", {
        className: "grid grid-cols-1 gap-2"
      }, detailItem.attachments.map(function (file, idx) {
        return /*#__PURE__*/React.createElement("div", {
          key: idx,
          onClick: function onClick() {
            return setPreviewingFile(file);
          },
          className: "flex items-center gap-2.5 p-2.5 bg-[#F5F5F7] border border-[#E8E8ED]/40 rounded-xl hover:bg-[#E8E8ED]/40 transition-colors cursor-pointer group/item"
        }, /*#__PURE__*/React.createElement("span", {
          className: "text-[#86868B] flex-shrink-0"
        }, file.type.includes('image') ? /*#__PURE__*/React.createElement("svg", {
          className: "w-4 h-4",
          fill: "none",
          stroke: "currentColor",
          strokeWidth: "1.8",
          viewBox: "0 0 24 24"
        }, /*#__PURE__*/React.createElement("path", {
          strokeLinecap: "round",
          strokeLinejoin: "round",
          d: "M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375 0 11-.75 0 .375 0 01.75 0z"
        })) : file.type.includes('pdf') ? /*#__PURE__*/React.createElement("svg", {
          className: "w-4 h-4",
          fill: "none",
          stroke: "currentColor",
          strokeWidth: "1.8",
          viewBox: "0 0 24 24"
        }, /*#__PURE__*/React.createElement("path", {
          strokeLinecap: "round",
          strokeLinejoin: "round",
          d: "M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z"
        })) : /*#__PURE__*/React.createElement("svg", {
          className: "w-4 h-4",
          fill: "none",
          stroke: "currentColor",
          strokeWidth: "1.8",
          viewBox: "0 0 24 24"
        }, /*#__PURE__*/React.createElement("path", {
          strokeLinecap: "round",
          strokeLinejoin: "round",
          d: "M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636"
        }))), /*#__PURE__*/React.createElement("div", {
          className: "flex items-center justify-between flex-1 min-w-0"
        }, /*#__PURE__*/React.createElement("span", {
          className: "text-xs font-medium text-[#1D1D1F] truncate group-hover/item:text-[#0071E3] transition-colors"
        }, file.name), /*#__PURE__*/React.createElement("span", {
          className: "text-[10px] text-[#86868B] ml-2 flex-shrink-0"
        }, file.size)));
      }))), /*#__PURE__*/React.createElement("div", {
        className: "space-y-2"
      }, /*#__PURE__*/React.createElement("label", {
        className: "text-[11px] font-semibold text-[#86868B] tracking-wider uppercase block"
      }, "\u6700\u65B0\u6838\u5FC3", getRecordTypeByItem(detailItem), "\u8FDB\u5C55\u5FEB\u7167"), /*#__PURE__*/React.createElement("div", {
        className: "p-4 bg-[#F5F5F7] rounded-xl text-xs leading-relaxed text-[#1D1D1F] border border-[#E8E8ED]/40"
      }, detailItem.current_log)), /*#__PURE__*/React.createElement("div", {
        className: "pt-2 text-right"
      }, /*#__PURE__*/React.createElement("button", {
        onClick: function onClick() {
          return setDetailItem(null);
        },
        className: "px-5 py-2 bg-black text-white rounded-xl text-xs font-medium hover:opacity-90 active:scale-95 transition-all"
      }, "\u5173\u95ED\u8BE6\u60C5")))), isSearchOpen && /*#__PURE__*/React.createElement("div", {
        className: "fixed inset-x-0 bottom-0 top-[48px] z-20 flex flex-col items-center animate-fadeIn search-backdrop"
      }, /*#__PURE__*/React.createElement("div", {
        className: "absolute inset-0 cursor-default",
        onClick: function onClick() {
          return setIsSearchOpen(false);
        }
      }), /*#__PURE__*/React.createElement("div", {
        className: "relative w-full bg-white border-b border-[#E8E8ED]/40 flex flex-col items-center py-6 px-6 z-30 animate-slideDown"
      }, /*#__PURE__*/React.createElement("div", {
        className: "w-full max-w-3xl flex flex-col"
      }, /*#__PURE__*/React.createElement("div", {
        className: "flex items-center gap-4 py-2 border-b border-[#E8E8ED]/60"
      }, /*#__PURE__*/React.createElement("span", {
        className: "text-[#1D1D1F]"
      }, /*#__PURE__*/React.createElement("svg", {
        className: "w-6 h-6",
        fill: "none",
        stroke: "currentColor",
        strokeWidth: "2.5",
        viewBox: "0 0 24 24"
      }, /*#__PURE__*/React.createElement("path", {
        strokeLinecap: "round",
        strokeLinejoin: "round",
        d: "M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
      }))), /*#__PURE__*/React.createElement("input", {
        type: "text",
        autoFocus: true,
        placeholder: "\u68C0\u7D22\u5DE5\u4F5C\u53F0\u4FE1\u606F...",
        value: searchQuery,
        onChange: function onChange(e) {
          return setSearchQuery(e.target.value);
        },
        className: "search-input-large"
      }), /*#__PURE__*/React.createElement("button", {
        onClick: function onClick() {
          if (searchQuery) {
            setSearchQuery('');
          } else {
            setIsSearchOpen(false);
          }
        },
        className: "w-7 h-7 rounded-full flex items-center justify-center bg-[#86868B]/10 hover:bg-[#86868B]/20 text-[#1D1D1F] transition-all"
      }, /*#__PURE__*/React.createElement("svg", {
        className: "w-4.5 h-4.5",
        fill: "none",
        stroke: "currentColor",
        strokeWidth: "2",
        viewBox: "0 0 24 24"
      }, /*#__PURE__*/React.createElement("path", {
        strokeLinecap: "round",
        strokeLinejoin: "round",
        d: "M6 18L18 6M6 6l12 12"
      })))), searchQuery.trim() && /*#__PURE__*/React.createElement("div", {
        className: "mt-6"
      }, /*#__PURE__*/React.createElement("h4", {
        className: "text-[11px] font-semibold text-[#86868B] tracking-wider uppercase mb-3"
      }, "\u5339\u914D\u7684\u9700\u6C42/\u4E8B\u52A1\u5217\u8868"), matchedItems.length > 0 ? /*#__PURE__*/React.createElement("div", {
        className: "space-y-1 max-h-[320px] overflow-y-auto overflow-x-hidden pr-1"
      }, matchedItems.map(function (item) {
        return /*#__PURE__*/React.createElement("div", {
          key: item.id,
          onClick: function onClick() {
            var targetTab = item.searchType === 'special' || item.tags === '\u884C\u653F' ? 'admin' : isDemandCategory(item.tags) ? 'demand' : currentTab;
            if (item.searchType === 'version') {
              var version = item.versionRecord || {};
              targetTab = isDemandCategory(version.system) ? 'demand' : targetTab;
            }
            setPreviewItem(null);
            setDetailItem(null);
            setActiveSpecialPage(null);
            setActiveItemPage(null);
            setCurrentTab(targetTab);
            if (item.searchType === 'special') {
              setActiveVersionPage(null);
              setActiveSpecialPage(item.specialName || item.title);
            } else if (item.searchType === 'version') {
              setActiveVersionManageSystem(item.versionRecord && item.versionRecord.system || null);
              setActiveVersionPage(item.versionRecord);
            } else {
              setActiveVersionPage(null);
              setActiveItemPage(item);
            }
            setSearchQuery('');
            setIsSearchOpen(false);
          },
          className: "search-suggest-row"
        }, /*#__PURE__*/React.createElement("span", {
          className: "text-[#86868B]"
        }, /*#__PURE__*/React.createElement("svg", {
          className: "w-4.5 h-4.5",
          fill: "none",
          stroke: "currentColor",
          strokeWidth: "2.2",
          viewBox: "0 0 24 24"
        }, /*#__PURE__*/React.createElement("path", {
          strokeLinecap: "round",
          strokeLinejoin: "round",
          d: "M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
        }))), /*#__PURE__*/React.createElement("span", {
          className: "font-normal"
        }, highlightText(item.title, searchQuery)));
      })) : /*#__PURE__*/React.createElement("div", {
        className: "py-4 text-sm text-[#86868B]"
      }, "未找到与 \"", searchQuery, "\" 相关的需求或事务"))))), renderAiFloatingAssistant(), previewingFile && /*#__PURE__*/React.createElement("div", {
        className: "fixed inset-0 bg-black/85 backdrop-blur-md flex flex-col z-[60] animate-fadeIn"
      }, /*#__PURE__*/React.createElement("div", {
        className: "w-full h-14 bg-black/45 backdrop-blur-sm border-b border-white/10 flex items-center justify-between px-6 text-white select-none flex-shrink-0"
      }, /*#__PURE__*/React.createElement("div", {
        className: "flex flex-col min-w-0"
      }, /*#__PURE__*/React.createElement("span", {
        className: "text-xs font-semibold truncate"
      }, previewingFile.name), /*#__PURE__*/React.createElement("span", {
        className: "text-[10px] text-white/60"
      }, previewingFile.size)), /*#__PURE__*/React.createElement("div", {
        className: "flex items-center gap-3"
      }, /*#__PURE__*/React.createElement("a", {
        href: getAttachmentUrl(previewingFile),
        download: previewingFile.name,
        className: "px-3.5 py-1.5 bg-white/10 hover:bg-white/20 active:scale-95 transition-all rounded-lg text-xs font-medium flex items-center gap-1.5",
        onClick: function onClick(e) {
          return e.stopPropagation();
        }
      }, /*#__PURE__*/React.createElement("span", null, "\uD83D\uDCE5"), /*#__PURE__*/React.createElement("span", null, "\u4E0B\u8F7D\u6587\u4EF6")), /*#__PURE__*/React.createElement("button", {
        onClick: function onClick() {
          return setPreviewingFile(null);
        },
        className: "w-9 h-9 rounded-full flex items-center justify-center bg-white/15 hover:bg-white/35 active:scale-90 transition-all font-semibold text-lg border border-white/10",
        title: "\u5173\u95ED\u9884\u89C8"
      }, "\xD7"))), /*#__PURE__*/React.createElement("div", {
        onClick: function onClick() {
          return setPreviewingFile(null);
        },
        className: "flex-1 w-full overflow-auto flex items-center justify-center p-6 bg-black/20 cursor-zoom-out"
      }, isImageAttachment(previewingFile) ? /*#__PURE__*/React.createElement("img", {
        src: getAttachmentUrl(previewingFile),
        alt: previewingFile.name,
        className: "max-w-full max-h-[85vh] object-contain rounded-lg shadow-2xl animate-scaleUp cursor-default",
        onClick: function onClick(e) {
          return e.stopPropagation();
        }
      }) : String(previewingFile.type || '').includes('pdf') ? /*#__PURE__*/React.createElement("iframe", {
        src: getAttachmentUrl(previewingFile),
        title: previewingFile.name,
        className: "w-full max-w-4xl h-[80vh] border-none rounded-xl shadow-2xl animate-scaleUp",
        onClick: function onClick(e) {
          return e.stopPropagation();
        }
      }) : /*#__PURE__*/React.createElement("div", {
        className: "bg-white/95 backdrop-blur-md rounded-2xl p-8 w-80 text-center shadow-2xl border border-white/10 space-y-4 animate-scaleUp cursor-default",
        onClick: function onClick(e) {
          return e.stopPropagation();
        }
      }, /*#__PURE__*/React.createElement("div", {
        className: "w-16 h-16 bg-[#F5F5F7] rounded-full flex items-center justify-center mx-auto text-3xl"
      }, "\uD83D\uDCC1"), /*#__PURE__*/React.createElement("div", null, /*#__PURE__*/React.createElement("h3", {
        className: "text-sm font-semibold text-black"
      }, previewingFile.name), /*#__PURE__*/React.createElement("p", {
        className: "text-xs text-[#86868B] mt-1"
      }, "\u8BE5\u683C\u5F0F\u6682\u4E0D\u652F\u6301\u5728\u7EBF\u9884\u89C8")), /*#__PURE__*/React.createElement("div", {
        className: "space-y-2"
      }, /*#__PURE__*/React.createElement("a", {
        href: getAttachmentUrl(previewingFile),
        download: previewingFile.name,
        className: "block w-full py-2 bg-black hover:opacity-90 active:scale-98 transition-all text-white rounded-xl text-xs font-medium text-center"
      }, "\u76F4\u63A5\u4E0B\u8F7D\u6587\u4EF6"), /*#__PURE__*/React.createElement("button", {
        type: "button",
        onClick: function onClick() {
          return setPreviewingFile(null);
        },
        className: "block w-full py-2 border border-[#E8E8ED] hover:bg-[#F5F5F7] active:scale-98 transition-all text-[#1D1D1F] rounded-xl text-xs font-medium text-center"
      }, "\u5173\u95ED\u9884\u89C8")))))), /*#__PURE__*/React.createElement("nav", {
    "aria-label": "底部悬浮导航",
    style: { position: 'fixed', bottom: '18px', left: '50%', transform: 'translateX(-50%)', zIndex: 90 },
    className: "lk-floating-dock flex items-center gap-2 rounded-full px-2.5 py-1.5"
  }, React.createElement("div", { className:"flex items-center gap-0.5" },
    [
      ['weekly',tr('Today','今日'),'M4 5h16v15H4z M8 3v4m8-4v4M4 10h16M8 14h2m3 0h2',['inbox','calendar']],
      ['wenyuan',tr('Tasks','任务'),'M20 12v8H4V4h11M9 10l3 3 9-9',['goals','align']],
      ['demand',tr('Product','产品'),'M2 7l10-5 10 5-10 5zM2 12l10 5 10-5M2 17l10 5 10-5',[]],
      ['review',tr('Review','复盘'),'M3 3v17h18M7 16v-5m5 5V6m5 10V9',['analysis']],
      ['settings',tr('Settings','设置'),'M9 3h6l1 3 3 1 2 4-2 2 1 4-4 3-3-1-3 2-4-2v-3l-3-2v-4l3-2V5z M15 12a3 3 0 1 1-6 0 3 3 0 1 1 6 0',[]]
    ].map(function (entry) {
      var active = (entry[0] === currentTab || entry[3].includes(currentTab)) && !isSearchOpen;
      return React.createElement('button', {
        key:entry[0],type:'button','aria-current':active?'page':undefined,
        onClick:function () { openTopMenuHome(entry[0]); if(entry[0]==='demand') setDemandOverviewMode('versions'); },
        className:'inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] transition-all whitespace-nowrap ' +
          (active ? 'bg-[#EEF3FE] text-[#0022AB] font-semibold' : 'text-[#64748B] hover:bg-[#F5F7FC]')
      }, React.createElement('svg',{width:15,height:15,viewBox:'0 0 24 24',fill:'none',stroke:'currentColor',strokeWidth:1.7,
        strokeLinejoin:'round',strokeLinecap:'round'},React.createElement('path',{d:entry[2]})),entry[1]);
    })), React.createElement("span", {
    className: "h-4 w-px bg-[#E2E8F4]"
  }), /*#__PURE__*/React.createElement("button", {
    type: "button",
    title: aiCommandOpen ? tr("Close AI Command Bar", "收起 AI 指令条") : tr("AI Command Bar / New Spec", "AI 快速指令 / 新增需求"),
    onClick: function onClick() {
      setAiCommandOpen(function (prev) { return !prev; });
    },
    className: "ml-0.5 flex h-[36px] w-[36px] items-center justify-center rounded-full text-[19px] font-normal leading-none text-white active:scale-95 transition-all ".concat(aiCommandOpen ? 'bg-[#0F172A] shadow-[0_4px_14px_rgba(15,23,42,0.28)]' : 'bg-[#0022AB] shadow-[0_4px_14px_rgba(0,34,171,0.3)] hover:bg-[#00187A]')
  }, /*#__PURE__*/React.createElement("span", {
    style: { display: 'inline-block', transition: 'transform 0.2s ease', transform: aiCommandOpen ? 'rotate(45deg)' : 'rotate(0deg)' }
  }, "+"))), window.AiCommandBar && /*#__PURE__*/React.createElement(window.AiCommandBar, {
    open: aiCommandOpen,
    onClose: function onClose() {
      return setAiCommandOpen(false);
    },
    onParse: handleParseAiCommand,
    onExecute: handleExecuteAiCommandActions,
    onOpenManualCreate: function onOpenManualCreate() {
      setDemandCreateOpen(true);
    }
  }), window.DemandCreateModal && /*#__PURE__*/React.createElement(window.DemandCreateModal, {
    open: demandCreateOpen,
    defaultSystem: versionPlatformFilter || (window.KorinSystems ? window.KorinSystems.getDefaultSystem() : ''),
    initialDraft: demandCreateDraft,
    metaDict: metaDict,
    versionRecords: versionRecords,
    onAiMatchMeta: function onAiMatchMeta(payload) {
      return handleAiMatchMeta(payload, null);
    },
    onClose: function onClose() {
      setDemandCreateDraft(null);
      return setDemandCreateOpen(false);
    },
    onCreate: handleCreateDemandFromModal
  }), window.WecomImportModal && /*#__PURE__*/React.createElement(window.WecomImportModal, {
    open: wecomImportOpen,
    onClose: function onClose() {
      return setWecomImportOpen(false);
    },
    onSync: handleSyncWecomSheet
  }), window.MetaDictModal && /*#__PURE__*/React.createElement(window.MetaDictModal, {
    open: metaDictOpen,
    metaDict: metaDict,
    onClose: function onClose() {
      return setMetaDictOpen(false);
    },
    onSave: handleSaveMetaDict
  }), window.OnboardingModal && /*#__PURE__*/React.createElement(window.OnboardingModal, {
    open: onboardingOpen,
    onSkip: function onSkip() {
      setOnboardingOpen(false);
      handleSaveMetaDict(_objectSpread({}, metaDict, { systemsConfigured: true }));
    },
    onComplete: function onComplete(customSystems) {
      var nextMods = {};
      var nextMs = {};
      customSystems.forEach(function (s) {
        nextMods[s.id] = [];
        nextMs[s.id] = [{ name: '常规迭代', targetDate: '', quarter: '', description: '' }];
      });
      return handleSaveMetaDict(_objectSpread({}, metaDict, {
        systems: customSystems,
        systemsConfigured: true,
        modulesBySystem: nextMods,
        milestonesBySystem: nextMs
      })).then(function () {
        setOnboardingOpen(false);
      });
    }
  }), zoomHudVisible && /*#__PURE__*/React.createElement("div", {
    role: "status",
    "aria-live": "polite",
    style: { position: 'fixed', top: '16px', right: '18px', zIndex: 220, pointerEvents: 'none' },
    className: "flex items-center gap-2 rounded-full bg-[#0F172A]/88 px-3.5 py-1.5 text-[12px] font-semibold tracking-[0.01em] text-white shadow-[0_8px_24px_rgba(15,23,42,0.22)] backdrop-blur-md tabular-nums"
  }, /*#__PURE__*/React.createElement("span", {
    className: "h-1.5 w-1.5 rounded-full " + (displayZoom === 100 ? "bg-[#38BDF8]" : "bg-[#60A5FA]")
  }), tr("Zoom · ", "缩放 · "), displayZoom, "%"));
}
function KorinErrorBoundary(props) {
  React.Component.call(this, props);
  this.state = { error: null };
}
KorinErrorBoundary.prototype = Object.create(React.Component.prototype);
KorinErrorBoundary.prototype.constructor = KorinErrorBoundary;
KorinErrorBoundary.getDerivedStateFromError = function (err) {
  return { error: err };
};
KorinErrorBoundary.prototype.render = function () {
  if (this.state && this.state.error) {
    var msg = String((this.state.error && (this.state.error.stack || this.state.error.message)) || this.state.error);
    return React.createElement('div', { style: { padding: '24px', maxWidth: '720px', margin: '40px auto', fontFamily: 'monospace', background: '#FFF1F2', border: '1px solid #FECDD3', borderRadius: '14px', color: '#9F1239' } },
      React.createElement('div', { style: { fontWeight: 700, marginBottom: '8px', fontSize: '14px' } }, 'Korin Desk Render Error'),
      React.createElement('pre', { style: { whiteSpace: 'pre-wrap', fontSize: '12px', margin: 0 } }, msg)
    );
  }
  return this.props.children;
};
var root = ReactDOM.createRoot(document.getElementById('root'));
root.render( /*#__PURE__*/React.createElement(KorinErrorBoundary, null, /*#__PURE__*/React.createElement(AppleWorkstation, null)));
//# sourceMappingURL=data:application/json;charset=utf-8;base64,eyJ2ZXJzaW9uIjozLCJuYW1lcyI6WyJfUmVhY3QiLCJSZWFjdCIsInVzZVN0YXRlIiwidXNlTWVtbyIsInVzZUVmZmVjdCIsIklOSVRJQUxfREFUQSIsIndpbmRvdyIsIkNvcmVTdHVkaW9Jbml0aWFsRGF0YSIsIl93aW5kb3ckQ29yZVN0dWRpb1V0aSIsIkNvcmVTdHVkaW9VdGlscyIsImNoYXJUb1BpbnlpbkluaXRpYWxzIiwiZm9ybWF0Qnl0ZXMiLCJoaWdobGlnaHRUZXh0IiwiX3dpbmRvdyRDb3JlU3R1ZGlvQ29tIiwiQ29yZVN0dWRpb0NvbXBvbmVudHMiLCJGbG9hdGluZ0lucHV0IiwiRmxvYXRpbmdUZXh0YXJlYSIsIkZsb2F0aW5nVGFnSW5wdXQiLCJBcHBsZVdvcmtzdGF0aW9uIiwiX3VzZVN0YXRlIiwiX3VzZVN0YXRlMiIsIl9zbGljZWRUb0FycmF5IiwiY3VycmVudFRhYiIsInNldEN1cnJlbnRUYWIiLCJfdXNlU3RhdGUzIiwiX3VzZVN0YXRlNCIsImlzU2VhcmNoT3BlbiIsInNldElzU2VhcmNoT3BlbiIsIl91c2VTdGF0ZTUiLCJfdXNlU3RhdGU2Iiwic2VsZWN0ZWRJbnB1dENhdGVnb3J5Iiwic2V0U2VsZWN0ZWRJbnB1dENhdGVnb3J5IiwiX3VzZVN0YXRlNyIsIl91c2VTdGF0ZTgiLCJpdGVtcyIsInNldEl0ZW1zIiwiX3VzZVN0YXRlOSIsIl91c2VTdGF0ZTEwIiwic2VhcmNoUXVlcnkiLCJzZXRTZWFyY2hRdWVyeSIsIl91c2VTdGF0ZTExIiwiX3VzZVN0YXRlMTIiLCJwcmV2aWV3SXRlbSIsInNldFByZXZpZXdJdGVtIiwiX3VzZVN0YXRlMTMiLCJfdXNlU3RhdGUxNCIsImRldGFpbEl0ZW0iLCJzZXREZXRhaWxJdGVtIiwiX3VzZVN0YXRlMTUiLCJfdXNlU3RhdGUxNiIsImlucHV0VGl0bGUiLCJzZXRJbnB1dFRpdGxlIiwiX3VzZVN0YXRlMTciLCJfdXNlU3RhdGUxOCIsIm1hdGNoZWRJdGVtSWQiLCJzZXRNYXRjaGVkSXRlbUlkIiwiX3VzZVN0YXRlMTkiLCJfdXNlU3RhdGUyMCIsImlucHV0TG9nIiwic2V0SW5wdXRMb2ciLCJfdXNlU3RhdGUyMSIsIl91c2VTdGF0ZTIyIiwiaW5wdXRQYXJ0eSIsInNldElucHV0UGFydHkiLCJfdXNlU3RhdGUyMyIsIl91c2VTdGF0ZTI0IiwiaW5wdXRQYXJ0eVF1ZXJ5Iiwic2V0SW5wdXRQYXJ0eVF1ZXJ5IiwiX3VzZVN0YXRlMjUiLCJfdXNlU3RhdGUyNiIsImlucHV0U3BlY2lhbCIsInNldElucHV0U3BlY2lhbCIsIl91c2VTdGF0ZTI3IiwiX3VzZVN0YXRlMjgiLCJpbnB1dFNwZWNpYWxRdWVyeSIsInNldElucHV0U3BlY2lhbFF1ZXJ5IiwiX3VzZVN0YXRlMjkiLCJEYXRlIiwidG9JU09TdHJpbmciLCJzcGxpdCIsIl91c2VTdGF0ZTMwIiwiaW5wdXREYXRlIiwic2V0SW5wdXREYXRlIiwiX3VzZVN0YXRlMzEiLCJfdXNlU3RhdGUzMiIsImlucHV0QXR0YWNobWVudHMiLCJzZXRJbnB1dEF0dGFjaG1lbnRzIiwiX3VzZVN0YXRlMzMiLCJfdXNlU3RhdGUzNCIsInByZXZpZXdpbmdGaWxlIiwic2V0UHJldmlld2luZ0ZpbGUiLCJfdXNlU3RhdGUzNSIsIl91c2VTdGF0ZTM2Iiwic2hvd1RpdGxlU3VnZ2VzdGlvbnMiLCJzZXRTaG93VGl0bGVTdWdnZXN0aW9ucyIsIl91c2VTdGF0ZTM3IiwiX3VzZVN0YXRlMzgiLCJzaG93UGFydHlTdWdnZXN0aW9ucyIsInNldFNob3dQYXJ0eVN1Z2dlc3Rpb25zIiwiX3VzZVN0YXRlMzkiLCJfdXNlU3RhdGU0MCIsInNob3dTcGVjaWFsU3VnZ2VzdGlvbnMiLCJzZXRTaG93U3BlY2lhbFN1Z2dlc3Rpb25zIiwiX3VzZVN0YXRlNDEiLCJfdXNlU3RhdGU0MiIsInNlbGVjdGVkU3BlY2lhbEZpbHRlciIsInNldFNlbGVjdGVkU3BlY2lhbEZpbHRlciIsIl91c2VTdGF0ZTQzIiwiX3VzZVN0YXRlNDQiLCJhY3RpdmVTcGVjaWFsUGFnZSIsInNldEFjdGl2ZVNwZWNpYWxQYWdlIiwiX3VzZVN0YXRlNDUiLCJfdXNlU3RhdGU0NiIsImFjdGl2ZUl0ZW1QYWdlIiwic2V0QWN0aXZlSXRlbVBhZ2UiLCJfdXNlU3RhdGU0NyIsIl91c2VTdGF0ZTQ4IiwiaXNTdGF0dXNEcm9wZG93bk9wZW4iLCJzZXRJc1N0YXR1c0Ryb3Bkb3duT3BlbiIsIl91c2VTdGF0ZTQ5IiwiX3VzZVN0YXRlNTAiLCJpc0FkbWluRmlsdGVyT3BlbiIsInNldElzQWRtaW5GaWx0ZXJPcGVuIiwiX3VzZVN0YXRlNTEiLCJfdXNlU3RhdGU1MiIsImV4cGFuZGVkQWRtaW5GaWx0ZXIiLCJzZXRFeHBhbmRlZEFkbWluRmlsdGVyIiwiX3VzZVN0YXRlNTMiLCJfdXNlU3RhdGU1NCIsInNlbGVjdGVkQWRtaW5TcGVjaWFscyIsInNldFNlbGVjdGVkQWRtaW5TcGVjaWFscyIsIl91c2VTdGF0ZTU1IiwiX3VzZVN0YXRlNTYiLCJzZWxlY3RlZEFkbWluUGFydGllcyIsInNldFNlbGVjdGVkQWRtaW5QYXJ0aWVzIiwiX3VzZVN0YXRlNTciLCJfdXNlU3RhdGU1OCIsImlzQWRtaW5Tb3J0T3BlbiIsInNldElzQWRtaW5Tb3J0T3BlbiIsIl91c2VTdGF0ZTU5IiwiX3VzZVN0YXRlNjAiLCJhZG1pblNvcnRNb2RlIiwic2V0QWRtaW5Tb3J0TW9kZSIsIl91c2VTdGF0ZTYxIiwiX3VzZVN0YXRlNjIiLCJhZG1pbkNyZWF0ZU1vZGUiLCJzZXRBZG1pbkNyZWF0ZU1vZGUiLCJfdXNlU3RhdGU2MyIsInNwZWNpYWwiLCJhZmZhaXIiLCJfdXNlU3RhdGU2NCIsImV4cGFuZGVkQWRtaW5DcmVhdGVMaXN0cyIsInNldEV4cGFuZGVkQWRtaW5DcmVhdGVMaXN0cyIsIl91c2VTdGF0ZTY1IiwiX3VzZVN0YXRlNjYiLCJhZG1pblNwZWNpYWxTaGVsbHMiLCJzZXRBZG1pblNwZWNpYWxTaGVsbHMiLCJfdXNlU3RhdGU2NyIsIl91c2VTdGF0ZTY4Iiwic3BlY2lhbE5hbWVJbnB1dCIsInNldFNwZWNpYWxOYW1lSW5wdXQiLCJfdXNlU3RhdGU2OSIsIl91c2VTdGF0ZTcwIiwic3BlY2lhbERlc2NJbnB1dCIsInNldFNwZWNpYWxEZXNjSW5wdXQiLCJfdXNlU3RhdGU3MSIsIl91c2VTdGF0ZTcyIiwic3BlY2lhbFBhcnR5SW5wdXQiLCJzZXRTcGVjaWFsUGFydHlJbnB1dCIsIl91c2VTdGF0ZTczIiwiX3VzZVN0YXRlNzQiLCJzcGVjaWFsUGFydHlRdWVyeSIsInNldFNwZWNpYWxQYXJ0eVF1ZXJ5IiwiX3VzZVN0YXRlNzUiLCJfdXNlU3RhdGU3NiIsInNwZWNpYWxTdGF0dXNJbnB1dCIsInNldFNwZWNpYWxTdGF0dXNJbnB1dCIsIl91c2VTdGF0ZTc3IiwiX3VzZVN0YXRlNzgiLCJzcGVjaWFsU3RhcnREYXRlSW5wdXQiLCJzZXRTcGVjaWFsU3RhcnREYXRlSW5wdXQiLCJfdXNlU3RhdGU3OSIsIl91c2VTdGF0ZTgwIiwic3BlY2lhbEVuZERhdGVJbnB1dCIsInNldFNwZWNpYWxFbmREYXRlSW5wdXQiLCJfdXNlU3RhdGU4MSIsIl91c2VTdGF0ZTgyIiwic3BlY2lhbEF0dGFjaG1lbnRzSW5wdXQiLCJzZXRTcGVjaWFsQXR0YWNobWVudHNJbnB1dCIsIl91c2VTdGF0ZTgzIiwiX3VzZVN0YXRlODQiLCJzZWxlY3RlZFNwZWNpYWxBZmZhaXJJZHMiLCJzZXRTZWxlY3RlZFNwZWNpYWxBZmZhaXJJZHMiLCJfdXNlU3RhdGU4NSIsIl91c2VTdGF0ZTg2Iiwic2hvd1NwZWNpYWxQYXJ0eVN1Z2dlc3Rpb25zIiwic2V0U2hvd1NwZWNpYWxQYXJ0eVN1Z2dlc3Rpb25zIiwiREVNQU5EX0NBVEVHT1JJRVMiLCJpc0RlbWFuZENhdGVnb3J5IiwiY2F0ZWdvcnkiLCJpbmNsdWRlcyIsImlzRGVtYW5kVGFiIiwiZ2V0SXRlbVR5cGVOYW1lIiwiY2F0ZWdvcnlPclRhZ3MiLCJjdXJyZW50UGFnZUl0ZW1UeXBlTmFtZSIsImlucHV0SXRlbVR5cGVOYW1lIiwiZ2V0UmVjb3JkVHlwZUJ5SXRlbSIsIml0ZW0iLCJ0YWdzIiwibWF0Y2hlZEl0ZW1zIiwicXVlcnkiLCJ0b0xvd2VyQ2FzZSIsInRyaW0iLCJmaWx0ZXIiLCJ0aXRsZSIsInBpbnlpbiIsImN1cnJlbnRfbG9nIiwiYXNzb2NpYXRlZF9wYXJ0eSIsInNwZWNpYWxUaW1lbGluZUV2ZW50cyIsImV2ZW50cyIsImZvckVhY2giLCJzcGVjaWFscyIsIm1hcCIsInMiLCJsb2dzIiwibG9nIiwiZGF0ZSIsInVwZGF0ZWRfYXQiLCJwdXNoIiwiYXR0YWNobWVudHMiLCJpdGVtVGl0bGUiLCJpdGVtSWQiLCJpZCIsIml0ZW1UYWdzIiwiaXRlbVN0YXR1cyIsInN0YXR1cyIsInNvcnQiLCJhIiwiYiIsImxvY2FsZUNvbXBhcmUiLCJzcGVjaWFsSXRlbXMiLCJpc1NwZWNpYWxGaW5pc2hlZCIsImxlbmd0aCIsImV2ZXJ5IiwiZmlsdGVyZWRJdGVtcyIsInRhYlNwZWNpYWxzIiwic3BlY2lhbHNNYXAiLCJzTmFtZSIsIngiLCJpc1VuZmluaXNoZWQiLCJzb21lIiwibmFtZSIsIk9iamVjdCIsInZhbHVlcyIsImRpc3BsYXllZEl0ZW1zIiwidGl0bGVTdWdnZXN0aW9ucyIsIml0ZW1QaW55aW4iLCJhbGxQYXJ0aWVzIiwibGlzdCIsInBhcnRzIiwicCIsInRyaW1tZWQiLCJwYXJ0eVN1Z2dlc3Rpb25zIiwicGFydHkiLCJhbGxTcGVjaWFscyIsInNwZWNpYWxTdWdnZXN0aW9ucyIsInNwIiwiaGFuZGxlVXBkYXRlSXRlbVN0YXR1cyIsIm5ld1N0YXR1cyIsInByZXZJdGVtcyIsIl9vYmplY3RTcHJlYWQiLCJwcmV2IiwiaGFuZGxlRWRpdEN1cnJlbnRJdGVtIiwicHJlZmlsbGVkUGFydHkiLCJCb29sZWFuIiwicHJlZmlsbGVkU3BlY2lhbCIsImhhbmRsZVNlbGVjdENhdGVnb3J5IiwiaGFuZGxlVGl0bGVDaGFuZ2UiLCJ2YWwiLCJvcmlnaW5hbEl0ZW0iLCJmaW5kIiwiaGFuZGxlSW5zZXJ0U3VibWl0IiwiZSIsInByZXZlbnREZWZhdWx0IiwicGFydHlTdHIiLCJqb2luIiwic3BlY2lhbFN0ciIsInVwZGF0ZWRJdGVtcyIsIm5ld0xvZ1RleHQiLCJleGlzdGluZ0xvZ3MiLCJpc05ld0xvZyIsInVwZGF0ZWRMb2dzIiwiX3RvQ29uc3VtYWJsZUFycmF5IiwiY29uY2F0IiwidXBkYXRlZEF0dGFjaG1lbnRzIiwibWF0Y2hlZEl0ZW0iLCJyZW1haW5pbmdJdGVtcyIsImxvZ0NvbnRlbnQiLCJuZXdJdGVtIiwibm93IiwidG9TdHJpbmciLCJyZXNldFNwZWNpYWxDcmVhdGVGb3JtIiwiaGFuZGxlQ3JlYXRlQWRtaW5TcGVjaWFsIiwidG9kYXkiLCJuZXdTcGVjaWFsIiwiZGVzY3JpcHRpb24iLCJzdGFydF9kYXRlIiwiZW5kX2RhdGUiLCJjcmVhdGVkX2F0IiwidG9nZ2xlU2VsZWN0ZWRWYWx1ZSIsInZhbHVlIiwic2VsZWN0ZWRWYWx1ZXMiLCJzZXRTZWxlY3RlZFZhbHVlcyIsImZvcm1hdERhdGVUaW1lIiwiZm9ybWF0VXBkYXRlZEF0IiwiZm9ybWF0U2hvcnRVcGRhdGVkQXQiLCJfZGF0ZSRzcGxpdCIsIl9kYXRlJHNwbGl0MiIsIm1vbnRoIiwiZGF5IiwiZ2V0U3RhdHVzVGV4dCIsImdldFN0YXR1c1BpbGxDbGFzcyIsInJlbmRlckFkbWluSXRlbURldGFpbCIsImNyZWF0ZUVsZW1lbnQiLCJjbGFzc05hbWUiLCJvbkNsaWNrIiwiaWR4Iiwia2V5IiwiZmlsZSIsImZJZHgiLCJzaXplIiwicmVuZGVyQWRtaW5TcGVjaWFsRGV0YWlsIiwiZ2V0Q3JlYXRlZERhdGUiLCJzb3J0ZWRTcGVjaWFsSXRlbXMiLCJsYXRlc3RVcGRhdGVkIiwicmVkdWNlIiwibGF0ZXN0IiwiY3JlYXRlZEF0IiwiZWFybGllc3QiLCJyZWxhdGVkUGFydGllcyIsIkFycmF5IiwiZnJvbSIsIlNldCIsImZsYXRNYXAiLCJpc0ZpbmlzaGVkIiwidG9waWNHcmlkQ2xhc3MiLCJzY3JvbGxUb0FmZmFpciIsInRhcmdldCIsImRvY3VtZW50IiwiZ2V0RWxlbWVudEJ5SWQiLCJzY3JvbGxJbnRvVmlldyIsImJlaGF2aW9yIiwiYmxvY2siLCJsYXRlc3RMb2ciLCJyZW5kZXJBZG1pblNlYXJjaExpc3QiLCJhZG1pbkl0ZW1zIiwic3RhdHVzRGlzcGxheU1hcCIsImZvcm1hdEFkbWluVXBkYXRlZEF0Iiwic29ydE9wdGlvbnMiLCJsYWJlbCIsImN1cnJlbnRTb3J0T3B0aW9uIiwib3B0aW9uIiwiZ2V0SXRlbUNyZWF0ZWREYXRlIiwiYWRtaW5TcGVjaWFsTmFtZXMiLCJfaXRlbSRzcGVjaWFsIiwiYWRtaW5QYXJ0eU5hbWVzIiwic3BlY2lhbFNoZWxscyIsInNoZWxsSXRlbXMiLCJsYXRlc3RJdGVtIiwibmV3ZXN0Q3JlYXRlZCIsImxhdGVzdERhdGUiLCJjcmVhdGVkRGF0ZSIsInVuZmluaXNoZWRDb3VudCIsInR5cGUiLCJzdWJ0aXRsZSIsInN0YXR1c1JhdyIsImNoaWxkU3RhdHVzZXMiLCJyYXciLCJhZmZhaXJSb3dzIiwic2VsZWN0ZWRTdGF0dXMiLCJhbGxSb3dzIiwicm93IiwiX3JvdyRjaGlsZFN0YXR1c2VzIiwic3BlY2lhbE1hdGNoZWQiLCJwYXJ0eU1hdGNoZWQiLCJzdGF0dXNNYXRjaGVkIiwic2VsZWN0ZWRDb3VudCIsImZpbHRlckdyb3VwcyIsIm9wdGlvbnMiLCJzZWxlY3RlZCIsInNldFNlbGVjdGVkIiwiY2xlYXJBbGxGaWx0ZXJzIiwiZmlsbCIsInN0cm9rZSIsInN0cm9rZVdpZHRoIiwidmlld0JveCIsInN0cm9rZUxpbmVjYXAiLCJzdHJva2VMaW5lam9pbiIsImQiLCJzdG9wUHJvcGFnYXRpb24iLCJncm91cCIsImNoZWNrZWQiLCJvbkNoYW5nZSIsInYiLCJyZXBsYWNlIiwiRnJhZ21lbnQiLCJyZW5kZXJBZG1pbkNyZWF0ZUxhbmRpbmciLCJjb2xsYXBzZWRDcmVhdGVMaXN0TGltaXQiLCJhY3RpdmVBZG1pbkl0ZW1zIiwiYWN0aXZlU3BlY2lhbE1hcCIsImNvdW50IiwiX2l0ZW0kc3BlY2lhbDIiLCJzcGVjaWFsTmFtZSIsImFjdGl2ZVNwZWNpYWxzIiwiYWN0aXZlQWZmYWlycyIsInZpc2libGVTcGVjaWFscyIsInNsaWNlIiwidmlzaWJsZUFmZmFpcnMiLCJnZXRBZG1pbkNyZWF0ZVN0YXR1c0RvdENsYXNzIiwiQWRtaW5DcmVhdGVDYXJkIiwiX3JlZiIsImljb24iLCJBZG1pbkNyZWF0ZUFjdGlvbkJ1dHRvbiIsIl9yZWYyIiwiY2hpbGRyZW4iLCJBZG1pbkNyZWF0ZUV4cGFuZEJ1dHRvbiIsIl9yZWYzIiwiZXhwYW5kZWQiLCJ0b3RhbCIsIl9kZWZpbmVQcm9wZXJ0eSIsIm9uU3VibWl0IiwicmVxdWlyZWQiLCJyb3dzIiwic2V0VGFncyIsImlucHV0VmFsdWUiLCJzZXRJbnB1dFZhbHVlIiwib25LZXlEb3duIiwib25Gb2N1cyIsIm9uQmx1ciIsInNldFRpbWVvdXQiLCJzcGVjaWFsUGFydHlTdWdnZXN0aW9ucyIsIm9uTW91c2VEb3duIiwiY2xpY2siLCJvbkRyYWdPdmVyIiwib25Ecm9wIiwiZmlsZXMiLCJkYXRhVHJhbnNmZXIiLCJuZXdBdHRhY2htZW50cyIsInVybCIsIlVSTCIsImNyZWF0ZU9iamVjdFVSTCIsIm11bHRpcGxlIiwiXyIsImkiLCJ5Iiwid2lkdGgiLCJoZWlnaHQiLCJyeCIsInN0eWxlIiwiZm9udFNpemUiLCJmb250V2VpZ2h0IiwibGV0dGVyU3BhY2luZyIsImNvbG9yIiwiZm9udEZhbWlseSIsInRleHRBbGlnbiIsIm1hcmdpbkJvdHRvbSIsIm1heFdpZHRoIiwibGluZUhlaWdodCIsImN4IiwiY3kiLCJyIiwiZXZlbnQiLCJsZWZ0IiwiZG90Q29sb3IiLCJvcHQiLCJhdXRvRm9jdXMiLCJwbGFjZWhvbGRlciIsImhyZWYiLCJkb3dubG9hZCIsInNyYyIsImFsdCIsInJvb3QiLCJSZWFjdERPTSIsImNyZWF0ZVJvb3QiLCJyZW5kZXIiXSwic291cmNlcyI6WyJodHRwOi8vMTI3LjAuMC4xOjg3NjUvc3JjL0FwcC5qc3g/dj0yMDI2MDYyNS1zcGVjaWFsLWNyZWF0ZSJdLCJzb3VyY2VzQ29udGVudCI6WyIvLyBDb3JlU3R1ZGlvIOS4u+W6lOeUqFxyXG5jb25zdCB7IHVzZVN0YXRlLCB1c2VNZW1vLCB1c2VFZmZlY3QgfSA9IFJlYWN0O1xyXG5jb25zdCBJTklUSUFMX0RBVEEgPSB3aW5kb3cuQ29yZVN0dWRpb0luaXRpYWxEYXRhIHx8IFtdO1xyXG5jb25zdCB7IGNoYXJUb1BpbnlpbkluaXRpYWxzLCBmb3JtYXRCeXRlcywgaGlnaGxpZ2h0VGV4dCB9ID0gd2luZG93LkNvcmVTdHVkaW9VdGlscztcclxuY29uc3QgeyBGbG9hdGluZ0lucHV0LCBGbG9hdGluZ1RleHRhcmVhLCBGbG9hdGluZ1RhZ0lucHV0IH0gPSB3aW5kb3cuQ29yZVN0dWRpb0NvbXBvbmVudHM7XHJcblxyXG5mdW5jdGlvbiBBcHBsZVdvcmtzdGF0aW9uKCkge1xyXG4gICAgICAgICAgICBjb25zdCBbY3VycmVudFRhYiwgc2V0Q3VycmVudFRhYl0gPSB1c2VTdGF0ZSgnYXJjaGl2ZScpOyBcclxuICAgICAgICAgICAgY29uc3QgW2lzU2VhcmNoT3Blbiwgc2V0SXNTZWFyY2hPcGVuXSA9IHVzZVN0YXRlKGZhbHNlKTtcclxuICAgICAgICAgICAgY29uc3QgW3NlbGVjdGVkSW5wdXRDYXRlZ29yeSwgc2V0U2VsZWN0ZWRJbnB1dENhdGVnb3J5XSA9IHVzZVN0YXRlKG51bGwpO1xyXG4gICAgICAgICAgICBjb25zdCBbaXRlbXMsIHNldEl0ZW1zXSA9IHVzZVN0YXRlKElOSVRJQUxfREFUQSk7XHJcbiAgICAgICAgICAgIGNvbnN0IFtzZWFyY2hRdWVyeSwgc2V0U2VhcmNoUXVlcnldID0gdXNlU3RhdGUoJycpO1xyXG4gICAgICAgICAgICBcclxuICAgICAgICAgICAgY29uc3QgW3ByZXZpZXdJdGVtLCBzZXRQcmV2aWV3SXRlbV0gPSB1c2VTdGF0ZShudWxsKTsgXHJcbiAgICAgICAgICAgIGNvbnN0IFtkZXRhaWxJdGVtLCBzZXREZXRhaWxJdGVtXSA9IHVzZVN0YXRlKG51bGwpOyAgIFxyXG4gICAgICAgICAgICBjb25zdCBbaW5wdXRUaXRsZSwgc2V0SW5wdXRUaXRsZV0gPSB1c2VTdGF0ZSgnJyk7XHJcbiAgICAgICAgICAgIGNvbnN0IFttYXRjaGVkSXRlbUlkLCBzZXRNYXRjaGVkSXRlbUlkXSA9IHVzZVN0YXRlKG51bGwpO1xyXG4gICAgICAgICAgICBjb25zdCBbaW5wdXRMb2csIHNldElucHV0TG9nXSA9IHVzZVN0YXRlKCcnKTtcclxuICAgICAgICAgICAgY29uc3QgW2lucHV0UGFydHksIHNldElucHV0UGFydHldID0gdXNlU3RhdGUoW10pO1xyXG4gICAgICAgICAgICBjb25zdCBbaW5wdXRQYXJ0eVF1ZXJ5LCBzZXRJbnB1dFBhcnR5UXVlcnldID0gdXNlU3RhdGUoJycpO1xyXG4gICAgICAgICAgICBjb25zdCBbaW5wdXRTcGVjaWFsLCBzZXRJbnB1dFNwZWNpYWxdID0gdXNlU3RhdGUoW10pO1xyXG4gICAgICAgICAgICBjb25zdCBbaW5wdXRTcGVjaWFsUXVlcnksIHNldElucHV0U3BlY2lhbFF1ZXJ5XSA9IHVzZVN0YXRlKCcnKTtcclxuICAgICAgICAgICAgY29uc3QgW2lucHV0RGF0ZSwgc2V0SW5wdXREYXRlXSA9IHVzZVN0YXRlKG5ldyBEYXRlKCkudG9JU09TdHJpbmcoKS5zcGxpdCgnVCcpWzBdKTtcclxuICAgICAgICAgICAgY29uc3QgW2lucHV0QXR0YWNobWVudHMsIHNldElucHV0QXR0YWNobWVudHNdID0gdXNlU3RhdGUoW10pO1xyXG4gICAgICAgICAgICBjb25zdCBbcHJldmlld2luZ0ZpbGUsIHNldFByZXZpZXdpbmdGaWxlXSA9IHVzZVN0YXRlKG51bGwpO1xyXG4gICAgICAgICAgICBjb25zdCBbc2hvd1RpdGxlU3VnZ2VzdGlvbnMsIHNldFNob3dUaXRsZVN1Z2dlc3Rpb25zXSA9IHVzZVN0YXRlKGZhbHNlKTtcclxuICAgICAgICAgICAgY29uc3QgW3Nob3dQYXJ0eVN1Z2dlc3Rpb25zLCBzZXRTaG93UGFydHlTdWdnZXN0aW9uc10gPSB1c2VTdGF0ZShmYWxzZSk7XHJcbiAgICAgICAgICAgIGNvbnN0IFtzaG93U3BlY2lhbFN1Z2dlc3Rpb25zLCBzZXRTaG93U3BlY2lhbFN1Z2dlc3Rpb25zXSA9IHVzZVN0YXRlKGZhbHNlKTtcclxuXHJcbiAgICAgICAgICAgIGNvbnN0IFtzZWxlY3RlZFNwZWNpYWxGaWx0ZXIsIHNldFNlbGVjdGVkU3BlY2lhbEZpbHRlcl0gPSB1c2VTdGF0ZShudWxsKTtcclxuICAgICAgICAgICAgY29uc3QgW2FjdGl2ZVNwZWNpYWxQYWdlLCBzZXRBY3RpdmVTcGVjaWFsUGFnZV0gPSB1c2VTdGF0ZShudWxsKTtcclxuICAgICAgICAgICAgY29uc3QgW2FjdGl2ZUl0ZW1QYWdlLCBzZXRBY3RpdmVJdGVtUGFnZV0gPSB1c2VTdGF0ZShudWxsKTtcclxuICAgICAgICAgICAgY29uc3QgW2lzU3RhdHVzRHJvcGRvd25PcGVuLCBzZXRJc1N0YXR1c0Ryb3Bkb3duT3Blbl0gPSB1c2VTdGF0ZShmYWxzZSk7XHJcbiAgICAgICAgICAgIGNvbnN0IFtpc0FkbWluRmlsdGVyT3Blbiwgc2V0SXNBZG1pbkZpbHRlck9wZW5dID0gdXNlU3RhdGUoZmFsc2UpO1xyXG4gICAgICAgICAgICBjb25zdCBbZXhwYW5kZWRBZG1pbkZpbHRlciwgc2V0RXhwYW5kZWRBZG1pbkZpbHRlcl0gPSB1c2VTdGF0ZShudWxsKTtcclxuICAgICAgICAgICAgY29uc3QgW3NlbGVjdGVkQWRtaW5TcGVjaWFscywgc2V0U2VsZWN0ZWRBZG1pblNwZWNpYWxzXSA9IHVzZVN0YXRlKFtdKTtcclxuICAgICAgICAgICAgY29uc3QgW3NlbGVjdGVkQWRtaW5QYXJ0aWVzLCBzZXRTZWxlY3RlZEFkbWluUGFydGllc10gPSB1c2VTdGF0ZShbXSk7XHJcbiAgICAgICAgICAgIGNvbnN0IFtpc0FkbWluU29ydE9wZW4sIHNldElzQWRtaW5Tb3J0T3Blbl0gPSB1c2VTdGF0ZShmYWxzZSk7XHJcbiAgICAgICAgICAgIGNvbnN0IFthZG1pblNvcnRNb2RlLCBzZXRBZG1pblNvcnRNb2RlXSA9IHVzZVN0YXRlKCdsYXRlc3QnKTtcclxuICAgICAgICAgICAgY29uc3QgW2FkbWluQ3JlYXRlTW9kZSwgc2V0QWRtaW5DcmVhdGVNb2RlXSA9IHVzZVN0YXRlKG51bGwpO1xyXG4gICAgICAgICAgICBjb25zdCBbZXhwYW5kZWRBZG1pbkNyZWF0ZUxpc3RzLCBzZXRFeHBhbmRlZEFkbWluQ3JlYXRlTGlzdHNdID0gdXNlU3RhdGUoe1xyXG4gICAgICAgICAgICAgICAgc3BlY2lhbDogZmFsc2UsXHJcbiAgICAgICAgICAgICAgICBhZmZhaXI6IGZhbHNlXHJcbiAgICAgICAgICAgIH0pO1xyXG4gICAgICAgICAgICBjb25zdCBbYWRtaW5TcGVjaWFsU2hlbGxzLCBzZXRBZG1pblNwZWNpYWxTaGVsbHNdID0gdXNlU3RhdGUoW10pO1xyXG4gICAgICAgICAgICBjb25zdCBbc3BlY2lhbE5hbWVJbnB1dCwgc2V0U3BlY2lhbE5hbWVJbnB1dF0gPSB1c2VTdGF0ZSgnJyk7XHJcbiAgICAgICAgICAgIGNvbnN0IFtzcGVjaWFsRGVzY0lucHV0LCBzZXRTcGVjaWFsRGVzY0lucHV0XSA9IHVzZVN0YXRlKCcnKTtcclxuICAgICAgICAgICAgY29uc3QgW3NwZWNpYWxQYXJ0eUlucHV0LCBzZXRTcGVjaWFsUGFydHlJbnB1dF0gPSB1c2VTdGF0ZShbXSk7XHJcbiAgICAgICAgICAgIGNvbnN0IFtzcGVjaWFsUGFydHlRdWVyeSwgc2V0U3BlY2lhbFBhcnR5UXVlcnldID0gdXNlU3RhdGUoJycpO1xyXG4gICAgICAgICAgICBjb25zdCBbc3BlY2lhbFN0YXR1c0lucHV0LCBzZXRTcGVjaWFsU3RhdHVzSW5wdXRdID0gdXNlU3RhdGUoJ+WkhOeQhuS4rScpO1xyXG4gICAgICAgICAgICBjb25zdCBbc3BlY2lhbFN0YXJ0RGF0ZUlucHV0LCBzZXRTcGVjaWFsU3RhcnREYXRlSW5wdXRdID0gdXNlU3RhdGUobmV3IERhdGUoKS50b0lTT1N0cmluZygpLnNwbGl0KCdUJylbMF0pO1xyXG4gICAgICAgICAgICBjb25zdCBbc3BlY2lhbEVuZERhdGVJbnB1dCwgc2V0U3BlY2lhbEVuZERhdGVJbnB1dF0gPSB1c2VTdGF0ZSgnJyk7XHJcbiAgICAgICAgICAgIGNvbnN0IFtzcGVjaWFsQXR0YWNobWVudHNJbnB1dCwgc2V0U3BlY2lhbEF0dGFjaG1lbnRzSW5wdXRdID0gdXNlU3RhdGUoW10pO1xyXG4gICAgICAgICAgICBjb25zdCBbc2VsZWN0ZWRTcGVjaWFsQWZmYWlySWRzLCBzZXRTZWxlY3RlZFNwZWNpYWxBZmZhaXJJZHNdID0gdXNlU3RhdGUoW10pO1xyXG4gICAgICAgICAgICBjb25zdCBbc2hvd1NwZWNpYWxQYXJ0eVN1Z2dlc3Rpb25zLCBzZXRTaG93U3BlY2lhbFBhcnR5U3VnZ2VzdGlvbnNdID0gdXNlU3RhdGUoZmFsc2UpO1xyXG5cclxuICAgICAgICAgICAgdXNlRWZmZWN0KCgpID0+IHtcclxuICAgICAgICAgICAgICAgIHNldFNlbGVjdGVkU3BlY2lhbEZpbHRlcihudWxsKTtcclxuICAgICAgICAgICAgICAgIHNldEFjdGl2ZVNwZWNpYWxQYWdlKG51bGwpO1xyXG4gICAgICAgICAgICAgICAgc2V0QWN0aXZlSXRlbVBhZ2UobnVsbCk7XHJcbiAgICAgICAgICAgIH0sIFtjdXJyZW50VGFiXSk7XHJcblxyXG4gICAgICAgICAgICB1c2VFZmZlY3QoKCkgPT4ge1xyXG4gICAgICAgICAgICAgICAgc2V0SXNTdGF0dXNEcm9wZG93bk9wZW4oZmFsc2UpO1xyXG4gICAgICAgICAgICB9LCBbYWN0aXZlSXRlbVBhZ2VdKTtcclxuXHJcbiAgICAgICAgICAgIGNvbnN0IERFTUFORF9DQVRFR09SSUVTID0gWyfkuJrliqHkuK3lj7AnLCAn5pm66amx5bmz5Y+wJywgJ+aKgOacr+S4reWPsCddO1xyXG4gICAgICAgICAgICBjb25zdCBpc0RlbWFuZENhdGVnb3J5ID0gKGNhdGVnb3J5KSA9PiBERU1BTkRfQ0FURUdPUklFUy5pbmNsdWRlcyhjYXRlZ29yeSk7XHJcbiAgICAgICAgICAgIGNvbnN0IGlzRGVtYW5kVGFiID0gWydidXNpbmVzcycsICdpbnRlbGxpZ2VudCcsICd0ZWNoJ10uaW5jbHVkZXMoY3VycmVudFRhYik7XHJcbiAgICAgICAgICAgIGNvbnN0IGdldEl0ZW1UeXBlTmFtZSA9IChjYXRlZ29yeU9yVGFncykgPT4gaXNEZW1hbmRDYXRlZ29yeShjYXRlZ29yeU9yVGFncykgPyAn6ZyA5rGCJyA6ICfkuovliqEnO1xyXG4gICAgICAgICAgICBjb25zdCBjdXJyZW50UGFnZUl0ZW1UeXBlTmFtZSA9IGlzRGVtYW5kVGFiID8gJ+mcgOaxgicgOiAn5LqL5YqhJztcclxuICAgICAgICAgICAgY29uc3QgaW5wdXRJdGVtVHlwZU5hbWUgPSBnZXRJdGVtVHlwZU5hbWUoc2VsZWN0ZWRJbnB1dENhdGVnb3J5KTtcclxuICAgICAgICAgICAgY29uc3QgZ2V0UmVjb3JkVHlwZUJ5SXRlbSA9IChpdGVtKSA9PiBnZXRJdGVtVHlwZU5hbWUoaXRlbT8udGFncyk7XHJcblxyXG5cclxuICAgICAgICAgICAgY29uc3QgbWF0Y2hlZEl0ZW1zID0gdXNlTWVtbygoKSA9PiB7XHJcbiAgICAgICAgICAgICAgICBjb25zdCBxdWVyeSA9IHNlYXJjaFF1ZXJ5LnRvTG93ZXJDYXNlKCkudHJpbSgpO1xyXG4gICAgICAgICAgICAgICAgaWYgKCFxdWVyeSkgcmV0dXJuIFtdOyBcclxuICAgICAgICAgICAgICAgIHJldHVybiBpdGVtcy5maWx0ZXIoaXRlbSA9PiBcclxuICAgICAgICAgICAgICAgICAgICBpdGVtLnRpdGxlLnRvTG93ZXJDYXNlKCkuaW5jbHVkZXMocXVlcnkpIHx8IFxyXG4gICAgICAgICAgICAgICAgICAgIGl0ZW0ucGlueWluLnRvTG93ZXJDYXNlKCkuaW5jbHVkZXMocXVlcnkpIHx8XHJcbiAgICAgICAgICAgICAgICAgICAgaXRlbS5jdXJyZW50X2xvZy50b0xvd2VyQ2FzZSgpLmluY2x1ZGVzKHF1ZXJ5KSB8fFxyXG4gICAgICAgICAgICAgICAgICAgIChpdGVtLmFzc29jaWF0ZWRfcGFydHkgJiYgaXRlbS5hc3NvY2lhdGVkX3BhcnR5LnRvTG93ZXJDYXNlKCkuaW5jbHVkZXMocXVlcnkpKSB8fFxyXG4gICAgICAgICAgICAgICAgICAgIChpdGVtLnNwZWNpYWwgJiYgaXRlbS5zcGVjaWFsLnRvTG93ZXJDYXNlKCkuaW5jbHVkZXMocXVlcnkpKVxyXG4gICAgICAgICAgICAgICAgKTtcclxuICAgICAgICAgICAgfSwgW2l0ZW1zLCBzZWFyY2hRdWVyeV0pO1xyXG5cclxuICAgICAgICAgICAgY29uc3Qgc3BlY2lhbFRpbWVsaW5lRXZlbnRzID0gdXNlTWVtbygoKSA9PiB7XHJcbiAgICAgICAgICAgICAgICBpZiAoIWFjdGl2ZVNwZWNpYWxQYWdlKSByZXR1cm4gW107XHJcbiAgICAgICAgICAgICAgICBjb25zdCBldmVudHMgPSBbXTtcclxuICAgICAgICAgICAgICAgIGl0ZW1zLmZvckVhY2goaXRlbSA9PiB7XHJcbiAgICAgICAgICAgICAgICAgICAgaWYgKCFpdGVtLnNwZWNpYWwpIHJldHVybjtcclxuICAgICAgICAgICAgICAgICAgICBjb25zdCBzcGVjaWFscyA9IGl0ZW0uc3BlY2lhbC5zcGxpdCgvWyxcXC9dLykubWFwKHMgPT4gcy50cmltKCkudG9Mb3dlckNhc2UoKSk7XHJcbiAgICAgICAgICAgICAgICAgICAgaWYgKHNwZWNpYWxzLmluY2x1ZGVzKGFjdGl2ZVNwZWNpYWxQYWdlLnRvTG93ZXJDYXNlKCkpKSB7XHJcbiAgICAgICAgICAgICAgICAgICAgICAgIGNvbnN0IGxvZ3MgPSBpdGVtLmxvZ3MgfHwgW3sgbG9nOiBpdGVtLmN1cnJlbnRfbG9nLCBkYXRlOiBpdGVtLnVwZGF0ZWRfYXQgfV07XHJcbiAgICAgICAgICAgICAgICAgICAgICAgIGxvZ3MuZm9yRWFjaChsb2cgPT4ge1xyXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgZXZlbnRzLnB1c2goe1xyXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIGRhdGU6IGxvZy5kYXRlIHx8IGl0ZW0udXBkYXRlZF9hdCxcclxuICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICBsb2c6IGxvZy5sb2csXHJcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgYXR0YWNobWVudHM6IGxvZy5hdHRhY2htZW50cyB8fCBbXSxcclxuICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICBpdGVtVGl0bGU6IGl0ZW0udGl0bGUsXHJcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgaXRlbUlkOiBpdGVtLmlkLFxyXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIGl0ZW1UYWdzOiBpdGVtLnRhZ3MsXHJcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgaXRlbVN0YXR1czogaXRlbS5zdGF0dXNcclxuICAgICAgICAgICAgICAgICAgICAgICAgICAgIH0pO1xyXG4gICAgICAgICAgICAgICAgICAgICAgICB9KTtcclxuICAgICAgICAgICAgICAgICAgICB9XHJcbiAgICAgICAgICAgICAgICB9KTtcclxuICAgICAgICAgICAgICAgIHJldHVybiBldmVudHMuc29ydCgoYSwgYikgPT4gYi5kYXRlLmxvY2FsZUNvbXBhcmUoYS5kYXRlKSk7XHJcbiAgICAgICAgICAgIH0sIFtpdGVtcywgYWN0aXZlU3BlY2lhbFBhZ2VdKTtcclxuXHJcbiAgICAgICAgICAgIGNvbnN0IHNwZWNpYWxJdGVtcyA9IHVzZU1lbW8oKCkgPT4ge1xyXG4gICAgICAgICAgICAgICAgaWYgKCFhY3RpdmVTcGVjaWFsUGFnZSkgcmV0dXJuIFtdO1xyXG4gICAgICAgICAgICAgICAgcmV0dXJuIGl0ZW1zLmZpbHRlcihpdGVtID0+IHtcclxuICAgICAgICAgICAgICAgICAgICBpZiAoIWl0ZW0uc3BlY2lhbCkgcmV0dXJuIGZhbHNlO1xyXG4gICAgICAgICAgICAgICAgICAgIGNvbnN0IHNwZWNpYWxzID0gaXRlbS5zcGVjaWFsLnNwbGl0KC9bLFxcL10vKS5tYXAocyA9PiBzLnRyaW0oKS50b0xvd2VyQ2FzZSgpKTtcclxuICAgICAgICAgICAgICAgICAgICByZXR1cm4gc3BlY2lhbHMuaW5jbHVkZXMoYWN0aXZlU3BlY2lhbFBhZ2UudG9Mb3dlckNhc2UoKSk7XHJcbiAgICAgICAgICAgICAgICB9KTtcclxuICAgICAgICAgICAgfSwgW2l0ZW1zLCBhY3RpdmVTcGVjaWFsUGFnZV0pO1xyXG5cclxuICAgICAgICAgICAgY29uc3QgaXNTcGVjaWFsRmluaXNoZWQgPSB1c2VNZW1vKCgpID0+IHtcclxuICAgICAgICAgICAgICAgIGlmIChzcGVjaWFsSXRlbXMubGVuZ3RoID09PSAwKSByZXR1cm4gZmFsc2U7XHJcbiAgICAgICAgICAgICAgICByZXR1cm4gc3BlY2lhbEl0ZW1zLmV2ZXJ5KGl0ZW0gPT4gWyflpITnkIblrozmr5UnLCAn5Y+W5raIJ10uaW5jbHVkZXMoaXRlbS5zdGF0dXMpKTtcclxuICAgICAgICAgICAgfSwgW3NwZWNpYWxJdGVtc10pO1xyXG5cclxuICAgICAgICAgICAgY29uc3QgZmlsdGVyZWRJdGVtcyA9IHVzZU1lbW8oKCkgPT4ge1xyXG4gICAgICAgICAgICAgICAgaWYgKGN1cnJlbnRUYWIgPT09ICdhcmNoaXZlJykgcmV0dXJuIGl0ZW1zO1xyXG4gICAgICAgICAgICAgICAgaWYgKGN1cnJlbnRUYWIgPT09ICdidXNpbmVzcycpIHtcclxuICAgICAgICAgICAgICAgICAgICByZXR1cm4gaXRlbXMuZmlsdGVyKGl0ZW0gPT4gaXRlbS50YWdzLmluY2x1ZGVzKCfkuJrliqEnKSk7XHJcbiAgICAgICAgICAgICAgICB9XHJcbiAgICAgICAgICAgICAgICBpZiAoY3VycmVudFRhYiA9PT0gJ2ludGVsbGlnZW50Jykge1xyXG4gICAgICAgICAgICAgICAgICAgIHJldHVybiBpdGVtcy5maWx0ZXIoaXRlbSA9PiBpdGVtLnRhZ3MuaW5jbHVkZXMoJ+aZuumpsScpIHx8IGl0ZW0udGFncy5pbmNsdWRlcygn5pm66IO9JykpO1xyXG4gICAgICAgICAgICAgICAgfVxyXG4gICAgICAgICAgICAgICAgaWYgKGN1cnJlbnRUYWIgPT09ICd0ZWNoJykge1xyXG4gICAgICAgICAgICAgICAgICAgIHJldHVybiBpdGVtcy5maWx0ZXIoaXRlbSA9PiBpdGVtLnRhZ3MuaW5jbHVkZXMoJ+aKgOacrycpIHx8IGl0ZW0udGFncy5pbmNsdWRlcygn5p625p6EJykpO1xyXG4gICAgICAgICAgICAgICAgfVxyXG4gICAgICAgICAgICAgICAgaWYgKGN1cnJlbnRUYWIgPT09ICdhZG1pbicpIHtcclxuICAgICAgICAgICAgICAgICAgICByZXR1cm4gaXRlbXMuZmlsdGVyKGl0ZW0gPT4gaXRlbS50YWdzLmluY2x1ZGVzKCfooYzmlL8nKSB8fCBpdGVtLnRhZ3MuaW5jbHVkZXMoJ+azleWKoScpIHx8IGl0ZW0udGFncy5pbmNsdWRlcygn6LSi5YqhJykpO1xyXG4gICAgICAgICAgICAgICAgfVxyXG4gICAgICAgICAgICAgICAgcmV0dXJuIGl0ZW1zO1xyXG4gICAgICAgICAgICB9LCBbaXRlbXMsIGN1cnJlbnRUYWJdKTtcclxuXHJcbiAgICAgICAgICAgIGNvbnN0IHRhYlNwZWNpYWxzID0gdXNlTWVtbygoKSA9PiB7XHJcbiAgICAgICAgICAgICAgICBpZiAoIVsnYnVzaW5lc3MnLCAnaW50ZWxsaWdlbnQnLCAndGVjaCcsICdhZG1pbiddLmluY2x1ZGVzKGN1cnJlbnRUYWIpKSByZXR1cm4gW107XHJcbiAgICAgICAgICAgICAgICBjb25zdCBzcGVjaWFsc01hcCA9IHt9O1xyXG4gICAgICAgICAgICAgICAgZmlsdGVyZWRJdGVtcy5mb3JFYWNoKGl0ZW0gPT4ge1xyXG4gICAgICAgICAgICAgICAgICAgIGlmIChpdGVtLnNwZWNpYWwpIHtcclxuICAgICAgICAgICAgICAgICAgICAgICAgY29uc3Qgc05hbWUgPSBpdGVtLnNwZWNpYWwudHJpbSgpO1xyXG4gICAgICAgICAgICAgICAgICAgICAgICBpZiAoc05hbWUpIHtcclxuICAgICAgICAgICAgICAgICAgICAgICAgICAgIGNvbnN0IHNwZWNpYWxJdGVtcyA9IGZpbHRlcmVkSXRlbXMuZmlsdGVyKHggPT4geC5zcGVjaWFsICYmIHguc3BlY2lhbC50cmltKCkgPT09IHNOYW1lKTtcclxuICAgICAgICAgICAgICAgICAgICAgICAgICAgIGNvbnN0IGlzVW5maW5pc2hlZCA9IHNwZWNpYWxJdGVtcy5zb21lKHggPT4geC5zdGF0dXMgIT09ICflpITnkIblrozmr5UnICYmIHguc3RhdHVzICE9PSAn5bey5a6M57uTJyAmJiB4LnN0YXR1cyAhPT0gJ+WPlua2iCcpO1xyXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgaWYgKGlzVW5maW5pc2hlZCkge1xyXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIGlmICghc3BlY2lhbHNNYXBbc05hbWVdIHx8IG5ldyBEYXRlKGl0ZW0udXBkYXRlZF9hdCkgPiBuZXcgRGF0ZShzcGVjaWFsc01hcFtzTmFtZV0udXBkYXRlZF9hdCkpIHtcclxuICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgc3BlY2lhbHNNYXBbc05hbWVdID0ge1xyXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgbmFtZTogc05hbWUsXHJcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICB1cGRhdGVkX2F0OiBpdGVtLnVwZGF0ZWRfYXQsXHJcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICBzdGF0dXM6ICfov5vooYzkuK0nXHJcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIH07XHJcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgfVxyXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgfVxyXG4gICAgICAgICAgICAgICAgICAgICAgICB9XHJcbiAgICAgICAgICAgICAgICAgICAgfVxyXG4gICAgICAgICAgICAgICAgfSk7XHJcbiAgICAgICAgICAgICAgICByZXR1cm4gT2JqZWN0LnZhbHVlcyhzcGVjaWFsc01hcCkuc29ydCgoYSwgYikgPT4gbmV3IERhdGUoYi51cGRhdGVkX2F0KSAtIG5ldyBEYXRlKGEudXBkYXRlZF9hdCkpO1xyXG4gICAgICAgICAgICB9LCBbZmlsdGVyZWRJdGVtcywgY3VycmVudFRhYl0pO1xyXG5cclxuICAgICAgICAgICAgY29uc3QgZGlzcGxheWVkSXRlbXMgPSB1c2VNZW1vKCgpID0+IHtcclxuICAgICAgICAgICAgICAgIGlmICghc2VsZWN0ZWRTcGVjaWFsRmlsdGVyKSByZXR1cm4gZmlsdGVyZWRJdGVtcztcclxuICAgICAgICAgICAgICAgIHJldHVybiBmaWx0ZXJlZEl0ZW1zLmZpbHRlcihpdGVtID0+IGl0ZW0uc3BlY2lhbCA9PT0gc2VsZWN0ZWRTcGVjaWFsRmlsdGVyKTtcclxuICAgICAgICAgICAgfSwgW2ZpbHRlcmVkSXRlbXMsIHNlbGVjdGVkU3BlY2lhbEZpbHRlcl0pO1xyXG5cclxuICAgICAgICAgICAgY29uc3QgdGl0bGVTdWdnZXN0aW9ucyA9IHVzZU1lbW8oKCkgPT4ge1xyXG4gICAgICAgICAgICAgICAgY29uc3QgcXVlcnkgPSBpbnB1dFRpdGxlLnRvTG93ZXJDYXNlKCkudHJpbSgpO1xyXG4gICAgICAgICAgICAgICAgaWYgKCFxdWVyeSkgcmV0dXJuIFtdO1xyXG4gICAgICAgICAgICAgICAgcmV0dXJuIGl0ZW1zLmZpbHRlcihpdGVtID0+IHtcclxuICAgICAgICAgICAgICAgICAgICBpZiAoaXRlbS50YWdzICE9PSBzZWxlY3RlZElucHV0Q2F0ZWdvcnkpIHJldHVybiBmYWxzZTtcclxuICAgICAgICAgICAgICAgICAgICBjb25zdCBpdGVtUGlueWluID0gaXRlbS5waW55aW4gfHwgY2hhclRvUGlueWluSW5pdGlhbHMoaXRlbS50aXRsZSk7XHJcbiAgICAgICAgICAgICAgICAgICAgcmV0dXJuIGl0ZW0udGl0bGUudG9Mb3dlckNhc2UoKS5pbmNsdWRlcyhxdWVyeSkgfHwgXHJcbiAgICAgICAgICAgICAgICAgICAgICAgICAgIGl0ZW1QaW55aW4udG9Mb3dlckNhc2UoKS5pbmNsdWRlcyhxdWVyeSk7XHJcbiAgICAgICAgICAgICAgICB9KTtcclxuICAgICAgICAgICAgfSwgW2l0ZW1zLCBpbnB1dFRpdGxlLCBzZWxlY3RlZElucHV0Q2F0ZWdvcnldKTtcclxuXHJcbiAgICAgICAgICAgIGNvbnN0IGFsbFBhcnRpZXMgPSB1c2VNZW1vKCgpID0+IHtcclxuICAgICAgICAgICAgICAgIGNvbnN0IGxpc3QgPSBbXTtcclxuICAgICAgICAgICAgICAgIGl0ZW1zLmZvckVhY2goaXRlbSA9PiB7XHJcbiAgICAgICAgICAgICAgICAgICAgaWYgKGl0ZW0uYXNzb2NpYXRlZF9wYXJ0eSkge1xyXG4gICAgICAgICAgICAgICAgICAgICAgICBjb25zdCBwYXJ0cyA9IGl0ZW0uYXNzb2NpYXRlZF9wYXJ0eS5zcGxpdCgvWyxcXC9dLyk7XHJcbiAgICAgICAgICAgICAgICAgICAgICAgIHBhcnRzLmZvckVhY2gocCA9PiB7XHJcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICBjb25zdCB0cmltbWVkID0gcC50cmltKCk7XHJcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICBpZiAodHJpbW1lZCAmJiAhbGlzdC5pbmNsdWRlcyh0cmltbWVkKSkge1xyXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIGxpc3QucHVzaCh0cmltbWVkKTtcclxuICAgICAgICAgICAgICAgICAgICAgICAgICAgIH1cclxuICAgICAgICAgICAgICAgICAgICAgICAgfSk7XHJcbiAgICAgICAgICAgICAgICAgICAgfVxyXG4gICAgICAgICAgICAgICAgfSk7XHJcbiAgICAgICAgICAgICAgICByZXR1cm4gbGlzdDtcclxuICAgICAgICAgICAgfSwgW2l0ZW1zXSk7XHJcblxyXG4gICAgICAgICAgICBjb25zdCBwYXJ0eVN1Z2dlc3Rpb25zID0gdXNlTWVtbygoKSA9PiB7XHJcbiAgICAgICAgICAgICAgICBjb25zdCBxdWVyeSA9IGlucHV0UGFydHlRdWVyeS50b0xvd2VyQ2FzZSgpLnRyaW0oKTtcclxuICAgICAgICAgICAgICAgIGlmICghcXVlcnkpIHJldHVybiBbXTtcclxuICAgICAgICAgICAgICAgIHJldHVybiBhbGxQYXJ0aWVzLmZpbHRlcihwYXJ0eSA9PiBcclxuICAgICAgICAgICAgICAgICAgICBwYXJ0eS50b0xvd2VyQ2FzZSgpLmluY2x1ZGVzKHF1ZXJ5KSB8fCBcclxuICAgICAgICAgICAgICAgICAgICBjaGFyVG9QaW55aW5Jbml0aWFscyhwYXJ0eSkudG9Mb3dlckNhc2UoKS5pbmNsdWRlcyhxdWVyeSlcclxuICAgICAgICAgICAgICAgICk7XHJcbiAgICAgICAgICAgIH0sIFthbGxQYXJ0aWVzLCBpbnB1dFBhcnR5UXVlcnldKTtcclxuXHJcbiAgICAgICAgICAgIGNvbnN0IGFsbFNwZWNpYWxzID0gdXNlTWVtbygoKSA9PiB7XHJcbiAgICAgICAgICAgICAgICBjb25zdCBsaXN0ID0gW107XHJcbiAgICAgICAgICAgICAgICBpdGVtcy5mb3JFYWNoKGl0ZW0gPT4ge1xyXG4gICAgICAgICAgICAgICAgICAgIGlmIChpdGVtLnNwZWNpYWwpIHtcclxuICAgICAgICAgICAgICAgICAgICAgICAgY29uc3QgcGFydHMgPSBpdGVtLnNwZWNpYWwuc3BsaXQoL1ssXFwvXS8pO1xyXG4gICAgICAgICAgICAgICAgICAgICAgICBwYXJ0cy5mb3JFYWNoKHAgPT4ge1xyXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgY29uc3QgdHJpbW1lZCA9IHAudHJpbSgpO1xyXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgaWYgKHRyaW1tZWQgJiYgIWxpc3QuaW5jbHVkZXModHJpbW1lZCkpIHtcclxuICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICBsaXN0LnB1c2godHJpbW1lZCk7XHJcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICB9XHJcbiAgICAgICAgICAgICAgICAgICAgICAgIH0pO1xyXG4gICAgICAgICAgICAgICAgICAgIH1cclxuICAgICAgICAgICAgICAgIH0pO1xyXG4gICAgICAgICAgICAgICAgcmV0dXJuIGxpc3Q7XHJcbiAgICAgICAgICAgIH0sIFtpdGVtc10pO1xyXG5cclxuICAgICAgICAgICAgY29uc3Qgc3BlY2lhbFN1Z2dlc3Rpb25zID0gdXNlTWVtbygoKSA9PiB7XHJcbiAgICAgICAgICAgICAgICBjb25zdCBxdWVyeSA9IGlucHV0U3BlY2lhbFF1ZXJ5LnRvTG93ZXJDYXNlKCkudHJpbSgpO1xyXG4gICAgICAgICAgICAgICAgaWYgKCFxdWVyeSkgcmV0dXJuIFtdO1xyXG4gICAgICAgICAgICAgICAgcmV0dXJuIGFsbFNwZWNpYWxzLmZpbHRlcihzcCA9PiBcclxuICAgICAgICAgICAgICAgICAgICBzcC50b0xvd2VyQ2FzZSgpLmluY2x1ZGVzKHF1ZXJ5KSB8fCBcclxuICAgICAgICAgICAgICAgICAgICBjaGFyVG9QaW55aW5Jbml0aWFscyhzcCkudG9Mb3dlckNhc2UoKS5pbmNsdWRlcyhxdWVyeSlcclxuICAgICAgICAgICAgICAgICk7XHJcbiAgICAgICAgICAgIH0sIFthbGxTcGVjaWFscywgaW5wdXRTcGVjaWFsUXVlcnldKTtcclxuXHJcbiAgICAgICAgICAgIGNvbnN0IGhhbmRsZVVwZGF0ZUl0ZW1TdGF0dXMgPSAoaXRlbUlkLCBuZXdTdGF0dXMpID0+IHtcclxuICAgICAgICAgICAgICAgIHNldEl0ZW1zKHByZXZJdGVtcyA9PiBwcmV2SXRlbXMubWFwKGl0ZW0gPT4gXHJcbiAgICAgICAgICAgICAgICAgICAgaXRlbS5pZCA9PT0gaXRlbUlkID8geyBcclxuICAgICAgICAgICAgICAgICAgICAgICAgLi4uaXRlbSwgXHJcbiAgICAgICAgICAgICAgICAgICAgICAgIHN0YXR1czogbmV3U3RhdHVzLFxyXG4gICAgICAgICAgICAgICAgICAgICAgICB1cGRhdGVkX2F0OiBuZXcgRGF0ZSgpLnRvSVNPU3RyaW5nKCkuc3BsaXQoJ1QnKVswXVxyXG4gICAgICAgICAgICAgICAgICAgIH0gOiBpdGVtXHJcbiAgICAgICAgICAgICAgICApKTtcclxuICAgICAgICAgICAgICAgIHNldEFjdGl2ZUl0ZW1QYWdlKHByZXYgPT4ge1xyXG4gICAgICAgICAgICAgICAgICAgIGlmIChwcmV2ICYmIHByZXYuaWQgPT09IGl0ZW1JZCkge1xyXG4gICAgICAgICAgICAgICAgICAgICAgICByZXR1cm4geyBcclxuICAgICAgICAgICAgICAgICAgICAgICAgICAgIC4uLnByZXYsIFxyXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgc3RhdHVzOiBuZXdTdGF0dXMsXHJcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICB1cGRhdGVkX2F0OiBuZXcgRGF0ZSgpLnRvSVNPU3RyaW5nKCkuc3BsaXQoJ1QnKVswXVxyXG4gICAgICAgICAgICAgICAgICAgICAgICB9O1xyXG4gICAgICAgICAgICAgICAgICAgIH1cclxuICAgICAgICAgICAgICAgICAgICByZXR1cm4gcHJldjtcclxuICAgICAgICAgICAgICAgIH0pO1xyXG4gICAgICAgICAgICB9O1xyXG5cclxuICAgICAgICAgICAgY29uc3QgaGFuZGxlRWRpdEN1cnJlbnRJdGVtID0gKGl0ZW0pID0+IHtcclxuICAgICAgICAgICAgICAgIHNldEFkbWluQ3JlYXRlTW9kZSgnYWZmYWlyJyk7XHJcbiAgICAgICAgICAgICAgICBzZXRNYXRjaGVkSXRlbUlkKGl0ZW0uaWQpO1xyXG4gICAgICAgICAgICAgICAgc2V0SW5wdXRUaXRsZShpdGVtLnRpdGxlKTtcclxuICAgICAgICAgICAgICAgIHNldElucHV0TG9nKCcnKTtcclxuICAgICAgICAgICAgICAgIFxyXG4gICAgICAgICAgICAgICAgY29uc3QgcHJlZmlsbGVkUGFydHkgPSBpdGVtLmFzc29jaWF0ZWRfcGFydHkgPyBpdGVtLmFzc29jaWF0ZWRfcGFydHkuc3BsaXQoL1ssXFwvXS8pLm1hcChwID0+IHAudHJpbSgpKS5maWx0ZXIoQm9vbGVhbikgOiBbXTtcclxuICAgICAgICAgICAgICAgIHNldElucHV0UGFydHkocHJlZmlsbGVkUGFydHkpO1xyXG4gICAgICAgICAgICAgICAgc2V0SW5wdXRQYXJ0eVF1ZXJ5KCcnKTtcclxuICAgICAgICAgICAgICAgIFxyXG4gICAgICAgICAgICAgICAgY29uc3QgcHJlZmlsbGVkU3BlY2lhbCA9IGl0ZW0uc3BlY2lhbCA/IGl0ZW0uc3BlY2lhbC5zcGxpdCgvWyxcXC9dLykubWFwKHAgPT4gcC50cmltKCkpLmZpbHRlcihCb29sZWFuKSA6IFtdO1xyXG4gICAgICAgICAgICAgICAgc2V0SW5wdXRTcGVjaWFsKHByZWZpbGxlZFNwZWNpYWwpO1xyXG4gICAgICAgICAgICAgICAgc2V0SW5wdXRTcGVjaWFsUXVlcnkoJycpO1xyXG4gICAgICAgICAgICAgICAgXHJcbiAgICAgICAgICAgICAgICBzZXRJbnB1dERhdGUoaXRlbS51cGRhdGVkX2F0IHx8IG5ldyBEYXRlKCkudG9JU09TdHJpbmcoKS5zcGxpdCgnVCcpWzBdKTtcclxuICAgICAgICAgICAgICAgIHNldElucHV0QXR0YWNobWVudHMoW10pO1xyXG4gICAgICAgICAgICAgICAgc2V0U2VsZWN0ZWRJbnB1dENhdGVnb3J5KGl0ZW0udGFncyk7XHJcbiAgICAgICAgICAgICAgICBcclxuICAgICAgICAgICAgICAgIHNldEFjdGl2ZUl0ZW1QYWdlKG51bGwpO1xyXG4gICAgICAgICAgICAgICAgc2V0Q3VycmVudFRhYignaW5wdXQnKTtcclxuICAgICAgICAgICAgfTtcclxuXHJcbiAgICAgICAgICAgIGNvbnN0IGhhbmRsZVNlbGVjdENhdGVnb3J5ID0gKGNhdGVnb3J5KSA9PiB7XHJcbiAgICAgICAgICAgICAgICBzZXRTZWxlY3RlZElucHV0Q2F0ZWdvcnkoY2F0ZWdvcnkpO1xyXG4gICAgICAgICAgICAgICAgc2V0QWRtaW5DcmVhdGVNb2RlKG51bGwpO1xyXG4gICAgICAgICAgICAgICAgc2V0RXhwYW5kZWRBZG1pbkNyZWF0ZUxpc3RzKHsgc3BlY2lhbDogZmFsc2UsIGFmZmFpcjogZmFsc2UgfSk7XHJcbiAgICAgICAgICAgICAgICBzZXRJbnB1dFRpdGxlKCcnKTtcclxuICAgICAgICAgICAgICAgIHNldE1hdGNoZWRJdGVtSWQobnVsbCk7XHJcbiAgICAgICAgICAgICAgICBzZXRJbnB1dExvZygnJyk7XHJcbiAgICAgICAgICAgICAgICBzZXRJbnB1dFBhcnR5KFtdKTtcclxuICAgICAgICAgICAgICAgIHNldElucHV0UGFydHlRdWVyeSgnJyk7XHJcbiAgICAgICAgICAgICAgICBzZXRJbnB1dFNwZWNpYWwoW10pO1xyXG4gICAgICAgICAgICAgICAgc2V0SW5wdXRTcGVjaWFsUXVlcnkoJycpO1xyXG4gICAgICAgICAgICAgICAgc2V0SW5wdXREYXRlKG5ldyBEYXRlKCkudG9JU09TdHJpbmcoKS5zcGxpdCgnVCcpWzBdKTtcclxuICAgICAgICAgICAgICAgIHNldElucHV0QXR0YWNobWVudHMoW10pO1xyXG4gICAgICAgICAgICAgICAgc2V0U2hvd1RpdGxlU3VnZ2VzdGlvbnMoZmFsc2UpO1xyXG4gICAgICAgICAgICAgICAgc2V0U2hvd1BhcnR5U3VnZ2VzdGlvbnMoZmFsc2UpO1xyXG4gICAgICAgICAgICAgICAgc2V0U2hvd1NwZWNpYWxTdWdnZXN0aW9ucyhmYWxzZSk7XHJcbiAgICAgICAgICAgIH07XHJcblxyXG4gICAgICAgICAgICBjb25zdCBoYW5kbGVUaXRsZUNoYW5nZSA9ICh2YWwpID0+IHtcclxuICAgICAgICAgICAgICAgIHNldElucHV0VGl0bGUodmFsKTtcclxuICAgICAgICAgICAgICAgIGlmIChtYXRjaGVkSXRlbUlkKSB7XHJcbiAgICAgICAgICAgICAgICAgICAgY29uc3Qgb3JpZ2luYWxJdGVtID0gaXRlbXMuZmluZChpdGVtID0+IGl0ZW0uaWQgPT09IG1hdGNoZWRJdGVtSWQpO1xyXG4gICAgICAgICAgICAgICAgICAgIGlmIChvcmlnaW5hbEl0ZW0gJiYgb3JpZ2luYWxJdGVtLnRpdGxlICE9PSB2YWwpIHtcclxuICAgICAgICAgICAgICAgICAgICAgICAgc2V0TWF0Y2hlZEl0ZW1JZChudWxsKTtcclxuICAgICAgICAgICAgICAgICAgICB9XHJcbiAgICAgICAgICAgICAgICB9XHJcbiAgICAgICAgICAgICAgICBzZXRTaG93VGl0bGVTdWdnZXN0aW9ucyh0cnVlKTtcclxuICAgICAgICAgICAgfTtcclxuXHJcbiAgICAgICAgICAgIGNvbnN0IGhhbmRsZUluc2VydFN1Ym1pdCA9IChlKSA9PiB7XHJcbiAgICAgICAgICAgICAgICBlLnByZXZlbnREZWZhdWx0KCk7XHJcbiAgICAgICAgICAgICAgICBpZiAoIWlucHV0VGl0bGUudHJpbSgpKSByZXR1cm47XHJcbiAgICAgICAgICAgICAgICBcclxuICAgICAgICAgICAgICAgIGNvbnN0IHBhcnR5U3RyID0gaW5wdXRQYXJ0eS5qb2luKCcvJyk7XHJcbiAgICAgICAgICAgICAgICBjb25zdCBzcGVjaWFsU3RyID0gaW5wdXRTcGVjaWFsLmpvaW4oJy8nKTtcclxuICAgICAgICAgICAgICAgIFxyXG4gICAgICAgICAgICAgICAgaWYgKG1hdGNoZWRJdGVtSWQpIHtcclxuICAgICAgICAgICAgICAgICAgICAvLyBVcGRhdGUgZXhpc3RpbmcgaXRlbVxyXG4gICAgICAgICAgICAgICAgICAgIGNvbnN0IHVwZGF0ZWRJdGVtcyA9IGl0ZW1zLm1hcChpdGVtID0+IHtcclxuICAgICAgICAgICAgICAgICAgICAgICAgaWYgKGl0ZW0uaWQgPT09IG1hdGNoZWRJdGVtSWQpIHtcclxuICAgICAgICAgICAgICAgICAgICAgICAgICAgIGNvbnN0IG5ld0xvZ1RleHQgPSBpbnB1dExvZy50cmltKCk7XHJcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICBjb25zdCBleGlzdGluZ0xvZ3MgPSBpdGVtLmxvZ3MgfHwgW3sgbG9nOiBpdGVtLmN1cnJlbnRfbG9nLCBkYXRlOiBpdGVtLnVwZGF0ZWRfYXQgfV07XHJcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICBjb25zdCBpc05ld0xvZyA9IG5ld0xvZ1RleHQgJiYgbmV3TG9nVGV4dCAhPT0gaXRlbS5jdXJyZW50X2xvZztcclxuICAgICAgICAgICAgICAgICAgICAgICAgICAgIFxyXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgbGV0IHVwZGF0ZWRMb2dzID0gWy4uLmV4aXN0aW5nTG9nc107XHJcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICBpZiAoaXNOZXdMb2cpIHtcclxuICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICB1cGRhdGVkTG9ncyA9IFt7IGxvZzogbmV3TG9nVGV4dCwgZGF0ZTogaW5wdXREYXRlLCBhdHRhY2htZW50czogaW5wdXRBdHRhY2htZW50cyB9LCAuLi5leGlzdGluZ0xvZ3NdO1xyXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgfSBlbHNlIGlmIChpbnB1dEF0dGFjaG1lbnRzLmxlbmd0aCA+IDApIHtcclxuICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICB1cGRhdGVkTG9nc1swXSA9IHtcclxuICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgLi4udXBkYXRlZExvZ3NbMF0sXHJcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIGF0dGFjaG1lbnRzOiBbLi4uKHVwZGF0ZWRMb2dzWzBdLmF0dGFjaG1lbnRzIHx8IFtdKSwgLi4uaW5wdXRBdHRhY2htZW50c11cclxuICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICB9O1xyXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgfVxyXG5cclxuICAgICAgICAgICAgICAgICAgICAgICAgICAgIGNvbnN0IHVwZGF0ZWRBdHRhY2htZW50cyA9IGlucHV0QXR0YWNobWVudHMubGVuZ3RoID4gMFxyXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgID8gWy4uLihpdGVtLmF0dGFjaG1lbnRzIHx8IFtdKSwgLi4uaW5wdXRBdHRhY2htZW50c11cclxuICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICA6IChpdGVtLmF0dGFjaG1lbnRzIHx8IFtdKTtcclxuXHJcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICByZXR1cm4ge1xyXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIC4uLml0ZW0sXHJcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgdGl0bGU6IGlucHV0VGl0bGUsXHJcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgY3VycmVudF9sb2c6IG5ld0xvZ1RleHQgfHwgaXRlbS5jdXJyZW50X2xvZyxcclxuICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICBsb2dzOiB1cGRhdGVkTG9ncyxcclxuICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICBhc3NvY2lhdGVkX3BhcnR5OiBwYXJ0eVN0cixcclxuICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICBzcGVjaWFsOiBzcGVjaWFsU3RyLFxyXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIHVwZGF0ZWRfYXQ6IGlzTmV3TG9nID8gaW5wdXREYXRlIDogaXRlbS51cGRhdGVkX2F0LFxyXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIGF0dGFjaG1lbnRzOiB1cGRhdGVkQXR0YWNobWVudHNcclxuICAgICAgICAgICAgICAgICAgICAgICAgICAgIH07XHJcbiAgICAgICAgICAgICAgICAgICAgICAgIH1cclxuICAgICAgICAgICAgICAgICAgICAgICAgcmV0dXJuIGl0ZW07XHJcbiAgICAgICAgICAgICAgICAgICAgfSk7XHJcbiAgICAgICAgICAgICAgICAgICAgXHJcbiAgICAgICAgICAgICAgICAgICAgY29uc3QgbWF0Y2hlZEl0ZW0gPSB1cGRhdGVkSXRlbXMuZmluZChpdGVtID0+IGl0ZW0uaWQgPT09IG1hdGNoZWRJdGVtSWQpO1xyXG4gICAgICAgICAgICAgICAgICAgIGNvbnN0IHJlbWFpbmluZ0l0ZW1zID0gdXBkYXRlZEl0ZW1zLmZpbHRlcihpdGVtID0+IGl0ZW0uaWQgIT09IG1hdGNoZWRJdGVtSWQpO1xyXG4gICAgICAgICAgICAgICAgICAgIHNldEl0ZW1zKFttYXRjaGVkSXRlbSwgLi4ucmVtYWluaW5nSXRlbXNdKTtcclxuICAgICAgICAgICAgICAgIH0gZWxzZSB7XHJcbiAgICAgICAgICAgICAgICAgICAgLy8gQWRkIG5ldyBpdGVtXHJcbiAgICAgICAgICAgICAgICAgICAgY29uc3QgbG9nQ29udGVudCA9IGlucHV0TG9nLnRyaW0oKSB8fCAn5pqC5peg6L+b5bGV6K6w5b2VJztcclxuICAgICAgICAgICAgICAgICAgICBjb25zdCBuZXdJdGVtID0ge1xyXG4gICAgICAgICAgICAgICAgICAgICAgICBpZDogRGF0ZS5ub3coKS50b1N0cmluZygpLFxyXG4gICAgICAgICAgICAgICAgICAgICAgICB0aXRsZTogaW5wdXRUaXRsZSxcclxuICAgICAgICAgICAgICAgICAgICAgICAgcGlueWluOiBjaGFyVG9QaW55aW5Jbml0aWFscyhpbnB1dFRpdGxlKSxcclxuICAgICAgICAgICAgICAgICAgICAgICAgY3VycmVudF9sb2c6IGxvZ0NvbnRlbnQsXHJcbiAgICAgICAgICAgICAgICAgICAgICAgIGxvZ3M6IFt7IGxvZzogbG9nQ29udGVudCwgZGF0ZTogaW5wdXREYXRlLCBhdHRhY2htZW50czogaW5wdXRBdHRhY2htZW50cyB9XSxcclxuICAgICAgICAgICAgICAgICAgICAgICAgYXNzb2NpYXRlZF9wYXJ0eTogcGFydHlTdHIsXHJcbiAgICAgICAgICAgICAgICAgICAgICAgIHNwZWNpYWw6IHNwZWNpYWxTdHIsXHJcbiAgICAgICAgICAgICAgICAgICAgICAgIHRhZ3M6IHNlbGVjdGVkSW5wdXRDYXRlZ29yeSB8fCAn5Lia5Yqh5Lit5Y+wJyxcclxuICAgICAgICAgICAgICAgICAgICAgICAgdXBkYXRlZF9hdDogaW5wdXREYXRlLFxyXG4gICAgICAgICAgICAgICAgICAgICAgICBhdHRhY2htZW50czogaW5wdXRBdHRhY2htZW50cyxcclxuICAgICAgICAgICAgICAgICAgICAgICAgc3RhdHVzOiAn5aSE55CG5LitJ1xyXG4gICAgICAgICAgICAgICAgICAgIH07XHJcbiAgICAgICAgICAgICAgICAgICAgc2V0SXRlbXMoW25ld0l0ZW0sIC4uLml0ZW1zXSk7XHJcbiAgICAgICAgICAgICAgICB9XHJcbiAgICAgICAgICAgICAgICBcclxuICAgICAgICAgICAgICAgIHNldElucHV0VGl0bGUoJycpO1xyXG4gICAgICAgICAgICAgICAgc2V0TWF0Y2hlZEl0ZW1JZChudWxsKTtcclxuICAgICAgICAgICAgICAgIHNldElucHV0TG9nKCcnKTtcclxuICAgICAgICAgICAgICAgIHNldElucHV0UGFydHkoW10pO1xyXG4gICAgICAgICAgICAgICAgc2V0SW5wdXRQYXJ0eVF1ZXJ5KCcnKTtcclxuICAgICAgICAgICAgICAgIHNldElucHV0U3BlY2lhbChbXSk7XHJcbiAgICAgICAgICAgICAgICBzZXRJbnB1dFNwZWNpYWxRdWVyeSgnJyk7XHJcbiAgICAgICAgICAgICAgICBzZXRJbnB1dERhdGUobmV3IERhdGUoKS50b0lTT1N0cmluZygpLnNwbGl0KCdUJylbMF0pO1xyXG4gICAgICAgICAgICAgICAgc2V0SW5wdXRBdHRhY2htZW50cyhbXSk7XHJcbiAgICAgICAgICAgICAgICBzZXRDdXJyZW50VGFiKCdhcmNoaXZlJyk7IFxyXG4gICAgICAgICAgICAgICAgc2V0U2VsZWN0ZWRJbnB1dENhdGVnb3J5KG51bGwpO1xyXG4gICAgICAgICAgICAgICAgc2V0QWRtaW5DcmVhdGVNb2RlKG51bGwpO1xyXG4gICAgICAgICAgICAgICAgc2V0U2VhcmNoUXVlcnkoJycpOyBcclxuICAgICAgICAgICAgfTtcclxuXHJcbiAgICAgICAgICAgIGNvbnN0IHJlc2V0U3BlY2lhbENyZWF0ZUZvcm0gPSAoKSA9PiB7XHJcbiAgICAgICAgICAgICAgICBzZXRTcGVjaWFsTmFtZUlucHV0KCcnKTtcclxuICAgICAgICAgICAgICAgIHNldFNwZWNpYWxEZXNjSW5wdXQoJycpO1xyXG4gICAgICAgICAgICAgICAgc2V0U3BlY2lhbFBhcnR5SW5wdXQoW10pO1xyXG4gICAgICAgICAgICAgICAgc2V0U3BlY2lhbFBhcnR5UXVlcnkoJycpO1xyXG4gICAgICAgICAgICAgICAgc2V0U3BlY2lhbFN0YXR1c0lucHV0KCflpITnkIbkuK0nKTtcclxuICAgICAgICAgICAgICAgIHNldFNwZWNpYWxTdGFydERhdGVJbnB1dChuZXcgRGF0ZSgpLnRvSVNPU3RyaW5nKCkuc3BsaXQoJ1QnKVswXSk7XHJcbiAgICAgICAgICAgICAgICBzZXRTcGVjaWFsRW5kRGF0ZUlucHV0KCcnKTtcclxuICAgICAgICAgICAgICAgIHNldFNwZWNpYWxBdHRhY2htZW50c0lucHV0KFtdKTtcclxuICAgICAgICAgICAgICAgIHNldFNlbGVjdGVkU3BlY2lhbEFmZmFpcklkcyhbXSk7XHJcbiAgICAgICAgICAgICAgICBzZXRTaG93U3BlY2lhbFBhcnR5U3VnZ2VzdGlvbnMoZmFsc2UpO1xyXG4gICAgICAgICAgICB9O1xyXG5cclxuICAgICAgICAgICAgY29uc3QgaGFuZGxlQ3JlYXRlQWRtaW5TcGVjaWFsID0gKGUpID0+IHtcclxuICAgICAgICAgICAgICAgIGUucHJldmVudERlZmF1bHQoKTtcclxuICAgICAgICAgICAgICAgIGNvbnN0IG5hbWUgPSBzcGVjaWFsTmFtZUlucHV0LnRyaW0oKTtcclxuICAgICAgICAgICAgICAgIGlmICghbmFtZSkgcmV0dXJuO1xyXG4gICAgICAgICAgICAgICAgY29uc3QgdG9kYXkgPSBuZXcgRGF0ZSgpLnRvSVNPU3RyaW5nKCkuc3BsaXQoJ1QnKVswXTtcclxuICAgICAgICAgICAgICAgIGNvbnN0IHBhcnR5U3RyID0gc3BlY2lhbFBhcnR5SW5wdXQuam9pbignLycpO1xyXG4gICAgICAgICAgICAgICAgY29uc3QgbmV3U3BlY2lhbCA9IHtcclxuICAgICAgICAgICAgICAgICAgICBuYW1lLFxyXG4gICAgICAgICAgICAgICAgICAgIGRlc2NyaXB0aW9uOiBzcGVjaWFsRGVzY0lucHV0LnRyaW0oKSxcclxuICAgICAgICAgICAgICAgICAgICBhc3NvY2lhdGVkX3BhcnR5OiBwYXJ0eVN0cixcclxuICAgICAgICAgICAgICAgICAgICBzdGF0dXM6IHNwZWNpYWxTdGF0dXNJbnB1dCxcclxuICAgICAgICAgICAgICAgICAgICBzdGFydF9kYXRlOiBzcGVjaWFsU3RhcnREYXRlSW5wdXQsXHJcbiAgICAgICAgICAgICAgICAgICAgZW5kX2RhdGU6IHNwZWNpYWxFbmREYXRlSW5wdXQsXHJcbiAgICAgICAgICAgICAgICAgICAgYXR0YWNobWVudHM6IHNwZWNpYWxBdHRhY2htZW50c0lucHV0LFxyXG4gICAgICAgICAgICAgICAgICAgIGNyZWF0ZWRfYXQ6IHNwZWNpYWxTdGFydERhdGVJbnB1dCB8fCB0b2RheSxcclxuICAgICAgICAgICAgICAgICAgICB1cGRhdGVkX2F0OiB0b2RheVxyXG4gICAgICAgICAgICAgICAgfTtcclxuXHJcbiAgICAgICAgICAgICAgICBzZXRBZG1pblNwZWNpYWxTaGVsbHMocHJldiA9PiBbXHJcbiAgICAgICAgICAgICAgICAgICAgbmV3U3BlY2lhbCxcclxuICAgICAgICAgICAgICAgICAgICAuLi5wcmV2LmZpbHRlcihzcCA9PiBzcC5uYW1lICE9PSBuYW1lKVxyXG4gICAgICAgICAgICAgICAgXSk7XHJcblxyXG4gICAgICAgICAgICAgICAgc2V0SXRlbXMocHJldkl0ZW1zID0+IHByZXZJdGVtcy5tYXAoaXRlbSA9PiB7XHJcbiAgICAgICAgICAgICAgICAgICAgaWYgKCFzZWxlY3RlZFNwZWNpYWxBZmZhaXJJZHMuaW5jbHVkZXMoaXRlbS5pZCkpIHJldHVybiBpdGVtO1xyXG4gICAgICAgICAgICAgICAgICAgIHJldHVybiB7XHJcbiAgICAgICAgICAgICAgICAgICAgICAgIC4uLml0ZW0sXHJcbiAgICAgICAgICAgICAgICAgICAgICAgIHNwZWNpYWw6IG5hbWUsXHJcbiAgICAgICAgICAgICAgICAgICAgICAgIGFzc29jaWF0ZWRfcGFydHk6IGl0ZW0uYXNzb2NpYXRlZF9wYXJ0eSB8fCBwYXJ0eVN0cixcclxuICAgICAgICAgICAgICAgICAgICAgICAgdXBkYXRlZF9hdDogdG9kYXlcclxuICAgICAgICAgICAgICAgICAgICB9O1xyXG4gICAgICAgICAgICAgICAgfSkpO1xyXG5cclxuICAgICAgICAgICAgICAgIHJlc2V0U3BlY2lhbENyZWF0ZUZvcm0oKTtcclxuICAgICAgICAgICAgICAgIHNldEFkbWluQ3JlYXRlTW9kZShudWxsKTtcclxuICAgICAgICAgICAgfTtcclxuICAgICAgICAgICAgY29uc3QgdG9nZ2xlU2VsZWN0ZWRWYWx1ZSA9ICh2YWx1ZSwgc2VsZWN0ZWRWYWx1ZXMsIHNldFNlbGVjdGVkVmFsdWVzKSA9PiB7XHJcbiAgICAgICAgICAgICAgICBzZXRTZWxlY3RlZFZhbHVlcyhwcmV2ID0+XHJcbiAgICAgICAgICAgICAgICAgICAgcHJldi5pbmNsdWRlcyh2YWx1ZSlcclxuICAgICAgICAgICAgICAgICAgICAgICAgPyBwcmV2LmZpbHRlcihpdGVtID0+IGl0ZW0gIT09IHZhbHVlKVxyXG4gICAgICAgICAgICAgICAgICAgICAgICA6IFsuLi5wcmV2LCB2YWx1ZV1cclxuICAgICAgICAgICAgICAgICk7XHJcbiAgICAgICAgICAgIH07XHJcblxyXG4gICAgICAgICAgICBjb25zdCBmb3JtYXREYXRlVGltZSA9IChkYXRlKSA9PiBgJHtkYXRlIHx8ICctJ30gMTI6MzBgO1xyXG4gICAgICAgICAgICBjb25zdCBmb3JtYXRVcGRhdGVkQXQgPSAoZGF0ZSkgPT4gYOabtOaWsOS6jiAke2Zvcm1hdERhdGVUaW1lKGRhdGUpfWA7XHJcbiAgICAgICAgICAgIGNvbnN0IGZvcm1hdFNob3J0VXBkYXRlZEF0ID0gKGRhdGUpID0+IHtcclxuICAgICAgICAgICAgICAgIGlmICghZGF0ZSB8fCAhZGF0ZS5pbmNsdWRlcygnLScpKSByZXR1cm4gYOabtOaWsOS6jiAke2RhdGUgfHwgJy0nfSAxMjozMGA7XHJcbiAgICAgICAgICAgICAgICBjb25zdCBbLCBtb250aCwgZGF5XSA9IGRhdGUuc3BsaXQoJy0nKTtcclxuICAgICAgICAgICAgICAgIHJldHVybiBg5pu05paw5LqOICR7bW9udGh9LSR7ZGF5fSAxMjozMGA7XHJcbiAgICAgICAgICAgIH07XHJcbiAgICAgICAgICAgIGNvbnN0IGdldFN0YXR1c1RleHQgPSAoc3RhdHVzKSA9PiB7XHJcbiAgICAgICAgICAgICAgICBpZiAoc3RhdHVzID09PSAn562J5b6F5aSE55CGJykgcmV0dXJuICflvoXlvIDlp4snO1xyXG4gICAgICAgICAgICAgICAgaWYgKHN0YXR1cyA9PT0gJ+WkhOeQhuS4rScpIHJldHVybiAn6L+b6KGM5LitJztcclxuICAgICAgICAgICAgICAgIGlmIChzdGF0dXMgPT09ICflpITnkIblrozmr5UnKSByZXR1cm4gJ+W3suWujOaIkCc7XHJcbiAgICAgICAgICAgICAgICBpZiAoc3RhdHVzID09PSAn5Y+W5raIJykgcmV0dXJuICflt7Llj5bmtognO1xyXG4gICAgICAgICAgICAgICAgcmV0dXJuIHN0YXR1cyB8fCAn6L+b6KGM5LitJztcclxuICAgICAgICAgICAgfTtcclxuICAgICAgICAgICAgY29uc3QgZ2V0U3RhdHVzUGlsbENsYXNzID0gKHN0YXR1cykgPT4ge1xyXG4gICAgICAgICAgICAgICAgaWYgKHN0YXR1cyA9PT0gJ+etieW+heWkhOeQhicpIHJldHVybiAnYmctYW1iZXItNTAgdGV4dC1hbWJlci03MDAgYm9yZGVyLWFtYmVyLTEwMCc7XHJcbiAgICAgICAgICAgICAgICBpZiAoc3RhdHVzID09PSAn5aSE55CG5LitJykgcmV0dXJuICdiZy1ibHVlLTUwIHRleHQtWyMwMDcxRTNdIGJvcmRlci1ibHVlLTEwMCc7XHJcbiAgICAgICAgICAgICAgICBpZiAoc3RhdHVzID09PSAn5aSE55CG5a6M5q+VJykgcmV0dXJuICdiZy1ncmVlbi01MCB0ZXh0LVsjMzRDNzU5XSBib3JkZXItZ3JlZW4tMTAwJztcclxuICAgICAgICAgICAgICAgIGlmIChzdGF0dXMgPT09ICflj5bmtognKSByZXR1cm4gJ2JnLVsjRjVGNUY3XSB0ZXh0LVsjODY4NjhCXSBib3JkZXItWyNFOEU4RURdJztcclxuICAgICAgICAgICAgICAgIHJldHVybiAnYmctYmx1ZS01MCB0ZXh0LVsjMDA3MUUzXSBib3JkZXItYmx1ZS0xMDAnO1xyXG4gICAgICAgICAgICB9O1xyXG5cclxuICAgICAgICAgICAgY29uc3QgcmVuZGVyQWRtaW5JdGVtRGV0YWlsID0gKCkgPT4ge1xyXG4gICAgICAgICAgICAgICAgY29uc3QgbG9ncyA9IGFjdGl2ZUl0ZW1QYWdlLmxvZ3MgJiYgYWN0aXZlSXRlbVBhZ2UubG9ncy5sZW5ndGggPiAwXHJcbiAgICAgICAgICAgICAgICAgICAgPyBhY3RpdmVJdGVtUGFnZS5sb2dzXHJcbiAgICAgICAgICAgICAgICAgICAgOiBbeyBsb2c6IGFjdGl2ZUl0ZW1QYWdlLmN1cnJlbnRfbG9nLCBkYXRlOiBhY3RpdmVJdGVtUGFnZS51cGRhdGVkX2F0LCBhdHRhY2htZW50czogYWN0aXZlSXRlbVBhZ2UuYXR0YWNobWVudHMgfHwgW10gfV07XHJcblxyXG4gICAgICAgICAgICAgICAgcmV0dXJuIChcclxuICAgICAgICAgICAgICAgICAgICA8ZGl2IGNsYXNzTmFtZT1cImFuaW1hdGUtc2NhbGVVcCBwYi0yOFwiPlxyXG4gICAgICAgICAgICAgICAgICAgICAgICA8ZGl2IGNsYXNzTmFtZT1cIm1iLThcIj5cclxuICAgICAgICAgICAgICAgICAgICAgICAgICAgIDxidXR0b25cclxuICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICBvbkNsaWNrPXsoKSA9PiBzZXRBY3RpdmVJdGVtUGFnZShudWxsKX1cclxuICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICBjbGFzc05hbWU9XCJmbGV4IGl0ZW1zLWNlbnRlciBnYXAtMS41IHRleHQtc20gdGV4dC1bIzAwNjZDQ10gaG92ZXI6dW5kZXJsaW5lIGZvbnQtbWVkaXVtIHNlbGVjdC1ub25lXCJcclxuICAgICAgICAgICAgICAgICAgICAgICAgICAgID5cclxuICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICA8c3Bhbj7igLk8L3NwYW4+IOi/lOWbnuWIl+ihqFxyXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgPC9idXR0b24+XHJcbiAgICAgICAgICAgICAgICAgICAgICAgIDwvZGl2PlxyXG5cclxuICAgICAgICAgICAgICAgICAgICAgICAgPGhlYWRlciBjbGFzc05hbWU9XCJ0ZXh0LWNlbnRlciBtYi0xMlwiPlxyXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgPGgxIGNsYXNzTmFtZT1cInRleHQtWzQwcHhdIGxlYWRpbmctdGlnaHQgZm9udC1zZW1pYm9sZCB0cmFja2luZy10aWdodCB0ZXh0LVsjMUQxRDFGXSBtYXgtdy00eGwgbXgtYXV0b1wiPlxyXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIHthY3RpdmVJdGVtUGFnZS50aXRsZX1cclxuICAgICAgICAgICAgICAgICAgICAgICAgICAgIDwvaDE+XHJcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICA8ZGl2IGNsYXNzTmFtZT1cIm10LTUgZmxleCBmbGV4LWNvbCBpdGVtcy1jZW50ZXIgZ2FwLTIgdGV4dC1bMTdweF0gdGV4dC1bIzFEMUQxRl1cIj5cclxuICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICA8ZGl2Pntmb3JtYXRVcGRhdGVkQXQoYWN0aXZlSXRlbVBhZ2UudXBkYXRlZF9hdCl9PC9kaXY+XHJcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgPGRpdiBjbGFzc05hbWU9XCJmbGV4IGl0ZW1zLWNlbnRlciBnYXAtMlwiPlxyXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICA8c3BhbiBjbGFzc05hbWU9e2B0ZXh0LXhzIGZvbnQtc2VtaWJvbGQgcHgtMi41IHB5LTEgcm91bmRlZC1mdWxsIGJvcmRlciAke2dldFN0YXR1c1BpbGxDbGFzcyhhY3RpdmVJdGVtUGFnZS5zdGF0dXMpfWB9PlxyXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAge2dldFN0YXR1c1RleHQoYWN0aXZlSXRlbVBhZ2Uuc3RhdHVzKX1cclxuICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgPC9zcGFuPlxyXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIDwvZGl2PlxyXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgPC9kaXY+XHJcbiAgICAgICAgICAgICAgICAgICAgICAgIDwvaGVhZGVyPlxyXG5cclxuICAgICAgICAgICAgICAgICAgICAgICAgPGRpdiBjbGFzc05hbWU9XCJzcGFjZS15LTBcIj5cclxuICAgICAgICAgICAgICAgICAgICAgICAgICAgIHtsb2dzLm1hcCgobG9nLCBpZHgpID0+IChcclxuICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICA8c2VjdGlvbiBrZXk9e2lkeH0gY2xhc3NOYW1lPXtgZ3JpZCBncmlkLWNvbHMtWzE4MHB4XzFmcl0gZ2FwLTE0IHB5LTkgJHtpZHggPiAwID8gJ2JvcmRlci10IGJvcmRlci1bI0QyRDJEN10nIDogJyd9YH0+XHJcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIDxhc2lkZT5cclxuICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIHtpZHggPT09IDAgJiYgKFxyXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIDxoMiBjbGFzc05hbWU9XCJ0ZXh0LVsyNHB4XSBmb250LXNlbWlib2xkIHRyYWNraW5nLXRpZ2h0IHRleHQtWyMxRDFEMUZdIG1iLTRcIj5cclxuICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAg5pyA5paw5pu05pawXHJcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgPC9oMj5cclxuICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICl9XHJcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICA8ZGl2IGNsYXNzTmFtZT1cInRleHQtc20gbGVhZGluZy1yZWxheGVkIHRleHQtWyMxRDFEMUZdXCI+XHJcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAge2Zvcm1hdFNob3J0VXBkYXRlZEF0KGxvZy5kYXRlIHx8IGFjdGl2ZUl0ZW1QYWdlLnVwZGF0ZWRfYXQpfVxyXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgPC9kaXY+XHJcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIDwvYXNpZGU+XHJcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIDxkaXY+XHJcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICA8cCBjbGFzc05hbWU9XCJ0ZXh0LVsxN3B4XSBsZWFkaW5nLVsxLjU1XSB0ZXh0LVsjMUQxRDFGXSB3aGl0ZXNwYWNlLXByZS13cmFwXCI+XHJcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAge2xvZy5sb2cgfHwgYWN0aXZlSXRlbVBhZ2UuY3VycmVudF9sb2d9XHJcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICA8L3A+XHJcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICB7bG9nLmF0dGFjaG1lbnRzICYmIGxvZy5hdHRhY2htZW50cy5sZW5ndGggPiAwICYmIChcclxuICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICA8ZGl2IGNsYXNzTmFtZT1cIm10LTUgZ3JpZCBncmlkLWNvbHMtMSBnYXAtMiBtYXgtdy14bFwiPlxyXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICB7bG9nLmF0dGFjaG1lbnRzLm1hcCgoZmlsZSwgZklkeCkgPT4gKFxyXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgPGRpdlxyXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIGtleT17ZklkeH1cclxuICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICBvbkNsaWNrPXsoKSA9PiBzZXRQcmV2aWV3aW5nRmlsZShmaWxlKX1cclxuICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICBjbGFzc05hbWU9XCJmbGV4IGl0ZW1zLWNlbnRlciBnYXAtMi41IHAtMyBiZy1bI0Y1RjVGN10gaG92ZXI6YmctWyNFOEU4RURdLzUwIHRyYW5zaXRpb24tY29sb3JzIGJvcmRlciBib3JkZXItWyNFOEU4RURdLzQwIHJvdW5kZWQteGwgY3Vyc29yLXBvaW50ZXJcIlxyXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgPlxyXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIDxzcGFuIGNsYXNzTmFtZT1cInRleHQtWyM4Njg2OEJdXCI+8J+Tjjwvc3Bhbj5cclxuICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICA8ZGl2IGNsYXNzTmFtZT1cImZsZXggZmxleC1jb2wgbWluLXctMFwiPlxyXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICA8c3BhbiBjbGFzc05hbWU9XCJ0ZXh0LXhzIGZvbnQtbWVkaXVtIHRleHQtWyMxRDFEMUZdIHRydW5jYXRlXCI+e2ZpbGUubmFtZX08L3NwYW4+XHJcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIDxzcGFuIGNsYXNzTmFtZT1cInRleHQtWzEwcHhdIHRleHQtWyM4Njg2OEJdXCI+e2ZpbGUuc2l6ZX08L3NwYW4+XHJcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgPC9kaXY+XHJcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICA8L2Rpdj5cclxuICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgKSl9XHJcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgPC9kaXY+XHJcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICApfVxyXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICA8L2Rpdj5cclxuICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICA8L3NlY3Rpb24+XHJcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICApKX1cclxuICAgICAgICAgICAgICAgICAgICAgICAgPC9kaXY+XHJcbiAgICAgICAgICAgICAgICAgICAgPC9kaXY+XHJcbiAgICAgICAgICAgICAgICApO1xyXG4gICAgICAgICAgICB9O1xyXG5cclxuICAgICAgICAgICAgY29uc3QgcmVuZGVyQWRtaW5TcGVjaWFsRGV0YWlsID0gKCkgPT4ge1xyXG4gICAgICAgICAgICAgICAgY29uc3QgZ2V0Q3JlYXRlZERhdGUgPSAoaXRlbSkgPT4ge1xyXG4gICAgICAgICAgICAgICAgICAgIGNvbnN0IGxvZ3MgPSBpdGVtLmxvZ3MgfHwgW107XHJcbiAgICAgICAgICAgICAgICAgICAgaWYgKGl0ZW0uY3JlYXRlZF9hdCkgcmV0dXJuIGl0ZW0uY3JlYXRlZF9hdDtcclxuICAgICAgICAgICAgICAgICAgICBpZiAobG9ncy5sZW5ndGggPiAwKSByZXR1cm4gbG9nc1tsb2dzLmxlbmd0aCAtIDFdLmRhdGUgfHwgaXRlbS51cGRhdGVkX2F0O1xyXG4gICAgICAgICAgICAgICAgICAgIHJldHVybiBpdGVtLnVwZGF0ZWRfYXQ7XHJcbiAgICAgICAgICAgICAgICB9O1xyXG5cclxuICAgICAgICAgICAgICAgIGNvbnN0IHNvcnRlZFNwZWNpYWxJdGVtcyA9IFsuLi5zcGVjaWFsSXRlbXNdLnNvcnQoKGEsIGIpID0+IG5ldyBEYXRlKGdldENyZWF0ZWREYXRlKGIpKSAtIG5ldyBEYXRlKGdldENyZWF0ZWREYXRlKGEpKSk7XHJcbiAgICAgICAgICAgICAgICBjb25zdCBsYXRlc3RVcGRhdGVkID0gc29ydGVkU3BlY2lhbEl0ZW1zLnJlZHVjZSgobGF0ZXN0LCBpdGVtKSA9PlxyXG4gICAgICAgICAgICAgICAgICAgICFsYXRlc3QgfHwgbmV3IERhdGUoaXRlbS51cGRhdGVkX2F0KSA+IG5ldyBEYXRlKGxhdGVzdCkgPyBpdGVtLnVwZGF0ZWRfYXQgOiBsYXRlc3RcclxuICAgICAgICAgICAgICAgICwgbnVsbCk7XHJcbiAgICAgICAgICAgICAgICBjb25zdCBjcmVhdGVkQXQgPSBzb3J0ZWRTcGVjaWFsSXRlbXMucmVkdWNlKChlYXJsaWVzdCwgaXRlbSkgPT5cclxuICAgICAgICAgICAgICAgICAgICAhZWFybGllc3QgfHwgbmV3IERhdGUoZ2V0Q3JlYXRlZERhdGUoaXRlbSkpIDwgbmV3IERhdGUoZWFybGllc3QpID8gZ2V0Q3JlYXRlZERhdGUoaXRlbSkgOiBlYXJsaWVzdFxyXG4gICAgICAgICAgICAgICAgLCBudWxsKTtcclxuICAgICAgICAgICAgICAgIGNvbnN0IHJlbGF0ZWRQYXJ0aWVzID0gQXJyYXkuZnJvbShuZXcgU2V0KHNvcnRlZFNwZWNpYWxJdGVtcy5mbGF0TWFwKGl0ZW0gPT5cclxuICAgICAgICAgICAgICAgICAgICAoaXRlbS5hc3NvY2lhdGVkX3BhcnR5IHx8ICcnKVxyXG4gICAgICAgICAgICAgICAgICAgICAgICAuc3BsaXQoL1ssXFwvXS8pXHJcbiAgICAgICAgICAgICAgICAgICAgICAgIC5tYXAocCA9PiBwLnRyaW0oKSlcclxuICAgICAgICAgICAgICAgICAgICAgICAgLmZpbHRlcihCb29sZWFuKVxyXG4gICAgICAgICAgICAgICAgKSkpO1xyXG4gICAgICAgICAgICAgICAgY29uc3QgaXNGaW5pc2hlZCA9IHNvcnRlZFNwZWNpYWxJdGVtcy5sZW5ndGggPiAwICYmIHNvcnRlZFNwZWNpYWxJdGVtcy5ldmVyeShpdGVtID0+IFsn5aSE55CG5a6M5q+VJywgJ+WPlua2iCddLmluY2x1ZGVzKGl0ZW0uc3RhdHVzKSk7XHJcbiAgICAgICAgICAgICAgICBjb25zdCB0b3BpY0dyaWRDbGFzcyA9IHNvcnRlZFNwZWNpYWxJdGVtcy5sZW5ndGggPiA3ID8gJ2dyaWQgZ3JpZC1jb2xzLTIgZ2FwLXgtNSBnYXAteS0yJyA6ICdzcGFjZS15LTInO1xyXG4gICAgICAgICAgICAgICAgY29uc3Qgc2Nyb2xsVG9BZmZhaXIgPSAoaXRlbUlkKSA9PiB7XHJcbiAgICAgICAgICAgICAgICAgICAgY29uc3QgdGFyZ2V0ID0gZG9jdW1lbnQuZ2V0RWxlbWVudEJ5SWQoYGFkbWluLXNwZWNpYWwtYWZmYWlyLSR7aXRlbUlkfWApO1xyXG4gICAgICAgICAgICAgICAgICAgIGlmICh0YXJnZXQpIHRhcmdldC5zY3JvbGxJbnRvVmlldyh7IGJlaGF2aW9yOiAnc21vb3RoJywgYmxvY2s6ICdzdGFydCcgfSk7XHJcbiAgICAgICAgICAgICAgICB9O1xyXG5cclxuICAgICAgICAgICAgICAgIHJldHVybiAoXHJcbiAgICAgICAgICAgICAgICAgICAgPGRpdiBjbGFzc05hbWU9XCJhbmltYXRlLXNjYWxlVXAgcGItMTZcIj5cclxuICAgICAgICAgICAgICAgICAgICAgICAgPGRpdiBjbGFzc05hbWU9XCJtYi04XCI+XHJcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICA8YnV0dG9uXHJcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgb25DbGljaz17KCkgPT4gc2V0QWN0aXZlU3BlY2lhbFBhZ2UobnVsbCl9XHJcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgY2xhc3NOYW1lPVwiZmxleCBpdGVtcy1jZW50ZXIgZ2FwLTEuNSB0ZXh0LXNtIHRleHQtWyMwMDY2Q0NdIGhvdmVyOnVuZGVybGluZSBmb250LW1lZGl1bSBzZWxlY3Qtbm9uZVwiXHJcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICA+XHJcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgPHNwYW4+4oC5PC9zcGFuPiDov5Tlm57liJfooahcclxuICAgICAgICAgICAgICAgICAgICAgICAgICAgIDwvYnV0dG9uPlxyXG4gICAgICAgICAgICAgICAgICAgICAgICA8L2Rpdj5cclxuXHJcbiAgICAgICAgICAgICAgICAgICAgICAgIDxzZWN0aW9uIGNsYXNzTmFtZT1cImdyaWQgZ3JpZC1jb2xzLVttaW5tYXgoMCwxZnIpXzM4MHB4XSBnYXAtMjggcGItMTYgYm9yZGVyLWIgYm9yZGVyLVsjRDJEMkQ3XVwiPlxyXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgPGRpdj5cclxuICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICA8aDEgY2xhc3NOYW1lPVwidGV4dC1bNDRweF0gbGVhZGluZy10aWdodCBmb250LXNlbWlib2xkIHRyYWNraW5nLXRpZ2h0IHRleHQtWyMxRDFEMUZdXCI+XHJcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIHthY3RpdmVTcGVjaWFsUGFnZX1cclxuICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICA8L2gxPlxyXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIDxwIGNsYXNzTmFtZT1cIm10LTYgdGV4dC1bMTlweF0gbGVhZGluZy1bMS42NV0gdGV4dC1bIzFEMUQxRl0gbWF4LXctM3hsXCI+XHJcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIOi/meaYr+ivpeihjOaUv+S4k+mhueeahOeugOS7i+WNoOS9jeOAguWQjue7reWIm+W7uuS4k+mhueaXtu+8jOWPr+WcqOi/memHjOihpeWFheS4k+mhueiDjOaZr+OAgeWKnueQhuebruagh+OAgea2ieWPiuiMg+WbtOS7peWPiuW9k+WJjeaOqOi/m+etlueVpeOAglxyXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIDwvcD5cclxuXHJcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgPGRpdiBjbGFzc05hbWU9XCJtdC03IGZsZXggZmxleC13cmFwIGdhcC0yXCI+XHJcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIDxzcGFuIGNsYXNzTmFtZT1cImlubGluZS1mbGV4IGl0ZW1zLWNlbnRlciBweC0zIHB5LTEuNSByb3VuZGVkLWZ1bGwgYmctWyNGNUY1RjddIGJvcmRlciBib3JkZXItWyNFOEU4RURdIHRleHQteHMgZm9udC1tZWRpdW0gdGV4dC1bIzUxNTE1NF1cIj5cclxuICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIOWFs+iBlOS6ui/ns7vnu5/vvJp7cmVsYXRlZFBhcnRpZXMubGVuZ3RoID4gMCA/IHJlbGF0ZWRQYXJ0aWVzLmpvaW4oJyAvICcpIDogJ+acquWFs+iBlCd9XHJcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIDwvc3Bhbj5cclxuICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgPHNwYW4gY2xhc3NOYW1lPXtgaW5saW5lLWZsZXggaXRlbXMtY2VudGVyIHB4LTMgcHktMS41IHJvdW5kZWQtZnVsbCBib3JkZXIgdGV4dC14cyBmb250LXNlbWlib2xkICR7aXNGaW5pc2hlZCA/ICdiZy1ncmVlbi01MCB0ZXh0LVsjMzRDNzU5XSBib3JkZXItZ3JlZW4tMTAwJyA6ICdiZy1ibHVlLTUwIHRleHQtWyMwMDcxRTNdIGJvcmRlci1ibHVlLTEwMCd9YH0+XHJcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICDlvZPliY3nirbmgIHvvJp7aXNGaW5pc2hlZCA/ICflt7Llroznu5MnIDogJ+i/m+ihjOS4rSd9XHJcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIDwvc3Bhbj5cclxuICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgPHNwYW4gY2xhc3NOYW1lPVwiaW5saW5lLWZsZXggaXRlbXMtY2VudGVyIHB4LTMgcHktMS41IHJvdW5kZWQtZnVsbCBiZy1bI0Y1RjVGN10gYm9yZGVyIGJvcmRlci1bI0U4RThFRF0gdGV4dC14cyBmb250LW1lZGl1bSB0ZXh0LVsjNTE1MTU0XVwiPlxyXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAg5Yib5bu65pe26Ze077yae2Zvcm1hdERhdGVUaW1lKGNyZWF0ZWRBdCl9XHJcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIDwvc3Bhbj5cclxuICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgPHNwYW4gY2xhc3NOYW1lPVwiaW5saW5lLWZsZXggaXRlbXMtY2VudGVyIHB4LTMgcHktMS41IHJvdW5kZWQtZnVsbCBiZy1bI0Y1RjVGN10gYm9yZGVyIGJvcmRlci1bI0U4RThFRF0gdGV4dC14cyBmb250LW1lZGl1bSB0ZXh0LVsjNTE1MTU0XVwiPlxyXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAg5pu05paw5LqO77yae2Zvcm1hdERhdGVUaW1lKGxhdGVzdFVwZGF0ZWQpfVxyXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICA8L3NwYW4+XHJcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgPC9kaXY+XHJcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICA8L2Rpdj5cclxuXHJcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICA8YXNpZGUgY2xhc3NOYW1lPVwicHQtM1wiPlxyXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIDxoMiBjbGFzc05hbWU9XCJ0ZXh0LVsyNHB4XSBmb250LXNlbWlib2xkIHRyYWNraW5nLXRpZ2h0IHRleHQtWyMxRDFEMUZdIG1iLTZcIj5cclxuICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAg6YCJ5oup5YW35L2T5LqL5Yqh77yaXHJcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgPC9oMj5cclxuICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICA8ZGl2IGNsYXNzTmFtZT17dG9waWNHcmlkQ2xhc3N9PlxyXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICB7c29ydGVkU3BlY2lhbEl0ZW1zLm1hcChpdGVtID0+IChcclxuICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIDxidXR0b25cclxuICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICBrZXk9e2l0ZW0uaWR9XHJcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgb25DbGljaz17KCkgPT4gc2Nyb2xsVG9BZmZhaXIoaXRlbS5pZCl9XHJcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgY2xhc3NOYW1lPVwiYmxvY2sgdGV4dC1sZWZ0IHRleHQtWzE2cHhdIGxlYWRpbmctcmVsYXhlZCBmb250LW1lZGl1bSB0ZXh0LVsjMUQxRDFGXSBob3Zlcjp0ZXh0LVsjMDA2NkNDXSB0cmFuc2l0aW9uLWNvbG9yc1wiXHJcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICA+XHJcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAge2l0ZW0udGl0bGV9XHJcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgPHNwYW4gY2xhc3NOYW1lPVwibWwtMSB0ZXh0LVsjMUQxRDFGXVwiPuKAujwvc3Bhbj5cclxuICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIDwvYnV0dG9uPlxyXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICApKX1cclxuICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICA8L2Rpdj5cclxuICAgICAgICAgICAgICAgICAgICAgICAgICAgIDwvYXNpZGU+XHJcbiAgICAgICAgICAgICAgICAgICAgICAgIDwvc2VjdGlvbj5cclxuXHJcbiAgICAgICAgICAgICAgICAgICAgICAgIDxkaXYgY2xhc3NOYW1lPVwic3BhY2UteS0wXCI+XHJcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICB7c29ydGVkU3BlY2lhbEl0ZW1zLm1hcCgoaXRlbSwgaWR4KSA9PiB7XHJcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgY29uc3QgbGF0ZXN0TG9nID0gaXRlbS5sb2dzICYmIGl0ZW0ubG9ncy5sZW5ndGggPiAwXHJcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgID8gaXRlbS5sb2dzWzBdXHJcbiAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIDogeyBsb2c6IGl0ZW0uY3VycmVudF9sb2csIGRhdGU6IGl0ZW0udXBkYXRlZF9hdCwgYXR0YWNobWVudHM6IGl0ZW0uYXR0YWNobWVudHMgfHwgW10gfTtcclxuICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICByZXR1cm4gKFxyXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICA8c2VjdGlvblxyXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAga2V5PXtpdGVtLmlkfVxyXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgaWQ9e2BhZG1pbi1zcGVjaWFsLWFmZmFpci0ke2l0ZW0uaWR9YH1cclxuICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgIGNsYXNzTmFtZT17YHNjcm9sbC1tdC0yNCBncmlkIGdyaWQtY29scy1bMzAwcHhfMWZyXSBnYXAtMjAgcHktMTAgJHtpZHggPiAwID8gJ2JvcmRlci10IGJvcmRlci1bI0QyRDJEN10nIDogJyd9YH1cclxuICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgPlxyXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgPGFzaWRlPlxyXG4gICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgI[Truncated]


















































































































































































































































































































































































