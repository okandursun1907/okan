// Modül: Paranın Zaman Değeri — vatandaşın ulaşabildiği banka mevduat faiziyle
(() => {
  const S = { country: 'TR', amount: 1000000, years: 1, tax: 0, rate: null, manual: false, infl: null, inflManual: false };

  const comp = () => { const r = FIN.rate(S.country, 'bank'); return (r && r.comp) || 1; };

  function countrySelect() {
    const has = FIN.COUNTRIES.filter(c => FIN.BANKS[c.iso2]);
    const no = FIN.COUNTRIES.filter(c => !FIN.BANKS[c.iso2]);
    const opt = c => `<option value="${c.iso2}" ${c.iso2 === S.country ? 'selected' : ''}>${c.flag} ${FIN.esc(c.name)} (${c.ccy})</option>`;
    return `<optgroup label="Banka mevduat faizi olan ülkeler">${has.map(opt).join('')}</optgroup>
            <optgroup label="Diğer (ülke ortalaması)">${no.map(opt).join('')}</optgroup>`;
  }

  function syncRate() {
    const r = FIN.rate(S.country, 'bank');
    if (!S.manual) S.rate = r ? r.value : 0;
    const inf = FIN.rate(S.country, 'inflation');
    if (!S.inflManual) S.infl = inf ? inf.value : 0;
    const set = (id, v) => { const el = document.getElementById(id); if (el) el.value = v == null ? '' : +(+v).toFixed(3); };
    set('tvmRate', S.rate); set('tvmInfl', S.infl);
    const info = document.getElementById('tvmRateInfo');
    if (info) info.innerHTML = (S.manual ? '✍️ Elle girildi · Tablodaki: ' : '🏦 ') + FIN.rateLabel(r) +
      (r && r.comp > 1 ? ` · yılda ${r.comp} kez faiz eklenir` : '');
    const ii = document.getElementById('tvmInflInfo');
    if (ii) ii.innerHTML = (S.inflManual ? '✍️ Elle girildi · ' : '') + 'Yıllık enflasyon: ' + FIN.rateLabel(inf);
    FIN.$$('.ccyTag').forEach(e => e.textContent = FIN.byIso[S.country].ccy);
  }

  function compute() {
    const m = comp(), Y = S.years, P = S.amount;
    const i = S.rate / 100 / m, iNet = i * (1 - S.tax / 100), pi = S.infl / 100;
    const fv = P * Math.pow(1 + iNet, Y * m);
    const grossInt = (P * Math.pow(1 + i, Y * m) - P);
    const netInt = fv - P;
    const realFv = fv / Math.pow(1 + pi, Y);
    const realGain = realFv - P;
    const realAnn = Math.pow(realFv / P, 1 / Y) - 1;
    // Tablo: dönemler (yılda m kez), çok uzunsa yıllık
    const step = Y * m <= 60 ? 1 / m : 1;
    const rows = [];
    let prev = P;
    for (let t = step; t <= Y + 1e-9; t += step) {
      const end = P * Math.pow(1 + iNet, t * m);
      const gross = (end - prev) / (1 - S.tax / 100 || 1);
      rows.push({ t, start: prev, gross, tax: gross * S.tax / 100, end, real: end / Math.pow(1 + pi, t) });
      prev = end;
    }
    if (rows.length && Math.abs(rows.at(-1).t - Y) > 1e-9) { // kesirli son dönem
      const end = fv; const gross = (end - prev) / (1 - S.tax / 100 || 1);
      rows.push({ t: Y, start: prev, gross, tax: gross * S.tax / 100, end, real: realFv });
    }
    return { m, fv, grossInt, netInt, realFv, realGain, realAnn, ear: Math.pow(1 + i, m) - 1, lossToInfl: fv - realFv, rows, step };
  }

  function periodLabel(t, step) {
    if (step === 1) return `${FIN.num(t, 0)}. yıl`;
    const months = Math.round(t * 12);
    return months % 12 === 0 ? `${months / 12}. yıl` : `${months}. ay`;
  }

  function render() {
    const c = FIN.byIso[S.country], ccy = c.ccy, r = compute();
    const realCls = r.realGain >= 0 ? 'pos' : 'neg';
    document.getElementById('tvmKpis').innerHTML = `
      <div class="kpi big"><span>Faiz geliri (${FIN.num(S.years, S.years % 1 ? 2 : 0)} yıl${S.tax ? ', vergi sonrası' : ''})</span><b>${FIN.money(r.netInt, ccy)}</b></div>
      <div class="kpi"><span>Vade sonu toplam</span><b>${FIN.money(r.fv, ccy)}</b></div>
      ${S.tax ? `<div class="kpi"><span>Brüt faiz / vergi</span><b>${FIN.money(r.grossInt, ccy)} / ${FIN.money(r.grossInt - r.netInt, ccy)}</b></div>` : ''}
      <div class="kpi"><span>Efektif yıllık faiz</span><b>${FIN.pct(r.ear * 100)}</b></div>
      <div class="kpi"><span>Yıllık enflasyon</span><b>${FIN.pct(S.infl)}</b></div>
      <div class="kpi big2 ${realCls}"><span>Enflasyondan arındırılmış vade sonu değer (bugünün parasıyla)</span><b>${FIN.money(r.realFv, ccy)}</b></div>
      <div class="kpi ${realCls}"><span>Reel kazanç / kayıp</span><b>${FIN.money(r.realGain, ccy)}</b></div>
      <div class="kpi ${realCls}"><span>Reel yıllık getiri</span><b>${FIN.pct(r.realAnn * 100)}</b></div>
      <div class="kpi"><span>Enflasyonun erittiği</span><b>${FIN.money(r.lossToInfl, ccy)}</b></div>`;
    document.getElementById('tvmVerdict').innerHTML = r.realGain >= 0
      ? `<div class="verdict pos">✅ Bu mevduat enflasyonu yeniyor: paranızın alım gücü yılda yaklaşık <b>%${FIN.num(r.realAnn * 100)}</b> artıyor.</div>`
      : `<div class="verdict neg">⚠️ Bu mevduat enflasyonun gerisinde: faiz gelirine rağmen alım gücünüz yılda yaklaşık <b>%${FIN.num(-r.realAnn * 100)}</b> eriyor.</div>`;
    document.getElementById('tvmTable').innerHTML = `<table class="tbl"><thead><tr><th>Dönem</th><th>Başlangıç</th><th>Faiz</th>${S.tax ? '<th>Vergi</th>' : ''}<th>Dönem sonu</th><th>Enflasyondan arındırılmış</th></tr></thead><tbody>
      ${r.rows.map(x => `<tr><td>${periodLabel(x.t, r.step)}</td><td>${FIN.money(x.start, ccy)}</td><td>${FIN.money(x.gross, ccy)}</td>${S.tax ? `<td>${FIN.money(x.tax, ccy)}</td>` : ''}<td><b>${FIN.money(x.end, ccy)}</b></td><td class="${x.real >= S.amount ? 'pos' : 'neg'}">${FIN.money(x.real, ccy)}</td></tr>`).join('')}
      <tr class="total"><td>Toplam</td><td></td><td>${FIN.money(r.grossInt, ccy)}</td>${S.tax ? `<td>${FIN.money(r.grossInt - r.netInt, ccy)}</td>` : ''}<td><b>${FIN.money(r.fv, ccy)}</b></td><td class="${realCls}"><b>${FIN.money(r.realFv, ccy)}</b></td></tr>
      </tbody></table>`;
    S._last = { r, ccy };
    renderCompare();
  }

  function renderCompare() {
    const Y = S.years;
    const list = FIN.COUNTRIES.map(c => {
      const r = FIN.rate(c.iso2, 'bank'), inf = FIN.rate(c.iso2, 'inflation');
      if (!r) return null;
      const m = r.comp || 1;
      const nom = Math.pow(1 + r.value / 100 * (1 - S.tax / 100) / m, Y * m);
      const real = inf ? nom / Math.pow(1 + inf.value / 100, Y) : NaN;
      return { c, r, inf, nom, real };
    }).filter(Boolean).sort((a, b) => (b.real || -9) - (a.real || -9));
    document.getElementById('tvmCompare').innerHTML = `<table class="tbl compact"><thead><tr><th>Ülke</th><th>Banka / ürün</th><th>Faiz</th><th>Enflasyon</th><th>Faiz geliri (%)</th><th>Reel yıllık getiri</th></tr></thead><tbody>
      ${list.map(x => `<tr class="${x.c.iso2 === S.country ? 'hl' : ''}"><td><a href="#" data-pick="${x.c.iso2}">${x.c.flag} ${FIN.esc(x.c.name)}</a></td>
        <td class="left">${x.r.bank ? FIN.esc(x.r.src) : '<span class="muted">ülke ortalaması</span>'}</td><td>${FIN.pct(x.r.value)}</td><td>${x.inf ? FIN.pct(x.inf.value) : '—'}</td>
        <td>${FIN.pct((x.nom - 1) * 100)}</td><td class="${x.real >= 1 ? 'pos' : 'neg'}"><b>${Number.isFinite(x.real) ? FIN.pct((Math.pow(x.real, 1 / Y) - 1) * 100) : '—'}</b></td></tr>`).join('')}
      </tbody></table>
      <p class="muted small">Seçili süre (${FIN.num(Y, Y % 1 ? 2 : 0)} yıl) ve vergi oranıyla. Satıra tıklayarak ülkeyi seçebilirsiniz.</p>`;
  }

  function read() {
    S.amount = FIN.val('tvmAmount'); S.years = Math.max(1 / 12, FIN.val('tvmYears'));
    S.tax = FIN.val('tvmTax'); S.rate = FIN.val('tvmRate'); S.infl = FIN.val('tvmInfl');
  }

  FIN.register({
    id: 'tvm', icon: '⏳', title: 'Paranın Zaman Değeri',
    render: () => `
      <header class="mod-head"><h1>⏳ Paranın Zaman Değeri</h1>
        <p>Ülkeyi seçin: o ülkenin büyük bir bankasının mevduat faizi ve ülkenin enflasyonu otomatik gelir. Tutarı ve süreyi girin; faiz gelirini ve enflasyondan arındırılmış değeri görün.</p></header>
      <div class="grid2">
        <section class="card">
          <h2>Girdiler</h2>
          <label>Ülke<select id="tvmCountry">${countrySelect()}</select></label>
          <label>Tutar (<span class="ccyTag"></span>)<input id="tvmAmount" type="number" step="any" value="${S.amount}"></label>
          <label>Süre (yıl)<input id="tvmYears" type="number" step="0.25" min="0.08" value="${S.years}"></label>
          <label>Banka mevduat faizi (yıllık brüt %)<input id="tvmRate" type="number" step="0.01"></label>
          <div class="hint" id="tvmRateInfo"></div>
          <label>Yıllık enflasyon (%)<input id="tvmInfl" type="number" step="0.1"></label>
          <div class="hint" id="tvmInflInfo"></div>
          <label>Faiz geliri vergisi / stopaj (%)<input id="tvmTax" type="number" step="0.5" value="${S.tax}"></label>
          <button class="link" id="tvmReset" type="button">↺ Otomatik değerlere dön</button>
        </section>
        <section class="card">
          <h2>Sonuç</h2>
          <div id="tvmVerdict"></div>
          <div class="kpis" id="tvmKpis"></div>
        </section>
      </div>
      <section class="card">
        <div class="card-head"><h2>Hesap tablosu</h2><button id="tvmCsv" type="button">⬇ CSV / Excel</button></div>
        <div class="scroll" id="tvmTable"></div>
      </section>
      <section class="card"><h2>Ülkeler arası karşılaştırma</h2><div class="scroll" id="tvmCompare"></div></section>`,
    mount: (root) => {
      const go = () => { read(); render(); };
      root.addEventListener('input', (e) => {
        if (e.target.id === 'tvmRate') S.manual = true;
        if (e.target.id === 'tvmInfl') S.inflManual = true;
        go();
      });
      root.addEventListener('change', (e) => {
        if (e.target.id === 'tvmCountry') { S.country = e.target.value; S.manual = S.inflManual = false; syncRate(); }
        go();
      });
      root.addEventListener('click', (e) => {
        const p = e.target.closest('[data-pick]');
        if (!p) return;
        e.preventDefault(); S.country = p.dataset.pick; S.manual = S.inflManual = false;
        document.getElementById('tvmCountry').value = S.country; syncRate(); go(); window.scrollTo({ top: 0, behavior: 'smooth' });
      });
      document.getElementById('tvmReset').onclick = () => { S.manual = S.inflManual = false; syncRate(); go(); };
      document.getElementById('tvmCsv').onclick = () => {
        const { r, ccy } = S._last, c = FIN.byIso[S.country], b = FIN.rate(S.country, 'bank');
        FIN.downloadCsv(`mevduat-${c.iso2}.csv`, [
          ['Ülke', c.name, 'Banka', b ? b.src : '', 'Faiz %', S.rate, 'Enflasyon %', S.infl, 'Süre (yıl)', S.years, 'Para birimi', ccy],
          ['Dönem', 'Başlangıç', 'Faiz', 'Vergi', 'Dönem sonu', 'Enflasyondan arındırılmış'],
          ...r.rows.map(x => [periodLabel(x.t, r.step), x.start, x.gross, x.tax, x.end, x.real]),
          ['Toplam', '', r.grossInt, r.grossInt - r.netInt, r.fv, r.realFv]
        ]);
      };
      syncRate(); go();
    },
    onData: () => { syncRate(); read(); render(); }
  });
})();
