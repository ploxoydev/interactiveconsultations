import { NextRequest, NextResponse } from 'next/server';
import { getYahooSession, invalidateYahooSession, YAHOO_USER_AGENT } from '@/lib/market/yahoo-session';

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
  const dateParam = req.nextUrl.searchParams.get('date');
  const requestedDate = dateParam && /^\d+$/.test(dateParam) ? Number(dateParam) : null;

  try {
    let lastStatus = 0;
    let json: any = null;

    for (let attempt = 0; attempt < 2; attempt++) {
      const session = await getYahooSession(attempt > 0);
      const hosts = ['query1.finance.yahoo.com', 'query2.finance.yahoo.com'];
      const host = hosts[attempt % hosts.length];

      const params = new URLSearchParams();
      if (requestedDate) params.set('date', String(requestedDate));
      if (session?.crumb) params.set('crumb', session.crumb);

      const url = `https://${host}/v7/finance/options/${encodeURIComponent(symbol)}${params.toString() ? `?${params.toString()}` : ''}`;

      const res = await fetch(url, {
        headers: {
          'User-Agent': YAHOO_USER_AGENT,
          ...(session?.cookie ? { Cookie: session.cookie } : {}),
        },
        signal: AbortSignal.timeout(8000),
      });

      lastStatus = res.status;

      if (res.status === 401 || res.status === 403) {
        invalidateYahooSession();
        continue;
      }

      if (res.ok) {
        json = await res.json();
        break;
      }
    }

    if (!json) {
      return NextResponse.json({
        available: false,
        symbol,
        reason: `Цепочка опционов Yahoo временно недоступна (HTTP ${lastStatus || 503}). Можно задать параметры вручную или рассчитать по Black-Scholes.`,
      });
    }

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
    const dte = expUnix > 0 ? Math.max(0, Math.ceil((expUnix * 1000 - Date.now()) / 86400000)) : 30;

    const expirationDates = ((chain.expirationDates || []) as number[])
      .slice(0, 16)
      .map((ts) => ({
        timestamp: ts,
        date: new Date(ts * 1000).toISOString().split('T')[0],
        dte: Math.max(0, Math.ceil((ts * 1000 - Date.now()) / 86400000)),
      }));

    const mapLeg = (c: RawOptionContract) => {
      const mid = c.bid && c.ask && c.ask > 0 ? (c.bid + c.ask) / 2 : c.lastPrice ?? 0;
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

    const nearSpot = (c: { strike: number }) =>
      spot <= 0 || (c.strike >= spot * 0.85 && c.strike <= spot * 1.15);

    const pickAroundSpot = (list: ReturnType<typeof mapLeg>[]) => {
      const filtered = list.filter(nearSpot);
      const source = filtered.length > 0 ? filtered : list;
      if (spot <= 0 || source.length <= 24) return source.slice(0, 24);
      // Center 24 contracts around the ATM strike
      let closestIdx = 0;
      let minDiff = Infinity;
      source.forEach((item, idx) => {
        const diff = Math.abs(item.strike - spot);
        if (diff < minDiff) {
          minDiff = diff;
          closestIdx = idx;
        }
      });
      const start = Math.max(0, closestIdx - 12);
      return source.slice(start, start + 24);
    };

    return NextResponse.json({
      available: true,
      symbol,
      underlyingPrice: spot,
      expirationDate: expDate,
      expirationTimestamp: expUnix,
      dte,
      expirationDates,
      calls: pickAroundSpot((optGroup.calls || []).map(mapLeg)),
      puts: pickAroundSpot((optGroup.puts || []).map(mapLeg)),
      provenance: {
        provider: 'Yahoo Finance Options Chain (Delayed)',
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
