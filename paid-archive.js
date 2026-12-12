(() => {
  const prefix = 'hwadam_saju_archive_v1:';
  const week = 7 * 86400000;
  const valid = id => /^RPT-[A-Za-z0-9_-]{10,80}$/.test(id);
  function read(key) {
    try { return JSON.parse(localStorage.getItem(key)) || {}; } catch { return {}; }
  }
  function get(id) {
    const entry = read(prefix + id);
    if (entry.until > Date.now() && entry.report?.reportId === id) return entry.report;
    try { localStorage.removeItem(prefix + id); } catch {}
  }
  function save(report, approvedAt) {
    const id = report?.reportId, until = Date.parse(approvedAt) + week;
    if (!valid(id) || !report.answer || !(until > Date.now())) return false;
    try {
      localStorage.setItem(prefix + id, JSON.stringify({until, report}));
      return true;
    } catch { return false; }
  }
  function clean() {
    try {
      try {
        const snap=JSON.parse(sessionStorage.getItem('hwadam_checkout_snapshot'));
        if(snap && snap.at+3600000<Date.now()) sessionStorage.removeItem('hwadam_checkout_snapshot');
      } catch {}
      for (const key of Object.keys(localStorage)) {
        if (key.startsWith(prefix)) get(key.slice(prefix.length));
      }
      const last = read('hwadam_last_ai_consult');
      const item = read('hwadam_report_entitlements')[last.reportId];
      if (item?.token && valid(last.reportId) && !/^(annual-membership|face-|palm-)/.test(item.productId || '')) {
        if (Date.parse(item.approvedAt) + week <= Date.now()) localStorage.removeItem('hwadam_last_ai_consult');
        else if (!get(last.reportId)) save(last, item.approvedAt);
      }
    } catch {}
  }
  window.hwadamArchive = {get, save, clean, week};
  clean();
  window.addEventListener('pageshow', clean);
})();