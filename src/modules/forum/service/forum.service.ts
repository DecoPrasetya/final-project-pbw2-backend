import { prisma } from '../../../lib/prisma';
import { AppError } from '../../../utils/AppError';
import { slugify } from '../../../utils/tokenizer';
import { getCache, setCache, delCache } from '../../../utils/redis';
import type {
  CreateForumPayload,
  CreatePostPayload,
  CreateReplyPayload,
} from '../forum';

const FORUM_LIST_TTL = 60;
const FORUM_DETAIL_TTL = 30;
const POST_DETAIL_TTL = 30;

export class ForumService {
  async createForum(payload: CreateForumPayload) {
    const slug = slugify(payload.title) + '-' + Date.now().toString(36);
    const forum = await prisma.forum.create({
      data: { ...payload, slug },
      select: {
        id: true,
        title: true,
        slug: true,
        description: true,
        createdAt: true,
      },
    });
    await delCache('forums:list').catch(() => {});
    return forum;
  }

  async listForums() {
    const cached = await getCache<object[]>('forums:list').catch(() => null);
    if (cached) return cached;

    const forums = await prisma.forum.findMany({
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        title: true,
        slug: true,
        description: true,
        createdAt: true,
        _count: { select: { posts: true } },
      },
    });
    await setCache('forums:list', forums, FORUM_LIST_TTL).catch(() => {});
    return forums;
  }

  async getForumBySlug(slug: string) {
    const cacheKey = `forums:detail:${slug}`;
    const cached = await getCache<object>(cacheKey).catch(() => null);
    if (cached) return cached;

    const forum = await prisma.forum.findUnique({
      where: { slug },
      include: {
        posts: {
          orderBy: { createdAt: 'desc' },
          include: {
            author: { select: { id: true, name: true } },
            _count: { select: { replies: true } },
          },
        },
      },
    });
    if (!forum) throw new AppError(404, 'Forum not found');
    await setCache(cacheKey, forum, FORUM_DETAIL_TTL).catch(() => {});
    return forum;
  }

  async createPost(forumId: string, authorId: string, payload: CreatePostPayload) {
    const forum = await prisma.forum.findUnique({
      where: { id: forumId },
      select: { id: true, slug: true },
    });
    if (!forum) throw new AppError(404, 'Forum not found');
    const post = await prisma.forumPost.create({
      data: { forumId, authorId, content: payload.content },
      include: { author: { select: { id: true, name: true } } },
    });
    // Invalidate forum detail cache so post count + list refreshes
    await Promise.all([
      delCache(`forums:detail:${forum.slug}`),
      delCache('forums:list'),
    ]).catch(() => {});
    return post;
  }

  async getPostWithReplies(postId: string) {
    const cacheKey = `forums:post:${postId}`;
    const cached = await getCache<object>(cacheKey).catch(() => null);
    if (cached) return cached;

    const post = await prisma.forumPost.findUnique({
      where: { id: postId },
      include: {
        author: { select: { id: true, name: true } },
        replies: {
          orderBy: { createdAt: 'asc' },
          include: { author: { select: { id: true, name: true } } },
        },
      },
    });
    if (!post) throw new AppError(404, 'Post not found');
    await setCache(cacheKey, post, POST_DETAIL_TTL).catch(() => {});
    return post;
  }

  async createReply(postId: string, authorId: string, payload: CreateReplyPayload) {
    const post = await prisma.forumPost.findUnique({
      where: { id: postId },
      select: { id: true },
    });
    if (!post) throw new AppError(404, 'Post not found');
    const reply = await prisma.forumReply.create({
      data: { postId, authorId, content: payload.content },
      include: { author: { select: { id: true, name: true } } },
    });
    // Invalidate post detail cache so replies refresh
    await delCache(`forums:post:${postId}`).catch(() => {});
    return reply;
  }

  async deletePost(postId: string, actor: { sub: string; role: string }) {
    const post = await prisma.forumPost.findUnique({
      where: { id: postId },
      select: { id: true, authorId: true, forumId: true },
    });
    if (!post) throw new AppError(404, 'Post not found');
    if (actor.role !== 'ADMIN' && post.authorId !== actor.sub) {
      throw new AppError(403, 'You are not authorized to delete this post');
    }
    await prisma.forumPost.delete({ where: { id: postId } });
    // Invalidate post + forum detail caches
    const forum = await prisma.forum.findUnique({ where: { id: post.forumId }, select: { slug: true } });
    await Promise.all([
      delCache(`forums:post:${postId}`),
      forum ? delCache(`forums:detail:${forum.slug}`) : Promise.resolve(),
      delCache('forums:list'),
    ]).catch(() => {});
  }

  async deleteReply(replyId: string, actor: { sub: string; role: string }) {
    const reply = await prisma.forumReply.findUnique({
      where: { id: replyId },
      select: { id: true, authorId: true, postId: true },
    });
    if (!reply) throw new AppError(404, 'Reply not found');
    if (actor.role !== 'ADMIN' && reply.authorId !== actor.sub) {
      throw new AppError(403, 'You are not authorized to delete this reply');
    }
    await prisma.forumReply.delete({ where: { id: replyId } });
    await delCache(`forums:post:${reply.postId}`).catch(() => {});
  }
}

export const forumService = new ForumService();
