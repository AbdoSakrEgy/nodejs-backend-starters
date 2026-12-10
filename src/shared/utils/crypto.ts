import CryptoJS from 'crypto-js';
import { env } from '../../config/env';

function encryptionKey() {
  if (!env.CRYPTO_SECRET_KEY) throw new Error('CRYPTO_SECRET_KEY is required for encryption');
  return env.CRYPTO_SECRET_KEY;
}

export function encrypt(text: string): string {
  return CryptoJS.AES.encrypt(text, encryptionKey()).toString();
}

export function decrypt(cipherText: string): string {
  return CryptoJS.AES.decrypt(cipherText, encryptionKey()).toString(CryptoJS.enc.Utf8);
}
