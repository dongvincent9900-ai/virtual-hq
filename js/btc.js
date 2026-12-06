/** 公开 BTC 行情（无账户）。失败时友好降级，不打断场景。 */

const ENDPOINTS = [
  {
    name: 'CoinGecko',
    url: 'https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=usd&include_24hr_change=true',
    parse: (j) => ({
      usd: j?.bitcoin?.usd,
      change24h: j?.bitcoin?.usd_24h_change,
    }),
  },
  {
    name: 'Binance',
    url: 'https://api.binance.com/api/v3/ticker/24hr?symbol=BTCUSDT',
    parse: (j) => ({
      usd: j?.lastPrice != null ? Number(j.lastPrice) : null,
      change24h: j?.priceChangePercent != null ? Number(j.priceChangePercent) : null,
    }),
  },
];

let lastGood = null;
let lastError = null;
let inflight = null;

export function getCachedBtc() {
  return { quote: lastGood, error: lastError };
}

export async function fetchBtcQuote(timeoutMs = 8000) {
  if (inflight) return inflight;
  inflight = (async () => {
    for (const ep of ENDPOINTS) {
      try {
        const ctrl = new AbortController();
        const timer = setTimeout(() => ctrl.abort(), timeoutMs);
        const res = await fetch(ep.url, {
          signal: ctrl.signal,
          headers: { Accept: 'application/json' },
        });
        clearTimeout(timer);
        if (!res.ok) throw new Error(`${ep.name} HTTP ${res.status}`);
        const json = await res.json();
        const parsed = ep.parse(json);
        if (parsed.usd == null || !Number.isFinite(Number(parsed.usd))) {
          throw new Error(`${ep.name} 无有效价格`);
        }
        lastGood = {
          usd: Number(parsed.usd),
          change24h:
            parsed.change24h != null && Number.isFinite(Number(parsed.change24h))
              ? Number(parsed.change24h)
              : null,
          source: ep.name,
          at: Date.now(),
        };
        lastError = null;
        return lastGood;
      } catch (err) {
        lastError = err?.message || String(err);
      }
    }
    return null;
  })();
  try {
    return await inflight;
  } finally {
    inflight = null;
  }
}

export function formatBtcLine(quote, error) {
  if (quote?.usd != null) {
    const usd = quote.usd.toLocaleString('en-US', {
      style: 'currency',
      currency: 'USD',
      maximumFractionDigits: 0,
    });
    const ch =
      quote.change24h != null
        ? `  ${quote.change24h >= 0 ? '+' : ''}${quote.change24h.toFixed(2)}%`
        : '';
    return {
      title: 'BTC / USD',
      line1: usd + ch,
      line2: `公开行情 · ${quote.source}`,
      ok: true,
    };
  }
  return {
    title: 'BTC / USD',
    line1: '行情暂不可用',
    line2: error ? '已降级展示 · 不影响参观' : '正在连接公开接口…',
    ok: false,
  };
}
