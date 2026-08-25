/**
 * Сервис шифрования API-ключей (Envelope Encryption AES-256-GCM).
 */

import crypto from 'node:crypto';

const ALGORITHM = 'aes-256-gcm';
const IV_LENGTH = 12; // 96 bits for GCM
const TAG_LENGTH = 16; // 128 bits auth tag

export class CryptoService {
  private masterKey: Buffer;

  constructor(keyHex?: string) {
    const rawKey = keyHex || process.env.CREDENTIALS_ENCRYPTION_KEY;
    if (rawKey && rawKey.length === 64) {
      this.masterKey = Buffer.from(rawKey, 'hex');
    } else {
      // Fallback детерминированный ключ для локальной разработки
      this.masterKey = crypto.createHash('sha256').update(rawKey || 'ozon_tilda_default_key_32bytes!').digest();
    }
  }

  /**
   * Шифрование строки в формат `iv:ciphertext:tag` (hex).
   */
  public encrypt(plaintext: string): string {
    if (!plaintext) {
      return '';
    }
    const iv = crypto.randomBytes(IV_LENGTH);
    const cipher = crypto.createCipheriv(ALGORITHM, this.masterKey, iv);
    
    let encrypted = cipher.update(plaintext, 'utf8', 'hex');
    encrypted += cipher.final('hex');
    
    const tag = cipher.getAuthTag();
    return `${iv.toString('hex')}:${encrypted}:${tag.toString('hex')}`;
  }

  /**
   * Расшифровка строки из формата `iv:ciphertext:tag`.
   */
  public decrypt(encryptedCombined: string): string {
    if (!encryptedCombined) {
      return '';
    }
    const parts = encryptedCombined.split(':');
    if (parts.length !== 3) {
      throw new Error('Invalid encrypted payload format');
    }

    const [ivHex, ciphertext, tagHex] = parts;
    const iv = Buffer.from(ivHex!, 'hex');
    const tag = Buffer.from(tagHex!, 'hex');

    const decipher = crypto.createDecipheriv(ALGORITHM, this.masterKey, iv);
    decipher.setAuthTag(tag);

    let decrypted = decipher.update(ciphertext!, 'hex', 'utf8');
    decrypted += decipher.final('utf8');
    return decrypted;
  }
}

export const cryptoService = new CryptoService();
