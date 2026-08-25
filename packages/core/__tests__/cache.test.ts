import { describe, it, expect } from 'vitest';
import { MemoryCache } from '../src/cache/memory-cache.js';

describe('MemoryCache', () => {
  it('должен сохранять и отдавать значения', () => {
    const cache = new MemoryCache();
    cache.set('city_points', [{ id: 1, address: 'Арбат' }]);

    const result = cache.get<any[]>('city_points');
    expect(result).toHaveLength(1);
    expect(result![0].address).toBe('Арбат');
  });

  it('должен возвращать null для несуществующего ключа', () => {
    const cache = new MemoryCache();
    expect(cache.get('unknown')).toBeNull();
  });

  it('должен удалять значение по истечению TTL', async () => {
    const cache = new MemoryCache();
    cache.set('temp_key', 'hello', 50); // 50ms TTL

    expect(cache.get('temp_key')).toBe('hello');
    await new Promise((r) => setTimeout(r, 60));
    expect(cache.get('temp_key')).toBeNull();
  });

  it('должен вытеснять старейшие элементы при превышении maxItems', () => {
    const cache = new MemoryCache({ maxItems: 2 });
    cache.set('k1', 'v1');
    cache.set('k2', 'v2');
    cache.set('k3', 'v3');

    expect(cache.get('k1')).toBeNull();
    expect(cache.get('k2')).toBe('v2');
    expect(cache.get('k3')).toBe('v3');
  });
});
