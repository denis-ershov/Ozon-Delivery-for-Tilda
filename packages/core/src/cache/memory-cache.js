export class MemoryCache {
    store = new Map();
    maxItems;
    constructor(options = {}) {
        this.maxItems = options.maxItems ?? 500;
    }
    get(key) {
        const entry = this.store.get(key);
        if (!entry) {
            return null;
        }
        if (entry.expiresAt && Date.now() > entry.expiresAt) {
            this.store.delete(key);
            return null;
        }
        return entry.value;
    }
    set(key, value, ttlMs) {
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
    delete(key) {
        this.store.delete(key);
    }
    clear() {
        this.store.clear();
    }
}
//# sourceMappingURL=memory-cache.js.map