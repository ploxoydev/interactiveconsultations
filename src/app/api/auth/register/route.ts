import { NextRequest, NextResponse } from 'next/server';
import { z } from 'zod';
import { createAdminClient } from '@/lib/db/admin';
import { IS_DEV_MOCK } from '@/lib/dev-mock';

const registerSchema = z.object({
  full_name: z.string().trim().min(2, 'Введите имя (минимум 2 символа)').max(100),
  email: z.string().trim().email('Введите корректный email'),
  password: z.string().min(6, 'Пароль должен содержать минимум 6 символов').max(128),
});

export async function POST(req: NextRequest) {
  if (IS_DEV_MOCK) {
    return NextResponse.json(
      { error: 'Регистрация отключена в режиме DEV_MOCK_AUTH=true' },
      { status: 400 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Некорректный формат запроса' }, { status: 400 });
  }

  const parsed = registerSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.errors[0]?.message ?? 'Ошибка валидации' },
      { status: 400 }
    );
  }

  const email = parsed.data.email.toLowerCase();
  const fullName = parsed.data.full_name;
  const password = parsed.data.password;

  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const assignedRole: 'admin' | 'client' = adminEmail && email === adminEmail ? 'admin' : 'client';

  try {
    const adminClient = createAdminClient();

    const { data: authData, error: authError } = await adminClient.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { full_name: fullName },
    });

    if (authError) {
      const msg = authError.message.toLowerCase();
      if (msg.includes('already') || msg.includes('registered') || msg.includes('exists')) {
        return NextResponse.json(
          { error: 'Пользователь с таким email уже зарегистрирован. Войдите в аккаунт.' },
          { status: 409 }
        );
      }
      return NextResponse.json({ error: authError.message }, { status: 400 });
    }

    if (!authData.user) {
      return NextResponse.json({ error: 'Не удалось создать аккаунт' }, { status: 500 });
    }

    const { error: profileError } = await adminClient
      .from('profiles')
      .upsert(
        {
          id: authData.user.id,
          email,
          full_name: fullName,
          role: assignedRole,
        },
        { onConflict: 'id' }
      );

    if (profileError) {
      console.error('[api/auth/register profile upsert]', profileError);
      return NextResponse.json(
        { error: 'Аккаунт создан, но возникла ошибка сохранения профиля' },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { ok: true, userId: authData.user.id, role: assignedRole },
      { status: 201 }
    );
  } catch (err: unknown) {
    console.error('[api/auth/register]', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Внутренняя ошибка сервера' },
      { status: 500 }
    );
  }
}
