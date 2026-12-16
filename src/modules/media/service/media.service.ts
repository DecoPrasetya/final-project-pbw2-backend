import { prisma } from '../../../lib/prisma';
import { AppError } from '../../../utils/AppError';
import type { CreateMediaPayload, UpdateMediaPayload } from '../media';
import { deletePublicImageByUrl, isManagedPublicImageUrl } from '../../../utils/supabaseStorage';

export class MediaService {
  async create(payload: CreateMediaPayload) {
    if (payload.type !== 'VIDEO' && !isManagedPublicImageUrl(payload.url)) {
      throw new AppError(400, 'Gambar dan infografis harus diunggah melalui form.');
    }
    if (payload.articleId) {
      const exists = await prisma.article.findUnique({
        where: { id: payload.articleId },
        select: { id: true },
      });
      if (!exists) throw new AppError(404, 'Article not found');
    }
    return prisma.media.create({
      data: payload,
      select: {
        id: true,
        type: true,
        title: true,
        url: true,
        articleId: true,
        createdAt: true,
      },
    });
  }

  async update(id: string, payload: UpdateMediaPayload) {
    const existing = await prisma.media.findUnique({ where: { id }, select: { id: true, type: true, url: true } });
    if (!existing) throw new AppError(404, 'Media not found');
    const nextType = payload.type ?? existing.type;
    const nextUrl = payload.url ?? existing.url;
    if (nextType !== 'VIDEO' && (payload.url !== undefined || payload.type !== undefined) && !isManagedPublicImageUrl(nextUrl)) {
      throw new AppError(400, 'Gambar dan infografis harus diganti dengan file upload.');
    }
    const updated = await prisma.media.update({ where: { id }, data: payload, select: { id: true, type: true, title: true, url: true, articleId: true, createdAt: true } });
    if (payload.url && payload.url !== existing.url) await deletePublicImageByUrl(existing.url).catch((error) => console.error('[MEDIA][STORAGE_CLEANUP_FAILED]', error));
    return updated;
  }

  async listByArticle(articleId: string) {
    return prisma.media.findMany({
      where: { articleId },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        type: true,
        title: true,
        url: true,
        articleId: true,
        createdAt: true,
      },
    });
  }

  async remove(id: string) {
    const exists = await prisma.media.findUnique({
      where: { id },
      select: { id: true, url: true },
    });
    if (!exists) throw new AppError(404, 'Media not found');
    await prisma.media.delete({ where: { id } });
    if (/\/storage\/v1\/object\/public\//.test(exists.url)) {
      await deletePublicImageByUrl(exists.url).catch((error) => console.error('[MEDIA][STORAGE_CLEANUP_FAILED]', error));
    }
  }
}

export const mediaService = new MediaService();
