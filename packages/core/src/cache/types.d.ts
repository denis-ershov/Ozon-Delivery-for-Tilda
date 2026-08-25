/**
 * Интерфейс хранилища кеша.
 * @see docs/CACHE_ARCHITECTURE.md
 */
export interface CacheStore {
    get<T>(key: string): T | null;
    set<T>(key: string, value: T, ttlMs?: number): void;
    delete(key: string): void;
    clear(): void;
}
export interface CacheEntry<T> {
    value: T;
    expiresAt: number | null;
}
//# sourceMappingURL=types.d.ts.map