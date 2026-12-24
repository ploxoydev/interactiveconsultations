import { NextRequest, NextResponse } from 'next/server';
import { getYahooSession, invalidateYahooSession, YAHOO_USER_AGENT } from '@/lib/market/yahoo-session';

interface RawYahooOptionContract {
  contractSymbol: string;
  strike: number;
  lastPrice?: number;
  bid?: number;
  ask?: number;
  impliedVolatility?: number;
  openInterest?: number;
  volume?: number;
}

interface RawCboeOption {
  option: string;
  bid?: number;
  ask?: number;
  iv?: number;
  open_interest?: number;
  volume?: number;
  last_trade_price?: number;
  prev_day_close?: number;
}

interface MappedOptionLeg {
  contractSymbol: string;
  strike: number;
  lastPrice: number;
  bid: number;
  ask: number;
  mid: number;
  iv: number | null;
  openInterest: number;
  volume: number;
}

interface ExpirationEntry {
  timestamp: number;
  date: string;
  dte: number;
}

const CBOE_UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36';

function pickAroundSpot(list: MappedOptionLeg[], spot: number): MappedOptionLeg[] {
  const near = list.filter((c) => spot <= 0 || (c.strike >= spot * 0.85 && c.strike <= spot * 1.15));
  const source = (near.length > 0 ? near : list).sort((a, b) => a.strike - b.strike);
  const maxCount = 80;
  if (spot <= 0 || source.length <= maxCount) return source.slice(0, maxCount);

  let closestIdx = 0;
  let minDiff = Infinity;
  source.forEach((item, idx) => {
    const diff = Math.abs(item.strike - spot);
    if (diff < minDiff) {
      minDiff = diff;
      closestIdx = idx;
    }
  });
  const half = Math.floor(maxCount / 2);
  const start = Math.max(0, closestIdx - half);
  return source.slice(start, start + maxCount);
}

async function fetchFromCboe(symbol: string, requestedDate: number | null) {
  const cboeSymbol =
    symbol === 'SPX' || symbol === 'VIX' || symbol === 'NDX' || symbol === 'RUT'
      ? `_${symbol}`
      : symbol.replace('-', '.');

  const res = await fetch(
    `https://cdn.cboe.com/api/global/delayed_quotes/options/${encodeURIComponent(cboeSymbol)}.json`,
    {
      headers: {
        'User-Agent': CBOE_UA,
        Accept: 'application/json',
        Referer: 'https://www.cboe.com/',
      },
      signal: AbortSignal.timeout(9000),
      cache: 'no-store',
    }
  );

  if (!res.ok) return null;
  const json = await res.json();
  const data = json?.data;
  const rawOptions: RawCboeOption[] = Array.isArray(data?.options) ? data.options : [];
  if (rawOptions.length === 0) return null;

  const spot = Number(data?.current_price ?? 0);
  const occRegex = /^([A-Z0-9]+?)(\d{2})(\d{2})(\d{2})([CP])(\d{8})$/;
  const stdPrefix = symbol.replace(/[^A-Z0-9]/g, '');

  const grouped = new Map<string, { calls: Map<number, MappedOptionLeg>; puts: Map<number, MappedOptionLeg>; isStd: Map<string, boolean> }>();

  for (const item of rawOptions) {
    const m = item.option?.match(occRegex);
    if (!m) continue;
    const [, root, yy, mm, dd, cp, strikeRaw] = m;
    const dateStr = `20${yy}-${mm}-${dd}`;
    const strike = Number(strikeRaw) / 1000;
    const isStandard = root === stdPrefix;

    let bucket = grouped.get(dateStr);
    if (!bucket) {
      bucket = { calls: new Map(), puts: new Map(), isStd: new Map() };
      grouped.set(dateStr, bucket);
    }

    const targetMap = cp === 'C' ? bucket.calls : bucket.puts;
    const existingKey = `${cp}-${strike}`;
    const alreadyStd = bucket.isStd.get(existingKey);

    // Prefer standard root contracts over adjusted ones (e.g. QQQ over B1QQQ)
    if (targetMap.has(strike) && alreadyStd && !isStandard) continue;

    const bid = Number((item.bid ?? 0).toFixed(2));
    const ask = Number((item.ask ?? 0).toFixed(2));
    const last = Number((item.last_trade_price || item.prev_day_close || 0).toFixed(2));
    const mid = bid > 0 && ask > 0 ? Number(((bid + ask) / 2).toFixed(2)) : last;

    targetMap.set(strike, {
      contractSymbol: item.option,
      strike,
      lastPrice: last,
      bid,
      ask,
      mid,
      iv: typeof item.iv === 'number' && item.iv > 0 ? Number(item.iv.toFixed(4)) : null,
      openInterest: item.open_interest ?? 0,
      volume: item.volume ?? 0,
    });
    if (isStandard) bucket.isStd.set(existingKey, true);
  }

  const todayIso = new Date().toISOString().split('T')[0];
  const allDates = Array.from(grouped.keys())
    .filter((d) => d >= todayIso)
    .sort();

  if (allDates.length === 0) return null;

  const expirationDates: ExpirationEntry[] = allDates.slice(0, 16).map((dateStr) => {
    const ts = Math.floor(new Date(`${dateStr}T16:00:00Z`).getTime() / 1000);
    return {
      timestamp: ts,
      date: dateStr,
      dte: Math.max(0, Math.ceil((ts * 1000 - Date.now()) / 86400000)),
    };
  });

  // Match requested date timestamp to closest date string
  let selectedDate = expirationDates[0].date;
  let selectedExp = expirationDates[0];
  if (requestedDate) {
    const reqIso = new Date(requestedDate * 1000).toISOString().split('T')[0];
    const match = expirationDates.find((e) => e.date === reqIso);
    if (match) {
      selectedDate = match.date;
      selectedExp = match;
    } else if (grouped.has(reqIso)) {
      selectedDate = reqIso;
      selectedExp = {
        timestamp: requestedDate,
        date: reqIso,
        dte: Math.max(0, Math.ceil((requestedDate * 1000 - Date.now()) / 86400000)),
      };
    }
  }

  const bucket = grouped.get(selectedDate)!;
  const callsList = Array.from(bucket.calls.values());
  const putsList = Array.from(bucket.puts.values());

  return {
    available: true,
    symbol,
    underlyingPrice: spot,
    expirationDate: selectedExp.date,
    expirationTimestamp: selectedExp.timestamp,
    dte: selectedExp.dte,
    expirationDates,
    calls: pickAroundSpot(callsList, spot),
    puts: pickAroundSpot(putsList, spot),
    provenance: {
      provider: 'Cboe Delayed Options Chain',
      dataStatus: 'delayed',
      retrievedAt: new Date().toISOString(),
    },
  };
}

