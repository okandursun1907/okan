// Vatandaşın ulaşabildiği mevduat faizleri: her ülke için bilinen büyük bir bankanın
// ~1 yıllık mevduat ürünü. Bankaların herkese açık bir API'si olmadığı için bu tablo
// elle güncellenir (tarih ve kaynak linki her satırda). Oranlar brüt, yıllıktır.
// comp = yılda kaç kez faiz eklenir/yenilenir (ör. Türkiye 32 günlük vadeli → yaklaşık aylık).
// Bu tabloda olmayan ülkeler için uygulama World Bank'ın ülke ortalama mevduat faizini
// gösterir ve bunu açıkça belirtir.
window.FIN = window.FIN || {};
FIN.BANKS = {
  TR: { bank: 'Garanti BBVA', product: '32 gün vadeli TL (vade sonunda yenilenerek)', rate: 38.0, comp: 12, date: 'Kasım 2026', url: 'https://www.takvim.com.tr/ekonomi/2026/11/04/kasim-2026-mevduat-faiz-oranlari-belli-oldu' },
  AE: { bank: 'Emirates NBD', product: '12 ay sabit mevduat (AED, min. 10.000)', rate: 2.85, comp: 1, date: 'Kasım 2026', url: 'https://www.emiratesnbd.com/en/specialized-services/rates-and-charges/fixed-deposit-rates' },
  GB: { bank: 'Barclays', product: '1 Year Fixed Rate Savings Bond', rate: 4.25, comp: 12, date: '2026', url: 'https://barclays.co.uk/savings/bonds/1-year-fixed-rate-savings-bond' },
  US: { bank: 'Chase (JPMorgan)', product: '12 aylık CD (standart müşteri)', rate: 1.50, comp: 1, date: '2026', url: 'https://www.nerdwallet.com/banking/learn/chase-cd-rates' },
  XM: { bank: 'Deutsche Bank', product: 'FestzinsSparen 12 ay (EUR)', rate: 2.30, comp: 1, date: 'Eylül 2026', url: 'https://www.finanztip.de/festgeld/deutsche-bank-festgeld/' },
  DE: { bank: 'Deutsche Bank', product: 'FestzinsSparen 12 ay (EUR)', rate: 2.30, comp: 1, date: 'Eylül 2026', url: 'https://www.finanztip.de/festgeld/deutsche-bank-festgeld/' },
  ES: { bank: 'Banco Santander', product: 'Depósito 12 meses (kişiye özel, min. 15.000 €)', rate: 2.243, comp: 1, date: 'Temmuz 2026', url: 'https://roams.es/finanzas/entidades-financieras/santander/depositos/' },
  PT: { bank: 'Millennium bcp', product: 'Depósito APP 12 ay (50.000 €)', rate: 2.00, comp: 1, date: 'Ekim 2026', url: 'https://economiafinancas.com/depositos-a-prazo-a-12-meses/' },
  GR: { bank: 'Piraeus Bank', product: '12 ay vadeli (100–250 bin €)', rate: 1.40, comp: 1, date: '2026', url: 'https://pickthebank.eu/el/statheres-katastaseis/ellada/' },
  CY: { bank: 'Kıbrıs bankaları ortalaması', product: '≤1 yıl hane halkı mevduatı (banka bazlı veri bulunamadı)', rate: 1.62, comp: 1, date: 'Kasım 2026', url: 'https://cyprus-mail.com/2026/11/11/which-banks-charge-the-lowest-interest-rates-for-new-mortgages-in-cyprus' },
  CH: { bank: 'UBS', product: 'Festgeld 12 ay (yeni para kampanyası)', rate: 1.00, comp: 1, date: 'Eylül 2026', url: 'https://www.ubs.com/ch/en/private/accounts-and-cards/fixed-term-deposit.html' },
  JP: { bank: 'MUFG Bank', product: '1 yıllık 定期預金 (süper vadeli)', rate: 0.70, comp: 1, date: '2 Kasım 2026', url: 'https://www.bk.mufg.jp/news/news2026/pdf/news1030_2.pdf' },
  GE: { bank: 'Gürcistan bankaları ortalaması (NBG)', product: 'GEL vadeli mevduat ağırlıklı ort. (TBC/BoG verisi bulunamadı)', rate: 8.91, comp: 1, date: 'Temmuz 2026', url: 'https://nbg.gov.ge/en/effective-interest-rates-for-deposits' },
  IN: { bank: 'HDFC Bank', product: '1 yıl – 15 ay vadeli FD', rate: 6.25, comp: 4, date: 'Mart 2026 (Kasım\'da artırım duyuruldu)', url: 'https://www.hdfc.bank.in/interest-rates' },
  CA: { bank: 'RBC Royal Bank', product: '1 yıl non-redeemable GIC', rate: 2.45, comp: 1, date: 'Kasım 2026', url: 'https://www.nerdwallet.com/ca/banking/best-rbc-gic-rates' },
  AU: { bank: 'Commonwealth Bank', product: '12 ay term deposit (özel teklif)', rate: 5.40, comp: 1, date: '20 Kasım 2026', url: 'https://www.commbank.com.au/banking/term-deposits/rates-and-fees.html' },
  SA: { bank: 'Al Rajhi Bank', product: '12 ay mevduat kâr payı (min. 25.000 SAR)', rate: 4.25, comp: 1, date: '2026 (doğrulayın)', url: 'https://alrajhibank.com.sa/en/Personal/Financing-and-Savings-products-for-individuals' }
};
