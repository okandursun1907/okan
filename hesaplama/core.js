// Çekirdek: veri çekme, biçimlendirme, modül kaydı ve yönlendirme.
window.FIN = window.FIN || {};

/* ---------- Biçimlendirme ---------- */
FIN.money = (v, ccy) => {
  if (!Number.isFinite(v)) return '—';
  try {
    return new Intl.NumberFormat('tr-TR', { style: 'currency', currency: ccy, maximumFractionDigits: 2 }).format(v);
  } catch { return FIN.num(v) + ' ' + ccy; }
};
FIN.num = (v, d = 2) => Number.isFinite(v) ? new Intl.NumberFormat('tr-TR', { maximumFractionDigits: d, minimumFractionDigits: d }).format(v) : '—';
FIN.pct = (v, d = 2) => Number.isFinite(v) ? '%' + FIN.num(v, d) : '—';
FIN.esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
FIN.$ = (sel, root = document) => root.querySelector(sel);
FIN.$$ = (sel, root = document) => [...root.querySelectorAll(sel)];
FIN.val = (id) => { const el = document.getElementById(id); const n = parseFloat(String(el.value).replace(',', '.')); return Number.isFinite(n) ? n : 0; };
FIN.countryOptions = (selected) => FIN.COUNTRIES.map(c =>
  `<option value="${c.iso2}" ${c.iso2 === selected ? 'selected' : ''}>${c.flag} ${FIN.esc(c.name)} (${c.ccy})</option>`).join('');

/* ---------- Veri katmanı ---------- */
// FIN.data[iso2] = { policy, deposit, lending, inflation } ; her biri { value, date, src, live }
FIN.data = {};
FIN.fx = { base: 'USD', rates: null, date: null, live: false };
FIN.status = { policy: 'bekliyor', wb: 'bekliyor', fx: 'bekliyor', infl: 'bekliyor', fxh: 'bekliyor' };

function seedFallback() {
  for (const c of FIN.COUNTRIES) {
    FIN.data[c.iso2] = {
      policy: { value: c.fb, date: FIN.FALLBACK_DATE, src: 'Yedek tablo', live: false },
      deposit: null, lending: null, inflation: null
    };
  }
}

async function fetchJson(url, ms = 12000) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), ms);
  try {
    const r = await fetch(url, { signal: ctrl.signal });
    if (!r.ok) throw new Error('HTTP ' + r.status);
    return await r.json();
  } finally { clearTimeout(t); }
}

async function loadPolicyRates() {
  const areas = [...new Set(FIN.COUNTRIES.map(c => c.bis).filter(Boolean))];
  try {
    const j = await fetchJson('/api/rates?areas=' + areas.join(','), 20000);
    let n = 0;
    for (const c of FIN.COUNTRIES) {
      const r = c.bis && j.rates[c.bis];
      if (r) { FIN.data[c.iso2].policy = { value: r.value, date: r.date, src: 'BIS', live: true }; n++; }
    }
    FIN.status.policy = n ? `canlı (BIS, ${n} ülke)` : 'yedek tablo';
  } catch (e) {
    FIN.status.policy = 'yedek tablo (BIS erişilemedi)';
  }
}

const WB = { deposit: 'FR.INR.DPST', lending: 'FR.INR.LEND', inflation: 'FP.CPI.TOTL.ZG' };
async function loadWorldBank() {
  const codes = FIN.COUNTRIES.map(c => c.wb).join(';');
  const wbToIso = {};
  FIN.COUNTRIES.forEach(c => { (wbToIso[c.wb] = wbToIso[c.wb] || []).push(c.iso2); });
  let ok = 0;
  await Promise.all(Object.entries(WB).map(async ([key, ind]) => {
    try {
      const j = await fetchJson(`https://api.worldbank.org/v2/country/${codes}/indicator/${ind}?format=json&mrnev=1&per_page=500`);
      const rows = Array.isArray(j) && Array.isArray(j[1]) ? j[1] : [];
      for (const row of rows) {
        if (row.value == null) continue;
        for (const iso of wbToIso[row.countryiso3code] || []) {
          FIN.data[iso][key] = { value: +row.value, date: row.date, src: 'World Bank', live: true };
        }
      }
      ok++;
    } catch { /* yok say */ }
  }));
  FIN.status.wb = ok ? 'canlı (World Bank, yıllık)' : 'erişilemedi';
}

