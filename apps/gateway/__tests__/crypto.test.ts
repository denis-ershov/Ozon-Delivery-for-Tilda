import { describe, it, expect } from 'vitest';
import { CryptoService } from '../src/services/crypto.js';

describe('CryptoService (Envelope Encryption AES-256-GCM)', () => {
  const cryptoService = new CryptoService('0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef');

  it('должен корректно шифровать и расшифровывать API-ключ Ozon', () => {
    const rawApiKey = 'ozon_secret_api_key_v1_998877665544';
    const encrypted = cryptoService.encrypt(rawApiKey);

    expect(encrypted).not.toBe(rawApiKey);
    expect(encrypted.split(':')).toHaveLength(3); // iv:ciphertext:tag

    const decrypted = cryptoService.decrypt(encrypted);
    expect(decrypted).toBe(rawApiKey);
  });

  it('каждое шифрование должно использовать уникальный IV', () => {
    const text = 'same_key';
    const enc1 = cryptoService.encrypt(text);
    const enc2 = cryptoService.encrypt(text);

    expect(enc1).not.toBe(enc2);
    expect(cryptoService.decrypt(enc1)).toBe(text);
    expect(cryptoService.decrypt(enc2)).toBe(text);
  });

  it('должен выбрасывать ошибку при поврежденном шифротексте или auth tag', () => {
    const valid = cryptoService.encrypt('sensitive_data');
    const [iv, ciphertext, tag] = valid.split(':');

    const tampered = `${iv}:${ciphertext}:00000000000000000000000000000000`;
    expect(() => cryptoService.decrypt(tampered)).toThrow();
  });
});
