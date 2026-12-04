// ID seluruh tabel memakai UUID v4 (varchar 36), misalnya
// "3f2a9c1e-7b4d-4e21-9a8f-1c2d3e4f5a6b".
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Mengembalikan ID yang sudah dirapikan bila formatnya UUID yang sah, atau null bila tidak.
export function parseId(value: unknown): string | null {
  const text = String(value ?? "").trim().toLowerCase();
  return UUID_PATTERN.test(text) ? text : null;
}
