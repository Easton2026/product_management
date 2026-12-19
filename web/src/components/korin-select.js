(function () {
  var React = window.React;
  var ReactDOM = window.ReactDOM;
  if (!React || !ReactDOM) return;
  var h = React.createElement;
  var useState = React.useState;
  var useEffect = React.useEffect;
  var useRef = React.useRef;

  /**
   * KorinSelect — Custom Portal Dropdown (always opens cleanly BELOW the trigger, never macOS center-overlay)
   *
   * Props:
   * - value: string
   * - options: Array<{ value: string, label: string, dot?: string, disabled?: boolean }> | Array<string>
   * - onChange: function(nextValue)
   * - placeholder?: string
   * - className?: string (applied to trigger button)
   * - style?: object (applied to trigger button)
   * - menuMinWidth?: number
   * - align?: 'left' | 'right'
   * - title?: string
   * - disabled?: boolean
   */
  function KorinSelect(props) {
    var value = props.value !== undefined && props.value !== null ? String(props.value) : '';
    var rawOptions = Array.isArray(props.options) ? props.options : [];
    var onChange = props.onChange || function () {};
    var placeholder = props.placeholder || '请选择';
    var className = props.className || '';
    var style = props.style || {};
    var menuMinWidth = Number(props.menuMinWidth) || 0;
    var align = props.align || 'left';
    var title = props.title || '';
    var disabled = Boolean(props.disabled);

    var options = rawOptions.map(function (o) {
      if (o && typeof o === 'object') {
        return {
          value: o.value !== undefined && o.value !== null ? String(o.value) : '',
          label: o.label !== undefined ? String(o.label) : String(o.value || ''),
          dot: o.dot || '',
          disabled: Boolean(o.disabled)
        };
      }
      var s = String(o || '');
      return { value: s, label: s, dot: '', disabled: false };
    });

    var _open = useState(false);
    var open = _open[0], setOpen = _open[1];
    var _pos = useState({ top: 0, left: 0, width: 140, flipUp: false, bottom: 0 });
    var pos = _pos[0], setPos = _pos[1];

    var triggerRef = useRef(null);
    var menuRef = useRef(null);

    var selectedOption = options.find(function (o) { return o.value === value; }) || null;
    var displayLabel = selectedOption ? selectedOption.label : (placeholder || value || '—');

    function computePosition() {
      if (!triggerRef.current) return;
      var rect = triggerRef.current.getBoundingClientRect();
      var vw = window.innerWidth || 1280;
      var vh = window.innerHeight || 800;
      var width = Math.max(rect.width, menuMinWidth || 136);
      var spaceBelow = vh - rect.bottom - 12;
      var spaceAbove = rect.top - 12;
      var flipUp = spaceBelow < 170 && spaceAbove > spaceBelow;
      var left = align === 'right' ? (rect.right - width) : rect.left;
      if (left + width > vw - 12) left = Math.max(12, vw - width - 12);
      if (left < 12) left = 12;
      setPos({
        top: Math.round(rect.bottom + 6),
        bottom: Math.round(vh - rect.top + 6),
        left: Math.round(left),
        width: Math.round(width),
        flipUp: flipUp
      });
    }

    function toggleOpen(e) {
      e.stopPropagation();
      if (disabled) return;
      if (!open) {
        computePosition();
        setOpen(true);
      } else {
        setOpen(false);
      }
    }

    useEffect(function () {
      if (!open) return;
      function onDocMouseDown(e) {
        if (triggerRef.current && triggerRef.current.contains(e.target)) return;
        if (menuRef.current && menuRef.current.contains(e.target)) return;
        setOpen(false);
      }
      function onKeyDown(e) {
        if (e.key === 'Escape') setOpen(false);
      }
      function onScrollOrResize(e) {
        if (menuRef.current && e && e.target && menuRef.current.contains(e.target)) return;
        setOpen(false);
      }
      document.addEventListener('mousedown', onDocMouseDown, true);
      document.addEventListener('keydown', onKeyDown);
      window.addEventListener('scroll', onScrollOrResize, true);
      window.addEventListener('resize', onScrollOrResize);
      return function () {
        document.removeEventListener('mousedown', onDocMouseDown, true);
        document.removeEventListener('keydown', onKeyDown);
        window.removeEventListener('scroll', onScrollOrResize, true);
        window.removeEventListener('resize', onScrollOrResize);
      };
    }, [open]);

    var menuStyle = {
      position: 'fixed',
      left: pos.left + 'px',
      minWidth: pos.width + 'px',
      maxWidth: Math.max(320, pos.width) + 'px',
      zIndex: 9999
    };
    if (pos.flipUp) {
      menuStyle.bottom = pos.bottom + 'px';
    } else {
      menuStyle.top = pos.top + 'px';
    }

    var menuEl = open
      ? h('div', {
          ref: menuRef,
          style: menuStyle,
          onClick: function (e) { e.stopPropagation(); },
          className: 'max-h-[260px] overflow-y-auto rounded-[12px] border border-[#DCE4F2] bg-white p-1 shadow-[0_14px_36px_rgba(15,23,42,0.14),0_2px_8px_rgba(0,34,171,0.06)] animate-fadeIn'
        },
          options.map(function (opt, idx) {
            var isSelected = opt.value === value;
            return h('button', {
              key: opt.value + '_' + idx,
              type: 'button',
              disabled: opt.disabled,
              onClick: function (e) {
                e.stopPropagation();
                if (opt.disabled) return;
                setOpen(false);
                if (opt.value !== value) {
                  onChange(opt.value);
                }
              },
              className: 'flex w-full items-center justify-between gap-2 rounded-[8px] px-2.5 py-1.5 text-left text-[12px] transition-colors cursor-pointer ' + (
                opt.disabled
                  ? 'text-[#CBD5E1] cursor-not-allowed'
                  : isSelected
                    ? 'bg-[#EEF3FE] font-semibold text-[#0022AB]'
                    : 'font-medium text-[#334155] hover:bg-[#F4F7FC] hover:text-[#0F172A]'
              )
            },
              h('span', { className: 'flex min-w-0 items-center gap-2 truncate' },
                opt.dot && h('span', {
                  className: 'h-2 w-2 shrink-0 rounded-full',
                  style: { backgroundColor: opt.dot }
                }),
                h('span', { className: 'truncate' }, opt.label)
              ),
              isSelected && h('span', { className: 'shrink-0 text-[11px] font-bold text-[#0022AB]' }, '✓')
            );
          })
        )
      : null;

    return h(React.Fragment, null,
      h('button', {
        ref: triggerRef,
        type: 'button',
        title: title,
        disabled: disabled,
        onClick: toggleOpen,
        style: style,
        className: 'inline-flex items-center justify-between gap-1.5 text-left select-none ' + className
      },
        h('span', { className: 'truncate' }, displayLabel),
        h('svg', {
          className: 'h-3 w-3 shrink-0 opacity-65 transition-transform ' + (open ? 'rotate-180' : ''),
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: '2.2',
          viewBox: '0 0 24 24'
        }, h('path', { strokeLinecap: 'round', strokeLinejoin: 'round', d: 'M19 9l-7 7-7-7' }))
      ),
      menuEl && (ReactDOM.createPortal && document.body ? ReactDOM.createPortal(menuEl, document.body) : menuEl)
    );
  }

  window.KorinSelect = KorinSelect;
})();
