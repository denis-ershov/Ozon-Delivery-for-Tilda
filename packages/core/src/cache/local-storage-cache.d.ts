import type { CacheStore } from './types.js';
export declare class LocalStorageCache implements CacheStore {
    private prefix;
    constructor(options?: {
        prefix?: string;
    });
    private isAvailable;
    get<T>(key: string): T | null;
    set<T>(key: string, value: T, ttlMs?: number): void;
    delete(key: string): void;
    clear(): void;
}
//# sourceMappingURL=local-storage-cache.d.ts.map