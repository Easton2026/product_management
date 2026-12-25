// Weekly view only. Derive presentation groups without modifying saved reviews or specs.
(function () {
  const h = window.React.createElement;
  const tr = (en, zh) => window.KorinI18n?.isZh() ? zh : en;
  const statusText = s => window.KorinLabels?.status?.(s) || s;
  const clean = value => String(value || '').replace(/\s+/g, ' ').trim();
  const distinct = values => [...new Set(values.map(clean).filter(Boolean))];
  const riskMarker = /【(?:卡点(?:\s*[/／]\s*备注)?|阻塞|阻断|风险)】/;
  const dateMarker = /(?:验收日|上线日|验收日期|上线日期)\s*[：:]\s*\d{4}-\d{1,2}-\d{1,2}/;

  function splitNote(value) {
    const parts = clean(value).split(riskMarker);
    return {
      summary: parts[0].split(dateMarker)[0].trim(),
      notes: parts.slice(1).map(part => part.split(dateMarker)[0].trim())
    };
  }

  function notes(values) {
    return distinct(values).filter(s => !/^(?:[-—/]+|无|暂无|无卡点|暂无卡点|无阻塞|已解决|已解除|none|n\/a)[。.!！]?$/i.test(s));
  }

  // Prefer the intent in the title over a broad module such as "platform services".
  const topics = [
    [/性能|提速|加速|响应速度|加载速度|performance/i, 'Performance', '性能优化'],
    [/主数据|物料|客户公司|供应商档案|行政区划|数据同步|基础资料|master data/i, 'Master data', '主数据'],
    [/账号|帐号|登录|登陆|授权|权限|认证|密码|改密|单点登录|用户激活|隐私政策|\b(?:sso|oauth|login)\b/i, 'Accounts & access', '账号与权限'],
    [/报表|看板|统计分析|数据分析|dashboard/i, 'Reports & analytics', '报表分析'],
    [/消息|通知|提醒|订阅|notification/i, 'Notifications', '消息通知'],
    [/接口|网关|对接|集成|\b(?:MCP|API)\b/i, 'Integrations', '接口集成']
  ];

  function classify(row) {
    const topic = topics.find(([pattern]) => pattern.test(row.title));
    if (topic) return { label: tr(topic[1], topic[2]), order: topics.indexOf(topic) };
    const moduleName = clean(row.moduleName).split(/[,，、/]/)[0].trim();
    return { label: moduleName || tr('Other specs', '其他需求'), order: moduleName ? topics.length : topics.length + 1 };
  }

  function themeSummary(rows) {
    // Shorten common title patterns, keeping other titles intact and accessible.
    const perf = rows.every(r => /性能(优化|提升)$/.test(r.title));
    const names = distinct(rows.map(({ title }) => title
      .replace(/(?:性能优化|性能提升)$/, '')
      .replace(/^(.+?)新增(.+?)字段$/, '$1$2')
      .replace(/链接地址支持自定义选择$/, '自定义跳转')
      .replace(/^用户账号支持(.+?)选择与个人设置维护$/, '个人$1')
      .replace(/^(.+?)授权增加多租户授权及切换$/, '$1多租户授权与切换')
      .replace(/^.*(?:登录|登陆).*隐私政策.*(?:同意|勾选).*$/, '登录协议确认')
      .replace(/数据同步优化$/, '数据同步') || title));
    const shown = [];
    for (const name of names) {
      if (shown.length && (shown.join('、').length + name.length > 40 || shown.length === 4)) break;
      shown.push(name);
    }
    const more = names.length - shown.length;
    const text = shown.join(/[\u4e00-\u9fff]/.test(shown.join('')) ? '、' : ', ');
    if (perf && !more) return '优化' + text + '的响应速度';
    return text + (more ? tr(' +' + more + ' more', ' 等') : '');
  }

  const STATUS_RANK = {
    '已上线': 1, '已发布': 1,
    '验收中': 2,
    '测试中': 3,
    '研发中': 4, '开发中': 4,
    '需求中': 5,
    '规划中': 6
  };

  function statusRank(name) {
    const s = clean(name);
    if (!s) return 99;
    if (STATUS_RANK[s]) return STATUS_RANK[s];
    if (/已上线|已发布/.test(s)) return 1;
    if (/验收/.test(s)) return 2;
    if (/测试|提测|联调/.test(s)) return 3;
    if (/待研发/.test(s)) return 5;
    if (/研发|开发/.test(s)) return 4;
    if (/需求|评审|设计|方案/.test(s)) return 5;
    if (/规划/.test(s)) return 6;
    return 50;
  }

  function groupStatusRank(group) {
    let best = 99;
    for (const s of group.states.keys()) {
      const r = statusRank(s);
      if (r < best) best = r;
    }
    return best;
  }

  function groupReleases(data) {
    const byVersion = new Map();
    const seen = new Set();
    for (const row of [...(data.launchedOrReady || []), ...(data.inProgress || [])]) {
      if (!row) continue;
      const id = row.itemId == null ? row.key : String(row.itemId);
      if (id && seen.has(id)) continue;
      if (id) seen.add(id);
      // A release may span systems. Keep fully qualified release names together,
      // but disambiguate bare version numbers and unassigned specs by system.
      const version = clean(row.versionNo);
      const qualified = version.match(/^(.+?)\s+(v\s*\d+(?:\.\d+)+.*)$/i);
      const system = qualified ? qualified[1] : clean(row.releaseSystem || row.system);
      const key = JSON.stringify([system, version]);
      if (!byVersion.has(key)) {
        byVersion.set(key, { key, system, version, rows: [], business: [], issues: new Map(), topics: new Map() });
      }
      const group = byVersion.get(key);
      const parsed = splitNote(row.summary);
      const item = { ...row, title: clean(row.title) || tr('Untitled', '未命名需求'), summary: parsed.summary,
        status: clean(row.status) || clean(row.versionStatus) };
      group.rows.push(item);
      group.business.push(...(Array.isArray(row.businessGroups) ? row.businessGroups : []));
      const blockers = Array.isArray(row.blockers) ? row.blockers : [];
      for (const note of notes([...blockers, ...parsed.notes])) {
        if (!group.issues.has(note)) group.issues.set(note, []);
        group.issues.get(note).push(item);
      }
      const tag = classify(item);
      if (!group.topics.has(tag.label)) group.topics.set(tag.label, { ...tag, rows: [] });
      group.topics.get(tag.label).rows.push(item);
    }
    const groups = [...byVersion.values()];
    for (const group of groups) {
      group.business = distinct(group.business);
      group.rows.sort((a, b) => statusRank(a.status) - statusRank(b.status));
      group.themes = [...group.topics.values()].sort((a, b) => a.order - b.order);
      group.states = new Map();
      for (const {status} of group.rows) {
        if (status) group.states.set(status, (group.states.get(status) || 0) + 1);
      }
    }
    return groups.sort((a, b) =>
      Number(!a.version) - Number(!b.version) ||
      groupStatusRank(a) - groupStatusRank(b) ||
      Number(b.issues.size > 0) - Number(a.issues.size > 0));
  }

  function briefDescription(row) {
    if (row.summary === row.title) return '';
    if (row.summary.length <= 64) return row.summary;
    return row.summary.match(/^.{6,60}?[。；，,;]/)?.[0].replace(/[；，,;]$/, '') || '';
  }

  function SpecLink({ row, onOpenItem, liveIds }) {
    if (!liveIds.has(String(row.itemId))) return h('span', null, row.title);
    return h('button', { type: 'button', className: 'kw-spec', onClick: () => onOpenItem(row.itemId) }, row.title);
  }

  function Status({ name, count }) {
    const tone = { '验收中': 'uat', '已上线': 'released', '测试中': 'qa', '研发中': 'dev' }[name] || 'neutral';
    return h('span', { className: 'kw-status kw-' + tone }, statusText(name), count ? ' ' + count : '');
  }

  function CoordinationNote({ note }) {
    const permission = /安全|权限|访问控制/.test(note) && /没让过|未开通|没有开通|未放行|未通过|未开放|被拒/.test(note);
    return h('div', null,
      h('strong', null, tr('Needs attention', '需协调')), note,
      permission && h('div', { className: 'kw-next' },
        tr('Suggested follow-up: confirm access requirements and timing.', '建议确认访问放行条件和时间。'))
    );
  }

  function SpecRows({ group, links }) {
    const flagged = new Set([...group.issues.values()].flat());
    const topic = new Map(group.themes.flatMap(t => t.rows.map(row => [row, t.label])));
    return h('div', { className: 'kw-list' }, group.rows.map(row => {
      const issue = flagged.has(row);
      const live = links.liveIds.has(String(row.itemId));
      const notes = issue ? [...group.issues].filter(([, rows]) => rows.includes(row)).map(([note]) => note) : [];
      return h('details', { key: row.key || row.itemId },
        h('summary', null, h('span', { className: 'kw-subject' }, row.title),
          group.states.size > 1 && row.status && h(Status, { name: row.status }),
          h('span', { className: issue ? 'kw-warning' : 'kw-label' }, issue ? tr('Discuss', '需协调') : topic.get(row))),
        h('div', {className: 'kw-detail'},
          row.summary && row.summary !== row.title && h('p', null, row.summary),
          notes.map(note => h('p', { key: note, className: 'kw-warning' }, note)),
          live ? h('button', { type: 'button', onClick: () => links.onOpenItem(row.itemId) },
            tr('View spec →', '查看需求详情 →')) : !row.summary && !issue && tr('No details archived.', '未归档说明。')));
    }));
  }

  function Release({ group, links, onOpenVersion }) {
    const solo = group.rows.length === 1 ? group.rows[0] : null;
    const name = group.version;
    const system = group.system;
    const label = system && name.startsWith(system + ' ') ? name.slice(system.length).trim() : name;
    const mixed = group.states.size > 1;
    const size = group.rows.length;
    return h('section', { className: 'kw-release' },
      h('div', { className: 'kw-head' },
        h('h4', null,
          links.embedded && h('svg', { width: 17, height: 17, viewBox: '0 0 24 24', fill: 'none',
            stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true },
            h('path', { d: 'M12 2.5 2 8l10 5.5L22 8 12 2.5ZM2 12.5 12 18l10-5.5M2 17l10 5 10-5' })),
          name
          ? h('button', { className: 'kw-version', type: 'button', onClick: () => onOpenVersion(name) },
              system || null, label && h('b', null, label))
          : [system, tr('Unassigned', '未关联版本')].filter(Boolean).join(' · ')),
        [...group.states].map(([s, n]) => h(Status, { key: s, name: s, count: mixed ? n : 0 })),
        h('span', { className: 'kw-count' }, tr(size + (size === 1 ? ' spec' : ' specs'), size + ' 条需求'))
      ),
      group.business.length > 0 && h('div', { className: 'kw-impact' }, tr('Impact', '涉及业务方'),
        h('span', null, group.business.join('、'))),
      links.bySpec && h(SpecRows, { group, links }),
      !links.bySpec && solo && h('div', { className: 'kw-copy' },
        h(SpecLink, { row: solo, ...links }),
        briefDescription(solo) && h('span', null, briefDescription(solo))
      ),
      !links.embedded && group.issues.size > 0 && h('aside', null,
        h('svg', { width: 17, height: 17, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true },
          h('path', {d: 'M10.3 4.2 2 18.5A2 2 0 0 0 3.7 21h16.6a2 2 0 0 0 1.7-2.5L13.7 4.2a2 2 0 0 0-3.4 0Z'}),
          h('path', {d: 'M12 9v4.5m0 3.6v.1'})),
        h('div', null, [...group.issues].map(([note, sources]) =>
          h('div', { key: note, className: 'kw-note' },
            h(CoordinationNote, {note}),
            !solo && h('div', { className: 'kw-sources' }, sources.map(row =>
              h(SpecLink, { key: row.key || row.itemId, row, ...links })))
          )))
      ),
      !links.bySpec && !solo && h('div', { className: 'kw-groups' }, group.themes.map(theme =>
        h('details', { key: theme.label },
          h('summary', null,
            h('span', { className: 'kw-theme' }, theme.label, h('small', null, theme.rows.length)),
            h('span', { className: 'kw-desc' }, themeSummary(theme.rows))),
          h('ul', null, theme.rows.map(row =>
            h('li', { key: row.key || row.itemId },
              h(SpecLink, { row, ...links }),
              mixed && row.status && h(Status, { name: row.status }),
              !links.liveIds.has(String(row.itemId)) && row.summary && h('div', {className:'kw-desc'}, row.summary))
          ))
        )))
    );
  }

  function WeeklyReleaseBrief({ groups, items, onOpenItem, onOpenVersion, embedded, bySpec }) {
    const links = { embedded, bySpec, onOpenItem, liveIds: new Set(items.map(it => String(it.id))) };
    const count = groups.reduce((sum, g) => sum + g.rows.length, 0);
    const versions = groups.filter(g => g.version).length;
    return h('section', { className: 'kw-report' },
      !embedded && h('header', null, h('h3', null, tr('Weekly releases & specs', '本周版本进展')),
        h('span', null, tr(versions + (versions === 1 ? ' release' : ' releases') + ' · ' + count + (count === 1 ? ' spec' : ' specs'),
          versions + ' 个版本 · ' + count + ' 条需求'))),
      count === 0 && h('div', { className: 'kw-empty' }, tr('No specs this week', '本周暂无需求进展')),
      groups.map(group => h(Release, { key: group.key, group, links, onOpenVersion }))
    );
  }

  window.KorinWeeklyBrief = { WeeklyReleaseBrief, groupReleases, splitNote, notes };
})();
