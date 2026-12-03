(function () {
  const SEARCH_MARK = 'data-admin-special-search-enhanced';
  let scheduled = false;

  function textOf(el) {
    return (el && el.textContent || '').toLowerCase();
  }

  function enhanceSpecialCreatePage() {
    const headings = Array.from(document.querySelectorAll('h3'));
    const targetHeading = headings.find(h => h.textContent.trim() === '选择具体事务');
    if (!targetHeading) return;

    const card = targetHeading.closest('section');
    if (!card || card.getAttribute(SEARCH_MARK) === '1') return;
    card.setAttribute(SEARCH_MARK, '1');

    const list = Array.from(card.querySelectorAll('button')).filter(btn => btn.textContent.includes('更新于'));
    const searchWrap = document.createElement('div');
    searchWrap.className = 'admin-special-search-wrap';
    searchWrap.innerHTML = `
      <span class="admin-special-search-icon">
        <svg width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
          <path stroke-linecap="round" stroke-linejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path>
        </svg>
      </span>
      <input class="admin-special-search-input" type="text" placeholder="关键词搜索事务" />
      <button class="admin-special-search-clear" type="button" aria-label="清空搜索">×</button>
    `;

    const insertAfter = card.querySelector('.flex.items-start.justify-between') || targetHeading.parentElement;
    insertAfter.insertAdjacentElement('afterend', searchWrap);

    const input = searchWrap.querySelector('input');
    const clear = searchWrap.querySelector('button');
    const apply = () => {
      const query = input.value.trim().toLowerCase();
      clear.style.display = query ? 'flex' : 'none';
      list.forEach(btn => {
        btn.style.display = !query || textOf(btn).includes(query) ? '' : 'none';
      });
    };
    input.addEventListener('input', apply);
    clear.addEventListener('click', () => {
      input.value = '';
      apply();
      input.focus();
    });
    apply();
  }

  function enhanceDateStatusRow() {
    const statusLabel = Array.from(document.querySelectorAll('span')).find(s => s.textContent.trim() === '当前状态');
    const row = statusLabel && statusLabel.closest('.grid');
    if (!row || row.classList.contains('admin-special-date-row')) return;
    row.classList.add('admin-special-date-row');
    row.querySelectorAll('input, select').forEach(el => el.classList.add('admin-special-date-control'));
    row.querySelectorAll('.floating-container').forEach(box => {
      box.classList.add('admin-special-date-field');
      const label = box.querySelector('.floating-label');
      if (label) label.classList.add('admin-special-date-label');
    });
  }

  function getAdminRows() {
    return Array.from(document.querySelectorAll('main div')).filter(el => {
      const cls = (el.className || '').toString();
      return cls.includes('grid-cols-[1fr_auto]') && cls.includes('cursor-pointer') && el.innerText && el.innerText.includes('更新于');
    });
  }

  function findTitleEl(row) {
    return Array.from(row.querySelectorAll('div')).find(el => (el.className || '').toString().includes('text-[19px]'));
  }

  function getRowTitle(row, titleEl) {
    if (row.dataset.adminOriginalTitle) return row.dataset.adminOriginalTitle;
    if (!titleEl) return '';
    const clone = titleEl.cloneNode(true);
    clone.querySelectorAll('span').forEach(s => s.remove());
    const title = clone.textContent.trim();
    if (title) row.dataset.adminOriginalTitle = title;
    return title;
  }

  function normalizeSpecialName(name) {
    if (!name) return '';
    return name.endsWith('专项') ? name : `${name}专项`;
  }

  function isAdminPrimaryList() {
    return Array.from(document.querySelectorAll('h1')).some(h => h.textContent.trim() === '??');
  }

  function enhanceAdminListSemantics() {
    if (!isAdminPrimaryList()) return;
    const rows = getAdminRows();
    if (!rows.length) return;

    const rowData = rows.map(row => {
      const titleEl = findTitleEl(row);
      const metaWrap = titleEl && titleEl.nextElementSibling;
      const metaPill = metaWrap && metaWrap.querySelector('span');
      const title = getRowTitle(row, titleEl);
      const rawMetaText = row.dataset.adminOriginalMeta || (metaPill ? metaPill.textContent.trim() : '');
      if (metaPill && !row.dataset.adminOriginalMeta) row.dataset.adminOriginalMeta = rawMetaText;
      const isSpecial = rawMetaText === '行政专项' || row.dataset.adminListType === 'special';
      return { row, titleEl, metaPill, rawMetaText, title, isSpecial };
    }).filter(x => x.titleEl && x.metaPill && x.title);

    const specialCounts = {};
    rowData.filter(x => x.isSpecial).forEach(x => { specialCounts[x.title] = 0; });
    rowData.filter(x => !x.isSpecial).forEach(x => {
      const raw = x.rawMetaText.replace(/^归属于\s*/, '').replace(/专项$/, '');
      Object.keys(specialCounts).forEach(sp => {
        if (raw === sp || normalizeSpecialName(raw) === normalizeSpecialName(sp)) specialCounts[sp] += 1;
      });
    });

    rowData.forEach(x => {
      if (x.isSpecial) {
        x.row.dataset.adminListType = 'special';
        if (!x.titleEl.querySelector('.admin-list-title-pill')) {
          const arrow = x.titleEl.querySelector('span:last-child');
          x.titleEl.textContent = '';
          const pill = document.createElement('span');
          pill.className = 'admin-list-title-pill';
          pill.textContent = '行政专项';
          const text = document.createElement('span');
          text.className = 'admin-list-title-text';
          text.textContent = x.title;
          x.titleEl.appendChild(pill);
          x.titleEl.appendChild(text);
          if (arrow) x.titleEl.appendChild(arrow);
        }
        const nextText = `已包含 ${specialCounts[x.title] || 0} 条事务`;
        if (x.metaPill.textContent !== nextText) x.metaPill.textContent = nextText;
        if (x.metaPill.className !== 'admin-list-sub-pill') x.metaPill.className = 'admin-list-sub-pill';
      } else {
        const belongs = normalizeSpecialName(x.rawMetaText.replace(/^归属于\s*/, ''));
        const nextText = belongs ? `归属于 ${belongs}` : '非专项事务';
        if (x.metaPill.textContent !== nextText) x.metaPill.textContent = nextText;
        if (x.metaPill.className !== 'admin-list-sub-pill') x.metaPill.className = 'admin-list-sub-pill';
      }
    });
  }

  function run() {
    scheduled = false;
    enhanceSpecialCreatePage();
    enhanceAdminListSemantics();
  }

  function scheduleRun() {
    if (scheduled) return;
    scheduled = true;
    window.setTimeout(run, 80);
  }

  const observer = new MutationObserver(scheduleRun);
  observer.observe(document.documentElement, { childList: true, subtree: true });
  window.addEventListener('load', scheduleRun);
  document.addEventListener('click', scheduleRun, true);
  window.setInterval(scheduleRun, 1200);
  scheduleRun();
})();

