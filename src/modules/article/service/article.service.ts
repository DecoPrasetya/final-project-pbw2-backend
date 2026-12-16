import { prisma } from '../../../lib/prisma';
import { AppError } from '../../../utils/AppError';
import { slugify } from '../../../utils/tokenizer';
import { deletePublicImageByUrl, isManagedPublicImageUrl } from '../../../utils/supabaseStorage';
import { getCache, setCache, delCache } from '../../../utils/redis';
import type {
  CreateArticlePayload,
  ListArticleQueryPayload,
  UpdateArticlePayload,
} from '../article';

const ARTICLE_LIST_TTL = 60; // seconds
const ARTICLE_DETAIL_TTL = 120;

export class ArticleService {
  async create(authorId: string, payload: CreateArticlePayload) {
    if (payload.coverImage && !isManagedPublicImageUrl(payload.coverImage)) {
      throw new AppError(400, 'Gambar sampul harus diunggah melalui form.');
    }
    const slug = slugify(payload.title) + '-' + Date.now().toString(36);
    const article = await prisma.article.create({
      data: { ...payload, slug, authorId },
      select: {
        id: true,
        title: true,
        slug: true,
        excerpt: true,
        published: true,
        createdAt: true,
      },
    });
    // Invalidate list caches (all article list keys)
    await delCache('articles:list:*').catch(() => {});
    return article;
  }

  async update(id: string, payload: UpdateArticlePayload) {
    if (payload.coverImage && !isManagedPublicImageUrl(payload.coverImage)) {
      throw new AppError(400, 'Gambar sampul harus diunggah melalui form.');
    }
    const exists = await prisma.article.findUnique({
      where: { id },
      select: { id: true, slug: true, coverImage: true },
    });
    if (!exists) throw new AppError(404, 'Article not found');
    const updated = await prisma.article.update({
      where: { id },
      data: payload,
      select: { id: true, title: true, slug: true, published: true, updatedAt: true },
    });
    if (payload.coverImage !== undefined && exists.coverImage && exists.coverImage !== payload.coverImage) {
      await deletePublicImageByUrl(exists.coverImage).catch((error) => console.error('[ARTICLE][COVER_CLEANUP_FAILED]', error));
    }
    // Invalidate detail + list caches
    await Promise.all([
      delCache(`articles:detail:${exists.slug}`),
      delCache('articles:list:*'),
    ]).catch(() => {});
    return updated;
  }

  async remove(id: string) {
    const exists = await prisma.article.findUnique({
      where: { id },
      select: { id: true, slug: true, coverImage: true },
    });
    if (!exists) throw new AppError(404, 'Article not found');
    await prisma.article.delete({ where: { id } });
    if (exists.coverImage) await deletePublicImageByUrl(exists.coverImage).catch((error) => console.error('[ARTICLE][COVER_CLEANUP_FAILED]', error));
    await Promise.all([
      delCache(`articles:detail:${exists.slug}`),
      delCache('articles:list:*'),
    ]).catch(() => {});
  }

  async getBySlug(slug: string) {
    const cacheKey = `articles:detail:${slug}`;
    const cached = await getCache<object>(cacheKey).catch(() => null);
    if (cached) return cached;

    const article = await prisma.article.findUnique({
      where: { slug },
      include: {
        author: { select: { id: true, name: true } },
        media: { select: { id: true, type: true, title: true, url: true } },
      },
    });
    if (!article || !article.published) throw new AppError(404, 'Article not found');
    await setCache(cacheKey, article, ARTICLE_DETAIL_TTL).catch(() => {});
    return article;
  }

  async list(query: ListArticleQueryPayload) {
    const cacheKey = `articles:list:${query.page}:${query.limit}:${query.search ?? ''}`;
    const cached = await getCache<object>(cacheKey).catch(() => null);
    if (cached) return cached;

    const where = {
      published: true,
      ...(query.search ? { title: { contains: query.search, mode: 'insensitive' as const } } : {}),
    };
    const [items, total] = await prisma.$transaction([
      prisma.article.findMany({
        where,
        skip: (query.page - 1) * query.limit,
        take: query.limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          title: true,
          slug: true,
          excerpt: true,
          coverImage: true,
          createdAt: true,
        },
      }),
      prisma.article.count({ where }),
    ]);
    const result = { items, total, page: query.page, limit: query.limit };
    await setCache(cacheKey, result, ARTICLE_LIST_TTL).catch(() => {});
    return result;
  }

  async listAllForAdmin() {
    return prisma.article.findMany({
      orderBy: { createdAt: 'desc' },
      select: { id: true, title: true, slug: true, published: true, createdAt: true },
    });
  }

  async getByIdForAdmin(id: string) {
    const article = await prisma.article.findUnique({
      where: { id },
      include: {
        author: { select: { id: true, name: true } },
        media: { select: { id: true, type: true, title: true, url: true } },
      },
    });
    if (!article) throw new AppError(404, 'Article not found');
    return article;
  }
}

export const articleService = new ArticleService();
