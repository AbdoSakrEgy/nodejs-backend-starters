import bcrypt from 'bcrypt';
import { createHash } from 'node:crypto';
import { env } from '../../config/env';

// bcrypt accepts at most 72 bytes. For longer passwords, hash all bytes first
// and mark the stored format so verification can apply the same encoding.
const longPasswordPrefix = 'sha256+bcrypt:';
const digest = (value: string) => createHash('sha256').update(value).digest('base64');

export async function hashData(value: string): Promise<string> {
  const rounds = Number(env.SALT);
  if (!Number.isInteger(rounds) || rounds < 4 || rounds > 31) throw new Error('SALT must be a bcrypt cost from 4 to 31');
  if (Buffer.byteLength(value) > 72) return longPasswordPrefix + await bcrypt.hash(digest(value), rounds);
  return bcrypt.hash(value, rounds);
}

export async function compareData(value: string, hash: string): Promise<boolean> {
  if (hash.startsWith(longPasswordPrefix)) return bcrypt.compare(digest(value), hash.slice(longPasswordPrefix.length));
  return Buffer.byteLength(value) <= 72 && bcrypt.compare(value, hash);
}
