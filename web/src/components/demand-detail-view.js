(function () {
  var React = window.React;
  if (!React) return;
  var h = React.createElement;
  var useState = React.useState;
  var useEffect = React.useEffect;
  var useMemo = React.useMemo;

  var STATUS_OPTIONS = ['规划中', '设计中', '研发中', '测试中', '验收中', '已上线', '已取消'];
  var PRIORITY_OPTIONS = ['P0', 'P1', 'P2', 'P3'];
  function tr(en, zh) {
    return (window.KorinI18n && window.KorinI18n.isZh()) ? zh : en;
  }
  function getSystemOptionsList() {
    return window.KorinSystems ? window.KorinSystems.getSystemIds() : ['业务中台', '智链平台', '技术中台'];
  }
  function getBusinessSideOptions() {
    if (window.KorinSystems && typeof window.KorinSystems.getStakeholders === 'function') {
      return window.KorinSystems.getStakeholders();
    }
    return [];
  }

  function splitBusinessSides(raw) {
    if (!raw) return [];
    var seen = {};
    var out = [];
    String(raw).split(/[,，、;；/]+/).forEach(function (part) {
      var s = part.trim();
      if (!s) return;
      if (!seen[s]) {
        seen[s] = true;
        out.push(s);
      }
    });
    return out;
  }
  var LOG_TYPES = [
    { id: '进展', label: 'Update', bg: '#E9EFFD', color: '#0022AB', border: '#C7D7FE' },
    { id: '决策', label: 'Decision', bg: '#F3EEFF', color: '#5B21B6', border: '#DDD6FE' },
    { id: '卡点', label: 'Blocker', bg: '#FFF7ED', color: '#C2410C', border: '#FED7AA' },
    { id: '验收', label: 'UAT', bg: '#DCFCE7', color: '#147A56', border: '#BBF7D0' }
  ];
  var LINK_TYPES = ['PRD', 'Prototype', 'Doc', 'API', 'Other'];

  var SPEC_TEMPLATE = [
    '【核心目标】',
    '- 解决什么具体业务问题，上线后预期达成什么效果：',
    '',
    '【明确不做（Non-Goals）】',
    '- 本期暂不覆盖的范围：',
    '',
    '【关键业务规则与边界】',
    '- ',
    '',
    '【验收要点】',
    '- '
  ].join('\n');

  function extractPureVersion(raw) {
    var text = String(raw || '').trim();
    if (!text) return '';
    var m = text.match(/V\d+(?:\.\d+){1,3}/i);
    if (m) return m[0].toUpperCase();
    return text.replace(/^(业务中台|智链平台|技术中台)\s*/, '').replace(/\s*版本$/, '').trim();
  }

  function extractPriorityCode(raw) {
    var m = String(raw || '').toUpperCase().match(/P[0-3]/);
    return m ? m[0] : 'P1';
  }

  function deriveQuarterFromDate(dateStr) {
    var m = String(dateStr || '').trim().match(/^(\d{4})-(\d{2})/);
    if (!m) return '';
    var q = Math.ceil(Number(m[2]) / 3);
    return m[1] + '-Q' + q;
  }

  function normalizeQuarterFormat(raw) {
    var s = String(raw || '').trim();
    if (!s) return '';
    var m = s.match(/^(\d{4})\s*[-_/]?\s*Q\s*([1-4])$/i);
    return m ? (m[1] + '-Q' + m[2]) : s;
  }

  function normalizeStatus(item) {
    var f = item && item.demand_fields || {};
    var raw = String(f.status || item.status || '规划中').trim();
    if (raw.indexOf('取消') >= 0 || raw.indexOf('作废') >= 0) return '已取消';
    if (raw.indexOf('上线') >= 0 || raw.indexOf('生产') >= 0 || raw.indexOf('完成') >= 0) return '已上线';
    if (raw.indexOf('验收') >= 0) return '验收中';
    if (raw.indexOf('UAT') >= 0 || raw.indexOf('SIT') >= 0 || raw.indexOf('测试') >= 0) return '测试中';
    if (raw.indexOf('待研发') >= 0) return '设计中';
    if (raw.indexOf('研发') >= 0 || raw.indexOf('开发') >= 0 || raw.indexOf('处理') >= 0) return '研发中';
    if (raw.indexOf('设计') >= 0 || raw.indexOf('需求输出') >= 0 || raw === '需求中' || raw.indexOf('方案') >= 0 || raw.indexOf('评审') >= 0) return '设计中';
    return '规划中';
  }

  function splitModules(text) {
    return String(text || '')
      .split(/[,，、;；]/)
      .map(function (s) { return s.trim(); })
      .filter(Boolean);
  }

  function formatBytes(size) {
    var n = Number(size || 0);
    if (!n) return '';
    if (n < 1024) return n + ' B';
    if (n < 1024 * 1024) return (n / 1024).toFixed(1) + ' KB';
    return (n / (1024 * 1024)).toFixed(1) + ' MB';
  }

  function isImageFile(file) {
    if (!file) return false;
    var url = file.dataUrl || file.url || file.src || '';
    var type = String(file.type || '').toLowerCase();
    var name = String(file.name || '').toLowerCase();
    return type.indexOf('image/') === 0 || /^data:image\//.test(url) || /\.(png|jpe?g|gif|webp|bmp|svg)$/i.test(name);
  }

  function readFileAsAttachment(file) {
    return new Promise(function (resolve, reject) {
      if (file.size > 8 * 1024 * 1024) {
        reject(new Error('单个附件请控制在 8MB 以内（' + file.name + ' 超过限制）'));
        return;
      }
      var reader = new FileReader();
      reader.onload = function () {
        resolve({
          id: 'att-' + Date.now() + '-' + Math.random().toString(36).slice(2, 7),
          name: file.name || ('截图-' + new Date().toISOString().slice(11, 19).replace(/:/g, '') + '.png'),
          size: file.size || 0,
          type: file.type || 'application/octet-stream',
          dataUrl: String(reader.result || ''),
          uploaded_at: new Date().toISOString().slice(0, 16).replace('T', ' ')
        });
      };
      reader.onerror = function () { reject(new Error('读取文件失败：' + file.name)); };
      reader.readAsDataURL(file);
    });
  }

  function getStatusPillStyle(status) {
    if (status === '已上线') return { bg: '#DCFCE7', color: '#147A56', border: '#BBF7D0' };
    if (status === '验收中') return { bg: '#E9EFFD', color: '#0022AB', border: '#C7D7FE' };
    if (status === '测试中') return { bg: '#FEF3C7', color: '#B45309', border: '#FDE68A' };
    if (status === '研发中') return { bg: '#E0F2FE', color: '#0369A1', border: '#BAE6FD' };
    if (status === '设计中') return { bg: '#FFF1F2', color: '#BE123C', border: '#FECDD3' };
    if (status === '已取消') return { bg: '#F1F5F9', color: '#94A3B8', border: '#E2E8F0' };
    return { bg: '#F1F5F9', color: '#475569', border: '#E2E8F0' };
  }

  function getLogTypeStyle(typeId) {
    var found = LOG_TYPES.find(function (t) { return t.id === typeId; });
    return found || LOG_TYPES[0];
  }

  function DemandDetailView(props) {
    var item = props.item;
    var allItems = props.allItems || [];
    var versionRecords = props.versionRecords || [];
    var versionSuggestions = props.versionSuggestions || [];
    var milestoneSuggestions = props.milestoneSuggestions || [];
    var moduleOptions = props.moduleOptions || [];
    var onAiMatchMeta = props.onAiMatchMeta || null;
    var onOpenMetaDict = props.onOpenMetaDict || null;
    var onBack = props.onBack || function () {};
    var onOpenItem = props.onOpenItem || function () {};
    var onCreateSubSpec = props.onCreateSubSpec || null;
    var onLinkSubSpec = props.onLinkSubSpec || null;
    var onReorderSubSpecs = props.onReorderSubSpecs || null;
    var onSaveItem = props.onSaveItem || function () {};
    var onDeleteItem = props.onDeleteItem || function () {};
    var onPreviewFile = props.onPreviewFile || function () {};
    var readOnly = Boolean(props.readOnly);
    var onOpenDetails = props.onOpenDetails || null;
    var onClosePreview = props.onClosePreview || function () {};
    if (readOnly) {
      onAiMatchMeta = null;
      onCreateSubSpec = null;
      onLinkSubSpec = null;
      onReorderSubSpecs = null;
    }

    const [subRequester, setSubRequester] = useState('');
    const [editingRequester, setEditingRequester] = useState(false);
    useEffect(() => { setEditingRequester(false); }, [item && item.id]);
    var _newSubTitle = useState('');
    var newSubTitle = _newSubTitle[0], setNewSubTitle = _newSubTitle[1];

    var fields = (item && item.demand_fields) || {};
    var initialSpec = fields.detail_spec !== undefined
      ? String(fields.detail_spec || '')
      : (item && item.current_log && item.current_log !== '暂无进展记录' ? String(item.current_log) : '');

    var _title = useState(item ? String(item.title || '') : '');
    var title = _title[0], setTitle = _title[1];

    var _editingTitle = useState(false);
    var editingTitle = _editingTitle[0], setEditingTitle = _editingTitle[1];

    var _specText = useState(initialSpec);
    var specText = _specText[0], setSpecText = _specText[1];

    var _specDirty = useState(false);
    var specDirty = _specDirty[0], setSpecDirty = _specDirty[1];

    var _remarkText = useState(String(fields.wecom_remark || ''));
    var remarkText = _remarkText[0], setRemarkText = _remarkText[1];

    var _versionInput = useState(extractPureVersion(fields.iteration_version || fields.version_no || fields.version || ''));
    var versionInput = _versionInput[0], setVersionInput = _versionInput[1];

    var _milestoneInput = useState(String((item && item.special) || ''));
    var milestoneInput = _milestoneInput[0], setMilestoneInput = _milestoneInput[1];

    var _quarterInput = useState(String(fields.wecom_quarter || ''));
    var quarterInput = _quarterInput[0], setQuarterInput = _quarterInput[1];

    var _newModuleText = useState('');
    var newModuleText = _newModuleText[0], setNewModuleText = _newModuleText[1];

    var _editingInfo = useState(false);
    var editingInfo = _editingInfo[0], setEditingInfo = _editingInfo[1];

    var _aiMatching = useState(false);
    var aiMatching = _aiMatching[0], setAiMatching = _aiMatching[1];

    var _aiSuggestion = useState(null);
    var aiSuggestion = _aiSuggestion[0], setAiSuggestion = _aiSuggestion[1];

    // Log composer states
    var _logType = useState('进展');
    var logType = _logType[0], setLogType = _logType[1];

    var _logInput = useState('');
    var logInput = _logInput[0], setLogInput = _logInput[1];

    var _logAttachments = useState([]);
    var logAttachments = _logAttachments[0], setLogAttachments = _logAttachments[1];

    // Link composer states
    var _addingLink = useState(false);
    var addingLink = _addingLink[0], setAddingLink = _addingLink[1];

    var _linkType = useState('PRD');
    var linkType = _linkType[0], setLinkType = _linkType[1];

    var _linkTitle = useState('');
    var linkTitle = _linkTitle[0], setLinkTitle = _linkTitle[1];

    var _linkUrl = useState('');
    var linkUrl = _linkUrl[0], setLinkUrl = _linkUrl[1];

    var _toast = useState('');
    var toast = _toast[0], setToast = _toast[1];

    var _error = useState('');
    var error = _error[0], setError = _error[1];

    // Sync local form state when switching item
    useEffect(function () {
      if (!item) return;
      var f = item.demand_fields || {};
      setTitle(String(item.title || ''));
      setEditingTitle(false);
      setEditingInfo(false);
      setNewSubTitle('');
      setSubRequester('');
      setAiSuggestion(null);
      setAiMatching(false);
      var sp = f.detail_spec !== undefined
        ? String(f.detail_spec || '')
        : (item.current_log && item.current_log !== '暂无进展记录' ? String(item.current_log) : '');
      setSpecText(sp);
      setSpecDirty(false);
      setRemarkText(String(f.wecom_remark || ''));
      setVersionInput(extractPureVersion(f.iteration_version || f.version_no || f.version || ''));
      setMilestoneInput(String(item.special || ''));
      setQuarterInput(String(f.wecom_quarter || ''));
      setLogInput('');
      setLogAttachments([]);
      setError('');
    }, [item && item.id]);

    if (!item) return null;

    const meta = window.KorinDemandMeta.read(item);
    var status = normalizeStatus(item);
    var priority = extractPriorityCode(fields.priority);
    var system = String(fields.system || item.tags || '业务中台');
    var linkedVersionRec = (versionRecords || []).find(function (v) {
      if (!v) return false;
      if (Array.isArray(v.linked_demand_ids) && v.linked_demand_ids.map(String).indexOf(String(item.id)) >= 0) return true;
      var vNo = extractPureVersion(v.version_no || (v.fields && v.fields.version_no) || '').toUpperCase();
      return Boolean(versionInput && vNo && vNo === versionInput.toUpperCase());
    }) || null;
    var linkedVerFields = (linkedVersionRec && linkedVersionRec.fields) || {};
    var dispatchDate = String(fields.dispatch_date || '').slice(0, 10);
    var devDate = String(fields.dev_date || '').slice(0, 10);
    var sitDate = String(fields.sit_date || '').slice(0, 10);
    var ownAcceptanceDate = String(fields.acceptance_date || '').slice(0, 10);
    var ownReleaseDate = String(fields.planned_launch_date || fields.expected_launch_date || '').slice(0, 10);
    var acceptanceDate = ownAcceptanceDate || (linkedVersionRec
      ? String(linkedVerFields.acceptance_date || linkedVerFields.dev_test_time || linkedVerFields.acceptance_time || '').slice(0, 10)
      : '');
    var releaseDate = ownReleaseDate || (linkedVersionRec
      ? String(linkedVerFields.planned_launch_time || linkedVersionRec.planned_launch_time || linkedVerFields.actual_launch_time || linkedVersionRec.actual_launch_time || '').slice(0, 10)
      : '');
    var derivedQuarter = acceptanceDate ? deriveQuarterFromDate(acceptanceDate) : '';
    var effectiveQuarter = derivedQuarter || normalizeQuarterFormat(quarterInput);
    var modules = splitModules(fields.system_module || fields.module || '');
    var businessSides = splitBusinessSides(fields.business_side || '');
    var links = Array.isArray(item.links) ? item.links : [];
    var attachments = Array.isArray(item.attachments) ? item.attachments : [];
    var logs = Array.isArray(item.logs) ? item.logs : [];
    var stStyle = getStatusPillStyle(status);

    function flashToast(msg) {
      setToast(msg);
      setTimeout(function () {
        setToast(function (cur) { return cur === msg ? '' : cur; });
      }, 2800);
    }

    function commitPatch(updater, toastMsg) {
      var today = window.KorinDemandMeta.localStamp().created_at;
      var next = updater(item, today);
      if (!next) return;
      next.updated_at = today;
      onSaveItem(next);
      if (toastMsg) flashToast(toastMsg);
    }

    function saveFieldPatch(fieldUpdates, topUpdates, toastMsg) {
      commitPatch(function (cur) {
        var nextFields = Object.assign({}, cur.demand_fields || {}, fieldUpdates || {});
        return Object.assign({}, cur, topUpdates || {}, { demand_fields: nextFields });
      }, toastMsg);
    }

    function handleToggleBusinessSide(name) {
      var exists = businessSides.indexOf(name) >= 0;
      var next = exists
        ? businessSides.filter(function (x) { return x !== name; })
        : businessSides.concat([name]);
      var joined = next.join('、');
      saveFieldPatch({ business_side: joined }, {}, 'Stakeholders updated');
    }

    function handleRunAiMatch() {
      if (!onAiMatchMeta || aiMatching) return;
      setAiMatching(true);
      setError('');
      Promise.resolve(onAiMatchMeta({
        system: system,
        title: title || item.title || '',
        detail: specText || item.current_log || '',
        remark: remarkText || ''
      }))
        .then(function (res) {
          if (res && res.ok) setAiSuggestion(res);
          else setError('AI returned no match');
        })
        .catch(function (err) {
          setError('AI Match failed: ' + (err && err.message ? err.message : String(err)));
        })
        .finally(function () {
          setAiMatching(false);
        });
    }

    function handleApplyAiSuggestion() {
      if (!aiSuggestion) return;
      var modStr = Array.isArray(aiSuggestion.modules) && aiSuggestion.modules.length
        ? aiSuggestion.modules.join(', ')
        : (fields.system_module || fields.module || '');
      var nextMs = aiSuggestion.milestone || milestoneInput || '';
      var nextQuarter = aiSuggestion.quarter || quarterInput || '';
      setMilestoneInput(nextMs);
      setQuarterInput(nextQuarter);
      saveFieldPatch({
        system_module: modStr,
        module: modStr,
        wecom_quarter: nextQuarter
      }, {
        special: nextMs
      }, 'Applied AI suggestion');
      setAiSuggestion(null);
    }

    function handleSaveTitle() {
      var trimmed = title.trim();
      setEditingTitle(false);
      if (!trimmed || trimmed === item.title) {
        setTitle(item.title || '');
        return;
      }
      saveFieldPatch({}, { title: trimmed }, 'Title updated');
    }

    function handleSaveSpec() {
      setSpecDirty(false);
      var firstLine = specText.trim().split(/\r?\n/)[0] || item.current_log || '暂无进展记录';
      saveFieldPatch({ detail_spec: specText }, { current_log: firstLine }, 'Description saved');
    }

    function handleInsertTemplate() {
      var next = specText.trim() ? (specText.trim() + '\n\n' + SPEC_TEMPLATE) : SPEC_TEMPLATE;
      setSpecText(next);
      setSpecDirty(true);
    }

    function handleSaveVersion() {
      var clean = extractPureVersion(versionInput);
      setVersionInput(clean);
      var formatted = clean ? (system + ' ' + clean + ' 版本') : '';
      var matchedVer = clean
        ? (versionRecords || []).find(function (v) {
            if (!v) return false;
            var vNo = extractPureVersion(v.version_no || (v.fields && v.fields.version_no) || '').toUpperCase();
            return vNo && vNo === clean.toUpperCase();
          })
        : null;
      var matchedVf = (matchedVer && matchedVer.fields) || {};
      var matchedAcc = String(matchedVf.acceptance_date || matchedVf.dev_test_time || matchedVf.acceptance_time || '').slice(0, 10);
      var nextQuarter = matchedAcc ? deriveQuarterFromDate(matchedAcc) : '';
      var patch = { iteration_version: formatted, version_no: formatted };
      if (nextQuarter) {
        patch.wecom_quarter = nextQuarter;
        setQuarterInput(nextQuarter);
      }
      saveFieldPatch(patch, {}, 'Version saved');
    }

    function handleSelectModule(val) {
      var trimmed = String(val || '').trim();
      if (!trimmed) return;
      var nextMods = modules.indexOf(trimmed) >= 0 ? modules : modules.concat([trimmed]);
      var modStr = nextMods.join(', ');
      saveFieldPatch({ system_module: modStr, module: modStr }, {}, 'Module added');
    }

    function handleRemoveModule(mod) {
      var nextMods = modules.filter(function (m) { return m !== mod; });
      var modStr = nextMods.join(', ');
      saveFieldPatch({ system_module: modStr, module: modStr }, {}, 'Module removed');
    }

    function handleSaveRemark(nextVal) {
      var val = String(nextVal !== undefined ? nextVal : remarkText).trim();
      setRemarkText(val);
      saveFieldPatch({ wecom_remark: val }, {}, val ? 'Blocker note updated' : 'Blocker cleared');
    }

    // Attachments upload (top-level materials)
    function handleUploadMaterials(fileList) {
      var arr = Array.from(fileList || []);
      if (!arr.length) return;
      setError('');
      Promise.all(arr.map(readFileAsAttachment))
        .then(function (newFiles) {
          commitPatch(function (cur) {
            var existing = Array.isArray(cur.attachments) ? cur.attachments : [];
            return Object.assign({}, cur, { attachments: newFiles.concat(existing) });
          }, 'Uploaded ' + newFiles.length + ' attachment(s)');
        })
        .catch(function (err) {
          setError(err && err.message ? err.message : String(err));
        });
    }

    function handleRemoveMaterial(idx) {
      commitPatch(function (cur) {
        var existing = Array.isArray(cur.attachments) ? cur.attachments : [];
        return Object.assign({}, cur, { attachments: existing.filter(function (_, i) { return i !== idx; }) });
      }, 'Attachment deleted');
    }

    // Links management
    function handleAddLink(e) {
      if (e && e.preventDefault) e.preventDefault();
      var url = linkUrl.trim();
      if (!url) {
        setError('Please enter a link URL');
        return;
      }
      if (!/^https?:\/\//i.test(url)) url = 'https://' + url;
      var label = linkTitle.trim() || url.replace(/^https?:\/\//i, '').slice(0, 36);
      var newLink = {
        id: 'lnk-' + Date.now(),
        type: linkType,
        title: label,
        url: url,
        added_at: new Date().toISOString().slice(0, 10)
      };
      commitPatch(function (cur) {
        var existing = Array.isArray(cur.links) ? cur.links : [];
        return Object.assign({}, cur, { links: [newLink].concat(existing) });
      }, 'Link added');
      setLinkTitle('');
      setLinkUrl('');
      setAddingLink(false);
      setError('');
    }

    function handleRemoveLink(id) {
      commitPatch(function (cur) {
        var existing = Array.isArray(cur.links) ? cur.links : [];
        return Object.assign({}, cur, { links: existing.filter(function (l) { return l.id !== id; }) });
      }, 'Link removed');
    }

    // Log composer (with screenshot paste + attachment support)
    function handleLogFileSelect(fileList) {
      var arr = Array.from(fileList || []);
      if (!arr.length) return;
      setError('');
      Promise.all(arr.map(readFileAsAttachment))
        .then(function (files) {
          setLogAttachments(function (prev) { return prev.concat(files); });
        })
        .catch(function (err) {
          setError(err && err.message ? err.message : String(err));
        });
    }

    function handleLogPaste(e) {
      var clip = e.clipboardData;
      if (!clip || !clip.items) return;
      var imageFiles = [];
      for (var i = 0; i < clip.items.length; i += 1) {
        var ci = clip.items[i];
        if (ci.kind === 'file') {
          var f = ci.getAsFile();
          if (f) imageFiles.push(f);
        }
      }
      if (imageFiles.length > 0) {
        e.preventDefault();
        handleLogFileSelect(imageFiles);
      }
    }

    function handleAddLog() {
      var text = logInput.trim();
      if (!text && !logAttachments.length) return;
      var now = new Date();
      var stamp = now.toISOString().slice(0, 10) + ' ' + String(now.getHours()).padStart(2, '0') + ':' + String(now.getMinutes()).padStart(2, '0');
      var entry = {
        id: 'log-' + Date.now(),
        type: logType,
        log: text || '(Attachment)',
        date: stamp,
        attachments: logAttachments
      };
      commitPatch(function (cur) {
        var existingLogs = Array.isArray(cur.logs) ? cur.logs : [];
        var existingAtts = Array.isArray(cur.attachments) ? cur.attachments : [];
        var nextFields = Object.assign({}, cur.demand_fields || {});
        if (logType === '卡点' && text) {
          nextFields.wecom_remark = text;
          setRemarkText(text);
        }
        return Object.assign({}, cur, {
          logs: [entry].concat(existingLogs),
          attachments: logAttachments.length ? logAttachments.concat(existingAtts) : existingAtts,
          demand_fields: nextFields
        });
      }, 'Note added');
      setLogInput('');
      setLogAttachments([]);
    }

    function handleDeleteLog(idx) {
      commitPatch(function (cur) {
        var existing = Array.isArray(cur.logs) ? cur.logs : [];
        return Object.assign({}, cur, { logs: existing.filter(function (_, i) { return i !== idx; }) });
      }, 'Note deleted');
    }

    var imageAttachments = attachments.filter(isImageFile);
    var fileAttachments = attachments.filter(function (f) { return !isImageFile(f); });

    // Parent / Sub-specs (1-level hierarchy)
    var parentId = String(fields.parent_id || '').trim();
    var parentItem = useMemo(function () {
      if (!parentId) return null;
      return (allItems || []).find(function (it) { return it && String(it.id) === parentId; }) || null;
    }, [allItems, parentId]);

    var subSpecs = useMemo(function () {
      if (!item || !item.id || parentItem) return [];
      var myId = String(item.id);
      return (allItems || [])
        .filter(function (it) {
          if (!it || String(it.id) === myId) return false;
          var f = it.demand_fields || {};
          return String(f.parent_id || '').trim() === myId;
        })
        .sort(function (a, b) {
          var oa = Number((a.demand_fields && a.demand_fields.sub_order) || 0);
          var ob = Number((b.demand_fields && b.demand_fields.sub_order) || 0);
          if (oa !== ob) return oa - ob;
          return String(a.id).localeCompare(String(b.id));
        });
    }, [allItems, item && item.id, parentItem]);

    var linkableSpecs = useMemo(function () {
      if (!item || !item.id || parentItem) return [];
      var myId = String(item.id);
      var mySys = String(item.tags || fields.system || '').trim();
      var parentIdSet = {};
      (allItems || []).forEach(function (it) {
        var pid = String((it && it.demand_fields && it.demand_fields.parent_id) || '').trim();
        if (pid) parentIdSet[pid] = true;
      });
      return (allItems || []).filter(function (it) {
        if (!it || !it.id || String(it.id) === myId) return false;
        var itSys = String(it.tags || (it.demand_fields && it.demand_fields.system) || '').trim();
        if (mySys && itSys && itSys !== mySys) return false;
        if (['业务中台', '智链平台', '技术中台'].indexOf(itSys) < 0) return false;
        var pid = String((it.demand_fields && it.demand_fields.parent_id) || '').trim();
        if (pid) return false; // already a sub-spec
        if (parentIdSet[String(it.id)]) return false; // already a parent (enforce 1-level)
        return true;
      });
    }, [allItems, item && item.id, item && item.tags, fields.system, parentItem]);

    var subDoneCount = subSpecs.filter(function (s) { return normalizeStatus(s) === '已上线'; }).length;
    var subPct = subSpecs.length ? Math.round((subDoneCount / subSpecs.length) * 100) : 0;

    function handleQuickAddSubSpec(e) {
      if (e && e.preventDefault) e.preventDefault();
      var t = newSubTitle.trim();
      if (!t || !onCreateSubSpec) return;
      onCreateSubSpec(item, t, subSpecs.length + 1, subRequester.trim());
      setSubRequester('');
      setNewSubTitle('');
      flashToast('Sub-spec added');
    }

    function handleMoveSubSpec(index, delta) {
      if (!onReorderSubSpecs) return;
      var target = index + delta;
      if (target < 0 || target >= subSpecs.length) return;
      var nextIds = subSpecs.map(function (s) { return String(s.id); });
      var tmp = nextIds[index];
      nextIds[index] = nextIds[target];
      nextIds[target] = tmp;
      onReorderSubSpecs(nextIds);
    }

    return h('div', { className: 'mx-auto mt-5 w-full max-w-[1440px] px-5 pb-14 animate-fadeIn space-y-5' },
      // 1. Minimal top header
      h('header', { className: 'space-y-4' },
        h('div', { className: 'flex flex-wrap items-center justify-between gap-2' },
          h('div', { className: 'flex flex-wrap items-center gap-2' },
            !readOnly && h('button', {
              type: 'button',
              onClick: onBack,
              className: 'inline-flex h-[26px] items-center gap-1 rounded-full border border-[#DCE4F2] bg-white px-2.5 text-[11.5px] font-medium text-[#334155] hover:border-[#0022AB]/40 hover:text-[#0022AB] transition-colors'
            }, tr('← Back to Specs', '← 返回需求列表')),
            readOnly && h('span', { className: 'rounded-full bg-[#EEF3FE] px-2.5 py-0.5 text-[11px] font-semibold text-[#0022AB]' }, tr('Preview', '预览')),
            parentItem && h('div', { className: 'inline-flex items-center gap-1 rounded-full border border-[#C7D7FE] bg-[#EEF3FE] px-2.5 py-0.5 text-[11.5px]' },
              h('span', { className: 'text-[#64748B]' }, 'Parent:'),
              h('button', {
                type: 'button',
                onClick: function () { onOpenItem(parentItem); },
                className: 'max-w-[280px] truncate font-semibold text-[#0022AB] hover:underline'
              }, parentItem.title || 'Untitled'),
              onLinkSubSpec && h('button', {
                type: 'button',
                title: 'Unlink from parent',
                onClick: function () { onLinkSubSpec(String(item.id), '', 0); flashToast('Unlinked from parent'); },
                className: 'ml-1 text-[11px] text-[#94A3B8] hover:text-[#DC2626]'
              }, '×')
            )
          ),
          h('div', { className: 'flex items-center gap-2.5' },
            toast && h('span', { className: 'rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-[11px] font-semibold text-[#147A56]' }, toast),
            !readOnly && h('button', {
              type: 'button',
              onClick: function () { onDeleteItem(item); },
              className: 'rounded-full px-2 py-0.5 text-[11px] font-medium text-[#94A3B8] hover:bg-[#FEF2F2] hover:text-[#DC2626] transition-colors'
            }, tr('Delete', '删除')),
            readOnly && onOpenDetails && h('button', {
              type: 'button',
              onClick: onOpenDetails,
              className: 'inline-flex h-[28px] items-center gap-1 rounded-full bg-[#0022AB] px-3.5 text-[11.5px] font-semibold text-white shadow-[0_3px_10px_rgba(0,34,171,0.2)] hover:bg-[#00187A] transition-colors cursor-pointer'
            }, tr('Open Details →', '进入详情 →')),
            readOnly && h('button', {
              type: 'button',
              onClick: onClosePreview,
              className: 'flex h-7 w-7 items-center justify-center rounded-full text-[16px] text-[#94A3B8] hover:bg-[#F1F5F9] hover:text-[#0F172A] cursor-pointer'
            }, '×')
          )
        ),

        h('div', { className: 'flex flex-wrap items-baseline justify-between gap-3' },
          h('div', { className: 'min-w-0 flex-1' },
            (editingTitle && !readOnly)
              ? h('input', {
                  type: 'text',
                  autoFocus: true,
                  value: title,
                  onChange: function (e) { setTitle(e.target.value); },
                  onBlur: handleSaveTitle,
                  onKeyDown: function (e) { if (e.key === 'Enter') handleSaveTitle(); if (e.key === 'Escape') { setTitle(item.title || ''); setEditingTitle(false); } },
                  className: 'w-full max-w-[760px] rounded-[9px] border border-[#0022AB] bg-white px-3 py-1 text-[20px] font-bold text-[#0F172A] outline-none shadow-[0_0_0_3px_rgba(0,34,171,0.08)]'
                })
              : h('h1', {
                  onClick: function () { if (!readOnly) setEditingTitle(true); },
                  title: readOnly ? '' : 'Click to edit title',
                  className: (readOnly ? 'cursor-default' : 'cursor-text hover:text-[#0022AB]') + ' text-[21px] font-bold leading-snug tracking-[-0.025em] text-[#0F172A] transition-colors sm:text-[23px]'
                }, item.title || 'Untitled Spec')
          )
        ),
        h('div', { className: 'flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px] text-[#64748B]' },
          h('div', { className: 'flex items-center gap-1.5' },
            h('span', null, tr('Requester', '提出人')),
            readOnly
              ? h('span', { className: meta.requester ? 'font-medium text-[#334155]' : 'text-[#94A3B8]' }, meta.requester || tr('None', '无'))
              : (editingRequester
                  ? h('input', {
                      key: item.id + ':' + meta.requester,
                      type: 'text',
                      autoFocus: true,
                      list: 'korin-requesters',
                      defaultValue: meta.requester,
                      placeholder: tr('Enter a name', '填写姓名'),
                      className: 'h-6 w-32 rounded-md border border-[#0022AB] bg-white px-2 text-[12px] font-medium text-[#0F172A] outline-none',
                      onKeyDown: function (e) {
                        if (e.nativeEvent.isComposing) return;
                        if (e.key === 'Escape') {
                          e.currentTarget.value = meta.requester;
                          setEditingRequester(false);
                          return;
                        }
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          e.currentTarget.blur();
                        }
                      },
                      onBlur: function (e) {
                        const requester = e.currentTarget.value.trim();
                        e.currentTarget.value = requester;
                        if (requester !== meta.requester) saveFieldPatch({ requester }, {}, tr('Requester updated', '已更新提出人'));
                        setEditingRequester(false);
                      }
                    })
                  : h('button', {
                      type: 'button',
                      onClick: function () { setEditingRequester(true); },
                      title: tr('Click to edit requester', '点击修改提出人'),
                      className: 'rounded-md px-1.5 py-0.5 -mx-1 transition cursor-pointer hover:bg-[#EEF3FE] hover:text-[#0022AB] ' + (
                        meta.requester ? 'font-medium text-[#334155]' : 'text-[#94A3B8]'
                      )
                    }, meta.requester || tr('None', '无')))
          ),
          h('span', { className: 'tabular-nums' },
            tr('Created ', '创建时间 '),
            h('span', { className: 'font-medium text-[#334155]' }, meta.created || tr('Unknown', '未记录')),
            meta.inferred && tr(' (from sub-spec ID)', '（根据子需求编号推算）')
          ),
          h('span', { className: 'tabular-nums' }, tr('Updated ', '更新时间 ') + (item.updated_at || '—'))
        )
      ),

      // Error Alert
      error && h('div', { className: 'rounded-[10px] border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2 text-[12px] font-medium text-[#B91C1C]' }, error),

      // Blocker Banner (when present)
      remarkText && h('div', { className: 'flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-[#FED7AA] bg-[#FFF7ED] px-4 py-2.5 shadow-[0_2px_8px_rgba(194,65,12,0.06)]' },
        h('div', { className: 'flex items-start gap-2 min-w-0 flex-1' },
          h('span', { className: 'mt-0.5 shrink-0 rounded-full bg-[#C2410C] px-2 py-0.5 text-[10px] font-bold text-white' }, 'Blocker / Risk'),
          h('p', { className: 'text-[12.5px] font-medium text-[#7C2D12] leading-relaxed' }, remarkText)
        ),
        !readOnly && h('button', {
          type: 'button',
          onClick: function () { handleSaveRemark(''); },
          className: 'shrink-0 rounded-full border border-[#FDBA74] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#C2410C] hover:bg-[#FFEDD5]'
        }, 'Mark Resolved')
      ),

      // 2. Main 2-Column Layout
      h('div', { className: 'grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_360px] items-start pt-1' },
        // LEFT COLUMN: Spec + Progress/Decision Log Stream
        h('div', { className: 'space-y-5 min-w-0' },
          // Card 1: Spec & Details
          h('section', { className: 'rounded-[18px] border border-[#E4EAF5] bg-white p-6 shadow-[0_4px_20px_rgba(0,34,171,0.03)] space-y-3.5' },
            h('div', { className: 'flex flex-wrap items-center justify-between gap-2' },
              h('div', { className: 'flex items-center gap-2.5' },
                h('span', { className: 'h-4 w-1 rounded-full bg-[#0022AB]' }),
                h('h2', { className: 'text-[14px] font-bold tracking-[-0.01em] text-[#0F172A]' }, 'Background & Specification')
              ),
              !readOnly && h('button', {
                type: 'button',
                onClick: handleInsertTemplate,
                className: 'rounded-full border border-[#D4DFEE] bg-[#F6F8FC] px-3 py-1 text-[11.5px] font-semibold text-[#0022AB] hover:bg-[#E9EFFD] transition-colors'
              }, '+ Insert Template')
            ),
            h('textarea', {
              readOnly: readOnly,
              value: specText,
              onChange: function (e) { setSpecText(e.target.value); setSpecDirty(true); },
              rows: 3,
              placeholder: 'Add background, business rules, non-goals, acceptance criteria, or meeting notes...',
              className: 'w-full rounded-[10px] border border-[#E3EAF5] bg-[#F8FAFD] px-3.5 py-2.5 text-[12.5px] leading-relaxed text-[#1E293B] placeholder:text-[#94A3B8] focus:bg-white outline-none resize-y'
            }),
            specDirty && h('div', { className: 'flex items-center justify-between gap-2 pt-0.5 animate-fadeIn' },
              h('span', { className: 'text-[11px] text-[#64748B]' }, 'Unsaved changes'),
              h('button', {
                type: 'button',
                onClick: handleSaveSpec,
                className: 'rounded-full bg-[#0022AB] px-4 py-1.5 text-[12px] font-semibold text-white hover:bg-[#00187A] shadow-[0_3px_10px_rgba(0,34,171,0.2)] transition-all'
              }, 'Save Changes')
            )
          ),

          // Card 1.5: Sub-specs (only for top-level specs, 1-level nesting)
          !parentItem && h('section', { className: 'rounded-[18px] border border-[#E4EAF5] bg-white p-6 shadow-[0_4px_20px_rgba(0,34,171,0.03)] space-y-3.5' },
            h('div', { className: 'flex flex-wrap items-center justify-between gap-2' },
              h('div', { className: 'flex items-center gap-2.5' },
                h('span', { className: 'h-4 w-1 rounded-full bg-[#0022AB]' }),
                h('h2', { className: 'text-[14px] font-bold tracking-[-0.01em] text-[#0F172A]' }, 'Sub-specs'),
                subSpecs.length > 0 && h('span', {
                  className: 'rounded-full px-2 py-0.5 text-[10.5px] font-semibold tabular-nums ' + (
                    subDoneCount === subSpecs.length ? 'bg-[#ECFDF5] text-[#047857]' : 'bg-[#EEF3FE] text-[#0022AB]'
                  )
                }, subDoneCount + '/' + subSpecs.length + ' Released')
              ),
              onLinkSubSpec && linkableSpecs.length > 0 && h('select', {
                value: '',
                onChange: function (e) {
                  var cid = e.target.value;
                  if (!cid) return;
                  onLinkSubSpec(cid, String(item.id), subSpecs.length + 1);
                  flashToast('Linked existing spec');
                },
                className: 'h-[26px] max-w-[200px] rounded-full border border-[#D4DFEE] bg-[#F8FAFD] px-2.5 text-[11px] font-medium text-[#475569] outline-none cursor-pointer hover:border-[#0022AB]/40'
              },
                h('option', { value: '' }, '+ Link existing spec...'),
                linkableSpecs.map(function (cand) {
                  return h('option', { key: cand.id, value: String(cand.id) }, cand.title || 'Untitled');
                })
              )
            ),

            subSpecs.length > 0 && h('div', { className: 'h-1.5 w-full overflow-hidden rounded-full bg-[#EEF2F8]' },
              h('div', {
                className: 'h-full rounded-full transition-all ' + (subDoneCount === subSpecs.length ? 'bg-[#059669]' : 'bg-[#0022AB]'),
                style: { width: subPct + '%' }
              })
            ),

            subSpecs.length > 0 && h('div', { className: 'divide-y divide-[#F1F5FB] rounded-[12px] border border-[#E7EDF6] bg-[#FAFBFD]' },
              subSpecs.map(function (sub, idx) {
                var subStatus = normalizeStatus(sub);
                var subStStyle = getStatusPillStyle(subStatus);
                var sf = sub.demand_fields || {};
                var subVer = extractPureVersion(sf.iteration_version || sf.version_no || sf.version || '');
                return h('div', {
                  key: sub.id,
                  className: 'group flex items-center justify-between gap-2.5 px-3 py-2 hover:bg-white transition-colors'
                },
                  h('div', { className: 'flex min-w-0 flex-1 items-center gap-2' },
                    h('span', { className: 'flex h-[18px] min-w-[18px] shrink-0 items-center justify-center rounded-full bg-[#E9EFFD] px-1 text-[10px] font-bold text-[#0022AB] tabular-nums' }, idx + 1),
                    h('button', {
                      type: 'button',
                      onClick: function () { onOpenItem(sub); },
                      className: 'truncate text-left text-[12.5px] font-semibold text-[#0F172A] hover:text-[#0022AB] transition-colors'
                    }, sub.title || 'Untitled')
                  ),
                  h('div', { className: 'flex shrink-0 items-center gap-1.5' },
                    subVer && h('span', { className: 'rounded-full bg-[#EEF3FE] px-2 py-0.5 text-[10px] font-bold text-[#0022AB] tabular-nums' }, subVer),
                    h('span', {
                      className: 'rounded-full border px-2 py-0.5 text-[10px] font-semibold',
                      style: { backgroundColor: subStStyle.bg, color: subStStyle.color, borderColor: subStStyle.border }
                    }, (window.KorinLabels ? window.KorinLabels.status(subStatus) : subStatus)),
                    onReorderSubSpecs && h('div', { className: 'flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity' },
                      h('button', {
                        type: 'button',
                        disabled: idx === 0,
                        title: 'Move up',
                        onClick: function () { handleMoveSubSpec(idx, -1); },
                        className: 'rounded px-1 text-[11px] text-[#64748B] hover:bg-[#EEF3FE] hover:text-[#0022AB] disabled:opacity-30'
                      }, '↑'),
                      h('button', {
                        type: 'button',
                        disabled: idx === subSpecs.length - 1,
                        title: 'Move down',
                        onClick: function () { handleMoveSubSpec(idx, 1); },
                        className: 'rounded px-1 text-[11px] text-[#64748B] hover:bg-[#EEF3FE] hover:text-[#0022AB] disabled:opacity-30'
                      }, '↓')
                    ),
                    onLinkSubSpec && h('button', {
                      type: 'button',
                      title: 'Unlink sub-spec',
                      onClick: function () { onLinkSubSpec(String(sub.id), '', 0); flashToast('Unlinked sub-spec'); },
                      className: 'opacity-0 group-hover:opacity-100 rounded px-1 text-[12px] text-[#94A3B8] hover:text-[#DC2626] transition-opacity'
                    }, '×')
                  )
                );
              })
            ),

            onCreateSubSpec && h('form', { onSubmit: handleQuickAddSubSpec, className: 'flex flex-wrap items-center gap-2' },
              h('input', {
                type: 'text',
                value: newSubTitle,
                onChange: function (e) { setNewSubTitle(e.target.value); },
                placeholder: tr('Add sub-spec title…', '输入子需求标题…'),
                className: 'h-[32px] flex-1 rounded-[9px] border border-[#DCE5F5] bg-[#F8FAFD] px-3 text-[12px] text-[#0F172A] placeholder:text-[#94A3B8] focus:border-[#0022AB] focus:bg-white outline-none'
              }),
              h('input', {
                type: 'text', list: 'korin-requesters', value: subRequester,
                'aria-label': tr('Sub-spec requester', '子需求提出人'),
                placeholder: tr('Requester (optional)', '提出人（选填）'),
                onChange: e => setSubRequester(e.target.value),
                className: 'h-8 w-36 rounded-[9px] border border-[#DCE5F5] bg-[#F8FAFD] px-3 text-[12px] outline-none focus:border-[#0022AB] focus:bg-white'
              }),
              h('button', {
                type: 'submit',
                disabled: !newSubTitle.trim(),
                className: 'h-[32px] rounded-full bg-[#0022AB] px-3.5 text-[11.5px] font-semibold text-white hover:bg-[#00187A] disabled:opacity-40 transition-colors'
              }, 'Add')
            )
          ),

          // Card 2: Progress / Decision / Note Timeline
          h('section', { className: 'rounded-[18px] border border-[#E4EAF5] bg-white p-6 shadow-[0_4px_20px_rgba(0,34,171,0.03)] space-y-4' },
            h('div', { className: 'flex items-center justify-between gap-2' },
              h('div', { className: 'flex items-center gap-2.5' },
                h('span', { className: 'h-4 w-1 rounded-full bg-[#B88655]' }),
                h('h2', { className: 'text-[14px] font-bold tracking-[-0.01em] text-[#0F172A]' }, 'Updates & Decisions'),
                h('span', { className: 'rounded-full bg-[#F1F5F9] px-2 py-0.5 text-[10.5px] font-semibold text-[#475569] tabular-nums' }, logs.length)
              ),
              !readOnly && h('span', { className: 'text-[11px] text-[#94A3B8]' }, 'Cmd+V paste image · Cmd+Enter to post')
            ),

            // Quick Composer
            !readOnly && h('div', { className: 'rounded-[12px] border border-[#DCE5F5] bg-[#F6F8FC] p-3 space-y-2.5' },
              h('div', { className: 'flex flex-wrap items-center justify-between gap-2' },
                h('div', { className: 'flex items-center gap-1.5' },
                  LOG_TYPES.map(function (t) {
                    var active = logType === t.id;
                    return h('button', {
                      key: t.id,
                      type: 'button',
                      onClick: function () { setLogType(t.id); },
                      className: 'rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition-all',
                      style: active
                        ? { backgroundColor: t.color, color: '#FFFFFF', borderColor: t.color }
                        : { backgroundColor: '#FFFFFF', color: '#475569', borderColor: '#DCE5F5' }
                    }, t.label || t.id);
                  })
                ),
                h('label', { className: 'inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#D4DFEE] bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#0022AB] hover:bg-[#E9EFFD]' },
                  h('span', null, '+ Attach'),
                  h('input', {
                    type: 'file',
                    multiple: true,
                    className: 'hidden',
                    onChange: function (e) { handleLogFileSelect(e.target.files); e.target.value = ''; }
                  })
                )
              ),
              h('textarea', {
                value: logInput,
                onChange: function (e) { setLogInput(e.target.value); },
                onPaste: handleLogPaste,
                onKeyDown: function (e) { if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') { e.preventDefault(); handleAddLog(); } },
                rows: 3,
                placeholder: logType === '卡点'
                  ? 'Describe blocker & owner (will sync to top blocker banner)...'
                  : 'Add progress update, decision, UAT feedback, or paste screenshots...',
                className: 'w-full rounded-[10px] border border-[#DCE5F5] bg-white px-3.5 py-2.5 text-[12.5px] leading-relaxed text-[#0F172A] placeholder:text-[#94A3B8] outline-none resize-y'
              }),

              // Pending attachments in composer
              logAttachments.length > 0 && h('div', { className: 'flex flex-wrap gap-2' },
                logAttachments.map(function (att, idx) {
                  return h('div', { key: att.id || idx, className: 'flex items-center gap-1.5 rounded-[8px] border border-[#DCE5F5] bg-white px-2 py-1 text-[11px]' },
                    isImageFile(att) && h('img', { src: att.dataUrl, alt: att.name, className: 'h-6 w-6 rounded object-cover' }),
                    h('span', { className: 'max-w-[140px] truncate text-[#334155]' }, att.name),
                    h('button', {
                      type: 'button',
                      onClick: function () { setLogAttachments(function (prev) { return prev.filter(function (_, i) { return i !== idx; }); }); },
                      className: 'text-[#94A3B8] hover:text-[#DC2626] font-bold'
                    }, '×')
                  );
                })
              ),

              (logInput.trim() || logAttachments.length > 0) && h('div', { className: 'flex justify-end animate-fadeIn' },
                h('button', {
                  type: 'button',
                  onClick: handleAddLog,
                  className: 'rounded-full bg-[#0022AB] px-4 py-1.5 text-[12px] font-semibold text-white hover:bg-[#00187A] shadow-[0_3px_10px_rgba(0,34,171,0.2)] transition-all'
                }, 'Post Note')
              )
            ),

            // Timeline List
            logs.length === 0
              ? h('div', { className: 'rounded-[10px] border border-dashed border-[#D4DFEE] py-8 text-center text-[12px] text-[#94A3B8]' }, 'No updates yet. Post a note or decision above.')
              : h('div', { className: 'space-y-2.5' },
                  logs.map(function (entry, idx) {
                    var lt = getLogTypeStyle(entry.type || '进展');
                    var entryAtts = Array.isArray(entry.attachments) ? entry.attachments : [];
                    return h('article', { key: entry.id || idx, className: 'group relative rounded-[11px] border border-[#E7EDF6] bg-[#FBFCFE] p-3 hover:border-[#CBD6EA] transition-colors' },
                      h('div', { className: 'mb-1.5 flex items-center justify-between gap-2' },
                        h('div', { className: 'flex items-center gap-2' },
                          h('span', {
                            className: 'rounded-full border px-2 py-0.5 text-[10.5px] font-semibold',
                            style: { backgroundColor: lt.bg, color: lt.color, borderColor: lt.border }
                          }, lt.label || lt.id),
                          h('span', { className: 'text-[11px] text-[#64748B] tabular-nums' }, entry.date || '')
                        ),
                        !readOnly && h('button', {
                          type: 'button',
                          onClick: function () { handleDeleteLog(idx); },
                          className: 'opacity-0 group-hover:opacity-100 text-[11px] text-[#94A3B8] hover:text-[#DC2626] transition-opacity'
                        }, 'Delete')
                      ),
                      h('div', { className: 'whitespace-pre-wrap text-[12.5px] leading-[1.65] text-[#1E293B]' }, entry.log || ''),
                      entryAtts.length > 0 && h('div', { className: 'mt-2 flex flex-wrap gap-2' },
                        entryAtts.map(function (att, aIdx) {
                          return isImageFile(att)
                            ? h('button', {
                                key: att.id || aIdx,
                                type: 'button',
                                onClick: function () { onPreviewFile(att); },
                                className: 'overflow-hidden rounded-[8px] border border-[#DCE5F5] hover:border-[#0022AB] transition-colors'
                              }, h('img', { src: att.dataUrl || att.url, alt: att.name, className: 'h-16 w-24 object-cover block' }))
                            : h('button', {
                                key: att.id || aIdx,
                                type: 'button',
                                onClick: function () { onPreviewFile(att); },
                                className: 'inline-flex items-center gap-1.5 rounded-[8px] border border-[#DCE5F5] bg-white px-2.5 py-1 text-[11px] font-medium text-[#0022AB] hover:bg-[#E9EFFD]'
                              }, '📎 ' + (att.name || 'Attachment'));
                        })
                      )
                    );
                  })
                )
          )
        ),

        // RIGHT SIDEBAR: Spec Info + Materials
        h('aside', { className: 'space-y-5 min-w-0' },
          // Card A: Spec Info
          h('section', { className: 'rounded-[18px] border border-[#E4EAF5] bg-white p-6 shadow-[0_4px_20px_rgba(0,34,171,0.03)]' },
            h('div', { className: 'mb-5 flex items-center justify-between gap-2' },
              h('div', { className: 'flex items-center gap-2.5' },
                h('span', { className: 'h-4 w-1 rounded-full bg-[#0022AB]' }),
                h('h2', { className: 'text-[14px] font-bold tracking-[-0.01em] text-[#0F172A]' }, 'Spec Details')
              ),
              h('div', { className: 'flex items-center gap-1.5' },
                onAiMatchMeta && h('button', {
                  type: 'button',
                  disabled: aiMatching,
                  onClick: handleRunAiMatch,
                  className: 'rounded-full border border-[#0022AB]/25 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0022AB] hover:bg-[#EEF3FE] disabled:opacity-50 transition-colors'
                }, aiMatching ? 'Matching...' : '✨ AI Match'),
                !readOnly && h('button', {
                  type: 'button',
                  onClick: function () {
                    if (editingInfo) {
                      handleSaveVersion();
                      saveFieldPatch({
                        wecom_quarter: quarterInput.trim(),
                        wecom_remark: remarkText.trim()
                      }, {
                        special: milestoneInput.trim()
                      }, 'Spec details saved');
                      setEditingInfo(false);
                    } else {
                      setEditingInfo(true);
                    }
                  },
                  className: 'rounded-full px-3 py-1 text-[11.5px] font-semibold transition-colors ' +
                    (editingInfo
                      ? 'bg-[#0022AB] text-white hover:bg-[#00187A]'
                      : 'bg-[#EEF3FE] text-[#0022AB] hover:bg-[#DFE8FD]')
                }, editingInfo ? 'Done' : 'Edit')
              )
            ),

            // AI Match Banner
            aiSuggestion && h('div', { className: 'mb-5 rounded-[14px] border border-[#C7D7FE] bg-[#F2F6FE] p-3.5 space-y-2.5 animate-fadeIn' },
              h('div', { className: 'flex items-center justify-between gap-2' },
                h('span', { className: 'text-[11.5px] font-bold text-[#0022AB]' }, '✨ AI Classification'),
                h('span', { className: 'text-[10px] text-[#64748B]' }, aiSuggestion.engine === 'local-rules' ? 'Local Rules' : aiSuggestion.engine)
              ),
              h('div', { className: 'space-y-1.5 text-[11.5px]' },
                h('div', { className: 'flex flex-wrap items-center gap-1.5' },
                  h('span', { className: 'text-[#64748B]' }, 'Modules:'),
                  (aiSuggestion.modules && aiSuggestion.modules.length)
                    ? aiSuggestion.modules.map(function (m) {
                        return h('span', { key: m, className: 'rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-[#0022AB] border border-[#D4DFEE]' }, m);
                      })
                    : h('span', { className: 'text-[#94A3B8]' }, 'No match')
                ),
                h('div', { className: 'flex flex-wrap items-center gap-1.5' },
                  h('span', { className: 'text-[#64748B]' }, 'Milestone:'),
                  h('span', { className: 'font-semibold text-[#0F172A]' }, aiSuggestion.milestone || 'No match')
                ),
                aiSuggestion.reason && h('div', { className: 'text-[11px] text-[#475569] leading-relaxed' }, 'Reason: ' + aiSuggestion.reason)
              ),
              h('div', { className: 'flex items-center justify-end gap-2 pt-0.5' },
                h('button', {
                  type: 'button',
                  onClick: function () { setAiSuggestion(null); },
                  className: 'rounded-full px-2.5 py-1 text-[11px] text-[#64748B] hover:text-[#0F172A]'
                }, 'Dismiss'),
                h('button', {
                  type: 'button',
                  onClick: handleApplyAiSuggestion,
                  className: 'rounded-full bg-[#0022AB] px-3.5 py-1 text-[11px] font-semibold text-white hover:bg-[#00187A]'
                }, 'Apply')
              )
            ),

            // 默认只读展示态（呼吸感、松弛感）
            !editingInfo
              ? h('div', { className: 'space-y-6' },
                  // 高亮双时间卡（起点：需求下发 + 终点：上线时间）+ 中间阶段三节点（DEV / SIT / UAT）
                  h('div', { className: 'space-y-2.5' },
                    h('div', { className: 'grid grid-cols-2 gap-3' },
                      h('div', { className: 'rounded-[14px] bg-[#F5F8FE] px-4 py-3.5' },
                        h('div', { className: 'text-[11px] font-medium text-[#64748B]' }, tr('Dispatch Date', '需求下发时间')),
                        h('div', { className: 'mt-1.5 text-[14.5px] font-bold tabular-nums ' + (dispatchDate ? 'text-[#0F172A]' : 'text-[#94A3B8]') }, dispatchDate || tr('TBD', '待定'))
                      ),
                      h('div', { className: 'rounded-[14px] bg-[#F0F5FF] px-4 py-3.5' },
                        h('div', { className: 'text-[11px] font-medium text-[#0022AB]/80' }, tr('Release Date', '上线时间')),
                        h('div', { className: 'mt-1.5 text-[14.5px] font-bold text-[#0022AB] tabular-nums' }, releaseDate || tr('TBD', '待定'))
                      )
                    ),
                    h('div', { className: 'grid grid-cols-3 gap-2' },
                      h('div', { className: 'rounded-[11px] border border-[#EEF2F8] bg-[#FAFBFD] px-2.5 py-2' },
                        h('div', { className: 'text-[10.5px] font-medium text-[#64748B]' }, tr('DEV', 'DEV 时间')),
                        h('div', { className: 'mt-1 text-[12px] font-semibold tabular-nums ' + (devDate ? 'text-[#0F172A]' : 'text-[#94A3B8]') }, devDate || tr('TBD', '待定'))
                      ),
                      h('div', { className: 'rounded-[11px] border border-[#EEF2F8] bg-[#FAFBFD] px-2.5 py-2' },
                        h('div', { className: 'text-[10.5px] font-medium text-[#64748B]' }, tr('SIT', 'SIT 时间')),
                        h('div', { className: 'mt-1 text-[12px] font-semibold tabular-nums ' + (sitDate ? 'text-[#B45309]' : 'text-[#94A3B8]') }, sitDate || tr('TBD', '待定'))
                      ),
                      h('div', { className: 'rounded-[11px] border border-[#EEF2F8] bg-[#FAFBFD] px-2.5 py-2' },
                        h('div', { className: 'text-[10.5px] font-medium text-[#64748B]' }, tr('UAT', '验收时间')),
                        h('div', { className: 'mt-1 text-[12px] font-semibold tabular-nums ' + (acceptanceDate ? 'text-[#0F766E]' : 'text-[#94A3B8]') }, acceptanceDate || tr('TBD', '待定'))
                      )
                    )
                  ),

                  // 舒展双列属性区
                  h('div', { className: 'grid grid-cols-2 gap-x-5 gap-y-5' },
                    h('div', null,
                      h('div', { className: 'text-[11px] text-[#94A3B8]' }, 'Status'),
                      h('div', { className: 'mt-1.5' },
                        h('span', {
                          className: 'inline-flex rounded-full border px-3 py-0.5 text-[11.5px] font-semibold',
                          style: { backgroundColor: stStyle.bg, color: stStyle.color, borderColor: stStyle.border }
                        }, (window.KorinLabels ? window.KorinLabels.status(status) : status))
                      )
                    ),
                    h('div', null,
                      h('div', { className: 'text-[11px] text-[#94A3B8]' }, 'Priority'),
                      h('div', { className: 'mt-1.5' },
                        h('span', {
                          className: 'inline-flex rounded-full px-3 py-0.5 text-[11.5px] font-bold',
                          style: priority === 'P0'
                            ? { backgroundColor: '#FEE2E2', color: '#B91C1C' }
                            : priority === 'P1'
                              ? { backgroundColor: '#F7EFE6', color: '#9A632C' }
                              : { backgroundColor: '#E9EFFD', color: '#0022AB' }
                        }, priority)
                      )
                    ),
                    h('div', null,
                      h('div', { className: 'text-[11px] text-[#94A3B8]' }, 'System'),
                      h('div', { className: 'mt-1 text-[13px] font-medium text-[#0F172A]' }, (window.KorinLabels ? window.KorinLabels.system(system) : system))
                    ),
                    h('div', null,
                      h('div', { className: 'text-[11px] text-[#94A3B8]' }, 'Quarter'),
                      h('div', { className: 'mt-1 text-[13px] font-medium text-[#334155] tabular-nums' }, effectiveQuarter || '—')
                    ),
                    h('div', null,
                      h('div', { className: 'text-[11px] text-[#94A3B8]' }, 'Version'),
                      h('div', { className: 'mt-1.5' },
                        versionInput
                          ? h('span', { className: 'inline-flex rounded-full bg-[#EEF3FE] px-3 py-0.5 text-[11.5px] font-bold text-[#0022AB] tabular-nums' }, versionInput)
                          : h('span', { className: 'text-[12.5px] text-[#94A3B8]' }, 'Unscheduled')
                      )
                    ),
                    h('div', null,
                      h('div', { className: 'text-[11px] text-[#94A3B8]' }, 'Milestone'),
                      h('div', { className: 'mt-1 text-[12.5px] font-medium text-[#334155] leading-relaxed' }, milestoneInput || '—')
                    )
                  ),

                  // 产品模块区
                  h('div', { className: 'border-t border-[#F0F3F9] pt-5' },
                    h('div', { className: 'mb-2.5 text-[11px] text-[#94A3B8]' }, 'Modules'),
                    h('div', { className: 'flex flex-wrap gap-2' },
                      modules.length === 0
                        ? h('span', { className: 'text-[12px] text-[#94A3B8]' }, 'None')
                        : modules.map(function (mod) {
                            return h('span', { key: mod, className: 'inline-flex rounded-full border border-[#E2E8F4] bg-[#F7F9FD] px-3 py-1 text-[11.5px] font-medium text-[#334155]' }, mod);
                          })
                    )
                  ),

                  // 关联业务方
                  h('div', { className: 'border-t border-[#F0F3F9] pt-5' },
                    h('div', { className: 'mb-2.5 text-[11px] text-[#94A3B8]' }, 'Stakeholders'),
                    h('div', { className: 'flex flex-wrap gap-2' },
                      businessSides.length === 0
                        ? h('span', { className: 'text-[12px] text-[#94A3B8]' }, 'Not set')
                        : businessSides.map(function (side) {
                            return h('span', { key: side, className: 'inline-flex items-center rounded-full border border-[#C7D7FE] bg-[#EEF3FE] px-2.5 py-0.5 text-[11.5px] font-semibold text-[#0022AB]' }, side);
                          })
                    )
                  ),

                  // 卡点备注
                  remarkText && h('div', { className: 'border-t border-[#F0F3F9] pt-5' },
                    h('div', { className: 'mb-2 text-[11px] font-semibold text-[#C2410C]' }, 'Blocker / Risk Note'),
                    h('div', { className: 'rounded-[12px] bg-[#FFF7ED] px-3.5 py-2.5 text-[12px] text-[#7C2D12] leading-relaxed' }, remarkText)
                  )
                )
              : h('div', { className: 'space-y-3' },
                  // Schedule Dates (Dispatch / Release + DEV / SIT / UAT)
                  h('div', { className: 'space-y-2 rounded-[12px] border border-[#E6ECF6] bg-[#FAFBFD] p-2.5' },
                    h('div', { className: 'grid grid-cols-2 gap-2' },
                      h('div', null,
                        h('label', { className: 'mb-1 block text-[10.5px] font-semibold text-[#64748B]' }, tr('Dispatch Date', '需求下发时间')),
                        h(window.KorinDateInput, {
                          value: dispatchDate,
                          placeholder: tr('TBD', '待定'),
                          onChange: function (val) { saveFieldPatch({ dispatch_date: val || '' }, {}, tr('Dispatch Date updated', '已更新需求下发时间')); },
                          className: 'h-[30px] w-full rounded-[8px] border border-[#D4DFEE] bg-white px-2 text-[11.5px]'
                        })
                      ),
                      h('div', null,
                        h('label', { className: 'mb-1 block text-[10.5px] font-semibold text-[#0022AB]' }, tr('Release Date', '上线时间')),
                        h(window.KorinDateInput, {
                          value: ownReleaseDate || releaseDate || '',
                          placeholder: tr('TBD', '待定'),
                          onChange: function (val) {
                            saveFieldPatch({ planned_launch_date: val || '', expected_launch_date: val || '' }, {}, tr('Release Date updated', '已更新上线时间'));
                          },
                          className: 'h-[30px] w-full rounded-[8px] border border-[#D4DFEE] bg-white px-2 text-[11.5px]'
                        })
                      )
                    ),
                    h('div', { className: 'grid grid-cols-3 gap-1.5' },
                      h('div', null,
                        h('label', { className: 'mb-1 block text-[10.5px] font-medium text-[#64748B]' }, tr('DEV', 'DEV 时间')),
                        h(window.KorinDateInput, {
                          value: devDate,
                          placeholder: tr('TBD', '待定'),
                          onChange: function (val) { saveFieldPatch({ dev_date: val || '' }, {}, tr('DEV Date updated', '已更新 DEV 时间')); },
                          className: 'h-[28px] w-full rounded-[8px] border border-[#D4DFEE] bg-white px-1.5 text-[11px]'
                        })
                      ),
                      h('div', null,
                        h('label', { className: 'mb-1 block text-[10.5px] font-medium text-[#64748B]' }, tr('SIT', 'SIT 时间')),
                        h(window.KorinDateInput, {
                          value: sitDate,
                          placeholder: tr('TBD', '待定'),
                          onChange: function (val) { saveFieldPatch({ sit_date: val || '' }, {}, tr('SIT Date updated', '已更新 SIT 时间')); },
                          className: 'h-[28px] w-full rounded-[8px] border border-[#D4DFEE] bg-white px-1.5 text-[11px]'
                        })
                      ),
                      h('div', null,
                        h('label', { className: 'mb-1 block text-[10.5px] font-medium text-[#64748B]' }, tr('UAT', '验收时间')),
                        h(window.KorinDateInput, {
                          value: ownAcceptanceDate || acceptanceDate || '',
                          placeholder: tr('TBD', '待定'),
                          onChange: function (val) {
                            var patch = { acceptance_date: val || '' };
                            if (val) {
                              var q = deriveQuarterFromDate(val);
                              if (q) { patch.wecom_quarter = q; setQuarterInput(q); }
                            }
                            saveFieldPatch(patch, {}, tr('UAT Date updated', '已更新验收时间'));
                          },
                          className: 'h-[28px] w-full rounded-[8px] border border-[#D4DFEE] bg-white px-1.5 text-[11px]'
                        })
                      )
                    )
                  ),

                  // Status & Priority
                  h('div', { className: 'grid grid-cols-2 gap-2' },
                    h('div', null,
                      h('label', { className: 'mb-1 block text-[11px] font-medium text-[#64748B]' }, 'Status'),
                      h(window.KorinSelect, {
                        value: status,
                        options: STATUS_OPTIONS.map(function (opt) {
                          return { value: opt, label: (window.KorinLabels ? window.KorinLabels.status(opt) : opt), dot: getStatusPillStyle(opt).color };
                        }),
                        onChange: function (val) { saveFieldPatch({ status: val }, { status: val }, 'Status updated'); },
                        className: 'h-[30px] w-full rounded-[8px] border border-[#D4DFEE] bg-[#F8FAFD] px-2 text-[12px] font-semibold text-[#0F172A] outline-none cursor-pointer'
                      })
                    ),
                    h('div', null,
                      h('label', { className: 'mb-1 block text-[11px] font-medium text-[#64748B]' }, 'Priority'),
                      h(window.KorinSelect, {
                        value: priority,
                        options: PRIORITY_OPTIONS.map(function (p) { return { value: p, label: p }; }),
                        onChange: function (val) { saveFieldPatch({ priority: val }, {}, 'Priority updated'); },
                        className: 'h-[30px] w-full rounded-[8px] border border-[#D4DFEE] bg-[#F8FAFD] px-2 text-[12px] font-semibold text-[#0F172A] outline-none cursor-pointer'
                      })
                    )
                  ),

                  // System & Quarter
                  h('div', { className: 'grid grid-cols-2 gap-2' },
                    h('div', null,
                      h('label', { className: 'mb-1 block text-[11px] font-medium text-[#64748B]' }, 'System'),
                      h(window.KorinSelect, {
                        value: system,
                        options: getSystemOptionsList().map(function (s) { return { value: s, label: (window.KorinLabels ? window.KorinLabels.system(s) : s) }; }),
                        onChange: function (val) { saveFieldPatch({ system: val }, { tags: val }, 'System updated'); },
                        className: 'h-[30px] w-full rounded-[8px] border border-[#D4DFEE] bg-[#F8FAFD] px-2 text-[12px] font-semibold text-[#0F172A] outline-none cursor-pointer'
                      })
                    ),
                    h('div', null,
                      h('label', { className: 'mb-1 block text-[11px] font-medium text-[#64748B]' }, 'Quarter' + (derivedQuarter ? ' (from UAT)' : '')),
                      h('input', {
                        type: 'text',
                        value: derivedQuarter || quarterInput,
                        placeholder: 'e.g. 2026-Q4',
                        onChange: function (e) { setQuarterInput(e.target.value); },
                        onBlur: function () { saveFieldPatch({ wecom_quarter: normalizeQuarterFormat(quarterInput) }, {}, 'Quarter updated'); },
                        className: 'h-[30px] w-full rounded-[8px] border border-[#D4DFEE] bg-[#F8FAFD] px-2.5 text-[12px] text-[#0F172A] outline-none tabular-nums'
                      })
                    )
                  ),

                  // Product Version
                  h('div', null,
                    h('label', { className: 'mb-1 block text-[11px] font-medium text-[#64748B]' }, 'Version'),
                    h('input', {
                      type: 'text',
                      list: 'lk-version-suggestions',
                      value: versionInput,
                      placeholder: 'e.g. V1.16.0 (empty = Backlog)',
                      onChange: function (e) { setVersionInput(e.target.value); },
                      onBlur: handleSaveVersion,
                      onKeyDown: function (e) { if (e.key === 'Enter') handleSaveVersion(); },
                      className: 'h-[30px] w-full rounded-[8px] border border-[#D4DFEE] bg-[#F8FAFD] px-2.5 text-[12px] font-semibold text-[#0022AB] outline-none'
                    }),
                    h('datalist', { id: 'lk-version-suggestions' },
                      versionSuggestions.map(function (v) { return h('option', { key: v, value: v }); })
                    )
                  ),

                  // Milestone
                  h('div', null,
                    h('div', { className: 'mb-1 flex items-center justify-between' },
                      h('label', { className: 'text-[11px] font-medium text-[#64748B]' }, 'Milestone'),
                      onOpenMetaDict && h('button', {
                        type: 'button',
                        onClick: onOpenMetaDict,
                        className: 'text-[10.5px] font-medium text-[#0022AB] hover:underline'
                      }, 'Manage')
                    ),
                    h(window.KorinSelect, {
                      value: milestoneInput,
                      options: [{ value: '', label: 'No Milestone' }].concat(
                        (milestoneSuggestions.indexOf(milestoneInput) < 0 && milestoneInput
                          ? [milestoneInput].concat(milestoneSuggestions)
                          : milestoneSuggestions
                        ).map(function (m) { return { value: m, label: m }; })
                      ),
                      onChange: function (nextVal) {
                        setMilestoneInput(nextVal);
                        saveFieldPatch({}, { special: nextVal }, 'Milestone updated');
                      },
                      className: 'h-[30px] w-full rounded-[8px] border border-[#D4DFEE] bg-[#F8FAFD] px-2 text-[12px] text-[#0F172A] outline-none cursor-pointer'
                    })
                  ),

                  // Product Modules
                  h('div', null,
                    h('label', { className: 'mb-1.5 block text-[11px] font-medium text-[#64748B]' }, 'Modules'),
                    h('div', { className: 'mb-1.5 flex flex-wrap gap-1.5' },
                      modules.length === 0
                        ? h('span', { className: 'text-[11px] text-[#94A3B8]' }, 'No modules selected')
                        : modules.map(function (mod) {
                            return h('span', { key: mod, className: 'inline-flex items-center gap-1 rounded-[7px] border border-[#DCE5F5] bg-[#F4F7FC] px-2 py-0.5 text-[11px] font-medium text-[#334155]' },
                              h('span', null, mod),
                              h('button', {
                                type: 'button',
                                onClick: function () { handleRemoveModule(mod); },
                                className: 'text-[#94A3B8] hover:text-[#DC2626] font-bold'
                              }, '×')
                            );
                          })
                    ),
                    h(window.KorinSelect, {
                      value: '',
                      placeholder: 'Add module...',
                      options: moduleOptions
                        .filter(function (opt) { return modules.indexOf(opt) < 0; })
                        .map(function (opt) { return { value: opt, label: opt }; }),
                      onChange: function (val) { if (val) handleSelectModule(val); },
                      className: 'h-[30px] w-full rounded-[8px] border border-[#D4DFEE] bg-[#F8FAFD] px-2 text-[11.5px] text-[#334155] outline-none cursor-pointer'
                    })
                  ),

                  // Stakeholders
                  h('div', null,
                    h('label', { className: 'mb-1.5 block text-[11px] font-medium text-[#64748B]' }, 'Stakeholders (notify on release)'),
                    h('div', { className: 'flex flex-wrap gap-1.5' },
                      getBusinessSideOptions().map(function (side) {
                        var active = businessSides.indexOf(side) >= 0;
                        return h('button', {
                          key: side,
                          type: 'button',
                          onClick: function () { handleToggleBusinessSide(side); },
                          className: 'rounded-full border px-2.5 py-1 text-[11px] font-semibold transition-all cursor-pointer ' +
                            (active
                              ? 'border-[#0022AB] bg-[#0022AB] text-white shadow-[0_2px_6px_rgba(0,34,171,0.2)]'
                              : 'border-[#DCE4F2] bg-[#F8FAFD] text-[#475569] hover:border-[#0022AB]/40 hover:text-[#0022AB]')
                        }, side);
                      })
                    )
                  ),

                  // Blocker / Risk Note
                  h('div', null,
                    h('label', { className: 'mb-1 block text-[11px] font-medium text-[#64748B]' }, 'Blocker / Risk Note'),
                    h('textarea', {
                      value: remarkText,
                      onChange: function (e) { setRemarkText(e.target.value); },
                      onBlur: function () { handleSaveRemark(remarkText); },
                      rows: 2,
                      placeholder: 'Optional. Highlighted in table & top banner when set.',
                      className: 'w-full rounded-[8px] border border-[#D4DFEE] bg-[#F8FAFD] px-2.5 py-1.5 text-[11.5px] text-[#0F172A] placeholder:text-[#94A3B8] outline-none resize-none'
                    })
                  )
                )
          ),

          // Card B: Related Links & Materials Hub
          h('section', { className: 'rounded-[18px] border border-[#E4EAF5] bg-white p-6 shadow-[0_4px_20px_rgba(0,34,171,0.03)] space-y-4' },
            h('div', { className: 'flex items-center justify-between gap-2' },
              h('div', { className: 'flex items-center gap-2.5' },
                h('span', { className: 'h-4 w-1 rounded-full bg-[#B88655]' }),
                h('h2', { className: 'text-[14px] font-bold tracking-[-0.01em] text-[#0F172A]' }, 'Links & Attachments')
              ),
              !readOnly && h('button', {
                type: 'button',
                onClick: function () { setAddingLink(!addingLink); },
                className: 'rounded-full bg-[#EEF3FE] px-3 py-1 text-[11.5px] font-semibold text-[#0022AB] hover:bg-[#DFE8FD]'
              }, addingLink ? 'Close' : '+ Add Link')
            ),

            // Add Link Form
            (addingLink && !readOnly) && h('form', { onSubmit: handleAddLink, className: 'rounded-[10px] border border-[#DCE5F5] bg-[#F6F8FC] p-2.5 space-y-2' },
              h('div', { className: 'flex gap-1.5' },
                h('select', {
                  value: linkType,
                  onChange: function (e) { setLinkType(e.target.value); },
                  className: 'h-[28px] rounded-[7px] border border-[#D4DFEE] bg-white px-2 text-[11.5px] font-semibold text-[#0022AB] outline-none'
                }, LINK_TYPES.map(function (t) { return h('option', { key: t, value: t }, t); })),
                h('input', {
                  type: 'text',
                  value: linkTitle,
                  onChange: function (e) { setLinkTitle(e.target.value); },
                  placeholder: 'Title (e.g. PRD / Prototype)',
                  className: 'h-[28px] flex-1 min-w-0 rounded-[7px] border border-[#D4DFEE] bg-white px-2 text-[11.5px] outline-none'
                })
              ),
              h('input', {
                type: 'text',
                value: linkUrl,
                onChange: function (e) { setLinkUrl(e.target.value); },
                placeholder: 'Paste Doc / Figma / WeCom URL...',
                className: 'h-[28px] w-full rounded-[7px] border border-[#D4DFEE] bg-white px-2 text-[11.5px] outline-none'
              }),
              h('div', { className: 'flex justify-end gap-1.5' },
                h('button', { type: 'button', onClick: function () { setAddingLink(false); }, className: 'px-2.5 py-1 text-[11px] text-[#64748B]' }, 'Cancel'),
                h('button', { type: 'submit', className: 'rounded-full bg-[#0022AB] px-3 py-1 text-[11px] font-semibold text-white hover:bg-[#00187A]' }, 'Save Link')
              )
            ),

            // Links List
            links.length > 0 && h('div', { className: 'space-y-1.5' },
              links.map(function (lnk) {
                return h('div', { key: lnk.id, className: 'group flex items-center justify-between gap-2 rounded-[9px] border border-[#E7EDF6] bg-[#F8FAFD] px-2.5 py-1.5 hover:border-[#0022AB]/30' },
                  h('a', {
                    href: lnk.url,
                    target: '_blank',
                    rel: 'noopener noreferrer',
                    className: 'flex min-w-0 flex-1 items-center gap-1.5 text-[11.5px] font-semibold text-[#0F172A] hover:text-[#0022AB]'
                  },
                    h('span', { className: 'shrink-0 rounded bg-[#E9EFFD] px-1.5 py-0.5 text-[10px] font-bold text-[#0022AB]' }, lnk.type || 'Link'),
                    h('span', { className: 'truncate' }, lnk.title)
                  ),
                  !readOnly && h('button', {
                    type: 'button',
                    onClick: function () { handleRemoveLink(lnk.id); },
                    className: 'shrink-0 opacity-0 group-hover:opacity-100 text-[11px] text-[#94A3B8] hover:text-[#DC2626]'
                  }, '×')
                );
              })
            ),

            // File Upload Dropzone
            !readOnly && h('label', {
              onDragOver: function (e) { e.preventDefault(); },
              onDrop: function (e) { e.preventDefault(); handleUploadMaterials(e.dataTransfer && e.dataTransfer.files); },
              className: 'flex cursor-pointer flex-col items-center justify-center rounded-[10px] border border-dashed border-[#CBD6EA] bg-[#F8FAFD] px-3 py-3 text-center hover:border-[#0022AB] hover:bg-[#F2F6FE] transition-colors'
            },
              h('span', { className: 'text-[11.5px] font-semibold text-[#0022AB]' }, '+ Upload or drop files'),
              h('span', { className: 'mt-0.5 text-[10.5px] text-[#64748B]' }, 'Images, PDF, Word, Excel, MD (≤8MB)'),
              h('input', {
                type: 'file',
                multiple: true,
                className: 'hidden',
                onChange: function (e) { handleUploadMaterials(e.target.files); e.target.value = ''; }
              })
            ),

            // Image Thumbnails Grid
            imageAttachments.length > 0 && h('div', { className: 'grid grid-cols-2 gap-2' },
              imageAttachments.map(function (img) {
                var realIdx = attachments.indexOf(img);
                return h('div', { key: img.id || realIdx, className: 'group relative overflow-hidden rounded-[9px] border border-[#DCE5F5] bg-[#F8FAFD]' },
                  h('button', {
                    type: 'button',
                    onClick: function () { onPreviewFile(img); },
                    className: 'block w-full'
                  },
                    h('img', { src: img.dataUrl || img.url, alt: img.name, className: 'h-20 w-full object-cover block' })
                  ),
                  h('div', { className: 'flex items-center justify-between gap-1 px-2 py-1 text-[10px] text-[#475569]' },
                    h('span', { className: 'truncate' }, img.name),
                    !readOnly && h('button', {
                      type: 'button',
                      onClick: function () { handleRemoveMaterial(realIdx); },
                      className: 'text-[#94A3B8] hover:text-[#DC2626] font-bold'
                    }, '×')
                  )
                );
              })
            ),

            // Document Files List
            fileAttachments.length > 0 && h('div', { className: 'space-y-1.5' },
              fileAttachments.map(function (file) {
                var realIdx = attachments.indexOf(file);
                return h('div', { key: file.id || realIdx, className: 'group flex items-center justify-between gap-2 rounded-[9px] border border-[#E7EDF6] bg-[#F8FAFD] px-2.5 py-1.5' },
                  h('button', {
                    type: 'button',
                    onClick: function () { onPreviewFile(file); },
                    className: 'flex min-w-0 flex-1 items-center gap-1.5 text-left text-[11.5px] font-medium text-[#1E293B] hover:text-[#0022AB]'
                  },
                    h('span', { className: 'shrink-0' }, '📄'),
                    h('span', { className: 'truncate' }, file.name),
                    file.size ? h('span', { className: 'shrink-0 text-[10px] text-[#94A3B8]' }, formatBytes(file.size)) : null
                  ),
                  !readOnly && h('button', {
                    type: 'button',
                    onClick: function () { handleRemoveMaterial(realIdx); },
                    className: 'shrink-0 opacity-0 group-hover:opacity-100 text-[11px] text-[#94A3B8] hover:text-[#DC2626]'
                  }, '×')
                );
              })
            )
          )
        )
      )
    );
  }

  window.DemandDetailView = DemandDetailView;
})();
