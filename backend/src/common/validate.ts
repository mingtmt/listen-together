import { invalidInput } from './api-error';

/** Small hand-rolled validators: the project has no class-validator. */

export const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

export function body(v: unknown): Record<string, unknown> {
  if (!isObject(v)) throw invalidInput('Dữ liệu gửi lên không hợp lệ');
  return v;
}

/** Required string, trimmed, 1..max chars. */
export function reqString(v: unknown, field: string, max = 300): string {
  if (typeof v !== 'string' || !v.trim()) {
    throw invalidInput(`Thiếu trường "${field}"`);
  }
  if (v.length > max) throw invalidInput(`Trường "${field}" quá dài`);
  return v.trim();
}

/** Optional string; empty/whitespace becomes undefined. */
export function optString(
  v: unknown,
  field: string,
  max = 2000,
): string | undefined {
  if (v === undefined || v === null) return undefined;
  if (typeof v !== 'string') invalidField(field);
  if (v.length > max) throw invalidInput(`Trường "${field}" quá dài`);
  return v.trim() || undefined;
}

export function optBool(v: unknown, field: string): boolean | undefined {
  if (v === undefined || v === null) return undefined;
  if (typeof v !== 'boolean') invalidField(field);
  return v;
}

/** Array of strings, each trimmed and capped; empty entries dropped. */
export function stringArray(
  v: unknown,
  field: string,
  { maxItems = 2000, maxLen = 100, unique = false } = {},
): string[] {
  if (!Array.isArray(v) || v.length > maxItems) invalidField(field);
  const out = v.map((x) => {
    if (typeof x !== 'string' || x.length > maxLen) invalidField(field);
    return x.trim();
  });
  const filtered = out.filter(Boolean);
  return unique ? [...new Set(filtered)] : filtered;
}

function invalidField(field: string): never {
  throw invalidInput(`Trường "${field}" không hợp lệ`);
}
