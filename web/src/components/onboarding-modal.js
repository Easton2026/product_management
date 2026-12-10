(function () {
  var React = window.React;
  var ReactDOM = window.ReactDOM;
  if (!React || !ReactDOM) return;
  var h = React.createElement;
  var useState = React.useState;
  var useRef = React.useRef;

  function OnboardingModal(props) {
    var open = Boolean(props.open);
    var onComplete = props.onComplete || function () {};
    var onSkip = props.onSkip || function () {};

    var _rows = useState([{ id: '', label: '', description: '' }]);
    var rows = _rows[0], setRows = _rows[1];
    var _saving = useState(false);
    var saving = _saving[0], setSaving = _saving[1];
    var _error = useState('');
    var error = _error[0], setError = _error[1];
    var firstInputRef = useRef(null);

    if (!open) return null;

    function updateRow(idx, field, val) {
      setError('');
      setRows(function (prev) {
        return prev.map(function (r, i) {
          if (i !== idx) return r;
          var next = Object.assign({}, r);
          next[field] = val;
          return next;
        });
      });
    }

    function addRow() {
      setRows(function (prev) { return prev.concat([{ id: '', label: '', description: '' }]); });
    }

    function removeRow(idx) {
      setRows(function (prev) {
        if (prev.length <= 1) return prev;
        return prev.filter(function (_, i) { return i !== idx; });
      });
    }

    function handleSubmit(e) {
      e.preventDefault();
      var cleaned = [];
      var seen = {};
      rows.forEach(function (r) {
        var name = String(r.id || '').trim();
        if (!name || seen[name]) return;
        seen[name] = true;
        var shortLabel = String(r.label || '').trim() || name;
        var description = String(r.description || '').trim();
        cleaned.push({ id: name, label: shortLabel, description: description });
      });
      if (!cleaned.length) {
        setError('Please enter at least one system name (e.g. Sky, Control Tower).');
        return;
      }
      setSaving(true);
      Promise.resolve(onComplete(cleaned))
        .then(function () { setSaving(false); })
        .catch(function (err) {
          setSaving(false);
          setError((err && err.message) || 'Failed to save systems');
        });
    }

    var modalEl = h('div', {
      style: { position: 'fixed', inset: 0, zIndex: 200 },
      className: 'flex items-center justify-center bg-slate-900/25 backdrop-blur-[2px] p-6'
    },
      h('form', {
        onSubmit: handleSubmit,
        className: 'w-full max-w-[520px] overflow-hidden rounded-[22px] border border-[#DCE4F2] bg-white shadow-[0_28px_80px_rgba(15,23,42,0.22)] animate-fadeIn'
      },
        h('div', { className: 'border-b border-[#EEF2F8] bg-gradient-to-r from-[#EEF3FE] via-[#F7F9FF] to-white px-6 py-5' },
          h('div', { className: 'inline-flex items-center rounded-full bg-[#0022AB] px-2.5 py-0.5 text-[10px] font-bold tracking-wide text-white uppercase' }, 'Welcome to Korin Desk'),
          h('h2', { className: 'mt-2 text-[20px] font-bold tracking-[-0.02em] text-[#0F172A]' }, 'Set up your product system(s)'),
          h('p', { className: 'mt-1 text-[12.5px] text-[#64748B] leading-relaxed' }, 'Enter the system or product line(s) you manage (e.g. Sky, Control Tower). You can add or edit systems anytime in Systems, Modules & Milestones.')
        ),

        h('div', { className: 'px-6 py-5 space-y-3' },
          rows.map(function (r, idx) {
            return h('div', { key: idx, className: 'rounded-[12px] border border-[#E6ECF5] bg-[#FAFBFD] p-2.5 space-y-2' },
              h('div', { className: 'flex items-center gap-2' },
                h('input', {
                  ref: idx === 0 ? firstInputRef : null,
                  type: 'text',
                  autoFocus: idx === 0,
                  value: r.id,
                  onChange: function (e) { updateRow(idx, 'id', e.target.value); },
                  placeholder: idx === 0 ? 'System name (e.g. Sky)' : 'Another system name...',
                  className: 'h-9 flex-1 rounded-[9px] border border-[#D4DFEE] bg-white px-3 text-[13px] font-medium text-[#0F172A] placeholder:font-normal placeholder:text-[#94A3B8] focus:border-[#0022AB] outline-none'
                }),
                h('input', {
                  type: 'text',
                  value: r.label,
                  onChange: function (e) { updateRow(idx, 'label', e.target.value); },
                  placeholder: 'Short tag (optional)',
                  className: 'h-9 w-[136px] rounded-[9px] border border-[#D4DFEE] bg-white px-2.5 text-[12px] text-[#334155] placeholder:text-[#94A3B8] focus:border-[#0022AB] outline-none'
                }),
                rows.length > 1 && h('button', {
                  type: 'button',
                  onClick: function () { removeRow(idx); },
                  className: 'flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[15px] text-[#94A3B8] hover:bg-[#FEF2F2] hover:text-[#DC2626] transition cursor-pointer'
                }, '×')
              ),
              h('input', {
                type: 'text',
                value: r.description || '',
                onChange: function (e) { updateRow(idx, 'description', e.target.value); },
                placeholder: 'Scope / AI routing hint (optional, helps AI classify specs)',
                className: 'h-8 w-full rounded-[8px] border border-[#E2E8F4] bg-white px-2.5 text-[11.5px] text-[#475569] placeholder:text-[#94A3B8] focus:border-[#0022AB] outline-none'
              })
            );
          }),

          h('button', {
            type: 'button',
            onClick: addRow,
            className: 'inline-flex items-center gap-1 rounded-full border border-dashed border-[#C7D7FE] bg-[#F5F8FF] px-3 py-1 text-[11.5px] font-semibold text-[#0022AB] hover:bg-[#EEF3FE] transition cursor-pointer'
          }, '+ Add another system'),

          error && h('div', { className: 'rounded-[10px] border border-[#FECDD3] bg-[#FFF1F2] px-3 py-2 text-[12px] font-medium text-[#BE123C]' }, error)
        ),

        h('div', { className: 'flex items-center justify-between gap-3 border-t border-[#EEF2F8] bg-[#FAFBFD] px-6 py-3.5' },
          h('button', {
            type: 'button',
            onClick: onSkip,
            className: 'text-[12px] font-medium text-[#64748B] hover:text-[#0F172A] transition cursor-pointer'
          }, 'Skip for now'),
          h('button', {
            type: 'submit',
            disabled: saving,
            className: 'inline-flex h-9 items-center rounded-full bg-[#0022AB] px-5 text-[12.5px] font-semibold text-white shadow-[0_4px_14px_rgba(0,34,171,0.25)] hover:bg-[#00187A] disabled:opacity-50 transition cursor-pointer'
          }, saving ? 'Saving...' : 'Start Using Korin Desk →')
        )
      )
    );

    return ReactDOM.createPortal && document.body ? ReactDOM.createPortal(modalEl, document.body) : modalEl;
  }

  window.OnboardingModal = OnboardingModal;
})();