async function fetchFromYahoo(symbol: string, requestedDate: number | null) {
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
      signal: AbortSignal.timeout(7000),
      cache: 'no-store',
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

  if (!json) return { ok: false as const, lastStatus };

  const chain = json.optionChain?.result?.[0];
  const optGroup = chain?.options?.[0];
  if (!chain || !optGroup) return { ok: false as const, lastStatus: 404 };

  const spot = Number(chain.quote?.regularMarketPrice ?? 0);
  const expUnix = Number(optGroup.expirationDate ?? 0);
  const expDate = expUnix > 0 ? new Date(expUnix * 1000).toISOString().split('T')[0] : null;
  const dte = expUnix > 0 ? Math.max(0, Math.ceil((expUnix * 1000 - Date.now()) / 86400000)) : 30;

  const expirationDates: ExpirationEntry[] = ((chain.expirationDates || []) as number[])
    .slice(0, 16)
    .map((ts) => ({
      timestamp: ts,
      date: new Date(ts * 1000).toISOString().split('T')[0],
      dte: Math.max(0, Math.ceil((ts * 1000 - Date.now()) / 86400000)),
    }));

  const mapLeg = (c: RawYahooOptionContract): MappedOptionLeg => {
    const mid = c.bid && c.ask && c.ask > 0 ? (c.bid + c.ask) / 2 : c.lastPrice ?? 0;
    return {
      contractSymbol: c.contractSymbol,
      strike: c.strike,
      lastPrice: Number((c.lastPrice ?? 0).toFixed(2)),
      bid: Number((c.bid ?? 0).toFixed(2)),
      ask: Number((c.ask ?? 0).toFixed(2)),
      mid: Number(mid.toFixed(2)),
      iv:
        typeof c.impliedVolatility === 'number' && c.impliedVolatility > 0
          ? Number(c.impliedVolatility.toFixed(4))
          : null,
      openInterest: c.openInterest ?? 0,
      volume: c.volume ?? 0,
    };
  };

  return {
    ok: true as const,
    payload: {
      available: true,
      symbol,
      underlyingPrice: spot,
      expirationDate: expDate,
      expirationTimestamp: expUnix,
      dte,
      expirationDates,
      calls: pickAroundSpot((optGroup.calls || []).map(mapLeg), spot),
      puts: pickAroundSpot((optGroup.puts || []).map(mapLeg), spot),
      provenance: {
        provider: 'Yahoo Finance Options Chain (Delayed)',
        dataStatus: 'delayed',
        retrievedAt: new Date().toISOString(),
      },
    },
  };
}

export async function GET(req: NextRequest) {
  const symbol = (req.nextUrl.searchParams.get('symbol') || 'QQQ')
    .trim()
    .toUpperCase()
    .replace('.', '-');
  const dateParam = req.nextUrl.searchParams.get('date');
  const requestedDate = dateParam && /^\d+$/.test(dateParam) ? Number(dateParam) : null;

  // 1. Primary: Cboe Delayed Quotes API (reliable on cloud IPs, no crumb/401)
  try {
    const cboeData = await fetchFromCboe(symbol, requestedDate);
    if (cboeData) {
      return NextResponse.json(cboeData);
    }
  } catch {
    // Fall through to Yahoo Finance fallback
  }

  // 2. Fallback: Yahoo Finance v7 options (with cookie + crumb)
  try {
    const yahoo = await fetchFromYahoo(symbol, requestedDate);
    if (yahoo.ok) {
      return NextResponse.json(yahoo.payload);
    }
    return NextResponse.json({
      available: false,
      symbol,
      reason: `Цепочка опционов временно недоступна (HTTP ${yahoo.lastStatus || 503}). Можно задать параметры вручную или рассчитать по Black-Scholes.`,
    });
  } catch {
    return NextResponse.json({
      available: false,
      symbol,
      reason: 'Ошибка соединения с API опционных цепочек; используйте ручной ввод или модель Black-Scholes.',
    });
  }
}