async function loadFx() {
  try {
    const j = await fetchJson('https://open.er-api.com/v6/latest/USD');
    if (j.result !== 'success') throw new Error('fx');
    FIN.fx = { base: 'USD', rates: j.rates, date: j.time_last_update_utc, live: true };
    FIN.status.fx = 'canlı (open.er-api)';
  } catch {
    try {
      const j = await fetchJson('https://api.frankfurter.app/latest?from=USD');
      FIN.fx = { base: 'USD', rates: { ...j.rates, USD: 1 }, date: j.date, live: true };
      FIN.status.fx = 'canlı (ECB / Frankfurter)';
    } catch { FIN.status.fx = 'erişilemedi – kuru elle girin'; }
  }
}

// 1 birim "from" kaç "to" eder?
FIN.cross = (from, to) => {
  if (from === to) return 1;
  const r = FIN.fx.rates;
  if (!r || !r[from] || !r[to]) return NaN;
  return r[to] / r[from];
};

// Seçilen kaynağa göre faiz (yüzde)
FIN.rate = (iso, kind) => {
  const d = FIN.data[iso];
  if (!d) return null;
  if (kind === 'inflation') return d.inflImf || d.inflation || null;
  if (kind === 'bank') {
    const b = FIN.BANKS && FIN.BANKS[iso];
    if (b) return { value: b.rate, date: b.date, src: b.bank, product: b.product, url: b.url, comp: b.comp, live: true, bank: true };
    if (d.deposit) return { ...d.deposit, note: 'Bu ülke için banka verisi yok → ülke ortalama mevduat faizi' };
    if (d.policy) return { ...d.policy, note: 'Bu ülke için banka verisi yok → politika faizi' };
    return null;
  }
  const pick = d[kind];
  if (pick) return pick;
  // Mevduat/kredi verisi yoksa politika faizine düş
  if (d.policy) return { ...d.policy, note: `${kind === 'deposit' ? 'Mevduat' : 'Kredi'} verisi yok → politika faizi` };
  return null;
};
FIN.rateLabel = r => r ? `${FIN.pct(r.value)} · ${r.url ? `<a href="${FIN.esc(r.url)}" target="_blank" rel="noopener">${FIN.esc(r.src)}</a>` : FIN.esc(r.src)}${r.product ? ' – ' + FIN.esc(r.product) : ''} · ${FIN.esc(r.date)}${r.note ? ' · ' + FIN.esc(r.note) : ''}${r.live ? '' : ' ⚠️'}` : 'veri yok';

async function loadInflation() {
  const codes = [...new Set(FIN.COUNTRIES.map(c => c.imf || c.wb))];
  try {
    const j = await fetchJson('/api/inflation?codes=' + codes.join(','), 20000);
    let n = 0;
    for (const c of FIN.COUNTRIES) {
      const r = j.inflation[c.imf || c.wb];
      if (r) { FIN.data[c.iso2].inflImf = { value: r.value, date: `${r.year} (IMF WEO)`, src: 'IMF', live: true }; n++; }
    }
    FIN.status.infl = n ? `canlı (IMF, ${n} ülke)` : 'World Bank (geçen yıl)';
  } catch { FIN.status.infl = 'World Bank (geçen yıl) – IMF erişilemedi'; }
}

