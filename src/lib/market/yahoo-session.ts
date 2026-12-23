// Shared Yahoo Finance cookie + crumb session cache (with retry/coalescing)

const USER_AGENT =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36';

export interface YahooSession {
  cookie: string;
  crumb: string;
  expiresAt: number;
}

const g = globalThis as typeof globalThis & {
  __alphaYahooSession?: YahooSession | null;
  __alphaYahooSessionPromise?: Promise<YahooSession | null> | null;
};

export function invalidateYahooSession() {
  g.__alphaYahooSession = null;
}

async function fetchCookieFrom(url: string): Promise<string> {
  try {
    const res = await fetch(url, {
      headers: {
        'User-Agent': USER_AGENT,
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
      },
      redirect: 'manual',
      signal: AbortSignal.timeout(6000),
    });
    const rawCookies =
      typeof res.headers.getSetCookie === 'function'
        ? res.headers.getSetCookie()
        : [res.headers.get('set-cookie')].filter((c): c is string => Boolean(c));
    return rawCookies.map((c) => c.split(';')[0]).join('; ');
  } catch {
    return '';
  }
}

export async function getYahooSession(forceRefresh = false): Promise<YahooSession | null> {
  if (!forceRefresh && g.__alphaYahooSession && g.__alphaYahooSession.expiresAt > Date.now()) {
    return g.__alphaYahooSession;
  }

  if (g.__alphaYahooSessionPromise && !forceRefresh) {
    return g.__alphaYahooSessionPromise;
  }

  g.__alphaYahooSessionPromise = (async () => {
    try {
      let cookie = await fetchCookieFrom('https://fc.yahoo.com');
      if (!cookie) {
        cookie = await fetchCookieFrom('https://finance.yahoo.com/quote/SPY');
      }
      if (!cookie) return null;

      // Try query1 then query2 for crumb
      const crumbHosts = ['query1.finance.yahoo.com', 'query2.finance.yahoo.com'];
      let crumb = '';
      for (const host of crumbHosts) {
        try {
          const crumbRes = await fetch(`https://${host}/v1/test/getcrumb`, {
            headers: {
              'User-Agent': USER_AGENT,
              Cookie: cookie,
            },
            signal: AbortSignal.timeout(6000),
          });
          if (!crumbRes.ok) continue;
          const text = (await crumbRes.text()).trim();
          if (text && !text.includes('error') && !text.includes('<') && text.length < 50) {
            crumb = text;
            break;
          }
        } catch {
          // try next host
        }
      }

      if (!crumb) return null;

      const session: YahooSession = {
        cookie,
        crumb,
        expiresAt: Date.now() + 1000 * 60 * 60 * 6, // 6 hours
      };
      g.__alphaYahooSession = session;
      return session;
    } catch {
      return null;
    } finally {
      g.__alphaYahooSessionPromise = null;
    }
  })();

  return g.__alphaYahooSessionPromise;
}

export const YAHOO_USER_AGENT = USER_AGENT;
