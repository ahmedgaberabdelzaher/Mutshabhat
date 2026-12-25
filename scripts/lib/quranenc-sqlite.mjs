/**
 * Read the official QuranEnc SQLite translation file straight out of its ZIP (no external tools).
 * Used by scripts/build-tafsir-data.mjs and by the tafsir checksum test (through a child process).
 */
import { DatabaseSync } from 'node:sqlite';
import { createHash } from 'node:crypto';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { inflateRawSync } from 'node:zlib';

export const sha256 = (buf) => createHash('sha256').update(buf).digest('hex');

/** Extract the single stored/deflated entry of a ZIP (local file header parse). */
export function unzipSingle(zipBuf) {
  if (zipBuf.readUInt32LE(0) !== 0x04034b50) throw new Error('Not a ZIP local file header');
  const method = zipBuf.readUInt16LE(8);
  let size = zipBuf.readUInt32LE(18);
  const nameLen = zipBuf.readUInt16LE(26);
  const extraLen = zipBuf.readUInt16LE(28);
  const name = zipBuf.subarray(30, 30 + nameLen).toString('utf8');
  const start = 30 + nameLen + extraLen;
  if (size === 0) {
    // Sizes in the data descriptor / central directory: read the central directory entry.
    const cd = zipBuf.lastIndexOf(Buffer.from([0x50, 0x4b, 0x01, 0x02]));
    size = zipBuf.readUInt32LE(cd + 20);
  }
  const raw = zipBuf.subarray(start, start + size);
  const data = method === 0 ? Buffer.from(raw) : method === 8 ? inflateRawSync(raw) : null;
  if (!data) throw new Error(`Unsupported ZIP method ${method}`);
  return { name, data };
}

/** Rows of the `translations` table, in id order, exactly as stored. */
export function readQuranEncZip(zipPath) {
  const zip = readFileSync(zipPath);
  const { name, data } = unzipSingle(zip);
  const dir = mkdtempSync(path.join(os.tmpdir(), 'quranenc-'));
  const file = path.join(dir, name);
  writeFileSync(file, data);
  try {
    const db = new DatabaseSync(file, { readOnly: true });
    const rows = db.prepare('SELECT id, sura, aya, translation, footnotes FROM translations ORDER BY id').all();
    db.close();
    return { zipSha256: sha256(zip), sqliteName: name, sqliteSha256: sha256(data), sqliteBytes: data.length, rows };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