// Son 5 yılın yıllık ortalama kur değişimi (yerel para / USD). Pozitif = yerel para değer kaybetmiş.
FIN.fxHist = {};
FIN.FX_YEARS = 5;
async function loadFxHistory() {
  const d = new Date(); d.setUTCFullYear(d.getUTCFullYear() - FIN.FX_YEARS);
  const date = d.toISOString().slice(0, 10);
  const ccys = [...new Set(FIN.COUNTRIES.map(c => c.ccy))].filter(c => c !== 'USD');
  // 1) ECB / Frankfurter: 5 yıl önceki gün ile bugünkü kur
  let past = null, pastDate = date;
  for (const url of [`https://api.frankfurter.dev/v1/${date}?base=USD`, `https://api.frankfurter.app/${date}?from=USD`]) {
    try { const j = await fetchJson(url); if (j && j.rates) { past = j.rates; pastDate = j.date || date; break; } } catch { /* sonraki */ }
  }
  if (past) {
    const yrs = (Date.now() - Date.parse(pastDate)) / (365.25 * 864e5);
    for (const c of ccys) {
      const now = FIN.fx.rates && FIN.fx.rates[c];
      if (past[c] && now) FIN.fxHist[c] = { cagr: Math.pow(now / past[c], 1 / yrs) - 1, from: past[c], fromDate: pastDate, src: 'ECB (Frankfurter)' };
    }
  }
  // 2) Eksik para birimleri için World Bank yıllık ortalama resmi kur (PA.NUS.FCRF)
  const missing = FIN.COUNTRIES.filter(c => c.ccy !== 'USD' && !FIN.fxHist[c.ccy] && c.wb !== 'EMU');
  if (missing.length) {
    try {
      const y = new Date().getUTCFullYear();
      const j = await fetchJson(`https://api.worldbank.org/v2/country/${missing.map(c => c.wb).join(';')}/indicator/PA.NUS.FCRF?format=json&date=${y - 8}:${y}&per_page=1000`);
      const rows = Array.isArray(j) && Array.isArray(j[1]) ? j[1] : [];
      for (const c of missing) {
        if (FIN.fxHist[c.ccy]) continue;
        const pts = rows.filter(r => r.countryiso3code === c.wb && r.value != null).sort((a, b) => b.date - a.date);
        if (!pts.length) continue;
        const last = pts[0], first = pts.find(r => +r.date <= +last.date - FIN.FX_YEARS);
        if (!first) continue;
        const yrs = +last.date - +first.date;
        FIN.fxHist[c.ccy] = { cagr: Math.pow(last.value / first.value, 1 / yrs) - 1, from: first.value, fromDate: first.date, to: last.value, toDate: last.date, src: 'World Bank yıllık ort.' };
      }
    } catch { /* yok say */ }
  }
  FIN.fxHist.USD = { cagr: 0, src: '—' };
  const n = Object.keys(FIN.fxHist).length - 1;
  FIN.status.fxh = n ? `canlı (${n} para birimi)` : 'erişilemedi';
}
FIN.fxTrend = ccy => FIN.fxHist[ccy] || null;

FIN.loadAll = async () => {
  seedFallback();
  FIN.renderStatus();
  await Promise.all([loadPolicyRates(), loadWorldBank(), loadFx(), loadInflation()]);
  await loadFxHistory();
  FIN.renderStatus();
  document.dispatchEvent(new CustomEvent('fin:data'));
};

FIN.renderStatus = () => {
  const el = document.getElementById('dataStatus');
  if (!el) return;
  el.innerHTML = `
    <span><b>Politika faizi:</b> ${FIN.esc(FIN.status.policy)}</span>
    <span><b>Mevduat faizi:</b> banka tablosu${FIN.BANKS ? ` (${Object.keys(FIN.BANKS).length} ülke)` : ''}</span>
    <span><b>Enflasyon:</b> ${FIN.esc(FIN.status.infl)}</span>
    <span><b>World Bank:</b> ${FIN.esc(FIN.status.wb)}</span>
    <span><b>5 yıllık kur trendi:</b> ${FIN.esc(FIN.status.fxh)}</span>
    <span><b>Döviz kuru:</b> ${FIN.esc(FIN.status.fx)}${FIN.fx.date ? ' · ' + FIN.esc(FIN.fx.date) : ''}</span>`;
};

