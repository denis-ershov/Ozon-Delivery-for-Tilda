export class LocalStorageCache {
    prefix;
    constructor(options = {}) {
        this.prefix = options.prefix ?? 'ozon_del_';
    }
    isAvailable() {
        return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
    }
    get(key) {
        if (!this.isAvailable()) {
            return null;
        }
        try {
            const raw = window.localStorage.getItem(this.prefix + key);
            if (!raw) {
                return null;
            }
            const entry = JSON.parse(raw);
            if (entry.expiresAt && Date.now() > entry.expiresAt) {
                this.delete(key);
                return null;
            }
            return entry.value;
        }
        catch {
            return null;
        }
    }
    set(key, value, ttlMs) {
        if (!this.isAvailable()) {
            return;
        }
        try {
            const expiresAt = ttlMs ? Date.now() + ttlMs : null;
            const entry = { value, expiresAt };
            window.localStorage.setItem(this.prefix + key, JSON.stringify(entry));
        }
        catch {
            // Игнорируем квоты и приватный режим Safari
        }
    }
    delete(key) {
        if (!this.isAvailable()) {
            return;
        }
        try {
            window.localStorage.removeItem(this.prefix + key);
        }
        catch {
            // noop
        }
    }
    clear() {
        if (!this.isAvailable()) {
            return;
        }
        try {
            const toRemove = [];
            for (let i = 0; i < window.localStorage.length; i++) {
                const k = window.localStorage.key(i);
                if (k && k.startsWith(this.prefix)) {
                    toRemove.push(k);
                }
            }
            for (const k of toRemove) {
                window.localStorage.removeItem(k);
            }
        }
        catch {
            // noop
        }
    }
}
//# sourceMappingURL=local-storage-cache.js.map