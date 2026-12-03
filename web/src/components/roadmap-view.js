(function () {
  var React = window.React;
  var ReactDOM = window.ReactDOM;
  if (!React || !ReactDOM) return;
  var h = React.createElement;
  var useState = React.useState;
  var useEffect = React.useEffect;
  var useMemo = React.useMemo;
  var useRef = React.useRef;

  var SYSTEM_FILTERS = [
    { key: '', label: 'All' },
    { key: '智链平台', label: 'IChain' },
    { key: '业务中台', label: 'Biz' },
    { key: '技术中台', label: 'Tech' }
  ];

  var SYSTEM_OPTIONS = ['智链平台', '业务中台', '技术中台', '通用'];

  var SYSTEM_BADGE_MAP = {
    '智链平台': { short: 'IChain', bg: '#EEF2FF', color: '#0022AB', border: '#C7D2FE' },
    '业务中台': { short: 'Biz', bg: '#F0FDF4', color: '#047857', border: '#A7F3D0' },
    '技术中台': { short: 'Tech', bg: '#FFF7ED', color: '#C2410C', border: '#FED7AA' },
    '通用': { short: 'General', bg: '#F1F5F9', color: '#475569', border: '#CBD5E1' }
  };

  function formatShortTime(iso) {
    if (!iso) return '';
    var d = new Date(iso);
    if (isNaN(d.getTime())) return '';
    var pad = function (n) { return n < 10 ? '0' + n : '' + n; };
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }

  function inferTitleFromHtml(html, fallbackName) {
    var s = String(html || '');
    var m1 = s.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
    if (m1) {
      var t1 = m1[1].replace(/<[^>]+>/g, '').trim();
      if (t1) return t1;
    }
    var m2 = s.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    if (m2) {
      var t2 = m2[1].replace(/<[^>]+>/g, '').trim();
      if (t2) return t2;
    }
    return String(fallbackName || '').replace(/\.(html?|HTML?)$/, '').trim();
  }

  function RoadmapModal(props) {
    var mode = props.mode; // 'create' | 'edit'
    var initial = props.initial || {};
    var onClose = props.onClose;
    var onSubmit = props.onSubmit;
    var onDelete = props.onDelete;

    var _importTab = useState(mode === 'edit' ? 'meta' : 'file');
    var importTab = _importTab[0], setImportTab = _importTab[1];

    var _title = useState(initial.title || '');
    var title = _title[0], setTitle = _title[1];

    var _system = useState(initial.system || '智链平台');
    var system = _system[0], setSystem = _system[1];

    var _year = useState(initial.year || String(new Date().getFullYear()));
    var year = _year[0], setYear = _year[1];

    var _summary = useState(initial.summary || '');
    var summary = _summary[0], setSummary = _summary[1];

    var _tagsText = useState(Array.isArray(initial.tags) ? initial.tags.join(', ') : '');
    var tagsText = _tagsText[0], setTagsText = _tagsText[1];

    var _sourcePath = useState(initial.sourcePath || '');
    var sourcePath = _sourcePath[0], setSourcePath = _sourcePath[1];

    var _htmlContent = useState('');
    var htmlContent = _htmlContent[0], setHtmlContent = _htmlContent[1];

    var _fileName = useState('');
    var fileName = _fileName[0], setFileName = _fileName[1];

    var _saving = useState(false);
    var saving = _saving[0], setSaving = _saving[1];

    var _error = useState('');
    var error = _error[0], setError = _error[1];

    var _confirmDel = useState(false);
    var confirmDel = _confirmDel[0], setConfirmDel = _confirmDel[1];

    var fileInputRef = useRef(null);

    useEffect(function () {
      var onKeyDown = function (e) {
        if (e.key === 'Escape') onClose();
      };
      window.addEventListener('keydown', onKeyDown);
      return function () { window.removeEventListener('keydown', onKeyDown); };
    }, [onClose]);

    var handleFilePick = function (file) {
      if (!file) return;
      if (!/\.html?$/i.test(file.name)) {
        setError('请选择 .html 或 .htm 格式的规划页面文件');
        return;
      }
      setError('');
      setFileName(file.name);
      var reader = new FileReader();
      reader.onload = function () {
        var text = String(reader.result || '');
        setHtmlContent(text);
        if (!title.trim()) {
          var inferred = inferTitleFromHtml(text, file.name);
          if (inferred) setTitle(inferred);
          var ym = (inferred || file.name).match(/20\d{2}/);
          if (ym) setYear(ym[0]);
        }
      };
      reader.onerror = function () {
        setError('读取本地文件失败，请重试');
      };
      reader.readAsText(file, 'utf-8');
    };

    var handleSubmit = function (e) {
      if (e && e.preventDefault) e.preventDefault();
      setError('');
      if (mode === 'create' && !htmlContent.trim() && !sourcePath.trim()) {
        setError(importTab === 'file' ? '请先选择一个本地 HTML 规划文件' : '请填写本地 HTML 文件的完整路径');
        return;
      }
      setSaving(true);
      Promise.resolve(onSubmit({
        id: initial.id,
        title: title.trim(),
        system: system,
        year: year.trim(),
        summary: summary.trim(),
        tags: tagsText,
        sourcePath: sourcePath.trim(),
        html: htmlContent
      })).then(function () {
        setSaving(false);
        onClose();
      }).catch(function (err) {
        setSaving(false);
        setError((err && err.message) || '保存失败');
      });
    };

    return ReactDOM.createPortal(
      h('div', {
        className: 'fixed inset-0 z-[1200] flex items-center justify-center p-4 pointer-events-auto',
        onClick: function (e) { if (e.target === e.currentTarget) onClose(); }
      },
        h('div', {
          className: 'w-full max-w-[600px] rounded-[22px] border border-[#E2E8F0] bg-white shadow-[0_24px_64px_rgba(15,23,42,0.16)] overflow-hidden'
        },
          // Header
          h('div', { className: 'flex items-center justify-between border-b border-[#F1F5F9] px-6 py-4' },
            h('div', null,
              h('h3', { className: 'text-[16px] font-semibold text-[#0F172A]' }, mode === 'create' ? '导入产品规划页' : '编辑规划信息'),
              h('p', { className: 'mt-0.5 text-[12px] text-[#64748B]' }, mode === 'create' ? '独立托管 HTML 规划文档，与需求明细完全解耦' : '修改规划名称、归属系统或重新上传/关联 HTML 文件')
            ),
            h('button', {
              type: 'button',
              onClick: onClose,
              className: 'flex h-8 w-8 items-center justify-center rounded-full text-[#64748B] hover:bg-[#F1F5F9] hover:text-[#0F172A]'
            }, '×')
          ),
          // Body
          h('form', { onSubmit: handleSubmit, className: 'px-6 py-5 space-y-4 max-h-[74vh] overflow-y-auto' },
            // Import source selector
            h('div', null,
              h('div', { className: 'inline-flex rounded-[10px] bg-[#F1F5F9] p-1 text-[12px]' },
                mode === 'edit' && h('button', {
                  type: 'button',
                  onClick: function () { setImportTab('meta'); },
                  className: 'rounded-[7px] px-3 py-1 font-medium transition ' + (importTab === 'meta' ? 'bg-white text-[#0F172A] shadow-sm' : 'text-[#64748B]')
                }, '基本信息'),
                h('button', {
                  type: 'button',
                  onClick: function () { setImportTab('file'); },
                  className: 'rounded-[7px] px-3 py-1 font-medium transition ' + (importTab === 'file' ? 'bg-white text-[#0F172A] shadow-sm' : 'text-[#64748B]')
                }, mode === 'create' ? '上传 HTML 文件' : '替换 HTML 文件'),
                h('button', {
                  type: 'button',
                  onClick: function () { setImportTab('path'); },
                  className: 'rounded-[7px] px-3 py-1 font-medium transition ' + (importTab === 'path' ? 'bg-white text-[#0F172A] shadow-sm' : 'text-[#64748B]')
                }, '关联本地路径（支持一键同步）')
              )
            ),

            // File dropzone
            importTab === 'file' && h('div', {
              onDragOver: function (e) { e.preventDefault(); },
              onDrop: function (e) {
                e.preventDefault();
                if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]) {
                  handleFilePick(e.dataTransfer.files[0]);
                }
              },
              onClick: function () { if (fileInputRef.current) fileInputRef.current.click(); },
              className: 'cursor-pointer rounded-[14px] border border-dashed border-[#CBD5E1] bg-[#F8FAFC] px-4 py-5 text-center transition hover:border-[#0022AB] hover:bg-[#F5F8FF]'
            },
              h('input', {
                ref: fileInputRef,
                type: 'file',
                accept: '.html,.htm',
                className: 'hidden',
                onChange: function (e) {
                  if (e.target.files && e.target.files[0]) handleFilePick(e.target.files[0]);
                }
              }),
              h('div', { className: 'text-[13px] font-medium text-[#0F172A]' },
                fileName ? ('已选择：' + fileName) : '点击选择或拖拽 .html 规划文件到此处'
              ),
              h('div', { className: 'mt-1 text-[11.5px] text-[#64748B]' },
                fileName ? '已读取内容，可直接保存托管' : '支持单文件交互式年度规划 / 架构图 / 排期甘特 HTML'
              )
            ),

            // Source path input
            importTab === 'path' && h('div', null,
              h('label', { className: 'block text-[12px] font-medium text-[#334155] mb-1.5' }, '本地 HTML 文件绝对路径'),
              h('input', {
                type: 'text',
                value: sourcePath,
                onChange: function (e) { setSourcePath(e.target.value); },
                placeholder: '/Users/.../某某 2027 年度规划.html',
                className: 'w-full rounded-[10px] border border-[#CBD5E1] bg-white px-3 py-2 text-[13px] text-[#0F172A] focus:border-[#0022AB] focus:outline-none'
              }),
              h('p', { className: 'mt-1 text-[11.5px] text-[#64748B]' }, '关联后，工作区里的规划 HTML 每次更新，在页面右上角点「同步源文件」即可立即刷新。')
            ),

            // Title & Year
            h('div', { className: 'grid grid-cols-12 gap-3' },
              h('div', { className: 'col-span-8' },
                h('label', { className: 'block text-[12px] font-medium text-[#334155] mb-1.5' }, '规划名称'),
                h('input', {
                  type: 'text',
                  value: title,
                  onChange: function (e) { setTitle(e.target.value); },
                  placeholder: '如：JusBuddy 2027 年度规划（留空自动识别）',
                  className: 'w-full rounded-[10px] border border-[#CBD5E1] bg-white px-3 py-2 text-[13px] text-[#0F172A] focus:border-[#0022AB] focus:outline-none'
                })
              ),
              h('div', { className: 'col-span-4' },
                h('label', { className: 'block text-[12px] font-medium text-[#334155] mb-1.5' }, '规划周期 / 年份'),
                h('input', {
                  type: 'text',
                  value: year,
                  onChange: function (e) { setYear(e.target.value); },
                  placeholder: '2027',
                  className: 'w-full rounded-[10px] border border-[#CBD5E1] bg-white px-3 py-2 text-[13px] text-[#0F172A] focus:border-[#0022AB] focus:outline-none'
                })
              )
            ),

            // System & Tags
            h('div', { className: 'grid grid-cols-12 gap-3' },
              h('div', { className: 'col-span-5' },
                h('label', { className: 'block text-[12px] font-medium text-[#334155] mb-1.5' }, '归属系统'),
                h('select', {
                  value: system,
                  onChange: function (e) { setSystem(e.target.value); },
                  className: 'w-full rounded-[10px] border border-[#CBD5E1] bg-white px-3 py-2 text-[13px] text-[#0F172A] focus:border-[#0022AB] focus:outline-none'
                }, SYSTEM_OPTIONS.map(function (opt) {
                  return h('option', { key: opt, value: opt }, opt);
                }))
              ),
              h('div', { className: 'col-span-7' },
                h('label', { className: 'block text-[12px] font-medium text-[#334155] mb-1.5' }, '标签（逗号分隔）'),
                h('input', {
                  type: 'text',
                  value: tagsText,
                  onChange: function (e) { setTagsText(e.target.value); },
                  placeholder: '年度规划, AI 助手',
                  className: 'w-full rounded-[10px] border border-[#CBD5E1] bg-white px-3 py-2 text-[13px] text-[#0F172A] focus:border-[#0022AB] focus:outline-none'
                })
              )
            ),

            // Summary
            h('div', null,
              h('label', { className: 'block text-[12px] font-medium text-[#334155] mb-1.5' }, '一句话说明'),
              h('input', {
                type: 'text',
                value: summary,
                onChange: function (e) { setSummary(e.target.value); },
                placeholder: '如：产品架构规划 · POC 规划 · 产品迭代排期',
                className: 'w-full rounded-[10px] border border-[#CBD5E1] bg-white px-3 py-2 text-[13px] text-[#0F172A] focus:border-[#0022AB] focus:outline-none'
              })
            ),

            error && h('div', { className: 'rounded-[10px] border border-[#FECACA] bg-[#FEF2F2] px-3 py-2 text-[12px] text-[#B91C1C]' }, error),

            // Footer
            h('div', { className: 'flex items-center justify-between pt-2 border-t border-[#F1F5F9]' },
              mode === 'edit'
                ? (!confirmDel
                  ? h('button', {
                      type: 'button',
                      onClick: function () { setConfirmDel(true); },
                      className: 'rounded-[9px] px-3 py-1.5 text-[12.5px] font-medium text-[#DC2626] hover:bg-[#FEF2F2]'
                    }, '删除此规划')
                  : h('div', { className: 'flex items-center gap-2' },
                      h('button', {
                        type: 'button',
                        onClick: function () {
                          setSaving(true);
                          Promise.resolve(onDelete(initial.id)).then(function () {
                            setSaving(false);
                            onClose();
                          }).catch(function (err) {
                            setSaving(false);
                            setError((err && err.message) || '删除失败');
                          });
                        },
                        className: 'rounded-[9px] bg-[#DC2626] px-3 py-1.5 text-[12.5px] font-medium text-white hover:bg-[#B91C1C]'
                      }, '确认删除'),
                      h('button', {
                        type: 'button',
                        onClick: function () { setConfirmDel(false); },
                        className: 'rounded-[9px] px-2.5 py-1.5 text-[12px] text-[#64748B] hover:bg-[#F1F5F9]'
                      }, '取消')
                    ))
                : h('span'),
              h('div', { className: 'flex items-center gap-2' },
                h('button', {
                  type: 'button',
                  onClick: onClose,
                  className: 'rounded-[10px] border border-[#E2E8F0] bg-white px-4 py-2 text-[13px] font-medium text-[#475569] hover:bg-[#F8FAFC]'
                }, '取消'),
                h('button', {
                  type: 'submit',
                  disabled: saving,
                  className: 'rounded-[10px] bg-[#0022AB] px-4 py-2 text-[13px] font-medium text-white shadow-sm transition hover:bg-[#001A88] disabled:opacity-50'
                }, saving ? '保存中...' : (mode === 'create' ? '导入并打开' : '保存更改'))
              )
            )
          )
        )
      ),
      document.body
    );
  }

  function RoadmapView() {
    var api = window.CoreStudioDesktopApi;
    var _roadmaps = useState([]);
    var roadmaps = _roadmaps[0], setRoadmaps = _roadmaps[1];

    var _loading = useState(true);
    var loading = _loading[0], setLoading = _loading[1];

    var _error = useState('');
    var error = _error[0], setError = _error[1];

    var _systemFilter = useState('');
    var systemFilter = _systemFilter[0], setSystemFilter = _systemFilter[1];

    var _selectedId = useState('');
    var selectedId = _selectedId[0], setSelectedId = _selectedId[1];

    var _frameRev = useState(1);
    var frameRev = _frameRev[0], setFrameRev = _frameRev[1];

    var _modalState = useState(null); // null | { mode: 'create' } | { mode: 'edit', item }
    var modalState = _modalState[0], setModalState = _modalState[1];

    var _fullscreen = useState(false);
    var fullscreen = _fullscreen[0], setFullscreen = _fullscreen[1];

    var _syncing = useState(false);
    var syncing = _syncing[0], setSyncing = _syncing[1];

    var _toast = useState('');
    var toast = _toast[0], setToast = _toast[1];

    var frameWrapRef = useRef(null);
    var _frameHeight = useState(null);
    var frameHeight = _frameHeight[0], setFrameHeight = _frameHeight[1];

    var showToast = function (msg) {
      setToast(msg);
      window.clearTimeout(window.__korinRoadmapToastTimer);
      window.__korinRoadmapToastTimer = window.setTimeout(function () {
        setToast('');
      }, 2600);
    };

    var loadRoadmaps = function () {
      if (!api || !api.listRoadmaps) {
        setLoading(false);
        setError('当前环境未加载 Roadmap 接口，请完全重启 DSH Desktop（Cmd + Q）后再试。');
        return;
      }
      setLoading(true);
      setError('');
      api.listRoadmaps().then(function (res) {
        var list = (res && Array.isArray(res.roadmaps)) ? res.roadmaps : [];
        setRoadmaps(list);
        setSelectedId(function (prev) {
          if (prev && list.some(function (r) { return r.id === prev; })) return prev;
          return list[0] ? list[0].id : '';
        });
        setLoading(false);
      }).catch(function (err) {
        setLoading(false);
        setError((err && err.message) || '加载规划列表失败（如刚更新后端，请 Cmd + Q 重启 DSH）');
      });
    };

    useEffect(function () {
      loadRoadmaps();
    }, []);

    useEffect(function () {
      if (!fullscreen) return;
      var onKey = function (e) {
        if (e.key === 'Escape') setFullscreen(false);
      };
      window.addEventListener('keydown', onKey);
      return function () { window.removeEventListener('keydown', onKey); };
    }, [fullscreen]);

    var filteredRoadmaps = useMemo(function () {
      if (!systemFilter) return roadmaps;
      return roadmaps.filter(function (r) { return r.system === systemFilter; });
    }, [roadmaps, systemFilter]);

    var activeRoadmap = useMemo(function () {
      if (!filteredRoadmaps.length) return null;
      var match = filteredRoadmaps.find(function (r) { return r.id === selectedId; });
      return match || filteredRoadmaps[0];
    }, [filteredRoadmaps, selectedId]);

    var activeViewUrl = activeRoadmap && api && api.getRoadmapViewUrl
      ? api.getRoadmapViewUrl(activeRoadmap.id, frameRev + '_' + (activeRoadmap.updatedAt || ''))
      : '';

    var handleCreate = function (payload) {
      return api.createRoadmap(payload).then(function (res) {
        var list = (res && Array.isArray(res.roadmaps)) ? res.roadmaps : [];
        setRoadmaps(list);
        if (res && res.roadmap) {
          setSystemFilter('');
          setSelectedId(res.roadmap.id);
          setFrameRev(function (v) { return v + 1; });
          showToast('已导入规划：' + res.roadmap.title);
        }
      });
    };

    var handleUpdate = function (payload) {
      return api.updateRoadmap(payload).then(function (res) {
        var list = (res && Array.isArray(res.roadmaps)) ? res.roadmaps : [];
        setRoadmaps(list);
        setFrameRev(function (v) { return v + 1; });
        showToast('规划信息已更新');
      });
    };

    var handleDelete = function (id) {
      return api.deleteRoadmap({ id: id }).then(function (res) {
        var list = (res && Array.isArray(res.roadmaps)) ? res.roadmaps : [];
        setRoadmaps(list);
        setSelectedId(list[0] ? list[0].id : '');
        showToast('已删除规划文档');
      });
    };

    var handleSync = function () {
      if (!activeRoadmap || syncing) return;
      setSyncing(true);
      api.syncRoadmap({ id: activeRoadmap.id }).then(function (res) {
        var list = (res && Array.isArray(res.roadmaps)) ? res.roadmaps : [];
        setRoadmaps(list);
        setFrameRev(function (v) { return v + 1; });
        setSyncing(false);
        showToast('已从本地源文件同步最新内容');
      }).catch(function (err) {
        setSyncing(false);
        showToast((err && err.message) || '同步失败');
      });
    };

    useEffect(function () {
      var recalc = function () {
        if (!frameWrapRef.current) return;
        var rect = frameWrapRef.current.getBoundingClientRect();
        var nextH = Math.max(480, Math.floor(window.innerHeight - rect.top));
        setFrameHeight(nextH);
      };
      recalc();
      var raf = window.requestAnimationFrame(recalc);
      window.addEventListener('resize', recalc);
      return function () {
        window.cancelAnimationFrame(raf);
        window.removeEventListener('resize', recalc);
      };
    }, [loading, activeRoadmap && activeRoadmap.id, systemFilter, roadmaps.length]);

    var activeBadge = activeRoadmap ? (SYSTEM_BADGE_MAP[activeRoadmap.system] || SYSTEM_BADGE_MAP['通用']) : null;

    return h('div', { className: 'space-y-3' },
      // Top Header Bar (exact same vertical rhythm as Specs & Task)
      h('header', { className: 'flex flex-wrap items-center justify-between gap-4 py-3.5' },
        // Left: White pill dock (All/IChain/Biz/Tech + Roadmap Switcher)
        h('div', {
          className: 'inline-flex flex-wrap items-center gap-2 rounded-full border border-[#DCE4F2] bg-white p-1 shadow-[0_2px_10px_rgba(15,23,42,0.045)]'
        },
          h('div', { className: 'inline-flex items-center rounded-full bg-[#F1F5FB] p-0.5' },
            SYSTEM_FILTERS.map(function (sf) {
              var active = systemFilter === sf.key;
              return h('button', {
                key: sf.key || 'all',
                type: 'button',
                onClick: function () { setSystemFilter(sf.key); },
                className: 'rounded-full px-3 py-1.5 text-[12.5px] tracking-[-0.01em] transition-all ' + (
                  active
                    ? 'bg-white font-semibold text-[#0022AB] shadow-[0_1px_4px_rgba(15,23,42,0.08)]'
                    : 'font-medium text-[#64748B] hover:text-[#0F172A]'
                )
              }, sf.label);
            })
          ),
          filteredRoadmaps.length > 0 && h('span', { className: 'h-4 w-px bg-[#E2E8F4]' }),
          filteredRoadmaps.length > 0 && h('div', { className: 'inline-flex flex-wrap items-center gap-0.5' },
            filteredRoadmaps.map(function (rm) {
              var isSelected = activeRoadmap && activeRoadmap.id === rm.id;
              return h('button', {
                key: rm.id,
                type: 'button',
                onClick: function () { setSelectedId(rm.id); },
                className: 'rounded-full px-3.5 py-1.5 text-[12.5px] font-semibold tracking-[-0.01em] transition-all max-w-[240px] truncate ' + (
                  isSelected
                    ? 'bg-[#0F172A] text-white shadow-[0_2px_8px_rgba(15,23,42,0.18)]'
                    : 'text-[#64748B] hover:text-[#0F172A]'
                )
              }, rm.title);
            })
          )
        ),

        // Right: Primary import button
        h('div', { className: 'flex items-center gap-2.5 shrink-0' },
          h('button', {
            type: 'button',
            onClick: function () { setModalState({ mode: 'create' }); },
            className: 'h-[34px] px-4 rounded-full bg-[#0022AB] hover:bg-[#00187A] text-white text-[12px] font-semibold shadow-[0_4px_12px_rgba(0,34,171,0.22)] transition-all'
          }, '+ 导入规划')
        )
      ),

      // Toast
      toast && ReactDOM.createPortal(
        h('div', { className: 'fixed top-5 left-1/2 -translate-x-1/2 z-[1400] rounded-full bg-[#0F172A] px-4 py-2 text-[12.5px] font-medium text-white shadow-lg' }, toast),
        document.body
      ),

      // Main Canvas
      loading
        ? h('div', { className: 'flex h-[520px] items-center justify-center rounded-[20px] border border-[#E2E8F0] bg-white text-[13px] text-[#64748B]' }, '正在加载规划空间...')
        : error
          ? h('div', { className: 'flex h-[420px] flex-col items-center justify-center gap-3 rounded-[20px] border border-[#FECACA] bg-white px-6 text-center' },
              h('div', { className: 'text-[14px] font-medium text-[#B91C1C]' }, error),
              h('button', {
                type: 'button',
                onClick: loadRoadmaps,
                className: 'rounded-[10px] border border-[#E2E8F0] bg-white px-4 py-2 text-[12.5px] font-medium text-[#334155] hover:bg-[#F8FAFC]'
              }, '重试')
            )
          : activeRoadmap
            ? h('div', {
                ref: frameWrapRef,
                className: 'rounded-t-[20px] rounded-b-none border border-b-0 border-[#E2E8F0] bg-white overflow-hidden shadow-[0_10px_30px_rgba(15,23,42,0.04)]',
                style: { height: frameHeight ? (frameHeight + 'px') : 'calc(100vh - 116px)', minHeight: '480px' }
              },
                h('iframe', {
                  key: activeRoadmap.id + '_' + frameRev,
                  src: activeViewUrl,
                  title: activeRoadmap.title,
                  onLoad: function (e) {
                    try {
                      var doc = e.target && e.target.contentDocument;
                      if (doc && doc.body) {
                        doc.body.style.paddingBottom = '88px';
                      }
                    } catch (_) {}
                  },
                  className: 'block h-full w-full border-0 bg-white'
                })
              )
            : h('div', { className: 'flex h-[460px] flex-col items-center justify-center gap-3 rounded-[20px] border border-dashed border-[#CBD5E1] bg-white px-6 text-center' },
                h('div', { className: 'text-[15px] font-semibold text-[#0F172A]' },
                  systemFilter ? (systemFilter + ' 暂无独立规划文档') : '还没有导入任何产品规划'
                ),
                h('p', { className: 'max-w-[420px] text-[12.5px] text-[#64748B] leading-relaxed' },
                  'Roadmap 是独立于需求明细的产品规划空间，支持托管年度规划、架构蓝图、POC 规划与排期甘特 HTML 页面。'
                ),
                h('button', {
                  type: 'button',
                  onClick: function () { setModalState({ mode: 'create' }); },
                  className: 'mt-1 rounded-[10px] bg-[#0022AB] px-4 py-2 text-[13px] font-medium text-white shadow-sm hover:bg-[#001A88]'
                }, '+ 导入第一份 HTML 规划')
              ),

      // Create / Edit Modal
      modalState && h(RoadmapModal, {
        mode: modalState.mode,
        initial: modalState.item,
        onClose: function () { setModalState(null); },
        onSubmit: modalState.mode === 'create' ? handleCreate : handleUpdate,
        onDelete: handleDelete
      }),

      // Fullscreen Presentation Overlay
      fullscreen && activeRoadmap && ReactDOM.createPortal(
        h('div', { className: 'fixed inset-0 z-[1300] flex flex-col bg-white' },
          h('div', { className: 'flex items-center justify-between border-b border-[#E2E8F0] bg-white px-5 py-2.5' },
            h('div', { className: 'flex items-center gap-2.5' },
              h('span', { className: 'text-[14px] font-semibold text-[#0F172A]' }, activeRoadmap.title),
              activeBadge && h('span', {
                style: { background: activeBadge.bg, color: activeBadge.color },
                className: 'rounded-full px-2 py-0.5 text-[11px] font-semibold'
              }, activeRoadmap.system),
              activeRoadmap.year && h('span', { className: 'text-[12px] text-[#64748B]' }, activeRoadmap.year)
            ),
            h('div', { className: 'flex items-center gap-2' },
              activeRoadmap.hasSourceFile && h('button', {
                type: 'button',
                onClick: handleSync,
                className: 'rounded-[9px] border border-[#E2E8F0] bg-white px-3 py-1.5 text-[12px] font-medium text-[#334155] hover:border-[#0022AB] hover:text-[#0022AB]'
              }, syncing ? '同步中...' : '同步源文件'),
              h('button', {
                type: 'button',
                onClick: function () { setFullscreen(false); },
                className: 'rounded-[9px] bg-[#0F172A] px-3.5 py-1.5 text-[12px] font-medium text-white hover:bg-[#1E293B]'
              }, '退出全屏 (Esc)')
            )
          ),
          h('iframe', {
            key: 'fs_' + activeRoadmap.id + '_' + frameRev,
            src: activeViewUrl,
            title: activeRoadmap.title,
            className: 'block flex-1 w-full border-0 bg-white'
          })
        ),
        document.body
      )
    );
  }

  window.RoadmapView = RoadmapView;
})();
