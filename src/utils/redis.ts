import { redis } from '../lib/redis';

const PREFIX = 'sdg7learn:';

export async function setCache(key: string, value: unknown, ttlSec = 300): Promise<void> {
  await redis.set(`${PREFIX}${key}`, JSON.stringify(value), 'EX', ttlSec);
}

export async function getCache<T>(key: string): Promise<T | null> {
  const raw = await redis.get(`${PREFIX}${key}`);
  return raw ? (JSON.parse(raw) as T) : null;
}

export async function delCache(key: string): Promise<void> {
  if (key.endsWith('*')) {
    // Pattern delete — scan + unlink all matching keys
    const pattern = `${PREFIX}${key}`;
    let cursor = '0';
    do {
      const [next, keys] = await redis.scan(cursor, 'MATCH', pattern, 'COUNT', 100);
      cursor = next;
      if (keys.length) await redis.unlink(...keys);
    } while (cursor !== '0');
  } else {
    await redis.del(`${PREFIX}${key}`);
  }
}