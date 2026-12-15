import { NextRequest, NextResponse } from 'next/server';
import { getUser } from '@/lib/auth';
import { HybridLiveMarketProvider } from '@/lib/market/hybrid-provider';
import { createReplaySession, listReplaySessionsForUser } from '@/lib/replay/store';

export async function GET() {
  const user = await getUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const sessions = listReplaySessionsForUser(user.id, user.role === 'admin');
  return NextResponse.json({ sessions });
}

export async function POST(req: NextRequest) {
  const user = await getUser();
  if (!user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const symbol = String(body.symbol || 'QQQ').trim().toUpperCase();
    const interval = String(body.interval || '1d').trim();
    const range = String(body.range || '1y').trim();
    const startDate = body.startDate ? String(body.startDate) : undefined;

    const provider = new HybridLiveMarketProvider();
    const res = await provider.getOhlcvRange(symbol, range, interval);

    if (res.bars.length < 15) {
      return NextResponse.json(
        { error: 'Недостаточно исторических баров для запуска Market Replay по выбранному интервалу.' },
        { status: 400 }
      );
    }

    const session = createReplaySession({
      userId: user.id,
      symbol,
      interval,
      range,
      dataStatus: res.dataStatus,
      fullBars: res.bars,
      startDate,
    });

    return NextResponse.json({ session, limitationNote: res.limitationNote }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Ошибка создания Replay-сессии' }, { status: 400 });
  }
}
