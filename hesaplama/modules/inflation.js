// Modül: Enflasyon Hesabı (eğitim amaçlı) — faiz yok, yalnızca enflasyonun paranın değerine etkisi
(() => {
  const S = { country: 'TR', amount: 100000, months: 12, role: 'borrow', infl: null, manual: false };
  const ccy = () => FIN.byIso[S.country].ccy;

  function sync() {
    const inf = FIN.rate(S.country, 'inflation');
    if (!S.manual) S.infl = inf ? inf.value : 0;
    const el = document.getElementById('infRate'); if (el) el.value = +(+S.infl).toFixed(2);
    const h = document.getElementById('infRateInfo');
    if (h) h.innerHTML = (S.manual ? '✍️ Elle girildi · ' : '') + 'Yıllık enflasyon: ' + FIN.rateLabel(inf);
    FIN.$$('.ccyTag').forEach(e => e.textContent = ccy());
  }

  function read() {
    S.amount = FIN.val('infAmount'); S.months = Math.max(1, Math.round(FIN.val('infMonths')));
    S.infl = FIN.val('infRate'); S.role = document.querySelector('input[name=infRole]:checked').value;
  }

  // Aylık enflasyon: yıllık oranın bileşik aylık karşılığı
  const pvFactor = (annual, months) => Math.pow(1 + annual / 100, months / 12);

  function render() {
    const C = ccy(), A = S.amount, n = S.months, f = pvFactor(S.infl, n);
    const pv = A / f;                 // vade sonunda ödenen A'nın bugünkü değeri
    const keep = A * f;               // aynı alım gücü için vade sonunda ödenmesi gereken
    const lost = A - pv;              // enflasyonun erittiği alım gücü (bugünün parasıyla)
    const lostPct = (1 - 1 / f) * 100;
    const monthly = (Math.pow(1 + S.infl / 100, 1 / 12) - 1) * 100;
    const borrow = S.role === 'borrow';
    const sure = n % 12 === 0 ? `${n / 12} yıl` : `${n} ay`;

    document.getElementById('infStory').innerHTML = borrow
      ? `<div class="verdict pos">🙂 <b>Borç alan kazanır.</b> Bugün ${FIN.money(A, C)} borç alıp ${sure} sonra aynı ${FIN.money(A, C)} tutarı geri öderseniz, ödediğiniz paranın bugünkü değeri yalnızca <b>${FIN.money(pv, C)}</b> olur. Enflasyon sayesinde <b>${FIN.money(lost, C)}</b> (%${FIN.num(lostPct)}) alım gücü kazancınız olur.</div>`
      : `<div class="verdict neg">😟 <b>Borç veren kaybeder.</b> Bugün ${FIN.money(A, C)} borç verip ${sure} sonra aynı ${FIN.money(A, C)} tutarı geri alırsanız, aldığınız paranın bugünkü değeri yalnızca <b>${FIN.money(pv, C)}</b> olur. Enflasyon yüzünden <b>${FIN.money(lost, C)}</b> (%${FIN.num(lostPct)}) alım gücü kaybedersiniz.</div>`;

    document.getElementById('infKpis').innerHTML = `
      <div class="kpi big"><span>${sure} sonra ödenen ${FIN.money(A, C)}'nin bugünkü değeri</span><b>${FIN.money(pv, C)}</b></div>
      <div class="kpi ${borrow ? 'pos' : 'neg'}"><span>${borrow ? 'Borçlunun alım gücü kazancı' : 'Alacaklının alım gücü kaybı'}</span><b>${FIN.money(lost, C)}</b></div>
      <div class="kpi"><span>Paranın değer kaybı</span><b>%${FIN.num(lostPct)}</b></div>
      <div class="kpi"><span>Aynı alım gücü için geri ödenmesi gereken</span><b>${FIN.money(keep, C)}</b></div>
      <div class="kpi"><span>Aylık enflasyon (ortalama)</span><b>%${FIN.num(monthly)}</b></div>`;

    let rows = '';
    for (let k = 1; k <= n; k++) {
      const fk = pvFactor(S.infl, k);
      rows += `<tr><td>${k}. ay</td><td>${FIN.money(A / fk, C)}</td><td class="neg">%${FIN.num((1 - 1 / fk) * 100)}</td><td>${FIN.money(A * fk, C)}</td></tr>`;
    }
    document.getElementById('infTable').innerHTML = `<table class="tbl"><thead><tr><th>Süre</th><th>${FIN.money(A, C)}'nin bugünkü değeri</th><th>Toplam değer kaybı</th><th>Alım gücünü korumak için gereken tutar</th></tr></thead>
      <tbody><tr><td>Bugün</td><td>${FIN.money(A, C)}</td><td>%0</td><td>${FIN.money(A, C)}</td></tr>${rows}</tbody></table>`;

    const list = FIN.COUNTRIES.map(c => ({ c, inf: FIN.rate(c.iso2, 'inflation') })).filter(x => x.inf)
      .sort((a, b) => b.inf.value - a.inf.value);
    document.getElementById('infCountries').innerHTML = `<table class="tbl compact"><thead><tr><th>Ülke</th><th>Yıllık enflasyon</th><th>Aylık ort.</th><th>${sure} sonra 100 birimin bugünkü değeri</th><th>Değer kaybı</th><th>Kaynak</th></tr></thead><tbody>
      ${list.map(x => { const fk = pvFactor(x.inf.value, n); return `<tr class="${x.c.iso2 === S.country ? 'hl' : ''}"><td><a href="#" data-pick="${x.c.iso2}">${x.c.flag} ${FIN.esc(x.c.name)}</a></td><td><b>${FIN.pct(x.inf.value)}</b></td><td>${FIN.pct((Math.pow(1 + x.inf.value / 100, 1 / 12) - 1) * 100)}</td><td>${FIN.num(100 / fk)} ${x.c.ccy}</td><td class="neg">%${FIN.num((1 - 1 / fk) * 100)}</td><td class="muted">${FIN.esc(x.inf.src)} ${FIN.esc(x.inf.date)}</td></tr>`; }).join('')}
      </tbody></table>`;
  }

  FIN.register({
    id: 'enflasyon', icon: '🎓', title: 'Enflasyon Hesabı',
    render: () => `
      <header class="mod-head"><h1>🎓 Enflasyon Hesabı</h1>
        <p>Eğitim amaçlı: faiz yok, yalnızca enflasyon. Bugün borç alıp ya da verip belirli bir süre sonra aynı tutar geri ödendiğinde, o paranın bugünkü değeri ne olur?</p></header>
      <div class="grid2">
        <section class="card">
          <h2>Girdiler</h2>
          <div class="seg">
            <label><input type="radio" name="infRole" value="borrow" ${S.role === 'borrow' ? 'checked' : ''}> Borç aldım</label>
            <label><input type="radio" name="infRole" value="lend" ${S.role === 'lend' ? 'checked' : ''}> Borç verdim</label>
          </div>
          <label>Ülke<select id="infCountry">${FIN.countryOptions(S.country)}</select></label>
          <label>Tutar (<span class="ccyTag"></span>)<input id="infAmount" type="number" step="any" value="${S.amount}"></label>
          <label>Süre (ay)<input id="infMonths" type="number" step="1" min="1" max="600" value="${S.months}"></label>
          <div class="chips">${[1, 3, 6, 12, 24, 60].map(m => `<button type="button" data-months="${m}">${m < 12 ? m + ' ay' : m / 12 + ' yıl'}</button>`).join('')}</div>
          <label>Yıllık enflasyon (%)<input id="infRate" type="number" step="0.1"></label>
          <div class="hint" id="infRateInfo"></div>
          <button class="link" id="infReset" type="button">↺ Otomatik enflasyon değerine dön</button>
        </section>
        <section class="card">
          <h2>Sonuç</h2>
          <div id="infStory"></div>
          <div class="kpis" id="infKpis"></div>
        </section>
      </div>
      <section class="card"><h2>Ay ay paranın değeri</h2><div class="scroll" id="infTable"></div></section>
      <section class="card"><h2>Ülkelerin enflasyon değerleri</h2><div class="scroll" id="infCountries"></div></section>
      <section class="card note"><h2>Nasıl hesaplanıyor?</h2>
        <ul>
          <li><b>Bugünkü değer</b> = Tutar ÷ (1 + yıllık enflasyon)<sup>ay/12</sup>. Örneğin %30 enflasyonda 12 ay sonra ödenen 100 TL'nin bugünkü değeri 100 ÷ 1,30 ≈ 76,9 TL'dir.</li>
          <li><b>Borç alan</b> parayı bugün daha değerliyken harcar, daha değersizken geri öder; aradaki fark borçlunun lehinedir. <b>Borç veren</b> için tersi geçerlidir. Bu yüzden enflasyonlu ekonomilerde faiz, en azından enflasyon kadar olmalıdır.</li>
          <li><b>Alım gücünü korumak için gereken tutar</b> = Tutar × (1 + enflasyon)<sup>ay/12</sup>: borç verenin kayıp yaşamaması için geri alması gereken en düşük tutar.</li>
          <li>Enflasyon değerleri IMF'in bu yılki tahminidir (yoksa World Bank'ın son yıllık verisi) ve gelecek ayların enflasyonu farklı olabilir.</li>
        </ul></section>`,
    mount: (root) => {
      const go = () => { read(); render(); };
      root.addEventListener('input', (e) => { if (e.target.id === 'infRate') S.manual = true; go(); });
      root.addEventListener('change', (e) => {
        if (e.target.id === 'infCountry') { S.country = e.target.value; S.manual = false; sync(); }
        go();
      });
      root.addEventListener('click', (e) => {
        const m = e.target.closest('[data-months]');
        if (m) { document.getElementById('infMonths').value = m.dataset.months; go(); return; }
        const p = e.target.closest('[data-pick]');
        if (p) { e.preventDefault(); S.country = p.dataset.pick; S.manual = false; document.getElementById('infCountry').value = S.country; sync(); go(); window.scrollTo({ top: 0, behavior: 'smooth' }); }
      });
      document.getElementById('infReset').onclick = () => { S.manual = false; sync(); go(); };
      sync(); go();
    },
    onData: () => { sync(); read(); render(); }
  });
})();
