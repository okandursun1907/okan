// Modül: Paranın Zaman Değeri
(() => {
  const S = {
    country: 'TR', source: 'policy', rate: null, manual: false,
    mode: 'fv', amount: 100000, pmt: 0, target: 1000000, years: 5, freq: 12, tax: 0, inflOn: true, infl: null, inflManual: false,
    view: 'year'
  };

  const FREQS = [[1, 'Yıllık'], [2, '6 aylık'], [4, '3 aylık'], [12, 'Aylık'], [365, 'Günlük']];
  const SOURCES = [['policy', 'Merkez bankası politika faizi'], ['deposit', 'Mevduat faizi (World Bank)'], ['lending', 'Kredi faizi (World Bank)']];

  function syncRate() {
    const r = FIN.rate(S.country, S.source);
    if (!S.manual && r) S.rate = r.value;
    const inf = FIN.rate(S.country, 'inflation');
    if (!S.inflManual) S.infl = inf ? inf.value : 0;
    const set = (id, v) => { const el = document.getElementById(id); if (el) el.value = v; };
    set('tvmRate', S.rate == null ? '' : +(+S.rate).toFixed(4));
    set('tvmInfl', S.infl == null ? '' : +(+S.infl).toFixed(2));
    const info = document.getElementById('tvmRateInfo');
    if (info) info.innerHTML = (S.manual ? '✍️ Elle girildi · ' : '') + 'Kaynak: ' + FIN.rateLabel(r);
    const ii = document.getElementById('tvmInflInfo');
    if (ii) ii.innerHTML = (S.inflManual ? '✍️ Elle girildi · ' : '') + 'Son yıllık TÜFE: ' + FIN.rateLabel(inf);
  }

  function compute() {
    const m = S.freq, n = Math.max(1, Math.round(S.years * m));
    const i = (S.rate || 0) / 100 / m;
    const iNet = i * (1 - S.tax / 100);
    const pi = S.inflOn ? (S.infl || 0) / 100 : 0;
    let pv = S.amount, pmt = S.pmt;
    const g = Math.pow(1 + iNet, n);
    const annuity = iNet === 0 ? n : (g - 1) / iNet;
    if (S.mode === 'pv') { pv = S.target / g; pmt = 0; }
    if (S.mode === 'pmt') { pmt = (S.target - S.amount * g) / annuity; pv = S.amount; }
    const rows = [];
    let bal = pv, totInt = 0, totTax = 0, totPmt = 0;
    for (let k = 1; k <= n; k++) {
      const start = bal;
      const gross = start * i;
      const tax = gross * S.tax / 100;
      bal = start + gross - tax + pmt; // dönem sonu ödeme
      totInt += gross; totTax += tax; totPmt += pmt;
      const t = k / m;
      rows.push({ k, t, start, pmt, gross, tax, end: bal, real: bal / Math.pow(1 + pi, t), invested: pv + totPmt });
    }
    const fv = bal;
    const realFv = fv / Math.pow(1 + pi, n / m);
    const ear = Math.pow(1 + i, m) - 1;
    const earNet = Math.pow(1 + iNet, m) - 1;
    const realRate = (1 + earNet) / (1 + pi) - 1;
    return { n, m, pv, pmt, fv, realFv, totInt, totTax, totPmt, ear, earNet, realRate, rows };
  }

  function yearly(rows, m) {
    if (m === 1) return rows;
    const out = [];
    for (let y = 0; y * m < rows.length; y++) {
      const chunk = rows.slice(y * m, (y + 1) * m);
      out.push({
        k: y + 1, t: chunk.at(-1).t, start: chunk[0].start,
        pmt: chunk.reduce((a, r) => a + r.pmt, 0), gross: chunk.reduce((a, r) => a + r.gross, 0),
        tax: chunk.reduce((a, r) => a + r.tax, 0), end: chunk.at(-1).end, real: chunk.at(-1).real, invested: chunk.at(-1).invested
      });
    }
    return out;
  }

  function compareTable() {
    // Aynı parametrelerle tüm ülkelerde 1 birim paranın nominal ve reel büyümesi
    const list = FIN.COUNTRIES.map(c => {
        const r = FIN.rate(c.iso2, S.source), inf = FIN.rate(c.iso2, 'inflation');
        if (!r) return null;
        const nom = Math.pow(1 + r.value / 100 / S.freq, S.freq * S.years);
        const real = inf ? nom / Math.pow(1 + inf.value / 100, S.years) : NaN;
        return { c, r: r.value, inf: inf ? inf.value : NaN, nom, real, live: r.live };
      }).filter(Boolean).sort((a, b) => (b.real || -1e9) - (a.real || -1e9));
    return `<table class="tbl compact"><thead><tr><th>Ülke</th><th>Faiz</th><th>Enflasyon</th><th>${S.years} yıl sonra nominal ×</th><th>Reel ×</th><th>Reel yıllık</th></tr></thead><tbody>
      ${list.map(x => `<tr class="${x.c.iso2 === S.country ? 'hl' : ''}"><td>${x.c.flag} ${FIN.esc(x.c.name)}</td><td>${FIN.pct(x.r)}${x.live ? '' : ' ⚠️'}</td><td>${FIN.pct(x.inf)}</td>
      <td>${FIN.num(x.nom, 3)}</td><td class="${x.real >= 1 ? 'pos' : 'neg'}">${FIN.num(x.real, 3)}</td><td class="${x.real >= 1 ? 'pos' : 'neg'}">${FIN.pct((Math.pow(x.real, 1 / S.years) - 1) * 100)}</td></tr>`).join('')}
    </tbody></table>
    <p class="muted small">Reel çarpan = nominal büyüme ÷ (1 + son yıllık enflasyon)^yıl. Enflasyon World Bank'ın en son yıllık verisidir; geleceğe dair tahmin değildir. ⚠️ = yedek tablo değeri.</p>`;
  }

  function renderResults() {
    const c = FIN.byIso[S.country];
    const r = compute();
    const ccy = c.ccy;
    const kpis = [];
    if (S.mode === 'fv') kpis.push(['Gelecek değer', FIN.money(r.fv, ccy), 'big']);
    if (S.mode === 'pv') kpis.push(['Bugün yatırılması gereken', FIN.money(r.pv, ccy), 'big']);
    if (S.mode === 'pmt') kpis.push([`Gereken ${FREQS.find(f => f[0] === S.freq)[1].toLowerCase()} ödeme`, FIN.money(r.pmt, ccy), 'big']);
    kpis.push(['Toplam yatırılan', FIN.money(r.pv + r.totPmt, ccy)]);
    kpis.push(['Brüt faiz geliri', FIN.money(r.totInt, ccy)]);
    if (S.tax) kpis.push(['Vergi (stopaj)', FIN.money(r.totTax, ccy)]);
    kpis.push(['Efektif yıllık faiz', FIN.pct(r.ear * 100) + (S.tax ? ` (net ${FIN.pct(r.earNet * 100)})` : '')]);
    if (S.inflOn) {
      kpis.push(['Bugünkü alım gücüyle', FIN.money(r.realFv, ccy)]);
      kpis.push(['Reel yıllık getiri', FIN.pct(r.realRate * 100), r.realRate >= 0 ? 'pos' : 'neg']);
    }
    document.getElementById('tvmKpis').innerHTML = kpis.map(([k, v, cls]) => `<div class="kpi ${cls || ''}"><span>${k}</span><b>${v}</b></div>`).join('');

    const pts = r.rows.filter((x, idx) => r.rows.length < 400 || idx % Math.ceil(r.rows.length / 400) === 0 || idx === r.rows.length - 1);
    const series = [
      { name: 'Bakiye (nominal)', color: '#2563eb', fill: true, points: [[0, r.pv], ...pts.map(x => [x.t, x.end])] },
      { name: 'Yatırılan ana para', color: '#64748b', dash: true, points: [[0, r.pv], ...pts.map(x => [x.t, x.invested])] }
    ];
    if (S.inflOn) series.push({ name: 'Reel değer (bugünün parası)', color: '#f59e0b', points: [[0, r.pv], ...pts.map(x => [x.t, x.real])] });
    document.getElementById('tvmChart').innerHTML = FIN.lineChart(series, { ccy });

    const rows = S.view === 'year' ? yearly(r.rows, r.m) : r.rows;
    const lbl = S.view === 'year' ? 'Yıl' : 'Dönem';
    document.getElementById('tvmTable').innerHTML = `<table class="tbl"><thead><tr><th>${lbl}</th><th>Başlangıç</th><th>Ödeme</th><th>Faiz</th>${S.tax ? '<th>Vergi</th>' : ''}<th>Bitiş bakiyesi</th>${S.inflOn ? '<th>Reel değer</th>' : ''}</tr></thead><tbody>
      ${rows.map(x => `<tr><td>${x.k}</td><td>${FIN.money(x.start, ccy)}</td><td>${FIN.money(x.pmt, ccy)}</td><td>${FIN.money(x.gross, ccy)}</td>${S.tax ? `<td>${FIN.money(x.tax, ccy)}</td>` : ''}<td><b>${FIN.money(x.end, ccy)}</b></td>${S.inflOn ? `<td>${FIN.money(x.real, ccy)}</td>` : ''}</tr>`).join('')}
    </tbody></table>`;
    S._last = { r, rows, lbl, ccy };
    document.getElementById('tvmCompare').innerHTML = compareTable();
  }

  function readInputs() {
    S.mode = document.querySelector('input[name=tvmMode]:checked').value;
    S.amount = FIN.val('tvmAmount'); S.pmt = FIN.val('tvmPmt'); S.target = FIN.val('tvmTarget');
    S.years = Math.max(1 / 12, FIN.val('tvmYears')); S.freq = +document.getElementById('tvmFreq').value;
    S.tax = FIN.val('tvmTax'); S.inflOn = document.getElementById('tvmInflOn').checked;
    S.rate = FIN.val('tvmRate'); S.infl = FIN.val('tvmInfl');
    FIN.$$('.mode-fv').forEach(e => e.hidden = S.mode !== 'fv');
    FIN.$$('.mode-target').forEach(e => e.hidden = S.mode === 'fv');
    FIN.$$('.mode-amount').forEach(e => e.hidden = S.mode === 'pv');
    FIN.$$('.ccyTag').forEach(e => e.textContent = FIN.byIso[S.country].ccy);
  }

  FIN.register({
    id: 'tvm', icon: '⏳', title: 'Paranın Zaman Değeri',
    render: () => `
      <header class="mod-head"><h1>⏳ Paranın Zaman Değeri</h1>
        <p>Ülkeyi seçin; faiz oranı internetten otomatik gelir (dilerseniz üzerine yazın). Tutarı ve süreyi ayarlayın, dönem dönem hesap tablosunu görün.</p></header>
      <div class="grid2">
        <section class="card">
          <h2>Girdiler</h2>
          <label>Ülke<select id="tvmCountry">${FIN.countryOptions(S.country)}</select></label>
          <label>Faiz kaynağı<select id="tvmSource">${SOURCES.map(([v, t]) => `<option value="${v}" ${v === S.source ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
          <label>Yıllık nominal faiz (%)<input id="tvmRate" type="number" step="0.01"></label>
          <div class="hint" id="tvmRateInfo"></div>
          <button class="link" id="tvmReset" type="button">↺ İnternetteki değere dön</button>
          <div class="seg">
            <label><input type="radio" name="tvmMode" value="fv" ${S.mode === 'fv' ? 'checked' : ''}> Gelecek değer</label>
            <label><input type="radio" name="tvmMode" value="pv" ${S.mode === 'pv' ? 'checked' : ''}> Bugünkü değer</label>
            <label><input type="radio" name="tvmMode" value="pmt" ${S.mode === 'pmt' ? 'checked' : ''}> Hedef için düzenli ödeme</label>
          </div>
          <label class="mode-amount">Başlangıç tutarı (<span class="ccyTag"></span>)<input id="tvmAmount" type="number" step="any" value="${S.amount}"></label>
          <label class="mode-fv">Her dönem ek ödeme (<span class="ccyTag"></span>)<input id="tvmPmt" type="number" step="any" value="${S.pmt}"></label>
          <label class="mode-target">Hedef tutar (<span class="ccyTag"></span>)<input id="tvmTarget" type="number" step="any" value="${S.target}"></label>
          <div class="row2">
            <label>Süre (yıl)<input id="tvmYears" type="number" step="0.25" min="0.08" value="${S.years}"></label>
            <label>Faiz/ödeme dönemi<select id="tvmFreq">${FREQS.map(([v, t]) => `<option value="${v}" ${v === S.freq ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
          </div>
          <label>Faiz geliri vergisi / stopaj (%)<input id="tvmTax" type="number" step="0.5" value="${S.tax}"></label>
          <label class="check"><input id="tvmInflOn" type="checkbox" ${S.inflOn ? 'checked' : ''}> Enflasyona göre reel değeri göster</label>
          <label>Yıllık enflasyon varsayımı (%)<input id="tvmInfl" type="number" step="0.1"></label>
          <div class="hint" id="tvmInflInfo"></div>
        </section>
        <section class="card">
          <h2>Sonuç</h2>
          <div class="kpis" id="tvmKpis"></div>
          <div id="tvmChart"></div>
        </section>
      </div>
      <section class="card">
        <div class="card-head"><h2>Hesap tablosu</h2>
          <div><select id="tvmView"><option value="year" ${S.view === 'year' ? 'selected' : ''}>Yıllık özet</option><option value="period" ${S.view === 'period' ? 'selected' : ''}>Her dönem</option></select>
          <button id="tvmCsv" type="button">⬇ CSV / Excel</button></div></div>
        <div class="scroll" id="tvmTable"></div>
      </section>
      <section class="card"><h2>Ülkeler arası karşılaştırma</h2><p class="muted small">Aynı süre ve dönem ayarıyla, seçili faiz kaynağına göre her ülkede paranın nominal ve enflasyondan arındırılmış büyümesi.</p><div class="scroll" id="tvmCompare"></div></section>`,
    mount: (root) => {
      const recalc = () => { readInputs(); renderResults(); };
      root.addEventListener('input', (e) => {
        if (e.target.id === 'tvmRate') S.manual = true;
        if (e.target.id === 'tvmInfl') S.inflManual = true;
        if (e.target.id === 'tvmRate' || e.target.id === 'tvmInfl') syncInfoOnly();
        recalc();
      });
      root.addEventListener('change', (e) => {
        if (e.target.id === 'tvmCountry') { S.country = e.target.value; S.manual = false; S.inflManual = false; syncRate(); }
        if (e.target.id === 'tvmSource') { S.source = e.target.value; S.manual = false; syncRate(); }
        if (e.target.id === 'tvmView') S.view = e.target.value;
        recalc();
      });
      document.getElementById('tvmReset').onclick = () => { S.manual = false; S.inflManual = false; syncRate(); recalc(); };
      document.getElementById('tvmCsv').onclick = () => {
        const { rows, lbl, ccy } = S._last;
        const c = FIN.byIso[S.country];
        FIN.downloadCsv(`zaman-degeri-${c.iso2}.csv`, [
          ['Ülke', c.name, 'Para birimi', ccy, 'Faiz %', S.rate, 'Süre (yıl)', S.years],
          [lbl, 'Başlangıç', 'Ödeme', 'Faiz', 'Vergi', 'Bitiş bakiyesi', 'Reel değer'],
          ...rows.map(x => [x.k, x.start, x.pmt, x.gross, x.tax, x.end, x.real])
        ]);
      };
      function syncInfoOnly() {
        const info = document.getElementById('tvmRateInfo');
        if (S.manual && info) info.innerHTML = '✍️ Elle girildi · İnternetteki: ' + FIN.rateLabel(FIN.rate(S.country, S.source));
      }
      syncRate(); recalc();
    },
    onData: () => { syncRate(); readInputs(); renderResults(); }
  });
})();