/* ---------- CSV dışa aktarma ---------- */
FIN.downloadCsv = (filename, rows) => {
  const csv = rows.map(r => r.map(v => {
    const s = typeof v === 'number' ? String(Math.round(v * 100) / 100).replace('.', ',') : String(v);
    return /[;"\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
  }).join(';')).join('\n');
  const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
};

/* ---------- Basit SVG çizgi grafiği ---------- */
FIN.lineChart = (series, { height = 260, ccy = '' } = {}) => {
  const W = 760, H = height, P = { l: 70, r: 16, t: 16, b: 28 };
  const all = series.flatMap(s => s.points.map(p => p[1])).filter(Number.isFinite);
  const xs = series.flatMap(s => s.points.map(p => p[0]));
  if (!all.length) return '';
  const minY = Math.min(0, ...all), maxY = Math.max(...all) || 1;
  const minX = Math.min(...xs), maxX = Math.max(...xs) || 1;
  const sx = x => P.l + (x - minX) / ((maxX - minX) || 1) * (W - P.l - P.r);
  const sy = y => H - P.b - (y - minY) / ((maxY - minY) || 1) * (H - P.t - P.b);
  const fmtY = v => Math.abs(v) >= 1e9 ? FIN.num(v / 1e9, 1) + ' Mr' : Math.abs(v) >= 1e6 ? FIN.num(v / 1e6, 1) + ' Mn' : Math.abs(v) >= 1e3 ? FIN.num(v / 1e3, 0) + ' B' : FIN.num(v, 0);
  let grid = '';
  for (let i = 0; i <= 4; i++) {
    const v = minY + (maxY - minY) * i / 4, y = sy(v);
    grid += `<line x1="${P.l}" x2="${W - P.r}" y1="${y}" y2="${y}" class="grid"/><text x="${P.l - 8}" y="${y + 4}" text-anchor="end" class="axis">${fmtY(v)}</text>`;
  }
  for (let i = 0; i <= 5; i++) {
    const v = minX + (maxX - minX) * i / 5;
    grid += `<text x="${sx(v)}" y="${H - 8}" text-anchor="middle" class="axis">${FIN.num(v, v % 1 ? 1 : 0)}</text>`;
  }
  const paths = series.map(s => {
    const d = s.points.map((p, i) => `${i ? 'L' : 'M'}${sx(p[0]).toFixed(1)},${sy(p[1]).toFixed(1)}`).join('');
    const area = s.fill ? `<path d="${d}L${sx(s.points.at(-1)[0])},${sy(minY)}L${sx(s.points[0][0])},${sy(minY)}Z" fill="${s.color}" opacity=".12"/>` : '';
    return `${area}<path d="${d}" fill="none" stroke="${s.color}" stroke-width="2.5" ${s.dash ? 'stroke-dasharray="6 5"' : ''}/>`;
  }).join('');
  const legend = series.map(s => `<span><i style="background:${s.color}"></i>${FIN.esc(s.name)}</span>`).join('');
  return `<div class="legend">${legend}${ccy ? `<span class="muted">(${FIN.esc(ccy)})</span>` : ''}</div>
    <svg viewBox="0 0 ${W} ${H}" class="chart" role="img">${grid}${paths}</svg>`;
};

/* ---------- Modül kaydı & yönlendirme ---------- */
FIN.modules = [];
FIN.register = (m) => FIN.modules.push(m);

FIN.route = () => {
  const live = FIN.modules.filter(x => !x.soon);
  const id = (location.hash || '').replace('#', '');
  const m = live.find(x => x.id === id) || live[0];
  FIN.$$('#nav a').forEach(a => a.classList.toggle('active', a.dataset.id === m.id));
  // Eski modülün olay dinleyicilerini temizlemek için kapsayıcıyı yenisiyle değiştir
  const old = document.getElementById('view');
  const view = old.cloneNode(false);
  old.replaceWith(view);
  view.innerHTML = m.render();
  document.title = m.title + ' · Finansal Hesaplama';
  m.mount && m.mount(view);
  FIN.current = m;
};

FIN.start = () => {
  const nav = document.getElementById('nav');
  nav.innerHTML = FIN.modules.map(m => m.soon
    ? `<span class="soon" title="Yakında">${m.icon} ${FIN.esc(m.title)} <em>yakında</em></span>`
    : `<a href="#${m.id}" data-id="${m.id}">${m.icon} ${FIN.esc(m.title)}</a>`).join('');
  window.addEventListener('hashchange', FIN.route);
  document.addEventListener('fin:data', () => FIN.current && FIN.current.onData && FIN.current.onData());
  FIN.route();
  FIN.loadAll();
};
