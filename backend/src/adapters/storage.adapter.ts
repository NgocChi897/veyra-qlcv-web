import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { env } from '../config/env';

export interface StoredFileResult {
  url: string;
  fileName: string;
  mimeType: string;
  size: number;
  storageProvider: 'LOCAL' | 'CLOUDINARY' | 'SUPABASE';
}

export const LOCAL_UPLOADS_DIR = path.resolve(process.cwd(), 'uploads');

function ensureLocalUploadsDir(): void {
  if (!fs.existsSync(LOCAL_UPLOADS_DIR)) {
    fs.mkdirSync(LOCAL_UPLOADS_DIR, { recursive: true });
  }
}

function sanitizeFileName(originalName: string): string {
  const base = path.basename(originalName).replace(/[^a-zA-Z0-9._-]/g, '_');
  return `${Date.now()}_${crypto.randomBytes(4).toString('hex')}_${base}`;
}

export function isSupabaseConfigured(): boolean {
  return Boolean(env.SUPABASE_URL && env.SUPABASE_SERVICE_ROLE_KEY);
}

export function isCloudinaryConfigured(): boolean {
  return Boolean(
    env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET
  );
}

export async function saveUploadedFile(
  file: Express.Multer.File
): Promise<StoredFileResult> {
  const safeName = sanitizeFileName(file.originalname);

  if (isSupabaseConfigured()) {
    try {
      const baseUrl = env.SUPABASE_URL.replace(/\/+$/, '');
      const bucket = encodeURIComponent(env.SUPABASE_BUCKET || 'veyra-files');
      const objectPath = `uploads/${safeName}`;
      const uploadUrl = `${baseUrl}/storage/v1/object/${bucket}/${objectPath}`;
      const contentType = file.mimetype.split(';')[0].trim() || 'application/octet-stream';

      const res = await fetch(uploadUrl, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`,
          apikey: env.SUPABASE_SERVICE_ROLE_KEY,
          'Content-Type': contentType,
          'x-upsert': 'true'
        },
        body: new Uint8Array(file.buffer)
      });

      if (res.ok) {
        const publicUrl = `${baseUrl}/storage/v1/object/public/${bucket}/${objectPath}`;
        return {
          url: publicUrl,
          fileName: file.originalname,
          mimeType: contentType,
          size: file.size,
          storageProvider: 'SUPABASE'
        };
      }
      const errText = await res.text();
      console.warn('⚠️ Supabase upload failed, falling back:', res.status, errText);
    } catch (err) {
      console.warn('⚠️ Supabase upload error, falling back:', err);
    }
  }

  if (isCloudinaryConfigured()) {
    try {
      const timestamp = Math.floor(Date.now() / 1000);
      const folder = 'qlcv_uploads';
      const sigPayload = `folder=${folder}&timestamp=${timestamp}${env.CLOUDINARY_API_SECRET}`;
      const signature = crypto.createHash('sha1').update(sigPayload).digest('hex');

      const form = new FormData();
      const blob = new Blob([new Uint8Array(file.buffer)], { type: file.mimetype });
      form.append('file', blob, file.originalname);
      form.append('api_key', env.CLOUDINARY_API_KEY);
      form.append('timestamp', String(timestamp));
      form.append('folder', folder);
      form.append('signature', signature);

      const res = await fetch(
        `https://api.cloudinary.com/v1_1/${env.CLOUDINARY_CLOUD_NAME}/auto/upload`,
        { method: 'POST', body: form }
      );
      if (res.ok) {
        const json = (await res.json()) as { secure_url?: string };
        if (json.secure_url) {
          return {
            url: json.secure_url,
            fileName: file.originalname,
            mimeType: file.mimetype,
            size: file.size,
            storageProvider: 'CLOUDINARY'
          };
        }
      }
    } catch (err) {
      console.warn('⚠️ Cloudinary upload failed, falling back to local disk:', err);
    }
  }

  ensureLocalUploadsDir();
  const fullPath = path.join(LOCAL_UPLOADS_DIR, safeName);
  fs.writeFileSync(fullPath, file.buffer);

  return {
    url: `/uploads/${safeName}`,
    fileName: file.originalname,
    mimeType: file.mimetype,
    size: file.size,
    storageProvider: 'LOCAL'
  };
}
