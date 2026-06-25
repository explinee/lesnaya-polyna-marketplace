import Order from '../models/Order.js';

export const slugify = (text) =>
  text
    .toLowerCase()
    .replace(/[а-яё]/g, (char) => {
      const map = {
        а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', е: 'e', ё: 'yo', ж: 'zh',
        з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o',
        п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'h', ц: 'ts',
        ч: 'ch', ш: 'sh', щ: 'sch', ъ: '', ы: 'y', ь: '', э: 'e', ю: 'yu', я: 'ya',
      };
      return map[char] || char;
    })
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');

export const calcAverageRating = (reviews) => {
  if (!reviews.length) return { rating: 0, numReviews: 0 };
  const sum = reviews.reduce((acc, r) => acc + r.rating, 0);
  return { rating: Math.round((sum / reviews.length) * 10) / 10, numReviews: reviews.length };
};

export const userHasOrderedProduct = async (userId, productId) =>
  Boolean(
    await Order.exists({
      user: userId,
      'orderItems.product': productId,
    })
  );

const PLACEHOLDER = '/images/placeholder-product.svg';

export const normalizeProductImages = (body) => {
  let images = Array.isArray(body.images) ? body.images.filter(Boolean) : [];
  if (!images.length && body.image) {
    images = [body.image];
  }
  if (!images.length) {
    images = [PLACEHOLDER];
  }
  return { images, image: images[0] };
};
