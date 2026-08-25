import type { CacheStore, CacheEntry } from './types.js';

export class LocalStorageCache implements CacheStore {
  private prefix: string;

  constructor(options: { prefix?: string } = {}) {
    this.prefix = options.prefix ?? 'ozon_del_';
  }

  private isAvailable(): boolean {
    return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
  }

  public get<T>(key: string): T | null {
    if (!this.isAvailable()) {
      return null;
    }

    try {
      const raw = window.localStorage.getItem(this.prefix + key);
      if (!raw) {
        return null;
      }

      const entry: CacheEntry<T> = JSON.parse(raw);
      if (entry.expiresAt && Date.now() > entry.expiresAt) {
        this.delete(key);
        return null;
      }

      return entry.value;
    } catch {
      return null;
    }
  }

  public set<T>(key: string, value: T, ttlMs?: number): void {
    if (!this.isAvailable()) {
      return;
    }

    try {
      const expiresAt = ttlMs ? Date.now() + ttlMs : null;
      const entry: CacheEntry<T> = { value, expiresAt };
      window.localStorage.setItem(this.prefix + key, JSON.stringify(entry));
    } catch {
      // Игнорируем квоты и приватный режим Safari
    }
  }

  public delete(key: string): void {
    if (!this.isAvailable()) {
      return;
    }
    try {
      window.localStorage.removeItem(this.prefix + key);
    } catch {
      // noop
    }
  }

  public clear(): void {
    if (!this.isAvailable()) {
      return;
    }
    try {
      const toRemove: string[] = [];
      for (let i = 0; i < window.localStorage.length; i++) {
        const k = window.localStorage.key(i);
        if (k && k.startsWith(this.prefix)) {
          toRemove.push(k);
        }
      }
      for (const k of toRemove) {
        window.localStorage.removeItem(k);
      }
    } catch {
      // noop
    }
  }
}
