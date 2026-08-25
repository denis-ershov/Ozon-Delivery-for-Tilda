import type { CacheStore } from './types.js';
export declare class MemoryCache implements CacheStore {
    private store;
    private maxItems;
    constructor(options?: {
        maxItems?: number;
    });
    get<T>(key: string): T | null;
    set<T>(key: string, value: T, ttlMs?: number): void;
    delete(key: string): void;
    clear(): void;
}
//# sourceMappingURL=memory-cache.d.ts.map