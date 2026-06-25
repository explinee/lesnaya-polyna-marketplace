import { createRequire } from 'module';

const require = createRequire(import.meta.url);
const { clean } = require('xss-clean/lib/xss.js');

const ALLOWED_TAGS = ['p', 'br', 'strong', 'em', 'b', 'i', 'ul', 'ol', 'li', 'h2', 'h3', 'h4', 'blockquote', 'a'];

export function sanitizeHtml(html = '') {
  if (!html) return '';
  return clean(html, {
    whiteList: Object.fromEntries(ALLOWED_TAGS.map((tag) => [tag, tag === 'a' ? ['href', 'title'] : []])),
    stripIgnoreTag: true,
    stripIgnoreTagBody: ['script', 'style'],
  });
}
