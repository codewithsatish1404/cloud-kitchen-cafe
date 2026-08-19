export function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function parsePositiveInt(value: unknown, fallback: number, max: number): number {
  const n = Number.parseInt(String(value ?? ''), 10);
  if (!Number.isFinite(n) || n < 1) {
    return fallback;
  }
  return Math.min(n, max);
}

export function parseOptionalInt(value: unknown, max: number): number | null {
  if (value == null || value === '') {
    return null;
  }
  const n = Number.parseInt(String(value), 10);
  if (!Number.isFinite(n) || n < 0) {
    return null;
  }
  return Math.min(n, max);
}

export function isValidObjectId(id: string): boolean {
  return /^[a-fA-F0-9]{24}$/.test(id);
}

function asMoney(value: unknown): number | null {
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) ? n : null;
}

export function extractPrices(price: unknown): { regular: number | null; large: number | null } {
  if (typeof price === 'number' && Number.isFinite(price)) {
    return { regular: price, large: null };
  }

  if (price && typeof price === 'object') {
    const record = price as Record<string, unknown>;
    return {
      regular: asMoney(record.regular ?? record.Regular),
      large: asMoney(record.large ?? record.Large),
    };
  }

  return { regular: null, large: null };
}

export function extractPrice(price: unknown): number | null {
  return extractPrices(price).regular;
}

export function unitPriceForSize(price: unknown, size: 'regular' | 'large'): number | null {
  const prices = extractPrices(price);
  if (size === 'large') {
    return prices.large ?? prices.regular;
  }
  return prices.regular;
}

const ALLOWED_IMAGE_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif']);
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export function parseDataImage(image: string): { mime: string; buffer: Buffer } | null {
  const match = /^data:([^;]+);base64,(.+)$/s.exec(image);
  if (!match) {
    return null;
  }

  const mime = match[1].trim().toLowerCase();
  if (!ALLOWED_IMAGE_TYPES.has(mime)) {
    return null;
  }

  const buffer = Buffer.from(match[2], 'base64');
  if (!buffer.length || buffer.length > MAX_IMAGE_BYTES) {
    return null;
  }

  return {
    mime: mime === 'image/jpg' ? 'image/jpeg' : mime,
    buffer,
  };
}
