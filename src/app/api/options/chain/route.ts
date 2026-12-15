import { NextRequest, NextResponse } from 'next/server';

const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36';

interface RawOptionContract {
  contractSymbol: string;
  strike: number;
  lastPrice?: number;
  bid?: number;
  ask?: number;
  impliedVolatility?: number;
  openInterest?: number;
  volume?: number;
}

export async function GET(req: NextRequest) {
  const symbol = (req.nextUrl.searchParams.get('symbol') || 'QQQ').trim().toUpperCase().replace('.', '-');

  try {
    // 1. Acquire Yahoo session cookie + crumb
    const fcRes = await fetch('https://fc.yahoo.com', {
      headers: { 'User-Agent': UA },
      signal: AbortSignal.timeout(4000),
    });
    const rawCookies = typeof fcRes.headers.getSetCookie === 'function'
      ? fcRes.headers.getSetCookie()
      : [fcRes.headers.get('set-cookie')].filter((c): c is string => Boolean(c));
    const cookie = rawCookies.map((c) => c.split(';')[0]).join('; ');

    let crumb = '';
    if (cookie) {
      const crumbRes = await fetch('https://query1.finance.yahoo.com/v1/test/getcrumb', {
        headers: { 'User-Agent': UA, Cookie: cookie },
        signal: AbortSignal.timeout(4000),
      });
      crumb = (await crumbRes.text()).trim();
    }

    const url = crumb
      ? `https://query1.finance.yahoo.com/v7/finance/options/${symbol}?crumb=${encodeURIComponent(crumb)}`
      : `https://query1.finance.yahoo.com/v7/finance/options/${symbol}`;

    const res = await fetch(url, {
      headers: { 'User-Agent': UA, ...(cookie ? { Cookie: cookie } : {}) },
      signal: AbortSignal.timeout(6000),
    });

    if (!res.ok) {
      return NextResponse.json({
        available: false,
        symbol,
        reason: `Цепочка опционов Yahoo временно недоступна (HTTP ${res.status}). Можно задать параметры вручную или рассчитать по Black-Scholes.`,
      });
    }

    const json = await res.json();
    const chain = json.optionChain?.result?.[0];
    const optGroup = chain?.options?.[0];
    if (!chain || !optGroup) {
      return NextResponse.json({
        available: false,
        symbol,
        reason: 'Опционная цепочка для тикера не найдена.',
      });
    }

    const spot = Number(chain.quote?.regularMarketPrice ?? 0);
    const expUnix = Number(optGroup.expirationDate ?? 0);
    const expDate = expUnix > 0 ? new Date(expUnix * 1000).toISOString().split('T')[0] : null;
    const dte = expUnix > 0 ? Math.max(1, Math.ceil((expUnix * 1000 - Date.now()) / 86400000)) : 30;

    const mapLeg = (c: RawOptionContract) => {
      const mid = c.bid && c.ask ? (c.bid + c.ask) / 2 : c.lastPrice ?? 0;
      return {
        contractSymbol: c.contractSymbol,
        strike: c.strike,
        lastPrice: Number((c.lastPrice ?? 0).toFixed(2)),
        bid: Number((c.bid ?? 0).toFixed(2)),
        ask: Number((c.ask ?? 0).toFixed(2)),
        mid: Number(mid.toFixed(2)),
        iv: typeof c.impliedVolatility === 'number' && c.impliedVolatility > 0 ? Number(c.impliedVolatility.toFixed(4)) : null,
        openInterest: c.openInterest ?? 0,
        volume: c.volume ?? 0,
      };
    };

    const nearSpot = (c: { strike: number }) => spot <= 0 || (c.strike >= spot * 0.85 && c.strike <= spot * 1.15);

    return NextResponse.json({
      available: true,
      symbol,
      underlyingPrice: spot,
      expirationDate: expDate,
      dte,
      calls: (optGroup.calls || []).map(mapLeg).filter(nearSpot).slice(0, 14),
      puts: (optGroup.puts || []).map(mapLeg).filter(nearSpot).slice(0, 14),
      provenance: {
        provider: 'Yahoo Finance Options Chain',
        dataStatus: 'delayed',
        retrievedAt: new Date().toISOString(),
      },
    });
  } catch {
    return NextResponse.json({
      available: false,
      symbol,
      reason: 'Ошибка соединения с Yahoo Options API; используйте ручной ввод или модель Black-Scholes.',
    });
  }
}
