(function () {
  var React = window.React;
  if (!React) return;
  var h = React.createElement;
  var useState = React.useState;
  var useEffect = React.useEffect;

  function formatCnDate(isoDate) {
    var m = String(isoDate || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!m) return { dateText: '', weekdayText: '' };
    var y = Number(m[1]);
    var mo = Number(m[2]);
    var d = Number(m[3]);
    var dt = new Date(Date.UTC(y, mo - 1, d, 12, 0, 0));
    var days = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
    return {
      dateText: y + '年' + mo + '月' + d + '日',
      weekdayText: days[dt.getUTCDay()] || ''
    };
  }

  function arrayBufferToBase64(buffer) {
    var bytes = new Uint8Array(buffer);
    var chunkSize = 0x8000;
    var parts = [];
    for (var i = 0; i < bytes.length; i += chunkSize) {
      parts.push(String.fromCharCode.apply(null, bytes.subarray(i, i + chunkSize)));
    }
    return btoa(parts.join(''));
  }

  function downloadBase64File(file) {
    var binary = atob(file.base64 || '');
    var bytes = new Uint8Array(binary.length);
    for (var i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    var blob = new Blob([bytes], { type: file.mime || 'application/octet-stream' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = file.name || 'release-file';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () {
      URL.revokeObjectURL(url);
      if (a.parentNode) a.parentNode.removeChild(a);
    }, 1500);
  }

  function getApi() {
    if (window.CoreStudioDesktopApi && window.CoreStudioDesktopApi.parseWecomSheet) {
      return window.CoreStudioDesktopApi;
    }
    var prefix = window.__KORIN_API_PREFIX__ || (location.pathname.indexOf('/korin-desk') === 0 ? '/korin-desk/api' : '/api');
    var post = function (path, payload) {
      return fetch(prefix + path, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload || {})
      }).then(function (res) {
        return res.json().then(function (data) {
          if (!res.ok) throw new Error(data.error || ('请求失败: ' + res.status));
          return data;
        });
      });
    };
    return {
      parseWecomSheet: function (payload) { return post('/wecom-import/parse', payload); },
      createReleaseDocuments: function (payload) { return post('/release-documents', payload); }
    };
  }

  function WecomImportModal(props) {
    var open = Boolean(props && props.open);
    var onClose = (props && props.onClose) || function () {};
    var onSync = (props && props.onSync) || function () {};

    var _rawText = useState('');
    var rawText = _rawText[0], setRawText = _rawText[1];

    var _fileName = useState('');
    var fileName = _fileName[0], setFileName = _fileName[1];

    var _loading = useState(false);
    var loading = _loading[0], setLoading = _loading[1];

    var _error = useState('');
    var error = _error[0], setError = _error[1];

    var _parsed = useState(null);
    var parsed = _parsed[0], setParsed = _parsed[1];

    var _activeTab = useState('release'); // 'release' | 'sync'
    var activeTab = _activeTab[0], setActiveTab = _activeTab[1];

    var _dedupeEnabled = useState(true);
    var dedupeEnabled = _dedupeEnabled[0], setDedupeEnabled = _dedupeEnabled[1];

    var _syncMilestones = useState(true);
    var syncMilestones = _syncMilestones[0], setSyncMilestones = _syncMilestones[1];

    var _targetSystem = useState('业务中台');
    var targetSystem = _targetSystem[0], setTargetSystem = _targetSystem[1];

    var _selectedVersionNo = useState('');
    var selectedVersionNo = _selectedVersionNo[0], setSelectedVersionNo = _selectedVersionNo[1];

    var _releaseDate = useState(new Date().toISOString().slice(0, 10));
    var releaseDate = _releaseDate[0], setReleaseDate = _releaseDate[1];

    var _selectedItemKeys = useState([]);
    var selectedItemKeys = _selectedItemKeys[0], setSelectedItemKeys = _selectedItemKeys[1];

    var _exporting = useState(false);
    var exporting = _exporting[0], setExporting = _exporting[1];

    var _toast = useState('');
    var toast = _toast[0], setToast = _toast[1];

    useEffect(function () {
      if (!open) return;
      var onKeyDown = function (e) {
        if (e.key === 'Escape') onClose();
      };
      window.addEventListener('keydown', onKeyDown);
      return function () { window.removeEventListener('keydown', onKeyDown); };
    }, [open, onClose]);

    function initFromParsed(result) {
      setParsed(result);
      setError('');
      setToast('');
      var groups = result && result.versionGroups || [];
      if (groups.length > 0) {
        var first = groups[0];
        setSelectedVersionNo(first.versionNo);
        setTargetSystem(first.system || '业务中台');
        setReleaseDate(first.releaseDate || new Date().toISOString().slice(0, 10));
        var releasedKeys = first.demands.filter(function (d) { return d.isReleased; }).map(function (d) { return d.title; });
        setSelectedItemKeys(releasedKeys.length ? releasedKeys : first.demands.map(function (d) { return d.title; }));
        setActiveTab('release');
      } else {
        setSelectedVersionNo('');
        setSelectedItemKeys([]);
        setActiveTab('sync');
      }
    }

    function selectVersion(versionNo) {
      setSelectedVersionNo(versionNo);
      if (!parsed) return;
      var group = (parsed.versionGroups || []).find(function (g) { return g.versionNo === versionNo; });
      if (!group) return;
      setTargetSystem(group.system || '业务中台');
      setReleaseDate(group.releaseDate || new Date().toISOString().slice(0, 10));
      var releasedKeys = group.demands.filter(function (d) { return d.isReleased; }).map(function (d) { return d.title; });
      setSelectedItemKeys(releasedKeys.length ? releasedKeys : group.demands.map(function (d) { return d.title; }));
    }

    function runParse(payload) {
      setLoading(true);
      setError('');
      getApi().parseWecomSheet(payload)
        .then(function (res) {
          initFromParsed(res);
        })
        .catch(function (err) {
          setError(err && err.message ? err.message : String(err));
        })
        .finally(function () {
          setLoading(false);
        });
    }

    function handleFileChange(e) {
      var file = e.target.files && e.target.files[0];
      if (!file) return;
      setFileName(file.name);
      var isExcel = /\.xlsx$/i.test(file.name);
      var reader = new FileReader();
      reader.onload = function () {
        if (isExcel) {
          runParse({ fileName: file.name, base64: arrayBufferToBase64(reader.result) });
        } else {
          var txt = String(reader.result || '');
          setRawText(txt);
          runParse({ fileName: file.name, text: txt });
        }
      };
      reader.onerror = function () { setError('文件读取失败，请重试'); };
      if (isExcel) reader.readAsArrayBuffer(file);
      else reader.readAsText(file, 'utf-8');
      e.target.value = '';
    }

    function handleParseText() {
      if (!rawText.trim()) {
        setError('请先粘贴企微表格内容或选择 .csv / .xlsx 文件');
        return;
      }
      runParse({ fileName: fileName || '粘贴内容.csv', text: rawText });
    }

    var currentGroup = parsed && (parsed.versionGroups || []).find(function (g) { return g.versionNo === selectedVersionNo; }) || null;

    function toggleDemandKey(title) {
      setSelectedItemKeys(function (prev) {
        if (prev.indexOf(title) >= 0) return prev.filter(function (k) { return k !== title; });
        return prev.concat([title]);
      });
    }

    function getCheckedDemands() {
      if (!currentGroup) return [];
      return currentGroup.demands.filter(function (d) { return selectedItemKeys.indexOf(d.title) >= 0; });
    }

    function buildReleasePayload() {
      var checked = getCheckedDemands();
      var cn = formatCnDate(releaseDate);
      var updateItems = checked.map(function (d) {
        return d.detail ? (d.title + '：' + d.detail) : d.title;
      });
      if (!updateItems.length) updateItems = ['待补充本次版本更新内容'];
      return {
        releaseSystemName: targetSystem || '业务中台',
        releaseVersionNo: selectedVersionNo || 'V1.0.0',
        releaseDateText: cn.dateText,
        releaseWeekdayText: cn.weekdayText,
        updateItems: updateItems
      };
    }

    function handleExportRelease(target) {
      var checked = getCheckedDemands();
      if (!checked.length) {
        setError('请至少勾选 1 条需要纳入发版资料的需求');
        return;
      }
      setExporting(true);
      setError('');
      setToast('');
      var payload = buildReleasePayload();
      getApi().createReleaseDocuments(payload)
        .then(function (result) {
          if (target === 'zip' && result.zipFile) {
            downloadBase64File(result.zipFile);
            setToast('已生成并下载：' + result.zipFile.name);
            return;
          }
          var files = result && result.files || [];
          var matched = target === 'announcement' ? files[0] : target === 'demand' ? files[1] : files[2];
          if (matched) {
            downloadBase64File(matched);
            setToast('已生成并下载：' + matched.name);
          }
        })
        .catch(function (err) {
          setError(err && err.message ? err.message : String(err));
        })
        .finally(function () {
          setExporting(false);
        });
    }

    function handleCopyAnnouncement() {
      var checked = getCheckedDemands();
      if (!checked.length) {
        setError('请至少勾选 1 条需求后再复制公告');
        return;
      }
      var payload = buildReleasePayload();
      var listText = payload.updateItems.map(function (t, i) { return (i + 1) + '、' + t; }).join('\n');
      var text = '【发版公告】' + payload.releaseSystemName + ' ' + payload.releaseVersionNo + '\n' +
        '日期：' + payload.releaseDateText + '（' + payload.releaseWeekdayText + '） 20:00 - 21:00\n\n' +
        '更新内容：\n' + listText;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () {
          setToast('发版公告文本已复制，可直接粘贴到企微群');
        }).catch(function () {
          window.prompt('复制以下公告文本', text);
        });
      } else {
        window.prompt('复制以下公告文本', text);
      }
    }

    function handleConfirmSync() {
      if (!parsed) return;
      var result = onSync(parsed, {
        dedupe: dedupeEnabled,
        syncMilestones: syncMilestones,
        targetSystem: targetSystem
      });
      if (result && result.message) {
        setToast(result.message);
      } else {
        setToast('已成功同步到 Korin Desk 看板');
      }
    }

    if (!open) return null;

    var summary = parsed && parsed.summary || null;

    return h('div', {
      className: 'fixed inset-0 z-[999] flex items-center justify-center bg-[#0F172A]/40 p-4 backdrop-blur-[4px]',
      onClick: function (e) { if (e.target === e.currentTarget) onClose(); }
    },
      h('div', {
        className: 'flex max-h-[88vh] w-full max-w-[920px] flex-col overflow-hidden rounded-[20px] border border-[#DCE4F2] bg-white shadow-[0_24px_64px_rgba(15,23,42,0.16)]'
      },
        h('div', {
          className: 'flex items-center justify-between border-b border-[#EEF2F8] bg-white px-6 py-4'
        },
          h('div', null,
            h('h2', { className: 'text-[16px] font-bold tracking-[-0.015em] text-[#0F172A]' }, 'Import WeCom Sheet'),
            h('p', { className: 'mt-0.5 text-[12px] text-[#64748B]' }, 'Upload .csv / .xlsx or paste rows to detect versions, duplicates & blockers')
          ),
          h('button', {
            type: 'button',
            onClick: onClose,
            className: 'flex h-7 w-7 items-center justify-center rounded-full text-[16px] text-[#94A3B8] hover:bg-[#F1F5F9] hover:text-[#0F172A] transition-colors'
          }, '×')
        ),

        h('div', { className: 'flex-1 overflow-y-auto bg-[#F8FAFD] p-5 space-y-4' },
          h('div', { className: 'rounded-[16px] border border-[#E6ECF5] bg-white p-4 shadow-[0_2px_10px_rgba(15,23,42,0.025)]' },
            h('div', { className: 'flex flex-wrap items-center justify-between gap-2 mb-3' },
              h('div', { className: 'flex items-center gap-2' },
                h('label', {
                  className: 'inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#0022AB] px-4 py-1.5 text-[12px] font-semibold text-white hover:bg-[#00187A] transition-colors shadow-[0_3px_10px_rgba(0,34,171,0.18)]'
                },
                  h('span', null, 'Upload .csv / .xlsx'),
                  h('input', {
                    type: 'file',
                    accept: '.csv,.xlsx,.tsv,.txt',
                    className: 'hidden',
                    onChange: handleFileChange
                  })
                ),
                fileName && h('span', { className: 'rounded-full bg-[#EEF3FE] px-2.5 py-1 text-[11px] font-medium text-[#0022AB]' }, fileName)
              ),
              h('div', { className: 'flex items-center gap-2' },
                parsed && h('button', {
                  type: 'button',
                  onClick: function () { setParsed(null); setRawText(''); setFileName(''); setError(''); setToast(''); },
                  className: 'rounded-full border border-[#E2E8F4] bg-white px-3 py-1.5 text-[11.5px] font-medium text-[#64748B] hover:text-[#0F172A]'
                }, 'Reset'),
                h('button', {
                  type: 'button',
                  disabled: loading,
                  onClick: handleParseText,
                  className: 'rounded-full border px-3.5 py-1.5 text-[12px] font-medium transition-colors disabled:opacity-50 ' +
                    (rawText.trim()
                      ? 'border-[#C8D8FA] bg-[#EEF3FE] font-semibold text-[#0022AB] hover:bg-[#E1EBFF]'
                      : 'border-[#DCE4F2] bg-white text-[#475569] hover:border-[#0022AB]/35 hover:text-[#0022AB]')
                }, loading ? 'Parsing...' : 'Parse Pasted Text')
              )
            ),
            h('textarea', {
              value: rawText,
              onChange: function (e) { setRawText(e.target.value); },
              rows: parsed ? 2 : 4,
              placeholder: 'Or paste CSV / copied rows from WeCom Smart Sheet (must include header row)...',
              className: 'w-full rounded-[12px] border border-[#E2E8F4] bg-[#F8FAFD] px-3.5 py-2.5 text-[12.5px] text-[#0F172A] placeholder:text-[#94A3B8] outline-none resize-y'
            })
          ),

          error && h('div', { className: 'rounded-[10px] border border-[#FECACA] bg-[#FEF2F2] px-3.5 py-2 text-[12px] font-medium text-[#B91C1C]' }, error),
          toast && h('div', { className: 'rounded-[10px] border border-[#BBF7D0] bg-[#F0FDF4] px-3.5 py-2 text-[12px] font-medium text-[#15803D]' }, toast),

          parsed && h(React.Fragment, null,
            h('div', { className: 'grid grid-cols-3 gap-2 sm:grid-cols-6' },
              [
                { label: 'Parsed', val: summary.rawDemandCount, color: '#0022AB' },
                { label: 'Deduped', val: summary.dedupedDemandCount, color: '#2552D6' },
                { label: 'Versioned', val: summary.versionCount, color: '#147A56' },
                { label: 'Unscheduled', val: summary.unassignedCount, color: '#475569' },
                { label: 'Duplicates', val: summary.duplicateGroupCount, color: summary.duplicateGroupCount > 0 ? '#B88655' : '#64748B' },
                { label: 'Blockers', val: summary.blockerCount, color: summary.blockerCount > 0 ? '#C2410C' : '#64748B' }
              ].map(function (stat) {
                return h('div', { key: stat.label, className: 'rounded-[10px] border border-[#DFE6F3] bg-white px-3 py-2' },
                  h('div', { className: 'text-[10.5px] text-[#64748B]' }, stat.label),
                  h('div', { className: 'mt-0.5 text-[18px] font-bold tabular-nums', style: { color: stat.color } }, stat.val)
                );
              })
            ),

            (parsed.duplicates.length > 0 || parsed.blockers.length > 0) && h('div', { className: 'grid grid-cols-1 gap-2.5 md:grid-cols-2' },
              parsed.duplicates.length > 0 && h('div', { className: 'rounded-[12px] border border-[#EED9C4] bg-[#FCF7F2] px-3.5 py-2.5' },
                h('div', { className: 'flex items-center justify-between gap-2' },
                  h('span', { className: 'text-[12px] font-bold text-[#8A5A2B]' }, parsed.duplicates.length + ' duplicate spec(s) found'),
                  h('label', { className: 'flex items-center gap-1.5 text-[11px] font-medium text-[#8A5A2B] cursor-pointer' },
                    h('input', { type: 'checkbox', checked: dedupeEnabled, onChange: function (e) { setDedupeEnabled(e.target.checked); } }),
                    'Auto-merge modules'
                  )
                ),
                h('div', { className: 'mt-1.5 space-y-1' },
                  parsed.duplicates.map(function (dup) {
                    return h('div', { key: dup.title, className: 'text-[11.5px] text-[#6B4423]' },
                      '• "' + dup.title + '" ×' + dup.count + ' (rows ' + dup.rowNumbers.join(' / ') + ') → ' + dup.mergedModuleText
                    );
                  })
                )
              ),
              parsed.blockers.length > 0 && h('div', { className: 'rounded-[12px] border border-[#FED7AA] bg-[#FFF7ED] px-3.5 py-2.5' },
                h('div', { className: 'text-[12px] font-bold text-[#9A3412]' }, parsed.blockers.length + ' blocker note(s) found'),
                h('div', { className: 'mt-1.5 space-y-1' },
                  parsed.blockers.map(function (b) {
                    return h('div', { key: b.title + b.rowNumber, className: 'text-[11.5px] text-[#7C2D12]' },
                      '• [' + b.versionNo + ' · ' + b.rawStatus + '] ' + b.title + ': ' + b.remark
                    );
                  })
                )
              )
            ),

            h('div', { className: 'flex items-center gap-2 border-b border-[#DFE6F3] pb-2' },
              h('button', {
                type: 'button',
                onClick: function () { setActiveTab('release'); },
                className: 'rounded-full px-3.5 py-1.5 text-[12px] font-semibold transition-all ' +
                  (activeTab === 'release' ? 'bg-[#0022AB] text-white shadow-[0_3px_10px_rgba(0,34,171,0.2)]' : 'bg-white text-[#475569] border border-[#DFE6F3] hover:text-[#0022AB]')
              }, '1. Quick Release Pack'),
              h('button', {
                type: 'button',
                onClick: function () { setActiveTab('sync'); },
                className: 'rounded-full px-3.5 py-1.5 text-[12px] font-semibold transition-all ' +
                  (activeTab === 'sync' ? 'bg-[#0022AB] text-white shadow-[0_3px_10px_rgba(0,34,171,0.2)]' : 'bg-white text-[#475569] border border-[#DFE6F3] hover:text-[#0022AB]')
              }, '2. Sync to Korin Desk')
            ),

            activeTab === 'release' && h('div', { className: 'rounded-[14px] border border-[#DFE6F3] bg-white p-4 space-y-3' },
              parsed.versionGroups.length === 0
                ? h('div', { className: 'py-8 text-center text-[12px] text-[#64748B]' }, 'No versioned specs found in sheet. Switch to "Sync to Korin Desk" to import.')
                : h(React.Fragment, null,
                    h('div', { className: 'grid grid-cols-1 gap-2.5 sm:grid-cols-3' },
                      h('div', null,
                        h('label', { className: 'mb-1 block text-[11px] font-semibold text-[#475569]' }, 'Release Version'),
                        h('select', {
                          value: selectedVersionNo,
                          onChange: function (e) { selectVersion(e.target.value); },
                          className: 'h-[34px] w-full rounded-[9px] border border-[#D4DFEE] bg-[#F8FAFD] px-2.5 text-[12px] font-semibold text-[#0F172A] outline-none'
                        },
                          parsed.versionGroups.map(function (g) {
                            return h('option', { key: g.versionNo, value: g.versionNo }, g.versionNo + ' (' + g.totalCount + ' total / ' + g.releasedCount + ' live)');
                          })
                        )
                      ),
                      h('div', null,
                        h('label', { className: 'mb-1 block text-[11px] font-semibold text-[#475569]' }, 'System'),
                        h('select', {
                          value: targetSystem,
                          onChange: function (e) { setTargetSystem(e.target.value); },
                          className: 'h-[34px] w-full rounded-[9px] border border-[#D4DFEE] bg-[#F8FAFD] px-2.5 text-[12px] font-semibold text-[#0F172A] outline-none'
                        },
                          ['业务中台', '智链平台', '技术中台'].map(function (s) { return h('option', { key: s, value: s }, (window.KorinLabels ? window.KorinLabels.system(s) : s)); })
                        )
                      ),
                      h('div', null,
                        h('label', { className: 'mb-1 block text-[11px] font-semibold text-[#475569]' }, 'Release Date'),
                        h(window.KorinDateInput, {
                          value: releaseDate,
                          onChange: setReleaseDate,
                          className: 'h-[34px] w-full rounded-[9px] border border-[#D4DFEE] bg-[#F8FAFD] px-2.5 text-[12px]',
                          valueClassName: 'font-semibold text-[#0F172A]'
                        })
                      )
                    ),

                    currentGroup && h('div', { className: 'space-y-2' },
                      h('div', { className: 'flex flex-wrap items-center justify-between gap-2' },
                        h('span', { className: 'text-[12px] font-semibold text-[#0F172A]' },
                          'Select specs to include (' + selectedItemKeys.length + ' / ' + currentGroup.demands.length + ')'
                        ),
                        h('div', { className: 'flex items-center gap-2 text-[11.5px]' },
                          h('button', {
                            type: 'button',
                            onClick: function () {
                              setSelectedItemKeys(currentGroup.demands.filter(function (d) { return d.isReleased; }).map(function (d) { return d.title; }));
                            },
                            className: 'text-[#0022AB] hover:underline font-medium'
                          }, 'Released Only'),
                          h('span', { className: 'text-[#CBD5E1]' }, '|'),
                          h('button', {
                            type: 'button',
                            onClick: function () {
                              setSelectedItemKeys(currentGroup.demands.map(function (d) { return d.title; }));
                            },
                            className: 'text-[#0022AB] hover:underline font-medium'
                          }, 'Select All')
                        )
                      ),

                      h('div', { className: 'max-h-[210px] overflow-y-auto rounded-[10px] border border-[#E5ECF6] divide-y divide-[#EEF2F8]' },
                        currentGroup.demands.map(function (d) {
                          var checked = selectedItemKeys.indexOf(d.title) >= 0;
                          return h('label', {
                            key: d.title,
                            className: 'flex items-start gap-2.5 px-3 py-2 cursor-pointer hover:bg-[#F7FAFF] transition-colors ' + (checked ? 'bg-[#F4F7FF]' : 'bg-white')
                          },
                            h('input', {
                              type: 'checkbox',
                              checked: checked,
                              onChange: function () { toggleDemandKey(d.title); },
                              className: 'mt-1 accent-[#0022AB]'
                            }),
                            h('div', { className: 'min-w-0 flex-1' },
                              h('div', { className: 'flex flex-wrap items-center gap-1.5' },
                                h('span', { className: 'text-[12.5px] font-semibold text-[#0F172A]' }, d.title),
                                h('span', {
                                  className: 'rounded-full px-2 py-0.5 text-[10.5px] font-semibold',
                                  style: d.isReleased
                                    ? { backgroundColor: '#DCFCE7', color: '#15803D' }
                                    : { backgroundColor: '#FEF3C7', color: '#B45309' }
                                }, d.rawStatus),
                                d.acceptanceDate && h('span', { className: 'text-[10.5px] text-[#64748B]' }, 'UAT ' + d.acceptanceDate),
                                d.releaseDate && h('span', { className: 'text-[10.5px] text-[#0022AB] font-medium' }, 'Rel ' + d.releaseDate)
                              ),
                              d.detail && h('div', { className: 'mt-0.5 text-[11.5px] text-[#64748B] line-clamp-1' }, d.detail),
                              d.remark && h('div', { className: 'mt-1 text-[11px] font-medium text-[#C2410C]' }, 'Blocker: ' + d.remark)
                            )
                          );
                        })
                      ),

                      h('div', { className: 'flex flex-wrap items-center justify-between gap-2 pt-2' },
                        h('div', { className: 'flex flex-wrap items-center gap-2' },
                          h('button', {
                            type: 'button',
                            disabled: exporting,
                            onClick: function () { handleExportRelease('zip'); },
                            className: 'rounded-full bg-[#0022AB] px-4 py-1.5 text-[12px] font-semibold text-white hover:bg-[#00187A] disabled:opacity-50 shadow-[0_4px_12px_rgba(0,34,171,0.24)] transition-all'
                          }, exporting ? 'Generating...' : 'Download All (.zip)'),
                          h('button', {
                            type: 'button',
                            disabled: exporting,
                            onClick: function () { handleExportRelease('announcement'); },
                            className: 'rounded-full border border-[#D4DFEE] bg-white px-3 py-1.5 text-[11.5px] font-medium text-[#0F172A] hover:bg-[#E9EFFD] hover:text-[#0022AB]'
                          }, 'Announcement.docx'),
                          h('button', {
                            type: 'button',
                            disabled: exporting,
                            onClick: function () { handleExportRelease('demand'); },
                            className: 'rounded-full border border-[#D4DFEE] bg-white px-3 py-1.5 text-[11.5px] font-medium text-[#0F172A] hover:bg-[#E9EFFD] hover:text-[#0022AB]'
                          }, 'SpecList.docx'),
                          h('button', {
                            type: 'button',
                            disabled: exporting,
                            onClick: function () { handleExportRelease('acceptance'); },
                            className: 'rounded-full border border-[#D4DFEE] bg-white px-3 py-1.5 text-[11.5px] font-medium text-[#0F172A] hover:bg-[#E9EFFD] hover:text-[#0022AB]'
                          }, 'UATReport.xlsx')
                        ),
                        h('button', {
                          type: 'button',
                          onClick: handleCopyAnnouncement,
                          className: 'rounded-full border border-[#0022AB]/30 bg-[#E9EFFD] px-3 py-1.5 text-[11.5px] font-semibold text-[#0022AB] hover:bg-[#DCE6FF]'
                        }, 'Copy WeCom Notice')
                      )
                    )
                  )
            ),

            activeTab === 'sync' && h('div', { className: 'rounded-[14px] border border-[#DFE6F3] bg-white p-4 space-y-3' },
              h('div', { className: 'flex flex-wrap items-center justify-between gap-3' },
                h('div', { className: 'flex flex-wrap items-center gap-3' },
                  h('div', { className: 'flex items-center gap-1.5' },
                    h('span', { className: 'text-[12px] font-semibold text-[#475569]' }, 'System:'),
                    h('select', {
                      value: targetSystem,
                      onChange: function (e) { setTargetSystem(e.target.value); },
                      className: 'h-[30px] rounded-[8px] border border-[#D4DFEE] bg-[#F8FAFD] px-2 text-[12px] font-semibold text-[#0F172A] outline-none'
                    },
                      ['业务中台', '智链平台', '技术中台'].map(function (s) { return h('option', { key: s, value: s }, (window.KorinLabels ? window.KorinLabels.system(s) : s)); })
                    )
                  ),
                  h('label', { className: 'flex items-center gap-1.5 text-[12px] text-[#334155] cursor-pointer' },
                    h('input', { type: 'checkbox', checked: syncMilestones, onChange: function (e) { setSyncMilestones(e.target.checked); }, className: 'accent-[#0022AB]' }),
                    'Sync milestones (' + parsed.milestones.length + ')'
                  )
                ),
                h('button', {
                  type: 'button',
                  onClick: handleConfirmSync,
                  className: 'rounded-full bg-[#0022AB] px-4 py-1.5 text-[12px] font-semibold text-white hover:bg-[#00187A] shadow-[0_4px_12px_rgba(0,34,171,0.24)]'
                }, 'Merge & Sync (' + (dedupeEnabled ? summary.dedupedDemandCount : summary.rawDemandCount) + ')')
              ),
              h('p', { className: 'text-[11.5px] text-[#64748B]' },
                'Matches existing specs by title to update status, version, dates, and blockers without creating duplicates.'
              ),
              h('div', { className: 'max-h-[210px] overflow-y-auto rounded-[10px] border border-[#E5ECF6] divide-y divide-[#EEF2F8]' },
                (dedupeEnabled ? parsed.dedupedDemands : parsed.demands).map(function (d, idx) {
                  return h('div', { key: d.title + idx, className: 'flex items-center justify-between gap-3 px-3 py-2 text-[12px]' },
                    h('div', { className: 'min-w-0 flex-1' },
                      h('div', { className: 'flex items-center gap-1.5' },
                        h('span', { className: 'rounded bg-[#E9EFFD] px-1.5 py-0.5 text-[10px] font-bold text-[#0022AB]' }, d.priority),
                        h('span', { className: 'truncate font-semibold text-[#0F172A]' }, d.title),
                        d.versionNo && h('span', { className: 'rounded-full bg-[#F1F5F9] px-2 py-0.5 text-[10.5px] font-semibold text-[#334155]' }, d.versionNo)
                      ),
                      h('div', { className: 'mt-0.5 truncate text-[11px] text-[#64748B]' },
                        [d.milestone, d.moduleText, d.acceptanceDate ? ('UAT ' + d.acceptanceDate) : '', d.releaseDate ? ('Rel ' + d.releaseDate) : ''].filter(Boolean).join(' · ')
                      )
                    ),
                    h('span', {
                      className: 'shrink-0 rounded-full px-2 py-0.5 text-[10.5px] font-semibold',
                      style: d.isReleased
                        ? { backgroundColor: '#DCFCE7', color: '#15803D' }
                        : d.rawStatus !== '未开始'
                          ? { backgroundColor: '#FEF3C7', color: '#B45309' }
                          : { backgroundColor: '#F1F5F9', color: '#64748B' }
                    }, d.rawStatus)
                  );
                })
              )
            )
          )
        )
      )
    );
  }

  window.WecomImportModal = WecomImportModal;
})();
