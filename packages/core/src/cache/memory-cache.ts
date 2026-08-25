import type { CacheStore, CacheEntry } from './types.js';

export class MemoryCache implements CacheStore {
  private store: Map<string, CacheEntry<any>> = new Map();
  private maxItems: number;

  constructor(options: { maxItems?: number } = {}) {
    this.maxItems = options.maxItems ?? 500;
  }

  public get<T>(key: string): T | null {
    const entry = this.store.get(key);
    if (!entry) {
      return null;
    }

    if (entry.expiresAt && Date.now() > entry.expiresAt) {
      this.store.delete(key);
      return null;
    }

    return entry.value as T;
  }

  public set<T>(key: string, value: T, ttlMs?: number): void {
    // Если превышен лимит записей, удаляем старейшую
    if (this.store.size >= this.maxItems && !this.store.has(key)) {
      const oldestKey = this.store.keys().next().value;
      if (oldestKey) {
        this.store.delete(oldestKey);
      }
    }

    const expiresAt = ttlMs ? Date.now() + ttlMs : null;
    this.store.set(key, { value, expiresAt });
  }

  public delete(key: string): void {
    this.store.delete(key);
  }

  public clear(): void {
    this.store.clear();
  }
}
