// GET /api/inflation?codes=TUR,USA,EURO
// Annual CPI inflation (% change, period average) from the IMF World Economic Outlook
// via the IMF DataMapper API, fetched server-side. Returns, per country, the value for
// the current year (IMF estimate) plus the previous year (actual where available).
// Cached at the edge for 24 hours.

module.exports = async function handler(req, res) {
  const raw = String((req.query && req.query.codes) || 'TUR,USA');
  const codes = [...new Set(raw.split(',').map(s => s.trim().toUpperCase()).filter(s => /^[A-Z]{3,4}$/.test(s)))].slice(0, 80);
  if (!codes.length) return res.status(400).json({ error: 'codes required' });

  const year = new Date().getUTCFullYear();
  const periods = [year - 1, year].join(',');
  const url = `https://www.imf.org/external/datamapper/api/v1/PCPIPCH/${codes.join('/')}?periods=${periods}`;
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 15000);
    const r = await fetch(url, { signal: ctrl.signal, headers: { Accept: 'application/json' } });
    clearTimeout(timer);
    if (!r.ok) return res.status(502).json({ error: `IMF ${r.status}` });
    const j = await r.json();
    const series = (j && j.values && j.values.PCPIPCH) || {};
    const out = {};
    for (const [code, byYear] of Object.entries(series)) {
      const cur = byYear[String(year)], prev = byYear[String(year - 1)];
      if (Number.isFinite(cur)) out[code] = { value: cur, year: year, prev: Number.isFinite(prev) ? prev : null };
      else if (Number.isFinite(prev)) out[code] = { value: prev, year: year - 1, prev: null };
    }
    res.setHeader('Cache-Control', 's-maxage=86400, stale-while-revalidate=604800');
    return res.status(200).json({ source: 'IMF WEO (DataMapper PCPIPCH)', fetchedAt: new Date().toISOString(), inflation: out });
  } catch (e) {
    return res.status(502).json({ error: 'IMF unavailable', detail: e.name });
  }
};
