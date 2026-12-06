// Modül: Paranın Zaman Değeri — banka mevduat faizi, vergi, enflasyon ve dolar karşılığı
(() => {
  const S = {
    country: 'TR', amount: 1000000, years: 1,
    rate: null, manual: false, infl: null, inflManual: false,
    tax: 0, taxManual: false, dep: 0, depManual: false, spot: null, spotManual: false
  };

  const comp = () => { const r = FIN.rate(S.country, 'bank'); return (r && r.comp) || 1; };
  const ccy = () => FIN.byIso[S.country].ccy;
  const taxOf = iso => (FIN.TAX && FIN.TAX[iso]) || null;
  const depOf = c => { const h = FIN.fxTrend(c); return h ? h.cagr * 100 : null; };

  function countrySelect() {
    const has = FIN.COUNTRIES.filter(c => FIN.BANKS[c.iso2]);
    const no = FIN.COUNTRIES.filter(c => !FIN.BANKS[c.iso2]);
    const opt = c => `<option value="${c.iso2}" ${c.iso2 === S.country ? 'selected' : ''}>${c.flag} ${FIN.esc(c.name)} (${c.ccy})</option>`;
    return `<optgroup label="Banka mevduat faizi olan ülkeler">${has.map(opt).join('')}</optgroup>
            <optgroup label="Diğer (ülke ortalaması)">${no.map(opt).join('')}</optgroup>`;
  }

  function sync() {
    const r = FIN.rate(S.country, 'bank'), inf = FIN.rate(S.country, 'inflation'), tx = taxOf(S.country), h = FIN.fxTrend(ccy());
    if (!S.manual) S.rate = r ? r.value : 0;
    if (!S.inflManual) S.infl = inf ? inf.value : 0;
    if (!S.taxManual) S.tax = tx ? tx.rate : 0;
    if (!S.depManual) S.dep = h ? h.cagr * 100 : 0;
    if (!S.spotManual) S.spot = FIN.cross('USD', ccy());
    const set = (id, v, d = 3) => { const el = document.getElementById(id); if (el) el.value = Number.isFinite(v) ? +(+v).toFixed(d) : ''; };
    set('tvmRate', S.rate); set('tvmInfl', S.infl); set('tvmTax', S.tax); set('tvmDep', S.dep, 2); set('tvmSpot', S.spot, 4);
    const hint = (id, html) => { const el = document.getElementById(id); if (el) el.innerHTML = html; };
    const man = f => f ? '✍️ Elle girildi · ' : '';
    hint('tvmRateInfo', man(S.manual) + '🏦 ' + FIN.rateLabel(r) + (r && r.comp > 1 ? ` · yılda ${r.comp} kez faiz eklenir` : ''));
    hint('tvmInflInfo', man(S.inflManual) + 'Yıllık enflasyon: ' + FIN.rateLabel(inf));
    hint('tvmTaxInfo', man(S.taxManual) + (tx ? FIN.esc(tx.note) : 'Bu ülke için vergi bilgisi yok – 0 varsayıldı, elle girebilirsiniz'));
    hint('tvmSpotInfo', man(S.spotManual) + `1 USD = ? ${ccy()} · ${FIN.esc(FIN.status.fx)}`);
    hint('tvmDepInfo', man(S.depManual) + (ccy() === 'USD' ? 'Para birimi zaten USD'
      : h ? `Son ${FIN.FX_YEARS} yılın yıllık ortalaması · ${FIN.esc(h.src)} · ${FIN.num(h.from, 4)} (${FIN.esc(h.fromDate)}) → ${FIN.num(h.to || FIN.cross('USD', ccy()), 4)}${h.toDate ? ' (' + FIN.esc(h.toDate) + ')' : ' (bugün)'} · pozitif = ${ccy()} dolara karşı değer kaybı`
        : 'Kur geçmişi alınamadı – elle girin'));
    FIN.$$('.ccyTag').forEach(e => e.textContent = ccy());
  }

  function compute() {
    const m = comp(), Y = S.years, P = S.amount, t = S.tax / 100;
    const i = S.rate / 100 / m, iNet = i * (1 - t), pi = S.infl / 100, dep = S.dep / 100;
    const fv = P * Math.pow(1 + iNet, Y * m);
    const grossInt = (fv - P) / (1 - t || 1);
    const taxAmt = grossInt * t;
    const netInt = fv - P;
    const realFv = fv / Math.pow(1 + pi, Y);
    // Dolar
    const spot = S.spot, fxEnd = spot * Math.pow(1 + dep, Y);
    const usdStart = P / spot, usdEnd = realFv / fxEnd, usdEndNom = fv / fxEnd;
    const us = FIN.rate('US', 'bank');
    const usInf = FIN.rate('US', 'inflation');
    const usdAlt = usdStart * Math.pow(1 + (us ? us.value : 0) / 100 * (1 - ((taxOf('US') || {}).rate || 0) / 100), Y) / Math.pow(1 + (usInf ? usInf.value : 0) / 100, Y);
    // Tablo
    const step = Y * m <= 60 ? 1 / m : 1;
    const rows = [];
    let prev = P;
    const pushRow = (tt, end) => {
      const gross = (end - prev) / (1 - t || 1);
      const fx = spot * Math.pow(1 + dep, tt);
      const real = end / Math.pow(1 + pi, tt);
      rows.push({ t: tt, start: prev, gross, tax: gross * t, end, real, fx, usd: real / fx });
      prev = end;
    };
    for (let tt = step; tt <= Y + 1e-9; tt += step) pushRow(tt, P * Math.pow(1 + iNet, tt * m));
    if (!rows.length || Math.abs(rows.at(-1).t - Y) > 1e-9) pushRow(Y, fv);
    return {
      m, fv, grossInt, taxAmt, netInt, realFv, realGain: realFv - P, realAnn: Math.pow(realFv / P, 1 / Y) - 1,
      ear: Math.pow(1 + i, m) - 1, lossToInfl: fv - realFv, rows, step,
      spot, fxEnd, usdStart, usdEnd, usdEndNom, usdGain: usdEnd - usdStart, usdAnn: Math.pow(usdEnd / usdStart, 1 / Y) - 1, usdAlt, usRate: us ? us.value : 0
    };
  }

  function periodLabel(t, step) {
    if (step === 1) return `${FIN.num(t, 0)}. yıl`;
    const months = Math.round(t * 12);
    return months % 12 === 0 ? `${months / 12}. yıl` : `${months}. ay`;
  }

  function render() {
    const C = ccy(), r = compute();
    const cls = v => v >= 0 ? 'pos' : 'neg';
    const usdOk = Number.isFinite(r.usdStart) && r.spot > 0;
    document.getElementById('tvmKpis').innerHTML = `
      <div class="kpi big"><span>Net faiz geliri (${FIN.num(S.years, S.years % 1 ? 2 : 0)} yıl, vergi sonrası)</span><b>${FIN.money(r.netInt, C)}</b></div>
      <div class="kpi"><span>Brüt faiz geliri</span><b>${FIN.money(r.grossInt, C)}</b></div>
      <div class="kpi neg"><span>Vergi / stopaj (%${FIN.num(S.tax, 2)})</span><b>${FIN.money(r.taxAmt, C)}</b></div>
      <div class="kpi"><span>Vade sonu toplam</span><b>${FIN.money(r.fv, C)}</b></div>
      <div class="kpi"><span>Efektif yıllık faiz (brüt)</span><b>${FIN.pct(r.ear * 100)}</b></div>
      <div class="kpi"><span>Yıllık enflasyon</span><b>${FIN.pct(S.infl)}</b></div>
      <div class="kpi ${cls(r.realGain)}"><span>Enflasyondan arındırılmış vade sonu</span><b>${FIN.money(r.realFv, C)}</b></div>
      <div class="kpi ${cls(r.realGain)}"><span>Reel kazanç / kayıp</span><b>${FIN.money(r.realGain, C)}</b></div>
      <div class="kpi ${cls(r.realGain)}"><span>Reel yıllık getiri</span><b>${FIN.pct(r.realAnn * 100)}</b></div>
      <div class="kpi"><span>Enflasyonun erittiği</span><b>${FIN.money(r.lossToInfl, C)}</b></div>`;
    document.getElementById('tvmUsd').innerHTML = !usdOk ? '<p class="neg">Dolar kuru alınamadı – kuru elle girin.</p>' : `
      <div class="kpis">
        <div class="kpi"><span>Vade başı dolar değeri</span><b>${FIN.money(r.usdStart, 'USD')}</b><small>kur ${FIN.num(r.spot, 4)}</small></div>
        <div class="kpi ${cls(r.usdGain)}"><span>Vade sonu dolar değeri (enflasyondan arındırılmış, tahmin)</span><b>${FIN.money(r.usdEnd, 'USD')}</b><small>tahmini kur ${FIN.num(r.fxEnd, 4)} · nominal tutarla: ${FIN.money(r.usdEndNom, 'USD')}</small></div>
        <div class="kpi ${cls(r.usdGain)}"><span>Dolar bazında reel kazanç / kayıp</span><b>${FIN.money(r.usdGain, 'USD')}</b></div>
        <div class="kpi ${cls(r.usdAnn)}"><span>Dolar bazında reel yıllık getiri</span><b>${FIN.pct(r.usdAnn * 100)}</b></div>
        ${C !== 'USD' ? `<div class="kpi"><span>Aynı para ABD'de dolar mevduatında (%${FIN.num(r.usRate)}, ABD enflasyonundan arındırılmış)</span><b>${FIN.money(r.usdAlt, 'USD')}</b></div>
        <div class="kpi ${cls(r.usdEnd - r.usdAlt)}"><span>Fark (bu ülke − dolar mevduatı)</span><b>${FIN.money(r.usdEnd - r.usdAlt, 'USD')}</b></div>` : ''}
      </div>
      ${C !== 'USD' ? `<div class="verdict ${cls(r.usdEnd - r.usdAlt)}">${r.usdEnd >= r.usdAlt
        ? `✅ Kur son ${FIN.FX_YEARS} yılın ortalaması kadar değişirse, ${C} mevduatı dolar bazında dolar mevduatından <b>${FIN.money(r.usdEnd - r.usdAlt, 'USD')}</b> daha fazla kazandırır.`
        : `⚠️ Kur son ${FIN.FX_YEARS} yılın ortalaması kadar değişirse, yüksek faize rağmen ${C} mevduatı dolar bazında <b>${FIN.money(r.usdAlt - r.usdEnd, 'USD')}</b> daha az kazandırır.`}</div>
        <p class="muted small">Dolar değeri, vade sonundaki <b>enflasyondan arındırılmış</b> tutarın tahmini kura bölünmesiyle bulunur (temkinli yaklaşım: hem enflasyon hem kur kaybı düşülür). Tahmin: ${C}, dolara karşı yılda %${FIN.num(S.dep)} değişir (son ${FIN.FX_YEARS} yılın ortalaması). Geçmiş kur hareketi geleceği garanti etmez.</p>` : ''}`;
    document.getElementById('tvmVerdict').innerHTML = r.realGain >= 0
      ? `<div class="verdict pos">✅ Vergi sonrası bu mevduat enflasyonu yeniyor: alım gücünüz yılda yaklaşık <b>%${FIN.num(r.realAnn * 100)}</b> artıyor.</div>`
      : `<div class="verdict neg">⚠️ Vergi sonrası bu mevduat enflasyonun gerisinde: alım gücünüz yılda yaklaşık <b>%${FIN.num(-r.realAnn * 100)}</b> eriyor.</div>`;
    document.getElementById('tvmTable').innerHTML = `<table class="tbl"><thead><tr><th>Dönem</th><th>Başlangıç</th><th>Brüt faiz</th><th>Vergi</th><th>Dönem sonu (net)</th><th>Enflasyondan arındırılmış</th><th>Tahmini kur</th><th>Dolar karşılığı (reel)</th></tr></thead><tbody>
      <tr><td>Vade başı</td><td></td><td></td><td></td><td><b>${FIN.money(S.amount, C)}</b></td><td>${FIN.money(S.amount, C)}</td><td>${FIN.num(r.spot, 4)}</td><td>${FIN.money(r.usdStart, 'USD')}</td></tr>
      ${r.rows.map(x => `<tr><td>${periodLabel(x.t, r.step)}</td><td>${FIN.money(x.start, C)}</td><td>${FIN.money(x.gross, C)}</td><td class="neg">${FIN.money(x.tax, C)}</td><td><b>${FIN.money(x.end, C)}</b></td><td class="${cls(x.real - S.amount)}">${FIN.money(x.real, C)}</td><td>${FIN.num(x.fx, 4)}</td><td class="${cls(x.usd - r.usdStart)}">${FIN.money(x.usd, 'USD')}</td></tr>`).join('')}
      <tr class="total"><td>Toplam</td><td></td><td>${FIN.money(r.grossInt, C)}</td><td>${FIN.money(r.taxAmt, C)}</td><td><b>${FIN.money(r.fv, C)}</b></td><td class="${cls(r.realGain)}"><b>${FIN.money(r.realFv, C)}</b></td><td>${FIN.num(r.fxEnd, 4)}</td><td class="${cls(r.usdGain)}"><b>${FIN.money(r.usdEnd, 'USD')}</b></td></tr>
      </tbody></table>`;
    S._last = { r, C };
    renderCompare();
  }

  function renderCompare() {
    const Y = S.years;
    const list = FIN.COUNTRIES.map(c => {
      const r = FIN.rate(c.iso2, 'bank'), inf = FIN.rate(c.iso2, 'inflation');
      if (!r) return null;
      const tx = (taxOf(c.iso2) || { rate: 0 }).rate / 100, m = r.comp || 1;
      const nom = Math.pow(1 + r.value / 100 * (1 - tx) / m, Y * m);
      const real = inf ? nom / Math.pow(1 + inf.value / 100, Y) : NaN;
      const dep = c.ccy === 'USD' ? 0 : depOf(c.ccy);
      const usd = dep == null ? NaN : real / Math.pow(1 + dep / 100, Y);
      return { c, r, inf, tx, nom, real, dep, usd };
    }).filter(Boolean).sort((a, b) => (Number.isFinite(b.usd) ? b.usd : -9) - (Number.isFinite(a.usd) ? a.usd : -9));
    const ann = v => Number.isFinite(v) ? FIN.pct((Math.pow(v, 1 / Y) - 1) * 100) : '—';
    document.getElementById('tvmCompare').innerHTML = `<table class="tbl compact"><thead><tr><th>Ülke</th><th>Banka</th><th>Faiz</th><th>Vergi</th><th>Net faiz geliri</th><th>Enflasyon</th><th>Reel yıllık</th><th>5 yıllık ort. kur değişimi</th><th>Dolar bazında reel yıllık</th></tr></thead><tbody>
      ${list.map(x => `<tr class="${x.c.iso2 === S.country ? 'hl' : ''}"><td><a href="#" data-pick="${x.c.iso2}">${x.c.flag} ${FIN.esc(x.c.name)}</a></td>
        <td class="left">${x.r.bank ? FIN.esc(x.r.src) : '<span class="muted">ülke ortalaması</span>'}</td><td>${FIN.pct(x.r.value)}</td><td>${FIN.pct(x.tx * 100, 1)}</td>
        <td>${FIN.pct((x.nom - 1) * 100)}</td><td>${x.inf ? FIN.pct(x.inf.value) : '—'}</td><td class="${x.real >= 1 ? 'pos' : 'neg'}">${ann(x.real)}</td>
        <td>${x.dep == null ? '—' : FIN.pct(x.dep)}</td><td class="${x.usd >= 1 ? 'pos' : 'neg'}"><b>${ann(x.usd)}</b></td></tr>`).join('')}
      </tbody></table>
      <p class="muted small">Seçili süre (${FIN.num(Y, Y % 1 ? 2 : 0)} yıl) ile; her ülkenin kendi vergi oranı uygulanmıştır. "Dolar bazında reel yıllık": vergi ve enflasyon sonrası tutar, kurun son ${FIN.FX_YEARS} yılın ortalaması kadar değişeceği varsayımıyla. Dolar bazında getiriye göre sıralı; satıra tıklayarak ülkeyi seçebilirsiniz.</p>`;
  }

  function read() {
    S.amount = FIN.val('tvmAmount'); S.years = Math.max(1 / 12, FIN.val('tvmYears'));
    S.tax = FIN.val('tvmTax'); S.rate = FIN.val('tvmRate'); S.infl = FIN.val('tvmInfl');
    S.dep = FIN.val('tvmDep'); S.spot = FIN.val('tvmSpot');
  }

  const MANUAL = { tvmRate: 'manual', tvmInfl: 'inflManual', tvmTax: 'taxManual', tvmDep: 'depManual', tvmSpot: 'spotManual' };
  const resetManual = () => Object.values(MANUAL).forEach(k => S[k] = false);

  FIN.register({
    id: 'tvm', icon: '⏳', title: 'Paranın Zaman Değeri',
    render: () => `
      <header class="mod-head"><h1>⏳ Paranın Zaman Değeri</h1>
        <p>Ülkeyi seçin: büyük bir bankanın mevduat faizi, faiz vergisi, enflasyon, dolar kuru ve son ${FIN.FX_YEARS} yılın kur trendi otomatik gelir. Tutarı ve süreyi girin.</p></header>
      <div class="grid2">
        <section class="card">
          <h2>Girdiler</h2>
          <label>Ülke<select id="tvmCountry">${countrySelect()}</select></label>
          <div class="row2">
            <label>Tutar (<span class="ccyTag"></span>)<input id="tvmAmount" type="number" step="any" value="${S.amount}"></label>
            <label>Süre (yıl)<input id="tvmYears" type="number" step="0.25" min="0.08" value="${S.years}"></label>
          </div>
          <label>Banka mevduat faizi (yıllık brüt %)<input id="tvmRate" type="number" step="0.01"></label>
          <div class="hint" id="tvmRateInfo"></div>
          <label>Faiz geliri vergisi / stopaj (%)<input id="tvmTax" type="number" step="0.5"></label>
          <div class="hint" id="tvmTaxInfo"></div>
          <label>Yıllık enflasyon (%)<input id="tvmInfl" type="number" step="0.1"></label>
          <div class="hint" id="tvmInflInfo"></div>
          <label>Dolar kuru (1 USD = ? <span class="ccyTag"></span>)<input id="tvmSpot" type="number" step="any"></label>
          <div class="hint" id="tvmSpotInfo"></div>
          <label>Beklenen yıllık kur değişimi (%)<input id="tvmDep" type="number" step="0.1"></label>
          <div class="hint" id="tvmDepInfo"></div>
          <button class="link" id="tvmReset" type="button">↺ Otomatik değerlere dön</button>
        </section>
        <section class="card">
          <h2>Sonuç</h2>
          <div id="tvmVerdict"></div>
          <div class="kpis" id="tvmKpis"></div>
          <h3>💵 Dolar karşılığı</h3>
          <div id="tvmUsd"></div>
        </section>
      </div>
      <section class="card">
        <div class="card-head"><h2>Hesap tablosu</h2><button id="tvmCsv" type="button">⬇ CSV / Excel</button></div>
        <div class="scroll" id="tvmTable"></div>
      </section>
      <section class="card"><h2>Ülkeler arası karşılaştırma</h2><div class="scroll" id="tvmCompare"></div></section>`,
    mount: (root) => {
      const go = () => { read(); render(); };
      root.addEventListener('input', (e) => { if (MANUAL[e.target.id]) S[MANUAL[e.target.id]] = true; go(); });
      root.addEventListener('change', (e) => {
        if (e.target.id === 'tvmCountry') { S.country = e.target.value; resetManual(); sync(); }
        go();
      });
      root.addEventListener('click', (e) => {
        const p = e.target.closest('[data-pick]');
        if (!p) return;
        e.preventDefault(); S.country = p.dataset.pick; resetManual();
        document.getElementById('tvmCountry').value = S.country; sync(); go(); window.scrollTo({ top: 0, behavior: 'smooth' });
      });
      document.getElementById('tvmReset').onclick = () => { resetManual(); sync(); go(); };
      document.getElementById('tvmCsv').onclick = () => {
        const { r, C } = S._last, c = FIN.byIso[S.country], b = FIN.rate(S.country, 'bank');
        FIN.downloadCsv(`mevduat-${c.iso2}.csv`, [
          ['Ülke', c.name, 'Banka', b ? b.src : '', 'Faiz %', S.rate, 'Vergi %', S.tax, 'Enflasyon %', S.infl, 'Süre (yıl)', S.years, 'USD kuru', S.spot, 'Yıllık kur değişimi %', S.dep],
          ['Dönem', `Başlangıç (${C})`, 'Brüt faiz', 'Vergi', 'Dönem sonu (net)', 'Enflasyondan arındırılmış', 'Tahmini kur', 'Dolar karşılığı (reel)'],
          ['Vade başı', '', '', '', S.amount, S.amount, r.spot, r.usdStart],
          ...r.rows.map(x => [periodLabel(x.t, r.step), x.start, x.gross, x.tax, x.end, x.real, x.fx, x.usd]),
          ['Toplam', '', r.grossInt, r.taxAmt, r.fv, r.realFv, r.fxEnd, r.usdEnd]
        ]);
      };
      sync(); go();
    },
    onData: () => { sync(); read(); render(); }
  });
})();
