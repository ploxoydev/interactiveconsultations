import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { createServerClient } from './db/supabase-server';
import { createAdminClient } from './db/admin';
import { IS_DEV_MOCK, MOCK_ADMIN, MOCK_CLIENT, MOCK_TOPICS, MOCK_MODULES, MOCK_ENTITLEMENTS } from './dev-mock';
import type { Profile } from '@/types';

async function getDevRoleFromCookie(): Promise<'admin' | 'client'> {
  try {
    const cookieStore = await cookies();
    const role = cookieStore.get('dev-role')?.value;
    return role === 'client' ? 'client' : 'admin';
  } catch {
    return 'admin';
  }
}

export async function getSession(): Promise<{ user: { id: string } } | null> {
  if (IS_DEV_MOCK) {
    const role = await getDevRoleFromCookie();
    return { user: { id: role === 'client' ? MOCK_CLIENT.id : MOCK_ADMIN.id } };
  }
  const supabase = await createServerClient();
  const { data: { session } } = await supabase.auth.getSession();
  return session;
}

export async function getUser(): Promise<Profile | null> {
  if (IS_DEV_MOCK) {
    const role = await getDevRoleFromCookie();
    return role === 'client' ? MOCK_CLIENT : MOCK_ADMIN;
  }
  const supabase = await createServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .maybeSingle();

  if (profile) {
    return profile as Profile;
  }

  // Auto-create missing profile row for authenticated Supabase users (prevents /login <-> /app redirect loop)
  try {
    const adminClient = createAdminClient();
    const email = (user.email ?? '').toLowerCase();
    const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
    const role: 'admin' | 'client' = adminEmail && email === adminEmail ? 'admin' : 'client';
    const fullName =
      typeof user.user_metadata?.full_name === 'string' ? user.user_metadata.full_name : '';

    const { data: created } = await adminClient
      .from('profiles')
      .upsert({ id: user.id, email, full_name: fullName, role }, { onConflict: 'id' })
      .select('*')
      .single();

    return (created as Profile | null) ?? null;
  } catch (err) {
    console.error('[auth.getUser auto-profile]', err);
    return null;
  }
}

export async function getUserRole(): Promise<'admin' | 'client' | null> {
  const user = await getUser();
  return user?.role ?? null;
}

export async function requireAuth(): Promise<Profile> {
  const user = await getUser();
  if (!user) redirect('/login');
  return user;
}

export async function requireAdmin(): Promise<Profile> {
  const user = await getUser();
  if (!user) redirect('/login');
  if (user.role !== 'admin') redirect('/app');
  return user;
}

export async function hasEntitlement(
  userId: string,
  topicId: string
): Promise<boolean> {
  if (IS_DEV_MOCK) {
    if (userId === MOCK_ADMIN.id) return true;
    return MOCK_ENTITLEMENTS.some(
      (e) => e.user_id === userId && (e.topic_id === topicId || e.topic_id === 'bundle')
    );
  }
  const supabase = await createServerClient();

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', userId)
    .maybeSingle();

  if (profile?.role === 'admin') return true;

  const { data } = await supabase
    .from('entitlements')
    .select('id, expires_at')
    .eq('user_id', userId)
    .or(`topic_id.eq.${topicId},topic_id.eq.bundle`)
    .maybeSingle();

  if (!data) return false;
  if (!data.expires_at) return true;
  return new Date(data.expires_at) > new Date();
}

/** Dev-only: get mock data for server components that query Supabase */
export { IS_DEV_MOCK, MOCK_TOPICS, MOCK_MODULES, MOCK_ENTITLEMENTS, MOCK_ADMIN, MOCK_CLIENT } from './dev-mock';
