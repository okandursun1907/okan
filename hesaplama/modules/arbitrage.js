// Modül: Faiz Arbitrajı (bir ülkeden borç al, başka bir ülkede faize yatır)
(() => {
  const S = {
    a: 'JP', b: 'TR', srcA: 'policy', srcB: 'bank', sprA: 1.5, sprB: 0,
    rA: null, rB: null, manA: false, manB: false,
    amount: 1000000, months: 12, spot: null, manSpot: false,
    fxCost: 0.2, tax: 0, scen: 'hist', manualDep: 10, fwd: null
  };
  const SOURCES = [['bank', 'Banka mevduat faizi'], ['policy', 'Politika faizi'], ['deposit', 'Mevduat faizi'], ['lending', 'Kredi faizi']];
  const ccyA = () => FIN.byIso[S.a].ccy, ccyB = () => FIN.byIso[S.b].ccy;

  function baseRate(iso, src, spr) { const r = FIN.rate(iso, src); return r ? r.value + spr : null; }

  function sync() {
    if (!S.manA) S.rA = baseRate(S.a, S.srcA, S.sprA);
    if (!S.manB) S.rB = baseRate(S.b, S.srcB, S.sprB);
    if (!S.manSpot) S.spot = FIN.cross(ccyA(), ccyB());
    const set = (id, v, d = 4) => { const el = document.getElementById(id); if (el) el.value = Number.isFinite(v) ? +(+v).toFixed(d) : ''; };
    set('arRA', S.rA); set('arRB', S.rB); set('arSpot', S.spot, 6);
    const info = (id, iso, src, spr, man) => {
      const el = document.getElementById(id);
      if (el) el.innerHTML = (man ? '✍️ Elle girildi · ' : `Baz ${spr >= 0 ? '+' : ''}${FIN.num(spr)} puan · `) + FIN.rateLabel(FIN.rate(iso, src));
    };
    info('arRAInfo', S.a, S.srcA, S.sprA, S.manA); info('arRBInfo', S.b, S.srcB, S.sprB, S.manB);
    const si = document.getElementById('arSpotInfo');
    if (si) si.innerHTML = (S.manSpot ? '✍️ Elle girildi · ' : '') + `1 ${ccyA()} = ? ${ccyB()} · ${FIN.esc(FIN.status.fx)}`;
    FIN.$$('.ccyA').forEach(e => e.textContent = ccyA()); FIN.$$('.ccyB').forEach(e => e.textContent = ccyB());
  }

  function read() {
    S.rA = FIN.val('arRA'); S.rB = FIN.val('arRB'); S.spot = FIN.val('arSpot');
    S.amount = FIN.val('arAmount'); S.months = Math.max(1, FIN.val('arMonths'));
    S.fxCost = FIN.val('arFxCost'); S.tax = FIN.val('arTax');
    S.sprA = FIN.val('arSprA'); S.sprB = FIN.val('arSprB');
    S.scen = document.getElementById('arScen').value; S.manualDep = FIN.val('arDep');
    const f = document.getElementById('arFwd').value; S.fwd = f === '' ? null : FIN.val('arFwd');
    document.getElementById('arDepWrap').hidden = S.scen !== 'manual';
    document.getElementById('arFwdWrap').hidden = S.scen !== 'forward';
  }

  function inflOf(iso) { const r = FIN.rate(iso, 'inflation'); return r ? r.value : null; }

  // Çekirdek hesap: S_T = vade sonu kur (B / A)
  function outcome(p, ST) {
    const T = p.months / 12;
    const c = p.fxCost / 100;
    const debt = p.amount * Math.pow(1 + p.rA / 100, T);
    const b0 = p.amount * p.spot * (1 - c);
    const grossB = b0 * Math.pow(1 + p.rB / 100, T);
    const netB = b0 + (grossB - b0) * (1 - p.tax / 100);
    const back = netB / ST * (1 - c);
    const profit = back - debt;
    return { T, debt, b0, grossB, netB, back, profit, ret: profit / p.amount, annRet: Math.pow(Math.max(1e-9, back / debt), 1 / T) - 1 };
  }

  function expectedST(p) {
    const T = p.months / 12;
    if (p.scen === 'const') return { ST: p.spot, label: 'Kur sabit kalırsa' };
    if (p.scen === 'hist') {
      const hA = FIN.fxTrend(ccyA()), hB = FIN.fxTrend(ccyB());
      if (hA && hB) return { ST: p.spot * Math.pow((1 + hB.cagr) / (1 + hA.cagr), T), label: `Son ${FIN.FX_YEARS} yılın ortalama kur trendiyle (${ccyB()}/USD %${FIN.num(hB.cagr * 100, 1)}, ${ccyA()}/USD %${FIN.num(hA.cagr * 100, 1)} yıllık)` };
      return { ST: p.spot, label: 'Kur geçmişi yok → kur sabit varsayıldı' };
    }
    if (p.scen === 'manual') return { ST: p.spot * Math.pow(1 + p.manualDep / 100, T), label: `${ccyB()} yıllık %${FIN.num(p.manualDep, 1)} değer kaybederse` };
    if (p.scen === 'forward') {
      if (p.fwd > 0) return { ST: p.fwd, label: 'Piyasa forward kuruyla (kur riski kapatılmış)' };
      return { ST: cipForward(p), label: 'Forward girilmedi → teorik forward (CIP)' };
    }
    const iA = inflOf(S.a), iB = inflOf(S.b);
    if (iA == null || iB == null) return { ST: p.spot, label: 'Enflasyon verisi yok → kur sabit varsayıldı' };
    return { ST: p.spot * Math.pow((1 + iB / 100) / (1 + iA / 100), T), label: `Enflasyon farkı kadar (PPP: ${ccyB()} %${FIN.num(iB, 1)} vs ${ccyA()} %${FIN.num(iA, 1)})` };
  }
  const cipForward = p => p.spot * Math.pow(1 + p.rB / 100, p.months / 12) / Math.pow(1 + p.rA / 100, p.months / 12);

  function render() {
    const p = { ...S };
    const out = document.getElementById('arOut');
    if (!(p.spot > 0) || !(p.amount > 0)) { out.innerHTML = '<p class="neg">Geçerli bir kur ve tutar girin.</p>'; return; }
    const A = ccyA(), B = ccyB();
    const exp = expectedST(p);
    const o = outcome(p, exp.ST);
    const c = p.fxCost / 100;
    const breakST = o.netB * (1 - c) / o.debt;          // kâr = 0 olan vade sonu kur
    const breakDep = breakST / p.spot - 1;              // B'nin dayanabileceği toplam değer kaybı
    const breakDepAnn = Math.pow(breakST / p.spot, 1 / o.T) - 1;
    const fwd = cipForward(p);
    const carry = p.rB * (1 - p.tax / 100) - p.rA;
    const verdict = o.profit > 0
      ? `<div class="verdict pos">✅ Bu senaryoda arbitraj <b>kârlı</b>: ${FIN.money(o.profit, A)} (yıllık %${FIN.num(o.annRet * 100)})</div>`
      : `<div class="verdict neg">❌ Bu senaryoda arbitraj <b>zararlı</b>: ${FIN.money(o.profit, A)}</div>`;
    const covered = p.scen === 'forward' && p.fwd > 0
      ? (o.profit > 0 ? '<p class="pos">Kur riski forward ile kapatıldığı halde kâr var → <b>gerçek (riskten arındırılmış) arbitraj</b> fırsatı. İşlem maliyetlerini ve karşı taraf riskini teyit edin.</p>'
        : '<p class="muted">Forward ile kur riski kapatıldığında kâr kalmıyor — piyasa faiz paritesine (CIP) uygun fiyatlıyor.</p>')
      : `<p class="muted small">Not: Bu bir <b>karşılıksız (kur riski açık) faiz arbitrajı / carry trade</b> hesabıdır. Teorik forward kur ${FIN.num(fwd, 4)} ${B}/${A}; bankanızın forward kotasyonu bundan yüksekse (daha az ${B} değer kaybı fiyatlıyorsa) risksiz arbitraj olabilir — "Piyasa forward kuru" senaryosuyla test edin.</p>`;

    // Duyarlılık tablosu
    const steps = [-20, -10, -5, 0, 5, 10, 15, 20, 30, 40, 50, 75];
    const sens = steps.map(d => { const ST = p.spot * (1 + d / 100); return { d, ST, ...outcome(p, ST) }; });

    out.innerHTML = `
      ${verdict}
      <p class="muted">${FIN.esc(exp.label)} → vade sonu beklenen kur: <b>${FIN.num(exp.ST, 4)} ${B}/${A}</b> (bugün ${FIN.num(p.spot, 4)})</p>
      <div class="kpis">
        <div class="kpi"><span>Borç (${A}) vade sonu geri ödeme</span><b>${FIN.money(o.debt, A)}</b></div>
        <div class="kpi"><span>${B}'ye çevrilen</span><b>${FIN.money(o.b0, B)}</b></div>
        <div class="kpi"><span>${B} yatırım vade sonu (net)</span><b>${FIN.money(o.netB, B)}</b></div>
        <div class="kpi"><span>${A}'ye geri çevrilen</span><b>${FIN.money(o.back, A)}</b></div>
        <div class="kpi ${o.profit >= 0 ? 'pos' : 'neg'}"><span>Net kâr / zarar</span><b>${FIN.money(o.profit, A)}</b></div>
        <div class="kpi"><span>Faiz farkı (net, yıllık)</span><b>${FIN.num(carry)} puan</b></div>
        <div class="kpi ${breakDep > 0 ? 'pos' : 'neg'}"><span>Başabaş: ${B} en fazla şu kadar değer kaybedebilir</span><b>%${FIN.num(breakDep * 100)} toplam · %${FIN.num(breakDepAnn * 100)} yıllık</b></div>
        <div class="kpi"><span>Başabaş vade sonu kur</span><b>${FIN.num(breakST, 4)} ${B}/${A}</b></div>
        <div class="kpi"><span>Teorik forward (CIP)</span><b>${FIN.num(fwd, 4)} ${B}/${A}</b></div>
      </div>
      ${covered}
      <h3>Kur senaryolarına göre sonuç</h3>
      <div class="scroll"><table class="tbl"><thead><tr><th>${B}'nin ${A} karşısında toplam değişimi</th><th>Vade sonu kur</th><th>Geri çevrilen (${A})</th><th>Kâr / zarar (${A})</th><th>Getiri (borca göre)</th></tr></thead><tbody>
      ${sens.map(x => `<tr><td>${x.d > 0 ? `%${x.d} değer kaybı` : x.d < 0 ? `%${-x.d} değer kazancı` : 'Değişim yok'}</td><td>${FIN.num(x.ST, 4)}</td><td>${FIN.money(x.back, A)}</td><td class="${x.profit >= 0 ? 'pos' : 'neg'}"><b>${FIN.money(x.profit, A)}</b></td><td class="${x.profit >= 0 ? 'pos' : 'neg'}">${FIN.pct(x.ret * 100)}</td></tr>`).join('')}
      </tbody></table></div>`;
    S._sens = sens;
    renderScan();
  }

  // Tüm ülkeleri tara: A'dan borç alıp her B'de yatırımın 1 yıllık beklenen sonucu (PPP varsayımıyla)
  function renderScan() {
    const iA = inflOf(S.a);
    const seen = new Set();
    const rows = FIN.COUNTRIES.filter(c => c.iso2 !== S.a && c.ccy !== ccyA()).map(c => {
      const key = c.ccy + (c.bis || c.iso2); if (seen.has(key)) return null; seen.add(key);
      const rB = baseRate(c.iso2, S.srcB, S.sprB); if (rB == null) return null;
      const iB = inflOf(c.iso2);
      const rBn = rB * (1 - S.tax / 100);
      const k = (1 - S.fxCost / 100) ** 2;
      const breakAnn = (1 + rBn / 100) * k / (1 + S.rA / 100) - 1;               // 1 yılda B'nin dayanabileceği değer kaybı
      const ppp = (iA != null && iB != null) ? (1 + iB / 100) / (1 + iA / 100) - 1 : null;
      const exp = ppp == null ? null : (1 + rBn / 100) * k / ((1 + S.rA / 100) * (1 + ppp)) - 1;
      return { c, rB, iB, diff: rBn - S.rA, breakAnn, ppp, exp };
    }).filter(Boolean).sort((x, y) => (y.exp ?? -9) - (x.exp ?? -9));
    document.getElementById('arScan').innerHTML = `<table class="tbl compact"><thead><tr><th>Yatırım ülkesi</th><th>Faiz</th><th>Faiz farkı</th><th>Enflasyon</th><th>Başabaş yıllık değer kaybı</th><th>PPP beklenen değer kaybı</th><th>Beklenen net (1 yıl)</th></tr></thead><tbody>
      ${rows.map(x => `<tr class="${x.c.iso2 === S.b ? 'hl' : ''}"><td><a href="#" data-pick="${x.c.iso2}">${x.c.flag} ${FIN.esc(x.c.name)}</a></td><td>${FIN.pct(x.rB)}</td><td class="${x.diff >= 0 ? 'pos' : 'neg'}">${FIN.num(x.diff)} p</td><td>${FIN.pct(x.iB)}</td>
      <td>${FIN.pct(x.breakAnn * 100)}</td><td>${x.ppp == null ? '—' : FIN.pct(x.ppp * 100)}</td><td class="${(x.exp ?? 0) >= 0 ? 'pos' : 'neg'}"><b>${x.exp == null ? '—' : FIN.pct(x.exp * 100)}</b></td></tr>`).join('')}
      </tbody></table>
      <p class="muted small">Borç: ${FIN.byIso[S.a].flag} ${FIN.esc(FIN.byIso[S.a].name)} %${FIN.num(S.rA)}. "Beklenen net", kurun iki ülke arasındaki son yıllık enflasyon farkı kadar değişeceği (satın alma gücü paritesi) varsayımıyla 1 yıllık getiridir; kesin değildir. Satıra tıklayarak o ülkeyi seçebilirsiniz.</p>`;
  }

  FIN.register({
    id: 'arbitraj', icon: '🔀', title: 'Faiz Arbitrajı',
    render: () => `
      <header class="mod-head"><h1>🔀 Faiz Arbitrajı</h1>
        <p>Bir ülkeden düşük faizle borçlanıp başka bir ülkede yüksek faizle değerlendirdiğinizde, kur değişimi ve maliyetler sonrası fırsat olup olmadığını gösterir.</p></header>
      <div class="grid2">
        <section class="card">
          <h2>1 · Borç alınan ülke</h2>
          <label>Ülke<select id="arA">${FIN.countryOptions(S.a)}</select></label>
          <div class="row2">
            <label>Faiz kaynağı<select id="arSrcA">${SOURCES.map(([v, t]) => `<option value="${v}" ${v === S.srcA ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
            <label>+ Banka marjı (puan)<input id="arSprA" type="number" step="0.25" value="${S.sprA}"></label>
          </div>
          <label>Borçlanma faizi (yıllık %)<input id="arRA" type="number" step="0.01"></label>
          <div class="hint" id="arRAInfo"></div>
          <h2>2 · Yatırım yapılan ülke</h2>
          <label>Ülke<select id="arB">${FIN.countryOptions(S.b)}</select></label>
          <div class="row2">
            <label>Faiz kaynağı<select id="arSrcB">${SOURCES.map(([v, t]) => `<option value="${v}" ${v === S.srcB ? 'selected' : ''}>${t}</option>`).join('')}</select></label>
            <label>± Marj (puan)<input id="arSprB" type="number" step="0.25" value="${S.sprB}"></label>
          </div>
          <label>Yatırım faizi (yıllık %)<input id="arRB" type="number" step="0.01"></label>
          <div class="hint" id="arRBInfo"></div>
          <h2>3 · İşlem</h2>
          <div class="row2">
            <label>Borç tutarı (<span class="ccyA"></span>)<input id="arAmount" type="number" step="any" value="${S.amount}"></label>
            <label>Vade (ay)<input id="arMonths" type="number" step="1" min="1" value="${S.months}"></label>
          </div>
          <label>Spot kur (1 <span class="ccyA"></span> = ? <span class="ccyB"></span>)<input id="arSpot" type="number" step="any"></label>
          <div class="hint" id="arSpotInfo"></div>
          <div class="row2">
            <label>Kur çevirme maliyeti (% / işlem)<input id="arFxCost" type="number" step="0.05" value="${S.fxCost}"></label>
            <label>Faiz geliri vergisi (%)<input id="arTax" type="number" step="0.5" value="${S.tax}"></label>
          </div>
          <label>Vade sonu kur senaryosu<select id="arScen">
            <option value="hist" ${S.scen === 'hist' ? 'selected' : ''}>Son 5 yılın ortalama kur değişimi</option>
            <option value="ppp" ${S.scen === 'ppp' ? 'selected' : ''}>Enflasyon farkı kadar değişir (PPP)</option>
            <option value="const" ${S.scen === 'const' ? 'selected' : ''}>Kur sabit kalır</option>
            <option value="manual" ${S.scen === 'manual' ? 'selected' : ''}>Yıllık değer kaybını ben gireyim</option>
            <option value="forward" ${S.scen === 'forward' ? 'selected' : ''}>Piyasa forward kuru (kur riski kapalı)</option></select></label>
          <label id="arDepWrap"><span class="ccyB"></span> yıllık değer kaybı (%) (eksi = değer kazancı)<input id="arDep" type="number" step="0.5" value="${S.manualDep}"></label>
          <label id="arFwdWrap">Bankanın vade sonu forward kuru (<span class="ccyB"></span>/<span class="ccyA"></span>)<input id="arFwd" type="number" step="any" value="${S.fwd ?? ''}"></label>
          <button class="link" id="arReset" type="button">↺ İnternetteki faiz ve kurlara dön</button>
        </section>
        <section class="card"><h2>Sonuç</h2><div id="arOut"></div></section>
      </div>
      <section class="card"><h2>Fırsat taraması</h2><p class="muted small">Seçili borç ülkesinden borçlanıp diğer tüm ülkelerde değerlendirmenin karşılaştırması.</p><div class="scroll" id="arScan"></div></section>
      <section class="card note"><h2>Nasıl okunur?</h2>
        <ul><li><b>Faiz farkı</b> tek başına kâr değildir: yüksek faizli para birimi genellikle değer kaybeder. Uluslararası faiz paritesine göre, kur riski forward ile kapatıldığında fark sıfırlanır.</li>
        <li><b>Başabaş değer kaybı</b>, yatırım yapılan para biriminin kârı sıfırlamadan önce ne kadar değer kaybedebileceğini gösterir. Beklediğiniz kur hareketi bunun altındaysa fırsat var demektir.</li>
        <li>Gerçek uygulamada bireysel borçlanma faizleri politika faizinin üstündedir — banka marjını gerçekçi girin. Teminat, vergi, sermaye kontrolleri ve erken kapama maliyetleri sonucu değiştirebilir.</li>
        <li>Bu araç bilgilendirme amaçlıdır; yatırım tavsiyesi değildir.</li></ul></section>`,
    mount: (root) => {
      const go = () => { read(); render(); };
      root.addEventListener('input', (e) => {
        const id = e.target.id;
        if (id === 'arRA') S.manA = true;
        if (id === 'arRB') S.manB = true;
        if (id === 'arSpot') S.manSpot = true;
        if (id === 'arSprA' || id === 'arSprB') { S.sprA = FIN.val('arSprA'); S.sprB = FIN.val('arSprB'); if (id === 'arSprA') S.manA = false; else S.manB = false; sync(); }
        go();
      });
      root.addEventListener('change', (e) => {
        const id = e.target.id;
        if (id === 'arA') { S.a = e.target.value; S.manA = false; S.manSpot = false; S.fwd = null; document.getElementById('arFwd').value = ''; sync(); }
        if (id === 'arB') { S.b = e.target.value; S.manB = false; S.manSpot = false; S.fwd = null; document.getElementById('arFwd').value = ''; sync(); }
        if (id === 'arSrcA') { S.srcA = e.target.value; S.manA = false; sync(); }
        if (id === 'arSrcB') { S.srcB = e.target.value; S.manB = false; sync(); }
        go();
      });
      root.addEventListener('click', (e) => {
        const pick = e.target.closest('[data-pick]');
        if (pick) {
          e.preventDefault(); S.b = pick.dataset.pick; S.manB = false; S.manSpot = false;
          document.getElementById('arB').value = S.b; sync(); go(); window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      });
      document.getElementById('arReset').onclick = () => { S.manA = S.manB = S.manSpot = false; sync(); go(); };
      sync(); go();
    },
    onData: () => { sync(); read(); render(); }
  });
})();
