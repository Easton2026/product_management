(function () {
  var React = window.React;
  if (!React) return;
  var h = React.createElement;
  var useRef = React.useRef;

  function CalendarIcon(props) {
    var className = props.className || 'h-3.5 w-3.5 shrink-0';
    return h('svg', {
      viewBox: '0 0 16 16',
      fill: 'none',
      stroke: 'currentColor',
      strokeWidth: '1.4',
      strokeLinecap: 'round',
      strokeLinejoin: 'round',
      className: className,
      'aria-hidden': 'true'
    },
      h('rect', { x: '2', y: '3', width: '12', height: '11', rx: '2' }),
      h('path', { d: 'M5.3 1.7v2.4M10.7 1.7v2.4M2 6.5h12' })
    );
  }

  /**
   * 统一极简日期选择器：
   * - 未选日期时显示浅灰「请选择」，绝不露出浏览器原生的「年 /月/日」占位符
   * - 点击任意区域直接弹出原生日期面板
   * - 已选日期时支持悬停一键「×」清空
   */
  function KorinDateInput(props) {
    var rawVal = String(props.value || '').trim().slice(0, 10);
    var hasValue = /^\d{4}-\d{2}-\d{2}$/.test(rawVal);
    var shownValue = hasValue && typeof props.formatValue === 'function' ? String(props.formatValue(rawVal)) : rawVal;
    var onChange = props.onChange || function () {};
    var placeholder = props.placeholder || 'Select date';
    var className = props.className || 'h-[34px] w-full rounded-[10px] border border-[#D4DFEE] bg-white px-2.5 text-[12px]';
    var valueClassName = props.valueClassName || (props.dark ? 'font-medium text-white' : 'font-medium text-[#334155]');
    var placeholderClassName = props.placeholderClassName || (props.dark ? 'font-normal text-white/65' : 'font-normal text-[#94A3B8]');
    var showIcon = props.showIcon !== undefined ? props.showIcon : true; // true | false | 'hover'
    var clearable = props.clearable !== false;
    var dark = Boolean(props.dark);
    var title = props.title || (hasValue ? rawVal : placeholder);

    var inputRef = useRef(null);

    function handleClear(e) {
      e.preventDefault();
      e.stopPropagation();
      onChange('');
    }

    var iconCls = 'h-3.5 w-3.5 shrink-0 pointer-events-none transition-opacity ' +
      (dark ? 'text-white/70' : 'text-[#94A3B8]') +
      (showIcon === 'hover' ? ' opacity-0 group-hover:opacity-100' : '');

    return h('div', {
      title: title,
      className: 'lk-date-box group relative inline-flex items-center justify-between gap-1.5 select-none transition-colors ' + className
    },
      h('span', {
        className: 'truncate tabular-nums pointer-events-none ' + (hasValue ? valueClassName : placeholderClassName)
      }, hasValue ? shownValue : placeholder),

      h('div', { className: 'flex shrink-0 items-center' },
        hasValue && clearable && h('button', {
          type: 'button',
          title: 'Clear date',
          onClick: handleClear,
          className: 'relative z-20 hidden group-hover:flex h-4 w-4 items-center justify-center rounded-full text-[12px] leading-none transition-colors ' +
            (dark ? 'text-white/85 hover:bg-white/20 hover:text-white' : 'text-[#94A3B8] hover:bg-[#E2E8F0] hover:text-[#0F172A]')
        }, '×'),
        showIcon && h(CalendarIcon, {
          className: iconCls + (hasValue && clearable ? ' group-hover:hidden' : '')
        })
      ),

      h('input', {
        ref: inputRef,
        type: 'date',
        value: hasValue ? rawVal : '',
        onChange: function (e) { onChange(e.target.value || ''); },
        className: 'lk-date-native-overlay'
      })
    );
  }

  window.KorinDateInput = KorinDateInput;
})();
