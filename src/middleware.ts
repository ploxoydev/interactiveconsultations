import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

const IS_DEV_MOCK = process.env.DEV_MOCK_AUTH === 'true';

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Public paths — no auth required
  const publicPaths = ['/', '/login', '/preview', '/api/auth'];
  const isPublic =
    publicPaths.some((p) => pathname === p || pathname.startsWith(p + '/')) ||
    pathname.startsWith('/_next') ||
    pathname.startsWith('/favicon') ||
    pathname === '/robots.txt';

  // ─── Dev mock mode: skip all Supabase checks ───
  if (IS_DEV_MOCK) {
    // In dev mock, check the dev-role cookie to decide role
    const devRole = request.cookies.get('dev-role')?.value || 'admin';

    if (isPublic) {
      // Logged-in devs hitting /login → go to /app
      if (pathname === '/login') {
        return NextResponse.redirect(new URL('/app', request.url));
      }
      return NextResponse.next({ request });
    }

    // Admin-only section
    if (pathname.startsWith('/admin') && devRole !== 'admin') {
      return NextResponse.redirect(new URL('/app', request.url));
    }

    return NextResponse.next({ request });
  }

  // ─── Production: Supabase auth ───
  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet: { name: string; value: string; options?: Record<string, unknown> }[]) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options as Parameters<typeof supabaseResponse.cookies.set>[2])
          );
        },
      },
    }
  );

  // Refresh session
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // Allow public paths
  if (isPublic) {
    // If logged-in user hits /login → redirect to /app
    if (user && pathname === '/login') {
      return NextResponse.redirect(new URL('/app', request.url));
    }
    return supabaseResponse;
  }

  // Not authenticated → login
  if (!user) {
    const url = new URL('/login', request.url);
    url.searchParams.set('redirectTo', pathname);
    return NextResponse.redirect(url);
  }

  // Admin-only section
  if (pathname.startsWith('/admin')) {
    const { data: profile } = await supabase
      .from('profiles')
      .select('role')
      .eq('id', user.id)
      .single();

    if (!profile || profile.role !== 'admin') {
      return NextResponse.redirect(new URL('/app', request.url));
    }
    return supabaseResponse;
  }

  // Topic entitlement check for /app/[topicSlug]/...
  const topicMatch = pathname.match(/^\/app\/([^\/]+)(?:\/|$)/);
  if (topicMatch) {
    const topicSlug = topicMatch[1];
    // Open free marketing course — accessible to ALL existing & new users
    if (topicSlug === 'tehanaliz') {
      return supabaseResponse;
    }
    // Look up topic by slug to get topic_id
    const { data: topic } = await supabase
      .from('topics')
      .select('id')
      .eq('slug', topicSlug)
      .maybeSingle();

    if (topic) {
      const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .maybeSingle();

      if (profile?.role !== 'admin') {
        const { data: entitlement } = await supabase
          .from('entitlements')
          .select('id, expires_at')
          .eq('user_id', user.id)
          .or(`topic_id.eq.${topic.id},topic_id.eq.bundle`)
          .maybeSingle();

        const hasAccess =
          entitlement &&
          (!entitlement.expires_at || new Date(entitlement.expires_at) > new Date());

        if (!hasAccess) {
          return NextResponse.redirect(new URL('/no-access', request.url));
        }
      }
    }
  }

  // Update last_seen_at (best effort, no blocking)
  void supabase
    .from('profiles')
    .update({ last_seen_at: new Date().toISOString() })
    .eq('id', user.id)
    .then(() => {});

  return supabaseResponse;
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon\\.ico|robots\\.txt|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
};
