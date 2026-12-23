import { NextRequest, NextResponse } from 'next/server';
import fs from 'node:fs/promises';
import path from 'node:path';
import { getUser } from '@/lib/auth';
import { createAdminClient } from '@/lib/db/admin';

const BUCKET_NAME = 'consultation-files';
const MAX_SIZE_BYTES = 15 * 1024 * 1024; // 15 MB

const ALLOWED_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'text/plain',
  'text/csv',
]);

export async function POST(req: NextRequest) {
  try {
    const user = await getUser();
    if (!user) {
      return NextResponse.json({ error: 'Необходима авторизация' }, { status: 401 });
    }

    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    if (!file) {
      return NextResponse.json({ error: 'Файл не выбран' }, { status: 400 });
    }

    if (file.size > MAX_SIZE_BYTES) {
      return NextResponse.json({ error: 'Размер файла не должен превышать 15 МБ' }, { status: 400 });
    }

    if (file.type && !ALLOWED_TYPES.has(file.type)) {
      return NextResponse.json(
        { error: 'Поддерживаются изображения (PNG, JPG, WebP, GIF), PDF и документы (DOCX, XLSX, CSV, TXT)' },
        { status: 400 }
      );
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);

    const ext = path.extname(file.name) || '';
    const baseName = path
      .basename(file.name, ext)
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .slice(0, 60) || 'file';
    const fileName = `${Date.now()}_${baseName}${ext.replace(/[^a-zA-Z0-9.]/g, '')}`;
    const storagePath = `${user.id}/${fileName}`;

    // Prefer persistent Supabase Storage when configured (essential on Render)
    if (process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY) {
      const admin = createAdminClient();

      let uploadRes = await admin.storage
        .from(BUCKET_NAME)
        .upload(storagePath, buffer, {
          contentType: file.type || 'application/octet-stream',
          upsert: false,
        });

      // Auto-create bucket if it does not exist yet
      if (uploadRes.error && /bucket.*not found/i.test(uploadRes.error.message)) {
        await admin.storage.createBucket(BUCKET_NAME, {
          public: true,
          fileSizeLimit: MAX_SIZE_BYTES,
        });
        uploadRes = await admin.storage
          .from(BUCKET_NAME)
          .upload(storagePath, buffer, {
            contentType: file.type || 'application/octet-stream',
            upsert: false,
          });
      }

      if (!uploadRes.error) {
        const { data: pub } = admin.storage.from(BUCKET_NAME).getPublicUrl(storagePath);
        return NextResponse.json({
          success: true,
          url: pub.publicUrl,
          originalName: file.name,
          size: file.size,
          mimeType: file.type,
          storage: 'supabase',
        });
      }
    }

    // Fallback: local disk (development / mock mode)
    const uploadsDir = path.join(process.cwd(), 'public', 'uploads');
    await fs.mkdir(uploadsDir, { recursive: true });
    await fs.writeFile(path.join(uploadsDir, fileName), buffer);

    return NextResponse.json({
      success: true,
      url: `/uploads/${fileName}`,
      originalName: file.name,
      size: file.size,
      mimeType: file.type,
      storage: 'local',
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    return NextResponse.json({ error: `Ошибка загрузки файла: ${msg}` }, { status: 500 });
  }
}
