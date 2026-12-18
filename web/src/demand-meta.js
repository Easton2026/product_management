(function () {
  function localStamp(date = new Date()) {
    const pad = n => String(n).padStart(2, '0');
    return {
      created_at: [date.getFullYear(), pad(date.getMonth() + 1), pad(date.getDate())].join('-'),
      created_time: pad(date.getHours()) + ':' + pad(date.getMinutes())
    };
  }

  function read(item) {
    const fields = item.demand_fields || {};
    const requester = String(fields.requester || '').trim();
    const date = String(item.created_at || fields.created_at || '').trim();
    if (date) {
      const time = item.created_time && date.length === 10 ? ' ' + item.created_time : '';
      return { requester, created: date + time, inferred: false };
    }
    // Older sub-spec IDs used Date.now() plus a four-character suffix.
    const match = fields.parent_id && /^(\d{13})_[a-z0-9]{4}$/.exec(String(item.id));
    if (match) {
      const stamp = localStamp(new Date(Number(match[1])));
      return { requester, created: stamp.created_at + ' ' + stamp.created_time, inferred: true };
    }
    return { requester, created: '', inferred: false };
  }

  window.KorinDemandMeta = { localStamp, read };
})();
