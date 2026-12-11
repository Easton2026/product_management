window.__ModuleLoader__.load({
  id: 'dsh-korin-desk',
  factory(require) {
    const React = require('react');
    const h = React.createElement;
    const useSyncExternalStore = React.useSyncExternalStore;
    const exports = {};

    const PANEL_ID = 'korin-desk';
    const ENTRY_URL = '/korin-desk/index.html';

    function KorinIcon(props) {
      const size = (props && props.size) || 18;
      return h(
        'svg',
        {
          width: size,
          height: size,
          viewBox: '0 0 24 24',
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 1.9,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          'aria-hidden': 'true',
        },
        h('rect', { x: 3, y: 4, width: 18, height: 16, rx: 3 }),
        h('path', { d: 'M8 9h8' }),
        h('path', { d: 'M8 13h5' }),
        h('circle', { cx: 16.5, cy: 13.5, r: 1.5, fill: 'currentColor', stroke: 'none' })
      );
    }

    function KorinDeskWorkbench(props) {
      const hidden = Boolean(props && props.hidden);
      const iframeRef = React.useRef(null);

      React.useEffect(() => {
        if (hidden) return undefined;
        const onKeyDown = (e) => {
          if (!(e.metaKey || e.ctrlKey) || e.altKey) return;
          const activeEl = document.activeElement;
          if (
            activeEl &&
            activeEl !== iframeRef.current &&
            (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA' || activeEl.tagName === 'SELECT' || activeEl.isContentEditable)
          ) {
            return;
          }
          const k = e.key;
          const c = e.code;
          let action = '';
          if (k === '-' || k === '_' || c === 'Minus' || c === 'NumpadSubtract') action = 'out';
          else if (k === '=' || k === '+' || c === 'Equal' || c === 'NumpadAdd') action = 'in';
          else if (k === '0' || c === 'Digit0' || c === 'Numpad0') action = 'reset';
          if (!action) return;
          const win = iframeRef.current && iframeRef.current.contentWindow;
          if (!win) return;
          e.preventDefault();
          e.stopPropagation();
          try {
            win.postMessage({ type: 'korin-desk:zoom', action }, window.location.origin);
          } catch {}
        };
        window.addEventListener('keydown', onKeyDown, true);
        return () => window.removeEventListener('keydown', onKeyDown, true);
      }, [hidden]);

      return h(
        'div',
        {
          style: {
            width: '100%',
            height: '100%',
            minHeight: 0,
            display: hidden ? 'none' : 'flex',
            flexDirection: 'column',
            background: '#F5F7FC',
            overflow: 'hidden',
          },
        },
        h('iframe', {
          ref: iframeRef,
          src: ENTRY_URL,
          title: 'Korin Desk',
          style: {
            width: '100%',
            height: '100%',
            flex: 1,
            border: 0,
            display: 'block',
            background: '#F5F7FC',
          },
        })
      );
    }

    function MainPanelEntry(props) {
      const ctx = props.ctx;
      const store = ctx.layout && ctx.layout.panelInfo;
      const active = store
        ? useSyncExternalStore(
            (fn) => store.subscribe(fn),
            () => store.getSnapshot().activePanelId === PANEL_ID
          )
        : true;
      const mountedRef = React.useRef(false);
      if (active) mountedRef.current = true;
      if (!mountedRef.current) return null;
      return h(KorinDeskWorkbench, { hidden: !active });
    }

    function registerBetterSidebarTab(ctx) {
      const attach = (targetCtx) => {
        const betterSidebar = targetCtx.betterSidebar || (typeof targetCtx.get === 'function' ? targetCtx.get('betterSidebar') : null);
        if (typeof betterSidebar?.registerTab === 'function') {
          targetCtx.effect(
            () =>
              betterSidebar.registerTab({
                id: `${PANEL_ID}:workbench`,
                title: () => 'Korin Desk',
                description: () => '产品需求、版本规划、周会与发版资料工作台',
                icon: (size) => h(KorinIcon, { size }),
                order: 62,
                single: true,
                component: KorinDeskWorkbench,
              }),
            'dsh-korin-desk: better-sidebar tab'
          );
        }
      };

      try {
        if (typeof ctx.inject === 'function') {
          ctx.inject(['betterSidebar'], attach);
        } else {
          attach(ctx);
        }
      } catch (error) {
        console.warn('[dsh-korin-desk] better-sidebar tab skipped:', error);
      }
    }

    exports.inject = ['slots', 'layout'];
    exports.apply = function apply(ctx) {
      const BoundPanel = () => h(MainPanelEntry, { ctx });

      ctx.slots.inject('main', () =>
        ctx.slots.register({ name: 'main', key: PANEL_ID }, BoundPanel)
      );

      ctx.slots.inject('sidebar.panellist', () =>
        ctx.slots.register(
          { name: 'sidebar.panellist', id: PANEL_ID, label: 'Korin Desk', order: 6 },
          KorinIcon
        )
      );

      registerBetterSidebarTab(ctx);

      ctx.effect(() => {
        return () => {
          if (ctx.layout?.panelInfo?.getSnapshot?.().activePanelId === PANEL_ID) {
            ctx.layout.selectPanel(null);
          }
        };
      }, 'dsh-korin-desk: lifecycle');
    };

    return exports;
  },
});
