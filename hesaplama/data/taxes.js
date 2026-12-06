// Mevduat faiz geliri vergisi (yerleşik bireyler, kaynakta kesinti / stopaj), yaklaşık.
// Vergiler kişisel duruma, vadeye ve muafiyetlere göre değişir; kullanmadan önce doğrulayın.
window.FIN = window.FIN || {};
FIN.TAX = {
  TR: { rate: 17.5, note: 'TL mevduat stopajı, 6 aya kadar vade (6 ay–1 yıl %15, 1 yıl üzeri %10) – Temmuz 2025 kararı' },
  AE: { rate: 0, note: 'Bireylerin faiz geliri vergisiz' },
  SA: { rate: 0, note: 'Bireylerin faiz/kâr payı geliri vergisiz' },
  QA: { rate: 0, note: 'Bireylerin faiz geliri vergisiz' },
  GB: { rate: 0, note: 'Stopaj yok; gelir vergisi beyanla (Personal Savings Allowance muafiyeti var)' },
  US: { rate: 0, note: 'Stopaj yok; federal/eyalet gelir vergisi beyanla' },
  CA: { rate: 0, note: 'Stopaj yok; gelir vergisi beyanla' },
  AU: { rate: 0, note: 'Vergi numarası (TFN) verilirse stopaj yok; gelir vergisi beyanla' },
  XM: { rate: 26.375, note: 'Almanya örneği: %25 Abgeltungsteuer + dayanışma payı (1.000 € muafiyet)' },
  DE: { rate: 26.375, note: '%25 Abgeltungsteuer + dayanışma payı (1.000 € muafiyet)' },
  ES: { rate: 19, note: 'İlk 6.000 € %19; üstü %21–30 kademeli' },
  PT: { rate: 28, note: 'Kaynakta nihai kesinti' },
  GR: { rate: 15, note: 'Faiz geliri stopajı' },
  CY: { rate: 17, note: 'Special Defence Contribution (Kıbrıs yerleşik ve domisilli kişiler)' },
  CH: { rate: 35, note: 'Verrechnungssteuer (beyanla iade edilebilir)' },
  JP: { rate: 20.315, note: '%15 gelir + %0,315 yeniden yapılanma + %5 yerel vergi' },
  GE: { rate: 5, note: 'Faiz geliri stopajı' },
  IN: { rate: 10, note: 'TDS (yıllık faiz eşiği üzerinde); nihai vergi gelir dilimine göre' },
  PL: { rate: 19, note: '"Belka" sermaye kazancı vergisi' },
  HU: { rate: 28, note: '%15 kişisel gelir vergisi + %13 sosyal katkı' },
  CZ: { rate: 15, note: 'Kaynakta kesinti' },
  KR: { rate: 15.4, note: '%14 + %1,4 yerel vergi' },
  BR: { rate: 17.5, note: 'CDB için 361–720 gün vade oranı (kademeli %22,5–15)' }
};
