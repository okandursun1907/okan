// GET /api/rates?areas=TR,US,XM
// Fetches the latest central bank policy rates from the BIS (Bank for International
// Settlements) WS_CBPOL dataset server-side (no browser CORS issues) and returns
// { source, fetchedAt, rates: { TR: { value, date }, ... } }.
// Cached at the edge for 6 hours.

const SOURCES = (areas) => {
  const key = areas.join('+');
  return [
    // BIS SDMX REST v2
    {
      url: `https://stats.bis.org/api/v2/data/dataflow/BIS/WS_CBPOL/1.0/D.${key}?lastNObservations=10&detail=dataonly`,
      headers: { Accept: 'application/vnd.sdmx.data+csv;version=1.0.0' }
    },
    // BIS SDMX REST v1 (fallback)
    {
      url: `https://stats.bis.org/api/v1/data/WS_CBPOL/D.${key}/all?lastNObservations=10&detail=dataonly&format=csv`,
      headers: { Accept: 'text/csv' }
    },
    // Monthly series as a last resort
    {
      url: `https://stats.bis.org/api/v1/data/WS_CBPOL/M.${key}/all?lastNObservations=3&detail=dataonly&format=csv`,
      headers: { Accept: 'text/csv' }
    }
  ];
};

function splitCsvLine(line) {
  const out = [];
  let cur = '';
  let q = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (q) {
      if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; }
      else if (ch === '"') q = false;
      else cur += ch;
    } else if (ch === '"') q = true;
    else if (ch === ',') { out.push(cur); cur = ''; }
    else cur += ch;
  }
  out.push(cur);
  return out;
}

function parseCsv(text) {
  const lines = text.split(/\r?\n/).filter(Boolean);
  if (lines.length < 2) return {};
  // Header cells can look like "REF_AREA" or "REF_AREA:Reference area"
  const header = splitCsvLine(lines[0]).map(h => h.split(':')[0].trim().toUpperCase());
  const iArea = header.indexOf('REF_AREA');
  const iTime = header.indexOf('TIME_PERIOD');
  const iVal = header.indexOf('OBS_VALUE');
  if (iArea < 0 || iTime < 0 || iVal < 0) return {};
  const rates = {};
  for (const line of lines.slice(1)) {
    const c = splitCsvLine(line);
    const area = (c[iArea] || '').split(':')[0].trim();
    const date = (c[iTime] || '').trim();
    const value = parseFloat(c[iVal]);
    if (!area || !date || !Number.isFinite(value)) continue;
    if (!rates[area] || date > rates[area].date) rates[area] = { value, date };
  }
  return rates;
}

module.exports = async function handler(req, res) {
  const raw = String((req.query && req.query.areas) || 'TR,US,XM');
  const areas = [...new Set(raw.split(',').map(s => s.trim().toUpperCase()).filter(s => /^[A-Z0-9]{2}$/.test(s)))].slice(0, 60);
  if (!areas.length) return res.status(400).json({ error: 'areas required' });

  const errors = [];
  for (const src of SOURCES(areas)) {
    try {
      const ctrl = new AbortController();
      const timer = setTimeout(() => ctrl.abort(), 12000);
      const r = await fetch(src.url, { headers: src.headers, signal: ctrl.signal });
      clearTimeout(timer);
      if (!r.ok) { errors.push(`${r.status} ${src.url}`); continue; }
      const rates = parseCsv(await r.text());
      if (Object.keys(rates).length) {
        res.setHeader('Cache-Control', 's-maxage=21600, stale-while-revalidate=86400');
        return res.status(200).json({ source: 'BIS WS_CBPOL', fetchedAt: new Date().toISOString(), rates });
      }
      errors.push(`empty ${src.url}`);
    } catch (e) {
      errors.push(`${e.name}: ${src.url}`);
    }
  }
  res.status(502).json({ error: 'BIS unavailable', details: errors });
};
