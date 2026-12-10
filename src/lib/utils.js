/**
 * Shared utility functions for KrishiMitra
 */

export function formatDate(date) {
  if (!date) return '';
  return new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(date));
}

export function formatCurrencyINR(amount) {
  if (typeof amount !== 'number') return '₹0';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(amount);
}

/**
 * Escapes regex special characters to prevent ReDoS and regex syntax injection in MongoDB queries
 */
export function escapeRegex(string) {
  if (!string || typeof string !== 'string') return '';
  return string.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Safely casts user-supplied query/body parameters to a trimmed string,
 * rejecting objects/arrays to prevent NoSQL operator injection ($ne, $gt, etc.).
 */
export function sanitizeStringParam(value, fallback = '') {
  if (value === null || value === undefined || typeof value === 'object') {
    return fallback;
  }
  const str = String(value).trim();
  return str.length > 0 ? str : fallback;
}

const ALLOWED_IMAGE_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_IMAGE_BYTES = 4 * 1024 * 1024; // 4 MB

/**
 * Validates a base64 data-URL image (only JPEG, PNG, WEBP under 4MB).
 */
export function validateDataUrlImage(dataUrl, maxBytes = MAX_IMAGE_BYTES) {
  if (typeof dataUrl !== 'string') {
    return {
      valid: false,
      status: 400,
      error: 'Invalid image format. Please upload a clear JPG, PNG, or WEBP image.',
    };
  }

  const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,([A-Za-z0-9+/=]+)$/);
  if (!match) {
    return {
      valid: false,
      status: 400,
      error: 'Invalid image format. Only JPEG, PNG, or WEBP images are allowed.',
    };
  }

  const mimeType = match[1].toLowerCase();
  const base64Data = match[2];

  if (!ALLOWED_IMAGE_MIME_TYPES.has(mimeType)) {
    return {
      valid: false,
      status: 400,
      error: 'Unsupported image type. Please upload a JPEG, PNG, or WEBP photo.',
    };
  }

  const byteLength = Buffer.byteLength(base64Data, 'base64');
  if (byteLength > maxBytes) {
    return {
      valid: false,
      status: 413,
      error: 'Image size exceeds the 4MB limit. Please upload a smaller photo.',
    };
  }

  return { valid: true, mimeType, base64Data };
}

