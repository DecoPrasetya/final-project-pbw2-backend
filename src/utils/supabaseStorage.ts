import { createClient, SupabaseClient } from '@supabase/supabase-js';
import { randomUUID } from 'crypto';
import { env } from '../config/env';
import { AppError } from './AppError';

let client: SupabaseClient | null = null;

function getStorage() {
  if (!env.SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new AppError(503, 'Image storage is not configured. Set Supabase storage environment variables.');
  }

  client ??= createClient(env.SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  return client.storage.from(env.SUPABASE_STORAGE_BUCKET);
}

export async function uploadPublicImage(
  file: Express.Multer.File,
  folder: 'articles' | 'media' | 'avatars',
  ownerId: string,
) {
  const extension = file.originalname.split('.').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || 'img';
  const path = `${folder}/${ownerId}/${randomUUID()}.${extension}`;
  const storage = getStorage();
  const { error } = await storage.upload(path, file.buffer, {
    contentType: file.mimetype,
    cacheControl: '31536000',
    upsert: false,
  });

  if (error) {
    console.error('[SUPABASE-STORAGE][UPLOAD_FAILED]', { message: error.message, path });
    throw new AppError(502, 'Gagal mengunggah gambar ke Supabase Storage.');
  }

  const { data } = storage.getPublicUrl(path);
  return { url: data.publicUrl, path };
}

export function isManagedPublicImageUrl(url: string | null | undefined) {
  if (!url || !env.SUPABASE_URL) return false;
  try {
    const parsed = new URL(url);
    const base = new URL(env.SUPABASE_URL);
    if (parsed.origin !== base.origin) return false;
    const prefix = `/storage/v1/object/public/${env.SUPABASE_STORAGE_BUCKET}/`;
    if (!parsed.pathname.startsWith(prefix)) return false;
    const path = decodeURIComponent(parsed.pathname.slice(prefix.length));
    return /^(articles|media|avatars)\/[a-zA-Z0-9_-]+\/[a-zA-Z0-9_.-]+$/.test(path);
  } catch {
    return false;
  }
}

export async function deletePublicImageByUrl(url: string | null | undefined) {
  if (!url || !env.SUPABASE_URL) return;

  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return;
  }

  const base = new URL(env.SUPABASE_URL);
  if (parsed.origin !== base.origin) return;

  const prefix = `/storage/v1/object/public/${env.SUPABASE_STORAGE_BUCKET}/`;
  if (!parsed.pathname.startsWith(prefix)) return;

  const path = decodeURIComponent(parsed.pathname.slice(prefix.length));
  if (!path || !/^(articles|media|avatars)\/[a-zA-Z0-9_-]+\/[a-zA-Z0-9_.-]+$/.test(path)) return;

  const { error } = await getStorage().remove([path]);
  if (error) {
    console.error('[SUPABASE-STORAGE][DELETE_FAILED]', { message: error.message, path });
    throw new AppError(502, 'Gagal menghapus gambar dari Supabase Storage.');
  }
}
