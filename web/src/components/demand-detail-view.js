(function () {
  var React = window.React;
  if (!React) return;
  var h = React.createElement;
  var useState = React.useState;
  var useEffect = React.useEffect;

  var STATUS_OPTIONS = ['规划中', '研发中', '测试中', '验收中', '已上线', '已取消'];
  var PRIORITY_OPTIONS = ['P0', 'P1', 'P2', 'P3'];
  var SYSTEM_OPTIONS = ['业务中台', '智链平台', '技术中台'];
  var BUSINESS_SIDE_OPTIONS = ['天眼', '控制塔', 'JusGo', 'Juslink 自营', '4PL', '大数据'];

  function splitBusinessSides(raw) {
    if (!raw) return [];
    var seen = {};
    var out = [];
    String(raw).split(/[,，、;；/]+/).forEach(function (part) {
      var s = part.trim();
      if (!s) return;
      var mapped = '';
      if (s.indexOf('天眼') === 0) mapped = '天眼';
      else if (s.indexOf('控制塔') === 0) mapped = '控制塔';
      else if (s.toLowerCase().indexOf('jusgo') === 0) mapped = 'JusGo';
      else if (s.indexOf('自营') >= 0 || s.toLowerCase().indexOf('juslink') === 0) mapped = 'Juslink 自营';
      else if (s.toUpperCase().indexOf('4PL') === 0) mapped = '4PL';
      else if (s.indexOf('大数据') >= 0) mapped = '大数据';
      if (mapped && !seen[mapped]) {
        seen[mapped] = true;
        out.push(mapped);
      }
    });
    return out;
  }
  var LOG_TYPES = [
    { id: '进展', bg: '#E9EFFD', color: '#0022AB', border: '#C7D7FE' },
    { id: '决策', bg: '#F3EEFF', color: '#5B21B6', border: '#DDD6FE' },
    { id: '卡点', bg: '#FFF7ED', color: '#C2410C', border: '#FED7AA' },
    { id: '验收', bg: '#DCFCE7', color: '#147A56', border: '#BBF7D0' }
  ];
  var LINK_TYPES = ['PRD', '原型', '企微文档', '接口', '其他'];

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
    if (raw.indexOf('研发') >= 0 || raw.indexOf('开发') >= 0 || raw.indexOf('处理') >= 0) return '研发中';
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
    if (status === '已取消') return { bg: '#F1F5F9', color: '#94A3B8', border: '#E2E8F0' };
    return { bg: '#F1F5F9', color: '#475569', border: '#E2E8F0' };
  }

  function getLogTypeStyle(typeId) {
    var found = LOG_TYPES.find(function (t) { return t.id === typeId; });
    return found || LOG_TYPES[0];
  }

  function DemandDetailView(props) {
    var item = props.item;
    var versionRecords = props.versionRecords || [];
    var versionSuggestions = props.versionSuggestions || [];
    var milestoneSuggestions = props.milestoneSuggestions || [];
    var moduleOptions = props.moduleOptions || [];
    var onAiMatchMeta = props.onAiMatchMeta || null;
    var onOpenMetaDict = props.onOpenMetaDict || null;
    var onBack = props.onBack || function () {};
    var onSaveItem = props.onSaveItem || function () {};
    var onDeleteItem = props.onDeleteItem || function () {};
    var onPreviewFile = props.onPreviewFile || function () {};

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
    var acceptanceDate = linkedVersionRec
      ? String(linkedVerFields.acceptance_date || linkedVerFields.dev_test_time || linkedVerFields.acceptance_time || '').slice(0, 10)
      : (versionInput ? String(fields.acceptance_date || '').slice(0, 10) : '');
    var releaseDate = linkedVersionRec
      ? String(linkedVerFields.planned_launch_time || linkedVersionRec.planned_launch_time || linkedVerFields.actual_launch_time || linkedVersionRec.actual_launch_time || '').slice(0, 10)
      : (versionInput ? String(fields.planned_launch_date || fields.expected_launch_date || '').slice(0, 10) : '');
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
      var today = new Date().toISOString().split('T')[0];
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
      saveFieldPatch({ business_side: joined }, {}, '关联业务方已更新');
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
          else setError('AI 未返回匹配结果');
        })
        .catch(function (err) {
          setError('AI 匹配失败：' + (err && err.message ? err.message : String(err)));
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
      }, '已采纳 AI 匹配结果');
      setAiSuggestion(null);
    }

    function handleSaveTitle() {
      var trimmed = title.trim();
      setEditingTitle(false);
      if (!trimmed || trimmed === item.title) {
        setTitle(item.title || '');
        return;
      }
      saveFieldPatch({}, { title: trimmed }, '标题已更新');
    }

    function handleSaveSpec() {
      setSpecDirty(false);
      var firstLine = specText.trim().split(/\r?\n/)[0] || item.current_log || '暂无进展记录';
      saveFieldPatch({ detail_spec: specText }, { current_log: firstLine }, '需求说明已保存');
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
      saveFieldPatch(patch, {}, '产品版本已保存');
    }

    function handleSelectModule(val) {
      var trimmed = String(val || '').trim();
      if (!trimmed) return;
      var nextMods = modules.indexOf(trimmed) >= 0 ? modules : modules.concat([trimmed]);
      var modStr = nextMods.join(', ');
      saveFieldPatch({ system_module: modStr, module: modStr }, {}, '已添加模块');
    }

    function handleRemoveModule(mod) {
      var nextMods = modules.filter(function (m) { return m !== mod; });
      var modStr = nextMods.join(', ');
      saveFieldPatch({ system_module: modStr, module: modStr }, {}, '已移除模块');
    }

    function handleSaveRemark(nextVal) {
      var val = String(nextVal !== undefined ? nextVal : remarkText).trim();
      setRemarkText(val);
      saveFieldPatch({ wecom_remark: val }, {}, val ? '卡点备注已更新' : '已清空卡点备注');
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
          }, '已添加 ' + newFiles.length + ' 份资料附件');
        })
        .catch(function (err) {
          setError(err && err.message ? err.message : String(err));
        });
    }

    function handleRemoveMaterial(idx) {
      commitPatch(function (cur) {
        var existing = Array.isArray(cur.attachments) ? cur.attachments : [];
        return Object.assign({}, cur, { attachments: existing.filter(function (_, i) { return i !== idx; }) });
      }, '已删除附件');
    }

    // Links management
    function handleAddLink(e) {
      if (e && e.preventDefault) e.preventDefault();
      var url = linkUrl.trim();
      if (!url) {
        setError('请填写资料链接地址');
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
      }, '已添加关联资料链接');
      setLinkTitle('');
      setLinkUrl('');
      setAddingLink(false);
      setError('');
    }

    function handleRemoveLink(id) {
      commitPatch(function (cur) {
        var existing = Array.isArray(cur.links) ? cur.links : [];
        return Object.assign({}, cur, { links: existing.filter(function (l) { return l.id !== id; }) });
      }, '已移除链接');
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
        log: text || '（补充资料附件）',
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
      }, '已补充' + logType + '记录');
      setLogInput('');
      setLogAttachments([]);
    }

    function handleDeleteLog(idx) {
      commitPatch(function (cur) {
        var existing = Array.isArray(cur.logs) ? cur.logs : [];
        return Object.assign({}, cur, { logs: existing.filter(function (_, i) { return i !== idx; }) });
      }, '已删除该条记录');
    }

    var imageAttachments = attachments.filter(isImageFile);
    var fileAttachments = attachments.filter(function (f) { return !isImageFile(f); });

    return h('div', { className: 'mx-auto mt-5 w-full max-w-[1440px] px-5 pb-14 animate-fadeIn space-y-5' },
      // 1. 极简清爽无底色顶部（拉开返回按钮、标题与下方卡片的呼吸间距）
      h('header', { className: 'space-y-4' },
        // 第一行：返回按钮 + 删除
        h('div', { className: 'flex flex-wrap items-center justify-between gap-2' },
          h('button', {
            type: 'button',
            onClick: onBack,
            className: 'inline-flex h-[26px] items-center gap-1 rounded-full border border-[#DCE4F2] bg-white px-2.5 text-[11.5px] font-medium text-[#334155] hover:border-[#0022AB]/40 hover:text-[#0022AB] transition-colors'
          }, '← 返回列表'),
          h('div', { className: 'flex items-center gap-2.5' },
            toast && h('span', { className: 'rounded-full bg-[#DCFCE7] px-2.5 py-0.5 text-[11px] font-semibold text-[#147A56]' }, toast),
            h('button', {
              type: 'button',
              onClick: function () { onDeleteItem(item); },
              className: 'rounded-full px-2 py-0.5 text-[11px] font-medium text-[#94A3B8] hover:bg-[#FEF2F2] hover:text-[#DC2626] transition-colors'
            }, '删除')
          )
        ),

        // 第二行：纯粹标题 + 右侧更新时间
        h('div', { className: 'flex flex-wrap items-baseline justify-between gap-3' },
          h('div', { className: 'min-w-0 flex-1' },
            editingTitle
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
                  onClick: function () { setEditingTitle(true); },
                  title: '点击直接编辑标题',
                  className: 'cursor-text text-[21px] font-bold leading-snug tracking-[-0.025em] text-[#0F172A] hover:text-[#0022AB] transition-colors sm:text-[23px]'
                }, item.title || '未命名需求')
          ),
          h('span', { className: 'shrink-0 text-[11.5px] text-[#94A3B8] tabular-nums' }, '更新于 ' + (item.updated_at || '-'))
        )
      ),

      // Error Alert
      error && h('div', { className: 'rounded-[10px] border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2 text-[12px] font-medium text-[#B91C1C]' }, error),

      // Blocker Banner (when present)
      remarkText && h('div', { className: 'flex flex-wrap items-center justify-between gap-2 rounded-[12px] border border-[#FED7AA] bg-[#FFF7ED] px-4 py-2.5 shadow-[0_2px_8px_rgba(194,65,12,0.06)]' },
        h('div', { className: 'flex items-start gap-2 min-w-0 flex-1' },
          h('span', { className: 'mt-0.5 shrink-0 rounded-full bg-[#C2410C] px-2 py-0.5 text-[10px] font-bold text-white' }, '卡点 / 风险'),
          h('p', { className: 'text-[12.5px] font-medium text-[#7C2D12] leading-relaxed' }, remarkText)
        ),
        h('button', {
          type: 'button',
          onClick: function () { handleSaveRemark(''); },
          className: 'shrink-0 rounded-full border border-[#FDBA74] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#C2410C] hover:bg-[#FFEDD5]'
        }, '标记已解决')
      ),

      // 2. Main 2-Column Layout（拉大栏间距与右侧呼吸感）
      h('div', { className: 'grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_360px] items-start pt-1' },
        // LEFT COLUMN: Spec + Progress/Decision Log Stream
        h('div', { className: 'space-y-5 min-w-0' },
          // Card 1: Spec & Details
          h('section', { className: 'rounded-[18px] border border-[#E4EAF5] bg-white p-6 shadow-[0_4px_20px_rgba(0,34,171,0.03)] space-y-3.5' },
            h('div', { className: 'flex flex-wrap items-center justify-between gap-2' },
              h('div', { className: 'flex items-center gap-2.5' },
                h('span', { className: 'h-4 w-1 rounded-full bg-[#0022AB]' }),
                h('h2', { className: 'text-[14px] font-bold tracking-[-0.01em] text-[#0F172A]' }, '需求背景与补充说明')
              ),
              h('button', {
                type: 'button',
                onClick: handleInsertTemplate,
                className: 'rounded-full border border-[#D4DFEE] bg-[#F6F8FC] px-3 py-1 text-[11.5px] font-semibold text-[#0022AB] hover:bg-[#E9EFFD] transition-colors'
              }, '+ 插入目标/验收模板')
            ),
            h('textarea', {
              value: specText,
              onChange: function (e) { setSpecText(e.target.value); setSpecDirty(true); },
              rows: 3,
              placeholder: '随时在这里补充需求背景、业务规则、范围边界（Non-Goals）、验收标准或会议结论...',
              className: 'w-full rounded-[10px] border border-[#E3EAF5] bg-[#F8FAFD] px-3.5 py-2.5 text-[12.5px] leading-relaxed text-[#1E293B] placeholder:text-[#94A3B8] focus:bg-white outline-none resize-y'
            }),
            specDirty && h('div', { className: 'flex items-center justify-between gap-2 pt-0.5 animate-fadeIn' },
              h('span', { className: 'text-[11px] text-[#64748B]' }, '有未保存的修改'),
              h('button', {
                type: 'button',
                onClick: handleSaveSpec,
                className: 'rounded-full bg-[#0022AB] px-4 py-1.5 text-[12px] font-semibold text-white hover:bg-[#00187A] shadow-[0_3px_10px_rgba(0,34,171,0.2)] transition-all'
              }, '保存修改')
            )
          ),

          // Card 2: Progress / Decision / Note Timeline
          h('section', { className: 'rounded-[18px] border border-[#E4EAF5] bg-white p-6 shadow-[0_4px_20px_rgba(0,34,171,0.03)] space-y-4' },
            h('div', { className: 'flex items-center justify-between gap-2' },
              h('div', { className: 'flex items-center gap-2.5' },
                h('span', { className: 'h-4 w-1 rounded-full bg-[#B88655]' }),
                h('h2', { className: 'text-[14px] font-bold tracking-[-0.01em] text-[#0F172A]' }, '补充信息 · 进展与决策记录'),
                h('span', { className: 'rounded-full bg-[#F1F5F9] px-2 py-0.5 text-[10.5px] font-semibold text-[#475569] tabular-nums' }, logs.length)
              ),
              h('span', { className: 'text-[11px] text-[#94A3B8]' }, '支持 Cmd+V 直接粘贴截图 · Cmd+Enter 快速发布')
            ),

            // Quick Composer
            h('div', { className: 'rounded-[12px] border border-[#DCE5F5] bg-[#F6F8FC] p-3 space-y-2.5' },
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
                    }, t.id);
                  })
                ),
                h('label', { className: 'inline-flex cursor-pointer items-center gap-1 rounded-full border border-[#D4DFEE] bg-white px-2.5 py-0.5 text-[11px] font-medium text-[#0022AB] hover:bg-[#E9EFFD]' },
                  h('span', null, '+ 附图片/文件'),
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
                  ? '记录卡点原因与阻塞方（发布后将同步高亮到顶部卡点横幅）...'
                  : '补充沟通结论、评审决策、验收反馈或粘贴群聊文字/截图...',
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
                }, '发布记录')
              )
            ),

            // Timeline List
            logs.length === 0
              ? h('div', { className: 'rounded-[10px] border border-dashed border-[#D4DFEE] py-8 text-center text-[12px] text-[#94A3B8]' }, '暂无补充记录，可以在上方随时记一笔沟通结论或决策')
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
                          }, lt.id),
                          h('span', { className: 'text-[11px] text-[#64748B] tabular-nums' }, entry.date || '')
                        ),
                        h('button', {
                          type: 'button',
                          onClick: function () { handleDeleteLog(idx); },
                          className: 'opacity-0 group-hover:opacity-100 text-[11px] text-[#94A3B8] hover:text-[#DC2626] transition-opacity'
                        }, '删除')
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
                              }, '📎 ' + (att.name || '附件'));
                        })
                      )
                    );
                  })
                )
          )
        ),

        // RIGHT SIDEBAR: 需求信息 + 关联资料（大留白、松弛感布局）
        h('aside', { className: 'space-y-5 min-w-0' },
          // Card A: 需求信息（默认纯展示态，点击右上角「编辑」进入编辑态）
          h('section', { className: 'rounded-[18px] border border-[#E4EAF5] bg-white p-6 shadow-[0_4px_20px_rgba(0,34,171,0.03)]' },
            h('div', { className: 'mb-5 flex items-center justify-between gap-2' },
              h('div', { className: 'flex items-center gap-2.5' },
                h('span', { className: 'h-4 w-1 rounded-full bg-[#0022AB]' }),
                h('h2', { className: 'text-[14px] font-bold tracking-[-0.01em] text-[#0F172A]' }, '需求信息')
              ),
              h('div', { className: 'flex items-center gap-1.5' },
                onAiMatchMeta && h('button', {
                  type: 'button',
                  disabled: aiMatching,
                  onClick: handleRunAiMatch,
                  className: 'rounded-full border border-[#0022AB]/25 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0022AB] hover:bg-[#EEF3FE] disabled:opacity-50 transition-colors'
                }, aiMatching ? '匹配中...' : '✨ AI 匹配'),
                h('button', {
                  type: 'button',
                  onClick: function () {
                    if (editingInfo) {
                      handleSaveVersion();
                      saveFieldPatch({
                        wecom_quarter: quarterInput.trim(),
                        wecom_remark: remarkText.trim()
                      }, {
                        special: milestoneInput.trim()
                      }, '需求信息已保存');
                      setEditingInfo(false);
                    } else {
                      setEditingInfo(true);
                    }
                  },
                  className: 'rounded-full px-3 py-1 text-[11.5px] font-semibold transition-colors ' +
                    (editingInfo
                      ? 'bg-[#0022AB] text-white hover:bg-[#00187A]'
                      : 'bg-[#EEF3FE] text-[#0022AB] hover:bg-[#DFE8FD]')
                }, editingInfo ? '完成' : '编辑')
              )
            ),

            // AI 匹配推荐确认条
            aiSuggestion && h('div', { className: 'mb-5 rounded-[14px] border border-[#C7D7FE] bg-[#F2F6FE] p-3.5 space-y-2.5 animate-fadeIn' },
              h('div', { className: 'flex items-center justify-between gap-2' },
                h('span', { className: 'text-[11.5px] font-bold text-[#0022AB]' }, '✨ AI 归类建议'),
                h('span', { className: 'text-[10px] text-[#64748B]' }, aiSuggestion.engine === 'local-rules' ? '本地规则兜底' : aiSuggestion.engine)
              ),
              h('div', { className: 'space-y-1.5 text-[11.5px]' },
                h('div', { className: 'flex flex-wrap items-center gap-1.5' },
                  h('span', { className: 'text-[#64748B]' }, '模块：'),
                  (aiSuggestion.modules && aiSuggestion.modules.length)
                    ? aiSuggestion.modules.map(function (m) {
                        return h('span', { key: m, className: 'rounded-full bg-white px-2 py-0.5 text-[11px] font-semibold text-[#0022AB] border border-[#D4DFEE]' }, m);
                      })
                    : h('span', { className: 'text-[#94A3B8]' }, '无明确命中')
                ),
                h('div', { className: 'flex flex-wrap items-center gap-1.5' },
                  h('span', { className: 'text-[#64748B]' }, '里程碑：'),
                  h('span', { className: 'font-semibold text-[#0F172A]' }, aiSuggestion.milestone || '无明确命中')
                ),
                aiSuggestion.reason && h('div', { className: 'text-[11px] text-[#475569] leading-relaxed' }, '理由：' + aiSuggestion.reason)
              ),
              h('div', { className: 'flex items-center justify-end gap-2 pt-0.5' },
                h('button', {
                  type: 'button',
                  onClick: function () { setAiSuggestion(null); },
                  className: 'rounded-full px-2.5 py-1 text-[11px] text-[#64748B] hover:text-[#0F172A]'
                }, '忽略'),
                h('button', {
                  type: 'button',
                  onClick: handleApplyAiSuggestion,
                  className: 'rounded-full bg-[#0022AB] px-3.5 py-1 text-[11px] font-semibold text-white hover:bg-[#00187A]'
                }, '一键采纳')
              )
            ),

            // 默认只读展示态（呼吸感、松弛感）
            !editingInfo
              ? h('div', { className: 'space-y-6' },
                  // 高亮双时间卡（独立双块 + 舒展留白）
                  h('div', { className: 'grid grid-cols-2 gap-3' },
                    h('div', { className: 'rounded-[14px] bg-[#F5F8FE] px-4 py-3.5' },
                      h('div', { className: 'text-[11px] font-medium text-[#64748B]' }, '验收日'),
                      h('div', { className: 'mt-1.5 text-[14.5px] font-bold text-[#0F172A] tabular-nums' }, acceptanceDate || '待定')
                    ),
                    h('div', { className: 'rounded-[14px] bg-[#F0F5FF] px-4 py-3.5' },
                      h('div', { className: 'text-[11px] font-medium text-[#0022AB]/80' }, '上线日'),
                      h('div', { className: 'mt-1.5 text-[14.5px] font-bold text-[#0022AB] tabular-nums' }, releaseDate || '待定')
                    )
                  ),

                  // 舒展双列属性区（告别拥挤的收据清单）
                  h('div', { className: 'grid grid-cols-2 gap-x-5 gap-y-5' },
                    h('div', null,
                      h('div', { className: 'text-[11px] text-[#94A3B8]' }, '迭代状态'),
                      h('div', { className: 'mt-1.5' },
                        h('span', {
                          className: 'inline-flex rounded-full border px-3 py-0.5 text-[11.5px] font-semibold',
                          style: { backgroundColor: stStyle.bg, color: stStyle.color, borderColor: stStyle.border }
                        }, status)
                      )
                    ),
                    h('div', null,
                      h('div', { className: 'text-[11px] text-[#94A3B8]' }, '优先级'),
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
                      h('div', { className: 'text-[11px] text-[#94A3B8]' }, '所属系统'),
                      h('div', { className: 'mt-1 text-[13px] font-medium text-[#0F172A]' }, system)
                    ),
                    h('div', null,
                      h('div', { className: 'text-[11px] text-[#94A3B8]' }, '季度'),
                      h('div', { className: 'mt-1 text-[13px] font-medium text-[#334155] tabular-nums' }, effectiveQuarter || '—')
                    ),
                    h('div', null,
                      h('div', { className: 'text-[11px] text-[#94A3B8]' }, '产品版本'),
                      h('div', { className: 'mt-1.5' },
                        versionInput
                          ? h('span', { className: 'inline-flex rounded-full bg-[#EEF3FE] px-3 py-0.5 text-[11.5px] font-bold text-[#0022AB] tabular-nums' }, versionInput)
                          : h('span', { className: 'text-[12.5px] text-[#94A3B8]' }, '未排版本')
                      )
                    ),
                    h('div', null,
                      h('div', { className: 'text-[11px] text-[#94A3B8]' }, '所属里程碑'),
                      h('div', { className: 'mt-1 text-[12.5px] font-medium text-[#334155] leading-relaxed' }, milestoneInput || '—')
                    )
                  ),

                  // 产品模块区（独立留白区块）
                  h('div', { className: 'border-t border-[#F0F3F9] pt-5' },
                    h('div', { className: 'mb-2.5 text-[11px] text-[#94A3B8]' }, '产品模块'),
                    h('div', { className: 'flex flex-wrap gap-2' },
                      modules.length === 0
                        ? h('span', { className: 'text-[12px] text-[#94A3B8]' }, '未选择模块')
                        : modules.map(function (mod) {
                            return h('span', { key: mod, className: 'inline-flex rounded-full border border-[#E2E8F4] bg-[#F7F9FD] px-3 py-1 text-[11.5px] font-medium text-[#334155]' }, mod);
                          })
                    )
                  ),

                  // 关联业务方（选填，需通知的外部产品组）
                  h('div', { className: 'border-t border-[#F0F3F9] pt-5' },
                    h('div', { className: 'mb-2.5 text-[11px] text-[#94A3B8]' }, '关联业务方'),
                    h('div', { className: 'flex flex-wrap gap-2' },
                      businessSides.length === 0
                        ? h('span', { className: 'text-[12px] text-[#94A3B8]' }, '未设置')
                        : businessSides.map(function (side) {
                            return h('span', { key: side, className: 'inline-flex items-center rounded-full border border-[#C7D7FE] bg-[#EEF3FE] px-2.5 py-0.5 text-[11.5px] font-semibold text-[#0022AB]' }, side);
                          })
                    )
                  ),

                  // 卡点备注（有内容才出现）
                  remarkText && h('div', { className: 'border-t border-[#F0F3F9] pt-5' },
                    h('div', { className: 'mb-2 text-[11px] font-semibold text-[#C2410C]' }, '卡点 / 风险备注'),
                    h('div', { className: 'rounded-[12px] bg-[#FFF7ED] px-3.5 py-2.5 text-[12px] text-[#7C2D12] leading-relaxed' }, remarkText)
                  )
                )
              : h('div', { className: 'space-y-3' },
                  // Status & Priority
                  h('div', { className: 'grid grid-cols-2 gap-2' },
                    h('div', null,
                      h('label', { className: 'mb-1 block text-[11px] font-medium text-[#64748B]' }, '迭代状态'),
                      h('select', {
                        value: status,
                        onChange: function (e) { saveFieldPatch({ status: e.target.value }, { status: e.target.value }, '状态已更新'); },
                        className: 'h-[30px] w-full rounded-[8px] border border-[#D4DFEE] bg-[#F8FAFD] px-2 text-[12px] font-semibold text-[#0F172A] outline-none'
                      }, STATUS_OPTIONS.map(function (opt) { return h('option', { key: opt, value: opt }, opt); }))
                    ),
                    h('div', null,
                      h('label', { className: 'mb-1 block text-[11px] font-medium text-[#64748B]' }, '优先级'),
                      h('select', {
                        value: priority,
                        onChange: function (e) { saveFieldPatch({ priority: e.target.value }, {}, '优先级已更新'); },
                        className: 'h-[30px] w-full rounded-[8px] border border-[#D4DFEE] bg-[#F8FAFD] px-2 text-[12px] font-semibold text-[#0F172A] outline-none'
                      }, PRIORITY_OPTIONS.map(function (p) { return h('option', { key: p, value: p }, p); }))
                    )
                  ),

                  // System & Quarter
                  h('div', { className: 'grid grid-cols-2 gap-2' },
                    h('div', null,
                      h('label', { className: 'mb-1 block text-[11px] font-medium text-[#64748B]' }, '所属系统'),
                      h('select', {
                        value: system,
                        onChange: function (e) { saveFieldPatch({ system: e.target.value }, { tags: e.target.value }, '系统已更新'); },
                        className: 'h-[30px] w-full rounded-[8px] border border-[#D4DFEE] bg-[#F8FAFD] px-2 text-[12px] font-semibold text-[#0F172A] outline-none'
                      }, SYSTEM_OPTIONS.map(function (s) { return h('option', { key: s, value: s }, s); }))
                    ),
                    h('div', null,
                      h('label', { className: 'mb-1 block text-[11px] font-medium text-[#64748B]' }, '季度' + (derivedQuarter ? '（按验收日推算）' : '')),
                      h('input', {
                        type: 'text',
                        value: derivedQuarter || quarterInput,
                        placeholder: '如 2026-Q4',
                        onChange: function (e) { setQuarterInput(e.target.value); },
                        onBlur: function () { saveFieldPatch({ wecom_quarter: normalizeQuarterFormat(quarterInput) }, {}, '季度已更新'); },
                        className: 'h-[30px] w-full rounded-[8px] border border-[#D4DFEE] bg-[#F8FAFD] px-2.5 text-[12px] text-[#0F172A] outline-none tabular-nums'
                      })
                    )
                  ),

                  // Product Version
                  h('div', null,
                    h('label', { className: 'mb-1 block text-[11px] font-medium text-[#64748B]' }, '产品版本'),
                    h('input', {
                      type: 'text',
                      list: 'lk-version-suggestions',
                      value: versionInput,
                      placeholder: '如 V1.16.0（留空则归入需求池）',
                      onChange: function (e) { setVersionInput(e.target.value); },
                      onBlur: handleSaveVersion,
                      onKeyDown: function (e) { if (e.key === 'Enter') handleSaveVersion(); },
                      className: 'h-[30px] w-full rounded-[8px] border border-[#D4DFEE] bg-[#F8FAFD] px-2.5 text-[12px] font-semibold text-[#0022AB] outline-none'
                    }),
                    h('datalist', { id: 'lk-version-suggestions' },
                      versionSuggestions.map(function (v) { return h('option', { key: v, value: v }); })
                    )
                  ),

                  // Milestone（下拉选择，严格对齐里程碑字典）
                  h('div', null,
                    h('div', { className: 'mb-1 flex items-center justify-between' },
                      h('label', { className: 'text-[11px] font-medium text-[#64748B]' }, '所属里程碑'),
                      onOpenMetaDict && h('button', {
                        type: 'button',
                        onClick: onOpenMetaDict,
                        className: 'text-[10.5px] font-medium text-[#0022AB] hover:underline'
                      }, '管理字典')
                    ),
                    h('select', {
                      value: milestoneInput,
                      onChange: function (e) {
                        var nextVal = e.target.value;
                        setMilestoneInput(nextVal);
                        saveFieldPatch({}, { special: nextVal }, '里程碑已更新');
                      },
                      className: 'h-[30px] w-full rounded-[8px] border border-[#D4DFEE] bg-[#F8FAFD] px-2 text-[12px] text-[#0F172A] outline-none cursor-pointer'
                    },
                      h('option', { value: '' }, '未归属里程碑'),
                      (milestoneSuggestions.indexOf(milestoneInput) < 0 && milestoneInput
                        ? [milestoneInput].concat(milestoneSuggestions)
                        : milestoneSuggestions
                      ).map(function (m) { return h('option', { key: m, value: m }, m); })
                    )
                  ),

                  // Product Modules (仅选择，不可自由新增)
                  h('div', null,
                    h('label', { className: 'mb-1.5 block text-[11px] font-medium text-[#64748B]' }, '产品模块'),
                    h('div', { className: 'mb-1.5 flex flex-wrap gap-1.5' },
                      modules.length === 0
                        ? h('span', { className: 'text-[11px] text-[#94A3B8]' }, '未选择模块')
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
                    h('select', {
                      value: '',
                      onChange: function (e) { handleSelectModule(e.target.value); },
                      className: 'h-[30px] w-full rounded-[8px] border border-[#D4DFEE] bg-[#F8FAFD] px-2 text-[11.5px] text-[#334155] outline-none cursor-pointer'
                    },
                      h('option', { value: '' }, '选择产品模块...'),
                      moduleOptions
                        .filter(function (opt) { return modules.indexOf(opt) < 0; })
                        .map(function (opt) { return h('option', { key: opt, value: opt }, opt); })
                    )
                  ),

                  // 关联业务方（多选胶囊切换）
                  h('div', null,
                    h('label', { className: 'mb-1.5 block text-[11px] font-medium text-[#64748B]' }, '关联业务方（选填，可多选需通知产品组）'),
                    h('div', { className: 'flex flex-wrap gap-1.5' },
                      BUSINESS_SIDE_OPTIONS.map(function (side) {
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
                    h('label', { className: 'mb-1 block text-[11px] font-medium text-[#64748B]' }, '卡点 / 风险备注'),
                    h('textarea', {
                      value: remarkText,
                      onChange: function (e) { setRemarkText(e.target.value); },
                      onBlur: function () { handleSaveRemark(remarkText); },
                      rows: 2,
                      placeholder: '无卡点可留空；填写后将在表格和顶部高亮提醒',
                      className: 'w-full rounded-[8px] border border-[#D4DFEE] bg-[#F8FAFD] px-2.5 py-1.5 text-[11.5px] text-[#0F172A] placeholder:text-[#94A3B8] outline-none resize-none'
                    })
                  )
                )
          ),

          // Card B: Related Links & Materials Hub（同步拉大留白与呼吸感）
          h('section', { className: 'rounded-[18px] border border-[#E4EAF5] bg-white p-6 shadow-[0_4px_20px_rgba(0,34,171,0.03)] space-y-4' },
            h('div', { className: 'flex items-center justify-between gap-2' },
              h('div', { className: 'flex items-center gap-2.5' },
                h('span', { className: 'h-4 w-1 rounded-full bg-[#B88655]' }),
                h('h2', { className: 'text-[14px] font-bold tracking-[-0.01em] text-[#0F172A]' }, '关联资料与附件')
              ),
              h('button', {
                type: 'button',
                onClick: function () { setAddingLink(!addingLink); },
                className: 'rounded-full bg-[#EEF3FE] px-3 py-1 text-[11.5px] font-semibold text-[#0022AB] hover:bg-[#DFE8FD]'
              }, addingLink ? '收起' : '+ 挂链接')
            ),

            // Add Link Form
            addingLink && h('form', { onSubmit: handleAddLink, className: 'rounded-[10px] border border-[#DCE5F5] bg-[#F6F8FC] p-2.5 space-y-2' },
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
                  placeholder: '资料标题（如 PRD / 原型稿）',
                  className: 'h-[28px] flex-1 min-w-0 rounded-[7px] border border-[#D4DFEE] bg-white px-2 text-[11.5px] outline-none'
                })
              ),
              h('input', {
                type: 'text',
                value: linkUrl,
                onChange: function (e) { setLinkUrl(e.target.value); },
                placeholder: '粘贴文档 / Figma / 企微链接...',
                className: 'h-[28px] w-full rounded-[7px] border border-[#D4DFEE] bg-white px-2 text-[11.5px] outline-none'
              }),
              h('div', { className: 'flex justify-end gap-1.5' },
                h('button', { type: 'button', onClick: function () { setAddingLink(false); }, className: 'px-2.5 py-1 text-[11px] text-[#64748B]' }, '取消'),
                h('button', { type: 'submit', className: 'rounded-full bg-[#0022AB] px-3 py-1 text-[11px] font-semibold text-white hover:bg-[#00187A]' }, '保存链接')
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
                    h('span', { className: 'shrink-0 rounded bg-[#E9EFFD] px-1.5 py-0.5 text-[10px] font-bold text-[#0022AB]' }, lnk.type || '链接'),
                    h('span', { className: 'truncate' }, lnk.title)
                  ),
                  h('button', {
                    type: 'button',
                    onClick: function () { handleRemoveLink(lnk.id); },
                    className: 'shrink-0 opacity-0 group-hover:opacity-100 text-[11px] text-[#94A3B8] hover:text-[#DC2626]'
                  }, '×')
                );
              })
            ),

            // File Upload Dropzone
            h('label', {
              onDragOver: function (e) { e.preventDefault(); },
              onDrop: function (e) { e.preventDefault(); handleUploadMaterials(e.dataTransfer && e.dataTransfer.files); },
              className: 'flex cursor-pointer flex-col items-center justify-center rounded-[10px] border border-dashed border-[#CBD6EA] bg-[#F8FAFD] px-3 py-3 text-center hover:border-[#0022AB] hover:bg-[#F2F6FE] transition-colors'
            },
              h('span', { className: 'text-[11.5px] font-semibold text-[#0022AB]' }, '+ 上传或拖入资料附件'),
              h('span', { className: 'mt-0.5 text-[10.5px] text-[#64748B]' }, '支持截图、PDF、Word、Excel、MD（≤8MB）'),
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
                    h('button', {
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
                  h('button', {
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
