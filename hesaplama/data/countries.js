// Ülke listesi + yedek (fallback) politika faizleri.
// Canlı veri: BIS (politika faizi), World Bank (mevduat/kredi faizi, enflasyon), open.er-api (kur).
// Aşağıdaki "fb" değerleri yalnızca canlı veri çekilemezse kullanılır; yaklaşık son bilinen
// değerlerdir ve kullanıcı arayüzünde "yedek" olarak işaretlenir. Kullanmadan önce doğrulayın.
window.FIN = window.FIN || {};
FIN.FALLBACK_DATE = '2026 (yaklaşık, doğrulayın)';
FIN.COUNTRIES = [
  // iso2, wb (World Bank kodu), bis (BIS REF_AREA), para birimi, ad, bayrak, fb = yedek politika faizi
  { iso2: 'TR', wb: 'TUR', bis: 'TR', ccy: 'TRY', name: 'Türkiye', flag: '🇹🇷', fb: 38.0 },
  { iso2: 'US', wb: 'USA', bis: 'US', ccy: 'USD', name: 'ABD', flag: '🇺🇸', fb: 3.75 },
  { iso2: 'XM', wb: 'EMU', imf: 'EURO', bis: 'XM', ccy: 'EUR', name: 'Euro Bölgesi', flag: '🇪🇺', fb: 2.0 },
  { iso2: 'GB', wb: 'GBR', bis: 'GB', ccy: 'GBP', name: 'Birleşik Krallık', flag: '🇬🇧', fb: 3.75 },
  { iso2: 'JP', wb: 'JPN', bis: 'JP', ccy: 'JPY', name: 'Japonya', flag: '🇯🇵', fb: 0.75 },
  { iso2: 'CH', wb: 'CHE', bis: 'CH', ccy: 'CHF', name: 'İsviçre', flag: '🇨🇭', fb: 0.0 },
  { iso2: 'CA', wb: 'CAN', bis: 'CA', ccy: 'CAD', name: 'Kanada', flag: '🇨🇦', fb: 2.25 },
  { iso2: 'AU', wb: 'AUS', bis: 'AU', ccy: 'AUD', name: 'Avustralya', flag: '🇦🇺', fb: 3.6 },
  { iso2: 'NZ', wb: 'NZL', bis: 'NZ', ccy: 'NZD', name: 'Yeni Zelanda', flag: '🇳🇿', fb: 2.5 },
  { iso2: 'AE', wb: 'ARE', bis: null, ccy: 'AED', name: 'BAE', flag: '🇦🇪', fb: 3.9 },
  { iso2: 'SA', wb: 'SAU', bis: 'SA', ccy: 'SAR', name: 'Suudi Arabistan', flag: '🇸🇦', fb: 4.25 },
  { iso2: 'QA', wb: 'QAT', bis: null, ccy: 'QAR', name: 'Katar', flag: '🇶🇦', fb: 4.35 },
  { iso2: 'GE', wb: 'GEO', bis: null, ccy: 'GEL', name: 'Gürcistan', flag: '🇬🇪', fb: 8.0 },
  { iso2: 'AZ', wb: 'AZE', bis: null, ccy: 'AZN', name: 'Azerbaycan', flag: '🇦🇿', fb: 7.0 },
  { iso2: 'KZ', wb: 'KAZ', bis: null, ccy: 'KZT', name: 'Kazakistan', flag: '🇰🇿', fb: 16.5 },
  { iso2: 'RU', wb: 'RUS', bis: 'RU', ccy: 'RUB', name: 'Rusya', flag: '🇷🇺', fb: 16.5 },
  { iso2: 'GR', wb: 'GRC', bis: 'XM', ccy: 'EUR', name: 'Yunanistan (Euro)', flag: '🇬🇷', fb: 2.0 },
  { iso2: 'CY', wb: 'CYP', bis: 'XM', ccy: 'EUR', name: 'Kıbrıs (Euro)', flag: '🇨🇾', fb: 2.0 },
  { iso2: 'DE', wb: 'DEU', bis: 'XM', ccy: 'EUR', name: 'Almanya (Euro)', flag: '🇩🇪', fb: 2.0 },
  { iso2: 'ES', wb: 'ESP', bis: 'XM', ccy: 'EUR', name: 'İspanya (Euro)', flag: '🇪🇸', fb: 2.0 },
  { iso2: 'PT', wb: 'PRT', bis: 'XM', ccy: 'EUR', name: 'Portekiz (Euro)', flag: '🇵🇹', fb: 2.0 },
  { iso2: 'PL', wb: 'POL', bis: 'PL', ccy: 'PLN', name: 'Polonya', flag: '🇵🇱', fb: 4.0 },
  { iso2: 'HU', wb: 'HUN', bis: 'HU', ccy: 'HUF', name: 'Macaristan', flag: '🇭🇺', fb: 6.5 },
  { iso2: 'CZ', wb: 'CZE', bis: 'CZ', ccy: 'CZK', name: 'Çekya', flag: '🇨🇿', fb: 3.5 },
  { iso2: 'RO', wb: 'ROU', bis: 'RO', ccy: 'RON', name: 'Romanya', flag: '🇷🇴', fb: 6.5 },
  { iso2: 'SE', wb: 'SWE', bis: 'SE', ccy: 'SEK', name: 'İsveç', flag: '🇸🇪', fb: 1.75 },
  { iso2: 'NO', wb: 'NOR', bis: 'NO', ccy: 'NOK', name: 'Norveç', flag: '🇳🇴', fb: 4.0 },
  { iso2: 'DK', wb: 'DNK', bis: 'DK', ccy: 'DKK', name: 'Danimarka', flag: '🇩🇰', fb: 1.6 },
  { iso2: 'CN', wb: 'CHN', bis: 'CN', ccy: 'CNY', name: 'Çin', flag: '🇨🇳', fb: 3.0 },
  { iso2: 'IN', wb: 'IND', bis: 'IN', ccy: 'INR', name: 'Hindistan', flag: '🇮🇳', fb: 5.5 },
  { iso2: 'KR', wb: 'KOR', bis: 'KR', ccy: 'KRW', name: 'Güney Kore', flag: '🇰🇷', fb: 2.5 },
  { iso2: 'ID', wb: 'IDN', bis: 'ID', ccy: 'IDR', name: 'Endonezya', flag: '🇮🇩', fb: 4.75 },
  { iso2: 'TH', wb: 'THA', bis: 'TH', ccy: 'THB', name: 'Tayland', flag: '🇹🇭', fb: 1.5 },
  { iso2: 'MY', wb: 'MYS', bis: 'MY', ccy: 'MYR', name: 'Malezya', flag: '🇲🇾', fb: 2.75 },
  { iso2: 'BR', wb: 'BRA', bis: 'BR', ccy: 'BRL', name: 'Brezilya', flag: '🇧🇷', fb: 15.0 },
  { iso2: 'MX', wb: 'MEX', bis: 'MX', ccy: 'MXN', name: 'Meksika', flag: '🇲🇽', fb: 7.0 },
  { iso2: 'AR', wb: 'ARG', bis: 'AR', ccy: 'ARS', name: 'Arjantin', flag: '🇦🇷', fb: 29.0 },
  { iso2: 'CL', wb: 'CHL', bis: 'CL', ccy: 'CLP', name: 'Şili', flag: '🇨🇱', fb: 4.5 },
  { iso2: 'CO', wb: 'COL', bis: 'CO', ccy: 'COP', name: 'Kolombiya', flag: '🇨🇴', fb: 9.25 },
  { iso2: 'ZA', wb: 'ZAF', bis: 'ZA', ccy: 'ZAR', name: 'Güney Afrika', flag: '🇿🇦', fb: 6.75 },
  { iso2: 'EG', wb: 'EGY', bis: null, ccy: 'EGP', name: 'Mısır', flag: '🇪🇬', fb: 21.0 },
  { iso2: 'IL', wb: 'ISR', bis: 'IL', ccy: 'ILS', name: 'İsrail', flag: '🇮🇱', fb: 4.25 }
];
FIN.byIso = Object.fromEntries(FIN.COUNTRIES.map(c => [c.iso2, c]));
