# GEIP Investment Terminal — Powered by Meridyen

Bilingual (TR/EN), single-page investment/cash-flow terminal, deployed as a
static site on Vercel with a small serverless API for the AI features.

## AI features

- **AI Danışman (advisor chat)** — floating chat widget available on every
  view. It answers questions about the current user's portfolio, expenses
  and the platform's investment opportunities, grounded in a JSON summary
  of local app state sent with each request.
- **AI ile geliştir (editor assistant)** — inside the inline page editor
  (`?edit=1`), rewrites the currently focused text fragment per a
  free-text instruction (e.g. "shorter", "more formal").

Both features call `POST /api/chat` (`api/chat.js`), a Vercel serverless
function that talks to the Anthropic Messages API server-side. The API key
is never exposed to the browser.

### Setup

1. Copy `.env.example` to `.env` locally, or set the variable directly in
   the Vercel project settings (Project → Settings → Environment Variables).
2. Set `ANTHROPIC_API_KEY` to a valid Anthropic API key.
3. Deploy. `vercel.json` routes everything except `/api/*` to
   `index.html`, so the chat endpoint is reachable at `/api/chat`.

### Notes / follow-ups

- There is no per-user auth or rate limiting on `/api/chat` yet — anyone
  who can reach the deployment can call it. Before a public launch, add
  request throttling (e.g. Vercel Edge Config / KV, or an API gateway) and
  consider capping tokens/spend.
- The advisor's system prompt instructs it to avoid definitive investment
  directives and to flag that it is not a licensed financial advisor;
  review this against your actual compliance requirements before shipping
  to real users.

## Finansal Hesaplama (`/hesaplama`)

Standalone, modular calculator site served at `/hesaplama/`.

- `hesaplama/modules/tvm.js` — Paranın zaman değeri: ülkenin büyük bir özel bankasının mevduat faiziyle faiz geliri, enflasyondan arındırılmış değer, hesap tablosu, CSV, ülkeler arası karşılaştırma. Banka faizleri `hesaplama/data/banks.js`, faiz vergisi oranları `hesaplama/data/taxes.js` içinde elle güncellenir. Dolar karşılığı vade başı/sonu, kur tahmini son 5 yılın yıllık ortalama kur değişimine göre.
- `hesaplama/modules/arbitrage.js` — Faiz arbitrajı / carry trade: borç ülkesi vs yatırım ülkesi, başabaş kur, teorik forward (CIP), kur senaryoları, tüm ülkeler fırsat taraması.
- `hesaplama/modules/inflation.js` — Enflasyon hesabı (eğitim): borç alınan/verilen tutarın süre sonundaki bugünkü değeri, ülkelerin enflasyon tablosu.
- `hesaplama/modules/guide.js` — Kullanım kılavuzu ve teori (paranın zaman değeri, enflasyon, devlet borcu, faiz arbitrajı); yazdırılabilir.
- `hesaplama/modules/upcoming.js` — planned modules (mortgage, off-plan installments, rent-covered mortgage). Add a new module by creating a file that calls `FIN.register({ id, icon, title, render, mount, onData })` and including it in `hesaplama/index.html`.

Live data:
- Policy rates: BIS `WS_CBPOL` via `GET /api/rates` (`api/rates.js`, cached 6 h at the edge).
- Inflation: IMF WEO current-year via `GET /api/inflation` (`api/inflation.js`); World Bank latest annual CPI as fallback.
- Deposit / lending rates and CPI inflation: World Bank API (fetched in the browser, latest annual value).
- FX: open.er-api.com (fallback: Frankfurter / ECB).
- 5-year FX trend: Frankfurter / ECB historical rate 5 years ago vs today; World Bank PA.NUS.FCRF annual averages for currencies ECB does not publish.
- If a source is unreachable, `hesaplama/data/countries.js` fallback rates are used and marked with ⚠️.
