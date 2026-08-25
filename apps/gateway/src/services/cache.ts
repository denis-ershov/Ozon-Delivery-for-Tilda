/**
 * Сервис кеширования на базе Redis с in-memory fallback.
 * @see docs/CACHE_ARCHITECTURE.md
 */

import Redis from 'ioredis';

export class RedisCacheService {
  private client: Redis | null = null;
  private memoryFallback: Map<string, { value: string; expiresAt: number | null }> = new Map();
  private isConnected = false;

  constructor(redisUrl?: string) {
    const url = redisUrl || process.env.REDIS_URL || 'redis://localhost:6379';
    try {
      this.client = new Redis(url, {
        maxRetriesPerRequest: 1,
        retryStrategy: (times) => {
          if (times > 3) {
            return null; // fallback to memory
          }
          return Math.min(times * 100, 2000);
        },
      });

      this.client.on('connect', () => {
        this.isConnected = true;
      });

      this.client.on('error', () => {
        this.isConnected = false;
      });
    } catch {
      this.isConnected = false;
    }
  }

  public async get<T>(key: string): Promise<T | null> {
    if (this.isConnected && this.client) {
      try {
        const raw = await this.client.get(key);
        if (!raw) return null;
        return JSON.parse(raw) as T;
      } catch {
        // fallback to memory
      }
    }

    const entry = this.memoryFallback.get(key);
    if (!entry) return null;
    if (entry.expiresAt && Date.now() > entry.expiresAt) {
      this.memoryFallback.delete(key);
      return null;
    }
    return JSON.parse(entry.value) as T;
  }

  public async set<T>(key: string, value: T, ttlSeconds?: number): Promise<void> {
    const str = JSON.stringify(value);
    if (this.isConnected && this.client) {
      try {
        if (ttlSeconds) {
          await this.client.set(key, str, 'EX', ttlSeconds);
        } else {
          await this.client.set(key, str);
        }
        return;
      } catch {
        // fallback to memory
      }
    }

    const expiresAt = ttlSeconds ? Date.now() + ttlSeconds * 1000 : null;
    this.memoryFallback.set(key, { value: str, expiresAt });
  }

  public async delete(key: string): Promise<void> {
    if (this.isConnected && this.client) {
      try {
        await this.client.del(key);
      } catch {
        // noop
      }
    }
    this.memoryFallback.delete(key);
  }
}

export const cacheService = new RedisCacheService();
